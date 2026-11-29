const TELEGRAM_BOT_TOKEN = '9142083651:AAE_H52eLK5ntrbnWXxmGOfMtMm8VVmwKYk';
const TELEGRAM_CHAT_ID = '434427705';

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const payload = await request.json();
    const name = String(payload?.name || '').trim().slice(0, 80);
    const contact = String(payload?.contact || '').trim().slice(0, 120);
    const service = String(payload?.service || '').trim().slice(0, 120);
    const message = String(payload?.message || '').trim().slice(0, 2000);
    const page = String(payload?.page || '').trim().slice(0, 300);

    if (name.length < 2 || !contact || payload?.consent !== true) {
      return json({ ok: false }, 400);
    }

    const token = env.TELEGRAM_BOT_TOKEN || TELEGRAM_BOT_TOKEN;
    const chat = env.TELEGRAM_CHAT_ID || TELEGRAM_CHAT_ID;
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
    return json({ ok: tg.ok && data?.ok === true }, tg.ok && data?.ok === true ? 200 : 502);
  } catch (e) {
    return json({ ok: false, error: String(e) }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  });
}
