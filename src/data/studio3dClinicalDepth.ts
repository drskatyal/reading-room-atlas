import { AORTA_RADIOLOGIST_DEPTH } from './aortaStudioData';
import { HIP_RADIOLOGIST_DEPTH } from './hipStudioData';
import { LIVER_RADIOLOGIST_DEPTH } from './liverStudioData';
import { MENISCUS_RADIOLOGIST_DEPTH } from './meniscusStudioData';
import { NECK_RADIOLOGIST_DEPTH } from './neckStudioData';
import { PELVIS_RADIOLOGIST_DEPTH } from './pelvisStudioData';
import { RENAL_RADIOLOGIST_DEPTH } from './renalStudioData';
import { SPINE_RADIOLOGIST_DEPTH } from './spineStudioData';
import { STROKE_RADIOLOGIST_DEPTH } from './strokeStudioData';
import { WRIST_RADIOLOGIST_DEPTH } from './wristStudioData';

/**
 * Fellowship-Grade Radiologist Clinical Depth Registry
 * Sequence-by-sequence signal tables, quantitative measurement protocols,
 * mimics & differentiators, surgeon-critical reporting checklists, and
 * lesion-specific synoptic dictation across all 16 3D Studios.
 */

export interface SequenceSignalRow {
  sequence: string;
  appearance: string;
}

export interface MeasurementStep {
  metric: string;
  method: string;
  cutoff: string;
}

export interface MimicDifferentiator {
  mimic: string;
  differentiator: string;
}

export interface StudioRadiologistDepth {
  sequences: SequenceSignalRow[];
  measurements: MeasurementStep[];
  mimics: MimicDifferentiator[];
  surgeonChecklist: string[];
  synopticDictation: string;
}

const DEPTH_BY_KEY: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * 1. SHOULDER INSTABILITY 3D (13 FELLOWSHIP TYPES)
   * ========================================================================== */
  'shoulder-instability:Normal': {
    sequences: [
      { sequence: 'Axial PD-FS / T2-FS', appearance: 'Homogeneously dark triangular anterior & posterior labrum seated flush against intermediate-signal hyaline cartilage; zero linear cleft extending into substance.' },
      { sequence: 'Coronal Oblique T2-FS', appearance: 'Smooth concave U-shaped axillary pouch (IGHL) tautly bridging inferior glenoid rim to medial humeral anatomical neck without fluid extravasation.' },
      { sequence: 'Sagittal Oblique T1', appearance: 'Classic pear-shaped osseous glenoid (broader inferior circle, narrower superior pole with gentle 2 o’clock anterior notch) and intact anterior cortical rim.' },
    ],
    measurements: [
      { metric: 'Best-Fit Circle Diameter (D)', method: 'En-face sagittal oblique T1 or 3D CT aligned to glenoid face; fit circle to intact inferior 2/3 glenoid contour.', cutoff: 'Normal ≈ 26–30 mm (0% bone loss)' },
      { metric: 'Glenoid Track (GT)', method: 'GT = 0.83 × D (when d = 0 mm anterior bone loss).', cutoff: 'Reference zone for humeral contact' },
      { metric: 'Sublabral Recess Depth', method: 'Coronal oblique T2-FS / MRA at 11–1 o’clock.', cutoff: '< 2 mm smooth medial-curving sulcus = normal' },
    ],
    mimics: [
      { mimic: 'Magic-Angle Artifact', differentiator: 'Mild intermediate intrasubstance signal at anterosuperior/posterosuperior labrum on short-TE PD/T1 that disappears on long-TE T2-FS.' },
      { mimic: 'Articular Cartilage Undercutting', differentiator: 'Intermediate (not fluid-bright) hyaline cartilage linear band smoothly undercutting the labral base without cortical displacement.' },
    ],
    surgeonChecklist: [
      'Confirm intact 3–6 o’clock anteroinferior and 6–9 o’clock posteroinferior labral triangles.',
      'Document normal U-shaped IGHL axillary pouch on coronal oblique T2-FS.',
      'Record normal anatomic variants (sublabral recess, sublabral foramen, or Buford) explicitly so arthroscopy does not over-repair them.',
    ],
    synopticDictation:
      'MRI SHOULDER (INSTABILITY BASELINE)\nLABRUM: Circumferentially intact 12-hour triangular fibrocartilaginous labrum without fluid cleft or paralabral cyst.\nBIPOLAR BONE: Normal pear-shaped glenoid contour (0% bone loss); smooth posterolateral humeral head without Hill-Sachs impaction.\nCAPSULE: Intact U-shaped inferior glenohumeral ligament axillary pouch.\nIMPRESSION: Normal glenohumeral labroligamentous complex without instability lesion.',
  },

  'shoulder-instability:Buford': {
    sequences: [
      { sequence: 'Axial PD-FS / MRA', appearance: 'Complete absence of the 1–3 o’clock anterosuperior labrum paired with a thick, cord-like hypointense MGHL directly anterior to the bare glenoid rim.' },
      { sequence: 'Sagittal Oblique T1-FS MRA', appearance: 'Trace the thick cord-like MGHL continuously superiorly to the 12 o’clock superior labrum/biceps base and inferiorly blending with the subscapularis tendon.' },
      { sequence: 'Inferior Axial Slices (3–6)', appearance: 'Crucial check: the anteroinferior 3–6 o’clock labrum and AIGHL anchor are completely normal and firmly seated.' },
    ],
    measurements: [
      { metric: 'Clock-Face Zone', method: 'Map absent labral segment on sagittal oblique en-face + sequential axial slices.', cutoff: 'Strictly confined ABOVE 3 o’clock (1–3 o’clock)' },
      { metric: 'MGHL Cord Caliber', method: 'Axial slice at mid-upper glenoid level.', cutoff: 'Thickened 4–6 mm cord hugging anterior rim' },
    ],
    mimics: [
      { mimic: 'Anterior Labral Bankart Tear', differentiator: 'Bankart occurs BELOW 3 o’clock (3–6 o’clock), shows irregular torn margins, marrow edema, and a normal thin flat MGHL.' },
      { mimic: 'Sublabral Foramen', differentiator: 'Isolated 1–3 o’clock detachment/absence WITH a normal thin sheet-like MGHL (not a thick round cord).' },
    ],
    surgeonChecklist: [
      'Explicitly dictate "Buford complex — normal anatomic variant; do NOT suture-fixate" to prevent iatrogenic loss of external rotation.',
      'Confirm intact 3–6 o’clock anteroinferior labrum and intact 11–1 o’clock biceps anchor.',
      'Trace cord-like MGHL from 12 o’clock origin to subscapularis insertion on sequential axial images.',
    ],
    synopticDictation:
      'MRI SHOULDER (ANATOMIC VARIANT)\nLABRUM: Congenital absence of the 1–3 o’clock anterosuperior labrum accompanied by a thickened, cord-like middle glenohumeral ligament arising from the superior labrum/biceps anchor (Buford complex). The 3–6 o’clock anteroinferior labrum is intact.\nBONE & CAPSULE: No Bankart defect, Hill-Sachs lesion, or HAGL.\nIMPRESSION: Normal Buford complex variant (1–3 o’clock); no labral tear. Do not misinterpret as anterosuperior Bankart avulsion.',
  },

  'shoulder-instability:Bankart': {
    sequences: [
      { sequence: 'Axial PD-FS / T2-FS', appearance: 'Fluid-bright cleft cleanly detaching the 3–6 o’clock anteroinferior labrum from the anterior glenoid rim with complete disruption of the anterior scapular periosteum.' },
      { sequence: 'MR Arthrogram (T1-FS)', appearance: 'Intra-articular gadolinium tracks cleanly between the anterior glenoid cortex and displaced labrum, leaking freely anterior to the scapular neck (torn periosteum).' },
      { sequence: '3D CT / En-Face Sagittal T1', appearance: 'Flattening or triangular osseous avulsion of the anteroinferior glenoid rim ("inverted pear" sign when bone loss ≥ 20–25%).' },
    ],
    measurements: [
      { metric: 'Glenoid Bone Loss % (Pico)', method: 'En-face glenoid CT/MRI: fit best-fit circle of diameter D to intact inferior glenoid; measure missing anterior width d. % Loss = (d / D) × 100.', cutoff: '< 13.5% low · 13.5–20% subcritical · > 20% critical (Latarjet)' },
      { metric: 'Glenoid Track (GT)', method: 'GT = 0.83 × D − d (compare directly against Hill-Sachs Interval HSI).', cutoff: 'HSI > GT = Off-Track (engaging)' },
      { metric: 'Clock-Face Extent', method: 'Sagittal en-face + axial slices.', cutoff: 'Classic anterior = 3–6 o’clock (note superior extension into SLAP V)' },
    ],
    mimics: [
      { mimic: 'Perthes Lesion', differentiator: 'Scapular periosteum remains INTACT and strips medially without contrast extravasation; labrum may sit nearly in place until ABER.' },
      { mimic: 'ALPSA Lesion', differentiator: 'Chronic intact periosteal sleeve pulls the torn labrum MEDIALLY and INFERIORLY onto the anterior scapular neck.' },
      { mimic: 'Sublabral Foramen / Buford', differentiator: 'Located strictly SUPERIOR to 3 o’clock (1–3 o’clock) with smooth cortical margins and no bone marrow edema.' },
    ],
    surgeonChecklist: [
      'Quantify anterior glenoid bone loss % (Pico method) and state if osseous Bankart fragment is present and its AP/SI dimensions.',
      'Declare Bipolar Track status: On-Track vs Off-Track (GT vs HSI) for Bankart vs Remplissage vs Latarjet decision.',
      'Confirm intact U-shaped IGHL (exclude concurrent HAGL) and check rotator cuff (subscapularis tear in patients > 40 years).',
    ],
    synopticDictation:
      'MRI / CT SHOULDER (ANTERIOR INSTABILITY)\nLABRUM: Complete detachment of the 3–6 o’clock anteroinferior labroligamentous complex with rupture of the anterior scapular periosteum (Bankart lesion).\nGLENOID BONE LOSS: Anteroinferior glenoid rim osseous avulsion measuring d = 4.5 mm on en-face best-fit circle (D = 28 mm; ~16% subcritical bone loss).\nBIPOLAR TRACK: Glenoid Track = 18.7 mm; correlate with Hill-Sachs Interval for On-Track vs Off-Track engagement.\nCAPSULE: Intact U-shaped IGHL axillary pouch (no HAGL).\nIMPRESSION: Bony Bankart lesion (3–6 o’clock) with ~16% anteroinferior glenoid bone loss. Recommend orthopedic evaluation for arthroscopic stabilization vs bone-block augmentation.',
  },

  'shoulder-instability:Perthes': {
    sequences: [
      { sequence: 'Neutral Axial PD-FS', appearance: 'Deceptively subtle! Detached 3–6 o’clock labrum is tethered back near its anatomic rim position by an INTACT medially stripped scapular periosteum.' },
      { sequence: 'ABER T1-FS MR Arthrogram', appearance: 'Diagnostic clincher: abduction + external rotation tensions the AIGHL, hinging the torn labrum open and drawing bright gadolinium cleanly into the tear cleft without leaking beyond the intact periosteal sleeve.' },
      { sequence: 'Coronal / Axial Marrow', appearance: 'Subtle linear subchondral edema along the anteroinferior glenoid rim margin.' },
    ],
    measurements: [
      { metric: 'ABER Labral Lift Gap', method: 'Measure contrast cleft width between glenoid rim and labral base on ABER T1-FS.', cutoff: '> 2 mm cleft opening on ABER confirms unstable Perthes' },
      { metric: 'Periosteal Stripping Length', method: 'Measure medial stripping of intact periosteum along anterior scapular neck.', cutoff: 'Typically 5–12 mm medial without free capsular rupture' },
    ],
    mimics: [
      { mimic: 'Normal Anteroinferior Labrum', differentiator: 'Neutral MRI often misses Perthes (~30–50% false negative) — always inspect for subtle linear high-signal base cleft and request ABER MRA when apprehension is positive.' },
      { mimic: 'Classic Bankart', differentiator: 'Bankart ruptures the anterior periosteum completely with free contrast leak; Perthes maintains a continuous intact periosteal hinge.' },
    ],
    surgeonChecklist: [
      'Highlight that neutral MRI underestimates instability and explicitly document ABER findings (or recommend ABER sequence if not yet acquired).',
      'State periosteal sleeve continuity so surgeon knows to elevate/mobilize the stripped periosteum during Bankart anchor repair.',
      'Check for associated posterolateral Hill-Sachs impaction and exclude HAGL.',
    ],
    synopticDictation:
      'MR ARTHROGRAM SHOULDER (WITH ABER POSITIONING)\nLABRUM: Anteroinferior 3–6 o’clock labral detachment with medially stripped yet continuous intact anterior scapular periosteum (Perthes lesion). Minimal displacement on neutral axial views; ABER positioning tensions the AIGHL and demonstrates clear contrast imbibition beneath the torn labral base.\nBONE & CAPSULE: No significant glenoid bone loss (< 5%); intact IGHL humeral insertion.\nIMPRESSION: Perthes variant anterior labral tear (3–6 o’clock) confirmed on ABER view. Clinically unstable; candidate for arthroscopic labral repair.',
  },

  'shoulder-instability:ALPSA': {
    sequences: [
      { sequence: 'Axial PD-FS / T1-FS MRA', appearance: 'Empty, bare 3–6 o’clock anteroinferior glenoid rim with a retracted, scarred nodular soft-tissue mass rolled MEDIALLY and INFERIORLY onto the anterior scapular neck beneath an intact periosteal sleeve.' },
      { sequence: 'Sagittal Oblique T1', appearance: 'Loss of normal anterior labral triangle at 3–6 o’clock; thickened fibrous periosteal sleeve plastered medially along the neck ("medialized Bankart").' },
      { sequence: 'Chronic Secondary Signs', appearance: 'Often accompanied by anterior glenoid rim remodeling/erosion and recurrent-dislocation Hill-Sachs defect.' },
    ],
    measurements: [
      { metric: 'Medialization Distance', method: 'Axial slice: distance from anterior glenoid articular margin to retracted labral nodule on scapular neck.', cutoff: 'Typically 5–15 mm medial to glenoid rim' },
      { metric: 'Glenoid Bone Loss %', method: 'En-face Pico best-fit circle (chronic ALPSA frequently coexists with attritional rim bone loss).', cutoff: 'Quantify exact % (< 13.5% vs ≥ 13.5–20%)' },
    ],
    mimics: [
      { mimic: 'Chronic Healed Bankart / Absent Labrum', differentiator: 'Always inspect the anterior scapular neck medially — the missing labrum is rolled up and scarred against the neck!' },
      { mimic: 'Perthes Lesion', differentiator: 'Perthes stays near the anatomic rim; ALPSA is chronically displaced medially and inferiorly onto the neck with scarring.' },
    ],
    surgeonChecklist: [
      'Alert the surgeon explicitly to ALPSA medialization — higher arthroscopic recurrence rate unless the scarred periosteal sleeve is aggressively freed and mobilized back up onto the glenoid face.',
      'Quantify concomitant chronic attritional glenoid bone loss % and Hill-Sachs Track status.',
      'Exclude concurrent subscapularis tear or paralabral cyst.',
    ],
    synopticDictation:
      'MRI SHOULDER (CHRONIC ANTERIOR INSTABILITY)\nLABRUM: Empty 3–6 o’clock anteroinferior glenoid rim with medial and inferior retraction of the labroligamentous complex onto the anterior scapular neck beneath an intact, thickened periosteal sleeve (ALPSA lesion).\nBONE: Mild chronic anteroinferior glenoid rim blunting (~8% bone loss); correlate with posterolateral Hill-Sachs defect.\nIMPRESSION: Chronic ALPSA (Anterior Labroligamentous Periosteal Sleeve Avulsion). Requires surgical mobilization of the medialized sleeve back onto the glenoid rim; higher recurrence risk than acute Bankart.',
  },

  'shoulder-instability:GLAD': {
    sequences: [
      { sequence: 'Axial PD-FS / MRA', appearance: 'Superficial, non-displaced tear of the 3–5 o’clock anteroinferior labrum continuous with a sharp focal articular cartilage defect/flap on the adjacent anterior glenoid face.' },
      { sequence: 'Coronal / Axial T2-FS', appearance: 'Deep fibers of the AIGHL and anterior scapular periosteum remain INTACT — look carefully in the axillary pouch and subscapular recess for displaced chondral loose bodies!' },
      { sequence: 'Subchondral Bone', appearance: 'Focal linear subchondral bone marrow edema or micro-impaction directly beneath the glenoid cartilage divot.' },
    ],
    measurements: [
      { metric: 'Chondral Defect Area', method: 'Measure AP and craniocaudal dimensions of exposed subchondral bone on axial + sagittal en-face PD-FS.', cutoff: 'Report exact mm × mm (e.g., 8 × 10 mm Outerbridge IV)' },
      { metric: 'Loose Body Screen', method: 'Inspect axillary recess, subcoracoid/subscapular bursa, and bicipital tendon sheath.', cutoff: 'Document number & size of displaced chondral fragments' },
    ],
    mimics: [
      { mimic: 'Classic Bankart Lesion', differentiator: 'Bankart causes instability with complete deep labral/periosteal detachment; GLAD presents with anterior PAIN (forced adduction impaction) and keeps the deep AIGHL intact.' },
      { mimic: 'Normal Glenoid Bare Spot', differentiator: 'Normal bare spot is centered in the mid-inferior glenoid circle (not contiguous with an anterior labral flap tear) and has no subchondral edema.' },
    ],
    surgeonChecklist: [
      'Measure exact focal glenoid cartilage defect dimensions and Outerbridge grade (guides chondroplasty vs microfracture vs osteochondral grafting).',
      'Explicitly state whether the deep AIGHL is intact (stable) vs torn (unstable Bankart-GLAD hybrid).',
      'Report any intra-articular chondral loose bodies in the axillary pouch or bicipital groove.',
    ],
    synopticDictation:
      'MRI SHOULDER (ANTERIOR SHOULDER PAIN)\nLABRUM & CARTILAGE: Superficial nondisplaced tear of the 3–5 o’clock anteroinferior labrum extending directly into an adjacent 8 × 9 mm full-thickness anteroinferior glenoid articular cartilage defect with focal subchondral marrow edema (GLAD lesion). Deep AIGHL and anterior periosteum remain intact.\nLOOSE BODIES: No displaced chondral fragment in the axillary pouch or bicipital sheath.\nIMPRESSION: Glenolabral Articular Disruption (GLAD) lesion with full-thickness anteroinferior chondral defect; mechanically stable deep AIGHL. Candidate for arthroscopic debridement/microfracture.',
  },

  'shoulder-instability:HAGL': {
    sequences: [
      { sequence: 'Coronal Oblique T2-FS / MRA', appearance: 'Pathognomonic "J-sign": normal concave U-shaped axillary pouch detaches from the medial humeral anatomical neck, dropping inferiorly into a J shape with fluid/contrast leaking down along the medial humeral shaft.' },
      { sequence: 'Sagittal Oblique T2-FS', appearance: 'Discontinuity of the inferior anterior/posterior bands of the IGHL off the humeral attachment; fluid tracks extra-articularly into the quadrilateral space.' },
      { sequence: 'Axial T1 / CT', appearance: 'Check carefully for a tiny cortical bone fleck avulsed from the medial humeral neck (BHAGL) and associated subscapularis tendon tear (present in ~60–70% of HAGL cases!).' },
    ],
    measurements: [
      { metric: 'Axillary Pouch Configuration', method: 'Coronal oblique T2-FS through mid-humeral neck.', cutoff: 'U-shape = intact · J-shape + extra-articular fluid leak = HAGL' },
      { metric: 'Subscapularis Integrity', method: 'Axial + sagittal oblique PD-FS at lesser tuberosity.', cutoff: 'Mandatory screen (~65% concomitant subscapularis tear)' },
    ],
    mimics: [
      { mimic: 'Normal Axillary Fold / Synovial Plica', differentiator: 'Normal IGHL maintains continuous hypointense attachment onto the medial humeral neck with zero fluid tracking down the shaft.' },
      { mimic: 'Iatrogenic Contrast Extravasation (MRA)', differentiator: 'Post-injection leak tracks along the anterior needle path rather than selectively disrupting the IGHL humeral insertion with a drooping J-sign.' },
    ],
    surgeonChecklist: [
      'CRITICAL CALL: Isolated arthroscopic Bankart repair FAILS if HAGL is missed — requires direct open or arthroscopic humeral IGHL reattachment.',
      'Check for concomitant subscapularis tear (~65% association) and concurrent anterior Bankart ("floating AIGHL").',
      'Distinguish pure soft-tissue HAGL vs Bony HAGL (BHAGL) vs posterior RHAGL.',
    ],
    synopticDictation:
      'MRI SHOULDER (CRITICAL INSTABILITY CALL)\nCAPSULE (IGHL): Complete avulsion of the inferior glenohumeral ligament from its medial humeral anatomical neck insertion, converting the normal U-shaped axillary pouch into a drooping "J-sign" on coronal oblique T2-FS with fluid extravasation along the medial humeral shaft (HAGL lesion).\nCONCOMITANT INJURIES: Evaluate subscapularis footprint and anteroinferior labrum (exclude floating AIGHL).\nIMPRESSION: Humeral Avulsion of the Glenohumeral Ligament (HAGL). CRITICAL SURGICAL FINDING — direct humeral IGHL repair is required to prevent recurrent instability.',
  },

  'shoulder-instability:BHAGL': {
    sequences: [
      { sequence: 'AP / Axillary Radiograph & CT', appearance: 'Crescentic or tiny curvilinear cortical bone fleck avulsed directly from the medial surgical/anatomical neck of the proximal humerus ("BHAGL fleck").' },
      { sequence: 'Coronal Oblique T2-FS', appearance: 'Avulsed IGHL axillary pouch forms a drooping J-sign carrying the small low-signal cortical bone fleck inferiorly away from an edematous medial humeral neck donor bed.' },
      { sequence: 'Axial PD-FS', appearance: 'Focal marrow edema along the medial humeral neck directly opposite the displaced IGHL-bone complex; screen subscapularis tendon carefully.' },
    ],
    measurements: [
      { metric: 'Avulsed Bone Fleck Size', method: 'Measure fragment length and displacement distance from medial humeral neck on CT/coronal T1.', cutoff: 'Typically 4–12 mm cortical fleck displaced 5–15 mm inferiorly' },
      { metric: 'Concurrent Bankart Check', method: 'Axial slices 3–6 o’clock.', cutoff: 'Rule out bipolar "floating IGHL" (Bankart + BHAGL)' },
    ],
    mimics: [
      { mimic: 'Osseous Bankart Loose Fragment', differentiator: 'Bankart fragment originates from the anteroinferior glenoid rim (defect on glenoid); BHAGL donor defect and marrow edema sit on the MEDIAL HUMERAL NECK.' },
      { mimic: 'Calcific Tendinitis / Heterotopic Ossification', differentiator: 'BHAGL has a sharp matching donor cortical defect on the medial humeral neck and a continuous J-sign IGHL attached directly to the fleck.' },
    ],
    surgeonChecklist: [
      'Report fragment size and displacement — osseous BHAGL is often visible on plain radiographs/CT and confirms humeral-sided surgical reattachment.',
      'Exclude concurrent subscapularis tear and bipolar glenoid Bankart ("floating AIGHL").',
      'Inspect axillary nerve course in the quadrilateral space adjacent to fluid extravasation.',
    ],
    synopticDictation:
      'MRI / CT SHOULDER (BONY HAGL)\nCAPSULE & HUMERAL NECK: Complete humeral avulsion of the inferior glenohumeral ligament with an attached 8 mm medial humeral cortical bone fleck displaced inferiorly, forming a classic coronal J-sign with marrow edema at the medial humeral neck donor site (BHAGL lesion).\nIMPRESSION: Bony Humeral Avulsion of the Glenohumeral Ligament (BHAGL). Direct humeral-sided capsular/osseous repair required.',
  },

  'shoulder-instability:Hill-Sachs': {
    sequences: [
      { sequence: 'Axial PD-FS (Upper 3 Slices)', appearance: 'Wedge-shaped posterolateral humeral head cortical impaction trough with bright subchondral bone marrow edema located AT OR ABOVE the axial level of the coracoid process tip.' },
      { sequence: '3D CT Surface Rendering (Posterior View)', appearance: 'Gold standard for quantifying exact Hill-Sachs Width, medial bone bridge to rotator cuff attachment (HSI), and Bipolar Track engagement.' },
      { sequence: 'Coronal Oblique T1 / T2-FS', appearance: 'Flattening of the superolateral-posterior humeral head contour; evaluate supraspinatus/infraspinatus footprint immediately lateral to the trough.' },
    ],
    measurements: [
      { metric: 'Hill-Sachs Interval (HSI)', method: '3D CT posterior view or axial slice at widest defect: HSI = Hill-Sachs width + intact medial bone bridge from lateral margin of HS to rotator cuff insertion.', cutoff: 'Compare directly against Glenoid Track (GT = 0.83D − d)' },
      { metric: 'On-Track vs Off-Track', method: 'If HSI ≤ GT → On-Track (non-engaging). If HSI > GT → Off-Track (engaging!).', cutoff: 'Off-Track + < 13.5% GBL → Bankart + Remplissage; ≥ 13.5–20% GBL → Latarjet' },
      { metric: 'Coracoid-Level Rule', method: 'Scroll axial stack superiorly from coracoid tip.', cutoff: 'True Hill-Sachs sits AT or ABOVE coracoid tip' },
    ],
    mimics: [
      { mimic: 'Normal Anatomic Bare Area', differentiator: 'Normal posterolateral groove sits INFERIOR to the coracoid tip, has smooth intact cortex, and ZERO bone marrow edema.' },
      { mimic: 'Reverse Hill-Sachs (McLaughlin)', differentiator: 'Sits ANTEROMEDIALLY (from posterior dislocation), NOT posterolaterally.' },
    ],
    surgeonChecklist: [
      'Always report BOTH numbers: Glenoid Track (GT = 0.83D − d) AND Hill-Sachs Interval (HSI), then explicitly declare ON-TRACK vs OFF-TRACK.',
      'Measure Hill-Sachs depth & medial-to-lateral width (% humeral head articular involvement) to guide Remplissage vs Latarjet vs humeral allograft.',
      'Document concomitant anterior Bankart / glenoid bone loss % (bipolar injury is present in > 80% of recurrent dislocators).',
    ],
    synopticDictation:
      'CT / MRI SHOULDER (BIPOLAR BONE LOSS ASSESSMENT)\nHUMERAL HEAD: Posterolateral Hill-Sachs impaction trough at the superior humeral head (above coracoid tip) with subchondral marrow edema. Hill-Sachs Interval (HSI = defect width + intact bone bridge) measures 23 mm.\nGLENOID TRACK: Best-fit glenoid diameter D = 28 mm, anterior bone loss d = 3.5 mm (12.5%); calculated Glenoid Track GT = (0.83 × 28) − 3.5 = 19.7 mm.\nBIPOLAR CLASSIFICATION: HSI (23 mm) > GT (19.7 mm) → OFF-TRACK (engaging) Hill-Sachs lesion.\nIMPRESSION: Engaging Off-Track Hill-Sachs lesion with 12.5% glenoid bone loss. Recommend arthroscopic Bankart repair plus posterior Remplissage (vs Latarjet if bone loss progresses).',
  },

  'shoulder-instability:SLAP': {
    sequences: [
      { sequence: 'Coronal Oblique T2-FS / MRA', appearance: 'Fluid/gadolinium cleft (> 2–3 mm) undercutting the 11–1 o’clock superior labrum that curves LATERALLY toward the humeral head (opposite to a medial-curving benign sublabral recess) — classic "Oreo Cookie" double-dark-band sign.' },
      { sequence: 'Axial PD-FS (Superior Slices)', appearance: 'Tear line extends POSTERIOR to the long head of biceps tendon insertion (past 12 o’clock into 10–11 o’clock) with irregular margins.' },
      { sequence: 'Sagittal Oblique T2-FS', appearance: 'Mandatory screen of the spinoglenoid and suprascapular notches for a paralabral ganglion cyst compressing the suprascapular nerve (infraspinatus ± supraspinatus denervation edema/atrophy).' },
    ],
    measurements: [
      { metric: 'Cleft Width & Direction', method: 'Coronal oblique T2-FS / MRA at 12 o’clock biceps anchor.', cutoff: '> 2–3 mm width curving LATERALLY = SLAP II tear' },
      { metric: 'Posterior Extension', method: 'Trace linear high-signal cleft on superior axial slices relative to biceps anchor.', cutoff: 'Extension posterior to biceps anchor strongly favors SLAP II over normal recess' },
    ],
    mimics: [
      { mimic: 'Benign Sublabral Recess (Sulcus)', differentiator: 'Smooth margins, width < 2 mm, curves MEDIALLY following the glenoid contour, and does NOT extend posterior to the biceps anchor.' },
      { mimic: 'Hyaline Cartilage Undercutting', differentiator: 'Intermediate cartilage signal (never fluid-bright on T2-FS) without extension into the labral substance.' },
    ],
    surgeonChecklist: [
      'Specify Snyder SLAP subtype (Type II = biceps anchor detachment; check for Type III bucket-handle or Type IV biceps tendon extension).',
      'Explicitly report presence or absence of a spinoglenoid notch paralabral cyst and infraspinatus muscle edema/fatty atrophy.',
      'Document biceps tendon intra-articular quality (guides SLAP repair in < 35–40y athletes vs biceps tenodesis in > 40y patients).',
    ],
    synopticDictation:
      'MR ARTHROGRAM SHOULDER (SUPERIOR LABRUM)\nSUPERIOR LABRUM: Fluid-bright contrast cleft (> 3 mm) curving laterally beneath the 11–1 o’clock superior labrum and extending posterior to the long head of biceps anchor ("Oreo Cookie" sign), consistent with a Snyder Type II SLAP tear. Intra-articular biceps tendon substance remains intact.\nPARALABRAL CYST / NERVE: No spinoglenoid notch paralabral cyst; preserved supraspinatus and infraspinatus muscle bulk.\nIMPRESSION: Snyder Type II SLAP tear detaching the superior labral-biceps anchor.',
  },

  'shoulder-instability:SLAP-IV': {
    sequences: [
      { sequence: 'Coronal Oblique T2-FS / MRA', appearance: 'Displaced bucket-handle tear of the 11–1 o’clock superior labrum with linear high-signal fluid cleft propagating DIRECTLY UP into the substance of the long head of biceps tendon (longitudinal split tear).' },
      { sequence: 'Sagittal Oblique PD-FS', appearance: 'Thickened, longitudinally split proximal intra-articular biceps tendon anchor with displaced inferiorly flipped superior labral bucket-handle fragment.' },
      { sequence: 'Axial PD-FS (Bicipital Groove)', appearance: 'Trace the split distally into the biceps pulley/groove to quantify % of biceps tendon cross-section involved.' },
    ],
    measurements: [
      { metric: '% Biceps Tendon Involvement', method: 'Coronal + sagittal oblique PD-FS along proximal intra-articular LHB.', cutoff: '< 30% split → debride + repair · ≥ 30–50% split → biceps tenodesis/tenotomy' },
      { metric: 'Bucket-Handle Displacement', method: 'Coronal oblique view.', cutoff: 'Note flipped labral fragment entering superior joint space' },
    ],
    mimics: [
      { mimic: 'SLAP Type III', differentiator: 'SLAP III has a bucket-handle superior labral tear with an INTACT biceps tendon anchor (no longitudinal split entering the biceps).' },
      { mimic: 'Bifid / Congenital Split Biceps Origin', differentiator: 'Smoothly marginated dual tendon bands without superior labral bucket-handle tear or marrow/synovial reaction.' },
    ],
    surgeonChecklist: [
      'Quantify % of biceps tendon cross-section split (< 30% vs > 30–50%) — directly determines arthroscopic repair vs biceps tenodesis.',
      'Note whether the displaced bucket-handle fragment is causing mechanical impingement in the superior joint space.',
      'Check spinoglenoid notch for paralabral cyst and biceps pulley/subscapularis for distal extension.',
    ],
    synopticDictation:
      'MR ARTHROGRAM SHOULDER (SLAP TYPE IV)\nSUPERIOR LABRUM & BICEPS: Bucket-handle tear of the 11–1 o’clock superior labrum with longitudinal extension directly into approximately 40% of the proximal long head of biceps tendon substance (Snyder Type IV SLAP tear).\nPARALABRAL CYST: No spinoglenoid notch cyst or rotator cuff denervation.\nIMPRESSION: Snyder Type IV SLAP tear with longitudinal split into the long head of biceps anchor (~40% cross-section). Consider biceps tenodesis vs labral repair.',
  },

  'shoulder-instability:Reverse': {
    sequences: [
      { sequence: 'Axial PD-FS / MRA', appearance: 'Detachment of the 6–9 o’clock posteroinferior labrum with posterior scapular periosteal tear, paired with anteromedial humeral head impaction ("Reverse Hill-Sachs / trough line").' },
      { sequence: 'AP & Axillary Radiographs', appearance: 'Classic emergency-room trap: fixed internal rotation "lightbulb sign" + vertical sclerotic "trough line" on AP; axillary view immediately confirms locked posterior dislocation.' },
      { sequence: '3D CT En-Face', appearance: 'Quantify posterior glenoid rim bone loss %, glenoid retroversion angle (increased retroversion > 15° predisposes to posterior instability), and % humeral head anteromedial articular loss.' },
    ],
    measurements: [
      { metric: 'Reverse Hill-Sachs % Head Loss', method: 'Axial CT/MRI: angular arc of anteromedial impaction defect divided by total articular hemisphere.', cutoff: '< 20% conservative/repair · 20–45% McLaughlin subscapularis transfer · > 45% arthroplasty' },
      { metric: 'Glenoid Retroversion (Friedman)', method: 'Axial mid-glenoid slice: angle between scapular body axis and glenoid face line.', cutoff: 'Normal 0–8° retroversion · > 15° predisposes to recurrent posterior instability' },
    ],
    mimics: [
      { mimic: 'Kim Lesion', differentiator: 'Concealed incomplete posteroinferior intrasubstance tear with intact superficial articular margin + marginal chondral crack (no complete full-thickness avulsion).' },
      { mimic: 'POLPSA Lesion', differentiator: 'Posterior labrum detached with INTACT stripped posterior periosteum forming a redundant posterior capsular pouch.' },
    ],
    surgeonChecklist: [
      'Measure Reverse Hill-Sachs % articular surface loss (< 20% vs 20–45% vs > 45%) for McLaughlin transfer / allograft planning.',
      'Measure glenoid retroversion (Friedman line) and posterior glenoid bone loss %.',
      'Check for spinoglenoid notch paralabral cyst (very common with posterior labral tears) and lesser tuberosity avulsion.',
    ],
    synopticDictation:
      'MRI / CT SHOULDER (POSTERIOR INSTABILITY)\nPOSTERIOR LABRUM: Complete detachment of the 6–9 o’clock posteroinferior labrum with disruption of the posterior scapular periosteum (Reverse Bankart lesion) and minor posterior rim blunting.\nHUMERAL HEAD: Anteromedial Reverse Hill-Sachs impaction involving approximately 18% of the humeral articular surface with subchondral marrow edema.\nGLENOID VERSION: 14° glenoid retroversion on Friedman axis.\nIMPRESSION: Reverse Bankart lesion (6–9 o’clock) with 18% anteromedial Reverse Hill-Sachs impaction following posterior glenohumeral dislocation.',
  },

  'shoulder-instability:Kim': {
    sequences: [
      { sequence: 'Axial PD-FS / T1-FS MRA', appearance: 'Concealed, incomplete avulsion of the DEEP posteroinferior 6–9 o’clock labral base from the glenoid rim while the SUPERFICIAL articular labral edge stays intact — paired with a classic marginal chondral crack ("chondrolabral retroversion") and flattened posterior labrum.' },
      { sequence: 'Sagittal Oblique PD-FS', appearance: 'Loss of normal sharp posterior triangular height at 7–9 o’clock; subtle intrasubstance high signal and focal posterior glenoid rim cartilage fissure.' },
      { sequence: 'MRA Subtlety', appearance: 'May show ZERO contrast entering the deep concealed tear on routine MRA — look for the subtle linear chondral crack, flat posterior labral contour, and posterior glenoid retroversion!' },
    ],
    measurements: [
      { metric: 'Posterior Labral Height & Angle', method: 'Axial mid-inferior glenoid slice: assess flattened/blunted posterior labral triangle + posterior marginal cartilage fissure.', cutoff: 'Flattened contour + marginal chondral crack + deep cleft = Kim lesion' },
      { metric: 'Glenoid Retroversion', method: 'Friedman line on mid-glenoid axial slice.', cutoff: 'Frequently associated with increased retroversion (> 10–15°)' },
    ],
    mimics: [
      { mimic: 'Normal Posterior Labrum', differentiator: 'Most commonly MISSED posterior instability lesion because the superficial labral edge looks intact — inspect specifically for posterior marginal cartilage crack and deep base signal.' },
      { mimic: 'Complete Reverse Bankart', differentiator: 'Reverse Bankart has full-thickness separation of the superficial & deep labrum with contrast/fluid tracking freely to the posterior periosteum.' },
    ],
    surgeonChecklist: [
      'Explicitly call out "Kim lesion (concealed posteroinferior labral tear)" — surgeons must probe and release the intact superficial rim arthroscopically to expose and anchor the deep tear.',
      'Report posterior marginal chondral crack and measure glenoid retroversion.',
      'Screen spinoglenoid notch for subtle posterior paralabral cyst (secondary sign of hidden posterior labral tear!).',
    ],
    synopticDictation:
      'MRI SHOULDER (POSTERIOR INSTABILITY — KIM LESION)\nPOSTERIOR LABRUM: Incomplete concealed avulsion of the deep 6–9 o’clock posteroinferior labral base with loss of normal triangular contour and an adjacent marginal posteroinferior chondral fissure while the superficial labral margin remains intact (Kim lesion).\nSECONDARY SIGNS: Mild posterior glenoid retroversion (13°); no spinoglenoid paralabral cyst.\nIMPRESSION: Kim lesion (concealed posteroinferior labral avulsion with marginal chondral crack). Requires arthroscopic probing and posteroinferior capsulolabral repair.',
  },

  'shoulder-instability:POLPSA': {
    sequences: [
      { sequence: 'Axial T1-FS MRA / PD-FS', appearance: 'Detachment of the 6–9 o’clock posteroinferior labrum WITH medially stripped yet INTACT posterior scapular periosteum, allowing the posterior labrum to displace medially onto the posterior scapular neck and creating a redundant patulous posterior capsular pouch.' },
      { sequence: 'Sagittal Oblique PD-FS', appearance: 'Empty posteroinferior 6–9 o’clock bony rim with a medialized posterior labroligamentous sleeve scarred along the posterior neck.' },
      { sequence: 'Chronic Sequela', appearance: 'Frequently develops a secondary posterior glenoid rim ossification ("Bennett lesion" enthesophyte) in overhead throwing athletes!' },
    ],
    measurements: [
      { metric: 'Posterior Capsular Pouch Volume', method: 'Axial MRA at inferior glenoid level: measure medial stripping along posterior scapular neck.', cutoff: 'Stripping > 5–10 mm medially with intact periosteum = POLPSA' },
      { metric: 'Posterior Glenoid Bone Loss / Version', method: 'En-face sagittal + axial Friedman axis.', cutoff: 'Quantify retroversion & posterior attritional rim wear' },
    ],
    mimics: [
      { mimic: 'Reverse Bankart', differentiator: 'Reverse Bankart ruptures the posterior periosteum cleanly; POLPSA preserves an intact stripped posterior periosteal sleeve (posterior analog of ALPSA).' },
      { mimic: 'Normal Patulous Posterior Capsule', differentiator: 'POLPSA exhibits a bare posteroinferior rim and a distinct displaced labral sleeve medially on the posterior neck.' },
    ],
    surgeonChecklist: [
      'Specify POLPSA so the surgeon mobilizes the medialized posterior periosteal sleeve back up onto the glenoid rim and plicates the redundant posterior pouch.',
      'Check for associated Bennett posterior extra-articular ossification in throwing athletes and spinoglenoid notch paralabral cyst.',
      'Document glenoid retroversion and Reverse Hill-Sachs status.',
    ],
    synopticDictation:
      'MR ARTHROGRAM SHOULDER (POLPSA)\nPOSTERIOR LABRUM & CAPSULE: Avulsion of the 6–9 o’clock posteroinferior labrum with medial stripping of an intact posterior scapular periosteal sleeve onto the posterior scapular neck and a redundant posterior capsular recess (POLPSA lesion).\nASSOCIATED FINDINGS: No spinoglenoid notch cyst or Reverse Hill-Sachs impaction.\nIMPRESSION: Posterior Labrocapsular Periosteal Sleeve Avulsion (POLPSA). Requires surgical sleeve mobilization and posterior capsulolabral repair.',
  },

  /* ==========================================================================
   * 2. SCHATZKER TIBIAL PLATEAU 3D (TYPES I–VI)
   * ========================================================================== */
  'schatzker:I': {
    sequences: [
      { sequence: 'AP / Oblique Radiographs', appearance: 'Sharp oblique cleavage line splitting a pure lateral tibial condylar wedge laterally & inferiorly without central subchondral compaction.' },
      { sequence: 'Thin-Slice CT (Coronal / Axial MPR)', appearance: 'Confirms zero central articular depression (differentiating Type I from Type II) and maps exact anterolateral vs posterolateral column exit (Schatzker–Kfuri 2018).' },
      { sequence: 'Knee MRI (Coronal PD-FS)', appearance: 'Mandatory soft-tissue check: ~50% have a peripheral lateral meniscal tear that can become ENTRAPPED inside the fracture cleft, blocking closed reduction.' },
    ],
    measurements: [
      { metric: 'Articular Step-Off & Widening', method: 'Coronal CT: measure vertical step-off relative to intact medial joint line and lateral cortical widening.', cutoff: 'Step-off > 2–3 mm or widening > 5 mm → ORIF' },
      { metric: 'Kfuri 2018 Column Quadrant', method: 'Axial CT at subchondral plateau divided by virtual equator line.', cutoff: 'Anterolateral (AL) vs Posterolateral (PL)' },
    ],
    mimics: [
      { mimic: 'Schatzker Type II', differentiator: 'Any central articular cartilage-subchondral impaction plug beside the lateral wedge upgrades Type I → Type II (most common CT upgrade!).' },
      { mimic: 'Segond Avulsion Fracture', differentiator: 'Segond is a tiny vertical cortical rim fleck (< 3–5 mm) from the anterolateral ligament signaling ACL tear — NOT an articular condylar split.' },
    ],
    surgeonChecklist: [
      'Confirm zero central articular depression on coronal/sagittal CT (determines percutaneous lag screws vs bone grafting + plate).',
      'State exact lateral widening (mm) and step-off (mm) plus Kfuri AL/PL quadrant involvement.',
      'Flag suspected lateral meniscal entrapment or MCL/ACL injury for preoperative MRI.',
    ],
    synopticDictation:
      'CT KNEE (TIBIAL PLATEAU — SCHATZKER I)\nCLASSIFICATION: Schatzker Type I pure lateral tibial plateau split fracture (Kfuri anterolateral column).\nARTICULAR SURFACE: Vertical cleavage wedge with 4 mm lateral displacement and 3 mm articular step-off; no central subchondral depression.\nSOFT TISSUES: Moderate lipohemarthrosis; intact fibular head and medial plateau.\nIMPRESSION: Schatzker Type I lateral tibial plateau split fracture (4 mm widening). Recommend orthopedic evaluation for percutaneous screw vs lateral buttress fixation; consider MRI to exclude entrapped lateral meniscus.',
  },

  'schatzker:II': {
    sequences: [
      { sequence: 'AP / Cross-Table Lateral X-Ray', appearance: 'Lateral condylar split wedge + widened plateau + horizontal fat-fluid level (lipohemarthrosis) in the suprapatellar pouch.' },
      { sequence: 'Thin-Slice CT (Coronal / Sagittal / Axial)', appearance: 'Gold standard: clearly shows BOTH the outer lateral split wedge AND the impacted, depressed central-lateral subchondral articular bone plug driven into the metaphysis.' },
      { sequence: 'Knee MRI (PD-FS)', appearance: 'High incidence of lateral meniscal tear/entrapment (~45–60%), MCL tear (~25–30%), and ACL injury.' },
    ],
    measurements: [
      { metric: 'Articular Depression Depth', method: 'Coronal & sagittal CT: perpendicular distance from intact articular reference line down to deepest depressed subchondral fragment.', cutoff: '> 2–3 mm depression triggers surgical elevation + bone graft' },
      { metric: 'Plateau Widening', method: 'Coronal CT: lateral displacement of lateral tibial margin beyond lateral femoral condyle margin.', cutoff: '> 5 mm widening requires lateral buttress/locking plate' },
    ],
    mimics: [
      { mimic: 'Schatzker Type I', differentiator: 'Radiographs frequently miss the depressed subchondral plug; thin-slice CT reclassifies up to 30% of "Type I" X-rays into Type II.' },
      { mimic: 'Schatzker Type III', differentiator: 'Type III has an INTACT outer lateral cortical wall; Type II splits through the outer lateral cortex.' },
    ],
    surgeonChecklist: [
      'Report exact depression depth (mm), plateau widening (mm), and depressed articular area (cm² or % of lateral plateau) for bone-graft volume planning.',
      'Map Kfuri anterolateral vs posterolateral column involvement (posterolateral depression may require a separate posterolateral approach!).',
      'Document proximal fibular fracture status and knee joint congruence.',
    ],
    synopticDictation:
      'CT KNEE (TIBIAL PLATEAU — SCHATZKER II)\nCLASSIFICATION: Schatzker Type II lateral tibial plateau split-depression fracture involving the anterolateral and posterolateral columns (Kfuri 2018).\nMEASUREMENTS: Outer lateral split wedge displaced 6 mm laterally; impacted central-lateral articular plug depressed 7 mm below the native joint line.\nALIGNMENT & SOFT TISSUES: Medial plateau intact; continuous metaphysis-diaphysis; suprapatellar lipohemarthrosis present.\nIMPRESSION: Schatzker Type II lateral split-depression fracture (7 mm depression, 6 mm widening). Operative candidate for subchondral elevation, bone grafting, and lateral locking plate ORIF.',
  },

  'schatzker:III': {
    sequences: [
      { sequence: 'Cross-Table Lateral X-Ray', appearance: 'CRITICAL CLUE: standard AP X-ray can look nearly normal — a horizontal fat-fluid level (lipohemarthrosis) on cross-table lateral demands CT!' },
      { sequence: 'Coronal / Sagittal CT', appearance: 'Focal central or peripheral subchondral articular plug driven 5–10 mm into osteopenic lateral metaphyseal bone while the OUTER LATERAL CORTICAL RIM stays 100% intact.' },
      { sequence: 'MRI (T1 / PD-FS)', appearance: 'Sharp low-T1 subchondral impaction line surrounded by bright trabecular marrow edema; screens lateral meniscus & collateral ligaments.' },
    ],
    measurements: [
      { metric: 'Depression Depth & Area', method: 'Coronal & sagittal CT from native joint line to depressed subchondral plate.', cutoff: '> 2–3 mm depression or clinical valgus instability > 10° → elevation' },
      { metric: 'Lateral Cortical Rim Check', method: 'Trace entire lateral rim on axial CT.', cutoff: 'Must be completely intact (any breach = Type II)' },
    ],
    mimics: [
      { mimic: 'Spontaneous Subchondral Insufficiency Fracture (SIFK)', differentiator: 'SIFK usually affects the weight-bearing MEDIAL femoral condyle or medial plateau in older adults without acute valgus trauma or lipohemarthrosis.' },
      { mimic: 'Schatzker Type II', differentiator: 'Type II breaks the lateral cortex; Type III preserves a continuous lateral cortical ring.' },
    ],
    surgeonChecklist: [
      'Confirm intact lateral cortical rim (allows cortical-window tamp elevation or arthroscopically assisted reduction + raft screws).',
      'Quantify exact depression depth (mm) and whether depression is central (IIIa) vs lateral-marginal (IIIb, higher instability risk).',
      'Flag osteopenia and lipohemarthrosis.',
    ],
    synopticDictation:
      'CT KNEE (TIBIAL PLATEAU — SCHATZKER III)\nCLASSIFICATION: Schatzker Type III pure lateral tibial plateau depression fracture (intact outer lateral cortical wall).\nARTICULAR DEPRESSION: Central-lateral articular plug depressed 6 mm below the joint line across an 18 × 14 mm zone in osteopenic subchondral bone.\nIMPRESSION: Schatzker Type III pure lateral plateau depression (6 mm step-off) with intact lateral rim. Candidate for cortical-window elevation, void filler, and subchondral raft fixation.',
  },

  'schatzker:IV': {
    sequences: [
      { sequence: 'AP Radiograph & CT MPR', appearance: 'Oblique fracture splitting the denser MEDIAL tibial plateau — often exiting through the intercondylar eminence (ACL/PCL spine avulsion) with varus/posteromedial subluxation.' },
      { sequence: 'CT Angiography (CTA Runoff)', appearance: 'MANDATORY VASCULAR SCREEN whenever femorotibial subluxation, fracture-dislocation, or diminished ABI (< 0.9) is present — high rate of popliteal artery intimal flap or occlusion!' },
      { sequence: 'Axial CT (Posteromedial Shear)', appearance: 'Look specifically for a coronal-plane posteromedial shear fragment — requires a dedicated posteromedial buttress plate (standard medial plating misses it!).' },
    ],
    measurements: [
      { metric: 'Femorotibial Subluxation', method: 'Coronal & sagittal CT: medial/posterior translation of femur relative to tibia.', cutoff: 'Any subluxation = knee fracture-dislocation (vascular emergency!)' },
      { metric: 'ABI & CTA Threshold', method: 'Clinical vascular exam + CTA lower extremity.', cutoff: 'ABI < 0.9 or subluxation → urgent CTA popliteal artery' },
    ],
    mimics: [
      { mimic: 'Schatzker Type V', differentiator: 'Always trace the lateral condyle on axial CT — an occult lateral split upgrades Type IV to bicondylar Type V.' },
    ],
    surgeonChecklist: [
      'CRITICAL VASCULAR/NERVE ALERT: Flag high risk of popliteal artery injury and common peroneal nerve traction palsy (especially with Moore fracture-dislocation pattern).',
      'Explicitly report posteromedial coronal shear component (requires dedicated posteromedial approach & anti-glide buttress plate).',
      'Report intercondylar spine / ACL-PCL bony avulsion and PLC (lateral collateral / fibular head) avulsion.',
    ],
    synopticDictation:
      'CT KNEE (HIGH-ENERGY MEDIAL PLATEAU — SCHATZKER IV)\nCLASSIFICATION: Schatzker Type IV medial tibial plateau fracture-dislocation with posteromedial shear component.\nARTICULAR & SPINES: Large medial condylar split extending through the intercondylar eminence with 7 mm depression and medial femorotibial subluxation.\nCRITICAL ALERT: High risk of popliteal artery injury and peroneal nerve traction — urgent vascular exam and CTA recommended if ABI < 0.9.\nIMPRESSION: Unstable Schatzker Type IV medial plateau fracture-dislocation. Requires urgent neurovascular clearance and medial/posteromedial buttress ORIF.',
  },

  'schatzker:V': {
    sequences: [
      { sequence: 'Coronal & Axial CT (3D MPR)', appearance: 'Inverted-Y bicondylar split separating BOTH medial and lateral plateaus while preserving a central bony bridge linking the intercondylar eminence to the tibial diaphysis.' },
      { sequence: 'Sagittal CT', appearance: 'Critical discriminator from Type VI: verify unbroken cortical continuity between the central metaphysis and tibial shaft.' },
      { sequence: 'Soft-Tissue & Vascular Screen', appearance: 'Severe soft-tissue swelling/blistering risk; assess subcutaneous gas (open fracture), compartment tension, and popliteal vessel patency.' },
    ],
    measurements: [
      { metric: 'Bicondylar Widening & Depression', method: 'Coronal CT: measure medial and lateral depression separately + total bicondylar width vs distal femur.', cutoff: 'Any > 2–3 mm step-off or condylar widening → staged dual plating' },
      { metric: 'Metaphyseal-Diaphyseal Bridge', method: 'Coronal & sagittal CT at subcondylar level.', cutoff: 'Intact central continuity = Type V (complete separation = Type VI)' },
    ],
    mimics: [
      { mimic: 'Schatzker Type VI', differentiator: 'Any transverse/oblique fracture completely severing the articular block from the tibial shaft upgrades Type V → Type VI.' },
    ],
    surgeonChecklist: [
      'Explicitly map ALL 4 Kfuri columns (AL, PL, AM, PM) to determine staged spanning ex-fix and dual medial + lateral (or posteromedial) plate placement.',
      'Confirm intact central metaphyseal-diaphyseal continuity (Type V vs VI).',
      'Highlight high compartment syndrome & soft-tissue compromise risk.',
    ],
    synopticDictation:
      'CT KNEE (BICONDYLAR PLATEAU — SCHATZKER V)\nCLASSIFICATION: Schatzker Type V bicondylar tibial plateau fracture (inverted-Y pattern involving lateral and medial columns; central metaphysis remains continuous with diaphysis).\nARTICULAR SURFACE: 6 mm lateral depression, 4 mm medial step-off, and 9 mm bicondylar widening.\nIMPRESSION: High-energy Schatzker Type V bicondylar tibial plateau fracture. Recommend orthopedic trauma consult for staged spanning external fixation followed by dual-column ORIF; monitor compartments.',
  },

  'schatzker:VI': {
    sequences: [
      { sequence: 'Coronal / Sagittal / 3D CT', appearance: 'Complex comminuted bicondylar articular fracture PLUS a complete transverse or oblique subcondylar fracture completely dissociating the proximal articular block from the tibial diaphysis.' },
      { sequence: 'CTA Runoff (When Indicated)', appearance: 'Evaluate popliteal/trifurcation vessels in severe axial loading or displaced shaft-metaphysis dissociation.' },
      { sequence: 'Soft-Tissue Window CT', appearance: 'Screen actively for subcutaneous air (open fracture), intramuscular hematoma, and proximal fibular neck fracture (peroneal nerve risk).' },
    ],
    measurements: [
      { metric: 'Metaphyseal-Diaphyseal Dissociation', method: 'Coronal + sagittal CT below the tibial tubercle.', cutoff: 'Complete cortical separation of articular block from shaft = Type VI' },
      { metric: 'Axial Shortening & Angulation', method: 'Long-axis CT / full-length tibia radiographs.', cutoff: 'Report varus/valgus angulation and mm shortening for ex-fix traction' },
    ],
    mimics: [
      { mimic: 'Schatzker Type V', differentiator: 'Type V retains a central bony bridge to the shaft; Type VI completely separates the entire plateau from the diaphysis.' },
    ],
    surgeonChecklist: [
      'CRITICAL SOFT-TISSUE & COMPARTMENT ALERT: Highest incidence of acute compartment syndrome and soft-tissue necrosis (usually requires spanning external fixator before definitive ORIF).',
      'Map all 4 articular columns + subcondylar comminution length (cm) for dual locking plates or circular ring fixator planning.',
      'Report open-fracture gas pockets, proximal fibular fracture, and popliteal trifurcation status.',
    ],
    synopticDictation:
      'CT KNEE & PROXIMAL TIBIA (SCHATZKER VI)\nCLASSIFICATION: Schatzker Type VI bicondylar tibial plateau fracture with complete metaphyseal-diaphyseal dissociation.\nARTICULAR & SHAFT: Severe four-column articular comminution with 9 mm lateral depression and complete transverse subcondylar separation from the tibial diaphysis.\nSOFT TISSUES: Marked soft-tissue edema; no subcutaneous gas; monitor closely for compartment syndrome and vascular compromise.\nIMPRESSION: High-energy Schatzker Type VI tibial plateau fracture with metaphyseal-diaphyseal dissociation. Urgent orthopedic trauma consult for staged spanning external fixation.',
  },

  /* ==========================================================================
   * 3. DANIS-WEBER ANKLE FRACTURES 3D (A, B, C, MAISONNEUVE)
   * ========================================================================== */
  'weber-ankle:A': {
    sequences: [
      { sequence: 'AP / Mortise / Lateral X-Ray', appearance: 'Transverse lateral malleolus avulsion fracture entirely BELOW the level of the tibial plafond; syndesmosis and medial clear space remain completely normal.' },
      { sequence: 'CT Ankle (If Bimalleolar)', appearance: 'Look specifically for a VERTICAL shear fracture of the medial malleolus (Lauge-Hansen Supination-Adduction Stage 2) + medial tibial plafond marginal impaction!' },
    ],
    measurements: [
      { metric: 'Medial Clear Space (MCS)', method: 'Mortise radiograph (15° internal rotation) 5 mm below talar dome.', cutoff: 'Normal ≤ 4 mm (and ≤ superior tibiotalar space)' },
      { metric: 'Tibiofibular Clear Space (TFCS)', method: 'AP/Mortise view 1 cm proximal to tibial plafond.', cutoff: 'Normal < 6 mm (intact syndesmosis)' },
    ],
    mimics: [
      { mimic: 'Os Subfibulare', differentiator: 'Well-corticated, rounded accessory ossicle below the lateral malleolus tip with zero soft-tissue swelling or marrow edema.' },
      { mimic: 'Weber B', differentiator: 'Weber B begins AT the plafond level and courses obliquely superoposteriorly on the lateral radiograph.' },
    ],
    surgeonChecklist: [
      'Confirm completely intact medial malleolus (if vertical medial shear fracture exists, check medial plafond for marginal articular impaction requiring elevation & anti-glide plate!).',
      'Confirm normal MCS (≤ 4 mm) and congruent mortise for safe non-operative boot management.',
    ],
    synopticDictation:
      'RADIOGRAPHS ANKLE (3 VIEWS — WEBER A)\nFIBULA: Transverse infrasyndesmotic avulsion fracture of the distal lateral malleolus below the tibial plafond (Danis-Weber Type A).\nMORTISE: Normal medial clear space (3 mm) and tibiofibular clear space (4 mm); intact medial and posterior malleoli.\nIMPRESSION: Stable isolated Danis-Weber Type A infrasyndesmotic lateral malleolus fracture; congruent ankle mortise.',
  },

  'weber-ankle:B': {
    sequences: [
      { sequence: 'Mortise & Lateral Radiographs', appearance: 'Oblique/spiral distal fibular fracture starting AT the tibial plafond and coursing superoposteriorly on the lateral view (Lauge-Hansen SER II vs SER IV).' },
      { sequence: 'Weight-Bearing / Gravity Stress Mortise', appearance: 'DECISION CLINCHER: distinguishes stable SER II (intact deep deltoid, MCS ≤ 4 mm) from unstable SER IV (deep deltoid tear, MCS > 4 mm + lateral talar shift)!' },
      { sequence: 'CT Ankle (If Trimalleolar)', appearance: 'Quantifies posterior malleolus fragment size (% tibial plafond) and Chaput/Wagstaffe syndesmotic avulsions.' },
    ],
    measurements: [
      { metric: 'Medial Clear Space (MCS)', method: 'Mortise view (and gravity-stress / weight-bearing view if equivocal).', cutoff: '> 4 mm (or > 1 mm wider than superior clear space) = UNSTABLE SER IV (ORIF)' },
      { metric: 'Posterior Malleolus Plafond %', method: 'Sagittal CT/lateral X-ray.', cutoff: '> 20–25% articular surface or incisura instability → posterior fixation' },
    ],
    mimics: [
      { mimic: 'Stable SER II vs Unstable SER IV', differentiator: 'Never clear an isolated Weber B as "stable" on a non-weight-bearing film alone — recommend weight-bearing or gravity-stress mortise radiograph!' },
    ],
    surgeonChecklist: [
      'Report exact Medial Clear Space (mm) and recommend gravity-stress or weight-bearing mortise radiograph if MCS is borderline (3.5–4.5 mm) to rule out occult deltoid tear (SER IV).',
      'Assess posterior malleolus (Volkmann) and anterolateral tibial plafond (Tillaux-Chaput) fragments.',
      'Document fibular shortening or talar tilt.',
    ],
    synopticDictation:
      'RADIOGRAPHS ANKLE (WEBER B — SER EVALUATION)\nFIBULA: Oblique transsyndesmotic distal fibular fracture originating at the tibial plafond and extending superoposteriorly (Danis-Weber Type B).\nMORTISE STABILITY: Medial clear space measures 5.5 mm with mild lateral talar shift indicating deep deltoid ligament disruption (unstable SER IV equivalent); check posterior malleolus.\nIMPRESSION: Unstable Danis-Weber Type B lateral malleolus fracture with widened medial clear space (deep deltoid tear). Orthopedic referral for ORIF.',
  },

  'weber-ankle:C': {
    sequences: [
      { sequence: 'AP / Mortise / Lateral Radiographs', appearance: 'Fibular fracture clearly ABOVE the syndesmosis/tibial plafond with widened tibiofibular clear space (> 6 mm), decreased tibiofibular overlap (< 6 mm AP / < 1 mm mortise), and medial malleolar fracture or deltoid tear.' },
      { sequence: 'Axial CT (1 cm Above Plafond)', appearance: 'Evaluates fibular malreduction in the tibial incisura (anterior/posterior translation or rotation), posterior malleolus syndesmotic PITFL attachment, and osteochondral talar dome lesions.' },
    ],
    measurements: [
      { metric: 'Tibiofibular Clear Space (TFCS)', method: 'AP & mortise views 1 cm proximal to tibial plafond.', cutoff: '> 6 mm = syndesmotic disruption (most reliable view-independent metric)' },
      { metric: 'Tibiofibular Overlap (TFO)', method: 'AP view & mortise view 1 cm above plafond.', cutoff: '< 6 mm on AP or < 1 mm on mortise = syndesmotic diastasis' },
      { metric: 'Medial Clear Space (MCS)', method: 'Mortise view.', cutoff: '> 4 mm = medial deltoid/malleolar instability' },
    ],
    mimics: [
      { mimic: 'High Weber B', differentiator: 'Any fibular fracture line originating cleanly ABOVE the tibial plafond implies complete interosseous membrane rupture up to the fracture level (Weber C).' },
    ],
    surgeonChecklist: [
      'Confirm inherent mortise instability requiring fibular length restoration + transsyndesmotic TightRope or screw stabilization.',
      'Report incisura alignment, posterior malleolus PITFL fragment (fixing posterior malleolus often restores syndesmotic stability!), and talar dome osteochondral injury.',
    ],
    synopticDictation:
      'RADIOGRAPHS / CT ANKLE (WEBER C — UNSTABLE)\nFIBULA: Suprasyndesmotic fibular shaft fracture 4.5 cm proximal to the tibial plafond (Danis-Weber Type C).\nSYNDESMOSIS & MEDIAL: Widened tibiofibular clear space (8 mm), absent mortise tibiofibular overlap, and displaced transverse medial malleolar fracture with lateral talar shift.\nIMPRESSION: Unstable Danis-Weber Type C ankle fracture with complete syndesmotic disruption. Recommend orthopedic ORIF and syndesmotic stabilization.',
  },

  'weber-ankle:Maisonneuve': {
    sequences: [
      { sequence: 'Ankle Mortise Radiographs', appearance: 'RED-FLAG TRAP: isolated transverse medial malleolar fracture OR isolated widened medial clear space (> 4 mm) + widened tibiofibular clear space (> 6 mm) with a COMPLETELY NORMAL distal fibula on ankle views!' },
      { sequence: 'Full-Length Tibia/Fibula Radiographs', appearance: 'MANDATORY NEXT STEP: reveals the spiral/oblique proximal fibular neck fracture where pronation-external rotation force exited after tearing the entire interosseous membrane.' },
    ],
    measurements: [
      { metric: 'Tibiofibular Clear Space (TFCS)', method: 'Ankle AP/mortise 1 cm above plafond.', cutoff: '> 6 mm + isolated medial injury → MANDATORY full-length fibula X-rays' },
      { metric: 'Medial Clear Space (MCS)', method: 'Ankle mortise.', cutoff: '> 4 mm without distal fibula fracture = Maisonneuve until proven otherwise' },
    ],
    mimics: [
      { mimic: 'Isolated Medial Malleolar Fracture / Ankle Sprain', differentiator: 'Never sign off an isolated medial malleolus fracture or widened MCS without checking full-length proximal fibula radiographs!' },
    ],
    surgeonChecklist: [
      'CRITICAL CALL: Unstable pan-syndesmotic ankle injury — requires ankle syndesmotic fixation (TightRope/screws) + medial repair; the proximal fibular fracture itself is NOT plated (common peroneal nerve risk!).',
      'Flag common peroneal nerve clinical exam at the fibular neck.',
    ],
    synopticDictation:
      'RADIOGRAPHS ANKLE + FULL-LENGTH TIBIA/FIBULA (MAISONNEUVE)\nANKLE MORTISE: Widened medial clear space (6 mm), widened tibiofibular clear space (7.5 mm), and transverse medial malleolar fracture without distal fibular fracture.\nPROXIMAL FIBULA: Full-length views confirm a spiral fracture of the proximal fibular neck (Maisonneuve fracture — high Weber C equivalent).\nIMPRESSION: Unstable Maisonneuve fracture with complete syndesmotic and interosseous membrane disruption. Urgent orthopedic referral for syndesmotic stabilization (assess common peroneal nerve).',
  },

  /* ==========================================================================
   * 4. DEMENTIA & LOBAR ATROPHY 3D (7 TYPES)
   * ========================================================================== */
  'neuro-dementia:Normal': {
    sequences: [
      { sequence: '3D Sagittal T1 MPRAGE + Coronal Oblique', appearance: 'Preserved hippocampal height with tight choroid fissures & temporal horns (MTA 0), tight posterior cingulate/precuneus sulci (Koedam 0), and smooth convex superior midbrain margin.' },
      { sequence: 'Axial T2 FLAIR & SWI', appearance: 'Minimal punctate white matter foci (Fazekas 0–1) and ZERO lobar/deep cerebral microbleeds on SWI.' },
      { sequence: 'Axial DWI / ADC', appearance: 'No cortical ribbon or striatal restricted diffusion.' },
    ],
    measurements: [
      { metric: 'Scheltens MTA Score', method: 'Coronal T1 perpendicular to long axis of hippocampus at anterior pons level.', cutoff: 'Normal: < 2 (age < 75y) · < 3 (age ≥ 75y)' },
      { metric: 'Evans Index', method: 'Max frontal horn width / max inner skull biparietal diameter on axial slice.', cutoff: 'Normal < 0.30' },
      { metric: 'Callosal Angle', method: 'Coronal plane perpendicular to AC-PC line at posterior commissure.', cutoff: 'Normal 100°–120°' },
    ],
    mimics: [
      { mimic: 'Age-Appropriate Mild Global Atrophy', differentiator: 'Proportionate mild sulcal and ventricular widening WITHOUT focal hippocampal, knife-edge frontotemporal, or DESH mismatch.' },
    ],
    surgeonChecklist: [
      'Report standardized quantitative visual scales on every memory clinic MRI: MTA (R/L), Koedam, Fazekas, Evans Index, and SWI microbleed count.',
    ],
    synopticDictation:
      'MRI BRAIN (DEMENTIA PROTOCOL — NORMAL)\nVISUAL SCALES: Scheltens MTA Right 0 / Left 0; Koedam parietal 0; Fazekas WMH 0; Evans Index 0.25; SWI microbleeds 0.\nBRAINSTEM & DWI: Normal midbrain/pons ratio; no DWI cortical restriction.\nIMPRESSION: Age-appropriate normal brain parenchymal volumes without Alzheimer, frontotemporal, NPH, or prion pattern.',
  },

  'neuro-dementia:Alzheimer': {
    sequences: [
      { sequence: 'Coronal T1 (Perpendicular to Hippocampus)', appearance: 'Bilateral symmetric hippocampal volume loss with widened choroid fissure and dilated temporal horn of lateral ventricle (Scheltens MTA ≥ 2 if < 75y, ≥ 3 if ≥ 75y).' },
      { sequence: 'Sagittal & Coronal T1 (Posterior Parietal)', appearance: 'Widening of the posterior cingulate sulcus, parieto-occipital sulcus, and precuneus atrophy (Koedam grade 2–3 — especially prominent in early-onset AD < 65y!).' },
      { sequence: 'Axial SWI (MANDATORY ARIA SCREEN)', appearance: 'Count exact number of lobar cerebral microbleeds and check for cortical superficial siderosis (CAA) — directly determines eligibility for anti-amyloid monoclonal antibody therapy (lecanemab / donanemab)!' },
    ],
    measurements: [
      { metric: 'Scheltens MTA (0–4)', method: 'Coronal T1 at anterior pons: choroid fissure width, temporal horn width, hippocampal height.', cutoff: 'Abnormal: ≥ 2 (< 75y) · ≥ 3 (≥ 75y)' },
      { metric: 'SWI Microbleeds (ARIA-H Gate)', method: 'Count distinct blooming hypointense foci (< 10 mm) on SWI + screen superficial siderosis.', cutoff: '> 4 microbleeds OR any superficial siderosis = CONTRAINDICATION to anti-amyloid therapy' },
      { metric: 'Koedam Parietal Score (0–3)', method: 'Sagittal paramedian + coronal + axial posterior cingulate/precuneus.', cutoff: '≥ 2 supports AD (key in younger patients with mild MTA)' },
    ],
    mimics: [
      { mimic: 'LATE (TDP-43 Encephalopathy > 80y)', differentiator: 'Severe isolated hippocampal sclerosis/atrophy in octogenarians with SPARED parietal/precuneus cortex (Koedam 0–1) and negative amyloid PET.' },
      { mimic: 'Semantic Variant FTD', differentiator: 'Markedly ASYMMETRIC anterior temporal pole "knife-edge" atrophy rather than symmetric hippocampal + posterior parietal loss.' },
    ],
    surgeonChecklist: [
      'MANDATORY ANTI-AMYLOID SAFETY CHECK: Report exact SWI lobar microbleed count (< 4 vs ≥ 5), superficial siderosis, macrohemorrhage (> 10 mm), and severe Fazekas 3 white matter disease.',
      'Provide quantitative MTA (Right/Left), Koedam, and Fazekas grades.',
      'Confirm absence of reversible NPH (DESH) or acute infarct.',
    ],
    synopticDictation:
      'MRI BRAIN (DEMENTIA & ANTI-AMYLOID ELIGIBILITY)\nVISUAL RATINGS: Scheltens MTA Right 3 / Left 3 (abnormal); Koedam posterior parietal 2; Fazekas WMH 1; Evans Index 0.27.\nARIA-H BASELINE (SWI): 1 punctate right occipital microbleed; no cortical superficial siderosis or macrohemorrhage.\nIMPRESSION: Bilateral symmetric medial temporal and posterior parietal atrophy classic for Alzheimer disease; baseline SWI shows < 4 microbleeds and no superficial siderosis (meets radiographic ARIA-H safety threshold).',
  },

  'neuro-dementia:FTD': {
    sequences: [
      { sequence: '3D T1 (Axial / Coronal / Sagittal)', appearance: 'Severe, strikingly ASYMMETRIC "knife-edge" atrophy of the frontal lobes (bvFTD) and/or anterior temporal poles (svPPA) with sharp posterior cutoff sparing occipital & posterior parietal lobes.' },
      { sequence: 'Axial T2 FLAIR', appearance: 'Subcortical gliosis/hyperintensity directly underlying the atrophied knife-edge frontal or anterior temporal gyri; anterior corpus callosum thinning.' },
      { sequence: 'FDG-PET Correlation', appearance: 'Confluent asymmetric frontotemporal hypometabolism with preserved posterior cingulate/precuneus metabolism (opposite to AD!).' },
    ],
    measurements: [
      { metric: 'Anterior-to-Posterior Gradient', method: 'Compare frontal/anterior temporal sulcal widening vs posterior parietal (Koedam) & occipital cortex.', cutoff: 'Severe anterior > posterior gradient + asymmetry favors FTD over AD' },
      { metric: 'Temporal Pole vs Posterior Hippocampus', method: 'Coronal T1 from temporal tip back to hippocampal tail.', cutoff: 'Temporal tip severely worse than posterior hippocampus = svPPA FTD' },
    ],
    mimics: [
      { mimic: 'Frontal-Variant Alzheimer Disease', differentiator: 'AD typically retains posterior parietal/precuneus atrophy (Koedam ≥ 2) and positive amyloid PET/CSF biomarkers.' },
      { mimic: 'Prior Contusion / Encephalomalacia', differentiator: 'Post-traumatic gliosis shows focal hemosiderin staining on SWI and stationary margins.' },
    ],
    surgeonChecklist: [
      'Specify FTD anatomic phenotype: behavioral-variant (bvFTD, bilateral frontal/anterior insula), semantic PPA (left > right anterior temporal pole), or non-fluent PPA (left inferior frontal / Broca).',
      'Alert neurology: cholinesterase inhibitors (donepezil) can paradoxically worsen agitation in FTD.',
    ],
    synopticDictation:
      'MRI BRAIN (FRONTOTEMPORAL DEGENERATION)\nPARENCHYMA: Marked asymmetric (left > right) "knife-edge" atrophy of the anterior temporal poles and orbitofrontal/anterior insular cortex with mild subcortical FLAIR gliosis. Posterior parietal (Koedam 0) and occipital lobes are conspicuously spared.\nIMPRESSION: Asymmetric frontotemporal lobar atrophy characteristic of Frontotemporal Dementia (FTLD spectrum); recommend clinical/biomarker subtyping.',
  },

  'neuro-dementia:NPH': {
    sequences: [
      { sequence: 'Coronal T1 (At Posterior Commissure)', appearance: 'CLASSIC TRIAD (DESH): Ventriculomegaly (Evans > 0.30) + ACUTE callosal angle (< 90°) + dilated Sylvian fissures + TIGHT, compressed high-convexity parasagittal sulci!' },
      { sequence: 'Sagittal T2-Weighted (Aqueduct)', appearance: 'Prominent CSF flow void through the cerebral aqueduct (hyperdynamic CSF stroke volume) without aqueductal stenosis or obstructive mass.' },
      { sequence: 'Axial FLAIR', appearance: 'Smooth periventricular transependymal CSF capping; focally dilated isolated sulcal pockets ("transport sulci") along the medial/lateral convexity.' },
    ],
    measurements: [
      { metric: 'Evans Index', method: 'Axial slice: max frontal horn width / max inner skull biparietal diameter.', cutoff: '> 0.30 confirms ventriculomegaly' },
      { metric: 'Callosal Angle', method: 'Coronal slice perpendicular to AC-PC plane strictly AT the posterior commissure.', cutoff: '< 90° (typically 50°–80°) = NPH · > 100° = ex-vacuo atrophy!' },
      { metric: 'DESH Sign', method: 'Coronal T1: compare Sylvian fissure width vs high-convexity parasagittal sulci.', cutoff: 'Wide Sylvian + tight high convexity = strong predictor of shunt response' },
    ],
    mimics: [
      { mimic: 'Ex-Vacuo Ventriculomegaly (Atrophy)', differentiator: 'Atrophy shows WIDE high-convexity sulci, OBTUSE callosal angle (> 100°), and proportional hippocampal/cortical loss — does NOT benefit from shunting!' },
      { mimic: 'Obstructive Aqueductal Stenosis', differentiator: 'Sagittal high-res T2 (CISS/FIESTA) shows proximal aqueductal funneling/web with a SMALL 4th ventricle (NPH has normal/slightly prominent 4th ventricle).' },
    ],
    surgeonChecklist: [
      'Report ALL 3 quantitative NPH metrics: Evans Index (> 0.30), Callosal Angle at posterior commissure (< 90°), and DESH positivity.',
      'Exclude obstructive lesion in the aqueduct/4th ventricle on sagittal T2.',
      'Flag as REVERSIBLE dementia — candidate for high-volume lumbar puncture tap test and VP shunt evaluation.',
    ],
    synopticDictation:
      'MRI BRAIN (REVERSIBLE HYDROCEPHALUS — NPH)\nVENTRICLES & CSF SPACES: Communicating ventriculomegaly with Evans Index 0.36, acute callosal angle of 72° at the posterior commissure, disproportionately enlarged Sylvian fissures, and effaced high-convexity parasagittal sulci (positive DESH sign). Prominent aqueductal T2 flow void without obstructive mass.\nIMPRESSION: Classic imaging triad of Normal Pressure Hydrocephalus (DESH positive). Potentially reversible dementia — recommend clinical correlation and high-volume lumbar puncture trial for shunt candidacy.',
  },

  'neuro-dementia:PSP': {
    sequences: [
      { sequence: 'Midline Sagittal 3D T1', appearance: 'Pathognomonic "Hummingbird / King Penguin" sign: selective concavity and flattening of the superior midbrain tegmentum relative to a preserved convex pontine belly.' },
      { sequence: 'Axial T1 / T2 (Midbrain Level)', appearance: '"Mickey Mouse" or "Morning Glory" sign: concave lateral tegmental margins and widened interpeduncular cistern with preserved cerebral peduncles.' },
      { sequence: 'Axial FLAIR / T2', appearance: 'Superior cerebellar peduncle (SCP) thinning & mild T2 hyperintensity (contrasting with normal middle cerebellar peduncles — opposite to MSA!).' },
    ],
    measurements: [
      { metric: 'Midbrain-to-Pons Area Ratio', method: 'Midline sagittal T1: planimetric midbrain area divided by pons area.', cutoff: '< 0.12–0.15 strongly favors PSP over PD/MSA' },
      { metric: 'Midbrain AP Diameter', method: 'Axial T2 through superior colliculi (interpeduncular fossa to aqueductal margin).', cutoff: '< 12–14 mm abnormal' },
      { metric: 'MR Parkinsonism Index (MRPI)', method: 'MRPI = (Pons / Midbrain area) × (MCP / SCP width).', cutoff: '> 13.55 = high specificity (~95%+) for PSP!' },
    ],
    mimics: [
      { mimic: 'Idiopathic Parkinson Disease (PD)', differentiator: 'Normal midbrain area and MRPI (< 12) on conventional MRI; look for loss of nigrosome-1 "swallow-tail" sign on high-res SWI.' },
      { mimic: 'MSA-C', differentiator: 'MSA selectively shrinks the PONS and MIDDLE cerebellar peduncles ("Hot Cross Bun"), sparing the midbrain superior profile.' },
    ],
    surgeonChecklist: [
      'Report midline sagittal Hummingbird sign + midbrain AP diameter (< 12–14 mm) and midbrain/pons ratio or MRPI (> 13.5).',
      'Explicitly confirm preserved pons & MCPs (ruling out MSA) and no NPH DESH (PSP can mimic NPH gait!).',
    ],
    synopticDictation:
      'MRI BRAIN (ATYPICAL PARKINSONISM — PSP)\nBRAINSTEM: Selective midbrain tegmental atrophy with concave superior margin ("Hummingbird" sign on sagittal T1), concave lateral tegmentum ("Morning Glory" sign on axial views), midbrain AP diameter 10.5 mm, and thinned superior cerebellar peduncles. Pons and middle cerebellar peduncles remain preserved.\nIMPRESSION: Classic selective midbrain atrophy supporting Progressive Supranuclear Palsy (PSP) over idiopathic Parkinson disease and MSA.',
  },

  'neuro-dementia:MSA': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR (Pons — MSA-C)', appearance: 'Cruciform pontine T2 hyperintensity ("Hot Cross Bun" sign) from selective degeneration of transverse pontocerebellar fibers + bilateral middle cerebellar peduncle (MCP) T2 hyperintensity and cerebellar atrophy.' },
      { sequence: 'Axial T2 / SWI (Basal Ganglia — MSA-P)', appearance: 'Posterolateral putaminal atrophy with a hyperintense T2 lateral "putaminal rim" (note: subtle rim can be normal at 3T — requires putaminal atrophy + SWI hypointensity!).' },
      { sequence: 'Midline Sagittal T1', appearance: 'Markedly flattened pontine belly and widened 4th ventricle / cerebellar folia with preserved midbrain profile.' },
    ],
    measurements: [
      { metric: 'MCP Width', method: 'Sagittal/axial T1 perpendicular to middle cerebellar peduncle.', cutoff: '< 8.0 mm strongly favors MSA-C over PD & PSP' },
      { metric: 'Pontine Belly Flattening', method: 'Midline sagittal T1.', cutoff: 'Flat anterior pons + wide 4th ventricle = MSA-C' },
    ],
    mimics: [
      { mimic: 'Spinocerebellar Ataxia (SCA 2/3)', differentiator: 'Can also produce a Hot Cross Bun sign — correlate with family history & younger age of onset.' },
      { mimic: 'Normal 3T Putaminal Rim', differentiator: 'A thin T2 bright lateral putaminal rim alone can be physiologic at 3T; true MSA-P requires concomitant putaminal volume loss and dark SWI iron deposition.' },
    ],
    surgeonChecklist: [
      'Sub-classify MSA-C (pontocerebellar/Hot Cross Bun) vs MSA-P (striatonigral putaminal atrophy).',
      'Alert neurology to poor levodopa response and autonomic / nocturnal laryngeal stridor risk.',
    ],
    synopticDictation:
      'MRI BRAIN (ATYPICAL PARKINSONISM — MSA-C)\nPOSTERIOR FOSSA: Prominent pontine and cerebellar atrophy with cruciform pontine T2 hyperintensity ("Hot Cross Bun" sign) and symmetric bilateral middle cerebellar peduncle thinning (< 7.5 mm) and T2 hyperintensity. Midbrain tegmentum is relatively preserved.\nIMPRESSION: Pontocerebellar degeneration classic for Multiple System Atrophy, cerebellar type (MSA-C).',
  },

  'neuro-dementia:CJD': {
    sequences: [
      { sequence: 'Axial DWI + ADC (MANDATORY)', appearance: 'EMERGENCY CLINCHER: Strikingly bright DWI > FLAIR asymmetric "cortical ribboning" (frontal, parietal, insular, cingulate — classically SPARING perirolandic cortex) with matching DARK ADC, plus anterior-to-posterior caudate & putamen restriction.' },
      { sequence: 'Axial FLAIR', appearance: 'Subtle compared to DWI! Never miss CJD by reading FLAIR without inspecting DWI/ADC.' },
      { sequence: 'Post-Contrast T1', appearance: 'STRICTLY ZERO contrast enhancement and ZERO mass effect (distinguishes CJD from encephalitis, lymphoma, and infarct!).' },
    ],
    measurements: [
      { metric: 'DWI > FLAIR Cortical Ribbon', method: 'Compare b=1000 DWI against ADC and FLAIR across cortex + striatum + dorsomedial thalamus.', cutoff: '≥ 2 cortical regions OR striatum + cortex on DWI with low ADC = high probability sCJD' },
      { metric: 'Pulvinar / Hockey-Stick Sign', method: 'Axial DWI at thalamic level.', cutoff: 'Pulvinar > anterior putamen brightness = variant CJD (vCJD)' },
    ],
    mimics: [
      { mimic: 'Autoimmune / Paraneoplastic Encephalitis & Seizure', differentiator: 'Status epilepticus and limbic encephalitis involve medial temporal lobes and often improve on follow-up; sCJD persists/progresses relentlessly over weeks.' },
      { mimic: 'Hypoxic-Ischemic / Hyperammonemic Encephalopathy', differentiator: 'Strictly SYMMETRIC diffuse cortical + basal ganglia restriction with acute clinical precipitant (cardiac arrest / liver failure).' },
    ],
    surgeonChecklist: [
      'CRITICAL IMMEDIATE PHONE CALL to Neurology — rapidly progressive prion emergency.',
      'Trigger CSF RT-QuIC testing and alert surgical/neurosurgical teams regarding prion instrument decontamination protocols.',
      'Confirm zero enhancement, zero mass effect, and asymmetric perirolandic-sparing DWI cortical ribboning.',
    ],
    synopticDictation:
      'MRI BRAIN (CRITICAL RESULT — SUSPECTED PRION DISEASE)\nDWI / ADC: Asymmetric gyriform restricted diffusion ("cortical ribboning", DWI >> FLAIR with corresponding ADC hypointensity) involving the left frontoparietal, insular, and cingulate cortex (sparing perirolandic gyrus) plus bilateral caudate heads and anterior putamina. Zero mass effect and zero contrast enhancement.\nIMPRESSION: High-probability sporadic Creutzfeldt-Jakob Disease (sCJD). CRITICAL FINDING communicated directly to Neurology; recommend CSF RT-QuIC and prion precautions.',
  },

  /* ==========================================================================
   * 5. LEUKODYSTROPHIES 3D (VAN DER KNAAP ALGORITHM — 5 TYPES)
   * ========================================================================== */
  'neuro-leukodystrophy:X-ALD': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'Symmetric confluent parieto-occipital white matter and corpus callosum SPLENIUM hyperintensity strictly SPARING subcortical U-fibers (3-zone histology: necrotic center, active inflammatory middle zone, leading demyelination edge).' },
      { sequence: 'Post-Contrast T1 (MANDATORY)', appearance: 'Crisp garland-like LEADING-EDGE contrast enhancement at the advancing anterior border — proves ACTIVE cerebral inflammatory demyelination!' },
      { sequence: 'Axial DWI / ADC', appearance: 'Mild restricted diffusion along the active inflammatory leading edge.' },
    ],
    measurements: [
      { metric: 'Loes MRI Severity Score (0–34)', method: 'Structured scoring across parieto-occipital, anterior temporal, frontal, corpus callosum, visual/auditory pathways, and atrophy.', cutoff: 'Loes < 9 + active leading-edge enhancement = URGENT HSCT / gene therapy window!' },
    ],
    mimics: [
      { mimic: 'Krabbe Disease', differentiator: 'Also involves splenium/parieto-occipital WM, but typically presents in infancy with optic nerve hypertrophy and dense CT thalami without classic garland leading-edge enhancement.' },
      { mimic: 'PCNSL / Butterfly Glioblastoma', differentiator: 'Neoplasms cause mass effect and thick irregular nodular rim enhancement rather than symmetric non-mass-like 3-zone splenial demyelination.' },
    ],
    surgeonChecklist: [
      'URGENT CALL: Calculate Loes score and flag leading-edge enhancement — boys with Loes < 9 and early active cerebral X-ALD have a narrow therapeutic window for allogeneic HSCT or gene therapy!',
      'Recommend immediate plasma Very-Long-Chain Fatty Acids (VLCFA) and adrenal insufficiency (cortisol/ACTH) screen.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (CEREBRAL X-ALD)\nWHITE MATTER: Symmetric confluent parieto-occipital white matter and corpus callosum splenial T2/FLAIR hyperintensity with relative U-fiber sparing and classic garland-like leading-edge contrast enhancement (active inflammatory zone).\nLOES SEVERITY: Estimated Loes score < 9 (early active cerebral disease).\nIMPRESSION: Characteristic active cerebral X-linked Adrenoleukodystrophy (X-ALD). URGENT recommendation for plasma VLCFA, adrenal axis testing, and expedited HSCT / gene therapy evaluation.',
  },

  'neuro-leukodystrophy:MLD': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'Symmetric confluent butterfly periventricular and deep white matter hyperintensity with preserved dark radial perivascular myelin dots/stripes ("tigroid / leopard-skin" pattern) and STRICT subcortical U-fiber sparing.' },
      { sequence: 'Post-Contrast T1', appearance: 'STRICTLY ZERO parenchymal contrast enhancement (key differentiator from active X-ALD and Alexander disease!).' },
      { sequence: 'Axial DWI', appearance: 'Mild symmetric periventricular restricted diffusion along advancing sulfatide-laden white matter.' },
    ],
    measurements: [
      { metric: 'U-Fiber & Enhancement Gate', method: 'Inspect subcortical arcuate fibers on T2/FLAIR and post-contrast T1.', cutoff: 'Spared U-fibers + Tigroid stripes + ZERO enhancement = MLD' },
    ],
    mimics: [
      { mimic: 'X-Linked ALD', differentiator: 'X-ALD is posterior-predominant with active leading-edge contrast enhancement; MLD is diffuse periventricular butterfly with ZERO enhancement.' },
      { mimic: 'Pelizaeus-Merzbacher Disease (PMD)', differentiator: 'PMD is a diffuse T1-bright/isointense hypomyelination (normal/near-normal T1), whereas MLD is T1-dark true demyelination.' },
    ],
    surgeonChecklist: [
      'Highlight tigroid pattern + U-fiber sparing + zero enhancement → direct leukocyte Arylsulfatase A enzyme assay & ARSA sequencing.',
      'Check cranial nerve enhancement (rarely seen in infantile MLD) and gallbladder polyposis/sludge on abdominal US if clinically indicated.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (WHITE MATTER)\nWHITE MATTER: Symmetric confluent periventricular butterfly T2/FLAIR hyperintensity and T1 hypointensity demonstrating preserved radial perivascular stripes ("tigroid" pattern) and complete sparing of subcortical U-fibers. Zero parenchymal contrast enhancement.\nIMPRESSION: Classic Metachromatic Leukodystrophy (MLD) pattern; recommend leukocyte arylsulfatase A assay and ARSA genetic testing.',
  },

  'neuro-leukodystrophy:Canavan': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'Early DIFFUSE, symmetric subcortical U-fiber white matter swelling and T2 hyperintensity (centripetal spread!) paired with bilateral GLOBUS PALLIDUS and THALAMIC involvement (sparing caudate & putamen!).' },
      { sequence: 'MR Spectroscopy (Single-Voxel MRS — CLINCHER)', appearance: 'Pathognomonic towering N-acetylaspartate (NAA) peak at 2.02 ppm with markedly elevated NAA/Cr ratio!' },
      { sequence: 'Head Circumference / Calvarium', appearance: 'Striking macrocephaly (differentiates from most microcephalic leukodystrophies).' },
    ],
    measurements: [
      { metric: 'MRS NAA / Creatine Ratio', method: 'Intermediate/long TE (135–288 ms) single-voxel MRS in affected white matter.', cutoff: 'Markedly elevated 2.02 ppm NAA peak (pathognomonic for ASPA deficiency)' },
      { metric: 'Deep Grey Selectivity', method: 'Axial T2 at basal ganglia level.', cutoff: 'Globus pallidus + thalamus BRIGHT · Caudate + putamen SPARED' },
    ],
    mimics: [
      { mimic: 'Alexander Disease', differentiator: 'Also macrocephalic, but FRONTAL-predominant with periventricular rim enhancement and caudate/putamen swelling (and LOW/normal NAA on MRS).' },
      { mimic: 'MLC (Megalencephalic Leukoencephalopathy with Subcortical Cysts)', differentiator: 'Macrocephaly + diffuse U-fibers, but hallmark anterior temporal SUBCORTICAL CYSTS and normal/low NAA.' },
    ],
    surgeonChecklist: [
      'Always add single-voxel MRS when macrocephaly + diffuse U-fiber involvement is seen — elevated 2.02 ppm NAA is virtually diagnostic non-invasively.',
      'Confirm globus pallidus + thalamic involvement with caudate/putamen sparing; recommend urine NAA and ASPA genetic confirmation.',
    ],
    synopticDictation:
      'MRI & MRS BRAIN (MACROCEPHALIC LEUKODYSTROPHY)\nWHITE MATTER & DEEP GREY: Macrocephaly with diffuse symmetric subcortical U-fiber swelling and T2 hyperintensity plus bilateral globus pallidus and thalamic involvement (sparing caudate/putamen).\nMRS (TE 144 ms): Markedly elevated, pathognomonic N-acetylaspartate (NAA) peak at 2.02 ppm.\nIMPRESSION: Canavan disease (aspartoacylase deficiency); confirm with urine NAA and ASPA gene testing.',
  },

  'neuro-leukodystrophy:Alexander': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'Symmetric FRONTAL-PREDOMINANT white matter demyelination + macrocephaly + pathognomonic T2-DARK / T1-BRIGHT periventricular rim + swelling/hyperintensity of caudate heads & putamina.' },
      { sequence: 'Post-Contrast T1', appearance: 'Patchy/nodular contrast enhancement of the periventricular rim, frontal white matter, basal ganglia, optic chiasm, and brainstem!' },
      { sequence: 'Midline Sagittal T1 (Adult/Juvenile)', appearance: 'Classic "Tadpole Brainstem" — severe atrophy of the medulla and upper cervical spinal cord with a preserved bulbous pontine belly.' },
    ],
    measurements: [
      { metric: 'Van der Knaap MRI Criteria (5 Features)', method: '1) Frontal predominance, 2) Periventricular rim (T1 bright/T2 dark), 3) Basal ganglia/thalami abnormality, 4) Brainstem abnormality, 5) Contrast enhancement.', cutoff: '≥ 4 of 5 criteria = highly specific for GFAP Alexander disease' },
    ],
    mimics: [
      { mimic: 'Canavan Disease', differentiator: 'Canavan is diffuse U-fiber (no frontal predominance), has ZERO enhancement, spares caudate/putamen, and shows a towering NAA peak.' },
      { mimic: 'Frontal Variant X-ALD', differentiator: 'Rare (~5% X-ALD) lacks the T1-bright/T2-dark periventricular rim and basal ganglia swelling.' },
    ],
    surgeonChecklist: [
      'Score all 5 Van der Knaap Alexander MRI criteria explicitly in Findings.',
      'Check medulla/cervical cord for "tadpole brainstem" and direct GFAP genetic sequencing.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (ALEXANDER DISEASE)\nFINDINGS: Macrocephaly with symmetric frontal-predominant white matter T2 hyperintensity, characteristic T1-hyperintense / T2-hypointense periventricular rim, caudate/putaminal swelling, brainstem signal abnormality, and patchy periventricular/basal ganglia contrast enhancement (5/5 Van der Knaap criteria).\nIMPRESSION: Characteristic Alexander disease; recommend GFAP genetic confirmation.',
  },

  'neuro-leukodystrophy:ADLD': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR (Brainstem & Cerebellum)', appearance: 'Strikingly symmetric T2 hyperintensity of BOTH middle cerebellar peduncles (MCPs), cerebellar white matter, and descending corticospinal tracts (pons → internal capsule → corona radiata) with relative sparing of periventricular rim.' },
      { sequence: 'Cervical Spine MRI (T2)', appearance: 'Diffuse cervical/thoracic spinal cord white matter atrophy and T2 hyperintensity — key clue separating adult ADLD from MS!' },
      { sequence: 'Post-Contrast T1', appearance: 'ZERO contrast enhancement.' },
    ],
    measurements: [
      { metric: 'MCP + CST Symmetry', method: 'Axial FLAIR/T2 through pons and posterior limb of internal capsule.', cutoff: 'Symmetric bilateral MCP + continuous CST + ZERO enhancement = adult ADLD' },
    ],
    mimics: [
      { mimic: 'Primary Progressive Multiple Sclerosis (PPMS)', differentiator: 'MS plaques are ASYMMETRIC, multifocal, ovoid (Dawson fingers), and involve the callososeptal interface; ADLD is strictly symmetric along MCPs & corticospinal tracts.' },
      { mimic: 'FXTAS (Fragile X Tremor-Ataxia)', differentiator: 'Also produces bilateral symmetric MCP sign, typically in men > 50y with intention tremor/parkinsonism and FMR1 premutation (less diffuse spinal cord involvement).' },
    ],
    surgeonChecklist: [
      'Prevent misdiagnosis as PPMS or ischemic leukoencephalopathy — explicitly recommend LMNB1 gene duplication testing.',
      'Correlate with adult-onset dysautonomia (orthostatic hypotension, bladder dysfunction) preceding pyramidal ataxia.',
    ],
    synopticDictation:
      'MRI BRAIN & CERVICAL SPINE (ADULT LEUKODYSTROPHY)\nWHITE MATTER & BRAINSTEM: Symmetric non-enhancing T2/FLAIR hyperintensity involving bilateral middle cerebellar peduncles, cerebellar white matter, and descending corticospinal tracts extending into the frontoparietal centrum semiovale with relative periventricular rim sparing; mild cervical cord atrophy.\nIMPRESSION: Classic Adult-Onset Autosomal Dominant Leukodystrophy (ADLD) pattern; recommend LMNB1 duplication genetic testing rather than empiric MS immunosuppression.',
  },

  /* ==========================================================================
   * 6. HIV CNS INFECTIONS 3D (6 TYPES)
   * ========================================================================== */
  'neuro-hiv-cns:Toxoplasmosis': {
    sequences: [
      { sequence: 'Post-Contrast T1', appearance: 'Multiple ring-enhancing lesions in the BASAL GANGLIA and corticomedullary junction with surrounding vasogenic edema — classic "Eccentric Target Sign" (asymmetric mural enhancing nodule inside a ring, ~95% specific!).' },
      { sequence: 'DSC Perfusion (rCBV — KEY SEPARATOR)', appearance: 'LOW perfusion rCBV (< 1.0–1.5 relative to contralateral normal white matter) inside the enhancing rim (contrasts sharply with hyperperfused PCNSL!).' },
      { sequence: 'DWI / ADC & SWI', appearance: 'Typically NO central restricted diffusion (facilitated central ADC, unlike bacterial abscess!) and occasional punctate intralesional SWI hemorrhage.' },
    ],
    measurements: [
      { metric: 'DSC Perfusion rCBV Ratio', method: 'Place ROI on thickest enhancing rim vs normal contralateral white matter.', cutoff: 'rCBV < 1.0–1.5 favors Toxoplasmosis · rCBV > 1.5–2.5 favors PCNSL' },
      { metric: '2-Week Therapeutic Trial Gate', method: 'Repeat MRI after 10–14 days of empiric pyrimethamine/sulfadiazine (or TMP-SMX).', cutoff: 'Clear size/edema reduction confirms Toxo; no response → biopsy for PCNSL!' },
    ],
    mimics: [
      { mimic: 'Primary CNS Lymphoma (PCNSL)', differentiator: 'PCNSL is usually solitary/periventricular/corpus callosum, hyperdense on CT, DARK on ADC, HIGH rCBV, and HOT on FDG-PET/Thallium-201.' },
      { mimic: 'Pyogenic Bacterial Abscess', differentiator: 'Pyogenic abscess shows strikingly BRIGHT central DWI / DARK central ADC (viscous pus) and a smooth thin T2-dark dual-rim capsule.' },
    ],
    surgeonChecklist: [
      'Always report lesion count, basal ganglia vs periventricular distribution, eccentric target sign, DWI/ADC, and perfusion rCBV ratio.',
      'Recommend 2-week empiric anti-Toxoplasma therapy with repeat MRI (avoid premature steroids unless life-threatening herniation, as steroids mask PCNSL!).',
    ],
    synopticDictation:
      'MRI BRAIN W/WO + PERFUSION (HIV — CD4 < 100)\nLESIONS: Multiple ring-enhancing lesions in the bilateral basal ganglia and grey-white junction (largest 2.1 cm in left lentiform nucleus demonstrating an eccentric mural enhancing nodule — "eccentric target sign") with marked vasogenic edema and mild subfalcine mass effect.\nADVANCED MRI: No central DWI restriction; LOW perfusion rCBV (0.7× normal WM) in the enhancing rim.\nIMPRESSION: Multifocal cerebral Toxoplasmosis strongly favored over PCNSL. Recommend 2-week empiric anti-Toxoplasma therapy with follow-up MRI to confirm response.',
  },

  'neuro-hiv-cns:PCNSL': {
    sequences: [
      { sequence: 'Non-Contrast CT + Post-Contrast T1', appearance: 'Hyperdense on CT (high nuclear-to-cytoplasmic ratio); solitary or paucifocal PERIVENTRICULAR / subependymal or corpus callosum "butterfly" mass with thick irregular/ring enhancement (ring necrosis is common in HIV/AIDS PCNSL!).' },
      { sequence: 'DWI / ADC (HIGH CELLULARITY)', appearance: 'Markedly BRIGHT DWI / DARK ADC throughout the solid enhancing component (much darker ADC than Toxoplasmosis!).' },
      { sequence: 'DSC Perfusion (rCBV) & FDG-PET', appearance: 'ELEVATED rCBV (> 1.5–2.5) with characteristic leakage curve, and intensely FDG-PET / Thallium-201 AVID (Toxoplasmosis is cold!).' },
    ],
    measurements: [
      { metric: 'Solid Wall ADC & rCBV', method: 'ROI over solid enhancing tissue (avoiding central necrosis).', cutoff: 'Low ADC (< 0.7–0.8 × 10⁻³ mm²/s) + High rCBV (> 1.5) + FDG-hot = PCNSL' },
      { metric: 'Periventricular / Ependymal Contact', method: 'Axial & coronal post-contrast T1.', cutoff: 'Subependymal / corpus callosum spread strongly favors PCNSL over Toxo' },
    ],
    mimics: [
      { mimic: 'Cerebral Toxoplasmosis', differentiator: 'Toxoplasmosis favors basal ganglia/corticomedullary junction, has LOW rCBV, facilitated ADC, cold FDG-PET, and responds in 14 days to anti-Toxo therapy.' },
      { mimic: 'Butterfly Glioblastoma', differentiator: 'GBM shows higher rCBV (> 4–6), profuse SWI intratumoral hemorrhage/necrosis, and occurs in immunocompetent older adults (not EBV+ CD4 < 50).' },
    ],
    surgeonChecklist: [
      'CRITICAL STEROID WARNING: Advise clinical team to HOLD corticosteroids prior to stereotactic biopsy if clinically safe (steroids rapidly lyse lymphoma cells causing non-diagnostic biopsy!).',
      'Recommend CSF EBV PCR and FDG-PET (if perfusion is equivocal).',
    ],
    synopticDictation:
      'MRI BRAIN W/WO + PERFUSION (HIV — SUSPECTED PCNSL)\nMASS: Solitary 3.4 cm periventricular mass centered on the corpus callosum genu/ependymal margin with thick heterogeneous rim enhancement, markedly restricted diffusion (low ADC) in the solid rim, and elevated perfusion rCBV (2.3× normal WM).\nCRITICAL NOTE: Advise holding corticosteroids prior to stereotactic biopsy if clinically feasible to preserve diagnostic yield.\nIMPRESSION: Primary CNS Lymphoma (EBV-associated) strongly favored over Toxoplasmosis; recommend CSF EBV PCR and neurosurgical biopsy evaluation.',
  },

  'neuro-hiv-cns:PML': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'ASYMMETRIC, multifocal confluent subcortical white matter plaques hugging and SCALLOPING the subcortical U-fibers (parieto-occipital/frontal/MCPs) with ZERO mass effect!' },
      { sequence: 'Axial T1 & Post-Contrast T1', appearance: 'Distinctly T1-HYPOINTENSE ("dark on T1", proving true demyelination) with ZERO contrast enhancement (unless immune reconstitution — PML-IRIS — develops after starting ART!).' },
      { sequence: 'Axial DWI', appearance: 'Thin rim of restricted diffusion along the advancing demyelinating edge; SWI may show a dark subcortical U-fiber paramagnetic rim.' },
    ],
    measurements: [
      { metric: 'U-Fiber Scalloping & T1 Darkness', method: 'Compare T1 vs FLAIR along the cortical ribbon.', cutoff: 'Asymmetric U-fiber scalloping + T1-dark + ZERO mass effect + ZERO enhancement = PML' },
      { metric: 'PML-IRIS Watch', method: 'Compare post-ART follow-up post-contrast T1.', cutoff: 'New patchy/punctate "Milky Way" enhancement + edema after ART = PML-IRIS!' },
    ],
    mimics: [
      { mimic: 'HIV Encephalopathy (HIVE)', differentiator: 'HIVE is SYMMETRIC, periventricular, strictly SPARES subcortical U-fibers, and is T1-ISOINTENSE (not T1-dark).' },
      { mimic: 'Low-Grade Astrocytoma / Gliomatosis', differentiator: 'Glioma expands gyri with mass effect and elevated Cho/Cr on MRS; PML causes zero mass effect (or mild local atrophy).' },
    ],
    surgeonChecklist: [
      'Differentiate cleanly from HIV Encephalopathy (asymmetric + U-fibers + T1-dark = PML) to trigger urgent CSF JC Virus PCR.',
      'Warn clinicians to monitor for PML-IRIS (paradoxical enhancement & mass effect) after initiating/optimizing antiretroviral therapy.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (HIV — PML)\nWHITE MATTER: Asymmetric confluent right parieto-occipital and left frontal white matter FLAIR hyperintensity with sharp scalloping of the subcortical U-fibers, corresponding T1 hypointensity, thin leading-edge DWI brightness, ZERO mass effect, and ZERO contrast enhancement.\nIMPRESSION: Classic Progressive Multifocal Leukoencephalopathy (PML). Recommend CSF JC virus PCR and ART optimization (monitor for PML-IRIS on follow-up).',
  },

  'neuro-hiv-cns:HIV-Enceph': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR', appearance: 'SYMMETRIC, hazy confluent periventricular and deep white matter hyperintensity that STRICTLY SPARES the subcortical U-fibers, paired with generalized cerebral atrophy.' },
      { sequence: 'Axial T1 & Post-Contrast T1', appearance: 'ISOINTENSE on T1 (NOT T1-dark like PML!), ZERO mass effect, and ZERO contrast enhancement.' },
      { sequence: 'Axial DWI', appearance: 'No restricted diffusion.' },
    ],
    measurements: [
      { metric: 'HIVE vs PML 4-Point Rule', method: 'Symmetry · U-fibers · T1 signal · Atrophy.', cutoff: 'Symmetric + Spared U-fibers + T1-isointense + Diffuse atrophy = HIVE' },
    ],
    mimics: [
      { mimic: 'PML (JC Virus)', differentiator: 'PML is ASYMMETRIC, involves scalloped subcortical U-fibers, and is distinctly T1-DARK.' },
      { mimic: 'Chronic Microvascular Ischemia', differentiator: 'Similar appearance in older patients (> 60y), but symmetric hazy periventricular WM + global atrophy in a young HIV+ patient points directly to HIVE.' },
    ],
    surgeonChecklist: [
      'Explicitly contrast against PML (spared U-fibers, T1-isointense, symmetric) to prevent unnecessary biopsy.',
      'Recommend CNS-penetrating antiretroviral therapy (CPE-optimized ART).',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (HIV ENCEPHALOPATHY)\nPARENCHYMA: Generalized cerebral volume loss disproportionate to age with symmetric hazy periventricular FLAIR hyperintensity strictly sparing the subcortical U-fibers. Lesions are T1-isointense without mass effect, restricted diffusion, or contrast enhancement.\nIMPRESSION: Findings consistent with HIV Encephalopathy (HAND); no asymmetric U-fiber T1-dark plaque to suggest PML. Recommend CNS-penetrating ART optimization.',
  },

  'neuro-hiv-cns:Cryptococcus': {
    sequences: [
      { sequence: 'Axial T2 / FLAIR (Basal Ganglia)', appearance: 'Clustered "soap-bubble" gelatinous pseudocysts dilating the Virchow-Robin perivascular spaces in the bilateral basal ganglia, thalami, and midbrain — T2-bright, T1-dark, and intermediate/incomplete FLAIR suppression (mucoid material!).' },
      { sequence: 'Post-Contrast T1', appearance: 'Typically MINIMAL or ABSENT enhancement in severely immunocompromised hosts (CD4 < 100); occasional basal leptomeningeal or choroid plexus ("cryptococcoma") enhancement.' },
      { sequence: 'Axial DWI', appearance: 'Variable mild mucoid restriction inside larger gelatinous pseudocysts.' },
    ],
    measurements: [
      { metric: 'Soap-Bubble Virchow-Robin Cluster', method: 'Axial T2 + FLAIR at anterior commissure / basal ganglia.', cutoff: 'Clustered non-enhancing mucoid basal ganglia cysts in CD4 < 100 = Cryptococcus' },
    ],
    mimics: [
      { mimic: 'Benign Enlarged Perivascular Spaces (EPVS)', differentiator: 'Normal EPVS suppress COMPLETELY dark on FLAIR (pure CSF), are smaller/linear, and do not expand rapidly or show mild DWI/leptomeningeal change.' },
      { mimic: 'Toxoplasmosis', differentiator: 'Toxoplasmosis shows thick ring enhancement and severe vasogenic edema; cryptococcal pseudocysts have minimal edema and minimal enhancement.' },
    ],
    surgeonChecklist: [
      'Flag urgent serum & CSF Cryptococcal Antigen (CrAg) and opening pressure measurement (cryptococcal meningitis causes dangerous intracranial hypertension!).',
      'Check ventricles for acute communicating hydrocephalus.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (HIV — CRYPTOCOCCUS)\nBASAL GANGLIA: Clustered "soap-bubble" T2-hyperintense, incompletely FLAIR-suppressing mucoid cystic dilations along the bilateral basal ganglia Virchow-Robin spaces with minimal surrounding edema and trace basal leptomeningeal enhancement (gelatinous pseudocysts).\nIMPRESSION: Characteristic CNS Cryptococcosis with basal ganglia gelatinous pseudocysts. Recommend urgent CSF Cryptococcal Antigen (CrAg), opening pressure measurement, and antifungal induction.',
  },

  'neuro-hiv-cns:CNS-TB': {
    sequences: [
      { sequence: 'Post-Contrast T1 (Basal Cisterns)', appearance: 'CLASSIC TRIAD: Thick, avid exudative leptomeningeal enhancement filling the suprasellar, interpeduncular, and ambient BASAL CISTERNS + communicating hydrocephalus + ring-enhancing caseating tuberculomas (T2-DARK necrotic centers!).' },
      { sequence: 'Axial DWI / ADC (CRITICAL CHECK)', appearance: 'Acute lenticulostriate / thalamoperforator BASAL GANGLIA & INTERNAL CAPSULE INFARCTS caused by obliterative endarteritis of vessels traversing the basal exudate!' },
      { sequence: 'Axial T2 (Tuberculomas)', appearance: 'Caseating tuberculomas characteristically display a T2-HYPOINTENSE core (unlike T2-bright pyogenic abscesses).' },
    ],
    measurements: [
      { metric: 'CNS TB Diagnostic Triad', method: '1) Thick basal cistern enhancement, 2) Communicating hydrocephalus, 3) Basal ganglia perforator DWI infarcts.', cutoff: 'Triad in immunocompromised host = CNS TB until proven otherwise' },
    ],
    mimics: [
      { mimic: 'Neurosarcoidosis / Leptomeningeal Carcinomatosis', differentiator: 'Also enhance basal cisterns, but CNS TB carries high incidence of acute lenticulostriate DWI infarcts and T2-dark caseating tuberculomas.' },
      { mimic: 'Toxoplasmosis', differentiator: 'Toxoplasmosis lacks thick basal cistern leptomeningeal exudate and communicating hydrocephalus.' },
    ],
    surgeonChecklist: [
      'URGENT CALL: Check DWI for acute basal ganglia/internal capsule endarteritis infarcts and ventricles for acute hydrocephalus requiring CSF diversion.',
      'Trigger immediate RIPE anti-TB therapy + adjunctive corticosteroids (reduces mortality/infarcts!) and CSF AFB/GeneXpert MTB PCR.',
    ],
    synopticDictation:
      'MRI BRAIN W/WO CONTRAST (CRITICAL — CNS TUBERCULOSIS)\nMENINGES & VENTRICLES: Thick, avid leptomeningeal enhancement coating the suprasellar, interpeduncular, and Sylvian basal cisterns with communicating hydrocephalus and two small T2-hypointense, ring-enhancing parenchymal tuberculomas.\nDWI / ADC: Acute focal punctate restricted diffusion in the right lentiform nucleus consistent with lenticulostriate perforator endarteritis infarct.\nIMPRESSION: Classic CNS Tuberculosis triad (basal exudative meningitis, communicating hydrocephalus, and acute perforator infarct). Urgent infectious disease / neurology management (RIPE + dexamethasone).',
  },

  ...HIP_RADIOLOGIST_DEPTH,
  ...MENISCUS_RADIOLOGIST_DEPTH,
  ...WRIST_RADIOLOGIST_DEPTH,
  ...SPINE_RADIOLOGIST_DEPTH,
  ...PELVIS_RADIOLOGIST_DEPTH,
  ...AORTA_RADIOLOGIST_DEPTH,
  ...RENAL_RADIOLOGIST_DEPTH,
  ...LIVER_RADIOLOGIST_DEPTH,
  ...NECK_RADIOLOGIST_DEPTH,
  ...STROKE_RADIOLOGIST_DEPTH,
};

export function getRadiologistDepth(studioId: string, typeId: string): StudioRadiologistDepth | undefined {
  return DEPTH_BY_KEY[`${studioId}:${typeId}`];
}
