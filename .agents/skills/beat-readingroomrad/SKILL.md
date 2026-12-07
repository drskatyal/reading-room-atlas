---
name: beat-readingroomrad
description: Competitive design, 3D/MRI engineering, narrated voiceover, and finish-gate standard for building ReadingRoom Atlas modules that decisively outperform thereadingroomrad.com in elegance, clinical realism, simplicity, and teaching impact.
version: 1.0
---

# Competitive Playbook: Beating `thereadingroomrad.com`

## 1. Competitor Teardown (Verified Live Audit)

What `thereadingroomrad.com` gets right (why it feels classy and went viral):
1. **Museum-Obsidian & Champagne-Gold Aesthetic:** Deep midnight velvet background (`#060812` / `#0b0f1f`) with subtle blueprint/starfield depth, ivory display typography (`#f3efe6`), and warm champagne-gold italic accents (`#e4c37a`). Zero generic SaaS cyan boxes.
2. **Radical Chrome Restraint:** Inside a module (`/learn/<slug>`), the top bar has **at most 6 quiet controls** (`Back`, title + slide counter `01 / 27`, `Slides` drawer, `Present`). Zero permanent walls of 23 toggle switches.
3. **Keynote Slide-Storytelling Architecture:** Every module is a focused, linear, presenter-ready narrative (`Prologue` → `Anatomy` → `Protocol` → `Workstation` → `Pathology` → `Search Pattern` → `Structured Report` → `Cases`), navigable by keyboard (`←` / `→` / `Space` / `F` for Present).
4. **Dedicated Module Overview Page (`/modules/<slug>`):** 16:9 museum cover art on the left, clean serif title + concise clinical synopsis + warm gold `Start the module` pill CTA + `Present` button + scannable metadata grid on the right.

Where `thereadingroomrad.com` is weak (our unfair advantages to crush them):
1. **Simulated Images Only:** Every CT/MRI on their site is a synthetic illustration computed from an idealised model — **not real clinical MRI**. We ship **37 real, de-identified 3T clinical multi-sequence MRI stacks** (`Cor T1`, `Cor STIR`, `Sag T1`, `Sag STIR`, `Ax PD-FS`, `Ax T2-FS`, `Cor 3D GE`, `Cor T2 ACL`) with zero patient metadata.
2. **16 of 17 MSK Modules Are Locked ("Coming soon"):** Their Ankle (`The Mortise`), Shoulder (`The Cuff`), Knee (`The Rebuilt ACL`), Wrist (`Triangulum`) are all locked placeholders. All **6 of our MSK joints** are live, deep, and open immediately.
3. **No In-App Narrated Voiceover Tour:** They post voiceover videos externally on Instagram/TikTok, but inside their web player you read silent slides. We embed **real studio neural physician voiceover narration (`MP3`) directly inside every slide**, synchronized with animated 3D camera choreography, real clinical MRI slice sweeps, and crisp captions — turning every module into an interactive video masterclass AND ready-to-record presenter reel.

---

## 2. Non-Negotiable Visual & UX Design Contract

### Palette Tokens (Museum Obsidian — Default)
- `--bg-void`: `#060812` (deep midnight velvet canvas with subtle radial depth + faint 48px blueprint grid)
- `--bg-stage`: `#0b0f1d` (elevated viewport stage, `1px solid rgba(228, 195, 122, 0.12)`)
- `--bg-glass`: `rgba(12, 16, 30, 0.84)` with `backdrop-filter: blur(14px)`
- `--ink-primary`: `#f3efe6` (warm bone ivory)
- `--ink-secondary`: `#a6afc4` (quiet slate-silver)
- `--ink-muted`: `#6c768f`
- `--gold`: `#e4c37a` (champagne gold — primary CTA, italic display emphasis, active slide accent)
- `--gold-soft`: `rgba(228, 195, 122, 0.14)`
- `--case-crimson`: `#fb7185` (pathology tear/edema callout accent ONLY)
- `--clinical-teal`: `#5eead4` (subtle secondary physiological highlight ONLY)

### Typography
- **Display / Editorial Titles:** `Cormorant Garamond` (`400` regular + `500 italic` in champagne gold for key poetic nouns, e.g. `The *Mortise*`, `Real MRI *meets* 3D Anatomy`).
- **UI & Clinical Prose:** `Instrument Sans` (`400`, `500`, `600`) — clean sentence case, zero walls of text, max 65ch line length.
- **Technical Readouts (Slice `16/30`, `W 210 / L 105`, `01 / 12`):** `DM Mono`.

### Hard Chrome Budget (Finish Gate)
- **Landing Page (`/`):**
  - Clean 1-row minimal header (`ReadingRoom Atlas`, `Library`, `Modules`, `Workstation`, `Monograph` theme toggle).
  - Full-bleed editorial hero with bold serif headline, concise 1-sentence value prop, warm gold `Explore Flagship: The Mortise` CTA, and live interactive 3D/MRI preview stage.
  - **6 Museum 16:9 Module Cards** (`The Mortise · Ankle`, `The Pivot · Knee`, `The Cuff · Shoulder`, `The Carpus · Wrist`, `The Hinge · Elbow`, `The Socket · Hip`) — **NO 5-button clutter rows at the bottom of cards!** Clicking any card opens its clean Module Overview (`/modules/<joint>`).
- **Module Overview Page (`/modules/<joint>`):**
  - 2-column museum layout: 16:9 live/rendered cover preview on left; serif title (`The *Mortise*`), clinical synopsis, gold `Start Module` + `Play Narrated Tour` + `Present` buttons, and clean 4-column metadata strip (`12 Slides`, `Real 3T Sequences`, `Voiceover Included`, `Open Now`) + scannable chapter syllabus below.
- **Interactive Masterclass Player (`/learn/<joint>`):**
  - **Top bar: ≤ 6 controls total** (`< Modules`, `The Mortise · 01 / 12`, `Play Voiceover` toggle, `Labels` toggle, `Slides` drawer button, `Present` fullscreen button).
  - **Main Stage:** Clean 2-pane or full-bleed theatrical stage — NO permanent left sidebar of 23 switches!
    - On narrative slides (`02–09`): Compact floating/docked **Editorial Teaching Card** (bottom or slim left rail ≤ 290px with generous padding, 1 clear heading, 2–3 crisp bullets, 1 board pearl) + **Studio 3D Specimen** + **Real Multi-Sequence Clinical MRI** with synchronized callouts!
    - On Slide `01` (**Prologue**): Full-bleed cinematic cover with live gently-orbiting 3D specimen on the right, dramatic serif title + key specs + gold `Begin` / `Play Narrated Tour` buttons on the left!
    - On Slide `10` (**Free Workstation**): Full interactive 3D dissection (with collapsible `Layers` drawer) + all real clinical MRI sequences + synchronized `Labels On`.
    - On Slide `11` (**Structured Report & Blind Spots**): Clean single-column reading-room dictation template & blind-spot checklist.
    - On Slide `12` (**Board Cases & Quiz**): Interactive active-recall vignette & structure-locate quiz with instant explanation.
  - **Bottom Filmstrip / Narration Dock:** Subtle sleek bar with `← Prev`, `Play / Pause Narrated Walkthrough` (plays real MP3 voiceover + live waveform/progress bar + synchronized subtitle caption + auto-sweeps MRI slices & 3D angle), slide progress pills, and `Next →`.
  - **Keyboard Shortcuts:** `←` / `→` navigate slides, `Space` toggles narrated playback, `L` toggles 3D+MRI labels, `F` toggles Present (clean fullscreen mode for lectures / screen-recording IG & TikTok reels!).

---

## 3. Three.js & Real Clinical MRI Standards

1. **Museum-Lit Three.js Studio (`KneeSpecimen3D.tsx`):**
   - Warm champagne key light (`#fff3db`) + cool indigo rim light (`#6ea8fe`) + subtle warm bounce fill so cortical bone looks sculptural and tactile (like a museum marble/ivory cast, never flat plastic).
   - Smooth damped camera choreography when advancing slides + gentle slow turntable rotation on Prologue (`Slide 01`) or during narrated playback.
   - Non-overlapping gold/ivory 3D callout pills with thin hairlines when `Labels On` is active.
2. **Real De-Identified Clinical Multi-Sequence MRI (`ClinicalStackMriViewer.tsx`):**
   - Zero patient data (headerless `.bin.gz` pixel stacks + clean technical `manifest.json`).
   - During narrated playback, gently sweeps ±3–5 slices around the target anatomical landmark so the MRI feels alive like a real radiologist scrolling at a PACS workstation!
   - Crisp non-overlapping anatomical labels (ivory/gold) + crimson case-finding callouts strictly clamped inside viewport bounds.

---

## 4. Studio Voiceover Narration Pipeline

- Generate real, high-clarity consultant-radiologist MP3 voiceovers using `edge-tts` (`en-GB-RyanNeural`, calm, authoritative FRCR-consultant pacing, `-4%` rate) stored at `public/audio/<joint>/slide-01.mp3` ... `slide-12.mp3`.
- Keep each slide script **tight, punchy, and memorable (30–55 words, ~12–22 seconds)** — written like a master radiologist teaching at the viewbox, zero AI fluff, zero source attributions.
- In the player, clicking `Play Narration` plays the current slide's MP3, displays synchronized captions, smoothly animates the MRI slice sweep + 3D camera, and optionally auto-advances to the next slide when the audio finishes (with a clean `Auto-Advance` toggle).

---

## 5. Iterative Comparison & Finish Gate (Mandatory Before Scaling)

Before rolling out to all 6 joints:
1. Build **Flagship #1 (`The Mortise` — Ankle)** + **Landing (`/`)** + **Module Overview (`/modules/ankle`)** end-to-end with all 12 narrated slides and MP3 voiceovers.
2. Capture `1440×900` screenshots of:
   - `/` (Landing)
   - `/modules/ankle` (Module Overview)
   - `/learn/ankle` Slide 01 (Prologue), Slide 04 (ATFL / Lateral Ligaments with real Ax PD-FS + 3D + captions), Slide 07 (Pathology Case), Slide 10 (Workstation)
3. Inspect every screenshot side-by-side against `thereadingroomrad.com` screenshots (`step_13`, `step_55`, `step_63`, `step_65`, `step_69`).
4. Check all 6 **Finish-Gate Criteria**:
   - [ ] Does the first impression feel museum-classy (velvet obsidian + ivory serif + warm gold, zero cluttered cyan SaaS boxes)?
   - [ ] Is the top bar inside `/learn/ankle` ≤ 6 controls with zero permanent toggle-switch clutter?
   - [ ] Does `Play` play real studio voiceover MP3s with zero console/network errors while animating 3D + real clinical MRI?
   - [ ] Are real 3T clinical MRI sequences (`Cor T1`, `Cor STIR`, `Sag T1`, `Sag STIR`, `Ax PD-FS`, `Ax T2-FS`, `Ax T1`) sharp, zero-PHI, and accurately labeled?
   - [ ] Are zero labels clipped or overlapping at `1440×900`?
   - [ ] Is every detail upgraded in this `SKILL.md` (v1.1+) before scaling to `Knee`, `Shoulder`, `Wrist`, `Elbow`, and `Hip`?


## 9. Iteration Log & Empirical Refinements (v1.1 — Post Flagship #1 Side-by-Side Pass)

After building Flagship #1 (`Ankle — The Mortise`) and inspecting `1440×900` renders side-by-side against `thereadingroomrad.com`, we locked in three mandatory refinements before scaling to all 6 joints:

1. **Dedicated Left Editorial Column (Zero Viewport Overlap)**: Never float teaching cards (`position: absolute`) over the 3D specimen or real MRI viewport. Use a dedicated collapsible `340px` obsidian column to the left of the dual viewports so every 3D structure and MRI pixel remains 100% unobstructed.
2. **Focused Single-Pin Entry (All-Pins On-Demand Only)**: Always enter `anatomy` and `pathology` slides with `showAllLabels = false` so only the single focused callout highlights cleanly. Press `L` or click `Labels` in the top bar to reveal all pins on demand.
3. **Verified Cover Plates & Audio Asset Integrity**: Always bind hero/overview cover plates to each joint's verified `previewPlateSrc` and verify every slide's `audioUrl` MP3 (`>= 20 KB`, `200 OK`, `audio/mpeg`) in the automated Vitest suite before deploying.


## 10. Iteration Log v1.2 — Clinical Accuracy, Real Pathology MRIs & Sculptural 3D Clarity

1. **Pixel-Verified MRI Annotations Only**: Never approximate `(xPct, yPct, sliceFrac)` coordinates on clinical MRI stacks. Always render gridded PNGs (`u/v = 0.1..0.9`) directly from `.bin.gz` stacks, inspect with multimodal vision, and verify every anatomical pin dead-center on the exact tissue pixel. Remove any unverified pin rather than showing an inaccurate label.
2. **Real Clinical Pathology MRIs on Pathology Slides**: Never show a normal MRI scan on a pathology teaching slide. Every pathology slide must display a visually verified open-access CC-BY clinical pathology MRI case (`PathologyCaseMriPanel`) showing the actual tear/lesion, paired with a 1-click **"Compare Normal 3T"** toggle to flip to the scrollable normal 3T stack.
3. **Sculptural 3D Bone Clarity & Target Spotlighting**: Use 3-point + dual-rim studio lighting (`ACESFilmicToneMapping` at `1.08`, warm ivory key + cool sapphire rim + champagne counter-rim, `2048×2048` soft shadows, cortical normal scale `0.58`) AND automatic target soft-tissue spotlighting (`spotlightActive`, dimming unrelated soft tissues to `0.22` opacity while keeping bones sculpted and the focused structure luminous).
