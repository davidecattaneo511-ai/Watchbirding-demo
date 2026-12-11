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
  birdCryAudio.onloadeddata = null;
  birdCryAudio.oncanplay = null;
  try {
    birdCryAudio.pause();
    birdCryAudio.currentTime = 0;
  } catch (e) {
    // Ignora errori di reset audio
  }
  setBirdSingingState(false);
  updateCryPlayerUI('Verso specie', 'Tocca ▶ per ascoltare il richiamo', false);
}

const CRY_CACHE_LS_KEY = 'wb_cry_cache_v2';
const CRY_CACHE_TTL_MS = 7 * 24 * 3600 * 1000;

function readPersistentCryCache(cacheKey) {
  try {
    const raw = localStorage.getItem(CRY_CACHE_LS_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    const entry = obj && obj[cacheKey];
    if (entry && Array.isArray(entry.c) && (Date.now() - Number(entry.t || 0)) < CRY_CACHE_TTL_MS) {
      return entry.c;
    }
  } catch (_) {}
  return null;
}

function writePersistentCryCache(cacheKey, candidates) {
  if (!candidates || !candidates.length) return;
  try {
    const raw = localStorage.getItem(CRY_CACHE_LS_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(obj);
    if (keys.length > 120) {
      keys.sort((a, b) => (obj[a]?.t || 0) - (obj[b]?.t || 0)).slice(0, 30).forEach(k => delete obj[k]);
    }
    obj[cacheKey] = { t: Date.now(), c: candidates.slice(0, 5) };
    localStorage.setItem(CRY_CACHE_LS_KEY, JSON.stringify(obj));
  } catch (_) {}
}

async function fetchCryCandidates(sp, onQuickBatch = null) {
  if (!sp || !sp.sci) return [];
  const hasXcKey = Boolean((localStorage.getItem(WB_STORAGE_KEYS.XC_KEY) || '').trim());
  const cacheKey = `${sp.sci.toLowerCase()}|${state.proAudioOnly ? 'pro' : 'all'}|${hasXcKey ? 'xc' : 'in'}`;
  if (cryCache.has(cacheKey)) return cryCache.get(cacheKey);

  const persisted = readPersistentCryCache(cacheKey);
  if (persisted && persisted.length) {
    cryCache.set(cacheKey, persisted);
    return persisted;
  }

  const candidates = await fetchBestBirdAudioCandidates(sp, {
    proOnly: state.proAudioOnly,
    onQuickBatch: (quickList) => {
      if (quickList && quickList.length) writePersistentCryCache(cacheKey, quickList);
      if (typeof onQuickBatch === 'function') onQuickBatch(quickList);
    }
  });
  cryCache.set(cacheKey, candidates);
  writePersistentCryCache(cacheKey, candidates);
  return candidates;
}

function prefetchBirdCryMeta(sp) {
  if (!sp || !sp.sci) return;
  const hasXcKey = Boolean((localStorage.getItem(WB_STORAGE_KEYS.XC_KEY) || '').trim());
  const cacheKey = `${sp.sci.toLowerCase()}|${state.proAudioOnly ? 'pro' : 'all'}|${hasXcKey ? 'xc' : 'in'}`;
  if (cryCache.has(cacheKey) || readPersistentCryCache(cacheKey)) return;
  fetchCryCandidates(sp).catch(() => {});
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

  // Se uno stream resta bloccato oltre 2s senza iniziare a bufferizzare, passa subito al prossimo
  cryStallTimer = setTimeout(advanceNext, 2000);

  birdCryAudio.onloadeddata = () => {
    clearTimeout(cryStallTimer);
  };
  birdCryAudio.oncanplay = () => {
    clearTimeout(cryStallTimer);
  };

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
  let startedQuick = false;
  const candidates = await fetchCryCandidates(sp, (quickBatch) => {
    if (token !== activeCryFetchToken || startedQuick || !quickBatch.length) return;
    startedQuick = true;
    activeCryCandidates = quickBatch;
    updateCryNextBtnUI();
    tryPlayCandidateAt(0, token, sp);
  });
  if (token !== activeCryFetchToken) return;

  if (!candidates.length && !startedQuick) {
    updateCryPlayerUI('Nessun audio trovato', 'Apri la scheda eBird per i richiami ↗', false);
    if (state.autoplayVoice && isNationalVoiceEligible(sp) && !voicePlayedForActiveSheet) {
      scheduleDexVoice(sp, 250);
    }
    return;
  }

  if (!startedQuick) {
    activeCryCandidates = candidates;
    updateCryNextBtnUI();
    tryPlayCandidateAt(0, token, sp);
  } else if (candidates.length) {
    // Mantiene la traccia in riproduzione al posto 0 e aggiunge eventuali altri candidati in coda per "Successivo"
    const currentUrl = activeCryCandidates[activeCryIndex]?.url;
    const extras = candidates.filter(c => c.url !== currentUrl);
    if (currentUrl) {
      const curItem = activeCryCandidates[activeCryIndex];
      activeCryCandidates = [curItem, ...extras];
      activeCryIndex = 0;
    } else {
      activeCryCandidates = candidates;
    }
    updateCryNextBtnUI();
  }
}

/**
 * ============================================================================
 * 7A. MOTORE DESCRIZIONI VOCALI MP3 (SOLO BIRDDEX NAZIONALE #001-#337)
 *     Priorità al NOME italiano per tollerare scostamenti di numerazione
 * ============================================================================
 */
function isNationalVoiceEligible(sp) {
  return !!(sp && typeof sp.dexId === 'number' && sp.dexId >= 1 && sp.dexId <= 584);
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
function addDetection(code, customDuration = null, customTime = null, customConfidence = null) {
  const sp = getSpeciesByCode(code);
  if (!sp) return;

  const parsedConf = customConfidence != null && Number.isFinite(Number(customConfidence))
    ? Math.max(1, Math.min(100, Math.round(Number(customConfidence) <= 1 ? Number(customConfidence) * 100 : Number(customConfidence))))
    : Math.round((0.76 + Math.random() * 0.23) * 100);

  const det = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    code: sp.code,
    time: customTime instanceof Date ? customTime : new Date(),
    confidence: parsedConf,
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

let birdnetEventSource = null;
let birdnetPollTimer = null;
const seenBirdnetIds = new Set();

function getDefaultBirdNetUrl() {
  return /Android/i.test(navigator.userAgent || '')
    ? 'http://127.0.0.1:8080'
    : 'http://127.0.0.1:8081';
}

function normalizeBirdNetUrl(raw) {
  let clean = String(raw || '').trim();
  if (!clean) clean = getDefaultBirdNetUrl();
  if (!/^https?:\/\//i.test(clean)) clean = `http://${clean}`;
  clean = clean.replace(/\/+$/, '').replace(/\/api(?:\/v2.*)?$/i, '');
  return clean;
}

function resolveBirdNetSpecies(item) {
  if (!item || typeof item !== 'object') return null;
  const code = String(item.speciesCode || item.species_code || item.code || '').trim();
  if (code && typeof getSpeciesByCode === 'function') {
    const byCode = getSpeciesByCode(code);
    if (byCode) return byCode;
  }
  const sci = String(item.scientificName || item.scientific_name || (item.species && item.species.scientificName) || '').trim();
  if (sci && typeof findSpeciesBySci === 'function') {
    const bySci = findSpeciesBySci(sci);
    if (bySci) return bySci;
  }
  const common = String(item.commonName || item.common_name || '').trim().toLowerCase();
  if (common && Array.isArray(SPECIES)) {
    return SPECIES.find(s => s.en.toLowerCase() === common || s.it.toLowerCase() === common) || null;
  }
  return null;
}

function parseBirdNetTime(item) {
  if (item && (item.timestamp || item.endTime || item.beginTime)) {
    const dt = new Date(item.timestamp || item.endTime || item.beginTime);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  if (item && item.date && item.time) {
    const cleanTime = String(item.time).split('.')[0];
    const dt = new Date(`${item.date}T${cleanTime}`);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  return new Date();
}

function ingestBirdNetDetection(rawItem) {
  const item = rawItem && rawItem.data && !rawItem.scientificName && !rawItem.speciesCode ? rawItem.data : rawItem;
  if (!item || typeof item !== 'object' || (state.birdnetConnected && !state.isLive)) return false;
  const sci = item.scientificName || item.scientific_name || '';
  const code = item.speciesCode || item.species_code || '';
  if (!sci && !code && !item.commonName) return false;
  const dedupKey = item.id != null
    ? `id:${item.id}`
    : `raw:${code || sci}|${item.date || ''}|${item.time || ''}|${item.confidence || ''}`;
  if (seenBirdnetIds.has(dedupKey)) return false;
  seenBirdnetIds.add(dedupKey);
  if (seenBirdnetIds.size > 500) {
    const first = seenBirdnetIds.values().next().value;
    if (first !== undefined) seenBirdnetIds.delete(first);
  }
  const sp = resolveBirdNetSpecies(item);
  if (!sp) return false;
  let dur = 3;
  if (item.duration != null && Number.isFinite(Number(item.duration))) {
    dur = Math.max(3, Math.round(Number(item.duration)));
  } else if (item.beginTime && item.endTime) {
    const diffSec = Math.round((new Date(item.endTime).getTime() - new Date(item.beginTime).getTime()) / 1000);
    if (Number.isFinite(diffSec) && diffSec > 0) dur = Math.max(3, diffSec);
  }
  addDetection(sp.code, dur, parseBirdNetTime(item), item.confidence);
  return true;
}

async function fetchRecentBirdNetDetections(baseUrl, limit = 8) {
  const res = await fetch(`${baseUrl}/api/v2/detections?limit=${limit}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const payload = await res.json();
  const rows = Array.isArray(payload)
    ? payload
    : (Array.isArray(payload?.data)
        ? payload.data
        : (Array.isArray(payload?.detections) ? payload.detections : []));
  rows.slice().reverse().forEach(ingestBirdNetDetection);
  return rows.length;
}

function clearBirdNetHandles() {
  if (birdnetEventSource) {
    try { birdnetEventSource.close(); } catch (_) {}
    birdnetEventSource = null;
  }
  if (birdnetPollTimer) {
    clearInterval(birdnetPollTimer);
    birdnetPollTimer = null;
  }
}

function startBirdNetFastSync(url) {
  if (birdnetPollTimer) {
    clearInterval(birdnetPollTimer);
    birdnetPollTimer = null;
  }
  let failCount = 0;
  const tick = async () => {
    try {
      await fetchRecentBirdNetDetections(url, 8);
      failCount = 0;
      if (!state.birdnetConnected) {
        state.birdnetConnected = true;
        state.birdnetConnecting = false;
        state.birdnetLastError = '';
        if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
        updateLiveStatusUI();
      }
    } catch (err) {
      failCount++;
      if (failCount >= 3) {
        state.birdnetConnected = false;
        state.birdnetConnecting = false;
        state.birdnetLastError = `BirdNET-Go non raggiungibile (${url})`;
        if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
        updateLiveStatusUI();
      }
    }
  };
  tick();
  birdnetPollTimer = setInterval(tick, 1200);
}

function connectBirdNetGo(rawUrl, options = {}) {
  const { silent = false } = options;
  const url = normalizeBirdNetUrl(rawUrl);
  clearBirdNetHandles();
  if (state.liveTimer) {
    clearInterval(state.liveTimer);
    state.liveTimer = null;
  }

  state.birdnetUrl = url;
  state.birdnetConnecting = true;
  state.birdnetConnected = false;
  state.birdnetLastError = '';
  state.isLive = true;
  try { localStorage.setItem(WB_STORAGE_KEYS.BIRDNET_URL, url); } catch (e) {}

  if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
  updateLiveStatusUI();

  // Polling rapido ogni 1.2s su /api/v2/detections (payload.data) garantisce sincronizzazione anche se SSE usa nomi evento custom
  startBirdNetFastSync(url);

  if (typeof EventSource === 'undefined') return;

  try {
    const es = new EventSource(`${url}/api/v2/detections/stream`);
    birdnetEventSource = es;

    const handleEvent = (ev) => {
      if (!ev || !ev.data) return;
      try {
        const parsed = JSON.parse(ev.data);
        if (Array.isArray(parsed)) parsed.forEach(ingestBirdNetDetection);
        else if (parsed && Array.isArray(parsed.data)) parsed.data.slice().reverse().forEach(ingestBirdNetDetection);
        else ingestBirdNetDetection(parsed);
      } catch (_) {}
    };

    es.onopen = () => {
      if (birdnetEventSource !== es) return;
      state.birdnetConnecting = false;
      state.birdnetConnected = true;
      state.birdnetLastError = '';
      if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
      updateLiveStatusUI();
      fetchRecentBirdNetDetections(url, 8).catch(() => {});
      if (!silent) showToast('Connesso a BirdNET-Go locale!');
    };

    es.onmessage = handleEvent;
    ['detection', 'detections', 'detection_created', 'detection_updated', 'new_detection', 'new_detections'].forEach(evName => {
      es.addEventListener(evName, handleEvent);
    });

    es.onerror = () => {
      if (birdnetEventSource !== es) return;
      // Il timer fast-sync mantiene la connessione attiva e rileva eventuale disconnessione reale
    };
  } catch (_) {}
}

let phoneMicStream = null;
let phoneMicCtx = null;
let phoneMicSource = null;
let phoneMicProcessor = null;
let phoneMicMuteGain = null;
let phoneMicSamples = [];
let phoneMicSampleCount = 0;
let phoneMicSending = false;
const PHONE_MIC_TARGET_RATE = 48000;
const PHONE_MIC_CHUNK_SAMPLES = 9600; // 200ms @ 48kHz per latenza minima

function resampleFloatToInt16(float32Buf, srcRate, dstRate) {
  if (!float32Buf || !float32Buf.length) return new Int16Array(0);
  if (srcRate === dstRate) {
    const out = new Int16Array(float32Buf.length);
    for (let i = 0; i < float32Buf.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Buf[i]));
      out[i] = s < 0 ? s * 32768 : s * 32767;
    }
    return out;
  }
  const ratio = srcRate / dstRate;
  const outLen = Math.max(1, Math.round(float32Buf.length / ratio));
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = float32Buf[idx] || 0;
    const b = float32Buf[Math.min(idx + 1, float32Buf.length - 1)] || a;
    const s = Math.max(-1, Math.min(1, a + (b - a) * frac));
    out[i] = s < 0 ? s * 32768 : s * 32767;
  }
  return out;
}

async function flushPhoneMicChunk(force = false) {
  if (!state.birdnetMicActive || !state.birdnetUrl || phoneMicSending) return;
  if (!force && phoneMicSampleCount < PHONE_MIC_CHUNK_SAMPLES) return;
  if (!phoneMicSampleCount) return;

  const merged = new Int16Array(phoneMicSampleCount);
  let offset = 0;
  for (const seg of phoneMicSamples) {
    merged.set(seg, offset);
    offset += seg.length;
  }
  phoneMicSamples = [];
  phoneMicSampleCount = 0;

  phoneMicSending = true;
  try {
    await fetch(`${state.birdnetUrl}/api/phone-audio`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Sample-Rate': String(PHONE_MIC_TARGET_RATE),
        'X-Channels': '1'
      },
      body: new Uint8Array(merged.buffer),
      cache: 'no-store'
    });
  } catch (_) {
    // Mantiene lo stream resiliente anche su brevi cali Wi-Fi
  } finally {
    phoneMicSending = false;
  }
}

async function startPhoneMicToBirdNet() {
  if (!state.birdnetUrl) {
    showToast('Inserisci e connetti prima URL BirdNET-Go');
    return;
  }
  if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast('Su iPhone il microfono richiede HTTPS: usa l\'URL https://... di avvia_tunnel_https.bat');
    return;
  }
  if (!state.birdnetConnected) {
    connectBirdNetGo(state.birdnetUrl, { silent: true });
  }

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error('AudioContext non supportato');
    phoneMicCtx = new AudioCtx({ sampleRate: PHONE_MIC_TARGET_RATE });
    if (phoneMicCtx.state === 'suspended') {
      await phoneMicCtx.resume();
    }

    phoneMicStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1
      }
    });

    const srcRate = phoneMicCtx.sampleRate || PHONE_MIC_TARGET_RATE;
    phoneMicSource = phoneMicCtx.createMediaStreamSource(phoneMicStream);
    phoneMicProcessor = phoneMicCtx.createScriptProcessor(4096, 1, 1);
    phoneMicMuteGain = phoneMicCtx.createGain();
    phoneMicMuteGain.gain.value = 0;

    phoneMicSamples = [];
    phoneMicSampleCount = 0;
    state.birdnetMicActive = true;

    phoneMicProcessor.onaudioprocess = (ev) => {
      if (!state.birdnetMicActive) return;
      const input = ev.inputBuffer.getChannelData(0);
      const pcm = resampleFloatToInt16(input, srcRate, PHONE_MIC_TARGET_RATE);
      if (pcm.length) {
        phoneMicSamples.push(pcm);
        phoneMicSampleCount += pcm.length;
        // Limita coda locale in memoria a 2s max se la rete rallenta
        if (phoneMicSampleCount > PHONE_MIC_TARGET_RATE * 2) {
          phoneMicSamples = [pcm];
          phoneMicSampleCount = pcm.length;
        }
        if (phoneMicSampleCount >= PHONE_MIC_CHUNK_SAMPLES) {
          flushPhoneMicChunk(false);
        }
      }
    };

    phoneMicSource.connect(phoneMicProcessor);
    phoneMicProcessor.connect(phoneMicMuteGain);
    phoneMicMuteGain.connect(phoneMicCtx.destination);

    if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
    updateLiveStatusUI();
    showToast('Microfono telefono attivo -> stream verso BirdNET-Go!');
  } catch (err) {
    await stopPhoneMicToBirdNet(true);
    showToast(`Microfono non disponibile: ${err?.message || 'permesso negato'}`);
  }
}

async function stopPhoneMicToBirdNet(silent = false) {
  state.birdnetMicActive = false;
  phoneMicSamples = [];
  phoneMicSampleCount = 0;
  try { phoneMicProcessor?.disconnect(); } catch (_) {}
  try { phoneMicSource?.disconnect(); } catch (_) {}
  try { phoneMicMuteGain?.disconnect(); } catch (_) {}
  if (phoneMicStream) {
    try { phoneMicStream.getTracks().forEach(t => t.stop()); } catch (_) {}
    phoneMicStream = null;
  }
  if (phoneMicCtx) {
    try { await phoneMicCtx.close(); } catch (_) {}
    phoneMicCtx = null;
  }
  phoneMicProcessor = null;
  phoneMicSource = null;
  phoneMicMuteGain = null;
  if (state.birdnetUrl) {
    fetch(`${state.birdnetUrl}/api/phone-audio/stop`, { method: 'POST' }).catch(() => {});
  }
  if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
  updateLiveStatusUI();
  if (!silent) showToast('Microfono telefono fermato');
}

function togglePhoneMicToBirdNet() {
  if (state.birdnetMicActive) stopPhoneMicToBirdNet(false);
  else startPhoneMicToBirdNet();
}

function disconnectBirdNetGo(resumeSimulation = true, clearSaved = true) {
  if (state.birdnetMicActive) {
    stopPhoneMicToBirdNet(true);
  }
  clearBirdNetHandles();
  state.birdnetConnected = false;
  state.birdnetConnecting = false;
  state.birdnetLastError = '';
  if (clearSaved) {
    state.birdnetUrl = '';
    try { localStorage.removeItem(WB_STORAGE_KEYS.BIRDNET_URL); } catch (e) {}
  }
  if (typeof syncBirdNetUI === 'function') syncBirdNetUI();
  if (resumeSimulation) {
    startLiveSimulation();
    showToast('BirdNET-Go scollegato · ritorno a Simulazione');
  } else {
    updateLiveStatusUI();
  }
}

function startLiveSimulation() {
  stopLiveSimulation();
  state.isLive = true;
  updateLiveStatusUI();
  state.liveTimer = setInterval(() => {
    if (state.isLive && !state.birdnetConnected) {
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
  if (headerText) {
    if (state.birdnetMicActive) headerText.textContent = 'MIC->PC';
    else if (state.birdnetConnecting) headerText.textContent = 'CONN...';
    else if (state.birdnetConnected) headerText.textContent = state.isLive ? 'BIRDNET' : 'PAUSA';
    else headerText.textContent = state.isLive ? 'LIVE' : 'PAUSA';
  }
  if (statusLabel) {
    if (state.birdnetMicActive) statusLabel.textContent = 'Mic Telefono -> BirdNET-Go attivo';
    else if (state.birdnetConnecting) statusLabel.textContent = 'Connessione a BirdNET-Go...';
    else if (state.birdnetConnected) statusLabel.textContent = state.isLive ? 'BirdNET-Go locale attivo' : 'BirdNET-Go in pausa';
    else statusLabel.textContent = state.isLive ? 'Ascolto simulato attivo' : 'Ascolto in pausa';
  }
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
    const guideRef = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;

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
                ${guideRef && guideRef.hasRef ? `<span>·</span><span>${escapeHtml(guideRef.label)}</span>` : ''}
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
  const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();

  const filtered = catalog.filter(sp => {
    const seen = isSpeciesInLifeList(sp);
    const heard = heardCodes.has(sp.code);
    const isTarget = targetSet.has(normSci(sp.sci));
    if (state.dexFilter === 'seen' && !seen) return false;
    if (state.dexFilter === 'missing' && seen) return false;
    if (state.dexFilter === 'heard' && !heard) return false;
    if (state.dexFilter === 'target' && !isTarget) return false;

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
    const isTarget = targetSet.has(normSci(sp.sci));
    const guideRef = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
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
            ${isTarget ? '<span title="Specie Target">★</span>' : ''}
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
            <span class="shrink-0">${guideRef && guideRef.hasRef ? `${escapeHtml(guideRef.shortLabel)} · ` : ''}${sp.lengthCm ? `${sp.lengthCm} cm` : '—'}</span>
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

const SEASON_MONTH_SHORT = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D'];
const SEASON_MONTH_3 = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const SEASON_MONTH_FULL = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const seasonDataCache = new Map();
const avesBaselineCache = new Map();
let seasonScopeMode = 'local'; // 'local' | 'italy'
let activeSeasonToken = 0;
let cachedSeasonCoords = null;
let cachedSeasonCoordsAt = 0;

function getSeasonCoordsFast() {
  const now = Date.now();
  if (cachedSeasonCoords && now - cachedSeasonCoordsAt < 300000) {
    return Promise.resolve(cachedSeasonCoords);
  }
  return new Promise(resolve => {
    const fallback = cachedSeasonCoords || { lat: 45.673, lon: 9.082, isDefault: true };
    if (!('geolocation' in navigator)) return resolve(fallback);
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const timer = setTimeout(() => done(fallback), 1800);
    navigator.geolocation.getCurrentPosition(
      pos => {
        clearTimeout(timer);
        cachedSeasonCoords = { lat: pos.coords.latitude, lon: pos.coords.longitude, isDefault: false };
        cachedSeasonCoordsAt = Date.now();
        done(cachedSeasonCoords);
      },
      () => {
        clearTimeout(timer);
        done(fallback);
      },
      { enableHighAccuracy: false, timeout: 1800, maximumAge: 300000 }
    );
  });
}

function buildPhenologyPriorCurve(sp) {
  const f = String(sp?.fenologia || '').toLowerCase();
  const r = String(sp?.rarity || '').toLowerCase();
  if (/\bsb\b|\bs\b|stanzial/.test(f)) {
    return [76, 80, 92, 98, 100, 94, 82, 74, 78, 80, 76, 74];
  }
  const hasB = /\bb\b|nidif|estiv/.test(f);
  const hasW = /\bw\b|svern/.test(f);
  const hasM = /\bm\b|migr/.test(f);
  if (hasB && hasM && !hasW) return [4, 10, 42, 82, 98, 100, 92, 84, 54, 16, 5, 3];
  if (hasB && !hasW) return [6, 12, 38, 78, 96, 100, 94, 82, 46, 14, 6, 4];
  if (hasW && !hasB) return [96, 90, 58, 18, 5, 2, 2, 6, 26, 68, 92, 100];
  if (hasM && !hasB && !hasW) return [6, 10, 48, 92, 86, 22, 18, 56, 100, 74, 20, 8];
  if (/accident|irreg|estint/.test(f) || /leggendari/.test(r)) {
    return [10, 12, 18, 22, 20, 14, 10, 14, 22, 20, 14, 10];
  }
  return [45, 48, 65, 82, 95, 88, 72, 62, 68, 60, 48, 44];
}

async function fetchInatMonthHistogram(extraQuery) {
  const url = `https://api.inaturalist.org/v1/observations/histogram?${extraQuery}&date_field=observed&interval=month_of_year`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const raw = json?.results?.month_of_year || {};
  const arr = new Array(12).fill(0);
  for (let m = 1; m <= 12; m++) {
    arr[m - 1] = Number(raw[m] || raw[String(m)] || 0);
  }
  return arr;
}

function getAvesBaseline(cacheKey, extraQuery) {
  if (avesBaselineCache.has(cacheKey)) return avesBaselineCache.get(cacheKey);
  const p = fetchInatMonthHistogram(`taxon_id=3&${extraQuery}`).catch(() => new Array(12).fill(1));
  avesBaselineCache.set(cacheKey, p);
  return p;
}

function renderSeasonChartBars({ probs, counts, baseline, subLabel, detailPrefix, scopeBtnText }) {
  const chartEl = document.getElementById('sheetSeasonChart');
  const subEl = document.getElementById('sheetSeasonSub');
  const badgeEl = document.getElementById('sheetSeasonNowBadge');
  const detailEl = document.getElementById('sheetSeasonDetail');
  const scopeBtn = document.getElementById('sheetSeasonScopeBtn');
  if (!chartEl) return;

  const nowIdx = new Date().getMonth();
  if (subEl) subEl.textContent = subLabel;
  if (scopeBtn && scopeBtnText) scopeBtn.textContent = scopeBtnText;

  const curProb = probs[nowIdx] || 0;
  const curLabel = curProb === 0 ? 'Assente' : `${curProb}%`;
  if (badgeEl) badgeEl.textContent = `${SEASON_MONTH_3[nowIdx]}: ${curLabel}`;

  let selectedIdx = nowIdx;
  const updateDetail = (idx) => {
    selectedIdx = idx;
    chartEl.querySelectorAll('.wb-season-col').forEach((c, i) => {
      c.classList.toggle('is-selected', i === idx);
    });
    if (!detailEl) return;
    const p = probs[idx] || 0;
    const tier = p >= 70 ? 'Alta' : (p >= 35 ? 'Media' : (p > 0 ? 'Bassa' : 'Assente'));
    if (Array.isArray(counts) && Array.isArray(baseline)) {
      detailEl.textContent = `${SEASON_MONTH_FULL[idx]}: ${p}% (${tier}) · ${counts[idx]} oss. / ${baseline[idx]} in ${detailPrefix}`;
    } else {
      detailEl.textContent = `${SEASON_MONTH_FULL[idx]}: ${p}% (${tier}) · ${detailPrefix}`;
    }
  };

  chartEl.innerHTML = probs.map((p, idx) => {
    const h = p > 0 ? Math.max(8, p) : 4;
    const cls = ['wb-season-col', idx === nowIdx ? 'is-now' : '', p === 0 ? 'is-zero' : '', idx === selectedIdx ? 'is-selected' : '']
      .filter(Boolean)
      .join(' ');
    return `
      <button type="button" class="${cls}" data-month-idx="${idx}" title="${SEASON_MONTH_FULL[idx]}: ${p}%">
        <span class="wb-season-track">
          <span class="wb-season-bar" style="height:${h}%;"></span>
        </span>
        <span class="wb-season-lbl">${SEASON_MONTH_SHORT[idx]}</span>
      </button>
    `;
  }).join('');

  chartEl.querySelectorAll('.wb-season-col').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.monthIdx);
      if (!Number.isNaN(idx)) updateDetail(idx);
    };
  });
  updateDetail(nowIdx);
}

async function updateSheetSeasonalityChart(sp) {
  if (!sp || !document.getElementById('sheetSeasonChart')) return;
  const token = ++activeSeasonToken;

  // 1) Mostra subito la stima fenologica locale (zero attese)
  const priorProbs = buildPhenologyPriorCurve(sp);
  renderSeasonChartBars({
    probs: priorProbs,
    counts: null,
    baseline: null,
    subLabel: 'Caricamento frequenze reali…',
    detailPrefix: 'stima fenologia',
    scopeBtnText: seasonScopeMode === 'italy' ? 'Italia' : 'Zona 60 km'
  });

  const sci = (getAllSciVariants(sp.sci || '')[0] || sp.sci || '').trim();
  if (!sci) return;

  try {
    const coords = await getSeasonCoordsFast();
    if (token !== activeSeasonToken) return;

    const useItalyFirst = seasonScopeMode === 'italy';
    const localKey = `${coords.lat.toFixed(1)},${coords.lon.toFixed(1)}`;
    const localQuery = `lat=${coords.lat.toFixed(3)}&lng=${coords.lon.toFixed(3)}&radius=60`;
    const itQuery = 'place_id=6973';

    const loadScopeData = async (mode) => {
      const scopeId = mode === 'italy' ? 'IT' : localKey;
      const cacheKey = `${sci.toLowerCase()}|${scopeId}`;
      if (seasonDataCache.has(cacheKey)) return seasonDataCache.get(cacheKey);
      const qScope = mode === 'italy' ? itQuery : localQuery;
      const [counts, baseline] = await Promise.all([
        fetchInatMonthHistogram(`taxon_name=${encodeURIComponent(sci)}&${qScope}`),
        getAvesBaseline(scopeId, qScope)
      ]);
      const sum = counts.reduce((a, b) => a + b, 0);
      const payload = { counts, baseline, sum, mode };
      seasonDataCache.set(cacheKey, payload);
      return payload;
    };

    let data = await loadScopeData(useItalyFirst ? 'italy' : 'local');
    if (token !== activeSeasonToken) return;

    let label = useItalyFirst
      ? 'Frequenza mensile · Italia (iNaturalist)'
      : (coords.isDefault ? 'Frequenza mensile · Zona predef. 60 km' : 'Frequenza mensile · Tua zona (60 km)');
    let shortScope = useItalyFirst ? 'Italia' : 'zona';

    // Se nella zona locale ci sono pochissime osservazioni (< 6), ripiega sui dati nazionali
    if (!useItalyFirst && data.sum < 6) {
      const itData = await loadScopeData('italy');
      if (token !== activeSeasonToken) return;
      if (itData.sum > data.sum) {
        data = itData;
        label = 'Pochi dati in zona · Mostra Italia (iNaturalist)';
        shortScope = 'Italia';
      }
    }

    if (data.sum === 0) {
      renderSeasonChartBars({
        probs: priorProbs,
        counts: null,
        baseline: null,
        subLabel: 'Stima da fenologia locale (nessuna oss. iNat)',
        detailPrefix: 'stima fenologia',
        scopeBtnText: useItalyFirst ? 'Italia' : 'Zona 60 km'
      });
      return;
    }

    const rates = data.counts.map((c, i) => (data.baseline[i] > 0 ? c / data.baseline[i] : 0));
    const maxRate = Math.max(...rates, 0);
    const probs = rates.map(r => (maxRate > 0 ? Math.round((r / maxRate) * 100) : 0));

    renderSeasonChartBars({
      probs,
      counts: data.counts,
      baseline: data.baseline,
      subLabel: label,
      detailPrefix: shortScope,
      scopeBtnText: useItalyFirst ? 'Italia' : 'Zona 60 km'
    });
  } catch (_) {
    if (token !== activeSeasonToken) return;
    renderSeasonChartBars({
      probs: priorProbs,
      counts: null,
      baseline: null,
      subLabel: 'Stima offline da fenologia',
      detailPrefix: 'stima fenologia',
      scopeBtnText: seasonScopeMode === 'italy' ? 'Italia' : 'Zona 60 km'
    });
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

function syncSheetGuideRow(sp) {
  const row = document.getElementById('sheetGuideRow');
  const txt = document.getElementById('sheetGuideText');
  const form = document.getElementById('sheetGuideEditForm');
  const pageIn = document.getElementById('sheetGuidePageIn');
  const plateIn = document.getElementById('sheetGuidePlateIn');
  if (!row || !txt || !sp) return;

  const ref = typeof getGuideRef === 'function'
    ? getGuideRef(sp)
    : { page: '', plate: '', hasRef: false, label: 'Ricca 4ª ed. · pag. —' };

  txt.textContent = ref.label;
  txt.classList.toggle('text-muted-theme', !ref.hasRef);
  if (form) form.classList.add('hidden');
  if (pageIn) pageIn.value = ref.page || '';
  if (plateIn) plateIn.value = ref.plate || '';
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

  // Indice rapido Guida Ricca 4ª ed.
  syncSheetGuideRow(sp);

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

  // Grafico stagionalità 12 mesi (relativo alla zona GPS o Italia)
  if (typeof updateSheetSeasonalityChart === 'function') {
    updateSheetSeasonalityChart(sp);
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

  // Pre-carica silenziosamente in background i metadati audio della specie successiva per scorrimento istantaneo
  const nextSp = state.dexNavList[(wrappedIdx + 1) % total];
  if (nextSp && nextSp.code !== sp.code) {
    setTimeout(() => {
      if (state.activeSheetCode === sp.code) prefetchBirdCryMeta(nextSp);
    }, 500);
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
  if (state.masterMode) {
    showToast('Master Control attivo: disattivalo nelle impostazioni per modificare singole specie');
    return;
  }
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

function syncMasterModeUI() {
  const btn = document.getElementById('masterModeToggleBtn');
  if (!btn) return;
  btn.textContent = state.masterMode ? 'ON' : 'OFF';
  btn.setAttribute('aria-checked', state.masterMode ? 'true' : 'false');
  btn.classList.toggle('pill-inverted', state.masterMode);
  btn.classList.toggle('pill-outline', !state.masterMode);
}

function syncBirdNetUI() {
  const badge = document.getElementById('birdnetBadge');
  const urlInp = document.getElementById('birdnetUrlInput');
  const connBtn = document.getElementById('birdnetConnectBtn');
  const discBtn = document.getElementById('birdnetDisconnectBtn');
  const modalMicBtn = document.getElementById('birdnetModalMicBtn');
  const phoneMicBtn = document.getElementById('birdnetPhoneMicBtn');
  const phoneMicDot = document.getElementById('birdnetPhoneMicDot');
  const phoneMicLabel = document.getElementById('birdnetPhoneMicLabel');
  const statusEl = document.getElementById('birdnetStatusText');

  if (urlInp && state.birdnetUrl && document.activeElement !== urlInp) {
    urlInp.value = state.birdnetUrl;
  }
  if (badge) {
    if (state.birdnetMicActive) {
      badge.textContent = 'Mic -> PC';
    } else if (state.birdnetConnecting) {
      badge.textContent = 'Connessione...';
    } else if (state.birdnetConnected) {
      badge.textContent = 'Connesso';
    } else if (state.birdnetLastError) {
      badge.textContent = 'Offline';
    } else {
      badge.textContent = 'Simulazione';
    }
    badge.classList.toggle('pill-inverted', state.birdnetConnected || state.birdnetMicActive);
    badge.classList.toggle('text-muted-theme', !state.birdnetConnected && !state.birdnetMicActive);
  }
  if (connBtn) {
    connBtn.textContent = state.birdnetConnected ? 'Riconnetti' : (state.birdnetConnecting ? '...' : 'Connetti');
  }
  if (discBtn) {
    discBtn.classList.toggle('hidden', !state.birdnetUrl && !state.birdnetConnected && !state.birdnetConnecting);
  }
  if (modalMicBtn) {
    modalMicBtn.classList.toggle('hidden', !state.birdnetUrl && !state.birdnetConnected);
    modalMicBtn.classList.toggle('pill-inverted', state.birdnetMicActive);
    modalMicBtn.classList.toggle('pill-outline', !state.birdnetMicActive);
    modalMicBtn.textContent = state.birdnetMicActive ? 'Ferma Mic Telefono -> PC' : 'Invia Mic Telefono -> PC';
  }
  if (phoneMicBtn) {
    const showMic = Boolean(state.birdnetConnected || state.birdnetMicActive);
    phoneMicBtn.classList.toggle('hidden', !showMic);
    phoneMicBtn.classList.toggle('inline-flex', showMic);
    phoneMicBtn.classList.toggle('pill-inverted', state.birdnetMicActive);
    phoneMicBtn.classList.toggle('pill-outline', !state.birdnetMicActive);
  }
  if (phoneMicDot) {
    phoneMicDot.style.opacity = state.birdnetMicActive ? '1' : '0.45';
    phoneMicDot.style.backgroundColor = state.birdnetMicActive ? '#ef4444' : 'currentColor';
  }
  if (phoneMicLabel) {
    phoneMicLabel.textContent = state.birdnetMicActive ? 'Mic ON' : 'Mic Telefono';
  }
  if (statusEl) {
    if (state.birdnetMicActive) {
      statusEl.textContent = `Microfono attivo: audio PCM 48kHz inviato a ${state.birdnetUrl} -> BirdNET-Go RTSP.`;
    } else if (state.birdnetLastError) {
      statusEl.textContent = `${state.birdnetLastError} · Avvia D:\\Download\\BirdNET-Go\\avvia_tutto.bat e riprova.`;
    } else if (state.birdnetConnected) {
      statusEl.textContent = `Streaming live attivo da ${state.birdnetUrl} (modello BirdNET locale).`;
    } else if (state.birdnetConnecting) {
      statusEl.textContent = `Tentativo di connessione a ${state.birdnetUrl}...`;
    } else {
      statusEl.innerHTML = 'Punta al bridge locale su PC (<code>http://127.0.0.1:8081</code>) o al tunnel HTTPS (<code>https://....trycloudflare.com</code>) per usare anche il microfono dell\'iPhone.';
    }
  }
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

  // Live Controls & BirdNET-Go Locale
  document.getElementById('toggleLiveBtn')?.addEventListener('click', () => {
    if (state.birdnetConnected) {
      state.isLive = !state.isLive;
      updateLiveStatusUI();
    } else if (state.isLive) {
      stopLiveSimulation();
    } else {
      startLiveSimulation();
    }
  });
  document.getElementById('birdnetConnectBtn')?.addEventListener('click', () => {
    const inp = document.getElementById('birdnetUrlInput');
    connectBirdNetGo(inp?.value || getDefaultBirdNetUrl());
  });
  document.getElementById('birdnetDisconnectBtn')?.addEventListener('click', () => {
    const inp = document.getElementById('birdnetUrlInput');
    if (inp) inp.value = '';
    disconnectBirdNetGo(true, true);
  });
  document.getElementById('birdnetPhoneMicBtn')?.addEventListener('click', togglePhoneMicToBirdNet);
  document.getElementById('birdnetModalMicBtn')?.addEventListener('click', togglePhoneMicToBirdNet);
  document.getElementById('birdnetUrlInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      connectBirdNetGo(e.target.value || getDefaultBirdNetUrl());
    }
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

  document.getElementById('sheetSeasonScopeBtn')?.addEventListener('click', () => {
    seasonScopeMode = seasonScopeMode === 'local' ? 'italy' : 'local';
    playDexSfx('tick');
    const sp = findSpeciesAnywhere(state.activeSheetCode);
    if (sp) updateSheetSeasonalityChart(sp);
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

  document.getElementById('masterModeToggleBtn')?.addEventListener('click', () => {
    state.masterMode = !state.masterMode;
    try {
      localStorage.setItem(WB_STORAGE_KEYS.MASTER_MODE, state.masterMode ? '1' : '0');
    } catch (e) {}
    syncMasterModeUI();
    playDexSfx(state.masterMode ? 'reveal' : 'select');
    updateLifeListUI();
    notifyLifeListUpdated();
    renderAll(true);
    showToast(state.masterMode ? 'Master Control attivo: tutto sbloccato!' : 'Master Control disattivato');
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
    try { localStorage.removeItem(CRY_CACHE_LS_KEY); } catch (e) {}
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
    const savedMaster = localStorage.getItem(WB_STORAGE_KEYS.MASTER_MODE);
    if (savedMaster !== null) {
      state.masterMode = savedMaster === '1';
    }
    const savedBirdnetUrl = localStorage.getItem(WB_STORAGE_KEYS.BIRDNET_URL);
    if (savedBirdnetUrl) {
      state.birdnetUrl = savedBirdnetUrl;
    }
    const birdnetInp = document.getElementById('birdnetUrlInput');
    if (birdnetInp && state.birdnetUrl) {
      birdnetInp.value = state.birdnetUrl;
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
  syncMasterModeUI();
  syncBirdNetUI();
  updateLifeListUI();
  bindEvents();

  if (state.birdnetUrl) {
    renderAll(true);
    connectBirdNetGo(state.birdnetUrl, { silent: true });
  } else {
    if (/Android/i.test(navigator.userAgent || '')) {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 1500) : null;
      fetch('http://127.0.0.1:8080/api/v2/detections?limit=1', {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      })
        .then((res) => {
          if (timer) clearTimeout(timer);
          if (!res.ok) return;
          const inp = document.getElementById('birdnetUrlInput');
          if (inp && !inp.value) inp.value = 'http://127.0.0.1:8080';
          connectBirdNetGo('http://127.0.0.1:8080', { silent: true });
        })
        .catch(() => {
          if (timer) clearTimeout(timer);
        });
    }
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
  }
  loadHuashuIndex();
  loadVoiceAudioIndex();
}

window.addEventListener('DOMContentLoaded', init);
window.addEventListener('wb:lifelist-updated', () => {
  updateLifeListUI();
  renderAll(true);
});

window.addEventListener('wb:targets-updated', () => {
  renderBirdDex(false);
});

window.addEventListener('wb:guida-updated', () => {
  if (state.activeSheetCode) {
    const activeSp = findSpeciesAnywhere(state.activeSheetCode);
    if (activeSp) syncSheetGuideRow(activeSp);
  }
  renderLiveView();
  if (state.activeView === 'dex') renderBirdDex(false);
});

document.getElementById('sheetGuideEditBtn')?.addEventListener('click', () => {
  const form = document.getElementById('sheetGuideEditForm');
  const pageIn = document.getElementById('sheetGuidePageIn');
  if (!form) return;
  const willOpen = form.classList.contains('hidden');
  form.classList.toggle('hidden', !willOpen);
  if (willOpen && pageIn) {
    pageIn.focus();
    pageIn.select();
  }
});

document.getElementById('sheetGuideCancelBtn')?.addEventListener('click', () => {
  document.getElementById('sheetGuideEditForm')?.classList.add('hidden');
});

document.getElementById('sheetGuideEditForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!state.activeSheetCode || typeof setGuideRef !== 'function') return;
  const sp = findSpeciesAnywhere(state.activeSheetCode);
  if (!sp) return;
  const page = document.getElementById('sheetGuidePageIn')?.value || '';
  const plate = document.getElementById('sheetGuidePlateIn')?.value || '';
  setGuideRef(sp, page, plate);
  document.getElementById('sheetGuideEditForm')?.classList.add('hidden');
  if (typeof showToast === 'function') {
    const ref = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
    showToast(ref && ref.hasRef ? `Salvato: ${ref.label}` : 'Riferimento guida rimosso');
  }
});

window.openStickerSheet = openStickerSheet;
window.populateStickerSheet = populateStickerSheet;
window.renderAll = renderAll;
window.renderBirdDex = renderBirdDex;
window.renderLiveView = renderLiveView;
