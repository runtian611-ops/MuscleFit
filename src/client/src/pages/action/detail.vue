<template>
  <view class="page" v-if="action">
    <ActionMedia :action-id="action.id" :category="action.category" />

    <view class="head anim-fade-up">
      <view class="title">{{ action.nameCn }}</view>
      <view class="en">{{ action.nameEn }}</view>
      <view class="meta">
        <view class="meta-item">
          <text class="meta-num">{{ action.defaultSets }}</text>
          <text class="meta-label">组</text>
        </view>
        <view class="meta-item">
          <text class="meta-num">{{ action.category === 'stretch' ? action.defaultDurationSec : action.defaultReps }}</text>
          <text class="meta-label">{{ action.category === 'stretch' ? '秒' : '次' }}</text>
        </view>
        <view class="meta-item">
          <text class="meta-num">{{ action.restSec }}</text>
          <text class="meta-label">秒休息</text>
        </view>
      </view>
      <view class="chips">
        <text class="chip">{{ equipmentLabel[action.equipment] }}</text>
        <text class="chip">难度 {{ diffDots(action.difficulty) }}</text>
        <text class="chip" v-for="id in action.primaryMuscles" :key="id">{{ muscleName(id) }}</text>
      </view>
    </view>

    <view class="oneliner anim-pop" style="animation-delay: 0.05s">
      <text class="oneliner-tag">记住这句</text>
      <text class="oneliner-text">{{ oneLiner }}</text>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.08s" v-if="action.setup">
      <view class="section-title">先摆好</view>
      <view class="drive">{{ action.setup }}</view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.1s">
      <view class="section-title">分步做对</view>
      <view class="section-sub">按顺序做，不要跳步</view>
      <view v-for="(cue, i) in action.cues" :key="i" class="step">
        <text class="step-no">{{ i + 1 }}</text>
        <text class="step-text">{{ cue }}</text>
      </view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.15s">
      <view class="section-title">发力就一句话</view>
      <view class="drive">{{ driveText }}</view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.18s" v-if="action.feel">
      <view class="section-title">该有的感受</view>
      <view class="drive">{{ action.feel }}</view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.2s">
      <view class="section-title">最容易做错</view>
      <view v-for="(m, i) in action.mistakes" :key="i" class="mistake">
        <text class="x">×</text>
        <text>{{ m }}</text>
      </view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.23s" v-if="action.checkpoints && action.checkpoints.length">
      <view class="section-title">自检一下</view>
      <view v-for="(c, i) in action.checkpoints" :key="i" class="chk">
        <text class="chk-no">{{ i + 1 }}</text>
        <text class="chk-text">{{ c }}</text>
      </view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.25s" v-if="action.contraindications && action.contraindications.length">
      <view class="section-title">先看禁忌</view>
      <view v-for="(c, i) in action.contraindications" :key="i" class="caution">· {{ c }}</view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.3s" v-if="relatedStretches.length">
      <view class="section-title">练完拉伸</view>
      <view v-for="s in relatedStretches" :key="s.id" class="row" @click="openAction(s.id)">
        <text class="row-name">{{ s.nameCn }}</text>
        <text class="row-time">{{ s.defaultDurationSec }} 秒</text>
        <text class="row-arrow">›</text>
      </view>
    </view>

    <view class="card anim-fade-up" style="animation-delay: 0.33s" v-if="action.ladderId">
      <view class="section-title">进阶路线</view>
      <view class="section-sub">同一动作的简单 → 更难版本，练到位再往上走</view>
      <view v-if="prevAction" class="row" @click="openAction(prevAction.id)">
        <text class="ladder-tag down">更简单</text>
        <text class="row-name">{{ prevAction.nameCn }}</text>
        <text class="row-arrow">›</text>
      </view>
      <view class="ladder-now">
        <text class="ladder-tag now">现在</text>
        <text class="row-name">{{ action.nameCn }} · 第 {{ action.level }} 级</text>
      </view>
      <view v-if="nextAction" class="row" @click="openAction(nextAction.id)">
        <text class="ladder-tag up">更难</text>
        <text class="row-name">{{ nextAction.nameCn }}</text>
        <text class="row-arrow">›</text>
      </view>
      <view v-if="action.unlock" class="unlock">
        <text class="unlock-label">练到什么程度进阶</text>
        <text class="unlock-text">{{ action.unlock }}</text>
      </view>
      <view class="unlock">
        <text class="unlock-label">这一级算达标</text>
        <text class="unlock-text">{{ action.expected }}</text>
      </view>
    </view>

    <view class="disclaimer">动作出现刺痛、麻木或头晕请立即停止；有伤病人群请遵医嘱。</view>

    <view class="bottom-space" />
    <view class="playbar" :class="{ playing }" @click="toggleSpeak">
      <text class="play-icon">{{ playing ? '■' : '▶' }}</text>
      <text class="play-text">{{ playing ? '停止播报' : '播报动作要领' }}</text>
      <text class="play-sub">{{ playing ? '正在播报…' : '边看边听' }}</text>
    </view>
  </view>

  <view v-else class="empty">
    <text>动作不存在：{{ actionId }}</text>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad, onUnload } from '@dcloudio/uni-app';
import ActionMedia from '@/components/ActionMedia.vue';
import { actionById, muscleById, equipmentLabel } from '@/data/index.js';
import { api, assetUrl } from '@/api/index.js';
import { playAudio, speak, stopAll } from '@/utils/speech.js';

const actionId = ref('');
const playing = ref(false);
const action = computed(() => (actionId.value ? actionById[actionId.value] : null));

const oneLiner = computed(() => {
  if (!action.value) return '';
  const first = action.value.cues?.[0] || '';
  const short = first.length > 28 ? `${first.slice(0, 26)}…` : first;
  return `${action.value.nameCn}：${short}`;
});

const relatedStretches = computed(() => {
  if (!action.value) return [];
  return (action.value.stretchIds || []).map((id) => actionById[id]).filter(Boolean);
});

const prevAction = computed(() => (action.value?.prevId ? actionById[action.value.prevId] : null));
const nextAction = computed(() => (action.value?.nextId ? actionById[action.value.nextId] : null));

const driveText = computed(() => {
  const dp = action.value?.drivePoints;
  if (!dp) return '';
  return (Array.isArray(dp) ? dp : [dp]).filter(Boolean).join('；');
});

function muscleName(id) {
  return muscleById[id]?.nameCn || id;
}

function diffDots(d) {
  const n = Math.max(0, Math.min(3, Number(d) || 1));
  return '●'.repeat(n) + '○'.repeat(3 - n);
}

function openAction(id) {
  uni.navigateTo({ url: `/pages/action/detail?id=${id}` });
}

function toggleSpeak() {
  if (playing.value) {
    stopAll();
    playing.value = false;
    return;
  }
  speakAction();
}

async function speakAction() {
  const a = action.value;
  if (!a) return;
  const localText = [a.cues?.[0], (Array.isArray(a.drivePoints) ? a.drivePoints[0] : a.drivePoints)].filter(Boolean).join('。');
  playing.value = true;
  try {
    const data = await api.tts(a.id);
    const text = data.text || localText;
    if (data.audioUrl) {
      await playAudio(assetUrl(data.audioUrl), {
        onEnd: () => {
          playing.value = false;
        },
      });
      return;
    }
    if (speak(text, { onEnd: () => { playing.value = false; } })) return;
    playing.value = false;
    uni.showModal({ title: '动作要领', content: text, showCancel: false, confirmText: '知道了' });
  } catch (e) {
    // 后端未启动或网络异常：能用浏览器语音就用，否则退化为文字
    if (speak(localText, { onEnd: () => { playing.value = false; } })) return;
    playing.value = false;
    uni.showModal({
      title: '动作要领',
      content: `${localText}\n\n（当前环境不支持语音播报，先看文字版）`,
      showCancel: false,
      confirmText: '知道了',
    });
  }
}

onLoad((options) => {
  actionId.value = options?.id || '';
  if (action.value) uni.setNavigationBarTitle({ title: action.value.nameCn });
});

onUnload(() => {
  stopAll();
  playing.value = false;
});
</script>

<style scoped>
.page {
  padding-bottom: 40rpx;
}
.head {
  background: #fff;
  padding: 28rpx 32rpx 32rpx;
}
.title {
  font-size: 52rpx;
  font-weight: 800;
  letter-spacing: -0.5rpx;
}
.en {
  color: #b0b0b0;
  font-size: 23rpx;
  margin-top: 4rpx;
}
.meta {
  display: flex;
  gap: 16rpx;
  margin-top: 26rpx;
}
.meta-item {
  flex: 1;
  background: #f7f7f7;
  border-radius: 16rpx;
  padding: 18rpx 0;
  text-align: center;
}
.meta-num {
  font-size: 40rpx;
  font-weight: 800;
}
.meta-label {
  margin-left: 6rpx;
  font-size: 21rpx;
  color: #8a8a8a;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 22rpx;
}
.chip {
  padding: 6rpx 18rpx;
  border-radius: 8rpx;
  background: #f3f3f3;
  color: #444;
  font-size: 22rpx;
}

.oneliner {
  margin: 24rpx;
  background: #ffd400;
  border-radius: 24rpx;
  padding: 26rpx 28rpx;
}
.oneliner-tag {
  display: block;
  font-size: 21rpx;
  font-weight: 700;
  color: #7a6500;
  margin-bottom: 6rpx;
}
.oneliner-text {
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.55;
  color: #111;
}

.step {
  display: flex;
  align-items: flex-start;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f3f3f3;
}
.step:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.step-no {
  width: 52rpx;
  height: 52rpx;
  line-height: 52rpx;
  text-align: center;
  border-radius: 50%;
  background: #111;
  color: #ffd400;
  font-size: 26rpx;
  font-weight: 800;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.step-text {
  flex: 1;
  font-size: 30rpx;
  line-height: 1.6;
  color: #222;
}

.drive {
  font-size: 29rpx;
  line-height: 1.7;
  color: #222;
}
.mistake {
  display: flex;
  gap: 12rpx;
  font-size: 27rpx;
  color: #c0271c;
  line-height: 1.8;
}
.x {
  font-weight: 800;
}
.chk {
  display: flex;
  align-items: flex-start;
  padding: 18rpx 0;
  border-bottom: 1rpx solid #f3f3f3;
}
.chk:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.chk-no {
  width: 44rpx;
  height: 44rpx;
  line-height: 44rpx;
  text-align: center;
  border-radius: 50%;
  background: #fff8cc;
  color: #7a6500;
  font-size: 24rpx;
  font-weight: 800;
  margin-right: 16rpx;
  flex-shrink: 0;
}
.chk-text {
  flex: 1;
  font-size: 27rpx;
  line-height: 1.65;
  color: #222;
}
.caution {
  font-size: 26rpx;
  color: #8a6d00;
  line-height: 1.8;
}

.row {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f3f3f3;
}
.row:last-child {
  border-bottom: 0;
}
.row-name {
  flex: 1;
  font-size: 28rpx;
  font-weight: 600;
}
.row-time {
  color: #8a8a8a;
  font-size: 23rpx;
  margin-right: 12rpx;
}
.row-arrow {
  color: #c9c9c9;
  font-size: 34rpx;
}

.bottom-space {
  height: 130rpx;
}
.playbar {
  position: fixed;
  left: 24rpx;
  right: 24rpx;
  bottom: 28rpx;
  height: 96rpx;
  background: #111;
  border-radius: 999rpx;
  display: flex;
  align-items: center;
  padding: 0 34rpx;
}
.play-icon {
  color: #ffd400;
  font-size: 26rpx;
  margin-right: 16rpx;
}
.play-text {
  color: #fff;
  font-size: 29rpx;
  font-weight: 700;
}
.play-sub {
  margin-left: auto;
  color: #9a9a9a;
  font-size: 22rpx;
}
.playbar.playing {
  background: #ffd400;
}
.playbar.playing .play-icon,
.playbar.playing .play-text {
  color: #111;
}
.playbar.playing .play-sub {
  color: #6b5b00;
}
.ladder-tag {
  flex-shrink: 0;
  margin-right: 16rpx;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
  font-size: 20rpx;
  font-weight: 700;
}
.ladder-tag.down { background: #eef6ee; color: #46a758; }
.ladder-tag.up { background: #fff1f0; color: #e5484d; }
.ladder-tag.now { background: #fff8cc; color: #7a6500; }
.ladder-now {
  display: flex;
  align-items: center;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f3f3f3;
}
.unlock {
  margin-top: 18rpx;
  background: #fafafa;
  border-radius: 14rpx;
  padding: 18rpx 20rpx;
}
.unlock-label {
  display: block;
  font-size: 20rpx;
  color: #8a8a8a;
  margin-bottom: 6rpx;
}
.unlock-text {
  font-size: 25rpx;
  color: #333;
  line-height: 1.6;
}

.empty {
  padding: 120rpx 40rpx;
  text-align: center;
  color: #8a8a8a;
}
</style>
