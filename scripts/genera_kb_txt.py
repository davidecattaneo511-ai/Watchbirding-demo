#!/usr/bin/env python3
"""
Converte birdex.csv in birdex_kb.txt (formato pulito e compatto per
Knowledge Base / RAG di ElevenLabs Agents).
"""

import csv
import os

CSV_INPUT = "birdex.csv"
TXT_OUTPUT = "birdex_kb.txt"


def main():
    if not os.path.exists(CSV_INPUT):
        print(f"❌ File non trovato: {os.path.abspath(CSV_INPUT)}")
        return

    with open(CSV_INPUT, mode="r", encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

    lines = [
        "CATALOGO UFFICIALE BIRDDEX ITALIA (584 SPECIE)",
        "Usa sempre questi nomi italiani e scientifici esatti.\n",
    ]

    for r in rows:
        dex_id = (r.get("ID_Dex") or "").strip().zfill(3)
        it = (r.get("Nome_Italiano") or "").strip()
        sci = (r.get("Nome_Scientifico") or "").strip()
        en = (r.get("Nome_Inglese_eBird") or "").strip()
        cat = (r.get("Pokedex_Categoria") or "").strip()
        grp = (r.get("Gruppo_Tassonomico") or "").strip()
        size = (r.get("Taglia_cm") or "").strip()
        fen = (r.get("Fenologia") or "").strip()
        rar = (r.get("Rarita_Lombardia") or "").strip()
        hab = (r.get("Habitat_Target") or "").strip()
        desc = (r.get("Dex_Entry") or "").strip()

        if not it or not sci:
            continue

        lines.append(f"#{dex_id} {it} ({sci} | {en})")
        lines.append(
            f"Categoria: {cat} | Gruppo: {grp} | Taglia: {size} cm | Fenologia: {fen} | Rarità: {rar}"
        )
        if hab:
            lines.append(f"Habitat: {hab}")
        if desc:
            lines.append(f"Descrizione: {desc}")
        lines.append("")

    with open(TXT_OUTPUT, mode="w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    size_kb = os.path.getsize(TXT_OUTPUT) / 1024.0
    print(f"✅ Creato {TXT_OUTPUT} ({len(rows)} specie, {size_kb:.1f} KB) pronto per ElevenLabs Knowledge Base!")


if __name__ == "__main__":
    main()
