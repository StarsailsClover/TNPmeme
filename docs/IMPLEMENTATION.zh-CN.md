# 实现说明

README 的补充。下面的数字都是在 `dist/` 上量出来的，不是估的。
<!--  GitHub@StarsailsClover -->

## 模块表

| 文件 | 职责 |
|---|---|
| `src/lib/gl.js` | GL 初始化、`progTex`（带贴图三角面）、`makeTexMesh/updateTexMesh`、矩阵与投影 |
| `src/lib/geom.js` | `MeshBuilder`：`box`、`tube`、`disc`、`quad`、`tri` |
| `src/lib/character.js` | 部件表、内核立方体 + 挤出外壳、`makeCharacter`、`charCamera`、`charBBox`、`pivotRot` |
| `src/lib/eyeModel.js` + `eyeScene.js` | 左上解剖图里的 3D 眼球，画到透明离屏画布 |
| `src/lib/eyepair.js` | `buildEyePair` —— 挂在头部下的两片贴图眼睛 |
| `src/lib/skin.js` | `decodeSkin`、`autoDetect`、取样、`patchSkin`、`eraseIris`、`shiftIris` |
| `src/lib/lid.js` | `eyesOf`、`lashStrip`、`lidQuads`、`irisOffsets`、`irisQuads` —— 眼皮/睫毛/虹膜几何 |
| `src/lib/gaze.js` + `eyeTrack.js` | 共享视线轨迹（375 帧参考序列，12.5 秒循环） |
| `src/lib/blink.js` | 眨眼排期，左右眼可错开 |
| `src/lib/slide.js` | 1280×960 合成：三趟渲染、版面、虚线十字、面部放大镜 |
| `src/lib/encode.js` | `VideoFrame(canvas)` → `VideoEncoder` → `mp4-muxer` |
| `src/App.jsx` | 状态、预览循环、导出，以及 `window.__studio` 调试接口 |

## 踩过的坑

**1. WebGL 画布没有绘制缓冲。**
一开始三趟渲染都画完再一次性 blit，结果每次都只拿到最后一趟，还被裁成三份。
修法：每趟渲染后立刻 blit，再 `beginFrame()` 下一趟。

**2. 包围盒投影跨过相机平面。**
相机背后的角点会有 `w < 0`，坐标翻转，框直接炸成负数。修法：只投影若干已知极点，每个场景单独取景。

**3. 虹膜移动留残影。**
原皮肤上的虹膜没擦掉，移动层盖上去就是双影。修法：`eraseIris()` 按行取样眼白，先把原虹膜抹掉再上传。

**4. 右眼虹膜高了一个 texel。**
`patchSkin` 里写了 `stepR = clampUp(step + 1)`，那个 +1 是镜像换算的 off-by-one。
修法：`stepR = stepL`，两眼共用同一个竖直步进。

**5. 放大镜整体偏一格。**
`px()` 没算两块半面板之间 12px 的缝，右眼所有叠加层都左移一格。修法：x 映射里补上 `L.gap`。

## 选区语义

`eye` 是**区域**不是点：`patchSkin` 的所有写入都被裁在这个框里，所以框歪了也污染不到头发。
`iris` 才是移动块。两者都用 64 空间的整数像素。

自动检测把 `max < 96 && max - min < 36` 判为虹膜，然后取最密的一行。
Dissociate 必须手动框：它的眼睛在 `y=13`，而刘海像素同样满足这个判据。

## 编码

| 分辨率 | Codec 串 | 结果 |
|---|---|---|
| ≤ 1280×720 | `avc1.42001f` | 正常 |
| > 1280×720 | `avc1.42001f` | 编码器直接 close |
| > 1280×720 | `avc1.640028` | 正常 |

**瓶颈是编码不是渲染**：1280×960 的 240 帧在无 GPU 机器上要 ~42 秒（编码约 4.5 fps，渲染约 130 fps）。
所以必须有进度反馈，并且要限流编码队列（`encodeQueueSize > 10` 就让出主线程），否则标签页会卡死。
