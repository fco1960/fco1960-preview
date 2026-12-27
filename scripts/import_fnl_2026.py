#!/usr/bin/env python3
"""Safe FNL importer for current and historical seasons in the preview archive."""
# Apply only after a full-season dry run has no unresolved scan, score, roster, or card-row errors.
# Season-specific application is gated by the historic 28-match safety check.
# Verified archive batch: 28 matches in season 2024; apply after complete dry-run.
# Verified archive batch: 28 matches in season 2025, including three documented PDF-renderer fallbacks.
import argparse, json, re, sys, time, unicodedata
from concurrent.futures import ThreadPoolExecutor, as_completed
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
BACKFILL_IDS_2026 = [49160,49611,49619,49623,49634,49637,49650,49659,49664,49670,49680,49688,49694,49705,49709,49723,49727,49738,49744,49753,49762,49768,49773,49785,49791,49799,49812,49814,49826,49829]
HISTORIC_PROTOCOL_RANGES = {2024: (47000, 48499), 2025: (48000, 49159)}
HISTORIC_EXTRA_IDS = {2024: [], 2025: [48516]}
HISTORIC_FALLBACK_IDS = {2024: [], 2025: [48726, 48869, 48951]}
HISTORIC_PROTOCOL_IDS = {
    2024: [47688,47699,47703,47713,47718,47727,47733,47741,47748,47755,47763,47777,47778,47790,47797,47801,47811,47816,47825,47831,47839,47846,47853,47861,47875,47876,47884,47891],
    2025: [48258,48285,48315,48343,48389,48399,48428,48458,48486,48516,48553,48595,48603,48646,48692,48726,48751,48784,48810,48842,48869,48900,48928,48951,48973,48995,49018,49054]
}
EXPECTED_HISTORIC_MATCHES = {2024: 28, 2025: 28}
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

def find_date(text, season=2026):
    year = int(season)
    for pat, table in [
        (rf"(?:«)?(\d{{1,2}})(?:»)?\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+{year}", FULL_MONTHS),
        (rf"(?:«)?(\d{{1,2}})(?:»)?\s+(янв|фев|мар|апр|мая|май|июн|июл|авг|сен|окт|ноя|дек)[а-я]*\.?\s*{year}", MONTHS),
    ]:
        m = re.search(pat, text, re.I)
        if m:
            month = table.get(m.group(2).lower(), table.get(m.group(2)[:3].lower()))
            if month:
                return f"{year}-{month:02d}-{int(m.group(1)):02d}"
    m = re.search(rf"{year}-(\d{{2}})-(\d{{2}})", text)
    if m:
        return f"{year}-{m.group(1)}-{m.group(2)}"
    m = re.search(r"(?:«)?(\d{1,2})(?:»)?\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)", text, re.I)
    if m and str(year) in text:
        return f"{year}-{FULL_MONTHS[m.group(2).lower()]:02d}-{int(m.group(1)):02d}"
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

def person_label(value):
    parts = norm(value).split()
    if len(parts) < 2:
        return norm(value)
    given = {"Петр":"Пётр", "Артем":"Артём"}.get(parts[1], parts[1])
    return f"{given} {parts[0]}"

def norm_name(value):
    return re.sub(r"[^а-яёa-z0-9]+", "", (value or "").casefold().replace("ё", "е"))

def player_ref(name, number, players):
    tokens = re.findall(r"[А-ЯЁа-яё-]+", name or "")
    if len(tokens) >= 2:
        surname, first = norm_name(tokens[0]), norm_name(tokens[1])
        for p in players:
            if norm_name(p.get("last_name")) == surname and norm_name(p.get("first_name")) == first:
                return p["id"]
    return name.strip() if name else f"Игрок №{number}"

def roster_page(page, players):
    lines = [norm(x) for x in page.splitlines() if norm(x)]
    roster = []
    by_num = {}
    for line in lines:
        m = re.search(r"(?:(?:МФ|К|ВР)\s+){0,2}(\d{1,3})\s+([А-ЯЁ][А-ЯЁа-яё-]+(?:\s+[А-ЯЁ][А-ЯЁа-яё-]+){1,3})", line)
        if m:
            num, name = m.groups()
            ref = player_ref(name, num, players)
            if num not in by_num:
                by_num[num] = ref
                roster.append(ref)
    # A player can be split over two extracted PDF lines (surname/name, then patronymic).
    return roster, by_num

def parse_protocol_bytes(data, game_id, players, season=2026):
    reader = PdfReader(BytesIO(data))
    pages = [p.extract_text() or "" for p in reader.pages]
    first = pages[0] if pages else ""
    full = "\n".join(pages)
    if f"сезона {season} года" not in full.lower() or not re.search(r"группа\s*3", first, re.I) or not re.search(r"ор[её]л", first, re.I):
        raise ValueError(f"PDF не подтверждает сезон {season}, группу 3 и участие Орла")
    result = {"game_id": game_id, "protocol_url": f"https://api.2fnl.com/v1.2/proto/?game_id={game_id}&type=get"}
    m = re.search(r"Группа\s*3,\s*(\d{1,2})-й\s*тур", first, re.I)
    if m: result["round"] = int(m.group(1))
    date = find_date(first, season)
    if date: result["date"] = date
    teams = re.search(r"«([^»]+)»\s+г\.\s*([А-ЯЁа-яё -]+?)\s+«([^»]+)»\s+г\.\s*([А-ЯЁа-яё -]+)", first)
    if not teams:
        raise ValueError("Не удалось прочитать названия команд из шапки протокола")
    home_team, home_city, away_team, away_city = [norm(x) for x in teams.groups()]
    is_home = norm_name(home_team) == norm_name("Орел")
    is_away = norm_name(away_team) == norm_name("Орел")
    if not is_home and not is_away:
        raise ValueError("В протоколе нет матча с участием Орла")
    if is_home:
        result["home"], result["opponent"] = True, away_team
        result["opponent_city"] = away_city
    else:
        result["home"], result["opponent"] = False, home_team
        result["opponent_city"] = home_city
    result["home_team"], result["away_team"] = home_team, away_team
    sm = re.search(r"Результат\s+(\d+)\s*[-–:]\s*(\d+)", first, re.I)
    if sm:
        home_goals, away_goals = int(sm.group(1)), int(sm.group(2))
        result["gf"], result["ga"] = (home_goals, away_goals) if is_home else (away_goals, home_goals)
    m = re.search(r"Стадион:\s*[«\"]?([^»\n]+)", first, re.I)
    if m: result["stadium"] = norm(m.group(1)).strip("»\" ")
    m = re.search(r"Город:\s*([А-ЯЁа-яё -]+)", first, re.I)
    if m: result["stadium"] = (result.get("stadium", "") + ", " + norm(m.group(1))).strip(", ")
    m = re.search(r"Количество зрителей:\s*([\d\s\u00a0]+)", first, re.I)
    if m:
        digits = re.sub(r"\D", "", m.group(1))
        if digits:
            result["attendance"] = int(digits)
    m = re.search(r"Судья:\s*([А-ЯЁ][А-ЯЁа-яё -]+?)\s+кат\.", first, re.I)
    if m: result["referee"] = person_label(m.group(1))
    # The official application is a separate PDF page for each side.
    own_page = next((p for p in pages if re.search(r"Команда\s*[«\"]?Ор[её]л", p, re.I)), "")
    opponent_page = next((p for p in pages if p != own_page and re.search(r"Команда\s*[«\"]?" + re.escape(away_team if is_home else home_team), p, re.I)), "")
    own_lineup, own_numbers = [], {}
    opponent_lineup, opponent_numbers = [], {}
    if own_page:
        section = re.split(r"Команда\s*[«\"]?Ор[её]л[»\"]?", own_page, maxsplit=1, flags=re.I)[-1]
        parts = re.split(r"Запасные игроки", section, maxsplit=1, flags=re.I)
        starters_text = parts[0]
        bench_text = parts[1].split("Тренерский", 1)[0] if len(parts) > 1 else ""
        own_lineup, own_numbers = roster_page(starters_text, players)
        own_bench, bench_numbers = roster_page(bench_text, players)
        own_numbers.update(bench_numbers)
        if own_lineup: result["lineup"] = own_lineup
        if own_bench: result["bench"] = own_bench
        cm = re.search(r"\d+\s+([А-ЯЁ][А-ЯЁа-яё -]{4,70}?)\s+Главный тренер", own_page, re.I)
        if cm: result["coach"] = person_label(cm.group(1))
        subblock = re.search(r"Замена\s+Ушел\s*№\s+Вышел\s*№\s+Минута(.*?)(?:Судья:|Подпись судьи)", own_page, re.S | re.I)
        subs = []
        if subblock:
            for mm in re.finditer(r"(?m)^\s*\d+\s+(\d{1,3})\s+(\d{1,3})\s+(\d{1,3}(?:\+\d*)?)\s*$", subblock.group(1)):
                outn, inn, minute = mm.groups()
                if outn in own_numbers and inn in own_numbers:
                    subs.append({"minute": minute, "player_in": own_numbers[inn], "player_out": own_numbers[outn]})
        if subs: result["subs"] = subs
    if opponent_page:
        op_section = re.split(r"Команда\s*[«\"]?" + re.escape(away_team if is_home else home_team) + r"[»\"]?", opponent_page, maxsplit=1, flags=re.I)[-1]
        op_parts = re.split(r"Запасные игроки", op_section, maxsplit=1, flags=re.I)
        opponent_lineup, opponent_numbers = roster_page(op_parts[0], players)
        if len(op_parts) > 1:
            _, op_bench_numbers = roster_page(op_parts[1].split("Тренерский",1)[0], players)
            opponent_numbers.update(op_bench_numbers)
    # Goal table is on page 1. Its score is always home:away, independent of Orel's venue.
    goal_block = re.search(r"Номер\s+игрока.*?(?:Подпись\s+судьи|$)", first, re.S | re.I)
    events = []
    previous_score = (0, 0)
    goal_rows = 0
    if goal_block:
        for line in goal_block.group(0).splitlines():
            mm = re.search(r"^\s*(\d{1,3})\s+(.+?)\s+(\d+)\s*:\s*(\d+)\s+(\d{1,3}(?:\+\d*)?)\s*$", norm(line))
            if not mm:
                continue
            number, team_name, hscore, ascore, minute = mm.groups()
            current_score = (int(hscore), int(ascore))
            delta = (current_score[0] - previous_score[0], current_score[1] - previous_score[1])
            if delta == (1, 0):
                scoring_side = "home"
            elif delta == (0, 1):
                scoring_side = "away"
            else:
                raise ValueError(
                    f"Нарушена последовательность счёта в таблице голов: {previous_score} -> {current_score} ({minute}')"
                )
            team_key = norm_name(team_name)
            if team_key == norm_name(home_team):
                player_side, player_is_orel = "home", norm_name(home_team) == norm_name("Орел")
            elif team_key == norm_name(away_team):
                player_side, player_is_orel = "away", norm_name(away_team) == norm_name("Орел")
            else:
                raise ValueError(f"Неизвестная команда в строке гола: {team_name!r}")
            mapping = own_numbers if player_is_orel else opponent_numbers
            player = mapping.get(number)
            if not player:
                raise ValueError(f"Не найден игрок №{number} в заявке команды {team_name}")
            event_type = "own_goal" if player_side != scoring_side else "goal"
            events.append({
                "minute": minute, "type": event_type, "player": player,
                "team": "orel" if player_is_orel else "opponent",
                "score": f"{hscore}:{ascore}"
            })
            previous_score = current_score
            goal_rows += 1
    expected_home_score = int(sm.group(1)) if sm else 0
    expected_away_score = int(sm.group(2)) if sm else 0
    if previous_score != (expected_home_score, expected_away_score):
        raise ValueError(
            f"Счёт по таблице голов {previous_score[0]}:{previous_score[1]} не совпадает с шапкой "
            f"{expected_home_score}:{expected_away_score}; строк голов: {goal_rows}"
        )
    # Warnings and dismissals: player rows may wrap across lines in the PDF.
    parse_warnings = []
    def card_rows(section, team_label, kind):
        # Parse each protocol row separately: PDF text can wrap names across lines.
        # Shirt number is the stable key that maps to the official team application.
        lines = section.splitlines()
        blocks, current = [], []
        for line in lines:
            if re.match(r"^\s*\d{1,3}\s+", line):
                if current:
                    blocks.append(" ".join(current))
                current = [line.strip()]
            elif current and norm(line):
                current.append(norm(line))
        if current:
            blocks.append(" ".join(current))
        is_orel = bool(re.search(r"ор[её]л", team_label, re.I))
        mapping = own_numbers if is_orel else opponent_numbers
        parsed_rows = 0
        for block in blocks:
            start = re.match(r"^(\d{1,3})\s+(.+)$", norm(block))
            if not start:
                continue
            number, rest = start.groups()
            row = re.search(r"\b" + re.escape(team_label) + r"\s+(\d{1,3}(?:\+\d*)?)\s+(.+)$", rest, re.I)
            if not row:
                continue
            minute, reason = row.groups()
            name = re.split(r"\b" + re.escape(team_label) + r"\s+", rest, maxsplit=1, flags=re.I)[0]
            player = mapping.get(number)
            # Never guess from a flattened PDF line: adjacent rows can be joined
            # by the PDF text extractor. If the first shirt number belongs to
            # the neighbouring row, recover only from a trailing shirt-number
            # + name that is present in this team's official application.
            if not player:
                tail_candidates = list(re.finditer(
                    r"(?<!\d)(\d{1,3})\s+([А-ЯЁ][А-ЯЁа-яё-]+)\s+([А-ЯЁ][А-ЯЁа-яё-]+)(?:\s+([А-ЯЁ][А-ЯЁа-яё-]+))?\s*$",
                    norm(block)
                ))
                for candidate in reversed(tail_candidates):
                    candidate_number = candidate.group(1)
                    if candidate_number in mapping:
                        player = mapping[candidate_number]
                        break
            if not player:
                parse_warnings.append(
                    f"Не удалось сопоставить карточку: команда={team_label}, номер={number}, минута={minute}, строка={norm(block)!r}"
                )
                continue
            event_type = kind
            if kind == "red" and re.search(r"втор|повтор|две желт|2ЖК", reason, re.I):
                event_type = "second_yellow"
            events.append({"minute": minute, "type": event_type, "player": player, "team": "orel" if is_orel else "opponent", "detail": norm(reason)})
            parsed_rows += 1
        expected_rows = len(re.findall(r"\b" + re.escape(team_label) + r"\s+\d{1,3}(?:\+\d*)?\s+\S+", norm(section), re.I))
        if parsed_rows != expected_rows:
            parse_warnings.append(f"Количество карточек не совпало для {team_label}: распознано {parsed_rows}, строк протокола {expected_rows}")
    warn = full.split("Предупреждения",1)[1].split("Удаления",1)[0] if "Предупреждения" in full else ""
    dismiss = full.split("Удаления",1)[1] if "Удаления" in full else ""
    card_rows(warn, "Орел", "yellow")
    card_rows(warn, result["opponent"], "yellow")
    card_rows(dismiss, "Орел", "red")
    card_rows(dismiss, result["opponent"], "red")
    if parse_warnings:
        raise ValueError("Неполное сопоставление карточек; матч не обновлён: " + " | ".join(parse_warnings))
    def minute_key(e):
        parts = str(e["minute"]).split("+")
        return int(parts[0])*100 + (int(parts[1] or 0) if len(parts)>1 else 0)
    if events: result["events"] = sorted(events, key=minute_key)
    return result

def scan_protocol_ids(ids, workers=16, season=2026):
    def check(gid):
        url = f"https://api.2fnl.com/v1.2/proto/?game_id={gid}&type=get"
        last_error = None
        for attempt in range(3):
            try:
                response = requests.get(url, headers=HEADERS, timeout=(8,18))
                if response.status_code in (400,404):
                    return "skip", gid, None
                if response.status_code != 200:
                    raise RuntimeError(f"HTTP {response.status_code}, {response.headers.get('content-type')}")
                if "pdf" not in response.headers.get("content-type","").lower():
                    body = response.text[:500]
                    if "TCPDF ERROR" in body or "open image file" in body:
                        last_error = f"PDF renderer failed: {norm(body)}"
                        if attempt < 2:
                            time.sleep(1.0 * (attempt + 1))
                            continue
                        return "failed", gid, last_error
                    return "skip", gid, None
                data = response.content
                first = PdfReader(BytesIO(data)).pages[0].extract_text() or ""
                if f"сезона {season} года" not in first.lower() or not re.search(r"группа\s*3", first, re.I):
                    return "skip", gid, None
                teams = re.search(r"«([^»]+)»\s+г\.\s*([А-ЯЁа-яё -]+?)\s+«([^»]+)»\s+г\.\s*([А-ЯЁа-яё -]+)", first)
                if teams and (norm_name(teams.group(1)) == norm_name("Орел") or norm_name(teams.group(3)) == norm_name("Орел")):
                    return "found", gid, data
                return "skip", gid, None
            except Exception as e:
                last_error = str(e)
                if attempt < 2:
                    time.sleep(0.8 * (attempt + 1))
        return "failed", gid, last_error
    found, failures = [], []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(check, gid) for gid in ids]
        for future in as_completed(futures):
            status, gid, data = future.result()
            if status == "found":
                found.append((gid, data))
            elif status == "failed":
                failures.append({"game_id":gid,"error":data})
    return sorted(found, key=lambda x:x[0]), sorted(failures,key=lambda x:x["game_id"])

def discover_recent_ids():
    """Get the latest completed Orel match IDs from the FNL TV team page."""
    url = "https://tv.fnl.pro/team/orel"
    html = get(url).text
    ids = set(re.findall(r"leon-b/matches/(\d{4,6})", html))
    if not ids:
        soup = BeautifulSoup(html, "html.parser")
        for a in soup.select("a[href]"):
            m = MATCH_RE.search(urlparse(urljoin(url, a.get("href",""))).path)
            if m:
                ids.add(m.group(1))
    return sorted((int(x) for x in ids), reverse=True)[:12]

def historic_fallback_records(season):
    """Verified non-PDF fallbacks for FNL protocols whose PDF renderer is broken."""
    if season != 2025:
        return []
    tournament = "Вторая лига «Б», группа 3"
    def make(mid, date, rnd, opponent, home, gf, ga, page, lineup=None, subs=None, events=None):
        record = {
            "id": mid, "date": date, "season": "2025", "tournament": tournament,
            "stage": f"{rnd}-й тур", "opponent": opponent, "home": home,
            "gf": gf, "ga": ga, "status": "played", "source": page,
            "match_page_url": page, "source_name": "ФНЛ / официальный отчёт ФК «Орёл»",
            "detail": f"./match-template.html?id={mid}", "url": f"./match-template.html?id={mid}",
            "level": "pro", "competition_type": "championship",
            "source_label": "МАТЧЕВЫЙ ОТЧЁТ (ФНЛ / ФК «ОРЁЛ»)",
            "import_source": "fnl_2025_verified_fallback",
            "lineup": lineup or [], "subs": sorted(subs or [], key=lambda s: int(str(s.get("minute","0")).split("+")[0])),
            "events": events or []
        }
        metadata = {
            "fnl-spartak-tambov-2025-2025-08-03": {
                "attendance": 3372, "referee": "Сергей Колесник",
                "stadium": "Центральный стадион им. В.И. Ленина, Орёл"
            },
            "fnl-rotor-2-2025-2025-09-06": {
                "attendance": 215, "referee": "Семён Медведев",
                "stadium": "Стадион «Зенит», Волгоград"
            },
            "fnl-arsenal-2-2025-2025-09-27": {
                "attendance": 3433, "referee": "Дмитрий Прокопов",
                "stadium": "Центральный стадион им. В.И. Ленина, Орёл"
            }
        }
        record.update(metadata.get(mid, {}))
        return record
    return [
        make("fnl-spartak-tambov-2025-2025-08-03","2025-08-03",17,"Спартак Тамбов",True,0,2,
             "https://fnl.pro/leon-b/matches/48726",
             lineup=["zemskov","kopylov","Семён Черепанов","sokol","khmelevskoy","Иван Ставцев","yakushin","izotov_pavel","borisov_georgiy","Артём Лукша","Гоча Гогричиани"],
             subs=[
                {"minute":"46","player_in":"Максим Левин","player_out":"Александр Попович"},
                {"minute":"57","player_in":"Максим Тарасов","player_out":"izotov_pavel"},
                {"minute":"66","player_in":"gordienko","player_out":"kopylov"},
                {"minute":"66","player_in":"Сергей Лузин","player_out":"khmelevskoy"},
                {"minute":"66","player_in":"Сергей Петерсон","player_out":"yakushin"},
                {"minute":"66","player_in":"merkulov","player_out":"Артём Лукша"}],
             events=[
                {"minute":"41","type":"yellow","player":"Александр Попович","team":"orel"},
                {"minute":"55","type":"goal","player":"Антон Пенчелюзов","team":"opponent","score":"0:1"},
                {"minute":"56","type":"yellow","player":"Роман Петров","team":"opponent"},
                {"minute":"59","type":"goal","player":"Андрей Малолетов","team":"opponent","score":"0:2"},
                {"minute":"64","type":"yellow","player":"Артём Миронов","team":"opponent"},
                {"minute":"89","type":"yellow","player":"Сергей Лузин","team":"orel"},
                {"minute":"90+3","type":"yellow","player":"Семён Черепанов","team":"orel"}]),
        make("fnl-rotor-2-2025-2025-09-06","2025-09-06",22,"Ротор-2",False,2,1,
             "https://www.fc-orel.ru/press-center/news/pobeda-na-beregu-volgi-rotor-2-oryel-1-2/",
             lineup=["zemskov","gordienko","sokol","kopylov","Семён Черепанов","Сергей Лузин",
                     "Иван Ставцев","Иван Щербаков","Максим Тарасов","Артём Лукша","Гоча Гогричиани"],
             subs=[
                {"minute":"65","player_in":"khmelevskoy","player_out":"Сергей Лузин"},
                {"minute":"86","player_in":"Сергей Петерсон","player_out":"Иван Щербаков"},
                {"minute":"86","player_in":"merkulov","player_out":"Максим Тарасов"},
                {"minute":"72","player_in":"borisov_georgiy","player_out":"Артём Лукша"},
                {"minute":"72","player_in":"bugaenko","player_out":"Гоча Гогричиани"}],
             events=[
                {"minute":"25","type":"goal","player":"Максим Тарасов","team":"orel","score":"0:1"},
                {"minute":"41","type":"yellow","player":"Гоча Гогричиани","team":"orel"},
                {"minute":"44","type":"yellow","player":"Мальцев","team":"opponent"},
                {"minute":"68","type":"goal","player":"Ципуштанов","team":"opponent","score":"1:1"},
                {"minute":"84","type":"goal","player":"bugaenko","team":"orel","score":"1:2"}]),
        make("fnl-arsenal-2-2025-2025-09-27","2025-09-27",25,"Арсенал-2",True,1,2,
             "https://www.fc-orel.ru/press-center/news/vsem-seriyam-prihodit-konets-ustupaem-na-svoem-pole-arsenalu-2/",
             lineup=["zemskov","sokol","gordienko","Иван Ставцев","kopylov","Семён Черепанов",
                     "Сергей Петерсон","Максим Тарасов","borisov_georgiy","Сергей Лузин","Гоча Гогричиани"],
             subs=[
                {"minute":"34","player_in":"bugaenko","player_out":"borisov_georgiy"},
                {"minute":"56","player_in":"merkulov","player_out":"Сергей Петерсон"},
                {"minute":"56","player_in":"izotov_pavel","player_out":"Максим Тарасов"},
                {"minute":"88","player_in":"leonov","player_out":"Иван Ставцев"}],
             events=[
                {"minute":"9","type":"yellow","player":"Сергей Петерсон","team":"orel"},
                {"minute":"13","type":"goal","player":"Обрывков","team":"opponent","score":"0:1"},
                {"minute":"31","type":"goal","player":"Хабибов","team":"opponent","score":"0:2"},
                {"minute":"46","type":"yellow","player":"bugaenko","team":"orel"},
                {"minute":"54","type":"yellow","player":"Семён Черепанов","team":"orel"},
                {"minute":"58","type":"yellow","player":"Сергей Лузин","team":"orel"},
                {"minute":"64","type":"yellow","player":"Григорьев","team":"opponent"},
                {"minute":"83","type":"goal","player":"Гоча Гогричиани","team":"orel","score":"1:2"},
                {"minute":"89","type":"yellow","player":"Гоча Гогричиани","team":"orel"},
                {"minute":"90","type":"yellow","player":"sokol","team":"orel"}])
    ]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="write validated records to data/matches.json")
    ap.add_argument("--season", type=int, default=2026)
    ap.add_argument("--recent", action="store_true", help="discover latest match IDs from the FNL TV team page")
    ap.add_argument("--limit", type=int, default=0, help="scan only the first N protocol IDs")
    ap.add_argument("--workers", type=int, default=16)
    args = ap.parse_args()
    season = args.season
    current = json.loads(MATCHES.read_text(encoding="utf-8"))
    players = json.loads(PLAYERS.read_text(encoding="utf-8"))
    if args.recent:
        ids = discover_recent_ids()
    elif season in HISTORIC_PROTOCOL_IDS:
        ids = list(HISTORIC_PROTOCOL_IDS[season])
    elif season in HISTORIC_PROTOCOL_RANGES:
        first_id, last_id = HISTORIC_PROTOCOL_RANGES[season]
        ids = sorted(set(range(first_id, last_id + 1)) | set(HISTORIC_EXTRA_IDS.get(season, [])))
    elif season == 2026:
        ids = list(BACKFILL_IDS_2026)
    else:
        raise ValueError(f"Для сезона {season} не задан безопасный диапазон протоколов ФНЛ")
    if args.limit:
        ids = ids[:args.limit]
    found, scan_failures = scan_protocol_ids(ids, workers=args.workers, season=season)
    candidates, results, errors = [], [], []
    for game_id, pdf_bytes in found:
        protocol_url = f"https://api.2fnl.com/v1.2/proto/?game_id={game_id}&type=get"
        try:
            p = parse_protocol_bytes(pdf_bytes, game_id, players, season=season)
            if not all(k in p for k in ("date","opponent","gf","ga","home")):
                raise ValueError("В протоколе не хватает обязательных полей матча")
            match_url = f"https://fnl.pro/leon-b/matches/{game_id}"
            mid = f'fnl-{slug(p["opponent"])}-{season}-{p["date"]}'
            old = next((m for m in current if str(m.get("season")) == str(season) and m.get("date") == p["date"] and norm_name(m.get("opponent")) == norm_name(p["opponent"])), None)
            record = dict(old or {})
            record.update({
                "id": old.get("id") if old else mid,
                "date": p["date"], "season": str(season),
                "tournament": "Вторая лига «Б», группа 3",
                "stage": f'{p.get("round")}-й тур' if p.get("round") else "Турнир",
                "opponent": p["opponent"], "home": p["home"],
                "gf": p["gf"], "ga": p["ga"], "status": "played",
                "source": protocol_url, "match_page_url": match_url, "source_name": "ФНЛ",
                "detail": (old or {}).get("detail") or f"./match-template.html?id={old.get('id') if old else mid}",
                "url": (old or {}).get("url") or f"./match-template.html?id={old.get('id') if old else mid}",
                "level": "pro", "competition_type": "championship",
                "source_label": "ПРОТОКОЛ (ФНЛ)", "protocol_url": protocol_url,
                "import_source": f"fnl_{season}"
            })
            for key in ("lineup","bench","subs","stadium","attendance","referee","coach"):
                if p.get(key) is not None:
                    record[key] = p[key]
            # Preserve hand-entered assists, penalty labels, MVP/editorial data and any extra timeline events.
            if p.get("events"):
                merged_events = []
                old_events = list((old or {}).get("events", []))
                card_types = ("yellow", "red", "second_yellow")
                # Protocol card rows are authoritative; discard old card events,
                # which may have been attached to a neighbouring player by the
                # previous flattened-text parser.
                old_non_cards = [oe for oe in old_events if oe.get("type") not in card_types]
                used = set()
                for event in p["events"]:
                    is_goal = event.get("type") in ("goal", "own_goal")
                    if is_goal:
                        # The running score uniquely identifies a goal row, even
                        # when an old manual entry used a different minute/player slug.
                        match_index = next((i for i, oe in enumerate(old_non_cards)
                            if i not in used and oe.get("type") in ("goal", "penalty_goal", "own_goal")
                            and oe.get("team") == event.get("team")
                            and str(oe.get("score")) == str(event.get("score"))), None)
                    else:
                        match_index = next((i for i, oe in enumerate(old_non_cards)
                            if i not in used and str(oe.get("minute")) == str(event.get("minute"))
                            and str(oe.get("player")) == str(event.get("player"))
                            and oe.get("team") == event.get("team")), None)
                    if match_index is not None:
                        used.add(match_index)
                        merged = dict(event)
                        merged.update(old_non_cards[match_index])
                        merged.update({k:event[k] for k in ("minute","player","team","score") if k in event})
                        if event.get("type") == "own_goal":
                            merged["type"] = "own_goal"
                        elif old_non_cards[match_index].get("type") == "penalty_goal":
                            merged["type"] = "penalty_goal"
                        merged_events.append(merged)
                    else:
                        merged_events.append(event)
                # Protocol goal rows are authoritative. Keep manual assists and penalty
                # labels on exact minute/player matches, but never retain stale duplicate
                # goal rows that the official score sequence does not contain.
                protocol_goals = [e for e in p["events"] if e.get("type") in ("goal", "own_goal")]
                for i, oe in enumerate(old_non_cards):
                    if i in used:
                        continue
                    if oe.get("type") in ("goal", "penalty_goal", "own_goal"):
                        if any(
                            oe.get("team") == pe.get("team")
                            and str(oe.get("score")) == str(pe.get("score"))
                            for pe in protocol_goals
                        ):
                            continue
                    merged_events.append(oe)
                record["events"] = merged_events
            elif old and old.get("events"):
                record["events"] = old["events"]
            candidates.append(record)
            results.append({
                "game_id":game_id,"round":p.get("round"),"date":p["date"],
                "opponent":p["opponent"],"home":p["home"],
                "score":f'{p["gf"]}:{p["ga"]}',
                "lineup":len(p.get("lineup",[])),"bench":len(p.get("bench",[])),
                "subs":len(p.get("subs",[])),"events":len(p.get("events",[])),
                "cards":[{"minute":e.get("minute"),"type":e.get("type"),"player":e.get("player"),"team":e.get("team")} for e in p.get("events",[]) if e.get("type") in ("yellow","red","second_yellow")],
                "goals":[{"minute":e.get("minute"),"type":e.get("type"),"player":e.get("player"),"team":e.get("team"),"score":e.get("score")} for e in p.get("events",[]) if e.get("type") in ("goal","own_goal")],
                "attendance":p.get("attendance"),"referee":p.get("referee")
            })
        except Exception as e:
            errors.append({"game_id":game_id,"protocol_url":protocol_url,"error":str(e)})
    fallback_records = historic_fallback_records(season)
    fallbacks_added = 0
    for record in fallback_records:
        # Prefer a successfully parsed official PDF protocol; use the documented
        # match-report fallback only when that exact match was not parsed.
        if any(x.get("date") == record["date"]
               and norm_name(x.get("opponent")) == norm_name(record["opponent"])
               for x in candidates):
            continue
        old = next((m for m in current if str(m.get("season")) == str(season)
                    and m.get("date") == record["date"]
                    and norm_name(m.get("opponent")) == norm_name(record["opponent"])), None)
        if old:
            record["id"] = old["id"]
            record["detail"] = old.get("detail") or record["detail"]
            record["url"] = old.get("url") or record["url"]
        if record["date"] == "2025-08-03":
            record["secondary_source"] = "https://footballprogram.narod.ru/s2025.html"
            record["source_name"] = "ФНЛ / архив программы матча"
            record["source_label"] = "МАТЧЕВЫЙ ОТЧЁТ (ФНЛ / ПРОГРАММА)"
        elif record["date"] == "2025-09-06":
            record["match_page_url"] = "https://fnl.pro/leon-b/matches/48869"
        elif record["date"] == "2025-09-27":
            record["match_page_url"] = "https://fnl.pro/leon-b/matches/48951"
        candidates.append(record)
        fallbacks_added += 1
        results.append({
            "round": int(record["stage"].split("-")[0]), "date": record["date"],
            "opponent": record["opponent"], "home": record["home"],
            "score": f'{record["gf"]}:{record["ga"]}',
            "lineup": len(record.get("lineup",[])), "bench": 0,
            "subs": len(record.get("subs",[])), "events": len(record.get("events",[])),
            "fallback_source": record["source"]
        })
    merged = list(current)
    index = {m.get("id"):i for i,m in enumerate(merged)}
    current_ids = {m.get("id") for m in current}
    current_by_id = {m.get("id"):m for m in current}
    for record in candidates:
        if record["id"] in index:
            merged[index[record["id"]]] = record
        else:
            index[record["id"]] = len(merged)
            merged.append(record)
    matches_updated = sum(1 for record in candidates if record["id"] in current_ids and record != current_by_id.get(record["id"]))
    has_changes = merged != current
    report = {
        "generated_at":datetime.now().astimezone().isoformat(timespec="seconds"),
        "mode":"apply" if args.apply else "dry-run",
        "season":season,"recent_mode":args.recent,
        "protocol_ids_scanned":len(ids),
        "orel_group3_protocols_found":len(found),
        "scan_failures":scan_failures,
        "candidate_records":len(candidates),
        "fallback_records":fallbacks_added,
        "matches_added":sum(1 for x in candidates if x["id"] not in current_ids),
        "matches_updated":matches_updated,"has_changes":has_changes,
        "results":results,"errors":errors,
        "safety":"Official FNL Group 3 protocols are imported where available; documented match-report fallbacks are labelled separately. Existing editorial fields are preserved. Default mode never changes matches.json."
    }
    report_path = ROOT / f"data/import-pilot/fnl-{season}-latest.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    if args.apply and args.recent and scan_failures:
        raise SystemExit(
            f"Отмена записи: недоступны протоколы последних матчей: {len(scan_failures)}. "
            "Проверьте отчёт сканирования; архив не изменён."
        )
    if args.apply and season in EXPECTED_HISTORIC_MATCHES:
        expected = EXPECTED_HISTORIC_MATCHES[season]
        keys = [(r.get("date"), norm_name(r.get("opponent"))) for r in candidates]
        duplicates = sorted({k for k in keys if keys.count(k) > 1})
        known_fallback_ids = set(HISTORIC_FALLBACK_IDS.get(season, []))
        unresolved_scan_failures = [x for x in scan_failures if x.get("game_id") not in known_fallback_ids]
        if len(candidates) != expected or unresolved_scan_failures or errors or duplicates:
            raise SystemExit(
                f"Отмена записи: сезон {season}, кандидатов {len(candidates)}/{expected}, "
                f"неразрешённых ошибок сканирования {len(unresolved_scan_failures)}, ошибок протокола {len(errors)}, "
                f"дубликатов {len(duplicates)}. matches.json не изменён."
            )
    if args.apply:
        MATCHES.write_text(json.dumps(merged,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=False,indent=2))

if __name__ == "__main__":
    main()
