<script>
export default {
  onLaunch() {
    // 应用启动：无需全局初始化，数据为本地 JSON，接口按需请求
  },
};
</script>

<style>
/* 全局设计令牌：白底 + 黑字 + Keep 风格黄，尽量少装饰、靠字重和留白撑版面 */
page {
  --mf-yellow: #ffd400;
  --mf-yellow-soft: #fff8cc;
  --mf-ink: #111111;
  --mf-gray: #8a8a8a;
  --mf-line: #ececec;
  background-color: #f6f6f6;
  color: #111111;
  font-size: 28rpx;
  line-height: 1.6;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.card {
  background: #fff;
  border-radius: 24rpx;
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
  color: #8a8a8a;
  font-size: 24rpx;
  margin-bottom: 20rpx;
}

.muted {
  color: #8a8a8a;
  font-size: 24rpx;
}

.tag {
  display: inline-block;
  padding: 6rpx 16rpx;
  margin: 0 12rpx 12rpx 0;
  border-radius: 8rpx;
  background: #f3f3f3;
  color: #444;
  font-size: 22rpx;
}

.tag--yellow {
  background: #ffd400;
  color: #111;
  font-weight: 600;
}

.pill {
  display: inline-block;
  padding: 10rpx 24rpx;
  border-radius: 999rpx;
  background: #111;
  color: #ffd400;
  font-size: 24rpx;
  font-weight: 600;
}

.disclaimer {
  color: #8a6d00;
  background: #fff8cc;
  border-radius: 16rpx;
  padding: 24rpx;
  font-size: 23rpx;
  line-height: 1.7;
  margin: 24rpx;
}
</style>
