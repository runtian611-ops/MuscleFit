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
      <view class="head">
        <view class="head-row">
          <text class="title">训练计划</text>
          <text class="badge">{{ plan.source === 'ai' ? 'AI 定制' : '基础模板' }}</text>
        </view>
        <text class="sub">
          每周 {{ plan.daysPerWeek || plan.days.length }} 练 · {{ plan.days.length }} 个训练日 · 共 {{ plan.weeks || 4 }} 周
        </text>
      </view>

      <view v-for="day in plan.days" :key="day.dayOfWeek" class="card day">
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
          <text class="line-dose">{{ b.sets }} 组 × {{ b.reps }} · 歇 {{ b.restSec }}s</text>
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

    <view v-if="restLeft > 0" class="restbar">
      <text class="rest-label">组间休息</text>
      <text class="rest-num">{{ restLeft }}</text>
      <text class="rest-unit">秒</text>
      <view class="rest-skip" @click="endRest">跳过</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad, onUnload } from '@dcloudio/uni-app';
import { api } from '@/api/index.js';
import { actionById, equipmentLabel, muscleById } from '@/data/index.js';

const plan = ref(null);
const loading = ref(false);
const busy = ref(false);
const restLeft = ref(0);
let restTimer = null;

onLoad(async (query) => {
  if (query?.planId) {
    await loadPlan(query.planId);
    return;
  }
  // 不自动生成，避免一进页面就消耗 AI 调用；没有计划时引导去填档案
  const cached = uni.getStorageSync('mf_last_plan');
  if (cached && cached.planId) plan.value = cached;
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
