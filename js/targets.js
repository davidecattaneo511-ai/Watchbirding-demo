'use strict';

/* === SPECIE TARGET & REPORT DETTAGLIATO SUL CAMPO === */
(function initWatchBirdingTargets() {
  const MODAL_ID = 'wbTargetReportModal';
  let activeReportSp = null;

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

  function buildTimingAdvice(sp) {
    const grp = `${sp.group || ''} ${sp.family || ''} ${sp.order || ''}`.toLowerCase();
    const hab = String(sp.habitat || '').toLowerCase();
    const fen = String(sp.fenologia || '').trim();

    let bestHours = 'Alba (+2h) e ultime 2 ore prima del tramonto';
    let whyHours = 'Massima attività alimentare e vocale con luce radente e poco disturbo.';
    let tactics = [
      'Muoviti lentamente lungo i margini tra habitat diversi (ecotoni), fermandoti 5–10 minuti in ascolto.',
      'Impara prima il richiamo di contatto e il canto tipico: oltre metà delle rilevazioni parte dall’udito.',
      `Controlla gli ambienti tipici della specie: ${sp.habitat || 'zone di alimentazione tranquille'}.`
    ];
    let ethics = [
      'Mantieni distanza di sicurezza senza inseguire l’individuo se mostra segnali di allerta.',
      'Evita il playback durante il periodo riproduttivo (marzo–luglio) e su specie rare o sensibili.'
    ];

    if (/strig|gufo|civett|allocco|assiolo|barbagianni|succiacapr|caprimulg/.test(`${grp} ${sp.it.toLowerCase()}`)) {
      bestHours = 'Crepuscolo (30 min dopo il tramonto) e pre-alba (-60 min)';
      whyHours = 'Picco di attività vocale territoriale e di caccia con vento debole o assente.';
      tactics = [
        'Scegli serate serene e senza vento forte lungo radure, filari o margini boschivi.',
        'Resta fermo in ascolto silenzioso: i posatoi su pali, rami secchi e tetti sono i punti chiave.',
        'Usa la torcia il meno possibile e mai fasci diretti prolungati sugli occhi.'
      ];
      ethics = [
        'Non usare playback vicino a siti di nidificazione o posatoi diurni conosciuti.',
        'Non avvicinarti ai dormitori diurni (es. gufi comuni in inverno): il disturbo causa dispendio energetico.'
      ];
    } else if (/accipitr|aquil|poian|nibbi|falco pecch|biancon|albanell|gipet|grifon|cicon|gru/.test(`${grp} ${sp.it.toLowerCase()}`)) {
      bestHours = '10:00 – 15:30 (ore calde e termiche ascendenti)';
      whyHours = 'I grandi veleggiatori sfruttano le correnti termiche per spostarsi e cacciare.';
      tactics = [
        'Posizionati su crinali, colline o punti panoramici aperti con cielo parzialmente nuvoloso per buon contrasto.',
        'Scansiona lentamente l’orizzonte con il binocolo partendo dalle linee di cresta.',
        'Osserva la silhouette (rapporto ali/coda, diedro, battito d’ali) oltre al piumaggio.'
      ];
      ethics = [
        'Stai ad almeno 300–500 m da pareti o boschi con nidi attivi, soprattutto tra febbraio e luglio.',
        'Non diffondere coordinate esatte di siti riproduttivi sensibili.'
      ];
    } else if (/anat|limicol|caradr|scolopac|arde|airon|garzett|tarabus|rallid|svass|gabbian|stern|cormoran/.test(`${grp} ${hab}`)) {
      bestHours = 'Alba (+2h) e tardo pomeriggio (-2h dal tramonto)';
      whyHours = 'Luce morbida alle spalle, acqua calma e minor disturbo umano su argini e sponde.';
      tactics = [
        'Usa argini, capanni o l’auto come schermo avvicinandoti senza profilarti contro il cielo.',
        'Per canneti e rallidi aspetta immobile ai varchi tra le canne nelle prime ore del giorno.',
        'Scansiona con cannocchiale o zoom i banchi di fango e i margini vegetati partendo dai bordi.'
      ];
      ethics = [
        'Non calpestare i canneti né invadere zone fangose o isolotti dove sostano gli stormi in migrazione.',
        'Se gli individui alzano la testa o si allontanano a nuoto/volo, arretra subito.'
      ];
    } else if (/falco|sparvier|astor|smerigl|ghepp|lodol/.test(`${grp} ${sp.it.toLowerCase()}`)) {
      bestHours = '07:30 – 10:30 e 16:00 – tramonto';
      whyHours = 'Finestre principali di caccia attiva e controllo dei posatoi dominanti.';
      tactics = [
        'Controlla pali isolati, tralicci, cime d’alberi secche e margini di zone umide o campi aperti.',
        'Segui eventuali allarmi dei passeriformi o corvidi: spesso tradiscono la presenza di un rapace.'
      ];
    }

    const monthsHint = [];
    if (/\bSB\b/i.test(fen)) monthsHint.push('Presente tutto l’anno (più contattabile in canto tra feb–giu)');
    if (/\bB\b/i.test(fen)) monthsHint.push('Nidificante / estivo (picco apr–ago)');
    if (/\bM\b/i.test(fen)) monthsHint.push('Di passo migratorio (picchi mar–mag e ago–ott)');
    if (/\bW\b/i.test(fen)) monthsHint.push('Svernante (picco nov–feb)');
    if (/accidentale/i.test(fen)) monthsHint.push('Accidentale / comparsa irregolare (monitora le allerte recenti)');
    if (!monthsHint.length) monthsHint.push(fen || 'Verifica il grafico mensile in scheda');

    return { bestHours, whyHours, monthsText: monthsHint.join(' · '), tactics, ethics };
  }

  async function resolveUserCoords() {
    let coords = { lat: 45.673, lon: 9.082, approx: true };
    try {
      const saved = JSON.parse(localStorage.getItem('wb_last_coords_v1') || 'null');
      if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lon)) {
        coords = { lat: saved.lat, lon: saved.lon, approx: false };
      }
    } catch (_) {}
    if ('geolocation' in navigator) {
      await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          p => {
            coords = { lat: p.coords.latitude, lon: p.coords.longitude, approx: false };
            try { localStorage.setItem('wb_last_coords_v1', JSON.stringify({ lat: coords.lat, lon: coords.lon })); } catch (_) {}
            resolve();
          },
          () => resolve(),
          { enableHighAccuracy: false, timeout: 3000, maximumAge: 300000 }
        );
      });
    }
    return coords;
  }

  async function fetchTargetSpots(sp, coords) {
    const spots = [];
    const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
    const d30 = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const tasks = [];

    if (ebirdKey && sp.code && navigator.onLine) {
      tasks.push(
        fetch(`https://api.ebird.org/v2/data/obs/geo/recent/${encodeURIComponent(sp.code)}?lat=${coords.lat}&lng=${coords.lon}&dist=50&back=30`, {
          headers: { 'X-eBirdApiToken': ebirdKey }
        })
          .then(r => (r.ok ? r.json() : []))
          .then(arr => {
            if (!Array.isArray(arr)) return;
            arr.forEach(o => {
              const lat = Number(o.lat);
              const lon = Number(o.lng);
              if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
              spots.push({
                loc: o.locName || 'Località eBird',
                date: String(o.obsDt || '').slice(0, 16),
                lat,
                lon,
                dist: distKm(coords.lat, coords.lon, lat, lon),
                count: Number(o.howMany) || 1,
                source: 'eBird'
              });
            });
          })
          .catch(() => {})
      );
    }

    if (sp.sci && navigator.onLine) {
      const qSci = encodeURIComponent(sp.sci);
      tasks.push(
        fetch(`https://api.inaturalist.org/v1/observations?taxon_name=${qSci}&lat=${coords.lat.toFixed(4)}&lng=${coords.lon.toFixed(4)}&radius=80&d1=${d30}&per_page=20&order_by=observed_at&order=desc`)
          .then(r => (r.ok ? r.json() : null))
          .then(json => {
            const rows = Array.isArray(json?.results) ? json.results : [];
            rows.forEach(obs => {
              const c = obs?.geojson?.coordinates;
              if (!Array.isArray(c) || c.length < 2) return;
              const lon = Number(c[0]);
              const lat = Number(c[1]);
              if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
              spots.push({
                loc: obs.place_guess || 'Osservazione iNaturalist',
                date: obs.observed_on || '',
                lat,
                lon,
                dist: distKm(coords.lat, coords.lon, lat, lon),
                count: 1,
                source: 'iNat'
              });
            });
          })
          .catch(() => {})
      );
    }

    await Promise.all(tasks);

    // Fallback ultimi 180 giorni entro 150 km se non ci sono segnalazioni recenti entro 80 km
    if (spots.length === 0 && sp.sci && navigator.onLine) {
      try {
        const d180 = new Date(Date.now() - 180 * 86400000).toISOString().slice(0, 10);
        const res = await fetch(`https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(sp.sci)}&lat=${coords.lat.toFixed(4)}&lng=${coords.lon.toFixed(4)}&radius=150&d1=${d180}&per_page=10&order_by=observed_at&order=desc`);
        if (res.ok) {
          const json = await res.json();
          (json?.results || []).forEach(obs => {
            const c = obs?.geojson?.coordinates;
            if (!Array.isArray(c) || c.length < 2) return;
            const lon = Number(c[0]);
            const lat = Number(c[1]);
            spots.push({
              loc: obs.place_guess || 'Area iNaturalist (6 mesi)',
              date: obs.observed_on || '',
              lat,
              lon,
              dist: distKm(coords.lat, coords.lon, lat, lon),
              count: 1,
              source: 'iNat 6m'
            });
          });
        }
      } catch (_) {}
    }

    // Deduplica per località vicina
    const byLoc = new Map();
    spots.sort((a, b) => a.dist - b.dist || String(b.date).localeCompare(String(a.date)));
    for (const s of spots) {
      const key = `${s.lat.toFixed(2)},${s.lon.toFixed(2)}`;
      const prev = byLoc.get(key);
      if (!prev) {
        byLoc.set(key, { ...s, hits: 1 });
      } else {
        prev.hits += 1;
        if (s.date > prev.date) prev.date = s.date;
      }
    }
    return Array.from(byLoc.values()).slice(0, 8);
  }

  function ensureModalEl() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.className = 'wb-target-modal hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="wb-target-backdrop" data-target-close="1"></div>
      <div class="wb-target-panel">
        <div class="wb-target-head">
          <div class="wb-target-head-left" id="wbTargetHeadLeft"></div>
          <button type="button" class="pill-outline w-8 h-8 rounded-full flex items-center justify-center shrink-0" data-target-close="1" aria-label="Chiudi report">✕</button>
        </div>
        <div class="wb-target-body" id="wbTargetBody"></div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target && e.target.closest('[data-target-close="1"]')) {
        modal.classList.add('hidden');
      }
    });
    return modal;
  }

  function syncTargetGuideRow(sp) {
    const txt = document.getElementById('wbTargetGuideText');
    const form = document.getElementById('wbTargetGuideForm');
    const pageIn = document.getElementById('wbTargetGuidePageIn');
    const plateIn = document.getElementById('wbTargetGuidePlateIn');
    if (!txt || !sp) return;
    const ref = typeof getGuideRef === 'function'
      ? getGuideRef(sp)
      : { page: '', plate: '', hasRef: false, label: 'Ricca 4ª ed. · pag. —' };
    txt.textContent = ref.label;
    txt.classList.toggle('text-muted-theme', !ref.hasRef);
    if (form) form.classList.add('hidden');
    if (pageIn) pageIn.value = ref.page || '';
    if (plateIn) plateIn.value = ref.plate || '';
  }

  async function openTargetReport(codeOrSp) {
    const sp = typeof codeOrSp === 'string'
      ? (typeof getSpeciesByCode === 'function' ? getSpeciesByCode(codeOrSp) : null) ||
        (typeof findSpeciesBySci === 'function' ? findSpeciesBySci(codeOrSp) : null)
      : codeOrSp;
    if (!sp) return;
    activeReportSp = sp;

    const modal = ensureModalEl();
    const headLeft = document.getElementById('wbTargetHeadLeft');
    const bodyEl = document.getElementById('wbTargetBody');
    const isTarget = typeof isTargetSpecies === 'function' ? isTargetSpecies(sp) : false;
    const isSeen = typeof getSeenSet === 'function' ? getSeenSet().has(normSci(sp.sci)) : false;
    const advice = buildTimingAdvice(sp);
    const thumb = typeof buildStickerImgHTML === 'function' ? buildStickerImgHTML(sp, 'w-14 h-14', '') : '';

    headLeft.innerHTML = `
      <div class="w-14 h-14 rounded-2xl surface-bg border border-theme flex items-center justify-center shrink-0 p-1">${thumb}</div>
      <div class="min-w-0">
        <div class="flex items-center gap-1.5 flex-wrap">
          <span class="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded-full pill-inverted">REPORT TARGET</span>
          ${isSeen ? '<span class="font-mono-tech text-[10px] text-muted-theme">✓ In Life List</span>' : '<span class="font-mono-tech text-[10px] font-bold">★ Lifer mancante</span>'}
        </div>
        <h3 class="text-base font-extrabold leading-tight truncate mt-0.5">${esc(sp.it)}</h3>
        <div class="text-xs italic text-muted-theme truncate">${esc(sp.sci)} · ${esc(sp.group || sp.family || '')}</div>
      </div>
    `;

    bodyEl.innerHTML = `
      <div class="wb-target-actions-row">
        <button type="button" id="wbTargetModalStarBtn" class="${isTarget ? 'pill-inverted' : 'pill-outline'} px-3 py-1.5 rounded-xl text-xs font-semibold">
          ${isTarget ? '★ Specie Target attiva' : '☆ Segna come Target'}
        </button>
        <button type="button" id="wbTargetModalAudioBtn" class="pill-outline px-3 py-1.5 rounded-xl text-xs font-semibold">
          ▶ Ascolta canto/verso
        </button>
        <button type="button" id="wbTargetModalMapBtn" class="pill-outline px-3 py-1.5 rounded-xl text-xs font-semibold">
          ⌖ Apri su Mappa
        </button>
      </div>

      <div class="wb-target-card">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-mono-tech text-[10px] font-bold px-1.5 py-0.5 rounded-md pill-outline shrink-0">GUIDA</span>
            <span id="wbTargetGuideText" class="font-mono-tech text-xs font-semibold truncate">Ricca 4ª ed. · pag. —</span>
          </div>
          <button type="button" id="wbTargetGuideEditBtn" class="pill-outline px-2 py-0.5 rounded-lg font-mono-tech text-[10px] font-semibold shrink-0">✎ Pag.</button>
        </div>
        <form id="wbTargetGuideForm" class="hidden flex items-center gap-1.5 flex-wrap pt-2 mt-2 border-t border-theme">
          <input id="wbTargetGuidePageIn" type="text" inputmode="text" placeholder="Pag. (es. 276)" class="w-24 surface-bg border border-theme rounded-lg px-2 py-1 text-[11px] font-mono-tech focus:outline-none" />
          <input id="wbTargetGuidePlateIn" type="text" inputmode="text" placeholder="Tav. (opz.)" class="w-24 surface-bg border border-theme rounded-lg px-2 py-1 text-[11px] font-mono-tech focus:outline-none" />
          <button type="submit" class="pill-inverted px-2.5 py-1 rounded-lg text-[11px] font-semibold">Salva</button>
          <button type="button" id="wbTargetGuideCancelBtn" class="pill-outline px-2 py-1 rounded-lg text-[11px]">✕</button>
        </form>
      </div>

      <div class="wb-target-card">
        <div class="wb-target-card-title">⌖ Dove trovarla (segnalazioni recenti + habitat)</div>
        <div class="text-xs text-muted-theme mb-2"><strong>Habitat chiave:</strong> ${esc(sp.habitat || 'Vedi scheda habitat')}</div>
        <div id="wbTargetSpotsList" class="text-xs text-muted-theme">Ricerca avvistamenti reali entro 80 km...</div>
      </div>

      <div class="wb-target-card">
        <div class="wb-target-card-title">◷ Quando cercarla (mesi &amp; orari migliori)</div>
        <div class="text-xs leading-relaxed">
          <div><strong>Periodo migliore:</strong> ${esc(advice.monthsText)}</div>
          <div class="mt-1"><strong>Fascia oraria ideale:</strong> <span class="font-semibold">${esc(advice.bestHours)}</span></div>
          <div class="text-muted-theme mt-0.5">${esc(advice.whyHours)}</div>
        </div>
      </div>

      <div class="wb-target-card">
        <div class="wb-target-card-title">◎ Come avvistarla sul campo</div>
        <ul class="wb-target-ul">
          ${advice.tactics.map(t => `<li>${esc(t)}</li>`).join('')}
          ${sp.lengthCm ? `<li>Taglia indicativa: <strong>${esc(sp.lengthCm)} cm</strong>${sp.rarity ? ` · Rarità: <strong>${esc(sp.rarity)}</strong>` : ''}.</li>` : ''}
        </ul>
      </div>

      <div class="wb-target-card">
        <div class="wb-target-card-title">§ Best Practices &amp; Etica</div>
        <ul class="wb-target-ul">
          ${advice.ethics.map(e => `<li>${esc(e)}</li>`).join('')}
        </ul>
      </div>
    `;

    modal.classList.remove('hidden');
    syncTargetGuideRow(sp);

    const guideEditBtn = document.getElementById('wbTargetGuideEditBtn');
    const guideCancelBtn = document.getElementById('wbTargetGuideCancelBtn');
    const guideForm = document.getElementById('wbTargetGuideForm');
    if (guideEditBtn && guideForm) {
      guideEditBtn.onclick = () => {
        const willOpen = guideForm.classList.contains('hidden');
        guideForm.classList.toggle('hidden', !willOpen);
        if (willOpen) {
          const pageIn = document.getElementById('wbTargetGuidePageIn');
          if (pageIn) { pageIn.focus(); pageIn.select(); }
        }
      };
    }
    if (guideCancelBtn && guideForm) {
      guideCancelBtn.onclick = () => guideForm.classList.add('hidden');
    }
    if (guideForm) {
      guideForm.onsubmit = (e) => {
        e.preventDefault();
        if (typeof setGuideRef !== 'function') return;
        const page = document.getElementById('wbTargetGuidePageIn')?.value || '';
        const plate = document.getElementById('wbTargetGuidePlateIn')?.value || '';
        setGuideRef(sp, page, plate);
        guideForm.classList.add('hidden');
        if (typeof showToast === 'function') {
          const ref = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
          showToast(ref && ref.hasRef ? `Salvato: ${ref.label}` : 'Riferimento guida rimosso');
        }
      };
    }

    const starBtn = document.getElementById('wbTargetModalStarBtn');
    if (starBtn) {
      starBtn.onclick = () => {
        if (typeof toggleTargetSpecies !== 'function') return;
        const nowTarget = toggleTargetSpecies(sp);
        starBtn.className = `${nowTarget ? 'pill-inverted' : 'pill-outline'} px-3 py-1.5 rounded-xl text-xs font-semibold`;
        starBtn.textContent = nowTarget ? '★ Specie Target attiva' : '☆ Segna come Target';
        if (typeof showToast === 'function') {
          showToast(nowTarget ? `★ ${sp.it} aggiunta alle Specie Target` : `${sp.it} rimossa dalle Specie Target`);
        }
      };
    }

    const audioBtn = document.getElementById('wbTargetModalAudioBtn');
    if (audioBtn) {
      audioBtn.onclick = () => {
        if (typeof playBirdCry === 'function') playBirdCry(sp);
      };
    }

    const mapBtn = document.getElementById('wbTargetModalMapBtn');
    if (mapBtn) {
      mapBtn.onclick = () => {
        modal.classList.add('hidden');
        if (typeof closeStickerSheet === 'function') closeStickerSheet();
        if (window.wbNav && typeof window.wbNav.setActiveTab === 'function') {
          window.wbNav.setActiveTab('mappa');
          if (window.wbMap && typeof window.wbMap.searchClosestSpeciesOnMap === 'function') {
            setTimeout(() => window.wbMap.searchClosestSpeciesOnMap(sp), 120);
          }
        }
      };
    }

    const spotsEl = document.getElementById('wbTargetSpotsList');
    const coords = await resolveUserCoords();
    const spots = await fetchTargetSpots(sp, coords);
    if (!spotsEl) return;

    if (!spots.length) {
      spotsEl.innerHTML = `<div class="opacity-80">Nessuna segnalazione recente entro 80–150 km negli ultimi mesi. Concentrati sugli habitat adatti negli orari indicati sotto e attiva le Allerte su questa specie.</div>`;
      return;
    }

    spotsEl.innerHTML = spots.map(s => {
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${s.lat.toFixed(6)},${s.lon.toFixed(6)}`;
      const driveMin = Math.max(4, Math.round(((s.dist * 1.25) / 52) * 60));
      return `
        <div class="wb-target-spot-row">
          <div class="min-w-0">
            <div class="font-semibold truncate">${esc(s.loc)}</div>
            <div class="text-[11px] text-muted-theme">${Math.round(s.dist)} km (~${driveMin} min) · ${esc(s.date)} · ${esc(s.source)}${s.hits > 1 ? ` · ${s.hits} seg.` : ''}</div>
          </div>
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="pill-outline px-2 py-1 rounded-lg text-[11px] font-semibold shrink-0">⌖ Mappa ↗</a>
        </div>
      `;
    }).join('');
  }

  function syncSheetTargetButtons(sp) {
    const toggleBtn = document.getElementById('sheetToggleTargetBtn');
    const reportBtn = document.getElementById('sheetTargetReportBtn');
    if (!sp) return;
    const isT = typeof isTargetSpecies === 'function' ? isTargetSpecies(sp) : false;
    if (toggleBtn) {
      toggleBtn.textContent = isT ? '★ Target attiva' : '☆ Specie Target';
      toggleBtn.classList.toggle('pill-inverted', isT);
      toggleBtn.classList.toggle('pill-outline', !isT);
    }
    if (reportBtn) {
      reportBtn.textContent = isT ? '▤ Report Target' : '▤ Dove & Quando trovarla';
    }
  }

  document.getElementById('sheetToggleTargetBtn')?.addEventListener('click', () => {
    const code = typeof state !== 'undefined' ? state.activeSheetCode : null;
    const sp = code && typeof findSpeciesAnywhere === 'function' ? findSpeciesAnywhere(code) : null;
    if (!sp || typeof toggleTargetSpecies !== 'function') return;
    const added = toggleTargetSpecies(sp);
    syncSheetTargetButtons(sp);
    if (typeof showToast === 'function') {
      showToast(added ? `★ ${sp.it} aggiunta alle Specie Target` : `${sp.it} rimossa dalle Specie Target`);
    }
  });

  document.getElementById('sheetTargetReportBtn')?.addEventListener('click', () => {
    const code = typeof state !== 'undefined' ? state.activeSheetCode : null;
    const sp = code && typeof findSpeciesAnywhere === 'function' ? findSpeciesAnywhere(code) : null;
    if (sp) openTargetReport(sp);
  });

  window.addEventListener('wb:sheet-populated', (e) => {
    if (e?.detail?.species) syncSheetTargetButtons(e.detail.species);
  });

  window.addEventListener('wb:targets-updated', () => {
    const code = typeof state !== 'undefined' ? state.activeSheetCode : null;
    const sp = code && typeof findSpeciesAnywhere === 'function' ? findSpeciesAnywhere(code) : null;
    if (sp) syncSheetTargetButtons(sp);
  });

  window.addEventListener('wb:guida-updated', () => {
    const modal = document.getElementById(MODAL_ID);
    if (modal && !modal.classList.contains('hidden') && activeReportSp) {
      syncTargetGuideRow(activeReportSp);
    }
  });

  window.wbTargets = {
    openReport: openTargetReport
  };
})();
