import csv
import json
import os
import re
import time
import unicodedata
import subprocess
import urllib.error
import urllib.request

# ==============================================================================
# CONFIGURAZIONE (Modifica questi parametri in base al tuo CSV)
# ==============================================================================
API_KEY = os.environ.get("ELEVEN_API_KEY", "").strip() or "INSERISCI_QUI_LA_TUA_API_KEY_ELEVENLABS"
VOICE_ID = "HFfzuPsXPz2XLXIyChqQ"

CSV_INPUT = "birdex.csv"           # Nome del tuo file CSV
CARTELLA_OUTPUT = "audio_birdex"   # Cartella dove verranno salvati gli MP3

# Nomi esatti delle colonne nel tuo CSV:
COL_ID = "ID_Dex"                  # Es. 1, 2, 3... (lascia "" se non hai colonna ID)
COL_NOME_IT = "Nome_Italiano"      # Es. Tarabuso
COL_NOME_SCI = "Nome_Scientifico"  # Es. Botaurus stellaris
COL_DESCRIZIONE = "Dex_Entry"      # Testo della scheda Pokédex

# Intervallo ID da generare (339 = Cigno minore -> 584 = Tortora delle palme)
ID_MIN = 339
ID_MAX = 584

# Impostazioni ElevenLabs
MODEL_ID = "eleven_v4"               # ElevenLabs v4
STABILITY = 0.50                     # 0.0 Creative / 0.5 Natural / 1.0 Robust
SIMILARITY_BOOST = 0.90              # 0.90 = alta fedeltà al timbro originale
LANGUAGE_CODE = "it"                 # Forza fonetica italiana anche sui nomi latini

# Effetto Pokédex post-produzione tramite FFmpeg (True = attivo, False = audio pulito)
APPLICA_EFFETTO_POKEDEX = True

# Modalità Test: imposta un numero (es. 2) per generare solo i primi 2 file.
# Imposta None per generare TUTTO il CSV.
LIMITE_TEST = None

# Tetto massimo di caratteri/crediti da consumare in questo run (None = nessun limite)
MAX_CARATTERI = 20000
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
    # Taglia bassi (<300Hz) e alti (>3400Hz) + leggera compressione metallica
    filtro_audio = "highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=4:attack=5:release=50,volume=1.3"
    comando = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", input_mp3,
        "-af", filtro_audio,
        "-b:a", "128k",
        temp_file
    ]
    try:
        subprocess.run(comando, check=True)
        os.replace(temp_file, output_mp3)
    except FileNotFoundError:
        print("⚠️  FFmpeg non trovato sul PC: salvo l'audio pulito senza filtro.")
    except subprocess.CalledProcessError as e:
        print(f"⚠️  Errore FFmpeg su {output_mp3}: {e}")


def genera_audio_elevenlabs(testo: str, percorso_file: str) -> bool:
    """Invia la richiesta all'API di ElevenLabs e salva l'MP3."""
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}"
    headers = {
        "Accept": "audio/mpeg",
        "Content-Type": "application/json",
        "xi-api-key": API_KEY
    }
    payload = {
        "text": testo,
        "model_id": MODEL_ID,
        "language_code": LANGUAGE_CODE,
        "voice_settings": {
            "stability": STABILITY,
            "similarity_boost": SIMILARITY_BOOST,
            "style": 0.0,
            "use_speaker_boost": True
        }
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            content = resp.read()
        with open(percorso_file, "wb") as f:
            f.write(content)
        return True
    except urllib.error.HTTPError as e:
        print(f"❌ Errore API ({e.code}): {e.read().decode('utf-8', errors='replace')}")
        return False
    except Exception as e:
        print(f"❌ Errore connessione API: {e}")
        return False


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


def main():
    if API_KEY == "INSERISCI_QUI_LA_TUA_API_KEY_ELEVENLABS":
        print("❌ Inserisci prima la tua API Key di ElevenLabs nella variabile API_KEY (o in $env:ELEVEN_API_KEY)!")
        return

    os.makedirs(CARTELLA_OUTPUT, exist_ok=True)

    # Rileva automaticamente il delimitatore del CSV (, oppure ;)
    with open(CSV_INPUT, mode="r", encoding="utf-8-sig") as f:
        campione = f.read(2048)
        f.seek(0)
        delimitatore = ";" if campione.count(";") > campione.count(",") else ","
        reader = list(csv.DictReader(f, delimiter=delimitatore))

    # Calcolo preventivo dei caratteri e dei file già esistenti
    coda = []
    totale_caratteri = 0

    for idx, riga in enumerate(reader, start=1):
        nome_it = riga.get(COL_NOME_IT, "").strip()
        nome_sci = riga.get(COL_NOME_SCI, "").strip()
        descr = riga.get(COL_DESCRIZIONE, "").strip()

        if not nome_it or not descr:
            continue

        raw_id = riga.get(COL_ID, str(idx)).strip() if COL_ID else str(idx)
        if raw_id.isdigit():
            id_num = int(raw_id)
            if (ID_MIN is not None and id_num < ID_MIN) or (ID_MAX is not None and id_num > ID_MAX):
                continue

        num_id = raw_id.zfill(3)
        nome_file = f"{num_id}_{crea_slug(nome_it)}.mp3"
        percorso_completo = os.path.join(CARTELLA_OUTPUT, nome_file)

        # Costruzione della frase nello stile Pokédex (es. "Tarabuso. Botaurus stellaris. Il suo canto...")
        if nome_sci:
            testo_completo = f"{nome_it}. {nome_sci}. {descr}"
        else:
            testo_completo = f"{nome_it}. {descr}"

        testo_completo = pulisci_testo_per_tts(testo_completo)

        # Salta se il file esiste già (utile se interrompi e riprendi)
        if os.path.exists(percorso_completo) and os.path.getsize(percorso_completo) > 0:
            continue

        if MAX_CARATTERI is not None and (totale_caratteri + len(testo_completo)) > MAX_CARATTERI:
            break

        coda.append((nome_file, percorso_completo, testo_completo))
        totale_caratteri += len(testo_completo)

    if LIMITE_TEST:
        coda = coda[:LIMITE_TEST]
        totale_caratteri = sum(len(t) for _, _, t in coda)
        print(f"🧪 MODALITÀ TEST ATTIVA: verranno processati solo i primi {len(coda)} file da generare.")

    print("\n--- RIEPILOGO PRE-GENERAZIONE ---")
    print(f"File nuovi da generare : {len(coda)}")
    print(f"Caratteri totali stimati: {totale_caratteri:,} crediti")
    print("---------------------------------\n")

    if not coda:
        print("✅ Tutti i file risultano già generati nella cartella di output!")
        aggiorna_index_json(CARTELLA_OUTPUT)
        return

    conferma = input("Vuoi procedere con la generazione su ElevenLabs? (s/n): ").strip().lower()
    if conferma != "s":
        print("Operazione annullata. Nessun credito consumato.")
        return

    for i, (nome_file, percorso_completo, testo) in enumerate(coda, start=1):
        print(f"[{i}/{len(coda)}] Generazione {nome_file} ({len(testo)} car.)...")
        successo = genera_audio_elevenlabs(testo, percorso_completo)

        if successo:
            if APPLICA_EFFETTO_POKEDEX:
                applica_filtro_pokedex_ffmpeg(percorso_completo, percorso_completo)
            time.sleep(0.4)  # Pausa di sicurezza per evitare rate-limit API
        else:
            print("⛔ Interruzione per errore API. Rilancia lo script per riprendere da qui.")
            break

    aggiorna_index_json(CARTELLA_OUTPUT)
    print("\n🎉 Elaborazione completata!")


if __name__ == "__main__":
    main()
