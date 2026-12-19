import time, json, os, urllib.request

BOT_TOKEN = "1780243519:xWYxRC2h_5nNO3B4CBazLhcFC_oa1qAPXu0"
PG_HOST = "".join(["https://", "my-peargram-bot", ".duckdns.org"])
PG_API = f"{PG_HOST}/bot{BOT_TOKEN}"
WEBAPP_URL = "".join(["https://", "proveryaika", ".github.io/Case-battle/"])
SB_URL = "".join(["https://", "iwykzelkwmeyodfhqcwa", ".supabase.co"])
SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"
OWNER_CHAT_ID = 1780243353
CHATS_FILE = "group_chats.json"
PROMO_INTERVAL = 1800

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
    req = urllib.request.Request(f"{PG_API}/{method}", data=json.dumps(data or {}).encode("utf-8"), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode("utf-8"))

def sb_call(path, method="GET", body=None):
    req = urllib.request.Request(f"{SB_URL}/rest/v1/{path}", data=json.dumps(body).encode("utf-8") if body is not None else None, method=method, headers={"apikey": SB_KEY, "Authorization": f"Bearer {SB_KEY}", "Content-Type": "application/json", "Prefer": "return=representation"})
    with urllib.request.urlopen(req, timeout=20) as r:
        txt = r.read().decode("utf-8")
        return json.loads(txt) if txt else list()

sent_invoices = set()
sent_withdraws = set()

def process_queues():
    deps = sb_call("pg_deposits?status=eq.invoice_sent&select=*")
    for d in deps:
        did = d["id"]
        if did in sent_invoices:
            continue
        sent_invoices.add(did)
        uid, gross, net = d["pg_id"], d.get("rings_count", 100), d.get("stars_to_credit", 85)
        if str(uid).isdigit():
            try:
                pg_call("sendMessage", {
                    "chat_id": int(uid),
                    "text": f"💳 ПОПОЛНЕНИЕ БАЛАНСА CASE-BATTLE\n\nСумма к оплате: {gross} ★\nКомиссия сервиса (15%): -{gross - net} ★\nЗачислится на баланс: {net} ★\n\nОплатить {gross} ★?",
                    "reply_markup": {"inline_keyboard": [[{"text": f"✅ Оплатить {gross} ★", "callback_data": f"paydep_{did}"}]]}
                })
            except Exception as e:
                print("Send invoice err:", e)

    withs = sb_call("pg_withdrawals?status=eq.pending&select=*")
    for w in withs:
        wid = w["id"]
        if wid in sent_withdraws:
            continue
        sent_withdraws.add(wid)
        uid, gross, net = w["pg_id"], w.get("rub_spent", 0), w.get("stars_amount", 0)
        uname = f"@{w['username']}" if w.get("username") else uid
        if str(uid).isdigit():
            try:
                pg_call("sendMessage", {"chat_id": int(uid), "text": f"⏳ Заявка на вывод #{wid} принята!\nСписано: {gross} ★ • Комиссия 20%: -{gross - net} ★\nК выплате звёздами: {net} ★"})
            except Exception:
                pass
        try:
            pg_call("sendMessage", {"chat_id": OWNER_CHAT_ID, "text": f"📤 ВЫВОД ЗВЁЗДАМИ #{wid}\nИгрок: {uname} (ID: {uid})\nВыплатить звёзд (с комиссией 20%): {net} ★"})
        except Exception:
            pass
def run():
    try:
        pg_call("deleteWebhook", {"drop_pending_updates": False})
    except Exception:
        pass
    offset = 0
    group_chats = load_chats()
    last_promo = time.time()
    print(f"Бот @casebattle_bot запущен (чатов: {len(group_chats)})...")

    while True:
        try:
            upd = pg_call("getUpdates", {"offset": offset, "timeout": 0})
            for item in upd.get("result", list()):
                offset = item["update_id"] + 1

                cb = item.get("callback_query")
                if cb:
                    cb_id, data = cb["id"], str(cb.get("data") or "")
                    msg = cb.get("message") or dict()
                    if data.startswith("paydep_"):
                        did = data.split("_", 1)[1]
                        rows = sb_call(f"pg_deposits?id=eq.{did}&select=*")
                        if rows and rows[0]["status"] == "invoice_sent":
                            dep = rows[0]
                            uid, net, gross = dep["pg_id"], int(dep["stars_to_credit"]), int(dep["rings_count"])
                            w_rows = sb_call(f"pg_wallets?pg_id=eq.{uid}&select=*")
                            if w_rows:
                                new_bal = float(w_rows[0].get("balance", 0)) + net
                                sb_call(f"pg_wallets?pg_id=eq.{uid}", "PATCH", {"balance": new_bal})
                            else:
                                sb_call("pg_wallets", "POST", {"pg_id": str(uid), "username": dep.get("username", ""), "first_name": dep.get("first_name", "Игрок"), "balance": net})
                            sb_call(f"pg_deposits?id=eq.{did}", "PATCH", {"status": "approved"})
                            pg_call("answerCallbackQuery", {"callback_query_id": cb_id, "text": f"Оплачено! +{net} ★ начислено!", "show_alert": True})
                            pg_call("editMessageText", {"chat_id": msg["chat"]["id"], "message_id": msg["message_id"], "text": f"✅ Оплата {gross} ★ подтверждена!\nНа ваш баланс зачислено +{net} ★ (комиссия 15%)."})
                        else:
                            pg_call("answerCallbackQuery", {"callback_query_id": cb_id, "text": "Счёт уже оплачен."})
                    continue

                my_chat = item.get("my_chat_member")
                if my_chat:
                    c_obj = my_chat.get("chat", dict())
                    cid = c_obj.get("id")
                    st = my_chat.get("new_chat_member", dict()).get("status", "")
                    if cid and c_obj.get("type") in ("group", "supergroup"):
                        if st in ("member", "administrator"):
                            group_chats.add(cid)
                            save_chats(group_chats)
                            try:
                                pg_call("sendMessage", {"chat_id": cid, "text": "Накормите меня депом @casebattle_bot"})
                            except Exception:
                                pass
                        elif st in ("left", "kicked"):
                            group_chats.discard(cid)
                            save_chats(group_chats)

                msg = item.get("message") or dict()
                chat = msg.get("chat", dict())
                chat_id = chat.get("id")
                sender = msg.get("from") or dict()
                text = str(msg.get("text") or "").strip()

                if chat_id and chat.get("type") in ("group", "supergroup") and chat_id not in group_chats:
                    group_chats.add(chat_id)
                    save_chats(group_chats)

                if text.startswith("/start") and chat_id:
                    uid = str(sender.get("id", ""))
                    if uid:
                        ex = sb_call(f"pg_wallets?pg_id=eq.{uid}&select=pg_id")
                        if not ex:
                            sb_call("pg_wallets", "POST", {"pg_id": uid, "username": sender.get("username") or "", "first_name": sender.get("first_name") or "Игрок", "balance": 0})
                    pg_call("sendMessage", {
                        "chat_id": chat_id,
                        "text": "Добро пожаловать в Case-Battle!\nНажми кнопку ниже, чтобы открыть кейсы и апгрейд:",
                        "reply_markup": {"inline_keyboard": [[{"text": "Открыть Case-Battle", "web_app": {"url": WEBAPP_URL}}]]}
                    })

            if group_chats and (time.time() - last_promo) >= PROMO_INTERVAL:
                last_promo = time.time()
                for cid in list(group_chats):
                    try:
                        pg_call("sendMessage", {"chat_id": cid, "text": "Накормите меня депом @casebattle_bot"})
                    except Exception:
                        pass

            process_queues()
            time.sleep(1.5)
        except Exception as err:
            if "timed out" not in str(err):
                print("Loop err:", err)
            time.sleep(2)

if __name__ == "__main__":
    run()
