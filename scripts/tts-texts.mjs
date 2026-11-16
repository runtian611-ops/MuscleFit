/**
 * 导出所有动作的播报文案（供 Python 批量合成 mp3 使用）
 * 运行：node scripts/tts-texts.mjs
 * 输出：assets/audio/_texts.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTtsText } from '../src/server/src/lib/tts-text.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const actions = JSON.parse(readFileSync(join(root, 'src', 'shared', 'data', 'actions.json'), 'utf8')).actions;

const out = {};
for (const action of actions) {
  out[action.id] = buildTtsText(action);
}

mkdirSync(join(root, 'assets', 'audio'), { recursive: true });
writeFileSync(join(root, 'assets', 'audio', '_texts.json'), JSON.stringify(out, null, 2), 'utf8');

const lens = Object.values(out).map((t) => t.length);
console.log(`导出 ${Object.keys(out).length} 条播报文案，长度 ${Math.min(...lens)}–${Math.max(...lens)} 字`);
