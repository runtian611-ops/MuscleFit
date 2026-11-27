<script>
export default {
  onLaunch() {
    // 应用启动：无需全局初始化，数据为本地 JSON，接口按需请求
  },
};
</script>

<style>
/* ===================================================================
 * MuscleFit 全局设计令牌 v2（Keep 风黑黄 + 中性灰）
 * 原则：白底 + 黑字 + 黄色强调，靠字重与留白撑版面，不做多层阴影
 * =================================================================== */
page {
  /* 色板 */
  --mf-yellow: #ffd400;
  --mf-yellow-soft: #fff8cc;
  --mf-ink: #111111;
  --mf-gray: #8a8a8a;
  --mf-line: #ececec;
  --mf-bg: #f6f6f6;
  --mf-danger: #e5484d;
  --mf-ok: #46a758;

  /* 圆角 */
  --mf-r-card: 24rpx;
  --mf-r-btn: 16rpx;
  --mf-r-tag: 8rpx;
  --mf-r-pill: 999rpx;

  /* 阴影（仅一级） */
  --mf-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.06);

  /* 动效 */
  --mf-dur: 0.2s;
  --mf-ease: ease;

  background-color: var(--mf-bg);
  color: var(--mf-ink);
  font-size: 28rpx;
  line-height: 1.6;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC',
    'Microsoft YaHei', sans-serif;
}

/* ============ 卡片与文本 ============ */
.card {
  background: #fff;
  border-radius: var(--mf-r-card);
  padding: 32rpx;
  margin: 24rpx;
}

.section-title {
  font-size: 34rpx;
  font-weight: 800;
  letter-spacing: 0.5rpx;
  margin-bottom: 8rpx;
}

.section-sub {
  color: var(--mf-gray);
  font-size: 24rpx;
  margin-bottom: 20rpx;
}

.muted {
  color: var(--mf-gray);
  font-size: 24rpx;
}

/* ============ 标签 ============ */
.tag {
  display: inline-block;
  padding: 6rpx 16rpx;
  margin: 0 12rpx 12rpx 0;
  border-radius: var(--mf-r-tag);
  background: #f3f3f3;
  color: #444;
  font-size: 22rpx;
}

.tag--yellow {
  background: var(--mf-yellow);
  color: var(--mf-ink);
  font-weight: 600;
}

.pill {
  display: inline-block;
  padding: 10rpx 24rpx;
  border-radius: var(--mf-r-pill);
  background: var(--mf-ink);
  color: var(--mf-yellow);
  font-size: 24rpx;
  font-weight: 600;
}

.disclaimer {
  color: #8a6d00;
  background: var(--mf-yellow-soft);
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 23rpx;
  line-height: 1.7;
  margin: 24rpx;
}

/* ============ 数字等宽 ============ */
.num-tabular {
  font-variant-numeric: tabular-nums;
}

/* ===================================================================
 * 动效基建：只做「进入」，不做「退出」（退出动画小程序需额外 JS，先不做）
 * 用法：<view class="anim-fade-up">…</view>，延迟用 style="animation-delay: .1s"
 * =================================================================== */
@keyframes mf-fade-up {
  from { opacity: 0; transform: translateY(24rpx); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes mf-fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes mf-pop {
  from { opacity: 0; transform: scale(0.94); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes mf-slide-in {
  from { opacity: 0; transform: translateX(24rpx); }
  to   { opacity: 1; transform: translateX(0); }
}
@keyframes mf-shimmer {
  0%   { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@keyframes mf-pulse {
  0%, 100% { transform: scale(1); }
  50%      { transform: scale(1.06); }
}

.anim-fade-up  { animation: mf-fade-up 0.4s var(--mf-ease) both; }
.anim-fade-in  { animation: mf-fade-in 0.3s var(--mf-ease) both; }
.anim-pop      { animation: mf-pop 0.25s var(--mf-ease) both; }
.anim-slide-in { animation: mf-slide-in 0.3s var(--mf-ease) both; }

/* 骨架屏扫光：配合 background-size:200% 使用 */
.skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #fafafa 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: mf-shimmer 1.4s linear infinite;
}
</style>
