import { fileURLToPath } from 'node:url';

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: num(process.env.PORT, 3000),
  version: '0.1.0',

  dataDir: fileURLToPath(new URL('../../shared/data/', import.meta.url)),
  runtimeDir: fileURLToPath(new URL('../data/', import.meta.url)),

  ai: {
    mock: process.env.AI_MOCK === '1' || !process.env.DEEPSEEK_API_KEY,
    apiKey: process.env.DEEPSEEK_API_KEY || '',
    baseUrl: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
    model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    timeoutMs: num(process.env.AI_TIMEOUT_MS, 20000),
  },

  tts: {
    engine: process.env.TTS_ENGINE || 'edge',
    voice: process.env.TTS_VOICE || 'female',
    dir: fileURLToPath(new URL('../../../assets/audio/', import.meta.url)),
  },

  auth: {
    wechatAppId: process.env.WECHAT_APPID || '',
    wechatSecret: process.env.WECHAT_SECRET || '',
    appleClientId: process.env.APPLE_CLIENT_ID || '',
  },

  payment: {
    wechatPayMchId: process.env.WECHAT_PAY_MCHID || '',
    wechatPayKey: process.env.WECHAT_PAY_KEY || '',
    appleSharedSecret: process.env.APPLE_SHARED_SECRET || '',
    price: num(process.env.PRICE, 68),
    earlyBirdPrice: num(process.env.EARLY_BIRD_PRICE, 39),
    currency: 'CNY',
  },

  planCacheTtlMs: num(process.env.PLAN_CACHE_TTL, 600000),
  rateLimitPerMin: num(process.env.RATE_LIMIT_PER_MIN, 20),
};

/** 启动时打印的安全摘要：绝不输出密钥内容 */
export function describeConfig() {
  return {
    mode: config.ai.mock ? 'mock' : 'ai',
    model: config.ai.mock ? null : config.ai.model,
    aiKeyConfigured: Boolean(config.ai.apiKey),
    wechatConfigured: Boolean(config.auth.wechatAppId && config.auth.wechatSecret),
    appleConfigured: Boolean(config.auth.appleClientId),
    wechatPayConfigured: Boolean(config.payment.wechatPayMchId && config.payment.wechatPayKey),
    applePayConfigured: Boolean(config.payment.appleSharedSecret),
    port: config.port,
    nodeEnv: config.nodeEnv,
  };
}
