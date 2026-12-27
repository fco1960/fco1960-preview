#!/usr/bin/env python3
"""Validate coach attribution and round labels in the match archive."""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
matches = json.loads((ROOT / "data/matches.json").read_text(encoding="utf-8"))
staff = json.loads((ROOT / "data/staff.json").read_text(encoding="utf-8"))
by_id = {m["id"]: m for m in matches}
expected = {
    "rfs-amcup-2023-53253", "rfs-amcup-2023-53261",
    "rfs-amcup-2023-53259", "rfs-amcup-2023-53256",
    "rfs-amcup-2023-53251",
}
head_coaches = [p for p in staff if "Главный тренер" in p.get("role", "")]
known = {p["first_name"] + " " + p["last_name"] for p in head_coaches}
for match_id in expected:
    match = by_id[match_id]
    assert match.get("coach") == "Евгений Поляков", f"Wrong coach in {match_id}: {match.get('coach')}"
    assert "Круговой турнир" not in match.get("stage", ""), f"Redundant stage prefix in {match_id}"
for match in matches:
    coach = match.get("coach")
    if coach:
        assert coach in known, f"Coach {coach!r} has no head-coach profile"
print(f"Validated {len(expected)} amateur-cup coach records and {sum(bool(m.get('coach')) for m in matches)} coach-linked matches.")
