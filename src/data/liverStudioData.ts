import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const LIVER_STUDIO_DEF: Studio3DDefinition = {
  id: 'liver-lirads',
  organSystem: 'abdomen',
  modalities: ['MRI', 'CT', 'Ultrasound'],
  regionBadge: '3D HEPATOBILIARY STUDIO · COUINAUD & LI-RADS v2018',
  titlePrefix: 'Liver Couinaud & ',
  titleItalic: 'LI-RADS v2018 3D',
  tagline:
    'Translucent 3D Hepatic Capsule revealing Portal Vein Planes, 3 Hepatic Veins + IVC, Biliary Tree & Focal Lesions: Hemangioma, FNH, Adenoma, LR-5 HCC, LR-M Cholangiocarcinoma & LR-TIV',
  displacedLabel: 'Cut-Out / Reveal',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Angiogram',
  realCaseImage: '/cases/abdomen/pancreas-liver-ct-mri.jpg',
  realCaseTitle: 'Clinical Hepatobiliary Correlation · Multiphasic Liver CT & MRI',
  audioUrl: '/audio/curriculum/abdomen-liver-pancreas/slide-01.mp3',
  cameras: [
    { id: 'ap', label: 'Anterior Couinaud', pos: [-0.08, 0.24, 5.2], target: [-0.08, 0.04, 0] },
    { id: 'oblique', label: 'Right Lobe 3/4', pos: [-3.85, 1.05, 3.55], target: [-0.28, 0.06, 0.04] },
    { id: 'above', label: 'Axial Venous', pos: [-0.08, 5.1, 1.15], target: [-0.08, 0.05, -0.04] },
    { id: 'posterior', label: 'IVC & Caudate', pos: [-0.08, 0.18, -5.2], target: [-0.08, 0.04, -0.12] },
  ],
  classification: {
    whyUsed:
      'Unifies Couinaud segmental surgical anatomy (8 functionally independent segments defined by the 3 hepatic veins and portal bifurcation) with ACR LI-RADS v2018 standardized diagnosis of HCC (LR-1 through LR-5), non-HCC malignancy (LR-M), and macrovascular invasion (LR-TIV) to direct curative resection, ablation, transplantation (Milan/UNOS criteria), or biopsy.',
    gradedOn:
      'LI-RADS v2018 Major Features in high-risk patients ONLY (cirrhosis, chronic HBV even without cirrhosis, or current/prior HCC): Non-rim arterial phase hyperenhancement (APHE), Observation size (< 10 mm, 10–19 mm, >= 20 mm), Non-peripheral washout (portal venous or delayed phase on extracellular contrast; portal venous phase ONLY on gadoxetate/Eovist), Enhancing capsule, and Threshold growth (>= 50% size increase in <= 6 months).',
    readingIt:
      'First verify LI-RADS applicability (exclude age < 18, congenital hepatic fibrosis, and vascular cirrhosis such as Budd-Chiari or cardiac cirrhosis). Map every lesion to exact Couinaud segments using the hepatic veins vertically and portal bifurcation horizontally, then screen LR-TIV first, LR-M targetoid features second, and the LI-RADS Major Features table third.',
    pitfalls:
      'Never apply LI-RADS to a non-cirrhotic, non-HBV patient (benign FNH or adenoma would be falsely overcalled!). Never score washout on the transitional or hepatobiliary phase of gadoxetate (Eovist) — evaluate washout on portal venous phase ONLY. Never mistake a wedge-shaped THAD/arterioportal shunt, flash-filling hemangioma, confluent hepatic fibrosis, or bland portal thrombus for HCC or LR-TIV.',
  },
  dictationTemplate:
    'MRI ABDOMEN WITH AND WITHOUT CONTRAST (MULTIPHASIC LIVER / LI-RADS v2018)\nLIVER PARENCHYMA: Nodular cirrhotic hepatic contour without focal capsular retraction; patent main, right, and left portal veins and hepatic veins without tumor in vein (no LR-TIV).\nOBSERVATION #1 (COUINAUD SEGMENT VIII): 28 mm well-circumscribed observation demonstrating non-rim arterial phase hyperenhancement (APHE), non-peripheral washout on portal venous and delayed phases, and a smooth enhancing fibrous capsule.\nANCILLARY FEATURES: Mild-to-moderate T2 hyperintensity and restricted diffusion.\nBILIARY TREE & PORTAL HYPERTENSION: Non-dilated intrahepatic and extrahepatic bile ducts; mild splenomegaly without ascites.\nIMPRESSION: 28 mm Couinaud Segment VIII observation with non-rim APHE, washout, and enhancing capsule — LI-RADS 5 (LR-5, definitely hepatocellular carcinoma). No macrovascular tumor in vein (no LR-TIV); within Milan transplant size criteria.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'COUINAUD ANATOMY · 8 SEGMENTS',
      title: 'Couinaud Segmental & Vascular Planes',
      shortSubtitle:
        'Three hepatic veins (RHV, MHV/Cantlie, LHV) divide vertical sectors while the portal bifurcation separates superior (II, IVa, VIII, VII) from inferior (III, IVb, V, VI).',
      definition:
        'Functional surgical anatomy of the liver organized into 8 independent Couinaud segments, each supplied by a central portal triad (portal vein, hepatic artery, bile duct) and drained peripherally by the Right, Middle (Cantlie line), and Left Hepatic Veins converging into the retrohepatic IVC, plus the autonomous posterior Caudate Lobe (Segment I).',
      onImaging: [
        'Vertical scissural planes: Right Hepatic Vein divides anterior (V/VIII) from posterior (VI/VII); Middle Hepatic Vein + gallbladder fossa define Cantlie line (Right vs Left hemiliver); Left Hepatic Vein + falciform fissure divide IV from II/III.',
        'Horizontal portal plane: Right and Left Portal Vein trunks separate superior dome segments (II, IVa, VIII, VII) from inferior segments (III, IVb, V, VI).',
        'Caudate Lobe (Segment I) sits posteriorly directly anterior to the IVC and drains autonomously via direct short retrohepatic emissary veins (explaining caudate hypertrophy in Budd-Chiari syndrome).',
      ],
      whatItMeans:
        'Baseline Couinaud surgical roadmap — toggle Explode or isolate Segments vs Vessels to inspect the portal bifurcation, hepatic vein confluence into IVC, gallbladder fossa, and falciform plane.',
      fragments: [
        'Translucent Hepatic Capsule',
        'Portal Venous Tree',
        '3 Hepatic Veins & IVC',
        'Gallbladder & Bile Ducts',
        'Falciform Ligament',
      ],
    },
    {
      id: 'Hemangioma',
      pillLabel: 'Hemangioma',
      kicker: 'LR-1 DEFINITELY BENIGN · BLOOD POOL',
      title: 'Cavernous Hemangioma (Seg VII/VIII)',
      shortSubtitle:
        'Discontinuous peripheral nodular arterial puddles matching aortic blood pool with progressive centripetal fill-in & T2 lightbulb brightness.',
      definition:
        'The most common benign mesenchymal hepatic tumor, composed of endothelium-lined cavernous blood spaces that enhance strictly parallel to the abdominal aorta across every vascular phase — never demonstrating true washout.',
      onImaging: [
        'T2-weighted MRI: markedly hyperintense ("lightbulb sign") that stays bright on heavily T2-weighted (TE > 160 ms) sequences; sharply marginated without capsular retraction.',
        'Dynamic Arterial Phase: discontinuous, peripheral, nodular/globular puddles matching the exact density/signal of the abdominal aorta.',
        'Portal Venous & Delayed Phases: progressive centripetal fill-in that stays isoattenuating/isointense to blood pool (never washes out below liver parenchyma on extracellular contrast!).',
      ],
      whatItMeans:
        'LI-RADS 1 (Definitely Benign) — leave-alone lesion requiring zero biopsy, zero follow-up, and zero treatment unless giant (> 5–10 cm) and symptomatic.',
      fragments: [
        'Cavernous Blood-Pool Core',
        'Discontinuous Peripheral Nodular Puddles',
      ],
    },
    {
      id: 'FNH',
      pillLabel: 'FNH',
      kicker: 'BENIGN HYPERPLASIA · EOVIST HBP BRIGHT',
      title: 'Focal Nodular Hyperplasia (Seg IV/II)',
      shortSubtitle:
        'Hypervascular polyclonal hepatocyte mass with a central stellate T2-bright scar, spoke-wheel feeding artery & 20-min Eovist retention.',
      definition:
        'Benign hyperplastic hepatocyte response to a congenital arteriovenous vascular malformation containing functioning Kupffer cells and OATP1B3-expressing hepatocytes connected to malformed blind-ending bile ductules — zero malignant or rupture potential.',
      onImaging: [
        'Arterial Phase: brisk, homogeneous, uniform arterial hyperenhancement ("stealth lesion" on pre-contrast/PVP where it blends iso-intensly into normal liver!) fed by a central spoke-wheel artery.',
        'Central Stellate Scar: T2-HYPERINTENSE central fibrous scar that is initially dark on arterial phase and shows classic delayed contrast retention (3–5 min) — NO true fibrous capsule.',
        'Gadoxetate (Eovist) 20-Min Hepatobiliary Phase (HBP): ISO- to HYPERINTENSE (bright!) due to intact OATP1B3 uptake + impaired biliary excretion — definitive differentiator from Adenoma!',
      ],
      whatItMeans:
        'Benign non-neoplastic lesion with zero malignant transformation and zero hemorrhage risk — reassure patient, no surgery or OCP discontinuation required.',
      fragments: [
        'FNH Hyperplastic Lobule (HBP Bright)',
        'Central Stellate T2-Bright Scar',
        'Spoke-Wheel Central Feeding Artery',
      ],
    },
    {
      id: 'Adenoma',
      pillLabel: 'Adenoma',
      dividerAfter: true,
      kicker: 'BENIGN NEOPLASM · > 5 CM RUPTURE RISK',
      title: 'Hepatic Adenoma (Seg VI, > 5 cm)',
      shortSubtitle:
        'Well-circumscribed hepatocyte neoplasm lacking a central scar, harboring intracellular fat or hemorrhage & dark on Eovist HBP.',
      definition:
        'True clonal benign hepatocyte neoplasm lacking normal portal tracts and bile ducts (associated with oral contraceptives, anabolic steroids, obesity, and glycogen storage disease), stratified into HNF1A-inactivated (steatotic), Inflammatory (telangiectatic "atoll sign"), and Beta-catenin-activated (highest HCC transformation risk).',
      onImaging: [
        'Chemical-Shift In/Out-of-Phase T1 MRI: diffuse uniform signal drop on opposed-phase confirms intracellular lipid (HNF1A-inactivated steatotic subtype); T1-bright non-enhancing foci indicate intralesional hemorrhage.',
        'NO central stellate scar; arterial hyperenhancement with mild washout or persistent enhancement (inflammatory subtype displays peripheral T2-bright "atoll sign").',
        'Gadoxetate (Eovist) 20-Min HBP: classically HYPOINTENSE (dark!) relative to normal liver (~85–90%, except rare beta-catenin/inflammatory variants with retained OATP1B3).',
      ],
      whatItMeans:
        'Surgical resection or embolization is indicated for ANY adenoma > 5 cm in women (spontaneous intraperitoneal rupture risk!), ANY symptomatic/hemorrhagic adenoma, or ANY size adenoma in men (high beta-catenin HCC risk).',
      fragments: [
        'Hepatic Adenoma Mass (> 5 cm)',
        'Intracellular Lipid / Steatosis Zone',
        'Intralesional Hemorrhage Pocket',
      ],
    },
    {
      id: 'LR-5-HCC',
      pillLabel: 'LR-5 HCC',
      kicker: 'LI-RADS 5 · DEFINITELY HCC (>= 20 MM)',
      title: 'LI-RADS 5 Hepatocellular Carcinoma',
      shortSubtitle:
        'Segment VIII observation >= 20 mm displaying non-rim APHE, portal venous washout & a smooth enhancing fibrous capsule.',
      definition:
        'Definitive noninvasive imaging diagnosis of Hepatocellular Carcinoma in an eligible high-risk patient (cirrhosis, chronic HBV, or prior HCC) achieving nearly 100% specificity without biopsy via ACR LI-RADS v2018 Major Features.',
      onImaging: [
        'Non-Rim Arterial Phase Hyperenhancement (APHE): vivid, non-peripheral arterial blush driven by unpaired neo-arterial tumor angiogenesis (clearly distinct from rim APHE of LR-M).',
        'Non-Peripheral Washout: visually lower attenuation/signal than surrounding liver on portal venous phase (extracellular or gadoxetate) or delayed phase (extracellular agents ONLY!).',
        'Enhancing Fibrous Capsule: smooth, uniform enhancing rim surrounding most or all of the observation on portal venous/delayed phases; frequently paired with mosaic nodule-in-nodule architecture.',
      ],
      whatItMeans:
        '100% diagnostic of HCC without tissue biopsy! Directly drives multidisciplinary tumor board staging (Milan/UNOS transplant criteria: 1 lesion <= 5 cm or up to 3 lesions <= 3 cm without LR-TIV), curative ablation, resection, or TACE/TARE.',
      fragments: [
        'LR-5 HCC Arterial Core & Mosaic Nodules',
        'Razor-Thin Golden Fibrous Capsule Rim',
        'Unpaired Hepatic Arterial Feeder',
      ],
    },
    {
      id: 'LR-M-Cholangio',
      pillLabel: 'LR-M ICC',
      kicker: 'LI-RADS M · TARGETOID MALIGNANCY',
      title: 'Intrahepatic Cholangiocarcinoma (LR-M)',
      shortSubtitle:
        'Targetoid peripheral rim APHE + central delayed fibrotic enhancement, overlying hepatic capsular retraction & upstream biliary dilation.',
      definition:
        'LI-RADS M designates a lesion that is probably or definitely malignant but NOT specific for HCC — most classically mass-forming intrahepatic cholangiocarcinoma (iCCA), combined HCC-CCA, or adenocarcinoma metastasis, characterized by a viable cellular periphery and dense central desmoplastic fibrosis.',
      onImaging: [
        'Targetoid Dynamic Pattern (LR-M): irregular peripheral RIM APHE on arterial phase -> peripheral washout -> progressive delayed CENTRAL enhancement of the dense fibrotic stroma.',
        'Targetoid DWI & HBP: bright peripheral ring of restricted diffusion with dark fibrotic center ("target sign" on DWI and hepatobiliary phase).',
        'Classic Ancillary Triad: overlying hepatic capsular retraction directly above the subcapsular mass + upstream peripheral intrahepatic biliary ductal dilation.',
      ],
      whatItMeans:
        'NEVER treat empirically as HCC without tissue diagnosis! LR-M requires image-guided core biopsy (to confirm iCCA vs combined HCC-CCA vs metastasis) because chemotherapy, nodal dissection, and transplant eligibility differ fundamentally from HCC.',
      fragments: [
        'Targetoid Peripheral Rim APHE',
        'Central Delayed Fibrotic Core',
        'Overlying Capsular Retraction',
        'Upstream Dilated Bile Ducts',
      ],
    },
    {
      id: 'LR-TIV',
      pillLabel: 'LR-TIV',
      kicker: 'LI-RADS TIV · MACROVASCULAR INVASION',
      title: 'Tumor in Vein (Portal Vein Invasion)',
      shortSubtitle:
        'Solid enhancing tumor cast expanding the Right & Main Portal Vein lumen contiguous with right-lobe HCC — transplant contraindication.',
      definition:
        'Definite enhancing soft tissue inside a portal or hepatic vein lumen (regardless of whether a discrete parenchymal mass is visible), representing gross macrovascular invasion that immediately upstages disease to BCLC Stage C.',
      onImaging: [
        'Unequivocal Arterial Enhancement inside the venous lumen, classically showing linear fine arterial "thread-and-streaks" tumor neovascularity + washout parallel to the parenchymal HCC.',
        'Marked Venous Lumen Expansion (> 1.5x expected portal vein caliber, typically > 20–23 mm main portal vein) with direct contiguity to the adjacent infiltrative right-lobe HCC.',
        'DWI Restriction & FDG Avidity: bright restricted diffusion inside the distended vein matching the primary tumor — definitively separating LR-TIV from bland portal vein thrombus!',
      ],
      whatItMeans:
        'CRITICAL REPORT CALL: LR-TIV is an ABSOLUTE CONTRAINDICATION to liver transplantation and major curative resection — report exact proximal extension (segmental vs right/left branch vs main portal trunk vs SMV/splenic confluence) for systemic immunotherapy or Y-90 radioembolization.',
      fragments: [
        'Right-Lobe Parenchymal HCC',
        'Expanded Right & Main Portal Sleeve',
        'Enhancing Portal Vein Tumor Cast',
      ],
    },
  ],
};

export const LIVER_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * LIVER COUINAUD & LI-RADS v2018 3D (7 FELLOWSHIP TYPES)
   * ========================================================================== */
  'liver-lirads:Normal': {
    sequences: [
      {
        sequence: 'Multiphasic Dynamic T1-FS (Late Arterial, PVP, Delayed)',
        appearance:
          'Late hepatic arterial phase (30–35 s) shows strong hepatic artery opacification + early portal vein inflow with absent hepatic vein enhancement; portal venous phase (65–75 s) achieves peak uniform parenchymal and portal enhancement; delayed phase (3–5 min) shows smooth uniform washout equilibrium with zero focal lesions.',
      },
      {
        sequence: 'Axial T2-FS & MRCP / Biliary Mapping',
        appearance:
          'Homogeneous dark-intermediate hepatic parenchyma with smooth non-nodular surface contour, non-dilated central bile ducts (< 3 mm intrahepatic, <= 6–7 mm CBD), and fluid-bright pear-shaped gallbladder seated cleanly in Cantlie fossa.',
      },
      {
        sequence: 'Chemical-Shift In/Out-of-Phase T1 & DWI',
        appearance:
          'No diffuse steatosis (no signal drop on opposed-phase relative to spleen), no iron overload (no T2* in-phase signal loss), and smooth uniform DWI background without focal restricted diffusion.',
      },
    ],
    measurements: [
      {
        metric: 'Couinaud Segmental Vascular Planes',
        method:
          'Trace RHV (separates V/VIII from VI/VII), MHV to gallbladder fossa (Cantlie line: Right vs Left hemiliver), and LHV + falciform ligament (IV vs II/III) vertically; trace Right/Left Portal Vein bifurcation horizontally (superior II, IVa, VIII, VII vs inferior III, IVb, V, VI).',
        cutoff: '8 independent functional segments + posterior Segment I (Caudate directly draining to IVC)',
      },
      {
        metric: 'LI-RADS v2018 Eligibility Gate',
        method:
          'Verify patient clinical risk profile BEFORE assigning any LR-1 through LR-5 category.',
        cutoff:
          'Eligible ONLY: Cirrhosis, Chronic HBV (even non-cirrhotic), or Current/Prior HCC · EXCLUDE: age < 18, congenital hepatic fibrosis, vascular cirrhosis (Budd-Chiari, cardiac, HHT)',
      },
      {
        metric: 'Portal Vein & Bile Duct Caliber',
        method: 'Measure Main Portal Vein diameter at porta hepatis and Common Bile Duct anterior to MPV.',
        cutoff: 'Normal MPV <= 13 mm · Normal CBD <= 6–7 mm (up to 8–10 mm post-cholecystectomy)',
      },
    ],
    mimics: [
      {
        mimic: 'Transient Hepatic Attenuation / Intensity Difference (THAD / Arterioportal Shunt)',
        differentiator:
          'Peripheral wedge-shaped subcapsular arterial hyperenhancement with straight margins that becomes completely ISO-intense on portal venous phase, T2, and DWI with zero washout and zero mass effect — benign pseudolesion, NOT HCC.',
      },
      {
        mimic: 'Focal Fatty Sparing / Focal Steatosis (Seg IVb Adjacent to Falciform / GB Fossa)',
        differentiator:
          'Geographic zone at classic third-inflow sites (posterior Segment IVb anterior to portal bifurcation, adjacent to falciform ligament or gallbladder fossa) showing clear opposed-phase T1 signal drop with undisplaced vessels traversing straight through.',
      },
    ],
    surgeonChecklist: [
      'Map every focal observation strictly by Couinaud Segment (I through VIII) and state exact millimeter distance to the Right, Middle, and Left Hepatic Veins and portal bifurcation.',
      'Document arterial and portal venous variants (replaced right hepatic artery from SMA, replaced left from left gastric, portal trifurcation) critical for hepatectomy or transplant planning.',
      'State Future Liver Remnant (FLR) volume adequacy (>= 20–25% in healthy liver, >= 30% post-chemo, >= 40% in cirrhosis) before extended right or left hepatectomy.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH AND WITHOUT CONTRAST (BASELINE COUINAUD ANATOMY)\nPARENCHYMA & CONTOUR: Normal smooth hepatic contour without cirrhotic nodularity, steatosis, or focal parenchymal mass.\nPORTAL & HEPATIC VEINS: Patent main, right (anterior/posterior), and left portal veins defining the horizontal Couinaud plane; patent right, middle (Cantlie line), and left hepatic veins draining cleanly into the retrohepatic IVC.\nBILIARY TREE & GALLBLADDER: Unremarkable pear-shaped gallbladder in Cantlie fossa without wall thickening; non-dilated intrahepatic and common bile ducts (4 mm).\nIMPRESSION: Normal multiphasic liver MRI with standard Couinaud segmental vascular anatomy and no focal hepatic observation.',
  },

  'liver-lirads:Hemangioma': {
    sequences: [
      {
        sequence: 'T2-Weighted & Heavily T2-Weighted MRI (TE > 160 ms)',
        appearance:
          'Sharply circumscribed, markedly hyperintense ("lightbulb sign") lesion that REMAINS intensely bright on heavily T2-weighted sequences — closely matching CSF/fluid intensity while solid metastases and HCC fade to moderate T2 intensity.',
      },
      {
        sequence: 'Multiphasic Dynamic T1-FS / CT (Arterial -> PVP -> Delayed)',
        appearance:
          'Pathognomonic discontinuous, peripheral, nodular/globular arterial enhancement puddles matching the EXACT signal/attenuation of the abdominal aorta, progressing centripetally on portal venous and 3–5 min delayed phases without ever washing out.',
      },
      {
        sequence: 'DWI (b = 800) & Gadoxetate (Eovist) Pitfall',
        appearance:
          'High ADC (T2 shine-through, NOT true restriction!). CRITICAL EOVIST PITFALL: on gadoxetate (Eovist), hemangiomas appear DARK on transitional (3 min) and hepatobiliary (20 min) phases ("pseudo-washout") as surrounding hepatocytes take up contrast — NEVER mistake Eovist pseudo-washout for HCC!',
      },
    ],
    measurements: [
      {
        metric: 'Blood-Pool Enhancement Match',
        method:
          'Compare peripheral nodular puddles directly against the abdominal aorta on arterial phase and IVC/portal vein on portal venous and delayed phases.',
        cutoff: 'Exact aortic blood-pool match across all phases = LR-1 (Definitely Benign)',
      },
      {
        metric: 'Size Stratification (Typical vs Giant)',
        method: 'Measure maximum axial diameter on T2 or delayed phase.',
        cutoff: '< 4–5 cm typical (often flash-filling if < 1.5 cm) · >= 5–10 cm giant (may show central non-enhancing hyalinized cleft)',
      },
    ],
    mimics: [
      {
        mimic: 'Flash-Filling (High-Flow) Hemangioma vs LR-5 HCC',
        differentiator:
          'Small (< 1.5 cm) high-flow hemangiomas show uniform immediate arterial enhancement mimicking APHE — check T2 (markedly bright "lightbulb"), check arterial match to aorta, and verify ZERO washout on portal venous and delayed extracellular phases!',
      },
      {
        mimic: 'Hypervascular Neuroendocrine / Renal Cell Metastasis',
        differentiator:
          'Hypervascular metastases show continuous ring/solid arterial enhancement (not discontinuous globular blood-pool puddles), lower T2 signal on heavily T2-weighted images, true restricted diffusion (low ADC), and portal/delayed washout.',
      },
      {
        mimic: 'Sclerosed / Hyalinized Hemangioma vs Cholangiocarcinoma',
        differentiator:
          'Chronic involuted hemangiomas lose T2 brightness and may retract the capsule, mimicking LR-M — always compare against prior exams showing classic peripheral nodular fill-in and shrinkage over time.',
      },
    ],
    surgeonChecklist: [
      'Explicitly categorize as LI-RADS 1 (Definitely Benign — Cavernous Hemangioma) when classic blood-pool peripheral nodular fill-in is present so no unnecessary biopsy or surveillance is triggered.',
      'Warn against Eovist/gadoxetate "pseudo-washout" if hepatobiliary contrast was used; confirm marked T2 brightness and arterial discontinuous nodular puddles.',
      'Reserve surgical consultation ONLY for symptomatic giant hemangiomas (> 10 cm) causing Kasabach-Merritt consumptive coagulopathy or mass effect.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH AND WITHOUT CONTRAST (CAVERNOUS HEMANGIOMA)\nOBSERVATION (COUINAUD SEGMENT VII/VIII): Well-circumscribed 30 mm subcapsular right hepatic dome lesion demonstrating marked T2 hyperintensity persisting on heavily T2-weighted imaging ("lightbulb sign") and high ADC without restricted diffusion.\nDYNAMIC ENHANCEMENT: Discontinuous peripheral nodular globular arterial enhancement strictly matching abdominal aortic blood pool, with progressive centripetal fill-in on portal venous and 5-minute delayed phases without washout.\nIMPRESSION: Classic 30 mm cavernous hemangioma in Couinaud Segment VII/VIII (LI-RADS 1, definitely benign). No biopsy or follow-up imaging required.',
  },

  'liver-lirads:FNH': {
    sequences: [
      {
        sequence: 'Pre-Contrast T1 / T2 ("Stealth Lesion")',
        appearance:
          'Classically nearly isointense to background liver on T1 and T2 ("stealth lesion"), distinguished by subtle lobulated contour and a crisp T2-HYPERINTENSE / T1-hypointense central stellate fibrous scar.',
      },
      {
        sequence: 'Dynamic Arterial -> Portal Venous -> Delayed T1-FS',
        appearance:
          'Intense, homogeneous arterial hyperenhancement sparing the central stellate scar (often demonstrating a central spoke-wheel feeding artery on thin-slice CTA/MRA), fading rapidly to ISO-intensity on portal venous phase (ZERO washout, ZERO enhancing capsule), while the central scar retains contrast on 3–5 min delayed images.',
      },
      {
        sequence: 'Gadoxetate (Eovist) 20-Min Hepatobiliary Phase (HBP)',
        appearance:
          'DIAGNOSTIC CLINCHER (> 95% specificity): FNH is ISOINTENSE or HYPERINTENSE (often ring/doughnut-bright around the dark central scar!) on 20-minute HBP because hyperplastic hepatocytes express functioning OATP1B3 transporters with blind-ending malformed bile ductules.',
      },
    ],
    measurements: [
      {
        metric: 'Gadoxetate HBP Lesion-to-Liver Signal Ratio',
        method:
          'Compare solid lesion parenchyma (excluding central scar) to adjacent normal liver parenchyma at 20-minute HBP.',
        cutoff: 'Isointense or Hyperintense (>= 1.0 ratio) strongly confirms FNH over typical Adenoma (< 0.85 dark)',
      },
      {
        metric: 'LI-RADS Applicability Check',
        method:
          'Confirm non-cirrhotic, non-HBV background liver BEFORE diagnosing FNH.',
        cutoff: 'NEVER apply LI-RADS in normal liver — FNH-like nodules can occur in vascular liver disease (Budd-Chiari), which is ALSO excluded from LI-RADS!',
      },
    ],
    mimics: [
      {
        mimic: 'Hepatic Adenoma',
        differentiator:
          'Adenomas lack a central stellate scar, frequently harbor intracellular lipid (chemical-shift drop) or hemorrhage, and are classically HYPOINTENSE (dark) on 20-min Eovist HBP (except rare beta-catenin subtype).',
      },
      {
        mimic: 'Fibrolamellar Hepatocellular Carcinoma (FL-HCC)',
        differentiator:
          'Young non-cirrhotic adult with large heterogeneous mass and central scar: FL-HCC scar is T2-HYPOINTENSE (dark, calcified in ~40–65% on CT!) and non-enhancing, shows heterogeneous washout, is HBP DARK, and frequently has nodal metastases — opposite to FNH T2-bright delayed-enhancing scar!',
      },
      {
        mimic: 'Well-Differentiated HCC in Cirrhosis',
        differentiator:
          'Up to 5–10% of well-differentiated HCCs express OATP1B3 and retain Eovist on HBP! In a cirrhotic liver, NEVER call a hypervascular HBP-bright lesion "FNH" — apply LI-RADS and look closely for washout, capsule, or growth.',
      },
    ],
    surgeonChecklist: [
      'Confirm non-cirrhotic liver background and definitively differentiate FNH from Hepatic Adenoma using 20-minute gadoxetate (Eovist) HBP retention + central T2-bright delayed-enhancing stellate scar.',
      'Reassure clinician explicitly that FNH is a benign polyclonal vascular-malformation response with ZERO risk of malignant transformation and ZERO hemorrhage risk.',
      'State clearly that oral contraceptive cessation, biopsy, surveillance MRI, and surgical resection are NOT indicated for classic FNH.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH GADOXETATE DISODIUM (EOVIST) (FOCAL NODULAR HYPERPLASIA)\nLIVER BACKGROUND: Normal non-cirrhotic hepatic parenchyma without steatosis or portal hypertension.\nOBSERVATION (COUINAUD SEGMENT IVa/II): Lobulated 31 mm lesion nearly isointense on pre-contrast T1 and T2 containing a crisp T2-hyperintense central stellate scar. Demonstrates brisk homogeneous arterial phase hyperenhancement with a central spoke-wheel feeding artery, becoming isointense to liver on portal venous phase without washout or fibrous capsule, with delayed enhancement of the central scar.\nHEPATOBILIARY PHASE (20 MIN): Diffuse iso-to-hyperintense gadoxetate retention throughout the lesion parenchyma surrounding the hypointense central scar.\nIMPRESSION: Classic 31 mm Focal Nodular Hyperplasia (FNH) in Couinaud Segment IVa/II. Benign; no biopsy, follow-up, or intervention required.',
  },

  'liver-lirads:Adenoma': {
    sequences: [
      {
        sequence: 'Chemical-Shift In-Phase & Opposed-Phase T1 MRI',
        appearance:
          'HNF1A-inactivated subtype (~35–40%): diffuse, homogeneous microscopic intracellular lipid causing marked uniform signal dropout on opposed-phase T1. Subacute intralesional hemorrhage appears bright on pre-contrast fat-suppressed T1!',
      },
      {
        sequence: 'T2-Weighted & Dynamic Contrast T1-FS',
        appearance:
          'Well-circumscribed mass WITHOUT a central stellate scar. Inflammatory/telangiectatic subtype (~45–50%, highest bleeding risk) demonstrates a bright peripheral T2 rim ("atoll sign") and persistent delayed enhancement; beta-catenin subtype (~10–15%, highest HCC risk) may show arterial hyperenhancement and portal venous washout.',
      },
      {
        sequence: 'Gadoxetate (Eovist) 20-Min Hepatobiliary Phase (HBP)',
        appearance:
          'Classically HYPOINTENSE (dark!) on 20-min HBP (~85–90%) due to deficient OATP1B3 uptake — cleanly separating Hepatic Adenoma from HBP-bright FNH! (Caveat: rare beta-catenin-mutated adenomas can show paradoxical HBP retention and carry high malignant risk!)',
      },
    ],
    measurements: [
      {
        metric: 'Maximum Diameter (Surgical Resection Threshold)',
        method: 'Measure max 3D diameter on portal venous or HBP MRI.',
        cutoff: '>= 5.0 cm in women = surgical resection / embolization (rupture risk ~20–25%) · ANY size in men = resect (high beta-catenin HCC risk!)',
      },
      {
        metric: 'Molecular Subtype MRI Signatures',
        method: 'Assess opposed-phase fat drop (HNF1A), T2 atoll sign + persistent enhancement (Inflammatory), or washout/HBP atypia (Beta-catenin).',
        cutoff: 'HNF1A lowest HCC risk · Inflammatory highest bleeding risk · Beta-catenin highest HCC risk',
      },
    ],
    mimics: [
      {
        mimic: 'Focal Nodular Hyperplasia (FNH)',
        differentiator:
          'FNH has a classic T2-bright central stellate scar, zero intracellular fat or hemorrhage, and is ISO/HYPERINTENSE on 20-minute Eovist HBP — whereas Adenoma lacks a scar and is dark on HBP.',
      },
      {
        mimic: 'Steatotic Hepatocellular Carcinoma (HCC)',
        differentiator:
          'Intracellular fat can occur in BOTH HNF1A adenoma and well-differentiated HCC! Look for cirrhosis/HBV risk factors, enhancing fibrous capsule, portal venous washout, mosaic heterogeneity, and rapid growth favoring HCC (or malignant transformation inside a beta-catenin adenoma).',
      },
      {
        mimic: 'Hepatic Angiomyolipoma (AML)',
        differentiator:
          'AML contains MACROSCOPIC bulk fat (dark on fat-sat sequences, India-ink chemical shift rim) and prominent early draining hepatic vein, whereas HNF1A adenoma contains microscopic intracellular lipid.',
      },
    ],
    surgeonChecklist: [
      'Report exact millimeter diameter (> 5.0 cm threshold triggers surgical resection or transarterial embolization in women) and patient sex (ANY size adenoma in men warrants resection due to beta-catenin HCC risk).',
      'Explicitly state presence or absence of subacute intralesional or subcapsular hemorrhage (pre-contrast T1-FS bright foci) and proximity to the inferior liver capsule (high intraperitoneal rupture risk in Segment VI!).',
      'Suggest likely molecular MRI subtype (HNF1A steatotic vs Inflammatory atoll sign vs Beta-catenin) and recommend OCP/anabolic steroid cessation with 6-month MRI reassessment for lesions < 5 cm.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH GADOXETATE DISODIUM (EOVIST) (HEPATIC ADENOMA)\nLIVER BACKGROUND: Non-cirrhotic liver without portal hypertension.\nOBSERVATION (COUINAUD SEGMENT VI): Well-circumscribed 56 mm subcapsular inferior right-lobe mass lacking a central stellate scar. Demonstrates patchy microscopic intracellular lipid dropout on opposed-phase T1 and a 16 mm pre-contrast T1-FS hyperintense non-enhancing focus along its inferior subcapsular margin consistent with subacute intralesional hemorrhage.\nDYNAMIC & HBP: Heterogeneous arterial phase hyperenhancement fading on portal venous phase, becoming diffusely HYPOINTENSE on 20-minute hepatobiliary phase.\nIMPRESSION: 56 mm Couinaud Segment VI hepatic adenoma with subacute intralesional hemorrhage (HBP hypointense, excluding FNH). Because size exceeds 5 cm with subcapsular hemorrhage, recommend hepatobiliary surgery consultation for resection/embolization and cessation of estrogen/steroid therapy.',
  },

  'liver-lirads:LR-5-HCC': {
    sequences: [
      {
        sequence: 'Late Hepatic Arterial Phase (CT or MRI, 30–35 s)',
        appearance:
          'Hallmark Major Feature #1: vivid, unequivocal NON-RIM Arterial Phase Hyperenhancement (APHE) driven by unpaired neo-arterial angiogenesis — must be clearly higher than background liver and NOT ring/targetoid.',
      },
      {
        sequence: 'Portal Venous (65–75 s) & Delayed Phase (3–5 min)',
        appearance:
          'Hallmark Major Features #2 & #3: Non-peripheral washout (visually darker than background liver — score on PVP or delayed with extracellular gadolinium/CT, but strictly PVP ONLY with gadoxetate/Eovist!) paired with a smooth, uniform Enhancing Fibrous Capsule.',
      },
      {
        sequence: 'T2-FS, DWI & Chemical-Shift T1 (Ancillary Features)',
        appearance:
          'Mild-to-moderate T2 hyperintensity, restricted diffusion (bright DWI / dark ADC), mosaic nodule-in-nodule architecture, or intralesional fat/blood products (note: Ancillary Features may upgrade LR-3 -> LR-4, but NEVER upgrade LR-4 -> LR-5!).',
      },
    ],
    measurements: [
      {
        metric: 'LI-RADS v2018 Major Features Decision Matrix (Non-Rim APHE Present)',
        method:
          'Count additional Major Features (Washout, Enhancing Capsule, Threshold Growth >= 50% in <= 6m) stratified by outer-edge-to-outer-edge size (including capsule, measured on PVP/delayed/T2 — NOT arterial phase to avoid overestimation from perilesional corona!).',
        cutoff:
          '< 10 mm: 0 extra -> LR-3, >= 1 extra -> LR-4 (NEVER LR-5!) · 10–19 mm: Washout OR Growth -> LR-5 (Capsule alone = LR-4; >= 2 extra -> LR-5) · >= 20 mm: >= 1 extra (Washout, Capsule, OR Growth) -> LR-5!',
      },
      {
        metric: 'Milan / UNOS T2 Transplant Size Criteria',
        method: 'Count total LR-5 / treated HCC observations and measure maximum diameter on PVP/delayed.',
        cutoff: 'Within Milan: 1 lesion 2.0–5.0 cm OR up to 3 lesions each <= 3.0 cm, ZERO LR-TIV, ZERO extrahepatic mets',
      },
      {
        metric: 'Threshold Growth Definition (v2018)',
        method: 'Compare identical phase/sequence outer-edge diameter against prior study within 6 months.',
        cutoff: '>= 50% diameter increase in <= 6 months (ONLY this qualifies as a Major Feature in v2018; subthreshold growth is an ancillary feature!)',
      },
    ],
    mimics: [
      {
        mimic: 'THAD / Arterioportal Shunt (LR-2 / Benign Pseudolesion)',
        differentiator:
          'Peripheral wedge-shaped APHE without washout, without capsule, and completely invisible on pre-contrast T1, T2, PVP, and DWI.',
      },
      {
        mimic: 'Flash-Filling Hemangioma',
        differentiator:
          'Markedly T2-hyperintense ("lightbulb"), matches aortic blood pool across every phase, and shows ZERO washout on extracellular portal venous/delayed phases.',
      },
      {
        mimic: 'Intrahepatic Cholangiocarcinoma (LR-M)',
        differentiator:
          'Displays peripheral RIM APHE (not non-rim APHE!), peripheral washout with delayed central fibrotic enhancement, targetoid DWI, capsular retraction, and upstream biliary dilation — must classify as LR-M, NOT LR-5!',
      },
    ],
    surgeonChecklist: [
      'Measure observation outer-edge-to-outer-edge (INCLUDING enhancing capsule) on portal venous or delayed phase (avoid arterial phase measurement) and state exact Couinaud Segment (Segment VIII).',
      'Explicitly enumerate all LI-RADS v2018 Major Features present (Non-rim APHE + size >= 20 mm + washout + enhancing capsule) to lock in LR-5 without requiring biopsy.',
      'Confirm absence of macrovascular invasion (no LR-TIV), verify Milan/UNOS transplant eligibility count, and document signs of clinically significant portal hypertension (splenomegaly, varices, ascites) that preclude major surgical resection.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH AND WITHOUT CONTRAST (LI-RADS 5 HCC)\nCIRRHOSIS & VASCULATURE: Nodular cirrhotic liver without focal capsular retraction; patent portal and hepatic veins without tumor in vein (no LR-TIV).\nOBSERVATION #1 (COUINAUD SEGMENT VIII): 34 mm outer-edge-to-outer-edge well-circumscribed observation (measured on portal venous phase) demonstrating vivid non-rim arterial phase hyperenhancement, non-peripheral portal venous and delayed washout, and a smooth delayed enhancing fibrous capsule with internal mosaic architecture.\nANCILLARY FEATURES: Mild T2 hyperintensity and restricted diffusion.\nIMPRESSION: 34 mm Couinaud Segment VIII LI-RADS 5 (LR-5, definitely hepatocellular carcinoma). Solitary lesion within Milan transplant criteria (<= 5 cm) without macrovascular invasion (no LR-TIV); refer to multidisciplinary hepatobiliary tumor board.',
  },

  'liver-lirads:LR-M-Cholangio': {
    sequences: [
      {
        sequence: 'Multiphasic Dynamic CT / MRI (Targetoid Kinetics)',
        appearance:
          'Hallmark Targetoid LR-M pattern: irregular peripheral RIM arterial phase hyperenhancement (viable cellular outer rim) -> peripheral washout -> progressive delayed CENTRAL enhancement (3–10 min) as contrast slowly diffuses into the dense desmoplastic fibrotic core!',
      },
      {
        sequence: 'DWI (b = 800) & Gadoxetate Hepatobiliary Phase (HBP)',
        appearance:
          'Targetoid diffusion restriction (bright hypercellular peripheral ring surrounding a less-restricted fibrotic center) and classic HBP "target sign" (central contrast cloud retention inside a dark peripheral rim).',
      },
      {
        sequence: 'T2-Weighted / MRCP & Capsular Contour',
        appearance:
          'Classic morphologic triad directly visible in 3D: subcapsular mass + OVERLYING HEPATIC CAPSULAR RETRACTION (desmoplastic pull) + UPSTREAM PERIPHERAL INTRAHEPATIC BILIARY DUCTAL DILATION distal to the obstructing tumor!',
      },
    ],
    measurements: [
      {
        metric: 'LR-M Targetoid vs Non-Targetoid Criteria (v2018)',
        method:
          'Any ONE targetoid dynamic/DWI/HBP feature (Rim APHE, Peripheral washout, Delayed central enhancement, Targetoid restriction, Targetoid TP/HBP) OR non-targetoid malignant features (infiltrative appearance, marked restriction, necrosis) without LR-5/LR-TIV criteria assigns LR-M.',
        cutoff: 'LR-M sensitivity > 90% for iCCA & non-HCC malignancy (note: ~30–40% of LR-M lesions are atypical HCCs, so biopsy is MANDATORY!)',
      },
      {
        metric: 'Resectability & Nodal Staging Checklist',
        method:
          'Assess portal triad/celiac/portacaval lymph nodes (> 1 cm short axis), satellite nodules, vascular encasement of contralateral portal/hepatic vein, and biliary confluence involvement.',
        cutoff: 'Contralateral portal/biliary involvement or distant/para-aortic nodal mets typically preclude curative R0 resection',
      },
    ],
    mimics: [
      {
        mimic: 'Confluent Hepatic Fibrosis (Cirrhosis Mimic!)',
        differentiator:
          'Geographic wedge-shaped band (classically medial Segment IV or anterior Segment VIII) radiating to the liver capsule with capsular retraction and delayed enhancement — lacks a discrete lobulated mass, lacks rim APHE, lacks biliary dilation, and shows NO diffusion restriction!',
      },
      {
        mimic: 'Adenocarcinoma Liver Metastasis (Colorectal / Pancreatic / Breast)',
        differentiator:
          'Produces an identical targetoid LR-M rim-enhancing pattern! Multiplicity, absence of upstream peripheral biliary dilation, and clinical history of extrahepatic primary favor metastasis — biopsy confirms diagnosis.',
      },
      {
        mimic: 'Hepatic Abscess (Pyogenic / Cluster Sign)',
        differentiator:
          'Double-target sign (central T2-bright liquefied pus with intense CENTRAL DWI restriction, NOT peripheral targetoid restriction!), surrounding transient perilesional edema/THAD, and acute fever/leukocytosis.',
      },
    ],
    surgeonChecklist: [
      'Classify explicitly as LI-RADS M (Probably or Definitely Malignant, Not HCC-Specific) and recommend targeted image-guided core biopsy rather than empiric HCC ablation or transplant listing.',
      'Document overlying hepatic capsular retraction, exact segmental extent of upstream dilated intrahepatic bile ducts, satellite lesions, and porta hepatis / celiac lymphadenopathy.',
      'Evaluate vascular encasement of the Right/Middle Hepatic Veins and Main/Contralateral Portal Vein branches to determine R0 surgical resectability.',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH AND WITHOUT CONTRAST (LI-RADS M — INTRAHEPATIC CHOLANGIOCARCINOMA)\nOBSERVATION (COUINAUD SEGMENT VIII/VII): Lobulated 36 mm subcapsular right hepatic lobe mass causing focal overlying hepatic capsular retraction and abrupt upstream dilation of adjacent peripheral right intrahepatic biliary radicles.\nTARGETOID ENHANCEMENT & DWI: Irregular peripheral rim arterial phase hyperenhancement with peripheral washout and progressive delayed central enhancement of a desmoplastic fibrotic core, paired with targetoid peripheral restricted diffusion.\nSTAGING: Patent main and left portal veins (no LR-TIV); inspect porta hepatis and portacaval stations for regional nodal enlargement.\nIMPRESSION: 36 mm Couinaud Segment VIII/VII LI-RADS M observation with targetoid enhancement, overlying capsular retraction, and upstream biliary dilation — highly suspicious for mass-forming intrahepatic cholangiocarcinoma (vs combined HCC-CCA or metastasis). Recommend tissue biopsy and multidisciplinary hepatobiliary oncology staging.',
  },

  'liver-lirads:LR-TIV': {
    sequences: [
      {
        sequence: 'Late Hepatic Arterial Phase (CT / MRI)',
        appearance:
          'DIAGNOSTIC CLINCHER: unequivocal intraluminal arterial enhancement inside the distended Right and Main Portal Vein — classically showing linear branching arterial "thread-and-streaks" neovascularity directly contiguous with an infiltrative right-lobe parenchymal HCC!',
      },
      {
        sequence: 'Portal Venous & Delayed Phase',
        appearance:
          'Intravascular soft-tissue tumor cast expands and distends the Right & Main Portal Vein (> 1.5x expected lumen caliber) with contrast washout matching the parenchymal tumor, often accompanied by cavernous collateralization or segmental perfusional wedge (THAD).',
      },
      {
        sequence: 'DWI (b = 800) & T2-FS',
        appearance:
          'Markedly bright restricted diffusion (low ADC) and intermediate T2 soft-tissue signal filling the expanded portal vein — identically matching the parenchymal primary tumor and definitively ruling out bland thrombus!',
      },
    ],
    measurements: [
      {
        metric: 'LR-TIV Diagnostic Threshold (v2018)',
        method:
          'Identify definite enhancing soft tissue inside a vein (portal or hepatic vein/IVC) regardless of whether a discrete parenchymal mass is visible; ALWAYS state the most likely etiology.',
        cutoff: 'Dictate "LR-TIV, definitely due to HCC" (when contiguous with LR-5) vs "LR-TIV, probably due to non-HCC malignancy" (if contiguous with LR-M)',
      },
      {
        metric: 'Portal Vein Expansion & Vp Classification (Japanese Liver Cancer Study Group)',
        method:
          'Measure expanded portal trunk diameter and map exact proximal-most intravascular tip.',
        cutoff: 'Vp1 distal to 2nd-order · Vp2 2nd-order branch · Vp3 1st-order RPV/LPV · Vp4 Main Portal Trunk or contralateral branch (highest risk; absolute transplant contraindication!)',
      },
    ],
    mimics: [
      {
        mimic: 'Bland (Non-Tumoral) Portal Vein Thrombus (Common in Cirrhosis!)',
        differentiator:
          'Bland thrombus shows ZERO arterial enhancement (confirm on subtracted arterial T1-FS!), ZERO "thread-and-streaks" neovascularity, NO vein expansion (vein caliber stays normal or shrinks chronically into cavernous transformation), and NO diffusion restriction!',
      },
      {
        mimic: 'Venous Mixing / Pseudothrombus Artifact',
        differentiator:
          'Unopacified venous blood streaming from the splenic/SMV confluence on early arterial phase mimics a filling defect — disappears completely into uniform bright contrast on portal venous and delayed phases!',
      },
      {
        mimic: 'Tumor-in-Vein From Non-HCC Malignancy (iCCA / RCC / Adrenal)',
        differentiator:
          'LR-TIV is NOT exclusive to HCC! Always inspect the contiguous parenchymal liver lesion (LR-5 vs LR-M) AND inspect the kidneys/IVC (Renal Cell Carcinoma tumor thrombus climbs the IVC into the retrohepatic segment!).',
      },
    ],
    surgeonChecklist: [
      'CRITICAL CALL: Clearly headline "LI-RADS TIV (Tumor in Vein)" in the Impression — it immediately upstages the patient to BCLC Stage C and is an ABSOLUTE CONTRAINDICATION to liver transplantation and routine resection!',
      'Specify exact anatomical extent of the intravascular tumor cast (Right Anterior/Posterior branches -> Right Portal Trunk -> Main Portal Bifurcation -> Main Portal Trunk / Vp3 vs Vp4) and note whether the Left Portal Vein remains patent for selective Y-90 TARE radioembolization.',
      'Always verify enhancement on subtracted arterial phase T1-FS images to avoid false positives from T1-bright subacute bland clot!',
    ],
    synopticDictation:
      'MRI ABDOMEN WITH AND WITHOUT CONTRAST (LI-RADS TIV — CRITICAL CALL)\nPARENCHYMAL MASS: Ill-defined infiltrative 42 mm right hepatic lobe mass (Couinaud Segments V/VIII) with arterial hyperenhancement, portal venous washout, and restricted diffusion directly invading the adjacent right portal vein.\nTUMOR IN VEIN (LR-TIV): Solid soft-tissue tumor cast markedly expanding the right portal vein trunk (21 mm caliber) and extending proximally across the portal bifurcation into the main portal vein (Vp4). Subtracted late arterial phase confirms unequivocal intraluminal arterial "thread-and-streaks" enhancement with portal venous washout and matching restricted diffusion — definitively distinguishing tumor in vein from bland thrombus. Left portal vein and hepatic veins remain patent.\nIMPRESSION: LI-RADS TIV (Tumor in Vein), definitely due to hepatocellular carcinoma, expanding the right and main portal vein (Vp4). CRITICAL FINDING — precludes liver transplantation and major surgical resection; refer urgently to multidisciplinary hepatobiliary oncology for systemic immunotherapy and/or selective Y-90 radioembolization.',
  },
};
