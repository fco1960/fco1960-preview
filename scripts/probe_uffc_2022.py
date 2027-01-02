#!/usr/bin/env python3
"""Fetch the official 2022 SFF Center team calendar, cup calendar and linked protocols."""
import json, re, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin
import requests, urllib3
from bs4 import BeautifulSoup

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/uffc-2022-link-probe.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"}
LISTINGS = [
    "https://uffc.ru/tournaments/command/437/?season=385&tournament=121016",
    "https://uffc.ru/tournaments/calendar/?tournament=126551",
]

def fetch(url):
    candidates = [url]
    if "://uffc.ru/" in url:
        candidates.append(url.replace("://uffc.ru/", "://www.uffc.ru/"))
    last_error = None
    for attempt in range(2):
        for candidate in candidates:
            try:
                response = requests.get(candidate, headers=HEADERS, timeout=(10, 35), verify=False)
                response.raise_for_status()
                return response
            except requests.RequestException as error:
                last_error = error
        time.sleep(min(5 * (attempt + 1), 25))
    raise last_error

def inspect_listing(url):
    item = {"url": url, "status": "failed", "games": []}
    try:
        response = fetch(url)
        soup = BeautifulSoup(response.text, "html.parser")
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        for a in soup.find_all("a", href=True):
            href = urljoin(response.url, a["href"]).split("#")[0]
            if "/tournaments/games/" in href:
                item["games"].append({"url": href.replace("http://", "https://"), "label": a.get_text(" ", strip=True)})
        # Preserve all visible fixture rows, even if a protocol anchor is missing.
        item["text"] = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))[:30000]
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
        item["text"] = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))[:20000]
        item["html"] = response.text
    except Exception as error:
        item["error"] = str(error)
    return item

def main():
    with ThreadPoolExecutor(max_workers=12) as pool:
        listings = list(pool.map(inspect_listing, LISTINGS))
    league_urls = {g["url"] for g in listings[0].get("games", [])}
    cup_urls = {g["url"] for g in listings[1].get("games", []) if "Русичи" in g.get("label", "")}
    if not cup_urls:
        cup_urls = {g["url"] for g in listings[1].get("games", [])}
    urls = sorted(league_urls | cup_urls)
    with ThreadPoolExecutor(max_workers=2) as pool:
        protocols = list(pool.map(inspect_protocol, urls))
    OUT.write_text(json.dumps({
        "team_season": 2022,
        "official_team_id": 437,
        "league_tournament_id": 121016,
        "cup_tournament_id": 126551,
        "listings": listings,
        "protocols": protocols,
        "protocol_candidates": len(urls),
        "protocol_pages_ok": sum(p["status"] == "ok" for p in protocols),
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "listing_pages_ok": sum(p["status"] == "ok" for p in listings),
        "protocol_candidates": len(urls),
        "protocol_pages_ok": sum(p["status"] == "ok" for p in protocols),
        "failed_protocols": [p["url"] for p in protocols if p["status"] != "ok"],
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
