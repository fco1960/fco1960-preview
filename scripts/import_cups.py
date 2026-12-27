#!/usr/bin/env python3
"""Validate and import Orel cup matches from official Russian Football Union match pages.

Default mode is read-only. --apply writes only records whose source page, date,
competition, stage, teams and score have all been verified.
"""
import argparse
import json
import re
import sys
import time
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
MATCHES = ROOT / "data/matches.json"
MANIFEST = ROOT / "data/cup-import-manifest.json"
REPORT = ROOT / "data/import-pilot/cup-import-latest.json"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ONTVF-Cup-Importer/1.0)"}
MONTHS = {
    "января": 1, "февраля": 2, "марта": 3, "апреля": 4, "мая": 5,
    "июня": 6, "июля": 7, "августа": 8, "сентября": 9, "октября": 10,
    "ноября": 11, "декабря": 12
}

def norm(value):
    return re.sub(r"\s+", " ", value or "").strip()

def norm_name(value):
    return re.sub(r"[^а-яёa-z0-9]+", "", norm(value).casefold().replace("ё", "е"))

def ru_date(value):
    d = date.fromisoformat(value)
    month = list(MONTHS)[d.month - 1]
    return f"{d.day} {month} {d.year}"

def fetch_and_verify(item, session):
    response = session.get(item["url"], timeout=35)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")
    text = norm(soup.get_text(" ", strip=True))
    expected_date = ru_date(item["date"])
    checks = {
        "date": expected_date.casefold() in text.casefold(),
        "competition": item["tournament"].casefold() in text.casefold(),
        "stage": item["source_stage"].casefold() in text.casefold(),
        "home_team": norm_name(item["home_name"]) in norm_name(text),
        "away_team": norm_name(item["away_name"]) in norm_name(text),
        "score": bool(re.search(
            rf"(?<!\d){item['home_score']}\s*:\s*{item['away_score']}(?!\d)", text
        )),
        "match_id": str(item["rfs_id"]) in item["url"],
    }
    failed = [key for key, ok in checks.items() if not ok]
    if failed:
        raise ValueError("Проверка страницы РФС не пройдена: " + ", ".join(failed))
    return {"url": response.url, "checks": checks, "title": norm(soup.title.get_text()) if soup.title else ""}

def to_record(item, old=None):
    record = dict(old or {})
    record.update({
        "id": item["id"],
        "date": item["date"],
        "season": item["season"],
        "competition_season": item["competition_season"],
        "tournament": item["tournament"],
        "stage": item["stage"],
        "opponent": item["opponent"],
        "home": item["home"],
        "gf": item["gf"],
        "ga": item["ga"],
        "status": "played",
        "source": item["url"],
        "protocol_url": item["url"],
        "match_page_url": item["url"],
        "source_name": "РФС",
        "source_label": "ПРОТОКОЛ (РФС)",
        "competition_type": "cup",
        "level": item["level"],
        "detail": f"./match-template.html?id={item['id']}",
        "url": f"./match-template.html?id={item['id']}",
        "import_source": f"rfs_cup_{item['competition_season'].replace('/', '_')}",
        "protocol_completeness": "official_full_protocol_transcribed" if record.get("lineup") and len(record.get("lineup", [])) == 11 and record.get("bench") is not None and record.get("subs") is not None and record.get("events") is not None else "official_full_protocol_linked",
        "local_detail_status": "transcribed_from_official_protocol" if record.get("lineup") and len(record.get("lineup", [])) == 11 and record.get("bench") is not None and record.get("subs") is not None and record.get("events") is not None else "source_link_only",
    })
    return record

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true", help="Записать проверенные кубковые матчи в matches.json")
    args = parser.parse_args()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    current = json.loads(MATCHES.read_text(encoding="utf-8"))
    session = requests.Session()
    session.headers.update(HEADERS)
    results, failures = [], []
    verified = []
    for item in manifest:
        try:
            source = fetch_and_verify(item, session)
            verified.append((item, source))
            results.append({
                "id": item["id"], "date": item["date"], "opponent": item["opponent"],
                "score": f"{item['gf']}:{item['ga']}", "competition": item["tournament"],
                "source": item["url"], "checks": source["checks"], "status": "verified"
            })
        except Exception as exc:
            failures.append({"id": item["id"], "url": item["url"], "error": str(exc)})
            results.append({"id": item["id"], "status": "failed", "error": str(exc)})
        time.sleep(0.15)
    ids = [x["id"] for x in manifest]
    if len(ids) != len(set(ids)):
        failures.append({"error": "Дублирующиеся ID в манифесте"})
    if len(verified) != len(manifest):
        failures.append({"error": f"Проверено страниц {len(verified)}/{len(manifest)}"})
    report = {
        "mode": "apply" if args.apply else "dry-run",
        "manifest_records": len(manifest),
        "verified_sources": len(verified),
        "failures": failures,
        "results": results,
        "write_blocked_on_failure": True
    }
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if failures:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        raise SystemExit("Импорт отменён: есть ошибки проверки официальных источников.")
    if args.apply:
        merged = list(current)
        by_id = {m.get("id"): i for i, m in enumerate(merged)}
        by_source = {m.get("match_page_url") or m.get("source"): i for i, m in enumerate(merged)}
        for item, _ in verified:
            index = by_id.get(item["id"])
            if index is None:
                index = by_source.get(item["url"])
            old = merged[index] if index is not None else None
            record = to_record(item, old)
            if index is None:
                merged.append(record)
            else:
                merged[index] = record
        keys = [(m.get("date"), m.get("competition_season"), m.get("opponent"), m.get("tournament"))
                for m in merged if m.get("competition_type") == "cup" and m.get("id") in ids]
        if len(keys) != len(set(keys)):
            raise SystemExit("Импорт отменён: обнаружены дубли кубковых матчей.")
        MATCHES.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        report["matches_total_after_apply"] = len(merged)
        REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
