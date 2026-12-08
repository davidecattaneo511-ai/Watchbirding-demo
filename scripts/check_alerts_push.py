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
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CORE_JS_PATH = ROOT_DIR / "js" / "core.js"
CATALOG_RE = re.compile(
    r"(?:^|\n|`)\d+\|([^|\n]+)\|([^|\n]+)\|([^|\n]+)\|([^|\n]+)\|([^|\n]+)\|([^|\n]+)\|([^|\n`]+)"
)
SEDENTARY_RE = re.compile(r"\bSBN?\b")
HIGH_RARITY_KEYS = ("leggendari", "tier 4", "tier 3", "tier 2", "accidentale", "extra-regionale")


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


def load_catalog_meta(core_js: Path = CORE_JS_PATH) -> dict[str, dict[str, str]]:
    """Estrae nome italiano, fenologia e rarita dal catalogo in js/core.js."""
    if not core_js.exists():
        return {}
    text = core_js.read_text(encoding="utf-8")
    catalog: dict[str, dict[str, str]] = {}
    for it, sci, _en, _grp, feno, _hab, rarity in CATALOG_RE.findall(text):
        key = sci.strip().lower()
        catalog[key] = {
            "it": it.strip(),
            "feno": feno.strip(),
            "rarity": rarity.strip().rstrip("`; "),
        }
    return catalog


def classify_interest(
    sci: str,
    is_notable: bool,
    has_life_list: bool,
    meta: dict[str, str] | None,
    alert_mode: str = "rare",
    is_target: bool = False,
) -> tuple[bool, int, str]:
    """Filtra gli avvistamenti in base alla modalita scelta, mettendo Target e Rarita in cima.

    Ritorna (is_interesting, priority_rank, tag). Piu basso priority_rank = piu importante.
    """
    if is_target:
        return True, -1, "TARGET"
    if alert_mode == "target":
        return False, 9, ""
    if is_notable:
        return True, 0, "RARITÀ eBird"
    if not meta:
        return False, 9, ""

    rarity_low = meta["rarity"].lower()
    feno = meta["feno"]
    feno_low = feno.lower()

    if "leggendari" in rarity_low or "tier 4" in rarity_low:
        return True, 1, "RARITÀ TOP"
    if any(k in rarity_low for k in HIGH_RARITY_KEYS) or "accidentale" in feno_low:
        return True, 2, "RARA / ACCID."

    if alert_mode == "rare" or not has_life_list:
        return False, 9, ""

    if SEDENTARY_RE.search(feno):
        if alert_mode == "missing":
            return True, 4, "LIFER 50km"
        return False, 9, ""

    tag = "DI PASSO" if re.search(r"\bM\b", feno) else "STAGIONALE"
    return True, 3, tag


def load_sent_state(state_path: Path, now_ts: int, cooldown_sec: int) -> dict[str, int]:
    """Carica mappa {sci: unix_ts} rimuovendo voci piu vecchie del cooldown."""
    if not state_path.exists():
        return {}
    try:
        raw = json.loads(state_path.read_text(encoding="utf-8"))
    except Exception:
        return {}
    cutoff = now_ts - cooldown_sec
    if isinstance(raw, dict):
        return {str(k).lower(): int(v) for k, v in raw.items() if isinstance(v, (int, float)) and int(v) >= cutoff}
    # Migrazione automatica dal vecchio formato lista ["sci|YYYY-MM-DD"]
    if isinstance(raw, list):
        migrated: dict[str, int] = {}
        for item in raw:
            sci = str(item).split("|", 1)[0].strip().lower()
            if sci:
                migrated[sci] = now_ts
        return migrated
    return {}


def save_sent_state(state_path: Path, sent_map: dict[str, int]) -> None:
    state_path.parent.mkdir(parents=True, exist_ok=True)
    trimmed = dict(sorted(sent_map.items(), key=lambda kv: kv[1], reverse=True)[:1000])
    state_path.write_text(json.dumps(trimmed, indent=2, sort_keys=True), encoding="utf-8")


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
    parser.add_argument("--back", type=int, default=3, help="Finestra giorni recenti (default: 3)")
    parser.add_argument("--radius", type=float, default=float(os.environ.get("WB_RADIUS_KM") or "50"), help="Raggio massimo in km (default: 50)")
    parser.add_argument("--mode", default=os.environ.get("WB_ALERT_MODE", ""), help="missing | rare | migratory | target")
    parser.add_argument("--cooldown-days", type=int, default=14, help="Giorni di silenzio per specie gia notificata (default: 14)")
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

    now_ts = int(time.time())
    cooldown_sec = max(1, args.cooldown_days) * 86400
    seen_life = load_seen_sci_from_csv(args.csv) | parse_seen_string(os.environ.get("WB_LIFE_LIST_SCI"))
    target_set = parse_seen_string(os.environ.get("WB_TARGETS_SCI"))
    has_life_list = bool(seen_life)
    alert_mode = args.mode.strip().lower() or ("missing" if has_life_list else "rare")
    if alert_mode not in ("missing", "rare", "migratory", "target"):
        alert_mode = "missing" if has_life_list else "rare"
    catalog = load_catalog_meta()
    state_path = Path(args.state_file)
    sent_map = load_sent_state(state_path, now_ts, cooldown_sec)

    candidates: dict[str, dict] = {}

    def consider(sci: str, fallback_name: str, loc: str, dist: float, is_notable: bool) -> None:
        if not sci or sci in seen_life or sci in sent_map or dist > args.radius:
            return
        meta = catalog.get(sci)
        ok, rank, tag = classify_interest(
            sci,
            is_notable,
            has_life_list,
            meta,
            alert_mode=alert_mode,
            is_target=(sci in target_set),
        )
        if not ok:
            return
        name = (meta or {}).get("it") or fallback_name or sci
        cand = {
            "sci": sci,
            "name": name,
            "loc": loc,
            "dist": round(dist),
            "rank": rank,
            "tag": tag,
        }
        prev = candidates.get(sci)
        if not prev or cand["rank"] < prev["rank"] or (cand["rank"] == prev["rank"] and cand["dist"] < prev["dist"]):
            candidates[sci] = cand

    if args.ebird_key.strip():
        eb_key = args.ebird_key.strip()
        for is_notable, ep in ((True, "notable"), (False, "")):
            suffix = f"/{ep}" if ep else ""
            extra = "&detail=full" if is_notable else "&maxResults=150"
            url = f"https://api.ebird.org/v2/data/obs/geo/recent{suffix}?lat={args.lat}&lng={args.lon}&dist=50&back={args.back}{extra}"
            try:
                for o in fetch_ebird(url, eb_key):
                    sci = (o.get("sciName") or "").strip().lower()
                    d = haversine_km(args.lat, args.lon, float(o.get("lat", args.lat)), float(o.get("lng", args.lon)))
                    consider(sci, o.get("comName") or sci, o.get("locName") or "", d, is_notable)
            except Exception as exc:
                print(f"Warn eBird ({ep or 'recent'}): {exc}", file=sys.stderr)

    # iNaturalist ultimi giorni (sempre attivo anche senza chiave eBird)
    d1 = (dt.date.today() - dt.timedelta(days=args.back)).isoformat()
    inat_url = f"https://api.inaturalist.org/v1/observations?lat={args.lat}&lng={args.lon}&radius=60&d1={d1}&iconic_taxa=Aves&per_page=80&order_by=observed_at&order=desc"
    try:
        with urllib.request.urlopen(urllib.request.Request(inat_url, headers={"User-Agent": "WatchBirding-Alerts/1.0"}), timeout=15) as r:
            rows = json.loads(r.read().decode("utf-8")).get("results") or []
            for obs in rows:
                sci = ((obs.get("taxon") or {}).get("name") or "").strip().lower()
                coords = (obs.get("geojson") or {}).get("coordinates") or []
                if len(coords) < 2:
                    continue
                d = haversine_km(args.lat, args.lon, float(coords[1]), float(coords[0]))
                consider(
                    sci,
                    (obs.get("taxon") or {}).get("preferred_common_name") or sci,
                    obs.get("place_guess") or "iNaturalist",
                    d,
                    False,
                )
    except Exception as exc:
        print(f"Warn iNaturalist: {exc}", file=sys.stderr)

    new_items = sorted(candidates.values(), key=lambda x: (x["rank"], x["dist"]))
    if new_items:
        lines = [f"[{x['tag']}] {x['name']} · {x['dist']} km ({x['loc']})" for x in new_items[:6]]
        title = f"WatchBirding: {len(new_items)} {'nuova allerta' if len(new_items) == 1 else 'nuove allerte'} in zona!"
        body = "\n".join(lines)
        if args.dry_run:
            print(f"[DRY-RUN] {title}\n{body}")
        else:
            send_ntfy(args.ntfy, title, body)
            for x in new_items:
                sent_map[x["sci"]] = now_ts
            save_sent_state(state_path, sent_map)
            print(f"Inviate {len(new_items)} nuove allerte su ntfy.sh (silenzio {args.cooldown_days}g per queste specie).")
    else:
        if not args.dry_run:
            # Salva comunque lo stato potato cosi GitHub Cache non perde le notifiche precedenti.
            save_sent_state(state_path, sent_map)
        print("Nessuna nuova allerta interessante rilevata -> nessuna notifica inviata.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
