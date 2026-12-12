import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const NECK_STUDIO_DEF: Studio3DDefinition = {
  id: 'headneck-spaces' as Studio3DDefinition['id'],
  organSystem: 'head-neck',
  modalities: ['CT', 'MRI', 'CTA'],
  regionBadge: '3D HEAD & NECK STUDIO · SUPRAHYOID DEEP SPACES',
  titlePrefix: 'Suprahyoid ',
  titleItalic: 'Deep Neck Spaces 3D',
  tagline:
    'Axial-CT-to-3D Suprahyoid Fascial Atlas with Translucent Neck Contour, Slender Prestyloid PPS Fat Compass, 3D Displacement Vector Arrows, Lyre Sign & 6 Fellowship Pathologies',
  displacedLabel: 'Open Cut-Out',
  reducedLabel: 'Closed Shell',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/cases/head-neck/deep-neck-spaces-cect.jpg',
  realCaseTitle: 'Clinical Head & Neck Correlation · Suprahyoid Contrast-Enhanced Neck CT',
  audioUrl: '/audio/curriculum/headneck-deep-spaces/slide-01.mp3',
  cameras: [
    { id: 'axial34', label: 'Suprahyoid 3/4 Axial Slab', pos: [0.35, 3.35, 2.35], target: [0.0, 0.0, 0.0] },
    { id: 'topAxial', label: 'Pure Axial CECT Plane', pos: [0.0, 4.15, 0.28], target: [0.0, 0.0, 0.0] },
    { id: 'lateral', label: 'Carotid & Stylomandibular Oblique', pos: [-3.2, 1.35, 1.45], target: [-0.45, 0.0, -0.1] },
    { id: 'anterior', label: 'Airway & Mandible Anterior', pos: [0.0, 1.2, 3.65], target: [0.0, 0.0, 0.0] },
  ],
  classification: {
    whyUsed:
      'Localizing a suprahyoid neck mass to its exact deep cervical fascial compartment immediately narrows the differential diagnosis from dozens of lesions to 2 to 4 space-specific entities, predicts surgical approach (transoral vs transcervical vs parotidectomy vs infratemporal), and alerts surgeons to critical cranial nerve, carotid, airway, and mediastinal danger-space risks.',
    gradedOn:
      'Direction of golden prestyloid parapharyngeal space (PPS) fat displacement (anteromedial = parotid, anterior = carotid, posterolateral = pharyngeal mucosal, posteromedial = masticator), carotid vessel splaying vs co-displacement (Lyre sign vs ICA-IJV separation), stylomandibular tunnel width, prevertebral muscle position, and bony cortical erosion or V3 perineural skull-base spread.',
    readingIt:
      'Begin every suprahyoid neck CT or MRI by locating the golden triangular prestyloid PPS fat on BOTH sides! Trace which vector pushes the fat, identify the styloid process separating prestyloid from poststyloid compartments, track ICA, ECA, and IJV continuously through the carotid sheath, verify whether prevertebral muscles sit behind (retropharyngeal) or in front of (perivertebral) a midline collection, and follow V3 upward to foramen ovale on every masticator mass.',
    pitfalls:
      'Never mistake a deep-lobe parotid tumor widening the stylomandibular tunnel for a primary prestyloid PPS mass (check for a preserved fat plane between the mass and parotid!); never confuse a vagal schwannoma (pushes ICA and ECA anteriorly together and separates ICA from IJV) with a carotid body tumor (splays ICA posteriorly and ECA anteriorly); never miss Danger Space extension into the posterior mediastinum on a retropharyngeal abscess.',
  },
  dictationTemplate:
    'CONTRAST-ENHANCED CT / MRI SUPRAHYOID NECK\nCOMPARTMENT & PPS FAT VECTOR: Right poststyloid carotid space mass centered strictly within the carotid bifurcation, displacing the right prestyloid parapharyngeal fat pad anteriorly.\nVASCULAR RELATIONSHIP: Classic Lyre sign with posterior displacement of the right ICA and anterior displacement of the right ECA (Shamblin II partial arterial encasement ~210 degrees); right IJV patent posterolaterally.\nINTERNAL MORPHOLOGY: Avidly enhancing hypervascular 3.4 cm mass with classic serpentine salt-and-pepper flow voids on T2 MRI and no skull base jugular foramen invasion.\nAIRWAY & NODES: Patent oropharyngeal airway; no pathologic cervical lymphadenopathy or synchronous contralateral paraganglioma.\nIMPRESSION: 3.4 cm hypervascular right Carotid Body Tumor (Shamblin II) with classic ICA/ECA Lyre sign and anterior PPS fat displacement. Vascular and head-and-neck surgical oncology consultation; consider SDHx genetic counseling and bilateral skull-base-to-bifurcation survey.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · SUPRAHYOID FASCIAL COMPASS',
      title: 'Normal Suprahyoid Deep Neck Spaces',
      shortSubtitle:
        'Axial-CT-to-3D neck slab: slender prestyloid PPS fat clefts, sleek mandible, C2–C3 with spinal cord, styloids, pharyngeal constrictor & carotid sheath.',
      definition:
        'Normal axial-CT-to-3D suprahyoid neck slab grounded inside a translucent outer soft-tissue neck contour, anchored centrally by slender curved prestyloid parapharyngeal space (PPS) fat clefts, flanked anterolaterally by masseter and medial pterygoid sheets hugging the mandibular rami, posterolaterally by comma-shaped parotid glands with intraparotid retromandibular veins traversing the stylomandibular tunnel, medially by the superior pharyngeal constrictor, hollow airway lumen, and palatine tonsils, and posteriorly by translucent carotid sheaths (ICA, ECA, IJV, CN X), paired longus colli prevertebral muscles, and C2–C3 enclosing the cervical spinal cord.',
      onImaging: [
        'Axial CECT / T1 MRI: crisp symmetric slender triangular prestyloid PPS fat clefts serve as the master radiologic compass of the suprahyoid neck.',
        'Styloid process and stylomandibular band divide prestyloid PPS fat anteriorly from the poststyloid carotid sheath (ICA medial, IJV posterolateral, CN X in the posterior groove).',
        'Retropharyngeal space forms a virtual midline slit between the superior pharyngeal constrictor wall and the paired prevertebral longus colli muscles hugging C2–C3.',
      ],
      whatItMeans:
        'Master the normal symmetry of the two slender PPS fat clefts first — switch to Pure Axial CECT Plane or toggle Primary (Bones, Contour & PPS Fat) vs Secondary (Fascial Spaces & Masses) to memorize every compartment wall before exploring the 6 pathologies.',
      fragments: [
        'Suprahyoid Neck Soft-Tissue Contour',
        'Mandible (Arch & Ascending Rami)',
        'C2–C3 Vertebra & Cervical Spinal Cord',
        'Styloid Processes & Stylomandibular Band',
        'Superior Pharyngeal Constrictor & Airway',
        'Prestyloid PPS Fat, Parotid, Masticator & Carotid Sheath',
      ],
    },
    {
      id: 'Parotid-Pleomorphic',
      pillLabel: 'Parotid',
      kicker: 'PAROTID SPACE · STYLOMANDIBULAR TUNNEL',
      title: 'Deep-Lobe Parotid Pleomorphic Adenoma',
      shortSubtitle:
        'Lobulated T2-bright myxoid mass widening the stylomandibular tunnel and displacing golden PPS fat ANTEROMEDIAL.',
      definition:
        'Most common benign salivary gland neoplasm (~70–80% of parotid tumors): a well-circumscribed, lobulated chondromyxoid tumor arising from the deep parotid lobe medial to the facial nerve plane, characteristically expanding medially through and widening the stylomandibular tunnel between the posterior mandibular ramus and styloid process while pushing the prestyloid PPS fat anteromedially.',
      onImaging: [
        'PPS Fat Vector: compresses and displaces the ipsilateral golden prestyloid PPS fat ANTEROMEDIAL with NO intervening fat plane separating the mass from the deep parotid gland.',
        'Stylomandibular Tunnel: widens the bony corridor between the posterior border of the mandibular ramus and the styloid process (creating a classic dumbbell waist).',
        'MRI Signature: strikingly T2-hyperintense lobulated myxoid stroma ("light-bulb bright"), thin low-T2 fibrous capsule, high ADC (> 1.5 x 10^-3 mm^2/s), and progressive delayed T1 enhancement.',
      ],
      whatItMeans:
        'Benign but carries ~5–10% lifetime risk of malignant transformation (carcinoma ex pleomorphic adenoma) and high local recurrence if enucleated — requires meticulous extracapsular dissection or deep-lobe parotidectomy with facial nerve (CN VII) preservation.',
      fragments: [
        'Deep-Lobe Parotid Pleomorphic Adenoma',
        'Right PPS Fat (Displaced Anteromedially)',
        'Widened Stylomandibular Tunnel',
        'Right Parotid Gland',
      ],
    },
    {
      id: 'Carotid-Body-Tumor',
      pillLabel: 'CBT (Lyre)',
      kicker: 'CAROTID SPACE · LYRE SIGN PARAGANGLIOMA',
      title: 'Carotid Body Tumor (Glomus Caroticum)',
      shortSubtitle:
        'Hypervascular crimson-amber bifurcation mass splaying ICA posteriorly & ECA anteriorly (Lyre Sign) while pushing PPS fat ANTERIOR.',
      definition:
        'Hypervascular neural-crest paraganglioma arising from chemoreceptor glomus cells strictly within the carotid bifurcation adventitia, classically wedging the internal carotid artery (ICA) posteriorly and external carotid artery (ECA) anteriorly into the pathognomonic Lyre Sign while pushing the golden prestyloid PPS fat straight anteriorly.',
      onImaging: [
        'Pathognomonic Lyre Sign: avidly enhancing mass seated directly in the carotid bifurcation crotch, splaying the ICA posterolaterally and ECA anteriorly.',
        'PPS Fat Vector: displaces the golden prestyloid PPS fat strictly ANTERIOR (confirming poststyloid carotid space origin).',
        'MRI Salt-and-Pepper Sign: dark serpentine flow voids ("pepper" from high-flow feeding ECA branches) interspersed with bright T1 subacute microhemorrhages ("salt") plus early avid arterial CTA blush.',
      ],
      whatItMeans:
        'Shamblin I–III circumferential ICA encasement directly predicts vascular surgical morbidity and need for carotid shunting or grafting — preoperative feeding-artery embolization (ascending pharyngeal branch) and SDHx genetic screening for multicentric/bilateral tumors are essential.',
      fragments: [
        'Carotid Body Tumor (Salt-and-Pepper)',
        'Right ICA & ECA (Splayed — Lyre Sign)',
        'Right PPS Fat (Displaced Anteriorly)',
        'Right Internal Jugular Vein',
      ],
    },
    {
      id: 'Vagal-Schwannoma',
      pillLabel: 'Schwannoma',
      dividerAfter: true,
      kicker: 'POSTSTYLOID CAROTID SPACE · CN X NEURILEMMOMA',
      title: 'Vagal Schwannoma (CN X)',
      shortSubtitle:
        'Smooth fusiform amber-ivory mass pushing BOTH ICA & ECA anteriorly together, separating ICA from IJV & pushing PPS fat ANTERIOR.',
      definition:
        'Benign encapsulated nerve-sheath neoplasm arising eccentrically from the vagus nerve (CN X) in the posterior groove of the poststyloid carotid space; unlike a carotid body tumor, it NEVER splays the ICA/ECA bifurcation — instead it drives BOTH ICA and ECA anteriorly together while sweeping the IJV posterolaterally and pushing golden PPS fat anteriorly.',
      onImaging: [
        'Crucial Vessel Pattern: displaces BOTH ICA and ECA anteriorly together as a pair while separating the ICA anteriorly from the posterolaterally compressed IJV (zero Lyre sign!).',
        'PPS Fat Vector: displaces the golden prestyloid PPS fat strictly ANTERIOR, localizing the mass cleanly to the poststyloid carotid space.',
        'MRI Morphology: smooth fusiform spindle aligned vertically along CN X with heterogeneous T2 Antoni A/B targetoid or cystic zones, progressive delayed enhancement, and ZERO high-flow arterial voids.',
      ],
      whatItMeans:
        'Benign slow-growing tumor — preoperative distinction from carotid body tumor prevents unnecessary embolization, while distinguishing vagal schwannoma (separates ICA and IJV) from sympathetic chain schwannoma (pushes ICA, ECA, and IJV forward together) informs exact vocal-cord palsy vs Horner syndrome surgical counseling.',
      fragments: [
        'Vagal Schwannoma (CN X Fusiform Mass)',
        'Right ICA & ECA (Pushed Anteriorly Together)',
        'Right IJV (Displaced Posterolaterally)',
        'Right PPS Fat (Displaced Anteriorly)',
      ],
    },
    {
      id: 'Retropharyngeal-Abscess',
      pillLabel: 'RPA',
      kicker: 'RETROPHARYNGEAL SPACE · AIRWAY & DANGER SPACE EMERGENCY',
      title: 'Retropharyngeal Space Abscess',
      shortSubtitle:
        'Expanded midline/paramedian rim-enhancing pus collection anterior to C2–C3 prevertebral muscles, bowing posterior pharyngeal wall anteriorly.',
      definition:
        'Life-threatening deep neck space infection formed by suppuration of retropharyngeal lymph nodes (children) or direct penetrating trauma/pharyngeal extension (adults), distending the midline retropharyngeal space between the posterior pharyngeal wall (bowed anteriorly into the airway) and the prevertebral muscles (which remain flat posteriorly against C2–C3).',
      onImaging: [
        'Axial CECT Hallmark: expanded midline/paramedian oval or bowtie low-attenuation fluid collection (10–25 HU) bordered by a thick irregular enhancing inflammatory rim, bowing the posterior pharyngeal wall anteriorly.',
        'Prevertebral Fascia Key: paired longus colli/capitis muscles stay tucked FLAT posteriorly against the C2–C3 vertebral body (if pushed anteriorly, the lesion is in the Perivertebral Space!).',
        'Danger Space Check: ALWAYS scroll inferiorly to T4–T6 on sagittal/coronal CT to exclude descending necrotizing mediastinitis, airway compromise, or internal jugular thrombophlebitis (Lemierre syndrome).',
      ],
      whatItMeans:
        'Acute airway and mediastinal surgical emergency — requires urgent airway protection, broad-spectrum IV antibiotics, and transoral vs transcervical surgical incision and drainage whenever a discrete rim-enhancing fluid collection (>= 2–2.5 cm or airway compromise) is present.',
      fragments: [
        'Retropharyngeal Abscess (Enhancing Rim)',
        'Central Liquefied Purulent Core',
        'Oropharyngeal Airway (Bowed Anteriorly)',
        'Prevertebral Muscles (Flat Posteriorly)',
      ],
    },
    {
      id: 'Peritonsillar-Abscess',
      pillLabel: 'Peritonsillar',
      kicker: 'PHARYNGEAL MUCOSAL SPACE · QUINSY EMERGENCY',
      title: 'Peritonsillar Abscess (Quinsy)',
      shortSubtitle:
        'Unilateral tonsillar rim-enhancing abscess bulging medially into the airway and pushing golden PPS fat POSTEROLATERAL.',
      definition:
        'Most common deep neck space infection in adolescents and young adults: a discrete suppurative pus collection trapped between the fibrous palatine tonsillar capsule and the superior pharyngeal constrictor muscle within the Pharyngeal Mucosal Space (PMS), bulging medially to narrow/deviate the airway and compressing the adjacent golden PPS fat posterolaterally.',
      onImaging: [
        'PPS Fat Vector: unilateral tonsillar bed mass expanding laterally from the Pharyngeal Mucosal Space, pushing the golden prestyloid PPS fat POSTEROLATERAL.',
        'Abscess vs Phlegmon: look for a discrete focal low-attenuation liquefied pus core (< 25 HU, bright DWI/dark ADC) encircled by a complete enhancing rim (> 10–15 mm = drainable abscess vs striated edematous tonsillitis/phlegmon).',
        'Critical Surgical Safety Check: ALWAYS measure exact millimeter distance between the posterior-lateral abscess wall and the adjacent tortuous Internal Carotid Artery (ICA) before needle aspiration!',
      ],
      whatItMeans:
        'Urgent ENT needle aspiration or incision-and-drainage plus IV antibiotics and steroids — reporting abscess diameter, parapharyngeal extension, airway narrowing, and exact ICA proximity directly prevents catastrophic carotid pseudoaneurysm injury during bedside drainage.',
      fragments: [
        'Peritonsillar Abscess (Enhancing Rim)',
        'Peritonsillar Liquefied Pus Cavity',
        'Oropharyngeal Airway (Deviated Medially)',
        'Right PPS Fat (Displaced Posterolaterally)',
      ],
    },
    {
      id: 'Masticator-Sarcoma',
      pillLabel: 'Masticator',
      kicker: 'MASTICATOR SPACE · CORTICAL INVASION & V3 SPREAD',
      title: 'Masticator Space Aggressive Sarcoma',
      shortSubtitle:
        'Expansile destructive lesion centered on right mandibular ramus & pterygoid sling with cortical bone invasion, pushing PPS fat POSTEROMEDIAL.',
      definition:
        'Aggressive malignant mesenchymal neoplasm (e.g., osteosarcoma, chondrosarcoma, rhabdomyosarcoma, or direct invasive oral SCC) centered within the Masticator Space (masseter, medial/lateral pterygoids, temporalis, mandibular ramus, and CN V3), producing permeative cortical ramus destruction, central tumor necrosis, and classic posteromedial displacement of the golden PPS fat.',
      onImaging: [
        'PPS Fat Vector: expansile anterolateral masticator compartment mass compressing and pushing the golden prestyloid PPS fat strictly POSTEROMEDIAL.',
        'Bone & Matrix Evaluation: thin-slice bone-window CT demonstrates permeative osteolytic destruction and aggressive sunburst or Codman periosteal reaction along the right mandibular ramus.',
        'Mandatory Skull-Base V3 Check: trace the mandibular nerve (CN V3) superiorly through FORAMEN OVALE into Meckel cave on thin coronal post-contrast T1-FS MRI — widening or nodular nerve enhancement signals intracranial perineural tumor spread!',
      ],
      whatItMeans:
        'Masticator space invasion upstages head-and-neck malignancy to T4b (infratemporal fossa) and demands radical composite resection with microvascular free-flap reconstruction plus adjuvant chemoradiation — foramen ovale/Meckel cave perineural spread radically alters radiation fields and resectability.',
      fragments: [
        'Masticator Space Aggressive Sarcoma',
        'Mandible (Right Ramus Cortical Invasion)',
        'Right PPS Fat (Displaced Posteromedially)',
        'Right Masticator Muscle Sling',
      ],
    },
  ],
};

export const NECK_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * SUPRAHYOID DEEP NECK SPACES 3D (7 FELLOWSHIP TYPES)
   * ========================================================================== */
  'headneck-spaces:Normal': {
    sequences: [
      {
        sequence: 'Contrast-Enhanced Neck CT (Axial 1–2 mm Soft-Tissue & Bone Kernels + Coronal/Sagittal)',
        appearance:
          'Symmetric low-attenuation (−70 to −110 HU) triangular prestyloid parapharyngeal space (PPS) fat pads anchor the center of the suprahyoid neck; crisp styloid processes divide prestyloid PPS fat anteriorly from the enhancing poststyloid carotid sheath (CCA/ICA/ECA/IJV); prevertebral muscles sit flat anterior to C2–C3 with a barely perceptible virtual retropharyngeal plane.',
      },
      {
        sequence: 'Suprahyoid Neck MRI (Unenhanced T1, T2-FS, DWI, Post-Contrast T1-FS)',
        appearance:
          'Unenhanced T1-weighted images provide the sharpest fascial roadmap — bright symmetric PPS fat triangles outline the pharyngeal mucosal, masticator, parotid, and carotid spaces without contrast; patent ICA, ECA, and IJV display clean dark flow voids on T2.',
      },
      {
        sequence: 'CTA Neck & Skull Base (Arterial Phase + Thin Bone MIP)',
        appearance:
          'Smooth tapered carotid bifurcation around C3–C4 with ICA ascending posterolaterally and ECA anteromedially giving off cervical branches, patent lateral IJV, and crisp cortical integrity of the mandibular rami, styloid processes, and skull-base foramina (foramen ovale, carotid canal, jugular foramen).',
      },
    ],
    measurements: [
      {
        metric: 'Normal Retropharyngeal / Prevertebral Soft-Tissue Thickness (Lateral Neck / Sagittal CT)',
        method: 'Measure anteroposterior soft-tissue thickness strictly anterior to the inferior endplate of C2 and C6 on neutral sagittal CT or lateral radiograph.',
        cutoff: 'Normal <= 7 mm at C2 (adults & children) and <= 22 mm at C6 (adults) or <= 14 mm at C6 (children)',
      },
      {
        metric: 'Normal Stylomandibular Tunnel Width',
        method: 'Measure shortest axial gap between the posterior cortex of the mandibular ramus and the anterior margin of the styloid process.',
        cutoff: 'Normally narrow (~8–13 mm); widening > 15 mm with medial soft-tissue waisting signals a deep-lobe parotid mass!',
      },
      {
        metric: 'PPS Fat Displacement Compass (Four-Quadrant Master Rule)',
        method: 'Compare abnormal side golden PPS fat centroid against the intact contralateral control on axial CT or unenhanced T1 MRI.',
        cutoff: 'Anteromedial = Parotid · Anterior = Carotid · Posterolateral = Pharyngeal Mucosal · Posteromedial = Masticator',
      },
    ],
    mimics: [
      {
        mimic: 'Asymmetric Pterygoid Venous Plexus or Prominent Jugular Bulb',
        differentiator:
          'Normal venous asymmetry enhances briskly and homogeneously on venous phase without distorting adjacent PPS fat triangles or eroding cortical margins of the skull base.',
      },
      {
        mimic: 'Retropharyngeal Tortuous / Medially Aberrant Internal Carotid Artery',
        differentiator:
          'Can bulge smoothly into the posterior oropharyngeal wall mimicking a submucosal retropharyngeal mass — ALWAYS trace arterial continuity on CECT/CTA before any biopsy or transoral drainage!',
      },
      {
        mimic: 'Benign Palatine Tonsillar Hypertrophy & Tonsilloliths',
        differentiator:
          'Symmetric bilateral lymphoid enlargement preserving the striated "tigroid" tonsillar architecture, tiny calcified crypts, and completely unperturbed symmetric PPS fat triangles.',
      },
    ],
    surgeonChecklist: [
      'Confirm bilateral symmetry of the golden prestyloid PPS fat triangles, stylomandibular tunnels, and retropharyngeal/prevertebral planes.',
      'Document any aberrant retropharyngeal ICA loop ("kissing carotids") immediately before tonsillectomy, adenoidectomy, or pharyngeal biopsy.',
      'Confirm patent symmetrical carotid bifurcations, patent IJVs, and intact mandibular rami and skull-base foramina (foramen ovale and jugular foramen).',
    ],
    synopticDictation:
      'CONTRAST-ENHANCED CT SUPRAHYOID NECK (NORMAL BASELINE)\nDEEP NECK SPACES: Symmetric bilateral prestyloid parapharyngeal space fat triangles without mass effect or effacement. Normal pharyngeal mucosal space, bilateral palatine tonsils, superficial and deep parotid lobes, and masticator muscle slings without focal mass or abnormal enhancement.\nCAROTID & RETROPHARYNGEAL SPACES: Symmetric patent bilateral carotid bifurcations (ICA and ECA) and internal jugular veins in the poststyloid carotid spaces. Normal virtual retropharyngeal plane (< 5 mm at C2) and flat prevertebral muscles.\nAIRWAY & OSSEOUS STRUCTURES: Patent central oropharyngeal airway. Intact mandibular body, rami, styloid processes, and C2–C3 cervical vertebral alignment without cortical destruction.\nIMPRESSION: Normal contrast-enhanced CT of the suprahyoid deep neck spaces.',
  },

  'headneck-spaces:Parotid-Pleomorphic': {
    sequences: [
      {
        sequence: 'Dedicated Parotid & Neck MRI (Unenhanced T1, T2, DWI/ADC, Dynamic T1-FS)',
        appearance:
          'Diagnostic gold standard: sharply lobulated deep-lobe mass demonstrating strikingly bright ("light-bulb") T2 myxoid signal, hypointense fibrous capsule rim on T2, low T1 signal, HIGH ADC values (typically > 1.5 x 10^-3 mm^2/s — separating it from cellular Warthin tumor or carcinoma!), and progressive persistent Type A dynamic contrast enhancement.',
      },
      {
        sequence: 'Contrast-Enhanced Axial Neck CT',
        appearance:
          'Well-marginated lobulated soft-tissue mass continuous with the deep parotid lobe, widening the bony stylomandibular tunnel between the posterior mandibular ramus and styloid process, pushing the golden PPS fat anteromedially, and showing delayed homogeneous or gently heterogeneous enhancement (occasional tiny dystrophic calcifications).',
      },
      {
        sequence: 'Facial Nerve (CN VII) Plane Localization',
        appearance:
          'Estimate the intraparotid facial nerve course along the retromandibular vein plane (lateral to vein = superficial lobe; medial to vein extending into stylomandibular tunnel = deep lobe).',
      },
    ],
    measurements: [
      {
        metric: 'Stylomandibular Tunnel Widening & Parotid Claw Continuity',
        method: 'Measure axial bone-to-bone gap between posterior mandibular ramus and styloid process AND inspect for an intervening fat plane between mass and deep parotid gland.',
        cutoff: 'Tunnel > 15 mm + NO fat plane between mass and deep parotid = Deep-Lobe Parotid Space (preserved fat plane = Primary Prestyloid PPS minor salivary tumor!)',
      },
      {
        metric: 'MRI DWI / ADC & Dynamic Time-Intensity Curve (TIC) Discriminator',
        method: 'Place ROI on non-cystic solid myxoid portion on ADC map and dynamic multiphase T1-FS curves (washout ratio at 5 min).',
        cutoff: 'Pleomorphic Adenoma: high ADC > 1.5 x 10^-3 mm^2/s + Type A progressive wash-in | Warthin: low ADC (~0.8–1.0) + rapid Type B washout (> 30%) | Malignancy: low ADC (< 1.1) + Type C plateau',
      },
    ],
    mimics: [
      {
        mimic: 'Primary Prestyloid PPS Minor Salivary Pleomorphic Adenoma',
        differentiator:
          'Shares identical T2-bright myxoid histology, BUT preserves a thin crisp FAT PLANE separating the tumor from the deep parotid gland and does NOT widen the stylomandibular tunnel — critical because it can often be resected transcervically without formal parotidectomy!',
      },
      {
        mimic: 'Carcinoma Ex Pleomorphic Adenoma (Malignant Transformation)',
        differentiator:
          'Suspect whenever a long-standing pleomorphic adenoma develops rapid growth, new facial nerve palsy, ill-defined infiltrative borders, focal T2-DARK cellular zones, low ADC (< 1.1 x 10^-3 mm^2/s), or metastatic intraparotid/level II lymph nodes.',
      },
      {
        mimic: 'Warthin Tumor (Papillary Cystadenoma Lymphomatosum)',
        differentiator:
          'Classically sits in the superficial parotid tail in older male smokers, is frequently bilateral/multifocal (~15–20%), shows T2-intermediate-to-dark signal, bright T1 proteinaceous cysts, LOW ADC, and rapid contrast washout.',
      },
    ],
    surgeonChecklist: [
      'Explicitly state whether an intervening fat plane separates the lesion from the deep parotid gland and whether the stylomandibular tunnel is widened (governs transparotid vs transcervical surgical corridor!).',
      'Map tumor position strictly relative to the retromandibular vein (surrogate plane for CN VII) and the stylomastoid foramen so the surgeon can plan facial nerve neuromonitoring and mobilization.',
      'Screen carefully for malignant transformation red flags (infiltrative capsule breach, low-T2/low-ADC solid focus, CN VII perineural enhancement, or pathologic level II nodes).',
    ],
    synopticDictation:
      'MRI NECK WITH AND WITHOUT CONTRAST (DEEP-LOBE PAROTID PLEOMORPHIC ADENOMA)\nLESION & COMPARTMENT: Well-circumscribed lobulated 3.6 cm mass arising directly from the deep lobe of the right parotid gland (medial to the retromandibular vein plane) without an intervening fat plane, expanding medially through and widening the right stylomandibular tunnel (19 mm).\nPPS FAT & SURROUNDING STRUCTURES: The mass compresses and displaces the right prestyloid parapharyngeal space fat anteromedially and bows the lateral oropharyngeal wall mildly without airway obstruction. Right ICA and IJV remain patent and displaced slightly posteriorly.\nMRI CHARACTERISTICS: Homogeneously marked T2 hyperintensity with thin intact low-T2 fibrous capsule, elevated ADC (1.85 x 10^-3 mm^2/s), and progressive persistent post-contrast enhancement (Type A curve). No infiltrative margin, CN VII stylomastoid foramen enhancement, or cervical lymphadenopathy.\nIMPRESSION: 3.6 cm deep-lobe right parotid space pleomorphic adenoma widening the stylomandibular tunnel and displacing PPS fat anteromedially. Head-and-neck surgery referral for deep-lobe parotidectomy with facial nerve preservation.',
  },

  'headneck-spaces:Carotid-Body-Tumor': {
    sequences: [
      {
        sequence: 'CTA Neck / Arterial-Phase CECT (0.625–1.0 mm Multiplanar + 3D MIP)',
        appearance:
          'Hypervascular mass centered strictly in the carotid bifurcation crotch, exhibiting intense early arterial enhancement nearly matching the adjacent carotid lumen while classically splaying the ICA posteriorly and ECA anteriorly (Lyre Sign) and pushing PPS fat straight anteriorly.',
      },
      {
        sequence: 'Neck MRI (T1, T2, Dynamic MRA, Post-Contrast T1-FS)',
        appearance:
          'Pathognomonic "salt-and-pepper" appearance on T2 and T1 images for masses > 1.5–2 cm: serpentine dark flow voids ("pepper" = high-flow intralesional vessels) mixed with punctate T1-bright foci ("salt" = subacute microhemorrhage or slow flow), plus avid early arterial contrast blush.',
      },
      {
        sequence: 'Skull-Base-to-Clavicle Multicentricity Survey (MRI / 68Ga-DOTATATE PET)',
        appearance:
          'Up to 10% of sporadic and 30–40% of familial (SDHD/SDHB) paragangliomas are multicentric or bilateral — always inspect the contralateral carotid bifurcation, both jugular foramina (glomus jugulare), and high vagal spaces (glomus vagale)!',
      },
    ],
    measurements: [
      {
        metric: 'Shamblin Surgical Classification (Circumferential ICA Encasement)',
        method: 'Measure maximum degrees of circumferential contact between the tumor and the internal carotid artery on axial CTA perpendicular to the ICA axis.',
        cutoff: 'Shamblin I: < 180 deg (easily peeled) · Shamblin II: 180–270 deg (partially adherent) · Shamblin III: > 270 deg complete encasement (high stroke/graft risk!)',
      },
      {
        metric: 'Craniocaudal Distance to Skull Base (Carotid Canal)',
        method: 'Measure vertical distance in mm from the superior tumor pole to the petrous carotid canal entrance on coronal/sagittal CTA.',
        cutoff: 'Distance < 20 mm to skull base signals difficult distal ICA control — alerts vascular surgery for mandibular subluxation or balloon test occlusion!',
      },
    ],
    mimics: [
      {
        mimic: 'Vagal Schwannoma (CN X) in the Poststyloid Carotid Space',
        differentiator:
          'NEVER splays the ICA and ECA! Pushes BOTH ICA and ECA anteriorly together while separating ICA from IJV, lacks serpentine arterial flow voids, and shows slower progressive enhancement rather than intense arterial blush.',
      },
      {
        mimic: 'Glomus Vagale (Vagal Paraganglioma)',
        differentiator:
          'Shares hypervascularity and salt-and-pepper MRI flow voids, BUT sits HIGHER in the suprahyoid nasopharyngeal carotid space (above the bifurcation!) and pushes BOTH ICA and ECA anteriorly without splaying the bifurcation crotch.',
      },
      {
        mimic: 'Hypervascular Metastatic Level II Lymph Node (Papillary Thyroid / RCC)',
        differentiator:
          'Sits lateral or anterolateral to the carotid sheath (deep cervical nodal chain) rather than strictly wedged inside the ICA/ECA bifurcation crotch, and lacks true Lyre-sign arterial splaying.',
      },
    ],
    surgeonChecklist: [
      'Assign exact Shamblin Class (I < 180 deg, II 180–270 deg, III > 270 deg ICA encasement) and report distance from superior tumor pole to the skull base.',
      'Identify dominant arterial feeders (typically ascending pharyngeal artery from ECA) to guide optional preoperative endovascular embolization for tumors > 3 cm.',
      'Explicitly clear the contralateral carotid bifurcation, both jugular foramina, and high vagal sheaths for synchronous paragangliomas, and recommend biochemical (metanephrines) and SDHx genetic testing.',
    ],
    synopticDictation:
      'CTA & MRI NECK (CAROTID BODY TUMOR — SHAMBLIN II)\nLESION & COMPARTMENT: Hypervascular 3.4 cm lobulated mass centered strictly within the right carotid bifurcation crotch, displacing the right prestyloid parapharyngeal fat pad straight anteriorly.\nARTERIAL RELATIONSHIP (LYRE SIGN): Classic Lyre sign splaying the right ICA posterolaterally and the right ECA anteriorly. The tumor encases approximately 210 degrees of the right ICA circumference (Shamblin Class II) without luminal stenosis or thrombosis; superior tumor margin lies 26 mm inferior to the petrous carotid canal. Right IJV is patent posterolaterally.\nINTERNAL TEXTURE: Avid early arterial enhancement on CTA with classic serpentine dark flow voids ("salt-and-pepper" pattern) on T2 MRI. Prominent ascending pharyngeal artery feeder arises from the proximal right ECA.\nMULTICENTRICITY SCREEN: Contralateral left carotid bifurcation, bilateral jugular foramina, and high vagal carotid spaces are free of synchronous paraganglioma.\nIMPRESSION: 3.4 cm hypervascular right Carotid Body Tumor (Shamblin Class II) demonstrating classic ICA/ECA Lyre sign and anterior PPS fat displacement. Vascular and head-and-neck oncology referral for preoperative embolization planning and resection; recommend plasma metanephrines and SDHx genetic counseling.',
  },

  'headneck-spaces:Vagal-Schwannoma': {
    sequences: [
      {
        sequence: 'Contrast-Enhanced Neck MRI (T1, T2, DWI, Dynamic T1-FS)',
        appearance:
          'Smooth, sharply encapsulated fusiform mass centered in the poststyloid carotid space along CN X: T1 isointense to muscle, T2 hyperintense with variable targetoid or Antoni A/B heterogeneity and small intralesional cystic foci, avid progressive delayed enhancement, and COMPLETE ABSENCE of high-flow serpentine arterial voids.',
      },
      {
        sequence: 'Contrast-Enhanced Neck CT / CTA (Axial & Sagittal Vessel Tracking)',
        appearance:
          'Hypodense-to-moderately enhancing well-marginated ovoid mass pushing BOTH the ICA and ECA anteriorly together (zero bifurcation splaying!) while compressing and displacing the IJV posterolaterally, unmistakably widening the ICA-to-IJV space and pushing PPS fat anteriorly.',
      },
      {
        sequence: 'Skull-Base Jugular Foramen Evaluation',
        appearance:
          'Always trace the superior fusiform tail along CN X upward to the pars vascularis of the jugular foramen — smooth bony remodeling/enlargement indicates dumbbell intracranial-extracranial extension.',
      },
    ],
    measurements: [
      {
        metric: 'Carotid Sheath Vessel Vector Rule (Vagal vs Sympathetic vs CBT)',
        method: 'Trace ICA, ECA, and IJV centroids around the tumor equator on axial CECT or MRI.',
        cutoff: 'CBT: splays ICA/ECA (Lyre) | Vagal Schwannoma: separates ICA (anterior) from IJV (posterolateral) | Sympathetic Chain Schwannoma: pushes ICA, ECA & IJV ALL forward together without separating ICA from IJV!',
      },
      {
        metric: 'Superior Extension to Jugular Foramen',
        method: 'Measure distance from superior tumor pole to the inferior margin of the jugular foramen on coronal T1-FS post-contrast MRI.',
        cutoff: 'Extension within < 10 mm or into jugular foramen requires combined neurotology skull-base approach!',
      },
    ],
    mimics: [
      {
        mimic: 'Cervical Sympathetic Chain Schwannoma',
        differentiator:
          'Sits posterior to the entire carotid sheath — therefore displaces ICA, ECA, AND IJV anteriorly together as a unified bundle WITHOUT separating the ICA from the IJV (postoperative risk is Horner syndrome rather than vagal vocal-cord palsy!).',
      },
      {
        mimic: 'Glomus Vagale (Vagal Paraganglioma)',
        differentiator:
          'Also displaces ICA and ECA anteriorly without splaying the bifurcation, BUT shows explosive early arterial CTA hyperenhancement, serpentine salt-and-pepper MRI flow voids, and frequently permeative jugular foramen bone erosion.',
      },
      {
        mimic: 'Carotid Body Tumor (Glomus Caroticum)',
        differentiator:
          'Splays the ICA posteriorly and ECA anteriorly (Lyre Sign) right at the carotid bifurcation with brisk arterial enhancement and flow voids.',
      },
    ],
    surgeonChecklist: [
      'Explicitly state the exact vessel displacement signature: BOTH ICA and ECA pushed anteriorly together WITHOUT bifurcation splaying AND clear separation of ICA (anterior) from IJV (posterolateral) — diagnostic of Vagal (CN X) origin!',
      'Confirm absence of arterial flow voids and absence of early arterial blush (avoiding unnecessary angiography/embolization!).',
      'Report cranial extent relative to the jugular foramen and inspect the ipsilateral true vocal cord for occult vagal neuropathy (medialized cord, dilated laryngeal ventricle, patulous pyriform sinus).',
    ],
    synopticDictation:
      'MRI NECK WITH AND WITHOUT CONTRAST (RIGHT VAGAL SCHWANNOMA — CN X)\nLESION & COMPARTMENT: Smoothly encapsulated fusiform 3.8 cm mass centered in the right poststyloid carotid space, displacing the right prestyloid parapharyngeal space fat straight anteriorly.\nVASCULAR DISPLACEMENT: The mass displaces BOTH the right ICA and right ECA anteriorly together without splaying the carotid bifurcation (no Lyre sign), while sweeping the patent right IJV posterolaterally — widening the ICA-to-IJV interval and localizing the tumor to the right vagus nerve (CN X).\nMRI MORPHOLOGY: T1 isointense, heterogeneously T2 hyperintense with central targetoid Antoni B zone and tiny cystic foci, avid progressive delayed enhancement, and ZERO high-flow serpentine arterial voids. Superior pole terminates 16 mm below an intact right jugular foramen.\nLARYNX & NODES: Symmetric vocal cord position; no pathologic cervical lymphadenopathy.\nIMPRESSION: 3.8 cm right poststyloid carotid space Vagal Schwannoma (CN X) separating ICA anteriorly from IJV posterolaterally without carotid bifurcation splaying. Head-and-neck surgery referral for nerve-sparing intracapsular enucleation versus observation.',
  },

  'headneck-spaces:Retropharyngeal-Abscess': {
    sequences: [
      {
        sequence: 'Contrast-Enhanced Neck CT (Axial + Sagittal & Coronal Reconstructions to T4–T6)',
        appearance:
          'Midline/paramedian oval or bowtie low-attenuation liquefied collection (10–25 HU) expanding the retropharyngeal space, rimmed by a thick irregular enhancing wall, bowing the posterior pharyngeal airway wall sharply anteriorly while leaving the paired prevertebral longus colli/capitis muscles flattened posteriorly against C2–C3.',
      },
      {
        sequence: 'Airway & Mediastinal Danger-Space Survey (Sagittal CT Window)',
        appearance:
          'Evaluate exact craniocaudal length of the fluid collection relative to the T1–T6 thoracic inlet — extension below T2–T4 proves breach of the alar fascia into the Danger Space with direct highway to the posterior mediastinum!',
      },
      {
        sequence: 'Neck MRI with DWI / ADC (When Differentiating Abscess vs Edema or Discitis)',
        appearance:
          'True purulent retropharyngeal abscess displays bright restricted diffusion on DWI with markedly low ADC (< 0.8–1.0 x 10^-3 mm^2/s) inside the thick enhancing rim, while intact C2–C3 vertebral endplates exclude perivertebral spondylodiscitis.',
      },
    ],
    measurements: [
      {
        metric: 'Retropharyngeal Space Anteroposterior Expansion & Drainable Threshold',
        method: 'Measure maximal AP, transverse, and craniocaudal dimensions of the rim-enhancing low-attenuation core on axial and sagittal CECT.',
        cutoff: 'Prevertebral thickness > 7 mm at C2 or > 22 mm at C6 is abnormal; discrete rim-enhancing fluid core >= 20–25 mm (or ANY airway compromise) typically warrants surgical drainage!',
      },
      {
        metric: 'Inferior Danger-Space Extension & Airway Narrowing',
        method: 'Record lowest vertebral level reached by fluid/stranding (e.g., C5 vs T2 vs posterior mediastinum) and minimum AP airway lumen diameter in mm.',
        cutoff: 'Extension inferior to T2–T4 = Danger Space / Mediastinitis emergency (cardiothoracic + ENT alert!); minimum airway AP < 5 mm = imminent airway loss',
      },
    ],
    mimics: [
      {
        mimic: 'Retropharyngeal Edema / Effusion (Non-Suppurative)',
        differentiator:
          'Smooth thin non-enhancing fluid crescent (< 10–15 HU) conforming passively to the retropharyngeal space WITHOUT thick rim enhancement, WITHOUT mass effect bowing the airway, and often secondary to calcific longus colli tendinitis, IJV thrombosis, or radiation — NEVER drain!',
      },
      {
        mimic: 'Acute Calcific Tendinitis of Longus Colli',
        differentiator:
          'Presents with acute severe neck pain and retropharyngeal fluid mimicking abscess, BUT thin bone-window CT reveals amorphous calcium hydroxyapatite crystals directly anterior to C1–C2 and ZERO enhancing abscess rim (self-limiting NSAID condition — avoid surgery!).',
      },
      {
        mimic: 'Prevertebral / Perivertebral Space Epidural-Spondylodiscitis Abscess',
        differentiator:
          'Sits POSTERIOR to the prevertebral fascia — therefore lifts and bows the paired longus colli/capitis muscles ANTERIORLY together with vertebral endplate destruction/discitis and often spinal epidural extension!',
      },
    ],
    surgeonChecklist: [
      'State immediately whether the fluid collection shows a true thick enhancing rim (drainable abscess) vs non-enhancing benign edema/calcific longus colli tendinitis.',
      'Verify prevertebral muscles remain flat posteriorly (confirming Retropharyngeal Space) AND check C1–C3 vertebral bodies/discs for osteomyelitis or calcific tendinitis.',
      'Document minimum AP airway caliber, lowest caudal vertebral level (excluding Danger Space mediastinal descent), and patency of BOTH internal jugular veins (excluding Lemierre thrombophlebitis) and carotid arteries.',
    ],
    synopticDictation:
      'CONTRAST-ENHANCED CT NECK EMERGENCY (RETROPHARYNGEAL ABSCESS)\nCOLLECTION & COMPARTMENT: Expanded 3.2 x 1.6 x 4.4 cm midline-to-right-paramedian rim-enhancing fluid collection (18 HU central fluid, 4 mm thick irregular enhancing wall) filling the retropharyngeal space from C2 to C4.\nFASCIAL & AIRWAY EFFECT: The collection bows the posterior oropharyngeal airway wall markedly anteriorly, narrowing the AP airway lumen to 5.5 mm. Paired longus colli/capitis prevertebral muscles remain flattened posteriorly against intact C2–C3 vertebral bodies (confirming Retropharyngeal rather than Perivertebral space; no discitis or C1–C2 longus colli calcification).\nCOMPLICATIONS & DANGER SPACE: Mild inferior retropharyngeal edema tapers at C5 without thoracic inlet or posterior mediastinal Danger Space extension. Bilateral ICAs and IJVs are patent without thrombophlebitis.\nIMPRESSION: Acute 3.2 cm rim-enhancing Retropharyngeal Space Abscess (C2–C4) causing significant anterior airway bowing without mediastinal extension or vascular thrombosis. Emergent ENT consultation and airway management notified directly.',
  },

  'headneck-spaces:Peritonsillar-Abscess': {
    sequences: [
      {
        sequence: 'Contrast-Enhanced Neck CT (Axial & Coronal 1.5–2 mm Soft Tissue)',
        appearance:
          'Unilateral swollen right palatine tonsillar bed containing a well-defined low-attenuation liquefied pus core (12–25 HU) encircled by a briskly enhancing thickened rim, bulging medially across midline to deviate the uvula and narrow the oropharyngeal airway while pushing the golden PPS fat posterolaterally.',
      },
      {
        sequence: 'Intraoral / Submandibular Ultrasound (Point-of-Care Bedside Adjunct)',
        appearance:
          'Hypoechoic-to-anechoic swirling purulent collection with posterior acoustic enhancement and peripheral hyperemia on Color Doppler, enabling real-time Doppler localization of the posterior ICA prior to aspiration.',
      },
      {
        sequence: 'DWI / Post-Contrast MRI (Equivocal Complex Deep Space Spread)',
        appearance:
          'Markedly restricted central diffusion (bright DWI / dark ADC) confirms true liquefied pus inside the rim-enhancing tonsillar cavity and crisply delineates any breach across the superior pharyngeal constrictor into the parapharyngeal or masticator space.',
      },
    ],
    measurements: [
      {
        metric: 'Drainable Pus Pocket Diameter (Abscess vs Tonsillar Phlegmon)',
        method: 'Measure maximal diameter of the discrete non-enhancing central low-attenuation fluid pocket inside the enhancing rim on axial and coronal CECT.',
        cutoff: 'Discrete rim-enhancing fluid pocket >= 10–15 mm = Drainable Peritonsillar Abscess | Striated enlarged tonsil without focal fluid core = Phlegmon / Tonsillitis (IV antibiotics only!)',
      },
      {
        metric: 'Critical Abscess-to-ICA Safety Distance',
        method: 'Measure shortest straight-line millimeter distance from the posterolateral wall of the peritonsillar abscess to the anterior wall of the ipsilateral Internal Carotid Artery on axial CECT.',
        cutoff: 'Distance < 4–5 mm (or aberrant medial ICA loop) = HIGH surgical hemorrhage risk — mandate image-guided/careful superficial drainage!',
      },
    ],
    mimics: [
      {
        mimic: 'Uncomplicated Acute Exudative Tonsillitis / Peritonsillar Phlegmon',
        differentiator:
          'Diffusely enlarged tonsil exhibiting classic alternating bright/dark linear striated ("tigroid") enhancement WITHOUT a focal low-attenuation rim-enhancing liquefied pus cavity — treated medically without needle aspiration.',
      },
      {
        mimic: 'Necrotic Tonsillar Squamous Cell Carcinoma (HPV+ Oropharyngeal SCC)',
        differentiator:
          'In adults > 40 years with minimal fever/leukocytosis or persistent unilateral tonsillar enlargement, a centrally necrotic tonsillar SCC can mimic a peritonsillar abscess — scrutinize for ipsilateral necrotic cystic level IIA lymph nodes and recommend post-treatment ENT inspection!',
      },
      {
        mimic: 'Parapharyngeal Space Abscess (Secondary Extension)',
        differentiator:
          'Check whether the purulent cavity stays medial to the golden PPS fat (isolated PMS Peritonsillar Abscess pushing PPS posterolaterally) OR breaks laterally across the superior constrictor into the PPS and carotid sheath (requiring external transcervical drainage!).',
      },
    ],
    surgeonChecklist: [
      'Quantify exact 3D dimensions of the liquefied rim-enhancing pus core (confirming drainable abscess vs non-drainable tonsillar phlegmon).',
      'Report exact millimeter distance from the posterolateral abscess wall to the ipsilateral ICA and confirm ICA/IJV patency (excluding Lemierre syndrome or mycotic pseudoaneurysm).',
      'State clearly whether infection breaches the superior pharyngeal constrictor into the parapharyngeal, masticator (trismus), or retropharyngeal space, and quantify airway deviation/narrowing.',
    ],
    synopticDictation:
      'CONTRAST-ENHANCED CT NECK EMERGENCY (RIGHT PERITONSILLAR ABSCESS)\nLESION & COMPARTMENT: Discrete 2.6 x 1.9 x 2.8 cm rim-enhancing liquefied fluid collection (16 HU central core, thick irregular enhancing wall) centered in the right peritonsillar fossa of the pharyngeal mucosal space.\nMASS EFFECT & PPS FAT VECTOR: The abscess bulges medially across midline, deviating the uvula to the left and narrowing the oropharyngeal airway by ~50%, while displacing the right prestyloid parapharyngeal space fat posterolaterally without gross PPS fluid extension.\nVASCULAR SAFETY CHECK: Shortest distance from the posterolateral abscess margin to the patent right ICA measures 7.5 mm (no medial ICA aberrancy). Right IJV is patent without thrombosis; reactive right level IIA lymphadenopathy.\nIMPRESSION: 2.6 cm right Peritonsillar Abscess (Quinsy) with marked medial airway narrowing and posterolateral PPS fat displacement; right ICA lies 7.5 mm posterolaterally without vascular complication. Urgent ENT drainage recommended.',
  },

  'headneck-spaces:Masticator-Sarcoma': {
    sequences: [
      {
        sequence: 'Contrast-Enhanced Neck & Skull-Base MRI (Unenhanced T1, T2-FS, Coronal T1-FS Post-Contrast)',
        appearance:
          'Infiltrative heterogeneous mass centered in the right masticator muscle sling (masseter and medial pterygoid) replacing bright normal mandibular ramus fatty marrow on unenhanced T1, showing thick irregular enhancing margins around jagged central necrosis, pushing golden PPS fat posteromedially, and requiring dedicated high-resolution coronal T1-FS tracking of CN V3 through foramen ovale into Meckel cave.',
      },
      {
        sequence: 'Thin-Section Maxillofacial & Skull-Base CT (0.625 mm Bone Kernel)',
        appearance:
          'Exquisitely characterizes aggressive cortical osteolysis, permeative moth-eaten destruction of the right mandibular ramus, aggressive sunburst or Codman-triangle periosteal reaction, osteoid or chondroid matrix mineralization, and osseous widening of foramen ovale.',
      },
      {
        sequence: 'Systemic Staging CT Chest / FDG PET-CT',
        appearance:
          'Evaluates pulmonary hematogenous metastases (highest metastatic site for head-and-neck osteosarcoma/soft-tissue sarcoma) and regional cervical nodal staging.',
      },
    ],
    measurements: [
      {
        metric: 'CN V3 Perineural Tumor Spread (Foramen Ovale & Meckel Cave Check)',
        method: 'Compare right vs left foramen ovale osseous diameter on coronal bone CT and evaluate V3 nerve caliber, nodular enhancement, and Meckel cave fat pad effacement on thin coronal T1-FS post-contrast MRI.',
        cutoff: 'Foramen ovale asymmetry > 4–5 mm, asymmetric nodular V3 enhancement, or loss of Meckel cave trigeminal cistern = Intracranial Perineural Tumor Spread!',
      },
      {
        metric: 'AJCC Infratemporal / Masticator Staging & Pterygopalatine Extension',
        method: 'Map superior extent into temporalis fossa, posterior cortical mandibular marrow extent, and anteromedial invasion across pterygoid plates into pterygopalatine fossa (V2).',
        cutoff: 'Masticator space / infratemporal fossa invasion = T4b locally advanced stage; check cavernous sinus & petrous ICA encasement for resectability',
      },
    ],
    mimics: [
      {
        mimic: 'Odontogenic Masticator Space Abscess / Mandibular Osteomyelitis',
        differentiator:
          'Can closely mimic a necrotic masticator sarcoma with trismus, bone erosion, and posteromedial PPS fat shift — ALWAYS trace the mandibular molar roots on bone CT for periapical lucency/caries, acute inflammatory cellulitis, and markedly restricted central pus on DWI!',
      },
      {
        mimic: 'Direct Masticator Invasion from Retromolar Trigone / Oral Cavity SCC',
        differentiator:
          'Most common malignant masticator space lesion in older adults (far more frequent than primary sarcoma!) — always inspect the adjacent retromolar trigone mucosa, tonsillar pillar, and ipsilateral level IB/II lymph nodes.',
      },
      {
        mimic: 'Benign Masseteric Hypertrophy or Venous Vascular Malformation',
        differentiator:
          'Masseteric hypertrophy preserves completely uniform normal muscle signal and intact smooth bone; venous malformation shows lobulated T2-bright phleboliths without destructive cortical permeative osteolysis.',
      },
    ],
    surgeonChecklist: [
      'Confirm posteromedial PPS fat displacement and map exact extent across all four masticator muscles (masseter, medial pterygoid, lateral pterygoid, temporalis) and mandibular ramus marrow.',
      'EXPLICITLY evaluate CN V3 along the inferior alveolar canal and superiorly through FORAMEN OVALE into Meckel cave and cavernous sinus (never leave V3 perineural status unreported!).',
      'Exclude an odontogenic periapical source (molar roots on bone CT) and report carotid sheath clearance, skull-base cortical involvement, and cervical lymph node status for multidisciplinary tumor board planning.',
    ],
    synopticDictation:
      'MRI & CT MAXILLOFACIAL / SUPRAHYOID NECK (RIGHT MASTICATOR SPACE SARCOMA)\nLESION & COMPARTMENT: Aggressive, expansile 4.6 cm heterogeneous mass centered in the right masticator space, infiltrating the right medial pterygoid and masseter muscle sling and compressing the right prestyloid parapharyngeal space fat posteromedially.\nOSSEOUS INVASION: Permeative osteolytic cortical destruction and T1 marrow replacement involving the mid-to-upper right mandibular ramus with focal spiculated periosteal reaction and central non-enhancing tumor necrosis. Mandibular molar roots show no periapical abscess.\nPERINEURAL SPREAD (CN V3): Asymmetric thickening and avid enhancement track superiorly along the right mandibular nerve (V3) to the inferior margin of the right foramen ovale (5.2 mm vs 3.6 mm left), without definite Meckel cave or cavernous sinus invasion.\nVASCULAR & STAGING: Right ICA and IJV remain patent and separated from the tumor by compressed posterior PPS fat; no pathologic cervical lymphadenopathy.\nIMPRESSION: Aggressive 4.6 cm right Masticator Space malignant neoplasm (suspicious for sarcoma vs invasive T4b malignancy) with permeative right mandibular ramus destruction, posteromedial PPS fat displacement, and early CN V3 perineural spread to foramen ovale. Expedited head-and-neck oncology tumor board, tissue biopsy, and chest staging CT recommended.',
  },
};
