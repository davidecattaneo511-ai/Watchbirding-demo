# WatchBirding — Contesto & Regole di Progetto

## Architettura & Vincoli
- **Hosting:** GitHub Pages (solo file statici HTML/CSS/JS, nessun backend, nessun build step obbligatorio).
- **Target primario:** PWA su iPhone (Safari iOS) con supporto Dynamic Island (`env(safe-area-inset-*)`) e dark mode (`[data-theme="dark"]`).
- **Dipendenze CDN:** Leaflet.js + Leaflet.markercluster (mappe OSM), `@google/model-viewer` (medaglie 3D `.glb`).

## Risorse Locali (NON rinominare né spostare)
- `./audio/radio/*.mp3` + `transizione.mp3` (BirdGear Radio).
- `./3d_models/medaglia_*.glb` (8 file: garzaia, fronda, tuffo, lanca, picchiata, corteccia, luna, vetta).

## Dati Condivisi & Storage
- **Unico import CSV:** `MyEBirdData.csv` viene caricato una sola volta e alimenta BirdDex, Mappa (Box), Radar, Squadra, Albero Evolutivo e Medaglie.
- **Chiavi localStorage da preservare:** `wb_ebird_api_key`, `wb_box_lifers_geo_v1`, `wb_squadra_v1`.
- **Soglie BirdDex:** Regionale (<= 264), Nazionale (<= 337, esclusi misteriosi), Misteriosi (tutti fino a 584).

## Regole Critiche iOS / UX
- **Audio Radio su iOS:** usare `<audio>` nativo + `MediaSession API` (MAI `AudioContext` per `bgm`, altrimenti si blocca a schermo spento) + sblocco sincrono al tap.
- **Z-index:** Header (`40`), Scanner (`35`), BirdDex Fullscreen (`1200`), Picker Squadra (`1240`), Modal Squadra (`1260`), Modal Medaglie (`1280`), Albero Fullscreen (`1350`).
- **Sticker:** usare sempre `buildStickerImgHTML` (niente `<foreignObject>` in SVG ruotati su iOS Safari; niente `drop-shadow` quadrati tagliati).