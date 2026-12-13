import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const STROKE_STUDIO_DEF: Studio3DDefinition = {
  id: 'neuro-vascular',
  organSystem: 'neuro',
  modalities: ['CT', 'CTA', 'MRI'],
  regionBadge: '3D NEUROVASCULAR STUDIO · CIRCLE OF WILLIS, STROKE & HEMORRHAGE',
  titlePrefix: 'Circle of Willis, Stroke & ',
  titleItalic: 'Intracranial Hemorrhage 3D',
  tagline:
    'Translucent Cranial Vault with Coronal & Lambdoid Sutures, Midline Falx, Basal Ganglia & Complete 3D Circle of Willis: M1 ASPECTS, Watershed, EDH, SDH, AComm SAH, Putaminal ICH & CVST',
  displacedLabel: 'Cut-Out / Reveal',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Angiogram',
  realCaseImage: '/cases/neuro/acute-stroke-mri-ct.jpg',
  realCaseTitle: 'Clinical Neurovascular Correlation · Code Stroke CT, CTA & DWI MRI',
  audioUrl: '/audio/curriculum/neuro-acute-stroke/slide-01.mp3',
  cameras: [
    { id: 'anterior34', label: '3/4 Cerebral Vascular', pos: [-2.85, 0.95, 2.85], target: [-0.06, 0.04, 0.04] },
    { id: 'willis', label: 'Circle of Willis 3D', pos: [-0.72, -1.22, 2.18], target: [0, -0.14, 0.34] },
    { id: 'axial', label: 'Axial CT/DWI Plane', pos: [-0.20, 4.35, 0.72], target: [0, 0.04, 0.04] },
    { id: 'basalWillis', label: 'Basal Skull Base', pos: [-1.35, -1.55, 3.10], target: [0, -0.08, 0.28] },
    { id: 'sagittal', label: 'Sagittal Falx & SSS', pos: [-3.40, 1.35, -1.60], target: [0, 0.16, -0.15] },
  ],
  classification: {
    whyUsed:
      'Unifies emergent Code Stroke vascular triage (NCCT ASPECTS core scoring, CTA large-vessel occlusion & collateral grading, watershed hemodynamics) with neurosurgical intracranial hemorrhage localization (extra-axial EDH vs SDH vs aneurysmal SAH, hypertensive ICH + IVH, and cerebral venous sinus thrombosis) to direct IV thrombolysis, mechanical thrombectomy, craniotomy, EVD placement, coiling/clipping, or immediate anticoagulation.',
    gradedOn:
      'Compartmental anatomic boundaries (sutures vs dural reflections: EDH respects sutures and crosses falx/tentorium, whereas SDH crosses sutures and stops at the midline falx), arterial territorial vs borderzone vs non-arterial venous distribution, ASPECTS 10-point MCA score, Modified Fisher SAH grade, and ABC/2 parenchymal hematoma volume.',
    readingIt:
      'Always clear NCCT in stroke windows (width 35–40 HU, level 35–40 HU) to detect subtle insular ribbon or lentiform hypodensity before reviewing CTA MIPs from the aortic arch through the Circle of Willis and venous dural sinuses. For every hemorrhage, first name the exact compartment (epidural, subdural, subarachnoid, parenchymal, intraventricular), measure maximum thickness or ABC/2 volume, quantify midline shift at the septum pellucidum, and inspect basal cistern patency and temporal horn size.',
    pitfalls:
      'Never miss a hyperdense M1 MCA or basilar artery sign on thin-section NCCT, and never withhold anticoagulation in CVST simply because a parasagittal hemorrhagic venous infarct is present! Always verify whether an extra-axial collection stops at cranial sutures (EDH) or sweeps across them (SDH), and check the posterior occipital horns and interpeduncular cistern on every trauma or thunderclap headache CT for subtle dependent blood.',
  },
  dictationTemplate:
    'CT HEAD WITHOUT CONTRAST & CTA HEAD/NECK (CODE STROKE PROTOCOL)\nHEMORRHAGE: No acute intracranial hemorrhage, extra-axial collection, or hydrocephalus.\nEARLY ISCHEMIC CHANGES: Subtle loss of gray-white differentiation involving the right insular ribbon and lentiform nucleus with a hyperdense right M1 middle cerebral artery sign; right MCA ASPECTS = 8/10.\nCTA HEAD & NECK: Abrupt occlusive filling defect within the proximal right M1 MCA segment with moderate pial collaterals; patent bilateral ICAs, ACAs, basilar artery, PCAs, and dural venous sinuses.\nIMPRESSION: Acute right M1 MCA large-vessel occlusion (ASPECTS 8/10) without intracranial hemorrhage. Critical finding communicated immediately to stroke neurology and neurointerventional radiology for thrombolysis and mechanical thrombectomy evaluation.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'NEUROVASCULAR ANATOMY · CIRCLE OF WILLIS',
      title: 'Cranial Vault, Sutures & Circle of Willis',
      shortSubtitle:
        'Translucent skull with Coronal & Lambdoid sutures, Falx Cerebri, symmetric basal ganglia & ventricles, patent Circle of Willis and Superior Sagittal Sinus.',
      definition:
        'Baseline 3D intracranial vascular and compartmental architecture displaying the polygonal arterial anastomotic ring at the skull base (bilateral ICAs, A1/A2 ACAs + AComm, M1/M2 MCAs, Basilar + P1/P2 PCAs + PComms) paired with the dural venous sinuses and dural/sutural boundaries that govern intracranial hemorrhage.',
      onImaging: [
        'Cranial Vault & Dural Landmarks: Periosteal dura fuses tightly at the Coronal and Lambdoid sutures (limiting EDH), whereas the subdural potential space sweeps freely across sutures but terminates at the midline Falx Cerebri (limiting SDH).',
        'Circle of Willis: Complete anterior-to-posterior collateral ring seated in the suprasellar cistern (classic complete polygon present in ~20–25% of adults; fetal PCA or hypoplastic A1 are frequent physiologic variants).',
        'Dural Venous Sinuses: Superior Sagittal Sinus enlarges posteriorly to the Torcula Herophili and drains into bilateral Transverse and Sigmoid Sinuses (right transverse sinus is dominant in ~60%).',
      ],
      whatItMeans:
        'Baseline neurovascular and compartmental roadmap — switch between Basal Circle of Willis, Sagittal Falx & SSS, and Axial CT/DWI views or isolate Brain & Skull vs Vessels & Bleed.',
      fragments: [
        'Translucent Glass Cranial Vault',
        'Coronal & Lambdoid Sutures',
        'Cerebral Hemispheres & Falx',
        'Lateral Ventricles & Basal Ganglia',
        '3D Circle of Willis',
        'Superior Sagittal & Transverse Sinuses',
      ],
    },
    {
      id: 'MCA-M1-ASPECTS',
      pillLabel: 'M1 ASPECTS',
      kicker: 'CODE STROKE · LARGE VESSEL OCCLUSION',
      title: 'Acute Right M1 MCA Occlusion (ASPECTS)',
      shortSubtitle:
        'Vivid hyperdense intraluminal right M1 thrombus cast inside a translucent sleeve with ghost-grey distal M2/M3 cutoff and right MCA ASPECTS wedge.',
      definition:
        'Acute thromboembolic occlusion of the horizontal M1 segment of the right middle cerebral artery causing cytotoxic edema across the deep lenticulostriate (caudate, lentiform, internal capsule) and superficial cortical MCA territories (insula + M1–M6) quantified by the 10-point ASPECTS score.',
      onImaging: [
        'Non-Contrast CT: Hyperdense right M1 MCA sign (> 43 HU or > 1.2x contralateral M1) plus earliest parenchymal signs — loss of the right Insular Ribbon and obscuration of the right Lentiform Nucleus.',
        'CT Angiography (CTA): Abrupt intraluminal cutoff in the proximal right M1 trunk with delayed or diminished distal M2/M3 pial collateral opacification.',
        'CT Perfusion / DWI MRI: High-signal DWI / low-ADC ischemic core (CBF < 30%) surrounded by salvageable penumbra (Tmax > 6 s mismatch) guiding mechanical thrombectomy.',
      ],
      whatItMeans:
        'TIME-CRITICAL THROMBECTOMY CALL: Immediately report exact occlusion site (proximal vs distal M1), 10-point ASPECTS score, and collateral grade — mechanical thrombectomy is standard of care up to 24 hours in selected patients!',
      fragments: [
        'Expanded Right M1 Vessel Sleeve',
        'Hyperdense Right M1 Thrombus Cast',
        'Hypoperfused Right M2–M3 Branches',
        'Right MCA ASPECTS Territory',
        'Loss of Right Insular Ribbon',
      ],
    },
    {
      id: 'Watershed-Infarct',
      pillLabel: 'Watershed',
      dividerAfter: true,
      kicker: 'HEMODYNAMIC STROKE · BORDERZONE',
      title: 'Borderzone "String of Pearls" Infarct',
      shortSubtitle:
        'Beaded chain of deep centrum semiovale infarcts between ACA/MCA & MCA/PCA territories driven by tight proximal right ICA stenosis.',
      definition:
        'Hemodynamic low-flow ischemic infarction occurring at the distal-most arterial junction zones where perfusion pressure drops first — classically manifesting as a linear parasagittal chain of >= 3 confluent ovoid white matter lesions ("string of pearls" / rosary pattern) in the centrum semiovale driven by high-grade ipsilateral ICA stenosis or systemic hypotension.',
      onImaging: [
        'Internal (Deep) Borderzone: Linear "String of Pearls" chain of >= 3 rounded DWI-bright / ADC-dark infarcts coursing parasagittally through the right centrum semiovale and corona radiata (junction of deep lenticulostriate and superficial medullary perforators).',
        'External (Cortical) Borderzones: Triangular wedge-shaped infarcts at the anterior frontal (ACA-MCA) and posterior parieto-occipital (MCA-PCA) cortical junctions.',
        'CTA / Carotid Ultrasound: Tight focal proximal right ICA stenosis (> 70–85% NASCET) with eccentric calcified atherosclerotic plaque and impaired downstream cerebrovascular reserve.',
      ],
      whatItMeans:
        'CRITICAL HEMODYNAMIC MANAGEMENT: Avoid aggressive blood pressure lowering (permissive hypertension prevents infarct extension!) and immediately image the ipsilateral carotid bifurcation for urgent endarterectomy (CEA) or stenting (CAS).',
      fragments: [
        'Proximal Right ICA Stenosis Plaque',
        'Centrum Semiovale "String of Pearls"',
        'Anterior & Posterior Cortical Borderzones',
      ],
    },
    {
      id: 'Epidural-Hematoma',
      pillLabel: 'EDH',
      kicker: 'ARTERIAL TRAUMA · RESPECTS SUTURES',
      title: 'Acute Arterial Epidural Hematoma (EDH)',
      shortSubtitle:
        'Biconvex lentiform arterial hematoma strictly bounded by Coronal & Lambdoid sutures from a torn Middle Meningeal Artery + temporal fracture.',
      definition:
        'High-pressure arterial blood dissecting the potential space between the inner table of the calvarium and the tightly adherent periosteal layer of dura mater — classically caused by a temporal bone fracture lacerating the Middle Meningeal Artery at the pterion.',
      onImaging: [
        'Shape & Boundaries: Crisp BICONVEX (lentiform) hyperdense extra-axial lens that STRICTLY STOPS at the Coronal and Lambdoid cranial sutures where periosteal dura fuses firmly to bone, yet CAN cross the midline Falx or Tentorium!',
        'Active Bleed Sign ("Swirl Sign"): Focal hypodense streaks inside the bright acute hematoma signify hyperacute unclotted arterial extravasation predicting rapid expansion.',
        'Bone Windows: Overlying linear right temporoparietal skull fracture crossing the middle meningeal arterial groove in > 85–90% of adult cases.',
      ],
      whatItMeans:
        'NEUROSURGICAL EMERGENCY: Despite a classic transient "lucid interval," arterial pressure drives rapid uncal herniation — emergent craniotomy is indicated for volume > 30 mL (regardless of GCS!), thickness > 15 mm, or midline shift > 5 mm.',
      fragments: [
        'Biconvex Arterial EDH Mass',
        'Torn Middle Meningeal Artery',
        'Fractured Temporoparietal Calvarial Window',
      ],
    },
    {
      id: 'Subdural-Hematoma',
      pillLabel: 'SDH',
      kicker: 'VENOUS TRAUMA · CROSSES SUTURES',
      title: 'Acute Venous Subdural Hematoma (SDH)',
      shortSubtitle:
        'Sweeping crescentic venous hematoma crossing Coronal & Lambdoid sutures, arresting cleanly at the midline Falx Cerebri with midline shift.',
      definition:
        'Venous hemorrhage accumulating between the inner meningeal dural border layer and the arachnoid mater following rotational acceleration-deceleration shear of superior cortical bridging veins draining into the Superior Sagittal Sinus.',
      onImaging: [
        'Shape & Boundaries: Sweeping CRESCENTIC (concavo-convex) layer draping the entire right hemispheric convexity — unmistakably CROSSES both Coronal and Lambdoid sutures, but STOPS sharply at the midline Falx Cerebri and Tentorium!',
        'Mass Effect: Effacement of right convexity sulci and right lateral ventricle with leftward subfalcine midline shift (measure perpendicular distance of septum pellucidum from inner-table midline).',
        'Density Pitfall: Acute SDH is hyperdense (~60–80 HU), but subacute (1–3 weeks) or severely anemic (Hb < 8 g/dL) SDH becomes ISO-DENSE to cortex — hunt for medial buckling of the gray-white interface and asymmetric sulcal effacement!',
      ],
      whatItMeans:
        'SURGICAL EVACUATION THRESHOLDS: Urgent neurosurgical craniotomy/burr-hole evacuation is indicated for acute SDH thickness > 10 mm OR midline shift > 5 mm regardless of GCS (or any drop in GCS >= 2 points).',
      fragments: [
        'Crescentic Venous SDH Layer',
        'Torn Cortical Bridging Veins',
        'Bowed Midline Falx & Shifted Ventricles',
      ],
    },
    {
      id: 'Aneurysmal-SAH',
      pillLabel: 'AComm SAH',
      kicker: 'THUNDERCLAP EMERGENCY · BERRY ANEURYSM',
      title: 'Ruptured AComm Aneurysm & Basal SAH',
      shortSubtitle:
        'Golden-amber AComm berry aneurysm dome with crimson daughter rupture bleb above a translucent star-shaped basal cistern SAH cast.',
      definition:
        'Rupture of a saccular ("berry") aneurysm arising from the Anterior Communicating Artery complex (the single most frequent site of aneurysmal subarachnoid hemorrhage, ~30–35%) flooding the basal subarachnoid cisterns under systemic arterial pressure.',
      onImaging: [
        'Non-Contrast CT: Hyperdense blood outlining the pathognomonic 5-pointed star ("pentagram") of the suprasellar cistern, anterior interhemispheric fissure, bilateral Sylvian fissures, and perimesencephalic cisterns — inspect temporal horns for early acute communicating hydrocephalus!',
        'CT Angiography (CTA): Lobulated saccular aneurysm dome projecting anterosuperiorly off the AComm with a focal daughter rupture bleb; characterize dome height, neck width, dome-to-neck ratio, and A1 dominance.',
        'Delayed MRI / FLAIR: Sulcal FLAIR hyperintensity ("dirty CSF") and SWI blooming maintain > 95% sensitivity when CT is delayed beyond 6–24 hours after thunderclap onset.',
      ],
      whatItMeans:
        'DUAL URGENCY: Immediate CTA + neurosurgery/neurointerventional activation for endovascular coiling or microsurgical clipping (< 24 h to prevent fatal rebleeding), EVD for acute hydrocephalus, and nimodipine + TCD monitoring for delayed vasospasm (days 4–14).',
      fragments: [
        'Ruptured AComm Saccular Aneurysm',
        'Aneurysm Dome Rupture Bleb',
        'Star-Shaped Basal Cistern SAH Cast',
        'Early Dilated Temporal Horns',
      ],
    },
    {
      id: 'Basal-Ganglia-ICH',
      pillLabel: 'Putaminal ICH',
      kicker: 'HYPERTENSIVE BLEED · IVH EXTENSION',
      title: 'Hypertensive Putaminal ICH + IVH',
      shortSubtitle:
        'Ovoid right putaminal hematoma with a vivid crimson intraventricular rupture cast (IVH) inside the translucent dilated right lateral ventricle.',
      definition:
        'Spontaneous deep parenchymal hemorrhage centered in the right putamen / external capsule (~35–50% of hypertensive ICH) caused by lipohyalinosis and Charcot-Bouchard microaneurysm rupture of lateral lenticulostriate arteries arising from the M1 MCA, frequently dissecting medially across the internal capsule into the lateral ventricle.',
      onImaging: [
        'Non-Contrast CT: Well-marginated ovoid hyperdense mass (50–80 HU) in the right lentiform nucleus surrounded by a hypodense rim of perihematomal vasogenic edema, with medial extension into the right lateral ventricle and dependent occipital horn layering.',
        'CTA "Spot Sign": Tiny punctate focus of arterial contrast extravasation (>= 120 HU, non-contiguous with normal vessels) inside the acute hematoma strongly predicts rapid hematoma expansion and high mortality!',
        'Volume Calculation (ABC/2): Multiply max axial length (A) x perpendicular width (B) x craniocaudal height (C, slice count x thickness) divided by 2 to quantify exact hematoma volume in milliliters.',
      ],
      whatItMeans:
        'ACUTE HEMORRHAGE BUNDLE: Immediately report ABC/2 volume, presence of IVH/hydrocephalus (EVD indication), CTA Spot Sign, and deep vs lobar location (lobar ICH in age > 55 raises Cerebral Amyloid Angiopathy; young or atypical ICH warrants CTA/MRI for underlying AVM, cavernoma, or tumor).',
      fragments: [
        'Right Putaminal Hematoma Core',
        'Medial Intraventricular Rupture Cast',
        'Perihematomal Vasogenic Edema Cuff',
        'Ruptured Lenticulostriate Perforators',
      ],
    },
    {
      id: 'Venous-Sinus-CVST',
      pillLabel: 'CVST',
      kicker: 'VENOUS STROKE · EMPTY DELTA SIGN',
      title: 'Superior Sagittal Sinus Thrombosis (CVST)',
      shortSubtitle:
        'Intraluminal thrombus cast seated inside an open Superior Sagittal Sinus window with Empty Delta rim and non-arterial parasagittal hemorrhage.',
      definition:
        'Thrombotic occlusion of the Superior Sagittal Sinus (most commonly affected dural sinus, ~60%) obstructing cerebral venous outflow, elevating capillary venular pressure, and producing classic non-arterial parasagittal vasogenic edema and cortical-subcortical venous hemorrhagic infarction.',
      onImaging: [
        'Non-Contrast CT: Hyperdense posterior Superior Sagittal Sinus ("Dense Triangle / Filled Delta Sign") and linear hyperdense thrombosed high-convexity cortical vein ("Cord Sign") paired with a high parasagittal hemorrhagic infarct straddling the ACA-MCA border.',
        'CT Venography (CTV) / Contrast T1 MRI: Pathognomonic "Empty Delta Sign" — triangular enhancing collateral dural sinus walls surrounding a dark, non-enhancing intraluminal thrombus core near the torcula!',
        'MRV & SWI / T2* GRE: Absent flow void in the Superior Sagittal Sinus on 2D Time-of-Flight or contrast-enhanced MRV with intense dark susceptibility blooming inside the thrombosed sinus and cortical vein on SWI.',
      ],
      whatItMeans:
        'PARADOXICAL CRITICAL ACTION: Systemic therapeutic anticoagulation (heparin / LMWH) is the FIRST-LINE treatment EVEN WHEN a parasagittal hemorrhagic venous infarct is already present — stopping clot propagation relieves venous hypertension and saves surrounding brain!',
      fragments: [
        'Translucent Superior Sagittal Sinus Sleeve',
        'Intraluminal SSS Thrombus Cast',
        'Torcular Empty Delta Enhancing Rim',
        'Parasagittal Hemorrhagic Venous Infarct',
        'Thrombosed Cortical Vein (Cord Sign)',
      ],
    },
  ],
};

export const STROKE_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * CIRCLE OF WILLIS, STROKE & INTRACRANIAL HEMORRHAGE 3D (8 FELLOWSHIP TYPES)
   * ========================================================================== */
  'neuro-vascular:Normal': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (Brain + Stroke + Bone Windows)',
        appearance:
          'Symmetric gray-white matter differentiation across the insular ribbons, lentiform nuclei, caudate heads, and cortical gyri; patent suprasellar and perimesencephalic basal cisterns; symmetric lateral ventricles without midline shift; intact calvarium and cranial sutures.',
      },
      {
        sequence: 'CT Angiography (CTA) Head & Neck with Multiplanar MIPs',
        appearance:
          'Smooth uniform luminal opacification of bilateral cervical/petrous/cavernous/supraclinoid ICAs, A1/A2 ACAs + AComm, M1/M2/M3 MCAs, vertebral arteries, basilar artery, P1/P2 PCAs, and PComms without stenosis, occlusion, dissection flap, or saccular aneurysm.',
      },
      {
        sequence: 'DWI / ADC, FLAIR, SWI & MR Venography (MRV)',
        appearance:
          'Uniform DWI/ADC background with zero restricted diffusion, crisp dark T2 flow voids across the Circle of Willis and Superior Sagittal / Transverse Sinuses, and no susceptibility blooming on SWI.',
      },
    ],
    measurements: [
      {
        metric: 'Midline Shift & Basal Cistern Patency',
        method:
          'Draw a line between the anterior and posterior falx attachments on axial CT at the foramen of Monro and measure perpendicular displacement of the septum pellucidum.',
        cutoff: 'Normal midline shift = 0 mm · Clinically significant surgical shift >= 5 mm',
      },
      {
        metric: 'Evans Index (Ventricular Caliber)',
        method:
          'Ratio of maximum bifrontal horn width to maximum inner-table biparietal skull diameter on the same axial slice.',
        cutoff: 'Normal < 0.30 · Ventriculomegaly / hydrocephalus >= 0.30 (paired with temporal horn width > 2 mm)',
      },
      {
        metric: 'Normal Major Intracranial Vessel Calibers',
        method: 'Measure orthogonal luminal diameter on source CTA slices.',
        cutoff: 'Supraclinoid ICA 3.2–4.2 mm · M1 MCA 2.4–3.2 mm · Basilar trunk 2.8–3.8 mm (> 4.5 mm = ectasia)',
      },
    ],
    mimics: [
      {
        mimic: 'Fetal Origin of Posterior Cerebral Artery (Physiologic Variant)',
        differentiator:
          'Large PComm supplying the PCA directly from the supraclinoid ICA paired with a hypoplastic/absent ipsilateral P1 segment (~15–25% of adults) — normal variant, NOT a P1 occlusion, though ipsilateral ICA disease can now cause PCA territory stroke!',
      },
      {
        mimic: 'Asymmetric / Hypoplastic Left Transverse Sinus vs CVST',
        differentiator:
          'The right transverse sinus is anatomically dominant in ~60% of normal people; a congenitally hypoplastic left transverse sinus sits inside a correspondingly tiny bony jugular foramen and smoothly tapered groove without intraluminal thrombus or SWI blooming.',
      },
    ],
    surgeonChecklist: [
      'Always inspect NCCT in BOTH standard brain window (W80/L40) and narrow stroke window (W35–40/L35–40) plus bone window (W2500/L500) before issuing a normal acute head CT.',
      'Document Circle of Willis anatomic variants (fetal PCA, hypoplastic A1, fenestrated basilar, persistent trigeminal artery) whenever pre-operative carotid or aneurysm intervention is planned.',
      'Confirm patency of all four basal cistern zones (suprasellar, interpeduncular, ambient, quadrigeminal) and posterior fossa fourth ventricle.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST & CTA HEAD (BASELINE NEUROVASCULAR ANATOMY)\nPARENCHYMA & COMPARTMENTS: Normal gray-white matter differentiation without acute infarct, intracranial hemorrhage, extra-axial fluid collection, or mass effect. Midline structures are centered without shift; basal cisterns and ventricles are normal in caliber.\nCIRCLE OF WILLIS & DURAL SINUSES: Patent bilateral ICAs, A1/A2 ACAs with AComm, M1/M2/M3 MCAs, vertebral and basilar arteries, PCAs, and PComms without high-grade stenosis, occlusion, or aneurysm. Patent Superior Sagittal, Straight, and bilateral Transverse/Sigmoid sinuses.\nIMPRESSION: Normal non-contrast head CT and CT angiogram of the Circle of Willis with no acute ischemia, hemorrhage, aneurysm, or venous sinus thrombosis.',
  },

  'neuro-vascular:MCA-M1-ASPECTS': {
    sequences: [
      {
        sequence: 'Non-Contrast CT (Narrow Stroke Window W35/L35 & Thin 1 mm Slices)',
        appearance:
          'Hyperdense right M1 MCA sign (intraluminal clot attenuation > 43 HU or > 1.2x contralateral M1) paired with earliest cytotoxic edema signs: effacement of the right insular ribbon, blurred margins of the right lentiform nucleus, and sulcal effacement across M1–M6 cortical regions.',
      },
      {
        sequence: 'Multiphase CTA Head & Neck (Arterial -> Peak Venous -> Late Venous)',
        appearance:
          'Abrupt occlusive cutoff in the proximal right M1 trunk; evaluate pial collateral filling across the 3 phases (good collaterals fill the distal MCA territory by peak/late venous phase with < 1-phase delay; poor collaterals predict rapid core expansion).',
      },
      {
        sequence: 'CT Perfusion (CTP) & DWI / FLAIR MRI',
        appearance:
          'CTP maps irreversible core (rCBF < 30%) vs critically hypoperfused tissue (Tmax > 6 s). On MRI, acute core is bright on DWI / dark on ADC within minutes; a DWI-positive / FLAIR-negative mismatch identifies wake-up stroke < 4.5 hours old eligible for IV thrombolysis!',
      },
    ],
    measurements: [
      {
        metric: 'ASPECTS Score (10-Point Right MCA Scale)',
        method:
          'Start at 10 and subtract 1 point for each involved region across two axial NCCT planes: Ganglionic level (C = Caudate, L = Lentiform, IC = Internal Capsule, I = Insula, M1 anterior, M2 lateral, M3 posterior) and Supraganglionic level (M4, M5, M6).',
        cutoff: 'ASPECTS >= 6 = standard thrombectomy window · ASPECTS 3–5 = selected large-core thrombectomy trials (SELECT2 / ANGEL-ASPECT / TENSION)',
      },
      {
        metric: 'DEFUSE-3 / DAWN Late-Window CTP Mismatch (6–24 Hours)',
        method:
          'Quantify ischemic core (rCBF < 30%) vs hypoperfused penumbra (Tmax > 6 s) on automated CTP maps.',
        cutoff: 'DEFUSE-3 (6–16 h): Core < 70 mL, mismatch ratio >= 1.8, mismatch volume >= 15 mL · DAWN (6–24 h): age/NIHSS-adjusted core < 21–51 mL',
      },
      {
        metric: 'Hyperdense MCA Sign Attenuation Cutoff',
        method: 'Place small ROI inside the proximal M1 trunk on thin (<= 1.25 mm) NCCT slices and compare to contralateral M1.',
        cutoff: '> 43 HU absolute attenuation OR MCA-to-contralateral ratio > 1.2 confirms intraluminal red-cell-rich thrombus',
      },
    ],
    mimics: [
      {
        mimic: 'Calcified M1 Atherosclerosis or High Hematocrit (Polycythemia) vs Hyperdense M1 Sign',
        differentiator:
          'Polycythemia or dehydration elevates density symmetrically in ALL vessels including the basilar artery and dural sinuses; intimal wall calcification measures > 100 HU — confirm true focal occlusion on CTA!',
      },
      {
        mimic: 'Todd Paralysis / Status Epilepticus or Complex Hemiplegic Migraine',
        differentiator:
          'Seizure produces cortical ribbon DWI restriction + hyperperfusion (increased CBF/CBV!) on CTP that crosses vascular territories without an arterial CTA occlusion.',
      },
      {
        mimic: 'Acute Subdural / Subarachnoid Blood or Brain Tumor Mimicking Hypodensity',
        differentiator:
          'Tumor edema spares the cortical ribbon (subcortical finger-like white matter edema) and exhibits mass effect out of proportion to sudden onset, whereas acute MCA infarct involves BOTH gray and white matter strictly within the MCA vascular territory.',
      },
    ],
    surgeonChecklist: [
      'Immediately communicate critical Code Stroke findings verbally to Stroke Neurology and Neurointerventional Radiology: hemorrhage excluded, exact occlusion level (ICA terminus vs proximal M1 vs distal M1 vs M2), and 10-point ASPECTS score.',
      'Report cervical carotid tandem stenosis/occlusion, aortic arch type (Type I/II/III or bovine arch), and vessel tortuosity so the neurointerventionalist chooses the optimal guide catheter and access route.',
      'Grade pial collateral status (good / moderate / poor) and quantify CTP core vs Tmax > 6 s mismatch volume if symptom onset is > 4.5–6 hours or unknown (wake-up stroke).',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST & MULTIPHASE CTA HEAD/NECK (ACUTE RIGHT M1 LVO)\nHEMORRHAGE: No acute intracranial hemorrhage.\nEARLY ISCHEMIC CHANGES: Hyperdense right M1 MCA sign (54 HU vs 36 HU contralateral) with subtle loss of the right insular ribbon and blurred right lentiform nucleus margins; right MCA ASPECTS = 8/10.\nCTA HEAD & NECK: Complete occlusive filling defect in the proximal right M1 MCA segment measuring 11 mm in length with diminished distal right M2/M3 opacification and moderate delayed pial collaterals on multiphase venous images. Cervical carotid bifurcation is patent without tandem high-grade stenosis.\nIMPRESSION: Acute right proximal M1 MCA large-vessel occlusion (ASPECTS 8/10, moderate collaterals) without intracranial hemorrhage. Critical finding communicated immediately to Stroke Team and Neurointerventional Radiology for urgent mechanical thrombectomy.',
  },

  'neuro-vascular:Watershed-Infarct': {
    sequences: [
      {
        sequence: 'DWI (b = 1000) & ADC Map (MRI Brain)',
        appearance:
          'Pathognomonic linear parasagittal chain of >= 3 discrete or confluent rounded bright DWI / dark ADC infarcts ("String of Pearls" / rosary sign) aligned along the right centrum semiovale and corona radiata (internal borderzone), optionally accompanied by anterior (ACA-MCA) or posterior (MCA-PCA) cortical wedges.',
      },
      {
        sequence: 'FLAIR & Perfusion-Weighted MRI / CTP',
        appearance:
          'FLAIR highlights subacute white matter beads plus bright linear cortical vessels ("FLAIR vascular hyperintensity / ivy sign") reflecting sluggish collateral flow across the right hemisphere; CTP shows a large hemispheric Tmax > 6 s delay out of proportion to the small focal DWI beads.',
      },
      {
        sequence: 'CTA Neck & Carotid Doppler Ultrasound',
        appearance:
          'Tight focal proximal right cervical ICA atherosclerotic plaque producing > 80–85% luminal narrowing (NASCET) with post-stenotic collapse or delayed right intracranial arterial opacification.',
      },
    ],
    measurements: [
      {
        metric: 'NASCET Carotid Stenosis Percentage (CTA / MRA)',
        method:
          'Measure narrowest residual right ICA lumen diameter (A) and normal distal cervical ICA diameter well above the bulb (B): % Stenosis = (1 - A / B) x 100.',
        cutoff: 'Symptomatic ICA stenosis >= 70% (and selected 50–69%) = strong indication for Carotid Endarterectomy (CEA) or Stenting (CAS) within 2 weeks',
      },
      {
        metric: 'Carotid Doppler Peak Systolic Velocity (PSV)',
        method: 'Angle-corrected (<= 60 deg) Doppler sampling at the site of maximal luminal narrowing.',
        cutoff: '>= 70% stenosis: ICA PSV > 230 cm/s, ICA/CCA PSV ratio > 4.0, and EDV > 100 cm/s (near-occlusion shows trickle flow "string sign")',
      },
      {
        metric: 'Internal vs External Borderzone Significance',
        method: 'Map lesion distribution relative to lateral ventricle body (internal = centrum semiovale) vs cortical convexity (external = ACA-MCA / MCA-PCA).',
        cutoff: 'Internal "String of Pearls" = > 80% association with severe ipsilateral ICA stenosis or hemodynamic shock; external cortical wedges often involve combined hypoperfusion + microembolism',
      },
    ],
    mimics: [
      {
        mimic: 'Multiple Sclerosis (Dawson Fingers) or Chronic Small-Vessel Microangiopathy',
        differentiator:
          'MS Dawson fingers orient PERPENDICULAR to the lateral ventricles along medullary veins and rarely show uniform acute low-ADC restriction in an ipsilateral chain paired with > 80% ICA stenosis.',
      },
      {
        mimic: 'Cardioembolic Shower Infarcts',
        differentiator:
          'Cardioembolic infarcts scatter randomly across MULTIPLE vascular territories (bilateral anterior + posterior circulation) rather than clustering unilaterally along the right centrum semiovale borderzone downstream of a tight right ICA stenosis.',
      },
    ],
    surgeonChecklist: [
      'Immediately alert the stroke and vascular surgery teams to the hemodynamic mechanism — advise AGAINST aggressive blood pressure reduction (permissive hypertension prevents watershed extension!).',
      'Quantify ipsilateral cervical ICA stenosis strictly by NASCET criteria, describe plaque morphology (ulceration, lipid core, heavy circumferential calcification), and check contralateral ICA and Circle of Willis collateral competence (absent AComm/PComm dramatically raises hemodynamic risk!).',
      'Exclude carotid dissection (crescentic T1 fat-sat intramural hematoma) or fibromuscular dysplasia in younger patients presenting with watershed infarcts.',
    ],
    synopticDictation:
      'MRI BRAIN WITHOUT CONTRAST & CTA NECK/HEAD (WATERSHED BORDERZONE INFARCT)\nPARENCHYMA (DWI/ADC): Chain of five rounded foci of acute restricted diffusion ("string of pearls" pattern) distributed parasagittally along the right centrum semiovale internal borderzone, accompanied by small cortical wedges at the right anterior (ACA-MCA) and posterior (MCA-PCA) external watershed junctions. No intracranial hemorrhage.\nCTA NECK & HEAD: Eccentric calcified and soft atherosclerotic plaque at the proximal right internal carotid artery causing high-grade ~85% NASCET luminal stenosis with sluggish right hemispheric cortical opacification.\nIMPRESSION: Acute right internal ("string of pearls") and external borderzone watershed infarcts secondary to high-grade (~85% NASCET) proximal right ICA stenosis. Recommend permissive blood pressure management and urgent vascular surgery/neurointerventional consultation for carotid revascularization.',
  },

  'neuro-vascular:Epidural-Hematoma': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (Brain + Subdural + Bone Windows)',
        appearance:
          'Crisp BICONVEX (lentiform) hyperdense extra-axial collection (~65–80 HU) over the right temporoparietal convexity strictly bounded anteriorly by the Coronal Suture and posteriorly by the Lambdoid Suture; bone windows reveal a linear temporal bone fracture crossing the middle meningeal artery groove.',
      },
      {
        sequence: 'NCCT Active Extravasation ("Swirl Sign") & Mass Effect',
        appearance:
          'Internal low-attenuation curvilinear "swirl sign" within the hyperdense clot indicates active unclotted arterial bleeding from a lacerated Middle Meningeal Artery; assess inward cortical buckling, temporal horn compression, and uncal herniation into the suprasellar cistern.',
      },
      {
        sequence: 'CTA / Venous EDH Evaluation (Vertex / Posterior Fossa Exception)',
        appearance:
          'While ~85–90% of EDHs are arterial (MMA), vertex or posterior fossa EDHs frequently arise from lacerated Superior Sagittal or Transverse Sinuses crossing the midline — obtain CTV if fracture traverses a major dural venous sinus!',
      },
    ],
    measurements: [
      {
        metric: 'Brain Trauma Foundation Surgical Evacuation Criteria (EDH)',
        method:
          'Calculate hematoma volume by ABC/2 (mL), measure maximum orthogonal thickness (mm), and measure midline shift at septum pellucidum (mm).',
        cutoff: 'Emergent craniotomy: Volume > 30 mL (regardless of GCS!), OR thickness > 15 mm, OR midline shift > 5 mm, OR GCS <= 8 with anisocoria',
      },
      {
        metric: 'Anatomical Suture vs Dural Reflection Rule',
        method: 'Trace anterior/posterior margins against Coronal and Lambdoid sutures on 3D/axial bone windows.',
        cutoff: 'EDH RESPECTS cranial sutures (periosteal dura tethered) but CAN cross Falx Cerebri and Tentorium',
      },
    ],
    mimics: [
      {
        mimic: 'Acute Subdural Hematoma (SDH)',
        differentiator:
          'SDH is CRESCENTIC (concavo-convex), sweeps freely ACROSS Coronal and Lambdoid sutures along the entire hemispheric convexity, and STOPS cleanly at the midline Falx Cerebri and Tentorium.',
      },
      {
        mimic: 'Venous Epidural Hematoma (Posterior Fossa / Vertex)',
        differentiator:
          'Can cross the midline above the Superior Sagittal Sinus or across the Tentorium cerebelli — always check bone windows for occipital/vertex fractures traversing venous sinus grooves!',
      },
      {
        mimic: 'Calcified Dural Meningioma or Calvarial Metastasis (Dural Tail)',
        differentiator:
          'Lacks acute trauma history and fracture, exhibits hyperostosis or lytic bone destruction rather than a sharp linear fracture, and enhances homogeneously on contrast CT/MRI.',
      },
    ],
    surgeonChecklist: [
      'STAT phone call to Neurosurgery: state exact ABC/2 volume (> 30 mL triggers emergent evacuation even in an awake patient during the lucid interval!), maximum thickness (mm), and midline shift (mm).',
      'Flag presence or absence of an internal hypodense "Swirl Sign" (active arterial MMA extravasation predicting catastrophic rapid expansion!).',
      'Report overlying skull fracture location (specifically whether it crosses the middle meningeal artery groove, sphenoid/temporal air cells causing pneumocephalus, or a major dural venous sinus) and check for uncal herniation / basal cistern effacement.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST (ACUTE ARTERIAL EPIDURAL HEMATOMA)\nEXTRA-AXIAL COLLECTION: Acute biconvex (lentiform) hyperdense right temporoparietal epidural hematoma measuring 24 mm in maximal thickness and 54 x 48 mm in craniocaudal/anteroposterior extent (estimated ABC/2 volume ~31 mL). The collection terminates sharply at the right coronal and lambdoid sutures and contains a small internal hypodense swirl sign suggestive of active arterial extravasation.\nMASS EFFECT & BONES: Local inward buckling of the right temporoparietal cortex with 6 mm leftward midline shift and partial effacement of the right ambient cistern. Bone windows demonstrate a non-displaced linear right temporal squama fracture traversing the middle meningeal artery groove.\nIMPRESSION: Acute 31 mL right temporoparietal arterial epidural hematoma with internal swirl sign, 6 mm leftward midline shift, and overlying temporal bone fracture. Critical finding communicated immediately to Neurosurgery for emergent craniotomy.',
  },

  'neuro-vascular:Subdural-Hematoma': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (Brain + Wide Subdural Window W150–200 / L75)',
        appearance:
          'Sweeping CRESCENTIC (concavo-convex) hyperdense venous hematoma (~60–80 HU) draping the entire right cerebral convexity — crossing right over both Coronal and Lambdoid sutures while terminating cleanly along the midline Falx Cerebri and right Tentorial leaflet.',
      },
      {
        sequence: 'Subacute Isodense SDH & Acute-on-Chronic Layering Signs',
        appearance:
          'Between days 7–21 (or in severe anemia Hb < 8 g/dL), SDH becomes isodense to cortex: detect it by inward displacement of the cortical gray-white interface, effaced right convexity sulci, and unexplained midline shift! Acute-on-chronic SDH shows bright dependent blood layering beneath dark chronic fluid ("hematocrit effect").',
      },
      {
        sequence: 'MRI Brain (FLAIR, T1, T2, SWI)',
        appearance:
          'FLAIR stays bright across acute, subacute, and chronic phases (unlike CSF); T1 becomes intensely bright in subacute methemoglobin phase; SWI shows vivid dark susceptibility blooming along torn cortical bridging veins and dural membranes.',
      },
    ],
    measurements: [
      {
        metric: 'Brain Trauma Foundation Surgical Evacuation Criteria (Acute SDH)',
        method:
          'Measure maximum perpendicular radial thickness of the crescent on axial CT (mm) and midline shift of septum pellucidum (mm).',
        cutoff: 'Emergent evacuation: Thickness > 10 mm OR Midline shift > 5 mm (regardless of GCS!), OR GCS drop >= 2 points / ICP > 20 mmHg',
      },
      {
        metric: 'Mass Effect Disproportion Check (Cerebral Edema)',
        method: 'Compare midline shift (mm) directly against SDH thickness (mm).',
        cutoff: 'Midline shift > SDH thickness signals severe underlying hemispheric contusion or malignant cerebral swelling (worse prognosis)',
      },
    ],
    mimics: [
      {
        mimic: 'Benign Enlargement of Subarachnoid Spaces (Cerebral Atrophy / Subdural Hygroma)',
        differentiator:
          'In cortical atrophy, cortical veins traverse directly across the dark CSF space right up to the inner table ("cortical vein sign"), whereas a subdural hygroma or chronic SDH compresses the veins medially against the brain surface!',
      },
      {
        mimic: 'Acute Epidural Hematoma (EDH)',
        differentiator:
          'EDH is plump BICONVEX/lentiform and STOPS dead at the Coronal and Lambdoid sutures, whereas SDH is CRESCENTIC, crosses sutures freely, and stops at the midline Falx.',
      },
      {
        mimic: 'Subdural Empyema',
        differentiator:
          'Crescentic extra-axial collection showing intense BRIGHT DWI restriction (viscous pus!) and thick dural rim enhancement, classically adjacent to acute frontal/ethmoid sinusitis or mastoiditis.',
      },
    ],
    surgeonChecklist: [
      'STAT Neurosurgical notification: report maximum radial thickness (> 10 mm threshold), midline shift at septum pellucidum (> 5 mm threshold), and whether midline shift exceeds clot thickness.',
      'Document extension along the midline Falx Cerebri (interhemispheric SDH) and Tentorium cerebelli, plus check for contralateral ("contrecoup") hemorrhagic contusions or bilateral isodense SDHs (which can mask midline shift!).',
      'Assess uncal herniation (obliteration of right suprasellar/ambient cistern, trapped contralateral left temporal horn) and document any anticoagulation/antiplatelet reversal urgency.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST (ACUTE VENOUS SUBDURAL HEMATOMA)\nEXTRA-AXIAL COLLECTION: Acute crescentic hyperdense right hemispheric subdural hematoma extending continuously from the right frontal pole across the coronal and lambdoid sutures to the right occipital pole, with thin extension along the right side of the falx cerebri without crossing midline. Maximal radial thickness measures 13 mm.\nMASS EFFECT: Diffuse effacement of right convexity sulci and compression of the right lateral ventricle with 8 mm leftward subfalcine midline shift and mild enlargement of the entrapped left temporal horn; basal cisterns remain partially patent.\nIMPRESSION: Acute 13 mm right holohemispheric subdural hematoma crossing cranial sutures and arresting at the midline falx, producing 8 mm leftward midline shift. Critical finding communicated immediately to Neurosurgery for emergent evacuation.',
  },

  'neuro-vascular:Aneurysmal-SAH': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (< 6 Hours Sensitivity ~98–100%)',
        appearance:
          'Hyperdense acute blood filling the pathognomonic 5-pointed star ("pentagram") of the suprasellar cistern, tracking anteriorly into the interhemispheric fissure (classic AComm distribution!), laterally into bilateral Sylvian fissures, and posteriorly into the ambient/interpeduncular cisterns, with early rounding/enlargement of the temporal horns.',
      },
      {
        sequence: 'CT Angiography (CTA) with 3D Volume Rendering & Digital Subtraction Angiography',
        appearance:
          'Saccular berry aneurysm arising at the AComm-A1/A2 junction projecting anterosuperiorly with a focal daughter rupture bleb ("Murphy tit"); measure dome height, dome width, neck width, dome-to-neck ratio, and determine dominant A1 supply.',
      },
      {
        sequence: 'MRI FLAIR & SWI (Delayed Presentation > 24–72 Hours)',
        appearance:
          'When CT sensitivity drops over days, FLAIR sulcal hyperintensity ("dirty CSF") and SWI blooming in the basal cisterns and dependent occipital horns retain > 95% sensitivity for subarachnoid blood.',
      },
    ],
    measurements: [
      {
        metric: 'Modified Fisher Scale (Vasospasm Risk Stratification)',
        method:
          'Score maximum cisternal clot thickness (< 1 mm thin vs >= 1 mm thick) and presence of bilateral intraventricular hemorrhage (IVH) on initial NCCT.',
        cutoff: 'Grade 0: none · Grade 1: thin SAH, no IVH · Grade 2: thin SAH + IVH · Grade 3: thick (>= 1 mm) SAH, no IVH · Grade 4: thick SAH + IVH (highest delayed cerebral ischemia/vasospasm risk!)',
      },
      {
        metric: 'Aneurysm Morphology for Endovascular Coiling vs Microsurgical Clipping',
        method: 'Measure maximum dome diameter (D), neck diameter (N), and aspect ratio (dome height / neck width) on thin-slice CTA/DSA.',
        cutoff: 'Narrow neck (< 4 mm) or Dome-to-Neck >= 2.0 favors primary coiling; wide neck (>= 4 mm or ratio < 1.5) requires stent/balloon-assisted coiling, WEB device, or surgical clipping',
      },
      {
        metric: 'Early Acute Hydrocephalus Metric (Temporal Horns)',
        method: 'Measure maximum transverse width of the temporal horns of the lateral ventricles on axial CT.',
        cutoff: 'Temporal horn width > 2 mm with rounded tips in acute SAH = early communicating hydrocephalus (urgent EVD consideration!)',
      },
    ],
    mimics: [
      {
        mimic: 'Non-Aneurysmal Perimesencephalic SAH (Benign Venous Pattern)',
        differentiator:
          'Blood is strictly confined to the prepontine/interpeduncular cistern immediately anterior to the midbrain without extending into the anterior interhemispheric fissure or lateral Sylvian fissures, and CTA/DSA is completely negative for aneurysm.',
      },
      {
        mimic: 'Pseudo-Subarachnoid Hemorrhage (Severe Diffuse Cerebral Edema / Post-Arrest)',
        differentiator:
          'Profound anoxic gray-white loss makes normal venous blood in the falx and basal cisterns appear falsely bright relative to edematous dark brain (~30–40 HU instead of true 60–75 HU acute clot) with complete sulcal obliteration.',
      },
      {
        mimic: 'Meningitis, Leptomeningeal Carcinomatosis, or Supplemental Oxygen on FLAIR',
        differentiator:
          'High-FiO2 general anesthesia or meningitis causes diffuse sulcal FLAIR brightness without dark SWI blooming or hyperdense cisternal blood on NCCT.',
      },
    ],
    surgeonChecklist: [
      'STAT call to Neurosurgery & Neurointerventional Radiology: report Modified Fisher grade (0–4), aneurysm location (AComm), exact dome height/width/neck dimensions, projection vector (anterosuperior), daughter bleb, and dominant A1 supply.',
      'Check for multiple aneurysms (~20% of SAH patients harbor >= 2 aneurysms!): when multiple exist, localize the ruptured culprit by the thickest focal blood clot, largest size, irregular daughter bleb, or focal adjacent parenchymal hematoma.',
      'Explicitly state presence of acute communicating hydrocephalus (dilated temporal horns > 2 mm, third ventricular ballooning) requiring emergent External Ventricular Drain (EVD) placement.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST & CTA HEAD (RUPTURED ACOMM ANEURYSMAL SAH)\nSUBARACHNOID SPACE: Diffuse thick (>= 1 mm) acute hyperdense subarachnoid hemorrhage filling the suprasellar cistern, anterior interhemispheric fissure, bilateral Sylvian fissures, and perimesencephalic cisterns without intraventricular hemorrhage (Modified Fisher Grade 3). Mild early rounding and enlargement of both temporal horns (4 mm) consistent with early acute communicating hydrocephalus.\nCTA CIRCLE OF WILLIS: 7.2 x 5.8 mm saccular aneurysm arising from the anterior communicating artery (neck 3.1 mm, dome-to-neck ratio 2.3) projecting anterosuperiorly with a 2 mm superior daughter rupture bleb; dominant left A1 supply. No additional intracranial aneurysms or early vasospasm.\nIMPRESSION: Acute diffuse aneurysmal subarachnoid hemorrhage (Modified Fisher Grade 3) with early communicating hydrocephalus secondary to a ruptured 7.2 mm AComm saccular aneurysm. Critical finding communicated immediately to Neurosurgery and Neurointerventional Radiology.',
  },

  'neuro-vascular:Basal-Ganglia-ICH': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (Baseline + 6–24 Hour Stability Scan)',
        appearance:
          'Ovoid hyperdense parenchymal hematoma (55–80 HU) centered in the right putamen / external capsule, ringed by a dark hypodense halo of perihematomal vasogenic edema, rupturing medially across the internal capsule into the right lateral ventricle with dependent blood-CSF layering in the occipital horn.',
      },
      {
        sequence: 'CT Angiography (CTA) — "Spot Sign" & Secondary Cause Exclusion',
        appearance:
          'Screen the acute hematoma interior for a punctate arterial-phase contrast focus >= 120 HU ("Spot Sign", non-contiguous with outside vessels) predicting rapid expansion! Also inspect for occult AVM nidus, dural AVF, or distal mycotic aneurysm.',
      },
      {
        sequence: 'MRI Brain (T1, T2, SWI / T2* GRE) — Hematoma Aging & Microbleeds',
        appearance:
          'SWI differentiates hypertensive microangiopathy (deep basal ganglia, thalamic, pontine, and cerebellar microbleeds) from Cerebral Amyloid Angiopathy (strictly lobar cortical-subcortical microbleeds + cortical superficial siderosis in age > 55).',
      },
    ],
    measurements: [
      {
        metric: 'ABC/2 Hematoma Volume Formula (mL)',
        method:
          'A = largest axial diameter (cm); B = largest perpendicular axial diameter (cm); C = craniocaudal height (cm, counting slices with > 75% area as 1, 25–75% as 0.5, < 25% as 0, multiplied by slice thickness). Volume = (A x B x C) / 2.',
        cutoff: 'Volume >= 30 mL = high 30-day mortality (ICH Score +1 point) · Cerebellar ICH > 3 cm diameter = emergent suboccipital decompression!',
      },
      {
        metric: 'ICH Score Prognostic Imaging Components (0–6)',
        method: 'Combine imaging points with GCS and age (>= 80).',
        cutoff: 'Volume >= 30 mL (+1), Intraventricular hemorrhage IVH (+1), Infratentorial origin (+1)',
      },
      {
        metric: 'CTA "Spot Sign" Expansion Predictor',
        method: 'Inspect source arterial CTA images inside the hematoma boundary for serpiginous/punctate contrast pooling.',
        cutoff: 'Attenuation >= 120 HU strictly inside hematoma -> > 60–70% risk of significant hematoma expansion within 24 hours',
      },
    ],
    mimics: [
      {
        mimic: 'Cerebral Amyloid Angiopathy (CAA) Lobar Hemorrhage',
        differentiator:
          'Strictly LOBAR cortical-subcortical location (sparing deep basal ganglia/pons) in normotensive patients > 55 years old, often with finger-like projections, convexal SAH, and lobar SWI microbleeds (Boston Criteria v2.0).',
      },
      {
        mimic: 'Hemorrhagic Brain Metastasis or Glioblastoma',
        differentiator:
          'Disproportionately extensive finger-like vasogenic edema on initial Day 0 CT, incomplete/irregular hemosiderin rim on MRI, delayed evolution of blood breakdown products, and focal nodular contrast enhancement on follow-up MRI.',
      },
      {
        mimic: 'Hemorrhagic Transformation of Arterial Infarct or Venous Infarct (CVST)',
        differentiator:
          'Infarct transformation conforms to a known arterial territory (MCA) or non-arterial parasagittal venous territory with an occluded M1 or dural sinus — always inspect vessels on CTA/CTV!',
      },
    ],
    surgeonChecklist: [
      'Report exact ABC/2 parenchymal volume (mL), epicenter (right putamen/lentiform nucleus), presence and extent of intraventricular extension (IVH), midline shift (mm), and acute hydrocephalus (EVD indication!).',
      'Explicitly state presence or absence of a CTA "Spot Sign" (active extravasation) so the neuro-ICU intensifies systolic BP control (< 140 mmHg) and hemostatic reversal.',
      'State whether the deep hypertensive location fits classic lipohyalinosis/lenticulostriate rupture vs an atypical young/lobar bleed requiring CTA/DSA or 6-week follow-up contrast MRI to exclude underlying AVM, cavernoma, or neoplasm.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST & CTA HEAD (HYPERTENSIVE PUTAMINAL ICH + IVH)\nPARENCHYMAL HEMORRHAGE: Acute ovoid intraparenchymal hematoma centered in the right putamen and external capsule measuring 3.4 x 2.6 x 3.2 cm (ABC/2 volume = 14.1 mL), surrounded by a 6 mm rim of hypodense perihematomal edema. The hematoma extends medially across the posterior limb of the internal capsule into the right lateral ventricle body and occipital horn (IVH present).\nMASS EFFECT & CTA: Mild effacement of the right lateral ventricle with 3 mm leftward midline shift and patent basal cisterns. CTA demonstrates no underlying vascular malformation, aneurysm, or active intralesional contrast "spot sign."\nIMPRESSION: Acute 14 mL hypertensive right putaminal intraparenchymal hemorrhage with medial intraventricular extension (IVH) and mild perihematomal edema; no CTA spot sign or underlying vascular malformation. Critical finding communicated to Stroke/Neuro-ICU and Neurosurgery.',
  },

  'neuro-vascular:Venous-Sinus-CVST': {
    sequences: [
      {
        sequence: 'Non-Contrast CT Head (Dense Triangle & Cord Signs)',
        appearance:
          'Spontaneous hyperdensity within the posterior Superior Sagittal Sinus (> 62–70 HU, "Dense Triangle Sign") and a linear hyperdense thrombosed high-convexity cortical vein ("Cord Sign"), paired with a right high parasagittal hemorrhagic venous infarct crossing the ACA-MCA arterial boundary.',
      },
      {
        sequence: 'CT Venography (CTV) & Post-Contrast 3D T1 MRI ("Empty Delta Sign")',
        appearance:
          'Pathognomonic "Empty Delta Sign" on axial/coronal CTV: bright triangular enhancement of the collateralized dural walls framing a dark central non-enhancing intraluminal thrombus cast inside the posterior Superior Sagittal Sinus near the torcula!',
      },
      {
        sequence: 'MR Venography (Contrast MRV) & SWI / T2* GRE',
        appearance:
          'Complete loss of normal flow signal across the mid-to-posterior Superior Sagittal Sinus on MRV paired with intense dark intraluminal susceptibility blooming on SWI (the most sensitive MRI sequence for acute dural and isolated cortical vein thrombosis!).',
      },
    ],
    measurements: [
      {
        metric: 'Unenhanced Sinus Attenuation & H:H Ratio (NCCT Screening)',
        method:
          'Measure ROI attenuation (HU) inside the posterior Superior Sagittal Sinus and divide by patient serum hematocrit (%) to exclude hemoconcentration.',
        cutoff: 'Sinus attenuation > 62–70 HU OR HU-to-Hematocrit (H:H) ratio > 1.52 strongly indicates acute venous sinus thrombosis',
      },
      {
        metric: 'Parenchymal Venous Infarct Territory Rule',
        method: 'Map parenchymal edema/hemorrhage against standard ACA, MCA, and PCA arterial territories.',
        cutoff: 'High parasagittal cortex/subcortex straddling ACA-MCA boundary (SSS clot), posterior temporal lobe (Transverse/Vein of Labbe clot), or bilateral thalami (Internal Cerebral Veins / Straight Sinus clot) = classic venous distribution!',
      },
    ],
    mimics: [
      {
        mimic: 'Arachnoid (Pacchionian) Granulation inside Dural Sinus',
        differentiator:
          'Small, well-circumscribed, focal round filling defect (< 10 mm) with CSF density/signal (bright T2, suppresses on FLAIR!) sitting along the lateral transverse or superior sagittal sinus with a small cortical vein entering it — NOT an elongated segmental thrombus!',
      },
      {
        mimic: 'High-Splitting Torcula or Unilateral Hypoplastic Transverse Sinus',
        differentiator:
          'An anatomic high bifurcation of the Superior Sagittal Sinus can briefly mimic an Empty Delta on a single slice — scroll continuously along multiplanar sagittal/coronal CTV views to confirm smooth tapering without intraluminal clot or SWI blooming.',
      },
      {
        mimic: 'Hemorrhagic Arterial Infarct or Lobular Tumor',
        differentiator:
          'Venous infarcts typically show prominent vasogenic edema (elevated ADC components mixed with restricted foci!) out of proportion to mass effect, flame-shaped subcortical petechial/lobar hemorrhage, and a classic non-arterial parasagittal or bilateral thalamic distribution.',
      },
    ],
    surgeonChecklist: [
      'STAT communication to Neurology/Hematology: confirm Superior Sagittal Sinus thrombosis with parasagittal hemorrhagic venous infarct and explicitly reinforce that therapeutic anticoagulation (heparin/LMWH) is FIRST-LINE therapy EVEN WITH parenchymal hemorrhage present!',
      'Map exact clot extent across ALL venous compartments: anterior/mid/posterior Superior Sagittal Sinus, Torcula, right/left Transverse & Sigmoid Sinuses, Internal Jugular bulbs, Straight Sinus / Internal Cerebral Veins (deep venous thrombosis carries high risk of bilateral thalamic edema!), and cortical veins.',
      'Flag severe mass effect, progressive herniation, or deep venous occlusion unresponsive to anticoagulation where endovascular mechanical venous thrombectomy or decompressive hemicraniectomy may be lifesaving.',
    ],
    synopticDictation:
      'CT HEAD WITHOUT CONTRAST & CT VENOGRAM (SUPERIOR SAGITTAL SINUS THROMBOSIS)\nDURAL VENOUS SINUSES: Extensive non-enhancing intraluminal filling defect involving the mid-to-posterior Superior Sagittal Sinus extending to the torcula Herophili, producing a classic "empty delta sign" of enhancing peripheral dural walls surrounding central thrombus (pre-contrast sinus attenuation 74 HU). A linear hyperdense thrombosed right high-convexity cortical vein ("cord sign") drains into the occluded segment. Straight, internal cerebral, and bilateral transverse/sigmoid sinuses remain patent.\nPARENCHYMA: 3.1 cm right high parasagittal frontoparietal hemorrhagic venous infarct with surrounding vasogenic edema straddling the ACA-MCA arterial boundary, without significant midline shift or hydrocephalus.\nIMPRESSION: Acute mid-to-posterior Superior Sagittal Sinus and right cortical vein thrombosis ("empty delta" and "cord" signs) complicated by a non-arterial right parasagittal hemorrhagic venous infarct. Critical finding communicated immediately to Neurology for emergent therapeutic anticoagulation.',
  },
};
