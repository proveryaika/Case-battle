import time
import urllib3
import requests
import telebot
from telebot import apihelper
from telebot.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

old_request = requests.Session.request
def new_request(self, method, url, *args, **kwargs):
    kwargs['verify'] = False
    return old_request(self, method, url, *args, **kwargs)
requests.Session.request = new_request

BOT_TOKEN = "1780243519:xWYxRC2h_5nNO3B4CBazLhcFC_oa1qAPXu0"
WEBAPP_URL = "https://" + "proveryaika" + ".github.io" + "/Case-battle/"
SERVER_DOMAIN = "my-peargram-bot" + ".duckdns.org"

apihelper.API_URL = "https://" + SERVER_DOMAIN + "/bot{0}/{1}"

bot = telebot.TeleBot(BOT_TOKEN)

@bot.message_handler(commands=['start'])
def send_welcome(message):
    markup = InlineKeyboardMarkup()
    try:
        btn = InlineKeyboardButton(text="🎮 Играть", web_app=WebAppInfo(url=WEBAPP_URL))
        markup.add(btn)
        bot.send_message(message.chat.id, "Нажмите чтобы играть", reply_markup=markup)
    except Exception:
        markup = InlineKeyboardMarkup()
        btn = InlineKeyboardButton(text="🎮 Играть", url=WEBAPP_URL)
        markup.add(btn)
        bot.send_message(message.chat.id, "Нажмите чтобы играть", reply_markup=markup)

if __name__ == "__main__":
    print("✅ Бот запущен на домене:", SERVER_DOMAIN)
    while True:
        try:
            bot.infinity_polling(timeout=5, long_polling_timeout=5)
        except Exception as e:
            print("Ошибка:", e)
            time.sleep(3)
