/**
 * 语音播报文本生成（docs/action_library.md §5.1）
 * 结构：动作名 + 第一条要领 + 发力要点 + 注意事项；目标 60–90 字。
 * 生成后由 TOKEN 缓存，不写入数据文件。
 */
const MAX_LEN = 90;

function clip(text, max) {
  if (!text) return '';
  const t = String(text).trim().replace(/。$/, '');
  return t.length <= max ? t : `${t.slice(0, max)}…`;
}

export function buildTtsText(action) {
  if (!action) return '';
  const name = action.category === 'stretch' ? `现在做拉伸：${action.nameCn}` : `准备做${action.nameCn}`;
  const cue1 = clip(action.cues?.[0], 40);
  const cue2 = clip(action.cues?.[1], 34);
  const drive = clip(action.drivePoints?.[0], 30);
  const warn = clip(action.mistakes?.[0], 22);

  // 先拼核心三段；不足 55 字时补第二条要领，避免播报过短
  let parts = [name, cue1, drive, warn ? `注意${warn}` : ''];
  let text = parts.filter(Boolean).join('。') + '。';
  if (text.length < 55 && cue2) {
    text = [name, cue1, cue2, drive, warn ? `注意${warn}` : ''].filter(Boolean).join('。') + '。';
  }
  if (text.length > MAX_LEN) {
    text = `${name}。${clip(cue1, 28)}。${warn ? `注意${clip(warn, 18)}。` : ''}`;
  }
  return text;
}
