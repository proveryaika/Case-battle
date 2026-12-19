(function () {
  const OWNER_USER = 'anonim';
  const OWNER_ID = '1780243353';

  function extractPgUser() {
    try {
      const wa = window.Telegram && window.Telegram.WebApp;
      if (wa && wa.initDataUnsafe && wa.initDataUnsafe.user) return wa.initDataUnsafe.user;
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      const rawSearch = (window.location.search || '').replace(/^\?/, '');
      const params = new URLSearchParams(rawHash || rawSearch);
      const tgData = params.get('tgWebAppData') || (wa && wa.initData);
      if (tgData) {
        const inner = new URLSearchParams(tgData);
        const uStr = inner.get('user');
        if (uStr) return JSON.parse(uStr);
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
    const url = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co";
    const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
    const res = await fetch(url + '/rest/v1/' + path, {
      ...opts,
      headers: {
        'apikey': key,
        'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
        ...(opts && opts.headers ? opts.headers : {})
      }
    });
    if (!res.ok) return [];
    return res.json();
  }
  let cachedWallets = [];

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
    window.openOwnerAdminPanel();
  };

  window.admRejectDeposit = async function (depId) {
    if (!checkIsOwner()) return;
    await sbAdminReq('pg_deposits?id=eq.' + depId, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) });
    window.openOwnerAdminPanel();
  };

  window.admMarkWithdrawSent = async function (wId) {
    if (!checkIsOwner()) return;
    await sbAdminReq('pg_withdrawals?id=eq.' + wId, { method: 'PATCH', body: JSON.stringify({ status: 'sent' }) });
    if (typeof window.showToast === 'function') window.showToast('Вывод #' + wId + ' отмечен отправленным!');
    window.openOwnerAdminPanel();
  };

  window.admFilterWallets = function () {
    const q = String(document.getElementById('admSearchUser')?.value || '').trim().toLowerCase().replace(/^@/, '');
    const listBox = document.getElementById('admWalletsList');
    if (!listBox) return;
    const filtered = cachedWallets.filter(w => {
      if (!q) return true;
      return String(w.username || '').toLowerCase().includes(q) || String(w.first_name || '').toLowerCase().includes(q) || String(w.pg_id || '').toLowerCase().includes(q);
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
        ? '<span style="display:inline-flex;align-items:center;gap:5px;color:#22c55e;font-weight:800;font-size:11px;"><span style="width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 6px #22c55e;"></span>Онлайн</span>'
        : '<span style="display:inline-flex;align-items:center;gap:5px;color:#64748b;font-weight:700;font-size:11px;"><span style="width:7px;height:7px;border-radius:50%;background:#64748b;"></span>Оффлайн</span>';

      return `
        <div onclick="window.admPickUser('${String(pickVal).replace(/'/g, "\'")}')" style="display:flex;justify-content:space-between;align-items:center;background:#131722;border:1px solid ${isOnline ? '#22c55e44' : '#252d3f'};padding:9px 11px;border-radius:6px;font-size:12px;cursor:pointer;">
          <div style="min-width:0;padding-right:8px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${nick}</span>
              ${statusHtml}
            </div>
            <div style="font-size:11px;color:#38bdf8;font-weight:700;margin-top:2px;">${uname} <span style="color:#64748b;font-weight:400;">• ID: ${w.pg_id}</span></div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <div style="font-size:10px;color:#8f9bb3;">Баланс в боте</div>
            <b style="color:#f59e0b;font-size:13px;">${bal} ★</b>
          </div>
        </div>
      `;
    }).join('');
  };
  window.openOwnerAdminPanel = async function () {
    if (!checkIsOwner()) return;
    if (typeof window.closePlayerMenu === 'function') window.closePlayerMenu();
    let back = document.getElementById('ownerAdminModal');
    if (!back) {
      back = document.createElement('div');
      back.id = 'ownerAdminModal';
      back.style.cssText = 'position:fixed;inset:0;z-index:9999999;background:rgba(8,11,18,0.9);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:14px;overflow-y:auto;';
      back.onclick = function (e) { if (e.target === back) back.style.display = 'none'; };
      document.body.appendChild(back);
    }
    back.style.display = 'flex';
    back.innerHTML = '<div style="width:100%;max-width:480px;background:#161b26;border:1px solid #2b3447;border-radius:10px;padding:18px;color:#fff;">Загрузка данных...</div>';

    const deposits = await sbAdminReq('pg_deposits?status=eq.pending&select=*&order=created_at.desc&limit=30');
    cachedWallets = await sbAdminReq('pg_wallets?select=*&order=updated_at.desc&limit=10000');
    if (!Array.isArray(cachedWallets)) cachedWallets = [];
    const withdrawals = await sbAdminReq('pg_withdrawals?select=*&order=created_at.desc&limit=25');

    back.innerHTML = `
      <div style="width:100%;max-width:480px;max-height:88vh;overflow-y:auto;background:#161b26;border:1px solid #2b3447;border-radius:10px;padding:18px;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.85);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
          <h2 style="margin:0;font-size:17px;font-weight:900;text-transform:uppercase;color:#f59e0b;">Админ-панель (@anonim)</h2>
          <button type="button" onclick="document.getElementById('ownerAdminModal').style.display='none'" style="background:#222938;border:1px solid #343f56;color:#cbd5e1;width:30px;height:30px;border-radius:6px;cursor:pointer;font-weight:800;">✕</button>
        </div>

        <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:12px;margin-bottom:14px;">
          <div style="font-size:12px;font-weight:800;color:#22c55e;margin-bottom:8px;text-transform:uppercase;">Ожидающие пополнения кольцами (${Array.isArray(deposits) ? deposits.length : 0})</div>
          <div style="max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
            ${(Array.isArray(deposits) && deposits.length) ? deposits.map(d => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;background:#131722;padding:8px 10px;border-radius:5px;font-size:12px;">
                <div><b>${d.username ? '@' + d.username : d.first_name}</b> • ${d.rings_count} кол. (+${d.stars_to_credit} ★)</div>
                <div style="display:flex;gap:4px;">
                  <button type="button" onclick="window.admApproveDeposit(${d.id}, '${d.pg_id}', '${d.username || ''}', '${(d.first_name || '').replace(/'/g, '')}', ${d.stars_to_credit})" style="background:#16a34a;border:0;color:#fff;padding:5px 8px;border-radius:4px;font-size:11px;font-weight:800;cursor:pointer;">+★</button>
                  <button type="button" onclick="window.admRejectDeposit(${d.id})" style="background:#dc2626;border:0;color:#fff;padding:5px 8px;border-radius:4px;font-size:11px;font-weight:800;cursor:pointer;">✕</button>
                </div>
              </div>
            `).join('') : '<div style="font-size:12px;color:#64748b;">Новых пополнений нет</div>'}
          </div>
        </div>

        <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:12px;margin-bottom:14px;">
          <div style="font-size:12px;font-weight:800;color:#cbd5e1;margin-bottom:8px;text-transform:uppercase;">Выдача / списание звёзд по @username ★</div>
          <input type="text" id="admTargetUser" placeholder="Введите @username (или ID)" style="width:100%;height:38px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 10px;font-size:13px;margin-bottom:8px;box-sizing:border-box;">
          <input type="number" id="admStarsVal" placeholder="Сумма звёзд ★ (например: 500 или -500)" style="width:100%;height:38px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 10px;font-size:13px;margin-bottom:8px;box-sizing:border-box;">
          <button type="button" onclick="window.admApplyBalance()" style="width:100%;height:40px;border-radius:6px;border:1px solid #ff7d59;background:linear-gradient(180deg,#eb643f 0%,#d44d28 100%);color:#fff;font-size:12px;font-weight:900;text-transform:uppercase;cursor:pointer;">Выдать / Изменить баланс</button>
        </div>

        <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:12px;margin-bottom:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:6px;"><span style="font-size:12px;font-weight:800;color:#cbd5e1;text-transform:uppercase;">Все аккаунты (${cachedWallets.length})</span><button type="button" onclick="window.openOwnerAdminPanel()" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:3px 7px;border-radius:4px;font-size:11px;cursor:pointer;">↻</button></div>
            <input type="text" id="admSearchUser" placeholder="Поиск ника / @user..." oninput="window.admFilterWallets()" style="height:30px;width:155px;background:#131722;border:1px solid #2e384d;border-radius:5px;color:#fff;padding:0 8px;font-size:12px;">
          </div>
          <div id="admWalletsList" style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;"></div>
        </div>

        <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:12px;">
          <div style="font-size:12px;font-weight:800;color:#cbd5e1;margin-bottom:8px;text-transform:uppercase;">Заявки на вывод колец (${Array.isArray(withdrawals) ? withdrawals.length : 0})</div>
          <div style="max-height:140px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
            ${(Array.isArray(withdrawals) && withdrawals.length) ? withdrawals.map(w => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;background:#131722;padding:7px 10px;border-radius:5px;font-size:12px;">
                <span>@${w.username || w.pg_id} • <b>${w.rings_count} кол.</b> (${w.stars_amount} ★)</span>
                ${w.status === 'sent'
                  ? '<span style="color:#22c55e;font-weight:800;">ОТПРАВЛЕНО</span>'
                  : `<button type="button" onclick="window.admMarkWithdrawSent(${w.id})" style="background:#2563eb;border:0;color:#fff;padding:4px 8px;border-radius:4px;font-size:11px;font-weight:800;cursor:pointer;">Отправлено</button>`}
              </div>
            `).join('') : '<div style="font-size:12px;color:#64748b;">Заявок на вывод пока нет</div>'}
          </div>
        </div>
      </div>
    `;
    window.admFilterWallets();
  };
  window.admApplyBalance = async function () {
    if (!checkIsOwner()) return;
    const rawTarget = String(document.getElementById('admTargetUser')?.value || '').trim().replace(/^@/, '');
    const delta = Math.floor(Number(document.getElementById('admStarsVal')?.value) || 0);
    if (!rawTarget || !delta) {
      if (typeof window.showToast === 'function') window.showToast('Введите @username и количество звёзд ★');
      return;
    }
    let rows = await sbAdminReq('pg_wallets?username=ilike.' + encodeURIComponent(rawTarget) + '&select=*');
    if (!Array.isArray(rows) || !rows.length) {
      rows = await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(rawTarget) + '&select=*');
    }
    if (Array.isArray(rows) && rows.length) {
      const targetId = rows[0].pg_id;
      const dispName = rows[0].username ? '@' + rows[0].username : (rows[0].first_name || targetId);
      const newBal = Math.max(0, (Number(rows[0].balance) || 0) + delta);
      await sbAdminReq('pg_wallets?pg_id=eq.' + encodeURIComponent(targetId), {
        method: 'PATCH',
        body: JSON.stringify({ balance: newBal, updated_at: new Date().toISOString() })
      });
      if (window.PG_USER && String(window.PG_USER.id) === String(targetId) && window.state) window.state.balance = newBal;
      if (typeof window.showToast === 'function') window.showToast('Баланс ' + dispName + ': ' + newBal.toLocaleString('ru-RU') + ' ★');
    } else {
      const startBal = Math.max(0, delta);
      await sbAdminReq('pg_wallets', {
        method: 'POST',
        body: JSON.stringify({ pg_id: rawTarget.toLowerCase(), username: rawTarget, first_name: rawTarget, balance: startBal })
      });
      if (typeof window.showToast === 'function') window.showToast('Создан аккаунт @' + rawTarget + ' с балансом ' + startBal.toLocaleString('ru-RU') + ' ★');
    }
    window.openOwnerAdminPanel();
  };

  function syncOwnerButton() {
    const isOwner = checkIsOwner();
    const depBtn = document.getElementById('pgDepWithBtn');
    let admBtn = document.getElementById('ownerAdminMenuBtn');
    if (isOwner) {
      if (depBtn && !admBtn) {
        admBtn = document.createElement('button');
        admBtn.id = 'ownerAdminMenuBtn';
        admBtn.type = 'button';
        admBtn.textContent = 'Админ-панель';
        admBtn.style.cssText = 'width:100%;margin-top:8px;height:38px;border-radius:6px;border:1px solid #f59e0b;background:rgba(245,158,11,0.16);color:#fbbf24;font-size:12px;font-weight:900;letter-spacing:0.5px;text-transform:uppercase;cursor:pointer;';
        admBtn.onclick = function () { window.openOwnerAdminPanel(); };
        depBtn.insertAdjacentElement('afterend', admBtn);
      }
    } else {
      if (admBtn) admBtn.remove();
      document.querySelectorAll('button, a, div, span').forEach(el => {
        if (el.children.length === 0 && el.textContent.trim().toUpperCase() === 'ADMIN') {
          const box = el.closest('button, a, .admin-fab, .admin-btn') || el;
          box.style.setProperty('display', 'none', 'important');
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', syncOwnerButton);
  setInterval(syncOwnerButton, 600);
})();
