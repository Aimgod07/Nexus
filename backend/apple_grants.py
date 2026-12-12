import os
import time
from pathlib import Path

import httpx
import jwt
from fastapi import HTTPException


def credentials():
    from cryptography.fernet import Fernet

    try:
        client_id = os.environ["APPLE_CLIENT_ID"]
        now = int(time.time())
        secret = jwt.encode(
            {
                "iss": os.environ["APPLE_TEAM_ID"],
                "iat": now,
                "exp": now + 300,
                "aud": "https://appleid.apple.com",
                "sub": client_id,
            },
            Path(os.environ["APPLE_KEY_FILE"]).read_bytes(),
            algorithm="ES256",
            headers={"kid": os.environ["APPLE_KEY_ID"]},
        )
        cipher = Fernet(os.environ["APPLE_GRANT_KEY"].encode())
        return client_id, secret, cipher
    except (KeyError, ValueError, OSError, jwt.PyJWTError) as error:
        raise HTTPException(
            503, "Configure the server’s Apple signing key and grant encryption key."
        ) from error


def exchange(code):
    client_id, secret, cipher = credentials()
    try:
        res = httpx.post(
            "https://appleid.apple.com/auth/token",
            data={
                "client_id": client_id,
                "client_secret": secret,
                "grant_type": "authorization_code",
                "code": code,
            },
            timeout=10,
        )
        res.raise_for_status()
        body = res.json()
        return cipher.encrypt(body["refresh_token"].encode()).decode(), body["id_token"]
    except (httpx.HTTPError, KeyError, ValueError, TypeError) as error:
        raise HTTPException(
            401, "Apple could not complete sign-in. Start a new sign-in request."
        ) from error


def revoke(encrypted):
    from cryptography.fernet import InvalidToken

    try:
        client_id, secret, cipher = credentials()
        token = cipher.decrypt(encrypted.encode()).decode()
        res = httpx.post(
            "https://appleid.apple.com/auth/revoke",
            data={
                "client_id": client_id,
                "client_secret": secret,
                "token": token,
                "token_type_hint": "refresh_token",
            },
            timeout=10,
        )
        return res.status_code == 200
    except (HTTPException, httpx.HTTPError, InvalidToken):
        return False
