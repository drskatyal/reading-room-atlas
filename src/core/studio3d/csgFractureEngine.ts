import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import { sliceGeometryByPlane, type SlicedMeshResult } from './fractureSlicer';

/**
 * Deterministic smooth 3D trigonometric noise for organic osteologic fracture undulations.
 */
function organicNoise3D(x: number, y: number, z: number): number {
  const n1 = Math.sin(x * 7.3 + y * 5.1) * Math.cos(z * 6.7 - x * 4.3);
  const n2 = Math.sin(x * 15.1 - z * 13.7 + 1.4) * Math.cos(y * 14.3 + x * 9.2);
  const n3 = Math.cos(x * 27.4 + y * 23.8 - z * 21.1);
  return n1 * 0.58 + n2 * 0.30 + n3 * 0.12;
}

/**
 * Generates clean triplanar UVs so both cortical shells and newly carved cancellous
 * fracture faces map porous trabecular textures without distortion.
 */
function ensureTriplanarUvs(geo: THREE.BufferGeometry, uvScale = 1.0): void {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  if (!pos) return;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = norm ? Math.abs(norm.getX(i)) : 0;
    const ny = norm ? Math.abs(norm.getY(i)) : 1;
    const nz = norm ? Math.abs(norm.getZ(i)) : 0;

    if (nx >= ny && nx >= nz) {
      uvs[i * 2] = z * uvScale;
      uvs[i * 2 + 1] = y * uvScale;
    } else if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * uvScale;
      uvs[i * 2 + 1] = z * uvScale;
    } else {
      uvs[i * 2] = x * uvScale;
      uvs[i * 2 + 1] = y * uvScale;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

/**
 * Normalizes a BufferGeometry so three-bvh-csg receives identical attributes
 * (`position`, `normal`, `uv`) and clean non-empty triangles.
 */
function normalizeForCsg(source: THREE.BufferGeometry, uvScale = 1.0): THREE.BufferGeometry {
  const clone = source.clone();
  for (const key of Object.keys(clone.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      clone.deleteAttribute(key);
    }
  }
  if (!clone.getAttribute('normal')) {
    clone.computeVertexNormals();
  }
  if (!clone.getAttribute('uv')) {
    ensureTriplanarUvs(clone, uvScale);
  }
  clone.clearGroups();
  return clone;
}

/**
 * Splits a multi-group CSG result geometry into two clean BufferGeometries:
 * materialIndex 0 = original cortical shell from Brush A,
 * materialIndex 1 = newly carved cancellous/subchondral surface from Brush B.
 */
function splitCsgByMaterialGroup(csgGeo: THREE.BufferGeometry): {
  cortical: THREE.BufferGeometry;
  cancellous: THREE.BufferGeometry;
} {
  const nonIndexed = csgGeo.index ? csgGeo.toNonIndexed() : csgGeo;
  const pos = nonIndexed.getAttribute('position');
  const norm = nonIndexed.getAttribute('normal');
  const uv = nonIndexed.getAttribute('uv');

  const cortPos: number[] = [];
  const cortNorm: number[] = [];
  const cortUv: number[] = [];

  const cancPos: number[] = [];
  const cancNorm: number[] = [];
  const cancUv: number[] = [];

  const pushRange = (start: number, count: number, isCancellous: boolean) => {
    const pArr = isCancellous ? cancPos : cortPos;
    const nArr = isCancellous ? cancNorm : cortNorm;
    const uArr = isCancellous ? cancUv : cortUv;
    const end = Math.min(start + count, pos.count);
    for (let i = start; i < end; i++) {
      pArr.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (norm) nArr.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      else nArr.push(0, 1, 0);
      if (uv) uArr.push(uv.getX(i), uv.getY(i));
      else uArr.push(0, 0);
    }
  };

  if (csgGeo.groups && csgGeo.groups.length > 0) {
    // Note: if csgGeo was indexed, group start/count are in index coordinates, which map 1:1
    // to vertex indices after toNonIndexed().
    for (const grp of csgGeo.groups) {
      pushRange(grp.start, grp.count, (grp.materialIndex ?? 0) === 1);
    }
  } else {
    pushRange(0, pos.count, false);
  }

  const makeGeo = (p: number[], n: number[], u: number[]) => {
    const g = new THREE.BufferGeometry();
    if (p.length === 0) return g;
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    return g;
  };

  const cortical = makeGeo(cortPos, cortNorm, cortUv);
  const cancellous = makeGeo(cancPos, cancNorm, cancUv);
  if (cancellous.getAttribute('position')?.count) {
    ensureTriplanarUvs(cancellous, 1.05);
  }
  return { cortical, cancellous };
}

function createEvaluator(): Evaluator {
  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;
  return evaluator;
}

/**
 * Creates a displaced organic elliptical bowl/plug cutter geometry for sculpting
 * real subchondral articular plateau craters (Schatzker II & III) with natural
 * osteologic edge undulation instead of planar boxes.
 */
function buildOrganicCraterCutter(
  center: THREE.Vector3,
  radii: [number, number, number],
  noiseAmp = 0.028
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten the bottom slightly so the impacted subchondral plug has a realistic basin floor
    if (y < -0.55) {
      y = -0.55 + (y + 0.55) * 0.35;
    }

    const n = organicNoise3D(x * 1.4, y * 1.4, z * 1.4);
    const scale = 1 + n * (noiseAmp / Math.max(radii[0], 0.1));
    pos.setXYZ(
      i,
      center.x + x * radii[0] * scale,
      center.y + y * radii[1] * scale,
      center.z + z * radii[2] * scale
    );
  }
  geo.computeVertexNormals();
  ensureTriplanarUvs(geo, 1.15);
  return geo;
}

/**
 * True 3D Boolean CSG carving of an organic concave articular depression crater +
 * matching depressed osteochondral plug directly out of a real Tibia mesh.
 *
 * - Schatzker II (`keepOuterRim = false`): crater extends into the lateral split bed.
 * - Schatzker III (`keepOuterRim = true`): crater sits centrally inside the lateral plateau,
 *   preserving an intact outer cortical wall rim.
 */
export function carveOrganicPlateauCrater(
  sourceTibia: THREE.BufferGeometry,
  latSign: number,
  tb: THREE.Box3,
  keepOuterRim: boolean
): {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry;
  plugCortical: THREE.BufferGeometry;
  plugCancellous: THREE.BufferGeometry;
  usedCsg: boolean;
} {
  const topY = tb.max.y;
  const wX = tb.max.x - tb.min.x;
  const dZ = tb.max.z - tb.min.z;

  const craterCenter = new THREE.Vector3(
    latSign * wX * (keepOuterRim ? 0.22 : 0.20),
    topY - 0.12,
    dZ * 0.05
  );
  const craterRadii: [number, number, number] = [
    wX * (keepOuterRim ? 0.165 : 0.195),
    0.3,
    dZ * (keepOuterRim ? 0.25 : 0.29),
  ];

  try {
    const evaluator = createEvaluator();
    const matA = new THREE.MeshStandardMaterial();
    const matB = new THREE.MeshStandardMaterial();

    const tibiaNorm = normalizeForCsg(sourceTibia, 1.0);
    const cutterGeo = buildOrganicCraterCutter(craterCenter, craterRadii, 0.022);

    const brushTibia = new Brush(tibiaNorm, matA);
    brushTibia.updateMatrixWorld();
    const brushCutter = new Brush(cutterGeo, matB);
    brushCutter.updateMatrixWorld();

    const hostBrush = evaluator.evaluate(brushTibia, brushCutter, SUBTRACTION);
    const plugBrush = evaluator.evaluate(brushTibia, brushCutter, INTERSECTION);

    const hostSplit = splitCsgByMaterialGroup(hostBrush.geometry);
    const plugSplit = splitCsgByMaterialGroup(plugBrush.geometry);

    hostBrush.geometry.dispose();
    plugBrush.geometry.dispose();
    tibiaNorm.dispose();
    cutterGeo.dispose();
    matA.dispose();
    matB.dispose();

    const hostOk = (hostSplit.cortical.getAttribute('position')?.count ?? 0) > 60;
    const plugOk = (plugSplit.cortical.getAttribute('position')?.count ?? 0) > 24;

    if (hostOk && plugOk) {
      return {
        hostCortical: hostSplit.cortical,
        hostCancellous: hostSplit.cancellous,
        plugCortical: plugSplit.cortical,
        plugCancellous: plugSplit.cancellous,
        usedCsg: true,
      };
    }
    hostSplit.cortical.dispose();
    hostSplit.cancellous.dispose();
    plugSplit.cortical.dispose();
    plugSplit.cancellous.dispose();
  } catch {
    // Graceful fallback to planar multi-slice below
  }

  // Fallback planar plug carve if source mesh fails CSG
  const cutFloor = sliceGeometryByPlane(
    sourceTibia,
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, topY - 0.32, 0)
  );
  const cutMed = sliceGeometryByPlane(
    cutFloor.positiveCortical,
    new THREE.Vector3(latSign, 0, 0),
    new THREE.Vector3(latSign * wX * 0.1, topY - 0.16, 0)
  );
  return {
    hostCortical: cutFloor.negativeCortical,
    hostCancellous: cutMed.negativeCap,
    plugCortical: cutMed.positiveCortical,
    plugCancellous: cutMed.positiveCap,
    usedCsg: false,
  };
}

/**
 * Slices an anatomical bone geometry using an organically noise-perturbed fracture
 * surface via three-bvh-csg, replacing razor-flat laser planes with authentic micro-undulated
 * osteologic cleavage planes and crisp cancellous trabecular interiors.
 */
export function sliceOrganicFractureSurface(
  source: THREE.BufferGeometry,
  planeNormal: THREE.Vector3,
  planePoint: THREE.Vector3,
  roughnessAmp = 0.026
): SlicedMeshResult {
  const n = planeNormal.clone().normalize();

  try {
    const evaluator = createEvaluator();
    const matA = new THREE.MeshStandardMaterial();
    const matB = new THREE.MeshStandardMaterial();

    const srcNorm = normalizeForCsg(source, 1.0);
    srcNorm.computeBoundingBox();
    const size = new THREE.Vector3();
    srcNorm.boundingBox?.getSize(size);
    const extent = Math.max(size.x, size.y, size.z, 2.5) * 3.2;

    // Build a half-space box whose -Z face lies on the cleavage plane and is noise-perturbed
    const cutter = new THREE.BoxGeometry(extent, extent, extent, 14, 14, 1);
    const pos = cutter.getAttribute('position');
    const halfZ = extent * 0.5;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const lz = pos.getZ(i);
      // Perturb ONLY the cutting face (lz < 0) so the cleavage surface undulates organically
      if (lz < 0) {
        const undul = organicNoise3D(lx * 1.15, ly * 1.15, 0.37) * roughnessAmp;
        pos.setZ(i, lz + undul);
      }
    }
    // Shift box so its cutting face starts at local z = 0 and extends along +Z (positive side)
    cutter.translate(0, 0, halfZ);

    // Orient +Z axis of cutter along planeNormal and place at planePoint
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const m = new THREE.Matrix4().compose(planePoint, q, new THREE.Vector3(1, 1, 1));
    cutter.applyMatrix4(m);
    cutter.computeVertexNormals();
    ensureTriplanarUvs(cutter, 1.05);

    const brushSource = new Brush(srcNorm, matA);
    brushSource.updateMatrixWorld();
    const brushHalf = new Brush(cutter, matB);
    brushHalf.updateMatrixWorld();

    const posRes = evaluator.evaluate(brushSource, brushHalf, INTERSECTION);
    const negRes = evaluator.evaluate(brushSource, brushHalf, SUBTRACTION);

    const posSplit = splitCsgByMaterialGroup(posRes.geometry);
    const negSplit = splitCsgByMaterialGroup(negRes.geometry);

    posRes.geometry.dispose();
    negRes.geometry.dispose();
    srcNorm.dispose();
    cutter.dispose();
    matA.dispose();
    matB.dispose();

    const posCount = posSplit.cortical.getAttribute('position')?.count ?? 0;
    const negCount = negSplit.cortical.getAttribute('position')?.count ?? 0;
    if (posCount > 24 && negCount > 24) {
      return {
        positiveCortical: posSplit.cortical,
        positiveCap: posSplit.cancellous,
        negativeCortical: negSplit.cortical,
        negativeCap: negSplit.cancellous,
      };
    }

    posSplit.cortical.dispose();
    posSplit.cancellous.dispose();
    negSplit.cortical.dispose();
    negSplit.cancellous.dispose();
  } catch {
    // Fallback cleanly to exact planar slicer
  }

  return sliceGeometryByPlane(source, n, planePoint);
}

/**
 * Boolean-carves an authentic posterolateral Hill-Sachs impaction groove directly out
 * of the Humerus mesh in shoulder-3t.glb, exposing concave subchondral cancellous bone
 * along the posterolateral humeral head margin at/above the coracoid level.
 */
export function carveHillSachsDefect(
  humerusGeo: THREE.BufferGeometry,
  latSign = 1
): {
  cortical: THREE.BufferGeometry;
  impactionBed: THREE.BufferGeometry;
  defectWorldCenter: THREE.Vector3;
  usedCsg: boolean;
} {
  humerusGeo.computeBoundingBox();
  const hb = humerusGeo.boundingBox ?? new THREE.Box3(
    new THREE.Vector3(-0.6, -1.5, -0.6),
    new THREE.Vector3(0.6, 1.5, 0.6)
  );
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  hb.getSize(size);
  hb.getCenter(center);

  // Posterolateral superior quadrant of the humeral head (where the anterior glenoid rim impacts)
  const headY = hb.max.y - size.y * 0.14;
  const defectCenter = new THREE.Vector3(
    center.x + latSign * size.x * 0.28,
    headY,
    center.z - size.z * 0.24
  );

  try {
    const evaluator = createEvaluator();
    const matA = new THREE.MeshStandardMaterial();
    const matB = new THREE.MeshStandardMaterial();

    const humNorm = normalizeForCsg(humerusGeo, 1.0);

    // Oblique elongated wedge-ellipsoid cutter matching the glenoid rim impaction trough
    const cutter = new THREE.IcosahedronGeometry(1, 3);
    const pos = cutter.getAttribute('position');
    const rx = size.x * 0.24;
    const ry = size.y * 0.135;
    const rz = size.z * 0.21;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n = 1 + organicNoise3D(x * 1.8, y * 1.8, z * 1.8) * 0.08;
      pos.setXYZ(i, x * rx * n, y * ry * n, z * rz * n);
    }
    const rot = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.28, -0.58, 0.34));
    cutter.applyMatrix4(rot);
    cutter.translate(defectCenter.x, defectCenter.y, defectCenter.z);
    cutter.computeVertexNormals();
    ensureTriplanarUvs(cutter, 1.2);

    const brushHum = new Brush(humNorm, matA);
    brushHum.updateMatrixWorld();
    const brushCut = new Brush(cutter, matB);
    brushCut.updateMatrixWorld();

    const carved = evaluator.evaluate(brushHum, brushCut, SUBTRACTION);
    const split = splitCsgByMaterialGroup(carved.geometry);

    carved.geometry.dispose();
    humNorm.dispose();
    cutter.dispose();
    matA.dispose();
    matB.dispose();

    const cortCount = split.cortical.getAttribute('position')?.count ?? 0;
    const bedCount = split.cancellous.getAttribute('position')?.count ?? 0;
    if (cortCount > 60 && bedCount > 12) {
      return {
        cortical: split.cortical,
        impactionBed: split.cancellous,
        defectWorldCenter: defectCenter,
        usedCsg: true,
      };
    }

    split.cortical.dispose();
    split.cancellous.dispose();
  } catch {
    // Graceful fallback
  }

  return {
    cortical: humerusGeo.clone(),
    impactionBed: new THREE.BufferGeometry(),
    defectWorldCenter: defectCenter,
    usedCsg: false,
  };
}

/**
 * Shades cortical bone vertices in warm museum ivory (#ede5d6) with a realistic
 * subtle periosteal/subchondral hyperemic gradient right along a fracture cleavage plane,
 * so bone fractures read as genuine anatomical osteology rather than flat colored blocks.
 */
export function shadeFractureLineOnBone(
  geo: THREE.BufferGeometry,
  planeNormal: THREE.Vector3,
  planePoint: THREE.Vector3,
  bandWidth = 0.24,
  edgeHex = '#b95559'
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
    planeNormal.clone().normalize(),
    planePoint
  );
  const existing = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  const base = new THREE.Color('#ede5d6');
  const edgeCol = new THREE.Color(edgeHex);
  const tmp = new THREE.Color();
  const pt = new THREE.Vector3();
  const arr = existing ? new Float32Array(existing.array as Float32Array) : new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    pt.set(pos.getX(i), pos.getY(i), pos.getZ(i));
    const d = Math.abs(plane.distanceToPoint(pt));
    const t = Math.max(0, Math.min(1, 1 - d / Math.max(bandWidth, 0.02)));
    const smooth = t * t * (3 - 2 * t) * 0.62;

    if (existing) {
      tmp.setRGB(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]).lerp(edgeCol, smooth);
    } else {
      tmp.copy(base).lerp(edgeCol, smooth);
    }
    arr[i * 3] = tmp.r;
    arr[i * 3 + 1] = tmp.g;
    arr[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
}

