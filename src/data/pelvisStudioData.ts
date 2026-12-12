import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const PELVIS_STUDIO_DEF: Studio3DDefinition = {
  id: 'pelvis-acetabulum',
  organSystem: 'msk',
  modalities: ['CT', 'X-Ray', 'MRI'],
  regionBadge: '3D TRAUMA STUDIO · YOUNG-BURGESS & LETOURNEL',
  titlePrefix: 'Pelvic Ring & ',
  titleItalic: 'Acetabulum 3D',
  tagline:
    'Sculpted 3D Bilateral Hemipelves, Sacrum, SI & Pelvic Floor Ligaments, and Acetabular Cup animating APC I–III, LC I–II Crescent, Vertical Shear & Letournel Posterior Wall Fracture-Subluxation',
  displacedLabel: 'Injury / Cut-Out',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/cases/pelvis/pelvic-mri-case.jpg',
  realCaseTitle: 'Clinical Pelvic Correlation · Pelvic Ring & Acetabular Cross-Sectional Imaging',
  audioUrl: '/audio/curriculum/pelvis-pirads-orads/slide-01.mp3',
  cameras: [
    { id: 'ap', label: 'AP Pelvic Ring', pos: [0.0, 0.42, 6.20], target: [0.0, 0.02, 0.0] },
    { id: 'inlet', label: 'Pelvic Inlet', pos: [0.0, 4.45, 4.25], target: [0.0, 0.02, -0.08] },
    { id: 'outlet', label: 'Pelvic Outlet', pos: [0.0, -3.65, 5.05], target: [0.0, 0.08, 0.0] },
    { id: 'judet', label: 'Judet Acetabular Oblique', pos: [-4.95, 0.68, -1.65], target: [-0.85, -0.16, -0.05] },
  ],
  classification: {
    whyUsed:
      'Pairs the mechanistic Young-Burgess pelvic ring system (APC I–III, LC I–III, Vertical Shear) and Tile stability grades (A stable, B rotationally unstable, C vertically and rotationally unstable) with Judet-Letournel acetabular column-wall mapping to trigger emergent pelvic binder resuscitation, angioembolization for arterial hemorrhage, retrograde urethrography/CT cystography, and definitive orthopedic fixation.',
    gradedOn:
      'Force vector and displacement thresholds: pubic symphysis width (normal < 10 mm; APC-I < 2.5 cm; APC-II/III > 2.5 cm), anterior vs complete posterior sacroiliac ligament integrity, sacral ala impaction (Denis Zone I–III), posterior iliac crescent fracture, cranial vertical hemipelvic migration (> 1 cm), and posterior acetabular wall % defect (> 40–50% unstable) with femoral head congruence.',
    readingIt:
      'Apply the closed-ring rule: every anterior pelvic ring break demands an active search for a second break posteriorly in the sacrum or SI joints. Trace all six classic AP radiographic lines (iliopectineal = anterior column, ilioischial = posterior column, radiographic teardrop, weight-bearing roof, anterior wall, posterior wall), correlate AP with Inlet (AP shift and rotation), Outlet (vertical shear and sacral foramina), and 45-degree Judet oblique views, and inspect thin-slice trauma CT for active pelvic arterial extravasation and intra-articular loose bodies.',
    pitfalls:
      'A pre-hospital pelvic binder can anatomically reduce an open-book APC-II or APC-III diastasis on the initial trauma CT, masking life-threatening instability — always inspect for anterior SI cortical avulsion flecks, widened posterior SI clefts, and L5 transverse process avulsion fractures (iliolumbar ligament tear = vertical instability!). Never miss a posterior wall marginal impaction ("gull sign"), retained intra-articular osteochondral fragments preventing concentric hip reduction, or extraperitoneal bladder rupture adjacent to sharp pubic ramus spikes.',
  },
  dictationTemplate:
    'CT PELVIS TRAUMA WITH IV CONTRAST (YOUNG-BURGESS & LETOURNEL)\nPELVIC RING MECHANISM: Young-Burgess APC-II (Tile B1) open-book pelvic ring injury.\nANTERIOR RING: 3.8 cm pubic symphyseal diastasis (> 2.5 cm threshold) without displaced pubic ramus fracture.\nPOSTERIOR RING & SACRUM: Right anterior sacroiliac joint widening (9 mm) with intact posterior sacroiliac ligament hinge and preserved sacral neural foramina (no Denis Zone II/III sacral fracture; no L5 transverse process avulsion).\nACETABULUM & HIPS: Intact bilateral anterior and posterior acetabular columns and walls with concentrically reduced femoral heads and no intra-articular loose bodies.\nVASCULAR & VISCERAL SCREEN: Large prevesical and retroperitoneal pelvic hematoma without active arterial contrast extravasation; intact urinary bladder without extraperitoneal contrast leak.\nIMPRESSION: Rotationally unstable, vertically stable Young-Burgess APC-II open-book pelvic ring disruption (3.8 cm symphyseal diastasis, right anterior SI widening). Recommend pelvic binder stabilization and orthopedic trauma consultation for anterior symphyseal plating.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · INTACT PELVIC RING & ACETABULUM',
      title: 'Normal Pelvic Ring & Congruent Acetabulum',
      shortSubtitle:
        'Symmetric iliac wings, physiologic pubic symphysis (< 10 mm), congruent SI joints, intact pelvic floor ligaments, and concentric femoral head.',
      definition:
        'Anatomic closed osteoligamentous pelvic ring comprising bilateral innominate bones (iliac wing, crest, ASIS/AIIS, greater sciatic notch, superior and inferior pubic rami enclosing the obturator foramina, ischial spine and tuberosity) united anteriorly by a physiologic fibrocartilaginous pubic symphysis (< 10 mm) and posteriorly to the wedge-shaped sacrum by the anterior and posterior sacroiliac, sacrospinous, and sacrotuberous ligaments, with a deeply seated congruent right femoral head.',
      onImaging: [
        'AP Pelvic Ring: symmetric obturator rings, smooth unbroken sacral arcuate lines, physiologic pubic symphysis (< 10 mm; typically 4–6 mm), and uniform 2–4 mm bilateral SI joint spaces.',
        'Six Acetabular Lines: intact iliopectineal (anterior column), ilioischial (posterior column), teardrop, weight-bearing sourcil dome, anterior wall, and more laterally projecting posterior wall.',
        'Inlet & Outlet Views: smooth oval pelvic brim without anteroposterior rotation (Inlet) and symmetric sacral foramina and iliac crest heights without vertical step-off (Outlet).',
      ],
      whatItMeans:
        'Baseline anatomical scaffold — toggle Pelvic Ring vs Acetabulum & Ligaments or Explode to lock in the posterior sacroiliac tension band, pelvic floor ligaments, and posterior acetabular wall coverage.',
      fragments: [
        'Central Sacrum (S1–S5 & Alae)',
        'Bilateral Hemipelves & Obturator Rings',
        'Pubic Symphysis & SI/Pelvic Floor Ligaments',
        'Right Acetabular Cup & Congruent Femoral Head',
      ],
    },
    {
      id: 'APC-I',
      pillLabel: 'APC-I',
      kicker: 'YOUNG-BURGESS APC-I · TILE A · STABLE',
      title: 'APC-I Symphyseal Diastasis (< 2.5 cm)',
      shortSubtitle:
        'Isolated anterior pubic symphyseal widening strictly under 2.5 cm with stretched but intact anterior and posterior SI ligaments.',
      definition:
        'Low-to-moderate energy anteroposterior compression injury producing mild pubic symphyseal diastasis measuring less than 2.5 cm (typically 1.0–2.4 cm) with stretching of the symphyseal and anterior sacroiliac ligaments while the posterior sacroiliac, sacrospinous, and sacrotuberous ligaments remain completely intact, preserving both rotational and vertical stability.',
      onImaging: [
        'AP Radiograph & Axial CT: pubic symphysis widened to 1.0–2.4 cm (strictly < 2.5 cm cutoff) with zero vertical step-off across the symphyseal bodies.',
        'Posterior Ring Check: symmetric, non-widened bilateral SI joints (< 4 mm) on axial CT and Pelvic Inlet views with intact posterior SI ligamentous complex.',
        'Binder Pitfall: verify whether an emergency pelvic binder was already applied prior to imaging — a binder can artificially compress an APC-II diastasis below 2.5 cm!',
      ],
      whatItMeans:
        'Rotationally and vertically stable pelvic ring injury — managed non-operatively with protected weight-bearing, analgesia, and repeat upright or exam-under-anesthesia (EUA) stress views if occult APC-II instability is suspected.',
      fragments: [
        'Mildly Widened Pubic Symphysis (< 2.5 cm)',
        'Stretched Anterior SI Ligament (Intact)',
        'Intact Posterior SI, Sacrospinous & Sacrotuberous Complex',
      ],
    },
    {
      id: 'APC-II',
      pillLabel: 'APC-II',
      kicker: 'YOUNG-BURGESS APC-II · TILE B1 · OPEN-BOOK',
      title: 'APC-II Open-Book Pelvis (> 2.5 cm)',
      shortSubtitle:
        'External hemipelvic rotation with symphysis > 2.5 cm, torn crimson anterior SI and pelvic floor ligaments, pivoting on an INTACT posterior SI hinge.',
      definition:
        'Classic high-energy "open-book" pelvic disruption characterized by external rotation of the right hemipelvis with pubic symphyseal diastasis exceeding 2.5 cm and complete rupture of the anterior sacroiliac, sacrospinous, and sacrotuberous ligaments, while the thick posterior interosseous sacroiliac ligament complex remains intact as a hinge — producing rotational instability with preserved vertical stability.',
      onImaging: [
        'AP & Pelvic Inlet CT: pubic symphyseal diastasis > 2.5 cm with unmistakable anterior widening ("hinging open") of the right SI joint while the posterior SI cortex remains apposed.',
        'Avulsion Clues: inspect for an avulsion fleck off the ischial spine (sacrospinous tear) or inferolateral sacrum (sacrotuberous tear) confirming pelvic floor disruption.',
        'Vascular & Urologic Urgency: increased true pelvic volume risks massive venous plexus or internal iliac arterial hemorrhage — inspect arterial-phase CTA for active contrast extravasation and screen for posterior urethral/bladder injury.',
      ],
      whatItMeans:
        'Rotationally unstable (Tile B1) emergency — acute pelvic binder centered over the greater trochanters closes pelvic volume and tamponades venous bleeding, followed by anterior symphyseal ORIF plating (with or without percutaneous SI screw).',
      fragments: [
        'Externally Rotated Right Hemipelvis',
        'Disrupted Pubic Symphysis (> 2.5 cm)',
        'Torn Anterior SI, Sacrospinous & Sacrotuberous Ligaments',
        'Intact Posterior SI Hinge (Key APC-II Differentiator)',
      ],
    },
    {
      id: 'APC-III',
      pillLabel: 'APC-III',
      dividerAfter: true,
      kicker: 'YOUNG-BURGESS APC-III · TILE C · COMPLETELY UNSTABLE',
      title: 'APC-III Complete Hemipelvic Disruption',
      shortSubtitle:
        'Complete rupture of anterior AND posterior SI ligaments with wide symphyseal diastasis and lateral/posterior hemipelvic dissociation.',
      definition:
        'Extreme-energy anteroposterior compression failure causing complete disruption of BOTH the anterior AND posterior sacroiliac ligament complexes in addition to the pubic symphysis, sacrospinous, and sacrotuberous ligaments — fully detaching the right hemipelvis from the axial skeleton with both rotational and vertical instability (Tile C).',
      onImaging: [
        'Axial CT & Inlet View: complete widening of BOTH the anterior and posterior halves of the right SI joint (true SI dislocation) paired with wide (> 2.5–4 cm) symphyseal diastasis and lateral/posterior hemipelvic translation.',
        'Soft-Tissue & Neurovascular Red Flag: highest pelvic fracture rate of life-threatening internal iliac arterial hemorrhage (superior gluteal and internal pudendal arteries) and lumbosacral plexus (L5/S1) traction injury.',
        'Check for L5 transverse process avulsion fracture (iliolumbar ligament avulsion) and extraperitoneal or intraperitoneal bladder rupture.',
      ],
      whatItMeans:
        'Life-threatening, rotationally AND vertically unstable pelvic disruption (Tile C) — demands immediate ATLS resuscitation, pelvic binder/C-clamp, emergent CTA + IR angioembolization if contrast blush is present, and combined anterior PLUS posterior (iliosacral screw / spinopelvic) surgical fixation.',
      fragments: [
        'Completely Dissociated Right Hemipelvis',
        'Torn Anterior AND Posterior SI Ligaments',
        'Disrupted Pubic Symphysis & Pelvic Floor Ligaments',
      ],
    },
    {
      id: 'LC-I',
      pillLabel: 'LC-I',
      kicker: 'YOUNG-BURGESS LC-I · MOST COMMON PELVIC FRACTURE',
      title: 'LC-I Sacral Ala Impaction & Pubic Rami',
      shortSubtitle:
        'Lateral compression crushing the anterior right sacral ala with CSG-carved ipsilateral horizontal superior and inferior pubic rami fractures.',
      definition:
        'Most frequent pelvic ring injury (~50% of all pelvic fractures), driven by a lateral impact force over the greater trochanter or iliac wing that internally rotates the right hemipelvis — driving the anterior right sacral ala into an impacted compression crush while snapping the ipsilateral superior and inferior pubic rami horizontally with medial overriding.',
      onImaging: [
        'Axial CT (Gold Standard for LC-I!): subtle anterior right sacral ala cortical buckling/impaction (Denis Zone I) paired with horizontally oriented, medially overriding ipsilateral superior and inferior pubic rami fractures.',
        'Crucial Stability Distinction: check whether the sacral fracture is incomplete (anterior cortex crushed only — stable) vs complete through the posterior sacral cortex (potentially rotationally unstable under EUA stress!).',
        'Urologic Watch-Out: sharp medially displaced superior/inferior pubic ramus spikes frequently lacerate the adjacent anterior/lateral bladder wall causing extraperitoneal bladder rupture.',
      ],
      whatItMeans:
        'Stable impaction pattern when the posterior sacral cortex and posterior SI ligaments remain intact — typically managed non-operatively with early mobilization, whereas complete displaced sacral fractures or severe internal rotation (> 15–20 degrees) warrant percutaneous trans-sacral screw fixation.',
      fragments: [
        'Right Sacral Ala Impaction Crush Zone',
        'Horizontal Superior & Inferior Pubic Rami Fragment',
        'Intact Posterior SI & Pelvic Floor Ligaments',
      ],
    },
    {
      id: 'LC-II',
      pillLabel: 'LC-II',
      kicker: 'YOUNG-BURGESS LC-II · TILE B2 · CRESCENT FRACTURE',
      title: 'LC-II Posterior Iliac Wing Crescent Fracture',
      shortSubtitle:
        'CSG-carved posterior iliac crescent fragment stays tethered to the sacrum while the anterior hemipelvis rotates internally with rami fractures.',
      definition:
        'High-energy lateral compression fracture-dislocation of the sacroiliac joint in which an oblique fracture extends from the posterior iliac crest down into the greater sciatic notch — leaving a crescentic posterior iliac bone fragment firmly tethered to the sacrum by the intact posterior SI ligaments while the anterior hemipelvis and iliac wing rotate internally alongside ipsilateral pubic rami fractures.',
      onImaging: [
        'Axial CT & 3D Surface Rendering: unmistakable posterior iliac wing crescent fracture ("Day classification" Types I–III based on SI joint involvement) exiting inferiorly into the greater sciatic notch while the posterior iliac fragment remains aligned with the sacrum.',
        'Anterior Ring: ipsilateral superior and inferior pubic rami fractures (or rarely symphyseal overlap) displacing medially with internal rotation of the anterior hemipelvis.',
        'Neurovascular Alert: superior gluteal neurovascular bundle exits directly through the superior greater sciatic notch — inspect CTA closely when the crescent fracture exits the notch!',
      ],
      whatItMeans:
        'Rotationally unstable (Tile B2) fracture-dislocation — because the posterior SI ligaments anchor the crescent fragment to the sacrum, open reduction and internal fixation (iliac wing lag screws/plates or iliosacral screws through the intact crescent) reliably restores posterior ring stability.',
      fragments: [
        'Posterior Iliac Wing Crescent Fragment (Tethered to Sacrum)',
        'Internally Rotated Anterior Right Hemipelvis',
        'Ipsilateral Superior & Inferior Pubic Rami Fragment',
      ],
    },
    {
      id: 'Vertical-Shear',
      pillLabel: 'Vert Shear',
      dividerAfter: true,
      kicker: 'YOUNG-BURGESS VS · MALGAIGNE · TILE C',
      title: 'Malgaigne / Vertical Shear Disruption',
      shortSubtitle:
        'High-energy axial fall driving complete cranial (+Y) migration of the right hemipelvis through the anterior ring and posterior SI/sacral complex.',
      definition:
        'Catastrophic vertical axial-loading injury (classically fall from height or high-speed motorcycle collision) shearing the entire right hemipelvis cranially (+Y) and posteriorly through BOTH the anterior ring (pubic symphysis or vertical ipsilateral rami fractures) AND the posterior ring (complete SI dislocation or vertical transforaminal Denis Zone II sacral fracture) with complete rupture of all sacroiliac, sacrospinous, sacrotuberous, and iliolumbar ligaments.',
      onImaging: [
        'AP & Pelvic Outlet Radiographs / Coronal CT: dramatic cranial (+Y) step-off (> 1 cm, often 2–4 cm) of the right iliac crest, right ischial tuberosity, and right pubic symphysis relative to the intact left side!',
        'Classic Pathognomonic Sign: avulsion fracture of the ipsilateral L5 transverse process confirming disruption of the iliolumbar ligament — a radiologic hallmark of vertical instability.',
        'Denis Sacral Zone Check: vertical sacral fractures traversing the neural foramina (Zone II) carry a ~28% rate of L5/S1 nerve root injury; central canal Zone III fractures carry > 50% bowel/bladder dysfunction.',
      ],
      whatItMeans:
        'Maximum-instability Tile C pelvic emergency with high mortality from retroperitoneal hemorrhage — contraindication to prolonged aggressive pelvic binder over-tightening if sacral nerve roots are compressed; requires distal femoral skeletal traction, emergent vascular control, and rigid posterior (lumbopelvic / trans-sacral) plus anterior fixation.',
      fragments: [
        'Cranially Migrated Right Hemipelvis (+Y Shear)',
        'Ruptured Anterior & Posterior SI Ligaments',
        'Torn Sacrospinous, Sacrotuberous & Symphyseal Complex',
      ],
    },
    {
      id: 'Acetabular-Post-Wall',
      pillLabel: 'Post Wall',
      kicker: 'LETOURNEL ELEMENTARY · MOST COMMON ACETABULAR FRACTURE (~25%)',
      title: 'Letournel Posterior Wall Acetabular Fracture',
      shortSubtitle:
        'CSG-carved crescentic posterior acetabular wall fragment displacing posterosuperiorly with posterior femoral head subluxation (Judet oblique!).',
      definition:
        'Most common Letournel elementary acetabular fracture (~25% of all acetabular fractures), classically resulting from a flexed-knee "dashboard" axial impact driving the femoral head posteriorly into the acetabular rim — shearing off a crescentic posterior acetabular wall fragment posterosuperiorly and destabilizing the hip toward posterior subluxation or frank dislocation while leaving the anterior and posterior columns and pelvic ring intact.',
      onImaging: [
        'AP & Judet Obturator Oblique (Key View!): interrupted posterior acetabular wall line with a crescentic bony wall fragment displaced posterosuperiorly behind the hip while the iliopectineal and ilioischial column lines remain intact!',
        'Axial Trauma CT (Mandatory Pre- & Post-Reduction!): measure % posterior wall involvement (< 20% stable, > 40–50% unstable), check for posterior marginal impaction ("gull sign"), and hunt for trapped intra-articular osteochondral fragments.',
        'Sciatic Nerve & AVN Risk: up to 15–20% risk of sciatic nerve injury (predominantly peroneal division) from posterior femoral head dislocation/fragment impingement, plus rising femoral head AVN risk if hip reduction is delayed beyond 6 hours.',
      ],
      whatItMeans:
        'Orthopedic emergency when dislocated — requires immediate closed hip reduction (< 6 hours to preserve femoral head perfusion) followed by post-reduction thin-slice CT to check joint congruence, retained loose bodies, and wall % defect guiding Kocher-Langenbeck posterior ORIF plating.',
      fragments: [
        'Carved Posterior Acetabular Wall Defect (Host Bone)',
        'Displaced Crescentic Posterior Wall Fragment',
        'Posterosuperiorly Subluxated Femoral Head',
      ],
    },
  ],
};

export const PELVIS_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * PELVIC RING & ACETABULUM 3D (8 FELLOWSHIP-GRADE TYPES)
   * ========================================================================== */
  'pelvis-acetabulum:Normal': {
    sequences: [
      {
        sequence: 'AP Pelvic Radiograph & Thin-Slice Trauma CT (Bone Window)',
        appearance:
          'Closed symmetric osteoligamentous pelvic ring with physiologic pubic symphysis (< 10 mm, typically 4–6 mm) aligned horizontally with zero vertical step-off, uniform 2–4 mm bilateral sacroiliac joint clefts, smooth symmetric sacral neural foramina arcuate lines, and intact bilateral iliopectineal and ilioischial column contours.',
      },
      {
        sequence: 'Pelvic Inlet (40-deg Caudal) & Outlet (40-deg Cranial) Views',
        appearance:
          'Inlet view displays an uninterrupted ovoid pelvic brim without anterior-posterior hemipelvic translation or internal/external rotation; Outlet view profiles the sacrum en-face with symmetric S1–S4 foramina, balanced obturator rings, and level iliac crests.',
      },
      {
        sequence: '45-deg Judet Oblique Views & Axial Acetabular CT',
        appearance:
          'Obturator Oblique profiles the anterior column (iliopectineal line) and posterior acetabular wall; Iliac Oblique profiles the posterior column (ilioischial line), iliac wing, and anterior acetabular wall. Concentric 3–5 mm hip joint space surrounds the spherical femoral head with intact posterior wall coverage.',
      },
    ],
    measurements: [
      {
        metric: 'Pubic Symphysis Width',
        method: 'AP pelvic radiograph or axial CT across the narrowest mid-symphyseal cortical margin.',
        cutoff: 'Normal <= 5–8 mm (strictly < 10 mm; physiologic widening up to 8–9 mm in late pregnancy)',
      },
      {
        metric: 'Sacroiliac (SI) Joint Space Width',
        method: 'Axial CT through mid-S1 and S2 auricular SI joint perpendicular to the articular cortex.',
        cutoff: 'Normal 2–4 mm symmetric bilaterally; > 4 mm or side-to-side asymmetry > 2 mm signals SI diastasis',
      },
      {
        metric: 'Acetabular Roof Arc Angles (Matta)',
        method: 'Measure medial, anterior (obturator oblique), and posterior (iliac oblique) roof arcs from femoral head center to fracture line.',
        cutoff: 'Intact weight-bearing dome requires roof arc >= 45 deg in all 3 views (subchondral arc CT >= 10 mm)',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Sacral Foramina & Iliac Nutrient Foramen',
        differentiator:
          'Smooth corticated oblique vascular canal traversing the mid-iliac wing (nutrient artery) or symmetric curved sacral arcuate lines — lacks cortical step-off, sharp lucent fracture edges, or adjacent marrow edema/hematoma.',
      },
      {
        mimic: 'Osteitis Condensans Ilii & Chronic SI Vacuum Gas',
        differentiator:
          'Bilateral triangular subchondral sclerosis confined strictly to the iliac side of the anterior-inferior SI joint with preserved joint width and zero acute retroperitoneal hematoma — benign stress remodeling, NOT acute SI disruption.',
      },
    ],
    surgeonChecklist: [
      'Enforce the closed-ring rule on every trauma pelvis: confirm BOTH anterior ring (symphysis and bilateral superior/inferior rami) AND posterior ring (sacrum, SI joints, posterior iliac wings) are intact.',
      'Verify all six acetabular radiographic lines (iliopectineal, ilioischial, teardrop, roof, anterior wall, posterior wall) and symmetric concentric femoral head seating.',
      'Screen soft-tissue windows for retroperitoneal hematoma, urinary bladder contour, and L5 transverse processes.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA (BASELINE NORMAL ANATOMY)\nPELVIC RING: Intact closed osteoligamentous pelvic ring. Physiologic pubic symphysis (5 mm) without diastasis or vertical step-off. Bilateral superior and inferior pubic rami, iliac wings, and ischial tuberosities are intact. Symmetric bilateral sacroiliac joints (3 mm) and intact sacral alae and neural foramina.\nACETABULUM & HIPS: Intact bilateral anterior and posterior acetabular columns, weight-bearing domes, and anterior/posterior walls with concentrically reduced femoral heads and no joint effusion or intra-articular loose bodies.\nSOFT TISSUES: No pelvic hematoma, active contrast extravasation, or bladder injury.\nIMPRESSION: Normal bony pelvic ring and bilateral acetabula without acute fracture or dislocation.',
  },

  'pelvis-acetabulum:APC-I': {
    sequences: [
      {
        sequence: 'AP Pelvic Radiograph & Axial Trauma CT (Bone Window)',
        appearance:
          'Isolated pubic symphyseal widening measuring 1.0–2.4 cm (strictly below the 2.5 cm instability cutoff) with preserved vertical alignment across the pubic bodies, intact bilateral pubic rami, and completely symmetric 2–4 mm bilateral sacroiliac joints without anterior gapping.',
      },
      {
        sequence: 'Pelvic Inlet & Outlet CT MPRs',
        appearance:
          'Inlet view confirms minimal mild external opening at the symphysis with zero posterior translation or anterior SI joint widening; Outlet view confirms zero vertical hemipelvic step-off.',
      },
      {
        sequence: 'Pelvic MRI STIR / T2-FS (Subacute Stability Assessment)',
        appearance:
          'Hyperintense edema and partial fiber disruption across the pubic symphyseal fibrocartilage and superior/anterior pubic ligaments, with only mild periligamentous edema along the anterior SI capsule and 100% intact dark low-signal posterior SI, sacrospinous, and sacrotuberous bands.',
      },
    ],
    measurements: [
      {
        metric: 'Young-Burgess APC-I Symphyseal Diastasis Cutoff',
        method: 'AP radiograph and axial CT measuring horizontal cortical gap between medial pubic symphyseal facets.',
        cutoff: '1.0–2.4 cm (strictly < 2.5 cm) = APC-I (stable) · >= 2.5 cm triggers APC-II/III unstable evaluation!',
      },
      {
        metric: 'Anterior & Posterior SI Joint Symmetry',
        method: 'Axial CT at mid-S1/S2 comparing right vs left anterior and posterior SI joint clefts.',
        cutoff: 'SI joint < 4 mm bilaterally with < 2 mm side-to-side difference confirms intact SI ligamentous complex',
      },
    ],
    mimics: [
      {
        mimic: 'Binder-Reduced APC-II / APC-III ("False APC-I")',
        differentiator:
          'CRITICAL TRAUMA TRAP: A pre-hospital circumferential pelvic binder can artificially narrow a 4 cm open-book APC-II/III diastasis down to 1.5 cm! Always check for a binder on the CT scout/soft-tissue window, small anterior SI avulsion flecks, ischial spine avulsion, or large retroperitoneal hematoma — if present, obtain controlled exam-under-anesthesia (EUA) or repeat AP radiograph after binder release!',
      },
      {
        mimic: 'Peripartum Physiologic Symphyseal Widening / Osteitis Pubis',
        differentiator:
          'Osteitis pubis shows chronic bilateral subchondral sclerosis, erosions, and marginal osteophytes around a mildly widened symphysis without acute prevesical hematoma or trauma history.',
      },
    ],
    surgeonChecklist: [
      'State exact symphyseal diastasis in millimeters AND explicitly note whether a pelvic binder was in place during image acquisition!',
      'Confirm bilateral SI joints are symmetric anteriorly and posteriorly with no ischial spine or sacral avulsion fragments.',
      'Screen retroperitoneal/prevesical spaces and urinary bladder on portal venous/delayed CT to exclude occult soft-tissue injury.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA (YOUNG-BURGESS APC-I)\nPELVIC RING MECHANISM: Young-Burgess APC-I (Tile A) stable anteroposterior compression injury.\nANTERIOR RING: Mild pubic symphyseal diastasis measuring 18 mm (< 2.5 cm threshold) without vertical step-off or pubic ramus fracture. No pelvic binder present on scout.\nPOSTERIOR RING: Symmetric, non-widened bilateral sacroiliac joints (3 mm) without anterior SI gapping, sacral fracture, or ischial spine avulsion.\nACETABULUM & SOFT TISSUES: Intact bilateral acetabula and congruent hip joints; mild prevesical edema without active arterial extravasation or bladder injury.\nIMPRESSION: Stable Young-Burgess APC-I pelvic ring injury (18 mm symphyseal diastasis, intact SI joints). Recommend orthopedic evaluation and stress/upright clinical follow-up if occult rotational instability is suspected.',
  },

  'pelvis-acetabulum:APC-II': {
    sequences: [
      {
        sequence: 'AP Pelvic Radiograph & Axial CT (Bone Window)',
        appearance:
          'Classic "open-book" pelvic disruption showing pubic symphyseal diastasis > 2.5 cm with external rotation of the right hemipelvis, clear anterior gapping of the right sacroiliac joint (> 5 mm), and preserved tight apposition along the posterior SI joint margin (intact posterior interosseous SI ligament hinge!).',
      },
      {
        sequence: 'Trauma CT Angiography (Arterial + Portal Venous Phases)',
        appearance:
          'Expanded true pelvic volume with large prevesical and retroperitoneal hematoma; screen arterial phase carefully for hyperdense active arterial extravasation ("contrast blush" expanding on portal venous phase) from internal iliac branches (superior gluteal, obturator, internal pudendal) requiring emergent IR angioembolization.',
      },
      {
        sequence: 'CT Cystography / Retrograde Urethrography (When Indicated)',
        appearance:
          'With symphyseal diastasis > 2.5 cm and gross hematuria or blood at the urethral meatus, check for posterior urethral stretching/disruption ("pie-in-the-sky" elevated bladder) or flame-shaped extraperitoneal bladder contrast extravasation into the space of Retzius.',
      },
    ],
    measurements: [
      {
        metric: 'Pubic Symphyseal Diastasis Threshold',
        method: 'AP pelvic radiograph and axial CT between opposing medial symphyseal cortices.',
        cutoff: '> 2.5 cm (> 25 mm) reliably predicts rupture of the sacrospinous, sacrotuberous, and anterior SI ligaments (APC-II!)',
      },
      {
        metric: 'Anterior vs Posterior SI Joint Ratio',
        method: 'Axial CT at S1–S2 comparing anterior SI cleft width against posterior SI cleft width.',
        cutoff: 'Anterior SI widened (> 5 mm) + Posterior SI closed (< 4 mm) = APC-II hinge · BOTH widened = APC-III!',
      },
      {
        metric: 'Vertical Hemipelvic Alignment',
        method: 'Pelvic Outlet view / Coronal CT comparing right vs left iliac crest and symphyseal height.',
        cutoff: 'Vertical shift < 1.0 cm confirms preserved vertical stability (Tile B1) vs > 1.0 cm (Tile C)',
      },
    ],
    mimics: [
      {
        mimic: 'APC-III Complete Disruption vs APC-II Open-Book',
        differentiator:
          'Look closely at the POSTERIOR half of the right SI joint on axial CT: in APC-II the posterior SI margin remains tightly hinged and aligned; in APC-III BOTH anterior AND posterior SI cortices separate with lateral/posterior hemipelvic translation (vertical + rotational instability!).',
      },
      {
        mimic: 'Pre-Existing Bladder Extrophy / Cleidocranial Dysplasia',
        differentiator:
          'Congenital symphyseal widening shows smooth, rounded, well-corticated pubic margins with completely normal SI joints and zero acute hematoma.',
      },
    ],
    surgeonChecklist: [
      'STAT phone call to trauma surgery & interventional radiology if CTA shows active pelvic arterial contrast extravasation or large expanding retroperitoneal hematoma.',
      'Quantify exact symphyseal diastasis (mm), confirm anterior SI gapping vs INTACT posterior SI hinge, and report any ischial spine (sacrospinous) or lateral sacral (sacrotuberous) avulsion flecks.',
      'Verify urinary bladder and urethral integrity (flag elevated bladder / space of Retzius fluid for retrograde urethrogram prior to Foley placement!).',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA WITH CTA (YOUNG-BURGESS APC-II OPEN-BOOK)\nPELVIC RING MECHANISM: Young-Burgess APC-II (Tile B1) rotationally unstable, vertically stable open-book pelvic ring injury.\nANTERIOR RING: 41 mm pubic symphyseal diastasis (> 2.5 cm threshold) with external rotation of the right hemipelvis and zero vertical symphyseal step-off.\nPOSTERIOR RING: 9 mm anterior widening of the right sacroiliac joint hinging on an intact posterior sacroiliac ligamentous complex; small right ischial spine avulsion fleck indicating sacrospinous ligament disruption. Intact sacrum and contralateral left SI joint.\nVASCULAR & VISCERAL SCREEN: Moderate prevesical and retroperitoneal hematoma without active arterial contrast extravasation; intact urinary bladder.\nIMPRESSION: Rotationally unstable Young-Burgess APC-II open-book pelvic ring disruption (41 mm symphyseal diastasis, right anterior SI widening, intact posterior SI hinge). Recommend immediate trochanteric pelvic binder stabilization and orthopedic trauma consultation for anterior symphyseal ORIF.',
  },

  'pelvis-acetabulum:APC-III': {
    sequences: [
      {
        sequence: 'AP Pelvic Radiograph & Thin-Slice Trauma CT (Bone Window)',
        appearance:
          'Complete wide disruption of BOTH the anterior AND posterior halves of the right sacroiliac joint (frank SI joint dislocation) with lateral, posterior, and mild superior dissociation of the right hemipelvis paired with massive (> 3–5 cm) pubic symphyseal diastasis.',
      },
      {
        sequence: 'Multiphasic Trauma CTA (Arterial + Portal Venous + Delayed)',
        appearance:
          'Highest risk among pelvic fractures for massive arterial hemorrhage from lacerated internal iliac branches (superior gluteal artery in the greater sciatic notch, internal pudendal artery, obturator artery) — inspect arterial phase for bright jet/blush expanding on venous phase and delayed excretory phase for ureteral or bladder rupture.',
      },
      {
        sequence: 'Coronal & Inlet/Outlet 3D Reconstructions',
        appearance:
          'Demonstrates total loss of posterior pelvic ring continuity with wide lateral separation of the right iliac auricular surface from the sacral ala, torn posterior SI and iliolumbar constraints (often with L5 transverse process avulsion), and dramatic enlargement of true pelvic volume.',
      },
    ],
    measurements: [
      {
        metric: 'Complete SI Joint Dislocation Gap',
        method: 'Axial CT at S1–S2 measuring BOTH anterior and posterior SI joint separation and AP translation.',
        cutoff: 'Widening of BOTH anterior AND posterior SI joint (> 5 mm posteriorly) = Complete Posterior SI Rupture (APC-III / Tile C)!',
      },
      {
        metric: 'Symphyseal Diastasis & Hemipelvic Translation',
        method: 'AP and Inlet CT measuring symphyseal gap and lateral/posterior displacement of the right hemipelvis.',
        cutoff: 'Symphysis > 2.5 cm (often > 4–6 cm) + complete posterior SI loss -> Combined anterior + posterior fixation required',
      },
    ],
    mimics: [
      {
        mimic: 'APC-II Open-Book (Under-Calling Complete Posterior SI Rupture)',
        differentiator:
          'Fatal surgical planning error: fixing ONLY an anterior symphyseal plate on an unrecognized APC-III will fail catastrophically because the posterior SI complex is torn! Always trace the posterior SI cortex on every axial slice from S1 to S3 to confirm whether the posterior hinge is intact (APC-II) or disrupted (APC-III).',
      },
      {
        mimic: 'Vertical Shear (Tile C)',
        differentiator:
          'Both APC-III and Vertical Shear are completely unstable Tile C injuries; APC-III is dominated by wide external rotation and lateral/posterior SI dislocation, whereas Vertical Shear is dominated by dramatic cranial (+Y) migration > 2 cm.',
      },
    ],
    surgeonChecklist: [
      'IMMEDIATE STAT critical-results call to Trauma Surgery, Interventional Radiology, and Orthopedics — APC-III carries the highest hemorrhage mortality rate in pelvic trauma.',
      'Map active arterial extravasation to exact internal iliac division (anterior vs posterior division / superior gluteal artery) so IR can selectively embolize rapidly.',
      'Evaluate S1/S2 trans-sacral osseous corridor anatomy (check for sacral dysmorphism!) on preoperative CT so orthopedics can safely plan percutaneous iliosacral / trans-sacral screw fixation plus anterior plating.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA WITH CTA (YOUNG-BURGESS APC-III COMPLETE DISRUPTION)\nPELVIC RING MECHANISM: Young-Burgess APC-III (Tile C1) rotationally AND vertically unstable complete right hemipelvic disruption.\nANTERIOR RING: Wide 54 mm pubic symphyseal diastasis with marked external rotation and lateral displacement of the right hemipelvis.\nPOSTERIOR RING: Complete right sacroiliac joint dislocation with 14 mm anterior and 11 mm posterior SI widening confirming disruption of BOTH anterior and posterior sacroiliac ligament complexes, plus right ischial spine and L5 transverse process avulsion fractures.\nVASCULAR & VISCERAL SCREEN: Large right pelvic sidewall and retroperitoneal hematoma with focal arterial contrast extravasation along the right internal iliac posterior division (superior gluteal territory) expanding on portal venous phase. Bladder displaced leftward without contrast leak.\nIMPRESSION: Life-threatening, completely unstable Young-Burgess APC-III (Tile C) right hemipelvic disruption with active right internal iliac arterial hemorrhage. STAT critical results communicated to Trauma Surgery, IR for emergent angioembolization, and Orthopedics for combined anterior and posterior stabilization.',
  },

  'pelvis-acetabulum:LC-I': {
    sequences: [
      {
        sequence: 'Thin-Slice Axial Trauma CT (Primary Diagnostic Sequence!)',
        appearance:
          'Impacted anterior cortical crush/buckle along the right sacral ala (Denis Zone I, lateral to the sacral neural foramina) paired with horizontally oriented fractures across the ipsilateral right superior and inferior pubic rami displacing medially with mild internal rotation of the anterior ring.',
      },
      {
        sequence: 'AP & Pelvic Inlet Radiographs',
        appearance:
          'Horizontally oriented overlapping pubic ramus fractures ("straddle" or ipsilateral rami overlap) immediately alert the radiologist to a lateral compression vector — look closely at the anterior right sacral ala on Inlet view (subtle sacral impaction is notoriously occult on plain AP X-rays!).',
      },
      {
        sequence: 'Pelvic MRI STIR / T1 (Occult Geriatric Fragility LC-I)',
        appearance:
          'In low-energy elderly falls with isolated pubic ramus fractures on X-ray/CT, coronal STIR reveals linear T1-dark / STIR-bright bone marrow edema across the sacral ala (FFP Type II occult sacral insufficiency/impaction fracture) in > 80% of cases!',
      },
    ],
    measurements: [
      {
        metric: 'Sacral Fracture Completeness & Denis Zone (I–III)',
        method: 'Axial and coronal CT through S1–S3 tracing the fracture line anteriorly vs posteriorly and relative to the sacral foramina.',
        cutoff: 'Incomplete anterior cortex buckle (Denis Zone I) = stable LC-I · Complete posterior cortical exit or > 10 mm displacement -> evaluate for occult instability!',
      },
      {
        metric: 'Pubic Ramus Orientation & Internal Rotation',
        method: 'AP and Inlet CT inspecting fracture plane orientation (horizontal/coronal vs vertical).',
        cutoff: 'Horizontal/coronal overlapping rami fractures = Lateral Compression (LC) · Vertical rami/symphysis = APC or Vertical Shear',
      },
    ],
    mimics: [
      {
        mimic: 'Isolated Anterior Pubic Ramus Fracture (Missing Occult Sacral Impaction!)',
        differentiator:
          'By the closed-ring rule, an apparently isolated acute pubic ramus fracture almost ALWAYS hides a subtle anterior sacral ala crush fracture posteriorly — never sign off "isolated ramus fracture" without inspecting thin-slice axial bone CT of both sacral alae!',
      },
      {
        mimic: 'LC-II Crescent Fracture vs LC-I Sacral Impaction',
        differentiator:
          'In LC-I the posterior failure occurs medially in the SACRAL ALA; in LC-II the posterior fracture cuts obliquely through the POSTERIOR ILIAC WING exiting into the greater sciatic notch.',
      },
    ],
    surgeonChecklist: [
      'Explicitly classify the sacral fracture as INCOMPLETE (anterior cortex impaction only — stable) vs COMPLETE (propagating through posterior sacral cortex — candidate for EUA stress testing and percutaneous trans-sacral screw).',
      'Report Denis Sacral Zone (Zone I lateral to foramina, Zone II transforaminal, Zone III central canal) and check sacral nerve root foramina for bony fragments.',
      'Inspect the adjacent urinary bladder wall directly medial to sharp displaced pubic ramus spikes to exclude extraperitoneal bladder laceration.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA (YOUNG-BURGESS LC-I)\nPELVIC RING MECHANISM: Young-Burgess LC-I (Tile B2.1) lateral compression pelvic ring injury.\nANTERIOR RING: Horizontally oriented fractures of the right superior and inferior pubic rami with 8 mm medial overriding displacement; intact pubic symphysis.\nPOSTERIOR RING: Incomplete anterior cortical impaction fracture of the right sacral ala (Denis Zone I, lateral to the S1–S2 neural foramina) with intact posterior sacral cortex and symmetric bilateral sacroiliac joints.\nACETABULUM & SOFT TISSUES: Intact bilateral acetabula and congruent hip joints. Small focal anterior pelvic hematoma without active arterial extravasation or bladder injury.\nIMPRESSION: Young-Burgess LC-I pelvic ring injury with incomplete right sacral ala impaction (Denis Zone I) and ipsilateral horizontal superior and inferior pubic rami fractures. Posterior sacral cortex remains intact; correlate clinically for non-operative mobilization vs stress examination.',
  },

  'pelvis-acetabulum:LC-II': {
    sequences: [
      {
        sequence: 'Thin-Slice Axial & 3D Volume-Rendered Trauma CT',
        appearance:
          'Classic oblique posterior iliac wing "crescent" fracture starting along the posterior iliac crest and propagating inferiorly into the greater sciatic notch — leaving a crescentic posterior iliac fragment firmly anchored to the sacrum by intact posterior SI ligaments while the anterior right hemipelvis rotates internally alongside ipsilateral superior and inferior pubic rami fractures.',
      },
      {
        sequence: 'Pelvic Inlet & Iliac Oblique Judet Views',
        appearance:
          'Inlet view accentuates the internal rotational collapse of the anterior hemipelvis and overlapping anterior rami; Iliac Oblique profiles the full oblique crescent fracture cleft sweeping down the posterior iliac blade into the greater sciatic notch.',
      },
      {
        sequence: 'Trauma CT Angiography (Superior Gluteal Artery Screen)',
        appearance:
          'Because the LC-II crescent fracture exits directly through the roof of the greater sciatic notch adjacent to the superior gluteal neurovascular bundle, inspect CTA for gluteal hematoma or pseudoaneurysm.',
      },
    ],
    measurements: [
      {
        metric: 'Day Classification of Crescent Fractures (I–III)',
        method: 'Axial and sagittal CT quantifying what fraction of the SI joint remains attached to the stable posterior crescent fragment.',
        cutoff: 'Day I = large crescent (> 2/3 SI intact, anterior third disrupted) · Day II = intermediate (middle third) · Day III = tiny posterior crescent (extensive SI dislocation -> iliosacral screw)',
      },
      {
        metric: 'Internal Rotation & Posterior Gap Displacement',
        method: 'Inlet CT measuring gap/step-off across the iliac crescent fracture and internal rotation angle vs contralateral hemipelvis.',
        cutoff: 'Displacement > 10 mm or rotational deformity > 15 deg -> ORIF of iliac crescent + anterior ring stabilization',
      },
    ],
    mimics: [
      {
        mimic: 'Isolated Iliac Wing Fracture (Duverney Fracture, Tile A)',
        differentiator:
          'A benign Duverney fracture stays strictly above the pelvic brim/acetabulum without entering the SI joint, greater sciatic notch, or disrupting the anterior ring; an LC-II crescent fracture breaches the pelvic ring posteriorly into the SI joint/sciatic notch AND pairs with anterior pubic rami fractures.',
      },
      {
        mimic: 'LC-III "Windswept Pelvis"',
        differentiator:
          'Always check the CONTRALATERAL left SI joint! If a right lateral compression injury (LC-I/LC-II) ALSO opens the contralateral left SI joint anteriorly like an open book (contralateral APC-II/III), upgrade to LC-III ("windswept pelvis") — a severe crush injury!',
      },
    ],
    surgeonChecklist: [
      'Specify Day Type (I, II, or III) based on crescent fragment size and % SI joint involvement — this directly determines surgical approach (anterior ilioinguinal/lateral window plating vs posterior approach + iliosacral screws).',
      'Check the contralateral SI joint to exclude an LC-III "windswept pelvis".',
      'Screen the greater sciatic notch on CTA for superior gluteal arterial extravasation or expanding gluteal hematoma.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA (YOUNG-BURGESS LC-II CRESCENT FRACTURE)\nPELVIC RING MECHANISM: Young-Burgess LC-II (Tile B2.2) rotationally unstable lateral compression crescent fracture-dislocation.\nPOSTERIOR RING: Oblique right posterior iliac wing crescent fracture (Day Type II) extending from the posterior iliac crest inferiorly into the greater sciatic notch. The posterior iliac crescent fragment remains anatomically aligned with the sacrum via intact posterior SI ligaments, while the anterior right SI joint is disrupted with internal rotation of the anterior hemipelvis.\nANTERIOR RING: Displaced ipsilateral right superior and inferior pubic rami fractures overriding medially.\nACETABULUM & VASCULAR SCREEN: Intact contralateral left SI joint (no LC-III windswept injury) and intact bilateral acetabula. Moderate right iliacus hematoma without active superior gluteal arterial extravasation.\nIMPRESSION: Rotationally unstable Young-Burgess LC-II right posterior iliac crescent fracture-dislocation (Day Type II) with ipsilateral pubic rami fractures. Recommend orthopedic trauma consultation for surgical fixation of the iliac crescent and anterior ring.',
  },

  'pelvis-acetabulum:Vertical-Shear': {
    sequences: [
      {
        sequence: 'AP & Pelvic Outlet Radiographs / Coronal Trauma CT',
        appearance:
          'Unmistakable cranial (+Y) vertical translation (> 1 cm, commonly 2–4 cm) of the entire right hemipelvis with dramatic upward step-off of the right iliac crest, right pubic symphysis/rami, and right ischial tuberosity relative to the intact left side.',
      },
      {
        sequence: 'Thin-Slice Axial & Sagittal Sacral CT',
        appearance:
          'Complete vertical failure posteriorly through EITHER a complete right SI joint dislocation (tearing anterior SI, posterior SI, sacrospinous, sacrotuberous, and iliolumbar ligaments) OR a vertical transforaminal Denis Zone II sacral fracture, classically paired with an avulsion fracture of the ipsilateral L5 transverse process.',
      },
      {
        sequence: 'Trauma CTA & Excretory Phase CT',
        appearance:
          'High incidence of massive retroperitoneal arterial and presacral venous plexus hemorrhage plus lumbosacral plexus traction injury — scrutinize arterial phase for internal iliac / superior gluteal contrast blush and delayed phase for bladder/urethral or ureteral injury.',
      },
    ],
    measurements: [
      {
        metric: 'Vertical Cranial Hemipelvic Displacement',
        method: 'Pelvic Outlet radiograph or Coronal CT measuring vertical offset between right and left iliac crests, ischial tuberosities, and superior symphyseal margins.',
        cutoff: '>= 10 mm (>= 1 cm) cranial displacement confirms Vertical Shear (Tile C — rotationally AND vertically unstable!)',
      },
      {
        metric: 'Denis Sacral Zone Neurologic Risk Stratification',
        method: 'Axial and Coronal CT locating vertical sacral fracture relative to the sacral neural foramina.',
        cutoff: 'Zone I (alar, ~6% neuro) · Zone II (transforaminal, ~28% L5/S1 deficit) · Zone III (central canal, > 50% cauda equina/sphincter deficit!)',
      },
      {
        metric: 'L5 Transverse Process Avulsion Sign',
        method: 'Coronal CT of lumbosacral junction inspecting right L5 transverse process.',
        cutoff: 'Present = pathognomonic radiographic marker of iliolumbar ligament disruption & vertical instability!',
      },
    ],
    mimics: [
      {
        mimic: 'Rotational Asymmetry / Oblique Patient Positioning on AP Radiograph',
        differentiator:
          'True pelvic tilt on an imperfectly positioned AP X-ray can falsely mimic mild crest asymmetry; confirm genuine vertical shear directly on Coronal CT MPR and Pelvic Outlet view showing sharp cortical step-off at BOTH the symphysis/rami AND the SI joint/sacrum.',
      },
      {
        mimic: 'Spinopelvic Dissociation (U-Shaped / H-Shaped Sacral Fracture)',
        differentiator:
          'Always trace the sagittal sacrum at S1–S2! A transverse sacral fracture line connecting bilateral vertical sacral fractures decouples the entire lumbar spine from the pelvis (spinopelvic dissociation), frequently missed on axial cuts alone — ALWAYS review sagittal CT!',
      },
    ],
    surgeonChecklist: [
      'STAT critical-results alert to Trauma Surgery, IR, and Orthopedics for Tile C vertical shear instability and retroperitoneal vascular screening.',
      'Quantify exact cranial (+Y) and posterior (-Z) displacement in millimeters, explicitly note L5 transverse process avulsion, and exclude sagittal transverse sacral fracture (spinopelvic dissociation).',
      'Report Denis Sacral Zone (I–III), any bony fragments compressing the L5/S1 neural foramina, and sacral dysmorphism status for safe iliosacral vs triangular osteosynthesis fixation.',
    ],
    synopticDictation:
      'CT PELVIS TRAUMA WITH CTA (MALGAIGNE / VERTICAL SHEAR)\nPELVIC RING MECHANISM: Young-Burgess Vertical Shear (Tile C1) rotationally AND vertically unstable Malgaigne right hemipelvic disruption.\nDISPLACEMENT: 32 mm cranial (+Y) and 11 mm posterior (-Z) migration of the entire right hemipelvis relative to the sacrum and intact left hemipelvis.\nANTERIOR & POSTERIOR RING: Complete disruption of the pubic symphysis with 32 mm vertical step-off, complete right sacroiliac joint dislocation with disruption of the anterior SI, posterior SI, sacrospinous, and sacrotuberous ligaments, and an acute avulsion fracture of the right L5 transverse process (iliolumbar ligament tear). No transverse S1–S2 spinopelvic dissociation.\nVASCULAR & VISCERAL SCREEN: Large right retroperitoneal and presacral hematoma without active arterial contrast extravasation; intact urinary bladder.\nIMPRESSION: Completely unstable Young-Burgess Vertical Shear (Tile C1) right hemipelvic disruption with 32 mm cranial migration and L5 transverse process avulsion. STAT orthopedic trauma consultation for skeletal traction and combined posterior-anterior rigid fixation.',
  },

  'pelvis-acetabulum:Acetabular-Post-Wall': {
    sequences: [
      {
        sequence: 'AP Pelvis & 45-deg Judet Obturator Oblique Radiograph',
        appearance:
          'Interrupted right posterior acetabular wall contour with a crescentic bony fragment displaced posterosuperiorly behind the hip while BOTH major columns (iliopectineal anterior column line and ilioischial posterior column line) remain completely intact! The right femoral head sits eccentrically subluxated posterosuperiorly out of the deficient socket.',
      },
      {
        sequence: 'Thin-Slice Axial & 3D Acetabular CT (Pre- & Post-Reduction!)',
        appearance:
          'Gold standard for surgical planning: crisply quantifies the % of posterior acetabular wall fractured, delineates posterosuperior fragment comminution, exposes subchondral marginal impaction ("gull sign" of impacted dome/wall cartilage driven into cancellous bone), and detects trapped intra-articular osteochondral loose bodies blocking concentric hip reduction.',
      },
      {
        sequence: 'Hip MRI (Post-Reduction Follow-Up / Occult Chondral Injury)',
        appearance:
          'Identifies femoral head impaction bruising (Pipkin head fracture screen!), labral avulsion, sciatic nerve perineural edema/contusion, and early subchondral osteonecrosis if hip dislocation reduction was delayed.',
      },
    ],
    measurements: [
      {
        metric: 'Posterior Acetabular Wall % Involvement (Moed / Keith Method)',
        method: 'Axial CT at level of greatest femoral head diameter comparing remaining intact right posterior wall depth vs intact contralateral left posterior wall.',
        cutoff: '< 20% usually stable · 20–40% indeterminate (needs EUA fluoroscopy) · > 40–50% UNSTABLE (requires posterior ORIF!)',
      },
      {
        metric: 'Articular Step-Off & Gap (Matta Criteria)',
        method: 'Axial, coronal, and sagittal CT across the weight-bearing acetabular dome and posterior wall.',
        cutoff: '> 2 mm articular step-off in weight-bearing dome -> high risk of post-traumatic OA; surgical reduction required',
      },
      {
        metric: 'Emergent Hip Dislocation Reduction Window',
        method: 'Document femoral head concentricity vs posterior subluxation/dislocation immediately upon trauma scan.',
        cutoff: 'Reduce within < 6 hours to dramatically reduce femoral head AVN and sciatic nerve palsy!',
      },
    ],
    mimics: [
      {
        mimic: 'Associated Posterior Column + Posterior Wall Fracture (Letournel Associated)',
        differentiator:
          'Always trace the ILIOISCHIAL LINE and medial quadrilateral plate on axial CT and Iliac Oblique view! If the fracture breaks through the ischial spine/inferior ramus disrupting the ilioischial line, upgrade from Elementary Posterior Wall to Associated Posterior Column + Posterior Wall.',
      },
      {
        mimic: 'Transverse + Posterior Wall Fracture (Most Common Associated Pattern)',
        differentiator:
          'Check the axial roof slice! A sagittal-oriented fracture line crossing BOTH anterior and posterior columns indicates a Transverse + Posterior Wall fracture — fundamentally changes surgical column fixation.',
      },
      {
        mimic: 'Pipkin Femoral Head Fracture',
        differentiator:
          'Inspect the medial/inferior femoral head carefully on every posterior wall fracture-dislocation — a sheared femoral head cap fragment inside the joint (Pipkin Type IV when paired with acetabular fracture) can be mistaken for an acetabular loose body!',
      },
    ],
    surgeonChecklist: [
      'If the femoral head is subluxated or dislocated, call Orthopedics STAT for emergent closed reduction (< 6 hours) and ALWAYS perform post-reduction thin-slice CT.',
      'Quantify exact % posterior wall involvement (< 20% vs 20–40% vs > 40–50%), number of wall fragments (comminution), and presence of marginal impaction ("gull sign" requiring surgical elevation & bone grafting!).',
      'Explicitly state presence or absence of retained intra-articular osteochondral loose bodies, femoral head Pipkin fracture, and intactness of anterior/posterior columns (iliopectineal & ilioischial lines) and pelvic ring.',
    ],
    synopticDictation:
      'CT PELVIS & RIGHT ACETABULUM (LETOURNEL POSTERIOR WALL FRACTURE)\nCLASSIFICATION: Letournel Elementary Posterior Wall fracture of the right acetabulum.\nWALL & COLUMN INTEGRITY: Displaced crescentic fracture involving approximately 45% of the right posterior acetabular wall (> 40% instability threshold) with 14 mm posterosuperior fragment displacement and focal 5 mm posterior subchondral marginal impaction. Both the anterior column (iliopectineal line) and posterior column (ilioischial line) remain intact; closed pelvic ring and bilateral SI joints are intact.\nHIP CONGRUENCE & LOOSE BODIES: Posterosuperior subluxation of the right femoral head with asymmetric joint space widening; no displaced Pipkin femoral head fracture and no retained intra-articular osteochondral fragments.\nSOFT TISSUES: Moderate right hip hemarthrosis and gluteal hematoma tracking adjacent to the right sciatic nerve; no active arterial extravasation.\nIMPRESSION: Unstable Letournel Elementary Posterior Wall right acetabular fracture (~45% wall involvement, marginal impaction) with posterosuperior femoral head subluxation. STAT orthopedic trauma consultation for emergent concentric hip reduction, post-reduction CT verification, and Kocher-Langenbeck posterior wall ORIF.',
  },
};
