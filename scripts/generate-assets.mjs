import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const configPath = path.join(root, 'astro.config.mjs');

const configSource = await readFile(configPath, 'utf8');
const siteMatch =
  configSource.match(/export const SITE\s*=\s*process\.env\.SITE_URL\s*\|\|\s*['"]([^'"]+)['"]/) ||
  configSource.match(/export const SITE\s*=\s*['"]([^'"]+)['"]/);

if (!siteMatch) {
  throw new Error('Не удалось найти export const SITE в astro.config.mjs');
}

const site = (process.env.SITE_URL || siteMatch[1]).replace(/\/+$/, '');
const basePath = ((process.env.SITE_BASE || '/').replace(/\/+$/, '') || '') + '/';
const host = new URL(site).host;

await mkdir(publicDir, { recursive: true });

/* ------------------------------- robots.txt ------------------------------ */

const robots = `User-agent: *
Allow: /
Disallow: ${basePath}admin/
Disallow: ${basePath}api/

User-agent: Yandex
Allow: /
Disallow: ${basePath}admin/
Disallow: ${basePath}api/
# Склеиваем UTM-метки и рекламные идентификаторы в один адрес
Clean-param: utm_source&utm_medium&utm_campaign&utm_term&utm_content&yclid&gclid&fbclid /

Sitemap: ${site}${basePath}sitemap-index.xml
`;

await writeFile(path.join(publicDir, 'robots.txt'), robots, 'utf8');

/* ---------------------------------- og.png ------------------------------- */

const ogSvg = `<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="mark" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
      <stop stop-color="#2E5BFF"/>
      <stop offset="0.56" stop-color="#8B3DFF"/>
      <stop offset="1" stop-color="#FF6B3D"/>
    </linearGradient>
    <linearGradient id="headline" x1="80" y1="250" x2="760" y2="380" gradientUnits="userSpaceOnUse">
      <stop stop-color="#1D2433"/>
      <stop offset="1" stop-color="#2E3A55"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1040 90) rotate(90) scale(360)">
      <stop stop-color="#8B3DFF" stop-opacity="0.2"/>
      <stop offset="1" stop-color="#8B3DFF" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(980 560) rotate(-90) scale(320)">
      <stop stop-color="#FF6B3D" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#FF6B3D" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow3" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(90 40) rotate(45) scale(360)">
      <stop stop-color="#2E5BFF" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#2E5BFF" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#1D2433" opacity="0.09"/>
    </pattern>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <filter id="cardShadow" x="-40%" y="-40%" width="180%" height="180%">
      <feDropShadow dx="0" dy="22" stdDeviation="26" flood-color="#4A371C" flood-opacity="0.18"/>
    </filter>
  </defs>

  <rect width="1200" height="630" fill="#FAF7F1"/>
  <rect width="1200" height="630" fill="url(#glow3)"/>
  <rect width="1200" height="630" fill="url(#glow1)"/>
  <rect width="1200" height="630" fill="url(#glow2)"/>
  <rect x="620" y="0" width="580" height="630" fill="url(#dots)" opacity="0.65"/>

  <!-- brand -->
  <g transform="translate(80 64)">
    <rect width="64" height="64" rx="18" fill="url(#mark)"/>
    <path d="M18 46 32 18l14 28" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 38h16" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round"/>
    <text x="82" y="43" fill="#1D2433" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="34" font-weight="700" letter-spacing="-0.5">IVA</text>
    <text x="160" y="42" fill="#5A6478" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="18" font-weight="400">ИТ · маркетинг · дизайн</text>
  </g>

  <!-- headline -->
  <text x="78" y="258" fill="url(#headline)" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="66" font-weight="700" letter-spacing="-2.2">ИТ, маркетинг и дизайн</text>
  <text x="78" y="334" fill="url(#headline)" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="66" font-weight="700" letter-spacing="-2.2">для малого бизнеса</text>
  <text x="80" y="392" fill="#5A6478" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="25" font-weight="400">Техника, трафик и визуал — в одной команде.</text>

  <!-- chips -->
  <g font-family="Arial, 'DejaVu Sans', sans-serif" font-size="18" font-weight="600">
    <rect x="80" y="450" width="118" height="46" rx="23" fill="#FFFFFF" stroke="#E7E0D2"/>
    <circle cx="102" cy="473" r="5" fill="#2E5BFF"/>
    <text x="116" y="479" fill="#1D2433">ИТ</text>

    <rect x="210" y="450" width="166" height="46" rx="23" fill="#FFFFFF" stroke="#E7E0D2"/>
    <circle cx="232" cy="473" r="5" fill="#FF6B3D"/>
    <text x="246" y="479" fill="#1D2433">Маркетинг</text>

    <rect x="388" y="450" width="136" height="46" rx="23" fill="#FFFFFF" stroke="#E7E0D2"/>
    <circle cx="410" cy="473" r="5" fill="#8B3DFF"/>
    <text x="424" y="479" fill="#1D2433">Дизайн</text>
  </g>

  <!-- footer -->
  <g font-family="Arial, 'DejaVu Sans', sans-serif">
    <text x="80" y="566" fill="#1D2433" font-size="20" font-weight="600">Отвечаем за 15 минут · работаем по договору</text>
    <text x="80" y="594" fill="#5A6478" font-size="16">${host}</text>
  </g>

  <!-- right visual -->
  <g transform="translate(800 150)">
    <circle cx="220" cy="165" r="190" stroke="#E7E0D2" stroke-width="1.6" stroke-dasharray="6 10" fill="none"/>
    <circle cx="220" cy="165" r="148" stroke="#E7E0D2" stroke-width="1.4" fill="none" opacity="0.8"/>
    <circle cx="220" cy="17" r="6" fill="#2E5BFF"/>
    <circle cx="368" cy="165" r="5" fill="#FF6B3D"/>
    <circle cx="220" cy="313" r="5" fill="#8B3DFF"/>

    <g filter="url(#cardShadow)">
      <rect x="112" y="57" width="216" height="216" rx="48" fill="url(#mark)"/>
      <path d="M170 222 220 112l50 110" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M193 186h54" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round"/>
    </g>

    <g>
      <rect x="-6" y="26" width="126" height="52" rx="16" fill="#FFFFFF" stroke="#E7E0D2"/>
      <circle cx="22" cy="52" r="5" fill="#2E5BFF"/>
      <text x="38" y="58" fill="#1D2433" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="17" font-weight="600">поддержка</text>

      <rect x="318" y="256" width="112" height="52" rx="16" fill="#FFFFFF" stroke="#E7E0D2"/>
      <circle cx="346" cy="282" r="5" fill="#FF6B3D"/>
      <text x="362" y="288" fill="#1D2433" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="17" font-weight="600">трафик</text>

      <rect x="118" y="300" width="102" height="52" rx="16" fill="#FFFFFF" stroke="#E7E0D2"/>
      <circle cx="146" cy="326" r="5" fill="#8B3DFF"/>
      <text x="162" y="332" fill="#1D2433" font-family="Arial, 'DejaVu Sans', sans-serif" font-size="17" font-weight="600">бренд</text>
    </g>

    <path d="M58 120v20M48 130h20" stroke="#FF6B3D" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M404 92v14M397 99h14" stroke="#8B3DFF" stroke-width="2.2" stroke-linecap="round"/>
  </g>

  <rect width="1200" height="630" filter="url(#grain)" opacity="0.035"/>
  <rect x="1" y="1" width="1198" height="628" rx="0" stroke="#E7E0D2" stroke-width="2"/>
</svg>`;

await sharp(Buffer.from(ogSvg, 'utf8'))
  .resize(1200, 630)
  .png({ compressionLevel: 9 })
  .toFile(path.join(publicDir, 'og.png'));

console.log(`[assets] robots.txt и og.png обновлены для ${host}`);
