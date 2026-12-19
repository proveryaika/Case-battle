import re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

old_dep_ui = re.compile(r'\$\{isDep \? `.*?` : `', re.S)

new_dep_ui = """${isDep ? `
      <div style="background:#1c2230;border:1px solid #2c364b;border-radius:8px;padding:14px;margin-bottom:12px;">
        <div style="font-size:12px;color:#cbd5e1;line-height:1.45;">1. Отправьте подарок <b>Кольцо (100 ★)</b> на аккаунт владельца в PearGram:</div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#131722;border:1px solid #2e384d;border-radius:6px;padding:10px 12px;margin:10px 0;">
          <b style="font-size:15px;color:#f59e0b;">@anonim</b>
          <button type="button" onclick="navigator.clipboard?.writeText('@anonim');window.showToast&&window.showToast('Скопировано: @anonim')" style="background:#263044;border:1px solid #3a4763;color:#fff;padding:6px 12px;border-radius:5px;font-size:12px;font-weight:800;cursor:pointer;">Копировать</button>
        </div>
        <div style="font-size:12px;color:#94a3b8;line-height:1.45;margin-bottom:8px;">2. Укажите количество отправленных колец (1 кольцо = <b>85 ★</b>, комиссия 15%):</div>
        <input type="number" id="pgDepRingsInp" min="1" max="100" value="1" oninput="const r=Math.max(1,Math.floor(Number(this.value)||1));document.getElementById('pgDepRingCalc').innerHTML='К зачислению: <b style=color:#22c55e>'+(r*85)+' ★</b> ('+r+' кол.)'" style="width:100%;height:40px;background:#131722;border:1px solid #2e384d;border-radius:6px;color:#fff;padding:0 12px;font-size:14px;font-weight:800;box-sizing:border-box;">
        <div id="pgDepRingCalc" style="font-size:12px;color:#22c55e;margin-top:6px;">К зачислению: <b>85 ★</b> (1 кол.)</div>
      </div>
      <button type="button" onclick="window.pgSendRingDeposit()" style="width:100%;height:42px;border-radius:6px;border:1px solid #ff7d59;background:linear-gradient(180deg,#eb643f 0%,#d44d28 100%);color:#fff;font-size:13px;font-weight:900;text-transform:uppercase;cursor:pointer;">Я отправил кольцо ★</button>
    ` : `"""

assert old_dep_ui.search(html), "Блок isDep не найден"
html = old_dep_ui.sub(new_dep_ui, html, count=1)

old_fn = re.compile(r'window\.pgCreateBotDeposit = async function\(\) \{.*?\};', re.S)
new_fn = """window.pgSendRingDeposit = async function() {
  const rings = Math.max(1, Math.min(100, Math.floor(Number(document.getElementById('pgDepRingsInp')?.value) || 1)));
  const net = rings * 85;
  const u = window.PG_USER || { id: 'guest', username: '', first_name: 'Игрок' };
  const url = "https://" + "iwykzelkwmeyodfhqcwa" + ".supabase.co/rest/v1/pg_deposits";
  const key = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify({ pg_id: String(u.id), username: u.username || '', first_name: u.first_name || 'Игрок', rings_count: rings, stars_to_credit: net, status: 'pending' })
  });
  if (!res.ok) { if (typeof window.showToast === 'function') window.showToast('Ошибка БД (' + res.status + ')'); return; }
  if (typeof window.showToast === 'function') window.showToast('Заявка на ' + net + ' ★ отправлена @anonim!');
  document.getElementById('starsModalBack').style.display = 'none';
};"""

html = old_fn.sub(new_fn, html, count=1)
with open("index.html", "w", encoding="utf-8") as f:
    f.write(html)
print("Окно пополнения кольцами на @anonim готово!")
