#!/usr/bin/env python3
"""Read-only discovery of official SFF Center 2023 semifinal protocols."""
import json, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin
import requests, urllib3
from bs4 import BeautifulSoup
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
OUT=Path("data/uffc-2023-link-probe.json")
URLS=[
 "https://uffc.ru/news/605--lr?PAGEN_1=82",
 "https://www.uffc.ru/news/605--lr?PAGEN_1=82",
]
def inspect(url):
 item={"page":url,"status":"failed","links":[],"news_links":[]}
 try:
  with requests.Session() as s:
   s.headers.update({"User-Agent":"Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"})
   r=s.get(url,timeout=(5,8),verify=False); r.raise_for_status()
  soup=BeautifulSoup(r.text,"html.parser")
  item["status"]="ok"; item["title"]=soup.title.get_text(" ",strip=True) if soup.title else ""
  seen=set()
  for a in soup.find_all("a",href=True):
   href=urljoin(r.url,a["href"]).split("#")[0]
   label=a.get_text(" ",strip=True)
   if "/tournaments/games/" in href:
    if href not in seen:
     seen.add(href); item["links"].append({"url":href,"anchor":label})
   elif "Без сенсаций" in label or "Финальная битва" in label:
    item["news_links"].append({"url":href,"anchor":label})
 except Exception as e: item["error"]=str(e)
 return item
with ThreadPoolExecutor(max_workers=2) as pool:
 pages=list(pool.map(inspect,URLS))
news_urls=sorted({x["url"] for p in pages for x in p["news_links"]})
with ThreadPoolExecutor(max_workers=2) as pool:
 articles=list(pool.map(inspect,news_urls))
protocol_urls=sorted({x["url"].replace("http://","https://") for p in pages+articles for x in p["links"]})
def get_protocol(url):
 item={"url":url,"status":"failed"}
 try:
  r=requests.get(url,headers={"User-Agent":"Mozilla/5.0"},timeout=(5,8),verify=False); r.raise_for_status()
  soup=BeautifulSoup(r.text,"html.parser")
  item["status"]="ok"; item["title"]=soup.title.get_text(" ",strip=True) if soup.title else ""
  item["text"]=re.sub(r"\s+"," ",soup.get_text(" ",strip=True))[:8000]
 except Exception as e: item["error"]=str(e)
 return item
with ThreadPoolExecutor(max_workers=2) as pool:
 protocols=list(pool.map(get_protocol,protocol_urls))
OUT.parent.mkdir(parents=True,exist_ok=True)
OUT.write_text(json.dumps({"pages":pages,"articles":articles,"protocols":protocols},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({"pages":len(pages),"ok":sum(p["status"]=="ok" for p in pages),"articles":len(articles),"protocols":len(protocols)},ensure_ascii=False))
