'use strict';

/* === SEZIONE MAPPA (BOX · RICERCA · AVVISTAMENTI) === */
(function initWatchBirdingMap() {
  const EBIRD_KEY_STORAGE = WB_STORAGE_KEYS.EBIRD_KEY;
  const BOX_LIFERS_STORAGE = WB_STORAGE_KEYS.BOX_LIFERS;

  const mapSection = document.getElementById('wbViewMappa');
  const statusEl = document.getElementById('wbMapStatus');
  const cfgBtn = document.getElementById('wbMapCfgBtn');
  const cfgBox = document.getElementById('wbMapCfgBox');
  const keyInput = document.getElementById('wbEbirdKeyInput');
  const keySave = document.getElementById('wbEbirdKeySave');
  const gpsBtn = document.getElementById('wbMapGpsBtn');

  const ctrlBox = document.getElementById('wbMapCtrlBox');
  const ctrlRicerca = document.getElementById('wbMapCtrlRicerca');
  const ctrlAvv = document.getElementById('wbMapCtrlAvv');
  const boxCountEl = document.getElementById('wbBoxCount');
  const boxCsvInput = document.getElementById('wbBoxCsvInput');
  const searchInput = document.getElementById('wbMapSearchInput');
  const suggestBox = document.getElementById('wbMapSuggest');
  const avvRefreshBtn = document.getElementById('wbAvvRefreshBtn');

  if (!mapSection || typeof L === 'undefined') return;

  let map = null;
  let markersLayer = null;
  let userMarker = null;
  let userPos = { lat: 45.673, lon: 9.082 }; // Default: Lazzate / Lombardia
  let activeMode = 'box';
  let activeRange = 'week';
  let activeDist = 30;
  let selectedSpecies = null;

  if (keyInput) keyInput.value = localStorage.getItem(EBIRD_KEY_STORAGE) || '';
  if (cfgBtn && cfgBox) cfgBtn.onclick = () => cfgBox.classList.toggle('open');
  if (keySave && keyInput) {
    keySave.onclick = () => {
      const k = keyInput.value.trim();
      if (k) localStorage.setItem(EBIRD_KEY_STORAGE, k);
      else localStorage.removeItem(EBIRD_KEY_STORAGE);
      cfgBox.classList.remove('open');
      statusEl.textContent = k ? 'Chiave eBird salvata.' : 'Chiave eBird rimossa.';
    };
  }

  function createStickerIcon(sp, fallbackName = '', fallbackSci = '', fallbackCode = '') {
    if (sp && typeof buildStickerImgHTML === 'function') {
      const html = `<div class="wb-sticker-pin">${buildStickerImgHTML(sp, '', '')}</div>`;
      return L.divIcon({ html, className: '', iconSize: [52, 52], iconAnchor: [26, 26], popupAnchor: [0, -24] });
    }
    const syntheticSp = {
      sci: fallbackSci || fallbackName || '',
      it: fallbackName || fallbackSci || 'Aufugo',
      en: fallbackName || '',
      code: fallbackCode || ''
    };
    const imgHtml = (typeof buildStickerImgHTML === 'function')
      ? buildStickerImgHTML(syntheticSp, '', '')
      : `<div style="width:32px;height:32px;border-radius:50%;background:#fff;border:2px solid #181817;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;">${(fallbackName || '?').slice(0, 2).toUpperCase()}</div>`;
    const html = `<div class="wb-aufugo-wrap">${imgHtml}<span class="wb-aufugo-badge">*</span></div>`;
    return L.divIcon({ html, className: '', iconSize: [52, 52], iconAnchor: [26, 26], popupAnchor: [0, -24] });
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function buildExternalMapsUrl(lat, lon) {
    const ua = navigator.userAgent || '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const coords = `${Number(lat).toFixed(6)},${Number(lon).toFixed(6)}`;
    return isIOS
      ? `https://maps.apple.com/?daddr=${coords}`
      : `https://www.google.com/maps/dir/?api=1&destination=${coords}`;
  }

  function buildPopupHtml(sp, title, loc, date, count, lat, lon, extraBadge = '') {
    const hasCoords = lat !== undefined && lat !== null && lon !== undefined && lon !== null &&
      Number.isFinite(Number(lat)) && Number.isFinite(Number(lon));
    const nLat = hasCoords ? Number(lat) : NaN;
    const nLon = hasCoords ? Number(lon) : NaN;
    const distKm = hasCoords ? haversineKm(userPos.lat, userPos.lon, nLat, nLon) : NaN;
    const distStr = Number.isFinite(distKm)
      ? (distKm < 1 ? `${Math.round(distKm * 1000)} m da te` : `${distKm.toFixed(1)} km da te`)
      : '';

    const openBtn = sp && sp.code
      ? `<button type="button" onclick="window.openStickerSheet && window.openStickerSheet('${sp.code}','dex')" style="padding:5px 10px;border-radius:999px;border:none;background:#181817;color:#fff;font-size:11px;font-weight:700;cursor:pointer;">Apri nel BirdDex</button>`
      : '';
    const mapsBtn = hasCoords
      ? `<a href="${buildExternalMapsUrl(nLat, nLon)}" target="_blank" rel="noopener noreferrer" style="padding:5px 10px;border-radius:999px;border:1px solid #181817;background:#fff;color:#181817;font-size:11px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center;gap:4px;">🗺️ Apri su Maps</a>`
      : '';

    return `
      <div style="font-family:system-ui,sans-serif;min-width:170px;">
        ${extraBadge ? `<div style="font-size:10px;font-weight:800;color:#15803d;text-transform:uppercase;letter-spacing:.04em;margin-bottom:2px;">${extraBadge}</div>` : ''}
        <div style="font-weight:700;font-size:13px;">${sp ? sp.it : title}</div>
        <div style="font-size:11px;font-style:italic;opacity:.7;">${sp ? sp.sci : ''}</div>
        <div style="font-size:11px;margin-top:4px;">📍 ${loc || 'Località sconosciuta'}</div>
        ${distStr ? `<div style="font-size:11px;opacity:.85;">📏 ${distStr}</div>` : ''}
        <div style="font-size:11px;opacity:.8;">📅 ${date || ''}${count ? ` · ${count} ind.` : ''}</div>
        ${(openBtn || mapsBtn) ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${openBtn}${mapsBtn}</div>` : ''}
      </div>
    `;
  }

  function ensureMap() {
    if (map) {
      setTimeout(() => map.invalidateSize(), 120);
      return;
    }
    map = L.map('wbLeafletMap', { zoomControl: false }).setView([userPos.lat, userPos.lon], 10);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19
    }).addTo(map);
    markersLayer = (typeof L.markerClusterGroup === 'function')
      ? L.markerClusterGroup({
          maxClusterRadius: 48,
          spiderfyOnMaxZoom: true,
          showCoverageOnHover: false,
          spiderfyDistanceMultiplier: 1.5,
          iconCreateFunction: (cluster) => L.divIcon({
            html: `<div class="wb-cluster-pin">${cluster.getChildCount()}</div>`,
            className: '',
            iconSize: [38, 38],
            iconAnchor: [19, 19]
          })
        }).addTo(map)
      : L.layerGroup().addTo(map);
    locateUser(false);
    renderBoxMode();
  }

  function locateUser(center = true) {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      userPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      if (map) {
        if (userMarker) map.removeLayer(userMarker);
        userMarker = L.marker([userPos.lat, userPos.lon], {
          icon: L.divIcon({ html: '<div class="wb-user-pin"></div>', className: '', iconSize: [16, 16], iconAnchor: [8, 8] })
        }).addTo(map).bindPopup('La tua posizione');
        if (center) map.setView([userPos.lat, userPos.lon], 12);
      }
    }, () => {}, { enableHighAccuracy: true, timeout: 8000 });
  }
  if (gpsBtn) gpsBtn.onclick = () => locateUser(true);

  /* === 1. MODALITA' BOX (I TUOI LIFER CON STICKER) === */
  function updateBoxCountBadge() {
    let lifers = [];
    try { lifers = JSON.parse(localStorage.getItem(BOX_LIFERS_STORAGE) || '[]'); } catch (_) {}
    if (boxCountEl) boxCountEl.textContent = `${lifers.length} Lifer geolocalizzati`;
    return lifers;
  }

  function renderBoxMode() {
    const lifers = updateBoxCountBadge();
    if (!markersLayer) return;
    markersLayer.clearLayers();

    if (!lifers.length) {
      statusEl.textContent = 'Carica il tuo MyEBirdData.csv per posizionare i tuoi Lifer sulla mappa.';
      return;
    }

    const bounds = [];
    lifers.forEach(item => {
      const sp = findSpeciesBySci(item.sci);
      const m = L.marker([item.lat, item.lon], { icon: createStickerIcon(sp, item.sci, item.sci, '') })
        .bindPopup(buildPopupHtml(sp, item.sci, item.loc, item.date, item.count, item.lat, item.lon));
      markersLayer.addLayer(m);
      bounds.push([item.lat, item.lon]);
    });
    if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12 });
    statusEl.textContent = `Box: ${lifers.length} Lifer caricati sulla mappa.`;
  }

  if (boxCsvInput) {
    boxCsvInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      importEbirdCsvFile(file);
      e.target.value = '';
    });
  }

  window.addEventListener('wb:lifelist-updated', () => {
    updateBoxCountBadge();
    if (map && activeMode === 'box') renderBoxMode();
  });

  updateBoxCountBadge();

  /* === 2. MODALITA' RICERCA SPECIE (eBird 7g/30g + GBIF Anno/Sempre) === */
  async function runSpeciesSearch() {
    if (!selectedSpecies || !markersLayer) return;
    markersLayer.clearLayers();
    statusEl.textContent = `Cerco ${selectedSpecies.it} (${activeRange})...`;

    const ebirdKey = (localStorage.getItem(EBIRD_KEY_STORAGE) || '').trim();
    const bounds = [];

    try {
      if (activeRange === 'week' || activeRange === 'month') {
        if (!ebirdKey) {
          statusEl.textContent = 'Inserisci la chiave API eBird (icona ⚙️ in alto) per 7g / 30g.';
          if (cfgBox) cfgBox.classList.add('open');
          return;
        }

        const spCode = getEbirdSpeciesCode(selectedSpecies);
        const back = activeRange === 'week' ? 7 : 30;
        let obs = [];

        if (spCode) {
          const url = `https://api.ebird.org/v2/data/obs/geo/recent/${encodeURIComponent(spCode)}?lat=${userPos.lat}&lng=${userPos.lon}&dist=50&back=${back}`;
          const res = await fetch(url, { headers: { 'X-eBirdApiToken': ebirdKey } });
          if (res.ok) obs = await res.json();
        } else {
          const url = `https://api.ebird.org/v2/data/obs/geo/recent?lat=${userPos.lat}&lng=${userPos.lon}&dist=50&back=${back}&maxResults=300`;
          const res = await fetch(url, { headers: { 'X-eBirdApiToken': ebirdKey } });
          if (res.ok) {
            const all = await res.json();
            const targetSci = (selectedSpecies.sci || '').toLowerCase().trim();
            obs = all.filter(o => (o.sciName || '').toLowerCase().startsWith(targetSci));
          }
        }

        obs.forEach(o => {
          const m = L.marker([o.lat, o.lng], { icon: createStickerIcon(selectedSpecies) })
            .bindPopup(buildPopupHtml(selectedSpecies, o.comName, o.locName, o.obsDt, o.howMany, o.lat, o.lng));
          markersLayer.addLayer(m);
          bounds.push([o.lat, o.lng]);
        });
        statusEl.textContent = `${selectedSpecies.it}: ${obs.length} avvistamenti eBird (50 km · ${back}g).`;
      } else {
        const yearNow = new Date().getFullYear();
        const yearParam = activeRange === 'year' ? `&year=${yearNow - 1},${yearNow}` : '';
        const url = `https://api.gbif.org/v1/occurrence/search?scientificName=${encodeURIComponent(selectedSpecies.sci)}&country=IT&hasCoordinate=true&limit=120${yearParam}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`GBIF HTTP ${res.status}`);
        const data = await res.json();
        const obs = data.results || [];

        obs.forEach(o => {
          if (typeof o.decimalLatitude !== 'number' || typeof o.decimalLongitude !== 'number') return;
          const m = L.marker([o.decimalLatitude, o.decimalLongitude], { icon: createStickerIcon(selectedSpecies) })
            .bindPopup(buildPopupHtml(selectedSpecies, selectedSpecies.it, o.locality || o.stateProvince || 'Italia', (o.eventDate || '').slice(0, 10), o.individualCount, o.decimalLatitude, o.decimalLongitude));
          markersLayer.addLayer(m);
          bounds.push([o.decimalLatitude, o.decimalLongitude]);
        });
        statusEl.textContent = `${selectedSpecies.it}: ${bounds.length} segnalazioni storiche (GBIF/eBird).`;
      }

      if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12 });
    } catch (err) {
      statusEl.textContent = `Errore ricerca: ${err.message}`;
    }
  }

  if (searchInput && suggestBox) {
    let currentMatches = [];

    const pickSpecies = (sp) => {
      selectedSpecies = sp;
      searchInput.value = sp.it;
      suggestBox.style.display = 'none';
      runSpeciesSearch();
    };

    searchInput.addEventListener('input', () => {
      const q = searchInput.value.trim().toLowerCase();
      if (q.length < 2) {
        suggestBox.style.display = 'none';
        currentMatches = [];
        return;
      }
      currentMatches = getPool().filter(s =>
        (s.it || '').toLowerCase().includes(q) || (s.sci || '').toLowerCase().includes(q)
      ).slice(0, 8);

      if (!currentMatches.length) {
        suggestBox.style.display = 'none';
        return;
      }
      suggestBox.innerHTML = '';
      currentMatches.forEach(sp => {
        const div = document.createElement('div');
        div.className = 'wb-map-sug-item';
        div.innerHTML = `<b>${sp.it}</b><span style="opacity:.65;font-style:italic;">${sp.sci}</span>`;
        div.addEventListener('click', () => pickSpecies(sp));
        suggestBox.appendChild(div);
      });
      suggestBox.style.display = 'block';
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && currentMatches.length) {
        e.preventDefault();
        pickSpecies(currentMatches[0]);
      }
    });
  }

  if (ctrlRicerca) {
    ctrlRicerca.querySelectorAll('[data-range]').forEach(btn => {
      btn.onclick = () => {
        ctrlRicerca.querySelectorAll('[data-range]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeRange = btn.dataset.range;
        if (selectedSpecies) runSpeciesSearch();
      };
    });
  }

  /* === 3. MODALITA' AVVISTAMENTI (ULTIMA SETTIMANA INTORNO A TE) === */
  async function runRecentSightings() {
    if (!markersLayer) return;
    markersLayer.clearLayers();
    const ebirdKey = (localStorage.getItem(EBIRD_KEY_STORAGE) || '').trim();
    if (!ebirdKey) {
      statusEl.textContent = 'Inserisci la chiave API eBird (icona ⚙️ in alto) per gli avvistamenti live.';
      cfgBox.classList.add('open');
      return;
    }

    statusEl.textContent = `Carico avvistamenti ultimi 7 giorni (${activeDist} km)...`;
    try {
      const url = `https://api.ebird.org/v2/data/obs/geo/recent?lat=${userPos.lat}&lng=${userPos.lon}&dist=${activeDist}&back=7&maxResults=120`;
      const res = await fetch(url, { headers: { 'X-eBirdApiToken': ebirdKey } });
      if (!res.ok) throw new Error(`eBird HTTP ${res.status}`);
      const obs = await res.json();

      const bounds = [];
      obs.forEach(o => {
        const sp = findSpeciesBySci(o.sciName);
        const m = L.marker([o.lat, o.lng], { icon: createStickerIcon(sp, o.comName, o.sciName, o.speciesCode) })
          .bindPopup(buildPopupHtml(sp, o.comName, o.locName, o.obsDt, o.howMany, o.lat, o.lng));
        markersLayer.addLayer(m);
        bounds.push([o.lat, o.lng]);
      });
      if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 12 });
      statusEl.textContent = `${obs.length} avvistamenti negli ultimi 7 giorni entro ${activeDist} km.`;
    } catch (err) {
      statusEl.textContent = `Errore eBird: ${err.message}`;
    }
  }

  if (ctrlAvv) {
    ctrlAvv.querySelectorAll('[data-dist]').forEach(btn => {
      btn.onclick = () => {
        ctrlAvv.querySelectorAll('[data-dist]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeDist = Number(btn.dataset.dist);
        runRecentSightings();
      };
    });
  }
  if (avvRefreshBtn) avvRefreshBtn.onclick = runRecentSightings;
  const avvLocInput = document.getElementById('wbAvvLocInput');
  const avvLocBtn = document.getElementById('wbAvvLocBtn');

  async function moveSightingsLocation() {
    const q = (avvLocInput?.value || '').trim();
    if (!q) return;
    statusEl.textContent = `Cerco località "${q}"...`;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.length) {
        statusEl.textContent = `Località "${q}" non trovata.`;
        return;
      }
      userPos = { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
      if (map) {
        if (userMarker) map.removeLayer(userMarker);
        userMarker = L.marker([userPos.lat, userPos.lon], {
          icon: L.divIcon({ html: '<div class="wb-user-pin"></div>', className: '', iconSize: [16, 16], iconAnchor: [8, 8] })
        }).addTo(map).bindPopup(data[0].display_name.split(',')[0]);
        map.setView([userPos.lat, userPos.lon], 11);
      }
      runRecentSightings();
    } catch (err) {
      statusEl.textContent = `Errore ricerca località: ${err.message}`;
    }
  }

  if (avvLocBtn) avvLocBtn.onclick = moveSightingsLocation;
  if (avvLocInput) {
    avvLocInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); moveSightingsLocation(); }
    });
  }

  /* === RICERCA AUTOMATICA AVVISTAMENTO PIU' VICINO (TEMPORALE + GEOGRAFICO) DA BIRDDEX === */
  function parseObsTimeMs(str) {
    if (!str) return NaN;
    const norm = String(str).trim().replace(' ', 'T');
    const ms = Date.parse(norm);
    return Number.isFinite(ms) ? ms : NaN;
  }

  function refreshUserPosQuick(timeoutMs = 2500) {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) { resolve(userPos); return; }
      let done = false;
      const finish = (pos) => {
        if (done) return;
        done = true;
        resolve(pos);
      };
      const timer = setTimeout(() => finish(userPos), timeoutMs);
      navigator.geolocation.getCurrentPosition((pos) => {
        clearTimeout(timer);
        userPos = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        if (map) {
          if (userMarker) map.removeLayer(userMarker);
          userMarker = L.marker([userPos.lat, userPos.lon], {
            icon: L.divIcon({ html: '<div class="wb-user-pin"></div>', className: '', iconSize: [16, 16], iconAnchor: [8, 8] })
          }).addTo(map).bindPopup('La tua posizione');
        }
        finish(userPos);
      }, () => {
        clearTimeout(timer);
        finish(userPos);
      }, { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 60000 });
    });
  }

  function setMapSubMode(mode) {
    activeMode = mode;
    mapSection.querySelectorAll('.wb-map-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    if (ctrlBox) ctrlBox.style.display = mode === 'box' ? 'flex' : 'none';
    if (ctrlRicerca) ctrlRicerca.style.display = mode === 'ricerca' ? 'flex' : 'none';
    if (ctrlAvv) ctrlAvv.style.display = mode === 'avvistamenti' ? 'flex' : 'none';
  }

  async function searchClosestSpeciesOnMap(sp) {
    if (!sp) return;
    setMapSubMode('ricerca');
    selectedSpecies = sp;
    if (searchInput) searchInput.value = sp.it || sp.sci || '';
    if (suggestBox) suggestBox.style.display = 'none';
    ensureMap();
    if (!markersLayer) return;

    markersLayer.clearLayers();
    statusEl.textContent = `Cerco l'avvistamento più vicino e recente di ${sp.it}...`;

    await refreshUserPosQuick(2500);
    const ebirdKey = (localStorage.getItem(EBIRD_KEY_STORAGE) || '').trim();
    const spCode = typeof getEbirdSpeciesCode === 'function' ? getEbirdSpeciesCode(sp) : '';
    const sciQuery = sp.sci || sp.it || '';
    const points = [];
    const seenPts = new Set();
    const addPoint = (pt) => {
      if (!Number.isFinite(pt.lat) || !Number.isFinite(pt.lon)) return;
      const key = `${pt.lat.toFixed(3)}|${pt.lon.toFixed(3)}|${(pt.dateStr || '').slice(0, 10)}`;
      if (seenPts.has(key)) return;
      seenPts.add(key);
      points.push(pt);
    };

    const tasks = [];

    if (ebirdKey && spCode) {
      tasks.push((async () => {
        try {
          let res = await fetch(
            `https://api.ebird.org/v2/data/obs/geo/recent/${encodeURIComponent(spCode)}?lat=${userPos.lat}&lng=${userPos.lon}&dist=50&back=30`,
            { headers: { 'X-eBirdApiToken': ebirdKey } }
          );
          let arr = res.ok ? await res.json() : [];
          if (!Array.isArray(arr) || !arr.length) {
            res = await fetch(
              `https://api.ebird.org/v2/data/obs/IT/recent/${encodeURIComponent(spCode)}?back=30`,
              { headers: { 'X-eBirdApiToken': ebirdKey } }
            );
            arr = res.ok ? await res.json() : [];
          }
          (Array.isArray(arr) ? arr : []).forEach(o => addPoint({
            lat: Number(o.lat),
            lon: Number(o.lng),
            loc: o.locName || 'eBird',
            dateStr: (o.obsDt || '').slice(0, 16),
            obsMs: parseObsTimeMs(o.obsDt),
            count: o.howMany,
            source: 'eBird'
          }));
        } catch (_) {}
      })());
    }

    tasks.push((async () => {
      try {
        let res = await fetch(
          `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(sciQuery)}&lat=${userPos.lat}&lng=${userPos.lon}&radius=120&mappable=true&order_by=observed_on&order=desc&per_page=30`
        );
        let json = res.ok ? await res.json() : {};
        let results = Array.isArray(json.results) ? json.results : [];
        if (!results.length) {
          res = await fetch(
            `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(sciQuery)}&mappable=true&order_by=observed_on&order=desc&per_page=25`
          );
          json = res.ok ? await res.json() : {};
          results = Array.isArray(json.results) ? json.results : [];
        }
        results.forEach(o => {
          let lat = NaN, lon = NaN;
          if (o.geojson && Array.isArray(o.geojson.coordinates) && o.geojson.coordinates.length >= 2) {
            lon = Number(o.geojson.coordinates[0]);
            lat = Number(o.geojson.coordinates[1]);
          } else if (typeof o.location === 'string' && o.location.includes(',')) {
            const p = o.location.split(',');
            lat = Number(p[0]);
            lon = Number(p[1]);
          }
          const dt = (o.time_observed_at || o.observed_on || '').slice(0, 10);
          addPoint({
            lat,
            lon,
            loc: o.place_guess || 'iNaturalist',
            dateStr: dt,
            obsMs: parseObsTimeMs(o.time_observed_at || o.observed_on),
            count: 1,
            source: 'iNaturalist'
          });
        });
      } catch (_) {}
    })());

    await Promise.all(tasks);

    if (!points.length) {
      try {
        const yearNow = new Date().getFullYear();
        const res = await fetch(
          `https://api.gbif.org/v1/occurrence/search?scientificName=${encodeURIComponent(sciQuery)}&country=IT&hasCoordinate=true&limit=60&year=${yearNow - 1},${yearNow}`
        );
        const data = res.ok ? await res.json() : {};
        (data.results || []).forEach(o => addPoint({
          lat: Number(o.decimalLatitude),
          lon: Number(o.decimalLongitude),
          loc: o.locality || o.stateProvince || 'Italia (GBIF)',
          dateStr: (o.eventDate || '').slice(0, 10),
          obsMs: parseObsTimeMs(o.eventDate),
          count: o.individualCount,
          source: 'GBIF'
        }));
      } catch (_) {}
    }

    if (!points.length) {
      statusEl.textContent = `Nessun avvistamento georeferenziato trovato per ${sp.it}.`;
      return;
    }

    const nowMs = Date.now();
    const ranked = points.map(pt => {
      const distKm = haversineKm(userPos.lat, userPos.lon, pt.lat, pt.lon);
      const ageDays = Number.isFinite(pt.obsMs) ? Math.max(0, (nowMs - pt.obsMs) / 86400000) : 365;
      // Punteggio combinato prossimità geografica (km) + freschezza temporale (giorni)
      const rankScore = distKm + ageDays * 4;
      return { ...pt, distKm, ageDays, rankScore };
    }).sort((a, b) => a.rankScore - b.rankScore);

    let bestMarker = null;
    ranked.forEach((pt, idx) => {
      const badge = idx === 0 ? `★ Più vicino e recente (${pt.source})` : pt.source;
      const m = L.marker([pt.lat, pt.lon], { icon: createStickerIcon(sp) })
        .bindPopup(buildPopupHtml(sp, sp.it, pt.loc, pt.dateStr, pt.count, pt.lat, pt.lon, badge));
      markersLayer.addLayer(m);
      if (idx === 0) bestMarker = m;
    });

    const best = ranked[0];
    map.invalidateSize();
    map.setView([best.lat, best.lon], 13);
    if (bestMarker) {
      if (typeof markersLayer.zoomToShowLayer === 'function') {
        markersLayer.zoomToShowLayer(bestMarker, () => bestMarker.openPopup());
      } else {
        bestMarker.openPopup();
      }
    }

    const ageLabel = Number.isFinite(best.obsMs)
      ? (best.ageDays < 1 ? 'oggi' : `${Math.round(best.ageDays)}g fa`)
      : best.dateStr;
    statusEl.textContent = `Più vicino: ${best.loc} (${best.distKm.toFixed(1)} km · ${best.dateStr || ageLabel} · ${best.source}).`;
  }

  /* === CAMBIO SUB-TAB (BOX / RICERCA / AVVISTAMENTI) === */
  mapSection.querySelectorAll('.wb-map-tab').forEach(btn => {
    btn.onclick = () => {
      setMapSubMode(btn.dataset.mode);
      ensureMap();
      if (activeMode === 'box') renderBoxMode();
      else if (activeMode === 'ricerca' && selectedSpecies) runSpeciesSearch();
      else if (activeMode === 'avvistamenti') runRecentSightings();
    };
  });

  const obs = new MutationObserver(() => {
    if (mapSection.classList.contains('active')) ensureMap();
  });
  obs.observe(mapSection, { attributes: true, attributeFilter: ['class'] });

  window.wbMap = {
    searchClosestSpeciesOnMap
  };
})();
