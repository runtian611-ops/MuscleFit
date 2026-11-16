/**
 * 生成动作演示媒体索引 src/shared/data/media.json
 *
 * 素材来自 exercises-dataset（MIT 数据 + Gym visual 授权媒体，180×180 GIF）：
 *   https://github.com/hasaneyldrm/exercises-dataset
 * 媒体版权：© Gym visual — https://gymvisual.com/ （按其许可在 180×180 分辨率下分发）
 *
 * GIF 需先下载到 assets/media/gifs/{我们的动作id}.gif（下载方法见 assets/media/README.md）。
 * 运行：node scripts/build-media.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** 我们的动作 id → 数据集里的英文动作名（人工核对过的对应关系） */
const MAP = {
  'bw-push-up': 'push-up',
  'db-bench-press': 'dumbbell bench press',
  'bb-bench-press': 'barbell bench press',
  'cable-fly': 'cable upper chest crossovers',
  'bw-pull-up': 'pull-up',
  'cable-lat-pulldown': 'cable lat pulldown full range of motion',
  'db-row': 'dumbbell bent over row',
  'bb-row': 'barbell bent over row',
  'cable-seated-row': 'cable seated row',
  'db-reverse-fly': 'dumbbell reverse fly',
  'db-shoulder-press': 'dumbbell seated shoulder press',
  'db-lateral-raise': 'dumbbell lateral raise',
  'db-curl': 'dumbbell biceps curl',
  'db-hammer-curl': 'dumbbell hammer curl',
  'cable-triceps-pushdown': 'cable triceps pushdown (v-bar)',
  'bw-hanging-leg-raise': 'hanging leg raise',
  'bw-dead-bug': 'dead bug',
  'bb-hip-thrust': null,
  'db-bulgarian-split-squat': null,
  'bb-back-squat': null,
  'machine-leg-press': 'sled 45в° leg press',
  'bb-rdl': 'barbell romanian deadlift',
  'bb-deadlift': 'barbell deadlift',
  'bw-glute-bridge': 'low glute bridge on floor',
  'bw-inverted-row': 'inverted row',
  'bw-bench-dip': 'bench dip (knees bent)',
  'bw-crunch': 'crunch floor',
  'bb-back-squat': 'barbell full squat',
  'machine-calf-raise': 'lever standing calf raise',
  'bw-calf-raise': 'bodyweight standing calf raise',
  'db-overhead-triceps-ext': 'dumbbell seated triceps extension',
  'bw-split-squat': 'split squats',
};

const items = {};
const problems = [];
for (const [actionId, datasetName] of Object.entries(MAP)) {
  if (!datasetName) continue;
  const gifPath = join(root, 'assets', 'media', 'gifs', `${actionId}.gif`);
  if (!existsSync(gifPath)) {
    problems.push(`本地缺 GIF：${actionId}.gif（${datasetName}）`);
    continue;
  }
  items[actionId] = {
    type: 'gif',
    src: `/static/media/${actionId}.gif`,
    source: 'exercises-dataset / Gym visual',
    license: '© Gym visual',
    datasetName,
  };
}

const payload = {
  _readme:
    '动作演示媒体索引。key 为动作 id，value 支持 {type:"video"|"gif", src, poster?, source, license}。src 用 /static/media/{actionId}.gif 或可公开访问的 https 地址。素材授权见 assets/media/README.md；没有条目的动作，客户端显示占位图，不影响功能。',
  _version: 2,
  _attribution: '演示 GIF © Gym visual — https://gymvisual.com/（经 exercises-dataset 在 180×180 分辨率下分发）',
  items,
};
writeFileSync(join(root, 'src', 'shared', 'data', 'media.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

console.log(`media.json 已生成，共 ${Object.keys(items).length} 个动作有演示 GIF`);
if (problems.length) {
  console.log('跳过：');
  for (const p of problems) console.log(`  - ${p}`);
}
