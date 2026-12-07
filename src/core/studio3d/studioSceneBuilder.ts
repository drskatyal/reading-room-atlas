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
  isGlassCortex?: boolean;
  corticalMeshes: THREE.Mesh[];
  cancellousMeshes: THREE.Mesh[];
}

export interface BuiltStudioScene {
  root: THREE.Group;
  parts: Studio3DPart[];
  boundingRadius: number;
  center: THREE.Vector3;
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

/**
 * Carves a real depressed cortical + subchondral bone plug directly out of a real Tibia mesh
 * using 3 anatomical bounding planes (floor, medial wall, anterior/posterior bounds) so the
 * depressed articular surface is REAL sculpted bone, NEVER a primitive cylinder.
 */
function carvePlateauPlug(
  sourceTibia: THREE.BufferGeometry,
  latSign: number,
  tb: THREE.Box3
): {
  hostCortical: THREE.BufferGeometry;
  hostCaps: THREE.BufferGeometry;
  plugCortical: THREE.BufferGeometry;
  plugCaps: THREE.BufferGeometry;
} {
  const topY = tb.max.y;
  const wX = tb.max.x - tb.min.x;
  const dZ = tb.max.z - tb.min.z;

  // 1. Horizontal subchondral floor cut first so the entire tibial shaft below topY - 0.34 stays 100% seamless!
  const cutFloor = sliceGeometryByPlane(
    sourceTibia,
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, topY - 0.34, 0)
  );
  // 2. Medial boundary of lateral depressed plug (near intercondylar eminence)
  const cutMed = sliceGeometryByPlane(
    cutFloor.positiveCortical,
    new THREE.Vector3(latSign, 0, 0),
    new THREE.Vector3(latSign * wX * 0.1, topY - 0.16, 0)
  );
  // 3. Outer lateral rim boundary (leaves intact rim in Type III, meets wedge in Type II)
  const cutOuter = sliceGeometryByPlane(
    cutMed.positiveCortical,
    new THREE.Vector3(-latSign, 0, 0),
    new THREE.Vector3(latSign * wX * 0.36, topY - 0.16, 0)
  );
  // 4. Anterior/posterior trim so plug sits cleanly in central lateral plateau
  const cutAnt = sliceGeometryByPlane(
    cutOuter.positiveCortical,
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, topY - 0.16, dZ * 0.24)
  );
  const cutPost = sliceGeometryByPlane(
    cutAnt.positiveCortical,
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, topY - 0.16, -dZ * 0.24)
  );

  const hostCortical = mergeGeometriesSimple([
    cutFloor.negativeCortical,
    cutMed.negativeCortical,
    cutOuter.negativeCortical,
    cutAnt.negativeCortical,
    cutPost.negativeCortical,
  ]);
  // Only include the vertical walls of the carved depression cavity (never the full-width floor cap)
  const hostCaps = mergeGeometriesSimple([
    cutMed.negativeCap,
    cutOuter.negativeCap,
  ]);
  const plugCortical = cutPost.positiveCortical;
  const plugCaps = mergeGeometriesSimple([
    cutFloor.positiveCap,
    cutMed.positiveCap,
    cutOuter.positiveCap,
    cutAnt.positiveCap,
    cutPost.positiveCap,
  ]);

  return { hostCortical, hostCaps, plugCortical, plugCaps };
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

  const defaultHex = opts.defaultColorHex ?? (opts.isNeighbor ? '#224278' : '#ebe3d5');
  const mat = opts.isNeighbor
    ? createGhostedNeighborMaterial()
    : opts.isGlassCortex || opts.opacity !== undefined
      ? createGlassBrainMaterial(opts.colorHex, opts.opacity ?? 0.22)
      : createCorticalBoneMaterial(defaultHex);

  const cMesh = new THREE.Mesh(corticalGeo, mat);
  cMesh.userData.partId = id;
  cMesh.castShadow = !opts.isNeighbor && !opts.isGlassCortex;
  cMesh.receiveShadow = !opts.isNeighbor && !opts.isGlassCortex;
  group.add(cMesh);

  const cancellousMeshes: THREE.Mesh[] = [];
  if (cancellousGeo && cancellousGeo.getAttribute('position')?.count) {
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

  if (tibia && tibia.boundingBox) {
    const tb = tibia.boundingBox;
    const topY = tb.max.y;
    const midY = (tb.max.y + tb.min.y) * 0.5;
    const wX = tb.max.x - tb.min.x;

    if (typeId === 'I') {
      const cut = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(latSign * 0.92, 0.38, 0.04),
        new THREE.Vector3(latSign * wX * 0.17, topY - 0.55, 0)
      );
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, { colorHex: '#e2dacb' });
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.2, -0.1, 0.03],
        displacedRot: [0, 0, latSign * -0.09],
        explodePos: [latSign * 0.72, 0.16, 0.06],
      });
      parts.push(mainP, wedgeP);
      root.add(mainP.group, wedgeP.group);
    } else if (typeId === 'II') {
      // Slice lateral wedge FIRST, then carve REAL depressed articular plug from the remaining lateral plateau!
      const cutWedge = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(latSign * 0.91, 0.41, 0.04),
        new THREE.Vector3(latSign * wX * 0.25, topY - 0.52, 0)
      );
      const carved = carvePlateauPlug(cutWedge.negativeCortical, latSign, tb);
      const mainP = makePart(
        'tibia-shaft',
        'Tibia',
        carved.hostCortical,
        mergeGeometriesSimple([cutWedge.negativeCap, carved.hostCaps]),
        { colorHex: '#e2dacb' }
      );
      const wedgeP = makePart('lateral-wedge', 'Lateral wedge', cutWedge.positiveCortical, cutWedge.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.24, -0.13, 0.03],
        displacedRot: [0, 0, latSign * -0.11],
        explodePos: [latSign * 0.78, 0.14, 0.06],
      });
      const plugP = makePart('depressed-plug', 'Depressed joint surface', carved.plugCortical, carved.plugCaps, {
        colorHex: '#d4a373',
        defaultColorHex: '#e6d6bd',
        displacedPos: [0, -0.22, 0],
        displacedRot: [0.04, 0, latSign * -0.08],
        explodePos: [latSign * 0.14, 0.62, 0.06],
        pinSublabel: 'Depressed 6–8 mm',
      });
      parts.push(mainP, wedgeP, plugP);
      root.add(mainP.group, wedgeP.group, plugP.group);
    } else if (typeId === 'III') {
      // Pure central depression carved directly out of real Tibia plateau with intact outer rim
      const carved = carvePlateauPlug(tibia, latSign, tb);
      const mainP = makePart('tibia-shaft', 'Tibia (intact rim)', carved.hostCortical, carved.hostCaps, {
        colorHex: '#e2dacb',
      });
      const plugP = makePart('depressed-plug', 'Depressed joint surface', carved.plugCortical, carved.plugCaps, {
        colorHex: '#d4a373',
        defaultColorHex: '#e6d6bd',
        displacedPos: [0, -0.2, 0],
        explodePos: [0, 0.64, 0.04],
        pinSublabel: 'Depressed 5–6 mm',
      });
      parts.push(mainP, plugP);
      root.add(mainP.group, plugP.group);
    } else if (typeId === 'IV') {
      const medSign = -latSign;
      const cut = sliceGeometryByPlane(
        tibia,
        new THREE.Vector3(medSign * 0.88, 0.48, -0.04),
        new THREE.Vector3(medSign * wX * 0.08, topY - 0.62, 0)
      );
      const mainP = makePart('tibia-shaft', 'Tibia', cut.negativeCortical, cut.negativeCap, { colorHex: '#e2dacb' });
      const medP = makePart('medial-condyle', 'Medial condyle', cut.positiveCortical, cut.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.24, -0.2, -0.03],
        displacedRot: [0, 0, medSign * -0.12],
        explodePos: [medSign * 0.76, 0.2, -0.05],
      });
      parts.push(mainP, medP);
      root.add(mainP.group, medP.group);
    } else if (typeId === 'V') {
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
      const shaftP = makePart(
        'shaft-eminence',
        'Shaft and eminence',
        cutMed.negativeCortical,
        mergeGeometriesSimple([cutLat.negativeCap, cutMed.negativeCap]),
        { colorHex: '#e2dacb' }
      );
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.22, -0.14, 0.04],
        displacedRot: [0, 0, latSign * -0.1],
        explodePos: [latSign * 0.78, 0.22, 0.06],
      });
      const medP = makePart('medial-condyle', 'Medial condyle', cutMed.positiveCortical, cutMed.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [medSign * 0.22, -0.15, -0.04],
        displacedRot: [0, 0, medSign * -0.1],
        explodePos: [medSign * 0.78, 0.22, -0.06],
      });
      parts.push(shaftP, latP, medP);
      root.add(shaftP.group, latP.group, medP.group);
    } else {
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
        colorHex: '#e2dacb',
        displacedPos: [0, -0.22, 0],
        explodePos: [0, -0.58, 0],
      });
      const latP = makePart('lateral-condyle', 'Lateral condyle', cutLat.positiveCortical, cutLat.positiveCap, {
        colorHex: '#94b49f',
        displacedPos: [latSign * 0.26, 0.06, 0.04],
        displacedRot: [0, 0, latSign * -0.1],
        explodePos: [latSign * 0.82, 0.34, 0.06],
      });
      const medP = makePart(
        'medial-condyle',
        'Medial condyle',
        cutLat.negativeCortical,
        mergeGeometriesSimple([cutMeta.positiveCap, cutLat.negativeCap]),
        {
          colorHex: '#d4a373',
          displacedPos: [medSign * 0.22, 0.04, -0.04],
          displacedRot: [0, 0, medSign * -0.09],
          explodePos: [medSign * 0.82, 0.32, -0.06],
        }
      );
      parts.push(shaftP, latP, medP);
      root.add(shaftP.group, latP.group, medP.group);
    }
  }

  return finalizeScene(root, parts);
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
      const cutM = sliceGeometryByPlane(
        tib,
        new THREE.Vector3(0.85, -0.52, 0),
        new THREE.Vector3(tb.max.x - 0.35, tb.min.y + 0.32, 0)
      );
      const tMain = makePart('tibia', 'Distal tibia', cutM.negativeCortical, cutM.negativeCap, { colorHex: '#e2dacb' });
      const mMal = makePart('medial-mal', 'Medial malleolus', cutM.positiveCortical, cutM.positiveCap, {
        colorHex: '#d4a373',
        displacedPos: [0.2, -0.12, 0.02],
        displacedRot: [0, 0, -0.12],
        explodePos: [0.7, -0.25, 0.05],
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

    const cutF = sliceGeometryByPlane(fib, normal, new THREE.Vector3((fb.min.x + fb.max.x) * 0.5, fracY, 0));
    const proxF = makePart('fib-prox', 'Proximal fibula', cutF.positiveCortical, cutF.positiveCap, { colorHex: '#e5ddd0' });
    const distF = makePart('fib-dist', 'Lateral malleolus fragment', cutF.negativeCortical, cutF.negativeCap, {
      colorHex: '#94b49f',
      displacedPos: typeId === 'A' ? [-0.14, -0.16, 0] : [-0.24, -0.12, -0.1],
      displacedRot: [0.05, 0.12, 0.12],
      explodePos: [-0.72, -0.22, -0.1],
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

  return finalizeScene(root, parts);
}

/* ============================================================================
 * 3. 3D SHOULDER INSTABILITY (100% REAL SHOULDER GLB — ZERO TORUSES/CUBES!)
 * ============================================================================ */
async function buildShoulderInstabilityScene(typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/shoulder-3t.glb');

  const rawScap = extractNamedGeometry(glb, (n) => /^scapula$/i.test(n));
  const rawHum = extractNamedGeometry(glb, (n) => /^humerus$/i.test(n));
  const rawLabrum = extractNamedGeometry(glb, (n) => /^glenoidlabrum$/i.test(n));
  const rawCart = extractNamedGeometry(glb, (n) => /^glenoidcartilage$/i.test(n));
  const rawIghl = extractNamedGeometry(glb, (n) => /^ighl$/i.test(n));
  const rawMghl = extractNamedGeometry(glb, (n) => /^mghl_sghl$/i.test(n));
  const rawBiceps = extractNamedGeometry(glb, (n) => /^longheadbiceps$/i.test(n));

  const refBox = new THREE.Box3();
  if (rawHum) {
    rawHum.computeBoundingBox();
    refBox.copy(rawHum.boundingBox!);
  }
  const c = new THREE.Vector3();
  const sz = new THREE.Vector3();
  refBox.getCenter(c);
  refBox.getSize(sz);
  const scale = sz.y > 0.01 ? 3.2 / sz.y : 1;

  const prep = (g: THREE.BufferGeometry | null) => {
    if (!g) return null;
    g.translate(-c.x, -c.y, -c.z);
    g.scale(scale, scale, scale);
    g.computeBoundingBox();
    return g;
  };

  const scap = prep(rawScap);
  const hum = prep(rawHum);
  const labrum = prep(rawLabrum);
  const cart = prep(rawCart);
  const ighl = prep(rawIghl);
  const mghl = prep(rawMghl);
  const biceps = prep(rawBiceps);

  if (scap) {
    const p = makePart('scapula', 'Glenoid & Scapula', scap, null, {
      colorHex: '#e6dfd1',
      explodePos: [-0.55, 0, 0],
    });
    parts.push(p);
    root.add(p.group);
  }
  if (cart) {
    const p = makePart('glenoid-cart', 'Glenoid Cartilage', cart, null, {
      colorHex: typeId === 'GLAD' ? '#e05263' : '#9cc5d8',
      defaultColorHex: typeId === 'GLAD' ? '#e05263' : '#c6dce6',
      explodePos: [-0.32, 0, 0.05],
      isPathologyAccent: typeId === 'GLAD',
      pinSublabel: typeId === 'GLAD' ? 'Chondral defect' : undefined,
    });
    parts.push(p);
    root.add(p.group);
  }
  if (hum) {
    const isAber = typeId === 'Perthes';
    const isHillSachs = typeId === 'Hill-Sachs';
    const p = makePart('humerus', isHillSachs ? 'Humeral Head (Hill-Sachs)' : 'Humeral Head', hum, null, {
      colorHex: '#224278',
      isNeighbor: !isHillSachs,
      displacedPos: isHillSachs ? [-0.26, -0.08, 0.12] : isAber ? [0.16, 0.34, 0] : [0, 0, 0],
      displacedRot: isAber ? [0, 0, -0.52] : [0, 0, 0],
      explodePos: [0.72, 0, 0.1],
      pinSublabel: isHillSachs ? 'Off-Track Engaging' : undefined,
    });
    parts.push(p);
    root.add(p.group);
  }

  // Slice REAL anatomical GlenoidLabrum horizontally at equator so 3–6 o'clock (inferior) vs 11–3 o'clock (superior) animate independently!
  if (labrum && labrum.boundingBox) {
    const lb = labrum.boundingBox;
    const midY = (lb.min.y + lb.max.y) * 0.5;
    const cutEq = sliceGeometryByPlane(labrum, new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, midY, 0));

    const isSupPath = typeId === 'SLAP' || typeId === 'Buford';
    const isInfPath = typeId === 'Bankart' || typeId === 'Perthes' || typeId === 'ALPSA' || typeId === 'GLAD' || typeId === 'Reverse';

    const supP = makePart(
      'labrum-sup',
      typeId === 'SLAP' ? 'SLAP II Superior Labrum' : typeId === 'Buford' ? 'Absent AS Labrum (Buford)' : 'Superior Labrum (11–3)',
      cutEq.positiveCortical,
      cutEq.positiveCap,
      {
        colorHex: typeId === 'SLAP' ? '#e05263' : typeId === 'Buford' ? '#38bdf8' : '#e4c37a',
        defaultColorHex: typeId === 'SLAP' ? '#e05263' : typeId === 'Buford' ? '#38bdf8' : '#e4c37a',
        displacedPos: typeId === 'SLAP' ? [0.06, 0.16, 0.04] : [0, 0, 0],
        displacedScale: typeId === 'Buford' ? [0.55, 0.7, 0.55] : [1, 1, 1],
        explodePos: [-0.12, 0.42, 0.12],
        isPathologyAccent: isSupPath,
      }
    );

    const infDisp: [number, number, number] =
      typeId === 'Bankart'
        ? [0.16, -0.14, 0.2]
        : typeId === 'ALPSA'
          ? [-0.28, -0.22, 0.06]
          : typeId === 'Perthes'
            ? [0.08, -0.06, 0.12]
            : typeId === 'Reverse'
              ? [0.1, -0.08, -0.22]
              : [0, 0, 0];

    const infLabel =
      typeId === 'Bankart'
        ? 'Bankart Tear (3–6 o’clock)'
        : typeId === 'ALPSA'
          ? 'Medialized ALPSA Sleeve'
          : typeId === 'Perthes'
            ? 'Perthes (Intact Periosteum)'
            : typeId === 'GLAD'
              ? 'GLAD Labral Flap'
              : typeId === 'Reverse'
                ? 'Reverse Bankart (6–9)'
                : 'Inferior Labrum (3–9)';

    const infP = makePart('labrum-inf', infLabel, cutEq.negativeCortical, cutEq.negativeCap, {
      colorHex: isInfPath ? '#e05263' : '#e4c37a',
      defaultColorHex: isInfPath ? '#e05263' : '#e4c37a',
      displacedPos: infDisp,
      displacedRot: typeId === 'ALPSA' ? [0.18, -0.35, 0.22] : [0, 0, 0],
      explodePos: [0.15, -0.38, 0.28],
      isPathologyAccent: isInfPath,
    });
    parts.push(supP, infP);
    root.add(supP.group, infP.group);
  }

  if (ighl) {
    const isHagl = typeId === 'HAGL';
    const p = makePart('ighl', isHagl ? 'HAGL "J-Sign" (Avulsed IGHL)' : 'IGHL Axillary Pouch', ighl, null, {
      colorHex: isHagl ? '#e05263' : '#52a384',
      defaultColorHex: isHagl ? '#e05263' : '#52a384',
      displacedPos: isHagl ? [-0.14, -0.26, 0.08] : [0, 0, 0],
      displacedRot: isHagl ? [0, 0, 0.36] : [0, 0, 0],
      explodePos: [0, -0.52, 0.28],
      isPathologyAccent: isHagl,
    });
    parts.push(p);
    root.add(p.group);
  }

  if (mghl) {
    const isBuford = typeId === 'Buford';
    const p = makePart('mghl', isBuford ? 'Cord-like MGHL (Buford)' : 'MGHL / SGHL', mghl, null, {
      colorHex: isBuford ? '#38bdf8' : '#8da9c4',
      defaultColorHex: isBuford ? '#38bdf8' : '#8da9c4',
      displacedScale: isBuford ? [1.45, 1.15, 1.45] : [1, 1, 1],
      explodePos: [0.18, 0.25, 0.48],
      isPathologyAccent: isBuford,
    });
    parts.push(p);
    root.add(p.group);
  }

  if (biceps) {
    const p = makePart('biceps', 'Long Head Biceps Anchor', biceps, null, {
      colorHex: typeId === 'SLAP' ? '#f0a85a' : '#d6cfc2',
      defaultColorHex: typeId === 'SLAP' ? '#f0a85a' : '#d6cfc2',
      explodePos: [0.25, 0.45, 0.2],
    });
    parts.push(p);
    root.add(p.group);
  }

  return finalizeScene(root, parts);
}

/* ============================================================================
 * 4. REAL 66-STRUCTURE ANATOMICAL 3D HUMAN BRAIN (ZERO SPHERES! REAL GYRI!)
 * ============================================================================ */
async function buildRealBrainScene(studio: StudioKind, typeId: string): Promise<BuiltStudioScene> {
  const root = new THREE.Group();
  const parts: Studio3DPart[] = [];
  const glb = await loadCachedGlb('/models/brain-anatomical.glb');

  // Normalize orientation: brain-anatomical.glb is Z-up, rotate -90 deg around X to stand upright (Y-up, frontal facing +Z)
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

  const isGlassMode =
    studio === 'neuro-leukodystrophy' ||
    studio === 'neuro-hiv-cns' ||
    typeId === 'Alzheimer' ||
    typeId === 'NPH' ||
    typeId === 'PSP' ||
    typeId === 'MSA';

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
    g.boundingBox?.getCenter(pCenter);
    // Wide anatomical hemisphere/lobe separation on Explode so inner hippocampi & ventricles open completely!
    const isOuterCortical =
      !name.includes('hippocamp') &&
      !name.includes('ventricle') &&
      !name.includes('thalamus') &&
      !name.includes('midbrain') &&
      !name.includes('pons') &&
      !name.includes('medulla');
    const explodeMag = isOuterCortical ? 1.55 : 0.32;
    const explodeDir = pCenter.clone().normalize().multiplyScalar(explodeMag);
    if (isOuterCortical) {
      explodeDir.x += pCenter.x >= 0 ? 0.65 : -0.65;
    }

    const isHipp = name.includes('hippocamp') || name.includes('parahippocamp');
    const isVent = name.includes('ventricle');
    const isFrontal = name.includes('frontal');
    const isTemporal = name.includes('temporal');
    const isParietal = name.includes('parietal') || name.includes('angular') || name.includes('supramarginal');
    const isOccipital = name.includes('occipital');
    const isMidbrain = name.includes('midbrain') || name.includes('colliculus');
    const isPons = name.includes('pons');
    const isCerebellum = name.includes('cerebellum');
    const isWhiteMatter = name.includes('white-matter') || name.includes('internal-capsule');
    const isThalamus = name.includes('thalamus') || name.includes('insula') || name.includes('cingulate');
    const isRight = name.includes('right');

    let colorHex = '#cfc7ba';
    let defaultHex = '#cfc7ba';
    let dispScale: [number, number, number] = [1, 1, 1];
    let isAccent = false;
    let isGlass = isGlassMode && !isHipp && !isVent && !isMidbrain && !isPons && !isWhiteMatter && !isThalamus;
    let pinLabel = name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    let pinSub: string | undefined;

    if (studio === 'neuro-dementia') {
      if (typeId === 'Alzheimer') {
        if (isHipp) {
          colorHex = '#e05263';
          defaultHex = '#e05263';
          dispScale = [0.62, 0.65, 0.72];
          isAccent = true;
          isGlass = false;
          pinLabel = isRight ? 'Right Hippocampus' : 'Left Hippocampus';
          pinSub = 'Scheltens MTA 3–4';
        } else if (isParietal) {
          colorHex = '#e4c37a';
          defaultHex = '#e4c37a';
          dispScale = [0.88, 0.88, 0.9];
          isGlass = true;
        }
      } else if (typeId === 'FTD') {
        if (isFrontal || (isTemporal && isRight)) {
          colorHex = '#e05263';
          defaultHex = '#e05263';
          dispScale = [0.78, 0.8, 0.82];
          isAccent = name === 'right-middle-frontal-gyrus' || name === 'right-middle-temporal-gyrus';
          isGlass = false;
          if (isAccent) pinSub = 'Knife-edge atrophy';
        }
      } else if (typeId === 'NPH') {
        if (isVent) {
          colorHex = '#38bdf8';
          defaultHex = '#38bdf8';
          dispScale = [1.45, 1.42, 1.32];
          isAccent = name === 'right-lateral-ventricle' || name === 'third-ventricle';
          isGlass = false;
          if (isAccent) pinSub = 'Evans > 0.30 · DESH';
        }
      } else if (typeId === 'PSP') {
        if (isMidbrain) {
          colorHex = '#fb923c';
          defaultHex = '#fb923c';
          dispScale = [0.68, 0.88, 0.64];
          isAccent = name === 'midbrain';
          isGlass = false;
          if (isAccent) {
            pinLabel = 'Midbrain Tegmentum';
            pinSub = 'Hummingbird Sign';
          }
        }
      } else if (typeId === 'MSA') {
        if (isPons || isCerebellum) {
          colorHex = isPons ? '#fb923c' : '#e4c37a';
          defaultHex = colorHex;
          dispScale = [0.82, 0.84, 0.82];
          isAccent = name === 'pons' || name === 'cerebellum';
          isGlass = false;
          if (name === 'pons') {
            pinLabel = 'Pons';
            pinSub = 'Hot Cross Bun';
          }
        }
      } else if (typeId === 'CJD') {
        if ((isParietal || isFrontal) && isRight) {
          colorHex = '#e05263';
          defaultHex = '#e05263';
          isAccent = name === 'right-superior-parietal-lobule' || name === 'right-middle-frontal-gyrus';
          isGlass = false;
          if (isAccent) pinSub = 'DWI Cortical Ribboning';
        }
      }
    } else if (studio === 'neuro-leukodystrophy') {
      if (typeId === 'X-ALD' && (isOccipital || isWhiteMatter)) {
        colorHex = isOccipital ? '#e05263' : '#f0a85a';
        defaultHex = colorHex;
        isAccent = name === 'right-occipital-lobe' || name === 'white-matter-of-left-cerebral-hemisphere';
        isGlass = false;
        if (isAccent) pinSub = 'Posterior 3-Zone Leading Edge';
      } else if (typeId === 'MLD' && isWhiteMatter) {
        colorHex = '#e4c37a';
        defaultHex = '#e4c37a';
        isAccent = name === 'white-matter-of-left-cerebral-hemisphere';
        isGlass = false;
        if (isAccent) pinSub = 'Tigroid · U-Fibers Spared';
      } else if (typeId === 'Canavan' && (isWhiteMatter || isThalamus)) {
        colorHex = '#38bdf8';
        defaultHex = '#38bdf8';
        isAccent = name === 'white-matter-of-right-cerebral-hemisphere' || name === 'thalamus';
        isGlass = false;
        if (isAccent) pinSub = 'Diffuse U-Fibers · NAA Peak';
      } else if (typeId === 'Alexander' && isFrontal) {
        colorHex = '#e05263';
        defaultHex = '#e05263';
        isAccent = name === 'right-superior-frontal-gyrus' || name === 'left-superior-frontal-gyrus';
        isGlass = false;
        if (isAccent) pinSub = 'Frontal + Periventricular Rim';
      } else if (typeId === 'ADLD' && (isPons || isMidbrain || isCerebellum || isWhiteMatter)) {
        colorHex = isPons || isMidbrain ? '#fb923c' : '#e4c37a';
        defaultHex = colorHex;
        isAccent = name === 'pons' || name === 'cerebellum';
        isGlass = false;
        if (name === 'pons') pinSub = 'Brainstem CST & MCP';
      }
    } else if (studio === 'neuro-hiv-cns') {
      if (typeId === 'Toxoplasmosis' && isThalamus) {
        colorHex = '#e05263';
        defaultHex = '#e05263';
        isAccent = name === 'thalamus' || name === 'right-insula';
        isGlass = false;
        if (isAccent) pinSub = 'Eccentric Target · Low rCBV';
      } else if (typeId === 'PCNSL' && (name.includes('cingulate') || isVent)) {
        colorHex = '#e05263';
        defaultHex = '#e05263';
        isAccent = name === 'right-cingulate-gyrus' || name === 'left-lateral-ventricle';
        isGlass = false;
        if (isAccent) pinSub = 'Periventricular · Dark ADC · High rCBV';
      } else if (typeId === 'PML' && isRight && (isParietal || isOccipital)) {
        colorHex = '#fb923c';
        defaultHex = '#fb923c';
        isAccent = name === 'right-occipital-lobe' || name === 'right-angular-gyrus';
        isGlass = false;
        if (isAccent) pinSub = 'Asymmetric U-Fibers · No Mass Effect';
      } else if (typeId === 'HIV-Enceph' && isWhiteMatter) {
        colorHex = '#38bdf8';
        defaultHex = '#38bdf8';
        isAccent = name === 'white-matter-of-left-cerebral-hemisphere';
        isGlass = false;
        if (isAccent) pinSub = 'Symmetric · U-Fibers Spared';
      } else if (typeId === 'Cryptococcus' && isThalamus) {
        colorHex = '#38bdf8';
        defaultHex = '#38bdf8';
        isAccent = name === 'thalamus' || name === 'thalamus-1';
        isGlass = false;
        if (isAccent) pinSub = 'Virchow-Robin Soap-Bubble';
      } else if (typeId === 'CNS-TB' && (isMidbrain || isPons || name.includes('hypothalamus'))) {
        colorHex = '#e4c37a';
        defaultHex = '#e4c37a';
        isAccent = name === 'midbrain' || name === 'hypothalamus';
        isGlass = false;
        if (isAccent) pinSub = 'Basal Cistern Exudate';
      }
    }

    const part = makePart(name, pinLabel, g, null, {
      colorHex,
      defaultColorHex: defaultHex,
      isGlassCortex: isGlass,
      opacity: isGlass ? 0.16 : undefined,
      displacedScale: dispScale,
      explodePos: [explodeDir.x, explodeDir.y, explodeDir.z],
      isPathologyAccent: isAccent,
      pinSublabel: pinSub,
    });
    parts.push(part);
    root.add(part.group);
  });

  return finalizeScene(root, parts);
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

function finalizeScene(root: THREE.Group, parts: Studio3DPart[]): BuiltStudioScene {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);
  const boundingRadius = Math.max(sphere.radius, 1.2);
  const center = sphere.center.clone();
  return { root, parts, boundingRadius, center, dispose: () => disposeGroup(root) };
}

export async function buildStudio3DScene(
  studio: StudioKind,
  typeId: string
): Promise<BuiltStudioScene> {
  if (studio === 'schatzker') return buildSchatzkerScene(typeId);
  if (studio === 'weber-ankle') return buildWeberAnkleScene(typeId);
  if (studio === 'shoulder-instability') return buildShoulderInstabilityScene(typeId);
  return buildRealBrainScene(studio, typeId);
}

/** Apply visual mode (X-Ray shader vs Color-coded vs Museum Ivory) and peeled state to all parts in real time. */
export function applyStudioMaterialState(
  parts: Studio3DPart[],
  opts: {
    xray: boolean;
    colorFragments: boolean;
    showNeighbors: boolean;
    peeledIds?: ReadonlySet<string>;
    hoveredId?: string | null;
  }
) {
  for (const part of parts) {
    const isPeeled = opts.peeledIds?.has(part.id) ?? false;
    if (part.isNeighbor) {
      part.group.visible = opts.showNeighbors && !isPeeled;
    } else {
      part.group.visible = !isPeeled;
    }

    const isHovered = opts.hoveredId === part.id && !isPeeled;

    for (const m of part.corticalMeshes) {
      const oldMat = m.material as THREE.Material;
      const kind = oldMat.userData?.kind as string | undefined;

      if (opts.xray) {
        if (kind !== 'xray') {
          m.material = createComputedRadiographMaterial({
            isNeighbor: part.isNeighbor || part.isGlassCortex,
            tint: part.isPathologyAccent ? part.colorHex : undefined,
          });
          oldMat.dispose();
        }
      } else {
        if (kind === 'xray') {
          m.material = part.isNeighbor
            ? createGhostedNeighborMaterial()
            : part.isGlassCortex
              ? createGlassBrainMaterial(part.colorHex, 0.2)
              : createCorticalBoneMaterial(
                  opts.colorFragments || part.isPathologyAccent ? part.colorHex : part.defaultColorHex
                );
          oldMat.dispose();
        } else if (
          (oldMat instanceof THREE.MeshStandardMaterial || oldMat instanceof THREE.MeshPhysicalMaterial) &&
          !part.isNeighbor &&
          !part.isGlassCortex
        ) {
          oldMat.color.set(opts.colorFragments || part.isPathologyAccent ? part.colorHex : part.defaultColorHex);
          oldMat.emissive.set(isHovered ? '#3b2b10' : '#000000');
          oldMat.emissiveIntensity = isHovered ? 0.45 : 0;
        } else if (kind === 'glass' && oldMat instanceof THREE.ShaderMaterial && oldMat.uniforms?.uHover) {
          oldMat.uniforms.uHover.value = isHovered ? 1.0 : 0.0;
        }
      }
    }
    for (const cm of part.cancellousMeshes) {
      cm.visible = !opts.xray;
    }
  }
}
