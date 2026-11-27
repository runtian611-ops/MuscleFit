import { randomUUID } from 'node:crypto';
import { config } from '../config.js';
import { ApiError } from './errors.js';
import { readAll, writeAll } from './storage.js';

export const TIER = { FREE: 'free', PRO: 'pro' };

/** 一次性买断进阶包：标准价 + 早鸟价（来源 docs/09 §4 定价） */
export function priceInfo() {
  return {
    price: config.payment.price,
    earlyBirdPrice: config.payment.earlyBirdPrice,
    currency: config.payment.currency,
    oneTime: true,
  };
}

export function getEntitlement(userId) {
  const all = readAll('entitlements', {});
  const e = all[userId];
  if (e?.tier === TIER.PRO) {
    return { tier: TIER.PRO, unlocked: true, ...priceInfo(), ...e };
  }
  return { tier: TIER.FREE, unlocked: false, ...priceInfo() };
}

/** 生成订单并落盘（未支付状态）。provider: wechat | apple */
export function createOrder(userId, provider) {
  if (!['wechat', 'apple'].includes(provider)) {
    throw new ApiError('INVALID_INPUT', `不支持的支付方式：${provider}`);
  }
  const configured =
    provider === 'wechat'
      ? Boolean(config.payment.wechatPayMchId && config.payment.wechatPayKey)
      : Boolean(config.payment.appleSharedSecret);
  if (!configured) {
    throw new ApiError(
      'NOT_CONFIGURED',
      provider === 'wechat' ? '微信支付未配置（需商户号与密钥）' : 'Apple 内购未配置（需共享密钥）',
    );
  }

  const order = {
    orderId: `ord_${Date.now().toString(36)}${randomUUID().slice(0, 6)}`,
    userId,
    provider,
    tier: TIER.PRO,
    amount: config.payment.price,
    currency: config.payment.currency,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  const orders = readAll('orders', {});
  orders[order.orderId] = order;
  writeAll('orders', orders);
  return order;
}

/**
 * 核销支付并开通进阶包。
 * - wechat：真实实现需微信支付 v3 下单 + 回调验签（此处仅校验配置并落开通记录，验签逻辑上线前补）。
 * - apple：真实实现需调 App Store verifyReceipt（此处仅校验配置并落开通记录）。
 * 配置缺失一律 NOT_CONFIGURED，绝不伪造开通。
 */
export function unlockPro(userId, { provider, orderId, price } = {}) {
  const configured =
    provider === 'apple'
      ? Boolean(config.payment.appleSharedSecret)
      : Boolean(config.payment.wechatPayMchId && config.payment.wechatPayKey);
  if (!configured) {
    throw new ApiError('NOT_CONFIGURED', '支付尚未配置，无法开通');
  }

  const ent = {
    tier: TIER.PRO,
    unlocked: true,
    provider: provider || 'wechat',
    orderId: orderId || null,
    price: price || config.payment.price,
    purchasedAt: new Date().toISOString(),
  };
  const all = readAll('entitlements', {});
  all[userId] = ent;
  writeAll('entitlements', all);

  if (orderId) {
    const orders = readAll('orders', {});
    if (orders[orderId]) {
      orders[orderId].status = 'paid';
      orders[orderId].paidAt = ent.purchasedAt;
      writeAll('orders', orders);
    }
  }
  return ent;
}
