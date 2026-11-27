// 进阶判定纯函数（v1.2 子项3）
// 规则（对齐 docs/09_optimization_roadmap.md §2，NSCA 渐进超负荷）：
//   达标单次 = 组数≥defaultSets 且 次数≥defaultReps 且 (无 RPE 或 RPE≤7) 且 (无痛 或 痛≤1)
//   进阶 = 最近连续 2 周，每周至少 1 次达标训练（且动作有 nextId）
//   退化 = 最近 2 次训练任一次 pain≥3（提示退回 prevId）
// 训练记录字段（v1.3 再落库）：{ date, sets, reps, rpe, pain }

function isoWeek(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  const week = 1 + Math.round(((d - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function parseRepTarget(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const m = String(v).match(/\d+/);
    if (m) return Number(m[0]); // 范围「10-15」取下限 10 作为达标门槛
  }
  return 10;
}

function isMastered(session, action) {
  const setsOk = session.sets >= (action.defaultSets ?? 3);
  const repsOk = session.reps >= parseRepTarget(action.defaultReps);
  const rpeOk = session.rpe == null || session.rpe <= 7;
  const painOk = session.pain == null || session.pain <= 1;
  return setsOk && repsOk && rpeOk && painOk;
}

export function evaluateProgression({ action, sessions = [], now = new Date() }) {
  const reasons = [];
  const sorted = [...sessions].sort((a, b) => (a.date < b.date ? -1 : 1));
  const recent = sorted.slice(-2);

  if (sorted.length === 0) {
    return { actionId: action.id, advance: false, regress: false, reasons: ['还没有训练记录，先练起来'] };
  }

  // 退化优先：最近 2 次任一疼痛 ≥3
  const painful = recent.find((s) => (s.pain ?? 0) >= 3);
  if (painful) {
    reasons.push('最近训练出现明显疼痛（痛感 ≥3），先退回上一级或休息，必要时就医');
    return { actionId: action.id, advance: false, regress: true, reasons };
  }

  // 进阶：连续 2 周各有至少 1 次达标
  if (action.nextId) {
    const weekGroups = new Map();
    for (const s of sorted) {
      const w = isoWeek(s.date);
      if (!weekGroups.has(w)) weekGroups.set(w, []);
      weekGroups.get(w).push(s);
    }
    const weeks = [...weekGroups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-2);
    if (weeks.length === 2 && weeks.every(([, ss]) => ss.some((s) => isMastered(s, action)))) {
      reasons.push('最近连续 2 周每周至少 1 次达标训练（组次达标且不吃力），可以进阶到更难版本');
      return { actionId: action.id, advance: true, regress: false, reasons };
    }
  }

  const last = sorted[sorted.length - 1];
  if (isMastered(last, action)) {
    reasons.push('最近一次已达标，再保持一周达标即可进阶');
  } else {
    reasons.push('最近一次未达标：组次、RPE 或疼痛未满足，先巩固当前级别');
  }
  return { actionId: action.id, advance: false, regress: false, reasons };
}

export default evaluateProgression;
