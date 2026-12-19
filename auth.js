(() => {
  const SUPABASE_URL = "https://iwykzelkwmeyodfhqcwa.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "case-battle-auth-v1" } });
  const gate = document.getElementById("authGate");
  const form = document.getElementById("authForm");
  const usernameInput = document.getElementById("authUsername");
  const passwordInput = document.getElementById("authPassword");
  const submit = document.getElementById("authSubmit");
  const errorBox = document.getElementById("authError");
  const accountButton = document.getElementById("authAccount");
  const loginTab = document.getElementById("authLoginTab");
  const registerTab = document.getElementById("authRegisterTab");
  let mode = "login";
  let heartbeatTimer = null;

  // Admin UI is exposed only for the dedicated "casebattle" account.
  // Any future admin actions must also be authorized server-side.
  function setupAdminPanel(isAdmin) { document.getElementById("caseBattleAdminLauncher")?.remove(); document.getElementById("caseBattleAdminPanel")?.remove(); return;
    let launcher = document.getElementById("caseBattleAdminLauncher");
    let panel = document.getElementById("caseBattleAdminPanel");
    if (!isAdmin) { launcher?.remove(); panel?.remove(); return; }
    if (launcher && panel) return;
    if (!document.getElementById("caseBattleAdminStyles")) {
      const style = document.createElement("style");
      style.id = "caseBattleAdminStyles";
      style.textContent = "#caseBattleAdminLauncher{position:fixed;z-index:10020;left:18px;top:auto;right:auto;bottom:92px;width:62px;height:34px;min-width:62px;max-width:62px;min-height:34px;max-height:34px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border:1px solid #e86b45;background:#202631;color:#fff;border-radius:9px;padding:0;font:800 11px/1 Arial,sans-serif;letter-spacing:1px;box-shadow:0 6px 22px #0008;cursor:grab;touch-action:none;user-select:none}\n#caseBattleAdminLauncher:active{cursor:grabbing}\n#caseBattleAdminPanel{position:fixed;z-index:10030;left:50%;top:50%;right:auto;bottom:auto;transform:translate(-50%,-50%);width:50vw;height:50vh;max-width:calc(100vw - 20px);max-height:calc(100vh - 20px);box-sizing:border-box;background:#171c27;border:1px solid #3b4658;border-radius:12px;box-shadow:0 18px 60px #000b;color:#f1f3f8;overflow:hidden;display:none}\n#caseBattleAdminPanel.is-open{display:flex;flex-direction:column}\n#caseBattleAdminPanel .cb-admin-head{height:42px;min-height:42px;display:flex;align-items:center;justify-content:space-between;padding:0 10px 0 14px;background:#202735;border-bottom:1px solid #364153;cursor:grab;touch-action:none;user-select:none;font:800 12px Arial,sans-serif;letter-spacing:.7px}\n#caseBattleAdminPanel .cb-admin-head:active{cursor:grabbing}\n#caseBattleAdminPanel .cb-admin-close{border:0;background:transparent;color:#c5ccda;font-size:23px;line-height:1;padding:3px 6px;cursor:pointer}\n#caseBattleAdminPanel .cb-admin-body{flex:1;min-height:0}\n@media(max-width:600px){#caseBattleAdminLauncher{left:12px;bottom:78px;width:62px;height:34px;min-width:62px;max-width:62px}#caseBattleAdminPanel{width:90vw;height:78vh}}\n#caseBattleAdminPanel .cb-admin-body{padding:14px;overflow:auto;box-sizing:border-box;font:13px Arial,sans-serif}\n.cb-admin-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.cb-admin-action,.cb-admin-back,.cb-admin-submit{border:1px solid #465267;background:#252e3d;color:#f4f6fb;border-radius:8px;padding:11px 9px;font-weight:700;cursor:pointer;text-align:left}\n.cb-admin-action:hover,.cb-admin-back:hover{border-color:#e87950;background:#303b4d}\n.cb-admin-form{display:grid;gap:10px;max-width:540px}\n.cb-admin-form h3{margin:0 0 3px;font-size:16px}\n.cb-admin-form label{display:grid;gap:5px;color:#aeb8c9;font-size:12px}\n.cb-admin-form input,.cb-admin-form textarea{width:100%;box-sizing:border-box;border:1px solid #465267;background:#101722;color:#fff;border-radius:7px;padding:11px;font:14px Arial,sans-serif;outline:none}\n.cb-admin-form textarea{min-height:75px;resize:vertical}\n.cb-admin-submit{background:#a84b37;border-color:#d16a4a;text-align:center}\n.cb-admin-msg{padding:9px;border-radius:7px;background:#202b39;color:#dce7f3;min-height:16px;overflow-wrap:anywhere}\n.cb-admin-table{width:100%;border-collapse:collapse;font-size:12px}\n.cb-admin-table th,.cb-admin-table td{padding:8px 6px;border-bottom:1px solid #354052;text-align:left}\n.cb-admin-table th{color:#aeb8c9;position:sticky;top:0;background:#171c27}\n.cb-admin-scroll{max-height:300px;overflow:auto}\n@media(max-width:600px){.cb-admin-menu{grid-template-columns:1fr}.cb-admin-table{font-size:11px}}";
      document.head.appendChild(style);
    }
    launcher = document.createElement("button");
    launcher.type = "button";
    launcher.id = "caseBattleAdminLauncher";
    launcher.textContent = "ADMIN";
    launcher.setAttribute("aria-label", "Открыть админ-панель");
    launcher.title = "Зажми и перетащи плашку";
    panel = document.createElement("section");
    panel.id = "caseBattleAdminPanel";
    panel.setAttribute("aria-label", "Админ-панель");
    panel.innerHTML = '<div class="cb-admin-head"><span>АДМИН-ПАНЕЛЬ</span><button class="cb-admin-close" type="button" aria-label="Закрыть">×</button></div><div class="cb-admin-body"></div>';
    document.body.append(launcher, panel);
    const head = panel.querySelector(".cb-admin-head");
    panel.querySelector(".cb-admin-close").addEventListener("click", () => panel.classList.remove("is-open"));
    function draggable(element, handle, opensPanel) {
      let sx=0, sy=0, ox=0, oy=0, moved=false, active=false, pid=null;
      handle.addEventListener("pointerdown", event => {
        if (event.button !== undefined && event.button !== 0) return;
        const rect=element.getBoundingClientRect();
        sx=event.clientX; sy=event.clientY; ox=rect.left; oy=rect.top;
        moved=false; active=true; pid=event.pointerId;
        handle.setPointerCapture?.(pid);
        event.preventDefault();
      });
      handle.addEventListener("pointermove", event => {
        if (!active || event.pointerId !== pid) return;
        const dx=event.clientX-sx, dy=event.clientY-sy;
        if (Math.abs(dx)+Math.abs(dy)>4) moved=true;
        if (!moved) return;
        const maxX=Math.max(0,innerWidth-element.offsetWidth);
        const maxY=Math.max(0,innerHeight-element.offsetHeight);
        element.style.left=Math.max(0,Math.min(maxX,ox+dx))+"px";
        element.style.top=Math.max(0,Math.min(maxY,oy+dy))+"px";
        element.style.right="auto";
        element.style.bottom="auto";
        if (element===panel) element.style.transform="none";
      });
      const stop=event => {
        if (!active || (event.pointerId !== undefined && event.pointerId !== pid)) return;
        active=false;
        if (opensPanel && !moved) panel.classList.add("is-open");
      };
      handle.addEventListener("pointerup",stop);
      handle.addEventListener("pointercancel",stop);
    }

    draggable(launcher,launcher,true);
    draggable(panel,head,false);
    const body = panel.querySelector(".cb-admin-body");
    const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const actions = [["give","Выдать деньги"],["give_admin","Выдать деньги главному администратору"],["take","Забрать деньги"],["set_balance","Установить баланс вручную"],["delete","Удалить аккаунт"],["ban","Забанить пользователя"],["unban","Разбанить пользователя"],["list","Список аккаунтов"],["inspect","Проверка аккаунта"],["history","История действий пользователя"],["economy_total","Общее количество VC"],["richest","10 самых богатых"],["create_promo","Создать промокод"],["ban_history","История банов"],["suspicious","Подозрительные действия"],["online","Кто сейчас онлайн"],["maintenance","Технические работы"],["popup","Всплывающее уведомление"]];
    const call = async payload => {
      const {data} = await client.auth.getSession();
      if(!data.session?.access_token) throw new Error("Сессия администратора истекла.");
      const res = await fetch(SUPABASE_URL+"/functions/v1/admin-users",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY,"Authorization":"Bearer "+data.session.access_token},body:JSON.stringify(payload)});
      const out = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(out.error||"Ошибка сервера.");
      return out;
    };
    const menu = () => { body.innerHTML='<div class="cb-admin-menu">'+actions.map(([k,v])=>'<button class="cb-admin-action" type="button" data-action="'+k+'">'+v+'</button>').join("")+'</div><div class="cb-admin-msg" style="margin-top:12px">Выбери функцию.</div>'; };
    const fields = {
      give:["Выдача денег",'<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
      give_admin:["Выдать деньги главному администратору",'<label>Получатель: главный администратор (casebattle)</label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
      take:["Забрать деньги",'<label>Ник<input name="username" required></label><label>Сумма VC<input name="amount" type="number" min="1" step="1" required></label>'],
      set_balance:["Установить баланс вручную",'<label>Ник<input name="username" required></label><label>Новый баланс VC<input name="balance" type="number" min="0" step="1" required></label>'],
      history:["История действий пользователя",'<label>Ник<input name="username" required></label>'],
      ban_history:["История банов",'<label>Ник<input name="username" required></label>'],
      create_promo:["Создать промокод (пока не активен)",'<label>Название промокода<input name="code" maxlength="32" required></label><p>Промокод сохранится, но пока ничего не выдаёт.</p>'],
      popup:["Создать всплывающее уведомление",'<label>Заголовок<input name="title" maxlength="100" required></label><label>Текст<textarea name="message" maxlength="1000" required></textarea></label><label><input name="enabled" type="checkbox" checked> Показывать уведомление</label>'],
      delete:["Удалить аккаунт",'<label>Ник<input name="username" required></label><label>Причина<textarea name="reason" required maxlength="500"></textarea></label>'],
      ban:["Забанить пользователя",'<label>Ник<input name="username" required></label><label>Срок в днях<input name="days" type="number" min="1" max="36500" step="1" required></label><label>Причина<textarea name="reason" required maxlength="500"></textarea></label>'],
      unban:["Разбанить пользователя",'<label>Ник<input name="username" required></label>'],
      inspect:["Проверка аккаунта",'<label>Ник<input name="username" required></label>']
    };
    const formView = k => { const f=fields[k]; body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><form class="cb-admin-form" data-form="'+k+'" style="margin-top:12px"><h3>'+f[0]+'</h3>'+f[1]+'<button class="cb-admin-submit" type="submit">Выполнить</button><div class="cb-admin-msg" aria-live="polite"></div></form>'; };
    const tableView = (title, rows, columns) => {
      body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><h3>'+esc(title)+'</h3><div class="cb-admin-scroll"><table class="cb-admin-table"><thead><tr>'+columns.map(x=>'<th>'+esc(x[1])+'</th>').join('')+'</tr></thead><tbody>'+((rows||[]).map(row=>'<tr>'+columns.map(x=>'<td>'+esc(x[2](row))+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="'+columns.length+'">Записей пока нет.</td></tr>')+'</tbody></table></div>';
    };
    const dataView = async (action, title, columns) => {
      body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><p>Загружаю…</p>';
      try { const r=await call({action}); if(action==='economy_total') body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><h3>Вся экономика</h3><div class="cb-admin-msg"><b>'+Number(r.total).toLocaleString('ru-RU')+' VC</b><br>Аккаунтов: '+r.players+'</div>'; else { tableView(title,r.accounts||r.events||[],columns); if(action==="suspicious") body.insertAdjacentHTML("beforeend",'<p class="cb-admin-msg" style="margin-top:10px">Проверяются быстрые серии игровых действий из сохранённой истории и повторные изменения баланса. Это автоматические сигналы для проверки, не доказательство нарушения.</p>'); } }
      catch(e){body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><div class="cb-admin-msg">'+esc(e.message)+'</div>';}
    };
    const maintenanceView = async () => {
      body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><p>Загружаю настройки…</p>';
      try {
        const r=await call({action:'site_control_get'}), s=r.settings;
        body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><h3>Технические работы</h3><div class="cb-admin-msg">Сейчас: '+(s.maintenance_mode?'ВКЛЮЧЕНЫ':'ВЫКЛЮЧЕНЫ')+'<br>Для всех, кроме casebattle, сайт будет закрыт.</div><form class="cb-admin-form" data-form="maintenance_set"><label>Текст заглушки<textarea name="message" maxlength="500">'+esc(s.maintenance_message)+'</textarea></label><button class="cb-admin-submit" name="enabled" value="true" type="submit">Включить технические работы</button><button class="cb-admin-back" name="enabled" value="false" type="submit">Выключить технические работы</button></form>';
      } catch(e){body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><div class="cb-admin-msg">'+esc(e.message)+'</div>';}
    };
    const listView = async () => {
      body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><p>Загружаю список…</p>';
      try { const r=await call({action:"list"}); body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><h3>Аккаунты: '+r.accounts.length+'</h3><div class="cb-admin-scroll"><table class="cb-admin-table"><thead><tr><th>Ник</th><th>Баланс</th><th>Статус</th></tr></thead><tbody>'+r.accounts.map(a=>'<tr><td>'+esc(a.username)+'</td><td>'+Number(a.balance).toLocaleString("ru-RU")+' VC</td><td>'+(a.banned?'Бан':a.online?'Онлайн':'Оффлайн')+'</td></tr>').join("")+'</tbody></table></div>'; }
      catch(e){body.innerHTML='<button class="cb-admin-back" type="button" data-back>← Назад</button><div class="cb-admin-msg">'+esc(e.message)+'</div>';}
    };
    body.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.hasAttribute("data-back"))return menu();if(b.dataset.action==="list")return listView();
      const a=b.dataset.action;
      if(a==="maintenance")return maintenanceView();
      if(a==="economy_total")return dataView(a,"",[]);
      if(a==="richest")return dataView(a,"10 самых богатых",[["username","Ник",x=>x.username],["balance","Баланс",x=>Number(x.balance).toLocaleString("ru-RU")+" VC"]]);
      if(a==="online")return dataView(a,"Сейчас онлайн",[["username","Ник",x=>x.username],["last_seen_at","Последняя активность",x=>new Date(x.last_seen_at).toLocaleString("ru-RU")]]);
      if(a==="suspicious")return dataView(a,"Подозрительные действия",[["username","Ник",x=>x.username],["reason","Причина",x=>x.reason],["recent_actions","За 10 минут",x=>x.recent_actions],["balance_changes","Изменения баланса",x=>x.balance_changes]]);
      if(fields[a])formView(a);});
    body.addEventListener("submit",async e=>{
      const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();
      const action=f.dataset.form, payload=Object.fromEntries(new FormData(f).entries());payload.action=action;
      if(action==="maintenance_set"){payload.enabled=e.submitter?.value==="true";} if(action==="popup"){payload.action="popup_set";payload.enabled=payload.enabled==="on";}
      if(action==="delete"&&!confirm("Точно удалить аккаунт "+payload.username+"?"))return;
      if(action==="ban"&&!confirm("Забанить "+payload.username+" на "+payload.days+" дней?"))return;
      const btn=f.querySelector("button[type=submit]"),msg=f.querySelector(".cb-admin-msg");btn.disabled=true;btn.textContent="Выполняю…";
      try{
        const r=await call(payload);
        if(action==="history"||action==="ban_history"){const rows=r.events||[];msg.innerHTML=rows.length?rows.map(x=>esc(new Date(x.created_at).toLocaleString("ru-RU"))+" — "+esc(x.action)+" — "+esc(JSON.stringify(x.details||{}))).join("<br>"):"Записей пока нет.";}
        else if(action==="inspect"){const a=r.account;msg.innerHTML='<b>'+esc(a.username)+'</b><br>Баланс: '+Number(a.balance).toLocaleString("ru-RU")+' VC<br>Регистрация: '+esc(new Date(a.registered_at).toLocaleString("ru-RU"))+'<br>Статус: '+(a.online?'Сейчас онлайн':'Сейчас оффлайн')+(a.banned_until?'<br>Бан до: '+esc(new Date(a.banned_until).toLocaleString("ru-RU"))+'<br>Причина: '+esc(a.ban_reason):'');}
        else if(action==="give"||action==="give_admin"||action==="take"||action==="set_balance")msg.textContent="Готово. Новый баланс: "+Number(r.balance).toLocaleString("ru-RU")+" VC.";
        else if(action==="create_promo")msg.textContent="Промокод "+r.promo.code+" создан. Пока он ничего не активирует.";
        else if(action==="popup")msg.textContent="Настройки уведомления сохранены.";
        else if(action==="maintenance_set")msg.textContent=payload.enabled?"Технические работы включены.":"Технические работы выключены.";
        else if(action==="ban")msg.textContent="Пользователь забанен до "+new Date(r.banned_until).toLocaleString("ru-RU")+".";
        else if(action==="unban")msg.textContent="Пользователь разбанен.";
        else if(action==="delete")msg.textContent="Аккаунт удалён.";
      }catch(err){msg.textContent=err.message||"Ошибка.";}
      finally{btn.disabled=false;btn.textContent="Выполнить";}
    });
    menu();
  }

  async function applySiteControl(session) {
    try {
      const { data, error } = await client.from("site_control").select("*").eq("id",1).maybeSingle();
      if(error || !data) return;
      const username = String(session?.user?.user_metadata?.username || session?.user?.email?.split("@")[0] || "").toLowerCase();
      const isAdmin = username === "casebattle";
      let maintenance = document.getElementById("caseBattleMaintenanceScreen");
      if(data.maintenance_mode && !isAdmin) {
        if(!maintenance) {
          maintenance=document.createElement("div"); maintenance.id="caseBattleMaintenanceScreen";
          maintenance.style.cssText="position:fixed;inset:0;z-index:200000;background:#10131b;color:#fff;display:grid;place-items:center;padding:24px;text-align:center;font:16px Arial";
          document.body.appendChild(maintenance);
        }
        maintenance.innerHTML='<div><h1>ТЕХНИЧЕСКИЕ РАБОТЫ</h1><p>'+String(data.maintenance_message||"Сайт временно закрыт.").replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]))+'</p></div>';
      } else maintenance?.remove();
      if(data.popup_enabled && data.popup_title && !sessionStorage.getItem("cbPopupSeen_"+data.updated_at)) {
        const wrap=document.createElement("div"); wrap.style.cssText="position:fixed;inset:0;z-index:199999;background:#000b;display:grid;place-items:center;padding:20px";
        const box=document.createElement("div"); box.style.cssText="max-width:480px;width:100%;padding:24px;background:#1b202b;border:1px solid #e66b48;border-radius:10px;color:#fff;text-align:center";
        const h=document.createElement("h2");h.textContent=data.popup_title;
        const p=document.createElement("p");p.textContent=data.popup_message;
        const b=document.createElement("button");b.textContent="Понятно";b.onclick=()=>{sessionStorage.setItem("cbPopupSeen_"+data.updated_at,"1");wrap.remove()};
        box.append(h,p,b);wrap.append(box);document.body.append(wrap);
      }
    } catch(e){console.warn("Site control load failed",e);}
  }

  function setMode(next) {
    mode = next;
    if (loginTab) loginTab.classList.toggle("active", mode === "login");
    if (registerTab) registerTab.classList.toggle("active", mode === "register");
    if (submit) submit.textContent = mode === "login" ? "Войти" : "Создать аккаунт";
    if (passwordInput) passwordInput.autocomplete = mode === "login" ? "current-password" : "new-password";
    if (errorBox) errorBox.textContent = "";
  }

  function showSession(session) {
    const loggedIn = !!session;
    const username = session ? String(session.user.user_metadata?.username || session.user.email?.split("@")[0] || "").toLowerCase() : "";
    setupAdminPanel(loggedIn && username === "casebattle");
    applySiteControl(session);
    if(!window.caseBattleSiteControlTimer){window.caseBattleSiteControlTimer=window.setInterval(async()=>{const {data}=await client.auth.getSession();applySiteControl(data?.session||null);},15000);}
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    if (loggedIn) {
      const touch = async () => {
        const { data: profile, error: readError } = await client.from("profiles").select("banned_until,ban_reason").eq("id", session.user.id).maybeSingle();
        if (readError) { console.warn("Account status check failed", readError.message); return; }
        if (profile?.banned_until && new Date(profile.banned_until).getTime() > Date.now()) {
          if (errorBox) errorBox.textContent = "Аккаунт заблокирован. Причина: "+(profile.ban_reason || "не указана");
          await client.auth.signOut();
          return;
        }
        const { error } = await client.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", session.user.id);
        if (error) console.warn("Online timestamp update failed", error.message);
      };
      touch();
      heartbeatTimer = setInterval(touch, 10000);
    }
    // Older storefront builds may not include the optional auth gate markup.
    // Never hide the whole game when that markup is absent.
    if (gate) {
      // disabled
      gate.hidden = loggedIn;
    }
    if (accountButton) {
      accountButton.hidden = !loggedIn;
      if (loggedIn) {
        const username = session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Аккаунт";
        accountButton.textContent = username;
        accountButton.setAttribute("aria-label", "Вы вошли как " + username);
      } else {
        accountButton.textContent = "";
      }
    }
  }

  loginTab?.addEventListener("click", () => setMode("login"));
  registerTab?.addEventListener("click", () => setMode("register"));
  // The account stays signed in; there is deliberately no sign-out action in the UI.

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (errorBox) errorBox.textContent = "";
    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      if (errorBox) errorBox.textContent = "Логин: 3–20 символов, латинские буквы, цифры и _.";
      return;
    }
    if (password.length < 8) {
      if (errorBox) errorBox.textContent = "Пароль должен содержать минимум 8 символов.";
      return;
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = mode === "login" ? "Входим…" : "Создаём аккаунт…";
    }
    try {
      const emailAlias = username + "@users.casebattle.invalid";
      if (mode === "register") {
        const response = await fetch(SUPABASE_URL + "/functions/v1/register-username", {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": SUPABASE_PUBLISHABLE_KEY },
          body: JSON.stringify({ username, password })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Не удалось создать аккаунт.");
      }

      const { data, error } = await client.auth.signInWithPassword({ email: emailAlias, password });
      if (error) throw error;
      showSession(data.session);
      const { data: ownProfile } = await client.from("profiles").select("banned_until,ban_reason").eq("id", data.user.id).maybeSingle();
      if (ownProfile?.banned_until && new Date(ownProfile.banned_until).getTime() > Date.now()) {
        await client.auth.signOut();
        if (errorBox) errorBox.textContent = "Аккаунт заблокирован до "+new Date(ownProfile.banned_until).toLocaleString("ru-RU")+". Причина: "+(ownProfile.ban_reason || "не указана");
        return;
      }
    } catch (error) {
      const message = String(error?.message || "");
      if (/invalid login credentials/i.test(message)) {
        if (errorBox) errorBox.textContent = "Неверный логин или пароль.";
      } else {
        if (errorBox) errorBox.textContent = message || "Что-то пошло не так. Попробуй ещё раз.";
      }
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = mode === "login" ? "Войти" : "Создать аккаунт";
      }
    }
  });

  client.auth.onAuthStateChange((_event, session) => showSession(session));
  client.auth.getSession().then(({ data, error }) => {
    if (error) console.error("Could not restore Supabase session", error);
    showSession(data?.session || null);
  });
  window.caseBattleSupabase = client;

  // Global online counter: each open tab announces itself through Supabase Realtime Presence.
  // Presence automatically removes disconnected clients; no database table or fake values needed.
  (() => {
    const counter = document.getElementById("onlineCount");
    if (!counter) return;
    const channel = client.channel("case-battle:global-online:v1");
    let subscribed = false;

    function renderOnlineCount() {
      if (!subscribed) return;
      const state = channel.presenceState();
      const count = Object.values(state).reduce((total, presences) => {
        return total + (Array.isArray(presences) ? presences.length : 0);
      }, 0);
      counter.textContent = count.toLocaleString("ru-RU");
      counter.title = "Сейчас на сайте";
    }

    channel
      .on("presence", { event: "sync" }, renderOnlineCount)
      .on("presence", { event: "join" }, renderOnlineCount)
      .on("presence", { event: "leave" }, renderOnlineCount)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          subscribed = true;
          try {
            await channel.track({ online_at: new Date().toISOString() });
            renderOnlineCount();
          } catch (error) {
            console.error("Could not publish online presence", error);
            counter.textContent = "—";
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          subscribed = false;
          counter.textContent = "—";
        }
      });

    // Refresh the displayed total every 10 seconds, as requested.
    window.setInterval(renderOnlineCount, 10000);
    window.addEventListener("pagehide", () => {
      channel.untrack().catch(() => {});
    }, { once: true });
  })();
  window.caseBattleCatalogReady = (async () => {
    try {
      const { data: caseRows, error: caseError } = await client
        .from("case_catalog")
        .select("id,slug,name,category,item_count,price_vc,emoji,glow,verified,source_count");
      if (caseError || !caseRows?.length) throw caseError || new Error("Supabase catalog is empty");
      const itemRows = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await client.from("case_items")
          .select("case_id,position,item_name,emoji,price_vc,rarity_color,image_url")
          .order("position", { ascending: true })
          .range(offset, offset + 999);
        if (error) throw error;
        itemRows.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      const byCase = new Map();
      for (const item of itemRows) {
        if (!byCase.has(item.case_id)) byCase.set(item.case_id, []);
        byCase.get(item.case_id).push([
          item.item_name, item.emoji, item.price_vc, item.rarity_color, item.image_url
        ]);
      }
      caseRows.sort((a, b) => Number(a.slug.slice(a.slug.lastIndexOf("-") + 1)) - Number(b.slug.slice(b.slug.lastIndexOf("-") + 1)));
      const bundledByName = new Map((window.CASE_CATALOG || []).map(item => [item.name, item]));
      return caseRows.map(row => {
        const dbItems = byCase.get(row.id) || [];
        const bundled = bundledByName.get(row.name);
        return {
          name: row.name, cat: row.category, count: row.item_count, price: row.price_vc,
          emoji: row.emoji, glow: row.glow, verified: row.verified,
          sourceCount: row.source_count,
          items: (window.REAL_CASE_DROPS && window.REAL_CASE_DROPS[row.name.toLowerCase().replace(/[«»"']/g,'').replace(/ё/g,'е').trim()]) || (dbItems.length && dbItems[0][4] ? dbItems : (bundled?.items || dbItems))
        };
      });
    } catch (error) {
      console.error("Could not load catalog from Supabase; using bundled snapshot", error);
      return window.CASE_CATALOG;
    }
  })();
  setMode("login");
})();