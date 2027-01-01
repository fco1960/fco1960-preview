#!/usr/bin/env python3
"""Read-only discovery of official SFF Center 2023 match protocol links."""
import json, re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin
import requests
import urllib3
from bs4 import BeautifulSoup
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

OUT=Path("data/uffc-2023-link-probe.json")
URLS=[
 "https://uffc.ru/tournaments/command/154871/?season=488&tournament=154876",
 "https://uffc.ru/documentation/?y=2023",
 "https://uffc.ru/news/kristall-mez-probilsya-v-polufinal-kubka-sff-tsentr/",
 "https://www.uffc.ru/news/oryel-stal-obladatelem-kubka-sff-tsentr-2023/",
 "https://uffc.ru/news/pyatyerka-liderov-pervenstva-sff-tsentr-v-1-4-finala-kubka/",
 "https://uffc.ru/news/naznacheniya-sudey-i-inspektorov/",
 "https://uffc.ru/news/naznachenie-arbitrov/",
 "https://uffc.ru/news/?PAGEN_1=82",
]
def inspect(url):
 item={"page":url,"status":"failed","links":[]}
 try:
  with requests.Session() as s:
   s.headers.update({"User-Agent":"Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"})
   r=s.get(url,timeout=(5,8),verify=False); r.raise_for_status()
  soup=BeautifulSoup(r.text,"html.parser")
  item["status"]="ok"
  item["title"]=soup.title.get_text(" ",strip=True) if soup.title else ""
  seen=set()
  for a in soup.find_all("a",href=True):
   href=urljoin(r.url,a["href"]).split("#")[0]
   if "/tournaments/games/" not in href or href in seen: continue
   seen.add(href)
   parent=a
   for _ in range(3):
    if parent.parent: parent=parent.parent
   context=re.sub(r"\s+"," ",parent.get_text(" ",strip=True))[:900]
   item["links"].append({"url":href,"anchor":a.get_text(" ",strip=True),"context":context})
 except Exception as e:
  item["error"]=str(e)
 return item

with ThreadPoolExecutor(max_workers=4) as pool:
 results=list(pool.map(inspect,URLS))
protocol_urls=sorted(set(["https://uffc.ru/tournaments/games/"+str(i)+"/" for i in [154888,154963,184414,184472,175815,183957,183958,183959,183960,206216]] + [x["url"].replace("http://","https://") for page in results for x in page["links"]]))
def inspect_protocol(url):
 item={"url":url,"status":"failed"}
 try:
  with requests.Session() as s:
   s.headers.update({"User-Agent":"Mozilla/5.0 (compatible; ONTVF-Archive-Audit/1.0)"})
   r=s.get(url,timeout=12,verify=False); r.raise_for_status()
  soup=BeautifulSoup(r.text,"html.parser")
  item["status"]="ok"
  item["title"]=soup.title.get_text(" ",strip=True) if soup.title else ""
  item["text"]=re.sub(r"\\s+"," ",soup.get_text(" ",strip=True))[:12000]
 except Exception as e:
  item["error"]=str(e)
 return item
with ThreadPoolExecutor(max_workers=8) as pool:
 protocols=list(pool.map(inspect_protocol,protocol_urls))
OUT.parent.mkdir(parents=True,exist_ok=True)
OUT.write_text(json.dumps({"purpose":"read-only discovery; protocol text from official SFF Center pages","pages":results,"protocols":protocols},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps({"pages":len(results),"ok":sum(x["status"]=="ok" for x in results),"protocol_links":len(protocol_urls),"protocol_pages_read":sum(x["status"]=="ok" for x in protocols),"output":str(OUT)},ensure_ascii=False))
