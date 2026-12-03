#!/usr/bin/env python3
"""
WatchBirding — Convertitore & Cifratore Schede Private (PDF / PNG / JPG / GIF -> .wbcard)

Funzionalità:
1. Converte qualsiasi PDF o immagine (PNG/JPG/WebP/GIF) nel formato standard WatchBirding:
   - mode="card"   -> PNG 1016x640 (formato tessera ID-1 85.6x54mm, angoli smussati)
   - mode="avatar" -> Per GIF animate (con --remove-green o normale): genera una Sprite-Sheet WebP RGBA
                      trasparente con animazione su <canvas> (100% compatibile e fluida su Safari iOS)
2. Cifra il risultato in AES-256-GCM (PBKDF2-SHA256, 150.000 iterazioni) dentro cards/*.wbcard.
"""

import argparse
import base64
import http.server
import json
import math
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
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
    await page.render({ canvasContext: srcCanvas.getContext('2d'), viewport: vp }).promise;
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

async function encryptBytesAesGcm(plainU8, passcode, mime, anim) {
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
  const out = {
    v: 1,
    alg: 'PBKDF2-SHA256/AES-256-GCM',
    iter,
    mime: mime || 'image/png',
    salt: bytesToB64(salt),
    iv: bytesToB64(iv),
    ct: bytesToB64(new Uint8Array(ct))
  };
  if (anim) out.anim = anim;
  return out;
}

(async () => {
  try {
    const jobRes = await fetch('/__job');
    const job = await jobRes.json();
    const results = [];
    for (const item of job.items) {
      let outU8, outW = item.width || 0, outH = item.height || 0, outMime = item.mime || 'image/png';
      if (item.rawPassthrough) {
        const res = await fetch(item.srcUrl);
        outU8 = new Uint8Array(await res.arrayBuffer());
      } else {
        const canvas = await renderSourceToCanvas(item.srcUrl, item.isPdf, item.mode, item.radius);
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        outU8 = new Uint8Array(await blob.arrayBuffer());
        outW = canvas.width;
        outH = canvas.height;
        outMime = 'image/png';
      }
      const encObj = await encryptBytesAesGcm(outU8, job.code, outMime, item.anim || null);
      results.push({
        id: item.id,
        width: outW,
        height: outH,
        mime: outMime,
        anim: item.anim || null,
        rawB64: item.savePreviewPng ? bytesToB64(outU8) : null,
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


def detect_corner_green_hex(ffmpeg_bin, path):
    p = subprocess.run(
        [ffmpeg_bin, '-v', 'error', '-i', path, '-vframes', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
        capture_output=True
    )
    if len(p.stdout) >= 3:
        r, g, b = p.stdout[0], p.stdout[1], p.stdout[2]
        if g > r + 25 and g > b + 25:
            return f'0x{r:02x}{g:02x}{b:02x}'
    return '0x52d251'


def probe_video_stream(path):
    ffprobe_bin = shutil.which('ffprobe')
    if not ffprobe_bin:
        return 360, 640, 10.0, 30
    p = subprocess.run(
        [ffprobe_bin, '-v', 'error', '-count_frames', '-select_streams', 'v:0',
         '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames',
         '-of', 'json', path],
        capture_output=True, text=True
    )
    st = json.loads(p.stdout)['streams'][0]
    w = int(st.get('width', 360))
    h = int(st.get('height', 640))
    frames = int(st.get('nb_read_frames', 30))
    fps_raw = str(st.get('r_frame_rate', '10/1'))
    num, _, den = fps_raw.partition('/')
    fps = float(num) / float(den or 1) if float(den or 1) > 0 else 10.0
    return w, h, round(fps, 2), frames


def convert_gif_to_sprite_sheet(abs_in, tmp_dir, do_green):
    ffmpeg_bin = shutil.which('ffmpeg')
    if not ffmpeg_bin:
        raise RuntimeError('ffmpeg non trovato nel PATH: necessario per processare la GIF animata.')

    src_w, src_h, fps, frames = probe_video_stream(abs_in)
    fw = 240
    fh = int(round(src_h * (fw / max(1, src_w))))
    cols = min(6, max(1, frames))
    rows = int(math.ceil(frames / cols))

    filters = []
    if do_green:
        key_hex = detect_corner_green_hex(ffmpeg_bin, abs_in)
        filters.append(f'colorkey={key_hex}:0.12:0.02')
    filters.append(f'scale={fw}:{fh}')
    filters.append(f'tile={cols}x{rows}')

    out_path = os.path.join(tmp_dir, 'avatar_spritesheet.webp')
    subprocess.run(
        [ffmpeg_bin, '-y', '-v', 'error', '-i', abs_in,
         '-vf', ','.join(filters), '-frames:v', '1',
         '-c:v', 'libwebp', '-quality', '84', out_path],
        check=True
    )
    anim = {
        'cols': cols,
        'rows': rows,
        'frames': frames,
        'fps': fps if fps > 0 else 10,
        'fw': fw,
        'fh': fh
    }
    return out_path, 'image/webp', fw * cols, fh * rows, anim


def remove_green_static(abs_in, tmp_dir):
    ffmpeg_bin = shutil.which('ffmpeg')
    if not ffmpeg_bin:
        raise RuntimeError('ffmpeg non trovato nel PATH.')
    key_hex = detect_corner_green_hex(ffmpeg_bin, abs_in)
    out_path = os.path.join(tmp_dir, 'clean_frame.png')
    subprocess.run([ffmpeg_bin, '-y', '-v', 'error', '-i', abs_in, '-vf', f'colorkey={key_hex}:0.12:0.02', out_path], check=True)
    return out_path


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
                    '.webp': 'image/webp',
                    '.gif': 'image/gif'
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
    parser = argparse.ArgumentParser(description='Prepara e cifra schede PDF/PNG/GIF per WatchBirding.')
    parser.add_argument('--code', required=True, help='Codice personale usato per cifrare/sbloccare le immagini.')
    parser.add_argument('--input', help='File PDF/PNG/JPG/GIF singolo da convertire e aggiungere.')
    parser.add_argument('--id', help='Identificativo univoco della scheda (es. tessera_ebn, birder_avatar).')
    parser.add_argument('--title', help='Titolo mostrato sopra la tessera (es. Tessera EBN Italia).')
    parser.add_argument('--subtitle', default='', help='Sottotitolo opzionale della tessera.')
    parser.add_argument('--mode', choices=['card', 'avatar'], default='card', help='Tipo di ritaglio/formato.')
    parser.add_argument('--radius', type=int, default=36, help='Raggio smussatura angoli in px per tessere (default: 36).')
    parser.add_argument('--remove-green', action='store_true', help='Rimuove automaticamente lo sfondo verde (supporta GIF -> sprite-sheet animata).')
    parser.add_argument('--save-preview', action='store_true', help='Salva anche una copia in chiaro in assets_private/.')
    args = parser.parse_args()

    os.makedirs(CARDS_DIR, exist_ok=True)
    manifest = load_manifest()
    items = []
    tmp_dir = tempfile.mkdtemp(prefix='wb_card_')

    try:
        def build_item(cid, abs_in, mode, title, subtitle, do_green):
            work_path = abs_in
            mime = 'image/png'
            passthrough = False
            w = h = 0
            anim = None
            if mode == 'avatar' and abs_in.lower().endswith('.gif'):
                work_path, mime, w, h, anim = convert_gif_to_sprite_sheet(abs_in, tmp_dir, do_green)
                passthrough = True
            elif do_green:
                work_path = remove_green_static(abs_in, tmp_dir)

            idx = len(items)
            return {
                'id': cid,
                'absPath': work_path,
                'srcUrl': f'/__src/{idx}',
                'isPdf': work_path.lower().endswith('.pdf'),
                'mode': mode,
                'radius': args.radius,
                'mime': mime,
                'rawPassthrough': passthrough,
                'width': w,
                'height': h,
                'anim': anim,
                'title': title,
                'subtitle': subtitle,
                'savePreviewPng': args.save_preview
            }

        if args.input:
            abs_in = os.path.abspath(args.input)
            if not os.path.exists(abs_in):
                sys.exit(f'File non trovato: {abs_in}')
            cid = args.id or os.path.splitext(os.path.basename(abs_in))[0].lower().replace(' ', '_')
            items.append(build_item(cid, abs_in, args.mode, args.title or cid.replace('_', ' ').title(), args.subtitle, args.remove_green))
        else:
            gif_files = sorted(f for f in os.listdir(PRIVATE_DIR) if f.lower().endswith('.gif') and '_normalized' not in f.lower()) if os.path.exists(PRIVATE_DIR) else []
            avatar_src = os.path.join(PRIVATE_DIR, gif_files[0]) if gif_files else os.path.join(PRIVATE_DIR, 'birder_avatar.png')
            if os.path.exists(avatar_src):
                items.append(build_item('birder_avatar', avatar_src, 'avatar', 'Ritratto Birder', '', args.remove_green or avatar_src.lower().endswith('.gif')))
            ebn_pdf = os.path.join(PRIVATE_DIR, 'tessera_ebn.pdf')
            if os.path.exists(ebn_pdf):
                items.append(build_item('tessera_ebn', ebn_pdf, 'card', 'Tessera EBN Italia', 'Socio Ordinario', False))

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

            if res.get('rawB64'):
                os.makedirs(PRIVATE_DIR, exist_ok=True)
                ext = '.webp' if res.get('mime') == 'image/webp' else ('.gif' if res.get('mime') == 'image/gif' else '.png')
                with open(os.path.join(PRIVATE_DIR, f'{cid}_normalized{ext}'), 'wb') as pf:
                    pf.write(base64.b64decode(res['rawB64']))

            rel_file = f'./cards/{cid}.wbcard'
            if meta['mode'] == 'avatar' or cid == 'birder_avatar':
                manifest['avatar'] = {
                    'id': cid,
                    'file': rel_file,
                    'mime': res.get('mime', 'image/png'),
                    'width': res['width'],
                    'height': res['height'],
                    'anim': res.get('anim')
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

            print(f"OK: {out_wbcard} ({res['width']}x{res['height']}, {res.get('mime')}, anim={bool(res.get('anim'))})")

        save_manifest(manifest)
        print(f'Manifest aggiornato: {MANIFEST_PATH}')
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == '__main__':
    main()
