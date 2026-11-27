<template>
  <view class="page">
    <view class="switcher anim-fade-in">
      <view class="tab" :class="{ on: side === 'front' }" @click="side = 'front'">正面</view>
      <view class="tab" :class="{ on: side === 'back' }" @click="side = 'back'">背面</view>
    </view>

    <view class="map-wrap anim-fade-up">
      <MuscleMap :side="side" :selected="selected" @select="onSelect" />
      <view class="hint" v-if="!muscle">点身上任意一块肌肉</view>
    </view>

    <view v-if="muscle" :key="selected" class="panel anim-pop">
      <view class="panel-head">
        <view class="panel-title">
          <text class="name">{{ muscle.nameCn }}</text>
          <text class="latin">{{ muscle.nameEn }}</text>
        </view>
        <text class="region">{{ regionLabel[muscle.region] }}</text>
      </view>

      <view v-if="muscle.plainExplain" class="plain">{{ muscle.plainExplain }}</view>

      <view class="facts">
        <view class="fact">
          <text class="fact-label">位置</text>
          <text class="fact-text">{{ muscle.location }}</text>
        </view>
        <view class="fact">
          <text class="fact-label">起止点</text>
          <text class="fact-text">{{ muscle.origin }} → {{ muscle.insertion }}</text>
        </view>
      </view>

      <view class="block" v-if="muscle.heads && muscle.heads.length">
        <view class="block-title">它分成几块 <text class="count">{{ muscle.heads.length }}</text></view>
        <view class="heads">
          <view v-for="(h, i) in muscle.heads" :key="i" class="head">
            <text class="head-name">{{ h.name }}</text>
            <text class="head-focus">{{ h.focus }}</text>
          </view>
        </view>
      </view>

      <view class="block">
        <view class="block-title">它负责的动作</view>
        <view class="funcs">
          <text v-for="(a, i) in muscle.actions" :key="i" class="func">{{ a }}</text>
        </view>
      </view>

      <view class="block" v-if="muscle.palpation">
        <view class="block-title">怎么找到它</view>
        <view class="palpation">{{ muscle.palpation }}</view>
      </view>

      <view class="block">
        <view class="block-title">练它 <text class="count">{{ exercises.length }}</text></view>
        <view v-for="item in exercises" :key="item.id" class="row" @click="openAction(item.id)">
          <view class="row-main">
            <text class="row-name">{{ item.nameCn }}</text>
            <view class="row-sub">
              <text class="eq">{{ equipmentLabel[item.equipment] }}</text>
              <text class="diff">{{ diffDots(item.difficulty) }}</text>
              <text class="meta">{{ item.defaultSets }}×{{ item.defaultReps }}</text>
            </view>
          </view>
          <text class="row-arrow">›</text>
        </view>
        <view v-if="!exercises.length" class="muted">暂无动作数据</view>
      </view>

      <view class="block">
        <view class="block-title">拉它 <text class="count">{{ stretches.length }}</text></view>
        <view v-for="item in stretches" :key="item.id" class="row" @click="openAction(item.id)">
          <view class="row-main">
            <text class="row-name">{{ item.nameCn }}</text>
            <view class="row-sub">
              <text class="eq">拉伸</text>
              <text class="meta">{{ item.defaultSets }} 组 × {{ item.defaultDurationSec }} 秒</text>
            </view>
          </view>
          <text class="row-arrow">›</text>
        </view>
        <view v-if="!stretches.length" class="muted">暂无拉伸数据</view>
      </view>

      <view class="caution">
        <text v-for="(c, i) in muscle.cautions" :key="i" class="caution-line">{{ c }}</text>
      </view>
    </view>

    <view class="disclaimer">有骨关节损伤或慢性疾病者请先咨询医生；本图谱为学习示意，不作为诊断依据。</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import MuscleMap from '@/components/MuscleMap.vue';
import { muscleById, exercisesOf, stretchesOf, equipmentLabel, regionLabel } from '@/data/index.js';

const side = ref('front');
const selected = ref('');

const muscle = computed(() => (selected.value ? muscleById[selected.value] : null));
const exercises = computed(() => exercisesOf(muscle.value));
const stretches = computed(() => stretchesOf(muscle.value));

function onSelect(id) {
  selected.value = selected.value === id ? '' : id;
}

function openAction(id) {
  uni.navigateTo({ url: `/pages/action/detail?id=${id}` });
}

// 难度 1-3 → ●●○ 圆点表示（比数字更直观）
function diffDots(d) {
  const n = Math.max(0, Math.min(3, Number(d) || 1));
  return '●'.repeat(n) + '○'.repeat(3 - n);
}
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}

.switcher {
  display: flex;
  gap: 12rpx;
  margin: 24rpx;
}
.tab {
  flex: 1;
  text-align: center;
  padding: 18rpx 0;
  border-radius: 16rpx;
  background: #fff;
  color: var(--mf-gray);
  font-size: 27rpx;
  font-weight: 600;
  transition: background var(--mf-dur) var(--mf-ease), color var(--mf-dur) var(--mf-ease);
}
.tab.on {
  background: var(--mf-ink);
  color: var(--mf-yellow);
}

.map-wrap {
  position: relative;
  margin: 0 24rpx;
  background: #fff;
  border-radius: 28rpx;
  padding: 24rpx 0;
}
.hint {
  position: absolute;
  left: 50%;
  bottom: 22rpx;
  transform: translateX(-50%);
  background: rgba(17, 17, 17, 0.8);
  color: var(--mf-yellow);
  font-size: 22rpx;
  padding: 8rpx 20rpx;
  border-radius: 999rpx;
}

.panel {
  margin: 24rpx;
  background: #fff;
  border-radius: 28rpx;
  padding: 32rpx;
}
.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.panel-title {
  flex: 1;
  min-width: 0;
}
.name {
  font-size: 48rpx;
  font-weight: 800;
  letter-spacing: -0.5rpx;
}
.latin {
  display: block;
  color: #b0b0b0;
  font-size: 22rpx;
  margin-top: 4rpx;
}
.region {
  flex-shrink: 0;
  background: var(--mf-yellow);
  color: var(--mf-ink);
  font-size: 21rpx;
  font-weight: 700;
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}

.facts {
  margin-top: 24rpx;
}
.fact {
  display: flex;
  padding: 16rpx 0;
  border-top: 1rpx solid #f4f4f4;
}
.fact-label {
  width: 100rpx;
  flex-shrink: 0;
  color: #9a9a9a;
  font-size: 23rpx;
}
.fact-text {
  flex: 1;
  font-size: 27rpx;
  color: #222;
  line-height: 1.6;
}

.plain {
  margin-top: 24rpx;
  background: var(--mf-yellow-soft);
  border-radius: 16rpx;
  padding: 22rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: #111;
  line-height: 1.6;
}
.heads {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
  margin-top: 12rpx;
}
.head {
  background: #f7f7f7;
  border-radius: 14rpx;
  padding: 18rpx 22rpx;
}
.head-name {
  display: block;
  font-size: 27rpx;
  font-weight: 700;
  color: #111;
}
.head-focus {
  display: block;
  font-size: 23rpx;
  color: #8a8a8a;
  margin-top: 6rpx;
  line-height: 1.5;
}
.palpation {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #444;
  line-height: 1.7;
  background: #f7f7f7;
  border-radius: 14rpx;
  padding: 18rpx 22rpx;
}

.block {
  margin-top: 32rpx;
}
.block-title {
  font-size: 30rpx;
  font-weight: 800;
  margin-bottom: 8rpx;
}
.count {
  color: var(--mf-yellow);
  -webkit-text-stroke: 1rpx var(--mf-ink);
  font-size: 30rpx;
}
.funcs {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}
.func {
  background: #f6f6f6;
  border-radius: 10rpx;
  padding: 10rpx 18rpx;
  font-size: 24rpx;
  color: #333;
}

.row {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f4f4f4;
}
.row:last-child {
  border-bottom: 0;
}
.row-main {
  flex: 1;
}
.row-name {
  display: block;
  font-size: 29rpx;
  font-weight: 600;
}
.row-sub {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-top: 4rpx;
}
.eq {
  background: #f1f1f1;
  color: #555;
  font-size: 20rpx;
  padding: 2rpx 12rpx;
  border-radius: 6rpx;
}
.diff {
  color: var(--mf-yellow);
  -webkit-text-stroke: 0.6rpx #b98c00;
  font-size: 20rpx;
  letter-spacing: 1rpx;
}
.meta {
  color: #9a9a9a;
  font-size: 21rpx;
}
.row-arrow {
  color: #c9c9c9;
  font-size: 36rpx;
}

.caution {
  margin-top: 28rpx;
  background: var(--mf-yellow-soft);
  border-radius: 16rpx;
  padding: 22rpx;
}
.caution-line {
  display: block;
  font-size: 23rpx;
  color: #8a6d00;
  line-height: 1.7;
}

.muted {
  color: #9a9a9a;
  font-size: 24rpx;
  padding: 8rpx 0;
}
</style>
