'use strict';

/* === ASSISTENTE BIRDEX: ELEVENLABS AGENTS (LIVE FULL-DUPLEX + CLIENT TOOLS) === */
(function initWatchBirdingBirdex() {
  const section = document.getElementById('wbViewBirdex');
  if (!section) return;

  const AGENT_ID_LS = 'wb_eleven_agent_id_v1';
  const ELEVEN_KEY_LS = 'wb_eleven_api_key_v1';
  const LOW_CREDITS_THRESHOLD = 1000;

  const messagesEl = document.getElementById('wbBxMessages');
  const formEl = document.getElementById('wbBxForm');
  const inputEl = document.getElementById('wbBxInput');
  const stageEl = document.getElementById('wbBxStage');
  const orbBtn = document.getElementById('wbBxOrbBtn');
  const callBtn = document.getElementById('wbBxCallBtn');
  const drawerBtn = document.getElementById('wbBxDrawerBtn');
  const drawerEl = document.getElementById('wbBxDrawer');
  const orbIconMic = document.getElementById('wbBxIconMic');
  const orbBarsEl = document.getElementById('wbBxOrbBars');
  const liveStatusEl = document.getElementById('wbBxLiveStatus');
  const liveCaptionEl = document.getElementById('wbBxLiveCaption');
  const toolPillEl = document.getElementById('wbBxToolPill');
  const muteToggleBtn = document.getElementById('wbBxVoiceToggleBtn');
  const volOnIcon = document.getElementById('wbBxVolOn');
  const volOffIcon = document.getElementById('wbBxVolOff');
  const cfgBtn = document.getElementById('wbBxCfgBtn');
  const cfgBox = document.getElementById('wbBxCfgBox');
  const clearBtn = document.getElementById('wbBxClearBtn');
  const creditsBadge = document.getElementById('wbBxCreditsBadge');
  const lowBanner = document.getElementById('wbBxLowBanner');
  const agentIn = document.getElementById('wbBxGeminiIn');
  const elevenIn = document.getElementById('wbBxElevenIn');
  const saveCfgBtn = document.getElementById('wbBxSaveCfgBtn');

  let conversation = null;
  let isConnecting = false;
  let isConnected = false;
  let agentMode = 'idle'; // 'idle' | 'listening' | 'speaking'
  let isMuted = false;
  let remainingChars = null;
  let warnedLowCredits = false;
  let sdkModulePromise = null;

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? '');
  }

  function getAgentId() {
    return (localStorage.getItem(AGENT_ID_LS) || '').trim();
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

  function syncMuteUI() {
    if (muteToggleBtn) muteToggleBtn.classList.toggle('active', !isMuted);
    if (volOnIcon) volOnIcon.classList.toggle('hidden', isMuted);
    if (volOffIcon) volOffIcon.classList.toggle('hidden', !isMuted);
  }

  function setToolPill(toolName) {
    if (!toolPillEl) return;
    if (toolName) {
      toolPillEl.textContent = `◈ ${toolName}`;
      toolPillEl.classList.remove('hidden');
    } else {
      toolPillEl.classList.add('hidden');
      toolPillEl.textContent = '';
    }
  }

  function syncLiveStageUI(captionText = null) {
    if (stageEl) {
      stageEl.classList.toggle('is-live', isConnected);
      stageEl.classList.toggle('is-connecting', isConnecting);
      stageEl.classList.toggle('is-listening', isConnected && agentMode === 'listening');
      stageEl.classList.toggle('is-speaking', isConnected && agentMode === 'speaking');
    }
    if (orbIconMic && orbBarsEl) {
      const showWaves = isConnected || isConnecting;
      orbIconMic.classList.toggle('hidden', showWaves);
      orbBarsEl.classList.toggle('hidden', !showWaves);
    }
    if (callBtn) {
      const active = isConnected || isConnecting;
      callBtn.textContent = isConnecting ? 'CONNESSIONE…' : (isConnected ? '■ CHIUDI LIVE' : '▶ AVVIA LIVE');
      callBtn.classList.toggle('is-end', active);
    }
    if (liveStatusEl) {
      if (isConnecting) liveStatusEl.textContent = 'CONNESSIONE';
      else if (isConnected && agentMode === 'speaking') liveStatusEl.textContent = 'BIRDEX PARLA';
      else if (isConnected) liveStatusEl.textContent = 'IN ASCOLTO';
      else liveStatusEl.textContent = 'STANDBY';
    }
    if (liveCaptionEl && captionText !== null) {
      liveCaptionEl.textContent = captionText;
    }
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
        lowBanner.textContent = `◈ Mi sto esaurendo: restano ${remainingChars} crediti su ElevenLabs (soglia < ${LOW_CREDITS_THRESHOLD}).`;
      }
    }
    if (isLow && !warnedLowCredits) {
      warnedLowCredits = true;
      appendMessage('system', `◈ Mi sto esaurendo: crediti ElevenLabs sotto i ${LOW_CREDITS_THRESHOLD} (${remainingChars} rimasti).`);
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

  function appendMessage(role, text, metaLabel = 'Birdex') {
    if (!messagesEl || !text) return null;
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
      meta.textContent = metaLabel;
      foot.appendChild(meta);
      div.appendChild(foot);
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

  // === CLIENT TOOLS ESEGUITI NEL BROWSER PER L'AGENTE ELEVENLABS ===
  async function execClientTool(name, args = {}) {
    setToolPill(name);
    try {
      if (name === 'cerca_birddex') {
        const qRaw = String(args.query || '').trim().toLowerCase();
        const tokens = qRaw.split(/\s+/).filter(t => t.length >= 3);
        const pool = typeof getAllCatalogSpeciesUnique === 'function' ? getAllCatalogSpeciesUnique() : [];
        const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
        const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();

        const hits = pool.filter(sp => {
          const hay = `${sp.dexNum || ''} ${sp.it || ''} ${sp.sci || ''} ${sp.en || ''} ${sp.group || ''} ${sp.family || ''}`.toLowerCase();
          if (qRaw && hay.includes(qRaw)) return true;
          if (tokens.length && tokens.every(t => hay.includes(t.slice(0, Math.max(4, t.length - 1))))) return true;
          return false;
        }).slice(0, 8);

        return JSON.stringify({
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
        });
      }

      if (name === 'stato_utente_e_live') {
        const pool = typeof getAllCatalogSpeciesUnique === 'function' ? getAllCatalogSpeciesUnique() : [];
        const seenSet = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
        const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();
        const targets = pool
          .filter(sp => targetSet.has(typeof normSci === 'function' ? normSci(sp.sci) : sp.sci.toLowerCase()))
          .map(sp => sp.it);
        const agg = typeof aggregateDetections === 'function' ? aggregateDetections() : [];
        return JSON.stringify({
          totale_catalogo: pool.length,
          specie_in_life_list: seenSet.size,
          specie_target: targets,
          rilevazioni_live_sessione: agg.slice(0, 12).map(a => ({
            specie: a.species.it,
            sci: a.species.sci,
            visite: a.visitCount,
            confidenza_max: a.maxConfidence
          }))
        });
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

        const enrichSighting = (rawSci, rawName, fonte, luogo, data, dist) => {
          const sp = typeof findSpeciesBySci === 'function' ? findSpeciesBySci(rawSci) : null;
          const sciExact = sp?.sci || rawSci;
          const k = typeof normSci === 'function' ? normSci(sciExact) : String(sciExact || '').toLowerCase();
          const guida = sp && typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
          const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();
          return {
            fonte,
            nome_it: sp?.it || rawName || sciExact,
            sci: sciExact,
            gruppo: sp?.group || sp?.family || '',
            luogo,
            data,
            distanza_km: dist,
            lifer_mancante: !seenSet.has(k),
            specie_target: targetSet.has(k),
            guida_pagina: guida && guida.hasRef ? guida.page : null
          };
        };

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
                  const dist = typeof wbHaversineKm === 'function' ? Math.round(wbHaversineKm(coords.lat, coords.lon, Number(o.lat), Number(o.lng))) : null;
                  out.push(enrichSighting(o.sciName, o.comName, 'eBird', o.locName, o.obsDt, dist));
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
                const c = obs?.geojson?.coordinates;
                const dist = Array.isArray(c) && typeof wbHaversineKm === 'function'
                  ? Math.round(wbHaversineKm(coords.lat, coords.lon, Number(c[1]), Number(c[0])))
                  : null;
                out.push(enrichSighting(sci, obs?.taxon?.preferred_common_name || sci, 'iNaturalist', obs.place_guess || 'Zona locale', obs.observed_on || '', dist));
              });
            }).catch(() => {})
        );

        await Promise.all(tasks);
        out.sort((a, b) => (a.distanza_km ?? 999) - (b.distanza_km ?? 999));
        return JSON.stringify({ coords, raggio_km: radiusKm, giorni: days, osservazioni: out.slice(0, 22) });
      }

      if (name === 'stagionalita_specie') {
        const sci = String(args.nome_scientifico || '').trim();
        if (!sci) return JSON.stringify({ errore: 'nome_scientifico mancante' });
        const coords = await resolveCoords();
        const res = await fetch(`https://api.inaturalist.org/v1/observations/histogram?taxon_name=${encodeURIComponent(sci)}&lat=${coords.lat.toFixed(3)}&lng=${coords.lon.toFixed(3)}&radius=80&date_field=observed&interval=month_of_year`);
        const j = res.ok ? await res.json() : null;
        const m = j?.results?.month_of_year || {};
        const mesi = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
        return JSON.stringify({
          sci,
          raggio_km: 80,
          osservazioni_per_mese: mesi.map((lbl, i) => ({ mese: lbl, count: Number(m[i + 1] || 0) }))
        });
      }

      if (name === 'meteo_e_condizioni') {
        const coords = await resolveCoords();
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat.toFixed(4)}&longitude=${coords.lon.toFixed(4)}&current=temperature_2m,wind_speed_10m,precipitation,cloud_cover&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=2`);
        const j = res.ok ? await res.json() : null;
        return JSON.stringify({ coords, current: j?.current || null, daily: j?.daily || null });
      }

      return JSON.stringify({ errore: `Tool sconosciuto: ${name}` });
    } catch (e) {
      return JSON.stringify({ errore: e?.message || 'Errore esecuzione tool' });
    } finally {
      setToolPill('');
    }
  }

  async function loadElevenLabsSDK() {
    if (!sdkModulePromise) {
      sdkModulePromise = import('https://esm.sh/@elevenlabs/client')
        .catch(() => import('https://cdn.jsdelivr.net/npm/@elevenlabs/client/+esm'));
    }
    return sdkModulePromise;
  }

  async function fetchSignedUrlIfPrivate(agentId, apiKey) {
    if (!apiKey) return null;
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id=${encodeURIComponent(agentId)}`, {
        headers: { 'xi-api-key': apiKey }
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.signed_url || null;
    } catch (_) {
      return null;
    }
  }

  async function startLiveSession(initialText = '') {
    const agentId = getAgentId();
    if (!agentId) {
      appendMessage('system', 'Inserisci il tuo ElevenLabs Agent ID (agent_...) in "API" per avviare Birdex Live.');
      if (cfgBox) cfgBox.classList.remove('hidden');
      return;
    }
    if (isConnecting || isConnected) return;

    isConnecting = true;
    syncLiveStageUI('Richiesta microfono e caricamento SDK…');

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      const mod = await loadElevenLabsSDK();
      const Conversation = mod?.Conversation || mod?.default?.Conversation;
      if (!Conversation) throw new Error('SDK @elevenlabs/client non caricato');

      syncLiveStageUI('Connessione a ElevenLabs Agent…');
      const apiKey = getElevenKey();
      const signedUrl = await fetchSignedUrlIfPrivate(agentId, apiKey);

      const baseOpts = {
        ...(signedUrl ? { signedUrl } : { agentId }),
        clientTools: {
          cerca_birddex: (params) => execClientTool('cerca_birddex', params),
          stato_utente_e_live: (params) => execClientTool('stato_utente_e_live', params),
          avvistamenti_zona: (params) => execClientTool('avvistamenti_zona', params),
          stagionalita_specie: (params) => execClientTool('stagionalita_specie', params),
          meteo_e_condizioni: (params) => execClientTool('meteo_e_condizioni', params)
        },
        onConnect: () => {
          isConnecting = false;
          isConnected = true;
          agentMode = 'listening';
          syncLiveStageUI('Sessione attiva · parla liberamente');
        },
        onDisconnect: (info) => {
          isConnecting = false;
          isConnected = false;
          agentMode = 'idle';
          conversation = null;
          syncLiveStageUI('Tocca il microfono per avviare Birdex Live');
          if (info && info.reason && info.reason !== 'user') {
            appendMessage('system', `Sessione chiusa (${info.reason}${info.message ? `: ${info.message}` : ''}).`);
          }
          refreshElevenCredits();
        },
        onModeChange: (m) => {
          agentMode = m?.mode === 'speaking' ? 'speaking' : 'listening';
          syncLiveStageUI();
        },
        onMessage: (msg) => {
          const text = String(msg?.message || '').trim();
          if (!text) return;
          if (msg?.source === 'user') {
            appendMessage('user', text);
            syncLiveStageUI(`“${text}”`);
          } else {
            appendMessage('bot', text, 'Birdex · Live');
            syncLiveStageUI(text);
          }
        },
        onError: (err) => {
          const m = typeof err === 'string' ? err : (err?.message || JSON.stringify(err));
          appendMessage('system', `Errore Birdex Live: ${m}`);
        }
      };

      try {
        conversation = await Conversation.startSession({ ...baseOpts, connectionType: 'websocket' });
      } catch (wsErr) {
        conversation = await Conversation.startSession(baseOpts);
      }

      isConnecting = false;
      isConnected = true;
      if (conversation && typeof conversation.setVolume === 'function') {
        try { await conversation.setVolume({ volume: isMuted ? 0 : 1 }); } catch (_) {}
      }
      if (initialText && conversation && typeof conversation.sendUserMessage === 'function') {
        appendMessage('user', initialText);
        try { await conversation.sendUserMessage(initialText); } catch (_) {}
      }
      syncLiveStageUI('Sessione attiva · parla liberamente');
    } catch (err) {
      isConnecting = false;
      isConnected = false;
      agentMode = 'idle';
      conversation = null;
      syncLiveStageUI('Tocca il microfono per avviare Birdex Live');
      appendMessage('system', `Connessione fallita: ${err?.message || err}`);
    }
  }

  async function stopLiveSession() {
    const conv = conversation;
    conversation = null;
    isConnecting = false;
    isConnected = false;
    agentMode = 'idle';
    syncLiveStageUI('Tocca il microfono per avviare Birdex Live');
    if (conv && typeof conv.endSession === 'function') {
      try { await conv.endSession(); } catch (_) {}
    }
    refreshElevenCredits();
  }

  async function sendTextOrStart(text) {
    const q = String(text || '').trim();
    if (!q) return;
    if (isConnected && conversation && typeof conversation.sendUserMessage === 'function') {
      appendMessage('user', q);
      try {
        await conversation.sendUserMessage(q);
      } catch (err) {
        appendMessage('system', `Errore invio testo: ${err?.message || err}`);
      }
      return;
    }
    await startLiveSession(q);
  }

  // === EVENTI UI ===
  if (agentIn) agentIn.value = getAgentId();
  if (elevenIn) elevenIn.value = getElevenKey();
  syncMuteUI();
  syncLiveStageUI('Tocca il microfono per avviare Birdex Live');

  const toggleLive = () => {
    if (isConnected || isConnecting) {
      stopLiveSession();
    } else {
      startLiveSession();
    }
  };
  orbBtn?.addEventListener('click', toggleLive);
  callBtn?.addEventListener('click', toggleLive);

  drawerBtn?.addEventListener('click', () => {
    if (!drawerEl) return;
    const hidden = drawerEl.classList.toggle('hidden');
    drawerBtn.classList.toggle('active', !hidden);
  });
  if (drawerBtn) drawerBtn.classList.add('active');

  muteToggleBtn?.addEventListener('click', () => {
    isMuted = !isMuted;
    syncMuteUI();
    if (conversation && typeof conversation.setVolume === 'function') {
      try { conversation.setVolume({ volume: isMuted ? 0 : 1 }); } catch (_) {}
    }
  });

  cfgBtn?.addEventListener('click', () => {
    cfgBox?.classList.toggle('hidden');
  });

  saveCfgBtn?.addEventListener('click', () => {
    const aid = (agentIn?.value || '').trim();
    const ek = (elevenIn?.value || '').trim();
    try {
      if (aid) localStorage.setItem(AGENT_ID_LS, aid);
      else localStorage.removeItem(AGENT_ID_LS);
      if (ek) localStorage.setItem(ELEVEN_KEY_LS, ek);
      else localStorage.removeItem(ELEVEN_KEY_LS);
    } catch (_) {}
    warnedLowCredits = false;
    refreshElevenCredits();
    cfgBox?.classList.add('hidden');
    if (typeof showToast === 'function') showToast('Configurazione Assistente salvata');
  });

  clearBtn?.addEventListener('click', () => {
    if (messagesEl) messagesEl.innerHTML = '';
    appendMessage('bot', 'Archivio conversazione azzerato. I Client Tools di BirdDex, eBird, iNaturalist, meteo e Guida sono pronti.', 'Birdex');
  });

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (inputEl?.value || '').trim();
    if (!q) return;
    inputEl.value = '';
    sendTextOrStart(q);
  });

  section.querySelectorAll('[data-bx-prompt]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.getAttribute('data-bx-prompt');
      if (p) sendTextOrStart(p);
    });
  });

  appendMessage('bot', 'Sistema Birdex pronto. Tocca il microfono per avviare la sessione vocale live con accesso diretto a BirdDex, eBird, iNaturalist, meteo e Guida.', 'Birdex');

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active')) {
      refreshElevenCredits();
    } else if (isConnected || isConnecting) {
      stopLiveSession();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });
})();
