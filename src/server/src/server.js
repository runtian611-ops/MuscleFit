import { createApp } from './app.js';
import { config, describeConfig } from './config.js';
import { assertDataIntegrity, muscles, actions } from './lib/store.js';

const problems = assertDataIntegrity();
if (problems.length) {
  console.error('【数据完整性检查失败】');
  problems.slice(0, 10).forEach((p) => console.error(' -', p));
  process.exit(1);
}

const app = createApp();

const server = app.listen(config.port, () => {
  const info = describeConfig();
  console.log('MuscleFit 服务已启动');
  console.log(`  地址      http://127.0.0.1:${config.port}`);
  console.log(`  模式      ${info.mode}${info.model ? `（${info.model}）` : ''}`);
  console.log(`  密钥      ${info.aiKeyConfigured ? '已配置' : '未配置（走 Mock）'}`);
  console.log(`  数据      ${muscles.length} 肌群 / ${actions.length} 动作`);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
  });
}
