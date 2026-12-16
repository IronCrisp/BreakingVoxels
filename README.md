# BreakingVoxels

**BreakingVoxels** is a real-time 3D voxel destruction and building sandbox built with **Three.js** (WebGL) and **cannon-es** (physics). Users can procedurally generate voxel structures, destroy them with projectiles, lasers, or a nuke, build their own creations with 3D brush controls, import PNG images as voxel art, and save/load their scenes.

## 🎮 Features

### Destruction Tools
- **Physics Cannon** — fires a red sphere with cannon-es physics; explodes on voxel impact
- **Instant Laser (Raycast)** — destroys voxels instantly at the cursor via raycasting
- **Nuke** — drops a bomb from the sky with a falling whistle, configurable blast radius (5–50), 4-second cooldown, and heavy camera shake

### Building Tools
- **Single Block with 3D Brush** — X, Y, Z brush sliders (1–25) for painting rectangular chunks
- **White wireframe preview** — shows exactly where the next voxel/chunk will spawn
- **Red wireframe in erase mode** — turns red instantly when Shift is held
- **Shift + Click / Shift + Drag** — quick-erase single voxels or brush-sized chunks with physics debris
- **Pre-built shapes** — Wall (20×10), Pyramid (10 layers), Cube (5×5×5), Tower (3×15), Platform (11×11), Sphere (radius tied to brush)
- **PNG-to-Voxel Importer** — upload any PNG; every opaque pixel becomes a colored voxel (max 64px longest side)
- **Smart orientation** — Wall/Pyramid rotate based on camera facing
- **RGB color picker** — choose any color for placed voxels
- **Save / Load Scene** — persist your creation to browser `localStorage`

### Camera & Interaction
- **First-Person Mouselook** — Pointer Lock mouse look with a subtle crosshair
- **WASD movement**, **Shift sprint**, **Space/Ctrl up-down**
- **Q / E rotation** — rotate camera left/right
- **Mouse look toggle** in the UI

### Audio (Three.js AudioListener)
- **Cannon fire** — punchy shot on projectile launch
- **Nuke falling** — descending whistle on drop
- **Impact crash** — `bowling_strike` on projectile/nuke impact (3D positional audio)
- **Voxel place/erase** — `pop` sound, throttled so large brushes play once per click
- **AudioContext unlock** — safely resumes audio on the first user gesture (browser requirement)

### Rendering & Physics
- **InstancedMesh** — renders up to thousands of voxels in a single GPU draw call
- **Dynamic capacity expansion** — automatically doubles the instance buffer when full
- **Procedural grass texture** — `CanvasTexture` with random noise + `HemisphereLight` + `DirectionalLight` with shadow mapping
- **Per-voxel color storage** — via manual `InstancedBufferAttribute` (avoids the well-known Three.js instance-color black bug)
- **Debris lifetime** — destroyed voxels become physics bodies that fade out over 5 seconds and dispose their materials
- **Camera shake** — dynamic shake triggered by impacts and nukes

## 🛠️ Tech Stack

- [Three.js](https://threejs.org/) — WebGL rendering, instancing, raycasting, audio
- [cannon-es](https://github.com/pmndrs/cannon-es) — rigid-body physics simulation
- [Vite](https://vitejs.dev/) — dev server and production bundler
- **HTML / CSS / vanilla JavaScript** — UI and input handling (no UI framework)
- **Node.js + Vite** — development environment (bundling, dev server, dependency management). The runtime is 100% browser-side (WebGL + WebAudio); the deployed site is static and requires no Node server.

## 🚀 Installation & Running Locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173/BreakingVoxels/`).

### Production Build

```bash
npm run build
```

The output goes to `dist/`. For GitHub Pages deployment, copy `dist/` to `docs/` and enable Pages on the `docs/` folder.

## 🎯 How to Use

### Camera Controls
| Input | Action |
|---|---|
| **Left click** | Use the active tool |
| **W / A / S / D** | Move first-person camera |
| **Q / E** | Rotate camera left/right |
| **Space / Ctrl** | Move up / down |
| **Shift** | Sprint (or erase mode in Build) |
| **Mouse (Pointer Lock)** | Look around (enable First-Person Mouselook in UI) |
| **Escape** | Release mouse lock |

### Tool Dropdown
- **Physics Cannon** — fire a red sphere; explodes on impact
- **Instant Laser** — instant raycast destruction at cursor
- **Nuke** — select radius, click a target; bomb falls, explodes, 4-second cooldown
- **Build Mode (Painter)** — brush-based voxel placement

### Build Mode
- **Build Shape dropdown:**
  - *Single Block* — paint with brush sliders (X × Y × Z, 1–25)
  - *Wall / Pyramid / Cube / Tower / Platform / Sphere* — spawn pre-built structures
  - *Import PNG Image* — upload a PNG, then click to spawn it as voxel art
- **Brush sliders** — control X, Y, Z dimensions; the wireframe preview scales accordingly
- **Block Color** — RGB picker for placed voxels
- **Shift + Click / Shift + Drag** — quick erase (red wireframe feedback)

### Scene Management
- **Save Scene** — saves all voxels + colors to `localStorage`
- **Load Scene** — restores from saved scene
- **Clear World** — empties all voxels and debris

### Sliders
- **Explosion Radius** (1–5) — blast size for Cannon / Laser
- **Nuke Radius** (5–50, only visible with Nuke tool) — blast size for Nuke

## 📁 Project Structure

```
BreakingVoxels/
├── public/
│   └── sounds/
│       ├── cannon.ogg
│       ├── nuke.ogg
│       ├── bowling_strike.ogg
│       └── pop.ogg
├── index.html          # UI panel + canvas entry point
├── main.js             # All scene, physics, input, and audio logic
├── package.json
├── vite.config.js      # base: '/BreakingVoxels/'
└── README.md
```

## 🧠 Computer Graphics Concepts Demonstrated

1. **Procedural 3D geometry generation** — nested loops build walls, pyramids, cubes, towers, platforms, spheres
2. **Instanced rendering** — `InstancedMesh` + `InstancedBufferAttribute` for per-voxel color
3. **3D transformations** — per-instance matrices, camera yaw/pitch math, normal transforms
4. **Perspective projection & camera controls** — first-person camera with pointer-lock mouse look
5. **Raycasting & vector mathematics** — build/preview/laser/explosion targeting
6. **Collision detection** — AABB per-voxel checks for projectiles (prevents tunneling)
7. **Rigid body physics** — cannon-es integration for projectiles and falling debris
8. **Real-time lighting & shadows** — HemisphereLight, DirectionalLight, shadow maps
9. **Texture mapping** — procedural `CanvasTexture` grass, PNG image to voxel colors
10. **WebAudio / 3D positional audio** — `AudioListener` + `PositionalAudio`
11. **Memory management** — debris lifetime fading, material disposal
12. **User input systems** — DOM event handling, Pointer Lock API, keyboard state, Shift modifier

## 🔧 Notable Implementation Details

- **InstancedMesh color bug workaround:** Manually allocates `instancedMesh.instanceColor` as an `InstancedBufferAttribute` with `DynamicDrawUsage` before adding the mesh to the scene — otherwise colors default to black in WebGL.
- **AABB projectile collision:** Each frame, projectiles check `dx/dy/dz < 0.9` against every active voxel — prevents high-speed projectiles from tunneling through thin walls.
- **Throttled audio:** `place`, `erase`, and chunk-placement sounds are throttled to 120ms so a 25×25×25 brush click plays once, not 15,625 times.
- **AudioContext deferral:** The `AudioListener` is created after the scene is initialized, and `resume()` is called on the first user gesture — avoids the browser warning "AudioContext was prevented from starting automatically."
- **Debris pool cleanup:** Every debris mesh + physics body is disposed after 5 seconds or once it falls below y = -10.

## ⚠️ Known Limitations

- Very large brush chunks (25×25×25 = 15,625 voxels per click) can cause a brief stall during placement due to O(n²) duplicate checking in `addVoxel`.
- Laser raycasting may occasionally miss previously-destroyed (scaled-to-0) instanced slots, as `InstancedMesh.raycast` still tests their bounding geometry.
- Audio files are `.ogg` (Vorbis) — supported in Chrome, Edge, Firefox. Safari requires `.mp3` conversion.

## 🙏 Credits & Acknowledgements

- **Three.js** — MIT License
- **cannon-es** — MIT License
- **Vite** — MIT License
- **Node.js / npm** — development toolchain
- **Audio clips** — CC0 free sound libraries (freesound)
- **CS460 Computer Graphics** course materials — UMass Boston
- **AI assistants (ChatGPT, DeepSeek)** — used as debugging and ideation aids for:
  - Three.js-specific quirks (InstancedMesh instance-color buffer initialization)
  - Raycasting math and AABB collision logic
  - PNG-to-voxel pipeline
  - Audio setup (AudioListener / AudioContext unlock)
  - Feature suggestions and code review
  - See [`AI_CHANGELOG.md`](./AI_CHANGELOG.md) for a complete record of AI-assisted contributions and exact prompts.

## 🎵 Audio Credits

The following sound effects were sourced from [Freesound](https://freesound.org/) and are used under their respective Creative Commons licenses:

| File | Original Sound | Creator | License |
|---|---|---|---|
| `cannon.ogg` | [Cannonball.mp3] | [Kastenfrosch] | CC0 / CC BY 4.0 |
| `nuke.ogg` | [Bomb Falling Whistle] | [Qvantor] | CC0 / CC BY 4.0 |
| `bowling_strike.ogg` | [Bowling Strike] | [SieuAmThanh] | CC0 / CC BY 4.0 |
| `pop.ogg` | [Hard pop.wav] | [juskiddink] | CC0 / CC BY 4.0 |

Links to each original sound:
- `cannon.ogg`: https://freesound.org/people/Kastenfrosch/sounds/162455/
- `nuke.ogg`: https://freesound.org/people/Qvantor/sounds/882286/
- `bowling_strike.ogg`: https://freesound.org/people/SieuAmThanh/sounds/514385/
- `pop.ogg`: https://freesound.org/people/juskiddink/sounds/108616/

All architecture, procedural generation, physics integration, UI, audio design, and gameplay logic were designed, integrated, and implemented by the author. No code was copied verbatim from any source without attribution.