#!/usr/bin/env python3
r"""Controlla specie mancanti / rarità entro ~1 ora di auto e invia Push reale su iPhone via ntfy.sh.

Supporta sia esecuzione locale sia GitHub Actions oraria tramite variabili d'ambiente / Secrets:
- WB_NTFY_TOPIC      (obbligatorio se non passi --ntfy)
- WB_EBIRD_KEY       (opzionale, consigliato per rarità /notable eBird)
- WB_LIFE_LIST_SCI   (opzionale, lista nomi scientifici separati da virgola o a capo)
- WB_LAT / WB_LON    (opzionali, default 45.673 / 9.082)

Per ottenere subito la stringa compatta da incollare in WB_LIFE_LIST_SCI dal tuo MyEBirdData.csv:
  py scripts/check_alerts_push.py --export-seen "PERCORSO\MyEBirdData.csv"
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import math
import os
import sys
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


def parse_seen_string(raw: str | None) -> set[str]:
    if not raw:
        return set()
    out: set[str] = set()
    for part in raw.replace("\n", ",").split(","):
        clean = part.strip().lower()
        if clean:
            out.add(clean)
    return out


def fetch_ebird(url: str, key: str) -> list[dict]:
    req = urllib.request.Request(url, headers={"X-eBirdApiToken": key, "User-Agent": "WatchBirding-Alerts/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.loads(r.read().decode("utf-8"))
        return data if isinstance(data, list) else []


def send_ntfy(topic: str, title: str, msg: str) -> None:
    clean_topic = topic.strip().removeprefix("https://ntfy.sh/").removeprefix("http://ntfy.sh/").strip("/")
    req = urllib.request.Request(
        f"https://ntfy.sh/{urllib.parse.quote(clean_topic)}",
        data=msg.encode("utf-8"),
        headers={
            "Title": title,
            "Tags": "bird,bell",
            "Click": "https://davidecattaneo511-ai.github.io/Watchbirding-demo/",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as r:
        r.read()


def main() -> int:
    parser = argparse.ArgumentParser(description="Push ntfy.sh per allerte WatchBirding a app chiusa.")
    parser.add_argument("--lat", type=float, default=float(os.environ.get("WB_LAT") or "45.673"))
    parser.add_argument("--lon", type=float, default=float(os.environ.get("WB_LON") or "9.082"))
    parser.add_argument("--ebird-key", default=os.environ.get("WB_EBIRD_KEY", ""))
    parser.add_argument("--csv", default="", help="Path al tuo MyEBirdData.csv")
    parser.add_argument("--export-seen", default="", help="Esporta nomi scientifici da MyEBirdData.csv per WB_LIFE_LIST_SCI ed esce")
    parser.add_argument("--ntfy", default=os.environ.get("WB_NTFY_TOPIC", ""), help="Topic ntfy.sh personale")
    parser.add_argument("--back", type=int, default=7)
    parser.add_argument("--dry-run", action="store_true", help="Controlla e stampa senza inviare push su ntfy")
    parser.add_argument("--state-file", default=str(Path(__file__).with_name(".alerts_sent.json")))
    args = parser.parse_args()

    if args.export_seen:
        seen = sorted(load_seen_sci_from_csv(args.export_seen))
        if not seen:
            print("Nessuna specie trovata nel CSV indicato.", file=sys.stderr)
            return 1
        out_str = ",".join(seen)
        print(out_str)
        print(f"\n--- {len(seen)} specie esportate ({len(out_str)} byte) ---", file=sys.stderr)
        return 0

    if not args.dry_run and not args.ntfy.strip():
        print("ERRORE: specifica WB_NTFY_TOPIC nei Secrets o passa --ntfy", file=sys.stderr)
        return 1

    seen_life = load_seen_sci_from_csv(args.csv) | parse_seen_string(os.environ.get("WB_LIFE_LIST_SCI"))
    state_path = Path(args.state_file)
    sent_keys: set[str] = set()
    if state_path.exists():
        try:
            sent_keys = set(json.loads(state_path.read_text(encoding="utf-8")))
        except Exception:
            sent_keys = set()

    candidates: list[dict] = []
    if args.ebird_key.strip():
        eb_key = args.ebird_key.strip()
        for is_notable, ep in ((True, "notable"), (False, "")):
            suffix = f"/{ep}" if ep else ""
            extra = "&detail=full" if is_notable else "&maxResults=150"
            url = f"https://api.ebird.org/v2/data/obs/geo/recent{suffix}?lat={args.lat}&lng={args.lon}&dist=50&back={args.back}{extra}"
            try:
                for o in fetch_ebird(url, eb_key):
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
            except Exception as exc:
                print(f"Warn eBird ({ep or 'recent'}): {exc}", file=sys.stderr)

    # iNaturalist ultimi giorni (sempre attivo anche senza chiave eBird)
    d1 = (dt.date.today() - dt.timedelta(days=args.back)).isoformat()
    inat_url = f"https://api.inaturalist.org/v1/observations?lat={args.lat}&lng={args.lon}&radius=60&d1={d1}&iconic_taxa=Aves&per_page=60&order_by=observed_at&order=desc"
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
    except Exception as exc:
        print(f"Warn iNaturalist: {exc}", file=sys.stderr)

    dedup: dict[str, dict] = {}
    for c in candidates:
        if c["key"] not in dedup or c["notable"]:
            dedup[c["key"]] = c

    new_items = sorted(dedup.values(), key=lambda x: (not x["notable"], x["dist"]))
    if new_items:
        lines = [f"{'[RARITÀ] ' if x['notable'] else ''}{x['name']} · {x['dist']} km ({x['loc']})" for x in new_items[:6]]
        title = f"WatchBirding: {len(new_items)} specie mancanti in zona!"
        body = "\n".join(lines)
        if args.dry_run:
            print(f"[DRY-RUN] {title}\n{body}")
        else:
            send_ntfy(args.ntfy, title, body)
            for x in new_items:
                sent_keys.add(x["key"])
            state_path.parent.mkdir(parents=True, exist_ok=True)
            state_path.write_text(json.dumps(sorted(sent_keys)[-500:], indent=2), encoding="utf-8")
            print(f"Inviate {len(new_items)} allerte su ntfy.sh")
    else:
        print("Nessuna nuova specie mancante rilevata.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
