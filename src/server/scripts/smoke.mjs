/**
 * 冒烟测试：不需要外部工具，直接起一个临时端口跑完整链路。
 * 用法：npm run smoke
 */
import { createApp } from '../src/app.js';

process.env.AI_MOCK = '1';

const app = createApp();
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;

let passed = 0;
let failed = 0;

function check(name, cond, extra = '') {
  if (cond) {
    passed += 1;
    console.log(`  ✅ ${name}`);
  } else {
    failed += 1;
    console.log(`  ❌ ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

async function json(path, options) {
  const res = await fetch(base + path, options);
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

const profile = {
  heightCm: 175,
  weightKg: 72,
  experience: 'beginner',
  goal: 'hypertrophy',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ['bodyweight', 'dumbbell'],
  injuries: [],
};

console.log('\n[1] 基础查询');
{
  const { status, body } = await json('/health');
  check('GET /health 200', status === 200 && body.ok);
  check('数据规模 15 肌群 / 53 动作', body.data.counts.muscles === 15 && body.data.counts.actions === 53);

  const list = await json('/muscles');
  check('GET /muscles 返回 15 条卡片', list.body.data.length === 15);

  const detail = await json('/muscles/deltoid');
  check('GET /muscles/deltoid 内联动作', detail.body.data.exercises.length > 0 && detail.body.data.stretches.length > 0);

  const filtered = await json('/actions?muscleId=pectoralis-major&equipment=dumbbell');
  check('GET /actions 组合筛选', filtered.body.data.length >= 1 && filtered.body.data.every((a) => a.equipment === 'dumbbell'));

  const action = await json('/actions/db-bench-press');
  check('GET /actions/:id 含 ttsText', action.body.data.ttsText.length > 20);
  check('ttsText ≤ 90 字', action.body.data.ttsText.length <= 90);

  const tts = await json('/tts?actionId=db-bench-press&voice=female');
  check('GET /tts 返回播报文本', tts.status === 200 && tts.body.data.text.length > 20);
  check('GET /tts 引擎为 edge 或 client', ['edge', 'client'].includes(tts.body.data.engine));
  if (tts.body.data.engine === 'edge') {
    const audio = await fetch(base + tts.body.data.audioUrl);
    const bytes = Number(audio.headers.get('content-length') || 0);
    check('预生成音频可下载', audio.status === 200 && bytes > 10000);
  } else {
    check('无预生成音频时 audioUrl 为空', tts.body.data.audioUrl === null);
  }

  const badTts = await json('/tts?actionId=');
  check('缺少 actionId 400', badTts.status === 400);
}

console.log('\n[2] 错误处理');
{
  const missing = await json('/actions/not-exist');
  check('未知动作 404', missing.status === 404 && missing.body.error.code === 'NOT_FOUND');

  const bad = await json('/user/profile', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ profile: { ...profile, daysPerWeek: 9 } }),
  });
  check('非法档案 400', bad.status === 400 && bad.body.error.code === 'INVALID_INPUT');

  const invalidJson = await fetch(base + '/plan/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{bad json',
  });
  check('非法 JSON 400', invalidJson.status === 400);
}

console.log('\n[3] 用户档案与计划');
let planId;
{
  const saved = await json('/user/profile', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ profile }),
  });
  check('PUT /user/profile 保存成功', saved.status === 200 && saved.body.data.goal === 'hypertrophy');

  const generated = await json('/plan/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const plan = generated.body?.data;
  check('POST /plan/generate 200', generated.status === 200 && Boolean(plan));
  check('计划天数 = 3', plan?.days?.length === 3);
  check('每天 3–8 个动作', plan?.days?.every((d) => d.blocks.length >= 3 && d.blocks.length <= 8));
  check('每天至少 1 个拉伸', plan?.days?.every((d) => d.stretches.length >= 1));
  check('含免责声明与安全提示', Boolean(plan?.disclaimer) && plan?.safetyNotes?.length >= 1);
  planId = plan?.planId;

  const adjusted = await json('/plan/adjust', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ planId, dayOfWeek: 1 }),
  });
  check('POST /plan/adjust 200', adjusted.status === 200 && adjusted.body.data.planId === planId);

  const fetched = await json(`/plan/${planId}`);
  check('GET /plan/:id 可回读', fetched.status === 200 && fetched.body.data.planId === planId);
}

console.log('\n[4] 安全检查');
{
  const shoulder = await json('/plan/generate', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ profile: { ...profile, experience: 'intermediate', equipment: ['bodyweight', 'dumbbell', 'barbell'], injuries: ['shoulder'] } }),
  });
  const ids = (shoulder.body.data?.days || []).flatMap((d) => [...d.blocks, ...d.stretches].map((b) => b.actionId));
  const banned = ['bb-bench-press', 'db-shoulder-press', 'bw-pull-up', 'bw-hanging-leg-raise'];
  check('肩伤用户不出现禁忌动作', shoulder.status === 200 && !ids.some((id) => banned.includes(id)));
  check('肩伤计划含针对性安全提示', shoulder.body.data?.safetyNotes?.some((n) => n.includes('肩')));
}

server.close();
console.log(`\n结果：通过 ${passed}，失败 ${failed}`);
process.exit(failed === 0 ? 0 : 1);
