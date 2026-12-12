import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';
import { shadeBonePathologyZone } from './shoulderAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher (Suprahyoid Deep Neck Spaces 3D)
// Produces 100% watertight, manifold, outward-wound, zero-facet open-axial
// suprahyoid deep neck anatomy: mandible, C2-C3 vertebra, styloid processes,
// oropharyngeal airway, golden prestyloid parapharyngeal space (PPS) fat compass,
// bilateral parotid glands, masticator muscle slings, carotid sheath bundles
// (ICA, ECA, IJV, CN X), palatine tonsils, prevertebral muscles, and 6 fellowship-
// grade deep neck space pathologies with compact lifted cutaway caps.
//
// Anatomical Coordinate Frame (Right-Handed Three.js):
//   -X = Patient Right (pathology side)  |  +X = Patient Left (normal control)
//   +Y = Superior / Cranial              |  -Y = Inferior / Caudal
//   +Z = Anterior (Mandible / Airway)    |  -Z = Posterior (C2-C3 Vertebra)
// ============================================================================

export const NECK_MM_PER_UNIT = 34.0;

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-6));
  return t * t * (3 - 2 * t);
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
  const h = clamp01((pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8));
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = ra + (rb - ra) * h;
  return Math.hypot(dx, dy, dz) - r;
}

/** Signed distance to a 2D triangle in the XZ plane (negative inside). */
function sdTriangleXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number
): number {
  const e0x = bx - ax;
  const e0z = bz - az;
  const e1x = cx - bx;
  const e1z = cz - bz;
  const e2x = ax - cx;
  const e2z = az - cz;

  const v0x = px - ax;
  const v0z = pz - az;
  const v1x = px - bx;
  const v1z = pz - bz;
  const v2x = px - cx;
  const v2z = pz - cz;

  const t0 = clamp01((v0x * e0x + v0z * e0z) / Math.max(e0x * e0x + e0z * e0z, 1e-8));
  const pq0x = v0x - e0x * t0;
  const pq0z = v0z - e0z * t0;

  const t1 = clamp01((v1x * e1x + v1z * e1z) / Math.max(e1x * e1x + e1z * e1z, 1e-8));
  const pq1x = v1x - e1x * t1;
  const pq1z = v1z - e1z * t1;

  const t2 = clamp01((v2x * e2x + v2z * e2z) / Math.max(e2x * e2x + e2z * e2z, 1e-8));
  const pq2x = v2x - e2x * t2;
  const pq2z = v2z - e2z * t2;

  const s = Math.sign(e0x * e2z - e0z * e2x) || 1;
  const d0Sq = pq0x * pq0x + pq0z * pq0z;
  const d1Sq = pq1x * pq1x + pq1z * pq1z;
  const d2Sq = pq2x * pq2x + pq2z * pq2z;
  const minDistSq = Math.min(d0Sq, d1Sq, d2Sq);

  const c0 = s * (v0x * e0z - v0z * e0x);
  const c1 = s * (v1x * e1z - v1z * e1x);
  const c2 = s * (v2x * e2z - v2z * e2x);
  const minCross = Math.min(c0, c1, c2);

  return -Math.sqrt(minDistSq) * Math.sign(minCross);
}

/** Smooth 3D organic surface undulation for lobulated tumors and inflammatory rims. */
function organicRipple(x: number, y: number, z: number, freq: number): number {
  return (
    Math.sin(x * freq + y * freq * 0.77) *
      Math.cos(y * freq * 0.89 - z * freq * 0.83) +
    0.52 * Math.sin(z * freq * 1.31 + x * freq * 1.14 - y * freq * 0.61)
  );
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
// Module-Level Geometry Cache (always returns .clone() for safe scene disposal)
// ============================================================================

const geoCache = new Map<string, THREE.BufferGeometry>();

function cachedGeo(key: string, buildFn: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const hit = geoCache.get(key);
  if (hit) return hit.clone();
  const built = buildFn();
  geoCache.set(key, built);
  return built.clone();
}

// ============================================================================
// 1. PRIMARY OSTEOLOGY & AIRWAY (Mandible, C2-C3 Vertebra, Styloid, Airway, PPS Fat)
// ============================================================================

/**
 * Watertight SDF Mandible: horseshoe mental symphysis & body sweeping to bilateral
 * gonial angles, ascending rami, coronoid processes, and condylar necks/heads.
 * In `Masticator-Sarcoma`, sculpts focal osteolytic cortical permeation on the right
 * ramus and paints vertex pathology shading via `shadeBonePathologyZone`.
 */
function buildMandible(withSarcomaInvasion: boolean): THREE.BufferGeometry {
  return cachedGeo(`mandible:${withSarcomaInvasion ? 'sarcoma' : 'normal'}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      // Symmetrical horseshoe arch via |x|
      const ax = Math.abs(x);

      // Anterior mental symphysis & chin prominence
      let d = sdEllipsoid(ax, y, z, 0.0, -0.34, 1.50, 0.34, 0.21, 0.14);

      // Curved mandibular body segments (anterior -> lateral -> gonial angle)
      const dBody1 = sdTaperedCapsule(ax, y, z, 0.08, -0.34, 1.50, 0.66, -0.36, 1.32, 0.145, 0.138);
      const dBody2 = sdTaperedCapsule(ax, y, z, 0.66, -0.36, 1.32, 1.12, -0.38, 0.74, 0.138, 0.132);
      // Alveolar ridge subtle superior lip along anterior horseshoe
      const dAlv1 = sdTaperedCapsule(ax, y, z, 0.06, -0.18, 1.44, 0.60, -0.20, 1.26, 0.092, 0.088);
      const dAlv2 = sdTaperedCapsule(ax, y, z, 0.60, -0.20, 1.26, 1.02, -0.22, 0.76, 0.088, 0.082);

      // Gonial angle & ascending mandibular ramus (broad flattened bone plate)
      const dRamusPost = sdTaperedCapsule(ax, y, z, 1.14, -0.36, 0.68, 1.20, 0.42, 0.14, 0.118, 0.095);
      const dRamusAnt = sdTaperedCapsule(ax, y, z, 1.08, -0.24, 0.78, 1.18, 0.44, 0.56, 0.105, 0.084);
      const dRamusWeb = sdEllipsoid(ax, y, z, 1.16, 0.04, 0.44, 0.092, 0.44, 0.32);

      // Condylar head (posterior) & coronoid process (anterior) framing sigmoid notch
      const dCondyle = sdEllipsoid(ax, y, z, 1.21, 0.54, 0.08, 0.125, 0.095, 0.085);
      const dCoronoid = sdTaperedCapsule(ax, y, z, 1.18, 0.34, 0.56, 1.17, 0.54, 0.60, 0.075, 0.042);

      d = smin(d, dBody1, 0.10);
      d = smin(d, dBody2, 0.10);
      d = smin(d, dAlv1, 0.08);
      d = smin(d, dAlv2, 0.08);
      d = smin(d, dRamusPost, 0.10);
      d = smin(d, dRamusAnt, 0.10);
      d = smin(d, dRamusWeb, 0.09);
      d = smin(d, dCondyle, 0.06);
      d = smin(d, dCoronoid, 0.06);

      // Carve clean sigmoid (mandibular) notch between coronoid and condyle
      const dNotch = sdEllipsoid(ax, y, z, 1.19, 0.58, 0.34, 0.24, 0.18, 0.17);
      d = smax(d, -dNotch, 0.04);

      // Subtle cortical erosion/permeation crater on right (-X) ramus in Masticator-Sarcoma
      if (withSarcomaInvasion) {
        const dErosion =
          sdEllipsoid(x, y, z, -1.16, 0.06, 0.42, 0.16, 0.24, 0.20) +
          0.018 * organicRipple(x, y, z, 12.0);
        d = smax(d, -dErosion, 0.03);
      }

      // Clean museum axial bottom & top trims
      d = smax(d, -0.62 - y, 0.03);
      d = smax(d, y - 0.62, 0.03);
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-1.46, -0.72, -0.14],
      [1.46, 0.72, 1.72],
      54,
      36,
      46
    );

    if (withSarcomaInvasion) {
      shadeBonePathologyZone(
        geo,
        new THREE.Vector3(-1.16, 0.06, 0.42),
        0.58,
        '#c43946',
        0.88
      );
    }
    return geo;
  });
}

/**
 * Watertight SDF C2-C3 Cervical Vertebra + Posterior Arch anchoring the Perivertebral Space.
 * Features vertebral body, superior odontoid/dens prominence, transverse processes with
 * foramina transversaria, pedicles, laminae enclosing the spinal canal, and bifid spinous process.
 */
function buildCervicalVertebra(): THREE.BufferGeometry {
  return cachedGeo('c2-c3-vertebra', () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);

      // C2-C3 vertebral body (anterior column)
      let d = sdEllipsoid(x, y, z, 0.0, -0.12, -0.84, 0.37, 0.48, 0.29);
      // Slight anterior vertebral body flattening / waist
      const dBodyCore = sdTaperedCapsule(x, y, z, 0.0, -0.52, -0.84, 0.0, 0.32, -0.84, 0.31, 0.29);
      d = smin(d, dBodyCore, 0.09);

      // Superior odontoid / dens peg rising cleanly on C2
      const dDens = sdTaperedCapsule(x, y, z, 0.0, 0.24, -0.82, 0.0, 0.50, -0.82, 0.145, 0.105);
      d = smin(d, dDens, 0.06);

      // Bilateral lateral masses & transverse processes
      const dLatMass = sdEllipsoid(ax, y, z, 0.44, -0.06, -0.92, 0.18, 0.26, 0.18);
      const dTransverse = sdTaperedCapsule(ax, y, z, 0.34, -0.10, -0.90, 0.62, -0.12, -0.94, 0.11, 0.075);

      // Bilateral pedicles and posterior laminae framing the central spinal canal
      const dPedicle = sdTaperedCapsule(ax, y, z, 0.28, -0.10, -0.92, 0.42, -0.10, -1.24, 0.105, 0.095);
      const dLamina = sdTaperedCapsule(ax, y, z, 0.42, -0.10, -1.24, 0.04, -0.14, -1.46, 0.098, 0.095);

      // Characteristic cervical bifid spinous process
      const dSpinous = sdTaperedCapsule(ax, y, z, 0.04, -0.14, -1.44, 0.08, -0.18, -1.66, 0.085, 0.052);

      d = smin(d, dLatMass, 0.07);
      d = smin(d, dTransverse, 0.06);
      d = smin(d, dPedicle, 0.06);
      d = smin(d, dLamina, 0.06);
      d = smin(d, dSpinous, 0.06);

      // Carve crisp central spinal canal & bilateral foramina transversaria
      const dCanal = sdEllipsoid(x, y, z, 0.0, -0.10, -1.22, 0.22, 0.72, 0.18);
      const dForamen = sdEllipsoid(ax, y, z, 0.48, -0.10, -0.92, 0.072, 0.66, 0.072);
      d = smax(d, -dCanal, 0.03);
      d = smax(d, -dForamen, 0.025);

      // Clean museum axial bottom & top trims
      d = smax(d, -0.62 - y, 0.03);
      d = smax(d, y - 0.54, 0.03);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.78, -0.72, -1.80],
      [0.78, 0.64, -0.44],
      46,
      38,
      44
    );
  });
}

/**
 * Watertight Bilateral Styloid Processes — the exact bony landmark dividing the
 * prestyloid Parapharyngeal Space (anterior) from the poststyloid Carotid Space (posterior)
 * and forming the posterior gate of the stylomandibular tunnel.
 */
function buildStyloidProcesses(): THREE.BufferGeometry {
  return cachedGeo('styloid-processes', () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);
      // Base emerging from skull base plane descending anteromedially
      const dSpike = sdTaperedCapsule(ax, y, z, 0.96, 0.56, -0.34, 0.80, -0.18, -0.20, 0.064, 0.028);
      const dCollar = sdEllipsoid(ax, y, z, 0.97, 0.56, -0.34, 0.088, 0.065, 0.082);
      return smin(dSpike, dCollar, 0.03);
    };

    return extractSurfaceNets(
      sdf,
      [-1.16, -0.30, -0.52],
      [1.16, 0.72, -0.08],
      48,
      32,
      24
    );
  });
}

type AirwayMode = 'normal' | 'rpa' | 'pta';

/**
 * Translucent Oropharyngeal Airway Column (`opacity: 0.22`) showing exact mass effect:
 * - `rpa`: posterior pharyngeal wall visibly bowed anteriorly by retropharyngeal abscess
 * - `pta`: right lateral airway wall indented medially across midline by peritonsillar abscess
 */
function buildOropharyngealAirway(mode: AirwayMode): THREE.BufferGeometry {
  return cachedGeo(`airway:${mode}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      // Gentle anatomical widening at superior nasopharynx/oropharynx transition
      const yFlare = 1.0 + 0.08 * smoothstep(-0.2, 0.5, y);
      let d = sdEllipsoid(x, y, z, 0.0, -0.02, 0.18, 0.34 * yFlare, 0.88, 0.20 * yFlare);

      // Subtle anterior concavity from tongue base
      const dTongueIndent = sdEllipsoid(x, y, z, 0.0, -0.14, 0.44, 0.28, 0.46, 0.16);
      d = smax(d, -dTongueIndent, 0.05);

      if (mode === 'rpa') {
        // Posterior pharyngeal wall bowed sharply anteriorly (+Z) by midline retropharyngeal abscess
        const dRpaPush = sdEllipsoid(x, y, z, -0.02, 0.02, -0.12, 0.42, 0.44, 0.26);
        d = smax(d, -dRpaPush, 0.05);
      } else if (mode === 'pta') {
        // Right lateral oropharyngeal wall indented medially toward +X by peritonsillar abscess
        const dPtaPush = sdEllipsoid(x, y, z, -0.36, 0.04, 0.18, 0.34, 0.38, 0.26);
        d = smax(d, -dPtaPush, 0.05);
      }

      // Clean museum axial top/bottom ends (proud above soft tissue slab for instant readability)
      d = smax(d, -0.66 - y, 0.03);
      d = smax(d, y - 0.56, 0.03);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.50, -0.76, -0.18],
      [0.50, 0.66, 0.50],
      32,
      36,
      26
    );
  });
}

type PpsMode =
  | 'normal'
  | 'parotid-anteromedial'
  | 'carotid-anterior'
  | 'vagal-anterior'
  | 'rpa-subtle'
  | 'pta-posterolateral'
  | 'masticator-posteromedial';

/**
 * Builds one Golden Prestyloid Parapharyngeal Space (PPS) Fat Triangle prism
 * (`side: 'left' | 'right'`). On the Right (`-X`), vertices deform in the exact
 * textbook radiologic displacement vector for every deep neck space pathology!
 */
function buildPpsFatTriangle(side: 'left' | 'right', mode: PpsMode): THREE.BufferGeometry {
  const key = side === 'left' ? `pps-left:${mode === 'rpa-subtle' ? 'rpa' : 'norm'}` : `pps-right:${mode}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;

    // Normal baseline axial triangle vertices (in Right-side coordinates, mirrored by s):
    // A = medial apex (near tonsil/airway), B = anterolateral vertex (behind medial pterygoid),
    // C = posterior vertex (anterior to styloid/carotid sheath)
    let ax = 0.48;
    let az = 0.14;
    let bx = 0.85;
    let bz = 0.17;
    let cx = 0.67;
    let cz = -0.16;

    if (side === 'right') {
      if (mode === 'parotid-anteromedial') {
        // Deep-lobe parotid mass pushes PPS fat ANTEROMEDIAL (crescent hugging anteromedial tumor edge)
        ax = 0.38;
        az = 0.34;
        bx = 0.70;
        bz = 0.42;
        cx = 0.49;
        cz = 0.10;
      } else if (mode === 'carotid-anterior') {
        // Carotid Body Tumor pushes PPS fat strictly ANTERIOR
        ax = 0.48;
        az = 0.36;
        bx = 0.86;
        bz = 0.39;
        cx = 0.66;
        cz = 0.16;
      } else if (mode === 'vagal-anterior') {
        // Vagal Schwannoma pushes ICA/ECA + PPS fat strictly ANTERIOR
        ax = 0.46;
        az = 0.38;
        bx = 0.84;
        bz = 0.40;
        cx = 0.64;
        cz = 0.18;
      } else if (mode === 'rpa-subtle') {
        // Retropharyngeal abscess stays midline -> PPS fat preserved with subtle anterolateral nudge
        ax = 0.53;
        az = 0.19;
        bx = 0.88;
        bz = 0.21;
        cx = 0.72;
        cz = -0.10;
      } else if (mode === 'pta-posterolateral') {
        // Peritonsillar abscess (PMS) pushes PPS fat POSTEROLATERAL
        ax = 0.68;
        az = -0.02;
        bx = 0.96;
        bz = 0.06;
        cx = 0.82;
        cz = -0.26;
      } else if (mode === 'masticator-posteromedial') {
        // Masticator Space sarcoma pushes PPS fat POSTEROMEDIAL
        ax = 0.42;
        az = -0.04;
        bx = 0.68;
        bz = 0.00;
        cx = 0.56;
        cz = -0.26;
      }
    } else if (mode === 'rpa-subtle') {
      ax = 0.53;
      az = 0.19;
      bx = 0.88;
      bz = 0.21;
      cx = 0.72;
      cz = -0.10;
    }

    const vAx = s * ax;
    const vBx = s * bx;
    const vCx = s * cx;

    // Compute tight bounding box with generous padding
    const minX = Math.min(vAx, vBx, vCx) - 0.18;
    const maxX = Math.max(vAx, vBx, vCx) + 0.18;
    const minZ = Math.min(az, bz, cz) - 0.18;
    const maxZ = Math.max(az, bz, cz) + 0.18;

    const sdf: SdfFn = (x, y, z) => {
      // Gentle anatomical inverted-pyramid taper (slightly fuller superiorly at axial cut face)
      const taper = 1.0 + 0.08 * clamp01((y + 0.5) / 0.9);
      const midX = (vAx + vBx + vCx) / 3;
      const midZ = (az + bz + cz) / 3;
      const qx = midX + (x - midX) / taper;
      const qz = midZ + (z - midZ) / taper;

      const dTri = sdTriangleXZ(qx, qz, vAx, az, vBx, bz, vCx, cz) - 0.032;
      const dY = Math.max(-0.54 - y, y - 0.37);
      // Smooth beveled axial prism
      return smax(dTri, dY, 0.045) + 0.006 * organicRipple(x, y, z, 11.0);
    };

    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.66, minZ],
      [maxX, 0.48, maxZ],
      28,
      28,
      28
    );

    // Luminous golden-adipose vertex shading (brighter axial top cut face so compass pops!)
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colDeep = new THREE.Color('#d9a226');
      const colMid = new THREE.Color('#f2c844');
      const colTop = new THREE.Color('#ffe066');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ny = norm.getY(i);
        const lobule = 0.5 + 0.5 * Math.sin(x * 24 + z * 22 + y * 14);
        const topMask = smoothstep(0.45, 0.88, ny);
        tmp.copy(colDeep).lerp(colMid, 0.45 + 0.35 * lobule);
        tmp.lerp(colTop, topMask * 0.72);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    return geo;
  });
}

// ============================================================================
// 2. SECONDARY DEEP NECK SOFT-TISSUE COMPARTMENTS
// ============================================================================

/**
 * Watertight SDF Parotid Gland (superficial lobe lateral to posterior ramus +
 * deep lobe curving medially toward the stylomandibular tunnel).
 */
function buildParotidGland(side: 'left' | 'right', compressedByPleomorphic: boolean): THREE.BufferGeometry {
  const key = `parotid:${side}:${compressedByPleomorphic ? 'pleo' : 'norm'}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s; // positive on this side

      // Superficial lobe draped posterolaterally behind ramus & masseter
      const dSup = sdEllipsoid(sx, y, z, 1.44, -0.06, -0.10, 0.24, 0.44, 0.34);
      const dTail = sdEllipsoid(sx, y, z, 1.32, -0.26, -0.34, 0.20, 0.32, 0.22);
      // Deep lobe curving medially behind posterior border of ramus into stylomandibular tunnel
      const dDeep = sdEllipsoid(sx, y, z, 1.06, -0.06, -0.16, 0.20, 0.34, 0.18);

      let d = smin(dSup, dTail, 0.12);
      d = smin(d, dDeep, 0.11);

      // Cleanly carve slot for the posterior border of mandibular ramus (zero clipping!)
      const dRamusSlot = sdEllipsoid(sx, y, z, 1.19, 0.02, 0.24, 0.14, 0.56, 0.20);
      d = smax(d, -dRamusSlot, 0.04);

      if (compressedByPleomorphic && side === 'right') {
        // Carve crisp smooth bed in right deep lobe where pleomorphic adenoma expands medially
        const dTumorBed = sdEllipsoid(x, y, z, -0.92, -0.02, -0.08, 0.36, 0.38, 0.34);
        d = smax(d, -dTumorBed, 0.04);
      }

      // Subtle salivary lobulation + clean museum axial cutaway at y = +0.35
      d += 0.008 * organicRipple(x, y, z, 11.5);
      d = smax(d, -0.54 - y, 0.035);
      d = smax(d, y - 0.35, 0.03);
      return d;
    };

    const minX = side === 'left' ? 0.72 : -1.80;
    const maxX = side === 'left' ? 1.80 : -0.72;
    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.64, -0.66],
      [maxX, 0.46, 0.36],
      32,
      30,
      32
    );

    // Warm rose-tan salivary parenchymal vertex shading
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colOuter = new THREE.Color('#c28778');
      const colCut = new THREE.Color('#dfb09e');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        const topCut = smoothstep(0.5, 0.9, ny);
        const lob = 0.5 + 0.5 * Math.sin(pos.getX(i) * 19 + pos.getZ(i) * 21);
        tmp.copy(colOuter).lerp(colCut, topCut * 0.68 + lob * 0.14);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    return geo;
  });
}

/**
 * Watertight SDF Masticator Muscle Sling: Masseter (lateral to mandibular ramus) +
 * Medial Pterygoid (medial to ramus, forming the anterolateral boundary of the PPS!).
 */
function buildMasticatorMuscles(side: 'left' | 'right', infiltratedBySarcoma: boolean): THREE.BufferGeometry {
  const key = `masticator:${side}:${infiltratedBySarcoma ? 'sarcoma' : 'norm'}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      // Masseter muscle lateral to ramus
      const dMasseter = sdEllipsoid(sx, y, z, 1.41, -0.06, 0.52, 0.16, 0.42, 0.28);
      // Medial pterygoid muscle medial to ramus (anterolateral border of PPS fat)
      const dPterygoid = sdEllipsoid(sx, y, z, 0.94, -0.04, 0.44, 0.16, 0.40, 0.24);
      let d = Math.min(dMasseter, dPterygoid);

      // Keep crisp clearance around mandibular ramus bone
      const dRamusClear = sdEllipsoid(sx, y, z, 1.17, 0.0, 0.48, 0.105, 0.56, 0.34);
      d = smax(d, -dRamusClear, 0.03);

      if (infiltratedBySarcoma && side === 'right') {
        // Carve aggressive destructive tumor bed in right masticator sling
        const dSarcomaBed = sdEllipsoid(x, y, z, -1.10, 0.02, 0.42, 0.40, 0.42, 0.36);
        d = smax(d, -dSarcomaBed, 0.04);
      }

      d = smax(d, -0.50 - y, 0.03);
      d = smax(d, y - 0.36, 0.03);
      return d;
    };

    const minX = side === 'left' ? 0.66 : -1.68;
    const maxX = side === 'left' ? 1.68 : -0.66;
    const geo = extractSurfaceNets(
      sdf,
      [minX, -0.62, 0.06],
      [maxX, 0.46, 0.92],
      32,
      30,
      30
    );

    // Striated myofascial terracotta shading
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colBase = new THREE.Color('#a85452');
      const colTop = new THREE.Color('#c97670');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        const stria = 0.5 + 0.5 * Math.sin(pos.getZ(i) * 32 + pos.getX(i) * 26);
        tmp.copy(colBase).lerp(colTop, smoothstep(0.5, 0.9, ny) * 0.55 + stria * 0.16);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    return geo;
  });
}

type CarotidMode = 'normal' | 'cbt-lyre' | 'vagal-anterior';

/**
 * Watertight SDF Carotid Artery Bifurcation (CCA -> ICA + ECA).
 * - `normal`: symmetric bifurcation with ICA posterolateral and ECA anteromedial
 * - `cbt-lyre`: classic LYRE SIGN splaying ICA posteriorly and ECA anteriorly around CBT
 * - `vagal-anterior`: BOTH ICA & ECA pushed ANTERIORLY together WITHOUT splaying!
 */
function buildCarotidArteries(side: 'left' | 'right', mode: CarotidMode): THREE.BufferGeometry {
  const key = `carotid-art:${side}:${side === 'left' ? 'norm' : mode}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;

    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;

      // Common carotid artery trunk rising to bifurcation at y = -0.28
      const bifZ = activeMode === 'vagal-anterior' ? -0.34 : -0.46;
      const dCca = sdTaperedCapsule(sx, y, z, 0.62, -0.78, -0.46, 0.62, -0.28, bifZ, 0.092, 0.098);

      let dIca: number;
      let dEca: number;

      if (activeMode === 'cbt-lyre') {
        // LYRE SIGN: ICA bowed sharply POSTERIORLY, ECA bowed sharply ANTERIORLY!
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.46, 0.72, 0.06, -0.74, 0.076, 0.068);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.72, 0.06, -0.74, 0.65, 0.56, -0.54, 0.068, 0.064);
        dIca = smin(dIca1, dIca2, 0.06);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.46, 0.70, 0.06, -0.06, 0.068, 0.058);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.70, 0.06, -0.06, 0.75, 0.54, -0.20, 0.058, 0.050);
        dEca = smin(dEca1, dEca2, 0.06);
      } else if (activeMode === 'vagal-anterior') {
        // VAGAL SCHWANNOMA: BOTH ICA & ECA pushed ANTERIORLY together (narrow ICA-ECA gap, wide ICA-IJV gap!)
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.34, 0.63, 0.08, -0.18, 0.074, 0.068);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.63, 0.08, -0.18, 0.64, 0.56, -0.36, 0.068, 0.064);
        dIca = smin(dIca1, dIca2, 0.06);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.34, 0.72, 0.08, -0.06, 0.064, 0.056);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.72, 0.08, -0.06, 0.76, 0.54, -0.18, 0.056, 0.050);
        dEca = smin(dEca1, dEca2, 0.06);
      } else {
        // Normal suprahyoid bifurcation
        const dIca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.46, 0.66, 0.10, -0.52, 0.074, 0.068);
        const dIca2 = sdTaperedCapsule(sx, y, z, 0.66, 0.10, -0.52, 0.64, 0.56, -0.50, 0.068, 0.064);
        dIca = smin(dIca1, dIca2, 0.05);

        const dEca1 = sdTaperedCapsule(sx, y, z, 0.62, -0.28, -0.46, 0.71, 0.10, -0.33, 0.064, 0.056);
        const dEca2 = sdTaperedCapsule(sx, y, z, 0.71, 0.10, -0.33, 0.75, 0.54, -0.26, 0.056, 0.050);
        dEca = smin(dEca1, dEca2, 0.05);
      }

      let d = smin(dCca, dIca, 0.05);
      d = smin(d, dEca, 0.05);
      d = smax(d, -0.76 - y, 0.025);
      d = smax(d, y - 0.54, 0.025);
      return d;
    };

    const minX = side === 'left' ? 0.42 : -0.96;
    const maxX = side === 'left' ? 0.96 : -0.42;
    return extractSurfaceNets(
      sdf,
      [minX, -0.86, -0.92],
      [maxX, 0.64, 0.10],
      28,
      46,
      36
    );
  });
}

/**
 * Watertight SDF Internal Jugular Vein (IJV) posterolateral to ICA.
 * In `Vagal-Schwannoma`, bowed posterolaterally away from the anteriorly displaced ICA!
 */
function buildInternalJugularVein(side: 'left' | 'right', mode: CarotidMode): THREE.BufferGeometry {
  const key = `ijv:${side}:${side === 'left' ? 'norm' : mode}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;

    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      let d: number;

      if (activeMode === 'vagal-anterior') {
        // Swept posterolaterally around the fusiform vagal schwannoma (separating ICA from IJV!)
        const d1 = sdTaperedCapsule(sx, y, z, 0.88, -0.78, -0.58, 1.06, 0.06, -0.76, 0.105, 0.095);
        const d2 = sdTaperedCapsule(sx, y, z, 1.06, 0.06, -0.76, 0.90, 0.54, -0.60, 0.095, 0.102);
        d = smin(d1, d2, 0.07);
      } else if (activeMode === 'cbt-lyre') {
        // Gently bowed slightly posterolaterally behind the splayed ICA
        const d1 = sdTaperedCapsule(sx, y, z, 0.88, -0.78, -0.58, 0.96, 0.06, -0.70, 0.105, 0.102);
        const d2 = sdTaperedCapsule(sx, y, z, 0.96, 0.06, -0.70, 0.88, 0.54, -0.60, 0.102, 0.105);
        d = smin(d1, d2, 0.07);
      } else {
        d = sdTaperedCapsule(sx, y, z, 0.88, -0.78, -0.58, 0.89, 0.54, -0.60, 0.108, 0.105);
      }

      d = smax(d, -0.76 - y, 0.025);
      d = smax(d, y - 0.54, 0.025);
      return d;
    };

    const minX = side === 'left' ? 0.68 : -1.26;
    const maxX = side === 'left' ? 1.26 : -0.68;
    return extractSurfaceNets(
      sdf,
      [minX, -0.86, -0.96],
      [maxX, 0.64, -0.36],
      24,
      44,
      26
    );
  });
}

/**
 * Watertight SDF Vagus Nerve (CN X) cord nestled in the posterior carotid sheath groove
 * between ICA and IJV (in `Vagal-Schwannoma`, enters and exits the poles of the tumor!).
 */
function buildVagusNerve(side: 'left' | 'right', mode: CarotidMode): THREE.BufferGeometry {
  const key = `vagus:${side}:${side === 'left' ? 'norm' : mode}`;
  return cachedGeo(key, () => {
    const s = side === 'left' ? 1 : -1;
    const activeMode: CarotidMode = side === 'left' ? 'normal' : mode;

    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      let d: number;
      if (activeMode === 'vagal-anterior') {
        // Nerve trunk entering inferior pole and exiting superior pole of fusiform schwannoma
        const dLow = sdTaperedCapsule(sx, y, z, 0.77, -0.78, -0.59, 0.79, -0.26, -0.52, 0.040, 0.056);
        const dHigh = sdTaperedCapsule(sx, y, z, 0.79, 0.34, -0.52, 0.78, 0.56, -0.59, 0.054, 0.040);
        d = Math.min(dLow, dHigh);
      } else if (activeMode === 'cbt-lyre') {
        const d1 = sdTaperedCapsule(sx, y, z, 0.77, -0.78, -0.59, 0.84, 0.06, -0.74, 0.040, 0.038);
        const d2 = sdTaperedCapsule(sx, y, z, 0.84, 0.06, -0.74, 0.78, 0.56, -0.60, 0.038, 0.040);
        d = smin(d1, d2, 0.05);
      } else {
        d = sdTaperedCapsule(sx, y, z, 0.77, -0.78, -0.59, 0.78, 0.56, -0.60, 0.040, 0.040);
      }
      d = smax(d, -0.76 - y, 0.02);
      d = smax(d, y - 0.54, 0.02);
      return d;
    };

    const minX = side === 'left' ? 0.64 : -0.98;
    const maxX = side === 'left' ? 0.98 : -0.64;
    return extractSurfaceNets(
      sdf,
      [minX, -0.84, -0.88],
      [maxX, 0.64, -0.40],
      20,
      40,
      22
    );
  });
}

/**
 * Watertight SDF Palatine Tonsils flanking the lateral oropharyngeal airway walls
 * (Pharyngeal Mucosal Space). In `Peritonsillar-Abscess`, only the intact left tonsil
 * is rendered here while the right side becomes the expanded rim-enhancing abscess.
 */
function buildPalatineTonsil(side: 'left' | 'right'): THREE.BufferGeometry {
  return cachedGeo(`tonsil:${side}`, () => {
    const s = side === 'left' ? 1 : -1;
    const sdf: SdfFn = (x, y, z) => {
      const sx = x * s;
      let d = sdEllipsoid(sx, y, z, 0.37, 0.0, 0.16, 0.095, 0.25, 0.145);
      d += 0.008 * organicRipple(x, y, z, 15.0);
      d = smax(d, y - 0.32, 0.025);
      return d;
    };

    const minX = side === 'left' ? 0.20 : -0.56;
    const maxX = side === 'left' ? 0.56 : -0.20;
    return extractSurfaceNets(
      sdf,
      [minX, -0.34, -0.06],
      [maxX, 0.38, 0.38],
      20,
      24,
      22
    );
  });
}

/**
 * Watertight SDF Prevertebral Muscles (Longus Colli & Longus Capitis) hugging the
 * anterior cortex of C2-C3 — crucially remaining flat posteriorly behind a
 * Retropharyngeal Abscess (key differentiator from Prevertebral Space infection!).
 */
function buildPrevertebralMuscles(): THREE.BufferGeometry {
  return cachedGeo('prevertebral-muscles', () => {
    const sdf: SdfFn = (x, y, z) => {
      const ax = Math.abs(x);
      const dLongus = sdEllipsoid(ax, y, z, 0.22, -0.08, -0.49, 0.19, 0.48, 0.088);
      const dBridge = sdEllipsoid(x, y, z, 0.0, -0.08, -0.50, 0.28, 0.44, 0.068);
      let d = smin(dLongus, dBridge, 0.06);
      d = smax(d, -0.58 - y, 0.03);
      d = smax(d, y - 0.36, 0.03);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.50, -0.68, -0.68],
      [0.50, 0.46, -0.32],
      30,
      30,
      20
    );
  });
}

// ============================================================================
// 3. SIX FELLOWSHIP-GRADE DEEP NECK SPACE PATHOLOGIES (Open-Axial Cup + Compact Cap)
// ============================================================================

/**
 * 1. Deep-Lobe Parotid Space Pleomorphic Adenoma (`Parotid-Pleomorphic`):
 * Lobulated T2-bright myxoid mass expanding medially through the widened
 * stylomandibular tunnel (`x = -0.92, z = -0.06`), displacing golden PPS fat anteromedially!
 */
function buildParotidPleomorphicMass(): {
  cup: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    // Classic dumbbell / lobulated deep-lobe shape squeezing through stylomandibular tunnel
    const dMain = sdEllipsoid(x, y, z, -0.88, 0.06, -0.04, 0.30, 0.44, 0.26);
    const dIsthmus = sdEllipsoid(x, y, z, -1.16, 0.04, -0.14, 0.22, 0.38, 0.20);
    const dMedLobule = sdEllipsoid(x, y, z, -0.74, 0.08, 0.04, 0.20, 0.34, 0.19);
    let d = smin(dMain, dIsthmus, 0.09);
    d = smin(d, dMedLobule, 0.08);
    d += 0.014 * organicRipple(x, y, z, 10.5);
    return d;
  };

  const cup = cachedGeo('mass:parotid-pleomorphic:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.34, 0.022);
      d = smax(d, -0.44 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-1.48, -0.52, -0.44],
      [-0.46, 0.44, 0.36],
      36,
      30,
      32
    );
    // T2-bright pearlescent pale-violet/ivory myxoid internal cut face + pale capsule rim
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colCapsule = new THREE.Color('#9e82c4');
      const colMyxoid = new THREE.Color('#dfd0f5');
      const colChondroid = new THREE.Color('#f4eeff');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      const c2 = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ny = norm.getY(i);
        const isTopCut = smoothstep(0.55, 0.90, ny);
        const r = Math.hypot((x + 0.92) / 0.36, (z + 0.06) / 0.28);
        const lob = 0.5 + 0.5 * Math.sin(x * 22 + z * 24 - y * 12);
        tmp.copy(colCapsule).lerp(colMyxoid, 0.35 + 0.25 * lob);
        if (isTopCut > 0.01) {
          c2.copy(colMyxoid).lerp(colChondroid, clamp01(1 - r * 0.72) * 0.75 + lob * 0.2);
          tmp.lerp(c2, isTopCut * 0.92);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const cap = cachedGeo('mass:parotid-pleomorphic:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.35 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.46, 0.26, -0.42],
      [-0.48, 0.60, 0.34],
      30,
      18,
      26
    );
  });

  return { cup, cap };
}

/**
 * 2. Carotid Body Tumor / Glomus Caroticum (`Carotid-Body-Tumor`):
 * Hypervascular crimson-amber lobulated paraganglioma seated strictly INSIDE the
 * splayed ICA/ECA bifurcation crotch (Lyre Sign!), with vertex-colored serpentine
 * "salt-and-pepper" flow voids on the open axial cut face!
 */
function buildCarotidBodyTumor(): {
  cup: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    const dCore = sdEllipsoid(x, y, z, -0.68, 0.08, -0.40, 0.23, 0.42, 0.24);
    const dLob1 = sdEllipsoid(x, y, z, -0.62, 0.16, -0.34, 0.16, 0.30, 0.17);
    const dLob2 = sdEllipsoid(x, y, z, -0.74, 0.02, -0.46, 0.16, 0.28, 0.17);
    let d = smin(dCore, dLob1, 0.08);
    d = smin(d, dLob2, 0.08);
    d += 0.015 * organicRipple(x, y, z, 13.0);
    return d;
  };

  const cup = cachedGeo('mass:cbt:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.34, 0.022);
      d = smax(d, -0.34 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-1.02, -0.44, -0.74],
      [-0.36, 0.44, -0.08],
      34,
      30,
      34
    );

    // Rich hypervascular crimson-amber + dark serpentine "pepper" flow voids + bright "salt" foci
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colHyper = new THREE.Color('#d43c44');
      const colAmber = new THREE.Color('#e68e42');
      const colPepper = new THREE.Color('#2b111a');
      const colSalt = new THREE.Color('#f7d58b');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ny = norm.getY(i);
        const isCut = smoothstep(0.45, 0.88, ny);
        const wave = Math.sin(x * 34 + z * 28) * Math.cos(z * 32 - x * 24 + y * 16);
        const pepperMask = smoothstep(0.32, 0.68, wave);
        const saltMask = smoothstep(0.62, 0.88, -wave * Math.sin(x * 46 - z * 42));

        tmp.copy(colHyper).lerp(colAmber, 0.34 + 0.25 * (0.5 + 0.5 * Math.sin(x * 16 + z * 16)));
        tmp.lerp(colPepper, pepperMask * (0.45 + 0.48 * isCut));
        tmp.lerp(colSalt, saltMask * (0.35 + 0.55 * isCut));

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const cap = cachedGeo('mass:cbt:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.35 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.00, 0.26, -0.72],
      [-0.38, 0.60, -0.10],
      28,
      18,
      28
    );
  });

  return { cup, cap };
}

/**
 * 3. Poststyloid Vagal Schwannoma (`Vagal-Schwannoma`):
 * Smooth encapsulated fusiform amber-ivory mass centered along CN X between the
 * anteriorly displaced ICA/ECA and the posterolaterally displaced IJV.
 */
function buildVagalSchwannoma(): {
  cup: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    // Classic smooth fusiform neural sheath spindle along CN X
    const dSpindle = sdEllipsoid(x, y, z, -0.79, 0.06, -0.52, 0.24, 0.46, 0.24);
    const dPoleLow = sdTaperedCapsule(x, y, z, -0.79, -0.34, -0.54, -0.79, 0.40, -0.52, 0.09, 0.14);
    return smin(dSpindle, dPoleLow, 0.09);
  };

  const cup = cachedGeo('mass:vagal-schwannoma:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.34, 0.022);
      d = smax(d, -0.40 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-1.12, -0.48, -0.84],
      [-0.46, 0.44, -0.20],
      34,
      32,
      34
    );

    // Classic Antoni A warm amber rim -> Antoni B creamy ivory targetoid center + tiny cystic foci
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colAntoniA = new THREE.Color('#d69c4e');
      const colAntoniB = new THREE.Color('#f2e2bc');
      const colCyst = new THREE.Color('#7ca8bf');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      const c2 = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const ny = norm.getY(i);
        const isCut = smoothstep(0.5, 0.9, ny);
        const r = Math.hypot((x + 0.79) / 0.24, (z + 0.52) / 0.24);
        const cystSpot = smoothstep(0.66, 0.90, Math.sin(x * 36 + z * 34) * Math.cos(z * 32 - x * 28));

        tmp.copy(colAntoniA).lerp(colAntoniB, 0.26);
        if (isCut > 0.01) {
          c2.copy(colAntoniA).lerp(colAntoniB, smoothstep(0.88, 0.22, r));
          c2.lerp(colCyst, cystSpot * 0.58 * smoothstep(0.82, 0.28, r));
          tmp.lerp(c2, isCut * 0.94);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const cap = cachedGeo('mass:vagal-schwannoma:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.35 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.10, 0.26, -0.82],
      [-0.48, 0.62, -0.22],
      28,
      18,
      28
    );
  });

  return { cup, cap };
}

/**
 * 4. Retropharyngeal Space Rim-Enhancing Abscess (`Retropharyngeal-Abscess`):
 * Expanded midline/paramedian bowtie collection strictly anterior to the C2-C3
 * prevertebral muscles, with a thick crimson-gold enhancing peripheral rim,
 * recessed central liquefied pus core, and anterior bowing of the posterior pharyngeal wall!
 */
function buildRetropharyngealAbscess(): {
  rimWall: THREE.BufferGeometry;
  pusCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const outerSdf: SdfFn = (x, y, z) => {
    // Classic transverse oval / subtle bowtie retropharyngeal space expansion
    const dMain = sdEllipsoid(x, y, z, -0.02, 0.06, -0.18, 0.42, 0.44, 0.22);
    const dWingR = sdEllipsoid(x, y, z, -0.26, 0.06, -0.20, 0.22, 0.38, 0.16);
    const dWingL = sdEllipsoid(x, y, z, 0.22, 0.06, -0.20, 0.22, 0.38, 0.16);
    let d = smin(dMain, dWingR, 0.08);
    d = smin(d, dWingL, 0.08);
    d += 0.010 * organicRipple(x, y, z, 11.0);
    return d;
  };

  const innerPusSdf: SdfFn = (x, y, z) => {
    return sdEllipsoid(x, y, z, -0.02, 0.06, -0.18, 0.31, 0.32, 0.13);
  };

  const rimWall = cachedGeo('mass:rpa:rim', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      // Carve open superior axial crater so thick enhancing rim rings the pus core!
      const dCrater = smax(innerPusSdf(x, y, z), -0.04 - y, 0.025);
      d = smax(d, -dCrater, 0.025);
      d = smax(d, y - 0.35, 0.02);
      d = smax(d, -0.42 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-0.56, -0.50, -0.48],
      [0.52, 0.44, 0.14],
      38,
      30,
      28
    );

    // Thick crimson-gold enhancing rim wall vertex shading
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colOuter = new THREE.Color('#c84448');
      const colRimTop = new THREE.Color('#f0a246');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        tmp.copy(colOuter).lerp(colRimTop, smoothstep(0.45, 0.90, ny) * 0.72);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const pusCore = cachedGeo('mass:rpa:pus', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = innerPusSdf(x, y, z) + 0.012;
      d = smax(d, y - 0.30, 0.02);
      d = smax(d, -0.18 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.42, -0.28, -0.38],
      [0.38, 0.38, 0.02],
      28,
      22,
      22
    );
  });

  const cap = cachedGeo('mass:rpa:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      d = smax(d, 0.36 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.54, 0.28, -0.46],
      [0.50, 0.60, 0.12],
      30,
      18,
      24
    );
  });

  return { rimWall, pusCore, cap };
}

/**
 * 5. Pharyngeal Mucosal Space (PMS) Peritonsillar Abscess / Quinsy (`Peritonsillar-Abscess`):
 * Unilateral right tonsillar rim-enhancing abscess bulging medially into the
 * oropharyngeal airway and displacing right golden PPS fat posterolaterally!
 */
function buildPeritonsillarAbscess(): {
  rimWall: THREE.BufferGeometry;
  pusCore: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const outerSdf: SdfFn = (x, y, z) => {
    const dMain = sdEllipsoid(x, y, z, -0.38, 0.08, 0.18, 0.30, 0.42, 0.24);
    const dMedBulge = sdEllipsoid(x, y, z, -0.22, 0.08, 0.18, 0.20, 0.34, 0.19);
    let d = smin(dMain, dMedBulge, 0.08);
    d += 0.011 * organicRipple(x, y, z, 12.0);
    return d;
  };

  const innerPusSdf: SdfFn = (x, y, z) => {
    return sdEllipsoid(x, y, z, -0.37, 0.07, 0.18, 0.19, 0.26, 0.145);
  };

  const rimWall = cachedGeo('mass:pta:rim', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      const dCrater = smax(innerPusSdf(x, y, z), -0.02 - y, 0.025);
      d = smax(d, -dCrater, 0.024);
      d = smax(d, y - 0.35, 0.02);
      d = smax(d, -0.36 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-0.78, -0.44, -0.14],
      [0.06, 0.44, 0.50],
      34,
      30,
      30
    );

    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colPhlegmon = new THREE.Color('#cf3e50');
      const colRimTop = new THREE.Color('#f09556');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = norm.getY(i);
        tmp.copy(colPhlegmon).lerp(colRimTop, smoothstep(0.45, 0.90, ny) * 0.65);
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const pusCore = cachedGeo('mass:pta:pus', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = innerPusSdf(x, y, z) + 0.012;
      d = smax(d, y - 0.30, 0.02);
      d = smax(d, -0.16 - y, 0.025);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.64, -0.24, -0.04],
      [-0.10, 0.38, 0.40],
      26,
      22,
      24
    );
  });

  const cap = cachedGeo('mass:pta:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = outerSdf(x, y, z);
      d = smax(d, 0.36 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-0.76, 0.28, -0.12],
      [0.04, 0.60, 0.48],
      28,
      18,
      26
    );
  });

  return { rimWall, pusCore, cap };
}

/**
 * 6. Masticator Space Aggressive Destructive Sarcoma (`Masticator-Sarcoma`):
 * Expansile infiltrative mass centered on the right mandibular ramus & pterygoid
 * sling with irregular necrotic core and posteromedial displacement of right PPS fat!
 */
function buildMasticatorSarcoma(): {
  cup: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
} {
  const massSdf: SdfFn = (x, y, z) => {
    const dMed = sdEllipsoid(x, y, z, -0.94, 0.08, 0.40, 0.28, 0.42, 0.28);
    const dLat = sdEllipsoid(x, y, z, -1.36, 0.06, 0.44, 0.24, 0.42, 0.26);
    const dBridge = sdEllipsoid(x, y, z, -1.14, 0.08, 0.42, 0.32, 0.40, 0.24);
    let d = smin(dMed, dLat, 0.12);
    d = smin(d, dBridge, 0.10);
    d += 0.022 * organicRipple(x, y, z, 11.5);
    return d;
  };

  const cup = cachedGeo('mass:masticator-sarcoma:cup', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, y - 0.35, 0.022);
      d = smax(d, -0.42 - y, 0.03);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [-1.70, -0.50, 0.04],
      [-0.56, 0.44, 0.80],
      38,
      30,
      34
    );

    // Aggressive hypervascular crimson periphery + jagged dark necrotic core
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colRim = new THREE.Color('#c73848');
      const colViable = new THREE.Color('#e37052');
      const colNecrosis = new THREE.Color('#472736');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      const c2 = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const ny = norm.getY(i);
        const isCut = smoothstep(0.5, 0.9, ny);
        const r = Math.hypot((x + 1.12) / 0.38, (z - 0.42) / 0.28);
        const jag = 0.5 + 0.5 * Math.sin(x * 26 - z * 22 + y * 14);
        tmp.copy(colRim).lerp(colViable, 0.28 + 0.28 * jag);
        if (isCut > 0.01) {
          const necMask = smoothstep(0.76, 0.24, r + 0.14 * (jag - 0.5));
          c2.copy(colViable).lerp(colNecrosis, necMask * 0.88);
          tmp.lerp(c2, isCut * 0.94);
        }
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    return geo;
  });

  const cap = cachedGeo('mass:masticator-sarcoma:cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = massSdf(x, y, z);
      d = smax(d, 0.36 - y, 0.02);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [-1.68, 0.28, 0.06],
      [-0.58, 0.60, 0.78],
      32,
      18,
      28
    );
  });

  return { cup, cap };
}

// ============================================================================
// Public Builder: Assembles All 7 Fellowship-Grade Suprahyoid Deep Neck Types
// ============================================================================

export function buildNeckPartSpecs(typeId: string): SculptedPartSpec[] {
  const isPleomorphic = typeId === 'Parotid-Pleomorphic';
  const isCbt = typeId === 'Carotid-Body-Tumor';
  const isVagal = typeId === 'Vagal-Schwannoma';
  const isRpa = typeId === 'Retropharyngeal-Abscess';
  const isPta = typeId === 'Peritonsillar-Abscess';
  const isSarcoma = typeId === 'Masticator-Sarcoma';

  const airwayMode: AirwayMode = isRpa ? 'rpa' : isPta ? 'pta' : 'normal';
  const carotidMode: CarotidMode = isCbt ? 'cbt-lyre' : isVagal ? 'vagal-anterior' : 'normal';
  const ppsMode: PpsMode = isPleomorphic
    ? 'parotid-anteromedial'
    : isCbt
      ? 'carotid-anterior'
      : isVagal
        ? 'vagal-anterior'
        : isRpa
          ? 'rpa-subtle'
          : isPta
            ? 'pta-posterolateral'
            : isSarcoma
              ? 'masticator-posteromedial'
              : 'normal';

  const ppsRightLabel = isPleomorphic
    ? 'Right PPS Fat (Displaced Anteromedially)'
    : isCbt
      ? 'Right PPS Fat (Displaced Anteriorly)'
      : isVagal
        ? 'Right PPS Fat (Displaced Anteriorly)'
        : isPta
          ? 'Right PPS Fat (Displaced Posterolaterally)'
          : isSarcoma
            ? 'Right PPS Fat (Displaced Posteromedially)'
            : 'Right Prestyloid PPS Fat Triangle';

  const ppsRightPin = isPleomorphic
    ? 'Pushed ANTEROMEDIAL (Parotid Space)'
    : isCbt
      ? 'Pushed ANTERIOR (Carotid Space)'
      : isVagal
        ? 'Pushed ANTERIOR (Poststyloid Carotid)'
        : isPta
          ? 'Pushed POSTEROLATERAL (Mucosal Space)'
          : isSarcoma
            ? 'Pushed POSTEROMEDIAL (Masticator Space)'
            : 'Golden PPS Fat Compass';

  const specs: SculptedPartSpec[] = [
    // ---------- PRIMARY GROUP: Bones, Airway & Golden PPS Fat Compass ----------
    {
      id: 'mandible',
      label: isSarcoma ? 'Mandible (Right Ramus Cortical Invasion)' : 'Mandible (Horseshoe Body & Rami)',
      corticalGeo: buildMandible(isSarcoma),
      cancellousGeo: null,
      colorHex: isSarcoma ? '#d8b4a6' : '#e6dfd3',
      defaultColorHex: '#e6dfd3',
      explodePos: [0, -0.14, 0.56],
      pinSublabel: isSarcoma ? 'Permeative right ramus destruction' : 'Horseshoe mandible & condyles',
      anatomicalGroup: 'primary',
    },
    {
      id: 'cervical-vertebra',
      label: 'C2–C3 Cervical Vertebra & Arch',
      corticalGeo: buildCervicalVertebra(),
      cancellousGeo: null,
      colorHex: '#e2dacb',
      defaultColorHex: '#e6dfd3',
      explodePos: [0, -0.12, -0.58],
      pinSublabel: 'Perivertebral space bony anchor',
      anatomicalGroup: 'primary',
    },
    {
      id: 'styloid-processes',
      label: 'Bilateral Styloid Processes',
      corticalGeo: buildStyloidProcesses(),
      cancellousGeo: null,
      colorHex: '#efe2c4',
      defaultColorHex: '#ede5d6',
      explodePos: [0, 0.42, -0.14],
      pinSublabel: 'Prestyloid vs poststyloid landmark',
      anatomicalGroup: 'primary',
    },
    {
      id: 'oropharyngeal-airway',
      label: isRpa
        ? 'Oropharyngeal Airway (Bowed Anteriorly)'
        : isPta
          ? 'Oropharyngeal Airway (Deviated Medially)'
          : 'Oropharyngeal Airway Column',
      corticalGeo: buildOropharyngealAirway(airwayMode),
      cancellousGeo: null,
      colorHex: '#7cc9e8',
      defaultColorHex: '#7cc9e8',
      explodePos: [0, 0.56, 0.14],
      pinSublabel: isRpa
        ? 'Posterior wall bowed anteriorly'
        : isPta
          ? 'Narrowed & deviated to left'
          : 'Patent central airway column',
      opacity: 0.22,
      anatomicalGroup: 'primary',
    },
    {
      id: 'pps-fat-right',
      label: ppsRightLabel,
      corticalGeo: buildPpsFatTriangle('right', ppsMode),
      cancellousGeo: null,
      colorHex: '#f5cc42',
      defaultColorHex: '#f5cc42',
      explodePos: [-0.26, 0.46, 0.16],
      pinSublabel: ppsRightPin,
      anatomicalGroup: 'primary',
    },
    {
      id: 'pps-fat-left',
      label: 'Left Prestyloid PPS Fat (Normal Control)',
      corticalGeo: buildPpsFatTriangle('left', ppsMode),
      cancellousGeo: null,
      colorHex: '#f2c94c',
      defaultColorHex: '#f2c94c',
      explodePos: [0.26, 0.46, 0.16],
      pinSublabel: 'Symmetric normal PPS fat reference',
      anatomicalGroup: 'primary',
    },

    // ---------- SECONDARY GROUP: Parotid, Masticator, Carotid Bundle, Tonsils, Prevertebral ----------
    {
      id: 'parotid-right',
      label: 'Right Parotid Gland (Superficial & Deep Lobes)',
      corticalGeo: buildParotidGland('right', isPleomorphic),
      cancellousGeo: null,
      colorHex: '#d69988',
      defaultColorHex: '#cfa08e',
      explodePos: [-0.66, 0.04, -0.14],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'parotid-left',
      label: 'Left Parotid Gland',
      corticalGeo: buildParotidGland('left', false),
      cancellousGeo: null,
      colorHex: '#d69988',
      defaultColorHex: '#cfa08e',
      explodePos: [0.66, 0.04, -0.14],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'masticator-right',
      label: 'Right Masticator Muscles (Masseter & Pterygoid)',
      corticalGeo: buildMasticatorMuscles('right', isSarcoma),
      cancellousGeo: null,
      colorHex: '#bd615e',
      defaultColorHex: '#b5635d',
      explodePos: [-0.62, 0.02, 0.32],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'masticator-left',
      label: 'Left Masticator Muscles',
      corticalGeo: buildMasticatorMuscles('left', false),
      cancellousGeo: null,
      colorHex: '#bd615e',
      defaultColorHex: '#b5635d',
      explodePos: [0.62, 0.02, 0.32],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-arteries-right',
      label: isCbt
        ? 'Right ICA & ECA Bifurcation (Splayed — Lyre Sign)'
        : isVagal
          ? 'Right ICA & ECA (Pushed Anteriorly Together)'
          : 'Right Carotid Artery (CCA / ICA / ECA)',
      corticalGeo: buildCarotidArteries('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#d93845',
      defaultColorHex: '#d4424d',
      explodePos: [-0.34, 0.14, -0.34],
      pinSublabel: isCbt
        ? 'ICA posterior / ECA anterior (Lyre Sign)'
        : isVagal
          ? 'Both ICA & ECA displaced anteriorly'
          : 'Normal carotid bifurcation',
      isPathologyAccent: isCbt || isVagal,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'carotid-arteries-left',
      label: 'Left Carotid Artery (CCA / ICA / ECA)',
      corticalGeo: buildCarotidArteries('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#d4424d',
      defaultColorHex: '#c9525a',
      explodePos: [0.34, 0.14, -0.34],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'ijv-right',
      label: isVagal ? 'Right IJV (Displaced Posterolaterally)' : 'Right Internal Jugular Vein (IJV)',
      corticalGeo: buildInternalJugularVein('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#4678ad',
      defaultColorHex: '#4e77a3',
      explodePos: [-0.52, 0.08, -0.44],
      pinSublabel: isVagal ? 'Separated posterolaterally from ICA' : undefined,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'ijv-left',
      label: 'Left Internal Jugular Vein (IJV)',
      corticalGeo: buildInternalJugularVein('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#4e77a3',
      defaultColorHex: '#52769c',
      explodePos: [0.52, 0.08, -0.44],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'vagus-right',
      label: 'Right Vagus Nerve (CN X)',
      corticalGeo: buildVagusNerve('right', carotidMode),
      cancellousGeo: null,
      colorHex: '#f0e2ae',
      defaultColorHex: '#ece0b4',
      explodePos: [-0.42, 0.22, -0.42],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'vagus-left',
      label: 'Left Vagus Nerve (CN X)',
      corticalGeo: buildVagusNerve('left', 'normal'),
      cancellousGeo: null,
      colorHex: '#ece0b4',
      defaultColorHex: '#e6dbb6',
      explodePos: [0.42, 0.22, -0.42],
      anatomicalGroup: 'secondary',
    },
    {
      id: 'prevertebral-muscles',
      label: 'Prevertebral Muscles (Longus Colli/Capitis)',
      corticalGeo: buildPrevertebralMuscles(),
      cancellousGeo: null,
      colorHex: '#9e6870',
      defaultColorHex: '#9c6e74',
      explodePos: [0, -0.06, -0.34],
      pinSublabel: isRpa ? 'Stays flat posteriorly (proves Retropharyngeal!)' : undefined,
      anatomicalGroup: 'secondary',
    },
    {
      id: 'tonsil-left',
      label: 'Left Palatine Tonsil (PMS)',
      corticalGeo: buildPalatineTonsil('left'),
      cancellousGeo: null,
      colorHex: '#c97686',
      defaultColorHex: '#c47c8a',
      explodePos: [0.18, 0.14, 0.16],
      anatomicalGroup: 'secondary',
    },
  ];

  // Intact right tonsil unless replaced by Peritonsillar Abscess
  if (!isPta) {
    specs.push({
      id: 'tonsil-right',
      label: 'Right Palatine Tonsil (PMS)',
      corticalGeo: buildPalatineTonsil('right'),
      cancellousGeo: null,
      colorHex: '#c97686',
      defaultColorHex: '#c47c8a',
      explodePos: [-0.18, 0.14, 0.16],
      anatomicalGroup: 'secondary',
    });
  }

  // ---------- ACTIVE PATHOLOGY MASS + COMPACT LIFTED CUTAWAY CAP ----------
  if (isPleomorphic) {
    const { cup, cap } = buildParotidPleomorphicMass();
    specs.push({
      id: 'pleomorphic-mass-cup',
      label: 'Deep-Lobe Parotid Pleomorphic Adenoma',
      corticalGeo: cup,
      cancellousGeo: null,
      colorHex: '#b896e0',
      defaultColorHex: '#c9b2e8',
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [-0.46, 0.22, -0.04],
      pinSublabel: 'Widens stylomandibular tunnel · T2 bright',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'pleomorphic-mass-cap',
      label: 'Pleomorphic Adenoma Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#c7a9eb',
      defaultColorHex: '#c7a9eb',
      displacedPos: [-0.14, 0.34, 0.08],
      displacedRot: [0.12, 0.08, 0.16],
      explodePos: [-0.56, 0.62, 0.10],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isCbt) {
    const { cup, cap } = buildCarotidBodyTumor();
    specs.push({
      id: 'cbt-mass-cup',
      label: 'Carotid Body Tumor (Salt-and-Pepper Paraganglioma)',
      corticalGeo: cup,
      cancellousGeo: null,
      colorHex: '#db4048',
      defaultColorHex: '#db4048',
      displacedScale: [1.04, 1.04, 1.04],
      explodePos: [-0.36, 0.24, -0.22],
      pinSublabel: 'Splays ICA/ECA · Salt-and-pepper flow voids',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cbt-mass-cap',
      label: 'Carotid Body Tumor Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#e65a52',
      defaultColorHex: '#e65a52',
      displacedPos: [-0.12, 0.34, 0.08],
      displacedRot: [0.14, 0.06, 0.14],
      explodePos: [-0.46, 0.62, -0.14],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isVagal) {
    const { cup, cap } = buildVagalSchwannoma();
    specs.push({
      id: 'vagal-schwannoma-cup',
      label: 'Vagal Schwannoma (CN X Fusiform Mass)',
      corticalGeo: cup,
      cancellousGeo: null,
      colorHex: '#dea454',
      defaultColorHex: '#dea454',
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [-0.42, 0.24, -0.32],
      pinSublabel: 'Separates ICA & IJV · Antoni A/B core',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'vagal-schwannoma-cap',
      label: 'Vagal Schwannoma Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#e8bc76',
      defaultColorHex: '#e8bc76',
      displacedPos: [-0.12, 0.34, -0.06],
      displacedRot: [-0.10, 0.06, 0.14],
      explodePos: [-0.52, 0.62, -0.38],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isRpa) {
    const { rimWall, pusCore, cap } = buildRetropharyngealAbscess();
    specs.push({
      id: 'rpa-enhancing-rim',
      label: 'Retropharyngeal Abscess (Enhancing Rim)',
      corticalGeo: rimWall,
      cancellousGeo: null,
      colorHex: '#de4c4c',
      defaultColorHex: '#de4c4c',
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [0.0, 0.24, -0.10],
      pinSublabel: 'Thick rim anterior to prevertebral muscles',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'rpa-pus-core',
      label: 'Central Liquefied Purulent Core (DWI Bright)',
      corticalGeo: pusCore,
      cancellousGeo: null,
      colorHex: '#c8b454',
      defaultColorHex: '#c8b454',
      explodePos: [0.0, 0.34, -0.08],
      pinSublabel: 'Restricted diffusion pus cavity',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'rpa-cap',
      label: 'Retropharyngeal Abscess Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#e87856',
      defaultColorHex: '#e87856',
      displacedPos: [0.0, 0.34, 0.08],
      displacedRot: [0.16, 0.0, 0.0],
      explodePos: [0.0, 0.62, -0.04],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isPta) {
    const { rimWall, pusCore, cap } = buildPeritonsillarAbscess();
    specs.push({
      id: 'pta-enhancing-rim',
      label: 'Peritonsillar Abscess — Quinsy (Enhancing Rim)',
      corticalGeo: rimWall,
      cancellousGeo: null,
      colorHex: '#d94254',
      defaultColorHex: '#d94254',
      displacedScale: [1.04, 1.04, 1.04],
      explodePos: [-0.22, 0.24, 0.20],
      pinSublabel: 'PMS rim abscess · pushes PPS posterolateral',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'pta-pus-core',
      label: 'Peritonsillar Liquefied Pus Cavity',
      corticalGeo: pusCore,
      cancellousGeo: null,
      colorHex: '#d6be5c',
      defaultColorHex: '#d6be5c',
      explodePos: [-0.22, 0.34, 0.22],
      pinSublabel: 'Drainable peritonsillar fluid pocket',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'pta-cap',
      label: 'Peritonsillar Abscess Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#e66c78',
      defaultColorHex: '#e66c78',
      displacedPos: [-0.08, 0.34, 0.10],
      displacedRot: [0.14, 0.08, 0.10],
      explodePos: [-0.26, 0.62, 0.28],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isSarcoma) {
    const { cup, cap } = buildMasticatorSarcoma();
    specs.push({
      id: 'masticator-sarcoma-cup',
      label: 'Masticator Space Aggressive Sarcoma',
      corticalGeo: cup,
      cancellousGeo: null,
      colorHex: '#cc3a4b',
      defaultColorHex: '#cc3a4b',
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [-0.52, 0.22, 0.26],
      pinSublabel: 'Ramus invasion · pushes PPS posteromedial',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'masticator-sarcoma-cap',
      label: 'Masticator Sarcoma Cutaway Dome',
      corticalGeo: cap,
      cancellousGeo: null,
      colorHex: '#df5a64',
      defaultColorHex: '#df5a64',
      displacedPos: [-0.14, 0.34, 0.10],
      displacedRot: [0.12, -0.08, 0.16],
      explodePos: [-0.62, 0.62, 0.34],
      opacity: 0.28,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
