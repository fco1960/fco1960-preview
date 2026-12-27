import json,re
from io import BytesIO
import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader
H={"User-Agent":"Mozilla/5.0 (compatible; ONTVF-FNL-Importer/1.0)"}
out={}
for url in ["https://tv.fnl.pro/team/orel","https://fnl.pro/leon-b/matches/49829"]:
 try:
  r=requests.get(url,headers=H,timeout=15); soup=BeautifulSoup(r.text,"html.parser")
  out[url]={"bytes":len(r.content),"title":soup.title.get_text(" ",strip=True) if soup.title else None,
   "text":soup.get_text(" ",strip=True)[:6500],
   "match_links":[a.get("href") for a in soup.select("a[href]") if "/leon-b/matches/" in a.get("href","")],
   "inline_scripts":[(x.get("id") or "")+":"+x.get_text(" ",strip=True)[:1800] for x in soup.find_all("script") if not x.get("src") and x.get_text(strip=True)][:8]}
 except Exception as e: out[url]={"error":str(e)}
try:
 url="https://api.2fnl.com/v1.2/proto/?game_id=49709&type=get"
 r=requests.get(url,headers=H,timeout=20); reader=PdfReader(BytesIO(r.content))
 out["protocol_49709"]={"status":r.status_code,"content_type":r.headers.get("content-type"),"pages":[(p.extract_text() or "")[:3500] for p in reader.pages]}
except Exception as e: out["protocol_49829"]={"error":str(e)}
print(json.dumps(out,ensure_ascii=False,indent=2))
