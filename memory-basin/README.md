# Memory Basin · The Stellar Tide Court

A playable study from New Atlantis by Pixel Rhythms Labs. The basin rests at the meeting point of twelve gold walks. Touch a note and follow its light across the room.

## Play locally

This checkout contains source. The short setup step verifies public dependencies against SHA-256 hashes, synthesizes the 24-second Moon Pool study locally, and renders five compatibility views from the same scene. It requires Node 20 or newer, Python 3.11 or newer, and an OpenGL 3.3 context. Linux uses EGL. No credentials or paid services are involved.

From the root of the fork, using an environment of your choice, run

```sh
cd memory-basin
python -m pip install -r tools/requirements.txt
python tools/prepare.py
python -m http.server 8000 --directory dist
```

Open [localhost:8000](http://localhost:8000). If the display supports WebGL2 the room is rendered live. The compatibility version uses the rendered views with projected lights and a software depth buffer for the playable glass.

- Tap the basin three times to start **Moon Pool**. Three more quick taps take you to **0:16**, where the drums return. To hear the break, let the first phrase play through 12 seconds. Choose **Open audio file…** under **Sound source** to play a recording from your device. Playback, analysis and echoes stay in your browser.
- Press **N** for one glass note. Pause the song to play freely. Drag the paused timeline to **0:00** to start the sequence again. Hold the water for about eight seconds to raise the Bell Vault and its school. Sweep left to darken the recording, right to reopen it and away from you to send it into delay. Release to hear the returns. **Loop gesture** repeats the hand movement over new music.
- **Explore court** moves from the basin to the inner pool. Use **1**, **2**, **3** and **4** for Court, Waterline, Vault and Chambers. Drag to turn your head. **Esc** returns to the instrument. The focus icon brings the camera close to the glass.
- **Visual voices** isolates the pressure, contour and reflection contributions. **Particles** removes the moving flecks while the hardware keeps catching the light. The local version estimates parts from a stereo mix. A mixed track cannot isolate the original stems.

## Six notes

The small rose window covers the first draw. [Room tone](dist/src/room-tone.mjs) gives the empty court its own sound. If autoplay is blocked, the first touch wakes the water and still counts as a note.

[Arrival](dist/src/arrival.mjs) listens for three contacts with gaps of up to 2.65 seconds, then for three more with gaps of up to 1.18 seconds. The first group opens the music halfway up the scale of light. The second raises the full vault. Subsequent notes leave the playhead alone. Hand gestures, held keys and recorded loops cannot complete a group by themselves.

Follow the [blue and gold currents](dist/src/ritual/currents.mjs) between the stone walks and around each carved flower. The reflected lamps break into short shimmers across the wave crests. Look up from Waterline to see the brass ribs, inset stones and engraved jade leaves in [cut-stone.mjs](dist/src/ritual/cut-stone.mjs) and [light.mjs](dist/src/ritual/light.mjs).

## The choir of tides

Strike one side of the bowl in silence. Listen for the glass. One moon jelly rises above the water, the nearest chamber catches the light and a softer flash crosses the room. Open **Chambers** to see the bells contract before their trailing arms swing through the turn. Violet beads fall from the underside of each arch as the blue and lavender bells warm to peach.

Each of the eighteen openings holds three swimmers at different depths. The outer arches start empty. After 7.4 seconds the first swimmers rise into view. The rest join them one chamber at a time. [choir.mjs](dist/src/ritual/choir.mjs) takes the side and tempo of the first strong note or hand strike and delays each successive chamber by 0.37 beats. Small notes can send their own echoes while the longer phrase finishes. Holding the basin brings up the rest of the school.

[medusae.mjs](dist/src/ritual/medusae.mjs) builds the scalloped bells, canals, pleated arms and trailing filaments as a shared mesh. Both the direct and reflected passes use the same poses. The [compatibility view](dist/src/ritual/window.mjs) projects those poses through masks rendered from the stone and silk. Run `node --test tests/*.test.mjs` after preparing the assets to check the geometry, camera framing, timing and reset behavior.

## At the waterline

The playing camera is 2.50 metres above the pool on desktop. The bowl’s lip is about 1.18 metres above the water. A nearly level lens with a 76.5° vertical field of view shows the pendant and the base of the bowl in the same frame. The close-up in Focus keeps its higher angle for playing.

The twelve walks end in round stone heads. Each silk fan lands in a narrow channel between two walks. In [joinery.mjs](dist/src/ritual/joinery.mjs), follow the leaf design from the basin foot through the column capitals to the lamps. The profile sweeps and turned pieces come from [masonry.mjs](dist/src/ritual/masonry.mjs). The smaller mesh uses the same paths with fewer divisions across each curved section.

To see how highlights are controlled, follow one blue strand to its brass collar. The brightest channel sets a common exposure for the material. Overlapping particles blend with the light already at the pixel, leaving less room for each subsequent contribution. [The tests](tests/ritual.test.mjs) check both illumination layers, the gap between the projected petals and silk, and alignment with the software view.

If you prepared an earlier version, run `python tools/prepare.py --refresh` once to rebuild the five wide views and their occlusion masks with the new camera.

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

## From a strike to the stars

The bowl and the pendant now share the court’s central axis. Press **N** for one glass note. Pause the song to play freely. Drag the paused timeline to **0:00** to start the sequence again. The first impact should be legible on the water before you see any response from the ceiling. Repeat with music, then try Waterline and Vault. If you already ran setup for the earlier study, run `python tools/prepare.py --refresh` once to rebuild the five rendered views.

| Elapsed time | What to follow |
| --- | --- |
| 0–1.4 s | A fan of droplets falls back into the basin. The outward ripple meets blue light coming in through the channels. |
| 0.9–2.5 s | A broad amber tail picks out the carved flowers. A second wave moves from the lantern toward the violet tips of the glass. |
| 2–3.8 s | The lower strings gather light. The pulse fans out again at each fork, with each strand arriving slightly later than its neighbor. |
| 3.3–5.28 s | Turquoise travels back through the ribs. Eight stars in each of twelve panes mark the way to the central light. The long response subsides. |

[procession.mjs](dist/src/ritual/procession.mjs) gives the long response to the first qualifying attack or hand strike. The other notes keep their independent, shorter replies. Each new long response needs another attack. A seek or reset clears the previous one. Its duration, direction and color changes are composed. The onset, strength, short replies, water pressure, hand and musical part envelopes come from the player or recording.

### Gökay Fem studies

- [Impact splash crown](https://github.com/gokayfem/glsl-studies/blob/main/liquids/lib/01_impact_splash_crown.glsl) and [fountain](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/worlds/landscape-engine/crates/solstice-render/particles/fountain.particles) informed the staggered launch angles, gravity and separate mist. The real-time crown in this scene consists of droplets.
- [Orb trail](https://github.com/gokayfem/glsl-studies/blob/main/vfx_palette/lib/05_arcane_homing_orb_trail.glsl) informed the wake. Each point samples the leading bead’s position at an earlier time on the actual curve of a rib or walk.
- [Sympathetic strings](https://github.com/gokayfem/glsl-studies/blob/main/resonance/lib/05_a_row_of_sympathetic_strings.glsl) suggested the small differences in arrival time between neighboring strands. The local envelopes follow a recorded attack or a finger on the glass.
- [Motes](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/worlds/landscape-engine/crates/solstice-render/particles/motes.particles) informed the glints in the vertical beam. [Height fog](https://github.com/gokayfem/shader-skills/blob/6b5b79a60355a65126fede68501b22306bfc43be/skills/shader-art-coding/glsl/volume.glsl) is used under the same MIT notice as the water. [haze.mjs](dist/src/ritual/haze.mjs) adds an approximation of the pendant shaft along each camera ray. The water mirror renders the room from below, then a second pass bends that reflection with six sets of waves.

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
