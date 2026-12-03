'use strict';

/* === SEZIONE RADAR (AREALE 20KM + FOCUS 250M/500M CON TILE OSM + SATELLITE ESRI) === */
(function initWatchBirdingRadar() {
  const radarSection = document.getElementById('wbViewRadar');
  const statusEl = document.getElementById('wbRadarStatus');
  const missingBtn = document.getElementById('wbRadarMissingBtn');
  const refreshBtn = document.getElementById('wbRadarRefreshBtn');
  const scopeAreaBtn = document.getElementById('wbRadarScopeAreaBtn');
  const scopeFocusBtn = document.getElementById('wbRadarScopeFocusBtn');

  const focusCard = document.getElementById('wbRadarFocusCard');
  const satCanvas = document.getElementById('wbRadarSatCanvas');
  const radiusBadgeEl = document.getElementById('wbRadarRadiusBadge');
  const radiusBtn = document.getElementById('wbRadarRadiusBtn');
  const envTitleEl = document.getElementById('wbRadarEnvTitle');
  const envMetricsEl = document.getElementById('wbRadarEnvMetrics');
  const envNoteEl = document.getElementById('wbRadarEnvNote');

  const topGrid = document.getElementById('wbRadarTopGrid');
  const probGrid = document.getElementById('wbRadarProbGrid');
  const improbGrid = document.getElementById('wbRadarImprobGrid');
  const topCount = document.getElementById('wbRadarTopCount');
  const probCount = document.getElementById('wbRadarProbCount');
  const improbCount = document.getElementById('wbRadarImprobCount');

  if (!radarSection) return;

  const FOCUS_CACHE_KEY = 'wb_radar_focus_cache_v1';
  const FOCUS_CACHE_TTL_MS = 6 * 3600 * 1000;
  const ZOOM_FOCUS = 16;

  let onlyMissing = false;
  let radarMode = 'area'; // 'area' | 'focus'
  let focusRadiusM = 500; // 500 | 250
  let lastAreaData = null; // { lat, lon, month, freqBySci, maxFreq, liveSeenSet, usedHistory }
  let lastEnvData = null;
  let lastMicroInat = new Set();
  let lastScoredList = [];
  let hasScannedOnce = false;

  function fetchWithTimeout(url, options = {}, timeoutMs = 4000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    return fetch(url, ctrl ? { ...options, signal: ctrl.signal } : options)
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  function loadImageCors(url, timeoutMs = 3500) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(ok ? img : null);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = url;
    });
  }

  function latLonToTileFloat(lat, lon, zoom) {
    const n = Math.pow(2, zoom);
    const xFloat = ((lon + 180) / 360) * n;
    const latRad = (lat * Math.PI) / 180;
    const yFloat = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    return { xFloat, yFloat };
  }

  async function sampleTileGridCanvas(lat, lon, zoom, radiusMeters, buildUrl) {
    const { xFloat, yFloat } = latLonToTileFloat(lat, lon, zoom);
    const tx = Math.floor(xFloat);
    const ty = Math.floor(yFloat);
    const subX = (xFloat - tx) * 256;
    const subY = (yFloat - ty) * 256;

    const metersPerPixel = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
    const radiusPx = Math.max(24, Math.min(340, radiusMeters / Math.max(0.4, metersPerPixel)));

    const minTileX = Math.floor((subX - radiusPx) / 256);
    const maxTileX = Math.floor((subX + radiusPx) / 256);
    const minTileY = Math.floor((subY - radiusPx) / 256);
    const maxTileY = Math.floor((subY + radiusPx) / 256);

    const cols = maxTileX - minTileX + 1;
    const rows = maxTileY - minTileY + 1;
    const canvas = document.createElement('canvas');
    canvas.width = cols * 256;
    canvas.height = rows * 256;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    const jobs = [];
    for (let dy = 0; dy < rows; dy++) {
      for (let dx = 0; dx < cols; dx++) {
        const tileX = tx + minTileX + dx;
        const tileY = ty + minTileY + dy;
        jobs.push(
          loadImageCors(buildUrl(zoom, tileX, tileY), 3500).then((img) => ({ img, dx, dy }))
        );
      }
    }
    const loaded = await Promise.all(jobs);
    let okCount = 0;
    loaded.forEach(({ img, dx, dy }) => {
      if (img) {
        ctx.drawImage(img, dx * 256, dy * 256, 256, 256);
        okCount++;
      }
    });
    if (!okCount) return null;

    return {
      canvas,
      ctx,
      centerX: (0 - minTileX) * 256 + subX,
      centerY: (0 - minTileY) * 256 + subY,
      radiusPx
    };
  }

  function drawSatPreviewCircle(gridInfo, radiusMeters) {
    if (!satCanvas) return;
    const ctx = satCanvas.getContext('2d');
    if (!ctx) return;
    const size = satCanvas.width;
    ctx.clearRect(0, 0, size, size);
    if (!gridInfo) {
      ctx.fillStyle = 'rgba(128,128,128,0.18)';
      ctx.fillRect(0, 0, size, size);
      return;
    }
    const { canvas: src, centerX, centerY, radiusPx } = gridInfo;
    const cropHalf = Math.max(40, radiusPx * 1.15);
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      src,
      centerX - cropHalf,
      centerY - cropHalf,
      cropHalf * 2,
      cropHalf * 2,
      0,
      0,
      size,
      size
    );
    ctx.restore();

    if (radiusBadgeEl) radiusBadgeEl.textContent = `${radiusMeters} m`;
  }

  function analyzeOsmPixels(gridInfo) {
    if (!gridInfo) return null;
    const { ctx, canvas, centerX, centerY, radiusPx } = gridInfo;
    const x0 = Math.max(0, Math.floor(centerX - radiusPx));
    const y0 = Math.max(0, Math.floor(centerY - radiusPx));
    const x1 = Math.min(canvas.width - 1, Math.ceil(centerX + radiusPx));
    const y1 = Math.min(canvas.height - 1, Math.ceil(centerY + radiusPx));
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    if (w <= 4 || h <= 4) return null;

    let imgData;
    try {
      imgData = ctx.getImageData(x0, y0, w, h).data;
    } catch (_) {
      return null;
    }

    const rSq = radiusPx * radiusPx;
    let total = 0;
    let water = 0;
    let green = 0;
    let open = 0;
    let urban = 0;
    const step = 2;

    for (let py = 0; py < h; py += step) {
      const dy = (y0 + py) - centerY;
      for (let px = 0; px < w; px += step) {
        const dx = (x0 + px) - centerX;
        if (dx * dx + dy * dy > rSq) continue;
        const idx = (py * w + px) * 4;
        if (imgData[idx + 3] < 128) continue;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        total++;

        // Blu acqua OSM (#aad3df e varianti anti-alias fiumi/laghi/stagni)
        if (b >= 202 && b >= g + 4 && b >= r + 24 && r >= 135 && r <= 202) {
          water++;
        } else if (g >= 188 && g >= r + 10 && g >= b + 4) {
          // Boschi, parchi, giardini OSM (#add19e, #cdebb0, #c8facc, #dffce2)
          green++;
        } else if (r >= 205 && g >= 208 && b <= 216 && (r + g - 2 * b) >= 26) {
          // Prati, campi agricoli, brughiere OSM (#eef0d5, #d6d99f)
          open++;
        } else if (
          (r >= 180 && r <= 232 && Math.abs(r - g) <= 18 && r >= b + 4 && b >= 158) ||
          (Math.abs(r - 224) <= 10 && Math.abs(g - 223) <= 10 && Math.abs(b - 223) <= 10) ||
          (r >= 216 && g >= 214 && b >= 224 && b > r)
        ) {
          // Edifici OSM (#d9d0c9, #c2b5aa) e tessuto urbano/residenziale (#e0dfdf, #e8e8f3)
          urban++;
        }
      }
    }

    if (!total) return null;
    return {
      waterPct: Number(((water / total) * 100).toFixed(1)),
      osmGreenPct: Math.round((green / total) * 100),
      openPct: Math.round((open / total) * 100),
      urbanPct: Math.round((urban / total) * 100)
    };
  }

  function analyzeEsriSatGreen(gridInfo) {
    if (!gridInfo) return null;
    const { ctx, canvas, centerX, centerY, radiusPx } = gridInfo;
    const x0 = Math.max(0, Math.floor(centerX - radiusPx));
    const y0 = Math.max(0, Math.floor(centerY - radiusPx));
    const x1 = Math.min(canvas.width - 1, Math.ceil(centerX + radiusPx));
    const y1 = Math.min(canvas.height - 1, Math.ceil(centerY + radiusPx));
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    if (w <= 4 || h <= 4) return null;

    let imgData;
    try {
      imgData = ctx.getImageData(x0, y0, w, h).data;
    } catch (_) {
      return null;
    }

    const rSq = radiusPx * radiusPx;
    let total = 0;
    let greenVeg = 0;
    const step = 2;

    for (let py = 0; py < h; py += step) {
      const dy = (y0 + py) - centerY;
      for (let px = 0; px < w; px += step) {
        const dx = (x0 + px) - centerX;
        if (dx * dx + dy * dy > rSq) continue;
        const idx = (py * w + px) * 4;
        if (imgData[idx + 3] < 128) continue;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        total++;

        // Eccesso verde vegetazionale reale (cattura chiome alberi e prati anche nei cortili privati)
        if (g >= 46 && (g - r) >= 4 && (g - b) >= 5 && (2 * g - r - b) >= 14) {
          greenVeg++;
        }
      }
    }

    return total ? Math.round((greenVeg / total) * 100) : null;
  }

  function getCachedEnv(lat, lon, radiusM) {
    try {
      const raw = localStorage.getItem(FOCUS_CACHE_KEY);
      if (!raw) return null;
      const cache = JSON.parse(raw);
      const key = `${lat.toFixed(3)},${lon.toFixed(3)},${radiusM}`;
      const hit = cache && cache[key];
      if (hit && (Date.now() - Number(hit.ts || 0)) < FOCUS_CACHE_TTL_MS) {
        return hit.env || null;
      }
    } catch (_) {}
    return null;
  }

  function saveCachedEnv(lat, lon, radiusM, env) {
    try {
      const raw = localStorage.getItem(FOCUS_CACHE_KEY);
      const cache = raw ? JSON.parse(raw) : {};
      const key = `${lat.toFixed(3)},${lon.toFixed(3)},${radiusM}`;
      const keys = Object.keys(cache);
      if (keys.length > 16) delete cache[keys[0]];
      cache[key] = { ts: Date.now(), env };
      localStorage.setItem(FOCUS_CACHE_KEY, JSON.stringify(cache));
    } catch (_) {}
  }

  async function scanLocalEnvironment(lat, lon, radiusM, forceRefresh = false) {
    const satTask = sampleTileGridCanvas(
      lat,
      lon,
      ZOOM_FOCUS,
      radiusM,
      (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`
    );

    const cached = !forceRefresh ? getCachedEnv(lat, lon, radiusM) : null;
    const satGrid = await satTask;
    drawSatPreviewCircle(satGrid, radiusM);

    if (cached) {
      return cached;
    }

    const osmTask = sampleTileGridCanvas(
      lat,
      lon,
      ZOOM_FOCUS,
      radiusM,
      (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`
    );

    const placeTask = fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&zoom=16`,
      { headers: { Accept: 'application/json' } },
      3200
    )
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        const a = j?.address || {};
        return a.suburb || a.neighbourhood || a.village || a.town || a.city || j?.name || '';
      })
      .catch(() => '');

    const elevTask = fetchWithTimeout(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`,
      {},
      2600
    )
      .then(r => (r.ok ? r.json() : null))
      .then(j => (Array.isArray(j?.elevation) ? Number(j.elevation[0]) : null))
      .catch(() => null);

    const [osmGrid, placeName, elevM] = await Promise.all([osmTask, placeTask, elevTask]);
    const osmStats = analyzeOsmPixels(osmGrid);
    const satGreenPct = analyzeEsriSatGreen(satGrid);

    const waterPct = osmStats ? osmStats.waterPct : 0;
    const osmGreen = osmStats ? osmStats.osmGreenPct : 0;
    const openPct = osmStats ? osmStats.openPct : 0;
    const urbanPct = osmStats ? osmStats.urbanPct : 0;
    const greenPct = satGreenPct !== null
      ? Math.max(osmGreen, Math.round(satGreenPct * 0.78 + osmGreen * 0.22))
      : osmGreen;

    const env = {
      radiusM,
      placeName,
      elevM: Number.isFinite(elevM) ? Math.round(elevM) : null,
      waterPct,
      greenPct,
      satGreenPct,
      osmGreenPct: osmGreen,
      openPct,
      urbanPct,
      sourceOk: Boolean(osmStats || satGreenPct !== null)
    };

    if (env.sourceOk) saveCachedEnv(lat, lon, radiusM, env);
    return env;
  }

  async function fetchMicroLocalSightings(lat, lon, month, radiusM) {
    const out = new Set();
    const radiusKm = Math.max(0.5, radiusM / 1000).toFixed(2);
    try {
      const url = `https://api.inaturalist.org/v1/observations/species_counts?lat=${lat.toFixed(5)}&lng=${lon.toFixed(5)}&radius=${radiusKm}&month=${month}&iconic_taxa=Aves&per_page=35`;
      const res = await fetchWithTimeout(url, {}, 3000);
      if (res.ok) {
        const json = await res.json();
        (json?.results || []).forEach(row => {
          const name = normSci(row?.taxon?.name || '');
          if (name) out.add(name);
        });
      }
    } catch (_) {}
    return out;
  }

  /**
   * Classifica la nicchia ecologica della specie per il filtro micro-habitat (250m/500m).
   */
  function classifySpeciesMicroHabitat(sp) {
    const g = String(sp.group || '').toLowerCase();
    const h = String(sp.habitat || '').toLowerCase();
    const sci = String(sp.sci || '').toLowerCase();

    const isUrban = /centri abitati|città|paesi|tetti|edifici|campanili|cascine|giardini|parchi cittadini|urbano|torri/.test(h);
    const isAerial = /apodiformi/.test(g) || /hirundo rustica|delichon urbicum|apus |tachymarptis|falco tinnunculus|buteo buteo|accipiter nisus|milvus migrans/.test(sci);
    const isWood = /picchi|cince|silvidi|tordi e muscicapidi|rigogoli e averle/.test(g) || /boschi|foreste|parchi|siepi|alberi|alberato|frutteti|boscaglie|pinete/.test(h);
    const isOpen = /allodole|zigoli|galliformi|otidiformi|pterocliformi/.test(g) || /campi|prati|pascoli|brughiere|coltivi|steppe|campagne/.test(h);
    const isAlpineRock = !isUrban && /alta montagna|pareti rocciose|ghiaioni|cime|falesie|alta quota|rupi/.test(h);

    // Uccelli strettamente acquatici / palustri / costieri vs semi-acquatici tolleranti
    const strictWaterGroup = /anatidi|strolaghe|procellariformi|stercoraridi|fenicotteriformi|limicoli|pelecaniformi|gruidi e rallidi|otidiformi e rallidi/.test(g);
    const ardeidiWater = /ardeidi/.test(g) && !/bubulcus|ardeola ibis/.test(sci);
    const strictWaterHab = /acque dolci|paludi|canneti|stagni|laghi|litorali|mare aperto|spiagge|foci|fiumi|torrente|risaie|zone umide|lanche|coste rocciose/.test(h) && !isUrban && !isWood;
    const isStrictWater = strictWaterGroup || ardeidiWater || strictWaterHab || /alcedo atthis|cinclus cinclus/.test(sci);
    const isSemiWater = !isStrictWater && (/laridi/.test(g) || /acque|fium|lag|umid|cannet/.test(h));

    return { isStrictWater, isSemiWater, isUrban, isWood, isOpen, isAlpineRock, isAerial };
  }

  function computeFocusMultiplier(sp, env) {
    if (!env || !env.sourceOk) return 1;
    const prof = classifySpeciesMicroHabitat(sp);
    const hasWater = env.waterPct >= 0.8;
    const waterRich = env.waterPct >= 5.0;
    const isUrbanArea = env.urbanPct >= 20;
    const isOpenArea = env.openPct >= 14;
    const isLowland = env.elevM == null || env.elevM < 800;

    let mult = 1.0;

    if (prof.isStrictWater) {
      if (!hasWater) mult *= 0.10;
      else if (!waterRich) mult *= 0.60;
      else mult *= 1.18;
    } else if (prof.isSemiWater) {
      if (!hasWater) mult *= prof.isUrban ? 0.38 : 0.25;
      else if (waterRich) mult *= 1.12;
    }

    if (prof.isAlpineRock && isLowland) {
      mult *= 0.14;
    }

    if (prof.isWood) {
      if (env.greenPct < 7) mult *= 0.42;
      else if (env.greenPct < 18) mult *= 0.82;
      else mult *= 1.14;
    }

    if (prof.isOpen && !prof.isWood && !prof.isUrban) {
      if (!isOpenArea && isUrbanArea) mult *= 0.34;
      else if (isOpenArea) mult *= 1.12;
    }

    if (prof.isUrban && isUrbanArea) {
      mult *= 1.24;
    }

    // Specie aeree/sorvolo mantengono sempre una soglia minima sopra i tetti
    if (prof.isAerial && !prof.isStrictWater) {
      mult = Math.max(0.62, mult);
    }

    return mult;
  }

  function describeEnvironment(env) {
    if (!env || !env.sourceOk) return 'Dati satellitari non disponibili';
    const tags = [];
    if (env.waterPct >= 5) tags.push('Specchio d\'acqua / Fluviale');
    else if (env.waterPct >= 0.8) tags.push('Piccola fascia umida');

    if (env.urbanPct >= 25 && env.greenPct >= 22) tags.push('Urbano alberato / Giardini');
    else if (env.urbanPct >= 25) tags.push('Urbano / Tetti');
    else if (env.greenPct >= 35) tags.push('Bosco / Parco fitto');
    else if (env.openPct >= 22) tags.push('Campi e prati aperti');
    else if (env.greenPct >= 15) tags.push('Misto verde / Case');

    if (!tags.length) tags.push('Ambiente misto');
    const prefix = env.placeName ? `${env.placeName} · ` : '';
    return `${prefix}${tags.join(' + ')}`;
  }

  function renderFocusCard() {
    if (!focusCard) return;
    const isFocus = radarMode === 'focus';
    focusCard.classList.toggle('hidden', !isFocus);
    if (scopeAreaBtn) scopeAreaBtn.classList.toggle('active', !isFocus);
    if (scopeFocusBtn) scopeFocusBtn.classList.toggle('active', isFocus);
    if (!isFocus) return;

    if (radiusBadgeEl) radiusBadgeEl.textContent = `${focusRadiusM} m`;
    if (radiusBtn) radiusBtn.textContent = `Raggio: ${focusRadiusM} m ⇄`;

    if (!lastEnvData) {
      if (envTitleEl) envTitleEl.textContent = 'Lettura OSM + Satellite in corso...';
      if (envMetricsEl) envMetricsEl.innerHTML = '';
      return;
    }

    if (envTitleEl) envTitleEl.textContent = describeEnvironment(lastEnvData);
    if (envMetricsEl) {
      const pills = [
        `Edifici ${lastEnvData.urbanPct}%`,
        `Verde/Alberi ${lastEnvData.greenPct}%`,
        `Campi ${lastEnvData.openPct}%`,
        `Acqua ${lastEnvData.waterPct}%`
      ];
      if (lastEnvData.elevM !== null) pills.push(`Quota ${lastEnvData.elevM}m`);
      if (lastMicroInat.size > 0) pills.push(`iNat ${lastMicroInat.size} sp.`);
      envMetricsEl.innerHTML = pills.map(p => `<span class="wb-radar-env-pill">${p}</span>`).join('');
    }
    if (envNoteEl) {
      envNoteEl.textContent = lastEnvData.waterPct < 0.8
        ? `Entro ${focusRadiusM} m non risulta acqua (OSM 0%): specie acquatiche declassate.`
        : `Acqua rilevata entro ${focusRadiusM} m (OSM ${lastEnvData.waterPct}%): specie umide attive.`;
    }
  }

  function recomputeScores() {
    const pool = getPool();
    if (!pool.length || !lastAreaData) return;

    const { freqBySci, maxFreq, liveSeenSet, usedHistory } = lastAreaData;
    const isFocus = radarMode === 'focus';

    const scored = pool.map(sp => {
      const k = normSci(sp.sci);
      let baseProb = 0;

      if (usedHistory) {
        const count = freqBySci.get(k) || 0;
        if (count > 0) {
          const ratio = count / maxFreq;
          baseProb = Math.round(10 + Math.pow(ratio, 0.48) * 84);
          if (liveSeenSet.has(k)) baseProb += 4;
        } else {
          baseProb = liveSeenSet.has(k) ? 16 : 3;
        }
      } else {
        const txt = String(sp.status || sp.fenologia || '').toLowerCase();
        baseProb = /stanziale|comune/.test(txt) ? 65 : (/migratore|svernante|nidificante/.test(txt) ? 30 : 6);
      }

      let prob = baseProb;
      if (isFocus && lastEnvData) {
        const mult = computeFocusMultiplier(sp, lastEnvData);
        prob = Math.round(baseProb * mult);
        if (lastMicroInat.has(k) && mult >= 0.45) {
          prob += 10;
        }
      }

      return { sp, prob: Math.max(2, Math.min(98, prob)) };
    });

    scored.sort((a, b) => b.prob - a.prob);
    lastScoredList = scored;
    renderFocusCard();
    renderRadarLists();
  }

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

  async function scanRadar(forceRefresh = false) {
    const pool = getPool();
    if (!pool.length) return;
    renderFocusCard();
    statusEl.textContent = radarMode === 'focus'
      ? `Scansione Focus ${focusRadiusM} m (OSM + Satellite + GBIF)...`
      : 'Calcolo frequenze storiche (stile Merlin · 20×20 km)...';

    const getCoords = () => new Promise(resolve => {
      if (!('geolocation' in navigator)) return resolve({ lat: 45.673, lon: 9.082 });
      navigator.geolocation.getCurrentPosition(
        p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => resolve({ lat: 45.673, lon: 9.082 }),
        { enableHighAccuracy: radarMode === 'focus', timeout: 6000 }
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

    const gbifTask = (async () => {
      try {
        const gbifUrl =
          `https://api.gbif.org/v1/occurrence/search?classKey=212` +
          `&decimalLatitude=${minLat},${maxLat}&decimalLongitude=${minLon},${maxLon}` +
          `&month=${month}&limit=0&facet=scientificName&facetLimit=250`;
        const res = await fetchWithTimeout(gbifUrl, {}, 6000);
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
    })();

    const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
    const ebTask = (ebirdKey && navigator.onLine) ? (async () => {
      try {
        const distKm = radarMode === 'focus' ? 2 : 10;
        const ebUrl = `https://api.ebird.org/v2/data/obs/geo/recent?lat=${lat}&lng=${lon}&dist=${distKm}&back=14&maxResults=150`;
        const res = await fetchWithTimeout(ebUrl, { headers: { 'X-eBirdApiToken': ebirdKey } }, 4500);
        if (res.ok) {
          const obs = await res.json();
          obs.forEach(o => liveSeenSet.add(normSci(o.sciName)));
        }
      } catch (_) {}
    })() : Promise.resolve();

    const envTask = radarMode === 'focus'
      ? scanLocalEnvironment(lat, lon, focusRadiusM, forceRefresh)
      : Promise.resolve(lastEnvData);

    const microInatTask = radarMode === 'focus'
      ? fetchMicroLocalSightings(lat, lon, month, focusRadiusM)
      : Promise.resolve(lastMicroInat);

    const [, , envRes, inatSet] = await Promise.all([gbifTask, ebTask, envTask, microInatTask]);

    if (radarMode === 'focus') {
      lastEnvData = envRes;
      lastMicroInat = inatSet;
    }

    const usedHistory = maxFreq > 0;
    lastAreaData = { lat, lon, month, freqBySci, maxFreq, liveSeenSet, usedHistory };
    hasScannedOnce = true;

    if (radarMode === 'focus') {
      statusEl.textContent = `Focus ${focusRadiusM} m · Micro-habitat (${lastEnvData?.greenPct ?? 0}% verde · ${lastEnvData?.waterPct ?? 0}% acqua)`;
    } else {
      statusEl.textContent = usedHistory
        ? `Frequenze storiche (mese ${month} · 20×20 km · ${freqBySci.size} specie)`
        : 'Stima offline dal catalogo locale';
    }

    recomputeScores();
  }

  async function switchRadarMode(nextMode) {
    if (radarMode === nextMode) return;
    radarMode = nextMode;
    renderFocusCard();
    if (radarMode === 'focus' && (!lastEnvData || lastEnvData.radiusM !== focusRadiusM)) {
      await scanRadar(false);
    } else if (hasScannedOnce && lastAreaData) {
      statusEl.textContent = radarMode === 'focus'
        ? `Focus ${focusRadiusM} m · Micro-habitat (${lastEnvData?.greenPct ?? 0}% verde · ${lastEnvData?.waterPct ?? 0}% acqua)`
        : (lastAreaData.usedHistory
            ? `Frequenze storiche (mese ${lastAreaData.month} · 20×20 km · ${lastAreaData.freqBySci.size} specie)`
            : 'Stima offline dal catalogo locale');
      recomputeScores();
    } else {
      await scanRadar(false);
    }
  }

  if (scopeAreaBtn) scopeAreaBtn.onclick = () => switchRadarMode('area');
  if (scopeFocusBtn) scopeFocusBtn.onclick = () => switchRadarMode('focus');

  if (radiusBtn) {
    radiusBtn.onclick = async () => {
      focusRadiusM = focusRadiusM === 500 ? 250 : 500;
      lastEnvData = null;
      await scanRadar(false);
    };
  }

  if (missingBtn) {
    missingBtn.onclick = () => {
      onlyMissing = !onlyMissing;
      missingBtn.classList.toggle('active', onlyMissing);
      renderRadarLists();
    };
  }
  if (refreshBtn) refreshBtn.onclick = () => scanRadar(true);

  const obs = new MutationObserver(() => {
    if (radarSection.classList.contains('active') && !hasScannedOnce) {
      scanRadar(false);
    }
  });
  obs.observe(radarSection, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (hasScannedOnce) renderRadarLists();
  });
})();
