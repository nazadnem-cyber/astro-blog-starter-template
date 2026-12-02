После любых правок обязательно:
1. npm run build (должно пройти без ошибок)
2. git add -A
3. git commit -m "краткое описание"
4. git push origin main

Деплой делают Cloudflare и GitHub Actions сами. `wrangler pages deploy` НЕ использовать.
Секреты, .env, токены не коммитить.

## Куда публикуется

| Адрес | Хостинг | Сборка |
| --- | --- | --- |
| `https://nazadnem-cyber.github.io/iva/` — основной рабочий | GitHub Pages | `.github/workflows/pages.yml`, `SITE_URL=https://nazadnem-cyber.github.io`, `SITE_BASE=/iva/` |
| `https://ivaviva.ru`, `https://www.ivaviva.ru` | Cloudflare Pages (`iva`) | тот же `main`, `SITE` по умолчанию `https://ivaviva.ru` |

- Ветка `main` защищена: 1 approving review, `enforce_admins: true`. Прямой push требует
  временно снять защиту и вернуть её обратно после push.
- `npm run prebuild` пересобирает `public/robots.txt` и `public/og.png` под текущие
  `SITE_URL`/`SITE_BASE`, поэтому коммитить их «вручную» не нужно — они всегда пересоздаются.
- Форма заявки: основной путь — GitHub Actions (`lead-to-telegram.yml`), резервный —
  переход на `https://iva-lead.nazadnem.workers.dev/send`, который возвращает на `/iva/`.
  Воркер лежит в `worker/`, деплой: `cd worker && npx wrangler deploy`.
- Проверка сборки под GitHub Pages:
  `SITE_URL=https://nazadnem-cyber.github.io SITE_BASE=/iva/ npm run build`.
