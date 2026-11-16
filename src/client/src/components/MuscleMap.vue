<template>
  <view class="map">
    <svg class="svg" :viewBox="view.viewBox" preserveAspectRatio="xMidYMid meet">
      <rect x="0" y="0" width="100%" height="100%" fill="#ffffff" />
      <g fill="#EDEDED" stroke="#DCDCDC" stroke-width="1.5">
        <path v-for="(d, i) in view.body" :key="`b-${i}`" :d="d" />
      </g>
      <g
        v-for="[muscleId, paths] in orderedMuscles"
        :key="muscleId"
        :fill="selected === muscleId ? '#FFD400' : '#C9C9C9'"
        :stroke="selected === muscleId ? '#111111' : '#B5B5B5'"
        :stroke-width="selected === muscleId ? 2.5 : 1"
        @click="pick(muscleId)"
      >
        <path v-for="(d, i) in paths" :key="`${muscleId}-${i}`" :d="d" />
      </g>
    </svg>
    <view class="legend">
      <text class="legend-dot" />
      <text class="legend-text">点击肌肉区块查看详情</text>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { ANATOMY } from './anatomy-data.js';

const props = defineProps({
  side: { type: String, default: 'front' },
  selected: { type: String, default: '' },
});
const emit = defineEmits(['select']);

const view = computed(() => (props.side === 'back' ? ANATOMY.back : ANATOMY.front));

// 选中的肌群放到最后绘制，避免被相邻肌群（如斜方肌压住背阔肌）覆盖
const orderedMuscles = computed(() => {
  const entries = Object.entries(view.value.muscles);
  const rest = entries.filter(([id]) => id !== props.selected);
  const hit = entries.filter(([id]) => id === props.selected);
  return [...rest, ...hit];
});

function pick(id) {
  emit('select', id);
}
</script>

<style scoped>
.map {
  position: relative;
  width: 100%;
  height: 700rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.svg {
  width: 100%;
  height: 100%;
}
.legend {
  position: absolute;
  left: 50%;
  bottom: 8rpx;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10rpx;
  background: rgba(255, 255, 255, 0.9);
  padding: 6rpx 18rpx;
  border-radius: 999rpx;
}
.legend-dot {
  width: 14rpx;
  height: 14rpx;
  border-radius: 50%;
  background: #ffd400;
  border: 1rpx solid #111;
}
.legend-text {
  font-size: 21rpx;
  color: #9a9a9a;
}
</style>
