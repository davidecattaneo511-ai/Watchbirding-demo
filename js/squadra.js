'use strict';

/* === SEZIONE SQUADRA (6 SLOT + PICKER LIFE LIST + SCHEDA MEMBRO) === */
(function initWatchBirdingSquadra() {
  const ITALIAN_ORDERS = [
    { key: 'Passeriformes',    label: 'Passeriformi',          mya: 54 },
    { key: 'Psittaciformes',   label: 'Pappagalli',            mya: 54 },
    { key: 'Falconiformes',    label: 'Falchi',                mya: 54 },
    { key: 'Piciformes',       label: 'Picchi',                mya: 50 },
    { key: 'Coraciiformes',    label: 'Martin pesc. e grucc.', mya: 50 },
    { key: 'Bucerotiformes',   label: 'Upupe',                 mya: 52 },
    { key: 'Strigiformes',     label: 'Gufi e civette',        mya: 58 },
    { key: 'Accipitriformes',  label: 'Aquile e poiane',       mya: 58 },
    { key: 'Pelecaniformes',   label: 'Aironi e ibis',         mya: 55 },
    { key: 'Suliformes',       label: 'Cormorani e sule',      mya: 55 },
    { key: 'Ciconiiformes',    label: 'Cicogne',               mya: 55 },
    { key: 'Procellariiformes',label: 'Berte e procellarie',   mya: 58 },
    { key: 'Gaviiformes',      label: 'Strolaghe',             mya: 58 },
    { key: 'Charadriiformes',  label: 'Limicoli e gabbiani',   mya: 61 },
    { key: 'Gruiformes',       label: 'Gru e rallidi',         mya: 62 },
    { key: 'Apodiformes',      label: 'Rondoni',               mya: 56 },
    { key: 'Caprimulgiformes', label: 'Succiacapre',           mya: 63 },
    { key: 'Otidiformes',      label: 'Otarde',                mya: 61 },
    { key: 'Cuculiformes',     label: 'Cuculi',                mya: 61 },
    { key: 'Columbiformes',    label: 'Piccioni e tortore',    mya: 62 },
    { key: 'Podicipediformes', label: 'Svassi',                mya: 56 },
    { key: 'Phoenicopteriformes', label: 'Fenicotteri',        mya: 56 },
    { key: 'Anseriformes',     label: 'Anatre e oche',         mya: 72 },
    { key: 'Galliformes',      label: 'Galliformi',            mya: 72 }
  ];

  const FAM_TO_ORDER = {
    anatidae: 'Anseriformes', phasianidae: 'Galliformes', odontophoridae: 'Galliformes',
    phoenicopteridae: 'Phoenicopteriformes', podicipedidae: 'Podicipediformes',
    columbidae: 'Columbiformes', cuculidae: 'Cuculiformes', otididae: 'Otidiformes',
    caprimulgidae: 'Caprimulgiformes', apodidae: 'Apodiformes',
    rallidae: 'Gruiformes', gruidae: 'Gruiformes',
    charadriidae: 'Charadriiformes', scolopacidae: 'Charadriiformes', laridae: 'Charadriiformes',
    recurvirostridae: 'Charadriiformes', haematopodidae: 'Charadriiformes', burhinidae: 'Charadriiformes',
    glareolidae: 'Charadriiformes', stercorariidae: 'Charadriiformes', alcidae: 'Charadriiformes',
    gaviidae: 'Gaviiformes', procellariidae: 'Procellariiformes', hydrobatidae: 'Procellariiformes',
    ciconiidae: 'Ciconiiformes', phalacrocoracidae: 'Suliformes', sulidae: 'Suliformes',
    ardeidae: 'Pelecaniformes', threskiornithidae: 'Pelecaniformes', pelecanidae: 'Pelecaniformes',
    accipitridae: 'Accipitriformes', pandionidae: 'Accipitriformes',
    strigidae: 'Strigiformes', tytonidae: 'Strigiformes',
    upupidae: 'Bucerotiformes', alcedinidae: 'Coraciiformes', meropidae: 'Coraciiformes', coraciidae: 'Coraciiformes',
    picidae: 'Piciformes', falconidae: 'Falconiformes', psittaculidae: 'Psittaciformes', psittacidae: 'Psittaciformes'
  };

  function inferOrderForSpecies(sp) {
    if (!sp) return ITALIAN_ORDERS[0];
    const ordRaw = String(sp.order || sp.ordine || '').toLowerCase();
    const byOrd = ITALIAN_ORDERS.find(o => o.key.toLowerCase() === ordRaw);
    if (byOrd) return byOrd;

    const fam = String(sp.fam || sp.family || sp.famiglia || '').toLowerCase().trim();
    if (FAM_TO_ORDER[fam]) return ITALIAN_ORDERS.find(o => o.key === FAM_TO_ORDER[fam]);

    const sci = String(sp.sci || '').toLowerCase();
    if (/^(anas|mareca|spatula|aythya|anser|branta|cygnus|tadorna|mergus|bucephala|netta|oxyura)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Anseriformes');
    if (/^(phasianus|perdix|alectoris|coturnix|lagopus|lyrurus|tetrao|tetrastes)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Galliformes');
    if (/^(ardea|botaurus|ixobrychus|nycticorax|egretta|bubulcus|ardeola|plegadis|platalea)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Pelecaniformes');
    if (/^(phalacrocorax|microcarbo|morus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Suliformes');
    if (/^(ciconia)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Ciconiiformes');
    if (/^(podiceps|tachybaptus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Podicipediformes');
    if (/^(phoenicopterus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Phoenicopteriformes');
    if (/^(columba|streptopelia)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Columbiformes');
    if (/^(cuculus|clamator)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Cuculiformes');
    if (/^(apus|tachymarptis)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Apodiformes');
    if (/^(caprimulgus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Caprimulgiformes');
    if (/^(gallinula|fulica|rallus|porzana|zapornia|crex|grus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Gruiformes');
    if (/^(larus|chroicocephalus|ichthyaetus|sterna|thalasseus|chlidonias|vanellus|charadrius|tringa|actitis|calidris|gallinago|scolopax|numenius|limosa|himantopus|recurvirostra|haematopus|burhinus|glareola)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Charadriiformes');
    if (/^(gavia)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Gaviiformes');
    if (/^(calonectris|puffinus|hydrobates)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Procellariiformes');
    if (/^(buteo|accipiter|astur|aquila|clanga|circus|milvus|pernis|circaetus|gyps|gypaetus|neophron|pandion|haliaeetus|hieraaetus)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Accipitriformes');
    if (/^(falco)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Falconiformes');
    if (/^(strix|asio|athene|otus|bubo|glaucidium|aegolius|tyto)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Strigiformes');
    if (/^(upupa)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Bucerotiformes');
    if (/^(alcedo|merops|coracias)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Coraciiformes');
    if (/^(picus|dendrocopos|dryobates|dryocopus|leiopicus|jynx)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Piciformes');
    if (/^(psittacula|myiopsitta)/.test(sci)) return ITALIAN_ORDERS.find(o => o.key === 'Psittaciformes');

    return ITALIAN_ORDERS[0];
  }

  function renderSquadEvoMini(sp) {
    const myaEl = document.getElementById('wbSqmEvoMya');
    const svgEl = document.getElementById('wbSqmEvoSvg');
    const descEl = document.getElementById('wbSqmEvoDesc');
    if (!svgEl) return;

    const ord = inferOrderForSpecies(sp);
    if (myaEl) myaEl.textContent = `~${ord.mya} MYA`;

    const maxMya = 80;
    const xPos = (m) => 20 + ((maxMya - m) / maxMya) * 280;
    const xOrd = xPos(ord.mya);
    const xKpg = xPos(66);

    svgEl.innerHTML = `
      <svg viewBox="0 0 320 64" width="100%" style="display:block;">
        <line x1="20" y1="34" x2="300" y2="34" stroke="currentColor" stroke-opacity="0.2" stroke-width="2"/>
        <line x1="${xKpg}" y1="14" x2="${xKpg}" y2="46" stroke="#dc2626" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.7"/>
        <text x="${xKpg}" y="11" text-anchor="middle" font-size="8" fill="#dc2626" font-family="monospace">66M (K-Pg)</text>
        <path d="M 20 34 L ${xOrd} 34 Q ${xOrd + 12} 22 ${xOrd + 26} 22 L 300 22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${xOrd}" cy="34" r="4.5" fill="currentColor"/>
        <circle cx="300" cy="22" r="4" fill="#16a34a"/>
        <text x="20" y="56" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">80 MYA</text>
        <text x="${xPos(40)}" y="56" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">40 MYA</text>
        <text x="300" y="56" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">Oggi</text>
      </svg>
    `;
    if (descEl) {
      descEl.textContent = `Ordine ${ord.label} (${ord.key}): separato dagli altri lignaggi aviari circa ${ord.mya} milioni di anni fa (stima).`;
    }
  }

  const SQUAD_STORAGE_KEY = WB_STORAGE_KEYS.SQUADRA;
  const gridEl = document.getElementById('wbSquadGrid');
  const countEl = document.getElementById('wbSquadCount');
  const pickerBg = document.getElementById('wbSquadPickerBg');
  const pickerClose = document.getElementById('wbSquadPickerClose');
  const pickerSearch = document.getElementById('wbSquadPickerSearch');
  const pickerList = document.getElementById('wbSquadPickerList');

  const modal = document.getElementById('wbSquadModal');
  const swipeArea = document.getElementById('wbSquadSwipeArea');
  const sqmClose = document.getElementById('wbSqmClose');
  const sqmPrev = document.getElementById('wbSqmPrev');
  const sqmNext = document.getElementById('wbSqmNext');
  const sqmPosLabel = document.getElementById('wbSqmPosLabel');
  const sqmCircle = document.getElementById('wbSqmCircle');
  const sqmSprite = document.getElementById('wbSqmSprite');
  const sqmName = document.getElementById('wbSqmName');
  const sqmSci = document.getElementById('wbSqmSci');
  const sqmDate = document.getElementById('wbSqmDate');
  const sqmLoc = document.getElementById('wbSqmLoc');
  const sqmPlayCall = document.getElementById('wbSqmPlayCall');
  const sqmOrderBtn = document.getElementById('wbSqmOrderBtn');
  const sqmOrderBar = document.getElementById('wbSqmOrderBar');
  const sqmRemoveBtn = document.getElementById('wbSqmRemoveBtn');
  const miniMapEl = document.getElementById('wbSquadMiniMap');

  if (!gridEl) return;

  let team = [];
  let activeIdx = 0;
  let miniMap = null;
  let miniMarker = null;
  const callAudio = new Audio();
  const inatAudioCache = new Map();

  callAudio.addEventListener('play', () => { if (sqmCircle) sqmCircle.classList.add('is-singing'); });
  callAudio.addEventListener('pause', () => { if (sqmCircle) sqmCircle.classList.remove('is-singing'); });
  callAudio.addEventListener('ended', () => {
    if (sqmCircle) sqmCircle.classList.remove('is-singing');
    if (sqmPlayCall) sqmPlayCall.textContent = '♪ Riproduci verso (iNaturalist)';
  });

  function playTick() {
    if (typeof playDexSfx === 'function') {
      try { playDexSfx('tick'); } catch (_) {}
    }
  }

  function findSp(sci) {
    return findSpeciesBySci(sci) || { sci, it: sci, en: sci, code: '' };
  }

  function loadTeam() {
    try {
      const raw = JSON.parse(localStorage.getItem(SQUAD_STORAGE_KEY) || '[]');
      team = Array.isArray(raw) ? raw.filter(Boolean).slice(0, 6) : [];
    } catch (_) { team = []; }
  }

  function saveTeam() {
    team = team.filter(Boolean).slice(0, 6);
    localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify(team));
  }

  function renderTeamGrid() {
    gridEl.innerHTML = '';
    if (countEl) countEl.textContent = `${team.length} / 6`;

    for (let i = 0; i < 6; i++) {
      const member = team[i];
      const slot = document.createElement('div');
      slot.className = 'wb-squad-slot';

      if (member) {
        const sp = findSp(member.sci);
        const imgHtml = typeof buildStickerImgHTML === 'function'
          ? buildStickerImgHTML(sp, '', '')
          : `<span>${(sp.it || '?').slice(0, 2)}</span>`;

        slot.innerHTML = `
          <div class="wb-squad-circle">
            <span class="wb-squad-num">${i + 1}</span>
            <div class="wb-squad-sprite" style="--hop-delay:${(i * 0.35).toFixed(2)}s">${imgHtml}</div>
          </div>
          <div class="wb-squad-label">${sp.it}</div>
        `;
        slot.onclick = () => openMemberModal(i);
      } else {
        const isNext = i === team.length;
        slot.innerHTML = `
          <div class="wb-squad-circle ${isNext ? 'is-next-empty' : 'is-empty'}">
            <span class="wb-squad-num">${i + 1}</span>
            <span style="font-size:26px;font-weight:300;opacity:.6;">+</span>
          </div>
          <div class="wb-squad-label" style="opacity:.5;">${isNext ? 'Aggiungi' : 'Vuoto'}</div>
        `;
        slot.onclick = () => { if (team.length < 6) openPicker(); };
      }
      gridEl.appendChild(slot);
    }
  }

  function renderPickerList(filter = '') {
    const q = filter.trim().toLowerCase();
    const inTeam = new Set(team.map(m => normSci(m.sci)));
    const entries = getLifeListEntries().filter(e =>
      !inTeam.has(normSci(e.sci)) &&
      (!q || e.it.toLowerCase().includes(q) || e.sci.toLowerCase().includes(q))
    );

    pickerList.innerHTML = '';
    pickerList.scrollTop = 0;

    if (!entries.length) {
      pickerList.innerHTML = '<div style="padding:14px;text-align:center;font-size:12px;opacity:.65;">Nessuna specie trovata.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    entries.forEach(entry => {
      const sp = findSp(entry.sci);
      const row = document.createElement('div');
      row.className = 'wb-squad-pick-row';
      const imgHtml = typeof buildStickerImgHTML === 'function' ? buildStickerImgHTML(sp, '', '') : '';
      row.innerHTML = `
        ${imgHtml}
        <div style="min-width:0;flex:1;">
          <div style="font-weight:700;font-size:13px;">${sp.it}</div>
          <div style="font-size:11px;opacity:.65;font-style:italic;">${sp.sci}${entry.date ? ' · ' + entry.date : ''}</div>
        </div>
      `;
      row.onclick = () => {
        playTick();
        team.push(entry);
        saveTeam();
        renderTeamGrid();
        pickerBg.classList.remove('open');
      };
      frag.appendChild(row);
    });
    pickerList.appendChild(frag);
  }

  function openPicker() {
    playTick();
    pickerSearch.value = '';
    renderPickerList('');
    pickerBg.classList.add('open');
  }
  if (pickerClose) pickerClose.onclick = () => pickerBg.classList.remove('open');
  if (pickerSearch) pickerSearch.oninput = () => renderPickerList(pickerSearch.value);

  async function playInatCall(sci) {
    callAudio.pause();
    const key = normSci(sci);
    if (!key) return;
    sqmPlayCall.textContent = '♪ Ricerca audio migliore...';
    try {
      let cands = inatAudioCache.get(key);
      const hasXcKey = Boolean((localStorage.getItem(WB_STORAGE_KEYS.XC_KEY) || '').trim());
      if (!Array.isArray(cands) || !cands.length || (hasXcKey && !String(cands[0]?.source || '').startsWith('Xeno-Canto'))) {
        cands = typeof fetchBestBirdAudioCandidates === 'function'
          ? await fetchBestBirdAudioCandidates(sci, { proOnly: true })
          : [];
        if (cands.length) {
          inatAudioCache.set(key, cands);
        }
      }
      if (!cands.length) {
        sqmPlayCall.textContent = '♪ Verso non disponibile';
        return;
      }
      for (let i = 0; i < cands.length; i++) {
        const cand = cands[i];
        if (!cand?.url) continue;
        try {
          callAudio.src = cand.url;
          await callAudio.play();
          sqmPlayCall.textContent = `♪ ${cand.source}`;
          return;
        } catch (err) {
          if (err && err.name === 'NotAllowedError') {
            sqmPlayCall.textContent = '♪ Tocca per avviare';
            return;
          }
        }
      }
      sqmPlayCall.textContent = '♪ Verso non disponibile';
    } catch (_) {
      sqmPlayCall.textContent = '♪ Riproduci verso';
    }
  }

  function renderMemberModal() {
    const member = team[activeIdx];
    if (!member) { closeMemberModal(); return; }
    const sp = findSp(member.sci);
    const fresh = getLifeListEntries().find(e => normSci(e.sci) === normSci(member.sci)) || member;

    sqmPosLabel.textContent = `${activeIdx + 1} / ${team.length}`;
    sqmSprite.innerHTML = typeof buildStickerImgHTML === 'function' ? buildStickerImgHTML(sp, '', '') : '';
    sqmName.textContent = sp.it;
    sqmSci.textContent = sp.sci;
    sqmDate.textContent = fresh.date || 'Non registrata';
    sqmLoc.textContent = fresh.loc || 'Coordinate non presenti nel CSV';
    sqmOrderBar.classList.remove('open');

    renderSquadEvoMini(sp);

    if (typeof L !== 'undefined' && typeof fresh.lat === 'number' && typeof fresh.lon === 'number') {
      miniMapEl.style.display = 'block';
      if (!miniMap) {
        miniMap = L.map('wbSquadMiniMap', { zoomControl: false, attributionControl: false });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(miniMap);
      }
      if (miniMarker) miniMap.removeLayer(miniMarker);
      miniMap.setView([fresh.lat, fresh.lon], 11);
      miniMarker = L.marker([fresh.lat, fresh.lon], {
        icon: L.divIcon({
          html: `<div class="wb-sticker-pin" style="width:42px;height:42px;">${typeof buildStickerImgHTML === 'function' ? buildStickerImgHTML(sp, '', '') : ''}</div>`,
          className: '',
          iconSize: [42, 42],
          iconAnchor: [21, 21]
        })
      }).addTo(miniMap);
      setTimeout(() => miniMap.invalidateSize(), 120);
    } else {
      miniMapEl.style.display = 'none';
    }

    playInatCall(sp.sci);
  }

  function openMemberModal(idx) {
    activeIdx = idx;
    modal.classList.add('open');
    renderMemberModal();
  }

  function closeMemberModal() {
    callAudio.pause();
    modal.classList.remove('open');
  }

  function stepMember(delta) {
    if (team.length < 2) return;
    playTick();
    activeIdx = (activeIdx + delta + team.length) % team.length;
    renderMemberModal();
  }

  if (sqmClose) sqmClose.onclick = closeMemberModal;
  if (sqmPrev) sqmPrev.onclick = () => stepMember(-1);
  if (sqmNext) sqmNext.onclick = () => stepMember(1);
  if (sqmPlayCall) sqmPlayCall.onclick = () => { if (team[activeIdx]) playInatCall(team[activeIdx].sci); };

  let touchStartX = 0;
  if (swipeArea) {
    swipeArea.addEventListener('touchstart', (e) => {
      if (e.touches[0]) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    swipeArea.addEventListener('touchend', (e) => {
      if (!e.changedTouches[0]) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 50) stepMember(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  if (sqmRemoveBtn) {
    sqmRemoveBtn.onclick = () => {
      playTick();
      team.splice(activeIdx, 1);
      saveTeam();
      renderTeamGrid();
      closeMemberModal();
    };
  }

  if (sqmOrderBtn) {
    sqmOrderBtn.onclick = () => {
      playTick();
      sqmOrderBar.innerHTML = '';
      for (let pos = 0; pos < team.length; pos++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wb-map-pill' + (pos === activeIdx ? ' active' : '');
        b.textContent = `Slot ${pos + 1}`;
        b.onclick = () => {
          playTick();
          const [moved] = team.splice(activeIdx, 1);
          team.splice(pos, 0, moved);
          activeIdx = pos;
          saveTeam();
          renderTeamGrid();
          renderMemberModal();
        };
        sqmOrderBar.appendChild(b);
      }
      sqmOrderBar.classList.toggle('open');
    };
  }

  loadTeam();
  renderTeamGrid();

  window.addEventListener('wb:lifelist-updated', () => {
    renderTeamGrid();
  });
})();
