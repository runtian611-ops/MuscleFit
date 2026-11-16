/**
 * 从 MIT 授权的 react-native-body-highlighter 矢量数据生成项目自用的解剖数据。
 *
 * 源文件（原样保存，未修改）：
 *   assets/vendor/bodyFront.ts  https://github.com/HichamELBSI/react-native-body-highlighter
 *   assets/vendor/bodyBack.ts   MIT License, Copyright (c) 2019 Hicham EL BSI
 *
 * 输出：src/client/src/components/anatomy-data.js
 * 运行：node scripts/build-anatomy.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadBody(file) {
  let source = readFileSync(join(root, 'assets', 'vendor', file), 'utf8');
  source = source.replace(/^import[^\n]*\n/gm, '').replace(/export const \w+: BodyPart\[\] =/, 'return');
  // 源文件是纯数据字面量，这里只做求值，不执行任何外部逻辑
  return new Function(source)();
}

function flatten(part) {
  const { left = [], right = [], common = [] } = part.path;
  return [...common, ...left, ...right];
}

function firstOfEachSide(part) {
  return [...(part.path.common || []), ...(part.path.left || []).slice(0, 1), ...(part.path.right || []).slice(0, 1)];
}

function restOfSides(part) {
  return [...(part.path.left || []).slice(1), ...(part.path.right || []).slice(1)];
}

const front = loadBody('bodyFront.ts');
const back = loadBody('bodyBack.ts');

const bySlug = (list) => Object.fromEntries(list.map((p) => [p.slug, p]));

const F = bySlug(front);
const B = bySlug(back);

/** 保留整幅身体作为灰色底图，避免只显示肌肉块时出现断肢 */
function baseBody(parts) {
  return parts.flatMap((p) => flatten(p));
}

const anatomy = {
  license: {
    source: 'react-native-body-highlighter',
    url: 'https://github.com/HichamELBSI/react-native-body-highlighter',
    license: 'MIT',
    copyright: 'Copyright (c) 2019 Hicham EL BSI',
  },
  front: {
    viewBox: '0 0 724 1440',
    aspect: 724 / 1440,
    body: baseBody(front),
    muscles: {
      'pectoralis-major': flatten(F.chest),
      'rectus-abdominis': flatten(F.abs),
      'external-oblique': flatten(F.obliques),
      'biceps-brachii': flatten(F.biceps),
      quadriceps: flatten(F.quadriceps),
      deltoid: flatten(F.deltoids),
      trapezius: flatten(F.neck), // 正面颈部上缘，作为斜方肌上束示意
    },
  },
  back: {
    viewBox: '700 0 744 1440',
    aspect: 744 / 1440,
    body: baseBody(back),
    muscles: {
      'rhomboids': firstOfEachSide(B['upper-back']),
      'latissimus-dorsi': restOfSides(B['upper-back']),
      trapezius: flatten(B.trapezius),
      'erector-spinae': flatten(B['lower-back']),
      'triceps-brachii': flatten(B.triceps),
      'gluteus-medius': firstOfEachSide(B.gluteal),
      'gluteus-maximus': restOfSides(B.gluteal),
      hamstrings: flatten(B.hamstring),
      'gastrocnemius-soleus': flatten(B.calves),
      deltoid: flatten(B.deltoids),
    },
  },
};

const counts = {
  front: Object.fromEntries(Object.entries(anatomy.front.muscles).map(([k, v]) => [k, v.length])),
  back: Object.fromEntries(Object.entries(anatomy.back.muscles).map(([k, v]) => [k, v.length])),
};

const banner = `/**
 * 本文件由 scripts/build-anatomy.mjs 自动生成，请勿手改。
 * 数据来源：${anatomy.license.source}（${anatomy.license.license}），${anatomy.license.copyright}
 * 原始文件：assets/vendor/bodyFront.ts、bodyBack.ts
 */
`;
writeFileSync(
  join(root, 'src', 'client', 'src', 'components', 'anatomy-data.js'),
  `${banner}export const ANATOMY = ${JSON.stringify(anatomy, null, 0)};\n`,
  'utf8',
);

console.log('生成 src/client/src/components/anatomy-data.js');
console.log('正面肌群路径数', counts.front);
console.log('背面肌群路径数', counts.back);
