<template>
  <view class="mf-swiper" v-if="items.length">
    <swiper
      class="mf-swiper__box"
      :circular="circular"
      :autoplay="autoplay"
      :interval="interval"
      :duration="400"
      :indicator-dots="indicatorDots"
      indicator-color="rgba(0,0,0,0.15)"
      indicator-active-color="#111111"
      @change="onChange"
    >
      <swiper-item v-for="(it, i) in items" :key="i">
        <view
          class="mf-slide"
          :style="{ background: it.bg || '#111111' }"
          @click="$emit('select', it, i)"
        >
          <text v-if="it.tag" class="mf-slide__tag">{{ it.tag }}</text>
          <text class="mf-slide__title">{{ it.title }}</text>
          <text class="mf-slide__desc">{{ it.desc }}</text>
        </view>
      </swiper-item>
    </swiper>
  </view>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  items: { type: Array, default: () => [] },
  autoplay: { type: Boolean, default: true },
  interval: { type: Number, default: 3500 },
  circular: { type: Boolean, default: true },
  indicatorDots: { type: Boolean, default: true },
});

const emit = defineEmits(['select', 'change']);
const current = ref(0);

function onChange(e) {
  current.value = e.detail.current;
  emit('change', e.detail.current);
}
</script>

<style scoped>
.mf-swiper__box {
  height: 300rpx;
}

.mf-slide {
  height: 300rpx;
  margin: 0 24rpx;
  border-radius: var(--mf-r-card);
  padding: 36rpx 40rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: #111111;
  overflow: hidden;
}

.mf-slide__tag {
  align-self: flex-start;
  font-size: 22rpx;
  font-weight: 700;
  color: #111111;
  background: #ffd400;
  padding: 4rpx 16rpx;
  border-radius: 999rpx;
  margin-bottom: 16rpx;
}

.mf-slide__title {
  font-size: 40rpx;
  font-weight: 800;
  color: #ffffff;
  line-height: 1.3;
}

.mf-slide__desc {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.72);
}
</style>
