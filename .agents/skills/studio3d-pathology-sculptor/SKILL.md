---
name: studio3d-pathology-sculptor
description: Engineering, SDF sculpting, CSG fracture carving, radiologist clinical-depth, Google Drive hygiene, regional Cloud Build deploy, and Playwright WebGL finish-gate standard for building museum-grade 3D pathology studios in ReadingRoom Atlas.
version: 1.4
---

# Studio 3D Pathology Sculptor Standard (v1.4)

This skill codifies the hard-won anatomical sculpting, geometry engineering, clinical-depth, and deployment standards forged while building the ReadingRoom Atlas 3D studios (Shoulder Instability, Hip FAI, Knee Meniscus, Wrist Carpus/TFCC, Tibial Plateau, Ankle Mortise, and Neuro Brain Studios).

Every new 3D pathology studio sculptor (`src/core/studio3d/<organ>AnatomySculptor.ts` + `src/data/<organ>StudioData.ts`) MUST adhere to every contract below before handing off to integration and visual QA.

---

## 1. Coordinate Frame & Watertight SDF Surface Nets Mesher Contract

### Explicit Anatomical Coordinate Header
Declare the right-handed anatomical coordinate convention in a top-of-file comment for every sculptor:
```ts
// Anatomical Coordinate Frame (Right-Handed Three.js):
//   -X = Patient Right / Lateral / Radial   |  +X = Patient Left / Medial / Ulnar
//   +Y = Superior / Cranial / Distal        |  -Y = Inferior / Caudal / Proximal
//   +Z = Anterior / Volar (facing viewer)   |  -Z = Posterior / Dorsal
```
Consistency across studios guarantees the live `OrientationGizmo3D` (`R/L`, `S/I`, `A/P`) and slicing planes (`coronal`, `sagittal`, `axial`) always align intuitively.

### Pure-TypeScript Smooth SDF Surface Nets Mesher
Never build primary organic osteology or parenchymal organs out of raw boxes, flat cylinders, or unverified hand-stitched strips. Use the pure-TypeScript **Smooth SDF Surface Nets** pipeline proven in `shoulderAnatomySculptor.ts`, `hipAnatomySculptor.ts`, `meniscusAnatomySculptor.ts`, and `wristAnatomySculptor.ts`:

1. **Smooth Polynomial Blends**:
   - `smin(a, b, k)`: smooth organic union (`h = max(k - |a - b|, 0) / k; min(a, b) - h*h*k*0.25`).
   - `smax(a, b, k)`: smooth organic intersection/carving (`-smin(-a, -b, k)`), ideal for joint fossae, acetabular/glenoid sockets, intercondylar notches, and museum osteotomy trims (`smax(d, cutPlane, 0.045 * s)`).
2. **Core Analytic Primitives**:
   - `sdSphere`, `sdEllipsoid`, `sdTaperedCapsule`, `sdRoundBox`, `sdEllipse2D`, plus `sdfGrad(sdf, x, y, z, eps)` using central finite differences (`eps = min(dx, dy, dz) * 0.45`).
3. **Dual-Vertex Placement + 2-Step Newton Projection**:
   - For every sign-changing cell, average the 12 edge zero-crossings to place one dual vertex, then run **2 iterations of Newton projection** onto `sdf(p) = 0`, clamping each step to `±0.45 * dx` so sharp features never explode.
4. **Mandatory Outward Winding Verification via `∇SDF`**:
   - Never rely on hardcoded axis flip tables alone. Inside `emitQuad(v0, v1, v2, v3)`, compute the geometric face cross product `e1 × e2` and dot it against the sum of the 4 analytic outward normals `avgN = n0 + n1 + n2 + n3`:
     ```ts
     if (crx * avgNx + cry * avgNy + crz * avgNz >= 0) {
       indices.push(v0, v1, v2, v0, v2, v3);
     } else {
       indices.push(v0, v2, v1, v0, v3, v2);
     }
     ```
   - This guarantees **100% outward-wound, watertight, manifold meshes** with zero inverted dark faces and zero `DoubleSide` hacks on solid bones.
5. **Triplanar UVs & Grid Resolution Budgets**:
   - Assign UVs from the dominant normal axis (`|nx|`, `|ny|`, `|nz|`) scaled by `~0.85` so procedural cortical/trabecular maps never smear.
   - Use `44–56` samples per axis for major bones/organs; increase resolution on wafer-thin fibrocartilage discs (e.g., `52×32×42` for TFCC) and pad bounding boxes cleanly (`>= 3` voxels margin) so surfaces never clip the grid boundary.
6. **Module-Level Geometry Cache (Mandatory)**:
   - Cache every expensive base SDF geometry in a module-level `Map<string | number, THREE.BufferGeometry>` and **always return `cached.clone()`** so switching pathology types is instantaneous (`< 5 ms`) and scene disposal never frees the cached source buffers.

---

## 2. Shared `SculptedPartSpec` Descriptor Interface

All studios wired via `buildFromSculptedSpecs(specs, mmPerUnit)` in `src/core/studio3d/studioSceneBuilder.ts` return `SculptedPartSpec[]`:

```ts
export interface SculptedPartSpec {
  id: string;
  label: string;
  corticalGeo: THREE.BufferGeometry;
  cancellousGeo: THREE.BufferGeometry | null;
  colorHex: string;
  defaultColorHex?: string;
  displacedPos?: [number, number, number];
  displacedRot?: [number, number, number];
  displacedScale?: [number, number, number];
  explodePos?: [number, number, number];
  pinSublabel?: string;
  isNeighbor?: boolean;
  isPathologyAccent?: boolean;
  isCutoutFragment?: boolean;
  anatomicalGroup?: 'primary' | 'secondary';
  opacity?: number;
}
```

### Field Semantics & Wiring Rules
- `anatomicalGroup?: 'primary' | 'secondary'`: Drives the bottom-left 3-way anatomical focus toggle (`Together | Primary | Secondary`) in `Studio3DWorkspace.tsx`. Assign cleanly so users can isolate the structural frame vs soft-tissue/lesion compartment.
- `isCutoutFragment`: Flags the fragment(s) that actively separate/displace along the cut-out video timeline (`t = 0.00` intact → `t = 0.65` cut-out peak).
- `isPathologyAccent`: Preserves clinical pathology color (`colorHex`, e.g., crimson tear/thrombus `#c84b52`, amber edema/calcification `#d6a354`) even when the workspace is in default Museum Ivory mode (not Color-Coded mode).
- `defaultColorHex`: Museum resting tone (`#e6dfd3` cortical bone, `#bcc7ba` cartilage/ligament, `#c97a72` vascular wall/parenchyma) when `Color` mode is off.
- `isNeighbor`: Context structures hidden when user disables Neighbors (`showNeighbors = false`) and rendered with `createGhostedNeighborMaterial()`.
- `opacity`: Setting a numeric opacity (`0.14–0.32`) automatically switches the part to the translucent Fresnel glass shader (`createGlassBrainMaterial`) — ideal for translucent hepatic capsules, renal outer cortex, or aortic adventitia windows.
- `mmPerUnit`: Register accurate real-world scale in `studioSceneBuilder.ts` (e.g., `25.0` wrist, `28.5` knee meniscus, `32.0` lumbar spine, `36.0` renal, `41.0` hip, `44.0` aorta, `62.0` liver) so the 3D Caliper reports clinically accurate millimeter measurements.

---

## 3. Organic Proportion & Visual QA Guardrails

Every item below came from a real visual defect caught and fixed in WebGL screenshots across Shoulder, Hip, Meniscus, Wrist, and Brain studios:

1. **Fibrocartilage Wedges & Discs (Menisci, Labra, TFCC)**:
   - Sculpt as **low-profile, broad triangular wedges** (`hMaxBase ≈ 0.132` relative to tibial plateau) or **wafer-thin biconcave discs** (~1.5 mm centrally thickening gently toward rounded dorsal/volar rims) tapering flush onto hyaline cartilage.
   - **NEVER** sculpt tall vertical ribbon walls, chunky rings, or boxy rounded-box slabs (`sdRoundBox`) for menisci or TFCC discs.
2. **Ligaments, Tendons & Capsular Bands (ACL/PCL, SLIL, Ramp Capsule, IGHL)**:
   - Always build **watertight, smoothly domed/tapered organic bands** (`sdTaperedCapsule`, SDF ribbons, or closed lofted ribbons) seated flush inside their bony footprints/fossae (e.g., PCL seated inside the posterior intercondylar fossa with zero posterior overhang).
   - **NEVER** leave open flat-ended `TubeGeometry` cylinder caps exposed in space.
   - **NEVER** approximate interosseous ligaments (e.g., SLIL) with stacked chunky pills — sculpt a single continuous sleek **C-shaped / horseshoe SDF ribbon** (stouter dorsal band, wafer-thin proximal membranous arch, slim volar band).
3. **Open-Interior Cutaways for Solid Parenchymal Organs & Vessels**:
   - Users must **clearly see INSIDE** hollow vessels (aorta, pulmonary arteries) and solid parenchymal organs (brain, kidney, liver). Never seal pathology inside an opaque dark shell!
   - **Vessels (Aorta / Pulmonary Trunk)**: Carve a clean anterior longitudinal anatomical cutaway window (open lumen with smooth beveled wall thickness) so the **intimal dissection flap**, **true vs false lumen**, **entry tear**, or **saddle pulmonary embolus** is unmistakably illuminated from the default camera angle.
   - **Parenchymal Organs (Kidney / Liver / Brain)**: Use either a true **anatomical hemisection / coronal cutaway** (exposing cortex, medullary pyramids, renal pelvis/calyces, Bosniak septations/mural nodules, or portal/hepatic venous trees) OR a **translucent Fresnel capsule (`opacity: 0.18–0.28`)** over opaque high-contrast internal vasculature and focal masses.
4. **Resting Apposition vs Cut-Out Peak Choreography**:
   - At `t = 0` (`Normal` / reduced phase), apposed joint surfaces must sit with tight physiological congruity — zero unnatural floating gaps between carpals, femoral head/acetabulum, or vertebral endplates.
   - At `t = 0.65` (cut-out peak), `displacedPos`, `displacedRot`, and `displacedScale` must tell the pathology story at a single glance (e.g., Terry Thomas scapholunate diastasis + DISI dorsal lunate tilt, bucket-handle meniscal flip into intercondylar notch, burst retropulsion into the spinal canal, or Stanford A intimal flap propagation).

---

## 4. `three-bvh-csg` Real Cut-Outs & `shadeBonePathologyZone`

When demonstrating fractures, bony avulsions, osteochondral craters, or subchondral collapse, carve **real solid geometry** rather than sticking floating spheres onto intact bone:

1. **Input Normalization**:
   - Strip all non-essential attributes before CSG (`normalizeSimple`: keep only `position`, `normal`, `uv`; clear groups; ensure valid vertex normals and triplanar UVs).
2. **Dual Boolean Pattern (`SUBTRACTION` + `INTERSECTION`)**:
   - Construct two `Brush` objects with distinct temporary materials (`matA` for cortical host, `matB` for organic cutter).
   - Run `evaluator.evaluate(bHost, bCut, SUBTRACTION)` for the host bone with a true missing defect/bed, and `evaluator.evaluate(bHost, bCut, INTERSECTION)` for the matching solid displaced fragment.
   - Pass each result through `splitTwoGroups(csgGeo)` to separate `materialIndex === 0` (`cortical`) from `materialIndex === 1` (`cancellous`, assigning triplanar UVs at `1.25–1.35` scale so exposed trabecular bone renders crisply!).
   - **Dispose immediately**: Call `.dispose()` on `hostRes.geometry`, `wedgeRes.geometry`, normalized clones, cutter geometry, `matA`, and `matB` to avoid GPU/RAM leaks.
3. **Direct Cortical Pathology Shading (`shadeBonePathologyZone`)**:
   - Import and call `shadeBonePathologyZone(geo, zoneCenter, zoneRadius, pathologyHex, strength)` from `src/core/studio3d/shoulderAnatomySculptor.ts` to paint smooth three-stop vertex-color gradients (ivory `#ede5d6` → warm transition `#d89c86` → pathology crimson/amber) directly onto bone surfaces for impaction edema, avulsion beds, and stress zones — zero z-fighting decals!

---

## 5. Fellowship-Grade Radiologist Clinical Depth Contract

Every studio data file (`src/data/<organ>StudioData.ts`) exports:
- `<ORGAN>_STUDIO_DEF: Studio3DDefinition` (cameras, classification overview, dictation template, types with concise `onImaging` bullets and `fragments` list, verified `realCaseImage` & `audioUrl` paths).
- `<ORGAN>_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth>` keyed strictly as `'${studioId}:${typeId}'` for **every single type** in `<ORGAN>_STUDIO_DEF.types`.

### Exact `StudioRadiologistDepth` Interface (`src/data/studio3dClinicalDepth.ts`)
```ts
export interface StudioRadiologistDepth {
  sequences: Array<{ sequence: string; appearance: string }>;
  measurements: Array<{ metric: string; method: string; cutoff: string }>;
  mimics: Array<{ mimic: string; differentiator: string }>;
  surgeonChecklist: string[];
  synopticDictation: string;
}
```

### Non-Negotiable Text & Clinical Hygiene Rules
1. **ZERO Raw Markdown Syntax in Plain-Text UI**:
   - The Studio 3D clinical panel renders plain React text nodes — **NEVER** write `**bold**`, `__italic__`, or raw backticks inside `definition`, `onImaging`, `whatItMeans`, `sequences`, `measurements`, `mimics`, `surgeonChecklist`, or `synopticDictation`. Always run a regex check for `\*\*` across `src/data/` and assert `0` matches!
2. **ZERO Forbidden Brand Strings or External Attributions**:
   - Never embed third-party site names, competitor domains, or external image/model repository credits anywhere inside `src/`. Write every line in authoritative original FRCR/ABR fellowship radiologist prose.
3. **Actionable Fellowship Precision**:
   - Every `measurements` entry must specify the exact imaging plane/method AND numeric surgical threshold (e.g., `SL gap > 3 mm`, `TLICS ≥ 5`, `Bosniak wall ≥ 4 mm`, `LR-5 ≥ 20 mm APHE + washout`, `Aortic root ≥ 5.5 cm`).
   - Every `synopticDictation` must be lesion-specific, structured with uppercase section headers (`FINDINGS`, `IMPRESSION`), and immediately copy-pasteable at a PACS workstation.

---

## 6. Google Drive Hygiene & Regional `us-central1` Cloud Build Deploy

### Strict Google Drive Hygiene
The canonical workspace lives in Google Drive (`g:\My Drive\Reading room\reading-room-atlas`). Syncing tens of thousands of `node_modules` or build artifacts corrupts Drive sync and stalls I/O.
- **NEVER** run `npm install`, `npm ci`, `npm run build`, or create `node_modules/`, `dist/`, or `.venv/` inside Google Drive.
- Always mirror to a fast local SSD scratch folder first:
  ```powershell
  robocopy "g:\My Drive\Reading room\reading-room-atlas" "$scratch\build" /MIR /XD node_modules .git dist .venv
  ```
- Run `npm ci --no-audit --no-fund`, `npm run lint` (`0` errors required), `npm test` (100% Vitest pass), and `npm run build` (`tsc -b && vite build`) strictly inside `$scratch\build`.
- Clean up temporary scratch `build/` and `build-slim/` directories after verification, and confirm `node_modules`, `dist`, and `.venv` do not exist in Google Drive.

### Fast Regional `us-central1` Artifact Registry `public/` Hydration Deploy
Uploading `150+ MB` of unchanged `public/` clinical MRI stacks and audio over WAN stalls direct `gcloud run deploy --source`. Instead, hydrate `public/` directly inside Google Cloud's `us-central1` backbone from the currently deployed Artifact Registry image:

1. Set attribution header:
   ```powershell
   $env:CLOUDSDK_METRICS_REQUEST_ATTRIBUTION = "agent-skills/1.0 (skill:gcloud; plugin:google-cloud-developer)"
   ```
2. Query the live Artifact Registry image URI:
   ```powershell
   $prevImg = gcloud run services describe reading-room-atlas --project=radlearn-app --region=us-central1 --format="value(spec.template.spec.containers[0].image)"
   ```
3. Mirror a slim `~2.5 MB` source folder excluding `node_modules .git dist .venv .agents public` (include only any newly added files under `public/` if new assets were created, overlaid on top of the hydrated `public/` directory).
4. Write a clean `cloudbuild.yaml` in `$scratch\build-slim` that pulls `public/` from `$prevImg` inside `us-central1` (escape shell variables as `$$VAR` or embed the resolved image URI directly so Cloud Build template substitutions never fail!), runs `docker build`, pushes `us-central1-docker.pkg.dev/radlearn-app/cloud-run-source-deploy/reading-room-atlas:latest`, and finishes in ~60–90 seconds.
5. Deploy to Cloud Run:
   ```powershell
   gcloud run deploy reading-room-atlas `
     --image="us-central1-docker.pkg.dev/radlearn-app/cloud-run-source-deploy/reading-room-atlas:latest" `
     --project=radlearn-app --region=us-central1 --allow-unauthenticated --quiet `
     --format="value(status.url,status.latestReadyRevisionName)"
   ```
6. Run live smoke checks: `GET /health` → `200 OK` and `HEAD` → `200 OK` on new clinical case images and audio assets.

---

## 7. Playwright `1280×760` WebGL Visual Finish Gate Checklist

Before any studio or wave ships, the Verifier MUST run a real Chromium WebGL render pass against the local SSD scratch production build (`node server.mjs` on an ephemeral port, polling `/health`):

- [ ] **Automated Checks**: `npm run lint` (`0` errors), `npm test` (all Vitest suites green, including 100% `getRadiologistDepth` coverage and non-empty vertex counts on every sculptor), `npm run build` (`tsc -b && vite build` clean).
- [ ] **Runtime Telemetry**: `0` console errors, `0` uncaught page errors, `0` HTTP `>= 400` responses across every route, case image, and MP3 asset.
- [ ] **1280×760 Screenshots at Cut-Out Peak (`t = 0.65`)**: Capture every flagship pathology route plus `/` landing gallery.
- [ ] **Mandatory Visual Inspection (`read_file` on EVERY PNG)**:
  - [ ] Zero inverted dark faces, paper-thin slivers, or hollow clipping artifacts.
  - [ ] Organic anatomical proportions (sleek fibrocartilage wedges, smoothly domed ligaments, zero blocky bricks or floating pills).
  - [ ] Open-interior lumens/parenchyma clearly readable and well-lit (can see inside dissected aorta, saddle PA thrombus, hemisected kidney, translucent liver).
  - [ ] Zero literal `**` markdown asterisks in the clinical side panel.
  - [ ] Zero clipped bottom dock pills, zero overlap between `OrientationGizmo3D`, topbar, margin callouts, focus bar, or timeline scrubber.
  - [ ] Landing `/` organ-system filter tabs + studio cards balanced with clean vertical scroll and ≥ 45% calm darkroom negative space.

---

## Wave 2 Lessons Learned (v1.1)

Real build, test, and `1280×760` WebGL visual defects caught and resolved while shipping Lumbar Spine, Thoracic Aorta & PE, Renal Bosniak/Oncology, Liver Couinaud/LI-RADS, `OrientationGizmo3D`, and the 13-studio landing filter:

1. **Keep Intraluminal Thrombus Casts Seated INSIDE Their Host Vessel (`LR-TIV`, `Clear-Cell-RCC`)**:
   - At cut-out peak (`t = 0.65`), displacing a portal or renal vein tumor thrombus cast outward away from the vein breaks clinical readability ("tumor floating beside vein" instead of "Tumor IN Vein"). Keep intravascular thrombus casts seated strictly inside the lumen (`displacedPos: [0, 0, 0]` or subtle `[0, 0, 0.03]`, mild radial expansion) and use a distended translucent glass venous sleeve (`opacity: 0.24–0.28`) or an anteriorly lifted venous window (`+Z`, small `+Y` — **never** `-Y` across the lower renal pole!) to unveil it cleanly.
2. **Tightly Couple Cutaway Caps & Translucent Anterior Shells (`Bosniak-IV`, `LR-5-HCC`)**:
   - Excessive lateral/superior `displacedPos` travel makes translucent anterior organ shells and fibrous capsule domes float detached in viewport margins or read like disconnected spheres on top of the organ. Keep cutaway cap lifts compact (~`0.10–0.48` units) and soften resting anterior shell opacity (`0.12–0.16`) so the lifted cap visually frames the exposed pathology core.
3. **Zero Unused Coordinate Parameters (`TS6133`) & Erasing Zero Ops (`0.0 * s`)**:
   - `tsc -b` enforces `noUnusedParameters` strictly — prefix unused SDF lambda coordinates with `_` (e.g., `(x, _y, z)`) and write `0` instead of `0.0 * s` to keep both `tsc -b` and `oxlint` spotless.
4. **Vitest Timeout Budget for Multi-Sculptor SDF/CSG Suites**:
   - Building 7+ SDF Surface Nets and `three-bvh-csg` studios synchronously inside a single Vitest `it(...)` test takes `~12 s`, exceeding Vitest's default `5,000 ms` timeout. Always pass an explicit timeout (e.g., `30_000`) or split heavy geometry suites per studio.
5. **Fast SSD `npm ci` + Landing Scroll Verification**:
   - On Windows SSD scratch builds, pass `--prefer-offline` to `npm ci --no-audit --no-fund --prefer-offline` to cut install time from minutes to ~50 s using the warm local npm cache. In Playwright landing QA, scroll `#studios-3d` into view and verify every organ-system filter tab card count sums to the full catalog total.

---

## Wave 3 Lessons Learned (v1.2)

Real build, CSG, and `1280×760` WebGL visual QA lessons captured while shipping Pelvic Ring & Acetabulum (`pelvis-acetabulum`), Suprahyoid Deep Neck Spaces (`headneck-spaces`), Circle of Willis / Stroke & Intracranial Hemorrhage (`neuro-vascular`), and Board-Style Unknown Case Quiz Mode across all 16 studios:

1. **SDF Bounding-Box Padding Directly Governs `three-bvh-csg` Manifold Integrity (`pelvis-acetabulum`)**:
   - Even a 1–2 voxel boundary clip on an outer socket rim (such as the lateral acetabulum) opens the Surface Nets shell, simultaneously producing jagged rim holes AND causing downstream `three-bvh-csg` boolean splits to fail silently into ellipsoid fallbacks. Always pad all 6 SDF grid faces by `>= 5` voxels beyond the maximum analytic primitive extent and replace piecewise `if` trims with C1-continuous `smax` planes.
2. **Preserve Cortical + Trabecular Bone Readability on Carved Fracture Fragments (`Acetabular-Post-Wall`)**:
   - Marking a CSG-carved cortical bone fragment with `isPathologyAccent: true` and flat crimson renders it as a solid red ovoid in Museum Ivory mode. Leave `isPathologyAccent` unset on bony fragments and combine `defaultColorHex: '#ede5d6'`, `shadeBonePathologyZone` fracture-margin gradients, and real `cancellousGeo` so the exposed trabecular bed reads unmistakably as real fractured bone.
3. **Avoid Sub-Voxel SDF Notches in Thin Shells — Pair Translucent Glass Flaps with Projected Hairline Ribbons (`Epidural-Hematoma`)**:
   - Carving a sub-voxel groove (`0.008` units in a `~0.03`-voxel grid) across an opaque cranial flap creates sawtooth zipper artifacts while hiding the underlying hematoma. Keep overlying cranial/capsular windows smooth and translucent (`opacity: 0.20–0.24`) with a compact outward lift (`~0.22` units), and sculpt linear fractures or cranial sutures as dedicated `buildVesselTree` hairline ribbons projected outward (`1.012–1.014×`) for crisp zero-z-fighting clarity.
4. **Open-Axial Fascial Landmark Anchoring (`headneck-spaces`)**:
   - For multi-compartment neck anatomy, keep bilateral reference landmarks (mandible, styloid processes, translucent airway, high-contrast prestyloid PPS fat triangles, and carotid sheath vessels) unobstructed inside an open-axial slab so textbook displacement vectors (ICA/ECA Lyre Sign, anterior carotid co-displacement, and widened stylomandibular tunnel) are immediately legible without rotating.
5. **Board-Style Unknown Case Quiz Ergonomics (`Studio3DQuizPanel`)**:
   - Strictly mask the bottom pathology dock, margin callouts, and hover readouts (and guard conflicting single-key workspace hotkeys) while `quizMode && !quizRevealed`, then automatically unmask and call `scrollIntoView({ behavior: 'smooth', block: 'nearest' })` on the reveal section so Consultant Rationale, FRCR/ABR Board Pearl, and the Next CTA come cleanly into view on `1280×760` without manual scrolling.

---

## Wave 4 Lessons Learned (v1.3)

Real radiologist clarity critiques and `1280×760` WebGL visual audits captured during Wave 4 (Platform-Wide Pathology Clarity Upgrade, Harnsberger Suprahyoid Deep Neck Spaces total rebuild, and Neurovascular / Pelvic / Lumbar Spine / Liver LI-RADS pathology polish):

1. **Harnsberger Axial-CT-to-3D Fascial Slab Architecture + 3D Displacement Vector Arrows (`headneck-spaces`)**:
   - Deep fascial compartment anatomy fails when modeled as blocky floating shapes in empty space (cheese-wedge fat blocks, stubby tubes, thick mandible bars). Anchor the entire cross-section inside a subtle translucent outer neck soft-tissue contour ring (`opacity: 0.11`) viewed from an elevated 3/4 superior-anterior axial slab angle (~55°), with thin flat mandibular rami, open C2–C3 vertebral canal housing a pale spinal cord, slender curved translucent prestyloid PPS fat clefts (`opacity: 0.58`), flat muscular sheets hugging bone, and paired prevertebral longus colli.
   - Pair every space-occupying mass with an unmistakable **3D champagne-gold displacement vector arrow (`#f0c45a`)** emerging directly from the lesion in the exact Harnsberger direction (e.g., straight anterior for Carotid Body Tumor/Vagal Schwannoma, anteromedial through a widened stylomandibular tunnel for deep-lobe Parotid Pleomorphic Adenoma, anterior airway bowing over flat longus colli for Retropharyngeal Abscess) so the compartment-of-origin rule is readable in under one second.
2. **Pathology Emissive Spotlight + Calm Muted Normal Anatomy Hierarchy (`studioSceneBuilder.ts`, `Studio3DWorkspace.tsx`)**:
   - Normal surrounding osteology, patent vessels, and parenchymal shells must remain calm, desaturated, and matte/translucent (`#a84a54` patent arteries, `#3e638c` venous sinuses, `#6a88a8` parent disc annulus, `#e6dfd3` cortical bone) while active pathology (`isPathologyAccent || isCutoutFragment`) receives a crisp diagnostic emissive spotlight (`emissiveIntensity = 0.16` at rest, pulsing gently up to `0.34` during the cut-out video `Pathology` peak) — preserving warm hover highlighting (`#4a3614`, `0.48`).
   - Avoid applying dark-interior Fresnel glass shaders (`opacity: 0.24`) to thick solid bones like the proximal femur, which causes them to render as smoky charcoal blobs against a darkroom canvas; render structural bones as warm matte bone-ivory (`#e6dfd3`), and keep CSG-carved bony fracture fragments (`Acetabular-Post-Wall`) in cortical ivory + crimson sheared-edge `shadeBonePathologyZone` gradients + exposed porous `cancellousGeo` rather than flat solid red balloons.
3. **Default Max-3 Editorial Margin Callouts with Gizmo, Quiz-Masking & Dynamic Height Collision Guardrails (`Studio3DWorkspace.tsx`, `studio-v2.css`)**:
   - Keep editorial margin callouts **ON by default** (`showLabels = true`) with a quiet topbar `Tag` toggle, strictly masked (`showLabels && !isQuizMasked`) and cleared immediately during Unknown Case Quiz Mode.
   - Rank callout candidates strictly by teaching value: **Tier 1** = `(isPathologyAccent || isCutoutFragment) && pinSublabel`, **Tier 2** = anatomical landmark with `pinSublabel`, **Tier 3** = unlabeled pathology/cutout ONLY when `< 2` callouts exist — preventing technical unlabeled `"Cutaway Dome"` meshes from stealing slots from real sublabeled landmarks (e.g., Lyre Sign ICA/ECA, Stylomandibular Tunnel, Longus Colli).
   - Never rely on a fixed `58px` vertical center gap (which collides whenever wrapped 3-line titles + sublabels reach `66–78px`): clamp both title and sublabel to 2 lines (`-webkit-line-clamp: 2`, `max-width: 168px`), add a subtle darkroom scrim (`rgba(8, 10, 14, 0.62)`, `backdrop-filter: blur(4px)`), estimate per-label `halfH`, and run forward + backward spacing passes (`prevHalfH + currHalfH + 14px`) strictly inside exclusion bounds `[78 + halfH, h - 118 - halfH]` (left) and `[112 + halfH, h - 118 - halfH]` (right, staying clear of `OrientationGizmo3D`, focus bar, and timeline scrubber).
4. **Cross-Sectioned Conformal Rim Windows Over Detached Floating Dome Caps (`liver-lirads`, `lumbar-spine`)**:
   - Never represent a thin fibrous tumor capsule (`LR-5-HCC`) as a thick floating anterior yellow sphere/dome ("yellow mushroom" defect). Instead, sculpt an open-anterior cross-sectioned hypervascular crimson core (with internal mosaic/nodule-in-nodule daughter foci and arterial feeder twig) hugged strictly along its posterior/equatorial circumference by a razor-thin (`0.022`) analytic watertight conformal capsule rim plus at most a narrow `15°` superolateral rim lip.
   - For high-energy axial spine trauma (`Burst-TLICS`), pair authentic hourglass mid-body vertebral waisting with a dedicated collapsed/wedged burst body SDF, 3D cortical burst fissure ribbons, a bold CSG-carved posterior-superior retropulsed wedge indenting a translucent thecal sac, and multi-band torn crimson PLC stumps so burst vs simple disc herniation is unmistakable at a glance.


---

## Wave 5 Lessons Learned (v1.4)

Real radiologist critique and `1280×760` WebGL visual audits from replacing the procedural glass-egg neurovascular scene with the real 65-structure anatomical brain (`brain-anatomical.glb`):

1. **NEVER Build Smooth Ellipsoid "Glass Eggs" When Real Segmented Anatomy Exists (`neuro-vascular`)**:
   - Procedural `sdEllipsoid` hemispheres and smooth jellybean basal ganglia immediately read as generic AI slop compared to real gyrated cortical anatomy. Always anchor neurovascular and hemorrhage studios directly onto `public/models/brain-anatomical.glb` (measured exact coordinates after `rotX(-PI/2)` + `2.6 / maxDim` normalization: right hemisphere = `-X`, `pituitary-gland` `[0, -0.27, 0.38]`, `pons` `[0, -0.45, 0.25]`, `right-insula` `[-0.51, 0.22, 0.24]`, `right-internal-capsule` `[-0.27, 0.19, 0.17]`).
   - Paint exact vascular territories directly onto real segmented gyri (`right-insula`, `right-inferior/middle-frontal-gyrus`, `right-precentral/postcentral-gyrus`, `right-supramarginal/angular-gyrus`, `right-middle-temporal-gyrus` for MCA ASPECTS; `right-superior-frontal-gyrus` + `right-superior-parietal-lobule` for parasagittal CVST venous infarct), keeping spared ACA/PCA territories cool glass or calm ivory, and preserve territorial tinting/opacity in `Glass` mode.
2. **Use Analytical Smooth Parametric Shells — NOT Coarse SDF Grids — for Wafer-Thin Curved Extra-Axial Collections (`EDH`, `SDH`)**:
   - Sampling a thin curved shell (`thickness <= 0.11` units) on a `34×38×42` voxel grid (`dx ≈ 0.04–0.07`) causes Surface Nets to miss alternating cells, producing striped holes. Build biconvex EDH lenses and concavo-convex SDH crescents as analytical parametric double-walled meshes (`computeVertexNormals()`) conforming smoothly to the real cortical envelope, paired with crisp `buildVesselTree` Coronal & Lambdoid suture arcs.
3. **Align Axial Cut Slice Elevation Directly With Deep Parenchymal Lesions (`Basal-Ganglia-ICH`)**:
   - When using interactive `Axial Cut` surgical clipping on `brain-anatomical.glb`, set `slicePos` (`~0.05`) so the horizontal clip plane passes strictly through the ganglionic level (exposing `right-insula`, `right-internal-capsule`, `thalamus`, and `right-lateral-ventricle`), and use clean smooth analytical hematoma volumes positioned flush at that cut plane with zero surface-intersection striping.
