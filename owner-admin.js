(function () {
  const OWNER_USER = 'anonim';
  const OWNER_ID = '1780243353';
  const SB_URL = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co";
  const SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";

  function extractPgUser() {
    try {
      const wa = window.Telegram && window.Telegram.WebApp;
      if (wa && wa.initDataUnsafe && wa.initDataUnsafe.user) return wa.initDataUnsafe.user;
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      const rawSearch = (window.location.search || '').replace(/^\?/, '');
      const params = new URLSearchParams(rawHash || rawSearch);
      const tgData = params.get('tgWebAppData') || (wa && wa.initData);
      if (tgData) {
        const uStr = new URLSearchParams(tgData).get('user');
        if (uStr) return JSON.parse(uStr);
      }
      const directId = params.get('user_id') || params.get('pg_id') || params.get('id');
      if (directId && /^\d+$/.test(directId)) {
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

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let cachedWallets = [];
  let activeAdminTab = 'stars';

  window.admPickUser = function (val) {
    const inp = document.getElementById('admTargetUser');
    if (inp) { inp.value = val; inp.focus(); }
  };

  window.admApproveDeposit = async function (depId, pgId, uname, fname, starsAdd) {
    if (!checkIsOwner()) return;
    let rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(pgId) + '&select=*');
    if ((!Array.isArray(rows) || !rows.length) && uname) {
      rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(uname) + '&select=*');
    }
    if (Array.isArray(rows) && rows.length) {
      rows.sort((a, b) => (/^\d+$/.test(String(b.pg_id)) ? 1 : 0) - (/^\d+$/.test(String(a.pg_id)) ? 1 : 0));
      const targetId = rows[0].pg_id;
      const newBal = (Number(rows[0].balance) || 0) + Number(starsAdd);
      await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(targetId), {
        method: 'PATCH',
        body: JSON.stringify({ balance: newBal, updated_at: new Date().toISOString() })
      });
    } else {
      await sbAdminReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({ pg_id: String(pgId), username: uname || '', first_name: fname || 'Игрок', balance: Number(starsAdd) })
      });
    }
    await sbAdminReq('pg_deposits?id=eq.' + depId, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) });
    if (typeof window.showToast === 'function') window.showToast('Зачислено +' + starsAdd + ' ★!');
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
    const filtered = cachedWallets.filter(w => {
      if (!q) return true;
      return String(w.username || '').toLowerCase().includes(q) ||
             String(w.first_name || '').toLowerCase().includes(q) ||
             String(w.pg_id || '').toLowerCase().includes(q);
    });
    if (!filtered.length) {
      listBox.innerHTML = '<div style="font-size:12px;color:#64748b;padding:8px;">Пользователи не найдены</div>';
      return;
    }
    listBox.innerHTML = filtered.map(w => {
      const uname = w.username ? '@' + w.username : 'без @username';
      const nick = w.first_name || 'Без имени';
      const pickVal = w.username ? '@' + w.username : w.pg_id;
      const bal = Math.floor(Number(w.balance) || 0).toLocaleString('ru-RU');
      const lastSeen = w.updated_at ? new Date(w.updated_at).getTime() : 0;
      const isOnline = (Date.now() - lastSeen) < 45000;
      const statusHtml = isOnline
        ? '<span style="color:#22c55e;font-weight:800;font-size:10px;">● Онлайн</span>'
        : '<span style="color:#64748b;font-weight:700;font-size:10px;">● Оффлайн</span>';
      return `<div onclick="window.admPickUser('${esc(pickVal)}')" style="display:flex;justify-content:space-between;align-items:center;background:#131722;border:1px solid ${isOnline ? '#22c55e44' : '#252d3f'};padding:8px 10px;border-radius:6px;font-size:12px;cursor:pointer;">
        <div style="min-width:0;padding-right:8px;">
          <div style="display:flex;align-items:center;gap:6px;"><span style="font-weight:800;color:#fff;">${esc(nick)}</span> ${statusHtml}</div>
          <div style="font-size:11px;color:#38bdf8;font-weight:700;margin-top:2px;">${esc(uname)} <span style="color:#64748b;font-weight:400;">• ID: ${esc(w.pg_id)}</span></div>
        </div>
        <div style="text-align:right;flex-shrink:0;"><div style="font-size:10px;color:#8f9bb3;">Баланс</div><b style="color:#f59e0b;font-size:13px;">${bal} ★</b></div>
      </div>`;
    }).join('');
  };

  window.admApplyBalance = async function () {
    let statusBox = document.getElementById('admApplyStatus');
    if (!statusBox) {
      const btn = document.querySelector('button[onclick="window.admApplyBalance()"]');
      if (btn) {
        statusBox = document.createElement('div');
        statusBox.id = 'admApplyStatus';
        statusBox.style.cssText = 'margin-top:6px;font-size:11px;font-weight:700;color:#93c5fd;';
        btn.insertAdjacentElement('afterend', statusBox);
      }
    }
    const setMsg = (txt, color) => {
      if (statusBox) { statusBox.textContent = txt; statusBox.style.color = color || '#93c5fd'; }
      if (typeof window.showToast === 'function') window.showToast(txt);
    };

    if (!checkIsOwner()) {
      setMsg('Ошибка: нет прав владельца (@anonim)', '#fca5a5');
      return;
    }
    const rawTarget = String(document.getElementById('admTargetUser')?.value || '').trim().replace(/^@/, '');
    const delta = Math.floor(Number(document.getElementById('admStarsVal')?.value) || 0);
    if (!rawTarget || !delta) {
      setMsg('Введите @username (или ID) и сумму звёзд ★', '#fca5a5');
      return;
    }

    setMsg('Ищу аккаунт ' + rawTarget + '...', '#93c5fd');
    try {
      let rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(rawTarget) + '&select=*');
      if (!Array.isArray(rows) || !rows.length) {
        rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(rawTarget) + '&select=*');
      }
      if (!Array.isArray(rows) || !rows.length) {
        rows = await sbAdminReq('pg_wallets?first_name=ilike.*' + encodeURIComponent(rawTarget) + '*&select=*');
      }

      if (Array.isArray(rows) && rows.length) {
        rows.sort((a, b) => (/^[0-9]+$/.test(String(b.pg_id)) ? 1 : 0) - (/^[0-9]+$/.test(String(a.pg_id)) ? 1 : 0));
        const targetId = rows[0].pg_id;
        const dispName = rows[0].username ? '@' + rows[0].username : (rows[0].first_name || targetId);
        const newBal = Math.max(0, (Number(rows[0].balance) || 0) + delta);

        const res = await fetch(SB_URL + '/rest/v1/pg_wallets?pg_id=eq.' + encodeURIComponent(targetId), {
          method: 'PATCH',
          headers: {
            'apikey': SB_KEY,
            'Authorization': 'Bearer ' + SB_KEY,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({ balance: newBal, updated_at: new Date().toISOString() })
        });
        if (!res.ok) {
          const errTxt = await res.text();
          setMsg('Ошибка БД (' + res.status + '): ' + errTxt, '#fca5a5');
          return;
        }
        const updated = await res.json();
        if (!Array.isArray(updated) || !updated.length) {
          setMsg('База не обновила строку (проверь RLS в Supabase)', '#fca5a5');
          return;
        }
        if (window.PG_USER && String(window.PG_USER.id) === String(targetId) && window.state) {
          window.state.balance = newBal;
          if (typeof window.pgSyncWallet === 'function') window.pgSyncWallet(false);
        }
        setMsg('✅ Готово! Баланс ' + dispName + ': ' + newBal.toLocaleString('ru-RU') + ' ★', '#4ade80');
      } else {
        const startBal = Math.max(0, delta);
        const res = await fetch(SB_URL + '/rest/v1/pg_wallets', {
          method: 'POST',
          headers: {
            'apikey': SB_KEY,
            'Authorization': 'Bearer ' + SB_KEY,
            'Content-Type': 'application/json',
            'Prefer': 'return=representation'
          },
          body: JSON.stringify({ pg_id: rawTarget.toLowerCase(), username: rawTarget, first_name: rawTarget, balance: startBal })
        });
        if (!res.ok) {
          const errTxt = await res.text();
          setMsg('Ошибка создания (' + res.status + '): ' + errTxt, '#fca5a5');
          return;
        }
        setMsg('✅ Создан аккаунт @' + rawTarget + ': ' + startBal.toLocaleString('ru-RU') + ' ★', '#4ade80');
      }
      setTimeout(() => window.renderProfileAdminContent(), 900);
    } catch (e) {
      setMsg('Сбой сети: ' + (e.message || e), '#fca5a5');
    }
  };

  const sysActions = [
    ['give', 'Выдать деньги (VC)'], ['give_admin', 'Выдать деньги гл. админу'],
    ['take', 'Забрать деньги (VC)'], ['set_balance', 'Установить баланс вручную'],
    ['delete', 'Удалить аккаунт'], ['ban', 'Забанить пользователя'],
    ['unban', 'Разбанить пользователя'], ['list', 'Список аккаунтов (БД)'],
    ['inspect', 'Проверка аккаунта'], ['history', 'История действий игрока'],
    ['economy_total', 'Общее количество VC'], ['richest', '10 самых богатых'],
    ['create_promo', 'Создать промокод'], ['ban_history', 'История банов'],
    ['suspicious', 'Подозрительные действия'], ['online', 'Кто сейчас онлайн'],
    ['maintenance', 'Технические работы'], ['popup', 'Всплывающее уведомление']
  ];

  const sysFields = {
    give: ['Выдача денег (VC)', '<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
    give_admin: ['Выдать деньги главному администратору', '<label>Получатель: главный администратор (casebattle)</label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
    take: ['Забрать деньги (VC)', '<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
    set_balance: ['Установить баланс вручную', '<label>Ник<input name="username" required></label><label>Новый баланс VC<input name="balance" type="number" min="0" step="1" required></label>'],
    history: ['История действий пользователя', '<label>Ник<input name="username" required></label>'],
    ban_history: ['История банов', '<label>Ник<input name="username" required></label>'],
    create_promo: ['Создать промокод', '<label>Название промокода<input name="code" maxlength="32" required></label>'],
    popup: ['Создать всплывающее уведомление', '<label>Заголовок<input name="title" maxlength="100" required></label><label>Текст<textarea name="message" maxlength="1000" required></textarea></label><label style="flex-direction:row;align-items:center;gap:6px;"><input name="enabled" type="checkbox" checked style="width:auto;"> Показывать уведомление</label>'],
    delete: ['Удалить аккаунт', '<label>Ник<input name="username" required></label><label>Причина<textarea name="reason" required maxlength="500"></textarea></label>'],
    ban: ['Забанить пользователя', '<label>Ник<input name="username" required></label><label>Срок в днях<input name="days" type="number" min="1" max="36500" step="1" required></label><label>Причина<textarea name="reason" required maxlength="500"></textarea></label>'],
    unban: ['Разбанить пользователя', '<label>Ник<input name="username" required></label>'],
    inspect: ['Проверка аккаунта', '<label>Ник<input name="username" required></label>']
  };
  window.renderSystemAdminMenu = function () {
    const box = document.getElementById('admSystemBox');
    if (!box) return;
    box.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
      ${sysActions.map(([k, v]) => `<button type="button" onclick="window.openSysAction('${k}')" style="background:#1c2230;border:1px solid #2e384d;color:#e2e8f0;padding:8px;border-radius:6px;font-size:11px;font-weight:700;text-align:left;cursor:pointer;">${esc(v)}</button>`).join('')}
    </div>`;
  };

  window.openSysAction = async function (action) {
    const box = document.getElementById('admSystemBox');
    if (!box) return;
    const backBtn = '<button type="button" onclick="window.renderSystemAdminMenu()" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:5px 10px;border-radius:5px;font-size:11px;font-weight:800;margin-bottom:8px;cursor:pointer;">← Назад</button>';

    if (action === 'maintenance') {
      box.innerHTML = backBtn + '<div style="font-size:12px;">Загружаю...</div>';
      let s = { maintenance_mode: false, maintenance_message: 'Сайт временно закрыт.' };
      try {
        const r = await callServerAdmin({ action: 'site_control_get' });
        if (r && r.settings) s = r.settings;
      } catch (e) {
        const rows = await sbAdminReq('site_control?id=eq.1&select=*');
        if (Array.isArray(rows) && rows.length) s = rows[0];
      }
      box.innerHTML = backBtn + `<div style="font-size:12px;margin-bottom:6px;">Тех. работы: <b>${s.maintenance_mode ? 'ВКЛ' : 'ВЫКЛ'}</b></div>
        <form id="admSysForm" data-form="maintenance_set" style="display:grid;gap:6px;">
          <textarea name="message" style="width:100%;min-height:60px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:8px;font-size:12px;">${esc(s.maintenance_message || '')}</textarea>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="submit" name="enabled" value="true" style="background:#dc2626;border:0;color:#fff;padding:8px;border-radius:5px;font-size:11px;font-weight:800;">Включить</button>
            <button type="submit" name="enabled" value="false" style="background:#16a34a;border:0;color:#fff;padding:8px;border-radius:5px;font-size:11px;font-weight:800;">Выключить</button>
          </div>
          <div id="admSysFormMsg" style="font-size:12px;color:#93c5fd;"></div>
        </form>`;
      bindSysForm();
      return;
    }

    if (['list', 'economy_total', 'richest', 'online', 'suspicious'].includes(action)) {
      box.innerHTML = backBtn + '<div style="font-size:12px;">Загружаю...</div>';
      try {
        const r = await callServerAdmin({ action });
        if (action === 'economy_total') {
          box.innerHTML = backBtn + `<div style="padding:8px;background:#131722;border-radius:6px;font-size:12px;">Вся экономика: <b>${Number(r.total || 0).toLocaleString('ru-RU')} VC</b> • Аккаунтов: <b>${r.players || 0}</b></div>`;
        } else {
          const rows = r.accounts || r.events || [];
          box.innerHTML = backBtn + `<div style="max-height:220px;overflow:auto;background:#131722;padding:6px;border-radius:6px;font-size:11px;">${rows.length ? rows.map(x => `<div style="padding:4px 0;border-bottom:1px solid #1e2533;"><b>${esc(x.username)}</b> ${x.balance !== undefined ? '• ' + Number(x.balance).toLocaleString('ru-RU') + ' VC' : ''} ${x.reason ? '• ' + esc(x.reason) : ''}</div>`).join('') : 'Пусто'}</div>`;
        }
      } catch (e) {
        box.innerHTML = backBtn + `<div style="padding:8px;background:#2a171c;border-radius:6px;color:#fca5a5;font-size:12px;">${esc(e.message)}</div>`;
      }
      return;
    }

    const f = sysFields[action];
    if (f) {
      box.innerHTML = backBtn + `<style>#admSysForm label{display:flex;flex-direction:column;gap:4px;font-size:11px;color:#94a3b8;}#admSysForm input,#admSysForm textarea{width:100%;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:8px;font-size:12px;box-sizing:border-box;}</style>
        <div style="font-size:12px;font-weight:800;margin-bottom:6px;">${esc(f[0])}</div>
        <form id="admSysForm" data-form="${action}" style="display:grid;gap:6px;">${f[1]}
          <button type="submit" style="height:36px;border-radius:6px;border:1px solid #ff7d59;background:#d44d28;color:#fff;font-size:12px;font-weight:900;">Выполнить</button>
          <div id="admSysFormMsg" style="font-size:12px;color:#93c5fd;"></div>
        </form>`;
      bindSysForm();
    }
  };

  async function findWalletAny(raw) {
    const clean = String(raw || '').trim().replace(/^@/, '');
    if (!clean) return null;
    let rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(clean) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(clean) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) rows = await sbAdminReq('pg_wallets?first_name=ilike.*' + encodeURIComponent(clean) + '*&select=*');
    if (Array.isArray(rows) && rows.length) {
      rows.sort((a, b) => (/^\d+$/.test(String(b.pg_id)) ? 1 : 0) - (/^\d+$/.test(String(a.pg_id)) ? 1 : 0));
      return rows[0];
    }
    return null;
  }

  function bindSysForm() {
    const form = document.getElementById('admSysForm');
    if (!form) return;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const action = form.dataset.form;
      const payload = Object.fromEntries(new FormData(form).entries());
      payload.action = action;
      if (action === 'maintenance_set') payload.enabled = e.submitter?.value === 'true';
      if (action === 'popup') { payload.action = 'popup_set'; payload.enabled = payload.enabled === 'on'; }
      const msg = document.getElementById('admSysFormMsg');
      if (action === 'history' || action === 'inspect') {
        const w = await findWalletAny(payload.username);
        if (!w) { msg.innerHTML = '<span style="color:#fca5a5;">Игрок не найден в базе.</span>'; return; }
        const deps = await sbAdminReq('pg_deposits?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=10');
        const withs = await sbAdminReq('pg_withdrawals?pg_id=eq.' + encodeURIComponent(w.pg_id) + '&select=*&order=created_at.desc&limit=10');
        const lastSeen = w.updated_at ? new Date(w.updated_at).toLocaleString('ru-RU') : 'неизвестно';
        let html = `<div style="background:#131722;padding:8px;border-radius:6px;margin-top:6px;line-height:1.45;"><b>${esc(w.first_name || 'Игрок')}</b> (${w.username ? '@' + esc(w.username) : 'без юза'})<br>ID: <code>${esc(w.pg_id)}</code> • Баланс: <b style="color:#f59e0b;">${Math.floor(Number(w.balance)||0).toLocaleString('ru-RU')} ★</b><br>В сети: ${esc(lastSeen)}</div>`;
        if (action === 'history') {
          const all = [
            ...(Array.isArray(deps) ? deps : []).map(d => `• Пополнение: +${d.stars_to_credit} ★ (${d.rings_count} кол.) — <b>${esc(d.status)}</b>`),
            ...(Array.isArray(withs) ? withs : []).map(x => `• Вывод: ${x.stars_amount} ★ — <b>${esc(x.status)}</b>`)
          ];
          html += `<div style="background:#131722;padding:8px;border-radius:6px;margin-top:6px;"><b>История:</b><br>${all.length ? all.join('<br>') : 'Операций пока нет.'}</div>`;
        }
        msg.innerHTML = html;
        return;
      }
      msg.textContent = 'Выполняю...';
      try {
        const r = await callServerAdmin(payload);
        msg.textContent = 'Готово! ' + JSON.stringify(r);
      } catch (err) {
        msg.textContent = err.message || 'Ошибка.';
      }
    });
  }
  window.switchProfileAdminTab = function (tab) {
    activeAdminTab = tab;
    window.renderProfileAdminContent();
  };

  window.renderProfileAdminContent = async function () {
    const container = document.getElementById('profileAdminContainer');
    if (!container) return;

    const tabHeader = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <span style="font-size:12px;font-weight:900;color:#f59e0b;text-transform:uppercase;">⚡ Админ-панель (@anonim)</span>
        <div style="display:flex;gap:5px;">
          <button type="button" onclick="window.renderProfileAdminContent()" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:3px 8px;border-radius:5px;font-size:11px;cursor:pointer;">↻</button>
          <button type="button" onclick="window.toggleProfileAdmin()" style="background:#263044;border:1px solid #3a4763;color:#cbd5e1;padding:3px 8px;border-radius:5px;font-size:11px;cursor:pointer;">✕</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px;">
        <button type="button" onclick="window.switchProfileAdminTab('stars')" style="height:32px;border-radius:6px;border:1px solid ${activeAdminTab === 'stars' ? '#f59e0b' : '#2c3548'};background:${activeAdminTab === 'stars' ? 'rgba(245,158,11,0.22)' : '#131722'};color:${activeAdminTab === 'stars' ? '#fbbf24' : '#94a3b8'};font-size:11px;font-weight:900;cursor:pointer;">★ Звёзды и Игроки</button>
        <button type="button" onclick="window.switchProfileAdminTab('system')" style="height:32px;border-radius:6px;border:1px solid ${activeAdminTab === 'system' ? '#f59e0b' : '#2c3548'};background:${activeAdminTab === 'system' ? 'rgba(245,158,11,0.22)' : '#131722'};color:${activeAdminTab === 'system' ? '#fbbf24' : '#94a3b8'};font-size:11px;font-weight:900;cursor:pointer;">⚙ Управление и Бан</button>
      </div>`;

    if (activeAdminTab === 'system') {
      container.innerHTML = tabHeader + '<div id="admSystemBox"></div>';
      window.renderSystemAdminMenu();
      return;
    }

    container.innerHTML = tabHeader + '<div style="font-size:12px;color:#94a3b8;">Загружаю игроков...</div>';
    const deposits = await sbAdminReq('pg_deposits?status=eq.pending&select=*&order=created_at.desc&limit=30');
    cachedWallets = await sbAdminReq('pg_wallets?select=*&order=updated_at.desc&limit=10000');
    if (!Array.isArray(cachedWallets)) cachedWallets = [];
    const withdrawals = await sbAdminReq('pg_withdrawals?select=*&order=created_at.desc&limit=25');

    container.innerHTML = tabHeader + `
      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="font-size:11px;font-weight:800;color:#22c55e;margin-bottom:5px;">ПОПОЛНЕНИЯ КОЛЬЦАМИ (${Array.isArray(deposits) ? deposits.length : 0})</div>
        <div style="max-height:120px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
          ${(Array.isArray(deposits) && deposits.length) ? deposits.map(d => `
            <div style="display:flex;justify-content:space-between;align-items:center;background:#131722;padding:6px 8px;border-radius:5px;font-size:11px;">
              <span><b>${esc(d.username ? '@' + d.username : d.first_name)}</b> • ${d.rings_count} кол. (+${d.stars_to_credit} ★)</span>
              <div style="display:flex;gap:4px;">
                <button type="button" onclick="window.admApproveDeposit(${d.id}, '${d.pg_id}', '${d.username || ''}', '${(d.first_name || '').replace(/'/g, '')}', ${d.stars_to_credit})" style="background:#16a34a;border:0;color:#fff;padding:4px 7px;border-radius:4px;font-weight:800;">+★</button>
                <button type="button" onclick="window.admRejectDeposit(${d.id})" style="background:#dc2626;border:0;color:#fff;padding:4px 7px;border-radius:4px;font-weight:800;">✕</button>
              </div>
            </div>`).join('') : '<div style="font-size:11px;color:#64748b;">Новых пополнений нет</div>'}
        </div>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-bottom:6px;">ВЫДАЧА / СПИСАНИЕ ЗВЁЗД ★</div>
        <input type="text" id="admTargetUser" placeholder="@username или ID" style="width:100%;height:34px;background:#131722;border:1px solid #2e384d;border-radius:5px;color:#fff;padding:0 8px;font-size:12px;margin-bottom:6px;box-sizing:border-box;">
        <input type="number" id="admStarsVal" placeholder="Сумма звёзд ★ (например: 500 или -500)" style="width:100%;height:34px;background:#131722;border:1px solid #2e384d;border-radius:5px;color:#fff;padding:0 8px;font-size:12px;margin-bottom:6px;box-sizing:border-box;">
        <button type="button" onclick="window.admApplyBalance()" style="width:100%;height:36px;border-radius:6px;border:1px solid #ff7d59;background:linear-gradient(180deg,#eb643f 0%,#d44d28 100%);color:#fff;font-size:11px;font-weight:900;text-transform:uppercase;cursor:pointer;">Выдать / Изменить баланс</button>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;margin-bottom:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px;">
          <span style="font-size:11px;font-weight:800;color:#cbd5e1;">ВСЕ АККАУНТЫ (${cachedWallets.length})</span>
          <input type="text" id="admSearchUser" placeholder="Поиск..." oninput="window.admFilterWallets()" style="height:26px;width:120px;background:#131722;border:1px solid #2e384d;border-radius:4px;color:#fff;padding:0 6px;font-size:11px;">
        </div>
        <div id="admWalletsList" style="max-height:300px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;"></div>
      </div>

      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:9px;">
        <div style="font-size:11px;font-weight:800;color:#cbd5e1;margin-bottom:5px;">ЗАЯВКИ НА ВЫВОД (${Array.isArray(withdrawals) ? withdrawals.length : 0})</div>
        <div style="max-height:110px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
          ${(Array.isArray(withdrawals) && withdrawals.length) ? withdrawals.map(w => `<div style="display:flex;justify-content:space-between;align-items:center;background:#131722;padding:5px 8px;border-radius:5px;font-size:11px;">
            <span>@${esc(w.username || w.pg_id)} • <b>${w.rings_count} кол.</b> (${w.stars_amount} ★)</span>
            ${w.status === 'sent' ? '<span style="color:#22c55e;font-weight:800;">ОТПРАВЛЕНО</span>' : `<button type="button" onclick="window.admMarkWithdrawSent(${w.id})" style="background:#2563eb;border:0;color:#fff;padding:3px 7px;border-radius:4px;font-size:10px;font-weight:800;">Отправлено</button>`}
          </div>`).join('') : '<div style="font-size:11px;color:#64748b;">Заявок пока нет</div>'}
        </div>
      </div>`;
    window.admFilterWallets();
  };
  window.toggleProfileAdmin = function () {
    if (!checkIsOwner()) return;
    const box = document.getElementById('profileAdminContainer');
    if (!box) return;
    const isHidden = box.style.display === 'none' || !box.style.display;
    box.style.display = isHidden ? 'block' : 'none';
    if (isHidden) window.renderProfileAdminContent();
  };

  window.openOwnerAdminPanel = function () {
    const menu = document.getElementById('playerMenu');
    const backdrop = document.getElementById('playerMenuBackdrop');
    if (menu && !menu.classList.contains('open')) {
      menu.classList.add('open');
      if (backdrop) backdrop.classList.add('show');
    }
    const box = document.getElementById('profileAdminContainer');
    if (box) { box.style.display = 'block'; window.renderProfileAdminContent(); }
  };

  function syncOwnerButton() {
    const isOwner = checkIsOwner();
    const depBtn = document.getElementById('pgDepWithBtn');
    let admBtn = document.getElementById('ownerAdminMenuBtn');
    let admContainer = document.getElementById('profileAdminContainer');

    if (isOwner) {
      if (depBtn && !admBtn) {
        admBtn = document.createElement('button');
        admBtn.id = 'ownerAdminMenuBtn';
        admBtn.type = 'button';
        admBtn.textContent = '⚡ Админ-панель';
        admBtn.style.cssText = 'width:100%;margin-top:8px;height:38px;border-radius:6px;border:1px solid #f59e0b;background:rgba(245,158,11,0.18);color:#fbbf24;font-size:12px;font-weight:900;letter-spacing:0.5px;text-transform:uppercase;cursor:pointer;';
        admBtn.onclick = function () { window.toggleProfileAdmin(); };
        depBtn.insertAdjacentElement('afterend', admBtn);

        admContainer = document.createElement('div');
        admContainer.id = 'profileAdminContainer';
        admContainer.style.cssText = 'display:none;margin-top:10px;padding:10px;background:#141822;border:1px solid #333d52;border-radius:8px;color:#fff;';
        admBtn.insertAdjacentElement('afterend', admContainer);
      }
    } else {
      if (admBtn) admBtn.remove();
      if (admContainer) admContainer.remove();
    }
    document.getElementById('caseBattleAdminLauncher')?.remove();
    document.getElementById('caseBattleAdminPanel')?.remove();
  }

  document.addEventListener('DOMContentLoaded', syncOwnerButton);
  setInterval(syncOwnerButton, 600);
})();
