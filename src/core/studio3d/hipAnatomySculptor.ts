import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher (Hip FAI & Labrum Studio)
// Produces 100% watertight, manifold, outward-wound, zero-facet pelvic and
// proximal femoral osteology meshes with exact analytic gradient normals (∇SDF)
// so three-bvh-csg carves razor-clean Cam osteochondroplasty and AVN crescentic
// subchondral collapse wedges with zero inverted faces or thin-shell artifacts.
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
// Osteologic Pathology Shading Directly Onto Cortical Bone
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
  const existing = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  const base = new THREE.Color('#ede5d6');
  const warmMid = new THREE.Color('#d89c86');
  const pathCol = new THREE.Color(pathologyHex);
  const out = existing ? new Float32Array(existing.array as Float32Array) : new Float32Array(pos.count * 3);
  const cur = new THREE.Color();
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - zoneCenter.x;
    const dy = pos.getY(i) - zoneCenter.y;
    const dz = pos.getZ(i) - zoneCenter.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const t = Math.max(0, Math.min(1, 1 - dist / Math.max(zoneRadius, 0.01)));
    const smooth = t * t * (3 - 2 * t) * strength;

    if (existing) {
      cur.setRGB(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]);
    } else {
      cur.copy(base);
    }

    if (smooth <= 0.001) {
      if (!existing) {
        out[i * 3] = base.r;
        out[i * 3 + 1] = base.g;
        out[i * 3 + 2] = base.b;
      }
      continue;
    }

    if (smooth < 0.5) {
      tmp.copy(cur).lerp(warmMid, smooth * 2);
    } else {
      tmp.copy(cur).lerp(warmMid, 1).lerp(pathCol, (smooth - 0.5) * 2);
    }
    out[i * 3] = tmp.r;
    out[i * 3 + 1] = tmp.g;
    out[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

// ============================================================================
// Right Hip Anatomical Reference Frame & Acetabular Clock-Face Coordinates
//   +X = Medial (Pelvis / Acetabular Body / Pubic Root)
//   -X = Lateral (Femoral Head, Neck, Greater Trochanter & Shaft)
//   +Y = Superior (Iliac Wing / AIIS / 12 o'clock Dome)
//   -Y = Inferior (Ischial Body / 6 o'clock Acetabular Notch & TAL)
//   +Z = Anterior (Anterior Wall / AIIS at ~2 o'clock / 3 o'clock / Cam Bump)
//   -Z = Posterior (Posterior Wall / 9 o'clock / Ischial Body)
// ============================================================================

const JC_Y = 0.18;
const R_HEAD = 0.56;
const R_HEAD_CART = 0.576;
const R_SOCKET = 0.628;
const R_LUNATE_INNER = 0.604;

// True anatomic right acetabular orientation: ~37° lateral inclination, ~18° anteversion
const CUP_AXIS = new THREE.Vector3(-0.76, -0.60, 0.25).normalize();
const CUP_ANT = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), CUP_AXIS).normalize();
const CUP_SUP = new THREE.Vector3().crossVectors(CUP_AXIS, CUP_ANT).normalize();

export function hipClockHourToRad(hour: number): number {
  return ((hour % 12) / 12) * Math.PI * 2;
}

/** Point on the right acetabular rim for a given clock angle (0 = 12 o'clock, PI/2 = 3 o'clock anterior). */
export function acetabularRimPoint(
  clockAngleRad: number,
  scale = 1.0,
  radiusMult = 1.0,
  axialOffset = 0.0
): THREE.Vector3 {
  const cosA = Math.cos(clockAngleRad);
  const sinA = Math.sin(clockAngleRad);
  const r = R_SOCKET * radiusMult * scale;
  return new THREE.Vector3(0, JC_Y * scale, 0)
    .addScaledVector(CUP_SUP, cosA * r)
    .addScaledVector(CUP_ANT, sinA * r)
    .addScaledVector(CUP_AXIS, axialOffset * scale);
}

/** Outward unit vector in the acetabular rim plane at a given clock angle. */
function acetabularRimRadialDir(clockAngleRad: number): THREE.Vector3 {
  return new THREE.Vector3()
    .addScaledVector(CUP_SUP, Math.cos(clockAngleRad))
    .addScaledVector(CUP_ANT, Math.sin(clockAngleRad))
    .normalize();
}

// Module-level geometry caches (cloned on demand so each lesion gets crisp independent shading/CSG)
const acetabulumCache = new Map<number, THREE.BufferGeometry>();
const proximalFemurCache = new Map<string, THREE.BufferGeometry>();

/**
 * Builds a museum-grade, watertight SDF-sculpted Right Acetabular Socket & Periacetabular Pelvis:
 * - True hemispheric concave acetabular socket (18° anteverted, ~37° inclined)
 * - Recessed central cotyloid fossa distinct from peripheral horseshoe lunate articular bed
 * - Inferior 6 o'clock acetabular notch (bridged by the transverse acetabular ligament)
 * - Prominent AIIS (Anterior Inferior Iliac Spine) anterosuperior landmark (~2 o'clock)
 * - Smooth iliac supra-acetabular flare, superior pubic ramus root, and posterior ischial body
 */
export function buildSculptedAcetabulum(scale = 1.0): THREE.BufferGeometry {
  const cached = acetabulumCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const jcy = JC_Y * s;
  const axX = CUP_AXIS.x;
  const axY = CUP_AXIS.y;
  const axZ = CUP_AXIS.z;
  const supX = CUP_SUP.x;
  const supY = CUP_SUP.y;
  const supZ = CUP_SUP.z;
  const antX = CUP_ANT.x;
  const antY = CUP_ANT.y;
  const antZ = CUP_ANT.z;

  const acetabulumSdf: SdfFn = (x, y, z) => {
    const rx = x;
    const ry = y - jcy;
    const rz = z;
    const uAx = rx * axX + ry * axY + rz * axZ;
    const uSup = rx * supX + ry * supY + rz * supZ;
    const uAnt = rx * antX + ry * antY + rz * antZ;

    // 1. Thick hemispherical bony acetabular cup housing
    const dCupOuter = sdSphere(x, y, z, 0.08 * s, jcy + 0.06 * s, -0.04 * s, 0.90 * s);
    // Trim cup cleanly near its equator so rim stays crisp & anatomical
    const dCupBase = smax(dCupOuter, uAx - 0.055 * s, 0.075 * s);

    // 2. Supra-acetabular iliac body & gently flaring iliac wing (+Y, +X)
    const dIliacCore = sdTaperedCapsule(
      x, y, z,
      0.34 * s, 0.56 * s, -0.06 * s,
      0.66 * s, 1.48 * s, -0.10 * s,
      0.46 * s, 0.52 * s
    );
    const dIliacWing = sdEllipsoid(
      x, y, z,
      0.64 * s, 1.18 * s, -0.04 * s,
      0.34 * s, 0.56 * s, 0.64 * s
    );
    const dIlium = smin(dIliacCore, dIliacWing, 0.18 * s);

    // 3. Prominent AIIS (Anterior Inferior Iliac Spine) landmark at anterosuperior ~2 o'clock (+Z)
    const dAiis = sdTaperedCapsule(
      x, y, z,
      0.26 * s, 0.88 * s, 0.24 * s,
      0.16 * s, 0.94 * s, 0.68 * s,
      0.19 * s, 0.135 * s
    );

    // 4. Posterior column & robust Ischial Body descending posteroinferiorly (-Z, -Y)
    const dIschium = sdTaperedCapsule(
      x, y, z,
      0.38 * s, -0.10 * s, -0.32 * s,
      0.56 * s, -1.04 * s, -0.38 * s,
      0.32 * s, 0.27 * s
    );
    const dIschialSpine = sdTaperedCapsule(
      x, y, z,
      0.52 * s, -0.34 * s, -0.36 * s,
      0.78 * s, -0.44 * s, -0.66 * s,
      0.13 * s, 0.08 * s
    );

    // 5. Superior Pubic Ramus root extending anteromedially (+X, +Z)
    const dPubis = sdTaperedCapsule(
      x, y, z,
      0.36 * s, 0.06 * s, 0.36 * s,
      1.08 * s, -0.22 * s, 0.72 * s,
      0.22 * s, 0.16 * s
    );

    // 6. Medial quadrilateral pelvic wall backing the deep acetabular floor
    const dQuadWall = sdEllipsoid(
      x, y, z,
      0.66 * s, 0.14 * s, -0.06 * s,
      0.34 * s, 0.68 * s, 0.52 * s
    );

    let d = smin(dCupBase, dIlium, 0.18 * s);
    d = smin(d, dAiis, 0.14 * s);
    d = smin(d, dIschium, 0.17 * s);
    d = smin(d, dIschialSpine, 0.12 * s);
    d = smin(d, dPubis, 0.15 * s);
    d = smin(d, dQuadWall, 0.16 * s);

    // 7. Carve true hemispheric concave acetabular socket cavity
    const dSocketSphere = sdSphere(x, y, z, 0, jcy, 0, R_SOCKET * s);
    // Smooth outward funnel opening along +cupAxis so the rim edge is beveled & watertight
    const dSocketOpening = sdTaperedCapsule(
      x, y, z,
      axX * 0.08 * s, jcy + axY * 0.08 * s, axZ * 0.08 * s,
      axX * 0.92 * s, jcy + axY * 0.92 * s, axZ * 0.92 * s,
      (R_SOCKET + 0.01) * s, (R_SOCKET + 0.18) * s
    );
    const dSocketCavity = smin(dSocketSphere, dSocketOpening, 0.08 * s);
    d = smax(d, -dSocketCavity, 0.048 * s);

    // 8. Carve recessed central-inferior Cotyloid Fossa (acetabular floor depression)
    const cotX = -axX * 0.52 * s - supX * 0.14 * s;
    const cotY = jcy - axY * 0.52 * s - supY * 0.14 * s;
    const cotZ = -axZ * 0.52 * s - supZ * 0.14 * s;
    const dCotyloid = sdEllipsoid(x, y, z, cotX, cotY, cotZ, 0.24 * s, 0.26 * s, 0.24 * s);
    d = smax(d, -dCotyloid, 0.055 * s);

    // 9. Carve anatomical 6 o'clock inferior Acetabular Notch (between anterior & posterior horns)
    const notchCenter = acetabularRimPoint(Math.PI, s, 0.95, -0.05);
    const dNotch = sdSphere(x, y, z, notchCenter.x, notchCenter.y, notchCenter.z, 0.21 * s);
    d = smax(d, -dNotch, 0.05 * s);

    // Subtle medial pelvic concave sweep (smooth obturator / sciatic indentation)
    const obtX = 0.78 * s;
    const obtY = -0.68 * s;
    const obtZ = 0.22 * s;
    const dObturator = sdSphere(x, y, z, obtX, obtY, obtZ, 0.28 * s);
    d = smax(d, -dObturator, 0.07 * s);

    // Preserve clean anatomical rim edge near uAx = 0 without over-thinning
    void uSup;
    void uAnt;

    // 10. Smooth museum osteotomy trim planes
    d = smax(d, x - 1.12 * s, 0.06 * s);
    d = smax(d, y - 1.38 * s, 0.06 * s);
    d = smax(d, -1.06 * s - y, 0.06 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    acetabulumSdf,
    [-0.78 * s, -1.20 * s, -0.96 * s],
    [1.26 * s, 1.52 * s, 0.96 * s],
    58,
    66,
    56
  );
  acetabulumCache.set(scale, geo);
  return geo.clone();
}

/**
 * Builds the glossy pearl-blue horseshoe-shaped (C-shaped) Lunate Hyaline Cartilage
 * lining recessed 100% FLUSH inside the concave acetabular dome, leaving the central
 * cotyloid fossa and inferior 6 o'clock acetabular notch authentically open!
 * Optional `delamCutout` slightly recesses the anterosuperior 12:30–3:00 dome so a
 * lifted Chondral Delamination "carpet" flap exposes subchondral bone beneath.
 */
export function buildAcetabularLunateCartilage(
  scale = 1.0,
  delamCutout = false
): THREE.BufferGeometry {
  const s = scale;
  const center = new THREE.Vector3(0, JC_Y * s, 0);

  // Horseshoe sweeps clockwise from 6:45 (posterior horn) through 9, 12, 3 to 5:15 (anterior horn)
  const startHour = 6.75;
  const endHour = 17.25; // 5:15 o'clock
  const startRad = (startHour / 12) * Math.PI * 2;
  const endRad = (endHour / 12) * Math.PI * 2;

  const uSegs = 60;
  const vSegs = 12;
  const rInner = R_LUNATE_INNER * s;
  const rOuter = (R_SOCKET - 0.004) * s;

  const evalShellPoint = (u: number, v: number, radius: number): THREE.Vector3 => {
    const ang = startRad + u * (endRad - startRad);
    // Smoothly round horn ends near u=0 and u=1
    const hornFade = Math.sin(Math.min(1, u * 7) * (Math.PI * 0.5)) *
      Math.sin(Math.min(1, (1 - u) * 7) * (Math.PI * 0.5));
    // Broadest over the 12 o'clock weight-bearing dome, narrower at anterior/posterior horns
    const domeFactor = 0.5 + 0.5 * Math.cos(ang); // 1 at 12 o'clock, 0 at 6 o'clock
    let maxPhi = (0.48 + 0.58 * domeFactor) * (0.42 + 0.58 * hornFade);
    let minPhi = 0.055;

    // Recess anterosuperior 12:30–3:00 dome cleanly when showing a lifted delamination carpet
    const normAng = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    if (delamCutout && normAng > 0.24 && normAng < 1.58) {
      const bell = Math.sin(((normAng - 0.24) / (1.58 - 0.24)) * Math.PI);
      minPhi += 0.36 * bell;
      maxPhi = Math.max(minPhi + 0.14, maxPhi);
    }

    const phi = minPhi + v * (maxPhi - minPhi);
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dir = new THREE.Vector3()
      .addScaledVector(CUP_SUP, Math.cos(ang) * cosPhi)
      .addScaledVector(CUP_ANT, Math.sin(ang) * cosPhi)
      .addScaledVector(CUP_AXIS, -sinPhi)
      .normalize();
    return center.clone().addScaledVector(dir, radius);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = vSegs + 1;

  // Front (articular, concave inner) face vertices: index 0..(uSegs+1)*(vSegs+1)-1
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const p = evalShellPoint(u, v, rInner);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }
  const backOffset = positions.length / 3;
  // Back (subchondral) face vertices
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const p = evalShellPoint(u, v, rOuter);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  // Verify articular face winding so normals point INWARD toward hip center JC (visible from socket face!)
  const sampleA = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const sampleB = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const sampleC = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
  const triN = new THREE.Vector3().subVectors(sampleB, sampleA).cross(new THREE.Vector3().subVectors(sampleC, sampleA));
  const inwardRef = center.clone().sub(sampleA);
  const flipFront = triN.dot(inwardRef) < 0;

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = a + 1;
      const c = (iu + 1) * stride + iv;
      const d = c + 1;
      if (!flipFront) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }

      // Back face has opposite winding (outward into subchondral bone)
      const ba = backOffset + a;
      const bb = backOffset + b;
      const bc = backOffset + c;
      const bd = backOffset + d;
      if (!flipFront) {
        indices.push(ba, bc, bb, bb, bc, bd);
      } else {
        indices.push(ba, bb, bc, bb, bd, bc);
      }
    }
  }

  // Stitch perimeter rims so the lunate horseshoe is a watertight solid thin shell
  const stitchEdge = (f0: number, f1: number, b0: number, b1: number) => {
    indices.push(f0, f1, b0, f1, b1, b0);
  };
  for (let iu = 0; iu < uSegs; iu++) {
    const fRim0 = iu * stride;
    const fRim1 = (iu + 1) * stride;
    stitchEdge(fRim1, fRim0, backOffset + fRim1, backOffset + fRim0);

    const fCot0 = iu * stride + vSegs;
    const fCot1 = (iu + 1) * stride + vSegs;
    stitchEdge(fCot0, fCot1, backOffset + fCot0, backOffset + fCot1);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    const fStart0 = iv;
    const fStart1 = iv + 1;
    stitchEdge(fStart0, fStart1, backOffset + fStart0, backOffset + fStart1);

    const fEnd0 = uSegs * stride + iv;
    const fEnd1 = uSegs * stride + iv + 1;
    stitchEdge(fEnd1, fEnd0, backOffset + fEnd1, backOffset + fEnd0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeps a sleek, textbook-proportioned triangular fibrocartilaginous acetabular labrum arc
 * (~4–5 mm real anatomical width, zero puffy donut!) seated 100% FLUSH on the osseous
 * acetabular rim with mathematically verified outward normals and smooth rounded end-caps.
 */
export function buildFlushAcetabularLabrumArc(
  startHour: number,
  endHour: number,
  scale = 1.0,
  thickScale = 1.0
): THREE.BufferGeometry {
  const s = scale;
  let startRad = hipClockHourToRad(startHour);
  let endRad = hipClockHourToRad(endHour);
  if (endRad <= startRad) endRad += Math.PI * 2;
  const span = endRad - startRad;
  const arcSteps = Math.max(16, Math.round((span / (Math.PI * 2)) * 84));

  // Sleek 10-point anatomical triangular fibrocartilage profile in (radialOut, axialOut):
  // Inner lip feathers onto lunate cartilage; free apex extends gently along +cupAxis to seal femoral head.
  const k = thickScale;
  const profile: Array<[number, number]> = [
    [-0.048 * k, -0.012 * k], // inner chondrolabral transition on lunate cartilage
    [-0.022 * k, 0.036 * k],  // concave articular slope hugging femoral head
    [0.008 * k, 0.072 * k],   // sleek rounded free suction-seal apex
    [0.036 * k, 0.056 * k],   // outer capsular lip
    [0.062 * k, 0.016 * k],   // outer capsular slope
    [0.068 * k, -0.028 * k],  // periosteal attachment on outer bony rim
    [0.044 * k, -0.056 * k],  // outer osseous rim seat
    [0.008 * k, -0.054 * k],  // subchondral seat
    [-0.026 * k, -0.038 * k], // inner subchondral seat
    [-0.046 * k, -0.022 * k], // inner cartilage junction
  ];
  const profCount = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= arcSteps; i++) {
    const f = i / arcSteps;
    const ang = startRad + f * span;
    const rim = acetabularRimPoint(ang, s, 1.015, 0.012);
    const radDir = acetabularRimRadialDir(ang);

    for (let p = 0; p < profCount; p++) {
      const [radOff, axOff] = profile[p];
      positions.push(
        rim.x + radDir.x * radOff * s + CUP_AXIS.x * axOff * s,
        rim.y + radDir.y * radOff * s + CUP_AXIS.y * axOff * s,
        rim.z + radDir.z * radOff * s + CUP_AXIS.z * axOff * s
      );
      uvs.push(f, p / profCount);
    }
  }

  // Verify outward winding against first quad normal
  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(positions[profCount * 3], positions[profCount * 3 + 1], positions[profCount * 3 + 2]);
  const testN = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const rim0 = acetabularRimPoint(startRad, s, 1.015, 0.012);
  const outRef = p0.clone().sub(rim0);
  const flip = testN.dot(outRef) < 0;

  for (let i = 0; i < arcSteps; i++) {
    for (let p = 0; p < profCount; p++) {
      const pNext = (p + 1) % profCount;
      const a = i * profCount + p;
      const b = i * profCount + pNext;
      const c = (i + 1) * profCount + p;
      const d = (i + 1) * profCount + pNext;
      if (!flip) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // Cap partial arcs cleanly
  if (span < Math.PI * 1.98) {
    const startCenterIdx = positions.length / 3;
    const sp = acetabularRimPoint(startRad, s, 1.015, 0.012);
    positions.push(sp.x, sp.y, sp.z);
    uvs.push(0, 0.5);
    for (let p = 0; p < profCount; p++) {
      const pNext = (p + 1) % profCount;
      if (!flip) indices.push(startCenterIdx, pNext, p);
      else indices.push(startCenterIdx, p, pNext);
    }

    const endRingStart = arcSteps * profCount;
    const endCenterIdx = positions.length / 3;
    const ep = acetabularRimPoint(endRad, s, 1.015, 0.012);
    positions.push(ep.x, ep.y, ep.z);
    uvs.push(1, 0.5);
    for (let p = 0; p < profCount; p++) {
      const pNext = (p + 1) % profCount;
      if (!flip) indices.push(endCenterIdx, endRingStart + p, endRingStart + pNext);
      else indices.push(endCenterIdx, endRingStart + pNext, endRingStart + p);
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
 * Builds the Transverse Acetabular Ligament (TAL) bridging cleanly across the
 * inferior 5:20–6:40 o'clock acetabular notch to complete the labral suction ring.
 */
export function buildTransverseAcetabularLigament(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const pAnt = acetabularRimPoint(hipClockHourToRad(5.32), s, 1.01, 0.006);
  const pMid = acetabularRimPoint(hipClockHourToRad(6.0), s, 0.96, -0.015);
  const pPost = acetabularRimPoint(hipClockHourToRad(6.68), s, 1.01, 0.006);
  const curve = new THREE.CatmullRomCurve3([pAnt, pMid, pPost]);
  const geo = new THREE.TubeGeometry(curve, 18, 0.040 * s, 12, false);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a museum-grade, watertight SDF-sculpted Right Proximal Femur with true
 * ~126° neck-shaft angle and ~12° anteversion:
 * - Spherical femoral head + medial-inferior fovea capitis depression
 * - Clean concave femoral neck (normal α ≈ 43°) OR prominent anterosuperior 1–2 o'clock
 *   Cam pistol-grip osseous bump (α > 68°) when `hasCamBump === true`
 * - Prominent superolateral Greater Trochanter & posteromedial Lesser Trochanter
 * - Smooth museum-trimmed proximal femoral diaphysis
 */
export function buildSculptedProximalFemur(
  scale = 1.0,
  hasCamBump = false
): THREE.BufferGeometry {
  const key = `${scale}_${hasCamBump ? 'cam' : 'norm'}`;
  const cached = proximalFemurCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const jcy = JC_Y * s;

  const femurSdf: SdfFn = (x, y, z) => {
    // 1. Spherical femoral head centered at Hip Joint Center (0, JC_Y, 0)
    const dHead = sdSphere(x, y, z, 0, jcy, 0, R_HEAD * s);

    // 2. Concave femoral neck descending laterally & slightly posteriorly (~126° neck-shaft, ~12° anteversion)
    const dNeck = sdTaperedCapsule(
      x, y, z,
      -0.12 * s, jcy - 0.08 * s, -0.02 * s,
      -0.78 * s, -0.38 * s, -0.14 * s,
      0.275 * s, 0.34 * s
    );

    // 3. Intertrochanteric bridge & proximal femoral shaft
    const dShaft = sdTaperedCapsule(
      x, y, z,
      -0.90 * s, -0.42 * s, -0.15 * s,
      -0.84 * s, -1.66 * s, -0.14 * s,
      0.345 * s, 0.265 * s
    );

    // 4. Greater Trochanter rising superolaterally with subtle posterior-medial overhang
    const dGtLower = sdTaperedCapsule(
      x, y, z,
      -0.92 * s, -0.42 * s, -0.16 * s,
      -1.02 * s, 0.16 * s, -0.22 * s,
      0.31 * s, 0.22 * s
    );
    const dGtTip = sdEllipsoid(
      x, y, z,
      -0.96 * s, 0.22 * s, -0.21 * s,
      0.22 * s, 0.21 * s, 0.24 * s
    );
    const dGreaterTroch = smin(dGtLower, dGtTip, 0.14 * s);

    // 5. Lesser Trochanter (posteromedial iliopsoas prominence below calcar)
    const dLesserTroch = sdTaperedCapsule(
      x, y, z,
      -0.76 * s, -0.76 * s, -0.18 * s,
      -0.46 * s, -0.84 * s, -0.32 * s,
      0.16 * s, 0.115 * s
    );

    // 6. Posterior intertrochanteric crest connecting GT to LT
    const dIntertrochCrest = sdTaperedCapsule(
      x, y, z,
      -0.96 * s, -0.04 * s, -0.32 * s,
      -0.62 * s, -0.78 * s, -0.30 * s,
      0.14 * s, 0.12 * s
    );

    let d = smin(dShaft, dGreaterTroch, 0.16 * s);
    d = smin(d, dLesserTroch, 0.12 * s);
    d = smin(d, dIntertrochCrest, 0.12 * s);
    d = smin(d, dNeck, 0.15 * s);
    d = smin(d, dHead, hasCamBump ? 0.12 * s : 0.095 * s);

    if (hasCamBump) {
      // Prominent anterosuperior 1–2 o'clock Cam "pistol-grip" osseous bump abolishing head-neck offset!
      const dCamMain = sdEllipsoid(
        x, y, z,
        -0.36 * s, jcy + 0.16 * s, 0.22 * s,
        0.31 * s, 0.24 * s, 0.26 * s
      );
      const dCamShoulder = sdTaperedCapsule(
        x, y, z,
        -0.24 * s, jcy + 0.22 * s, 0.18 * s,
        -0.60 * s, jcy - 0.04 * s, 0.14 * s,
        0.22 * s, 0.18 * s
      );
      const dCam = smin(dCamMain, dCamShoulder, 0.10 * s);
      d = smin(d, dCam, 0.11 * s);
    } else {
      // Crisp anatomical concave anterosuperior head-neck offset (normal alpha angle ~43°)
      const dConcavity = sdSphere(x, y, z, -0.52 * s, jcy + 0.34 * s, 0.28 * s, 0.24 * s);
      d = smax(d, -dConcavity, 0.09 * s);
    }

    // 7. Medial-inferior Fovea Capitis depression (ligamentum teres insertion!)
    const dFovea = sdSphere(x, y, z, 0.54 * s, jcy - 0.11 * s, -0.04 * s, 0.135 * s);
    d = smax(d, -dFovea, 0.042 * s);

    // 8. Smooth museum osteotomy trim at distal proximal shaft (y >= -1.48 * s)
    d = smax(d, -1.48 * s - y, 0.055 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    femurSdf,
    [-1.42 * s, -1.62 * s, -0.74 * s],
    [0.72 * s, 0.92 * s, 0.72 * s],
    56,
    68,
    48
  );
  proximalFemurCache.set(key, geo);
  return geo.clone();
}

/**
 * Builds the smooth glossy hyaline articular cartilage cap covering the spherical
 * femoral head (with an open fovea capitis window medially and optional superolateral
 * cutout for AVN subchondral collapse so cartilage never floats over the carved bed).
 */
export function buildFemoralHeadCartilageCap(
  scale = 1.0,
  cutoutAvnDome = false
): THREE.BufferGeometry {
  const s = scale;
  const hc = new THREE.Vector3(0, JC_Y * s, 0);
  const r = R_HEAD_CART * s;
  // Articular pole oriented medially, superiorly, and slightly anteriorly along neck axis
  const axis = new THREE.Vector3(0.76, 0.62, 0.16).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const t1 = new THREE.Vector3().crossVectors(up, axis).normalize();
  const t2 = new THREE.Vector3().crossVectors(axis, t1).normalize();

  const foveaDir = new THREE.Vector3(0.95, -0.20, -0.08).normalize();
  const avnDir = new THREE.Vector3(-0.24, 0.93, 0.24).normalize();

  const uSegs = 48;
  const vSegs = 22;
  const maxTheta = 1.84; // ~105° spherical head cap stopping crisply at the head-neck junction
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const theta = v * maxTheta;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const phi = u * Math.PI * 2;
      const dir = new THREE.Vector3()
        .addScaledVector(axis, cosT)
        .addScaledVector(t1, sinT * Math.cos(phi))
        .addScaledVector(t2, sinT * Math.sin(phi))
        .normalize();
      positions.push(hc.x + dir.x * r, hc.y + dir.y * r, hc.z + dir.z * r);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  // Verify outward winding away from hc
  const pA = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
  const pB = new THREE.Vector3(positions[(stride + 1) * 3], positions[(stride + 1) * 3 + 1], positions[(stride + 1) * 3 + 2]);
  const pC = new THREE.Vector3(positions[(2 * stride) * 3], positions[(2 * stride) * 3 + 1], positions[(2 * stride) * 3 + 2]);
  const testN = new THREE.Vector3().subVectors(pC, pA).cross(new THREE.Vector3().subVectors(pB, pA));
  const flip = testN.dot(pA.clone().sub(hc)) < 0;

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;

      const mx = (positions[a * 3] + positions[b * 3] + positions[c * 3] + positions[d * 3]) * 0.25 - hc.x;
      const my = (positions[a * 3 + 1] + positions[b * 3 + 1] + positions[c * 3 + 1] + positions[d * 3 + 1]) * 0.25 - hc.y;
      const mz = (positions[a * 3 + 2] + positions[b * 3 + 2] + positions[c * 3 + 2] + positions[d * 3 + 2]) * 0.25 - hc.z;
      const midDir = new THREE.Vector3(mx, my, mz).normalize();

      // Leave clean circular window at the fovea capitis
      if (midDir.dot(foveaDir) > 0.965) continue;
      // Leave clean dome window around carved AVN crescent collapse zone
      if (cutoutAvnDome && midDir.dot(avnDir) > 0.72) continue;

      if (!flip) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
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
 * Boolean-carves a real superolateral subchondral AVN crescentic collapse wedge
 * (Steinberg Stage III–IV) right out of the weight-bearing femoral head dome using
 * three-bvh-csg SUBTRACTION + INTERSECTION, exposing the deep necrotic trabecular bed!
 */
export function carveAvnCrescentWedge(
  femurGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostNecroticBed: THREE.BufferGeometry;
  wedgeCortical: THREE.BufferGeometry;
  wedgeBed: THREE.BufferGeometry;
  zoneCenter: THREE.Vector3;
} {
  const s = scale;
  const zoneCenter = new THREE.Vector3(-0.15 * s, (JC_Y + 0.50) * s, 0.12 * s);

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const femNorm = normalizeSimple(femurGeo);

  // Sculpted crescentic dome cutter targeting the superolateral weight-bearing subchondral cap
  const cutter = new THREE.IcosahedronGeometry(1, 3);
  const pos = cutter.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ripple = 1 + 0.03 * Math.sin(x * 8 + y * 6) * Math.cos(z * 7);
    // Slightly cupped crescentic under-surface for authentic subchondral fracture plane
    const cupLift = y < 0 ? 0.14 * (x * x + z * z) : 0;
    pos.setXYZ(
      i,
      x * 0.36 * s * ripple,
      (y * 0.25 + cupLift) * s * ripple,
      z * 0.33 * s * ripple
    );
  }
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.18, 0.12, 0.24)));
  cutter.translate(zoneCenter.x, zoneCenter.y, zoneCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.35);

  const bFem = new Brush(femNorm, matA);
  bFem.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bFem, bCut, SUBTRACTION);
  const wedgeRes = evaluator.evaluate(bFem, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const wedgeSplit = splitTwoGroups(wedgeRes.geometry);

  // Shade reactive hyperemic double-line rim around the subchondral AVN crater
  shadeBonePathologyZone(hostSplit.cortical, zoneCenter, 0.66 * s, '#b8424c', 0.80);
  shadeBonePathologyZone(wedgeSplit.cortical, zoneCenter, 0.58 * s, '#c85858', 0.62);

  hostRes.geometry.dispose();
  wedgeRes.geometry.dispose();
  femNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostNecroticBed: hostSplit.cancellous,
    wedgeCortical: wedgeSplit.cortical,
    wedgeBed: wedgeSplit.cancellous,
    zoneCenter,
  };
}

/**
 * Boolean-carves the anterosuperior 1–2 o'clock Cam "pistol-grip" osseous bump out of
 * the Cam proximal femur using three-bvh-csg SUBTRACTION + INTERSECTION, showing the
 * arthroscopic femoroplasty / osteochondroplasty resection plane restoring normal offset!
 */
export function carveCamBumpWedge(
  camFemurGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostResectionBed: THREE.BufferGeometry;
  wedgeCortical: THREE.BufferGeometry;
  wedgeBed: THREE.BufferGeometry;
  zoneCenter: THREE.Vector3;
} {
  const s = scale;
  const zoneCenter = new THREE.Vector3(-0.44 * s, (JC_Y + 0.24) * s, 0.30 * s);

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const femNorm = normalizeSimple(camFemurGeo);

  // Smooth ellipsoidal osteochondroplasty cutter restoring the concave head-neck offset
  const cutter = new THREE.IcosahedronGeometry(1, 3);
  const pos = cutter.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ripple = 1 + 0.028 * Math.sin(x * 7 + y * 8) * Math.cos(z * 6);
    pos.setXYZ(i, x * 0.33 * s * ripple, y * 0.26 * s * ripple, z * 0.28 * s * ripple);
  }
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.18, 0.34, -0.32)));
  cutter.translate(zoneCenter.x, zoneCenter.y, zoneCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.35);

  const bFem = new Brush(femNorm, matA);
  bFem.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bFem, bCut, SUBTRACTION);
  const wedgeRes = evaluator.evaluate(bFem, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const wedgeSplit = splitTwoGroups(wedgeRes.geometry);

  // Shade anterosuperior impingement sclerosis / herniation-pit hyperemia along head-neck junction
  shadeBonePathologyZone(hostSplit.cortical, zoneCenter, 0.64 * s, '#b8424c', 0.72);
  shadeBonePathologyZone(wedgeSplit.cortical, zoneCenter, 0.56 * s, '#c85058', 0.60);

  hostRes.geometry.dispose();
  wedgeRes.geometry.dispose();
  femNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostResectionBed: hostSplit.cancellous,
    wedgeCortical: wedgeSplit.cortical,
    wedgeBed: wedgeSplit.cancellous,
    zoneCenter,
  };
}

/**
 * Builds the anterosuperior/global Pincer acetabular overcoverage rim overhang
 * (LCEA > 40°) PLUS a discrete anterosuperior 2 o'clock Os Acetabuli rim stress fragment.
 */
export function buildPincerOverhangRim(scale = 1.0): {
  overhangRim: THREE.BufferGeometry;
  osAcetabuli: THREE.BufferGeometry;
} {
  const s = scale;
  // Prominent bony overcoverage crescent sweeping 10:30 to 3:30 o'clock along outer acetabular rim
  const startRad = hipClockHourToRad(10.5);
  const endRad = hipClockHourToRad(3.5) + Math.PI * 2;
  const span = endRad - startRad;
  const arcSteps = 44;

  // Tapered osseous rim overhang cross-section in (radialOut, axialOut)
  const profile: Array<[number, number]> = [
    [-0.012, 0.012],
    [0.014, 0.135],
    [0.056, 0.148],
    [0.098, 0.092],
    [0.106, 0.008],
    [0.072, -0.058],
    [0.018, -0.056],
    [-0.016, -0.026],
  ];
  const profCount = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= arcSteps; i++) {
    const f = i / arcSteps;
    const ang = startRad + f * span;
    // Taper smoothly at the 10:30 and 3:30 ends, thickest over 12:30–2:30 pincer overhang
    const taper = 0.35 + 0.65 * Math.sin(f * Math.PI);
    const rim = acetabularRimPoint(ang, s, 1.03, 0.02);
    const radDir = acetabularRimRadialDir(ang);

    for (let p = 0; p < profCount; p++) {
      const [ro, ao] = profile[p];
      positions.push(
        rim.x + radDir.x * ro * taper * s + CUP_AXIS.x * ao * taper * s,
        rim.y + radDir.y * ro * taper * s + CUP_AXIS.y * ao * taper * s,
        rim.z + radDir.z * ro * taper * s + CUP_AXIS.z * ao * taper * s
      );
      uvs.push(f, p / profCount);
    }
  }

  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(positions[profCount * 3], positions[profCount * 3 + 1], positions[profCount * 3 + 2]);
  const testN = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const rim0 = acetabularRimPoint(startRad, s, 1.03, 0.02);
  const rad0 = acetabularRimRadialDir(startRad);
  const centroid0 = rim0.clone().addScaledVector(rad0, 0.042 * 0.35 * s).addScaledVector(CUP_AXIS, 0.035 * 0.35 * s);
  const flip = testN.dot(p0.clone().sub(centroid0)) < 0;

  for (let i = 0; i < arcSteps; i++) {
    for (let p = 0; p < profCount; p++) {
      const pNext = (p + 1) % profCount;
      const a = i * profCount + p;
      const b = i * profCount + pNext;
      const c = (i + 1) * profCount + p;
      const d = (i + 1) * profCount + pNext;
      if (!flip) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }

  // Cap ends cleanly at profile centroids
  const startCenter = positions.length / 3;
  positions.push(centroid0.x, centroid0.y, centroid0.z);
  uvs.push(0, 0.5);
  for (let p = 0; p < profCount; p++) {
    const pNext = (p + 1) % profCount;
    if (!flip) indices.push(startCenter, pNext, p);
    else indices.push(startCenter, p, pNext);
  }
  const endRing = arcSteps * profCount;
  const endCenter = positions.length / 3;
  const ep = acetabularRimPoint(endRad, s, 1.03, 0.02);
  const radEnd = acetabularRimRadialDir(endRad);
  const centroidEnd = ep.clone().addScaledVector(radEnd, 0.042 * 0.35 * s).addScaledVector(CUP_AXIS, 0.035 * 0.35 * s);
  positions.push(centroidEnd.x, centroidEnd.y, centroidEnd.z);
  uvs.push(1, 0.5);
  for (let p = 0; p < profCount; p++) {
    const pNext = (p + 1) % profCount;
    if (!flip) indices.push(endCenter, endRing + p, endRing + pNext);
    else indices.push(endCenter, endRing + pNext, endRing + p);
  }

  const overhangRim = new THREE.BufferGeometry();
  overhangRim.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  overhangRim.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  overhangRim.setIndex(indices);
  overhangRim.computeVertexNormals();
  const rimPeak = acetabularRimPoint(hipClockHourToRad(1.5), s, 1.06, 0.08);
  shadeBonePathologyZone(overhangRim, rimPeak, 0.55 * s, '#c85058', 0.62);

  // Discrete anterosuperior 1:45 o'clock Os Acetabuli rim stress-fracture ossicle
  const osPos = acetabularRimPoint(hipClockHourToRad(1.8), s, 1.08, 0.14);
  const osAcetabuli = new THREE.IcosahedronGeometry(1, 3);
  const oPos = osAcetabuli.getAttribute('position');
  for (let i = 0; i < oPos.count; i++) {
    const x = oPos.getX(i);
    const y = oPos.getY(i);
    const z = oPos.getZ(i);
    const n = 1 + 0.06 * Math.sin(x * 6 + y * 8) * Math.cos(z * 7);
    oPos.setXYZ(i, x * 0.075 * s * n, y * 0.125 * s * n, z * 0.095 * s * n);
  }
  osAcetabuli.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.25, 0.35, -0.45)));
  osAcetabuli.translate(osPos.x, osPos.y, osPos.z);
  osAcetabuli.computeVertexNormals();
  shadeBonePathologyZone(osAcetabuli, osPos, 0.24 * s, '#c8424f', 0.58);

  return { overhangRim, osAcetabuli };
}

/**
 * Builds the delaminating anterosuperior 12:30–3:00 o'clock acetabular hyaline
 * cartilage "carpet" flap (outside-in Cam shear wave/carpet sign).
 */
export function buildChondralDelamCarpet(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const center = new THREE.Vector3(0, JC_Y * s, 0);
  const startRad = hipClockHourToRad(0.45); // ~12:30
  const endRad = hipClockHourToRad(3.0);    // 3:00
  const uSegs = 22;
  const vSegs = 10;
  const rInner = (R_LUNATE_INNER - 0.012) * s;
  const rOuter = (R_LUNATE_INNER + 0.012) * s;

  const evalFlap = (u: number, v: number, radius: number): THREE.Vector3 => {
    const ang = startRad + u * (endRad - startRad);
    const phi = 0.06 + v * 0.44;
    // Slight inward wave/buckling curl along the peripheral delaminated lip (v near 0)
    const buckle = (1 - v) * (1 - v) * Math.sin(u * Math.PI) * 0.042 * s;
    const radEff = radius - buckle;
    const dir = new THREE.Vector3()
      .addScaledVector(CUP_SUP, Math.cos(ang) * Math.cos(phi))
      .addScaledVector(CUP_ANT, Math.sin(ang) * Math.cos(phi))
      .addScaledVector(CUP_AXIS, -Math.sin(phi))
      .normalize();
    return center.clone().addScaledVector(dir, radEff);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const stride = vSegs + 1;

  for (let iu = 0; iu <= uSegs; iu++) {
    for (let iv = 0; iv <= vSegs; iv++) {
      const p = evalFlap(iu / uSegs, iv / vSegs, rInner);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSegs, iv / vSegs);
    }
  }
  const backOffset = positions.length / 3;
  for (let iu = 0; iu <= uSegs; iu++) {
    for (let iv = 0; iv <= vSegs; iv++) {
      const p = evalFlap(iu / uSegs, iv / vSegs, rOuter);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSegs, iv / vSegs);
    }
  }

  const sampleA = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const sampleB = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const sampleC = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
  const triN = new THREE.Vector3().subVectors(sampleB, sampleA).cross(new THREE.Vector3().subVectors(sampleC, sampleA));
  const flipFront = triN.dot(center.clone().sub(sampleA)) < 0;

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = a + 1;
      const c = (iu + 1) * stride + iv;
      const d = c + 1;
      if (!flipFront) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);

      const ba = backOffset + a;
      const bb = backOffset + b;
      const bc = backOffset + c;
      const bd = backOffset + d;
      if (!flipFront) indices.push(ba, bc, bb, bb, bc, bd);
      else indices.push(ba, bb, bc, bb, bd, bc);
    }
  }

  // Stitch carpet perimeter edges so flap has clean closed thickness
  for (let iu = 0; iu < uSegs; iu++) {
    const f0 = iu * stride;
    const f1 = (iu + 1) * stride;
    indices.push(f1, f0, backOffset + f1, f0, backOffset + f0, backOffset + f1);
    const d0 = iu * stride + vSegs;
    const d1 = (iu + 1) * stride + vSegs;
    indices.push(d0, d1, backOffset + d0, d1, backOffset + d1, backOffset + d0);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    indices.push(iv, iv + 1, backOffset + iv, iv + 1, backOffset + iv + 1, backOffset + iv);
    const e0 = uSegs * stride + iv;
    const e1 = e0 + 1;
    indices.push(e1, e0, backOffset + e1, e0, backOffset + e0, backOffset + e1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the intra-articular Ligamentum Teres bridging from the deep inferior
 * cotyloid fossa & transverse acetabular ligament to the medial femoral fovea capitis.
 * When `isTorn === true`, builds the frayed, lax/retracted torn acetabular stump
 * (paired with a separate foveal avulsion stump in `buildHipFaiPartSpecs`).
 */
export function buildLigamentumTeres(isTorn: boolean, scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const jcy = JC_Y * s;
  // Cotyloid floor origin (deep medial-inferior socket near TAL)
  const pCot = new THREE.Vector3(0, jcy, 0)
    .addScaledVector(CUP_AXIS, -0.55 * s)
    .addScaledVector(CUP_SUP, -0.24 * s);
  // Medial femoral head fovea capitis insertion
  const pFovea = new THREE.Vector3(0.50 * s, jcy - 0.11 * s, -0.04 * s);

  if (!isTorn) {
    const pMid1 = pCot.clone().lerp(pFovea, 0.36).add(new THREE.Vector3(-0.04 * s, -0.04 * s, 0.02 * s));
    const pMid2 = pCot.clone().lerp(pFovea, 0.72).add(new THREE.Vector3(-0.02 * s, -0.02 * s, 0.01 * s));
    const curve = new THREE.CatmullRomCurve3([pCot, pMid1, pMid2, pFovea]);
    const geo = new THREE.TubeGeometry(curve, 24, 0.048 * s, 14, false);
    geo.computeVertexNormals();
    return geo;
  }

  // Torn frayed acetabular stump retracting & buckling inside the cotyloid fossa
  const pMid = pCot.clone().lerp(pFovea, 0.35).add(new THREE.Vector3(-0.05 * s, -0.10 * s, 0.06 * s));
  const pFrayTip = pCot.clone().lerp(pFovea, 0.52).add(new THREE.Vector3(-0.12 * s, -0.18 * s, 0.10 * s));
  const curve = new THREE.CatmullRomCurve3([pCot, pMid, pFrayTip]);
  const geo = new THREE.TubeGeometry(curve, 22, 0.054 * s, 14, false);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const dTip = Math.hypot(x - pFrayTip.x, y - pFrayTip.y, z - pFrayTip.z);
    if (dTip < 0.14 * s) {
      const fray = (1 - dTip / (0.14 * s)) * 0.024 * s;
      pos.setXYZ(
        i,
        x + Math.sin(y * 38 + z * 31) * fray,
        y + Math.cos(x * 35) * fray,
        z + Math.sin(x * 29 + y * 41) * fray
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Small frayed foveal avulsion stump attached to the femoral head fovea capitis in Lig-Teres tear. */
function buildFovealAvulsionStump(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const jcy = JC_Y * s;
  const pFovea = new THREE.Vector3(0.50 * s, jcy - 0.11 * s, -0.04 * s);
  const pMid = new THREE.Vector3(0.42 * s, jcy - 0.18 * s, -0.08 * s);
  const pTip = new THREE.Vector3(0.32 * s, jcy - 0.25 * s, -0.12 * s);
  const curve = new THREE.CatmullRomCurve3([pFovea, pMid, pTip]);
  const geo = new THREE.TubeGeometry(curve, 16, 0.042 * s, 12, false);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an authentic multilocular anterosuperior Paralabral Ganglion Cyst
 * emerging directly from a 1:30–2:30 o'clock labral tear cleft along the outer
 * anterosuperior acetabular capsule using watertight SDF Surface Nets.
 */
export function buildParalabralCyst(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const neckPt = acetabularRimPoint(hipClockHourToRad(1.9), s, 1.06, 0.03);
  const radDir = acetabularRimRadialDir(hipClockHourToRad(1.9));
  const c1 = neckPt.clone().addScaledVector(radDir, 0.14 * s).addScaledVector(CUP_AXIS, 0.04 * s);
  const c2 = c1.clone().addScaledVector(radDir, 0.13 * s).addScaledVector(CUP_SUP, 0.07 * s).addScaledVector(CUP_ANT, 0.06 * s);
  const c3 = c1.clone().addScaledVector(radDir, 0.09 * s).addScaledVector(CUP_ANT, 0.14 * s).addScaledVector(CUP_AXIS, 0.05 * s);

  const cystSdf: SdfFn = (x, y, z) => {
    const dNeck = sdTaperedCapsule(
      x, y, z,
      neckPt.x, neckPt.y, neckPt.z,
      c1.x, c1.y, c1.z,
      0.045 * s, 0.095 * s
    );
    const dLobe1 = sdSphere(x, y, z, c1.x, c1.y, c1.z, 0.135 * s);
    const dLobe2 = sdEllipsoid(x, y, z, c2.x, c2.y, c2.z, 0.115 * s, 0.105 * s, 0.125 * s);
    const dLobe3 = sdSphere(x, y, z, c3.x, c3.y, c3.z, 0.095 * s);
    let d = smin(dNeck, dLobe1, 0.055 * s);
    d = smin(d, dLobe2, 0.065 * s);
    d = smin(d, dLobe3, 0.06 * s);
    return d;
  };

  const minX = Math.min(neckPt.x, c1.x, c2.x, c3.x) - 0.24 * s;
  const maxX = Math.max(neckPt.x, c1.x, c2.x, c3.x) + 0.24 * s;
  const minY = Math.min(neckPt.y, c1.y, c2.y, c3.y) - 0.24 * s;
  const maxY = Math.max(neckPt.y, c1.y, c2.y, c3.y) + 0.24 * s;
  const minZ = Math.min(neckPt.z, c1.z, c2.z, c3.z) - 0.24 * s;
  const maxZ = Math.max(neckPt.z, c1.z, c2.z, c3.z) + 0.24 * s;

  return extractSurfaceNets(cystSdf, [minX, minY, minZ], [maxX, maxY, maxZ], 32, 32, 32);
}

// ============================================================================
// Unified Scene-Descriptor Builder for All 8 Hip FAI & Labrum Fellowship Types
// ============================================================================

export function buildHipFaiPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.08;
  const specs: SculptedPartSpec[] = [];

  const isNormal = typeId === 'Normal';
  const isCam = typeId === 'Cam';
  const isPincer = typeId === 'Pincer';
  const isMixed = typeId === 'Mixed';
  const isLabralTear = typeId === 'Labral-Tear';
  const isChondralDelam = typeId === 'Chondral-Delam';
  const isLigTeres = typeId === 'Lig-Teres';
  const isAvn = typeId === 'AVN-Steinberg';

  const hasCamMorphology = isCam || isMixed || isChondralDelam;
  const ghostFemur = isLabralTear || isChondralDelam || isLigTeres;
  const ghostAcetabulum = isAvn;

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP: Acetabulum, Lunate Hyaline Cartilage, Labrum, TAL, Rim
  // --------------------------------------------------------------------------
  const acetGeo = buildSculptedAcetabulum(S);
  const anteroSupRim = acetabularRimPoint(hipClockHourToRad(1.75), S, 1.0, 0.0);
  const postInfRim = acetabularRimPoint(hipClockHourToRad(7.5), S, 0.96, -0.05);
  const cotyloidCenter = new THREE.Vector3(0, JC_Y * S, 0)
    .addScaledVector(CUP_AXIS, -0.52 * S)
    .addScaledVector(CUP_SUP, -0.14 * S);

  if (isCam || isMixed) {
    shadeBonePathologyZone(acetGeo, anteroSupRim, 0.44 * S, '#c04450', 0.72);
  } else if (isPincer) {
    shadeBonePathologyZone(acetGeo, anteroSupRim, 0.48 * S, '#c44a55', 0.78);
    // Subtle posteroinferior contrecoup wear characteristic of chronic Pincer leverage
    shadeBonePathologyZone(acetGeo, postInfRim, 0.36 * S, '#c97b5d', 0.48);
  } else if (isLabralTear) {
    shadeBonePathologyZone(acetGeo, anteroSupRim, 0.46 * S, '#c8424f', 0.80);
  } else if (isChondralDelam) {
    const domeDelamPt = new THREE.Vector3(0, JC_Y * S, 0)
      .addScaledVector(CUP_SUP, 0.38 * S)
      .addScaledVector(CUP_ANT, 0.34 * S)
      .addScaledVector(CUP_AXIS, -0.22 * S);
    shadeBonePathologyZone(acetGeo, domeDelamPt, 0.48 * S, '#c8424f', 0.84);
  } else if (isLigTeres) {
    shadeBonePathologyZone(acetGeo, cotyloidCenter, 0.40 * S, '#c8424f', 0.82);
  }

  specs.push({
    id: 'acetabulum',
    label: 'Acetabulum & Periacetabular Pelvis',
    corticalGeo: acetGeo,
    cancellousGeo: null,
    colorHex: ghostAcetabulum ? '#224278' : '#ede5d6',
    defaultColorHex: ghostAcetabulum ? '#224278' : '#ede5d6',
    isNeighbor: ghostAcetabulum,
    explodePos: [0.82, 0.08, 0],
    anatomicalGroup: 'primary',
  });

  if (!ghostAcetabulum) {
    // Horseshoe Lunate Hyaline Cartilage flush inside the acetabular dome
    specs.push({
      id: 'acetabular-lunate-cart',
      label: 'Horseshoe Lunate Cartilage',
      corticalGeo: buildAcetabularLunateCartilage(S, isChondralDelam),
      cancellousGeo: null,
      colorHex: '#bfd3de',
      defaultColorHex: '#bfd3de',
      explodePos: [0.68, 0.06, 0],
      anatomicalGroup: 'primary',
    });

    // Transverse Acetabular Ligament bridging the 6 o'clock inferior notch
    specs.push({
      id: 'transverse-acetabular-lig',
      label: 'Transverse Acetabular Ligament',
      corticalGeo: buildTransverseAcetabularLigament(S),
      cancellousGeo: null,
      colorHex: '#cbbda8',
      defaultColorHex: '#cbbda8',
      explodePos: [0.56, -0.04, 0],
      anatomicalGroup: 'primary',
    });

    // Flush 12-Hour Acetabular Labrum (horseshoe 6:40 -> 5:20 split into intact + active anterosuperior zone)
    const hasActiveAnteroSupLabrum = isLabralTear || isPincer || isMixed || isCam || isChondralDelam;
    if (hasActiveAnteroSupLabrum) {
      // Intact posterior + superior-posterior arc (6:40 -> 12:20) and inferior-anterior arc (3:05 -> 5:20)
      specs.push({
        id: 'labrum-intact-post',
        label: 'Intact Posterior-Superior Labrum',
        corticalGeo: buildFlushAcetabularLabrumArc(6.65, 12.35, S),
        cancellousGeo: null,
        colorHex: '#dfd3be',
        defaultColorHex: '#dfd3be',
        explodePos: [0.54, 0.04, -0.06],
        anatomicalGroup: 'primary',
      });
      specs.push({
        id: 'labrum-intact-antinf',
        label: 'Intact Anteroinferior Labrum',
        corticalGeo: buildFlushAcetabularLabrumArc(3.05, 5.35, S),
        cancellousGeo: null,
        colorHex: '#dfd3be',
        defaultColorHex: '#dfd3be',
        explodePos: [0.54, -0.04, 0.06],
        anatomicalGroup: 'primary',
      });

      const labrumDisp: [number, number, number] = isLabralTear
        ? [-0.30, 0.14, 0.36]
        : isPincer || isMixed
          ? [-0.14, 0.06, 0.18]
          : isChondralDelam
            ? [-0.16, 0.08, 0.22]
            : [-0.10, 0.05, 0.14];
      const labrumRot: [number, number, number] = isLabralTear
        ? [0.16, -0.26, 0.22]
        : [0.06, -0.12, 0.10];

      specs.push({
        id: 'labrum-anterosuperior',
        label: isLabralTear
          ? 'Torn Anterosuperior Labrum (12:30–3)'
          : isPincer || isMixed
            ? 'Crushed / Ossifying Labrum (12:30–3)'
            : 'Frayed Chondrolabral Junction (12:30–3)',
        corticalGeo: buildFlushAcetabularLabrumArc(0.35, 3.05, S, isLabralTear ? 1.08 : 1.04),
        cancellousGeo: null,
        colorHex: '#c84c57',
        defaultColorHex: '#c84c57',
        displacedPos: labrumDisp,
        displacedRot: labrumRot,
        explodePos: [0.22, 0.18, 0.42],
        pinSublabel: isLabralTear
          ? 'Detached 1–3 o’clock tear'
          : isPincer
            ? 'Rim crush & ossification'
            : undefined,
        isPathologyAccent: true,
        isCutoutFragment: isLabralTear || isPincer,
        anatomicalGroup: 'primary',
      });
    } else {
      specs.push({
        id: 'labrum-horseshoe',
        label: 'Intact Acetabular Labrum (6:30–5:30)',
        corticalGeo: buildFlushAcetabularLabrumArc(6.65, 17.35, S),
        cancellousGeo: null,
        colorHex: '#dfd3be',
        defaultColorHex: '#dfd3be',
        explodePos: [0.56, 0.04, 0],
        anatomicalGroup: 'primary',
      });
    }
  }

  // Pincer Overcoverage Rim & Os Acetabuli (Pincer & Mixed FAI)
  if (isPincer || isMixed) {
    const { overhangRim, osAcetabuli } = buildPincerOverhangRim(S);
    specs.push({
      id: 'pincer-overhang',
      label: 'Pincer Overcoverage Rim (LCEA > 40°)',
      corticalGeo: overhangRim,
      cancellousGeo: null,
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.26, 0.18, 0.28],
      displacedRot: [0.08, -0.18, 0.16],
      explodePos: [-0.36, 0.34, 0.44],
      pinSublabel: 'Acetabuloplasty rim trim',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    if (isPincer) {
      specs.push({
        id: 'os-acetabuli',
        label: 'Os Acetabuli Rim Stress Fragment',
        corticalGeo: osAcetabuli,
        cancellousGeo: null,
        colorHex: '#c84c57',
        defaultColorHex: '#ede5d6',
        displacedPos: [-0.34, 0.26, 0.42],
        displacedRot: [0.22, -0.24, 0.20],
        explodePos: [-0.48, 0.44, 0.58],
        pinSublabel: 'Rim stress ossicle',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'primary',
      });
    } else {
      osAcetabuli.dispose();
    }
  }

  // Paralabral Ganglion Cyst (Labral-Tear)
  if (isLabralTear) {
    specs.push({
      id: 'paralabral-cyst',
      label: 'Anterosuperior Paralabral Cyst',
      corticalGeo: buildParalabralCyst(S),
      cancellousGeo: null,
      colorHex: '#42b3d5',
      defaultColorHex: '#42b3d5',
      displacedPos: [-0.14, 0.14, 0.24],
      displacedScale: [1.14, 1.14, 1.14],
      explodePos: [0.16, 0.36, 0.56],
      pinSublabel: 'Multilocular ganglion cyst',
      isPathologyAccent: true,
      isCutoutFragment: true,
      opacity: 0.72,
      anatomicalGroup: 'primary',
    });
  }

  // Delaminating Anterosuperior Chondral "Carpet" Flap (Chondral-Delam)
  if (isChondralDelam) {
    specs.push({
      id: 'chondral-carpet',
      label: 'Delaminating Chondral Carpet Flap',
      corticalGeo: buildChondralDelamCarpet(S),
      cancellousGeo: null,
      colorHex: '#d45864',
      defaultColorHex: '#d45864',
      displacedPos: [-0.28, -0.14, 0.22],
      displacedRot: [0.24, -0.28, -0.32],
      explodePos: [0.14, -0.16, 0.44],
      pinSublabel: 'Wave / carpet sign (12:30–3)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  }

  // Ligamentum Teres (Normal intact band vs Lig-Teres frayed avulsion)
  if (isNormal || isLigTeres) {
    specs.push({
      id: 'ligamentum-teres',
      label: isLigTeres ? 'Torn Ligamentum Teres (Acetabular Stump)' : 'Intact Ligamentum Teres',
      corticalGeo: buildLigamentumTeres(isLigTeres, S),
      cancellousGeo: null,
      colorHex: isLigTeres ? '#c84c57' : '#8cb3a6',
      defaultColorHex: isLigTeres ? '#c84c57' : '#8cb3a6',
      displacedPos: isLigTeres ? [0.12, -0.16, 0.14] : [0, 0, 0],
      displacedRot: isLigTeres ? [0.18, 0.22, -0.26] : [0, 0, 0],
      explodePos: [0.24, -0.12, 0.14],
      pinSublabel: isLigTeres ? 'Frayed cotyloid stump' : undefined,
      isPathologyAccent: isLigTeres,
      isCutoutFragment: isLigTeres,
      anatomicalGroup: 'primary',
    });
  }

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP: Proximal Femur, Femoral Head Cartilage, Cam & AVN CSG
  // --------------------------------------------------------------------------
  const baseFemur = buildSculptedProximalFemur(S, hasCamMorphology);

  if (isCam || isMixed) {
    const carvedCam = carveCamBumpWedge(baseFemur, S);
    baseFemur.dispose();

    specs.push({
      id: 'femur-host',
      label: 'Proximal Femur (Osteochondroplasty Bed)',
      corticalGeo: carvedCam.hostCortical,
      cancellousGeo: carvedCam.hostResectionBed,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [-0.88, -0.10, 0],
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'cam-bump-wedge',
      label: 'Cam Anterosuperior Bump (α > 65°)',
      corticalGeo: carvedCam.wedgeCortical,
      cancellousGeo: carvedCam.wedgeBed,
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.30, 0.34, 0.44],
      displacedRot: [0.12, 0.26, -0.20],
      explodePos: [-1.18, 0.46, 0.56],
      pinSublabel: 'Cam pistol-grip cut-out',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'femur-cart',
      label: 'Femoral Head Articular Cartilage',
      corticalGeo: buildFemoralHeadCartilageCap(S, false),
      cancellousGeo: null,
      colorHex: '#c8dbe4',
      defaultColorHex: '#c8dbe4',
      explodePos: [-0.88, -0.10, 0],
      anatomicalGroup: 'secondary',
    });
  } else if (isAvn) {
    const carvedAvn = carveAvnCrescentWedge(baseFemur, S);
    baseFemur.dispose();

    specs.push({
      id: 'femur-host',
      label: 'Femoral Head (AVN Necrotic Trabecular Bed)',
      corticalGeo: carvedAvn.hostCortical,
      cancellousGeo: carvedAvn.hostNecroticBed,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [-0.68, -0.10, 0],
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'avn-crescent-wedge',
      label: 'Subchondral AVN Crescent Collapse Wedge',
      corticalGeo: carvedAvn.wedgeCortical,
      cancellousGeo: carvedAvn.wedgeBed,
      colorHex: '#c95b5b',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.24, 0.40, 0.18],
      displacedRot: [0.14, 0.12, 0.24],
      explodePos: [-0.88, 0.62, 0.28],
      pinSublabel: 'Steinberg III–IV crescent',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'femur-cart',
      label: 'Femoral Head Cartilage (Dome Defect)',
      corticalGeo: buildFemoralHeadCartilageCap(S, true),
      cancellousGeo: null,
      colorHex: '#c8dbe4',
      defaultColorHex: '#c8dbe4',
      explodePos: [-0.68, -0.10, 0],
      anatomicalGroup: 'secondary',
    });
  } else {
    if (isPincer) {
      // Subtle linear anterior femoral neck abutment indentation from chronic pincer levering
      shadeBonePathologyZone(
        baseFemur,
        new THREE.Vector3(-0.34 * S, (JC_Y + 0.10) * S, 0.24 * S),
        0.38 * S,
        '#c26e5c',
        0.52
      );
    }

    specs.push({
      id: 'femur-proximal',
      label: hasCamMorphology ? 'Proximal Femur (Cam Morphology)' : 'Proximal Femur',
      corticalGeo: baseFemur,
      cancellousGeo: null,
      colorHex: ghostFemur ? '#224278' : '#ede5d6',
      defaultColorHex: ghostFemur ? '#224278' : '#ede5d6',
      isNeighbor: ghostFemur,
      explodePos: [-0.88, -0.10, 0],
      anatomicalGroup: 'secondary',
    });

    if (!ghostFemur) {
      specs.push({
        id: 'femur-cart',
        label: 'Femoral Head Articular Cartilage',
        corticalGeo: buildFemoralHeadCartilageCap(S, false),
        cancellousGeo: null,
        colorHex: '#c8dbe4',
        defaultColorHex: '#c8dbe4',
        explodePos: [-0.88, -0.10, 0],
        anatomicalGroup: 'secondary',
      });
    }

    if (isLigTeres) {
      specs.push({
        id: 'lig-teres-foveal-stump',
        label: 'Foveal Avulsion Stump',
        corticalGeo: buildFovealAvulsionStump(S),
        cancellousGeo: null,
        colorHex: '#d87a58',
        defaultColorHex: '#d87a58',
        displacedPos: [-0.24, -0.06, -0.14],
        displacedRot: [-0.14, 0.22, 0.24],
        explodePos: [-0.66, -0.10, -0.18],
        pinSublabel: 'Fovea capitis avulsion',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'secondary',
      });
    }
  }

  return specs;
}

// ============================================================================
// Internal CSG Utilities
// ============================================================================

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
