import { ApiError } from './errors.js';
import { config } from '../config.js';

/** 调用 DeepSeek Chat Completions，返回解析后的 JSON 对象 */
export async function chatJson(messages, { timeoutMs = config.ai.timeoutMs } = {}) {
  if (!config.ai.apiKey) throw new ApiError('AI_UPSTREAM_ERROR', '未配置 DEEPSEEK_API_KEY');

  let res;
  try {
    res = await fetch(`${config.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.model,
        messages,
        temperature: 0.4,
        max_tokens: 2000,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new ApiError('AI_TIMEOUT', `模型响应超过 ${timeoutMs}ms`);
    }
    throw new ApiError('AI_UPSTREAM_ERROR', `模型请求失败：${err?.message || 'unknown'}`);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new ApiError('AI_UPSTREAM_ERROR', `模型返回 ${res.status}`, { status: res.status, body: text.slice(0, 200) });
  }

  const body = await res.json();
  const raw = body?.choices?.[0]?.message?.content;
  if (!raw) throw new ApiError('AI_UPSTREAM_ERROR', '模型返回内容为空');

  try {
    return JSON.parse(String(raw).replace(/^```(?:json)?/i, '').replace(/```$/, '').trim());
  } catch {
    throw new ApiError('AI_UPSTREAM_ERROR', '模型返回的不是合法 JSON');
  }
}
