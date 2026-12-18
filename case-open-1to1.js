(function () {
  window.detailQty = window.detailQty || 1;
  let spinLock = false;
  let lastWinIds = [];
  let audioCtx = null;

  function playTick() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(620, audioCtx.currentTime);
      o.frequency.exponentialRampToValueAtTime(190, audioCtx.currentTime + 0.032);
      g.gain.setValueAtTime(0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.035);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.036);
    } catch (e) {}
  }

  function playWin() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(freq, audioCtx.currentTime + idx * 0.07);
        g.gain.setValueAtTime(0.09, audioCtx.currentTime + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + idx * 0.07 + 0.35);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(audioCtx.currentTime + idx * 0.07); o.stop(audioCtx.currentTime + idx * 0.07 + 0.36);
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
        <button type="button" class="cb-back" onclick="backToCatalog()">← Назад</button>
        <div class="cb-detail-title"><div class="cb-detail-cat">${c.cat || 'КЕЙС'}</div><h1>${c.name}</h1></div>
        <button type="button" class="cb-detail-fav ${isFav ? 'is-fav' : ''}" onclick="toggleFav('${safeName}')">${isFav ? '♥' : '♡'}</button>
      </div>
      <div class="cb-opening">
        <div class="cb-orbit" id="cbOrbitBox"><div class="cb-pointer"></div><div class="cb-case-stage-preview">${window.caseArtwork ? window.caseArtwork(c) : ''}</div><div class="cb-multi-roulette" id="cbRoulette"></div></div>
        <div class="cb-qty" id="cbQtyBar">${[1,2,3,4,5].map(n => `<button type="button" class="${qty === n ? 'active' : ''}" onclick="window.cbSetQty(${n})">${n}</button>`).join('')}</div>
        <div class="cb-open-actions" id="cbActionBar">
          <button type="button" id="cbOpenMain" onclick="window.cbRunOpen(false)">📦 ОТКРЫТЬ ЗА ${costStr} VC</button>
          <button type="button" id="cbOpenFast" onclick="window.cbRunOpen(true)">⚡ БЫСТРО ЗА ${costStr} VC</button>
        </div>
        <div id="cbOpenResult" class="cb-open-result"></div>
      </div>
      <div class="contents-head"><h2>СОДЕРЖИМОЕ КЕЙСА</h2><select id="detailSort" onchange="window.cbRefreshDetail()"><option value="default" ${order==='default'?'selected':''}>По умолчанию</option><option value="cheap" ${order==='cheap'?'selected':''}>Сначала дешёвые</option><option value="expensive" ${order==='expensive'?'selected':''}>Сначала дорогие</option></select></div>
      <div class="detail-items">${items.map(x => `<div class="detail-item" style="--rarity:${x[3] || '#69758b'}"><span class="item-price">${(Number(x[2]) || 0).toLocaleString('ru-RU')} VC</span><div class="detail-art">${x[4] ? `<img src="${x[4]}" alt="" loading="lazy">` : `<span>${x[1] || '🔫'}</span>`}</div><b>${x[0]}</b></div>`).join('')}</div>`;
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
      name: Array.isArray(x) ? x[0] : x.name, emoji: Array.isArray(x) ? (x[1] || '🔫') : (x.emoji || '🔫'),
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
    const stopIdx = 36, totalTiles = 44;
    if (layer) {
      layer.innerHTML = won.map((winItem, laneIdx) => {
        const tiles = [];
        for (let t = 0; t < totalTiles; t++) {
          const it = (t === stopIdx) ? winItem : pool[Math.floor(Math.random() * pool.length)];
          const sp = splitSkinName(it.name);
          tiles.push(`<div class="cb-tile" style="--rarity:${it.color}">${it.image ? `<img src="${it.image}" alt="">` : `<span>${it.emoji}</span>`}<div class="cb-tile-weapon">${sp.weapon}</div><div class="cb-tile-skin">${sp.skin}</div></div>`);
        }
        return `<div class="cb-lane"><div class="cb-lane-track" id="cbTrack_${laneIdx}">${tiles.join('')}</div></div>`;
      }).join('');
    }
    if (orbit) { orbit.classList.remove('is-result'); orbit.classList.toggle('is-multi', qty > 1); orbit.classList.add('is-spinning'); }
    const dur = quick ? 1100 : 4800;
    let tickCount = 0; const maxTicks = quick ? 10 : 34;
    function scheduleTick() {
      if (!spinLock || tickCount >= maxTicks) return;
      playTick(); tickCount++;
      setTimeout(scheduleTick, quick ? 85 : Math.round(55 + Math.pow(tickCount / maxTicks, 2.4) * 260));
    }
    scheduleTick();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      won.forEach((_, laneIdx) => {
        const track = document.getElementById('cbTrack_' + laneIdx), lane = track?.parentElement, tile = track?.children[stopIdx];
        if (!track || !lane || !tile) return;
        const offset = (lane.offsetWidth / 2) - (tile.offsetLeft + tile.offsetWidth / 2) + (Math.random() - 0.5) * (tile.offsetWidth * 0.35);
        track.style.transition = `transform ${dur}ms cubic-bezier(0.08, 0.78, 0.14, 1)`;
        track.style.transform = `translateX(${offset}px)`;
      });
    }));
    setTimeout(() => {
      spinLock = false; playWin();
      if (orbit) { orbit.classList.remove('is-spinning'); orbit.classList.add('is-result'); }
      won.forEach((_, laneIdx) => { const track = document.getElementById('cbTrack_' + laneIdx); if (track?.children[stopIdx]) track.children[stopIdx].classList.add('is-winner'); });
      const saleSum = won.reduce((s, x) => s + (Number(x.value) || 0), 0);
      if (actionBar) actionBar.style.display = 'none';
      const qtyBar = document.getElementById('cbQtyBar'); if (qtyBar) qtyBar.style.display = 'none';
      if (result) result.innerHTML = `<div class="cb-result-actions"><button type="button" class="retry-win" onclick="window.cbResetStage(); window.cbRunOpen(false);">↻ ПОПРОБОВАТЬ ЕЩЁ РАЗ</button><button type="button" class="sell-win" onclick="window.cbSellLastWins()">💰 ПРОДАТЬ ЗА ${saleSum.toLocaleString('ru-RU')} VC</button><button type="button" onclick="window.cbResetStage()">← К КЕЙСУ</button></div>`;
    }, dur + 80);
  };
})();
