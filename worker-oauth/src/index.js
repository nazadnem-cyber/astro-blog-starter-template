const STATE_COOKIE = 'iva_oauth_state';
const STATE_MAX_AGE = 600;

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

function errorPage(message) {
  return html(
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Ошибка авторизации</title>
<style>body{font-family:system-ui,sans-serif;background:#faf7f1;color:#1d2433;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
main{max-width:460px;background:#fff;border:1px solid #e7e0d2;border-radius:18px;padding:28px;box-shadow:0 18px 46px rgba(84,62,28,.09)}
h1{font-size:1.2rem;margin:0 0 10px}p{color:#5a6478;line-height:1.5;margin:0 0 16px}code{background:#f2ede4;padding:2px 6px;border-radius:6px}</style>
</head><body><main><h1>Не удалось войти</h1><p>${message}</p><p>Закройте это окно и попробуйте снова.</p></main></body></html>`,
    400,
  );
}

function successPage(payload, targetOrigin) {
  const message = `authorization:github:success:${JSON.stringify(payload)}`;
  const script = `
(function () {
  var message = ${JSON.stringify(message)};
  var fallback = ${JSON.stringify(targetOrigin)};

  function receiveMessage(event) {
    if (window.opener) {
      window.opener.postMessage(message, event.origin || fallback);
    }
    window.removeEventListener('message', receiveMessage, false);
    setTimeout(function () { window.close(); }, 250);
  }

  window.addEventListener('message', receiveMessage, false);

  if (window.opener) {
    window.opener.postMessage('authorization:github:ready', '*');
  }
})();
`;

  return html(
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Авторизация</title>
<style>body{font-family:system-ui,sans-serif;background:#faf7f1;color:#1d2433;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
main{max-width:420px;background:#fff;border:1px solid #e7e0d2;border-radius:18px;padding:28px;box-shadow:0 18px 46px rgba(84,62,28,.09)}
h1{font-size:1.2rem;margin:0 0 8px}p{color:#5a6478;line-height:1.5;margin:0}</style>
</head><body><main><h1>Авторизация успешна</h1><p>Можно закрыть это окно — оно закроется само.</p></main>
<script>${script}</script></body></html>`,
  );
}

function readCookie(request, name) {
  const cookie = request.headers.get('Cookie') || '';
  for (const part of cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

function stateCookie(value, maxAge) {
  return `${STATE_COOKIE}=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function randomState() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function callbackUrl(request, env) {
  if (env.OAUTH_CALLBACK_URL) return env.OAUTH_CALLBACK_URL;
  const url = new URL(request.url);
  return `${url.origin}/callback`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/') {
      return html(
        '<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>IVA OAuth</title></head><body style="font-family:system-ui,sans-serif;padding:40px;background:#faf7f1;color:#1d2433"><h1>IVA OAuth</h1><p>Сервис авторизации Decap CMS. Откройте /auth из админки.</p></body></html>',
      );
    }

    if (url.pathname === '/auth') {
      if (!env.GITHUB_CLIENT_ID) {
        return errorPage('Не задан <code>GITHUB_CLIENT_ID</code> на стороне воркера.');
      }

      const state = randomState();
      const redirectUri = callbackUrl(request, env);

      const authorize = new URL('https://github.com/login/oauth/authorize');
      authorize.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
      authorize.searchParams.set('redirect_uri', redirectUri);
      authorize.searchParams.set('scope', 'repo,user');
      authorize.searchParams.set('state', state);
      authorize.searchParams.set('allow_signup', 'false');

      return new Response(null, {
        status: 302,
        headers: {
          Location: authorize.toString(),
          'Set-Cookie': stateCookie(state, STATE_MAX_AGE),
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const expectedState = readCookie(request, STATE_COOKIE);

      if (url.searchParams.get('error')) {
        return errorPage('GitHub вернул ошибку авторизации.');
      }

      if (!code || !state || !expectedState || state !== expectedState) {
        return errorPage('Неверный или устаревший параметр <code>state</code>. Попробуйте войти заново.');
      }

      if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
        return errorPage('Не заданы <code>GITHUB_CLIENT_ID</code> и <code>GITHUB_CLIENT_SECRET</code>.');
      }

      const redirectUri = callbackUrl(request, env);

      try {
        const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'User-Agent': 'iva-oauth-worker',
          },
          body: JSON.stringify({
            client_id: env.GITHUB_CLIENT_ID,
            client_secret: env.GITHUB_CLIENT_SECRET,
            code,
            redirect_uri: redirectUri,
          }),
        });

        const tokenData = await tokenResponse.json();

        if (!tokenResponse.ok || !tokenData.access_token) {
          return errorPage('GitHub не выдал токен. Проверьте настройки OAuth App и секреты воркера.');
        }

        const targetOrigin = env.CMS_ORIGIN || '*';

        const response = successPage(
          {
            token: tokenData.access_token,
            provider: 'github',
          },
          targetOrigin,
        );

        response.headers.append('Set-Cookie', stateCookie('', 0));
        return response;
      } catch {
        return errorPage('Не удалось связаться с GitHub. Попробуйте ещё раз через минуту.');
      }
    }

    return html('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>404</title></head><body>Not found</body></html>', 404);
  },
};
