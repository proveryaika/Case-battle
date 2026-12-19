(function () {
  window.detailQty = window.detailQty || 1;
  let spinLock = false;
  let lastWinIds = [];
  let audioCtx = null;

  const ICONS = {
    box: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" fill="rgba(255,255,255,0.18)" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 7l9 5 9-5M12 12v10" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><rect x="10.2" y="10.5" width="3.6" height="3" rx="0.8" fill="#ffd27d"/></svg>',
    bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M13.5 2L4 14h7.5l-1 8L20 10h-7.5l1-8z" fill="#f59e0b" stroke="#fde68a" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    retry: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 12a8 8 0 1 0 2.34-5.66L4 8.7" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 4v5h5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    coin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.5" fill="rgba(255,255,255,0.22)" stroke="#fff" stroke-width="1.8"/><path d="M9.5 8.5L12 15.5L14.5 8.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M15 18l-6-6 6-6" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

    function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playOpenStart() {
    try {
      const ctx = getCtx(), t = ctx.currentTime;
      // Низкий импульс открытия кейса
      const sub = ctx.createOscillator(), subG = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(165, t);
      sub.frequency.exponentialRampToValueAtTime(46, t + 0.18);
      subG.gain.setValueAtTime(0.28, t);
      subG.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      sub.connect(subG); subG.connect(ctx.destination);
      sub.start(t); sub.stop(t + 0.2);

      // Короткий воздушный свуш разгона ленты
      const len = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        d[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass';
      flt.frequency.setValueAtTime(320, t);
      flt.frequency.exponentialRampToValueAtTime(1600, t + 0.2);
      flt.Q.setValueAtTime(1.8, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      src.connect(flt); flt.connect(g); g.connect(ctx.destination);
      src.start(t);
    } catch (e) {}
  }

  function playTick() {
    try {
      const ctx = getCtx(), t = ctx.currentTime;
      // 1. Плотное тело щелчка (190 Гц -> 65 Гц)
      const body = ctx.createOscillator(), bodyG = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, t);
      body.frequency.exponentialRampToValueAtTime(62, t + 0.016);
      bodyG.gain.setValueAtTime(0.26, t);
      bodyG.gain.exponentialRampToValueAtTime(0.001, t + 0.017);
      body.connect(bodyG); bodyG.connect(ctx.destination);
      body.start(t); body.stop(t + 0.018);

      // 2. Чёткий металлический клик (920 Гц + 2150 Гц) 1-в-1 как на видео
      [920, 2150].forEach((freq, idx) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t + 0.012);
        g.gain.setValueAtTime(idx === 0 ? 0.15 : 0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.013);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.014);
      });
    } catch (e) {}
  }

  function playWin() {
    try {
      const ctx = getCtx(), t = ctx.currentTime;
      // Глубокий удар при остановке
      const boom = ctx.createOscillator(), boomG = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(125, t);
      boom.frequency.exponentialRampToValueAtTime(38, t + 0.34);
      boomG.gain.setValueAtTime(0.35, t);
      boomG.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      boom.connect(boomG); boomG.connect(ctx.destination);
      boom.start(t); boom.stop(t + 0.38);

      // Оригинальная 4-нотная фанфара победы (C5 - E5 - G5 - C6) с объёмом
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, i) => {
        const start = t + i * 0.055;
        const dur = i === 3 ? 0.65 : 0.28;
        [1, 1.004].forEach(detune => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq * detune, start);
          g.gain.setValueAtTime(0.001, start);
          g.gain.linearRampToValueAtTime(i === 3 ? 0.14 : 0.10, start + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
          o.connect(g); g.connect(ctx.destination);
          o.start(start); o.stop(start + dur + 0.02);
        });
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
    const fmtVal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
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
      <div class="cb-detail-top" style="justify-content:center;">
        <div class="cb-detail-title"><div class="cb-detail-cat">${c.cat || 'КЕЙС'}</div><h1>${c.name}</h1></div>
      </div>
      <div class="cb-opening">
        <div class="cb-orbit" id="cbOrbitBox"><div class="cb-pointer"></div><div class="cb-case-stage-preview">${window.caseArtwork ? window.caseArtwork(c) : ''}</div><div class="cb-multi-roulette" id="cbRoulette"></div></div>
        <div class="cb-qty" id="cbQtyBar">${[1,2,3,4,5].map(n => `<button type="button" class="${qty === n ? 'active' : ''}" onclick="window.cbSetQty(${n})">${n}</button>`).join('')}</div>
        <div class="cb-open-actions" id="cbActionBar">
          <button type="button" id="cbOpenMain" onclick="window.cbRunOpen(false)">${ICONS.box}<span>ОТКРЫТЬ ЗА ${costStr} ★</span></button>
          <button type="button" id="cbOpenFast" onclick="window.cbRunOpen(true)">${ICONS.bolt}<span>БЫСТРО ЗА ${costStr} ★</span></button>
        </div>
                <div style="margin-top:12px;">
          <button type="button" onclick="window.cbToggleFavCase('${safeName}')" style="display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:6px;border:1px solid ${isFav ? '#ef444466' : '#2d3648'};background:${isFav ? 'rgba(239,68,68,0.12)' : '#1a202c'};color:${isFav ? '#fca5a5' : '#cbd5e1'};font-size:12px;font-weight:800;cursor:pointer;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? '#ef4444' : 'none'}" stroke="${isFav ? '#ef4444' : '#cbd5e1'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            <span>${isFav ? 'В избранном' : 'Добавить в избранное'}</span>
          </button>
        </div>
        <div id="cbOpenResult" class="cb-open-result"></div>
      </div>
      <div class="contents-head"><h2>СОДЕРЖИМОЕ КЕЙСА</h2><select id="detailSort" onchange="window.cbRefreshDetail()"><option value="default" ${order==='default'?'selected':''}>По умолчанию</option><option value="cheap" ${order==='cheap'?'selected':''}>Сначала дешёвые</option><option value="expensive" ${order==='expensive'?'selected':''}>Сначала дорогие</option></select></div>
      <div class="detail-items">${items.map(x => `<div class="detail-item" style="--rarity:${x[3] || '#69758b'}"><span class="item-price">${(Number(x[2]) || 0).toLocaleString('ru-RU')} ★</span><div class="detail-art">${x[4] ? `<img src="${x[4]}" alt="" loading="lazy">` : ''}</div><b>${x[0]}</b></div>`).join('')}</div>`;
  };

  window.cbToggleFavCase = function (name) {
    let list = getFavs();
    if (list.includes(name)) list = list.filter(x => x !== name);
    else list.push(name);
    try { localStorage.setItem('skebob-favs', JSON.stringify(list)); } catch (e) {}
    if (typeof window.renderCases === 'function') window.renderCases();
    window.cbRefreshDetail();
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
    if (typeof window.showToast === 'function') window.showToast('Продано за ' + total.toLocaleString('ru-RU') + ' ★');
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
      if (typeof window.showToast === 'function') window.showToast('Недостаточно средств! Нужно ' + totalCost.toLocaleString('ru-RU') + ' ★');
      return;
    }
    const pool = (c.items || []).map(x => ({
      name: Array.isArray(x) ? x[0] : x.name, emoji: Array.isArray(x) ? (x[1] || '') : (x.emoji || ''),
      value: Number(Array.isArray(x) ? x[2] : x.value) || 0, color: Array.isArray(x) ? (x[3] || '#4b69ff') : (x.color || '#4b69ff'),
      image: Array.isArray(x) ? (x[4] || '') : (x.image || '')
    })).filter(x => x.name);
    if (!pool.length) return;
    const sorted = pool.slice().sort((a, b) => a.value - b.value);
    const casePrice = Math.max(1, Number(c.price) || 1);

    const losePool = sorted.filter(it => it.value < casePrice);
    const winUpTo5k = sorted.filter(it => it.value >= casePrice && it.value <= 5000);
    const win5kTo30k = sorted.filter(it => it.value > 5000 && it.value <= 30000);
    const winOver30k = sorted.filter(it => it.value > 30000);

    function weightedPick(arr, power) {
      if (!arr.length) return sorted[0];
      const w = arr.map(it => 1 / Math.pow(Math.max(1, it.value), power));
      const sum = w.reduce((a, b) => a + b, 0);
      let r = Math.random() * sum;
      for (let i = 0; i < arr.length; i++) {
        if (r < w[i]) return arr[i];
        r -= w[i];
      }
      return arr[0];
    }

    const pick = () => {
      const roll = Math.random();
      // 5% шанс на скин от 30 000 ★ и выше
      if (roll < 0.05 && winOver30k.length) {
        return weightedPick(winOver30k, 1.5);
      }
      // 10% шанс на скин от 5 000 до 30 000 ★
      if (roll < 0.15 && win5kTo30k.length) {
        return weightedPick(win5kTo30k, 1.3);
      }
      // 15% шанс на окуп до 5 000 ★
      if (roll < 0.30 && winUpTo5k.length) {
        return weightedPick(winUpTo5k, 1.1);
      }
      // Остальное (70% - 85%) — всегда неокуп в пользу сайта
      return losePool.length ? weightedPick(losePool, 0.9) : sorted[0];
    };
    const won = Array.from({ length: qty }, pick).map((it, i) => ({ ...it, id: Date.now() + i + Math.random() }));
    spinLock = true; playOpenStart(); lastWinIds = won.map(x => x.id);
    try { if (typeof window.pgLogAction === 'function') { const dropNames = won.map(x => x.name + ' (' + Math.round(Number(x.value)||0) + ' ★)').join(', '); const winSum = won.reduce((s, x) => s + (Number(x.value) || 0), 0); window.pgLogAction('КЕЙС', 'Открыл «' + c.name + '» (' + qty + ' шт. за ' + totalCost + ' ★) → Выпало: ' + dropNames, winSum); } } catch (e) {}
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
      if (result) result.innerHTML = `<div class="cb-result-actions"><button type="button" class="retry-win" onclick="window.cbResetStage(); window.cbRunOpen(false);">${ICONS.retry}<span>ПОПРОБОВАТЬ ЕЩЁ РАЗ</span></button><button type="button" class="sell-win" onclick="window.cbSellLastWins()">${ICONS.coin}<span>ПРОДАТЬ ЗА ${saleSum.toLocaleString('ru-RU')} ★</span></button><button type="button" class="back-win" onclick="window.cbResetStage()">${ICONS.back}<span>К КЕЙСУ</span></button></div>`;
    }, dur + 80);
  };
})();
