#!/usr/bin/env python3
"""Ensure season statistics reference every archived match for that calendar season."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
matches = json.loads((ROOT / "data/matches.json").read_text(encoding="utf-8"))
for year in (2023, 2024, 2025, 2026):
    path = ROOT / f"data/seasons/{year}-player-stats.json"
    stats = json.loads(path.read_text(encoding="utf-8"))
    expected = sorted(m["id"] for m in matches if str(m.get("season")) == str(year))
    actual = sorted(stats.get("matches_in_archive", []))
    assert actual == expected, f"{year}: stats refs {len(actual)} != archive matches {len(expected)}"
    if year == 2023:
        transcribed = sorted(m["id"] for m in matches if str(m.get("season")) == str(year) and (m.get("protocol_completeness") == "official_full_protocol_transcribed" or m.get("local_detail_status") == "transcribed_from_official_protocol"))
        assert sorted(stats.get("matches_used_for_player_stats", [])) == transcribed, "2023: player stats must use only fully transcribed protocols"
    print(f"OK {year}: {len(actual)} archived match references")
