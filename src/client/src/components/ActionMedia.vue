<template>
  <view class="media">
    <video
      v-if="media && media.type === 'video'"
      class="media-el"
      :src="media.src"
      :poster="media.poster || ''"
      autoplay
      loop
      muted
      :controls="false"
      object-fit="cover"
    />
    <image
      v-else-if="media && ['gif', 'image'].includes(media.type)"
      class="media-el gif"
      :src="media.src"
      mode="aspectFit"
    />

    <view v-else class="placeholder">
      <view class="ph-figure">
        <view class="ph-head" />
        <view class="ph-body" />
        <view class="ph-arm ph-arm-l" />
        <view class="ph-arm ph-arm-r" />
        <view class="ph-leg ph-leg-l" />
        <view class="ph-leg ph-leg-r" />
      </view>
      <view class="ph-text">演示待补</view>
      <view class="ph-sub">先按下方分步要点练习</view>
    </view>

    <view class="badge">{{ badge }}</view>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { mediaOf } from '@/data/index.js';

const props = defineProps({
  actionId: { type: String, required: true },
  category: { type: String, default: 'strength' },
});

const media = computed(() => mediaOf(props.actionId));
const badge = computed(() => {
  if (media.value) return media.value.license ? `演示 · ${media.value.license}` : '演示';
  return props.category === 'stretch' ? '拉伸示意' : '动作示意';
});
</script>

<style scoped>
.media {
  position: relative;
  height: 360rpx;
  background: #f0f0f0;
  overflow: hidden;
}
.media-el {
  width: 100%;
  height: 360rpx;
  display: block;
}
.badge {
  position: absolute;
  left: 24rpx;
  bottom: 20rpx;
  padding: 8rpx 18rpx;
  border-radius: 999rpx;
  background: rgba(17, 17, 17, 0.72);
  color: #ffd400;
  font-size: 21rpx;
}

.placeholder {
  height: 360rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18rpx;
  background: repeating-linear-gradient(45deg, #f4f4f4, #f4f4f4 16rpx, #efefef 16rpx, #efefef 32rpx);
}
.ph-figure {
  position: relative;
  width: 120rpx;
  height: 170rpx;
}
.ph-head {
  position: absolute;
  left: 50%;
  top: 0;
  width: 34rpx;
  height: 34rpx;
  margin-left: -17rpx;
  border-radius: 50%;
  background: #cfcfcf;
}
.ph-body {
  position: absolute;
  left: 50%;
  top: 40rpx;
  width: 40rpx;
  height: 74rpx;
  margin-left: -20rpx;
  border-radius: 14rpx;
  background: #cfcfcf;
}
.ph-arm,
.ph-leg {
  position: absolute;
  width: 12rpx;
  border-radius: 8rpx;
  background: #d8d8d8;
}
.ph-arm {
  top: 46rpx;
  height: 62rpx;
}
.ph-arm-l {
  left: 26rpx;
  transform: rotate(12deg);
}
.ph-arm-r {
  right: 26rpx;
  transform: rotate(-12deg);
}
.ph-leg {
  top: 110rpx;
  height: 56rpx;
}
.ph-leg-l {
  left: 40rpx;
}
.ph-leg-r {
  right: 40rpx;
}
.ph-text {
  font-size: 24rpx;
  font-weight: 700;
  color: #8a8a8a;
}
.ph-sub {
  font-size: 21rpx;
  color: #a8a8a8;
}
</style>
