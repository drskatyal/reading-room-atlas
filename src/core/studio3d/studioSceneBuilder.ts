import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { buildAortaPartSpecs } from './aortaAnatomySculptor';
import { buildBrainInteriorLesions, type BrainLandmarks } from './brainPathologySculptor';
import {
  carveOrganicPlateauCrater,
  shadeFractureLineOnBone,
  sliceOrganicFractureSurface,
} from './csgFractureEngine';
import { buildHipFaiPartSpecs, type SculptedPartSpec } from './hipAnatomySculptor';
import { buildLiverPartSpecs } from './liverAnatomySculptor';
import { buildMeniscusPartSpecs } from './meniscusAnatomySculptor';
import { buildNeckPartSpecs, NECK_MM_PER_UNIT } from './neckAnatomySculptor';
import { buildPelvisPartSpecs, PELVIS_MM_PER_UNIT } from './pelvisAnatomySculptor';
import { buildRenalPartSpecs } from './renalAnatomySculptor';
import {
  buildAnatomicalIghlPouch,
  buildBhaglBoneFleck,
  buildBicepsAnchor,
  buildCordMghl,
  buildFlushLabrumArc,
  buildGlenoidHyalineCartilage,
  buildHumeralHeadCartilageCap,
  buildPeriostealSleeve,
  buildPosteriorPeriostealSleeve,
  buildSculptedGlenoidVault,
  buildSculptedProximalHumerus,
  buildSplitBicepsLeaflets,
  carveGlenoidRimWedge,
  carveSculptedHillSachs,
  shadeBonePathologyZone,
} from './shoulderAnatomySculptor';
import { buildSpinePartSpecs } from './spineAnatomySculptor';
import { buildDeepBrainNucleiSpecs, buildStrokePartSpecs, STROKE_MM_PER_UNIT } from './strokeAnatomySculptor';
import { createDarkroomContactShadow, ensureGeometryBvh } from './studioRenderer';
import { buildWristPartSpecs } from './wristAnatomySculptor';
import {
  createCancellousInteriorMaterial,
  createComputedRadiographMaterial,
  createCorticalBoneMaterial,
  createGhostedNeighborMaterial,
  createGlassBrainMaterial,
} from './xrayShader';

export type StudioKind =
  | 'schatzker'
  | 'weber-ankle'
  | 'shoulder-instability'
  | 'hip-fai'
  | 'knee-meniscus'
  | 'wrist-tfcc'
  | 'lumbar-spine'
  | 'pelvis-acetabulum'
  | 'aortic-vascular'
  | 'renal-bosniak'
  | 'liver-lirads'
  | 'headneck-spaces'
  | 'neuro-dementia'
  | 'neuro-leukodystrophy'
  | 'neuro-hiv-cns'
  | 'neuro-vascular';

export type AnatomicalGroup = 'glenoid' | 'humerus' | 'primary' | 'secondary';
export type AnatomicalFocus = 'together' | AnatomicalGroup;
export type BrainInteriorMode = 'open' | 'full' | 'peel' | 'deep' | 'willis' | 'axial' | 'coronal' | 'glass';

export interface Studio3DPart {
  id: string;
  label: string;
  pinSublabel?: string;
  group: THREE.Group;
  basePos: THREE.Vector3;
  displacedPos: THREE.Vector3;
  displacedRot: THREE.Euler;
  displacedScale: THREE.Vector3;
  explodePos: THREE.Vector3;
  pinLocalPos: THREE.Vector3;
  colorHex: string;
  defaultColorHex: string;
  isNeighbor?: boolean;
  isPathologyAccent?: boolean;
  isGlassCortex?: boolean;
  isCutoutFragment?: boolean;
  anatomicalGroup?: AnatomicalGroup;
  brainLayer?: 'right-shell' | 'left-shell' | 'deep-core' | 'lesion';
  baseOpacity?: number;
  corticalMeshes: THREE.Mesh[];
  cancellousMeshes: THREE.Mesh[];
}

export interface BuiltStudioScene {
  root: THREE.Group;
  parts: Studio3DPart[];
  boundingRadius: number;
  center: THREE.Vector3;
  mmPerUnit: number;
  dispose: () => void;
}

const gltfCache = new Map<string, Promise<THREE.Group>>();

function loadCachedGlb(url: string): Promise<THREE.Group> {
  const existing = gltfCache.get(url);
  if (existing) return existing;
  const p = new Promise<THREE.Group>((resolve, reject) => {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('/draco/');
    loader.setDRACOLoader(draco);
    loader.load(
      url,
      (gltf) => {
        draco.dispose();
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        draco.dispose();
        reject(err);
      }
    );
  });
  gltfCache.set(url, p);
  return p;
}

function extractNamedGeometry(
  scene: THREE.Group,
  match: (name: string) => boolean
): THREE.BufferGeometry | null {
  scene.updateMatrixWorld(true);
  let found: THREE.BufferGeometry | null = null;
  scene.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Mesh).isMesh && match(obj.name)) {
      const m = obj as THREE.Mesh;
      const g = m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      g.computeVertexNormals();
      found = g;
    }
  });
  return found;
}

function mergeGeometriesSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonEmpty = geos.filter((g) => g.getAttribute('position')?.count > 0);
  if (nonEmpty.length === 0) return new THREE.BufferGeometry();
  if (nonEmpty.length === 1) return nonEmpty[0];

  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];
  let hasUv = true;

  for (const raw of nonEmpty) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    if (!uv) hasUv = false;
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      else normAll.push(0, 1, 0);
      if (uv) uvAll.push(uv.getX(i), uv.getY(i));
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  if (hasUv && uvAll.length === (posAll.length / 3) * 2) {
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  }
  return out;
}

function makePart(
  id: string,
  label: string,
  corticalGeo: THREE.BufferGeometry,
  cancellousGeo: THREE.BufferGeometry | null,
  opts: {
    colorHex: string;
    defaultColorHex?: string;
    displacedPos?: [number, number, number];
    displacedRot?: [number, number, number];
    displacedScale?: [number, number, number];
    explodePos?: [number, number, number];
    pinSublabel?: string;
    isNeighbor?: boolean;
    isPathologyAccent?: boolean;
    isGlassCortex?: boolean;
    isCutoutFragment?: boolean;
    anatomicalGroup?: AnatomicalGroup;
    brainLayer?: 'right-shell' | 'left-shell' | 'deep-core' | 'lesion';
    opacity?: number;
  }
): Studio3DPart {
  const group = new THREE.Group();
  group.name = id;

  corticalGeo.computeBoundingBox();
  const center = new THREE.Vector3();
  corticalGeo.boundingBox?.getCenter(center);

  corticalGeo.translate(-center.x, -center.y, -center.z);
  if (cancellousGeo && cancellousGeo.getAttribute('position')?.count) {
    cancellousGeo.translate(-center.x, -center.y, -center.z);
  }
  group.position.copy(center);

  const hasVCol = Boolean(corticalGeo.getAttribute('color'));
  const defaultHex = opts.defaultColorHex ?? (opts.isNeighbor ? '#224278' : '#ede5d6');
  const mat = opts.isNeighbor
    ? createGhostedNeighborMaterial()
    : opts.isGlassCortex || opts.opacity !== undefined
      ? createGlassBrainMaterial(opts.colorHex, opts.opacity ?? 0.22)
      : createCorticalBoneMaterial(defaultHex, hasVCol);
  if (opts.brainLayer === 'right-shell' || opts.brainLayer === 'left-shell') {
    mat.side = THREE.DoubleSide;
  }

  const cMesh = new THREE.Mesh(corticalGeo, mat);
  ensureGeometryBvh(corticalGeo);
  cMesh.userData.partId = id;
  cMesh.userData.hasVertexColors = hasVCol;
  cMesh.castShadow = !opts.isNeighbor && !opts.isGlassCortex;
  cMesh.receiveShadow = !opts.isNeighbor && !opts.isGlassCortex;
  group.add(cMesh);

  const cancellousMeshes: THREE.Mesh[] = [];
  if (cancellousGeo && cancellousGeo.getAttribute('position')?.count) {
    ensureGeometryBvh(cancellousGeo);
    const capMesh = new THREE.Mesh(cancellousGeo, createCancellousInteriorMaterial());
    capMesh.userData.partId = id;
    group.add(capMesh);
    cancellousMeshes.push(capMesh);
  }

  return {
    id,
    label,
    pinSublabel: opts.pinSublabel,
    group,
    basePos: center.clone(),
    displacedPos: center.clone().add(new THREE.Vector3(...(opts.displacedPos ?? [0, 0, 0]))),
    displacedRot: new THREE.Euler(...(opts.displacedRot ?? [0, 0, 0])),
    displacedScale: new THREE.Vector3(...(opts.displacedScale ?? [1, 1, 1])),
    explodePos: new THREE.Vector3(...(opts.explodePos ?? [0, 0, 0])),
    pinLocalPos: new THREE.Vector3(0, 0.08, 0.22),
    colorHex: opts.colorHex,
    defaultColorHex: defaultHex,
    isNeighbor: opts.isNeighbor,
    isPathologyAccent: opts.isPathologyAccent,
    isGlassCortex: opts.isGlassCortex,
    isCutoutFragment: opts.isCutoutFragment,
    anatomicalGroup: opts.anatomicalGroup,
    brainLayer: opts.brainLayer,
    baseOpacity: opts.opacity,
    corticalMeshes: [cMesh],
    cancellousMeshes,
  };
}

/* ============================================================================
 * 1. SCHATZKER I–VI 3D TIBIAL PLATEAU (100% REAL SLICED TIBIA + CARVED PLUG!)
 * ============================================================================ */
async function buildSchatzkerScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/knee-invivo-3t.glb');

  const rawTibia = extractNamedGeometry(glb, (n) => /^tibia$/i.test(n));
  const rawFemur = extractNamedGeometry(glb, (n) => /^femur$/i.test(n));
  const rawFibula = extractNamedGeometry(glb, (n) => /^fibula$/i.test(n));

  const refBox = new THREE.Box3();
  if (rawTibia) {
    rawTibia.computeBoundingBox();
    refBox.copy(rawTibia.boundingBox!);
  }
  const tibCenter = new THREE.Vector3();
  const tibSize = new THREE.Vector3();
  refBox.getCenter(tibCenter);
  refBox.getSize(tibSize);
  const scale = tibSize.y > 0.01 ? 3.2 / tibSize.y : 1;

  const prep = (g: THREE.BufferGeometry | null) => {
    if (!g) return null;
    g.translate(-tibCenter.x, -tibCenter.y - tibSize.y * 0.1, -tibCenter.z);
    g.scale(scale, scale, scale);
    g.computeBoundingBox();
    return g;
  };

  const tibia = prep(rawTibia);
  const femur = prep(rawFemur);
  const fibula = prep(rawFibula);

  let latSign = -1;
  if (fibula?.boundingBox) {
    const fc = new THREE.Vector3();
    fibula.boundingBox.getCenter(fc);
    latSign = fc.x >= 0 ? 1 : -1;
  }

  if (femur) {
    const p = makePart('femur', 'Distal femur', femur, null, {
      colorHex: '#224278',
      isNeighbor: true,
      explodePos: [0, 0.55, 0],
    });
    parts.push(p);
    root.add(p.group);
  }
  if (fibula) {
    const p = makePart('fibula', 'Fibula', fibula, null, {
      colorHex: '#224278',
      isNeighbor: true,
      explodePos: [latSign * 0.45, 0, 0],
    });
    parts.push(p);
    root.add(p.group);
  }

  let mmPerUnit = 38.5;
  if (tibia && tibia.boundingBox) {
    const tb = tibia.boundingBox;
    const topY = tb.max.y;
    const midY = (tb.max.y + tb.min.y) * 0.5;
    const wX = tb.max.x - tb.min.x;
    if (wX > 0.1) mmPerUnit = 75.0 / wX;

    if (typeId === 'I') {
      const pNorm = new THREE.Vector3(latSign * 0.92, 0.38, 0.04);
      const pPt = new THREE.Vector3(latSign * wX * 0.17, topY - 0.55, 0);
      const cut = sliceOrganicFractureSurface(tibia, pNorm, pPt, 0.022);
      shadeFractureLineOnBone(cut.negativeCortical, pNorm, pPt, 0.28);
      shadeFractureLineOnBone(cut.positiveCortical, pNorm, pPt, 0.28);
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, { colorHex: '#e2dacb' });
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.42, -0.06, 0.06],
        displacedRot: [0, 0, latSign * -0.14],
        explodePos: [latSign * 0.78, 0.18, 0.08],
        isCutoutFragment: true,
      });
      parts.push(mainP, wedgeP);
      root.add(mainP.group, wedgeP.group);
    } else if (typeId === 'II') {
      // Organic CSG lateral split wedge + organic concave depressed articular crater!
      const pNorm = new THREE.Vector3(latSign * 0.91, 0.41, 0.04);
      const pPt = new THREE.Vector3(latSign * wX * 0.25, topY - 0.52, 0);
      const cutWedge = sliceOrganicFractureSurface(tibia, pNorm, pPt, 0.022);
      const carved = carveOrganicPlateauCrater(cutWedge.negativeCortical, latSign, tb, false);
      const craterCenter = new THREE.Vector3(latSign * wX * 0.20, topY - 0.12, (tb.max.z - tb.min.z) * 0.05);
      shadeFractureLineOnBone(carved.hostCortical, pNorm, pPt, 0.26);
      shadeBonePathologyZone(carved.hostCortical, craterCenter, 0.45, '#b8424c', 0.55);
      shadeFractureLineOnBone(cutWedge.positiveCortical, pNorm, pPt, 0.28);
      shadeBonePathologyZone(carved.plugCortical, craterCenter, 0.42, '#b8424c', 0.52);

      const mainP = makePart(
        'tibia-shaft',
        'Tibia',
        carved.hostCortical,
        mergeGeometriesSimple([cutWedge.negativeCap, carved.hostCancellous]),
        { colorHex: '#e2dacb' }
      );
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cutWedge.positiveCortical, cutWedge.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.44, -0.08, 0.06],
        displacedRot: [0, 0, latSign * -0.14],
        explodePos: [latSign * 0.82, 0.16, 0.08],
        isCutoutFragment: true,
      });
      const plugP = makePart('depressed-plug', 'Depressed joint surface', carved.plugCortical, carved.plugCancellous, {
        colorHex: '#d4a373',
        defaultColorHex: '#ede5d6',
        displacedPos: [latSign * 0.04, -0.26, 0.02],
        displacedRot: [0.05, 0, latSign * -0.09],
        explodePos: [latSign * 0.14, 0.64, 0.06],
        pinSublabel: 'Depressed 6–8 mm',
        isCutoutFragment: true,
      });
      parts.push(mainP, wedgeP, plugP);
      root.add(mainP.group, wedgeP.group, plugP.group);
    } else if (typeId === 'III') {
      // Pure central organic CSG depression crater preserving an intact outer lateral cortical rim
      const carved = carveOrganicPlateauCrater(tibia, latSign, tb, true);
      const craterCenter = new THREE.Vector3(latSign * wX * 0.22, topY - 0.12, (tb.max.z - tb.min.z) * 0.05);
      shadeBonePathologyZone(carved.hostCortical, craterCenter, 0.44, '#b8424c', 0.58);
      shadeBonePathologyZone(carved.plugCortical, craterCenter, 0.4, '#b8424c', 0.52);

      const mainP = makePart('tibia-shaft', 'Tibia (intact rim)', carved.hostCortical, carved.hostCancellous, {
        colorHex: '#e2dacb',
      });
      const plugP = makePart('depressed-plug', 'Depressed joint surface', carved.plugCortical, carved.plugCancellous, {
        colorHex: '#d4a373',
        defaultColorHex: '#ede5d6',
        displacedPos: [0, -0.25, 0],
        explodePos: [0, 0.64, 0.04],
        pinSublabel: 'Depressed 5–6 mm',
        isCutoutFragment: true,
      });
      parts.push(mainP, plugP);
      root.add(mainP.group, plugP.group);
    } else if (typeId === 'IV') {
      const medSign = -latSign;
      const pNorm = new THREE.Vector3(medSign * 0.88, 0.48, -0.04);
      const pPt = new THREE.Vector3(medSign * wX * 0.08, topY - 0.62, 0);
      const cut = sliceOrganicFractureSurface(tibia, pNorm, pPt, 0.024);
      shadeFractureLineOnBone(cut.negativeCortical, pNorm, pPt, 0.28);
      shadeFractureLineOnBone(cut.positiveCortical, pNorm, pPt, 0.28);
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, { colorHex: '#e2dacb' });
      const medP = makePart('medial-condyle', 'Medial condyle', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.42, -0.18, -0.04],
        displacedRot: [0, 0, medSign * -0.14],
        explodePos: [medSign * 0.78, 0.2, -0.05],
        isCutoutFragment: true,
      });
      parts.push(mainP, medP);
      root.add(mainP.group, medP.group);
    } else if (typeId === 'V') {
      const medSign = -latSign;
      const latNorm = new THREE.Vector3(latSign * 0.9, 0.44, 0.04);
      const latPt = new THREE.Vector3(latSign * wX * 0.16, topY - 0.56, 0);
      const medNorm = new THREE.Vector3(medSign * 0.9, 0.44, -0.04);
      const medPt = new THREE.Vector3(medSign * wX * 0.14, topY - 0.58, 0);
      const cutLat = sliceOrganicFractureSurface(tibia, latNorm, latPt, 0.022);
      const cutMed = sliceOrganicFractureSurface(cutLat.negativeCortical, medNorm, medPt, 0.022);
      shadeFractureLineOnBone(cutMed.negativeCortical, latNorm, latPt, 0.25);
      shadeFractureLineOnBone(cutMed.negativeCortical, medNorm, medPt, 0.25);
      shadeFractureLineOnBone(cutLat.positiveCortical, latNorm, latPt, 0.28);
      shadeFractureLineOnBone(cutMed.positiveCortical, medNorm, medPt, 0.28);

      const shaftP = makePart(
        'shaft-eminence',
        'Shaft and eminence',
        cutMed.negativeCortical,
        mergeGeometriesSimple([cutLat.negativeCap, cutMed.negativeCap]),
        { colorHex: '#e2dacb' }
      );
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.38, -0.12, 0.04],
        displacedRot: [0, 0, latSign * -0.12],
        explodePos: [latSign * 0.8, 0.22, 0.06],
        isCutoutFragment: true,
      });
      const medP = makePart('medial-condyle', 'Medial condyle', cutMed.positiveCortical, cutMed.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.38, -0.13, -0.04],
        displacedRot: [0, 0, medSign * -0.12],
        explodePos: [medSign * 0.8, 0.22, -0.06],
        isCutoutFragment: true,
      });
      parts.push(shaftP, latP, medP);
      root.add(shaftP.group, latP.group, medP.group);
    } else {
      const medSign = -latSign;
      const metaNorm = new THREE.Vector3(0.08, 0.99, 0.04);
      const metaPt = new THREE.Vector3(0, midY + 0.18, 0);
      const latNorm = new THREE.Vector3(latSign * 0.98, 0.16, 0.03);
      const latPt = new THREE.Vector3(latSign * wX * 0.1, topY - 0.45, 0);
      const cutMeta = sliceOrganicFractureSurface(tibia, metaNorm, metaPt, 0.026);
      const cutLat = sliceOrganicFractureSurface(cutMeta.positiveCortical, latNorm, latPt, 0.022);
      shadeFractureLineOnBone(cutMeta.negativeCortical, metaNorm, metaPt, 0.28);
      shadeFractureLineOnBone(cutLat.positiveCortical, metaNorm, metaPt, 0.26);
      shadeFractureLineOnBone(cutLat.positiveCortical, latNorm, latPt, 0.24);
      shadeFractureLineOnBone(cutLat.negativeCortical, metaNorm, metaPt, 0.26);
      shadeFractureLineOnBone(cutLat.negativeCortical, latNorm, latPt, 0.24);

      const shaftP = makePart('shaft', 'Tibial shaft', cutMeta.negativeCortical, cutMeta.negativeCap, {
        colorHex: '#e2dacb',
        displacedPos: [0, -0.32, 0],
        explodePos: [0, -0.62, 0],
        isCutoutFragment: true,
      });
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.36, 0.12, 0.04],
        displacedRot: [0, 0, latSign * -0.11],
        explodePos: [latSign * 0.84, 0.34, 0.06],
        isCutoutFragment: true,
      });
      const medP = makePart(
        'medial-condyle',
        'Medial condyle',
        cutLat.negativeCortical,
        mergeGeometriesSimple([cutMeta.positiveCap, cutLat.negativeCap]),
        {
          colorHex: '#d4a373',
          displacedPos: [medSign * 0.32, 0.1, -0.04],
          displacedRot: [0, 0, medSign * -0.1],
          explodePos: [medSign * 0.84, 0.32, -0.06],
          isCutoutFragment: true,
        }
      );
      parts.push(shaftP, latP, medP);
      root.add(shaftP.group, latP.group, medP.group);
    }
  }

  return finalizeScene(root, parts, mmPerUnit);
}

/* ============================================================================
 * 2. DANIS-WEBER ANKLE (100% REAL FIBULA, TIBIA, TALUS & REAL AITFL MESH!)
 * ============================================================================ */
async function buildWeberAnkleScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/ankle-3t.glb');

  const rawFib = extractNamedGeometry(glb, (n) => /^fibula$/i.test(n));
  const rawTib = extractNamedGeometry(glb, (n) => /^tibia$/i.test(n));
  const rawTal = extractNamedGeometry(glb, (n) => /^talus$/i.test(n));
  const rawAitfl = extractNamedGeometry(glb, (n) => /^aitfl$/i.test(n));
  const rawDeltoid = extractNamedGeometry(glb, (n) => /^deltoidligament$/i.test(n));

  const refBox = new THREE.Box3();
  if (rawTib) {
    rawTib.computeBoundingBox();
    refBox.copy(rawTib.boundingBox!);
  }
  const c = new THREE.Vector3();
  const sz = new THREE.Vector3();
  refBox.getCenter(c);
  refBox.getSize(sz);
  const scale = sz.y > 0.01 ? 3.0 / sz.y : 1;

  const prep = (g: THREE.BufferGeometry | null) => {
    if (!g) return null;
    g.translate(-c.x, -c.y, -c.z);
    g.scale(scale, scale, scale);
    g.computeBoundingBox();
    return g;
  };

  const fib = prep(rawFib);
  const tib = prep(rawTib);
  const tal = prep(rawTal);
  const aitfl = prep(rawAitfl);
  const deltoid = prep(rawDeltoid);

  if (tal) {
    const p = makePart('talus', 'Talus', tal, null, {
      colorHex: '#224278',
      isNeighbor: true,
      displacedPos: typeId === 'C' || typeId === 'Maisonneuve' ? [-0.2, -0.05, 0] : [0, 0, 0],
      explodePos: [0, -0.58, 0],
    });
    parts.push(p);
    root.add(p.group);
  }

  if (tib && tib.boundingBox) {
    const tb = tib.boundingBox;
    if (typeId === 'C' || typeId === 'Maisonneuve') {
      const mNorm = new THREE.Vector3(0.85, -0.52, 0);
      const mPt = new THREE.Vector3(tb.max.x - 0.35, tb.min.y + 0.32, 0);
      const cutM = sliceOrganicFractureSurface(tib, mNorm, mPt, 0.02);
      shadeFractureLineOnBone(cutM.negativeCortical, mNorm, mPt, 0.24);
      shadeFractureLineOnBone(cutM.positiveCortical, mNorm, mPt, 0.24);
      const tMain = makePart('tibia', 'Distal tibia', cutM.negativeCortical, cutM.negativeCap, { colorHex: '#e2dacb' });
      const mMal = makePart('medial-mal', 'Medial malleolus', cutM.positiveCortical, cutM.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [0.34, -0.16, 0.03],
        displacedRot: [0, 0, -0.16],
        explodePos: [0.7, -0.25, 0.05],
        isCutoutFragment: true,
      });
      parts.push(tMain, mMal);
      root.add(tMain.group, mMal.group);
    } else {
      const tMain = makePart('tibia', 'Distal tibia', tib, null, { colorHex: '#e2dacb' });
      parts.push(tMain);
      root.add(tMain.group);
    }
  }

  if (fib && fib.boundingBox) {
    const fb = fib.boundingBox;
    const minY = fb.min.y;
    const maxY = fb.max.y;
    const h = maxY - minY;
    const fracY =
      typeId === 'A'
        ? minY + h * 0.16
        : typeId === 'B'
          ? minY + h * 0.34
          : typeId === 'C'
            ? minY + h * 0.62
            : maxY - h * 0.14;
    const normal =
      typeId === 'A'
        ? new THREE.Vector3(0.05, 0.99, 0)
        : typeId === 'B'
          ? new THREE.Vector3(-0.42, 0.86, 0.28)
          : new THREE.Vector3(-0.18, 0.97, 0.12);

    const fPt = new THREE.Vector3((fb.min.x + fb.max.x) * 0.5, fracY, 0);
    const cutF = sliceOrganicFractureSurface(fib, normal, fPt, 0.018);
    shadeFractureLineOnBone(cutF.positiveCortical, normal, fPt, 0.22);
    shadeFractureLineOnBone(cutF.negativeCortical, normal, fPt, 0.22);
    const proxF = makePart('fib-prox', 'Proximal fibula', cutF.positiveCortical, cutF.positiveCap, { colorHex: '#e5ddd0' });
    const distF = makePart('fib-dist', 'Lateral malleolus fragment', cutF.negativeCortical, cutF.negativeCap, {
      colorHex: '#94b49f',
      displacedPos: typeId === 'A' ? [-0.26, -0.22, 0] : [-0.36, -0.14, -0.12],
      displacedRot: [0.06, 0.14, 0.16],
      explodePos: [-0.72, -0.22, -0.1],
      isCutoutFragment: true,
      pinSublabel:
        typeId === 'A'
          ? 'Infrasyndesmotic'
          : typeId === 'B'
            ? 'Transsyndesmotic spiral'
            : typeId === 'C'
              ? 'Suprasyndesmotic + torn AITFL'
              : 'Proximal fibula + mortise widening',
    });
    parts.push(proxF, distF);
    root.add(proxF.group, distF.group);
  }

  const tornSynd = typeId === 'C' || typeId === 'Maisonneuve';
  if (aitfl) {
    const syndP = makePart('syndesmosis', tornSynd ? 'Ruptured Syndesmosis (AITFL)' : 'Intact Syndesmosis (AITFL)', aitfl, null, {
      colorHex: tornSynd ? '#e05263' : '#4fa88a',
      defaultColorHex: tornSynd ? '#e05263' : '#4fa88a',
      displacedPos: tornSynd ? [-0.1, 0.04, 0.08] : [0, 0, 0],
      explodePos: [0, 0.15, 0.58],
      isPathologyAccent: true,
    });
    parts.push(syndP);
    root.add(syndP.group);
  }
  if (deltoid && tornSynd) {
    const dp = makePart('deltoid', 'Deltoid Ligament Strain', deltoid, null, {
      colorHex: '#e08b4c',
      defaultColorHex: '#e08b4c',
      explodePos: [0.55, -0.1, 0.1],
      isPathologyAccent: true,
    });
    parts.push(dp);
    root.add(dp.group);
  }

  return finalizeScene(root, parts, 34.0);
}

/* ============================================================================
 * 3. TEXTBOOK-SCULPTED 3D SHOULDER INSTABILITY (PEAR GLENOID + HUMERAL HEAD)
 *    Zero floating plastic tubes! Flush triangular labral clock, bone-surface
 *    pathology shading, real three-bvh-csg rim & Hill-Sachs wedge cut-outs
 *    animated cleanly like a surgical explainer video.
 * ============================================================================ */
async function buildShoulderInstabilityScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const S = 1.28;

  const isBankart = typeId === 'Bankart';
  const isPerthes = typeId === 'Perthes';
  const isAlpsa = typeId === 'ALPSA';
  const isGlad = typeId === 'GLAD';
  const isHagl = typeId === 'HAGL';
  const isBhagl = typeId === 'BHAGL';
  const isHaglFamily = isHagl || isBhagl;
  const isHillSachs = typeId === 'Hill-Sachs';
  const isSlap = typeId === 'SLAP';
  const isSlapIV = typeId === 'SLAP-IV';
  const isReverse = typeId === 'Reverse';
  const isKim = typeId === 'Kim';
  const isPolpsa = typeId === 'POLPSA';
  const isBuford = typeId === 'Buford';

  // 1. Pear-Shaped Glenoid Vault & Coracoid (real CSG rim wedge ONLY for bony Bankart / Reverse Bankart)
  const baseGlenoid = buildSculptedGlenoidVault(S);

  if (isBankart || isReverse) {
    const zone = isBankart ? 'anteroinferior' : 'posteroinferior';
    const carved = carveGlenoidRimWedge(baseGlenoid, zone, S);
    baseGlenoid.dispose();

    const hostP = makePart('glenoid-vault', 'Glenoid Vault & Neck', carved.hostCortical, carved.hostCancellous, {
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0.65, 0, 0],
      anatomicalGroup: 'glenoid',
    });

    const wedgeDisp: [number, number, number] = isBankart
      ? [-0.36, -0.22, 0.44]
      : [-0.34, -0.18, -0.44];
    const wedgeRot: [number, number, number] = isBankart
      ? [0.16, -0.24, 0.14]
      : [-0.16, 0.24, 0.14];
    const wedgeLabel = isBankart
      ? 'Anteroinferior Rim Avulsion (3–6)'
      : 'Posteroinferior Rim Tear (6–9)';

    const wedgeP = makePart('glenoid-cutout', wedgeLabel, carved.wedgeCortical, carved.wedgeCancellous, {
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: wedgeDisp,
      displacedRot: wedgeRot,
      explodePos: [wedgeDisp[0] * 1.4, wedgeDisp[1] * 1.4, wedgeDisp[2] * 1.4],
      pinSublabel: isBankart ? 'Bankart cut-out' : 'Reverse Bankart',
      isCutoutFragment: true,
      anatomicalGroup: 'glenoid',
    });

    parts.push(hostP, wedgeP);
    root.add(hostP.group, wedgeP.group);
  } else {
    // Shade localized subchondral/periosteal pathology directly onto the ivory glenoid bone!
    if (isAlpsa) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.24 * S, -0.40 * S, 0.44 * S), 0.72 * S, '#b8424c', 0.80);
    } else if (isPerthes) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.06 * S, -0.40 * S, 0.46 * S), 0.56 * S, '#c2545d', 0.68);
    } else if (isGlad) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(-0.02 * S, -0.28 * S, 0.34 * S), 0.48 * S, '#c8424f', 0.85);
    } else if (isSlap || isSlapIV) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.02 * S, 0.76 * S, 0.04 * S), 0.50 * S, '#c04450', 0.80);
    } else if (isKim) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.02 * S, -0.36 * S, -0.44 * S), 0.56 * S, '#c8424f', 0.84);
    } else if (isPolpsa) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.24 * S, -0.40 * S, -0.44 * S), 0.72 * S, '#b8424c', 0.80);
    } else if (isBuford) {
      shadeBonePathologyZone(baseGlenoid, new THREE.Vector3(0.02 * S, 0.40 * S, 0.36 * S), 0.44 * S, '#5698c4', 0.46);
    }

    const hostP = makePart('glenoid-vault', 'Glenoid Vault & Coracoid', baseGlenoid, null, {
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0.65, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    parts.push(hostP);
    root.add(hostP.group);
  }

  // 2. Conformal Pear-Shaped Hyaline Articular Cartilage seated 100% flush inside glenoid dish
  const cartCutZone = isBankart ? 'anteroinferior' : isReverse ? 'posteroinferior' : undefined;
  const glenoidCartGeo = buildGlenoidHyalineCartilage(S, cartCutZone);
  const cartP = makePart('glenoid-cart', 'Glenoid Articular Cartilage', glenoidCartGeo, null, {
    colorHex: '#bfd3de',
    defaultColorHex: '#bfd3de',
    explodePos: [0.55, 0, 0],
    anatomicalGroup: 'glenoid',
  });
  parts.push(cartP);
  root.add(cartP.group);

  // Intact anterior/posterior scapular periosteal sleeve (textbook differentiator for Perthes, ALPSA & POLPSA!)
  if (isPerthes || isAlpsa || isPolpsa) {
    const sleeveGeo = isPolpsa ? buildPosteriorPeriostealSleeve(S) : buildPeriostealSleeve(isAlpsa, S);
    const sleeveP = makePart(
      'periosteal-sleeve',
      isPolpsa
        ? 'Intact Posterior Periosteal Sleeve (POLPSA)'
        : isAlpsa
          ? 'Intact Medialized Periosteal Sleeve'
          : 'Intact Stripped Periosteum',
      sleeveGeo,
      null,
      {
        colorHex: '#d89a9e',
        defaultColorHex: '#d89a9e',
        explodePos: isPolpsa ? [0.35, -0.05, -0.15] : [0.35, -0.05, 0.15],
        anatomicalGroup: 'glenoid',
      }
    );
    parts.push(sleeveP);
    root.add(sleeveP.group);
  }

  // For GLAD: carve & lift out a crisp focal anterior chondral flap right off the glenoid face!
  if (isGlad) {
    const gladFlap = buildFlushLabrumArc(3.2, 5.4, S, 1.08);
    const gladP = makePart('glad-flap', 'GLAD Chondral-Labral Flap', gladFlap, null, {
      colorHex: '#c9505b',
      defaultColorHex: '#c9505b',
      displacedPos: [-0.46, -0.14, 0.34],
      displacedRot: [0.14, -0.32, 0.18],
      explodePos: [-0.65, -0.22, 0.45],
      isPathologyAccent: true,
      isCutoutFragment: true,
      pinSublabel: 'Chondral flap lift-out',
      anatomicalGroup: 'glenoid',
    });
    parts.push(gladP);
    root.add(gladP.group);
  }

  // 3. Flush Triangular-Cross-Section 12-Hour Fibrocartilaginous Labral Clock (100% flush on rim!)
  // Split cleanly into intact background arc + active lesion arc so ONLY the torn segment lifts out!
  if (isBankart || isPerthes || isAlpsa || isGlad) {
    const intactArc = buildFlushLabrumArc(6.0, 15.0, S); // 6 o'clock clockwise around posterior & superior to 3 o'clock
    const intactP = makePart('labrum-intact', 'Intact Glenoid Labrum (6–3)', intactArc, null, {
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    parts.push(intactP);
    root.add(intactP.group);

    if (!isGlad) {
      const tornArc = buildFlushLabrumArc(3.0, 6.0, S, 1.06);
      const disp: [number, number, number] = isBankart
        ? [-0.44, -0.24, 0.48]
        : isAlpsa
          ? [0.42, -0.34, 0.18]
          : [-0.26, -0.08, 0.24]; // Perthes hinges laterally open on ABER
      const rot: [number, number, number] = isBankart
        ? [0.16, -0.24, 0.14]
        : isAlpsa
          ? [0.22, 0.48, -0.36]
          : [0.06, -0.28, 0.12];
      const lbl = isBankart
        ? 'Bankart Labrum (3–6 o’clock)'
        : isAlpsa
          ? 'Medialized ALPSA Sleeve'
          : 'Perthes Labrum (Intact Periosteum)';

      const tornP = makePart('labrum-lesion', lbl, tornArc, null, {
        colorHex: '#c84c57',
        defaultColorHex: '#c84c57',
        displacedPos: disp,
        displacedRot: rot,
        explodePos: [disp[0] * 1.35, disp[1] * 1.35, disp[2] * 1.35],
        isPathologyAccent: true,
        isCutoutFragment: true,
        pinSublabel: isBankart ? 'Detached 3–6' : isAlpsa ? 'Medialized on neck' : 'Peels open on ABER',
        anatomicalGroup: 'glenoid',
      });
      parts.push(tornP);
      root.add(tornP.group);
    }
  } else if (isSlap || isSlapIV) {
    const intactArc = buildFlushLabrumArc(1.2, 10.8, S);
    const tornArc = buildFlushLabrumArc(10.8, 13.2, S, 1.08);

    const intactP = makePart('labrum-intact', 'Intact Labrum (1–11)', intactArc, null, {
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    const tornP = makePart(
      'labrum-slap',
      isSlapIV ? 'SLAP IV Bucket-Handle Labrum (11–1)' : 'SLAP II Superior Labrum (11–1)',
      tornArc,
      null,
      {
        colorHex: '#c84c57',
        defaultColorHex: '#c84c57',
        displacedPos: isSlapIV ? [-0.34, 0.36, 0.12] : [-0.28, 0.44, 0.08],
        displacedRot: isSlapIV ? [0.18, 0.12, 0.42] : [0, 0, 0.24],
        explodePos: [-0.36, 0.62, 0.12],
        isPathologyAccent: true,
        isCutoutFragment: true,
        pinSublabel: isSlapIV ? 'Bucket-handle + biceps split' : 'Lifts laterally (Oreo Cookie)',
        anatomicalGroup: 'glenoid',
      }
    );
    parts.push(intactP, tornP);
    root.add(intactP.group, tornP.group);

    if (isSlapIV) {
      const { anteriorLeaflet, posteriorLeaflet } = buildSplitBicepsLeaflets(S);
      const antP = makePart('biceps-split-ant', 'Split Biceps Tendon (Anterior Leaflet)', anteriorLeaflet, null, {
        colorHex: '#e4c37a',
        defaultColorHex: '#e4c37a',
        displacedPos: [-0.26, 0.46, 0.24],
        displacedRot: [0.14, 0, 0.22],
        explodePos: [-0.42, 0.72, 0.32],
        isCutoutFragment: true,
        anatomicalGroup: 'glenoid',
      });
      const postP = makePart('biceps-split-post', 'Split Biceps Tendon (Posterior Leaflet)', posteriorLeaflet, null, {
        colorHex: '#d87e6c',
        defaultColorHex: '#d87e6c',
        displacedPos: [-0.22, 0.32, -0.14],
        displacedRot: [-0.14, 0, 0.16],
        explodePos: [-0.36, 0.54, -0.18],
        isCutoutFragment: true,
        anatomicalGroup: 'glenoid',
      });
      parts.push(antP, postP);
      root.add(antP.group, postP.group);
    } else {
      const bicGeo = buildBicepsAnchor(S);
      const bicP = makePart('biceps-anchor', 'Long Head Biceps Anchor', bicGeo, null, {
        colorHex: '#e4c37a',
        defaultColorHex: '#e4c37a',
        displacedPos: [-0.28, 0.44, 0.08],
        displacedRot: [0, 0, 0.24],
        explodePos: [-0.4, 0.65, 0.16],
        isCutoutFragment: true,
        anatomicalGroup: 'glenoid',
      });
      parts.push(bicP);
      root.add(bicP.group);
    }
  } else if (isReverse || isKim || isPolpsa) {
    const intactArc = buildFlushLabrumArc(9.0, 18.0, S);
    const tornArc = buildFlushLabrumArc(6.0, 9.0, S, isKim ? 0.96 : 1.06);
    const intactP = makePart('labrum-intact', 'Intact Anterior & Superior Labrum', intactArc, null, {
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    const disp: [number, number, number] = isReverse
      ? [-0.42, -0.2, -0.48]
      : isPolpsa
        ? [0.40, -0.32, -0.18]
        : [-0.16, -0.06, -0.20]; // Kim: concealed deep base separation while superficial edge hinges slightly
    const rot: [number, number, number] = isReverse
      ? [-0.16, 0.26, 0.14]
      : isPolpsa
        ? [-0.20, -0.46, -0.34]
        : [-0.08, 0.18, 0.06];
    const lbl = isReverse
      ? 'Reverse Bankart (6–9 o’clock)'
      : isPolpsa
        ? 'Medialized POLPSA Sleeve (6–9)'
        : 'Kim Concealed Posterior Tear (6–9)';
    const tornP = makePart('labrum-rev', lbl, tornArc, null, {
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: disp,
      displacedRot: rot,
      explodePos: [disp[0] * 1.4, disp[1] * 1.4, disp[2] * 1.4],
      isPathologyAccent: true,
      isCutoutFragment: true,
      pinSublabel: isReverse ? 'Posterior avulsion' : isPolpsa ? 'Medialized posterior sleeve' : 'Concealed deep cleft + chondral crack',
      anatomicalGroup: 'glenoid',
    });
    parts.push(intactP, tornP);
    root.add(intactP.group, tornP.group);
  } else if (isBuford) {
    // Buford: congenitally absent 1–3 o'clock anterosuperior labrum + thick cord-like MGHL!
    const intactArc = buildFlushLabrumArc(3.0, 13.0, S);
    const mghlGeo = buildCordMghl(S);
    const intactP = makePart('labrum-intact', 'Normal Labrum (3–1 · Absent 1–3)', intactArc, null, {
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    const mghlP = makePart('mghl-buford', 'Cord-Like MGHL (Buford Variant)', mghlGeo, null, {
      colorHex: '#5ca4d6',
      defaultColorHex: '#5ca4d6',
      displacedPos: [-0.18, 0, 0.18],
      displacedScale: [1.18, 1.04, 1.18],
      explodePos: [-0.36, 0.12, 0.36],
      isPathologyAccent: true,
      isCutoutFragment: true,
      pinSublabel: 'Normal variant — do not repair',
      anatomicalGroup: 'glenoid',
    });
    parts.push(intactP, mghlP);
    root.add(intactP.group, mghlP.group);
  } else {
    // Full circumferential flush normal labrum (Normal, HAGL, Hill-Sachs)
    const fullLabrum = buildFlushLabrumArc(0, 12, S);
    const labP = makePart('labrum-full', 'Circumferential Glenoid Labrum', fullLabrum, null, {
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0, 0],
      anatomicalGroup: 'glenoid',
    });
    parts.push(labP);
    root.add(labP.group);
  }

  // 4. Sculpted Watertight Proximal Humeral Head & Surgical Neck (with real Hill-Sachs Cut-Out Wedge!)
  const baseHumerus = buildSculptedProximalHumerus(S);

  if (isHillSachs) {
    const carved = carveSculptedHillSachs(baseHumerus, S);
    baseHumerus.dispose();

    const humHostP = makePart('humerus-host', 'Humeral Head (Hill-Sachs Crater)', carved.hostCortical, carved.hostImpactionBed, {
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [-0.72, 0, 0],
      anatomicalGroup: 'humerus',
    });
    const humWedgeP = makePart('hillsachs-wedge', 'Impacted Posterolateral Wedge', carved.wedgeCortical, carved.wedgeBed, {
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.34, 0.42, -0.62],
      displacedRot: [0.22, -0.28, 0.14],
      explodePos: [-0.68, 0.62, -0.92],
      pinSublabel: 'Hill-Sachs cut-out',
      isCutoutFragment: true,
      anatomicalGroup: 'humerus',
    });
    parts.push(humHostP, humWedgeP);
    root.add(humHostP.group, humWedgeP.group);
  } else {
    if (isHaglFamily) {
      // Shade medial humeral neck avulsion footprint directly onto the humeral bone!
      shadeBonePathologyZone(baseHumerus, new THREE.Vector3(-1.02 * S, -0.46 * S, 0.04 * S), 0.52 * S, '#c8424f', 0.86);
    }
    const isSolid = isHaglFamily || typeId === 'Normal' || isPerthes;
    const humP = makePart('humerus', 'Proximal Humeral Head', baseHumerus, null, {
      colorHex: isSolid ? '#ede5d6' : '#224278',
      defaultColorHex: isSolid ? '#ede5d6' : '#224278',
      isNeighbor: !isSolid,
      displacedPos: isPerthes ? [-0.18, 0.22, 0.04] : [0, 0, 0],
      displacedRot: isPerthes ? [0, 0, 0.34] : [0, 0, 0],
      explodePos: [-0.88, 0, 0],
      anatomicalGroup: 'humerus',
    });
    parts.push(humP);
    root.add(humP.group);

    if (isSolid) {
      const humCartGeo = buildHumeralHeadCartilageCap(S);
      const humCartP = makePart('humerus-cart', 'Humeral Articular Cartilage', humCartGeo, null, {
        colorHex: '#c8dbe4',
        defaultColorHex: '#c8dbe4',
        displacedPos: isPerthes ? [-0.18, 0.22, 0.04] : [0, 0, 0],
        displacedRot: isPerthes ? [0, 0, 0.34] : [0, 0, 0],
        explodePos: [-0.88, 0, 0],
        anatomicalGroup: 'humerus',
      });
      parts.push(humCartP);
      root.add(humCartP.group);
    }
  }

  // 5. Continuous Anatomical U-Shaped Axillary Pouch (IGHL) — ONLY shown cleanly in Together/HAGL/BHAGL/Normal!
  if (isHaglFamily || typeId === 'Normal') {
    const ighlGeo = buildAnatomicalIghlPouch(isHaglFamily, S);
    const ighlP = makePart(
      'ighl-pouch',
      isBhagl
        ? 'Avulsed IGHL + Humeral Bone Fleck (BHAGL)'
        : isHagl
          ? 'Avulsed IGHL ("J-Sign")'
          : 'U-Shaped Axillary Pouch (IGHL)',
      ighlGeo,
      null,
      {
        colorHex: isHaglFamily ? '#c84c57' : '#8cb3a6',
        defaultColorHex: isHaglFamily ? '#c84c57' : '#8cb3a6',
        displacedPos: isHaglFamily ? [0.06, -0.22, 0.04] : [0, 0, 0],
        displacedRot: isHaglFamily ? [0, 0, 0.28] : [0, 0, 0],
        explodePos: [0, -0.45, 0.14],
        isPathologyAccent: isHaglFamily,
        isCutoutFragment: isHaglFamily,
        pinSublabel: isBhagl ? 'J-sign + BHAGL fleck' : isHagl ? 'Droops into J-sign' : undefined,
        anatomicalGroup: 'glenoid',
      }
    );
    parts.push(ighlP);
    root.add(ighlP.group);

    if (isBhagl) {
      const fleckGeo = buildBhaglBoneFleck(S);
      const fleckP = makePart('bhagl-fleck', 'Medial Humeral Cortical Bone Fleck', fleckGeo, null, {
        colorHex: '#ede5d6',
        defaultColorHex: '#ede5d6',
        displacedPos: [0.06, -0.22, 0.04],
        displacedRot: [0, 0, 0.28],
        explodePos: [-0.25, -0.55, 0.18],
        isCutoutFragment: true,
        pinSublabel: 'Avulsed BHAGL fleck',
        anatomicalGroup: 'humerus',
      });
      parts.push(fleckP);
      root.add(fleckP.group);
    }
  }

  return finalizeScene(root, parts, 26.0);
}

/* ============================================================================
 * 4. REAL 65-STRUCTURE ANATOMICAL 3D HUMAN BRAIN WITH OPEN-INTERIOR DISSECTION,
 *    AXIAL/CORONAL SURGICAL CUTAWAYS & TRUE 3D FOCAL INTERIOR LESIONS
 * ============================================================================ */
async function buildRealBrainScene(studio: StudioKind, typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/brain-anatomical.glb');

  // Normalize orientation: brain-anatomical.glb is Z-up -> rotate -90 deg X so upright (Y-up, frontal +Z)
  const rotMat = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  glb.updateMatrixWorld(true);
  const fullBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  glb.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      const g = m.geometry.clone();
      g.applyMatrix4(m.matrixWorld);
      g.applyMatrix4(rotMat);
      g.computeBoundingBox();
      if (g.boundingBox) {
        tmpBox.copy(g.boundingBox);
        fullBox.union(tmpBox);
      }
      g.dispose();
    }
  });

  const bCenter = new THREE.Vector3();
  const bSize = new THREE.Vector3();
  fullBox.getCenter(bCenter);
  fullBox.getSize(bSize);
  const maxDim = Math.max(bSize.x, bSize.y, bSize.z, 0.01);
  const scale = 2.6 / maxDim;

  // Collect exact normalized landmark bounding boxes for millimeter-accurate 3D interior lesion placement
  const lmBoxes: Record<string, THREE.Box3> = {};
  const addLmBox = (key: string, box: THREE.Box3) => {
    if (!lmBoxes[key]) lmBoxes[key] = box.clone();
    else lmBoxes[key].union(box);
  };

  interface ExtractedMesh {
    name: string;
    geo: THREE.BufferGeometry;
    pCenter: THREE.Vector3;
  }
  const extracted: ExtractedMesh[] = [];

  glb.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const name = (mesh.name || obj.parent?.name || '').toLowerCase();
    if (!name) return;

    const g = mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    g.applyMatrix4(rotMat);
    g.translate(-bCenter.x, -bCenter.y, -bCenter.z);
    g.scale(scale, scale, scale);
    g.computeVertexNormals();
    g.computeBoundingBox();

    const pCenter = new THREE.Vector3();
    if (g.boundingBox) {
      g.boundingBox.getCenter(pCenter);
      if (name.includes('thalamus')) addLmBox('thalamus', g.boundingBox);
      if (name.includes('lateral-ventricle') || name === 'third-ventricle') addLmBox('vent', g.boundingBox);
      if (name.includes('midbrain')) addLmBox('midbrain', g.boundingBox);
      if (name.includes('pons')) addLmBox('pons', g.boundingBox);
      if (name.includes('cerebellum')) addLmBox('cerebellum', g.boundingBox);
      if (name.includes('hypothalamus')) addLmBox('hypothalamus', g.boundingBox);
      if (name.includes('cingulate')) addLmBox('cingulate', g.boundingBox);
      if (name.includes('right') && name.includes('frontal')) addLmBox('frontalRight', g.boundingBox);
      if (name.includes('left') && name.includes('frontal')) addLmBox('frontalLeft', g.boundingBox);
      if (name === 'right-occipital-lobe') addLmBox('occipitalRight', g.boundingBox);
      if (name === 'left-occipital-lobe') addLmBox('occipitalLeft', g.boundingBox);
      if (name.includes('right') && (name.includes('parietal') || name.includes('angular'))) {
        addLmBox('parietalRight', g.boundingBox);
      }
    }
    extracted.push({ name, geo: g, pCenter });
  });

  const centerOf = (key: string, fallback: [number, number, number]) => {
    const b = lmBoxes[key];
    if (!b || b.isEmpty()) return new THREE.Vector3(...fallback);
    const out = new THREE.Vector3();
    b.getCenter(out);
    return out;
  };

  const landmarks: BrainLandmarks = {
    center: new THREE.Vector3(0, 0, 0),
    size: bSize.clone().multiplyScalar(scale),
    thalamusCenter: centerOf('thalamus', [0, 0.04, 0]),
    ventCenter: centerOf('vent', [0, 0.22, 0.02]),
    midbrainCenter: centerOf('midbrain', [0, -0.22, -0.02]),
    ponsCenter: centerOf('pons', [0, -0.44, 0.02]),
    cerebellumCenter: centerOf('cerebellum', [0, -0.52, -0.46]),
    frontalRight: centerOf('frontalRight', [0.42, 0.26, 0.64]),
    frontalLeft: centerOf('frontalLeft', [-0.42, 0.26, 0.64]),
    occipitalRight: centerOf('occipitalRight', [0.38, -0.04, -0.82]),
    occipitalLeft: centerOf('occipitalLeft', [-0.38, -0.04, -0.82]),
    parietalRight: centerOf('parietalRight', [0.54, 0.48, -0.34]),
    cingulateCenter: centerOf('cingulate', [0, 0.34, 0.08]),
    hypothalamusCenter: centerOf('hypothalamus', [0, -0.14, 0.14]),
  };

  for (const { name, geo: g, pCenter } of extracted) {
    const isHipp = name.includes('hippocamp') || name.includes('parahippocamp');
    const isVent = name.includes('ventricle');
    const isFrontal = name.includes('frontal');
    const isTemporal = name.includes('temporal');
    const isParietal = name.includes('parietal') || name.includes('angular') || name.includes('supramarginal');
    const isOccipital = name.includes('occipital');
    const isMidbrain = name.includes('midbrain') || name.includes('colliculus');
    const isPons = name.includes('pons');
    const isMedulla = name.includes('medulla');
    const isCerebellum = name.includes('cerebellum');
    const isWhiteMatter = name.includes('white-matter');
    const isInternalCap = name.includes('internal-capsule');
    const isThalamus = name.includes('thalamus');
    const isRightSide = name.includes('right') || (!name.includes('left') && pCenter.x < -0.03);
    const isInsula = name.includes('insula');
    const isDeepMidline =
      isHipp ||
      isVent ||
      isThalamus ||
      isInternalCap ||
      isInsula ||
      isMidbrain ||
      isPons ||
      isMedulla ||
      isCerebellum ||
      name.includes('hypothalamus') ||
      name.includes('pituitary') ||
      name.includes('pineal') ||
      name.includes('habenula') ||
      name.includes('choroid');

    const brainLayer: 'right-shell' | 'left-shell' | 'deep-core' = isDeepMidline
      ? 'deep-core'
      : isRightSide
        ? 'right-shell'
        : 'left-shell';

    // Wide anatomical hemisphere/lobe separation on Explode
    const explodeMag = brainLayer === 'deep-core' ? 0.25 : 1.55;
    const explodeDir = pCenter.clone().normalize().multiplyScalar(explodeMag);
    if (brainLayer !== 'deep-core') {
      explodeDir.x += brainLayer === 'right-shell' ? 0.72 : -0.72;
    }

    // Museum-grade realistic anatomical base colors per structure!
    let colorHex = isWhiteMatter ? '#e3dbd0' : '#cfc5b8';
    let defaultHex = colorHex;
    let dispPos: [number, number, number] = [0, 0, 0];
    let dispRot: [number, number, number] = [0, 0, 0];
    let dispScale: [number, number, number] = [1, 1, 1];
    let opacity: number | undefined;
    let isAccent = false;
    let isCutout = false;
    let pinLabel = name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    let pinSub: string | undefined;

    if (isVent) {
      colorHex = '#5ea8d6';
      defaultHex = '#5ea8d6';
      opacity = 0.56;
    } else if (isHipp) {
      colorHex = '#cfa686';
      defaultHex = '#cfa686';
    } else if (isThalamus) {
      colorHex = '#b8a997';
      defaultHex = '#b8a997';
    } else if (isInternalCap) {
      colorHex = '#d9d0c2';
      defaultHex = '#d9d0c2';
    } else if (isMidbrain || isPons || isMedulla) {
      colorHex = '#dfd5c5';
      defaultHex = '#dfd5c5';
    } else if (isCerebellum) {
      colorHex = '#c8bfb2';
      defaultHex = '#c8bfb2';
    }

    // Right hemisphere surgical shell glides open smoothly during "Open Brain" mode (except neuro-vascular where right hemisphere carries territorial/hematoma pathology!)
    if (brainLayer === 'right-shell' && studio !== 'neuro-vascular') {
      dispPos = [1.55, 0.08, -0.04];
      dispRot = [0, -0.22, -0.14];
      isCutout = true;
    }

    // Pathology-specific anatomical changes on real brain structures
    if (studio === 'neuro-dementia') {
      if (typeId === 'Alzheimer') {
        if (isHipp) {
          colorHex = '#e04f60';
          defaultHex = '#e04f60';
          dispScale = [0.60, 0.62, 0.68];
          isAccent = true;
          pinLabel = isRightSide ? 'Right Hippocampus' : 'Left Hippocampus';
          pinSub = 'Scheltens MTA 3–4';
        } else if (isParietal) {
          colorHex = '#d8b674';
          defaultHex = '#d8b674';
          dispScale = [0.90, 0.90, 0.92];
        } else if (isVent) {
          dispScale = [1.14, 1.14, 1.12];
        }
      } else if (typeId === 'FTD') {
        if (isFrontal || (isTemporal && !isRightSide)) {
          colorHex = '#d85564';
          defaultHex = '#d85564';
          dispScale = [0.76, 0.78, 0.80];
          isAccent = name === 'left-middle-frontal-gyrus' || name === 'left-middle-temporal-gyrus';
          if (isAccent) pinSub = 'Asymmetric Knife-Edge Atrophy';
        }
      } else if (typeId === 'NPH') {
        if (isVent) {
          colorHex = '#38bdf8';
          defaultHex = '#38bdf8';
          opacity = undefined; // Crisp solid-translucent ballooned ventricles!
          dispScale = [1.46, 1.44, 1.32];
          isAccent = name === 'right-lateral-ventricle' || name === 'third-ventricle';
          if (isAccent) pinSub = 'Evans > 0.30 · Callosal < 90°';
        }
      } else if (typeId === 'PSP') {
        if (isMidbrain) {
          colorHex = '#e87846';
          defaultHex = '#e87846';
          dispScale = [0.66, 0.86, 0.58];
          isAccent = name === 'midbrain';
          if (isAccent) {
            pinLabel = 'Midbrain Tegmentum';
            pinSub = 'Hummingbird Sign · MRPI > 13.5';
          }
        }
      } else if (typeId === 'MSA') {
        if (isPons || isCerebellum) {
          colorHex = isPons ? '#d96f4a' : '#cfa86b';
          defaultHex = colorHex;
          dispScale = [0.82, 0.84, 0.82];
          isAccent = name === 'pons' || name === 'cerebellum';
          if (name === 'pons') {
            pinLabel = 'Atrophied Pons';
            pinSub = 'Hot Cross Bun Sign';
          }
        }
      } else if (typeId === 'CJD') {
        if ((isParietal || isFrontal) && !isRightSide && !name.includes('precentral') && !name.includes('postcentral')) {
          colorHex = '#e05263';
          defaultHex = '#e05263';
          isAccent = name === 'left-superior-parietal-lobule' || name === 'left-middle-frontal-gyrus';
          if (isAccent) pinSub = 'DWI Cortical Ribboning';
        }
      }
    } else if (studio === 'neuro-hiv-cns') {
      if (typeId === 'CNS-TB' && isVent) {
        colorHex = '#38bdf8';
        defaultHex = '#38bdf8';
        dispScale = [1.26, 1.24, 1.20];
        isAccent = name === 'third-ventricle';
        if (isAccent) pinSub = 'Communicating Hydrocephalus';
      } else if (typeId === 'HIV-Enceph' && isVent) {
        dispScale = [1.18, 1.18, 1.14];
      }
    } else if (studio === 'neuro-leukodystrophy') {
      if (typeId === 'ADLD' && (isPons || isMidbrain)) {
        colorHex = '#d98952';
        defaultHex = '#d98952';
      } else if (typeId === 'X-ALD' && isOccipital && !isRightSide) {
        colorHex = '#d6998c';
        defaultHex = '#d6998c';
      }
    } else if (studio === 'neuro-vascular') {
      const isRightMcaGyrus =
        isRightSide &&
        (name === 'right-inferior-frontal-gyrus' ||
          name === 'right-middle-frontal-gyrus' ||
          name === 'right-precentral-gyrus' ||
          name === 'right-postcentral-gyrus' ||
          name === 'right-supramarginal-gyrus' ||
          name === 'right-angular-gyrus' ||
          name === 'right-middle-temporal-gyrus' ||
          name.includes('superior-temporal-gyrus'));

      if (typeId === 'MCA-M1-ASPECTS') {
        if (name === 'right-insula') {
          colorHex = '#ff4b58';
          defaultHex = '#ff4b58';
          isAccent = true;
          pinLabel = 'Right Insular Ribbon';
          pinSub = 'Earliest ASPECTS Loss';
        } else if (name === 'right-internal-capsule') {
          colorHex = '#f29848';
          defaultHex = '#f29848';
          isAccent = true;
        } else if (isRightMcaGyrus) {
          colorHex = '#e04f5c';
          defaultHex = '#e04f5c';
          opacity = 0.34;
        }
      } else if (typeId === 'Watershed-Infarct') {
        if (
          name === 'right-middle-frontal-gyrus' ||
          name === 'right-superior-parietal-lobule' ||
          name === 'right-angular-gyrus'
        ) {
          colorHex = '#e8a246';
          defaultHex = '#e8a246';
          opacity = 0.30;
        }
      } else if (typeId === 'Epidural-Hematoma') {
        if (name === 'right-lateral-ventricle') {
          dispPos = [0.10, 0, 0];
          dispScale = [0.84, 0.92, 0.94];
        } else if (
          name === 'right-middle-temporal-gyrus' ||
          name === 'right-supramarginal-gyrus' ||
          name === 'right-inferior-frontal-gyrus'
        ) {
          dispPos = [0.06, 0, 0];
          colorHex = '#c9b3a3';
          defaultHex = '#c9b3a3';
        }
      } else if (typeId === 'Subdural-Hematoma') {
        if (name === 'right-lateral-ventricle') {
          dispPos = [0.14, 0, 0];
          dispScale = [0.78, 0.90, 0.92];
        } else if (brainLayer === 'right-shell') {
          dispPos = [0.05, 0, 0];
        }
      } else if (typeId === 'Aneurysmal-SAH') {
        if (isVent) {
          colorHex = '#48b8f0';
          defaultHex = '#48b8f0';
          dispScale = [1.24, 1.24, 1.18];
        }
      } else if (typeId === 'Basal-Ganglia-ICH') {
        if (name === 'right-internal-capsule') {
          colorHex = '#e8a454';
          defaultHex = '#e8a454';
          dispPos = [0.06, 0, 0];
        } else if (name === 'right-lateral-ventricle') {
          dispScale = [1.16, 1.14, 1.12];
        }
      } else if (typeId === 'Venous-Sinus-CVST') {
        if (name === 'right-superior-frontal-gyrus' || name === 'right-superior-parietal-lobule') {
          colorHex = '#d9544e';
          defaultHex = '#d9544e';
          isAccent = name === 'right-superior-parietal-lobule';
          if (isAccent) {
            pinLabel = 'Parasagittal Venous Infarct';
            pinSub = 'Non-Arterial Hemorrhagic Zone';
          }
        }
      }
    }

    const part = makePart(name, pinLabel, g, null, {
      colorHex,
      defaultColorHex: defaultHex,
      opacity,
      displacedPos: dispPos,
      displacedRot: dispRot,
      displacedScale: dispScale,
      explodePos: [explodeDir.x, explodeDir.y, explodeDir.z],
      isPathologyAccent: isAccent,
      isCutoutFragment: isCutout,
      brainLayer,
      pinSublabel: pinSub,
    });
    parts.push(part);
    root.add(part.group);
  }

  // Add sculpted deep internal brain nuclei (Caudate, Lentiform Putamen/GP, Corpus Callosum)
  // so peeling the outer cortex in ANY real-brain studio reveals complete, unmistakable deep anatomy!
  const deepNuclei = buildDeepBrainNucleiSpecs(typeId);
  for (const dn of deepNuclei) {
    const isHivBg = studio === 'neuro-hiv-cns' && (typeId === 'Toxoplasmosis' || typeId === 'Cryptococcus');
    const part = makePart(dn.id, dn.label, dn.corticalGeo, null, {
      colorHex: dn.colorHex,
      defaultColorHex: dn.defaultColorHex ?? dn.colorHex,
      opacity: isHivBg && dn.id.includes('lentiform') ? 0.22 : dn.opacity,
      explodePos: [0, 0.14, 0],
      brainLayer: 'deep-core',
      anatomicalGroup: dn.anatomicalGroup,
    });
    parts.push(part);
    root.add(part.group);
  }

  // Add true sculpted 3D focal interior neuropathology meshes anchored to real GLB landmarks!
  if (studio === 'neuro-vascular') {
    const strokeSpecs = buildStrokePartSpecs(typeId);
    for (const s of strokeSpecs) {
      const part = makePart(s.id, s.label, s.corticalGeo, s.cancellousGeo, {
        colorHex: s.colorHex,
        defaultColorHex: s.defaultColorHex,
        displacedPos: s.displacedPos,
        displacedRot: s.displacedRot,
        displacedScale: s.displacedScale,
        explodePos: s.explodePos ?? [0, 0.08, 0],
        pinSublabel: s.pinSublabel,
        isNeighbor: s.isNeighbor,
        isPathologyAccent: s.isPathologyAccent,
        isCutoutFragment: s.isCutoutFragment,
        anatomicalGroup: s.anatomicalGroup,
        brainLayer: 'lesion',
        opacity: s.opacity,
      });
      parts.push(part);
      root.add(part.group);
    }
    return finalizeScene(root, parts, STROKE_MM_PER_UNIT);
  }

  const lesions = buildBrainInteriorLesions(studio, typeId, landmarks);
  for (const l of lesions) {
    const part = makePart(l.id, l.label, l.geometry, null, {
      colorHex: l.colorHex,
      defaultColorHex: l.colorHex,
      opacity: l.opacity,
      displacedScale: l.displacedScale ?? [1.05, 1.05, 1.05],
      explodePos: [0, 0.12, 0],
      isPathologyAccent: l.isAccent ?? true,
      brainLayer: 'lesion',
      pinSublabel: l.pinSublabel,
    });
    parts.push(part);
    root.add(part.group);
  }

  return finalizeScene(root, parts, 53.0);
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
      else m.material?.dispose();
    }
  });
}

function finalizeScene(
  root: THREE.Group,
  parts: Studio3DPart[],
  mmPerUnit = 38.0
): BuiltStudioScene {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);
  const boundingRadius = Math.max(sphere.radius, 1.2);
  const center = sphere.center.clone();

  let shadowDispose: (() => void) | null = null;
  if (typeof document !== 'undefined') {
    const shadow = createDarkroomContactShadow(boundingRadius);
    shadow.mesh.position.set(center.x, box.min.y - 0.14, center.z);
    root.add(shadow.mesh);
    shadowDispose = shadow.dispose;
  }

  return {
    root,
    parts,
    boundingRadius,
    center,
    mmPerUnit,
    dispose: () => {
      shadowDispose?.();
      disposeGroup(root);
    },
  };
}

function buildFromSculptedSpecs(specs: SculptedPartSpec[], mmPerUnit: number): BuiltStudioScene {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  for (const s of specs) {
    const part = makePart(s.id, s.label, s.corticalGeo, s.cancellousGeo, {
      colorHex: s.colorHex,
      defaultColorHex: s.defaultColorHex,
      displacedPos: s.displacedPos,
      displacedRot: s.displacedRot,
      displacedScale: s.displacedScale,
      explodePos: s.explodePos,
      pinSublabel: s.pinSublabel,
      isNeighbor: s.isNeighbor,
      isPathologyAccent: s.isPathologyAccent,
      isCutoutFragment: s.isCutoutFragment,
      anatomicalGroup: s.anatomicalGroup,
      opacity: s.opacity,
    });
    parts.push(part);
    root.add(part.group);
  }
  return finalizeScene(root, parts, mmPerUnit);
}

export async function buildStudio3DScene(
  studio: StudioKind,
  typeId: string
): Promise<BuiltStudioScene> {
  if (studio === 'schatzker') return buildSchatzkerScene(typeId);
  if (studio === 'weber-ankle') return buildWeberAnkleScene(typeId);
  if (studio === 'shoulder-instability') return buildShoulderInstabilityScene(typeId);
  if (studio === 'hip-fai') return buildFromSculptedSpecs(buildHipFaiPartSpecs(typeId), 41.0);
  if (studio === 'knee-meniscus') return buildFromSculptedSpecs(buildMeniscusPartSpecs(typeId), 28.5);
  if (studio === 'wrist-tfcc') return buildFromSculptedSpecs(buildWristPartSpecs(typeId), 25.0);
  if (studio === 'lumbar-spine') return buildFromSculptedSpecs(buildSpinePartSpecs(typeId), 32.0);
  if (studio === 'pelvis-acetabulum') return buildFromSculptedSpecs(buildPelvisPartSpecs(typeId), PELVIS_MM_PER_UNIT);
  if (studio === 'aortic-vascular') return buildFromSculptedSpecs(buildAortaPartSpecs(typeId), 44.0);
  if (studio === 'renal-bosniak') return buildFromSculptedSpecs(buildRenalPartSpecs(typeId), 36.0);
  if (studio === 'liver-lirads') return buildFromSculptedSpecs(buildLiverPartSpecs(typeId), 62.0);
  if (studio === 'headneck-spaces') return buildFromSculptedSpecs(buildNeckPartSpecs(typeId), NECK_MM_PER_UNIT);
  return buildRealBrainScene(studio, typeId);
}

/** Apply visual mode (X-Ray shader vs Color-coded vs Museum Ivory), anatomical isolation, brain interior dissection, and peeled state to all parts in real time. */
export function applyStudioMaterialState(
  parts: Studio3DPart[],
  opts: {
    xray: boolean;
    colorFragments: boolean;
    showNeighbors: boolean;
    peeledIds?: ReadonlySet<string>;
    hoveredId?: string | null;
    anatomicalFocus?: AnatomicalFocus;
    brainViewMode?: BrainInteriorMode;
  }
) {
  const focus = opts.anatomicalFocus ?? 'together';
  const brainMode = opts.brainViewMode;

  for (const part of parts) {
    const isPeeled = opts.peeledIds?.has(part.id) ?? false;
    const hiddenByFocus =
      focus !== 'together' && part.anatomicalGroup !== undefined && part.anatomicalGroup !== focus;
    const isWillisAnchor =
      part.id === 'pons' || part.id === 'pons2' || part.id === 'midbrain' || part.id === 'midbrain2' || part.id === 'pituitary-gland';
    const isWillisExcludedOverlay =
      part.id === 'cranial-sutures' || part.id === 'midline-falx' || part.id === 'dural-venous-sinuses';
    const hasCvstClot = parts.some((p) => p.id === 'sss-thrombus-cast');
    if (hiddenByFocus) {
      part.group.visible = false;
    } else if (
      (brainMode === 'open' || brainMode === 'peel') &&
      (part.brainLayer === 'right-shell' ||
        (part.id === 'dural-venous-sinuses' && !hasCvstClot))
    ) {
      // Peel right hemisphere outer gyri cleanly so insula, caudate, lentiform, ventricles & Circle of Willis are unobstructed!
      part.group.visible = false;
    } else if (
      brainMode === 'deep' &&
      (part.brainLayer === 'right-shell' ||
        part.brainLayer === 'left-shell' ||
        (part.id === 'dural-venous-sinuses' && !hasCvstClot))
    ) {
      // Deep Core peel: remove BOTH outer cortical hemispheres leaving only deep internal nuclei, ventricles, brainstem & pathology!
      part.group.visible = false;
    } else if (
      brainMode === 'willis' &&
      (part.brainLayer === 'right-shell' ||
        part.brainLayer === 'left-shell' ||
        (part.brainLayer === 'deep-core' && !isWillisAnchor) ||
        (hasCvstClot && part.id === 'circle-of-willis') ||
        (isWillisExcludedOverlay && !(hasCvstClot && part.id === 'dural-venous-sinuses')))
    ) {
      // Dedicated 3D Vascular Angiography / MRV mode: pure unobstructed Circle of Willis CTA (or Dural Venous Sinuses MRV for CVST)!
      part.group.visible = false;
    } else if (part.isNeighbor) {
      part.group.visible = opts.showNeighbors && !isPeeled;
    } else {
      part.group.visible = !isPeeled;
    }

    const isHovered = opts.hoveredId === part.id && !isPeeled;
    const isBrainShell = part.brainLayer === 'right-shell' || part.brainLayer === 'left-shell';
    const isWillisGhost = brainMode === 'willis' && isWillisAnchor;
    const wantGlass =
      part.isGlassCortex ||
      part.baseOpacity !== undefined ||
      isWillisGhost ||
      (isBrainShell && brainMode === 'glass');
    const targetGlassOpacity = isWillisGhost
      ? 0.13
      : isBrainShell && brainMode === 'glass'
        ? (part.baseOpacity ?? 0.095)
        : (part.baseOpacity ?? 0.22);

    for (const m of part.corticalMeshes) {
      const oldMat = m.material as THREE.Material;
      const kind = oldMat.userData?.kind as string | undefined;

      if (opts.xray) {
        if (kind !== 'xray') {
          m.material = createComputedRadiographMaterial({
            isNeighbor: part.isNeighbor || wantGlass,
            tint: part.isPathologyAccent ? part.colorHex : undefined,
          });
          oldMat.dispose();
        }
      } else if (wantGlass) {
        if (kind !== 'glass') {
          const gMat = createGlassBrainMaterial(
            isBrainShell && brainMode === 'glass' && part.baseOpacity === undefined ? '#9cb4d4' : part.colorHex,
            targetGlassOpacity
          );
          if (isBrainShell) gMat.side = THREE.DoubleSide;
          m.material = gMat;
          m.castShadow = false;
          m.receiveShadow = false;
          oldMat.dispose();
        } else if (oldMat instanceof THREE.ShaderMaterial) {
          if (oldMat.uniforms?.uOpacity) oldMat.uniforms.uOpacity.value = targetGlassOpacity;
          if (oldMat.uniforms?.uHover) oldMat.uniforms.uHover.value = isHovered ? 1.0 : 0.0;
        }
      } else {
        const hasVCol = Boolean(m.userData.hasVertexColors);
        const isPathologySpotlight =
          Boolean(part.isPathologyAccent) ||
          (Boolean(part.isCutoutFragment) && part.brainLayer !== 'right-shell');
        if (kind === 'xray' || kind === 'glass') {
          const nextMat = part.isNeighbor
            ? createGhostedNeighborMaterial()
            : createCorticalBoneMaterial(
                opts.colorFragments || part.isPathologyAccent ? part.colorHex : part.defaultColorHex,
                hasVCol && !opts.colorFragments && !part.isPathologyAccent
              );
          if (isBrainShell) nextMat.side = THREE.DoubleSide;
          if (!part.isNeighbor && nextMat instanceof THREE.MeshStandardMaterial) {
            if (isHovered) {
              nextMat.emissive.set('#4a3614');
              nextMat.emissiveIntensity = 0.48;
            } else if (isPathologySpotlight) {
              nextMat.emissive.set(part.colorHex);
              nextMat.emissiveIntensity = 0.16;
            }
          }
          m.material = nextMat;
          m.castShadow = !part.isNeighbor;
          m.receiveShadow = !part.isNeighbor;
          oldMat.dispose();
        } else if (
          (oldMat instanceof THREE.MeshStandardMaterial || oldMat instanceof THREE.MeshPhysicalMaterial) &&
          !part.isNeighbor
        ) {
          const useVCol = hasVCol && !opts.colorFragments && !part.isPathologyAccent;
          if (oldMat.vertexColors !== useVCol) {
            oldMat.vertexColors = useVCol;
            oldMat.needsUpdate = true;
          }
          oldMat.color.set(
            useVCol
              ? '#ffffff'
              : opts.colorFragments || part.isPathologyAccent
                ? part.colorHex
                : part.defaultColorHex
          );
          if (isHovered) {
            oldMat.emissive.set('#4a3614');
            oldMat.emissiveIntensity = 0.48;
          } else if (isPathologySpotlight) {
            oldMat.emissive.set(part.colorHex);
            oldMat.emissiveIntensity = 0.16;
          } else {
            oldMat.emissive.set('#000000');
            oldMat.emissiveIntensity = 0;
          }
        }
      }
    }
    for (const cm of part.cancellousMeshes) {
      cm.visible = !opts.xray;
    }
  }
}
