addEventListener('fetch', (event) => {
  event.respondWith(handle(event.request));
});

async function handle(request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token');
  if (!token) return new Response('no token', { status: 400 });
  let data;
  try {
    const u = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=10`);
    data = await u.json();
  } catch (e) {
    data = { error: String(e) };
  }
  return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
}
