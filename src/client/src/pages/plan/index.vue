<template>
  <view class="page">
    <!-- 未生成 -->
    <view v-if="!plan && !loading" class="empty card">
      <text class="empty-title">还没有训练计划</text>
      <text class="empty-sub">填 5 项信息，30 秒生成一份包含训练与拉伸的周计划。</text>
      <view class="btn" @click="goProfile">填写身体情况</view>
    </view>

    <view v-if="loading" class="loading">
      <text>正在生成计划…</text>
      <text class="loading-sub">首次可能调用 AI，约 5–20 秒</text>
    </view>

    <block v-if="plan">
      <view class="head anim-fade-up">
        <view class="head-row">
          <text class="title">训练计划</text>
          <text class="badge">{{ plan.source === 'ai' ? 'AI 定制' : '基础模板' }}</text>
        </view>
        <text class="sub">
          每周 {{ plan.daysPerWeek || plan.days.length }} 练 · {{ plan.days.length }} 个训练日 · 共 {{ plan.weeks || 4 }} 周
        </text>
      </view>

      <view v-if="stats" class="stats card anim-fade-up">
        <view class="stat">
          <text class="stat-num">{{ stats.streakDays }}</text>
          <text class="stat-label">连续打卡</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat">
          <text class="stat-num">{{ stats.totalSets }}</text>
          <text class="stat-label">累计组数</text>
        </view>
        <view class="stat-divider"></view>
        <view class="stat">
          <text class="stat-num">{{ stats.totalSessions }}</text>
          <text class="stat-label">训练天数</text>
        </view>
      </view>

      <view class="view-toggle anim-fade-up">
        <view class="vt-item" :class="{ on: viewMode === 'week' }" @click="switchView('week')">周视图</view>
        <view class="vt-item" :class="{ on: viewMode === 'month' }" @click="switchView('month')">月视图</view>
      </view>

      <block v-if="viewMode === 'week'">
      <view class="week anim-fade-up">
        <view
          v-for="d in 7"
          :key="d"
          class="week-day"
          :class="{ on: hasDay(d), active: selectedDay === d, today: d === todayDow }"
          @click="pickDay(d)"
        >
          <text class="week-d">{{ WEEK[d - 1] }}</text>
          <text class="week-tag">{{ hasDay(d) ? '练' : '休' }}</text>
        </view>
      </view>

      <view v-if="selectedDay" class="filter-bar">
        <text class="filter-text">周{{ WEEK[selectedDay - 1] }} · 只看这一天</text>
        <text class="filter-clear" @click="selectedDay = 0">看全部</text>
      </view>

      <view v-if="selectedDay && !visibleDays.length" class="card rest-empty anim-fade-up">
        <text class="rest-title">周{{ WEEK[selectedDay - 1] }}休息</text>
        <text class="rest-sub">训练日之间错开休息，肌肉才有时间恢复（同一肌群至少隔 48 小时）。</text>
      </view>

      <view v-for="day in visibleDays" :key="day.dayOfWeek" class="card day anim-fade-up">
        <view class="day-head">
          <view>
            <text class="day-title">{{ day.title }}</text>
            <text class="day-meta">约 {{ day.estimatedMinutes }} 分钟 · {{ focusNames(day) }}</text>
          </view>
          <view class="swap" @click="swap(day)">换一天</view>
        </view>

        <view class="section-label">主训练</view>
        <view v-for="(b, i) in day.blocks" :key="`b-${i}`" class="line" @click="startRest(b.restSec)">
          <view class="line-main">
            <text class="line-name">{{ actionName(b.actionId) }}</text>
            <text class="line-tip">{{ actionMeta(b.actionId) }} · 点这行开始休息</text>
          </view>
          <view class="line-right">
            <text class="line-dose">{{ b.sets }} 组 × {{ b.reps }} · 歇 {{ b.restSec }}s</text>
            <view class="done" :class="{ on: isDone(day.dayOfWeek, b.actionId, i) }" @click.stop="openLog(day, b, i)">
              {{ isDone(day.dayOfWeek, b.actionId, i) ? '✓' : '打卡' }}
            </view>
          </view>
        </view>

        <view class="section-label">收尾拉伸</view>
        <view v-for="(s, i) in day.stretches" :key="`s-${i}`" class="line">
          <view class="line-main">
            <text class="line-name">{{ actionName(s.actionId) }}</text>
            <text class="line-tip">拉伸</text>
          </view>
          <text class="line-dose">{{ s.sets }} 组 × {{ s.durationSec }}s</text>
        </view>
      </view>
      </block>

      <block v-if="viewMode === 'month'">
      <view class="card cal anim-fade-up">
        <view class="cal-head">
          <text class="cal-nav" @click="prevMonth">‹</text>
          <text class="cal-title">{{ monthLabel }}</text>
          <text class="cal-nav" @click="nextMonth">›</text>
        </view>
        <view class="cal-weekdays">
          <text v-for="w in WEEK" :key="w" class="cal-wd">{{ w }}</text>
        </view>
        <view class="cal-grid">
          <view v-for="(c, i) in calendarCells" :key="`c-${i}`" class="cal-cell">
            <view
              v-if="c"
              class="cal-day"
              :class="{ train: entryFor(c), today: dateStr(c) === todayStr() }"
              @click="pickDate(c)"
            >
              <text class="cal-num">{{ c }}</text>
            </view>
          </view>
        </view>
        <view class="cal-legend">
          <text class="cal-lg-item"><text class="cal-dot"></text> 训练日</text>
          <text class="cal-lg-item"><text class="cal-dot today"></text> 今天</text>
        </view>
      </view>

      <view v-if="selectedDate" class="card day anim-fade-up">
        <view class="day-head">
          <view>
            <text class="day-title">{{ selectedDate.title }}</text>
            <text class="day-meta">{{ selectedDate.date }} · 约 {{ selectedDate.estimatedMinutes }} 分钟</text>
          </view>
        </view>
        <view class="section-label">主训练</view>
        <view v-for="(b, i) in selectedDate.blocks" :key="`sb-${i}`" class="line">
          <view class="line-main">
            <text class="line-name">{{ actionName(b.actionId) }}</text>
            <text class="line-tip">{{ actionMeta(b.actionId) }}</text>
          </view>
          <text class="line-dose">{{ b.sets }} 组 × {{ b.reps }}</text>
        </view>
        <view class="section-label">收尾拉伸</view>
        <view v-for="(s, i) in selectedDate.stretches" :key="`ss-${i}`" class="line">
          <view class="line-main">
            <text class="line-name">{{ actionName(s.actionId) }}</text>
            <text class="line-tip">拉伸</text>
          </view>
          <text class="line-dose">{{ s.sets }} 组 × {{ s.durationSec }}s</text>
        </view>
      </view>
      </block>

      <view v-if="plan.safetyNotes && plan.safetyNotes.length" class="card notes">
        <text class="notes-title">安全提醒</text>
        <text v-for="(n, i) in plan.safetyNotes" :key="i" class="note-line">· {{ n }}</text>
      </view>

      <view class="actions">
        <view class="btn ghost" :class="{ busy }" @click="regenerate">{{ busy ? '生成中…' : '重新生成一份' }}</view>
        <view class="btn" @click="goProfile">调整身体情况</view>
      </view>

      <text class="disclaimer">{{ plan.disclaimer }}</text>
    </block>

    <view v-if="logTarget" class="logpanel">
      <view class="log-head">
        <text class="log-title">{{ actionName(logTarget.block.actionId) }}</text>
        <text class="log-dose">{{ logTarget.block.sets }} 组 × {{ logTarget.block.reps }}</text>
      </view>
      <view class="log-row">
        <text class="log-label">这次练完的吃力程度</text>
        <view class="chips">
          <view v-for="o in RPE_OPTIONS" :key="o.v" class="chip" :class="{ on: logRpe === o.v }" @click="logRpe = logRpe === o.v ? null : o.v">{{ o.t }}</view>
        </view>
      </view>
      <view class="log-row">
        <text class="log-label">训练中有没有疼痛</text>
        <view class="chips">
          <view v-for="o in PAIN_OPTIONS" :key="o.v" class="chip" :class="{ on: logPain === o.v }" @click="logPain = o.v">{{ o.t }}</view>
        </view>
      </view>
      <view class="log-btns">
        <view class="log-btn ghost" @click="cancelLog">取消</view>
        <view class="log-btn" :class="{ busy: logging }" @click="confirmLog">{{ logging ? '提交中…' : '确认打卡' }}</view>
      </view>
    </view>

    <view v-if="restLeft > 0" class="restbar">
      <text class="rest-label">组间休息</text>
      <text class="rest-num">{{ restLeft }}</text>
      <text class="rest-unit">秒</text>
      <view class="rest-skip" @click="endRest">跳过</view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad, onUnload } from '@dcloudio/uni-app';
import { api } from '@/api/index.js';
import { actionById, equipmentLabel, muscleById } from '@/data/index.js';

const WEEK = ['一', '二', '三', '四', '五', '六', '日'];
const plan = ref(null);
const loading = ref(false);
const busy = ref(false);
const restLeft = ref(0);
const selectedDay = ref(0);
const todayDow = ref(0);
let restTimer = null;

const RPE_OPTIONS = [
  { v: 6, t: '轻松' },
  { v: 7, t: '适中' },
  { v: 8, t: '吃力' },
  { v: 9, t: '力竭' },
];
const PAIN_OPTIONS = [
  { v: 0, t: '没有' },
  { v: 1, t: '轻微' },
  { v: 2, t: '中等' },
  { v: 3, t: '明显' },
];
const stats = ref(null);
const logTarget = ref(null);
const logRpe = ref(null);
const logPain = ref(0);
const logging = ref(false);
const doneKeys = ref(new Set(loadDoneKeys()));

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function doneStorageKey() {
  return `mf_done_${todayKey()}`;
}

function loadDoneKeys() {
  try {
    const arr = uni.getStorageSync(doneStorageKey());
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function persistDoneKeys() {
  try {
    uni.setStorageSync(doneStorageKey(), [...doneKeys.value]);
  } catch (e) {
    /* 忽略 */
  }
}

function doneId(dayOfWeek, actionId, i) {
  return `${dayOfWeek}:${actionId}:${i}`;
}

function isDone(dayOfWeek, actionId, i) {
  return doneKeys.value.has(doneId(dayOfWeek, actionId, i));
}

function markDone(dayOfWeek, actionId, i) {
  doneKeys.value.add(doneId(dayOfWeek, actionId, i));
  persistDoneKeys();
}

function openLog(day, block, i) {
  logTarget.value = { day, block, i };
  logRpe.value = null;
  logPain.value = 0;
}

function cancelLog() {
  logTarget.value = null;
}

async function confirmLog() {
  if (!logTarget.value || logging.value) return;
  logging.value = true;
  try {
    const { day, block, i } = logTarget.value;
    const repsMatch = String(block.reps).match(/\d+/);
    await api.logWorkout({
      actionId: block.actionId,
      planId: plan.value.planId,
      sets: Number(block.sets) || 3,
      reps: repsMatch ? Number(repsMatch[0]) : 10,
      rpe: logRpe.value,
      pain: logPain.value,
    });
    markDone(day.dayOfWeek, block.actionId, i);
    logTarget.value = null;
    uni.showToast({ title: '已打卡', icon: 'none' });
    loadStats();
  } catch (err) {
    uni.showToast({ title: err.message || '打卡失败，请确认后端已启动', icon: 'none' });
  } finally {
    logging.value = false;
  }
}

async function loadStats() {
  try {
    stats.value = await api.workoutStats();
  } catch (e) {
    stats.value = null;
  }
}

// —— 月视图（1/3/6 月周期） ——
const viewMode = ref('week');
const cycle = ref(null);
const monthCursor = ref({ y: new Date().getFullYear(), m: new Date().getMonth() });
const selectedDate = ref(null);

const monthLabel = computed(() => `${monthCursor.value.y}年${monthCursor.value.m + 1}月`);

const calendarCells = computed(() => {
  const { y, m } = monthCursor.value;
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  return cells;
});

const scheduleByDate = computed(() => {
  const map = {};
  (cycle.value?.schedule || []).forEach((s) => {
    map[s.date] = s;
  });
  return map;
});

function dateStr(d) {
  return `${monthCursor.value.y}-${String(monthCursor.value.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function entryFor(d) {
  return scheduleByDate.value[dateStr(d)] || null;
}

function shiftMonth(c, delta) {
  const dt = new Date(c.y, c.m + delta, 1);
  return { y: dt.getFullYear(), m: dt.getMonth() };
}

function prevMonth() {
  monthCursor.value = shiftMonth(monthCursor.value, -1);
}

function nextMonth() {
  monthCursor.value = shiftMonth(monthCursor.value, 1);
}

async function switchView(mode) {
  viewMode.value = mode;
  if (mode === 'month' && !cycle.value) {
    try {
      cycle.value = await api.buildCycle(plan.value.planId, { months: 6 });
    } catch (e) {
      uni.showToast({ title: '周期读取失败，请确认后端已启动', icon: 'none' });
    }
  }
}

function pickDate(d) {
  const e = entryFor(d);
  if (e) selectedDate.value = e;
}

const visibleDays = computed(() => {
  const days = plan.value?.days || [];
  return selectedDay.value ? days.filter((d) => d.dayOfWeek === selectedDay.value) : days;
});

function hasDay(d) {
  return (plan.value?.days || []).some((x) => x.dayOfWeek === d);
}

function pickDay(d) {
  selectedDay.value = selectedDay.value === d ? 0 : d;
}

onLoad(async (query) => {
  const jsDow = new Date().getDay(); // 0=周日..6=周六
  todayDow.value = jsDow === 0 ? 7 : jsDow;
  if (query?.planId) {
    await loadPlan(query.planId);
    return;
  }
  // 不自动生成，避免一进页面就消耗 AI 调用；没有计划时引导去填档案
  const cached = uni.getStorageSync('mf_last_plan');
  if (cached && cached.planId) plan.value = cached;
  loadStats();
});

function apply(next) {
  plan.value = next;
  uni.setStorageSync('mf_last_plan', next);
}

async function loadPlan(planId) {
  loading.value = true;
  try {
    apply(await api.getPlan(planId));
  } catch (err) {
    const cached = uni.getStorageSync('mf_last_plan');
    if (cached && cached.planId === planId) plan.value = cached;
    else uni.showToast({ title: '计划读取失败，请重新生成', icon: 'none' });
  } finally {
    loading.value = false;
  }
}

function actionName(id) {
  return actionById[id]?.nameCn || id;
}

function actionMeta(id) {
  const action = actionById[id];
  if (!action) return '';
  return `${equipmentLabel[action.equipment] || ''} · ${action.primaryMuscles?.map((m) => muscleById[m]?.nameCn).filter(Boolean).join('/') || ''}`;
}

function focusNames(day) {
  return (day.focusMuscles || [])
    .map((id) => muscleById[id]?.nameCn)
    .filter(Boolean)
    .join(' · ');
}

async function swap(day) {
  if (busy.value) return;
  busy.value = true;
  try {
    const next = await api.adjustPlan(plan.value.planId, day.dayOfWeek);
    apply(next);
    uni.showToast({ title: '已换一天', icon: 'none' });
  } catch (err) {
    uni.showToast({ title: err.message || '调整失败', icon: 'none' });
  } finally {
    busy.value = false;
  }
}

async function regenerate() {
  if (busy.value) return;
  busy.value = true;
  try {
    const { plan: fresh } = await api.generatePlan();
    apply(fresh);
    uni.showToast({ title: '已重新生成', icon: 'none' });
  } catch (err) {
    uni.showToast({ title: err.message || '生成失败', icon: 'none' });
  } finally {
    busy.value = false;
  }
}

function startRest(seconds) {
  endRest();
  restLeft.value = Math.max(10, Number(seconds) || 60);
  try {
    uni.vibrateShort && uni.vibrateShort({ type: 'light' });
  } catch (e) {
    /* 部分端不支持振动，忽略 */
  }
  restTimer = setInterval(() => {
    restLeft.value -= 1;
    if (restLeft.value <= 0) endRest(true);
  }, 1000);
}

function endRest(done) {
  if (restTimer) {
    clearInterval(restTimer);
    restTimer = null;
  }
  restLeft.value = 0;
  if (done) {
    try {
      uni.vibrateShort && uni.vibrateShort({ type: 'heavy' });
    } catch (e) {
      /* 忽略 */
    }
  }
}

onUnload(() => {
  if (restTimer) clearInterval(restTimer);
});

function goProfile() {
  uni.navigateTo({ url: '/pages/profile/index' });
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f4f4f6;
  padding: 28rpx 28rpx 190rpx;
}
.card {
  background: #fff;
  border-radius: 28rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}
.empty {
  margin-top: 120rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60rpx 40rpx;
}
.empty-title {
  font-size: 36rpx;
  font-weight: 800;
  color: #111;
}
.empty-sub {
  font-size: 25rpx;
  color: #8a8a8a;
  margin: 16rpx 0 40rpx;
  text-align: center;
  line-height: 1.6;
}
.loading {
  margin-top: 160rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: #111;
  font-size: 28rpx;
}
.loading-sub {
  margin-top: 12rpx;
  font-size: 23rpx;
  color: #9a9a9a;
}
.head {
  padding: 12rpx 8rpx 24rpx;
}
.head-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  font-size: 48rpx;
  font-weight: 800;
  color: #111;
}
.badge {
  background: #ffd400;
  color: #111;
  font-size: 22rpx;
  font-weight: 700;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}
.sub {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 8rpx;
}
.stats {
  display: flex;
  align-items: center;
  justify-content: space-around;
  padding: 28rpx 20rpx;
  margin-bottom: 20rpx;
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
}
.stat-num {
  font-size: 44rpx;
  font-weight: 800;
  color: #111;
  font-variant-numeric: tabular-nums;
}
.stat-label {
  font-size: 22rpx;
  color: #8a8a8a;
}
.stat-divider {
  width: 1rpx;
  height: 52rpx;
  background: #eee;
}
.week {
  display: flex;
  gap: 10rpx;
  margin-bottom: 20rpx;
}
.week-day {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  padding: 16rpx 0 14rpx;
  border-radius: 18rpx;
  background: #fff;
  border: 1rpx solid transparent;
}
.week-d {
  font-size: 26rpx;
  font-weight: 700;
  color: #111;
}
.week-tag {
  font-size: 20rpx;
  color: #b8b8b8;
}
.week-day.on {
  background: #111;
}
.week-day.on .week-d {
  color: #ffd400;
}
.week-day.on .week-tag {
  color: #ffd400;
}
.week-day.today {
  border-color: #ffd400;
}
.week-day.active {
  transform: scale(1.05);
  box-shadow: 0 6rpx 16rpx rgba(0, 0, 0, 0.12);
}
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8rpx 20rpx;
}
.filter-text {
  font-size: 23rpx;
  color: #8a8a8a;
}
.filter-clear {
  font-size: 23rpx;
  color: #111;
  font-weight: 700;
}
.rest-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56rpx 40rpx;
}
.rest-title {
  font-size: 34rpx;
  font-weight: 800;
  color: #111;
}
.rest-sub {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 12rpx;
  text-align: center;
  line-height: 1.6;
}
.day-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}
.day-title {
  font-size: 34rpx;
  font-weight: 800;
  color: #111;
}
.day-meta {
  display: block;
  font-size: 23rpx;
  color: #9a9a9a;
  margin-top: 6rpx;
}
.swap {
  font-size: 23rpx;
  color: #111;
  border: 1rpx solid #111;
  border-radius: 999rpx;
  padding: 8rpx 20rpx;
}
.section-label {
  font-size: 23rpx;
  color: #9a9a9a;
  margin: 24rpx 0 12rpx;
  letter-spacing: 1rpx;
}
.line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14rpx 0;
  border-top: 1rpx solid #f4f4f6;
}
.line-main {
  display: flex;
  flex-direction: column;
  max-width: 60%;
}
.line-name {
  font-size: 28rpx;
  color: #111;
  font-weight: 600;
}
.line-tip {
  font-size: 21rpx;
  color: #a3a3a3;
  margin-top: 4rpx;
}
.line-dose {
  font-size: 23rpx;
  color: #666;
}
.line-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8rpx;
}
.done {
  font-size: 22rpx;
  font-weight: 700;
  color: #111;
  border: 1rpx solid #111;
  border-radius: 999rpx;
  padding: 6rpx 22rpx;
}
.done.on {
  background: #ffd400;
  border-color: #ffd400;
  color: #111;
}
.view-toggle {
  display: flex;
  background: #fff;
  border-radius: 999rpx;
  padding: 6rpx;
  margin-bottom: 20rpx;
}
.vt-item {
  flex: 1;
  height: 68rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999rpx;
  font-size: 26rpx;
  font-weight: 700;
  color: #8a8a8a;
}
.vt-item.on {
  background: #111;
  color: #ffd400;
}
.cal {
  padding: 28rpx;
}
.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.cal-nav {
  width: 64rpx;
  height: 64rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
  color: #111;
  border-radius: 16rpx;
  background: #f4f4f6;
}
.cal-title {
  font-size: 30rpx;
  font-weight: 800;
  color: #111;
}
.cal-weekdays {
  display: flex;
  margin-bottom: 8rpx;
}
.cal-wd {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  color: #9a9a9a;
}
.cal-grid {
  display: flex;
  flex-wrap: wrap;
}
.cal-cell {
  width: 14.28%;
  padding: 4rpx;
  box-sizing: border-box;
}
.cal-day {
  height: 68rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16rpx;
}
.cal-day.train {
  background: #111;
}
.cal-day.train .cal-num {
  color: #ffd400;
  font-weight: 700;
}
.cal-day.today {
  box-shadow: inset 0 0 0 2rpx #ffd400;
}
.cal-num {
  font-size: 26rpx;
  color: #333;
}
.cal-legend {
  display: flex;
  gap: 32rpx;
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f4f4f6;
}
.cal-lg-item {
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 21rpx;
  color: #8a8a8a;
}
.cal-dot {
  width: 20rpx;
  height: 20rpx;
  border-radius: 6rpx;
  background: #111;
}
.cal-dot.today {
  background: #fff;
  box-shadow: inset 0 0 0 2rpx #ffd400;
}
.notes-title {
  display: block;
  font-size: 28rpx;
  font-weight: 800;
  color: #111;
  margin-bottom: 12rpx;
}
.note-line {
  display: block;
  font-size: 24rpx;
  color: #666;
  line-height: 1.7;
}
.actions {
  display: flex;
  gap: 16rpx;
  margin-top: 8rpx;
}
.btn {
  flex: 1;
  height: 92rpx;
  border-radius: 22rpx;
  background: #111;
  color: #ffd400;
  font-size: 28rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn.ghost {
  background: #fff;
  color: #111;
  border: 2rpx solid #111;
}
.btn.busy {
  opacity: 0.6;
}
.disclaimer {
  display: block;
  margin-top: 22rpx;
  font-size: 21rpx;
  color: #a0a0a0;
  line-height: 1.6;
}
.logpanel {
  position: fixed;
  left: 28rpx;
  right: 28rpx;
  bottom: 32rpx;
  background: #fff;
  border-radius: 28rpx;
  padding: 30rpx;
  box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.18);
}
.log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.log-title {
  font-size: 30rpx;
  font-weight: 800;
  color: #111;
}
.log-dose {
  font-size: 24rpx;
  color: #666;
}
.log-row {
  margin-top: 8rpx;
}
.log-label {
  display: block;
  font-size: 23rpx;
  color: #8a8a8a;
  margin-bottom: 12rpx;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.chip {
  font-size: 23rpx;
  color: #333;
  border: 1rpx solid #ddd;
  border-radius: 999rpx;
  padding: 10rpx 26rpx;
}
.chip.on {
  background: #fff8cc;
  border-color: #ffd400;
  color: #111;
  font-weight: 700;
}
.log-btns {
  display: flex;
  gap: 16rpx;
  margin-top: 24rpx;
}
.log-btn {
  flex: 1;
  height: 80rpx;
  border-radius: 20rpx;
  background: #111;
  color: #ffd400;
  font-size: 27rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}
.log-btn.ghost {
  background: #fff;
  color: #111;
  border: 2rpx solid #111;
}
.log-btn.busy {
  opacity: 0.6;
}
.restbar {
  position: fixed;
  left: 28rpx;
  right: 28rpx;
  bottom: 32rpx;
  height: 104rpx;
  border-radius: 26rpx;
  background: #111;
  display: flex;
  align-items: center;
  padding: 0 30rpx;
  box-shadow: 0 10rpx 30rpx rgba(0, 0, 0, 0.18);
}
.rest-label {
  color: #ffd400;
  font-size: 26rpx;
  font-weight: 700;
}
.rest-num {
  color: #fff;
  font-size: 44rpx;
  font-weight: 800;
  margin-left: 16rpx;
  font-variant-numeric: tabular-nums;
}
.rest-unit {
  color: #9a9a9a;
  font-size: 22rpx;
  margin-left: 6rpx;
}
.rest-skip {
  margin-left: auto;
  color: #fff;
  font-size: 25rpx;
  border: 1rpx solid #555;
  border-radius: 999rpx;
  padding: 10rpx 26rpx;
}
</style>
