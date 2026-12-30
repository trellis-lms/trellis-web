/**
 * Draws the pictures a shared link shows (one per language) and the site icons, into public/images and
 * src/app/favicon.ico. They are committed, so the server draws nothing: run this again after the home
 * headline or the brand changes, and look at the results.
 *
 *   node scripts/og/build-link-preview.mjs
 *
 * Needs the Playwright browser and network access for the two web fonts.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { SCENE } from "../onboarding/learn/capture/youtube.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const BRAND = "#3b4fd8";
const SIZE = { width: 1200, height: 630 };
const JPEG_QUALITY = 88;
const ICONS = [
  { file: "public/images/icons/icon-32.png", size: 32, radius: 0.22, glyph: 0.72 },
  // iOS and Android cut their own corners, so these fill the square and keep the glyph well inside.
  { file: "public/images/icons/apple-touch-icon.png", size: 180, radius: 0, glyph: 0.6 },
  { file: "public/images/icons/icon-192.png", size: 192, radius: 0, glyph: 0.6 },
  { file: "public/images/icons/icon-512.png", size: 512, radius: 0, glyph: 0.6 },
];
const FAVICON_SIZES = [16, 32, 48];

/** The line spoken in the sample lesson, and what it means to a reader of each language. */
const SPOKEN = "おはよう！今日の調子はどう？";
const MEANING = {
  vi: "Chào buổi sáng! Hôm nay bạn thế nào?",
  en: "Good morning! How are you today?",
  zh: "早上好！今天过得怎么样？",
};

/** The mark of the app's header (lucide "graduation-cap"). */
const CAP =
  '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>';
const cap = (size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${CAP}</svg>`;

const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@500;700;800&family=Noto+Sans+JP:wght@700&family=Noto+Sans+SC:wght@500;700;900&display=swap";

function preview(locale) {
  const home = JSON.parse(readFileSync(join(ROOT, `src/i18n/messages/${locale}/home.json`), "utf8"));
  const family = locale === "zh" ? "'Noto Sans SC'" : "Inter, 'Noto Sans SC'";
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><link rel="stylesheet" href="${FONTS}"><style>
    * { margin: 0; box-sizing: border-box; }
    body { width: ${SIZE.width}px; height: ${SIZE.height}px; display: flex; align-items: center; gap: 48px; padding: 64px;
      background: linear-gradient(135deg, #f7f8fa 0%, #e8ecff 100%); color: #14171f; font-family: ${family}; }
    .words { flex: 1; min-width: 0; }
    .brand { display: flex; align-items: center; gap: 18px; font: 800 44px Inter; margin-bottom: 40px; }
    .mark { width: 76px; height: 76px; border-radius: 18px; background: ${BRAND}; display: grid; place-items: center; }
    h1 { font-size: ${locale === "zh" ? 78 : 66}px; font-weight: ${locale === "zh" ? 900 : 800}; line-height: 1.18;
      letter-spacing: ${locale === "zh" ? "0" : "-0.02em"}; text-wrap: balance; }
    .card { width: 520px; flex: none; border-radius: 28px; overflow: hidden; background: #fff;
      box-shadow: 0 24px 60px rgba(27, 36, 110, 0.22); }
    .scene { height: 292px; }
    .scene svg { display: block; }
    .lines { padding: 24px 20px 28px; text-align: center; white-space: nowrap; }
    .spoken { font: 700 34px 'Noto Sans JP'; }
    .meaning { margin-top: 12px; font-size: 25px; font-weight: 700; color: ${BRAND}; }
  </style></head><body>
    <div class="words"><div class="brand"><span class="mark">${cap(46)}</span>Trellis</div><h1>${home.hero.title}</h1></div>
    <div class="card"><div class="scene">${SCENE}</div><div class="lines"><p class="spoken" lang="ja">${SPOKEN}</p><p class="meaning">${MEANING[locale]}</p></div></div>
  </body></html>`;
}

const icon = ({ size, radius, glyph }) =>
  `<!doctype html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;border-radius:${size * radius}px;background:${BRAND};display:grid;place-items:center">${cap(Math.round(size * glyph))}</div></body>`;

/** An ICO file holding PNG pictures, which every current browser reads. */
function ico(pictures) {
  const header = Buffer.alloc(6 + 16 * pictures.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);
  let offset = header.length;
  pictures.forEach(({ size, data }, index) => {
    const at = 6 + 16 * index;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pictures.map(({ data }) => data)]);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SIZE });
for (const locale of Object.keys(MEANING)) {
  await page.setContent(preview(locale), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(ROOT, `public/images/og/link-${locale}.jpg`), quality: JPEG_QUALITY });
}
const draw = async (spec) => {
  await page.setViewportSize({ width: spec.size, height: spec.size });
  await page.setContent(icon(spec));
  return page.screenshot({ omitBackground: true });
};
for (const spec of ICONS) writeFileSync(join(ROOT, spec.file), await draw(spec));
const favicons = [];
for (const size of FAVICON_SIZES)
  favicons.push({ size, data: await draw({ size, radius: 0.22, glyph: 0.76 }) });
writeFileSync(join(ROOT, "src/app/favicon.ico"), ico(favicons));
await browser.close();
