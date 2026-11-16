import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = fileURLToPath(new URL('../../../shared/data/', import.meta.url));

function load(file) {
  return JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'));
}

const musclesDoc = load('muscles.json');
const actionsDoc = load('actions.json');

export const muscles = musclesDoc.muscles;
export const actions = actionsDoc.actions;

export const muscleById = new Map(muscles.map((m) => [m.id, m]));
export const actionById = new Map(actions.map((a) => [a.id, a]));

export const strengthActions = actions.filter((a) => a.category === 'strength');
export const stretchActions = actions.filter((a) => a.category === 'stretch');

/** 列表卡片：不含起止点与要领全文，减小首屏体积 */
export function toMuscleCard(m) {
  return {
    id: m.id,
    nameCn: m.nameCn,
    nameEn: m.nameEn,
    region: m.region,
    views: m.views,
    hotspotId: m.hotspotId,
  };
}

export function toActionSummary(a) {
  return {
    id: a.id,
    nameCn: a.nameCn,
    nameEn: a.nameEn,
    equipment: a.equipment,
    category: a.category,
    difficulty: a.difficulty,
    primaryMuscles: a.primaryMuscles,
    thumbnail: a.thumbnail,
  };
}

/**
 * 动作筛选：所有条件为 AND；多值参数用逗号分隔。
 * difficulty 语义为「≤ 该值」。
 */
export function queryActions({ muscleId, equipment, category, difficulty, q } = {}) {
  const eqSet = equipment ? new Set(equipment) : null;
  const catSet = category ? new Set(category) : null;
  const maxDiff = difficulty ? Math.max(...difficulty) : null;
  const keyword = q ? String(q).trim().toLowerCase() : '';

  return actions.filter((a) => {
    if (muscleId && !a.primaryMuscles.includes(muscleId) && !a.secondaryMuscles.includes(muscleId)) {
      return false;
    }
    if (eqSet && !eqSet.has(a.equipment)) return false;
    if (catSet && !catSet.has(a.category)) return false;
    if (maxDiff != null && a.difficulty > maxDiff) return false;
    if (keyword) {
      const hay = `${a.nameCn} ${a.nameEn} ${a.id}`.toLowerCase();
      if (!hay.includes(keyword)) return false;
    }
    return true;
  });
}

export function assertDataIntegrity() {
  const problems = [];
  if (muscles.length === 0) problems.push('muscles.json 为空');
  if (actions.length === 0) problems.push('actions.json 为空');
  for (const m of muscles) {
    for (const id of [...m.exerciseIds, ...m.stretchIds]) {
      if (!actionById.has(id)) problems.push(`肌群 ${m.id} 引用不存在的动作 ${id}`);
    }
  }
  for (const a of actions) {
    for (const id of [...a.primaryMuscles, ...(a.secondaryMuscles || [])]) {
      if (!muscleById.has(id)) problems.push(`动作 ${a.id} 引用不存在的肌群 ${id}`);
    }
    for (const id of a.stretchIds || []) {
      if (!actionById.has(id)) problems.push(`动作 ${a.id} 引用不存在的拉伸 ${id}`);
    }
  }
  return problems;
}
