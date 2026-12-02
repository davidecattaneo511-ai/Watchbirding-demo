'use strict';

/* === MOTORE ALBERO EVOLUTIVO RADIALE v2 (STICKER + TOP BIRDDEX + FULLSCREEN ORIZZONTALE) === */
(function initEverybirdPhyloEngine() {
  const ORDER_LABELS = {
    Passeriformes: 'Passeriformi',
    Psittaciformes: 'Pappagalli',
    Falconiformes: 'Falchi',
    Piciformes: 'Picchi',
    Coraciiformes: 'Martin pesc. e grucc.',
    Bucerotiformes: 'Upupe',
    Strigiformes: 'Gufi e civette',
    Accipitriformes: 'Aquile e poiane',
    Pelecaniformes: 'Aironi e ibis',
    Suliformes: 'Cormorani e sule',
    Ciconiiformes: 'Cicogne',
    Procellariiformes: 'Berte e procellarie',
    Gaviiformes: 'Strolaghe',
    Charadriiformes: 'Limicoli e gabbiani',
    Gruiformes: 'Gru e rallidi',
    Apodiformes: 'Rondoni',
    Caprimulgiformes: 'Succiacapre',
    Otidiformes: 'Otarde',
    Cuculiformes: 'Cuculi',
    Columbiformes: 'Piccioni e tortore',
    Podicipediformes: 'Svassi',
    Phoenicopteriformes: 'Fenicotteri',
    Anseriformes: 'Anatre e oche',
    Galliformes: 'Galliformi'
  };

  const ORDER_MYA = {
    Passeriformes: 54, Psittaciformes: 54, Falconiformes: 54,
    Piciformes: 50, Coraciiformes: 50, Bucerotiformes: 52,
    Strigiformes: 58, Accipitriformes: 58,
    Pelecaniformes: 55, Suliformes: 55, Ciconiiformes: 55,
    Procellariiformes: 58, Gaviiformes: 58,
    Charadriiformes: 61, Gruiformes: 62,
    Apodiformes: 56, Caprimulgiformes: 63,
    Otidiformes: 61, Cuculiformes: 61, Columbiformes: 62,
    Podicipediformes: 56, Phoenicopteriformes: 56,
    Anseriformes: 72, Galliformes: 72
  };

  const AVIAN_CLADOGRAM = {
    id: 'Neognathae', mya: 86, children: [
      {
        id: 'Neoaves', mya: 69, children: [
          {
            id: 'Telluraves', mya: 64, children: [
              {
                id: 'Australaves', mya: 60, children: [
                  {
                    id: 'Psittacopasserae', mya: 54, children: [
                      { order: 'Passeriformes', mya: 0 },
                      { order: 'Psittaciformes', mya: 0 }
                    ]
                  },
                  { order: 'Falconiformes', mya: 0 }
                ]
              },
              {
                id: 'Afroaves', mya: 61, children: [
                  {
                    id: 'Coraciimorphae', mya: 56, children: [
                      {
                        id: 'Picocoraciae', mya: 50, children: [
                          { order: 'Piciformes', mya: 0 },
                          { order: 'Coraciiformes', mya: 0 }
                        ]
                      },
                      { order: 'Bucerotiformes', mya: 0 }
                    ]
                  },
                  {
                    id: 'Accipitrimorphae_Strig', mya: 59, children: [
                      { order: 'Strigiformes', mya: 0 },
                      { order: 'Accipitriformes', mya: 0 }
                    ]
                  }
                ]
              }
            ]
          },
          {
            id: 'Aequornithes', mya: 62, children: [
              {
                id: 'Pelecanimorphae', mya: 55, children: [
                  { order: 'Pelecaniformes', mya: 0 },
                  { order: 'Suliformes', mya: 0 },
                  { order: 'Ciconiiformes', mya: 0 }
                ]
              },
              {
                id: 'Austrodyptornithes', mya: 58, children: [
                  { order: 'Procellariiformes', mya: 0 },
                  { order: 'Gaviiformes', mya: 0 }
                ]
              }
            ]
          },
          {
            id: 'Cursorimorphae', mya: 63, children: [
              { order: 'Charadriiformes', mya: 0 },
              { order: 'Gruiformes', mya: 0 }
            ]
          },
          {
            id: 'Strisores', mya: 63, children: [
              { order: 'Apodiformes', mya: 0 },
              { order: 'Caprimulgiformes', mya: 0 }
            ]
          },
          {
            id: 'Columbaves', mya: 64, children: [
              {
                id: 'Otidimorphae', mya: 61, children: [
                  { order: 'Otidiformes', mya: 0 },
                  { order: 'Cuculiformes', mya: 0 }
                ]
              },
              { order: 'Columbiformes', mya: 0 }
            ]
          },
          {
            id: 'Mirandornithes', mya: 56, children: [
              { order: 'Podicipediformes', mya: 0 },
              { order: 'Phoenicopteriformes', mya: 0 }
            ]
          }
        ]
      },
      {
        id: 'Galloanserae', mya: 72, children: [
          { order: 'Anseriformes', mya: 0 },
          { order: 'Galliformes', mya: 0 }
        ]
      }
    ]
  };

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

  function getOrderOf(sp) {
    if (!sp) return 'Passeriformes';
    const ord = String(sp.order || sp.ordine || '').trim();
    if (ORDER_LABELS[ord]) return ord;
    const fam = String(sp.fam || sp.family || sp.famiglia || '').toLowerCase().trim();
    if (FAM_TO_ORDER[fam]) return FAM_TO_ORDER[fam];

    const sci = String(sp.sci || '').toLowerCase();
    if (/^(anas|mareca|spatula|aythya|anser|branta|cygnus|tadorna|mergus|bucephala|netta|oxyura)/.test(sci)) return 'Anseriformes';
    if (/^(phasianus|perdix|alectoris|coturnix|lagopus|lyrurus|tetrao|tetrastes)/.test(sci)) return 'Galliformes';
    if (/^(ardea|botaurus|ixobrychus|nycticorax|egretta|bubulcus|ardeola|plegadis|platalea)/.test(sci)) return 'Pelecaniformes';
    if (/^(phalacrocorax|microcarbo|morus)/.test(sci)) return 'Suliformes';
    if (/^(ciconia)/.test(sci)) return 'Ciconiiformes';
    if (/^(podiceps|tachybaptus)/.test(sci)) return 'Podicipediformes';
    if (/^(phoenicopterus)/.test(sci)) return 'Phoenicopteriformes';
    if (/^(columba|streptopelia)/.test(sci)) return 'Columbiformes';
    if (/^(cuculus|clamator)/.test(sci)) return 'Cuculiformes';
    if (/^(apus|tachymarptis)/.test(sci)) return 'Apodiformes';
    if (/^(caprimulgus)/.test(sci)) return 'Caprimulgiformes';
    if (/^(gallinula|fulica|rallus|porzana|zapornia|crex|grus)/.test(sci)) return 'Gruiformes';
    if (/^(larus|chroicocephalus|ichthyaetus|sterna|thalasseus|chlidonias|vanellus|charadrius|tringa|actitis|calidris|gallinago|scolopax|numenius|limosa|himantopus|recurvirostra|haematopus|burhinus|glareola)/.test(sci)) return 'Charadriiformes';
    if (/^(gavia)/.test(sci)) return 'Gaviiformes';
    if (/^(calonectris|puffinus|hydrobates)/.test(sci)) return 'Procellariiformes';
    if (/^(buteo|accipiter|astur|aquila|clanga|circus|milvus|pernis|circaetus|gyps|gypaetus|neophron|pandion|haliaeetus|hieraaetus)/.test(sci)) return 'Accipitriformes';
    if (/^(falco)/.test(sci)) return 'Falconiformes';
    if (/^(strix|asio|athene|otus|bubo|glaucidium|aegolius|tyto)/.test(sci)) return 'Strigiformes';
    if (/^(upupa)/.test(sci)) return 'Bucerotiformes';
    if (/^(alcedo|merops|coracias)/.test(sci)) return 'Coraciiformes';
    if (/^(picus|dendrocopos|dryobates|dryocopus|leiopicus|jynx)/.test(sci)) return 'Piciformes';
    if (/^(psittacula|myiopsitta)/.test(sci)) return 'Psittaciformes';
    return 'Passeriformes';
  }

  function getFamilyOf(sp) {
    return String(sp.fam || sp.family || sp.famiglia || getOrderOf(sp)).trim();
  }

  function getGenusOf(sp) {
    return String(sp.sci || '').trim().split(/\s+/)[0] || 'Genere';
  }

  function getSpeciesDexNum(sp, idx) {
    const raw = sp.num ?? sp.number ?? sp.id ?? sp.dexNum ?? sp.index;
    const n = parseInt(String(raw || '').replace(/\D+/g, ''), 10);
    return Number.isFinite(n) && n > 0 ? n : (idx + 1);
  }

  function filterPoolByScope(scope) {
    const all = getPool();
    if (scope === 'regionale') {
      return all.filter((sp, i) => getSpeciesDexNum(sp, i) <= 264);
    }
    if (scope === 'nazionale') {
      return all.filter((sp, i) => getSpeciesDexNum(sp, i) <= 337);
    }
    return all.slice(0, 584);
  }

  function buildSubtree(pool, seenSet, path) {
    if (path.length === 0) {
      const byOrder = new Map();
      pool.forEach(sp => {
        const o = getOrderOf(sp);
        if (!byOrder.has(o)) byOrder.set(o, []);
        byOrder.get(o).push(sp);
      });

      function prune(node) {
        if (node.order) {
          const list = byOrder.get(node.order) || [];
          if (!list.length) return null;
          const seenList = list.filter(s => seenSet.has(normSci(s.sci)));
          return {
            id: node.order,
            label: ORDER_LABELS[node.order] || node.order,
            mya: 0,
            total: list.length,
            seen: seenList.length,
            rep: seenList[0] || list[0],
            drillKey: node.order,
            speciesList: list
          };
        }
        const kids = (node.children || []).map(prune).filter(Boolean);
        if (!kids.length) return null;
        if (kids.length === 1) return kids[0];
        return {
          id: node.id,
          mya: node.mya,
          children: kids,
          seen: kids.reduce((a, k) => a + k.seen, 0),
          total: kids.reduce((a, k) => a + k.total, 0)
        };
      }
      return { tree: prune(AVIAN_CLADOGRAM), maxMya: 86, level: 'order' };
    }

    let subPool = pool.filter(sp => getOrderOf(sp) === path[0]);
    let groupFn = getFamilyOf;
    let level = 'family';
    let maxMya = 45;

    if (path.length === 2) {
      subPool = subPool.filter(sp => getFamilyOf(sp) === path[1]);
      groupFn = getGenusOf;
      level = 'genus';
      maxMya = 25;
    } else if (path.length >= 3) {
      subPool = subPool.filter(sp => getFamilyOf(sp) === path[1] && getGenusOf(sp) === path[2]);
      groupFn = (sp) => sp.it || sp.sci;
      level = 'species';
      maxMya = 12;
    }

    const groups = new Map();
    subPool.forEach(sp => {
      const k = groupFn(sp);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(sp);
    });

    const leaves = Array.from(groups.entries()).map(([k, list]) => {
      const seenList = list.filter(s => seenSet.has(normSci(s.sci)));
      return {
        id: k,
        label: k,
        mya: 0,
        total: list.length,
        seen: seenList.length,
        rep: seenList[0] || list[0],
        drillKey: level === 'species' ? null : k,
        species: level === 'species' ? list[0] : null,
        speciesList: list
      };
    });

    function clusterLeaves(arr, depthMya) {
      if (arr.length <= 1) return arr[0] || null;
      if (arr.length === 2) {
        return {
          id: arr[0].id + '_' + arr[1].id,
          mya: Math.max(2, Math.round(depthMya)),
          children: arr,
          seen: arr[0].seen + arr[1].seen,
          total: arr[0].total + arr[1].total
        };
      }
      const mid = Math.ceil(arr.length / 2);
      const left = clusterLeaves(arr.slice(0, mid), depthMya * 0.72);
      const right = clusterLeaves(arr.slice(mid), depthMya * 0.72);
      return {
        id: 'node_' + arr.length,
        mya: Math.max(3, Math.round(depthMya)),
        children: [left, right].filter(Boolean),
        seen: (left?.seen || 0) + (right?.seen || 0),
        total: (left?.total || 0) + (right?.total || 0)
      };
    }

    return { tree: clusterLeaves(leaves, maxMya * 0.85), maxMya, level };
  }

  /* === MODALE FULLSCREEN ORIZZONTALE === */
  const fsModal = document.getElementById('wbPhyloFsModal');
  const fsInner = document.getElementById('wbPhyloFsInner');
  const fsClose = document.getElementById('wbPhyloFsCloseBtn');
  const fsRotate = document.getElementById('wbPhyloFsRotateBtn');

  if (fsClose && fsModal) {
    fsClose.onclick = () => {
      fsModal.classList.remove('open', 'is-landscape');
    };
  }
  if (fsRotate && fsModal) {
    fsRotate.onclick = () => fsModal.classList.toggle('is-landscape');
  }

  function openPhyloFullscreen(opts) {
    if (!fsModal || !fsInner) return;
    fsModal.classList.add('open');
    renderPhyloWidget(fsInner, { ...opts, isFullscreen: true });
  }

  /* === RENDERER CLADOGRAMMA RADIALE (CON <image> SVG NATIVI PER iOS SAFARI) === */
  function renderPhyloWidget(container, opts = {}) {
    const scope = opts.scope || 'nazionale';
    const path = opts.path || [];
    const highlightSp = opts.highlightSp || null;
    const showScopeSwitcher = Boolean(opts.showScopeSwitcher);
    const isFullscreen = Boolean(opts.isFullscreen);

    const pool = filterPoolByScope(scope);
    const seenSet = getSeenSet();
    const { tree, maxMya, level } = buildSubtree(pool, seenSet, path);

    container.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'wb-phylo-head';
    head.innerHTML = `<span style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.7;">Albero Evolutivo</span>`;

    const actions = document.createElement('div');
    actions.className = 'wb-phylo-actions';

    if (showScopeSwitcher) {
      const sw = document.createElement('div');
      sw.className = 'wb-phylo-scopes';
      [
        { id: 'nazionale', label: 'Nazionale' },
        { id: 'regionale', label: 'Regionale' },
        { id: 'misteriosi', label: 'Misteriosi' }
      ].forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'wb-phylo-scope-btn' + (scope === s.id ? ' active' : '');
        b.textContent = s.label;
        b.onclick = () => renderPhyloWidget(container, { ...opts, scope: s.id, path: [] });
        sw.appendChild(b);
      });
      actions.appendChild(sw);
    }

    if (!isFullscreen) {
      const fsBtn = document.createElement('button');
      fsBtn.type = 'button';
      fsBtn.className = 'wb-phylo-fs-btn';
      fsBtn.textContent = '⤢ Schermo intero';
      fsBtn.onclick = () => openPhyloFullscreen({ ...opts, scope, path });
      actions.appendChild(fsBtn);
    }

    head.appendChild(actions);
    container.appendChild(head);

    const crumb = document.createElement('div');
    crumb.className = 'wb-phylo-crumb';
    const crumbItems = [{ label: 'Tutti gli uccelli', nextPath: [] }];
    path.forEach((seg, idx) => {
      crumbItems.push({
        label: idx === 0 ? (ORDER_LABELS[seg] || seg) : seg,
        nextPath: path.slice(0, idx + 1)
      });
    });
    crumbItems.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.textContent = '/';
        sep.style.opacity = '0.4';
        crumb.appendChild(sep);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = c.label;
      if (idx === crumbItems.length - 1) btn.className = 'current';
      btn.onclick = () => renderPhyloWidget(container, { ...opts, path: c.nextPath });
      crumb.appendChild(btn);
    });
    container.appendChild(crumb);

    if (!tree) {
      const empty = document.createElement('div');
      empty.style.cssText = 'font-size:12px;opacity:.65;padding:12px 0;';
      empty.textContent = 'Nessuna specie disponibile in questa categoria.';
      container.appendChild(empty);
      return;
    }

    const leaves = [];
    (function collect(n) {
      if (!n.children || !n.children.length) leaves.push(n);
      else n.children.forEach(collect);
    })(tree);

    const nLeaves = leaves.length;
    leaves.forEach((lf, i) => {
      lf._angle = nLeaves === 1 ? 90 : (180 - (i / (nLeaves - 1)) * 180);
    });

    const hlSci = highlightSp ? normSci(highlightSp.sci) : '';
    (function computeInternal(n) {
      if (!n.children || !n.children.length) {
        n._isHl = Boolean(hlSci && (n.speciesList || []).some(s => normSci(s.sci) === hlSci));
        return;
      }
      n.children.forEach(computeInternal);
      const angles = n.children.map(c => c._angle);
      n._minA = Math.min(...angles);
      n._maxA = Math.max(...angles);
      n._angle = (n._minA + n._maxA) / 2;
      n._isHl = n.children.some(c => c._isHl);
    })(tree);

    const cx = 340, cy = 355;
    const rOuter = 212, rInner = 34;
    const rForMya = (m) => rOuter - ((Math.min(maxMya, m) / maxMya) * (rOuter - rInner));
    const pt = (r, deg) => {
      const rad = (deg * Math.PI) / 180;
      return [cx + Math.cos(rad) * r, cy - Math.sin(rad) * r];
    };

    let svg = `<svg viewBox="0 0 680 392" width="100%">`;

    const ticks = maxMya >= 60 ? [0, 20, 40, 60, 80] : (maxMya >= 25 ? [0, 10, 20, 30, 40] : [0, 4, 8, 12]);
    ticks.filter(t => t <= maxMya).forEach(m => {
      const r = rForMya(m);
      svg += `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="currentColor" stroke-opacity="0.11" stroke-width="1"/>`;
      svg += `<text x="${cx - r}" y="${cy + 14}" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.5" font-family="monospace">${m}</text>`;
      if (m > 0) svg += `<text x="${cx + r}" y="${cy + 14}" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.5" font-family="monospace">${m}</text>`;
    });
    svg += `<text x="${cx}" y="${cy + 30}" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.55" font-family="monospace" letter-spacing="1.2">MILIONI DI ANNI FA (STIME)</text>`;

    (function drawBranches(n, parentMya) {
      const rNode = rForMya(n.mya);
      const rParent = rForMya(parentMya);
      const [x1, y1] = pt(rParent, n._angle);
      const [x2, y2] = pt(rNode, n._angle);

      const strokeCol = n._isHl ? '#dc2626' : 'currentColor';
      const strokeOp = n._isHl ? 0.95 : (n.seen > 0 ? 0.78 : 0.18);
      const strokeW = n._isHl ? 2.4 : (n.seen > 0 ? 1.6 : 1);

      svg += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${strokeCol}" stroke-opacity="${strokeOp}" stroke-width="${strokeW}" stroke-linecap="round"/>`;

      if (n.children && n.children.length) {
        const [ax1, ay1] = pt(rNode, n._maxA);
        const [ax2, ay2] = pt(rNode, n._minA);
        const largeArc = (n._maxA - n._minA) > 180 ? 1 : 0;
        svg += `<path d="M ${ax1.toFixed(1)} ${ay1.toFixed(1)} A ${rNode.toFixed(1)} ${rNode.toFixed(1)} 0 ${largeArc} 1 ${ax2.toFixed(1)} ${ay2.toFixed(1)}" fill="none" stroke="${strokeCol}" stroke-opacity="${strokeOp}" stroke-width="${strokeW}"/>`;
        n.children.forEach(ch => drawBranches(ch, n.mya));
      }
    })(tree, maxMya);

    leaves.forEach((lf, idx) => {
      const [ex, ey] = pt(rOuter, lf._angle);
      const [sx, sy] = pt(rOuter + 14, lf._angle);
      const [tx, ty] = pt(rOuter + 28, lf._angle);
      const isLeft = lf._angle > 90;
      const rot = isLeft ? (180 - lf._angle) : -lf._angle;
      const anchor = isLeft ? 'end' : 'start';
      const countTxt = level === 'species' ? '' : `${lf.seen}/${lf.total} `;
      const labelTxt = `${countTxt}${lf.label}`;
      const col = lf._isHl ? '#dc2626' : 'currentColor';
      const op = lf._isHl ? 1 : (lf.seen > 0 ? 0.92 : 0.42);

      svg += `<g class="wb-phylo-node-hit" data-leaf-idx="${idx}">`;
      svg += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${lf._isHl ? 3.5 : 2.5}" fill="${lf._isHl ? '#dc2626' : (lf.seen > 0 ? '#16a34a' : 'currentColor')}" fill-opacity="${lf.seen > 0 || lf._isHl ? 1 : 0.3}"/>`;
      if (lf.rep) {
        svg += `<image class="wb-phylo-svg-img" data-sticker-leaf="${idx}" x="${(sx - 11).toFixed(1)}" y="${(sy - 11).toFixed(1)}" width="22" height="22" preserveAspectRatio="xMidYMid meet" opacity="${lf.seen > 0 || lf._isHl ? 1 : 0.45}"/>`;
      }
      svg += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" font-size="8.5" font-weight="${lf._isHl || lf.seen > 0 ? 700 : 400}" fill="${col}" opacity="${op}" font-family="system-ui,sans-serif">${labelTxt}</text>`;
      svg += `</g>`;
    });

    svg += `</svg>`;

    const wrap = document.createElement('div');
    wrap.className = 'wb-phylo-svg-wrap';
    wrap.innerHTML = svg;
    container.appendChild(wrap);

    if (typeof buildStickerImgHTML === 'function') {
      wrap.querySelectorAll('image.wb-phylo-svg-img').forEach(svgImg => {
        const lf = leaves[Number(svgImg.dataset.stickerLeaf)];
        if (!lf || !lf.rep) return;
        const tmp = document.createElement('div');
        tmp.innerHTML = buildStickerImgHTML(lf.rep, '', '');
        const probe = tmp.querySelector('img');
        if (!probe) return;
        const applySrc = () => {
          const finalSrc = probe.currentSrc || probe.src;
          if (finalSrc) svgImg.setAttribute('href', finalSrc);
        };
        if (probe.complete && probe.naturalWidth > 0) applySrc();
        else probe.addEventListener('load', applySrc);
        if (probe.getAttribute('src')) svgImg.setAttribute('href', probe.getAttribute('src'));
      });
    }

    wrap.querySelectorAll('.wb-phylo-node-hit').forEach(g => {
      g.onclick = () => {
        if (typeof playDexSfx === 'function') { try { playDexSfx('tick'); } catch (_) {} }
        const lf = leaves[Number(g.dataset.leafIdx)];
        if (!lf) return;
        if (lf.drillKey) {
          renderPhyloWidget(container, { ...opts, path: [...path, lf.drillKey] });
        } else if (lf.species && lf.species.code && typeof window.openStickerSheet === 'function') {
          if (isFullscreen && fsModal) fsModal.classList.remove('open', 'is-landscape');
          window.openStickerSheet(lf.species.code, 'dex');
        }
      };
    });

    const foot = document.createElement('div');
    foot.className = 'wb-phylo-foot';
    foot.textContent = highlightSp
      ? `Percorso in rosso: ${highlightSp.it} (${ORDER_LABELS[getOrderOf(highlightSp)] || getOrderOf(highlightSp)} › ${getFamilyOf(highlightSp)}).`
      : `Tocca uno sticker o un ramo per aprire il sottoalbero (${pool.length} specie).`;
    container.appendChild(foot);
  }

  /* === SINGOLO RAMO CON ANTICHITA' (PER OGNI SCHEDA FULLSCREEN BIRDDEX) === */
  function renderSingleBranchCard(host, sp) {
    const ordKey = getOrderOf(sp);
    const ordLabel = ORDER_LABELS[ordKey] || ordKey;
    const mya = ORDER_MYA[ordKey] || 55;
    const xPos = (m) => 20 + ((86 - m) / 86) * 280;
    const xOrd = xPos(mya);
    const xKpg = xPos(66);

    host.innerHTML = `
      <div class="wb-phylo-head" style="margin-bottom:6px;">
        <span style="font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.7;">Antichità del lignaggio · ~${mya} MYA</span>
        <button type="button" class="wb-phylo-fs-btn" id="wbSheetOpenTreeBtn">⤢ Apri albero</button>
      </div>
      <svg viewBox="0 0 320 64" width="100%" style="display:block;">
        <line x1="20" y1="34" x2="300" y2="34" stroke="currentColor" stroke-opacity="0.2" stroke-width="2"/>
        <line x1="${xKpg.toFixed(1)}" y1="14" x2="${xKpg.toFixed(1)}" y2="46" stroke="#dc2626" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.7"/>
        <text x="${xKpg.toFixed(1)}" y="11" text-anchor="middle" font-size="8" fill="#dc2626" font-family="monospace">66M (K-Pg)</text>
        <path d="M 20 34 L ${xOrd.toFixed(1)} 34 Q ${(xOrd + 12).toFixed(1)} 22 ${(xOrd + 26).toFixed(1)} 22 L 300 22" fill="none" stroke="#dc2626" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${xOrd.toFixed(1)}" cy="34" r="4.5" fill="#dc2626"/>
        <circle cx="300" cy="22" r="4" fill="#16a34a"/>
        <text x="20" y="56" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">86 MYA</text>
        <text x="${xPos(40).toFixed(1)}" y="56" text-anchor="middle" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">40 MYA</text>
        <text x="300" y="56" text-anchor="end" font-size="8.5" fill="currentColor" opacity="0.55" font-family="monospace">Oggi</text>
      </svg>
      <div class="wb-phylo-foot">Ordine <strong>${ordLabel}</strong> (${ordKey}) · Famiglia <strong>${getFamilyOf(sp)}</strong>: separato circa ${mya} milioni di anni fa.</div>
    `;
    const btn = host.querySelector('#wbSheetOpenTreeBtn');
    if (btn) {
      btn.onclick = () => openPhyloFullscreen({
        scope: 'nazionale',
        path: [ordKey],
        highlightSp: sp,
        showScopeSwitcher: false
      });
    }
  }

  /* === POSIZIONA L'ALBERO IN CIMA AL BIRDDEX === */
  function refreshBirdDexTree() {
    const mainEl = document.querySelector('main');
    if (!mainEl) return;
    let host = document.getElementById('wbDexEvoNationalCard');
    if (!host) {
      host = document.createElement('div');
      host.id = 'wbDexEvoNationalCard';
      host.className = 'wb-phylo-box';
      host.style.maxWidth = '720px';
    } else {
      host.className = 'wb-phylo-box';
    }
    if (mainEl.firstChild !== host) {
      mainEl.insertBefore(host, mainEl.firstChild);
    }
    const activeTab = document.querySelector('.wb-nav-tab.is-active');
    const isDex = activeTab && activeTab.dataset.tab === 'birddex';
    host.style.display = isDex ? 'block' : 'none';
    if (isDex) {
      renderPhyloWidget(host, { scope: 'nazionale', path: [], showScopeSwitcher: true });
    }
  }

  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('.wb-nav-tab')) {
      setTimeout(refreshBirdDexTree, 100);
    }
  });

  window.addEventListener('wb:lifelist-updated', () => {
    setTimeout(refreshBirdDexTree, 60);
  });

  /* === AGGANCIO PULITO ALLA SQUADRA === */
  const squadSciEl = document.getElementById('wbSqmSci');
  let lastSquadSci = '';
  function syncSquadPhylo() {
    const squadModal = document.getElementById('wbSquadModal');
    if (!squadModal || !squadModal.classList.contains('open')) { lastSquadSci = ''; return; }
    const sciTxt = (squadSciEl?.textContent || '').trim();
    if (!sciTxt || sciTxt === '---' || sciTxt === lastSquadSci) return;
    lastSquadSci = sciTxt;
    const itTxt = (document.getElementById('wbSqmName')?.textContent || '').trim();
    const host = document.getElementById('wbSqmEvoSvg');
    if (!host) return;
    const sp = getPool().find(s => normSci(s.sci) === normSci(sciTxt)) || { sci: sciTxt, it: itTxt };
    renderPhyloWidget(host, {
      scope: 'nazionale',
      path: [getOrderOf(sp)],
      highlightSp: sp,
      showScopeSwitcher: false
    });
  }
  if (squadSciEl) {
    new MutationObserver(syncSquadPhylo).observe(squadSciEl, { childList: true, characterData: true, subtree: true });
  }
  const squadModalEl = document.getElementById('wbSquadModal');
  if (squadModalEl) {
    new MutationObserver(syncSquadPhylo).observe(squadModalEl, { attributes: true, attributeFilter: ['class'] });
  }

  /* === AGGANCIO DIRETTO ALLE SCHEDE FULLSCREEN DEL BIRDDEX === */
  function injectBranchIntoDexSheet(sp) {
    const dexSheet = document.getElementById('stickerSheetBackdrop');
    if (!dexSheet || !sp) return;
    const scrollBody = document.getElementById('sheetInnerWrap') || document.getElementById('dexFsMainCol') || dexSheet.firstElementChild;
    if (!scrollBody) return;
    let host = document.getElementById('wbDexSheetPhyloHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'wbDexSheetPhyloHost';
      host.className = 'wb-phylo-box';
      scrollBody.appendChild(host);
    }
    const isDexFs = dexSheet.classList.contains('dex-fullscreen');
    host.style.display = isDexFs ? 'block' : 'none';
    if (isDexFs) {
      renderSingleBranchCard(host, sp);
    }
  }

  window.addEventListener('wb:sheet-populated', (e) => {
    const sp = e?.detail?.species;
    if (sp) injectBranchIntoDexSheet(sp);
  });
})();
