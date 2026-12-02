'use strict';

/* === BIRDGEAR RADIO (BACKGROUND iOS + PRIORITA' BIOMI) === */
(function initWatchBirdingRadio() {
  const AUDIO_DIR = './audio/radio/';
  const TRANSITION_SFX = AUDIO_DIR + 'transizione.mp3';
  const RESCAN_INTERVAL_MS = 20000; // Controllo GPS ogni 20s
  const MIN_MOVE_METERS = 70;       // Interroga OSM solo se ti sposti > 70m

  let isRadioOn = false;
  let currentZoneKey = null;
  let lastLat = null;
  let lastLon = null;
  let scanTimer = null;
  let isScanning = false;
  let currentVolume = 0.55;

  const ZONES = {
    casa:            { label: 'Paese Natale',         file: 'casa.mp3' },
    oasi:            { label: 'Oasi / Riserva',       file: 'oasi.mp3' },
    palude:          { label: 'Palude / Canneto',     file: 'palude.mp3' },
    lago:            { label: 'Lago / Stagno',        file: 'lago.mp3' },
    fiume:           { label: 'Fiume / Torrente',     file: 'fiume.mp3' },
    mare:            { label: 'Mare / Costa',         file: 'mare.mp3' },
    montagna:        { label: 'Montagna / Vetta',     file: 'montagna.mp3' },
    bosco:           { label: 'Bosco / Foresta',      file: 'bosco.mp3' },
    parco:           { label: 'Parco Urbano',         file: 'parco.mp3' },
    storico:         { label: 'Luogo Storico',        file: 'storico.mp3' },
    stazione:        { label: 'Stazione / Porto',     file: 'stazione.mp3' },
    negozio:         { label: 'Centro / Mercato',     file: 'negozio.mp3' },
    campagna:        { label: 'Campagna / Brughiera', file: 'campagna.mp3' },
    citta:           { label: 'Grande Città',         file: 'citta.mp3' },
    paese:           { label: 'Paese / Borgo',        file: 'paese.mp3' },
    percorso_giorno: { label: 'Percorso (Giorno)',    file: 'percorso_giorno.mp3' },
    percorso_notte:  { label: 'Percorso (Notte)',     file: 'percorso_notte.mp3' }
  };

  const powerBtn = document.getElementById('wbRadioPowerBtn');
  const rescanBtn = document.getElementById('wbRadioRescanBtn');
  const liveBadge = document.getElementById('wbRadioLiveBadge');
  const zoneTitle = document.getElementById('wbRadioZoneTitle');
  const trackName = document.getElementById('wbRadioTrackName');
  const canvas = document.getElementById('wbRadioCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;

  if (!powerBtn && !canvas) return;

  // Audio nativo puro (senza AudioContext) -> garantisce player iOS a schermo bloccato
  const bgm = new Audio();
  bgm.loop = true;
  bgm.volume = currentVolume;

  const sfx = new Audio(TRANSITION_SFX);
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  function unlockRadioAudioForIOS() {
    [bgm, sfx].forEach(a => {
      if (!a.src) a.src = SILENT_WAV;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { a.pause(); a.currentTime = 0; }).catch(() => {});
      }
    });
  }
  sfx.preload = 'auto';
  sfx.volume = 0.8;

  function updateMediaSession(title, subtitle) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title,
        artist: subtitle || 'WatchBirding · BirdGear Radio',
        album: 'BirdGear OST'
      });
      navigator.mediaSession.setActionHandler('play', () => bgm.play().catch(() => {}));
      navigator.mediaSession.setActionHandler('pause', () => bgm.pause());
    } catch (_) {}
  }

  let wavePhase = 0;
  function drawWave() {
    requestAnimationFrame(drawWave);
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const isPlaying = isRadioOn && !bgm.paused;
    ctx.strokeStyle = isPlaying ? '#4ade80' : 'rgba(245,245,242,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    wavePhase += isPlaying ? 0.09 : 0.02;
    const amp = isPlaying ? (14 + 34 * currentVolume) : 3;
    for (let x = 0; x <= w; x += 4) {
      const norm = x / w;
      const env = Math.sin(norm * Math.PI);
      const y = h / 2 + (Math.sin(norm * 14 + wavePhase) * 0.7 + Math.sin(norm * 27 - wavePhase * 1.4) * 0.3) * amp * env;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  drawWave();

  const knobWrap = document.getElementById('wbVolumeKnob');
  const knobRing = document.getElementById('wbKnobRing');
  const knobPointer = document.getElementById('wbKnobPointer');
  const knobVal = document.getElementById('wbKnobVal');
  const knobLabel = document.getElementById('wbKnobLabel');
  const knobSub = document.getElementById('wbKnobSub');
  const radioHint = document.getElementById('wbRadioHint');

  // Su iOS HTMLMediaElement.volume è sola lettura (controllato dai tasti fisici):
  // trasformiamo la manopola in un Sintonizzatore FM dei biomi (AUTO GPS + 17 stazioni)
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  const TUNER_STATIONS = [
    { key: null, code: 'AUTO', label: 'Auto GPS (Biomi)' },
    ...Object.entries(ZONES).map(([key, z], idx) => ({
      key,
      code: `FM ${String(idx + 1).padStart(2, '0')}`,
      label: z.label
    }))
  ];
  let tunerStep = 0;
  let manualZoneKey = null;

  function applyVolume(vol) {
    currentVolume = Math.max(0, Math.min(1, vol));
    try { bgm.volume = currentVolume; } catch (_) {}
    const pct = Math.round(currentVolume * 100);
    if (knobVal) knobVal.textContent = pct + '%';
    const deg = currentVolume * 270;
    if (knobRing) knobRing.style.setProperty('--vol-deg', deg + 'deg');
    if (knobPointer) knobPointer.style.setProperty('--knob-rot', (-135 + deg) + 'deg');
  }

  function applyTunerStep(stepIdx, commit = false) {
    const clamped = Math.max(0, Math.min(TUNER_STATIONS.length - 1, stepIdx));
    const changed = clamped !== tunerStep;
    tunerStep = clamped;
    const st = TUNER_STATIONS[tunerStep];
    const deg = (tunerStep / (TUNER_STATIONS.length - 1)) * 270;

    if (knobVal) {
      knobVal.textContent = st.code;
      knobVal.style.fontSize = st.code.length > 4 ? '13px' : '15px';
    }
    if (knobSub) {
      knobSub.textContent = st.label;
      knobSub.classList.remove('hidden');
    }
    if (knobRing) knobRing.style.setProperty('--vol-deg', deg + 'deg');
    if (knobPointer) knobPointer.style.setProperty('--knob-rot', (-135 + deg) + 'deg');

    if (changed && typeof playDexSfx === 'function') {
      try { playDexSfx('tick'); } catch (_) {}
    }

    if (commit) {
      manualZoneKey = st.key;
      if (manualZoneKey === null) {
        if (radioHint) radioHint.textContent = 'Modalità Auto GPS: rileva automaticamente i biomi intorno a te.';
        if (isRadioOn) scanLocation(true);
        else if (zoneTitle) zoneTitle.textContent = 'Auto GPS pronto';
      } else {
        if (radioHint) radioHint.textContent = `Sintonizzazione manuale: ${st.label}. Ruota su AUTO per il GPS.`;
        if (isRadioOn) {
          switchZone(manualZoneKey, 'Manuale');
        } else {
          const z = ZONES[manualZoneKey];
          if (zoneTitle) zoneTitle.textContent = `${z.label} · Manuale`;
          if (trackName) trackName.textContent = `♪ ${z.file}`;
        }
      }
    }
  }

  if (isIOS) {
    currentVolume = 1;
    try { bgm.volume = 1; } catch (_) {}
    if (knobLabel) knobLabel.textContent = 'SINTONIZZATORE';
    if (knobWrap) knobWrap.title = 'Ruota per scegliere Auto GPS o un bioma manuale';
    if (radioHint) radioHint.textContent = 'Su iOS il volume si regola dai tasti fisici: usa la manopola per sintonizzare i biomi.';
    applyTunerStep(0, false);
  } else {
    applyVolume(currentVolume);
  }

  if (knobRing) {
    let dragging = false;
    let moved = false;
    const updateFromCoords = (clientX, clientY, commit = false) => {
      const rect = knobRing.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let angle = Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI) + 90;
      if (angle < 0) angle += 360;
      let norm = angle >= 225 ? angle - 225 : angle + 135;
      if (norm > 270) norm = norm > 315 ? 0 : 270;
      if (isIOS) {
        const idx = Math.round((norm / 270) * (TUNER_STATIONS.length - 1));
        applyTunerStep(idx, commit);
      } else {
        applyVolume(norm / 270);
      }
    };

    knobRing.addEventListener('touchstart', (e) => {
      e.preventDefault();
      dragging = true;
      moved = false;
      if (e.touches[0]) updateFromCoords(e.touches[0].clientX, e.touches[0].clientY, false);
    }, { passive: false });
    knobRing.addEventListener('touchmove', (e) => {
      if (!dragging) return;
      e.preventDefault();
      moved = true;
      if (e.touches[0]) updateFromCoords(e.touches[0].clientX, e.touches[0].clientY, false);
    }, { passive: false });
    knobRing.addEventListener('touchend', () => {
      if (!dragging) return;
      dragging = false;
      if (isIOS) {
        if (!moved) applyTunerStep((tunerStep + 1) % TUNER_STATIONS.length, true);
        else applyTunerStep(tunerStep, true);
      }
    });

    knobRing.addEventListener('mousedown', (e) => {
      dragging = true;
      moved = false;
      updateFromCoords(e.clientX, e.clientY, false);
    });
    window.addEventListener('mousemove', (e) => {
      if (dragging) {
        moved = true;
        updateFromCoords(e.clientX, e.clientY, false);
      }
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      if (isIOS) applyTunerStep(tunerStep, true);
    });
  }

  function distanceMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function fetchWithTimeout(url, opts = {}, ms = 5000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { ...opts, signal: ctrl.signal });
    } finally {
      clearTimeout(t);
    }
  }

  async function switchZone(newKey, placeName = '') {
    const z = ZONES[newKey] || ZONES.percorso_giorno;
    const isChange = currentZoneKey !== null && currentZoneKey !== newKey;
    currentZoneKey = newKey;

    const fullTitle = placeName ? `${z.label} · ${placeName}` : z.label;
    if (zoneTitle) zoneTitle.textContent = fullTitle;
    if (trackName) trackName.textContent = `♪ ${z.file}`;
    updateMediaSession(fullTitle, `BirdGear Radio · ${z.file}`);

    if (isChange && !bgm.paused) {
      bgm.pause();
      try {
        sfx.currentTime = 0;
        await sfx.play();
        await new Promise(r => setTimeout(r, 850));
      } catch (_) {}
    }

    if (!isRadioOn) return;

    bgm.src = AUDIO_DIR + z.file;
    bgm.load();
    try { bgm.volume = currentVolume; } catch (_) {}
    bgm.onerror = () => {
      if (trackName) trackName.textContent = `Manca: ${z.file}`;
    };

    try {
      await bgm.play();
      if (liveBadge) { liveBadge.textContent = 'ON AIR'; liveBadge.classList.add('live'); }
    } catch (_) {
      if (trackName) trackName.textContent = `Carica: audio/radio/${z.file}`;
    }
  }

  // Biomi naturali HANNO PRIORITA' su Lazzate
  function pickZoneFromOsmElements(elements, nominatimData, isLazzate) {
    const has = (fn) => elements.some(el => el.tags && fn(el.tags));
    if (has(t => t.leisure === 'nature_reserve' || t.boundary === 'protected_area')) return 'oasi';
    if (has(t => t.natural === 'wetland' || Boolean(t.wetland))) return 'palude';
    if (has(t => t.natural === 'water' || ['lake', 'pond', 'reservoir'].includes(t.water))) return 'lago';
    if (has(t => ['river', 'stream', 'canal'].includes(t.waterway))) return 'fiume';
    if (has(t => ['coastline', 'beach', 'bay'].includes(t.natural))) return 'mare';
    if (has(t => ['peak', 'cliff', 'glacier', 'ridge', 'bare_rock'].includes(t.natural) || t.mountain_pass === 'yes')) return 'montagna';
    if (has(t => t.natural === 'wood' || t.landuse === 'forest' || /bosco|foresta/i.test(t.name || ''))) return 'bosco';
    if (has(t => ['park', 'garden'].includes(t.leisure))) return 'parco';
    if (has(t => ['castle', 'ruins', 'monument'].includes(t.historic) || t.tourism === 'museum')) return 'storico';
    if (has(t => t.railway === 'station' || t.amenity === 'ferry_terminal')) return 'stazione';
    if (has(t => ['mall', 'supermarket'].includes(t.shop))) return 'negozio';

    if (isLazzate) return 'casa';

    if (has(t => ['farmland', 'meadow', 'vineyard', 'orchard'].includes(t.landuse) || ['heath', 'grassland'].includes(t.natural))) return 'campagna';

    const addr = nominatimData?.address || {};
    if (has(t => ['commercial', 'retail'].includes(t.landuse)) || addr.city) return 'citta';
    if (has(t => t.landuse === 'residential') || addr.town || addr.village) return 'paese';

    const hour = new Date().getHours();
    return (hour >= 20 || hour < 6) ? 'percorso_notte' : 'percorso_giorno';
  }

  async function scanLocation(force = false) {
    if (!isRadioOn || isScanning) return;
    if (manualZoneKey) return;
    if (!('geolocation' in navigator)) {
      if (zoneTitle) zoneTitle.textContent = 'GPS non supportato';
      return;
    }

    isScanning = true;
    if (trackName) trackName.textContent = 'Scansione GPS...';

    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;

        if (!force && lastLat !== null && distanceMeters(lastLat, lastLon, lat, lon) < MIN_MOVE_METERS) {
          const z = ZONES[currentZoneKey];
          if (z && trackName) trackName.textContent = `♪ ${z.file}`;
          isScanning = false;
          return;
        }
        lastLat = lat;
        lastLon = lon;

        if (trackName) trackName.textContent = 'Analisi zona e bioma...';

        const ovQuery = `[out:json][timeout:5];nwr(around:180,${lat},${lon})[~"^(natural|waterway|landuse|leisure|historic|railway|shop)$"~"."];out tags 25;`;

        const [nomRes, elements] = await Promise.all([
          fetchWithTimeout(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=14`, {}, 4500)
            .then(r => r.ok ? r.json() : null).catch(() => null),
          (async () => {
            for (const ep of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
              try {
                const r = await fetchWithTimeout(ep, { method: 'POST', body: 'data=' + encodeURIComponent(ovQuery) }, 5000);
                if (r.ok) {
                  const j = await r.json();
                  return j.elements || [];
                }
              } catch (_) {}
            }
            return [];
          })()
        ]);

        const addr = nomRes?.address || {};
        const placeName = addr.village || addr.town || addr.city || addr.municipality || addr.suburb || '';
        const allAddrText = Object.values(addr).join(' ').toLowerCase();
        const isLazzate = allAddrText.includes('lazzate');

        const zoneKey = pickZoneFromOsmElements(elements, nomRes, isLazzate);
        if (zoneKey !== currentZoneKey) {
          await switchZone(zoneKey, placeName);
        } else {
          const z = ZONES[currentZoneKey];
          if (z && trackName) trackName.textContent = `♪ ${z.file}`;
        }
      } catch (_) {
        if (trackName) trackName.textContent = 'Rete lenta, riprovo tra 20s';
      } finally {
        isScanning = false;
      }
    }, (err) => {
      if (zoneTitle) zoneTitle.textContent = 'GPS non attivo';
      if (trackName) trackName.textContent = `Codice ${err.code}`;
      isScanning = false;
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 });
  }

  let wakeLock = null;

  async function setWakeLock(enable) {
    if (!('wakeLock' in navigator)) return;
    try {
      if (enable && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
      } else if (!enable && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (_) {}
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isRadioOn) setWakeLock(true);
  });

  if (powerBtn) {
    powerBtn.onclick = () => {
      isRadioOn = !isRadioOn;
      if (isRadioOn) {
        unlockRadioAudioForIOS();
        powerBtn.textContent = '■ Spegni Radio';
        powerBtn.classList.add('active');
        if (liveBadge) { liveBadge.textContent = 'SCAN'; liveBadge.classList.add('live'); }
        if (manualZoneKey) {
          switchZone(manualZoneKey, 'Manuale');
        } else {
          scanLocation(true);
        }
        scanTimer = setInterval(() => scanLocation(false), RESCAN_INTERVAL_MS);
      } else {
        powerBtn.textContent = '♪ Accendi Radio';
        powerBtn.classList.remove('active');
        if (liveBadge) { liveBadge.textContent = 'STANDBY'; liveBadge.classList.remove('live'); }
        clearInterval(scanTimer);
        scanTimer = null;
        bgm.pause();
        currentZoneKey = null;
        lastLat = null;
        lastLon = null;
        if (zoneTitle) zoneTitle.textContent = 'Radio in pausa';
        if (trackName) trackName.textContent = '---';
      }
    };
  }
  if (rescanBtn) {
    rescanBtn.onclick = () => {
      if (isIOS && manualZoneKey) {
        applyTunerStep(0, true);
        return;
      }
      if (isRadioOn) scanLocation(true);
    };
  }
})();
