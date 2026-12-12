import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets + Tapered Neurovascular Engine
// (Circle of Willis, Stroke & Intracranial Hemorrhage 3D Studio)
//
// Design Principle:
// - Translucent Fresnel Glass Cranial Vault (opacity: 0.13) with crisp sculpted
//   Coronal & Lambdoid Suture Ridges + Translucent Cerebral Hemispheres
//   (opacity: 0.18) + Midline Falx Cerebri (opacity: 0.24) let users see RIGHT
//   INSIDE the cranium into the Lateral Ventricles, Basal Ganglia, Complete 3D
//   Circle of Willis, Dural Venous Sinuses, and all 7 Acute Neurovascular
//   Pathologies from every viewing angle.
// - Intraluminal thrombus casts (Right M1 MCA thrombus & Superior Sagittal Sinus
//   CVST thrombus) remain seated STRICTLY INSIDE translucent expanded vessel
//   sleeves across the entire reveal timeline.
//
// Anatomical Coordinate Frame (Right-Handed Three.js, Patient viewed Anterior +Z):
//   -X = Patient RIGHT (Right Hemisphere, Right MCA, Right Basal Ganglia, Right EDH/SDH/ICH)
//   +X = Patient LEFT  (Left Hemisphere, Left MCA, Left Basal Ganglia)
//   +Y = Superior / Cranial (Vertex, Superior Sagittal Sinus, High Convexity)
//   -Y = Inferior / Caudal  (Skull Base, Basilar Trunk, ICA Siphon, Foramen Magnum)
//   +Z = Anterior / Frontal (Frontal Poles, AComm, Anterior Ventricular Horns, Coronal Suture)
//   -Z = Posterior / Occipital (Occipital Poles, Torcula, Transverse Sinuses, Lambdoid Suture)
// ============================================================================

export const STROKE_MM_PER_UNIT = 58.0;

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function sdSphere(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  r: number
): number {
  return Math.hypot(px - cx, py - cy, pz - cz) - r;
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number
): number {
  const x = px - cx;
  const y = py - cy;
  const z = pz - cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / Math.max(k1, 1e-6);
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  ra: number,
  rb: number
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baLenSq = bax * bax + bay * bay + baz * baz;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8)));
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = ra + (rb - ra) * h;
  return Math.hypot(dx, dy, dz) - r;
}

function sdfGrad(sdf: SdfFn, x: number, y: number, z: number, eps: number): [number, number, number] {
  const gx = sdf(x + eps, y, z) - sdf(x - eps, y, z);
  const gy = sdf(x, y + eps, z) - sdf(x, y - eps, z);
  const gz = sdf(x, y, z + eps) - sdf(x, y, z - eps);
  const len = Math.hypot(gx, gy, gz) || 1;
  return [gx / len, gy / len, gz / len];
}

const EDGE_CORNERS: ReadonlyArray<[number, number]> = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CORNER_OFFSETS: ReadonlyArray<[number, number, number]> = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

function extractSurfaceNets(
  sdf: SdfFn,
  minB: [number, number, number],
  maxB: [number, number, number],
  nx: number,
  ny: number,
  nz: number
): THREE.BufferGeometry {
  const dx = (maxB[0] - minB[0]) / (nx - 1);
  const dy = (maxB[1] - minB[1]) / (ny - 1);
  const dz = (maxB[2] - minB[2]) / (nz - 1);

  const vals = new Float32Array(nx * ny * nz);
  const vIdx = (x: number, y: number, z: number) => (z * ny + y) * nx + x;

  for (let iz = 0; iz < nz; iz++) {
    const pz = minB[2] + iz * dz;
    for (let iy = 0; iy < ny; iy++) {
      const py = minB[1] + iy * dy;
      const row = (iz * ny + iy) * nx;
      for (let ix = 0; ix < nx; ix++) {
        vals[row + ix] = sdf(minB[0] + ix * dx, py, pz);
      }
    }
  }

  const cxN = nx - 1;
  const cyN = ny - 1;
  const czN = nz - 1;
  const cellVert = new Int32Array(cxN * cyN * czN).fill(-1);
  const cIdx = (x: number, y: number, z: number) => (z * cyN + y) * cxN + x;

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const gradEps = Math.min(dx, dy, dz) * 0.45;
  const cornerVals = new Float32Array(8);

  for (let iz = 0; iz < czN; iz++) {
    const z0 = minB[2] + iz * dz;
    for (let iy = 0; iy < cyN; iy++) {
      const y0 = minB[1] + iy * dy;
      for (let ix = 0; ix < cxN; ix++) {
        const x0 = minB[0] + ix * dx;
        let hasNeg = false;
        let hasPos = false;
        for (let c = 0; c < 8; c++) {
          const [ox, oy, oz] = CORNER_OFFSETS[c];
          const val = vals[vIdx(ix + ox, iy + oy, iz + oz)];
          cornerVals[c] = val;
          if (val < 0) hasNeg = true;
          else hasPos = true;
        }
        if (!hasNeg || !hasPos) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let crossings = 0;
        for (let e = 0; e < 12; e++) {
          const [c0, c1] = EDGE_CORNERS[e];
          const v0 = cornerVals[c0];
          const v1 = cornerVals[c1];
          if ((v0 < 0) === (v1 < 0)) continue;
          const t = v0 / (v0 - v1);
          const [a0, a1, a2] = CORNER_OFFSETS[c0];
          const [b0, b1, b2] = CORNER_OFFSETS[c1];
          sx += a0 + (b0 - a0) * t;
          sy += a1 + (b1 - a1) * t;
          sz += a2 + (b2 - a2) * t;
          crossings++;
        }
        if (!crossings) continue;

        let px = x0 + (sx / crossings) * dx;
        let py = y0 + (sy / crossings) * dy;
        let pz = z0 + (sz / crossings) * dz;

        for (let iter = 0; iter < 2; iter++) {
          const f = sdf(px, py, pz);
          if (Math.abs(f) < 1e-4) break;
          const [gx, gy, gz] = sdfGrad(sdf, px, py, pz, gradEps);
          const step = Math.max(-dx * 0.45, Math.min(dx * 0.45, f));
          px -= gx * step;
          py -= gy * step;
          pz -= gz * step;
        }

        const [nxV, nyV, nzV] = sdfGrad(sdf, px, py, pz, gradEps);
        const vi = positions.length / 3;
        cellVert[cIdx(ix, iy, iz)] = vi;
        positions.push(px, py, pz);
        normals.push(nxV, nyV, nzV);

        const ax = Math.abs(nxV);
        const ay = Math.abs(nyV);
        const az = Math.abs(nzV);
        if (ax >= ay && ax >= az) uvs.push(pz * 0.85, py * 0.85);
        else if (ay >= ax && ay >= az) uvs.push(px * 0.85, pz * 0.85);
        else uvs.push(px * 0.85, py * 0.85);
      }
    }
  }

  const indices: number[] = [];
  const emitQuad = (v0: number, v1: number, v2: number, v3: number) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;
    const p0x = positions[v0 * 3];
    const p0y = positions[v0 * 3 + 1];
    const p0z = positions[v0 * 3 + 2];
    const e1x = positions[v1 * 3] - p0x;
    const e1y = positions[v1 * 3 + 1] - p0y;
    const e1z = positions[v1 * 3 + 2] - p0z;
    const e2x = positions[v2 * 3] - p0x;
    const e2y = positions[v2 * 3 + 1] - p0y;
    const e2z = positions[v2 * 3 + 2] - p0z;
    const crx = e1y * e2z - e1z * e2y;
    const cry = e1z * e2x - e1x * e2z;
    const crz = e1x * e2y - e1y * e2x;

    const avgNx = normals[v0 * 3] + normals[v1 * 3] + normals[v2 * 3] + normals[v3 * 3];
    const avgNy = normals[v0 * 3 + 1] + normals[v1 * 3 + 1] + normals[v2 * 3 + 1] + normals[v3 * 3 + 1];
    const avgNz = normals[v0 * 3 + 2] + normals[v1 * 3 + 2] + normals[v2 * 3 + 2] + normals[v3 * 3 + 2];

    if (crx * avgNx + cry * avgNy + crz * avgNz >= 0) {
      indices.push(v0, v1, v2, v0, v2, v3);
    } else {
      indices.push(v0, v2, v1, v0, v3, v2);
    }
  };

  for (let iz = 1; iz < nz - 1; iz++) {
    for (let iy = 1; iy < ny - 1; iy++) {
      for (let ix = 1; ix < nx - 1; ix++) {
        const s0 = vals[vIdx(ix, iy, iz)] < 0;
        if (ix < nx - 1 && s0 !== (vals[vIdx(ix + 1, iy, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix, iy - 1, iz - 1)],
            cellVert[cIdx(ix, iy, iz - 1)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy - 1, iz)]
          );
        }
        if (iy < ny - 1 && s0 !== (vals[vIdx(ix, iy + 1, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix - 1, iy, iz - 1)],
            cellVert[cIdx(ix - 1, iy, iz)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy, iz - 1)]
          );
        }
        if (iz < nz - 1 && s0 !== (vals[vIdx(ix, iy, iz + 1)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix - 1, iy - 1, iz)],
            cellVert[cIdx(ix, iy - 1, iz)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix - 1, iy, iz)]
          );
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

// ============================================================================
// Tapered Organic Vascular & Suture Sweeper (Watertight Rounded End-Caps)
// ============================================================================

interface VesselBranchSpec {
  pts: Array<[number, number, number]>;
  rStart: number;
  rEnd: number;
  tubularSegs?: number;
  radialSegs?: number;
  beadedAmp?: number;
  beadedFreq?: number;
  radiusFn?: (u: number, baseR: number) => number;
}

function mergeGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const valid = geos.filter((g) => (g.getAttribute('position')?.count ?? 0) > 0);
  if (valid.length === 0) return new THREE.BufferGeometry();
  if (valid.length === 1) return valid[0];

  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];

  for (const raw of valid) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      else normAll.push(0, 1, 0);
      if (uv) uvAll.push(uv.getX(i), uv.getY(i));
      else uvAll.push(0, 0);
    }
    if (g !== raw) g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  return out;
}

function buildTaperedBranch(spec: VesselBranchSpec, scale = 1.0): THREE.BufferGeometry {
  const vectors = spec.pts.map(([x, y, z]) => new THREE.Vector3(x * scale, y * scale, z * scale));
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.5);
  const segs = spec.tubularSegs ?? 18;
  const radSegs = spec.radialSegs ?? 14;
  const frames = curve.computeFrenetFrames(segs, false);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ringStride = radSegs + 1;
  const pt = new THREE.Vector3();
  const nrm = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, pt);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    let r = (spec.rStart + (spec.rEnd - spec.rStart) * u) * scale;
    if (spec.radiusFn) {
      r = spec.radiusFn(u, r);
    } else if (spec.beadedAmp && spec.beadedFreq) {
      r *= 1 + spec.beadedAmp * Math.sin(u * Math.PI * spec.beadedFreq);
    }

    for (let j = 0; j <= radSegs; j++) {
      const v = (j / radSegs) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);
      nrm
        .set(cosV * N.x + sinV * B.x, cosV * N.y + sinV * B.y, cosV * N.z + sinV * B.z)
        .normalize();
      positions.push(pt.x + nrm.x * r, pt.y + nrm.y * r, pt.z + nrm.z * r);
      normals.push(nrm.x, nrm.y, nrm.z);
      uvs.push(u, j / radSegs);
    }
  }

  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + (j + 1);
      const d = i * ringStride + (j + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const pA = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const pB = new THREE.Vector3(
    positions[ringStride * 3],
    positions[ringStride * 3 + 1],
    positions[ringStride * 3 + 2]
  );
  const pD = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const triN = new THREE.Vector3()
    .subVectors(pD, pA)
    .cross(new THREE.Vector3().subVectors(pB, pA));
  const refN = new THREE.Vector3(normals[0], normals[1], normals[2]);
  if (triN.dot(refN) < 0) {
    for (let k = 0; k < indices.length; k += 3) {
      const tmp = indices[k + 1];
      indices[k + 1] = indices[k + 2];
      indices[k + 2] = tmp;
    }
  }

  const tubeGeo = new THREE.BufferGeometry();
  tubeGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tubeGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  tubeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  tubeGeo.setIndex(indices);

  const r0 = spec.radiusFn ? spec.radiusFn(0, spec.rStart * scale) : spec.rStart * scale;
  const r1 = spec.radiusFn ? spec.radiusFn(1, spec.rEnd * scale) : spec.rEnd * scale;
  const startCap = new THREE.SphereGeometry(r0 * 1.02, 10, 8);
  startCap.translate(vectors[0].x, vectors[0].y, vectors[0].z);
  const endCap = new THREE.SphereGeometry(r1 * 1.02, 10, 8);
  const last = vectors[vectors.length - 1];
  endCap.translate(last.x, last.y, last.z);

  const merged = mergeGeos([tubeGeo, startCap, endCap]);
  tubeGeo.dispose();
  startCap.dispose();
  endCap.dispose();
  return merged;
}

function buildVesselTree(branches: VesselBranchSpec[], scale = 1.0): THREE.BufferGeometry {
  const pieces = branches.map((b) => buildTaperedBranch(b, scale));
  const out = mergeGeos(pieces);
  for (const p of pieces) p.dispose();
  return out;
}

// ============================================================================
// Module-Level Geometry Caches (Cloned on demand for instant < 5ms switching)
// ============================================================================

const craniumCache = new Map<string, THREE.BufferGeometry>();
const sutureCache = new Map<number, THREE.BufferGeometry>();
const brainCache = new Map<string, THREE.BufferGeometry>();
const falxCache = new Map<string, THREE.BufferGeometry>();
const ventricleCache = new Map<string, THREE.BufferGeometry>();
const basalGangliaCache = new Map<number, THREE.BufferGeometry>();
const willisCache = new Map<string, THREE.BufferGeometry>();
const sinusCache = new Map<string, THREE.BufferGeometry>();
const pathologyCache = new Map<string, THREE.BufferGeometry>();

// ============================================================================
// Shared Cranial Vault Analytic Surface Helper
// ============================================================================

/** Canonical outer cranial vault ellipsoid (slightly narrower anteriorly, full parietal bossing). */
function cranialVaultSdf(x: number, y: number, z: number, s: number): number {
  const frontalNarrow = z > 0 ? 1 + 0.10 * (z / (1.42 * s)) : 1;
  const dMain = sdEllipsoid(
    x * frontalNarrow,
    y,
    z,
    0,
    0.16 * s,
    -0.04 * s,
    1.16 * s,
    1.04 * s,
    1.42 * s
  );
  // Subtle occipital bun posteriorly
  const dOccip = sdEllipsoid(x, y, z, 0, -0.02 * s, -0.82 * s, 0.78 * s, 0.62 * s, 0.64 * s);
  let d = smin(dMain, dOccip, 0.18 * s);
  // Open cranial base rim below y = -0.54 so basal Circle of Willis & basilar artery shine clearly
  const baseCut = -0.54 * s - y;
  d = smax(d, baseCut, 0.08 * s);
  return d;
}

// ============================================================================
// 1. Translucent Glass Cranial Vault & Sculpted Coronal / Lambdoid Sutures
// ============================================================================

function buildGlassCranium(scale = 1.0): THREE.BufferGeometry {
  const key = scale.toFixed(3);
  const cached = craniumCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const geo = extractSurfaceNets(
    (x, y, z) => cranialVaultSdf(x, y, z, s),
    [-1.54 * s, -0.92 * s, -1.84 * s],
    [1.54 * s, 1.58 * s, 1.76 * s],
    48,
    40,
    52
  );
  craniumCache.set(key, geo);
  return geo.clone();
}

/**
 * Crisp anatomical Coronal, Lambdoid, and Sagittal Suture Ridges seated flush on
 * the cranial vault — makes EDH (stopping at sutures) vs SDH (crossing sutures)
 * unmistakable at a single glance!
 */
function buildCranialSutures(scale = 1.0): THREE.BufferGeometry {
  const cached = sutureCache.get(scale);
  if (cached) return cached.clone();

  const projectToVault = (x: number, y: number, z: number): [number, number, number] => {
    let px = x;
    let py = y;
    let pz = z;
    for (let i = 0; i < 6; i++) {
      const f = cranialVaultSdf(px, py, pz, 1.0);
      const [gx, gy, gz] = sdfGrad((a, b, c) => cranialVaultSdf(a, b, c, 1.0), px, py, pz, 0.01);
      px -= gx * f;
      py -= gy * f;
      pz -= gz * f;
    }
    return [px * 1.008, py * 1.008, pz * 1.008];
  };

  // Coronal suture: sweeps from Right Pterion -> Bregma -> Left Pterion (~z = +0.26 to +0.44)
  const coronalPts: Array<[number, number, number]> = [];
  for (let i = 0; i <= 14; i++) {
    const t = -1 + (2 * i) / 14; // -1 (right) to +1 (left)
    const ang = t * 1.48;
    const x = Math.sin(ang) * 1.06;
    const y = 0.16 + Math.cos(ang) * 1.02;
    const z = 0.28 + 0.16 * (t * t);
    coronalPts.push(projectToVault(x, y, z));
  }

  // Lambdoid suture: inverted V from Right Asterion -> Lambda -> Left Asterion (~z = -0.66 to -0.96)
  const lambdoidPts: Array<[number, number, number]> = [];
  for (let i = 0; i <= 14; i++) {
    const t = -1 + (2 * i) / 14;
    const absT = Math.abs(t);
    const x = t * 0.96;
    const y = 0.72 - absT * 0.94;
    const z = -0.96 + absT * 0.30;
    lambdoidPts.push(projectToVault(x, y, z));
  }

  // Sagittal suture: midline ridge from Bregma to Lambda
  const sagittalPts: Array<[number, number, number]> = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const z = 0.28 - u * 1.24;
    const y = 1.18 - 0.44 * u * u;
    sagittalPts.push(projectToVault(0, y, z));
  }

  const branches: VesselBranchSpec[] = [
    {
      pts: coronalPts,
      rStart: 0.022,
      rEnd: 0.022,
      tubularSegs: 42,
      radialSegs: 8,
      beadedAmp: 0.16,
      beadedFreq: 22,
    },
    {
      pts: lambdoidPts,
      rStart: 0.022,
      rEnd: 0.022,
      tubularSegs: 42,
      radialSegs: 8,
      beadedAmp: 0.16,
      beadedFreq: 22,
    },
    {
      pts: sagittalPts,
      rStart: 0.017,
      rEnd: 0.017,
      tubularSegs: 26,
      radialSegs: 8,
      beadedAmp: 0.14,
      beadedFreq: 16,
    },
  ];

  const geo = buildVesselTree(branches, scale);
  sutureCache.set(scale, geo);
  return geo.clone();
}

// ============================================================================
// 2. Translucent Sculpted Cerebral Hemispheres (Paired + Gyral Contours)
// ============================================================================

type BrainVariant = 'normal' | 'edh-indent' | 'sdh-shift';

function buildTranslucentCerebralHemispheres(
  scale = 1.0,
  variant: BrainVariant = 'normal'
): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${variant}`;
  const cached = brainCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const brainSdf: SdfFn = (x, y, z) => {
    const shiftX = variant === 'sdh-shift' ? 0.08 * s : 0;
    const sx = x - shiftX;

    // Right (-X) and Left (+X) cerebral hemispheres with frontal, parietal, occipital & temporal poles
    const hemi = (side: number): number => {
      const hx = side * 0.48 * s;
      const dMain = sdEllipsoid(sx, y, z, hx, 0.22 * s, -0.02 * s, 0.56 * s, 0.78 * s, 1.24 * s);
      // Temporal lobe belly projecting inferior-anterior-laterally
      const dTemp = sdEllipsoid(
        sx,
        y,
        z,
        side * 0.64 * s,
        -0.22 * s,
        0.04 * s,
        0.34 * s,
        0.34 * s,
        0.64 * s
      );
      let dh = smin(dMain, dTemp, 0.14 * s);
      // Crisp medial interhemispheric plane separating left & right hemispheres
      const medialCut = side < 0 ? sx + 0.042 * s : -sx + 0.042 * s;
      dh = smax(dh, medialCut, 0.04 * s);
      // Subtle Sylvian fissure indentation laterally
      const dSylvian = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.88 * s,
        -0.14 * s,
        0.48 * s,
        side * 0.94 * s,
        0.12 * s,
        -0.22 * s,
        0.09 * s,
        0.07 * s
      );
      dh = smax(dh, -dSylvian, 0.04 * s);
      return dh;
    };

    let d = Math.min(hemi(-1), hemi(1));

    // Gentle inferior orbital-frontal & tentorial base contour
    const orbitalCut = -0.44 * s - y + 0.12 * Math.max(0, z / s);
    d = smax(d, orbitalCut, 0.10 * s);

    // Subtle organic cortical gyral relief so Fresnel glass highlights show true sulcal curvature
    d += 0.014 * s * Math.sin(x * 11.5) * Math.cos(y * 10.5 + z * 9.5);

    // EDH local convex inward indentation on right temporoparietal cortex
    if (variant === 'edh-indent') {
      const dEdhPress = sdEllipsoid(x, y, z, -1.04 * s, 0.26 * s, -0.14 * s, 0.34 * s, 0.44 * s, 0.42 * s);
      d = smax(d, -dEdhPress, 0.08 * s);
    }

    // SDH broad crescentic compression over right hemisphere convexity
    if (variant === 'sdh-shift') {
      const dSdhPress = sdEllipsoid(x, y, z, -1.06 * s, 0.26 * s, -0.02 * s, 0.28 * s, 0.78 * s, 1.16 * s);
      d = smax(d, -dSdhPress, 0.09 * s);
    }

    return d;
  };

  const geo = extractSurfaceNets(
    brainSdf,
    [-1.44 * s, -0.94 * s, -1.66 * s],
    [1.52 * s, 1.38 * s, 1.62 * s],
    48,
    42,
    52
  );
  brainCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 3. Midline Falx Cerebri (Sickle-Shaped Dural Partition)
// ============================================================================

function buildFalxCerebri(scale = 1.0, bowedLeft = false): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${bowedLeft ? 'bowed' : 'midline'}`;
  const cached = falxCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const falxSdf: SdfFn = (x, y, z) => {
    // Subfalcine shift: falx bows clearly toward patient left (+X) in acute right SDH
    const bowX = bowedLeft
      ? 0.11 *
        s *
        Math.max(0, 1 - (z * z) / (1.32 * s * s)) *
        Math.max(0, 1 - ((y - 0.32 * s) ** 2) / (0.68 * s * s))
      : 0;
    const dSlab = Math.abs(x - bowX) - 0.019 * s;
    const dOuter = sdEllipsoid(0, y, z, 0, 0.16 * s, -0.04 * s, 0.50 * s, 0.92 * s, 1.24 * s);
    // Carve smooth inferior crescentic free margin over the corpus callosum
    const dCallosalArch = sdEllipsoid(0, y, z, 0, -0.18 * s, 0.06 * s, 0.50 * s, 0.54 * s, 0.72 * s);
    const dBase = -0.18 * s - y;
    let d = smax(dSlab, dOuter, 0.02 * s);
    d = smax(d, -dCallosalArch, 0.04 * s);
    d = smax(d, dBase, 0.04 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    falxSdf,
    [-0.22 * s, -0.42 * s, -1.64 * s],
    [0.33 * s, 1.34 * s, 1.56 * s],
    18,
    40,
    50
  );
  falxCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 4. Paired C-Shaped Lateral Ventricles + Midline Third Ventricle
// ============================================================================

type VentricleVariant = 'normal' | 'sdh-shift' | 'sah-hydro' | 'ich-dilated';

function buildLateralVentricles(
  scale = 1.0,
  variant: VentricleVariant = 'normal'
): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${variant}`;
  const cached = ventricleCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const ventSdf: SdfFn = (x, y, z) => {
    const shiftX = variant === 'sdh-shift' ? 0.14 * s : 0;
    const hydroScale = variant === 'sah-hydro' ? 1.44 : 1.0;

    const sideVent = (side: number): number => {
      const isRight = side < 0;
      // Right lateral ventricle compressed in SDH, dilated (translucent) around IVH cast in ICH
      const rScale =
        isRight && variant === 'sdh-shift'
          ? 0.50
          : isRight && variant === 'ich-dilated'
            ? 1.22
            : !isRight && variant === 'sdh-shift'
              ? 1.20
              : 1.0;
      const sx = x - shiftX;

      // Frontal horn sweeping anteriorly and slightly laterally
      const dFrontal = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.07 * s,
        0.18 * s,
        0.22 * s,
        side * 0.18 * s,
        0.14 * s,
        0.54 * s,
        0.072 * s * rScale,
        0.056 * s * rScale * hydroScale
      );
      // Central body arching posteriorly above thalamus
      const dBody = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.07 * s,
        0.18 * s,
        0.22 * s,
        side * 0.15 * s,
        0.18 * s,
        -0.30 * s,
        0.072 * s * rScale,
        0.076 * s * rScale
      );
      // Atrium / Trigone -> Occipital horn
      const dOccip = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.15 * s,
        0.18 * s,
        -0.30 * s,
        side * 0.22 * s,
        0.08 * s,
        -0.66 * s,
        0.076 * s * rScale,
        0.036 * s * rScale
      );
      // Temporal horn curving inferiorly & anteriorly into medial temporal lobe (dilates early in SAH!)
      const dTempCurve = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.17 * s,
        0.14 * s,
        -0.32 * s,
        side * 0.34 * s,
        -0.14 * s,
        -0.18 * s,
        0.054 * s * rScale * hydroScale,
        0.044 * s * rScale * hydroScale
      );
      const dTempTip = sdTaperedCapsule(
        sx,
        y,
        z,
        side * 0.34 * s,
        -0.14 * s,
        -0.18 * s,
        side * 0.36 * s,
        -0.22 * s,
        0.16 * s,
        0.044 * s * rScale * hydroScale,
        0.032 * s * rScale * hydroScale
      );

      let dv = smin(dFrontal, dBody, 0.05 * s);
      dv = smin(dv, dOccip, 0.05 * s);
      dv = smin(dv, dTempCurve, 0.045 * s);
      dv = smin(dv, dTempTip, 0.04 * s);
      return dv;
    };

    const dThird = sdEllipsoid(
      x - shiftX * 0.7,
      y,
      z,
      0,
      -0.04 * s,
      -0.06 * s,
      0.032 * s * hydroScale,
      0.10 * s,
      0.16 * s
    );

    let d = Math.min(sideVent(-1), sideVent(1));
    d = smin(d, dThird, 0.025 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    ventSdf,
    [-0.78 * s, -0.50 * s, -1.04 * s],
    [0.92 * s, 0.50 * s, 0.94 * s],
    38,
    30,
    44
  );
  ventricleCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 5. Deep Basal Ganglia (Caudate + Lentiform Nucleus) & Paired Thalami
// ============================================================================

function buildBasalGangliaAndThalamus(scale = 1.0): THREE.BufferGeometry {
  const cached = basalGangliaCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const bgSdf: SdfFn = (x, y, z) => {
    const ax = Math.abs(x);
    // Caudate Head bulging into lateral wall of frontal horn + arching body
    const dCaudateHead = sdEllipsoid(ax, y, z, 0.17 * s, 0.08 * s, 0.34 * s, 0.08 * s, 0.11 * s, 0.13 * s);
    const dCaudateBody = sdTaperedCapsule(
      ax,
      y,
      z,
      0.17 * s,
      0.12 * s,
      0.30 * s,
      0.22 * s,
      0.12 * s,
      -0.18 * s,
      0.052 * s,
      0.028 * s
    );
    // Lentiform Nucleus (Putamen + Globus Pallidus wedge) lateral to internal capsule
    const dLentiform = sdEllipsoid(ax, y, z, 0.37 * s, -0.02 * s, 0.10 * s, 0.125 * s, 0.155 * s, 0.255 * s);
    // Ovoid Thalamus posteromedial to posterior limb of internal capsule
    const dThalamus = sdEllipsoid(ax, y, z, 0.15 * s, -0.03 * s, -0.18 * s, 0.115 * s, 0.125 * s, 0.195 * s);

    let d = smin(dCaudateHead, dCaudateBody, 0.035 * s);
    d = Math.min(d, dLentiform);
    d = Math.min(d, dThalamus);
    return d;
  };

  const geo = extractSurfaceNets(
    bgSdf,
    [-0.74 * s, -0.38 * s, -0.64 * s],
    [0.74 * s, 0.40 * s, 0.72 * s],
    38,
    28,
    38
  );
  basalGangliaCache.set(scale, geo);
  return geo.clone();
}

// ============================================================================
// 6. Complete 3D Circle of Willis & Major Cerebral Arterial Tree
// ============================================================================

interface WillisOptions {
  omitRightM1?: boolean;
  omitRightDistalMca?: boolean;
  rightIcaStenosis?: boolean;
}

function buildCircleOfWillis(scale = 1.0, opts: WillisOptions = {}): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${opts.omitRightM1 ? 'noRM1' : 'RM1'}:${opts.omitRightDistalMca ? 'noRDist' : 'RDist'}:${opts.rightIcaStenosis ? 'sten' : 'pat'}`;
  const cached = willisCache.get(key);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [];

  // Bilateral Internal Carotid Arteries (Right = -1, Left = +1)
  for (const side of [-1, 1]) {
    const isStenotic = side === -1 && Boolean(opts.rightIcaStenosis);
    branches.push({
      pts: [
        [side * 0.24, -0.78, 0.06],
        [side * 0.22, -0.62, 0.12],
        [side * 0.19, -0.48, 0.21],
        [side * 0.21, -0.37, 0.19],
        [side * 0.22, -0.30, 0.14],
      ],
      rStart: 0.044,
      rEnd: 0.038,
      tubularSegs: 24,
      radialSegs: 14,
      radiusFn: isStenotic
        ? (u, baseR) => {
            // Focal > 85% high-grade proximal right ICA stenosis centered at u = 0.28
            const dist = Math.abs(u - 0.28);
            const pinch = Math.exp(-(dist * dist) / 0.0085);
            return baseR * (1 - 0.72 * pinch);
          }
        : undefined,
    });

    // A1 ACA -> AComm junction
    branches.push({
      pts: [
        [side * 0.22, -0.30, 0.14],
        [side * 0.14, -0.28, 0.25],
        [side * 0.05, -0.26, 0.34],
      ],
      rStart: 0.028,
      rEnd: 0.025,
      tubularSegs: 14,
      radialSegs: 12,
    });

    // A2 / A3 Pericallosal ACA arch curving around corpus callosum genu
    branches.push({
      pts: [
        [side * 0.05, -0.26, 0.34],
        [side * 0.045, -0.06, 0.50],
        [side * 0.042, 0.22, 0.56],
        [side * 0.042, 0.44, 0.30],
        [side * 0.045, 0.48, -0.10],
        [side * 0.052, 0.40, -0.44],
      ],
      rStart: 0.025,
      rEnd: 0.014,
      tubularSegs: 26,
      radialSegs: 10,
    });
    // Callosomarginal branch
    branches.push({
      pts: [
        [side * 0.042, 0.24, 0.54],
        [side * 0.06, 0.52, 0.54],
        [side * 0.08, 0.72, 0.24],
      ],
      rStart: 0.017,
      rEnd: 0.010,
      tubularSegs: 14,
      radialSegs: 8,
    });

    // M1 Horizontal MCA Trunk (omitted on right side during MCA-M1-ASPECTS so translucent sleeve reveals thrombus!)
    if (!(side === -1 && opts.omitRightM1)) {
      branches.push({
        pts: [
          [side * 0.22, -0.30, 0.14],
          [side * 0.42, -0.27, 0.15],
          [side * 0.62, -0.22, 0.12],
        ],
        rStart: 0.036,
        rEnd: 0.030,
        tubularSegs: 16,
        radialSegs: 12,
      });
    }

    // M2 Insular & M3 Opercular MCA Branches
    if (!(side === -1 && opts.omitRightDistalMca)) {
      // Superior M2 division (frontal/precentral opercular sweep)
      branches.push({
        pts: [
          [side * 0.62, -0.22, 0.12],
          [side * 0.74, -0.04, 0.24],
          [side * 0.80, 0.20, 0.34],
          [side * 0.72, 0.44, 0.26],
        ],
        rStart: 0.026,
        rEnd: 0.013,
        tubularSegs: 18,
        radialSegs: 10,
      });
      // Middle M2 insular candelabra branch
      branches.push({
        pts: [
          [side * 0.62, -0.22, 0.12],
          [side * 0.78, -0.02, 0.06],
          [side * 0.86, 0.26, -0.02],
          [side * 0.74, 0.54, -0.10],
        ],
        rStart: 0.024,
        rEnd: 0.012,
        tubularSegs: 18,
        radialSegs: 10,
      });
      // Inferior M2 division (posterior temporal/angular sweep)
      branches.push({
        pts: [
          [side * 0.62, -0.22, 0.12],
          [side * 0.78, -0.14, -0.08],
          [side * 0.84, 0.04, -0.34],
          [side * 0.72, 0.22, -0.56],
        ],
        rStart: 0.025,
        rEnd: 0.012,
        tubularSegs: 18,
        radialSegs: 10,
      });
    }

    // Posterior Communicating Artery (PComm) closing Circle of Willis
    branches.push({
      pts: [
        [side * 0.21, -0.31, 0.12],
        [side * 0.18, -0.32, -0.02],
        [side * 0.14, -0.33, -0.16],
      ],
      rStart: 0.017,
      rEnd: 0.016,
      tubularSegs: 12,
      radialSegs: 10,
    });

    // P1 & P2 Posterior Cerebral Artery (PCA) wrapping midbrain to occipital pole
    branches.push({
      pts: [
        [0, -0.34, -0.14],
        [side * 0.14, -0.33, -0.16],
        [side * 0.28, -0.29, -0.30],
        [side * 0.32, -0.22, -0.54],
        [side * 0.24, -0.12, -0.84],
      ],
      rStart: 0.026,
      rEnd: 0.013,
      tubularSegs: 20,
      radialSegs: 10,
    });

    // Distal Vertebral Artery joining Basilar trunk
    branches.push({
      pts: [
        [side * 0.18, -0.96, -0.34],
        [side * 0.11, -0.86, -0.28],
        [0, -0.78, -0.24],
      ],
      rStart: 0.030,
      rEnd: 0.030,
      tubularSegs: 12,
      radialSegs: 10,
    });
  }

  // Anterior Communicating Artery (AComm) midline bridge
  branches.push({
    pts: [
      [-0.05, -0.26, 0.34],
      [0, -0.26, 0.35],
      [0.05, -0.26, 0.34],
    ],
    rStart: 0.022,
    rEnd: 0.022,
    tubularSegs: 10,
    radialSegs: 10,
  });

  // Midline Basilar Artery trunk ascending along pons/clivus
  branches.push({
    pts: [
      [0, -0.78, -0.24],
      [0, -0.56, -0.19],
      [0, -0.34, -0.14],
    ],
    rStart: 0.038,
    rEnd: 0.036,
    tubularSegs: 14,
    radialSegs: 12,
  });

  const geo = buildVesselTree(branches, scale);
  willisCache.set(key, geo);
  return geo.clone();
}

/** Right distal M2/M3 MCA hypoperfused branches for acute M1 occlusion CTA cutoff visualization. */
function buildRightDistalMcaBranches(scale = 1.0): THREE.BufferGeometry {
  const key = `rdist:${scale.toFixed(3)}`;
  const cached = pathologyCache.get(key);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [
    {
      pts: [
        [-0.62, -0.22, 0.13],
        [-0.74, -0.04, 0.24],
        [-0.80, 0.20, 0.34],
        [-0.72, 0.44, 0.26],
      ],
      rStart: 0.019,
      rEnd: 0.009,
      tubularSegs: 16,
      radialSegs: 10,
    },
    {
      pts: [
        [-0.62, -0.22, 0.13],
        [-0.78, -0.02, 0.06],
        [-0.86, 0.26, -0.02],
        [-0.74, 0.54, -0.10],
      ],
      rStart: 0.018,
      rEnd: 0.009,
      tubularSegs: 16,
      radialSegs: 10,
    },
    {
      pts: [
        [-0.62, -0.22, 0.13],
        [-0.78, -0.14, -0.08],
        [-0.84, 0.04, -0.34],
        [-0.72, 0.22, -0.56],
      ],
      rStart: 0.018,
      rEnd: 0.009,
      tubularSegs: 16,
      radialSegs: 10,
    },
  ];
  const geo = buildVesselTree(branches, scale);
  pathologyCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 7. Superior Sagittal, Straight & Transverse/Sigmoid Dural Venous Sinuses
// ============================================================================

function buildDuralVenousSinuses(scale = 1.0, omitPosteriorSss = false): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${omitPosteriorSss ? 'openSSS' : 'fullSSS'}`;
  const cached = sinusCache.get(key);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [];

  if (!omitPosteriorSss) {
    // Full patent Superior Sagittal Sinus from anterior frontal crest to Torcula
    branches.push({
      pts: [
        [0, 0.24, 1.12],
        [0, 0.78, 0.84],
        [0, 1.08, 0.24],
        [0, 1.04, -0.34],
        [0, 0.72, -0.92],
        [0, 0.34, -1.20],
        [0, -0.04, -1.24],
      ],
      rStart: 0.032,
      rEnd: 0.068,
      tubularSegs: 34,
      radialSegs: 14,
    });
  } else {
    // Anterior patent SSS segment only (mid-to-posterior SSS replaced by translucent CVST sleeve!)
    branches.push({
      pts: [
        [0, 0.24, 1.12],
        [0, 0.78, 0.84],
        [0, 1.08, 0.26],
      ],
      rStart: 0.032,
      rEnd: 0.052,
      tubularSegs: 16,
      radialSegs: 12,
    });
  }

  // Straight Sinus & Internal Cerebral Vein arch to Torcula
  branches.push({
    pts: [
      [0, 0.08, -0.18],
      [0, 0.09, -0.44],
      [0, 0.03, -0.82],
      [0, -0.04, -1.24],
    ],
    rStart: 0.022,
    rEnd: 0.044,
    tubularSegs: 16,
    radialSegs: 10,
  });

  // Bilateral Transverse & Sigmoid Sinuses (Right classically slightly dominant)
  for (const side of [-1, 1]) {
    const dom = side === -1 ? 1.08 : 0.92;
    branches.push({
      pts: [
        [0, -0.04, -1.24],
        [side * 0.44, -0.10, -1.14],
        [side * 0.80, -0.18, -0.84],
        [side * 0.90, -0.28, -0.54],
        [side * 0.82, -0.52, -0.38],
      ],
      rStart: 0.054 * dom,
      rEnd: 0.042 * dom,
      tubularSegs: 22,
      radialSegs: 12,
    });
  }

  const geo = buildVesselTree(branches, scale);
  sinusCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 8. Fellowship Pathology Sculptors (All 7 Acute Neurovascular Pathologies)
// ============================================================================

/** TYPE 2: Acute Right M1 MCA Occlusion — Translucent Expanded M1 Sleeve + Intraluminal Thrombus + ASPECTS Wedge */
function buildMcaM1Parts(scale = 1.0): {
  m1Sleeve: THREE.BufferGeometry;
  m1Thrombus: THREE.BufferGeometry;
  aspectsWedge: THREE.BufferGeometry;
  insularRibbon: THREE.BufferGeometry;
} {
  const s = scale;
  const kSleeve = `m1-sleeve:${s.toFixed(3)}`;
  let m1Sleeve = pathologyCache.get(kSleeve);
  if (!m1Sleeve) {
    // Slightly expanded translucent Right M1 outer vessel sleeve so users see straight inside!
    m1Sleeve = buildTaperedBranch(
      {
        pts: [
          [-0.22, -0.30, 0.14],
          [-0.42, -0.27, 0.16],
          [-0.62, -0.22, 0.13],
        ],
        rStart: 0.078,
        rEnd: 0.072,
        tubularSegs: 18,
        radialSegs: 16,
      },
      s
    );
    pathologyCache.set(kSleeve, m1Sleeve);
  }

  const kThrombus = `m1-thrombus:${s.toFixed(3)}`;
  let m1Thrombus = pathologyCache.get(kThrombus);
  if (!m1Thrombus) {
    // Unmistakable hyperdense M1 thrombus cast seated STRICTLY INSIDE the translucent M1 sleeve
    m1Thrombus = buildTaperedBranch(
      {
        pts: [
          [-0.245, -0.296, 0.143],
          [-0.42, -0.27, 0.158],
          [-0.595, -0.226, 0.128],
        ],
        rStart: 0.056,
        rEnd: 0.050,
        tubularSegs: 18,
        radialSegs: 14,
        beadedAmp: 0.09,
        beadedFreq: 6,
      },
      s
    );
    pathologyCache.set(kThrombus, m1Thrombus);
  }

  const kWedge = `m1-aspects-wedge:${s.toFixed(3)}`;
  let aspectsWedge = pathologyCache.get(kWedge);
  if (!aspectsWedge) {
    // Sleek Right MCA ASPECTS vascular territory positioned posterior-superior so it NEVER obscures the front-facing M1 clot!
    const wedgeSdf: SdfFn = (x, y, z) => {
      const dOuter = sdEllipsoid(x, y, z, -0.66 * s, 0.28 * s, -0.14 * s, 0.28 * s, 0.34 * s, 0.44 * s);
      // Trim inferiorly above the M1 horizontal trunk & anteriorly behind the front camera sightline
      let d = smax(dOuter, -0.02 * s - y, 0.05 * s);
      d = smax(d, z - 0.24 * s, 0.06 * s);
      // Trim inside right cerebral hemisphere contour
      const dBrainClip = sdEllipsoid(x, y, z, -0.48 * s, 0.20 * s, -0.02 * s, 0.50 * s, 0.70 * s, 1.14 * s);
      d = smax(d, dBrainClip, 0.05 * s);
      return d;
    };
    aspectsWedge = extractSurfaceNets(
      wedgeSdf,
      [-1.18 * s, -0.26 * s, -0.84 * s],
      [-0.14 * s, 0.86 * s, 0.48 * s],
      30,
      30,
      34
    );
    pathologyCache.set(kWedge, aspectsWedge);
  }

  const kRibbon = `m1-insular-ribbon:${s.toFixed(3)}`;
  let insularRibbon = pathologyCache.get(kRibbon);
  if (!insularRibbon) {
    // Sleek ASPECTS "Insular Ribbon Sign" tucked anatomically in the posterior-lateral insula (clear of M1 sightline)
    const ribbonSdf: SdfFn = (x, y, z) =>
      sdEllipsoid(x, y, z, -0.58 * s, 0.08 * s, -0.08 * s, 0.055 * s, 0.18 * s, 0.24 * s);
    insularRibbon = extractSurfaceNets(
      ribbonSdf,
      [-0.80 * s, -0.26 * s, -0.48 * s],
      [-0.36 * s, 0.42 * s, 0.32 * s],
      20,
      24,
      28
    );
    pathologyCache.set(kRibbon, insularRibbon);
  }

  return {
    m1Sleeve: m1Sleeve.clone(),
    m1Thrombus: m1Thrombus.clone(),
    aspectsWedge: aspectsWedge.clone(),
    insularRibbon: insularRibbon.clone(),
  };
}

/** TYPE 3: Borderzone ("String of Pearls") Watershed Infarct + Proximal Right ICA Stenosis Plaque */
function buildWatershedParts(scale = 1.0): {
  icaPlaque: THREE.BufferGeometry;
  stringOfPearls: THREE.BufferGeometry;
  corticalBorderzone: THREE.BufferGeometry;
} {
  const s = scale;
  const kPlaque = `ws-plaque:${s.toFixed(3)}`;
  let icaPlaque = pathologyCache.get(kPlaque);
  if (!icaPlaque) {
    // High-grade focal atherosclerotic stenosis collar encasing the proximal right ICA pinch
    const plaqueSdf: SdfFn = (x, y, z) => {
      const dOuter = sdEllipsoid(x, y, z, -0.23 * s, -0.61 * s, 0.12 * s, 0.102 * s, 0.128 * s, 0.104 * s);
      const dLumen = sdTaperedCapsule(
        x,
        y,
        z,
        -0.24 * s,
        -0.78 * s,
        0.06 * s,
        -0.21 * s,
        -0.48 * s,
        0.20 * s,
        0.022 * s,
        0.022 * s
      );
      return smax(dOuter, -dLumen, 0.012 * s);
    };
    icaPlaque = extractSurfaceNets(
      plaqueSdf,
      [-0.44 * s, -0.86 * s, -0.10 * s],
      [-0.02 * s, -0.36 * s, 0.34 * s],
      24,
      26,
      24
    );
    pathologyCache.set(kPlaque, icaPlaque);
  }

  const kPearls = `ws-pearls:${s.toFixed(3)}`;
  let stringOfPearls = pathologyCache.get(kPearls);
  if (!stringOfPearls) {
    // Distinct 6-bead Internal Borderzone "String of Pearls" chain along right centrum semiovale / corona radiata
    const centers: Array<[number, number, number, number]> = [
      [-0.35, 0.40, 0.56, 0.092],
      [-0.40, 0.48, 0.34, 0.102],
      [-0.43, 0.54, 0.11, 0.106],
      [-0.43, 0.54, -0.13, 0.106],
      [-0.41, 0.48, -0.36, 0.102],
      [-0.36, 0.38, -0.58, 0.094],
    ];
    const pearlsSdf: SdfFn = (x, y, z) => {
      let d = 1e6;
      for (const [cx, cy, cz, r] of centers) {
        const dp = sdEllipsoid(x, y, z, cx * s, cy * s, cz * s, r * s * 0.94, r * s * 0.90, r * s * 1.02);
        d = smin(d, dp, 0.016 * s);
      }
      return d;
    };
    stringOfPearls = extractSurfaceNets(
      pearlsSdf,
      [-0.72 * s, 0.10 * s, -0.92 * s],
      [-0.08 * s, 0.84 * s, 0.90 * s],
      28,
      28,
      52
    );
    pathologyCache.set(kPearls, stringOfPearls);
  }

  const kCort = `ws-cortical:${s.toFixed(3)}`;
  let corticalBorderzone = pathologyCache.get(kCort);
  if (!corticalBorderzone) {
    // Anterior (ACA-MCA) & Posterior (MCA-PCA) external cortical borderzone wedges
    const cortSdf: SdfFn = (x, y, z) => {
      const dAnt = sdEllipsoid(x, y, z, -0.44 * s, 0.52 * s, 0.74 * s, 0.14 * s, 0.16 * s, 0.16 * s);
      const dPost = sdEllipsoid(x, y, z, -0.46 * s, 0.36 * s, -0.82 * s, 0.16 * s, 0.18 * s, 0.18 * s);
      return Math.min(dAnt, dPost);
    };
    corticalBorderzone = extractSurfaceNets(
      cortSdf,
      [-0.82 * s, -0.04 * s, -1.26 * s],
      [-0.10 * s, 0.90 * s, 1.16 * s],
      26,
      28,
      48
    );
    pathologyCache.set(kCort, corticalBorderzone);
  }

  return {
    icaPlaque: icaPlaque.clone(),
    stringOfPearls: stringOfPearls.clone(),
    corticalBorderzone: corticalBorderzone.clone(),
  };
}

/** TYPE 4: Acute Arterial Epidural Hematoma (EDH) — Biconvex Lens Bounded STRICTLY by Coronal & Lambdoid Sutures */
function buildEdhParts(scale = 1.0): {
  biconvexMass: THREE.BufferGeometry;
  tornMma: THREE.BufferGeometry;
  calvarialWindow: THREE.BufferGeometry;
  fractureLine: THREE.BufferGeometry;
} {
  const s = scale;
  const kMass = `edh-mass:${s.toFixed(3)}`;
  let biconvexMass = pathologyCache.get(kMass);
  if (!biconvexMass) {
    // Plump biconvex / lentiform arterial mass strictly contained between coronal (z ~ +0.28) and lambdoid (z ~ -0.60) sutures!
    const edhSdf: SdfFn = (x, y, z) => {
      // Inner table outer convex face follows the skull vault tightly
      const dSkull = cranialVaultSdf(x, y, z, s) + 0.025 * s;
      // Medial biconvex dural belly bulging inward toward the right hemisphere
      const dLens = sdEllipsoid(x, y, z, -0.96 * s, 0.24 * s, -0.16 * s, 0.30 * s, 0.44 * s, 0.42 * s);
      let d = smax(dSkull, dLens, 0.045 * s);
      // Hard dural suture boundaries: stop cleanly posterior to Coronal Suture & anterior to Lambdoid Suture!
      const coronalStop = z - 0.26 * s;
      const lambdoidStop = -0.58 * s - z;
      d = smax(d, coronalStop, 0.055 * s);
      d = smax(d, lambdoidStop, 0.055 * s);
      return d;
    };
    biconvexMass = extractSurfaceNets(
      edhSdf,
      [-1.38 * s, -0.44 * s, -0.82 * s],
      [-0.44 * s, 0.92 * s, 0.49 * s],
      32,
      36,
      38
    );
    pathologyCache.set(kMass, biconvexMass);
  }

  const kMma = `edh-mma:${s.toFixed(3)}`;
  let tornMma = pathologyCache.get(kMma);
  if (!tornMma) {
    // Bright lacerated right Middle Meningeal Artery rising from foramen spinosum along anteroinferior EDH border
    tornMma = buildVesselTree(
      [
        {
          pts: [
            [-0.58, -0.54, 0.02],
            [-0.86, -0.34, 0.08],
            [-1.06, -0.06, 0.06],
            [-1.09, 0.22, -0.08],
          ],
          rStart: 0.027,
          rEnd: 0.019,
          tubularSegs: 20,
          radialSegs: 10,
        },
        {
          pts: [
            [-1.06, -0.06, 0.06],
            [-1.07, 0.14, -0.26],
            [-0.99, 0.36, -0.44],
          ],
          rStart: 0.019,
          rEnd: 0.013,
          tubularSegs: 14,
          radialSegs: 8,
        },
      ],
      s
    );
    pathologyCache.set(kMma, tornMma);
  }

  const kWindow = `edh-window:${s.toFixed(3)}`;
  let calvarialWindow = pathologyCache.get(kWindow);
  if (!calvarialWindow) {
    // Smooth translucent right temporoparietal calvarial bone window directly overlying the EDH & MMA groove
    const winSdf: SdfFn = (x, y, z) => {
      const dVault = cranialVaultSdf(x, y, z, s);
      const dShell = Math.abs(dVault) - 0.026 * s;
      const dPatch = sdEllipsoid(x, y, z, -1.06 * s, 0.24 * s, -0.16 * s, 0.34 * s, 0.36 * s, 0.36 * s);
      return smax(dShell, dPatch, 0.025 * s);
    };
    calvarialWindow = extractSurfaceNets(
      winSdf,
      [-1.40 * s, -0.34 * s, -0.74 * s],
      [-0.50 * s, 0.82 * s, 0.42 * s],
      28,
      32,
      32
    );
    pathologyCache.set(kWindow, calvarialWindow);
  }

  const kFrac = `edh-fracture-line:${s.toFixed(3)}`;
  let fractureLine = pathologyCache.get(kFrac);
  if (!fractureLine) {
    // Crisp golden-amber linear temporal bone fracture hairline projected cleanly to 1.015x vault surface
    const projectVault = (x: number, y: number, z: number): [number, number, number] => {
      let px = x;
      let py = y;
      let pz = z;
      for (let i = 0; i < 6; i++) {
        const f = cranialVaultSdf(px, py, pz, 1.0);
        const [gx, gy, gz] = sdfGrad((a, b, c) => cranialVaultSdf(a, b, c, 1.0), px, py, pz, 0.01);
        px -= gx * f;
        py -= gy * f;
        pz -= gz * f;
      }
      return [px * 1.015, py * 1.015, pz * 1.015];
    };
    const fracPts: Array<[number, number, number]> = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const z = 0.16 - u * 0.62;
      const y = 0.10 + u * 0.26 + 0.025 * Math.sin(u * Math.PI * 2);
      fracPts.push(projectVault(-1.12, y, z));
    }
    fractureLine = buildVesselTree(
      [
        {
          pts: fracPts,
          rStart: 0.014,
          rEnd: 0.014,
          tubularSegs: 28,
          radialSegs: 8,
        },
      ],
      s
    );
    pathologyCache.set(kFrac, fractureLine);
  }

  return {
    biconvexMass: biconvexMass.clone(),
    tornMma: tornMma.clone(),
    calvarialWindow: calvarialWindow.clone(),
    fractureLine: fractureLine.clone(),
  };
}

/** TYPE 5: Acute Venous Subdural Hematoma (SDH) — Sweeping Crescent Crossing Sutures & Stopping at Falx */
function buildSdhParts(scale = 1.0): {
  crescentLayer: THREE.BufferGeometry;
  bridgingVeins: THREE.BufferGeometry;
} {
  const s = scale;
  const kCrescent = `sdh-crescent:${s.toFixed(3)}`;
  let crescentLayer = pathologyCache.get(kCrescent);
  if (!crescentLayer) {
    // Sweeping concavo-convex venous crescent draping right frontal -> parietal -> occipital convexity
    // Unmistakably CROSSES BOTH Coronal & Lambdoid Sutures, stops cleanly at Midline Falx Cerebri!
    const sdhSdf: SdfFn = (x, y, z) => {
      const dOuter = cranialVaultSdf(x, y, z, s) + 0.022 * s;
      // Inner concave face offset inward along the right convexity (crescent thickness ~0.15 units max)
      const dInner = sdEllipsoid(x, y, z, -0.02 * s, 0.12 * s, -0.04 * s, 0.99 * s, 0.89 * s, 1.27 * s);
      let d = smax(dOuter, -dInner, 0.04 * s);
      // Restrict cleanly to right hemisphere (-X), stopping dead at midline falx (x <= -0.055)
      const falxStop = x + 0.055 * s;
      d = smax(d, falxStop, 0.045 * s);
      // Trim gracefully above tentorial / temporal floor
      const floorCut = -0.32 * s - y;
      d = smax(d, floorCut, 0.06 * s);
      // Front-to-back extent sweeps boldly from frontal pole (+1.14) across both sutures to occipital pole (-1.18)
      const zExt = sdEllipsoid(x, y, z, -0.68 * s, 0.28 * s, -0.02 * s, 0.72 * s, 0.92 * s, 1.24 * s);
      d = smax(d, zExt, 0.06 * s);
      return d;
    };
    crescentLayer = extractSurfaceNets(
      sdhSdf,
      [-1.42 * s, -0.60 * s, -1.52 * s],
      [0.22 * s, 1.46 * s, 1.48 * s],
      38,
      42,
      50
    );
    pathologyCache.set(kCrescent, crescentLayer);
  }

  const kVeins = `sdh-bridging:${s.toFixed(3)}`;
  let bridgingVeins = pathologyCache.get(kVeins);
  if (!bridgingVeins) {
    // Stretched / avulsed superior cortical bridging veins entering Superior Sagittal Sinus
    bridgingVeins = buildVesselTree(
      [
        {
          pts: [
            [-0.24, 0.88, 0.36],
            [-0.14, 0.98, 0.30],
            [-0.02, 1.06, 0.24],
          ],
          rStart: 0.022,
          rEnd: 0.016,
          tubularSegs: 12,
          radialSegs: 8,
        },
        {
          pts: [
            [-0.28, 0.86, -0.14],
            [-0.16, 0.98, -0.22],
            [-0.02, 1.03, -0.28],
          ],
          rStart: 0.023,
          rEnd: 0.017,
          tubularSegs: 12,
          radialSegs: 8,
        },
        {
          pts: [
            [-0.26, 0.74, -0.62],
            [-0.14, 0.82, -0.72],
            [-0.02, 0.86, -0.76],
          ],
          rStart: 0.021,
          rEnd: 0.015,
          tubularSegs: 12,
          radialSegs: 8,
        },
      ],
      s
    );
    pathologyCache.set(kVeins, bridgingVeins);
  }

  return {
    crescentLayer: crescentLayer.clone(),
    bridgingVeins: bridgingVeins.clone(),
  };
}

/** TYPE 6: Ruptured AComm Saccular Aneurysm & Star-Shaped Basal Cistern SAH */
function buildSahParts(scale = 1.0): {
  aneurysmNeckBase: THREE.BufferGeometry;
  aneurysmRuptureCap: THREE.BufferGeometry;
  basalCisternStar: THREE.BufferGeometry;
} {
  const s = scale;
  const kBase = `sah-aneurysm-base:${s.toFixed(3)}`;
  let aneurysmNeckBase = pathologyCache.get(kBase);
  if (!aneurysmNeckBase) {
    // Complete unmistakable plump saccular berry aneurysm dome projecting anterosuperiorly off AComm ([0, -0.26, 0.35])
    const baseSdf: SdfFn = (x, y, z) => {
      const dNeck = sdTaperedCapsule(
        x,
        y,
        z,
        0,
        -0.26 * s,
        0.35 * s,
        0.01 * s,
        -0.17 * s,
        0.43 * s,
        0.036 * s,
        0.088 * s
      );
      const dSac = sdEllipsoid(x, y, z, 0.01 * s, -0.10 * s, 0.50 * s, 0.128 * s, 0.136 * s, 0.138 * s);
      return smin(dNeck, dSac, 0.034 * s);
    };
    aneurysmNeckBase = extractSurfaceNets(
      baseSdf,
      [-0.28 * s, -0.46 * s, 0.16 * s],
      [0.30 * s, 0.20 * s, 0.80 * s],
      28,
      28,
      28
    );
    pathologyCache.set(kBase, aneurysmNeckBase);
  }

  const kCap = `sah-rupture-cap:${s.toFixed(3)}`;
  let aneurysmRuptureCap = pathologyCache.get(kCap);
  if (!aneurysmRuptureCap) {
    // Distinct sharp crimson daughter rupture bleb ("Murphy tit") projecting anterosuperiorly off the golden dome apex
    const capSdf: SdfFn = (x, y, z) => {
      const dCollar = sdTaperedCapsule(
        x,
        y,
        z,
        0.014 * s,
        -0.015 * s,
        0.575 * s,
        0.022 * s,
        0.048 * s,
        0.635 * s,
        0.046 * s,
        0.036 * s
      );
      const dTip = sdSphere(x, y, z, 0.024 * s, 0.056 * s, 0.642 * s, 0.046 * s);
      return smin(dCollar, dTip, 0.020 * s);
    };
    aneurysmRuptureCap = extractSurfaceNets(
      capSdf,
      [-0.18 * s, -0.20 * s, 0.40 * s],
      [0.22 * s, 0.24 * s, 0.82 * s],
      24,
      24,
      24
    );
    pathologyCache.set(kCap, aneurysmRuptureCap);
  }

  const kStar = `sah-star-cisterns:${s.toFixed(3)}`;
  let basalCisternStar = pathologyCache.get(kStar);
  if (!basalCisternStar) {
    // Crisp, bold 5-pointed star-shaped ("Pentagram") translucent crimson SAH sheet radiating cleanly
    // into the anterior interhemispheric fissure, bilateral Sylvian fissures, and perimesencephalic cisterns!
    const starSdf: SdfFn = (x, y, z) => {
      // Central suprasellar pentagon sheet seated cleanly below the golden AComm aneurysm dome
      const dCenter = sdEllipsoid(x, y, z, 0, -0.34 * s, 0.10 * s, 0.27 * s, 0.062 * s, 0.28 * s);
      // Ray 1: Anterior interhemispheric limb
      const dAntLimb = sdTaperedCapsule(x, y, z, 0, -0.33 * s, 0.20 * s, 0, -0.24 * s, 0.85 * s, 0.080 * s, 0.036 * s);
      // Ray 2 & 3: Bilateral Sylvian fissure limbs sweeping cleanly outward around M1 trunks
      const dRightSyl = sdTaperedCapsule(x, y, z, -0.14 * s, -0.33 * s, 0.14 * s, -0.86 * s, -0.17 * s, 0.16 * s, 0.086 * s, 0.042 * s);
      const dLeftSyl = sdTaperedCapsule(x, y, z, 0.14 * s, -0.33 * s, 0.14 * s, 0.86 * s, -0.17 * s, 0.16 * s, 0.086 * s, 0.042 * s);
      // Ray 4 & 5: Bilateral Ambient / Perimesencephalic limbs wrapping midbrain posteriorly
      const dRightAmb = sdTaperedCapsule(x, y, z, -0.10 * s, -0.35 * s, 0.00, -0.42 * s, -0.31 * s, -0.52 * s, 0.072 * s, 0.036 * s);
      const dLeftAmb = sdTaperedCapsule(x, y, z, 0.10 * s, -0.35 * s, 0.00, 0.42 * s, -0.31 * s, -0.52 * s, 0.072 * s, 0.036 * s);
      // Interpeduncular cistern pocket
      const dInterped = sdEllipsoid(x, y, z, 0, -0.36 * s, -0.12 * s, 0.13 * s, 0.058 * s, 0.13 * s);

      let d = smin(dCenter, dAntLimb, 0.065 * s);
      d = smin(d, dRightSyl, 0.065 * s);
      d = smin(d, dLeftSyl, 0.065 * s);
      d = smin(d, dRightAmb, 0.060 * s);
      d = smin(d, dLeftAmb, 0.060 * s);
      d = smin(d, dInterped, 0.050 * s);
      return d;
    };
    basalCisternStar = extractSurfaceNets(
      starSdf,
      [-1.20 * s, -0.58 * s, -0.84 * s],
      [1.20 * s, 0.04 * s, 1.18 * s],
      48,
      24,
      46
    );
    pathologyCache.set(kStar, basalCisternStar);
  }

  return {
    aneurysmNeckBase: aneurysmNeckBase.clone(),
    aneurysmRuptureCap: aneurysmRuptureCap.clone(),
    basalCisternStar: basalCisternStar.clone(),
  };
}

/** TYPE 7: Hypertensive Right Putaminal ICH + Intraventricular Rupture (IVH) + Golden-Amber Edema Cuff */
function buildIchParts(scale = 1.0): {
  putaminalCore: THREE.BufferGeometry;
  ivhCast: THREE.BufferGeometry;
  edemaCuff: THREE.BufferGeometry;
  lenticulostriate: THREE.BufferGeometry;
} {
  const s = scale;
  const kCore = `ich-core:${s.toFixed(3)}`;
  let putaminalCore = pathologyCache.get(kCore);
  if (!putaminalCore) {
    // Plump ovoid hypertensive parenchymal hematoma centered in right putamen / lentiform nucleus
    const coreSdf: SdfFn = (x, y, z) => {
      const dMain = sdEllipsoid(x, y, z, -0.40 * s, -0.01 * s, 0.08 * s, 0.21 * s, 0.24 * s, 0.29 * s);
      const dLobe = sdSphere(x, y, z, -0.46 * s, 0.08 * s, -0.04 * s, 0.14 * s);
      return smin(dMain, dLobe, 0.08 * s);
    };
    putaminalCore = extractSurfaceNets(
      coreSdf,
      [-0.82 * s, -0.44 * s, -0.42 * s],
      [0.00, 0.42 * s, 0.58 * s],
      30,
      30,
      32
    );
    pathologyCache.set(kCore, putaminalCore);
  }

  const kIvh = `ich-ivh:${s.toFixed(3)}`;
  let ivhCast = pathologyCache.get(kIvh);
  if (!ivhCast) {
    // Medial rupture tract across internal capsule + clear crimson IVH cast inside translucent dilated right lateral ventricle
    const ivhSdf: SdfFn = (x, y, z) => {
      const dTract = sdTaperedCapsule(
        x,
        y,
        z,
        -0.28 * s,
        0.04 * s,
        0.10 * s,
        -0.11 * s,
        0.16 * s,
        0.16 * s,
        0.078 * s,
        0.060 * s
      );
      const dFrontHorn = sdTaperedCapsule(
        x,
        y,
        z,
        -0.09 * s,
        0.17 * s,
        0.18 * s,
        -0.17 * s,
        0.14 * s,
        0.48 * s,
        0.058 * s,
        0.046 * s
      );
      const dBodyCast = sdTaperedCapsule(
        x,
        y,
        z,
        -0.09 * s,
        0.17 * s,
        0.18 * s,
        -0.15 * s,
        0.17 * s,
        -0.28 * s,
        0.058 * s,
        0.060 * s
      );
      // Dependent blood-CSF layering in posterior right occipital horn!
      const dOccipPool = sdTaperedCapsule(
        x,
        y,
        z,
        -0.15 * s,
        0.16 * s,
        -0.28 * s,
        -0.21 * s,
        0.08 * s,
        -0.60 * s,
        0.058 * s,
        0.036 * s
      );
      let d = smin(dTract, dFrontHorn, 0.04 * s);
      d = smin(d, dBodyCast, 0.04 * s);
      d = smin(d, dOccipPool, 0.04 * s);
      return d;
    };
    ivhCast = extractSurfaceNets(
      ivhSdf,
      [-0.52 * s, -0.16 * s, -0.84 * s],
      [0.14 * s, 0.40 * s, 0.72 * s],
      26,
      24,
      38
    );
    pathologyCache.set(kIvh, ivhCast);
  }

  const kEdema = `ich-edema:${s.toFixed(3)}`;
  let edemaCuff = pathologyCache.get(kEdema);
  if (!edemaCuff) {
    // Warm golden translucent perihematomal edema cuff cradling the putaminal hematoma
    const edSdf: SdfFn = (x, y, z) =>
      sdEllipsoid(x, y, z, -0.42 * s, 0.00, 0.07 * s, 0.30 * s, 0.33 * s, 0.39 * s);
    edemaCuff = extractSurfaceNets(
      edSdf,
      [-0.92 * s, -0.52 * s, -0.52 * s],
      [0.08 * s, 0.52 * s, 0.66 * s],
      28,
      28,
      30
    );
    pathologyCache.set(kEdema, edemaCuff);
  }

  const kPerf = `ich-perf:${s.toFixed(3)}`;
  let lenticulostriate = pathologyCache.get(kPerf);
  if (!lenticulostriate) {
    // Torn lateral lenticulostriate perforator ascending from right M1 trunk into right putamen
    lenticulostriate = buildVesselTree(
      [
        {
          pts: [
            [-0.38, -0.27, 0.14],
            [-0.40, -0.18, 0.12],
            [-0.41, -0.08, 0.10],
          ],
          rStart: 0.018,
          rEnd: 0.015,
          tubularSegs: 14,
          radialSegs: 10,
          beadedAmp: 0.22,
          beadedFreq: 5,
        },
        {
          pts: [
            [-0.45, -0.26, 0.13],
            [-0.47, -0.15, 0.08],
            [-0.46, -0.05, 0.06],
          ],
          rStart: 0.015,
          rEnd: 0.012,
          tubularSegs: 12,
          radialSegs: 8,
        },
      ],
      s
    );
    pathologyCache.set(kPerf, lenticulostriate);
  }

  return {
    putaminalCore: putaminalCore.clone(),
    ivhCast: ivhCast.clone(),
    edemaCuff: edemaCuff.clone(),
    lenticulostriate: lenticulostriate.clone(),
  };
}

/** TYPE 8: Superior Sagittal Sinus Thrombosis (CVST) — Translucent Open-Window SSS Sleeve + Intraluminal Thrombus + Empty Delta + Venous Infarct */
function buildCvstParts(scale = 1.0): {
  sssSleeve: THREE.BufferGeometry;
  sssThrombus: THREE.BufferGeometry;
  emptyDeltaRim: THREE.BufferGeometry;
  venousInfarct: THREE.BufferGeometry;
  venousEdema: THREE.BufferGeometry;
  corticalCordVein: THREE.BufferGeometry;
} {
  const s = scale;
  const sssPts: Array<[number, number, number]> = [
    [0, 1.08, 0.26],
    [0, 1.04, -0.34],
    [0, 0.72, -0.92],
    [0, 0.34, -1.20],
    [0, -0.04, -1.24],
  ];

  const kSleeve = `cvst-sleeve:${s.toFixed(3)}`;
  let sssSleeve = pathologyCache.get(kSleeve);
  if (!sssSleeve) {
    // Expanded translucent Superior Sagittal Sinus wall sleeve (shows thrombus STRICTLY INSIDE lumen!)
    sssSleeve = buildTaperedBranch(
      {
        pts: sssPts,
        rStart: 0.082,
        rEnd: 0.106,
        tubularSegs: 28,
        radialSegs: 16,
      },
      s
    );
    pathologyCache.set(kSleeve, sssSleeve);
  }

  const kThrombus = `cvst-thrombus:${s.toFixed(3)}`;
  let sssThrombus = pathologyCache.get(kThrombus);
  if (!sssThrombus) {
    // Vivid crimson-amber intraluminal thrombus cast seated STRICTLY INSIDE translucent SSS sleeve
    sssThrombus = buildTaperedBranch(
      {
        pts: [
          [0, 1.075, 0.20],
          [0, 1.04, -0.34],
          [0, 0.72, -0.92],
          [0, 0.34, -1.20],
          [0, -0.01, -1.235],
        ],
        rStart: 0.054,
        rEnd: 0.072,
        tubularSegs: 28,
        radialSegs: 14,
        beadedAmp: 0.07,
        beadedFreq: 9,
      },
      s
    );
    pathologyCache.set(kThrombus, sssThrombus);
  }

  const kDelta = `cvst-delta:${s.toFixed(3)}`;
  let emptyDeltaRim = pathologyCache.get(kDelta);
  if (!emptyDeltaRim) {
    // Crisp triangular enhancing dural sinus wall ring near the torcula ("Empty Delta Sign" cross-section!)
    const triPts: Array<[number, number, number]> = [
      [0, 0.21, -1.15],
      [-0.115, 0.35, -1.26],
      [0.115, 0.35, -1.26],
      [0, 0.21, -1.15],
    ];
    emptyDeltaRim = buildTaperedBranch(
      {
        pts: triPts,
        rStart: 0.022,
        rEnd: 0.022,
        tubularSegs: 24,
        radialSegs: 10,
      },
      s
    );
    pathologyCache.set(kDelta, emptyDeltaRim);
  }

  const kInfarct = `cvst-infarct:${s.toFixed(3)}`;
  let venousInfarct = pathologyCache.get(kInfarct);
  if (!venousInfarct) {
    // High right parasagittal hemorrhagic venous infarct (non-arterial distribution straddling ACA/MCA!)
    const infSdf: SdfFn = (x, y, z) => {
      const d1 = sdEllipsoid(x, y, z, -0.34 * s, 0.68 * s, -0.14 * s, 0.20 * s, 0.19 * s, 0.28 * s);
      const d2 = sdSphere(x, y, z, -0.24 * s, 0.76 * s, -0.30 * s, 0.13 * s);
      return smin(d1, d2, 0.06 * s);
    };
    venousInfarct = extractSurfaceNets(
      infSdf,
      [-0.72 * s, 0.32 * s, -0.62 * s],
      [0.08 * s, 1.08 * s, 0.34 * s],
      28,
      28,
      30
    );
    pathologyCache.set(kInfarct, venousInfarct);
  }

  const kEdema = `cvst-edema:${s.toFixed(3)}`;
  let venousEdema = pathologyCache.get(kEdema);
  if (!venousEdema) {
    const edSdf: SdfFn = (x, y, z) =>
      sdEllipsoid(x, y, z, -0.34 * s, 0.68 * s, -0.16 * s, 0.28 * s, 0.26 * s, 0.37 * s);
    venousEdema = extractSurfaceNets(
      edSdf,
      [-0.82 * s, 0.22 * s, -0.74 * s],
      [0.14 * s, 1.14 * s, 0.42 * s],
      26,
      26,
      30
    );
    pathologyCache.set(kEdema, venousEdema);
  }

  const kCord = `cvst-cord:${s.toFixed(3)}`;
  let corticalCordVein = pathologyCache.get(kCord);
  if (!corticalCordVein) {
    // Thrombosed right high-convexity cortical vein ("Cord Sign") draining directly into occluded SSS
    corticalCordVein = buildVesselTree(
      [
        {
          pts: [
            [-0.48, 0.60, -0.04],
            [-0.32, 0.80, -0.14],
            [-0.14, 0.96, -0.24],
            [0, 1.04, -0.30],
          ],
          rStart: 0.022,
          rEnd: 0.028,
          tubularSegs: 16,
          radialSegs: 10,
        },
      ],
      s
    );
    pathologyCache.set(kCord, corticalCordVein);
  }

  return {
    sssSleeve: sssSleeve.clone(),
    sssThrombus: sssThrombus.clone(),
    emptyDeltaRim: emptyDeltaRim.clone(),
    venousInfarct: venousInfarct.clone(),
    venousEdema: venousEdema.clone(),
    corticalCordVein: corticalCordVein.clone(),
  };
}

// ============================================================================
// Master Assembly: buildStrokePartSpecs(typeId)
// ============================================================================

export function buildStrokePartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;

  const isNormal = typeId === 'Normal';
  const isMcaM1 = typeId === 'MCA-M1-ASPECTS';
  const isWatershed = typeId === 'Watershed-Infarct';
  const isEdh = typeId === 'Epidural-Hematoma';
  const isSdh = typeId === 'Subdural-Hematoma';
  const isSah = typeId === 'Aneurysmal-SAH';
  const isIch = typeId === 'Basal-Ganglia-ICH';
  const isCvst = typeId === 'Venous-Sinus-CVST';

  const specs: SculptedPartSpec[] = [];

  // --------------------------------------------------------------------------
  // PRIMARY GROUP: Calm Translucent Vault, Crisp Champagne Sutures, Brain, Falx, Ventricles & Basal Ganglia
  // --------------------------------------------------------------------------
  specs.push({
    id: 'glass-cranium',
    label: 'Translucent Glass Cranial Vault',
    corticalGeo: buildGlassCranium(S),
    cancellousGeo: null,
    colorHex: '#ccd8e8',
    defaultColorHex: '#ccd8e8',
    explodePos: [0, 0.42, 0],
    anatomicalGroup: 'primary',
    opacity: 0.12,
  });

  specs.push({
    id: 'cranial-sutures',
    label: 'Coronal & Lambdoid Sutures',
    corticalGeo: buildCranialSutures(S),
    cancellousGeo: null,
    colorHex: '#e8d5a8',
    defaultColorHex: '#e8d5a8',
    explodePos: [0, 0.56, 0],
    pinSublabel: isNormal ? 'EDH Stops · SDH Crosses Sutures' : undefined,
    anatomicalGroup: 'primary',
  });

  const brainVariant: BrainVariant = isEdh ? 'edh-indent' : isSdh ? 'sdh-shift' : 'normal';
  specs.push({
    id: 'cerebral-hemispheres',
    label: 'Translucent Cerebral Hemispheres',
    corticalGeo: buildTranslucentCerebralHemispheres(S, brainVariant),
    cancellousGeo: null,
    colorHex: '#9ab4d0',
    defaultColorHex: '#9ab4d0',
    explodePos: [0, 0.16, 0],
    anatomicalGroup: 'primary',
    opacity: 0.14,
  });

  specs.push({
    id: 'falx-cerebri',
    label: 'Midline Falx Cerebri',
    corticalGeo: buildFalxCerebri(S, isSdh),
    cancellousGeo: null,
    colorHex: '#e4d8be',
    defaultColorHex: '#e4d8be',
    explodePos: [0, 0.34, 0],
    anatomicalGroup: 'primary',
    opacity: isSdh ? 0.34 : 0.20,
  });

  const ventVariant: VentricleVariant = isSdh
    ? 'sdh-shift'
    : isSah
      ? 'sah-hydro'
      : isIch
        ? 'ich-dilated'
        : 'normal';
  specs.push({
    id: 'lateral-ventricles',
    label: 'Lateral & Third Ventricles',
    corticalGeo: buildLateralVentricles(S, ventVariant),
    cancellousGeo: null,
    colorHex: '#5a7ea6',
    defaultColorHex: '#6484a8',
    explodePos: [0, 0.20, -0.22],
    pinSublabel: isSdh ? 'Leftward Subfalcine Midline Shift' : undefined,
    anatomicalGroup: 'primary',
    opacity: isIch ? 0.30 : undefined,
  });

  specs.push({
    id: 'basal-ganglia',
    label: 'Basal Ganglia (Caudate, Lentiform & Thalamus)',
    corticalGeo: buildBasalGangliaAndThalamus(S),
    cancellousGeo: null,
    colorHex: '#b6a494',
    defaultColorHex: '#b6a494',
    explodePos: [0, -0.10, 0.14],
    anatomicalGroup: 'primary',
    opacity: isIch ? 0.22 : undefined,
  });

  // --------------------------------------------------------------------------
  // SECONDARY GROUP: Calm Muted Circle of Willis & Venous Sinuses vs High-Contrast Active Pathologies
  // --------------------------------------------------------------------------
  specs.push({
    id: 'circle-of-willis',
    label: '3D Circle of Willis & Cerebral Arteries',
    corticalGeo: buildCircleOfWillis(S, {
      omitRightM1: isMcaM1,
      omitRightDistalMca: isMcaM1,
      rightIcaStenosis: isWatershed,
    }),
    cancellousGeo: null,
    colorHex: '#a84a54',
    defaultColorHex: '#a84a54',
    explodePos: [0, -0.34, 0.16],
    pinSublabel: isNormal ? 'Patent Anterior & Posterior Circulation' : undefined,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'dural-venous-sinuses',
    label: 'Superior Sagittal & Transverse Sinuses',
    corticalGeo: buildDuralVenousSinuses(S, isCvst),
    cancellousGeo: null,
    colorHex: '#3e638c',
    defaultColorHex: '#3e638c',
    explodePos: [0, 0.32, -0.38],
    pinSublabel: isNormal ? 'SSS -> Torcula -> Transverse Sinuses' : undefined,
    anatomicalGroup: 'secondary',
  });

  // --------------------------------------------------------------------------
  // PATHOLOGY-SPECIFIC OVERLAYS (7 Fellowship Neurovascular Types)
  // --------------------------------------------------------------------------
  if (isMcaM1) {
    const { m1Sleeve, m1Thrombus, aspectsWedge, insularRibbon } = buildMcaM1Parts(S);
    specs.push({
      id: 'mca-m1-sleeve',
      label: 'Expanded Right M1 MCA Vessel Sleeve',
      corticalGeo: m1Sleeve,
      cancellousGeo: null,
      colorHex: '#f2a8b0',
      defaultColorHex: '#f2a8b0',
      explodePos: [-0.30, -0.26, 0.24],
      anatomicalGroup: 'secondary',
      opacity: 0.24,
    });
    specs.push({
      id: 'mca-m1-thrombus',
      label: 'Right M1 Thrombus Cast',
      corticalGeo: m1Thrombus,
      cancellousGeo: null,
      colorHex: '#ff3848',
      defaultColorHex: '#ff3848',
      // Wave 2 Lesson #1: keep intraluminal thrombus STRICTLY INSIDE its translucent vessel sleeve!
      displacedPos: [0, 0, 0],
      displacedScale: [1.05, 1.05, 1.05],
      explodePos: [-0.30, -0.26, 0.34],
      pinSublabel: 'Hyperdense M1 Clot (> 43 HU)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'mca-distal-hypoperfused',
      label: 'Right M2/M3 MCA Branches',
      corticalGeo: buildRightDistalMcaBranches(S),
      cancellousGeo: null,
      colorHex: '#7b8494',
      defaultColorHex: '#7b8494',
      explodePos: [-0.52, -0.10, 0.14],
      pinSublabel: 'Distal M2/M3 Cutoff',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.35,
    });
    specs.push({
      id: 'mca-aspects-territory',
      label: 'Right MCA ASPECTS Territory',
      corticalGeo: aspectsWedge,
      cancellousGeo: null,
      colorHex: '#e09a48',
      defaultColorHex: '#e09a48',
      explodePos: [-0.66, 0.22, -0.06],
      pinSublabel: 'ASPECTS Hypoperfusion Wedge',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.22,
    });
    specs.push({
      id: 'mca-insular-ribbon',
      label: 'Right Insular Ribbon (ASPECTS I)',
      corticalGeo: insularRibbon,
      cancellousGeo: null,
      colorHex: '#f0b24a',
      defaultColorHex: '#f0b24a',
      displacedPos: [-0.04, 0.02, -0.02],
      explodePos: [-0.74, 0.16, -0.04],
      anatomicalGroup: 'secondary',
      opacity: 0.34,
    });
  } else if (isWatershed) {
    const { icaPlaque, stringOfPearls, corticalBorderzone } = buildWatershedParts(S);
    specs.push({
      id: 'watershed-string-of-pearls',
      label: '"String of Pearls" Infarcts',
      corticalGeo: stringOfPearls,
      cancellousGeo: null,
      colorHex: '#f0a838',
      defaultColorHex: '#f0a838',
      displacedPos: [-0.08, 0.06, 0.02],
      displacedScale: [1.05, 1.05, 1.05],
      explodePos: [-0.52, 0.44, 0.04],
      pinSublabel: 'Deep Centrum Semiovale Borderzone',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'watershed-ica-plaque',
      label: 'Right ICA Stenosis Collar',
      corticalGeo: icaPlaque,
      cancellousGeo: null,
      colorHex: '#ff3848',
      defaultColorHex: '#ff3848',
      displacedPos: [0, 0, 0],
      displacedScale: [1.06, 1.06, 1.06],
      explodePos: [-0.26, -0.58, 0.28],
      pinSublabel: 'High-Grade ICA Stenosis (> 85%)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'watershed-cortical-zones',
      label: 'External Cortical Borderzones',
      corticalGeo: corticalBorderzone,
      cancellousGeo: null,
      colorHex: '#e28044',
      defaultColorHex: '#e28044',
      displacedPos: [-0.08, 0.06, 0],
      explodePos: [-0.62, 0.48, 0],
      pinSublabel: 'ACA-MCA & MCA-PCA Wedges',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.42,
    });
  } else if (isEdh) {
    const { biconvexMass, tornMma, calvarialWindow, fractureLine } = buildEdhParts(S);
    specs.push({
      id: 'edh-biconvex-mass',
      label: 'Biconvex Arterial EDH',
      corticalGeo: biconvexMass,
      cancellousGeo: null,
      colorHex: '#e83242',
      defaultColorHex: '#e83242',
      displacedPos: [-0.06, 0.02, 0.01],
      explodePos: [-0.68, 0.20, -0.06],
      pinSublabel: 'Bounded by Coronal & Lambdoid Sutures',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'edh-temporal-fracture',
      label: 'Linear Temporal Fracture',
      corticalGeo: fractureLine,
      cancellousGeo: null,
      colorHex: '#ffb840',
      defaultColorHex: '#ffb840',
      displacedPos: [-0.18 * S, 0.03 * S, 0.02 * S],
      explodePos: [-0.94, 0.34, -0.08],
      pinSublabel: 'Hairline Fracture Crossing MMA Groove',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'edh-torn-mma',
      label: 'Torn Middle Meningeal Artery',
      corticalGeo: tornMma,
      cancellousGeo: null,
      colorHex: '#ff4a5c',
      defaultColorHex: '#ff4a5c',
      explodePos: [-0.60, -0.08, 0.02],
      pinSublabel: 'Lacerated MMA Arterial Bleed',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'edh-calvarial-window',
      label: 'Translucent Temporoparietal Calvarial Window',
      corticalGeo: calvarialWindow,
      cancellousGeo: null,
      colorHex: '#e6dfd3',
      defaultColorHex: '#e6dfd3',
      // Translucent compact outward lift synced with fracture ribbon so EDH stays 100% unobstructed
      displacedPos: [-0.18 * S, 0.03 * S, 0.02 * S],
      explodePos: [-0.94, 0.34, -0.08],
      anatomicalGroup: 'primary',
      opacity: 0.18,
    });
  } else if (isSdh) {
    const { crescentLayer, bridgingVeins } = buildSdhParts(S);
    specs.push({
      id: 'sdh-crescent-layer',
      label: 'Crescentic Venous SDH',
      corticalGeo: crescentLayer,
      cancellousGeo: null,
      colorHex: '#c42538',
      defaultColorHex: '#c42538',
      displacedPos: [-0.10, 0.03, 0.01],
      explodePos: [-0.72, 0.22, 0.02],
      pinSublabel: 'Crosses Sutures · Stops at Falx',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'sdh-bridging-veins',
      label: 'Torn Cortical Bridging Veins',
      corticalGeo: bridgingVeins,
      cancellousGeo: null,
      colorHex: '#5e98e8',
      defaultColorHex: '#5e98e8',
      explodePos: [-0.22, 0.50, -0.06],
      pinSublabel: 'Venous Shear Near Sagittal Sinus',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isSah) {
    const { aneurysmNeckBase, aneurysmRuptureCap, basalCisternStar } = buildSahParts(S);
    specs.push({
      id: 'sah-acomm-aneurysm',
      label: 'AComm Berry Aneurysm Dome',
      corticalGeo: aneurysmNeckBase,
      cancellousGeo: null,
      colorHex: '#ffae33',
      defaultColorHex: '#ffae33',
      displacedPos: [0, 0, 0],
      displacedScale: [1.06, 1.06, 1.06],
      explodePos: [0, -0.16, 0.44],
      pinSublabel: 'Saccular Dome (~35% of SAH)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'sah-basal-cisterns',
      label: 'Basal Cistern & Sylvian SAH',
      corticalGeo: basalCisternStar,
      cancellousGeo: null,
      colorHex: '#f02c42',
      defaultColorHex: '#f02c42',
      explodePos: [0, -0.44, 0.16],
      pinSublabel: 'Star-Shaped Basal Cistern SAH',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.56,
    });
    specs.push({
      id: 'sah-rupture-cap',
      label: 'Daughter Rupture Bleb ("Murphy Tit")',
      corticalGeo: aneurysmRuptureCap,
      cancellousGeo: null,
      colorHex: '#ff2e44',
      defaultColorHex: '#ff2e44',
      // Compact apex lift revealing focal rupture point while staying tightly coupled to the golden dome
      displacedPos: [0.01, 0.05, 0.07],
      displacedRot: [0.12, 0.06, 0],
      explodePos: [0.03, 0.02, 0.68],
      pinSublabel: 'Focal Rupture Point · High Rebleed Risk',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isIch) {
    const { putaminalCore, ivhCast, edemaCuff, lenticulostriate } = buildIchParts(S);
    specs.push({
      id: 'ich-putaminal-core',
      label: 'Right Putaminal Hematoma (ICH)',
      corticalGeo: putaminalCore,
      cancellousGeo: null,
      colorHex: '#e02e3e',
      defaultColorHex: '#e02e3e',
      displacedPos: [0, 0, 0],
      displacedScale: [1.04, 1.04, 1.04],
      explodePos: [-0.52, 0.02, 0.14],
      pinSublabel: 'Hypertensive Lenticulostriate Bleed',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'ich-ivh-cast',
      label: 'Intraventricular Rupture Cast (IVH)',
      corticalGeo: ivhCast,
      cancellousGeo: null,
      colorHex: '#ff3e4e',
      defaultColorHex: '#ff3e4e',
      displacedPos: [0, 0, 0],
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [-0.16, 0.18, -0.14],
      pinSublabel: 'IVH Inside Dilated Right Ventricle',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'ich-edema-cuff',
      label: 'Perihematomal Edema Cuff',
      corticalGeo: edemaCuff,
      cancellousGeo: null,
      colorHex: '#f0b848',
      defaultColorHex: '#f0b848',
      displacedPos: [-0.05, 0.02, 0.04],
      explodePos: [-0.72, 0.12, 0.30],
      pinSublabel: 'Hypodense Vasogenic Edema Halo',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.26,
    });
    specs.push({
      id: 'ich-lenticulostriate',
      label: 'Ruptured Lateral Lenticulostriate Perforators',
      corticalGeo: lenticulostriate,
      cancellousGeo: null,
      colorHex: '#ff4858',
      defaultColorHex: '#ff4858',
      explodePos: [-0.42, -0.24, 0.20],
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isCvst) {
    const {
      sssSleeve,
      sssThrombus,
      emptyDeltaRim,
      venousInfarct,
      venousEdema,
      corticalCordVein,
    } = buildCvstParts(S);
    specs.push({
      id: 'cvst-sss-sleeve',
      label: 'Translucent Superior Sagittal Sinus Sleeve',
      corticalGeo: sssSleeve,
      cancellousGeo: null,
      colorHex: '#68a2e6',
      defaultColorHex: '#68a2e6',
      explodePos: [0, 0.44, -0.40],
      anatomicalGroup: 'secondary',
      opacity: 0.24,
    });
    specs.push({
      id: 'cvst-sss-thrombus',
      label: 'Intraluminal SSS Thrombus Cast',
      corticalGeo: sssThrombus,
      cancellousGeo: null,
      colorHex: '#ff3d4c',
      defaultColorHex: '#ff3d4c',
      // Wave 2 Lesson #1: keep intraluminal thrombus STRICTLY INSIDE translucent SSS sleeve!
      displacedPos: [0, 0, 0],
      displacedScale: [1.03, 1.03, 1.01],
      explodePos: [0, 0.56, -0.46],
      pinSublabel: 'Dense Delta Clot Inside Sinus',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-empty-delta-rim',
      label: 'Torcular "Empty Delta" Rim',
      corticalGeo: emptyDeltaRim,
      cancellousGeo: null,
      colorHex: '#f6dc84',
      defaultColorHex: '#f6dc84',
      explodePos: [0, 0.36, -0.66],
      pinSublabel: 'Enhancing Dural Triangle Around Clot',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-venous-infarct',
      label: 'Parasagittal Venous Infarct',
      corticalGeo: venousInfarct,
      cancellousGeo: null,
      colorHex: '#d9604a',
      defaultColorHex: '#d9604a',
      displacedPos: [-0.04, 0.03, 0],
      explodePos: [-0.52, 0.56, -0.18],
      pinSublabel: 'Hemorrhagic Non-Arterial Infarct',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-venous-edema',
      label: 'Venous Congestion Vasogenic Edema Halo',
      corticalGeo: venousEdema,
      cancellousGeo: null,
      colorHex: '#ebb24a',
      defaultColorHex: '#ebb24a',
      displacedPos: [-0.06, 0.04, 0.02],
      explodePos: [-0.66, 0.68, -0.12],
      anatomicalGroup: 'secondary',
      opacity: 0.24,
    });
    specs.push({
      id: 'cvst-cord-vein',
      label: 'Thrombosed Cortical Vein ("Cord Sign")',
      corticalGeo: corticalCordVein,
      cancellousGeo: null,
      colorHex: '#ff465c',
      defaultColorHex: '#ff465c',
      explodePos: [-0.36, 0.64, -0.22],
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
