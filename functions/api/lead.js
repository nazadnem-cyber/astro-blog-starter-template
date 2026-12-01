const ALLOWED_ORIGINS = [
  'https://nazadnem-cyber.github.io',
  'https://iva-21y.pages.dev',
  'https://ivaviva.ru',
  'https://www.ivaviva.ru',
  'http://localhost:4321',
];

function formResponse(ok) {
  const html = `<!doctype html><html><body><script>parent.postMessage({source:'iva-lead',ok:${ok ? 'true' : 'false'}},'*');</script></body></html>`;
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (ALLOWED_ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;

  const json = (data, status) => new Response(JSON.stringify(data), { status, headers });

  try {
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ ok: false }, 403);

    const contentType = request.headers.get('Content-Type') || '';
    const isForm = contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data');
    const raw = await request.text();
    if (raw.length > 20 * 1024) return json({ ok: false }, 413);

    let payload;
    if (isForm) {
      const params = new URLSearchParams(raw);
      payload = Object.fromEntries(params.entries());
      payload.consent = payload.consent === 'true';
    } else {
      payload = JSON.parse(raw);
    }
    const respond = (ok) => (isForm ? formResponse(ok) : json({ ok }, ok ? 200 : 502));

    const name = String(payload?.name || '').trim().slice(0, 80);
    const contact = String(payload?.contact || '').trim().slice(0, 120);
    const service = String(payload?.service || '').trim().slice(0, 120);
    const message = String(payload?.message || '').trim().slice(0, 2000);
    const page = String(payload?.page || '').trim().slice(0, 300);

    if (name.length < 2 || !contact || payload?.consent !== true) {
      return isForm ? formResponse(false) : json({ ok: false }, 400);
    }

    const token = env.TELEGRAM_BOT_TOKEN;
    const chat = env.TELEGRAM_CHAT_ID;
    if (!token || !chat) {
      return isForm ? formResponse(false) : json({ ok: false, error: 'Lead delivery is not configured' }, 502);
    }
    const text = [
      'Новая заявка с сайта IVA',
      '',
      `Имя: ${name}`,
      `Контакт: ${contact}`,
      `Услуга: ${service || 'не выбрана'}`,
      `Сообщение: ${message || '—'}`,
      `Страница: ${page || '—'}`,
      `Время: ${new Date().toISOString()}`,
    ].join('\n');

    const tg = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000), disable_web_page_preview: true }),
      },
    );
    const data = await tg.json().catch(() => null);
    return respond(tg.ok && data?.ok === true);
  } catch {
    return json({ ok: false }, 500);
  }
}

export async function onRequestOptions(context) {
  const origin = context.request.headers.get('Origin') || '';
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return new Response(null, { status: 204, headers });
}
