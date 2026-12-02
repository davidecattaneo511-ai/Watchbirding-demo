'use strict';

/* === MOTORE IBRIDO WATCHBIRDING: GEMINI FLASH-LITE (~1s) + ONNX OFFLINE FILTRATO === */
(function initHybridBirdScanner() {
  const fab = document.getElementById('wbScanFab');
  const modal = document.getElementById('wbScanModal');
  const closeBtn = document.getElementById('wbScanCloseBtn');
  const cfgBtn = document.getElementById('wbScanCfgBtn');
  const cfgBox = document.getElementById('wbScanSettings');
  const video = document.getElementById('wbVideo');
  const preview = document.getElementById('wbPreviewImg');
  const viewport = document.getElementById('wbViewport') || (video ? video.parentElement : null);
  const zoomBar = document.getElementById('wbZoomBar');
  const zoomReadout = document.getElementById('wbZoomReadout');
  const grid = document.getElementById('wbGrid');
  const resultsBox = document.getElementById('wbScanResults');
  const shootBtn = document.getElementById('wbShootBtn');
  const galleryBtn = document.getElementById('wbGalleryBtn');
  const resetBtn = document.getElementById('wbResetBtn');
  const fileInput = document.getElementById('wbFileInput');

  if (!fab || !modal) return;

  const KEY_STORAGE = (typeof WB_STORAGE_KEYS !== 'undefined' && WB_STORAGE_KEYS.GEMINI_KEY) || 'wb_gemini_api_key';
  const MODEL_URL = './model/bird-classifier.onnx';
  const LABELS_URL = './model/bird-classifier-labels.json';

  let ortSession = null;
  let birdLabels = null;
  let loadPromise = null;
  let mediaStream = null;
  let currentZoom = 1;
  let digitalZoom = 1;
  let hwZoomCaps = null;
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 5;
  const scanOpenSfx = new Audio('./audio/pokedex-open.mp3');
  scanOpenSfx.preload = 'auto';
  scanOpenSfx.volume = 0.85;
  let sfxUnlocked = false;

  function unlockScanSfx() {
    if (sfxUnlocked) return;
    scanOpenSfx.muted = true;
    scanOpenSfx.play().then(() => {
      scanOpenSfx.pause();
      scanOpenSfx.currentTime = 0;
      scanOpenSfx.muted = false;
      sfxUnlocked = true;
    }).catch(() => {});
  }

  if (cfgBtn) cfgBtn.style.display = 'inline-block';
  if (cfgBox) {
    cfgBox.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;padding:10px 14px;font-size:12px;background:#efeee9;border-bottom:1px solid rgba(24,24,23,.14);">
        <div style="font-weight:700;">Motore Ibrido (Online ~1s + Offline ONNX)</div>
        <div style="display:flex;gap:6px;">
          <input id="wbApiKeyInput" type="password" placeholder="Incolla Gemini API Key..." value="${localStorage.getItem(KEY_STORAGE) || ''}"
            style="flex:1;padding:6px 8px;border:1px solid rgba(24,24,23,.25);border-radius:6px;background:#fff;font-size:12px;" />
          <button id="wbSaveKeyBtn" style="padding:6px 12px;border-radius:6px;background:#181817;color:#fff;font-weight:600;border:none;cursor:pointer;">Salva</button>
        </div>
        <div id="wbKeyStatus" style="font-size:11px;opacity:.75;">
          ${localStorage.getItem(KEY_STORAGE) ? 'Chiave salvata: usa AI Online (~1s) e ONNX se offline.' : 'Senza chiave: usa solo ONNX locale offline.'}
        </div>
      </div>
    `;
    cfgBox.style.display = 'none';
    const saveBtn = cfgBox.querySelector('#wbSaveKeyBtn');
    const keyInput = cfgBox.querySelector('#wbApiKeyInput');
    const keyStatus = cfgBox.querySelector('#wbKeyStatus');
    if (saveBtn && keyInput) {
      saveBtn.onclick = () => {
        const val = keyInput.value.trim();
        if (val) {
          localStorage.setItem(KEY_STORAGE, val);
          keyStatus.textContent = 'Chiave salvata! Modalità AI Online attiva.';
        } else {
          localStorage.removeItem(KEY_STORAGE);
          keyStatus.textContent = 'Chiave rimossa: modalità solo ONNX offline.';
        }
        setTimeout(() => { cfgBox.style.display = 'none'; }, 700);
      };
    }
  }

  if (cfgBtn && cfgBox) {
    cfgBtn.onclick = () => {
      cfgBox.style.display = cfgBox.style.display === 'none' ? 'block' : 'none';
    };
  }

  function normStr(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function findInBirdDex(scientificName) {
    const cleaned = (scientificName || '').split('(')[0].replace(/[^a-zA-Z\s-]/g, '').trim();
    const targetSci = normStr(cleaned);
    const targetBinomial = targetSci.split(/\s+/).slice(0, 2).join(' ');
    if (!targetBinomial || targetBinomial === 'background') return null;

    if (typeof DEX_BY_SCI !== 'undefined') {
      if (DEX_BY_SCI.has(targetSci)) return DEX_BY_SCI.get(targetSci);
      if (DEX_BY_SCI.has(targetBinomial)) return DEX_BY_SCI.get(targetBinomial);
    }

    const pool = typeof getPool === 'function'
      ? getPool()
      : (typeof SPECIES_DB !== 'undefined' ? SPECIES_DB : []);

    return pool.find(s => {
      const sSci = normStr(s.sci);
      return sSci === targetSci || sSci === targetBinomial;
    }) || null;
  }

  function openSpeciesInBirdDex(sp) {
    if (!sp || !sp.code) return;

    // Mantiene aperto il modulo Scanner sotto al BirdDex fullscreen (z-index 35 < 1200)
    // fermando solo la camera in background per risparmiare batteria: al ritorno riavvia il mirino
    stopCamera();

    try {
      scanOpenSfx.currentTime = 0;
      scanOpenSfx.play().catch(() => {});
    } catch (_) {}

    if (typeof window.openStickerSheet === 'function') {
      setTimeout(() => window.openStickerSheet(sp.code, 'dex'), 0);
    }
  }

  // --- MOTORE 1: GEMINI AUTO-DISCOVERY (~1s, avifauna europea/italiana) ---
  let activeGeminiModel = null;

  async function getActiveGeminiModel(apiKey) {
    if (activeGeminiModel) return activeGeminiModel;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) throw new Error(`API Key/Modelli HTTP ${res.status}`);
    const data = await res.json();
    const valid = (data.models || []).filter(m =>
      Array.isArray(m.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes('generateContent') &&
      !/tts|image|audio|embedding|aqa/i.test(m.name)
    );
    const pick =
      valid.find(m => /flash-lite/i.test(m.name)) ||
      valid.find(m => /flash/i.test(m.name)) ||
      valid.find(m => /gemini/i.test(m.name));
    if (!pick) throw new Error('Nessun modello Gemini attivo per questa chiave');
    activeGeminiModel = pick.name.replace(/^models\//, '');
    return activeGeminiModel;
  }

  async function classifyWithGemini(base64Jpeg, apiKey) {
    const modelName = await getActiveGeminiModel(apiKey);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt =
      'You are an expert European ornithologist. Identify the bird in this photo focusing strictly on Western Palearctic / Italian avifauna. ' +
      'Do NOT guess North American lookalikes unless unmistakable. ' +
      'Reply ONLY with up to 3 lines in exact format: Scientific name|confidence_percent\n' +
      'Example:\nSpatula clypeata|96\nAnas platyrhynchos|3\n' +
      'No extra text, no markdown. If no bird is visible, reply: NONE';

    const body = {
      contents: [{
        parts: [
          { text: prompt },
          { inlineData: { mimeType: 'image/jpeg', data: base64Jpeg } }
        ]
      }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 60
      }
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      activeGeminiModel = null;
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.error?.message) detail += ` (${errJson.error.message.slice(0, 60)})`;
      } catch (_) {}
      throw new Error(`${modelName}: ${detail}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText || rawText.trim().toUpperCase() === 'NONE') return { candidates: [], modelName };

    const candidates = [];
    rawText.split(/\r?\n/).forEach(line => {
      const parts = line.split('|');
      if (parts.length >= 2) {
        const sci = parts[0].replace(/^[\d.\-\*\s]+/, '').trim();
        const conf = Math.min(99, Math.max(1, parseInt(parts[1].replace(/[^\d]/g, ''), 10) || 0));
        if (sci && conf > 0) candidates.push({ scientificName: sci, confidence: conf });
      }
    });
    return { candidates: candidates.slice(0, 3), modelName };
  }

  async function classifyWithOnnx(canvas224) {
    await ensureOnnxLoaded();
    const rgba = canvas224.getContext('2d').getImageData(0, 0, 224, 224).data;
    const inputData = new Float32Array(1 * 224 * 224 * 3);
    for (let i = 0, j = 0; i < rgba.length; i += 4) {
      inputData[j++] = rgba[i] / 255.0;
      inputData[j++] = rgba[i + 1] / 255.0;
      inputData[j++] = rgba[i + 2] / 255.0;
    }

    const tensor = new ort.Tensor('float32', inputData, [1, 224, 224, 3]);
    const results = await ortSession.run({ [ortSession.inputNames[0]]: tensor });
    const probs = toProbabilities(results[ortSession.outputNames[0]].data);

    const dexMatches = [];
    for (let i = 1; i < probs.length; i++) {
      if (probs[i] > 0.005) {
        const sci = birdLabels.get(i);
        if (sci && findInBirdDex(sci)) {
          dexMatches.push({ scientificName: sci, score: probs[i] });
        }
      }
    }
    dexMatches.sort((a, b) => b.score - a.score);
    return dexMatches.slice(0, 3).map(m => ({
      scientificName: m.scientificName,
      confidence: Math.min(99, Math.round(m.score * 100))
    }));
  }

  // --- ORCHESTRATORE IBRIDO (GEMINI PRIORITARIO + FALLBACK ONNX TRASPARENTE) ---
  async function runHybridIdentification(apiBase64, canvas224) {
    grid.classList.add('scanning');
    resultsBox.style.display = 'block';

    const apiKey = (localStorage.getItem(KEY_STORAGE) || '').trim();
    const t0 = performance.now();
    let fallbackReason = '';

    if (navigator.onLine && apiKey.length > 10) {
      resultsBox.innerHTML = `<div style="font-size:12px;font-weight:600;">Riconoscimento Gemini (avifauna IT/EU)...</div>`;
      try {
        const { candidates, modelName } = await classifyWithGemini(apiBase64, apiKey);
        const ms = Math.round(performance.now() - t0);
        renderCandidates(candidates, ms, `Gemini (${modelName})`);
        grid.classList.remove('scanning');
        return;
      } catch (err) {
        fallbackReason = err.message;
        console.warn('Gemini fallito, passo a ONNX:', fallbackReason);
      }
    } else if (!navigator.onLine) {
      fallbackReason = 'Dispositivo offline';
    } else {
      fallbackReason = 'API Key Gemini non inserita (tocca Impostazioni in alto)';
    }

    resultsBox.innerHTML = `<div style="font-size:11px;color:#8a4b00;margin-bottom:4px;">Fallback offline: ${fallbackReason}</div><div style="font-size:12px;font-weight:600;">Analisi ONNX locale...</div>`;

    try {
      const tOnnx = performance.now();
      const list = await classifyWithOnnx(canvas224);
      const ms = Math.round(performance.now() - tOnnx);
      renderCandidates(list, ms, `ONNX Offline · ${fallbackReason}`);
    } catch (err) {
      resultsBox.innerHTML = `<div style="color:#b3261e;font-size:12px;"><b>Errore scanner:</b> ${err.message}</div>`;
    } finally {
      grid.classList.remove('scanning');
    }
  }

  function renderCandidates(list, ms, engineLabel) {
    if (!list.length) {
      resultsBox.innerHTML = `<div style="font-size:12px;">Nessun uccello rilevato (${engineLabel}, ${ms} ms). Centra il soggetto e riprova.</div>`;
      return;
    }

    const topMatch = findInBirdDex(list[0].scientificName);
    if (topMatch && list[0].confidence >= 85) {
      openSpeciesInBirdDex(topMatch);
      return;
    }

    resultsBox.innerHTML = `<div style="font-size:10px;opacity:.65;margin-bottom:6px;">${engineLabel} · ${ms} ms</div>`;
    list.forEach(item => {
      const sp = findInBirdDex(item.scientificName);
      const card = document.createElement('div');
      card.className = 'wb-cand';
      card.innerHTML = `
        <div>
          <div class="wb-cand-name">${sp ? sp.it : item.scientificName} ${sp ? '✓' : ''}</div>
          <div class="wb-cand-sci">${item.scientificName}${!sp ? ' (fuori catalogo 584)' : ''}</div>
        </div>
        <div class="wb-cand-score">${item.confidence}%</div>
      `;
      card.onclick = () => {
        if (sp) openSpeciesInBirdDex(sp);
        else alert(`"${item.scientificName}" non è tra le 584 specie italiane del BirdDex.`);
      };
      resultsBox.appendChild(card);
    });
  }

  // --- FOTOCAMERA, ZOOM & RITAGLIO ---
  function updateZoomUI() {
    if (zoomReadout) zoomReadout.textContent = `${currentZoom.toFixed(1)}×`;
    if (zoomBar) {
      zoomBar.querySelectorAll('.wb-zoom-pill').forEach(btn => {
        const target = parseFloat(btn.dataset.zoom || '1');
        btn.classList.toggle('active', Math.abs(currentZoom - target) < 0.25);
      });
    }
  }

  async function setCameraZoom(nextZoom) {
    currentZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 10) / 10));
    const track = mediaStream ? mediaStream.getVideoTracks()[0] : null;
    let appliedHw = 1;

    if (track && hwZoomCaps && typeof track.applyConstraints === 'function') {
      const hwTarget = Math.max(hwZoomCaps.min, Math.min(hwZoomCaps.max, currentZoom));
      try {
        await track.applyConstraints({ advanced: [{ zoom: hwTarget }] });
        appliedHw = hwTarget;
      } catch (_) {
        appliedHw = 1;
      }
    }

    digitalZoom = Math.max(1, currentZoom / appliedHw);
    if (video) {
      video.style.transform = digitalZoom > 1.01 ? `scale(${digitalZoom.toFixed(3)})` : '';
    }
    updateZoomUI();
  }

  if (zoomBar) {
    zoomBar.querySelectorAll('.wb-zoom-pill').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setCameraZoom(parseFloat(btn.dataset.zoom || '1'));
      });
    });
  }

  if (viewport) {
    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    const getTouchDist = (t1, t2) => Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    viewport.addEventListener('touchstart', (e) => {
      if (video.style.display === 'none') return;
      if (e.touches.length === 2) {
        e.preventDefault();
        pinchStartDist = getTouchDist(e.touches[0], e.touches[1]);
        pinchStartZoom = currentZoom;
      }
    }, { passive: false });

    viewport.addEventListener('touchmove', (e) => {
      if (video.style.display === 'none') return;
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const scale = getTouchDist(e.touches[0], e.touches[1]) / pinchStartDist;
        setCameraZoom(pinchStartZoom * scale);
      }
    }, { passive: false });

    viewport.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) pinchStartDist = 0;
    }, { passive: true });

    viewport.addEventListener('wheel', (e) => {
      if (video.style.display === 'none') return;
      e.preventDefault();
      const step = e.deltaY < 0 ? 0.25 : -0.25;
      setCameraZoom(currentZoom + step);
    }, { passive: false });
  }

  async function startCamera() {
    stopCamera();
    preview.style.display = 'none';
    video.style.display = 'block';
    if (zoomBar) zoomBar.style.display = 'flex';
    resetBtn.style.display = 'none';
    shootBtn.style.display = 'flex';
    resultsBox.style.display = 'none';
    hwZoomCaps = null;
    await setCameraZoom(1);

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      });
      video.srcObject = mediaStream;
      video.play().catch(() => {});

      const track = mediaStream.getVideoTracks()[0];
      if (track && typeof track.getCapabilities === 'function') {
        const caps = track.getCapabilities();
        if (caps && caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number' && caps.zoom.max > caps.zoom.min) {
          hwZoomCaps = { min: caps.zoom.min, max: caps.zoom.max };
        }
      }
    } catch (e) {
      resultsBox.style.display = 'block';
      resultsBox.innerHTML = `<div style="font-size:12px;">Fotocamera non disponibile (${e.message}). Usa <b>Galleria</b>.</div>`;
    }
  }

  function stopCamera() {
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop());
      mediaStream = null;
    }
    if (video) {
      video.srcObject = null;
      video.style.transform = '';
    }
    hwZoomCaps = null;
    currentZoom = 1;
    digitalZoom = 1;
    updateZoomUI();
  }

  function captureCenterCrop(source, zoomScale = 1) {
    const w = source.videoWidth || source.naturalWidth;
    const h = source.videoHeight || source.naturalHeight;
    const baseSide = Math.min(w, h);
    const side = Math.max(48, Math.round(baseSide / Math.max(1, zoomScale)));
    const sx = Math.round((w - side) / 2);
    const sy = Math.round((h - side) / 2);

    const apiCanvas = document.createElement('canvas');
    apiCanvas.width = 384;
    apiCanvas.height = 384;
    apiCanvas.getContext('2d').drawImage(source, sx, sy, side, side, 0, 0, 384, 384);
    const dataUrl = apiCanvas.toDataURL('image/jpeg', 0.72);

    const onnxCanvas = document.createElement('canvas');
    onnxCanvas.width = 224;
    onnxCanvas.height = 224;
    onnxCanvas.getContext('2d').drawImage(source, sx, sy, side, side, 0, 0, 224, 224);

    return { previewUrl: dataUrl, apiBase64: dataUrl.split(',')[1], onnxCanvas };
  }

  fab.onclick = () => {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    startCamera();
  };

  closeBtn.onclick = () => {
    stopCamera();
    const wasOpen = modal.classList.contains('open');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (wasOpen && document.querySelector('.wb-nav-tab.is-active')?.dataset.tab === 'scanner') {
      window.wbNav?.closeScannerToLastTab?.();
    }
  };

  window.addEventListener('wb:sheet-closed', () => {
    if (modal.classList.contains('open')) {
      startCamera();
    }
  });

  resetBtn.onclick = startCamera;
  galleryBtn.onclick = () => { unlockScanSfx(); fileInput.click(); };

  shootBtn.onclick = () => {
    unlockScanSfx();
    if (!video.videoWidth) return;
    const { previewUrl, apiBase64, onnxCanvas } = captureCenterCrop(video, digitalZoom);
    stopCamera();
    video.style.display = 'none';
    if (zoomBar) zoomBar.style.display = 'none';
    preview.src = previewUrl;
    preview.style.display = 'block';
    shootBtn.style.display = 'none';
    resetBtn.style.display = 'inline-block';
    runHybridIdentification(apiBase64, onnxCanvas);
  };

  fileInput.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const { previewUrl, apiBase64, onnxCanvas } = captureCenterCrop(img, 1);
      stopCamera();
      video.style.display = 'none';
      if (zoomBar) zoomBar.style.display = 'none';
      preview.src = previewUrl;
      preview.style.display = 'block';
      shootBtn.style.display = 'none';
      resetBtn.style.display = 'inline-block';
      runHybridIdentification(apiBase64, onnxCanvas);
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
    fileInput.value = '';
  };
})();
