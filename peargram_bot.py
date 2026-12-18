import time, json, urllib.request

BOT_TOKEN = "1780243519:xWYxRC2h_5nNO3B4CBazLhcFC_oa1qAPXu0"
PG_HOST = "".join(["https://", "my-peargram-bot", ".duckdns.org"])
PG_API = f"{PG_HOST}/bot{BOT_TOKEN}"
WEBAPP_URL = "".join(["https://", "proveryaika", ".github.io/Case-battle/"])
SB_URL = "".join(["https://", "iwykzelkwmeyodfhqcwa", ".supabase.co"])
SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"
OWNER_CHAT_ID = 1780243353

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

notified_deps = set()
notified_withs = set()

def check_owner_alerts():
    # 1. Новые заявки на пополнение кольцами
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
                "text": f"💍 НОВОЕ ПОПОЛНЕНИЕ #{did}\nИгрок: {uname} (ID: {d['pg_id']})\nОтправил колец: {rings} шт.\nК зачислению: +{stars} ★\n\nПроверьте подарок в PearGram и выдайте звёзды в Админ-панели Mini App!"
            })
        except Exception as e:
            print("Alert dep err:", e)

    # 2. Новые заявки на вывод колец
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
    print("Бот @casebattle_bot запущен (уведомления владельцу @anonim активны)...")
    while True:
        try:
            upd = pg_call("getUpdates", {"offset": offset, "timeout": 0})
            for item in upd.get("result", []):
                offset = item["update_id"] + 1
                msg = item.get("message") or {}
                chat_id = msg.get("chat", {}).get("id")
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

            check_owner_alerts()
            time.sleep(2)
        except Exception as err:
            print("Loop err:", err)
            time.sleep(2)

if __name__ == "__main__":
    run()
