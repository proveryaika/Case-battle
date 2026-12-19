import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

old_modal = re.compile(r'<div id="starsModalBack".*?</body>', re.S)

new_modal = """<div id="starsModalBack" style="display:none;position:fixed;inset:0;z-index:9999999;background:rgba(8,11,18,0.88);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:14px;" onclick="if(event.target===this)this.style.display='none'">
  <div id="starsModalBox" style="width:100%;max-width:430px;background:#161b26;border:1px solid #2b3447;border-radius:10px;padding:18px;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,0.8);"></div>
</div>
<script>
window.openStarsModal = function(tab) {
  if (typeof closePlayerMenu === 'function') closePlayerMenu();
  const back = document.getElementById('starsModalBack'), box = document.getElementById('starsModalBox');
  if (!back || !box) return;
  const bal = Math.floor(Number((window.state && window.state.balance) || 0));
  const isDep = (tab !== 'withdraw');

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
      <h2 style="margin:0;font-size:17px;font-weight:900;text-transform:uppercase;">Пополнение / Вывод ★</h2>
      <button type="button" onclick="document.getElementById('starsModalBack').style.display='none'" style="background:#222938;border:1px solid #343f56;color:#cbd5e1;width:30px;height:30px;border-radius:6px;cursor:pointer;font-weight:800;">✕</button>
    </div>
    <div style="font-size:12px;color:#f59e0b;font-weight:700;margin-bottom:12px;">Ваш баланс: ${bal.toLocaleString('ru-RU')} ★</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
      <button type="button" onclick="window.openStarsModal('deposit')" style="height:38px;border-radius:6px;border:1px solid ${isDep?'#ff7d59':'#2c3548'};background:${isDep?'#e85d38':'#1b212e'};color:${isDep?'#fff':'#8f9bb3'};font-size:12px;font-weight:800;cursor:pointer;text-transform:uppercase;">Пополнить ★</button>
      <button type="button" onclick="window.openStarsModal('withdraw')" style="height:38px;border-radius:6px;border:1px solid ${!isDep?'#ff7d59':'#2c3548'};background:${!isDep?'#e85d38':'#1b212e'};color:${!isDep?'#fff':'#8f9bb3'};font-size:12px;font-weight:800;cursor:pointer;text-transform:uppercase;">Вывести ★</button>
    </div>
    ${isDep ? `
      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:14px;margin-bottom:12px;">
        <div style="font-size:12px;color:#cbd5e1;line-height:1.45;">Введите сумму пополнения в звёздах ★ (комиссия <b>15%</b>):</div>
        <input type="number" id="pgDepStarsInput" min="10" max="100000" placeholder="Например: 100" oninput="const v=Math.floor(Number(this.value)||0);const net=Math.floor(v*0.85);document.getElementById('pgDepCalc').innerHTML=v<10?'Минимум 10 ★':'К оплате в боте: <b>'+v+' ★</b> • Комиссия 15%: <b>-'+(v-net)+' ★</b><br>На баланс поступит: <b style=color:#22c55e>'+net+' ★</b>'" style="width:100%;height:42px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 12px;font-size:14px;font-weight:800;margin:10px 0 8px;box-sizing:border-box;">
        <div id="pgDepCalc" style="font-size:12px;color:#94a3b8;">Минимум 10 ★ • Бот @casebattle_bot пришлёт счёт на оплату</div>
      </div>
      <button type="button" onclick="window.pgCreateBotDeposit()" style="width:100%;height:42px;border-radius:6px;border:1px solid #ff7d59;background:linear-gradient(180deg,#eb643f 0%,#d44d28 100%);color:#fff;font-size:13px;font-weight:900;text-transform:uppercase;cursor:pointer;">Оплатить через бота ★</button>
    ` : `
      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:14px;margin-bottom:12px;">
        <div style="font-size:12px;color:#94a3b8;line-height:1.45;">Вывод звёздами ★ через бота • Комиссия: <b>20%</b> • Лимит: <b>30.000 ★ / 24 ч</b>.</div>
        <input type="number" id="pgWithStarsInput" min="50" max="30000" placeholder="Сумма звёзд (от 50 до 30000)" oninput="const v=Math.floor(Number(this.value)||0);const net=Math.floor(v*0.80);document.getElementById('pgWithCalc').innerHTML=v<50?'Минимум 50 ★':'Списание с баланса: <b>'+v+' ★</b> • Комиссия 20%: <b>-'+(v-net)+' ★</b><br>К выплате звёздами: <b style=color:#22c55e>'+net+' ★</b>'" style="width:100%;height:42px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 12px;font-size:14px;font-weight:800;margin:10px 0 8px;box-sizing:border-box;">
        <div id="pgWithCalc" style="font-size:12px;color:#cbd5e1;">Минимум 50 ★ (с учётом комиссии 20%)</div>
      </div>
      <button type="button" onclick="window.pgCreateBotWithdraw()" style="width:100%;height:42px;border-radius:6px;border:1px solid #ff7d59;background:linear-gradient(180deg,#eb643f 0%,#d44d28 100%);color:#fff;font-size:13px;font-weight:900;text-transform:uppercase;cursor:pointer;">Вывести звёзды ★</button>
    `}
  `;
  back.style.display = 'flex';
};

window.pgCreateBotDeposit = async function() {
  const gross = Math.floor(Number(document.getElementById('pgDepStarsInput')?.value) || 0);
  if (gross < 10) { if (typeof window.showToast === 'function') window.showToast('Минимальная сумма — 10 ★'); return; }
  const net = Math.floor(gross * 0.85);
  const u = window.PG_USER || { id: 'guest', username: '', first_name: 'Игрок' };
  const url = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co/rest/v1/pg_deposits";
  const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify({ pg_id: String(u.id), username: u.username || '', first_name: u.first_name || 'Игрок', rings_count: gross, stars_to_credit: net, status: 'invoice_sent' })
  });
  if (!res.ok) { if (typeof window.showToast === 'function') window.showToast('Ошибка БД (' + res.status + ')'); return; }
  if (typeof window.showToast === 'function') window.showToast('Счёт на ' + gross + ' ★ отправлен вам в бот @casebattle_bot!');
  document.getElementById('starsModalBack').style.display = 'none';
};

window.pgCreateBotWithdraw = async function() {
  const gross = Math.floor(Number(document.getElementById('pgWithStarsInput')?.value) || 0);
  if (gross < 50 || gross > 30000) { if (typeof window.showToast === 'function') window.showToast('Укажите сумму от 50 до 30 000 ★'); return; }
  const curBal = Number(window.state && window.state.balance) || 0;
  if (curBal < gross) { if (typeof window.showToast === 'function') window.showToast('Недостаточно звёзд на балансе!'); return; }
  const net = Math.floor(gross * 0.80);
  const u = window.PG_USER || { id: 'guest', username: '', first_name: 'Игрок' };
  const sbBase = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co/rest/v1/";
  const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const rCheck = await fetch(sbBase + 'pg_withdrawals?pg_id=eq.' + encodeURIComponent(u.id) + '&created_at=gte.' + encodeURIComponent(since) + '&select=rub_spent', { headers: { 'apikey': key, 'Authorization': 'Bearer ' + key } });
  const recent = rCheck.ok ? await rCheck.json() : new Array();
  const used = Array.isArray(recent) ? recent.reduce((s, x) => s + (Number(x.rub_spent) || 0), 0) : 0;
  if (used + gross > 30000) { if (typeof window.showToast === 'function') window.showToast('Превышен лимит 30 000 ★ / 24 ч!'); return; }

  window.state.balance = Math.max(0, curBal - gross);
  if (typeof window.pgSyncWallet === 'function') await window.pgSyncWallet(true);
  await fetch(sbBase + 'pg_withdrawals', {
    method: 'POST',
    headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ pg_id: String(u.id), username: u.username || '', stars_amount: net, rings_count: net, rub_spent: gross, status: 'pending' })
  });
  if (typeof window.showToast === 'function') window.showToast('Заявка на вывод ' + net + ' ★ (комиссия 20%) отправлена в бот!');
  document.getElementById('starsModalBack').style.display = 'none';
};
</script>
</body>"""

assert old_modal.search(html), "starsModalBack не найден"
html = old_modal.sub(new_modal, html, count=1)
with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)
print("Блок 3 выполнен!")
