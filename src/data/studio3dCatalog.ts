import type { StudioKind } from '../core/studio3d/studioSceneBuilder';
import type { ModalityTag, OrganSystemId } from '../types/atlas';
import { AORTA_STUDIO_DEF } from './aortaStudioData';
import { HIP_STUDIO_DEF } from './hipStudioData';
import { LIVER_STUDIO_DEF } from './liverStudioData';
import { MENISCUS_STUDIO_DEF } from './meniscusStudioData';
import { NECK_STUDIO_DEF } from './neckStudioData';
import { PELVIS_STUDIO_DEF } from './pelvisStudioData';
import { RENAL_STUDIO_DEF } from './renalStudioData';
import { SPINE_STUDIO_DEF } from './spineStudioData';
import { STROKE_STUDIO_DEF } from './strokeStudioData';
import { WRIST_STUDIO_DEF } from './wristStudioData';

export interface StudioCameraView {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export interface StudioTypeSpec {
  id: string;
  pillLabel: string;
  dividerAfter?: boolean;
  kicker: string;
  title: string;
  shortSubtitle: string;
  definition: string;
  onImaging: string[];
  whatItMeans: string;
  fragments: string[];
}

export interface Studio3DDefinition {
  id: StudioKind;
  organSystem: OrganSystemId;
  modalities: ModalityTag[];
  regionBadge: string;
  titlePrefix: string;
  titleItalic: string;
  tagline: string;
  displacedLabel: string;
  reducedLabel: string;
  xrayLabel: string;
  realCaseImage: string;
  realCaseTitle: string;
  audioUrl: string;
  cameras: StudioCameraView[];
  classification: {
    whyUsed: string;
    gradedOn: string;
    readingIt: string;
    pitfalls: string;
  };
  dictationTemplate: string;
  types: StudioTypeSpec[];
}

export const STUDIO_3D_CATALOG: Studio3DDefinition[] = [
  /* --------------------------------------------------------------------------
   * 1. 3D SCHATZKER TIBIAL PLATEAU FRACTURES (I–VI)
   * -------------------------------------------------------------------------- */
  {
    id: 'schatzker',
    organSystem: 'msk',
    modalities: ['CT', 'X-Ray', 'MRI'],
    regionBadge: '3D FRACTURE STUDIO · PROXIMAL TIBIA',
    titlePrefix: 'Schatzker ',
    titleItalic: 'Tibial Plateau 3D',
    tagline: 'Real-time sliced 3D tibia with exposed cancellous interiors, Displaced ↔ Reduced, Explode, Computed Radiograph & Compare',
    displacedLabel: 'Displaced',
    reducedLabel: 'Reduced',
    xrayLabel: 'Computed Radiograph',
    realCaseImage: '/pathology/knee/meniscus-tear-mri.jpg',
    realCaseTitle: 'Clinical Knee Correlation · Proximal Tibial Plateau & Meniscal MRI',
    audioUrl: '/audio/knee/slide-01.mp3',
    cameras: [
      { id: 'ap', label: 'AP Plateau', pos: [-1.05, 2.55, 5.75], target: [0, 0.18, 0] },
      { id: 'lat', label: 'Lateral', pos: [-6.8, 0.35, 0.2], target: [0, 0.15, 0] },
      { id: 'above', label: 'From above', pos: [0, 6.8, 0.4], target: [0, 0.35, 0] },
      { id: 'oblique', label: '3/4 Oblique', pos: [-4.6, 1.8, 4.8], target: [0, 0.15, 0] },
    ],
    classification: {
      whyUsed: 'Guides surgical approach, fixation construct (percutaneous screws vs buttress plate vs dual plating), and vascular/soft-tissue urgency across lateral (I–III) vs high-energy medial/bicondylar (IV–VI) tibial plateau fractures.',
      gradedOn: 'Articular split vs depression morphology, medial vs lateral condyle involvement, and continuity between metaphysis and tibial diaphysis.',
      readingIt: 'Always pair AP/lateral radiographs with thin-slice CT (coronal, sagittal, and axial plateau en-face). Measure articular step-off and widening in millimeters from the intact condylar joint line, and add the Schatzker–Kfuri (2018) anterior/posterior column modifier.',
      pitfalls: 'Occult Type III depression may show ONLY a lipohemarthrosis on horizontal-beam lateral X-ray. Type IV medial fracture-dislocations carry high risk of popliteal artery injury and peroneal nerve palsy — check pulses and obtain CTA if any doubt.',
    },
    dictationTemplate:
      'CT KNEE (TIBIAL PLATEAU FRACTURE)\nCLASSIFICATION: Schatzker Type II lateral tibial plateau split-depression fracture.\nARTICULAR SURFACE: Lateral condylar split wedge with 6 mm central articular depression and 4 mm lateral plateau widening.\nCOLUMN (KFURI 2018): Anterolateral and posterolateral quadrants involved; medial plateau intact.\nMETAPHYSIS: Continuous with tibial shaft (no Type VI dissociation). Lipohemarthrosis present.\nIMPRESSION: Schatzker Type II lateral split-depression fracture (6 mm step-off). Orthopedic trauma consult for ORIF and subchondral elevation.',
    types: [
      {
        id: 'I',
        pillLabel: 'I',
        kicker: 'SCHATZKER I · LOW ENERGY',
        title: 'Lateral split',
        shortSubtitle: 'Pure cleavage wedge of the lateral tibial plateau without articular depression.',
        definition: 'A pure vertical/oblique split of the lateral tibial condyle without comminution or central articular depression, classically in younger patients with dense subchondral bone.',
        onImaging: [
          'Sharp lateral wedge fragment displaced laterally and slightly inferiorly.',
          'Intact central lateral joint surface with zero depressed subchondral plug.',
          'Check MRI for peripheral lateral meniscal entrapment inside the fracture cleft.',
        ],
        whatItMeans: 'Typically managed with percutaneous cannulated lag screws or a lateral buttress plate once anatomic reduction is confirmed.',
        fragments: ['Tibia', 'Lateral wedge'],
      },
      {
        id: 'II',
        pillLabel: 'II',
        kicker: 'SCHATZKER II · MOST COMMON (~35%)',
        title: 'Lateral split-depression',
        shortSubtitle: 'A split of the lateral plateau combined with depression of the joint surface beside it.',
        definition: 'A lateral wedge as in Type I combined with an impacted, depressed articular cartilage-subchondral bone plug driven down into the lateral metaphysis.',
        onImaging: [
          'Lateral cortical split wedge plus depressed subchondral articular plug (measure exact depth in mm).',
          'Plateau appears widened and lateral joint space looks abnormally deep on AP radiograph.',
          'Use "From above" axial view / CT to map anterior vs posterior quadrant involvement.',
        ],
        whatItMeans: 'Depression > 2–3 mm or widening > 5 mm triggers ORIF: elevate the depressed articular plug, pack bone graft/substitute underneath, and stabilize with a lateral locking plate.',
        fragments: ['Tibia', 'Lateral wedge', 'Depressed joint surface'],
      },
      {
        id: 'III',
        pillLabel: 'III',
        dividerAfter: true,
        kicker: 'SCHATZKER III · OSTEOPENIC BONE',
        title: 'Pure lateral depression',
        shortSubtitle: 'Central or peripheral lateral plateau depression with an intact lateral cortical rim.',
        definition: 'Isolated impaction of the lateral articular surface into osteopenic metaphyseal bone while the outer lateral cortical rim stays unbroken.',
        onImaging: [
          'Subtle sclerotic band of compacted subchondral bone 5–6 mm below the joint line.',
          'Easily missed on standard AP X-ray — look for a fat-fluid level (lipohemarthrosis) on cross-table lateral!',
          'CT confirms intact lateral wall and exact area/depth of central depression.',
        ],
        whatItMeans: 'Because the lateral rim is intact, surgeons can elevate the depressed plug through a cortical window (or arthroscopically assisted) and support it with graft and raft screws.',
        fragments: ['Tibia (intact rim)', 'Depressed joint surface (5–6 mm)'],
      },
      {
        id: 'IV',
        pillLabel: 'IV',
        kicker: 'SCHATZKER IV · HIGH ENERGY / VASCULAR ALERT',
        title: 'Medial plateau fracture',
        shortSubtitle: 'Split or split-depression of the stronger medial tibial condyle, often a fracture-dislocation.',
        definition: 'Oblique fracture extending from the intercondylar eminence through the medial cortex, frequently accompanied by varus subluxation and posteromedial shear.',
        onImaging: [
          'Large medial condylar wedge often involving the intercondylar spines (ACL/PCL avulsion).',
          'Subluxation of femur/tibia strongly suggests a true knee fracture-dislocation.',
          'Screen urgently for popliteal artery intimal tear (CTA) and common peroneal nerve traction.',
        ],
        whatItMeans: 'Worst prognosis among unicondylar fractures — requires rigid medial/posteromedial buttress plating and neurovascular clearance.',
        fragments: ['Tibia', 'Medial condyle'],
      },
      {
        id: 'V',
        pillLabel: 'V',
        kicker: 'SCHATZKER V · HIGH ENERGY BICONDYLAR',
        title: 'Bicondylar plateau fracture',
        shortSubtitle: 'Inverted-Y fracture splitting both medial and lateral condyles while central metaphysis stays attached to shaft.',
        definition: 'Both medial and lateral tibial plateaus are fractured in an inverted-Y geometry, but a central column of metaphysis remains continuous with the tibial diaphysis.',
        onImaging: [
          'Both condyles split and widened relative to the distal femur.',
          'Crucial differentiator from Type VI: intact cortical continuity between central intercondylar eminence and tibial shaft.',
          'High incidence of soft-tissue swelling and compartment syndrome.',
        ],
        whatItMeans: 'Often staged with spanning external fixation until soft tissues settle, followed by dual medial + lateral plating.',
        fragments: ['Shaft and eminence', 'Lateral condyle', 'Medial condyle'],
      },
      {
        id: 'VI',
        pillLabel: 'VI',
        kicker: 'SCHATZKER VI · SEVERE AXIAL TRAUMA',
        title: 'Metaphyseal-diaphyseal dissociation',
        shortSubtitle: 'Tibial plateau fracture with a transverse/oblique subcondylar fracture completely separating joint from shaft.',
        definition: 'Complex bicondylar articular fracture combined with a complete transverse or oblique fracture separating the entire proximal articular block from the tibial shaft.',
        onImaging: [
          'Complete loss of continuity between the proximal metaphyseal articular block and tibial diaphysis.',
          'Severe comminution, joint depression, and axial shortening.',
          'Evaluate compartment syndrome, popliteal vessel patency, and open wound air pockets.',
        ],
        whatItMeans: 'Highest soft-tissue complication rate; staged spanning external fixator followed by dual-column locking plates or ring fixator.',
        fragments: ['Tibial shaft', 'Medial condyle', 'Lateral condyle', 'Depressed joint surface'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 2. 3D DANIS-WEBER & SYNDESMOTIC ANKLE FRACTURES
   * -------------------------------------------------------------------------- */
  {
    id: 'weber-ankle',
    organSystem: 'msk',
    modalities: ['X-Ray', 'CT', 'MRI'],
    regionBadge: '3D FRACTURE STUDIO · ANKLE MORTISE',
    titlePrefix: 'Danis-Weber ',
    titleItalic: 'Ankle Fractures 3D',
    tagline: 'Real-time sliced 3D fibula & medial malleolus with live syndesmosis ring, Displaced ↔ Reduced & Computed Radiograph',
    displacedLabel: 'Displaced',
    reducedLabel: 'Reduced',
    xrayLabel: 'Computed Radiograph',
    realCaseImage: '/pathology/ankle/atfl-tear-mri.jpg',
    realCaseTitle: 'Clinical Ankle Correlation · Lateral Ligament & Mortise Injury',
    audioUrl: '/audio/ankle/slide-07.mp3',
    cameras: [
      { id: 'ap', label: 'Mortise AP', pos: [0, 0.2, 4.8], target: [0, -0.2, 0] },
      { id: 'lat', label: 'Lateral', pos: [-4.8, 0.2, 0.2], target: [0, -0.2, 0] },
      { id: 'above', label: 'Axial Ring', pos: [0, 4.8, 0.6], target: [0, -0.2, 0] },
    ],
    classification: {
      whyUsed: 'Classifies lateral malleolar fractures strictly by their level relative to the tibiofibular syndesmosis — directly predicting syndesmotic instability and need for ORIF + TightRope/screw fixation.',
      gradedOn: 'Level of fibular fracture relative to the tibial plafond/syndesmosis (below = A, at = B, above = C) plus medial deltoid/malleolar stability.',
      readingIt: 'Always measure the medial clear space (abnormal > 4 mm or > superior tibiotalar space) and tibiofibular clear space (> 6 mm on AP) on mortise radiographs.',
      pitfalls: 'Isolated medial malleolus fracture or widened medial clear space with a "normal" ankle fibula? ALWAYS obtain full-length tibia/fibula radiographs to catch a proximal fibular Maisonneuve fracture!',
    },
    dictationTemplate:
      'RADIOGRAPHS / CT ANKLE (MORTISE)\nFIBULA: Suprasyndesmotic fibular shaft fracture (Danis-Weber Type C).\nSYNDESMOSIS & MEDIAL: Widened tibiofibular clear space (> 6 mm) and medial malleolar fracture indicating unstable syndesmotic ring disruption.\nIMPRESSION: Unstable Danis-Weber Type C bimalleolar-equivalent fracture with syndesmotic disruption. Recommend orthopedic ORIF and syndesmotic stabilization.',
    types: [
      {
        id: 'A',
        pillLabel: 'Weber A',
        kicker: 'DANIS-WEBER A · INFRASYNDESMOTIC',
        title: 'Below the syndesmosis',
        shortSubtitle: 'Transverse lateral malleolus avulsion below the tibial plafond; syndesmosis intact.',
        definition: 'Transverse avulsion fracture of the distal fibula below the level of the tibial plafond caused by supination-adduction.',
        onImaging: [
          'Transverse fracture line entirely below the tibiotalar joint line.',
          'Intact AITFL/syndesmosis and normal tibiofibular clear space.',
          'If medial malleolus is also fractured, look for a vertical shear medial fracture (unstable!).',
        ],
        whatItMeans: 'Isolated Weber A fractures are mechanically stable and treated non-operatively in a walking boot.',
        fragments: ['Distal tibia', 'Lateral malleolus avulsion', 'Intact syndesmosis'],
      },
      {
        id: 'B',
        pillLabel: 'Weber B',
        kicker: 'DANIS-WEBER B · TRANSSYNDESMOTIC',
        title: 'At the level of the syndesmosis',
        shortSubtitle: 'Oblique/spiral fibular fracture starting at the tibial plafond (SER injury).',
        definition: 'Spiral/oblique fracture of the distal fibula beginning at the level of the tibial plafond and coursing superoposteriorly (~50% have partial AITFL injury).',
        onImaging: [
          'Fracture line starts right at the joint line on mortise view and runs superoposteriorly on lateral view.',
          'CRITICAL STABILITY CHECK: evaluate medial clear space (> 4 mm = deltoid tear = unstable SER IV!).',
          'Check posterior malleolus on lateral view for trimalleolar involvement.',
        ],
        whatItMeans: 'Stable Weber B (intact deltoid, normal medial clear space) = non-operative; unstable Weber B (medial tear/fracture) = ORIF.',
        fragments: ['Distal tibia', 'Transsyndesmotic spiral fibula', 'AITFL'],
      },
      {
        id: 'C',
        pillLabel: 'Weber C',
        dividerAfter: true,
        kicker: 'DANIS-WEBER C · SUPRASYNDESMOTIC',
        title: 'Above the syndesmosis (Unstable)',
        shortSubtitle: 'Fibular fracture above the plafond with mandatory syndesmotic + interosseous membrane rupture.',
        definition: 'Fibular shaft fracture located clearly above the level of the syndesmosis, implying complete disruption of the AITFL, interosseous membrane, and medial structures.',
        onImaging: [
          'Fibular fracture above the tibial plafond with widened tibiofibular clear space (> 6 mm).',
          'Medial malleolar fracture or widened medial clear space (> 4 mm, deltoid rupture).',
          'Lateral talar shift causing incongruent ankle mortise.',
        ],
        whatItMeans: 'Inherently unstable — requires fibular ORIF plus transsyndesmotic screw or TightRope stabilization.',
        fragments: ['Distal tibia', 'Medial malleolus', 'Suprasyndesmotic fibula', 'Ruptured AITFL'],
      },
      {
        id: 'Maisonneuve',
        pillLabel: 'Maisonneuve',
        kicker: 'WEBER C VARIANT · CLASSIC MISS',
        title: 'Proximal fibula + mortise disruption',
        shortSubtitle: 'Pronation-external rotation force exiting out the proximal fibular neck.',
        definition: 'High Weber C variant where pronation-external rotation tears the deltoid/medial malleolus, ruptures the entire syndesmosis & interosseous membrane, and exits through the proximal fibula.',
        onImaging: [
          'Ankle X-ray shows isolated medial malleolar fracture or widened medial clear space with NO distal fibula fracture!',
          'Full-length tibia/fibula radiograph reveals the high proximal fibular spiral fracture.',
        ],
        whatItMeans: 'Surgical emergency for mortise instability — syndesmotic fixation restores ankle stability (proximal fibula itself is not plated).',
        fragments: ['Medial malleolus', 'Ruptured syndesmosis', 'Proximal fibular neck'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 3. 3D SHOULDER INSTABILITY STUDIO (REAL SHOULDER GLB + 3D LABRUM/IGHL)
   * -------------------------------------------------------------------------- */
  {
    id: 'shoulder-instability',
    organSystem: 'msk',
    modalities: ['MRI', 'CT', 'X-Ray'],
    regionBadge: '3D INSTABILITY STUDIO · GLENOHUMERAL',
    titlePrefix: 'Shoulder ',
    titleItalic: 'Instability 3D',
    tagline: 'Real 3D Scapula, Humerus, Labral Clock & IGHL animating Normal Variants vs Bankart, Perthes (ABER), ALPSA, HAGL & Hill-Sachs',
    displacedLabel: 'Pathology / ABER',
    reducedLabel: 'Anatomic',
    xrayLabel: 'Computed Radiograph',
    realCaseImage: '/cases/msk/shoulder-instability-bankart-mri-ct.jpg',
    realCaseTitle: 'Clinical Bankart & Hill-Sachs · Axial PD-FS MRI + CT',
    audioUrl: '/audio/curriculum/msk-shoulder-instability/slide-01.mp3',
    cameras: [
      { id: 'enface', label: 'Glenoid En-Face', pos: [-4.2, 0.28, 1.85], target: [0.22, 0.02, 0.04] },
      { id: 'postglenoid', label: 'Posterior Glenoid', pos: [-4.2, 0.24, -1.95], target: [0.22, 0.0, -0.05] },
      { id: 'ap', label: 'Anterior Joint', pos: [-0.55, 0.06, 5.2], target: [-0.55, -0.18, 0] },
      { id: 'posterolat', label: 'Posterolateral', pos: [-3.9, 1.25, -2.55], target: [-1.42, 0.02, -0.08] },
      { id: 'above', label: 'Axial Top-Down', pos: [-0.55, 5.0, 0.65], target: [-0.55, 0, 0] },
    ],
    classification: {
      whyUsed: 'Maps exact capsulolabral tear geometry (3–6 o’clock Bankart vs Perthes vs ALPSA vs GLAD vs HAGL) and bipolar bone loss (On-Track vs Off-Track) to select Bankart repair, Remplissage, or Latarjet.',
      gradedOn: 'Clock-face quadrant, scapular periosteal integrity, axillary pouch U-shape vs J-sign, and Di Giacomo Glenoid Track (GT = 0.83D − d).',
      readingIt: 'Never overcall 1–3 o’clock Buford complex or 11–1 o’clock sublabral recess. Always confirm normal U-shaped IGHL on coronal T2-FS to exclude HAGL.',
      pitfalls: 'Suturing a normal Buford MGHL causes permanent loss of external rotation; missing a HAGL J-sign causes arthroscopic Bankart failure.',
    },
    dictationTemplate:
      'MRI SHOULDER (INSTABILITY)\nLABRUM: Anteroinferior labral detachment (3–6 o’clock) with periosteal disruption (Bankart lesion).\nHUMERAL HEAD: Posterolateral Hill-Sachs impaction above coracoid tip.\nCAPSULE: Normal U-shaped axillary pouch (no HAGL).\nIMPRESSION: Bankart tear with Hill-Sachs impaction; evaluate glenoid bone loss % for Bankart vs Remplissage/Latarjet.',
    types: [
      {
        id: 'Normal',
        pillLabel: 'Normal',
        kicker: 'ANATOMY · GLENOID CLOCK',
        title: 'Intact Labrum & U-Shaped IGHL',
        shortSubtitle: 'Circumferential fibrocartilaginous labrum deepening the glenoid socket + U-shaped axillary pouch.',
        definition: 'Intact glenoid labrum smoothly anchored around all 12 clock hours with a taut U-shaped inferior glenohumeral ligament (IGHL) hammock.',
        onImaging: [
          'Triangular dark fibrocartilaginous labrum flush against glenoid hyaline cartilage.',
          'Coronal oblique T2-FS shows crisp U-shaped axillary pouch.',
        ],
        whatItMeans: 'Baseline normal reference — toggle Explode to separate humerus from glenoid and inspect the entire 12-hour clock face.',
        fragments: ['Glenoid & Scapula', 'Humeral Head', 'Intact Labrum', 'U-Shaped IGHL'],
      },
      {
        id: 'Buford',
        pillLabel: 'Buford',
        dividerAfter: true,
        kicker: 'NORMAL VARIANT · 1–3 O’CLOCK TRAP',
        title: 'Buford Complex (Do Not Repair)',
        shortSubtitle: 'Congenitally absent anterosuperior labrum paired with a thick cord-like MGHL.',
        definition: 'Normal anatomical variant (~1.5–2% of shoulders) where the 1–3 o’clock anterosuperior labrum is absent and replaced by a thickened, cord-like middle glenohumeral ligament.',
        onImaging: [
          'Axial PD-FS shows absent 1–3 o’clock labrum + thick round cord directly anterior to glenoid.',
          'Trace the cord superiorly to biceps anchor and inferiorly to subscapularis — 3–6 o’clock labrum is normal.',
        ],
        whatItMeans: 'DO NOT CALL A TEAR — surgical fixation of a Buford MGHL causes severe loss of external rotation.',
        fragments: ['Absent 1–3 labrum', 'Thick cord-like MGHL'],
      },
      {
        id: 'Bankart',
        pillLabel: 'Bankart',
        kicker: 'ANTERIOR INSTABILITY · 3–6 O’CLOCK',
        title: 'Classic Bankart Lesion',
        shortSubtitle: 'Detachment of the anteroinferior labrum with complete scapular periosteal tear.',
        definition: 'Avulsion of the 3–6 o’clock anteroinferior labroligamentous complex with rupture of the anterior scapular periosteum (± bony glenoid rim fracture).',
        onImaging: [
          'High-T2 fluid cleanly separating the 3–6 o’clock labrum from the anterior glenoid rim.',
          'Assess anterior glenoid rim bone loss % on en-face sagittal oblique slices.',
        ],
        whatItMeans: 'Standard arthroscopic Bankart suture-anchor repair when On-Track and glenoid bone loss < 13.5%.',
        fragments: ['Detached 3–6 labrum', 'Torn periosteum', 'Hill-Sachs'],
      },
      {
        id: 'Perthes',
        pillLabel: 'Perthes',
        kicker: 'ANTERIOR VARIANT · USE ABER VIEW',
        title: 'Perthes Lesion (Intact Periosteum)',
        shortSubtitle: 'Labral tear with medially stripped yet INTACT scapular periosteum.',
        definition: 'Anteroinferior labral avulsion where the scapular periosteum remains intact and holds the labrum near its normal rim position on neutral MRI.',
        onImaging: [
          'Frequently occult on neutral-position MRI because the intact periosteum tethers the labrum back in place.',
          'ABER (Abduction-External Rotation) positioning tensions the AIGHL and pulls the torn labrum open!',
        ],
        whatItMeans: 'Clinically unstable despite subtle neutral MRI — request ABER MRA when clinical apprehension is strong.',
        fragments: ['Torn 3–6 labrum', 'Intact stripped periosteum (ABER)'],
      },
      {
        id: 'ALPSA',
        pillLabel: 'ALPSA',
        kicker: 'CHRONIC INSTABILITY · MEDIALIZED',
        title: 'ALPSA (Periosteal Sleeve Avulsion)',
        shortSubtitle: 'Intact stripped periosteum allowing the torn labrum to roll medially & scar onto the glenoid neck.',
        definition: 'Anterior Labroligamentous Periosteal Sleeve Avulsion — a chronic "medialized Bankart" displaced medially and inferiorly onto the scapular neck.',
        onImaging: [
          'Empty 3–6 o’clock glenoid rim with a scarred nodular soft-tissue mass medially on the glenoid neck.',
          'Higher recurrence rate than acute Bankart.',
        ],
        whatItMeans: 'Surgeon must arthroscopically free and mobilize the scarred sleeve back up onto the glenoid rim.',
        fragments: ['Medialized scarred sleeve', 'Empty 3–6 glenoid rim'],
      },
      {
        id: 'GLAD',
        pillLabel: 'GLAD',
        kicker: 'PAIN > INSTABILITY · CHONDRAL',
        title: 'GLAD (Articular Disruption)',
        shortSubtitle: 'Superficial anterior labral flap tear continuous with a focal glenoid cartilage defect.',
        definition: 'Glenolabral Articular Disruption — forced adduction impact causing a superficial labral tear + adjacent glenoid articular cartilage divot while deep AIGHL stays intact.',
        onImaging: [
          'Focal cartilage loss directly adjacent to a nondisplaced anteroinferior labral tear.',
          'Search axillary pouch for displaced chondral loose bodies.',
        ],
        whatItMeans: 'Presents with anterior shoulder PAIN rather than dislocation; treated with chondroplasty/microfracture + debridement.',
        fragments: ['Superficial labral flap', 'Glenoid chondral defect'],
      },
      {
        id: 'HAGL',
        pillLabel: 'HAGL',
        kicker: 'CRITICAL MISS · CORONAL T2 J-SIGN',
        title: 'HAGL (Humeral IGHL Avulsion)',
        shortSubtitle: 'Avulsion of the inferior glenohumeral ligament from the HUMERAL neck ("J-sign").',
        definition: 'Humeral Avulsion of the Glenohumeral Ligament — tears the axillary pouch off the medial humeral neck instead of the glenoid.',
        onImaging: [
          'Coronal oblique T2-FS: normal U-shaped axillary pouch converts into a hanging "J-sign" with fluid leaking down the humeral shaft.',
          'Check subscapularis tendon (~65% concurrent tear) and exclude floating AIGHL.',
        ],
        whatItMeans: 'CRITICAL REPORT CALL: isolated arthroscopic Bankart repair fails if HAGL is missed — requires direct humeral IGHL reattachment.',
        fragments: ['Avulsed IGHL ("J-sign")', 'Medial humeral neck'],
      },
      {
        id: 'BHAGL',
        pillLabel: 'BHAGL',
        kicker: 'BONY HUMERAL AVULSION · CORTICAL FLECK',
        title: 'BHAGL (Bony Humeral IGHL Avulsion)',
        shortSubtitle: 'Humeral IGHL avulsion carrying a displaced medial humeral neck cortical bone fleck.',
        definition: 'Bony Humeral Avulsion of the Glenohumeral Ligament — avulses the IGHL together with a crescentic cortical bone fragment off the medial humeral neck.',
        onImaging: [
          'Radiograph / CT shows a sharp cortical bone fleck displaced inferiorly from the medial humeral neck donor bed.',
          'Coronal T2-FS confirms a drooping J-sign IGHL attached directly to the bone fleck.',
        ],
        whatItMeans: 'Directly signals humeral-sided capsular/osseous repair; do not mistake the bone fleck for a loose osseous Bankart fragment.',
        fragments: ['Avulsed IGHL ("J-sign")', 'Medial humeral bone fleck'],
      },
      {
        id: 'Hill-Sachs',
        pillLabel: 'Hill-Sachs',
        dividerAfter: true,
        kicker: 'BIPOLAR BONE LOSS · OFF-TRACK',
        title: 'Engaging Off-Track Hill-Sachs',
        shortSubtitle: 'Posterolateral humeral head impaction exceeding the Glenoid Track (HSI > 0.83D − d).',
        definition: 'Compression fracture of the posterolateral humeral head against the anterior glenoid rim during anterior dislocation; engages the glenoid rim in abduction-external rotation when Off-Track.',
        onImaging: [
          'True Hill-Sachs sits posterolaterally at or ABOVE the axial level of the coracoid tip.',
          'Compare Hill-Sachs Interval (HSI) against Glenoid Track (0.83 × D − d).',
        ],
        whatItMeans: 'Off-Track + < 13.5% glenoid loss → Bankart + posterior Remplissage; ≥ 13.5%–20% glenoid loss → Latarjet.',
        fragments: ['Posterolateral Hill-Sachs', 'Anterior glenoid rim'],
      },
      {
        id: 'SLAP',
        pillLabel: 'SLAP II',
        kicker: '11–1 O’CLOCK · BICEPS ANCHOR',
        title: 'SLAP II ("Oreo Cookie" Sign)',
        shortSubtitle: 'Superior labral detachment curving LATERALLY and extending posterior to biceps anchor.',
        definition: 'Superior Labrum Anterior-to-Posterior tear stripping the biceps anchor off the superior glenoid tubercle.',
        onImaging: [
          'Fluid > 2–3 mm curving LATERALLY (opposite to medial benign sublabral recess) and extending posterior to biceps.',
          'Check spinoglenoid notch for paralabral cyst → infraspinatus denervation.',
        ],
        whatItMeans: 'SLAP repair in young overhead athletes; biceps tenodesis often preferred in patients > 40 years.',
        fragments: ['Superior labrum (11–1)', 'Biceps anchor'],
      },
      {
        id: 'SLAP-IV',
        pillLabel: 'SLAP IV',
        dividerAfter: true,
        kicker: '11–1 O’CLOCK · BICEPS TENDON SPLIT',
        title: 'SLAP IV (Bucket-Handle + Biceps Split)',
        shortSubtitle: 'Bucket-handle superior labral tear propagating longitudinally UP into the biceps tendon.',
        definition: 'Snyder Type IV SLAP tear combining a displaced bucket-handle superior labral tear with a longitudinal split propagating directly into the long head of biceps tendon.',
        onImaging: [
          'Coronal/sagittal MRA shows displaced superior labral fragment plus linear fluid cleft splitting the proximal LHB tendon.',
          'Quantify % of biceps tendon cross-section involved (< 30% vs ≥ 30–50%).',
        ],
        whatItMeans: 'Involvement ≥ 30–50% of the biceps tendon cross-section strongly favors biceps tenodesis/tenotomy over isolated labral repair.',
        fragments: ['Bucket-handle labrum (11–1)', 'Split biceps tendon'],
      },
      {
        id: 'Reverse',
        pillLabel: 'Reverse',
        kicker: 'POSTERIOR INSTABILITY · 6–9 O’CLOCK',
        title: 'Reverse Bankart & McLaughlin',
        shortSubtitle: 'Posteroinferior labral tear paired with anteromedial humeral head impaction.',
        definition: 'Posterior dislocation injury (seizure, electric shock, weightlifter) detaching the 6–9 o’clock posterior labrum and impacting the anteromedial humeral head.',
        onImaging: [
          'Axial PD-FS shows posterior labral tear + anteromedial humeral trough; quantify glenoid retroversion (Friedman line).',
          'AP radiograph classic trap: fixed internal rotation "lightbulb sign."',
        ],
        whatItMeans: 'Posterior capsulolabral repair; Reverse Hill-Sachs 20–45% requires McLaughlin subscapularis transfer.',
        fragments: ['Posteroinferior labrum (6–9)', 'Posterior glenoid rim'],
      },
      {
        id: 'Kim',
        pillLabel: 'Kim',
        kicker: 'CONCEALED POSTERIOR · MARGINAL CRACK',
        title: 'Kim Lesion (Concealed 6–9 Tear)',
        shortSubtitle: 'Incomplete deep posteroinferior labral avulsion with intact superficial rim & marginal chondral crack.',
        definition: 'Concealed avulsion of the deep 6–9 o’clock posteroinferior labral base with a flattened labral contour and adjacent marginal posterior glenoid cartilage fissure while the superficial rim appears intact.',
        onImaging: [
          'Subtle deep posteroinferior base cleft + marginal chondral crack + loss of sharp posterior triangular height.',
          'Screen spinoglenoid notch for subtle posterior paralabral cyst (secondary clue!).',
        ],
        whatItMeans: 'Frequently missed on routine MRI — surgeon must probe and release the intact superficial rim arthroscopically to anchor the deep avulsion.',
        fragments: ['Deep 6–9 labral avulsion', 'Marginal chondral crack'],
      },
      {
        id: 'POLPSA',
        pillLabel: 'POLPSA',
        kicker: 'POSTERIOR SLEEVE · REDUNDANT POUCH',
        title: 'POLPSA (Posterior Periosteal Sleeve)',
        shortSubtitle: 'Posteroinferior labral avulsion medialized onto the posterior neck beneath an intact periosteum.',
        definition: 'Posterior Labrocapsular Periosteal Sleeve Avulsion — posterior analog of ALPSA where the 6–9 o’clock labrum strips medially along the posterior scapular neck inside an intact periosteal sleeve.',
        onImaging: [
          'Empty 6–9 o’clock posterior rim with medialized labral sleeve + redundant posterior capsular pouch.',
          'Check for chronic Bennett extra-articular ossification in throwing athletes.',
        ],
        whatItMeans: 'Requires arthroscopic sleeve mobilization back onto the posterior glenoid rim and posterior capsular plication.',
        fragments: ['Medialized 6–9 sleeve', 'Intact posterior periosteum'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 4–8. SCULPTED MSK & SPINE 3D STUDIOS: HIP FAI, KNEE MENISCUS, WRIST TFCC, LUMBAR SPINE, PELVIC RING
   * -------------------------------------------------------------------------- */
  HIP_STUDIO_DEF,
  MENISCUS_STUDIO_DEF,
  WRIST_STUDIO_DEF,
  SPINE_STUDIO_DEF,
  PELVIS_STUDIO_DEF,

  /* --------------------------------------------------------------------------
   * 9–12. CARDIAC/VASCULAR, ABDOMEN & HEAD-NECK 3D STUDIOS
   * -------------------------------------------------------------------------- */
  AORTA_STUDIO_DEF,
  RENAL_STUDIO_DEF,
  LIVER_STUDIO_DEF,
  NECK_STUDIO_DEF,

  /* --------------------------------------------------------------------------
   * 7. 3D BRAIN STUDIO — DEMENTIA & LOBAR ATROPHY SPECTRUM
   * -------------------------------------------------------------------------- */
  {
    id: 'neuro-dementia',
    organSystem: 'neuro',
    modalities: ['MRI'],
    regionBadge: '3D NEURO STUDIO · NEURODEGENERATION',
    titlePrefix: 'Dementia ',
    titleItalic: 'Lobar Atrophy 3D',
    tagline: 'Interactive 3D segmented Brain animating Hippocampal MTA, FTD knife-edge, NPH ventricles, PSP midbrain & CJD cortex',
    displacedLabel: 'Pathology',
    reducedLabel: 'Normal Brain',
    xrayLabel: 'Glass MRI Mode',
    realCaseImage: '/cases/neuro/dementia-ftd-mri-pet.jpg',
    realCaseTitle: 'Clinical Dementia Correlation · FTD MRI & FDG-PET',
    audioUrl: '/audio/curriculum/neuro-dementia-spectrum/slide-01.mp3',
    cameras: [
      { id: 'ap', label: 'Coronal Cut', pos: [0.15, 0.35, 4.4], target: [0, -0.02, 0] },
      { id: 'lat', label: 'Sagittal Open', pos: [-4.2, 0.35, 1.25], target: [0, -0.04, 0] },
      { id: 'above', label: 'Axial Cutaway', pos: [0.35, 3.75, 2.35], target: [0, -0.04, 0] },
    ],
    classification: {
      whyUsed: 'Transforms subjective dementia reads into quantitative anatomical pattern recognition: exclude reversible NPH first, then separate AD, FTD, PSP, MSA, and CJD.',
      gradedOn: 'Scheltens MTA (0–4), Koedam parietal (0–3), Fazekas WMH (0–3), Evans Index + Callosal angle (< 90°), and SWI ARIA-H microbleed count.',
      readingIt: 'Use glass-cortex mode or Explode to inspect deep hippocampi, ventricles, and midbrain tegmentum directly in 3D.',
      pitfalls: 'Never confuse shunt-responsive NPH (tight high sulci DESH + callosal angle < 90°) with ex-vacuo atrophy (wide high sulci + callosal angle > 100°).',
    },
    dictationTemplate:
      'MRI BRAIN (DEMENTIA PROTOCOL)\nVISUAL RATINGS: MTA Right 3 / Left 3, Koedam 2, Fazekas 1, Evans Index 0.26, SWI microbleeds 0.\nIMPRESSION: Bilateral medial temporal and posterior parietal atrophy supporting Alzheimer Disease; no NPH/DESH or ARIA-H contraindications.',
    types: [
      {
        id: 'Normal',
        pillLabel: 'Normal',
        kicker: 'BASELINE · INTACT BRAIN',
        title: 'Normal Cortical & Hippocampal Volume',
        shortSubtitle: 'Full hippocampi (MTA 0), symmetric lobar sulci, normal ventricular caliber, and intact brainstem.',
        definition: 'Normal baseline 3D neuroanatomy with preserved medial temporal, frontotemporal, parietal, and brainstem volumes.',
        onImaging: ['MTA 0, Koedam 0, Evans Index < 0.30, normal midbrain-to-pons ratio.'],
        whatItMeans: 'Toggle Explode to separate the 8 cortical lobes and inspect the deep hippocampi, corpus callosum, and ventricles.',
        fragments: ['8 Cortical Lobes', 'Hippocampi', 'Ventricles', 'Brainstem'],
      },
      {
        id: 'Alzheimer',
        pillLabel: 'Alzheimer',
        kicker: 'ALZHEIMER DISEASE · MTA + KOEDAM',
        title: 'Medial Temporal & Parietal Atrophy',
        shortSubtitle: 'Bilateral hippocampal shrinkage (Scheltens MTA ≥ 2–3) + precuneus/parietal atrophy.',
        definition: 'Symmetric medial temporal lobe and hippocampal atrophy paired with posterior cingulate/precuneus widening.',
        onImaging: [
          'Coronal T1 perpendicular to hippocampus: widened choroid fissure & temporal horn (MTA ≥ 2 if < 75y, ≥ 3 if ≥ 75y).',
          'Count lobar SWI microbleeds (≥ 4–5 = ARIA-H hemorrhage risk for anti-amyloid therapy).',
        ],
        whatItMeans: 'Classic AD pattern; quantitative MTA + SWI microbleed count directly guides anti-amyloid eligibility.',
        fragments: ['Atrophied Hippocampi (MTA 3–4)', 'Parietal Lobes (Koedam)'],
      },
      {
        id: 'FTD',
        pillLabel: 'FTD',
        kicker: 'FRONTOTEMPORAL · KNIFE-EDGE',
        title: 'Asymmetric Frontotemporal Atrophy',
        shortSubtitle: 'Severe asymmetric "knife-edge" frontal and anterior temporal pole atrophy sparing posterior cortex.',
        definition: 'Frontotemporal lobar degeneration characterized by sharp asymmetric frontal and/or anterior temporal pole volume loss.',
        onImaging: [
          'Dramatic anterior temporal / frontal sulcal widening with spared occipital & posterior parietal lobes.',
          'FDG-PET confirms matching frontotemporal hypometabolism.',
        ],
        whatItMeans: 'Avoid cholinesterase inhibitors (can worsen FTD behavioral symptoms); refer for neurocognitive phenotyping.',
        fragments: ['Atrophied Frontal Lobes', 'Asymmetric Anterior Temporal'],
      },
      {
        id: 'NPH',
        pillLabel: 'NPH',
        dividerAfter: true,
        kicker: 'REVERSIBLE · SHUNT-RESPONSIVE',
        title: 'Normal Pressure Hydrocephalus (DESH)',
        shortSubtitle: 'Ventriculomegaly (Evans > 0.30) + tight high-convexity sulci + acute callosal angle (< 90°).',
        definition: 'Communicating hydrocephalus with Disproportionately Enlarged Subarachnoid Space Hydrocephalus (DESH) causing gait apraxia, dementia, and incontinence.',
        onImaging: [
          'Evans Index > 0.30 + enlarged Sylvian fissures + compressed high-convexity sulci.',
          'Coronal callosal angle at posterior commissure < 90° (vs > 100° in atrophy).',
        ],
        whatItMeans: 'Reversible dementia — high-volume lumbar puncture trial and ventriculoperitoneal shunt evaluation.',
        fragments: ['Enlarged Ventricles (Evans > 0.30)', 'Tight High Convexity (DESH)'],
      },
      {
        id: 'PSP',
        pillLabel: 'PSP',
        kicker: 'PARKINSONIAN · MIDBRAIN',
        title: 'Progressive Supranuclear Palsy',
        shortSubtitle: 'Selective midbrain tegmental atrophy ("Hummingbird" sagittal & "Mickey Mouse" axial).',
        definition: 'Tauopathy causing vertical gaze palsy and early falls with striking midbrain atrophy relative to a preserved pons.',
        onImaging: ['Sagittal Hummingbird / King Penguin sign; MR Parkinsonism Index (MRPI) > 13.5.'],
        whatItMeans: 'Separates PSP from idiopathic Parkinson disease and MSA.',
        fragments: ['Atrophied Midbrain (Hummingbird)'],
      },
      {
        id: 'MSA',
        pillLabel: 'MSA',
        kicker: 'PARKINSONIAN · PONS & CEREBELLUM',
        title: 'Multiple System Atrophy (Hot Cross Bun)',
        shortSubtitle: 'Pontocerebellar atrophy with cruciform pontine T2 hyperintensity (MSA-C) or putaminal rim (MSA-P).',
        definition: 'Alpha-synucleinopathy causing autonomic failure + ataxia/parkinsonism with selective degeneration of transverse pontocerebellar fibers.',
        onImaging: ['Pontine "Hot Cross Bun" T2 sign + middle cerebellar peduncle & cerebellar atrophy.'],
        whatItMeans: 'Poor levodopa response; alerts neurology to autonomic & laryngeal stridor monitoring.',
        fragments: ['Pons (Hot Cross Bun)', 'Atrophied Cerebellum'],
      },
      {
        id: 'CJD',
        pillLabel: 'CJD',
        kicker: 'RAPIDLY PROGRESSIVE · DWI EMERGENCY',
        title: 'Creutzfeldt-Jakob Disease',
        shortSubtitle: 'Asymmetric DWI > FLAIR cortical ribboning + caudate/putamen or pulvinar restriction.',
        definition: 'Prion neurodegenerative emergency presenting with rapidly progressive dementia and myoclonus.',
        onImaging: ['Bright DWI / dark ADC cortical ribboning sparing perirolandic cortex ± pulvinar "hockey-stick" sign.'],
        whatItMeans: 'Immediate neurology notification, CSF RT-QuIC testing, and surgical instrument precautions.',
        fragments: ['Asymmetric Cortical Ribbon (DWI)'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 5. 3D BRAIN STUDIO — LEUKODYSTROPHIES (VAN DER KNAAP ALGORITHM)
   * -------------------------------------------------------------------------- */
  {
    id: 'neuro-leukodystrophy',
    organSystem: 'neuro',
    modalities: ['MRI'],
    regionBadge: '3D NEURO STUDIO · WHITE MATTER',
    titlePrefix: 'Leukodystrophies ',
    titleItalic: '3D White Matter',
    tagline: 'Translucent 3D Glass Brain mapping X-ALD splenium, MLD tigroid, Canavan U-fibers, Alexander frontal & ADLD brainstem',
    displacedLabel: 'Highlight Tracts',
    reducedLabel: 'Baseline',
    xrayLabel: 'Glass MRI Mode',
    realCaseImage: '/cases/neuro/leukodystrophy-wm-mri.jpg',
    realCaseTitle: 'Clinical Leukodystrophy Correlation · ADLD Brainstem & MCP MRI',
    audioUrl: '/audio/curriculum/neuro-leukodystrophies/slide-01.mp3',
    cameras: [
      { id: 'ap', label: 'Coronal Cut', pos: [0.15, 0.35, 4.4], target: [0, -0.02, 0] },
      { id: 'lat', label: 'Sagittal Open', pos: [-4.2, 0.35, 1.25], target: [0, -0.04, 0] },
      { id: 'above', label: 'Axial Cutaway', pos: [0.35, 3.75, 2.35], target: [0, -0.04, 0] },
    ],
    classification: {
      whyUsed: 'Applies the 3-step Van der Knaap white matter algorithm in 3D: T1 hypomyelination vs demyelination, symmetry, and exact anatomical gradient.',
      gradedOn: 'Posterior/splenium (X-ALD), Periventricular U-fiber sparing (MLD), Diffuse U-fibers + NAA (Canavan), Frontal (Alexander), and Brainstem/MCP (ADLD).',
      readingIt: 'Inspect the glass 3D cortex from sagittal and axial views to immediately lock in the anterior-to-posterior and deep-to-U-fiber white matter gradient.',
      pitfalls: 'Never dismiss symmetric confluent white matter disease in patients < 50 as "microvascular ischemia."',
    },
    dictationTemplate:
      'MRI BRAIN (WHITE MATTER)\nPATTERN: Symmetric confluent parieto-occipital and splenial white matter demyelination with leading-edge contrast enhancement (X-ALD).\nIMPRESSION: Characteristic cerebral X-linked Adrenoleukodystrophy; recommend urgent VLCFA, Loes scoring, and HSCT evaluation.',
    types: [
      {
        id: 'X-ALD',
        pillLabel: 'X-ALD',
        kicker: 'POSTERIOR + SPLENIUM · ENHANCING EDGE',
        title: 'X-Linked Adrenoleukodystrophy',
        shortSubtitle: 'Symmetric parieto-occipital + corpus callosum splenium with 3 zones & leading-edge enhancement.',
        definition: 'Peroxisomal ABCD1 disorder accumulating VLCFAs with classic posterior-to-anterior demyelination.',
        onImaging: ['Splenium + parieto-occipital T2 hyperintensity with crisp garland-like leading-edge enhancement; spares U-fibers.'],
        whatItMeans: 'Calculate Loes score (< 9 with enhancement = urgent HSCT / gene therapy window!).',
        fragments: ['Splenium (Leading Edge)', 'Parieto-occipital WM'],
      },
      {
        id: 'MLD',
        pillLabel: 'MLD',
        kicker: 'PERIVENTRICULAR · TIGROID SPARING',
        title: 'Metachromatic Leukodystrophy',
        shortSubtitle: 'Butterfly periventricular T2 hyperintensity with radial "tigroid" stripes, U-fiber sparing & NO enhancement.',
        definition: 'Lysosomal arylsulfatase A deficiency causing symmetric confluent periventricular demyelination.',
        onImaging: ['Preserved dark perivascular myelin dots/stripes ("tigroid / leopard-skin") + spared U-fibers + zero enhancement.'],
        whatItMeans: 'Confirm arylsulfatase A levels; early pre-symptomatic gene therapy / HSCT.',
        fragments: ['Periventricular Butterfly WM', 'Spared U-Fibers'],
      },
      {
        id: 'Canavan',
        pillLabel: 'Canavan',
        kicker: 'DIFFUSE U-FIBERS + MACROCEPHALY',
        title: 'Canavan Disease (NAA MRS Peak)',
        shortSubtitle: 'Early diffuse subcortical U-fiber involvement + macrocephaly + towering 2.0 ppm NAA peak.',
        definition: 'Aspartoacylase (ASPA) deficiency causing spongy white matter degeneration and N-acetylaspartate accumulation.',
        onImaging: ['Diffuse U-fiber, globus pallidus, and thalamic T2 brightness + pathognomonic elevated NAA peak on MRS.'],
        whatItMeans: 'MRS confirms diagnosis non-invasively; guides ASPA genetic testing.',
        fragments: ['Diffuse Subcortical U-Fibers', 'Macrocephaly + NAA Peak'],
      },
      {
        id: 'Alexander',
        pillLabel: 'Alexander',
        kicker: 'FRONTAL PREDOMINANCE + RIM',
        title: 'Alexander Disease (GFAP)',
        shortSubtitle: 'Symmetric FRONTAL white matter + periventricular rim + tadpole brainstem + enhancement.',
        definition: 'GFAP astrocytopathy with Rosenthal fibers producing frontal-predominant demyelination and macrocephaly.',
        onImaging: ['Frontal lobe predominance + T2-dark/T1-bright periventricular rim + basal ganglia swelling & enhancement.'],
        whatItMeans: 'Directs GFAP genetic confirmation.',
        fragments: ['Frontal White Matter', 'Periventricular Rim'],
      },
      {
        id: 'ADLD',
        pillLabel: 'ADLD',
        kicker: 'ADULT-ONSET · MCP & CORTICOSPINAL',
        title: 'Autosomal Dominant Leukodystrophy',
        shortSubtitle: 'Symmetric middle cerebellar peduncles, brainstem corticospinal tracts, and cervical spinal cord.',
        definition: 'Adult-onset LMNB1 duplication causing autonomic dysfunction and pyramidal ataxia.',
        onImaging: ['Bilateral MCP + descending corticospinal tract T2 hyperintensity + cervical cord involvement; no enhancement.'],
        whatItMeans: 'Prevents misdiagnosis as primary progressive MS; guides LMNB1 testing.',
        fragments: ['Brainstem CST & MCP', 'Cerebellum'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 6. 3D BRAIN STUDIO — CNS INFECTIONS IN HIV & AIDS
   * -------------------------------------------------------------------------- */
  {
    id: 'neuro-hiv-cns',
    organSystem: 'neuro',
    modalities: ['MRI', 'CT'],
    regionBadge: '3D NEURO STUDIO · IMMUNOCOMPROMISED CNS',
    titlePrefix: 'HIV CNS ',
    titleItalic: 'Infections 3D',
    tagline: 'Interactive 3D Glass Brain mapping Toxoplasmosis vs PCNSL, PML U-fibers, HIV Encephalopathy, Cryptococcus & CNS TB',
    displacedLabel: 'Show Lesions',
    reducedLabel: 'Baseline',
    xrayLabel: 'Glass MRI Mode',
    realCaseImage: '/cases/neuro/hiv-cns-toxoplasmosis.jpg',
    realCaseTitle: 'Clinical HIV CNS Correlation · Multifocal Toxoplasmosis',
    audioUrl: '/audio/curriculum/neuro-cns-infections-hiv/slide-01.mp3',
    cameras: [
      { id: 'ap', label: 'Coronal Cut', pos: [0.15, 0.35, 4.4], target: [0, -0.02, 0] },
      { id: 'lat', label: 'Sagittal Open', pos: [-4.2, 0.35, 1.25], target: [0, -0.04, 0] },
      { id: 'above', label: 'Axial Cutaway', pos: [0.35, 3.75, 2.35], target: [0, -0.04, 0] },
    ],
    classification: {
      whyUsed: 'Splits immunocompromised CNS emergencies instantly by spatial 3D topography, mass effect, DWI/ADC, and perfusion rCBV.',
      gradedOn: 'Basal ganglia multiple rings (Toxo) vs Periventricular butterfly (PCNSL) vs Asymmetric U-fiber (PML) vs Symmetric U-fiber sparing (HIVE) vs Basal cisterns (TB).',
      readingIt: 'Orbit the 3D Glass Brain to contrast multiple corticomedullary/basal ganglia Toxoplasmosis rings against solitary periventricular corpus callosum PCNSL.',
      pitfalls: 'Do NOT give steroids before biopsy if PCNSL is suspected (lyses lymphoma cells); watch for sudden PML-IRIS enhancement after starting ART.',
    },
    dictationTemplate:
      'MRI BRAIN W/WO + PERFUSION (HIV)\nFINDINGS: Multiple bilateral basal ganglia & corticomedullary ring-enhancing lesions with eccentric target sign, low perfusion rCBV, and no central DWI restriction.\nIMPRESSION: Cerebral Toxoplasmosis favored over PCNSL; recommend 2-week empiric therapy and repeat MRI.',
    types: [
      {
        id: 'Toxoplasmosis',
        pillLabel: 'Toxo',
        kicker: 'CD4 < 100 · BASAL GANGLIA RINGS',
        title: 'Cerebral Toxoplasmosis',
        shortSubtitle: 'Multiple basal ganglia / grey-white junction ring-enhancing lesions with eccentric target & LOW rCBV.',
        definition: 'Most common opportunistic mass lesion in AIDS; multifocal necrotizing abscesses with dramatic vasogenic edema.',
        onImaging: ['Multiple rings in basal ganglia/corticomedullary junction + eccentric target sign + LOW perfusion rCBV.'],
        whatItMeans: '2-week empiric anti-Toxoplasma trial + repeat MRI confirms diagnosis without biopsy.',
        fragments: ['Basal Ganglia Ring Lesions', 'Corticomedullary Edema'],
      },
      {
        id: 'PCNSL',
        pillLabel: 'PCNSL',
        dividerAfter: true,
        kicker: 'CD4 < 50 · PERIVENTRICULAR BUTTERFLY',
        title: 'Primary CNS Lymphoma (EBV+)',
        shortSubtitle: 'Solitary periventricular / corpus callosum butterfly mass; DARK ADC, HIGH rCBV & FDG-PET hot.',
        definition: 'EBV-driven B-cell lymphoma crossing the corpus callosum or lining the ventricular ependyma.',
        onImaging: ['Hyperdense CT, hypercellular DARK ADC, HIGH perfusion rCBV, intense FDG-PET avidity.'],
        whatItMeans: 'Hold steroids before stereotactic biopsy if clinically safe.',
        fragments: ['Corpus Callosum Butterfly Mass', 'Periventricular Spread'],
      },
      {
        id: 'PML',
        pillLabel: 'PML',
        kicker: 'JC VIRUS · ASYMMETRIC U-FIBERS',
        title: 'Progressive Multifocal Leukoencephalopathy',
        shortSubtitle: 'Asymmetric subcortical U-fiber T2-bright / T1-dark plaques with NO mass effect & NO enhancement.',
        definition: 'JC virus oligodendrocyte demyelination hugging the scalloped subcortical U-fibers.',
        onImaging: ['Asymmetric parieto-occipital/frontal U-fiber involvement; zero mass effect; zero enhancement (unless IRIS!).'],
        whatItMeans: 'Confirm with CSF JC virus PCR; optimize ART immediately.',
        fragments: ['Asymmetric U-Fiber Plaque'],
      },
      {
        id: 'HIV-Enceph',
        pillLabel: 'HIV Enceph',
        kicker: 'HAND · SYMMETRIC U-FIBER SPARING',
        title: 'HIV Encephalopathy',
        shortSubtitle: 'Symmetric confluent periventricular white matter SPARING U-fibers + global atrophy.',
        definition: 'Direct HIV neurocognitive white matter injury without mass effect or enhancement.',
        onImaging: ['Symmetric periventricular FLAIR hyperintensity strictly sparing subcortical U-fibers + diffuse atrophy.'],
        whatItMeans: 'Optimize CNS-penetrating ART; contrast sharply with asymmetric U-fiber PML.',
        fragments: ['Symmetric Periventricular WM', 'Spared U-Fibers'],
      },
      {
        id: 'Cryptococcus',
        pillLabel: 'Crypto',
        kicker: 'CD4 < 100 · VIRCHOW-ROBIN SPACES',
        title: 'Cryptococcal Gelatinous Pseudocysts',
        shortSubtitle: 'Clustered "soap-bubble" T2-bright mucoid cysts in basal ganglia perivascular spaces.',
        definition: 'Fungal meningitis tracking into basal ganglia Virchow-Robin spaces producing non-enhancing gelatinous pseudocysts.',
        onImaging: ['Clustered T2-bright, FLAIR-suppressing/intermediate "soap-bubble" basal ganglia cysts with minimal enhancement.'],
        whatItMeans: 'Urgent CSF Cryptococcal Antigen (CrAg) + amphotericin B / flucytosine.',
        fragments: ['Basal Ganglia Soap-Bubble Pseudocysts'],
      },
      {
        id: 'CNS-TB',
        pillLabel: 'CNS TB',
        kicker: 'BASAL CISTERNS · ENDARTERITIS',
        title: 'CNS Tuberculosis & Meningitis',
        shortSubtitle: 'Thick basal cistern leptomeningeal enhancement + communicating hydrocephalus + basal ganglia infarcts.',
        definition: 'Mycobacterium tuberculosis basal exudative meningitis causing obliterative endarteritis of lenticulostriate perforators.',
        onImaging: ['Thick basal cistern enhancement + hydrocephalus + acute DWI basal ganglia infarcts + T2-dark tuberculomas.'],
        whatItMeans: 'Immediate RIPE anti-TB therapy + adjunctive dexamethasone.',
        fragments: ['Basal Cistern Exudate', 'Perforator Infarct Risk'],
      },
    ],
  },

  /* --------------------------------------------------------------------------
   * 16. 3D NEUROVASCULAR STUDIO — CIRCLE OF WILLIS, STROKE & HEMORRHAGE
   * -------------------------------------------------------------------------- */
  STROKE_STUDIO_DEF,
];

export function getStudio3DDefinition(id: string): Studio3DDefinition | undefined {
  return STUDIO_3D_CATALOG.find((s) => s.id === id);
}
