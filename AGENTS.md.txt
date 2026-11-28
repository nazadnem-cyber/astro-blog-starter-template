После любых правок обязательно:
1. npm run build (должно пройти без ошибок)
2. git add -A
3. git commit -m "краткое описание"
4. git push origin main
Деплой делает Cloudflare сам. wrangler pages deploy НЕ использовать.
Секреты, .env, токены не коммитить.