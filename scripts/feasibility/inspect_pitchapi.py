"""Bounded Phase 0B.1 research GETs only; no retries, billing, SDK or production adapter."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[2]
LOCAL = ROOT / "data" / "raw" / "phase0b1"
LEDGER = LOCAL / "requests.json"


def get_key() -> str:
    value = os.environ.get("PITCHAPI_API_KEY", "")
    if value:
        return value
    path = ROOT / ".env"
    if path.exists():
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            name, separator, value = line.partition("=")
            if separator and name.strip() == "PITCHAPI_API_KEY":
                return value.strip().strip("\"'")
    return ""


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def research_get(path: str) -> dict:
    if not re.fullmatch(r"/leagues|/date/\d{4}-\d{2}-\d{2}\?status=(all|played)|/matches/m_[A-Za-z0-9]{6}(/(live|lineups|events|stats|shots))?", path):
        raise ValueError("Not an approved documented experiment path")
    key = get_key()
    if not key:
        raise SystemExit("PITCHAPI_API_KEY unavailable; no request made")
    LOCAL.mkdir(parents=True, exist_ok=True)
    ledger = json.loads(LEDGER.read_text(encoding="utf-8")) if LEDGER.exists() else []
    if len(ledger) >= 10:
        raise SystemExit("Ten-request experiment cap reached; no request made")
    record = {"number": len(ledger) + 1, "path": path,
              "started_at_utc": datetime.now(timezone.utc).isoformat(), "status": "ATTEMPT_RESERVED"}
    ledger.append(record)
    LEDGER.write_text(json.dumps(ledger, indent=2), encoding="utf-8")
    request = Request("https://api.pitchapi.dev/v1" + path,
                      headers={"X-API-KEY": key, "Accept": "application/json",
                               "User-Agent": "XICraft-Phase0B1-Research/1.0"})
    started = time.perf_counter()
    payload = b""
    try:
        with build_opener(NoRedirect).open(request, timeout=20) as response:
            record["status"] = response.status
            record["headers"] = {k.lower(): v for k, v in response.headers.items()
                                 if k.lower() in ("content-type", "date", "cache-control", "retry-after",
                                                  "x-quota-limit", "x-quota-remaining", "x-quota-reset",
                                                  "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset")}
            payload = response.read(5_000_001)
    except HTTPError as error:
        record["status"] = error.code
        payload = error.read(100_000)
    except (URLError, TimeoutError, OSError):
        record["status"] = "NETWORK_ERROR"
    record["latency_ms"] = round((time.perf_counter() - started) * 1000)
    record["finished_at_utc"] = datetime.now(timezone.utc).isoformat()
    if payload and len(payload) <= 5_000_000:
        # Never persist an echoed credential, including a provider error response.
        if key.encode() in payload:
            record["payload_redacted"] = True
        else:
            filename = f"response-{record['number']:02d}.json"
            (LOCAL / filename).write_bytes(payload)
            record.update(file=filename, bytes=len(payload), sha256=hashlib.sha256(payload).hexdigest())
            try:
                body = json.loads(payload)
                record["top_fields"] = list(body) if isinstance(body, dict) else []
                if isinstance(body, dict) and isinstance(body.get("error"), dict):
                    record["error_code"] = body["error"].get("code")
            except (json.JSONDecodeError, UnicodeDecodeError):
                record["parse_error"] = True
    LEDGER.write_text(json.dumps(ledger, indent=2), encoding="utf-8")
    print(json.dumps(record))
    return record


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", help="One allowlisted official API path, relative to /v1")
    args = parser.parse_args()
    result = research_get(args.path)
    if result["status"] != 200:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
