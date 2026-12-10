# Implementation notes

Companion to the README. Numbers below were measured on `dist/`, not estimated.
<!--  GitHub@StarsailsClover -->

## Module map

| File | Responsibility |
|---|---|
| `src/lib/gl.js` | GL bootstrap, `progTex` (skinned triangles), `makeTexMesh/updateTexMesh`, matrix helpers, `projectPoint` |
| `src/lib/geom.js` | `MeshBuilder`: `box`, `tube`, `disc`, `quad`, `tri` |
| `src/lib/character.js` | Part table (`PARTS`), inner cubes + inflated overlay shell, `makeCharacter(base, thick, only, forceHead)`, `charCamera`, `charBBox`, `pivotRot` |
| `src/lib/eyeModel.js` + `eyeScene.js` | The 3D eyeball used in the top-left diagram, rendered to a transparent offscreen canvas |
| `src/lib/eyepair.js` | `buildEyePair` — the two textured eye planes parented to the head |
| `src/lib/skin.js` | `decodeSkin`, `autoDetect`, `sampleIris/Halves/Sclera/Lid`, `patchSkin`, `eraseIris`, `shiftIris` |
| `src/lib/lid.js` | `eyesOf`, `lashStrip`, `lidQuads`, `irisOffsets`, `irisQuads` — lid/lash/iris geometry |
| `src/lib/gaze.js` + `eyeTrack.js` | Shared gaze trajectory (375-frame reference track, 12.5 s loop) |
| `src/lib/blink.js` | Blink schedule with per-eye delay |
| `src/lib/slide.js` | 1280×960 composition: three passes, layout, dashed crosshairs, face loupe |
| `src/lib/encode.js` | `VideoFrame(canvas)` → `VideoEncoder` → `mp4-muxer` |
| `src/App.jsx` | State, preview loop, export, `window.__studio` debug API |

## The defects that mattered

**1. No drawing buffer on a WebGL canvas.**
Blitting all three scenes at the end returned only the last pass, cropped three ways. Fix: blit right
after each pass, before the next `beginFrame()`.

**2. AABB projection across the camera plane.**
Corners behind the camera produce `w < 0` and flip the box; fix: project a small set of known extreme
points and give each scene its own frame.

**3. Moving the iris left a ghost.**
The original iris stayed in the base texture, so a moving layer on top produced a double image.
Fix: `eraseIris()` repaints the iris cells with the sclera colour sampled per row before the patch
is uploaded.

**4. The right iris drifted one texel up.**
`patchSkin` used `stepR = clampUp(step + 1)`; the +1 came from an off-by-one in the mirror math.
Fix: `stepR = stepL`, both eyes share the same vertical step.

**5. Zoom panel offset by one cell.**
`px()` in the loupe ignored the 12 px gap between the two half-panels, so every overlay on the right
eye sat one cell to the left. Fix: include `L.gap` in the x mapping.

## Selection semantics

`eye` is a *region*, not a point: `patchSkin` clips every write to it, so a sloppy rectangle cannot
corrupt hair. `iris` is the moving block. Both live in 64-space integer pixels.

Auto-detection classifies iris pixels as `max < 96 && max - min < 36`, then takes the densest row.
Dissociate needs a manual box because its eyes sit at `y=13` and the fringe shares the same predicate.

## Encoding

| Resolution | Codec string | Result |
|---|---|---|
| ≤ 1280×720 | `avc1.42001f` | ok |
| > 1280×720 | `avc1.42001f` | encoder closes |
| > 1280×720 | `avc1.640028` | ok |

Encode is the bottleneck, not rendering: 240 frames at 1280×960 take ~42 s on a GPU-less host
(≈4.5 fps encode vs ≈130 fps draw). Progress must be surfaced; the encoder queue has to be throttled
(`encodeQueueSize > 10` → yield) or the tab stalls.
