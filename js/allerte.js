'use strict';

/* === SEZIONE ALLERTE (SPECIE MANCANTI, RARITA' & PASSO ENTRO ~1 ORA DI AUTO + NOTIFICHE) === */
(function initWatchBirdingAllerte() {
  const section = document.getElementById('wbViewAllerte');
  const statusEl = document.getElementById('wbAlertStatus');
  const refreshBtn = document.getElementById('wbAlertRefreshBtn');
  const markReadBtn = document.getElementById('wbAlertMarkReadBtn');
  const notifyBtn = document.getElementById('wbAlertNotifyBtn');
  const ntfyInput = document.getElementById('wbAlertNtfyInput');
  const ntfyTestBtn = document.getElementById('wbAlertNtfyTestBtn');
  const listEl = document.getElementById('wbAlertList');

  if (!section || !listEl) return;

  const SEEN_KEYS_LS = 'wb_alerts_seen_keys_v1';
  const NOTIFY_PREF_LS = 'wb_alerts_notify_v1';
  const NTFY_TOPIC_LS = 'wb_alerts_ntfy_topic_v1';
  const ALERTS_PREFS_LS = 'wb_alerts_prefs_v1';

  let radiusKm = 50; // 25 | 50 | 80
  let daysBack = 7;  // 1 | 3 | 7
  let filterMode = 'missing'; // 'missing' | 'rare' | 'migratory' | 'target' | 'all'
  let userPos = { lat: 45.673, lon: 9.082 };
  let alertsData = [];
  let seenAlertKeys = new Set();
  let unreadCount = 0;
  let hasScanned = false;
  let isScanning = false;

  try {
    const rawSeen = localStorage.getItem(SEEN_KEYS_LS);
    if (rawSeen) {
      const arr = JSON.parse(rawSeen);
      if (Array.isArray(arr)) seenAlertKeys = new Set(arr);
    }
    const rawPrefs = localStorage.getItem(ALERTS_PREFS_LS);
    if (rawPrefs) {
      const p = JSON.parse(rawPrefs);
      if (p && [25, 50, 80].includes(Number(p.radiusKm))) radiusKm = Number(p.radiusKm);
      if (p && [1, 3, 7].includes(Number(p.daysBack))) daysBack = Number(p.daysBack);
      if (p && ['missing', 'rare', 'migratory', 'target', 'all'].includes(p.filterMode)) filterMode = p.filterMode;
    }
    const savedCoords = JSON.parse(localStorage.getItem('wb_last_coords_v1') || 'null');
    if (savedCoords && Number.isFinite(savedCoords.lat) && Number.isFinite(savedCoords.lon)) {
      userPos = { lat: savedCoords.lat, lon: savedCoords.lon };
    }
    if (ntfyInput) ntfyInput.value = localStorage.getItem(NTFY_TOPIC_LS) || '';
  } catch (_) {}

  function saveAlertPrefs() {
    try {
      localStorage.setItem(ALERTS_PREFS_LS, JSON.stringify({ radiusKm, daysBack, filterMode }));
    } catch (_) {}
  }

  function esc(s) {
    return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s ?? '');
  }

  function saveSeenKeys() {
    try {
      const arr = Array.from(seenAlertKeys).slice(-400);
      localStorage.setItem(SEEN_KEYS_LS, JSON.stringify(arr));
    } catch (_) {}
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    if (typeof wbHaversineKm === 'function') return wbHaversineKm(lat1, lon1, lat2, lon2);
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function estimateDriveMin(distKm) {
    // Fattore stradale medio ~1.25x a ~52 km/h medi
    return Math.max(4, Math.round(((distKm * 1.25) / 52) * 60));
  }

  function updateNavTabBadge(count) {
    const tabBtn = document.querySelector('.wb-nav-tab[data-tab="allerte"]');
    if (!tabBtn) return;
    let badge = tabBtn.querySelector('.wb-nav-badge');
    if (count > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'wb-nav-badge';
        tabBtn.appendChild(badge);
      }
      badge.textContent = count > 99 ? '99+' : String(count);
    } else if (badge) {
      badge.remove();
    }
  }

  function syncNotifyButtonUI() {
    if (!notifyBtn) return;
    const prefOn = localStorage.getItem(NOTIFY_PREF_LS) === '1';
    const perm = typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
    if (perm === 'unsupported') {
      notifyBtn.textContent = 'Notifiche N/D';
      notifyBtn.classList.remove('active');
      return;
    }
    const active = prefOn && perm === 'granted';
    notifyBtn.classList.toggle('active', active);
    notifyBtn.textContent = active ? 'Notifiche ON' : (perm === 'denied' ? 'Notifiche bloccate' : 'Attiva Notifiche');
  }

  async function sendBrowserNotification(title, body) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, { body, tag: 'wb-alerts-new', renotify: true });
          return;
        }
      }
      new Notification(title, { body, tag: 'wb-alerts-new' });
    } catch (_) {}
  }

  async function sendNtfyNotification(topic, title, body) {
    const clean = String(topic || '').trim().replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
    if (!clean) return false;
    try {
      const res = await fetch(`https://ntfy.sh/${encodeURIComponent(clean)}`, {
        method: 'POST',
        headers: {
          Title: title,
          Tags: 'bird,rotating_light'
        },
        body
      });
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  function classifyAlert(sp, isNotable) {
    const fen = String(sp?.fenologia || '').trim();
    const rar = String(sp?.rarity || '').trim();
    const isRare = Boolean(isNotable) || /leggendari|tier\s*[234]|accidentale|extra-regionale|raro|rarità/i.test(`${rar} ${fen}`);
    const isPureSB = /^sb$/i.test(fen);
    const isMigratory = !isPureSB && /\b(m|w|b)\b|estiv|migr|svern|accidentale/i.test(fen);
    return { isRare, isMigratory };
  }

  function resolveAlertSpecies(sci, codeHint, commonName) {
    if (codeHint && typeof getSpeciesByCode === 'function') {
      const byCode = getSpeciesByCode(codeHint);
      if (byCode) return byCode;
    }
    if (sci && typeof findSpeciesBySci === 'function') {
      const bySci = findSpeciesBySci(sci);
      if (bySci) return bySci;
    }
    return {
      code: codeHint || '',
      it: commonName || sci,
      sci,
      fenologia: '',
      rarity: ''
    };
  }

  async function fetchAlertsData() {
    const ebDist = Math.min(50, radiusKm);
    const ebirdKey = (localStorage.getItem(WB_STORAGE_KEYS.EBIRD_KEY) || '').trim();
    const seenLife = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
    const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();

    const d1Date = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10);
    const mergedBySci = new Map();

    const addObservation = (raw) => {
      const sci = String(raw.sci || '').trim();
      if (!sci) return;
      const k = typeof normSci === 'function' ? normSci(sci) : sci.toLowerCase();
      const distKm = Number.isFinite(raw.lat) && Number.isFinite(raw.lon)
        ? haversineKm(userPos.lat, userPos.lon, raw.lat, raw.lon)
        : 999;
      if (distKm > radiusKm) return;
      const driveMin = estimateDriveMin(distKm);

      const sp = resolveAlertSpecies(sci, raw.code, raw.commonName);
      const isMissing = !seenLife.has(k);
      const isTarget = targetSet.has(k);
      const { isRare, isMigratory } = classifyAlert(sp, raw.isNotable);
      const alertKey = `${k}|${String(raw.date || '').slice(0, 10)}`;

      const existing = mergedBySci.get(k);
      if (!existing) {
        mergedBySci.set(k, {
          sciKey: k,
          alertKey,
          sp,
          lat: raw.lat,
          lon: raw.lon,
          locName: raw.locName || 'Località in zona',
          date: raw.date || '',
          distKm,
          driveMin,
          obsCount: 1,
          isMissing,
          isTarget,
          isRare,
          isMigratory,
          isNotable: Boolean(raw.isNotable),
          sources: new Set([raw.source])
        });
      } else {
        existing.obsCount++;
        existing.sources.add(raw.source);
        if (raw.isNotable) {
          existing.isNotable = true;
          existing.isRare = true;
        }
        if (distKm < existing.distKm) {
          existing.distKm = distKm;
          existing.driveMin = driveMin;
          existing.lat = raw.lat;
          existing.lon = raw.lon;
          existing.locName = raw.locName || existing.locName;
        }
        if (raw.date && raw.date > existing.date) {
          existing.date = raw.date;
          existing.alertKey = `${k}|${String(raw.date).slice(0, 10)}`;
        }
      }
    };

    const tasks = [];

    if (ebirdKey && navigator.onLine) {
      const hdrs = { 'X-eBirdApiToken': ebirdKey };
      tasks.push(
        fetch(`https://api.ebird.org/v2/data/obs/geo/recent/notable?lat=${userPos.lat}&lng=${userPos.lon}&dist=${ebDist}&back=${daysBack}&detail=full`, { headers: hdrs })
          .then(r => (r.ok ? r.json() : []))
          .then(arr => {
            if (!Array.isArray(arr)) return;
            arr.forEach(o => addObservation({
              sci: o.sciName,
              code: o.speciesCode,
              commonName: o.comName,
              lat: Number(o.lat),
              lon: Number(o.lng),
              locName: o.locName,
              date: o.obsDt,
              isNotable: true,
              source: 'eBird Rarità'
            }));
          })
          .catch(() => {})
      );
      tasks.push(
        fetch(`https://api.ebird.org/v2/data/obs/geo/recent?lat=${userPos.lat}&lng=${userPos.lon}&dist=${ebDist}&back=${daysBack}&maxResults=180`, { headers: hdrs })
          .then(r => (r.ok ? r.json() : []))
          .then(arr => {
            if (!Array.isArray(arr)) return;
            arr.forEach(o => addObservation({
              sci: o.sciName,
              code: o.speciesCode,
              commonName: o.comName,
              lat: Number(o.lat),
              lon: Number(o.lng),
              locName: o.locName,
              date: o.obsDt,
              isNotable: false,
              source: 'eBird'
            }));
          })
          .catch(() => {})
      );
    }

    // iNaturalist funziona sempre anche senza chiave eBird
    tasks.push(
      fetch(`https://api.inaturalist.org/v1/observations?lat=${userPos.lat.toFixed(4)}&lng=${userPos.lon.toFixed(4)}&radius=${radiusKm}&d1=${d1Date}&iconic_taxa=Aves&per_page=80&order_by=observed_at&order=desc`)
        .then(r => (r.ok ? r.json() : null))
        .then(json => {
          const rows = Array.isArray(json?.results) ? json.results : [];
          rows.forEach(obs => {
            const coords = obs?.geojson?.coordinates;
            const lon = Array.isArray(coords) ? Number(coords[0]) : NaN;
            const lat = Array.isArray(coords) ? Number(coords[1]) : NaN;
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
            addObservation({
              sci: obs?.taxon?.name || '',
              code: '',
              commonName: obs?.taxon?.preferred_common_name || obs?.species_guess || '',
              lat,
              lon,
              locName: obs.place_guess || 'Avvistamento iNaturalist',
              date: obs.observed_on || obs.created_at || '',
              isNotable: false,
              source: 'iNat'
            });
          });
        })
        .catch(() => {})
    );

    await Promise.all(tasks);

    const list = Array.from(mergedBySci.values()).map(item => {
      // Priorita: Target > Lifer entro 50km (rari prima) > altre
      const score =
        (item.isTarget ? 220 : 0) +
        (item.isMissing && item.distKm <= 50 ? 150 : (item.isMissing ? 95 : 0)) +
        (item.isRare ? 85 : 0) +
        (item.isMigratory ? 25 : 0) +
        Math.max(0, 40 - item.distKm * 0.5);
      return { ...item, score };
    });

    list.sort((a, b) => b.score - a.score || a.distKm - b.distKm);
    return list;
  }

  function matchesActiveFilter(item) {
    if (filterMode === 'missing') return item.isMissing;
    if (filterMode === 'rare') return item.isRare;
    if (filterMode === 'migratory') return item.isMissing && (item.isMigratory || item.isRare);
    if (filterMode === 'target') return item.isTarget;
    return true;
  }

  function renderAlertCardHtml(item, isTopLifer) {
    const sp = item.sp;
    const isUnread = (item.isMissing || item.isTarget) && !seenAlertKeys.has(item.alertKey);
    const guideRef = typeof getGuideRef === 'function' ? getGuideRef(sp) : null;
    const imgHtml = typeof buildStickerImgHTML === 'function'
      ? buildStickerImgHTML(sp, '', '')
      : `<span>${esc(String(sp.it || '').slice(0, 2))}</span>`;
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${Number(item.lat).toFixed(6)},${Number(item.lon).toFixed(6)}`;
    const srcStr = Array.from(item.sources).join(' + ');
    const dateStr = String(item.date || '').replace('T', ' ').slice(0, 16);

    return `
      <div class="wb-alert-card ${isUnread ? 'is-unread' : ''} ${isTopLifer ? 'is-top-lifer' : ''}">
        <div class="wb-alert-thumb" data-alert-open="${esc(sp.code || '')}" title="Apri scheda BirdDex">
          ${imgHtml}
        </div>
        <div class="wb-alert-body">
          <div class="wb-alert-title-row">
            <span class="wb-alert-name">${esc(sp.it)}</span>
            <div class="wb-alert-badges">
              ${item.isTarget ? '<span class="wb-alert-badge is-target">★ TARGET</span>' : ''}
              ${item.isRare ? '<span class="wb-alert-badge is-rare">RARITÀ</span>' : ''}
              ${item.isMissing ? `<span class="wb-alert-badge is-missing">${item.distKm <= 50 ? '◈ LIFER ≤50km' : '★ MANCANTE'}</span>` : ''}
              ${item.isMigratory ? `<span class="wb-alert-badge">${esc(sp.fenologia || 'Passo/Stag.')}</span>` : ''}
              ${guideRef && guideRef.hasRef ? `<span class="wb-alert-badge">${esc(guideRef.label)}</span>` : ''}
            </div>
          </div>
          <div class="wb-alert-meta">
            ⌖ ${esc(item.locName)} · ~${Math.round(item.distKm)} km (~${item.driveMin} min auto)<br>
            ◷ ${esc(dateStr)} · ${esc(srcStr)}${item.obsCount > 1 ? ` · ${item.obsCount} seg.` : ''}
          </div>
        </div>
        <div class="wb-alert-card-btns">
          ${sp.code ? `<button type="button" class="wb-alert-btn primary" data-alert-open="${esc(sp.code)}">Scheda</button>` : ''}
          ${sp.code ? `<button type="button" class="wb-alert-btn" data-alert-report="${esc(sp.code)}">▤ Report</button>` : ''}
          <a class="wb-alert-btn" href="${mapsUrl}" target="_blank" rel="noopener noreferrer">⌖ Strada ↗</a>
        </div>
      </div>
    `;
  }

  function renderAlertsList() {
    document.querySelectorAll('[data-alert-filter]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-alert-filter') === filterMode);
    });
    document.querySelectorAll('[data-alert-radius]').forEach(btn => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-alert-radius')) === radiusKm);
    });
    document.querySelectorAll('[data-alert-days]').forEach(btn => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-alert-days')) === daysBack);
    });
    syncNotifyButtonUI();

    const filtered = alertsData.filter(matchesActiveFilter);
    const topLifers50 = filtered.filter(x => x.isMissing && x.distKm <= 50);
    const otherItems = filtered.filter(x => !(x.isMissing && x.distKm <= 50));

    const missing50Total = alertsData.filter(x => x.isMissing && x.distKm <= 50).length;
    unreadCount = alertsData.filter(x => matchesActiveFilter(x) && (x.isMissing || x.isTarget) && !seenAlertKeys.has(x.alertKey)).length;
    updateNavTabBadge(unreadCount > 0 ? unreadCount : missing50Total);

    if (statusEl) {
      statusEl.textContent = `Ultimi ${daysBack} gg · Entro ${radiusKm} km · ${missing50Total} lifer entro 50 km (${unreadCount} nuove)`;
    }

    if (!filtered.length) {
      listEl.innerHTML = `
        <div style="font-size:12px;opacity:.7;text-align:center;padding:22px 10px;">
          Nessuna allerta trovata per questo filtro negli ultimi ${daysBack} giorni entro ${radiusKm} km.
        </div>
      `;
      return;
    }

    const parts = [];
    if (topLifers50.length) {
      const rareCount = topLifers50.filter(x => x.isRare).length;
      parts.push(`
        <div class="wb-alert-top-box">
          <div class="wb-alert-top-head">
            <span>◈ Nuove specie per te (Lifer) entro 50 km</span>
            <span>${topLifers50.length}${rareCount ? ` · ${rareCount} rari` : ''}</span>
          </div>
          <div class="wb-alert-list">
            ${topLifers50.slice(0, 25).map(x => renderAlertCardHtml(x, true)).join('')}
          </div>
        </div>
      `);
    }
    if (otherItems.length) {
      if (topLifers50.length) {
        parts.push(`<div class="wb-alert-other-head">Altre segnalazioni in zona (${otherItems.length})</div>`);
      }
      parts.push(otherItems.slice(0, 35).map(x => renderAlertCardHtml(x, false)).join(''));
    }

    listEl.innerHTML = parts.join('');

    listEl.querySelectorAll('[data-alert-open]').forEach(el => {
      el.onclick = () => {
        const c = el.getAttribute('data-alert-open');
        if (c && typeof window.openStickerSheet === 'function') {
          window.openStickerSheet(c, 'dex');
        }
      };
    });
    listEl.querySelectorAll('[data-alert-report]').forEach(el => {
      el.onclick = () => {
        const c = el.getAttribute('data-alert-report');
        if (c && window.wbTargets && typeof window.wbTargets.openReport === 'function') {
          window.wbTargets.openReport(c);
        }
      };
    });
  }

  async function scanAlerts(options = {}) {
    const { notify = true, promptGeo = true } = options;
    if (isScanning) return;
    isScanning = true;
    if (statusEl) statusEl.textContent = `Controllo segnalazioni ultimi ${daysBack} gg entro ${radiusKm} km...`;

    if ('geolocation' in navigator) {
      let allowGeo = promptGeo;
      if (!promptGeo && navigator.permissions?.query) {
        try {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          allowGeo = perm.state === 'granted';
        } catch (_) {
          allowGeo = false;
        }
      }
      if (allowGeo) {
        await new Promise(resolve => {
          navigator.geolocation.getCurrentPosition(
            p => {
              userPos = { lat: p.coords.latitude, lon: p.coords.longitude };
              try { localStorage.setItem('wb_last_coords_v1', JSON.stringify(userPos)); } catch (_) {}
              resolve();
            },
            () => resolve(),
            { enableHighAccuracy: false, timeout: 4500, maximumAge: 300000 }
          );
        });
      }
    }

    try {
      alertsData = await fetchAlertsData();
      hasScanned = true;

      const freshMatched = alertsData.filter(x => matchesActiveFilter(x) && (x.isMissing || x.isTarget || x.isRare) && !seenAlertKeys.has(x.alertKey));
      renderAlertsList();

      if (notify && freshMatched.length > 0 && localStorage.getItem(NOTIFY_PREF_LS) === '1') {
        const topNames = freshMatched.slice(0, 3).map(x => `${x.isRare ? '◆ ' : ''}${x.sp.it} (${Math.round(x.distKm)} km)`).join(', ');
        await sendBrowserNotification(
          `WatchBirding: ${freshMatched.length} nuove specie entro ${radiusKm} km`,
          topNames
        );
      }
    } finally {
      isScanning = false;
    }
  }

  function markAllAlertsRead() {
    alertsData.forEach(item => seenAlertKeys.add(item.alertKey));
    saveSeenKeys();
    renderAlertsList();
  }

  document.querySelectorAll('[data-alert-filter]').forEach(btn => {
    btn.onclick = () => {
      filterMode = btn.getAttribute('data-alert-filter') || 'missing';
      saveAlertPrefs();
      renderAlertsList();
    };
  });
  document.querySelectorAll('[data-alert-radius]').forEach(btn => {
    btn.onclick = () => {
      radiusKm = Number(btn.getAttribute('data-alert-radius')) || 50;
      saveAlertPrefs();
      scanAlerts({ notify: false, promptGeo: true });
    };
  });
  document.querySelectorAll('[data-alert-days]').forEach(btn => {
    btn.onclick = () => {
      daysBack = Number(btn.getAttribute('data-alert-days')) || 7;
      saveAlertPrefs();
      scanAlerts({ notify: false, promptGeo: true });
    };
  });

  if (refreshBtn) refreshBtn.onclick = () => scanAlerts({ notify: true, promptGeo: true });
  if (markReadBtn) markReadBtn.onclick = markAllAlertsRead;

  if (notifyBtn) {
    notifyBtn.onclick = async () => {
      if (typeof Notification === 'undefined') {
        if (typeof showToast === 'function') showToast('Notifiche browser non supportate qui');
        return;
      }
      if (localStorage.getItem(NOTIFY_PREF_LS) === '1' && Notification.permission === 'granted') {
        localStorage.removeItem(NOTIFY_PREF_LS);
        syncNotifyButtonUI();
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        localStorage.setItem(NOTIFY_PREF_LS, '1');
        syncNotifyButtonUI();
        await sendBrowserNotification('WatchBirding Allerte attive', 'Riceverai un avviso appena rileviamo specie mancanti entro 1 ora.');
      } else {
        syncNotifyButtonUI();
      }
    };
  }

  if (ntfyTestBtn && ntfyInput) {
    ntfyTestBtn.onclick = async () => {
      const topic = ntfyInput.value.trim();
      try {
        if (topic) localStorage.setItem(NTFY_TOPIC_LS, topic);
        else localStorage.removeItem(NTFY_TOPIC_LS);
      } catch (_) {}
      if (!topic) {
        if (typeof showToast === 'function') showToast('Inserisci prima un topic ntfy.sh');
        return;
      }
      const sample = alertsData.find(x => x.isMissing);
      const msg = sample
        ? `Test OK! Ultima allerta: ${sample.sp.it} a ${Math.round(sample.distKm)} km (${sample.locName})`
        : 'Test notifica push iPhone da WatchBirding Allerte!';
      const ok = await sendNtfyNotification(topic, 'WatchBirding Allerte', msg);
      if (typeof showToast === 'function') {
        showToast(ok ? 'Notifica inviata su ntfy.sh!' : 'Errore invio su ntfy.sh');
      }
    };
  }

  const obs = new MutationObserver(() => {
    if (section.classList.contains('active') && !hasScanned) {
      scanAlerts({ notify: false });
    } else if (section.classList.contains('active')) {
      renderAlertsList();
    }
  });
  obs.observe(section, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('wb:lifelist-updated', () => {
    if (!alertsData.length) return;
    const seenLife = typeof getSeenSet === 'function' ? getSeenSet() : new Set();
    alertsData.forEach(item => { item.isMissing = !seenLife.has(item.sciKey); });
    renderAlertsList();
  });

  window.addEventListener('wb:targets-updated', () => {
    if (!alertsData.length) return;
    const targetSet = typeof getTargetSet === 'function' ? getTargetSet() : new Set();
    alertsData.forEach(item => { item.isTarget = targetSet.has(item.sciKey); });
    renderAlertsList();
  });

  window.addEventListener('wb:guida-updated', () => {
    if (alertsData.length) renderAlertsList();
  });

  // Controllo silenzioso in background all'avvio senza forzare popup GPS
  setTimeout(() => {
    if (!hasScanned) scanAlerts({ notify: true, promptGeo: false });
  }, 1800);
})();
