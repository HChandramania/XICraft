"""Read-only Phase 0B metadata inspection. Never starts Actors or fetches sports data."""

from __future__ import annotations

import hashlib
import argparse
import json
import os
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[2]
LOCAL = ROOT / "data" / "raw" / "phase0b"


def token_from_environment() -> str:
    token = os.environ.get("APIFY_API_TOKEN", "")
    if token:
        return token
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8-sig").splitlines():
            key, separator, value = line.partition("=")
            if separator and key.strip() == "APIFY_API_TOKEN":
                return value.strip().strip("\"'")
    return ""


def fetch(url: str, *, token: str = "") -> dict:
    headers = {"User-Agent": "XICraft-Phase0B-Research/1.0"}
    if token:
        if urlsplit(url).scheme != "https" or urlsplit(url).netloc != "api.apify.com":
            raise ValueError("Credentials restricted to official Apify HTTPS API")
        headers["Authorization"] = f"Bearer {token}"
    class NoRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None  # Never forward credentials or bypass an access restriction.

    try:
        with build_opener(NoRedirect).open(Request(url, headers=headers), timeout=25) as response:
            payload = response.read(8_000_001)
            if len(payload) > 8_000_000:
                return {"status": "TOO_LARGE"}
            return {"status": response.status, "payload": payload}
    except HTTPError as error:
        # Do not log response bodies, request headers or credential-bearing errors.
        return {"status": error.code}
    except (URLError, TimeoutError, OSError):
        return {"status": "NETWORK_ERROR"}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all-candidates", action="store_true", help="Inspect all five named candidates' metadata only")
    args = parser.parse_args()
    LOCAL.mkdir(parents=True, exist_ok=True)
    token = token_from_environment()
    result: dict = {"retrieved_at_utc": datetime.now(timezone.utc).isoformat(),
                    "actor_runs_launched": 0, "token_configured": bool(token)}
    # Only these public metadata and account-budget GETs are permitted here.
    paths = ["users/me", "users/me/limits", "users/me/usage/monthly",
             "acts/zen-studio~sofascore-scraper",
             "acts/zen-studio~sofascore-scraper/builds/default"]
    if args.all_candidates:
        for candidate in ("scrapesage~sofascore-scraper", "scrapers_lat~sofascore-scraper",
                          "scapypuppy~football-soccer-scraper", "cliqtomedia~sports-scores-scraper"):
            paths.extend((f"acts/{candidate}", f"acts/{candidate}/builds/default"))
    for path in paths:
        response = fetch("https://api.apify.com/v2/" + path, token=token)
        summary: dict = {"http_status": response["status"]}
        if "payload" in response:
            data = json.loads(response["payload"]).get("data", {})
            if path == "users/me":
                plan = data.get("plan", {})
                summary["plan"] = {key: plan[key] for key in
                    ("id", "tier", "monthlyBasePriceUsd", "monthlyUsageCreditsUsd", "maxMonthlyUsageUsd") if key in plan}
                summary["isPaying"] = data.get("isPaying")
            elif path == "users/me/limits":
                # Limit/usage numerical fields only, no personal profile.
                summary["budget"] = {k: data[k] for k in
                    ("limits", "current", "usageCycle", "monthlyUsageCycle") if k in data}
            elif path == "users/me/usage/monthly":
                summary["usage"] = {k: data[k] for k in
                    ("usageCycle", "totalUsageCreditsUsdBeforeVolumeDiscount",
                     "totalUsageCreditsUsdAfterVolumeDiscount", "monthlyServiceUsage") if k in data}
            elif path.endswith("builds/default"):
                summary.update({k: data[k] for k in
                    ("id", "buildNumber", "status", "startedAt", "finishedAt", "inputSchema",
                     "actorDefinition") if k in data})
            else:
                summary.update({k: data[k] for k in
                    ("id", "name", "username", "modifiedAt", "pricingInfos", "defaultRunOptions",
                     "taggedBuilds", "isDeprecated", "isUnderMaintenance") if k in data})
            summary["response_sha256"] = hashlib.sha256(response["payload"]).hexdigest()
        result[path] = summary
    # Persist only the allowlisted summary, never raw account responses or token.
    (LOCAL / "apify-metadata.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(json.dumps({"saved": "data/raw/phase0b/apify-metadata.json",
                      "retrieved_at_utc": result["retrieved_at_utc"],
                      "token_configured": bool(token), "actor_runs_launched": 0,
                      "http_statuses": {path: result[path]["http_status"] for path in paths}}, indent=2))


if __name__ == "__main__":
    main()
