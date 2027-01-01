#!/usr/bin/env python3
"""Discover SFF 2023 match protocols from the official team and tournament calendars."""
import json, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin
import requests, urllib3
from bs4 import BeautifulSoup

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/uffc-2023-link-probe.json"
MATCHES = ROOT / "data/matches.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"}
TEAM = "https://uffc.ru/tournaments/command/154871/?season=488&tournament=154876"
CALENDAR = "https://uffc.ru/tournaments/calendar/?tournament=154876"

def fetch(url):
    response = requests.get(url, headers=HEADERS, timeout=(6, 12), verify=False)
    response.raise_for_status()
    return response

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
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        item["text"] = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))[:14000]
    except Exception as error:
        item["error"] = str(error)
    return item

def main():
    matches = json.loads(MATCHES.read_text(encoding="utf-8"))
    known = {
        m.get("protocol_url") for m in matches
        if str(m.get("season")) == "2023" and m.get("protocol_url", "").startswith("https://uffc.ru/tournaments/games/")
    }
    listings = [TEAM, CALENDAR]
    with ThreadPoolExecutor(max_workers=2) as pool:
        pages = list(pool.map(inspect_listing, listings))
    candidate_ids = (
        list(range(154870, 155010)) + list(range(175800, 175840)) +
        list(range(183950, 183975)) + list(range(184390, 184500)) +
        list(range(206200, 206230))
    )
    candidates = {f"https://uffc.ru/tournaments/games/{i}/" for i in candidate_ids}
    candidates.update(known)
    candidates.update(g["url"] for p in pages for g in p["games"])
    with ThreadPoolExecutor(max_workers=16) as pool:
        protocols = list(pool.map(inspect_protocol, sorted(candidates)))
    OUT.write_text(json.dumps({
        "team_and_calendar_pages": pages,
        "protocols": protocols,
        "known_protocol_count": len(known),
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "listing_pages_ok": sum(p["status"] == "ok" for p in pages),
        "calendar_game_links": sum(len(p["games"]) for p in pages),
        "protocol_candidates": len(protocols),
        "protocol_pages_ok": sum(p["status"] == "ok" for p in protocols),
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
