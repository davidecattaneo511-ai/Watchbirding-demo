'use strict';

/* === SEZIONE SCHEDE (SCHEDA BIRDER + TESSERA EBN + NUOVE SCHEDE IN CACHE LOCALE) === */
(function initWatchBirdingSchede() {
  const CACHE_NAME = 'wb-private-cards-v1';
  const CARDS_MANIFEST_URL = './cards/cards.json';
  const CUSTOM_CARDS_CACHE_URL = '/__wb_custom_cards.json';
  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const section = document.getElementById('wbViewSchede');
  const codeInput = document.getElementById('wbSchedeCodeInput');
  const unlockBtn = document.getElementById('wbSchedeUnlockBtn');
  const lockBtn = document.getElementById('wbSchedeLockBtn');
  const authStatusEl = document.getElementById('wbSchedeAuthStatus');
  const csvBtn = document.getElementById('wbSchedeCsvBtn');

  const bcDexEl = document.getElementById('wbBcDex');
  const bcBigYearEl = document.getElementById('wbBcBigYear');
  const bcBigYearLabelEl = document.getElementById('wbBcBigYearLabel');
  const bcMedalsEl = document.getElementById('wbBcMedals');
  const bcPlayTimeEl = document.getElementById('wbBcPlayTime');
  const bcStartDateEl = document.getElementById('wbBcStartDate');
  const avatarSlotEl = document.getElementById('wbBcAvatarSlot');
  const cardsRackEl = document.getElementById('wbCardsRack');

  const newCardTitleEl = document.getElementById('wbNewCardTitle');
  const newCardSubEl = document.getElementById('wbNewCardSub');
  const newCardFileEl = document.getElementById('wbNewCardFile');
  const newCardAddBtn = document.getElementById('wbNewCardAddBtn');
  const newCardStatusEl = document.getElementById('wbNewCardStatus');

  if (!section || !avatarSlotEl || !cardsRackEl) return;

  let manifestData = null;
  let customCardsMeta = [];
  let unlockedAssets = new Map(); // id -> objectURL / dataURL
  let unlockedAnimMeta = new Map(); // id -> { cols, rows, frames, fps, fw, fh }
  let avatarAnimRaf = 0;
  let avatarAnimState = null;
  let isUnlocked = false;
  let pdfJsPromise = null;

  const MONTHS_IT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

  function formatItalianShortDate(isoStr) {
    const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '—';
    const mon = MONTHS_IT[Math.max(0, Math.min(11, Number(m[2]) - 1))];
    return `${Number(m[3])} ${mon} ${m[1]}`;
  }

  function renderBirderStats() {
    const stats = typeof getBirderStatsFromStorage === 'function'
      ? getBirderStatsFromStorage()
      : { birddexCount: 0, bigYearYear: new Date().getFullYear(), bigYearCount: 0, firstDate: '', playDays: null };

    if (bcDexEl) bcDexEl.textContent = String(stats.birddexCount);
    if (bcBigYearLabelEl) bcBigYearLabelEl.textContent = `BIG YEAR (${stats.bigYearYear})`;
    if (bcBigYearEl) {
      bcBigYearEl.textContent = stats.fromFallbackBox && stats.bigYearCount === 0
        ? '0 (Ricarica CSV)'
        : String(stats.bigYearCount);
    }
    if (bcMedalsEl) {
      const med = window.wbMedaglie && typeof window.wbMedaglie.getSummary === 'function'
        ? window.wbMedaglie.getSummary()
        : { unlocked: 0, total: 8 };
      bcMedalsEl.textContent = `${med.unlocked} / ${med.total}`;
    }
    if (bcPlayTimeEl) {
      bcPlayTimeEl.textContent = stats.playDays !== null ? `${stats.playDays} giorni` : '—';
    }
    if (bcStartDateEl) {
      bcStartDateEl.textContent = stats.firstDate ? formatItalianShortDate(stats.firstDate) : '—';
    }
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  async function decryptWbCardBlob(encJson, passcode) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('WebCrypto non supportato in questo browser.');
    }
    const enc = new TextEncoder();
    const salt = b64ToBytes(encJson.salt);
    const iv = b64ToBytes(encJson.iv);
    const ct = b64ToBytes(encJson.ct);
    const iter = Number(encJson.iter || 150000);

    const keyMat = await crypto.subtle.importKey('raw', enc.encode(passcode), 'PBKDF2', false, ['deriveKey']);
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' },
      keyMat,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
    return new Blob([plainBuf], { type: encJson.mime || 'image/png' });
  }

  async function blobToSafeMediaUrl(blob, mime) {
    const cleanMime = String(mime || blob.type || '').toLowerCase();
    // Su iOS Safari le GIF da blob: URL o Cache API possono bloccarsi sul 1° frame: Data URL base64 anima sempre
    if (cleanMime.includes('gif')) {
      const typedBlob = blob.type === 'image/gif' ? blob : new Blob([blob], { type: 'image/gif' });
      return new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => reject(new Error('Errore lettura GIF'));
        fr.readAsDataURL(typedBlob);
      });
    }
    return URL.createObjectURL(blob);
  }

  function revokeAssetUrl(u) {
    if (typeof u === 'string' && u.startsWith('blob:')) {
      URL.revokeObjectURL(u);
    }
  }

  async function loadManifest() {
    if (manifestData) return manifestData;
    const res = await fetch(`${CARDS_MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Manifest non trovato (${res.status})`);
    manifestData = await res.json();
    return manifestData;
  }

  function escapeCardHtml(s) {
    return String(s || '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function stopAvatarAnimation() {
    if (avatarAnimRaf) {
      cancelAnimationFrame(avatarAnimRaf);
      avatarAnimRaf = 0;
    }
  }

  function drawAvatarFrame(idx) {
    if (!avatarAnimState) return;
    const { canvas, spriteImg, anim } = avatarAnimState;
    if (!canvas || !spriteImg || !spriteImg.complete || !spriteImg.naturalWidth) return;
    const cols = Math.max(1, Number(anim.cols) || 1);
    const fw = Number(anim.fw) || Math.floor(spriteImg.naturalWidth / cols);
    const fh = Number(anim.fh) || spriteImg.naturalHeight;
    if (canvas.width !== fw) canvas.width = fw;
    if (canvas.height !== fh) canvas.height = fh;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    ctx.clearRect(0, 0, fw, fh);
    ctx.drawImage(spriteImg, col * fw, row * fh, fw, fh, 0, 0, fw, fh);
  }

  function startAvatarAnimation() {
    stopAvatarAnimation();
    if (!section.classList.contains('active') || !avatarAnimState) return;
    const { spriteImg, anim } = avatarAnimState;
    if (!spriteImg || !spriteImg.complete || !spriteImg.naturalWidth) return;
    const totalFrames = Math.max(1, Number(anim.frames) || 1);
    if (totalFrames <= 1) {
      drawAvatarFrame(0);
      return;
    }
    const frameIntervalMs = 1000 / Math.max(1, Number(anim.fps) || 10);
    avatarAnimState.lastTick = performance.now();

    const step = (now) => {
      if (!section.classList.contains('active') || !avatarAnimState) {
        avatarAnimRaf = 0;
        return;
      }
      if (now - avatarAnimState.lastTick >= frameIntervalMs) {
        avatarAnimState.lastTick = now - ((now - avatarAnimState.lastTick) % frameIntervalMs);
        avatarAnimState.frameIdx = (avatarAnimState.frameIdx + 1) % totalFrames;
        drawAvatarFrame(avatarAnimState.frameIdx);
      }
      avatarAnimRaf = requestAnimationFrame(step);
    };
    avatarAnimRaf = requestAnimationFrame(step);
  }

  function mountAvatarMedia(url, anim) {
    stopAvatarAnimation();
    avatarAnimState = null;
    if (anim && Number(anim.frames) > 1 && Number(anim.fw) > 0 && Number(anim.fh) > 0) {
      avatarSlotEl.innerHTML = `<canvas class="wb-bc-avatar-canvas" width="${Number(anim.fw)}" height="${Number(anim.fh)}" role="img" aria-label="Davide Cattaneo"></canvas>`;
      const canvas = avatarSlotEl.querySelector('canvas.wb-bc-avatar-canvas');
      const spriteImg = new Image();
      spriteImg.decoding = 'async';
      avatarAnimState = { url, anim, canvas, spriteImg, frameIdx: 0, lastTick: 0 };
      spriteImg.onload = () => {
        if (!avatarAnimState || avatarAnimState.url !== url) return;
        drawAvatarFrame(0);
        startAvatarAnimation();
      };
      spriteImg.src = url;
    } else {
      avatarSlotEl.innerHTML = `<img src="${url}" alt="Davide Cattaneo" />`;
    }
  }

  function renderAvatarAndCards() {
    if (isUnlocked && unlockedAssets.has('birder_avatar')) {
      const avatarUrl = unlockedAssets.get('birder_avatar');
      const anim = unlockedAnimMeta.get('birder_avatar') || (manifestData && manifestData.avatar && manifestData.avatar.anim) || null;
      if (!avatarAnimState || avatarAnimState.url !== avatarUrl || !avatarSlotEl.querySelector('canvas, img')) {
        mountAvatarMedia(avatarUrl, anim);
      } else if (avatarAnimState) {
        startAvatarAnimation();
      }
    } else {
      stopAvatarAnimation();
      avatarAnimState = null;
      avatarSlotEl.innerHTML = `
        <div class="wb-bc-avatar-locked" title="Inserisci il codice personale per sbloccare la foto">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <span>Codice richiesto</span>
        </div>
      `;
    }

    const baseCards = (manifestData && Array.isArray(manifestData.cards) && manifestData.cards.length)
      ? manifestData.cards
      : [{ id: 'tessera_ebn', title: 'Tessera EBN Italia', subtitle: 'Socio Ordinario' }];

    const allCards = [
      ...baseCards.map(c => ({ ...c, isCustom: false })),
      ...customCardsMeta.map(c => ({ ...c, isCustom: true }))
    ];

    cardsRackEl.innerHTML = allCards.map(c => {
      const url = unlockedAssets.get(c.id) || '';
      const body = url
        ? `<img class="wb-ext-card-img" src="${url}" alt="${escapeCardHtml(c.title)}" />`
        : `
          <div class="wb-ext-card-locked">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <div style="font-size:12px;font-weight:700;">${escapeCardHtml(c.title)}</div>
            <div style="font-size:10.5px;opacity:.72;">Immagine cifrata: inserisci il codice per caricarla nella cache locale</div>
          </div>
        `;
      const rightMeta = c.isCustom
        ? `<span style="display:inline-flex;align-items:center;gap:6px;"><span>${escapeCardHtml(c.subtitle || '')}</span><button type="button" class="wb-card-del-btn" data-del-custom-card="${escapeCardHtml(c.id)}" title="Rimuovi scheda">✕</button></span>`
        : `<span>${escapeCardHtml(c.subtitle || '')}</span>`;

      return `
        <div class="wb-card-slot-wrap">
          <div class="wb-card-slot-label">
            <span>${escapeCardHtml(c.title)}</span>
            ${rightMeta}
          </div>
          <div class="wb-id-card-frame">${body}</div>
        </div>
      `;
    }).join('');

    cardsRackEl.querySelectorAll('[data-del-custom-card]').forEach(btn => {
      btn.onclick = () => removeCustomCard(btn.getAttribute('data-del-custom-card'));
    });

    if (lockBtn) lockBtn.classList.toggle('hidden', !isUnlocked && customCardsMeta.length === 0);
    if (unlockBtn) unlockBtn.classList.toggle('hidden', isUnlocked);
    if (codeInput) codeInput.classList.toggle('hidden', isUnlocked);
  }

  async function saveCustomCardsMeta(cache) {
    if (!cache) return;
    await cache.put(
      CUSTOM_CARDS_CACHE_URL,
      new Response(JSON.stringify(customCardsMeta), { headers: { 'Content-Type': 'application/json' } })
    );
  }

  async function removeCustomCard(cardId) {
    if (!cardId) return;
    customCardsMeta = customCardsMeta.filter(c => c.id !== cardId);
    const oldUrl = unlockedAssets.get(cardId);
    if (oldUrl) {
      revokeAssetUrl(oldUrl);
      unlockedAssets.delete(cardId);
    }
    if ('caches' in window) {
      try {
        const cache = await caches.open(CACHE_NAME);
        await cache.delete(`/__wb_unlocked/${cardId}`);
        await saveCustomCardsMeta(cache);
      } catch (_) {}
    }
    renderAvatarAndCards();
  }

  async function tryRestoreFromCache() {
    if (!('caches' in window)) return false;
    try {
      const exists = await caches.has(CACHE_NAME);
      if (!exists) return false;
      const manifest = await loadManifest().catch(() => ({ avatar: null, cards: [] }));
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      if (!keys.length) return false;

      const customMetaRes = await cache.match(CUSTOM_CARDS_CACHE_URL);
      if (customMetaRes) {
        const parsed = await customMetaRes.json().catch(() => []);
        if (Array.isArray(parsed)) customCardsMeta = parsed;
      }

      const targets = [];
      if (manifest.avatar) targets.push({ id: manifest.avatar.id, expectedMime: manifest.avatar.mime || '', expectedAnim: manifest.avatar.anim || null, isBase: true });
      (manifest.cards || []).forEach(c => targets.push({ id: c.id, expectedMime: c.mime || '', expectedAnim: c.anim || null, isBase: true }));
      customCardsMeta.forEach(c => targets.push({ id: c.id, expectedMime: '', expectedAnim: null, isBase: false }));

      let restoredBase = 0;
      for (const item of targets) {
        const match = (await cache.match(`/__wb_unlocked/${item.id}`)) || (await cache.match(`/__wb_unlocked/${item.id}.png`));
        if (match) {
          const cachedMime = (match.headers.get('Content-Type') || '').toLowerCase();
          if (item.expectedMime && cachedMime && cachedMime !== item.expectedMime.toLowerCase()) {
            continue; // Forza ri-sblocco se in cache c'era una versione precedente (GIF/PNG)
          }
          let animMeta = item.expectedAnim || null;
          const animHdr = match.headers.get('X-WB-Anim');
          if (animHdr) {
            try { animMeta = JSON.parse(animHdr); } catch (_) {}
          }
          if (animMeta) unlockedAnimMeta.set(item.id, animMeta);
          const rawBuf = await match.arrayBuffer();
          const mime = cachedMime || item.expectedMime || 'image/png';
          const blob = new Blob([rawBuf], { type: mime });
          unlockedAssets.set(item.id, await blobToSafeMediaUrl(blob, mime));
          if (item.isBase) restoredBase++;
        }
      }
      if (restoredBase > 0 || customCardsMeta.length > 0) {
        isUnlocked = restoredBase > 0;
        if (authStatusEl && isUnlocked) authStatusEl.textContent = 'Immagini sbloccate dalla cache locale del dispositivo.';
        renderAvatarAndCards();
        return true;
      }
    } catch (_) {}
    return false;
  }

  async function unlockWithCode() {
    const code = (codeInput?.value || '').trim();
    if (!code) {
      if (authStatusEl) authStatusEl.textContent = 'Inserisci il tuo codice personale.';
      return;
    }
    if (authStatusEl) authStatusEl.textContent = 'Decifratura e salvataggio in cache locale...';

    try {
      manifestData = null; // Aggiorna sempre manifest e file .wbcard bypassando la cache HTTP
      const manifest = await loadManifest();
      const targets = [];
      if (manifest.avatar) targets.push(manifest.avatar);
      (manifest.cards || []).forEach(c => targets.push(c));

      const cache = ('caches' in window) ? await caches.open(CACHE_NAME) : null;
      const nextMap = new Map();
      const nextAnimMap = new Map();

      for (const item of targets) {
        const res = await fetch(`${item.file}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`Impossibile leggere ${item.file}`);
        const encJson = await res.json();
        const plainBlob = await decryptWbCardBlob(encJson, code);
        const mime = encJson.mime || item.mime || 'image/png';
        const animMeta = encJson.anim || item.anim || null;
        if (animMeta) nextAnimMap.set(item.id, animMeta);
        if (cache) {
          const hdrs = { 'Content-Type': mime };
          if (animMeta) hdrs['X-WB-Anim'] = JSON.stringify(animMeta);
          await cache.put(
            `/__wb_unlocked/${item.id}`,
            new Response(plainBlob, { headers: hdrs })
          );
        }
        nextMap.set(item.id, await blobToSafeMediaUrl(plainBlob, mime));
      }

      // Preserva eventuali schede custom già caricate in questa sessione
      customCardsMeta.forEach(c => {
        if (unlockedAssets.has(c.id)) nextMap.set(c.id, unlockedAssets.get(c.id));
      });
      unlockedAssets.forEach((u, k) => {
        if (!customCardsMeta.some(c => c.id === k)) revokeAssetUrl(u);
      });

      unlockedAnimMeta = nextAnimMap;
      unlockedAssets = nextMap;
      isUnlocked = true;
      if (codeInput) codeInput.value = '';
      if (authStatusEl) authStatusEl.textContent = 'Schede sbloccate e salvate nella tua cache locale.';
      renderAvatarAndCards();
      if (typeof playDexSfx === 'function') { try { playDexSfx('select'); } catch (_) {} }
    } catch (err) {
      if (authStatusEl) authStatusEl.textContent = 'Codice errato o file non leggibile.';
    }
  }

  async function lockAndClearCache() {
    stopAvatarAnimation();
    avatarAnimState = null;
    unlockedAnimMeta.clear();
    unlockedAssets.forEach(u => revokeAssetUrl(u));
    unlockedAssets.clear();
    customCardsMeta = [];
    isUnlocked = false;
    if ('caches' in window) {
      try { await caches.delete(CACHE_NAME); } catch (_) {}
    }
    if (authStatusEl) authStatusEl.textContent = 'Cache locale svuotata: immagini nascoste.';
    renderAvatarAndCards();
    if (typeof playDexSfx === 'function') { try { playDexSfx('tick'); } catch (_) {} }
  }

  /* === CONVERSIONE IN-BROWSER PNG/JPG/PDF -> TESSERA 1016x640 CON ANGOLI SMUSSATI === */
  function ensurePdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfJsPromise) return pdfJsPromise;
    pdfJsPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('PDF.js non disponibile'));
        }
      };
      s.onerror = () => reject(new Error('Errore caricamento PDF.js'));
      document.head.appendChild(s);
    });
    return pdfJsPromise;
  }

  function drawRoundedCardCanvas(srcCanvas) {
    const W = 1016, H = 640, R = 36;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(R, 0);
    ctx.lineTo(W - R, 0);
    ctx.quadraticCurveTo(W, 0, W, R);
    ctx.lineTo(W, H - R);
    ctx.quadraticCurveTo(W, H, W - R, H);
    ctx.lineTo(R, H);
    ctx.quadraticCurveTo(0, H, 0, H - R);
    ctx.lineTo(0, R);
    ctx.quadraticCurveTo(0, 0, R, 0);
    ctx.closePath();
    ctx.clip();

    const scale = Math.max(W / srcCanvas.width, H / srcCanvas.height);
    const dw = srcCanvas.width * scale;
    const dh = srcCanvas.height * scale;
    ctx.drawImage(srcCanvas, (W - dw) / 2, (H - dh) / 2, dw, dh);
    return out;
  }

  async function convertUploadedFileToCardBlob(file) {
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    const srcCanvas = document.createElement('canvas');
    if (isPdf) {
      const pdfjs = await ensurePdfJs();
      const buf = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      const page = await pdf.getPage(1);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = Math.max(2, (1016 * 2) / baseVp.width);
      const vp = page.getViewport({ scale });
      srcCanvas.width = Math.round(vp.width);
      srcCanvas.height = Math.round(vp.height);
      await page.render({ canvasContext: srcCanvas.getContext('2d'), viewport: vp }).promise;
    } else {
      const objUrl = URL.createObjectURL(file);
      try {
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = () => rej(new Error('Immagine non valida'));
          img.src = objUrl;
        });
        srcCanvas.width = img.naturalWidth;
        srcCanvas.height = img.naturalHeight;
        srcCanvas.getContext('2d').drawImage(img, 0, 0);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    }
    const cardCanvas = drawRoundedCardCanvas(srcCanvas);
    return new Promise((resolve, reject) => {
      cardCanvas.toBlob(b => (b ? resolve(b) : reject(new Error('Errore conversione PNG'))), 'image/png');
    });
  }

  async function addCustomCardFromUI() {
    const file = newCardFileEl && newCardFileEl.files && newCardFileEl.files[0];
    if (!file) {
      if (newCardStatusEl) newCardStatusEl.textContent = 'Seleziona prima un file PNG, JPG o PDF.';
      return;
    }
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const title = (newCardTitleEl?.value || '').trim() || baseName || 'Nuova scheda';
    const subtitle = (newCardSubEl?.value || '').trim();
    const id = 'custom_' + Date.now();

    if (newCardStatusEl) newCardStatusEl.textContent = 'Conversione e formattazione tessera...';
    try {
      const blob = await convertUploadedFileToCardBlob(file);
      customCardsMeta.push({ id, title, subtitle });
      unlockedAssets.set(id, URL.createObjectURL(blob));
      if ('caches' in window) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(`/__wb_unlocked/${id}`, new Response(blob, { headers: { 'Content-Type': 'image/png' } }));
        await saveCustomCardsMeta(cache);
      }
      if (newCardTitleEl) newCardTitleEl.value = '';
      if (newCardSubEl) newCardSubEl.value = '';
      if (newCardFileEl) newCardFileEl.value = '';
      if (newCardStatusEl) newCardStatusEl.textContent = `Scheda "${title}" aggiunta in cache locale.`;
      renderAvatarAndCards();
      if (typeof playDexSfx === 'function') { try { playDexSfx('select'); } catch (_) {} }
    } catch (err) {
      if (newCardStatusEl) newCardStatusEl.textContent = `Errore: ${err.message || 'file non supportato'}`;
    }
  }

  if (unlockBtn) unlockBtn.onclick = unlockWithCode;
  if (lockBtn) lockBtn.onclick = lockAndClearCache;
  if (newCardAddBtn) newCardAddBtn.onclick = addCustomCardFromUI;
  if (codeInput) {
    codeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        unlockWithCode();
      }
    });
  }
  if (csvBtn) {
    csvBtn.onclick = () => {
      document.getElementById('openLifeModalBtn')?.click();
    };
  }

  let initialized = false;
  const obs = new MutationObserver(async () => {
    if (!section.classList.contains('active')) {
      stopAvatarAnimation();
      return;
    }
    renderBirderStats();
    if (!initialized) {
      initialized = true;
      const restored = await tryRestoreFromCache();
      if (!restored) {
        try { await loadManifest(); } catch (_) {}
        renderAvatarAndCards();
      }
    } else {
      startAvatarAnimation();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (section.classList.contains('active')) renderBirderStats();
  });

  renderBirderStats();
})();
