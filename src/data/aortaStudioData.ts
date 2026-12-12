import type { Studio3DDefinition } from './studio3dCatalog';
import type { StudioRadiologistDepth } from './studio3dClinicalDepth';

export const AORTA_STUDIO_DEF: Studio3DDefinition = {
  id: 'aortic-vascular',
  organSystem: 'cardiac',
  modalities: ['CTA', 'CT', 'MRI'],
  regionBadge: '3D VASCULAR EMERGENCY STUDIO · THORACIC AORTA & PA',
  titlePrefix: 'Thoracic Aorta & ',
  titleItalic: 'Acute PE 3D',
  tagline:
    'Open-Window Cutaway Thoracic Aorta, 3 Great Vessels & Pulmonary Bifurcation animating Stanford A & B Dissections, IMH, PAU, Saddle PE with RV Strain & Impending Aneurysm Rupture',
  displacedLabel: 'Cut-Out / Inspect',
  reducedLabel: 'Anatomic',
  xrayLabel: 'Computed Angiogram',
  realCaseImage: '/cases/cardiac/aortic-arch-cta-vr.jpg',
  realCaseTitle: 'Clinical CTA Correlation · 3D Volume-Rendered Thoracic Aortic Arch & Great Vessels',
  audioUrl: '/audio/curriculum/cardiac-aorta-cad/slide-01.mp3',
  cameras: [
    { id: 'laO', label: 'LAO Candy-Cane Arch', pos: [3.65, 0.55, 3.85], target: [0.05, 0.08, -0.02] },
    { id: 'ap', label: 'Anterior Window', pos: [0.15, 0.25, 5.35], target: [0.05, 0.06, -0.02] },
    { id: 'axial', label: 'Axial Lumen', pos: [0.15, 5.25, 1.35], target: [0.05, 0.15, -0.05] },
    { id: 'pa', label: 'Pulmonary Bifurcation', pos: [-1.85, 0.18, 4.95], target: [0.04, -0.14, 0.12] },
  ],
  classification: {
    whyUsed:
      'Rapidly triages life-threatening Acute Aortic Syndromes (Stanford Type A surgical emergency vs Type B medical/TEVAR management, Intramural Hematoma, Penetrating Atherosclerotic Ulcer, and impending Thoracic Aneurysm rupture) alongside Massive Saddle Pulmonary Embolism with acute right ventricular strain.',
    gradedOn:
      'Involvement of the Ascending Aorta proximal to the Left Subclavian Artery (Stanford A vs B; DeBakey I–III), True vs False lumen 5-sign identification, branch-vessel malperfusion, non-contrast crescentic wall hyperdensity (IMH > 5 mm), ulcer crater depth (PAU), RV/LV diameter ratio (> 0.9–1.0) in PE, and double-oblique maximal aortic diameter.',
    readingIt:
      'ALWAYS inspect a non-contrast chest CT FIRST before contrast (mandatory to spot hyperdense Intramural Hematoma, displaced intimal calcifications, and the hyperdense crescent sign of impending rupture!), then scroll ECG-gated arterial CTA on axial + LAO candy-cane MPRs from aortic annulus through iliac bifurcations.',
    pitfalls:
      'Never mistake non-gated aortic root pulsation motion artifact for a Stanford Type A flap, never confuse the fluid-attenuation superior pericardial recess for an ascending IMH, never overcall a smooth anteromedial ductus diverticulum at the isthmus as a traumatic pseudoaneurysm or PAU, and always check bolus timing against PA flow-mixing artifact.',
  },
  dictationTemplate:
    'CTA CHEST (ECG-GATED ACUTE AORTIC & PE PROTOCOL)\nNON-CONTRAST CT: No hyperdense intramural hematoma, inwardly displaced intimal calcification, or hemopericardium.\nAORTIC ROOT & ASCENDING: Normal sinuses of Valsalva (34 mm) and ascending thoracic aorta (31 mm); sharp intimal dissection flap begins 2.5 cm above the sinotubular junction (Stanford Type A / DeBakey Type I) and extends across the arch into the proximal brachiocephalic artery.\nTRUE VS FALSE LUMEN: Smaller brightly opacified true lumen continuous with the aortic root; larger posterolateral false lumen demonstrating acute beak sign and medial cobweb strands.\nARCH & BRANCHES: Dynamic flap encroachment at brachiocephalic origin; left common carotid and left subclavian arise from the true lumen. Coronary origins patent.\nPULMONARY ARTERIES & HEART: Main pulmonary artery (25 mm) and central pulmonary arteries patent without filling defect; normal RV/LV ratio (0.78) without septal bowing or pericardial effusion.\nIMPRESSION: Acute Stanford Type A (DeBakey Type I) thoracic aortic dissection originating in the proximal ascending aorta with brachiocephalic extension. Emergent cardiothoracic surgery notified directly at time of review.',
  types: [
    {
      id: 'Normal',
      pillLabel: 'Normal',
      kicker: 'BASELINE · PATENT LUMENS',
      title: 'Normal Thoracic Aorta & Pulmonary Bifurcation',
      shortSubtitle:
        'Single smooth aortic lumen from trileaflet Sinuses of Valsalva through arch branches, paired with patent PA bifurcation & normal RV/LV.',
      definition:
        'Normal trileaflet aortic root (sinuses < 4.0 cm), tubular ascending aorta (< 3.8 cm), three standard superior arch branches (brachiocephalic, left common carotid, left subclavian), smooth descending thoracic aorta (< 3.0 cm), and patent main/right/left pulmonary arteries (MPA < 29 mm, PA/Ao < 1.0) with normal RV/LV ratio (< 0.9).',
      onImaging: [
        'Double-oblique true cross-sectional diameters: Root < 40 mm, Ascending < 38 mm, Arch < 32 mm, Descending < 30 mm.',
        'ECG-gated arterial CTA shows razor-sharp aortic root margins and three symmetric Sinuses of Valsalva without motion ghosting.',
        'Homogeneous opacification of MPA, RPA, and LPA (> 250 HU) with normal RV/LV ratio < 0.9 and convex septum bowing toward RV.',
      ],
      whatItMeans:
        'Baseline open-window anatomical reference — toggle Isolate Aorta / Pulmonary or switch to LAO Candy-Cane Arch and Axial Lumen views to verify normal caliber and aortopulmonary window clearance.',
      fragments: [
        'Thoracic Aorta & 3 Great Vessels',
        'Aortic Valve Cusps (Sinuses of Valsalva)',
        'Main, Right & Left Pulmonary Arteries',
        'RV & LV Ventricular Base',
      ],
    },
    {
      id: 'Stanford-A',
      pillLabel: 'Type A',
      kicker: 'SURGICAL EMERGENCY · ASCENDING + ARCH',
      title: 'Stanford Type A Aortic Dissection',
      shortSubtitle:
        'Intimal dissection flap starting in the Ascending Aorta, splitting smaller bright True Lumen from larger False Lumen with arch branch extension.',
      definition:
        'Tear in the aortic intima involving the Ascending Aorta (proximal to the Left Subclavian Artery — DeBakey Type I if extending into descending aorta, Type II if confined to ascending), carrying ~1–2% hourly mortality without emergent open surgical repair due to hemopericardium/tamponade, coronary ostial occlusion, or acute aortic regurgitation.',
      onImaging: [
        'Undulating linear low-attenuation intimal flap starting directly above the Sinotubular Junction and spiraling across the arch into the brachiocephalic/carotid arteries.',
        'True vs False Lumen 5-sign differentiation: True lumen is smaller, continuous with the root, and carries outer-wall calcification; False lumen is larger, slower-filling, and shows acute-angle Beak Sign + fibrous Cobweb Sign strands.',
        'STAT complication hunt: hemopericardium (> 30–40 HU blood), right coronary artery (RCA) ostial compromise, cerebral arch branch malperfusion, and visceral/renal dynamic vs static obstruction.',
      ],
      whatItMeans:
        'Immediate life-threatening cardiothoracic surgical emergency — phone the cardiac surgeon directly from the workstation and report entry tear level, coronary/arch branch involvement, and pericardial blood.',
      fragments: [
        'Ascending-to-Arch Intimal Flap',
        'Ascending Intimal Entry Tear',
        'True Lumen vs False Lumen (Beak Sign)',
        'Cobweb Sign Medial Strands',
      ],
    },
    {
      id: 'Stanford-B',
      pillLabel: 'Type B',
      kicker: 'DISTAL TO LSCA · MEDICAL OR TEVAR',
      title: 'Stanford Type B Aortic Dissection',
      shortSubtitle:
        'Intact ascending aorta and arch with helical intimal dissection flap beginning strictly DISTAL to the Left Subclavian Artery.',
      definition:
        'Aortic dissection confined entirely distal to the Left Subclavian Artery ostium (DeBakey Type IIIa above diaphragm, IIIb extending into abdominal aorta/iliacs), sparing the ascending aorta and aortic root.',
      onImaging: [
        'Pristine single-lumen Ascending Aorta and Aortic Arch with normal root and unobstructed great vessels.',
        'Intimal entry tear begins cleanly at the aortic isthmus just distal to the Left Subclavian Artery, spiraling down the descending thoracic aorta.',
        'Map True vs False lumen supply to celiac, SMA, bilateral renal, and iliac arteries to detect visceral or lower-extremity malperfusion syndrome.',
      ],
      whatItMeans:
        'Uncomplicated Type B is managed medically with strict anti-impulse heart-rate/blood-pressure control; complicated Type B (rupture, visceral/limb malperfusion, refractory pain, rapid expansion > 55 mm) requires urgent Thoracic Endovascular Aortic Repair (TEVAR).',
      fragments: [
        'Intact Ascending Aorta & Arch',
        'Isthmic Entry Tear (Distal to LSCA)',
        'Descending Helical Dissection Flap',
        'False Lumen Beak & Cobweb Strands',
      ],
    },
    {
      id: 'IMH',
      pillLabel: 'IMH',
      kicker: 'ACUTE AORTIC SYNDROME · NON-CONTRAST FIRST',
      title: 'Intramural Hematoma (Vasa Vasorum Bleed)',
      shortSubtitle:
        'Thick crescentic hyperdense blood collection inside the aortic media (> 5 mm) displacing intimal calcium inward with ZERO dissection flap.',
      definition:
        'Spontaneous rupture of vasa vasorum within the aortic media (or thrombosed micro-tear) creating a crescentic or circumferential intramural wall hemorrhage without an overt intimal entry tear or contrast-filled false lumen.',
      onImaging: [
        'Non-contrast CT (MANDATORY FIRST!): crisp crescentic high-attenuation (50–70 HU) aortic wall thickening > 5 mm maintaining a smooth outer aortic contour.',
        'Inwardly displaced intimal calcifications pushed away from the outer wall toward the lumen — classic hallmark distinguishing IMH from soft mural thrombus.',
        'Arterial CTA: non-enhancing smooth crescentic wall thickening with ZERO floating intimal flap; scrutinize for focal ulcer-like projections (ULP) predicting progression.',
      ],
      whatItMeans:
        'Triaged strictly by Stanford location: Ascending IMH (Type A) carries rupture/dissection risk and warrants urgent surgical consultation; uncomplicated Descending IMH (Type B) receives anti-impulse therapy and close serial CTA surveillance.',
      fragments: [
        'Crescentic Intramural Hematoma (> 5 mm)',
        'Inwardly Displaced Intimal Calcifications',
        'Smooth Outer Contour (No Intimal Flap)',
      ],
    },
    {
      id: 'PAU',
      pillLabel: 'PAU',
      dividerAfter: true,
      kicker: 'ATHEROSCLEROTIC ULCER · COLLAR-BUTTON CRATER',
      title: 'Penetrating Atherosclerotic Ulcer',
      shortSubtitle:
        'Focal mushroom-shaped contrast outpouching ulcerating through calcified descending aortic atheroma into the media with focal IMH.',
      definition:
        'Deep atherosclerotic plaque ulceration eroding through the internal elastic lamina directly into the aortic media — classically in the mid-to-distal descending thoracic aorta of older hypertensive patients — carrying high risk of saccular pseudoaneurysm or rupture.',
      onImaging: [
        'Focal contrast-filled mushroom or collar-button outpouching extending beyond the expected intimal contour through a disrupted gap in heavily calcified atheroma.',
        'Thickened enhancing outer aortic wall with localized perilesional crescentic intramural hematoma tracking short-segment above and below the ulcer neck.',
        'High-risk CT predictors: ulcer depth > 10 mm, ulcer neck width > 20 mm, rapid growth, or associated pleural effusion / periaortic stranding.',
      ],
      whatItMeans:
        'Symptomatic PAU, deep ulcer > 10 mm, widening > 20 mm, or progressive saccular pseudoaneurysm requires urgent TEVAR stent-graft exclusion; small asymptomatic incidental PAUs undergo serial CTA follow-up.',
      fragments: [
        'Penetrating Ulcer Mushroom Crater',
        'Disrupted Calcified Atheroma',
        'Focal Perilesional IMH',
      ],
    },
    {
      id: 'Saddle-PE',
      pillLabel: 'Saddle PE',
      kicker: 'PULMONARY EMERGENCY · RIGHT HEART STRAIN',
      title: 'Acute Saddle Pulmonary Embolism & RV Strain',
      shortSubtitle:
        'Massive crimson thrombus straddling the Main PA bifurcation into Right & Left PAs, paired with RV/LV > 1.0 and D-shaped septal bowing.',
      definition:
        'Large acute thromboembolus lodged directly across the main pulmonary artery carina extending bilaterally into the right and left main pulmonary arteries, acutely elevating pulmonary vascular resistance and precipitating right ventricular dilation and failure.',
      onImaging: [
        'CTPA: large central intraluminal filling defect straddling the main PA bifurcation and branching continuously into both right and left main pulmonary arteries (often with Polo-mint / railway-track lobar extension).',
        'Right Ventricular Strain triad: dilated RV with RV/LV short-axis ratio > 0.9–1.0 on axial or 4-chamber MPR, flattening or leftward bowing of the interventricular septum ("D-shaped LV"), and main PA enlargement (> 29 mm or PA:Ao > 1.0).',
        'Check inferior vena cava (IVC) and hepatic veins for retrograde contrast reflux — a robust hemodynamic marker of severe tricuspid regurgitation and right heart failure.',
      ],
      whatItMeans:
        'Immediate PERT (Pulmonary Embolism Response Team) alert: anticoagulation immediately plus rapid risk stratification for catheter-directed thrombectomy/thrombolysis or systemic thrombolysis when RV strain or hypotension is present.',
      fragments: [
        'Dilated Pulmonary Bifurcation (Cutaway)',
        'Saddle Pulmonary Embolus (MPA → RPA & LPA)',
        'Dilated Right Ventricle (RV/LV > 1.2)',
        'Leftward Bowed Interventricular Septum',
      ],
    },
    {
      id: 'Aneurysm-Rupture',
      pillLabel: 'Aneurysm',
      kicker: 'TAA > 5.5–6.0 CM · IMPENDING RUPTURE',
      title: 'Descending Thoracic Aneurysm & Impending Rupture',
      shortSubtitle:
        'Fusiform descending aneurysm (> 6 cm) with thick laminated mural thrombus, bright Hyperdense Crescent Sign & periaortic hematoma.',
      definition:
        'True fusiform dilation of all three aortic wall layers exceeding 5.5–6.0 cm in the descending thoracic aorta, complicated by acute hemorrhage dissecting into the eccentric mural thrombus (Hyperdense Crescent Sign) and contained periaortic mediastinal rupture.',
      onImaging: [
        'Maximal double-oblique outer-to-outer diameter > 6.0 cm (descending threshold; ≥ 5.5 cm for ascending TAA) with thick laminated crescentic mural thrombus.',
        'Hyperdense Crescent Sign (non-contrast CT & CTA): sharp high-attenuation arc of acute blood dissecting through the mural thrombus toward the outer wall — urgent precursor to catastrophic free rupture.',
        'Contained rupture red flags: focal disruption of peripheral wall calcification, draped aorta sign over the vertebral body, periaortic mediastinal hematoma, and left high-density hemothorax.',
      ],
      whatItMeans:
        'Impending or contained thoracic aortic rupture demands immediate vascular/cardiothoracic surgery activation for emergent TEVAR or open graft repair — measure proximal/distal landing zone diameters and LSCA distance directly on CTA.',
      fragments: [
        'Fusiform Descending Aneurysm (> 6 cm)',
        'Laminated Crescentic Mural Thrombus',
        'Hyperdense Crescent Sign',
        'Periaortic Mediastinal Hematoma',
      ],
    },
  ],
};

export const AORTA_RADIOLOGIST_DEPTH: Record<string, StudioRadiologistDepth> = {
  /* ==========================================================================
   * THORACIC AORTA & ACUTE PE 3D (7 FELLOWSHIP ON-CALL CTA TYPES)
   * ========================================================================== */
  'aortic-vascular:Normal': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (Mandatory Baseline Pass)',
        appearance:
          'Thin, uniform aortic wall (< 2–3 mm) with zero crescentic wall hyperdensity, zero inwardly displaced intimal calcifications, and clear low-attenuation mediastinal/pericardial fat.',
      },
      {
        sequence: 'ECG-Gated Arterial CTA (Aortic Root to Iliacs)',
        appearance:
          'Crisp, motion-free trileaflet Sinuses of Valsalva, smooth tubular ascending aorta, three unobstructed superior arch branches (Brachiocephalic, LCCA, LSCA), and smooth tapering descending thoracic aorta (> 300 HU luminal enhancement).',
      },
      {
        sequence: 'CT Pulmonary Angiography (CTPA) & Cardiac 4-Chamber MPR',
        appearance:
          'Uniform dense opacification (> 250 HU) of the Main, Right, and Left Pulmonary Arteries down to subsegmental branches; normal RV/LV ratio (< 0.9) and convex interventricular septum bowing gently toward the RV.',
      },
    ],
    measurements: [
      {
        metric: 'Double-Oblique Thoracic Aortic Diameters (Outer-to-Outer)',
        method:
          'Always measure strictly perpendicular to the 3D centerline on double-oblique MPR (axial measurements overestimate curved arch/root by 4–8 mm!).',
        cutoff: 'Sinuses < 40 mm · Ascending < 38 mm · Arch < 32 mm · Descending < 30 mm',
      },
      {
        metric: 'Main Pulmonary Artery Diameter & PA:Ao Ratio',
        method:
          'Axial CTA at the level of the pulmonary artery bifurcation perpendicular to the MPA axis, compared directly against the ascending aorta on the same slice.',
        cutoff: 'Normal MPA < 29 mm (men) / < 27 mm (women) · Normal PA:Ao ratio < 1.0',
      },
      {
        metric: 'RV / LV Short-Axis Diameter Ratio',
        method:
          'Measure maximal endocardial-to-endocardial minor axes of RV and LV on true 4-chamber MPR or axial slices just below the tricuspid/mitral annuli.',
        cutoff: 'Normal < 0.9 · ≥ 0.9–1.0 indicates acute right ventricular strain',
      },
    ],
    mimics: [
      {
        mimic: 'Aortic Root Pulsation Artifact (Non-Gated CT)',
        differentiator:
          'Curvilinear double-contour strictly confined to 2–3 cm above the aortic valve on non-ECG-gated CTA, often projecting slightly OUTSIDE the vessel wall with symmetric motion ghosting of adjacent pulmonary veins; resolved completely by ECG-gated CTA.',
      },
      {
        mimic: 'Superior Pericardial Recess',
        differentiator:
          'Smooth, homogeneous fluid-attenuation (0–15 HU) crescent hugging the right/posterior aspect of the ascending aorta and distal arch; zero hyperdensity on non-contrast CT and no mass effect or wall thickening.',
      },
      {
        mimic: 'Ductus Diverticulum (Isthmic Variant)',
        differentiator:
          'Smooth, obtuse-angled focal bulge along the anteromedial underside of the aortic isthmus (ligamentum arteriosum site) with zero intimal flap, zero mediastinal hematoma, and intact smooth wall — normal developmental variant, NOT a PAU or pseudoaneurysm.',
      },
    ],
    surgeonChecklist: [
      'Report standardized double-oblique diameters at all 7 AHA/ACC landmarks (annulus, sinuses of Valsalva, STJ, mid-ascending, proximal/mid arch, proximal/mid descending, diaphragmatic hiatus).',
      'Document arch branching anatomy explicitly (standard 3-vessel vs bovine arch common origin vs aberrant right subclavian artery) for future endovascular planning.',
      'Confirm both non-contrast CT and ECG-gated arterial phase were reviewed to exclude subtle IMH or root pulsation artifact.',
    ],
    synopticDictation:
      'CTA CHEST (ECG-GATED THORACIC AORTA & PULMONARY ARTERIES)\nNON-CONTRAST CT: No hyperdense intramural hematoma, pericardial blood, or mediastinal hematoma.\nTHORACIC AORTA: Normal double-oblique calibers throughout — sinuses of Valsalva 33 mm, sinotubular junction 28 mm, mid-ascending 30 mm, aortic arch 26 mm, mid-descending 23 mm. Standard 3-vessel arch branching without dissection flap, ulcer, or aneurysm.\nPULMONARY ARTERIES & HEART: Main pulmonary artery 24 mm (PA:Ao 0.80); central, lobar, and segmental pulmonary arteries fully patent without filling defect. Normal RV/LV ratio (0.76) with normal septal curvature.\nIMPRESSION: Normal ECG-gated CTA of the thoracic aorta and pulmonary arteries without acute aortic syndrome or pulmonary embolism.',
  },

  'aortic-vascular:Stanford-A': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (STAT First Pass)',
        appearance:
          'Screens immediately for hyperdense hemopericardium (> 30–40 HU blood signaling impending cardiac tamponade!), inwardly displaced intimal calcifications, and high-attenuation mediastinal/pleural blood.',
      },
      {
        sequence: 'ECG-Gated Arterial Phase CTA (Root through Iliacs)',
        appearance:
          'Razor-sharp undulating intimal dissection flap starting in the Ascending Aorta (above STJ) and propagating across the arch into the great vessels; ECG gating eliminates root pulsation artifact so coronary ostial and aortic valve involvement are crystal clear.',
      },
      {
        sequence: 'Delayed Venous Phase CTA (60–90 s)',
        appearance:
          'Differentiates slow flow in a patent False Lumen (which opacifies late) from true False Lumen thrombosis, and unmasks delayed asymmetric renal or bowel parenchymal hypoenhancement from visceral malperfusion!',
      },
    ],
    measurements: [
      {
        metric: 'True vs False Lumen 5-Sign Radiologist Checklist',
        method:
          '1) Smaller cross-sectional area = True; 2) Direct continuity with the uninvolved Aortic Root = True; 3) Outer-wall intimal calcification = True; 4) Acute-angle "Beak Sign" wedged between flap & outer wall = False; 5) Thin fibrous "Cobweb Sign" medial strands = False.',
        cutoff: 'Confirm ≥ 3 concordant signs on axial + LAO candy-cane MPR before dictating branch origins',
      },
      {
        metric: 'Stanford vs DeBakey Classification',
        method:
          'Any involvement of the Ascending Aorta (proximal to LSCA) = Stanford Type A (DeBakey Type I = ascending + descending; DeBakey Type II = ascending only).',
        cutoff: 'Stanford Type A = Immediate Emergent Cardiothoracic Surgery (1–2% hourly mortality)',
      },
      {
        metric: 'Entry Tear Location & Maximal Root / Ascending Caliber',
        method:
          'Double-oblique distance from aortic annulus/STJ to primary intimal tear + maximal sinuses of Valsalva diameter.',
        cutoff: 'Root ≥ 45 mm or sinus tear guides Bentall root replacement vs supracoronary tube graft',
      },
    ],
    mimics: [
      {
        mimic: 'Aortic Root Pulsation Motion Artifact',
        differentiator:
          'Non-gated CTA creates a fake linear streak at the left anterior / right posterior ascending wall; true Stanford Type A flap stays strictly inside the lumen, spirals continuously over > 3–4 cm, and persists crisply on ECG-gated reconstruction.',
      },
      {
        mimic: 'Left Brachiocephalic Vein / Superior Pericardial Recess',
        differentiator:
          'Always trace venous structures and smooth fluid pericardial recesses across contiguous axial slices — they lie strictly outside the aortic wall contour.',
      },
    ],
    surgeonChecklist: [
      'Direct phone call to Cardiothoracic Surgery immediately upon recognition (document name and time!).',
      'Report exact proximal extent (aortic root sinuses, aortic valve commissural detachment, RCA vs LCA coronary ostial involvement) and presence/density of hemopericardium.',
      'List EVERY major branch vessel (Brachiocephalic, LCCA, LSCA, Celiac, SMA, Bilateral Renals, Iliacs) stating True vs False lumen origin AND dynamic (mobile flap prolapse) vs static (flap extending into branch) malperfusion.',
    ],
    synopticDictation:
      'CTA CHEST / ABDOMEN / PELVIS (STANFORD TYPE A DISSECTION — CRITICAL ALERT)\nCLASSIFICATION: Acute Stanford Type A (DeBakey Type I) aortic dissection originating 2.2 cm above the sinotubular junction and propagating across the arch and descending aorta to the left common iliac artery.\nTRUE VS FALSE LUMEN: Smaller brightly opacified true lumen continuous with the aortic root; larger posterolateral false lumen demonstrating acute beak sign and fibrous cobweb strands.\nROOT & CORONARIES: Sinuses of Valsalva measure 39 mm; flap approaches the right coronary sinus without focal RCA ostial occlusion. Mild hyperdense hemopericardium (42 HU, 9 mm thickness) — tamponade risk!\nBRANCH VESSELS: Static intimal flap extension into the proximal brachiocephalic artery; LCCA, LSCA, celiac, SMA, and right renal arise from the true lumen; left renal artery arises from the false lumen with delayed nephrogram.\nIMPRESSION: CRITICAL — Acute Stanford Type A aortic dissection with mild hemopericardium and brachiocephalic extension. Emergent cardiothoracic surgical evaluation required; findings communicated directly to on-call surgeon.',
  },

  'aortic-vascular:Stanford-B': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (Baseline Pass)',
        appearance:
          'Excludes retrograde ascending Intramural Hematoma (crucial — ascending IMH upgrades Type B to Type A!), checks inward intimal calcium displacement, and evaluates left pleural space for high-density hemothorax.',
      },
      {
        sequence: 'Arterial Phase CTA (Chest through Common Femoral Arteries)',
        appearance:
          'Completely intact, single-lumen Ascending Aorta and Aortic Arch; crisp intimal entry tear beginning strictly DISTAL to the Left Subclavian Artery ostium with helical descending flap dividing smaller anterior-medial True Lumen from larger posterolateral False Lumen.',
      },
      {
        sequence: 'Delayed Venous Phase CTA (60–90 s)',
        appearance:
          'Assesses false-lumen patency vs partial thrombosis, renal/bowel perfusion symmetry, and true-lumen collapse ("slit-like true lumen" signaling imminent visceral malperfusion!).',
      },
    ],
    measurements: [
      {
        metric: 'Proximal TEVAR Landing Zone (LSCA-to-Tear Distance & Arch Diameter)',
        method:
          'Curved centerline MPR: measure true distance from distal Left Subclavian Artery ostium to primary intimal entry tear AND healthy proximal landing zone diameter.',
        cutoff: '< 15–20 mm landing zone requires LSCA coverage (± carotid-subclavian bypass)',
      },
      {
        metric: 'High-Risk Predictors of Late Aneurysmal Degeneration',
        method:
          'Measure total descending aortic diameter, primary entry tear diameter, and false-lumen diameter on baseline CTA.',
        cutoff: 'Total diameter ≥ 40 mm, Entry tear ≥ 10 mm, or False lumen ≥ 22 mm predicts late expansion',
      },
      {
        metric: 'Iliofemoral Access Vessel Caliber',
        method:
          'Always measure minimal bilateral common/external iliac and common femoral diameters on pelvic CTA.',
        cutoff: '≥ 7–8 mm non-calcified access required for standard 22–24 Fr TEVAR delivery sheath',
      },
    ],
    mimics: [
      {
        mimic: 'Retrograde Type A Extension (Non-A Non-B / Retrograde IMH)',
        differentiator:
          'Always scrutinize the arch and ascending wall on non-contrast + arterial CTA! Even a 5 mm retrograde crescent of ascending wall hematoma turns a Type B into a surgical Type A emergency.',
      },
      {
        mimic: 'Aortic Arch Streaking from Left Brachiocephalic Contrast Injection',
        differentiator:
          'Dense beam-hardening streak from left-arm injection cuts straight across multiple adjacent mediastinal structures in one axial plane and never spirals cleanly inside the descending lumen.',
      },
    ],
    surgeonChecklist: [
      'Confirm explicitly that the Ascending Aorta, Aortic Root, and Proximal Arch are 100% free of flap AND free of retrograde Intramural Hematoma.',
      'Differentiate UNCOMPLICATED Type B (anti-impulse medical therapy) vs COMPLICATED Type B (rupture/hemothorax, visceral/renal/limb malperfusion, refractory hypertension/pain, or diameter > 55 mm → urgent TEVAR).',
      'Report exact LSCA-to-entry-tear distance, proximal landing zone diameter, true vs false lumen supply to celiac/SMA/renals, and bilateral iliofemoral access calibers.',
    ],
    synopticDictation:
      'CTA CHEST / ABDOMEN / PELVIS (STANFORD TYPE B DISSECTION)\nASCENDING & ARCH: Normal, completely intact aortic root (33 mm), ascending aorta (31 mm), and aortic arch (27 mm) without retrograde flap or intramural hematoma.\nDESCENDING DISSECTION: Acute Stanford Type B (DeBakey Type IIIb) aortic dissection with primary 11 mm intimal entry tear located 16 mm distal to the left subclavian artery ostium, spiraling distally to the infrarenal bifurcation. Maximal descending diameter 38 mm.\nTRUE VS FALSE LUMEN & VISCERA: Smaller anterior true lumen supplies the celiac, SMA, and bilateral renal arteries without dynamic collapse or end-organ malperfusion; larger posterolateral false lumen shows acute beak sign and cobweb strands.\nACCESS & PLEURA: No hemothorax or periaortic hematoma. Bilateral external iliac arteries measure 8.5 mm without severe circumferential calcification.\nIMPRESSION: Uncomplicated acute Stanford Type B aortic dissection beginning 16 mm distal to the left subclavian artery without visceral malperfusion or rupture. Recommend aggressive anti-impulse medical therapy and 48–72 hour repeat CTA.',
  },

  'aortic-vascular:IMH': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (DIAGNOSTIC GOLD STANDARD!)',
        appearance:
          'MANDATORY FIRST PASS — reveals a crisp, smooth crescentic (or circumferential) hyperdense (50–70 HU) hematoma inside the aortic media measuring > 5 mm thick, displacing intimal calcifications INWARD toward the lumen while preserving a smooth outer contour.',
      },
      {
        sequence: 'ECG-Gated Arterial Phase CTA',
        appearance:
          'Crescentic thickened aortic wall shows ZERO contrast enhancement and ZERO floating intimal flap or contrast-filled false lumen — easily missed if you skip non-contrast CT and mistake it for soft atherosclerotic thrombus!',
      },
      {
        sequence: 'MRI Black-Blood T1 / T2 (Subacute Follow-Up)',
        appearance:
          'Subacute IMH (days 3–14) turns classically T1-HYPERINTENSE due to methemoglobin formation, cleanly distinguishing true intramural hemorrhage from T1-isointense mural thrombus or aortitis.',
      },
    ],
    measurements: [
      {
        metric: 'Maximal Intramural Hematoma Wall Thickness',
        method:
          'Double-oblique non-contrast CT perpendicular to lumen at thickest crescentic point.',
        cutoff: '> 5 mm diagnostic threshold · ≥ 10–11 mm predicts high risk of progression to dissection or rupture',
      },
      {
        metric: 'Maximal Total Aortic Diameter (Outer-to-Outer)',
        method:
          'Double-oblique outer-to-outer caliber across the involved segment.',
        cutoff: '≥ 50 mm ascending or ≥ 45–50 mm descending = high-risk progression predictor',
      },
      {
        metric: 'Ulcer-Like Projection (ULP) vs Intramural Blood Pool (IBP)',
        method:
          'Inspect arterial CTA along the intimal margin of the IMH for focal contrast outpouchings.',
        cutoff: 'Wide-neck ULP (> 3 mm communication) = high rupture risk · Tiny pinpoint IBP (intercostal ostium) = benign!',
      },
    ],
    mimics: [
      {
        mimic: 'Atherosclerotic Mural Thrombus',
        differentiator:
          'Mural thrombus sits ON THE INSIDE of the intima (leaving intimal calcifications OUTWARD along the native wall!), is lower attenuation (25–40 HU) on non-contrast CT, and has an irregular luminal edge rather than a smooth hyperdense crescent.',
      },
      {
        mimic: 'Large-Vessel Aortitis (Giant Cell / Takayasu)',
        differentiator:
          'Circumferential low-to-isoattenuation wall thickening on non-contrast CT that ENHANCES on delayed venous phase CTA/MRI (double-ring sign) without hyperdense acute blood or displaced intimal calcium.',
      },
      {
        mimic: 'Superior Pericardial Recess',
        differentiator:
          'Strictly fluid attenuation (0–15 HU) on non-contrast CT in predictable anatomic pericardial recess locations around the ascending aorta.',
      },
    ],
    surgeonChecklist: [
      'Always state Stanford Type A (ascending involvement → urgent surgical evaluation!) vs Type B (distal to LSCA → anti-impulse therapy + close surveillance).',
      'Report maximal hematoma thickness (mm), longitudinal length, maximal total aortic diameter, and presence of high-risk Ulcer-Like Projections (ULP) or pericardial/pleural blood.',
      'Explicitly remind clinicians that non-contrast CT was essential and must be included on all follow-up surveillance scans.',
    ],
    synopticDictation:
      'CT / CTA CHEST (ACUTE INTRAMURAL HEMATOMA)\nNON-CONTRAST CT: Smooth crescentic hyperdense (64 HU) intramural thickening along the posterolateral distal arch and descending thoracic aorta measuring up to 9 mm in thickness, displacing intimal calcifications inward toward the lumen.\nARTERIAL CTA: Smooth luminal compression without contrast enhancement of the crescentic wall collection, without an intimal dissection flap, and without a discrete ulcer-like projection. Maximal descending aortic diameter 37 mm.\nEXTENT & COMPLICATIONS: Entire ascending aorta and proximal arch are spared (Stanford Type B IMH). No hemopericardium or high-density pleural effusion.\nIMPRESSION: Acute Stanford Type B descending thoracic aortic intramural hematoma (max thickness 9 mm) with inwardly displaced intimal calcifications and no intimal flap. Recommend strict anti-impulse blood pressure control and short-interval non-contrast + CTA surveillance.',
  },

  'aortic-vascular:PAU': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (Baseline Pass)',
        appearance:
          'Heavy irregular chalky intimal atherosclerotic calcifications lining the mid-to-distal descending thoracic aorta with a focal disrupted calcification gap and adjacent crescentic hyperdense focal IMH.',
      },
      {
        sequence: 'Arterial Phase CTA (Axial + LAO Sagittal Oblique MPR)',
        appearance:
          'Pathognomonic focal contrast-filled mushroom or collar-button outpouching crater projecting BEYOND the normal intimal contour right through calcified atheroma into the aortic media, ringed by thickened enhancing adventitia and localized IMH.',
      },
      {
        sequence: 'Periaortic Mediastinum & Left Pleural Space',
        appearance:
          'Inspect carefully for mediastinal fat stranding, focal saccular pseudoaneurysm expansion, or reactive/hemorrhagic left pleural effusion — direct triggers for urgent intervention.',
      },
    ],
    measurements: [
      {
        metric: 'Ulcer Crater Depth (From Expected Intimal Line)',
        method:
          'Double-oblique axial & LAO MPR perpendicular to the ulcer neck.',
        cutoff: '> 10 mm depth = high-risk PAU (strong indication for TEVAR even if minimally symptomatic)',
      },
      {
        metric: 'Ulcer Neck Width (Longitudinal & Transverse)',
        method:
          'Measure maximal diameter of the intimal defect at the disrupted calcified atheroma mouth.',
        cutoff: '> 20 mm width = elevated risk of progression to saccular aneurysm or rupture',
      },
      {
        metric: 'Proximal & Distal Healthy TEVAR Landing Zones',
        method:
          'Measure normal-caliber aortic diameters and distance from LSCA and celiac origin.',
        cutoff: '≥ 20 mm non-ulcerated proximal/distal seal zones optimize durable TEVAR repair',
      },
    ],
    mimics: [
      {
        mimic: 'Ulcerated Atherosclerotic Plaque (Shallow Intimal Ulcer)',
        differentiator:
          'A simple ulcerated plaque stays STRICTLY confined within the thickened intimal atheroma and NEVER breaches the internal elastic lamina beyond the outer wall line or produces focal perilesional IMH.',
      },
      {
        mimic: 'Ductus Diverticulum',
        differentiator:
          'Occurs strictly at the anteromedial aortic isthmus with smooth obtuse margins, no calcified atheroma disruption, and zero focal IMH or wall enhancement.',
      },
      {
        mimic: 'Mycotic (Infected) Saccular Pseudoaneurysm',
        differentiator:
          'Typically rapid-growing lobulated saccular outpouching with extensive periaortic soft-tissue inflammation, fat stranding, or periaortic gas in a febrile/bacteremic patient rather than heavy calcific atheroma.',
      },
    ],
    surgeonChecklist: [
      'Report exact anatomic level (usually mid-to-distal descending thoracic aorta), ulcer depth (mm), neck width (mm), and associated focal IMH length/thickness.',
      'Flag high-risk progression signs immediately: depth > 10 mm, width > 20 mm, saccular pseudoaneurysm, periaortic hematoma, or pleural effusion.',
      'Provide TEVAR planning metrics (distance from LSCA and celiac trunk, landing zone calibers, and iliofemoral access diameters).',
    ],
    synopticDictation:
      'CT / CTA CHEST (PENETRATING ATHEROSCLEROTIC ULCER)\nNON-CONTRAST CT: Extensive calcified descending thoracic aortic atherosclerosis with a focal disrupted intimal gap at the T7 level and short-segment hyperdense crescentic focal intramural hematoma (7 mm thick).\nARTERIAL CTA: Focal mushroom-shaped contrast outpouching crater (PAU) extending 12 mm deep beyond the disrupted intimal line through a 14 mm neck along the posterolateral mid-descending thoracic aorta, 9 cm distal to the left subclavian artery.\nASCENDING & COMPLICATIONS: Ascending aorta and arch intact. Subtle periaortic fat stranding without frank hemothorax.\nIMPRESSION: High-risk mid-descending thoracic penetrating atherosclerotic ulcer (12 mm depth) with localized focal intramural hematoma. Recommend urgent vascular/cardiothoracic surgery consultation for TEVAR stent-graft evaluation.',
  },

  'aortic-vascular:Saddle-PE': {
    sequences: [
      {
        sequence: 'CT Pulmonary Angiography (CTPA — Bolus-Tracked on MPA)',
        appearance:
          'Massive central low-attenuation filling defect straddling the Main Pulmonary Artery bifurcation carina and extending continuously into both Right & Left Main Pulmonary Arteries (often with acute obtuse/convex clot margins and bilateral lobar/segmental filling defects).',
      },
      {
        sequence: '4-Chamber Cardiac MPR & Axial Ventricular Plane',
        appearance:
          'Critical prognostic screen: dilated Right Ventricle (RV/LV short-axis ratio > 0.9–1.0), flattening or leftward bowing of the Interventricular Septum creating a compressed "D-shaped" Left Ventricle, and dilated Main Pulmonary Artery (> 29 mm, PA:Ao > 1.0).',
      },
      {
        sequence: 'Upper Abdominal / IVC & Lung Windows',
        appearance:
          'Check for retrograde contrast reflux deep into the IVC and hepatic veins (severe right heart pressure overload / tricuspid regurgitation) AND peripheral wedge-shaped pleural-based Hampton hump pulmonary infarcts with central ground-glass ("reverse halo / atoll sign").',
      },
    ],
    measurements: [
      {
        metric: 'RV / LV Short-Axis Diameter Ratio (Key Mortality Predictor!)',
        method:
          'Measure maximal minor-axis inner lumen of RV and LV on true 4-chamber MPR (or axial plane) perpendicular to the interventricular septum.',
        cutoff: 'RV/LV > 0.9–1.0 = CT Right Ventricular Strain (2–5× higher 30-day mortality!)',
      },
      {
        metric: 'Main Pulmonary Artery Caliber & PA:Ao Ratio',
        method:
          'Axial slice at pulmonary bifurcation: MPA diameter perpendicular to vessel axis vs ascending aorta.',
        cutoff: 'MPA > 29 mm or PA:Ao > 1.0 supports acute or acute-on-chronic pulmonary hypertension',
      },
      {
        metric: 'IVC & Hepatic Vein Contrast Reflux Grading',
        method:
          'Inspect upper abdominal slices included on CTPA for dense arterial-phase contrast pooling down into intrahepatic IVC and hepatic veins.',
        cutoff: 'Reflux into distal hepatic veins = severe elevated right atrial pressure / RV failure',
      },
    ],
    mimics: [
      {
        mimic: 'Transient Interruption of Contrast Bolus / Flow-Mixing Artifact',
        differentiator:
          'Deep inspiration draws unopacified IVC blood into the right heart, producing hazy, ill-defined low attenuation across the entire pulmonary tree (typically < 180 HU) without sharp intraluminal clot margins — never overcall poor bolus mixing as saddle PE!',
      },
      {
        mimic: 'Pulmonary Artery Sarcoma (Rare Malignant Mimic)',
        differentiator:
          'Expansile, heterogeneously enhancing mass filling the MPA/valve/bifurcation with vascular eclipse sign, extravascular invasion, and FDG-PET avidity that fails to resolve on anticoagulation.',
      },
      {
        mimic: 'Hilar / Interlobar Lymph Nodes & Mucus-Filled Bronchi',
        differentiator:
          'Always cross-reference orthogonal MPRs and lung windows: mucus plugs track continuously with airways alongside paired patent arteries, and lymph nodes sit outside the arterial wall.',
      },
    ],
    surgeonChecklist: [
      'Activate PERT (Pulmonary Embolism Response Team) immediately for Saddle PE with CT signs of Right Heart Strain!',
      'Explicitly dictate ALL four RV strain markers: exact RV/LV ratio (e.g. 1.28), interventricular septal flattening/leftward bowing, MPA diameter / PA:Ao ratio, and IVC/hepatic vein contrast reflux.',
      'Document clot distribution (Saddle MPA, bilateral main/interlobar/lobar/segmental) and exclude acute peripheral pulmonary infarction or right atrial clot-in-transit.',
    ],
    synopticDictation:
      'CT PULMONARY ANGIOGRAPHY (ACUTE SADDLE PE — CRITICAL ALERT)\nTECHNICAL QUALITY: Diagnostic pulmonary arterial opacification (360 HU in MPA).\nPULMONARY EMBOLISM: Large acute saddle pulmonary embolus straddling the main pulmonary artery bifurcation and extending into both right and left main pulmonary arteries, right interlobar artery, and bilateral upper/lower lobar branches.\nRIGHT HEART STRAIN: Marked right ventricular dilation with RV/LV short-axis ratio 1.28, leftward bowing of the interventricular septum (D-shaped LV), dilated main pulmonary artery (33 mm; PA:Ao 1.14), and contrast reflux into the IVC and hepatic veins.\nLUNG PARENCHYMA: Small peripheral wedge-shaped opacity in the right lower lobe suspicious for early pulmonary infarction. No pericardial effusion.\nIMPRESSION: CRITICAL — Acute massive saddle pulmonary embolism with prominent CT signs of right ventricular strain (RV/LV 1.28, leftward septal bowing, hepatic venous reflux). Immediate PERT activation recommended; findings communicated directly to ordering clinician.',
  },

  'aortic-vascular:Aneurysm-Rupture': {
    sequences: [
      {
        sequence: 'Non-Contrast Chest CT (MANDATORY FOR HYPERDENSE CRESCENT!)',
        appearance:
          'Reveals the pathognomonic Hyperdense Crescent Sign — a sharp, high-attenuation (> 55–70 HU) crescent of fresh blood dissecting acutely within the peripheral laminated mural thrombus toward the stretched outer wall, plus focal disruption of peripheral wall calcification and high-density mediastinal/pleural blood.',
      },
      {
        sequence: 'Arterial Phase CTA (Double-Oblique Centerline MPR)',
        appearance:
          'Large fusiform descending thoracic aortic aneurysm (> 6.0 cm outer-to-outer) with thick eccentric laminated mural thrombus, narrowed central flowing contrast lumen, focal "tangential calcium sign" (outward-pointing disrupted calcifications), and possible active contrast extravasation.',
      },
      {
        sequence: 'Mediastinum, Spine & Left Pleural Space',
        appearance:
          'Screen for the "Draped Aorta Sign" (posterior wall molding tightly over the anterior vertebral cortex with loss of the intervening fat plane — contained posterior rupture!), periaortic mediastinal hematoma, and left high-attenuation hemothorax (> 30–45 HU).',
      },
    ],
    measurements: [
      {
        metric: 'Surgical / TEVAR Repair Diameter Thresholds (ACC/AHA)',
        method:
          'Maximal double-oblique outer-to-outer diameter perpendicular to centerline (including mural thrombus and wall!).',
        cutoff: 'Ascending ≥ 5.5 cm (≥ 4.5–5.0 cm Marfan/Loeys-Dietz/BAV) · Descending ≥ 5.5–6.0 cm · Growth > 5 mm/yr',
      },
      {
        metric: 'TEVAR Landing Zone Sizing & Seal Length',
        method:
          'Measure healthy proximal (distal arch / LSCA) and distal (supraceliac) aortic lumen diameters and longitudinal lengths on centerline MPR.',
        cutoff: 'Target ≥ 20 mm proximal & distal seal zones (10–15% stent-graft oversizing)',
      },
      {
        metric: 'Spinal Cord Ischemia Risk (Coverage Length & Adamkiewicz Zone)',
        method:
          'Measure total length of descending thoracic aorta requiring coverage (T8–L1 intercostal zone) and document LSCA/hypogastric patency.',
        cutoff: 'Coverage > 20 cm or prior AAA repair flags need for perioperative CSF spinal drain',
      },
    ],
    mimics: [
      {
        mimic: 'Chronic Calcified Mural Thrombus Layering',
        differentiator:
          'Chronic thrombus shows low attenuation (20–40 HU) or dense rock-hard calcification (> 200 HU) strictly stable vs prior scans; true Hyperdense Crescent Sign is 55–85 HU (brighter than circulating blood on non-contrast CT!), new, and paired with periaortic stranding.',
      },
      {
        mimic: 'Inflammatory / Mycotic Aneurysm Wall Thickening',
        differentiator:
          'Enhancing concentric fibrotic "mantle" or lobulated periaortic soft tissue with preserved inner thrombus vs acute unenhancing hyperdense periaortic hematoma and left hemothorax.',
      },
    ],
    surgeonChecklist: [
      'STAT phone call to Vascular / Cardiothoracic Surgery for ANY sign of impending rupture (Hyperdense Crescent Sign, focal calcium disruption, draped aorta, periaortic hematoma, or hemothorax)!',
      'Report maximal double-oblique outer-to-outer diameter (cm) and exact cranio-caudal extent relative to LSCA and celiac trunk.',
      'Provide complete emergent TEVAR roadmap: proximal/distal landing zone diameters and lengths, arch configuration, and minimal bilateral iliofemoral access diameters.',
    ],
    synopticDictation:
      'CT / CTA CHEST / ABDOMEN (DESCENDING TAA & IMPENDING RUPTURE — CRITICAL ALERT)\nNON-CONTRAST CT: Large 6.4 cm fusiform mid-to-distal descending thoracic aortic aneurysm containing thick eccentric mural thrombus with a vivid 68 HU peripheral Hyperdense Crescent Sign, focal posterolateral wall calcification disruption, and surrounding hyperdense periaortic mediastinal hematoma.\nARTERIAL CTA: Patent central contrast lumen without frank free contrast extravasation (contained/impending rupture). Proximal healthy descending landing zone 28 mm beginning 3.4 cm distal to the left subclavian artery; distal supraceliac landing zone 25 mm extending 4.2 cm above the celiac origin.\nPLEURA & ACCESS: Small left high-attenuation pleural effusion (36 HU, concerning for early sentinel hemothorax). Bilateral common/external iliac arteries measure ≥ 8.2 mm.\nIMPRESSION: CRITICAL — 6.4 cm fusiform descending thoracic aortic aneurysm with Hyperdense Crescent Sign and periaortic mediastinal hematoma indicating impending/contained rupture. Emergent vascular/cardiothoracic surgical repair (TEVAR) indicated; communicated directly to on-call surgeon.',
  },
};
