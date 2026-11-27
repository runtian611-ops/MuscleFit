<template>
  <text class="mf-count num-tabular">{{ display }}</text>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';

const props = defineProps({
  end: { type: Number, default: 0 },
  duration: { type: Number, default: 800 },
});

const display = ref(0);
let raf = null;
let timer = null;

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

function start() {
  const startAt = Date.now();
  const from = display.value;
  const to = props.end;
  if (from === to) {
    display.value = to;
    return;
  }
  const step = () => {
    const t = Math.min(1, (Date.now() - startAt) / props.duration);
    display.value = Math.round(from + (to - from) * easeOut(t));
    if (t < 1) schedule();
  };
  const schedule = () => {
    // 小程序无 rAF，用 setTimeout 兜底（约 16ms 一帧）
    if (typeof requestAnimationFrame === 'function') {
      raf = requestAnimationFrame(step);
    } else {
      timer = setTimeout(step, 16);
    }
  };
  schedule();
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  if (timer) clearTimeout(timer);
  raf = null;
  timer = null;
}

onMounted(start);
onBeforeUnmount(stop);
watch(() => props.end, () => start());
</script>
