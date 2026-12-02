'use strict';

/* === SEZIONE MEDAGLIE 3D (8 OBIETTIVI · 60 SPECIE) === */
(function initWatchBirdingMedaglie() {
  const MODELS_DIR = './3d_models/';

  // Scala completa di Do maggiore su un'ottava (Do5 -> Do6) in stile Medaglie Pokémon
  const BADGE_SCALE_FREQS = [
    523.25, // 1. Garzaia   (Do5)
    587.33, // 2. Fronda    (Re5)
    659.25, // 3. Tuffo     (Mi5)
    698.46, // 4. Lanca     (Fa5)
    783.99, // 5. Picchiata (Sol5)
    880.00, // 6. Corteccia (La5)
    987.77, // 7. Luna      (Si5)
    1046.50 // 8. Vetta     (Do6)
  ];

  function playMedalNote(medalIndex) {
    if (typeof state !== 'undefined' && state.sfxEnabled === false) return;
    const freq = BADGE_SCALE_FREQS[medalIndex];
    if (!freq || typeof getSfxContext !== 'function') return;
    const ctx = getSfxContext();
    if (!ctx) return;

    const trigger = () => {
      const now = ctx.currentTime;
      const oscMain = ctx.createOscillator();
      const gainMain = ctx.createGain();
      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(freq, now);
      gainMain.gain.setValueAtTime(0.0001, now);
      gainMain.gain.linearRampToValueAtTime(0.16, now + 0.008);
      gainMain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      oscMain.connect(gainMain);
      gainMain.connect(ctx.destination);
      oscMain.start(now);
      oscMain.stop(now + 0.47);

      const oscHarm = ctx.createOscillator();
      const gainHarm = ctx.createGain();
      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(freq * 2, now);
      gainHarm.gain.setValueAtTime(0.0001, now);
      gainHarm.gain.linearRampToValueAtTime(0.065, now + 0.006);
      gainHarm.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      oscHarm.connect(gainHarm);
      gainHarm.connect(ctx.destination);
      oscHarm.start(now);
      oscHarm.stop(now + 0.24);
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  }

  const MEDALS_DEF = [
    {
      id: 'garzaia',
      name: 'Medaglia Garzaia',
      file: 'medaglia_garzaia.glb',
      group: 'Ardeidi (9)',
      env: 'Canneti, lanche e risaie',
      species: [
        { it: 'Airone cenerino',        sci: ['ardea cinerea'] },
        { it: 'Airone bianco maggiore', sci: ['ardea alba', 'casmerodius albus'] },
        { it: 'Garzetta',               sci: ['egretta garzetta'] },
        { it: 'Airone guardabuoi',      sci: ['ardea ibis', 'bubulcus ibis'] },
        { it: 'Nitticora',              sci: ['nycticorax nycticorax'] },
        { it: 'Sgarza ciuffetto',       sci: ['ardeola ralloides'] },
        { it: 'Airone rosso',           sci: ['ardea purpurea'] },
        { it: 'Tarabusino',             sci: ['botaurus minutus', 'ixobrychus minutus'] },
        { it: 'Tarabuso',               sci: ['botaurus stellaris'] }
      ]
    },
    {
      id: 'fronda',
      name: 'Medaglia Fronda',
      file: 'medaglia_fronda.glb',
      group: 'Paridi, Egitalidi, Remizidi e Panuridi (9)',
      env: 'Parchi, boschi e canneti',
      species: [
        { it: 'Cinciallegra',           sci: ['parus major'] },
        { it: 'Cinciarella',            sci: ['cyanistes caeruleus', 'parus caeruleus'] },
        { it: 'Cincia mora',            sci: ['periparus ater', 'parus ater'] },
        { it: 'Cincia dal ciuffo',      sci: ['lophophanes cristatus', 'parus cristatus'] },
        { it: 'Cincia bigia',           sci: ['poecile palustris', 'parus palustris'] },
        { it: 'Cincia bigia alpestre',  sci: ['poecile montanus', 'parus montanus'] },
        { it: 'Codibugnolo',            sci: ['aegithalos caudatus'] },
        { it: 'Pendolino',              sci: ['remiz pendulinus'] },
        { it: 'Basettino',              sci: ['panurus biarmicus'] }
      ]
    },
    {
      id: 'tuffo',
      name: 'Medaglia Tuffo',
      file: 'medaglia_tuffo.glb',
      group: 'Podicipedidi, Gaviidi e Smerghi (6)',
      env: 'Grandi laghi prealpini',
      species: [
        { it: 'Tuffetto',               sci: ['tachybaptus ruficollis'] },
        { it: 'Svasso maggiore',        sci: ['podiceps cristatus'] },
        { it: 'Svasso piccolo',         sci: ['podiceps nigricollis'] },
        { it: 'Strolaga mezzana',       sci: ['gavia arctica'] },
        { it: 'Smergo maggiore',        sci: ['mergus merganser'] },
        { it: 'Smergo minore',          sci: ['mergus serrator'] }
      ]
    },
    {
      id: 'lanca',
      name: 'Medaglia Lanca',
      file: 'medaglia_lanca.glb',
      group: 'Genere Tringa (6)',
      env: 'Lanche fluviali, greti e risaie in passo',
      species: [
        { it: 'Totano moro',            sci: ['tringa erythropus'] },
        { it: 'Pettegola',              sci: ['tringa totanus'] },
        { it: 'Albastrello',            sci: ['tringa stagnatilis'] },
        { it: 'Pantana',                sci: ['tringa nebularia'] },
        { it: 'Piro-piro culbianco',    sci: ['tringa ochropus'] },
        { it: 'Piro-piro boschereccio', sci: ['tringa glareola'] }
      ]
    },
    {
      id: 'picchiata',
      name: 'Medaglia Picchiata',
      file: 'medaglia_picchiata.glb',
      group: 'Falconidi (5)',
      env: 'Campagne aperte e falesie',
      species: [
        { it: 'Gheppio',                sci: ['falco tinnunculus'] },
        { it: 'Falco pellegrino',       sci: ['falco peregrinus'] },
        { it: 'Lodolaio',               sci: ['falco subbuteo'] },
        { it: 'Falco cuculo',           sci: ['falco vespertinus'] },
        { it: 'Smeriglio',              sci: ['falco columbarius'] }
      ]
    },
    {
      id: 'corteccia',
      name: 'Medaglia Corteccia',
      file: 'medaglia_corteccia.glb',
      group: 'Picidi (8)',
      env: 'Boschi maturi e abetine',
      species: [
        { it: 'Picchio rosso maggiore', sci: ['dendrocopos major'] },
        { it: 'Picchio verde',          sci: ['picus viridis'] },
        { it: 'Picchio rosso minore',   sci: ['dryobates minor', 'dendrocopos minor'] },
        { it: 'Picchio nero',           sci: ['dryocopus martius'] },
        { it: 'Torcicollo',             sci: ['jynx torquilla'] },
        { it: 'Picchio cenerino',       sci: ['picus canus'] },
        { it: 'Picchio rosso mezzano',  sci: ['dendrocoptes medius', 'leiopicus medius', 'dendrocopos medius'] },
        { it: 'Picchio tridattilo',     sci: ['picoides tridactylus'] }
      ]
    },
    {
      id: 'luna',
      name: 'Medaglia Luna',
      file: 'medaglia_luna.glb',
      group: 'Strigiformi (9)',
      env: 'Cascine, boschi e foreste di notte',
      species: [
        { it: 'Civetta',                sci: ['athene noctua'] },
        { it: 'Allocco',                sci: ['strix aluco'] },
        { it: 'Barbagianni',            sci: ['tyto alba'] },
        { it: 'Assiolo',                sci: ['otus scops'] },
        { it: 'Gufo comune',            sci: ['asio otus'] },
        { it: 'Gufo di palude',         sci: ['asio flammeus'] },
        { it: 'Gufo reale',             sci: ['bubo bubo'] },
        { it: 'Civetta nana',           sci: ['glaucidium passerinum'] },
        { it: 'Civetta capogrosso',     sci: ['aegolius funereus'] }
      ]
    },
    {
      id: 'vetta',
      name: 'Medaglia Vetta',
      file: 'medaglia_vetta.glb',
      group: 'Galliformi (8)',
      env: 'Alta montagna e Alpi',
      species: [
        { it: 'Fagiano comune',         sci: ['phasianus colchicus'] },
        { it: 'Quaglia',                sci: ['coturnix coturnix'] },
        { it: 'Pernice rossa',          sci: ['alectoris rufa'] },
        { it: 'Coturnice',              sci: ['alectoris graeca'] },
        { it: 'Fagiano di monte',       sci: ['lyrurus tetrix', 'tetrao tetrix'] },
        { it: 'Francolino di monte',    sci: ['tetrastes bonasia', 'bonasa bonasia'] },
        { it: 'Pernice bianca',         sci: ['lagopus muta'] },
        { it: 'Gallo cedrone',          sci: ['tetrao urogallus'] }
      ]
    }
  ];

  const section = document.getElementById('wbViewMedaglie');
  const gridEl = document.getElementById('wbMedalsGrid');
  const summaryEl = document.getElementById('wbMedalsSummary');
  const modal = document.getElementById('wbMedalModal');
  const mmClose = document.getElementById('wbMmClose');
  const mmGroup = document.getElementById('wbMmGroup');
  const mmStage = document.getElementById('wbMmStage');
  const mmStageIn = document.getElementById('wbMmStageIn');
  const mmTitle = document.getElementById('wbMmTitle');
  const mmEnv = document.getElementById('wbMmEnv');
  const mmDateWrap = document.getElementById('wbMmDateWrap');
  const mmCountLabel = document.getElementById('wbMmCountLabel');
  const mmSpeciesGrid = document.getElementById('wbMmSpeciesGrid');

  if (!section || !gridEl) return;

  function findDexSpecies(sciList, fallbackIt) {
    const pool = getPool();
    for (const s of sciList) {
      const found = pool.find(p => normSci(p.sci) === s);
      if (found) return found;
    }
    return { it: fallbackIt, sci: sciList[0], code: '' };
  }

  function evaluateMedal(medal, seenMap) {
    const details = medal.species.map(entry => {
      let seen = false;
      let date = '';
      for (const s of entry.sci) {
        if (seenMap.has(s)) {
          seen = true;
          date = seenMap.get(s) || '';
          break;
        }
      }
      const dexSp = findDexSpecies(entry.sci, entry.it);
      return { ...entry, seen, date, dexSp };
    });

    const seenCount = details.filter(d => d.seen).length;
    const total = details.length;
    const pct = Math.round((seenCount / total) * 100);
    const unlocked = seenCount === total;

    let achievedDate = '';
    if (unlocked) {
      const validDates = details.map(d => d.date).filter(Boolean).sort();
      achievedDate = validDates.length ? validDates[validDates.length - 1] : 'Completata';
    }

    return { medal, details, seenCount, total, pct, unlocked, achievedDate };
  }

  function attachModelErrorFallback(containerEl, medalName, isModal = false) {
    const mv = containerEl ? containerEl.querySelector('model-viewer') : null;
    if (!mv) return;
    mv.addEventListener('error', () => {
      containerEl.innerHTML = `
        <div class="wb-medal-fallback" title="Modello 3D non leggibile (verifica export glTF/GLB standard)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <polygon points="12 2 19 6.5 19 15.5 12 20 5 15.5 5 6.5"/>
            <polyline points="5 6.5 12 11 19 6.5"/>
            <line x1="12" y1="11" x2="12" y2="20"/>
          </svg>
          <span>${isModal ? 'GLB non valido' : '3D'}</span>
        </div>
      `;
    });
  }

  function openMedalModal(ev) {
    modal.classList.toggle('is-locked', !ev.unlocked);
    mmGroup.textContent = ev.medal.group;
    mmTitle.textContent = ev.medal.name;
    mmEnv.textContent = ev.medal.env;
    mmCountLabel.textContent = `${ev.seenCount} / ${ev.total} (${ev.pct}%)`;

    const deg = Math.round((ev.pct / 100) * 360);
    mmStage.style.setProperty('--pct-deg', deg + 'deg');
    mmStage.style.setProperty('--ring-col', ev.unlocked ? '#16a34a' : '#181817');

    mmStageIn.innerHTML = `
      <model-viewer
        src="${MODELS_DIR}${ev.medal.file}"
        alt="${ev.medal.name}"
        ${ev.unlocked ? 'auto-rotate rotation-per-second="35deg" camera-controls' : ''}
        environment-image="neutral"
        disable-zoom
        interaction-prompt="none"
        shadow-intensity="0.5"
        exposure="1.05"
      ></model-viewer>
    `;
    attachModelErrorFallback(mmStageIn, ev.medal.name, true);

    mmDateWrap.innerHTML = ev.unlocked
      ? `<span class="wb-mm-badge-date">★ Ottenuta il ${ev.achievedDate}</span>`
      : `<span style="font-size:11px;opacity:.65;font-family:monospace;">Mancano ${ev.total - ev.seenCount} specie per sbloccarla</span>`;

    mmSpeciesGrid.innerHTML = '';
    ev.details.forEach(item => {
      const card = document.createElement('div');
      card.className = 'wb-mm-sp-card ' + (item.seen ? 'is-seen' : 'is-missing');
      const imgHtml = typeof buildStickerImgHTML === 'function'
        ? buildStickerImgHTML(item.dexSp, '', '')
        : `<span>${item.it.slice(0, 2)}</span>`;
      card.innerHTML = `
        <div class="wb-mm-sp-img">${imgHtml}</div>
        <div class="wb-mm-sp-name">${item.it}</div>
        <div class="wb-mm-sp-date">${item.seen ? (item.date || 'Avvistato') : 'Mancante'}</div>
      `;
      card.onclick = () => {
        if (item.dexSp && item.dexSp.code && typeof window.openStickerSheet === 'function') {
          const backdrop = document.getElementById('stickerSheetBackdrop');
          if (backdrop) backdrop.classList.add('over-modal');
          window.openStickerSheet(item.dexSp.code, 'dex');
        }
      };
      mmSpeciesGrid.appendChild(card);
    });

    modal.classList.add('open');
  }

  function closeMedalModal() {
    modal.classList.remove('open');
    mmStageIn.innerHTML = ''; // Libera subito il contesto WebGL su iOS
  }
  if (mmClose) mmClose.onclick = closeMedalModal;

  function renderMedalsGrid() {
    const seenMap = getSeenMapWithDates();
    const evaluated = MEDALS_DEF.map(m => evaluateMedal(m, seenMap));
    const unlockedCount = evaluated.filter(e => e.unlocked).length;
    if (summaryEl) summaryEl.textContent = `${unlockedCount} / ${evaluated.length}`;

    gridEl.innerHTML = '';
    evaluated.forEach((ev, idx) => {
      const card = document.createElement('div');
      card.className = 'wb-medal-card ' + (ev.unlocked ? 'is-unlocked' : 'is-locked');
      const deg = Math.round((ev.pct / 100) * 360);

      card.innerHTML = `
        <div class="wb-medal-ring" style="--pct-deg:${deg}deg;">
          <div class="wb-medal-inner">
            <model-viewer
              src="${MODELS_DIR}${ev.medal.file}"
              alt="${ev.medal.name}"
              environment-image="neutral"
              disable-zoom
              interaction-prompt="none"
              shadow-intensity="0.3"
              exposure="1.05"
            ></model-viewer>
          </div>
          <span class="wb-medal-pct">${ev.pct}%</span>
        </div>
        <div class="wb-medal-name">${ev.medal.name}</div>
        <div class="wb-medal-sub">${ev.seenCount}/${ev.total}${ev.unlocked && ev.achievedDate ? ' · ' + ev.achievedDate : ''}</div>
      `;

      attachModelErrorFallback(card.querySelector('.wb-medal-inner'), ev.medal.name, false);

      card.onclick = () => {
        if (ev.unlocked) {
          playMedalNote(idx);
          card.classList.remove('is-spinning');
          void card.offsetWidth;
          card.classList.add('is-spinning');
          setTimeout(() => {
            card.classList.remove('is-spinning');
            openMedalModal(ev);
          }, 560);
        } else {
          openMedalModal(ev);
        }
      };

      gridEl.appendChild(card);
    });
  }

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active')) renderMedalsGrid();
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (section.classList.contains('active')) renderMedalsGrid();
  });
})();
