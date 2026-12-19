(function () {
  const OWNER_USERNAME = 'anonim';
  const OWNER_ID = '1780243353';

  function parsePgUser() {
    try {
      const wa = window.Telegram && window.Telegram.WebApp;
      if (wa) {
        try { wa.ready(); wa.expand(); } catch (e) {}
        if (wa.initDataUnsafe && wa.initDataUnsafe.user && wa.initDataUnsafe.user.id) {
          const u = wa.initDataUnsafe.user;
          return { id: String(u.id), username: u.username ? String(u.username).replace(/^@/, '') : '', first_name: u.first_name || 'Игрок' };
        }
      }
      const raw = (window.location.hash || '').replace(/^#/, '') || (window.location.search || '').replace(/^\?/, '');
      const tgData = new URLSearchParams(raw).get('tgWebAppData') || (wa && wa.initData);
      if (tgData) {
        const uStr = new URLSearchParams(tgData).get('user');
        if (uStr) {
          const u = JSON.parse(uStr);
          if (u && u.id) return { id: String(u.id), username: u.username ? String(u.username).replace(/^@/, '') : '', first_name: u.first_name || 'Игрок' };
        }
      }
    } catch (e) {}
    let gid = localStorage.getItem('pg_device_uid');
    if (!gid) { gid = 'pg_' + Math.random().toString(36).slice(2, 10); localStorage.setItem('pg_device_uid', gid); }
    return { id: gid, username: '', first_name: 'Гость PearGram' };
  }

  window.PG_USER = parsePgUser();
  window.PG_IS_OWNER = (window.PG_USER.username.toLowerCase() === OWNER_USERNAME) || (window.PG_USER.id === OWNER_ID);

  async function sbReq(path, opts) {
    const url = "https://iwykzelkwmeyodfhqcwa.supabase.co/rest/v1/" + path;
    const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3500);
    try {
      const res = await fetch(url, {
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
      return res.ok ? await res.json() : null;
    } catch (e) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function updateBalDom() {
    if (!window.state) return;
    const txt = Math.floor(Number(window.state.balance) || 0).toLocaleString('ru-RU') + ' ★';
    ['balance', 'invBalance', 'playerMenuBalance'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
    const nameEl = document.getElementById('playerMenuName');
    if (nameEl && window.PG_USER) {
      nameEl.textContent = window.PG_USER.username ? '@' + window.PG_USER.username : (window.PG_USER.first_name || 'Игрок');
    }
  }

  window.pgLogAction = async function (category, text, amount) {
    try {
      const u = window.PG_USER || parsePgUser();
      if (!u || !u.id) return;
      await sbReq('pg_deposits', {
        method: 'POST',
        body: JSON.stringify({
          pg_id: String(u.id),
          username: u.username || '',
          first_name: '[' + category + '] ' + String(text).slice(0, 220),
          rings_count: 0,
          stars_to_credit: Math.round(Number(amount) || 0),
          status: 'log'
        })
      });
    } catch (e) {}
  };

  window.pgSyncWallet = async function (pushLocal) {
    const fresh = parsePgUser();
    if (fresh && fresh.id) {
      window.PG_USER = fresh;
      window.PG_IS_OWNER = (fresh.username.toLowerCase() === OWNER_USERNAME) || (fresh.id === OWNER_ID);
    }
    const u = window.PG_USER;
    if (!u || !u.id) return;
    if (!window.state) window.state = { balance: 0, items: [], history: [] };

    let rows = await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id) + '&select=*');
    if (Array.isArray(rows) && rows.length) {
      const w = rows[0];
      if (!pushLocal) {
        const dbBal = Number(w.balance) || 0;
        if (dbBal !== Number(window.state.balance)) {
          window.state.balance = dbBal;
        }
        if (Array.isArray(w.items)) {
          const cleanItems = w.items.filter(it => it && it.name && (it.status || 'available') !== 'sold');
          if (JSON.stringify(cleanItems) !== JSON.stringify(window.state.items || [])) {
            window.state.items = cleanItems;
            if (typeof window.renderInventory === 'function') window.renderInventory();
          }
        }
        updateBalDom();
        await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id), {
          method: 'PATCH',
          body: JSON.stringify({
            username: u.username || w.username || '',
            first_name: u.first_name || w.first_name || 'Игрок',
            updated_at: new Date().toISOString()
          })
        });
      } else {
        await sbReq('pg_wallets?pg_id=eq.' + encodeURIComponent(u.id), {
          method: 'PATCH',
          body: JSON.stringify({
            username: u.username || w.username || '',
            first_name: u.first_name || w.first_name || 'Игрок',
            balance: Number(window.state.balance) || 0,
            items: window.state.items || [],
            updated_at: new Date().toISOString()
          })
        });
      }
    } else if (Array.isArray(rows)) {
      await sbReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({
          pg_id: u.id,
          username: u.username || '',
          first_name: u.first_name || 'Игрок',
          balance: Number(window.state.balance) || 0,
          items: window.state.items || [],
          updated_at: new Date().toISOString()
        })
      });
    }
    updateBalDom();
  };

  document.addEventListener('DOMContentLoaded', () => {
    updateBalDom();
    window.pgSyncWallet(false);
  });

  setInterval(() => window.pgSyncWallet(false), 5000);
})();
