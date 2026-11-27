import { API_BASE } from '../config.js';

/** 把服务端返回的相对资源地址（如 /audio/x.mp3）补成可播放的完整地址 */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  // App 端 API_BASE 是绝对地址（如 http://192.168.1.8:3000/api），音频需要拼同源前缀
  const origin = API_BASE.replace(/\/api\/?$/, '');
  return `${origin}${path}`;
}

/** uni.request 的 Promise 封装，统一解包 { ok, data, meta } */
export function request(path, { method = 'GET', data } = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: API_BASE + path,
      method,
      data,
      timeout: 25000,
      success(res) {
        const body = res.data;
        if (res.statusCode >= 200 && res.statusCode < 300 && body?.ok) {
          resolve(body.data);
        } else {
          reject(new Error(body?.error?.message || `请求失败（HTTP ${res.statusCode}）`));
        }
      },
      fail(err) {
        reject(new Error(err?.errMsg || '网络异常'));
      },
    });
  });
}

/** 需要读取 meta（如计划来源 ai/template）时使用 */
export function requestEnvelope(path, { method = 'GET', data } = {}) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: API_BASE + path,
      method,
      data,
      timeout: 30000,
      success(res) {
        const body = res.data;
        if (res.statusCode >= 200 && res.statusCode < 300 && body?.ok) {
          resolve({ data: body.data, meta: body.meta || {} });
        } else {
          reject(new Error(body?.error?.message || `请求失败（HTTP ${res.statusCode}）`));
        }
      },
      fail(err) {
        reject(new Error(err?.errMsg || '网络异常'));
      },
    });
  });
}

export const api = {
  health: () => request('/health'),
  muscles: () => request('/muscles'),
  muscle: (id) => request(`/muscles/${id}`),
  actions: (query = '') => request(`/actions${query}`),
  action: (id) => request(`/actions/${id}`),
  tts: (actionId, voice = 'female') => request(`/tts?actionId=${actionId}&voice=${voice}`),
  getProfile: () => request('/user/profile'),
  saveProfile: (profile) => request('/user/profile', { method: 'PUT', data: { profile } }),
  generatePlan: async (profile) => {
    const { data, meta } = await requestEnvelope('/plan/generate', {
      method: 'POST',
      data: profile ? { profile } : {},
    });
    return { plan: data, meta };
  },
  adjustPlan: (planId, dayOfWeek) => request('/plan/adjust', { method: 'POST', data: { planId, dayOfWeek } }),
  getPlan: (planId) => request(`/plan/${planId}`),
  buildCycle: (planId, opts = {}) => request('/plan/cycle', { method: 'POST', data: { planId, ...opts } }),
  authStatus: () => request('/auth/status'),
  bindWechat: (code) => request('/auth/bind-wechat', { method: 'POST', data: { code } }),
  logWorkout: (entry) => request('/workout/log', { method: 'POST', data: entry }),
  workoutStats: () => request('/workout/stats'),
  workoutLog: (query = '') => request(`/workout/log${query}`),
  paymentStatus: () => request('/payment/status'),
  createOrder: (provider) => request('/payment/order', { method: 'POST', data: { provider } }),
};
