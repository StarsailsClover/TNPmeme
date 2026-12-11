/* 眼位自动检测回归：用合成像素验证三种典型皮肤，不依赖浏览器/图片解码 */
import assert from 'node:assert/strict';
import { autoDetect } from '../src/lib/skin.js';

const W = 64, H = 64;
const make = (fill = [207, 37, 86, 255]) => {
  const b = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) b.set(fill, i * 4);
  return b;
};
const put = (b, x, y, rgba) => b.set(rgba, (y * W + x) * 4);

// Dissociate：y12 睫毛线 + y13 眼白/虹膜，4-texel 眼窝
{
  const b = make();
  for (const x of [9, 10, 13, 14]) put(b, x, 12, [138, 93, 112, 255]);
  put(b, 11, 12, [255, 237, 231, 255]); put(b, 12, 12, [255, 237, 231, 255]);
  put(b, 11, 13, [255, 237, 231, 255]); put(b, 12, 13, [255, 237, 231, 255]);
  put(b, 9, 13, [245, 229, 235, 255]); put(b, 14, 13, [245, 229, 235, 255]);
  put(b, 10, 13, [166, 111, 133, 255]); put(b, 13, 13, [208, 168, 184, 255]);
  assert.deepEqual(autoDetect(b), { eye: { x: 8, y: 13, w: 8, h: 2 }, iris: { x: 10, y: 13, w: 1, h: 2 } });
}

// Lastress：红色刘海与虹膜同色系，旧颜色判据会把整张脸判成眼睛
{
  const b = make();
  for (const x of [9, 10, 13, 14]) put(b, x, 12, [91, 17, 38, 255]);
  put(b, 11, 12, [217, 192, 196, 255]); put(b, 12, 12, [212, 184, 188, 255]);
  put(b, 11, 13, [227, 204, 207, 255]); put(b, 12, 13, [217, 192, 196, 255]);
  put(b, 9, 13, [174, 142, 146, 255]); put(b, 14, 13, [174, 142, 146, 255]);
  put(b, 10, 13, [98, 36, 51, 255]); put(b, 13, 13, [98, 36, 51, 255]);
  assert.deepEqual(autoDetect(b), { eye: { x: 8, y: 13, w: 8, h: 2 }, iris: { x: 10, y: 13, w: 1, h: 2 } });
}

// Steve：没有睫毛线，只有一行亮眼白 + 深色虹膜
{
  const b = make([43, 30, 13, 255]);
  put(b, 9, 12, [255, 255, 255, 255]); put(b, 14, 12, [255, 255, 255, 255]);
  put(b, 10, 12, [82, 61, 137, 255]); put(b, 13, 12, [82, 61, 137, 255]);
  assert.deepEqual(autoDetect(b), { eye: { x: 8, y: 12, w: 8, h: 1 }, iris: { x: 10, y: 12, w: 1, h: 1 } });
}

console.log('eye-detect: 3 pass');
