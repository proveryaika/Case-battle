import time, json, urllib.request

BOT_TOKEN = "1780243519:xWYxRC2h_5nNO3B4CBazLhcFC_oa1qAPXu0"
PG_HOST = "".join(["https://", "my-peargram-bot", ".duckdns.org"])
PG_API = f"{PG_HOST}/bot{BOT_TOKEN}"
WEBAPP_URL = "".join(["https://", "proveryaika", ".github.io/Case-battle/"])
SB_URL = "".join(["https://", "iwykzelkwmeyodfhqcwa", ".supabase.co"])
SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"

def pg_call(method, data=None):
    req = urllib.request.Request(
        f"{PG_API}/{method}",
        data=json.dumps(data or {}).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read().decode("utf-8"))

def sb_call(path, method="GET", body=None):
    req = urllib.request.Request(
        f"{SB_URL}/rest/v1/{path}",
        data=json.dumps(body).encode("utf-8") if body is not None else None,
        method=method,
        headers={
            "apikey": SB_KEY,
            "Authorization": f"Bearer {SB_KEY}",
            "Content-Type": "application/json",
            "Prefer": "return=representation"
        }
    )
    with urllib.request.urlopen(req, timeout=15) as r:
        txt = r.read().decode("utf-8")
        return json.loads(txt) if txt else []

def credit_deposit(pg_id, username, first_name, rings_count=1):
    add_stars = rings_count * 85
    clean_user = str(username or "").lstrip("@").strip()
    rows = sb_call(f"pg_wallets?pg_id=eq.{pg_id}&select=*") if pg_id else []
    if not rows and clean_user:
        rows = sb_call(f"pg_wallets?username=ilike.{clean_user}&select=*")
    if rows:
        target_id = rows[0]["pg_id"]
        new_bal = float(rows[0].get("balance", 0)) + add_stars
        sb_call(f"pg_wallets?pg_id=eq.{target_id}", "PATCH", {"balance": new_bal, "username": clean_user or rows[0].get("username", "")})
    else:
        sb_call("pg_wallets", "POST", {"pg_id": str(pg_id or clean_user), "username": clean_user, "first_name": first_name or "Игрок", "balance": add_stars})

def process_withdrawals():
    pending = sb_call("pg_withdrawals?status=eq.pending&select=*")
    for w in pending:
        wid = w["id"]
        target_user = w.get("username") or w.get("pg_id")
        rings = int(w.get("rings_count", 1))
        try:
            for _ in range(rings):
                pg_call("sendGift", {"user_id": w["pg_id"], "username": target_user, "gift_type": "ring", "stars": 100})
            sb_call(f"pg_withdrawals?id=eq.{wid}", "PATCH", {"status": "sent"})
            print(f"[ВЫВОД] Отправлено {rings} колец для @{target_user}")
        except Exception as e:
            print(f"[ОШИБКА ВЫВОДА #{wid}]:", e)

def setup_bot():
    try:
        pg_call("deleteWebhook", {"drop_pending_updates": False})
    except Exception:
        pass
    try:
        pg_call("setChatMenuButton", {
            "menu_button": {
                "type": "web_app",
                "text": "Открыть Case-Battle",
                "web_app": {"url": WEBAPP_URL}
            }
        })
    except Exception:
        pass

def run():
    setup_bot()
    offset = 0
    print("Бот @casebattle_bot запущен (автозачисление колец +85 ★ активно)...")
    while True:
        try:
            upd = pg_call("getUpdates", {"offset": offset, "timeout": 0})
            for item in upd.get("result", []):
                offset = item["update_id"] + 1
                msg = item.get("message") or item.get("business_message") or {}
                chat_id = msg.get("chat", {}).get("id")
                sender = msg.get("from") or item.get("from") or {}
                text = str(msg.get("text") or "").strip()

                if text.startswith("/start") and chat_id:
                    pg_call("sendMessage", {
                        "chat_id": chat_id,
                        "text": "Добро пожаловать в Case-Battle!\nНажми кнопку ниже, чтобы открыть кейсы и апгрейд:",
                        "reply_markup": {
                            "inline_keyboard": [[{
                                "text": "Открыть Case-Battle",
                                "web_app": {"url": WEBAPP_URL}
                            }]]
                        }
                    })

                gift = msg.get("gift") or item.get("gift") or item.get("gift_received")
                if gift:
                    stars_val = int(gift.get("star_count") or gift.get("stars") or 100)
                    rings_qty = max(1, stars_val // 100)
                    gift_id = gift.get("id") or gift.get("owned_gift_id")
                    if gift_id:
                        try:
                            pg_call("convertGiftToStars", {"owned_gift_id": gift_id})
                        except Exception:
                            pass
                    credit_deposit(sender.get("id"), sender.get("username", ""), sender.get("first_name", "Игрок"), rings_qty)
                    print(f"[АВТОПОПОЛНЕНИЕ] +{rings_qty * 85} ★ для {sender.get('id')} (@{sender.get('username')})")

            process_withdrawals()
            time.sleep(1.5)
        except Exception as err:
            print("Loop err:", err)
            time.sleep(2)

if __name__ == "__main__":
    run()
