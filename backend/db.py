import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Database:
    def __init__(self, conn, postgres):
        self.conn = conn
        self.postgres = postgres

    def execute(self, sql, args=()):
        return self.conn.execute(sql.replace("?", "%s") if self.postgres else sql, args)


@contextmanager
def database():
    url = os.environ.get("DATABASE_URL", "")
    if url:
        import psycopg
        from psycopg.rows import dict_row

        conn = psycopg.connect(url, row_factory=dict_row, connect_timeout=8)
    else:
        conn = sqlite3.connect(
            os.environ.get("NEXUS_DB", str(ROOT / "nexus.sqlite3")), timeout=15
        )
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield Database(conn, bool(url))
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
    finally:
        conn.close()


def migrate():
    with database() as db:
        if db.postgres:
            db.execute("SELECT pg_advisory_xact_lock(4863197)")
        else:
            db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)")
        for file in sorted((ROOT / "migrations").glob("*.sql")):
            if db.execute(
                "SELECT name FROM migrations WHERE name=?", (file.name,)
            ).fetchone():
                continue
            for statement in file.read_text(encoding="utf8").split(";"):
                if statement.strip():
                    db.execute(statement)
            db.execute("INSERT INTO migrations(name) VALUES (?)", (file.name,))
