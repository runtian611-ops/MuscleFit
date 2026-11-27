import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { ApiError } from './errors.js';
import { getUserProfile, saveUserProfile, readAll, writeAll } from './storage.js';

/** 本地身份：免登录访客也有一个稳定 userId，用于后续跨设备绑定前先隔离数据 */
export function getOrCreateUserId() {
  const p = getUserProfile() || {};
  if (p.userId) return p.userId;
  const userId = `usr_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
  saveUserProfile({ ...p, userId });
  return userId;
}

/** 账号绑定状态（微信/Apple 暂存为接入骨架） */
function readBindings() {
  return readAll('auth', {});
}

export function getAuthStatus() {
  const userId = getOrCreateUserId();
  const bindings = readBindings();
  return {
    userId,
    mode: bindings.wechat ? 'wechat' : bindings.apple ? 'apple' : 'local',
    wechatConfigured: Boolean(config.auth.wechatAppId && config.auth.wechatSecret),
    appleConfigured: Boolean(config.auth.appleClientId),
    boundAt: bindings.wechat?.boundAt || bindings.apple?.boundAt || null,
  };
}

/**
 * 微信登录 code → session。真实接入：
 * GET https://api.weixin.qq.com/sns/jscode2session?appid=&secret=&js_code=&grant_type=authorization_code
 * 返回 openid/session_key/unionid。未配置 AppID/Secret 时抛 NOT_CONFIGURED。
 */
export async function bindWechat(code) {
  if (!config.auth.wechatAppId || !config.auth.wechatSecret) {
    throw new ApiError(
      'NOT_CONFIGURED',
      '微信登录未配置：请在后端 .env 设置 WECHAT_APPID 与 WECHAT_SECRET 后重启',
    );
  }
  if (!code || typeof code !== 'string') {
    throw new ApiError('INVALID_INPUT', '缺少微信授权 code');
  }

  const params = new URLSearchParams({
    appid: config.auth.wechatAppId,
    secret: config.auth.wechatSecret,
    js_code: code,
    grant_type: 'authorization_code',
  });
  let data;
  try {
    const resp = await fetch(`https://api.weixin.qq.com/sns/jscode2session?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    data = await resp.json();
  } catch {
    throw new ApiError('AI_UPSTREAM_ERROR', '微信登录服务暂时不可用，请稍后重试');
  }
  if (!data.openid) {
    throw new ApiError('INVALID_INPUT', `微信登录失败：${data.errmsg || data.errcode || '未知错误'}`);
  }

  const userId = getOrCreateUserId();
  const bindings = readBindings();
  bindings.wechat = { openid: data.openid, unionid: data.unionid || null, boundAt: new Date().toISOString() };
  writeAll('auth', bindings);
  return { userId, openid: data.openid, unionid: data.unionid || null };
}
