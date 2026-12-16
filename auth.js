(() => {
  const SUPABASE_URL = "https://iwykzelkwmeyodfhqcwa.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS";
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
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

  function setMode(next) {
    mode = next;
    loginTab.classList.toggle("active", mode === "login");
    registerTab.classList.toggle("active", mode === "register");
    submit.textContent = mode === "login" ? "Войти" : "Создать аккаунт";
    passwordInput.autocomplete = mode === "login" ? "current-password" : "new-password";
    errorBox.textContent = "";
  }

  function showSession(session) {
    const loggedIn = !!session;
    document.body.classList.toggle("auth-required", !loggedIn);
    gate.hidden = loggedIn;
    accountButton.hidden = !loggedIn;
    if (loggedIn) {
      const username = session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Аккаунт";
      accountButton.textContent = username + " · Выйти";
      accountButton.setAttribute("aria-label", "Выйти из аккаунта " + username);
    } else {
      accountButton.textContent = "";
    }
  }

  loginTab.addEventListener("click", () => setMode("login"));
  registerTab.addEventListener("click", () => setMode("register"));
  accountButton.addEventListener("click", async () => {
    accountButton.disabled = true;
    const { error } = await client.auth.signOut();
    accountButton.disabled = false;
    if (error) alert("Не удалось выйти: " + error.message);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.textContent = "";
    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      errorBox.textContent = "Логин: 3–20 символов, латинские буквы, цифры и _.";
      return;
    }
    if (password.length < 8) {
      errorBox.textContent = "Пароль должен содержать минимум 8 символов.";
      return;
    }

    submit.disabled = true;
    submit.textContent = mode === "login" ? "Входим…" : "Создаём аккаунт…";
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
    } catch (error) {
      const message = String(error?.message || "");
      if (/invalid login credentials/i.test(message)) {
        errorBox.textContent = "Неверный логин или пароль.";
      } else {
        errorBox.textContent = message || "Что-то пошло не так. Попробуй ещё раз.";
      }
    } finally {
      submit.disabled = false;
      submit.textContent = mode === "login" ? "Войти" : "Создать аккаунт";
    }
  });

  client.auth.onAuthStateChange((_event, session) => showSession(session));
  client.auth.getSession().then(({ data, error }) => {
    if (error) console.error("Could not restore Supabase session", error);
    showSession(data?.session || null);
  });
  window.caseBattleSupabase = client;
  setMode("login");
})();