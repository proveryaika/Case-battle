#!/data/data/com.termux/files/usr/bin/bash
pkill -9 -f peargram_bot.py 2>/dev/null || true
termux-wake-lock 2>/dev/null || true
while true; do
  echo "[$(date '+%H:%M:%S')] Запуск peargram_bot.py..."
  python -u peargram_bot.py
  echo "[$(date '+%H:%M:%S')] Перезапуск через 2 секунды..."
  sleep 2
done
