import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const MENISCUS_STUDIO_DEF: Studio3DDefinition = {
  id: 'knee-meniscus',
  organSystem: 'msk',
  modalities: ['MRI', 'X-Ray'],
  regionBadge: '3D MENISCUS STUDIO · KNEE PLATEAU',
  titlePrefix: 'Knee Meniscus ',
  titleItalic: '& Cruciate 3D',
  tagline:
    'Watertight 3D Tibial Plateau, C-Medial & O-Lateral Triangular Menisci, ACL/PCL animating Bucket-Handle, Root Avulsion, Radial, Horizontal Cyst, Parrot-Beak, Ramp & Discoid',
  displacedLabel: 'Pathology / Cut-Out',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/pathology/knee/meniscus-tear-mri.jpg',
  realCaseTitle: 'Clinical Knee MRI Correlation · Meniscal Tear & Cruciate Anatomy',
  audioUrl: '/audio/knee/slide-01.mp3',
  cameras: [
    { id: 'above', label: 'Plateau En-Face', pos: [0.0, 5.2, 1.95], target: [0, -0.05, 0] },
    { id: 'ap', label: 'Anterior Notch', pos: [0.0, 1.45, 5.4], target: [0, -0.05, 0] },
    { id: 'posterior', label: 'Posterior Root & Ramp', pos: [0.45, 2.15, -5.2], target: [0, -0.05, -0.1] },
    { id: 'oblique', label: '3/4 Oblique', pos: [3.6, 2.85, 3.4], target: [0, -0.05, 0] },
  ],
  classification: {
    whyUsed:
      'Maps exact meniscal tear geometry (longitudinal bucket-handle, root avulsion, radial hoop disruption, horizontal cleavage, oblique parrot-beak, posteromedial ramp, and discoid morphology) to direct meniscal preservation — inside-out/all-inside repair, transtibial root pullout, or saucerization — vs partial meniscectomy.',
    gradedOn:
      'Two-slice-touch rule (linear surface-contacting signal on ≥ 2 consecutive slices), circumferential vascular zone (red-red < 3 mm vs white-white), hoop-stress integrity (root zone < 9 mm, radial depth %), meniscal extrusion (> 3 mm), and Watanabe discoid coverage (> 20% tibial width / ≥ 3 bowties).',
    readingIt:
      'Start en-face from above to lock in C-medial (broad posterior horn) vs O-lateral (uniform ring), then correlate sagittal PD-FS (bowtie count, Double PCL, Ghost, posterior ramp) with coronal PD-FS (extrusion, root attachment, radial marching cleft, parameniscal cyst).',
    pitfalls:
      'Never overcall normal ligaments of Humphry/Wrisberg, the transverse intermeniscal ligament, the popliteus hiatus, or a benign meniscal flounce as tears — and NEVER miss a hidden posteromedial Ramp lesion in an ACL-torn knee or a posterior medial root avulsion driving rapid osteoarthritis.',
  },
  dictationTemplate:
    'MRI KNEE (MENISCUS & CRUCIATE PROTOCOL)\nMEDIAL MENISCUS: Longitudinal bucket-handle tear of the medial meniscus with central displacement of the inner fragment into the intercondylar notch anteroinferior to the PCL ("Double PCL sign") and absent medial bowtie.\nLATERAL MENISCUS: Intact O-shaped lateral meniscus without radial cleft or discoid morphology.\nCRUCIATES & BONE: Intact ACL and PCL; no significant subchondral insufficiency edema.\nIMPRESSION: Displaced medial meniscal bucket-handle tear ("Double PCL sign"). Urgent orthopedic referral for arthroscopic reduction and meniscal repair.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      dividerAfter: true,
      kicker: 'BASELINE ANATOMY · C-MEDIAL vs O-LATERAL',
      title: 'Intact Menisci, Roots & Cruciates',
      shortSubtitle:
        'Wide C-shaped medial meniscus (broad posterior horn), tight O-shaped lateral meniscus, bony roots & intact ACL/PCL.',
      definition:
        'Normal right proximal tibial plateau en-face anatomy demonstrating the concave medial condyle with its wider C-shaped medial meniscus, the flatter/gently convex lateral condyle with its tighter circular O-shaped lateral meniscus, intact anterior/posterior bony roots, transverse intermeniscal ligament, and taut ACL/PCL.',
      onImaging: [
        'Homogeneously dark triangular wedges on sagittal/coronal PD-FS with crisp sharp inner free edges.',
        'Normal sagittal bowtie count: 2 consecutive 4–5 mm peripheral body slices; zero extrusion (< 3 mm).',
      ],
      whatItMeans:
        'Essential baseline reference — toggle Medial vs Lateral focus or Explode to inspect true triangular-wedge fibrocartilage seating flush on the hyaline cartilage pads.',
      fragments: [
        'Proximal Tibial Plateau',
        'C-Shaped Medial Meniscus',
        'O-Shaped Lateral Meniscus',
        'ACL & PCL',
      ],
    },
    {
      id: 'Bucket-Handle',
      pillLabel: 'Bucket-Handle',
      kicker: 'DISPLACED LONGITUDINAL · DOUBLE PCL SIGN',
      title: 'Medial Bucket-Handle Tear',
      shortSubtitle:
        'Longitudinal tear with inner meniscal fragment flipped centrally into the intercondylar notch parallel to the PCL.',
      definition:
        'Extensive vertical longitudinal tear of the medial meniscus in which the inner free-edge fragment displaces centrally across the medial femoral condyle into the intercondylar notch while remaining attached anteriorly and posteriorly.',
      onImaging: [
        'Sagittal PD-FS: "Double PCL sign" — dark flipped meniscal band lying parallel and anteroinferior to the native PCL in the intercondylar notch.',
        'Peripheral sagittal slices: "Absent Bowtie sign" (< 2 normal bowties) with a diminutive peripheral rim and "Double Delta / Flipped Meniscus" anteriorly.',
      ],
      whatItMeans:
        'Mechanical knee locking / extension block — urgent orthopedic referral for arthroscopic reduction and inside-out/all-inside repair (especially in the vascular red-red/red-white zone).',
      fragments: ['Residual Medial Rim', 'Flipped Bucket-Handle Fragment', 'PCL Reference'],
    },
    {
      id: 'Root-Tear',
      pillLabel: 'Root Tear',
      kicker: 'HOOP-STRESS FAILURE · > 3 MM EXTRUSION',
      title: 'Posterior Medial Meniscal Root Tear',
      shortSubtitle:
        'Complete radial avulsion of the posterior medial root within 9 mm of its tibial spine attachment with > 3 mm radial extrusion.',
      definition:
        'Complete radial tear or bony avulsion of the posterior horn medial meniscal root right off the posterior medial tibial spine, biomechanically equivalent to a total meniscectomy due to complete loss of circumferential hoop tension.',
      onImaging: [
        'Sagittal PD-FS: "Ghost sign" — abrupt absence of dark posterior medial root fibrocartilage replaced by bright fluid right at the tibial spine.',
        'Coronal PD-FS: vertical linear "Cleft / Truncation sign" at the root insertion + > 3 mm medial meniscal extrusion + subchondral marrow edema / insufficiency fracture risk.',
      ],
      whatItMeans:
        'CRITICAL CALL: Untreated root tears cause rapid medial compartment subchondral insufficiency fracture (SIFK) and accelerated OA — candidates benefit from transtibial pullout root repair.',
      fragments: ['Avulsed Root Bed & Edema', 'Extruded Medial Meniscus (> 3 mm)'],
    },
    {
      id: 'Radial-Tear',
      pillLabel: 'Radial Tear',
      kicker: 'HOOP FIBER TRANSECTION · MARCHING CLEFT',
      title: 'Full-Thickness Radial Tear',
      shortSubtitle:
        'Perpendicular cleft slicing directly across circumferential hoop collagen fibers so cut leaflets gape apart.',
      definition:
        'Vertical tear oriented perpendicular to the long axis of the meniscus, starting at the inner free margin and propagating toward the peripheral rim, disrupting circumferential hoop-stress transmission.',
      onImaging: [
        'Sequential sagittal/coronal slices: "Marching Cleft sign" — fluid cleft shifts progressively across adjacent slices, paired with a "Truncated Triangle" or "Ghost" sign.',
        'Measure radial depth % (< 50% inner white-white vs full-thickness 100% reaching peripheral capsular margin).',
      ],
      whatItMeans:
        'Full-thickness (> 90%) radial tears destroy hoop tension like a root tear — repair with side-to-side/tie-grip sutures in active patients rather than subtotal meniscectomy.',
      fragments: ['Anterior Radial Leaflet', 'Posterior Radial Leaflet'],
    },
    {
      id: 'Horizontal-Cleavage',
      pillLabel: 'Horizontal',
      kicker: 'FISH-MOUTH CLEAVAGE · PARAMENISCAL CYST',
      title: 'Horizontal Cleavage + Parameniscal Cyst',
      shortSubtitle:
        'Horizontal shear splitting the meniscus into superior & inferior fish-mouth leaflets with a fluid-bright parameniscal cyst.',
      definition:
        'Horizontal tear paralleling the tibial plateau that divides the meniscus into superior and inferior leaflets communicating with the articular surface and frequently extruding synovial fluid peripherally to form a parameniscal ganglion cyst.',
      onImaging: [
        'Coronal/Sagittal PD-FS: horizontal bright line dividing the triangular wedge into superior & inferior leaflets ("fish-mouth" opening).',
        'Lobulated T2-bright parameniscal ganglion cyst budding directly off the meniscocapsular margin along the tear plane (nearly 100% associated with an underlying tear!).',
      ],
      whatItMeans:
        'Check for unstable displaced superior/inferior flap fragments; symptomatic cysts require arthroscopic decompression through the horizontal cleavage plane (resecting cyst alone recurs!).',
      fragments: ['Superior Cleavage Leaflet', 'Inferior Cleavage Leaflet', 'Parameniscal Ganglion Cyst'],
    },
    {
      id: 'Parrot-Beak',
      pillLabel: 'Parrot-Beak',
      dividerAfter: true,
      kicker: 'OBLIQUE INNER FLAP · MECHANICAL CATCHING',
      title: 'Oblique Parrot-Beak Flap Tear',
      shortSubtitle:
        'Curved radial-to-longitudinal inner-margin flap peeling centrally toward the intercondylar notch.',
      definition:
        'Oblique vertical tear beginning radially at the inner free edge of the meniscal body/posterior-body junction and curving longitudinally to create a mobile, beak-shaped unstable fibrocartilage flap.',
      onImaging: [
        'Axial PD-FS / en-face 3D: unmistakable curved beak-shaped inner-margin cleft.',
        'Coronal/Sagittal PD-FS: blunted inner free edge + displaced mobile flap flipping into the notch or superior/inferior meniscal gutter.',
      ],
      whatItMeans:
        'Unstable inner white-white flap causes painful catching and chondral abrasion — typically treated with minimal-resection partial meniscectomy (or repair if extending into red-white zone).',
      fragments: ['Lateral Peripheral Rim', 'Oblique Parrot-Beak Flap'],
    },
    {
      id: 'Ramp-Lesion',
      pillLabel: 'Ramp Lesion',
      kicker: 'ACL-TEAR HIDDEN MISS · POSTEROMEDIAL CAPSULE',
      title: 'Posteromedial Ramp Lesion + Torn ACL',
      shortSubtitle:
        'Longitudinal meniscocapsular/meniscotibial separation behind the medial posterior horn paired with ACL rupture & posteromedial bone bruise.',
      definition:
        'Peripheral longitudinal tear (< 2.5 cm) of the posteromedial meniscocapsular junction and/or meniscotibial ligament behind the posterior horn of the medial meniscus, occurring in ~15–25% of ACL-deficient knees.',
      onImaging: [
        'Sagittal PD-FS: thin vertical fluid-bright linear cleft directly behind the posterior horn medial meniscus separating it from the posteromedial capsule.',
        'CRITICAL CLUE: Look for a posteromedial tibial plateau contrecoup bone bruise + ruptured ACL — triggers deliberate posteromedial ramp search!',
      ],
      whatItMeans:
        'Standard anterior arthroscopy frequently MISSES ramp lesions — alerting the surgeon prompts a trans-notch Gillquist posteromedial portal view and all-inside ramp repair during ACL reconstruction.',
      fragments: ['Posteromedial Ramp Capsule', 'Medial Posterior Horn', 'Ruptured ACL Stump'],
    },
    {
      id: 'Discoid-Lateral',
      pillLabel: 'Discoid',
      kicker: 'WATANABE COMPLETE · ≥ 3 BOWTIES',
      title: 'Complete Discoid Lateral Meniscus',
      shortSubtitle:
        'Thick, broad saucer-like lateral meniscus covering the entire lateral tibial plateau (> 20% tibial width).',
      definition:
        'Congenital developmental dysplasia (most commonly lateral, ~3–5% prevalence) replacing the sleek O-shaped lateral ring with a thick, broad fibrocartilaginous shield prone to intrasubstance degeneration, horizontal tearing, and snapping knee.',
      onImaging: [
        'Sagittal PD-FS (4–5 mm slices): ≥ 3 consecutive continuous "bowtie" slices bridging anterior to posterior horns.',
        'Coronal PD-FS: lateral meniscal transverse body width > 14–15 mm or > 20% of total tibial plateau width (compared directly against the slim C-shaped medial meniscus!).',
      ],
      whatItMeans:
        'Asymptomatic stable discoid menisci need no surgery; symptomatic torn or hypermobile Watanabe Type III (Wrisberg) variants undergo arthroscopic saucerization plus peripheral stabilization.',
      fragments: ['Complete Discoid Lateral Shield', 'Normal C-Shaped Medial Contrast'],
    },
  ],
};

export const MENISCUS_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  'knee-meniscus:Normal': {
    sequences: [
      {
        sequence: 'Sagittal PD-FS',
        appearance:
          'Crisp, homogeneously hypointense triangular anterior & posterior horns with sharp pointed inner free margins; normal medial posterior horn is noticeably taller/broader than the medial anterior horn, whereas lateral horns are symmetric in size.',
      },
      {
        sequence: 'Coronal PD-FS',
        appearance:
          'Sleek triangular mid-body wedges seated 100% flush along the medial and lateral tibial rims without radial extrusion (< 3 mm), paired with continuous low-signal posterior bony roots anchoring cleanly to the tibial spines.',
      },
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Classic en-face geometry: wide C-shaped medial meniscus vs tighter circular O-shaped lateral meniscus; intact transverse intermeniscal ligament linking the anterior horns anteriorly.',
      },
      {
        sequence: 'Sagittal / Coronal T1',
        appearance:
          'Preserved fatty marrow signal beneath both concave medial and gently convex lateral subchondral tibial plates; crisp low-signal double-bundle ACL and smooth arc-like PCL.',
      },
    ],
    measurements: [
      {
        metric: 'Two-Slice-Touch Rule',
        method: 'Evaluate definite linear/globular intrameniscal signal unambiguously contacting an articular surface on sagittal/coronal PD-FS.',
        cutoff: 'Must touch articular surface on ≥ 2 consecutive slices (or both planes) to call a tear (~95% PPV)',
      },
      {
        metric: 'Sagittal Bowtie Count',
        method: 'Count consecutive 4–5 mm peripheral sagittal slices showing continuous anterior-to-posterior body continuity.',
        cutoff: 'Normal = 2 consecutive slices (< 2 = absent bowtie / bucket-handle; ≥ 3 = discoid)',
      },
      {
        metric: 'Meniscal Extrusion Distance',
        method: 'Coronal mid-body PD-FS: horizontal distance from peripheral tibial plateau cortical rim (excluding osteophytes) to outer meniscal border.',
        cutoff: 'Normal < 3 mm (≥ 3 mm pathologic extrusion — screen root & radial integrity!)',
      },
    ],
    mimics: [
      {
        mimic: 'Transverse Intermeniscal Ligament',
        differentiator:
          'Runs between anterior horns of medial & lateral menisci; on sagittal slices near the anterior horn junction it mimics an oblique anterior horn tear — trace it continuously across the midline!',
      },
      {
        mimic: 'Ligaments of Humphry & Wrisberg (Meniscofemoral)',
        differentiator:
          'Attach from posterior horn lateral meniscus to medial femoral condyle anterior (Humphry) or posterior (Wrisberg) to PCL — trace their oblique course toward the PCL so they are never miscalled as a posterior lateral tear or loose body.',
      },
      {
        mimic: 'Popliteus Tendon Hiatus',
        differentiator:
          'Normal fluid-filled posterolateral synovial tunnel where the popliteus tendon crosses behind the posterior horn lateral meniscus; intact superior/inferior popliteomeniscal fascicles exclude a tear.',
      },
      {
        mimic: 'Meniscal Flounce & Magic-Angle Artifact',
        differentiator:
          'Flounce is a smooth physiologic S-shaped inner-edge ripple (usually in flexed/MCL-lax knees) with zero surface-contacting cleft; magic-angle intermediate signal at 55° to B0 fades on long-TE T2-FS.',
      },
    ],
    surgeonChecklist: [
      'Confirm intact medial C-shaped and lateral O-shaped meniscal geometry with zero surface-contacting linear cleft on ≥ 2 slices.',
      'Explicitly verify intact posterior medial and posterior lateral bony root attachments (< 9 mm root zone) and < 3 mm body extrusion.',
      'Document intact ACL, PCL, posteromedial meniscocapsular ramp junction, and normal popliteus hiatus fascicles.',
    ],
    synopticDictation:
      'MRI KNEE (MENISCAL & CRUCIATE BASELINE)\nMEDIAL MENISCUS: Normal C-shaped morphology with broader posterior horn, sharp triangular free margins, intact anterior/posterior bony roots, intact posteromedial meniscocapsular junction, and < 2 mm peripheral extrusion.\nLATERAL MENISCUS: Normal O-shaped morphology with two symmetric sagittal bowties, intact roots, and normal popliteus hiatus.\nCRUCIATES & CARTILAGE: Intact ACL and PCL; preserved medial and lateral tibiofemoral articular cartilage without subchondral marrow edema.\nIMPRESSION: Normal menisci and cruciate ligaments without tear or meniscal extrusion.',
  },

  'knee-meniscus:Bucket-Handle': {
    sequences: [
      {
        sequence: 'Sagittal PD-FS (Intercondylar Notch)',
        appearance:
          'Pathognomonic "Double PCL sign": thick low-signal displaced inner meniscal band lying parallel and directly anteroinferior to the native PCL inside the intercondylar notch (classic for MEDIAL bucket-handle because an intact ACL blocks a lateral handle from crossing in front of the PCL!).',
      },
      {
        sequence: 'Sagittal PD-FS (Peripheral & Anterior)',
        appearance:
          '"Absent Bowtie sign" (< 2 normal peripheral body bowties), diminutive truncated posterior horn, and "Double Anterior Horn / Flipped Meniscus sign" when the fragment flips anteriorly (anterior horn height > 6 mm or twin triangles).',
      },
      {
        sequence: 'Coronal PD-FS',
        appearance:
          'Tiny blunted peripheral medial meniscal remnant along the capsule paired with a large dark triangular "Fragment-in-Notch" mass wedged beneath the intercondylar roof beside the tibial spines.',
      },
      {
        sequence: 'Sagittal / Coronal T1',
        appearance:
          'Clearly outlines the displaced low-signal meniscal handle against bright intra-articular fat/effusion and checks subchondral femoral/tibial marrow for acute impaction edema.',
      },
    ],
    measurements: [
      {
        metric: 'Absent Bowtie Criterion',
        method: 'Count normal 4–5 mm sagittal body bowtie slices on the affected compartment.',
        cutoff: '< 2 consecutive bowties (0 or 1 bowtie) strongly predicts displaced bucket-handle tear',
      },
      {
        metric: 'Peripheral Rim Vascular Zone',
        method: 'Measure remaining peripheral capsular rim width on coronal/sagittal PD-FS to determine red-red vs red-white zone.',
        cutoff: '< 3 mm from capsule = red-red vascular zone (highest inside-out/all-inside repair healing rate)',
      },
      {
        metric: 'Anterior Horn Height (Flipped Sign)',
        method: 'Sagittal PD-FS height of apparent anterior horn when handle flips anteriorly.',
        cutoff: '> 6 mm tall or double-delta triangle confirms anteriorly flipped bucket-handle',
      },
    ],
    mimics: [
      {
        mimic: 'Prominent Ligament of Humphry / Wrisberg',
        differentiator:
          'Meniscofemoral ligaments are thinner, originate from the LATERAL posterior horn, and are accompanied by a normal 2-bowtie medial meniscus (no absent bowtie!).',
      },
      {
        mimic: 'Oblique Intercondylar Osteophyte or Loose Body',
        differentiator:
          'Bone/osteochondral fragments follow cortical/marrow signal on T1 and leave both menisci with normal bowtie counts and intact posterior horns.',
      },
      {
        mimic: 'Prior Partial Meniscectomy (Small Rim)',
        differentiator:
          'Post-meniscectomy yields a diminutive smooth rim WITHOUT a matching displaced dark fragment sitting inside the intercondylar notch.',
      },
    ],
    surgeonChecklist: [
      'Specify exact compartment (medial vs lateral) and displacement destination (intercondylar notch Double PCL vs anteriorly flipped Double Delta).',
      'Assess fragment tissue quality (crisp dark uniform fibrocartilage vs macerated/complex) and rim vascular zone (red-red vs red-white) to plan urgent reduction + inside-out/all-inside suture repair vs resection.',
      'Document ACL integrity (~40–50% of medial bucket-handle tears coexist with chronic ACL deficiency — repair fails without concurrent ACL reconstruction!).',
    ],
    synopticDictation:
      'MRI KNEE (BUCKET-HANDLE MENISCAL TEAR)\nMEDIAL MENISCUS: Extensive vertical longitudinal bucket-handle tear with central displacement of the inner meniscal fragment into the intercondylar notch parallel and anteroinferior to the PCL ("Double PCL sign"). Associated "Absent Bowtie sign" on peripheral sagittal slices with a diminutive 3–4 mm residual peripheral rim.\nLATERAL MENISCUS & CRUCIATES: Lateral meniscus intact; ACL and PCL intact (evaluate for chronic laxity).\nIMPRESSION: Displaced medial meniscal bucket-handle tear into the intercondylar notch ("Double PCL sign") — urgent orthopedic evaluation for arthroscopic reduction and meniscal preservation repair.',
  },

  'knee-meniscus:Root-Tear': {
    sequences: [
      {
        sequence: 'Sagittal PD-FS',
        appearance:
          'Pathognomonic "Ghost sign": abrupt disappearance of the normally dark posterior medial meniscal root directly medial to the PCL/tibial spine, replaced by bright synovial fluid across 1–2 slices, reappearing immediately laterally/medially.',
      },
      {
        sequence: 'Coronal PD-FS',
        appearance:
          'Vertical linear fluid-bright "Cleft / Truncation sign" severing the posterior horn root within 9 mm of its bony tibial insertion, paired with radial medial meniscal extrusion > 3 mm beyond the medial tibial margin and intense subchondral bone marrow edema beneath the medial femoral condyle & tibial plateau!',
      },
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Direct radial gap interrupting the continuous posterior root fibers inserting onto the posterior medial tibial spine footprint.',
      },
      {
        sequence: 'Coronal / Sagittal T1',
        appearance:
          'CRITICAL SCREEN: look for a thin curvilinear low-T1 subchondral insufficiency fracture line (SIFK / spontaneous osteonecrosis) in the weight-bearing medial femoral condyle or medial tibial plateau caused by sudden loss of hoop stress.',
      },
    ],
    measurements: [
      {
        metric: 'Root Zone Distance (LaPrade)',
        method: 'Measure distance from posterior medial tibial spine root attachment center to radial tear cleft on coronal/axial PD-FS.',
        cutoff: '≤ 9 mm from bony root insertion = true Meniscal Root Tear (LaPrade Types 1–5)',
      },
      {
        metric: 'Medial Meniscal Extrusion',
        method: 'Coronal mid-body slice: outer medial meniscal border to outer medial tibial plateau cortical edge (excluding osteophytes).',
        cutoff: '> 3 mm abnormal extrusion (strongly predicts complete root failure & rapid OA progression)',
      },
      {
        metric: 'Kellgren-Lawrence OA / Cartilage Grade',
        method: 'Correlate with weight-bearing standing AP/Rosenberg radiograph and MRI medial compartment cartilage.',
        cutoff: 'KL Grade 0–2 & preserved cartilage → surgical transtibial pullout repair candidate',
      },
    ],
    mimics: [
      {
        mimic: 'Magic-Angle Signal at Root Curve',
        differentiator:
          'Magic-angle shows faint intermediate intrasubstance signal on short-TE PD WITHOUT a sharp fluid-bright cleft on T2-FS, WITHOUT a Ghost sign, and WITHOUT > 3 mm extrusion.',
      },
      {
        mimic: 'Posterior Cruciate Ligament Tibial Insertion Overlap',
        differentiator:
          'Trace the medial posterior root directly onto the medial intercondylar spine slightly anterior and medial to the PCL fovea on sequential coronal and axial slices.',
      },
      {
        mimic: 'Degenerative Extrusion Without Complete Root Tear',
        differentiator:
          'Check for continuous dark root fibers anchoring to bone on coronal & axial planes; partial root fraying (LaPrade Type 1) preserves fiber continuity unlike complete Type 2 radial root avulsion.',
      },
    ],
    surgeonChecklist: [
      'Explicitly classify root tear distance from bony insertion (< 9 mm; LaPrade Type 2 complete radial vs Type 5 bony avulsion) and state exact mm of medial meniscal extrusion.',
      'CRITICAL CALL: Report presence or absence of subchondral insufficiency fracture (SIFK) and medial compartment Outerbridge cartilage grade (determines transtibial pullout root repair vs unloading/arthroplasty).',
      'Check for medial tibial plateau root-footprint marrow edema and varus malalignment on standing radiographs.',
    ],
    synopticDictation:
      'MRI KNEE (MEDIAL MENISCAL ROOT TEAR)\nMEDIAL MENISCUS: Complete radial tear of the posterior horn medial meniscal root located 4 mm from its bony tibial spine attachment (LaPrade Type 2), demonstrating a classic sagittal "Ghost sign", coronal vertical root cleft, and 5 mm radial medial meniscal extrusion.\nSUBCHONDRAL BONE & CARTILAGE: Moderate subchondral bone marrow edema at the posterior medial root footprint and weight-bearing medial compartment without discrete collapsed subchondral insufficiency fracture line.\nIMPRESSION: Complete posterior horn medial meniscal root tear with 5 mm radial extrusion (loss of circumferential hoop tension). Orthopedic consultation recommended for transtibial pullout root repair evaluation.',
  },

  'knee-meniscus:Radial-Tear': {
    sequences: [
      {
        sequence: 'Coronal & Sagittal PD-FS',
        appearance:
          '"Marching Cleft sign": linear bright fluid cleft perpendicular to the long axis of the meniscus that marches progressively across sequential slices, accompanied by a "Truncated Triangle" (blunted inner tip) or full "Ghost meniscus" on the slice directly in-plane with the tear.',
      },
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Clean V-shaped radial fissure slicing perpendicularly from the inner free margin across circumferential hoop collagen fibers toward the peripheral capsular rim.',
      },
      {
        sequence: 'Coronal PD-FS (Extrusion Check)',
        appearance:
          'Full-thickness (> 90–100%) radial tears frequently cause secondary meniscal extrusion (> 3 mm) and focal subchondral marrow stress edema in the affected compartment due to hoop-stress collapse.',
      },
      {
        sequence: 'Sagittal / Coronal T1',
        appearance:
          'Evaluates adjacent subchondral plate integrity and excludes subchondral stress fracture from focal overload beneath the gaping radial cleft.',
      },
    ],
    measurements: [
      {
        metric: 'Radial Tear Depth %',
        method: 'Measure cleft length from inner free edge divided by total meniscal width at tear site on axial/coronal PD-FS.',
        cutoff: '< 50% (white-white inner edge) vs > 75–100% full-thickness (complete hoop-fiber disruption!)',
      },
      {
        metric: 'Cleft Gap Width',
        method: 'Measure separation between anterior and posterior cut leaflets on axial/sagittal PD-FS.',
        cutoff: 'Gaping > 3–4 mm indicates retracted circumferential fibers and loss of hoop tension',
      },
      {
        metric: 'Secondary Extrusion',
        method: 'Coronal mid-body slice beyond tibial cortical margin.',
        cutoff: '> 3 mm extrusion confirms biomechanically complete hoop disruption',
      },
    ],
    mimics: [
      {
        mimic: 'Prior Partial Meniscectomy',
        differentiator:
          'Postoperative inner rim is smoothly truncated across a broad segment WITHOUT a sharp vertical fluid cleft marching across consecutive slices.',
      },
      {
        mimic: 'Oblique Parrot-Beak Flap Tear',
        differentiator:
          'Pure radial tear runs straight perpendicular to the meniscal long axis; a parrot-beak starts radially at the free edge and curves longitudinally into a mobile flap.',
      },
      {
        mimic: 'Meniscal Root Tear',
        differentiator:
          'A radial tear located ≤ 9 mm from the bony tibial insertion is specifically classified as a Meniscal Root Tear (different surgical repair technique: transtibial pullout vs side-to-side/tie-grip repair).',
      },
    ],
    surgeonChecklist: [
      'Specify exact location (body vs posterior-body junction), compartment (lateral vs medial), and radial depth % (< 50% vs full-thickness 100%).',
      'Highlight hoop-fiber status: full-thickness radial tears in young/active patients are repaired (side-to-side / cross-stitch / transtibial augmentation) to preserve hoop function rather than resected!',
      'Report secondary meniscal extrusion (mm) and adjacent femoral/tibial cartilage status.',
    ],
    synopticDictation:
      'MRI KNEE (FULL-THICKNESS RADIAL MENISCAL TEAR)\nLATERAL MENISCUS: Full-thickness (100% depth) radial tear of the lateral meniscal body extending from the inner free edge to the peripheral capsular junction, manifesting as a sagittal "Marching Cleft" and "Truncated Triangle" sign with 4 mm gapping between anterior and posterior leaflets.\nMEDIAL MENISCUS & CRUCIATES: Medial meniscus intact; ACL and PCL intact; mild focal subchondral stress edema beneath the lateral mid-body.\nIMPRESSION: Complete full-thickness radial tear of the lateral meniscal body with disruption of circumferential hoop fibers. Consider arthroscopic meniscal repair (side-to-side / tie-grip construct) to restore hoop tension.',
  },

  'knee-meniscus:Horizontal-Cleavage': {
    sequences: [
      {
        sequence: 'Coronal & Sagittal PD-FS',
        appearance:
          'Bright linear fluid cleft coursing HORIZONTALLY parallel to the tibial plateau, splitting the triangular meniscal wedge into superior and inferior "fish-mouth" leaflets contacting the inferior, superior, or inner free articular surface.',
      },
      {
        sequence: 'Axial & Coronal T2-FS / PD-FS',
        appearance:
          'Fluid-bright, sharply marginated, often multilocular Parameniscal Ganglion Cyst directly contiguous with the peripheral meniscocapsular end of the horizontal cleavage tear (classic one-way valve fluid extrusion!).',
      },
      {
        sequence: 'Sagittal / Coronal T1',
        appearance:
          'Parameniscal cyst appears homogeneously T1-hypointense (or slightly T1-hyperintense if proteinaceous) without solid internal nodular enhancement; check for rare pressure erosion on adjacent cortical bone.',
      },
      {
        sequence: 'Standing Knee X-Ray',
        appearance:
          'Correlate for underlying degenerative joint space narrowing or chondrocalcinosis (which can mimic linear horizontal signal on MRI!).',
      },
    ],
    measurements: [
      {
        metric: 'Two-Slice-Touch & Surface Contact',
        method: 'Verify horizontal bright line unequivocally breaks through superior, inferior, or free-edge articular surface on ≥ 2 slices (not purely Grade 2 mucoid degeneration).',
        cutoff: 'Surface contact on ≥ 2 slices = true Horizontal Cleavage Tear (vs intrasubstance mucoid degeneration)',
      },
      {
        metric: 'Parameniscal Cyst Dimensions',
        method: 'Measure AP × CC × transverse size (mm) and trace neck directly back into the horizontal tear plane.',
        cutoff: 'Report exact cm/mm size and mass effect on collateral ligament / pes anserinus / peroneal nerve',
      },
    ],
    mimics: [
      {
        mimic: 'Grade 2 Intrasubstance Mucoid Degeneration',
        differentiator:
          'Horizontal linear signal stays strictly INSIDE the meniscal substance without breaching the superior, inferior, or inner articular surface — does NOT represent a true tear.',
      },
      {
        mimic: 'Chondrocalcinosis (CPPD)',
        differentiator:
          'Intrameniscal calcium pyrophosphate crystals create bright/intermediate T1/PD signal mimicking a horizontal tear — always correlate with knee radiographs!',
      },
      {
        mimic: 'MCL Bursa / Pes Anserinus Bursa / Synovial Ganglion',
        differentiator:
          'True parameniscal cyst demonstrates a direct fluid neck tracking horizontally into a meniscal cleavage tear at the joint line.',
      },
    ],
    surgeonChecklist: [
      'Explicitly link the parameniscal cyst to its feeding horizontal meniscal tear — surgeons must arthroscopically decompress the cyst THROUGH the cleavage tear (isolated open cyst excision has a high recurrence rate!).',
      'Identify any unstable flipped superior or inferior leaflet fragment tucked into the superior or inferior meniscal gutter.',
      'Specify preservation vs single-leaflet resection (retaining the intact leaflet preserves hoop stress and lowers contact pressure compared to dual-leaflet meniscectomy!).',
    ],
    synopticDictation:
      'MRI KNEE (HORIZONTAL CLEAVAGE TEAR & PARAMENISCAL CYST)\nMEDIAL MENISCUS: Horizontal cleavage tear involving the posterior horn and body of the medial meniscus dividing it into superior and inferior leaflets with articular surface extension ("fish-mouth" morphology). Extending directly from the posteromedial meniscocapsular margin along the cleavage plane is a 16 × 12 × 14 mm multilocular fluid-bright parameniscal ganglion cyst.\nLATERAL MENISCUS & CRUCIATES: Lateral meniscus, ACL, and PCL intact.\nIMPRESSION: Medial meniscal horizontal cleavage tear with communicating 1.6 cm posteromedial parameniscal ganglion cyst. Recommend arthroscopic decompression through the horizontal cleavage plane with leaflet preservation/repair as feasible.',
  },

  'knee-meniscus:Parrot-Beak': {
    sequences: [
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Signature curved, beak-shaped oblique tear entering radially at the inner free margin of the lateral body/posterior-body junction and sweeping longitudinally to isolate a pointed mobile flap.',
      },
      {
        sequence: 'Coronal PD-FS',
        appearance:
          'Blunted/truncated inner meniscal edge with the displaced oblique flap peeling superiorly into the notch or tucking into the inferior meniscotibial recess ("flipped flap").',
      },
      {
        sequence: 'Sagittal PD-FS',
        appearance:
          'Obliquely marching cleft that shifts both radially and circumferentially across sequential slices — carefully inspect the intercondylar notch and posterolateral recess so a displaced flap is never missed!',
      },
      {
        sequence: 'Coronal / Sagittal T1',
        appearance:
          'Assesses adjacent lateral femoral condyle and tibial plateau cartilage for focal mechanical scuffing/abrasion caused by the unstable catching flap.',
      },
    ],
    measurements: [
      {
        metric: 'Flap Length & Zone',
        method: 'Measure curved flap length and radial depth from inner free edge on axial + coronal PD-FS.',
        cutoff: 'Inner white-white zone (< 50% width) → targeted partial meniscectomy; red-white extension → consider repair',
      },
      {
        metric: 'Flap Displacement Location',
        method: 'Track detached tip across notch, superior gutter, and inferior tibial gutter.',
        cutoff: 'Document exact displaced recess so surgeon retrieves hidden tucked flaps!',
      },
    ],
    mimics: [
      {
        mimic: 'Pure Radial Tear',
        differentiator:
          'Pure radial tear cuts straight toward the capsule without a longitudinal curving component or a mobile pointed beak-shaped flap.',
      },
      {
        mimic: 'Meniscal Flounce',
        differentiator:
          'Physiologic S-shaped ripple along an INTACT inner free margin without a linear surface-contacting cleft or displaced tissue fragment.',
      },
      {
        mimic: 'Loose Osteochondral Body',
        differentiator:
          'Parrot-beak flap remains continuously tethered at its base to the meniscal body and shows uniform low fibrocartilage signal with a matching inner-margin donor truncation.',
      },
    ],
    surgeonChecklist: [
      'Describe exact flap orientation and displacement location (central notch vs superior femoral gutter vs inferior tibial recess — inferiorly tucked flaps are notorious arthroscopic blind spots!).',
      'Specify vascular zone (predominantly avascular white-white inner third vs red-white periphery) to guide conservative smoothing partial meniscectomy vs suture repair.',
      'Document focal chondral wear directly opposite the catching flap.',
    ],
    synopticDictation:
      'MRI KNEE (OBLIQUE PARROT-BEAK MENISCAL TEAR)\nLATERAL MENISCUS: Oblique radial-to-longitudinal ("parrot-beak") tear at the inner free margin of the lateral meniscal body/posterior-body junction with a 9 mm pointed fibrocartilaginous flap peeling superiorly and centrally toward the intercondylar notch. Outer peripheral rim remains intact.\nMEDIAL MENISCUS & CRUCIATES: Medial meniscus, ACL, and PCL intact; mild focal chondral fibrillation of the adjacent lateral femoral condyle.\nIMPRESSION: Unstable oblique parrot-beak flap tear of the lateral meniscal body with central flap displacement — correlates with mechanical catching symptoms.',
  },

  'knee-meniscus:Ramp-Lesion': {
    sequences: [
      {
        sequence: 'Sagittal PD-FS (Posteromedial Margin)',
        appearance:
          'Pathognomonic thin vertical/oblique fluid-bright linear cleft directly behind the posterior horn of the medial meniscus, cleanly separating the peripheral red-red meniscal margin from the posteromedial capsule and/or meniscotibial ligament!',
      },
      {
        sequence: 'Sagittal & Coronal PD-FS (Bone Bruise Clue)',
        appearance:
          'CRITICAL SECONDARY CLUE: Focal posteromedial tibial plateau contrecoup bone marrow edema right beneath the posterior horn medial meniscus — present in > 65–70% of Ramp lesions and paired with a complete ACL rupture (pivot-shift lateral femoral condyle + posterolateral tibia bone bruises)!',
      },
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Fluid tracking posteromedially along the meniscocapsular junction behind the medial posterior horn without central bucket-handle displacement.',
      },
      {
        sequence: 'Knee Extension Caveat',
        appearance:
          'Because routine knee MRI is performed in near-full extension, the posteromedial capsule is taut and can partially close the cleft — ANY thin vertical linear fluid or irregular posteromedial capsular thickening behind the posterior horn in an ACL-torn knee warrants high suspicion!',
      },
    ],
    measurements: [
      {
        metric: 'Ramp Longitudinal Length',
        method: 'Measure mediolateral extent of posteromedial meniscocapsular separation on sequential sagittal/axial PD-FS slices.',
        cutoff: 'Classic Ramp = peripheral posteromedial separation < 2.5 cm (Thaunat Types 1–5)',
      },
      {
        metric: 'Cleft Width & Fluid Signal',
        method: 'Sagittal PD-FS directly posterior to medial posterior horn.',
        cutoff: 'Complete fluid-filling vertical cleft (> 1–2 mm) at meniscocapsular/meniscotibial junction confirms Ramp lesion',
      },
      {
        metric: 'ACL & Pivot-Shift Screen',
        method: 'Mandatory correlation of ACL continuity and posteromedial tibial plateau bone bruise.',
        cutoff: 'ACL tear + posteromedial tibial bruise → actively inspect posteromedial ramp on every case!',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Semimembranosus Bursa / Posterior Capsule Recess',
        differentiator:
          'Normal synovial recess stays strictly superior or extra-articular around the semimembranosus tendon; a Ramp cleft interposes cleanly BETWEEN the posterior horn margin and the posteromedial capsule/meniscotibial attachment.',
      },
      {
        mimic: 'Standard Peripheral Longitudinal Tear (> 3 mm inside meniscus)',
        differentiator:
          'True Ramp lesion sits strictly at the extreme posteromedial meniscocapsular / meniscotibial junction (red-red capsular zone) and is hidden from standard anterior arthroscopic portals.',
      },
      {
        mimic: 'Posterior Medial Meniscal Root Tear',
        differentiator:
          'Root tears occur medially right at the tibial spine (< 9 mm) with > 3 mm extrusion; Ramp lesions occur further peripherally along the posteromedial capsular wall without > 3 mm extrusion.',
      },
    ],
    surgeonChecklist: [
      'CRITICAL SURGICAL ALERT: Standard anterior arthroscopic viewing misses up to 40% of Ramp lesions — explicitly call out "Posteromedial Ramp Lesion" so the surgeon performs a trans-notch Gillquist posteromedial portal inspection!',
      'State Thaunat subtype (Type 1 meniscocapsular, Type 3 hidden meniscotibial, Type 4 complete red-red longitudinal, Type 5 double tear) and concurrent ACL rupture status.',
      'Repairing unstable Ramp lesions during ACL reconstruction restores anteroposterior & rotatory stability and protects the ACL graft from excessive strain!',
    ],
    synopticDictation:
      'MRI KNEE (POSTEROMEDIAL RAMP LESION & ACL RUPTURE)\nACL: Complete full-thickness mid-substance rupture of the anterior cruciate ligament with an anteriorly flopped lax tibial stump and classic pivot-shift lateral bone contusions.\nMEDIAL MENISCUS (RAMP): Vertical fluid-bright linear separation at the posteromedial meniscocapsular and meniscotibial junction directly behind the posterior horn of the medial meniscus (Ramp lesion), accompanied by a characteristic posteromedial tibial plateau contrecoup bone bruise.\nLATERAL MENISCUS & PCL: Lateral meniscus and PCL intact.\nIMPRESSION: Complete ACL rupture with associated posteromedial meniscocapsular Ramp lesion. CRITICAL SURGICAL NOTE: Recommend trans-notch posteromedial arthroscopic inspection (Gillquist view) and all-inside Ramp repair at the time of ACL reconstruction.',
  },

  'knee-meniscus:Discoid-Lateral': {
    sequences: [
      {
        sequence: 'Sagittal PD-FS (4–5 mm Slices)',
        appearance:
          'Pathognomonic ≥ 3 consecutive "bowtie" slices: continuous thick dark fibrocartilage bridging seamlessly from anterior horn to posterior horn across 3 or more sequential 4–5 mm sagittal slices (vs normal 2 bowties!).',
      },
      {
        sequence: 'Coronal PD-FS',
        appearance:
          'Broad, thick saucer/shield-like lateral meniscal slab extending centrally all the way to the lateral intercondylar tibial spine — contrasting starkly against the normal slim triangular C-shaped medial meniscus across the notch!',
      },
      {
        sequence: 'Axial PD-FS',
        appearance:
          'Complete fibrocartilaginous disc covering the entire lateral tibial plateau with zero central fenestration (Watanabe Type I Complete) or > 80% coverage (Type II Incomplete); screen carefully for superimposed horizontal/complex intrasubstance tears.',
      },
      {
        sequence: 'AP Knee Radiograph (Secondary Bone Signs)',
        appearance:
          'Classic chronic osseous remodeling: widened lateral joint space, flattened/squared lateral femoral condyle, cupped/sloped lateral tibial plateau, and hypoplastic lateral tibial spine.',
      },
    ],
    measurements: [
      {
        metric: 'Sagittal Bowtie Rule',
        method: 'Count consecutive 4–5 mm sagittal slices demonstrating continuous anterior-posterior meniscal continuity.',
        cutoff: '≥ 3 consecutive bowties = Discoid Meniscus (95%+ specificity)',
      },
      {
        metric: 'Coronal Transverse Width & % Tibial Width',
        method: 'Coronal mid-body slice: measure transverse width of lateral meniscus and ratio to total tibial plateau width.',
        cutoff: '> 14–15 mm absolute width OR > 20% of total tibial plateau width (or ratio of minimal width to max tibial width > 0.20)',
      },
      {
        metric: 'Watanabe Peripheral Stability Check',
        method: 'Inspect posterolateral meniscocapsular / meniscotibial attachments (popliteomeniscal fascicles) on sagittal & coronal PD-FS.',
        cutoff: 'Absent posterior coronary/meniscotibial ligament (only Wrisberg attachment) = hypermobile Watanabe Type III ("Snapping Knee")',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Lateral Meniscus on Thick Slices (> 5 mm)',
        differentiator:
          'Verify slice thickness! The ≥ 3 bowtie rule applies specifically to standard 4–5 mm sagittal slices — always corroborate with coronal transverse width (> 14–15 mm / > 20% tibial width).',
      },
      {
        mimic: 'Displaced Bucket-Handle Tear Mimicking Thick Body',
        differentiator:
          'Bucket-handle tear shows an ABSENT bowtie (< 2 slices) peripherally with a separate displaced notch fragment, whereas a discoid meniscus shows ≥ 3 continuous bowties and broad continuous coronal coverage.',
      },
      {
        mimic: 'Intrasubstance Degeneration vs True Tear Inside Discoid',
        differentiator:
          'Thick discoid menisci frequently harbor benign central mucoid degeneration; apply the two-slice-touch rule strictly to confirm true articular surface-breaking horizontal or complex tears.',
      },
    ],
    surgeonChecklist: [
      'Classify Watanabe type: Complete (Type I), Incomplete (Type II), or hypermobile Wrisberg variant lacking posterior tibial attachments (Type III — requires peripheral capsular stabilization!).',
      'Explicitly state presence/absence of a superimposed horizontal or complex tear and any peripheral rim detachment/shift (determines conservative management vs arthroscopic saucerization + peripheral repair).',
      'Note secondary lateral femoral condyle squaring or osteochondritis dissecans (higher incidence with discoid lateral menisci in pediatric/adolescent knees!).',
    ],
    synopticDictation:
      'MRI KNEE (COMPLETE DISCOID LATERAL MENISCUS)\nLATERAL MENISCUS: Complete discoid lateral meniscus (Watanabe Type I) covering the entire lateral tibial plateau, demonstrating 4 consecutive continuous sagittal bowties (4 mm slices) and a coronal transverse body width of 21 mm (> 28% of tibial plateau width). Mild central intrasubstance mucoid signal without displaced articular-surface-breaking tear; posterior meniscotibial attachments appear intact (excludes Watanabe Type III hypermobile Wrisberg variant).\nMEDIAL MENISCUS & CRUCIATES: Normal C-shaped medial meniscus; intact ACL and PCL.\nIMPRESSION: Complete Watanabe Type I discoid lateral meniscus without displaced tear. Correlate clinically for mechanical snapping or pain (arthroscopic saucerization reserved for symptomatic/torn cases).',
  },
};
