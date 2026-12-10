# TNPmeme

Turn a Minecraft skin into a **trochlear-nerve-palsy slide meme**: white slide, light sans-serif type,
an anatomical eyeball diagram, a magnified face panel and a 3D character that tilts its head while the
irises drift.

Vite + React 18 + WebGL2. Geometry, rasterisation, compositing and H.264 encoding all happen in the
browser — no server, no ffmpeg.

> **Non-commercial use only.** See [LICENSE](LICENSE). Commercial use requires written permission.

![frame](docs/assets/frame-palsy.png)

**Live demo:** <https://starsails.n0th1n3ssd0ma1n.top/TNPmeme/>

## Quick start

```bash
npm i
npm run dev            # http://localhost:4173
npm run build          # static bundle in dist/
npm run export         # headless Chromium -> out/trochlear_slide.mp4
```

`npm run export` needs a Chromium binary (`executablePath` in `scripts/export.mjs`) and a local HTTP
server: a skin texture loaded from `file://` is blocked by the browser.

## Default demo: Dissociate

The page boots straight into the original meme skin, `public/dissociate.png`, with its eye boxes
hard-coded because that skin does not follow the vanilla eye layout:

| Selection | Rect (64×64 texture space) |
|---|---|
| Eye region | `x=8, y=13, w=8, h=2` |
| Iris block | `x=10, y=13, w=1, h=2` |

Everything is still editable: type a player name, drop a PNG, or drag the two rectangles.

## What it does

1. **Decode the skin** — 64×32 legacy skins are padded to 64×64.
2. **Two selections** — the *eye region* is the repaint clip and the sclera sample; the *iris block* is
   what actually moves.
3. **Erase and re-composite** — the original iris is wiped from the texture, the iris becomes its own
   quad layer, so moving it never leaves a ghost behind.
4. **Animate** — a 12 s gaze track sampled at 30 fps, blink schedule with real 2×1 px lashes that
   slide down over the eye, and an idle pose (head tilt + arm sway) that never shifts the framing.
5. **Composite and encode** — 1280×960, `VideoFrame(canvas)` → `VideoEncoder` → `mp4-muxer`
   (`avc1.640028` above 720p; Baseline dies past 1280×720).

## Controls

| Control | Meaning |
|---|---|
| Eye / iris rectangle | Drag on the texture atlas to re-select |
| Iris spacing lock / adjustable | Lock keeps the gap the skin shipped with; adjustable shifts both irises outward by `irisGap` texels |
| Thickness | Extrusion of the overlay shell |
| Yaw / pitch / roll | Head pose of the 3D character |
| Export MP4 / PNG | 8 s at 30 fps, or a single frame |

## Known limits

- Panel height allows only ~0.55 texel of vertical slack: the iris is 2 texels and the eye socket is
  2 texels, so large gaze amplitudes clip.
- Only one character and one composition; this is a meme generator, not an animation tool.
- Bot skins whose eyes are drawn outside the vanilla box need manual selection (auto-detect will pick
  the fringe instead).

## Origin

Extracted from [MCCamStudio](https://github.com/StarsailsClover/MCCamStudio), where the same renderer
was developed for a Minecraft animation tool. This repo keeps only the meme generator, plus the
default Dissociate demo preset.

## Credits

- Code and rendering: **StarsailsClover / OxygenAI Lab**.
- Default demo skin: *Dissociate*, used with permission of its author for this demo.
- Minecraft is a trademark of Mojang; this project ships no game assets.
