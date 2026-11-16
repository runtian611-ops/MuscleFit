<template>
  <view class="page">
    <view class="head">
      <text class="eyebrow">定制计划</text>
      <text class="title">先说说你的情况</text>
      <text class="sub">这些信息只用来生成计划，保存在本机后端，不上传第三方。</text>
    </view>

    <view class="card">
      <text class="card-title">身体数据</text>
      <view class="row">
        <view class="field">
          <text class="label">身高 cm</text>
          <input v-model="form.heightCm" type="number" class="input" placeholder="172" />
        </view>
        <view class="field">
          <text class="label">体重 kg</text>
          <input v-model="form.weightKg" type="number" class="input" placeholder="68" />
        </view>
        <view class="field">
          <text class="label">年龄</text>
          <input v-model="form.age" type="number" class="input" placeholder="选填" />
        </view>
      </view>
    </view>

    <view class="card">
      <text class="card-title">训练基础</text>
      <view class="chips">
        <view
          v-for="key in experienceOptions"
          :key="key"
          class="chip"
          :class="{ on: form.experience === key }"
          @click="form.experience = key"
        >
          {{ experienceLabel[key] }}
        </view>
      </view>
    </view>

    <view class="card">
      <text class="card-title">训练目标</text>
      <view class="chips">
        <view
          v-for="key in goalOptions"
          :key="key"
          class="chip"
          :class="{ on: form.goal === key }"
          @click="form.goal = key"
        >
          {{ goalLabel[key] }}
        </view>
      </view>
    </view>

    <view class="card">
      <text class="card-title">每周能练几天</text>
      <view class="chips">
        <view
          v-for="n in 6"
          :key="n"
          class="chip"
          :class="{ on: form.daysPerWeek === n }"
          @click="form.daysPerWeek = n"
        >
          {{ n }} 天
        </view>
      </view>
      <text class="card-title mt">每次练多久</text>
      <view class="chips">
        <view
          v-for="m in [30, 45, 60, 90]"
          :key="m"
          class="chip"
          :class="{ on: form.sessionMinutes === m }"
          @click="form.sessionMinutes = m"
        >
          {{ m }} 分钟
        </view>
      </view>
    </view>

    <view class="card">
      <text class="card-title">可用器械</text>
      <view class="chips">
        <view
          v-for="key in equipmentOptions"
          :key="key"
          class="chip"
          :class="{ on: form.equipment.includes(key) }"
          @click="toggle(form.equipment, key)"
        >
          {{ equipmentLabel[key] }}
        </view>
      </view>
      <text class="hint">没有器械就只选「自重」，我们会只排自重动作。</text>
    </view>

    <view class="card">
      <text class="card-title">旧伤 / 不适（可多选）</text>
      <view class="chips">
        <view class="chip" :class="{ on: form.injuries.length === 0 }" @click="form.injuries = []">
          没有
        </view>
        <view
          v-for="key in injuryOptions"
          :key="key"
          class="chip"
          :class="{ on: form.injuries.includes(key) }"
          @click="toggle(form.injuries, key)"
        >
          {{ injuryLabel[key] }}
        </view>
      </view>
      <text class="hint">有伤时会自动避开相关动作，并在计划里附加提醒。</text>
    </view>

    <view class="btn" :class="{ busy }" @click="submit">
      {{ busy ? '正在生成计划…' : '保存并生成计划' }}
    </view>
    <text class="disclaimer">
      计划由 AI 依据 NSCA/ACE 训练原则生成，仅作参考。有骨关节损伤、心血管等慢性病请先遵医嘱，出现疼痛立即停止。
    </text>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { api } from '@/api/index.js';
import {
  equipmentLabel,
  equipmentOptions,
  experienceLabel,
  experienceOptions,
  goalLabel,
  goalOptions,
  injuryLabel,
  injuryOptions,
} from '@/data/index.js';

const busy = ref(false);
const form = reactive({
  heightCm: 172,
  weightKg: 68,
  age: '',
  experience: 'beginner',
  goal: 'hypertrophy',
  daysPerWeek: 3,
  sessionMinutes: 45,
  equipment: ['bodyweight', 'dumbbell'],
  injuries: [],
});

function toggle(list, key) {
  const i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1);
  else list.push(key);
}

function payload() {
  return {
    heightCm: Number(form.heightCm),
    weightKg: Number(form.weightKg),
    age: form.age === '' ? null : Number(form.age),
    experience: form.experience,
    goal: form.goal,
    daysPerWeek: Number(form.daysPerWeek),
    sessionMinutes: Number(form.sessionMinutes),
    equipment: [...form.equipment],
    injuries: [...form.injuries],
  };
}

async function submit() {
  if (busy.value) return;
  if (form.equipment.length === 0) {
    uni.showToast({ title: '至少选一种器械（自重也算）', icon: 'none' });
    return;
  }
  busy.value = true;
  try {
    const profile = payload();
    await api.saveProfile(profile);
    const { plan, meta } = await api.generatePlan(profile);
    uni.setStorageSync('mf_last_plan', plan);
    uni.showToast({ title: meta?.source === 'ai' ? 'AI 计划已生成' : '已生成基础计划', icon: 'none' });
    setTimeout(() => {
      uni.navigateTo({ url: `/pages/plan/index?planId=${plan.planId}` });
    }, 500);
  } catch (err) {
    uni.showModal({
      title: '生成失败',
      content: `${err.message}\n\n请确认后端已启动（src/server 下 npm start），或稍后重试。`,
      showCancel: false,
    });
  } finally {
    busy.value = false;
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  background: #f4f4f6;
  padding: 28rpx 28rpx 60rpx;
}
.head {
  padding: 8rpx 8rpx 20rpx;
  display: flex;
  flex-direction: column;
}
.eyebrow {
  font-size: 22rpx;
  color: #8a8a8a;
  letter-spacing: 2rpx;
}
.title {
  font-size: 48rpx;
  font-weight: 800;
  color: #111;
  margin-top: 8rpx;
}
.sub {
  font-size: 24rpx;
  color: #8a8a8a;
  margin-top: 10rpx;
  line-height: 1.5;
}
.card {
  background: #fff;
  border-radius: 28rpx;
  padding: 28rpx;
  margin-bottom: 20rpx;
}
.card-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #111;
  display: block;
  margin-bottom: 18rpx;
}
.card-title.mt {
  margin-top: 28rpx;
}
.row {
  display: flex;
  gap: 16rpx;
}
.field {
  flex: 1;
}
.label {
  font-size: 22rpx;
  color: #9a9a9a;
}
.input {
  margin-top: 8rpx;
  height: 76rpx;
  background: #f6f6f8;
  border-radius: 14rpx;
  padding: 0 18rpx;
  font-size: 28rpx;
  color: #111;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 14rpx;
}
.chip {
  padding: 14rpx 26rpx;
  border-radius: 999rpx;
  background: #f4f4f6;
  color: #666;
  font-size: 25rpx;
}
.chip.on {
  background: #ffd400;
  color: #111;
  font-weight: 700;
}
.hint {
  display: block;
  font-size: 22rpx;
  color: #a3a3a3;
  margin-top: 16rpx;
  line-height: 1.5;
}
.btn {
  margin-top: 10rpx;
  height: 96rpx;
  border-radius: 24rpx;
  background: #111;
  color: #ffd400;
  font-size: 32rpx;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn.busy {
  opacity: 0.6;
}
.disclaimer {
  display: block;
  margin-top: 20rpx;
  font-size: 21rpx;
  color: #a0a0a0;
  line-height: 1.6;
}
</style>
