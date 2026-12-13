export interface AtlasPlateHotspot {
  id: string;
  num: number;
  x: number; // 0..100 percent across 16:9 plate
  y: number; // 0..100 percent down 16:9 plate
  label: string;
  shortLabel?: string;
  badge: string;
  summary: string;
  isPathology?: boolean;
}

export interface AtlasPlateVectorArrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type AtlasPlateOverlay =
  | {
      kind: 'path';
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      dash?: string;
      opacity?: number;
    }
  | {
      kind: 'ellipse';
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      rot?: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      dash?: string;
      opacity?: number;
    }
  | {
      kind: 'line';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      strokeWidth?: number;
      dash?: string;
      opacity?: number;
    };

export interface AtlasPlateAltView {
  primaryLabel: string;
  label: string;
  src: string;
  title: string;
  hotspots: AtlasPlateHotspot[];
  vectorArrow?: AtlasPlateVectorArrow;
  overlays?: AtlasPlateOverlay[];
}

export interface AtlasPlateConfig {
  src: string;
  title: string;
  defaultMode: 'plate' | '3d';
  /** When true (Brain parenchymal/hemorrhage studios), keeps the stage purely in Illustrated Atlas mode (3D remains tucked in More menu). */
  hide3DToggle?: boolean;
  /** Optional custom label for the 3D toggle (e.g., '3D CTA', '3D MRV') when hide3DToggle is false. */
  toggle3DLabel?: string;
  /** Optional complementary second 2D plane (e.g., Axial NCCT <-> CTA Vessels on MCA M1 occlusion). */
  altView?: AtlasPlateAltView;
  hotspots: AtlasPlateHotspot[];
  vectorArrow?: AtlasPlateVectorArrow;
  overlays?: AtlasPlateOverlay[];
}

const PLATES = {
  willis: '/cases/neuro/circle-of-willis-3d-plate.jpg',
  axialBrain: '/cases/neuro/axial-brain-ganglia-plate.jpg',
  deepBrain: '/cases/neuro/deep-brain-structures-plate.jpg',
  sinuses: '/cases/neuro/cvst-sinuses-plate.jpg',
  neckAxial: '/cases/head-neck/suprahyoid-spaces-plate.jpg',
} as const;

export function getAtlasPlateForCase(studioId: string, typeId: string): AtlasPlateConfig | null {
  /* =========================================================================
   * 1. CIRCLE OF WILLIS, STROKE & INTRACRANIAL HEMORRHAGE (`neuro-vascular`)
   * ========================================================================= */
  if (studioId === 'neuro-vascular') {
    if (typeId === 'Normal') {
      return {
        src: PLATES.willis,
        title: 'Circle of Willis — Arterial Polygon Roadmap',
        defaultMode: 'plate',
        toggle3DLabel: '3D CTA',
        hotspots: [
          {
            id: 'ica',
            num: 1,
            x: 41,
            y: 56,
            label: 'Internal Carotid Artery (ICA Siphon)',
            shortLabel: 'ICA Siphon',
            badge: 'ANTERIOR RING',
            summary: 'Bilateral S-shaped supraclinoid ICAs divide into the horizontal M1 MCA laterally and A1 ACA medially.',
          },
          {
            id: 'm1',
            num: 2,
            x: 37,
            y: 47,
            label: 'M1 Middle Cerebral Artery Trunk',
            shortLabel: 'M1 MCA',
            badge: 'LATERAL SUPPLY',
            summary: 'Courses horizontally into the Sylvian fissure, giving off deep lenticulostriate perforators before bifurcating into M2.',
          },
          {
            id: 'acomm',
            num: 3,
            x: 50,
            y: 40,
            label: 'Anterior Communicating Artery (AComm)',
            shortLabel: 'AComm',
            badge: 'ANTERIOR BRIDGE',
            summary: 'Short midline collateral bridge linking both A1 ACAs — also the single most common site for saccular berry aneurysms (~35%).',
          },
          {
            id: 'basilar',
            num: 4,
            x: 50,
            y: 71,
            label: 'Basilar Artery & Posterior Circulation',
            shortLabel: 'Basilar · PCA',
            badge: 'POSTERIOR RING',
            summary: 'Formed by paired vertebral arteries over the pons, splitting into PCAs linked back to the ICAs via paired PComms.',
          },
        ],
      };
    }

    if (typeId === 'MCA-M1-ASPECTS') {
      return {
        src: PLATES.axialBrain,
        title: 'Acute Right M1 MCA Occlusion — ASPECTS Ganglionic Plane',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: [
          // Right MCA cortical & deep territory wedge (visibly sparing anterior ACA & posterior PCA!)
          {
            kind: 'path',
            d: 'M 43.2 38 C 36.8 27, 30.8 31, 30.6 48.5 C 30.5 64, 34.8 73, 41.2 64 C 44.5 55, 44.8 45, 43.2 38 Z',
            fill: 'rgba(235, 62, 78, 0.36)',
            stroke: '#ff7c88',
            strokeWidth: 0.55,
            dash: '1.6 1.0',
          },
          // Brighter highlight on Right Insular Ribbon & Lentiform Nucleus
          {
            kind: 'ellipse',
            cx: 38.8,
            cy: 47,
            rx: 1.5,
            ry: 6.2,
            fill: 'rgba(255, 76, 92, 0.56)',
            stroke: '#ffb0b8',
            strokeWidth: 0.4,
          },
          {
            kind: 'ellipse',
            cx: 42.4,
            cy: 44.2,
            rx: 2.2,
            ry: 5.2,
            fill: 'rgba(244, 152, 66, 0.52)',
            stroke: '#ffd08a',
            strokeWidth: 0.4,
          },
        ],
        hotspots: [
          {
            id: 'insula',
            num: 1,
            x: 38.2,
            y: 49.5,
            label: 'Loss of Right Insular Ribbon',
            shortLabel: 'Insular Ribbon',
            badge: 'EARLIEST CT SIGN',
            summary: 'The insula is the distal-most MCA watershed zone with poor collaterals — blurring of its crisp gray-white ribbon is the earliest NCCT stroke sign.',
            isPathology: true,
          },
          {
            id: 'lentiform',
            num: 2,
            x: 42.8,
            y: 42.0,
            label: 'Obscured Right Lentiform Nucleus',
            shortLabel: 'Lentiform',
            badge: 'DEEP ASPECTS (-1)',
            summary: 'Occlusion of proximal M1 cuts off lateral lenticulostriate end-arteries, causing rapid hypodensity of the putamen and globus pallidus.',
            isPathology: true,
          },
          {
            id: 'cortex',
            num: 3,
            x: 32.8,
            y: 44.5,
            label: 'Right MCA Cortical Territory (M1–M6)',
            shortLabel: 'M1–M6 Cortex',
            badge: 'ASPECTS SCORE',
            summary: 'Cytotoxic edema effaces lateral frontotemporal sulci while sparing anterior ACA (medial frontal) and posterior PCA (occipital) territories.',
            isPathology: true,
          },
          {
            id: 'left-control',
            num: 4,
            x: 60.5,
            y: 45,
            label: 'Normal Contralateral Left Insula & Lentiform',
            shortLabel: 'Normal Left',
            badge: 'SYMMETRY CHECK',
            summary: 'Always compare side-to-side in narrow stroke windows (W35/L35): crisp gray-white contrast on the left immediately exposes right effacement.',
          },
        ],
        altView: {
          primaryLabel: 'Axial NCCT',
          label: 'CTA Vessels',
          src: PLATES.willis,
          title: 'Right M1 MCA Thrombus Cutoff — CTA Vessel Map',
          overlays: [
            // Bright hyperdense intraluminal thrombus cast along Right M1 horizontal stem
            {
              kind: 'path',
              d: 'M 41.2 48.2 L 32.8 46.5',
              fill: 'none',
              stroke: '#ff3048',
              strokeWidth: 2.2,
            },
            {
              kind: 'path',
              d: 'M 41.2 48.2 L 32.8 46.5',
              fill: 'none',
              stroke: '#ffd584',
              strokeWidth: 0.7,
              dash: '1.2 0.8',
            },
            // Ghosted distal right M2/M3 cutoff zone
            {
              kind: 'ellipse',
              cx: 26.5,
              cy: 43.5,
              rx: 7.5,
              ry: 13.5,
              fill: 'rgba(20, 26, 38, 0.56)',
              stroke: '#ff7a84',
              strokeWidth: 0.45,
              dash: '1.6 1.0',
            },
          ],
          hotspots: [
            {
              id: 'm1-clot',
              num: 1,
              x: 37.2,
              y: 47.4,
              label: 'Hyperdense Right M1 Thrombus (LVO)',
              shortLabel: 'M1 Clot',
              badge: 'THROMBECTOMY TARGET',
              summary: 'Fresh red-cell-rich thrombus occludes the horizontal M1 stem (> 43 HU on thin-slice NCCT); abrupt contrast cutoff on CTA triggers mechanical thrombectomy.',
              isPathology: true,
            },
            {
              id: 'm2-cutoff',
              num: 2,
              x: 27.5,
              y: 42.5,
              label: 'Distal M2/M3 Sylvian Cutoff & Collaterals',
              shortLabel: 'M2/M3 Cutoff',
              badge: 'CTA COLLATERALS',
              summary: 'Grade leptomeningeal pial back-filling beyond the M1 block on multiphase CTA — robust collaterals preserve salvageable ischemic penumbra.',
              isPathology: true,
            },
            {
              id: 'ica-t',
              num: 3,
              x: 41.8,
              y: 55.2,
              label: 'Right ICA Terminus & Lenticulostriates',
              shortLabel: 'ICA Terminus',
              badge: 'PERFORATOR RISK',
              summary: 'Proximal M1 clot starves medial/lateral lenticulostriate end-arteries directly, causing rapid basal ganglia infarction seen on the Axial NCCT view.',
            },
            {
              id: 'left-m1',
              num: 4,
              x: 63.0,
              y: 47.0,
              label: 'Patent Contralateral Left M1 MCA',
              shortLabel: 'Normal Left M1',
              badge: 'CTA SYMMETRY',
              summary: 'Compare right M1 directly to the crisp symmetric opacification of the left M1 trunk and Sylvian M2/M3 candelabra.',
            },
          ],
        },
      };
    }

    if (typeId === 'Watershed-Infarct') {
      return {
        src: PLATES.axialBrain,
        title: 'Hemodynamic Borderzone ("String of Pearls") Infarct',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: [
          // 5 glowing amber-gold "String of Pearls" beads in right deep white matter
          { kind: 'ellipse', cx: 41.2, cy: 29.5, rx: 1.5, ry: 2.1, fill: 'rgba(246, 174, 56, 0.82)', stroke: '#ffe29a', strokeWidth: 0.35 },
          { kind: 'ellipse', cx: 40.4, cy: 36.2, rx: 1.6, ry: 2.2, fill: 'rgba(246, 174, 56, 0.82)', stroke: '#ffe29a', strokeWidth: 0.35 },
          { kind: 'ellipse', cx: 39.8, cy: 43.5, rx: 1.6, ry: 2.2, fill: 'rgba(246, 174, 56, 0.82)', stroke: '#ffe29a', strokeWidth: 0.35 },
          { kind: 'ellipse', cx: 40.2, cy: 51.8, rx: 1.6, ry: 2.2, fill: 'rgba(246, 174, 56, 0.82)', stroke: '#ffe29a', strokeWidth: 0.35 },
          { kind: 'ellipse', cx: 41.0, cy: 59.5, rx: 1.5, ry: 2.1, fill: 'rgba(246, 174, 56, 0.82)', stroke: '#ffe29a', strokeWidth: 0.35 },
          // Anterior ACA-MCA & posterior MCA-PCA cortical wedges
          { kind: 'path', d: 'M 36.5 21 L 41.5 26 L 34.5 28 Z', fill: 'rgba(235, 92, 68, 0.48)', stroke: '#ff9c8a', strokeWidth: 0.4 },
          { kind: 'path', d: 'M 36.5 74 L 41.5 68 L 35.0 66 Z', fill: 'rgba(235, 92, 68, 0.48)', stroke: '#ff9c8a', strokeWidth: 0.4 },
        ],
        hotspots: [
          {
            id: 'internal-bz',
            num: 1,
            x: 40.5,
            y: 36.2,
            label: 'Internal Borderzone ("String of Pearls")',
            shortLabel: 'String of Pearls',
            badge: 'HEMODYNAMIC SIGN',
            summary: 'Linear chain of >= 3 confluent DWI-bright infarcts along the centrum semiovale between deep lenticulostriate and cortical perforators.',
            isPathology: true,
          },
          {
            id: 'ant-bz',
            num: 2,
            x: 37.5,
            y: 23.5,
            label: 'Anterior Cortical Borderzone (ACA–MCA)',
            shortLabel: 'ACA–MCA Zone',
            badge: 'EXTERNAL WATERSHED',
            summary: 'Triangular wedge-shaped infarct at the superior frontal junction between ACA and MCA perfusion territories.',
            isPathology: true,
          },
          {
            id: 'post-bz',
            num: 3,
            x: 38.0,
            y: 71.5,
            label: 'Posterior Cortical Borderzone (MCA–PCA)',
            shortLabel: 'MCA–PCA Zone',
            badge: 'EXTERNAL WATERSHED',
            summary: 'Parieto-occipital junction wedge most vulnerable during tight ipsilateral ICA stenosis (> 70% NASCET) or acute systemic hypotension.',
            isPathology: true,
          },
          {
            id: 'ventricle',
            num: 4,
            x: 46.8,
            y: 36.5,
            label: 'Adjacent Lateral Ventricle Margin',
            shortLabel: 'Ventricle Roof',
            badge: 'LANDMARK',
            summary: 'Internal borderzone pearls track parallel and just superolateral to the lateral ventricular body — avoid aggressive BP lowering.',
          },
        ],
      };
    }

    if (typeId === 'Epidural-Hematoma') {
      return {
        src: PLATES.axialBrain,
        title: 'Acute Arterial Epidural Hematoma (EDH) — Suture Boundaries',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: [
          // Unmistakable glossy crimson BICONVEX LENS strictly stopping between Coronal & Lambdoid sutures!
          {
            kind: 'path',
            d: 'M 33.6 26.5 C 28.6 40, 28.6 61, 35.0 76.5 C 38.4 61, 38.0 40, 33.6 26.5 Z',
            fill: 'rgba(232, 38, 56, 0.78)',
            stroke: '#ff8a94',
            strokeWidth: 0.6,
          },
          // Golden Coronal & Lambdoid Suture stop lines
          { kind: 'line', x1: 31.8, y1: 20.5, x2: 37.2, y2: 24.5, stroke: '#f5cb68', strokeWidth: 0.85 },
          { kind: 'line', x1: 36.5, y1: 87.2, x2: 41.5, y2: 83.2, stroke: '#f5cb68', strokeWidth: 0.85 },
        ],
        vectorArrow: { x1: 36.5, y1: 50, x2: 45.5, y2: 50 },
        hotspots: [
          {
            id: 'edh-pocket',
            num: 1,
            x: 32.8,
            y: 50,
            label: 'Biconvex (Lentiform) Epidural Hematoma',
            shortLabel: 'Biconvex EDH',
            badge: 'ARTERIAL BLEED',
            summary: 'High-pressure Middle Meningeal Artery blood strips dura off the inner table, bulging inward like a smooth biconvex lens.',
            isPathology: true,
          },
          {
            id: 'coronal-suture',
            num: 2,
            x: 34.8,
            y: 22.5,
            label: 'Coronal Suture (Anterior Hard Stop)',
            shortLabel: 'Coronal Suture',
            badge: 'RESPECTS SUTURES',
            summary: 'Periosteal dura fuses tightly into cranial sutures — an EDH strictly STOPS here and cannot cross anteriorly into the frontal bone.',
            isPathology: true,
          },
          {
            id: 'lambdoid-suture',
            num: 3,
            x: 39.2,
            y: 85.2,
            label: 'Lambdoid Suture (Posterior Hard Stop)',
            shortLabel: 'Lambdoid Suture',
            badge: 'RESPECTS SUTURES',
            summary: 'Posterior suture anchor limiting EDH expansion; unlike SDH, EDH can cross the midline falx or tentorium because it sits outside dura.',
          },
          {
            id: 'midline-shift',
            num: 4,
            x: 48.8,
            y: 44,
            label: 'Septum Pellucidum & Midline Shift',
            shortLabel: 'Midline Shift',
            badge: 'SURGICAL METRIC',
            summary: 'Measure shift across the falx line: > 5 mm shift, thickness > 15 mm, or volume > 30 mL mandates emergent neurosurgical evacuation.',
          },
        ],
      };
    }

    if (typeId === 'Subdural-Hematoma') {
      return {
        src: PLATES.axialBrain,
        title: 'Acute Venous Subdural Hematoma (SDH) — Sweeps Across Sutures',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: [
          // Sweeping ruby-crimson CRESCENT crossing BOTH Coronal & Lambdoid sutures, stopping cleanly at midline Falx!
          {
            kind: 'path',
            d: 'M 49.0 11.4 C 33.5 13.5, 28.8 33.5, 29.2 51.5 C 29.6 70.5, 35.2 86.2, 49.0 88.2 C 39.2 84.0, 33.6 69.0, 33.4 51.5 C 33.2 34.5, 37.8 16.8, 49.0 11.4 Z',
            fill: 'rgba(204, 30, 52, 0.78)',
            stroke: '#ff7a88',
            strokeWidth: 0.55,
          },
          // Golden Midline Falx hard-stop boundary
          { kind: 'line', x1: 50, y1: 10.5, x2: 50, y2: 89.0, stroke: '#f5cb68', strokeWidth: 0.7, dash: '2.0 1.2' },
        ],
        hotspots: [
          {
            id: 'sdh-crescent',
            num: 1,
            x: 31.6,
            y: 44,
            label: 'Crescentic Subdural Hematoma',
            shortLabel: 'Crescentic SDH',
            badge: 'VENOUS SHEAR',
            summary: 'Torn cortical bridging veins spread smoothly between dura and arachnoid as a concavo-convex crescent hugging the entire right convexity.',
            isPathology: true,
          },
          {
            id: 'crosses-suture',
            num: 2,
            x: 35.5,
            y: 22.5,
            label: 'Sweeps Freely Across Coronal Suture',
            shortLabel: 'Crosses Sutures',
            badge: 'KEY DIFFERENTIATOR',
            summary: 'Because the subdural space lies deep to the periosteal dural attachment, SDH crosses both Coronal and Lambdoid sutures effortlessly.',
            isPathology: true,
          },
          {
            id: 'falx-stop',
            num: 3,
            x: 50,
            y: 19,
            label: 'Midline Falx Cerebri (Hard Stop)',
            shortLabel: 'Stops at Falx',
            badge: 'DURAL REFLECTION',
            summary: 'Blood tracks medially along the right falx leaf but NEVER crosses to the left hemisphere (stops cleanly at the dural reflection).',
            isPathology: true,
          },
          {
            id: 'ventricle-efface',
            num: 4,
            x: 47,
            y: 36.5,
            label: 'Ipsilateral Ventricular Effacement',
            shortLabel: 'Mass Effect',
            badge: 'URGENCY CHECK',
            summary: 'Look for compressed right frontal horn and sulcal effacement — even an isodense subacute SDH reveals itself via inward gray-white buckling.',
          },
        ],
      };
    }

    if (typeId === 'Aneurysmal-SAH') {
      return {
        src: PLATES.willis,
        title: 'Ruptured AComm Berry Aneurysm & Basal Cistern SAH',
        defaultMode: 'plate',
        toggle3DLabel: '3D CTA',
        overlays: [
          // 5-Pointed crimson Suprasellar & Sylvian Star SAH
          {
            kind: 'path',
            d: 'M 50 37 L 53.5 44.5 L 63.5 45 L 55.2 51.5 L 57.5 60.5 L 50 54.5 L 42.5 60.5 L 44.8 51.5 L 36.5 45 L 46.5 44.5 Z',
            fill: 'rgba(230, 38, 56, 0.44)',
            stroke: '#ff7682',
            strokeWidth: 0.45,
          },
          // Glowing golden AComm Berry Aneurysm + crimson Daughter Bleb
          { kind: 'ellipse', cx: 50, cy: 39.2, rx: 2.3, ry: 3.1, fill: 'rgba(250, 184, 54, 0.94)', stroke: '#fff0b2', strokeWidth: 0.45 },
          { kind: 'ellipse', cx: 51.8, cy: 35.8, rx: 0.95, ry: 1.2, fill: '#ff2b44', stroke: '#ff9ca8', strokeWidth: 0.3 },
        ],
        hotspots: [
          {
            id: 'acomm-aneurysm',
            num: 1,
            x: 50,
            y: 39.2,
            label: 'AComm Saccular Berry Aneurysm (~35%)',
            shortLabel: 'AComm Aneurysm',
            badge: 'RUPTURE SOURCE',
            summary: 'Most common site of aneurysmal SAH; inspect CTA carefully for a focal daughter rupture bleb ("Murphy tit") and dominant A1 supply.',
            isPathology: true,
          },
          {
            id: 'suprasellar',
            num: 2,
            x: 50,
            y: 51,
            label: 'Suprasellar Cistern (5-Pointed Blood Star)',
            shortLabel: 'Basal Star SAH',
            badge: 'NCCT HALLMARK',
            summary: 'Acute arterial blood fills the suprasellar pentagram, tracking anteriorly into the interhemispheric fissure and laterally into both Sylvian fissures.',
            isPathology: true,
          },
          {
            id: 'sylvian',
            num: 3,
            x: 35,
            y: 46,
            label: 'Sylvian Fissure Extension',
            shortLabel: 'Sylvian Blood',
            badge: 'MODIFIED FISHER',
            summary: 'Thick cisternal blood (> 1 mm) predicts high delayed vasospasm risk on days 4–14 — follow closely with transcranial Doppler and CTA.',
          },
          {
            id: 'pcomm-alt',
            num: 4,
            x: 45,
            y: 59,
            label: 'PComm Junction (Second Classic Site)',
            shortLabel: 'PComm Check',
            badge: 'BOARD PEARL',
            summary: 'Always clear both PComm junctions and MCA bifurcations (~20% of patients harbor multiple intracranial aneurysms); PComm aneurysm causes CN III palsy.',
          },
        ],
      };
    }

    if (typeId === 'Basal-Ganglia-ICH') {
      return {
        src: PLATES.axialBrain,
        title: 'Hypertensive Putaminal Hemorrhage + IVH Extension',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: [
          // Soft golden perihematomal edema rim
          { kind: 'ellipse', cx: 41.8, cy: 45.2, rx: 4.6, ry: 8.6, fill: 'rgba(244, 186, 72, 0.36)', stroke: '#f7ca72', strokeWidth: 0.35, dash: '1.2 0.8' },
          // Glossy crimson Putaminal Hematoma core
          { kind: 'ellipse', cx: 41.6, cy: 45.0, rx: 2.9, ry: 6.1, fill: 'rgba(226, 34, 52, 0.88)', stroke: '#ff8a94', strokeWidth: 0.45 },
          // Medial IVH rupture bridging into frontal horn + pooling in occipital horn
          { kind: 'path', d: 'M 43.8 41.5 Q 46.0 39.2 47.4 37.5', stroke: '#ff4254', strokeWidth: 1.5 },
          { kind: 'ellipse', cx: 47.4, cy: 37.2, rx: 1.1, ry: 2.6, rot: -18, fill: 'rgba(238, 42, 60, 0.86)' },
          { kind: 'ellipse', cx: 42.6, cy: 64.5, rx: 1.3, ry: 3.1, rot: 14, fill: 'rgba(232, 38, 56, 0.80)' },
        ],
        hotspots: [
          {
            id: 'putamen',
            num: 1,
            x: 40.6,
            y: 44.5,
            label: 'Right Putamen (Primary ICH Epicenter)',
            shortLabel: 'Putamen ICH',
            badge: '35–50% OF ICH',
            summary: 'Rupture of Charcot-Bouchard microaneurysms on lateral lenticulostriate arteries produces an ovoid hyperdense clot (55–80 HU) with surrounding edema.',
            isPathology: true,
          },
          {
            id: 'int-cap',
            num: 2,
            x: 45.0,
            y: 47.8,
            label: 'Internal Capsule Compression',
            shortLabel: 'Internal Capsule',
            badge: 'MOTOR DEFICIT',
            summary: 'Medial expansion compresses corticospinal fibers in the posterior limb, explaining dense contralateral hemiplegia.',
            isPathology: true,
          },
          {
            id: 'ivh',
            num: 3,
            x: 47.4,
            y: 35.8,
            label: 'Intraventricular Rupture (IVH)',
            shortLabel: 'IVH Extension',
            badge: 'HYDROCEPHALUS RISK',
            summary: 'Medial dissection floods the lateral ventricle and pools dependently in the occipital horn, risking acute obstructive hydrocephalus needing EVD.',
            isPathology: true,
          },
          {
            id: 'thalamus',
            num: 4,
            x: 46.8,
            y: 55.8,
            label: 'Adjacent Thalamus (Second Hypertensive Site)',
            shortLabel: 'Thalamus',
            badge: 'DIFFERENTIAL',
            summary: 'Deep hypertensive bleeds localize to putamen, thalamus, pons, or cerebellum; lobar bleeds in older normotensive patients point to amyloid angiopathy.',
          },
        ],
      };
    }

    if (typeId === 'Venous-Sinus-CVST') {
      return {
        src: PLATES.sinuses,
        title: 'Superior Sagittal Sinus Thrombosis (CVST)',
        defaultMode: 'plate',
        toggle3DLabel: '3D MRV',
        overlays: [
          // Crimson intraluminal SSS thrombus cast
          {
            kind: 'path',
            d: 'M 47.5 11.5 C 37.5 16, 32.0 34, 30.8 63.5',
            fill: 'none',
            stroke: 'rgba(242, 48, 66, 0.84)',
            strokeWidth: 2.1,
          },
          // Golden Empty Delta Triangle right at Torcula Herophili
          {
            kind: 'path',
            d: 'M 30.8 61.5 L 28.4 67.5 L 33.2 67.5 Z',
            fill: 'rgba(20, 24, 34, 0.72)',
            stroke: '#f5cf6b',
            strokeWidth: 0.7,
          },
        ],
        hotspots: [
          {
            id: 'sss',
            num: 1,
            x: 37,
            y: 24,
            label: 'Superior Sagittal Sinus (Most Common Site ~60%)',
            shortLabel: 'SSS Clot',
            badge: 'VENOUS THROMBOSIS',
            summary: 'Hyperdense clot on NCCT ("dense triangle") and non-opacifying intraluminal filling defect on CTV/MRV obstructing cortical venous outflow.',
            isPathology: true,
          },
          {
            id: 'torcula',
            num: 2,
            x: 31,
            y: 65,
            label: 'Torcula Herophili — Empty Delta Sign',
            shortLabel: 'Empty Delta',
            badge: 'CLASSIC CTV SIGN',
            summary: 'Triangular enhancement of collateralized dural sinus walls framing a dark central non-enhancing venous thrombus on contrast CT/MRI.',
            isPathology: true,
          },
          {
            id: 'bridging',
            num: 3,
            x: 47,
            y: 31,
            label: 'Cortical Bridging Veins ("Cord Sign")',
            shortLabel: 'Cord Sign',
            badge: 'VENOUS INFARCT',
            summary: 'Venous hypertension triggers parasagittal hemorrhagic venous infarction crossing arterial boundaries — anticoagulate even when hemorrhage is present!',
            isPathology: true,
          },
          {
            id: 'transverse',
            num: 4,
            x: 44,
            y: 71,
            label: 'Transverse & Sigmoid Sinus Drainage',
            shortLabel: 'Transverse Sinus',
            badge: 'ANATOMIC PITFALL',
            summary: 'Always check both transverse sinuses and distinguish true thrombosis from congenital unilateral hypoplasia (small bony sigmoid groove).',
          },
        ],
      };
    }
  }

  /* =========================================================================
   * 2. SUPRAHYOID DEEP NECK SPACES (`headneck-spaces`) — HARNSBERGER AXIAL MAP
   * ========================================================================= */
  if (studioId === 'headneck-spaces') {
    if (typeId === 'Normal') {
      return {
        src: PLATES.neckAxial,
        title: 'Suprahyoid Deep Neck Spaces — Harnsberger Axial Compass',
        defaultMode: 'plate',
        hotspots: [
          {
            id: 'pps',
            num: 1,
            x: 40.5,
            y: 48,
            label: 'Parapharyngeal Space (PPS) Fat Triangle',
            shortLabel: 'PPS Fat Compass',
            badge: 'CENTRAL COMPASS',
            summary: 'Pure fat triangle at the center of the suprahyoid neck — every surrounding compartment pushes this fat pad in its own unique direction!',
          },
          {
            id: 'parotid',
            num: 2,
            x: 32.5,
            y: 52,
            label: 'Parotid Space & Retromandibular Vein',
            shortLabel: 'Parotid Space',
            badge: 'POSTEROLATERAL',
            summary: 'Wraps around the posterior mandibular ramus; the facial nerve runs just lateral to the blue retromandibular vein dividing superficial from deep lobe.',
          },
          {
            id: 'carotid',
            num: 3,
            x: 39.5,
            y: 55.5,
            label: 'Carotid Space (ICA · ECA · IJV · CN X)',
            shortLabel: 'Carotid Space',
            badge: 'POSTSTYLOID',
            summary: 'Posterior to the PPS fat: houses internal carotid artery, internal jugular vein, and vagus nerve — lesions here push PPS fat straight anteriorly.',
          },
          {
            id: 'masticator',
            num: 4,
            x: 36.5,
            y: 36,
            label: 'Masticator Space (Mandible + Pterygoids/Masseter)',
            shortLabel: 'Masticator Space',
            badge: 'ANTEROLATERAL',
            summary: 'Encloses the mandibular ramus and muscles of mastication — masses or odontogenic abscesses here push PPS fat posteromedially.',
          },
          {
            id: 'rps',
            num: 5,
            x: 50,
            y: 53.5,
            label: 'Retropharyngeal Space (Midline Slit)',
            shortLabel: 'Retropharyngeal',
            badge: 'DANGER HIGHWAY',
            summary: 'Thin fat slit between posterior pharynx and prevertebral longus colli muscles — infections here bow the airway forward and can track to the mediastinum.',
          },
        ],
      };
    }

    if (typeId === 'Parotid-Pleomorphic') {
      return {
        src: PLATES.neckAxial,
        title: 'Deep-Lobe Parotid Pleomorphic Adenoma — Anteromedial PPS Shift',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 35.8, cy: 50.8, rx: 3.8, ry: 3.1, rot: -24, fill: 'rgba(130, 198, 245, 0.68)', stroke: '#bce4ff', strokeWidth: 0.6 },
        ],
        vectorArrow: { x1: 35.5, y1: 51, x2: 43.2, y2: 44.2 },
        hotspots: [
          {
            id: 'parotid-mass',
            num: 1,
            x: 32.5,
            y: 52.5,
            label: 'Deep-Lobe Parotid Space Mass',
            shortLabel: 'Deep Parotid',
            badge: 'T2 LIGHT-BULB',
            summary: 'Well-circumscribed chondromyxoid tumor arising deep to the retromandibular vein — strikingly bright on T2 MRI with high ADC (> 1.5).',
            isPathology: true,
          },
          {
            id: 'tunnel',
            num: 2,
            x: 36.8,
            y: 49.5,
            label: 'Widened Stylomandibular Tunnel',
            shortLabel: 'Dumbbell Tunnel',
            badge: 'CLASSIC SIGN',
            summary: 'As the deep-lobe mass squeezes medially between posterior mandibular ramus and styloid process, it widens the tunnel into a dumbbell shape.',
            isPathology: true,
          },
          {
            id: 'pps-shift',
            num: 3,
            x: 42.0,
            y: 45.2,
            label: 'PPS Fat Pushed ANTEROMEDIALLY',
            shortLabel: 'PPS Shift',
            badge: 'HARNSBERGER RULE',
            summary: 'The golden PPS fat is displaced anteromedially with NO fat plane separating the mass from the deep parotid tissue.',
            isPathology: true,
          },
          {
            id: 'carotid-post',
            num: 4,
            x: 39.5,
            y: 57.2,
            label: 'Carotid Sheath Pushed Posteriorly',
            shortLabel: 'Carotid Intact',
            badge: 'DIFFERENTIATOR',
            summary: 'Unlike carotid space masses, a deep parotid tumor stays anterior to the carotid sheath and pushes ICA/IJV posteriorly.',
          },
        ],
      };
    }

    if (typeId === 'Carotid-Body-Tumor') {
      return {
        src: PLATES.neckAxial,
        title: 'Carotid Body Paraganglioma — Lyre Sign & Anterior PPS Shift',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 39.6, cy: 55.2, rx: 2.8, ry: 3.4, fill: 'rgba(232, 46, 62, 0.72)', stroke: '#ff969e', strokeWidth: 0.6 },
        ],
        vectorArrow: { x1: 39.8, y1: 54.5, x2: 40.6, y2: 42.5 },
        hotspots: [
          {
            id: 'cbt-lyre',
            num: 1,
            x: 40.5,
            y: 54.8,
            label: 'Carotid Bifurcation — Lyre Sign',
            shortLabel: 'Lyre Sign',
            badge: 'PATHOGNOMONIC',
            summary: 'Hypervascular glomus tumor wedged strictly inside the carotid crotch, splaying the ICA posteriorly and ECA anteriorly like a lyre.',
            isPathology: true,
          },
          {
            id: 'salt-pepper',
            num: 2,
            x: 36.2,
            y: 60.2,
            label: 'Salt-and-Pepper MRI Appearance',
            shortLabel: 'Salt & Pepper',
            badge: 'HIGH-FLOW VOIDS',
            summary: 'Serpentine dark T2 flow voids ("pepper") mixed with punctate T1-bright subacute hemorrhage ("salt") + avid early arterial enhancement.',
            isPathology: true,
          },
          {
            id: 'pps-ant',
            num: 3,
            x: 40.5,
            y: 45.5,
            label: 'PPS Fat Pushed Straight ANTERIORLY',
            shortLabel: 'PPS Anterior',
            badge: 'HARNSBERGER RULE',
            summary: 'Every poststyloid carotid space lesion pushes the golden prestyloid PPS fat straight forward toward the masticator space.',
            isPathology: true,
          },
          {
            id: 'parotid-lat',
            num: 4,
            x: 32.2,
            y: 52.0,
            label: 'Parotid Gland Pushed Laterally',
            shortLabel: 'Parotid Spared',
            badge: 'FAT PLANE INTACT',
            summary: 'A preserved plane separates the mass from the parotid gland, confirming carotid space origin (always screen for multicentric paragangliomas).',
          },
        ],
      };
    }

    if (typeId === 'Vagal-Schwannoma') {
      return {
        src: PLATES.neckAxial,
        title: 'Vagal Schwannoma — Co-Displaces ICA & ECA Anteriorly',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 38.6, cy: 56.8, rx: 2.7, ry: 3.3, fill: 'rgba(238, 152, 62, 0.74)', stroke: '#ffd296', strokeWidth: 0.6 },
        ],
        vectorArrow: { x1: 39.2, y1: 56.0, x2: 40.6, y2: 43.2 },
        hotspots: [
          {
            id: 'vagal-mass',
            num: 1,
            x: 39.5,
            y: 56.5,
            label: 'Poststyloid Vagus Nerve (CN X) Mass',
            shortLabel: 'Vagal Mass',
            badge: 'SEPARATES ICA & IJV',
            summary: 'Smooth fusiform schwannoma arising from the vagus nerve between the ICA and IJV — pushes IJV posterolaterally and arteries anteriorly.',
            isPathology: true,
          },
          {
            id: 'ica-eca-together',
            num: 2,
            x: 42.8,
            y: 52.8,
            label: 'ICA & ECA Pushed Anteriorly TOGETHER',
            shortLabel: 'No Lyre Splay',
            badge: 'VS CAROTID BODY',
            summary: 'Key differentiator from Carotid Body Tumor: a vagal schwannoma displaces BOTH ICA and ECA forward together WITHOUT splaying them apart!',
            isPathology: true,
          },
          {
            id: 'pps-ant',
            num: 3,
            x: 40.5,
            y: 45.2,
            label: 'PPS Fat Pushed Straight ANTERIORLY',
            shortLabel: 'PPS Anterior',
            badge: 'CAROTID SPACE RULE',
            summary: 'Confirms poststyloid carotid space localization; shows delayed progressive contrast enhancement without high-flow salt-and-pepper voids.',
          },
          {
            id: 'ijv-post',
            num: 4,
            x: 35.5,
            y: 60.5,
            label: 'Internal Jugular Vein Compressed Posterolaterally',
            shortLabel: 'IJV Flattened',
            badge: 'SURGICAL SIGN',
            summary: 'Separation of ICA anteromedially and IJV posterolaterally pinpoints vagal origin (whereas sympathetic chain schwannoma pushes both forward).',
          },
        ],
      };
    }

    if (typeId === 'Retropharyngeal-Abscess') {
      return {
        src: PLATES.neckAxial,
        title: 'Retropharyngeal Space Abscess — Airway & Mediastinal Emergency',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 50, cy: 53.5, rx: 5.8, ry: 2.5, fill: 'rgba(184, 206, 86, 0.56)', stroke: '#ef4b57', strokeWidth: 0.9 },
        ],
        vectorArrow: { x1: 50, y1: 53.5, x2: 50, y2: 43.5 },
        hotspots: [
          {
            id: 'rpa-slit',
            num: 1,
            x: 50,
            y: 53.5,
            label: 'Rim-Enhancing Retropharyngeal Collection',
            shortLabel: 'RPA Abscess',
            badge: 'AIRWAY EMERGENCY',
            summary: 'Oval/bowtie low-attenuation pus (10–25 HU) with a thick enhancing rim expanding the midline retropharyngeal space.',
            isPathology: true,
          },
          {
            id: 'airway-bow',
            num: 2,
            x: 50,
            y: 45.2,
            label: 'Posterior Pharyngeal Wall Bowed ANTERIORLY',
            shortLabel: 'Airway Bowed',
            badge: 'OBSTRUCTION RISK',
            summary: 'Forward bulging narrows the oropharyngeal airway; evaluate inferior extent on sagittal CT down to T4–T6 for Danger Space mediastinitis.',
            isPathology: true,
          },
          {
            id: 'longus-colli',
            num: 3,
            x: 50,
            y: 59.2,
            label: 'Prevertebral Longus Colli Stay Flat Posteriorly',
            shortLabel: 'Longus Colli Flat',
            badge: 'VS PERIVERTEBRAL',
            summary: 'Key space differentiator: a retropharyngeal abscess sits ANTERIOR to longus colli (flattening them back), whereas spondylodiscitis lifts them forward.',
          },
          {
            id: 'pps-lat',
            num: 4,
            x: 40.5,
            y: 48,
            label: 'PPS Fat Pushed Anterolaterally',
            shortLabel: 'PPS Lateral',
            badge: 'COMPARTMENT CHECK',
            summary: 'Check adjacent carotid sheaths for internal jugular vein thrombophlebitis (Lemierre syndrome) and mycotic pseudoaneurysm.',
          },
        ],
      };
    }

    if (typeId === 'Peritonsillar-Abscess') {
      return {
        src: PLATES.neckAxial,
        title: 'Peritonsillar Abscess (Quinsy) — Posterolateral PPS Shift',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 45.4, cy: 45.2, rx: 2.6, ry: 3.8, fill: 'rgba(184, 206, 86, 0.56)', stroke: '#ef4b57', strokeWidth: 0.85 },
        ],
        vectorArrow: { x1: 45.0, y1: 45.5, x2: 37.8, y2: 51.2 },
        hotspots: [
          {
            id: 'tonsil',
            num: 1,
            x: 45.2,
            y: 45,
            label: 'Palatine Tonsillar Rim-Enhancing Abscess',
            shortLabel: 'Tonsil Abscess',
            badge: 'PMS ORIGIN',
            summary: 'Unilateral liquefied pus collection centered in the right palatine tonsil (Pharyngeal Mucosal Space) with thick enhancing wall.',
            isPathology: true,
          },
          {
            id: 'airway-dev',
            num: 2,
            x: 50.5,
            y: 45.5,
            label: 'Medial Bulge & Contralateral Uvular Deviation',
            shortLabel: 'Airway Shift',
            badge: 'CLINICAL HALLMARK',
            summary: 'Asymmetric mucosal swelling pushes the uvula toward the normal left side and narrows the oropharynx.',
            isPathology: true,
          },
          {
            id: 'pps-postlat',
            num: 3,
            x: 40.2,
            y: 49.0,
            label: 'PPS Fat Pushed POSTEROLATERALLY',
            shortLabel: 'PPS Shift',
            badge: 'HARNSBERGER RULE',
            summary: 'Medial Pharyngeal Mucosal Space lesions push the golden PPS fat posterolaterally — always check if pus breaches into the PPS.',
            isPathology: true,
          },
          {
            id: 'ica-safety',
            num: 4,
            x: 40.5,
            y: 55.8,
            label: 'Distance to Internal Carotid Artery',
            shortLabel: 'ICA Safety Check',
            badge: 'ENT CHECKLIST',
            summary: 'Measure exact millimeters from the posterior abscess wall to the ICA (watch for aberrant medialized retropharyngeal ICA before drainage!).',
          },
        ],
      };
    }

    if (typeId === 'Masticator-Sarcoma') {
      return {
        src: PLATES.neckAxial,
        title: 'Masticator Space Mass — Posteromedial PPS Shift',
        defaultMode: 'plate',
        overlays: [
          { kind: 'ellipse', cx: 36.5, cy: 36.5, rx: 4.0, ry: 5.5, rot: 26, fill: 'rgba(226, 48, 76, 0.56)', stroke: '#ff96a8', strokeWidth: 0.6 },
        ],
        vectorArrow: { x1: 36.2, y1: 37.5, x2: 43.2, y2: 50.2 },
        hotspots: [
          {
            id: 'masticator-ramus',
            num: 1,
            x: 36.5,
            y: 35.5,
            label: 'Mandibular Ramus & Pterygoid Sling',
            shortLabel: 'Masticator Mass',
            badge: 'BONE DESTRUCTION',
            summary: 'Aggressive sarcoma or odontogenic phlegmon centered on the mandibular ramus, masseter, and medial pterygoid with cortical erosion.',
            isPathology: true,
          },
          {
            id: 'pps-postmed',
            num: 2,
            x: 40.8,
            y: 48.5,
            label: 'PPS Fat Pushed POSTEROMEDIALLY',
            shortLabel: 'PPS Shift',
            badge: 'HARNSBERGER RULE',
            summary: 'Anterolateral Masticator Space masses classically drive the golden PPS fat triangle posteromedially toward the carotid sheath.',
            isPathology: true,
          },
          {
            id: 'v3-spread',
            num: 3,
            x: 39.2,
            y: 41.5,
            label: 'V3 Perineural Spread Corridor (Foramen Ovale)',
            shortLabel: 'V3 Nerve Check',
            badge: 'CRITICAL STAGING',
            summary: 'Trace the mandibular nerve (CN V3) superiorly through Foramen Ovale into Meckel cave on coronal post-contrast T1 MRI.',
          },
          {
            id: 'parotid-post',
            num: 4,
            x: 32.5,
            y: 52.5,
            label: 'Parotid Gland Preserved Posteriorly',
            shortLabel: 'Parotid Plane',
            badge: 'COMPARTMENT CHECK',
            summary: 'Confirm whether masseteric/ramus tumor extends posteriorly into the adjacent parotid gland.',
          },
        ],
      };
    }
  }

  /* =========================================================================
   * 3. REAL-BRAIN NEUROLOGY STUDIOS (`neuro-dementia`, `neuro-leukodystrophy`, `neuro-hiv-cns`)
   * ========================================================================= */
  if (studioId === 'neuro-dementia' || studioId === 'neuro-leukodystrophy' || studioId === 'neuro-hiv-cns') {
    const useAxial =
      typeId === 'Toxoplasmosis' ||
      typeId === 'Cryptococcus' ||
      typeId === 'PML' ||
      typeId === 'HIV-Enceph' ||
      typeId === 'CJD';

    if (useAxial) {
      const axialOverlays: AtlasPlateOverlay[] =
        typeId === 'Toxoplasmosis'
          ? [
              { kind: 'ellipse', cx: 42.5, cy: 45, rx: 2.8, ry: 3.8, fill: 'rgba(24, 18, 28, 0.55)', stroke: '#ff4858', strokeWidth: 0.9 },
              { kind: 'ellipse', cx: 43.8, cy: 42.8, rx: 0.85, ry: 1.0, fill: '#f5cb68' },
              { kind: 'ellipse', cx: 57.5, cy: 45, rx: 2.2, ry: 3.0, fill: 'rgba(24, 18, 28, 0.55)', stroke: '#ff4858', strokeWidth: 0.8 },
            ]
          : typeId === 'Cryptococcus'
            ? [
                { kind: 'ellipse', cx: 41.5, cy: 43.5, rx: 1.2, ry: 1.5, fill: 'rgba(86, 206, 240, 0.72)', stroke: '#bceeff', strokeWidth: 0.35 },
                { kind: 'ellipse', cx: 43.4, cy: 45.8, rx: 1.1, ry: 1.4, fill: 'rgba(86, 206, 240, 0.72)', stroke: '#bceeff', strokeWidth: 0.35 },
                { kind: 'ellipse', cx: 41.6, cy: 47.4, rx: 1.0, ry: 1.3, fill: 'rgba(86, 206, 240, 0.72)', stroke: '#bceeff', strokeWidth: 0.35 },
                { kind: 'ellipse', cx: 58.2, cy: 44.5, rx: 1.1, ry: 1.4, fill: 'rgba(86, 206, 240, 0.72)', stroke: '#bceeff', strokeWidth: 0.35 },
              ]
            : typeId === 'PML'
              ? [
                  {
                    kind: 'path',
                    d: 'M 33 58 C 31.5 67, 36.5 78, 42.5 76 C 40.5 68, 38.5 61, 33 58 Z',
                    fill: 'rgba(238, 134, 68, 0.52)',
                    stroke: '#ffba82',
                    strokeWidth: 0.55,
                  },
                ]
              : typeId === 'HIV-Enceph'
                ? [
                    { kind: 'ellipse', cx: 44.0, cy: 36.0, rx: 3.2, ry: 7.5, fill: 'rgba(92, 174, 230, 0.38)', stroke: '#9cd8ff', strokeWidth: 0.45, dash: '1.2 0.8' },
                    { kind: 'ellipse', cx: 56.0, cy: 36.0, rx: 3.2, ry: 7.5, fill: 'rgba(92, 174, 230, 0.38)', stroke: '#9cd8ff', strokeWidth: 0.45, dash: '1.2 0.8' },
                  ]
                : [
                    // CJD cortical ribboning
                    { kind: 'path', d: 'M 34 25 C 30.5 34, 30.5 46, 33 55', fill: 'none', stroke: '#ff4b5e', strokeWidth: 1.3 },
                    { kind: 'ellipse', cx: 46.2, cy: 52.8, rx: 2.0, ry: 4.2, fill: 'rgba(255, 75, 94, 0.46)' },
                  ];

      return {
        src: PLATES.axialBrain,
        title: 'Internal Brain Compartments — Axial MRI Landmark Guide',
        defaultMode: 'plate',
        hide3DToggle: true,
        overlays: axialOverlays,
        hotspots: [
          {
            id: 'bg-zone',
            num: 1,
            x: 42.5,
            y: 45,
            label: 'Basal Ganglia (Caudate & Lentiform)',
            shortLabel: 'Basal Ganglia',
            badge: typeId === 'Toxoplasmosis' || typeId === 'Cryptococcus' ? 'PRIMARY TARGET' : 'DEEP GRAY',
            summary:
              typeId === 'Toxoplasmosis'
                ? 'Classic site for multiple ring-enhancing lesions with eccentric target nodules and low rCBV perfusion.'
                : typeId === 'Cryptococcus'
                  ? 'Dilated perivascular Virchow-Robin spaces fill with gelatinous "soap-bubble" pseudocysts showing minimal enhancement.'
                  : 'Key deep gray nuclei routinely scored for symmetric restricted diffusion (CJD) or metabolic signal changes.',
            isPathology: typeId === 'Toxoplasmosis' || typeId === 'Cryptococcus' || typeId === 'CJD',
          },
          {
            id: 'cortex-ribbon',
            num: 2,
            x: 34.5,
            y: 34,
            label: 'Cortical Ribbon & Subcortical U-Fibers',
            shortLabel: 'Cortex / U-Fibers',
            badge: typeId === 'PML' || typeId === 'CJD' ? 'KEY SIGN' : 'U-FIBER CHECK',
            summary:
              typeId === 'PML'
                ? 'Asymmetric T1-dark demyelination hugs subcortical U-fibers cleanly with ZERO mass effect and ZERO enhancement.'
                : typeId === 'CJD'
                  ? 'Bright asymmetric DWI cortical ribboning (hockey-stick / pulvinar + frontal-parietal cortex) with dark ADC.'
                  : 'In HIV encephalopathy, symmetric hazy periventricular white matter strictly SPARES these outer subcortical U-fibers.',
            isPathology: typeId === 'PML' || typeId === 'CJD',
          },
          {
            id: 'perivent-wm',
            num: 3,
            x: 43.2,
            y: 33.5,
            label: 'Periventricular White Matter',
            shortLabel: 'Periventricular WM',
            badge: typeId === 'HIV-Enceph' ? 'PRIMARY SITE' : 'WHITE MATTER',
            summary:
              typeId === 'HIV-Enceph'
                ? 'Symmetric confluent T2/FLAIR hyperintensity surrounding both lateral ventricles with diffuse atrophy and T1 isointensity.'
                : 'Evaluate confluence, mass effect, and callosal extension across the midline.',
            isPathology: typeId === 'HIV-Enceph',
          },
          {
            id: 'splenium',
            num: 4,
            x: 50,
            y: 62,
            label: 'Corpus Callosum & Ventricles',
            shortLabel: 'Callosum',
            badge: 'MIDLINE BRIDGE',
            summary: 'Check for midline-crossing butterfly lesions (PCNSL/GBM), ventricular enlargement, and subependymal spread.',
          },
        ],
      };
    }

    const deepOverlays: AtlasPlateOverlay[] =
      typeId === 'Alzheimer'
        ? [{ kind: 'ellipse', cx: 56, cy: 61, rx: 4.2, ry: 3.4, rot: -24, fill: 'rgba(235, 62, 78, 0.50)', stroke: '#ff8a94', strokeWidth: 0.6 }]
        : typeId === 'NPH'
          ? [{ kind: 'ellipse', cx: 52, cy: 38, rx: 9.5, ry: 6.2, fill: 'rgba(56, 189, 248, 0.34)', stroke: '#7dd3fc', strokeWidth: 0.6, dash: '1.4 0.9' }]
          : typeId === 'PCNSL'
            ? [{ kind: 'ellipse', cx: 50, cy: 36, rx: 5.5, ry: 4.0, fill: 'rgba(226, 48, 68, 0.62)', stroke: '#ff8e9a', strokeWidth: 0.6 }]
            : typeId === 'PSP' || typeId === 'MSA' || typeId === 'CNS-TB'
              ? [{ kind: 'ellipse', cx: 51, cy: 70, rx: 4.0, ry: 6.5, fill: 'rgba(238, 124, 62, 0.52)', stroke: '#ffc08a', strokeWidth: 0.6 }]
              : studioId === 'neuro-leukodystrophy'
                ? [{ kind: 'ellipse', cx: 64, cy: 40, rx: 7.5, ry: 11.5, fill: 'rgba(232, 146, 72, 0.34)', stroke: '#ffca8a', strokeWidth: 0.55, dash: '1.4 0.9' }]
                : [];

    return {
      src: PLATES.deepBrain,
      title: 'Deep Brain Dissection — Hippocampus, Ventricles & Brainstem',
      defaultMode: 'plate',
      hide3DToggle: true,
      overlays: deepOverlays.length > 0 ? deepOverlays : undefined,
      hotspots: [
        {
          id: 'hipp',
          num: 1,
          x: 56,
          y: 61,
          label: 'Hippocampus & Medial Temporal Lobe',
          shortLabel: 'Hippocampus',
          badge: typeId === 'Alzheimer' ? 'SCHELTENS MTA 3–4' : 'LIMBIC CORE',
          summary:
            typeId === 'Alzheimer'
              ? 'Disproportionate hippocampal volume loss with widened choroidal fissure and temporal horn drives Scheltens MTA grading.'
              : 'Curved medial temporal arch sitting along the floor of the temporal horn of the lateral ventricle.',
          isPathology: typeId === 'Alzheimer',
        },
        {
          id: 'vent',
          num: 2,
          x: 52,
          y: 37,
          label: 'Lateral Ventricles & Callosal Arch',
          shortLabel: 'Ventricles',
          badge: typeId === 'NPH' || typeId === 'PCNSL' ? 'PRIMARY TARGET' : 'CSF SYSTEM',
          summary:
            typeId === 'NPH'
              ? 'Ventriculomegaly (Evans index > 0.30) with acute callosal angle (< 90°) and disproportionately enlarged Sylvian fissures (DESH).'
              : typeId === 'PCNSL'
                ? 'Solitary homogeneously enhancing hypercellular butterfly mass crossing the corpus callosum with dark ADC — hold steroids before biopsy!'
                : 'C-shaped CSF cavities arching around the caudate nucleus and paired thalami.',
          isPathology: typeId === 'NPH' || typeId === 'PCNSL',
        },
        {
          id: 'brainstem',
          num: 3,
          x: 51,
          y: 71,
          label: 'Midbrain Tegmentum & Pons',
          shortLabel: 'Midbrain · Pons',
          badge: typeId === 'PSP' || typeId === 'MSA' || typeId === 'CNS-TB' ? 'KEY SIGN' : 'BRAINSTEM',
          summary:
            typeId === 'PSP'
              ? 'Selective midbrain tegmental atrophy creates the classic sagittal Hummingbird Sign (preserved pons belly, MRPI > 13.5).'
              : typeId === 'MSA'
                ? 'Pontocerebellar fiber degeneration creates the axial Hot Cross Bun sign with middle cerebellar peduncle T2 hyperintensity.'
                : typeId === 'CNS-TB'
                  ? 'Thick basal cistern leptomeningeal exudate coats the interpeduncular/suprasellar cisterns, driving hydrocephalus and basal ganglia infarcts.'
                  : 'Compare midbrain-to-pons ratio on mid-sagittal T1 and inspect basal cistern patency.',
          isPathology: typeId === 'PSP' || typeId === 'MSA' || typeId === 'CNS-TB' || typeId === 'ADLD',
        },
        {
          id: 'deep-wm',
          num: 4,
          x: 64,
          y: 38,
          label: 'Deep Cerebral White Matter & Corona Radiata',
          shortLabel: 'Deep White Matter',
          badge: studioId === 'neuro-leukodystrophy' ? 'LEUKODYSTROPHY ZONE' : 'TRACTS',
          summary:
            studioId === 'neuro-leukodystrophy'
              ? 'Map exact lobar predominance (posterior splenium in X-ALD, frontal in Alexander, tigroid periventricular stripes in MLD) and U-fiber sparing.'
              : 'Myelinated projection fibers fanning between cortex, internal capsule, and brainstem.',
          isPathology: studioId === 'neuro-leukodystrophy',
        },
      ],
    };
  }

  return null;
}
