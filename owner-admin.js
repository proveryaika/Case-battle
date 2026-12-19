(function () {
  const OWNER_USER = 'anonim';
  const OWNER_ID = '1780243353';
  const SB_URL = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co";
  const SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";

  function extractPgUser() {
    try {
      const wa = window.Telegram && window.Telegram.WebApp;
      if (wa && wa.initDataUnsafe && wa.initDataUnsafe.user) return wa.initDataUnsafe.user;
      const raw = (window.location.hash || '').replace(/^#/, '') || (window.location.search || '').replace(/^\?/, '');
      const params = new URLSearchParams(raw);
      const tgData = params.get('tgWebAppData') || (wa && wa.initData);
      if (tgData) {
        const uStr = new URLSearchParams(tgData).get('user');
        if (uStr) return JSON.parse(uStr);
      }
      const directId = params.get('user_id') || params.get('pg_id') || params.get('id');
      if (directId && /^[0-9]+$/.test(directId)) {
        return { id: String(directId), username: params.get('username') || '', first_name: params.get('first_name') || 'Игрок' };
      }
    } catch (e) {}
    return window.PG_USER || null;
  }

  function checkIsOwner() {
    const u = extractPgUser();
    if (u && (u.id || u.username)) {
      window.PG_USER = {
        id: String(u.id || ''),
        username: String(u.username || '').replace(/^@/, ''),
        first_name: u.first_name || 'Игрок'
      };
      if (window.PG_USER.username.toLowerCase() === OWNER_USER || window.PG_USER.id === OWNER_ID) {
        try { localStorage.setItem('pg_owner_verified', '1'); } catch (e) {}
      }
    }
    let cached = false;
    try { cached = localStorage.getItem('pg_owner_verified') === '1'; } catch (e) {}
    const curU = window.PG_USER || {};
    const ok = cached || (String(curU.username || '').toLowerCase() === OWNER_USER) || (String(curU.id || '') === OWNER_ID);
    window.PG_IS_OWNER = ok;
    return ok;
  }

  async function sbAdminReq(path, opts) {
    const res = await fetch(SB_URL + '/rest/v1/' + path, {
      ...opts,
      headers: {
        'apikey': SB_KEY,
        'Authorization': 'Bearer ' + SB_KEY,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(opts && opts.headers ? opts.headers : {})
      }
    });
    if (!res.ok) return [];
    return res.json();
  }

  async function callServerAdmin(payload) {
    const client = window.caseBattleSupabase;
    let token = SB_KEY;
    if (client && client.auth && typeof client.auth.getSession === 'function') {
      const { data } = await client.auth.getSession();
      if (data && data.session && data.session.access_token) token = data.session.access_token;
    }
    const res = await fetch(SB_URL + '/functions/v1/admin-users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': SB_KEY, 'Authorization': 'Bearer ' + token },
      body: JSON.stringify(payload)
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || 'Ошибка сервера (' + res.status + ').');
    return out;
  }

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '\x27' }[c]));
  let cachedWallets = [];
  let activeAdminTab = 'stars';

  window.admPickUser = function (val) {
    const inp = document.getElementById('admTargetUser');
    if (inp) { inp.value = val; inp.focus(); }
  };

  window.admApproveDeposit = async function (depId) {
    if (!checkIsOwner()) return;
    const depRows = await sbAdminReq('pg_deposits?id=eq.' + depId + '&select=*');
    if (!Array.isArray(depRows) || !depRows.length) return;
    const d = depRows[0];
    const pgId = String(d.pg_id || '');
    const uname = String(d.username || '').replace(/^@/, '');
    const fname = String(d.first_name || 'Игрок');
    const starsAdd = Number(d.stars_to_credit) || 0;

    let rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(pgId) + '&select=*');
    if ((!Array.isArray(rows) || !rows.length) && uname) {
      rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(uname) + '&select=*');
    }
    if (Array.isArray(rows) && rows.length) {
      rows.sort((a, b) => (/^[0-9]+$/.test(String(b.pg_id)) ? 1 : 0) - (/^[0-9]+$/.test(String(a.pg_id)) ? 1 : 0));
      const targetId = rows[0].pg_id;
      const newBal = (Number(rows[0].balance) || 0) + starsAdd;
      await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(targetId), {
        method: 'PATCH',
        body: JSON.stringify({ balance: newBal, updated_at: new Date().toISOString() })
      });
    } else {
      await sbAdminReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({ pg_id: pgId, username: uname, first_name: fname, balance: starsAdd })
      });
    }
    await sbAdminReq('pg_deposits?id=eq.' + depId, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
    if (typeof window.showToast === 'function') window.showToast('✅ Зачислено +' + starsAdd + ' ★!');
    window.renderProfileAdminContent();
  };

  window.admRejectDeposit = async function (depId) {
    if (!checkIsOwner()) return;
    await sbAdminReq('pg_deposits?id=eq.' + depId, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) });
    window.renderProfileAdminContent();
  };

  window.admMarkWithdrawSent = async function (wId) {
    if (!checkIsOwner()) return;
    await sbAdminReq('pg_withdrawals?id=eq.' + wId, { method: 'PATCH', body: JSON.stringify({ status: 'sent' }) });
    if (typeof window.showToast === 'function') window.showToast('Вывод #' + wId + ' отмечен отправленным!');
    window.renderProfileAdminContent();
  };
  window.admFilterWallets = function () {
    const q = String(document.getElementById('admSearchUser')?.value || '').trim().toLowerCase().replace(/^@/, '');
    const listBox = document.getElementById('admWalletsList');
    if (!listBox) return;
    const filtered = cachedWallets.filter(w => !q || String(w.username || '').toLowerCase().includes(q) || String(w.first_name || '').toLowerCase().includes(q) || String(w.pg_id || '').toLowerCase().includes(q));
    if (!filtered.length) {
      listBox.innerHTML = '<div style="font-size:12px;color:#64748b;padding:8px;">Не найдено</div>';
      return;
    }
    listBox.innerHTML = filtered.map(w => {
      const uname = w.username ? '@' + w.username : 'без @username';
      const nick = w.first_name || 'Без имени';
      const pickVal = w.username ? '@' + w.username : w.pg_id;
      const bal = Math.floor(Number(w.balance) || 0).toLocaleString('ru-RU');
      const isOnline = (Date.now() - (w.updated_at ? new Date(w.updated_at).getTime() : 0)) < 45000;
      const st = isOnline ? '<span style="color:#22c55e;font-weight:800;font-size:10px;">● Онлайн</span>' : '<span style="color:#64748b;font-weight:700;font-size:10px;">● Оффлайн</span>';
      return `<div onclick="window.admPickUser('${esc(pickVal)}')" style="display:flex;justify-content:space-between;align-items:center;background:#131722;border:1px solid ${isOnline ? '#22c55e44' : '#252d3f'};padding:8px 10px;border-radius:6px;font-size:12px;cursor:pointer;">
        <div style="min-width:0;padding-right:8px;">
          <div><b style="color:#fff;">${esc(nick)}</b> ${st}</div>
          <div style="font-size:11px;color:#38bdf8;font-weight:700;">${esc(uname)} <span style="color:#64748b;font-weight:400;">• ID: ${esc(w.pg_id)}</span></div>
        </div>
        <div style="text-align:right;flex-shrink:0;"><div style="font-size:10px;color:#8f9bb3;">Баланс</div><b style="color:#f59e0b;font-size:13px;">${bal} ★</b></div>
      </div>`;
    }).join('');
  };

  window.admApplyBalance = async function () {
    const statusBox = document.getElementById('admApplyStatus');
    const setMsg = (txt, col) => {
      if (statusBox) { statusBox.textContent = txt; statusBox.style.color = col || '#93c5fd'; }
      if (typeof window.showToast === 'function') window.showToast(txt);
    };
    if (!checkIsOwner()) return;
    const rawTarget = String(document.getElementById('admTargetUser')?.value || '').trim().replace(/^@/, '');
    const delta = Math.floor(Number(document.getElementById('admStarsVal')?.value) || 0);
    if (!rawTarget || !delta) {
      setMsg('Введите @username (или ID) и сумму ★', '#fca5a5');
      return;
    }
    setMsg('Выдаю...', '#93c5fd');

    let rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(rawTarget) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(rawTarget) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?first_name=ilike.*' + encodeURIComponent(rawTarget) + '*&select=*');

    if (Array.isArray(rows) && rows.length) {
      rows.sort((a, b) => (/^[0-9]+$/.test(String(b.pg_id)) ? 1 : 0) - (/^[0-9]+$/.test(String(a.pg_id)) ? 1 : 0));
      const targetId = rows[0].pg_id;
      const dispName = rows[0].username ? '@' + rows[0].username : (rows[0].first_name || targetId);
      const newBal = Math.max(0, (Number(rows[0].balance) || 0) + delta);
      const upd = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(targetId), {
        method: 'PATCH',
        body: JSON.stringify({ balance: newBal, updated_at: new Date().toISOString() })
      });
      if (!Array.isArray(upd) || !upd.length) {
        setMsg('Ошибка обновления БД', '#fca5a5');
        return;
      }
      if (window.PG_USER && String(window.PG_USER.id) === String(targetId) && window.state) {
        window.state.balance = newBal;
        if (typeof window.pgSyncWallet === 'function') window.pgSyncWallet(false);
      }
      setMsg('✅ Баланс ' + dispName + ': ' + newBal.toLocaleString('ru-RU') + ' ★', '#4ade80');
    } else {
      const startBal = Math.max(0, delta);
      await sbAdminReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({ pg_id: rawTarget.toLowerCase(), username: rawTarget, first_name: rawTarget, balance: startBal })
      });
      setMsg('✅ Создан @' + rawTarget + ': ' + startBal.toLocaleString('ru-RU') + ' ★', '#4ade80');
    }
    setTimeout(() => window.renderProfileAdminContent(), 700);
  };
  const sysActions = [
    ['give', 'Выдать деньги (VC)'], ['give_admin', 'Выдать деньги гл. админу'], ['take', 'Забрать деньги (VC)'], ['set_balance', 'Установить баланс вручную'],
    ['delete', 'Удалить аккаунт'], ['ban', 'Забанить пользователя'], ['unban', 'Разбанить пользователя'], ['list', 'Список аккаунтов (БД)'],
    ['inspect', 'Проверка аккаунта'], ['history', 'История действий игрока'], ['economy_total', 'Общее количество VC'], ['richest', '10 самых богатых'],
    ['create_promo', 'Создать промокод'], ['ban_history', 'История банов'], ['suspicious', 'Подозрительные действия'], ['online', 'Кто сейчас онлайн'],
    ['maintenance', 'Технические работы'], ['popup', 'Всплыющее уведомление']
  ];
  const sysFields = {
    give: ['Выдача денег (VC)', '<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" required></label>'],
    give_admin: ['Выдать гл. админу', '<label>Сумма VC<input name="amount" type="number" min="1" required></label>'],
    take: ['Забрать деньги (VC)', '<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" required></label>'],
    set_balance: ['Установить баланс', '<label>Ник<input name="username" required></label><label>Новый баланс<input name="balance" type="number" min="0" required></label>'],
    history: ['История действий игрока', '<label>Ник или @username<input name="username" required></label>'],
    ban_history: ['История банов', '<label>Ник<input name="username" required></label>'],
    create_promo: ['Создать промокод', '<label>Код<input name="code" maxlength="32" required></label>'],
    popup: ['Всплыющее уведомление', '<label>Заголовок<input name="title" required></label><label>Текст<textarea name="message" required></textarea></label><label style="flex-direction:row;gap:6px;"><input name="enabled" type="checkbox" checked style="width:auto;"> Включить</label>'],
    delete: ['Удалить аккаунт', '<label>Ник<input name="username" required></label><label>Причина<textarea name="reason" required></textarea></label>'],
    ban: ['Забанить', '<label>Ник<input name="username" required></label><label>Дней<input name="days" type="number" min="1" required></label><label>Причина<textarea name="reason" required></textarea></label>'],
    unban: ['Разбанить', '<label>Ник<input name="username" required></label>'],
    inspect: ['Проверка аккаунта', '<label>Ник или @username<input name="username" required></label>']
  };

  window.renderSystemAdminMenu = function () {
    const box = document.getElementById('admSystemBox');
    if (box) box.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">${sysActions.map(([k, v]) => `<button type="button" onclick="window.openSysAction('${k}')" style="background:#1c2230;border:1px solid #2e384d;color:#e2e8f0;padding:8px;border-radius:6px;font-size:11px;font-weight:700;text-align:left;cursor:pointer;">${esc(v)}</button>`).join('')}</div>`;
  };

  window.openSysAction = async function (action) {
    const box = document.getElementById('admSystemBox');
    if (!box) return;
    const backBtn = '<button type="button" onclick="window.renderSystemAdminMenu()" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:5px 10px;border-radius:5px;font-size:11px;font-weight:800;margin-bottom:8px;cursor:pointer;">← Назад</button>';
    if (action === 'history' || action === 'inspect') {
      box.innerHTML = backBtn + '<div style="font-size:12px;color:#94a3b8;">Загружаю список игроков...</div>';
      const allPlayers = await sbAdminReq('pg_wallets?select=*&order=updated_at.desc&limit=10000');
      const list = Array.isArray(allPlayers) ? allPlayers : [];
      box.innerHTML = backBtn + `
        <div style="font-size:12px;font-weight:800;margin-bottom:6px;color:#fbbf24;">${action === 'history' ? '📜 Логи действий игрока' : '🔍 Проверка аккаунта'}</div>
        <select id="admPlayerSelect" onchange="window.loadPlayerLogs(this.value, '${action}')" style="width:100%;height:36px;background:#131722;border:1px solid #3a4763;border-radius:6px;color:#fff;padding:0 8px;font-size:12px;margin-bottom:8px;">
          <option value="">— Выберите игрока (${list.length}) —</option>
          ${list.map(p => `<option value="${esc(p.pg_id)}">${esc(p.username ? '@' + p.username : (p.first_name || 'Без имени'))} • ID: ${esc(p.pg_id)} (${Math.floor(Number(p.balance)||0)} ★)</option>`).join('')}
        </select>
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <input type="text" id="admManualLogInput" placeholder="Или введите @username / ID..." style="flex:1;height:34px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 8px;font-size:12px;">
          <button type="button" onclick="window.loadPlayerLogs(document.getElementById('admManualLogInput').value, '${action}')" style="background:#d44d28;border:0;color:#fff;padding:0 12px;border-radius:6px;font-size:11px;font-weight:800;cursor:pointer;">Найти</button>
        </div>
        <div id="admPlayerLogsResult"></div>`;
      return;
    }

    const f = sysFields[action];
    if (f) {
      box.innerHTML = backBtn + `<style>#admSysForm label{display:flex;flex-direction:column;gap:4px;font-size:11px;color:#94a3b8;}#admSysForm input,#admSysForm textarea{width:100%;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:8px;font-size:12px;box-sizing:border-box;}</style><div style="font-size:12px;font-weight:800;margin-bottom:6px;">${esc(f[0])}</div><form id="admSysForm" data-form="${action}" style="display:grid;gap:6px;">${f[1]}<button type="submit" style="height:36px;border-radius:6px;border:1px solid #ff7d59;background:#d44d28;color:#fff;font-size:12px;font-weight:900;">Выполнить</button><div id="admSysFormMsg" style="font-size:12px;color:#93c5fd;"></div></form>`;
      document.getElementById('admSysForm').addEventListener('submit', async e => {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        const clean = String(payload.username || '').trim().replace(/^@/, '');
        const msg = document.getElementById('admSysFormMsg');
        if (action === 'history' || action === 'inspect') {
          let rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(clean) + '&select=*');
          if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(clean) + '&select=*');
          if (!Array.isArray(rows) || !rows.length) { msg.innerHTML = '<span style="color:#fca5a5;">Игрок не найден.</span>'; return; }
          const w = rows[0];
          const deps = await sbAdminReq('pg_deposits?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=10');
          const withs = await sbAdminReq('pg_withdrawals?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=10');
          const all = [...(deps || []).map(d => `• Пополнение: +${d.stars_to_credit} ★ (${d.status})`), ...(withs || []).map(x => `• Вывод: ${x.stars_amount} ★ (${x.status})`)];
          msg.innerHTML = `<div style="background:#131722;padding:8px;border-radius:6px;margin-top:6px;"><b>${esc(w.first_name)}</b> (@${esc(w.username)})<br>ID: <code>${esc(w.pg_id)}</code> • Баланс: <b style="color:#f59e0b;">${Math.floor(Number(w.balance)||0)} ★</b><br><br><b>История:</b><br>${all.length ? all.join('<br>') : 'Операций нет'}</div>`;
          return;
        }
        payload.username = clean.toLowerCase();
        payload.action = action;
        try { const r = await callServerAdmin(payload); msg.textContent = 'Готово! ' + JSON.stringify(r); } catch (err) { msg.textContent = err.message; }
      });
      return;
    }
    try {
      const r = await callServerAdmin({ action });
      box.innerHTML = backBtn + `<pre style="white-space:pre-wrap;font-size:11px;background:#131722;padding:8px;border-radius:6px;">${esc(JSON.stringify(r, null, 2))}</pre>`;
    } catch (e) { box.innerHTML = backBtn + `<div style="color:#fca5a5;font-size:12px;">${esc(e.message)}</div>`; }
  };
  window.loadPlayerLogs = async function (rawQuery, mode) {
    const out = document.getElementById('admPlayerLogsResult');
    if (!out) return;
    const clean = String(rawQuery || '').trim().replace(/^@/, '');
    if (!clean) return;
    out.innerHTML = '<div style="font-size:12px;color:#94a3b8;">Загружаю логи игрока...</div>';

    let rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(clean) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(clean) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?first_name=ilike.*' + encodeURIComponent(clean) + '*&select=*');
    if (!Array.isArray(rows) || !rows.length) {
      out.innerHTML = '<div style="color:#fca5a5;font-size:12px;">Игрок не найден в базе.</div>';
      return;
    }
    const w = rows[0];
    const items = Array.isArray(w.items) ? w.items : [];
    const lastSeen = w.updated_at ? new Date(w.updated_at).toLocaleString('ru-RU') : 'неизвестно';

    const records = await sbAdminReq('pg_deposits?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=100');
    const withs = await sbAdminReq('pg_withdrawals?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=30');

    const logLines = [];
    (Array.isArray(records) ? records : []).forEach(r => {
      const dt = r.created_at ? new Date(r.created_at).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '';
      if (r.status === 'log') {
        const isSuccess = String(r.first_name || '').includes('✅');
        const isFail = String(r.first_name || '').includes('❌');
        const col = isSuccess ? '#4ade80' : (isFail ? '#f87171' : '#e2e8f0');
        logLines.push({ ts: new Date(r.created_at || 0).getTime(), html: `<div style="padding:5px 0;border-bottom:1px solid #1e2533;color:${col};"><span style="color:#64748b;">[${dt}]</span> ${esc(r.first_name)}</div>` });
      } else {
        logLines.push({ ts: new Date(r.created_at || 0).getTime(), html: `<div style="padding:5px 0;border-bottom:1px solid #1e2533;color:#38bdf8;"><span style="color:#64748b;">[${dt}]</span> 💳 Пополнение: +${r.stars_to_credit} ★ (${r.rings_count} кол.) — <b>${esc(r.status)}</b></div>` });
      }
    });
    (Array.isArray(withs) ? withs : []).forEach(x => {
      const dt = x.created_at ? new Date(x.created_at).toLocaleString('ru-RU', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '';
      logLines.push({ ts: new Date(x.created_at || 0).getTime(), html: `<div style="padding:5px 0;border-bottom:1px solid #1e2533;color:#fbbf24;"><span style="color:#64748b;">[${dt}]</span> 📤 Вывод: ${x.stars_amount} ★ — <b>${esc(x.status)}</b></div>` });
    });
    logLines.sort((a, b) => b.ts - a.ts);

    out.innerHTML = `
      <div style="background:#131722;border:1px solid #2b3447;padding:8px;border-radius:6px;margin-bottom:8px;font-size:11px;line-height:1.45;">
        <b>${esc(w.first_name || 'Игрок')}</b> (${w.username ? '@' + esc(w.username) : 'без @username'})<br>
        ID: <code>${esc(w.pg_id)}</code> • Баланс: <b style="color:#f59e0b;">${Math.floor(Number(w.balance)||0).toLocaleString('ru-RU')} ★</b><br>
        Скинов в инвентаре: <b>${items.length}</b> • Активность: ${esc(lastSeen)}
      </div>
      <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-bottom:4px;">ВСЕ ДЕЙСТВИЯ ИГРОКА (${logLines.length}):</div>
      <div style="max-height:280px;overflow-y:auto;background:#131722;border:1px solid #2b3447;padding:6px 8px;border-radius:6px;font-size:11px;line-height:1.4;">
        ${logLines.length ? logLines.map(x => x.html).join('') : '<div style="color:#64748b;">Новых действий пока не записано.</div>'}
      </div>`;
  };

  window.switchProfileAdminTab = function (tab) { activeAdminTab = tab; window.renderProfileAdminContent(); };

  window.renderProfileAdminContent = async function () {
    const container = document.getElementById('profileAdminContainer');
    if (!container) return;
    const tabHeader = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;"><span style="font-size:12px;font-weight:900;color:#f59e0b;">⚡ АДМИН-ПАНЕЛЬ (@anonim)</span><div><button type="button" onclick="window.renderProfileAdminContent()" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:3px 8px;border-radius:5px;font-size:11px;">↻</button> <button type="button" onclick="window.toggleProfileAdmin()" style="background:#263044;border:1px solid #3a4763;color:#cbd5e1;padding:3px 8px;border-radius:5px;font-size:11px;">✕</button></div></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;">
        <button type="button" onclick="window.switchProfileAdminTab('stars')" style="height:32px;border-radius:6px;border:1px solid ${activeAdminTab === 'stars' ? '#f59e0b' : '#2c3548'};background:${activeAdminTab === 'stars' ? 'rgba(245,158,11,0.22)' : '#131722'};color:${activeAdminTab === 'stars' ? '#fbbf24' : '#94a3b8'};font-size:11px;font-weight:900;">★ Звёзды и Игроки</button>
        <button type="button" onclick="window.switchProfileAdminTab('system')" style="height:32px;border-radius:6px;border:1px solid ${activeAdminTab === 'system' ? '#f59e0b' : '#2c3548'};background:${activeAdminTab === 'system' ? 'rgba(245,158,11,0.22)' : '#131722'};color:${activeAdminTab === 'system' ? '#fbbf24' : '#94a3b8'};font-size:11px;font-weight:900;">⚙ Управление и Бан</button>
      </div>`;
    if (activeAdminTab === 'system') { container.innerHTML = tabHeader + '<div id="admSystemBox"></div>'; window.renderSystemAdminMenu(); return; }

    container.innerHTML = tabHeader + 'Загружаю...';
    const deposits = await sbAdminReq('pg_deposits?status=eq.pending&select=*&order=created_at.desc&limit=30');
    cachedWallets = await sbAdminReq('pg_wallets?select=*&order=updated_at.desc&limit=10000');
    if (!Array.isArray(cachedWallets)) cachedWallets = [];
    const withdrawals = await sbAdminReq('pg_withdrawals?select=*&order=created_at.desc&limit=25');

    container.innerHTML = tabHeader + `
      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="font-size:11px;font-weight:800;color:#22c55e;margin-bottom:5px;">ПОПОЛНЕНИЯ КОЛЬЦАМИ (${Array.isArray(deposits) ? deposits.length : 0})</div>
        <div style="max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
          ${(Array.isArray(deposits) && deposits.length) ? deposits.map(d => `<div style="display:flex;justify-content:space-between;align-items:center;background:#131722;padding:6px 8px;border-radius:5px;font-size:11px;">
            <span><b>${esc(d.username ? '@' + d.username : d.first_name)}</b> • ${d.rings_count} кол. (+${d.stars_to_credit} ★)</span>
            <div style="display:flex;gap:4px;">
              <button type="button" onclick="window.admApproveDeposit(${d.id})" style="background:#16a34a;border:0;color:#fff;padding:4px 7px;border-radius:4px;font-weight:800;">+★</button>
              <button type="button" onclick="window.admRejectDeposit(${d.id})" style="background:#dc2626;border:0;color:#fff;padding:4px 7px;border-radius:4px;font-weight:800;">✕</button>
            </div>
          </div>`).join('') : '<div style="font-size:11px;color:#64748b;">Новых пополнений нет</div>'}
        </div>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-bottom:6px;">ВЫДАЧА / СПИСАНИЕ ЗВЁЗД ★</div>
        <input type="text" id="admTargetUser" placeholder="@username или ID" style="width:100%;height:34px;background:#131722;border:1px solid #2e384d;border-radius:5px;color:#fff;padding:0 8px;font-size:12px;margin-bottom:6px;box-sizing:border-box;">
        <input type="number" id="admStarsVal" placeholder="Сумма ★ (напр. 500 или -500)" style="width:100%;height:34px;background:#131722;border:1px solid #2e384d;border-radius:5px;color:#fff;padding:0 8px;font-size:12px;margin-bottom:6px;box-sizing:border-box;">
        <button type="button" onclick="window.admApplyBalance()" style="width:100%;height:36px;border-radius:6px;border:1px solid #ff7d59;background:#d44d28;color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;cursor:pointer;">Выдать / Изменить баланс</button>
        <div id="admApplyStatus" style="margin-top:6px;font-size:11px;font-weight:700;"></div>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <span style="font-size:11px;font-weight:800;color:#cbd5e1;">ВСЕ АККАУНТЫ (${cachedWallets.length})</span>
          <input type="text" id="admSearchUser" placeholder="Поиск..." oninput="window.admFilterWallets()" style="height:26px;width:120px;background:#131722;border:1px solid #2e384d;border-radius:4px;color:#fff;padding:0 6px;font-size:11px;">
        </div>
        <div id="admWalletsList" style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;"></div>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;">
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-bottom:5px;">ЗАЯВКИ НА ВЫВОД (${Array.isArray(withdrawals) ? withdrawals.length : 0})</div>
        <div style="max-height:110px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
          ${(Array.isArray(withdrawals) && withdrawals.length) ? withdrawals.map(w => `<div style="display:flex;justify-content:space-between;align-items:center;background:#131722;padding:5px 8px;border-radius:5px;font-size:11px;">
            <span>@${esc(w.username || w.pg_id)} • <b>${w.rings_count} кол.</b> (${w.stars_amount} ★)</span>
            ${w.status === 'sent' ? '<span style="color:#22c55e;font-weight:800;">ОТПРАВЛЕНО</span>' : `<button type="button" onclick="window.admMarkWithdrawSent(${w.id})" style="background:#2563eb;border:0;color:#fff;padding:3px 7px;border-radius:4px;font-weight:800;">Отправлено</button>`}
          </div>`).join('') : '<div style="font-size:11px;color:#64748b;">Заявок пока нет</div>'}
        </div>
      </div>`;
    window.admFilterWallets();
  };

  window.toggleProfileAdmin = function () {
    if (!checkIsOwner()) return;
    const box = document.getElementById('profileAdminContainer');
    if (!box) return;
    const show = box.style.display === 'none' || !box.style.display;
    box.style.display = show ? 'block' : 'none';
    if (show) window.renderProfileAdminContent();
  };

  function syncOwnerButton() {
    const isOwner = checkIsOwner();
    const depBtn = document.getElementById('pgDepWithBtn');
    let admBtn = document.getElementById('ownerAdminMenuBtn');
    if (isOwner && depBtn && !admBtn) {
      admBtn = document.createElement('button');
      admBtn.id = 'ownerAdminMenuBtn';
      admBtn.type = 'button';
      admBtn.textContent = '⚡ Админ-панель';
      admBtn.style.cssText = 'width:100%;margin-top:8px;height:38px;border-radius:6px;border:1px solid #f59e0b;background:rgba(245,158,11,0.18);color:#fbbf24;font-size:12px;font-weight:900;text-transform:uppercase;cursor:pointer;';
      admBtn.onclick = () => window.toggleProfileAdmin();
      depBtn.insertAdjacentElement('afterend', admBtn);

      const admContainer = document.createElement('div');
      admContainer.id = 'profileAdminContainer';
      admContainer.style.cssText = 'display:none;margin-top:10px;padding:10px;background:#141822;border:1px solid #333d52;border-radius:8px;color:#fff;';
      admBtn.insertAdjacentElement('afterend', admContainer);
    }
    document.getElementById('caseBattleAdminLauncher')?.remove();
    document.getElementById('caseBattleAdminPanel')?.remove();
  }

  document.addEventListener('DOMContentLoaded', syncOwnerButton);
  setInterval(syncOwnerButton, 600);
})();
