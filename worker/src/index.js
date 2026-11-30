const MAX_BODY_BYTES = 20 * 1024;
const MIN_FORM_AGE_MS = 3 * 1000;
const MAX_FORM_AGE_MS = 2 * 60 * 60 * 1000;

function json(data, status, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function corsHeaders(origin, allowed) {
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

function parseAllowed(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

async function fetchWithTimeout(url, init = {}, ms = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function isValidContact(value) {
  const raw = value.trim();
  if (!raw || raw.length > 120) return false;
  if (/^@[a-zA-Z0-9_]{3,32}$/.test(raw)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw)) return true;

  const digits = raw.replace(/\D/g, '');
  return /^[+]?[\d\s().-]{10,25}$/.test(raw) && digits.length >= 10 && digits.length <= 15;
}

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;

  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const data = await response.json();
    return data.success === true;
  } catch {
    return false;
  }
}

async function sendTelegram(env, lead) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;

  const lines = [
    'Новая заявка с сайта IVA',
    '',
    `Имя: ${lead.name}`,
    `Контакт: ${lead.contact}`,
    `Услуга: ${lead.service || 'не выбрана'}`,
    `Сообщение: ${lead.message || '—'}`,
    `Страница: ${lead.page || '—'}`,
    `Время: ${new Date(lead.ts).toISOString()}`,
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetchWithTimeout(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: lines.join('\n').slice(0, 4000),
            disable_web_page_preview: true,
          }),
        },
        8000,
      );

      if (response.ok) {
        const data = await response.json();
        if (data.ok === true) return true;
      }
    } catch {
      // retry
    }
  }

  return false;
}

async function getZohoAccessToken(env) {
  const accountsDomain = env.ZOHO_ACCOUNTS_DOMAIN || 'accounts.zoho.com';
  const params = new URLSearchParams({
    refresh_token: env.ZOHO_REFRESH_TOKEN,
    client_id: env.ZOHO_CLIENT_ID,
    client_secret: env.ZOHO_CLIENT_SECRET,
    grant_type: 'refresh_token',
  });

  const response = await fetchWithTimeout(`https://${accountsDomain}/oauth/v2/token?${params.toString()}`, {
    method: 'POST',
  });
  if (!response.ok) return null;
  const data = await response.json();
  return typeof data.access_token === 'string' ? data.access_token : null;
}

async function sendEmail(env, lead) {
  if (
    !env.ZOHO_CLIENT_ID ||
    !env.ZOHO_CLIENT_SECRET ||
    !env.ZOHO_REFRESH_TOKEN ||
    !env.ZOHO_ACCOUNT_ID ||
    !env.ZOHO_FROM_ADDRESS ||
    !env.MAIL_TO
  ) {
    return false;
  }

  try {
    const token = await getZohoAccessToken(env);
    if (!token) return false;

    const mailDomain = env.ZOHO_MAIL_DOMAIN || 'mail.zoho.com';
    const content = [
      'Новая заявка с сайта IVA',
      '',
      `Имя: ${lead.name}`,
      `Контакт: ${lead.contact}`,
      `Услуга: ${lead.service || 'не выбрана'}`,
      '',
      'Сообщение:',
      lead.message || '—',
      '',
      `Страница: ${lead.page || '—'}`,
      `Время: ${new Date(lead.ts).toISOString()}`,
    ].join('\n');

    const response = await fetchWithTimeout(
      `https://${mailDomain}/api/accounts/${encodeURIComponent(env.ZOHO_ACCOUNT_ID)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Zoho-oauthtoken ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fromAddress: env.ZOHO_FROM_ADDRESS,
          toAddress: env.MAIL_TO,
          subject: `Заявка с сайта IVA — ${lead.name}`,
          content,
          mailFormat: 'plaintext',
        }),
      },
    );

    if (!response.ok) return false;
    const data = await response.json().catch(() => null);
    return Boolean(data && (data.status?.code === 200 || data.data));
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env, ctx) {
    const allowed = parseAllowed(env.ALLOWED_ORIGINS);
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(origin, allowed);

    if (origin && (allowed.length === 0 || !allowed.includes(origin))) {
      return json({ ok: false }, 403, cors);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    if (request.method !== 'POST') {
      return json({ ok: false }, 405, { ...cors, Allow: 'POST, OPTIONS' });
    }

    const contentType = request.headers.get('Content-Type') || '';
    if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
      return json({ ok: false }, 415, cors);
    }

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return json({ ok: false }, 413, cors);
    }

    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      return json({ ok: false }, 400, cors);
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return json({ ok: false }, 400, cors);
    }

    // Honeypot: pretend everything is fine and send nothing.
    if (clean(payload.company, 200) !== '') {
      return json({ ok: true }, 200, cors);
    }

    const name = clean(payload.name, 80);
    const contact = clean(payload.contact, 120);
    const service = clean(payload.service, 120);
    const message = clean(payload.message, 2000);
    const page = clean(payload.page, 300);
    const ts = Number(payload.ts);

    if (name.length < 2) {
      return json({ ok: false }, 400, cors);
    }

    if (!isValidContact(contact)) {
      return json({ ok: false }, 400, cors);
    }

    if (payload.consent !== true) {
      return json({ ok: false }, 400, cors);
    }

    if (!Number.isFinite(ts)) {
      return json({ ok: false }, 400, cors);
    }

    const age = Date.now() - ts;
    if (age > MAX_FORM_AGE_MS) {
      return json({ ok: false }, 400, cors);
    }

    const turnstileToken = clean(payload.turnstileToken, 2048);
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const human = await verifyTurnstile(env, turnstileToken, ip);
    if (!human) {
      return json({ ok: false }, 400, cors);
    }

    const lead = { name, contact, service, message, page, ts };

    // Telegram is the channel the visitor gets no feedback from the page about,
    // so it decides the answer. The email copy is started in parallel and kept
    // alive after the response — waiting for Zoho used to delay the answer past
    // the browser timeout and made a delivered lead look like a failure.
    const email = sendEmail(env, lead).catch(() => false);
    const telegramOk = await sendTelegram(env, lead).catch(() => false);

    if (telegramOk) {
      if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(email);
      return json({ ok: true }, 200, cors);
    }

    const emailOk = await Promise.race([
      email,
      new Promise((resolve) => setTimeout(() => resolve(false), 6000)),
    ]);
    if (!emailOk) return json({ ok: false }, 502, cors);

    return json({ ok: true }, 200, cors);
  },
};
