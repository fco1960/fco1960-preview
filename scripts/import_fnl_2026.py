#!/usr/bin/env python3
"""Safe FNL 2026 match importer for the ONTVF preview site."""
import argparse, json, re, sys, time, unicodedata
from datetime import datetime
from io import BytesIO
from pathlib import Path
from urllib.parse import urljoin, urlparse
import requests
from bs4 import BeautifulSoup
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
MATCHES = ROOT / "data/matches.json"
PLAYERS = ROOT / "data/players.json"
REPORT = ROOT / "data/import-pilot/fnl-2026-latest.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-FNL-Importer/1.0)"}
MATCH_RE = re.compile(r"/leon-b/matches/(\d+)")
PROTO_RE = re.compile(r"https?://(?:api(?:-2a)?\.2fnl\.com)/v\d+(?:\.\d+)?/proto/\?[^\"'<> ]*game_id=\d+[^\"'<> ]*", re.I)
MONTHS = {"янв":1,"фев":2,"мар":3,"апр":4,"мая":5,"май":5,"июн":6,"июл":7,"авг":8,"сен":9,"окт":10,"ноя":11,"дек":12}
FULL_MONTHS = {"января":1,"февраля":2,"марта":3,"апреля":4,"мая":5,"июня":6,"июля":7,"августа":8,"сентября":9,"октября":10,"ноября":11,"декабря":12}

def get(url):
    r = requests.get(url, headers=HEADERS, timeout=35)
    r.raise_for_status()
    return r

def norm(s):
    return re.sub(r"\s+", " ", s or "").strip()

def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "unknown"

def find_date(text):
    for pat, table in [
        (r"(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+2026", FULL_MONTHS),
        (r"(\d{1,2})\s+(янв|фев|мар|апр|мая|май|июн|июл|авг|сен|окт|ноя|дек)[а-я]*\.?\s*2026", MONTHS),
    ]:
        m = re.search(pat, text, re.I)
        if m:
            month = table.get(m.group(2).lower(), table.get(m.group(2)[:3].lower()))
            if month:
                return f"2026-{month:02d}-{int(m.group(1)):02d}"
    m = re.search(r"2026-(\d{2})-(\d{2})", text)
    if m:
        return f"2026-{m.group(1)}-{m.group(2)}"
    # Match pages often print a date without repeating the season year next to it.
    m = re.search(r"(\d{1,2})\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)", text, re.I)
    if m and "2026" in text:
        return f"2026-{FULL_MONTHS[m.group(2).lower()]:02d}-{int(m.group(1)):02d}"
    return None

def discover_pages():
    queue = ["https://fnl.pro/leon-b/matches", "https://tv.fnl.pro/team/orel", "https://fnl.pro/team/orel"]
    seen, found = set(), {}
    while queue and len(seen) < 40:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.add(url)
        try:
            html = get(url).text
        except Exception as e:
            print(f"WARN {url}: {e}", file=sys.stderr)
            continue
        soup = BeautifulSoup(html, "html.parser")
        for a in soup.select("a[href]"):
            href = urljoin(url, a.get("href", ""))
            m = MATCH_RE.search(urlparse(href).path)
            if m:
                found[m.group(1)] = f"https://fnl.pro/leon-b/matches/{m.group(1)}"
            elif "fnl.pro" in urlparse(href).netloc and ("page=" in href or urlparse(href).path.endswith("/matches")) and len(queue) < 45:
                queue.append(href)
        for mid in re.findall(r"leon-b/matches/(\d{4,6})", html):
            found[mid] = f"https://fnl.pro/leon-b/matches/{mid}"
    return found

def parse_page(url):
    html = get(url).text
    soup = BeautifulSoup(html, "html.parser")
    visible = norm(soup.get_text(" ", strip=True))
    inline = " ".join(x.get_text(" ", strip=True) for x in soup.find_all("script"))
    all_text = visible + " " + inline
    h = soup.find(["h1", "h2"])
    title = norm(h.get_text(" ", strip=True)) if h else ""
    if not title and soup.title:
        title = norm(soup.title.get_text(" ", strip=True))
    title = re.sub(r"\s*[—-]\s*счет матча.*$", "", title, flags=re.I)
    title = re.sub(r"^Матч\s+", "", title, flags=re.I)
    pair = re.search(r"(.{2,60}?)\s*[-–]\s*(.{2,60})", title)
    home_name, away_name = pair.groups() if pair else ("", "")
    home = bool(re.search(r"ор[её]л", home_name, re.I))
    opponent = away_name if home else home_name
    if not opponent:
        m = re.search(r"(?:Орел|Ор[её]л)\s+(.{2,60}?)\s+(?:LEON|Сезон 2026|Матч окончен)", all_text, re.I)
        opponent = norm(m.group(1)) if m else ""
    sm = re.search(r"(?<!\d)(\d{1,2})\s*:\s*(\d{1,2})(?!\d)", all_text)
    gf, ga = (int(sm.group(1)), int(sm.group(2))) if sm else (None, None)
    if not home and gf is not None:
        gf, ga = ga, gf
    rm = re.search(r"(\d{1,2})[- ]й тур", all_text, re.I)
    am = re.search(r"([\d\s\u00a0]+)\s+зрител", all_text, re.I)
    ref = re.search(r"Судья:\s*([^|.]{3,80})", all_text, re.I)
    proto = next(iter(PROTO_RE.findall(html + " " + inline)), None)
    if not proto:
        for a in soup.select("a[href]"):
            href = urljoin(url, a.get("href", ""))
            if "2fnl.com" in href and "/proto/" in href and "game_id=" in href:
                proto = href
                break
    page_id = url.rstrip("/").split("/")[-1]
    if not proto:
        proto = "https://api.2fnl.com/v1.2/proto/?game_id=" + page_id + "&type=get"
    return {
        "source": url, "fnl_match_id": page_id, "date": find_date(all_text),
        "opponent": norm(opponent), "home": home, "gf": gf, "ga": ga,
        "round": int(rm.group(1)) if rm else None,
        "attendance": int(re.sub(r"\D", "", am.group(1))) if am else None,
        "referee": norm(ref.group(1)).split("[")[0] if ref else None,
        "protocol_url": proto, "page_text": all_text, "title": title
    }

def parse_pdf(url, players):
    response = get(url)
    reader = PdfReader(BytesIO(response.content))
    pages = [p.extract_text() or "" for p in reader.pages]
    full = "\n".join(pages)
    if "2026" not in full or not re.search(r"группа\s*3", full, re.I) or not re.search(r"ор[её]л", full, re.I):
        raise ValueError("PDF не подтверждает сезон 2026, группу 3 и участие Орла")
    result = {}
    date = find_date(full)
    if date: result["date"] = date
    m = re.search(r"Стадион:\s*[«\"]?([^»\n]+)", full, re.I)
    if m: result["stadium"] = norm(m.group(1)).strip("»\" ")
    m = re.search(r"Количество зрителей:\s*([\d\s\u00a0]+)", full, re.I)
    if m: result["attendance"] = int(re.sub(r"\D", "", m.group(1)))
    m = re.search(r"Судья:\s*([А-ЯЁ][А-ЯЁа-яё -]{2,60})", full)
    if m: result["referee"] = norm(m.group(1))
    m = re.search(r"([А-ЯЁ][А-ЯЁа-яё -]{4,70})\s+Главный тренер", full)
    if m: result["coach"] = norm(m.group(1))
    by_num = {str(p.get("number")): p["id"] for p in players if p.get("number") is not None}
    own = next((p for p in pages if re.search(r"Команда\s*[«\"]?Ор[её]л", p, re.I)), "")
    if own:
        section = re.split(r"Состав команды", own, maxsplit=1, flags=re.I)[-1]
        parts = re.split(r"Запасные игроки", section, maxsplit=1, flags=re.I)
        starter_text = parts[0]
        bench_text = parts[1].split("Тренерский состав", 1)[0] if len(parts) > 1 else ""
        def roster(txt):
            found = []
            for line in txt.splitlines():
                mm = re.search(r"(?:(?:МФ|К|ВР)\s+)?(\d{1,3})\s+([А-ЯЁ][А-ЯЁа-яё -]+)", norm(line))
                if mm and mm.group(1) in by_num and by_num[mm.group(1)] not in found:
                    found.append(by_num[mm.group(1)])
            return found
        lineup, bench = roster(starter_text), roster(bench_text)
        if lineup: result["lineup"] = lineup
        if bench: result["bench"] = bench
        subblock = re.search(r"Замены(.*?)(?:Судейская информация|Судья:|Подпись судьи)", own, re.S | re.I)
        subs = []
        if subblock:
            for line in subblock.group(1).splitlines():
                mm = re.search(r"^\s*\d+\s+(\d{1,3})\s+(\d{1,3})\s+(\d{1,3}(?:\+\d+)?)\s*$", line)
                if mm:
                    outn, inn, minute = mm.groups()
                    if outn in by_num and inn in by_num:
                        subs.append({"minute": minute, "player_in": by_num[inn], "player_out": by_num[outn]})
        if subs: result["subs"] = subs
    # Official warning table. Keep only records explicitly assigned to Orel.
    events = []
    for page in pages[:3]:
        lines = [norm(x) for x in page.splitlines()]
        for i, line in enumerate(lines):
            mm = re.search(r"(\d{1,3})\s+([А-ЯЁ][А-ЯЁа-яё -]{2,65})", line)
            if mm and i + 1 < len(lines) and re.search(r"ор[её]л", lines[i+1], re.I):
                minute = re.search(r"(\d{1,3}(?:\+\d+)?)$", lines[i+1])
                if minute:
                    pid = by_num.get(mm.group(1)) or slug(mm.group(2))
                    events.append({"minute": minute.group(1), "type": "yellow", "player": pid, "team": "orel"})
    # Goal rows may be split by PDF extraction, so parse rows that stay on one line.
    for line in [norm(x) for x in (pages[0] if pages else "").splitlines()]:
        mm = re.search(r"(\d{1,3})\s+(.{2,45}?)\s+(\d+\s*:\s*\d+)\s+(\d{1,3}(?:\+\d+)?)$", line)
        if mm:
            num, teamname, score, minute = mm.groups()
            is_orel = bool(re.search(r"ор[её]л", teamname, re.I))
            events.append({"minute": minute, "type": "goal", "player": by_num.get(num, f"opponent-{num}") if is_orel else f"opponent-{num}", "team": "orel" if is_orel else "opponent", "score": score.replace(" ", "")})
    if events: result["events"] = events
    return result

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="write candidate records to matches.json")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--delay", type=float, default=.35)
    args = ap.parse_args()
    current = json.loads(MATCHES.read_text(encoding="utf-8"))
    players = json.loads(PLAYERS.read_text(encoding="utf-8"))
    found = discover_pages()
    urls = list(found.values())
    if args.limit: urls = urls[:args.limit]
    candidates, results, errors = [], [], []
    for url in urls:
        try:
            page = parse_page(url)
            if not page["opponent"] or page["gf"] is None or page["ga"] is None:
                continue
            if not re.search(r"ор[её]л", page["page_text"] + " " + page.get("title", ""), re.I):
                continue
            protocol = {}
            if page["protocol_url"]:
                try: protocol = parse_pdf(page["protocol_url"], players)
                except Exception as e: errors.append({"url":url,"stage":"pdf","error":str(e)})
            date = protocol.get("date") or page["date"]
            if not date: raise ValueError("Не удалось определить дату матча")
            mid = f'fnl-{slug(page["opponent"])}-2026-{date}'
            record = {
                "id":mid,"date":date,"season":"2026","tournament":"Вторая лига «Б», группа 3",
                "stage":f'{page["round"]}-й тур' if page["round"] else "Турнир",
                "opponent":page["opponent"],"home":page["home"],"gf":page["gf"],"ga":page["ga"],
                "status":"played","source":url,"source_name":"ФНЛ",
                "detail":f"./match-template.html?id={mid}","url":f"./match-template.html?id={mid}",
                "level":"pro","competition_type":"championship",
                "source_label":"ПРОТОКОЛ (ФНЛ)" if page["protocol_url"] else "ИСТОЧНИК",
                "lineup":[],"bench":[],"subs":[],"events":[],
                "attendance":page["attendance"],"referee":page["referee"],
                "protocol_url":page["protocol_url"],"import_source":"fnl_2026"
            }
            for key in ("lineup","bench","subs","events","attendance","stadium","referee","coach"):
                if protocol.get(key) is not None: record[key] = protocol[key]
            old = next((m for m in current if m.get("source") == url or m.get("id") == mid), None)
            if old:
                for key in ("best_player","best_player_url","telegram","notes","formation","opponent_logo","opponent_city"):
                    if key in old: record[key] = old[key]
                for key in ("lineup","bench","subs","events","referee","stadium","attendance","coach"):
                    if old.get(key) and not protocol.get(key): record[key] = old[key]
            candidates.append(record)
            results.append({"id":mid,"date":date,"opponent":record["opponent"],"score":f'{record["gf"]}:{record["ga"]}',"protocol":bool(page["protocol_url"]),"lineup":len(record["lineup"]),"bench":len(record["bench"]),"events":len(record["events"])})
        except Exception as e:
            errors.append({"url":url,"stage":"match","error":str(e)})
        time.sleep(args.delay)
    merged = list(current)
    index = {m.get("id"):i for i,m in enumerate(merged)}
    for record in candidates:
        if record["id"] in index:
            if args.apply: merged[index[record["id"]]] = record
        else:
            index[record["id"]] = len(merged)
            merged.append(record)
    current_ids = {m.get("id") for m in current}
    report = {
        "generated_at":datetime.utcnow().isoformat(timespec="seconds")+"Z",
        "mode":"apply" if args.apply else "dry-run",
        "discovered_match_pages":len(found),"candidate_records":len(candidates),
        "matches_added":sum(1 for x in candidates if x["id"] not in current_ids),
        "results":results,"errors":errors,
        "safety":"MVP votes and editorial fields are preserved. Default mode never changes matches.json."
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    if args.apply: MATCHES.write_text(json.dumps(merged,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__ == "__main__":
    main()
