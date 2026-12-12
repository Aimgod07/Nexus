import hashlib
import hmac
import json
import os
import re
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from starlette.concurrency import run_in_threadpool

from .db import ROOT, database, migrate
from .provider import mentor_reply
from . import apple_grants

COOKIE = "nexus_session"
TTL = 60 * 60 * 24 * 14
CAP = 4_000_000


@asynccontextmanager
async def lifespan(app):
    await run_in_threadpool(migrate)
    yield


app = FastAPI(title="NEXUS Academy", lifespan=lifespan, docs_url=None, redoc_url=None)
digest = lambda v: hashlib.sha256(v.encode()).hexdigest()


class RequestGuard:
    """Bound the actual request bytes before validation, including chunked bodies."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] in ("GET", "HEAD"):
            return await self.app(scope, receive, send)
        buf = bytearray()
        while True:
            part = await receive()
            if part["type"] == "http.disconnect":
                return
            buf.extend(part.get("body", b""))
            if len(buf) > CAP:
                return await JSONResponse({"detail": "Request exceeds 4 MB."}, 413)(
                    scope, receive, send
                )
            if not part.get("more_body"):
                break
        delivered = False

        async def replay():
            nonlocal delivered
            if delivered:
                return await receive()
            delivered = True
            return {"type": "http.request", "body": bytes(buf), "more_body": False}

        return await self.app(scope, replay, send)


app.add_middleware(RequestGuard)


@app.middleware("http")
async def headers_and_origin(req: Request, next_handler):
    origin = os.getenv("NEXUS_ORIGIN", "").rstrip("/")
    if origin and urlsplit(origin).netloc != req.headers.get("host"):
        return JSONResponse({"detail": "Unknown host."}, 400)
    if req.method not in ("GET", "HEAD") and req.headers.get("origin") not in (
        None,
        origin or str(req.base_url).rstrip("/"),
    ):
        return JSONResponse({"detail": "Origin mismatch."}, 403)
    response = await next_handler(req)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
    )
    if req.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


def limit(key, maximum, seconds):
    bucket = int(time.time()) // seconds
    with database() as db:
        row = db.execute(
            """INSERT INTO quotas(key,bucket,count) VALUES (?,?,1)
            ON CONFLICT(key) DO UPDATE SET count=CASE WHEN quotas.bucket=excluded.bucket
            THEN quotas.count+1 ELSE 1 END,bucket=excluded.bucket RETURNING count""",
            (digest(key), bucket),
        ).fetchone()
        exceeded = row["count"] > maximum
    if exceeded:
        raise HTTPException(429, "Too many requests. Try again later.")


def auth_limit(req):
    limit("auth:" + (req.client.host if req.client else "local"), 24, 600)


def password_hash(password, salt):
    return hashlib.scrypt(
        password.encode(),
        salt=bytes.fromhex(salt),
        n=2**15,
        r=8,
        p=3,
        maxmem=64 * 1024 * 1024,
    ).hex()


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize(cls, value):
        value = value.strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", value):
            raise ValueError("Invalid email")
        return value


def issue(req, res, user_id, db):
    value = secrets.token_urlsafe(40)
    now = int(time.time())
    db.execute("DELETE FROM sessions WHERE expires<=?", (now,))
    db.execute(
        "INSERT INTO sessions VALUES (?,?,?)", (digest(value), user_id, now + TTL)
    )
    if req.headers.get("x-nexus-client") == "ios":
        return {"token": value}
    secure = (
        os.getenv("NEXUS_ORIGIN", "").startswith("https://")
        or req.url.scheme == "https"
        or req.url.hostname not in ("localhost", "127.0.0.1", "testserver", "::1")
    )
    res.set_cookie(
        COOKIE,
        value,
        max_age=TTL,
        secure=secure,
        httponly=True,
        samesite="strict",
        path="/api",
    )
    return {"ok": True}


def token(req):
    auth = req.headers.get("authorization", "")
    return auth[7:] if auth.startswith("Bearer ") else req.cookies.get(COOKIE, "")


def user(req: Request):
    with database() as db:
        row = db.execute(
            """SELECT u.id,u.email,u.revision FROM users u JOIN sessions s ON u.id=s.user_id
            WHERE s.digest=? AND s.expires>?""",
            (digest(token(req)), int(time.time())),
        ).fetchone()
    if not row:
        raise HTTPException(401, "Sign in through Profile to use this service.")
    return dict(row)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/register", status_code=201)
def register(d: Credentials, req: Request, res: Response):
    auth_limit(req)
    salt = secrets.token_hex(16)
    cred = salt + ":" + password_hash(d.password, salt)
    uid = secrets.token_hex(16)
    with database() as db:
        created = db.execute(
            "INSERT INTO users(id,email,credential) VALUES (?,?,?) ON CONFLICT(email) DO NOTHING",
            (uid, d.email, cred),
        )
        if created.rowcount != 1:
            raise HTTPException(409, "Unable to create an account with these details.")
        return issue(req, res, uid, db)


@app.post("/api/login")
def login(d: Credentials, req: Request, res: Response):
    auth_limit(req)
    with database() as db:
        row = db.execute(
            "SELECT id,credential FROM users WHERE email=?", (d.email,)
        ).fetchone()
        salt, stored = (
            row["credential"].split(":")
            if row and row["credential"]
            else ("00" * 16, "00" * 64)
        )
        if not hmac.compare_digest(password_hash(d.password, salt), stored) or not row:
            raise HTTPException(401, "Invalid email or password.")
        return issue(req, res, row["id"], db)


@app.get("/api/me")
def me(u=Depends(user)):
    return {
        "id": u["id"],
        "name": u["email"] or "Apple learner",
        "revision": u["revision"],
    }


@app.post("/api/logout")
def logout(req: Request, res: Response):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE digest=?", (digest(token(req)),))
    res.delete_cookie(COOKIE, path="/api")
    return {"ok": True}


@app.delete("/api/me")
def delete_account(res: Response, u=Depends(user)):
    with database() as db:
        grant = db.execute(
            "SELECT apple_grant FROM users WHERE id=?", (u["id"],)
        ).fetchone()
        manual = bool(
            grant
            and grant["apple_grant"]
            and not apple_grants.revoke(grant["apple_grant"])
        )
        db.execute("DELETE FROM users WHERE id=?", (u["id"],))
    res.delete_cookie(COOKIE, path="/api")
    return {"ok": True, "manualAppleRevocation": manual}


class Snapshot(BaseModel):
    revision: int = Field(ge=0)
    state: dict

    @field_validator("state")
    @classmethod
    def versioned(cls, value):
        if value.get("version") != 1 or not isinstance(value.get("profile"), dict):
            raise ValueError("Unsupported workspace format")
        return value


@app.get("/api/sync")
def pull(u=Depends(user)):
    with database() as db:
        r = db.execute(
            "SELECT workspace,revision FROM users WHERE id=?", (u["id"],)
        ).fetchone()
        return {
            "state": json.loads(r["workspace"]) if r["workspace"] else None,
            "revision": r["revision"],
        }


@app.put("/api/sync")
def push(d: Snapshot, u=Depends(user)):
    limit("sync:" + u["id"], 60, 600)
    with database() as db:
        r = db.execute(
            "UPDATE users SET workspace=?,revision=revision+1 WHERE id=? AND revision=? RETURNING revision",
            (json.dumps(d.state, ensure_ascii=False), u["id"], d.revision),
        ).fetchone()
        if not r:
            raise HTTPException(
                409,
                "Cloud data changed. Export your local backup, then restore the cloud copy.",
            )
        return {"revision": r["revision"]}


class ChatMessage(BaseModel):
    role: Literal["assistant", "user"]
    text: str = Field(min_length=1, max_length=8000)


class Chat(BaseModel):
    mode: str = Field(min_length=1, max_length=80)
    messages: list[ChatMessage] = Field(min_length=1, max_length=9)
    context: dict = Field(default_factory=dict)


@app.post("/api/mentor")
async def mentor(d: Chat, u=Depends(user)):
    if len(json.dumps(d.context)) > 8000 or d.messages[-1].role != "user":
        raise HTTPException(422, "Invalid mentor context.")
    await run_in_threadpool(limit, "mentor:" + u["id"], 20, 3600)
    return {"reply": await mentor_reply(d.mode, d.messages, d.context)}


@app.get("/api/content")
def content():
    return json.loads(
        Path(os.getenv("NEXUS_CONTENT", str(ROOT / "content.json"))).read_text(
            encoding="utf8"
        )
    )


@app.post("/api/apple/challenge")
def challenge(req: Request):
    auth_limit(req)
    if not os.getenv("APPLE_CLIENT_ID"):
        raise HTTPException(503, "Configure Sign in with Apple on the server.")
    nonce = secrets.token_hex(32)
    with database() as db:
        now = int(time.time())
        db.execute("DELETE FROM nonces WHERE expires<=?", (now,))
        db.execute("INSERT INTO nonces VALUES (?,?)", (digest(nonce), now + 300))
    return {"nonce": nonce}


class AppleProof(BaseModel):
    nonce: str = Field(min_length=64, max_length=64)
    identity_token: str = Field(max_length=8192)
    code: str = Field(min_length=1, max_length=4096)


@app.post("/api/apple")
def apple(d: AppleProof, req: Request, res: Response):
    import jwt

    auth_limit(req)
    client_id = os.getenv("APPLE_CLIENT_ID")
    if not client_id:
        raise HTTPException(503, "Configure Sign in with Apple on the server.")
    try:
        keys = jwt.PyJWKClient("https://appleid.apple.com/auth/keys", timeout=8)
        key = keys.get_signing_key_from_jwt(d.identity_token)
        claims = jwt.decode(
            d.identity_token,
            key.key,
            algorithms=["RS256"],
            issuer="https://appleid.apple.com",
            audience=client_id,
            options={"require": ["exp", "iat", "sub", "nonce"]},
        )
        if not hmac.compare_digest(claims["nonce"], digest(d.nonce)):
            raise ValueError("nonce")
    except (jwt.PyJWTError, ValueError, TypeError) as e:
        raise HTTPException(401, "Apple identity could not be verified.") from e
    with database() as db:
        if (
            db.execute(
                "DELETE FROM nonces WHERE digest=? AND expires>?",
                (digest(d.nonce), int(time.time())),
            ).rowcount
            != 1
        ):
            raise HTTPException(401, "Sign-in challenge expired or already used.")
        grant, exchanged = apple_grants.exchange(d.code)
        try:
            returned_key = keys.get_signing_key_from_jwt(exchanged)
            other = jwt.decode(
                exchanged,
                returned_key.key,
                algorithms=["RS256"],
                issuer="https://appleid.apple.com",
                audience=client_id,
                options={"require": ["exp", "iat", "sub"]},
            )
            if not hmac.compare_digest(str(other["sub"]), str(claims["sub"])):
                raise ValueError("identity mismatch")
        except (jwt.PyJWTError, ValueError, TypeError) as error:
            raise HTTPException(
                401, "Apple authorization did not match this identity."
            ) from error
        uid = secrets.token_hex(16)
        db.execute(
            "INSERT INTO users(id,apple_sub,apple_grant) VALUES (?,?,?) ON CONFLICT(apple_sub) DO UPDATE SET apple_grant=excluded.apple_grant",
            (uid, claims["sub"], grant),
        )
        uid = db.execute(
            "SELECT id FROM users WHERE apple_sub=?", (claims["sub"],)
        ).fetchone()["id"]
        return issue(req, res, uid, db)


from . import push as notifications


@app.post("/api/push")
def enable_push(d: notifications.Device, u=Depends(user)):
    limit("push:" + u["id"], 12, 3600)
    notifications.register(d, u["id"])
    return {"ok": True}


@app.delete("/api/push")
def disable_push(u=Depends(user)):
    with database() as db:
        db.execute("DELETE FROM push_devices WHERE user_id=?", (u["id"],))
    return {"ok": True}


app.mount("/", StaticFiles(directory=ROOT.parent / "web", html=True), name="academy")
