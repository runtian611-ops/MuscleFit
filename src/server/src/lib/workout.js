import { randomUUID } from 'node:crypto';
import { readAll, writeAll } from './storage.js';
import { actionById } from './store.js';
import { ApiError } from './errors.js';
import { evaluateProgression } from './progression.js';

const FILE = 'workouts';

function listWorkouts() {
  const list = readAll(FILE, []);
  return Array.isArray(list) ? list : [];
}

function validDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

function intIn(v, lo, hi) {
  return Number.isInteger(v) && v >= lo && v <= hi;
}

/** 校验并规范化一条训练记录；不合法抛 ApiError(INVALID_INPUT, details 字段级中文) */
export function normalizeLogEntry(input) {
  if (!input || typeof input !== 'object') throw new ApiError('INVALID_INPUT', '缺少训练记录');
  const errs = [];

  const actionId = input.actionId;
  if (!actionId || !actionById.has(actionId)) errs.push({ field: 'actionId', message: '动作不存在' });

  const sets = input.sets === undefined ? null : Number(input.sets);
  if (!intIn(sets, 1, 10)) errs.push({ field: 'sets', message: '组数需在 1–10' });

  const reps = input.reps === undefined ? null : Number(input.reps);
  if (!intIn(reps, 1, 100)) errs.push({ field: 'reps', message: '次数需在 1–100' });

  const rpe = input.rpe == null ? null : Number(input.rpe);
  if (rpe !== null && !intIn(rpe, 1, 10)) errs.push({ field: 'rpe', message: 'RPE 需在 1–10' });

  const pain = input.pain == null ? null : Number(input.pain);
  if (pain !== null && !intIn(pain, 0, 3)) errs.push({ field: 'pain', message: '疼痛等级需在 0–3' });

  const date = input.date || new Date().toISOString().slice(0, 10);
  if (!validDate(date)) errs.push({ field: 'date', message: '日期格式需为 YYYY-MM-DD' });

  if (errs.length) throw new ApiError('INVALID_INPUT', '训练记录不合法', errs);

  return {
    id: input.id || `log-${randomUUID().replace(/-/g, '').slice(0, 10)}`,
    date,
    actionId,
    planId: input.planId ?? null,
    sets,
    reps,
    rpe,
    pain,
    note: input.note ?? null,
    createdAt: new Date().toISOString(),
  };
}

/** 追加一条训练记录（按日期倒序存储） */
export function logWorkout(input) {
  const entry = normalizeLogEntry(input);
  const list = listWorkouts();
  list.push(entry);
  list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  writeAll(FILE, list);
  return entry;
}

/** 查询历史（可选 from/to 日期区间、limit） */
export function queryWorkouts({ from, to, limit } = {}) {
  let list = listWorkouts();
  if (from) list = list.filter((e) => e.date >= from);
  if (to) list = list.filter((e) => e.date <= to);
  if (limit && Number.isInteger(limit) && limit > 0) list = list.slice(0, limit);
  return list;
}

function isoDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDay(d);
}

/** 聚合统计：总天数/总记录/总组数/连续打卡/近 7·30 天/按动作 */
export function getWorkoutStats() {
  const list = listWorkouts();
  const dates = new Set(list.map((e) => e.date));
  const totalSets = list.reduce((s, e) => s + (e.sets || 0), 0);

  const byAction = {};
  for (const e of list) {
    byAction[e.actionId] = byAction[e.actionId] || { count: 0, sets: 0 };
    byAction[e.actionId].count += 1;
    byAction[e.actionId].sets += e.sets || 0;
  }

  const last7 = new Set(list.filter((e) => e.date >= daysAgo(6)).map((e) => e.date)).size;
  const last30 = new Set(list.filter((e) => e.date >= daysAgo(29)).map((e) => e.date)).size;

  // 连续打卡：从今天起（今天没练则从昨天起）向前数连续有记录的天数
  let streak = 0;
  let offset = dates.has(isoDay(new Date())) ? 0 : 1;
  while (dates.has(daysAgo(offset + streak))) streak += 1;

  const sortedDates = [...dates].sort();
  return {
    totalSessions: dates.size,
    totalEntries: list.length,
    totalSets,
    streakDays: streak,
    last7Days: last7,
    last30Days: last30,
    lastWorkoutDate: sortedDates.length ? sortedDates[sortedDates.length - 1] : null,
    byAction,
  };
}

/** 对某动作的累计记录跑进阶判定（衔接 v1.2 纯函数） */
export function getProgressionFor(actionId) {
  const action = actionById.get(actionId);
  if (!action) throw new ApiError('NOT_FOUND', `动作不存在：${actionId}`);
  const sessions = listWorkouts()
    .filter((e) => e.actionId === actionId)
    .map((e) => ({ date: e.date, sets: e.sets, reps: e.reps, rpe: e.rpe, pain: e.pain }));
  return {
    actionId,
    ...evaluateProgression({ action, sessions, now: new Date() }),
    sessions,
  };
}
