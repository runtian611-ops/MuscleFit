/**
 * 把 src/shared/data 下的权威数据同步到客户端，保证前后端同源；
 * 同时把 assets/media/gifs 下的演示 GIF 同步到客户端 static 目录。
 * 运行：node scripts/sync-data.mjs
 */
import { mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const from = join(root, 'src', 'shared', 'data');
const to = join(root, 'src', 'client', 'src', 'data');

mkdirSync(to, { recursive: true });

const files = readdirSync(from).filter((f) => f.endsWith('.json'));
for (const file of files) {
  copyFileSync(join(from, file), join(to, file));
  console.log(`synced ${file}`);
}
console.log(`共同步 ${files.length} 个数据文件 → src/client/src/data`);

// 演示媒体（unpackage 与 static 都不入库，构建前从 assets 同步）
const gifFrom = join(root, 'assets', 'media', 'gifs');
const gifTo = join(root, 'src', 'client', 'static', 'media');
if (existsSync(gifFrom)) {
  mkdirSync(gifTo, { recursive: true });
  const gifs = readdirSync(gifFrom).filter((f) => f.endsWith('.gif'));
  for (const gif of gifs) copyFileSync(join(gifFrom, gif), join(gifTo, gif));
  console.log(`共同步 ${gifs.length} 个演示 GIF → src/client/static/media`);
}
