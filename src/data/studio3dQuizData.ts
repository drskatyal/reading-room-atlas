export interface Studio3DQuizQuestion {
  id: string;
  studioId: string;
  targetTypeId: string;
  difficulty: 'Core' | 'Fellowship';
  clinicalStem: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  consultantRationale: string;
  boardPearl: string;
}

export const STUDIO3D_QUIZ_BANK: Studio3DQuizQuestion[] = [
  /* ==========================================================================
   * 1. SCHATZKER TIBIAL PLATEAU 3D (schatzker)
   * ========================================================================== */
  {
    id: 'schatzker-q1',
    studioId: 'schatzker',
    targetTypeId: 'III',
    difficulty: 'Core',
    clinicalStem:
      'A 69-year-old osteopenic woman twists her knee during a low-energy fall. Cross-table lateral radiograph reveals a suprapatellar fat-fluid level, while CT shows a 6 mm central lateral articular impaction with a completely intact outer lateral cortical rim.',
    question: 'Which Schatzker classification and primary management strategy best fit this 3D specimen?',
    options: [
      'Schatzker Type I pure lateral split — percutaneous lag screw fixation',
      'Schatzker Type II split-depression — lateral buttress plate with bone graft',
      'Schatzker Type III pure lateral depression — cortical window elevation with graft and raft screws',
      'Schatzker Type V bicondylar fracture — staged spanning external fixation',
    ],
    correctIndex: 2,
    consultantRationale:
      'Isolated central or peripheral lateral articular depression with an intact outer lateral cortical wall defines Schatzker Type III, classically occurring in osteopenic bone. Because the lateral cortex stays intact, standard AP radiographs frequently appear subtle and a cross-table lateral lipohemarthrosis is often the sole radiographic clue.',
    boardPearl:
      'In Schatzker Type III, an unbroken lateral rim allows bone-graft elevation through a metaphyseal cortical window (or arthroscopically assisted elevation) supported by subchondral raft screws.',
  },
  {
    id: 'schatzker-q2',
    studioId: 'schatzker',
    targetTypeId: 'IV',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 34-year-old motorcyclist presents after high-energy varus knee trauma with an oblique fracture extending from the intercondylar eminence through the medial tibial cortex and mild posteromedial femorotibial subluxation.',
    question: 'What is the most critical immediate complication to exclude in this Schatzker pattern?',
    options: [
      'Popliteal artery intimal injury and common peroneal nerve traction palsy',
      'Isolated peripheral lateral meniscal entrapment without neurovascular risk',
      'Occult lateral epicondylar avulsion fracture of the distal femur',
      'Chronic anterior tibial tubercle traction apophysitis',
    ],
    correctIndex: 0,
    consultantRationale:
      'Schatzker Type IV involves the stronger medial tibial plateau and requires high-energy varus-axial force, frequently representing a spontaneous knee fracture-dislocation. It carries the worst prognosis among unicondylar fractures and mandates urgent neurovascular assessment with low threshold for lower-extremity CTA.',
    boardPearl:
      'Always treat a Schatzker Type IV medial tibial plateau fracture with intercondylar spine involvement as a knee fracture-dislocation until popliteal artery patency and peroneal nerve function are confirmed.',
  },
  {
    id: 'schatzker-q3',
    studioId: 'schatzker',
    targetTypeId: 'VI',
    difficulty: 'Core',
    clinicalStem:
      'A 41-year-old roofer falls from a height onto an extended leg. Thin-slice CT demonstrates bicondylar plateau comminution plus a complete transverse subcondylar fracture separating the entire proximal articular block from the tibial diaphysis.',
    question: 'Which feature definitively upgrades this bicondylar injury from Schatzker Type V to Type VI?',
    options: [
      'Presence of a suprapatellar lipohemarthrosis on cross-table lateral view',
      'Complete metaphyseal-diaphyseal dissociation separating the articular block from the tibial shaft',
      'Central articular depression exceeding 3 mm on the lateral condyle',
      'Concomitant proximal fibular head avulsion fracture',
    ],
    correctIndex: 1,
    consultantRationale:
      'Both Schatzker V and VI involve both medial and lateral plateaus, but Type V preserves an intact central cortical bridge between the intercondylar eminence and tibial shaft. A transverse or oblique subcondylar fracture disconnecting the metaphysis from the diaphysis defines Type VI and carries the highest risk of compartment syndrome.',
    boardPearl:
      'Schatzker V keeps central shaft continuity (inverted-Y); Schatzker VI breaks metaphyseal-diaphyseal continuity and typically requires staged spanning external fixation before definitive dual plating.',
  },

  /* ==========================================================================
   * 2. DANIS-WEBER ANKLE FRACTURES 3D (weber-ankle)
   * ========================================================================== */
  {
    id: 'weber-q1',
    studioId: 'weber-ankle',
    targetTypeId: 'Maisonneuve',
    difficulty: 'Core',
    clinicalStem:
      'A 28-year-old footballer twists his ankle in pronation-external rotation. Three-view ankle radiographs demonstrate an isolated medial malleolar fracture with 6 mm medial clear space widening and an entirely intact distal fibula.',
    question: 'What is the mandatory next imaging step to avoid the classic board-exam miss?',
    options: [
      'Weight-bearing midfoot oblique radiographs to exclude Lisfranc diastasis',
      'Full-length tibia and fibula radiographs to identify a proximal fibular Maisonneuve fracture',
      'Calcaneal axial Harris-Beath view to quantify Bohler angle',
      'Immediate ankle MRI without additional radiographs because the mortise is stable',
    ],
    correctIndex: 1,
    consultantRationale:
      'A pronation-external rotation force tearing the medial malleolus or deep deltoid ligament and rupturing the entire syndesmosis and interosseous membrane frequently exits proximally through the fibular neck (Maisonneuve high Weber C variant). Missing it leaves an unstable mortise untreated.',
    boardPearl:
      'Any isolated medial malleolar fracture or widened medial clear space (> 4 mm) with a normal distal fibula mandates full-length tibia/fibula views; fixation stabilizes the distal syndesmosis rather than plating the proximal fibula.',
  },
  {
    id: 'weber-q2',
    studioId: 'weber-ankle',
    targetTypeId: 'B',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 43-year-old runner sustains a spiral oblique distal fibular fracture beginning at the level of the tibial plafond and coursing superoposteriorly. On mortise view, the medial clear space measures 5.5 mm versus a 3.0 mm superior tibiotalar space.',
    question: 'How does the medial clear space measurement alter management of this Danis-Weber Type B fracture?',
    options: [
      'Confirms a stable SER II pattern suitable for functional walking-boot management',
      'Indicates deep deltoid ligament rupture (unstable SER IV bimalleolar-equivalent) requiring ORIF',
      'Excludes syndesmotic or medial injury because the fracture originates at the plafond',
      'Indicates an infrasyndesmotic supination-adduction avulsion',
    ],
    correctIndex: 1,
    consultantRationale:
      'Transsyndesmotic Danis-Weber Type B fractures split evenly between stable (intact medial structures, SER II) and unstable (medial malleolar fracture or deep deltoid tear, SER IV). A medial clear space exceeding 4 mm (or wider than the superior tibiotalar clear space) proves deep deltoid incompetence and talar shift.',
    boardPearl:
      'A Weber B fibular fracture with medial clear space > 4 mm is a bimalleolar-equivalent unstable ankle fracture; always inspect the posterior malleolus on the lateral view as well.',
  },

  /* ==========================================================================
   * 3. SHOULDER INSTABILITY 3D (shoulder-instability)
   * ========================================================================== */
  {
    id: 'shoulder-q1',
    studioId: 'shoulder-instability',
    targetTypeId: 'HAGL',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 24-year-old rugby flanker has recurrent anterior shoulder instability after forced abduction-external rotation. Coronal oblique T2-FS shows loss of the normal U-shaped axillary pouch with a drooping J-shaped inferior capsule and fluid leaking along the medial humeral neck.',
    question: 'Why is identifying this exact lesion before arthroscopy a critical consultant call?',
    options: [
      'It represents a normal developmental variant that should never be sutured',
      'Isolated arthroscopic Bankart repair fails unless the humeral IGHL avulsion is directly reattached',
      'It indicates posterior capsulolabral instability requiring a McLaughlin transfer',
      'It is purely a chondral divot managed by isolated microfracture',
    ],
    correctIndex: 1,
    consultantRationale:
      'Humeral Avulsion of the Glenohumeral Ligament (HAGL) detaches the axillary pouch off the medial humeral neck, converting the normal coronal U-shaped pouch into the pathognomonic J-sign with fluid extravasation down the humeral shaft. Frequently paired with subscapularis tearing (~65%), it causes recurrent instability if treated only on the glenoid side.',
    boardPearl:
      'Always verify a crisp U-shaped axillary pouch on coronal oblique T2-FS in every instability shoulder MRI; a hanging J-sign signals HAGL (or BHAGL if carrying a medial humeral cortical bone fleck).',
  },
  {
    id: 'shoulder-q2',
    studioId: 'shoulder-instability',
    targetTypeId: 'Buford',
    difficulty: 'Core',
    clinicalStem:
      'A 31-year-old competitive swimmer undergoes shoulder MRI for impingement. Axial PD-FS shows complete absence of the 1 to 3 o’clock anterosuperior labrum paired with a thick cord-like structure directly anterior to the glenoid tracing from the superior biceps anchor toward the subscapularis, while the 3 to 6 o’clock labrum is intact.',
    question: 'What is the correct diagnosis and surgical directive?',
    options: [
      'Displaced anterosuperior Bankart flap — urgent suture-anchor refixation',
      'Buford complex normal variant — do NOT repair, as fixation permanently restricts external rotation',
      'ALPSA chronic medialized labral sleeve — mobilize and reanchor onto the rim',
      'SLAP IV bucket-handle tear extending into the long head of biceps tendon',
    ],
    correctIndex: 1,
    consultantRationale:
      'The Buford complex (~1.5% to 2% of shoulders) combines a congenitally absent 1 to 3 o’clock anterosuperior labrum with a thickened, cord-like middle glenohumeral ligament (MGHL). Tracing the cord smoothly from the superior labral/biceps anchor down to the subscapularis with an intact 3 to 6 o’clock labrum confirms this benign variant.',
    boardPearl:
      'Never mistake the 1 to 3 o’clock Buford complex for a displaced anterior labral tear; inadvertently suturing a cord-like MGHL to the glenoid rim causes severe iatrogenic loss of external rotation.',
  },
  {
    id: 'shoulder-q3',
    studioId: 'shoulder-instability',
    targetTypeId: 'Perthes',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 21-year-old baseball pitcher has marked anterior apprehension after subluxation, yet neutral-position axial MRI shows the 3 to 6 o’clock labrum sitting nearly flush on the anterior rim. On ABER MR arthrography, tensioning the AIGHL pulls open a sharp anteroinferior labral tear tethered by an intact medially stripped scapular periosteum.',
    question: 'Which anterior instability lesion is demonstrated in this 3D specimen?',
    options: [
      'Perthes lesion (labral detachment with intact stripped scapular periosteum)',
      'GLAD lesion (superficial labral flap with adjacent glenoid cartilage defect)',
      'Kim lesion (concealed deep 6 to 9 o’clock posteroinferior labral avulsion)',
      'Classic osseous Bankart fracture with > 20% glenoid bone loss',
    ],
    correctIndex: 0,
    consultantRationale:
      'In a Perthes lesion, the anteroinferior labrum tears off the glenoid rim while the anterior scapular periosteum strips medially without rupturing, holding the torn labrum deceptively close to its anatomic seat on neutral MRI. ABER positioning places traction on the anterior band of the IGHL and unmasks the cleft.',
    boardPearl:
      'Classic triad of anterior periosteal lesions: Bankart tears the periosteum completely, Perthes leaves the periosteum intact in place (unmasked by ABER), and ALPSA rolls the intact periosteal sleeve medially onto the glenoid neck.',
  },

  /* ==========================================================================
   * 4. HIP FAI & ACETABULAR LABRUM 3D (hip-fai)
   * ========================================================================== */
  {
    id: 'hip-q1',
    studioId: 'hip-fai',
    targetTypeId: 'Cam',
    difficulty: 'Core',
    clinicalStem:
      'A 27-year-old ice hockey player presents with anterior groin pain on hip flexion and internal rotation. Radial oblique MRI around the femoral neck shows peak anterosuperior head-neck convexity at 1:30 o’clock with an alpha angle of 68 degrees, anterior offset of 4.5 mm, and focal anterosuperior acetabular cartilage shear with 3.9 mm preserved joint space.',
    question: 'Which biomechanical mechanism and surgical threshold govern this hip pathology?',
    options: [
      'Cam-type FAI causing outside-in anterosuperior acetabular chondral delamination; candidate for arthroscopic femoroplasty since joint space > 2 mm',
      'Pincer-type overcoverage driven by LCEA > 45 degrees; managed with isolated femoral head core decompression',
      'Borderline hip dysplasia (LCEA < 20 degrees); treated exclusively with arthroscopic rim recession',
      'Established end-stage osteoarthritis (JSW < 2 mm); primary candidate for arthroscopic labral repair',
    ],
    correctIndex: 0,
    consultantRationale:
      'Cam-type FAI reflects an aspherical osseous bump at the 1 to 2 o’clock anterosuperior femoral head-neck junction (peak radial alpha angle > 55 to 60 degrees, offset < 8 mm) that jams into the socket during flexion-internal rotation and shears hyaline cartilage off subchondral bone in an outside-in pattern. Preserved minimum joint space (> 2 mm) is mandatory for durable hip preservation arthroscopy.',
    boardPearl:
      'Single axial-oblique MRI cuts routinely underestimate the peak Cam alpha angle by 8 to 12 degrees; always measure across radial clock-face slices (peaking at 1:30 to 2:00 o’clock) and verify minimum joint space > 2 mm.',
  },
  {
    id: 'hip-q2',
    studioId: 'hip-fai',
    targetTypeId: 'AVN-Steinberg',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 46-year-old patient on prolonged high-dose corticosteroids develops progressive groin pain. Coronal T1 MRI reveals a crisp serpentine low-signal band outlining the superolateral femoral head, non-fat-suppressed T2 shows a double-line sign, and thin-slice CT demonstrates a subchondral lucent crescent with 2 mm cortical flattening.',
    question: 'How does the presence of the subchondral crescent and cortical flattening change surgical strategy?',
    options: [
      'Confirms pre-collapse Steinberg Stage I; ideal candidate for isolated core decompression',
      'Establishes post-collapse Steinberg Stage III to IV; joint-preserving core decompression fails reliably and favors arthroplasty counseling',
      'Indicates transient osteoporosis of the hip (BMES); resolves spontaneously with protected weight bearing',
      'Confirms benign supra-acetabular fossa pseudodefect requiring no follow-up',
    ],
    correctIndex: 1,
    consultantRationale:
      'While T1 MRI is the most sensitive modality for early marrow infarction and T2 shows the classic inner-bright/outer-dark double-line sign, thin-slice CT excels at detecting subtle subchondral fracture (crescent sign, Steinberg III) and articular collapse (Steinberg IV). Once subchondral collapse occurs, joint-preserving decompression has high failure rates.',
    boardPearl:
      'Distinguish AVN (serpentine T1 band + double-line sign in superolateral weight-bearing head) from subchondral insufficiency fracture (SIF: convex-upward dark band parallel to subchondral plate with diffuse edema) and check CT for crescent collapse before core decompression.',
  },

  /* ==========================================================================
   * 5. KNEE MENISCUS & CRUCIATE 3D (knee-meniscus)
   * ========================================================================== */
  {
    id: 'meniscus-q1',
    studioId: 'knee-meniscus',
    targetTypeId: 'Bucket-Handle',
    difficulty: 'Core',
    clinicalStem:
      'A 23-year-old basketball player presents with an acutely locked knee unable to reach full extension. Sagittal PD-FS demonstrates a thick low-signal band lying parallel and anteroinferior to the native PCL inside the intercondylar notch, alongside only one peripheral medial meniscal bowtie slice.',
    question: 'Which compartment is torn, and why does the Double PCL sign strongly favor that side?',
    options: [
      'Lateral meniscus, because the popliteus hiatus pulls the lateral body anteromedially',
      'Medial meniscus, because an intact ACL acts as a mechanical barrier preventing a lateral handle from crossing directly anterior to the PCL',
      'Lateral discoid meniscus, because it shows three or more consecutive sagittal bowties',
      'Normal ligament of Humphry, because the medial bowtie count is preserved',
    ],
    correctIndex: 1,
    consultantRationale:
      'The Double PCL sign combined with an Absent Bowtie sign (< 2 consecutive 4 to 5 mm peripheral sagittal slices) is pathognomonic for a displaced medial meniscal bucket-handle tear. Because the intact ACL occupies the lateral intercondylar corridor, a flipped medial fragment slides cleanly anteroinferior to the PCL.',
    boardPearl:
      'Always pair a suspected Double PCL sign with the peripheral sagittal bowtie count (< 2 bowties confirms missing meniscal volume and excludes prominent meniscofemoral ligaments of Humphry or Wrisberg).',
  },
  {
    id: 'meniscus-q2',
    studioId: 'knee-meniscus',
    targetTypeId: 'Ramp-Lesion',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 25-year-old alpine skier sustains a complete mid-substance ACL rupture with classic pivot-shift lateral contusions plus a focal posteromedial tibial plateau bone bruise. Sagittal PD-FS reveals a thin vertical fluid-bright linear cleft directly behind the posterior horn of the medial meniscus separating it from the posteromedial capsule.',
    question: 'Why must the radiologist explicitly alert the orthopedic surgeon to this finding before ACL reconstruction?',
    options: [
      'Standard anterior arthroscopic portals miss up to 40% of posteromedial Ramp lesions unless a trans-notch Gillquist view is performed',
      'Ramp lesions are avascular white-white tears that require total medial meniscectomy',
      'This cleft represents a normal semimembranosus bursa that contraindicates ACL surgery',
      'It indicates a complete posterior medial bony root tear requiring transtibial pullout',
    ],
    correctIndex: 0,
    consultantRationale:
      'Posteromedial Ramp lesions are peripheral red-red longitudinal separations (< 2.5 cm) of the meniscocapsular or meniscotibial junction occurring in 15% to 25% of ACL-deficient knees. A posteromedial tibial plateau contrecoup bone bruise is a high-yield secondary trigger to inspect the posteromedial margin, because untreated Ramp tears increase rotatory laxity and ACL graft failure.',
    boardPearl:
      'ACL rupture + posteromedial tibial plateau bone bruise = actively hunt for a posteromedial Ramp lesion and explicitly recommend a trans-notch Gillquist posteromedial arthroscopic inspection.',
  },
  {
    id: 'meniscus-q3',
    studioId: 'knee-meniscus',
    targetTypeId: 'Root-Tear',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 55-year-old woman feels a sudden painful pop in the back of her knee while standing from a deep squat. Sagittal PD-FS shows abrupt disappearance of dark posterior medial root fibrocartilage replaced by fluid next to the tibial spine, and coronal PD-FS shows a vertical root cleft 4 mm from bone with 5 mm radial medial extrusion.',
    question: 'What is the biomechanical consequence and urgent subchondral complication of this tear?',
    options: [
      'Minimal load change because circumferential hoop fibers remain intact',
      'Complete loss of circumferential hoop tension (equivalent to total meniscectomy) driving rapid medial subchondral insufficiency fracture (SIFK) and OA',
      'Isolated benign Grade 2 mucoid degeneration without extrusion significance',
      'Anteriorly flipped flap causing isolated patellofemoral crepitus',
    ],
    correctIndex: 1,
    consultantRationale:
      'A complete radial tear within 9 mm of the posterior medial bony root insertion (sagittal Ghost sign + coronal vertical cleft + > 3 mm radial extrusion) abolishes circumferential hoop stress. Peak medial compartment contact pressure spikes as if the entire meniscus were removed, precipitating subchondral insufficiency fracture of the knee (SIFK).',
    boardPearl:
      'Always evaluate sagittal Ghost sign, coronal root cleft (<= 9 mm from spine), medial extrusion (> 3 mm), and T1 subchondral plate integrity to identify candidates for transtibial pullout root repair before collapse occurs.',
  },

  /* ==========================================================================
   * 6. WRIST SCAPHOID, SLIL & TFCC 3D (wrist-tfcc)
   * ========================================================================== */
  {
    id: 'wrist-q1',
    studioId: 'wrist-tfcc',
    targetTypeId: 'Perilunate',
    difficulty: 'Core',
    clinicalStem:
      'A 30-year-old motorcyclist falls onto an outstretched hyperextended hand and reports acute numbness in the thumb, index, and middle fingers. PA radiograph shows broken Gilula arcs with a triangular lunate, while true lateral view shows the lunate tilted 85 degrees volarly out of the radial fossa as the capitate drops proximally.',
    question: 'Which Mayfield stage and acute neurovascular emergency are shown?',
    options: [
      'Mayfield Stage I isolated SLIL rupture with static DISI deformity',
      'Mayfield Stage III dorsal perilunate dislocation with intact radiolunate articulation',
      'Mayfield Stage IV volar lunate dislocation (Spilled Teacup sign) with acute carpal tunnel median nerve compression',
      'Isolated nondisplaced scaphoid waist fracture without carpal malalignment',
    ],
    correctIndex: 2,
    consultantRationale:
      'In Mayfield Stage IV lunate dislocation, complete lesser-arc ligamentous disruption extrudes the lunate volarly into the carpal tunnel ("Spilled Teacup sign" on lateral, triangular "Piece of Pie" on PA) while the capitate collapses proximally toward the empty lunate fossa. Direct volar extrusion compresses the median nerve inside the carpal tunnel.',
    boardPearl:
      'On every trauma lateral wrist view, trace the vertical coaxial column of Distal Radius, Lunate, and Capitate: Stage III keeps the lunate in its fossa (capitate dorsal), whereas Stage IV spills the lunate volarly into the carpal tunnel.',
  },
  {
    id: 'wrist-q2',
    studioId: 'wrist-tfcc',
    targetTypeId: 'TFCC-1B',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 34-year-old tennis player develops ulnar-sided wrist pain and palpable DRUJ clunking after a forced pronation-impact fall. Coronal PD-FS shows bright fluid cleanly detaching the deep foveal lamina off the ulnar fovea with focal foveal marrow edema and a displaced basal ulnar styloid fracture.',
    question: 'Which Palmer/Atzei classification and surgical rationale apply to this TFCC tear?',
    options: [
      'Palmer Class 1A avascular central radial slit — stable DRUJ treated with debridement only',
      'Palmer Class 1B / Atzei Class 2 to 3 peripheral ulnar foveal avulsion — unstable DRUJ in a vascularized zone ideal for arthroscopic transosseous foveal repair',
      'Palmer Class 2C degenerative central perforation from positive ulnar variance — requires ulnar shortening osteotomy',
      'Normal fluid-filled prestyloid recess — physiologic finding requiring no intervention',
    ],
    correctIndex: 1,
    consultantRationale:
      'The deep foveal lamina (proximal limb of the TFCC inserting into the ulnar fovea) is the primary stabilizer of the distal radioulnar joint. Detachment off the fovea (Palmer 1B, Atzei Class 2/3, often signaled by a basal ulnar styloid fracture) destabilizes the DRUJ yet sits in the richly vascularized periphery amenable to anatomic foveal repair.',
    boardPearl:
      'Always separate the normal prestyloid recess (fluid superficial to an intact dark foveal lamina with zero foveal marrow edema) from a true Palmer 1B deep foveal avulsion causing DRUJ instability.',
  },

  /* ==========================================================================
   * 7. LUMBAR SPINE DISC, STENOSIS & TLICS 3D (lumbar-spine)
   * ========================================================================== */
  {
    id: 'spine-q1',
    studioId: 'lumbar-spine',
    targetTypeId: 'Far-Lateral',
    difficulty: 'Core',
    clinicalStem:
      'A 52-year-old man presents with acute severe right anterior thigh pain, quadriceps weakness, and a diminished patellar reflex. Midline sagittal T2 shows a completely patent central canal, while parasagittal T1 shows complete obliteration of epidural fat inside the right L4–L5 neural foramen by focal disc tissue.',
    question: 'Which nerve root is compressed, and how does this alter the surgical corridor?',
    options: [
      'Traversing right L5 nerve root — standard midline interlaminar laminotomy',
      'Exiting right L4 nerve root and DRG — requires a Wiltse paraspinal far-lateral approach to spare the facet joint',
      'Traversing right S1 nerve root — managed as a circumferential disc bulge',
      'Exiting right L5 nerve root beneath the L5 pedicle — requires bilateral laminectomy',
    ],
    correctIndex: 1,
    consultantRationale:
      'At the L4–L5 level, a classic posterolateral (subarticular) disc herniation compresses the TRAVERSING L5 nerve root, whereas a foraminal or extraforaminal (far-lateral) disc herniation migrates beneath the L4 pedicle to compress the EXITING L4 nerve root and its dorsal root ganglion. Standard interlaminar access would require sacrificing the facet joint, so surgeons use a Wiltse paraspinal approach.',
    boardPearl:
      'Always inspect parasagittal T1 images through every neural foramen: obliteration of bright perineural fat at L4–L5 flags a far-lateral herniation compressing the exiting L4 root (easy blind spot if you only read midline sagittal T2!).',
  },
  {
    id: 'spine-q2',
    studioId: 'lumbar-spine',
    targetTypeId: 'Burst-TLICS',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 38-year-old construction worker falls 4 meters onto his feet and develops bilateral lower-extremity weakness. CT reveals a comminuted L5 axial burst fracture with widened interpedicular distance and a sharp retropulsed posterior cortical wall fragment narrowing the canal by 45%. Sagittal STIR demonstrates bright fluid disrupting the interspinous and supraspinous ligaments.',
    question: 'What is the total TLICS score and definitive management threshold?',
    options: [
      'TLICS 3 (compression + intact PLC + intact neurology) — thoracolumbar orthosis bracing',
      'TLICS 4 (indeterminate) — surgeon preference between bracing and surgery',
      'TLICS 8 (Burst +2, Disrupted PLC +3, Incomplete deficit +3; >= 5 mandates surgical decompression and stabilization)',
      'TLICS 2 (isolated transverse process fracture) — conservative analgesia',
    ],
    correctIndex: 2,
    consultantRationale:
      'The Thoracolumbar Injury Classification and Severity Score (TLICS) sums Injury Morphology (Burst = 2), Posterior Ligamentous Complex integrity (Disrupted on STIR = 3), and Neurologic Status (Incomplete cord/cauda equina = 3), yielding 8/10. Any TLICS >= 5 strongly indicates operative decompression and instrumented stabilization.',
    boardPearl:
      'On every thoracolumbar burst fracture, check CT for a vertical laminar fracture (predicts entrapped dural tear and cauda equina rootlets!) and obtain sagittal STIR to score Posterior Ligamentous Complex integrity.',
  },

  /* ==========================================================================
   * 8. THORACIC AORTA & ACUTE PE 3D (aortic-vascular)
   * ========================================================================== */
  {
    id: 'aorta-q1',
    studioId: 'aortic-vascular',
    targetTypeId: 'Stanford-A',
    difficulty: 'Core',
    clinicalStem:
      'A 61-year-old hypertensive man develops abrupt tearing substernal chest pain radiating to his back. ECG-gated CTA reveals an intimal dissection flap beginning 2 cm above the sinotubular junction and spiraling across the arch; the larger posterolateral lumen opacifies slightly later and displays acute-angle beak margins with thin linear medial strands.',
    question: 'Which lumen shows the Beak and Cobweb signs, and what is the immediate management directive?',
    options: [
      'True lumen shows Beak and Cobweb signs; Stanford Type B managed with IV beta-blockade alone',
      'False lumen shows Beak and Cobweb signs; Stanford Type A surgical emergency requiring immediate cardiothoracic call',
      'Non-gated pulsation artifact confined to the sinotubular junction; no intervention needed',
      'Benign ductus diverticulum at the aortic isthmus; routine outpatient surveillance',
    ],
    correctIndex: 1,
    consultantRationale:
      'Any intimal dissection involving the ascending aorta proximal to the left subclavian artery is Stanford Type A, carrying 1% to 2% hourly mortality from hemopericardium/tamponade, acute aortic regurgitation, or coronary ostial occlusion (most commonly RCA). The larger, slower-filling false lumen exhibits the acute-angle Beak sign and residual fibrous medial Cobweb strands.',
    boardPearl:
      'When calling a Stanford Type A dissection, explicitly tell the cardiac surgeon four items immediately: proximal entry tear level, hemopericardium presence, coronary ostial patency (especially RCA), and great-vessel arch branch malperfusion.',
  },
  {
    id: 'aorta-q2',
    studioId: 'aortic-vascular',
    targetTypeId: 'IMH',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 72-year-old hypertensive woman presents with severe acute interscapular pain. Non-contrast chest CT shows a smooth 9 mm crescentic 64 HU hyperdense wall thickening along the descending thoracic aorta displacing intimal calcifications inward; arterial CTA confirms zero floating intimal flap and no contrast-filled false lumen.',
    question: 'Which acute aortic syndrome is shown, and why is the non-contrast pass indispensable?',
    options: [
      'Penetrating atherosclerotic ulcer — requires delayed venous phase to see mushroom crater',
      'Acute Intramural Hematoma (vasa vasorum medial hemorrhage) — hyperdense 50 to 70 HU crescent is easily masked once dense arterial contrast fills the lumen',
      'Chronic eccentric laminated aneurysm thrombus — displaces intimal calcium outward toward the adventitia',
      'Superior pericardial recess fluid — measures 0 to 15 HU around the ascending aorta',
    ],
    correctIndex: 1,
    consultantRationale:
      'Intramural Hematoma (IMH) represents hemorrhage within the aortic media from vasa vasorum rupture without an overt intimal entry tear. On non-contrast CT it produces a high-attenuation (50 to 70 HU) crescent > 5 mm thick pushing intimal calcifications inward; skipping the non-contrast pass risks confusing IMH with soft atherosclerotic plaque or mural thrombus.',
    boardPearl:
      'Non-contrast chest CT FIRST on every acute aortic protocol catches three critical signs: hyperdense IMH (> 5 mm), inwardly displaced intimal calcification, and the hyperdense crescent sign of impending aneurysm rupture.',
  },
  {
    id: 'aorta-q3',
    studioId: 'aortic-vascular',
    targetTypeId: 'Saddle-PE',
    difficulty: 'Core',
    clinicalStem:
      'A 58-year-old post-arthroplasty patient develops sudden hypoxemia and tachycardia. CTPA shows a large central intraluminal thrombus straddling the main pulmonary artery bifurcation into both main pulmonary arteries, an RV/LV minor-axis ratio of 1.32, leftward interventricular septal bowing, and retrograde contrast reflux into the IVC and hepatic veins.',
    question: 'What hemodynamic complication is demonstrated, and what team escalation is triggered?',
    options: [
      'Chronic thromboembolic pulmonary hypertension (CTEPH) with eccentric calcified webs — outpatient V/Q follow-up',
      'Acute Saddle Pulmonary Embolism with Right Ventricular Strain — immediate PERT activation for risk-stratified thrombectomy or thrombolysis',
      'Pulmonary artery flow-mixing bolus artifact — repeat scan in delayed venous phase',
      'Isolated subsegmental pulmonary embolism without right heart compromise — low-risk outpatient management',
    ],
    correctIndex: 1,
    consultantRationale:
      'Saddle thrombus straddling the pulmonary bifurcation acutely elevates pulmonary vascular resistance. An RV/LV short-axis ratio > 0.9 to 1.0, D-shaped leftward septal flattening/bowing, main PA enlargement (> 29 mm), and IVC/hepatic venous reflux objectively quantify acute right ventricular strain and signal high early mortality.',
    boardPearl:
      'On every positive CTPA, report RV/LV short-axis ratio (> 0.9 to 1.0 = strain), septal bowing, and IVC/hepatic vein reflux to guide immediate Pulmonary Embolism Response Team (PERT) triage.',
  },

  /* ==========================================================================
   * 9. RENAL BOSNIAK v2019 & ONCOLOGY 3D (renal-bosniak)
   * ========================================================================== */
  {
    id: 'renal-q1',
    studioId: 'renal-bosniak',
    targetTypeId: 'Bosniak-IV',
    difficulty: 'Core',
    clinicalStem:
      'A 63-year-old man undergoes multiphasic renal mass CT for an incidental 4.4 cm cortical cystic mass. Imaging reveals a 5 mm irregular enhancing wall, two enhancing septa, and a discrete 9 mm convex solid mural nodule protruding acutely into the cyst lumen with +58 HU nephrographic enhancement.',
    question: 'Under Bosniak v2019 criteria, what is the exact class and malignancy probability?',
    options: [
      'Bosniak Class IIF (~5% to 10% malignant) — active imaging surveillance at 6 and 12 months',
      'Bosniak Class III (~50% malignant) — requires obtuse protrusions strictly <= 3 mm',
      'Bosniak Class IV (>= 90% malignant cystic RCC) — defined by >= 4 mm obtuse or any acute enhancing convex protrusion',
      'Bosniak Class I (~0% malignant) — pseudoenhancement artifact requiring no follow-up',
    ],
    correctIndex: 2,
    consultantRationale:
      'Bosniak v2019 draws a sharp millimeter boundary between Class III (thick >= 4 mm wall/septa or <= 3 mm obtuse convex protrusion) and Class IV (one or more enhancing convex soft-tissue nodules measuring >= 4 mm with obtuse margins OR any-size enhancing convex protrusion forming acute angles with the wall or septum).',
    boardPearl:
      'Bosniak v2019 numeric thresholds: <= 2 mm thin (I/II), 3 mm smooth or >= 4 smooth thin septa (IIF), >= 4 mm thick/irregular or <= 3 mm obtuse protrusion (III), and >= 4 mm obtuse or ANY acute convex enhancing nodule (IV).',
  },
  {
    id: 'renal-q2',
    studioId: 'renal-bosniak',
    targetTypeId: 'AML',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 44-year-old woman has an incidental 4.8 cm right cortical renal mass demonstrating a sharp angular parenchymal claw, macroscopic fat measuring -48 HU on non-contrast CT, India-ink boundary artifact on opposed-phase MRI, and a 7 mm enhancing saccular intralesional vascular outpouching on arterial phase.',
    question: 'What is the diagnosis and the specific intervention threshold exceeded here?',
    options: [
      'Clear-Cell RCC with microscopic intracellular lipid — radical nephrectomy with IVC thrombectomy',
      'Classic Angiomyolipoma with >= 5 mm intralesional pseudoaneurysm (and size >= 4 cm) — prophylactic selective transarterial embolization to prevent Wunderlich hemorrhage',
      'Hypertrophied Column of Bertin pseudotumor — zero intervention required',
      'Bosniak III multilocular cystic nephroma — 6-month MRI surveillance',
    ],
    correctIndex: 1,
    consultantRationale:
      'Macroscopic fat (< -10 HU on CT with dark India-ink chemical-shift boundary artifact on opposed-phase MRI) confirms a benign classic renal Angiomyolipoma (unlike microscopic intracellular lipid signal drop seen in clear-cell RCC). Dysmorphic thick-walled vessels form intralesional pseudoaneurysms prone to spontaneous retroperitoneal Wunderlich hemorrhage.',
    boardPearl:
      'Classic prophylactic embolization triggers in renal AML: tumor diameter >= 4 cm OR intralesional pseudoaneurysm >= 5 mm (or symptomatic / women planning pregnancy); check for bilateral multifocal AMLs in Tuberous Sclerosis.',
  },

  /* ==========================================================================
   * 10. LIVER COUINAUD & LI-RADS v2018 3D (liver-lirads)
   * ========================================================================== */
  {
    id: 'liver-q1',
    studioId: 'liver-lirads',
    targetTypeId: 'LR-5-HCC',
    difficulty: 'Core',
    clinicalStem:
      'A 64-year-old man with hepatitis C cirrhosis undergoes multiphasic gadoxetate (Eovist) liver MRI. Couinaud Segment VIII contains a 26 mm observation showing vivid non-rim arterial phase hyperenhancement, non-peripheral washout on the portal venous phase, and a smooth enhancing capsule, with patent portal and hepatic veins.',
    question: 'Which LI-RADS v2018 category applies, and is tissue biopsy required prior to treatment?',
    options: [
      'LI-RADS 4 (probably HCC) — core biopsy required before multidisciplinary tumor board',
      'LI-RADS 5 (definitely HCC) — achieves nearly 100% specificity without biopsy in an eligible cirrhotic patient',
      'LI-RADS M (probably malignant, not HCC-specific) — mandatory biopsy for cholangiocarcinoma',
      'LI-RADS not applicable — cirrhosis disqualifies LI-RADS categorization',
    ],
    correctIndex: 1,
    consultantRationale:
      'In an eligible high-risk patient (cirrhosis, chronic HBV, or prior HCC), an observation >= 20 mm displaying non-rim APHE plus at least one additional major feature (non-peripheral portal venous washout, enhancing capsule, or threshold growth) meets LI-RADS 5 (definitely HCC), allowing curative treatment or Milan transplant listing without biopsy.',
    boardPearl:
      'With gadoxetate (Eovist), score non-peripheral washout strictly on the PORTAL VENOUS phase only (never on the 3-minute transitional or 20-minute hepatobiliary phase, where hepatocyte uptake creates pseudo-washout!).',
  },
  {
    id: 'liver-q2',
    studioId: 'liver-lirads',
    targetTypeId: 'LR-M-Cholangio',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 67-year-old woman with chronic liver disease has a 38 mm subcapsular Segment VII mass showing irregular peripheral rim APHE, peripheral washout, progressive central delayed fibrotic enhancement, a targetoid DWI ring, overlying hepatic capsular retraction, and upstream peripheral intrahepatic biliary dilation.',
    question: 'What LI-RADS designation and clinical action are mandatory?',
    options: [
      'LR-1 cavernous hemangioma — leave alone with zero follow-up',
      'LR-5 classic HCC — proceed directly to liver transplantation without biopsy',
      'LR-M targetoid malignancy (classic intrahepatic cholangiocarcinoma) — requires image-guided core biopsy rather than empiric HCC therapy',
      'Focal nodular hyperplasia — confirm with delayed scar washout',
    ],
    correctIndex: 2,
    consultantRationale:
      'Targetoid dynamic and DWI morphology (rim APHE + peripheral washout + delayed central fibrotic enhancement) paired with overlying capsular retraction and upstream biliary dilation are hallmarks of LI-RADS M — most commonly mass-forming intrahepatic cholangiocarcinoma or combined HCC-CCA. Biopsy is required because systemic therapy, lymphadenectomy, and transplant candidacy differ radically from HCC.',
    boardPearl:
      'Never miscall rim APHE as non-rim APHE: peripheral rim arterial enhancement + central delayed enhancement + capsular retraction + upstream bile duct dilation = LR-M (biopsy!).',
  },
  {
    id: 'liver-q3',
    studioId: 'liver-lirads',
    targetTypeId: 'LR-TIV',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 59-year-old man with cirrhosis and an infiltrative right-lobe mass has expansion of the right and main portal veins to 24 mm by an intraluminal soft-tissue cast displaying linear arterial "thread-and-streaks" enhancement, portal washout, and bright DWI restriction.',
    question: 'How does this finding distinguish itself from bland portal thrombus, and what is its staging impact?',
    options: [
      'Bland portal thrombus enhances brightly on arterial phase; anticoagulation restores transplant eligibility',
      'Definite enhancing soft tissue inside an expanded vein defines LI-RADS TIV (macrovascular invasion), an absolute contraindication to liver transplantation',
      'Transient hepatic attenuation difference (THAD); benign arterioportal shunt requiring no staging change',
      'LR-3 indeterminate observation; repeat multiphasic MRI in 3 to 6 months',
    ],
    correctIndex: 1,
    consultantRationale:
      'Unequivocal intraluminal arterial enhancement ("thread-and-streaks" tumor neovascularity), washout, matched DWI restriction, and marked venous caliber expansion (> 1.5x normal) confirm LI-RADS TIV (Tumor in Vein) rather than non-enhancing bland thrombus. LR-TIV immediately upstages disease to BCLC Stage C and precludes liver transplantation.',
    boardPearl:
      'Always screen portal and hepatic veins FIRST in cirrhosis before scoring parenchymal nodules: LR-TIV overrides all parenchymal LR-1 to LR-5 categories and is an absolute transplant contraindication.',
  },

  /* ==========================================================================
   * 11. DEMENTIA LOBAR ATROPHY 3D (neuro-dementia)
   * ========================================================================== */
  {
    id: 'dementia-q1',
    studioId: 'neuro-dementia',
    targetTypeId: 'NPH',
    difficulty: 'Core',
    clinicalStem:
      'A 74-year-old man presents with progressive magnetic gait apraxia, mild cognitive slowing, and urinary urgency. Brain MRI reveals ventriculomegaly (Evans Index 0.35), dilated Sylvian fissures, tightly crowded high-convexity sulci, and a coronal callosal angle of 72 degrees measured at the posterior commissure.',
    question: 'Which imaging feature best separates this reversible shunt-responsive condition from ex-vacuo Alzheimer atrophy?',
    options: [
      'Widened high-convexity sulci with an obtuse callosal angle > 105 degrees',
      'DESH pattern (tight high-convexity sulci + enlarged Sylvian fissures) paired with an acute callosal angle < 90 degrees',
      'Asymmetric anterior temporal pole knife-edge atrophy sparing the ventricles',
      'Selective midbrain tegmental atrophy forming the sagittal Hummingbird sign',
    ],
    correctIndex: 1,
    consultantRationale:
      'Normal Pressure Hydrocephalus (NPH) is a classic reversible cause of dementia. Unlike ex-vacuo ventriculomegaly from generalized atrophy (which widens high-convexity sulci and leaves an obtuse callosal angle > 100 degrees), NPH compresses the high-convexity vertex sulci (DESH) and sharpens the coronal callosal angle to < 90 degrees.',
    boardPearl:
      'Measure the coronal callosal angle perpendicular to the AC-PC line at the posterior commissure: < 90 degrees + tight high-convexity sulci (DESH) + Evans Index > 0.30 predicts high-volume LP and VP shunt responsiveness.',
  },
  {
    id: 'dementia-q2',
    studioId: 'neuro-dementia',
    targetTypeId: 'CJD',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 66-year-old patient develops rapidly progressive dementia, ataxia, and startle myoclonus over 7 weeks. Brain MRI demonstrates striking asymmetric bright DWI cortical ribboning across the frontoparietal cortex and anterior caudate/putamen with corresponding dark ADC and minimal abnormality on conventional T2/FLAIR.',
    question: 'Which diagnosis and immediate clinical action are indicated?',
    options: [
      'Sporadic Creutzfeldt-Jakob Disease — immediate neurology notification, CSF RT-QuIC testing, and surgical prion precautions',
      'Multiple System Atrophy (MSA-C) — pontine Hot Cross Bun sign with chronic cerebellar atrophy',
      'Behavioral-variant Frontotemporal Dementia — bilateral symmetric perirolandic cortical thinning',
      'Subacute lacunar microvascular disease — routine outpatient lipid optimization',
    ],
    correctIndex: 0,
    consultantRationale:
      'Creutzfeldt-Jakob Disease (CJD) is a prion neurodegenerative emergency where DWI is far more sensitive than FLAIR, showing bright asymmetric cortical ribboning (classically sparing the perirolandic cortex) and/or striatal/thalamic pulvinar restriction with matched low ADC.',
    boardPearl:
      'When reading any rapidly progressive dementia MRI, inspect DWI/ADC FIRST: DWI > FLAIR asymmetric cortical ribboning + caudate/putamen restriction (or pulvinar hockey-stick sign in vCJD) clinches CJD.',
  },

  /* ==========================================================================
   * 12. LEUKODYSTROPHIES 3D WHITE MATTER (neuro-leukodystrophy)
   * ========================================================================== */
  {
    id: 'leuko-q1',
    studioId: 'neuro-leukodystrophy',
    targetTypeId: 'X-ALD',
    difficulty: 'Core',
    clinicalStem:
      'An 8-year-old boy develops declining school performance, behavioral changes, and visual field deficits. Brain MRI demonstrates symmetric confluent parieto-occipital and corpus callosum splenium T2 hyperintensity sparing subcortical U-fibers, bordered anteriorly by a sharp garland-like band of contrast enhancement.',
    question: 'Which leukodystrophy and urgent quantitative MRI metric guide hematopoietic stem cell transplant eligibility?',
    options: [
      'Metachromatic Leukodystrophy (MLD) — shows radial tigroid stripes with zero enhancement',
      'X-Linked Adrenoleukodystrophy (X-ALD) — calculate the Loes severity score urgently (< 9 with active leading-edge enhancement defines the HSCT/gene therapy window)',
      'Alexander Disease — frontal lobe predominance with periventricular rim and macrocephaly',
      'Autosomal Dominant Leukodystrophy (ADLD) — adult-onset MCP and corticospinal tract involvement',
    ],
    correctIndex: 1,
    consultantRationale:
      'Cerebral X-Linked Adrenoleukodystrophy (ABCD1 mutation accumulating very-long-chain fatty acids) classically displays a posterior-to-anterior gradient involving the parieto-occipital white matter and splenium of the corpus callosum with three histologic zones and a crisp leading edge of active inflammatory demyelination enhancement.',
    boardPearl:
      'Posterior parieto-occipital + splenium demyelination + garland-like leading-edge enhancement in a boy = X-ALD; immediately prompt VLCFA assay, adrenal screening, and Loes scoring for urgent HSCT.',
  },
  {
    id: 'leuko-q2',
    studioId: 'neuro-leukodystrophy',
    targetTypeId: 'Canavan',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 14-month-old infant presents with severe hypotonia, poor head control, and progressive macrocephaly. MRI shows symmetric diffuse white matter T2 hyperintensity prominently involving the subcortical U-fibers, globus pallidi, and thalami, while proton MR spectroscopy reveals a towering peak at 2.0 ppm.',
    question: 'Which enzyme deficiency and spectroscopic signature confirm this diagnosis?',
    options: [
      'Aspartoacylase (ASPA) deficiency (Canavan Disease) — pathognomonic elevated N-acetylaspartate (NAA) peak at 2.0 ppm',
      'GFAP astrocytopathy (Alexander Disease) — frontal predominance with basal ganglia enhancement',
      'Arylsulfatase A deficiency (MLD) — spares subcortical U-fibers with elevated choline and reduced NAA',
      'LMNB1 duplication (ADLD) — spares U-fibers and involves middle cerebellar peduncles',
    ],
    correctIndex: 0,
    consultantRationale:
      'Canavan Disease is a spongy white matter leukodystrophy caused by aspartoacylase deficiency, leading to toxic accumulation of N-acetylaspartate. In the Van der Knaap algorithm, macrocephaly plus early diffuse subcortical U-fiber, globus pallidus, and thalamic involvement paired with a towering 2.0 ppm NAA peak on MRS is pathognomonic.',
    boardPearl:
      'Two classic macrocephalic leukodystrophies: Canavan involves diffuse U-fibers + globus pallidus + elevated 2.0 ppm NAA peak on MRS, whereas Alexander is frontal-predominant with a T1-bright/T2-dark periventricular rim.',
  },

  /* ==========================================================================
   * 13. HIV CNS INFECTIONS 3D (neuro-hiv-cns)
   * ========================================================================== */
  {
    id: 'hiv-q1',
    studioId: 'neuro-hiv-cns',
    targetTypeId: 'PCNSL',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 41-year-old man with advanced HIV (CD4 count 28) presents with subacute confusion. MRI reveals a solitary hypercellular periventricular mass crossing the corpus callosum splenium with homogeneous contrast enhancement, dark ADC restriction, elevated perfusion rCBV, and intense FDG-PET avidity.',
    question: 'What is the leading diagnosis, and which medication must be held before biopsy whenever clinically safe?',
    options: [
      'Cerebral Toxoplasmosis — start empiric dexamethasone immediately before 2-week antibiotic trial',
      'EBV-driven Primary CNS Lymphoma (PCNSL) — hold corticosteroids prior to stereotactic biopsy because steroids rapidly lyse lymphoma cells and yield non-diagnostic pathology',
      'Cryptococcal gelatinous pseudocysts — treat immediately with IV amphotericin B without biopsy',
      'HIV Encephalopathy — symmetric white matter change sparing U-fibers',
    ],
    correctIndex: 1,
    consultantRationale:
      'Separating PCNSL from Toxoplasmosis is a cornerstone of immunocompromised neuroimaging. PCNSL favors a solitary periventricular or corpus callosum butterfly distribution, hyperdense CT, hypercellular dark ADC, elevated perfusion rCBV, and FDG-PET/Thallium avidity — whereas Toxoplasmosis presents as multiple basal ganglia/grey-white rings with eccentric target sign and LOW rCBV.',
    boardPearl:
      'PCNSL vs Toxoplasmosis rapid split: Solitary periventricular/callosal + dark ADC + high rCBV + FDG-hot = PCNSL (hold steroids before biopsy!); multiple basal ganglia rings + eccentric target + low rCBV = Toxo (2-week empiric trial).',
  },
  {
    id: 'hiv-q2',
    studioId: 'neuro-hiv-cns',
    targetTypeId: 'PML',
    difficulty: 'Core',
    clinicalStem:
      'A 38-year-old patient with AIDS develops progressive right homonymous hemianopia and hemiparesis over 4 weeks. Brain MRI demonstrates an asymmetric left parieto-occipital T2-bright, T1-dark white matter plaque scalloping right up against the cortical ribbon (subcortical U-fibers) with zero mass effect and zero contrast enhancement.',
    question: 'Which pathogen causes this lesion, and what single spatial rule separates it from HIV Encephalopathy?',
    options: [
      'JC virus (Progressive Multifocal Leukoencephalopathy) — asymmetric involvement explicitly affecting subcortical U-fibers without mass effect, whereas HIV Encephalopathy is symmetric and spares U-fibers',
      'Mycobacterium tuberculosis — thick basal cistern leptomeningeal enhancement with hydrocephalus',
      'Toxoplasma gondii — multifocal basal ganglia ring enhancement with severe vasogenic edema',
      'Cryptococcus neoformans — clustered basal ganglia Virchow-Robin soap-bubble cysts',
    ],
    correctIndex: 0,
    consultantRationale:
      'JC virus reactivation destroys oligodendrocytes in PML, producing asymmetric confluent white matter demyelination that hugs the scalloped subcortical U-fibers without mass effect or enhancement (unless PML-IRIS develops after starting ART). In contrast, HIV Encephalopathy is symmetric, periventricular, spares U-fibers, and shows global atrophy.',
    boardPearl:
      'Asymmetric U-fiber scalloping + T1-dark + zero mass effect + zero enhancement = PML (confirm with CSF JC virus PCR); sudden patchy enhancement after ART initiation signals PML-IRIS.',
  },

  /* ==========================================================================
   * 14. PELVIC RING & ACETABULUM 3D (pelvis-acetabulum)
   * ========================================================================== */
  {
    id: 'pelvis-q1',
    studioId: 'pelvis-acetabulum',
    targetTypeId: 'APC-II',
    difficulty: 'Core',
    clinicalStem:
      'A 45-year-old motorcyclist suffers a direct frontal pelvic impact. AP trauma radiograph and CT show 3.4 cm pubic symphysis diastasis and anterior right sacroiliac joint gaping with torn anterior SI, sacrospinous, and sacrotuberous ligaments, while the posterior interosseous sacroiliac ligaments remain completely intact.',
    question: 'Which Young-Burgess classification and biomechanical stability profile describe this pelvic ring injury?',
    options: [
      'APC-I — symphysis < 2.5 cm, both rotationally and vertically stable',
      'APC-II (Open-Book Pelvis) — symphysis > 2.5 cm with intact posterior SI hinge: rotationally unstable, vertically stable',
      'APC-III — complete anterior and posterior SI disruption: both rotationally and vertically unstable',
      'LC-I — lateral compression sacral crush with horizontal pubic rami fractures',
    ],
    correctIndex: 1,
    consultantRationale:
      'Young-Burgess Anteroposterior Compression Type II (classic open-book pelvis) occurs when external rotation force widens the pubic symphysis > 2.5 cm and ruptures the pelvic floor (sacrospinous and sacrotuberous) plus anterior SI ligaments while the strong posterior SI ligaments stay intact as a hinge — creating rotational instability but preserving vertical stability.',
    boardPearl:
      'Young-Burgess APC ladder: < 2.5 cm intact ligaments = APC-I (stable); > 2.5 cm torn anterior SI + intact posterior SI hinge = APC-II (rotationally unstable); torn anterior AND posterior SI = APC-III (globally unstable, highest hemorrhage risk).',
  },
  {
    id: 'pelvis-q2',
    studioId: 'pelvis-acetabulum',
    targetTypeId: 'APC-III',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 37-year-old pedestrian struck by an SUV arrives hypotensive despite resuscitation. Trauma CT demonstrates 4.6 cm pubic symphysis separation paired with complete rupture of BOTH anterior and posterior sacroiliac ligaments and frank posterolateral dissociation of the right hemipelvis.',
    question: 'Why does this Young-Burgess subtype carry the highest mortality risk in pelvic trauma?',
    options: [
      'It is mechanically stable and only risks late hip osteoarthritis',
      'Complete hemipelvic disruption (APC-III) is both rotationally and vertically unstable and carries the highest incidence of massive presacral venous plexus and internal iliac arterial hemorrhage',
      'It is an isolated acetabular anterior column fracture sparing the pelvic ring',
      'It represents a lateral compression LC-II iliac wing crescent fracture tethered posteriorly to the sacrum',
    ],
    correctIndex: 1,
    consultantRationale:
      'APC-III represents complete ligamentous disruption of the entire hemipelvis (symphysis + pelvic floor + both anterior and posterior sacroiliac complexes), causing both rotational and vertical instability. Massive expansion of true pelvic volume tears the presacral venous plexus and internal iliac branches (superior gluteal/internal pudendal), demanding urgent binder, resuscitation, and interventional angiography.',
    boardPearl:
      'On every APC-III or Vertical Shear trauma CT, actively search arterial and portal-venous phases for active contrast extravasation (arterial blush) and immediately alert interventional radiology for angioembolization.',
  },
  {
    id: 'pelvis-q3',
    studioId: 'pelvis-acetabulum',
    targetTypeId: 'Acetabular-Post-Wall',
    difficulty: 'Core',
    clinicalStem:
      'A 32-year-old unbelted driver sustains a dashboard knee impact with the hip flexed. Trauma CT and obturator oblique Judet views demonstrate a large displaced crescentic fracture fragment detached from the posterior acetabular rim with posterosuperior subluxation of the femoral head.',
    question: 'Which Letournel acetabular fracture is shown, and what two critical associated injuries must be reported immediately?',
    options: [
      'Letournel Posterior Wall fracture — report intra-articular bone fragments/marginal impaction and flag acute sciatic nerve traction plus femoral head AVN risk',
      'Isolated pubic symphysis diastasis — evaluate urethra only without inspecting the hip joint',
      'LC-II crescent fracture — anterior hemipelvis rotates internally while posterior iliac fragment stays on sacrum',
      'Isolated transverse acetabular fracture — spares the posterior rim completely',
    ],
    correctIndex: 0,
    consultantRationale:
      'Letournel Posterior Wall fracture is the single most common acetabular fracture, classically driven by posterior femoral head impaction during a dashboard collision. Emergent closed reduction minimizes femoral head AVN risk, while post-reduction thin-slice CT checks for incarcerated intra-articular fragments, marginal impaction ("gull sign"), and sciatic nerve proximity.',
    boardPearl:
      'Judet oblique rule: the Obturator Oblique view profiles the Anterior Column and Posterior Wall (and shows the obturator ring en-face), while the Iliac Oblique view profiles the Posterior Column and Anterior Wall.',
  },

  /* ==========================================================================
   * 15. SUPRAHYOID DEEP NECK SPACES 3D (headneck-spaces)
   * ========================================================================== */
  {
    id: 'neck-q1',
    studioId: 'headneck-spaces',
    targetTypeId: 'Carotid-Body-Tumor',
    difficulty: 'Core',
    clinicalStem:
      'A 48-year-old woman presents with a painless, slowly enlarging pulsatile lateral neck mass mobile horizontally but not vertically. CECT and MRI demonstrate an avidly enhancing hypervascular mass containing curvilinear flow voids seated directly at the right carotid bifurcation, splaying the ICA posteriorly and ECA anteriorly while pushing the parapharyngeal fat anteriorly.',
    question: 'What classic vascular displacement sign and surgical grading system apply to this lesion?',
    options: [
      'Lyre Sign of a Carotid Body Tumor (glomus caroticum) — graded by Shamblin I to III ICA encasement',
      'Posterior PPS fat displacement of a Masticator Space sarcoma — graded by Enneking stage',
      'Anterior displacement of ICA and ECA together — pathognomonic for Vagal Schwannoma',
      'Anteromedial PPS fat displacement with widened stylomandibular tunnel — deep-lobe Parotid Pleomorphic Adenoma',
    ],
    correctIndex: 0,
    consultantRationale:
      'Carotid Body Tumors (paragangliomas arising from chemoreceptor cells at the carotid bifurcation) produce the signature Lyre Sign by splaying the ICA posteriorly and ECA anteriorly, paired with avid early arterial enhancement and MRI "salt-and-pepper" flow voids. Because it arises in the poststyloid carotid space, it displaces the prestyloid parapharyngeal fat triangle anteriorly.',
    boardPearl:
      'Always report the Shamblin classification (I localized, II partially surrounding vessels, III completely encasing ICA/ECA) and screen the contralateral carotid bifurcation and skull base (SDHx familial multicentric paragangliomas!).',
  },
  {
    id: 'neck-q2',
    studioId: 'headneck-spaces',
    targetTypeId: 'Vagal-Schwannoma',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 53-year-old man presents with progressive hoarseness and a smooth right poststyloid carotid space mass. Contrast-enhanced neck MRI shows a fusiform enhancing lesion without prominent arterial flow voids that pushes BOTH the ICA and ECA together anteriorly, separates the ICA from the IJV, and displaces the golden parapharyngeal fat triangle anteriorly.',
    question: 'How does the vessel displacement vector decisively separate this lesion from a Carotid Body Tumor?',
    options: [
      'It widens the stylomandibular tunnel and pushes the parapharyngeal fat anteromedially',
      'Vagal Schwannoma displaces BOTH the ICA and ECA anteriorly together (separating ICA from IJV) WITHOUT splaying the carotid bifurcation',
      'It splays the ICA posteriorly and ECA anteriorly in a wide Lyre Sign',
      'It displaces the parapharyngeal fat posterolaterally from the palatine tonsil',
    ],
    correctIndex: 1,
    consultantRationale:
      'Both Carotid Body Tumor and Vagal Schwannoma occupy the poststyloid carotid space and push the prestyloid parapharyngeal fat anteriorly. The decisive angiographic/MRI discriminator is vessel relationship: Carotid Body Tumor splays ICA and ECA apart (Lyre Sign), whereas Vagal Schwannoma sits behind both arteries and pushes ICA + ECA anteriorly together while separating ICA from the IJV.',
    boardPearl:
      'Suprahyoid Carotid Space vessel split: Splays ICA/ECA = Carotid Body Tumor; pushes ICA + ECA anteriorly together and separates ICA from IJV = Vagal Schwannoma; pushes ICA + IJV together anteriorly = Sympathetic Chain Schwannoma.',
  },
  {
    id: 'neck-q3',
    studioId: 'headneck-spaces',
    targetTypeId: 'Parotid-Pleomorphic',
    difficulty: 'Core',
    clinicalStem:
      'A 44-year-old patient presents with a painless, slow-growing deep cheek and lateral pharyngeal fullness. Axial T2 MRI demonstrates a sharply lobulated, markedly T2-hyperintense mass contiguous with the deep parotid lobe, widening the stylomandibular tunnel and displacing the prestyloid parapharyngeal fat triangle anteromedially.',
    question: 'Which parapharyngeal fat displacement vector localizes this lesion to the Parotid Space?',
    options: [
      'Posterolateral displacement of the parapharyngeal fat (Pharyngeal Mucosal Space origin)',
      'Posteromedial displacement of the parapharyngeal fat (Masticator Space origin)',
      'Anteromedial displacement of the parapharyngeal fat paired with widening of the stylomandibular tunnel (Deep-Lobe Parotid Space origin)',
      'Pure anterior displacement of the parapharyngeal fat with ICA/ECA splaying (Carotid Space origin)',
    ],
    correctIndex: 2,
    consultantRationale:
      'The golden prestyloid parapharyngeal space (PPS) fat triangle is the universal directional compass of suprahyoid neck radiology: Parotid Space masses push PPS fat anteromedially (and widen the stylomandibular tunnel), Masticator Space masses push it posteromedially, Pharyngeal Mucosal Space masses push it posterolaterally, and Carotid Space masses push it anteriorly.',
    boardPearl:
      'Trace the fat plane between a deep-lobe parotid mass and the parotid gland: an absent fat plane + widened stylomandibular tunnel + anteromedial PPS fat displacement confirms a deep-lobe parotid pleomorphic adenoma (most common benign salivary tumor, bright T2).',
  },

  /* ==========================================================================
   * 16. CIRCLE OF WILLIS, STROKE & HEMORRHAGE 3D (neuro-vascular)
   * ========================================================================== */
  {
    id: 'stroke-q1',
    studioId: 'neuro-vascular',
    targetTypeId: 'Epidural-Hematoma',
    difficulty: 'Core',
    clinicalStem:
      'A 26-year-old unhelmeted cyclist sustains a direct temporal bone impact, experiences a brief lucid interval, and rapidly deteriorates with a blown ipsilateral pupil. Non-contrast head CT reveals a hyperdense biconvex (lentiform) extra-axial collection beneath a temporal fracture that stops abruptly at the coronal and lambdoid sutures.',
    question: 'Which vessel is classically torn, and what anatomic boundary rule defines this hematoma?',
    options: [
      'Cortical bridging veins — crescentic collection crossing cranial sutures while respecting the falx',
      'Middle meningeal artery — biconvex arterial hematoma bounded strictly by cranial sutures (periosteal dura tethered tightly at sutures) yet capable of crossing dural venous sinuses/falx',
      'Anterior communicating artery berry aneurysm — star-shaped blood filling the basal cisterns',
      'Lenticulostriate perforating arteries — ovoid putaminal hemorrhage rupturing into the lateral ventricle',
    ],
    correctIndex: 1,
    consultantRationale:
      'Acute arterial Epidural Hematoma (EDH) typically follows temporal bone fracture lacerating the middle meningeal artery. Because the outer periosteal layer of dura attaches firmly along cranial sutures, the pressurized hematoma peels dura inward into a crisp biconvex (lentiform) lens that stops strictly at sutures — unlike an SDH, which sweeps across sutures.',
    boardPearl:
      'Look for the "Swirl Sign" (hypodense foci inside a hyperdense EDH representing unclotted active arterial bleeding) — a critical warning of rapid hematoma expansion requiring emergent neurosurgical evacuation.',
  },
  {
    id: 'stroke-q2',
    studioId: 'neuro-vascular',
    targetTypeId: 'Subdural-Hematoma',
    difficulty: 'Core',
    clinicalStem:
      'A 76-year-old man on anticoagulation develops progressive drowsiness and left hemiparesis 12 hours after a minor fall. Head CT shows a sweeping crescentic extra-axial hematoma draped over the entire right cerebral convexity, unmistakably crossing the coronal and lambdoid sutures while stopping cleanly at the midline falx cerebri with 9 mm leftward midline shift.',
    question: 'Which anatomic space and bleeding source produce this classic crescentic geometry?',
    options: [
      'Subdural space from torn cortical bridging veins — sweeps freely across cranial sutures but stops at dural reflections (falx and tentorium)',
      'Epidural space from torn middle meningeal artery — respects cranial sutures and crosses the falx',
      'Subarachnoid space from ruptured PComm aneurysm — tracks directly into cerebral sulci and basal cisterns',
      'Deep putaminal parenchyma from chronic hypertensive lipohyalinosis',
    ],
    correctIndex: 0,
    consultantRationale:
      'Subdural Hematoma (SDH) arises from stretching and tearing of cortical bridging veins crossing the subdural space into dural venous sinuses (especially vulnerable in elderly patients with cerebral atrophy). Because the subdural space is unimpeded by bony cranial sutures, blood spreads freely into a concavo-convex crescent from frontal to occipital pole, halting strictly at dural reflections (falx cerebri and tentorium).',
    boardPearl:
      'Always compare EDH vs SDH directly against the 3D cranial sutures and midline falx: EDH = biconvex, stops at sutures, can cross falx/tentorium; SDH = crescentic, crosses sutures, stops at falx/tentorium.',
  },
  {
    id: 'stroke-q3',
    studioId: 'neuro-vascular',
    targetTypeId: 'Venous-Sinus-CVST',
    difficulty: 'Fellowship',
    clinicalStem:
      'A 31-year-old postpartum woman presents with severe thunderclap headache and a focal motor seizure. Non-contrast CT shows a hyperdense cord along the vertex and a right parasagittal hemorrhagic infarct that does NOT conform to an arterial MCA or ACA territory; CT venography shows a triangular intraluminal filling defect surrounded by enhancing dural walls.',
    question: 'What is the diagnostic CTV sign and the critical, counterintuitive first-line therapy?',
    options: [
      'Hyperdense MCA sign — immediate IV thrombolysis and mechanical arterial thrombectomy',
      'Empty Delta Sign of Superior Sagittal Sinus Thrombosis (CVST) — systemic therapeutic anticoagulation is indicated EVEN in the presence of venous parenchymal hemorrhage',
      'String of Pearls sign — hemodynamic watershed ischemia managed with permissive hypertension',
      'Spot Sign of hypertensive ICH — strict avoidance of all anticoagulants and immediate blood pressure lowering',
    ],
    correctIndex: 1,
    consultantRationale:
      'Cerebral Venous Sinus Thrombosis (CVST) causes venous outflow congestion and non-arterial parasagittal (or bilateral thalamic in deep venous thrombosis) hemorrhagic venous infarction. On CTV/contrast MRI, thrombus inside the triangular superior sagittal sinus surrounded by enhancing collateral dural leaflets forms the classic Empty Delta Sign.',
    boardPearl:
      'A lobar or parasagittal hemorrhagic infarct crossing normal arterial territory boundaries in a young/postpartum patient screams CVST — therapeutic anticoagulation remains first-line treatment even when venous hemorrhage is already present!',
  },
];

export function getQuizQuestionsForStudio(studioId: string): Studio3DQuizQuestion[] {
  return STUDIO3D_QUIZ_BANK.filter((q) => q.studioId === studioId);
}
