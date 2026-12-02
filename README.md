# IVA — сайт-визитка

Сайт для ИП: ИТ-услуги, маркетинг и дизайн для малого бизнеса. Astro 7, статическая сборка, светлый «дорогой» дизайн, форма заявки без базы данных.

- **Сайт:** собирается в `dist/`, деплоится на Cloudflare Pages.
- **Контент:** Markdown в `src/content/news/`, редактируется через Decap CMS (`/admin/`).
- **Заявки:** Cloudflare Worker → Telegram + Zoho Mail. Ничего не хранится на сервере.
- **Контакты и реквизиты:** один файл `src/data/site.json`.

## Стек

- Astro 7, `output: 'static'`, TypeScript strict
- `@astrojs/sitemap`, `@astrojs/rss`
- Self-hosted шрифты `@fontsource/unbounded` и `@fontsource/golos-text`
- Никаких Tailwind, UI-китов и jQuery
- `sharp` для генерации `og.png` перед сборкой

## Локальный запуск

Нужен Node.js **22.23.4+** (проверено на 26.x) и npm.

```bash
npm install
npm run dev
```

Сборка:

```bash
npm run build
```

`prebuild` автоматически создаёт `public/og.png` и `public/robots.txt` из `SITE` в `astro.config.mjs`. Не редактируйте эти два файла вручную — они перезапишутся.

Предпросмотр собранного сайта:

```bash
npm run preview
```

## Структура

```
src/
  components/        # Header, Footer, формы, карточки, FAQ, виджет
  content/news/      # 5 статей, Markdown
  data/
    site.json        # бренд, контакты, реквизиты — единственный источник
    services.ts      # 3 направления и 18 услуг
    faq.ts           # вопросы для FAQ и JSON-LD
  layouts/BaseLayout.astro
  lib/               # schema.org, форматирование дат
  pages/             # /, /services/, /about/, /news/, /contacts/, /privacy/, 404
  scripts/site.ts    # меню, аккордеоны, reveal, форма, Turnstile
  styles/global.css  # дизайн-токены и общие стили
public/
  admin/             # Decap CMS
  _headers           # кэширование и security-заголовки
  favicon.svg
  uploads/           # загрузки из CMS
worker/              # приём заявок: Telegram + Zoho Mail
worker-oauth/        # GitHub OAuth для Decap CMS
scripts/             # генерация og.png и robots.txt
```

## Домен и URL

Все абсолютные URL на сайте берутся из `SITE` в `astro.config.mjs`. Домен нигде не захардкожен в страницах.

Перед запуском на новом домене:

1. Поменяйте `SITE` в `astro.config.mjs`.
2. Пересоберите сайт — sitemap, canonical, OG и `robots.txt` обновятся.
3. Обновите `ALLOWED_ORIGINS` у воркера заявок и `CMS_ORIGIN` у OAuth-воркера.
4. Обновите `base_url` в `public/admin/config.yml`, если OAuth-воркер переехал.

## Форма заявки

Форма есть на главной (блок «Заявка») и на `/contacts/`. Поля: имя, телефон/email/@ник, услуга, сообщение, обязательное согласие. Есть honeypot и скрытый timestamp.

Поведение:

- Если `PUBLIC_LEAD_ENDPOINT` **не задан**, форма сразу показывает режим «Напишите нам напрямую» с Telegram и WhatsApp. Ошибок нет.
- Если задан — отправляет JSON на воркер. Успех: «Заявка ушла! Ответим в течение 15 минут». Ошибка сети или воркера: сообщение с кнопками мессенджеров.
- Форма пробует адреса по очереди: свой `/api/lead` на домене сайта (Pages Function), затем воркер, затем значения `PUBLIC_LEAD_ENDPOINT`/`PUBLIC_LEAD_ENDPOINT_FALLBACK`. У каждого запроса свой таймаут, поэтому «зависший» адрес больше не блокирует запасной.
- Если запрос ушёл, а ответ не вернулся (обрыв связи), форма не пишет «Не получилось отправить»: показывается панель «Связь прервалась» с готовым текстом для Telegram. Любой ответ 2xx считается доставкой.
- Turnstile подключается только если задан `PUBLIC_TURNSTILE_SITEKEY` **и** `TURNSTILE_SECRET` на воркере.

Переменные Cloudflare Pages (Settings → Environment variables):

| Переменная | Обязательно | Значение |
| --- | --- | --- |
| `PUBLIC_LEAD_ENDPOINT` | да, для работы формы | URL воркера заявок, например `https://iva-lead.<account>.workers.dev` |
| `PUBLIC_LEAD_ENDPOINT_FALLBACK` | нет | Необязательный запасной адрес. По умолчанию форма сама пробует `/api/lead` на своём домене, поэтому старый `https://iva-21y.pages.dev/api/lead` указывать не нужно |
| `PUBLIC_TURNSTILE_SITEKEY` | нет | Site key Turnstile |
| `TELEGRAM_BOT_TOKEN` | да, для `functions/api/lead.js` | Секрет BotFather — задаётся **только** в панели Cloudflare как Secret, не в репозитории |
| `TELEGRAM_CHAT_ID` | да, для `functions/api/lead.js` | ID чата, куда приходят заявки |

После добавления переменных пересоберите деплой (Cloudflare Pages → Retry deployment), потому что `PUBLIC_*` вшиваются на этапе сборки.

## Воркер заявок (`worker/`)

Принимает только `POST application/json`, проверяет CORS по `ALLOWED_ORIGINS`, длины полей, согласие, honeypot и timestamp (от 3 секунд до 2 часов). Параллельно отправляет заявку в Telegram и на почту через `Promise.allSettled`. Возвращает `{ "ok": true }`, если доставлено хотя бы в один канал, и `{ "ok": false }`, если оба канала упали. Тело заявки не логируется и нигде не сохраняется: ни KV, ни D1, ни R2, ни Queues.

### 1. Telegram-бот

1. В Telegram откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot`.
2. Придумайте имя и username. BotFather выдаст токен вида `123456789:AA...` — это `TELEGRAM_BOT_TOKEN`.
3. Напишите боту любое сообщение (или добавьте его в нужный чат/канал).
4. Откройте в браузере:
   `https://api.telegram.org/bot<ТОКЕН>/getUpdates`
   Найдите `"chat":{"id":...}` — это `TELEGRAM_CHAT_ID`.
5. Для канала: добавьте бота администратором и используйте id вида `-100...` или `@username` канала.

### 2. Zoho Mail

Нужен аккаунт Zoho Mail с доступом к API.

1. Зайдите на [api-console.zoho.com](https://api-console.zoho.com/) → **Self Client**.
2. Создайте клиент и сгенерируйте код с scope:
   `ZohoMail.messages.CREATE,ZohoMail.accounts.READ`
3. Обменяйте код на refresh token (код живёт около 10 минут):

```bash
curl "https://accounts.zoho.com/oauth/v2/token?grant_type=authorization_code&client_id=CLIENT_ID&client_secret=CLIENT_SECRET&code=CODE&redirect_uri=https://www.zoho.com"
```

4. Получите `ZOHO_ACCOUNT_ID`:

```bash
curl -H "Authorization: Zoho-oauthtoken ACCESS_TOKEN" \
  "https://mail.zoho.com/api/accounts"
```

5. В ответе найдите `accountId` — это `ZOHO_ACCOUNT_ID`.

**Важно про домен.** Пока домен не подтверждён в Zoho, отправляйте письма с адреса на `@zoho.com` и укажите его в `ZOHO_FROM_ADDRESS`. После подтверждения домена можно переключить `ZOHO_FROM_ADDRESS` на адрес вашего домена. Если Zoho ещё не настроен, воркер продолжит работать через Telegram — просто письма не будут уходить.

Для европейского дата-центра Zoho используйте `ZOHO_ACCOUNTS_DOMAIN=accounts.zoho.eu` и `ZOHO_MAIL_DOMAIN=mail.zoho.eu`. Для Индии — `.in`.

### 3. Деплой воркера

```bash
cd worker
npx wrangler deploy
```

Секреты:

```bash
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
npx wrangler secret put ZOHO_CLIENT_ID
npx wrangler secret put ZOHO_CLIENT_SECRET
npx wrangler secret put ZOHO_REFRESH_TOKEN
npx wrangler secret put ZOHO_ACCOUNT_ID
npx wrangler secret put ZOHO_FROM_ADDRESS
npx wrangler secret put MAIL_TO
# необязательно:
npx wrangler secret put TURNSTILE_SECRET
```

Переменные `ALLOWED_ORIGINS` (обязательно), `ZOHO_ACCOUNTS_DOMAIN`, `ZOHO_MAIL_DOMAIN` задаются в `wrangler.toml` или в панели Cloudflare. Пока `ALLOWED_ORIGINS` пуст, кросс-origin запросы отклоняются — это защита по умолчанию.

`MAIL_TO` — адрес, на который приходят заявки. `ZOHO_FROM_ADDRESS` — адрес отправителя в Zoho.

## Decap CMS и OAuth (`worker-oauth/`)

Админка: `/admin/`. Конфиг: `public/admin/config.yml`.

- Backend: GitHub, репозиторий `nazadnem-cyber/iva`, ветка `main`.
- Коллекции: `news` (Markdown) и `settings` (правит `src/data/site.json`).
- Загрузки: `public/uploads` → публичный путь `/uploads`.
- Editorial workflow выключен.

### GitHub OAuth App

1. GitHub → Settings → Developer settings → OAuth Apps → **New OAuth App**.
2. Homepage URL — адрес сайта.
3. Authorization callback URL:
   `https://<ваш-oauth-воркер>.workers.dev/callback`
4. Получите `Client ID` и создайте `Client Secret`.

### Деплой OAuth-воркера

```bash
cd worker-oauth
npx wrangler deploy
```

Секреты:

```bash
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
```

Переменная `CMS_ORIGIN` — origin админки, например `https://your-project.pages.dev`. Она используется как fallback при `postMessage`. Если оставить пустой, воркер отправит сообщение с `*`; для продакшена лучше указать точный origin.

После деплоя воркера:

1. Пропишите его URL в `public/admin/config.yml` → `backend.base_url`.
2. Убедитесь, что callback в GitHub OAuth App совпадает с `/callback` этого воркера.
3. Пересоберите и задеплойте сайт.

## Cloudflare Pages

1. Подключите репозиторий к Cloudflare Pages.
2. Framework preset — Astro.
3. Build command — `npm run build`.
4. Build output directory — `dist`.
5. Node version — 22.23.4 или новее.
6. Добавьте переменные `PUBLIC_LEAD_ENDPOINT` и, при необходимости, `PUBLIC_TURNSTILE_SITEKEY`.

Деплой на `main` запускается автоматически. **Не используйте** `wrangler pages deploy` — он создаст отдельный деплой мимо Git.

## GitHub Pages (основной рабочий адрес)

Основной публичный адрес — `https://ivaviva.ru/` (и `https://www.ivaviva.ru/`). Сайт собирается и
публикуется автоматически из `main` workflow `.github/workflows/pages.yml`; домен подключён к
GitHub Pages как custom domain.

- `SITE_URL=https://ivaviva.ru`, `SITE_BASE=/` — canonical, OG-теги, sitemap, `robots.txt` и RSS
  указывают на корень домена.
- DNS в Cloudflare: `A @` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
  `185.199.111.153`; `CNAME www` → `nazadnem-cyber.github.io`. Обе записи **DNS only**
  (серое облако): прокси Cloudflare для этого домена обрывает соединение в российских сетях.
- Заявки уходят через GitHub Actions (`lead-to-telegram.yml`), резервный путь — навигация на
  `https://iva-lead.nazadnem.workers.dev/send` (там же редирект обратно на `https://ivaviva.ru/`).
- `https://nazadnem-cyber.github.io/iva/` — технический адрес проекта; при включённом custom domain
  GitHub перенаправляет его на `https://ivaviva.ru/`.
- Cloudflare Pages (`iva`) продолжает собирать тот же `main`, но домен на него больше не указывает.

Локальная проверка сборки под домен:

```bash
SITE_URL=https://ivaviva.ru SITE_BASE=/ npm run build
```

После деплоя проверяйте: `/`, `/services/`, `/news/`, `/rss.xml`, `/sitemap-index.xml`,
`/robots.txt`, `/404.html`, `/admin/`.


## Что заменить перед запуском

| Что | Где | На что заменить |
| --- | --- | --- |
| `SITE` | `astro.config.mjs` | Финальный домен сайта |
| `ALLOWED_ORIGINS` | `worker/wrangler.toml` или панель Cloudflare | Домен сайта (и `pages.dev`, если нужен) |
| `CMS_ORIGIN` | `worker-oauth/wrangler.toml` или панель Cloudflare | Origin админки |
| `base_url` | `public/admin/config.yml` | URL задеплоенного OAuth-воркера |
| `PUBLIC_LEAD_ENDPOINT` | Cloudflare Pages → Environment variables | URL задеплоенного воркера заявок |
| Телефон, email, Telegram, WhatsApp | `src/data/site.json` | Реальные контакты |
| ИНН, ОГРНИП, юр. название, адрес | `src/data/site.json` | Реальные реквизиты |
| `privacyUpdated` | `src/data/site.json` | Дата редакции политики |
| `repo`, `branch` | `public/admin/config.yml` | Ваш репозиторий и ветка |
| Имя воркеров | `worker/wrangler.toml`, `worker-oauth/wrangler.toml` | Если хотите другие имена |
| Тексты кейсов и цифры | `src/data/services.ts`, `src/pages/about.astro`, `WhyUs.astro` | Фактические данные |

## Проверка перед публикацией

```bash
npm run build
```

Затем проверьте:

- Главная, `/services/`, `/about/`, `/news/`, статья, `/contacts/`, `/privacy/`, 404.
- Форму: успешная отправка, ошибка сети, honeypot, обязательное согласие, повторная отправка.
- Режим без `PUBLIC_LEAD_ENDPOINT`: сразу видны мессенджеры, ошибок нет.
- Мобильное меню и переходы через `ClientRouter` — меню, аккордеоны и форма работают после навигации.
- `/admin/` открывается, авторизация через GitHub проходит.
- В консоли нет ошибок, все ссылки живые, нет `lorem ipsum` и следов шаблона.

## Приватность

Форма не использует cookie и `localStorage`, не сохраняет заявки в браузере. Воркер не пишет тело заявки в логи и не хранит его. Данные уходят в Telegram и на почту. Политика на сайте — `/privacy/`, дата редакции берётся из `site.json`.
