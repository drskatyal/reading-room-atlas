import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { sliceGeometryByPlane } from './fractureSlicer';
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
  | 'neuro-dementia'
  | 'neuro-leukodystrophy'
  | 'neuro-hiv-cns';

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
  corticalMeshes: THREE.Mesh[];
  cancellousMeshes: THREE.Mesh[];
}

export interface BuiltStudioScene {
  root: THREE.Group;
  parts: Studio3DPart[];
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

/** Extract merged BufferGeometry in normalized root space for a mesh whose name matches predicate. */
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
    opacity?: number;
  }
): Studio3DPart {
  const group = new THREE.Group();
  group.name = id;

  corticalGeo.computeBoundingBox();
  const center = new THREE.Vector3();
  corticalGeo.boundingBox?.getCenter(center);

  // Center geometry around its own bounding center so rotations/scaling pivot naturally
  corticalGeo.translate(-center.x, -center.y, -center.z);
  if (cancellousGeo) cancellousGeo.translate(-center.x, -center.y, -center.z);
  group.position.copy(center);

  const defaultHex = opts.defaultColorHex ?? (opts.isNeighbor ? '#27477a' : '#e8dfd1');
  const mat = opts.isNeighbor
    ? createGhostedNeighborMaterial()
    : opts.opacity !== undefined
      ? createGlassBrainMaterial(opts.colorHex, opts.opacity)
      : createCorticalBoneMaterial(defaultHex);

  const cMesh = new THREE.Mesh(corticalGeo, mat);
  cMesh.castShadow = !opts.isNeighbor;
  cMesh.receiveShadow = !opts.isNeighbor;
  group.add(cMesh);

  const cancellousMeshes: THREE.Mesh[] = [];
  if (cancellousGeo && cancellousGeo.getAttribute('position')?.count) {
    const capMesh = new THREE.Mesh(cancellousGeo, createCancellousInteriorMaterial());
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
    pinLocalPos: new THREE.Vector3(0, 0.12, 0.25),
    colorHex: opts.colorHex,
    defaultColorHex: defaultHex,
    isNeighbor: opts.isNeighbor,
    isPathologyAccent: opts.isPathologyAccent,
    corticalMeshes: [cMesh],
    cancellousMeshes,
  };
}

/* ============================================================================
 * 1. SCHATZKER I–VI 3D TIBIAL PLATEAU FRACTURE BUILDER (REAL KNEE GLB SLICED!)
 * ============================================================================ */
async function buildSchatzkerScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/knee-invivo-3t.glb');

  const rawTibia = extractNamedGeometry(glb, (n) => /^tibia$/i.test(n));
  const rawFemur = extractNamedGeometry(glb, (n) => /^femur$/i.test(n));
  const rawFibula = extractNamedGeometry(glb, (n) => /^fibula$/i.test(n));

  // Normalize coordinate frame around proximal tibia plateau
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

  // Detect which X side is lateral (fibula side!)
  let latSign = -1;
  if (fibula?.boundingBox) {
    const fc = new THREE.Vector3();
    fibula.boundingBox.getCenter(fc);
    latSign = fc.x >= 0 ? 1 : -1;
  }

  if (femur) {
    const p = makePart('femur', 'Distal femur', femur, null, {
      colorHex: '#27477a',
      isNeighbor: true,
      explodePos: [0, 0.55, 0],
    });
    parts.push(p);
    root.add(p.group);
  }
  if (fibula) {
    const p = makePart('fibula', 'Fibula', fibula, null, {
      colorHex: '#27477a',
      isNeighbor: true,
      explodePos: [latSign * 0.45, 0, 0],
    });
    parts.push(p);
    root.add(p.group);
  }

  if (tibia && tibia.boundingBox) {
    const tb = tibia.boundingBox;
    const topY = tb.max.y;
    const midY = (tb.max.y + tb.min.y) * 0.5;
    const wX = tb.max.x - tb.min.x;

    // Helper for depressed articular plug mesh (solid bone plug with crimson undersurface)
    const makeDepressedPlug = (
      xOff: number,
      depMmLabel: string,
      dispY: number
    ): Studio3DPart => {
      const plugGeo = new THREE.CylinderGeometry(0.36, 0.30, 0.36, 28);
      plugGeo.translate(xOff, topY - 0.16, 0.04);
      const capGeo = new THREE.CircleGeometry(0.36, 28);
      capGeo.rotateX(Math.PI / 2);
      capGeo.translate(xOff, topY - 0.34, 0.04);
      return makePart('depressed-plug', 'Depressed joint surface', plugGeo, capGeo, {
        colorHex: '#d97757',
        defaultColorHex: '#e3c8a4',
        displacedPos: [0, dispY, 0],
        displacedRot: [0.06, 0, latSign * -0.14],
        explodePos: [latSign * 0.18, 0.68, 0.08],
        pinSublabel: depMmLabel,
      });
    };

    if (typeId === 'I') {
      // Schatzker I: Pure lateral split wedge
      const cut = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(latSign * 0.92, 0.38, 0.04),
        new THREE.Vector3(latSign * wX * 0.17, topY - 0.55, 0)
      );
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, {
        colorHex: '#d6cfc2',
      });
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.24, -0.12, 0.03],
        displacedRot: [0, 0, latSign * -0.1],
        explodePos: [latSign * 0.72, 0.18, 0.06],
      });
      parts.push(mainP, wedgeP);
      root.add(mainP.group, wedgeP.group);
    } else if (typeId === 'II') {
      // Schatzker II: Lateral split-depression
      const cut = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(latSign * 0.9, 0.42, 0.05),
        new THREE.Vector3(latSign * wX * 0.19, topY - 0.52, 0)
      );
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, {
        colorHex: '#d6cfc2',
      });
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.28, -0.16, 0.04],
        displacedRot: [0, 0, latSign * -0.13],
        explodePos: [latSign * 0.78, 0.15, 0.08],
      });
      const plugP = makeDepressedPlug(latSign * wX * 0.22, 'Depressed 6–8 mm', -0.26);
      parts.push(mainP, wedgeP, plugP);
      root.add(mainP.group, wedgeP.group, plugP.group);
    } else if (typeId === 'III') {
      // Schatzker III: Pure central lateral depression (intact lateral rim)
      const mainP = makePart('tibia-shaft', 'Tibia (intact rim)', tibia, null, {
        colorHex: '#d6cfc2',
      });
      const plugP = makeDepressedPlug(latSign * wX * 0.24, 'Depressed 5–6 mm', -0.24);
      parts.push(mainP, plugP);
      root.add(mainP.group, plugP.group);
    } else if (typeId === 'IV') {
      // Schatzker IV: Medial plateau split (varus subluxation)
      const medSign = -latSign;
      const cut = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(medSign * 0.88, 0.48, -0.04),
        new THREE.Vector3(medSign * wX * 0.08, topY - 0.62, 0)
      );
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, {
        colorHex: '#d6cfc2',
      });
      const medP = makePart('medial-condyle', 'Medial condyle', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.26, -0.22, -0.04],
        displacedRot: [0, 0, medSign * -0.14],
        explodePos: [medSign * 0.76, 0.22, -0.05],
      });
      parts.push(mainP, medP);
      root.add(mainP.group, medP.group);
    } else if (typeId === 'V') {
      // Schatzker V: Bicondylar inverted-Y (central shaft & eminence continuous)
      const medSign = -latSign;
      const cutLat = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(latSign * 0.9, 0.44, 0.04),
        new THREE.Vector3(latSign * wX * 0.16, topY - 0.56, 0)
      );
      const cutMed = sliceGeometryByPlane(
        cutLat.negativeCortical,
        new THREE.Vector3(medSign * 0.9, 0.44, -0.04),
        new THREE.Vector3(medSign * wX * 0.14, topY - 0.58, 0)
      );
      const shaftP = makePart('shaft-eminence', 'Shaft and eminence', cutMed.negativeCortical, cutMed.negativeCap, {
        colorHex: '#d6cfc2',
      });
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.25, -0.15, 0.04],
        displacedRot: [0, 0, latSign * -0.11],
        explodePos: [latSign * 0.78, 0.24, 0.06],
      });
      const medP = makePart('medial-condyle', 'Medial condyle', cutMed.positiveCortical, cutMed.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.24, -0.16, -0.04],
        displacedRot: [0, 0, medSign * -0.11],
        explodePos: [medSign * 0.78, 0.24, -0.06],
      });
      parts.push(shaftP, latP, medP);
      root.add(shaftP.group, latP.group, medP.group);
    } else {
      // Schatzker VI: Bicondylar + Metaphyseal-Diaphyseal Dissociation
      const medSign = -latSign;
      const cutMeta = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(0.08, 0.99, 0.04),
        new THREE.Vector3(0, midY + 0.18, 0)
      );
      const cutLat = sliceGeometryByPlane(
        cutMeta.positiveCortical,
        new THREE.Vector3(latSign * 0.98, 0.16, 0.03),
        new THREE.Vector3(latSign * wX * 0.1, topY - 0.45, 0)
      );
      const shaftP = makePart('shaft', 'Tibial shaft', cutMeta.negativeCortical, cutMeta.negativeCap, {
        colorHex: '#d6cfc2',
        displacedPos: [0, -0.22, 0],
        explodePos: [0, -0.58, 0],
      });
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.28, 0.08, 0.05],
        displacedRot: [0, 0, latSign * -0.12],
        explodePos: [latSign * 0.82, 0.36, 0.08],
      });
      const medP = makePart('medial-condyle', 'Medial condyle', cutLat.negativeCortical, cutLat.negativeCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.24, 0.05, -0.04],
        displacedRot: [0, 0, medSign * -0.1],
        explodePos: [medSign * 0.82, 0.34, -0.06],
      });
      const plugP = makeDepressedPlug(latSign * wX * 0.22, 'Depressed surface', -0.22);
      parts.push(shaftP, latP, medP, plugP);
      root.add(shaftP.group, latP.group, medP.group, plugP.group);
    }
  }

  return { root, parts, dispose: () => disposeGroup(root) };
}

/* ============================================================================
 * 2. DANIS-WEBER A / B / C / MAISONNEUVE 3D ANKLE FRACTURE BUILDER
 * ============================================================================ */
async function buildWeberAnkleScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/ankle-3t.glb');

  const rawFib = extractNamedGeometry(glb, (n) => /^fibula$/i.test(n));
  const rawTib = extractNamedGeometry(glb, (n) => /^tibia$/i.test(n));
  const rawTal = extractNamedGeometry(glb, (n) => /^talus$/i.test(n));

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

  if (tal) {
    const p = makePart('talus', 'Talus', tal, null, {
      colorHex: '#27477a',
      isNeighbor: true,
      displacedPos: typeId === 'C' || typeId === 'Maisonneuve' ? [-0.22, -0.05, 0] : [0, 0, 0],
      explodePos: [0, -0.58, 0],
    });
    parts.push(p);
    root.add(p.group);
  }

  if (tib && tib.boundingBox) {
    const tb = tib.boundingBox;
    if (typeId === 'C' || typeId === 'Maisonneuve') {
      // Also slice medial malleolus for unstable bimalleolar/trimalleolar pattern
      const cutM = sliceGeometryByPlane(
        tib,
        new THREE.Vector3(0.85, -0.52, 0),
        new THREE.Vector3(tb.max.x - 0.35, tb.min.y + 0.32, 0)
      );
      const tMain = makePart('tibia', 'Distal tibia', cutM.negativeCortical, cutM.negativeCap, {
        colorHex: '#d6cfc2',
      });
      const mMal = makePart('medial-mal', 'Medial malleolus', cutM.positiveCortical, cutM.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [0.22, -0.14, 0.02],
        displacedRot: [0, 0, -0.14],
        explodePos: [0.7, -0.25, 0.05],
      });
      parts.push(tMain, mMal);
      root.add(tMain.group, mMal.group);
    } else {
      const tMain = makePart('tibia', 'Distal tibia', tib, null, { colorHex: '#d6cfc2' });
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

    const cutF = sliceGeometryByPlane(fib, normal, new THREE.Vector3((fb.min.x + fb.max.x) * 0.5, fracY, 0));
    const proxF = makePart('fib-prox', 'Proximal fibula', cutF.positiveCortical, cutF.positiveCap, {
      colorHex: '#e2dcd0',
    });
    const distF = makePart('fib-dist', 'Lateral malleolus fragment', cutF.negativeCortical, cutF.negativeCap, {
      colorHex: '#94b49f',
      displacedPos: typeId === 'A' ? [-0.14, -0.18, 0] : [-0.26, -0.12, -0.12],
      displacedRot: [0.06, 0.14, 0.14],
      explodePos: [-0.75, -0.22, -0.12],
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

  // Highlight Syndesmosis (AITFL) band between distal tibia and fibula
  const syndGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.58, 16);
  syndGeo.rotateZ(Math.PI / 2 - 0.25);
  syndGeo.translate(-0.22, -0.58, 0.28);
  const tornSynd = typeId === 'C' || typeId === 'Maisonneuve';
  const syndP = makePart('syndesmosis', tornSynd ? 'Ruptured Syndesmosis (AITFL)' : 'Intact Syndesmosis (AITFL)', syndGeo, null, {
    colorHex: tornSynd ? '#f43f5e' : '#34d399',
    defaultColorHex: tornSynd ? '#f43f5e' : '#34d399',
    displacedScale: tornSynd ? [0.55, 1.35, 1.35] : [1, 1, 1],
    displacedPos: tornSynd ? [-0.1, 0.05, 0.12] : [0, 0, 0],
    explodePos: [0, 0.15, 0.65],
    isPathologyAccent: true,
  });
  parts.push(syndP);
  root.add(syndP.group);

  return { root, parts, dispose: () => disposeGroup(root) };
}

/* ============================================================================
 * 3. 3D SHOULDER INSTABILITY STUDIO (REAL SHOULDER GLB + 3D LABRUM/IGHL/HS)
 * ============================================================================ */
async function buildShoulderInstabilityScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/shoulder-3t.glb');

  const rawScap = extractNamedGeometry(glb, (n) => /scapula|glenoid/i.test(n));
  const rawHum = extractNamedGeometry(glb, (n) => /^humerus$/i.test(n));

  const refBox = new THREE.Box3();
  if (rawHum) {
    rawHum.computeBoundingBox();
    refBox.copy(rawHum.boundingBox!);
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

  const scap = prep(rawScap);
  const hum = prep(rawHum);

  if (scap) {
    const p = makePart('scapula', 'Glenoid & Scapula', scap, null, {
      colorHex: '#e5ddd0',
      explodePos: [-0.45, 0, 0],
    });
    parts.push(p);
    root.add(p.group);
  }
  if (hum) {
    const isAber = typeId === 'Perthes';
    const isHillSachs = typeId === 'Hill-Sachs';
    const p = makePart('humerus', isHillSachs ? 'Humeral Head (Hill-Sachs)' : 'Humeral Head', hum, null, {
      colorHex: '#27477a',
      isNeighbor: !isHillSachs,
      displacedPos: isHillSachs ? [-0.28, -0.1, 0.14] : isAber ? [0.18, 0.35, 0] : [0, 0, 0],
      displacedRot: isAber ? [0, 0, -0.58] : [0, 0, 0],
      explodePos: [0.68, 0, 0.1],
    });
    parts.push(p);
    root.add(p.group);
  }

  // Sculpted 3D Glenoid Labral Clock Ring + Anterior-Inferior Bankart Segment + IGHL Axillary Pouch
  const labrumRing = new THREE.TorusGeometry(0.46, 0.075, 18, 48, Math.PI * 1.45);
  labrumRing.rotateY(Math.PI / 2);
  labrumRing.translate(-0.34, 0.15, 0.05);
  const labrumMain = makePart('labrum-intact', 'Intact Glenoid Labrum', labrumRing, null, {
    colorHex: '#e4c37a',
    defaultColorHex: '#e4c37a',
    explodePos: [-0.15, 0.18, 0],
  });
  parts.push(labrumMain);
  root.add(labrumMain.group);

  // Anteroinferior 3–6 o'clock Labral Segment (animates for Bankart / Perthes / ALPSA / GLAD / Buford)
  const aiGeo = new THREE.TorusGeometry(0.46, 0.085, 16, 24, Math.PI * 0.55);
  aiGeo.rotateY(Math.PI / 2);
  aiGeo.rotateX(Math.PI * 0.85);
  aiGeo.translate(-0.32, -0.14, 0.24);

  const aiDisp: [number, number, number] =
    typeId === 'Bankart'
      ? [0.16, -0.14, 0.24]
      : typeId === 'ALPSA'
        ? [-0.32, -0.26, 0.06]
        : typeId === 'Perthes'
          ? [0.08, -0.06, 0.14]
          : typeId === 'GLAD'
            ? [0.06, -0.04, 0.1]
            : typeId === 'Buford'
              ? [0.18, 0.42, 0.22]
              : [0, 0, 0];

  const aiLabel =
    typeId === 'Bankart'
      ? 'Detached Bankart (3–6 o’clock)'
      : typeId === 'ALPSA'
        ? 'Medialized ALPSA Sleeve'
        : typeId === 'Perthes'
          ? 'Perthes (Intact Periosteum)'
          : typeId === 'GLAD'
            ? 'GLAD Flap + Chondral Defect'
            : typeId === 'Buford'
              ? 'Cord-like MGHL (Buford Variant)'
              : typeId === 'SLAP'
                ? 'SLAP II Tear (11–1 o’clock)'
                : typeId === 'Reverse'
                  ? 'Reverse Bankart (6–9 o’clock)'
                  : 'Anteroinferior Labrum (3–6)';

  const aiPart = makePart('ai-labrum', aiLabel, aiGeo, null, {
    colorHex: typeId === 'Buford' ? '#38bdf8' : typeId === 'Normal' ? '#34d399' : '#f43f5e',
    defaultColorHex: typeId === 'Buford' ? '#38bdf8' : typeId === 'Normal' ? '#34d399' : '#f43f5e',
    displacedPos: aiDisp,
    displacedRot: typeId === 'ALPSA' ? [0.25, -0.4, 0.3] : [0, 0, 0],
    explodePos: [0.25, -0.25, 0.55],
    isPathologyAccent: true,
  });
  parts.push(aiPart);
  root.add(aiPart.group);

  // Axillary Pouch / IGHL (U-shaped normally, drops into J-sign for HAGL!)
  const ighlGeo = new THREE.TorusGeometry(0.42, 0.055, 14, 32, Math.PI);
  ighlGeo.rotateZ(Math.PI);
  ighlGeo.translate(0.06, -0.58, 0.08);
  const isHagl = typeId === 'HAGL';
  const ighlPart = makePart('ighl-pouch', isHagl ? 'HAGL "J-Sign" (Humeral Avulsion)' : 'IGHL Axillary Pouch (U-Shape)', ighlGeo, null, {
    colorHex: isHagl ? '#f43f5e' : '#34d399',
    defaultColorHex: isHagl ? '#f43f5e' : '#34d399',
    displacedPos: isHagl ? [-0.14, -0.26, 0.08] : [0, 0, 0],
    displacedRot: isHagl ? [0, 0, 0.42] : [0, 0, 0],
    explodePos: [0, -0.55, 0.3],
    isPathologyAccent: true,
  });
  parts.push(ighlPart);
  root.add(ighlPart.group);

  // Posterolateral Hill-Sachs Impaction Defect Marker
  if (typeId === 'Hill-Sachs' || typeId === 'Bankart') {
    const hsGeo = new THREE.BoxGeometry(0.32, 0.34, 0.24);
    hsGeo.translate(0.38, 0.52, -0.34);
    const hsPart = makePart('hill-sachs', 'Hill-Sachs Impaction', hsGeo, null, {
      colorHex: '#fb923c',
      defaultColorHex: '#fb923c',
      pinSublabel: typeId === 'Hill-Sachs' ? 'Off-Track (Engaging)' : 'Posterolateral Head',
      displacedPos: typeId === 'Hill-Sachs' ? [-0.26, -0.1, 0.14] : [0, 0, 0],
      explodePos: [0.55, 0.45, -0.45],
      isPathologyAccent: true,
    });
    parts.push(hsPart);
    root.add(hsPart.group);
  }

  return { root, parts, dispose: () => disposeGroup(root) };
}

/* ============================================================================
 * 4. INTERACTIVE 3D BRAIN & NEUROPATHOLOGY ENGINE (DEMENTIA / LEUKO / HIV CNS)
 * ============================================================================ */
function makeCorticalLobeGeo(
  rx: number,
  ry: number,
  rz: number,
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 32, 24);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle organic gyral/sulcal undulations
    const gyri =
      1 +
      0.032 * Math.sin(x * 11 + seed) * Math.cos(y * 10 + z * 9) +
      0.018 * Math.sin(z * 16 - y * 12);
    pos.setXYZ(i, x * rx * gyri, y * ry * gyri, z * rz * gyri);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildNeuroBrainScene(studio: StudioKind, typeId: string): BuiltStudioScene {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];

  const glassCortex = studio === 'neuro-leukodystrophy' || studio === 'neuro-hiv-cns' || typeId === 'NPH' || typeId === 'Alzheimer' || typeId === 'PSP' || typeId === 'MSA';

  const lobeSpecs: Array<{
    id: string;
    label: string;
    pos: [number, number, number];
    rad: [number, number, number];
    explode: [number, number, number];
    color: string;
    seed: number;
  }> = [
    { id: 'frontal-l', label: 'Left Frontal Lobe', pos: [-0.46, 0.36, 0.62], rad: [0.52, 0.56, 0.64], explode: [-0.45, 0.3, 0.5], color: '#94b49f', seed: 1.1 },
    { id: 'frontal-r', label: 'Right Frontal Lobe', pos: [0.46, 0.36, 0.62], rad: [0.52, 0.56, 0.64], explode: [0.45, 0.3, 0.5], color: '#94b49f', seed: 2.3 },
    { id: 'temporal-l', label: 'Left Temporal Lobe', pos: [-0.68, -0.18, 0.14], rad: [0.36, 0.34, 0.64], explode: [-0.68, -0.18, 0.1], color: '#d4a373', seed: 3.7 },
    { id: 'temporal-r', label: 'Right Temporal Lobe', pos: [0.68, -0.18, 0.14], rad: [0.36, 0.34, 0.64], explode: [0.68, -0.18, 0.1], color: '#d4a373', seed: 4.5 },
    { id: 'parietal-l', label: 'Left Parietal Lobe', pos: [-0.46, 0.52, -0.24], rad: [0.52, 0.5, 0.56], explode: [-0.45, 0.48, -0.22], color: '#8ab4f8', seed: 5.2 },
    { id: 'parietal-r', label: 'Right Parietal Lobe', pos: [0.46, 0.52, -0.24], rad: [0.52, 0.5, 0.56], explode: [0.45, 0.48, -0.22], color: '#8ab4f8', seed: 6.4 },
    { id: 'occipital-l', label: 'Left Occipital Lobe', pos: [-0.36, 0.08, -0.84], rad: [0.44, 0.42, 0.46], explode: [-0.36, 0.08, -0.68], color: '#c4b5fd', seed: 7.1 },
    { id: 'occipital-r', label: 'Right Occipital Lobe', pos: [0.36, 0.08, -0.84], rad: [0.44, 0.42, 0.46], explode: [0.36, 0.08, -0.68], color: '#c4b5fd', seed: 8.2 },
  ];

  for (const l of lobeSpecs) {
    const geo = makeCorticalLobeGeo(l.rad[0], l.rad[1], l.rad[2], l.seed);
    geo.translate(l.pos[0], l.pos[1], l.pos[2]);

    // Pathology-specific atrophy / highlighting
    let dispScale: [number, number, number] = [1, 1, 1];
    let lobeColor = l.color;
    let pinSub: string | undefined;

    if (studio === 'neuro-dementia') {
      if (typeId === 'FTD' && (l.id.startsWith('frontal') || l.id === 'temporal-r')) {
        dispScale = [0.74, 0.76, 0.78];
        lobeColor = '#f43f5e';
        pinSub = 'Knife-edge atrophy';
      } else if (typeId === 'Alzheimer' && l.id.startsWith('parietal')) {
        dispScale = [0.84, 0.84, 0.86];
        lobeColor = '#fbbf24';
        pinSub = 'Koedam parietal atrophy';
      } else if (typeId === 'CJD' && (l.id === 'parietal-r' || l.id === 'frontal-r')) {
        lobeColor = '#f43f5e';
        pinSub = 'DWI Cortical Ribboning';
      }
    }

    const part = makePart(l.id, l.label, geo, null, {
      colorHex: lobeColor,
      defaultColorHex: glassCortex ? '#5b76a3' : '#cfc6b8',
      opacity: glassCortex && lobeColor === l.color ? 0.2 : undefined,
      displacedScale: dispScale,
      explodePos: l.explode,
      pinSublabel: pinSub,
    });
    parts.push(part);
    root.add(part.group);
  }

  // Deep Structures: Ventricles, Hippocampi, Corpus Callosum, Basal Ganglia, Brainstem, Cerebellum
  // Lateral Ventricles
  const ventGeo = new THREE.TorusGeometry(0.36, 0.095, 16, 36, Math.PI * 1.35);
  ventGeo.rotateY(Math.PI / 2);
  ventGeo.translate(0, 0.18, 0.02);
  const isNph = studio === 'neuro-dementia' && typeId === 'NPH';
  const ventPart = makePart('ventricles', isNph ? 'Ventriculomegaly (NPH / DESH)' : 'Lateral Ventricles', ventGeo, null, {
    colorHex: isNph ? '#38bdf8' : '#64748b',
    defaultColorHex: isNph ? '#38bdf8' : '#475569',
    displacedScale: isNph ? [1.55, 1.5, 1.4] : [1, 1, 1],
    explodePos: [0, 0.35, 0],
    pinSublabel: isNph ? 'Evans > 0.30 · Callosal < 90°' : undefined,
    isPathologyAccent: isNph,
  });
  parts.push(ventPart);
  root.add(ventPart.group);

  // Hippocampi (Left & Right — shrink dramatically in Alzheimer MTA!)
  const isAd = studio === 'neuro-dementia' && typeId === 'Alzheimer';
  for (const side of [-1, 1]) {
    const hipGeo = new THREE.CapsuleGeometry(0.09, 0.34, 10, 18);
    hipGeo.rotateX(Math.PI / 2 - 0.2);
    hipGeo.translate(side * 0.34, -0.14, -0.05);
    const hp = makePart(
      side < 0 ? 'hipp-l' : 'hipp-r',
      side < 0 ? 'Left Hippocampus' : 'Right Hippocampus',
      hipGeo,
      null,
      {
        colorHex: isAd ? '#f43f5e' : '#e4c37a',
        defaultColorHex: isAd ? '#f43f5e' : '#e4c37a',
        displacedScale: isAd ? [0.52, 0.58, 0.65] : [1, 1, 1],
        explodePos: [side * 0.35, -0.22, 0],
        pinSublabel: isAd ? 'Scheltens MTA 3–4' : undefined,
        isPathologyAccent: isAd,
      }
    );
    parts.push(hp);
    root.add(hp.group);
  }

  // Corpus Callosum (Splenium glows in X-ALD; Butterfly mass in PCNSL)
  const ccGeo = new THREE.TorusGeometry(0.42, 0.085, 14, 32, Math.PI);
  ccGeo.rotateY(Math.PI / 2);
  ccGeo.translate(0, 0.26, 0.04);
  const isXald = studio === 'neuro-leukodystrophy' && typeId === 'X-ALD';
  const isPcnsl = studio === 'neuro-hiv-cns' && typeId === 'PCNSL';
  const ccPart = makePart(
    'corpus-callosum',
    isXald ? 'Splenium (X-ALD Leading Edge)' : isPcnsl ? 'Butterfly PCNSL Mass' : 'Corpus Callosum',
    ccGeo,
    null,
    {
      colorHex: isXald || isPcnsl ? '#f43f5e' : '#e2d9c8',
      defaultColorHex: isXald || isPcnsl ? '#f43f5e' : '#d6cfc2',
      displacedScale: isPcnsl ? [1.35, 1.45, 1.3] : [1, 1, 1],
      explodePos: [0, 0.45, 0],
      pinSublabel: isXald ? '3-Zone Enhancement' : isPcnsl ? 'Dark ADC · High rCBV' : undefined,
      isPathologyAccent: isXald || isPcnsl,
    }
  );
  parts.push(ccPart);
  root.add(ccPart.group);

  // Brainstem (Midbrain Hummingbird in PSP; Pons Hot Cross Bun in MSA; CST in ADLD)
  const isPsp = studio === 'neuro-dementia' && typeId === 'PSP';
  const isMsa = studio === 'neuro-dementia' && typeId === 'MSA';
  const isAdld = studio === 'neuro-leukodystrophy' && typeId === 'ADLD';
  const bsGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.85, 24);
  bsGeo.translate(0, -0.58, -0.18);
  const bsPart = makePart(
    'brainstem',
    isPsp ? 'Midbrain (Hummingbird Sign)' : isMsa ? 'Pons (Hot Cross Bun)' : isAdld ? 'Brainstem CST & MCP' : 'Brainstem',
    bsGeo,
    null,
    {
      colorHex: isPsp || isMsa || isAdld ? '#fb923c' : '#cfc6b8',
      defaultColorHex: isPsp || isMsa || isAdld ? '#fb923c' : '#cfc6b8',
      displacedScale: isPsp ? [0.68, 0.92, 0.62] : isMsa ? [0.8, 0.9, 0.78] : [1, 1, 1],
      explodePos: [0, -0.55, -0.15],
      pinSublabel: isPsp ? 'MRPI > 13.5' : isMsa ? 'Cruciform T2 Pons' : undefined,
      isPathologyAccent: isPsp || isMsa || isAdld,
    }
  );
  parts.push(bsPart);
  root.add(bsPart.group);

  // Cerebellum
  const cbGeo = makeCorticalLobeGeo(0.56, 0.34, 0.42, 9.4);
  cbGeo.translate(0, -0.56, -0.72);
  const cbPart = makePart('cerebellum', 'Cerebellum', cbGeo, null, {
    colorHex: isMsa || isAdld ? '#fbbf24' : '#b8b0a2',
    defaultColorHex: isMsa || isAdld ? '#fbbf24' : '#b8b0a2',
    displacedScale: isMsa ? [0.78, 0.78, 0.8] : [1, 1, 1],
    explodePos: [0, -0.45, -0.62],
  });
  parts.push(cbPart);
  root.add(cbPart.group);

  // Disease-Specific 3D Pathology Lesions (Leukodystrophies & HIV CNS)
  if (studio === 'neuro-hiv-cns') {
    if (typeId === 'Toxoplasmosis' || typeId === 'Cryptococcus') {
      const coords: Array<[number, number, number]> = [
        [-0.3, 0.04, 0.14],
        [0.34, 0.08, 0.08],
        [0.52, 0.32, 0.34],
        [-0.48, 0.24, -0.34],
      ];
      coords.forEach((pt, idx) => {
        const rGeo = new THREE.SphereGeometry(typeId === 'Cryptococcus' ? 0.1 : 0.16, 20, 16);
        rGeo.translate(pt[0], pt[1], pt[2]);
        const lp = makePart(
          `hiv-lesion-${idx}`,
          idx === 0
            ? typeId === 'Cryptococcus'
              ? 'Basal Ganglia Soap-Bubble Pseudocysts'
              : 'Toxoplasmosis Eccentric Target'
            : `Lesion ${idx + 1}`,
          rGeo,
          null,
          {
            colorHex: typeId === 'Cryptococcus' ? '#38bdf8' : '#f43f5e',
            defaultColorHex: typeId === 'Cryptococcus' ? '#38bdf8' : '#f43f5e',
            pinSublabel: idx === 0 ? (typeId === 'Cryptococcus' ? 'Virchow-Robin Spaces' : 'Low rCBV · Basal Ganglia') : undefined,
            explodePos: [pt[0] * 0.6, pt[1] * 0.6, pt[2] * 0.6],
            isPathologyAccent: true,
          }
        );
        parts.push(lp);
        root.add(lp.group);
      });
    } else if (typeId === 'PML') {
      const pmlGeo = new THREE.SphereGeometry(0.32, 20, 16);
      pmlGeo.scale(1.1, 0.85, 1.35);
      pmlGeo.translate(0.56, 0.22, -0.42);
      const pml = makePart('pml-plaque', 'Asymmetric PML U-Fiber Plaque', pmlGeo, null, {
        colorHex: '#fb923c',
        defaultColorHex: '#fb923c',
        pinSublabel: 'No Mass Effect · No Enhancement',
        explodePos: [0.45, 0.25, -0.38],
        isPathologyAccent: true,
      });
      parts.push(pml);
      root.add(pml.group);
    } else if (typeId === 'HIV-Enceph') {
      for (const side of [-1, 1]) {
        const wmGeo = new THREE.SphereGeometry(0.28, 18, 16);
        wmGeo.scale(0.85, 0.75, 1.5);
        wmGeo.translate(side * 0.32, 0.2, 0);
        const wmp = makePart(`hive-${side}`, side < 0 ? 'Symmetric Periventricular WM' : 'U-Fibers Spared', wmGeo, null, {
          colorHex: '#38bdf8',
          defaultColorHex: '#38bdf8',
          explodePos: [side * 0.35, 0.2, 0],
          isPathologyAccent: true,
        });
        parts.push(wmp);
        root.add(wmp.group);
      }
    } else if (typeId === 'CNS-TB') {
      const tbGeo = new THREE.TorusGeometry(0.32, 0.09, 16, 32);
      tbGeo.rotateX(Math.PI / 2);
      tbGeo.translate(0, -0.26, 0.04);
      const tbp = makePart('tb-cistern', 'Basal Cistern Exudate (CNS TB)', tbGeo, null, {
        colorHex: '#fbbf24',
        defaultColorHex: '#fbbf24',
        pinSublabel: 'Leptomeningeal + Endarteritis',
        explodePos: [0, -0.35, 0.25],
        isPathologyAccent: true,
      });
      parts.push(tbp);
      root.add(tbp.group);
    }
  } else if (studio === 'neuro-leukodystrophy') {
    if (typeId === 'MLD' || typeId === 'Canavan' || typeId === 'Alexander') {
      const zOff = typeId === 'Alexander' ? 0.56 : 0;
      for (const side of [-1, 1]) {
        const wmGeo = new THREE.SphereGeometry(typeId === 'Canavan' ? 0.42 : 0.3, 18, 16);
        wmGeo.scale(0.95, 0.8, 1.3);
        wmGeo.translate(side * 0.36, 0.24, zOff);
        const wmp = makePart(
          `leuko-${side}`,
          side < 0
            ? typeId === 'MLD'
              ? 'Periventricular Tigroid WM'
              : typeId === 'Canavan'
                ? 'Diffuse U-Fibers (NAA Peak)'
                : 'Frontal Periventricular Rim'
            : 'Symmetric Confluent WM',
          wmGeo,
          null,
          {
            colorHex: typeId === 'Alexander' ? '#f43f5e' : typeId === 'Canavan' ? '#38bdf8' : '#fbbf24',
            defaultColorHex: typeId === 'Alexander' ? '#f43f5e' : typeId === 'Canavan' ? '#38bdf8' : '#fbbf24',
            explodePos: [side * 0.4, 0.25, zOff * 0.5],
            isPathologyAccent: true,
          }
        );
        parts.push(wmp);
        root.add(wmp.group);
      }
    }
  }

  return { root, parts, dispose: () => disposeGroup(root) };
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

export async function buildStudio3DScene(
  studio: StudioKind,
  typeId: string
): Promise<BuiltStudioScene> {
  if (studio === 'schatzker') return buildSchatzkerScene(typeId);
  if (studio === 'weber-ankle') return buildWeberAnkleScene(typeId);
  if (studio === 'shoulder-instability') return buildShoulderInstabilityScene(typeId);
  return buildNeuroBrainScene(studio, typeId);
}

/** Apply visual mode (X-Ray shader vs Color-coded vs Museum Ivory) to all parts in real time. */
export function applyStudioMaterialState(
  parts: Studio3DPart[],
  opts: { xray: boolean; colorFragments: boolean; showNeighbors: boolean }
) {
  for (const part of parts) {
    if (part.isNeighbor) {
      part.group.visible = opts.showNeighbors;
    }
    for (const m of part.corticalMeshes) {
      const oldMat = m.material as THREE.Material;
      if (opts.xray) {
        if (!(oldMat instanceof THREE.ShaderMaterial)) {
          m.material = createComputedRadiographMaterial({
            isNeighbor: part.isNeighbor,
            tint: part.isPathologyAccent ? part.colorHex : undefined,
          });
          oldMat.dispose();
        }
      } else {
        if (oldMat instanceof THREE.ShaderMaterial) {
          m.material = part.isNeighbor
            ? createGhostedNeighborMaterial()
            : createCorticalBoneMaterial(opts.colorFragments ? part.colorHex : part.defaultColorHex);
          oldMat.dispose();
        } else if (oldMat instanceof THREE.MeshStandardMaterial && !part.isNeighbor) {
          oldMat.color.set(opts.colorFragments || part.isPathologyAccent ? part.colorHex : part.defaultColorHex);
        }
      }
    }
    for (const cm of part.cancellousMeshes) {
      cm.visible = !opts.xray;
    }
  }
}
