/**
 * 由 anatomy-data.js 生成可直接查看的静态预览：
 *   assets/anatomy/front.svg、back.svg、preview.html
 * 运行：node scripts/render-anatomy.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ANATOMY } from '../src/client/src/components/anatomy-data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'assets', 'anatomy');
mkdirSync(outDir, { recursive: true });

const HIGHLIGHT = { front: 'pectoralis-major', back: 'latissimus-dorsi' };

function svgOf(view, highlight) {
  const body = view.body.map((d) => `<path d="${d}"/>`).join('');
  // 选中的肌群最后绘制，避免被相邻肌群覆盖
  const entries = Object.entries(view.muscles);
  entries.sort(([a], [b]) => (a === highlight ? 1 : 0) - (b === highlight ? 1 : 0));
  const muscles = entries
    .map(
      ([id, paths]) =>
        `<g data-muscle="${id}" fill="${id === highlight ? '#FFD400' : '#C9C9C9'}" stroke="${id === highlight ? '#111' : '#B5B5B5'}" stroke-width="${id === highlight ? 3 : 1}">${paths
          .map((d) => `<path d="${d}"/>`)
          .join('')}</g>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.viewBox}" width="${Math.round(
    view.aspect * 520,
  )}" height="520"><g fill="#EDEDED" stroke="#DCDCDC" stroke-width="1.5">${body}</g>${muscles}</svg>`;
}

writeFileSync(join(outDir, 'front.svg'), svgOf(ANATOMY.front, HIGHLIGHT.front), 'utf8');
writeFileSync(join(outDir, 'back.svg'), svgOf(ANATOMY.back, HIGHLIGHT.back), 'utf8');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:28px;background:#eef2f7;font-family:system-ui,sans-serif}
h2{font-size:15px;color:#111;margin:0 0 8px}
.wrap{display:flex;gap:36px;justify-content:center}
.panel{background:#fff;border-radius:16px;padding:16px 22px}
img{height:520px;display:block}
</style></head><body><div class="wrap">
<div class="panel"><h2>正面 · 选中胸大肌</h2><img src="front.svg?v=${Date.now()}"></div>
<div class="panel"><h2>背面 · 选中背阔肌</h2><img src="back.svg?v=${Date.now()}"></div>
</div></body></html>`;

writeFileSync(join(outDir, 'preview.html'), html, 'utf8');
console.log('已生成 assets/anatomy/{front,back}.svg 与 preview.html');
