'use strict';

/**
 * ============================================================================
 * GUIDA RICCA 4ª ED. — INDICE PERSONALE (NOME SCIENTIFICO -> PAGINA / TAVOLA)
 * ============================================================================
 * Tabella personale per "Guida agli uccelli d'Europa, Nord Africa e Vicino
 * Oriente" (4ª ed., Ricca Editore).
 *
 * Puoi popolare RICCA4_BASE_INDEX qui sotto oppure importare/modificare i
 * numeri di pagina direttamente dall'app (salvati in localStorage).
 *
 * Formato accettato in RICCA4_BASE_INDEX:
 *   'erithacus rubecula': { page: 276, plate: '' },
 *   // oppure solo numero di pagina: 'erithacus rubecula': 276
 */
const RICCA4_BASE_INDEX = {
  // Esempio: 'erithacus rubecula': { page: '276', plate: '' }
};

(function initWatchBirdingGuida() {
  const LS_KEY = 'wb_ricca4_index_v1';

  function normKey(sci) {
    if (typeof normSci === 'function') return normSci(sci);
    return String(sci || '')
      .toLowerCase()
      .replace(/\(.*?\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeEntry(val) {
    if (val == null) return null;
    if (typeof val === 'number' || typeof val === 'string') {
      const p = String(val).trim();
      return p ? { page: p, plate: '' } : null;
    }
    if (typeof val === 'object') {
      const page = String(val.page ?? val.pag ?? val.p ?? '').trim();
      const plate = String(val.plate ?? val.tav ?? val.tavola ?? '').trim();
      if (!page && !plate) return null;
      return { page, plate };
    }
    return null;
  }

  function loadOverrides() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveOverrides(map) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function buildNormalizedBase() {
    const out = {};
    for (const [k, v] of Object.entries(RICCA4_BASE_INDEX)) {
      const nk = normKey(k);
      const entry = normalizeEntry(v);
      if (nk && entry) out[nk] = entry;
    }
    return out;
  }

  const baseMap = buildNormalizedBase();

  function getSciCandidates(spOrSci) {
    const rawSci = typeof spOrSci === 'string' ? spOrSci : (spOrSci?.sci || '');
    if (!rawSci) return [];
    const list = typeof getAllSciVariants === 'function'
      ? getAllSciVariants(rawSci)
      : [rawSci];
    const seen = new Set();
    const out = [];
    for (const s of list) {
      const nk = normKey(s);
      if (nk && !seen.has(nk)) {
        seen.add(nk);
        out.push(nk);
      }
    }
    return out;
  }

  function formatGuideEntry(entry) {
    if (!entry || (!entry.page && !entry.plate)) {
      return {
        page: '',
        plate: '',
        hasRef: false,
        label: 'Ricca 4ª ed. · pag. —',
        shortLabel: ''
      };
    }
    const parts = ['Ricca 4ª ed.'];
    if (entry.page) parts.push(`pag. ${entry.page}`);
    if (entry.plate) parts.push(`tav. ${entry.plate}`);
    const shortLabel = entry.page
      ? `Ricca p. ${entry.page}`
      : `Ricca tav. ${entry.plate}`;
    return {
      page: entry.page || '',
      plate: entry.plate || '',
      hasRef: true,
      label: parts.join(' · '),
      shortLabel
    };
  }

  function getGuideRef(spOrSci) {
    const candidates = getSciCandidates(spOrSci);
    if (!candidates.length) return formatGuideEntry(null);
    const overrides = loadOverrides();
    for (const k of candidates) {
      if (Object.prototype.hasOwnProperty.call(overrides, k)) {
        const entry = normalizeEntry(overrides[k]);
        if (entry) return formatGuideEntry(entry);
      }
    }
    for (const k of candidates) {
      if (baseMap[k]) return formatGuideEntry(baseMap[k]);
    }
    return formatGuideEntry(null);
  }

  function emitUpdate(sciKey) {
    syncModalStats();
    try {
      window.dispatchEvent(new CustomEvent('wb:guida-updated', { detail: { sciKey } }));
    } catch (_) {}
  }

  function setGuideRef(spOrSci, page, plate = '') {
    const candidates = getSciCandidates(spOrSci);
    const key = candidates[0];
    if (!key) return false;
    const overrides = loadOverrides();
    const cleanPage = String(page ?? '').trim();
    const cleanPlate = String(plate ?? '').trim();
    if (!cleanPage && !cleanPlate) {
      delete overrides[key];
    } else {
      overrides[key] = { page: cleanPage, plate: cleanPlate };
    }
    saveOverrides(overrides);
    emitUpdate(key);
    return true;
  }

  function getMappedCount() {
    const overrides = loadOverrides();
    const keys = new Set(Object.keys(baseMap));
    for (const [k, v] of Object.entries(overrides)) {
      if (normalizeEntry(v)) keys.add(k);
    }
    return keys.size;
  }

  function importGuideText(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return 0;
    const overrides = loadOverrides();
    let count = 0;

    if (text.startsWith('{') || text.startsWith('[')) {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        for (const row of parsed) {
          const nk = normKey(row?.sci || row?.scientific || row?.nome_scientifico || '');
          const entry = normalizeEntry(row);
          if (nk && entry) {
            overrides[nk] = entry;
            count++;
          }
        }
      } else if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const nk = normKey(k);
          const entry = normalizeEntry(v);
          if (nk && entry) {
            overrides[nk] = entry;
            count++;
          }
        }
      }
    } else {
      const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        const sep = line.includes('\t') ? '\t' : (line.includes(';') ? ';' : ',');
        const cols = line.split(sep).map(c => c.replace(/^["']|["']$/g, '').trim());
        if (cols.length < 2) continue;
        if (/^(sci|scientific|nome|species)/i.test(cols[0]) && /^(pag|page|tav)/i.test(cols[1])) continue;
        const nk = normKey(cols[0]);
        const entry = normalizeEntry({ page: cols[1], plate: cols[2] || '' });
        if (nk && entry) {
          overrides[nk] = entry;
          count++;
        }
      }
    }

    if (count > 0) {
      saveOverrides(overrides);
      emitUpdate('*');
    }
    return count;
  }

  function exportGuideJson() {
    const merged = { ...baseMap };
    const overrides = loadOverrides();
    for (const [k, v] of Object.entries(overrides)) {
      const entry = normalizeEntry(v);
      if (entry) merged[k] = entry;
    }
    return JSON.stringify(merged, null, 2);
  }

  function clearOverrides() {
    try { localStorage.removeItem(LS_KEY); } catch (_) {}
    emitUpdate('*');
  }

  function syncModalStats() {
    const statEl = document.getElementById('wbGuidaCountText');
    if (!statEl) return;
    const n = getMappedCount();
    statEl.textContent = n === 1
      ? '1 specie mappata nella tua tabella personale'
      : `${n} specie mappate nella tua tabella personale`;
  }

  function bindModalControls() {
    const fileInput = document.getElementById('wbGuidaImportInput');
    const exportBtn = document.getElementById('wbGuidaExportBtn');
    const clearBtn = document.getElementById('wbGuidaClearBtn');

    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const added = importGuideText(String(reader.result || ''));
            if (typeof showToast === 'function') {
              showToast(added > 0 ? `Importate ${added} pagine Ricca 4ª ed.` : 'Nessuna riga valida trovata');
            }
          } catch (_) {
            if (typeof showToast === 'function') showToast('Errore lettura file tabella guida');
          }
          fileInput.value = '';
        };
        reader.readAsText(file, 'utf-8');
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const json = exportGuideJson();
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ricca-4ed-pagine.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        clearOverrides();
        if (typeof showToast === 'function') showToast('Tabella personale Ricca 4ª ed. svuotata');
      });
    }

    syncModalStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindModalControls);
  } else {
    bindModalControls();
  }

  window.getGuideRef = getGuideRef;
  window.setGuideRef = setGuideRef;
  window.wbGuida = {
    getRef: getGuideRef,
    setRef: setGuideRef,
    importText: importGuideText,
    exportJson: exportGuideJson,
    clear: clearOverrides,
    getMappedCount
  };
})();
