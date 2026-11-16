import { ApiError } from '../lib/errors.js';

/**
 * 计划校验器（docs/03_api.md §5、§6）
 * 返回 { valid, errors:[{rule, message, details}] }，不抛异常；
 * 结构性问题抛 ApiError(INVALID_INPUT)，业务规则问题交给路由映射为 422。
 */
export function validatePlan(plan, user, actionById) {
  const errors = [];
  const push = (rule, message, details) => errors.push({ rule, message, details });

  if (!plan || typeof plan !== 'object') throw new ApiError('INVALID_INPUT', '计划不是合法对象');
  if (!Array.isArray(plan.days) || plan.days.length === 0) {
    throw new ApiError('INVALID_INPUT', '计划缺少 days 数组');
  }

  const days = plan.days;
  const dayList = [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  const equipSet = new Set(user.equipment || []);
  const injurySet = new Set(user.injuries || []);

  for (const day of dayList) {
    const blocks = Array.isArray(day.blocks) ? day.blocks : [];
    const stretches = Array.isArray(day.stretches) ? day.stretches : [];
    let totalSets = 0;

    for (const block of blocks) {
      const action = actionById.get(block.actionId);
      // V1
      if (!action) {
        push('V1', `动作不存在：${block.actionId}`, { dayOfWeek: day.dayOfWeek, actionId: block.actionId });
        continue;
      }
      // V2
      if (!equipSet.has(action.equipment)) {
        push('V2', `缺少器械：${action.equipment}`, { actionId: action.id, equipment: action.equipment });
      }
      // V3
      const conflict = (action.injuryFlags || []).filter((f) => injurySet.has(f));
      if (conflict.length) {
        push('V3', `动作与伤病冲突：${action.id}`, { actionId: action.id, injuries: conflict });
      }
      // V9
      if (user.experience === 'beginner' && action.difficulty === 3) {
        push('V9', `动作难度超纲：${action.id}`, { actionId: action.id, difficulty: action.difficulty });
      }
      totalSets += Number(block.sets) || 0;
    }

    for (const stretch of stretches) {
      const action = actionById.get(stretch.actionId);
      if (!action) push('V1', `动作不存在：${stretch.actionId}`, { actionId: stretch.actionId });
      else if (action.category !== 'stretch') {
        push('V6', `收尾动作不是拉伸：${action.id}`, { actionId: action.id });
      }
    }

    // V6
    if (stretches.length < 1 || stretches.length > 6) {
      push('V6', '缺少收尾拉伸', { dayOfWeek: day.dayOfWeek, count: stretches.length });
    }
    // V7
    if (blocks.length < 3 || blocks.length > 8) {
      push('V7', '单日训练量超标', { dayOfWeek: day.dayOfWeek, blocks: blocks.length });
    }
    const sessionCap = (user.sessionMinutes || 60) + 10;
    if (Number(day.estimatedMinutes) > sessionCap) {
      push('V7', '单日训练量超标', { dayOfWeek: day.dayOfWeek, estimatedMinutes: day.estimatedMinutes, cap: sessionCap });
    }
    // V8
    if (totalSets > 30) push('V8', '组数过多', { dayOfWeek: day.dayOfWeek, totalSets });

    // V5：同一肌群不得连续两天作为主要目标
    const next = dayList.find((d) => d.dayOfWeek === day.dayOfWeek + 1);
    if (next) {
      const shared = (day.focusMuscles || []).filter((m) => (next.focusMuscles || []).includes(m));
      if (shared.length) {
        push('V5', `肌群恢复不足：${shared[0]}`, { muscleId: shared[0], days: [day.dayOfWeek, next.dayOfWeek] });
      }
    }
  }

  // V4
  if (user.daysPerWeek && days.length !== user.daysPerWeek) {
    push('V4', '训练日数量不符', { expected: user.daysPerWeek, actual: days.length });
  }
  // V10
  if (!plan.disclaimer || !String(plan.disclaimer).trim()) push('V10', '缺少安全声明');
  if (!Array.isArray(plan.safetyNotes) || plan.safetyNotes.length < 1) push('V10', '缺少安全声明');

  return { valid: errors.length === 0, errors };
}
