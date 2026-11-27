import { ApiError } from './errors.js';

function isoDay(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function validDate(s) {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}

/**
 * 把一周计划模板锚定到具体日期，生成 1/3/6 月长周期。
 * 纯函数：不写盘，可随时重算；周起始 = 周一，dayOfWeek 1–7（1=周一）。
 * 返回 { cycleId, months, startDate, endDate, weeks, totalSessions, schedule[] }。
 */
export function buildCycle(plan, { months, startDate } = {}) {
  const m = Number(months);
  if (![1, 3, 6].includes(m)) {
    throw new ApiError('INVALID_INPUT', 'months 需为 1、3 或 6');
  }

  const base = startDate && validDate(startDate) ? new Date(`${startDate}T00:00:00`) : new Date();
  base.setHours(0, 0, 0, 0);

  // 本周周一作为周期起点
  const dow = base.getDay(); // 0=周日
  const monday = new Date(base);
  monday.setDate(monday.getDate() - ((dow + 6) % 7));

  const end = new Date(monday);
  end.setMonth(end.getMonth() + m);
  end.setDate(end.getDate() - 1);

  const days = plan?.days || [];
  const schedule = [];
  const cursor = new Date(monday);
  while (cursor <= end) {
    const dowNum = cursor.getDay() === 0 ? 7 : cursor.getDay();
    const tpl = days.find((x) => x.dayOfWeek === dowNum);
    if (tpl) {
      schedule.push({
        date: isoDay(cursor),
        dayOfWeek: dowNum,
        title: tpl.title,
        focusMuscles: tpl.focusMuscles || [],
        blocks: tpl.blocks || [],
        stretches: tpl.stretches || [],
        estimatedMinutes: tpl.estimatedMinutes ?? null,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const weeks = Math.ceil((end - monday) / (7 * 86400000)) + 1;
  return {
    cycleId: `cycle_${m}m_${isoDay(monday)}`,
    months: m,
    startDate: isoDay(monday),
    endDate: isoDay(end),
    weeks,
    totalSessions: schedule.length,
    schedule,
  };
}
