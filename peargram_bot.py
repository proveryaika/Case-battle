import time, json, os, urllib.request

BOT_TOKEN = "1780243519:xWYxRC2h_5nNO3B4CBazLhcFC_oa1qAPXu0"
PG_HOST = "".join(["https://", "my-peargram-bot", ".duckdns.org"])
PG_API = f"{PG_HOST}/bot{BOT_TOKEN}"
WEBAPP_URL = "".join(["https://", "proveryaika", ".github.io/Case-battle/"])
SB_URL = "".join(["https://", "iwykzelkwmeyodfhqcwa", ".supabase.co"])
SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"
OWNER_CHAT_ID = 1780243353

CHATS_FILE = "group_chats.json"
PROMO_INTERVAL = 1800  # 30 минут

def load_chats():
    if os.path.exists(CHATS_FILE):
        try:
            with open(CHATS_FILE, "r", encoding="utf-8") as f:
                return set(json.load(f))
        except Exception:
            pass
    return set()

def save_chats(chats):
    try:
        with open(CHATS_FILE, "w", encoding="utf-8") as f:
            json.dump(list(chats), f)
    except Exception:
        pass

def pg_call(method, data=None):
    req = urllib.request.Request(
        f"{PG_API}/{method}",
        data=json.dumps(data or {}).encode("utf-8"),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req, timeout=25) as r:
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
    with urllib.request.urlopen(req, timeout=25) as r:
        txt = r.read().decode("utf-8")
        return json.loads(txt) if txt else []

notified_deps = set()
notified_withs = set()

def check_owner_alerts():
    deps = sb_call("pg_deposits?status=eq.pending&select=*")
    for d in deps:
        did = d["id"]
        if did in notified_deps:
            continue
        notified_deps.add(did)
        uname = f"@{d['username']}" if d.get("username") else d.get("first_name", "Игрок")
        rings = d.get("rings_count", 1)
        stars = d.get("stars_to_credit", 85)
        try:
            pg_call("sendMessage", {
                "chat_id": OWNER_CHAT_ID,
                "text": f"💍 НОВОЕ ПОПОЛНЕНИЕ #{did}\nИгрок: {uname} (ID: {d['pg_id']})\nОтправил колец: {rings} шт.\nК зачислению: +{stars} ★"
            })
        except Exception as e:
            print("Alert dep err:", e)

    withs = sb_call("pg_withdrawals?status=eq.pending&select=*")
    for w in withs:
        wid = w["id"]
        if wid in notified_withs:
            continue
        notified_withs.add(wid)
        uname = f"@{w['username']}" if w.get("username") else w.get("pg_id")
        rings = w.get("rings_count", 1)
        stars = w.get("stars_amount", 100)
        try:
            pg_call("sendMessage", {
                "chat_id": OWNER_CHAT_ID,
                "text": f"📤 ЗАЯВКА НА ВЫВОД #{wid}\nИгрок: {uname} (ID: {w['pg_id']})\nОтправить колец (с учётом комиссии 20%): {rings} шт. ({stars} ★)"
            })
        except Exception as e:
            print("Alert with err:", e)

def run():
    try:
        pg_call("deleteWebhook", {"drop_pending_updates": False})
    except Exception:
        pass
    offset = 0
    group_chats = load_chats()
    last_promo = time.time()
    print(f"Бот @casebattle_bot запущен (активных чатов: {len(group_chats)})...")

    while True:
        try:
            upd = pg_call("getUpdates", {"offset": offset, "timeout": 0})
            for item in upd.get("result", []):
                offset = item["update_id"] + 1

                # Запоминаем чат при добавлении бота в группу
                my_chat = item.get("my_chat_member")
                if my_chat:
                    c_obj = my_chat.get("chat", {})
                    cid = c_obj.get("id")
                    status = my_chat.get("new_chat_member", {}).get("status", "")
                    if cid and c_obj.get("type") in ("group", "supergroup"):
                        if status in ("member", "administrator"):
                            group_chats.add(cid)
                            save_chats(group_chats)
                            try:
                                pg_call("sendMessage", {"chat_id": cid, "text": "Накормите меня депом @casebattle_bot"})
                            except Exception:
                                pass
                        elif status in ("left", "kicked"):
                            group_chats.discard(cid)
                            save_chats(group_chats)

                msg = item.get("message") or {}
                chat = msg.get("chat", {})
                chat_id = chat.get("id")
                chat_type = chat.get("type", "")
                text = str(msg.get("text") or "").strip()

                # Если любое сообщение пришло из группы — сохраняем чат в список рассылки
                if chat_id and chat_type in ("group", "supergroup") and chat_id not in group_chats:
                    group_chats.add(chat_id)
                    save_chats(group_chats)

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

            # Раз в 30 минут пишем во все чаты, куда добавлен бот
            if group_chats and (time.time() - last_promo) >= PROMO_INTERVAL:
                last_promo = time.time()
                for cid in list(group_chats):
                    try:
                        pg_call("sendMessage", {
                            "chat_id": cid,
                            "text": "Накормите меня депом @casebattle_bot"
                        })
                    except Exception as e:
                        print(f"Promo err ({cid}):", e)

            check_owner_alerts()
            time.sleep(2)
        except Exception as err:
            if "timed out" not in str(err): print("Loop err:", err)
            time.sleep(2)

if __name__ == "__main__":
    run()
