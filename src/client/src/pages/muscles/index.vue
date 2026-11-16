<template>
  <view class="page">
    <view class="switcher">
      <view class="tab" :class="{ on: side === 'front' }" @click="side = 'front'">正面</view>
      <view class="tab" :class="{ on: side === 'back' }" @click="side = 'back'">背面</view>
    </view>

    <view class="map-wrap">
      <MuscleMap :side="side" :selected="selected" @select="onSelect" />
      <view class="hint" v-if="!muscle">点身上任意一块肌肉</view>
    </view>

    <view v-if="muscle" class="panel">
      <view class="panel-head">
        <view>
          <text class="name">{{ muscle.nameCn }}</text>
          <text class="latin">{{ muscle.nameEn }}</text>
        </view>
        <text class="region">{{ regionLabel[muscle.region] }}</text>
      </view>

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

      <view class="block">
        <view class="block-title">它负责的动作</view>
        <view class="funcs">
          <text v-for="(a, i) in muscle.actions" :key="i" class="func">{{ a }}</text>
        </view>
      </view>

      <view class="block">
        <view class="block-title">练它 <text class="count">{{ exercises.length }}</text></view>
        <view v-for="item in exercises" :key="item.id" class="row" @click="openAction(item.id)">
          <view class="row-main">
            <text class="row-name">{{ item.nameCn }}</text>
            <text class="row-sub">{{ equipmentLabel[item.equipment] }} · 难度 {{ item.difficulty }} · {{ item.defaultSets }}×{{ item.defaultReps }}</text>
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
            <text class="row-sub">{{ item.defaultSets }} 组 × {{ item.defaultDurationSec }} 秒</text>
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
  color: #8a8a8a;
  font-size: 27rpx;
  font-weight: 600;
}
.tab.on {
  background: #111;
  color: #ffd400;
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
  color: #ffd400;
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
  background: #ffd400;
  color: #111;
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

.block {
  margin-top: 32rpx;
}
.block-title {
  font-size: 30rpx;
  font-weight: 800;
  margin-bottom: 8rpx;
}
.count {
  color: #ffd400;
  -webkit-text-stroke: 1rpx #111;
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
  display: block;
  color: #9a9a9a;
  font-size: 22rpx;
  margin-top: 2rpx;
}
.row-arrow {
  color: #c9c9c9;
  font-size: 36rpx;
}

.caution {
  margin-top: 28rpx;
  background: #fff8cc;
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
