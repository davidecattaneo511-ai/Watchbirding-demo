/**
 * WatchBirding — QR Sync (iPhone -> BirdDex) & Pacchetto Offline Locale
 */
(function () {
  const OFFLINE_CACHE = 'watchbirding-offline-v30';
  const SYNC_KEYS = [
    'wb_ebird_api_key',
    'wb_gemini_api_key',
    'wb_xenocanto_api_key',
    'wb_birdnet_go_url',
    'wb_theme',
    'wb_autoplay_cry',
    'wb_autoplay_voice',
    'wb_sfx_enabled',
    'wb_pro_audio_only',
    'wb_master_mode_v1',
    'wb_target_species_v1',
    'wb_squadra_v1'
  ];

  const MEDAL_GLB_FILES = [
    './3d_models/medaglia_corteccia.glb',
    './3d_models/medaglia_fronda.glb',
    './3d_models/medaglia_garzaia.glb',
    './3d_models/medaglia_lanca.glb',
    './3d_models/medaglia_luna.glb',
    './3d_models/medaglia_picchiata.glb',
    './3d_models/medaglia_tuffo.glb',
    './3d_models/medaglia_vetta.glb'
  ];

  let scanStream = null;
  let scanRaf = 0;

  function loadScriptOnce(src, globalCheck) {
    if (globalCheck()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Impossibile caricare ${src}`));
      document.head.appendChild(s);
    });
  }

  function encodeLifeBits(lifeJson) {
    if (!lifeJson || !Array.isArray(window.SPECIES) || !window.SPECIES.length) return null;
    try {
      const arr = JSON.parse(lifeJson);
      if (!Array.isArray(arr) || !arr.length) return null;
      const set = new Set(arr.map((s) => String(s).toLowerCase()));
      const bytes = new Uint8Array(Math.ceil(window.SPECIES.length / 8));
      const matched = new Set();
      window.SPECIES.forEach((sp, idx) => {
        const sci = String(sp?.sci || '').toLowerCase();
        if (sci && set.has(sci)) {
          bytes[idx >> 3] |= (1 << (idx & 7));
          matched.add(sci);
        }
      });
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const extra = arr.filter((s) => !matched.has(String(s).toLowerCase()));
      return { bits: btoa(bin), count: arr.length, extra };
    } catch (_) {
      return null;
    }
  }

  function decodeLifeBits(bits, extra) {
    if (!bits || !Array.isArray(window.SPECIES)) return null;
    try {
      const bin = atob(bits);
      const out = [];
      for (let idx = 0; idx < window.SPECIES.length; idx++) {
        const byteIdx = idx >> 3;
        if (byteIdx < bin.length && (bin.charCodeAt(byteIdx) & (1 << (idx & 7)))) {
          if (window.SPECIES[idx]?.sci) out.push(window.SPECIES[idx].sci);
        }
      }
      if (Array.isArray(extra)) {
        extra.forEach((s) => {
          if (typeof s === 'string' && s) out.push(s);
        });
      }
      return out;
    } catch (_) {
      return null;
    }
  }

  function buildSyncPayload() {
    const data = {};
    SYNC_KEYS.forEach((k) => {
      const val = localStorage.getItem(k);
      if (val !== null && val !== '') data[k] = val;
    });
    const life = localStorage.getItem('wb_lifelist_sci');
    const encoded = encodeLifeBits(life);
    const payload = { wbSync: 1, data };
    if (encoded) {
      payload.lifeBits = encoded.bits;
      payload.lifeCount = encoded.count;
      if (encoded.extra.length) {
        const withExtra = JSON.stringify({ ...payload, lifeExtra: encoded.extra });
        if (withExtra.length <= 2400) payload.lifeExtra = encoded.extra;
      }
    }
    return JSON.stringify(payload);
  }

  function applySyncPayload(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(String(rawText || '').trim());
    } catch (_) {
      throw new Error('Codice QR non valido (JSON non riconosciuto).');
    }
    if (!parsed || parsed.wbSync !== 1 || typeof parsed.data !== 'object') {
      throw new Error('Questo QR non appartiene a WatchBirding.');
    }
    let count = 0;
    Object.entries(parsed.data).forEach(([k, v]) => {
      if (!k.startsWith('wb_') || typeof v !== 'string') return;
      localStorage.setItem(k, v);
      count++;
    });

    if (parsed.lifeBits) {
      const lifeArr = decodeLifeBits(parsed.lifeBits, parsed.lifeExtra);
      if (lifeArr && lifeArr.length) {
        localStorage.setItem('wb_lifelist_sci', JSON.stringify(lifeArr));
        count++;
      }
    }

    const xcInp = document.getElementById('xcApiKeyInput');
    if (xcInp && parsed.data.wb_xenocanto_api_key) xcInp.value = parsed.data.wb_xenocanto_api_key;
    const ebInp = document.getElementById('ebirdApiKeyInput');
    if (ebInp && parsed.data.wb_ebird_api_key) ebInp.value = parsed.data.wb_ebird_api_key;
    const bnInp = document.getElementById('birdnetUrlInput');
    if (bnInp && parsed.data.wb_birdnet_go_url) bnInp.value = parsed.data.wb_birdnet_go_url;

    return count;
  }

  function stopQrCamera() {
    if (scanRaf) {
      cancelAnimationFrame(scanRaf);
      scanRaf = 0;
    }
    if (scanStream) {
      scanStream.getTracks().forEach((t) => t.stop());
      scanStream = null;
    }
    const wrap = document.getElementById('wbQrScanWrap');
    if (wrap) wrap.classList.add('hidden');
  }

  async function showExportQr() {
    const statusEl = document.getElementById('wbQrStatus');
    const outWrap = document.getElementById('wbQrExportWrap');
    const qrBox = document.getElementById('wbQrCodeBox');
    stopQrCamera();
    if (!outWrap || !qrBox) return;

    try {
      await loadScriptOnce(
        'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
        () => typeof window.qrcode === 'function'
      );
      const payload = buildSyncPayload();
      const parsedInfo = JSON.parse(payload);
      const ecLevel = payload.length > 1000 ? 'L' : 'M';
      const qr = window.qrcode(0, ecLevel);
      qr.addData(payload);
      qr.make();
      qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      const svg = qrBox.querySelector('svg');
      if (svg) {
        svg.style.width = '220px';
        svg.style.height = '220px';
        svg.style.background = '#ffffff';
        svg.style.borderRadius = '12px';
        svg.style.padding = '8px';
      }
      outWrap.classList.remove('hidden');
      if (statusEl) {
        statusEl.classList.remove('hidden');
        const lifeNote = parsedInfo.lifeCount ? ` · Life List: ${parsedInfo.lifeCount} specie` : '';
        statusEl.textContent = `QR pronto (${payload.length} byte${lifeNote}). Inquadralo con il BirdDex!`;
      }
    } catch (err) {
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = err.message || 'Errore generazione QR.';
      }
    }
  }

  async function startQrScanner() {
    const statusEl = document.getElementById('wbQrStatus');
    const wrap = document.getElementById('wbQrScanWrap');
    const video = document.getElementById('wbQrVideo');
    const exportWrap = document.getElementById('wbQrExportWrap');
    if (exportWrap) exportWrap.classList.add('hidden');
    if (!wrap || !video) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = 'Fotocamera non disponibile: usa "Incolla Codice".';
      }
      return;
    }

    try {
      stopQrCamera();
      scanStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      video.srcObject = scanStream;
      await video.play();
      wrap.classList.remove('hidden');
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = 'Inquadra il QR generato dall\'iPhone...';
      }

      const hasNative = typeof window.BarcodeDetector === 'function';
      let detector = null;
      if (hasNative) {
        try {
          detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        } catch (_) {
          detector = null;
        }
      }
      if (!detector) {
        await loadScriptOnce(
          'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js',
          () => typeof window.jsQR === 'function'
        );
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      const tick = async () => {
        if (!scanStream) return;
        if (video.readyState >= 2 && video.videoWidth > 0) {
          try {
            let raw = '';
            if (detector) {
              const codes = await detector.detect(video);
              if (codes && codes.length && codes[0].rawValue) raw = codes[0].rawValue;
            } else if (typeof window.jsQR === 'function') {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const res = window.jsQR(imgData.data, canvas.width, canvas.height);
              if (res && res.data) raw = res.data;
            }
            if (raw) {
              const imported = applySyncPayload(raw);
              stopQrCamera();
              if (statusEl) {
                statusEl.classList.remove('hidden');
                statusEl.textContent = `Importate ${imported} chiavi/impostazioni! Ricarico tra 1s...`;
              }
              setTimeout(() => location.reload(), 1000);
              return;
            }
          } catch (_) {}
        }
        scanRaf = requestAnimationFrame(tick);
      };
      scanRaf = requestAnimationFrame(tick);
    } catch (err) {
      stopQrCamera();
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = `Errore fotocamera: ${err.message || err}`;
      }
    }
  }

  async function downloadOfflinePack() {
    const btn = document.getElementById('wbOfflinePackBtn');
    const statusEl = document.getElementById('wbOfflineStatus');
    const includeGlb = Boolean(document.getElementById('wbOfflineGlbCheck')?.checked);
    if (!('caches' in window)) {
      if (statusEl) statusEl.textContent = 'Cache Storage non supportato in questo browser.';
      return;
    }

    if (btn) btn.disabled = true;
    const setStatus = (msg) => {
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = msg;
      }
    };

    try {
      setStatus('Raccolta lista file locali...');
      const urls = new Set([
        './',
        './index.html',
        './manifest.json',
        './birdex.csv',
        './cards.json',
        './audio_birdex/index.json',
        './audio_xc/index.json'
      ]);

      try {
        const resB = await fetch('./audio_birdex/index.json', { cache: 'no-cache' });
        if (resB.ok) {
          const idxB = await resB.json();
          Object.values(idxB).forEach((f) => {
            if (typeof f === 'string') urls.add(`./audio_birdex/${f.replace(/^\.?\//, '')}`);
          });
        }
      } catch (_) {}

      try {
        const resX = await fetch('./audio_xc/index.json', { cache: 'no-cache' });
        if (resX.ok) {
          const idxX = await resX.json();
          Object.values(idxX).forEach((entry) => {
            const f = typeof entry === 'string' ? entry : entry?.file;
            if (typeof f === 'string') urls.add(`./audio_xc/${f.replace(/^\.?\//, '')}`);
          });
        }
      } catch (_) {}

      if (includeGlb) {
        MEDAL_GLB_FILES.forEach((m) => urls.add(m));
      }

      const list = Array.from(urls);
      const cache = await caches.open(OFFLINE_CACHE);
      let done = 0;
      let okCount = 0;
      const batchSize = 6;

      for (let i = 0; i < list.length; i += batchSize) {
        const chunk = list.slice(i, i + batchSize);
        await Promise.all(
          chunk.map(async (u) => {
            try {
              const existing = await cache.match(u);
              if (existing) {
                okCount++;
              } else {
                const resp = await fetch(u);
                if (resp && resp.ok) {
                  await cache.put(u, resp);
                  okCount++;
                }
              }
            } catch (_) {}
            done++;
            setStatus(`Scaricamento offline: ${done} / ${list.length} (${okCount} salvati)...`);
          })
        );
      }
      setStatus(`Pacchetto offline pronto: ${okCount} / ${list.length} file salvati in locale!`);
    } catch (err) {
      setStatus(`Errore download offline: ${err.message || err}`);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function bindQrSyncUI() {
    document.getElementById('wbQrExportBtn')?.addEventListener('click', showExportQr);
    document.getElementById('wbQrScanBtn')?.addEventListener('click', startQrScanner);
    document.getElementById('wbQrStopScanBtn')?.addEventListener('click', stopQrCamera);
    document.getElementById('wbQrCopyBtn')?.addEventListener('click', async () => {
      const statusEl = document.getElementById('wbQrStatus');
      const payload = buildSyncPayload();
      try {
        await navigator.clipboard.writeText(payload);
        if (statusEl) {
          statusEl.classList.remove('hidden');
          statusEl.textContent = 'Codice copiato negli appunti!';
        }
      } catch (_) {
        prompt('Copia questo codice:', payload);
      }
    });
    document.getElementById('wbQrPasteBtn')?.addEventListener('click', () => {
      const statusEl = document.getElementById('wbQrStatus');
      const raw = prompt('Incolla qui il codice esportato dall\'iPhone:');
      if (!raw) return;
      try {
        const n = applySyncPayload(raw);
        if (statusEl) {
          statusEl.classList.remove('hidden');
          statusEl.textContent = `Importate ${n} chiavi/impostazioni! Ricarico tra 1s...`;
        }
        setTimeout(() => location.reload(), 1000);
      } catch (err) {
        if (statusEl) {
          statusEl.classList.remove('hidden');
          statusEl.textContent = err.message;
        }
      }
    });
    document.getElementById('wbOfflinePackBtn')?.addEventListener('click', downloadOfflinePack);
    document.getElementById('closeLifeModalBtn')?.addEventListener('click', stopQrCamera);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindQrSyncUI);
  } else {
    bindQrSyncUI();
  }
})();
