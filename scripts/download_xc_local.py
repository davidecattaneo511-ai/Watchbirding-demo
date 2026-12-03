#!/usr/bin/env python3
r"""Scarica in locale (su ./audio_xc/ o D:) le registrazioni Xeno-Canto q:A/B per tutte le 584 specie di WatchBirding.

Riprende automaticamente saltando i file già scaricati, gestisce retry su timeout/502,
include #1 Cigno reale e #338 Cigno selvatico, ed effettua fallback su iNaturalist RG solo se XC non ha tracce.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parent.parent
CORE_JS = ROOT_DIR / "js" / "core.js"


def parse_species_catalog(scope: str) -> list[dict]:
    txt = CORE_JS.read_text(encoding="utf-8")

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
    for raw_line in txt.splitlines():
        # Include anche le righe iniziali tipo: const EMBEDDED_DEX_RAW = `1|Cigno reale|...`
        line = re.sub(r"^[^`]*`", "", raw_line) if "`" in raw_line and re.search(r"`\d+\|", raw_line) else raw_line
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


def fetch_bytes_retry(url: str, headers: dict, timeout: int = 25, retries: int = 3) -> bytes:
    last_exc: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            last_exc = exc
            if exc.code in (400, 401, 403, 404):
                raise
            time.sleep(1.2 * (attempt + 1))
        except Exception as exc:
            last_exc = exc
            time.sleep(1.2 * (attempt + 1))
    assert last_exc is not None
    raise last_exc


def save_transcoded_mp3(raw_bytes: bytes, target_mp3: Path, ffmpeg_bin: str | None, trim_sec: int) -> None:
    if ffmpeg_bin and trim_sec > 0:
        with tempfile.NamedTemporaryFile(suffix=".audio", delete=False) as tf:
            tf.write(raw_bytes)
            tmp_in = tf.name
        try:
            cmd = [
                ffmpeg_bin, "-y", "-hide_banner", "-loglevel", "error",
                "-i", tmp_in, "-t", str(trim_sec),
                "-ac", "1", "-ar", "44100", "-b:a", "64k",
                str(target_mp3),
            ]
            pr = subprocess.run(cmd, capture_output=True, timeout=35)
            if pr.returncode == 0 and target_mp3.exists() and target_mp3.stat().st_size >= 1024:
                return
        finally:
            try:
                os.remove(tmp_in)
            except OSError:
                pass
    target_mp3.write_bytes(raw_bytes)


def fallback_inat_audio(sp: dict, target_mp3: Path, ffmpeg_bin: str | None, trim_sec: int) -> dict | None:
    url = (
        f"https://api.inaturalist.org/v1/observations?taxon_name={urllib.parse.quote(sp['sci'])}"
        "&sounds=true&quality_grade=research&per_page=8&order_by=votes&order=desc"
    )
    try:
        raw_json = fetch_bytes_retry(url, {"User-Agent": "WatchBirding-XC-Sync/1.0"}, timeout=15, retries=2)
        data = json.loads(raw_json.decode("utf-8"))
        for obs in (data.get("results") or []):
            for snd in (obs.get("sounds") or []):
                furl = str(snd.get("file_url") or "")
                if not furl.startswith("http"):
                    continue
                try:
                    raw_audio = fetch_bytes_retry(furl, {"User-Agent": "Mozilla/5.0"}, timeout=20, retries=2)
                    if len(raw_audio) < 2048:
                        continue
                    save_transcoded_mp3(raw_audio, target_mp3, ffmpeg_bin, trim_sec)
                    who = (obs.get("user") or {}).get("login") or "iNaturalist"
                    return {
                        "code": sp["code"],
                        "sci": sp["sci"],
                        "file": target_mp3.name,
                        "size": target_mp3.stat().st_size,
                        "q": "RG",
                        "rec": f"iNat @{who}",
                        "cnt": "",
                        "lic": str(obs.get("license_code") or ""),
                        "xcId": "",
                    }
                except Exception:
                    continue
    except Exception:
        pass
    return None


def download_best_for_species(sp: dict, xc_key: str, out_dir: Path, ffmpeg_bin: str | None, trim_sec: int) -> dict | None:
    parts = sp["sci"].split()
    if len(parts) < 2:
        return None
    q = f"gen:{parts[0]} sp:{parts[1]}"
    api_url = f"https://xeno-canto.org/api/3/recordings?query={urllib.parse.quote(q)}&per_page=10&page=1&key={urllib.parse.quote(xc_key)}"

    raw_json = fetch_bytes_retry(api_url, {"User-Agent": "WatchBirding-XC-Sync/1.0"}, timeout=25, retries=3)
    data = json.loads(raw_json.decode("utf-8"))
    recs = data.get("recordings") or []

    target_mp3 = out_dir / f"{sp['code']}.mp3"
    if recs:
        recs.sort(key=score_recording, reverse=True)
        for best in recs[:5]:
            direct = extract_direct_url(best)
            fallback = str(best.get("file") or "")
            if fallback.startswith("//"):
                fallback = "https:" + fallback
            for dl_url in [u for u in (direct, fallback) if u.startswith("http")]:
                try:
                    raw_bytes = fetch_bytes_retry(dl_url, {"User-Agent": "Mozilla/5.0"}, timeout=25, retries=2)
                    if len(raw_bytes) < 2048:
                        continue
                    save_transcoded_mp3(raw_bytes, target_mp3, ffmpeg_bin, trim_sec)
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

    # Solo se Xeno-Canto non ha alcun file utilizzabile, prova iNaturalist Research Grade
    return fallback_inat_audio(sp, target_mp3, ffmpeg_bin, trim_sec)


def main() -> int:
    parser = argparse.ArgumentParser(description="Scarica in locale le registrazioni Xeno-Canto per WatchBirding.")
    parser.add_argument("--key", default=os.environ.get("XC_API_KEY", ""), help="Chiave API Xeno-Canto v3")
    parser.add_argument("--scope", choices=("regional", "national", "all"), default="national", help="Quante specie scaricare")
    parser.add_argument("--out", default=r"D:\Download\BirdNET-Go\xc_audio", help="Cartella destinazione MP3 + index.json")
    parser.add_argument("--trim-sec", type=int, default=20, help="Durata max in secondi per ridurre peso MP3 (0 = originale)")
    parser.add_argument("--workers", type=int, default=3, help="Download paralleli per velocizzare i retry (default: 3)")
    parser.add_argument("--delay", type=float, default=0.15, help="Pausa tra richieste per worker (default: 0.15s)")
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

    pending = []
    for sp in catalog:
        mp3_path = out_dir / f"{sp['code']}.mp3"
        if sp["code"] in existing and mp3_path.exists() and mp3_path.stat().st_size > 2048:
            continue
        pending.append(sp)

    already_ok = total - len(pending)
    print(f"Catalogo {args.scope}: {total} specie totali | Gia' presenti: {already_ok} | Da scaricare ora: {len(pending)}")
    if not pending:
        print("Tutte le specie sono gia' scaricate!")
        return 0

    lock = threading.Lock()
    counter = {"done": 0}

    def process_one(sp: dict) -> None:
        try:
            meta = download_best_for_species(sp, args.key.strip(), out_dir, ffmpeg_bin, args.trim_sec)
            with lock:
                counter["done"] += 1
                pos = counter["done"]
                if meta:
                    existing[sp["code"]] = meta
                    kb = round(meta["size"] / 1024)
                    print(f"[{pos}/{len(pending)}] {sp['it']} ({sp['sci']}) -> OK {kb} KB [q:{meta['q']}]", flush=True)
                    if pos % 5 == 0:
                        index_path.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
                else:
                    print(f"[{pos}/{len(pending)}] {sp['it']} ({sp['sci']}) -> nessun file XC/iNat", flush=True)
        except Exception as exc:
            with lock:
                counter["done"] += 1
                pos = counter["done"]
                print(f"[{pos}/{len(pending)}] {sp['it']} ({sp['sci']}) -> ERRORE: {exc}", flush=True)
        time.sleep(max(0.05, args.delay))

    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, min(6, args.workers))) as ex:
        ex.map(process_one, pending)

    index_path.write_text(json.dumps(existing, ensure_ascii=False, indent=2), encoding="utf-8")
    total_mb = sum((out_dir / m["file"]).stat().st_size for m in existing.values() if (out_dir / m["file"]).exists()) / (1024 * 1024)
    print(f"Completato: {len(existing)}/{total} specie salvate ({total_mb:.1f} MB totali) in {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
