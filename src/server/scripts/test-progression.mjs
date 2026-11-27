// 进阶判定单元测试（无框架，node 直接跑）
import assert from 'node:assert';
import { evaluateProgression } from '../src/lib/progression.js';

const pushUp = { id: 'bw-push-up', defaultSets: 3, defaultReps: 15, nextId: 'db-bench-press' };
const terminal = { id: 'bb-bench-press', defaultSets: 3, defaultReps: 8, nextId: null };

// 1. 无记录
assert.deepStrictEqual(evaluateProgression({ action: pushUp, sessions: [] }).advance, false);

// 2. 连续 2 周达标 → 进阶
const twoWeeks = [
  { date: '2026-11-03', sets: 3, reps: 15, rpe: 6, pain: 0 },
  { date: '2026-11-10', sets: 3, reps: 16, rpe: 7, pain: 0 },
];
assert.strictEqual(evaluateProgression({ action: pushUp, sessions: twoWeeks }).advance, true);

// 3. 只 1 周达标 → 不进阶
const oneWeek = [{ date: '2026-11-10', sets: 3, reps: 15, rpe: 6, pain: 0 }];
assert.strictEqual(evaluateProgression({ action: pushUp, sessions: oneWeek }).advance, false);

// 4. 最近一次疼痛 → 退化
const pain = [
  { date: '2026-11-03', sets: 3, reps: 15, rpe: 6, pain: 0 },
  { date: '2026-11-10', sets: 3, reps: 15, rpe: 6, pain: 4 },
];
assert.strictEqual(evaluateProgression({ action: pushUp, sessions: pain }).regress, true);

// 5. 终级动作（无 nextId）不判进阶
assert.strictEqual(evaluateProgression({ action: terminal, sessions: twoWeeks }).advance, false);

// 6. RPE>7 不算达标
const highRpe = [
  { date: '2026-11-03', sets: 3, reps: 15, rpe: 9, pain: 0 },
  { date: '2026-11-10', sets: 3, reps: 15, rpe: 8, pain: 0 },
];
assert.strictEqual(evaluateProgression({ action: pushUp, sessions: highRpe }).advance, false);

console.log('progression: 6/6 pass');
