import { Router } from 'express';
import { ApiError } from '../lib/errors.js';
import { ok } from '../lib/response.js';
import { getOrCreateUserId } from '../lib/auth.js';
import { getEntitlement, createOrder, unlockPro } from '../lib/payment.js';
import { config } from '../config.js';

export const paymentRouter = Router();

// 支付状态：免费/进阶包 + 各渠道是否已配置 + 价格（不含任何密钥）
paymentRouter.get('/payment/status', (req, res) => {
  const userId = getOrCreateUserId();
  const entitlement = getEntitlement(userId);
  return ok(res, {
    ...entitlement,
    wechatPayConfigured: Boolean(config.payment.wechatPayMchId && config.payment.wechatPayKey),
    applePayConfigured: Boolean(config.payment.appleSharedSecret),
  });
});

// 下单（未配置对应渠道 → 503 NOT_CONFIGURED）
paymentRouter.post('/payment/order', (req, res) => {
  const { provider } = req.body || {};
  if (!provider) throw new ApiError('INVALID_INPUT', '缺少 provider（wechat | apple）');
  const userId = getOrCreateUserId();
  const order = createOrder(userId, provider);
  return ok(res, { orderId: order.orderId, amount: order.amount, currency: order.currency, provider });
});

// 支付核销（真实验签/验单上线前补；未配置 → 503）
paymentRouter.post('/payment/verify', (req, res) => {
  const { provider, orderId, price } = req.body || {};
  if (!provider) throw new ApiError('INVALID_INPUT', '缺少 provider');
  const userId = getOrCreateUserId();
  const ent = unlockPro(userId, { provider, orderId, price });
  return ok(res, ent);
});
