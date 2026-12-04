#!/usr/bin/env python3
r"""Controlla specie mancanti / rarità entro ~1 ora di auto e invia Push reale su iPhone via ntfy.sh (anche ad app chiusa).

Uso su Windows Task Scheduler o cron/GitHub Actions:
  py scripts/check_alerts_push.py --lat 45.673 --lon 9.082 --ebird-key LA_TUA_KEY --csv D:\percorso\MyEBirdData.csv --ntfy watchbirding-davide-123
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import math
import urllib.parse
import urllib.request
from pathlib import Path


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def load_seen_sci_from_csv(csv_path: str | None) -> set[str]:
    seen: set[str] = set()
    if not csv_path or not Path(csv_path).exists():
        return seen
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            sci = (row.get("Scientific Name") or "").strip().lower()
            if sci:
                seen.add(sci)
    return seen


def fetch_ebird(url: str, key: str) -> list[dict]:
    req = urllib.request.Request(url, headers={"X-eBirdApiToken": key, "User-Agent": "WatchBirding-Alerts/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.loads(r.read().decode("utf-8"))
        return data if isinstance(data, list) else []


def send_ntfy(topic: str, title: str, msg: str) -> None:
    req = urllib.request.Request(
        f"https://ntfy.sh/{urllib.parse.quote(topic)}",
        data=msg.encode("utf-8"),
        headers={"Title": title, "Tags": "bird,bell"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as r:
        r.read()


def main() -> int:
    parser = argparse.ArgumentParser(description="Push ntfy.sh per allerte WatchBirding a app chiusa.")
    parser.add_argument("--lat", type=float, required=True)
    parser.add_argument("--lon", type=float, required=True)
    parser.add_argument("--ebird-key", default="")
    parser.add_argument("--csv", default="", help="Path al tuo MyEBirdData.csv per filtrare solo i Lifer mancanti")
    parser.add_argument("--ntfy", required=True, help="Topic ntfy.sh personale (es. watchbirding-davide-xyz)")
    parser.add_argument("--back", type=int, default=7)
    parser.add_argument("--state-file", default=str(Path(__file__).with_name(".alerts_sent.json")))
    args = parser.parse_args()

    seen_life = load_seen_sci_from_csv(args.csv)
    state_path = Path(args.state_file)
    sent_keys: set[str] = set()
    if state_path.exists():
        try:
            sent_keys = set(json.loads(state_path.read_text(encoding="utf-8")))
        except Exception:
            sent_keys = set()

    candidates: list[dict] = []
    if args.ebird_key:
        for is_notable, ep in ((True, "notable"), (False, "")):
            suffix = f"/{ep}" if ep else ""
            extra = "&detail=full" if is_notable else "&maxResults=150"
            url = f"https://api.ebird.org/v2/data/obs/geo/recent{suffix}?lat={args.lat}&lng={args.lon}&dist=50&back={args.back}{extra}"
            try:
                for o in fetch_ebird(url, args.ebird_key):
                    sci = (o.get("sciName") or "").strip().lower()
                    if not sci or sci in seen_life:
                        continue
                    d = haversine_km(args.lat, args.lon, float(o.get("lat", args.lat)), float(o.get("lng", args.lon)))
                    key = f"{sci}|{str(o.get('obsDt', ''))[:10]}"
                    if key in sent_keys:
                        continue
                    candidates.append({
                        "key": key,
                        "name": o.get("comName") or sci,
                        "loc": o.get("locName") or "",
                        "dist": round(d),
                        "notable": is_notable,
                    })
            except Exception:
                pass

    # iNaturalist ultimi giorni
    d1 = (dt.date.today() - dt.timedelta(days=args.back)).isoformat()
    inat_url = f"https://api.inaturalist.org/v1/observations?lat={args.lat}&lng={args.lon}&radius=60&d1={d1}&iconic_taxa=Aves&per_page=60"
    try:
        with urllib.request.urlopen(urllib.request.Request(inat_url, headers={"User-Agent": "WatchBirding-Alerts/1.0"}), timeout=15) as r:
            rows = json.loads(r.read().decode("utf-8")).get("results") or []
            for obs in rows:
                sci = ((obs.get("taxon") or {}).get("name") or "").strip().lower()
                if not sci or sci in seen_life:
                    continue
                coords = (obs.get("geojson") or {}).get("coordinates") or []
                if len(coords) < 2:
                    continue
                d = haversine_km(args.lat, args.lon, float(coords[1]), float(coords[0]))
                key = f"{sci}|{obs.get('observed_on') or ''}"
                if key in sent_keys:
                    continue
                candidates.append({
                    "key": key,
                    "name": (obs.get("taxon") or {}).get("preferred_common_name") or sci,
                    "loc": obs.get("place_guess") or "iNaturalist",
                    "dist": round(d),
                    "notable": False,
                })
    except Exception:
        pass

    dedup: dict[str, dict] = {}
    for c in candidates:
        if c["key"] not in dedup or c["notable"]:
            dedup[c["key"]] = c

    new_items = sorted(dedup.values(), key=lambda x: (not x["notable"], x["dist"]))
    if new_items:
        lines = [f"{'[RARITÀ] ' if x['notable'] else ''}{x['name']} · {x['dist']} km ({x['loc']})" for x in new_items[:6]]
        send_ntfy(args.ntfy, f"WatchBirding: {len(new_items)} specie mancanti in zona!", "\n".join(lines))
        for x in new_items:
            sent_keys.add(x["key"])
        state_path.write_text(json.dumps(sorted(sent_keys)[-500:], indent=2), encoding="utf-8")
        print(f"Inviate {len(new_items)} allerte su ntfy.sh/{args.ntfy}")
    else:
        print("Nessuna nuova specie mancante rilevata.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
