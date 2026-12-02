'use strict';

const birdCryAudio = new Audio();
birdCryAudio.preload = 'auto';
const dexVoiceAudio = new Audio();
dexVoiceAudio.preload = 'auto';
const cryCache = new Map();
let activeCryFetchToken = 0;
let activeCryCandidates = [];
let activeCryIndex = 0;
let activeVoiceToken = 0;
let voiceDelayTimer = null;
let voicePlayedForActiveSheet = false;
let cryDebounceTimer = null;

/**
 * ============================================================================
 * 6. PHENOLOGY BADGES (STILE TIPI POKÉDEX)
 * ============================================================================
 */
function renderPhenologyBadgesHTML(fenologia, rarity) {
  const badges = [];
  const f = (fenologia || '').trim();
  const fl = f.toLowerCase();
  const r = (rarity || '').trim();
  const rl = r.toLowerCase();

  const addBadge = (label, cls) => {
    if (!badges.some(b => b.label === label)) {
      badges.push({ label, cls });
    }
  };

  // Riconoscimento token fenologici principali
  if (/\bsbn?\b/i.test(f)) {
    addBadge('Stanziale', 'type-stanziale');
    addBadge('Nidificante', 'type-nidificante');
  } else if (/\bb\b/i.test(f) && !/sb/i.test(f)) {
    addBadge('Nidificante', 'type-nidificante');
  }
  if (/\bm\b/i.test(f) || fl.includes('migr')) {
    addBadge('Migratore', 'type-migratore');
  }
  if (/\bw\b/i.test(f) || fl.includes('svern')) {
    addBadge('Svernante', 'type-svernante');
  }
  if (fl.includes('estiv')) {
    addBadge('Estivante', 'type-estivante');
  }
  if (fl.includes('all.') || fl.includes('allocton') || fl.includes('intr.') || fl.includes('introdotto') || fl.includes('feral')) {
    addBadge('Alloctona', 'type-alloctona');
  }
  if (fl.includes('accidentale')) {
    addBadge('Accidentale', 'type-extra');
  }
  if (fl.includes('estinto')) {
    addBadge('Estinta in Italia', 'type-extra');
  }
  if (fl.includes('irr') || fl.includes('invasiv')) {
    addBadge('Irregolare', 'type-estivante');
  }

  // Badge rarità / tier
  if (rl.includes('leggendari') && !rl.includes('pseudo')) {
    addBadge('★ Leggendaria', 'type-leggendario');
  } else if (rl.includes('pseudo-leggendari')) {
    addBadge('◆ Pseudo-Leggendaria', 'type-leggendario');
  } else if (rl.includes('extra-regionale')) {
    addBadge('Extra-Regionale', 'type-extra');
  } else if (rl.includes('tier 4') || rl.includes('rarità')) {
    addBadge('Rarità', 'type-leggendario');
  } else if (rl.includes('tier 3') || rl.includes('raro')) {
    addBadge('Rara', 'type-alloctona');
  } else if (rl.includes('tier 2')) {
    addBadge('Accidentale', 'type-migratore');
  } else if (rl.includes('tier 1') || rl.includes('ricorrente')) {
    addBadge('Ricorrente', 'type-stanziale');
  }

  if (!badges.length && f) {
    addBadge(f, 'type-extra');
  }

  return badges
    .map(b => `<span class="type-pill ${b.cls}">${escapeHtml(b.label)}</span>`)
    .join('');
}

/**
 * ============================================================================
 * 7. MOTORE AUDIO VERSI SPECIE (STILE POKÉDEX + ANIMAZIONE MOVIMENTO)
 * ============================================================================
 */
function setBirdSingingState(isSinging) {
  const heroWrap = document.getElementById('dexHeroStickerWrap');
  const liveWrap = document.getElementById('sheetStickerPreview');
  if (heroWrap) heroWrap.classList.toggle('bird-singing', isSinging);
  if (liveWrap) liveWrap.classList.toggle('bird-singing', isSinging);
}

function updateCryPlayerUI(statusText, metaText, isPlaying) {
  const statusEl = document.getElementById('sheetCryStatus');
  const metaEl = document.getElementById('sheetCryMeta');
  const btnEl = document.getElementById('sheetPlayCryBtn');
  const barsEl = document.getElementById('sheetCryBars');

  if (statusEl) statusEl.textContent = statusText;
  if (metaEl) metaEl.textContent = metaText;
  if (btnEl) btnEl.textContent = isPlaying ? '■' : '▶';
  if (barsEl) barsEl.classList.toggle('hidden', !isPlaying);
  setBirdSingingState(isPlaying);
}

let cryStallTimer = null;

function stopBirdCry() {
  activeCryFetchToken++;
  clearTimeout(cryStallTimer);
  birdCryAudio.onended = null;
  birdCryAudio.onerror = null;
  birdCryAudio.onplaying = null;
  try {
    birdCryAudio.pause();
    birdCryAudio.currentTime = 0;
  } catch (e) {
    // Ignora errori di reset audio
  }
  setBirdSingingState(false);
  updateCryPlayerUI('Verso specie', 'Tocca ▶ per ascoltare il richiamo', false);
}

async function fetchCryCandidates(sp) {
  if (!sp || !sp.sci) return [];
  const cacheKey = `${sp.sci.toLowerCase()}|${state.proAudioOnly ? 'pro' : 'all'}`;
  if (cryCache.has(cacheKey)) return cryCache.get(cacheKey);

  const candidates = await fetchBestBirdAudioCandidates(sp, { proOnly: state.proAudioOnly });
  cryCache.set(cacheKey, candidates);
  return candidates;
}

function syncCryFilterUI() {
  const btn = document.getElementById('sheetCryFilterBtn');
  if (!btn) return;
  btn.textContent = state.proAudioOnly ? 'PRO' : 'TUTTI';
  btn.classList.toggle('pill-inverted', state.proAudioOnly);
  btn.classList.toggle('pill-outline', !state.proAudioOnly);
  btn.title = state.proAudioOnly
    ? 'Filtro PRO attivo: solo registrazioni pulite / Research Grade (tocca per includere tutte)'
    : 'Mostra tutte le registrazioni (tocca per attivare filtro PRO)';
}

function updateCryNextBtnUI() {
  const nextBtn = document.getElementById('sheetCryNextBtn');
  if (nextBtn) {
    nextBtn.classList.toggle('hidden', activeCryCandidates.length <= 1);
  }
}

function tryPlayCandidateAt(index, token, sp) {
  if (token !== activeCryFetchToken) return;
  clearTimeout(cryStallTimer);
  if (!activeCryCandidates.length || index >= activeCryCandidates.length) {
    updateCryPlayerUI('Verso non disponibile', 'Ascolta i richiami sulla scheda eBird ↗', false);
    if (state.autoplayVoice && isNationalVoiceEligible(sp) && !voicePlayedForActiveSheet) {
      scheduleDexVoice(sp, 250);
    }
    return;
  }

  activeCryIndex = index;
  const item = activeCryCandidates[index];
  updateCryPlayerUI('Caricamento verso…', item.source, false);

  const advanceNext = () => {
    if (token !== activeCryFetchToken) return;
    clearTimeout(cryStallTimer);
    tryPlayCandidateAt(index + 1, token, sp);
  };

  // Se uno stream (es. Xeno-Canto /download o WAV pesante su iOS) resta bloccato oltre 6s, passa al prossimo candidato (es. iNaturalist)
  cryStallTimer = setTimeout(advanceNext, 6000);

  birdCryAudio.onplaying = () => {
    clearTimeout(cryStallTimer);
    if (token !== activeCryFetchToken) return;
    birdCryAudio.volume = 1;
    updateCryPlayerUI('In riproduzione', item.source, true);
    if (state.autoplayVoice && isNationalVoiceEligible(sp) && !voicePlayedForActiveSheet) {
      scheduleDexVoice(sp, 2400);
    }
  };

  birdCryAudio.onended = () => {
    clearTimeout(cryStallTimer);
    if (token !== activeCryFetchToken) return;
    updateCryPlayerUI('Verso specie', `Completato · ${item.source}`, false);
    if (state.autoplayVoice && isNationalVoiceEligible(sp) && !voicePlayedForActiveSheet) {
      scheduleDexVoice(sp, 250);
    }
  };

  birdCryAudio.onerror = advanceNext;

  birdCryAudio.volume = 1;
  birdCryAudio.src = item.url;
  const playPromise = birdCryAudio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch((err) => {
      if (token !== activeCryFetchToken) return;
      clearTimeout(cryStallTimer);
      if (err && err.name === 'NotAllowedError') {
        updateCryPlayerUI('Tocca ▶ per avviare', item.source, false);
        return;
      }
      if (err && err.name === 'AbortError') return;
      // NotSupportedError / stream rotto: passa subito al candidato successivo (es. iNaturalist)
      advanceNext();
    });
  }
}

async function playBirdCry(sp) {
  if (!sp) return;
  const token = ++activeCryFetchToken;
  activeCryCandidates = [];
  updateCryNextBtnUI();

  // Sblocco sincrono per browser mobile (iOS Safari) durante il gesto utente
  try {
    birdCryAudio.pause();
    birdCryAudio.currentTime = 0;
  } catch (e) {}

  updateCryPlayerUI('Ricerca richiamo…', sp.sci, false);
  const candidates = await fetchCryCandidates(sp);
  if (token !== activeCryFetchToken) return;

  if (!candidates.length) {
    updateCryPlayerUI('Nessun audio trovato', 'Apri la scheda eBird per i richiami ↗', false);
    if (state.autoplayVoice && isNationalVoiceEligible(sp) && !voicePlayedForActiveSheet) {
      scheduleDexVoice(sp, 250);
    }
    return;
  }

  activeCryCandidates = candidates;
  updateCryNextBtnUI();
  tryPlayCandidateAt(0, token, sp);
}

/**
 * ============================================================================
 * 7A. MOTORE DESCRIZIONI VOCALI MP3 (SOLO BIRDDEX NAZIONALE #001-#337)
 *     Priorità al NOME italiano per tollerare scostamenti di numerazione
 * ============================================================================
 */
function isNationalVoiceEligible(sp) {
  return !!(sp && typeof sp.dexId === 'number' && sp.dexId >= 1 && sp.dexId <= 337);
}

function normalizeVoiceSlug(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function normalizeVoiceCompact(str) {
  return normalizeVoiceSlug(str).replace(/_/g, '');
}

// Alias di nomi che nel vecchio CSV / MP3 potevano avere una dicitura diversa
const VOICE_NAME_ALIASES = {
  'piccione_torraiolo': ['piccione_selvatico_feral', 'piccione_selvatico', 'piccione_torraiolo'],
  'cercatrice_usignolo_d_africa': ['cercatrice_usignolo_d_africa', 'cercatrice_usignolo_dafrica', 'cercatrice', 'usignolo_d_africa'],
  'gallinella_d_acqua': ['gallinella_d_acqua', 'gallinella_dacqua'],
  'cavaliere_d_italia': ['cavaliere_d_italia', 'cavaliere_ditalia'],
  'passera_d_italia': ['passera_d_italia', 'passera_ditalia'],
  'sterna_di_ruppell': ['sterna_di_ruppell', 'sterna_di_ruppel'],
  'piro_piro_culbianco': ['piro_piro_culbianco', 'piropiro_culbianco'],
  'piro_piro_boschereccio': ['piro_piro_boschereccio', 'piropiro_boschereccio'],
  'piro_piro_piccolo': ['piro_piro_piccolo', 'piropiro_piccolo'],
  'storno': ['storno_comune', 'storno'],
  'codirosso_comune': ['codirosso', 'codirosso_comune']
};

async function loadVoiceAudioIndex() {
  try {
    const res = await fetch(`${state.voiceAudioDir}index.json`, { cache: 'no-cache' });
    if (!res.ok) return;
    const list = await res.json();
    const files = Array.isArray(list) ? list : (Array.isArray(list.files) ? list.files : []);
    files.forEach(rawName => {
      const fname = String(rawName || '').trim();
      if (!/\.mp3$/i.test(fname)) return;
      // Rimuove prefisso numerico iniziale (es. "001_") e estensione ".mp3"
      const baseName = fname.replace(/\.mp3$/i, '').replace(/^\d+[_\-\s]*/, '');
      const slug = normalizeVoiceSlug(baseName);
      const compact = normalizeVoiceCompact(baseName);
      if (slug) state.voiceIndexByName.set(slug, fname);
      if (compact) state.voiceIndexByName.set(compact, fname);
    });
    state.voiceIndexLoaded = state.voiceIndexByName.size > 0;
  } catch (e) {
    // Fallback automatico per probing diretto se index.json non è presente
  }
}

function getVoiceMp3Candidates(sp) {
  if (!isNationalVoiceEligible(sp)) return [];
  const candidates = [];
  const addFile = fname => {
    if (!fname) return;
    const url = fname.startsWith('http') || fname.startsWith('./')
      ? fname
      : `${state.voiceAudioDir}${encodeURIComponent(fname)}`;
    if (!candidates.includes(url)) candidates.push(url);
  };

  const primarySlug = normalizeVoiceSlug(sp.it);
  const slugVariants = [primarySlug];
  if (VOICE_NAME_ALIASES[primarySlug]) {
    VOICE_NAME_ALIASES[primarySlug].forEach(a => {
      if (!slugVariants.includes(a)) slugVariants.push(a);
    });
  }
  // Variante senza underscore dopo l'apostrofo (es. d_acqua -> dacqua)
  const noApostropheSlug = normalizeVoiceSlug(String(sp.it || '').replace(/'/g, ''));
  if (noApostropheSlug && !slugVariants.includes(noApostropheSlug)) {
    slugVariants.push(noApostropheSlug);
  }

  // 1) PRIORITÀ ASSOLUTA AL NOME: match diretto sull'indice audio_birdex/index.json
  if (state.voiceIndexLoaded) {
    for (const sl of slugVariants) {
      const hit = state.voiceIndexByName.get(sl) || state.voiceIndexByName.get(sl.replace(/_/g, ''));
      if (hit) addFile(hit);
    }
    // Match parziale robusto nel caso un nome sia stato troncato o leggermente variato
    if (!candidates.length) {
      const targetCompact = normalizeVoiceCompact(sp.it);
      for (const [key, fname] of state.voiceIndexByName.entries()) {
        if (key.length >= 5 && (key === targetCompact || key.includes(targetCompact) || targetCompact.includes(key))) {
          addFile(fname);
          break;
        }
      }
    }
  }

  // 2) Fallback automatico senza index.json: prova il nome con offset di numerazione 0, +1, -1, +2
  const offsets = sp.dexId >= 319 ? [1, 0, 2, -1] : [0, 1, -1, 2];
  for (const sl of slugVariants) {
    for (const off of offsets) {
      const num = sp.dexId + off;
      if (num < 1 || num > 350) continue;
      const pad = String(num).padStart(3, '0');
      addFile(`${pad}_${sl}.mp3`);
    }
  }

  return candidates;
}

function updateVoicePlayerUI(statusText, isPlaying) {
  const statusEl = document.getElementById('sheetVoiceStatus');
  const btnEl = document.getElementById('sheetPlayVoiceBtn');
  if (statusEl) statusEl.textContent = statusText;
  if (btnEl) {
    btnEl.innerHTML = isPlaying ? '<span>■</span><span>Stop</span>' : '<span>▶</span><span>Ascolta</span>';
    btnEl.classList.toggle('pill-inverted', isPlaying);
    btnEl.classList.toggle('pill-outline', !isPlaying);
  }
}

function stopDexVoice() {
  clearTimeout(voiceDelayTimer);
  voiceDelayTimer = null;
  activeVoiceToken++;
  dexVoiceAudio.onplaying = null;
  dexVoiceAudio.onended = null;
  dexVoiceAudio.onerror = null;
  try {
    dexVoiceAudio.pause();
    dexVoiceAudio.currentTime = 0;
  } catch (e) {}
  birdCryAudio.volume = 1;
  updateVoicePlayerUI('Audio MP3', false);
}

function scheduleDexVoice(sp, delayMs = 2400) {
  if (!state.autoplayVoice || !isNationalVoiceEligible(sp)) return;
  clearTimeout(voiceDelayTimer);
  const targetCode = sp.code;
  voiceDelayTimer = setTimeout(() => {
    voiceDelayTimer = null;
    if (state.activeSheetCode === targetCode && !voicePlayedForActiveSheet) {
      playDexVoice(sp);
    }
  }, delayMs);
}

function playDexVoice(sp) {
  if (!isNationalVoiceEligible(sp)) return;
  const candidates = getVoiceMp3Candidates(sp);
  if (!candidates.length) {
    updateVoicePlayerUI('MP3 non trovato', false);
    return;
  }

  clearTimeout(voiceDelayTimer);
  voiceDelayTimer = null;
  const token = ++activeVoiceToken;
  voicePlayedForActiveSheet = true;

  let idx = 0;
  const tryNext = () => {
    if (token !== activeVoiceToken) return;
    if (idx >= candidates.length) {
      birdCryAudio.volume = 1;
      updateVoicePlayerUI('MP3 non trovato', false);
      return;
    }
    const url = candidates[idx++];
    updateVoicePlayerUI('Caricamento…', false);

    dexVoiceAudio.onplaying = () => {
      if (token !== activeVoiceToken) return;
      // Abbassa leggermente il verso in sottofondo mentre parla la voce (ducking)
      if (!birdCryAudio.paused) birdCryAudio.volume = 0.22;
      updateVoicePlayerUI('In riproduzione', true);
    };

    dexVoiceAudio.onended = () => {
      if (token !== activeVoiceToken) return;
      birdCryAudio.volume = 1;
      updateVoicePlayerUI('Completato', false);
    };

    dexVoiceAudio.onerror = () => {
      if (token !== activeVoiceToken) return;
      tryNext();
    };

    dexVoiceAudio.src = url;
    const p = dexVoiceAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (token !== activeVoiceToken) return;
        birdCryAudio.volume = 1;
        updateVoicePlayerUI('Tocca ▶ per avviare', false);
      });
    }
  };

  tryNext();
}

function syncVoiceUI() {
  const btn = document.getElementById('voiceToggleBtn');
  if (!btn) return;
  btn.classList.toggle('pill-inverted', state.autoplayVoice);
  btn.classList.toggle('pill-outline', !state.autoplayVoice);
  btn.classList.toggle('opacity-60', !state.autoplayVoice);
}

function toggleAutoplayVoice() {
  state.autoplayVoice = !state.autoplayVoice;
  try {
    localStorage.setItem('wb_autoplay_voice', state.autoplayVoice ? '1' : '0');
  } catch (e) {}
  syncVoiceUI();
  if (!state.autoplayVoice) stopDexVoice();
  showToast(state.autoplayVoice ? 'Descrizione vocale MP3: AUTO' : 'Descrizione vocale MP3: MANUALE');
}

function syncAutoplayUI() {
  const btn = document.getElementById('autoplayToggleBtn');
  const iconOn = document.getElementById('iconAudioOn');
  const iconOff = document.getElementById('iconAudioOff');
  const label = document.getElementById('autoplayLabel');

  if (btn) {
    btn.classList.toggle('pill-inverted', state.autoplayCry);
    btn.classList.toggle('pill-outline', !state.autoplayCry);
  }
  if (iconOn) iconOn.classList.toggle('hidden', !state.autoplayCry);
  if (iconOff) iconOff.classList.toggle('hidden', state.autoplayCry);
  if (label) label.textContent = state.autoplayCry ? 'AUTO' : 'MUTO';
}

function toggleAutoplayCry() {
  state.autoplayCry = !state.autoplayCry;
  try {
    localStorage.setItem('wb_autoplay_cry', state.autoplayCry ? '1' : '0');
  } catch (e) {}
  syncAutoplayUI();
  if (!state.autoplayCry) stopBirdCry();
  showToast(state.autoplayCry ? 'Verso automatico: ATTIVO' : 'Verso automatico: DISATTIVO');
}

/**
 * ============================================================================
 * 8. MOTORE RILEVAZIONI LIVE & AGGREGAZIONE PRESENZE
 * ============================================================================
 */
function addDetection(code, customDuration = null, customTime = null) {
  const sp = getSpeciesByCode(code);
  if (!sp) return;

  const det = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    code: sp.code,
    time: customTime instanceof Date ? customTime : new Date(),
    confidence: Math.round((0.76 + Math.random() * 0.23) * 100),
    durationSec: customDuration != null ? customDuration : (3 + Math.floor(Math.random() * 6) * 3)
  };

  state.detections.push(det);
  state.lastPulsedCode = sp.code;

  renderLiveView();
  updateDexHeardIndicatorsOnly();

  // Se la scheda dettaglio della stessa specie è aperta, aggiorna solo i contatori
  if (state.activeSheetCode === sp.code) {
    updateSheetStatsOnly(sp);
  }
}

function aggregateDetections() {
  const map = new Map();
  const sorted = [...state.detections].sort((a, b) => a.time - b.time);

  for (const det of sorted) {
    const sp = getSpeciesByCode(det.code);
    if (!sp) continue;

    if (!map.has(sp.code)) {
      map.set(sp.code, {
        species: sp,
        detections: [],
        sessions: [],
        totalActiveSec: 0,
        lastTime: det.time,
        maxConfidence: det.confidence
      });
    }

    const entry = map.get(sp.code);
    entry.detections.push(det);
    entry.totalActiveSec += det.durationSec;
    if (det.time > entry.lastTime) entry.lastTime = det.time;
    if (det.confidence > entry.maxConfidence) entry.maxConfidence = det.confidence;

    // Sessionizzazione: pause <= 180 secondi appartengono alla stessa presenza
    const lastSession = entry.sessions[entry.sessions.length - 1];
    if (lastSession && (det.time - lastSession.endTime) <= 180000) {
      lastSession.endTime = new Date(det.time.getTime() + det.durationSec * 1000);
      lastSession.activeSec += det.durationSec;
      lastSession.count += 1;
      lastSession.maxConf = Math.max(lastSession.maxConf, det.confidence);
    } else {
      entry.sessions.push({
        startTime: det.time,
        endTime: new Date(det.time.getTime() + det.durationSec * 1000),
        activeSec: det.durationSec,
        count: 1,
        maxConf: det.confidence
      });
    }
  }

  const list = Array.from(map.values()).map(item => {
    const totalPresenceSec = item.sessions.reduce((acc, s) => {
      return acc + Math.max(s.activeSec, Math.round((s.endTime - s.startTime) / 1000));
    }, 0);
    return {
      ...item,
      visitCount: item.sessions.length,
      totalPresenceSec
    };
  });

  // Ordina il registro dalla specie ascoltata più di recente
  list.sort((a, b) => b.lastTime - a.lastTime);
  return list;
}

function pickSimulatedCode() {
  // 35% di probabilità di ripetere una specie già presente (crea presenze multiple)
  if (state.detections.length > 0 && Math.random() < 0.35) {
    const recent = state.detections[Math.floor(Math.random() * state.detections.length)];
    return recent.code;
  }
  return SIMULATOR_CODES[Math.floor(Math.random() * SIMULATOR_CODES.length)];
}

function startLiveSimulation() {
  stopLiveSimulation();
  state.isLive = true;
  updateLiveStatusUI();
  state.liveTimer = setInterval(() => {
    if (state.isLive) {
      addDetection(pickSimulatedCode());
    }
  }, 6500);
}

function stopLiveSimulation() {
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }
  state.isLive = false;
  updateLiveStatusUI();
}

function updateLiveStatusUI() {
  const headerDot = document.getElementById('headerLiveDot');
  const headerText = document.getElementById('headerLiveText');
  const statusDot = document.getElementById('statusDot');
  const statusLabel = document.getElementById('statusLabel');
  const toggleBtn = document.getElementById('toggleLiveBtn');

  if (headerDot) headerDot.classList.toggle('paused', !state.isLive);
  if (statusDot) statusDot.classList.toggle('paused', !state.isLive);
  if (headerText) headerText.textContent = state.isLive ? 'LIVE' : 'PAUSA';
  if (statusLabel) statusLabel.textContent = state.isLive ? 'Ascolto simulato attivo' : 'Ascolto in pausa';
  if (toggleBtn) toggleBtn.textContent = state.isLive ? 'Pausa' : 'Riprendi';
}

/**
 * ============================================================================
 * 9. RENDERING VISTA LIVE (TELA PROPORZIONALE TAGLIA/FAMIGLIE + LOG AGGREGATO)
 * ============================================================================
 */
const LIFER_STAR_SVG = `<span class="lifer-star" title="Nuovo Lifer!"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3 6.1 20.4l1.2-6.5-4.8-4.6 6.6-.9L12 2.4z"/></svg></span>`;

function buildFreeStickerHTML(sp, pxPerCm, pulseCode) {
  // Altezza proporzionale in scala reale con limiti ergonomici su mobile/desktop
  const rawPx = Math.round((sp.lengthCm || 20) * pxPerCm);
  const sizePx = Math.max(36, Math.min(230, rawPx));
  const lifer = isSpeciesLifer(sp);
  const animClass = pulseCode === sp.code ? 'animate-sticker-pulse' : 'animate-sticker-in';

  return `
    <button
      type="button"
      class="sticker-free ${animClass}"
      data-open-sheet="${escapeHtml(sp.code)}"
      data-sheet-mode="live"
      aria-label="${escapeHtml(sp.it)}"
      style="width: ${sizePx}px; height: ${sizePx}px;"
    >
      ${lifer ? LIFER_STAR_SVG : ''}
      ${buildStickerImgHTML(sp, 'w-full h-full', '')}
    </button>
  `;
}

function renderStickerCanvas(aggregated) {
  const canvas = document.getElementById('stickerCanvas');
  const scaleBar = document.getElementById('scaleBar');
  if (!canvas) return;

  const pxPerCm = getPxPerCm();
  if (scaleBar) {
    scaleBar.style.width = `${Math.round(10 * pxPerCm)}px`;
  }

  if (!aggregated.length) {
    canvas.innerHTML = `
      <div class="w-full py-12 text-center space-y-2">
        <div class="text-xs font-medium text-muted-theme">Nessun canto rilevato in questa sessione.</div>
        <div class="font-mono-tech text-[10px] text-muted-theme">Premi "+ Rileva" o attiva l'ascolto per popolare la tela.</div>
      </div>
    `;
    return;
  }

  const pulseCode = state.lastPulsedCode;
  state.lastPulsedCode = null;

  if (state.layoutMode === 'family') {
    const groups = new Map();
    aggregated.forEach(item => {
      const groupName = item.species.group || item.species.family || 'Altre specie';
      if (!groups.has(groupName)) groups.set(groupName, []);
      groups.get(groupName).push(item.species);
    });

    const sortedGroups = Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'it'));
    canvas.innerHTML = `
      <div class="space-y-6">
        ${sortedGroups.map(([groupName, speciesArr]) => {
          const sortedSp = [...speciesArr].sort((a, b) => (a.lengthCm || 20) - (b.lengthCm || 20));
          return `
            <div class="space-y-2">
              <div class="flex items-center gap-2">
                <span class="font-mono-tech text-[10px] uppercase tracking-wider text-muted-theme">${escapeHtml(groupName)}</span>
                <span class="font-mono-tech text-[10px] text-muted-theme opacity-60">(${sortedSp.length})</span>
                <div class="flex-1 h-px" style="background-color: var(--border);"></div>
              </div>
              <div class="flex flex-wrap items-end gap-3 sm:gap-4 pt-1">
                ${sortedSp.map(sp => buildFreeStickerHTML(sp, pxPerCm, pulseCode)).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  } else {
    // Modalità 'size' (Taglia): ordinati dal più piccolo al più grande, allineati alla base, zero sovrapposizioni
    const bySize = [...aggregated]
      .map(item => item.species)
      .sort((a, b) => (a.lengthCm || 20) - (b.lengthCm || 20));

    canvas.innerHTML = `
      <div class="flex flex-wrap items-end justify-center gap-3 sm:gap-4">
        ${bySize.map(sp => buildFreeStickerHTML(sp, pxPerCm, pulseCode)).join('')}
      </div>
    `;
  }
}

function renderAggregatedLog(aggregated) {
  const container = document.getElementById('aggregatedLogList');
  const summaryPill = document.getElementById('logSummaryPill');
  if (!container) return;

  if (summaryPill) {
    summaryPill.textContent = `${aggregated.length} ${aggregated.length === 1 ? 'specie' : 'specie'}`;
  }

  if (!aggregated.length) {
    container.innerHTML = `
      <div class="surface-bg border border-theme rounded-2xl p-6 text-center text-xs text-muted-theme">
        Il registro acustico si aggiornerà automaticamente al primo canto rilevato.
      </div>
    `;
    return;
  }

  container.innerHTML = aggregated.map(item => {
    const sp = item.species;
    const lifer = isSpeciesLifer(sp);
    const expanded = state.expandedLogs.has(sp.code);
    const visitsLabel = item.visitCount === 1 ? '1 presenza' : `${item.visitCount} presenze`;

    return `
      <div id="log-row-${escapeHtml(sp.code)}" class="surface-bg border border-theme rounded-2xl overflow-hidden transition-colors">
        <div class="p-3 sm:p-3.5 flex items-center gap-3">
          <!-- Sticker Thumbnail (opens detail sheet) -->
          <button
            type="button"
            data-open-sheet="${escapeHtml(sp.code)}"
            data-sheet-mode="live"
            class="relative w-12 h-12 shrink-0 rounded-xl border border-theme flex items-center justify-center p-1 cursor-pointer hover:opacity-85 transition-opacity"
            style="background-color: var(--bg);"
            title="Apri scheda ${escapeHtml(sp.it)}"
          >
            ${buildStickerImgHTML(sp, 'w-full h-full', '')}
          </button>

          <!-- Main Row Info (toggles session history) -->
          <button
            type="button"
            data-toggle-log="${escapeHtml(sp.code)}"
            class="flex-1 min-w-0 text-left flex items-center justify-between gap-2 cursor-pointer"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs sm:text-sm font-bold truncate">${escapeHtml(sp.it)}</span>
                ${lifer ? `<span class="font-mono-tech text-[9px] font-semibold px-1.5 py-0.5 rounded-full pill-inverted">★ LIFER</span>` : ''}
              </div>
              <div class="text-[11px] text-muted-theme truncate">
                ${escapeHtml(sp.en)} · <span class="italic">${escapeHtml(sp.sci)}</span>
              </div>
              <div class="font-mono-tech text-[10px] text-muted-theme mt-0.5 flex items-center gap-2 flex-wrap">
                <span>${visitsLabel}</span>
                <span>·</span>
                <span>Presenza ${formatDuration(item.totalPresenceSec)}</span>
                <span>·</span>
                <span>Canto ${formatDuration(item.totalActiveSec)}</span>
              </div>
            </div>

            <div class="text-right shrink-0 space-y-0.5">
              <div class="font-mono-tech text-[11px] font-semibold">${formatShortTime(item.lastTime)}</div>
              <div class="font-mono-tech text-[10px] text-muted-theme">${item.maxConfidence}% · ${expanded ? '▲' : '▼'}</div>
            </div>
          </button>
        </div>

        ${expanded ? `
          <div class="border-t border-theme px-3.5 py-2.5 space-y-1.5" style="background-color: var(--bg);">
            <div class="flex items-center justify-between font-mono-tech text-[10px] text-muted-theme pb-1">
              <span>Cronologia presenze · Davanzale (Lombardia)</span>
              <a href="${escapeHtml(getEbirdSpeciesUrl(sp))}" target="_blank" rel="noopener noreferrer" class="underline hover:opacity-80">eBird ↗</a>
            </div>
            ${[...item.sessions].reverse().map((sess, idx) => `
              <div class="flex items-center justify-between text-[11px] font-mono-tech py-1 border-t border-theme first:border-t-0">
                <span>#${item.sessions.length - idx} · ${formatTime(sess.startTime)} → ${formatTime(sess.endTime)}</span>
                <span class="text-muted-theme">${formatDuration(sess.activeSec)} (${sess.maxConf}%)</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}

function renderLiveView() {
  const aggregated = aggregateDetections();
  const statSpecies = document.getElementById('statSpecies');
  const statDetections = document.getElementById('statDetections');
  const statLifersWrap = document.getElementById('statLifersWrap');
  const statLifers = document.getElementById('statLifers');

  if (statSpecies) statSpecies.textContent = String(aggregated.length);
  if (statDetections) statDetections.textContent = String(state.detections.length);

  if (statLifersWrap && statLifers) {
    if (state.lifeListLoaded) {
      const liferCount = aggregated.filter(a => isSpeciesLifer(a.species)).length;
      statLifers.textContent = String(liferCount);
      statLifersWrap.classList.remove('hidden');
    } else {
      statLifersWrap.classList.add('hidden');
    }
  }

  renderStickerCanvas(aggregated);
  renderAggregatedLog(aggregated);
}

/**
 * ============================================================================
 * 10. RENDERING BIRDDEX (3 LISTE: REGIONALE 264 · NAZIONALE 337 · MISTERIOSI 247)
 * ============================================================================
 */
function updateDexProgressCounters() {
  const regCat = getDexCatalogForScope('regional');
  const natCat = getDexCatalogForScope('national');
  const mysCat = getDexCatalogForScope('mystery');

  const regSeen = regCat.filter(sp => isSpeciesInLifeList(sp)).length;
  const natSeen = natCat.filter(sp => isSpeciesInLifeList(sp)).length;
  const mysSeen = mysCat.filter(sp => isSpeciesInLifeList(sp)).length;

  const pct = (n, tot) => tot > 0 ? ((n / tot) * 100).toFixed(1) : '0.0';

  const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setEl('dexRegPctBadge', `${pct(regSeen, regCat.length)}%`);
  setEl('dexRegCountSub', `${regSeen} / ${regCat.length} specie`);
  setEl('dexNatPctBadge', `${pct(natSeen, natCat.length)}%`);
  setEl('dexNatCountSub', `${natSeen} / ${natCat.length} specie`);
  setEl('dexMysPctBadge', `${pct(mysSeen, mysCat.length)}%`);
  setEl('dexMysCountSub', `${mysSeen} / ${mysCat.length} specie`);

  const activeCat = getDexCatalogForScope(state.dexScope);
  const activeSeen = state.dexScope === 'regional' ? regSeen : (state.dexScope === 'mystery' ? mysSeen : natSeen);
  const activePct = pct(activeSeen, activeCat.length);

  setEl('dexCountPill', `${activeSeen} / ${activeCat.length}`);
  setEl('dexPctPill', `${activePct}%`);
  setEl('dexProgressPct', `${activePct}% completato (${activeSeen} di ${activeCat.length})`);

  const bar = document.getElementById('dexProgressBar');
  if (bar) bar.style.width = `${activePct}%`;

  // Aggiorna stile pulsanti scope
  const scopeBtns = [
    ['dexScopeRegionalBtn', 'regional'],
    ['dexScopeNationalBtn', 'national'],
    ['dexScopeMysteryBtn', 'mystery']
  ];
  scopeBtns.forEach(([id, sc]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const active = state.dexScope === sc;
    btn.classList.toggle('pill-inverted', active);
    btn.classList.toggle('pill-outline', !active);
  });
}

function updateDexHeardIndicatorsOnly() {
  const heardCodes = new Set(state.detections.map(d => d.code));
  document.querySelectorAll('[data-dex-heard-dot]').forEach(dot => {
    const code = dot.getAttribute('data-dex-heard-dot');
    dot.classList.toggle('hidden', !heardCodes.has(code));
  });
}

function renderBirdDex(resetLimit = false) {
  updateDexProgressCounters();
  const grid = document.getElementById('dexGrid');
  const loadMoreWrap = document.getElementById('dexLoadMoreWrap');
  const loadMoreBtn = document.getElementById('dexLoadMoreBtn');
  if (!grid) return;

  if (resetLimit) state.dexVisibleLimit = 60;

  const catalog = getDexCatalogForScope(state.dexScope);
  const heardCodes = new Set(state.detections.map(d => d.code));
  const q = state.dexSearch.trim().toLowerCase();

  const filtered = catalog.filter(sp => {
    const seen = isSpeciesInLifeList(sp);
    const heard = heardCodes.has(sp.code);
    if (state.dexFilter === 'seen' && !seen) return false;
    if (state.dexFilter === 'missing' && seen) return false;
    if (state.dexFilter === 'heard' && !heard) return false;

    if (q) {
      const hay = `${sp.dexNum} ${sp.it} ${sp.en} ${sp.sci} ${sp.group || ''} ${sp.family || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="col-span-full surface-bg border border-theme rounded-2xl p-8 text-center text-xs text-muted-theme">
        Nessuna specie trovata con questi filtri.
      </div>
    `;
    if (loadMoreWrap) loadMoreWrap.classList.add('hidden');
    return;
  }

  const slice = filtered.slice(0, state.dexVisibleLimit);
  grid.innerHTML = slice.map(sp => {
    const seen = isSpeciesInLifeList(sp);
    const heard = heardCodes.has(sp.code);
    const imgExtra = seen ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-20 h-20 sm:w-24 sm:h-24 dex-silhouette';

    return `
      <button
        type="button"
        data-open-sheet="${escapeHtml(sp.code)}"
        data-sheet-mode="dex"
        class="dex-card rounded-2xl p-3 text-left flex flex-col justify-between gap-2 cursor-pointer"
      >
        <div class="flex items-center justify-between gap-1 font-mono-tech text-[10px] text-muted-theme">
          <span>${escapeHtml(sp.dexNum || '')}</span>
          <span class="flex items-center gap-1.5">
            <span data-dex-heard-dot="${escapeHtml(sp.code)}" class="w-2 h-2 rounded-full ${heard ? '' : 'hidden'}" style="background-color: var(--text);" title="Ascoltata oggi"></span>
            <span>${seen ? '✓' : '?'}</span>
          </span>
        </div>

        <div class="h-24 flex items-center justify-center">
          ${buildStickerImgHTML(sp, imgExtra, '')}
        </div>

        <div class="space-y-0.5 min-w-0">
          <div class="text-xs font-bold leading-snug truncate ${seen ? '' : 'text-muted-theme'}">
            ${seen ? escapeHtml(sp.it) : `??? · ${escapeHtml(sp.it)}`}
          </div>
          <div class="text-[10px] italic text-muted-theme truncate">${escapeHtml(sp.sci)}</div>
          <div class="pt-1.5 mt-1 border-t border-theme flex items-center justify-between font-mono-tech text-[9.5px] text-muted-theme gap-1">
            <span class="truncate">${escapeHtml(sp.group || sp.family || '')}</span>
            <span class="shrink-0">${sp.lengthCm ? `${sp.lengthCm} cm` : '—'}</span>
          </div>
        </div>
      </button>
    `;
  }).join('');

  if (loadMoreWrap && loadMoreBtn) {
    const remaining = filtered.length - slice.length;
    if (remaining > 0) {
      loadMoreWrap.classList.remove('hidden');
      loadMoreBtn.textContent = `Mostra altre specie (+${Math.min(60, remaining)} di ${remaining} rimanenti)`;
    } else {
      loadMoreWrap.classList.add('hidden');
    }
  }
}

function renderAll(forceDex = false) {
  renderLiveView();
  updateDexProgressCounters();
  if (forceDex || state.activeView === 'dex') {
    renderBirdDex(false);
  }
}

/**
 * ============================================================================
 * 11. SCHEDA DETTAGLIO SPECIE (COMPATTA IN LIVE / FULLSCREEN IN BIRDDEX)
 * ============================================================================
 */
function updateSheetStatsOnly(sp) {
  const agg = aggregateDetections().find(a => a.species.code === sp.code);
  const lenEl = document.getElementById('sheetLength');
  const visEl = document.getElementById('sheetVisits');
  const durEl = document.getElementById('sheetDuration');
  const jumpBtn = document.getElementById('jumpToLogBtn');

  if (lenEl) lenEl.textContent = sp.lengthCm ? `${sp.lengthCm} cm` : '—';
  if (visEl) visEl.textContent = agg ? String(agg.visitCount) : '0';
  if (durEl) durEl.textContent = agg ? formatDuration(agg.totalPresenceSec) : '—';
  if (jumpBtn) {
    jumpBtn.disabled = !agg;
    jumpBtn.classList.toggle('opacity-40', !agg);
  }
}

function renderSheetHeroSticker(sp) {
  const seen = isSpeciesInLifeList(sp);
  const showColor = seen || state.revealedInSheet;
  const heroWrap = document.getElementById('dexHeroStickerWrap');
  const revealBtn = document.getElementById('dexRevealBtn');
  const revealLabel = document.getElementById('dexRevealBtnLabel');

  if (heroWrap) {
    const cls = showColor ? 'w-full h-full' : 'w-full h-full dex-silhouette';
    heroWrap.innerHTML = buildStickerImgHTML(sp, cls, '');
  }

  if (revealBtn && revealLabel) {
    if (!seen) {
      revealBtn.classList.remove('hidden');
      revealLabel.textContent = state.revealedInSheet ? 'Nascondi sagoma' : 'Rivela specie';
    } else {
      revealBtn.classList.add('hidden');
    }
  }
}

function populateStickerSheet(sp, triggerAudio = false) {
  if (!sp) return;
  const isDex = state.activeSheetMode === 'dex';
  const backdrop = document.getElementById('stickerSheetBackdrop');
  const innerWrap = document.getElementById('sheetInnerWrap');
  const dexFsHeader = document.getElementById('dexFsHeader');
  const dexHeroStage = document.getElementById('dexHeroStage');
  const liveSheetHeader = document.getElementById('liveSheetHeader');

  if (backdrop) backdrop.classList.toggle('dex-fullscreen', isDex);
  if (innerWrap) {
    innerWrap.className = isDex
      ? 'max-w-lg mx-auto px-4 sm:px-6 py-4 space-y-4'
      : 'space-y-4';
  }
  if (dexFsHeader) dexFsHeader.classList.toggle('hidden', !isDex);
  if (dexHeroStage) {
    dexHeroStage.classList.toggle('hidden', !isDex);
    dexHeroStage.classList.toggle('flex', isDex);
  }
  if (liveSheetHeader) liveSheetHeader.classList.toggle('hidden', isDex);

  const seen = isSpeciesInLifeList(sp);
  const lifer = isSpeciesLifer(sp);
  const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

  // Popola intestazioni (sia Live che Fullscreen)
  setEl('sheetDexNum', sp.dexNum || '');
  setEl('sheetIt', sp.it);
  setEl('sheetEn', sp.en || '—');
  setEl('sheetSci', sp.sci);

  setEl('dexFsNum', sp.dexNum || '');
  setEl('dexFsIt', sp.it);
  setEl('dexFsEn', sp.en || '—');
  setEl('dexFsSci', sp.sci);

  const sheetLiferBadge = document.getElementById('sheetLiferBadge');
  const dexFsLiferBadge = document.getElementById('dexFsLiferBadge');
  if (sheetLiferBadge) sheetLiferBadge.classList.toggle('hidden', !lifer);
  if (dexFsLiferBadge) dexFsLiferBadge.classList.toggle('hidden', !lifer);

  // Sticker preview (Live) & Hero Sticker (BirdDex fullscreen)
  const livePreview = document.getElementById('sheetStickerPreview');
  if (livePreview && !isDex) {
    livePreview.innerHTML = buildStickerImgHTML(sp, 'w-full h-full', '');
  }
  if (isDex) {
    renderSheetHeroSticker(sp);
  }

  // Tassonomia pulita (usa sempre il gruppo italiano del CSV, senza codici sticker interni)
  const taxParts = [sp.order, sp.group || sp.family].filter(Boolean);
  setEl('sheetTaxonomy', taxParts.join(' · ') || 'Aves');

  // Voce BirdDex (descrizione + pulsante MP3 solo per Nazionale #001-#337)
  const dexEntryBox = document.getElementById('sheetDexEntryBox');
  const dexEntryEl = document.getElementById('sheetDexEntry');
  const voiceCtrl = document.getElementById('sheetVoiceControl');
  if (voiceCtrl) {
    const eligible = isNationalVoiceEligible(sp);
    voiceCtrl.classList.toggle('hidden', !eligible);
    voiceCtrl.classList.toggle('flex', eligible);
  }
  if (dexEntryBox && dexEntryEl) {
    if (sp.dexEntry) {
      dexEntryEl.textContent = sp.dexEntry;
      dexEntryBox.classList.remove('hidden');
    } else {
      dexEntryBox.classList.add('hidden');
    }
  }

  // Badge fenologia stile tipi Pokédex + Habitat
  const habBox = document.getElementById('sheetHabitatBox');
  const fenEl = document.getElementById('sheetFenologia');
  const habEl = document.getElementById('sheetHabitat');
  if (habBox && fenEl && habEl) {
    const badgesHTML = renderPhenologyBadgesHTML(sp.fenologia, sp.rarity);
    if (badgesHTML || sp.habitat) {
      fenEl.innerHTML = badgesHTML;
      habEl.textContent = sp.habitat ? `Habitat: ${sp.habitat}` : '';
      habEl.classList.toggle('hidden', !sp.habitat);
      habBox.classList.remove('hidden');
    } else {
      habBox.classList.add('hidden');
    }
  }

  // Statistiche acustiche
  updateSheetStatsOnly(sp);

  // Stato Life List & pulsante segna vista
  const statusEl = document.getElementById('sheetEbirdStatus');
  const toggleBtn = document.getElementById('sheetToggleLifeBtn');
  if (statusEl && toggleBtn) {
    if (seen) {
      statusEl.textContent = '✓ Presente nella tua Life List';
      toggleBtn.textContent = 'Rimuovi';
      toggleBtn.classList.remove('pill-inverted');
      toggleBtn.classList.add('pill-outline');
    } else {
      statusEl.textContent = state.lifeListLoaded ? '★ Mancante dalla tua Life List' : 'Non ancora segnata';
      toggleBtn.textContent = '+ Segna vista';
      toggleBtn.classList.add('pill-inverted');
      toggleBtn.classList.remove('pill-outline');
    }
  }

  // Link diretto alla scheda eBird
  const ebirdLink = document.getElementById('sheetEbirdLink');
  if (ebirdLink) ebirdLink.href = getEbirdSpeciesUrl(sp);

  if (triggerAudio) {
    voicePlayedForActiveSheet = false;
    stopDexVoice();
    if (state.autoplayCry) {
      playBirdCry(sp);
    } else {
      stopBirdCry();
      if (state.autoplayVoice && isNationalVoiceEligible(sp)) {
        playDexVoice(sp);
      }
    }
  }

  window.dispatchEvent(new CustomEvent('wb:sheet-populated', {
    detail: { species: sp, mode: state.activeSheetMode }
  }));
}

function openStickerSheet(code, mode = 'live') {
  const sp = findSpeciesAnywhere(code);
  if (!sp) return;
  playDexSfx(mode === 'dex' ? 'open' : 'select');
  state.activeSheetCode = sp.code;
  state.activeSheetMode = mode;
  state.revealedInSheet = false;

  if (mode === 'dex') {
    state.dexNavList = getDexCatalogForScope(state.dexScope);
    state.dexNavIndex = state.dexNavList.findIndex(item => item.code === sp.code);
    if (state.dexNavIndex === -1) {
      state.dexNavList = [sp];
      state.dexNavIndex = 0;
    }
    const sidebar = document.getElementById('dexGen5Sidebar');
    if (sidebar) sidebar.classList.remove('mobile-list-open');
    buildDexSidebarList();
  } else {
    state.dexNavList = [];
    state.dexNavIndex = -1;
  }

  const backdrop = document.getElementById('stickerSheetBackdrop');
  if (backdrop) {
    const hasUnderlyingModal = ['wbSquadModal', 'wbSquadPickerBg', 'wbMedalModal']
      .some(id => document.getElementById(id)?.classList.contains('open'));
    backdrop.classList.toggle('over-modal', hasUnderlyingModal);
    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
  }
  document.body.style.overflow = 'hidden';

  populateStickerSheet(sp, true);
  if (mode === 'dex') {
    highlightDexSidebarItem(state.dexNavIndex, false);
  }
}

function closeStickerSheet() {
  if (state.activeSheetCode) playDexSfx('close');
  clearTimeout(cryDebounceTimer);
  stopDexVoice();
  stopBirdCry();
  state.activeSheetCode = null;
  state.revealedInSheet = false;
  state.dexNavList = [];
  state.dexNavIndex = -1;
  const sidebar = document.getElementById('dexGen5Sidebar');
  if (sidebar) sidebar.classList.remove('mobile-list-open');
  const backdrop = document.getElementById('stickerSheetBackdrop');
  if (backdrop) {
    backdrop.classList.add('hidden');
    backdrop.classList.remove('flex', 'dex-fullscreen', 'over-modal');
  }
  document.body.style.overflow = '';
  window.dispatchEvent(new CustomEvent('wb:sheet-closed'));
}

/**
 * ============================================================================
 * 11B. NAVIGAZIONE POKÉDEX 5ª GEN (LISTA LATERALE + ROTELLA + SWIPE + FRECCE)
 * ============================================================================
 */
function getDexScopeTitle(scope) {
  if (scope === 'regional') return 'Regionale · Lombardia';
  if (scope === 'mystery') return 'Misteriosi · Italia';
  return 'Nazionale · Italia';
}

function buildDexSidebarList() {
  const listEl = document.getElementById('dexSideList');
  const titleEl = document.getElementById('dexSideTitle');
  if (!listEl) return;

  if (titleEl) titleEl.textContent = getDexScopeTitle(state.dexScope);
  const heardCodes = new Set(state.detections.map(d => d.code));

  listEl.innerHTML = state.dexNavList.map((item, idx) => {
    const seen = isSpeciesInLifeList(item);
    const heard = heardCodes.has(item.code);
    return `
      <button
        type="button"
        class="dex-side-item"
        data-dex-nav-idx="${idx}"
        data-dex-side-code="${escapeHtml(item.code)}"
      >
        <span class="flex items-center gap-1.5 min-w-0">
          <span class="dex-side-num font-mono-tech text-[10px] text-muted-theme shrink-0">${escapeHtml(item.dexNum || '')}</span>
          <span class="text-[11px] truncate ${seen ? '' : 'opacity-70'}">${escapeHtml(item.it)}</span>
        </span>
        <span class="dex-side-status font-mono-tech text-[10px] text-muted-theme shrink-0 flex items-center gap-1">
          ${heard ? '<span class="w-1.5 h-1.5 rounded-full inline-block" style="background-color: currentColor;"></span>' : ''}
          <span>${seen ? '✓' : '·'}</span>
        </span>
      </button>
    `;
  }).join('');
}

function updateSingleSidebarItem(sp) {
  if (!sp) return;
  const btn = document.querySelector(`[data-dex-side-code="${CSS.escape(sp.code)}"]`);
  if (!btn) return;
  const seen = isSpeciesInLifeList(sp);
  const nameSpan = btn.querySelector('span.truncate');
  const statusWrap = btn.querySelector('.dex-side-status span:last-child');
  if (nameSpan) nameSpan.classList.toggle('opacity-70', !seen);
  if (statusWrap) statusWrap.textContent = seen ? '✓' : '·';
}

function highlightDexSidebarItem(idx, smooth = true) {
  const listEl = document.getElementById('dexSideList');
  const subEl = document.getElementById('dexSideSub');
  const wheelLabel = document.getElementById('dexWheelPosLabel');
  const total = state.dexNavList.length;

  if (subEl && total > 0) subEl.textContent = `${idx + 1} / ${total}`;
  if (wheelLabel && state.dexNavList[idx]) {
    wheelLabel.textContent = state.dexNavList[idx].dexNum || `#${idx + 1}`;
  }

  if (!listEl) return;
  const prev = listEl.querySelector('.dex-side-item.active');
  if (prev) prev.classList.remove('active');

  const next = listEl.querySelector(`[data-dex-nav-idx="${idx}"]`);
  if (next) {
    next.classList.add('active');
    next.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' });
  }
}

function selectDexSpeciesAt(idx, debounceAudio = false) {
  const total = state.dexNavList.length;
  if (!total) return;
  const wrappedIdx = ((idx % total) + total) % total;
  if (wrappedIdx === state.dexNavIndex && state.activeSheetCode === state.dexNavList[wrappedIdx].code) return;

  const sp = state.dexNavList[wrappedIdx];
  state.dexNavIndex = wrappedIdx;
  state.activeSheetCode = sp.code;
  state.revealedInSheet = false;
  playDexSfx('tick');

  // Aggiorna scheda istantaneamente e gestisce verso + voce con debounce se scorrimento veloce
  clearTimeout(cryDebounceTimer);
  voicePlayedForActiveSheet = false;
  stopDexVoice();
  stopBirdCry();
  populateStickerSheet(sp, false);
  highlightDexSidebarItem(wrappedIdx, true);

  if (state.autoplayCry) {
    if (debounceAudio) {
      cryDebounceTimer = setTimeout(() => {
        if (state.activeSheetCode === sp.code) playBirdCry(sp);
      }, 260);
    } else {
      playBirdCry(sp);
    }
  } else if (state.autoplayVoice && isNationalVoiceEligible(sp)) {
    if (debounceAudio) {
      cryDebounceTimer = setTimeout(() => {
        if (state.activeSheetCode === sp.code) playDexVoice(sp);
      }, 260);
    } else {
      playDexVoice(sp);
    }
  }
}

function stepDexSpecies(delta, debounceAudio = true) {
  if (state.activeSheetMode !== 'dex' || !state.dexNavList.length) return;
  // Anima leggermente la zigrinatura della rotella
  nudgeWheelVisual(delta * 14);
  selectDexSpeciesAt(state.dexNavIndex + delta, debounceAudio);
  if (navigator.vibrate) {
    try { navigator.vibrate(6); } catch (e) {}
  }
}

function nudgeWheelVisual(pxDelta) {
  const drum = document.getElementById('dexWheelDrum');
  if (!drum) return;
  state.dexWheelVisualOffset = (state.dexWheelVisualOffset + pxDelta) % 18;
  drum.style.setProperty('--wheel-offset', `${state.dexWheelVisualOffset}px`);
}

function initDexWheel() {
  const drum = document.getElementById('dexWheelDrum');
  if (!drum) return;

  let dragging = false;
  let lastY = 0;
  let accumPx = 0;
  const STEP_PX = 18; // Ogni 18px di trascinamento verticale = 1 specie

  drum.addEventListener('pointerdown', e => {
    dragging = true;
    lastY = e.clientY;
    accumPx = 0;
    drum.classList.add('dragging');
    if (drum.setPointerCapture) {
      try { drum.setPointerCapture(e.pointerId); } catch (err) {}
    }
  });

  drum.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dy = e.clientY - lastY;
    lastY = e.clientY;
    accumPx += dy;
    nudgeWheelVisual(dy);

    const steps = Math.trunc(accumPx / STEP_PX);
    if (steps !== 0) {
      accumPx -= steps * STEP_PX;
      // Trascinare verso il basso avanza nella lista (+), verso l'alto torna indietro (-)
      selectDexSpeciesAt(state.dexNavIndex + steps, true);
      if (navigator.vibrate) {
        try { navigator.vibrate(5); } catch (err) {}
      }
    }
  });

  const endDrag = () => {
    dragging = false;
    drum.classList.remove('dragging');
  };
  drum.addEventListener('pointerup', endDrag);
  drum.addEventListener('pointercancel', endDrag);

  // Rotellina del mouse sopra la Jog Wheel
  drum.addEventListener('wheel', e => {
    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    stepDexSpecies(dir, true);
  }, { passive: false });
}

function initDexSwipe() {
  const mainCol = document.getElementById('dexFsMainCol');
  if (!mainCol) return;

  let startX = 0;
  let startY = 0;
  let tracking = false;

  mainCol.addEventListener('touchstart', e => {
    if (state.activeSheetMode !== 'dex' || e.touches.length !== 1) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });

  mainCol.addEventListener('touchend', e => {
    if (!tracking || state.activeSheetMode !== 'dex' || !e.changedTouches.length) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = e.changedTouches[0].clientY - startY;

    // Swipe orizzontale deciso (non interferisce con lo scroll verticale)
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (dx < 0) {
        stepDexSpecies(1, false);  // Swipe sinistra -> specie successiva
      } else {
        stepDexSpecies(-1, false); // Swipe destra -> specie precedente
      }
    }
  }, { passive: true });
}

window.openStickerSheet = openStickerSheet;

function toggleSpeciesInLifeList(sp) {
  if (!sp) return;
  const variants = getAllSciVariants(sp.sci);
  const currentlySeen = variants.some(v => state.lifeListSci.has(v));

  if (currentlySeen) {
    variants.forEach(v => state.lifeListSci.delete(v));
    playDexSfx('select');
  } else {
    state.lifeListSci.add(sp.sci.toLowerCase());
    state.lifeListLoaded = true;
    playDexSfx('reveal');
  }

  saveLifeList();
  renderAll(true);
  if (state.activeSheetCode === sp.code) {
    populateStickerSheet(sp, false);
    updateSingleSidebarItem(sp);
  }
}

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  const iconMoon = document.getElementById('iconMoon');
  const iconSun = document.getElementById('iconSun');
  if (iconMoon) iconMoon.classList.toggle('hidden', isDark);
  if (iconSun) iconSun.classList.toggle('hidden', !isDark);
  try {
    localStorage.setItem('wb_theme', isDark ? 'dark' : 'light');
  } catch (e) {}
}

function switchView(view) {
  state.activeView = view;
  const liveView = document.getElementById('liveView');
  const dexView = document.getElementById('birdDexView');
  const navLiveBtn = document.getElementById('navLiveBtn');
  const navDexBtn = document.getElementById('navDexBtn');

  const isDex = view === 'dex';
  if (liveView) liveView.classList.toggle('hidden', isDex);
  if (dexView) dexView.classList.toggle('hidden', !isDex);

  if (navLiveBtn) {
    navLiveBtn.classList.toggle('pill-inverted', !isDex);
    navLiveBtn.classList.toggle('text-muted-theme', isDex);
  }
  if (navDexBtn) {
    navDexBtn.classList.toggle('pill-inverted', isDex);
    navDexBtn.classList.toggle('text-muted-theme', !isDex);
  }

  if (isDex) {
    renderBirdDex(false);
  } else {
    renderLiveView();
  }
}

function openLifeModal() {
  const m = document.getElementById('lifeModalBackdrop');
  if (m) {
    m.classList.remove('hidden');
    m.classList.add('flex');
  }
}

function closeLifeModal() {
  const m = document.getElementById('lifeModalBackdrop');
  if (m) {
    m.classList.add('hidden');
    m.classList.remove('flex');
  }
}

function syncStickerSourceUI() {
  const cdnBtn = document.getElementById('srcCdnBtn');
  const localBtn = document.getElementById('srcLocalBtn');
  const note = document.getElementById('localPathNote');

  if (cdnBtn) {
    cdnBtn.classList.toggle('pill-inverted', !state.useLocalStickers);
    cdnBtn.classList.toggle('text-muted-theme', state.useLocalStickers);
  }
  if (localBtn) {
    localBtn.classList.toggle('pill-inverted', state.useLocalStickers);
    localBtn.classList.toggle('text-muted-theme', !state.useLocalStickers);
  }
  if (note) note.classList.toggle('hidden', !state.useLocalStickers);
}

function bindEvents() {
  // Event delegation globale per apertura schede e toggle registro
  document.addEventListener('click', e => {
    const sheetTrigger = e.target.closest('[data-open-sheet]');
    if (sheetTrigger) {
      const code = sheetTrigger.getAttribute('data-open-sheet');
      const mode = sheetTrigger.getAttribute('data-sheet-mode') || 'live';
      window.openStickerSheet(code, mode);
      return;
    }

    const logTrigger = e.target.closest('[data-toggle-log]');
    if (logTrigger) {
      const code = logTrigger.getAttribute('data-toggle-log');
      if (state.expandedLogs.has(code)) {
        state.expandedLogs.delete(code);
      } else {
        state.expandedLogs.add(code);
      }
      renderAggregatedLog(aggregateDetections());
    }
  });

  // Navigazione Live | BirdDex
  document.getElementById('navLiveBtn')?.addEventListener('click', () => switchView('live'));
  document.getElementById('navDexBtn')?.addEventListener('click', () => switchView('dex'));

  // Header Actions
  document.getElementById('autoplayToggleBtn')?.addEventListener('click', toggleAutoplayCry);
  document.getElementById('sfxToggleBtn')?.addEventListener('click', toggleSfx);
  document.getElementById('voiceToggleBtn')?.addEventListener('click', toggleAutoplayVoice);
  document.getElementById('openLifeModalBtn')?.addEventListener('click', openLifeModal);
  document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  });

  // Live Controls
  document.getElementById('toggleLiveBtn')?.addEventListener('click', () => {
    if (state.isLive) stopLiveSimulation();
    else startLiveSimulation();
  });
  document.getElementById('simulateOnceBtn')?.addEventListener('click', () => {
    addDetection(pickSimulatedCode());
  });
  document.getElementById('clearSessionBtn')?.addEventListener('click', () => {
    state.detections = [];
    state.expandedLogs.clear();
    renderAll(false);
    updateDexHeardIndicatorsOnly();
    showToast('Sessione azzerata');
  });

  // Layout Switcher (Taglia / Famiglie)
  document.querySelectorAll('.layout-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.layoutMode = btn.getAttribute('data-layout') || 'size';
      document.querySelectorAll('.layout-btn').forEach(b => {
        const active = b.getAttribute('data-layout') === state.layoutMode;
        b.classList.toggle('pill-inverted', active);
        b.classList.toggle('pill-outline', !active);
      });
      renderStickerCanvas(aggregateDetections());
    });
  });

  // BirdDex Scope Switcher (Regionale / Nazionale / Misteriosi)
  document.getElementById('dexScopeRegionalBtn')?.addEventListener('click', () => {
    state.dexScope = 'regional';
    renderBirdDex(true);
  });
  document.getElementById('dexScopeNationalBtn')?.addEventListener('click', () => {
    state.dexScope = 'national';
    renderBirdDex(true);
  });
  document.getElementById('dexScopeMysteryBtn')?.addEventListener('click', () => {
    state.dexScope = 'mystery';
    renderBirdDex(true);
  });

  // BirdDex Search & Filters
  document.getElementById('dexSearchInput')?.addEventListener('input', e => {
    state.dexSearch = e.target.value || '';
    renderBirdDex(true);
  });

  document.querySelectorAll('.dex-filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.dexFilter = btn.getAttribute('data-dex-filter') || 'all';
      document.querySelectorAll('.dex-filter-pill').forEach(b => {
        const active = b.getAttribute('data-dex-filter') === state.dexFilter;
        b.classList.toggle('pill-inverted', active);
        b.classList.toggle('pill-outline', !active);
      });
      renderBirdDex(true);
    });
  });

  document.getElementById('dexLoadMoreBtn')?.addEventListener('click', () => {
    state.dexVisibleLimit += 60;
    renderBirdDex(false);
  });

  document.getElementById('dexLoadDemoBtn')?.addEventListener('click', () => {
    state.lifeListSci = new Set(DEMO_LIFE_LIST.map(s => s.toLowerCase()));
    state.lifeListLoaded = true;
    saveLifeList();
    renderAll(true);
    showToast(`Life List Demo caricata (${state.lifeListSci.size} specie)`);
  });

  document.getElementById('dexOpenCsvBtn')?.addEventListener('click', openLifeModal);

  document.getElementById('dexNationalCsvInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importCustomDexCSV(String(reader.result || ''), 'national');
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('dexRegionalCsvInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importCustomDexCSV(String(reader.result || ''), 'regional');
    reader.readAsText(file);
    e.target.value = '';
  });

  // Detail Sheet & Fullscreen BirdDex Controls
  document.getElementById('closeSheetBtn')?.addEventListener('click', closeStickerSheet);
  document.getElementById('closeDexFsBtn')?.addEventListener('click', closeStickerSheet);
  document.getElementById('stickerSheetBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'stickerSheetBackdrop') closeStickerSheet();
  });

  // Navigazione Pokédex 5ª Gen: frecce UI, rotella, lista laterale, drawer mobile
  document.getElementById('dexFsPrevBtn')?.addEventListener('click', () => stepDexSpecies(-1, false));
  document.getElementById('dexFsNextBtn')?.addEventListener('click', () => stepDexSpecies(1, false));
  document.getElementById('dexWheelUpBtn')?.addEventListener('click', () => stepDexSpecies(-1, true));
  document.getElementById('dexWheelDownBtn')?.addEventListener('click', () => stepDexSpecies(1, true));

  document.getElementById('dexFsMobileListBtn')?.addEventListener('click', () => {
    document.getElementById('dexGen5Sidebar')?.classList.toggle('mobile-list-open');
  });
  document.getElementById('closeMobileSideListBtn')?.addEventListener('click', () => {
    document.getElementById('dexGen5Sidebar')?.classList.remove('mobile-list-open');
  });

  document.getElementById('dexSideList')?.addEventListener('click', e => {
    const itemBtn = e.target.closest('[data-dex-nav-idx]');
    if (!itemBtn) return;
    const idx = parseInt(itemBtn.getAttribute('data-dex-nav-idx'), 10);
    if (!Number.isNaN(idx)) {
      selectDexSpeciesAt(idx, false);
      document.getElementById('dexGen5Sidebar')?.classList.remove('mobile-list-open');
    }
  });

  initDexWheel();
  initDexSwipe();

  document.getElementById('sheetPlayCryBtn')?.addEventListener('click', () => {
    if (!birdCryAudio.paused) {
      stopBirdCry();
    } else {
      const sp = findSpeciesAnywhere(state.activeSheetCode);
      if (sp) playBirdCry(sp);
    }
  });

  document.getElementById('sheetCryFilterBtn')?.addEventListener('click', () => {
    state.proAudioOnly = !state.proAudioOnly;
    try {
      localStorage.setItem(WB_STORAGE_KEYS.PRO_AUDIO, state.proAudioOnly ? '1' : '0');
    } catch (e) {}
    syncCryFilterUI();
    playDexSfx('select');
    showToast(state.proAudioOnly ? 'Audio richiami: filtro PRO (puliti)' : 'Audio richiami: tutte le fonti');
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (sp) playBirdCry(sp);
  });

  document.getElementById('sheetSearchMapBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (!sp) return;
    playDexSfx('select');
    closeStickerSheet();
    // Chiude eventuali modali sottostanti (Medaglie, Squadra, Albero) per mostrare subito la Mappa
    const medClose = document.getElementById('wbMmClose');
    if (document.getElementById('wbMedalModal')?.classList.contains('open') && medClose) medClose.click();
    const sqClose = document.getElementById('wbSqmClose');
    if (document.getElementById('wbSquadModal')?.classList.contains('open') && sqClose) sqClose.click();
    document.getElementById('wbSquadPickerBg')?.classList.remove('open');
    document.getElementById('wbPhyloFsModal')?.classList.remove('open', 'is-landscape');
    if (window.wbNav && typeof window.wbNav.setActiveTab === 'function') {
      window.wbNav.setActiveTab('mappa');
    }
    setTimeout(() => {
      if (window.wbMap && typeof window.wbMap.searchClosestSpeciesOnMap === 'function') {
        window.wbMap.searchClosestSpeciesOnMap(sp);
      }
    }, 80);
  });

  document.getElementById('sheetCryNextBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (!sp || activeCryCandidates.length < 2) return;
    playDexSfx('tick');
    const nextIdx = (activeCryIndex + 1) % activeCryCandidates.length;
    const token = ++activeCryFetchToken;
    tryPlayCandidateAt(nextIdx, token, sp);
  });

  document.getElementById('sheetPlayVoiceBtn')?.addEventListener('click', () => {
    if (!dexVoiceAudio.paused) {
      stopDexVoice();
    } else {
      const sp = findSpeciesAnywhere(state.activeSheetCode);
      if (sp) playDexVoice(sp);
    }
  });

  document.getElementById('dexFsReplayBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (sp) playBirdCry(sp);
  });

  document.getElementById('dexHeroStickerBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (!sp) return;
    const seen = isSpeciesInLifeList(sp);
    if (!seen && !state.revealedInSheet) {
      state.revealedInSheet = true;
      playDexSfx('reveal');
      renderSheetHeroSticker(sp);
    } else {
      playBirdCry(sp);
    }
  });

  document.getElementById('dexRevealBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (!sp) return;
    state.revealedInSheet = !state.revealedInSheet;
    playDexSfx(state.revealedInSheet ? 'reveal' : 'select');
    renderSheetHeroSticker(sp);
  });

  document.getElementById('sheetToggleLifeBtn')?.addEventListener('click', () => {
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (sp) toggleSpeciesInLifeList(sp);
  });

  document.getElementById('jumpToLogBtn')?.addEventListener('click', () => {
    const code = state.activeSheetCode;
    closeStickerSheet();
    switchView('live');
    if (window.wbNav && typeof window.wbNav.syncTab === 'function') {
      window.wbNav.syncTab('sonar');
    }
    if (code) {
      state.expandedLogs.add(code);
      renderAggregatedLog(aggregateDetections());
      setTimeout(() => {
        const row = document.getElementById(`log-row-${code}`);
        if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  });

  // eBird Modal Controls
  document.getElementById('closeLifeModalBtn')?.addEventListener('click', closeLifeModal);
  document.getElementById('lifeModalBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'lifeModalBackdrop') closeLifeModal();
  });

  document.getElementById('csvFileInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    importEbirdCsvFile(file, closeLifeModal);
    e.target.value = '';
  });

  document.getElementById('loadDemoListBtn')?.addEventListener('click', () => {
    state.lifeListSci = new Set(DEMO_LIFE_LIST.map(s => s.toLowerCase()));
    state.lifeListLoaded = true;
    saveLifeList();
    renderAll(true);
    closeLifeModal();
    showToast(`Life List Demo caricata (${state.lifeListSci.size} specie)`);
  });

  document.getElementById('clearLifeListBtn')?.addEventListener('click', () => {
    state.lifeListSci.clear();
    state.lifeListLoaded = false;
    saveLifeList();
    renderAll(true);
    showToast('Life List svuotata');
  });

  document.getElementById('srcCdnBtn')?.addEventListener('click', () => {
    state.useLocalStickers = false;
    syncStickerSourceUI();
    renderAll(true);
    showToast('Sorgente sticker: CDN Online');
  });

  document.getElementById('srcLocalBtn')?.addEventListener('click', () => {
    state.useLocalStickers = true;
    syncStickerSourceUI();
    renderAll(true);
    showToast('Sorgente sticker: Cartella Locale (Pi)');
  });

  const saveAndVerifyXcKey = async (val, runTest = true) => {
    const clean = String(val || '').trim();
    const statusEl = document.getElementById('xcApiKeyStatus');
    try {
      if (clean) localStorage.setItem(WB_STORAGE_KEYS.XC_KEY, clean);
      else localStorage.removeItem(WB_STORAGE_KEYS.XC_KEY);
    } catch (e) {}
    cryCache.clear();
    if (!clean) {
      if (statusEl) {
        statusEl.textContent = 'Chiave Xeno-Canto rimossa.';
        statusEl.classList.remove('hidden');
      }
      showToast('Chiave Xeno-Canto rimossa');
      return;
    }
    if (!runTest) return;
    if (statusEl) {
      statusEl.textContent = 'Verifica chiave Xeno-Canto v3 in corso…';
      statusEl.classList.remove('hidden');
    }
    const check = typeof verifyXenoCantoKey === 'function'
      ? await verifyXenoCantoKey(clean)
      : { ok: true, msg: 'Chiave salvata' };
    if (statusEl) {
      statusEl.textContent = check.ok ? `✓ ${check.msg}` : `✕ Errore Xeno-Canto: ${check.msg}`;
      statusEl.classList.remove('hidden');
    }
    showToast(check.ok ? 'Chiave Xeno-Canto attiva!' : `Errore Xeno-Canto: ${check.msg}`);
  };

  document.getElementById('xcApiKeySaveBtn')?.addEventListener('click', () => {
    const inp = document.getElementById('xcApiKeyInput');
    if (inp) saveAndVerifyXcKey(inp.value, true);
  });
  document.getElementById('xcApiKeyInput')?.addEventListener('change', (e) => {
    saveAndVerifyXcKey(e.target.value, true);
  });

  // Tasto ESC chiude modali/schede + Frecce tastiera in BirdDex Fullscreen
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeStickerSheet();
      closeLifeModal();
      return;
    }

    if (state.activeSheetCode && state.activeSheetMode === 'dex') {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepDexSpecies(1, true);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepDexSpecies(-1, true);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        stepDexSpecies(10, true);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        stepDexSpecies(-10, true);
      }
    }
  });
}

function init() {
  // Ripristina tema, autoplay e Life List salvati
  try {
    const savedTheme = localStorage.getItem('wb_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      applyTheme(savedTheme);
    }
    const savedAuto = localStorage.getItem('wb_autoplay_cry');
    if (savedAuto !== null) {
      state.autoplayCry = savedAuto === '1';
    }
    const savedVoice = localStorage.getItem('wb_autoplay_voice');
    if (savedVoice !== null) {
      state.autoplayVoice = savedVoice === '1';
    }
    const savedSfx = localStorage.getItem('wb_sfx_enabled');
    if (savedSfx !== null) {
      state.sfxEnabled = savedSfx === '1';
    }
    const savedProAudio = localStorage.getItem(WB_STORAGE_KEYS.PRO_AUDIO);
    if (savedProAudio !== null) {
      state.proAudioOnly = savedProAudio === '1';
    }
    const xcInput = document.getElementById('xcApiKeyInput');
    if (xcInput) {
      xcInput.value = localStorage.getItem(WB_STORAGE_KEYS.XC_KEY) || '';
    }
    const savedLife = localStorage.getItem('wb_lifelist_sci');
    if (savedLife) {
      const arr = JSON.parse(savedLife);
      if (Array.isArray(arr) && arr.length) {
        state.lifeListSci = new Set(arr.map(s => String(s).toLowerCase()));
        state.lifeListLoaded = true;
      }
    }
  } catch (e) {}

  syncAutoplayUI();
  syncVoiceUI();
  syncSfxUI();
  syncCryFilterUI();
  syncStickerSourceUI();
  updateLifeListUI();
  bindEvents();

  // Popola la sessione Live iniziale con 5 canti realistici dal davanzale
  const now = Date.now();
  const initialSeeds = [
    { code: 'eurrob1', offsetSec: 210, dur: 9 },
    { code: 'eurbla',  offsetSec: 150, dur: 15 },
    { code: 'gretit1', offsetSec: 95,  dur: 6 },
    { code: 'blutit',  offsetSec: 50,  dur: 6 },
    { code: 'eurrob1', offsetSec: 18,  dur: 6 }
  ];
  initialSeeds.forEach(s => {
    addDetection(s.code, s.dur, new Date(now - s.offsetSec * 1000));
  });

  renderAll(true);
  startLiveSimulation();
  loadHuashuIndex();
  loadVoiceAudioIndex();
}

window.addEventListener('DOMContentLoaded', init);
window.addEventListener('wb:lifelist-updated', () => {
  updateLifeListUI();
  renderAll(true);
});

window.openStickerSheet = openStickerSheet;
window.populateStickerSheet = populateStickerSheet;
window.renderAll = renderAll;
window.renderBirdDex = renderBirdDex;
window.renderLiveView = renderLiveView;
