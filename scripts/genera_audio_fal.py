#!/usr/bin/env python3
"""
Generatore descrizioni vocali BirdDex tramite fal.ai (MiniMax Voice Clone + Speech-02-HD)
1. Clona la voce una sola volta da un MP3 di riferimento in ./audio_birdex/
   (salva il voice_id in ./audio_birdex/.minimax_voice_id.txt per riusarlo)
2. Genera gli MP3 mancanti in ./audio_birdex/ e aggiorna ./audio_birdex/index.json
"""

import base64
import csv
import json
import os
import re
import subprocess
import time
import unicodedata
import urllib.error
import urllib.request

# ==============================================================================
# CONFIGURAZIONE
# ==============================================================================
FAL_KEY = os.environ.get("FAL_KEY", "").strip()

FAL_CLONE_MODEL = "fal-ai/minimax/voice-clone"
FAL_TTS_MODEL = "fal-ai/minimax/speech-02-hd"

CSV_INPUT = "birdex.csv"          # File CSV nella root del progetto
CARTELLA_OUTPUT = "audio_birdex"  # Cartella letta da js/birddex.js

# File audio di riferimento per il voice clone (lascia "" per scegliere
# automaticamente l'MP3 più lungo/grande presente in audio_birdex/)
REF_AUDIO_FILE = ""
VOICE_ID_CACHE_FILE = os.path.join(CARTELLA_OUTPUT, ".minimax_voice_id.txt")

# Nomi esatti delle colonne nel tuo CSV:
COL_ID = "ID_Dex"
COL_NOME_IT = "Nome_Italiano"
COL_NOME_SCI = "Nome_Scientifico"
COL_DESCRIZIONE = "Dex_Entry"

# Intervallo ID da generare (339 = Cigno minore -> 584 = Tortora delle palme)
ID_MIN = 339
ID_MAX = 584

# Impostazioni MiniMax Speech-02-HD
VOICE_SPEED = 1.0
VOICE_VOL = 1.0
VOICE_PITCH = 0
LANGUAGE_BOOST = "Italian"

# Effetto Pokédex post-produzione tramite FFmpeg (True = attivo, False = pulito)
APPLICA_EFFETTO_POKEDEX = True

# Modalità Test: imposta un numero (es. 2) per provare prima su 2 file.
# Imposta None per generare TUTTO l'intervallo 339..584.
LIMITE_TEST = 2
# ==============================================================================


def crea_slug(testo: str) -> str:
    """Trasforma 'Airone cenerino' in 'airone_cenerino' per nomi file sicuri."""
    testo = unicodedata.normalize("NFKD", testo).encode("ascii", "ignore").decode("ascii")
    testo = re.sub(r"[^\w\s-]", "", testo.lower())
    return re.sub(r"[-\s]+", "_", testo).strip("_")


def pulisci_testo_per_tts(testo: str) -> str:
    """Sostituisce abbreviazioni che causano pause errate nella lettura vocale."""
    sostituzioni = {
        r"\bcm\.?\b": "centimetri",
        r"\bmm\.?\b": "millimetri",
        r"\bkm\.?\b": "chilometri",
        r"\bm\.?\b": "metri",
        r"\bes\.": "ad esempio",
        r"\becc\.": "eccetera",
        r"\bca\.": "circa",
        r"\bssp\.": "sottospecie",
    }
    risultato = testo.strip()
    for pattern, rimpiazzo in sostituzioni.items():
        risultato = re.sub(pattern, rimpiazzo, risultato, flags=re.IGNORECASE)
    return risultato


def applica_filtro_pokedex_ffmpeg(input_mp3: str, output_mp3: str):
    """Replica l'effetto 'Cheap Microphone' / speaker Pokédex via FFmpeg."""
    temp_file = output_mp3 + ".tmp.mp3"
    filtro_audio = (
        "highpass=f=300,lowpass=f=3400,"
        "acompressor=threshold=-18dB:ratio=4:attack=5:release=50,volume=1.3"
    )
    comando = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", input_mp3,
        "-af", filtro_audio,
        "-b:a", "128k",
        temp_file,
    ]
    try:
        subprocess.run(comando, check=True)
        os.replace(temp_file, output_mp3)
    except FileNotFoundError:
        print("⚠️  FFmpeg non trovato sul PC: salvo l'audio pulito senza filtro.")
    except subprocess.CalledProcessError as e:
        print(f"⚠️  Errore FFmpeg su {output_mp3}: {e}")
        if os.path.exists(temp_file):
            os.remove(temp_file)


def fal_post_json(model_path: str, payload: dict) -> dict | None:
    """Invia una richiesta POST JSON a fal.run con autenticazione FAL_KEY."""
    url = f"https://fal.run/{model_path}"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Key {FAL_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="replace")
        print(f"❌ Errore fal.ai ({e.code}): {err_body}")
        if e.code == 401:
            print("💡 Verifica su https://fal.ai/dashboard/keys che FAL_KEY sia attiva.")
        return None
    except Exception as e:
        print(f"❌ Errore connessione fal.ai: {e}")
        return None


def scegli_audio_riferimento(cartella: str) -> str | None:
    """Seleziona il file di riferimento (o l'MP3 più grande in audio_birdex/)."""
    if REF_AUDIO_FILE and os.path.exists(REF_AUDIO_FILE):
        return REF_AUDIO_FILE
    if not os.path.isdir(cartella):
        return None
    mp3s = [
        os.path.join(cartella, f)
        for f in os.listdir(cartella)
        if f.lower().endswith(".mp3") and os.path.getsize(os.path.join(cartella, f)) > 0
    ]
    if not mp3s:
        return None
    # Sceglie il file più grande (più lungo, quindi sicuramente >= 10s)
    mp3s.sort(key=lambda p: os.path.getsize(p), reverse=True)
    return mp3s[0]


def ottieni_o_crea_voice_clone() -> str | None:
    """Riusa il voice_id salvato oppure crea un nuovo clone su fal.ai ($1.50)."""
    if os.path.exists(VOICE_ID_CACHE_FILE):
        with open(VOICE_ID_CACHE_FILE, "r", encoding="utf-8") as f:
            cached = f.read().strip()
        if cached:
            print(f"🎙️  Uso voice clone MiniMax già salvato: {cached}")
            return cached

    ref_path = scegli_audio_riferimento(CARTELLA_OUTPUT)
    if not ref_path:
        print(f"❌ Nessun file MP3 di riferimento trovato in {CARTELLA_OUTPUT}/.")
        return None

    size_kb = os.path.getsize(ref_path) / 1024.0
    print(f"🎙️  Creazione MiniMax Voice Clone da: {ref_path} ({size_kb:.1f} KB) [~$1.50 una tantum]...")

    with open(ref_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("ascii")
    ext = os.path.splitext(ref_path)[1].lower()
    mime = "audio/wav" if ext == ".wav" else "audio/mpeg"
    data_uri = f"data:{mime};base64,{b64}"

    custom_id = f"watchbirding_dex_{int(time.time())}"
    payload = {
        "audio_url": data_uri,
        "custom_voice_id": custom_id,
        "text": "Prova voce WatchBirding BirdDex in italiano.",
        "noise_reduction": True,
        "need_volume_normalization": True,
    }
    data = fal_post_json(FAL_CLONE_MODEL, payload)
    if not data:
        return None

    voice_id = data.get("custom_voice_id") or data.get("voice_id") or custom_id
    with open(VOICE_ID_CACHE_FILE, "w", encoding="utf-8") as f:
        f.write(voice_id)
    print(f"✅ Voice clone creato e salvato in {VOICE_ID_CACHE_FILE}: {voice_id}")
    return voice_id


def genera_audio_minimax(testo: str, voice_id: str, percorso_file: str) -> bool:
    """Chiama fal-ai/minimax/speech-02-hd e scarica l'MP3 generato."""
    payload = {
        "text": testo,
        "voice_setting": {
            "voice_id": voice_id,
            "speed": VOICE_SPEED,
            "vol": VOICE_VOL,
            "pitch": VOICE_PITCH,
            "emotion": "neutral",
        },
        "language_boost": LANGUAGE_BOOST,
        "output_format": "url",
    }
    data = fal_post_json(FAL_TTS_MODEL, payload)
    if not data:
        return False

    audio_url = (data.get("audio") or {}).get("url")
    if not audio_url:
        print(f"❌ Risposta MiniMax senza audio.url: {data}")
        return False

    try:
        with urllib.request.urlopen(audio_url, timeout=60) as audio_res:
            content = audio_res.read()
    except Exception as e:
        print(f"❌ Errore download audio: {e}")
        return False

    with open(percorso_file, "wb") as f:
        f.write(content)
    return True


def aggiorna_index_json(cartella: str):
    """Rigenera audio_birdex/index.json usato da js/birddex.js."""
    files = sorted(
        f for f in os.listdir(cartella)
        if f.lower().endswith(".mp3") and os.path.getsize(os.path.join(cartella, f)) > 0
    )
    index_path = os.path.join(cartella, "index.json")
    with open(index_path, "w", encoding="utf-8") as f:
        json.dump(files, f, ensure_ascii=False, indent=2)
    print(f"📄 Aggiornato {index_path} ({len(files)} file MP3).")


def normalizza_birdex_csv(csv_path: str, delimitatore: str):
    """Rimuove Chiurlottello / Picchio rosso maggiore sardo e riscala ID_Dex 1..584."""
    esclusi = {"picchio rosso maggiore sardo", "chiurlottello"}
    with open(csv_path, mode="r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f, delimiter=delimitatore)
        fieldnames = reader.fieldnames or []
        rows = list(reader)

    modificato = False
    pulite = []
    for r in rows:
        nome = (r.get(COL_NOME_IT) or "").strip().lower()
        if nome in esclusi:
            modificato = True
            continue
        pulite.append(r)

    for idx, r in enumerate(pulite, start=1):
        nuovo_id = str(idx)
        if (r.get(COL_ID) or "").strip() != nuovo_id:
            r[COL_ID] = nuovo_id
            modificato = True
        sez = r.get("Sezione_Dex") or ""
        if "339-586" in sez:
            r["Sezione_Dex"] = sez.replace("339-586", "338-584")
            modificato = True
        if "265-338" in sez:
            r["Sezione_Dex"] = sez.replace("265-338", "265-337")
            modificato = True

    if modificato and fieldnames:
        with open(csv_path, mode="w", encoding="utf-8-sig", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=fieldnames, delimiter=delimitatore)
            writer.writeheader()
            writer.writerows(pulite)
        print(f"🧹 Aggiornato {csv_path}: {len(pulite)} specie totali (ID 1..{len(pulite)}).")

    return pulite


def main():
    if not os.path.exists(CSV_INPUT):
        print(f"❌ File CSV non trovato: {os.path.abspath(CSV_INPUT)}")
        return

    os.makedirs(CARTELLA_OUTPUT, exist_ok=True)

    with open(CSV_INPUT, mode="r", encoding="utf-8-sig") as f:
        campione = f.read(2048)
        delimitatore = ";" if campione.count(";") > campione.count(",") else ","

    reader = normalizza_birdex_csv(CSV_INPUT, delimitatore)

    if not FAL_KEY:
        print("❌ Imposta FAL_KEY nell'ambiente (es. $env:FAL_KEY='...') prima di generare gli audio!")
        return

    coda = []
    totale_caratteri = 0

    for idx, riga in enumerate(reader, start=1):
        nome_it = (riga.get(COL_NOME_IT) or "").strip()
        nome_sci = (riga.get(COL_NOME_SCI) or "").strip()
        descr = (riga.get(COL_DESCRIZIONE) or "").strip()

        if not nome_it or not descr:
            continue

        raw_id = (riga.get(COL_ID) or "").strip() if COL_ID else ""
        if raw_id.isdigit():
            id_num = int(raw_id)
            if (ID_MIN is not None and id_num < ID_MIN) or (ID_MAX is not None and id_num > ID_MAX):
                continue
        num_id = (raw_id or str(idx)).zfill(3)
        nome_file = f"{num_id}_{crea_slug(nome_it)}.mp3"
        percorso_completo = os.path.join(CARTELLA_OUTPUT, nome_file)

        testo_completo = (
            f"{nome_it}. {nome_sci}. {descr}" if nome_sci else f"{nome_it}. {descr}"
        )
        testo_completo = pulisci_testo_per_tts(testo_completo)

        if os.path.exists(percorso_completo) and os.path.getsize(percorso_completo) > 0:
            continue

        coda.append((nome_file, percorso_completo, testo_completo))
        totale_caratteri += len(testo_completo)

    if LIMITE_TEST:
        coda = coda[:LIMITE_TEST]
        totale_caratteri = sum(len(t) for _, _, t in coda)
        print(f"🧪 MODALITÀ TEST ATTIVA: processo solo i primi {len(coda)} file da generare.")

    has_cached_voice = os.path.exists(VOICE_ID_CACHE_FILE) and os.path.getsize(VOICE_ID_CACHE_FILE) > 0
    stima_tts_usd = (totale_caratteri / 1000.0) * 0.10
    stima_clone_usd = 0.0 if has_cached_voice else 1.50
    print("\n--- RIEPILOGO PRE-GENERAZIONE (fal.ai MiniMax) ---")
    print(f"Modello TTS            : {FAL_TTS_MODEL}")
    print(f"Voice clone            : {'già salvato' if has_cached_voice else 'da creare (~$1.50 una tantum)'}")
    print(f"File nuovi da generare : {len(coda)}")
    print(f"Caratteri totali       : {totale_caratteri:,}")
    print(f"Costo stimato totale   : ~${stima_clone_usd + stima_tts_usd:.2f}")
    print("--------------------------------------------------\n")

    if not coda:
        print("✅ Tutti i file risultano già generati!")
        aggiorna_index_json(CARTELLA_OUTPUT)
        return

    conferma = input("Vuoi procedere con MiniMax su fal.ai? (s/n): ").strip().lower()
    if conferma != "s":
        print("Operazione annullata. Nessun credito consumato.")
        return

    voice_id = ottieni_o_crea_voice_clone()
    if not voice_id:
        print("⛔ Impossibile ottenere il voice clone.")
        return

    for i, (nome_file, percorso_completo, testo) in enumerate(coda, start=1):
        print(f"[{i}/{len(coda)}] Generazione {nome_file} ({len(testo)} car.)...")
        successo = genera_audio_minimax(testo, voice_id, percorso_completo)
        if successo:
            if APPLICA_EFFETTO_POKEDEX:
                applica_filtro_pokedex_ffmpeg(percorso_completo, percorso_completo)
            time.sleep(0.35)
        else:
            print("⛔ Interruzione per errore API. Rilancia lo script per riprendere da qui.")
            break

    aggiorna_index_json(CARTELLA_OUTPUT)
    print("\n🎉 Elaborazione completata!")


if __name__ == "__main__":
    main()
