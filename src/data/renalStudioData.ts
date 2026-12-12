import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const RENAL_STUDIO_DEF: Studio3DDefinition = {
  id: 'renal-bosniak' as Studio3DDefinition['id'],
  organSystem: 'abdomen',
  modalities: ['CT', 'MRI', 'Ultrasound'],
  regionBadge: '3D ONCOLOGY STUDIO · KIDNEY & BOSNIAK v2019',
  titlePrefix: 'Renal Bosniak v2019 & ',
  titleItalic: 'Renal Oncology 3D',
  tagline:
    'Coronal Hemisected Open-Interior Kidney with Cortex, Medullary Pyramids, Collecting System & Hilum Vessels animating Bosniak I, IIF, III, IV, Clear-Cell RCC (T3a Thrombus) & AML',
  displacedLabel: 'Open Cut-Out',
  reducedLabel: 'Closed Shell',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/cases/abdomen/renal-cyst-ultrasound.jpg',
  realCaseTitle: 'Clinical Renal Correlation · Cortical Cyst & Abdominal Sonography',
  audioUrl: '/audio/curriculum/abdomen-renal-bosniak/slide-01.mp3',
  cameras: [
    { id: 'coronal', label: 'Coronal Open Kidney', pos: [0.16, 0.14, 5.25], target: [0.06, 0.0, 0.0] },
    { id: 'oblique', label: '3/4 Hilum', pos: [3.45, 0.72, 3.95], target: [0.18, 0.0, 0.0] },
    { id: 'axial', label: 'Axial Cortex', pos: [-0.20, 4.95, 1.35], target: [-0.15, 0.05, 0.0] },
    { id: 'hilum', label: 'Renal Vein & Hilum', pos: [3.95, -0.10, 2.75], target: [0.52, -0.04, 0.05] },
  ],
  classification: {
    whyUsed:
      'Standardizes malignancy risk stratification of cystic renal masses under Bosniak v2019 (separating leave-alone Bosniak I–II from active-surveillance IIF, ~50% malignant indeterminate III, and >= 90% malignant IV) while integrating solid renal mass characterization (hypervascular Clear-Cell RCC with T3a–T3c venous tumor thrombus staging vs benign macroscopic-fat Angiomyolipoma with pseudoaneurysm bleed risk).',
    gradedOn:
      'Exact millimeter wall/septal thickness (<= 2 mm thin vs 3 mm minimally thickened vs >= 4 mm thick), septal count (1–3 vs >= 4), presence of enhancing convex mural/septal nodules (>= 4 mm obtuse or any acute protrusion = Bosniak IV), true contrast enhancement (>= 20 HU on CT or > 15% MRI subtraction), macroscopic fat (< −10 HU or India-ink artifact), and renal vein/IVC thrombus level (T3a/T3b/T3c).',
    readingIt:
      'Always evaluate dedicated multiphasic renal mass CT (unenhanced, corticomedullary, nephrographic 90–100 s, excretory) or MRI with post-contrast subtraction images! Measure true enhancement strictly between non-contrast and nephrographic phases, verify parenchymal claw sign, inspect renal veins and IVC on every solid mass, and check T1 in-phase/opposed-phase images for India-ink macroscopic fat vs microscopic intracellular lipid.',
    pitfalls:
      'Never overcall small (< 1.5 cm) endophytic simple cysts showing beam-hardening pseudoenhancement (+10 to +20 HU) as solid RCC; never apply Bosniak classification to infectious/inflammatory renal abscesses or hemorrhagic cysts without subtraction MRI; never confuse a hypertrophied Column of Bertin (isodense/isointense to normal cortex on all phases) with a cortical neoplasm.',
  },
  dictationTemplate:
    'MULTIPHASIC RENAL MASS CT / MRI RIGHT KIDNEY\nLESION MORPHOLOGY: Exophytic 4.2 cm upper-interpolar lateral right renal cystic mass demonstrating parenchymal claw sign.\nBOSNIAK v2019 FEATURES: Thickened irregular enhancing wall (5 mm), two enhancing internal septa, and a discrete 11 mm enhancing convex mural soft-tissue nodule protruding acutely into the cyst lumen (+68 HU nephrographic enhancement over baseline).\nRENAL VEIN & COLLECTING SYSTEM: Main right renal vein and IVC are patent without tumor thrombus; mild splaying of adjacent interpolar calyx without hydronephrosis.\nREGIONAL NODES & METASTASES: No retroperitoneal lymphadenopathy or adrenal nodules.\nIMPRESSION: Bosniak Class IV malignant cystic right renal mass (4.2 cm, 11 mm enhancing convex mural nodule; ~90%+ probability of cystic renal cell carcinoma). Urology oncology referral for partial vs radical nephrectomy.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · CORONAL HEMISECTION',
      title: 'Normal Hemisected Kidney & Hilum',
      shortSubtitle:
        'Smooth renal cortex, 8 triangular medullary pyramids, Columns of Bertin, pale-gold calyces/pelvis/ureter & patent V-A-P hilum vessels.',
      definition:
        'Anatomic coronal hemisection of the right kidney demonstrating crisp corticomedullary differentiation between the peripheral renal cortex (extending inward as Columns of Bertin) and 8 conical medullary pyramids terminating as renal papillae inside cupped minor calyces, draining via major calyces and renal pelvis into the proximal ureter alongside patent anterior-to-posterior V-A-P hilar vessels (renal vein, renal artery, pelvis).',
      onImaging: [
        'Corticomedullary CT (35–45 s): brisk outer cortical enhancement sharply delineating darker triangular medullary pyramids and inward Columns of Bertin.',
        'Nephrographic CT (90–100 s): uniform homogeneous parenchymal enhancement — gold-standard phase for detecting subtle renal masses.',
        'Excretory phase (5–8 min): sharp symmetric opacification of cupped minor calyces, major infundibula, renal pelvis, and proximal ureter.',
      ],
      whatItMeans:
        'Baseline open-interior anatomical reference — scrub the Open Cut-Out animation or toggle Explode to inspect the cortical ribbon, medullary pyramids, sinus fat bed, branching collecting system, and V-A-P hilar architecture.',
      fragments: [
        'Hemisected Renal Cortex & Columns of Bertin',
        'Medullary Pyramids & Papillae',
        'Renal Pelvis, Calyces & Ureter',
        'Right Renal Artery & Vein',
        'Anterior Renal Capsule Shell',
      ],
    },
    {
      id: 'Bosniak-I',
      pillLabel: 'Bosniak I',
      kicker: 'BOSNIAK v2019 · CLASS I (~0% MALIGNANT)',
      title: 'Bosniak I Simple Cortical Cyst',
      shortSubtitle:
        'Hairline-thin (<= 2 mm) smooth wall filled with homogeneous simple fluid (0–20 HU), zero septa, zero nodularity, zero enhancement.',
      definition:
        'Benign simple cortical renal cyst lined by a razor-smooth, well-defined hairline wall measuring <= 2 mm, containing homogeneous simple water-attenuation fluid (−9 to +20 HU on CT; uniformly CSF-like T2 hyperintense and T1 hypointense on MRI) with zero septa, zero calcifications, and zero measurable enhancement.',
      onImaging: [
        'CT: sharply marginated cortical lesion with hairline smooth wall (<= 2 mm), homogeneous simple fluid (−9 to +20 HU), and < 10 HU change after IV contrast.',
        'Ultrasound: completely anechoic round lesion, imperceptible thin smooth wall, and crisp posterior acoustic enhancement — diagnostic without CT/MRI!',
        'MRI: homogeneously bright on T2, uniformly dark on T1, and completely dark (0% enhancement) on post-contrast T1 subtraction.',
      ],
      whatItMeans:
        '100% benign (essentially 0% malignancy risk) — requires ZERO follow-up imaging and ZERO urologic intervention.',
      fragments: [
        'Hairline-Thin Smooth Wall (<= 2 mm)',
        'Simple Clear Fluid (0–20 HU)',
        'Anterior Simple Cyst Dome',
      ],
    },
    {
      id: 'Bosniak-IIF',
      pillLabel: 'IIF',
      kicker: 'BOSNIAK v2019 · CLASS IIF (~5–10% MALIGNANT)',
      title: 'Bosniak IIF Minimally Complex Cyst',
      shortSubtitle:
        'Smooth minimally thickened (3 mm) wall OR >= 4 smooth hairline thin (<= 2 mm) enhancing septa — active imaging surveillance.',
      definition:
        'Minimally complex cystic renal mass defined under Bosniak v2019 by either a smooth minimally thickened enhancing wall (3 mm) OR numerous (>= 4) smooth hairline-thin (<= 2 mm) enhancing internal septa, or a heterogeneously T1-hyperintense non-enhancing cyst (> 3 cm) — completely lacking irregular thickening or convex solid nodules.',
      onImaging: [
        'CT / MRI: smooth uniform 3 mm wall thickening OR >= 4 delicate smooth hairline (<= 2 mm) septa partitioning the cyst into multiple smooth locules.',
        'Smoothness is decisive: zero irregular wall beading, zero >= 4 mm thickening, and zero convex mural protrusions.',
        'MRI excels over CT for counting hairline septa (frequently upgrading CT-indeterminate septations to true IIF) — keep baseline & follow-up on the SAME modality!',
      ],
      whatItMeans:
        'Low malignancy risk (~5–10%, predominantly indolent low-grade cystic RCC) — managed with structured Active Surveillance at 6 months, 12 months, then annually for 5 years to confirm morphologic stability.',
      fragments: [
        'Minimally Thickened Smooth Wall (3 mm)',
        'Multiple Smooth Hairline Septa (>= 4)',
        'Multilocular Cyst Fluid',
      ],
    },
    {
      id: 'Bosniak-III',
      pillLabel: 'III',
      kicker: 'BOSNIAK v2019 · CLASS III (~50% MALIGNANT)',
      title: 'Bosniak III Indeterminate Cystic Mass',
      shortSubtitle:
        'Thick (>= 4 mm) or irregular enhancing walls & septa (or <= 3 mm obtuse convex protrusion) — ~50% malignant; urology consult.',
      definition:
        'Indeterminate complex cystic renal mass defined under Bosniak v2019 by one or more enhancing thick (>= 4 mm) smooth or irregular walls/septa, OR enhancing irregular wall/septal thickening displaying obtuse convex protrusions measuring <= 3 mm, without any discrete >= 4 mm convex soft-tissue mural nodule.',
      onImaging: [
        'Multiphasic CT / MRI: unmistakably thickened (>= 4 mm) or irregular enhancing walls and thick irregular internal septa (+ >= 20 HU on CT or clear MRI subtraction enhancement).',
        'Irregular focal wall/septal beading or obtuse protrusions strictly <= 3 mm (any protrusion >= 4 mm or with acute margins upgrades directly to Bosniak IV!).',
        'Exclude clinical infection (fever, WBC, striated nephrogram, perinephric stranding) before assigning Bosniak III to an infected cyst or renal abscess.',
      ],
      whatItMeans:
        'Approximately 50% malignant (mostly low-stage cystic RCC; ~50% benign multilocular cystic nephroma or chronic hemorrhagic cyst) — urology consultation for partial nephrectomy vs closely monitored active surveillance in elderly/comorbid patients.',
      fragments: [
        'Thick Irregular Enhancing Wall (>= 4 mm)',
        'Thick Irregular Enhancing Septa (>= 4 mm)',
        'Complex Internal Fluid',
      ],
    },
    {
      id: 'Bosniak-IV',
      pillLabel: 'IV',
      dividerAfter: true,
      kicker: 'BOSNIAK v2019 · CLASS IV (>= 90% MALIGNANT)',
      title: 'Bosniak IV Malignant Cystic RCC',
      shortSubtitle:
        'Enhancing convex soft-tissue mural or septal nodule (>= 4 mm obtuse OR any acute protrusion) — surgical oncology resection.',
      definition:
        'Clearly malignant cystic renal neoplasm defined under Bosniak v2019 by one or more enhancing soft-tissue nodules protruding convexly from the inner cyst wall or septa: either >= 4 mm with obtuse margins OR any-size enhancing convex protrusion forming acute angles with the wall/septum.',
      onImaging: [
        'Multiphasic CT / MRI: discrete lobulated enhancing solid mural or septal nodule (>= 4 mm obtuse or any acute margin) showing >= 20 HU CT attenuation gain or avid enhancement on MRI subtraction.',
        'Often accompanied by thickened irregular enhancing cyst walls, thickened septa, and focal restricted diffusion (high DWI / low ADC) inside the solid mural nodule.',
        'Always inspect the ipsilateral renal vein, IVC, retroperitoneal lymph nodes, and adrenal glands for staging.',
      ],
      whatItMeans:
        'High malignancy probability (>= 90%, predominantly cystic Clear-Cell RCC) — standard of care is nephron-sparing partial nephrectomy (or radical nephrectomy if centrally invasive).',
      fragments: [
        'Enhancing Convex Mural Nodules (>= 4 mm)',
        'Enhancing Malignant Cyst Wall',
        'Enhancing Internal Septa',
      ],
    },
    {
      id: 'Clear-Cell-RCC',
      pillLabel: 'ccRCC',
      kicker: 'SOLID ONCOLOGY · STAGE T3a VENOUS INVASION',
      title: 'Clear-Cell RCC & Renal Vein Thrombus',
      shortSubtitle:
        'Exophytic hypervascular heterogeneous RCC with central stellate necrosis & solid tumor thrombus extending into the main Renal Vein.',
      definition:
        'Most common renal malignancy (~75% of RCCs): aggressive, lipid-rich hypervascular cortical adenocarcinoma exhibiting heterogeneous corticomedullary hyperenhancement, central stellate necrosis, parenchymal claw sign, and high propensity for direct venous invasion extending into the main renal vein (Stage T3a) and inferior vena cava (Stage T3b/T3c).',
      onImaging: [
        'Multiphasic CT: avid heterogeneous corticomedullary hyperenhancement (>= 80–120 HU) with rapid nephrographic washout and central non-enhancing stellate necrosis.',
        'MRI: heterogeneous T2 hyperintensity, microscopic intracellular lipid signal drop on opposed-phase T1 (WITHOUT India-ink macroscopic fat!), and avid arterial enhancement.',
        'Venous Staging (T3a): expanded, distended main renal vein packed by an enhancing solid filling defect contiguous with the primary mass — measure exact distance from renal vein ostium and IVC!',
      ],
      whatItMeans:
        'Venous tumor thrombus upstages directly to T3a (renal vein), T3b (infradiaphragmatic IVC), or T3c (supradiaphragmatic IVC/right atrium) — directly dictating radical nephrectomy + venous thrombectomy and cardiothoracic bypass readiness!',
      fragments: [
        'Exophytic Clear-Cell RCC Mass',
        'Central Stellate Necrosis',
        'T3a Renal Vein Tumor Thrombus',
        'Distended Open-Lumen Renal Vein',
      ],
    },
    {
      id: 'AML',
      pillLabel: 'AML',
      kicker: 'BENIGN MESENCHYMAL · WUNDERLICH BLEED RISK',
      title: 'Angiomyolipoma (Fat & Pseudoaneurysm)',
      shortSubtitle:
        'Cortical claw mass with bright macroscopic fat (< −10 HU), India-ink MRI artifact & > 5 mm crimson pseudoaneurysm (hemorrhage risk).',
      definition:
        'Benign triphasic renal mesenchymal hamartoma composed of dysmorphic thick-walled blood vessels (angio-), smooth muscle (-myo-), and mature adipose tissue (-lipoma); diagnostic identification of macroscopic fat confirms benignity, while dysmorphic intralesional vessels form saccular pseudoaneurysms prone to life-threatening spontaneous retroperitoneal (Wunderlich) hemorrhage.',
      onImaging: [
        'Non-contrast CT: diagnostic macroscopic fat attenuation (< −10 HU to −20 HU) within a sharp angular cortical wedge defect without calcifications.',
        'MRI: high T1/T2 signal suppressed on fat-saturated sequences AND pathognomonic sharp dark "India-ink" chemical-shift artifact encircling the fat-water tissue boundary on opposed-phase T1!',
        'CTA / Arterial CT: tortuous enlarged feeding segmental artery dilating into a saccular enhancing intralesional pseudoaneurysm — measure exact aneurysm diameter (>= 5 mm = high rupture risk!).',
      ],
      whatItMeans:
        'Small (< 4 cm) asymptomatic classic AML: benign surveillance or leave alone. Tumor >= 4 cm OR intralesional pseudoaneurysm >= 5 mm (or pregnancy/symptomatic): prophylactic selective transarterial embolization to prevent catastrophic Wunderlich hemorrhage!',
      fragments: [
        'Macroscopic Fat Lobules (< −10 HU)',
        'Intralesional Pseudoaneurysm (> 5 mm)',
        'Angiomyolipoma Cortical Claw Bed',
        'Enlarged AML Feeding Artery',
      ],
    },
  ],
};

export const RENAL_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * RENAL BOSNIAK v2019 & ONCOLOGY 3D (7 FELLOWSHIP TYPES)
   * ========================================================================== */
  'renal-bosniak:Normal': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Non-Con / Corticomedullary / Nephrographic / Excretory)',
        appearance:
          'Unenhanced parenchyma measures 30–40 HU; corticomedullary phase (35–45 s) sharply distinguishes brightly enhancing outer cortex & Columns of Bertin from darker triangular medullary pyramids; nephrographic phase (90–100 s) achieves uniform peak parenchymal homogeneity for maximum mass conspicuity; excretory phase (5–8 min) fills cupped minor calyces, major infundibula, pelvis, and proximal ureter.',
      },
      {
        sequence: 'Renal Mass MRI (T2 HASTE, T1 In/Opposed-Phase, Dynamic T1-FS + Subtraction)',
        appearance:
          'Crisp T1/T2 corticomedullary differentiation, zero chemical-shift drop in normal cortex, homogeneous nephrographic enhancement, and dark flow voids in patent anterior-to-posterior V-A-P hilar vessels (Renal Vein anterior, Renal Artery middle, Renal Pelvis posterior).',
      },
      {
        sequence: 'Grayscale & Color Doppler Renal Ultrasound',
        appearance:
          'Smooth echogenic renal capsule, cortex slightly hypoechoic or isoechoic to adjacent liver/spleen, hypoechoic triangular medullary pyramids, and bright central echogenic renal sinus fat without pelvicalyceal hydronephrosis.',
      },
    ],
    measurements: [
      {
        metric: 'Adult Renal Craniocaudal Length & Cortical Thickness',
        method: 'Coronal CT/MRI or longitudinal ultrasound from superior to inferior pole; measure outer cortex perpendicular to medullary pyramid base.',
        cutoff: 'Normal adult length 9.5–12.5 cm · normal parenchymal thickness 1.5–2.0 cm (cortex 7–11 mm)',
      },
      {
        metric: 'True Parenchymal Enhancement Threshold (CT & MRI)',
        method: 'Identical ROI size/position on unenhanced vs nephrographic phase (avoid partial-volume edge); on MRI inspect qualitative subtraction or % signal intensity rise.',
        cutoff: 'CT: < 10 HU = non-enhancing · 10–20 HU = equivocal · >= 20 HU = true enhancement | MRI: > 15% SI rise or bright subtraction',
      },
      {
        metric: 'Renal Hilar V-A-P Relationship & Vascular Variants',
        method: 'Axial & coronal CTA/MRA tracing main and accessory renal arteries plus retroaortic/circumaortic left renal vein.',
        cutoff: 'Accessory renal arteries occur in ~25–30% of kidneys — mandatory preoperative surgical roadmap!',
      },
    ],
    mimics: [
      {
        mimic: 'Hypertrophied Column of Bertin (Pseudotumor)',
        differentiator:
          'Prominent infolding of normal renal cortex typically between upper and middle renal thirds — strictly isodense/isointense to normal cortex on ALL unenhanced, corticomedullary, nephrographic, and excretory phases without distorting the outer renal contour!',
      },
      {
        mimic: 'Dromedary Hump & Persistent Fetal Lobulation',
        differentiator:
          'Smooth lateral splenic-impression bulge on the left kidney (dromedary hump) or inter-pyramidal surface notches (fetal lobulation, lying between calyces rather than over a scarred calyx!) demonstrating completely normal parenchymal enhancement.',
      },
    ],
    surgeonChecklist: [
      'Confirm normal bilateral renal size, symmetric nephrogram, and absence of hydronephrosis or calculi.',
      'Document accessory polar arteries, early arterial branching (< 1.5–2 cm from aorta), and venous anomalies (retroaortic or circumaortic renal vein) whenever surgical planning is anticipated.',
      'Explicitly identify benign anatomic pseudotumors (Hypertrophied Column of Bertin, dromedary hump) so patients avoid unnecessary biopsy or cross-sectional follow-up.',
    ],
    synopticDictation:
      'MULTIPHASIC CT ABDOMEN (RENAL PROTOCOL — NORMAL BASELINE)\nKIDNEYS: Normal right and left renal size (11.0 cm right, 11.2 cm left) with smooth cortical contours, preserved corticomedullary differentiation, and uniform homogeneous nephrographic enhancement without solid or complex cystic masses.\nCOLLECTING SYSTEM: Non-dilated cupped minor calyces, major infundibula, renal pelves, and proximal ureters with symmetric prompt contrast excretion.\nRENAL VASCULATURE: Single bilateral patent main renal arteries and patent main renal veins draining cleanly into the IVC.\nIMPRESSION: Normal multiphasic renal CT without renal neoplasm, complex cyst, or hydronephrosis.',
  },

  'renal-bosniak:Bosniak-I': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Unenhanced & Nephrographic)',
        appearance:
          'Sharply marginated spherical cortical lesion with an imperceptible or hairline-thin smooth wall (<= 2 mm), homogeneous water-attenuation fluid (−9 to +20 HU), zero septa, zero calcifications, and zero enhancement (< 10 HU rise on nephrographic phase).',
      },
      {
        sequence: 'Renal MRI (T2 HASTE, T1 Pre-Contrast, Dynamic T1-FS + Subtraction)',
        appearance:
          'Uniformly CSF-bright on T2-weighted images, uniformly dark on T1-weighted images, smooth <= 2 mm wall, zero internal septa, and completely signal-void (0% enhancement) on post-contrast T1 subtraction.',
      },
      {
        sequence: 'Grayscale Renal Ultrasound',
        appearance:
          'Definitive diagnostic modality for simple cysts: completely anechoic lumen, imperceptible hairline wall, smooth spherical contour, and bright posterior acoustic through-transmission — zero need for CT/MRI confirmation!',
      },
    ],
    measurements: [
      {
        metric: 'Bosniak v2019 Wall Thickness Cutoff',
        method: 'Measure thickest perpendicular wall segment on thin-section (<= 3 mm) nephrographic CT or high-res T2/post-contrast MRI.',
        cutoff: 'Bosniak I strictly requires smooth wall <= 2 mm with ZERO septa and ZERO nodules',
      },
      {
        metric: 'Simple Fluid Attenuation & Pseudoenhancement Check',
        method: 'Place ROI over central 2/3 of cyst on identical unenhanced and nephrographic slices.',
        cutoff: 'Baseline −9 to +20 HU; true enhancement >= 20 HU (small < 1.5 cm endophytic cysts can artificially rise 10–20 HU from beam-hardening pseudoenhancement!)',
      },
    ],
    mimics: [
      {
        mimic: 'Homogeneous Hyperdense Bosniak II Cyst (>= 70 HU)',
        differentiator:
          'Hemorrhagic or proteinaceous benign cyst measuring >= 70 HU on unenhanced CT (or T1-bright on MRI) — still benign Bosniak II (no follow-up!) provided it is completely homogeneous, sharply marginated, and shows ZERO enhancement on subtraction MRI or dual-energy iodine maps.',
      },
      {
        mimic: 'Calyceal Diverticulum or Focal Hydronephrosis',
        differentiator:
          'Communicates directly with a calyx/renal pelvis and fills with excreted dense contrast on delayed excretory phase (5–10 min), often showing a fluid-contrast layering level or milk-of-calcium!',
      },
      {
        mimic: 'Renal Artery Aneurysm / AV Malformation',
        differentiator:
          'Mimics a central parapelvic cyst on grayscale ultrasound — ALWAYS apply Color Doppler to central/parapelvic "cysts" before calling them benign!',
      },
    ],
    surgeonChecklist: [
      'Confirm all Bosniak v2019 Class I criteria: smooth hairline wall <= 2 mm, homogeneous −9 to +20 HU fluid (or anechoic US with posterior acoustic enhancement), zero septa, zero nodules, zero enhancement.',
      'Reassure referring clinician explicitly that NO follow-up imaging and NO urology referral are required.',
      'On small (< 1.5 cm) endophytic simple cysts showing 10–19 HU pseudoenhancement on CT, consider dual-energy virtual non-contrast/iodine overlay or ultrasound/MRI confirmation rather than misclassifying as solid RCC.',
    ],
    synopticDictation:
      'CT / ULTRASOUND RIGHT KIDNEY (BOSNIAK I SIMPLE CYST)\nLESION: Well-circumscribed 3.6 cm exophytic upper-interpolar lateral right renal cortical cyst demonstrating a smooth hairline wall (< 2 mm), homogeneous simple fluid attenuation (+6 HU unenhanced, +8 HU nephrographic; no measurable enhancement), and zero septa or mural nodularity.\nREMAINING KIDNEY & VESSELS: Intact surrounding renal parenchyma, non-dilated collecting system, and patent right renal vein.\nIMPRESSION: Benign Bosniak Class I simple right renal cortical cyst (3.6 cm). No follow-up imaging or intervention required.',
  },

  'renal-bosniak:Bosniak-IIF': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Bosniak v2019)',
        appearance:
          'Cystic renal mass demonstrating either a smooth minimally thickened enhancing wall (3 mm) OR numerous (>= 4) smooth hairline-thin (<= 2 mm) enhancing internal septa — strictly smooth margins with zero irregular wall thickening or convex protrusions.',
      },
      {
        sequence: 'Renal Mass MRI (High-Res T2 + Dynamic T1-FS Subtraction)',
        appearance:
          'MRI provides superior septal contrast resolution compared to CT, crisply delineating >= 4 smooth hairline septa (<= 2 mm) or smooth 3 mm wall enhancement; also classifies heterogeneous T1-hyperintense non-enhancing cysts (> 3 cm) as Bosniak IIF.',
      },
      {
        sequence: 'Contrast-Enhanced Ultrasound (CEUS)',
        appearance:
          'Real-time microbubble imaging exquisitely visualizes delicate septal microperfusion without nephrotoxicity — remember microbubble enhancement of hairline septa is more sensitive than CT and does NOT automatically mean malignancy without wall/nodule irregularity.',
      },
    ],
    measurements: [
      {
        metric: 'Bosniak v2019 Wall / Septal Millimeter Rule (II vs IIF vs III)',
        method: 'Measure exact perpendicular thickness of enhancing wall and septa AND count total discrete septa across all planes.',
        cutoff: 'II = 1–3 smooth thin (<= 2 mm) septa | IIF = smooth 3 mm wall OR >= 4 smooth thin (<= 2 mm) septa | III = >= 4 mm thick or irregular',
      },
      {
        metric: 'Active Surveillance Interval & Morphologic Upgrade Criteria',
        method: 'Compare identical imaging modality (CT-to-CT or MRI-to-MRI!) for new thickening (>= 4 mm), new irregularity, or new enhancing convex mural nodule.',
        cutoff: 'Surveillance at 6 months, 12 months, then annually for 5 years — size growth alone WITHOUT morphologic progression is NOT an automatic upgrade!',
      },
    ],
    mimics: [
      {
        mimic: 'Bosniak II Minimally Septated Cyst (1–3 Thin Septa)',
        differentiator:
          'Under Bosniak v2019, 1 to 3 smooth thin (<= 2 mm) enhancing septa remain benign Class II (no follow-up!), whereas >= 4 smooth thin septa OR any smooth 3 mm wall thickening places the lesion in Class IIF.',
      },
      {
        mimic: 'Bosniak III Cyst with Subtle Focal Irregularity',
        differentiator:
          'Closely scrutinize every septal junction on thin-slice MRI subtraction: even a single >= 4 mm thickened septum or focal <= 3 mm irregular obtuse convex protrusion upgrades the lesion from IIF to Bosniak III.',
      },
    ],
    surgeonChecklist: [
      'Explicitly state the exact Bosniak v2019 trigger for Class IIF (smooth 3 mm wall vs >= 4 smooth <= 2 mm hairline septa vs heterogeneous T1-bright non-enhancing cyst).',
      'Recommend structured Active Surveillance protocol (6 months, 12 months, then annually for 5 years) using the SAME imaging modality (MRI-to-MRI or CT-to-CT) to avoid false modality-induced upgrading.',
      'Document baseline dimensions and septal count clearly so future studies can assess true morphologic stability vs progression to Bosniak III/IV.',
    ],
    synopticDictation:
      'MRI KIDNEYS WITH AND WITHOUT CONTRAST (BOSNIAK IIF)\nLESION: Exophytic 3.9 cm upper-interpolar lateral right renal cystic mass containing five (>= 4) delicate, smooth hairline-thin (<= 2 mm) enhancing internal septa and a smooth minimally thickened (3 mm) enhancing outer wall. No irregular wall thickening, no >= 4 mm septa, and no enhancing convex mural nodules on post-contrast T1 subtraction.\nSURROUNDING STRUCTURES: Non-dilated collecting system; patent right renal artery and vein.\nIMPRESSION: Bosniak v2019 Class IIF minimally complex right renal cyst (3.9 cm, >= 4 smooth hairline septa and smooth 3 mm wall; ~5–10% malignancy risk). Recommend active surveillance MRI at 6 months, 12 months, and annually for 5 years.',
  },

  'renal-bosniak:Bosniak-III': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Unenhanced & Nephrographic)',
        appearance:
          'Complex cystic renal mass demonstrating one or more thickened (>= 4 mm) or irregular enhancing walls/septa (+ >= 20 HU gain over unenhanced baseline) OR focal enhancing obtuse convex wall/septal protrusions strictly <= 3 mm, without any discrete >= 4 mm solid nodule.',
      },
      {
        sequence: 'Renal Mass MRI (T2, DWI/ADC, Dynamic T1-FS + Subtraction)',
        appearance:
          'Post-contrast T1 subtraction proves true enhancement within thickened (>= 4 mm) irregular walls and septa even when internal cyst fluid is T1-hyperintense from prior hemorrhage; verify absence of discrete >= 4 mm solid protruding mural nodules.',
      },
      {
        sequence: 'Clinical & Perinephric Context Check',
        appearance:
          'Absence of acute clinical sepsis, absence of adjacent striated wedge-shaped nephrogram, and absence of diffuse perinephric inflammatory fat stranding — mandatory to distinguish Bosniak III neoplasm from an infected cyst/abscess!',
      },
    ],
    measurements: [
      {
        metric: 'Bosniak v2019 Class III Thickness & Protrusion Thresholds',
        method: 'Measure thickest enhancing wall/septum perpendicular to its long axis, and measure height of any obtuse convex inner protrusion from the wall plane.',
        cutoff: 'Wall/septum >= 4 mm OR irregular obtuse convex protrusion <= 3 mm = Bosniak III (any >= 4 mm obtuse OR any acute protrusion = Bosniak IV!)',
      },
      {
        metric: 'RENAL Nephrometry Score Components',
        method: 'Radius (<= 4 vs 4–7 vs >= 7 cm), Exophytic/Endophytic (>= 50% exophytic), Nearness to collecting system/sinus (mm), Anterior/Posterior, Location relative to polar lines.',
        cutoff: 'Directly guides surgical complexity for robotic partial nephrectomy vs surveillance',
      },
    ],
    mimics: [
      {
        mimic: 'Renal Abscess / Infected Renal Cyst (Bosniak Exclusion!)',
        differentiator:
          'Thick irregular enhancing rim closely mimics Bosniak III, BUT presents with fever/flank pain/leukocytosis, surrounding wedge-shaped striated pyelonephritis, perinephric stranding, and markedly restricted central fluid diffusion (very bright DWI / dark ADC pus)! Bosniak does NOT apply to infectious masses.',
      },
      {
        mimic: 'Multilocular Cystic Nephroma / Mixed Epithelial & Stromal Tumor (MEST)',
        differentiator:
          'Benign Bosniak III mimic (~50% of resected Class III lesions are benign!), classically occurring in perimenopausal women (MEST) or young boys and often herniating smoothly into the renal pelvis without invasive solid nodules.',
      },
      {
        mimic: 'Bosniak IV Cystic RCC with Subtle Acute Nodule',
        differentiator:
          'Always zoom on orthogonal coronal and axial subtraction views: a single sharp acute-angled enhancing bump of ANY size or an obtuse bump >= 4 mm immediately upgrades Bosniak III to Class IV (~90%+ malignant).',
      },
    ],
    surgeonChecklist: [
      'Confirm clinical history excludes pyelonephritis/abscess before finalizing a Bosniak III diagnosis.',
      'Document exact maximum wall/septal thickness (mm), confirm absence of any >= 4 mm convex nodule, and provide key RENAL nephrometry metrics (size, % exophytic, distance in mm to collecting system/renal sinus).',
      'Note that ~50% of Bosniak III lesions are benign and most malignant ones are low-grade/indolent — urology should discuss nephron-sparing partial nephrectomy vs active surveillance based on patient age and comorbidity.',
    ],
    synopticDictation:
      'MULTIPHASIC CT / MRI RIGHT KIDNEY (BOSNIAK III)\nLESION: Exophytic 4.0 cm upper-interpolar lateral right renal cystic mass (>= 50% exophytic; 6 mm from interpolar calyx) showing irregularly thickened enhancing outer wall (5 mm) and three thick irregular enhancing internal septa (4–5 mm; +44 HU nephrographic enhancement over baseline). No discrete >= 4 mm convex soft-tissue mural nodule or acute-angled solid protrusion.\nCONTEXT & STAGING: No perinephric inflammatory stranding or striated nephrogram to suggest abscess. Main right renal vein and IVC are patent; no retroperitoneal lymphadenopathy.\nIMPRESSION: Bosniak v2019 Class III indeterminate complex right renal cystic mass (4.0 cm; ~50% malignancy probability). Urology consultation recommended for surgical resection versus active surveillance discussion.',
  },

  'renal-bosniak:Bosniak-IV': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Non-Con / Corticomedullary / Nephrographic)',
        appearance:
          'Thick-walled complex cystic renal mass containing one or more unmistakable enhancing convex soft-tissue mural or septal nodules (>= 4 mm with obtuse margins OR any-size nodule with acute margins) showing >= 20 HU enhancement (typically avid corticomedullary enhancement with nephrographic washout in cystic Clear-Cell RCC).',
      },
      {
        sequence: 'Renal Mass MRI (T2, DWI/ADC, Dynamic T1-FS + Subtraction)',
        appearance:
          'Solid protruding mural/septal nodule shows intermediate T2 signal (distinct from bright cyst fluid), avid enhancement on dynamic T1-FS subtraction, and focal restricted diffusion (hyperintense DWI / hypointense ADC) confirming cellular neoplastic tissue.',
      },
      {
        sequence: 'Staging Survey (Renal Vein, IVC, Adrenals, Retroperitoneal Nodes)',
        appearance:
          'Dedicated evaluation of main renal vein, IVC, perinephric fat (Gerota fascia), ipsilateral adrenal gland, retroperitoneal para-aortic/paracaval lymph nodes, and visualized lung bases.',
      },
    ],
    measurements: [
      {
        metric: 'Bosniak v2019 Class IV Enhancing Nodule Criteria',
        method: 'Measure perpendicular protrusion height of the solid enhancing soft-tissue component from the inner wall/septum AND assess wall-nodule angle (obtuse vs acute).',
        cutoff: 'Obtuse convex enhancing nodule >= 4 mm OR ANY-size acute-angled convex enhancing protrusion = Bosniak IV (~90%+ malignant!)',
      },
      {
        metric: 'Total Mass Size (AJCC T-Stage) & Nephrometry Distance',
        method: 'Measure maximal 3D diameter of the entire cystic mass (not just the nodule) + closest millimeter margin to collecting system/renal sinus.',
        cutoff: 'T1a <= 4.0 cm · T1b > 4.0–7.0 cm · T2a > 7.0–10.0 cm (guides partial vs radical nephrectomy)',
      },
    ],
    mimics: [
      {
        mimic: 'Adherent Retracted Intracystic Blood Clot',
        differentiator:
          'Can form a convex mural mass inside a hemorrhagic cyst on grayscale US or T2 MRI, BUT shows ZERO enhancement (< 10 HU on CT and completely dark on MRI T1 subtraction!) and frequently shifts position on decubitus/follow-up imaging.',
      },
      {
        mimic: 'Necrotic Solid Clear-Cell RCC (Cystic-Appearing Solid Mass)',
        differentiator:
          'Bosniak v2019 applies strictly when < 25% of the mass volume is enhancing solid tissue; if >= 25% of the lesion is solid enhancing tissue with central necrosis, classify directly as a necrotic solid renal mass (presumed RCC) rather than Bosniak IV — surgical management is identical!',
      },
    ],
    surgeonChecklist: [
      'Quantify exact size (mm) and location of the enhancing convex mural/septal nodule(s) and confirm true enhancement (>= 20 HU on CT or clear MRI subtraction) to rule out non-enhancing clot.',
      'Report full AJCC TNM staging essentials: overall tumor diameter (T1a/T1b/T2), renal sinus/perinephric extension, renal vein/IVC patency, adrenal glands, and retroperitoneal nodes.',
      'Provide surgical roadmap for robotic partial nephrectomy: arterial anatomy (number of renal arteries), % exophytic component, anterior/posterior location, and millimeter distance to the collecting system.',
    ],
    synopticDictation:
      'MULTIPHASIC RENAL MASS CT / MRI RIGHT KIDNEY (BOSNIAK IV)\nLESION: Exophytic 4.2 cm upper-interpolar lateral right renal cystic mass (T1b; > 50% exophytic; 5 mm from interpolar calyx) with thickened enhancing walls, two enhancing internal septa, and a lobulated 11 mm enhancing convex mural soft-tissue nodule (+68 HU nephrographic gain; avid MRI subtraction enhancement and restricted diffusion) plus a 7 mm septal nodule.\nSTAGING: No perinephric fascia invasion. Right renal vein and IVC are patent without thrombus. Adrenal glands normal; no retroperitoneal lymphadenopathy. Single right renal artery.\nIMPRESSION: Bosniak v2019 Class IV malignant cystic right renal mass (4.2 cm; 11 mm enhancing convex mural nodule; >= 90% likelihood of cystic renal cell carcinoma, clinical stage cT1bN0). Urology oncology referral for partial nephrectomy.',
  },

  'renal-bosniak:Clear-Cell-RCC': {
    sequences: [
      {
        sequence: 'Multiphasic Renal Mass CT (Corticomedullary 35–45 s & Nephrographic 90–100 s)',
        appearance:
          'Clear-Cell RCC hallmark: heterogeneous, avid hypervascular corticomedullary enhancement (>= 80–120 HU, often approaching or exceeding renal cortex!) followed by rapid nephrographic washout, crisp parenchymal claw sign, and a jagged central non-enhancing stellate necrosis core.',
      },
      {
        sequence: 'Renal Mass MRI (T2, T1 In/Opposed-Phase, Dynamic T1-FS)',
        appearance:
          'Heterogeneously T2-hyperintense mass (vs dark T2 Papillary RCC!); microscopic intracellular lipid frequently causes diffuse signal drop on opposed-phase T1 WITHOUT a dark India-ink boundary (unlike macroscopic-fat AML!); avid early arterial enhancement with washout.',
      },
      {
        sequence: 'Venous Staging Phase (Nephrographic / Venous Coronal & Axial)',
        appearance:
          'Main right renal vein is markedly distended and filled by a contiguous enhancing solid tumor thrombus extending directly from the primary renal mass toward the IVC ostium (Stage T3a) — arterial neovascularity / thread-and-streak enhancement inside the thrombus distinguishes true tumor thrombus from bland clot!',
      },
    ],
    measurements: [
      {
        metric: 'AJCC Venous Tumor Thrombus Staging (T3a vs T3b vs T3c)',
        method: 'Trace cranial-most leading tip of the enhancing venous tumor thrombus on coronal/sagittal venous CT or balanced SSFP/T1-FS MRI relative to renal vein ostium, hepatic veins, and diaphragm.',
        cutoff: 'T3a = Renal vein or segmental branches (or sinus/perinephric fat) · T3b = Infradiaphragmatic IVC · T3c = Supradiaphragmatic IVC or IVC wall invasion',
      },
      {
        metric: 'RCC Subtype Multiphasic Enhancement Profile',
        method: 'Compare lesion-to-cortex attenuation ratio on corticomedullary (CM) vs nephrographic (NG) phases + T2 signal.',
        cutoff: 'Clear-Cell: high T2 + avid CM hyperenhancement + washout | Papillary: low T2 + hypovascular slow progressive (+20–40 HU) | Chromophobe: well-circumscribed + intermediate enhancement + central scar',
      },
      {
        metric: 'Tumor Thrombus vs Bland Clot Criteria',
        method: 'Assess venous lumen expansion, direct continuity with primary mass, and internal contrast enhancement (>= 20 HU or arterial neovessels).',
        cutoff: 'Expanding + enhancing + contiguous = Tumor Thrombus (can have distal bland thrombus tail — measure BOTH!)',
      },
    ],
    mimics: [
      {
        mimic: 'Renal Oncocytoma (Benign Mimic with Central Scar)',
        differentiator:
          'Well-circumscribed hypervascular mass with a smooth central stellate scar showing delayed scar enhancement and "segmental enhancement inversion" — HOWEVER imaging overlaps with Clear-Cell & Chromophobe RCC and oncocytoma NEVER produces a renal vein tumor thrombus!',
      },
      {
        mimic: 'Papillary & Chromophobe RCC Subtypes',
        differentiator:
          'Papillary RCC (~15%) is characteristically T2-hypointense, homogeneous, and hypovascular (slow progressive enhancement — watch out for mistaking it for a hyperdense cyst!); Chromophobe RCC (~5%) is well-circumscribed with homogeneous intermediate enhancement and occasional spoke-wheel scar.',
      },
      {
        mimic: 'Bland Renal Vein Thrombosis',
        differentiator:
          'Lacks internal contrast enhancement on CT/MRI subtraction and lacks arterial "thread-and-streak" neovascularity; frequently associated with nephrotic syndrome or hypercoagulable states rather than contiguous exophytic renal mass.',
      },
    ],
    surgeonChecklist: [
      'State exact venous thrombus T-stage (T3a renal vein vs T3b infrahepatic/retrohepatic IVC vs T3c supradiaphragmatic IVC/right atrium) AND measure distance in mm from the leading thrombus tip to the IVC ostium and hepatic vein confluence!',
      'Assess IVC wall invasion (anterior-posterior IVC diameter > 40 mm or complete luminal occlusion with wall thickening predicts need for IVC resection/grafting!).',
      'Report renal sinus fat invasion, perinephric Gerota fascia involvement, ipsilateral adrenal gland, retroperitoneal lymph nodes (>= 1 cm short axis), contralateral kidney function, and number of renal arteries.',
    ],
    synopticDictation:
      'MULTIPHASIC RENAL MASS CT / MRI RIGHT KIDNEY (CLEAR-CELL RCC — STAGE T3a)\nPRIMARY MASS: Exophytic 5.2 cm lobulated heterogeneous upper-interpolar lateral right renal mass showing parenchymal claw sign, avid corticomedullary hyperenhancement (+108 HU) with nephrographic washout, and central non-enhancing stellate necrosis — classic for Clear-Cell Renal Cell Carcinoma.\nVENOUS INVASION (STAGE T3a): Contiguous enhancing solid tumor thrombus extends from the medial tumor margin through the interpolar tributary into and distending the main right renal vein (diameter 19 mm), terminating 6 mm lateral to the IVC ostium without IVC lumen extension (Stage T3a; not T3b/T3c). No bland distal IVC clot.\nCOLLECTING SYSTEM & STAGING: Mild splaying of the interpolar calyx without hydronephrosis. Gerota fascia intact. Ipsilateral adrenal gland normal; no retroperitoneal lymphadenopathy or hepatic metastases.\nIMPRESSION: 5.2 cm hypervascular right Clear-Cell Renal Cell Carcinoma with contiguous main right renal vein tumor thrombus (AJCC clinical stage cT3aN0). Urgent urologic oncology consultation for radical nephrectomy and renal vein thrombectomy.',
  },

  'renal-bosniak:AML': {
    sequences: [
      {
        sequence: 'Non-Contrast Thin-Section Renal CT (<= 3 mm)',
        appearance:
          'Diagnostic gold standard for classic AML: sharply marginated cortical mass emerging from an angular parenchymal wedge defect containing unmistakable macroscopic fat pixels measuring < −10 HU (typically −20 to −90 HU) with ZERO intralesional calcifications.',
      },
      {
        sequence: 'Renal Mass MRI (T1 In-Phase / Opposed-Phase & Fat-Suppressed T1/T2)',
        appearance:
          'Macroscopic fat lobules shine bright on T1/T2, drop completely on fat-suppressed sequences, and produce the pathognomonic sharp black "India-Ink" (Type 2 chemical shift) boundary line outlining the fat-water interface on opposed-phase T1 images!',
      },
      {
        sequence: 'Arterial / CTA Phase (Vascular Complication Screen)',
        appearance:
          'Avidly enhancing tortuous dysmorphic intralesional vessels fed by an enlarged segmental renal artery branch, dilating into a discrete saccular enhancing intralesional pseudoaneurysm (measure exact mm diameter — >= 5 mm flags urgent hemorrhage risk!).',
      },
    ],
    measurements: [
      {
        metric: 'Macroscopic Fat Attenuation Cutoff (CT)',
        method: 'Thin-section (1–2 mm) unenhanced CT ROI strictly within lowest-attenuation fat lobule (avoiding edge partial-volume averaging).',
        cutoff: '< −10 HU (definitively < −20 HU) without calcification = classic benign Angiomyolipoma',
      },
      {
        metric: 'Wunderlich Spontaneous Hemorrhage Risk Thresholds',
        method: 'Measure maximal 3D tumor diameter AND maximal diameter of any enhancing intralesional saccular pseudoaneurysm on arterial CT/CTA.',
        cutoff: 'Tumor >= 4.0 cm OR intralesional pseudoaneurysm >= 5 mm = high risk of retroperitoneal hemorrhage -> prophylactic selective embolization!',
      },
      {
        metric: 'Lipid-Poor AML vs RCC Differentiation',
        method: 'Check T2-weighted homogeneity (homogeneous T2 dark from smooth muscle), angular cortical interface ("ice-cream cone" sign), and avid arterial enhancement.',
        cutoff: '~5% of AMLs are lipid-poor (no macroscopic fat on CT/MRI) — biopsy confirms benign HMB-45+ smooth muscle & avoids unnecessary nephrectomy!',
      },
    ],
    mimics: [
      {
        mimic: 'Fat-Containing Clear-Cell RCC (Rare Trap!)',
        differentiator:
          'RCC extremely rarely contains macroscopic fat (osseous metaplasia or engulfed renal sinus fat), BUT almost ALWAYS exhibits intralesional CALCIFICATIONS — macroscopic fat + calcification in a renal mass is RCC until proven otherwise!',
      },
      {
        mimic: 'Retroperitoneal Liposarcoma Invading Kidney',
        differentiator:
          'Lacks a renal parenchymal claw defect (displaces or compresses the kidney smoothly rather than arising from an angular cortical notch), lacks enlarged intrarenal feeding arteries/pseudoaneurysms, and sits predominantly in the perirenal/retroperitoneal fat.',
      },
      {
        mimic: 'Lipid-Poor AML vs Papillary RCC',
        differentiator:
          'Both are T2-hypointense! Lipid-poor AML shows AVID early arterial enhancement (> 80 HU) and an angular parenchymal interface, whereas Papillary RCC is classically hypovascular with slow progressive enhancement.',
      },
    ],
    surgeonChecklist: [
      'Confirm macroscopic fat (< −10 HU on thin unenhanced CT and/or India-ink chemical-shift artifact + fat suppression on MRI) AND explicitly verify ZERO intralesional calcifications (calcification + fat raises suspicion for RCC!).',
      'Always measure BOTH overall AML size (>= 4 cm) AND intralesional pseudoaneurysm diameter (>= 5 mm) on arterial CTA — a > 5 mm aneurysm is the #1 predictor of spontaneous Wunderlich retroperitoneal hemorrhage!',
      'Screen for multifocal/bilateral AMLs (strongly associated with Tuberous Sclerosis Complex / LAM — recommend genetics/pulmonary evaluation and mTOR inhibitor consideration if multifocal).',
    ],
    synopticDictation:
      'MULTIPHASIC RENAL CT / CTA RIGHT KIDNEY (ANGIOMYOLIPOMA WITH PSEUDOANEURYSM)\nLESION: Exophytic 4.0 cm upper-interpolar lateral right renal mass arising from an angular cortical claw defect and containing abundant macroscopic fat lobules (−58 HU on thin unenhanced slices) without intralesional calcifications, diagnostic of classic Renal Angiomyolipoma.\nVASCULAR RISK: Arterial phase demonstrates an enlarged upper-anterior segmental renal feeding artery supplying dysmorphic intralesional vessels with an 8 mm saccular enhancing intralesional pseudoaneurysm (exceeding the 5 mm rupture threshold). No acute perinephric hematoma (Wunderlich hemorrhage) at present.\nSTAGING / BILATERALITY: Patent right renal vein; no contralateral renal AMLs.\nIMPRESSION: 4.0 cm classic right renal Angiomyolipoma containing macroscopic fat (−58 HU) AND an 8 mm intralesional pseudoaneurysm conferring high risk for spontaneous Wunderlich retroperitoneal hemorrhage. Interventional radiology referral recommended for prophylactic selective transarterial embolization.',
  },
};
