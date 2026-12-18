(function () {
  let selInvId = null;
  let selTarget = null;
  let addBalance = 0;
  let multFilter = 0;
  let upgSpinning = false;
  let audioCtx = null;

  function playTick() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime, len = Math.floor(audioCtx.sampleRate * 0.015);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(1450, t); f.Q.setValueAtTime(2.8, t);
      const g = audioCtx.createGain(); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
      src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(t);
    } catch (e) {}
  }

  function playResult(win) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime;
      const freqs = win ? [523.25, 659.25, 783.99, 1046.5] :;
      freqs.forEach((fq, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = win ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(fq, t + i * 0.08);
        g.gain.setValueAtTime(0.14, t + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.38);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.4);
      });
    } catch (e) {}
  }

  function getAllUniqueSkins() {
    if (window.__UNIQUE_SKINS_CACHE) return window.__UNIQUE_SKINS_CACHE;
    const map = new Map();
    const sources = [];
    if (window.REAL_CASE_DROPS) Object.values(window.REAL_CASE_DROPS).forEach(arr => sources.push(arr));
    if (typeof window.__getLiveCases === 'function') (window.__getLiveCases() || []).forEach(c => sources.push(c.items || []));
    sources.forEach(arr => {
      arr.forEach(x => {
        const name = Array.isArray(x) ? x[0] : x.name;
        const val = Number(Array.isArray(x) ? x[2] : x.value) || 0;
        const color = Array.isArray(x) ? (x[3] || '#4b69ff') : (x.color || '#4b69ff');
        const image = Array.isArray(x) ? (x[4] || '') : (x.image || '');
        if (name && val > 0 && image && !map.has(name)) {
          map.set(name, { name, value: val, color, image, emoji: '🔫' });
        }
      });
    });
    window.__UNIQUE_SKINS_CACHE = Array.from(map.values()).sort((a, b) => a.value - b.value);
    return window.__UNIQUE_SKINS_CACHE;
  }

  function getSelectedInvItem() {
    if (!window.state || !Array.isArray(window.state.items)) return null;
    return window.state.items.find(x => x.id === selInvId) || null;
  }

  function calcChance(stake, targetVal) {
    if (stake <= 0 || targetVal <= 0 || stake >= targetVal * 0.8333) return 0;
    const raw = (stake / targetVal) * 78;
    if (raw < 1) return 0;
    return Math.min(75, Number(raw.toFixed(2)));
  }
  window.renderUpgrade = function () {
    const root = document.getElementById('upgrade');
    if (!root) return;
    const inv = (window.state && Array.isArray(window.state.items)) ? window.state.items : [];
    const maxBal = window.state ? Math.floor(Number(window.state.balance) || 0) : 0;
    if (addBalance > maxBal) addBalance = maxBal;

    const invItem = getSelectedInvItem();
    const stake = (invItem ? Number(invItem.value) || 0 : 0) + addBalance;
    const targetVal = selTarget ? Number(selTarget.value) || 0 : 0;
    const chance = calcChance(stake, targetVal);
    const deg = (chance / 100) * 360;

    const invQuery = (document.getElementById('upgInvSearch')?.value || '').toLowerCase();
    const tgtQuery = (document.getElementById('upgTgtSearch')?.value || '').toLowerCase();

    const filteredInv = inv.filter(x => String(x.name || '').toLowerCase().includes(invQuery));
    let allSkins = getAllUniqueSkins();
    if (stake > 0) {
      allSkins = allSkins.filter(s => s.value >= stake * 1.2);
      if (multFilter > 0) {
        const aim = stake * multFilter;
        allSkins = allSkins.filter(s => s.value >= aim * 0.75 && s.value <= aim * 1.35);
      }
    }
    if (tgtQuery) allSkins = allSkins.filter(s => s.name.toLowerCase().includes(tgtQuery));
    const shownTargets = allSkins.slice(0, 90);

    root.innerHTML = `
      <div class="cb-upg-wrap">
        <div class="cb-upg-head">
          <h1>Модернизация оружия 2.0</h1>
          <button type="button" class="cb-upg-rules" onclick="window.showToast && window.showToast('Выберите свой скин или добавьте баланс, выберите желаемый скин справа и нажмите АПГРЕЙД!')">Правила игры</button>
        </div>
        <div class="cb-upg-stage">
          <div class="cb-upg-slot">
            <div class="cb-upg-slot-lbl">ВАШ ПРЕДМЕТ</div>
            ${invItem ? `<button type="button" class="cb-upg-clear" onclick="window.cbUpgClearInv()">×</button>` : ''}
            <div class="cb-upg-slot-img">${invItem && invItem.image ? `<img src="${invItem.image}" alt="">` : `<span style="color:#535f78;font-size:12px;">Выберите скин слева внизу</span>`}</div>
            <div class="cb-upg-slot-name">${invItem ? invItem.name : (addBalance > 0 ? 'Ставка с баланса' : 'Предмет не выбран')}</div>
            <div class="cb-upg-slot-price">${stake.toLocaleString('ru-RU')} ★</div>
          </div>

          <div class="cb-upg-center">
            <div class="cb-upg-wheel-box">
              <div class="cb-upg-ring" id="cbUpgRing" style="--deg:${deg}deg">
                <div class="cb-upg-inner">
                  <div class="cb-upg-pct" id="cbUpgPct">${chance.toFixed(2)}%</div>
                  <div class="cb-upg-sub">ШАНС АПГРЕЙДА</div>
                </div>
              </div>
              <div class="cb-upg-needle-wrap" id="cbUpgNeedle"><div class="cb-upg-needle"></div></div>
            </div>
            <div class="cb-upg-mults">
              ${[1.5, 2, 5, 10, 20].map(m => `<button type="button" onclick="window.cbUpgSetMult(${m})">×${m}</button>`).join('')}
            </div>
            <button type="button" class="cb-upg-go" id="cbUpgBtn" ${chance <= 0 || upgSpinning ? 'disabled' : ''} onclick="window.cbUpgRun()">АПГРЕЙД</button>
          </div>

          <div class="cb-upg-slot">
            <div class="cb-upg-slot-lbl">ЖЕЛАЕМЫЙ ПРЕДМЕТ</div>
            ${selTarget ? `<button type="button" class="cb-upg-clear" onclick="window.cbUpgClearTgt()">×</button>` : ''}
            <div class="cb-upg-slot-img">${selTarget ? `<img src="${selTarget.image}" alt="">` : `<span style="color:#535f78;font-size:12px;">Выберите скин справа внизу</span>`}</div>
            <div class="cb-upg-slot-name">${selTarget ? selTarget.name : 'Цель не выбрана'}</div>
            <div class="cb-upg-slot-price">${targetVal.toLocaleString('ru-RU')} ★</div>
          </div>
        </div>

        <div class="cb-upg-bal-bar">
          <span style="font-size:12px;font-weight:800;color:#cbd5e1;">ДОБАВИТЬ С БАЛАНСА: <b style="color:#f59e0b;">${addBalance.toLocaleString('ru-RU')} ★</b> / ${maxBal.toLocaleString('ru-RU')} ★</span>
          <input type="range" min="0" max="${maxBal}" value="${addBalance}" oninput="window.cbUpgSetAddBal(this.value)">
        </div>

        <div class="cb-upg-lists">
          <div class="cb-upg-panel">
            <div class="cb-upg-panel-head">
              <h3>ВАШИ ПРЕДМЕТЫ (${filteredInv.length})</h3>
              <input type="text" id="upgInvSearch" class="cb-upg-search" placeholder="Поиск скина..." value="${invQuery}" oninput="window.renderUpgrade()">
            </div>
            <div class="cb-upg-grid">
              ${filteredInv.length ? filteredInv.map(it => `
                <div class="cb-upg-card ${it.id === selInvId ? 'is-selected' : ''}" style="--rarity:${it.color || '#4b69ff'}" onclick="window.cbUpgPickInv(${it.id})">
                  ${it.image ? `<img src="${it.image}" alt="" loading="lazy">` : ''}
                  <b>${it.name}</b>
                  <span>${(Number(it.value) || 0).toLocaleString('ru-RU')} ★</span>
                </div>
              `).join('') : '<div style="grid-column:1/-1;text-align:center;color:#6c7891;padding:24px;font-size:12px;">В инвентаре пока нет скинов. Откройте кейс или используйте баланс!</div>'}
            </div>
          </div>

          <div class="cb-upg-panel">
            <div class="cb-upg-panel-head">
              <h3>ЖЕЛАЕМЫЕ ПРЕДМЕТЫ</h3>
              <input type="text" id="upgTgtSearch" class="cb-upg-search" placeholder="Поиск цели..." value="${tgtQuery}" oninput="window.renderUpgrade()">
            </div>
            <div class="cb-upg-grid">
              ${shownTargets.map(it => `
                <div class="cb-upg-card ${selTarget && selTarget.name === it.name ? 'is-selected' : ''}" style="--rarity:${it.color}" onclick="window.cbUpgPickTgt('${it.name.replace(/'/g, "\\'")}')">
                  <img src="${it.image}" alt="" loading="lazy">
                  <b>${it.name}</b>
                  <span>${it.value.toLocaleString('ru-RU')} ★</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  };
  window.cbUpgPickInv = function (id) { if (!upgSpinning) { selInvId = (selInvId === id) ? null : id; multFilter = 0; window.renderUpgrade(); } };
  window.cbUpgClearInv = function () { if (!upgSpinning) { selInvId = null; window.renderUpgrade(); } };
  window.cbUpgPickTgt = function (name) { if (!upgSpinning) { selTarget = getAllUniqueSkins().find(x => x.name === name) || null; window.renderUpgrade(); } };
  window.cbUpgClearTgt = function () { if (!upgSpinning) { selTarget = null; window.renderUpgrade(); } };
  window.cbUpgSetAddBal = function (v) { if (!upgSpinning) { addBalance = Math.max(0, Math.floor(Number(v) || 0)); window.renderUpgrade(); } };
  window.cbUpgSetMult = function (m) {
    if (upgSpinning) return;
    multFilter = m;
    const invItem = getSelectedInvItem();
    const stake = (invItem ? Number(invItem.value) || 0 : 0) + addBalance;
    if (stake > 0) {
      const aim = stake * m;
      const list = getAllUniqueSkins().filter(s => s.value >= stake * 1.2);
      if (list.length) {
        selTarget = list.reduce((best, cur) => Math.abs(cur.value - aim) < Math.abs(best.value - aim) ? cur : best, list[0]);
      }
    }
    window.renderUpgrade();
  };

  window.cbUpgRun = function () {
    if (upgSpinning || !selTarget || !window.state) return;
    const invItem = getSelectedInvItem();
    const stake = (invItem ? Number(invItem.value) || 0 : 0) + addBalance;
    const chance = calcChance(stake, selTarget.value);
    if (chance <= 0) return;

    upgSpinning = true;
    const btn = document.getElementById('cbUpgBtn');
    if (btn) btn.disabled = true;

    if (invItem) window.state.items = window.state.items.filter(x => x.id !== invItem.id);
    if (addBalance > 0) window.state.balance = Math.max(0, (Number(window.state.balance) || 0) - addBalance);
    const fmtBal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    ['balance', 'invBalance', 'playerMenuBalance'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = fmtBal;
    });

    const winDeg = (chance / 100) * 360;
    const wantWin = (Math.random() * 100) < chance;

    let targetDeg;
    if (wantWin) {
      const margin = Math.min(4, winDeg * 0.18);
      targetDeg = margin + Math.random() * Math.max(0.5, winDeg - margin * 2);
    } else {
      const loseSpan = Math.max(1, 360 - winDeg);
      const margin = Math.min(5, loseSpan * 0.12);
      targetDeg = winDeg + margin + Math.random() * Math.max(1, loseSpan - margin * 2);
    }
    targetDeg = ((targetDeg % 360) + 360) % 360;
    const totalRotate = 360 * 6 + targetDeg;

    const needle = document.getElementById('cbUpgNeedle');
    const ring = document.getElementById('cbUpgRing');
    if (needle) {
      needle.style.transition = 'none';
      needle.style.transform = 'rotate(0deg)';
      void needle.offsetWidth;
      needle.style.transition = 'transform 4.2s cubic-bezier(0.08, 0.82, 0.14, 1)';
      needle.style.transform = 'rotate(' + totalRotate + 'deg)';
    }

    let ticks = 0;
    function tickLoop() {
      if (!upgSpinning || ticks > 34) return;
      playTick(); ticks++;
      setTimeout(tickLoop, Math.round(55 + Math.pow(ticks / 34, 2.3) * 240));
    }
    tickLoop();

    setTimeout(() => {
      upgSpinning = false;
      let actualDeg = targetDeg;
      if (needle) {
        const tr = getComputedStyle(needle).transform;
        if (tr && tr !== 'none') {
          const vals = tr.split('(')[1].split(')')[0].split(',');
          const a = parseFloat(vals[0]), b = parseFloat(vals[1]);
          actualDeg = ((Math.atan2(b, a) * (180 / Math.PI)) % 360 + 360) % 360;
        }
      }
      const isWin = actualDeg > 0 && actualDeg <= winDeg;

      playResult(isWin);
      if (ring) {
        ring.classList.remove('is-win', 'is-lose');
        ring.classList.add(isWin ? 'is-win' : 'is-lose');
      }
      if (isWin) {
        const wonObj = { ...selTarget, id: Date.now() + Math.random() };
        window.state.items.unshift(wonObj);
        selInvId = wonObj.id;
        if (typeof window.showToast === 'function') window.showToast('ПОБЕДА! Вы получили ' + selTarget.name);
      } else {
        selInvId = null;
        if (typeof window.showToast === 'function') window.showToast('ПРОИГРЫШ! Стрелка остановилась на сером.');
      }
      addBalance = 0;
      try { if (typeof window.save === 'function') window.save(); } catch (e) {}
      try { if (typeof window.renderInventory === 'function') window.renderInventory(); } catch (e) {}
      setTimeout(() => window.renderUpgrade(), 1600);
    }, 4350);
  };
})();
