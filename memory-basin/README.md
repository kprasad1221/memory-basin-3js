# Memory Basin · The Stellar Tide Court

A playable study from New Atlantis by Pixel Rhythms Labs. Take the seat between the gold walks. Touch a note and follow its light across the room.

## Play locally

This checkout contains source. The short setup step verifies public dependencies against SHA-256 hashes, synthesizes the 24-second Moon Pool study locally, and renders four compatibility views from the same scene. It requires Node 20 or newer, Python 3.11 or newer, and an OpenGL 3.3 context. Linux uses EGL. No credentials or paid services are involved.

From the root of the fork, using an environment of your choice, run

```sh
cd memory-basin
python -m pip install -r tools/requirements.txt
python tools/prepare.py
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). If the display supports WebGL2 the room is rendered live. The compatibility version uses the rendered views with projected lights and a software depth buffer for the playable glass.

- Press **Play Moon Pool**. Listen through the drum break at 12 seconds. The keys continue. **Open music** picks an audio file on your device. Playback, analysis and echoes stay in your browser.
- Press **N** in silence. Hold the water for about eight seconds to raise the Bell Vault and its school. Sweep left to darken the recording, right to reopen it and away from you to send it into delay. Release to hear the returns. **Loop gesture** repeats the hand movement over new music.
- **Explore court** moves from the basin to the inner pool. Use **1**, **2**, **3** for Court, Waterline and Vault. Drag to turn your head. **Esc** returns to the instrument. The focus icon brings the camera close to the glass.
- **Visual voices** isolates the pressure, contour and reflection contributions. **Particles** removes the moving flecks while the hardware keeps catching the light. The local version estimates parts from a stereo mix. A mixed track cannot isolate the original stems.

## What runs where

| Source | Job |
| --- | --- |
| [cut-stone.mjs](dist/src/ritual/cut-stone.mjs) | Builds indexed stonework, mouldings, twelve gold paths, six tensioned glass fans and a twelve-leaf vault. Each path carries a distance coordinate. |
| [chamber.mjs](dist/src/ritual/chamber.mjs) | Places the vessel on a plinth, reflects the room through a second perspective camera and returns barycentric coordinates when you touch the moving surface. |
| [light.mjs](dist/src/ritual/light.mjs) | Shades wet stone, bronze, glass, the displaced pool, iridescent bands and the celestial canopy. The Bell Vault retains the original mapped inlay. |
| [resonance.mjs](dist/src/resonance.mjs) and [constellation.mjs](dist/src/ritual/constellation.mjs) | A hand strike or detected attack writes a lane. Gold crosses in 480 ms. After 1¼ beats a reply moves up the corresponding glass for 840 ms. A separate envelope draws turquoise beads around the instrument. |
| [field.mjs](dist/src/field.mjs), [ink.mjs](dist/src/ink.mjs) and [threads.mjs](dist/src/threads.mjs) | A 112 × 112 pressure grid, 144 × 144 signed relief and 1,250 stable sample sites retain a shape after its source falls away. |
| [prepare.py](tools/prepare.py) | Builds local assets. The runtime has no external asset requests. |

The studio edition uses a separate recording and per-stem analysis. This public edition has an original synthesized rehearsal, the seven-note glass and live analysis of your own material. No studio recordings or source films are bundled.

## Source studies

- [Gökay Fem’s image-to-sculpt](../skills/image-to-sculpt/SKILL.md) supplies the camera and silhouette check. The procedural room uses multiple surfaces and open arches. The single-subject hull pipeline was not run on the building. [outline.py](tools/outline.py) uses the original `i2s.geom.iou` on a manually annotated basin contour.
- [Gökay Fem’s shader-skills](https://github.com/gokayfem/shader-skills/tree/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding) supplies [water optics](dist/src/ritual/water.mjs) under the [MIT notice](dist/vendor/LICENSE-gokayfem.txt). The pool uses finite-depth wave slopes, dielectric Fresnel, refracted path length and RGB absorption. The caustic pattern and scattering are art-directed approximations.
- [Cymatic Ink](https://github.com/kprasad1221/pixel-rhythms-visual-music-skills/tree/f3d38fd4d2e3da7f0ff7094824efce905ade601d/studies/memory-basin) provides the prior instrument and pinned visual dependencies. [Living Particles](https://github.com/kprasad1221/Living-Particles-3js) and [Jellyfish Palace](https://github.com/kprasad1221/jellyfish-palace-3js) informed the palettes, gate shapes and response filters. See notices under dist/vendor and dist/assets.

## Look closely

Run these from memory-basin after setup. The independent OpenGL reviewer reads the actual scene buffers and shader programs. Its output is useful for composition and timing. It cannot measure browser performance.

```sh
node --test tests/*.test.mjs
node tools/frame.mjs work/rim 4 0 1344 768 mask
python tools/render.py work/rim
python tools/outline.py work/rim/0000.png
node tools/frame.mjs work/hold 0 8 1280 720 hold
python tools/render.py work/hold
```

The 28 outline points describe a single view. An intersection-over-union result says nothing about the reverse face, motion, materials or the viewer’s experience of the room.
