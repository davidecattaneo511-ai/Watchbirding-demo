'use strict';

/* === PROGRAMMA DELL'USCITA: SCELTA USCITA + METEO + HOTSPOT & TAPPE === */
(function initWatchBirdingUscita() {
  const section = document.getElementById('wbViewUscita');
  const statusEl = document.getElementById('wbTripStatus');
  const meteoEl = document.getElementById('wbTripMeteo');
  const planListEl = document.getElementById('wbTripPlanList');
  const planSummaryEl = document.getElementById('wbTripPlanSummary');
  const gmapsRouteBtn = document.getElementById('wbTripGmapsBtn');
  const autoBuildBtn = document.getElementById('wbTripAutoBtn');
  const clearPlanBtn = document.getElementById('wbTripClearBtn');
  const refreshBtn = document.getElementById('wbTripRefreshBtn');
  const spotsListEl = document.getElementById('wbTripSpotsList');

  if (!section || !planListEl || !spotsListEl) return;

  const TRIP_STORAGE_LS = 'wb_trip_planner_v1';

  const SLOTS = {
    alba:       { label: 'Alba (06:00–09:00)', startMin: 6 * 60, durMin: 180, stayPerStop: 55, targetHour: 7, hint: 'Ideale per canneti, passeriformi in canto e limicoli.' },
    mattina:    { label: 'Mattina (08:30–12:30)', startMin: 8 * 60 + 30, durMin: 240, stayPerStop: 65, targetHour: 10, hint: 'Ottima finestra mista: boschi/umide presto, termiche dalle 10:30.' },
    pomeriggio: { label: 'Pomeriggio (14:30–17:30)', startMin: 14 * 60 + 30, durMin: 180, stayPerStop: 55, targetHour: 15, hint: 'Buona per rapaci in termica e spostamenti verso i posatoi.' },
    tramonto:   { label: 'Tramonto (17:00–20:00)', startMin: 17 * 60, durMin: 180, stayPerStop: 55, targetHour: 18, hint: 'Ottima per dormitori di ardeidi, anatidi e strigiformi crepuscolari.' },
    giornata:   { label: 'Giornata intera (07:00–17:00)', startMin: 7 * 60, durMin: 600, stayPerStop: 95, targetHour: 10, hint: 'Giro completo su 3–4 hotspot diversi per massimizzare i lifer.' }
  };

  let tripDay = 'weekend'; // 'oggi' | 'domani' | 'weekend'
  let tripSlot = 'alba';   // 'alba' | 'mattina' | 'pomeriggio' | 'tramonto' | 'giornata'
  let radiusKm = 50;       // 25 | 50 | 80
  let goalMode = 'target_lifer'; // 'target_lifer' | 'target' | 'rare' | 'all'
  let userPos = { lat: 45.673, lon: 9.082 };
  let suggestedSpots = [];
  let plannedStops = [];
  let meteoSummary = null;
  let hasLoaded = false;
  let isLoading = false;

  try {
    const savedCoords = JSON.parse(localStorage.getItem('wb_last_coords_v1') || 'null');
    if (savedCoords && Number.isFinite(savedCoords.lat) && Number.isFinite(savedCoords.lon)) {
      userPos = { lat: savedCoords.lat, lon: savedCoords.lon };
    }
    const savedTrip = JSON.parse(localStorage.getItem(TRIP_STORAGE_LS) || 'null');
    if (savedTrip) {
      if (['oggi', 'domani', 'weekend'].includes(savedTrip.tripDay)) tripDay = savedTrip.tripDay;
      if (SLOTS[savedTrip.tripSlot]) tripSlot = savedTrip.tripSlot;
      if ([25, 50, 80].includes(Number(savedTrip.radiusKm))) radiusKm = Number(savedTrip.radiusKm);
      if (['target_lifer', 'target', 'rare', 'all'].includes(savedTrip.goalMode)) goalMode = savedTrip.goalMode;
      if (Array.isArray(savedTrip.plannedStops)) plannedStops = savedTrip.plannedStops;
    }
  } catch (_) {}

  function saveTripState() {
    try {
      localStorage.setItem(TRIP_STORAGE_LS, JSON.stringify({
        tripDay, tripSlot, radiusKm, goalMode, plannedStops
      }));
    } catch (_) {}
  }

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? '');
  }

  function distKm(lat1, lon1, lat2, lon2) {
    if (typeof wbHaversineKm === 'function') return wbHaversineKm(lat1, lon1, lat2, lon2);
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function driveMin(km) {
    return Math.max(5, Math.round(((km * 1.25) / 52) * 60));
  }

  function fmtClock(totalMin) {
    const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
    const hh = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function resolveTargetDateIso() {
    const now = new Date();
    if (tripDay === 'oggi') return now.toISOString().slice(0, 10);
    if (tripDay === 'domani') return new Date(now.getTime() + 86400000).toISOString().slice(0, 10);
    // Prossimo sabato (o oggi se sabato/domenica)
    const day = now.getDay(); // 0 dom .. 6 sab
    const delta = (day === 6 || day === 0) ? 0 : (6 - day);
    return new Date(now.getTime() + delta * 86400000).toISOString().slice(0, 10);
  }

  async function fetchMeteo(lat, lon) {
    const targetIso = resolveTargetDateIso();
    const slot = SLOTS[tripSlot] || SLOTS.alba;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=temperature_2m,precipitation_probability,wind_speed_10m,cloud_cover&timezone=auto&forecast_days=7`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const times = data?.hourly?.time || [];
      const targetStamp = `${targetIso}T${String(slot.targetHour).padStart(2, '0')}:00`;
      const idx = times.indexOf(targetStamp);
      if (idx < 0) return null;
      const temp = Math.round(data.hourly.temperature_2m[idx]);
      const rain = Math.round(data.hourly.precipitation_probability[idx] || 0);
      const wind = Math.round(data.hourly.wind_speed_10m[idx] || 0);
      const clouds = Math.round(data.hourly.cloud_cover[idx] || 0);

      let advice = 'Condizioni equilibrate per osservazione e ascolto.';
      if (rain >= 50) advice = 'Rischio pioggia elevato: privilegia capanni coperti o osservazione da auto.';
      else if (wind >= 22) advice = 'Vento teso: uccelli più riparati; evita creste esposte, ottimo per zone riparate.';
      else if (wind <= 10 && rain < 25) advice = 'Vento debole e cielo favorevole: ottimo per ascolto canti e passeriformi.';

      return { date: targetIso, temp, rain, wind, clouds, advice };
    } catch (_) {
      return null;
    }
  }

  function classifySpecies(sci, codeHint, commonName, isNotable) {
    const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
    const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();
    const k = typeof normSci === 'function' ? normSci(sci) : String(sci || '').toLowerCase();
    const sp = (codeHint && typeof getSpeciesByCode === 'function' ? getSpeciesByCode(codeHint) : null) ||
      (sci && typeof findSpeciesBySci === 'function' ? findSpeciesBySci(sci) : null);

    const itName = sp?.it || commonName || sci;
    const isTarget = targetSet.has(k);
    const isLifer = !seenSet.has(k);
    const fen = String(sp?.fenologia || '');
    const rar = String(sp?.rarity || '');
    const isRare = Boolean(isNotable) || /leggendari|tier\s*[234]|accidentale|extra-regionale|raro|rarità/i.test(`${rar} ${fen}`);
    const isMigratory = !/^sb$/i.test(fen) && /\b(m|w|b)\b|estiv|migr|svern|accidentale/i.test(fen);
    return { key: k, name: itName, code: sp?.code || codeHint || '', isTarget, isLifer, isRare, isMigratory };
  }

  async function fetchSuggestedSpots() {
    const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
    const ebDist = Math.min(50, radiusKm);
    const d7 = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

    const clusters = new Map();

    const addSpotObs = ({ idHint, name, lat, lon, isHotspot, obsSpecies, obsDate }) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const d = distKm(userPos.lat, userPos.lon, lat, lon);
      if (d > radiusKm) return;

      // Raggruppa per locId (hotspot) oppure cella ~2.2 km per aggregare osservazioni nello stesso spot
      const key = idHint || `${lat.toFixed(2)},${lon.toFixed(2)}`;
      let c = clusters.get(key);
      if (!c) {
        c = {
          id: key,
          name: name || 'Spot naturalistico',
          lat,
          lon,
          distKm: d,
          isHotspot: Boolean(isHotspot),
          speciesMap: new Map(),
          obsCount: 0,
          latestDate: obsDate || ''
        };
        clusters.set(key, c);
      } else {
        if (isHotspot) c.isHotspot = true;
        if (name && name.length > c.name.length && c.name === 'Spot naturalistico') c.name = name;
        if (obsDate && obsDate > c.latestDate) c.latestDate = obsDate;
      }

      if (obsSpecies) {
        c.obsCount += 1;
        const prev = c.speciesMap.get(obsSpecies.key);
        if (!prev || (obsSpecies.isRare && !prev.isRare)) {
          c.speciesMap.set(obsSpecies.key, obsSpecies);
        }
      }
    };

    const tasks = [];

    if (ebirdKey && navigator.onLine) {
      const hdrs = { 'X-eBirdApiToken': ebirdKey };
      // 1) Hotspot ufficiali eBird entro raggio
      tasks.push(
        fetch(`https://api.ebird.org/v2/ref/hotspot/geo?lat=${userPos.lat}&lng=${userPos.lon}&dist=${ebDist}&back=14&fmt=json`, { headers: hdrs })
          .then(r => (r.ok ? r.json() : []))
          .then(arr => {
            if (!Array.isArray(arr)) return;
            arr.slice(0, 45).forEach(h => addSpotObs({
              idHint: h.locId,
              name: h.locName,
              lat: Number(h.lat),
              lon: Number(h.lng),
              isHotspot: true,
              obsDate: String(h.latestObsDt || '').slice(0, 10)
            }));
          })
          .catch(() => {})
      );
      // 2) Segnalazioni recenti e notable eBird
      for (const isNot of [true, false]) {
        const ep = isNot ? '/notable' : '';
        const extra = isNot ? '&detail=full' : '&maxResults=160';
        tasks.push(
          fetch(`https://api.ebird.org/v2/data/obs/geo/recent${ep}?lat=${userPos.lat}&lng=${userPos.lon}&dist=${ebDist}&back=7${extra}`, { headers: hdrs })
            .then(r => (r.ok ? r.json() : []))
            .then(arr => {
              if (!Array.isArray(arr)) return;
              arr.forEach(o => addSpotObs({
                idHint: o.locId || '',
                name: o.locName,
                lat: Number(o.lat),
                lon: Number(o.lng),
                isHotspot: Boolean(o.locId && String(o.locId).startsWith('L')),
                obsDate: String(o.obsDt || '').slice(0, 10),
                obsSpecies: classifySpecies(o.sciName, o.speciesCode, o.comName, isNot)
              }));
            })
            .catch(() => {})
        );
      }
    }

    // 3) iNaturalist ultimi 7 giorni (sempre attivo anche senza API key eBird)
    if (navigator.onLine) {
      tasks.push(
        fetch(`https://api.inaturalist.org/v1/observations?lat=${userPos.lat.toFixed(4)}&lng=${userPos.lon.toFixed(4)}&radius=${radiusKm}&d1=${d7}&iconic_taxa=Aves&per_page=100&order_by=observed_at&order=desc`)
          .then(r => (r.ok ? r.json() : null))
          .then(json => {
            (json?.results || []).forEach(obs => {
              const coords = obs?.geojson?.coordinates;
              if (!Array.isArray(coords) || coords.length < 2) return;
              const lon = Number(coords[0]);
              const lat = Number(coords[1]);
              const sci = obs?.taxon?.name || '';
              if (!sci) return;
              addSpotObs({
                idHint: '',
                name: obs.place_guess || 'Area avvistamenti iNaturalist',
                lat,
                lon,
                isHotspot: false,
                obsDate: obs.observed_on || '',
                obsSpecies: classifySpecies(sci, '', obs?.taxon?.preferred_common_name || '', false)
              });
            });
          })
          .catch(() => {})
      );
    }

    await Promise.all(tasks);

    const spots = Array.from(clusters.values()).map(c => {
      const species = Array.from(c.speciesMap.values());
      const targets = species.filter(s => s.isTarget);
      const lifers = species.filter(s => s.isLifer);
      const rares = species.filter(s => s.isRare);
      const migs = species.filter(s => s.isMigratory);

      const score =
        targets.length * 180 +
        rares.length * 95 +
        lifers.length * 45 +
        migs.length * 15 +
        (c.isHotspot ? 30 : 0) +
        Math.min(30, species.length * 3) +
        Math.max(0, 25 - c.distKm * 0.35);

      return {
        id: c.id,
        name: c.name,
        lat: c.lat,
        lon: c.lon,
        distKm: c.distKm,
        isHotspot: c.isHotspot,
        speciesTotal: species.length,
        targets,
        rares,
        lifers,
        latestDate: c.latestDate,
        score
      };
    });

    const filtered = spots.filter(sp => {
      if (goalMode === 'target') return sp.targets.length > 0;
      if (goalMode === 'rare') return sp.rares.length > 0 || sp.targets.length > 0;
      if (goalMode === 'target_lifer') return sp.targets.length > 0 || sp.lifers.length > 0 || sp.rares.length > 0 || sp.isHotspot;
      return true;
    });

    filtered.sort((a, b) => b.score - a.score || a.distKm - b.distKm);
    return filtered.slice(0, 20);
  }

  function renderMeteo() {
    if (!meteoEl) return;
    const slot = SLOTS[tripSlot] || SLOTS.alba;
    if (!meteoSummary) {
      meteoEl.innerHTML = `
        <div>
          <strong>${esc(slot.label)}</strong>
          <div style="opacity:.78;margin-top:2px;">${esc(slot.hint)}</div>
        </div>
      `;
      return;
    }
    meteoEl.innerHTML = `
      <div>
        <strong>Meteo ${esc(meteoSummary.date)} · ${esc(slot.label)}</strong>
        <div style="margin-top:2px;">🌡️ ${meteoSummary.temp}°C · 💨 Vento ${meteoSummary.wind} km/h · ☁️ Nuvole ${meteoSummary.clouds}% · 🌧️ Pioggia ${meteoSummary.rain}%</div>
        <div style="opacity:.82;margin-top:2px;">${esc(meteoSummary.advice)}</div>
      </div>
    `;
  }

  function renderPlannedStops() {
    const slot = SLOTS[tripSlot] || SLOTS.alba;
    let curMin = slot.startMin;
    let prevLat = userPos.lat;
    let prevLon = userPos.lon;
    let totalKm = 0;

    if (!plannedStops.length) {
      if (planSummaryEl) planSummaryEl.textContent = 'Nessuna tappa scelta: aggiungi uno spot suggerito qui sotto o premi Auto-componi.';
      if (gmapsRouteBtn) gmapsRouteBtn.classList.add('hidden');
      planListEl.innerHTML = `
        <div style="font-size:12px;opacity:.72;padding:8px 2px;">
          Scegli gli hotspot qui sotto con <strong>+ Aggiungi tappa</strong> oppure usa <strong>✨ Auto-componi 3 tappe</strong>.
        </div>
      `;
      return;
    }

    const cardsHtml = plannedStops.map((stop, idx) => {
      const legKm = distKm(prevLat, prevLon, stop.lat, stop.lon);
      totalKm += legKm;
      const legDrive = driveMin(legKm);
      curMin += legDrive;
      const arrTime = fmtClock(curMin);
      const depTime = fmtClock(curMin + slot.stayPerStop);
      curMin += slot.stayPerStop;
      prevLat = stop.lat;
      prevLon = stop.lon;

      const stopMaps = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat.toFixed(6)},${stop.lon.toFixed(6)}`;
      return `
        <div class="wb-trip-card">
          <div class="wb-trip-card-num">${idx + 1}</div>
          <div class="wb-trip-card-body">
            <div class="wb-trip-card-title">${esc(stop.name)}</div>
            <div class="wb-trip-card-meta">
              🕐 <strong>${arrTime} – ${depTime}</strong> (${slot.stayPerStop} min sul posto) · 🚗 ${Math.round(legKm)} km (~${legDrive} min dalla tappa prec.)
            </div>
            ${renderSpotTags(stop)}
          </div>
          <div class="wb-trip-card-btns">
            <div style="display:flex;gap:4px;">
              <button type="button" class="wb-trip-btn" data-stop-up="${idx}" ${idx === 0 ? 'disabled style="opacity:.4;"' : ''}>↑</button>
              <button type="button" class="wb-trip-btn" data-stop-down="${idx}" ${idx === plannedStops.length - 1 ? 'disabled style="opacity:.4;"' : ''}>↓</button>
              <button type="button" class="wb-trip-btn" data-stop-del="${idx}">✕</button>
            </div>
            <a class="wb-trip-btn" href="${stopMaps}" target="_blank" rel="noopener noreferrer">🗺️ Tappa</a>
          </div>
        </div>
      `;
    }).join('');

    planListEl.innerHTML = cardsHtml;
    if (planSummaryEl) {
      planSummaryEl.textContent = `${plannedStops.length} tappe · ~${Math.round(totalKm)} km totali · Fine stimata alle ${fmtClock(curMin)}`;
    }

    if (gmapsRouteBtn) {
      const origin = `${userPos.lat.toFixed(6)},${userPos.lon.toFixed(6)}`;
      const last = plannedStops[plannedStops.length - 1];
      const dest = `${last.lat.toFixed(6)},${last.lon.toFixed(6)}`;
      const mids = plannedStops.slice(0, -1).map(s => `${s.lat.toFixed(6)},${s.lon.toFixed(6)}`).join('|');
      const routeUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}${mids ? `&waypoints=${encodeURIComponent(mids)}` : ''}&travelmode=driving`;
      gmapsRouteBtn.href = routeUrl;
      gmapsRouteBtn.classList.remove('hidden');
    }

    planListEl.querySelectorAll('[data-stop-up]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.getAttribute('data-stop-up'));
        if (i > 0) {
          [plannedStops[i - 1], plannedStops[i]] = [plannedStops[i], plannedStops[i - 1]];
          saveTripState();
          renderPlannedStops();
        }
      };
    });
    planListEl.querySelectorAll('[data-stop-down]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.getAttribute('data-stop-down'));
        if (i < plannedStops.length - 1) {
          [plannedStops[i], plannedStops[i + 1]] = [plannedStops[i + 1], plannedStops[i]];
          saveTripState();
          renderPlannedStops();
        }
      };
    });
    planListEl.querySelectorAll('[data-stop-del]').forEach(b => {
      b.onclick = () => {
        const i = Number(b.getAttribute('data-stop-del'));
        plannedStops.splice(i, 1);
        saveTripState();
        renderAllTripUI();
      };
    });
  }

  function renderSpotTags(spot) {
    const tags = [];
    (spot.targets || []).slice(0, 3).forEach(t => tags.push(`<span class="wb-trip-tag is-target">⭐ ${esc(t.name)}</span>`));
    (spot.rares || []).slice(0, 2).forEach(r => tags.push(`<span class="wb-trip-tag is-rare">◆ ${esc(r.name)}</span>`));
    (spot.lifers || []).filter(l => !l.isTarget && !l.isRare).slice(0, 3).forEach(l => tags.push(`<span class="wb-trip-tag is-lifer">🆕 ${esc(l.name)}</span>`));
    if (spot.isHotspot) tags.push(`<span class="wb-trip-tag">🔥 Hotspot eBird</span>`);
    if (spot.speciesTotal) tags.push(`<span class="wb-trip-tag">${spot.speciesTotal} sp. recenti</span>`);
    return tags.length ? `<div class="wb-trip-tags">${tags.join('')}</div>` : '';
  }

  function renderSuggestedSpots() {
    if (!suggestedSpots.length) {
      spotsListEl.innerHTML = `
        <div style="font-size:12px;opacity:.72;text-align:center;padding:18px 8px;">
          Nessuno spot trovato con questi filtri entro ${radiusKm} km. Prova ad allargare il raggio o scegliere "Tutti gli hotspot".
        </div>
      `;
      return;
    }

    const plannedIds = new Set(plannedStops.map(s => s.id));
    spotsListEl.innerHTML = suggestedSpots.map(spot => {
      const inPlan = plannedIds.has(spot.id);
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${spot.lat.toFixed(6)},${spot.lon.toFixed(6)}`;
      return `
        <div class="wb-trip-card">
          <div class="wb-trip-card-body">
            <div class="wb-trip-card-title">${esc(spot.name)}</div>
            <div class="wb-trip-card-meta">
              📍 ${Math.round(spot.distKm)} km (~${driveMin(spot.distKm)} min da te)${spot.latestDate ? ` · ultima seg. ${esc(spot.latestDate)}` : ''}
            </div>
            ${renderSpotTags(spot)}
          </div>
          <div class="wb-trip-card-btns">
            <button type="button" class="wb-trip-btn ${inPlan ? '' : 'primary'}" data-trip-add="${esc(spot.id)}">
              ${inPlan ? '✓ In programma' : '+ Aggiungi tappa'}
            </button>
            <a class="wb-trip-btn" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">🗺️ Spot</a>
          </div>
        </div>
      `;
    }).join('');

    spotsListEl.querySelectorAll('[data-trip-add]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.getAttribute('data-trip-add');
        const spot = suggestedSpots.find(s => s.id === id);
        if (!spot) return;
        const existsIdx = plannedStops.findIndex(s => s.id === id);
        if (existsIdx >= 0) {
          plannedStops.splice(existsIdx, 1);
        } else {
          plannedStops.push({
            id: spot.id,
            name: spot.name,
            lat: spot.lat,
            lon: spot.lon,
            isHotspot: spot.isHotspot,
            speciesTotal: spot.speciesTotal,
            targets: spot.targets,
            rares: spot.rares,
            lifers: spot.lifers
          });
        }
        saveTripState();
        renderAllTripUI();
      };
    });
  }

  function renderAllTripUI() {
    document.querySelectorAll('[data-trip-day]').forEach(b => b.classList.toggle('active', b.getAttribute('data-trip-day') === tripDay));
    document.querySelectorAll('[data-trip-slot]').forEach(b => b.classList.toggle('active', b.getAttribute('data-trip-slot') === tripSlot));
    document.querySelectorAll('[data-trip-radius]').forEach(b => b.classList.toggle('active', Number(b.getAttribute('data-trip-radius')) === radiusKm));
    document.querySelectorAll('[data-trip-goal]').forEach(b => b.classList.toggle('active', b.getAttribute('data-trip-goal') === goalMode));

    renderMeteo();
    renderPlannedStops();
    renderSuggestedSpots();
  }

  function autoComposeTrip() {
    if (!suggestedSpots.length) {
      if (typeof showToast === 'function') showToast('Attendi il caricamento degli spot o allarga il raggio');
      return;
    }
    const maxStops = tripSlot === 'giornata' ? 4 : 3;
    // Prendi i migliori spot distanziati almeno 2 km tra loro
    const pool = [];
    for (const sp of suggestedSpots) {
      if (pool.every(p => distKm(p.lat, p.lon, sp.lat, sp.lon) >= 2)) {
        pool.push(sp);
      }
      if (pool.length >= maxStops) break;
    }
    // Ordina per percorso più corto (nearest-neighbor partendo da userPos)
    const ordered = [];
    let curLat = userPos.lat;
    let curLon = userPos.lon;
    const rem = pool.slice();
    while (rem.length) {
      rem.sort((a, b) => distKm(curLat, curLon, a.lat, a.lon) - distKm(curLat, curLon, b.lat, b.lon));
      const next = rem.shift();
      ordered.push({
        id: next.id,
        name: next.name,
        lat: next.lat,
        lon: next.lon,
        isHotspot: next.isHotspot,
        speciesTotal: next.speciesTotal,
        targets: next.targets,
        rares: next.rares,
        lifers: next.lifers
      });
      curLat = next.lat;
      curLon = next.lon;
    }
    plannedStops = ordered;
    saveTripState();
    renderAllTripUI();
    if (typeof showToast === 'function') showToast(`Itinerario pronto con ${ordered.length} tappe!`);
  }

  async function refreshTripData() {
    if (isLoading) return;
    isLoading = true;
    if (statusEl) statusEl.textContent = `Ricerca hotspot e meteo entro ${radiusKm} km...`;

    if ('geolocation' in navigator) {
      await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          p => {
            userPos = { lat: p.coords.latitude, lon: p.coords.longitude };
            try { localStorage.setItem('wb_last_coords_v1', JSON.stringify(userPos)); } catch (_) {}
            resolve();
          },
          () => resolve(),
          { enableHighAccuracy: false, timeout: 3500, maximumAge: 300000 }
        );
      });
    }

    try {
      const [spots, meteo] = await Promise.all([
        fetchSuggestedSpots(),
        fetchMeteo(userPos.lat, userPos.lon)
      ]);
      suggestedSpots = spots;
      meteoSummary = meteo;
      hasLoaded = true;
      if (statusEl) statusEl.textContent = `${spots.length} spot suggeriti entro ${radiusKm} km · ${SLOTS[tripSlot].label}`;
      renderAllTripUI();
    } finally {
      isLoading = false;
    }
  }

  document.querySelectorAll('[data-trip-day]').forEach(btn => {
    btn.onclick = () => {
      tripDay = btn.getAttribute('data-trip-day') || 'weekend';
      saveTripState();
      refreshTripData();
    };
  });
  document.querySelectorAll('[data-trip-slot]').forEach(btn => {
    btn.onclick = () => {
      tripSlot = btn.getAttribute('data-trip-slot') || 'alba';
      saveTripState();
      refreshTripData();
    };
  });
  document.querySelectorAll('[data-trip-radius]').forEach(btn => {
    btn.onclick = () => {
      radiusKm = Number(btn.getAttribute('data-trip-radius')) || 50;
      saveTripState();
      refreshTripData();
    };
  });
  document.querySelectorAll('[data-trip-goal]').forEach(btn => {
    btn.onclick = () => {
      goalMode = btn.getAttribute('data-trip-goal') || 'target_lifer';
      saveTripState();
      refreshTripData();
    };
  });

  if (autoBuildBtn) autoBuildBtn.onclick = autoComposeTrip;
  if (clearPlanBtn) {
    clearPlanBtn.onclick = () => {
      plannedStops = [];
      saveTripState();
      renderAllTripUI();
    };
  }
  if (refreshBtn) refreshBtn.onclick = refreshTripData;

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active')) {
      if (!hasLoaded) refreshTripData();
      else renderAllTripUI();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:targets-updated', () => {
    if (section.classList.contains('active')) refreshTripData();
    else hasLoaded = false;
  });
  window.addEventListener('wb:lifelist-updated', () => {
    if (section.classList.contains('active')) refreshTripData();
    else hasLoaded = false;
  });

  renderAllTripUI();
})();
