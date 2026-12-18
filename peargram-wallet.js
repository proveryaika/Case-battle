(function () {
  const OWNER_USERNAME = 'anonim';
  const RING_STARS = 100;
  const RING_CREDIT = 85;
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

  function sbCfg() {
    return {
      url: "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co",
      anonKey: "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"
    };
  }

  async function sbReq(path, opts) {
    const cfg = sbCfg();
    if (!cfg.url || !cfg.anonKey) return null;
    const res = await fetch(cfg.url + '/rest/v1/' + path, {
      ...opts,
      headers: {
        'apikey': cfg.anonKey,
        'Authorization': 'Bearer ' + cfg.anonKey,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(opts && opts.headers ? opts.headers : {})
      }
    });
    if (!res.ok) return null;
    return res.json();
  }

  function refreshStarsText() {
    if (!window.state) return;
    const fmtVal = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    const b1 = document.getElementById('balance'), b2 = document.getElementById('invBalance');
    if (b1) b1.textContent = fmtVal;
    if (b2) b2.textContent = fmtVal;
  }

  window.pgSyncWallet = async function (pushLocal) {
    const u = window.PG_USER;
    if (!u || !window.state) return;
    const rows = await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id) + '&select=*');
    if (Array.isArray(rows) && rows.length) {
      const w = rows[0];
      if (!pushLocal) {
        window.state.balance = Number(w.balance) || 0;
        if (Array.isArray(w.items)) window.state.items = w.items;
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

  window.openPgWallet = function (tab) {
    if (tab) activeTab = tab;
    let back = document.getElementById('pgWalletModal');
    if (!back) {
      back = document.createElement('div');
      back.id = 'pgWalletModal';
      back.className = 'pg-wallet-back';
      back.onclick = e => { if (e.target === back) back.classList.remove('open'); };
      document.body.appendChild(back);
    }
    const u = window.PG_USER;
    const bal = Math.floor(Number(window.state?.balance) || 0);
    const maxRingsByBal = Math.floor(bal / RING_CREDIT);

    back.innerHTML = `
      <div class="pg-wallet-box">
        <div class="pg-wallet-head">
          <h2>Баланс звёзд ★</h2>
          <button type="button" class="pg-wallet-close" onclick="document.getElementById('pgWalletModal').classList.remove('open')">✕</button>
        </div>
        <div class="pg-user-pill">ID: ${u.id}${u.username ? ' (@' + u.username + ')' : ''} • Баланс: ${bal.toLocaleString('ru-RU')} ★</div>
        <div class="pg-wallet-tabs">
          <button type="button" class="${activeTab === 'deposit' ? 'active' : ''}" onclick="window.openPgWallet('deposit')">Пополнить ★</button>
          <button type="button" class="${activeTab === 'withdraw' ? 'active' : ''}" onclick="window.openPgWallet('withdraw')">Вывести ★</button>
        </div>
        ${activeTab === 'deposit' ? `
          <div class="pg-wallet-card">
            <div class="pg-wallet-note">1. Отправьте подарок <b>Кольцо (${RING_STARS} ★)</b> на аккаунт владельца в PearGram:</div>
            <div class="pg-owner-row">
              <b>@${OWNER_USERNAME}</b>
              <button type="button" class="pg-copy-btn" onclick="navigator.clipboard?.writeText('@${OWNER_USERNAME}'); window.showToast && window.showToast('Скопировано: @${OWNER_USERNAME}')">Копировать</button>
            </div>
            <div class="pg-wallet-note">2. После автоматической продажи кольца на ваш игровой баланс зачислится <b>${RING_CREDIT} ★</b> за каждое кольцо.</div>
          </div>
          <button type="button" class="pg-wallet-submit" onclick="window.pgCheckDeposit()">Проверить пополнение</button>
        ` : `
          <div class="pg-wallet-card">
            <div class="pg-wallet-note">Вывод подарками <b>Кольцо (${RING_STARS} ★)</b>.<br>Стоимость 1 кольца: <b>${RING_CREDIT} ★</b> (доступно: <b>${maxRingsByBal} колец</b>).<br>Суточный лимит: <b>макс. ${MAX_STARS_24H.toLocaleString('ru-RU')} ★ (300 колец) раз в 24 часа</b>.</div>
            <input type="number" id="pgWithdrawRings" class="pg-wallet-input" min="1" max="300" placeholder="Количество колец (1 – 300)">
          </div>
          <button type="button" class="pg-wallet-submit" onclick="window.pgSubmitWithdraw()">Вывести кольца в PearGram</button>
        `}
      </div>
    `;
    back.classList.add('open');
  };

  window.pgCheckDeposit = async function () {
    await window.pgSyncWallet(false);
    if (typeof window.showToast === 'function') window.showToast('Баланс обновлён: ' + Math.floor(Number(window.state?.balance) || 0).toLocaleString('ru-RU') + ' ★');
    window.openPgWallet('deposit');
  };

  window.pgSubmitWithdraw = async function () {
    const u = window.PG_USER;
    if (!u.username) {
      if (typeof window.showToast === 'function') window.showToast('Установите @username в PearGram для получения колец!');
      return;
    }
    const rings = Math.floor(Number(document.getElementById('pgWithdrawRings')?.value) || 0);
    if (rings < 1 || rings > 300) {
      if (typeof window.showToast === 'function') window.showToast('Укажите от 1 до 300 колец');
      return;
    }
    const starsOut = rings * RING_STARS;
    const cost = rings * RING_CREDIT;
    const curBal = Number(window.state?.balance) || 0;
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
        rings_count: rings,
        rub_spent: cost,
        status: 'pending'
      })
    });
    if (typeof window.showToast === 'function') window.showToast('Заявка создана! Владелец @' + OWNER_USERNAME + ' отправит ' + rings + ' колец (' + starsOut + ' ★) на @' + u.username);
    document.getElementById('pgWalletModal')?.classList.remove('open');
  };

  function enforceAdminAccess() {
    const isOwner = Boolean(window.PG_IS_OWNER);
    document.querySelectorAll('[data-page="admin"], #navAdmin, #dockAdmin, .admin-btn, [href="#admin"]').forEach(el => {
      el.style.display = isOwner ? '' : 'none';
    });
    const adminSec = document.getElementById('admin');
    if (adminSec && !isOwner) {
      adminSec.style.display = 'none';
      if (window.location.hash === '#admin') window.location.hash = '';
    }
  }
  document.addEventListener('DOMContentLoaded', enforceAdminAccess);
  setInterval(enforceAdminAccess, 1000);

  document.addEventListener('click', function(e) {
    const wIcon = e.target.closest('.player-wallet, #playerMenuBalance, .player-money');
    if (wIcon) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.closePlayerMenu === 'function') window.closePlayerMenu();
      window.openPgWallet('deposit');
    }
  }, true);

  function syncPlayerMenuProfile() {
    const u = window.PG_USER;
    const nameEl = document.getElementById('playerMenuName');
    if (nameEl && u) nameEl.textContent = u.username || u.first_name || 'Игрок';
    const balEl = document.getElementById('playerMenuBalance');
    if (balEl && window.state) {
      balEl.textContent = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    }
    const isOwner = Boolean(window.PG_IS_OWNER);
    document.querySelectorAll('.player-social a, .player-social button, [data-page="admin"], #navAdmin, #dockAdmin, .admin-btn, [href="#admin"]').forEach(el => {
      if (el.textContent && el.textContent.toUpperCase().includes('ADMIN')) {
        el.style.display = isOwner ? '' : 'none';
      }
    });
  }
  document.addEventListener('DOMContentLoaded', syncPlayerMenuProfile);
  setInterval(syncPlayerMenuProfile, 800);
})();
