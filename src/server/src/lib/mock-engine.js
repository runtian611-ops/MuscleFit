import { randomUUID } from 'node:crypto';
import { actionById, muscleById } from './store.js';
import { GOAL_PRESETS, DISCLAIMER, DEFAULT_SAFETY_NOTE } from './domain.js';

/** 分化模板：focus 顺序即动作挑选顺序（复合动作在前） */
export const SPLITS = {
  full: { title: '全身', focus: ['quadriceps', 'pectoralis-major', 'latissimus-dorsi', 'gluteus-maximus', 'rectus-abdominis'] },
  upper: { title: '上肢', focus: ['pectoralis-major', 'latissimus-dorsi', 'deltoid', 'rhomboids', 'biceps-brachii', 'triceps-brachii'] },
  lower: { title: '下肢', focus: ['quadriceps', 'hamstrings', 'gluteus-maximus', 'gastrocnemius-soleus', 'rectus-abdominis'] },
  push: { title: '推', focus: ['pectoralis-major', 'deltoid', 'triceps-brachii'] },
  pull: { title: '拉', focus: ['latissimus-dorsi', 'trapezius', 'rhomboids', 'biceps-brachii'] },
  legs: { title: '腿', focus: ['quadriceps', 'hamstrings', 'gluteus-maximus', 'gastrocnemius-soleus'] },
};

/** 每周训练日安排：天数 → [模板, 星期几] */
export const SCHEDULE = {
  1: [['full', 3]],
  2: [['upper', 2], ['lower', 5]],
  3: [['push', 1], ['pull', 3], ['legs', 5]],
  4: [['upper', 1], ['lower', 2], ['upper', 4], ['lower', 5]],
  5: [['push', 1], ['pull', 2], ['legs', 3], ['upper', 5], ['lower', 6]],
  6: [['push', 1], ['pull', 2], ['legs', 3], ['push', 4], ['pull', 5], ['legs', 6]],
};

const INJURY_NOTES = {
  shoulder: '肩部有伤：推举与引体类动作已避开，任何动作出现肩前侧刺痛立即停止。',
  knee: '膝部有伤：深蹲深度与负荷下调，膝盖始终与脚尖同向，必要时改做坐姿腿屈伸。',
  lower_back: '腰部有伤：硬拉、俯身划船类已避开，全程保持脊柱中立，训练中避免憋气。',
  ankle: '踝部有伤：提踵与分腿蹲已避开，训练前充分活动踝关节。',
  wrist: '腕部有伤：俯卧撑与弯举类已避开，腕部保持中立位。',
  elbow: '肘部有伤：弯举与三头下压负荷需降低，出现酸痛立即停止。',
  neck: '颈部有伤：过头推举与卷腹类已避开，避免颈部代偿用力。',
};

function dayTargets(preset, focusCount, user) {
  const perBlockMin = (preset.sets * (45 + preset.restSec)) / 60;
  const affordable = Math.floor((user.sessionMinutes - 6) / perBlockMin);
  const base = Math.min(5, Math.max(3, focusCount + 1));
  return Math.max(3, Math.min(base, Math.max(affordable, 3)));
}

function isUsable(action, user, preset) {
  if (!action || action.category !== 'strength') return false;
  if (!user.equipment.includes(action.equipment)) return false;
  const cap = user.experience === 'beginner' ? Math.min(preset.difficultyCap, 2) : preset.difficultyCap;
  if (action.difficulty > cap) return false;
  if ((action.injuryFlags || []).some((f) => user.injuries.includes(f))) return false;
  return true;
}

function pickStrengthActions(musclesFocus, user, preset, limit) {
  const chosen = [];
  const seen = new Set();
  // 每天动作上限高于目标肌群数时，允许每块肌群取 2 个动作（复合 + 孤立）
  const perMuscle = limit > musclesFocus.length ? 2 : 1;

  for (const muscleId of musclesFocus) {
    const muscle = muscleById.get(muscleId);
    if (!muscle) continue;
    let took = 0;
    for (const id of muscle.exerciseIds) {
      if (chosen.length >= limit) break;
      if (took >= perMuscle) break;
      if (seen.has(id)) continue;
      const action = actionById.get(id);
      if (!action || !action.primaryMuscles.includes(muscleId)) continue;
      if (!isUsable(action, user, preset)) continue;
      seen.add(id);
      chosen.push(action);
      took += 1;
    }
  }

  // 器械/伤病导致动作不足 3 个时，只在当日涉及的部位内兜底补足
  if (chosen.length < 3) {
    const regions = new Set(
      musclesFocus.map((id) => muscleById.get(id)?.region).filter(Boolean),
    );
    const pool = [...actionById.values()]
      .filter((a) => isUsable(a, user, preset) && !seen.has(a.id))
      .filter((a) => a.primaryMuscles.some((m) => {
        const region = muscleById.get(m)?.region;
        return regions.has(region) || region === 'core';
      }))
      .sort((a, b) => {
        const fa = musclesFocus.includes(a.primaryMuscles[0]) ? 0 : 1;
        const fb = musclesFocus.includes(b.primaryMuscles[0]) ? 0 : 1;
        return fa - fb || b.difficulty - a.difficulty;
      });
    for (const a of pool) {
      if (chosen.length >= Math.max(3, limit)) break;
      chosen.push(a);
    }
  }
  return chosen;
}

function pickStretches(musclesFocus, user) {
  const ids = [];
  for (const muscleId of musclesFocus) {
    const muscle = muscleById.get(muscleId);
    if (!muscle) continue;
    for (const id of muscle.stretchIds) {
      if (ids.length >= 2) break;
      if (!ids.includes(id)) ids.push(id);
    }
  }
  // 兜底：任何可用拉伸
  if (ids.length === 0) {
    for (const a of actionById.values()) {
      if (a.category === 'stretch' && user.equipment.includes(a.equipment)) ids.push(a.id);
      if (ids.length >= 1) break;
    }
  }
  return ids.map((id) => actionById.get(id)).filter(Boolean);
}

function estimateMinutes(blocks, stretches) {
  return estimateDayMinutes(blocks, stretches);
}

/** 单日训练时长估算：力量组 45s 动作 + 组间休息，拉伸组 30s + 换边 10s */
export function estimateDayMinutes(blocks, stretches) {
  const strengthSec = blocks.reduce((sum, b) => sum + b.sets * (45 + b.restSec), 0);
  const stretchSec = stretches.reduce((sum, s) => sum + s.sets * (s.durationSec + 10), 0);
  return Math.round((strengthSec + stretchSec) / 60);
}

function buildDay(template, dayOfWeek, user, preset, suffix = '') {
  const focus = SPLITS[template].focus;
  const limit = dayTargets(preset, focus.length, user);
  const picked = pickStrengthActions(focus, user, preset, limit);
  const stretches = pickStretches(focus, user);

  const blocks = picked.map((action) => ({
    actionId: action.id,
    nameCn: action.nameCn,
    sets: preset.sets,
    reps: preset.reps,
    restSec: preset.restSec,
    loadHint: preset.loadHint,
  }));
  const stretchBlocks = stretches.map((action) => ({
    actionId: action.id,
    nameCn: action.nameCn,
    sets: 2,
    durationSec: 30,
  }));

  return {
    dayOfWeek,
    title: `${SPLITS[template].title}${suffix}`,
    focusMuscles: focus,
    blocks,
    stretches: stretchBlocks,
    estimatedMinutes: estimateMinutes(blocks, stretchBlocks),
  };
}

function titleSuffixes(schedule) {
  const counts = {};
  return schedule.map(([tpl]) => {
    counts[tpl] = (counts[tpl] || 0) + 1;
    return counts[tpl] > 1 ? ` ${counts[tpl]}` : '';
  });
}

/** 规则引擎生成计划（Mock 模式与模板兜底共用） */
export function generateTemplatePlan(user) {
  const preset = GOAL_PRESETS[user.goal] || GOAL_PRESETS.hypertrophy;
  const schedule = SCHEDULE[user.daysPerWeek] || SCHEDULE[3];
  const suffixes = titleSuffixes(schedule);

  const days = schedule.map(([tpl, dow], i) => buildDay(tpl, dow, user, preset, suffixes[i]));

  const injuryNotes = user.injuries.map((k) => INJURY_NOTES[k]).filter(Boolean);

  return {
    planId: `plan_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}_${randomUUID().slice(0, 4)}`,
    createdAt: new Date().toISOString(),
    goal: user.goal,
    weeks: 4,
    daysPerWeek: user.daysPerWeek,
    source: 'template',
    days,
    safetyNotes: [...injuryNotes, DEFAULT_SAFETY_NOTE],
    disclaimer: DISCLAIMER,
  };
}

/** 局部调整：重排某一天，其余保持不动 */
export function rebuildDay(plan, dayOfWeek, user) {
  const preset = GOAL_PRESETS[user.goal] || GOAL_PRESETS.hypertrophy;
  const schedule = SCHEDULE[user.daysPerWeek] || SCHEDULE[3];
  const index = plan.days.findIndex((d) => d.dayOfWeek === dayOfWeek);
  if (index < 0) return plan;

  // 用同位置模板重新生成；若模板数量不足则沿用原标题
  const entry = schedule[index] || schedule[0];
  const rebuilt = buildDay(entry[0], dayOfWeek, user, preset, '');
  rebuilt.title = plan.days[index].title;
  const days = [...plan.days];
  days[index] = rebuilt;
  return { ...plan, days };
}
