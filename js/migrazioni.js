'use strict';

/* === SEZIONE MIGRAZIONI (ROTTE ANIMATE, ONDA MENSILE & PANORAMICA STAGIONALE) === */
(function initWatchBirdingMigrazioni() {
  const section = document.getElementById('wbViewMigrazioni');
  const statusEl = document.getElementById('wbMigStatus');
  const monthsBar = document.getElementById('wbMigMonthsBar');
  const missingBtn = document.getElementById('wbMigMissingBtn');
  const refreshBtn = document.getElementById('wbMigRefreshBtn');

  const phaseTitleEl = document.getElementById('wbMigPhaseTitle');
  const phaseBadgeEl = document.getElementById('wbMigPhaseBadge');
  const mapCanvas = document.getElementById('wbMigMapCanvas');
  const routesRow = document.getElementById('wbMigRoutesRow');
  const waveCanvas = document.getElementById('wbMigWaveCanvas');

  const tabLocalBtn = document.getElementById('wbMigTabLocalBtn');
  const tabItalyBtn = document.getElementById('wbMigTabItalyBtn');
  const listCountEl = document.getElementById('wbMigListCount');
  const listHintEl = document.getElementById('wbMigListHint');
  const gridEl = document.getElementById('wbMigGrid');

  if (!section || !mapCanvas || !waveCanvas || !gridEl) return;

  const MONTHS_SHORT = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
  const MONTHS_FULL = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

  // Bounding geo della mappa animata Europa - Mediterraneo - Nord Africa
  const GEO = { minLat: 29, maxLat: 56, minLon: -5, maxLon: 25 };

  // Contorni geografici semplificati [lat, lon] (Europa occ., Italia, Isole, Nord Africa, Balcani, Arco Alpino)
  const COAST_POLYS = [
    // Europa continentale (Francia - Spagna - Liguria - Veneto - Balcani)
    [[43.5,-5.0],[46.8,-1.8],[48.8,1.5],[51.0,2.5],[53.5,8.0],[55.5,12.5],[54.5,19.0],[56.0,24.5],[56.0,25.0],[46.0,25.0],[42.0,25.0],[40.5,22.8],[38.0,23.5],[37.2,21.8],[40.2,19.5],[42.5,18.7],[44.8,14.2],[45.6,13.7],[45.4,12.3],[44.8,12.4],[43.8,13.1],[41.8,16.1],[40.3,18.4],[39.8,16.5],[38.0,15.6],[38.9,16.1],[40.2,14.9],[41.8,12.2],[43.8,10.2],[44.4,8.9],[43.7,7.4],[43.2,5.3],[42.5,3.1],[40.5,0.6],[37.0,-2.0],[36.0,-5.0]],
    // Sicilia
    [[38.2,15.6],[37.1,15.3],[36.7,15.0],[37.5,13.1],[38.1,12.6],[38.1,14.1],[38.2,15.6]],
    // Sardegna + Corsica
    [[41.2,9.4],[39.9,9.7],[38.9,8.7],[39.7,8.4],[40.9,8.2],[41.2,9.4]],
    [[42.9,9.4],[41.4,9.2],[41.6,8.8],[42.5,8.7],[42.9,9.4]],
    // Nord Africa (Marocco - Algeria - Tunisia - Libia)
    [[35.8,-5.0],[36.7,3.0],[37.2,9.8],[35.6,11.0],[33.8,10.9],[32.9,13.2],[31.2,16.5],[32.8,22.0],[31.5,25.0],[29.0,25.0],[29.0,-5.0]],
    // Arcipelago Britannico / Mare del Nord accenno
    [[50.2,-5.0],[51.5,1.4],[54.0,-0.2],[56.0,-2.5],[56.0,-5.0]]
  ];

  // Cresta alpina orientativa
  const ALPS_LINE = [[44.2,7.3],[45.4,6.9],[46.0,7.8],[46.5,9.5],[46.8,11.5],[46.5,13.5]];

  // 5 grandi corridoi migratori italiani & europei
  const FLYWAYS = [
    {
      id: 'alpine',
      name: 'Valichi Prealpini & Alpi',
      short: 'Valichi Alpini',
      pts: [[52.0,9.5],[47.6,9.5],[46.2,9.3],[45.5,9.2],[44.5,8.9],[43.8,8.1]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#181817',
      colorDark: '#f5f5f2',
      hint: 'Fringuelli, Peppole, Tordi, Sparvieri, Cince di passo'
    },
    {
      id: 'arctic',
      name: 'Rotta Nord-Est → Padana',
      short: 'Nord-Est (Svern.)',
      pts: [[55.5,22.5],[51.5,18.0],[48.0,15.5],[46.1,12.8],[45.4,10.5],[45.1,8.7]],
      peakSeasons: ['winter', 'autumn'],
      colorLight: '#2563eb',
      colorDark: '#60a5fa',
      hint: 'Cesena, Tordo sassello, Peppola, Smergo, Cormorano'
    },
    {
      id: 'tyrrhenian',
      name: 'Corridoio Tirrenico / Trans-Sahariano',
      short: 'Tirrenica',
      pts: [[29.8,7.5],[34.5,9.2],[38.0,10.5],[40.5,10.8],[43.5,10.1],[45.2,9.1],[47.2,8.3]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#059669',
      colorDark: '#34d399',
      hint: 'Rondini, Balestrucci, Rigogoli, Cuculi, Upupa, Balie'
    },
    {
      id: 'adriatic',
      name: 'Rotta Adriatica & Zone Umide',
      short: 'Adriatica',
      pts: [[31.5,19.5],[37.2,18.5],[40.4,18.2],[42.5,14.8],[44.8,12.4],[46.2,13.5],[51.5,17.0]],
      peakSeasons: ['spring', 'autumn', 'winter'],
      colorLight: '#d97706',
      colorDark: '#fbbf24',
      hint: 'Limicoli, Aironi, Spatole, Gru, Anatidi di passo'
    },
    {
      id: 'messina',
      name: 'Stretto di Messina & Appennino',
      short: 'Messina',
      pts: [[29.8,13.0],[34.8,12.0],[37.2,14.5],[38.3,15.6],[40.8,14.7],[43.2,12.4],[45.1,11.0]],
      peakSeasons: ['spring', 'autumn'],
      colorLight: '#7c3aed',
      colorDark: '#a78bfa',
      hint: 'Pecchiaioli, Bianconi, Rondoni, Falchi della regina'
    }
  ];

  // Curve traffico mensile normalizzate (0..100) per M (passo), W (svernanti), B (estivanti)
  const MONTHLY_WAVE = {
    passo:     [18, 28, 68, 92, 85, 26, 22, 54, 90, 96, 56, 22],
    svernanti: [96, 90, 62, 22,  8,  4,  4,  6, 18, 52, 84, 98],
    estivanti: [ 4,  6, 36, 78, 96, 98, 95, 86, 62, 18,  5,  4]
  };

  let selectedMonth = new Date().getMonth() + 1; // 1..12
  let selectedRouteId = 'all';
  let subTab = 'local'; // 'local' | 'italy'
  let onlyMissing = false;
  let userPos = { lat: 45.673, lon: 9.082 };
  let gbifMonthCache = new Map(); // month -> Map(normSci -> count)
  let hasInit = false;
  let rafId = 0;
  let animPhase = 0;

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
      for (let t = 0; t <= 1; t += 0.25) {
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
      return {
        season: s,
        title: `${MONTHS_FULL[m - 1]} · Migrazione Prenuziale (Sud → Nord)`,
        badge: 'Picco Passo + Arrivi',
        dir: 1
      };
    }
    if (s === 'summer') {
      return {
        season: s,
        title: `${MONTHS_FULL[m - 1]} · Estivazione & Movimenti Post-Nuziali`,
        badge: m === 8 ? 'Estivanti + Primi Limicoli' : 'Estivanti in Italia',
        dir: m === 8 ? -1 : 0
      };
    }
    if (s === 'autumn') {
      return {
        season: s,
        title: `${MONTHS_FULL[m - 1]} · Migrazione Postnuziale (Nord → Sud)`,
        badge: 'Picco Passo Autunnale',
        dir: -1
      };
    }
    return {
      season: s,
      title: `${MONTHS_FULL[m - 1]} · Svernamento & Irruzioni Invernali`,
      badge: 'Svernanti dal Nord-Est',
      dir: -1
    };
  }

  /**
   * Classifica la fenologia della specie per capire in quali mesi è in Italia
   * ed escludere le specie puramente stanziali (SB senza W/M).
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
    // "Presenti solo in stagione": escludi gli SB/residenti presenti tutto l'anno!
    const isSeasonalOnly = !pureResident && !hasSB && (hasW || hasM || hasB);

    // Finestra mesi di presenza in Italia
    let inSpring = hasM || hasB || hasW;
    let inSummer = hasB || hasSB || fl.includes('estiv');
    let inAutumn = hasM || hasB || hasW;
    let inWinter = hasW || hasSB;

    // Migratori estivi (B, M o Estivante senza W)
    const isSummerVisitor = (hasB || fl.includes('estiv')) && !hasW && !hasSB;
    // Svernanti puri (W senza B)
    const isWinterVisitor = hasW && !hasB && !hasSB;
    // Passo puro (M senza B né W né SB)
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

    // Associa la rotta più probabile in base al gruppo / habitat
    const g = String(sp.group || '').toLowerCase();
    const h = String(sp.habitat || '').toLowerCase();
    let flywayId = 'tyrrhenian';
    if (isWinterVisitor || /strolaghe|anatidi|zigoli|tordi/.test(g) && hasW && !hasB) {
      flywayId = 'arctic';
    } else if (/limicoli|ardeidi|rallidi|laridi|pelecaniformi|fenicotteriformi/.test(g) || /acque|lagh|palud|cost/.test(h)) {
      flywayId = 'adriatic';
    } else if (/rapaci/.test(g) && (isPassageOnly || isSummerVisitor)) {
      flywayId = 'messina';
    } else if (/cince|picchi|fringillidi|silvidi|allodole/.test(g)) {
      flywayId = 'alpine';
    }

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
      flywayId
    };
  }

  const MAP_ZOOM = 4;
  const MAP_WORLD_PX = 256 * Math.pow(2, MAP_ZOOM);

  function lonToWorldPx(lon) {
    return ((lon + 180) / 360) * MAP_WORLD_PX;
  }

  function latToWorldPx(lat) {
    const rad = (lat * Math.PI) / 180;
    const mercN = Math.log(Math.tan(Math.PI / 4 + rad / 2));
    return (MAP_WORLD_PX / 2) - (MAP_WORLD_PX * mercN) / (2 * Math.PI);
  }

  const MAP_BOUNDS_PX = {
    x0: lonToWorldPx(GEO.minLon),
    x1: lonToWorldPx(GEO.maxLon),
    y0: latToWorldPx(GEO.maxLat),
    y1: latToWorldPx(GEO.minLat)
  };

  let physBasemapCanvas = null;
  let physBasemapPromise = null;

  function loadPhysicalBasemap() {
    if (physBasemapCanvas) return Promise.resolve(physBasemapCanvas);
    if (physBasemapPromise) return physBasemapPromise;

    const minTx = Math.floor(MAP_BOUNDS_PX.x0 / 256);
    const maxTx = Math.floor(MAP_BOUNDS_PX.x1 / 256);
    const minTy = Math.floor(MAP_BOUNDS_PX.y0 / 256);
    const maxTy = Math.floor(MAP_BOUNDS_PX.y1 / 256);
    const cols = maxTx - minTx + 1;
    const rows = maxTy - minTy + 1;

    const loadTile = (url) => new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => resolve(null), 5000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = url;
    });

    const jobs = [];
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/${MAP_ZOOM}/${ty}/${tx}`;
        jobs.push(loadTile(url).then(img => ({ img, dx: tx - minTx, dy: ty - minTy })));
      }
    }

    physBasemapPromise = Promise.all(jobs).then((items) => {
      const ok = items.filter(it => it.img).length;
      if (!ok) return null;
      const off = document.createElement('canvas');
      off.width = cols * 256;
      off.height = rows * 256;
      const octx = off.getContext('2d');
      items.forEach(({ img, dx, dy }) => {
        if (img) octx.drawImage(img, dx * 256, dy * 256, 256, 256);
      });
      physBasemapCanvas = {
        canvas: off,
        originX: minTx * 256,
        originY: minTy * 256
      };
      return physBasemapCanvas;
    }).catch(() => null);

    return physBasemapPromise;
  }

  function geoToCanvas(lat, lon, w, h) {
    const x = ((lonToWorldPx(lon) - MAP_BOUNDS_PX.x0) / (MAP_BOUNDS_PX.x1 - MAP_BOUNDS_PX.x0)) * w;
    const y = ((latToWorldPx(lat) - MAP_BOUNDS_PX.y0) / (MAP_BOUNDS_PX.y1 - MAP_BOUNDS_PX.y0)) * h;
    return [x, y];
  }

  function drawAnimatedFlywayMap() {
    const rect = mapCanvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.round((rect.width || 620) * dpr));
    const h = Math.max(190, Math.round(w * (9.5 / 16)));
    if (mapCanvas.width !== w || mapCanvas.height !== h) {
      mapCanvas.width = w;
      mapCanvas.height = h;
    }
    const ctx = mapCanvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.clearRect(0, 0, w, h);

    if (physBasemapCanvas) {
      const sx = MAP_BOUNDS_PX.x0 - physBasemapCanvas.originX;
      const sy = MAP_BOUNDS_PX.y0 - physBasemapCanvas.originY;
      const sw = MAP_BOUNDS_PX.x1 - MAP_BOUNDS_PX.x0;
      const sh = MAP_BOUNDS_PX.y1 - MAP_BOUNDS_PX.y0;
      ctx.save();
      if (isDark) ctx.filter = 'brightness(0.68) contrast(1.12) saturate(0.92)';
      ctx.drawImage(physBasemapCanvas.canvas, sx, sy, sw, sh, 0, 0, w, h);
      ctx.restore();
      if (isDark) {
        ctx.fillStyle = 'rgba(12, 12, 11, 0.22)';
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      loadPhysicalBasemap();
      // Fallback leggero solo mentre scarica la mappa fisica o offline
      ctx.fillStyle = isDark ? '#121211' : '#dce8ef';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = isDark ? '#242420' : '#e6e0cc';
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(24,24,23,0.18)';
      ctx.lineWidth = 1.0 * dpr;
      COAST_POLYS.forEach(poly => {
        ctx.beginPath();
        poly.forEach(([lat, lon], idx) => {
          const [x, y] = geoToCanvas(lat, lon, w, h);
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    // Griglia meridiano-parallelo discreta sopra il rilievo
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,23,0.08)';
    ctx.lineWidth = 0.8 * dpr;
    for (let lat = 30; lat <= 55; lat += 5) {
      const [, y] = geoToCanvas(lat, GEO.minLon, w, h);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    for (let lon = 0; lon <= 25; lon += 5) {
      const [x] = geoToCanvas(GEO.minLat, lon, w, h);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }

    const meta = getSeasonMeta(selectedMonth);
    const distances = FLYWAYS.map(fw => ({
      id: fw.id,
      dist: distanceToPolylineKm(userPos.lat, userPos.lon, fw.pts)
    }));
    const minRouteDist = Math.min(...distances.map(d => d.dist));

    // Disegna ogni rotta migratoria con flusso animato
    FLYWAYS.forEach(fw => {
      const distInfo = distances.find(d => d.id === fw.id);
      const isNearest = distInfo && distInfo.dist <= minRouteDist + 45;
      const isActiveSeason = fw.peakSeasons.includes(meta.season);
      const isSelected = selectedRouteId === 'all' || selectedRouteId === fw.id;
      const alpha = !isSelected ? 0.14 : (isActiveSeason || isNearest ? 0.92 : 0.35);
      const color = isDark ? fw.colorDark : fw.colorLight;

      // In inverno arctic va Nord-Est -> Italia (ordine punti); in primavera S->N (invertito tranne arctic S->N di rientro)
      let pts = fw.pts.slice();
      if (meta.season === 'spring') {
        pts = pts.slice().reverse();
        if (fw.id === 'tyrrhenian' || fw.id === 'messina' || fw.id === 'adriatic') pts = fw.pts.slice();
      } else if (meta.season === 'autumn') {
        if (fw.id === 'tyrrhenian' || fw.id === 'messina' || fw.id === 'adriatic') pts = fw.pts.slice().reverse();
      } else if (meta.season === 'winter') {
        if (fw.id === 'tyrrhenian' || fw.id === 'messina') pts = fw.pts.slice().reverse();
      }

      const canvasPts = pts.map(([la, lo]) => geoToCanvas(la, lo, w, h));

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = (isNearest || selectedRouteId === fw.id ? 3.0 : 2.0) * dpr;
      ctx.setLineDash([8 * dpr, 7 * dpr]);
      ctx.lineDashOffset = -animPhase * 22 * dpr;
      ctx.beginPath();
      canvasPts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Particella luminosa che viaggia lungo il corridoio
      if (isSelected && (isActiveSeason || isNearest)) {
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
          ctx.arc(px, py, 3.6 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // Posizione GPS utente con onda radar pulsante
    const [ux, uy] = geoToCanvas(userPos.lat, userPos.lon, w, h);
    const pulseR = (6 + (animPhase % 1) * 16) * dpr;
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(24,24,23,0.45)';
    ctx.lineWidth = 1.4 * dpr;
    ctx.globalAlpha = Math.max(0, 1 - (animPhase % 1));
    ctx.beginPath();
    ctx.arc(ux, uy, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = isDark ? '#ffffff' : '#181817';
    ctx.strokeStyle = isDark ? '#181817' : '#ffffff';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(ux, uy, 4.8 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `700 ${Math.round(10 * dpr)}px ui-monospace, Menlo, monospace`;
    ctx.fillStyle = isDark ? '#f5f5f2' : '#181817';
    ctx.fillText('TU', ux + 8 * dpr, uy + 3 * dpr);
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

    // Colonna evidenziata per mese selezionato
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

      // Riempimento morbido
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

    // Etichette 12 mesi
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
      drawAnimatedFlywayMap();
      rafId = requestAnimationFrame(loop);
    };
    drawAnimatedFlywayMap();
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
        selectedRouteId = btn.getAttribute('data-mig-route') || 'all';
        renderRoutesRow();
        renderSpeciesList();
      };
    });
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
      if (selectedRouteId !== 'all' && item.mig.flywayId !== selectedRouteId) return false;

      if (subTab === 'local') {
        // Migranti o svernanti presenti nel mese e plausibili nella tua zona (GBIF locale o non rari nella rotta)
        return item.mig.isMigratory && item.mig.inMonth(selectedMonth) && (item.localCount > 0 || !item.mig.isScarso);
      }
      // 'italy': presenti in Italia SOLO in questa stagione / non stanziali (esclude SB puri!)
      return item.mig.isSeasonalOnly && item.mig.inMonth(selectedMonth);
    });

    filtered.sort((a, b) => {
      if (subTab === 'local') {
        if (b.localCount !== a.localCount) return b.localCount - a.localCount;
      }
      // Metti in cima le specie esclusive della stagione corrente rispetto a quelle comuni tutto l'anno
      const aExcl = a.mig.isSeasonalOnly ? 1 : 0;
      const bExcl = b.mig.isSeasonalOnly ? 1 : 0;
      if (bExcl !== aExcl) return bExcl - aExcl;
      return (a.sp.dexId || 999) - (b.sp.dexId || 999);
    });

    const totalFound = filtered.length;
    const shown = filtered.slice(0, 60);

    if (tabLocalBtn) tabLocalBtn.classList.toggle('active', subTab === 'local');
    if (tabItalyBtn) tabItalyBtn.classList.toggle('active', subTab === 'italy');
    if (listCountEl) listCountEl.textContent = `${totalFound} specie`;
    if (listHintEl) {
      listHintEl.textContent = subTab === 'local'
        ? `Specie migratorie / svernanti plausibili intorno a te a ${MONTHS_FULL[selectedMonth - 1]} (ordinate per presenze GBIF locali).`
        : `Specie NON stanziali presenti in Italia solo nella fascia di ${MONTHS_FULL[selectedMonth - 1]} (${meta.season === 'winter' ? 'Svernanti invernali dal Nord' : meta.season === 'summer' ? 'Estivanti nidificanti dall\'Africa' : 'Migratori di passo'}).`;
    }

    if (!shown.length) {
      gridEl.innerHTML = `<div class="wb-mig-empty">Nessun migratore trovato per i filtri selezionati in ${MONTHS_FULL[selectedMonth - 1]}.</div>`;
      return;
    }

    gridEl.innerHTML = shown.map(({ sp, mig, localCount, seen: isSeen }) => {
      const imgHtml = typeof buildStickerImgHTML === 'function'
        ? buildStickerImgHTML(sp, '', '')
        : `<span>${sp.it.slice(0, 2)}</span>`;
      const routeObj = FLYWAYS.find(f => f.id === mig.flywayId);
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

    renderMonthsBar();
    renderRoutesRow();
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
      statusEl.textContent = `Zona GPS (${userPos.lat.toFixed(2)}, ${userPos.lon.toFixed(2)}) · ${freqMap.size} specie rilevate a ${MONTHS_FULL[month - 1]}`;
    }
    renderSpeciesList();
  }

  async function initAndScan() {
    hasInit = true;
    renderAllMigrationUI();
    if ('geolocation' in navigator) {
      await new Promise(resolve => {
        navigator.geolocation.getCurrentPosition(
          p => {
            userPos = { lat: p.coords.latitude, lon: p.coords.longitude };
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
