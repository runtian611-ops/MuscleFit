/**
 * 客户端静态自检（不需要安装 uni-app 构建工具链也能跑）：
 * 1. pages.json / manifest.json 可解析，页面文件都存在
 * 2. 所有 .vue 文件的 <template> 与 <script setup> 能被 Vue 编译器编译
 * 3. 图谱热区覆盖 muscles.json 的全部 15 块肌肉
 * 运行：node scripts/verify-client.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { ANATOMY } from '../src/client/src/components/anatomy-data.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const client = join(root, 'src', 'client');
const src = join(client, 'src');
// 从客户端依赖树里取 Vue 编译器（根目录不重复安装）
const require = createRequire(join(client, 'package.json'));
const { parse, compileScript, compileTemplate } = require('@vue/compiler-sfc');

let pass = 0;
let fail = 0;
const check = (name, ok, extra = '') => {
  if (ok) {
    pass += 1;
    console.log(`  ok   ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL ${name}${extra ? ` — ${extra}` : ''}`);
  }
};

// 1. 入口配置
const pages = JSON.parse(readFileSync(join(src, 'pages.json'), 'utf8'));
check(`pages.json 共 ${pages.pages.length} 个页面`, pages.pages.length >= 5);
for (const p of pages.pages) {
  check(`页面存在 ${p.path}`, existsSync(join(src, `${p.path}.vue`)));
}
JSON.parse(readFileSync(join(src, 'manifest.json'), 'utf8'));
check('manifest.json 可解析', true);

// 2. SFC 编译
const vueFiles = [
  'App.vue',
  'components/MuscleMap.vue',
  ...pages.pages.map((p) => `${p.path}.vue`),
];
for (const file of vueFiles) {
  const filename = join(src, file);
  const source = readFileSync(filename, 'utf8');
  const { descriptor, errors } = parse(source, { filename });
  if (errors.length) {
    check(`${file} 解析`, false, errors[0].message);
    continue;
  }
  let ok = true;
  let message = '';
  try {
    if (descriptor.scriptSetup || descriptor.script) compileScript(descriptor, { id: file });
    if (descriptor.template) {
      const r = compileTemplate({
        source: descriptor.template.content,
        filename,
        id: file,
        compilerOptions: { isCustomElement: () => true },
      });
      if (r.errors.length) {
        ok = false;
        message = r.errors[0].message || String(r.errors[0]);
      }
    }
  } catch (err) {
    ok = false;
    message = err.message;
  }
  check(`${file} 编译通过`, ok, message);
}

// 3. 数据与热区覆盖
const muscles = JSON.parse(readFileSync(join(root, 'src', 'shared', 'data', 'muscles.json'), 'utf8')).muscles;
const actions = JSON.parse(readFileSync(join(root, 'src', 'shared', 'data', 'actions.json'), 'utf8')).actions;
const muscleIds = new Set(muscles.map((m) => m.id));
const hot = new Set([...Object.keys(ANATOMY.front.muscles), ...Object.keys(ANATOMY.back.muscles)]);
const missing = [...muscleIds].filter((id) => !hot.has(id));
const unknown = [...hot].filter((id) => !muscleIds.has(id));
check(`15 块肌肉全部有热区（缺 ${missing.length}）`, missing.length === 0, missing.join(','));
check('热区没有未知肌肉 id', unknown.length === 0, unknown.join(','));
check(
  `图谱数据含 MIT 授权信息（${ANATOMY.license.license}）`,
  ANATOMY.license.license === 'MIT' && Boolean(ANATOMY.license.url),
);
const emptyGroups = [...hot].filter((id) => {
  const paths = [...(ANATOMY.front.muscles[id] || []), ...(ANATOMY.back.muscles[id] || [])];
  return paths.length === 0;
});
check('没有空的肌肉路径组', emptyGroups.length === 0, emptyGroups.join(','));

// 3.1 演示媒体：索引里的 GIF 必须真的同步到了 static 目录
const media = JSON.parse(readFileSync(join(root, 'src', 'shared', 'data', 'media.json'), 'utf8'));
const mediaItems = Object.entries(media.items || {});
check(`演示媒体 ${mediaItems.length} 条`, mediaItems.length >= 20);
const mediaMissing = mediaItems
  .map(([id, m]) => {
    const rel = String(m.src || '').replace(/^\/static\//, '');
    return existsSync(join(client, 'static', rel)) ? null : id;
  })
  .filter(Boolean);
check('演示媒体文件都已同步', mediaMissing.length === 0, mediaMissing.join(','));
check('演示媒体带 Gym visual 署名', String(media._attribution || '').includes('Gym visual'));

const actionIds = new Set(actions.map((a) => a.id));
const dangling = muscles.flatMap((m) => [...(m.exerciseIds || []), ...(m.stretchIds || [])]).filter((id) => !actionIds.has(id));
check('肌群引用的动作都存在', dangling.length === 0, dangling.join(','));

const muscleActionRefs = actions.flatMap((a) => a.primaryMuscles || []).filter((id) => !muscleIds.has(id));
check('动作引用的肌群都存在', muscleActionRefs.length === 0, muscleActionRefs.join(','));

// 4. 页面里点名的 actionId（抽查关键样例）
check('动作详情页跳转参数含 id= ', readFileSync(join(src, 'pages/action/detail.vue'), 'utf8').includes('options?.id'));

console.log(`\n结果：通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
