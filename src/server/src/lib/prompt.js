import { actionById } from './store.js';
import { GOAL_PRESETS } from './domain.js';

const GOAL_CN = {
  hypertrophy: '增肌', strength: '力量', fat_loss: '减脂',
  rehab: '康复', posture: '体态矫正',
};
const EXP_CN = { beginner: '新手', intermediate: '进阶', advanced: '高阶' };

/** 只喂白名单动作（id|名称|器械|难度|主要肌群），控制 token 并防止模型编造动作 */
export function buildWhitelist(user) {
  const preset = GOAL_PRESETS[user.goal] || GOAL_PRESETS.hypertrophy;
  const cap = user.experience === 'beginner' ? Math.min(preset.difficultyCap, 2) : preset.difficultyCap;
  return [...actionById.values()]
    .filter((a) => a.category === 'strength')
    .filter((a) => user.equipment.includes(a.equipment))
    .filter((a) => a.difficulty <= cap)
    .filter((a) => !(a.injuryFlags || []).some((f) => user.injuries.includes(f)))
    .map((a) => `${a.id}|${a.nameCn}|${a.equipment}|${a.difficulty}|${a.primaryMuscles.join(',')}`)
    .join('\n');
}

/** 拉伸白名单：允许自重拉伸（不额外占器械） */
export function buildStretchWhitelist(user) {
  const all = [...actionById.values()].filter((a) => a.category === 'stretch');
  const usable = all.filter((a) => user.equipment.includes(a.equipment) || a.equipment === 'bodyweight');
  return (usable.length ? usable : all)
    .map((a) => `${a.id}|${a.nameCn}|${a.primaryMuscles.join(',')}`)
    .join('\n');
}

export function buildMessages(user) {
  const preset = GOAL_PRESETS[user.goal] || GOAL_PRESETS.hypertrophy;
  const system = [
    '你是 NSCA-CSCS 与 ACE 认证的体能教练，只输出严格 JSON，不要 markdown、不要解释。',
    '你的计划必须满足：',
    `1. days 数组长度必须等于 ${user.daysPerWeek}；dayOfWeek 用 1–7，且同一天不得重复。`,
    '2. 每天 blocks 3–8 个，stretches 1–6 个；同一天每块肌群不得连续两天作为 focusMuscles。',
    '3. 只能使用白名单里的 actionId，禁止编造；每天的 stretches 必须从「拉伸白名单」中选，且至少 1 个、最多 3 个。',
    `4. 训练参数：每个动作 ${preset.sets} 组、${preset.reps} 次、组间休息 ${preset.restSec} 秒、负荷提示「${preset.loadHint}」。`,
    '5. 新手不得安排难度 3 的动作；有伤病的用户必须避开对应部位的高风险动作。',
    '6. 必须包含 disclaimer（免责声明）与 safetyNotes（至少 1 条安全提示，中文）。',
    '7. 计划周期 4 周，同一天的总训练时长不超过用户单次时长 +10 分钟。',
    'JSON 结构：{"weeks":4,"days":[{"dayOfWeek":1,"title":"推","focusMuscles":["pectoralis-major"],"blocks":[{"actionId":"db-bench-press","sets":4,"reps":"8-12","restSec":90,"loadHint":"RIR 2"}],"stretches":[{"actionId":"st-doorway-chest","sets":2,"durationSec":30}],"estimatedMinutes":40}],"safetyNotes":["..."],"disclaimer":"..."}',
  ].join('\n');

  const profile = [
    `身高 ${user.heightCm}cm，体重 ${user.weightKg}kg`,
    `训练基础：${EXP_CN[user.experience] || user.experience}`,
    `目标：${GOAL_CN[user.goal] || user.goal}`,
    `每周 ${user.daysPerWeek} 天，单次 ${user.sessionMinutes} 分钟`,
    `可用器械：${user.equipment.join('/')}`,
    `伤病：${user.injuries.length ? user.injuries.join('/') : '无'}`,
  ].join('；');

  const content = [
    `用户档案：${profile}`,
    '',
    '可用训练动作白名单（actionId|名称|器械|难度|主要肌群）：',
    buildWhitelist(user),
    '',
    '可用拉伸动作白名单（actionId|名称|目标肌群）：',
    buildStretchWhitelist(user),
    '',
    '请生成 4 周训练计划（只需给出每周循环的 days 结构）。',
  ].join('\n');

  return [
    { role: 'system', content: system },
    { role: 'user', content },
  ];
}
