'use strict';

/* === BIRDEX AGENT: CHAT ENCILOPEDICA + TOOLS REALI + VOCE ELEVENLABS V4 === */
(function initWatchBirdingBirdex() {
  const section = document.getElementById('wbViewBirdex');
  if (!section) return;

  const GEMINI_KEY_LS = (typeof WB_STORAGE_KEYS !== 'undefined' && WB_STORAGE_KEYS.GEMINI_KEY) || 'wb_gemini_api_key';
  const ELEVEN_KEY_LS = 'wb_eleven_api_key_v1';
  const AUTO_VOICE_LS = 'wb_birdex_autovoice_v1';

  const ELEVEN_VOICE_ID = 'HFfzuPsXPz2XLXIyChqQ';
  const ELEVEN_MODEL_ID = 'eleven_v4';
  const LOW_CREDITS_THRESHOLD = 1000;
  const GEMINI_MODEL = 'gemini-2.5-flash';

  const messagesEl = document.getElementById('wbBxMessages');
  const formEl = document.getElementById('wbBxForm');
  const inputEl = document.getElementById('wbBxInput');
  const sendBtn = document.getElementById('wbBxSendBtn');
  const micBtn = document.getElementById('wbBxMicBtn');
  const voiceToggleBtn = document.getElementById('wbBxVoiceToggleBtn');
  const cfgBtn = document.getElementById('wbBxCfgBtn');
  const cfgBox = document.getElementById('wbBxCfgBox');
  const clearBtn = document.getElementById('wbBxClearBtn');
  const creditsBadge = document.getElementById('wbBxCreditsBadge');
  const lowBanner = document.getElementById('wbBxLowBanner');
  const geminiIn = document.getElementById('wbBxGeminiIn');
  const elevenIn = document.getElementById('wbBxElevenIn');
  const saveCfgBtn = document.getElementById('wbBxSaveCfgBtn');

  let autoVoice = localStorage.getItem(AUTO_VOICE_LS) === '1';
  let remainingChars = null;
  let warnedLowCredits = false;
  let isBusy = false;
  let chatHistory = [];
  let activeAudioCtx = null;
  let activeAudioEl = null;
  let activeObjectUrl = null;
  let activeSpeakBtn = null;

  const SYSTEM_PROMPT = [
    'Sei "Birdex", l\'assistente ornitologico di WatchBirding.',
    'Personalità: metà Pokédex della serie classica (enciclopedico, preciso su morfologia, canto, taglia, habitat, fenologia) e metà maggiordomo digitale con ironia moderata e asciutta.',
    'REGOLA STILISTICA ASSOLUTA: non rivolgerti MAI direttamente all\'interlocutore (niente "tu", "lei", "Signore", "ti consiglio", "hai visto"). Usa sempre costruzioni impersonali o riferimenti generali ai birdwatcher.',
    'Esempio perfetto del tuo tono: "Un esemplare è stato segnalato 2 giorni fa a 19 km da qui. C\'è una moderata probabilità di avvistarlo per ogni persona che riesca a staccarsi dal caffè entro l\'alba — è bene controllare i dati del Tarabuso sulla Guida a pagina XXX: molti birdwatcher tendono a scambiare una canna al vento per questo ardeide."',
    'Quando citi il libro di riferimento, chiamalo sempre e solo "Guida" (mai "Ricca" o altri titoli).',
    'Usa SEMPRE i tool disponibili per verificare specie, Life List, Target, rilevazioni Live, avvistamenti eBird/iNaturalist, stagionalità, meteo e numero di pagina della Guida prima di rispondere. Non inventare mai numeri di pagina o avvistamenti se i tool non li restituiscono.',
    'Rispondi in italiano, in modo sintetico (max 3-5 frasi chiare, adatte anche alla lettura vocale), senza markdown eccessivo.'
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

  function syncVoiceToggleUI() {
    if (!voiceToggleBtn) return;
    voiceToggleBtn.classList.toggle('active', autoVoice);
    voiceToggleBtn.textContent = autoVoice ? '♪ Voce ON' : '♪ Voce OFF';
  }

  function updateCreditsUI(rem) {
    remainingChars = typeof rem === 'number' && Number.isFinite(rem) ? Math.max(0, Math.round(rem)) : null;
    if (creditsBadge) {
      if (remainingChars === null) {
        creditsBadge.textContent = getElevenKey() ? 'EL: —' : 'EL: N/D';
        creditsBadge.classList.remove('is-low');
      } else if (remainingChars < LOW_CREDITS_THRESHOLD) {
        creditsBadge.textContent = `EL: ${remainingChars} · Mi sto esaurendo`;
        creditsBadge.classList.add('is-low');
      } else {
        creditsBadge.textContent = `EL: ${remainingChars.toLocaleString('it-IT')}`;
        creditsBadge.classList.remove('is-low');
      }
    }

    const isLow = remainingChars !== null && remainingChars < LOW_CREDITS_THRESHOLD;
    if (lowBanner) {
      lowBanner.classList.toggle('hidden', !isLow);
      if (isLow) {
        lowBanner.textContent = `⚠ Mi sto esaurendo: restano solo ${remainingChars} caratteri su ElevenLabs (soglia < ${LOW_CREDITS_THRESHOLD}).`;
      }
    }
    if (isLow && !warnedLowCredits) {
      warnedLowCredits = true;
      autoVoice = false;
      try { localStorage.setItem(AUTO_VOICE_LS, '0'); } catch (_) {}
      syncVoiceToggleUI();
      appendMessage('system', `⚠ Mi sto esaurendo: crediti ElevenLabs sotto i ${LOW_CREDITS_THRESHOLD} caratteri (${remainingChars} rimasti). Lettura automatica disattivata.`);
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
    if (activeAudioEl) {
      try { activeAudioEl.pause(); activeAudioEl.currentTime = 0; } catch (_) {}
      activeAudioEl = null;
    }
    if (activeObjectUrl) {
      try { URL.revokeObjectURL(activeObjectUrl); } catch (_) {}
      activeObjectUrl = null;
    }
    if (activeSpeakBtn) {
      activeSpeakBtn.textContent = '▶ Ascolta';
      activeSpeakBtn = null;
    }
  }

  async function speakWithPokedexVoice(text, btnEl = null) {
    const key = getElevenKey();
    if (!key) {
      if (typeof showToast === 'function') showToast('Inserisci la chiave ElevenLabs nelle impostazioni di Birdex');
      if (cfgBox) cfgBox.classList.remove('hidden');
      return;
    }

    if (activeSpeakBtn && activeSpeakBtn === btnEl) {
      stopSpeaking();
      return;
    }
    stopSpeaking();

    const clean = stripForSpeech(text);
    if (!clean) return;

    if (remainingChars !== null && remainingChars < LOW_CREDITS_THRESHOLD) {
      appendMessage('system', `⚠ Mi sto esaurendo (${remainingChars} caratteri rimasti su ElevenLabs).`);
    }

    if (btnEl) {
      btnEl.textContent = '… Carico';
      activeSpeakBtn = btnEl;
    }

    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICE_ID}`, {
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

      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      activeObjectUrl = objUrl;

      const audio = new Audio(objUrl);
      activeAudioEl = audio;

      // Filtro speaker Pokédex in tempo reale (300–3400 Hz + compressione)
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!activeAudioCtx) activeAudioCtx = new AudioCtx();
          if (activeAudioCtx.state === 'suspended') await activeAudioCtx.resume();
          const src = activeAudioCtx.createMediaElementSource(audio);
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
        }
      } catch (_) {}

      if (btnEl) btnEl.textContent = '■ Stop';
      audio.onended = () => stopSpeaking();
      audio.onerror = () => stopSpeaking();
      await audio.play();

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
            query: { type: 'STRING', description: 'Nome italiano, scientifico o numero Dex (es. Tarabuso, Botaurus stellaris, 024)' }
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
            nome_scientifico: { type: 'STRING', description: 'Nome scientifico della specie (es. Botaurus stellaris)' }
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
      appendMessage('system', 'Inserisci la tua Gemini API Key nelle impostazioni (⚙) di Birdex per iniziare a dialogare.');
      if (cfgBox) cfgBox.classList.remove('hidden');
      return;
    }
    if (isBusy) return;
    isBusy = true;
    if (sendBtn) sendBtn.disabled = true;

    appendMessage('user', userText);
    chatHistory.push({ role: 'user', parts: [{ text: userText }] });
    if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);

    const typingEl = appendMessage('system', 'Birdex sta consultando archivi e segnalazioni…');

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(gemKey)}`;
      const contents = JSON.parse(JSON.stringify(chatHistory));
      let finalReply = '';
      const usedTools = [];

      for (let step = 0; step < 4; step++) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents,
            tools: TOOL_DECLARATIONS,
            generationConfig: { temperature: 0.55, maxOutputTokens: 650 }
          })
        });

        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          throw new Error(`Gemini HTTP ${res.status}: ${errTxt.slice(0, 160)}`);
        }

        const data = await res.json();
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
      appendMessage('bot', finalReply, { meta: metaLabel, autoSpeak: true });
    } catch (err) {
      if (typingEl) typingEl.remove();
      appendMessage('system', `Errore Birdex: ${err.message}`);
    } finally {
      isBusy = false;
      if (sendBtn) sendBtn.disabled = false;
    }
  }

  // === EVENTI UI ===
  if (geminiIn) geminiIn.value = getGeminiKey();
  if (elevenIn) elevenIn.value = getElevenKey();
  syncVoiceToggleUI();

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
    warnedLowCredits = false;
    refreshElevenCredits();
    cfgBox?.classList.add('hidden');
    if (typeof showToast === 'function') showToast('Impostazioni Birdex salvate');
  });

  voiceToggleBtn?.addEventListener('click', () => {
    autoVoice = !autoVoice;
    try { localStorage.setItem(AUTO_VOICE_LS, autoVoice ? '1' : '0'); } catch (_) {}
    syncVoiceToggleUI();
    if (!autoVoice) stopSpeaking();
  });

  clearBtn?.addEventListener('click', () => {
    stopSpeaking();
    chatHistory = [];
    if (messagesEl) messagesEl.innerHTML = '';
    appendMessage('bot', 'Archivio conversazione azzerato. I database BirdDex, eBird, iNaturalist, meteo e Guida sono pronti per nuove interrogazioni.');
  });

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (inputEl?.value || '').trim();
    if (!q) return;
    inputEl.value = '';
    askBirdex(q);
  });

  section.querySelectorAll('[data-bx-prompt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-bx-prompt');
      if (p) askBirdex(p);
    });
  });

  // Microfono Push-to-Talk (SpeechRecognition)
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (micBtn && SpeechRec) {
    let rec = null;
    let listening = false;
    micBtn.classList.remove('hidden');
    micBtn.addEventListener('click', () => {
      if (listening && rec) {
        rec.stop();
        return;
      }
      rec = new SpeechRec();
      rec.lang = 'it-IT';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      listening = true;
      micBtn.classList.add('active');
      micBtn.textContent = '●';
      rec.onresult = (ev) => {
        const transcript = ev?.results?.[0]?.[0]?.transcript || '';
        if (transcript && inputEl) {
          inputEl.value = transcript;
          askBirdex(transcript);
          inputEl.value = '';
        }
      };
      rec.onend = () => {
        listening = false;
        micBtn.classList.remove('active');
        micBtn.textContent = '🎤';
      };
      rec.onerror = () => {
        listening = false;
        micBtn.classList.remove('active');
        micBtn.textContent = '🎤';
      };
      rec.start();
    });
  }

  // Messaggio iniziale + refresh crediti all'apertura tab
  appendMessage('bot', 'Sistema Birdex operativo. I dati di BirdDex, eBird, iNaturalist, meteo e Guida sono indicizzati per qualsiasi quesito ornitologico.');

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active')) {
      refreshElevenCredits();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });
})();
