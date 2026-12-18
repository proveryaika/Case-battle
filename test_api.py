import urllib.request, urllib.error, peargram_bot
base = peargram_bot.PG_API
for m in ["sendInvoice", "createInvoiceLink", "getStarTransactions", "refundStarPayment", "sendStarGift", "sellStarGift", "convertStarGift", "getBusinessConnection"]:
    try:
        r = urllib.request.urlopen(urllib.request.Request(base + "/" + m, data=b"{}", headers={"Content-Type": "application/json"}), timeout=8)
        print(m, "200:", r.read().decode("utf-8", "ignore")[:120])
    except urllib.error.HTTPError as e:
        print(m, e.code, e.read().decode("utf-8", "ignore")[:120])
