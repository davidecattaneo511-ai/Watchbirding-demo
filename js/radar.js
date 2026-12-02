'use strict';

/* === SEZIONE RADAR (ERBA ALTA + CALCOLO IBRIDO + ANIMAZIONI SCALATE) === */
(function initWatchBirdingRadar() {
  const radarSection = document.getElementById('wbViewRadar');
  const statusEl = document.getElementById('wbRadarStatus');
  const missingBtn = document.getElementById('wbRadarMissingBtn');
  const refreshBtn = document.getElementById('wbRadarRefreshBtn');

  const topGrid = document.getElementById('wbRadarTopGrid');
  const probGrid = document.getElementById('wbRadarProbGrid');
  const improbGrid = document.getElementById('wbRadarImprobGrid');
  const topCount = document.getElementById('wbRadarTopCount');
  const probCount = document.getElementById('wbRadarProbCount');
  const improbCount = document.getElementById('wbRadarImprobCount');

  if (!radarSection) return;

  let onlyMissing = false;
  let lastScoredList = [];
  let hasScannedOnce = false;

  function makeRadarCard(entry, levelClass, isSmall, idx) {
    const { sp, prob } = entry;
    const el = document.createElement('div');
    el.className = `wb-radar-item ${isSmall ? 'is-small' : ''} ${levelClass}`;
    el.style.setProperty('--hop-delay', ((idx % 6) * 0.32).toFixed(2) + 's');

    const imgHtml = typeof buildStickerImgHTML === 'function'
      ? buildStickerImgHTML(sp, '', '')
      : `<span>${sp.it.slice(0, 2)}</span>`;

    el.innerHTML = `
      <span class="wb-radar-prob">${prob}%</span>
      <div class="wb-radar-sprite">${imgHtml}</div>
      <div class="wb-radar-name" title="${sp.it}">${sp.it}</div>
    `;
    el.onclick = () => {
      if (typeof window.openStickerSheet === 'function' && sp.code) window.openStickerSheet(sp.code, 'dex');
    };
    return el;
  }

  function renderRadarLists() {
    const seen = getSeenSet();
    const list = onlyMissing
      ? lastScoredList.filter(item => !seen.has(normSci(item.sp.sci)))
      : lastScoredList;

    const top5 = list.slice(0, 5);
    const rest = list.slice(5);
    const prob = rest.filter(x => x.prob >= 30).slice(0, 36);
    const improb = rest.filter(x => x.prob < 30).slice(0, 48);

    topGrid.innerHTML = '';
    probGrid.innerHTML = '';
    improbGrid.innerHTML = '';

    top5.forEach((entry, i) => topGrid.appendChild(makeRadarCard(entry, 'is-top', false, i)));
    prob.forEach((entry, i) => probGrid.appendChild(makeRadarCard(entry, 'is-prob', true, i)));
    improb.forEach((entry, i) => improbGrid.appendChild(makeRadarCard(entry, 'is-improb', true, i)));

    if (!top5.length) topGrid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;opacity:.6;text-align:center;padding:10px;">Nessuna specie nell\'erba alta con i filtri attuali.</div>';
    if (!prob.length) probGrid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;opacity:.6;">Nessuna specie in questa fascia.</div>';
    if (!improb.length) improbGrid.innerHTML = '<div style="grid-column:1/-1;font-size:12px;opacity:.6;">Nessuna specie in questa fascia.</div>';

    topCount.textContent = top5.length;
    probCount.textContent = prob.length;
    improbCount.textContent = improb.length;
  }

  async function scanRadar() {
    const pool = getPool();
    if (!pool.length) return;
    statusEl.textContent = 'Calcolo frequenze storiche (stile Merlin · 20×20 km)...';

    const getCoords = () => new Promise(resolve => {
      if (!('geolocation' in navigator)) return resolve({ lat: 45.673, lon: 9.082 });
      navigator.geolocation.getCurrentPosition(
        p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => resolve({ lat: 45.673, lon: 9.082 }),
        { enableHighAccuracy: false, timeout: 6000 }
      );
    });

    const { lat, lon } = await getCoords();
    const month = new Date().getMonth() + 1;
    const minLat = (lat - 0.10).toFixed(4);
    const maxLat = (lat + 0.10).toFixed(4);
    const minLon = (lon - 0.13).toFixed(4);
    const maxLon = (lon + 0.13).toFixed(4);

    const freqBySci = new Map();
    const liveSeenSet = new Set();
    let maxFreq = 0;

    try {
      const gbifUrl =
        `https://api.gbif.org/v1/occurrence/search?classKey=212` +
        `&decimalLatitude=${minLat},${maxLat}&decimalLongitude=${minLon},${maxLon}` +
        `&month=${month}&limit=0&facet=scientificName&facetLimit=250`;
      const res = await fetch(gbifUrl);
      if (res.ok) {
        const data = await res.json();
        const counts = data?.facets?.[0]?.counts || [];
        counts.forEach(c => {
          const k = normSci(c.name);
          if (!k) return;
          const tot = (freqBySci.get(k) || 0) + (Number(c.count) || 0);
          freqBySci.set(k, tot);
          if (tot > maxFreq) maxFreq = tot;
        });
      }
    } catch (_) {}

    const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
    if (ebirdKey && navigator.onLine) {
      try {
        const ebUrl = `https://api.ebird.org/v2/data/obs/geo/recent?lat=${lat}&lng=${lon}&dist=10&back=14&maxResults=150`;
        const res = await fetch(ebUrl, { headers: { 'X-eBirdApiToken': ebirdKey } });
        if (res.ok) {
          const obs = await res.json();
          obs.forEach(o => liveSeenSet.add(normSci(o.sciName)));
        }
      } catch (_) {}
    }

    const usedHistory = maxFreq > 0;
    const scored = pool.map(sp => {
      const k = normSci(sp.sci);
      let prob = 0;

      if (usedHistory) {
        const count = freqBySci.get(k) || 0;
        if (count > 0) {
          const ratio = count / maxFreq;
          prob = Math.round(10 + Math.pow(ratio, 0.48) * 84);
          if (liveSeenSet.has(k)) prob += 4;
        } else {
          prob = liveSeenSet.has(k) ? 16 : 3;
        }
      } else {
        const txt = String(sp.status || sp.fenologia || '').toLowerCase();
        prob = /stanziale|comune/.test(txt) ? 65 : (/migratore|svernante|nidificante/.test(txt) ? 30 : 6);
      }

      return { sp, prob: Math.max(2, Math.min(98, prob)) };
    });

    scored.sort((a, b) => b.prob - a.prob);
    lastScoredList = scored;
    hasScannedOnce = true;

    statusEl.textContent = usedHistory
      ? `Frequenze storiche (mese ${month} · 20×20 km · ${freqBySci.size} specie)`
      : `Stima offline dal catalogo locale`;

    renderRadarLists();
  }

  if (missingBtn) {
    missingBtn.onclick = () => {
      onlyMissing = !onlyMissing;
      missingBtn.classList.toggle('active', onlyMissing);
      renderRadarLists();
    };
  }
  if (refreshBtn) refreshBtn.onclick = scanRadar;

  const obs = new MutationObserver(() => {
    if (radarSection.classList.contains('active') && !hasScannedOnce) {
      scanRadar();
    }
  });
  obs.observe(radarSection, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (hasScannedOnce) renderRadarLists();
  });
})();
