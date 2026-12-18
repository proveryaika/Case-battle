(function () {
  window.detailQty = window.detailQty || 1;
  let spinLock = false;
  let lastWinIds = [];
  let audioCtx = null;

  const ICONS = {
    box: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    bolt: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    retry: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
    coin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5a2.5 2.5 0 0 0-5 0c0 2.5 5 2.5 5 5a2.5 2.5 0 0 1-5 0"/></svg>',
    back: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>'
  };

  function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTick() {
    try {
      const ctx = getCtx(), t = ctx.currentTime;
      const o1 = ctx.createOscillator(), g1 = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(185, t);
      o1.frequency.exponentialRampToValueAtTime(52, t + 0.038);
      g1.gain.setValueAtTime(0.24, t);
      g1.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      o1.connect(g1); g1.connect(ctx.destination);
      o1.start(t); o1.stop(t + 0.042);

      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(1350, t);
      o2.frequency.exponentialRampToValueAtTime(420, t + 0.018);
      g2.gain.setValueAtTime(0.11, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
      o2.connect(g2); g2.connect(ctx.destination);
      o2.start(t); o2.stop(t + 0.022);
    } catch (e) {}
  }

  function playWin() {
    try {
      const ctx = getCtx(), t = ctx.currentTime;
      [392.00, 493.88, 587.33, 783.99].forEach((freq, idx) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t + idx * 0.065);
        g.gain.setValueAtTime(0.001, t + idx * 0.065);
        g.gain.linearRampToValueAtTime(0.16, t + idx * 0.065 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.065 + 0.45);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + idx * 0.065); o.stop(t + idx * 0.065 + 0.48);
      });
    } catch (e) {}
  }
  function splitSkinName(full) {
    const p = String(full || '').split('|');
    return p.length >= 2 ? { weapon: p[0].trim(), skin: p.slice(1).join('|').trim() } : { weapon: 'CS2', skin: String(full || '').trim() };
  }

  function getCasesList() {
    if (typeof window.__getLiveCases === 'function') {
      const l = window.__getLiveCases();
      if (Array.isArray(l) && l.length) return l;
    }
    return Array.isArray(window.CASE_CATALOG) ? window.CASE_CATALOG : [];
  }

  function getFavs() {
    try { return JSON.parse(localStorage.getItem('skebob-favs') || '[]'); } catch (e) { return []; }
  }

  function updateBalanceUI() {
    if (!window.state) return;
    const fmtVal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' VC';
    const b1 = document.getElementById('balance'), b2 = document.getElementById('invBalance');
    if (b1) b1.textContent = fmtVal;
    if (b2) b2.textContent = fmtVal;
  }

  window.__cbRenderCaseDetail = window.renderCaseDetail = function (c) {
    if (!c) return '';
    const order = document.getElementById('detailSort')?.value || 'default';
    const items = Array.isArray(c.items) ? c.items.slice() : [];
    if (order === 'cheap') items.sort((a, b) => (Number(a[2]) || 0) - (Number(b[2]) || 0));
    if (order === 'expensive') items.sort((a, b) => (Number(b[2]) || 0) - (Number(a[2]) || 0));
    const qty = Math.max(1, Math.min(5, Number(window.detailQty) || 1));
    const costStr = Math.round((Number(c.price) || 0) * qty).toLocaleString('ru-RU');
    const isFav = getFavs().includes(c.name);
    const safeName = String(c.name).replace(/'/g, "\\'");
    return `
      <div class="cb-detail-top">
        <button type="button" class="cb-back" onclick="backToCatalog()">${ICONS.back} Назад</button>
        <div class="cb-detail-title"><div class="cb-detail-cat">${c.cat || 'КЕЙС'}</div><h1>${c.name}</h1></div>
        <button type="button" class="cb-detail-fav ${isFav ? 'is-fav' : ''}" onclick="toggleFav('${safeName}')">${isFav ? '♥' : '♡'}</button>
      </div>
      <div class="cb-opening">
        <div class="cb-orbit" id="cbOrbitBox"><div class="cb-pointer"></div><div class="cb-case-stage-preview">${window.caseArtwork ? window.caseArtwork(c) : ''}</div><div class="cb-multi-roulette" id="cbRoulette"></div></div>
        <div class="cb-qty" id="cbQtyBar">${[1,2,3,4,5].map(n => `<button type="button" class="${qty === n ? 'active' : ''}" onclick="window.cbSetQty(${n})">${n}</button>`).join('')}</div>
        <div class="cb-open-actions" id="cbActionBar">
          <button type="button" id="cbOpenMain" onclick="window.cbRunOpen(false)">${ICONS.box} ОТКРЫТЬ ЗА ${costStr} VC</button>
          <button type="button" id="cbOpenFast" onclick="window.cbRunOpen(true)">${ICONS.bolt} БЫСТРО ЗА ${costStr} VC</button>
        </div>
        <div id="cbOpenResult" class="cb-open-result"></div>
      </div>
      <div class="contents-head"><h2>СОДЕРЖИМОЕ КЕЙСА</h2><select id="detailSort" onchange="window.cbRefreshDetail()"><option value="default" ${order==='default'?'selected':''}>По умолчанию</option><option value="cheap" ${order==='cheap'?'selected':''}>Сначала дешёвые</option><option value="expensive" ${order==='expensive'?'selected':''}>Сначала дорогие</option></select></div>
      <div class="detail-items">${items.map(x => `<div class="detail-item" style="--rarity:${x[3] || '#69758b'}"><span class="item-price">${(Number(x[2]) || 0).toLocaleString('ru-RU')} VC</span><div class="detail-art">${x[4] ? `<img src="${x[4]}" alt="" loading="lazy">` : ''}</div><b>${x[0]}</b></div>`).join('')}</div>`;
  };
  window.cbRefreshDetail = function () {
    const c = getCasesList().find(x => x.name === window.currentDetailCase);
    const body = document.getElementById('caseDetailBody');
    if (c && body) body.innerHTML = window.__cbRenderCaseDetail(c);
  };

  window.cbSetQty = function (n) {
    if (spinLock) return;
    window.detailQty = Math.max(1, Math.min(5, Number(n) || 1));
    window.cbRefreshDetail();
  };

  window.cbResetStage = function () {
    if (spinLock) return;
    const orbit = document.getElementById('cbOrbitBox'), layer = document.getElementById('cbRoulette');
    const result = document.getElementById('cbOpenResult'), qtyBar = document.getElementById('cbQtyBar'), actionBar = document.getElementById('cbActionBar');
    if (orbit) orbit.classList.remove('is-spinning', 'is-result', 'is-multi');
    if (layer) layer.innerHTML = ''; if (result) result.innerHTML = '';
    if (qtyBar) qtyBar.style.display = '';
    if (actionBar) { actionBar.style.display = ''; actionBar.classList.remove('is-locked'); }
  };

  window.cbSellLastWins = function () {
    if (!lastWinIds.length || !window.state) return;
    const idSet = new Set(lastWinIds);
    const sold = (window.state.items || []).filter(x => idSet.has(x.id));
    if (!sold.length) return;
    const total = sold.reduce((s, x) => s + (Number(x.value) || 0), 0);
    window.state.items = (window.state.items || []).filter(x => !idSet.has(x.id));
    window.state.balance = (Number(window.state.balance) || 0) + total;
    lastWinIds = [];
    updateBalanceUI();
    try { if (typeof window.save === 'function') window.save(); } catch (e) {}
    try { if (typeof window.renderInventory === 'function') window.renderInventory(); } catch (e) {}
    if (typeof window.showToast === 'function') window.showToast('Продано за ' + total.toLocaleString('ru-RU') + ' VC');
    window.cbResetStage();
  };
  window.cbRunOpen = function (quick) {
    if (spinLock) return;
    const c = getCasesList().find(x => x.name === window.currentDetailCase);
    if (!c) return;
    const qty = Math.max(1, Math.min(5, Number(window.detailQty) || 1));
    const totalCost = Math.round((Number(c.price) || 0) * qty);
    const curBal = window.state ? Number(window.state.balance) || 0 : 0;
    if (curBal < totalCost) {
      if (typeof window.showToast === 'function') window.showToast('Недостаточно средств! Нужно ' + totalCost.toLocaleString('ru-RU') + ' VC');
      return;
    }
    const pool = (c.items || []).map(x => ({
      name: Array.isArray(x) ? x[0] : x.name, emoji: Array.isArray(x) ? (x[1] || '') : (x.emoji || ''),
      value: Number(Array.isArray(x) ? x[2] : x.value) || 0, color: Array.isArray(x) ? (x[3] || '#4b69ff') : (x.color || '#4b69ff'),
      image: Array.isArray(x) ? (x[4] || '') : (x.image || '')
    })).filter(x => x.name);
    if (!pool.length) return;
    const sorted = pool.slice().sort((a, b) => a.value - b.value);
    const weights = sorted.map((_, i) => 1 / Math.pow(i + 1, 1.55));
    const wSum = weights.reduce((a, b) => a + b, 0);
    const pick = () => { let r = Math.random() * wSum; for (let i = 0; i < weights.length; i++) { if (r < weights[i]) return sorted[i]; r -= weights[i]; } return sorted[0]; };
    const won = Array.from({ length: qty }, pick).map((it, i) => ({ ...it, id: Date.now() + i + Math.random() }));
    spinLock = true; lastWinIds = won.map(x => x.id);
    if (window.state) {
      window.state.balance = Math.max(0, curBal - totalCost);
      window.state.opened = (Number(window.state.opened) || 0) + qty;
      if (!Array.isArray(window.state.items)) window.state.items = [];
      won.forEach(it => window.state.items.unshift(it));
      updateBalanceUI();
      try { if (typeof window.save === 'function') window.save(); } catch (e) {}
      try { if (typeof window.renderInventory === 'function') window.renderInventory(); } catch (e) {}
    }
    const orbit = document.getElementById('cbOrbitBox'), layer = document.getElementById('cbRoulette'), result = document.getElementById('cbOpenResult'), actionBar = document.getElementById('cbActionBar');
    if (actionBar) actionBar.classList.add('is-locked');
    if (result) result.innerHTML = '';
    const stopIdx = 38, totalTiles = 46;
    if (layer) {
      layer.innerHTML = won.map((winItem, laneIdx) => {
        const tiles = [];
        for (let t = 0; t < totalTiles; t++) {
          const it = (t === stopIdx) ? winItem : pool[Math.floor(Math.random() * pool.length)];
          const sp = splitSkinName(it.name);
          tiles.push(`<div class="cb-tile" style="--rarity:${it.color}">${it.image ? `<img src="${it.image}" alt="">` : ''}<div class="cb-tile-weapon">${sp.weapon}</div><div class="cb-tile-skin">${sp.skin}</div></div>`);
        }
        return `<div class="cb-lane"><div class="cb-lane-track" id="cbTrack_${laneIdx}">${tiles.join('')}</div></div>`;
      }).join('');
    }
    if (orbit) { orbit.classList.remove('is-result'); orbit.classList.toggle('is-multi', qty > 1); orbit.classList.add('is-spinning'); }
    const dur = quick ? 1150 : 5200;
    let lastPassedTile = -1;
    function watchTicks() {
      if (!spinLock) return;
      const track = document.getElementById('cbTrack_0'), lane = track?.parentElement;
      if (track && lane) {
        const tileW = track.children[0]?.offsetWidth || 132;
        const m = new WebKitCSSMatrix(getComputedStyle(track).transform);
        const passed = Math.floor(((lane.offsetWidth / 2) - m.m41) / tileW);
        if (passed !== lastPassedTile) { lastPassedTile = passed; playTick(); }
      }
      requestAnimationFrame(watchTicks);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      won.forEach((_, laneIdx) => {
        const track = document.getElementById('cbTrack_' + laneIdx), lane = track?.parentElement, tile = track?.children[stopIdx];
        if (!track || !lane || !tile) return;
        const offset = (lane.offsetWidth / 2) - (tile.offsetLeft + tile.offsetWidth / 2) + (Math.random() - 0.5) * (tile.offsetWidth * 0.3);
        track.style.transition = `transform ${dur}ms cubic-bezier(0.06, 0.80, 0.12, 1)`;
        track.style.transform = `translateX(${offset}px)`;
      });
      requestAnimationFrame(watchTicks);
    }));
    setTimeout(() => {
      spinLock = false; playWin();
      if (orbit) { orbit.classList.remove('is-spinning'); orbit.classList.add('is-result'); }
      won.forEach((_, laneIdx) => { const track = document.getElementById('cbTrack_' + laneIdx); if (track?.children[stopIdx]) track.children[stopIdx].classList.add('is-winner'); });
      const saleSum = won.reduce((s, x) => s + (Number(x.value) || 0), 0);
      if (actionBar) actionBar.style.display = 'none';
      const qtyBar = document.getElementById('cbQtyBar'); if (qtyBar) qtyBar.style.display = 'none';
      if (result) result.innerHTML = `<div class="cb-result-actions"><button type="button" class="retry-win" onclick="window.cbResetStage(); window.cbRunOpen(false);">${ICONS.retry} ПОПРОБОВАТЬ ЕЩЁ РАЗ</button><button type="button" class="sell-win" onclick="window.cbSellLastWins()">${ICONS.coin} ПРОДАТЬ ЗА ${saleSum.toLocaleString('ru-RU')} VC</button><button type="button" class="back-win" onclick="window.cbResetStage()">${ICONS.back} К КЕЙСУ</button></div>`;
    }, dur + 80);
  };
})();
