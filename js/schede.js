'use strict';

/* === SEZIONE SCHEDE (SCHEDA BIRDER + TESSERA EBN CIFRATE CON CACHE ON-DEMAND) === */
(function initWatchBirdingSchede() {
  const CACHE_NAME = 'wb-private-cards-v1';
  const CARDS_MANIFEST_URL = './cards/cards.json';

  const section = document.getElementById('wbViewSchede');
  const codeInput = document.getElementById('wbSchedeCodeInput');
  const unlockBtn = document.getElementById('wbSchedeUnlockBtn');
  const lockBtn = document.getElementById('wbSchedeLockBtn');
  const authStatusEl = document.getElementById('wbSchedeAuthStatus');
  const csvBtn = document.getElementById('wbSchedeCsvBtn');

  const bcDexEl = document.getElementById('wbBcDex');
  const bcBigYearEl = document.getElementById('wbBcBigYear');
  const bcBigYearLabelEl = document.getElementById('wbBcBigYearLabel');
  const bcPlayTimeEl = document.getElementById('wbBcPlayTime');
  const bcStartDateEl = document.getElementById('wbBcStartDate');
  const avatarSlotEl = document.getElementById('wbBcAvatarSlot');
  const cardsRackEl = document.getElementById('wbCardsRack');

  if (!section || !avatarSlotEl || !cardsRackEl) return;

  let manifestData = null;
  let unlockedAssets = new Map(); // id -> objectURL
  let isUnlocked = false;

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

  async function loadManifest() {
    if (manifestData) return manifestData;
    const res = await fetch(CARDS_MANIFEST_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Manifest non trovato (${res.status})`);
    manifestData = await res.json();
    return manifestData;
  }

  function renderAvatarAndCards() {
    if (isUnlocked && unlockedAssets.has('birder_avatar')) {
      avatarSlotEl.innerHTML = `<img src="${unlockedAssets.get('birder_avatar')}" alt="Davide Cattaneo" />`;
    } else {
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

    const cardsList = (manifestData && Array.isArray(manifestData.cards) && manifestData.cards.length)
      ? manifestData.cards
      : [{ id: 'tessera_ebn', title: 'Tessera EBN Italia', subtitle: 'Socio Ordinario' }];

    cardsRackEl.innerHTML = cardsList.map(c => {
      const url = isUnlocked ? unlockedAssets.get(c.id) : '';
      const body = url
        ? `<img class="wb-ext-card-img" src="${url}" alt="${c.title}" />`
        : `
          <div class="wb-ext-card-locked">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <div style="font-size:12px;font-weight:700;">${c.title}</div>
            <div style="font-size:10.5px;opacity:.72;">Immagine cifrata: inserisci il codice per caricarla nella cache locale</div>
          </div>
        `;
      return `
        <div class="wb-card-slot-wrap">
          <div class="wb-card-slot-label">
            <span>${c.title}</span>
            <span>${c.subtitle || ''}</span>
          </div>
          <div class="wb-id-card-frame">${body}</div>
        </div>
      `;
    }).join('');

    if (lockBtn) lockBtn.classList.toggle('hidden', !isUnlocked);
    if (unlockBtn) unlockBtn.classList.toggle('hidden', isUnlocked);
    if (codeInput) codeInput.classList.toggle('hidden', isUnlocked);
  }

  async function tryRestoreFromCache() {
    if (!('caches' in window)) return false;
    try {
      const exists = await caches.has(CACHE_NAME);
      if (!exists) return false;
      const manifest = await loadManifest();
      const cache = await caches.open(CACHE_NAME);
      const keys = await cache.keys();
      if (!keys.length) return false;

      const targets = [];
      if (manifest.avatar) targets.push(manifest.avatar);
      (manifest.cards || []).forEach(c => targets.push(c));

      let restored = 0;
      for (const item of targets) {
        const match = await cache.match(`/__wb_unlocked/${item.id}.png`);
        if (match) {
          const blob = await match.blob();
          unlockedAssets.set(item.id, URL.createObjectURL(blob));
          restored++;
        }
      }
      if (restored > 0) {
        isUnlocked = true;
        if (authStatusEl) authStatusEl.textContent = 'Immagini sbloccate dalla cache locale del dispositivo.';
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
      const manifest = await loadManifest();
      const targets = [];
      if (manifest.avatar) targets.push(manifest.avatar);
      (manifest.cards || []).forEach(c => targets.push(c));

      const cache = ('caches' in window) ? await caches.open(CACHE_NAME) : null;
      const nextMap = new Map();

      for (const item of targets) {
        const res = await fetch(item.file, { cache: 'no-cache' });
        if (!res.ok) throw new Error(`Impossibile leggere ${item.file}`);
        const encJson = await res.json();
        const plainBlob = await decryptWbCardBlob(encJson, code);
        if (cache) {
          await cache.put(
            `/__wb_unlocked/${item.id}.png`,
            new Response(plainBlob, { headers: { 'Content-Type': 'image/png' } })
          );
        }
        nextMap.set(item.id, URL.createObjectURL(plainBlob));
      }

      unlockedAssets.forEach(u => URL.revokeObjectURL(u));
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
    unlockedAssets.forEach(u => URL.revokeObjectURL(u));
    unlockedAssets.clear();
    isUnlocked = false;
    if ('caches' in window) {
      try { await caches.delete(CACHE_NAME); } catch (_) {}
    }
    if (authStatusEl) authStatusEl.textContent = 'Cache locale svuotata: immagini nascoste.';
    renderAvatarAndCards();
    if (typeof playDexSfx === 'function') { try { playDexSfx('tick'); } catch (_) {} }
  }

  if (unlockBtn) unlockBtn.onclick = unlockWithCode;
  if (lockBtn) lockBtn.onclick = lockAndClearCache;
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
    if (!section.classList.contains('active')) return;
    renderBirderStats();
    if (!initialized) {
      initialized = true;
      const restored = await tryRestoreFromCache();
      if (!restored) {
        try { await loadManifest(); } catch (_) {}
        renderAvatarAndCards();
      }
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (section.classList.contains('active')) renderBirderStats();
  });

  renderBirderStats();
})();
