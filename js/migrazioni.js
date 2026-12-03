'use strict';

/* === SEZIONE MIGRAZIONI (LEAFLET STILE SITO + ROTTE CLICCABILI ANIMATE & MENSILE) === */
(function initWatchBirdingMigrazioni() {
  const section = document.getElementById('wbViewMigrazioni');
  const statusEl = document.getElementById('wbMigStatus');
  const monthsBar = document.getElementById('wbMigMonthsBar');
  const missingBtn = document.getElementById('wbMigMissingBtn');
  const refreshBtn = document.getElementById('wbMigRefreshBtn');

  const phaseTitleEl = document.getElementById('wbMigPhaseTitle');
  const phaseBadgeEl = document.getElementById('wbMigPhaseBadge');
  const leafletEl = document.getElementById('wbMigLeafletMap');
  const mapCanvas = document.getElementById('wbMigMapCanvas');
  const routesRow = document.getElementById('wbMigRoutesRow');
  const waveCanvas = document.getElementById('wbMigWaveCanvas');

  const selBanner = document.getElementById('wbMigSelectedBanner');
  const selTitleEl = document.getElementById('wbMigSelTitle');
  const selSubEl = document.getElementById('wbMigSelSub');
  const selClearBtn = document.getElementById('wbMigSelClearBtn');

  const tabLocalBtn = document.getElementById('wbMigTabLocalBtn');
  const tabItalyBtn = document.getElementById('wbMigTabItalyBtn');
  const listCountEl = document.getElementById('wbMigListCount');
  const listHintEl = document.getElementById('wbMigListHint');
  const gridEl = document.getElementById('wbMigGrid');

  if (!section || !leafletEl || !mapCanvas || !waveCanvas || !gridEl) return;

  const MONTHS_SHORT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
  const MONTHS_FULL = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

  // 5 grandi corridoi migratori italiani & europei [lat, lon]
  const FLYWAYS = [
    {
      id: 'alpine',
      name: 'Valichi Prealpini & Alpi',
      short: 'Valichi Alpini',
      pts: [[51.6, 9.6], [47.5, 9.5], [46.2, 9.3], [45.5, 9.2], [44.5, 8.9], [43.8, 8.1]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#181817',
      colorDark: '#f5f5f2',
      hint: 'Fringuelli, Peppole, Tordi, Sparvieri, Cince, Allodole'
    },
    {
      id: 'arctic',
      name: 'Rotta Nord-Est → Padana',
      short: 'Nord-Est (Svern.)',
      pts: [[54.5, 21.5], [50.8, 17.5], [47.8, 15.0], [46.1, 12.6], [45.4, 10.4], [45.1, 8.6]],
      peakSeasons: ['winter', 'autumn'],
      colorLight: '#2563eb',
      colorDark: '#60a5fa',
      hint: 'Cesena, Tordo sassello, Peppola, Smergo, Cormorano'
    },
    {
      id: 'tyrrhenian',
      name: 'Corridoio Tirrenico / Trans-Sahariano',
      short: 'Tirrenica',
      pts: [[31.5, 7.8], [35.2, 9.4], [38.2, 10.4], [40.8, 10.8], [43.6, 10.2], [45.2, 9.1], [47.2, 8.3]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#059669',
      colorDark: '#34d399',
      hint: 'Rondini, Balestrucci, Rigogoli, Cuculi, Upupa, Balie'
    },
    {
      id: 'adriatic',
      name: 'Rotta Adriatica & Zone Umide',
      short: 'Adriatica',
      pts: [[33.0, 19.2], [37.4, 18.4], [40.4, 18.2], [42.5, 14.8], [44.8, 12.4], [46.2, 13.5], [51.0, 16.8]],
      peakSeasons: ['spring', 'autumn', 'winter'],
      colorLight: '#d97706',
      colorDark: '#fbbf24',
      hint: 'Limicoli, Aironi, Spatole, Gru, Anatidi di passo'
    },
    {
      id: 'messina',
      name: 'Stretto di Messina & Appennino',
      short: 'Messina',
      pts: [[31.0, 13.0], [35.0, 12.1], [37.2, 14.5], [38.3, 15.6], [40.8, 14.7], [43.2, 12.4], [45.1, 11.0]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#7c3aed',
      colorDark: '#a78bfa',
      hint: 'Pecchiaioli, Bianconi, Rondoni, Falchi della regina, Gruccioni'
    }
  ];

  // Curve traffico mensile normalizzate (0..100) per M (passo), W (svernanti), B (estivanti)
  const MONTHLY_WAVE = {
    passo:     [18, 28, 68, 92, 85, 26, 22, 54, 90, 96, 56, 22],
    svernanti: [96, 90, 62, 22,  8,  4,  4,  6, 18, 52, 84, 98],
    estivanti: [ 4,  6, 36, 78, 96, 98, 95, 86, 62, 18,  5,  4]
  };

  let selectedMonth = new Date().getMonth() + 1;
  let selectedRouteId = 'all';
  let subTab = 'local'; // 'local' | 'italy'
  let onlyMissing = false;
  let userPos = { lat: 45.673, lon: 9.082 };
  let gbifMonthCache = new Map();
  let hasInit = false;
  let rafId = 0;
  let animPhase = 0;

  let migMap = null;
  let userPin = null;
  const routeLayers = new Map(); // id -> { hitPoly, visPoly }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function distanceToPolylineKm(lat, lon, pts) {
    let best = Infinity;
    for (let i = 0; i < pts.length - 1; i++) {
      const [aLat, aLon] = pts[i];
      const [bLat, bLon] = pts[i + 1];
      for (let t = 0; t <= 1; t += 0.2) {
        const d = haversineKm(lat, lon, aLat + (bLat - aLat) * t, aLon + (bLon - aLon) * t);
        if (d < best) best = d;
      }
    }
    return Math.round(best);
  }

  function getSeasonForMonth(m) {
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  function getSeasonMeta(m) {
    const s = getSeasonForMonth(m);
    if (s === 'spring') {
      return { season: s, title: `${MONTHS_FULL[m - 1]} · Migrazione Prenuziale (Sud → Nord)`, badge: 'Picco Passo + Arrivi' };
    }
    if (s === 'summer') {
      return { season: s, title: `${MONTHS_FULL[m - 1]} · Estivazione & Movimenti Post-Nuziali`, badge: m === 8 ? 'Estivanti + Primi Limicoli' : 'Estivanti in Italia' };
    }
    if (s === 'autumn') {
      return { season: s, title: `${MONTHS_FULL[m - 1]} · Migrazione Postnuziale (Nord → Sud)`, badge: 'Picco Passo Autunnale' };
    }
    return { season: s, title: `${MONTHS_FULL[m - 1]} · Svernamento & Irruzioni Invernali`, badge: 'Svernanti dal Nord-Est' };
  }

  /**
   * Classifica la fenologia della specie ed associa una o più rotte migratorie reali.
   */
  function analyzeMigrationStatus(sp) {
    const raw = String(sp.fenologia || '').trim();
    const fl = raw.toLowerCase();
    const hasSB = /\bsb\b/i.test(raw);
    const hasB = /\bb\b/i.test(raw) && !hasSB;
    const hasW = /\bw\b/i.test(raw) || fl.includes('svern');
    const hasM = /\bm\b/i.test(raw) || fl.includes('estiv') || fl.includes('migr');
    const isScarso = fl.includes('scarso') || fl.includes('accidentale') || fl.includes('irr');

    const pureResident = hasSB && !hasW && !hasM;
    const isSeasonalOnly = !pureResident && !hasSB && (hasW || hasM || hasB);

    const inSpring = hasM || hasB || hasW;
    let inSummer = hasB || hasSB || fl.includes('estiv');
    const inAutumn = hasM || hasB || hasW;
    let inWinter = hasW || hasSB;

    const isSummerVisitor = (hasB || fl.includes('estiv')) && !hasW && !hasSB;
    const isWinterVisitor = hasW && !hasB && !hasSB;
    const isPassageOnly = hasM && !hasB && !hasW && !hasSB;

    if (isSummerVisitor) inWinter = false;
    if (isWinterVisitor) inSummer = false;

    const tags = [];
    if (isWinterVisitor) tags.push('Solo Inverno (W)');
    else if (hasW && !hasSB) tags.push('Svernante (W)');
    if (isSummerVisitor) tags.push('Solo Estate (B)');
    if (isPassageOnly) tags.push('Solo Passo (M)');
    else if (hasM) tags.push('Passo (M)');
    if (!tags.length && raw) tags.push(raw);

    const g = String(sp.group || '').toLowerCase();
    const h = String(sp.habitat || '').toLowerCase();
    const flywayIds = [];

    if (hasW && (/strolaghe|anatidi|zigoli|tordi|corvidi|fringillidi/.test(g) || isWinterVisitor)) {
      flywayIds.push('arctic');
    }
    if (/limicoli|ardeidi|rallidi|laridi|pelecaniformi|fenicotteriformi|anatidi/.test(g) || /acque|lagh|palud|cost|cannet|litorali/.test(h)) {
      flywayIds.push('adriatic');
    }
    if (/rapaci|apodiformi|coraciiformi|caprimulgiformi|cuculiformi/.test(g) || /stretto|steppe|garighe/.test(h)) {
      flywayIds.push('messina');
    }
    if (/cince|picchi|fringillidi|silvidi|allodole|tordi|motacillidi|zigoli|rapaci/.test(g)) {
      flywayIds.push('alpine');
    }
    if (isSummerVisitor || isPassageOnly || /silvidi|tordi|motacillidi|rigogoli|rondini|cuculiformi/.test(g)) {
      flywayIds.push('tyrrhenian');
    }
    if (!flywayIds.length) flywayIds.push('tyrrhenian', 'alpine');

    return {
      raw,
      pureResident,
      isSeasonalOnly,
      isWinterVisitor,
      isSummerVisitor,
      isPassageOnly,
      isMigratory: hasM || hasW || hasB,
      isScarso,
      inMonth: (m) => {
        const s = getSeasonForMonth(m);
        if (s === 'winter') return inWinter || (m === 2 && hasM);
        if (s === 'spring') return inSpring;
        if (s === 'summer') return inSummer || (m === 8 && hasM);
        return inAutumn;
      },
      badge: tags[0] || 'Migratore',
      flywayIds,
      flywayId: flywayIds[0]
    };
  }

  function selectRoute(routeId, scrollToBirds = false) {
    if (routeId !== 'all' && selectedRouteId === routeId) {
      selectedRouteId = 'all';
    } else {
      selectedRouteId = routeId || 'all';
    }
    syncLeafletRouteStyles();
    renderRoutesRow();
    renderSelectedRouteBanner();
    renderSpeciesList();
    if (scrollToBirds && selectedRouteId !== 'all' && gridEl) {
      selBanner?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function syncLeafletRouteStyles() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const meta = getSeasonMeta(selectedMonth);
    const distances = FLYWAYS.map(fw => ({
      id: fw.id,
      dist: distanceToPolylineKm(userPos.lat, userPos.lon, fw.pts)
    }));
    const minDist = Math.min(...distances.map(d => d.dist));

    FLYWAYS.forEach(fw => {
      const layer = routeLayers.get(fw.id);
      if (!layer) return;
      const dist = distances.find(d => d.id === fw.id)?.dist ?? 999;
      const isNearest = dist <= minDist + 45;
      const isSel = selectedRouteId === fw.id;
      const isDimmed = selectedRouteId !== 'all' && !isSel;
      const isActiveSeason = fw.peakSeasons.includes(meta.season);
      const color = isDark ? fw.colorDark : fw.colorLight;

      layer.visPoly.setStyle({
        color,
        weight: isSel ? 4.5 : (isNearest || isActiveSeason ? 3.0 : 2.0),
        opacity: isDimmed ? 0.16 : 0.45
      });
    });
  }

  function ensureMigLeafletMap() {
    if (typeof L === 'undefined') return;
    if (migMap) {
      setTimeout(() => {
        migMap.invalidateSize();
        drawAnimatedFlywayOverlay();
      }, 90);
      return;
    }

    migMap = L.map('wbMigLeafletMap', {
      zoomControl: false,
      attributionControl: true
    }).setView([42.6, 12.2], 5);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18
    }).addTo(migMap);

    FLYWAYS.forEach(fw => {
      const visPoly = L.polyline(fw.pts, {
        color: fw.colorLight,
        weight: 3,
        opacity: 0.45,
        interactive: false
      }).addTo(migMap);

      // Polilinea invisibile larga 22px per click/tap facilissimo su desktop e iPhone
      const hitPoly = L.polyline(fw.pts, {
        color: '#000',
        weight: 22,
        opacity: 0,
        interactive: true
      }).addTo(migMap);

      hitPoly.on('click', (ev) => {
        if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent);
        selectRoute(fw.id, true);
      });
      hitPoly.bindTooltip(fw.name, { sticky: true, direction: 'top' });

      routeLayers.set(fw.id, { hitPoly, visPoly });
    });

    updateUserPinOnLeaflet();
    syncLeafletRouteStyles();

    migMap.on('move zoom viewreset resize', drawAnimatedFlywayOverlay);
  }

  function updateUserPinOnLeaflet() {
    if (!migMap || typeof L === 'undefined') return;
    if (userPin) migMap.removeLayer(userPin);
    userPin = L.marker([userPos.lat, userPos.lon], {
      icon: L.divIcon({
        html: '<div class="wb-mig-user-pin"></div>',
        className: '',
        iconSize: [14, 14],
        iconAnchor: [7, 7]
      }),
      interactive: false
    }).addTo(migMap);
  }

  function getDirectionalPts(fw, season) {
    let pts = fw.pts.slice();
    if (season === 'spring') {
      pts = pts.slice().reverse();
      if (fw.id === 'tyrrhenian' || fw.id === 'messina' || fw.id === 'adriatic') pts = fw.pts.slice();
    } else if (season === 'autumn') {
      if (fw.id === 'tyrrhenian' || fw.id === 'messina' || fw.id === 'adriatic') pts = fw.pts.slice().reverse();
    } else if (season === 'winter') {
      if (fw.id === 'tyrrhenian' || fw.id === 'messina') pts = fw.pts.slice().reverse();
    }
    return pts;
  }

  function drawAnimatedFlywayOverlay() {
    const rect = mapCanvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, Math.round((rect.width || leafletEl.clientWidth || 620) * dpr));
    const h = Math.max(200, Math.round((rect.height || leafletEl.clientHeight || 300) * dpr));
    if (mapCanvas.width !== w || mapCanvas.height !== h) {
      mapCanvas.width = w;
      mapCanvas.height = h;
    }
    const ctx = mapCanvas.getContext('2d');
    if (!ctx || !migMap) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.clearRect(0, 0, w, h);

    const meta = getSeasonMeta(selectedMonth);
    const distances = FLYWAYS.map(fw => ({
      id: fw.id,
      dist: distanceToPolylineKm(userPos.lat, userPos.lon, fw.pts)
    }));
    const minRouteDist = Math.min(...distances.map(d => d.dist));

    FLYWAYS.forEach(fw => {
      const distInfo = distances.find(d => d.id === fw.id);
      const isNearest = distInfo && distInfo.dist <= minRouteDist + 45;
      const isActiveSeason = fw.peakSeasons.includes(meta.season);
      const isSelected = selectedRouteId === 'all' || selectedRouteId === fw.id;
      const alpha = !isSelected ? 0.12 : (selectedRouteId === fw.id || isActiveSeason || isNearest ? 0.95 : 0.42);
      const color = isDark ? fw.colorDark : fw.colorLight;

      const geoPts = getDirectionalPts(fw, meta.season);
      const canvasPts = geoPts.map(([la, lo]) => {
        const pt = migMap.latLngToContainerPoint([la, lo]);
        return [pt.x * dpr, pt.y * dpr];
      });

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = (selectedRouteId === fw.id ? 3.8 : (isNearest ? 3.0 : 2.1)) * dpr;
      ctx.setLineDash([8 * dpr, 7 * dpr]);
      ctx.lineDashOffset = -animPhase * 22 * dpr;
      ctx.beginPath();
      canvasPts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      if (isSelected && (selectedRouteId === fw.id || isActiveSeason || isNearest)) {
        const segCount = canvasPts.length - 1;
        for (let pIdx = 0; pIdx < 2; pIdx++) {
          const prog = (animPhase * 0.28 + pIdx * 0.5) % 1;
          const scaled = prog * segCount;
          const si = Math.min(segCount - 1, Math.floor(scaled));
          const st = scaled - si;
          const px = canvasPts[si][0] + (canvasPts[si + 1][0] - canvasPts[si][0]) * st;
          const py = canvasPts[si][1] + (canvasPts[si + 1][1] - canvasPts[si][1]) * st;
          ctx.setLineDash([]);
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px, py, (selectedRouteId === fw.id ? 4.8 : 3.8) * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // Anello radar pulsante attorno al pin utente
    const uPt = migMap.latLngToContainerPoint([userPos.lat, userPos.lon]);
    const ux = uPt.x * dpr;
    const uy = uPt.y * dpr;
    const pulseR = (7 + (animPhase % 1) * 16) * dpr;
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(96,165,250,0.85)' : 'rgba(37,99,235,0.75)';
    ctx.lineWidth = 1.6 * dpr;
    ctx.globalAlpha = Math.max(0, 1 - (animPhase % 1));
    ctx.beginPath();
    ctx.arc(ux, uy, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWaveChart() {
    const rect = waveCanvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(300, Math.round((rect.width || 620) * dpr));
    const h = Math.round(112 * dpr);
    if (waveCanvas.width !== w || waveCanvas.height !== h) {
      waveCanvas.width = w;
      waveCanvas.height = h;
    }
    const ctx = waveCanvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.clearRect(0, 0, w, h);

    const padL = 10 * dpr;
    const padR = 10 * dpr;
    const padT = 14 * dpr;
    const padB = 20 * dpr;
    const cw = w - padL - padR;
    const ch = h - padT - padB;
    const colW = cw / 12;

    const selX = padL + (selectedMonth - 1) * colW;
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,23,0.07)';
    ctx.fillRect(selX, 4 * dpr, colW, h - padB);

    const drawCurve = (arr, color, fillAlpha) => {
      const pts = arr.map((v, idx) => [
        padL + idx * colW + colW / 2,
        padT + ch * (1 - v / 100)
      ]);
      ctx.save();
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else {
          const prev = pts[i - 1];
          const cx = (prev[0] + x) / 2;
          ctx.bezierCurveTo(cx, prev[1], cx, y, x, y);
        }
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2 * dpr;
      ctx.stroke();

      ctx.lineTo(pts[pts.length - 1][0], padT + ch);
      ctx.lineTo(pts[0][0], padT + ch);
      ctx.closePath();
      ctx.globalAlpha = fillAlpha;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    };

    drawCurve(MONTHLY_WAVE.estivanti, isDark ? '#34d399' : '#059669', 0.10);
    drawCurve(MONTHLY_WAVE.svernanti, isDark ? '#60a5fa' : '#2563eb', 0.12);
    drawCurve(MONTHLY_WAVE.passo, isDark ? '#f5f5f2' : '#181817', 0.12);

    ctx.font = `700 ${Math.round(9.5 * dpr)}px ui-monospace, Menlo, monospace`;
    ctx.textAlign = 'center';
    MONTHS_SHORT.forEach((lbl, idx) => {
      const cx = padL + idx * colW + colW / 2;
      ctx.fillStyle = (idx + 1 === selectedMonth)
        ? (isDark ? '#ffffff' : '#181817')
        : (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(24,24,23,0.5)');
      ctx.fillText(lbl, cx, h - 5 * dpr);
    });
  }

  function startAnimLoop() {
    stopAnimLoop();
    const loop = () => {
      if (!section.classList.contains('active')) {
        rafId = 0;
        return;
      }
      animPhase += 0.016;
      drawAnimatedFlywayOverlay();
      rafId = requestAnimationFrame(loop);
    };
    drawAnimatedFlywayOverlay();
    drawWaveChart();
    rafId = requestAnimationFrame(loop);
  }

  function stopAnimLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function renderMonthsBar() {
    if (!monthsBar) return;
    monthsBar.innerHTML = MONTHS_SHORT.map((lbl, idx) => {
      const m = idx + 1;
      const active = m === selectedMonth ? 'active' : '';
      return `<button type="button" class="wb-mig-month-btn ${active}" data-mig-month="${m}">${lbl}</button>`;
    }).join('');
    monthsBar.querySelectorAll('[data-mig-month]').forEach(btn => {
      btn.onclick = () => {
        selectedMonth = Number(btn.getAttribute('data-mig-month'));
        renderAllMigrationUI();
        ensureMonthGbif(selectedMonth);
      };
    });
  }

  function renderRoutesRow() {
    if (!routesRow) return;
    const ranked = FLYWAYS.map(fw => ({
      ...fw,
      dist: distanceToPolylineKm(userPos.lat, userPos.lon, fw.pts)
    })).sort((a, b) => a.dist - b.dist);

    const chips = [
      `<button type="button" class="wb-mig-route-chip ${selectedRouteId === 'all' ? 'active' : ''}" data-mig-route="all">Tutte le rotte</button>`,
      ...ranked.map(fw => {
        const active = selectedRouteId === fw.id ? 'active' : '';
        const nearLabel = fw.dist <= 60 ? `${fw.dist} km ★` : `${fw.dist} km`;
        return `<button type="button" class="wb-mig-route-chip ${active}" data-mig-route="${fw.id}" title="${fw.hint}">${fw.short} · ${nearLabel}</button>`;
      })
    ];
    routesRow.innerHTML = chips.join('');
    routesRow.querySelectorAll('[data-mig-route]').forEach(btn => {
      btn.onclick = () => {
        selectRoute(btn.getAttribute('data-mig-route') || 'all', false);
      };
    });
  }

  function renderSelectedRouteBanner() {
    if (!selBanner) return;
    if (selectedRouteId === 'all') {
      selBanner.classList.add('hidden');
      return;
    }
    const fw = FLYWAYS.find(f => f.id === selectedRouteId);
    if (!fw) {
      selBanner.classList.add('hidden');
      return;
    }
    const dist = distanceToPolylineKm(userPos.lat, userPos.lon, fw.pts);
    if (selTitleEl) selTitleEl.textContent = `${fw.name} (${dist} km da te)`;
    if (selSubEl) selSubEl.textContent = `Tipici su questa rotta: ${fw.hint}`;
    selBanner.classList.remove('hidden');
  }

  function renderSpeciesList() {
    const pool = typeof getPool === 'function' ? getPool() : (Array.isArray(SPECIES) ? SPECIES : []);
    if (!pool.length) return;

    const seen = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
    const gbifMap = gbifMonthCache.get(selectedMonth) || new Map();
    const meta = getSeasonMeta(selectedMonth);

    const enriched = pool.map(sp => {
      const mig = analyzeMigrationStatus(sp);
      const sciKey = typeof normSci === 'function' ? normSci(sp.sci) : sp.sci.toLowerCase();
      const localCount = gbifMap.get(sciKey) || 0;
      return { sp, mig, localCount, seen: seen.has(sciKey) };
    });

    let filtered = enriched.filter(item => {
      if (onlyMissing && item.seen) return false;
      if (selectedRouteId !== 'all' && !item.mig.flywayIds.includes(selectedRouteId)) return false;

      if (subTab === 'local') {
        return item.mig.isMigratory && item.mig.inMonth(selectedMonth) && (item.localCount > 0 || !item.mig.isScarso);
      }
      return item.mig.isSeasonalOnly && item.mig.inMonth(selectedMonth);
    });

    filtered.sort((a, b) => {
      if (subTab === 'local' && b.localCount !== a.localCount) {
        return b.localCount - a.localCount;
      }
      const aExcl = a.mig.isSeasonalOnly ? 1 : 0;
      const bExcl = b.mig.isSeasonalOnly ? 1 : 0;
      if (bExcl !== aExcl) return bExcl - aExcl;
      return (a.sp.dexId || 999) - (b.sp.dexId || 999);
    });

    const totalFound = filtered.length;
    const shown = filtered.slice(0, 60);
    const activeFw = selectedRouteId !== 'all' ? FLYWAYS.find(f => f.id === selectedRouteId) : null;

    if (tabLocalBtn) tabLocalBtn.classList.toggle('active', subTab === 'local');
    if (tabItalyBtn) tabItalyBtn.classList.toggle('active', subTab === 'italy');
    if (listCountEl) listCountEl.textContent = `${totalFound} specie`;
    if (listHintEl) {
      const routeScopeTxt = activeFw ? ` su ${activeFw.short}` : '';
      listHintEl.textContent = subTab === 'local'
        ? `Specie migratorie / svernanti plausibili intorno a te a ${MONTHS_FULL[selectedMonth - 1]}${routeScopeTxt}.`
        : `Specie NON stanziali presenti in Italia solo a ${MONTHS_FULL[selectedMonth - 1]}${routeScopeTxt} (${meta.season === 'winter' ? 'Svernanti invernali' : meta.season === 'summer' ? 'Estivanti' : 'Migratori di passo'}).`;
    }

    if (!shown.length) {
      gridEl.innerHTML = `<div class="wb-mig-empty">Nessun migratore trovato per i filtri selezionati in ${MONTHS_FULL[selectedMonth - 1]}.</div>`;
      return;
    }

    gridEl.innerHTML = shown.map(({ sp, mig, localCount, seen: isSeen }) => {
      const imgHtml = typeof buildStickerImgHTML === 'function'
        ? buildStickerImgHTML(sp, '', '')
        : `<span>${sp.it.slice(0, 2)}</span>`;
      const shownFwId = selectedRouteId !== 'all' ? selectedRouteId : mig.flywayId;
      const routeObj = FLYWAYS.find(f => f.id === shownFwId);
      const subTxt = localCount > 0
        ? `Zona: ${localCount} oss. · ${routeObj ? routeObj.short : ''}`
        : `${routeObj ? routeObj.short : sp.sci}`;
      return `
        <button type="button" class="wb-mig-sp-card" data-mig-code="${sp.code}">
          <div class="wb-mig-sp-thumb">${imgHtml}</div>
          <div class="wb-mig-sp-meta">
            <div class="wb-mig-sp-name">${isSeen ? '' : '★ '}${sp.it}</div>
            <div class="wb-mig-sp-sub">${subTxt}</div>
            <span class="wb-mig-tag">${mig.badge}</span>
          </div>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll('[data-mig-code]').forEach(btn => {
      btn.onclick = () => {
        const c = btn.getAttribute('data-mig-code');
        if (c && typeof window.openStickerSheet === 'function') {
          window.openStickerSheet(c, 'dex');
        }
      };
    });
  }

  function renderAllMigrationUI() {
    const meta = getSeasonMeta(selectedMonth);
    if (phaseTitleEl) phaseTitleEl.textContent = meta.title;
    if (phaseBadgeEl) phaseBadgeEl.textContent = meta.badge;
    if (missingBtn) missingBtn.classList.toggle('active', onlyMissing);

    syncLeafletRouteStyles();
    renderMonthsBar();
    renderRoutesRow();
    renderSelectedRouteBanner();
    drawWaveChart();
    renderSpeciesList();
  }

  async function ensureMonthGbif(month) {
    if (gbifMonthCache.has(month)) {
      renderSpeciesList();
      return;
    }
    if (statusEl) statusEl.textContent = `Caricamento flussi GBIF di ${MONTHS_FULL[month - 1]} nella tua zona...`;
    const minLat = (userPos.lat - 0.14).toFixed(4);
    const maxLat = (userPos.lat + 0.14).toFixed(4);
    const minLon = (userPos.lon - 0.18).toFixed(4);
    const maxLon = (userPos.lon + 0.18).toFixed(4);

    const freqMap = new Map();
    try {
      const url = `https://api.gbif.org/v1/occurrence/search?classKey=212&decimalLatitude=${minLat},${maxLat}&decimalLongitude=${minLon},${maxLon}&month=${month}&limit=0&facet=scientificName&facetLimit=220`;
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        (json?.facets?.[0]?.counts || []).forEach(c => {
          const k = typeof normSci === 'function' ? normSci(c.name) : String(c.name || '').toLowerCase();
          if (k) freqMap.set(k, (freqMap.get(k) || 0) + (Number(c.count) || 0));
        });
      }
    } catch (_) {}
    gbifMonthCache.set(month, freqMap);
    if (statusEl) {
      statusEl.textContent = `Zona GPS (${userPos.lat.toFixed(2)}, ${userPos.lon.toFixed(2)}) · ${freqMap.size} specie rilevate a ${MONTHS_FULL[month - 1]} · Tocca una rotta sulla mappa`;
    }
    renderSpeciesList();
  }

  async function initAndScan() {
    hasInit = true;
    ensureMigLeafletMap();
    renderAllMigrationUI();
    if ('geolocation' in navigator) {
      await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          p => {
            userPos = { lat: p.coords.latitude, lon: p.coords.longitude };
            updateUserPinOnLeaflet();
            resolve();
          },
          () => resolve(),
          { enableHighAccuracy: false, timeout: 4500 }
        );
      });
    }
    renderAllMigrationUI();
    await ensureMonthGbif(selectedMonth);
  }

  if (selClearBtn) {
    selClearBtn.onclick = () => selectRoute('all', false);
  }
  if (tabLocalBtn) {
    tabLocalBtn.onclick = () => { subTab = 'local'; renderSpeciesList(); };
  }
  if (tabItalyBtn) {
    tabItalyBtn.onclick = () => { subTab = 'italy'; renderSpeciesList(); };
  }
  if (missingBtn) {
    missingBtn.onclick = () => {
      onlyMissing = !onlyMissing;
      missingBtn.classList.toggle('active', onlyMissing);
      renderSpeciesList();
    };
  }
  if (refreshBtn) {
    refreshBtn.onclick = () => {
      gbifMonthCache.delete(selectedMonth);
      initAndScan();
    };
  }

  const obs = new MutationObserver(() => {
    if (!section.classList.contains('active')) {
      stopAnimLoop();
      return;
    }
    ensureMigLeafletMap();
    if (!hasInit) {
      initAndScan();
    } else {
      renderAllMigrationUI();
    }
    startAnimLoop();
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (section.classList.contains('active')) renderSpeciesList();
  });
})();
