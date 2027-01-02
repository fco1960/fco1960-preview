#!/usr/bin/env python3
"""Retrieve 2022 SFF Center official calendar and protocols via direct and Jina Reader routes."""
import json, re, time
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor, as_completed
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

def candidates(url):
    bare = url.replace("https://", "").replace("http://", "")
    encoded = quote(url, safe=":/")
    no_query = url.split("?", 1)[0]
    return [
        "https://r.jina.ai/http://" + bare,
        "https://r.jina.ai/" + encoded,
        "https://r.jina.ai/http://" + no_query.replace("https://", ""),
        url,
        url.replace("https://www.", "https://"),
        url.replace("https://", "http://"),
    ]

def fetch(url, timeout=18):
    errors=[]
    for candidate in candidates(url):
        try:
            r=requests.get(candidate, headers=HEADERS, timeout=(5, timeout), verify=False)
            if r.ok and len(r.text)>500:
                return r, candidate
            errors.append(f"{candidate}: HTTP {r.status_code}, {len(r.text)} bytes, body={r.text[:350]!r}")
        except Exception as e:
            errors.append(f"{candidate}: {type(e).__name__}: {e}")
    raise RuntimeError(" | ".join(errors))

def inspect_listing(url):
    item={"url":url,"status":"failed","games":[]}
    try:
        r,via=fetch(url,25)
        item.update(status="ok",via=via,title=(BeautifulSoup(r.text,"html.parser").title.get_text(" ",strip=True) if BeautifulSoup(r.text,"html.parser").title else ""))
        soup=BeautifulSoup(r.text,"html.parser")
        text=re.sub(r"\\s+"," ",soup.get_text(" ",strip=True))
        found=set(re.findall(r"https?://[^\\s)\\]]*/tournaments/games/\\d+/?",r.text))
        found.update(urljoin(url,m) for m in re.findall(r"""(?:href=["'])([^"']*/tournaments/games/\\d+/?)(?:["'])""",r.text))
        item["games"]=[{"url":u.replace("http://","https://"),"label":""} for u in sorted(found)]
        item["text"]=text[:30000]
    except Exception as e: item["error"]=str(e)
    return item

def inspect_protocol(url):
    item={"url":url,"status":"failed"}
    try:
        r,via=fetch(url,20)
        soup=BeautifulSoup(r.text,"html.parser")
        item.update(status="ok",via=via,title=soup.title.get_text(" ",strip=True) if soup.title else "",text=re.sub(r"\\s+"," ",soup.get_text(" ",strip=True))[:18000])
    except Exception as e: item["error"]=str(e)
    return item

def main():
    with ThreadPoolExecutor(max_workers=2) as pool:
        listings=list(pool.map(inspect_listing,LISTINGS))
    urls=set()
    for listing in listings:
        urls.update(g["url"] for g in listing.get("games",[]))
    # Keep only match pages plausibly belonging to 2022 team/cup; inspect all links if calendar parser is broad.
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures=[pool.submit(inspect_protocol,u) for u in sorted(urls)]
        protocols=[f.result() for f in as_completed(futures)]
    protocols.sort(key=lambda x:x["url"])
    result={"season":2022,"listings":listings,"protocols":protocols,"protocol_candidates":len(urls),"protocol_pages_ok":sum(x["status"]=="ok" for x in protocols)}
    OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"listing_pages_ok":sum(x["status"]=="ok" for x in listings),"protocol_candidates":len(urls),"protocol_pages_ok":result["protocol_pages_ok"],"listing_errors":[x.get("error") for x in listings if x["status"]!="ok"],"protocol_errors":[{"url":x["url"],"error":x.get("error")} for x in protocols if x["status"]!="ok"]},ensure_ascii=False))

if __name__=="__main__": main()
