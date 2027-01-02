#!/usr/bin/env python3
"""Retrieve 2022 SFF Center official calendar and protocols without overloading UFFC."""
import json, re, time
from pathlib import Path
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/uffc-2022-link-probe.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"}
LISTINGS = [
    "https://www.uffc.ru/tournaments/command/437/?season=385&tournament=121016",
    "https://www.uffc.ru/tournaments/calendar/?tournament=126551",
]
FALLBACK_GAME_IDS = [
    121018,121026,121030,124163,124170,126170,126173,126533,126537,126543,
    126552,126553,126554,126555,126556,126557,126559,130673,134116,134117,
    134118,134119,138064,138072,138077,138079,138086,138738,138739,138740,
    138741,138757,138758,138767,138771,138777,149791
]
BAD_MARKERS = (
    "Warning: Target URL returned error",
    "max_user_connections",
    "Internal Server Error",
    "ConnectionException",
    "HTTP 500",
)

def candidates(url):
    return list(dict.fromkeys([
        "https://r.jina.ai/http://" + url.replace("https://", "").replace("http://", ""),
        url,
    ]))

def fetch(url, timeout=10):
    errors=[]
    for candidate in candidates(url):
        try:
            r=requests.get(candidate, headers=HEADERS, timeout=(5, timeout), verify=False)
            body=r.text or ""
            if r.ok and len(body)>300 and not any(marker in body for marker in BAD_MARKERS):
                return r, candidate
            errors.append(f"{candidate}: HTTP {r.status_code}, {len(body)} bytes, error_body={any(marker in body for marker in BAD_MARKERS)}, body={body[:220]!r}")
        except Exception as e:
            errors.append(f"{candidate}: {type(e).__name__}: {e}")
    raise RuntimeError(" | ".join(errors))

def inspect_listing(url):
    item={"url":url,"status":"failed","games":[]}
    try:
        r,via=fetch(url,15)
        soup=BeautifulSoup(r.text,"html.parser")
        text=re.sub(r"\s+"," ",soup.get_text(" ",strip=True))
        links={}
        for a in soup.find_all("a",href=True):
            href=a.get("href","")
            if re.search(r"/tournaments/games/[0-9]+/?",href):
                u=urljoin(url,href).replace("http://","https://")
                label=re.sub(r"\s+"," ",a.get_text(" ",strip=True))
                links[u]=label
        for raw in re.findall(r"https?://[^\s)\]]*/tournaments/games/[0-9]+/?",r.text):
            links.setdefault(raw.replace("http://","https://"),"")
        for raw in re.findall(r"""href=["']([^"']*/tournaments/games/[0-9]+/?)(?:["'])""",r.text):
            links.setdefault(urljoin(url,raw).replace("http://","https://"),"")
        item.update(status="ok",via=via,title=soup.title.get_text(" ",strip=True) if soup.title else "",games=[{"url":u,"label":label} for u,label in sorted(links.items())],text=text[:30000])
    except Exception as e:
        item["error"]=str(e)
    return item

def inspect_protocol(url):
    item={"url":url,"status":"failed"}
    try:
        r,via=fetch(url,10)
        soup=BeautifulSoup(r.text,"html.parser")
        text=re.sub(r"\s+"," ",soup.get_text(" ",strip=True))
        if not any(term in text.lower() for term in ("протокол", "счет", "счёт")):
            raise RuntimeError("response does not contain protocol markers")
        item.update(status="ok",via=via,title=soup.title.get_text(" ",strip=True) if soup.title else "",text=text[:18000])
    except Exception as e:
        item["error"]=str(e)
    return item

def main():
    listings=[]
    for url in LISTINGS:
        listings.append(inspect_listing(url))
        time.sleep(2)
    urls=set()
    for listing in listings:
        urls.update(g["url"] for g in listing.get("games",[]))
    candidate_source="fresh_listing_pages"
    if not urls:
        urls={f"https://www.uffc.ru/tournaments/games/{game_id}/" for game_id in FALLBACK_GAME_IDS}
        candidate_source="37_protocol_urls_preserved_from_previous_successful_listing_extraction"
    protocols=[]
    for index,url in enumerate(sorted(urls),1):
        protocols.append(inspect_protocol(url))
        print(json.dumps({"protocol_index":index,"total":len(urls),"url":url,"status":protocols[-1]["status"],"error":protocols[-1].get("error","")[:300]},ensure_ascii=False),flush=True)
        time.sleep(2)
    protocols.sort(key=lambda x:x["url"])
    result={
        "season":2022,
        "listings":listings,
        "protocols":protocols,
        "protocol_candidates":len(urls),
        "protocol_candidate_source":candidate_source,
        "protocol_pages_ok":sum(x["status"]=="ok" for x in protocols),
        "protocol_pages_failed":sum(x["status"]!="ok" for x in protocols),
        "fetch_policy":"sequential; 2-second pause between requests; HTTP 500 / max_user_connections responses rejected",
    }
    OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({
        "listing_pages_ok":sum(x["status"]=="ok" for x in listings),
        "protocol_candidates":len(urls),
        "protocol_candidate_source":candidate_source,
        "protocol_pages_ok":result["protocol_pages_ok"],
        "protocol_pages_failed":result["protocol_pages_failed"],
        "listing_errors":[x.get("error") for x in listings if x["status"]!="ok"],
    },ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
