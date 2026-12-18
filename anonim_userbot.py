import asyncio, json, urllib.request
from telethon import TelegramClient, events, functions, types

IP = ".".join(["166", "1", "144", "145"])
PORT = 443
API_ID = 2040
API_HASH = "b18441a1ff607e10a989891a5462e627"

SB_URL = "".join(["https://", "iwykzelkwmeyodfhqcwa", ".supabase.co"])
SB_KEY = "sb_publishable_WrH9sXgCfIjoeod6btT0uQ_az1uKyVS"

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

def credit_stars(pg_id, username, first_name, rings=1):
    add_stars = rings * 85
    clean_u = str(username or "").lstrip("@").strip()
    rows = sb_call(f"pg_wallets?pg_id=eq.{pg_id}&select=*") if pg_id else []
    if not rows and clean_u:
        rows = sb_call(f"pg_wallets?username=ilike.{clean_u}&select=*")
    if rows:
        tid = rows[0]["pg_id"]
        new_bal = float(rows[0].get("balance", 0)) + add_stars
        sb_call(f"pg_wallets?pg_id=eq.{tid}", "PATCH", {"balance": new_bal, "username": clean_u or rows[0].get("username", "")})
    else:
        sb_call("pg_wallets", "POST", {"pg_id": str(pg_id), "username": clean_u, "first_name": first_name or "Игрок", "balance": add_stars})

client = TelegramClient("anonim_session", API_ID, API_HASH)
client.session.set_dc(2, IP, PORT)

@client.on(events.NewMessage(incoming=True))
async def on_incoming_msg(event):
    msg = event.message
    act = getattr(msg, "action", None)
    if isinstance(act, types.MessageActionStarGift):
        gift = getattr(act, "gift", None)
        stars_cost = int(getattr(gift, "stars", 100) or 100)
        rings_qty = max(1, stars_cost // 100)
        sender = await event.get_sender()
        uid = str(getattr(sender, "id", ""))
        uname = getattr(sender, "username", "") or ""
        fname = getattr(sender, "first_name", "") or "Игрок"

        try:
            await client(functions.payments.ConvertStarGiftRequest(msg_id=msg.id))
            print(f"[АВТОПРОДАЖА] Кольцо (msg_id={msg.id}) успешно продано за {rings_qty * 85} ★ на баланс @anonim!")
        except Exception as e:
            print(f"[АВТОПРОДАЖА err]: {e}")

        credit_stars(uid, uname, fname, rings_qty)
        print(f"[АВТОЗАЧИСЛЕНИЕ] +{rings_qty * 85} ★ начислено игроку @{uname} (ID: {uid})")

async def find_ring_gift_id():
    res = await client(functions.payments.GetStarGiftsRequest(hash=0))
    gifts = getattr(res, "gifts", [])
    for g in gifts:
        if int(getattr(g, "stars", 0)) == 100:
            return g.id
    return gifts[0].id if gifts else None

async def withdraw_worker():
    while True:
        try:
            pending = sb_call("pg_withdrawals?status=eq.pending&select=*")
            if pending:
                ring_id = await find_ring_gift_id()
                for w in pending:
                    wid = w["id"]
                    rings = int(w.get("rings_count", 1))
                    target = w.get("username") or int(w["pg_id"])
                    try:
                        peer = await client.get_input_entity(target)
                        for _ in range(rings):
                            inv = types.InputInvoiceStarGift(peer=peer, gift_id=ring_id)
                            form = await client(functions.payments.GetPaymentFormRequest(invoice=inv))
                            await client(functions.payments.SendStarsFormRequest(form_id=form.form_id, invoice=inv))
                            await asyncio.sleep(0.6)
                        sb_call(f"pg_withdrawals?id=eq.{wid}", "PATCH", {"status": "sent"})
                        print(f"[АВТОВЫВОД] Отправлено {rings} колец для @{target}!")
                    except Exception as we:
                        print(f"[ОШИБКА ВЫВОДА #{wid}]: {we}")
        except Exception as err:
            print("Worker err:", err)
        await asyncio.sleep(3)

async def main():
    await client.start()
    me = await client.get_me()
    print(f"Юзербот @{me.username} (ID: {me.id}) подключён к {IP}:{PORT}! Автопродажа колец и автовывод активны.")
    asyncio.create_task(withdraw_worker())
    await client.run_until_disconnected()

if __name__ == "__main__":
    asyncio.run(main())
