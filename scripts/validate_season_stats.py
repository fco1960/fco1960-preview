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
        eligible = sorted(m["id"] for m in matches if str(m.get("season")) == str(year) and isinstance(m.get("lineup"), list) and len(m["lineup"]) == 11 and isinstance(m.get("bench"), list))
        assert sorted(stats.get("matches_used_for_player_stats", [])) == eligible, "2023: player stats must use matches with a verified starting XI and bench"
        luksha = stats.get("players", {}).get("luksha_artem_archive", {})
        assert luksha.get("appearances", 0) > 0 and luksha.get("goals", 0) > 0, "2023: archived player names must resolve to registered player IDs"
    print(f"OK {year}: {len(actual)} archived match references")
