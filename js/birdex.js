'use strict';

/* === ASSISTENTE BIRDEX: GEMINI LIVE + TOOLS REALI + VOCE ELEVENLABS V4 === */
(function initWatchBirdingBirdex() {
  const section = document.getElementById('wbViewBirdex');
  if (!section) return;

  const GEMINI_KEY_LS = (typeof WB_STORAGE_KEYS !== 'undefined' && WB_STORAGE_KEYS.GEMINI_KEY) || 'wb_gemini_api_key';
  const ELEVEN_KEY_LS = 'wb_eleven_api_key_v1';
  const AUTO_VOICE_LS = 'wb_birdex_autovoice_v1';

  const ELEVEN_VOICE_ID = 'HFfzuPsXPz2XLXIyChqQ';
  const ELEVEN_MODEL_ID = 'eleven_v4';
  const LOW_CREDITS_THRESHOLD = 1000;

  const messagesEl = document.getElementById('wbBxMessages');
  const formEl = document.getElementById('wbBxForm');
  const inputEl = document.getElementById('wbBxInput');
  const sendBtn = document.getElementById('wbBxSendBtn');
  const orbBtn = document.getElementById('wbBxOrbBtn');
  const orbIconMic = document.getElementById('wbBxIconMic');
  const orbIconStop = document.getElementById('wbBxIconStop');
  const liveStatusEl = document.getElementById('wbBxLiveStatus');
  const liveTranscriptEl = document.getElementById('wbBxLiveTranscript');
  const liveBarsEl = document.getElementById('wbBxLiveBars');
  const voiceToggleBtn = document.getElementById('wbBxVoiceToggleBtn');
  const cfgBtn = document.getElementById('wbBxCfgBtn');
  const cfgBox = document.getElementById('wbBxCfgBox');
  const clearBtn = document.getElementById('wbBxClearBtn');
  const creditsBadge = document.getElementById('wbBxCreditsBadge');
  const lowBanner = document.getElementById('wbBxLowBanner');
  const geminiIn = document.getElementById('wbBxGeminiIn');
  const elevenIn = document.getElementById('wbBxElevenIn');
  const saveCfgBtn = document.getElementById('wbBxSaveCfgBtn');

  // Auto-voce attiva di default (stile Gemini Live)
  let autoVoice = localStorage.getItem(AUTO_VOICE_LS) !== '0';
  let remainingChars = null;
  let warnedLowCredits = false;
  let isBusy = false;
  let isListening = false;
  let isSpeaking = false;
  let activeRec = null;
  let latestTranscript = '';
  let lastMicToggleAt = 0;
  let chatHistory = [];
  let geminiCandidateModels = [];
  let activeGeminiModelIdx = 0;

  let activeAudioCtx = null;
  let activeBufferSource = null;
  let activeFallbackAudio = null;
  let activeFallbackUrl = null;
  let activeSpeakBtn = null;

  const SYSTEM_PROMPT = [
    'Sei "Birdex", l\'assistente ornitologico di WatchBirding.',
    'Personalità: metà Pokédex della serie classica (enciclopedico, preciso su morfologia, canto, taglia, habitat, fenologia) e metà maggiordomo digitale con ironia moderata e asciutta.',
    'REGOLA STILISTICA ASSOLUTA: non rivolgerti MAI direttamente all\'interlocutore (niente "tu", "lei", "Signore", "ti consiglio", "hai visto"). Usa sempre costruzioni impersonali o riferimenti generali ai birdwatcher.',
    'Esempio perfetto del tuo tono: "Un esemplare è stato segnalato 2 giorni fa a 19 km da qui. C\'è una moderata probabilità di avvistarlo per ogni persona che riesca a staccarsi dal caffè entro l\'alba — è bene controllare i dati del Tarabuso sulla Guida a pagina XXX: molti birdwatcher tendono a scambiare una canna al vento per questo ardeide."',
    'Quando citi il libro di riferimento, chiamalo sempre e solo "Guida" (mai "Ricca" o altri titoli).',
    'Usa SEMPRE i tool disponibili per verificare specie, Life List, Target, rilevazioni Live, avvistamenti eBird/iNaturalist, stagionalità, meteo e numero di pagina della Guida prima di rispondere. Non inventare mai numeri di pagina o avvistamenti se i tool non li restituiscono.',
    'Rispondi in italiano, in modo sintetico (max 3-4 frasi chiare, naturali per la lettura vocale), senza emoji e senza markdown eccessivo.'
  ].join('\n');

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? '');
  }

  function getGeminiKey() {
    return (localStorage.getItem(GEMINI_KEY_LS) || '').trim();
  }

  function getElevenKey() {
    return (localStorage.getItem(ELEVEN_KEY_LS) || '').trim();
  }

  function formatRichText(text) {
    const safe = esc(text || '');
    return safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
  }

  function stripForSpeech(text) {
    return String(text || '')
      .replace(/\*\*/g, '')
      .replace(/`/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\bcm\.?\b/gi, 'centimetri')
      .replace(/\bkm\.?\b/gi, 'chilometri')
      .replace(/\bm\.?\b/gi, 'metri')
      .replace(/\bpag\.?\b/gi, 'pagina')
      .trim();
  }

  function syncLiveStageUI(subText = null) {
    if (orbBtn) {
      orbBtn.classList.toggle('is-listening', isListening);
      orbBtn.classList.toggle('is-speaking', isSpeaking);
    }
    if (orbIconMic && orbIconStop) {
      const showStop = isListening || isSpeaking;
      orbIconMic.classList.toggle('hidden', showStop);
      orbIconStop.classList.toggle('hidden', !showStop);
    }
    if (liveBarsEl) {
      liveBarsEl.classList.toggle('is-active', isListening || isSpeaking);
    }
    if (liveStatusEl) {
      if (isListening) liveStatusEl.textContent = 'IN ASCOLTO · TOCCA PER INVIARE';
      else if (isBusy) liveStatusEl.textContent = 'ELABORAZIONE DATI…';
      else if (isSpeaking) liveStatusEl.textContent = 'VOCE BIRDEX · TOCCA PER FERMARE';
      else liveStatusEl.textContent = 'BIRDEX LIVE · STANDBY';
    }
    if (liveTranscriptEl && subText !== null) {
      liveTranscriptEl.textContent = subText;
    }
  }

  function syncVoiceToggleUI() {
    if (!voiceToggleBtn) return;
    voiceToggleBtn.classList.toggle('active', autoVoice);
    voiceToggleBtn.textContent = autoVoice ? 'VOCE ON' : 'VOCE OFF';
  }

  function updateCreditsUI(rem) {
    remainingChars = typeof rem === 'number' && Number.isFinite(rem) ? Math.max(0, Math.round(rem)) : null;
    if (creditsBadge) {
      if (remainingChars === null) {
        creditsBadge.textContent = getElevenKey() ? 'EL · —' : 'EL · N/D';
        creditsBadge.classList.remove('is-low');
      } else if (remainingChars < LOW_CREDITS_THRESHOLD) {
        creditsBadge.textContent = `EL · ${remainingChars} · MI STO ESAURENDO`;
        creditsBadge.classList.add('is-low');
      } else {
        creditsBadge.textContent = `EL · ${remainingChars.toLocaleString('it-IT')}`;
        creditsBadge.classList.remove('is-low');
      }
    }

    const isLow = remainingChars !== null && remainingChars < LOW_CREDITS_THRESHOLD;
    if (lowBanner) {
      lowBanner.classList.toggle('hidden', !isLow);
      if (isLow) {
        lowBanner.textContent = `◈ Mi sto esaurendo: restano ${remainingChars} caratteri su ElevenLabs (soglia < ${LOW_CREDITS_THRESHOLD}).`;
      }
    }
    if (isLow && !warnedLowCredits) {
      warnedLowCredits = true;
      autoVoice = false;
      try { localStorage.setItem(AUTO_VOICE_LS, '0'); } catch (_) {}
      syncVoiceToggleUI();
      appendMessage('system', `◈ Mi sto esaurendo: crediti ElevenLabs sotto i ${LOW_CREDITS_THRESHOLD} caratteri (${remainingChars} rimasti). Lettura automatica disattivata.`);
    }
  }

  async function refreshElevenCredits() {
    const key = getElevenKey();
    if (!key) {
      updateCreditsUI(null);
      return null;
    }
    try {
      const res = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
        headers: { 'xi-api-key': key }
      });
      if (!res.ok) return null;
      const data = await res.json();
      const limit = Number(data?.character_limit);
      const used = Number(data?.character_count);
      if (Number.isFinite(limit) && Number.isFinite(used)) {
        const rem = limit - used;
        updateCreditsUI(rem);
        return rem;
      }
    } catch (_) {}
    return null;
  }

  function stopSpeaking() {
    isSpeaking = false;
    if (activeBufferSource) {
      try { activeBufferSource.onended = null; activeBufferSource.stop(); activeBufferSource.disconnect(); } catch (_) {}
      activeBufferSource = null;
    }
    if (activeFallbackAudio) {
      try { activeFallbackAudio.pause(); activeFallbackAudio.currentTime = 0; } catch (_) {}
      activeFallbackAudio = null;
    }
    if (activeFallbackUrl) {
      try { URL.revokeObjectURL(activeFallbackUrl); } catch (_) {}
      activeFallbackUrl = null;
    }
    if (activeSpeakBtn) {
      activeSpeakBtn.textContent = '▶ Ascolta';
      activeSpeakBtn = null;
    }
    syncLiveStageUI();
  }

  function unlockAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !activeAudioCtx) activeAudioCtx = new AudioCtx();
      if (activeAudioCtx && activeAudioCtx.state === 'suspended') activeAudioCtx.resume();
    } catch (_) {}
  }

  async function speakWithPokedexVoice(text, btnEl = null) {
    const key = getElevenKey();
    if (!key) {
      if (typeof showToast === 'function') showToast('Inserisci la chiave ElevenLabs in API');
      return;
    }

    if (activeSpeakBtn && activeSpeakBtn === btnEl && isSpeaking) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    unlockAudioContext();

    const clean = stripForSpeech(text);
    if (!clean) return;

    if (remainingChars !== null && remainingChars < LOW_CREDITS_THRESHOLD) {
      appendMessage('system', `◈ Mi sto esaurendo (${remainingChars} caratteri rimasti su ElevenLabs).`);
    }

    isSpeaking = true;
    if (btnEl) {
      btnEl.textContent = '…';
      activeSpeakBtn = btnEl;
    }
    syncLiveStageUI();

    try {
      const ttsUrl = `https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICE_ID}/stream?optimize_streaming_latency=3&output_format=mp3_44100_64`;
      const res = await fetch(ttsUrl, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': key
        },
        body: JSON.stringify({
          text: clean,
          model_id: ELEVEN_MODEL_ID,
          language_code: 'it',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.9,
            style: 0.0,
            use_speaker_boost: true
          }
        })
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${errTxt.slice(0, 120)}`);
      }

      const arrayBuf = await res.arrayBuffer();
      if (!isSpeaking) return; // Interrotto durante il fetch

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!activeAudioCtx) activeAudioCtx = new AudioCtx();
        if (activeAudioCtx.state === 'suspended') await activeAudioCtx.resume();
        const audioBuf = await activeAudioCtx.decodeAudioData(arrayBuf.slice(0));
        if (!isSpeaking) return;

        const src = activeAudioCtx.createBufferSource();
        src.buffer = audioBuf;
        const hp = activeAudioCtx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 300;
        const lp = activeAudioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3400;
        const comp = activeAudioCtx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 4;
        const gain = activeAudioCtx.createGain();
        gain.gain.value = 1.25;

        src.connect(hp);
        hp.connect(lp);
        lp.connect(comp);
        comp.connect(gain);
        gain.connect(activeAudioCtx.destination);

        activeBufferSource = src;
        if (btnEl) btnEl.textContent = '■ Stop';
        src.onended = () => {
          if (activeBufferSource === src) stopSpeaking();
        };
        src.start(0);
      } else {
        const blob = new Blob([arrayBuf], { type: 'audio/mpeg' });
        const objUrl = URL.createObjectURL(blob);
        activeFallbackUrl = objUrl;
        const audio = new Audio(objUrl);
        activeFallbackAudio = audio;
        if (btnEl) btnEl.textContent = '■ Stop';
        audio.onended = () => stopSpeaking();
        audio.onerror = () => stopSpeaking();
        await audio.play();
      }

      refreshElevenCredits();
    } catch (err) {
      stopSpeaking();
      if (typeof showToast === 'function') showToast(`Errore voce ElevenLabs: ${err.message}`);
    }
  }

  function appendMessage(role, text, opts = {}) {
    if (!messagesEl) return null;
    const div = document.createElement('div');
    if (role === 'user') {
      div.className = 'wb-bx-msg is-user';
      div.innerHTML = formatRichText(text);
    } else if (role === 'system') {
      div.className = 'wb-bx-msg is-system';
      div.textContent = text;
    } else {
      div.className = 'wb-bx-msg is-bot';
      const body = document.createElement('div');
      body.innerHTML = formatRichText(text);
      div.appendChild(body);

      const foot = document.createElement('div');
      foot.className = 'wb-bx-msg-foot';
      const meta = document.createElement('span');
      meta.textContent = opts.meta || 'Birdex';
      const speakBtn = document.createElement('button');
      speakBtn.type = 'button';
      speakBtn.className = 'wb-bx-speak-btn';
      speakBtn.textContent = '▶ Ascolta';
      speakBtn.onclick = () => speakWithPokedexVoice(text, speakBtn);
      foot.appendChild(meta);
      foot.appendChild(speakBtn);
      div.appendChild(foot);

      if (opts.autoSpeak && autoVoice && getElevenKey()) {
        speakWithPokedexVoice(text, speakBtn);
      }
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  async function resolveCoords() {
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
          { enableHighAccuracy: false, timeout: 2200, maximumAge: 300000 }
        );
      });
    }
    return coords;
  }

  // === GEMINI AUTO-DISCOVERY + FALLBACK AUTOMATICO SU 429/503 ===
  async function getGeminiCandidateModels(apiKey) {
    if (geminiCandidateModels.length) return geminiCandidateModels;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) throw new Error(`API Key/Modelli HTTP ${res.status}`);
    const data = await res.json();
    const valid = (data.models || [])
      .filter(m =>
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        !/tts|image|audio|embedding|aqa|robotics|computer-use/i.test(m.name)
      )
      .map(m => m.name.replace(/^models\//, ''));

    // Ordina dando priorità ai modelli flash stabili (2.5-flash, 2.0-flash, flash-lite, altri)
    const score = (name) => {
      if (/^gemini-2\.5-flash$/i.test(name)) return 1;
      if (/^gemini-2\.0-flash$/i.test(name)) return 2;
      if (/flash/i.test(name) && !/lite|preview|exp/i.test(name)) return 3;
      if (/flash-lite/i.test(name) && !/preview|exp/i.test(name)) return 4;
      if (/flash/i.test(name)) return 5;
      return 6;
    };
    valid.sort((a, b) => score(a) - score(b));
    if (!valid.length) throw new Error('Nessun modello Gemini attivo per questa chiave');
    geminiCandidateModels = valid;
    activeGeminiModelIdx = 0;
    return geminiCandidateModels;
  }

  async function callGeminiWithFallback(apiKey, bodyObj) {
    const models = await getGeminiCandidateModels(apiKey);
    let lastErr = null;
    const maxTries = Math.min(models.length, 4);

    for (let attempt = 0; attempt < maxTries; attempt++) {
      const idx = (activeGeminiModelIdx + attempt) % models.length;
      const modelName = models[idx];
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj)
      });

      if (res.ok) {
        activeGeminiModelIdx = idx;
        return { data: await res.json(), modelName };
      }

      const errTxt = await res.text().catch(() => '');
      lastErr = new Error(`Gemini (${modelName}) HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
      // Se è sovraccarico / rate limit (429/503) o modello non supportato (400/404), prova il modello successivo
      if ([400, 404, 429, 503].includes(res.status)) {
        continue;
      }
      throw lastErr;
    }
    geminiCandidateModels = [];
    throw lastErr || new Error('Tutti i modelli Gemini risultano occupati');
  }

  // === TOOLS DISPONIBILI A BIRDEX ===
  async function execTool(name, args = {}) {
    if (name === 'cerca_birddex') {
      const q = String(args.query || '').trim().toLowerCase();
      const pool = typeof getAllCatalogSpeciesUnique === 'function' ? getAllCatalogSpeciesUnique() : [];
      const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
      const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();

      const hits = pool.filter(sp => {
        const hay = `${sp.dexNum || ''} ${sp.it || ''} ${sp.sci || ''} ${sp.en || ''} ${sp.group || ''}`.toLowerCase();
        return q && hay.includes(q);
      }).slice(0, 6);

      return {
        trovate: hits.map(sp => {
          const k = typeof normSci === 'function' ? normSci(sp.sci) : String(sp.sci || '').toLowerCase();
          const guida = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
          return {
            dexNum: sp.dexNum,
            it: sp.it,
            sci: sp.sci,
            en: sp.en,
            gruppo: sp.group || sp.family || '',
            taglia_cm: sp.lengthCm || null,
            fenologia: sp.fenologia || '',
            habitat: sp.habitat || '',
            rarita: sp.rarity || '',
            in_life_list: seenSet.has(k),
            specie_target: targetSet.has(k),
            guida_pagina: guida && guida.hasRef ? guida.page : null,
            guida_tavola: guida && guida.hasRef ? guida.plate : null,
            descrizione: sp.dexEntry || ''
          };
        })
      };
    }

    if (name === 'stato_utente_e_live') {
      const pool = typeof getAllCatalogSpeciesUnique === 'function' ? getAllCatalogSpeciesUnique() : [];
      const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
      const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();
      const targets = pool
        .filter(sp => targetSet.has(typeof normSci === 'function' ? normSci(sp.sci) : sp.sci.toLowerCase()))
        .map(sp => sp.it);
      const agg = typeof aggregateDetections === 'function' ? aggregateDetections() : [];
      return {
        totale_catalogo: pool.length,
        specie_in_life_list: seenSet.size,
        specie_target: targets,
        rilevazioni_live_sessione: agg.slice(0, 12).map(a => ({
          specie: a.species.it,
          sci: a.species.sci,
          visite: a.visitCount,
          confidenza_max: a.maxConfidence
        }))
      };
    }

    if (name === 'avvistamenti_zona') {
      const coords = await resolveCoords();
      const radiusKm = Math.min(80, Math.max(5, Number(args.raggio_km) || 35));
      const days = Math.min(30, Math.max(1, Number(args.giorni) || 7));
      const speciesQuery = String(args.specie || '').trim();
      const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
      const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
      const d1 = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

      let matchedSci = '';
      let matchedCode = '';
      if (speciesQuery && typeof getAllCatalogSpeciesUnique === 'function') {
        const ql = speciesQuery.toLowerCase();
        const found = getAllCatalogSpeciesUnique().find(sp =>
          (sp.it || '').toLowerCase() === ql || (sp.sci || '').toLowerCase() === ql || (sp.it || '').toLowerCase().includes(ql)
        );
        if (found) {
          matchedSci = found.sci || '';
          matchedCode = typeof getEbirdSpeciesCode === 'function' ? (getEbirdSpeciesCode(found) || '') : (found.code || '');
        }
      }

      const out = [];
      const tasks = [];
      if (ebirdKey) {
        const ebUrl = matchedCode
          ? `https://api.ebird.org/v2/data/obs/geo/recent/${encodeURIComponent(matchedCode)}?lat=${coords.lat}&lng=${coords.lon}&dist=${Math.min(50, radiusKm)}&back=${days}`
          : `https://api.ebird.org/v2/data/obs/geo/recent?lat=${coords.lat}&lng=${coords.lon}&dist=${Math.min(50, radiusKm)}&back=${days}&maxResults=40`;
        tasks.push(
          fetch(ebUrl, { headers: { 'X-eBirdApiToken': ebirdKey } })
            .then(r => (r.ok ? r.json() : []))
            .then(arr => {
              if (!Array.isArray(arr)) return;
              arr.slice(0, 20).forEach(o => {
                const k = typeof normSci === 'function' ? normSci(o.sciName) : String(o.sciName || '').toLowerCase();
                const dist = typeof wbHaversineKm === 'function' ? Math.round(wbHaversineKm(coords.lat, coords.lon, Number(o.lat), Number(o.lng))) : null;
                out.push({
                  fonte: 'eBird',
                  nome: o.comName,
                  sci: o.sciName,
                  luogo: o.locName,
                  data: o.obsDt,
                  distanza_km: dist,
                  lifer_mancante: !seenSet.has(k)
                });
              });
            }).catch(() => {})
        );
      }

      const inatSci = matchedSci || (speciesQuery.includes(' ') ? speciesQuery : '');
      const inatUrl = inatSci
        ? `https://api.inaturalist.org/v1/observations?taxon_name=${encodeURIComponent(inatSci)}&lat=${coords.lat.toFixed(4)}&lng=${coords.lon.toFixed(4)}&radius=${radiusKm}&d1=${d1}&per_page=15&order_by=observed_at&order=desc`
        : `https://api.inaturalist.org/v1/observations?lat=${coords.lat.toFixed(4)}&lng=${coords.lon.toFixed(4)}&radius=${radiusKm}&d1=${d1}&iconic_taxa=Aves&per_page=25&order_by=observed_at&order=desc`;
      tasks.push(
        fetch(inatUrl)
          .then(r => (r.ok ? r.json() : null))
          .then(j => {
            (j?.results || []).forEach(obs => {
              const sci = obs?.taxon?.name || '';
              const k = typeof normSci === 'function' ? normSci(sci) : sci.toLowerCase();
              const c = obs?.geojson?.coordinates;
              const dist = Array.isArray(c) && typeof wbHaversineKm === 'function'
                ? Math.round(wbHaversineKm(coords.lat, coords.lon, Number(c[1]), Number(c[0])))
                : null;
              out.push({
                fonte: 'iNaturalist',
                nome: obs?.taxon?.preferred_common_name || sci,
                sci,
                luogo: obs.place_guess || 'Zona locale',
                data: obs.observed_on || '',
                distanza_km: dist,
                lifer_mancante: !seenSet.has(k)
              });
            });
          }).catch(() => {})
      );

      await Promise.all(tasks);
      out.sort((a, b) => (a.distanza_km ?? 999) - (b.distanza_km ?? 999));
      return { coords, raggio_km: radiusKm, giorni: days, osservazioni: out.slice(0, 22) };
    }

    if (name === 'stagionalita_specie') {
      const sci = String(args.nome_scientifico || '').trim();
      if (!sci) return { errore: 'nome_scientifico mancante' };
      const coords = await resolveCoords();
      try {
        const res = await fetch(`https://api.inaturalist.org/v1/observations/histogram?taxon_name=${encodeURIComponent(sci)}&lat=${coords.lat.toFixed(3)}&lng=${coords.lon.toFixed(3)}&radius=80&date_field=observed&interval=month_of_year`);
        const j = res.ok ? await res.json() : null;
        const m = j?.results?.month_of_year || {};
        const mesi = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
        return {
          sci,
          raggio_km: 80,
          osservazioni_per_mese: mesi.map((lbl, i) => ({ mese: lbl, count: Number(m[i + 1] || 0) }))
        };
      } catch (e) {
        return { errore: e.message };
      }
    }

    if (name === 'meteo_e_condizioni') {
      const coords = await resolveCoords();
      try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat.toFixed(4)}&longitude=${coords.lon.toFixed(4)}&current=temperature_2m,wind_speed_10m,precipitation,cloud_cover&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=2`);
        const j = res.ok ? await res.json() : null;
        return { coords, current: j?.current || null, daily: j?.daily || null };
      } catch (e) {
        return { errore: e.message };
      }
    }

    return { errore: `Tool sconosciuto: ${name}` };
  }

  const TOOL_DECLARATIONS = [{
    functionDeclarations: [
      {
        name: 'cerca_birddex',
        description: 'Cerca una o più specie nel BirdDex locale (584 specie) per nome italiano, scientifico, gruppo o numero. Restituisce stato Life List, Target, fenologia, habitat, taglia, descrizione e pagina/tavola della Guida.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING', description: 'Nome italiano, scientifico o numero Dex' }
          },
          required: ['query']
        }
      },
      {
        name: 'stato_utente_e_live',
        description: 'Restituisce statistiche Life List, elenco delle Specie Target attive e le rilevazioni acustiche della sessione Live / Sonar corrente.',
        parameters: { type: 'OBJECT', properties: {} }
      },
      {
        name: 'avvistamenti_zona',
        description: 'Cerca avvistamenti reali recenti su eBird e iNaturalist attorno alla posizione GPS attuale.',
        parameters: {
          type: 'OBJECT',
          properties: {
            specie: { type: 'STRING', description: 'Nome italiano o scientifico opzionale per filtrare una specie specifica' },
            raggio_km: { type: 'NUMBER', description: 'Raggio di ricerca in km (default 35, max 80)' },
            giorni: { type: 'NUMBER', description: 'Giorni indietro (default 7, max 30)' }
          }
        }
      },
      {
        name: 'stagionalita_specie',
        description: 'Restituisce l\'istogramma mensile delle osservazioni iNaturalist entro 80 km per una specie (nome scientifico).',
        parameters: {
          type: 'OBJECT',
          properties: {
            nome_scientifico: { type: 'STRING', description: 'Nome scientifico della specie' }
          },
          required: ['nome_scientifico']
        }
      },
      {
        name: 'meteo_e_condizioni',
        description: 'Restituisce condizioni meteo attuali e previsioni di oggi/domani nella posizione GPS attuale.',
        parameters: { type: 'OBJECT', properties: {} }
      }
    ]
  }];

  async function askBirdex(userText) {
    const gemKey = getGeminiKey();
    if (!gemKey) {
      appendMessage('system', 'Chiave Gemini mancante: aprirla da "API" in alto.');
      if (cfgBox) cfgBox.classList.remove('hidden');
      return;
    }
    if (isBusy) return;
    isBusy = true;
    if (sendBtn) sendBtn.disabled = true;
    syncLiveStageUI(`"${userText}"`);

    appendMessage('user', userText);
    chatHistory.push({ role: 'user', parts: [{ text: userText }] });
    if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);

    const typingEl = appendMessage('system', 'Consultazione archivi e segnalazioni…');

    try {
      const contents = JSON.parse(JSON.stringify(chatHistory));
      let finalReply = '';
      const usedTools = [];

      for (let step = 0; step < 4; step++) {
        const { data } = await callGeminiWithFallback(gemKey, {
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          tools: TOOL_DECLARATIONS,
          generationConfig: { temperature: 0.55, maxOutputTokens: 650 }
        });

        const cand = data?.candidates?.[0]?.content;
        const parts = Array.isArray(cand?.parts) ? cand.parts : [];
        const fnCalls = parts.filter(p => p.functionCall);

        if (!fnCalls.length) {
          finalReply = parts.map(p => p.text || '').join('').trim();
          break;
        }

        contents.push({ role: 'model', parts });
        const fnResponses = [];
        for (const p of fnCalls) {
          const { name, args } = p.functionCall;
          usedTools.push(name);
          const result = await execTool(name, args || {});
          fnResponses.push({
            functionResponse: { name, response: { result } }
          });
        }
        contents.push({ role: 'user', parts: fnResponses });
      }

      if (typingEl) typingEl.remove();

      if (!finalReply) {
        finalReply = 'Archivi consultati, ma nessuna risposta testuale è stata formulata.';
      }
      chatHistory.push({ role: 'model', parts: [{ text: finalReply }] });

      const metaLabel = usedTools.length ? `Birdex · ${Array.from(new Set(usedTools)).join(', ')}` : 'Birdex';
      isBusy = false;
      syncLiveStageUI('Tocca il microfono per parlare o scrivi qui sotto');
      appendMessage('bot', finalReply, { meta: metaLabel, autoSpeak: true });
    } catch (err) {
      if (typingEl) typingEl.remove();
      appendMessage('system', `Errore Birdex: ${err.message}`);
    } finally {
      isBusy = false;
      if (sendBtn) sendBtn.disabled = false;
      syncLiveStageUI();
    }
  }

  // === MICROFONO GEMINI LIVE (SICURO, NON BLOCCA IL BROWSER) ===
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  function teardownRecognition(submitText) {
    const rec = activeRec;
    activeRec = null;
    isListening = false;

    if (rec) {
      try {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch (_) {}
    }

    const toSend = (submitText ? latestTranscript : '').trim();
    latestTranscript = '';
    if (inputEl && toSend) inputEl.value = '';
    syncLiveStageUI(toSend ? `"${toSend}"` : 'Tocca il microfono per parlare o scrivi qui sotto');

    if (toSend) {
      askBirdex(toSend);
    }
  }

  function startListening() {
    if (!SpeechRec) {
      if (typeof showToast === 'function') showToast('Riconoscimento vocale non supportato su questo browser');
      return;
    }
    if (isBusy) return;
    stopSpeaking();

    try {
      const rec = new SpeechRec();
      rec.lang = 'it-IT';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      latestTranscript = '';
      activeRec = rec;
      isListening = true;
      syncLiveStageUI('In ascolto…');

      rec.onresult = (ev) => {
        let full = '';
        for (let i = 0; i < ev.results.length; i++) {
          full += ev.results[i][0]?.transcript || '';
        }
        latestTranscript = full.trim();
        if (inputEl) inputEl.value = latestTranscript;
        if (liveTranscriptEl && latestTranscript) {
          liveTranscriptEl.textContent = latestTranscript;
        }
      };

      rec.onerror = () => {
        if (activeRec === rec) teardownRecognition(false);
      };

      rec.onend = () => {
        if (activeRec === rec) teardownRecognition(true);
      };

      rec.start();
    } catch (_) {
      teardownRecognition(false);
    }
  }

  orbBtn?.addEventListener('click', () => {
    const now = Date.now();
    if (now - lastMicToggleAt < 280) return;
    lastMicToggleAt = now;

    // Sblocca AudioContext sul gesto utente per l'autoplay vocale successivo
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !activeAudioCtx) activeAudioCtx = new AudioCtx();
      if (activeAudioCtx && activeAudioCtx.state === 'suspended') activeAudioCtx.resume();
    } catch (_) {}

    if (isSpeaking) {
      stopSpeaking();
      return;
    }
    if (isListening) {
      teardownRecognition(true);
      return;
    }
    startListening();
  });

  // === EVENTI UI ===
  if (geminiIn) geminiIn.value = getGeminiKey();
  if (elevenIn) elevenIn.value = getElevenKey();
  syncVoiceToggleUI();
  syncLiveStageUI('Tocca il microfono per parlare o scrivi qui sotto');

  cfgBtn?.addEventListener('click', () => {
    cfgBox?.classList.toggle('hidden');
  });

  saveCfgBtn?.addEventListener('click', () => {
    const gk = (geminiIn?.value || '').trim();
    const ek = (elevenIn?.value || '').trim();
    try {
      if (gk) localStorage.setItem(GEMINI_KEY_LS, gk);
      else localStorage.removeItem(GEMINI_KEY_LS);
      if (ek) localStorage.setItem(ELEVEN_KEY_LS, ek);
      else localStorage.removeItem(ELEVEN_KEY_LS);
    } catch (_) {}
    geminiCandidateModels = [];
    activeGeminiModelIdx = 0;
    warnedLowCredits = false;
    refreshElevenCredits();
    cfgBox?.classList.add('hidden');
    if (typeof showToast === 'function') showToast('Impostazioni Assistente salvate');
  });

  voiceToggleBtn?.addEventListener('click', () => {
    autoVoice = !autoVoice;
    try { localStorage.setItem(AUTO_VOICE_LS, autoVoice ? '1' : '0'); } catch (_) {}
    syncVoiceToggleUI();
    if (!autoVoice) stopSpeaking();
  });

  clearBtn?.addEventListener('click', () => {
    teardownRecognition(false);
    stopSpeaking();
    chatHistory = [];
    if (messagesEl) messagesEl.innerHTML = '';
    appendMessage('bot', 'Archivio conversazione azzerato. I database BirdDex, eBird, iNaturalist, meteo e Guida sono pronti per nuove interrogazioni.');
  });

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    unlockAudioContext();
    if (isListening) {
      teardownRecognition(true);
      return;
    }
    const q = (inputEl?.value || '').trim();
    if (!q) return;
    inputEl.value = '';
    askBirdex(q);
  });

  section.querySelectorAll('[data-bx-prompt]').forEach(btn => {
    btn.addEventListener('click', () => {
      unlockAudioContext();
      const p = btn.getAttribute('data-bx-prompt');
      if (p) askBirdex(p);
    });
  });

  // Messaggio iniziale + refresh crediti all'apertura tab
  appendMessage('bot', 'Sistema Birdex operativo. I dati di BirdDex, eBird, iNaturalist, meteo e Guida sono indicizzati per qualsiasi quesito ornitologico.');

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active')) {
      refreshElevenCredits();
    } else {
      if (isListening) teardownRecognition(false);
      if (isSpeaking) stopSpeaking();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });
})();
