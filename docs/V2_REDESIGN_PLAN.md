# ReadingRoom Atlas — V2 Reset & Elevation Plan (Gemini Neon)

> **Purpose**: Complete architectural, UI/UX, and 3D rendering reset to turn ReadingRoom Atlas into a calm, symmetrical, museum-grade radiology learning platform that beats every web 3D radiology viewer in elegance, anatomical realism, and clinical teaching utility.

---

## 0. Current Baseline & Non-Negotiable Guardrails

- **Workspace**: `g:\My Drive\Reading room\reading-room-atlas`
- **GitHub**: `https://github.com/drskatyal/reading-room-atlas.git` (`main`)
- **Live Cloud Run**: `https://reading-room-atlas-626472224486.us-central1.run.app` (`project=radlearn-app`, `region=us-central1`, `service=reading-room-atlas`)
- **Stack (`package.json`)**: React `19.3.1`, Vite `8.3.6`, TypeScript `~7.0.2`, Three.js `0.187.0`, `@niivue/niivue` `0.69.0`, `motion` `14.14.0`, `lucide-react` `1.74.0`, Vitest `5.1.0`, oxlint `1.90.0`.
- **Existing Verified Assets (KEEP & REUSE)**:
  - Segmented 3D GLBs in `public/models/`: `knee-invivo-3t.glb`, `ankle-3t.glb`, `shoulder-3t.glb`, `hip-3t.glb`, `wrist-3t.glb`, `elbow-3t.glb`, `brain-anatomical.glb` (66-structure BodyParts3D-derived brain).
  - Real 3T MRI stacks & clinical cases in `public/mri/`, `public/cases/`, `public/pathology/`.
  - 112 ElevenLabs studio-narrated MP3 chapters in `public/audio/` & `public/audio/curriculum/`.
- **Strict Constraints**:
  1. **Google Drive Hygiene**: NEVER run `npm install` or create `node_modules` / `.venv` inside `g:\My Drive\Reading room\reading-room-atlas`. Always `robocopy` to a local SSD scratch directory (e.g. `<ArtifactDir>\scratch\build`) for `npm ci`, `lint`, `test`, `build`, and `gcloud run deploy --source=...`, then delete scratch dirs when done.
  2. **gcloud Attribution**: Always set `$env:CLOUDSDK_METRICS_REQUEST_ATTRIBUTION = "agent-skills/1.0 (skill:gcloud; plugin:google-cloud-developer)"` before any `gcloud` command.
  3. **Zero External Attribution**: NEVER write third-party website names (`Radiology Assistant`, `Radsource`, `Radiopaedia`, `TotalSegmentator`, `TCIA`, `thereadingroomrad`) anywhere in UI, JSON, TS data, or comments (enforced by Vitest).
  4. **Zero Primitive Anatomy**: Never use `SphereGeometry`, `TorusGeometry`, `CylinderGeometry`, or `BoxGeometry` to represent human anatomy — always sculpt/carve real anatomical meshes.
  5. **Zero Secrets / PHI**: Never commit API keys or patient identifiers.

---

## 1. The UI/UX Design Contract (Ruthless Subtraction & Symmetry)

Radiologists stare at visually dense PACS monitors all day. A world-class radiology teaching product must feel like a **quiet, architectural medical darkroom** — not a SaaS dashboard stuffed with badges.

### Hard UI Budgets (Fail the Finish Gate if Violated)
- **Figure-Ground Whitespace**: Every primary screen must preserve **≥ 45% calm negative space**.
- **Zero Badge / Pill Soup**:
  - Cards and list rows get **at most 1 short category label** (plain monospace text, no border box) + **1 title** + **1 concise 1-line clinical subtitle**.
  - **Delete** stacked status pills (`OPEN`, `FLAGSHIP`, `3D STUDIO`, audio count pills, duration pills, play icon overlays) from cards.
- **Symmetrical Grid Discipline**:
  - Strict 8px spacing scale (`8 / 16 / 24 / 32 / 48 / 64px`).
  - Centered `1120px` max-width editorial container on Library/Home with clean **2-column symmetrical grid** (never uneven 3+1 orphan rows or competing card densities).
- **One Unified Navigation Shell (`48px` height)**:
  - Eliminate the 4 discordant shells across `App.tsx`. Every view shares one ultra-quiet top bar: Left = Brand / Back, Center = Current Specimen / Module Title, Right = at most 5 subtle icon buttons.
- **Zero Labels Covering 3D Anatomy**:
  - Do **not** plaster floating dark pills over the center of the bone or brain by default.
  - Show a crisp, quiet bottom-left structure readout on hover (`Structure Name · Click to peel`), and if the user explicitly toggles **Labels (`N`)**, project subtle leader dots cleanly *outside* the specimen's silhouette (left/right margin columns) so the anatomy itself stays 100% unobstructed.

---

## 2. GitHub Open-Source Packages to Add

Add only lightweight, React 19 + Three 0.187 compatible packages (update `package.json` & `package-lock.json` cleanly via scratch SSD install and copy back ONLY `package.json` + `package-lock.json`):

1. **`postprocessing` + `n8ao`** (`N8python/n8ao`, `pmndrs/postprocessing`)
   - Real-time **screen-space ambient occlusion (N8AO)** with half-res bilateral denoise + ACES Filmic tone mapping + subtle darkroom vignette.
   - This is the single biggest leap in 3D realism: it puts crisp dark contact shadows inside fracture cracks, depressed articular steps, trabecular cavities, and cerebral sulci.
2. **`three-bvh-csg` + `three-mesh-bvh`** (`gkjohnson/three-bvh-csg`, `gkjohnson/three-mesh-bvh`)
   - True 3D Boolean CSG (`SUBTRACTION`, `INTERSECTION`) with BVH acceleration for carving **organic, non-planar fracture cavities**, **concave Hill-Sachs impaction defects**, **depressed subchondral craters with intact cortical rim thickness**, and **hollow medullary canals**.
   - High-speed BVH raycasting for instant hover highlighting, Click-to-Peel, and interactive **mm measurement calipers** (e.g., tibial plateau depression in mm, Evans Index, glenoid bone loss %).
3. **`vaul`** (`emilkowalski/vaul`)
   - Tactile, spring-physics bottom sheet drawer for clinical notes, classification matrices, and 1-click structured dictation — replacing hand-rolled drawer CSS.
4. **Existing `@niivue/niivue` + `motion`** (already installed in `package.json` — wire them properly!).

---

## 3. Phased Execution Roadmap

### Phase 1 — Product UI/UX Reset: Calm, Symmetrical Radiology Home & Unified Shell
**Goal**: Make the very first impression immediately feel calm, symmetrical, authoritative, and unmistakable as a flagship radiology studio.

1. **Rebuild `LandingHomePage.tsx` from scratch**:
   - **Minimal Top Header (`56px`)**: Wordmark (`ReadingRoom Atlas`) on left, 3 clean navigation anchors (`3D Studios`, `Curriculum`, `Search ⌘K`) on right.
   - **Centered Symmetrical Hero** (no asymmetric image box covered in badges):
     - Crisp editorial headline (`Cormorant Garamond`, 48–56px) + 1-sentence value proposition + **2 balanced actions** (`Open 3D Studio` primary gold, `Browse Curriculum` subtle outline).
     - Below the fold: a **clean 2-column symmetrical grid of the 6 Interactive 3D Studios** (clean monochrome preview frame + title + 1-line clinical scope — zero badge clutter).
   - **Clean Tabbed Clinical Curriculum Index**:
     - Single clean horizontal organ-system tab bar (underlined tabs, NOT chunky rounded pills) + subtle inline modality text filter.
     - Clean **2-column symmetrical editorial rows/cards** (no heavy borders, no competing tags, crisp typography, clear hover state).
   - **Command Palette Search (`⌘K` / `/`)**: Replaces the always-visible search box cluttering the page.
2. **Prune & modularize CSS**:
   - Create a clean `src/styles/studio-v2.css` with strict CSS custom properties (8px spacing tokens, 3 surface levels, 2 text levels, 1 muted gold accent) and stop piling overrides onto the 3,870-line `masterclass.css`.

---

### Phase 2 — Museum-Grade 3D Rendering Engine (`N8AO` + Photographic Softboxes + `three-bvh-csg`)
**Goal**: Make every 3D specimen (Schatzker, Weber Ankle, Shoulder Instability, Dementia, Leukodystrophy, HIV CNS) look like a physical osteological / glass-brain sculpture photographed in a studio.

1. **Post-Processing Pipeline (`src/core/studio3d/studioRenderer.ts`)**:
   - Build a clean reusable WebGL2 composer using `postprocessing` (`EffectComposer`, `RenderPass`, `EffectPass`, `ToneMappingEffect`, `VignetteEffect`) + `N8AOPostPass` (`aoRadius: 0.45`, `intensity: 2.2`, `distanceFalloff: 1.0`, `halfRes: true` for smooth 60 FPS even on laptops).
   - Add a **Photographic Studio Softbox Environment** (procedural PMREM environment scene with soft overhead key light panel, cool side rim panel, and warm floor bounce — cleaner specular roll-off on ivory bone than generic `RoomEnvironment`).
   - Add a subtle radial **darkroom ground-plane contact shadow** beneath the specimen so it feels anchored in 3D space rather than floating in a void.
2. **Real CSG Sculpted Pathology (`src/core/studio3d/csgFractureEngine.ts`)**:
   - Use `three-bvh-csg` (`Evaluator`, `Brush`, `SUBTRACTION`, `INTERSECTION`) to replace flat single-plane hacks where organic geometry matters most:
     - **Schatzker II & III**: Carve a genuine **organic concave depressed articular crater** into the lateral tibial plateau using a displaced-noise elliptical cutter, preserving an intact outer rim in Type III and exposing crisp multi-layer cortical rim + recessed porous trabecular marrow.
     - **Schatzker I, IV, V, VI**: Use subtle **organic noise-perturbed cleavage surfaces** (instead of razor-flat laser planes) so fracture lines look like real bone trauma with realistic micro-undulation.
     - **Shoulder Hill-Sachs**: Boolean-carve an actual **posterolateral humeral head impaction defect** (concave groove with exposed subchondral bone) directly out of `Humerus` in `shoulder-3t.glb`!
     - **Neuropathology (66-structure Brain)**: Pair our Fresnel Glass-Sculpture cortex with `N8AO` crevice depth on the internal folded white matter, hippocampi, ventricles, thalamus, and brainstem, plus smooth **anatomic morphing animations** (hippocampal shrinkage, ventricular enlargement, sulcal widening).
3. **Clean Margin Callouts & Quiet Controls (`Studio3DWorkspace.tsx`)**:
   - **Default state**: Zero floating pins covering the specimen. Only the specimen, 4–5 minimalist top-right circular icons (`Play Motion`, `Explode`, `Cutaway Slice`, `X-Ray`, `Split MRI / More`), and a sleek, ultra-low-profile bottom classification bar (`I | II | III | IV | V | VI`) + `vaul` expandable details/dictation sheet.
   - **Interactive Dissection**: Keep **Click-to-Peel** (hover shows subtle bottom-left label + `Click to peel`; peeled count shows `Restore (N)`), **Multi-Plane Cutaway (`COR | SAG | AXI`)**, and add a **Toggle Caliper / Measurement** mode for key quantitative signs (plateau step-off mm, Evans Index).

---

### Phase 3 — True 3D ↔ 2D Clinical Correlation (`@niivue/niivue` Split View)
**Goal**: Give radiologists something *no* static 3D atlas offers — real synchronized cross-sectional imaging alongside the 3D dissection.

1. Add a clean **Split View (`50% 3D Specimen | 50% Interactive MRI/CT Stack`)** button in the 3D Studio top bar.
2. For MSK studios (`knee`, `ankle`, `shoulder`), load the existing real 3T NIfTI/slice stacks with scroll wheel + Window/Level controls right beside the 3D model.
3. For Neuro & multi-modality studios, display high-resolution curated clinical CT/MRI plates with interactive window/zoom + synchronized **1-Click Copy Structured Dictation** inside the `vaul` drawer.

---

### Phase 4 — Optional Offline Blender (`bpy`) + Z-Anatomy Mesh Pipeline
If even higher anatomical mesh fidelity is desired after Phases 1–3:
- Pull high-res CC-BY-SA meshes from `LluisV/Z-Anatomy` or `dbcls/bp3d`.
- Run a headless Blender Python script to pre-sculpt beveled fracture edges, dual cortical/trabecular shells, and bake ambient occlusion maps into `< 1.5 MB` Draco-compressed GLBs.

---

## 4. Strict Visual Finish Gate (Before Every Deployment)

Run Playwright-core headless Chromium (`1280×760`, WebGL enabled) against the **local preview build BEFORE deploying to Cloud Run** (and again after deploying) and inspect every screenshot with `read_file`:

- [ ] **Home / Library (`1280×760`)**: Calm symmetry, ≥ 45% negative space, zero badge soup, crisp typography, balanced 2-column grid.
- [ ] **Schatzker II & VI**: Visible `N8AO` crevice shadows, clean sculpted cortical rim vs porous trabecular marrow, zero seams, zero pins overlapping the bone by default.
- [ ] **Shoulder Hill-Sachs & Bankart**: Real Boolean-carved humeral impaction / real torn inferior labrum, clean framing.
- [ ] **Neuro Alzheimer's & NPH**: Upright 66-structure Fresnel glass cortex, clear internal hippocampi/ventricles with crevice AO, zero duplicate/overlapping labels.
- [ ] **Split View & Cutaway Slice**: Clean 50/50 symmetry, smooth clipping in Solid + Glass + X-Ray modes.
- [ ] **Automated Checks**: `npm run lint` (`0` errors), `npm test` (100% pass, including zero external attribution), `npm run build` (`0` errors), `0` browser console errors, `0` failed HTTP requests.
