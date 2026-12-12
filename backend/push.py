"""Daily opt-in study reminders. Run python -m backend.push once per minute."""

import asyncio
import os
import re
import time
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, Field, field_validator

from .db import database, migrate


class Device(BaseModel):
    token: str = Field(min_length=32, max_length=256, pattern=r"^[a-f0-9]+$")
    zone: str = Field(min_length=1, max_length=100)
    study_time: str = Field(pattern=r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")

    @field_validator("zone")
    @classmethod
    def zone_exists(cls, value):
        try:
            ZoneInfo(value)
        except (ValueError, ZoneInfoNotFoundError) as error:
            raise ValueError("Unknown time zone") from error
        return value


def next_delivery(zone, study_time, now):
    tz = ZoneInfo(zone)
    local = datetime.fromtimestamp(now, tz)
    hour, minute = map(int, study_time.split(":"))
    candidate = local.replace(hour=hour, minute=minute, second=0, microsecond=0, fold=0)
    if candidate.timestamp() <= now:
        candidate += timedelta(days=1)
    return int(candidate.timestamp())


def settings():
    values = [
        os.getenv(k, "")
        for k in ("APNS_TEAM_ID", "APNS_KEY_ID", "APNS_KEY_FILE", "APNS_TOPIC")
    ]
    if not all(values):
        raise HTTPException(503, "Configure the APNs provider on the server first.")
    return values


def register(device, uid):
    settings()
    with database() as db:
        db.execute(
            """INSERT INTO push_devices(token,user_id,zone,study_time,next_delivery,lease_until)
            VALUES (?,?,?,?,?,0) ON CONFLICT(token) DO UPDATE SET user_id=excluded.user_id,
            zone=excluded.zone,study_time=excluded.study_time,next_delivery=excluded.next_delivery,lease_until=0""",
            (
                device.token,
                uid,
                device.zone,
                device.study_time,
                next_delivery(device.zone, device.study_time, time.time()),
            ),
        )


async def deliver():
    import jwt

    team, kid, key_file, topic = settings()
    base = (
        "https://api.push.apple.com"
        if os.getenv("APNS_ENV") == "production"
        else "https://api.sandbox.push.apple.com"
    )
    now = int(time.time())
    bearer = jwt.encode(
        {"iss": team, "iat": now},
        Path(key_file).read_bytes(),
        algorithm="ES256",
        headers={"kid": kid},
    )
    with database() as db:
        rows = db.execute(
            "SELECT * FROM push_devices WHERE next_delivery<=? AND lease_until<=? LIMIT 100",
            (now, now),
        ).fetchall()
    async with httpx.AsyncClient(http2=True, timeout=12) as client:
        for device in rows:
            token, due = device["token"], device["next_delivery"]
            claimed = int(time.time())
            with database() as db:
                if (
                    db.execute(
                        "UPDATE push_devices SET lease_until=? WHERE token=? AND next_delivery=? AND lease_until<=?",
                        (claimed + 90, token, due, claimed),
                    ).rowcount
                    != 1
                ):
                    continue
            headers = {
                "authorization": "bearer " + bearer,
                "apns-topic": topic,
                "apns-push-type": "alert",
                "apns-collapse-id": "nexus-daily-goal",
                "apns-expiration": str(claimed + 3600),
            }
            try:
                res = await client.post(
                    base + "/3/device/" + token,
                    headers=headers,
                    json={
                        "aps": {
                            "alert": {
                                "title": "NEXUS",
                                "body": "Your scheduled study session is ready.",
                            },
                            "sound": "default",
                        }
                    },
                )
            except httpx.HTTPError:
                continue
            with database() as db:
                args = (token, due, claimed + 90)
                if res.status_code == 200:
                    at = next_delivery(
                        device["zone"], device["study_time"], time.time()
                    )
                    db.execute(
                        "UPDATE push_devices SET next_delivery=?,lease_until=0 WHERE token=? AND next_delivery=? AND lease_until=?",
                        (at, *args),
                    )
                elif res.status_code in (400, 410) and res.json().get("reason") in (
                    "BadDeviceToken",
                    "Unregistered",
                    "DeviceTokenNotForTopic",
                ):
                    db.execute(
                        "DELETE FROM push_devices WHERE token=? AND next_delivery=? AND lease_until=?",
                        args,
                    )
                else:
                    db.execute(
                        "UPDATE push_devices SET lease_until=? WHERE token=? AND next_delivery=? AND lease_until=?",
                        (claimed + 300, *args),
                    )
                    print("APNs deferred a reminder, HTTP", res.status_code)


if __name__ == "__main__":
    migrate()
    asyncio.run(deliver())
