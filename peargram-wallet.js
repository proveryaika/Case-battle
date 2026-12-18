(function () {
  const OWNER_USERNAME = 'anonim';
  const RING_STARS = 100;
  const RING_CREDIT = 85;
  const WITHDRAW_FEE_PCT = 20;
  const MAX_STARS_24H = 30000;

  function getPgUser() {
    const wa = window.Telegram && window.Telegram.WebApp;
    if (wa) {
      try { wa.ready(); wa.expand(); } catch (e) {}
      if (wa.initDataUnsafe && wa.initDataUnsafe.user) {
        const u = wa.initDataUnsafe.user;
        return {
          id: String(u.id),
          username: u.username ? String(u.username).replace(/^@/, '') : '',
          first_name: u.first_name || 'Игрок'
        };
      }
    }
    let guestId = localStorage.getItem('pg_device_uid');
    if (!guestId) {
      guestId = 'pg_' + Math.random().toString(36).slice(2, 11);
      localStorage.setItem('pg_device_uid', guestId);
    }
    return { id: guestId, username: '', first_name: 'Игрок PearGram' };
  }

  window.PG_USER = getPgUser();
  window.PG_IS_OWNER = (window.PG_USER.username.toLowerCase() === OWNER_USERNAME.toLowerCase()) || (String(window.PG_USER.id) === '1780243353');

  async function sbReq(path, opts) {
    const url = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co";
    const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    let res;
    try {
      res = await fetch(url + '/rest/v1/' + path, {
        ...opts,
        signal: ctrl.signal,
        headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(opts && opts.headers ? opts.headers : {})
      }
    });
    } catch (e) { return null; } finally { clearTimeout(timer); }
    if (!res || !res.ok) return null;
    return res.json();
  }

  function refreshStarsText() {
    if (!window.state) return;
    const fmtVal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    ['balance', 'invBalance', 'playerMenuBalance'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = fmtVal;
    });
  }
  window.pgSyncWallet = async function (pushLocal) {
    const u = window.PG_USER;
    if (!u || !window.state) return;
    let rows = await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id) + '&select=*');
    if ((!Array.isArray(rows) || !rows.length) && u.username) {
      rows = await sbReq('pg_wallets?username=ilike.' + encodeURIComponent(u.username) + '&select=*');
    }
    if (Array.isArray(rows) && rows.length) {
      const w = rows[0];
      if (!pushLocal) {
        const dbBal = Number(w.balance) || 0;
        if (dbBal !== Number(window.state.balance)) {
          window.state.balance = dbBal;
          refreshStarsText();
        }
        if (Array.isArray(w.items) && !window.state.items?.length && w.items.length) {
          window.state.items = w.items;
        }
        if ((u.username && w.username !== u.username) || (u.first_name && w.first_name !== u.first_name)) {
          sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(w.pg_id), {
            method: 'PATCH',
            body: JSON.stringify({ username: u.username || w.username, first_name: u.first_name || w.first_name })
          });
        }
      } else {
        await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id), {
          method: 'PATCH',
          body: JSON.stringify({
            username: u.username,
            first_name: u.first_name,
            balance: Number(window.state.balance) || 0,
            items: window.state.items || [],
            updated_at: new Date().toISOString()
          })
        });
      }
    } else {
      await sbReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({
          pg_id: u.id,
          username: u.username,
          first_name: u.first_name,
          balance: Number(window.state.balance) || 0,
          items: window.state.items || []
        })
      });
    }
    refreshStarsText();
  };

  let activeTab = 'deposit';

  window.updatePgWithdrawCalc = function () {
    const rings = Math.floor(Number(document.getElementById('pgWithdrawRings')?.value) || 0);
    const box = document.getElementById('pgWithdrawPreview');
    if (!box) return;
    if (rings < 2) {
      box.innerHTML = 'Минимум для вывода: <b>2 кольца</b> (с учётом комиссии 20%)';
      return;
    }
    const netRings = Math.floor(rings * (100 - WITHDRAW_FEE_PCT) / 100);
    const feeRings = rings - netRings;
    const cost = rings * RING_CREDIT;
    box.innerHTML = `Списание: <b>${cost.toLocaleString('ru-RU')} ★</b> • Комиссия 20%: <b>-${feeRings} кол.</b><br>Вы получите в PearGram: <b style="color:#22c55e">${netRings} колец (${(netRings * RING_STARS).toLocaleString('ru-RU')} ★)</b>`;
  };
  window.openPgWallet = function (tab) {
    if (tab) activeTab = tab;
    let back = document.getElementById('pgWalletModal');
    if (!back) {
      back = document.createElement('div');
      back.id = 'pgWalletModal';
      back.className = 'pg-wallet-back';
      back.onclick = function (e) { if (e.target === back) back.classList.remove('open'); };
      document.body.appendChild(back);
    }
    const u = window.PG_USER;
    const bal = Math.floor(Number(window.state && window.state.balance) || 0);
    const maxRingsByBal = Math.floor(bal / RING_CREDIT);

    back.innerHTML = `
      <div class="pg-wallet-box">
        <div class="pg-wallet-head">
          <h2>Баланс звёзд ★</h2>
          <button type="button" class="pg-wallet-close" onclick="document.getElementById('pgWalletModal').classList.remove('open')">✕</button>
        </div>
        <div class="pg-user-pill">ID: ${u.id}${u.username ? ' (@' + u.username + ')' : ''} • На счёте: ${bal.toLocaleString('ru-RU')} ★</div>
        <div class="pg-wallet-tabs">
          <button type="button" class="${activeTab === 'deposit' ? 'active' : ''}" onclick="window.openPgWallet('deposit')">Пополнить ★</button>
          <button type="button" class="${activeTab === 'withdraw' ? 'active' : ''}" onclick="window.openPgWallet('withdraw')">Вывести ★</button>
        </div>
        ${activeTab === 'deposit' ? `
          <div class="pg-wallet-card">
            <div class="pg-wallet-note">1. Отправьте подарок <b>Кольцо (${RING_STARS} ★)</b> на официальный аккаунт владельца в PearGram:</div>
            <div class="pg-owner-row">
              <b>@${OWNER_USERNAME}</b>
              <button type="button" class="pg-copy-btn" onclick="navigator.clipboard?.writeText('@${OWNER_USERNAME}'); window.showToast && window.showToast('Скопировано: @${OWNER_USERNAME}')">Копировать</button>
            </div>
            <div class="pg-wallet-note">2. Бот автоматически принимает подарок и зачисляет <b>${RING_CREDIT} ★</b> за каждое кольцо на ваш баланс.</div>
          </div>
          <button type="button" class="pg-wallet-submit" onclick="window.pgCheckDeposit()">Обновить баланс</button>
        ` : `
          <div class="pg-wallet-card">
            <div class="pg-wallet-note">Курс: <b>1 кольцо = ${RING_CREDIT} ★</b> • Комиссия вывода: <b>${WITHDRAW_FEE_PCT}%</b> (удерживается в кольцах).<br>Доступно: <b>${maxRingsByBal} колец</b> • Лимит: <b>30 000 ★ / 24 ч</b>.</div>
            <input type="number" id="pgWithdrawRings" class="pg-wallet-input" min="2" max="300" placeholder="Количество колец (от 2 до 300)" oninput="window.updatePgWithdrawCalc()">
            <div class="pg-wallet-note" id="pgWithdrawPreview">Минимум для вывода: <b>2 кольца</b> (с учётом комиссии 20%)</div>
          </div>
          <button type="button" class="pg-wallet-submit" onclick="window.pgSubmitWithdraw()">Вывести кольца</button>
        `}
      </div>
    `;
    back.classList.add('open');
  };

  window.pgCheckDeposit = async function () {
    await window.pgSyncWallet(false);
    if (typeof window.showToast === 'function') window.showToast('Баланс: ' + Math.floor(Number(window.state && window.state.balance) || 0).toLocaleString('ru-RU') + ' ★');
    window.openPgWallet('deposit');
  };

  window.pgSubmitWithdraw = async function () {
    const u = window.PG_USER;
    if (!u.username) {
      if (typeof window.showToast === 'function') window.showToast('Установите @username в PearGram для получения колец!');
      return;
    }
    const rings = Math.floor(Number(document.getElementById('pgWithdrawRings')?.value) || 0);
    if (rings < 2 || rings > 300) {
      if (typeof window.showToast === 'function') window.showToast('Укажите от 2 до 300 колец');
      return;
    }
    const netRings = Math.floor(rings * (100 - WITHDRAW_FEE_PCT) / 100);
    const starsOut = netRings * RING_STARS;
    const cost = rings * RING_CREDIT;
    const curBal = Number(window.state && window.state.balance) || 0;
    if (curBal < cost) {
      if (typeof window.showToast === 'function') window.showToast('Недостаточно звёзд! Нужно ' + cost.toLocaleString('ru-RU') + ' ★');
      return;
    }

    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const recent = await sbReq('pg_withdrawals?pg_id=eq.' + encodeURIComponent(u.id) + '&created_at=gte.' + encodeURIComponent(since) + '&select=stars_amount');
    const usedStars = Array.isArray(recent) ? recent.reduce((s, r) => s + (Number(r.stars_amount) || 0), 0) : 0;
    if (usedStars + starsOut > MAX_STARS_24H) {
      const leftStars = Math.max(0, MAX_STARS_24H - usedStars);
      if (typeof window.showToast === 'function') window.showToast('Превышен лимит 30 000 ★ / 24 ч! Остаток: ' + leftStars.toLocaleString('ru-RU') + ' ★');
      return;
    }

    window.state.balance = Math.max(0, curBal - cost);
    await window.pgSyncWallet(true);
    await sbReq('pg_withdrawals', {
      method: 'POST',
      body: JSON.stringify({
        pg_id: u.id,
        username: u.username,
        stars_amount: starsOut,
        rings_count: netRings,
        rub_spent: cost,
        status: 'pending'
      })
    });
    if (typeof window.showToast === 'function') {
      window.showToast('Заявка создана! С учётом комиссии 20% вам придёт ' + netRings + ' колец (' + starsOut + ' ★) от @' + OWNER_USERNAME);
    }
    document.getElementById('pgWalletModal')?.classList.remove('open');
  };
  function bindWalletAndSync() {
    const u = window.PG_USER;
    const nameEl = document.getElementById('playerMenuName');
    if (nameEl && u) nameEl.textContent = u.username || u.first_name || 'Игрок';
    refreshStarsText();

    const wBtn = document.querySelector('.player-wallet');
    if (wBtn && !wBtn.dataset.pgBound) {
      wBtn.dataset.pgBound = '1';
      wBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.closePlayerMenu === 'function') window.closePlayerMenu();
        window.openPgWallet('deposit');
      }, true);
    }

    setInterval(bindWalletAndSync, 700);
  setInterval(function () { window.pgSyncWallet(false); }, 4000);

  setInterval(function () {
    const u = window.PG_USER;
    if (!u || !u.id || !window.state) return;
    sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id), {
      method: 'PATCH',
      body: JSON.stringify({
        username: u.username || '',
        first_name: u.first_name || 'Игрок',
        balance: Number(window.state.balance) || 0,
        updated_at: new Date().toISOString()
      })
    });
  }, 15000);
})();
