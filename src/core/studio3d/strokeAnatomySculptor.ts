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
    [-1.34 * s, -0.72 * s, -1.62 * s],
    [1.34 * s, 1.36 * s, 1.54 * s],
    44,
    38,
    48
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
      rStart: 0.019,
      rEnd: 0.019,
      tubularSegs: 42,
      radialSegs: 8,
      beadedAmp: 0.16,
      beadedFreq: 22,
    },
    {
      pts: lambdoidPts,
      rStart: 0.019,
      rEnd: 0.019,
      tubularSegs: 42,
      radialSegs: 8,
      beadedAmp: 0.16,
      beadedFreq: 22,
    },
    {
      pts: sagittalPts,
      rStart: 0.015,
      rEnd: 0.015,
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
    const shiftX = variant === 'sdh-shift' ? 0.06 * s : 0;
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
    [-1.22 * s, -0.62 * s, -1.42 * s],
    [1.22 * s, 1.14 * s, 1.38 * s],
    46,
    40,
    50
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
    // Subfalcine shift: falx bows subtly toward patient left (+X) in acute right SDH
    const bowX = bowedLeft ? 0.08 * s * Math.max(0, 1 - (z * z) / (1.25 * s * s)) * Math.max(0, 1 - ((y - 0.32 * s) ** 2) / (0.65 * s * s)) : 0;
    const dSlab = Math.abs(x - bowX) - 0.018 * s;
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
    [-0.14 * s, -0.26 * s, -1.34 * s],
    [0.20 * s, 1.16 * s, 1.26 * s],
    14,
    36,
    46
  );
  falxCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 4. Paired C-Shaped Lateral Ventricles + Midline Third Ventricle
// ============================================================================

type VentricleVariant = 'normal' | 'sdh-shift' | 'sah-hydro' | 'ich-compress';

function buildLateralVentricles(
  scale = 1.0,
  variant: VentricleVariant = 'normal'
): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${variant}`;
  const cached = ventricleCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const ventSdf: SdfFn = (x, y, z) => {
    const shiftX = variant === 'sdh-shift' ? 0.09 * s : 0;
    const hydroScale = variant === 'sah-hydro' ? 1.38 : 1.0;

    const sideVent = (side: number): number => {
      const isRight = side < 0;
      // Right lateral ventricle compressed in SDH or ICH
      const rScale =
        isRight && variant === 'sdh-shift'
          ? 0.58
          : isRight && variant === 'ich-compress'
            ? 0.74
            : !isRight && variant === 'sdh-shift'
              ? 1.15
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
    [-0.58 * s, -0.38 * s, -0.80 * s],
    [0.64 * s, 0.38 * s, 0.68 * s],
    34,
    28,
    38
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
    [-0.58 * s, -0.26 * s, -0.46 * s],
    [0.58 * s, 0.28 * s, 0.56 * s],
    36,
    24,
    34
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
        [-0.62, -0.22, 0.12],
        [-0.74, -0.04, 0.24],
        [-0.80, 0.20, 0.34],
        [-0.72, 0.44, 0.26],
      ],
      rStart: 0.020,
      rEnd: 0.010,
      tubularSegs: 16,
      radialSegs: 10,
    },
    {
      pts: [
        [-0.62, -0.22, 0.12],
        [-0.78, -0.02, 0.06],
        [-0.86, 0.26, -0.02],
        [-0.74, 0.54, -0.10],
      ],
      rStart: 0.019,
      rEnd: 0.010,
      tubularSegs: 16,
      radialSegs: 10,
    },
    {
      pts: [
        [-0.62, -0.22, 0.12],
        [-0.78, -0.14, -0.08],
        [-0.84, 0.04, -0.34],
        [-0.72, 0.22, -0.56],
      ],
      rStart: 0.019,
      rEnd: 0.010,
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
          [-0.42, -0.27, 0.15],
          [-0.62, -0.22, 0.12],
        ],
        rStart: 0.062,
        rEnd: 0.056,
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
    // Hyperdense crimson M1 thrombus cast strictly INSIDE the expanded M1 sleeve (radius ~0.68x sleeve!)
    m1Thrombus = buildTaperedBranch(
      {
        pts: [
          [-0.25, -0.295, 0.142],
          [-0.42, -0.27, 0.15],
          [-0.59, -0.228, 0.124],
        ],
        rStart: 0.039,
        rEnd: 0.035,
        tubularSegs: 18,
        radialSegs: 14,
        beadedAmp: 0.08,
        beadedFreq: 6,
      },
      s
    );
    pathologyCache.set(kThrombus, m1Thrombus);
  }

  const kWedge = `m1-aspects-wedge:${s.toFixed(3)}`;
  let aspectsWedge = pathologyCache.get(kWedge);
  if (!aspectsWedge) {
    // Right MCA ASPECTS vascular territory (M1–M6 lateral wedge + insular/lentiform core)
    const wedgeSdf: SdfFn = (x, y, z) => {
      const dOuter = sdEllipsoid(x, y, z, -0.68 * s, 0.14 * s, 0.08 * s, 0.34 * s, 0.46 * s, 0.54 * s);
      // Taper medially toward right basal ganglia / lentiform nucleus
      const dCore = sdEllipsoid(x, y, z, -0.44 * s, 0.02 * s, 0.10 * s, 0.18 * s, 0.22 * s, 0.28 * s);
      let d = smin(dOuter, dCore, 0.10 * s);
      // Trim inside right brain contour so it sits authentically within right MCA territory
      const dBrainClip = sdEllipsoid(x, y, z, -0.48 * s, 0.20 * s, -0.02 * s, 0.52 * s, 0.72 * s, 1.16 * s);
      d = smax(d, dBrainClip, 0.05 * s);
      return d;
    };
    aspectsWedge = extractSurfaceNets(
      wedgeSdf,
      [-1.08 * s, -0.36 * s, -0.54 * s],
      [-0.20 * s, 0.68 * s, 0.70 * s],
      30,
      30,
      32
    );
    pathologyCache.set(kWedge, aspectsWedge);
  }

  const kRibbon = `m1-insular-ribbon:${s.toFixed(3)}`;
  let insularRibbon = pathologyCache.get(kRibbon);
  if (!insularRibbon) {
    // Classic ASPECTS "Insular Ribbon Sign" — curved cortical ribbon lateral to lentiform nucleus
    const ribbonSdf: SdfFn = (x, y, z) =>
      sdEllipsoid(x, y, z, -0.58 * s, 0.02 * s, 0.12 * s, 0.065 * s, 0.22 * s, 0.34 * s);
    insularRibbon = extractSurfaceNets(
      ribbonSdf,
      [-0.72 * s, -0.26 * s, -0.28 * s],
      [-0.44 * s, 0.30 * s, 0.52 * s],
      18,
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
    // Asymmetric eccentric calcified/lipid plaque collar encasing the proximal right ICA pinch
    const plaqueSdf: SdfFn = (x, y, z) => {
      const dOuter = sdEllipsoid(x, y, z, -0.23 * s, -0.61 * s, 0.12 * s, 0.088 * s, 0.115 * s, 0.092 * s);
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
        0.024 * s,
        0.024 * s
      );
      return smax(dOuter, -dLumen, 0.012 * s);
    };
    icaPlaque = extractSurfaceNets(
      plaqueSdf,
      [-0.36 * s, -0.76 * s, -0.02 * s],
      [-0.10 * s, -0.46 * s, 0.26 * s],
      20,
      22,
      20
    );
    pathologyCache.set(kPlaque, icaPlaque);
  }

  const kPearls = `ws-pearls:${s.toFixed(3)}`;
  let stringOfPearls = pathologyCache.get(kPearls);
  if (!stringOfPearls) {
    // Classic Internal Borderzone "String of Pearls" chain along right centrum semiovale / corona radiata
    const centers: Array<[number, number, number, number]> = [
      [-0.36, 0.42, 0.46, 0.095],
      [-0.41, 0.50, 0.23, 0.105],
      [-0.43, 0.54, -0.02, 0.102],
      [-0.42, 0.50, -0.27, 0.108],
      [-0.37, 0.40, -0.50, 0.096],
    ];
    const pearlsSdf: SdfFn = (x, y, z) => {
      let d = 1e6;
      for (const [cx, cy, cz, r] of centers) {
        const dp = sdEllipsoid(x, y, z, cx * s, cy * s, cz * s, r * s * 0.92, r * s * 0.88, r * s * 1.15);
        d = smin(d, dp, 0.03 * s);
      }
      return d;
    };
    stringOfPearls = extractSurfaceNets(
      pearlsSdf,
      [-0.62 * s, 0.24 * s, -0.68 * s],
      [-0.20 * s, 0.72 * s, 0.64 * s],
      26,
      26,
      44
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
      [-0.70 * s, 0.12 * s, -1.08 * s],
      [-0.22 * s, 0.76 * s, 0.98 * s],
      24,
      26,
      44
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
      [-1.24 * s, -0.28 * s, -0.68 * s],
      [-0.60 * s, 0.76 * s, 0.36 * s],
      30,
      34,
      36
    );
    pathologyCache.set(kMass, biconvexMass);
  }

  const kMma = `edh-mma:${s.toFixed(3)}`;
  let tornMma = pathologyCache.get(kMma);
  if (!tornMma) {
    // Torn right Middle Meningeal Artery rising from skull base foramen spinosum along inner temporal squama
    tornMma = buildVesselTree(
      [
        {
          pts: [
            [-0.58, -0.54, 0.02],
            [-0.86, -0.34, 0.06],
            [-1.04, -0.06, 0.02],
            [-1.07, 0.22, -0.10],
          ],
          rStart: 0.024,
          rEnd: 0.017,
          tubularSegs: 20,
          radialSegs: 10,
        },
        {
          pts: [
            [-1.04, -0.06, 0.02],
            [-1.05, 0.14, -0.28],
            [-0.98, 0.36, -0.44],
          ],
          rStart: 0.016,
          rEnd: 0.011,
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
      [-1.28 * s, -0.20 * s, -0.62 * s],
      [-0.78 * s, 0.68 * s, 0.30 * s],
      24,
      30,
      30
    );
    pathologyCache.set(kWindow, calvarialWindow);
  }

  const kFrac = `edh-fracture-line:${s.toFixed(3)}`;
  let fractureLine = pathologyCache.get(kFrac);
  if (!fractureLine) {
    // Crisp linear temporal bone fracture hairline projected cleanly to 1.014x vault surface (zero z-fighting)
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
      return [px * 1.014, py * 1.014, pz * 1.014];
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
          rStart: 0.011,
          rEnd: 0.011,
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
    // Crosses BOTH Coronal & Lambdoid Sutures, stops cleanly at Midline Falx Cerebri!
    const sdhSdf: SdfFn = (x, y, z) => {
      const dOuter = cranialVaultSdf(x, y, z, s) + 0.025 * s;
      // Inner concave face offset inward along the right convexity (crescent thickness ~0.14 units max)
      const dInner = sdEllipsoid(x, y, z, -0.02 * s, 0.12 * s, -0.04 * s, 1.00 * s, 0.90 * s, 1.28 * s);
      let d = smax(dOuter, -dInner, 0.04 * s);
      // Restrict cleanly to right hemisphere (-X), stopping dead at midline falx (x <= -0.06)
      const falxStop = x + 0.06 * s;
      d = smax(d, falxStop, 0.05 * s);
      // Trim gracefully above tentorial / temporal floor
      const floorCut = -0.32 * s - y;
      d = smax(d, floorCut, 0.06 * s);
      // Front-to-back extent spans frontal pole (+1.08) across both sutures to occipital pole (-1.12)
      const zExt = sdEllipsoid(x, y, z, -0.68 * s, 0.28 * s, -0.02 * s, 0.68 * s, 0.88 * s, 1.18 * s);
      d = smax(d, zExt, 0.06 * s);
      return d;
    };
    crescentLayer = extractSurfaceNets(
      sdhSdf,
      [-1.24 * s, -0.44 * s, -1.32 * s],
      [0.02 * s, 1.24 * s, 1.26 * s],
      34,
      38,
      46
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
          rStart: 0.018,
          rEnd: 0.014,
          tubularSegs: 12,
          radialSegs: 8,
        },
        {
          pts: [
            [-0.28, 0.86, -0.14],
            [-0.16, 0.98, -0.22],
            [-0.02, 1.03, -0.28],
          ],
          rStart: 0.019,
          rEnd: 0.015,
          tubularSegs: 12,
          radialSegs: 8,
        },
        {
          pts: [
            [-0.26, 0.74, -0.62],
            [-0.14, 0.82, -0.72],
            [-0.02, 0.86, -0.76],
          ],
          rStart: 0.017,
          rEnd: 0.013,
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
    // Saccular berry aneurysm projecting anterosuperiorly from AComm ([0, -0.26, 0.35])
    const baseSdf: SdfFn = (x, y, z) => {
      const dNeck = sdTaperedCapsule(x, y, z, 0, -0.26 * s, 0.35 * s, 0.01 * s, -0.19 * s, 0.43 * s, 0.036 * s, 0.075 * s);
      const dSac = sdEllipsoid(x, y, z, 0.01 * s, -0.16 * s, 0.46 * s, 0.095 * s, 0.105 * s, 0.110 * s);
      let d = smin(dNeck, dSac, 0.03 * s);
      // Slice anterior-superior tip for the lifted rupture cap
      const cut = (y + 0.14 * s) * 0.65 + (z - 0.50 * s) * 0.76;
      d = smax(d, cut, 0.015 * s);
      return d;
    };
    aneurysmNeckBase = extractSurfaceNets(
      baseSdf,
      [-0.14 * s, -0.34 * s, 0.28 * s],
      [0.16 * s, -0.02 * s, 0.62 * s],
      22,
      22,
      22
    );
    pathologyCache.set(kBase, aneurysmNeckBase);
  }

  const kCap = `sah-rupture-cap:${s.toFixed(3)}`;
  let aneurysmRuptureCap = pathologyCache.get(kCap);
  if (!aneurysmRuptureCap) {
    // Compact lifted dome rupture bleb ("daughter Murphy tit")
    const capSdf: SdfFn = (x, y, z) => {
      const dSac = sdEllipsoid(x, y, z, 0.01 * s, -0.16 * s, 0.46 * s, 0.098 * s, 0.108 * s, 0.112 * s);
      const dBleb = sdSphere(x, y, z, 0.02 * s, -0.08 * s, 0.55 * s, 0.044 * s);
      let d = smin(dSac, dBleb, 0.022 * s);
      const cut = -((y + 0.14 * s) * 0.65 + (z - 0.50 * s) * 0.76);
      d = smax(d, cut, 0.015 * s);
      return d;
    };
    aneurysmRuptureCap = extractSurfaceNets(
      capSdf,
      [-0.14 * s, -0.26 * s, 0.36 * s],
      [0.16 * s, 0.02 * s, 0.64 * s],
      20,
      20,
      20
    );
    pathologyCache.set(kCap, aneurysmRuptureCap);
  }

  const kStar = `sah-star-cisterns:${s.toFixed(3)}`;
  let basalCisternStar = pathologyCache.get(kStar);
  if (!basalCisternStar) {
    // Pathognomonic 5-pointed star-shaped ("Pentagram of Death") blood filling suprasellar,
    // anterior interhemispheric, bilateral Sylvian, and perimesencephalic/interpeduncular cisterns!
    const starSdf: SdfFn = (x, y, z) => {
      // Central suprasellar / pentagon cistern sheet
      const dCenter = sdEllipsoid(x, y, z, 0, -0.32 * s, 0.12 * s, 0.24 * s, 0.075 * s, 0.26 * s);
      // Anterior interhemispheric limb (blood tracking forward from AComm rupture)
      const dAntLimb = sdTaperedCapsule(x, y, z, 0, -0.30 * s, 0.18 * s, 0, -0.22 * s, 0.76 * s, 0.075 * s, 0.036 * s);
      // Right & Left Sylvian fissure limbs sweeping laterally around M1 trunks
      const dRightSyl = sdTaperedCapsule(x, y, z, -0.14 * s, -0.31 * s, 0.14 * s, -0.74 * s, -0.16 * s, 0.16 * s, 0.078 * s, 0.042 * s);
      const dLeftSyl = sdTaperedCapsule(x, y, z, 0.14 * s, -0.31 * s, 0.14 * s, 0.74 * s, -0.16 * s, 0.16 * s, 0.078 * s, 0.042 * s);
      // Right & Left Ambient / Crural perimesencephalic limbs sweeping posteriorly around midbrain
      const dRightAmb = sdTaperedCapsule(x, y, z, -0.10 * s, -0.33 * s, 0.02 * s, -0.32 * s, -0.30 * s, -0.44 * s, 0.068 * s, 0.038 * s);
      const dLeftAmb = sdTaperedCapsule(x, y, z, 0.10 * s, -0.33 * s, 0.02 * s, 0.32 * s, -0.30 * s, -0.44 * s, 0.068 * s, 0.038 * s);
      // Interpeduncular cistern pocket
      const dInterped = sdEllipsoid(x, y, z, 0, -0.35 * s, -0.12 * s, 0.12 * s, 0.065 * s, 0.12 * s);

      let d = smin(dCenter, dAntLimb, 0.07 * s);
      d = smin(d, dRightSyl, 0.07 * s);
      d = smin(d, dLeftSyl, 0.07 * s);
      d = smin(d, dRightAmb, 0.06 * s);
      d = smin(d, dLeftAmb, 0.06 * s);
      d = smin(d, dInterped, 0.05 * s);
      return d;
    };
    basalCisternStar = extractSurfaceNets(
      starSdf,
      [-0.86 * s, -0.46 * s, -0.56 * s],
      [0.86 * s, -0.06 * s, 0.88 * s],
      40,
      20,
      38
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
      [-0.68 * s, -0.32 * s, -0.28 * s],
      [-0.12 * s, 0.30 * s, 0.44 * s],
      28,
      28,
      30
    );
    pathologyCache.set(kCore, putaminalCore);
  }

  const kIvh = `ich-ivh:${s.toFixed(3)}`;
  let ivhCast = pathologyCache.get(kIvh);
  if (!ivhCast) {
    // Medial rupture tract across internal capsule + intraventricular blood cast in right lateral ventricle
    const ivhSdf: SdfFn = (x, y, z) => {
      const dTract = sdTaperedCapsule(
        x,
        y,
        z,
        -0.28 * s,
        0.04 * s,
        0.10 * s,
        -0.11 * s,
        0.15 * s,
        0.16 * s,
        0.075 * s,
        0.056 * s
      );
      const dFrontHorn = sdTaperedCapsule(
        x,
        y,
        z,
        -0.09 * s,
        0.16 * s,
        0.16 * s,
        -0.16 * s,
        0.13 * s,
        0.46 * s,
        0.054 * s,
        0.042 * s
      );
      const dBodyCast = sdTaperedCapsule(
        x,
        y,
        z,
        -0.09 * s,
        0.16 * s,
        0.16 * s,
        -0.15 * s,
        0.16 * s,
        -0.28 * s,
        0.054 * s,
        0.056 * s
      );
      // Dependent blood-CSF layering in posterior right occipital horn!
      const dOccipPool = sdTaperedCapsule(
        x,
        y,
        z,
        -0.15 * s,
        0.14 * s,
        -0.28 * s,
        -0.21 * s,
        0.07 * s,
        -0.58 * s,
        0.054 * s,
        0.032 * s
      );
      let d = smin(dTract, dFrontHorn, 0.04 * s);
      d = smin(d, dBodyCast, 0.04 * s);
      d = smin(d, dOccipPool, 0.04 * s);
      return d;
    };
    ivhCast = extractSurfaceNets(
      ivhSdf,
      [-0.40 * s, -0.06 * s, -0.68 * s],
      [0.02 * s, 0.28 * s, 0.56 * s],
      24,
      22,
      36
    );
    pathologyCache.set(kIvh, ivhCast);
  }

  const kEdema = `ich-edema:${s.toFixed(3)}`;
  let edemaCuff = pathologyCache.get(kEdema);
  if (!edemaCuff) {
    // Golden-amber perihematomal edema cuff cradling the putaminal hematoma
    const edSdf: SdfFn = (x, y, z) =>
      sdEllipsoid(x, y, z, -0.42 * s, 0.00, 0.07 * s, 0.30 * s, 0.33 * s, 0.39 * s);
    edemaCuff = extractSurfaceNets(
      edSdf,
      [-0.78 * s, -0.38 * s, -0.38 * s],
      [-0.06 * s, 0.38 * s, 0.52 * s],
      26,
      26,
      28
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
        rStart: 0.072,
        rEnd: 0.096,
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
    // Dark crimson intraluminal thrombus cast seated STRICTLY INSIDE translucent SSS sleeve (r ~0.68x sleeve)
    sssThrombus = buildTaperedBranch(
      {
        pts: [
          [0, 1.075, 0.20],
          [0, 1.04, -0.34],
          [0, 0.72, -0.92],
          [0, 0.34, -1.20],
          [0, -0.01, -1.235],
        ],
        rStart: 0.048,
        rEnd: 0.064,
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
      [0, 0.22, -1.16],
      [-0.105, 0.34, -1.25],
      [0.105, 0.34, -1.25],
      [0, 0.22, -1.16],
    ];
    emptyDeltaRim = buildTaperedBranch(
      {
        pts: triPts,
        rStart: 0.018,
        rEnd: 0.018,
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
      [-0.60 * s, 0.42 * s, -0.50 * s],
      [-0.08 * s, 0.96 * s, 0.22 * s],
      26,
      26,
      28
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
      [-0.68 * s, 0.36 * s, -0.60 * s],
      [-0.02 * s, 1.00 * s, 0.28 * s],
      24,
      24,
      28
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

  const isMcaM1 = typeId === 'MCA-M1-ASPECTS';
  const isWatershed = typeId === 'Watershed-Infarct';
  const isEdh = typeId === 'Epidural-Hematoma';
  const isSdh = typeId === 'Subdural-Hematoma';
  const isSah = typeId === 'Aneurysmal-SAH';
  const isIch = typeId === 'Basal-Ganglia-ICH';
  const isCvst = typeId === 'Venous-Sinus-CVST';

  const specs: SculptedPartSpec[] = [];

  // --------------------------------------------------------------------------
  // PRIMARY GROUP: Brain & Skull (Translucent Vault, Sutures, Brain, Falx, Ventricles, Basal Ganglia)
  // --------------------------------------------------------------------------
  specs.push({
    id: 'glass-cranium',
    label: 'Translucent Glass Cranial Vault',
    corticalGeo: buildGlassCranium(S),
    cancellousGeo: null,
    colorHex: '#d4deec',
    defaultColorHex: '#d4deec',
    explodePos: [0, 0.42, 0],
    pinSublabel: 'Inner table · open skull base',
    anatomicalGroup: 'primary',
    opacity: 0.13,
  });

  specs.push({
    id: 'cranial-sutures',
    label: 'Coronal & Lambdoid Cranial Sutures',
    corticalGeo: buildCranialSutures(S),
    cancellousGeo: null,
    colorHex: '#ebd8ae',
    defaultColorHex: '#ddd0b6',
    explodePos: [0, 0.56, 0],
    pinSublabel: 'EDH stops · SDH crosses sutures',
    anatomicalGroup: 'primary',
  });

  const brainVariant: BrainVariant = isEdh ? 'edh-indent' : isSdh ? 'sdh-shift' : 'normal';
  specs.push({
    id: 'cerebral-hemispheres',
    label: 'Translucent Cerebral Hemispheres',
    corticalGeo: buildTranslucentCerebralHemispheres(S, brainVariant),
    cancellousGeo: null,
    colorHex: '#a4bdd8',
    defaultColorHex: '#a4bdd8',
    explodePos: [0, 0.16, 0],
    pinSublabel: isSdh ? 'Right convexity mass effect' : 'Paired cortical silhouettes',
    anatomicalGroup: 'primary',
    opacity: 0.18,
  });

  specs.push({
    id: 'falx-cerebri',
    label: 'Midline Falx Cerebri',
    corticalGeo: buildFalxCerebri(S, isSdh),
    cancellousGeo: null,
    colorHex: '#d8cbb2',
    defaultColorHex: '#d8cbb2',
    explodePos: [0, 0.34, 0],
    pinSublabel: isSdh ? 'Stops SDH · subfalcine shift' : 'Midline dural barrier',
    anatomicalGroup: 'primary',
    opacity: 0.24,
  });

  const ventVariant: VentricleVariant = isSdh
    ? 'sdh-shift'
    : isSah
      ? 'sah-hydro'
      : isIch
        ? 'ich-compress'
        : 'normal';
  specs.push({
    id: 'lateral-ventricles',
    label: 'Lateral & Third Ventricles',
    corticalGeo: buildLateralVentricles(S, ventVariant),
    cancellousGeo: null,
    colorHex: '#6c92b8',
    defaultColorHex: '#7c98b4',
    explodePos: [0, 0.20, -0.22],
    pinSublabel: isSah
      ? 'Early temporal horn dilation'
      : isSdh
        ? 'Right effacement + midline shift'
        : 'Symmetric C-shaped horns',
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'basal-ganglia',
    label: 'Basal Ganglia (Caudate, Lentiform & Thalamus)',
    corticalGeo: buildBasalGangliaAndThalamus(S),
    cancellousGeo: null,
    colorHex: '#c8b09a',
    defaultColorHex: '#c4b2a0',
    explodePos: [0, -0.10, 0.14],
    pinSublabel: 'Deep gray nuclei & internal capsule',
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // SECONDARY GROUP: Circle of Willis, Dural Venous Sinuses & Acute Pathologies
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
    colorHex: '#d64552',
    defaultColorHex: '#cf525c',
    explodePos: [0, -0.34, 0.16],
    pinSublabel: isWatershed
      ? 'Tight proximal right ICA stenosis'
      : 'ICAs · ACAs/AComm · MCAs · Basilar/PCAs',
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'dural-venous-sinuses',
    label: 'Superior Sagittal & Transverse Sinuses',
    corticalGeo: buildDuralVenousSinuses(S, isCvst),
    cancellousGeo: null,
    colorHex: '#4274ae',
    defaultColorHex: '#4b78ac',
    explodePos: [0, 0.32, -0.38],
    pinSublabel: isCvst ? 'Anterior SSS & transverse outflow' : 'Patent SSS -> Torcula -> Transverse',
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
      colorHex: '#e67e88',
      defaultColorHex: '#e67e88',
      explodePos: [-0.30, -0.26, 0.24],
      pinSublabel: 'Translucent M1 wall revealing clot',
      anatomicalGroup: 'secondary',
      opacity: 0.26,
    });
    specs.push({
      id: 'mca-m1-thrombus',
      label: 'Hyperdense Right M1 Intraluminal Thrombus',
      corticalGeo: m1Thrombus,
      cancellousGeo: null,
      colorHex: '#c82034',
      defaultColorHex: '#c82034',
      // Wave 2 Lesson #1: keep intraluminal thrombus STRICTLY INSIDE its translucent vessel sleeve!
      displacedPos: [0, 0, 0],
      displacedScale: [1.06, 1.06, 1.06],
      explodePos: [-0.30, -0.26, 0.34],
      pinSublabel: 'Hyperdense MCA sign · CTA cutoff',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'mca-distal-hypoperfused',
      label: 'Hypoperfused Right M2–M3 Branches (CTA Cutoff)',
      corticalGeo: buildRightDistalMcaBranches(S),
      cancellousGeo: null,
      colorHex: '#84748c',
      defaultColorHex: '#84748c',
      explodePos: [-0.52, -0.10, 0.14],
      pinSublabel: 'Reduced distal collateral opacification',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'mca-aspects-territory',
      label: 'Right MCA ASPECTS Territory (M1–M6 + Lentiform)',
      corticalGeo: aspectsWedge,
      cancellousGeo: null,
      colorHex: '#e89046',
      defaultColorHex: '#e89046',
      explodePos: [-0.66, 0.18, 0.14],
      pinSublabel: 'Cytotoxic edema · DWI core + penumbra',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
      opacity: 0.30,
    });
    specs.push({
      id: 'mca-insular-ribbon',
      label: 'Loss of Right Insular Ribbon (ASPECTS I)',
      corticalGeo: insularRibbon,
      cancellousGeo: null,
      colorHex: '#f0b24a',
      defaultColorHex: '#f0b24a',
      displacedPos: [-0.20, 0.08, 0.10],
      displacedRot: [0, -0.10, 0.08],
      explodePos: [-0.78, 0.20, 0.24],
      pinSublabel: 'Earliest NCCT ischemic sign',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isWatershed) {
    const { icaPlaque, stringOfPearls, corticalBorderzone } = buildWatershedParts(S);
    specs.push({
      id: 'watershed-ica-plaque',
      label: 'Proximal Right ICA High-Grade Stenosis Plaque',
      corticalGeo: icaPlaque,
      cancellousGeo: null,
      colorHex: '#e4b64c',
      defaultColorHex: '#e4b64c',
      explodePos: [-0.26, -0.58, 0.28],
      pinSublabel: '> 85% NASCET hemodynamic stenosis',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'watershed-string-of-pearls',
      label: 'Deep Centrum Semiovale "String of Pearls" Infarcts',
      corticalGeo: stringOfPearls,
      cancellousGeo: null,
      colorHex: '#f09c42',
      defaultColorHex: '#f09c42',
      displacedPos: [-0.10, 0.08, 0.04],
      displacedScale: [1.06, 1.06, 1.06],
      explodePos: [-0.52, 0.44, 0.04],
      pinSublabel: 'Internal borderzone chain (DWI bright)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'watershed-cortical-zones',
      label: 'External Cortical Borderzone Wedges (ACA-MCA / MCA-PCA)',
      corticalGeo: corticalBorderzone,
      cancellousGeo: null,
      colorHex: '#d97248',
      defaultColorHex: '#d97248',
      displacedPos: [-0.12, 0.10, 0],
      explodePos: [-0.62, 0.48, 0],
      pinSublabel: 'Anterior & posterior cortical junctions',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isEdh) {
    const { biconvexMass, tornMma, calvarialWindow, fractureLine } = buildEdhParts(S);
    specs.push({
      id: 'edh-biconvex-mass',
      label: 'Biconvex Arterial Epidural Hematoma (EDH)',
      corticalGeo: biconvexMass,
      cancellousGeo: null,
      colorHex: '#d93244',
      defaultColorHex: '#d93244',
      displacedPos: [-0.08, 0.02, 0.02],
      explodePos: [-0.68, 0.20, -0.06],
      pinSublabel: 'Lentiform · strictly bounded by sutures',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'edh-torn-mma',
      label: 'Torn Right Middle Meningeal Artery (MMA)',
      corticalGeo: tornMma,
      cancellousGeo: null,
      colorHex: '#ff4a5c',
      defaultColorHex: '#ff4a5c',
      explodePos: [-0.60, -0.08, 0.02],
      pinSublabel: 'High-pressure arterial bleed at pterion',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'edh-calvarial-window',
      label: 'Translucent Temporoparietal Calvarial Bone Flap',
      corticalGeo: calvarialWindow,
      cancellousGeo: null,
      colorHex: '#e6dfd3',
      defaultColorHex: '#e6dfd3',
      // Translucent compact outward lift so 100% of the biconvex EDH & torn MMA remain unobstructed
      displacedPos: [-0.22 * S, 0.04 * S, 0.02 * S],
      explodePos: [-0.94, 0.34, -0.08],
      pinSublabel: 'Overlying calvarial bone window',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
      opacity: 0.22,
    });
    specs.push({
      id: 'edh-temporal-fracture',
      label: 'Linear Temporal Bone Fracture Line',
      corticalGeo: fractureLine,
      cancellousGeo: null,
      colorHex: '#f0b858',
      defaultColorHex: '#e8ae4a',
      displacedPos: [-0.22 * S, 0.04 * S, 0.02 * S],
      explodePos: [-0.94, 0.34, -0.08],
      pinSublabel: 'Linear fracture crossing MMA groove',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else if (isSdh) {
    const { crescentLayer, bridgingVeins } = buildSdhParts(S);
    specs.push({
      id: 'sdh-crescent-layer',
      label: 'Crescentic Venous Subdural Hematoma (SDH)',
      corticalGeo: crescentLayer,
      cancellousGeo: null,
      colorHex: '#a82238',
      defaultColorHex: '#a82238',
      displacedPos: [-0.14, 0.04, 0.02],
      explodePos: [-0.72, 0.22, 0.02],
      pinSublabel: 'Crosses sutures · stops at midline falx',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'sdh-bridging-veins',
      label: 'Torn Superior Cortical Bridging Veins',
      corticalGeo: bridgingVeins,
      cancellousGeo: null,
      colorHex: '#5a8ad4',
      defaultColorHex: '#5a8ad4',
      explodePos: [-0.22, 0.50, -0.06],
      pinSublabel: 'Venous shear near sagittal sinus',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isSah) {
    const { aneurysmNeckBase, aneurysmRuptureCap, basalCisternStar } = buildSahParts(S);
    specs.push({
      id: 'sah-acomm-aneurysm',
      label: 'Ruptured AComm Saccular Berry Aneurysm',
      corticalGeo: aneurysmNeckBase,
      cancellousGeo: null,
      colorHex: '#e3364a',
      defaultColorHex: '#e3364a',
      explodePos: [0, -0.20, 0.44],
      pinSublabel: 'Most common ruptured aneurysm (~35%)',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'sah-rupture-cap',
      label: 'Aneurysm Dome Rupture Bleb (Cut-Out)',
      corticalGeo: aneurysmRuptureCap,
      cancellousGeo: null,
      colorHex: '#ff5e6c',
      defaultColorHex: '#ff5e6c',
      // Compact dome cap reveal
      displacedPos: [0.02, 0.14, 0.22],
      displacedRot: [0.18, 0.08, 0],
      explodePos: [0.04, -0.04, 0.68],
      pinSublabel: 'Focal daughter bleb rupture point',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'sah-basal-cisterns',
      label: 'Star-Shaped Basal Cistern & Sylvian SAH Cast',
      corticalGeo: basalCisternStar,
      cancellousGeo: null,
      colorHex: '#c22b3e',
      defaultColorHex: '#c22b3e',
      explodePos: [0, -0.44, 0.16],
      pinSublabel: 'Suprasellar pentagon + Sylvian blood',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isIch) {
    const { putaminalCore, ivhCast, edemaCuff, lenticulostriate } = buildIchParts(S);
    specs.push({
      id: 'ich-putaminal-core',
      label: 'Hypertensive Right Putaminal Hematoma (ICH)',
      corticalGeo: putaminalCore,
      cancellousGeo: null,
      colorHex: '#b82034',
      defaultColorHex: '#b82034',
      explodePos: [-0.52, 0.02, 0.14],
      pinSublabel: 'Classic putaminal/external capsule site',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'ich-ivh-cast',
      label: 'Medial Intraventricular Rupture (IVH Cast)',
      corticalGeo: ivhCast,
      cancellousGeo: null,
      colorHex: '#df3c4c',
      defaultColorHex: '#df3c4c',
      displacedPos: [0.04, 0.04, 0.06],
      explodePos: [-0.16, 0.18, -0.14],
      pinSublabel: 'Ventricular extension + occipital pool',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'ich-edema-cuff',
      label: 'Perihematomal Vasogenic Edema Cuff',
      corticalGeo: edemaCuff,
      cancellousGeo: null,
      colorHex: '#eab448',
      defaultColorHex: '#eab448',
      // Compact lift so the golden edema halo frames the crimson hematoma cleanly
      displacedPos: [-0.14, 0.06, 0.18],
      explodePos: [-0.72, 0.12, 0.30],
      pinSublabel: 'Hypodense perihematomal edema halo',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
      opacity: 0.28,
    });
    specs.push({
      id: 'ich-lenticulostriate',
      label: 'Ruptured Lateral Lenticulostriate Perforators',
      corticalGeo: lenticulostriate,
      cancellousGeo: null,
      colorHex: '#ff4858',
      defaultColorHex: '#ff4858',
      explodePos: [-0.42, -0.24, 0.20],
      pinSublabel: 'Charcot-Bouchard microaneurysm rupture',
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
      label: 'Translucent Superior Sagittal Sinus Open Window',
      corticalGeo: sssSleeve,
      cancellousGeo: null,
      colorHex: '#68a2e6',
      defaultColorHex: '#68a2e6',
      explodePos: [0, 0.44, -0.40],
      pinSublabel: 'Enhancing dural walls around clot',
      anatomicalGroup: 'secondary',
      opacity: 0.26,
    });
    specs.push({
      id: 'cvst-sss-thrombus',
      label: 'Intraluminal Superior Sagittal Sinus Thrombus Cast',
      corticalGeo: sssThrombus,
      cancellousGeo: null,
      colorHex: '#b8203a',
      defaultColorHex: '#b8203a',
      // Wave 2 Lesson #1: keep intraluminal thrombus STRICTLY INSIDE translucent SSS sleeve!
      displacedPos: [0, 0, 0],
      displacedScale: [1.04, 1.04, 1.02],
      explodePos: [0, 0.56, -0.46],
      pinSublabel: 'Dense delta + non-filling intraluminal clot',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-empty-delta-rim',
      label: 'Torcular "Empty Delta Sign" Enhancing Dural Rim',
      corticalGeo: emptyDeltaRim,
      cancellousGeo: null,
      colorHex: '#f2d682',
      defaultColorHex: '#f2d682',
      explodePos: [0, 0.36, -0.66],
      pinSublabel: 'Triangular CTV/MRV collateral wall enhancement',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-venous-infarct',
      label: 'Parasagittal Hemorrhagic Venous Infarct',
      corticalGeo: venousInfarct,
      cancellousGeo: null,
      colorHex: '#c63a58',
      defaultColorHex: '#c63a58',
      explodePos: [-0.52, 0.56, -0.18],
      pinSublabel: 'Non-arterial parasagittal hemorrhage',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cvst-venous-edema',
      label: 'Venous Congestion Vasogenic Edema Halo',
      corticalGeo: venousEdema,
      cancellousGeo: null,
      colorHex: '#e6ae4c',
      defaultColorHex: '#e6ae4c',
      displacedPos: [-0.16, 0.12, 0.06],
      explodePos: [-0.66, 0.68, -0.12],
      pinSublabel: 'Crosses ACA-MCA arterial territory',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
      opacity: 0.28,
    });
    specs.push({
      id: 'cvst-cord-vein',
      label: 'Thrombosed Cortical Vein ("Cord Sign")',
      corticalGeo: corticalCordVein,
      cancellousGeo: null,
      colorHex: '#d8364e',
      defaultColorHex: '#d8364e',
      explodePos: [-0.36, 0.64, -0.22],
      pinSublabel: 'Hyperdense thrombosed cortical tributary',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
