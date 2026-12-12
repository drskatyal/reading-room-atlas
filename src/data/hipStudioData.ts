import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const HIP_STUDIO_DEF: Studio3DDefinition = {
  id: 'hip-fai',
  organSystem: 'msk',
  modalities: ['MRI', 'CT', 'X-Ray'],
  regionBadge: '3D PRESERVATION STUDIO · ACETABULUM & FEMORAL HEAD',
  titlePrefix: 'Hip FAI & ',
  titleItalic: 'Acetabular Labrum 3D',
  tagline:
    'Sculpted 3D Acetabulum, Horseshoe Lunate Cartilage, 12-Hour Labrum & Proximal Femur animating Cam, Pincer, Mixed FAI, Labral Tear, Delamination, Ligamentum Teres & AVN',
  displacedLabel: 'Cut-Out / Impinge',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/pathology/hip/femoral-head-avn-mri.jpg',
  realCaseTitle: 'Clinical Hip Correlation · Femoral Head Osteonecrosis & Joint MRI',
  audioUrl: '/audio/hip/slide-01.mp3',
  cameras: [
    { id: 'enface', label: 'Acetabulum En-Face', pos: [-3.8, -1.5, 2.1], target: [0.1, 0.12, 0.04] },
    { id: 'ap', label: 'Anterior Hip', pos: [-0.25, 0.12, 5.1], target: [-0.25, -0.16, 0] },
    { id: 'dunn', label: '45° Dunn Cam View', pos: [-2.85, 1.55, 3.85], target: [-0.28, 0.08, 0.08] },
    { id: 'above', label: 'Axial Top-Down', pos: [-0.25, 4.9, 0.85], target: [-0.25, 0.05, 0] },
  ],
  classification: {
    whyUsed:
      'Separates osseous Femoroacetabular Impingement morphology (Cam pistol-grip vs Pincer overcoverage vs Mixed) from secondary anterosuperior labral tears, outside-in chondral delamination, ligamentum teres microinstability, and femoral head osteonecrosis (Steinberg/Ficat) to determine hip preservation arthroscopy vs periacetabular osteotomy vs arthroplasty.',
    gradedOn:
      'Alpha angle on radial/45° Dunn views (> 55–60° = Cam), Lateral Center-Edge Angle LCEA (> 40° = Pincer, < 20° = Dysplasia), Tönnis roof angle, acetabular version (crossover/posterior wall signs), joint space width (< 2 mm contraindication to hip arthroscopy), and Steinberg/Ficat AVN subchondral collapse stage.',
    readingIt:
      'Always evaluate BOTH sides of the joint: radial PD-FS around the femoral neck clock face (1–2 o’clock peak Cam bump), AP pelvis for LCEA/Tönnis/crossover sign, and direct MRA/3T PD-FS for anterosuperior 12:30–3:00 labral base tears, paralabral cysts, and low-signal acetabular chondral delamination.',
    pitfalls:
      'Never overcall a physiologic 8 o’clock posteroinferior or anteroinferior sublabral sulcus as a labral tear, never confuse a subchondral insufficiency fracture (SIF) or transient osteoporosis (BMES) with classic double-line AVN, and always check minimum joint space width (< 2 mm predicts arthroscopic failure).',
  },
  dictationTemplate:
    'MRI / MR ARTHROGRAM RIGHT HIP (FAI PROTOCOL)\nFEMORAL MORPHOLOGY: Anterosuperior (1:30 o’clock) femoral head-neck cam asphericity with radial alpha angle 68° and reduced anterior head-neck offset (4 mm).\nACETABULAR COVERAGE: Normal lateral center-edge angle (33°) and Tönnis angle (5°); anteverted acetabulum without crossover sign.\nLABRUM & CARTILAGE: Full-thickness anterosuperior (1–2:30 o’clock) chondrolabral base tear with small 7 mm paralabral cyst and focal anterosuperior acetabular chondral delamination (< 1 cm²); preserved minimum joint space (4 mm).\nLIGAMENTUM TERES & MARROW: Intact ligamentum teres; no femoral head osteonecrosis.\nIMPRESSION: Cam-type femoroacetabular impingement (alpha angle 68°) with anterosuperior labral tear, paralabral cyst, and focal acetabular chondral delamination. Preserved joint space (> 2 mm); candidate for hip preservation arthroscopy.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · CONGRUENT HIP',
      title: 'Normal Hip & Acetabular Clock',
      shortSubtitle:
        'Spherical femoral head with crisp concave neck offset (α < 50°), horseshoe lunate cartilage, flush labrum, TAL & ligamentum teres.',
      definition:
        'Congruent ball-and-socket femoroacetabular articulation with symmetric ~126° neck-shaft angle, concave anterosuperior head-neck offset, ~18° acetabular anteversion, intact horseshoe lunate cartilage surrounding an open central cotyloid fossa, and circumferential labral suction seal bridged inferiorly by the transverse acetabular ligament.',
      onImaging: [
        'Radial / 45° Dunn alpha angle < 50° with smooth concave anterosuperior femoral head-neck junction.',
        'AP pelvis LCEA 25–39°, Tönnis roof angle 0–10°, and normal uniform joint space (3.5–5 mm).',
        'Homogeneously dark triangular labrum seated flush on the rim with intact taut ligamentum teres.',
      ],
      whatItMeans:
        'Baseline anatomical reference — toggle Explode or isolate Acetabulum / Femoral Head to inspect the horseshoe lunate cartilage, open cotyloid fossa, fovea capitis, and 12-hour clock face.',
      fragments: [
        'Acetabulum & AIIS',
        'Horseshoe Lunate Cartilage',
        '12-Hour Labrum + TAL',
        'Proximal Femur',
        'Ligamentum Teres',
      ],
    },
    {
      id: 'Cam',
      pillLabel: 'Cam',
      kicker: 'FEMORAL FAI · 1–2 O’CLOCK BUMP',
      title: 'Cam Impingement (Pistol-Grip)',
      shortSubtitle:
        'Anterosuperior femoral head-neck asphericity (α > 60°) jamming into the acetabular rim during flexion & internal rotation.',
      definition:
        'Osseous prominence at the anterosuperior (1–2 o’clock) femoral head-neck junction abolishing normal head-neck concavity; during hip flexion and internal rotation, the aspherical cam bump enters the socket and shears the anterosuperior acetabular cartilage off the subchondral bone ("outside-in" injury).',
      onImaging: [
        'Radial oblique MRI or 45° Dunn radiograph shows alpha angle > 55–60° (highest at 1:30 o’clock) and femoral head-neck offset < 8 mm (offset ratio < 0.17).',
        'Classic anterosuperior femoral neck fibrocystic change ("herniation pit" / synovial impingement cyst) and subchondral sclerosis.',
        'Outside-in anterosuperior acetabular chondral delamination + chondrolabral base tear.',
      ],
      whatItMeans:
        'Treated with arthroscopic femoral osteochondroplasty (femoroplasty — animated directly by the CSG Cam cut-out wedge!) paired with labral repair when joint space > 2 mm.',
      fragments: [
        'Proximal Femur (Resection Bed)',
        'Cam Anterosuperior Bump (α > 65°)',
        'Irritated Anterosuperior Labrum',
      ],
    },
    {
      id: 'Pincer',
      pillLabel: 'Pincer',
      kicker: 'ACETABULAR FAI · OVERCOVERAGE',
      title: 'Pincer Overcoverage & Os Acetabuli',
      shortSubtitle:
        'Excessive anterosuperior or global acetabular rim coverage (LCEA > 40°) crushing the labrum & causing contrecoup wear.',
      definition:
        'Focal (acetabular retroversion) or global (coxa profunda / protrusio acetabuli) overcoverage of the femoral head by the acetabular rim, trapping and crushing the labrum between the prominent rim and femoral neck with secondary rim ossification or os acetabuli stress fragmentation.',
      onImaging: [
        'AP pelvis: LCEA > 40°, negative Tönnis angle (< 0°), and in focal retroversion the "Crossover Sign" (figure-of-8) + "Ischial Spine Sign" + "Posterior Wall Sign".',
        'Crushed, degenerated, or intrasubstance-ossified anterosuperior labrum ± discrete anterosuperior os acetabuli rim fragment.',
        'Linear femoral neck abutment indentation and focal posteroinferior contrecoup cartilage thinning.',
      ],
      whatItMeans:
        'Arthroscopic acetabular rim trimming (acetabuloplasty) with labral refixation — avoid over-resecting rim if retroversion is true global posterior deficiency (PAO territory).',
      fragments: [
        'Acetabular Overcoverage Rim (LCEA > 40°)',
        'Os Acetabuli Rim Fragment',
        'Crushed Anterosuperior Labrum',
      ],
    },
    {
      id: 'Mixed',
      pillLabel: 'Mixed',
      dividerAfter: true,
      kicker: 'MOST COMMON FAI (~80–85%)',
      title: 'Mixed Cam + Pincer FAI',
      shortSubtitle:
        'Combined anterosuperior femoral Cam bump and acetabular Pincer overcoverage accelerating chondrolabral breakdown.',
      definition:
        'Coexistence of femoral head-neck Cam asphericity (α > 60°) and focal or global acetabular Pincer overcoverage (LCEA > 40° or focal cranial retroversion), representing the majority of symptomatic young-adult FAI hips.',
      onImaging: [
        'Simultaneous elevated radial alpha angle (> 60°) on Dunn/radial MRI AND elevated LCEA (> 40°) or positive cranial crossover sign on AP pelvis.',
        'Severe anterosuperior 12:30–3:00 labral crushing/detachment with deep acetabular chondral delamination.',
        'Always verify preserved ≥ 2 mm joint space and Tönnis OA grade 0–1 before recommending hip preservation.',
      ],
      whatItMeans:
        'Requires dual-sided arthroscopic correction: femoral Cam osteochondroplasty + controlled acetabular rim recession + anatomic labral repair to prevent residual impingement failure.',
      fragments: [
        'Cam Pistol-Grip Cut-Out',
        'Pincer Overcoverage Rim',
        'Crushed/Torn 12:30–3 Labrum',
      ],
    },
    {
      id: 'Labral-Tear',
      pillLabel: 'Labral Tear',
      kicker: '12:30–3:00 · PARALABRAL CYST',
      title: 'Anterosuperior Labral Tear & Cyst',
      shortSubtitle:
        'Chondrolabral detachment at the 1–3 o’clock zone with fluid cleft & multilocular paralabral ganglion cyst.',
      definition:
        'Full-thickness separation at the anterosuperior (12:30–3:00 o’clock) chondrolabral junction — the biomechanical epicenter of FAI and dysplasia — permitting pressurized synovial fluid to extrude through the tear base into a lobulated extra-articular paralabral ganglion cyst.',
      onImaging: [
        'Direct MR arthrogram (T1-FS) or high-res 3T PD-FS: fluid/contrast cleanly undercutting the 1–3 o’clock labral base or splitting the labral substance.',
        'Multilocular T2-bright paralabral ganglion cyst abutting the anterosuperior capsule (100% specific secondary sign of a labral tear!).',
        'Subjacent acetabular rim subchondral marrow edema or geodes.',
      ],
      whatItMeans:
        'Arthroscopic labral suture-anchor repair (or reconstruction if calcified/hypoplastic) plus cyst decompression AND correction of the underlying bony Cam/Pincer/dysplasia driver.',
      fragments: [
        'Detached Anterosuperior Labrum (12:30–3)',
        'Multilocular Paralabral Cyst',
        'Edematous Acetabular Rim',
      ],
    },
    {
      id: 'Chondral-Delam',
      pillLabel: 'Delam',
      kicker: 'CAM SHEAR · WAVE / CARPET SIGN',
      title: 'Acetabular Chondral Delamination',
      shortSubtitle:
        'Outside-in shearing of anterosuperior hyaline cartilage off subchondral bone forming a buckled "carpet" flap.',
      definition:
        'Debonding of the deep calcified layer of anterosuperior (12:30–3:00 o’clock) acetabular hyaline cartilage from the underlying subchondral plate caused by repetitive Cam shear — creating an arthroscopically palpable "wave" or peeling "carpet" flap.',
      onImaging: [
        'Thin linear high-T2 fluid or MRA contrast tracking BETWEEN the deep cartilage layer and dark subchondral bone plate at the anterosuperior dome ("inverted Oreo" / fluid-undercutting sign).',
        'Hypointense thickened/buckled cartilage band ("hypointense interface sign") on intermediate-weighted PD-FS even without visible contrast extravasation.',
        'Focal subchondral acetabular dome marrow edema directly deep to the delaminated zone.',
      ],
      whatItMeans:
        'Critical prognostic predictor: delamination area > 1–2 cm² or full-thickness exposed subchondral bone reduces arthroscopic survivorship and requires chondroplasty, microfracture, or biologic cartilage repair.',
      fragments: [
        'Delaminating Chondral Carpet Flap',
        'Exposed Anterosuperior Subchondral Dome',
        'Causative Cam Femoral Head',
      ],
    },
    {
      id: 'Lig-Teres',
      pillLabel: 'Lig Teres',
      dividerAfter: true,
      kicker: 'CENTRAL COMPARTMENT · MICROINSTABILITY',
      title: 'Ligamentum Teres Tear',
      shortSubtitle:
        'Partial fraying or complete foveal avulsion of the ligamentum teres causing hip microinstability & mechanical catching.',
      definition:
        'Traumatic, athletic (hyperabduction/external rotation in dancers/gymnasts), or degenerative disruption of the intra-articular ligamentum teres bridging the cotyloid fossa/TAL to the femoral fovea capitis — a key secondary stabilizer against microinstability.',
      onImaging: [
        'Coronal and axial oblique PD-FS / MRA: discontinuity, wavy laxity, thickened frayed fibers, or complete absence in the cotyloid fossa.',
        'Focal bone marrow edema at the medial femoral fovea capitis (avulsion footprint) or deep cotyloid fossa synovitis.',
        'Frequently coexists with borderline hip dysplasia (LCEA 20–25°) and anterosuperior labral tearing.',
      ],
      whatItMeans:
        'Arthroscopic radiofrequency debridement for painful partial-tear impingement; ligamentum teres reconstruction reserved for refractory microinstability.',
      fragments: [
        'Torn Acetabular Stump (Cotyloid Fossa)',
        'Foveal Avulsion Stump',
        'Cotyloid Fossa Hyperemia',
      ],
    },
    {
      id: 'AVN-Steinberg',
      pillLabel: 'AVN',
      kicker: 'OSTEONECROSIS · STEINBERG III–IV',
      title: 'Femoral Head AVN (Crescent Collapse)',
      shortSubtitle:
        'Superolateral weight-bearing osteonecrosis with MRI double-line sign & subchondral crescentic collapse wedge.',
      definition:
        'Ischemic necrosis of the superolateral weight-bearing femoral head progressing from early marrow infarction (Steinberg I–II) to subchondral fracture ("crescent sign", Steinberg III) and femoral head articular flattening/collapse (Steinberg IV) prior to secondary acetabular OA.',
      onImaging: [
        'Coronal T1 MRI: crisp geographic low-signal serpentine band outlining the superolateral weight-bearing necrotic segment (100% sensitive).',
        'T2-weighted MRI: pathognomonic "Double-Line Sign" (inner hyperintense granulation rim + outer dark sclerotic reactive rim).',
        'CT / Frog-Leg Lateral X-Ray: subchondral lucent "Crescent Sign" (Steinberg III) and cortical step-off/flattening (Steinberg IV); measure modified Kerboul combined necrotic arc angle.',
      ],
      whatItMeans:
        'Pre-collapse (Steinberg I–II, Kerboul < 200°): core decompression ± biologic/bone grafting. Post-collapse crescent/flattening (Steinberg III–IV): joint-preserving surgery fails reliably — counsel for total hip arthroplasty.',
      fragments: [
        'Femoral Head (Necrotic Trabecular Bed)',
        'Subchondral AVN Crescent Collapse Wedge',
        'Preserved Acetabular Socket',
      ],
    },
  ],
};

export const HIP_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * HIP FAI & ACETABULAR LABRUM 3D (8 FELLOWSHIP TYPES)
   * ========================================================================== */
  'hip-fai:Normal': {
    sequences: [
      {
        sequence: 'Radial Oblique PD-FS (Around Neck Axis)',
        appearance:
          'Spherical femoral head smoothly transitioning into a concave anterior/anterosuperior femoral neck (alpha angle < 50° across all 12–3 o’clock radial spokes) with crisp uniform 1.5–2 mm hyaline cartilage.',
      },
      {
        sequence: 'Coronal & Axial Oblique MRA / 3T PD-FS',
        appearance:
          'Homogeneously low-signal triangular fibrocartilaginous labrum seated flush along the horseshoe rim, transitioning smoothly into the transverse acetabular ligament across the 6 o’clock notch; taut low-signal ligamentum teres inserting into the fovea capitis.',
      },
      {
        sequence: 'Standing AP Pelvis & 45° Dunn X-Ray',
        appearance:
          'Symmetric 3.5–5 mm superolateral joint space, normal LCEA (25–39°), Tönnis sourcil angle 0–10°, anteverted acetabulum (anterior wall medial to posterior wall, no crossover sign), and smooth concentric Shenton arc.',
      },
    ],
    measurements: [
      {
        metric: 'Alpha Angle (Nötzli)',
        method:
          'Radial PD-FS or 45° Dunn view: fit best-fit circle to femoral head; measure angle between femoral neck midline axis and line from head center to point where anterior head-neck cortex exits the circle.',
        cutoff: '< 50° normal · 50–55° borderline · > 55–60° Cam morphology',
      },
      {
        metric: 'Lateral Center-Edge Angle (Wiberg LCEA)',
        method:
          'Standing AP pelvis (corrected for pelvic tilt): angle between vertical line through femoral head center and line from head center to lateral edge of acetabular sourcil.',
        cutoff: '< 20° dysplasia · 20–25° borderline · 25–39° normal · ≥ 40° Pincer',
      },
      {
        metric: 'Tönnis Acetabular Roof Inclination Angle',
        method:
          'AP pelvis: angle between horizontal inter-teardrop line and line connecting medial to lateral margin of weight-bearing acetabular sourcil.',
        cutoff: '0–10° normal · < 0° Pincer overcoverage · > 10° dysplasia',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Sublabral Sulcus (Recess)',
        differentiator:
          'Smooth, shallow (< 2 mm) partial cleft classically at 8 o’clock posteroinferior or anteroinferior (not 1–3 o’clock weight-bearing zone), without labral deformity, marrow edema, or paralabral cyst.',
      },
      {
        mimic: 'Supra-acetabular Fossa (Pseudodefect)',
        differentiator:
          'Smooth, sharply marginated 12 o’clock central roof osteochondral indentation filled cleanly with cartilage/fluid — normal developmental variant, NOT an osteochondral defect.',
      },
    ],
    surgeonChecklist: [
      'Report quantitative baseline angles: Radial Alpha angle (12–3 o’clock peak), AP LCEA, Tönnis angle, and femoral version if distal femoral condyles were imaged.',
      'Confirm preserved minimum superolateral joint space width (> 2 mm) and intact horseshoe lunate cartilage.',
      'Document normal anatomic variants (supra-acetabular fossa, stellate crease, 8 o’clock sublabral sulcus) explicitly to avoid unnecessary arthroscopic debridement.',
    ],
    synopticDictation:
      'MRI RIGHT HIP (BASELINE ANATOMY)\nOSSEOUS MORPHOLOGY: Spherical femoral head with preserved concave anterosuperior head-neck offset (peak radial alpha angle 44°). Normal acetabular coverage (LCEA 32°, Tönnis angle 5°) and anteversion.\nLABRUM & CARTILAGE: Circumferentially intact triangular acetabular labrum and transverse acetabular ligament without tear or paralabral cyst. Preserved horseshoe lunate and femoral head hyaline cartilage with normal joint space (4.2 mm).\nLIGAMENTUM TERES & MARROW: Intact ligamentum teres; normal homogeneous fatty marrow without osteonecrosis.\nIMPRESSION: Normal hip MRI without femoroacetabular impingement, labral tear, or chondral loss.',
  },

  'hip-fai:Cam': {
    sequences: [
      {
        sequence: 'Radial Oblique PD-FS (1:00–2:30 O’Clock)',
        appearance:
          'Convex osseous bump ("pistol-grip" asphericity) at the anterosuperior 1–2 o’clock femoral head-neck junction obliterating normal neck concavity; look directly at the adjacent 1–2:30 acetabular rim for outside-in chondrolabral shear.',
      },
      {
        sequence: '45° Dunn & Frog-Leg Lateral X-Ray / 3D CT',
        appearance:
          'Gold-standard radiographic profiling of anterosuperior Cam bump; reveals loss of anterior head-neck offset, prominent femoral bump, and frequent anterosuperior femoral neck cortical sclerosis or "herniation pit" fibrocystic lucency.',
      },
      {
        sequence: 'Coronal / Sagittal PD-FS & T1-FS MRA',
        appearance:
          'Secondary FAI triad: anterosuperior Cam bump + anterosuperior chondrolabral base tear + deep anterosuperior acetabular chondral delamination (± subchondral marrow edema).',
      },
    ],
    measurements: [
      {
        metric: 'Peak Radial Alpha Angle',
        method:
          'Measure across radial MRI clock-face slices from 12 o’clock to 3 o’clock (true peak Cam deformity is almost always at 1:30–2:00 o’clock — single axial-oblique cuts underestimate alpha by 8–12°!).',
        cutoff: '> 55° abnormal · ≥ 60° definitive Cam FAI (high chondral injury risk)',
      },
      {
        metric: 'Anterior Head-Neck Offset & Offset Ratio',
        method:
          'Axial-oblique / 45° Dunn: parallel tangent to anterior femoral head minus parallel tangent to anterior neck cortex (offset); divide by femoral head diameter (ratio).',
        cutoff: 'Offset < 8 mm or Offset Ratio < 0.17 confirms Cam morphology',
      },
      {
        metric: 'Minimum Joint Space Width (JSW)',
        method: 'Standing AP pelvis across weight-bearing superolateral sourcil.',
        cutoff: '< 2.0 mm JSW = strong contraindication to hip preservation arthroscopy',
      },
    ],
    mimics: [
      {
        mimic: 'Slipped Capital Femoral Epiphysis (SCFE) Remodeling',
        differentiator:
          'Prior mild childhood SCFE creates a severe chronic pistol-grip deformity with posterior physeal tilt (Southwick slip angle) — evaluate physeal scar orientation and femoral retroversion.',
      },
      {
        mimic: 'Synovial Herniation Pit vs Osteoid Osteoma',
        differentiator:
          'FAI impingement fibrocystic change sits strictly in the anterosuperior cortical quadrant with thin sclerotic rim and minimal edema; osteoid osteoma shows intense surrounding marrow edema and central mineralized nidus.',
      },
    ],
    surgeonChecklist: [
      'Specify exact clock-face span and peak hour of the Cam bump (e.g., 12:30 to 3:00, peaking at 1:30 with alpha angle 68°) so arthroscopic femoroplasty avoids under-resection (leading cause of revision hip arthroscopy!).',
      'Report femoral version if available (femoral retroversion < 5° amplifies functional Cam impingement even at modest alpha angles).',
      'Grade anterosuperior acetabular chondral delamination area and verify preserved minimum joint space (> 2 mm).',
    ],
    synopticDictation:
      'MRI / CT RIGHT HIP (CAM FAI)\nFEMORAL MORPHOLOGY: Prominent anterosuperior femoral head-neck Cam osseous asphericity spanning 12:30 to 2:45 o’clock, peaking at 1:30 o’clock with radial alpha angle 69° and reduced anterior head-neck offset (4.2 mm; offset ratio 0.09). Small 5 mm anterosuperior fibrocystic impingement pit.\nACETABULUM: Normal lateral coverage (LCEA 31°, Tönnis 5°) without pincer overcoverage.\nLABRUM & CARTILAGE: Anterosuperior 1–2:30 chondrolabral junction tear with focal adjacent acetabular cartilage thinning; minimum joint space preserved at 3.8 mm.\nIMPRESSION: Cam-type femoroacetabular impingement (peak alpha angle 69° at 1:30 o’clock) with secondary anterosuperior labral tear. Preserved joint space (> 2 mm); candidate for arthroscopic femoroplasty and labral repair.',
  },

  'hip-fai:Pincer': {
    sequences: [
      {
        sequence: 'Standardized Standing AP Pelvis Radiograph',
        appearance:
          'Deep acetabular socket (coxa profunda: floor medial to ilioischial line; protrusio: femoral head medial to ilioischial line) OR focal cranial acetabular retroversion demonstrating the "Crossover Sign" (anterior wall projecting lateral to posterior wall superiorly), "Ischial Spine Sign", and "Posterior Wall Sign".',
      },
      {
        sequence: 'Axial CT / MRI (Acetabular Version)',
        appearance:
          'Quantifies true cranial (1–2 o’clock) vs central (3 o’clock) acetabular version (normal 15–20° anteversion; < 0° cranial retroversion = focal Pincer) and identifies anterosuperior os acetabuli rim stress ossicles.',
      },
      {
        sequence: 'Coronal & Sagittal PD-FS / MRA',
        appearance:
          'Blunted, crushed, or intrasubstance-ossified anterosuperior labrum; linear anterior femoral neck cortical indentation; and characteristic posteroinferior "contrecoup" acetabular-femoral cartilage loss from chronic posterior leverage.',
      },
    ],
    measurements: [
      {
        metric: 'Lateral Center-Edge Angle (LCEA)',
        method: 'Standing AP pelvis with neutral pelvic tilt (sacrococcygeal joint 1–3 cm above pubic symphysis).',
        cutoff: '> 40° Pincer overcoverage · > 45° severe global overcoverage',
      },
      {
        metric: 'Tönnis Roof Angle & Cranial Acetabular Version',
        method: 'AP pelvis sourcil inclination + axial CT/MRI at superior dome (1 cm below roof) and equatorial head center.',
        cutoff: 'Tönnis < 0° = overcoverage · Cranial version < 0° = focal retroversion Pincer',
      },
      {
        metric: 'Posterior Wall Coverage Index',
        method: 'AP pelvis: position of posterior acetabular wall relative to femoral head center.',
        cutoff: 'Posterior wall medial to head center ("Posterior Wall Sign") = true posterior deficiency (caution against rim trim!)',
      },
    ],
    mimics: [
      {
        mimic: 'Pelvic Tilt Artifact (False Crossover Sign)',
        differentiator:
          'Excessive anterior pelvic tilt (> 3–4 cm coccyx-to-symphysis distance) creates a FALSE crossover sign on AP X-ray — always verify neutral pelvic tilt and confirm true cranial retroversion on axial CT/MRI!',
      },
      {
        mimic: 'Acute Rim Fracture vs Os Acetabuli',
        differentiator:
          'Os acetabuli is a chronic stress-fracture/unfused secondary ossification center with smooth, corticated margins perpendicular to the weight-bearing dome — distinguish true rim fragment from labral calcification.',
      },
    ],
    surgeonChecklist: [
      'Differentiate FOCAL cranial anterosuperior overcoverage (safe for arthroscopic rim recession) vs TRUE GLOBAL ACETABULAR RETROVERSION with posterior wall deficiency (requires reverse PAO — arthroscopic rim trim causes iatrogenic instability!).',
      'Measure os acetabuli size and calculate residual LCEA if excised (must preserve LCEA ≥ 25° post-resection, or fixate large os acetabuli with screws!).',
      'Explicitly inspect the posteroinferior acetabulum for contrecoup chondral wear.',
    ],
    synopticDictation:
      'RADIOGRAPHS & MRI RIGHT HIP (PINCER FAI)\nACETABULAR COVERAGE: Acetabular overcoverage with LCEA 44°, negative Tönnis angle (−3°), and cranial anterosuperior crossover sign with preserved posterior wall coverage. Corticated 9 mm anterosuperior os acetabuli rim stress fragment at 2 o’clock.\nFEMORAL MORPHOLOGY: Normal spherical femoral head with concave neck offset (alpha angle 45°) and subtle linear anterior femoral neck abutment indentation.\nLABRUM & CARTILAGE: Crushed, intrasubstance-degenerated anterosuperior 12:30–3:00 labrum with focal posteroinferior contrecoup cartilage thinning; minimum joint space 3.4 mm.\nIMPRESSION: Pincer-type femoroacetabular impingement (LCEA 44°) with anterosuperior os acetabuli stress ossicle and crushed labrum. Evaluate for arthroscopic rim recession/os acetabuli management and labral refixation.',
  },

  'hip-fai:Mixed': {
    sequences: [
      {
        sequence: 'Standing AP Pelvis + 45° Dunn + Radial MRI',
        appearance:
          'Simultaneous femoral head-neck Cam convexity (radial alpha angle > 60° at 1:30 o’clock) AND acetabular Pincer overcoverage (LCEA > 40° or focal cranial retroversion crossover sign).',
      },
      {
        sequence: 'Sagittal & Axial Oblique PD-FS / MRA',
        appearance:
          'Severe combined anterosuperior (12:30–3:00) labral crushing and detachment paired with outside-in acetabular chondral delamination, subchondral acetabular cysts, and anterosuperior femoral neck fibrocystic change.',
      },
      {
        sequence: '3D CT Surface Modeling (Pre-Op Dynamic Mapping)',
        appearance:
          'Maps exact dual impingement collision zone between the anterosuperior Cam bump and overhanging anterosuperior acetabular rim, plus femoral/acetabular version (McKibbin index).',
      },
    ],
    measurements: [
      {
        metric: 'Dual Bony Indices (Alpha + LCEA)',
        method: 'Peak radial MRI alpha angle (12–3 o’clock) + neutral standing AP pelvis LCEA & Tönnis angle.',
        cutoff: 'Alpha > 55–60° AND (LCEA > 40° or cranial retroversion < 0°)',
      },
      {
        metric: 'McKibbin Combined Version Index',
        method: 'Femoral anteversion + central acetabular anteversion on low-dose hip-knee CT.',
        cutoff: 'Normal 25–45° · < 20° severe combined impingement · > 55° instability risk',
      },
      {
        metric: 'Tönnis OA Grade & Joint Space Width',
        method: 'Standing AP pelvis superolateral joint space + subchondral sclerosis/osteophytes.',
        cutoff: 'Tönnis Grade 0–1 & JSW > 2 mm = hip preservation · Tönnis ≥ 2 / JSW < 2 mm = poor arthroscopy outcome',
      },
    ],
    mimics: [
      {
        mimic: 'Isolated Cam or Isolated Pincer',
        differentiator:
          'Over 80% of symptomatic FAI hips are Mixed — always scrutinize the opposite side of the joint because leaving an unaddressed Cam bump behind after rim trim (or vice versa) is the #1 cause of failed hip arthroscopy.',
      },
      {
        mimic: 'Primary Osteoarthritis with Marginal Osteophytes',
        differentiator:
          'Diffuse joint space narrowing (< 2 mm), inferior femoral head/foveal osteophytes, and subchondral cysts indicate established OA rather than focal correctable Mixed FAI.',
      },
    ],
    surgeonChecklist: [
      'Quantify BOTH Cam (clock-face span + peak alpha angle) and Pincer (LCEA + Tönnis + cranial version + posterior wall sign) so dual osteoplasty is planned cleanly.',
      'Calculate safe acetabular rim resection depth (1 mm rim trim reduces LCEA by ~1–1.5°; preserve final LCEA ≥ 25–28°).',
      'Report Tönnis OA grade, minimum joint space width (mm), and acetabular chondral delamination area to confirm hip preservation candidacy.',
    ],
    synopticDictation:
      'MRI & RADIOGRAPHS RIGHT HIP (MIXED FAI)\nFEMORAL CAM: Anterosuperior 12:30–2:30 Cam bump with peak radial alpha angle 67° and offset ratio 0.10.\nACETABULAR PINCER: Focal anterosuperior overcoverage with LCEA 42°, Tönnis angle −2°, and cranial crossover sign with intact posterior wall.\nLABRUM & CARTILAGE: Complex anterosuperior 12:30–3:00 labral detachment/crushing with 8 × 10 mm anterosuperior acetabular chondral delamination; minimum joint space 3.2 mm (Tönnis Grade 0–1).\nIMPRESSION: Mixed Cam-Pincer femoroacetabular impingement with anterosuperior labral tear and focal acetabular chondral delamination. Candidate for arthroscopic combined femoroplasty, controlled rim recession, and labral repair.',
  },

  'hip-fai:Labral-Tear': {
    sequences: [
      {
        sequence: 'Direct MR Arthrogram (Oblique Axial & Sagittal T1-FS)',
        appearance:
          'Gold standard (~90–95% sensitivity): bright intra-articular gadolinium sharply separates the 12:30–3:00 anterosuperior labral base from the acetabular rim/hyaline cartilage (chondrolabral detachment) or tracks directly into an intrasubstance cleavage cleft.',
      },
      {
        sequence: 'Coronal & Sagittal T2-FS / PD-FS',
        appearance:
          'Multilocular, sharply marginated T2-hyperintense paralabral ganglion cyst protruding extra-articularly along the anterosuperior capsule/iliopsoas recess — nearly 100% specific for an underlying full-thickness labral tear!',
      },
      {
        sequence: 'Subchondral Rim & Bone Marrow',
        appearance:
          'Focal reactive subchondral marrow edema or tiny subchondral cysts along the 1–3 o’clock acetabular rim directly deep to the labral detachment.',
      },
    ],
    measurements: [
      {
        metric: 'Clock-Face Tear Extent (Acetabular Clock)',
        method:
          'Map strictly on sagittal oblique & radial slices using the transverse acetabular ligament (6 o’clock) and AIIS (2 o’clock) as anchors (standardized: 3 o’clock = always anterior!).',
        cutoff: 'Classic FAI/dysplasia zone = 12:30–3:00 o’clock (anterosuperior)',
      },
      {
        metric: 'Labral Tissue Quality & Width',
        method: 'Radial PD-FS perpendicular to rim.',
        cutoff: 'Normal width 4–6 mm · < 2–3 mm hypoplastic or calcified = reconstruction vs > 8 mm hypertrophic = dysplasia clue!',
      },
      {
        metric: 'Paralabral Cyst Size & Mass Effect',
        method: 'Measure max 3D diameter and check proximity to femoral neurovascular bundle / iliopsoas.',
        cutoff: 'Report exact mm; large anterior cysts can compress femoral nerve or mimic iliopsoas bursitis',
      },
    ],
    mimics: [
      {
        mimic: 'Physiologic Sublabral Sulcus',
        differentiator:
          'Located posteroinferiorly (8 o’clock) or anteroinferiorly, smooth linear margin < 1/3 labral width, NO paralabral cyst, NO subchondral edema, and NO adjacent chondral delamination.',
      },
      {
        mimic: 'Iliopsoas Tendon / Perilabral Recess',
        differentiator:
          'Normal perilabral recess lies on the OUTER capsular aspect between capsule and labrum (never undercutting the inner articular chondrolabral base).',
      },
    ],
    surgeonChecklist: [
      'Always dictate clock-face location using standardized Anterior = 3 o’clock notation (12 = superior, 3 = anterior, 6 = TAL, 9 = posterior) AND state morphology (chondrolabral detachment vs intrasubstance split vs complex/ossified).',
      'Identify the underlying osseous driver (Cam, Pincer, Mixed, or Hip Dysplasia LCEA < 25° — isolated labral repair without fixing dysplasia or FAI fails!).',
      'Report paralabral cyst location/size and labral tissue quality (repairable vs severely degenerated/hypoplastic needing graft reconstruction).',
    ],
    synopticDictation:
      'MR ARTHROGRAM RIGHT HIP (LABRAL TEAR)\nLABRUM: Full-thickness anterosuperior chondrolabral detachment spanning 12:30 to 3:00 o’clock with contrast imbibition through the labral base into an adjacent 14 × 9 mm multilocular anterosuperior paralabral ganglion cyst. Labral substance remains adequate caliber (5 mm) without calcification.\nCARTILAGE & BONE: Focal subchondral rim edema at 2 o’clock; intact remaining horseshoe lunate cartilage (JSW 4.0 mm). Evaluate underlying alpha angle (62°) and LCEA (31°).\nIMPRESSION: Full-thickness anterosuperior acetabular labral tear (12:30–3:00 o’clock) with 14 mm multilocular paralabral ganglion cyst, associated with underlying Cam morphology. Candidate for arthroscopic labral repair, cyst decompression, and femoroplasty.',
  },

  'hip-fai:Chondral-Delam': {
    sequences: [
      {
        sequence: 'Sagittal & Coronal T1-FS MRA / 3T PD-FS',
        appearance:
          'Pathognomonic "Inverted Oreo" / fluid-undercutting sign: bright linear gadolinium or joint fluid insinuating deep BETWEEN the dark subchondral acetabular roof and the peeled hyaline cartilage flap at 12:30–3:00 o’clock.',
      },
      {
        sequence: 'Intermediate-Weighted PD-FS (Non-Contrast 3T)',
        appearance:
          'Frequently subtle! Look for the "Hypointense Interface Sign" (abnormal dark thickened band of buckled, delaminated cartilage protruding subtly into the anterosuperior joint space) even when fluid does not enter the cleavage plane.',
      },
      {
        sequence: 'Subchondral Acetabular Dome',
        appearance:
          'Focal linear T2-bright subchondral bone marrow edema or tiny subchondral cystic change directly beneath the delaminated anterosuperior carpet zone.',
      },
    ],
    measurements: [
      {
        metric: 'Delamination Surface Area & Clock Span',
        method:
          'Measure anteroposterior length on sagittal oblique and mediolateral depth from rim inward on coronal/radial slices.',
        cutoff: '< 1 cm² favorable · > 1.5–2 cm² or full-thickness exposed bone = guarded arthroscopic survivorship',
      },
      {
        metric: 'Beck / ALAD Arthroscopic-MRI Grade',
        method: 'Correlate intact-surface softening/wave (Grade 1–2) vs debonded carpet flap (Grade 3) vs exposed subchondral bone (Grade 4).',
        cutoff: 'Grade 3 carpet flap → chondral stabilization/fibrin glue vs microfracture',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Chemical Shift / Truncation Artifact',
        differentiator:
          'Chemical shift spans uniformly along the frequency-encoding direction across the entire dome; true delamination is strictly focal at the 12:30–3:00 Cam impingement zone with adjacent labral detachment and subchondral edema.',
      },
      {
        mimic: 'Isolated Sublabral Cleft',
        differentiator:
          'Delamination propagates MEDIALLY across the lunate weight-bearing dome well beyond the chondrolabral junction.',
      },
    ],
    surgeonChecklist: [
      'Explicitly report anterosuperior acetabular chondral delamination ("carpet/wave sign") — MRI has modest sensitivity (~40–60%) unless actively sought, yet it is the #1 determinant of arthroscopic cartilage strategy (microfracture, fibrin adhesive, or biologic scaffold)!',
      'Estimate exact surface area (mm × mm) and whether the femoral head cartilage remains spared (bipolar kissing defects markedly worsen prognosis).',
      'Document causative Cam alpha angle and confirm residual joint space > 2 mm.',
    ],
    synopticDictation:
      'MR ARTHROGRAM RIGHT HIP (CHONDRAL DELAMINATION)\nCARTILAGE: Focal anterosuperior (12:30–3:00 o’clock) acetabular hyaline cartilage delamination measuring 12 × 8 mm with linear contrast undercutting the deep cartilage-bone interface ("carpet sign") and focal underlying subchondral dome edema. Femoral head articular cartilage remains intact; minimum joint space 3.6 mm.\nLABRUM & CAM: Contiguous anterosuperior chondrolabral junction tear associated with femoral Cam morphology (alpha angle 66°).\nIMPRESSION: Anterosuperior acetabular chondral delamination (12 × 8 mm carpet flap) secondary to Cam-type FAI with contiguous labral tear. Alert orthopedics for concomitant arthroscopic chondral stabilization/microfracture during femoroplasty and labral repair.',
  },

  'hip-fai:Lig-Teres': {
    sequences: [
      {
        sequence: 'Coronal & Axial Oblique PD-FS / MRA',
        appearance:
          'Complete tear: complete fiber discontinuity, empty cotyloid fossa, or retracted coiled low-signal stump. Partial tear: thickened (> 4–5 mm), irregular hyperintense frayed fibers with periligamentous synovitis inside the cotyloid fossa.',
      },
      {
        sequence: 'Fovea Capitis & Cotyloid Fossa (T2-FS)',
        appearance:
          'Focal bone marrow edema or subtle cortical avulsion irregularity directly at the medial femoral fovea capitis insertion ("foveal footprint edema") or reactive cotyloid fossa hyperemia.',
      },
      {
        sequence: 'Capsule & Instability Screen',
        appearance:
          'Screen anterior iliofemoral ligament thinning/redundancy, borderline acetabular dysplasia (LCEA 20–25°), and anterosuperior labral hypertrophy/tearing (classic hip microinstability triad).',
      },
    ],
    measurements: [
      {
        metric: 'Gray-Villar Tear Classification',
        method: 'Evaluate fiber continuity on coronal + axial oblique MRA/PD-FS across cotyloid origin to fovea capitis.',
        cutoff: 'Type I complete rupture · Type II partial frayed tear · Type III degenerative/chronic tear',
      },
      {
        metric: 'Dysplasia / Microinstability Angles',
        method: 'Measure AP LCEA, Tönnis angle, and anterior center-edge angle (False-Profile ACEA).',
        cutoff: 'LCEA < 25° or Tönnis > 10° strongly predisposes to secondary ligamentum teres overload',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Bifid / Two-Band Ligamentum Teres',
        differentiator:
          'The normal ligamentum teres frequently has 2–3 smooth parallel fascicles arising from the anterior/posterior notch margins — uniform low signal and taut foveal attachment exclude a partial tear.',
      },
      {
        mimic: 'Cotyloid Fossa Pulvinar Fat Pad & Synovial Fold',
        differentiator:
          'Normal fibrofatty pulvinar follows subcutaneous fat signal on T1/PD-FS without frayed ligamentous stumps or foveal marrow edema.',
      },
    ],
    surgeonChecklist: [
      'Distinguish partial frayed tear (often causes painful mechanical catching relieved by arthroscopic radiofrequency debridement) vs complete foveal avulsion with microinstability.',
      'Always evaluate hip stability architecture (LCEA, Tönnis angle, iliofemoral capsule, femoral anteversion) — ligamentum teres tears frequently unmask borderline dysplasia.',
      'Check for bony foveal avulsion fragment (especially post-dislocation!) or intra-articular loose bodies.',
    ],
    synopticDictation:
      'MRI / MRA RIGHT HIP (LIGAMENTUM TERES TEAR)\nLIGAMENTUM TERES: Complete disruption of the ligamentum teres near its femoral foveal insertion with a frayed, retracted cotyloid fossa stump and focal bone marrow edema at the fovea capitis (Gray-Villar Type I). No displaced osseous avulsion.\nSTABILITY & LABRUM: Borderline lateral acetabular coverage (LCEA 23°, Tönnis 10°) with mild anterosuperior labral fraying; preserved joint space (4.1 mm).\nIMPRESSION: Complete tear of the ligamentum teres with foveal footprint edema in the setting of borderline hip dysplasia. Correlate clinically for hip microinstability; candidate for arthroscopic debridement/capsular plication evaluation.',
  },

  'hip-fai:AVN-Steinberg': {
    sequences: [
      {
        sequence: 'Coronal & Sagittal T1-Weighted MRI',
        appearance:
          'Most sensitive sequence (~99%): crisp serpentine low-T1 reactive demarcation band surrounding a geographic superolateral weight-bearing necrotic femoral head segment (internal marrow stays fatty bright early, turning dark with necrosis/fibrosis).',
      },
      {
        sequence: 'Coronal T2-Weighted (Non-FS) & T2-FS MRI',
        appearance:
          'Pathognomonic "Double-Line Sign" on non-fat-suppressed T2: inner bright hypervascular granulation rim paired immediately with an outer dark sclerotic rim. Bright linear subchondral fluid cleft indicates subchondral fracture (Steinberg III)! Diffuse neck/intertrochanteric bone marrow edema correlates strongly with acute collapse and hip pain.',
      },
      {
        sequence: 'High-Resolution CT & Frog-Leg Lateral X-Ray',
        appearance:
          'Best modality to detect subtle subchondral fracture ("Crescent Sign" — Steinberg III / Ficat III) and millimeter-scale superolateral articular flattening/collapse (Steinberg IV) prior to acetabular joint-space narrowing (Steinberg V–VI).',
      },
    ],
    measurements: [
      {
        metric: 'Steinberg / ARCO Stage & Subchondral Collapse',
        method:
          'Correlate T1/T2 MRI + thin-slice CT for subchondral crescent fracture and depression depth (mm) + % articular surface involved.',
        cutoff: 'Stage I–II pre-collapse · Stage III crescent sign (no flattening) · Stage IV flattening (A < 2 mm, B 2–4 mm, C > 4 mm) · Stage V–VI acetabular OA',
      },
      {
        metric: 'Modified Kerboul Combined Necrotic Arc Angle',
        method:
          'Measure angular arc of necrotic segment on mid-coronal T1 MRI + mid-sagittal T1 MRI and SUM the two angles.',
        cutoff: '< 190° low collapse risk · 190–240° moderate · > 240° very high imminent collapse risk',
      },
      {
        metric: 'Contralateral Hip Screen',
        method: 'Always inspect bilateral femoral heads on large-FOV coronal T1/STIR pelvis sequence.',
        cutoff: 'AVN is BILATERAL in ~50–80% of nontraumatic cases (steroids, alcohol, sickle cell)!',
      },
    ],
    mimics: [
      {
        mimic: 'Subchondral Insufficiency Fracture (SIF)',
        differentiator:
          'SIF shows an irregular, discontinuous low-T1 line CONCAVE/parallel to the articular surface with massive diffuse marrow edema and NO geographic closed double-line ring (classic in older osteopenic women).',
      },
      {
        mimic: 'Transient Osteoporosis / Bone Marrow Edema Syndrome (BMES)',
        differentiator:
          'Diffuse homogeneous T2-bright edema throughout the femoral head & neck with ZERO discrete serpentine low-T1 demarcation band or subchondral collapse; self-limited (3–9 months).',
      },
    ],
    surgeonChecklist: [
      'CRITICAL DECISION POINT: Explicitly declare PRE-COLLAPSE (Steinberg I–II → core decompression/grafting candidate) vs POST-COLLAPSE / CRESCENT SIGN (Steinberg III–IV → high failure rate of core decompression; total hip arthroplasty discussion!).',
      'Report Modified Kerboul combined necrotic angle, exact subchondral depression depth (mm), and whether the acetabular cartilage/joint space is still preserved (Stage IV vs V).',
      'ALWAYS report the CONTRALATERAL femoral head status on every hip AVN MRI (asymptomatic contralateral Stage I–II AVN is frequently still in the salvageable core-decompression window!).',
    ],
    synopticDictation:
      'MRI & CT RIGHT HIP (FEMORAL HEAD OSTEONECROSIS)\nFEMORAL HEAD: Large geographic superolateral weight-bearing osteonecrosis involving ~38% of the femoral head articular dome with classic serpentine low-T1 demarcation and T2 double-line sign. Combined modified Kerboul necrotic angle measures 255° (high collapse risk).\nSUBCHONDRAL INTEGRITY: Distinct subchondral crescentic fracture cleft with 2.5 mm superolateral cortical depression/flattening (Steinberg Stage IV-B / Ficat Stage III) and reactive proximal femoral neck marrow edema.\nACETABULUM & CONTRALATERAL HIP: Preserved acetabular cartilage and joint space (no Stage V secondary OA). Contralateral left femoral head must be screened on coronal pelvis views.\nIMPRESSION: Steinberg Stage IV-B femoral head osteonecrosis with superolateral subchondral crescentic collapse (2.5 mm depression; Kerboul 255°). Post-collapse stage — orthopedic referral for arthroplasty vs reconstructive planning; evaluate contralateral hip.',
  },
};
