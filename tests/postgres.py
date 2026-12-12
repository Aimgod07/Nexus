"""Run integration checks on a newly initialized temporary PostgreSQL cluster."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from fastapi.testclient import TestClient
from backend.main import app
from backend.db import migrate


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--bin", required=True, type=Path, help="Directory with initdb and pg_ctl"
    )
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="nexus-pg-test-") as temp:
        root = Path(temp)
        data = root / "data"
        pw = secrets.token_urlsafe(32)
        pwfile = root / "initial-password"
        pwfile.write_text(pw, encoding="ascii")
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        subprocess.run(
            [
                args.bin / "initdb",
                "-D",
                data,
                "-U",
                "academy",
                "--auth=scram-sha-256",
                "--encoding=UTF8",
                "--no-locale",
                "--pwfile",
                pwfile,
            ],
            check=True,
        )
        pwfile.unlink()
        ctl = str(args.bin / "pg_ctl")
        subprocess.run(
            [
                ctl,
                "-D",
                data,
                "-l",
                root / "postgres.log",
                "-o",
                f"-h 127.0.0.1 -p {port}",
                "-w",
                "start",
            ],
            check=True,
        )
        try:
            os.environ["DATABASE_URL"] = (
                f"postgresql://academy:{pw}@127.0.0.1:{port}/postgres"
            )
            os.environ.pop("NEXUS_ORIGIN", None)
            with TestClient(app) as client:
                migrate()
                res = client.post(
                    "/api/register",
                    json={
                        "email": "pg@example.org",
                        "password": secrets.token_urlsafe(24),
                    },
                    headers={"x-nexus-client": "ios"},
                )
                assert res.status_code == 201, res.status_code
                headers = {"authorization": "Bearer " + res.json()["token"]}

                def write(i):
                    return client.put(
                        "/api/sync",
                        headers=headers,
                        json={
                            "revision": 0,
                            "state": {"version": 1, "profile": {"name": str(i)}},
                        },
                    ).status_code

                with ThreadPoolExecutor(max_workers=2) as pool:
                    assert sorted(pool.map(write, [1, 2])) == [200, 409]
                assert client.get("/api/sync", headers=headers).json()["revision"] == 1
                assert client.delete("/api/me", headers=headers).status_code == 200
                assert client.get("/api/me", headers=headers).status_code == 401
            print(
                "PASS: PostgreSQL migrations, registration, concurrent revision control, restore and deletion."
            )
        finally:
            subprocess.run([ctl, "-D", data, "-m", "fast", "-w", "stop"], check=True)


if __name__ == "__main__":
    main()
