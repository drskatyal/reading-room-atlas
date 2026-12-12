import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const WRIST_STUDIO_DEF: Studio3DDefinition = {
  id: 'wrist-tfcc',
  organSystem: 'msk',
  modalities: ['MRI', 'X-Ray', 'CT'],
  regionBadge: '3D WRIST STUDIO · CARPUS & TFCC',
  titlePrefix: 'Wrist ',
  titleItalic: 'Scaphoid, SLIL & TFCC 3D',
  tagline:
    'Sculpted Distal Forearm, Carpal Row, Flush TFCC & SLIL animating Palmer 1B/1A/2C, DISI Terry Thomas, Scaphoid Waist AVN & Spilled Teacup',
  displacedLabel: 'Pathology / Stress',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Radiograph',
  realCaseImage: '/guide/wrist/cor-tfcc.png',
  realCaseTitle: 'Clinical Wrist MRI Correlation · Coronal PD-FS TFCC & Carpal Row',
  audioUrl: '/audio/wrist/slide-01.mp3',
  cameras: [
    { id: 'pa', label: 'PA Coronal', pos: [0.05, 0.25, 5.4], target: [0, 0.12, 0] },
    { id: 'lat', label: 'Lateral DISI/Teacup', pos: [-5.2, 0.18, 0.25], target: [0, 0.15, 0] },
    { id: 'dorsal', label: 'Dorsal SLIL', pos: [-0.25, 0.35, -5.2], target: [0, 0.15, 0] },
    { id: 'above', label: 'Axial DRUJ', pos: [0.22, 5.0, 1.35], target: [0, 0.1, 0] },
  ],
  classification: {
    whyUsed:
      'Integrates Palmer TFCC grading (traumatic 1A–1D vs degenerative ulnar impaction 2A–2E), carpal instability angles (SLIL/DISI), scaphoid fracture vascularity (retrograde AVN risk), and Mayfield perilunate staging directly into surgical decision-making.',
    gradedOn:
      'TFCC deep foveal vs central avascular disc integrity, ulnar variance, scapholunate gap (> 3 mm) & angles (SL > 60°, RL > 15°), scaphoid step-off (> 1 mm), and coaxial capitate-lunate-radius alignment.',
    readingIt:
      'Always evaluate three things on every wrist study: Gilula’s 3 smooth carpal arcs on PA, strict coaxial radius-lunate-capitate alignment on true Lateral, and the deep ulnar foveal lamina of the TFCC on high-resolution coronal PD-FS/GRE.',
    pitfalls:
      'Never mistake the normal fluid-filled prestyloid recess for a Palmer 1B foveal tear, never confuse focal proximal-ulnar lunate impaction edema (2C) with diffuse Kienbock lunate AVN, and never miss a volar Spilled Teacup lunate dislocation on a busy trauma lateral.',
  },
  dictationTemplate:
    'MRI WRIST (TFCC & CARPAL LIGAMENTS)\nALIGNMENT & ULNAR VARIANCE: Neutral ulnar variance; intact Gilula carpal arcs and coaxial capitate-lunate-radius alignment.\nTFCC: Complete detachment of the deep foveal lamina from the ulnar fovea (Palmer Class 1B) with focal foveal marrow edema; peripheral DRUJ instability risk.\nINTEROSSEOUS LIGAMENTS: Intact dorsal, membranous, and volar scapholunate ligament (SL gap < 2 mm); intact lunotriquetral ligament.\nOSSEOUS: No scaphoid waist fracture or proximal pole osteonecrosis.\nIMPRESSION: Palmer Class 1B peripheral ulnar-sided TFCC foveal avulsion; evaluate clinically for DRUJ instability and arthroscopic foveal transosseous repair.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · INTACT WRIST COMPLEX',
      title: 'Normal Carpus, SLIL & TFCC',
      shortSubtitle:
        'Neutral ulnar variance, intact horseshoe SLIL (< 2 mm gap), intact foveal + styloid TFCC laminae, and coaxial C-L-R alignment.',
      definition:
        'Normal distal radioulnar, radiocarpal, and midcarpal osteology with neutral ulnar variance, continuous Gilula arcs, thick dorsal SLIL band, and biconcave TFCC anchored securely to both the ulnar fovea and ulnar styloid.',
      onImaging: [
        'PA: Smooth Gilula arcs I–III, neutral ulnar variance, and scapholunate interval < 2 mm.',
        'Lateral: Coaxial distal radius, lunate, and capitate (RL angle 0° ± 10°, SL angle 30°–60°).',
        'Coronal PD-FS: Low-signal biconcave TFCC disc bifurcating cleanly into dark deep foveal and superficial styloid laminae.',
      ],
      whatItMeans:
        'Baseline anatomical reference — switch to Dorsal SLIL to compare the thick dorsal SLIL band against the thin volar band, or isolate TFCC in Axial DRUJ view.',
      fragments: [
        'Distal Radius & Ulna',
        'TFCC (Foveal + Styloid)',
        'Scaphoid, Lunate, Triquetrum',
        'Intact SLIL & Capitate',
      ],
    },
    {
      id: 'TFCC-1B',
      pillLabel: 'TFCC 1B',
      kicker: 'PALMER 1B · DRUJ INSTABILITY',
      title: 'Ulnar Foveal Avulsion (Palmer 1B)',
      shortSubtitle:
        'Peripheral ulnar-sided TFCC tear detaching the deep foveal lamina (± ulnar styloid base avulsion) — vascularized and repairable.',
      definition:
        'Traumatic peripheral avulsion of the ulnar-sided TFCC from the ulnar fovea (Atzei Class 2/3) with or without a basal ulnar styloid fracture, destabilizing the distal radioulnar joint (DRUJ).',
      onImaging: [
        'Coronal PD-FS / GRE: Fluid-bright cleft cleanly undercutting the deep foveal lamina off the ulnar fovea with marrow edema at the foveal pit.',
        'Evaluate for basal ulnar styloid fracture (basilar fracture predicts foveal avulsion and DRUJ instability).',
        'Axial DRUJ slices: Check dorsal or volar ulnar head subluxation relative to the sigmoid notch.',
      ],
      whatItMeans:
        'Because the ulnar periphery is richly vascularized, Palmer 1B foveal avulsions are prime candidates for arthroscopic transosseous foveal repair to restore DRUJ stability.',
      fragments: [
        'Distal Ulna (Bare Fovea)',
        'Avulsed Deep Foveal Lamina',
        'Ulnar Styloid Base Avulsion',
      ],
    },
    {
      id: 'TFCC-1A',
      pillLabel: 'TFCC 1A',
      kicker: 'PALMER 1A · AVASCULAR CENTRAL SLIT',
      title: 'Central Slit Perforation (Palmer 1A)',
      shortSubtitle:
        'Crisp sagittal slit perforation ~2 mm ulnar to the radial sigmoid notch while the deep foveal DRUJ anchor stays intact.',
      definition:
        'Traumatic full-thickness vertical slit tear in the thin, avascular central articular disc located 1–2 mm ulnar to its hyaline cartilage attachment on the distal radial sigmoid notch.',
      onImaging: [
        'Coronal PD-FS / MRA: Sharp vertical fluid/contrast cleft crossing the radial-central disc just ulnar to the sigmoid notch.',
        'Crucial stability check: Both deep foveal lamina and dorsal/volar radioulnar ligaments remain 100% intact (stable DRUJ!).',
        'Radiocarpal arthrogram contrast leaks freely into the DRUJ through the central slit.',
      ],
      whatItMeans:
        'Mechanically stable DRUJ in an avascular zone — does not heal with suture repair; treated conservatively or with arthroscopic flap debridement if mechanical catching persists.',
      fragments: [
        'TFCC Disc (Radial Slit)',
        'Intact Foveal Anchor',
        'Distal Radius Sigmoid Notch',
      ],
    },
    {
      id: 'TFCC-2C',
      pillLabel: 'TFCC 2C',
      dividerAfter: true,
      kicker: 'PALMER 2C · ULNAR IMPACTION SYNDROME',
      title: 'Ulnar Impaction & Central Wear',
      shortSubtitle:
        'Positive ulnar variance (+3 mm) impinging through a central degenerative TFCC perforation into the proximal ulnar lunate & triquetrum.',
      definition:
        'Chronic ulnocarpal abutment caused by positive ulnar variance, producing progressive central TFCC thinning/perforation (Palmer 2C), chondromalacia, and opposing subchondral marrow edema/cysts in the ulnar dome, proximal ulnar lunate, and radial triquetrum.',
      onImaging: [
        'PA Radiograph (neutral pronation-supination): Positive ulnar variance (> 2 mm) with subchondral sclerosis/cysts at the proximal ulnar lunate.',
        'Coronal PD-FS / T1: Wide central degenerative TFCC perforation directly above the ulnar head + bright subchondral edema / dark T1 cysts on the proximal ulnar lunate & proximal radial triquetrum.',
        'Check lunotriquetral ligament (tear upgrades Palmer 2C → 2D) and ulnocarpal OA (2E).',
      ],
      whatItMeans:
        'Structural mechanical overload — refractory symptoms require arthroscopic wafer resection or formal ulnar shortening osteotomy rather than isolated TFCC debridement.',
      fragments: [
        'Positive-Variance Ulna (+3 mm)',
        'Degenerative Central Perforation',
        'Lunate & Triquetrum Impaction Edema',
      ],
    },
    {
      id: 'SLIL-DISI',
      pillLabel: 'SLIL / DISI',
      kicker: 'CARPAL INSTABILITY · TERRY THOMAS SIGN',
      title: 'Complete SLIL Rupture & DISI',
      shortSubtitle:
        'Complete dorsal + membranous SLIL rupture widening the SL gap (> 3 mm), flexing the scaphoid volarly, and tilting the lunate dorsally.',
      definition:
        'Complete tear of the biomechanically primary dorsal band and membranous scapholunate interosseous ligament, dissociating scaphoid and lunate into static Dorsal Intercalated Segment Instability (DISI).',
      onImaging: [
        'PA Radiograph / Coronal MRI: Widened scapholunate gap > 3 mm ("Terry Thomas sign") + foreshortened volar-flexed scaphoid ("Signet Ring sign").',
        'Lateral View: Lunate tilts dorsally (radiolunate angle > 15°) while scaphoid flexes volarly → scapholunate angle > 60° (often > 70°–80°).',
        'Axial / Dorsal MRI: Complete disruption of the thick dorsal SLIL fibers with fluid crossing the scapholunate interval.',
      ],
      whatItMeans:
        'Untreated static DISI progresses predictably to SLAC (Scapholunate Advanced Collapse) wrist osteoarthritis — acute tears warrant direct dorsal SLIL repair/reconstruction.',
      fragments: [
        'Torn SLIL Stumps (Dorsal + Membranous)',
        'Volar-Flexed Scaphoid',
        'Dorsally Tilted Lunate (DISI)',
      ],
    },
    {
      id: 'Scaphoid-Waist',
      pillLabel: 'Scaphoid',
      kicker: 'OBLIQUE WAIST FRACTURE · AVN RISK',
      title: 'Scaphoid Waist Fracture & AVN Risk',
      shortSubtitle:
        'Displaced oblique scaphoid waist fracture disrupting retrograde dorsal carpal branch perfusion to the proximal pole.',
      definition:
        'Oblique fracture through the scaphoid waist (~65–70% of scaphoid fractures), interrupting the retrograde intraosseous blood supply entering via the dorsal ridge and placing the proximal pole at high risk for osteonecrosis and nonunion.',
      onImaging: [
        'CT / X-Ray: Measure cortical step-off (> 1 mm = unstable), comminution, and lateral intrascaphoid angle (> 35° = humpback flexion deformity).',
        'Coronal T1 MRI: Sharp dark linear fracture line across the waist; diffuse homogeneous T1 hypointensity of the proximal pole signals AVN risk/ischemia.',
        'Dynamic contrast-enhanced T1-FS: Absent proximal pole marrow enhancement predicts nonunion requiring vascularized bone graft.',
      ],
      whatItMeans:
        'Displacement > 1 mm, humpback deformity, or proximal pole involvement warrants headless compression screw fixation (± vascularized distal radial bone graft if AVN develops).',
      fragments: [
        'Proximal Pole (AVN Risk)',
        'Distal Pole & Tubercle',
        'Exposed Trabecular Waist Plane',
      ],
    },
    {
      id: 'Perilunate',
      pillLabel: 'Perilunate',
      kicker: 'MAYFIELD III / IV · TRAUMA EMERGENCY',
      title: 'Perilunate / Lunate Dislocation',
      shortSubtitle:
        'High-energy progressive lesser-arc ligament disruption culminating in volar "Spilled Teacup" lunate dislocation and proximal capitate drop.',
      definition:
        'Mayfield Stage III–IV high-energy carpal dislocation cascading from SLIL (I) → Capitolunate (II) → Lunotriquetral (III) → complete volar extrusion of the lunate into the carpal tunnel (Stage IV).',
      onImaging: [
        'Lateral Radiograph (Diagnostic Clincher): Lunate dislocates and tilts ~75°–90° VOLARLY out of the lunate fossa ("Spilled Teacup sign") while the capitate drops proximally toward the radius!',
        'PA Radiograph: Broken Gilula arcs I & II with an overlapping triangular "Piece of Pie" lunate silhouette.',
        'Urgent Clinical Check: Volarly extruded lunate compresses the median nerve inside the carpal tunnel (acute carpal tunnel syndrome).',
      ],
      whatItMeans:
        'Orthopedic emergency — requires urgent closed reduction followed by open ligament reconstruction/pinning and carpal tunnel release if median neuropathy is present.',
      fragments: [
        'Volar Lunate ("Spilled Teacup")',
        'Proximally Dropped Capitate',
        'Disrupted SLIL & Lesser Arc',
      ],
    },
  ],
};

export const WRIST_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  'wrist-tfcc:Normal': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Uniformly bright fatty marrow across the scaphoid (including proximal pole), lunate, triquetrum, and distal radius/ulna; neutral ulnar variance with smooth cortical margins and no occult fracture line.',
      },
      {
        sequence: 'Coronal PD-FS / GRE',
        appearance:
          'Hypointense biconcave TFCC central disc spanning smoothly from the radial sigmoid notch cartilage to bifurcate cleanly into two distinct dark ulnar bands: the deep foveal lamina (into ulnar fovea) and superficial styloid lamina. Intact low-signal horseshoe SLIL bridging scaphoid & lunate.',
      },
      {
        sequence: 'Axial PD-FS DRUJ',
        appearance:
          'Smoothly centered cylindrical ulnar head inside the concave radial sigmoid notch; taut dorsal and volar radioulnar ligaments (DRUL/VRUL); thick dark dorsal SLIL band clearly stouter than the volar SLIL band.',
      },
      {
        sequence: 'PA / Lateral Radiographs',
        appearance:
          'Three smooth unbroken Gilula carpal arcs on PA with SL interval < 2 mm and neutral ulnar variance; strict coaxial radius–lunate–capitate alignment on true lateral (RL angle 0° ± 10°, SL angle 30°–60°).',
      },
    ],
    measurements: [
      {
        metric: 'Scapholunate (SL) Interval',
        method: 'PA radiograph (neutral or clenched-fist) or mid-coronal MRI measured at the midpoint of opposing scaphoid and lunate flat articular facets.',
        cutoff: 'Normal < 2 mm · Borderline 2–3 mm · Abnormal > 3 mm (Terry Thomas)',
      },
      {
        metric: 'Scapholunate (SL) & Radiolunate (RL) Angles',
        method: 'True lateral radiograph: tangents to scaphoid volar cortex, lunate mid-axis perpendicular to horns, and radial shaft axis.',
        cutoff: 'Normal SL angle 30°–60° · Normal RL angle −10° to +10°',
      },
      {
        metric: 'Ulnar Variance',
        method: 'Standardized PA radiograph (shoulder 90° abducted, elbow 90° flexed, neutral forearm rotation): perpendicular line from ulnar corner of radial lunate fossa vs distal ulnar dome.',
        cutoff: 'Neutral = −1 to +1 mm · Positive > +2 mm predisposes to ulnar impaction',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Prestyloid Recess',
        differentiator:
          'Smooth, well-marginated fluid pocket sitting strictly BETWEEN the intact superficial styloid lamina and the meniscal homologue — the deep foveal lamina beneath it remains taut and dark!',
      },
      {
        mimic: 'Radial Hyaline Cartilage Undercutting TFCC',
        differentiator:
          'Intermediate-signal (not fluid-bright) radial sigmoid notch hyaline cartilage forms a smooth continuous linear band where the TFCC attaches radially; do not overcall as a Palmer 1D avulsion.',
      },
      {
        mimic: 'Age-Related Asymptomatic Central TFCC Thinning',
        differentiator:
          'Micro-thinning or pinpoint central disc perforation occurs in > 40% of asymptomatic adults > 50 years without marrow edema or DRUJ instability — correlate strictly with ulnar-sided pain.',
      },
    ],
    surgeonChecklist: [
      'Confirm both deep foveal and superficial styloid laminae of the TFCC are continuous on thin-slice coronal PD-FS/GRE.',
      'Document neutral ulnar variance and symmetric DRUJ congruency on axial slices.',
      'Verify intact thick dorsal SLIL band, unbroken Gilula arcs I–III, and preserved proximal scaphoid pole T1 fatty marrow.',
    ],
    synopticDictation:
      'MRI WRIST (BASELINE NORMAL)\nALIGNMENT & VARIANCE: Neutral ulnar variance; congruent DRUJ; intact Gilula carpal arcs and coaxial capitate-lunate-radius alignment (SL gap < 2 mm, normal SL/RL angles).\nTFCC: Intact biconcave central articular disc, dorsal and volar radioulnar ligaments, deep foveal lamina, and superficial styloid lamina without tear or foveal marrow edema.\nINTEROSSEOUS LIGAMENTS: Intact dorsal, membranous, and volar scapholunate and lunotriquetral ligaments.\nOSSEOUS: Normal marrow signal throughout distal radius, ulna, and carpal bones without fracture or osteonecrosis.\nIMPRESSION: Normal wrist MRI without TFCC tear, carpal instability, or occult scaphoid fracture.',
  },

  'wrist-tfcc:TFCC-1B': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Low-signal marrow edema replacing fatty marrow at the ulnar fovea pit and/or a sharp dark fracture line traversing the base of the ulnar styloid process.',
      },
      {
        sequence: 'Coronal PD-FS / GRE',
        appearance:
          'Fluid-bright high-signal cleft completely detaching the deep foveal lamina (Atzei Class 2/3) from the ulnar fovea ± lifting the superficial styloid lamina, often communicating with a reactive synovial ganglion or ECU tenosynovitis.',
      },
      {
        sequence: 'Axial PD-FS DRUJ',
        appearance:
          'Disruption of the dorsal and/or volar radioulnar ligaments at their ulnar foveal insertion; assess for dorsal or volar subluxation of the ulnar head out of the radial sigmoid notch (DRUJ instability!).',
      },
      {
        sequence: 'PA / Lateral Radiographs',
        appearance:
          'Evaluate carefully for a BASILAR ulnar styloid fracture (fracture at the base vs tip: basilar fractures carry high risk of deep foveal TFCC avulsion and DRUJ instability).',
      },
    ],
    measurements: [
      {
        metric: 'Atzei Foveal Classification',
        method: 'Coronal thin-slice PD-FS / MR arthrogram evaluating distal (styloid) vs proximal (deep foveal) lamina continuity.',
        cutoff: 'Class 1 = distal only (DRUJ stable) · Class 2/3 = deep foveal avulsion (DRUJ UNSTABLE!)',
      },
      {
        metric: 'DRUJ Subluxation (Radioulnar Line / Mino)',
        method: 'True axial slice through mid-sigmoid notch: draw dorsal & volar tangent lines across radial sigmoid notch margins.',
        cutoff: '> 25% of ulnar head protruding beyond tangent lines = DRUJ subluxation',
      },
      {
        metric: 'Ulnar Styloid Fracture Level',
        method: 'PA radiograph / coronal CT.',
        cutoff: 'Basilar fracture (> 2 mm displaced) strongly predicts deep foveal Palmer 1B detachment',
      },
    ],
    mimics: [
      {
        mimic: 'Normal Prestyloid Recess',
        differentiator:
          'Prestyloid recess is a smooth synovial pocket sitting distal to the intact deep foveal lamina with ZERO foveal bone marrow edema and zero DRUJ subluxation.',
      },
      {
        mimic: 'Magic-Angle Signal in Ulnar Ligamentum Subcruentum',
        differentiator:
          'Vascular loose fibrous tissue (ligamentum subcruentum) between the two ulnar laminae shows mild intermediate signal on short-TE PD, NOT fluid-bright discontinuity stripping off the foveal cortex on T2-FS/GRE.',
      },
    ],
    surgeonChecklist: [
      'CRITICAL DISTINCTION: Explicitly state whether the DEEP FOVEAL LAMINA (primary DRUJ stabilizer) is torn vs isolated superficial styloid lamina tear (Atzei Class 1 vs 2/3).',
      'Report presence, size, and displacement of any basal ulnar styloid avulsion fragment.',
      'Document DRUJ congruency on axial slices and screen adjacent ECU tendon sheath (6th extensor compartment) for subluxation or tenosynovitis.',
    ],
    synopticDictation:
      'MRI WRIST (PALMER 1B FOVEAL AVULSION)\nTFCC: Complete peripheral ulnar-sided detachment of the deep foveal lamina and superficial styloid lamina from the ulnar fovea (Palmer Class 1B / Atzei Class 2) with bright fluid undercutting the foveal insertion and reactive subchondral marrow edema at the ulnar fovea.\nDRUJ & ULNAR STYLOID: Minimally displaced basal ulnar styloid avulsion fracture; mild dorsal ulnar head translation on axial slices indicating DRUJ instability risk.\nCARPUS: Intact SLIL, LTIL, and scaphoid marrow.\nIMPRESSION: Traumatic Palmer Class 1B peripheral TFCC foveal avulsion with basal ulnar styloid fracture and DRUJ instability concern. Vascularized peripheral zone — candidate for arthroscopic transosseous foveal repair.',
  },

  'wrist-tfcc:TFCC-1A': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Normal fatty marrow in the distal radius, distal ulna, lunate, and triquetrum; neutral ulnar variance without subchondral cysts or ulnar impaction sclerosis.',
      },
      {
        sequence: 'Coronal PD-FS / GRE',
        appearance:
          'Crisp, linear vertical fluid-bright slit perforation traversing the thin avascular radial-central articular disc approximately 2 mm ulnar to its radial sigmoid notch attachment, while the dorsal/volar radioulnar ligaments and deep foveal lamina stay completely intact.',
      },
      {
        sequence: 'Axial PD-FS DRUJ',
        appearance:
          'Congruent, stable DRUJ with taut intact dorsal and volar radioulnar ligaments anchoring the ulnar head securely in the sigmoid notch; small fluid effusion may decompress into the DRUJ.',
      },
      {
        sequence: 'PA / Lateral Radiographs',
        appearance:
          'Normal neutral ulnar variance, intact ulnar styloid, and normal carpal alignment (radiographs are typically normal in isolated Palmer 1A tears).',
      },
    ],
    measurements: [
      {
        metric: 'Slit Distance from Radial Sigmoid Notch',
        method: 'Coronal PD-FS / MRA: measure horizontal distance from radial cartilage interface to vertical disc perforation.',
        cutoff: 'Classic Palmer 1A sits 1–2 mm ulnar to the radial sigmoid notch (vs 0 mm cartilage avulsion = Palmer 1D)',
      },
      {
        metric: 'DRUJ & Foveal Stability Check',
        method: 'Coronal + axial PD-FS confirming continuous dark deep foveal lamina and DRUL/VRUL.',
        cutoff: 'Intact foveal anchor = mechanically STABLE DRUJ',
      },
    ],
    mimics: [
      {
        mimic: 'Palmer 1D Radial Avulsion',
        differentiator:
          'Palmer 1D strips the TFCC directly off the radial sigmoid notch rim itself (0 mm residual radial stump, often with a tiny sigmoid notch rim fracture); Palmer 1A leaves a distinct 1–2 mm intact radial fibrocartilage cuff.',
      },
      {
        mimic: 'Palmer 2C Degenerative Perforation',
        differentiator:
          'Palmer 2C sits more centrally/ulnarly directly over a positive-variance ulnar head and is paired with lunate/triquetral chondromalacia & subchondral marrow edema.',
      },
    ],
    surgeonChecklist: [
      'Confirm that the deep foveal lamina and dorsal/volar radioulnar ligaments are INTACT so the surgeon knows the DRUJ is stable.',
      'Measure the slit AP length and verify whether a displaced unstable flap is present causing mechanical clicking.',
      'Document neutral ulnar variance and absence of lunate/triquetral chondromalacia (separates traumatic 1A from degenerative 2C).',
    ],
    synopticDictation:
      'MRI WRIST (PALMER 1A CENTRAL SLIT TEAR)\nTFCC: Full-thickness vertical slit perforation of the radial-central avascular TFCC articular disc located 2 mm ulnar to the radial sigmoid notch attachment (Palmer Class 1A) with fluid communication into the DRUJ. Deep foveal lamina, superficial styloid lamina, and dorsal/volar radioulnar ligaments remain intact.\nDRUJ & CARPUS: Congruent, stable DRUJ; neutral ulnar variance; zero ulnocarpal chondromalacia or lunate marrow edema.\nIMPRESSION: Traumatic Palmer Class 1A central-radial TFCC slit perforation with intact foveal anchor and stable DRUJ. Avascular zone — conservative management vs arthroscopic flap debridement if mechanical symptoms persist.',
  },

  'wrist-tfcc:TFCC-2C': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Positive ulnar variance (> +2 mm) with sharp, well-defined dark subchondral T1 hypointensity and cystic geodes strictly localized to the PROXIMAL ULNAR corner of the lunate, opposing radial aspect of the triquetrum, and distal dome of the ulnar head.',
      },
      {
        sequence: 'Coronal PD-FS / GRE',
        appearance:
          'Classic triad: (1) prominent positive-variance ulnar head abutting the carpus, (2) wide thinned central degenerative TFCC perforation directly above the ulnar dome (Palmer 2C), and (3) focal bright subchondral bone marrow edema / full-thickness chondromalacia at the proximal ulnar lunate & proximal radial triquetrum!',
      },
      {
        sequence: 'Axial PD-FS DRUJ',
        appearance:
          'Verify lunotriquetral interosseous ligament (LTIL) status (intact = Palmer 2C; torn = upgrades to Palmer 2D!) and assess DRUJ cartilage for osteoarthritic spurring (Palmer 2E).',
      },
      {
        sequence: 'PA / Lateral Radiographs',
        appearance:
          'Neutral-rotation PA radiograph demonstrates positive ulnar variance (+2 to +5 mm), subchondral sclerosis, and cystic lucencies along the proximal ulnar lunate margin (often exaggerated on pronated grip view!).',
      },
    ],
    measurements: [
      {
        metric: 'Positive Ulnar Variance',
        method: 'Neutral PA radiograph (and clenched-fist pronated grip PA view, which dynamically increases positive variance by 1–2 mm).',
        cutoff: '> +2 mm positive variance strongly drives ulnar impaction overload',
      },
      {
        metric: 'Palmer Class 2 Staging (2A–2E)',
        method: 'Coronal PD-FS: 2A = TFCC wear only; 2B = + lunate/ulnar chondromalacia; 2C = + central TFCC perforation; 2D = + LTIL tear; 2E = + ulnocarpal OA.',
        cutoff: 'Central TFCC perforation + lunate/triquetral marrow edema + intact LTIL = Palmer 2C',
      },
    ],
    mimics: [
      {
        mimic: 'Kienbock Disease (Lunate Osteonecrosis)',
        differentiator:
          'Kienbock classically occurs with NEGATIVE ulnar variance, involves the ENTIRE lunate (or radial half first) with diffuse low T1 signal and eventual collapse, and spares the triquetrum and ulnar head!',
      },
      {
        mimic: 'Intraosseous Ganglion Cyst of the Lunate',
        differentiator:
          'Isolated sharp subchondral cyst near the SLIL/LTIL attachment with neutral ulnar variance, intact central TFCC, and NO opposing ulnar head or triquetral impaction edema.',
      },
    ],
    surgeonChecklist: [
      'Quantify exact ulnar variance (mm) — determines whether an arthroscopic wafer resection (< 2–3 mm excess) vs formal ulnar shortening osteotomy (> 3–4 mm excess) is required.',
      'Explicitly report lunotriquetral ligament (LTIL) integrity (Palmer 2C vs 2D) and ulnocarpal/DRUJ osteophytes (Palmer 2E).',
      'Map exact chondral wear & cystic changes across all three impaction surfaces: ulnar head dome, proximal ulnar lunate, and proximal radial triquetrum.',
    ],
    synopticDictation:
      'MRI WRIST (ULNAR IMPACTION SYNDROME — PALMER 2C)\nULNAR VARIANCE: Positive ulnar variance measuring +3.2 mm with direct ulnocarpal abutment.\nTFCC: Diffuse thinning and wide central degenerative perforation of the TFCC articular disc directly overlying the distal ulnar dome (Palmer Class 2C); deep foveal attachment intact.\nCARPAL MARROW & CARTILAGE: Full-thickness chondromalacia with bright subchondral bone marrow edema and subchondral cyst formation localized strictly to the proximal ulnar aspect of the lunate, proximal radial triquetrum, and opposing distal ulnar dome. Lunotriquetral ligament remains intact (no 2D upgrade).\nIMPRESSION: Ulnar impaction syndrome with Palmer Class 2C central degenerative TFCC perforation and opposing ulnocarpal chondromalacia/marrow edema. Evaluate for arthroscopic wafer resection vs ulnar shortening osteotomy.',
  },

  'wrist-tfcc:SLIL-DISI': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Widened scapholunate diastasis (> 3 mm) with volar-flexed foreshortened scaphoid; screen the radioscaphoid joint (radial styloid tip) for early SLAC Stage I–II cartilage loss and subchondral sclerosis.',
      },
      {
        sequence: 'Coronal PD-FS / GRE',
        appearance:
          'Complete full-thickness disruption of the scapholunate interosseous ligament with bright fluid freely traversing the widened scapholunate gap and retracted dark ligament stumps.',
      },
      {
        sequence: 'Axial / Sagittal PD-FS',
        appearance:
          'Axial slices confirm complete rupture of the biomechanically critical thick DORSAL SLIL band! Mid-sagittal slice through the capitate-lunate-radius directly quantifies static DISI dorsal lunate tilt (RL angle > 15°) and scaphoid volar flexion (SL angle > 60°).',
      },
      {
        sequence: 'PA / Lateral Radiographs',
        appearance:
          'PA: Widened SL gap > 3 mm ("Terry Thomas sign") + circular distal scaphoid cortex ("Signet Ring sign"). Lateral: Dorsally tilted lunate (RL angle > 15°), volar-flexed scaphoid, and SL angle > 60°–70°.',
      },
    ],
    measurements: [
      {
        metric: 'Scapholunate (SL) Gap ("Terry Thomas")',
        method: 'PA radiograph (or clenched-fist ulnar-deviation stress PA) at mid-SL joint.',
        cutoff: '> 3 mm (or > 1 mm asymmetry vs contralateral wrist) = complete SLIL rupture',
      },
      {
        metric: 'Scapholunate (SL) Angle',
        method: 'True lateral radiograph / sagittal CT-MRI: angle between scaphoid long axis and lunate mid-axis.',
        cutoff: 'Normal 30°–60° · > 60° (especially > 70°) = DISI carpal instability',
      },
      {
        metric: 'Radiolunate (RL) Angle',
        method: 'True lateral radiograph / sagittal MRI: angle between radial shaft axis and lunate axis.',
        cutoff: '> 15° dorsal tilt = static DISI deformity (vs > 15° volar tilt = VISI)',
      },
    ],
    mimics: [
      {
        mimic: 'Isolated Membranous SLIL Perforation (Age-Related)',
        differentiator:
          'Central membranous microperforations are common with aging and biomechanically STABLE as long as the thick DORSAL SLIL band stays intact with normal SL gap and normal RL/SL angles.',
      },
      {
        mimic: 'Congenital Bilateral Ligamentous Laxity',
        differentiator:
          'Symmetric bilateral 2.5–3 mm SL intervals with normal SL/RL angles, intact dorsal SLIL fibers on MRI, and zero bone marrow edema.',
      },
    ],
    surgeonChecklist: [
      'Explicitly grade all 3 SLIL zones: DORSAL (primary stabilizer!), proximal membranous, and volar — plus secondary stabilizers (dorsal intercarpal ligament & volar radioscaphocapitate ligament).',
      'Report exact SL gap (mm), SL angle (°), and RL angle (°) to classify dynamic vs static DISI.',
      'Stage any secondary SLAC osteoarthritis (Stage I = radial styloid, Stage II = entire radioscaphoid fossa, Stage III = capitolunate joint) because SLAC arthritis precludes simple ligament repair!',
    ],
    synopticDictation:
      'MRI & RADIOGRAPHS WRIST (COMPLETE SLIL RUPTURE WITH STATIC DISI)\nSLIL COMPLEX: Complete full-thickness tear involving the thick dorsal band, proximal membranous band, and volar band of the scapholunate interosseous ligament with retracted ligamentous stumps.\nCARPAL ALIGNMENT: Static scapholunate diastasis measuring 4.5 mm ("Terry Thomas sign") with volar scaphoid flexion ("Signet Ring sign") and dorsal lunate tilt: radiolunate angle 24° (> 15°), scapholunate angle 76° (> 60°), confirming static DISI deformity.\nCARTILAGE (SLAC SCREEN): Preserved radioscaphoid and capitolunate articular cartilage (no SLAC degenerative arthritis).\nIMPRESSION: Complete scapholunate interosseous ligament rupture with static DISI deformity and preserved radiocarpal cartilage. Candidate for surgical dorsal SLIL repair/reconstruction.',
  },

  'wrist-tfcc:Scaphoid-Waist': {
    sequences: [
      {
        sequence: 'Coronal T1',
        appearance:
          'Sharp low-signal oblique fracture cleft traversing the scaphoid waist. CRITICAL VASCULAR CHECK: homogeneous dark T1 replacement of the entire proximal pole fatty marrow indicates impaired retrograde perfusion / osteonecrosis risk!',
      },
      {
        sequence: 'Coronal PD-FS / STIR',
        appearance:
          'Intense bright trabecular bone marrow edema bracketing the oblique waist fracture line; high-signal fluid filling the fracture gap indicates instability or fibrous nonunion if chronic.',
      },
      {
        sequence: 'Sagittal CT MPR (Long Axis of Scaphoid)',
        appearance:
          'Gold standard for surgical planning: quantifies exact cortical step-off (> 1 mm = unstable), volar cortical comminution, and lateral intrascaphoid angle (> 35° = volar "humpback" flexion deformity).',
      },
      {
        sequence: 'PA Ulnar-Deviation & Lateral Radiographs',
        appearance:
          'Ulnar-deviation "scaphoid view" elongates the waist cleanly; remember up to 15–20% of acute nondisplaced scaphoid fractures are radiographically occult on Day 1 (obtain MRI when snuffbox tenderness persists!).',
      },
    ],
    measurements: [
      {
        metric: 'Cortical Step-Off / Gap (Herbert Stability)',
        method: 'Thin-slice CT reconstructed in the true coronal and sagittal planes of the scaphoid long axis.',
        cutoff: '> 1 mm step-off or gap = UNSTABLE scaphoid fracture (high nonunion rate without ORIF)',
      },
      {
        metric: 'Lateral Intrascaphoid Angle (Humpback)',
        method: 'Sagittal CT along scaphoid long axis: angle between proximal pole and distal pole perpendiculars.',
        cutoff: 'Normal < 35° · > 35°–45° = volar "humpback" flexion deformity (requires volar wedge graft)',
      },
      {
        metric: 'Proximal Pole Perfusion (T1 & Post-Contrast)',
        method: 'Coronal T1 + dynamic IV gadolinium T1-FS comparing proximal vs distal pole marrow enhancement.',
        cutoff: 'Diffusely dark T1 + absent enhancement = established proximal pole AVN',
      },
    ],
    mimics: [
      {
        mimic: 'Bipartite Scaphoid (Congenital Variant)',
        differentiator:
          'Rare bilateral smooth corticated oval ossicles with preserved normal T1 fatty marrow in both poles, zero bone marrow edema, and no acute trauma history.',
      },
      {
        mimic: 'Bone Bruise / Trabecular Microfracture',
        differentiator:
          'Ill-defined STIR marrow edema WITHOUT a discrete linear cortical/trabecular low-T1 fracture line across the waist.',
      },
    ],
    surgeonChecklist: [
      'Specify exact anatomical zone: distal tubercle (low AVN), waist (~70%, moderate AVN), or proximal pole (highest AVN & nonunion rate due to retrograde dorsal carpal branch of radial artery).',
      'Report exact cortical step-off (mm), volar comminution, and humpback angulation (> 35°) on long-axis CT.',
      'Explicitly comment on proximal pole T1 marrow signal / post-contrast viability and associated DISI tilt (distal pole flexes while proximal pole extends with lunate!).',
    ],
    synopticDictation:
      'CT & MRI WRIST (DISPLACED SCAPHOID WAIST FRACTURE)\nFRACTURE MORPHOLOGY: Complete oblique fracture through the scaphoid waist with 2.2 mm cortical step-off, mild volar cortical comminution, and early volar flexion angulation (lateral intrascaphoid angle 38° — unstable Herbert Type B2 pattern).\nPROXIMAL POLE VASCULARITY: Diffuse low T1 signal throughout the proximal scaphoid pole raising high concern for impaired retrograde arterial perfusion / osteonecrosis risk; consider dynamic contrast-enhanced MRI if chronic.\nALIGNMENT: Mild compensatory dorsal lunate tilt; intact SLIL and TFCC.\nIMPRESSION: Unstable displaced oblique scaphoid waist fracture (> 1 mm step-off) with proximal pole AVN risk. Orthopedic hand surgery referral for headless compression screw ORIF.',
  },

  'wrist-tfcc:Perilunate': {
    sequences: [
      {
        sequence: 'Lateral Radiograph (Primary Diagnostic View)',
        appearance:
          'Pathognomonic "Spilled Teacup Sign": the crescentic lunate tilts and translates 75°–90° VOLARLY right out of the distal radial lunate fossa into the carpal tunnel, while the capitate head drops proximally toward the empty radial fossa!',
      },
      {
        sequence: 'PA Radiograph',
        appearance:
          'Complete disruption of Gilula carpal arcs I & II; the volarly tilted lunate projects as an overlapping triangular wedge ("Piece of Pie Sign") overlapping the capitate and distal radius.',
      },
      {
        sequence: 'Thin-Slice CT (Sagittal & Coronal MPR)',
        appearance:
          'Rapidly separates lesser-arc (pure ligamentous) vs greater-arc (trans-scaphoid, trans-styloid, or trans-capitate) fracture-dislocations and identifies small dorsal/volar avulsion fragments blocking reduction.',
      },
      {
        sequence: 'MRI (Post-Reduction Ligament & Nerve Mapping)',
        appearance:
          'Confirms sequential Mayfield rupture of SLIL (Stage I), capitolunate capsule (Stage II), LTIL (Stage III), and dorsal radiocarpal ligament (Stage IV), plus volar compression/edema of the MEDIAN NERVE in the carpal tunnel.',
      },
    ],
    measurements: [
      {
        metric: 'Mayfield Progressive Perilunate Cascade',
        method: 'Evaluate sequentially from radial to ulnar on radiographs/CT/MRI.',
        cutoff: 'Stage I = SLIL · Stage II = + Capitolunate · Stage III = + LTIL (Perilunate) · Stage IV = Volar Lunate Dislocation ("Spilled Teacup")',
      },
      {
        metric: 'Coaxial Radius–Lunate–Capitate Line',
        method: 'True lateral radiograph: check whether distal radius, lunate, and capitate stack vertically in a straight column.',
        cutoff: 'Lunate aligned with radius + dorsal capitate = Perilunate (III) · Volar tilted lunate + proximal capitate = Lunate Dislocation (IV)',
      },
      {
        metric: 'Greater-Arc Fracture Screen',
        method: 'Inspect radial styloid, scaphoid waist, capitate neck, and triquetrum on CT.',
        cutoff: 'Trans-scaphoid perilunate accounts for ~60% of high-energy perilunate injuries!',
      },
    ],
    mimics: [
      {
        mimic: 'Suboptimal Oblique Lateral Radiograph',
        differentiator:
          'Up to 25% of perilunate/lunate dislocations are MISSED in the ED because of poor positioning — demand a true lateral (pisiform overlying distal scaphoid pole) and trace the C-L-R coaxial column on EVERY wrist trauma!',
      },
      {
        mimic: 'Isolated Scapholunate DISI',
        differentiator:
          'In isolated DISI the lunate stays seated inside the radial lunate fossa and tilts DORSALLY (never extrudes volarly out of the fossa into a Spilled Teacup).',
      },
    ],
    surgeonChecklist: [
      'CRITICAL EMERGENCY CALL: Direct communication to orthopedic/hand surgery for urgent reduction — delayed diagnosis > 1 week sharply worsens carpal arthritis and median nerve recovery.',
      'Distinguish Mayfield Stage III (Perilunate: capitate dislocated dorsally, lunate still in fossa) vs Stage IV (Lunate Dislocation: lunate extruded volarly into carpal tunnel as Spilled Teacup).',
      'Declare Lesser-Arc (pure ligamentous) vs Greater-Arc (trans-scaphoid / radial styloid / capitate fracture) and explicitly flag carpal tunnel crowding / acute median nerve compression.',
    ],
    synopticDictation:
      'RADIOGRAPHS & CT WRIST (CRITICAL TRAUMA CALL — MAYFIELD STAGE IV LUNATE DISLOCATION)\nCARPAL ALIGNMENT: Complete loss of Gilula carpal arcs I and II with a triangular "Piece of Pie" lunate silhouette on PA view. On lateral view, the lunate is completely extruded and tilted ~80° volarly out of the distal radial lunate fossa into the carpal tunnel ("Spilled Teacup sign"), while the capitate collapses proximally toward the empty lunate fossa (Mayfield Stage IV lunate dislocation).\nGREATER-ARC SCREEN: Complete disruption of the scapholunate and lunotriquetral intervals; evaluate scaphoid waist, radial styloid, and triquetrum for concomitant greater-arc fractures.\nNEUROVASCULAR ALERT: Volar lunate extrusion markedly crowds the carpal tunnel with high risk for acute median nerve compression.\nIMPRESSION: Mayfield Stage IV volar lunate dislocation ("Spilled Teacup sign"). CRITICAL ORTHOPEDIC EMERGENCY — urgent hand surgery notification for closed/open reduction, ligamentous stabilization, and carpal tunnel assessment.',
  },
};
