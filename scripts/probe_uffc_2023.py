#!/usr/bin/env python3
"""Discover and download official SFF Center 2023 match protocols."""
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
ARCHIVES = [f"https://uffc.ru/news/?PAGEN_1={n}" for n in (80, 81, 82)]

def get(url):
    response = requests.get(url, headers=HEADERS, timeout=(6, 12), verify=False)
    response.raise_for_status()
    return response

def parse_page(url):
    item = {"page": url, "status": "failed", "links": [], "news_links": []}
    try:
        response = get(url)
        soup = BeautifulSoup(response.text, "html.parser")
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        seen = set()
        for anchor in soup.find_all("a", href=True):
            href = urljoin(response.url, anchor["href"]).split("#")[0]
            label = anchor.get_text(" ", strip=True)
            if "/tournaments/games/" in href and href not in seen:
                seen.add(href)
                item["links"].append({"url": href, "anchor": label})
            elif "/news/" in href and re.search(r"куб|полуфин|сенсац|финал", label, re.I):
                item["news_links"].append({"url": href, "anchor": label})
    except Exception as error:
        item["error"] = str(error)
    return item

def parse_protocol(url):
    item = {"url": url, "status": "failed"}
    try:
        response = get(url)
        soup = BeautifulSoup(response.text, "html.parser")
        item["status"] = "ok"
        item["title"] = soup.title.get_text(" ", strip=True) if soup.title else ""
        item["text"] = re.sub(r"\s+", " ", soup.get_text(" ", strip=True))[:12000]
    except Exception as error:
        item["error"] = str(error)
    return item

def main():
    matches = json.loads(MATCHES.read_text(encoding="utf-8"))
    known = {
        match.get("protocol_url")
        for match in matches
        if str(match.get("season")) == "2023" and match.get("protocol_url", "").startswith("https://uffc.ru/tournaments/games/")
    }
    with ThreadPoolExecutor(max_workers=4) as pool:
        pages = list(pool.map(parse_page, ARCHIVES))
    news_urls = sorted({entry["url"] for page in pages for entry in page["news_links"]})
    with ThreadPoolExecutor(max_workers=6) as pool:
        articles = list(pool.map(parse_page, news_urls))
    candidate_urls = {f"https://uffc.ru/tournaments/games/{game_id}/" for game_id in range(184415, 184444)}\n    protocol_urls = known | candidate_urls | {
        entry["url"].replace("http://", "https://")
        for page in pages + articles for entry in page["links"]
    }
    with ThreadPoolExecutor(max_workers=8) as pool:
        protocols = list(pool.map(parse_protocol, sorted(protocol_urls)))
    OUT.write_text(json.dumps({
        "archives": pages, "articles": articles, "protocols": protocols,
        "known_protocol_count": len(known),
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "archive_pages_ok": sum(p["status"] == "ok" for p in pages),
        "article_pages": len(articles),
        "official_protocol_urls": len(protocol_urls),
        "protocol_pages_ok": sum(p["status"] == "ok" for p in protocols),
    }, ensure_ascii=False))

if __name__ == "__main__":
    main()
