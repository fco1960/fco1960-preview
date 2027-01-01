#!/usr/bin/env python3
"""Static integrity checks for the combined match archive."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
matches = json.loads((ROOT / "data/matches.json").read_text(encoding="utf-8"))
opponents = json.loads((ROOT / "data/opponents.json").read_text(encoding="utf-8"))["opponents"]
ids = [m.get("id") for m in matches]
assert len(ids) == len(set(ids)), "Duplicate match IDs"
cups = [m for m in matches if m.get("competition_type") == "cup"]
assert len(cups) == 15, f"Expected 15 cup matches, got {len(cups)}"
assert len([m for m in cups if m.get("competition_season") == "2024/2025"]) == 3
assert len([m for m in cups if m.get("competition_season") == "2025/2026"]) == 1
assert len([m for m in cups if m.get("competition_season") == "2026/2027"]) == 1
assert len([m for m in cups if m.get("competition_season") == "2023"]) == 10
assert len([m for m in cups if m.get("tournament") == "Кубок среди любительских команд 2023"]) == 5
assert len([m for m in cups if m.get("tournament") == "Кубок СФФ «Центр» 2023"]) == 5
manifest = json.loads((ROOT / "data/cup-import-manifest.json").read_text(encoding="utf-8"))
manifest_by_id = {m["id"]: m for m in manifest}
assert len(manifest_by_id) == 10, f"Expected 10 RFU cup manifest entries, got {len(manifest_by_id)}"
assert set(manifest_by_id) == {m["id"] for m in cups if m.get("tournament") != "Кубок СФФ «Центр» 2023"}, "Cup manifest IDs do not match RFU cup archive"
for match_id, item in manifest_by_id.items():
    archived = next(m for m in cups if m.get("id") == match_id)
    if "attendance" in item:
        assert archived.get("attendance") == item["attendance"], f"{match_id}: manifest/archive attendance mismatch"
assert manifest_by_id["2drots-2026-07-28"].get("attendance") == 1400, "2Drots official attendance missing from import manifest"
neutral_amateur_cup = [m for m in matches if m.get("tournament") == "Кубок среди любительских команд 2023"]
assert len(neutral_amateur_cup) == 5
assert all(m.get("venue_type") == "neutral" for m in neutral_amateur_cup), "Amateur Cup final-stage matches in Sochi must be neutral"
assert all(m.get("stadium") and m.get("venue_note") for m in neutral_amateur_cup), "Neutral venue metadata missing"
final_sff_cup = next(m for m in matches if m.get("id") == "sff-center-cup-2023-2023-10-18")
assert final_sff_cup.get("home") is True and final_sff_cup.get("venue_type") == "home", "2023 SFF Cup final must be classified as Orel home fixture"
disciplinary = final_sff_cup.get("disciplinary_case", {})
assert "automatic_one_match_transfer_supported" in disciplinary.get("status", ""), "Polyakov automatic suspension finding missing from match footnote"
assert len(disciplinary.get("regulations", [])) >= 5, "Polyakov footnote must link the relevant competition and disciplinary regulations"
regulation_labels = " ".join(x.get("label", "") for x in disciplinary.get("regulations", []))
for article in ("5.1", "16.7", "27.4–27.5", "16.3", "17.3", "95.1"):
    assert article in regulation_labels, f"Polyakov footnote missing regulation article {article}"
assert all(x.get("url", "").startswith("https://www.rfs.ru/subject/1/documents/preview?documentId=") for x in disciplinary.get("regulations", [])), "Polyakov regulation links must point to official RFU documents"
assert "не обнаружены" in disciplinary.get("caveat", ""), "Polyakov footnote must disclose that the KDK decision/report has not been found"
match_template_js = (ROOT / "assets/js/match-template.js").read_text(encoding="utf-8")
portal_css = (ROOT / "assets/css/portal.css").read_text(encoding="utf-8")
assert "disciplinaryNote(m)" in match_template_js and 'class="profile-mf disciplinary-marker"' in match_template_js, "Expandable Polyakov footnote must render using the existing MF tooltip pattern"
assert ".disciplinary-tip" in portal_css, "Expandable Polyakov footnote styles are missing"
sff_manifest = json.loads((ROOT / "data/sff-center-2023-import-manifest.json").read_text(encoding="utf-8"))
sff_final_manifest = next(m for m in sff_manifest["cup_matches"] if m.get("id") == "sff-center-cup-2023-2023-10-18")
assert sff_final_manifest.get("venue_type") == "home" and sff_final_manifest.get("venue_note"), "SFF Cup import manifest must preserve the final's home venue classification"
sff_research = json.loads((ROOT / "data/sff-center-2023-research.json").read_text(encoding="utf-8"))
assert sff_research.get("competition_relationship", {}).get("model") == "same_federal_competition_two_stages", "SFF Cup zonal/final stage relationship must be documented"
assert "automatic_one_match_transfer" in sff_research.get("disciplinary_case", {}).get("status", ""), "Polyakov's 2023 regulation-based suspension finding is missing"
assert "Совет СФФ" in final_sff_cup.get("venue_note", "") and "Орле" in final_sff_cup.get("venue_note", ""), "Official venue decision note missing"
season_2023 = [m for m in matches if str(m.get("season")) == "2023" and m.get("status") == "played"]
venue_counts = {kind: sum(1 for m in season_2023 if m.get("venue_type", "home" if m.get("home") else "away") == kind) for kind in ("home", "away", "neutral")}
assert len(season_2023) == 34 and venue_counts == {"home": 15, "away": 14, "neutral": 5}, f"2023 venue totals mismatch: {len(season_2023)} matches, {venue_counts}"
assert all(len(m.get("opponent_lineup", [])) == 11 for m in season_2023), "2023 opponent starting XIs must be transcribed for all 34 matches"
assert all(isinstance(m.get("opponent_bench"), list) for m in season_2023), "2023 opponent benches must be transcribed for all 34 matches"
assert all(isinstance(m.get("opponent_subs"), list) for m in season_2023), "2023 opponent substitutions must be transcribed for all 34 matches"
assert all(len(m.get("officials", [])) >= 3 for m in season_2023), "2023 referee crews must be recorded for all 34 matches"
sff_research_totals = json.loads((ROOT / "data/sff-center-2023-research.json").read_text(encoding="utf-8"))["totals"]
sff_import_manifest = json.loads((ROOT / "data/sff-center-2023-import-manifest.json").read_text(encoding="utf-8"))
assert sff_research_totals == sff_import_manifest["totals"], "2023 research and import manifest totals are out of sync"
assert sff_import_manifest["totals"].get("kickoff_times") == 34, "2023 kickoff times must be recorded for all 34 matches"
assert sff_import_manifest["totals"].get("stadium_records") == 34 and all(m.get("stadium") for m in season_2023), "2023 stadium names must be recorded for all 34 matches"
assert sff_import_manifest["totals"].get("league_referee_records") == 24, "League referee coverage count mismatch"
assert sff_import_manifest["totals"].get("sff_cup_referee_records") == 5, "SFF Cup referee coverage count mismatch"
assert sff_import_manifest["totals"].get("amateur_final_stage_referee_records") == 5, "Referees must be recorded for all five official RFU final-stage protocols"
assert sff_import_manifest["totals"].get("amateur_final_stage_protocol_coach_records") == 5, "Protocol coaches must be recorded for all five official RFU final-stage protocols"
assert all(m.get("referee") and m.get("protocol_coach") for m in neutral_amateur_cup), "RFU Sochi protocol referee/coach metadata missing"
assert sff_import_manifest["totals"].get("league_attendance_records") == 24, "2023 league attendance coverage count mismatch"
assert sff_import_manifest["totals"].get("opponent_lineup_transcriptions") == 34, "Opponent starting XI coverage must be 34/34"
assert sff_import_manifest["totals"].get("opponent_bench_transcriptions") == 34, "Opponent bench coverage must be 34/34"
assert sff_import_manifest["totals"].get("opponent_substitution_transcriptions") == 34, "Opponent substitution coverage must be 34/34"
assert sff_import_manifest["totals"].get("official_crew_records") == 34, "Official referee crew coverage must be 34/34"
assert sff_import_manifest["totals"].get("league_lineup_transcriptions") == 24, "2023 league lineup transcription coverage count mismatch"
assert sff_import_manifest["totals"].get("league_substitution_transcriptions") == 24, "2023 league substitution transcription coverage count mismatch"
assert sff_import_manifest["totals"].get("sff_cup_attendance_records") == 5, "2023 SFF Cup attendance coverage count mismatch"
assert sff_import_manifest["totals"].get("amateur_final_stage_attendance_records") == 0, "2023 amateur final-stage attendance count mismatch"
atom_attendance = next(m for m in season_2023 if m.get("id") == "sff-center-2023-r09")
assert atom_attendance.get("attendance") == 6500 and atom_attendance.get("attendance_label") == "6 500 зрителей", "17.06.2023 attendance must match the detailed Championat48 match report"
assert "m.attendance_label" in (ROOT / "assets/js/match-template.js").read_text(encoding="utf-8"), "Approximate attendance label must render in match detail"
assert "m.attendance_label" in (ROOT / "assets/js/matches.js").read_text(encoding="utf-8"), "Approximate attendance label must render in match list cards"
attendance_expected = {"rfs-cup-2024-54203": 5759, "rfs-cup-2024-54225": 4137, "rfs-cup-2024-54247": 7861, "rfs-cup-2025-55791": 1750, "2drots-2026-07-28": 1400}
for match_id, attendance in attendance_expected.items():
    match = next(m for m in matches if m.get("id") == match_id)
    assert match.get("attendance") == attendance, f"{match_id}: attendance mismatch"
avangard = next(m for m in matches if m.get("id") == "rfs-cup-2024-54203")
assert avangard.get("home") is False and avangard.get("venue_type") == "home" and avangard.get("nominal_home_team") == "Авангард", "Avangard match must distinguish nominal home side from Orel home venue"
for match in cups:
    for key in ("date", "opponent", "gf", "ga", "source", "detail", "stage"):
        assert match.get(key) not in (None, ""), f"{match.get('id')} missing {key}"
    assert match.get("status") == "played"
    if match.get("tournament") != "Кубок СФФ «Центр» 2023":
        assert match.get("protocol_url", "").startswith("https://www.rfs.ru/")
    else:
        completeness = match.get("protocol_completeness")
        expected_status = {
            "metadata_only": "awaiting_protocol_transcription",
            "partial_protocol_transcribed": "partial_transcription",
            "official_full_protocol_transcribed": "transcribed_from_official_protocol",
        }
        assert completeness in expected_status, f"{match.get('id')} has unknown SFF protocol completeness: {completeness}"
        assert match.get("local_detail_status") == expected_status[completeness], f"{match.get('id')} protocol status mismatch"
audit = json.loads((ROOT / "data/cup-protocol-audit.json").read_text(encoding="utf-8"))
audit_ids = {x["id"] for x in audit["matches"]}
rfs_cups = [m for m in cups if m.get("tournament") != "Кубок СФФ «Центр» 2023"]
assert audit_ids == {m["id"] for m in rfs_cups}, "RFU protocol audit does not cover all RFU cup matches"
for item in audit["matches"]:
    assert item["official_protocol_available"]
    assert all(item["official_fields_available"].values()), f"Missing official protocol fields: {item['id']}"
    assert item["local_status"] in ("full_local_lineup_and_event_data", "transcribed_from_official_protocol", "official_protocol_link_only")
for match in rfs_cups:
    if match["id"] != "2drots-2026-07-28":
        assert len(match.get("lineup", [])) == 11, f"{match['id']} missing starting XI"
        assert match.get("bench") is not None, f"{match['id']} missing bench"
        assert match.get("subs") is not None, f"{match['id']} missing substitution list"
        assert match.get("events") is not None, f"{match['id']} missing events"
        assert match.get("local_detail_status") == "transcribed_from_official_protocol", f"{match['id']} not marked transcribed"
rodina = next(x for x in opponents if x["id"] == "rodina-third-team")
assert {x["name"] for x in rodina["aliases"]} == {"Родина-М", "Родина-3"}
rodina_matches = [m for m in matches if m.get("opponent_id") == "rodina-third-team"]
assert len(rodina_matches) == 4, f"Expected 4 Rodina-M/Rodina-3 matches, got {len(rodina_matches)}"
assert all(m.get("opponent") == "Родина-М" for m in rodina_matches if str(m.get("season")) == "2025")
assert all(m.get("opponent") == "Родина-3" for m in rodina_matches if str(m.get("season")) == "2026")
assert not any(m.get("opponent_id") == "rodina-third-team" and m.get("opponent") in ("Родина", "Родина-2") for m in matches)
for year in ("2023", "2024", "2025", "2026"):
    assert (ROOT / f"season-{year}.html").exists(), f"Missing FNL season page {year}"
assert (ROOT / "matches.html").exists()
assert (ROOT / "records.html").exists()
cups_page = (ROOT / "cups.html").read_text(encoding="utf-8")
assert all(m["id"] in cups_page for m in cups), "Cup page is missing a local match link"
assert "Broke Boys — Орёл</b><small>Путь регионов · Раунд 1 · 1 750 зрителей" in cups_page, "2025 Russian Cup attendance on the cup page must match the protocol (1,750)"
assert "Авангард — Орёл</b><small>Путь регионов · Раунд 2 · 5 759 зрителей · номинальный хозяин — «Авангард», матч в Орле" in cups_page, "Avangard legal and actual host distinction is missing"
assert "Финал · домашний матч «Орла» · 9 150 зрителей" in cups_page, "2023 SFF Cup final must be identified as an Orel home match"
assert all(m.get("venue_type") == "neutral" for m in neutral_amateur_cup), "Neutral fixtures must remain explicitly neutral"
print(f"OK: {len(matches)} total matches, {len(cups)} cup matches, {len(rodina_matches)} Rodina alias matches.")

# Explicit 2023 source-coverage audit: keep unresolved gaps visible in CI.
control_audit = json.loads((ROOT / "data/sff-center-2023-control-audit.json").read_text(encoding="utf-8"))
season_2023 = [m for m in matches if str(m.get("season")) == "2023"]
assert control_audit.get("total_matches") == 34 and len(season_2023) == 34, "2023 control audit must cover all 34 matches"
audit_groups = {
    "league": [m for m in season_2023 if m.get("tournament") == "Первенство СФФ «Центр» 2023"],
    "sff_cup": [m for m in season_2023 if m.get("tournament") == "Кубок СФФ «Центр» 2023"],
    "amateur_final_stage": [m for m in season_2023 if m.get("tournament") == "Кубок среди любительских команд 2023"],
}
audit_checks = {
    "protocol_url": lambda m: bool(m.get("protocol_url")),
    "attendance": lambda m: m.get("attendance") is not None,
    "starting_xi": lambda m: isinstance(m.get("lineup"), list) and len(m["lineup"]) == 11,
    "bench": lambda m: isinstance(m.get("bench"), list),
    "substitutions": lambda m: isinstance(m.get("subs"), list),
    "referee": lambda m: bool(m.get("referee")),
    "events": lambda m: isinstance(m.get("events"), list) and bool(m["events"]),
    "kickoff_time": lambda m: bool(m.get("kickoff_time")),
    "stadium": lambda m: bool(m.get("stadium")),
}
for group_key, group_matches in audit_groups.items():
    group_audit = control_audit["groups"][group_key]
    assert group_audit["total"] == len(group_matches), f"2023 audit group size mismatch: {group_key}"
    for field, predicate in audit_checks.items():
        actual = sum(1 for match in group_matches if predicate(match))
        missing = sorted(match["id"] for match in group_matches if not predicate(match))
        assert group_audit["coverage"][field] == actual, f"2023 {group_key} {field} coverage count mismatch"
        assert sorted(group_audit["missing"][field]) == missing, f"2023 {group_key} {field} missing-ID list mismatch"
assert control_audit.get("status") in ("open_primary_source_gaps", "official_protocol_links_complete_transcription_gaps_open"), "Do not mark 2023 complete while primary-source gaps remain"
# Match-report corrections backed by dated local press coverage.
r02 = next(m for m in season_2023 if m.get("id") == "sff-center-2023-r02")
assert r02.get("attendance") == 0 and r02.get("referee") == "Заикин (Тула)", "30.04.2023 attendance/referee must match the match report"
r25 = next(m for m in season_2023 if m.get("id") == "sff-center-2023-r25")
r25_events = [(e.get("minute"), e.get("type"), e.get("player")) for e in r25.get("events", [])]
assert ("27", "yellow", "Евгений Рагулькин") in r25_events and ("30", "red", "Евгений Рагулькин") in r25_events, "22.10.2023 must preserve the yellow-then-direct-red sequence"
assert not any(e.get("type") == "second_yellow" and e.get("player") == "Евгений Рагулькин" for e in r25.get("events", [])), "22.10.2023 dismissal was a direct red, not a second yellow"
