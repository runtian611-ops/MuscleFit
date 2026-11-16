<template>
  <view class="page">
    <view class="head">
      <view class="brand-row">
        <view class="dot" />
        <text class="brand">MuscleFit</text>
        <text class="ver">轻量版</text>
      </view>
      <view class="headline">
        看懂<text class="hl">肌肉</text><br />再练动作
      </view>
      <view class="subline">点人体图 → 查肌肉 → 学动作 → 生成计划</view>
    </view>

    <view class="stats">
      <view class="stat"><text class="num">15</text><text class="unit">块肌群</text></view>
      <view class="stat"><text class="num">37</text><text class="unit">个训练动作</text></view>
      <view class="stat"><text class="num">16</text><text class="unit">个拉伸动作</text></view>
    </view>

    <view class="primary" @click="go('/pages/muscles/index')">
      <view>
        <view class="primary-title">从肌肉图谱开始</view>
        <view class="primary-desc">点击身体区块，看它管哪些动作</view>
      </view>
      <text class="arrow">→</text>
    </view>

    <view class="grid">
      <view class="tile" @click="go('/pages/muscles/index')">
        <text class="tile-icon">🧍</text>
        <view class="tile-title">肌肉图谱</view>
        <view class="tile-desc">正面 / 背面，点哪查哪</view>
      </view>
      <view class="tile" @click="go('/pages/plan/index')">
        <text class="tile-icon">📋</text>
        <view class="tile-title">我的计划</view>
        <view class="tile-desc">按目标、器械生成</view>
      </view>
    </view>

    <view class="card">
      <view class="section-title">三步上手</view>
      <view class="step">
        <text class="step-no">01</text>
        <view><view class="step-t">点一块肌肉</view><view class="step-d">看清位置、起止点和功能</view></view>
      </view>
      <view class="step">
        <text class="step-no">02</text>
        <view><view class="step-t">进一个动作</view><view class="step-d">要领、发力、易错点、禁忌</view></view>
      </view>
      <view class="step">
        <text class="step-no">03</text>
        <view><view class="step-t">生成一份计划</view><view class="step-d">主训练 + 收尾拉伸，标好频率</view></view>
      </view>
    </view>

    <view class="disclaimer">
      内容依据 NSCA、ACE 与《运动解剖学》教材整理，仅供健身学习参考，不能替代教练或康复师。有骨关节损伤、慢性疾病或术后人群，请先遵医嘱。
    </view>
  </view>
</template>

<script setup>
function go(url) {
  uni.navigateTo({ url });
}
</script>

<style scoped>
.page {
  padding-bottom: 48rpx;
}

.head {
  background: #fff;
  padding: 40rpx 40rpx 32rpx;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
}
.dot {
  width: 22rpx;
  height: 22rpx;
  border-radius: 50%;
  background: #ffd400;
}
.brand {
  font-size: 28rpx;
  font-weight: 800;
  letter-spacing: 1rpx;
}
.ver {
  margin-left: auto;
  font-size: 22rpx;
  color: #8a8a8a;
}

.headline {
  margin-top: 40rpx;
  font-size: 68rpx;
  line-height: 1.24;
  font-weight: 800;
  letter-spacing: -1rpx;
}
.hl {
  background: #ffd400;
  padding: 0 10rpx;
  border-radius: 6rpx;
}
.subline {
  margin-top: 20rpx;
  color: #8a8a8a;
  font-size: 26rpx;
}

.stats {
  display: flex;
  background: #111;
  margin: 0 24rpx;
  padding: 32rpx 24rpx;
  border-radius: 24rpx;
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.num {
  color: #ffd400;
  font-size: 46rpx;
  font-weight: 800;
  line-height: 1.2;
}
.unit {
  color: #c9c9c9;
  font-size: 21rpx;
}

.primary {
  margin: 24rpx;
  background: #ffd400;
  border-radius: 24rpx;
  padding: 34rpx 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.primary-title {
  font-size: 36rpx;
  font-weight: 800;
}
.primary-desc {
  margin-top: 6rpx;
  font-size: 24rpx;
  color: #5c4d00;
}
.arrow {
  font-size: 44rpx;
  font-weight: 700;
}

.grid {
  display: flex;
  gap: 20rpx;
  margin: 0 24rpx;
}
.tile {
  flex: 1;
  background: #fff;
  border-radius: 24rpx;
  padding: 28rpx;
}
.tile-icon {
  font-size: 44rpx;
}
.tile-title {
  margin-top: 16rpx;
  font-size: 32rpx;
  font-weight: 700;
}
.tile-desc {
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #8a8a8a;
}

.step {
  display: flex;
  gap: 20rpx;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f2f2f2;
}
.step:last-child {
  border-bottom: 0;
}
.step-no {
  color: #ffd400;
  font-size: 30rpx;
  font-weight: 800;
  -webkit-text-stroke: 1rpx #111;
}
.step-t {
  font-size: 28rpx;
  font-weight: 600;
}
.step-d {
  font-size: 23rpx;
  color: #8a8a8a;
}
</style>
