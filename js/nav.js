'use strict';

/* === NAVIGAZIONE UNIFICATA + HEADER PULITO + MENU AUDIO === */
(function initWatchBirdingNav() {
  const SVG_VOLUME = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
  const SVG_EYE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:-2px;margin-right:5px;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;

  function replaceEyeEmojis() {
    document.querySelectorAll('button, span').forEach(el => {
      if (el.children.length === 0 && /👁️?/.test(el.textContent)) {
        el.innerHTML = el.textContent.replace(/👁️?\s*/g, SVG_EYE);
      }
    });
  }
  replaceEyeEmojis();

  const mainEl = document.querySelector('main');
  const EXTRA_VIEW_IDS = {
    birdex: 'wbViewBirdex',
    radar: 'wbViewRadar',
    migrazioni: 'wbViewMigrazioni',
    allerte: 'wbViewAllerte',
    uscita: 'wbViewUscita',
    radio: 'wbViewRadio',
    mappa: 'wbViewMappa',
    squadra: 'wbViewSquadra',
    medaglie: 'wbViewMedaglie',
    schede: 'wbViewSchede'
  };

  function getExtraViews() {
    const views = {};
    Object.entries(EXTRA_VIEW_IDS).forEach(([k, id]) => {
      const el = document.getElementById(id);
      if (el) {
        if (mainEl && mainEl.parentNode && el.parentNode !== mainEl.parentNode) {
          mainEl.parentNode.insertBefore(el, mainEl.nextSibling);
        }
        views[k] = el;
      }
    });
    return views;
  }

  const header = document.querySelector('header');
  if (!header) return;

  const allBtns = Array.from(header.querySelectorAll('button'));
  const origLiveBtn = allBtns.find(b => /^live$/i.test(b.textContent.trim()));
  const origDexBtn = allBtns.find(b => /^birddex$/i.test(b.textContent.trim()));
  const sfxBtn = allBtns.find(b => /^sfx$/i.test(b.textContent.trim()));
  const voceBtn = allBtns.find(b => /^voce$/i.test(b.textContent.trim()));
  const versiBtn = sfxBtn ? sfxBtn.previousElementSibling : null;
  const ebirdBtn = allBtns.find(b => /ebird/i.test(b.textContent.trim()));
  const themeBtn = allBtns[allBtns.length - 1];

  function playMenuTick() {
    if (typeof playDexSfx === 'function') {
      try { playDexSfx('tick'); } catch (_) {}
    }
  }

  if (origLiveBtn && origLiveBtn.parentElement) {
    origLiveBtn.parentElement.style.display = 'none';
  }

  const topRow = document.createElement('div');
  topRow.className = 'wb-header-top';

  const brandWrap = document.createElement('div');
  brandWrap.className = 'wb-brand-fix';
  brandWrap.textContent = 'WatchBirding';

  const utilsWrap = document.createElement('div');
  utilsWrap.className = 'wb-header-utils';

  if (sfxBtn && voceBtn) {
    const audioWrap = document.createElement('div');
    audioWrap.className = 'wb-audio-menu-wrap';

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'wb-audio-trigger';
    trigger.title = 'Opzioni Audio';
    trigger.innerHTML = SVG_VOLUME;

    const popover = document.createElement('div');
    popover.className = 'wb-audio-popover';

    const addAudioRow = (labelText, existingBtn) => {
      if (!existingBtn) return;
      const row = document.createElement('div');
      row.className = 'wb-audio-row';
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      row.appendChild(lbl);
      row.appendChild(existingBtn);
      popover.appendChild(row);
    };
    addAudioRow('Versi', versiBtn);
    addAudioRow('Suoni (SFX)', sfxBtn);
    addAudioRow('Voce Dex', voceBtn);

    audioWrap.appendChild(trigger);
    audioWrap.appendChild(popover);
    utilsWrap.appendChild(audioWrap);

    trigger.onclick = (e) => {
      e.stopPropagation();
      playMenuTick();
      popover.classList.toggle('open');
    };
    document.addEventListener('click', (e) => {
      if (!audioWrap.contains(e.target)) popover.classList.remove('open');
    });
  }

  if (ebirdBtn) utilsWrap.appendChild(ebirdBtn);
  if (themeBtn && themeBtn !== ebirdBtn && themeBtn !== voceBtn) utilsWrap.appendChild(themeBtn);

  topRow.appendChild(brandWrap);
  topRow.appendChild(utilsWrap);

  Array.from(header.children).forEach(ch => { ch.style.display = 'none'; });

  const navBar = document.createElement('nav');
  navBar.className = 'wb-nav-scroll';
  const tabs = [
    { id: 'sonar',      label: 'Sonar' },
    { id: 'birddex',    label: 'BirdDex' },
    { id: 'birdex',     label: 'Assistente' },
    { id: 'radar',      label: 'Radar' },
    { id: 'migrazioni', label: 'Migrazioni' },
    { id: 'allerte',    label: 'Allerte' },
    { id: 'uscita',     label: 'Uscita' },
    { id: 'scanner',    label: 'Scanner' },
    { id: 'radio',      label: 'Radio' },
    { id: 'mappa',      label: 'Mappa' },
    { id: 'squadra',    label: 'Squadra' },
    { id: 'medaglie',   label: 'Medaglie' },
    { id: 'schede',     label: 'Schede' }
  ];

  function updateHeaderHeightVar() {
    const h = Math.round(header.getBoundingClientRect().height);
    if (h > 40) document.documentElement.style.setProperty('--wb-header-h', h + 'px');
  }

  function closeScannerIfOpen() {
    const modal = document.getElementById('wbScanModal');
    const closeBtn = document.getElementById('wbScanCloseBtn');
    if (modal && modal.classList.contains('open') && closeBtn) closeBtn.click();
  }

  let lastNonScannerTab = 'sonar';

  function syncTab(tabId) {
    if (tabId && tabId !== 'scanner') lastNonScannerTab = tabId;
    navBar.querySelectorAll('.wb-nav-tab').forEach(btn => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('is-active', active);
      if (active) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  }

  function setActiveTab(tabId) {
    playMenuTick();
    updateHeaderHeightVar();

    const extraViews = getExtraViews();
    syncTab(tabId);

    if (tabId === 'scanner') {
      Object.values(extraViews).forEach(v => v.classList.remove('active'));
      const fab = document.getElementById('wbScanFab');
      if (fab) fab.click();
      return;
    }

    closeScannerIfOpen();
    Object.values(extraViews).forEach(v => v.classList.remove('active'));

    if (tabId === 'sonar') {
      if (mainEl) mainEl.style.display = '';
      if (origLiveBtn) origLiveBtn.click();
    } else if (tabId === 'birddex') {
      if (mainEl) mainEl.style.display = '';
      if (origDexBtn) origDexBtn.click();
    } else if (extraViews[tabId]) {
      if (mainEl) mainEl.style.display = 'none';
      extraViews[tabId].classList.add('active');
    }
  }

  tabs.forEach((t, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wb-nav-tab' + (idx === 0 ? ' is-active' : '');
    btn.dataset.tab = t.id;
    btn.textContent = t.label;
    btn.onclick = () => setActiveTab(t.id);
    navBar.appendChild(btn);
  });

  header.appendChild(topRow);
  header.appendChild(navBar);
  updateHeaderHeightVar();
  window.addEventListener('resize', updateHeaderHeightVar);

  window.wbNav = {
    setActiveTab,
    syncTab,
    closeScannerToLastTab: () => setActiveTab(lastNonScannerTab)
  };
})();
