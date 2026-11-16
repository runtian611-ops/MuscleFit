import { ApiError } from './errors.js';
import { GOALS, EXPERIENCE, EQUIPMENT, INJURIES } from './domain.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** 用户档案校验与规范化，错误统一抛 INVALID_INPUT */
export function normalizeProfile(input) {
  if (!input || typeof input !== 'object') throw new ApiError('INVALID_INPUT', '请求体缺少 profile');

  const problems = [];
  const p = {
    heightCm: Number(input.heightCm),
    weightKg: Number(input.weightKg),
    age: input.age === undefined || input.age === null || input.age === '' ? null : Number(input.age),
    sex: typeof input.sex === 'string' ? input.sex : 'unspecified',
    experience: input.experience,
    goal: input.goal,
    daysPerWeek: Number(input.daysPerWeek),
    sessionMinutes: Number(input.sessionMinutes),
    equipment: Array.isArray(input.equipment) ? [...new Set(input.equipment)] : [],
    injuries: Array.isArray(input.injuries) ? [...new Set(input.injuries)] : [],
  };

  if (!isNum(p.heightCm) || p.heightCm < 100 || p.heightCm > 250) problems.push({ field: 'heightCm', message: '身高需在 100–250 cm' });
  if (!isNum(p.weightKg) || p.weightKg < 30 || p.weightKg > 250) problems.push({ field: 'weightKg', message: '体重需在 30–250 kg' });
  if (p.age !== null && (!isNum(p.age) || p.age < 12 || p.age > 90)) problems.push({ field: 'age', message: '年龄需在 12–90' });
  if (!EXPERIENCE.includes(p.experience)) problems.push({ field: 'experience', message: `训练基础需为 ${EXPERIENCE.join('/')}` });
  if (!GOALS.includes(p.goal)) problems.push({ field: 'goal', message: `训练目标需为 ${GOALS.join('/')}` });
  if (!Number.isInteger(p.daysPerWeek) || p.daysPerWeek < 1 || p.daysPerWeek > 6) {
    problems.push({ field: 'daysPerWeek', message: '每周训练天数需为 1–6' });
  }
  if (!isNum(p.sessionMinutes) || p.sessionMinutes < 20 || p.sessionMinutes > 120) {
    problems.push({ field: 'sessionMinutes', message: '单次训练时长需在 20–120 分钟' });
  }
  const badEquip = p.equipment.filter((e) => !EQUIPMENT.includes(e));
  if (badEquip.length) problems.push({ field: 'equipment', message: `未知器械：${badEquip.join(',')}` });
  if (p.equipment.length === 0) problems.push({ field: 'equipment', message: '至少选择一种可用器械（自重也算）' });
  const badInjury = p.injuries.filter((i) => !INJURIES.includes(i));
  if (badInjury.length) problems.push({ field: 'injuries', message: `未知伤病：${badInjury.join(',')}` });

  if (problems.length) throw new ApiError('INVALID_INPUT', '用户档案不合法', problems);

  return p;
}

/** 未提供档案时使用的安全默认值（新手、自重+哑铃、无伤病） */
export function defaultProfile() {
  return {
    heightCm: 172,
    weightKg: 68,
    age: null,
    sex: 'unspecified',
    experience: 'beginner',
    goal: 'hypertrophy',
    daysPerWeek: 3,
    sessionMinutes: 45,
    equipment: ['bodyweight', 'dumbbell'],
    injuries: [],
  };
}
