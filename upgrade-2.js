(function () {
  const CSS = `
    #upgrade { padding: 10px 0 44px; color: #e9ecf3; font-family: Arial, Helvetica, sans-serif; }
    .cb2-wrap { max-width: 720px; margin: 0 auto; }
    .cb2-head { font-size: 18px; font-weight: 900; text-transform: uppercase; letter-spacing: .4px; color: #fff; margin: 4px 0 10px; }
    .cb2-tools { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
    .cb2-tool-btn { width: 32px; height: 32px; border-radius: 50%; background: #1e2330; border: 1px solid #30384a; color: #aeb6c7; display: grid; place-items: center; padding: 0; cursor: pointer; font-size: 15px; }
    .cb2-tool-btn.active { color: #f59e0b; border-color: #f59e0b; background: rgba(245,158,11,0.14); }
    .cb2-banner { padding: 10px 12px; border-radius: 6px; font-size: 12px; font-weight: 800; margin-bottom: 12px; display: none; }
    .cb2-banner.on { display: block; background: rgba(234,88,12,0.18); border: 1px solid #ea580c; color: #fdba74; }
    .cb2-banner.off { display: block; background: rgba(22,163,74,0.18); border: 1px solid #16a34a; color: #86efac; }
    .cb2-dial-zone { display: flex; flex-direction: column; align-items: center; padding: 8px 0 14px; }
    .cb2-ring { position: relative; width: 226px; height: 226px; border-radius: 50%; padding: 13px; background: conic-gradient(from 0deg, #22c55e 0deg, #eab308 calc(var(--deg, 0deg) * 0.55), #ef4444 var(--deg, 0deg), #232937 var(--deg, 0deg), #232937 360deg); box-shadow: inset 0 0 18px #000a, 0 10px 30px #0008; }
    .cb2-ring.win { box-shadow: 0 0 32px rgba(34,197,94,0.65); }
    .cb2-ring.lose { box-shadow: 0 0 32px rgba(239,68,68,0.55); }
    .cb2-inner { position: relative; width: 100%; height: 100%; border-radius: 50%; background: radial-gradient(circle at 50% 45%, #1f2634 0%, #131722 72%); border: 2px solid #2e3748; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; }
    .cb2-soldier { position: absolute; width: 112px; height: 112px; opacity: 0.22; pointer-events: none; }
    .cb2-pct { position: relative; z-index: 2; font-size: 30px; font-weight: 900; color: #fff; text-shadow: 0 2px 6px #000; }
    .cb2-lbl { position: absolute; font-size: 10px; font-weight: 900; color: #7c879c; z-index: 2; }
    .cb2-lbl.t { top: 8px; color: #22c55e; }
    .cb2-lbl.b { bottom: 8px; color: #ef4444; }
    .cb2-lbl.l { left: 10px; }
    .cb2-lbl.r { right: 10px; }
    .cb2-needle { position: absolute; inset: -4px; pointer-events: none; z-index: 6; }
    .cb2-needle::after { content: ""; position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 15px solid #ffffff; filter: drop-shadow(0 2px 4px #000); }
    .cb2-go { width: 220px; height: 44px; margin-top: 14px; border-radius: 6px; border: 1px solid #3c465b; background: #262d3d; color: #cbd5e1; font-size: 14px; font-weight: 900; letter-spacing: .6px; text-transform: uppercase; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .cb2-go.ready { border-color: #ff7d59; background: linear-gradient(180deg, #eb643f 0%, #d44d28 100%); color: #fff; box-shadow: 0 6px 20px rgba(235,100,63,0.35); }
    .cb2-go:disabled { opacity: 0.5; cursor: not-allowed; }
    .cb2-presets { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin: 14px 0; }
    .cb2-presets button { height: 36px; padding: 0; border-radius: 5px; background: #1e2433; border: 1px solid #2e374b; color: #cbd5e1; font-size: 12px; font-weight: 800; cursor: pointer; }
    .cb2-presets button.active { background: #333c4f; border-color: #f15a35; color: #fff; }
    .cb2-slots { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .cb2-slot { background: #171c28; border: 1px solid #293245; border-radius: 8px; min-height: 126px; padding: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; position: relative; }
    .cb2-slot-title { font-size: 12px; font-weight: 800; color: #9aa5b8; line-height: 1.3; margin-bottom: 8px; }
    .cb2-slot-sil { width: 88px; height: 34px; opacity: 0.25; }
    .cb2-slot-items { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; width: 100%; }
    .cb2-mini { background: #212838; border: 1px solid #354159; border-radius: 6px; padding: 4px 6px; font-size: 10px; color: #fff; display: flex; align-items: center; gap: 4px; cursor: pointer; }
    .cb2-mini img { width: 26px; height: 18px; object-fit: contain; }
    .cb2-bal-row { display: flex; align-items: center; gap: 10px; background: #171c28; border: 1px solid #293245; border-radius: 8px; padding: 10px 12px; margin-bottom: 14px; font-size: 12px; }
    .cb2-bal-row input { flex: 1; accent-color: #e2e8f0; }
    .cb2-tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 2px solid #262e3f; margin-bottom: 12px; }
    .cb2-tab { background: transparent; border: 0; border-bottom: 2px solid transparent; margin-bottom: -2px; padding: 10px; color: #8c96aa; font-size: 13px; font-weight: 800; cursor: pointer; }
    .cb2-tab.active { color: #fff; border-bottom-color: #e2e8f0; }
    .cb2-filter-bar { display: flex; gap: 6px; margin-bottom: 12px; flex-wrap: wrap; }
    .cb2-filter-bar select, .cb2-filter-bar input { height: 36px; background: #1a202e; border: 1px solid #2e374a; border-radius: 5px; color: #fff; padding: 0 8px; font-size: 12px; }
    .cb2-filter-bar select { width: 96px; }
    .cb2-filter-bar input { width: 76px; flex: 1; min-width: 65px; }
    .cb2-search-btn { width: 38px; height: 36px; border-radius: 5px; background: #262f42; border: 1px solid #38445e; color: #fff; padding: 0; display: grid; place-items: center; }
    .cb2-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; max-height: 340px; overflow-y: auto; }
    .cb2-card { background: #191f2d; border: 1px solid #2b3448; border-radius: 7px; padding: 8px; text-align: center; cursor: pointer; }
    .cb2-card.sel { border-color: #22c55e; background: rgba(34,197,94,0.14); }
    .cb2-card img { width: 74px; height: 46px; object-fit: contain; display: block; margin: 0 auto 4px; }
    .cb2-card .em { font-size: 32px; line-height: 46px; }
    .cb2-card b { display: block; font-size: 11px; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cb2-card span { font-size: 11px; color: #f59e0b; font-weight: 800; }
    .cb2-empty { background: #171c28; border: 1px solid #293245; border-radius: 8px; padding: 24px 14px; text-align: center; color: #8c96aa; font-size: 13px; }
    .cb2-empty button { margin-top: 12px; background: transparent; border: 1px solid #f15a35; color: #fff; padding: 10px 18px; border-radius: 5px; font-size: 12px; font-weight: 900; }
  `;
  if (!document.getElementById('cb2UpgStyle')) {
    const s = document.createElement('style');
    s.id = 'cb2UpgStyle';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  let selInvIds = new Array();
  let selTarget = null;
  let addBalance = 0;
  let activeTab = 'my';
  let fastSpin = false;
  let soundOn = true;
  let bannerMsg = '';
  let bannerType = '';
  let sortMode = 'price';
  let priceFrom = '';
  let priceTo = '';
  let spinning = false;
  let audioCtx = null;

  function playTick() {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(640, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.02);
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.025);
    } catch (e) {}
  }

  function playEnd(win) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      const freqs = win ? new Array(523, 659, 784, 1046) : new Array(290, 200);
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t + i * 0.07);
        g.gain.setValueAtTime(0.16, t + i * 0.07); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
        o.connect(g); g.connect(audioCtx.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.26);
      });
    } catch (e) {}
  }

  function getAllSkins() {
    const map = new Map();
    const list = (typeof window.__getLiveCases === 'function' ? window.__getLiveCases() : new Array());
    list.forEach(c => {
      (c.items || new Array()).forEach(it => {
        const name = String(it[0] || ''), val = Number(it[2]) || 0;
        if (name && val >= 20 && !map.has(name)) {
          map.set(name, { name, emoji: it[1] || '🔫', value: val, color: it[3] || '#4b69ff', img: it[4] || '' });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.value - b.value);
  }

  // Математика строго в пользу владельца (RTP 74%, на 5000+ RTP 40% макс 32%, на 10000+ RTP 25% макс 16%)
  function calcChance(stake, targetVal) {
    if (!stake || !targetVal || stake <= 0 || targetVal <= stake) return 0;
    let rtp = 74, cap = 75;
    if (targetVal >= 10000) { rtp = 25; cap = 16; }
    else if (targetVal >= 5000) { rtp = 40; cap = 32; }
    return Math.max(0.5, Math.min(cap, Number(((stake / targetVal) * rtp).toFixed(2))));
  }

  function getStake() {
    const inv = (window.state && Array.isArray(window.state.items)) ? window.state.items : new Array();
    selInvIds = selInvIds.filter(id => inv.some(x => String(x.id) === String(id)));
    const itemsSum = selInvIds.reduce((sum, id) => {
      const f = inv.find(x => String(x.id) === String(id));
      return sum + (f ? Number(f.value) || 0 : 0);
    }, 0);
    return itemsSum + addBalance;
  }

  window.cb2ToggleFast = function () {
    fastSpin = !fastSpin;
    bannerType = fastSpin ? 'on' : 'off';
    bannerMsg = fastSpin ? 'Быстрая прокрутка включена на текущую сессию' : 'Быстрая прокрутка отключена';
    window.renderUpgrade();
  };

  window.cb2ToggleSound = function () {
    soundOn = !soundOn;
    window.renderUpgrade();
  };

  window.cb2Info = function () {
    bannerType = 'off';
    bannerMsg = 'Выберите до 6 предметов или добавьте баланс ★. Цветной сектор — Победа, серый — Проигрыш.';
    window.renderUpgrade();
  };

  window.cb2Tab = function (t) { activeTab = t; window.renderUpgrade(); };

  window.cb2ToggleInv = function (id) {
    if (spinning) return;
    const s = String(id);
    if (selInvIds.includes(s)) selInvIds = selInvIds.filter(x => x !== s);
    else if (selInvIds.length < 6) selInvIds.push(s);
    else if (typeof window.showToast === 'function') window.showToast('Максимум 6 предметов за один апгрейд');
    window.renderUpgrade();
  };

  window.cb2PickTargetByName = function (encName) {
    if (spinning) return;
    const name = decodeURIComponent(encName);
    selTarget = getAllSkins().find(x => x.name === name) || null;
    window.renderUpgrade();
  };

  window.cb2Preset = function (mode) {
    if (spinning) return;
    const stake = getStake();
    if (stake <= 0) {
      if (typeof window.showToast === 'function') window.showToast('Сначала выберите предмет или добавьте баланс ★');
      return;
    }
    const skins = getAllSkins().filter(x => x.value > stake);
    if (!skins.length) return;
    if (mode === 'rnd') {
      selTarget = skins[Math.floor(Math.random() * skins.length)];
    } else if (String(mode).startsWith('x')) {
      const mult = Number(String(mode).slice(1));
      const ideal = stake * mult;
      selTarget = skins.reduce((best, cur) => Math.abs(cur.value - ideal) < Math.abs(best.value - ideal) ? cur : best, skins[0]);
    } else {
      const pct = Number(mode);
      selTarget = skins.reduce((best, cur) => Math.abs(calcChance(stake, cur.value) - pct) < Math.abs(calcChance(stake, best.value) - pct) ? cur : best, skins[0]);
    }
    activeTab = 'want';
    window.renderUpgrade();
  };
  window.cb2UpdateFilter = function () {
    sortMode = document.getElementById('cb2Sort')?.value || 'price';
    priceFrom = document.getElementById('cb2From')?.value || '';
    priceTo = document.getElementById('cb2To')?.value || '';
    window.renderUpgrade();
  };

  window.cb2SetBal = function (val) {
    if (spinning) return;
    addBalance = Math.max(0, Math.floor(Number(val) || 0));
    window.renderUpgrade();
  };

  window.renderUpgrade = function () {
    const root = document.getElementById('upgrade');
    if (!root) return;
    const st = window.state || { balance: 0, items: new Array() };
    const bal = Math.floor(Number(st.balance) || 0);
    if (addBalance > bal) addBalance = bal;

    const inv = Array.isArray(st.items) ? st.items : new Array();
    const stake = getStake();
    const selectedItems = selInvIds.map(id => inv.find(x => String(x.id) === String(id))).filter(Boolean);
    const invTotalVal = inv.reduce((s, x) => s + (Number(x.value) || 0), 0);

    if (selTarget && selTarget.value <= stake) selTarget = null;
    const chance = selTarget ? calcChance(stake, selTarget.value) : 0;
    const deg = Number(((chance / 100) * 360).toFixed(2));

    let wantList = getAllSkins().filter(x => x.value > Math.max(15, stake));
    if (priceFrom !== '') wantList = wantList.filter(x => x.value >= Number(priceFrom));
    if (priceTo !== '') wantList = wantList.filter(x => x.value <= Number(priceTo));
    if (sortMode === 'name') wantList.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    else wantList.sort((a, b) => a.value - b.value);

    const rifleSvg = '<svg class="cb2-slot-sil" viewBox="0 0 120 40" fill="none"><path d="M6 25h18l6-6h36l8-5h22v6h16v4H96l-6 5H68l-4 7h-8l2-7H34l-8 6H8z" fill="#94a3b8"/></svg>';
    const soldierSvg = '<svg class="cb2-soldier" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="24" r="11" fill="#94a3b8"/><path d="M32 42c4-5 32-5 36 0l6 28H60l-3 24H43l-3-24H26l6-28z" fill="#94a3b8"/><path d="M22 50l58-12 3 6-58 12z" fill="#cbd5e1"/></svg>';

    root.innerHTML = `
      <div class="cb2-wrap">
        <div class="cb2-head">МОДЕРНИЗАЦИЯ ОРУЖИЯ 2.0</div>
        <div class="cb2-tools">
          <button type="button" class="cb2-tool-btn" onclick="window.cb2Info()" title="Информация">ⓘ</button>
          <button type="button" class="cb2-tool-btn" onclick="window.cb2Info()" title="Настройки">⚙</button>
          <button type="button" class="cb2-tool-btn ${soundOn ? 'active' : ''}" onclick="window.cb2ToggleSound()" title="Звук">${soundOn ? '🔊' : '🔇'}</button>
          <button type="button" class="cb2-tool-btn ${fastSpin ? 'active' : ''}" onclick="window.cb2ToggleFast()" title="Быстрая прокрутка">⚡</button>
        </div>
        ${bannerMsg ? `<div class="cb2-banner ${bannerType}">${bannerMsg}</div>` : ''}

        <div class="cb2-dial-zone">
          <div id="cb2Ring" class="cb2-ring" style="--deg:${deg}deg">
            <div id="cb2Needle" class="cb2-needle"></div>
            <div class="cb2-inner">
              ${soldierSvg}
              <span class="cb2-lbl t">100%</span>
              <span class="cb2-lbl l">50%</span>
              <span class="cb2-lbl r">50%</span>
              <span class="cb2-lbl b">0%</span>
              <div class="cb2-pct">${chance.toFixed(1)}%</div>
            </div>
          </div>
          <button id="cb2GoBtn" type="button" class="cb2-go ${chance > 0 ? 'ready' : ''}" ${chance <= 0 ? 'disabled' : ''} onclick="window.cb2Run()">
            <span>︽</span> ПРОКАЧАТЬ
          </button>
        </div>

        <div class="cb2-presets">
          <button type="button" onclick="window.cb2Preset('x2')">x2</button>
          <button type="button" onclick="window.cb2Preset('x5')">x5</button>
          <button type="button" onclick="window.cb2Preset('x10')">x10</button>
          <button type="button" onclick="window.cb2Preset(30)">30%</button>
          <button type="button" onclick="window.cb2Preset(50)">50%</button>
          <button type="button" onclick="window.cb2Preset(75)">75%</button>
          <button type="button" onclick="window.cb2Preset('rnd')">🔀</button>
        </div>

        <div class="cb2-slots">
          <div class="cb2-slot">
            <div class="cb2-slot-title">Выберите до 6-ти<br>предметов на апгрейд</div>
            ${selectedItems.length ? `
              <div class="cb2-slot-items">
                ${selectedItems.map(it => `<div class="cb2-mini" onclick="window.cb2ToggleInv('${it.id}')">${it.img ? `<img src="${it.img}">` : it.emoji}<span>${Math.floor(it.value)} ★</span></div>`).join('')}
              </div>
              <div style="font-size:11px;color:#f59e0b;font-weight:800;margin-top:6px;">Ставка: ${stake.toLocaleString('ru-RU')} ★</div>
            ` : rifleSvg}
          </div>

          <div class="cb2-slot">
            <div class="cb2-slot-title">Выберите оружие,<br>которое хотите получить</div>
            ${selTarget ? `
              ${selTarget.img ? `<img src="${selTarget.img}" style="width:86px;height:50px;object-fit:contain;">` : `<div style="font-size:34px;">${selTarget.emoji}</div>`}
              <b style="font-size:11px;color:#fff;margin-top:4px;">${selTarget.name}</b>
              <span style="font-size:11px;color:#22c55e;font-weight:800;">${selTarget.value.toLocaleString('ru-RU')} ★</span>
            ` : rifleSvg}
          </div>
        </div>

        <div class="cb2-bal-row">
          <span style="color:#9aa5b8;white-space:nowrap;">Добавить<br>баланс:</span>
          <input type="range" min="0" max="${bal}" step="5" value="${addBalance}" oninput="window.cb2SetBal(this.value)">
          <b style="color:#fff;white-space:nowrap;">${addBalance.toFixed(1)} ★</b>
        </div>

        <div class="cb2-tabs">
          <button type="button" class="cb2-tab ${activeTab === 'my' ? 'active' : ''}" onclick="window.cb2Tab('my')">Мои предметы</button>
          <button type="button" class="cb2-tab ${activeTab === 'want' ? 'active' : ''}" onclick="window.cb2Tab('want')">Желаемые предметы</button>
        </div>

        ${activeTab === 'my' ? `
          <div style="font-size:12px;color:#9aa5b8;margin-bottom:10px;">Мои предметы (${inv.length} шт на ${Math.floor(invTotalVal).toLocaleString('ru-RU')} ★)</div>
          ${inv.length ? `
            <div class="cb2-grid">
              ${inv.map(it => {
                const isSel = selInvIds.includes(String(it.id));
                return `<div class="cb2-card ${isSel ? 'sel' : ''}" onclick="window.cb2ToggleInv('${it.id}')">${it.img ? `<img src="${it.img}">` : `<div class="em">${it.emoji || '🔫'}</div>`}<b>${it.name}</b><span>${Math.floor(Number(it.value) || 0).toLocaleString('ru-RU')} ★</span></div>`;
              }).join('')}
            </div>
          ` : `
            <div class="cb2-empty">
              <div>НЕТ ДОСТУПНЫХ ПРЕДМЕТОВ ДЛЯ АПГРЕЙДА</div>
              <button type="button" onclick="document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='cases'));window.scrollTo({top:0,behavior:'smooth'})">ОТКРОЙТЕ ЛЮБОЙ КЕЙС</button>
            </div>
          `}
        ` : `
          <div class="cb2-filter-bar">
            <select id="cb2Sort" onchange="window.cb2UpdateFilter()">
              <option value="price" ${sortMode === 'price' ? 'selected' : ''}>Цена</option>
              <option value="name" ${sortMode === 'name' ? 'selected' : ''}>Название</option>
            </select>
            <input type="number" id="cb2From" placeholder="от ★" value="${priceFrom}">
            <input type="number" id="cb2To" placeholder="до ★" value="${priceTo}">
            <button type="button" class="cb2-search-btn" onclick="window.cb2UpdateFilter()">🔍</button>
          </div>
          <div class="cb2-grid">
            ${wantList.slice(0, 80).map(it => {
              const isSel = selTarget && selTarget.name === it.name;
              return `<div class="cb2-card ${isSel ? 'sel' : ''}" onclick="window.cb2PickTargetByName('${encodeURIComponent(it.name)}')">${it.img ? `<img src="${it.img}">` : `<div class="em">${it.emoji}</div>`}<b>${it.name}</b><span>${it.value.toLocaleString('ru-RU')} ★</span></div>`;
            }).join('') || '<div style="grid-column:1/-1;color:#64748b;font-size:12px;text-align:center;padding:16px;">Предметы не найдены</div>'}
          </div>
        `}
      </div>
    `;
  };
  window.cb2Run = function () {
    if (spinning || !selTarget || !window.state) return;
    const stake = getStake();
    const chance = calcChance(stake, selTarget.value);
    if (chance <= 0) return;

    spinning = true;
    const btn = document.getElementById('cb2GoBtn');
    if (btn) btn.disabled = true;

    // Списываем выбранные предметы (до 6 шт) и добавленный баланс ★
    window.state.items = (window.state.items || new Array()).filter(x => !selInvIds.includes(String(x.id)));
    if (addBalance > 0) window.state.balance = Math.max(0, (Number(window.state.balance) || 0) - addBalance);

    const fmtBal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    ['balance', 'invBalance', 'playerMenuBalance'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = fmtBal;
    });

    // Цветной сектор (зелёный -> жёлтый -> красный) строго от 0° (верх) до winDeg; серый = от winDeg до 360°
    const winDeg = (chance / 100) * 360;
    const houseEdgeChance = chance <= 15 ? chance * 0.30 : (chance <= 50 ? chance * 0.42 : chance * 0.55);
    const isWin = (Math.random() * 100) < houseEdgeChance;

    let stopDeg;
    if (isWin) {
      const pad = Math.min(5, winDeg * 0.25);
      stopDeg = pad + Math.random() * Math.max(0.2, winDeg - pad * 2);
    } else {
      const loseSpan = Math.max(2, 360 - winDeg);
      const pad = Math.min(6, loseSpan * 0.15);
      stopDeg = winDeg + pad + Math.random() * Math.max(1, loseSpan - pad * 2);
    }
    stopDeg = Number((((stopDeg % 360) + 360) % 360).toFixed(2));

    const durMs = fastSpin ? 1200 : 4100;
    const turns = fastSpin ? 3 : 6;
    const totalRotate = turns * 360 + stopDeg;

    const needle = document.getElementById('cb2Needle');
    const ring = document.getElementById('cb2Ring');
    if (needle) {
      needle.style.transition = 'none';
      needle.style.transform = 'rotate(0deg)';
      void needle.offsetWidth;
      needle.style.transition = 'transform ' + durMs + 'ms cubic-bezier(0.08, 0.82, 0.14, 1)';
      needle.style.transform = 'rotate(' + totalRotate + 'deg)';
    }

    let ticks = 0;
    const maxTicks = fastSpin ? 14 : 32;
    function tickLoop() {
      if (!spinning || ticks > maxTicks) return;
      playTick(); ticks++;
      const stepDelay = fastSpin
        ? Math.round(45 + (ticks / maxTicks) * 80)
        : Math.round(55 + Math.pow(ticks / maxTicks, 2.2) * 230);
      setTimeout(tickLoop, stepDelay);
    }
    tickLoop();

    setTimeout(() => {
      spinning = false;
      playEnd(isWin);
      if (ring) ring.classList.add(isWin ? 'win' : 'lose');

      if (isWin) {
        const won = { ...selTarget, id: Date.now() + Math.random() };
        window.state.items.unshift(won);
        selInvIds = new Array(String(won.id));
        if (typeof window.showToast === 'function') window.showToast('ПОБЕДА! Получен скин: ' + selTarget.name);
        if (typeof window.pgLogAction === 'function') window.pgLogAction('АПГРЕЙД', '✅ УСПЕХ (шанс ' + chance.toFixed(1) + '%): ставка ' + Math.round(stake) + ' ★ → получил «' + selTarget.name + '» (' + Math.round(selTarget.value) + ' ★)', selTarget.value);
      } else {
        selInvIds = new Array();
        if (typeof window.showToast === 'function') window.showToast('ПРОИГРЫШ! Стрелка остановилась на сером.');
        if (typeof window.pgLogAction === 'function') window.pgLogAction('АПГРЕЙД', '❌ НЕУДАЧА (шанс ' + chance.toFixed(1) + '%): сгорела ставка ' + Math.round(stake) + ' ★ (цель: «' + selTarget.name + '» за ' + Math.round(selTarget.value) + ' ★)', -Math.round(stake));
      }

      addBalance = 0;
      try { if (typeof window.save === 'function') window.save(); } catch (e) {}
      try { if (typeof window.renderInventory === 'function') window.renderInventory(); } catch (e) {}
      setTimeout(() => window.renderUpgrade(), 1500);
    }, durMs + 150);
  };

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-page="upgrade"], [data-menu-page="upgrade"]')) {
      setTimeout(window.renderUpgrade, 20);
    }
  });
  document.addEventListener('DOMContentLoaded', () => setTimeout(window.renderUpgrade, 250));
})();
