/**
 * 冒烟测试：不需要外部工具，直接起一个临时端口跑完整链路。
 * 用法：npm run smoke
 */
import { createApp } from '../src/app.js';
import { writeAll } from '../src/lib/storage.js';

process.env.AI_MOCK = '1';
writeAll('workouts', []);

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
  check('数据规模 15 肌群 / ≥60 动作', body.data.counts.muscles === 15 && body.data.counts.actions >= 60);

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

console.log('\n[5] 训练记录与统计');
{
  const log = await json('/workout/log', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ actionId: 'bw-push-up', sets: 3, reps: 12, rpe: 6, pain: 0 }),
  });
  check('POST /workout/log 200', log.status === 200 && log.body.data.actionId === 'bw-push-up');
  check('记录被规范化（含 date/id）', Boolean(log.body.data.date) && Boolean(log.body.data.id));

  const badSets = await json('/workout/log', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ actionId: 'bw-push-up', sets: 0, reps: 12 }),
  });
  check('非法组数 400', badSets.status === 400 && badSets.body.error.code === 'INVALID_INPUT');

  const badAction = await json('/workout/log', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ actionId: 'not-exist', sets: 3, reps: 12 }),
  });
  check('未知动作 400', badAction.status === 400 && badAction.body.error.details.some((d) => d.field === 'actionId'));

  const history = await json('/workout/log');
  check('GET /workout/log 返回 1 条', history.status === 200 && history.body.data.length === 1);

  const stats = await json('/workout/stats');
  check('GET /workout/stats 聚合正确', stats.status === 200 && stats.body.data.totalEntries === 1 && stats.body.data.totalSets === 3);

  // 两个不同周各一次达标 → 应判进阶
  const d2 = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
  const d9 = new Date(Date.now() - 9 * 864e5).toISOString().slice(0, 10);
  for (const date of [d9, d2]) {
    await json('/workout/log', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ actionId: 'bw-push-up', date, sets: 5, reps: 20, rpe: 6, pain: 0 }),
    });
  }
  const prog = await json('/workout/progression/bw-push-up');
  check('连续 2 周达标 → 建议进阶', prog.status === 200 && prog.body.data.advance === true);
  check('进阶判定含中文理由', prog.body.data.reasons.length >= 1);
  const badProg = await json('/workout/progression/not-exist');
  check('未知动作判定 404', badProg.status === 404);
}

console.log('\n[6] 1/3/6 月长周期');
{
  const c1 = await json('/plan/cycle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ planId, months: 1 }),
  });
  check('POST /plan/cycle 1月 200', c1.status === 200 && c1.body.data.months === 1);
  check('周期含具体日期', c1.body.data.schedule.length > 0 && c1.body.data.schedule.every((s) => /^\d{4}-\d{2}-\d{2}$/.test(s.date)));
  check('日期与星期吻合', c1.body.data.schedule.every((s) => new Date(s.date + 'T00:00:00').getDay() === (s.dayOfWeek === 7 ? 0 : s.dayOfWeek)));

  const c6 = await json('/plan/cycle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ planId, months: 6 }),
  });
  check('6月比 1月 会话更多', c6.status === 200 && c6.body.data.totalSessions > c1.body.data.totalSessions);

  const bad = await json('/plan/cycle', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ planId, months: 5 }),
  });
  check('非法月份 400', bad.status === 400 && bad.body.error.code === 'INVALID_INPUT');
}

console.log('\n[7] 登录与账号绑定');
{
  const st = await json('/auth/status');
  check('GET /auth/status 200 + userId', st.status === 200 && /^usr_/.test(st.body.data.userId) && st.body.data.mode === 'local');

  const bind = await json('/auth/bind-wechat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'test-code' }),
  });
  check('未配置微信 503 NOT_CONFIGURED', bind.status === 503 && bind.body.error.code === 'NOT_CONFIGURED');

  const noCode = await json('/auth/bind-wechat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  check('未配置时仍优先 NOT_CONFIGURED', noCode.status === 503);
}

console.log('\n[8] 支付与进阶包');
{
  const st = await json('/payment/status');
  check('GET /payment/status 200 + 免费档', st.status === 200 && st.body.data.tier === 'free' && st.body.data.unlocked === false);
  check('状态含价格与一次性买断', st.body.data.oneTime === true && st.body.data.price === 68 && st.body.data.earlyBirdPrice === 39);
  check('未配置时渠道标志为 false', st.body.data.wechatPayConfigured === false && st.body.data.applePayConfigured === false);

  const ord = await json('/payment/order', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'wechat' }),
  });
  check('未配置微信支付 503 NOT_CONFIGURED', ord.status === 503 && ord.body.error.code === 'NOT_CONFIGURED');

  const noProvider = await json('/payment/order', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  check('缺少 provider 400', noProvider.status === 400 && noProvider.body.error.code === 'INVALID_INPUT');

  const vf = await json('/payment/verify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'apple', orderId: 'ord_x', price: 39 }),
  });
  check('未配置支付 503 不开通', vf.status === 503 && vf.body.error.code === 'NOT_CONFIGURED');
}

server.close();
console.log(`\n结果：通过 ${passed}，失败 ${failed}`);
process.exit(failed === 0 ? 0 : 1);
