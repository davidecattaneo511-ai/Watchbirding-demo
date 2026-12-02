#!/usr/bin/env python3
"""
WatchBirding — Convertitore & Cifratore Schede Private (PDF / PNG / JPG -> .wbcard)

Funzionalità:
1. Converte qualsiasi PDF o immagine (PNG/JPG/WebP) nel formato standard WatchBirding:
   - mode="card"   -> PNG 1016x640 (formato tessera ID-1 85.6x54mm, angoli smussati)
   - mode="avatar" -> PNG trasparente max 640x860 con trim dei margini vuoti
2. Cifra il PNG risultante in AES-256-GCM (PBKDF2-SHA256, 150.000 iterazioni) dentro cards/*.wbcard,
   così le immagini personali restano protette anche su repository GitHub Pages pubblici.

Requisiti: Python 3 + Google Chrome / Microsoft Edge installato (usa PDF.js + WebCrypto nativo).

Esempi d'uso:
  # Cifra tutte le schede predefinite (assets_private/birder_avatar.png + tessera_ebn.pdf):
  py scripts/prepare_card.py --code IL_TUO_CODICE

  # Aggiungi una nuova tessera da PDF o PNG:
  py scripts/prepare_card.py --input "nuova_tessera.pdf" --id "tessera_custom" --title "Tessera Ente" --mode card --code IL_TUO_CODICE
"""

import argparse
import base64
import functools
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import sys
import threading

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRIVATE_DIR = os.path.join(ROOT_DIR, 'assets_private')
CARDS_DIR = os.path.join(ROOT_DIR, 'cards')
MANIFEST_PATH = os.path.join(CARDS_DIR, 'cards.json')

CHROME_CANDIDATES = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    shutil.which('google-chrome') or '',
    shutil.which('chromium') or '',
    shutil.which('chrome') or '',
]

WORKER_HTML = b'''<!DOCTYPE html>
<html><head><meta charset="utf-8">
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
</head><body>
<script>
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

async function renderSourceToCanvas(srcUrl, isPdf, mode, radius) {
  const srcCanvas = document.createElement('canvas');
  if (isPdf) {
    const pdf = await pdfjsLib.getDocument(srcUrl).promise;
    const page = await pdf.getPage(1);
    const baseVp = page.getViewport({ scale: 1 });
    const targetW = mode === 'card' ? 1016 : 640;
    const scale = Math.max(2, (targetW * 2) / baseVp.width);
    const vp = page.getViewport({ scale });
    srcCanvas.width = Math.round(vp.width);
    srcCanvas.height = Math.round(vp.height);
    const sctx = srcCanvas.getContext('2d');
    await page.render({ canvasContext: sctx, viewport: vp }).promise;
  } else {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error('Impossibile caricare immagine'));
      img.src = srcUrl;
    });
    srcCanvas.width = img.naturalWidth;
    srcCanvas.height = img.naturalHeight;
    srcCanvas.getContext('2d').drawImage(img, 0, 0);
  }

  const out = document.createElement('canvas');
  const ctx = out.getContext('2d');

  if (mode === 'avatar') {
    // Trim margini completamente trasparenti mantenendo le proporzioni originali
    const sw = srcCanvas.width, sh = srcCanvas.height;
    const raw = srcCanvas.getContext('2d').getImageData(0, 0, sw, sh).data;
    let minX = sw, minY = sh, maxX = -1, maxY = -1;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (raw[(y * sw + x) * 4 + 3] > 8) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX) { minX = 0; minY = 0; maxX = sw - 1; maxY = sh - 1; }
    const cropW = maxX - minX + 1;
    const cropH = maxY - minY + 1;
    const scale = Math.min(1, 640 / cropW, 860 / cropH);
    out.width = Math.round(cropW * scale);
    out.height = Math.round(cropH * scale);
    ctx.drawImage(srcCanvas, minX, minY, cropW, cropH, 0, 0, out.width, out.height);
  } else {
    // Formato tessera standard 1016x640 (85.6x54 mm) con angoli smussati
    const W = 1016, H = 640;
    out.width = W;
    out.height = H;
    ctx.save();
    roundRectPath(ctx, 0, 0, W, H, radius);
    ctx.clip();
    const scale = Math.max(W / srcCanvas.width, H / srcCanvas.height);
    const dw = srcCanvas.width * scale;
    const dh = srcCanvas.height * scale;
    ctx.drawImage(srcCanvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }
  return out;
}

function bytesToB64(u8) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

async function encryptBytesAesGcm(plainU8, passcode) {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const iter = 150000;
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(passcode), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
    keyMat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainU8);
  return {
    v: 1,
    alg: 'PBKDF2-SHA256/AES-256-GCM',
    iter,
    mime: 'image/png',
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(ct))
  };
}

(async () => {
  try {
    const jobRes = await fetch('/__job');
    const job = await jobRes.json();
    const results = [];
    for (const item of job.items) {
      const canvas = await renderSourceToCanvas(item.srcUrl, item.isPdf, item.mode, item.radius);
      const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
      const pngU8 = new Uint8Array(await blob.arrayBuffer());
      const encObj = await encryptBytesAesGcm(pngU8, job.code);
      results.push({
        id: item.id,
        width: canvas.width,
        height: canvas.height,
        pngB64: item.savePreviewPng ? bytesToB64(pngU8) : null,
        wbcard: encObj
      });
    }
    await fetch('/__done', { method: 'POST', body: JSON.stringify({ ok: true, results }) });
  } catch (err) {
    await fetch('/__done', { method: 'POST', body: JSON.stringify({ ok: false, error: String(err && err.stack ? err.stack : err) }) });
  }
})();
</script></body></html>'''


def find_browser():
    for c in CHROME_CANDIDATES:
        if c and os.path.exists(c):
            return c
    raise RuntimeError('Chrome o Edge non trovato. Installa Google Chrome per convertire/cifrare le schede.')


def process_items_with_browser(items, passcode):
    browser = find_browser()
    done_ev = threading.Event()
    payload_out = {}

    class Handler(http.server.SimpleHTTPRequestHandler):
        def do_GET(self):
            if self.path == '/__worker__.html':
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(WORKER_HTML)))
                self.end_headers()
                self.wfile.write(WORKER_HTML)
            elif self.path == '/__job':
                body = json.dumps({'code': passcode, 'items': items}).encode('utf-8')
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif self.path.startswith('/__src/'):
                idx = int(self.path.split('/__src/', 1)[1].split('?', 1)[0])
                fpath = items[idx]['absPath']
                ext = os.path.splitext(fpath)[1].lower()
                ctype = {
                    '.pdf': 'application/pdf',
                    '.png': 'image/png',
                    '.jpg': 'image/jpeg',
                    '.jpeg': 'image/jpeg',
                    '.webp': 'image/webp'
                }.get(ext, 'application/octet-stream')
                with open(fpath, 'rb') as f:
                    raw = f.read()
                self.send_response(200)
                self.send_header('Content-Type', ctype)
                self.send_header('Content-Length', str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
            else:
                self.send_error(404)

        def do_POST(self):
            if self.path == '/__done':
                ln = int(self.headers['Content-Length'])
                payload_out.update(json.loads(self.rfile.read(ln).decode('utf-8')))
                self.send_response(200)
                self.end_headers()
                done_ev.set()

        def log_message(self, *args):
            pass

    httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), Handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    proc = subprocess.Popen(
        [browser, '--headless=new', '--disable-gpu-sandbox', f'http://127.0.0.1:{port}/__worker__.html'],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    ok = done_ev.wait(timeout=45)
    proc.terminate()
    httpd.shutdown()
    if not ok:
        raise RuntimeError('Timeout durante la conversione/cifratura delle schede.')
    if not payload_out.get('ok'):
        raise RuntimeError(payload_out.get('error', 'Errore sconosciuto'))
    return payload_out['results']


def load_manifest():
    if os.path.exists(MANIFEST_PATH):
        with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
            return json.load(f)
    return {'avatar': None, 'cards': []}


def save_manifest(manifest):
    os.makedirs(CARDS_DIR, exist_ok=True)
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2, ensure_ascii=False)


def main():
    parser = argparse.ArgumentParser(description='Prepara e cifra schede PDF/PNG per WatchBirding.')
    parser.add_argument('--code', required=True, help='Codice personale usato per cifrare/sbloccare le immagini.')
    parser.add_argument('--input', help='File PDF/PNG/JPG singolo da convertire e aggiungere.')
    parser.add_argument('--id', help='Identificativo univoco della scheda (es. tessera_ebn, birder_avatar).')
    parser.add_argument('--title', help='Titolo mostrato sopra la tessera (es. Tessera EBN Italia).')
    parser.add_argument('--subtitle', default='', help='Sottotitolo opzionale della tessera.')
    parser.add_argument('--mode', choices=['card', 'avatar'], default='card', help='Tipo di ritaglio/formato.')
    parser.add_argument('--radius', type=int, default=36, help='Raggio smussatura angoli in px per tessere (default: 36).')
    parser.add_argument('--save-preview', action='store_true', help='Salva anche una copia PNG in chiaro in assets_private/.')
    args = parser.parse_args()

    os.makedirs(CARDS_DIR, exist_ok=True)
    manifest = load_manifest()
    items = []

    if args.input:
        abs_in = os.path.abspath(args.input)
        if not os.path.exists(abs_in):
            sys.exit(f'File non trovato: {abs_in}')
        cid = args.id or os.path.splitext(os.path.basename(abs_in))[0].lower().replace(' ', '_')
        items.append({
            'id': cid,
            'absPath': abs_in,
            'srcUrl': '/__src/0',
            'isPdf': abs_in.lower().endswith('.pdf'),
            'mode': args.mode,
            'radius': args.radius,
            'title': args.title or cid.replace('_', ' ').title(),
            'subtitle': args.subtitle,
            'savePreviewPng': args.save_preview
        })
    else:
        defaults = [
            ('birder_avatar', 'assets_private/birder_avatar.png', 'avatar', 'Ritratto Birder', ''),
            ('tessera_ebn', 'assets_private/tessera_ebn.pdf', 'card', 'Tessera EBN Italia', 'Socio Ordinario')
        ]
        for cid, rel, mode, title, sub in defaults:
            abs_p = os.path.join(ROOT_DIR, rel)
            if os.path.exists(abs_p):
                idx = len(items)
                items.append({
                    'id': cid,
                    'absPath': abs_p,
                    'srcUrl': f'/__src/{idx}',
                    'isPdf': abs_p.lower().endswith('.pdf'),
                    'mode': mode,
                    'radius': args.radius,
                    'title': title,
                    'subtitle': sub,
                    'savePreviewPng': args.save_preview
                })

    if not items:
        sys.exit('Nessun file sorgente trovato in assets_private/ e nessun --input specificato.')

    results = process_items_with_browser(items, args.code)
    meta_by_id = {it['id']: it for it in items}

    for res in results:
        cid = res['id']
        meta = meta_by_id[cid]
        out_wbcard = os.path.join(CARDS_DIR, f'{cid}.wbcard')
        with open(out_wbcard, 'w', encoding='utf-8') as f:
            json.dump(res['wbcard'], f, separators=(',', ':'))

        if res.get('pngB64'):
            os.makedirs(PRIVATE_DIR, exist_ok=True)
            with open(os.path.join(PRIVATE_DIR, f'{cid}_normalized.png'), 'wb') as pf:
                pf.write(base64.b64decode(res['pngB64']))

        rel_file = f'./cards/{cid}.wbcard'
        if meta['mode'] == 'avatar' or cid == 'birder_avatar':
            manifest['avatar'] = {
                'id': cid,
                'file': rel_file,
                'width': res['width'],
                'height': res['height']
            }
        else:
            existing = [c for c in manifest.get('cards', []) if c.get('id') != cid]
            existing.append({
                'id': cid,
                'title': meta['title'],
                'subtitle': meta['subtitle'],
                'file': rel_file,
                'width': res['width'],
                'height': res['height']
            })
            manifest['cards'] = existing

        print(f"OK: {out_wbcard} ({res['width']}x{res['height']})")

    save_manifest(manifest)
    print(f'Manifest aggiornato: {MANIFEST_PATH}')


if __name__ == '__main__':
    main()
