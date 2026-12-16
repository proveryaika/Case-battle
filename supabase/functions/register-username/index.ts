import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const recentAttempts = new Map<string, { startedAt: number; count: number }>();
function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const previous = recentAttempts.get(ip);
    if (previous && now - previous.startedAt < 10 * 60 * 1000 && previous.count >= 5) return reply({ error: "Слишком много попыток. Попробуй через 10 минут." }, 429);
    if (!previous || now - previous.startedAt >= 10 * 60 * 1000) recentAttempts.set(ip, { startedAt: now, count: 1 });
    else previous.count += 1;
    const payload = await req.json();
    const username = String(payload.username ?? "").trim().toLowerCase();
    const password = String(payload.password ?? "");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return reply({ error: "Логин: 3–20 символов, только латинские буквы, цифры и _." }, 400);
    if (password.length < 8 || password.length > 72) return reply({ error: "Пароль должен содержать от 8 до 72 символов." }, 400);
    const url = Deno.env.get("SUPABASE_URL");
    const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    const secretKeys = secretKeysRaw ? JSON.parse(secretKeysRaw) : {};
    const serviceKey = secretKeys.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) {
      console.error("Missing Supabase server credentials for username registration");
      return reply({ error: "Регистрация временно недоступна. Попробуй позже." }, 500);
    }
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const email = username + "@users.casebattle.invalid";
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { username } });
    if (error) {
      const duplicate = /already|exists|unique|duplicate/i.test(error.message);
      return reply({ error: duplicate ? "Этот логин уже занят." : "Не удалось создать аккаунт. Проверь данные и попробуй снова." }, duplicate ? 409 : 400);
    }
    return reply({ ok: true, user_id: data.user.id });
  } catch (error) {
    console.error("register-username failed", error);
    return reply({ error: "Внутренняя ошибка регистрации." }, 500);
  }
});
