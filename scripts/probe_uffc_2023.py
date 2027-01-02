#!/usr/bin/env python3
"""Discover SFF 2023 match protocols from official team and tournament calendars."""
import json, re, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlencode
import requests, urllib3
from bs4 import BeautifulSoup

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/uffc-2023-link-probe.json"
MATCHES = ROOT / "data/matches.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"}
TEAM_BASE = "https://uffc.ru/tournaments/command/154871/"
SEASON_ID = "488"
BAD_MARKERS = (
    "Warning: Target URL returned error",
    "max_user_connections",
    "Internal Server Error",
    "ConnectionException",
    "HTTP 500",
)

def fetch(url):
    candidates = [url]
    if "://uffc.ru/" in url:
        candidates.append(url.replace("://uffc.ru/", "://www.uffc.ru/"))
    last_error = None
    for attempt in range(2):
        for candidate in candidates:
            try:
                response = requests.get(candidate, headers=HEADERS, timeout=(5, 25), verify=False)
                body = response.text or ""
                if not response.ok:
                    response.raise_for_status()
                if len(body) < 300 or any(marker in body for marker in BAD_MARKERS):
                    raise RuntimeError(f"server returned an error page despite HTTP {response.status_code}: {body[:300]!r}")
                return response
            except (requests.RequestException, RuntimeError) as error:
                last_error = error
        time.sleep(2 * (attempt + 1))
    raise last_error

def inspect_listing(url):
    item = {"url": url, "status": "failed", "games": [], "selects": [], "links": []}
    try:
        response = fetch(url)
        soup = BeautifulSoup(response.text, "html.parser")
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        for select in soup.find_all("select"):
            item["selects"].append({
                "name": select.get("name"),
                "options": [{"value": o.get("value"), "text": o.get_text(" ", strip=True)} for o in select.find_all("option")]
            })
        for a in soup.find_all("a", href=True):
            href = urljoin(response.url, a["href"]).split("#")[0]
            if "/tournaments/games/" in href:
                item["games"].append({"url": href, "label": a.get_text(" ", strip=True)})
            elif "/tournaments/" in href:
                item["links"].append({"url": href, "label": a.get_text(" ", strip=True)})
    except Exception as error:
        item["error"] = str(error)
    return item

def inspect_protocol(url):
    item = {"url": url, "status": "failed"}
    try:
        response = fetch(url)
        soup = BeautifulSoup(response.text, "html.parser")
        text = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))
        if not any(term in text.lower() for term in ("протокол", "счет", "счёт")):
            raise RuntimeError("response does not contain protocol markers")
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        item["text"] = text[:14000]
        item["html"] = response.text if url in {
            m.get("protocol_url") for m in json.loads(MATCHES.read_text(encoding="utf-8"))
            if str(m.get("season")) == "2023"
        } else ""
    except Exception as error:
        item["error"] = str(error)
    return item

def main():
    matches = json.loads(MATCHES.read_text(encoding="utf-8"))
    known = {
        m.get("protocol_url") for m in matches
        if str(m.get("season")) == "2023" and m.get("protocol_url", "").startswith("https://uffc.ru/tournaments/games/")
    }
    urls = [TEAM_BASE + "?" + urlencode({"season": SEASON_ID, "tournament": "154876"})]
    with ThreadPoolExecutor(max_workers=2) as pool:
        initial = list(pool.map(inspect_listing, urls))
    tournament_ids = set()
    for page in initial:
        for select in page["selects"]:
            if select["name"] and "tournament" in select["name"].lower():
                tournament_ids.update(o["value"] for o in select["options"] if o["value"] and o["value"].isdigit())
        for link in page["links"]:
            m = re.search(r"[?&]tournament=(\d+)", link["url"])
            if m:
                tournament_ids.add(m.group(1))
    tournament_ids = {"154876", "170253"}
    listing_urls = {
        TEAM_BASE + "?" + urlencode({"season": SEASON_ID, "tournament": tid})
        for tid in tournament_ids
    }
    listing_urls.update("https://uffc.ru/tournaments/calendar/?" + urlencode({"tournament": tid}) for tid in tournament_ids)
    with ThreadPoolExecutor(max_workers=2) as pool:
        pages = list(pool.map(inspect_listing, sorted(listing_urls)))
    protocol_urls = known | {
        game["url"].replace("http://", "https://")
        for page in pages for game in page["games"]
    }
    with ThreadPoolExecutor(max_workers=2) as pool:
        protocols = list(pool.map(inspect_protocol, sorted(protocol_urls)))
    OUT.write_text(json.dumps({
        "team_and_calendar_pages": pages,
        "protocols": protocols,
        "known_protocol_count": len(known),
        "discovered_tournament_ids": sorted(tournament_ids),
        "retrieval_policy": "2 attempts; 25-second read timeout; HTTP 500 and MySQL max_user_connections error pages rejected",
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "listing_pages_ok": sum(p["status"] == "ok" for p in pages),
        "discovered_tournament_ids": sorted(tournament_ids),
        "calendar_game_links": sum(len(p["games"]) for p in pages),
        "protocol_candidates": len(protocols),
        "protocol_pages_ok": sum(p["status"] == "ok" for p in protocols),
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
