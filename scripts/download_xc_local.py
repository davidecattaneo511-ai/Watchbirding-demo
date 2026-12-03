#!/usr/bin/env python3
r"""Scarica in locale (su disco D: o in ./audio_xc/) le registrazioni Xeno-Canto q:A/B per tutte le specie di WatchBirding.

Uso tipico (salva su D: senza consumare spazio su C: ne' GitHub):
  py scripts/download_xc_local.py --key LA_TUA_CHIAVE_XC --scope national --out D:\Download\BirdNET-Go\xc_audio

Oppure direttamente dentro il repo (compresso a 20s 64kbps mono, ~55 MB per 337 specie):
  py scripts/download_xc_local.py --key LA_TUA_CHIAVE_XC --scope national --out ./audio_xc --trim-sec 20
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parent.parent
CORE_JS = ROOT_DIR / "js" / "core.js"


def parse_species_catalog(scope: str) -> list[dict]:
    txt = CORE_JS.read_text(encoding="utf-8")

    # Estrae mappa sci -> code dal blocco SPECIES_CODE_BY_SCI + SPECIES
    sci_to_code: dict[str, str] = {}
    for m in re.finditer(r"'([^']+)'\s*:\s*'([a-z0-9]+)'", txt):
        sci_to_code[m.group(1).strip().lower()] = m.group(2).strip()
    for m in re.finditer(r"code:\s*'([^']+)'[^}]*?sci:\s*'([^']+)'", txt):
        sci_to_code[m.group(2).strip().lower()] = m.group(1).strip()

    def slug_code(sci: str, idx: int) -> str:
        low = sci.lower()
        if low in sci_to_code:
            return sci_to_code[low]
        parts = re.sub(r"[^a-z\s]", "", low).split()
        if len(parts) >= 2:
            return f"{parts[0][:3]}{parts[1][:3]}{idx % 10}"
        return f"sp{idx}"

    species: list[dict] = []
    seen_sci: set[str] = set()
    for line in txt.splitlines():
        if not re.match(r"^\d+\|", line):
            continue
        cols = line.split("|")
        if len(cols) < 5:
            continue
        dex_id = int(cols[0])
        if scope == "regional" and dex_id > 264:
            continue
        if scope == "national" and dex_id > 337:
            continue
        it_name = cols[1].strip()
        sci = cols[2].strip()
        if not sci or sci.lower() in seen_sci:
            continue
        seen_sci.add(sci.lower())
        species.append({
            "id": dex_id,
            "code": slug_code(sci, dex_id),
            "it": it_name,
            "sci": sci,
        })
    return species


def score_recording(rec: dict) -> float:
    q = str(rec.get("q") or "").upper()
    q_bonus = 140 if q == "A" else (105 if q == "B" else 60)
    fname = str(rec.get("file-name") or "").lower()
    ext_bonus = 24 if fname.endswith((".mp3", ".m4a")) else (-35 if fname.endswith(".wav") else 0)

    dur = 0
    raw_len = str(rec.get("length") or "").strip().split(":")
    try:
        if len(raw_len) == 2:
            dur = int(raw_len[0]) * 60 + int(raw_len[1])
        elif len(raw_len) == 1 and raw_len[0]:
            dur = int(raw_len[0])
    except ValueError:
        dur = 0
    dur_bonus = 16 if 0 < dur <= 45 else (-24 if dur > 90 else 0)

    also = rec.get("also") or []
    bg_pen = min(28, len([a for a in also if a]) * 8) if isinstance(also, list) and also else 12
    eu_bonus = 10 if re.search(r"italy|france|spain|germany|switzerland|austria|united kingdom|netherlands", str(rec.get("cnt") or ""), re.I) else 0
    return q_bonus + ext_bonus + dur_bonus + eu_bonus - bg_pen


def extract_direct_url(rec: dict) -> str:
    sono = (rec.get("sono") or {}).get("small") or (rec.get("sono") or {}).get("med") or ""
    fname = str(rec.get("file-name") or "").strip()
    m = re.search(r"(?://|https?://)([^/]+/sounds/uploaded/[^/]+)/ffts/", sono, re.I)
    if m and fname:
        return f"https://{m.group(1)}/{urllib.parse.quote(fname)}"
    raw = str(rec.get("file") or "")
    if raw.startswith("//"):
        return "https:" + raw
    return raw


def download_best_for_species(sp: dict, xc_key: str, out_dir: Path, ffmpeg_bin: str | None, trim_sec: int) -> dict | None:
    parts = sp["sci"].split()
    if len(parts) < 2:
        return None
    q = f"gen:{parts[0]} sp:{parts[1]}"
    api_url = f"https://xeno-canto.org/api/3/recordings?query={urllib.parse.quote(q)}&per_page=10&page=1&key={urllib.parse.quote(xc_key)}"
    req = urllib.request.Request(api_url, headers={"User-Agent": "WatchBirding-XC-Sync/1.0"})
    with urllib.request.urlopen(req, timeout=15) as r:
        data = json.loads(r.read().decode("utf-8"))
    recs = data.get("recordings") or []
    if not recs:
        return None
    recs.sort(key=score_recording, reverse=True)

    target_mp3 = out_dir / f"{sp['code']}.mp3"
    for best in recs[:3]:
        direct = extract_direct_url(best)
        fallback = str(best.get("file") or "")
        if fallback.startswith("//"):
            fallback = "https:" + fallback
        for dl_url in [u for u in (direct, fallback) if u.startswith("http")]:
            try:
                dl_req = urllib.request.Request(dl_url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(dl_req, timeout=20) as resp:
                    raw_bytes = resp.read()
                if len(raw_bytes) < 2048:
                    continue
                if ffmpeg_bin and trim_sec > 0:
                    with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as tf:
                        tf.write(raw_bytes)
                        tmp_in = tf.name
                    try:
                        cmd = [
                            ffmpeg_bin, "-y", "-hide_banner", "-loglevel", "error",
                            "-i", tmp_in, "-t", str(trim_sec),
                            "-ac", "1", "-ar", "44100", "-b:a", "64k",
                            str(target_mp3)
                        ]
                        pr = subprocess.run(cmd, capture_output=True, timeout=30)
                        if pr.returncode != 0 or not target_mp3.exists() or target_mp3.stat().st_size < 1024:
                            target_mp3.write_bytes(raw_bytes)
                    finally:
                        try:
                            os.remove(tmp_in)
                        except OSError:
                            pass
                else:
                    target_mp3.write_bytes(raw_bytes)

                return {
                    "code": sp["code"],
                    "sci": sp["sci"],
                    "file": target_mp3.name,
                    "size": target_mp3.stat().st_size,
                    "q": str(best.get("q") or ""),
                    "rec": str(best.get("rec") or "Xeno-Canto"),
                    "cnt": str(best.get("cnt") or ""),
                    "lic": str(best.get("lic") or ""),
                    "xcId": str(best.get("id") or ""),
                }
            except Exception:
                continue
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Scarica in locale le registrazioni Xeno-Canto per WatchBirding.")
    parser.add_argument("--key", default=os.environ.get("XC_API_KEY", ""), help="Chiave API Xeno-Canto v3")
    parser.add_argument("--scope", choices=("regional", "national", "all"), default="national", help="Quante specie scaricare (default: national = 337)")
    parser.add_argument("--out", default=r"D:\Download\BirdNET-Go\xc_audio", help="Cartella destinazione MP3 + index.json")
    parser.add_argument("--trim-sec", type=int, default=22, help="Durata max in secondi per ridurre peso MP3 (0 = file originale)")
    parser.add_argument("--delay", type=float, default=0.35, help="Pausa tra richieste API in secondi (default: 0.35)")
    args = parser.parse_args()

    if not args.key.strip():
        print("ERRORE: specifica --key LA_TUA_CHIAVE_XENO_CANTO (da xeno-canto.org/account)", file=sys.stderr)
        return 1

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    index_path = out_dir / "index.json"

    existing: dict[str, dict] = {}
    if index_path.exists():
        try:
            existing = json.loads(index_path.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    ffmpeg_bin = shutil.which("ffmpeg")
    catalog = parse_species_catalog(args.scope)
    total = len(catalog)
    print(f"Avvio download Xeno-Canto ({args.scope}: {total} specie) -> {out_dir}")
    print(f"Compressione ffmpeg: {'SI (max ' + str(args.trim_sec) + 's @ 64kbps mono)' if ffmpeg_bin and args.trim_sec > 0 else 'NO (file originali)'}")

    done_count = 0
    for idx, sp in enumerate(catalog, start=1):
        mp3_path = out_dir / f"{sp['code']}.mp3"
        if sp["code"] in existing and mp3_path.exists() and mp3_path.stat().st_size > 2048:
            done_count += 1
            continue

        try:
            meta = download_best_for_species(sp, args.key.strip(), out_dir, ffmpeg_bin, args.trim_sec)
            if meta:
                existing[sp["code"]] = meta
                done_count += 1
                kb = round(meta["size"] / 1024)
                print(f"[{idx}/{total}] {sp['it']} ({sp['sci']}) -> OK {kb} KB [q:{meta['q']}]")
                if idx % 10 == 0:
                    index_path.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
            else:
                print(f"[{idx}/{total}] {sp['it']} ({sp['sci']}) -> nessun file XC")
        except Exception as exc:
            print(f"[{idx}/{total}] {sp['it']} ({sp['sci']}) -> ERRORE: {exc}")
        time.sleep(max(0.1, args.delay))

    index_path.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
    total_mb = sum((out_dir / m["file"]).stat().st_size for m in existing.values() if (out_dir / m["file"]).exists()) / (1024 * 1024)
    print(f"Completato: {len(existing)}/{total} specie salvate ({total_mb:.1f} MB totali) in {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
