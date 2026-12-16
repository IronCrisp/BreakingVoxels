# AI Change Log — BreakingVoxels

This document transparently records the AI-assisted development of **BreakingVoxels**, a CS460 Computer Graphics final project. Development was iterative, with **ChatGPT** and **DeepSeek** used as debugging, scaffolding, and documentation aids across 8 phases.

> **Author responsibility:** All final design decisions, architecture choices, code integration, and understanding of every line of code belong to the author. AI was used as a pair-programming assistant — not as a substitute for comprehension.

---

## Phase 1 — Core Voxel Engine

**Prompt:** *"Let's do phase 1 step by step. I have Visual Studio Code IDE ready and my project folder"*

- Initialized Vite + Three.js project (`npm init`, `npm install three`, `vite`)
- Created `index.html`, `main.js`, `package.json`, `vite.config.js`
- Configured scene, `PerspectiveCamera`, `WebGLRenderer`, `AmbientLight`, `DirectionalLight`, ground plane
- Implemented `InstancedMesh`-based voxel grid (10×10×10 = 1,000 voxels, 1 draw call)
- Set up camera orbit controls for initial exploration

---

## Phase 2 — Physics & Destruction

**Prompt:** *"Let's do Phase 4"* (after earlier phases)

- Integrated `cannon-es` physics world, gravity, static ground body
- Added `addVoxel`, `destroyVoxels`, debris spawning with rigid bodies
- Implemented projectile system (cannon sphere with impulse)
- Added explosion visual (wireframe sphere) + camera shake
- Fixed AABB collision (`dx/dy/dz < 0.9`) to prevent projectile tunneling

---

## Phase 3 — Procedural Shapes & UI

**Prompt:** *"Let's add a voxel layout to know where the single voxel we could place in build mode will be located on the mouse"*

- Added `InstancedMesh` wireframe preview (`previewMesh`)
- Implemented `spawnStructure` for wall, pyramid, cube, tower, platform
- Added `addVoxelChunk` for 3D brush painting
- Built UI panel: tool select, color picker, radius slider, build shape dropdown
- Added `computeBuildTarget` for cursor-based placement targeting

---

## Phase 4 — First-Person Camera

**Prompt:** *"The middle mouse button should rotate the scene at any angle, then left mouse button should drag the camera position. Also pressing Q or E to rotate the camera around the scene while always looking at the origin."*

- Replaced `OrbitControls` with custom first-person camera (yaw/pitch math)
- Added Pointer Lock API integration + crosshair CSS overlay
- Implemented WASD movement, Q/E rotation, Shift sprint, Space/Ctrl up-down
- Added mouselook toggle in UI

---

## Phase 5 — Audio

**Prompt:** *"Now let's add sound effects. Which file format is needed for fast implementation?"*

- Integrated `THREE.AudioListener` + `THREE.AudioLoader`
- Loaded `.ogg` files: `cannon`, `nuke`, `bowling_strike`, `pop`
- Implemented `playSound` / `playPositionalSound` + `throttle` helper
- Deferred `AudioListener` creation to first user gesture (browser policy)
- Used `import.meta.env.BASE_URL` for deployment-safe asset paths
- Fixed `Security Error` by avoiding absolute `/sounds/...` paths

---

## Phase 6 — Build System Polish

**Prompt:** *"Let's add a quick erase option when building with a single block"*

- Implemented `convertVoxelToDebris` + `eraseSingleVoxel` + `eraseVoxelArea`
- Wired Shift+Click and Shift+Drag with red wireframe feedback
- Added Save / Load via `localStorage` (`btn-save`, `btn-load`)
- Added PNG-to-Voxel importer (`importPNG`, `spawnImportedImage`)
- Fixed duplicate `eraseSingleVoxel` function definitions
- Fixed Shift color feedback to update instantly on `keydown`/`keyup`

---

## Phase 7 — Bug Fixes & Polish

**Prompts:**
- *"The raycast refuses to activate to destroy giant voxels in some spots"*
- *"There is a bug where after ball impact, some locations of the pyramid do not get destroyed."*
- *"Let's add a voxel layout to know where the single voxel we could place in build mode will be located on the mouse"*

- Fixed duplicate voxel check (`voxelPositions` null-slot handling)
- Fixed `InstancedMesh` color buffer initialization (manual `InstancedBufferAttribute` — avoids the well-known black-instance bug)
- Fixed brush chunk Y-anchoring (grow upward from ground, no buried voxels)
- Fixed audio context deferral warnings (deferred `AudioListener`, `resume()` on gesture)
- Added sphere build shape with brush-tied radius
- Capped brush size at 25 per axis (prevents scene freeze from O(n²) duplicate checks)

---

## Phase 8 — Final Submission

**Prompt:** *"Let's focus on building the final presentation, not the fast forward as we already finished the project"*

- Built 2-slide presentation deck + Q&A cheat sheet
- Wrote README with full feature list, CG concepts, AI disclosure
- Wrote `AI_CHANGELOG.md` (this file)
- Prepared submission checklist (GitHub Pages, videos, form fields)

---

## AI Disclosure

All debugging, code scaffolding, and documentation assistance in this project was provided by **ChatGPT** and **DeepSeek**. The author maintains full responsibility for the final implementation, design decisions, and understanding of every line of code. No code was copied verbatim from any source without attribution.

**Contact:** [your email or UMB address]

**Course:** CS460 Computer Graphics — UMass Boston

**Semester:** Fall 2026