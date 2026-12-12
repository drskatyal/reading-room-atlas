import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';

// ============================================================================
// Shared Sculpted Part Descriptor (consumed by studioSceneBuilder.ts)
// ============================================================================

export interface SculptedPartSpec {
  id: string;
  label: string;
  corticalGeo: THREE.BufferGeometry;
  cancellousGeo: THREE.BufferGeometry | null;
  colorHex: string;
  defaultColorHex?: string;
  displacedPos?: [number, number, number];
  displacedRot?: [number, number, number];
  displacedScale?: [number, number, number];
  explodePos?: [number, number, number];
  pinSublabel?: string;
  isNeighbor?: boolean;
  isPathologyAccent?: boolean;
  isCutoutFragment?: boolean;
  anatomicalGroup?: 'primary' | 'secondary';
  opacity?: number;
}

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher
// Produces 100% watertight, manifold, outward-wound, zero-facet osteology
// meshes with exact analytic gradient normals (∇SDF) so three-bvh-csg carves
// razor-clean solid root beds with zero paper slivers or inverted faces.
// ============================================================================

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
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

function sdEllipse2D(x: number, z: number, cx: number, cz: number, rx: number, rz: number): number {
  const dx = x - cx;
  const dz = z - cz;
  const k0 = Math.hypot(dx / rx, dz / rz);
  if (k0 < 1e-6) return -Math.min(rx, rz);
  const k1 = Math.hypot(dx / (rx * rx), dz / (rz * rz));
  return (k0 * (k0 - 1)) / Math.max(k1, 1e-6);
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
// Osteologic Bone-Surface Pathology Shading (Edema / Bone Bruise / Stress)
// ============================================================================

export function shadeBonePathologyZone(
  geo: THREE.BufferGeometry,
  zoneCenter: THREE.Vector3,
  zoneRadius: number,
  pathologyHex = '#b8424c',
  strength = 0.78
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const base = new THREE.Color('#ede5d6');
  const warmMid = new THREE.Color('#d89c86');
  const pathCol = new THREE.Color(pathologyHex);
  const existing = geo.getAttribute('color');
  const out = existing
    ? new Float32Array(existing.array as Float32Array)
    : new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - zoneCenter.x;
    const dy = pos.getY(i) - zoneCenter.y;
    const dz = pos.getZ(i) - zoneCenter.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const t = Math.max(0, Math.min(1, 1 - dist / Math.max(zoneRadius, 0.01)));
    const smooth = t * t * (3 - 2 * t) * strength;

    if (existing) {
      tmp.setRGB(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]);
      const blend = new THREE.Color();
      if (smooth < 0.5) blend.copy(base).lerp(warmMid, smooth * 2);
      else blend.copy(warmMid).lerp(pathCol, (smooth - 0.5) * 2);
      tmp.lerp(blend, smooth);
    } else {
      if (smooth < 0.5) {
        tmp.copy(base).lerp(warmMid, smooth * 2);
      } else {
        tmp.copy(warmMid).lerp(pathCol, (smooth - 0.5) * 2);
      }
    }
    out[i * 3] = tmp.r;
    out[i * 3 + 1] = tmp.g;
    out[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

// ============================================================================
// Right Knee Proximal Tibial Plateau Coordinate System & Surface Law
//   +Y = Superior (articular plateau surface facing up)
//   +Z = Anterior (Tibial Tuberosity anteriorly, ACL insertion anteriorly)
//   -Z = Posterior (Posterior Intercondylar Notch & PCL insertion posteriorly)
//   +X = Medial (concave ovoid medial condyle + wide C-shaped Medial Meniscus)
//   -X = Lateral (flatter/convex rounder lateral condyle + tight O-shaped Lateral Meniscus)
// ============================================================================

export type MeniscusSide = 'medial' | 'lateral';

interface PlateauParams {
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  sideSign: 1 | -1;
}

function getPlateauParams(side: MeniscusSide, scale = 1.0): PlateauParams {
  if (side === 'medial') {
    return {
      cx: 0.58 * scale,
      cz: -0.02 * scale,
      rx: 0.57 * scale,
      rz: 0.70 * scale,
      sideSign: 1,
    };
  }
  return {
    cx: -0.56 * scale,
    cz: -0.03 * scale,
    rx: 0.53 * scale,
    rz: 0.57 * scale,
    sideSign: -1,
  };
}

/**
 * Exact smooth anatomic height Y of the proximal tibial plateau surface at any (x, z).
 * Shared mathematically by the SDF tibia, flush hyaline cartilage pads, and flush menisci
 * so there is ZERO floating gap and ZERO Z-fighting!
 */
export function tibialPlateauSurfaceY(x: number, z: number, scale = 1.0): number {
  const s = scale;
  // Subtle natural 6° posterior tibial slope (-0.045 * z)
  let y = 0.085 * s - 0.032 * z;

  // 1. Concave ovoid Medial Tibial Condyle dish (+X)
  const mx = (x - 0.62 * s) / (0.43 * s);
  const mz = (z + 0.02 * s) / (0.56 * s);
  y -= 0.095 * s * Math.exp(-(mx * mx + mz * mz));

  // 2. Gently convex AP / flatter Lateral Tibial Condyle (-X)
  const lx = (x + 0.58 * s) / (0.42 * s);
  const lz = (z + 0.03 * s) / (0.42 * s);
  const latEnv = Math.exp(-(lx * lx * 0.85 + lz * lz * 0.75));
  // Gentle sagittal convexity (highest mid-AP, sloping gently anteriorly & posteriorly)
  y += 0.030 * s * latEnv - 0.024 * s * Math.exp(-(lx * lx * 0.65 + (lz * 1.15) * (lz * 1.15)));

  // 3. Prominent Medial & Lateral Intercondylar Tibial Spines (Eminence)
  const msx = (x - 0.15 * s) / (0.115 * s);
  const msz = (z + 0.03 * s) / (0.165 * s);
  y += 0.215 * s * Math.exp(-(msx * msx + msz * msz));

  const lsx = (x + 0.145 * s) / (0.11 * s);
  const lsz = (z + 0.07 * s) / (0.155 * s);
  y += 0.180 * s * Math.exp(-(lsx * lsx + lsz * lsz));

  // 4. Anterior Intercondylar Area (slight basin for ACL & anterior roots)
  const ax = (x - 0.01 * s) / (0.25 * s);
  const az = (z - 0.44 * s) / (0.25 * s);
  y -= 0.048 * s * Math.exp(-(ax * ax + az * az));

  // 5. Posterior Intercondylar Notch / PCL Fossa (carved posteriorly at -Z)
  const px = (x + 0.02 * s) / (0.24 * s);
  const pz = (z + 0.64 * s) / (0.24 * s);
  y -= 0.135 * s * Math.exp(-(px * px + pz * pz));

  return y;
}

/** Smooth plateau articular height excluding the central tibial spines (for peripheral meniscal seating). */
function meniscusBedY(x: number, z: number, scale = 1.0): number {
  return tibialPlateauSurfaceY(x, z, scale) + 0.017 * scale;
}

const tibialPlateauCache = new Map<number, THREE.BufferGeometry>();

/**
 * Builds a museum-grade, watertight SDF-sculpted Proximal Tibial Plateau Specimen:
 * - Bilobed kidney-shaped proximal tibial table (longer AP medial condyle, rounder lateral condyle)
 * - Concave medial tibial condyle & gently convex/flat lateral tibial condyle
 * - Twin central Medial & Lateral Intercondylar Tibial Spines (eminence)
 * - Prominent Anterior Tibial Tuberosity (+Z) & Gerdy's tubercle anterolaterally
 * - Sculpted Posterior Intercondylar Notch (-Z) for unmistakable AP / ML orientation
 * - Smooth tapered metaphysis with museum-trimmed base
 */
export function buildSculptedTibialPlateau(scale = 1.0): THREE.BufferGeometry {
  const cached = tibialPlateauCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const tibiaSdf: SdfFn = (x, y, z) => {
    // Vertical taper parameter: 0 at plateau rim (y ≈ 0.06), 1 at metaphyseal base (y ≈ -1.10)
    const tDown = Math.max(0, Math.min(1, (0.04 * s - y) / (1.16 * s)));
    const flare = 1.0 - 0.46 * Math.pow(tDown, 0.78);

    // 1. Bilobed condylar table flaring down into triangular proximal metaphysis
    const dMedLobe = sdEllipse2D(
      x,
      z,
      0.56 * s * flare,
      -0.02 * s * flare,
      0.66 * s * flare,
      0.79 * s * flare
    );
    const dLatLobe = sdEllipse2D(
      x,
      z,
      -0.55 * s * flare,
      -0.03 * s * flare,
      0.64 * s * flare,
      0.67 * s * flare
    );
    // Smooth kidney-shaped union of medial & lateral condyles
    const dCondyle2D = smin(dMedLobe, dLatLobe, 0.22 * s * flare);

    // Subtle subcondylar rim rounding & flare (slight lip directly beneath articular rim)
    const rimFlare = 0.048 * s * Math.exp(-Math.pow((y + 0.05 * s) / (0.19 * s), 2));
    let d = dCondyle2D - rimFlare;

    // 2. Smooth central proximal tibial shaft / triangular crest extending down to museum base
    const dShaft = sdTaperedCapsule(
      x,
      y,
      z,
      0.01 * s,
      -0.22 * s,
      0.02 * s,
      0.01 * s,
      -1.26 * s,
      0.01 * s,
      0.56 * s,
      0.43 * s
    );
    d = smin(d, dShaft, 0.18 * s);

    // 3. Prominent Anterior Tibial Tuberosity (+Z landmark) tapering into anterior tibial crest
    const dTuberosity = sdTaperedCapsule(
      x,
      y,
      z,
      0.02 * s,
      -0.46 * s,
      0.62 * s,
      0.01 * s,
      -1.08 * s,
      0.46 * s,
      0.20 * s,
      0.13 * s
    );
    const dTubBoss = sdEllipsoid(x, y, z, 0.02 * s, -0.44 * s, 0.67 * s, 0.21 * s, 0.22 * s, 0.16 * s);
    d = smin(d, smin(dTuberosity, dTubBoss, 0.09 * s), 0.15 * s);

    // 4. Anterolateral Gerdy's Tubercle (iliotibial band landmark on lateral condyle)
    const dGerdy = sdEllipsoid(x, y, z, -0.78 * s, -0.26 * s, 0.45 * s, 0.19 * s, 0.17 * s, 0.16 * s);
    d = smin(d, dGerdy, 0.12 * s);

    // 5. Posterolateral fibular facet buttress beneath lateral condyle
    const dFibButtress = sdEllipsoid(x, y, z, -0.92 * s, -0.30 * s, -0.24 * s, 0.18 * s, 0.16 * s, 0.17 * s);
    d = smin(d, dFibButtress, 0.11 * s);

    // 6. Sculpted Posterior Intercondylar Notch indentation (-Z)
    const dPostNotch = sdTaperedCapsule(
      x,
      y,
      z,
      -0.01 * s,
      0.16 * s,
      -0.76 * s,
      -0.01 * s,
      -0.36 * s,
      -0.66 * s,
      0.20 * s,
      0.16 * s
    );
    d = smax(d, -dPostNotch, 0.09 * s);

    // 7. Exact superior articular plateau topography (concave medial, flat/convex lateral, twin spines!)
    const topY = tibialPlateauSurfaceY(x, z, s);
    d = smax(d, y - topY, 0.042 * s);

    // 8. Smooth museum trim at distal proximal-metaphyseal cut plane (y >= -1.14 * s)
    d = smax(d, -1.14 * s - y, 0.055 * s);

    return d;
  };

  const geo = extractSurfaceNets(
    tibiaSdf,
    [-1.42 * s, -1.28 * s, -1.04 * s],
    [1.46 * s, 0.46 * s, 1.08 * s],
    64,
    46,
    54
  );
  tibialPlateauCache.set(scale, geo);
  return geo.clone();
}

/**
 * Builds glossy pearl-blue Medial & Lateral Articular Hyaline Cartilage Pads
 * seated 100% FLUSH on the concave medial and gently convex lateral tibial plateaus.
 */
export function buildTibialCartilagePads(scale = 1.0): {
  medialPad: THREE.BufferGeometry;
  lateralPad: THREE.BufferGeometry;
} {
  const buildPad = (side: MeniscusSide): THREE.BufferGeometry => {
    const p = getPlateauParams(side, scale);
    const rx = p.rx * 0.90;
    const rz = p.rz * 0.91;
    const rings = 12;
    const segs = 56;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let r = 0; r <= rings; r++) {
      const f = Math.max(0.004, r / rings);
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        // Slightly indent the inner side adjacent to the central intercondylar tibial spines
        const spineSide = p.sideSign * cosA < 0 ? 0.84 : 1.0;
        const x = p.cx + cosA * rx * f * spineSide;
        const z = p.cz + sinA * rz * f;
        // Thin smooth bevel at outer rim so hyaline pad feathers cleanly onto cortical bone
        const lift = (0.014 - 0.008 * Math.pow(f, 4)) * scale;
        const y = tibialPlateauSurfaceY(x, z, scale) + lift;
        positions.push(x, y, z);
        uvs.push(0.5 + cosA * f * 0.5, 0.5 + sinA * f * 0.5);
      }
    }

    const stride = segs + 1;
    for (let r = 0; r < rings; r++) {
      for (let i = 0; i < segs; i++) {
        const a = r * stride + i;
        const b = a + 1;
        const c = (r + 1) * stride + i;
        const d = c + 1;
        // Verified upward (+Y) outward winding: (b - a) x (c - a) = (+Z) x (+X) = +Y
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  return {
    medialPad: buildPad('medial'),
    lateralPad: buildPad('lateral'),
  };
}

// ============================================================================
// Sleek Triangular-Wedge Fibrocartilaginous Menisci (C-Medial & O-Lateral)
// ============================================================================

export interface MeniscusArcOptions {
  /** Fraction from outer capsular rim (0) inward to free edge (1) where arc starts. Default 0. */
  outerStartFraction?: number;
  /** Fraction from outer capsular rim (0) inward to free edge (1) where arc ends. Default 1. */
  innerEndFraction?: number;
  /** Width multiplier (1.0 = normal anatomical crescent/ring; > 1.0 = broad discoid). */
  widthScale?: number;
  /** Height multiplier (1.0 = normal 6mm peripheral height). */
  heightScale?: number;
  /** Split the triangular wedge cleanly horizontally into superior vs inferior fish-mouth leaflets. */
  splitHorizontal?: 'superior' | 'inferior';
  /** Smoothly taper width down at start/end root tips (true for intact horns, false for crisp tear cuts). */
  taperStart?: boolean;
  taperEnd?: boolean;
  /** Cap open ends cleanly (default true). */
  capEnds?: boolean;
  /** Optional smooth outward extrusion shift for peripheral rim. */
  radialOffset?: number;
}

/**
 * Computes anatomical meniscal radial width at angle `theta` (0 = outer mid-body, +PI/2 = anterior, -PI/2 = posterior).
 * Medial meniscus: wide C-shape with BROAD posterior horn, medium body, NARROW anterior horn.
 * Lateral meniscus: tight circular O-ring with nearly uniform width.
 */
function meniscusRadialWidth(side: MeniscusSide, theta: number, scale: number): number {
  if (side === 'medial') {
    // sin(theta) = -1 at posterior horn (broadest!), +1 at anterior horn (narrowest!)
    const postBias = -Math.sin(theta); // +1 posterior, -1 anterior
    return (0.305 + 0.095 * postBias) * scale;
  }
  // Lateral meniscus: broad, nearly uniform triangular wedge around the tight O-ring
  const postBias = -Math.sin(theta);
  return (0.310 + 0.025 * postBias) * scale;
}

/**
 * Sweeps a sleek, textbook-proportioned triangular-wedge fibrocartilaginous meniscus arc
 * (concave superior femoral face, flat conformal inferior tibial face, tall thick outer
 * capsular wall, razor-thin inner free edge — NEVER a puffy donut!) seated 100% FLUSH
 * on the sculpted tibial plateau.
 */
export function buildMeniscusArc(
  side: MeniscusSide,
  startAngle: number,
  endAngle: number,
  scale = 1.0,
  opts: MeniscusArcOptions = {}
): THREE.BufferGeometry {
  const p = getPlateauParams(side, scale);
  const outerFrac = Math.max(0, Math.min(0.95, opts.outerStartFraction ?? 0));
  const innerFrac = Math.max(outerFrac + 0.05, Math.min(1.0, opts.innerEndFraction ?? 1.0));
  const widthScale = opts.widthScale ?? 1.0;
  const heightScale = opts.heightScale ?? 1.0;
  const capEnds = opts.capEnds ?? true;
  const radialOffset = (opts.radialOffset ?? 0) * scale;

  const span = Math.abs(endAngle - startAngle);
  const arcSteps = Math.max(18, Math.round((span / (Math.PI * 2)) * 104));

  // Define triangular wedge cross-section in normalized (u ∈ [0..1] outer->inner, vH ∈ [0..1] height/hMax)
  // Full triangular wedge: concave superior surface, flat conformal bottom, thick outer capsular wall, thin inner edge!
  const topYAt = (u: number): number => {
    // Broad concave femoral dish sloping smoothly from sleek outer rim (u=0 -> 1.0) to razor-thin inner edge (u=1 -> 0.055)
    const inv = 1 - u;
    return 0.055 + 0.945 * Math.pow(inv, 1.48);
  };

  let rawProfile: Array<[number, number]>;
  if (opts.splitHorizontal === 'superior') {
    // Upper leaflet of a horizontal fish-mouth cleavage tear (from mid-substance plane upward)
    const midAt = (u: number) => topYAt(u) * 0.44;
    rawProfile = [
      [0.0, midAt(0.0) + 0.02],
      [-0.025, 0.72],
      [0.03, 1.0],
      [0.24, topYAt(0.24)],
      [0.50, topYAt(0.50)],
      [0.78, topYAt(0.78)],
      [1.0, topYAt(1.0)],
      [0.80, midAt(0.80) + 0.01],
      [0.50, midAt(0.50) + 0.01],
      [0.22, midAt(0.22) + 0.01],
    ];
  } else if (opts.splitHorizontal === 'inferior') {
    // Lower leaflet of a horizontal fish-mouth cleavage tear (seated flush on tibia up to cleavage plane)
    const midAt = (u: number) => topYAt(u) * 0.42;
    rawProfile = [
      [0.0, 0.04],
      [-0.02, midAt(0.0) * 0.55],
      [0.02, midAt(0.0)],
      [0.26, midAt(0.26)],
      [0.54, midAt(0.54)],
      [0.82, midAt(0.82)],
      [0.98, 0.06],
      [0.90, 0.005],
      [0.56, 0.0],
      [0.24, 0.0],
      [0.05, 0.01],
    ];
  } else {
    // Full anatomical triangular wedge cross-section (12 smooth control points)
    rawProfile = [
      [0.0, 0.05],        // outer-inferior capsular corner
      [-0.03, 0.46],      // subtle convex outer capsular bulge
      [0.02, 0.94],       // outer-superior capsular shoulder
      [0.09, 1.0],        // outer-superior crest
      [0.28, topYAt(0.28)], // concave superior femoral dish 1
      [0.52, topYAt(0.52)], // concave superior femoral dish 2
      [0.78, topYAt(0.78)], // concave superior femoral dish 3
      [1.0, 0.08],        // razor-thin inner free edge (top)
      [0.97, 0.015],      // razor-thin inner free edge (bottom)
      [0.70, 0.0],        // flat inferior tibial contact 1
      [0.36, 0.0],        // flat inferior tibial contact 2
      [0.08, 0.01],       // outer-inferior chamfer
    ];
  }

  // Remap normalized u ∈ [0..1] onto [outerFrac..innerFrac] cleanly for rim/bucket-handle splits!
  const profile: Array<[number, number]> = rawProfile.map(([u, vh]) => {
    const uClamped = Math.max(0, Math.min(1, u));
    const uMapped = outerFrac + (innerFrac - outerFrac) * uClamped;
    // Scale height proportionally to the actual triangular envelope at uMapped
    let hMapped = vh;
    if (outerFrac > 0.01 || innerFrac < 0.99) {
      const envAtU = topYAt(uMapped);
      if (vh > 0.09) {
        // Upper slope tracks true wedge ceiling at uMapped
        hMapped = envAtU * (vh / Math.max(topYAt(uClamped), 0.12));
        hMapped = Math.min(envAtU, Math.max(0.06, hMapped));
      } else if (u <= 0.02 && vh > 0.05) {
        hMapped = envAtU * 0.5;
      }
    }
    // Preserve slight convex capsular bulge only when truly at outer wall (outerFrac == 0)
    const uFinal = outerFrac === 0 && u < 0 ? u : uMapped;
    return [uFinal, hMapped];
  });

  const profCount = profile.length;
  // Anatomical ~1:2.3 height-to-width ratio (~5mm peripheral wall tapering smoothly to flush inner edge)
  const hMaxBase = 0.132 * scale * heightScale;

  // Outer ellipse point & inward radial unit direction at angle theta
  const outerPtAndInward = (theta: number) => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const rxOut = p.rx + radialOffset;
    const rzOut = p.rz + radialOffset;
    const ox = p.cx + p.sideSign * rxOut * cosT;
    const oz = p.cz + rzOut * sinT;

    // Outward normal to ellipse is proportional to (sideSign * cosT / rxOut, sinT / rzOut)
    const enx = (p.sideSign * cosT) / rxOut;
    const enz = sinT / rzOut;
    const eLen = Math.hypot(enx, enz) || 1;
    // Inward direction points toward plateau center
    const inX = -enx / eLen;
    const inZ = -enz / eLen;
    return { ox, oz, inX, inZ };
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCentroids: THREE.Vector3[] = [];

  for (let i = 0; i <= arcSteps; i++) {
    const f = i / arcSteps;
    const theta = startAngle + f * (endAngle - startAngle);
    const { ox, oz, inX, inZ } = outerPtAndInward(theta);

    // Smooth optional root-horn taper near intact anterior/posterior bony root insertions
    let endTaper = 1.0;
    if (opts.taperStart && f < 0.14) {
      const u = f / 0.14;
      endTaper *= 0.42 + 0.58 * (u * u * (3 - 2 * u));
    }
    if (opts.taperEnd && f > 0.86) {
      const u = (1 - f) / 0.14;
      endTaper *= 0.42 + 0.58 * (u * u * (3 - 2 * u));
    }

    const baseW = meniscusRadialWidth(side, theta, scale) * widthScale * endTaper;
    const hMax = hMaxBase * (0.72 + 0.28 * endTaper);

    let cxSum = 0;
    let cySum = 0;
    let czSum = 0;

    for (let k = 0; k < profCount; k++) {
      const [uIn, vH] = profile[k];
      const distIn = uIn * baseW;
      const vx = ox + inX * distIn;
      const vz = oz + inZ * distIn;
      // Flush conformal seating directly on the sculpted tibial plateau surface!
      const vy = meniscusBedY(vx, vz, scale) + vH * hMax;
      positions.push(vx, vy, vz);
      uvs.push(f, k / profCount);
      cxSum += vx;
      cySum += vy;
      czSum += vz;
    }

    ringCentroids.push(new THREE.Vector3(cxSum / profCount, cySum / profCount, czSum / profCount));
  }

  // Verify outward winding automatically against first quad normal vs centroid->vertex vector
  const v0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const v1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const v2 = new THREE.Vector3(
    positions[profCount * 3],
    positions[profCount * 3 + 1],
    positions[profCount * 3 + 2]
  );
  const quadN = new THREE.Vector3().subVectors(v1, v0).cross(new THREE.Vector3().subVectors(v2, v0));
  const outRef = new THREE.Vector3().subVectors(v0, ringCentroids[0]);
  const flip = quadN.dot(outRef) < 0;

  for (let i = 0; i < arcSteps; i++) {
    for (let k = 0; k < profCount; k++) {
      const kNext = (k + 1) % profCount;
      const a = i * profCount + k;
      const b = i * profCount + kNext;
      const c = (i + 1) * profCount + k;
      const d = (i + 1) * profCount + kNext;
      if (!flip) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // Watertight flat end-caps for cut tear surfaces and horn tips
  if (capEnds) {
    const startCenterIdx = positions.length / 3;
    const sc = ringCentroids[0];
    positions.push(sc.x, sc.y, sc.z);
    uvs.push(0, 0.5);
    for (let k = 0; k < profCount; k++) {
      const kNext = (k + 1) % profCount;
      if (!flip) indices.push(startCenterIdx, kNext, k);
      else indices.push(startCenterIdx, k, kNext);
    }

    const endRingStart = arcSteps * profCount;
    const endCenterIdx = positions.length / 3;
    const ec = ringCentroids[arcSteps];
    positions.push(ec.x, ec.y, ec.z);
    uvs.push(1, 0.5);
    for (let k = 0; k < profCount; k++) {
      const kNext = (k + 1) % profCount;
      if (!flip) indices.push(endCenterIdx, endRingStart + k, endRingStart + kNext);
      else indices.push(endCenterIdx, endRingStart + kNext, endRingStart + k);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a thick, broad, saucer/shield-shaped Watanabe Complete Discoid Lateral Meniscus
 * covering the entire lateral tibial plateau with zero central hole (contrasted side-by-side
 * against the normal slim C-shaped medial meniscus!).
 */
export function buildDiscoidLateralMeniscus(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const p = getPlateauParams('lateral', s);
  const segs = 68;
  const rings = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Build watertight closed solid discoid shield (top concave saucer + bottom flush tibial face + outer capsular wall)
  const addDiscSurface = (isTop: boolean) => {
    const baseIdx = positions.length / 3;
    // Center vertex
    const cy =
      meniscusBedY(p.cx, p.cz, s) + (isTop ? 0.092 * s : 0.002 * s);
    positions.push(p.cx, cy, p.cz);
    uvs.push(0.5, 0.5);

    for (let r = 1; r <= rings; r++) {
      const f = r / rings;
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        // Slightly flatten inner edge next to lateral tibial spine
        const innerClip = cosA > 0 ? 0.85 : 1.0;
        const vx = p.cx + cosA * p.rx * 0.99 * f * innerClip;
        const vz = p.cz + sinA * p.rz * 0.99 * f;
        // Complete saucer profile: thick central slab (~3.5 mm) thickening to sleek outer rim (~5.8 mm)
        const topThickness = (0.092 + 0.066 * Math.pow(f, 1.75)) * s;
        const vy = meniscusBedY(vx, vz, s) + (isTop ? topThickness : 0.002 * s);
        positions.push(vx, vy, vz);
        uvs.push(0.5 + cosA * f * 0.5, 0.5 + sinA * f * 0.5);
      }
    }

    const stride = segs + 1;
    // Center fan
    for (let i = 0; i < segs; i++) {
      const a = baseIdx;
      const b = baseIdx + 1 + i;
      const c = baseIdx + 1 + i + 1;
      if (isTop) indices.push(a, c, b);
      else indices.push(a, b, c);
    }
    // Concentric rings
    for (let r = 1; r < rings; r++) {
      const r0 = baseIdx + 1 + (r - 1) * stride;
      const r1 = baseIdx + 1 + r * stride;
      for (let i = 0; i < segs; i++) {
        const a = r0 + i;
        const b = a + 1;
        const c = r1 + i;
        const d = c + 1;
        if (isTop) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }

    return baseIdx + 1 + (rings - 1) * stride;
  };

  const topRimStart = addDiscSurface(true);
  const botRimStart = addDiscSurface(false);

  // Stitch tall outer capsular wall between top rim and bottom rim (outward-wound)
  for (let i = 0; i < segs; i++) {
    const t0 = topRimStart + i;
    const t1 = t0 + 1;
    const b0 = botRimStart + i;
    const b1 = b0 + 1;
    indices.push(t0, t1, b0, t1, b1, b0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Cruciate Ligaments (ACL + PCL), Meniscal Bony Roots & Transverse Ligament
// ============================================================================

export function buildCruciateLigaments(
  scale = 1.0,
  opts: { aclTorn?: boolean; omitMedialPostRoot?: boolean } = {}
): {
  acl: THREE.BufferGeometry;
  pcl: THREE.BufferGeometry;
  medialRoots: THREE.BufferGeometry;
  lateralRoots: THREE.BufferGeometry;
  transverseLig: THREE.BufferGeometry;
} {
  const s = scale;

  // 1. Watertight, smoothly tapered & domed organic ligament ribbon builder (zero harsh flat cylinder ends!)
  const buildObliqueBand = (
    pts: THREE.Vector3[],
    radiusA: number,
    radiusB: number
  ): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const uSteps = 32;
    const rSegs = 16;
    const frames = curve.computeFrenetFrames(uSteps, false);

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const centers: THREE.Vector3[] = [];

    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const c = curve.getPointAt(u);
      centers.push(c);
      const N = frames.normals[iu];
      const B = frames.binormals[iu];

      // Smooth rounded dome into tibial fossa at u=0 and smooth anatomical taper at u=1
      const baseDome = u < 0.10 ? Math.sin((u / 0.10) * Math.PI * 0.5) : 1.0;
      const tipDome = u > 0.82 ? Math.cos(((u - 0.82) / 0.18) * Math.PI * 0.5) : 1.0;
      const enthesisFlare = 1.0 + 0.16 * Math.pow(1 - u, 2);
      const scaleR = Math.max(0.002, baseDome * tipDome * enthesisFlare);

      for (let ir = 0; ir <= rSegs; ir++) {
        const v = ir / rSegs;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi) * radiusA * scaleR;
        const sinP = Math.sin(phi) * radiusB * scaleR;
        positions.push(
          c.x + N.x * cosP + B.x * sinP,
          c.y + N.y * cosP + B.y * sinP,
          c.z + N.z * cosP + B.z * sinP
        );
        uvs.push(u, v);
      }
    }

    const stride = rSegs + 1;
    // Verify outward winding at mid-ring (guaranteed non-degenerate)
    const mid = Math.floor(uSteps * 0.5);
    const aIdx = mid * stride;
    const bIdx = aIdx + 1;
    const cIdx = (mid + 1) * stride;
    const pA = new THREE.Vector3(positions[aIdx * 3], positions[aIdx * 3 + 1], positions[aIdx * 3 + 2]);
    const pB = new THREE.Vector3(positions[bIdx * 3], positions[bIdx * 3 + 1], positions[bIdx * 3 + 2]);
    const pC = new THREE.Vector3(positions[cIdx * 3], positions[cIdx * 3 + 1], positions[cIdx * 3 + 2]);
    const qN = new THREE.Vector3().subVectors(pB, pA).cross(new THREE.Vector3().subVectors(pC, pA));
    const outV = new THREE.Vector3().subVectors(pA, centers[mid]);
    const flip = qN.dot(outV) < 0;

    for (let iu = 0; iu < uSteps; iu++) {
      for (let ir = 0; ir < rSegs; ir++) {
        const a = iu * stride + ir;
        const b = a + 1;
        const c = (iu + 1) * stride + ir;
        const d = c + 1;
        if (!flip) indices.push(a, b, c, b, d, c);
        else indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const aclStartY = tibialPlateauSurfaceY(0.04 * s, 0.34 * s, s) - 0.015 * s;
  const acl = opts.aclTorn
    ? // Ruptured, lax, anteriorly flopped ACL tibial stump (classic Ramp-lesion companion!)
      buildObliqueBand(
        [
          new THREE.Vector3(0.05 * s, aclStartY, 0.34 * s),
          new THREE.Vector3(0.02 * s, aclStartY + 0.14 * s, 0.27 * s),
          new THREE.Vector3(-0.04 * s, aclStartY + 0.19 * s, 0.15 * s),
          new THREE.Vector3(-0.10 * s, aclStartY + 0.12 * s, 0.04 * s),
        ],
        0.078 * s,
        0.056 * s
      )
    : // Intact taut anteromedial/posterolateral ACL band ascending posterolaterally
      mergeGeometriesLocal([
        buildObliqueBand(
          [
            new THREE.Vector3(0.06 * s, aclStartY, 0.34 * s),
            new THREE.Vector3(-0.01 * s, aclStartY + 0.19 * s, 0.22 * s),
            new THREE.Vector3(-0.10 * s, aclStartY + 0.37 * s, 0.05 * s),
            new THREE.Vector3(-0.18 * s, aclStartY + 0.52 * s, -0.10 * s),
          ],
          0.070 * s,
          0.050 * s
        ),
        buildObliqueBand(
          [
            new THREE.Vector3(-0.02 * s, aclStartY, 0.26 * s),
            new THREE.Vector3(-0.08 * s, aclStartY + 0.16 * s, 0.13 * s),
            new THREE.Vector3(-0.15 * s, aclStartY + 0.33 * s, -0.03 * s),
            new THREE.Vector3(-0.21 * s, aclStartY + 0.45 * s, -0.15 * s),
          ],
          0.058 * s,
          0.044 * s
        ),
      ]);

  // 2. Posterior Cruciate Ligament (PCL): sleek, smoothly capped robust band seated 100% FLUSH
  // inside the posterior intercondylar fossa (never protruding below/behind the posterior tibial rim!)
  const pclStartY = tibialPlateauSurfaceY(-0.02 * s, -0.42 * s, s) - 0.015 * s;
  const pcl = buildObliqueBand(
    [
      new THREE.Vector3(-0.02 * s, pclStartY, -0.42 * s),
      new THREE.Vector3(0.00 * s, pclStartY + 0.15 * s, -0.34 * s),
      new THREE.Vector3(0.05 * s, pclStartY + 0.32 * s, -0.19 * s),
      new THREE.Vector3(0.11 * s, pclStartY + 0.48 * s, -0.02 * s),
    ],
    0.088 * s,
    0.064 * s
  );

  // 3. Meniscal Bony Root Insertions (anterior & posterior ligamentous horns anchoring onto tibial spines)
  const makeRootBand = (pts: THREE.Vector3[], radius: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 16, radius, 12, false);
    geo.scale(1, 0.62, 1);
    geo.computeVertexNormals();
    return geo;
  };

  const medAntPts = [
    new THREE.Vector3(0.24 * s, meniscusBedY(0.24 * s, 0.54 * s, s) + 0.06 * s, 0.54 * s),
    new THREE.Vector3(0.18 * s, meniscusBedY(0.18 * s, 0.56 * s, s) + 0.04 * s, 0.56 * s),
    new THREE.Vector3(0.10 * s, meniscusBedY(0.10 * s, 0.50 * s, s) + 0.02 * s, 0.50 * s),
  ];
  const medPostPts = [
    new THREE.Vector3(0.28 * s, meniscusBedY(0.28 * s, -0.54 * s, s) + 0.07 * s, -0.54 * s),
    new THREE.Vector3(0.20 * s, meniscusBedY(0.20 * s, -0.48 * s, s) + 0.05 * s, -0.48 * s),
    new THREE.Vector3(0.14 * s, meniscusBedY(0.14 * s, -0.38 * s, s) + 0.02 * s, -0.38 * s),
  ];
  const medialRootList = [makeRootBand(medAntPts, 0.054 * s)];
  if (!opts.omitMedialPostRoot) {
    medialRootList.push(makeRootBand(medPostPts, 0.064 * s));
  }
  const medialRoots = mergeGeometriesLocal(medialRootList);

  const latAntPts = [
    new THREE.Vector3(-0.22 * s, meniscusBedY(-0.22 * s, 0.34 * s, s) + 0.06 * s, 0.34 * s),
    new THREE.Vector3(-0.14 * s, meniscusBedY(-0.14 * s, 0.28 * s, s) + 0.04 * s, 0.28 * s),
    new THREE.Vector3(-0.08 * s, meniscusBedY(-0.08 * s, 0.22 * s, s) + 0.02 * s, 0.22 * s),
  ];
  const latPostPts = [
    new THREE.Vector3(-0.24 * s, meniscusBedY(-0.24 * s, -0.38 * s, s) + 0.06 * s, -0.38 * s),
    new THREE.Vector3(-0.16 * s, meniscusBedY(-0.16 * s, -0.32 * s, s) + 0.04 * s, -0.32 * s),
    new THREE.Vector3(-0.10 * s, meniscusBedY(-0.10 * s, -0.25 * s, s) + 0.02 * s, -0.25 * s),
  ];
  const lateralRoots = mergeGeometriesLocal([
    makeRootBand(latAntPts, 0.056 * s),
    makeRootBand(latPostPts, 0.060 * s),
  ]);

  // 4. Transverse Intermeniscal Ligament linking anterior horns across anterior intercondylar area
  const transCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.28 * s, meniscusBedY(0.28 * s, 0.56 * s, s) + 0.07 * s, 0.56 * s),
    new THREE.Vector3(0.02 * s, meniscusBedY(0.02 * s, 0.58 * s, s) + 0.07 * s, 0.58 * s),
    new THREE.Vector3(-0.28 * s, meniscusBedY(-0.28 * s, 0.44 * s, s) + 0.07 * s, 0.44 * s),
  ]);
  const transverseLig = new THREE.TubeGeometry(transCurve, 22, 0.028 * s, 10, false);
  transverseLig.computeVertexNormals();

  return { acl, pcl, medialRoots, lateralRoots, transverseLig };
}

// ============================================================================
// Pathology-Specific Sculpted Structures & CSG Carvers
// ============================================================================

/**
 * Boolean-carves an authentic posterior medial meniscal root avulsion footprint
 * right at the posterior medial tibial spine using three-bvh-csg (SUBTRACTION + INTERSECTION),
 * exposing deep crimson subchondral marrow bed + matching avulsed root osteochondral fleck!
 */
export function carvePosteriorRootAvulsionBed(
  tibiaGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry;
  fleckCortical: THREE.BufferGeometry;
  fleckCancellous: THREE.BufferGeometry;
  rootCenter: THREE.Vector3;
} {
  const s = scale;
  const rx = 0.17 * s;
  const rz = -0.40 * s;
  const ry = tibialPlateauSurfaceY(rx, rz, s) - 0.02 * s;
  const rootCenter = new THREE.Vector3(rx, ry, rz);

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();
  const tibNorm = normalizeSimple(tibiaGeo);

  const cutter = new THREE.IcosahedronGeometry(1, 3);
  const pos = cutter.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.04 * Math.sin(x * 7 + y * 9) * Math.cos(z * 8);
    pos.setXYZ(i, x * 0.17 * s * n, y * 0.14 * s * n, z * 0.19 * s * n);
  }
  cutter.translate(rootCenter.x, rootCenter.y + 0.04 * s, rootCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.35);

  const bTib = new Brush(tibNorm, matA);
  bTib.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bTib, bCut, SUBTRACTION);
  const fleckRes = evaluator.evaluate(bTib, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const fleckSplit = splitTwoGroups(fleckRes.geometry);

  // Classic MRI subchondral root bone marrow edema / insufficiency stress zone around the root footprint!
  shadeBonePathologyZone(hostSplit.cortical, rootCenter, 0.64 * s, '#b8424c', 0.86);
  shadeBonePathologyZone(fleckSplit.cortical, rootCenter, 0.34 * s, '#c84c57', 0.65);

  hostRes.geometry.dispose();
  fleckRes.geometry.dispose();
  tibNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostCancellous: hostSplit.cancellous,
    fleckCortical: fleckSplit.cortical,
    fleckCancellous: fleckSplit.cancellous,
    rootCenter,
  };
}

/**
 * Builds a multilocular, fluid-bright Parameniscal Ganglion Cyst budding cleanly off
 * the posteromedial meniscocapsular margin along a Horizontal Cleavage tear!
 */
export function buildParameniscalCyst(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const cx = 1.18 * s;
  const cz = -0.34 * s;
  const cy = tibialPlateauSurfaceY(1.06 * s, -0.32 * s, s) + 0.085 * s;

  const cystSdf: SdfFn = (x, y, z) => {
    // Primary lobule + two smaller communicating daughter locules + thin neck feeding from cleavage plane
    const d1 = sdEllipsoid(x, y, z, cx, cy, cz, 0.17 * s, 0.14 * s, 0.20 * s);
    const d2 = sdEllipsoid(x, y, z, cx + 0.11 * s, cy + 0.04 * s, cz - 0.13 * s, 0.13 * s, 0.11 * s, 0.13 * s);
    const d3 = sdEllipsoid(x, y, z, cx + 0.08 * s, cy - 0.05 * s, cz + 0.14 * s, 0.11 * s, 0.10 * s, 0.12 * s);
    const dNeck = sdTaperedCapsule(
      x, y, z,
      cx - 0.16 * s, cy - 0.01 * s, cz + 0.02 * s,
      cx, cy, cz,
      0.045 * s, 0.085 * s
    );
    return smin(smin(smin(d1, d2, 0.07 * s), d3, 0.07 * s), dNeck, 0.06 * s);
  };

  return extractSurfaceNets(
    cystSdf,
    [cx - 0.28 * s, cy - 0.24 * s, cz - 0.34 * s],
    [cx + 0.32 * s, cy + 0.24 * s, cz + 0.34 * s],
    34,
    28,
    34
  );
}

/**
 * Builds a curved oblique-radial Parrot-Beak flap peeling from the inner margin of
 * the lateral meniscal body/posterior-body junction toward the intercondylar notch.
 */
export function buildParrotBeakFlap(scale = 1.0): THREE.BufferGeometry {
  // Inner-margin oblique curved beak sweeping from body into posterior body inner edge
  return buildMeniscusArc('lateral', -0.48, 0.38, scale, {
    outerStartFraction: 0.44,
    innerEndFraction: 1.0,
    taperStart: false,
    taperEnd: true,
    capEnds: true,
    heightScale: 1.04,
  });
}

/**
 * Builds a sleek, snug, watertight anatomical posteromedial meniscocapsular / meniscotibial
 * Ramp ligamentous band hugging directly behind the posterior horn of the medial meniscus
 * without overhanging below the posterior tibial rim.
 */
export function buildRampCapsuleBand(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const p = getPlateauParams('medial', s);
  const startA = -0.68 * Math.PI;
  const endA = -0.22 * Math.PI;
  const arcSteps = 28;

  // Compact closed rounded-strap cross-section in (outwardOffset, yOffsetFromBed)
  // Matches the sleek peripheral posterior horn height (~0.13*s) and anchors flush at the rim!
  const profile: Array<[number, number]> = [
    [0.004 * s, -0.012 * s],
    [0.020 * s, -0.018 * s],
    [0.036 * s, 0.010 * s],
    [0.042 * s, 0.062 * s],
    [0.034 * s, 0.116 * s],
    [0.018 * s, 0.134 * s],
    [0.004 * s, 0.118 * s],
    [0.002 * s, 0.056 * s],
  ];
  const profCount = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringCentroids: THREE.Vector3[] = [];

  for (let i = 0; i <= arcSteps; i++) {
    const f = i / arcSteps;
    const theta = startA + f * (endA - startA);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const ox = p.cx + p.rx * 1.012 * cosT;
    const oz = p.cz + p.rz * 1.012 * sinT;
    const enx = cosT / p.rx;
    const enz = sinT / p.rz;
    const eLen = Math.hypot(enx, enz) || 1;
    const outX = enx / eLen;
    const outZ = enz / eLen;
    const bedY = meniscusBedY(ox, oz, s);

    // Subtle taper at anterior/posterior ends so the band blends organically
    const endTaper = 0.72 + 0.28 * Math.sin(f * Math.PI);
    let cxS = 0;
    let cyS = 0;
    let czS = 0;

    for (let k = 0; k < profCount; k++) {
      const [outOff, yOff] = profile[k];
      const vx = ox + outX * outOff;
      const vy = bedY + yOff * endTaper;
      const vz = oz + outZ * outOff;
      positions.push(vx, vy, vz);
      uvs.push(f, k / profCount);
      cxS += vx;
      cyS += vy;
      czS += vz;
    }
    ringCentroids.push(new THREE.Vector3(cxS / profCount, cyS / profCount, czS / profCount));
  }

  // Verify outward winding automatically
  const v0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const v1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const v2 = new THREE.Vector3(
    positions[profCount * 3],
    positions[profCount * 3 + 1],
    positions[profCount * 3 + 2]
  );
  const quadN = new THREE.Vector3().subVectors(v1, v0).cross(new THREE.Vector3().subVectors(v2, v0));
  const outRef = new THREE.Vector3().subVectors(v0, ringCentroids[0]);
  const flip = quadN.dot(outRef) < 0;

  for (let i = 0; i < arcSteps; i++) {
    for (let k = 0; k < profCount; k++) {
      const kNext = (k + 1) % profCount;
      const a = i * profCount + k;
      const b = i * profCount + kNext;
      const c = (i + 1) * profCount + k;
      const d = (i + 1) * profCount + kNext;
      if (!flip) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }

  // Watertight end caps
  const startCIdx = positions.length / 3;
  const sc = ringCentroids[0];
  positions.push(sc.x, sc.y, sc.z);
  uvs.push(0, 0.5);
  for (let k = 0; k < profCount; k++) {
    const kNext = (k + 1) % profCount;
    if (!flip) indices.push(startCIdx, kNext, k);
    else indices.push(startCIdx, k, kNext);
  }

  const endRingStart = arcSteps * profCount;
  const endCIdx = positions.length / 3;
  const ec = ringCentroids[arcSteps];
  positions.push(ec.x, ec.y, ec.z);
  uvs.push(1, 0.5);
  for (let k = 0; k < profCount; k++) {
    const kNext = (k + 1) % profCount;
    if (!flip) indices.push(endCIdx, endRingStart + k, endRingStart + kNext);
    else indices.push(endCIdx, endRingStart + kNext, endRingStart + k);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Master Scene Spec Builder for ALL 8 Fellowship Knee Meniscus Types
// ============================================================================

export function buildMeniscusPartSpecs(typeId: string, scale = 1.0): SculptedPartSpec[] {
  const s = scale;
  const specs: SculptedPartSpec[] = [];

  const isBucket = typeId === 'Bucket-Handle';
  const isRoot = typeId === 'Root-Tear';
  const isRadial = typeId === 'Radial-Tear';
  const isHoriz = typeId === 'Horizontal-Cleavage';
  const isParrot = typeId === 'Parrot-Beak';
  const isRamp = typeId === 'Ramp-Lesion';
  const isDiscoid = typeId === 'Discoid-Lateral';

  // 1. Proximal Tibial Plateau (Watertight SDF Osteology + CSG Root Bed / Pathology Bone Shading)
  const baseTibia = buildSculptedTibialPlateau(s);
  if (isRoot) {
    const carved = carvePosteriorRootAvulsionBed(baseTibia, s);
    baseTibia.dispose();
    specs.push({
      id: 'tibia-plateau',
      label: 'Proximal Tibia (Root Edema Bed)',
      corticalGeo: carved.hostCortical,
      cancellousGeo: carved.hostCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0, -0.45, 0],
    });
    if (carved.fleckCortical.getAttribute('position')?.count) {
      specs.push({
        id: 'root-avulsion-fleck',
        label: 'Avulsed Posterior Root Footprint',
        corticalGeo: carved.fleckCortical,
        cancellousGeo: carved.fleckCancellous,
        colorHex: '#d48c78',
        defaultColorHex: '#ede5d6',
        displacedPos: [0.16, 0.24, -0.18],
        displacedRot: [0.22, -0.18, -0.15],
        explodePos: [0.26, 0.42, -0.30],
        pinSublabel: 'Root avulsion bed',
        isCutoutFragment: true,
        anatomicalGroup: 'primary',
      });
    }
  } else {
    if (isRamp) {
      // Classic posteromedial tibial plateau contrecoup bone bruise (hidden ACL-Ramp MRI clue!)
      shadeBonePathologyZone(
        baseTibia,
        new THREE.Vector3(0.62 * s, 0.02 * s, -0.62 * s),
        0.58 * s,
        '#b8424c',
        0.86
      );
    } else if (isBucket) {
      shadeBonePathologyZone(
        baseTibia,
        new THREE.Vector3(0.46 * s, 0.04 * s, -0.14 * s),
        0.52 * s,
        '#c2545d',
        0.44
      );
    } else if (isRadial) {
      shadeBonePathologyZone(
        baseTibia,
        new THREE.Vector3(-0.76 * s, 0.04 * s, -0.04 * s),
        0.48 * s,
        '#c2545d',
        0.52
      );
    } else if (isHoriz) {
      shadeBonePathologyZone(
        baseTibia,
        new THREE.Vector3(0.92 * s, 0.02 * s, -0.34 * s),
        0.46 * s,
        '#5698c4',
        0.42
      );
    } else if (isDiscoid) {
      shadeBonePathologyZone(
        baseTibia,
        new THREE.Vector3(-0.56 * s, 0.04 * s, -0.03 * s),
        0.64 * s,
        '#648eb8',
        0.34
      );
    }

    specs.push({
      id: 'tibia-plateau',
      label: 'Proximal Tibial Plateau & Spines',
      corticalGeo: baseTibia,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0, -0.45, 0],
    });
  }

  // 2. Flush Medial & Lateral Hyaline Articular Cartilage Pads
  const { medialPad, lateralPad } = buildTibialCartilagePads(s);
  specs.push({
    id: 'cartilage-medial',
    label: 'Medial Hyaline Articular Cartilage',
    corticalGeo: medialPad,
    cancellousGeo: null,
    colorHex: '#bfd3de',
    defaultColorHex: '#bfd3de',
    explodePos: [0.22, -0.14, 0],
    anatomicalGroup: 'primary',
  });
  specs.push({
    id: 'cartilage-lateral',
    label: 'Lateral Hyaline Articular Cartilage',
    corticalGeo: lateralPad,
    cancellousGeo: null,
    colorHex: '#bfd3de',
    defaultColorHex: '#bfd3de',
    explodePos: [-0.22, -0.14, 0],
    anatomicalGroup: 'secondary',
  });

  // 3. Cruciate Ligaments (ACL + PCL), Bony Roots & Transverse Intermeniscal Ligament
  const { acl, pcl, medialRoots, lateralRoots, transverseLig } = buildCruciateLigaments(s, {
    aclTorn: isRamp,
    omitMedialPostRoot: isRoot,
  });

  specs.push({
    id: 'acl',
    label: isRamp ? 'Ruptured ACL Tibial Stump' : 'Anterior Cruciate Ligament (ACL)',
    corticalGeo: acl,
    cancellousGeo: null,
    colorHex: isRamp ? '#c84c57' : '#d6bc8a',
    defaultColorHex: isRamp ? '#c84c57' : '#d6bc8a',
    displacedPos: isRamp ? [0.04, -0.05, 0.14] : [0, 0, 0],
    displacedRot: isRamp ? [0.38, 0.10, -0.16] : [0, 0, 0],
    explodePos: [0, 0.42, 0.24],
    pinSublabel: isRamp ? 'Torn ACL (classic ramp driver)' : undefined,
    isPathologyAccent: isRamp,
    isCutoutFragment: isRamp,
  });

  specs.push({
    id: 'pcl',
    label: isBucket ? 'PCL (Double PCL Reference)' : 'Posterior Cruciate Ligament (PCL)',
    corticalGeo: pcl,
    cancellousGeo: null,
    colorHex: isBucket ? '#8c99a8' : '#b4a490',
    defaultColorHex: isBucket ? '#8c99a8' : '#b4a490',
    explodePos: [0, 0.45, -0.28],
    pinSublabel: isBucket ? 'Native PCL above flipped handle' : undefined,
  });

  specs.push({
    id: 'roots-medial',
    label: isRoot ? 'Medial Anterior Root (Posterior Avulsed)' : 'Medial Meniscal Bony Roots',
    corticalGeo: medialRoots,
    cancellousGeo: null,
    colorHex: '#d2c3aa',
    defaultColorHex: '#d2c3aa',
    explodePos: [0.16, 0.10, 0],
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'roots-lateral',
    label: 'Lateral Meniscal Bony Roots',
    corticalGeo: lateralRoots,
    cancellousGeo: null,
    colorHex: '#d2c3aa',
    defaultColorHex: '#d2c3aa',
    explodePos: [-0.16, 0.10, 0],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'transverse-lig',
    label: 'Transverse Intermeniscal Ligament',
    corticalGeo: transverseLig,
    cancellousGeo: null,
    colorHex: '#cfc3ae',
    defaultColorHex: '#cfc3ae',
    explodePos: [0, 0.18, 0.28],
  });

  // 4. Medial Meniscus (anatomicalGroup: 'primary') — Normal or Pathology-Specific Cut-Outs
  const MED_START = -0.76 * Math.PI;
  const MED_END = 0.74 * Math.PI;

  if (isBucket) {
    // Outer peripheral rim remains seated flush on medial plateau ("Absent Bowtie" rim)
    const outerRim = buildMeniscusArc('medial', MED_START, MED_END, s, {
      outerStartFraction: 0.0,
      innerEndFraction: 0.40,
      taperStart: true,
      taperEnd: true,
    });
    // Inner displaced bucket-handle fragment flips centrally into the intercondylar notch parallel to PCL!
    const handleFrag = buildMeniscusArc('medial', -0.66 * Math.PI, 0.60 * Math.PI, s, {
      outerStartFraction: 0.42,
      innerEndFraction: 1.0,
      taperStart: false,
      taperEnd: false,
      heightScale: 1.06,
    });

    specs.push({
      id: 'medial-rim',
      label: 'Residual Medial Peripheral Rim',
      corticalGeo: outerRim,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.46, 0.12, 0],
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'bucket-handle-fragment',
      label: 'Displaced Bucket-Handle Fragment',
      corticalGeo: handleFrag,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      // Flips centrally across into intercondylar notch anteroinferior & parallel to PCL ("Double PCL Sign"!)
      displacedPos: [-0.64, 0.17, -0.06],
      displacedRot: [0.14, -0.14, 2.72],
      explodePos: [-0.52, 0.50, -0.10],
      pinSublabel: 'Flips into notch (Double PCL)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else if (isRoot) {
    // Complete radial avulsion of posterior medial root (leaves clean gap at root footprint!) + > 3 mm radial extrusion
    const extrudedMedial = buildMeniscusArc('medial', -0.64 * Math.PI, MED_END, s, {
      taperStart: false, // crisp radial root avulsion face!
      taperEnd: true,
    });
    specs.push({
      id: 'medial-extruded',
      label: 'Extruded Medial Meniscus (Root Tear)',
      corticalGeo: extrudedMedial,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      // Glides radially outward off the medial plateau margin (> 3 mm extrusion + posterior ghost gap!)
      displacedPos: [0.34, 0.04, -0.08],
      displacedRot: [0.03, -0.12, -0.10],
      explodePos: [0.58, 0.22, -0.12],
      pinSublabel: '> 3 mm extrusion + root gap',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else if (isHoriz) {
    // Intact anterior horn + fish-mouth horizontal cleavage splitting posterior horn & body into superior + inferior leaflets + cyst
    const intactAnt = buildMeniscusArc('medial', 0.24 * Math.PI, MED_END, s, {
      taperStart: false,
      taperEnd: true,
    });
    const supLeaflet = buildMeniscusArc('medial', MED_START, 0.24 * Math.PI, s, {
      splitHorizontal: 'superior',
      taperStart: true,
      taperEnd: false,
    });
    const infLeaflet = buildMeniscusArc('medial', MED_START, 0.24 * Math.PI, s, {
      splitHorizontal: 'inferior',
      taperStart: true,
      taperEnd: false,
    });
    const cystGeo = buildParameniscalCyst(s);

    specs.push({
      id: 'medial-intact-ant',
      label: 'Intact Medial Anterior Horn',
      corticalGeo: intactAnt,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.32, 0.14, 0.22],
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'horiz-superior-leaflet',
      label: 'Superior Cleavage Leaflet',
      corticalGeo: supLeaflet,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [0.06, 0.25, -0.06],
      displacedRot: [-0.22, 0.04, -0.18],
      explodePos: [0.38, 0.50, -0.18],
      pinSublabel: 'Fish-mouth superior leaflet',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'horiz-inferior-leaflet',
      label: 'Inferior Cleavage Leaflet',
      corticalGeo: infLeaflet,
      cancellousGeo: null,
      colorHex: '#d89a78',
      defaultColorHex: '#d89a78',
      displacedPos: [0.04, -0.01, -0.02],
      explodePos: [0.34, 0.08, -0.14],
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'parameniscal-cyst',
      label: 'Parameniscal Ganglion Cyst',
      corticalGeo: cystGeo,
      cancellousGeo: null,
      colorHex: '#38bdf8',
      defaultColorHex: '#38bdf8',
      displacedPos: [0.18, 0.05, -0.08],
      displacedScale: [1.16, 1.16, 1.16],
      explodePos: [0.64, 0.22, -0.26],
      pinSublabel: 'Fluid-bright T2 cyst',
      isPathologyAccent: true,
      isCutoutFragment: true,
      opacity: 0.72,
      anatomicalGroup: 'primary',
    });
  } else if (isRamp) {
    // Intact medial meniscus body/anterior horn + highlighted posterior horn + separating posteromedial ramp capsule!
    const medBodyAnt = buildMeniscusArc('medial', -0.22 * Math.PI, MED_END, s, {
      taperStart: false,
      taperEnd: true,
    });
    const medPostHorn = buildMeniscusArc('medial', MED_START, -0.22 * Math.PI, s, {
      taperStart: true,
      taperEnd: false,
    });
    const rampCapsule = buildRampCapsuleBand(s);

    specs.push({
      id: 'medial-body-ant',
      label: 'Medial Meniscus Body & Anterior Horn',
      corticalGeo: medBodyAnt,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.36, 0.16, 0.16],
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'medial-post-horn-ramp',
      label: 'Medial Posterior Horn (Ramp Margin)',
      corticalGeo: medPostHorn,
      cancellousGeo: null,
      colorHex: '#d89876',
      defaultColorHex: '#d89876',
      displacedPos: [-0.04, 0.03, 0.10],
      explodePos: [0.32, 0.22, -0.06],
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'ramp-capsule',
      label: 'Posteromedial Meniscocapsular Ramp',
      corticalGeo: rampCapsule,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [0.06, 0.01, -0.15],
      displacedRot: [0.08, -0.05, 0],
      explodePos: [0.22, 0.06, -0.34],
      pinSublabel: 'Meniscocapsular separation',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else {
    // Normal C-shaped Medial Meniscus (Normal, Radial-Tear, Parrot-Beak, Discoid-Lateral)
    const intactMedial = buildMeniscusArc('medial', MED_START, MED_END, s, {
      taperStart: true,
      taperEnd: true,
    });
    specs.push({
      id: 'medial-meniscus',
      label: isDiscoid ? 'Normal C-Shaped Medial Meniscus' : 'Medial Meniscus (C-Shaped)',
      corticalGeo: intactMedial,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [0.42, 0.18, 0],
      anatomicalGroup: 'primary',
    });
  }

  // 5. Lateral Meniscus (anatomicalGroup: 'secondary') — Normal O-Ring or Pathology-Specific Cut-Outs
  const LAT_START = -0.86 * Math.PI;
  const LAT_END = 0.84 * Math.PI;

  if (isRadial) {
    // Full-thickness radial cleft slicing clean through circumferential hoop fibers of lateral mid-body!
    const antLeaflet = buildMeniscusArc('lateral', 0.04, LAT_END, s, {
      taperStart: false, // sharp full-thickness radial cut face
      taperEnd: true,
    });
    const postLeaflet = buildMeniscusArc('lateral', LAT_START, -0.06, s, {
      taperStart: true,
      taperEnd: false, // sharp full-thickness radial cut face
    });
    specs.push({
      id: 'radial-ant-leaflet',
      label: 'Anterior Radial Tear Leaflet',
      corticalGeo: antLeaflet,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [-0.14, 0.04, 0.24],
      displacedRot: [0, -0.22, 0],
      explodePos: [-0.46, 0.24, 0.42],
      pinSublabel: 'Marching cleft / hoop loss',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'radial-post-leaflet',
      label: 'Posterior Radial Tear Leaflet',
      corticalGeo: postLeaflet,
      cancellousGeo: null,
      colorHex: '#d4785e',
      defaultColorHex: '#d4785e',
      displacedPos: [-0.14, 0.04, -0.24],
      displacedRot: [0, 0.22, 0],
      explodePos: [-0.46, 0.24, -0.42],
      pinSublabel: 'Gaping cleft (Ghost sign)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isParrot) {
    // Outer peripheral rim + horns remain seated; curved oblique inner-margin Parrot-Beak flap peels centrally!
    const latPostHorn = buildMeniscusArc('lateral', LAT_START, -0.48, s, {
      taperStart: true,
      taperEnd: false,
    });
    const latAntHorn = buildMeniscusArc('lateral', 0.38, LAT_END, s, {
      taperStart: false,
      taperEnd: true,
    });
    const latOuterBody = buildMeniscusArc('lateral', -0.48, 0.38, s, {
      outerStartFraction: 0.0,
      innerEndFraction: 0.43,
      taperStart: false,
      taperEnd: false,
    });
    const hostLateral = mergeGeometriesLocal([latPostHorn, latOuterBody, latAntHorn]);
    const beakFlap = buildParrotBeakFlap(s);

    specs.push({
      id: 'lateral-host-parrot',
      label: 'Lateral Meniscus Peripheral Rim',
      corticalGeo: hostLateral,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [-0.44, 0.16, 0],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'parrot-beak-flap',
      label: 'Oblique Parrot-Beak Inner Flap',
      corticalGeo: beakFlap,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [0.30, 0.24, 0.06],
      displacedRot: [0.24, 0.36, -0.52],
      explodePos: [0.16, 0.56, 0.14],
      pinSublabel: 'Oblique flap peels centrally',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isDiscoid) {
    // Watanabe Complete Shield-Like Discoid Lateral Meniscus covering the entire lateral tibial plateau!
    const discoidGeo = buildDiscoidLateralMeniscus(s);
    specs.push({
      id: 'discoid-lateral-shield',
      label: 'Complete Discoid Lateral Meniscus',
      corticalGeo: discoidGeo,
      cancellousGeo: null,
      colorHex: '#c85460',
      defaultColorHex: '#c85460',
      displacedPos: [-0.08, 0.34, 0.02],
      displacedRot: [0.10, 0, 0.16],
      explodePos: [-0.48, 0.54, 0.04],
      pinSublabel: 'Watanabe complete shield',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else {
    // Normal O-shaped Lateral Meniscus
    const intactLateral = buildMeniscusArc('lateral', LAT_START, LAT_END, s, {
      taperStart: true,
      taperEnd: true,
    });
    specs.push({
      id: 'lateral-meniscus',
      label: 'Lateral Meniscus (O-Shaped)',
      corticalGeo: intactLateral,
      cancellousGeo: null,
      colorHex: '#dfd3be',
      defaultColorHex: '#dfd3be',
      explodePos: [-0.42, 0.18, 0],
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}

// ============================================================================
// Internal Geometry & CSG Utilities
// ============================================================================

function mergeGeometriesLocal(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonEmpty = geos.filter((g) => (g.getAttribute('position')?.count ?? 0) > 0);
  if (nonEmpty.length === 0) return new THREE.BufferGeometry();
  if (nonEmpty.length === 1) return nonEmpty[0];

  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];
  let hasUv = true;

  for (const raw of nonEmpty) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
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
    if (g !== raw) g.dispose();
    raw.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  if (hasUv && uvAll.length === (posAll.length / 3) * 2) {
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  }
  return out;
}

function ensureTriplanarUvSimple(geo: THREE.BufferGeometry, uvScale = 1.0): void {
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

function normalizeSimple(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const clone = source.clone();
  for (const key of Object.keys(clone.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      clone.deleteAttribute(key);
    }
  }
  if (!clone.getAttribute('normal')) clone.computeVertexNormals();
  if (!clone.getAttribute('uv')) ensureTriplanarUvSimple(clone, 1.0);
  clone.clearGroups();
  return clone;
}

function splitTwoGroups(csgGeo: THREE.BufferGeometry): {
  cortical: THREE.BufferGeometry;
  cancellous: THREE.BufferGeometry;
} {
  const nonIndexed = csgGeo.index ? csgGeo.toNonIndexed() : csgGeo;
  const pos = nonIndexed.getAttribute('position');
  const norm = nonIndexed.getAttribute('normal');
  const uv = nonIndexed.getAttribute('uv');

  const cP: number[] = [];
  const cN: number[] = [];
  const cU: number[] = [];
  const kP: number[] = [];
  const kN: number[] = [];
  const kU: number[] = [];

  const pushRange = (start: number, count: number, isCanc: boolean) => {
    const pA = isCanc ? kP : cP;
    const nA = isCanc ? kN : cN;
    const uA = isCanc ? kU : cU;
    const end = Math.min(start + count, pos.count);
    for (let i = start; i < end; i++) {
      pA.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      if (norm) nA.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      else nA.push(0, 1, 0);
      if (uv) uA.push(uv.getX(i), uv.getY(i));
      else uA.push(0, 0);
    }
  };

  if (csgGeo.groups?.length) {
    for (const g of csgGeo.groups) pushRange(g.start, g.count, (g.materialIndex ?? 0) === 1);
  } else {
    pushRange(0, pos.count, false);
  }

  const mk = (p: number[], n: number[], u: number[]) => {
    const g = new THREE.BufferGeometry();
    if (!p.length) return g;
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    return g;
  };

  const cortical = mk(cP, cN, cU);
  const cancellous = mk(kP, kN, kU);
  if (cancellous.getAttribute('position')?.count) ensureTriplanarUvSimple(cancellous, 1.25);
  return { cortical, cancellous };
}
