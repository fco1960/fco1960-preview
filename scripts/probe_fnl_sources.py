import json, re
from urllib.parse import urljoin
import requests
from bs4 import BeautifulSoup

H={"User-Agent":"Mozilla/5.0 (compatible; ONTVF-FNL-Importer/1.0)"}
URLS=[
 "https://tv.fnl.pro/team/orel",
 "https://fnl.pro/team/orel",
 "https://fnl.pro/leon-b/matches",
 "https://fnl.pro/leon-b/matches/49829",
 "https://fnl.pro/leon-b/matches/49826",
 "https://fnl.pro/leon-b/matches/49813",
]
out={"pages":[],"scripts":[]}
seen=set()
for url in URLS:
 try:
  r=requests.get(url,headers=H,timeout=25); r.raise_for_status()
  soup=BeautifulSoup(r.text,"html.parser")
  page={"url":url,"status":r.status_code,"bytes":len(r.content),"title":soup.title.get_text(" ",strip=True) if soup.title else None,
        "text":soup.get_text(" ",strip=True)[:2200],
        "links":[a.get("href") for a in soup.select("a[href]") if any(x in a.get("href","") for x in ("matches","api.","game_id","team/"))][:80],
        "scripts":[urljoin(url,s.get("src")) for s in soup.select("script[src]")]}
  out["pages"].append(page)
  for src in page["scripts"]:
   if src in seen or len(seen)>=24: continue
   seen.add(src)
   try:
    js=requests.get(src,headers=H,timeout=20).text
    hits=[]
    for pat in [r"https?[^\"' ]{0,180}",r"[/][A-Za-z0-9_?=&./-]*(?:match|game|team|calendar|schedule|protocol|fixture)[A-Za-z0-9_?=&./-]*"]:
     hits += re.findall(pat,js,re.I)
    hits=[x for x in hits if any(k in x.lower() for k in ("api","match","game","team","calendar","schedule","proto","fixture"))]
    if hits: out["scripts"].append({"url":src,"bytes":len(js),"hits":list(dict.fromkeys(hits))[:100]})
   except Exception as e: out["scripts"].append({"url":src,"error":str(e)})
 except Exception as e: out["pages"].append({"url":url,"error":str(e)})
print(json.dumps(out,ensure_ascii=False,indent=2))
