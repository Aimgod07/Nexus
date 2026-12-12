import asyncio
import json
import os
import tempfile
import threading
import time
import unittest
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from backend.provider import mentor_reply
from backend.push import next_delivery
from fastapi import HTTPException


class ModelWireTests(unittest.TestCase):
    def test_both_provider_protocols_and_errors(self):
        received = []

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                req = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                received.append((self.path, req))
                self.send_response(500 if req["model"] == "broken" else 200)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                msg = {"content": "Which prefix is already processed?"}
                self.wfile.write(
                    json.dumps(
                        {"message": msg}
                        if self.path == "/api/chat"
                        else {"choices": [{"message": msg}]}
                    ).encode()
                )

            def log_message(self, *args):
                pass

        with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                for provider, route in [
                    ("compatible", "/chat/completions"),
                    ("ollama", "/api/chat"),
                ]:
                    with patch.dict(
                        os.environ,
                        {
                            "LLM_BASE_URL": f"http://127.0.0.1:{server.server_port}",
                            "LLM_PROVIDER": provider,
                            "LLM_MODEL": "test",
                            "LLM_API_KEY": "",
                            "SSLKEYLOGFILE": "",
                        },
                    ):
                        messages = [
                            SimpleNamespace(role="user", text="Explain a running sum.")
                        ]
                        reply = asyncio.run(
                            mentor_reply("Teach me", messages, {"level": "Beginner"})
                        )
                        self.assertIn("prefix", reply)
                        self.assertEqual(received[-1][0], route)
                        self.assertEqual(
                            received[-1][1]["messages"][0]["role"], "system"
                        )
                        with patch.dict(
                            os.environ, {"LLM_MODEL": "broken"}
                        ), self.assertRaises(HTTPException) as error:
                            asyncio.run(mentor_reply("Teach me", messages, {}))
                        self.assertEqual(error.exception.status_code, 502)
            finally:
                server.shutdown()
                thread.join()

    def test_daily_push_in_local_timezone(self):
        now = datetime(2026, 12, 12, 10, 0, tzinfo=timezone.utc).timestamp()
        today = next_delivery("Asia/Kolkata", "18:00", now)
        self.assertEqual(
            datetime.fromtimestamp(today, timezone.utc).strftime("%H:%M"), "12:30"
        )
        self.assertEqual(next_delivery("Asia/Kolkata", "18:00", today) - today, 86400)


class AppleIdentityTests(unittest.TestCase):
    def test_signed_identity_nonce_and_replay(self):
        try:
            import jwt
            from cryptography.hazmat.primitives.asymmetric import rsa
        except ImportError:
            self.skipTest(
                "Install backend dependencies for Apple signature verification."
            )
        from fastapi.testclient import TestClient
        from backend.main import app, digest

        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        with tempfile.TemporaryDirectory() as temp, patch.dict(
            os.environ,
            {
                "NEXUS_DB": str(Path(temp) / "auth.sqlite3"),
                "DATABASE_URL": "",
                "APPLE_CLIENT_ID": "org.example.nexus",
                "NEXUS_ORIGIN": "",
            },
        ), TestClient(app) as client:
            nonce = client.post("/api/apple/challenge").json()["nonce"]
            now = int(time.time())
            claims = {
                "iss": "https://appleid.apple.com",
                "aud": "org.example.nexus",
                "sub": "local-fixture",
                "iat": now,
                "exp": now + 120,
                "nonce": digest(nonce),
            }
            proof = {
                "nonce": nonce,
                "code": "local-authorization-fixture",
                "identity_token": jwt.encode(claims, key, algorithm="RS256"),
            }
            with patch.object(
                jwt.PyJWKClient,
                "get_signing_key_from_jwt",
                return_value=SimpleNamespace(key=key.public_key()),
            ), patch(
                "backend.apple_grants.exchange",
                return_value=("encrypted-test-fixture", proof["identity_token"]),
            ):
                self.assertEqual(client.post("/api/apple", json=proof).status_code, 200)
                self.assertEqual(client.post("/api/apple", json=proof).status_code, 401)
                self.assertEqual(client.get("/api/me").json()["name"], "Apple learner")
