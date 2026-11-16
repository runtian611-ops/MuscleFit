"""
批量生成动作播报 mp3（开发期兜底方案）。

用法：
    1) node scripts/tts-texts.mjs      # 生成 assets/audio/_texts.json
    2) python scripts/tts_generate.py  # 生成 assets/audio/{actionId}-female-1.mp3

说明：
- 这里用 Google 翻译的公开朗读接口（无需 key），仅用于开发期让语音功能跑通；
- 商用前建议换成 edge-tts（音色更统一）或自建 TTS，服务端接口无需改动；
- 生成的文件默认被 .gitignore 排除（assets/audio/）。
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, "assets", "audio")
VOICE = os.environ.get("TTS_VOICE", "female")
SPEED = os.environ.get("TTS_SPEED", "1")


def fetch(text: str) -> bytes:
    url = (
        "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=zh-CN&q="
        + urllib.parse.quote(text)
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read()


def main() -> int:
    src = os.path.join(AUDIO, "_texts.json")
    if not os.path.exists(src):
        print("缺少 assets/audio/_texts.json，请先运行 node scripts/tts-texts.mjs")
        return 1
    texts = json.load(open(src, encoding="utf-8"))
    os.makedirs(AUDIO, exist_ok=True)

    ok = 0
    skipped = 0
    failed = []
    for action_id, text in texts.items():
        out = os.path.join(AUDIO, f"{action_id}-{VOICE}-{SPEED}.mp3")
        if os.path.exists(out) and os.path.getsize(out) > 8000:
            skipped += 1
            continue
        for attempt in range(3):
            try:
                data = fetch(text)
                if len(data) < 5000:
                    raise ValueError(f"返回过小：{len(data)} bytes")
                with open(out, "wb") as f:
                    f.write(data)
                ok += 1
                print(f"ok   {action_id}  {len(data) // 1024} KB")
                break
            except Exception as exc:  # noqa: BLE001
                if attempt == 2:
                    failed.append(f"{action_id}: {exc}")
                else:
                    time.sleep(1.5 * (attempt + 1))
        time.sleep(0.35)

    total = sum(
        os.path.getsize(os.path.join(AUDIO, f))
        for f in os.listdir(AUDIO)
        if f.endswith(".mp3")
    )
    print(f"\n完成：新生成 {ok}，已存在 {skipped}，失败 {len(failed)}，合计 {total / 1024 / 1024:.2f} MB")
    for item in failed:
        print("  FAIL", item)
    return 0 if not failed else 2


if __name__ == "__main__":
    sys.exit(main())
