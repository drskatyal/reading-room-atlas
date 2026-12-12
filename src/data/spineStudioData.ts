import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const SPINE_STUDIO_DEF: Studio3DDefinition = {
  id: 'lumbar-spine',
  organSystem: 'msk',
  modalities: ['MRI', 'CT', 'X-Ray'],
  regionBadge: '3D SPINE STUDIO · L4–L5 MOTION SEGMENT & TLICS',
  titlePrefix: 'Lumbar Spine ',
  titleItalic: 'Disc, Stenosis & TLICS 3D',
  tagline:
    'Sculpted 3D L4–L5 Vertebrae, Annulus & Nucleus Pulposus, Thecal Sac & Exiting/Traversing Roots animating Disc Bulge, Protrusion, Extrusion, Sequestration, Far-Lateral, Spondylolysis & Burst-TLICS',
  displacedLabel: 'Pathology / Slip',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/cases/msk/lumbar-disc-extrusion-mri.jpg',
  realCaseTitle: 'Clinical Lumbar MRI Correlation · L4–L5 Disc Extrusion & Canal Stenosis',
  audioUrl: '/audio/curriculum/msk-spine-degen/slide-01.mp3',
  cameras: [
    { id: 'oblique', label: 'Posterolateral Canal', pos: [-3.75, 1.05, -1.75], target: [0.0, -0.04, -0.08] },
    { id: 'sagittal', label: 'Mid-Sagittal', pos: [-4.45, 0.05, -0.05], target: [0.0, -0.04, -0.08] },
    { id: 'axial', label: 'Axial Canal', pos: [0.0, 4.55, -0.55], target: [0.0, -0.04, -0.08] },
    { id: 'ap', label: 'Coronal Roots', pos: [0.0, 0.12, 4.45], target: [0.0, -0.04, -0.05] },
  ],
  classification: {
    whyUsed:
      'Standardizes lumbar disc herniation morphology (NASS/ASSR/ASNR consensus), quantifies central (Schizas), lateral recess, and foraminal (Lee) nerve root compression, separates isthmic spondylolysis (Meyerding) from degenerative listhesis, and triages thoracolumbar trauma with TLICS to guide conservative therapy vs microdiscectomy vs instrumented decompression and fusion.',
    gradedOn:
      'Circumferential bulge (> 25% / > 90°) vs focal herniation (< 25%), protrusion (base wider than dome) vs extrusion (dome wider than neck or cranio-caudal migration) vs sequestration (free detached fragment), exiting (L4) vs traversing (L5) root impingement, Pfirrmann disc grade (I–V), Modic endplate type (I–III), Schizas A–D, Lee 0–3, Meyerding I–IV, and TLICS (morphology + PLC + neurology).',
    readingIt:
      'Correlate sagittal T2, T1, and STIR with thin-slice axial T2 through every disc and pedicle level. Map the exact axial zone (central, subarticular/paracentral, foraminal, extraforaminal), trace the exiting root directly beneath the superior pedicle and the traversing root inside the lateral recess, and inspect sagittal T1 fat inside every neural foramen and across the pars interarticularis.',
    pitfalls:
      'Never confuse which root is compressed at L4–L5: a posterolateral (subarticular) herniation compresses the TRAVERSING L5 root, whereas a far-lateral (foraminal/extraforaminal) herniation compresses the EXITING L4 root. Never mistake a synovial facet cyst, Tarlov cyst, schwannoma, or conjoined nerve root for a sequestered disc fragment, and always use post-contrast T1-FS to distinguish enhancing postoperative epidural scar from non-enhancing recurrent disc herniation.',
  },
  dictationTemplate:
    'MRI LUMBAR SPINE WITHOUT CONTRAST (L4–L5 MOTION SEGMENT)\nALIGNMENT & MARROW: Normal lumbar lordosis without spondylolisthesis; preserved vertebral body heights and Modic Type II fatty endplate signal along L4–L5.\nL4–L5 DISC & CANAL: Pfirrmann Grade IV disc desiccation with a 7 mm right subarticular (posterolateral) disc extrusion migrating 8 mm caudally behind the upper L5 vertebral body. Moderate Schizas Grade C central canal narrowing and severe right lateral recess stenosis compressing and posteriorly displacing the right traversing L5 nerve root.\nNEURAL FORAMINA: Bilateral L4–L5 neural foramina remain patent (Lee Grade 0–1) with preserved perineural fat around the exiting L4 nerve roots.\nPOSTERIOR ELEMENTS: Intact bilateral L4 pars interarticulares; mild facet arthropathy without synovial cyst.\nIMPRESSION: Right posterolateral L4–L5 disc extrusion with caudal migration compressing the right traversing L5 nerve root. Correlate clinically for right L5 radiculopathy.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · L4–L5 MOTION SEGMENT',
      title: 'Normal L4–L5 Disc, Canal & Roots',
      shortSubtitle:
        'Intact L4–L5 endplates, hydrated Pfirrmann I–II disc, wide Schizas Grade A canal, and uncompressed exiting L4 & traversing L5 roots.',
      definition:
        'Anatomic L4–L5 lumbar motion segment demonstrating reniform vertebral bodies with smooth concave endplates, a concentric fibrocartilaginous annulus fibrosus enclosing a hydrated central nucleus pulposus, intact bilateral pars interarticulares and facet joints, a wide CSF-filled thecal sac, exiting L4 roots coursing beneath the L4 pedicles, and traversing L5 roots descending cleanly through the lateral recesses.',
      onImaging: [
        'Sagittal T2: tall, bright Pfirrmann Grade I–II disc with central intranuclear cleft and smooth concave posterior annular margin.',
        'Axial T2: Schizas Grade A central canal with freely floating cauda equina rootlets in abundant CSF and open subarticular lateral recesses.',
        'Sagittal T1 parasagittal cuts: keyhole-shaped neural foramina filled with bright epidural fat surrounding the exiting L4 dorsal root ganglion (Lee Grade 0).',
      ],
      whatItMeans:
        'Baseline anatomical reference — toggle Vertebrae vs Disc & Nerves or Explode to lock in the spatial rule separating the exiting L4 root (under L4 pedicle) from the traversing L5 root (behind L4–L5 disc).',
      fragments: [
        'L4 & L5 Vertebrae',
        'Annulus Fibrosus & Nucleus Pulposus',
        'Thecal Sac (Cauda Equina)',
        'Exiting L4 & Traversing L5 Roots',
      ],
    },
    {
      id: 'Disc-Bulge',
      pillLabel: 'Bulge',
      kicker: 'NASS > 25% (> 90°) · PFIRRMANN III–IV',
      title: 'Circumferential Disc Bulge',
      shortSubtitle:
        'Symmetric broad-based (> 25% / > 90°) annular extension beyond vertebral apophyses gently indenting the ventral thecal sac.',
      definition:
        'Generalized circumferential extension of outer annular disc tissue beyond the margins of the L4–L5 vertebral ring apophyses involving greater than 25% (> 90°) of the disc circumference, driven by Pfirrmann Grade III–IV nuclear desiccation and axial disc height loss without focal herniation.',
      onImaging: [
        'Axial T2: smooth, symmetric (> 90° circumferential) extension of the posterior disc contour evenly flattening the ventral thecal sac without focal dome or neck.',
        'Sagittal T2: mild-to-moderate disc height reduction and diminished T2 nuclear signal (Pfirrmann Grade III–IV) with possible Modic Type I/II endplate marrow change.',
        'Evaluate combined ligamentum flavum hypertrophy and facet arthropathy for circumferential Schizas central canal stenosis.',
      ],
      whatItMeans:
        'Strictly NOT a focal herniation by NASS/ASSR/ASNR standards — highly prevalent in asymptomatic adults and managed conservatively unless paired with flaval/facet overgrowth causing neurogenic claudication.',
      fragments: [
        'Circumferential Bulging Annulus (> 90°)',
        'Desiccated Nucleus Pulposus',
        'Indented Ventral Thecal Sac',
      ],
    },
    {
      id: 'Protrusion',
      pillLabel: 'Protrusion',
      kicker: 'NASS FOCAL < 25% · BASE > DOME',
      title: 'Posterolateral Disc Protrusion',
      shortSubtitle:
        'Broad-based focal right subarticular herniation (base wider than dome) indenting the right traversing L5 nerve root.',
      definition:
        'Localized displacement of disc material involving less than 25% (< 90°) of the disc circumference in which the maximal distance between the edges of the herniated material at its base is GREATER than any dimension of the displaced dome in the same plane.',
      onImaging: [
        'Axial T2: focal right subarticular (posterolateral) disc extension whose broad base along the parent disc exceeds the width and AP depth of the protruding dome.',
        'Direct indentation and mild posterior effacement of the right traversing L5 nerve root in the lateral recess while the exiting L4 root remains spared.',
        'Frequently accompanied by a focal T2-bright posterior annular fissure (high-intensity zone, HIZ) along the outer annulus.',
      ],
      whatItMeans:
        'First-line conservative therapy (physical therapy, NSAIDs, targeted transforaminal epidural steroid injection); microdiscectomy reserved for persistent refractory L5 radiculopathy or progressive weakness.',
      fragments: [
        'Broad-Based Subarticular Protrusion',
        'Irritated Right Traversing L5 Root',
        'Intact L4–L5 Annulus & Nucleus',
      ],
    },
    {
      id: 'Extrusion',
      pillLabel: 'Extrusion',
      kicker: 'NASS EXTRUSION · DOME > NECK + MIGRATION',
      title: 'Caudally Migrated Disc Extrusion',
      shortSubtitle:
        'Narrow-necked posterolateral extrusion (dome wider than neck) migrating caudally behind L5 and compressing the traversing L5 root.',
      definition:
        'Focal herniation through a full-thickness posterolateral annular fissure where the maximal dome diameter exceeds the width of the narrow pedunculated neck at the parent disc OR where disc material migrates superiorly or inferiorly beyond the L4–L5 disc space margins while maintaining continuity with the parent disc.',
      onImaging: [
        'Sagittal & Axial T2: narrow neck emerging from the right posterolateral L4–L5 annulus expanding into a bulbous caudally migrated dome behind the upper L5 vertebral body.',
        'Marked posterior displacement and compression of the right traversing L5 nerve root against the medial L5 pedicle and lamina (Lee Grade 3 lateral recess stenosis).',
        'Bright peripheral T2 rim or smooth peripheral enhancement on contrast MRI reflects vascularized granulation tissue mediating spontaneous resorption.',
      ],
      whatItMeans:
        'Classic cause of acute severe L5 radiculopathy (foot dorsiflexion / EHL weakness); paradoxically, large extrusions often resorb spontaneously via macrophage remodeling, though urgent microdiscectomy is indicated for progressive motor deficit or cauda equina syndrome.',
      fragments: [
        'Narrow-Necked Caudal Extrusion (Dome > Neck)',
        'Compressed Right Traversing L5 Root',
        'Translucent L4–L5 Posterior Window',
      ],
    },
    {
      id: 'Sequestration',
      pillLabel: 'Sequestration',
      dividerAfter: true,
      kicker: 'FREE EPIDURAL FRAGMENT · DETACHED',
      title: 'Sequestered Free Disc Fragment',
      shortSubtitle:
        'Completely detached nuclear fragment migrating inferiorly inside the epidural canal behind L5 with zero continuity to the parent disc.',
      definition:
        'Subtype of disc extrusion in which the displaced nuclear-annular tissue has lost ALL physical continuity with the parent L4–L5 intervertebral disc, forming an isolated free fragment migrating within the anterior or rarely posterior epidural space.',
      onImaging: [
        'Sagittal & Axial T2: crisp CSF/epidural cleft separating the caudally migrated retro-L5 ovoid fragment from the parent L4–L5 annular defect.',
        'Fragment sits T1-isointense and T2-iso-to-hyperintense (often brighter than the desiccated parent disc due to hydration/inflammation) compressing the right traversing L5 root.',
        'Post-contrast T1-FS: smooth thin peripheral rim enhancement around a completely non-enhancing necrotic disc core — differentiates sequestration from solid enhancing schwannoma or epidural abscess.',
      ],
      whatItMeans:
        'Critical pre-operative alert for the spine surgeon: dictate exact vertical migration distance (mm below the L4–L5 endplate) and medial/lateral position relative to the L5 pedicle so the free fragment is not missed during microdiscectomy.',
      fragments: [
        'Free Detached Sequestered Fragment',
        'Parent L4–L5 Annular Exit Fissure',
        'Compressed Right Traversing L5 Root',
      ],
    },
    {
      id: 'Far-Lateral',
      pillLabel: 'Far-Lateral',
      kicker: 'FORAMINAL / EXTRAFORAMINAL · EXITING L4 RULE',
      title: 'Far-Lateral Herniation (Exiting L4)',
      shortSubtitle:
        'Foraminal/extraforaminal herniation projecting into the right neural foramen and compressing the EXITING L4 nerve root!',
      definition:
        'Lateral disc herniation (7–12% of lumbar herniations) extending into the neural foramen (foraminal) or lateral to the pedicle outer border (extraforaminal / far-lateral), migrating slightly superiorly to directly compress the EXITING L4 nerve root and its dorsal root ganglion beneath the L4 pedicle.',
      onImaging: [
        'Parasagittal T1 (most sensitive view!): complete obliteration of bright perineural fat in the right L4–L5 neural foramen (Lee Grade 3) with superior displacement and deformity of the exiting L4 root.',
        'Axial T2: focal disc mass lateral to the right L4–L5 subarticular zone, leaving the central thecal sac and right traversing L5 root completely unobstructed!',
        'Classic boards rule: at L4–L5, a paracentral/subarticular disc compresses the TRAVERSING L5 root, whereas a far-lateral/foraminal disc compresses the EXITING L4 root.',
      ],
      whatItMeans:
        'Notorious radiology blind spot (frequently missed if you only inspect midline sagittal slices!) and requires a completely different surgical corridor (Wiltse paraspinal far-lateral approach instead of standard interlaminar laminotomy) to protect the facet joint.',
      fragments: [
        'Far-Lateral / Foraminal Herniation',
        'Compressed Right Exiting L4 Root (DRG)',
        'Spared Traversing L5 Root & Canal',
      ],
    },
    {
      id: 'Spondylolysis',
      pillLabel: 'Pars / Slip',
      kicker: 'ISTHMIC PARS DEFECT · MEYERDING GRADE II',
      title: 'Bilateral Pars Defect & Spondylolisthesis',
      shortSubtitle:
        'Bilateral L4 pars interarticularis defect ("Scottie Dog collar") with Grade II anterior L4 slip widening the AP spinal canal.',
      definition:
        'Bilateral osseous stress fracture/nonunion across the L4 pars interarticularis (spondylolysis) decoupling the anterior vertebral body, pedicles, and superior articular processes from the posterior lamina and spinous process, allowing the L4 body to slip anteriorly over L5 (Meyerding Grade II, 25–50% anterolisthesis).',
      onImaging: [
        'Oblique Lumbar X-Ray & Thin-Slice Sagittal CT: radiolucent collar across the neck of the "Scottie Dog" (pars interarticularis) with Meyerding Grade II (~30%) anterior translation of L4 over L5.',
        'Classic Sagittal MRI Boards Pearl: the detached posterior spinous arch stays behind, WIDENING the AP central spinal canal ("double canal" appearance) — unlike degenerative spondylolisthesis which narrows the central canal!',
        'Parasagittal T1: severe craniocaudal flattening of the L4–L5 neural foramina compressing the exiting L4 nerve roots horizontally beneath the forward-slipped L4 pedicles.',
      ],
      whatItMeans:
        'Differentiate acute stress reaction (pars marrow edema on STIR — braceable!) from chronic corticated nonunion with progressive listhesis or exiting L4 radiculopathy (candidate for instrumented decompression and interbody fusion).',
      fragments: [
        'Anterior L4 Complex (Grade II Slip)',
        'Detached L4 Posterior Arch (Pars Defect)',
        'Widened AP Central Canal & Sheared Disc',
      ],
    },
    {
      id: 'Burst-TLICS',
      pillLabel: 'Burst / TLICS',
      kicker: 'HIGH-ENERGY AXIAL LOAD · TLICS ≥ 5 SURGICAL',
      title: 'L5 Burst Fracture & Retropulsion (TLICS)',
      shortSubtitle:
        'Axial-load L5 vertebral burst fracture driving a sharp retropulsed posterior wall fragment into the canal with PLC rupture.',
      definition:
        'High-energy axial compression failure of BOTH the anterior and middle osteoligamentous columns of L5 with comminuted vertebral body height loss, widened interpedicular distance, a sharp triangular posterior-superior cortical wall fragment retropulsed into the spinal canal, and accompanying Posterior Ligamentous Complex (PLC) disruption (high TLICS surgical score).',
      onImaging: [
        'Sagittal & Axial CT: comminuted L5 body fracture involving the posterior vertebral cortex with a sharp retropulsed cortical wedge narrowing the spinal canal (> 40% AP canal compromise) and widened interpedicular distance on AP view.',
        'Sagittal STIR MRI (essential for TLICS!): high-T2 fluid tracking across the interspinous/supraspinous ligaments and facet capsules confirming complete PLC disruption (+3 points) plus anterior thecal sac indentation.',
        'TLICS Scoring: Burst morphology (+2) + Disrupted PLC (+3) + Incomplete/Cauda Equina neurologic deficit (+3) = Total 8/10 (TLICS ≥ 5 strongly mandates surgical decompression & stabilization!).',
      ],
      whatItMeans:
        'Surgical spine emergency — always quantify % canal compromise, kyphotic angulation, vertical laminar fracture (risk of entrapped dural tear/cauda equina rootlets!), and explicit TLICS component breakdown.',
      fragments: [
        'Collapsed Wedged L5 Body & Burst Fissures',
        'Retropulsed Middle-Column Wedge',
        'Torn PLC (TLICS +3) & Flattened Thecal Sac',
      ],
    },
  ],
};

export const SPINE_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * LUMBAR SPINE DISC, STENOSIS & TLICS 3D (8 FELLOWSHIP TYPES)
   * ========================================================================== */
  'lumbar-spine:Normal': {
    sequences: [
      {
        sequence: 'Sagittal T2-Weighted MRI',
        appearance:
          'Pfirrmann Grade I–II hydrated L4–L5 disc displaying bright central nucleus pulposus with a normal thin horizontal intranuclear cleft, sharp dark outer annular ring, smooth concave posterior border flush with the L4 and L5 posterior cortices, and uninterrupted CSF columns.',
      },
      {
        sequence: 'Axial T2-Weighted MRI (Disc & Pedicle Levels)',
        appearance:
          'Schizas Grade A central spinal canal (CSF clearly visible surrounding discrete, freely dispersed cauda equina rootlets), open bilateral subarticular lateral recesses cradling the traversing L5 roots, and thin symmetric ligamenta flava (< 3–4 mm).',
      },
      {
        sequence: 'Parasagittal T1-Weighted MRI & CT Bone Window',
        appearance:
          'Lee Grade 0 keyhole neural foramina with abundant bright epidural fat completely enveloping the exiting L4 nerve root and dorsal root ganglion beneath the intact L4 pedicle; continuous intact cortical bridge across both bilateral L4 pars interarticulares.',
      },
    ],
    measurements: [
      {
        metric: 'Central Canal AP Diameter & Schizas Grade',
        method:
          'Mid-sagittal and axial T2 at L4–L5 disc level: measure midsagittal AP osseous/thecal diameter and evaluate CSF-to-rootlet ratio.',
        cutoff: 'AP > 12–15 mm normal · Schizas Grade A = freely dispersed rootlets in abundant CSF',
      },
      {
        metric: 'Pfirrmann Disc Hydration Grade (I–V)',
        method: 'Mid-sagittal T2 evaluating nuclear T2 brightness, nucleus-annulus distinction, and disc height.',
        cutoff: 'Grade I–II bright homogeneous nucleus & normal height · Grade IV–V dark collapsed disc',
      },
      {
        metric: 'Lee Foraminal Stenosis Grade (0–3)',
        method: 'Parasagittal T1 at the medial-to-mid L4–L5 neural foramen beneath the L4 pedicle.',
        cutoff: 'Grade 0 = intact 360° perineural fat around exiting L4 root without contact',
      },
    ],
    mimics: [
      {
        mimic: 'Conjoined Lumbar Nerve Root',
        differentiator:
          'Two adjacent nerve roots sharing a common dural sleeve arising asymmetrically from the thecal sac — follows CSF/nerve signal identically on T1/T2 with asymmetric lateral recess widening, NOT a posterolateral disc herniation; flag pre-operatively to prevent iatrogenic root injury!',
      },
      {
        mimic: 'Basivertebral Venous Plexus & Epidural Veins',
        differentiator:
          'Symmetric midline posterior vertebral cortical notch and retro-vertebral venous plexus on axial T2 — smooth linear vascular geometry without mass effect on the thecal sac.',
      },
    ],
    surgeonChecklist: [
      'Explicitly establish vertebral numbering convention (count down from C2 or declare lowest fully formed lumbar disc as L5–S1, noting any lumbosacral transitional vertebra Castellvi type to prevent wrong-level surgery!).',
      'Confirm intact Pfirrmann I–II hydration, Schizas Grade A central canal, Lee Grade 0 neural foramina, and continuous bilateral pars interarticulares.',
      'Check conus medullaris termination level (normal T12–L2) and screen paraspinal psoas/retroperitoneal structures.',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (BASELINE L4–L5 ANATOMY)\nALIGNMENT & NUMBERING: Five non-rib-bearing lumbar vertebral bodies with normal lordosis and intact vertebral heights; conus medullaris terminates normally at L1.\nL4–L5 SEGMENT: Normal Pfirrmann Grade II disc hydration and height without bulge or herniation. Wide Schizas Grade A central spinal canal, patent lateral recesses around traversing L5 roots, and Lee Grade 0 bilateral neural foramina around exiting L4 roots. Intact pars interarticulares and facets.\nIMPRESSION: Normal L4–L5 motion segment without disc herniation, spinal stenosis, or spondylolysis.',
  },

  'lumbar-spine:Disc-Bulge': {
    sequences: [
      {
        sequence: 'Axial T2-Weighted MRI',
        appearance:
          'Symmetric broad-based (> 25% / > 90° of circumference) smooth extension of outer hypointense annular fibers beyond the L4 and L5 vertebral body ring apophyses, evenly effacing the anterior epidural fat and gently flattening the ventral thecal sac without a focal eccentric dome.',
      },
      {
        sequence: 'Sagittal T2 & T1-Weighted MRI (Modic & Pfirrmann)',
        appearance:
          'Pfirrmann Grade III–IV nuclear T2 hypointensity with mild-to-moderate disc height narrowing. Inspect adjacent L4–L5 endplates for Modic changes: Type I (T1 dark / T2-STIR bright vascular edema), Type II (T1 bright / T2 bright fatty conversion), or Type III (T1 dark / T2 dark sclerosis).',
      },
      {
        sequence: 'Combined Central Stenosis Assessment (Axial T2)',
        appearance:
          'Broad ventral disc bulge acts synergistically with posterior ligamentum flavum infolding (> 4 mm) and facet hypertrophy to produce concentric trefoil Schizas Grade B–D central spinal canal stenosis.',
      },
    ],
    measurements: [
      {
        metric: 'NASS / ASSR / ASNR Circumferential Threshold',
        method: 'Axial T2 at L4–L5 disc equator: measure angular arc of disc extension beyond the vertebral body ring apophyses.',
        cutoff: '> 25% (> 90°) symmetric extension = Disc Bulge · < 25% (< 90°) localized extension = Herniation',
      },
      {
        metric: 'Schizas Central Spinal Stenosis Grade (A–D)',
        method: 'Axial T2 qualitative assessment of CSF vs cauda equina rootlet crowding inside the dural sac.',
        cutoff: 'Grade A abundant CSF · Grade B rootlets occupy whole sac (CSF visible) · Grade C no visible rootlets (gray) · Grade D no rootlets & no posterior epidural fat',
      },
      {
        metric: 'Modic Endplate Marrow Type (I–III)',
        method: 'Pair sagittal T1, T2, and STIR directly deep to the L4 inferior & L5 superior endplates.',
        cutoff: 'Modic I = active inflammatory edema (most pain-associated; differentiate from discitis!) · Modic II = stable fatty marrow · Modic III = dense sclerosis',
      },
    ],
    mimics: [
      {
        mimic: 'Broad-Based Focal Disc Protrusion',
        differentiator:
          'A broad-based protrusion still involves < 25% (< 90°) of the disc circumference (eccentric focal mound), whereas a true disc bulge spans > 25%–50% symmetrically around the posterior rim.',
      },
      {
        mimic: 'Early Spondylodiscitis vs Modic Type I Endplate Edema',
        differentiator:
          'Modic Type I preserves crisp dark cortical endplate margins and shows a DARK degenerated disc on T2 (often with vacuum gas); infectious spondylodiscitis destroys the dark endplate cortex and creates a BRIGHT fluid-filled disc on T2/STIR with paraspinal phlegmon.',
      },
    ],
    surgeonChecklist: [
      'Strictly use NASS/ASSR/ASNR terminology ("circumferential disc bulge" rather than "bulging herniation") so clinical teams distinguish incidental degenerative bulging from focal surgical herniation.',
      'Grade combined central stenosis (Schizas A–D) incorporating ligamentum flavum thickening and facet arthropathy, plus bilateral lateral recess and Lee foraminal grades.',
      'Report Modic endplate type (I vs II vs III) and check for dynamic facet joint fluid (> 1.5 mm fluid cleft predicts occult dynamic instability on flexion-extension radiographs!).',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (L4–L5 DISC BULGE & STENOSIS)\nL4–L5 DISC: Pfirrmann Grade IV disc desiccation and mild height loss with Modic Type II endplate changes and a symmetric circumferential (> 90°) disc bulge effacing the ventral epidural fat.\nCANAL & FORAMINA: Combined with mild bilateral ligamentum flavum hypertrophy and facet arthropathy, there is moderate Schizas Grade B–C central canal stenosis without focal root impingement. Bilateral neural foramina show mild Lee Grade 1 narrowing without exiting L4 root compression.\nIMPRESSION: L4–L5 symmetric circumferential disc bulge with mild-to-moderate degenerative central stenosis (Schizas Grade B–C); no focal disc herniation.',
  },

  'lumbar-spine:Protrusion': {
    sequences: [
      {
        sequence: 'Axial T2-Weighted MRI',
        appearance:
          'Focal (< 25% / < 90° circumference) right subarticular (posterolateral) disc herniation whose base width along the parent disc is clearly WIDER than its AP depth or dome width; directly abuts and gently deflects the right traversing L5 nerve root within the lateral recess.',
      },
      {
        sequence: 'Sagittal T2-Weighted & STIR MRI',
        appearance:
          'Herniated contour remains strictly confined within the vertical boundaries of the L4 inferior and L5 superior endplates (zero cranio-caudal migration); look for a focal T2-bright posterior annular fissure (high-intensity zone, HIZ) directly within the outer posterior annulus.',
      },
      {
        sequence: 'Parasagittal T1-Weighted MRI',
        appearance:
          'Confirms preservation of bright perineural fat around the right exiting L4 nerve root high in the neural foramen (Lee Grade 0–1), isolating pathology strictly to the subarticular traversing L5 root.',
      },
    ],
    measurements: [
      {
        metric: 'Protrusion vs Extrusion Geometry (NASS)',
        method: 'Axial and sagittal T2: compare the base width along the parent disc against maximal dome width and craniocaudal height.',
        cutoff: 'Base width > dome width in ALL planes AND no migration beyond disc space = Protrusion',
      },
      {
        metric: 'Subarticular / Lateral Recess Stenosis (Lee / Bartynski)',
        method: 'Axial T2 at the level of the superior L5 articular facet and right traversing L5 root.',
        cutoff: 'Grade 1 contact without deviation · Grade 2 deviation/flattening · Grade 3 severe obliteration/compression of traversing L5 root',
      },
      {
        metric: 'AP Herniation Depth & Canal Compromise',
        method: 'Axial T2 from posterior vertebral ring tangent to posterior apex of the protrusion.',
        cutoff: 'Report exact AP depth (mm) and remaining midsagittal/lateral recess caliber',
      },
    ],
    mimics: [
      {
        mimic: 'Posterior Longitudinal Ligament (PLL) Ossification / Osteophyte Complex',
        differentiator:
          'Marginal endplate osteophytes are uniformly dark on all MRI pulse sequences and clearly calcified on CT, forming a hard disc-osteophyte bar rather than a soft focal nuclear protrusion.',
      },
      {
        mimic: 'Facet Joint Synovial Cyst',
        differentiator:
          'Arises POSTEROLATERALLY directly from a degenerated, fluid-filled L4–L5 facet joint with a bright T2 fluid center and dark fibrous/calcified capsule — NOT continuous with the anterior intervertebral disc.',
      },
    ],
    surgeonChecklist: [
      'Specify exact NASS axial zone (central, right subarticular/paracentral, foraminal, extraforaminal) AND exact affected nerve root (right TRAVERSING L5 nerve root!).',
      'Distinguish clearly between broad-based protrusion (base > dome, contained) vs extrusion (dome > neck or migrated).',
      'Document presence of an annular fissure (HIZ), Modic endplate edema, and grade of traversing root contact vs displacement/compression.',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (L4–L5 DISC PROTRUSION)\nL4–L5 DISC: Pfirrmann Grade III–IV disc desiccation with a 5 mm focal right subarticular (posterolateral) disc protrusion (base broader than dome, without craniocaudal migration) and a small posterior annular fissure.\nNEURAL IMPINGEMENT: The protrusion moderately narrows the right subarticular lateral recess, indenting and mildly displacing the right traversing L5 nerve root. Central canal remains mildly narrowed (Schizas Grade B); bilateral neural foramina and exiting L4 roots are preserved (Lee Grade 0).\nIMPRESSION: Right posterolateral L4–L5 disc protrusion indenting the right traversing L5 nerve root. Correlate for right L5 radiculopathy.',
  },

  'lumbar-spine:Extrusion': {
    sequences: [
      {
        sequence: 'Sagittal & Axial T2-Weighted MRI',
        appearance:
          'Full-thickness right posterolateral annular tear permitting a narrow-necked nuclear stalk to expand into a larger bulbous dome (dome > neck) migrating 8–12 mm caudally behind the upper L5 vertebral body, visibly displacing and flattening the right traversing L5 nerve root against the L5 pedicle/lamina.',
      },
      {
        sequence: 'Sagittal T1-Weighted MRI',
        appearance:
          'Isointense retro-vertebral epidural soft-tissue mass obliterating the bright anterior epidural fat behind the upper L5 body; trace carefully to verify thin stalk continuity back to the parent L4–L5 disc.',
      },
      {
        sequence: 'Post-Contrast T1-FS (Post-Operative / Problem-Solving)',
        appearance:
          'Smooth thin peripheral rim of enhancing vascularized granulation tissue outlining a NON-ENHANCING central extruded disc core — gold-standard differentiator from homogeneously enhancing postoperative epidural scar (fibrosis)!',
      },
    ],
    measurements: [
      {
        metric: 'Extrusion Criteria & Craniocaudal Migration',
        method: 'Sagittal and axial T2: measure neck width at parent annulus, maximal dome diameter, and vertical migration distance (mm) above or below the L4–L5 endplates.',
        cutoff: 'Dome > neck in ANY plane OR vertical migration beyond disc space = Extrusion',
      },
      {
        metric: 'Lee Lateral Recess & Canal Stenosis Grade',
        method: 'Axial T2 behind the L4–L5 disc and upper L5 vertebral body.',
        cutoff: 'Grade 3 severe compression/effacement of right traversing L5 root + Schizas Grade C central narrowing',
      },
      {
        metric: 'Cauda Equina Compression Red-Flag Check',
        method: 'Axial T2 across full cross-section of thecal sac at peak extrusion level.',
        cutoff: 'Schizas Grade C–D complete CSF obliteration + bilateral clumping -> STAT clinical correlation for cauda equina syndrome!',
      },
    ],
    mimics: [
      {
        mimic: 'Postoperative Epidural Fibrosis (Scar) vs Recurrent Disc Extrusion',
        differentiator:
          'Epidural scar enhances HOMOGENEOUSLY and briskly on early post-contrast T1-FS and retracts the thecal sac toward the laminectomy site; recurrent extruded disc shows NO central enhancement (only thin peripheral rim) and exerts outward mass effect.',
      },
      {
        mimic: 'Spinal Epidural Hematoma or Abscess',
        differentiator:
          'Epidural abscess demonstrates intense central DWI restricted diffusion (bright DWI, dark ADC), thick irregular rim enhancement, and adjacent discitis/osteomyelitis; disc extrusion shows continuity with the parent disc and no bone destruction.',
      },
    ],
    surgeonChecklist: [
      'Quantify exact craniocaudal migration distance (e.g., "migrates 10 mm caudally behind the upper half of L5") and verify continuity with parent disc (extrusion vs free sequestration).',
      'Explicitly name the compressed nerve root (right TRAVERSING L5 nerve root) and grade central canal compromise (screen STAT for cauda equina compression!).',
      'Report facet arthropathy, synovial cysts, and any prior laminectomy defect (if postoperative, recommend IV gadolinium T1-FS to exclude scar vs recurrent disc).',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (L4–L5 DISC EXTRUSION)\nL4–L5 DISC: Pfirrmann Grade IV disc desiccation with a 7 × 9 mm right subarticular disc extrusion (dome wider than neck) migrating 10 mm caudally behind the superior half of the L5 vertebral body while maintaining thin continuity with the parent disc.\nNEURAL IMPINGEMENT: Severe right lateral recess stenosis (Grade 3) with marked posterior displacement and compression of the right traversing L5 nerve root, plus moderate Schizas Grade C central canal narrowing. Bilateral neural foramina and exiting L4 nerve roots remain patent (Lee Grade 0–1).\nIMPRESSION: Right posterolateral L4–L5 disc extrusion with 10 mm caudal migration causing severe compression of the right traversing L5 nerve root. Correlate for acute right L5 radiculopathy and cauda equina symptoms.',
  },

  'lumbar-spine:Sequestration': {
    sequences: [
      {
        sequence: 'Sagittal & Axial T2-Weighted MRI',
        appearance:
          'Completely detached ovoid epidural disc fragment situated posteriorly behind the mid-L5 vertebral body with a crisp intervening cleft of CSF/epidural fat separating it from the parent L4–L5 annular tear. Often T2-hyperintense relative to the dark desiccated parent disc due to osmotic swelling and peripheral macrophage inflammation.',
      },
      {
        sequence: 'Sagittal & Axial T1-Weighted MRI',
        appearance:
          'Well-circumscribed epidural soft-tissue nodule isointense to parent disc replacing the normal anterior/anterolateral epidural fat behind the L5 body and compressing the right traversing L5 root medial to the L5 pedicle.',
      },
      {
        sequence: 'Post-Contrast T1-Weighted Fat-Suppressed MRI',
        appearance:
          'Thin, smooth circumferential peripheral rim enhancement from enveloping granulation tissue with a completely NON-ENHANCING avascular center — distinguishes free disc sequestration from solid homogeneously enhancing nerve sheath tumors (schwannoma/neurofibroma).',
      },
    ],
    measurements: [
      {
        metric: 'Fragment Dimensions & Migration Distance',
        method: 'Measure AP × Transverse × Craniocaudal dimensions (mm) and exact distance below the L5 superior endplate (or cranial behind L4) relative to the L5 pedicle.',
        cutoff: 'Complete discontinuity from parent disc in all planes = Sequestration (Free Fragment)',
      },
      {
        metric: 'Epidural Compartment Mapping',
        method: 'Axial T2: confirm anterior/anterolateral epidural location (95%) vs rare posterior epidural migration (behind thecal sac — easily mistaken for tumor or abscess!).',
        cutoff: 'Specify exact anterior vs posterolateral vs posterior epidural quadrant relative to thecal sac',
      },
    ],
    mimics: [
      {
        mimic: 'Spinal Schwannoma / Nerve Sheath Tumor',
        differentiator:
          'Schwannoma is typically intradural-extramedullary (or dumbbell neural foramen expanding bone!), shows SOLID vivid internal contrast enhancement (not thin peripheral rim), and lacks an adjacent parent annular tear.',
      },
      {
        mimic: 'Facet Joint Synovial Cyst & Tarlov Perineural Cyst',
        differentiator:
          'Synovial cyst abuts a severely degenerated posterior facet joint with fluid center; Tarlov cyst arises along the sacral/lumbar nerve root sleeve following pure CSF signal on all sequences with zero rim enhancement.',
      },
      {
        mimic: 'Epidural Abscess / Metastasis',
        differentiator:
          'Abscess restricts brightly on DWI with adjacent spondylodiscitis; epidural metastasis shows solid enhancement and accompanying destructive vertebral marrow infiltration on T1.',
      },
    ],
    surgeonChecklist: [
      'Flag "FREE SEQUESTERED FRAGMENT" prominently in the Impression — surgeons MUST know the fragment is detached and where it sits relative to the L5 pedicle so it is not left behind during microdiscectomy!',
      'Provide exact 3D dimensions and craniocaudal distance (mm) from the L4–L5 disc space AND confirm whether any second retained fragment exists.',
      'If migration is atypical (posterior epidural or far cranial), explicitly confirm smooth thin peripheral rim enhancement without solid internal enhancement to avoid unnecessary oncology workup.',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (L4–L5 SEQUESTERED DISC FRAGMENT)\nL4–L5 DISC & FREE FRAGMENT: Pfirrmann Grade IV disc desiccation with a right posterolateral annular tear and a completely detached, free sequestered disc fragment measuring 8 × 7 × 12 mm migrated inferiorly into the right anterolateral epidural canal directly medial to the right L5 pedicle (14 mm caudal to the L4–L5 disc space).\nNEURAL IMPINGEMENT: Severe compression and posterior deflection of the right traversing L5 nerve root with mild-to-moderate right anterolateral thecal sac indentation. Exiting L4 nerve roots remain uncompressed.\nIMPRESSION: Completely detached sequestered L4–L5 epidural disc fragment migrated 14 mm caudally medial to the right L5 pedicle, severely compressing the right traversing L5 nerve root. Alert spine surgery to exact retro-L5 fragment location for preoperative localization.',
  },

  'lumbar-spine:Far-Lateral': {
    sequences: [
      {
        sequence: 'Parasagittal T1-Weighted MRI (Primary Diagnostic Plane!)',
        appearance:
          'Obliteration of the normal bright triangular perineural fat inside the right L4–L5 neural foramen (Lee Grade 3) by an isointense disc mass protruding superolaterally directly beneath the L4 pedicle, visibly elevating, flattening, and deforming the exiting L4 nerve root and its dorsal root ganglion.',
      },
      {
        sequence: 'Axial T2 & T1-Weighted MRI',
        appearance:
          'Focal disc herniation located within the foraminal or extraforaminal (lateral to the outer pedicle cortex) zone at L4–L5; crucially, the central thecal sac and right subarticular traversing L5 nerve root remain completely free and surrounded by normal CSF/fat!',
      },
      {
        sequence: 'Coronal Oblique T2-FS / MR Neurography',
        appearance:
          'Directly profiles the outward course of the right L4 exiting root as it is draped and kinked superiorly over the extraforaminal disc extrusion, with subtle distal T2 hyperintense nerve root edema.',
      },
    ],
    measurements: [
      {
        metric: 'Lee Foraminal Stenosis Grade (0–3)',
        method: 'Parasagittal T1 through the right L4–L5 neural foramen (between L4 and L5 pedicles).',
        cutoff: 'Grade 0 normal fat · Grade 1 obliteration in 2 opposing directions (AP or vertical) · Grade 2 4-direction fat loss without root collapse · Grade 3 morphological collapse/compression of exiting L4 root!',
      },
      {
        metric: 'Exiting vs Traversing Root Rule (L4–L5)',
        method: 'Map axial herniation zone relative to the medial and lateral borders of the right L4/L5 pedicles.',
        cutoff: 'Subarticular/Paracentral = Traversing L5 root · Foraminal/Extraforaminal (Far-Lateral) = EXITING L4 root!',
      },
    ],
    mimics: [
      {
        mimic: 'Foraminal Schwannoma (Dumbbell Nerve Sheath Tumor)',
        differentiator:
          'Schwannoma is T2-bright, avidly and solidly enhancing, expands and smoothly remodels the bony neural foramen over time, and shows NO continuity with the L4–L5 intervertebral disc.',
      },
      {
        mimic: 'Normal Dorsal Root Ganglion (DRG) / Conjoined Root',
        differentiator:
          'Normal DRG sits smoothly in the upper keyhole beneath the L4 pedicle surrounded by symmetric bright T1 fat bilaterally — compare directly against the contralateral left L4–L5 foramen on parasagittal T1!',
      },
      {
        mimic: 'Far-Lateral Synovial Cyst or Osteophyte',
        differentiator:
          'Synovial cyst connects to the posterior facet joint; lateral vertebral osteophyte stays uniformly dark on T1/T2 and bridges the apophyseal margins on CT.',
      },
    ],
    surgeonChecklist: [
      'Always check the far-lateral parasagittal T1 and axial slices at EVERY lumbar level — extraforaminal herniations sit completely off the midline sagittal images and are a classic fellowship miss!',
      'Explicitly state "compresses the right EXITING L4 nerve root" (explaining anterior thigh pain, quadriceps weakness, and diminished patellar reflex — NOT L5 foot drop!).',
      'Alert the surgeon that the mass is foraminal/extraforaminal so they plan a Wiltse paraspinal far-lateral corridor rather than a standard interlaminar laminotomy (which risks resecting the facet joint and causing iatrogenic instability).',
    ],
    synopticDictation:
      'MRI LUMBAR SPINE (L4–L5 FAR-LATERAL / FORAMINAL HERNIATION)\nL4–L5 DISC & FORAMEN: Focal right foraminal and extraforaminal (far-lateral) disc extrusion measuring 7 × 8 mm extending superolaterally into the right L4–L5 neural foramen.\nNEURAL IMPINGEMENT: Complete obliteration of right foraminal perineural fat with superior displacement and morphological compression of the right EXITING L4 nerve root and dorsal root ganglion (Lee Grade 3 foraminal stenosis). The central spinal canal (Schizas Grade A) and bilateral TRAVERSING L5 nerve roots remain completely uncompressed.\nIMPRESSION: Right far-lateral (foraminal/extraforaminal) L4–L5 disc extrusion causing severe Lee Grade 3 compression of the right exiting L4 nerve root. Correlate for right L4 radiculopathy; notify spine surgery regarding far-lateral surgical approach.',
  },

  'lumbar-spine:Spondylolysis': {
    sequences: [
      {
        sequence: 'Thin-Slice Sagittal & Reverse-Gantry Axial CT',
        appearance:
          'Gold standard for osseous pars defect: crisp linear irregular cortical break through BOTH L4 pars interarticulares (inferior and slightly posterior to the L4 pedicles) with corticated margins in chronic nonunion ("Scottie Dog collar" on 45° oblique radiograph) and Meyerding Grade II (~30%) anterior translation of the L4 body over L5.',
      },
      {
        sequence: 'Mid-Sagittal T2-Weighted MRI ("Double Canal" Sign)',
        appearance:
          'Classic boards hallmark: because the bilateral pars defect decouples the posterior arch, the L4 spinous process and laminae STAY BEHIND while the L4 body slips forward — WIDENING the AP central spinal canal! (Contrast with degenerative spondylolisthesis where the intact arch moves forward with the body and NARROWS the central canal!)',
      },
      {
        sequence: 'Parasagittal T1 & STIR MRI',
        appearance:
          'Parasagittal T1 shows dramatic craniocaudal ("horizontal pancake") narrowing of the L4–L5 neural foramina pinching the exiting L4 nerve roots beneath the forward-slipped L4 pedicles (Lee Grade 3), plus "pseudo-bulge" uncovering of the posterior L4–L5 disc. STIR screens for acute bone marrow edema in early stress-reaction spondylolysis (Hollenberg Grade 1–2).',
      },
    ],
    measurements: [
      {
        metric: 'Meyerding Spondylolisthesis Grade (I–V)',
        method: 'Standing lateral X-ray or mid-sagittal CT/MRI: divide superior L5 endplate AP length into quarters and measure % anterior slip of the posterior-inferior L4 corner.',
        cutoff: 'Grade I = 1–25% · Grade II = 26–50% · Grade III = 51–75% · Grade IV = 76–100% · Grade V = > 100% spondyloptosis',
      },
      {
        metric: 'Hollenberg MRI Stress Grading (Acute vs Chronic)',
        method: 'Sagittal STIR & T1 across the pars interarticularis in young athletes.',
        cutoff: 'Grade 1 marrow edema only (intact cortex) · Grade 2 edema + incomplete fracture · Grade 3 edema + complete acute fracture · Grade 4 chronic nonunion without edema',
      },
      {
        metric: 'Dynamic Instability Translation',
        method: 'Standing flexion vs extension lateral radiographs measuring change in AP translation and angular motion.',
        cutoff: '> 3–4 mm dynamic translation or > 10–15° angular change confirms unstable spondylolisthesis',
      },
    ],
    mimics: [
      {
        mimic: 'Degenerative Spondylolisthesis (Intact Pars)',
        differentiator:
          'Degenerative listhesis (most common at L4–L5 in older females) has an INTACT pars with severe facet osteoarthritis; the posterior spinous arch slides anteriorly WITH the vertebral body, causing SEVERE CENTRAL CANAL STENOSIS (rather than AP canal widening!).',
      },
      {
        mimic: 'Facet Joint Space on Axial CT ("Double Facet" Sign)',
        differentiator:
          'True facet joints sit more posteriorly with smooth parallel articular cartilage and subchondral bone; a pars defect sits ANTERIOR to the facet joint at the mid-pedicle/arch junction with jagged, irregular, non-parallel margins ("incomplete ring sign").',
      },
    ],
    surgeonChecklist: [
      'Always state Etiology (isthmic bilateral pars defect vs degenerative intact pars), exact Meyerding Grade (and mm slip), and whether the AP central canal is WIDENED (isthmic) vs narrowed (degenerative).',
      'Explicitly inspect BOTH neural foramina on parasagittal T1: isthmic spondylolisthesis classically causes severe vertical foraminal stenosis compressing the EXITING L4 nerve roots (even when the central canal looks wide!).',
      'Comment on pars marrow edema on STIR (acute stress reaction vs chronic sclerotic nonunion) and disc space height / Modic changes for interbody fusion planning.',
    ],
    synopticDictation:
      'CT & MRI LUMBAR SPINE (ISTHMIC SPONDYLOLYSIS & GRADE II SPONDYLOLISTHESIS)\nPARS & ALIGNMENT: Chronic bilateral L4 pars interarticularis defects (bilateral spondylolysis) with Meyerding Grade II anterior spondylolisthesis of L4 on L5 (~30% anterolisthesis, 11 mm slip). No acute STIR marrow edema across the corticated pars margins (Hollenberg Grade 4).\nCANAL & FORAMINA: The detached L4 posterior arch remains posteriorly aligned, resulting in AP widening of the central spinal canal without significant central stenosis. Uncovering of the L4–L5 disc and forward shift of the L4 pedicles cause severe bilateral craniocaudal neural foraminal narrowing (Lee Grade 3) compressing both exiting L4 nerve roots.\nIMPRESSION: Bilateral L4 isthmic spondylolysis with Meyerding Grade II anterolisthesis and severe bilateral L4–L5 foraminal stenosis compressing the exiting L4 nerve roots. Recommend standing flexion-extension radiographs and spine surgery evaluation.',
  },

  'lumbar-spine:Burst-TLICS': {
    sequences: [
      {
        sequence: 'Thin-Slice Sagittal & Axial CT (Bone Window)',
        appearance:
          'Comminuted axial-load fracture of the L5 vertebral body involving BOTH the anterior and middle columns: depressed superior endplate, anterior cortical wedging, widened interpedicular distance on coronal/AP reformats, and a sharp triangular posterior-superior cortical wall wedge retropulsed posteriorly into the spinal canal.',
      },
      {
        sequence: 'Sagittal STIR / T2-FS MRI (PLC Gold Standard!)',
        appearance:
          'Mandatory for TLICS scoring! Bright fluid/edema disrupting the dark bands of the Posterior Ligamentous Complex (supraspinous ligament, interspinous ligament, ligamentum flavum, and facet joint capsules) = +3 TLICS points; directly visualizes indentation/compression of the anterior thecal sac and cauda equina rootlets by the retropulsed bone fragment.',
      },
      {
        sequence: 'Axial CT / T2 MRI (Vertical Laminar Fracture Screen!)',
        appearance:
          'Actively inspect the posterior L5 lamina for an accompanying vertical greenstick/complete laminar fracture — high risk of posterior dural laceration with entrapped cauda equina nerve rootlets during surgical reduction!',
      },
    ],
    measurements: [
      {
        metric: 'TLICS Total Score (Vaccaro — 0 to 10)',
        method:
          'Sum three domains: Morphology (Compression = 1, Burst = 2, Translation/Rotation = 3, Distraction = 4) + PLC Integrity (Intact = 0, Indeterminate = 2, Disrupted = 3) + Neurologic Status (Intact = 0, Nerve root = 2, Complete cord = 2, Incomplete cord or Cauda equina = 3).',
        cutoff: '≤ 3 Non-operative · 4 Surgeon discretion · ≥ 5 Strongly Operative (this case: Burst 2 + Disrupted PLC 3 + Cauda Equina/Root 2–3 = 7–8!)',
      },
      {
        metric: 'AP Spinal Canal Compromise %',
        method: 'Mid-sagittal & axial CT: divide AP thickness of retropulsed fragment by average normal AP canal diameter of adjacent L4 and S1 levels.',
        cutoff: 'Report exact % canal compromise (typically > 40–50% signals severe canal compromise)',
      },
      {
        metric: 'Local Kyphosis Angle & Anterior Body Height Loss',
        method: 'Sagittal CT: Cobb angle between superior endplate of L4 and inferior endplate of S1 (or L5 local wedge angle) plus % vertebral height loss.',
        cutoff: '> 50% vertebral height loss or > 20–25° local kyphosis strongly correlates with PLC failure & instability',
      },
    ],
    mimics: [
      {
        mimic: 'Simple Anterior Wedge Compression Fracture (AO A1)',
        differentiator:
          'Simple wedge compression involves ONLY the anterior column — the posterior vertebral body cortex remains 100% INTACT with zero retropulsion and normal interpedicular distance (TLICS Morphology = 1, not 2!).',
      },
      {
        mimic: 'Pathologic / Osteoporotic Fracture (Malignant vs Benign)',
        differentiator:
          'Pathologic burst fracture shows convex bulging of the entire posterior wall, pedicle marrow replacement (T1 dark), soft-tissue epidural mass, and loss of normal fatty marrow elsewhere; acute traumatic burst shows sharp cortical retropulsion fragments and high-energy history.',
      },
      {
        mimic: 'Chance (Flexion-Distraction) Fracture (AO B1/B2)',
        differentiator:
          'Horizontal tension failure propagating across ALL three columns (posterior spinous/pedicle split + distraction opening) with little or no axial retropulsion (TLICS Morphology = 4 Distraction!).',
      },
    ],
    surgeonChecklist: [
      'Dictate an EXPLICIT itemized TLICS breakdown (Morphology points + PLC MRI points + clinical Neurology placeholder) plus AO Spine thoracolumbar classification (A3 incomplete burst vs A4 complete burst + B2 PLC injury).',
      'Quantify exact % AP spinal canal narrowing by the retropulsed fragment, % anterior height loss, and local kyphotic angulation.',
      'Explicitly state presence or absence of a vertical posterior laminar fracture (alerts surgeon to entrapped dural tear / nerve roots before posterior decompression!) and screen the entire spine for non-contiguous secondary fractures (~10–15% incidence!).',
    ],
    synopticDictation:
      'CT & MRI LUMBAR SPINE (L5 BURST FRACTURE — TLICS EVALUATION)\nMORPHOLOGY (AO A4 / TLICS +2): Acute comminuted L5 vertebral body burst fracture with 35% anterior height loss, widened interpedicular distance, and a sharp 8 mm triangular posterior-superior cortical wall fragment retropulsed into the spinal canal, causing ~45% AP canal compromise and anterior indentation of the thecal sac.\nPOSTERIOR LIGAMENTOUS COMPLEX (TLICS +3): Sagittal STIR demonstrates complete disruption of the L4–L5 supraspinous and interspinous ligaments with facet capsular widening/edema (AO B2 tension-band injury). No vertical laminar fracture.\nTLICS SUMMARY: Morphology Burst (2) + Disrupted PLC (3) = Baseline 5 points prior to neurologic exam (7–8 points if root/cauda equina deficit present — TLICS ≥ 5 surgical threshold).\nIMPRESSION: Unstable acute L5 burst fracture with 45% canal retropulsion and MRI-confirmed PLC disruption (TLICS ≥ 5). Urgent spine surgery consultation for decompression and instrumented stabilization; screen remaining neuraxis for non-contiguous trauma.',
  },
};
