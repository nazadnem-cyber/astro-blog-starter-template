/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_LEAD_ENDPOINT?: string;
  readonly PUBLIC_LEAD_ENDPOINT_FALLBACK?: string;
  readonly PUBLIC_TURNSTILE_SITEKEY?: string;
  readonly PUBLIC_YANDEX_METRICA_ID?: string;
  readonly PUBLIC_YANDEX_VERIFICATION?: string;
  readonly PUBLIC_GOOGLE_VERIFICATION?: string;
  readonly PUBLIC_GITHUB_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
