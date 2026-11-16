/**
 * 语音播报工具：
 * 1. 后端已预生成音频（/audio/xxx.mp3）→ 用 innerAudioContext 播放，音质稳定；
 * 2. 没有音频、但在浏览器/H5 → 用 Web Speech API 现场朗读；
 * 3. 都不支持（部分 App 容器）→ 返回 false，由页面降级成文字。
 */

let audioCtx = null;
let onEndHandler = null;

export const speechSupported = (() => {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  } catch (e) {
    return false;
  }
})();

export function playAudio(url, { onEnd } = {}) {
  stopAudio();
  return new Promise((resolve, reject) => {
    try {
      audioCtx = uni.createInnerAudioContext();
      audioCtx.src = url;
      audioCtx.autoplay = true;
      onEndHandler = onEnd || null;
      audioCtx.onEnded(() => {
        onEndHandler && onEndHandler();
        resolve(true);
      });
      audioCtx.onError((err) => {
        reject(err);
      });
      audioCtx.play();
    } catch (err) {
      reject(err);
    }
  });
}

export function stopAudio() {
  if (audioCtx) {
    try {
      audioCtx.stop();
      audioCtx.destroy();
    } catch (e) {
      /* 忽略重复销毁 */
    }
    audioCtx = null;
  }
}

export function speak(text, { onEnd } = {}) {
  if (!speechSupported || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new window.SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 0.95;
    utter.pitch = 1;
    utter.onend = () => onEnd && onEnd();
    window.speechSynthesis.speak(utter);
    return true;
  } catch (e) {
    return false;
  }
}

export function stopSpeak() {
  if (speechSupported) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      /* 忽略 */
    }
  }
}

export function stopAll() {
  stopAudio();
  stopSpeak();
}
