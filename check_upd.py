import urllib.request, json, peargram_bot
r = urllib.request.urlopen(peargram_bot.PG_API + "/getUpdates?offset=-10&timeout=0", timeout=10)
data = json.loads(r.read().decode("utf-8"))
for item in data.get("result", []):
    print(json.dumps(item, ensure_ascii=False))
