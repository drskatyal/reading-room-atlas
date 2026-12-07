import { useState } from 'react';
import { BookOpenCheck, ShieldAlert, Sparkles, X } from 'lucide-react';
import type { JointId } from '../types/atlas';

interface SchematicStage {
  id: string;
  code: string;
  label: string;
  mriSign: string;
  registrarRule: string;
  consultantImpact: string;
  severity: 'normal' | 'moderate' | 'high' | 'critical';
}

interface JointSchematicSpec {
  eyebrow: string;
  title: string;
  subtitle: string;
  mentalModelLabel: string;
  stages: SchematicStage[];
  dictationPearls: string[];
}

const JOINT_SCHEMATICS: Record<JointId, JointSchematicSpec> = {
  ankle: {
    eyebrow: 'FIRST PRINCIPLES · BIOMECHANICS & GRADING',
    title: 'Lateral Instability Cascade & Hepple OLT Matrix',
    subtitle: 'Click any tier to correlate MRI signs, registrar grading criteria, and surgical management triggers.',
    mentalModelLabel: 'INVERSION FAILURE ORDER: ATFL → CFL → PTFL → SYNDESMOSIS',
    stages: [
      {
        id: 'atfl',
        code: 'STAGE 1 · ATFL',
        label: 'Anterior Talofibular Ligament',
        mriSign: 'Axial PD-FS at comma-shaped fibula: fiber discontinuity, laxity, or fluid extravasation into anterolateral gutter.',
        registrarRule: 'Grade I (periligamentous edema), Grade II (partial thinning/intrasubstance fluid), Grade III (complete rupture).',
        consultantImpact: 'Isolated Grade III ATFL tears usually rehab conservatively; look for anterolateral gutter scar (meniscoid lesion) in chronic pain.',
        severity: 'moderate',
      },
      {
        id: 'cfl',
        code: 'STAGE 2 · CFL',
        label: 'Calcaneofibular Ligament',
        mriSign: 'Coronal/Axial STIR: fluid spilling directly from the tibiotalar joint into the peroneal tendon sheath.',
        registrarRule: 'CFL forms the floor of the peroneal sheath; deep sheath effusion without peroneal tendinosis is a classic indirect CFL sign.',
        consultantImpact: 'Combined ATFL + CFL rupture markedly increases chronic mechanical instability and Broström-Gould repair consideration.',
        severity: 'high',
      },
      {
        id: 'synd',
        code: 'HIGH ANKLE · AITFL',
        label: 'Syndesmotic Ring (AITFL / IOL / PITFL)',
        mriSign: 'Axial PD-FS 1 cm above plafond: AITFL tear + distal tibiofibular clear space widening (> 4 mm) + interosseous membrane edema.',
        registrarRule: 'Always check the proximal fibula on radiographs if syndesmosis + deltoid are both torn (Maisonneuve fracture).',
        consultantImpact: 'Unstable syndesmosis requires TightRope / syndesmotic screw fixation — missed high-ankle tears double recovery time.',
        severity: 'critical',
      },
      {
        id: 'hepple',
        code: 'HEPPLE III–V · OLT',
        label: 'Talar Dome Osteochondral Stability',
        mriSign: 'Coronal STIR: high-T2 fluid rim undermining the progeny fragment or subchondral cyst > 5 mm.',
        registrarRule: 'Stage I (edema only), IIa/IIb (fracture ± edema), III (detached non-displaced), IV (displaced loose body), V (subchondral cyst).',
        consultantImpact: 'Stability drives surgery: circumferential fluid rim or > 5 mm cyst means unstable — report 3-plane size in mm for OATS/microfracture planning.',
        severity: 'critical',
      },
    ],
    dictationPearls: [
      'Always state ATFL, CFL, PTFL, AITFL/PITFL, and Deep vs Superficial Deltoid explicitly.',
      'Differentiate corticated os subfibulare from acute fibular tip avulsion by checking marrow edema.',
      'In Achilles rupture, measure exact neutral-position stump gap (cm) and confirm Plantaris integrity.',
    ],
  },
  knee: {
    eyebrow: 'FIRST PRINCIPLES · STOLLER & PIVOT-SHIFT',
    title: 'Meniscal Tear Geometries & ACL Pivot-Shift Cascade',
    subtitle: 'Interactive registrar-to-consultant decision matrix for knee internal derangement.',
    mentalModelLabel: 'TWO-SLICE TOUCH RULE + BONE BRUISE FOOTPRINTS',
    stages: [
      {
        id: 'meniscus-touch',
        code: 'ISAKOS · SURFACE',
        label: 'Two-Slice Touch Rule & Tear Plane',
        mriSign: 'Linear high PD/T2 signal unequivocally breaching superior or inferior meniscal surface on ≥ 2 consecutive slices.',
        registrarRule: 'Classify orientation: Longitudinal (vertical), Horizontal (cleavage), Radial (disrupts hoop stress), or Complex.',
        consultantImpact: 'Radial tears > 50% width and root tears abolish hoop stress; report meniscal extrusion > 3 mm on mid-coronal slice.',
        severity: 'moderate',
      },
      {
        id: 'root',
        code: 'CRITICAL · ROOT',
        label: 'Posterior Medial Meniscal Root & Ghost Sign',
        mriSign: 'Empty triangular space ("ghost sign") on consecutive sagittal slices + vertical cleft at posterior tibial attachment on coronal T2-FS.',
        registrarRule: 'Inspect the 3 slices immediately medial to the PCL tibial insertion on EVERY knee MRI.',
        consultantImpact: 'Biomechanically equivalent to total meniscectomy; rapidly precipitates subchondral insufficiency fracture (SIFK) unless repaired.',
        severity: 'critical',
      },
      {
        id: 'acl',
        code: 'PIVOT-SHIFT · ACL',
        label: 'ACL Rupture & Secondary Signs',
        mriSign: 'Discontinuity/flattening relative to Blumensaat line + kissing lateral femoral sulcus & posterolateral tibial plateau contusions.',
        registrarRule: 'Anterior tibial translation > 7 mm, PCL buckling, and uncovered posterior horn of lateral meniscus confirm functional instability.',
        consultantImpact: 'Always screen the posterior medial meniscocapsular junction for a hidden RAMP lesion (missed on standard anterior arthroscopy!).',
        severity: 'critical',
      },
      {
        id: 'plc',
        code: 'BLIND SPOT · PLC',
        label: 'Posterolateral Corner & Arcuate Sign',
        mriSign: 'Fibular styloid avulsion marrow edema + LCL, popliteus tendon, and biceps femoris avulsion on coronal/axial PD-FS.',
        registrarRule: 'Check the fibular head on every ACL/PCL tear — an unrecognized PLC tear causes ACL graft failure.',
        consultantImpact: 'Grade III PLC injury requires staged or concurrent anatomic reconstruction alongside cruciate surgery.',
        severity: 'high',
      },
    ],
    dictationPearls: [
      'Quantify medial/lateral meniscal extrusion in mm and explicitly clear both posterior roots.',
      'Report presence/absence of posteromedial ramp lesion on every acute ACL rupture.',
      'Grade chondral defects using modified Outerbridge (I–IV) with AP × ML dimensions in mm.',
    ],
  },
  shoulder: {
    eyebrow: 'FIRST PRINCIPLES · CUFF & GLENOID CLOCKFACE',
    title: 'Rotator Cuff Grading (Patte/Goutallier) & Labral Clockface',
    subtitle: 'Surgical planning metrics every shoulder orthopedist expects in a consultant report.',
    mentalModelLabel: 'CUFF RETRACTION + FATTY ATROPHY + GLENOID TRACK',
    stages: [
      {
        id: 'cuff-tear',
        code: 'PATTE 1–3 · CUFF',
        label: 'Full-Thickness Supraspinatus Tear',
        mriSign: 'Fluid-filled tendon gap extending from articular to bursal surface on oblique coronal T2-FS.',
        registrarRule: 'Report AP tear width (mm), medial retraction (Patte 1: footprint, Patte 2: humeral head, Patte 3: glenoid), and delamination.',
        consultantImpact: 'Delaminated articular vs bursal layers and retraction past the glenoid rim drastically alter repairability.',
        severity: 'high',
      },
      {
        id: 'goutallier',
        code: 'GOUTALLIER 0–4',
        label: 'Muscle Fatty Infiltration (Sagittal T1 Y-View)',
        mriSign: 'Evaluate on the most lateral sagittal oblique T1 slice where scapular spine contacts the coracoid (Y-view).',
        registrarRule: 'Grade 0 (no fat), 1 (streaks), 2 (muscle > fat), 3 (muscle = fat), 4 (fat > muscle).',
        consultantImpact: 'Goutallier ≥ 3 predicts high re-tear rates after cuff repair and pushes surgeons toward reverse total shoulder arthroplasty.',
        severity: 'critical',
      },
      {
        id: 'bankart',
        code: '3–6 O’CLOCK · LABRUM',
        label: 'Bankart Variants & On-Track/Off-Track Hill-Sachs',
        mriSign: 'Anteroinferior labroligamentous avulsion (3–6 o’clock) + posterosuperior humeral head impaction (Hill-Sachs).',
        registrarRule: 'Distinguish Bankart (torn periosteum), Perthes (intact periosteum), ALPSA (medially sleeve-displaced), and GLAD (cartilage defect).',
        consultantImpact: 'Measure glenoid bone loss (%) and Hill-Sachs interval — > 13.5–20% glenoid loss or off-track lesion triggers Latarjet bone block.',
        severity: 'critical',
      },
      {
        id: 'variants',
        code: 'PITFALL · 1–3 O’CLOCK',
        label: 'Sublabral Foramen & Buford Complex',
        mriSign: 'Absent anterosuperior labrum (1–3 o’clock) paired with a thick cord-like middle glenohumeral ligament (MGHL).',
        registrarRule: 'Normal variant above the equator (never extends posterior to biceps anchor or inferior to 3 o’clock).',
        consultantImpact: 'Do NOT call a Buford complex a tear — surgical fixation causes severe loss of external rotation.',
        severity: 'normal',
      },
    ],
    dictationPearls: [
      'Every cuff tear report needs: partial vs full-thickness, AP width (mm), Patte retraction, and Goutallier grade on Sagittal T1.',
      'Always clear the biceps pulley (SGHL/CHL) and superior subscapularis when long head biceps subluxates medially.',
      'Check the axillary pouch for HAGL ("J-sign" fluid extravasation) in every anterior dislocation.',
    ],
  },
  wrist: {
    eyebrow: 'FIRST PRINCIPLES · PALMER TFCC & CARPAL ARCS',
    title: 'TFCC Palmer Classification & Scapholunate Instability',
    subtitle: 'Systematic wrist MRI framework for ulnar-sided pain and carpal instability.',
    mentalModelLabel: 'GILULA ARCS → SL/LT LIGAMENTS → PALMER TFCC',
    stages: [
      {
        id: 'palmer1',
        code: 'PALMER 1A–1D',
        label: 'Traumatic TFCC Tears',
        mriSign: 'Coronal T2-FS / GRE: fluid slit through central disk (1A) or ulnar foveal/styloid avulsion (1B).',
        registrarRule: '1A: central avascular slit; 1B: ulnar foveal attachment (DRUJ instability!); 1C: volar ulnocarpal; 1D: radial sigmoid notch.',
        consultantImpact: 'Palmer 1B foveal tears destabilize the DRUJ and require arthroscopic foveal reattachment; 1A central tears are debrided.',
        severity: 'critical',
      },
      {
        id: 'palmer2',
        code: 'PALMER 2A–2E',
        label: 'Ulnar Impaction Syndrome (Degenerative)',
        mriSign: 'Positive ulnar variance + central TFCC thinning/perforation + proximal ulnar lunate marrow edema & subchondral cysts.',
        registrarRule: 'Progresses from 2A (TFCC wear) → 2B (+ lunate/ulnar chondromalacia) → 2C (+ perforation) → 2D (+ LT tear) → 2E (+ OA).',
        consultantImpact: 'Report ulnar variance in mm and lunate/triquetral marrow edema to guide ulnar shortening osteotomy vs wafer procedure.',
        severity: 'high',
      },
      {
        id: 'sl-disi',
        code: 'INSTABILITY · DISI',
        label: 'Scapholunate Ligament & DISI Deformity',
        mriSign: 'Coronal GRE: dorsal band disruption (biomechanically strongest!) + sagittal dorsal lunate tilt (SL angle > 60°).',
        registrarRule: 'Central membranous SL perforations are common with age; only DORSAL band rupture causes true DISI instability.',
        consultantImpact: 'Unrepaired dorsal SL tear progresses predictably to SLAC wrist osteoarthritis.',
        severity: 'critical',
      },
    ],
    dictationPearls: [
      'Always separate dorsal vs membranous vs volar bands when reporting scapholunate tears.',
      'Check the scaphoid proximal pole on Coronal T1 for low-signal AVN in every waist fracture.',
      'Measure ECU tendon position in the ulnar groove — volar subluxation indicates subsheath tear.',
    ],
  },
  elbow: {
    eyebrow: 'FIRST PRINCIPLES · VALGUS & PLRI',
    title: 'UCL Valgus Overload & Posterolateral Rotatory Instability',
    subtitle: 'Medial vs lateral stabilizer failure patterns and classic capitellar pitfalls.',
    mentalModelLabel: 'MEDIAL UCL (VALGUS) vs LATERAL LUCL (PLRI)',
    stages: [
      {
        id: 'ucl',
        code: 'MEDIAL · T-SIGN',
        label: 'UCL Anterior Bundle & Undersurface T-Sign',
        mriSign: 'Coronal T2-FS: fluid dissecting between the sublime tubercle and deep fibers of the UCL anterior bundle ("T-sign").',
        registrarRule: 'The anterior bundle is the primary valgus stabilizer from 20°–120° flexion; inspect both humeral origin and sublime tubercle.',
        consultantImpact: 'Distinguish partial undersurface vs full-thickness tear and check ulnar nerve edema in the cubital tunnel for Tommy John planning.',
        severity: 'critical',
      },
      {
        id: 'lucl',
        code: 'LATERAL · PLRI',
        label: 'Lateral Ulnar Collateral Ligament (LUCL)',
        mriSign: 'Posterior humeral avulsion of LUCL + common extensor origin tendinosis + subtle posterior radial head subluxation.',
        registrarRule: 'Always trace the LUCL posteriorly around the radial head to the supinator crest of the ulna.',
        consultantImpact: 'Missed LUCL tear causes persistent posterolateral rotatory instability (PLRI) after "tennis elbow" debridement.',
        severity: 'high',
      },
      {
        id: 'biceps',
        code: 'ANTERIOR · BICEPS',
        label: 'Distal Biceps Rupture & Lacertus Fibrosus',
        mriSign: 'Axial T2-FS (or FABS view): empty radial tuberosity with retracted stump and bicipitoradial bursitis.',
        registrarRule: 'Explicitly report distance of proximal retraction (cm) and whether the lacertus fibrosus (bicipital aponeurosis) is intact.',
        consultantImpact: 'Intact lacertus prevents proximal retraction; early surgical repair (< 3 weeks) avoids allograft reconstruction.',
        severity: 'high',
      },
    ],
    dictationPearls: [
      'Do NOT mistake the normal posterolateral capitellar bare area (pseudodefect) for an osteochondral lesion.',
      'True capitellar OCD occurs ANTEROLATERALLY in adolescent throwers — check for fluid rim instability.',
      'Report cubital tunnel ulnar nerve caliber and subluxation over the medial epicondyle.',
    ],
  },
  hip: {
    eyebrow: 'FIRST PRINCIPLES · AVN vs SIFK & FAI',
    title: 'Femoral Head AVN vs SIFK & Cam/Pincer Impingement',
    subtitle: 'High-stakes consultant differentials that completely change surgical management.',
    mentalModelLabel: 'DOUBLE-LINE (AVN) vs CONVEX SUBCHONDRAL LINE (SIFK)',
    stages: [
      {
        id: 'avn',
        code: 'ARCO I–IV · AVN',
        label: 'Femoral Head Osteonecrosis (AVN)',
        mriSign: 'Coronal T1: geographic serpentine low-signal band; T2: classic "double-line sign" (inner bright granulation + outer dark sclerosis).',
        registrarRule: 'Report % of weight-bearing dome involved, modified Kerboul angle, and presence/absence of subchondral collapse (crescent sign).',
        consultantImpact: 'Pre-collapse (ARCO I–II) qualifies for core decompression; subchondral collapse (ARCO III) moves toward total hip arthroplasty.',
        severity: 'critical',
      },
      {
        id: 'sifk',
        code: 'MIMIC · SIFK',
        label: 'Subchondral Insufficiency Fracture (SIF)',
        mriSign: 'Smooth, continuous low-T1 line parallel and CONVEX to the articular cortex surrounded by massive bone marrow edema.',
        registrarRule: 'Unlike AVN, there is NO geographic fatty necrotic marrow island — the marrow between the fracture and cortex stays edematous/viable.',
        consultantImpact: 'Early SIF is managed with protected weight-bearing; mislabeling SIF as AVN leads to unnecessary surgery.',
        severity: 'high',
      },
      {
        id: 'fai',
        code: 'FAI · ALPHA > 55°',
        label: 'Cam / Pincer FAI & Anterosuperior Labral Tear',
        mriSign: 'Oblique axial: osseous bump at anterosuperior femoral head-neck junction (Alpha angle > 55°) + anterosuperior chondrolabral delamination.',
        registrarRule: 'Cam = femoral head-neck asphericity (causes acetabular cartilage delamination); Pincer = acetabular overcoverage (coxa profunda/retroversion).',
        consultantImpact: 'Report Alpha angle, acetabular cartilage delamination ("carpet lesion"), and subspine (AIIS) morphology for hip arthroscopy.',
        severity: 'moderate',
      },
    ],
    dictationPearls: [
      'Always evaluate both hips symmetrically on large-FOV Coronal T1/STIR — AVN is bilateral in up to 50% of cases.',
      'Clear the lateral gluteus medius/minimus footprint on Axial/Coronal T2-FS ("rotator cuff of the hip").',
      'Measure ischiofemoral space (< 15 mm) and quadratus femoris edema in deep gluteal pain.',
    ],
  },
};

interface RadiologySchematicDrawerProps {
  jointId: JointId;
  onClose: () => void;
}

export function RadiologySchematicDrawer({ jointId, onClose }: RadiologySchematicDrawerProps) {
  const spec = JOINT_SCHEMATICS[jointId] ?? JOINT_SCHEMATICS.ankle;
  const [selectedId, setSelectedId] = useState(spec.stages[0]?.id ?? '');
  const active = spec.stages.find((s) => s.id === selectedId) ?? spec.stages[0];

  return (
    <div className="mc-schematic-backdrop" role="dialog" aria-modal="true" aria-label={spec.title}>
      <div className="mc-schematic-modal">
        <header className="mc-schematic-header">
          <div>
            <span className="mc-eyebrow">{spec.eyebrow}</span>
            <h2>{spec.title}</h2>
            <p>{spec.subtitle}</p>
          </div>
          <button type="button" className="mc-icon-btn" onClick={onClose} aria-label="Close schematic">
            <X size={16} />
          </button>
        </header>

        <div className="mc-schematic-banner">
          <Sparkles size={13} />
          <span>{spec.mentalModelLabel}</span>
        </div>

        <div className="mc-schematic-grid">
          <div className="mc-schematic-nodes" role="tablist" aria-label="Clinical stages">
            {spec.stages.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={st.id === active.id}
                className={`mc-sch-node sev-${st.severity} ${st.id === active.id ? 'is-active' : ''}`}
                onClick={() => setSelectedId(st.id)}
              >
                <span className="mc-sch-step">0{idx + 1}</span>
                <div>
                  <span className="mc-sch-code">{st.code}</span>
                  <strong className="mc-sch-label">{st.label}</strong>
                </div>
              </button>
            ))}
          </div>

          {active && (
            <div className="mc-schematic-detail">
              <div className="mc-sch-detail-head">
                <span className={`mc-sch-badge sev-${active.severity}`}>{active.code}</span>
                <h3>{active.label}</h3>
              </div>

              <div className="mc-sch-tier">
                <span className="mc-sch-tier-lbl">1 · FIRST-PRINCIPLES MRI SIGN</span>
                <p>{active.mriSign}</p>
              </div>

              <div className="mc-sch-tier">
                <span className="mc-sch-tier-lbl">2 · REGISTRAR / BOARD CRITERIA</span>
                <p>{active.registrarRule}</p>
              </div>

              <div className="mc-sch-tier is-consultant">
                <span className="mc-sch-tier-lbl">
                  <ShieldAlert size={11} /> 3 · CONSULTANT / SURGICAL IMPACT
                </span>
                <p>{active.consultantImpact}</p>
              </div>
            </div>
          )}
        </div>

        <footer className="mc-schematic-footer">
          <div className="mc-sch-pearls-title">
            <BookOpenCheck size={13} />
            <span>CONSULTANT SIGN-OFF CHECKLIST</span>
          </div>
          <ul>
            {spec.dictationPearls.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </footer>
      </div>
    </div>
  );
}
