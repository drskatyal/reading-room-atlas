import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import type { SculptedPartSpec } from './hipAnatomySculptor';
import { shadeBonePathologyZone } from './shoulderAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher (Pelvic Ring & Acetabulum 3D)
//
// Anatomical Coordinate Frame (Right-Handed Three.js):
//   -X = Patient Right (primary pathology / fracture / subluxation hemipelvis)
//   +X = Patient Left  (intact contralateral reference hemipelvis)
//   +Y = Superior / Cranial (iliac crests, sacral promontory)
//   -Y = Inferior / Caudal  (ischial tuberosities, inferior pubic rami)
//   +Z = Anterior / Ventral (pubic symphysis, ASIS, anterior acetabular wall)
//   -Z = Posterior / Dorsal (sacrum, PSIS, posterior acetabular wall & SI complex)
//
// Scale: PELVIS_MM_PER_UNIT = 56.0
//   Bi-iliac crest width ~4.1 units (~230 mm)
//   Pelvic inlet transverse diameter ~2.3 units (~129 mm)
//   Normal pubic symphysis gap ~0.11 units (~6 mm; < 10 mm)
//   Acetabular cup diameter ~0.88 units (~49 mm); femoral head ~0.77 units (~43 mm)
// ============================================================================

export const PELVIS_MM_PER_UNIT = 56.0;

type SdfFn = (x: number, y: number, z: number) => number;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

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
  const h = clamp((pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8), 0, 1);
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
          const step = clamp(f, -dx * 0.45, dx * 0.45);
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

/** Additive secondary pathology zone shading (preserves prior shadeBonePathologyZone colors). */
function blendAdditionalBoneZone(
  geo: THREE.BufferGeometry,
  zoneCenter: THREE.Vector3,
  zoneRadius: number,
  pathologyHex: string,
  strength = 0.76
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const existing = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (!existing) {
    shadeBonePathologyZone(geo, zoneCenter, zoneRadius, pathologyHex, strength);
    return;
  }
  const out = new Float32Array(existing.array as Float32Array);
  const pathCol = new THREE.Color(pathologyHex);
  const warmMid = new THREE.Color('#d89c86');
  const cur = new THREE.Color();
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - zoneCenter.x;
    const dy = pos.getY(i) - zoneCenter.y;
    const dz = pos.getZ(i) - zoneCenter.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const t = clamp(1 - dist / Math.max(zoneRadius, 0.01), 0, 1);
    const smooth = t * t * (3 - 2 * t) * strength;
    if (smooth <= 0.001) continue;

    cur.setRGB(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]);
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
// Anatomical Landmarks & Shared Constants (Right-Handed Three.js, s = 1.0)
// ============================================================================

const ACETABULUM_OUTER_LX = 1.44;
const ACETABULUM_OUTER_Y = -0.18;
const ACETABULUM_OUTER_Z = 0.10;

const ACETABULUM_CAVITY_LX = 1.66;
const ACETABULUM_CAVITY_Y = -0.32;
const ACETABULUM_CAVITY_Z = 0.22;
const ACETABULUM_CAVITY_R = 0.415;

// ============================================================================
// 1. Watertight SDF Sculpted Central Sacrum (S1–S5, Alae, Promontory, Foramina)
// ============================================================================

const sacrumCache = new Map<string, THREE.BufferGeometry>();

function buildSacrumGeometry(scale = 1.0): THREE.BufferGeometry {
  const key = `sacrum-${scale.toFixed(2)}`;
  const cached = sacrumCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sacrumSdf: SdfFn = (x, y, z) => {
    const ax = Math.abs(x);
    // Normalized craniocaudal coordinate: tY = 1 at S1 promontory (+1.06), 0 at S5/coccyx apex (-0.48)
    const tY = clamp((y - -0.48 * s) / (1.54 * s), 0, 1);

    // Classic curved anterior sacral concavity (promontory anterior, S3–S4 arched posteriorly, S5 hooks subtly forward)
    const zCurve = (-0.86 + 0.30 * tY - 0.18 * Math.sin(tY * Math.PI)) * s;
    // Shield-shaped width: wide S1 alae (+/- 0.85) tapering smoothly to narrow S5 apex (+/- 0.18)
    const halfWidth = (0.16 + 0.70 * Math.pow(tY, 0.78)) * s;
    // AP thickness thickest at S1 body/promontory, tapering cleanly toward S5
    const halfDepth = (0.11 + 0.14 * Math.pow(tY, 0.85)) * s;

    // 1. Curved triangular sacral shield
    const dxShield = (ax - halfWidth) * 0.92;
    const dzShield = (Math.abs(z - zCurve) - halfDepth) * 0.95;
    const dyShield = Math.max(y - 1.06 * s, -0.48 * s - y);
    let d = smax(smax(dxShield, dzShield, 0.12 * s), dyShield, 0.11 * s);

    // 2. Prominent S1 vertebral body & sacral promontory (superior-anterior oval lip)
    const dPromontory = sdEllipsoid(x, y, z, 0, 0.94 * s, -0.52 * s, 0.40 * s, 0.21 * s, 0.26 * s);
    d = smin(d, dPromontory, 0.14 * s);

    // 3. Bilateral stout Sacral Alae + Auricular SI Joint Buttresses (x = +/- 0.84)
    const dAla = sdTaperedCapsule(
      ax, y, z,
      0.34 * s, 0.88 * s, -0.58 * s,
      0.83 * s, 0.74 * s, -0.68 * s,
      0.21 * s, 0.19 * s
    );
    const dAuricularLower = sdTaperedCapsule(
      ax, y, z,
      0.82 * s, 0.82 * s, -0.68 * s,
      0.76 * s, 0.36 * s, -0.78 * s,
      0.16 * s, 0.14 * s
    );
    d = smin(d, smin(dAla, dAuricularLower, 0.10 * s), 0.11 * s);

    // 4. Dorsal Median Sacral Crest (fused spinous tubercles along posterior midline)
    const dCrest = sdTaperedCapsule(
      x * 1.4, y, z,
      0, 0.92 * s, -0.84 * s,
      0, -0.20 * s, -1.04 * s,
      0.11 * s, 0.075 * s
    ) / 1.4;
    d = smin(d, dCrest, 0.09 * s);

    // 5. Crisp lateral SI articular facet plane trimming so SI joint cleft stays uniform (~2-3 mm)
    const siWallX = (0.85 * s - 0.10 * s * (1 - smoothstep(0.28 * s, 0.92 * s, y)));
    d = smax(d, ax - siWallX, 0.045 * s);

    // 6. Subtle bilateral anterior sacral foramina dimples (S1–S4) for authentic anatomical relief
    const f1 = sdSphere(ax, y, z, 0.36 * s, 0.64 * s, -0.56 * s, 0.095 * s);
    const f2 = sdSphere(ax, y, z, 0.33 * s, 0.36 * s, -0.68 * s, 0.088 * s);
    const f3 = sdSphere(ax, y, z, 0.28 * s, 0.08 * s, -0.78 * s, 0.080 * s);
    const f4 = sdSphere(ax, y, z, 0.22 * s, -0.18 * s, -0.78 * s, 0.070 * s);
    const dForamina = Math.min(Math.min(f1, f2), Math.min(f3, f4));
    d = smax(d, -dForamina, 0.035 * s);

    return d;
  };

  const geo = extractSurfaceNets(
    sacrumSdf,
    [-1.22 * s, -0.82 * s, -1.48 * s],
    [1.22 * s, 1.48 * s, 0.08 * s],
    48,
    48,
    36
  );
  sacrumCache.set(key, geo);
  return geo.clone();
}

/**
 * Sleek oval-section tapered capsule for cortical pelvic rami:
 * Gently flattens the cross-section along Z (anteroposterior) relative to the segment midpoint
 * while staying 1-Lipschitz-safe so the pubic rami read as crisp cortical bone struts rather than
 * thick round cylinders, framing wider, cleaner obturator foramina.
 */
function sdOvalRamusCapsule(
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
  rb: number,
  zFlatten = 1.24
): number {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baLenSq = bax * bax + bay * bay + baz * baz;
  const h = clamp((pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8), 0, 1);
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = (paz - baz * h) * zFlatten;
  const r = ra + (rb - ra) * h;
  return (Math.hypot(dx, dy, dz) - r) / zFlatten;
}

// ============================================================================
// 2. Watertight SDF Sculpted Hemipelvis (Iliac Wing, Crest, ASIS/AIIS, Greater
//    Sciatic Notch, Deep Acetabulum, Superior & Inferior Pubic Rami, Obturator
//    Foramen, Ischial Spine & Tuberosity)
// ============================================================================

const hemipelvisCache = new Map<string, THREE.BufferGeometry>();

function hemipelvisSdf(
  x: number,
  y: number,
  z: number,
  sideSign: -1 | 1,
  s: number
): number {
  // Mirror cleanly into local positive-lateral coordinates (lx > 0 lateral, lx -> 0 symphysis)
  const lx = x * sideSign;

  // --- A. Curved Fan-Shaped Iliac Wing (Ala of Ilium) ---
  // u = 0 posteriorly (PSIS, z = -0.86) -> u = 1 anteriorly (ASIS, z = +0.58)
  const uRaw = (z - -0.86 * s) / (1.44 * s);
  const u = clamp(uRaw, 0, 1);
  // v = 0 at pelvic brim/acetabular dome (y = 0.16) -> v = 1 at iliac crest (y = 1.50)
  const v = clamp((y - 0.16 * s) / (1.34 * s), 0, 1);

  // Authentic 3D flared S-curve of the iliac blade & gracefully concave iliac fossa
  const lxBase = (0.94 + 0.52 * smoothstep(0.0, 0.92, u)) * s;
  const lxCrest = (0.94 + 1.04 * Math.sin(u * 2.15) - 0.08 * smoothstep(0.76, 1.0, u)) * s;
  const lxMid = lxBase * (1 - v) + lxCrest * v;

  // Upper arch = Iliac Crest (PSIS y=0.82 -> Peak Iliac Tubercle y=1.51 -> ASIS y=0.72)
  const yCrest = (0.82 * (1 - u) + 0.72 * u + 0.74 * Math.sin(Math.pow(u, 0.92) * Math.PI)) * s;
  // Lower border arches up at u~0.26 (greater sciatic notch) & drops at u~0.72 (acetabular dome)
  const yLower =
    (0.32 + 0.17 * Math.exp(-Math.pow((u - 0.24) / 0.18, 2)) - 0.22 * Math.exp(-Math.pow((u - 0.72) / 0.24, 2)) + 0.26 * smoothstep(0.84, 1.0, u)) *
    s;

  // Refined 1-Lipschitz scaled cortical blade thickness (~0.165 units full thickness -> watertight at 64x62x52)
  const dBladeSheet = (Math.abs(lx - lxMid) - 0.132 * s) / 1.60;
  const dBladeBounds = Math.max(
    y - yCrest,
    yLower - y,
    z - 0.58 * s,
    -0.88 * s - z
  );
  let dIlium = smax(dBladeSheet, dBladeBounds, 0.092 * s);

  // Graceful S-Swept Iliac Crest Lip from PSIS -> Iliac Tubercle -> ASIS
  const dCrestPost = sdTaperedCapsule(
    lx, y, z,
    0.95 * s, 0.82 * s, -0.86 * s,
    1.56 * s, 1.38 * s, -0.44 * s,
    0.112 * s, 0.118 * s
  );
  const dCrestMid = sdTaperedCapsule(
    lx, y, z,
    1.56 * s, 1.38 * s, -0.44 * s,
    1.96 * s, 1.47 * s, 0.04 * s,
    0.118 * s, 0.120 * s
  );
  const dCrestAnt = sdTaperedCapsule(
    lx, y, z,
    1.96 * s, 1.47 * s, 0.04 * s,
    1.80 * s, 0.72 * s, 0.56 * s,
    0.120 * s, 0.104 * s
  );
  const dCrest = smin(smin(dCrestPost, dCrestMid, 0.10 * s), dCrestAnt, 0.10 * s);
  dIlium = smin(dIlium, dCrest, 0.085 * s);

  // Crisp ASIS & AIIS anterior iliac spines with clean interspinous notch
  const dAsis = sdSphere(lx, y, z, 1.80 * s, 0.70 * s, 0.58 * s, 0.112 * s);
  const dAiis = sdTaperedCapsule(
    lx, y, z,
    1.48 * s, 0.24 * s, 0.26 * s,
    1.55 * s, 0.25 * s, 0.52 * s,
    0.132 * s, 0.096 * s
  );
  dIlium = smin(dIlium, dAsis, 0.065 * s);
  dIlium = smin(dIlium, dAiis, 0.075 * s);

  // Posterior Iliac SI Auricular Buttress (PSIS -> PIIS cradling the sacral ala)
  const dSiButtress = sdTaperedCapsule(
    lx, y, z,
    0.98 * s, 0.86 * s, -0.82 * s,
    0.97 * s, 0.36 * s, -0.78 * s,
    0.160 * s, 0.150 * s
  );
  // Arcuate Line (Iliopectineal Brim) curving from SI joint cleanly around the pelvic inlet
  const dArcuatePost = sdTaperedCapsule(
    lx, y, z,
    0.96 * s, 0.42 * s, -0.58 * s,
    1.28 * s, 0.14 * s, -0.04 * s,
    0.145 * s, 0.138 * s
  );
  const dArcuateAnt = sdTaperedCapsule(
    lx, y, z,
    1.28 * s, 0.14 * s, -0.04 * s,
    1.34 * s, -0.14 * s, 0.42 * s,
    0.138 * s, 0.125 * s
  );
  dIlium = smin(dIlium, dSiButtress, 0.09 * s);
  dIlium = smin(dIlium, smin(dArcuatePost, dArcuateAnt, 0.09 * s), 0.095 * s);

  // --- B. Deep Hemispherical Acetabulum (Anterior/Posterior Columns, Dome & Thick Sculpted Rim) ---
  const dAcetabOuter = sdSphere(
    lx, y, z,
    ACETABULUM_OUTER_LX * s,
    ACETABULUM_OUTER_Y * s,
    ACETABULUM_OUTER_Z * s,
    0.615 * s
  );
  const dAcetabDome = sdEllipsoid(
    lx, y, z,
    1.46 * s, 0.14 * s, 0.06 * s,
    0.35 * s, 0.31 * s, 0.37 * s
  );
  const dAcetabComplex = smin(dAcetabOuter, dAcetabDome, 0.12 * s);

  // --- C. Sleek Oval Superior & Inferior Pubic Rami, Pubic Body & Ischium (Wider Obturator Ring) ---
  const dSupRamus1 = sdOvalRamusCapsule(
    lx, y, z,
    1.34 * s, -0.14 * s, 0.44 * s,
    0.76 * s, -0.29 * s, 0.84 * s,
    0.114 * s, 0.090 * s,
    1.22
  );
  const dSupRamus2 = sdOvalRamusCapsule(
    lx, y, z,
    0.76 * s, -0.29 * s, 0.84 * s,
    0.19 * s, -0.44 * s, 0.99 * s,
    0.090 * s, 0.106 * s,
    1.24
  );
  const dPubicBody = sdEllipsoid(
    lx, y, z,
    0.165 * s, -0.58 * s, 0.98 * s,
    0.145 * s, 0.225 * s, 0.120 * s
  );
  const dInfRamus1 = sdOvalRamusCapsule(
    lx, y, z,
    0.19 * s, -0.74 * s, 0.94 * s,
    0.66 * s, -1.16 * s, 0.52 * s,
    0.094 * s, 0.086 * s,
    1.26
  );
  const dInfRamus2 = sdOvalRamusCapsule(
    lx, y, z,
    0.66 * s, -1.16 * s, 0.52 * s,
    1.16 * s, -1.26 * s, -0.06 * s,
    0.086 * s, 0.144 * s,
    1.20
  );

  // Stout Ischial Tuberosity + Posterior Ischial Column ascending to posterior acetabular wall
  const dIschialTub = sdEllipsoid(
    lx, y, z,
    1.19 * s, -1.22 * s, -0.14 * s,
    0.185 * s, 0.23 * s, 0.205 * s
  );
  const dPostColumn = sdTaperedCapsule(
    lx, y, z,
    1.22 * s, -1.10 * s, -0.16 * s,
    1.34 * s, -0.22 * s, -0.18 * s,
    0.162 * s, 0.188 * s
  );
  // Prominent Ischial Spine projecting posteromedially (separates greater & lesser sciatic notches)
  const dIschialSpine = sdTaperedCapsule(
    lx, y, z,
    1.24 * s, -0.48 * s, -0.24 * s,
    0.98 * s, -0.44 * s, -0.44 * s,
    0.102 * s, 0.064 * s
  );

  let dRing = smin(dSupRamus1, dSupRamus2, 0.065 * s);
  dRing = smin(dRing, dPubicBody, 0.070 * s);
  dRing = smin(dRing, smin(dInfRamus1, dInfRamus2, 0.065 * s), 0.070 * s);
  dRing = smin(dRing, dIschialTub, 0.09 * s);
  dRing = smin(dRing, dPostColumn, 0.095 * s);
  dRing = smin(dRing, dIschialSpine, 0.055 * s);

  let d = smin(dIlium, dAcetabComplex, 0.115 * s);
  d = smin(d, dRing, 0.10 * s);

  // --- D. Smooth Anatomic Carvings (Acetabular Socket, Greater Sciatic Notch, Symphyseal Face, SI Cleft) ---
  // 1. Deep Hemispherical Acetabular Socket + Cotyloid (Inferior Acetabular) Notch
  // Outward hemisphere-capped cylinder along socket normal (+0.76, -0.54, +0.36) meets the outer
  // acetabular shell perpendicularly instead of grazing at an acute angle -> 100% smooth, thick,
  // pinhole-free 360-degree acetabular rim on BOTH left & right hemipelves!
  const dSocket = sdTaperedCapsule(
    lx, y, z,
    ACETABULUM_CAVITY_LX * s,
    ACETABULUM_CAVITY_Y * s,
    ACETABULUM_CAVITY_Z * s,
    (ACETABULUM_CAVITY_LX + 0.76 * 0.52) * s,
    (ACETABULUM_CAVITY_Y - 0.54 * 0.52) * s,
    (ACETABULUM_CAVITY_Z + 0.36 * 0.52) * s,
    ACETABULUM_CAVITY_R * s,
    ACETABULUM_CAVITY_R * s
  );
  const dCotyloidNotch = sdTaperedCapsule(
    lx, y, z,
    1.60 * s, -0.60 * s, 0.24 * s,
    1.66 * s, -0.84 * s, 0.34 * s,
    0.115 * s, 0.115 * s
  );
  d = smax(d, -smin(dSocket, dCotyloidNotch, 0.055 * s), 0.058 * s);

  // 2. Crisp Greater Sciatic Notch arch below PIIS & behind posterior column
  const dSciaticNotch = sdEllipsoid(
    lx, y, z,
    1.04 * s, 0.02 * s, -0.62 * s,
    0.34 * s, 0.28 * s, 0.30 * s
  );
  d = smax(d, -dSciaticNotch, 0.048 * s);

  // 3. Flat Medial Pubic Symphyseal Facet sitting strictly at lx = 0.055 (leaving crisp 6 mm symphysis!)
  d = smax(d, 0.055 * s - lx, 0.028 * s);

  // 4. Smooth C1-continuous SI Joint Medial Margin: carve ONLY { lx < 0.875 && z < -0.35 && y > 0.18 }
  const dSiBox = smax(lx - 0.875 * s, smax(z - -0.35 * s, 0.18 * s - y, 0.05 * s), 0.04 * s);
  d = smax(d, -dSiBox, 0.032 * s);

  return d;
}

function buildHemipelvisGeometry(side: 'right' | 'left', scale = 1.0): THREE.BufferGeometry {
  const key = `hemipelvis-${side}-${scale.toFixed(2)}`;
  const cached = hemipelvisCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sideSign: -1 | 1 = side === 'right' ? -1 : 1;
  const minB: [number, number, number] =
    side === 'right'
      ? [-2.68 * s, -1.84 * s, -1.40 * s]
      : [-0.28 * s, -1.84 * s, -1.40 * s];
  const maxB: [number, number, number] =
    side === 'right'
      ? [0.28 * s, 2.02 * s, 1.50 * s]
      : [2.68 * s, 2.02 * s, 1.50 * s];

  const geo = extractSurfaceNets(
    (x, y, z) => hemipelvisSdf(x, y, z, sideSign, s),
    minB,
    maxB,
    64,
    62,
    52
  );
  hemipelvisCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 3. Pubic Symphysis Fibrocartilage Disc, Acetabular Lunate Cup, Translucent
//    Right Femoral Head Silhouette, & Pelvic Ring Ligament Complexes (SDF)
// ============================================================================

const softTissueCache = new Map<string, THREE.BufferGeometry>();

function buildPubicSymphysisDisc(
  mode: 'intact' | 'left-stump' | 'right-stump',
  scale = 1.0
): THREE.BufferGeometry {
  const key = `symphysis-${mode}-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sdf: SdfFn = (x, y, z) => {
    if (mode === 'intact') {
      return sdEllipsoid(x, y, z, 0, -0.58 * s, 0.98 * s, 0.072 * s, 0.205 * s, 0.118 * s);
    }
    const fray = 0.010 * s * Math.sin(y * 28 + z * 24);
    if (mode === 'left-stump') {
      const dHalf = sdEllipsoid(x, y, z, 0.044 * s, -0.58 * s, 0.98 * s, 0.048 * s, 0.195 * s, 0.114 * s);
      // Frayed medial tear surface facing the widened symphyseal gap
      return smax(dHalf, (0.008 * s + fray) - x, 0.014 * s);
    }
    const dHalf = sdEllipsoid(x, y, z, -0.044 * s, -0.58 * s, 0.98 * s, 0.048 * s, 0.195 * s, 0.114 * s);
    return smax(dHalf, x - (-0.008 * s + fray), 0.014 * s);
  };

  const geo = extractSurfaceNets(
    sdf,
    [-0.24 * s, -0.96 * s, 0.72 * s],
    [0.24 * s, -0.20 * s, 1.24 * s],
    24,
    30,
    26
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

/**
 * Conformal Horseshoe Lunate Articular Cup seated cleanly inside the Right Acetabulum.
 * Shows the anterior wall, weight-bearing dome, and posterior wall articular surface!
 */
function buildRightAcetabularLunateCup(posteriorDefect: boolean, scale = 1.0): THREE.BufferGeometry {
  const key = `acetab-cup-${posteriorDefect ? 'defect' : 'intact'}-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const cx = -ACETABULUM_CAVITY_LX * s;
  const cy = ACETABULUM_CAVITY_Y * s;
  const cz = ACETABULUM_CAVITY_Z * s;

  // Outward socket axis for right acetabulum (-X lateral, -Y inferior, +Z anterior)
  const axX = -0.76;
  const axY = -0.54;
  const axZ = 0.36;

  const sdf: SdfFn = (x, y, z) => {
    const rx = x - cx;
    const ry = y - cy;
    const rz = z - cz;
    const dist = Math.hypot(rx, ry, rz);
    // Crisp spherical articular shell seated flush on the r = 0.415 acetabular cavity wall
    const dShell = Math.abs(dist - 0.405 * s) - 0.032 * s;
    // Trim cleanly along the acetabular rim plane (hemisphere facing outward along ax)
    const proj = rx * axX + ry * axY + rz * axZ;
    const dRim = proj - 0.04 * s;
    // Carve central non-articular cotyloid fossa & inferior acetabular notch (authentic horseshoe!)
    const dFossa = sdEllipsoid(
      x, y, z,
      cx + 0.14 * s, cy - 0.18 * s, cz + 0.02 * s,
      0.26 * s, 0.25 * s, 0.22 * s
    );
    let d = smax(dShell, dRim, 0.025 * s);
    d = smax(d, -dFossa, 0.03 * s);
    if (posteriorDefect) {
      // Clear away the disrupted posterior wall cartilage bed so the CSG bone defect is unmistakable
      const dPostCut = -0.02 * s - z;
      d = smax(d, dPostCut, 0.025 * s);
    }
    return d;
  };

  const geo = extractSurfaceNets(
    sdf,
    [cx - 0.72 * s, cy - 0.72 * s, cz - 0.72 * s],
    [cx + 0.72 * s, cy + 0.72 * s, cz + 0.72 * s],
    38,
    38,
    38
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

/**
 * Refined Translucent Right Proximal Femur (`#e2dacb`, `opacity: 0.24`):
 * Clean spherical femoral head, slim anatomical neck (~128 deg), sculpted greater & lesser
 * trochanters, and sleek museum-beveled proximal shaft framing acetabular congruence vs
 * posterosuperior subluxation without murky bulk!
 */
function buildRightFemoralHeadSilhouette(scale = 1.0): THREE.BufferGeometry {
  const key = `femoral-head-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const cx = -ACETABULUM_CAVITY_LX * s;
  const cy = ACETABULUM_CAVITY_Y * s;
  const cz = ACETABULUM_CAVITY_Z * s;

  const sdf: SdfFn = (x, y, z) => {
    // Spherical femoral head (r = 0.365 -> clean ~2.8 mm physiological joint space inside 0.415 cup!)
    const dHead = sdSphere(x, y, z, cx, cy, cz, 0.365 * s);
    // Slim anatomical femoral neck descending inferolaterally at ~128 deg neck-shaft angle
    const dNeck = sdTaperedCapsule(
      x, y, z,
      cx - 0.16 * s, cy - 0.12 * s, cz - 0.02 * s,
      cx - 0.58 * s, cy - 0.54 * s, cz - 0.09 * s,
      0.165 * s, 0.185 * s
    );
    // Refined greater trochanter apex + subtle posteromedial lesser trochanter
    const dGreaterTroch = sdEllipsoid(
      x, y, z,
      cx - 0.67 * s, cy - 0.38 * s, cz - 0.13 * s,
      0.165 * s, 0.22 * s, 0.16 * s
    );
    const dLesserTroch = sdSphere(
      x, y, z,
      cx - 0.44 * s, cy - 0.74 * s, cz - 0.14 * s,
      0.105 * s
    );
    // Sleek tapering proximal diaphysis with clean horizontal museum osteotomy bevel
    const dShaft = sdTaperedCapsule(
      x, y, z,
      cx - 0.60 * s, cy - 0.52 * s, cz - 0.09 * s,
      cx - 0.62 * s, cy - 1.04 * s, cz - 0.07 * s,
      0.185 * s, 0.155 * s
    );
    let d = smin(dHead, dNeck, 0.08 * s);
    d = smin(d, dGreaterTroch, 0.09 * s);
    d = smin(d, dLesserTroch, 0.065 * s);
    d = smin(d, dShaft, 0.085 * s);
    d = smax(d, (-1.18 * s - y), 0.036 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    sdf,
    [cx - 1.24 * s, -1.52 * s, cz - 0.74 * s],
    [cx + 0.68 * s, cy + 0.68 * s, cz + 0.68 * s],
    38,
    40,
    34
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

/**
 * Watertight organic SDF ligament bands (Anterior SI, Posterior SI, Sacrospinous, Sacrotuberous).
 * Supports continuous intact ribbons OR cleanly separated sacral vs iliac/ischial torn stumps
 * so ruptured crimson stumps pull visibly apart across widened APC-II/III & Vertical Shear gaps!
 */
function buildPelvicLigamentBand(
  kind: 'ant-si' | 'post-si' | 'sacrospinous' | 'sacrotuberous',
  side: 'right' | 'left',
  mode: 'intact' | 'sacral-stump' | 'iliac-stump',
  scale = 1.0
): THREE.BufferGeometry {
  const key = `lig-${kind}-${side}-${mode}-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sx = side === 'right' ? -1 : 1;

  let a1: [number, number, number];
  let b1: [number, number, number];
  let a2: [number, number, number];
  let b2: [number, number, number];
  let radius: number;

  if (kind === 'ant-si') {
    // Broad anterior sacroiliac ligament bands spanning anterior sacral ala to anterior ilium
    a1 = [sx * 0.62 * s, 0.80 * s, -0.52 * s];
    b1 = [sx * 1.12 * s, 0.78 * s, -0.54 * s];
    a2 = [sx * 0.60 * s, 0.50 * s, -0.58 * s];
    b2 = [sx * 1.10 * s, 0.46 * s, -0.58 * s];
    radius = 0.080 * s;
  } else if (kind === 'post-si') {
    // Thick interosseous / posterior sacroiliac ligament complex (primary APC-II posterior hinge!)
    a1 = [sx * 0.50 * s, 0.84 * s, -0.88 * s];
    b1 = [sx * 1.08 * s, 0.86 * s, -0.88 * s];
    a2 = [sx * 0.48 * s, 0.52 * s, -0.92 * s];
    b2 = [sx * 1.06 * s, 0.48 * s, -0.88 * s];
    radius = 0.094 * s;
  } else if (kind === 'sacrospinous') {
    // Sacrospinous ligament: lateral lower sacrum -> ischial spine (resists external rotation!)
    a1 = [sx * 0.46 * s, -0.14 * s, -0.80 * s];
    b1 = [sx * 1.00 * s, -0.44 * s, -0.44 * s];
    a2 = [sx * 0.42 * s, -0.26 * s, -0.78 * s];
    b2 = [sx * 1.00 * s, -0.45 * s, -0.44 * s];
    radius = 0.062 * s;
  } else {
    // Sacrotuberous ligament: PIIS & lateral sacrum -> ischial tuberosity (resists vertical shear!)
    a1 = [sx * 0.58 * s, 0.14 * s, -0.86 * s];
    b1 = [sx * 1.16 * s, -1.12 * s, -0.20 * s];
    a2 = [sx * 0.44 * s, -0.18 * s, -0.84 * s];
    b2 = [sx * 1.15 * s, -1.14 * s, -0.18 * s];
    radius = 0.068 * s;
  }

  const lerp3 = (
    p0: [number, number, number],
    p1: [number, number, number],
    t: number
  ): [number, number, number] => [
    p0[0] + (p1[0] - p0[0]) * t,
    p0[1] + (p1[1] - p0[1]) * t,
    p0[2] + (p1[2] - p0[2]) * t,
  ];

  let pA1 = a1;
  let pB1 = b1;
  let pA2 = a2;
  let pB2 = b2;
  let rStart = radius;
  let rEnd = radius * 0.92;

  if (mode === 'sacral-stump') {
    pB1 = lerp3(a1, b1, 0.44);
    pB2 = lerp3(a2, b2, 0.44);
    rStart = radius * 1.05;
    rEnd = radius * 0.82;
  } else if (mode === 'iliac-stump') {
    pA1 = lerp3(a1, b1, 0.56);
    pA2 = lerp3(a2, b2, 0.56);
    rStart = radius * 0.82;
    rEnd = radius * 1.05;
  }

  const sdf: SdfFn = (x, y, z) => {
    const d1 = sdTaperedCapsule(x, y, z, pA1[0], pA1[1], pA1[2], pB1[0], pB1[1], pB1[2], rStart, rEnd);
    const d2 = sdTaperedCapsule(x, y, z, pA2[0], pA2[1], pA2[2], pB2[0], pB2[1], pB2[2], rStart * 0.96, rEnd * 0.94);
    let d = smin(d1, d2, 0.065 * s);
    if (mode !== 'intact') {
      d += 0.011 * s * Math.sin(x * 34 + y * 28 + z * 26);
    }
    return d;
  };

  const pad = radius * 3.6;
  const xs = [pA1[0], pB1[0], pA2[0], pB2[0]];
  const ys = [pA1[1], pB1[1], pA2[1], pB2[1]];
  const zs = [pA1[2], pB1[2], pA2[2], pB2[2]];
  const minB: [number, number, number] = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.min(...zs) - pad];
  const maxB: [number, number, number] = [Math.max(...xs) + pad, Math.max(...ys) + pad, Math.max(...zs) + pad];

  const geo = extractSurfaceNets(sdf, minB, maxB, 22, 24, 22);
  softTissueCache.set(key, geo);
  return geo.clone();
}

/** Organic anterior right sacral ala crush / impaction cortical buckle accent for LC-I. */
function buildSacralAlaImpactionAccent(scale = 1.0): THREE.BufferGeometry {
  const key = `sacral-impaction-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sdf: SdfFn = (x, y, z) => {
    const dUpper = sdTaperedCapsule(
      x, y, z,
      -0.66 * s, 0.90 * s, -0.52 * s,
      -0.60 * s, 0.40 * s, -0.62 * s,
      0.095 * s, 0.082 * s
    );
    const dBuckle = sdEllipsoid(x, y, z, -0.68 * s, 0.68 * s, -0.53 * s, 0.125 * s, 0.26 * s, 0.105 * s);
    return smin(dUpper, dBuckle, 0.06 * s) + 0.009 * s * Math.sin(y * 28 + z * 22);
  };

  const geo = extractSurfaceNets(
    sdf,
    [-1.00 * s, 0.14 * s, -0.92 * s],
    [-0.32 * s, 1.18 * s, -0.24 * s],
    24,
    30,
    22
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 4. Real three-bvh-csg Surgical Fracture Engines
//    - LC-I: Ipsilateral Horizontal Superior & Inferior Pubic Rami Fractures
//    - LC-II: Posterior Iliac Wing Crescent Fracture (+ Pubic Rami Fractures)
//    - Acetabular-Post-Wall: Letournel Crescentic Posterior Acetabular Wall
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

function normalizeForCsg(source: THREE.BufferGeometry): THREE.BufferGeometry {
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
  if (cancellous.getAttribute('position')?.count) ensureTriplanarUvSimple(cancellous, 1.32);
  return { cortical, cancellous };
}

interface CsgSplitPair {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry | null;
  fragCortical: THREE.BufferGeometry;
  fragCancellous: THREE.BufferGeometry | null;
}

const csgPairCache = new Map<string, CsgSplitPair>();

function cloneCsgPair(pair: CsgSplitPair): CsgSplitPair {
  return {
    hostCortical: pair.hostCortical.clone(),
    hostCancellous: pair.hostCancellous ? pair.hostCancellous.clone() : null,
    fragCortical: pair.fragCortical.clone(),
    fragCancellous: pair.fragCancellous ? pair.fragCancellous.clone() : null,
  };
}

function runDualCsgSplit(
  hostSource: THREE.BufferGeometry,
  cutterSource: THREE.BufferGeometry
): CsgSplitPair | null {
  const boneGeo = normalizeForCsg(hostSource);
  const normCutter = normalizeForCsg(cutterSource);
  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = true;

    const bHost = new Brush(boneGeo, matA);
    const bCut = new Brush(normCutter, matB);
    bHost.updateMatrixWorld();
    bCut.updateMatrixWorld();

    const hostRes = evaluator.evaluate(bHost, bCut, SUBTRACTION);
    const fragRes = evaluator.evaluate(bHost, bCut, INTERSECTION);

    const hostSplit = splitTwoGroups(hostRes.geometry);
    const fragSplit = splitTwoGroups(fragRes.geometry);

    hostRes.geometry.dispose();
    fragRes.geometry.dispose();
    boneGeo.dispose();
    normCutter.dispose();
    matA.dispose();
    matB.dispose();

    const hostCount = hostSplit.cortical.getAttribute('position')?.count ?? 0;
    const fragCount = fragSplit.cortical.getAttribute('position')?.count ?? 0;
    if (hostCount < 24 || fragCount < 24) {
      hostSplit.cortical.dispose();
      hostSplit.cancellous.dispose();
      fragSplit.cortical.dispose();
      fragSplit.cancellous.dispose();
      return null;
    }

    return {
      hostCortical: hostSplit.cortical,
      hostCancellous: hostSplit.cancellous.getAttribute('position')?.count ? hostSplit.cancellous : null,
      fragCortical: fragSplit.cortical,
      fragCancellous: fragSplit.cancellous.getAttribute('position')?.count ? fragSplit.cancellous : null,
    };
  } catch {
    boneGeo.dispose();
    normCutter.dispose();
    matA.dispose();
    matB.dispose();
    return null;
  }
}

/**
 * Real three-bvh-csg Ipsilateral Superior & Inferior Pubic Rami Fractures (LC-I & LC-II):
 * Slices cleanly across BOTH right superior & inferior pubic rami, separating the medial
 * pubic body + medial rami struts to demonstrate medial overriding displacement!
 */
function carveRightPubicRamiFracture(scale = 1.0): CsgSplitPair {
  const key = `csg-pubic-rami-${scale.toFixed(2)}`;
  const cached = csgPairCache.get(key);
  if (cached) return cloneCsgPair(cached);

  const s = scale;
  const hostGeo = buildHemipelvisGeometry('right', s);

  const cutterSdf: SdfFn = (x, y, z) => {
    const ripple = 0.014 * s * Math.sin(y * 16 + z * 14);
    // Oblique fracture plane crossing mid-superior ramus (x=-0.65) & mid-inferior ramus (x=-0.77)
    const xCut = -0.71 * s + (y + 0.72 * s) * 0.14 + ripple;
    const dLeft = xCut - x;
    const dRight = x - 0.14 * s;
    const dBot = -1.42 * s - y;
    const dTop = y - -0.04 * s;
    const dBack = 0.18 * s - z;
    const dFront = z - 1.32 * s;
    return Math.max(dLeft, dRight, dBot, dTop, dBack, dFront);
  };

  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-1.24 * s, -1.84 * s, -0.22 * s],
    [0.56 * s, 0.38 * s, 1.72 * s],
    28,
    30,
    28
  );

  const split = runDualCsgSplit(hostGeo, cutterGeo);
  cutterGeo.dispose();

  if (split) {
    hostGeo.dispose();
    // High-contrast crimson cortical fracture-rim shading along BOTH superior & inferior pubic ramus margins
    shadeBonePathologyZone(split.hostCortical, new THREE.Vector3(-0.68 * s, -0.30 * s, 0.84 * s), 0.36 * s, '#dc4646', 0.85);
    blendAdditionalBoneZone(split.hostCortical, new THREE.Vector3(-0.75 * s, -1.14 * s, 0.48 * s), 0.36 * s, '#dc4646', 0.85);
    shadeBonePathologyZone(split.fragCortical, new THREE.Vector3(-0.62 * s, -0.32 * s, 0.86 * s), 0.34 * s, '#dc4646', 0.82);
    blendAdditionalBoneZone(split.fragCortical, new THREE.Vector3(-0.68 * s, -1.12 * s, 0.52 * s), 0.34 * s, '#dc4646', 0.82);
    csgPairCache.set(key, split);
    return cloneCsgPair(split);
  }

  // Watertight SDF fallback if CSG throws
  const fallbackFrag = extractSurfaceNets(
    (x, y, z) => sdEllipsoid(x, y, z, -0.40 * s, -0.68 * s, 0.88 * s, 0.34 * s, 0.42 * s, 0.24 * s),
    [-0.96 * s, -1.36 * s, 0.44 * s],
    [0.16 * s, -0.02 * s, 1.32 * s],
    22,
    24,
    20
  );
  const fallback: CsgSplitPair = {
    hostCortical: hostGeo,
    hostCancellous: null,
    fragCortical: fallbackFrag,
    fragCancellous: null,
  };
  csgPairCache.set(key, fallback);
  return cloneCsgPair(fallback);
}

interface Lc2CsgBundle {
  anteriorCortical: THREE.BufferGeometry;
  anteriorCancellous: THREE.BufferGeometry | null;
  crescentCortical: THREE.BufferGeometry;
  crescentCancellous: THREE.BufferGeometry | null;
  ramiCortical: THREE.BufferGeometry;
  ramiCancellous: THREE.BufferGeometry | null;
}

const lc2Cache = new Map<string, Lc2CsgBundle>();

/**
 * Real three-bvh-csg LC-II Posterior Iliac Wing Crescent Fracture + Pubic Rami Fractures:
 * Carves the classic posterior iliac crescent fragment (staying tethered to the sacrum via
 * intact posterior SI ligaments) while the anterior right hemipelvis rotates internally!
 */
function carveLc2CrescentAndRami(scale = 1.0): Lc2CsgBundle {
  const key = `csg-lc2-${scale.toFixed(2)}`;
  const cached = lc2Cache.get(key);
  if (cached) {
    return {
      anteriorCortical: cached.anteriorCortical.clone(),
      anteriorCancellous: cached.anteriorCancellous ? cached.anteriorCancellous.clone() : null,
      crescentCortical: cached.crescentCortical.clone(),
      crescentCancellous: cached.crescentCancellous ? cached.crescentCancellous.clone() : null,
      ramiCortical: cached.ramiCortical.clone(),
      ramiCancellous: cached.ramiCancellous ? cached.ramiCancellous.clone() : null,
    };
  }

  const s = scale;
  // Step 1: Carve the ipsilateral pubic rami fractures first
  const ramiSplit = carveRightPubicRamiFracture(s);

  // Step 2: Carve the oblique posterior iliac wing crescent fracture exiting into greater sciatic notch
  const crescentCutterSdf: SdfFn = (x, y, z) => {
    const ripple = 0.015 * s * Math.sin(y * 14 + x * 12);
    // Crescent plane sweeps obliquely from posterior iliac crest (z~-0.44, x~-1.36) down to greater sciatic notch
    const zCut = -0.46 * s + (x + 1.16 * s) * 0.30 + (y - 0.72 * s) * 0.09 + ripple;
    const dFront = z - zCut;
    const dBack = -1.24 * s - z;
    const dLat = -1.54 * s - x;
    const dMed = x - -0.72 * s;
    const dBot = 0.14 * s - y;
    const dTop = y - 1.76 * s;
    return Math.max(dFront, dBack, dLat, dMed, dBot, dTop);
  };

  const cutterGeo = extractSurfaceNets(
    crescentCutterSdf,
    [-1.98 * s, -0.34 * s, -1.68 * s],
    [-0.28 * s, 2.24 * s, 0.08 * s],
    28,
    30,
    26
  );

  const crescentSplit = runDualCsgSplit(ramiSplit.hostCortical, cutterGeo);
  cutterGeo.dispose();

  if (crescentSplit) {
    ramiSplit.hostCortical.dispose();
    // High-contrast crimson fracture-rim shading along the oblique iliac crescent & both pubic rami
    shadeBonePathologyZone(crescentSplit.hostCortical, new THREE.Vector3(-1.28 * s, 0.80 * s, -0.48 * s), 0.52 * s, '#dc4646', 0.85);
    blendAdditionalBoneZone(crescentSplit.hostCortical, new THREE.Vector3(-1.12 * s, 0.36 * s, -0.54 * s), 0.38 * s, '#dc4646', 0.85);
    blendAdditionalBoneZone(crescentSplit.hostCortical, new THREE.Vector3(-0.68 * s, -0.30 * s, 0.84 * s), 0.36 * s, '#dc4646', 0.85);
    blendAdditionalBoneZone(crescentSplit.hostCortical, new THREE.Vector3(-0.75 * s, -1.14 * s, 0.48 * s), 0.36 * s, '#dc4646', 0.85);
    shadeBonePathologyZone(crescentSplit.fragCortical, new THREE.Vector3(-1.18 * s, 0.74 * s, -0.56 * s), 0.48 * s, '#dc4646', 0.85);

    const bundle: Lc2CsgBundle = {
      anteriorCortical: crescentSplit.hostCortical,
      anteriorCancellous: crescentSplit.hostCancellous ?? ramiSplit.hostCancellous,
      crescentCortical: crescentSplit.fragCortical,
      crescentCancellous: crescentSplit.fragCancellous,
      ramiCortical: ramiSplit.fragCortical,
      ramiCancellous: ramiSplit.fragCancellous,
    };
    if (crescentSplit.hostCancellous && ramiSplit.hostCancellous) {
      ramiSplit.hostCancellous.dispose();
    }
    lc2Cache.set(key, bundle);
    return {
      anteriorCortical: bundle.anteriorCortical.clone(),
      anteriorCancellous: bundle.anteriorCancellous ? bundle.anteriorCancellous.clone() : null,
      crescentCortical: bundle.crescentCortical.clone(),
      crescentCancellous: bundle.crescentCancellous ? bundle.crescentCancellous.clone() : null,
      ramiCortical: bundle.ramiCortical.clone(),
      ramiCancellous: bundle.ramiCancellous ? bundle.ramiCancellous.clone() : null,
    };
  }

  const fallbackCrescent = extractSurfaceNets(
    (x, y, z) => sdEllipsoid(x, y, z, -1.04 * s, 0.74 * s, -0.76 * s, 0.22 * s, 0.44 * s, 0.24 * s),
    [-1.48 * s, 0.08 * s, -1.20 * s],
    [-0.60 * s, 1.40 * s, -0.32 * s],
    22,
    26,
    22
  );
  const fallback: Lc2CsgBundle = {
    anteriorCortical: ramiSplit.hostCortical,
    anteriorCancellous: ramiSplit.hostCancellous,
    crescentCortical: fallbackCrescent,
    crescentCancellous: null,
    ramiCortical: ramiSplit.fragCortical,
    ramiCancellous: ramiSplit.fragCancellous,
  };
  lc2Cache.set(key, fallback);
  return {
    anteriorCortical: fallback.anteriorCortical.clone(),
    anteriorCancellous: fallback.anteriorCancellous ? fallback.anteriorCancellous.clone() : null,
    crescentCortical: fallback.crescentCortical.clone(),
    crescentCancellous: null,
    ramiCortical: fallback.ramiCortical.clone(),
    ramiCancellous: fallback.ramiCancellous ? fallback.ramiCancellous.clone() : null,
  };
}

/**
 * Real three-bvh-csg Letournel Elementary Posterior Wall Acetabular Fracture:
 * Carves a dramatic crescentic posterior acetabular wall fragment (~45% of posterior wall & rim)
 * cleanly out of the watertight right hemipelvis, exposing a real crimson-rimmed concave
 * cancellous fracture bed!
 */
function carveAcetabularPosteriorWall(scale = 1.0): CsgSplitPair {
  const key = `csg-acetab-post-wall-${scale.toFixed(2)}`;
  const cached = csgPairCache.get(key);
  if (cached) return cloneCsgPair(cached);

  const s = scale;
  const hostGeo = buildHemipelvisGeometry('right', s);

  const cutterSdf: SdfFn = (x, y, z) => {
    const ripple = 0.012 * s * Math.sin(x * 20 + y * 18);
    // Crescentic posterior acetabular wall ellipsoid clipped anteriorly to preserve anterior wall & roof
    const dEllip = sdEllipsoid(
      x, y, z,
      -1.60 * s, -0.18 * s, -0.28 * s,
      0.52 * s, 0.44 * s, 0.38 * s
    );
    const zPlane = -0.02 * s + (x + 1.50 * s) * 0.18 + (y + 0.18 * s) * 0.14 + ripple;
    const dFront = z - zPlane;
    // Keep medial quadrilateral plate & ischial spine cleanly intact
    const dMedial = x - -1.18 * s;
    return smax(smax(dEllip, dFront, 0.03 * s), dMedial, 0.03 * s);
  };

  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-2.58 * s, -1.00 * s, -1.06 * s],
    [-0.78 * s, 0.64 * s, 0.46 * s],
    30,
    28,
    28
  );

  const split = runDualCsgSplit(hostGeo, cutterGeo);
  cutterGeo.dispose();

  if (split) {
    hostGeo.dispose();
    // Rich crimson-terracotta fracture bed & rim glow on host acetabulum so missing wall defect pops cleanly
    const bedCenter = new THREE.Vector3(-1.56 * s, -0.18 * s, -0.08 * s);
    shadeBonePathologyZone(split.hostCortical, bedCenter, 0.50 * s, '#d83842', 0.88);
    blendAdditionalBoneZone(split.hostCortical, new THREE.Vector3(-1.66 * s, -0.24 * s, -0.02 * s), 0.36 * s, '#e04248', 0.86);
    // Crisp crimson fracture-margin gradient strictly along the sheared anterior rim of the fragment
    // so its intact posterior outer cortex stays realistic museum ivory (#ede5d6) fading into crimson at the break!
    shadeBonePathologyZone(split.fragCortical, new THREE.Vector3(-1.52 * s, 0.04 * s, -0.02 * s), 0.28 * s, '#d83842', 0.92);
    blendAdditionalBoneZone(split.fragCortical, new THREE.Vector3(-1.64 * s, -0.34 * s, -0.02 * s), 0.28 * s, '#d83842', 0.92);
    csgPairCache.set(key, split);
    return cloneCsgPair(split);
  }

  const fallbackFrag = extractSurfaceNets(
    (x, y, z) => sdEllipsoid(x, y, z, -1.56 * s, -0.18 * s, -0.26 * s, 0.28 * s, 0.26 * s, 0.18 * s),
    [-2.06 * s, -0.66 * s, -0.66 * s],
    [-1.06 * s, 0.30 * s, 0.14 * s],
    22,
    22,
    20
  );
  const fallback: CsgSplitPair = {
    hostCortical: hostGeo,
    hostCancellous: null,
    fragCortical: fallbackFrag,
    fragCancellous: null,
  };
  csgPairCache.set(key, fallback);
  return cloneCsgPair(fallback);
}

function computeGeometryCenter(geo: THREE.BufferGeometry): THREE.Vector3 {
  geo.computeBoundingBox();
  const c = new THREE.Vector3();
  geo.boundingBox?.getCenter(c);
  return c;
}

/**
 * Exact rigid-body displacement for any structure anchored to the moving right hemipelvis
 * (acetabular cup, congruent femoral head, torn lateral ligament/symphysis stumps), accounting
 * for Studio3DPart rotating around its own bounding-box center rather than the hemipelvis center.
 */
function computeRigidAttachmentDisplacement(
  partCenter: THREE.Vector3,
  hemiCenter: THREE.Vector3,
  hemiDispPos: [number, number, number],
  hemiDispRot: [number, number, number]
): [number, number, number] {
  const rel = partCenter.clone().sub(hemiCenter);
  const rotated = rel.clone().applyEuler(new THREE.Euler(hemiDispRot[0], hemiDispRot[1], hemiDispRot[2]));
  const delta = rotated.sub(rel);
  return [
    hemiDispPos[0] + delta.x,
    hemiDispPos[1] + delta.y,
    hemiDispPos[2] + delta.z,
  ];
}

// ============================================================================
// 5. Unified Scene-Descriptor Builder for All 8 Pelvis & Acetabulum Types
//    anatomicalGroup: 'primary'   -> Pelvic Ring (Sacrum, Bilateral Hemipelves, Pubic Symphysis)
//    anatomicalGroup: 'secondary' -> Acetabulum & Ligaments (Acetabular Cup, Translucent Femoral
//                                    Head, SI / Sacrospinous / Sacrotuberous Ligaments, CSG Fragments)
// ============================================================================

export function buildPelvisPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;
  const specs: SculptedPartSpec[] = [];

  const isNormal = typeId === 'Normal';
  const isApc1 = typeId === 'APC-I';
  const isApc2 = typeId === 'APC-II';
  const isApc3 = typeId === 'APC-III';
  const isLc1 = typeId === 'LC-I';
  const isLc2 = typeId === 'LC-II';
  const isVertShear = typeId === 'Vertical-Shear';
  const isPostWall = typeId === 'Acetabular-Post-Wall';

  // Rigid-body displacement & rotation of the right hemipelvis (and its attached cup, head & torn stumps!)
  // Right-handed Y-rotation note: ry < 0 externally rotates right (-X) hemipelvis (Open-Book);
  // ry > 0 internally rotates right (-X) hemipelvis (Lateral Compression).
  let rDispPos: [number, number, number] = [0, 0, 0];
  let rDispRot: [number, number, number] = [0, 0, 0];

  if (isApc1) {
    // Symphyseal diastasis < 2.5 cm (~18 mm) with intact posterior & anterior SI ligaments
    rDispPos = [-0.20 * S, 0, 0.05 * S];
    rDispRot = [0, -0.075, 0];
  } else if (isApc2) {
    // Open-book external rotation (> 2.5 cm symphyseal widening) pivoting cleanly on INTACT posterior SI hinge!
    rDispPos = [-0.26 * S, 0, 0.20 * S];
    rDispRot = [0, -0.28, 0];
  } else if (isApc3) {
    // Complete hemipelvic disruption: anterior + posterior SI rupture + wide lateral/posterior separation
    rDispPos = [-0.52 * S, 0.14 * S, 0.08 * S];
    rDispRot = [0, -0.34, 0.04];
  } else if (isLc1) {
    // Internal rotation compressing right sacral ala (stable impaction!)
    rDispPos = [0.12 * S, 0.02 * S, -0.07 * S];
    rDispRot = [0, 0.12, -0.03];
  } else if (isLc2) {
    // Internal rotation of anterior hemipelvis pivoting off the tethered posterior iliac crescent fragment
    rDispPos = [0.20 * S, -0.04 * S, -0.18 * S];
    rDispRot = [0, 0.24, -0.05];
  } else if (isVertShear) {
    // Malgaigne / Vertical Shear: unmistakable cranial (+Y, ~35 mm) hemipelvic migration!
    rDispPos = [-0.16 * S, 0.62 * S, -0.14 * S];
    rDispRot = [0.05, -0.06, -0.05];
  }

  const rightMoves = isApc1 || isApc2 || isApc3 || isLc1 || isLc2 || isVertShear;
  const INTACT_LIG_HEX = '#9ab0a0';
  const TORN_CRIMSON_HEX = '#e8404a';
  const FRAG_CORAL_HEX = '#de5b52';

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP ('primary' = Pelvic Ring): Sacrum, Left & Right Hemipelves, Symphysis
  // --------------------------------------------------------------------------

  // Central Sacrum (with high-contrast cortical disruption/impaction shading on right sacral ala)
  const sacrumGeo = buildSacrumGeometry(S);
  if (isLc1) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.66 * S, 0.68 * S, -0.56 * S), 0.50 * S, '#dc4646', 0.86);
  } else if (isApc3 || isVertShear) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.78 * S, 0.62 * S, -0.68 * S), 0.52 * S, '#dc4646', 0.88);
  } else if (isApc2) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.74 * S, 0.64 * S, -0.54 * S), 0.42 * S, '#dc4646', 0.80);
  }
  specs.push({
    id: 'sacrum',
    label: isLc1 ? 'Sacrum (Right Sacral Ala Impaction)' : 'Sacrum (S1–S5 & Alae)',
    corticalGeo: sacrumGeo,
    cancellousGeo: null,
    colorHex: '#ede5d6',
    defaultColorHex: '#ede5d6',
    explodePos: [0, 0.32 * S, -0.68 * S],
    pinSublabel: isNormal ? 'Intact Sacral Alae & SI Joints' : undefined,
    anatomicalGroup: 'primary',
  });

  // Intact Contralateral Left Hemipelvis (+X) with opposing symphyseal disruption shading in APC/VS
  const leftHemiGeo = buildHemipelvisGeometry('left', S);
  if (isApc1) {
    shadeBonePathologyZone(leftHemiGeo, new THREE.Vector3(0.14 * S, -0.56 * S, 0.98 * S), 0.34 * S, '#e07a3e', 0.78);
  } else if (isApc2 || isApc3 || isVertShear) {
    shadeBonePathologyZone(leftHemiGeo, new THREE.Vector3(0.14 * S, -0.58 * S, 0.98 * S), 0.38 * S, '#dc4646', 0.84);
  }
  specs.push({
    id: 'left-hemipelvis',
    label: 'Left Hemipelvis (Intact Reference)',
    corticalGeo: leftHemiGeo,
    cancellousGeo: null,
    colorHex: '#ede5d6',
    defaultColorHex: '#ede5d6',
    explodePos: [0.68 * S, 0, 0.14 * S],
    anatomicalGroup: 'primary',
  });

  // Right Hemipelvis (-X) — Solid or Real three-bvh-csg Carved Defect Host
  let rightHemiCenter = new THREE.Vector3(-1.12 * S, 0.06 * S, -0.04 * S);

  if (isLc1) {
    const lc1Csg = carveRightPubicRamiFracture(S);
    rightHemiCenter = computeGeometryCenter(lc1Csg.hostCortical);
    specs.push({
      id: 'right-hemipelvis',
      label: 'Right Hemipelvis (LC-I Internal Compression)',
      corticalGeo: lc1Csg.hostCortical,
      cancellousGeo: lc1Csg.hostCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: rDispPos,
      displacedRot: rDispRot,
      explodePos: [-0.72 * S, 0, 0.14 * S],
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    // CSG-Carved Ipsilateral Horizontal Pubic Rami Fracture Fragment (Warm Coral Accent + Cancellous Marrow)
    specs.push({
      id: 'right-pubic-rami-frag',
      label: 'Horizontal Superior & Inferior Pubic Rami Fragment',
      corticalGeo: lc1Csg.fragCortical,
      cancellousGeo: lc1Csg.fragCancellous,
      colorHex: FRAG_CORAL_HEX,
      defaultColorHex: FRAG_CORAL_HEX,
      displacedPos: [0.22 * S, -0.05 * S, -0.14 * S],
      displacedRot: [0.06, 0.20, 0.06],
      explodePos: [-0.34 * S, -0.26 * S, 0.62 * S],
      pinSublabel: 'Horizontal Pubic Rami Override',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isLc2) {
    const lc2Csg = carveLc2CrescentAndRami(S);
    rightHemiCenter = computeGeometryCenter(lc2Csg.anteriorCortical);
    specs.push({
      id: 'right-hemipelvis',
      label: 'Anterior Right Hemipelvis (Internal Rotation)',
      corticalGeo: lc2Csg.anteriorCortical,
      cancellousGeo: lc2Csg.anteriorCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: rDispPos,
      displacedRot: rDispRot,
      explodePos: [-0.78 * S, 0, 0.24 * S],
      pinSublabel: 'Internal Hemipelvic Rotation',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    // CSG-Carved Posterior Iliac Wing Crescent Fragment (remains tethered to intact posterior SI!)
    specs.push({
      id: 'iliac-crescent-frag',
      label: 'Posterior Iliac Wing Crescent Fragment',
      corticalGeo: lc2Csg.crescentCortical,
      cancellousGeo: lc2Csg.crescentCancellous,
      colorHex: FRAG_CORAL_HEX,
      defaultColorHex: FRAG_CORAL_HEX,
      displacedPos: [-0.02 * S, 0.01 * S, -0.02 * S],
      explodePos: [-0.46 * S, 0.34 * S, -0.62 * S],
      pinSublabel: 'Posterior Iliac Crescent Fragment',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });

    // CSG-Carved Pubic Rami Fragment
    specs.push({
      id: 'right-pubic-rami-frag',
      label: 'Ipsilateral Superior & Inferior Pubic Rami Fragment',
      corticalGeo: lc2Csg.ramiCortical,
      cancellousGeo: lc2Csg.ramiCancellous,
      colorHex: '#e26a58',
      defaultColorHex: '#e26a58',
      displacedPos: [0.24 * S, -0.06 * S, -0.15 * S],
      displacedRot: [0.06, 0.20, 0.06],
      explodePos: [-0.30 * S, -0.28 * S, 0.64 * S],
      pinSublabel: 'Ipsilateral Pubic Rami Fractures',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isPostWall) {
    const pwCsg = carveAcetabularPosteriorWall(S);
    rightHemiCenter = computeGeometryCenter(pwCsg.hostCortical);
    specs.push({
      id: 'right-hemipelvis',
      label: 'Host Acetabular Bed',
      corticalGeo: pwCsg.hostCortical,
      cancellousGeo: pwCsg.hostCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [-0.66 * S, 0, 0.14 * S],
      pinSublabel: 'Posterior Wall Defect',
      anatomicalGroup: 'primary',
    });

    // CSG-Carved Letournel Crescentic Posterior Acetabular Wall Fragment:
    // Leave isPathologyAccent unset (per SKILL.md Wave 3 Lesson #2) so museum-ivory cortical shell +
    // crimson sheared fracture-margin vertex gradient + exposed porous cancellous trabecular face
    // read unmistakably as real fractured bone (not a flat red balloon!), angled to expose cancellous bed!
    specs.push({
      id: 'acetabular-post-wall-frag',
      label: 'Posterior Wall Fragment',
      corticalGeo: pwCsg.fragCortical,
      cancellousGeo: pwCsg.fragCancellous,
      colorHex: '#d86858',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.14 * S, 0.30 * S, -0.34 * S],
      displacedRot: [0.18, -0.78, -0.10],
      explodePos: [-0.94 * S, 0.38 * S, -0.64 * S],
      pinSublabel: 'Displaced Crescentic Fragment',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else {
    const rightHemiGeo = buildHemipelvisGeometry('right', S);
    rightHemiCenter = computeGeometryCenter(rightHemiGeo);
    if (isApc1) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.56 * S, 0.98 * S), 0.36 * S, '#e07a3e', 0.78);
    } else if (isApc2) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.56 * S, 0.98 * S), 0.42 * S, '#dc4646', 0.86);
      blendAdditionalBoneZone(rightHemiGeo, new THREE.Vector3(-0.96 * S, 0.60 * S, -0.56 * S), 0.42 * S, '#dc4646', 0.85);
    } else if (isApc3 || isVertShear) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.96 * S, 0.62 * S, -0.74 * S), 0.54 * S, '#dc4646', 0.88);
      blendAdditionalBoneZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.58 * S, 0.98 * S), 0.42 * S, '#dc4646', 0.86);
    }
    specs.push({
      id: 'right-hemipelvis',
      label: 'Right Hemipelvis',
      corticalGeo: rightHemiGeo,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: rDispPos,
      displacedRot: rDispRot,
      explodePos: [-0.72 * S, isVertShear ? 0.34 * S : 0, 0.14 * S],
      pinSublabel: isVertShear
        ? 'Cranial Hemipelvic Shift'
        : isApc3
          ? 'Complete Hemipelvic Dissociation'
          : undefined,
      isCutoutFragment: rightMoves,
      anatomicalGroup: 'primary',
    });
  }

  // Pubic Symphysis Fibrocartilage Disc (Primary Pelvic Ring — splits into vivid crimson left/right torn halves!)
  const symphysisTorn = isApc2 || isApc3 || isVertShear;
  const symphysisStretched = isApc1;
  const symphGeo = buildPubicSymphysisDisc(symphysisTorn ? 'left-stump' : 'intact', S);
  specs.push({
    id: 'pubic-symphysis',
    label: symphysisTorn
      ? 'Disrupted Pubic Symphysis'
      : symphysisStretched
        ? 'Stretched Pubic Symphysis'
        : 'Pubic Symphysis Disc',
    corticalGeo: symphGeo,
    cancellousGeo: null,
    colorHex: symphysisTorn ? TORN_CRIMSON_HEX : symphysisStretched ? '#e08a3c' : '#bcc7ba',
    defaultColorHex: symphysisTorn ? TORN_CRIMSON_HEX : symphysisStretched ? '#e08a3c' : '#bcc7ba',
    displacedPos: [0, 0, 0],
    displacedScale: isApc1 ? [1.75, 0.92, 0.95] : [1, 1, 1],
    explodePos: [0, -0.18 * S, 0.56 * S],
    pinSublabel: isNormal
      ? 'Physiologic Symphysis (< 10 mm)'
      : isApc1
        ? 'Symphysis Diastasis < 2.5 cm'
        : isApc2 || isApc3
          ? 'Symphysis Diastasis > 2.5 cm'
          : isVertShear
            ? 'Vertical Symphyseal Step-Off'
            : undefined,
    isPathologyAccent: symphysisTorn || symphysisStretched,
    isCutoutFragment: symphysisStretched,
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP ('secondary' = Acetabulum & Ligaments):
  //    Warm Bone-Ivory Proximal Femur, Acetabular Cup, SI / Pelvic Floor Ligaments, Accents
  // --------------------------------------------------------------------------

  // Sculpted Warm Bone-Ivory Right Proximal Femur (clean tactile cortical bone, zero murky charcoal!)
  const femoralGeo = buildRightFemoralHeadSilhouette(S);
  if (isPostWall) {
    // Subtle warm posterosuperior impact contusion blush on the subluxating femoral head pole
    shadeBonePathologyZone(
      femoralGeo,
      new THREE.Vector3(-ACETABULUM_CAVITY_LX * S + 0.08 * S, ACETABULUM_CAVITY_Y * S + 0.14 * S, ACETABULUM_CAVITY_Z * S - 0.24 * S),
      0.34 * S,
      '#d86858',
      0.55
    );
  }
  const femoralCenter = computeGeometryCenter(femoralGeo);
  const femoralDispPos: [number, number, number] = isPostWall
    ? [-0.22 * S, 0.08 * S, -0.26 * S]
    : rightMoves
      ? computeRigidAttachmentDisplacement(femoralCenter, rightHemiCenter, rDispPos, rDispRot)
      : [0, 0, 0];
  const femoralDispRot: [number, number, number] = isPostWall
    ? [-0.10, 0.14, 0.12]
    : rDispRot;
  specs.push({
    id: 'right-femoral-head',
    label: 'Right Femoral Head',
    corticalGeo: femoralGeo,
    cancellousGeo: null,
    colorHex: '#e6dfd3',
    defaultColorHex: '#e6dfd3',
    displacedPos: femoralDispPos,
    displacedRot: femoralDispRot,
    explodePos: [-1.18 * S, -0.22 * S, 0.28 * S],
    pinSublabel: isPostWall ? 'Posterior Subluxation' : undefined,
    isCutoutFragment: isPostWall,
    anatomicalGroup: 'secondary',
  });

  // Deep Hemispherical Right Acetabular Lunate Articular Cup (locked rigidly to moving right hemipelvis!)
  const cupGeo = buildRightAcetabularLunateCup(isPostWall, S);
  const cupCenter = computeGeometryCenter(cupGeo);
  const cupDispPos: [number, number, number] = rightMoves
    ? computeRigidAttachmentDisplacement(cupCenter, rightHemiCenter, rDispPos, rDispRot)
    : [0, 0, 0];
  specs.push({
    id: 'right-acetabular-cup',
    label: 'Right Acetabular Cup',
    corticalGeo: cupGeo,
    cancellousGeo: null,
    colorHex: isPostWall ? '#d98552' : '#b7c7cc',
    defaultColorHex: isPostWall ? '#d98552' : '#b7c7cc',
    displacedPos: cupDispPos,
    displacedRot: rDispRot,
    explodePos: [-0.84 * S, -0.06 * S, 0.22 * S],
    pinSublabel: isNormal ? 'Congruent Acetabular Socket' : undefined,
    isCutoutFragment: false,
    anatomicalGroup: 'secondary',
  });

  // LC-I Sacral Ala Impaction Crush Accent
  if (isLc1) {
    specs.push({
      id: 'sacral-ala-impaction',
      label: 'Right Sacral Ala',
      corticalGeo: buildSacralAlaImpactionAccent(S),
      cancellousGeo: null,
      colorHex: '#e46644',
      defaultColorHex: '#e46644',
      displacedPos: [0.04 * S, 0, -0.03 * S],
      displacedScale: [0.92, 1.04, 1.06],
      explodePos: [-0.28 * S, 0.34 * S, -0.44 * S],
      pinSublabel: 'Anterior Cortical Impaction',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // Right-Sided Pelvic Ring Ligaments (vivid crimson #e8404a cleanly split across gaps vs calm sage-ivory #9ab0a0!)
  const antSiTorn = isApc2 || isApc3 || isVertShear;
  const postSiTorn = isApc3 || isVertShear;
  const pelvicFloorTorn = isApc2 || isApc3 || isVertShear;

  // Emit Posterior SI first in APC-III & Vertical-Shear so the 3-pointer margin callout locks onto the complete SI disruption!
  const pushPosteriorSiRight = () => {
    specs.push({
      id: 'posterior-si-ligament-right',
      label: postSiTorn
        ? 'Torn Posterior SI Complex'
        : isApc2
          ? 'Posterior SI Hinge'
          : 'Right Posterior SI Complex',
      corticalGeo: buildPelvicLigamentBand('post-si', 'right', postSiTorn ? 'sacral-stump' : 'intact', S),
      cancellousGeo: null,
      colorHex: postSiTorn ? TORN_CRIMSON_HEX : isApc2 ? '#5ec290' : INTACT_LIG_HEX,
      defaultColorHex: postSiTorn ? TORN_CRIMSON_HEX : isApc2 ? '#5ec290' : INTACT_LIG_HEX,
      displacedPos: [0, 0, 0],
      explodePos: [-0.46 * S, 0.26 * S, -0.84 * S],
      pinSublabel: postSiTorn
        ? 'Torn Anterior + Posterior SI Ligaments'
        : isApc2
          ? 'Intact Posterior SI Hinge'
          : isApc1 || isLc1
            ? 'Intact Posterior SI Complex'
            : undefined,
      isPathologyAccent: postSiTorn || isApc2,
      isCutoutFragment: false,
      anatomicalGroup: 'secondary',
    });
  };

  const pushAnteriorSiRight = () => {
    specs.push({
      id: 'anterior-si-ligament-right',
      label: antSiTorn
        ? 'Torn Anterior SI Ligament'
        : isApc1
          ? 'Stretched Anterior SI'
          : 'Right Anterior SI Ligament',
      corticalGeo: buildPelvicLigamentBand('ant-si', 'right', antSiTorn ? 'sacral-stump' : 'intact', S),
      cancellousGeo: null,
      colorHex: antSiTorn ? TORN_CRIMSON_HEX : isApc1 ? '#e09a44' : INTACT_LIG_HEX,
      defaultColorHex: antSiTorn ? TORN_CRIMSON_HEX : isApc1 ? '#e09a44' : INTACT_LIG_HEX,
      displacedPos: [0, 0, 0],
      explodePos: [-0.46 * S, 0.24 * S, -0.18 * S],
      pinSublabel: isApc2
        ? 'Torn Anterior SI & Pelvic Floor'
        : isApc1
          ? 'Stretched Anterior SI (Intact)'
          : undefined,
      isPathologyAccent: antSiTorn || isApc1,
      isCutoutFragment: false,
      anatomicalGroup: 'secondary',
    });
  };

  if (postSiTorn) {
    pushPosteriorSiRight();
    pushAnteriorSiRight();
  } else {
    pushAnteriorSiRight();
    pushPosteriorSiRight();
  }

  specs.push({
    id: 'sacrospinous-ligament-right',
    label: pelvicFloorTorn ? 'Torn Right Sacrospinous Ligament' : 'Right Sacrospinous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrospinous', 'right', pelvicFloorTorn ? 'sacral-stump' : 'intact', S),
    cancellousGeo: null,
    colorHex: pelvicFloorTorn ? TORN_CRIMSON_HEX : INTACT_LIG_HEX,
    defaultColorHex: pelvicFloorTorn ? TORN_CRIMSON_HEX : INTACT_LIG_HEX,
    displacedPos: [0, 0, 0],
    explodePos: [-0.42 * S, -0.14 * S, -0.62 * S],
    isPathologyAccent: pelvicFloorTorn,
    isCutoutFragment: false,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrotuberous-ligament-right',
    label: pelvicFloorTorn ? 'Torn Right Sacrotuberous Ligament' : 'Right Sacrotuberous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrotuberous', 'right', pelvicFloorTorn ? 'sacral-stump' : 'intact', S),
    cancellousGeo: null,
    colorHex: pelvicFloorTorn ? TORN_CRIMSON_HEX : INTACT_LIG_HEX,
    defaultColorHex: pelvicFloorTorn ? TORN_CRIMSON_HEX : INTACT_LIG_HEX,
    displacedPos: [0, 0, 0],
    explodePos: [-0.44 * S, -0.34 * S, -0.66 * S],
    isPathologyAccent: pelvicFloorTorn,
    isCutoutFragment: false,
    anatomicalGroup: 'secondary',
  });

  // Matching Displaced Right-Hemipelvis Torn Stumps (ride cleanly with the displaced right hemipelvis across gaps!)
  if (symphysisTorn) {
    const rightSymphGeo = buildPubicSymphysisDisc('right-stump', S);
    const rightSymphCenter = computeGeometryCenter(rightSymphGeo);
    specs.push({
      id: 'pubic-symphysis-right-stump',
      label: 'Torn Right Symphyseal Stump',
      corticalGeo: rightSymphGeo,
      cancellousGeo: null,
      colorHex: TORN_CRIMSON_HEX,
      defaultColorHex: TORN_CRIMSON_HEX,
      displacedPos: computeRigidAttachmentDisplacement(rightSymphCenter, rightHemiCenter, rDispPos, rDispRot),
      displacedRot: rDispRot,
      explodePos: [-0.46 * S, -0.18 * S, 0.56 * S],
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  }

  const pushIliacTornStump = (
    id: string,
    label: string,
    kind: 'ant-si' | 'post-si' | 'sacrospinous' | 'sacrotuberous',
    explodePos: [number, number, number]
  ) => {
    const stumpGeo = buildPelvicLigamentBand(kind, 'right', 'iliac-stump', S);
    const stumpCenter = computeGeometryCenter(stumpGeo);
    specs.push({
      id,
      label,
      corticalGeo: stumpGeo,
      cancellousGeo: null,
      colorHex: TORN_CRIMSON_HEX,
      defaultColorHex: TORN_CRIMSON_HEX,
      displacedPos: computeRigidAttachmentDisplacement(stumpCenter, rightHemiCenter, rDispPos, rDispRot),
      displacedRot: rDispRot,
      explodePos,
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  };

  if (antSiTorn) {
    pushIliacTornStump('anterior-si-stump-right', 'Torn Anterior SI Iliac Stump', 'ant-si', [-0.62 * S, 0.24 * S, -0.18 * S]);
  }
  if (postSiTorn) {
    pushIliacTornStump('posterior-si-stump-right', 'Torn Posterior SI Iliac Stump', 'post-si', [-0.62 * S, 0.26 * S, -0.84 * S]);
  }
  if (pelvicFloorTorn) {
    pushIliacTornStump('sacrospinous-stump-right', 'Torn Sacrospinous Ischial Stump', 'sacrospinous', [-0.58 * S, -0.14 * S, -0.52 * S]);
    pushIliacTornStump('sacrotuberous-stump-right', 'Torn Sacrotuberous Ischial Stump', 'sacrotuberous', [-0.60 * S, -0.34 * S, -0.52 * S]);
  }

  // Contralateral Left-Sided Reference Ligaments (always intact calm sage-ivory #9ab0a0)
  specs.push({
    id: 'anterior-si-ligament-left',
    label: 'Left Anterior Sacroiliac Ligament',
    corticalGeo: buildPelvicLigamentBand('ant-si', 'left', 'intact', S),
    cancellousGeo: null,
    colorHex: INTACT_LIG_HEX,
    defaultColorHex: INTACT_LIG_HEX,
    explodePos: [0.44 * S, 0.24 * S, -0.18 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'posterior-si-ligament-left',
    label: 'Left Posterior Sacroiliac Ligament Complex',
    corticalGeo: buildPelvicLigamentBand('post-si', 'left', 'intact', S),
    cancellousGeo: null,
    colorHex: INTACT_LIG_HEX,
    defaultColorHex: INTACT_LIG_HEX,
    explodePos: [0.44 * S, 0.26 * S, -0.84 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrospinous-ligament-left',
    label: 'Left Sacrospinous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrospinous', 'left', 'intact', S),
    cancellousGeo: null,
    colorHex: INTACT_LIG_HEX,
    defaultColorHex: INTACT_LIG_HEX,
    explodePos: [0.42 * S, -0.14 * S, -0.62 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrotuberous-ligament-left',
    label: 'Left Sacrotuberous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrotuberous', 'left', 'intact', S),
    cancellousGeo: null,
    colorHex: INTACT_LIG_HEX,
    defaultColorHex: INTACT_LIG_HEX,
    explodePos: [0.44 * S, -0.34 * S, -0.66 * S],
    anatomicalGroup: 'secondary',
  });

  return specs;
}
