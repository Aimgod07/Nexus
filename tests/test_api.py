import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
from backend.main import app
from backend.db import migrate


class AcademyTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.env = patch.dict(
            os.environ,
            {
                "NEXUS_DB": str(Path(self.tmp.name) / "test.sqlite3"),
                "DATABASE_URL": "",
                "NEXUS_ORIGIN": "",
                "LLM_BASE_URL": "",
                "APPLE_CLIENT_ID": "",
            },
        )
        self.env.start()
        self.client = TestClient(app).__enter__()
        self.credentials = {
            "email": "learner@example.org",
            "password": "an-original-study-passphrase",
        }

    def tearDown(self):
        self.client.__exit__(None, None, None)
        self.env.stop()
        self.tmp.cleanup()

    def register(self):
        return self.client.post("/api/register", json=self.credentials)

    def test_migrations_reentrant_and_shell(self):
        migrate()
        self.assertEqual(self.client.get("/api/health").status_code, 200)
        self.assertIn("workspace.js", self.client.get("/").text)
        self.assertEqual(self.client.get("/api/content").json()["version"], 1)

    def test_account_and_revocation(self):
        res = self.register()
        self.assertEqual(res.status_code, 201)
        self.assertIn("HttpOnly", res.headers["set-cookie"])
        self.assertNotIn("token", res.json())
        self.assertEqual(self.client.get("/api/me").json()["revision"], 0)
        cookie = self.client.cookies.get("nexus_session")
        self.client.post("/api/logout", json={})
        self.assertEqual(
            self.client.get(
                "/api/me", headers={"Authorization": "Bearer " + cookie}
            ).status_code,
            401,
        )
        self.assertEqual(
            self.client.post("/api/login", json=self.credentials).status_code, 200
        )
        self.assertEqual(self.client.delete("/api/me").status_code, 200)
        self.assertEqual(
            self.client.post("/api/login", json=self.credentials).status_code, 401
        )

    def test_native_bearer_and_apple_setup(self):
        res = self.client.post(
            "/api/register", json=self.credentials, headers={"X-Nexus-Client": "ios"}
        )
        self.assertEqual(res.status_code, 201)
        self.assertFalse(self.client.cookies)
        headers = {"Authorization": "Bearer " + res.json()["token"]}
        self.assertEqual(self.client.get("/api/me", headers=headers).status_code, 200)
        self.assertEqual(self.client.post("/api/apple/challenge").status_code, 503)

    def test_revision_conflict_and_isolation(self):
        self.register()
        data = {"state": {"version": 1, "profile": {"name": "Test"}}, "revision": 0}
        self.assertEqual(
            self.client.put("/api/sync", json=data).json(), {"revision": 1}
        )
        self.assertEqual(self.client.put("/api/sync", json=data).status_code, 409)
        self.assertEqual(self.client.get("/api/sync").json()["state"], data["state"])
        with TestClient(app) as other:
            other.post(
                "/api/register",
                json={**self.credentials, "email": "second@example.org"},
            )
            self.assertIsNone(other.get("/api/sync").json()["state"])

    def test_provider_modes(self):
        data = {
            "mode": "Teach me",
            "messages": [{"role": "user", "text": "Explain a loop invariant."}],
            "context": {},
        }
        self.assertEqual(self.client.post("/api/mentor", json=data).status_code, 401)
        self.register()
        self.assertEqual(self.client.post("/api/mentor", json=data).status_code, 503)
        with patch(
            "backend.main.mentor_reply", new=AsyncMock(return_value="Trace the prefix.")
        ):
            self.assertEqual(
                self.client.post("/api/mentor", json=data).json(),
                {"reply": "Trace the prefix."},
            )
        self.assertEqual(
            self.client.post("/api/mentor", json={**data, "messages": []}).status_code,
            422,
        )

    def test_validation_and_size(self):
        self.assertEqual(
            self.client.post(
                "/api/register", json={"email": "wrong", "password": "abc"}
            ).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(
                "/api/register",
                json=self.credentials,
                headers={"origin": "https://unrelated.example"},
            ).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/mentor", content=b"x" * 4_000_001).status_code, 413
        )

    def test_rate_limit(self):
        from backend.main import limit
        from fastapi import HTTPException

        limit("test", 1, 3600)
        with self.assertRaises(HTTPException) as err:
            limit("test", 1, 3600)
        self.assertEqual(err.exception.status_code, 429)
