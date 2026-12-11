# TNPmeme

把一张 Minecraft 皮肤做成 **滑车神经麻痹（trochlear nerve palsy）幻灯片梗图视频**：白底幻灯片、细无衬线字、
眼球解剖示意、面部放大镜、以及一个歪着头、虹膜慢慢漂移的 3D 角色。

Vite + React 18 + WebGL2。几何、光栅化、合成、H.264 编码全部在浏览器里完成，不需要服务器，也不需要 ffmpeg。

> **仅限非商业使用。** 见 [LICENSE](LICENSE)。商业使用需书面授权。

![frame](docs/assets/frame-palsy.png)

**在线演示：** <https://starsails.n0th1n3ssd0ma1n.top/TNPmeme/>

## 快速开始

```bash
npm i
npm run dev            # http://localhost:5173
npm run build          # 产物在 dist/
npm run export         # 无头 Chromium -> out/trochlear_slide.mp4
```

`npm run export` 需要一个 Chromium（在 `scripts/export.mjs` 里改 `executablePath`），并且必须走本地 http：
`file://` 下浏览器会拒绝加载皮肤贴图。

## 默认演示：Dissociate

打开页面直接就是原梗皮肤 `public/dissociate.png`，两只眼的选区写死，因为这张皮肤不符合原版眼位：

| 选区 | 矩形（64×64 纹理坐标） |
|---|---|
| 眼球区域 | `x=8, y=13, w=8, h=2` |
| 虹膜块 | `x=10, y=13, w=1, h=2` |

仍然可以改：输入玩家名、拖入 PNG，或在纹理图上直接拖两个框。

页面里另有 **Lastress** 示例（`public/lastress.png`）。它的眼位与 Dissociate 同构，但红色刘海和
虹膜同色系，旧的纯颜色检测会把整块刘海当成眼睛；现在 `autoDetect` 先找「睫毛线 + 下一行眼白」
的结构，找不到才退回颜色检测，所以载入 Lastress 也会直接得到 `x=8, y=13, w=8, h=2` /
`x=10, y=13, w=1, h=2`。

## 它到底做了什么

1. **解码皮肤** —— 64×32 的旧版皮肤补齐到 64×64。
2. **两个选区** —— *眼球区域* 是重绘裁剪框与眼白取样区；*虹膜块* 才是真正移动的部分。
3. **抹底再合成** —— 原皮肤上的虹膜从底图里擦掉，虹膜单独成一层，移动时不会留下残影。
4. **动起来** —— 30 fps 采样的视线轨迹、带真实 2×1 像素睫毛的眨眼（睫毛向下滑过眼睛）、
   以及不会让取景框漂移的 idle（低头 + 手臂微摆）。
5. **合成出片** —— 1280×960，`VideoFrame(canvas)` → `VideoEncoder` → `mp4-muxer`
   （超过 720p 必须用 `avc1.640028`，Baseline 会直接 close）。

## 控件

| 控件 | 含义 |
|---|---|
| 眼球 / 虹膜矩形 | 在纹理图上拖动重新框选 |
| 虹膜间距锁定 / 可调 | 锁定＝保持皮肤原本间距；可调＝两只虹膜同时外移 `irisGap` texel |
| 厚度 | 角色外层的挤出厚度 |
| Yaw / pitch / roll | 3D 角色的头部姿态 |
| 导出 MP4 / PNG | 8 秒 30 fps，或单帧 |

## 已知限制

- 面板纵向只有约 0.55 texel 余量（虹膜 2 texel、眼窝 2 texel），眼动幅度过大就会被裁。
- 只有一个角色、一套构图：这是梗图生成器，不是动画工具。
- 把眼睛画在完全非标准位置的皮肤仍可能需要手动框选；Lastress / Dissociate 这类 4-texel 眼窝
  已由「睫毛线 + 下一行眼白」的结构检测覆盖。

## 来源

从 [MCCamStudio](https://github.com/StarsailsClover/MCCamStudio) 拆出：同一套渲染器原本为
Minecraft 动画工具开发，这里只保留梗图生成器与默认的 Dissociate 演示预设。

## 致谢

- 代码与渲染：**StarsailsClover / OxygenAI Lab**。
- 默认演示皮肤：*Dissociate*
- Minecraft 是 Mojang 的商标；本仓库不附带任何游戏素材。
