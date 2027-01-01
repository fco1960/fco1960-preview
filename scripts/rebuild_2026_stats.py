#!/usr/bin/env python3
"""Rebuild season 2026 player totals from the match archive."""
import argparse, json, re
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser()
ap.add_argument("--season",type=int,default=2026)
SEASON=ap.parse_args().season
MATCHES=json.loads((ROOT/"data/matches.json").read_text(encoding="utf-8"))
PLAYERS=json.loads((ROOT/"data/players.json").read_text(encoding="utf-8"))
player_ids=[p["id"] for p in PLAYERS]
def norm(value):
    return re.sub(r"\\s+", " ", str(value or "").lower().replace("ё", "е").replace(".", " ").replace("_", " ")).strip()
PLAYER_ALIASES={norm(value):p["id"] for p in PLAYERS for value in [p["id"],p["name"],*(p.get("aliases") or [])]}
def canonical(value):
    return PLAYER_ALIASES.get(norm(value), value)
totals={pid:{k:0 for k in ("squad","appearances","starts","subApps","goals","assists","yellow","secondYellow","directRed","ownGoals","minutes","goalActions","redCards","penaltiesWon")} for pid in player_ids}

def minute(value):
    m=re.match(r"^(\d+)(?:\+(\d+))?",str(value or "0"))
    return int(m.group(1))+(int(m.group(2) or 0) if m else 0) if m else 0

for match in MATCHES:
    if str(match.get("season",""))!=str(SEASON):
        continue
    if SEASON == 2023 and (len(match.get("lineup") or []) != 11 or not isinstance(match.get("bench"), list)):
        continue
    lineup={canonical(x) for x in (match.get("lineup") or [])}
    bench={canonical(x) for x in (match.get("bench") or [])}
    subs=match.get("subs") or []
    events=match.get("events") or []
    for pid in player_ids:
        in_squad=pid in lineup or pid in bench or any(canonical(s.get("player_in"))==pid for s in subs)
        if in_squad:
            totals[pid]["squad"]+=1
        started=pid in lineup
        entered=[s for s in subs if s.get("team","orel")!="opponent" and canonical(s.get("player_in"))==pid]
        exited=[s for s in subs if s.get("team","orel")!="opponent" and canonical(s.get("player_out"))==pid]
        appeared=started or bool(entered)
        if started:
            totals[pid]["starts"]+=1
        if appeared:
            totals[pid]["appearances"]+=1
            if not started:
                totals[pid]["subApps"]+=1
            start_min=0 if started else min(minute(s.get("minute")) for s in entered)
            later_exits=[minute(s.get("minute")) for s in exited if minute(s.get("minute"))>=start_min]
            end_min=min(later_exits) if later_exits else 90
            totals[pid]["minutes"]+=max(0,end_min-start_min)
    for event in events:
        pid=canonical(event.get("player"))
        if pid not in totals or event.get("team","orel")!="orel":
            continue
        kind=event.get("type")
        if kind in ("goal","penalty_goal"):
            totals[pid]["goals"]+=1
        elif kind=="own_goal":
            totals[pid]["ownGoals"]+=1
        elif kind=="yellow":
            totals[pid]["yellow"]+=1
        elif kind=="second_yellow":
            totals[pid]["secondYellow"]+=1
        elif kind=="red":
            totals[pid]["directRed"]+=1
        assist=canonical(event.get("assist"))
        if assist in totals:
            totals[assist]["assists"]+=1
        earned=canonical(event.get("earned_by"))
        if earned in totals:
            totals[earned]["penaltiesWon"]+=1

for pid,t in totals.items():
    t["goalActions"]=t["goals"]+t["assists"]
    t["redCards"]=t["secondYellow"]+t["directRed"]

rank_keys=("squad","appearances","starts","goals","assists","yellow","subApps","goalActions","secondYellow","directRed","redCards","ownGoals","minutes","penaltiesWon")
for t in totals.values():
    t["ranks"]={}
for key in rank_keys:
    vals=[t[key] for t in totals.values()]
    for t in totals.values():
        t["ranks"][key]=1+sum(1 for value in vals if value>t[key])

matches_season=[m for m in MATCHES if str(m.get("season",""))==str(SEASON)]
used_matches=[m for m in matches_season if SEASON != 2023 or (len(m.get("lineup") or []) == 11 and isinstance(m.get("bench"), list))]
output={"season":SEASON,"team":"Орёл","source":"Автоматический расчёт по матчам, составам, заявкам, заменам и событиям, внесённым в архив ОНТВФ.","matches_in_archive":[m["id"] for m in matches_season],"matches_used_for_player_stats":[m["id"] for m in used_matches],"players":totals}
if SEASON == 2023:
    output["player_stats_completeness"]="partial_protocol_coverage"
    output["player_stats_note"]=f"Расчёт включает только матчи с подтверждённым стартовым составом из 11 игроков и списком запасных: {len(used_matches)} из {len(matches_season)} встреч. События и минуты ограничены данными, внесёнными в архив."
(ROOT/f"data/seasons/{SEASON}-player-stats.json").write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(f"Updated season stats for {len(totals)} players from {len(matches_season)} {SEASON} matches.")
