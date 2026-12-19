(function () {
  const CSS = `
    #upgrade { padding: 14px 0 40px; }
    .cb-upg-wrap { max-width: 960px; margin: 0 auto; }
    .cb-upg-top { display: grid; grid-template-columns: 1fr 240px 1fr; gap: 14px; align-items: stretch; }
    .cb-upg-box { background: #161b26; border: 1px solid #283142; border-radius: 10px; padding: 14px; display: flex; flex-direction: column; }
    .cb-upg-title { font-size: 12px; font-weight: 900; text-transform: uppercase; color: #cbd5e1; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; }
    .cb-upg-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; max-height: 280px; overflow-y: auto; }
    .cb-upg-card { background: #1c2230; border: 1px solid #2c364b; border-radius: 8px; padding: 8px; text-align: center; cursor: pointer; transition: .15s; }
    .cb-upg-card.sel { border-color: #22c55e; background: rgba(34,197,94,0.14); }
    .cb-upg-card img { width: 64px; height: 42px; object-fit: contain; display: block; margin: 0 auto 4px; }
    .cb-upg-card .em { font-size: 30px; line-height: 42px; }
    .cb-upg-card b { display: block; font-size: 11px; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cb-upg-card span { font-size: 11px; color: #f59e0b; font-weight: 800; }
    .cb-upg-center { background: #161b26; border: 1px solid #283142; border-radius: 10px; padding: 16px 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
    .cb-upg-ring { position: relative; width: 196px; height: 196px; border-radius: 50%; padding: 12px; background: conic-gradient(from 0deg, #22c55e 0deg, #eab308 calc(var(--deg, 0deg) * 0.55), #ef4444 var(--deg, 0deg), #262d3d var(--deg, 0deg), #262d3d 360deg); box-shadow: 0 0 28px rgba(0,0,0,0.6); }
    .cb-upg-ring.is-win { box-shadow: 0 0 28px rgba(34,197,94,0.55); }
    .cb-upg-ring.is-lose { box-shadow: 0 0 28px rgba(239,68,68,0.45); }
    .cb-upg-inner { width: 100%; height: 100%; border-radius: 50%; background: #111622; border: 1px solid #2e384d; display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .cb-upg-inner strong { font-size: 32px; font-weight: 900; color: #fff; line-height: 1; }
    .cb-upg-inner small { font-size: 10px; color: #8f9bb3; text-transform: uppercase; letter-spacing: 1px; margin-top: 6px; }
    .cb-upg-needle { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
    .cb-upg-needle::after { content: ""; position: absolute; top: -4px; left: 50%; transform: translateX(-50%); width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 15px solid #ffffff; filter: drop-shadow(0 2px 4px #000); }
    .cb-upg-btn { width: 100%; height: 42px; border-radius: 6px; border: 1px solid #ff7d59; background: linear-gradient(180deg, #eb643f 0%, #d44d28 100%); color: #fff; font-size: 13px; font-weight: 900; text-transform: uppercase; cursor: pointer; }
    .cb-upg-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    .cb-upg-bal { margin-top: 10px; padding-top: 10px; border-top: 1px solid #262f40; font-size: 12px; color: #cbd5e1; }
    .cb-upg-bal input { width: 100%; margin-top: 6px; accent-color: #f15a35; }
    @media (max-width: 760px) { .cb-upg-top { grid-template-columns: 1fr; } .cb-upg-center { order: -1; } }
  `;
  if (!document.getElementById('cbUpgInlineCss')) {
    const st = document.createElement('style');
    st.id = 'cbUpgInlineCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }
  let selInvId = null, selTarget = null, addBalance = 0, spinning = false, audioCtx = null;

  function tickSound() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.02);
      g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + 0.025);
    } catch (e) {}
  }

  function endSound(win) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const t = audioCtx.currentTime;
      const freqs = win ? new Array(523, 659, 784, 1046) : new Array(300, 210);
      freqs.forEach((f, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t + i * 0.07);
        g.gain.setValueAtTime(0.15, t + i * 0.07); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
        o.connect(g); g.connect(audioCtx.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.26);
      });
    } catch (e) {}
  }

  function getCatalogItems() {
    const map = new Map();
    const cases = (typeof window.__getLiveCases === 'function' ? window.__getLiveCases() : new Array());
    cases.forEach(c => {
      (c.items || new Array()).forEach(it => {
        const name = String(it[0] || ''), val = Number(it[2]) || 0;
        if (name && val >= 20 && !map.has(name)) {
          map.set(name, { name, emoji: it[1] || '🔫', value: val, color: it[3] || '#4b69ff', img: it[4] || '' });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.value - b.value);
  }

  function calcChance(stake, targetVal) {
    if (!stake || !targetVal || stake <= 0 || targetVal <= stake) return 0;
    let rtp = 75;
    let maxCap = 75;
    if (targetVal >= 10000) {
      rtp = 27;
      maxCap = 18;
    } else if (targetVal >= 5000) {
      rtp = 42;
      maxCap = 35;
    }
    return Math.max(0.5, Math.min(maxCap, Number(((stake / targetVal) * rtp).toFixed(2))));
  }

  window.cbUpgPickInv = function (id) { if (!spinning) { selInvId = (String(selInvId) === String(id)) ? null : id; window.renderUpgrade(); } };
  window.cbUpgPickTarget = function (idx) { if (!spinning) { selTarget = getCatalogItems()[idx] || null; window.renderUpgrade(); } };
  window.cbUpgSetAdd = function (v) { if (!spinning) { addBalance = Math.max(0, Math.floor(Number(v) || 0)); window.renderUpgrade(); } };
  window.renderUpgrade = function () {
    const root = document.getElementById('upgrade');
    if (!root) return;
    const st = window.state || { balance: 0, items: new Array() };
    const bal = Math.floor(Number(st.balance) || 0);
    if (addBalance > bal) addBalance = bal;

    const inv = Array.isArray(st.items) ? st.items : new Array();
    const invItem = inv.find(x => String(x.id) === String(selInvId)) || null;
    if (!invItem) selInvId = null;

    const stake = (invItem ? Number(invItem.value) || 0 : 0) + addBalance;
    const allTargets = getCatalogItems();
    const targets = allTargets.filter(x => x.value > Math.max(15, stake));
    if (!selTarget || !targets.some(t => t.name === selTarget.name)) selTarget = targets[0] || null;

    const chance = selTarget ? calcChance(stake, selTarget.value) : 0;
    const deg = Number(((chance / 100) * 360).toFixed(2));

    root.innerHTML = `
      <div class="cb-upg-wrap">
        <div class="cb-upg-top">
          <div class="cb-upg-box">
            <div class="cb-upg-title"><span>1. Ваши скины и баланс</span><b>Ставка: ${stake.toLocaleString('ru-RU')} ★</b></div>
            <div class="cb-upg-grid">
              ${inv.length ? inv.map(it => `
                <div class="cb-upg-card ${String(it.id) === String(selInvId) ? 'sel' : ''}" onclick="window.cbUpgPickInv('${it.id}')">
                  ${it.img ? `<img src="${it.img}" alt="">` : `<div class="em">${it.emoji || '🔫'}</div>`}
                  <b>${it.name}</b>
                  <span>${Math.floor(Number(it.value) || 0).toLocaleString('ru-RU')} ★</span>
                </div>
              `).join('') : '<div style="grid-column:1/-1;color:#64748b;font-size:12px;padding:12px 0;">Инвентарь пуст — используйте баланс звёзд ниже</div>'}
            </div>
            <div class="cb-upg-bal">
              <div style="display:flex;justify-content:space-between;"><span>Добавить с баланса:</span><b style="color:#f59e0b">${addBalance.toLocaleString('ru-RU')} / ${bal.toLocaleString('ru-RU')} ★</b></div>
              <input type="range" min="0" max="${bal}" step="5" value="${addBalance}" oninput="window.cbUpgSetAdd(this.value)">
            </div>
          </div>
          <div class="cb-upg-center">
            <div id="cbUpgRing" class="cb-upg-ring" style="--deg:${deg}deg">
              <div id="cbUpgNeedle" class="cb-upg-needle"></div>
              <div class="cb-upg-inner"><strong>${chance.toFixed(1)}%</strong><small>ШАНС АПГРЕЙДА</small></div>
            </div>
            <div style="font-size:11px;color:#94a3b8;text-align:center;">Цветной сектор — <b>Победа</b><br>Серый сектор — Проигрыш</div>
            <button id="cbUpgBtn" type="button" class="cb-upg-btn" ${chance <= 0 ? 'disabled' : ''} onclick="window.cbUpgRun()">Улучшить</button>
          </div>
          <div class="cb-upg-box">
            <div class="cb-upg-title"><span>2. Желаемый предмет</span><b>${selTarget ? selTarget.value.toLocaleString('ru-RU') + ' ★' : '—'}</b></div>
            <div class="cb-upg-grid">
              ${allTargets.map((it, idx) => {
                if (it.value <= Math.max(15, stake)) return '';
                const isSel = selTarget && selTarget.name === it.name;
                return `<div class="cb-upg-card ${isSel ? 'sel' : ''}" onclick="window.cbUpgPickTarget(${idx})">${it.img ? `<img src="${it.img}" alt="">` : `<div class="em">${it.emoji}</div>`}<b>${it.name}</b><span>${it.value.toLocaleString('ru-RU')} ★</span></div>`;
              }).join('') || '<div style="grid-column:1/-1;color:#64748b;font-size:12px;">Нет предметов дороже текущей ставки</div>'}
            </div>
          </div>
        </div>
      </div>`;
  };
  window.cbUpgRun = function () {
    if (spinning || !selTarget || !window.state) return;
    const invItem = (window.state.items || new Array()).find(x => String(x.id) === String(selInvId)) || null;
    const stake = (invItem ? Number(invItem.value) || 0 : 0) + addBalance;
    const chance = calcChance(stake, selTarget.value);
    if (chance <= 0) return;

    spinning = true;
    const btn = document.getElementById('cbUpgBtn');
    if (btn) btn.disabled = true;

    if (invItem) window.state.items = window.state.items.filter(x => String(x.id) !== String(invItem.id));
    if (addBalance > 0) window.state.balance = Math.max(0, (Number(window.state.balance) || 0) - addBalance);

    const winDeg = (chance / 100) * 360;
    const isWin = (Math.random() * 100) < chance;
    let stopDeg = isWin
      ? (Math.min(5, winDeg * 0.25) + Math.random() * Math.max(0.2, winDeg - Math.min(5, winDeg * 0.25) * 2))
      : (winDeg + Math.min(6, Math.max(2, 360 - winDeg) * 0.15) + Math.random() * Math.max(1, Math.max(2, 360 - winDeg) - Math.min(6, Math.max(2, 360 - winDeg) * 0.15) * 2));
    stopDeg = Number((((stopDeg % 360) + 360) % 360).toFixed(2));

    const needle = document.getElementById('cbUpgNeedle');
    const ring = document.getElementById('cbUpgRing');
    if (needle) {
      needle.style.transition = 'none';
      needle.style.transform = 'rotate(0deg)';
      void needle.offsetWidth;
      needle.style.transition = 'transform 4.1s cubic-bezier(0.08, 0.82, 0.14, 1)';
      needle.style.transform = 'rotate(' + (360 * 6 + stopDeg) + 'deg)';
    }

    let ticks = 0;
    function loop() {
      if (!spinning || ticks > 32) return;
      tickSound(); ticks++;
      setTimeout(loop, Math.round(55 + Math.pow(ticks / 32, 2.2) * 230));
    }
    loop();

    setTimeout(() => {
      spinning = false;
      endSound(isWin);
      if (ring) ring.classList.add(isWin ? 'is-win' : 'is-lose');
      if (isWin) {
        const won = { ...selTarget, id: Date.now() + Math.random() };
        window.state.items.unshift(won);
        selInvId = won.id;
        if (typeof window.showToast === 'function') window.showToast('ПОБЕДА! Получен: ' + selTarget.name);
      } else {
        selInvId = null;
        if (typeof window.showToast === 'function') window.showToast('ПРОИГРЫШ! Стрелка остановилась на сером.');
      }
      addBalance = 0;
      try { if (typeof window.save === 'function') window.save(); } catch (e) {}
      try { if (typeof window.renderInventory === 'function') window.renderInventory(); } catch (e) {}
      setTimeout(() => window.renderUpgrade(), 1500);
    }, 4250);
  };

  document.addEventListener('click', e => { if (e.target.closest('[data-page="upgrade"], [data-menu-page="upgrade"]')) setTimeout(window.renderUpgrade, 20); });
  document.addEventListener('DOMContentLoaded', () => setTimeout(window.renderUpgrade, 300));
})();
