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
    [-1.16 * s, -0.76 * s, -1.42 * s],
    [1.16 * s, 1.40 * s, 0.02 * s],
    48,
    48,
    36
  );
  sacrumCache.set(key, geo);
  return geo.clone();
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
  // v = 0 at pelvic brim/acetabular dome (y = 0.16) -> v = 1 at iliac crest (y = 1.48)
  const v = clamp((y - 0.16 * s) / (1.32 * s), 0, 1);

  // Authentic 3D flared S-curve of the iliac blade & concave iliac fossa
  const lxBase = (0.94 + 0.54 * smoothstep(0.0, 0.92, u)) * s;
  const lxCrest = (0.96 + 0.98 * Math.sin(u * 2.18)) * s;
  const lxMid = lxBase * (1 - v) + lxCrest * v;

  // Upper arch = Iliac Crest (PSIS y=0.84 -> Peak Iliac Tubercle y=1.50 -> ASIS y=0.74)
  const yCrest = (0.84 * (1 - u) + 0.74 * u + 0.71 * Math.sin(u * Math.PI)) * s;
  // Lower border arches up slightly at u~0.30 (greater sciatic notch) & drops at u~0.72 (acetabular dome)
  const yLower =
    (0.32 + 0.16 * Math.exp(-Math.pow((u - 0.24) / 0.18, 2)) - 0.22 * Math.exp(-Math.pow((u - 0.72) / 0.24, 2)) + 0.26 * smoothstep(0.84, 1.0, u)) *
    s;

  // 1-Lipschitz scaled thickness (~0.19 units full wall thickness -> 100% watertight at 54x56x46)
  const dBladeSheet = (Math.abs(lx - lxMid) - 0.155 * s) / 1.62;
  const dBladeBounds = Math.max(
    y - yCrest,
    yLower - y,
    z - 0.58 * s,
    -0.88 * s - z
  );
  let dIlium = smax(dBladeSheet, dBladeBounds, 0.095 * s);

  // Thickened Iliac Crest Lip sweeping smoothly from PSIS -> Iliac Tubercle -> ASIS
  const dCrestPost = sdTaperedCapsule(
    lx, y, z,
    0.96 * s, 0.84 * s, -0.86 * s,
    1.56 * s, 1.38 * s, -0.44 * s,
    0.125 * s, 0.130 * s
  );
  const dCrestMid = sdTaperedCapsule(
    lx, y, z,
    1.56 * s, 1.38 * s, -0.44 * s,
    1.94 * s, 1.46 * s, 0.04 * s,
    0.130 * s, 0.135 * s
  );
  const dCrestAnt = sdTaperedCapsule(
    lx, y, z,
    1.94 * s, 1.46 * s, 0.04 * s,
    1.83 * s, 0.74 * s, 0.56 * s,
    0.135 * s, 0.122 * s
  );
  const dCrest = smin(smin(dCrestPost, dCrestMid, 0.10 * s), dCrestAnt, 0.10 * s);
  dIlium = smin(dIlium, dCrest, 0.09 * s);

  // ASIS & AIIS anterior iliac spines + smooth interspinous notch
  const dAsis = sdSphere(lx, y, z, 1.83 * s, 0.72 * s, 0.58 * s, 0.13 * s);
  const dAiis = sdTaperedCapsule(
    lx, y, z,
    1.48 * s, 0.24 * s, 0.26 * s,
    1.56 * s, 0.26 * s, 0.54 * s,
    0.145 * s, 0.105 * s
  );
  dIlium = smin(dIlium, dAsis, 0.07 * s);
  dIlium = smin(dIlium, dAiis, 0.08 * s);

  // Posterior Iliac SI Auricular Buttress (PSIS -> PIIS cradling the sacral ala)
  const dSiButtress = sdTaperedCapsule(
    lx, y, z,
    0.98 * s, 0.86 * s, -0.82 * s,
    0.97 * s, 0.36 * s, -0.78 * s,
    0.165 * s, 0.155 * s
  );
  // Arcuate Line (Iliopectineal Brim) curving from SI joint cleanly around the pelvic inlet
  const dArcuatePost = sdTaperedCapsule(
    lx, y, z,
    0.96 * s, 0.42 * s, -0.58 * s,
    1.28 * s, 0.14 * s, -0.04 * s,
    0.155 * s, 0.150 * s
  );
  const dArcuateAnt = sdTaperedCapsule(
    lx, y, z,
    1.28 * s, 0.14 * s, -0.04 * s,
    1.34 * s, -0.14 * s, 0.42 * s,
    0.150 * s, 0.140 * s
  );
  dIlium = smin(dIlium, dSiButtress, 0.09 * s);
  dIlium = smin(dIlium, smin(dArcuatePost, dArcuateAnt, 0.09 * s), 0.10 * s);

  // --- B. Deep Hemispherical Acetabulum (Anterior/Posterior Columns, Dome & Walls) ---
  const dAcetabOuter = sdSphere(
    lx, y, z,
    ACETABULUM_OUTER_LX * s,
    ACETABULUM_OUTER_Y * s,
    ACETABULUM_OUTER_Z * s,
    0.58 * s
  );
  const dAcetabDome = sdEllipsoid(
    lx, y, z,
    1.46 * s, 0.14 * s, 0.06 * s,
    0.34 * s, 0.30 * s, 0.36 * s
  );
  const dAcetabComplex = smin(dAcetabOuter, dAcetabDome, 0.12 * s);

  // --- C. Superior Pubic Ramus, Pubic Body, Inferior Pubic Ramus & Ischium (Obturator Ring) ---
  const dSupRamus1 = sdTaperedCapsule(
    lx, y, z,
    1.34 * s, -0.16 * s, 0.44 * s,
    0.78 * s, -0.34 * s, 0.84 * s,
    0.135 * s, 0.115 * s
  );
  const dSupRamus2 = sdTaperedCapsule(
    lx, y, z,
    0.78 * s, -0.34 * s, 0.84 * s,
    0.19 * s, -0.46 * s, 0.99 * s,
    0.115 * s, 0.135 * s
  );
  const dPubicBody = sdEllipsoid(
    lx, y, z,
    0.17 * s, -0.58 * s, 0.98 * s,
    0.155 * s, 0.24 * s, 0.145 * s
  );
  const dInfRamus1 = sdTaperedCapsule(
    lx, y, z,
    0.19 * s, -0.74 * s, 0.94 * s,
    0.66 * s, -1.12 * s, 0.52 * s,
    0.118 * s, 0.112 * s
  );
  const dInfRamus2 = sdTaperedCapsule(
    lx, y, z,
    0.66 * s, -1.12 * s, 0.52 * s,
    1.16 * s, -1.24 * s, -0.06 * s,
    0.112 * s, 0.165 * s
  );

  // Stout Ischial Tuberosity + Posterior Ischial Column ascending to posterior acetabular wall
  const dIschialTub = sdEllipsoid(
    lx, y, z,
    1.19 * s, -1.20 * s, -0.14 * s,
    0.20 * s, 0.24 * s, 0.22 * s
  );
  const dPostColumn = sdTaperedCapsule(
    lx, y, z,
    1.22 * s, -1.08 * s, -0.16 * s,
    1.34 * s, -0.22 * s, -0.18 * s,
    0.175 * s, 0.195 * s
  );
  // Prominent Ischial Spine projecting posteromedially (separates greater & lesser sciatic notches)
  const dIschialSpine = sdTaperedCapsule(
    lx, y, z,
    1.24 * s, -0.48 * s, -0.24 * s,
    0.98 * s, -0.44 * s, -0.44 * s,
    0.110 * s, 0.068 * s
  );

  let dRing = smin(dSupRamus1, dSupRamus2, 0.08 * s);
  dRing = smin(dRing, dPubicBody, 0.08 * s);
  dRing = smin(dRing, smin(dInfRamus1, dInfRamus2, 0.08 * s), 0.08 * s);
  dRing = smin(dRing, dIschialTub, 0.10 * s);
  dRing = smin(dRing, dPostColumn, 0.10 * s);
  dRing = smin(dRing, dIschialSpine, 0.06 * s);

  let d = smin(dIlium, dAcetabComplex, 0.12 * s);
  d = smin(d, dRing, 0.11 * s);

  // --- D. Smooth Anatomic Carvings (Acetabular Socket, Greater Sciatic Notch, Symphyseal Face, SI Cleft) ---
  // 1. Deep Hemispherical Acetabular Socket + Cotyloid (Inferior Acetabular) Notch
  // Generous 0.287 center offset + 0.068 rim fillet guarantees thick, rounded, pinhole-free rim walls!
  const dSocket = sdSphere(
    lx, y, z,
    ACETABULUM_CAVITY_LX * s,
    ACETABULUM_CAVITY_Y * s,
    ACETABULUM_CAVITY_Z * s,
    ACETABULUM_CAVITY_R * s
  );
  const dCotyloidNotch = sdTaperedCapsule(
    lx, y, z,
    1.62 * s, -0.60 * s, 0.26 * s,
    1.68 * s, -0.84 * s, 0.36 * s,
    0.13 * s, 0.13 * s
  );
  d = smax(d, -smin(dSocket, dCotyloidNotch, 0.06 * s), 0.068 * s);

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
      ? [-2.60 * s, -1.72 * s, -1.36 * s]
      : [-0.24 * s, -1.72 * s, -1.36 * s];
  const maxB: [number, number, number] =
    side === 'right'
      ? [0.24 * s, 1.92 * s, 1.44 * s]
      : [2.60 * s, 1.92 * s, 1.44 * s];

  const geo = extractSurfaceNets(
    (x, y, z) => hemipelvisSdf(x, y, z, sideSign, s),
    minB,
    maxB,
    62,
    60,
    50
  );
  hemipelvisCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 3. Pubic Symphysis Fibrocartilage Disc, Acetabular Lunate Cup, Translucent
//    Right Femoral Head Silhouette, & Pelvic Ring Ligament Complexes (SDF)
// ============================================================================

const softTissueCache = new Map<string, THREE.BufferGeometry>();

function buildPubicSymphysisDisc(isTorn: boolean, scale = 1.0): THREE.BufferGeometry {
  const key = `symphysis-${isTorn ? 'torn' : 'intact'}-${scale.toFixed(2)}`;
  const cached = softTissueCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const sdf: SdfFn = (x, y, z) => {
    const dDisc = sdEllipsoid(x, y, z, 0, -0.58 * s, 0.98 * s, 0.072 * s, 0.21 * s, 0.13 * s);
    if (!isTorn) return dDisc;
    // Vertical midline tear cleft + frayed edges in APC-II/III / Vertical Shear
    const dCleft = Math.abs(x - 0.008 * s) - 0.022 * s - 0.010 * s * Math.sin(y * 28 + z * 24);
    return smax(dDisc, -dCleft, 0.018 * s);
  };

  const geo = extractSurfaceNets(
    sdf,
    [-0.18 * s, -0.90 * s, 0.76 * s],
    [0.18 * s, -0.26 * s, 1.20 * s],
    22,
    28,
    24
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
      const dPostCut = -0.06 * s - z;
      d = smax(d, dPostCut, 0.025 * s);
    }
    return d;
  };

  const geo = extractSurfaceNets(
    sdf,
    [cx - 0.64 * s, cy - 0.64 * s, cz - 0.64 * s],
    [cx + 0.64 * s, cy + 0.64 * s, cz + 0.64 * s],
    36,
    36,
    36
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

/**
 * Translucent Right Femoral Head + Short Proximal Neck Silhouette (`opacity: 0.22`):
 * Concentrically seated inside the right acetabular socket to demonstrate congruence
 * vs posterosuperior subluxation in Letournel Posterior Wall Acetabular Fracture!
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
    // Anatomical femoral neck descending inferolaterally at ~128 deg neck-shaft angle
    const dNeck = sdTaperedCapsule(
      x, y, z,
      cx - 0.14 * s, cy - 0.10 * s, cz - 0.02 * s,
      cx - 0.62 * s, cy - 0.58 * s, cz - 0.10 * s,
      0.22 * s, 0.25 * s
    );
    // Subtle greater trochanter shoulder + museum-trimmed proximal shaft stub
    const dTroch = sdEllipsoid(
      x, y, z,
      cx - 0.72 * s, cy - 0.42 * s, cz - 0.14 * s,
      0.21 * s, 0.26 * s, 0.21 * s
    );
    const dShaft = sdTaperedCapsule(
      x, y, z,
      cx - 0.64 * s, cy - 0.56 * s, cz - 0.10 * s,
      cx - 0.66 * s, cy - 1.06 * s, cz - 0.08 * s,
      0.23 * s, 0.20 * s
    );
    let d = smin(dHead, dNeck, 0.09 * s);
    d = smin(d, dTroch, 0.11 * s);
    d = smin(d, dShaft, 0.10 * s);
    // Clean horizontal museum osteotomy cut below proximal subtrochanteric level
    d = smax(d, (-1.22 * s - y), 0.04 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    sdf,
    [cx - 1.24 * s, -1.48 * s, cz - 0.72 * s],
    [cx + 0.64 * s, cy + 0.64 * s, cz + 0.64 * s],
    36,
    38,
    32
  );
  softTissueCache.set(key, geo);
  return geo.clone();
}

/**
 * Watertight organic SDF ligament bands (Anterior SI, Posterior SI, Sacrospinous, Sacrotuberous).
 * Supports intact smooth ribbon vs frayed/ruptured two-stump torn morphology (zero open tubes!).
 */
function buildPelvicLigamentBand(
  kind: 'ant-si' | 'post-si' | 'sacrospinous' | 'sacrotuberous',
  side: 'right' | 'left',
  isTorn: boolean,
  scale = 1.0
): THREE.BufferGeometry {
  const key = `lig-${kind}-${side}-${isTorn ? 'torn' : 'intact'}-${scale.toFixed(2)}`;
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
    a1 = [sx * 0.64 * s, 0.80 * s, -0.54 * s];
    b1 = [sx * 1.12 * s, 0.78 * s, -0.56 * s];
    a2 = [sx * 0.62 * s, 0.50 * s, -0.60 * s];
    b2 = [sx * 1.10 * s, 0.46 * s, -0.60 * s];
    radius = 0.072 * s;
  } else if (kind === 'post-si') {
    // Thick interosseous / posterior sacroiliac ligament complex (primary APC-II posterior hinge!)
    a1 = [sx * 0.52 * s, 0.84 * s, -0.88 * s];
    b1 = [sx * 1.06 * s, 0.86 * s, -0.88 * s];
    a2 = [sx * 0.50 * s, 0.52 * s, -0.92 * s];
    b2 = [sx * 1.04 * s, 0.48 * s, -0.88 * s];
    radius = 0.088 * s;
  } else if (kind === 'sacrospinous') {
    // Sacrospinous ligament: lateral lower sacrum -> ischial spine (resists external rotation!)
    a1 = [sx * 0.46 * s, -0.14 * s, -0.80 * s];
    b1 = [sx * 1.00 * s, -0.44 * s, -0.44 * s];
    a2 = [sx * 0.42 * s, -0.26 * s, -0.78 * s];
    b2 = [sx * 1.00 * s, -0.45 * s, -0.44 * s];
    radius = 0.056 * s;
  } else {
    // Sacrotuberous ligament: PIIS & lateral sacrum -> ischial tuberosity (resists vertical shear!)
    a1 = [sx * 0.58 * s, 0.14 * s, -0.86 * s];
    b1 = [sx * 1.16 * s, -1.12 * s, -0.20 * s];
    a2 = [sx * 0.44 * s, -0.18 * s, -0.84 * s];
    b2 = [sx * 1.15 * s, -1.14 * s, -0.18 * s];
    radius = 0.062 * s;
  }

  const mid1: [number, number, number] = [
    (a1[0] + b1[0]) * 0.5,
    (a1[1] + b1[1]) * 0.5,
    (a1[2] + b1[2]) * 0.5,
  ];
  const mid2: [number, number, number] = [
    (a2[0] + b2[0]) * 0.5,
    (a2[1] + b2[1]) * 0.5,
    (a2[2] + b2[2]) * 0.5,
  ];

  const sdf: SdfFn = (x, y, z) => {
    const d1 = sdTaperedCapsule(x, y, z, a1[0], a1[1], a1[2], b1[0], b1[1], b1[2], radius, radius * 0.92);
    const d2 = sdTaperedCapsule(x, y, z, a2[0], a2[1], a2[2], b2[0], b2[1], b2[2], radius * 0.96, radius * 0.90);
    let d = smin(d1, d2, 0.065 * s);
    if (isTorn) {
      // Carve a crisp oblique mid-substance rupture gap with frayed edges
      const g1 = sdSphere(x, y, z, mid1[0], mid1[1], mid1[2], radius * 1.75);
      const g2 = sdSphere(x, y, z, mid2[0], mid2[1], mid2[2], radius * 1.75);
      const fray = 0.014 * s * Math.sin(x * 32 + y * 28 + z * 24);
      d = smax(d, -(Math.min(g1, g2) + fray), 0.022 * s);
    }
    return d;
  };

  const pad = radius * 2.4;
  const xs = [a1[0], b1[0], a2[0], b2[0]];
  const ys = [a1[1], b1[1], a2[1], b2[1]];
  const zs = [a1[2], b1[2], a2[2], b2[2]];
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
      -0.66 * s, 0.88 * s, -0.54 * s,
      -0.60 * s, 0.42 * s, -0.64 * s,
      0.088 * s, 0.075 * s
    );
    const dBuckle = sdEllipsoid(x, y, z, -0.68 * s, 0.68 * s, -0.55 * s, 0.11 * s, 0.24 * s, 0.095 * s);
    return smin(dUpper, dBuckle, 0.06 * s) + 0.008 * s * Math.sin(y * 28 + z * 22);
  };

  const geo = extractSurfaceNets(
    sdf,
    [-0.92 * s, 0.24 * s, -0.84 * s],
    [-0.42 * s, 1.08 * s, -0.36 * s],
    22,
    28,
    20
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
    // Oblique fracture plane crossing mid-superior ramus (x=-0.66) & mid-inferior ramus (x=-0.76)
    const xCut = -0.71 * s + (y + 0.72 * s) * 0.14 + ripple;
    const dLeft = xCut - x;
    const dRight = x - 0.14 * s;
    const dBot = -1.38 * s - y;
    const dTop = y - -0.06 * s;
    const dBack = 0.20 * s - z;
    const dFront = z - 1.32 * s;
    return Math.max(dLeft, dRight, dBot, dTop, dBack, dFront);
  };

  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-1.14 * s, -1.66 * s, -0.06 * s],
    [0.40 * s, 0.20 * s, 1.58 * s],
    26,
    28,
    26
  );

  const split = runDualCsgSplit(hostGeo, cutterGeo);
  cutterGeo.dispose();

  if (split) {
    hostGeo.dispose();
    // Direct cortical fracture-bed shading along both superior & inferior pubic ramus margins
    shadeBonePathologyZone(split.hostCortical, new THREE.Vector3(-0.68 * s, -0.34 * s, 0.84 * s), 0.32 * s, '#c8424f', 0.78);
    blendAdditionalBoneZone(split.hostCortical, new THREE.Vector3(-0.74 * s, -1.10 * s, 0.54 * s), 0.32 * s, '#c8424f', 0.78);
    shadeBonePathologyZone(split.fragCortical, new THREE.Vector3(-0.64 * s, -0.36 * s, 0.85 * s), 0.30 * s, '#c8424f', 0.72);
    blendAdditionalBoneZone(split.fragCortical, new THREE.Vector3(-0.68 * s, -1.08 * s, 0.56 * s), 0.30 * s, '#c8424f', 0.72);
    csgPairCache.set(key, split);
    return cloneCsgPair(split);
  }

  // Watertight SDF fallback if CSG throws
  const fallbackFrag = extractSurfaceNets(
    (x, y, z) => sdEllipsoid(x, y, z, -0.40 * s, -0.68 * s, 0.88 * s, 0.34 * s, 0.42 * s, 0.24 * s),
    [-0.82 * s, -1.20 * s, 0.56 * s],
    [0.02 * s, -0.18 * s, 1.20 * s],
    20,
    22,
    18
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
    const dLat = -1.52 * s - x;
    const dMed = x - -0.72 * s;
    const dBot = 0.14 * s - y;
    const dTop = y - 1.76 * s;
    return Math.max(dFront, dBack, dLat, dMed, dBot, dTop);
  };

  const cutterGeo = extractSurfaceNets(
    crescentCutterSdf,
    [-1.80 * s, -0.14 * s, -1.52 * s],
    [-0.46 * s, 2.04 * s, -0.04 * s],
    26,
    28,
    24
  );

  const crescentSplit = runDualCsgSplit(ramiSplit.hostCortical, cutterGeo);
  cutterGeo.dispose();

  if (crescentSplit) {
    ramiSplit.hostCortical.dispose();
    // Shade the crescent fracture line on both anterior hemipelvis and posterior crescent fragment
    shadeBonePathologyZone(crescentSplit.hostCortical, new THREE.Vector3(-1.26 * s, 0.76 * s, -0.50 * s), 0.44 * s, '#c8424f', 0.78);
    blendAdditionalBoneZone(crescentSplit.hostCortical, new THREE.Vector3(-0.68 * s, -0.34 * s, 0.84 * s), 0.30 * s, '#c8424f', 0.72);
    shadeBonePathologyZone(crescentSplit.fragCortical, new THREE.Vector3(-1.18 * s, 0.74 * s, -0.56 * s), 0.44 * s, '#c8424f', 0.74);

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
    [-1.34 * s, 0.22 * s, -1.06 * s],
    [-0.76 * s, 1.24 * s, -0.46 * s],
    20,
    24,
    20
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
 * Carves a dramatic crescentic posterior acetabular wall fragment (~40% of posterior wall & rim)
 * cleanly out of the watertight right hemipelvis, exposing a real concave cancellous fracture bed!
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
    const zPlane = -0.04 * s + (x + 1.50 * s) * 0.18 + (y + 0.18 * s) * 0.14 + ripple;
    const dFront = z - zPlane;
    // Keep medial quadrilateral plate & ischial spine cleanly intact
    const dMedial = x - -1.16 * s;
    return smax(smax(dEllip, dFront, 0.03 * s), dMedial, 0.03 * s);
  };

  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-2.40 * s, -0.86 * s, -0.90 * s],
    [-0.90 * s, 0.50 * s, 0.30 * s],
    28,
    26,
    26
  );

  const split = runDualCsgSplit(hostGeo, cutterGeo);
  cutterGeo.dispose();

  if (split) {
    hostGeo.dispose();
    const bedCenter = new THREE.Vector3(-1.54 * s, -0.18 * s, -0.16 * s);
    shadeBonePathologyZone(split.hostCortical, bedCenter, 0.46 * s, '#c8424f', 0.80);
    shadeBonePathologyZone(split.fragCortical, bedCenter, 0.48 * s, '#cf6658', 0.72);
    csgPairCache.set(key, split);
    return cloneCsgPair(split);
  }

  const fallbackFrag = extractSurfaceNets(
    (x, y, z) => sdEllipsoid(x, y, z, -1.56 * s, -0.18 * s, -0.26 * s, 0.28 * s, 0.26 * s, 0.18 * s),
    [-1.92 * s, -0.52 * s, -0.52 * s],
    [-1.20 * s, 0.16 * s, 0.0],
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

// ============================================================================
// 5. Unified Scene-Descriptor Builder for All 8 Pelvis & Acetabulum Types
//    anatomicalGroup: 'primary'   -> Pelvic Ring (Sacrum, Bilateral Hemipelves, Pubic Symphysis)
//    anatomicalGroup: 'secondary' -> Acetabulum & Ligaments (Acetabular Cup, Translucent Femoral
//                                    Head, SI / Sacrospinous / Sacrotuberous Ligaments, CSG Fragments)
// ============================================================================

export function buildPelvisPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;
  const specs: SculptedPartSpec[] = [];

  const isApc1 = typeId === 'APC-I';
  const isApc2 = typeId === 'APC-II';
  const isApc3 = typeId === 'APC-III';
  const isLc1 = typeId === 'LC-I';
  const isLc2 = typeId === 'LC-II';
  const isVertShear = typeId === 'Vertical-Shear';
  const isPostWall = typeId === 'Acetabular-Post-Wall';

  // Rigid-body displacement & rotation of the right hemipelvis (and its attached acetabular cup & head!)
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
    rDispPos = [-0.24 * S, 0, 0.18 * S];
    rDispRot = [0, -0.26, 0];
  } else if (isApc3) {
    // Complete hemipelvic disruption: anterior + posterior SI rupture + lateral/posterior separation
    rDispPos = [-0.50 * S, 0.12 * S, 0.08 * S];
    rDispRot = [0, -0.32, 0.04];
  } else if (isLc1) {
    // Subtle internal rotation compressing right sacral ala (stable impaction!)
    rDispPos = [0.10 * S, 0.02 * S, -0.06 * S];
    rDispRot = [0, 0.11, -0.03];
  } else if (isLc2) {
    // Internal rotation of anterior hemipelvis pivoting off the tethered posterior iliac crescent fragment
    rDispPos = [0.16 * S, -0.03 * S, -0.15 * S];
    rDispRot = [0, 0.21, -0.05];
  } else if (isVertShear) {
    // Malgaigne / Vertical Shear: unmistakable cranial (+Y, ~32 mm) hemipelvic migration!
    rDispPos = [-0.14 * S, 0.56 * S, -0.12 * S];
    rDispRot = [0.04, -0.06, -0.05];
  }

  const rightMoves = isApc1 || isApc2 || isApc3 || isLc1 || isLc2 || isVertShear;

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP ('primary' = Pelvic Ring): Sacrum, Left & Right Hemipelves, Symphysis
  // --------------------------------------------------------------------------

  // Central Sacrum (with direct pathology shading on right sacral ala in LC-I, APC-III, Vertical-Shear)
  const sacrumGeo = buildSacrumGeometry(S);
  if (isLc1) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.66 * S, 0.68 * S, -0.58 * S), 0.44 * S, '#c85842', 0.82);
  } else if (isApc3 || isVertShear) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.78 * S, 0.62 * S, -0.68 * S), 0.46 * S, '#c8424f', 0.78);
  } else if (isApc2) {
    shadeBonePathologyZone(sacrumGeo, new THREE.Vector3(-0.74 * S, 0.64 * S, -0.54 * S), 0.36 * S, '#d06a50', 0.58);
  }
  specs.push({
    id: 'sacrum',
    label: isLc1 ? 'Sacrum (Right Sacral Ala Impaction)' : 'Sacrum (S1–S5 & Alae)',
    corticalGeo: sacrumGeo,
    cancellousGeo: null,
    colorHex: '#ede5d6',
    defaultColorHex: '#ede5d6',
    explodePos: [0, 0.32 * S, -0.68 * S],
    pinSublabel: isLc1 ? 'Sacral ala crush zone' : undefined,
    anatomicalGroup: 'primary',
  });

  // Intact Contralateral Left Hemipelvis (+X)
  const leftHemiGeo = buildHemipelvisGeometry('left', S);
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
  if (isLc1) {
    const lc1Csg = carveRightPubicRamiFracture(S);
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

    // CSG-Carved Ipsilateral Horizontal Pubic Rami Fracture Fragment (Secondary / Active Fragment)
    specs.push({
      id: 'right-pubic-rami-frag',
      label: 'Horizontal Superior & Inferior Pubic Rami Fragment',
      corticalGeo: lc1Csg.fragCortical,
      cancellousGeo: lc1Csg.fragCancellous,
      colorHex: '#d44854',
      defaultColorHex: '#ede5d6',
      displacedPos: [0.18 * S, -0.04 * S, -0.10 * S],
      displacedRot: [0.06, 0.16, 0.05],
      explodePos: [-0.34 * S, -0.26 * S, 0.62 * S],
      pinSublabel: 'Horizontal rami fractures (medial override)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isLc2) {
    const lc2Csg = carveLc2CrescentAndRami(S);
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
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    // CSG-Carved Posterior Iliac Wing Crescent Fragment (remains tethered to intact posterior SI!)
    specs.push({
      id: 'iliac-crescent-frag',
      label: 'Posterior Iliac Wing Crescent Fragment',
      corticalGeo: lc2Csg.crescentCortical,
      cancellousGeo: lc2Csg.crescentCancellous,
      colorHex: '#d44854',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.03 * S, 0.02 * S, -0.04 * S],
      explodePos: [-0.46 * S, 0.34 * S, -0.62 * S],
      pinSublabel: 'Crescent fragment tethered to sacrum',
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
      colorHex: '#d96c5b',
      defaultColorHex: '#ede5d6',
      displacedPos: [0.22 * S, -0.05 * S, -0.12 * S],
      displacedRot: [0.06, 0.18, 0.06],
      explodePos: [-0.30 * S, -0.28 * S, 0.64 * S],
      pinSublabel: 'Ipsilateral rami fractures',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isPostWall) {
    const pwCsg = carveAcetabularPosteriorWall(S);
    specs.push({
      id: 'right-hemipelvis',
      label: 'Right Hemipelvis (Posterior Wall Defect)',
      corticalGeo: pwCsg.hostCortical,
      cancellousGeo: pwCsg.hostCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [-0.66 * S, 0, 0.14 * S],
      anatomicalGroup: 'primary',
    });

    // CSG-Carved Letournel Crescentic Posterior Acetabular Wall Fragment!
    // Leave isPathologyAccent false so cortical vertex-color fracture shading (shadeBonePathologyZone)
    // and exposed cancellous trabecular bone face render crisply in Museum Ivory mode!
    specs.push({
      id: 'acetabular-post-wall-frag',
      label: 'Posterior Acetabular Wall Fragment (Letournel)',
      corticalGeo: pwCsg.fragCortical,
      cancellousGeo: pwCsg.fragCancellous,
      colorHex: '#d87664',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.26 * S, 0.26 * S, -0.38 * S],
      displacedRot: [-0.22, 0.32, 0.16],
      explodePos: [-0.94 * S, 0.38 * S, -0.64 * S],
      pinSublabel: 'Displaced crescentic posterior wall',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else {
    const rightHemiGeo = buildHemipelvisGeometry('right', S);
    if (isApc1) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.56 * S, 0.98 * S), 0.34 * S, '#d6884c', 0.65);
    } else if (isApc2) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.56 * S, 0.98 * S), 0.38 * S, '#c8424f', 0.78);
      blendAdditionalBoneZone(rightHemiGeo, new THREE.Vector3(-0.96 * S, 0.60 * S, -0.58 * S), 0.36 * S, '#c8424f', 0.72);
    } else if (isApc3 || isVertShear) {
      shadeBonePathologyZone(rightHemiGeo, new THREE.Vector3(-0.96 * S, 0.62 * S, -0.74 * S), 0.48 * S, '#c8424f', 0.80);
      blendAdditionalBoneZone(rightHemiGeo, new THREE.Vector3(-0.14 * S, -0.58 * S, 0.98 * S), 0.38 * S, '#c8424f', 0.76);
    }
    specs.push({
      id: 'right-hemipelvis',
      label: isApc2
        ? 'Right Hemipelvis (Open-Book External Rotation)'
        : isApc3
          ? 'Right Hemipelvis (Complete SI Disruption)'
          : isVertShear
            ? 'Right Hemipelvis (Cranial Vertical Shear)'
            : isApc1
              ? 'Right Hemipelvis (Symphyseal Widening < 2.5 cm)'
              : 'Right Hemipelvis (Ilium, Pubis & Ischium)',
      corticalGeo: rightHemiGeo,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: rDispPos,
      displacedRot: rDispRot,
      explodePos: [-0.72 * S, isVertShear ? 0.34 * S : 0, 0.14 * S],
      pinSublabel: isVertShear
        ? 'Cranial (+Y) migration > 2.5 cm'
        : isApc2
          ? 'Open-book > 2.5 cm diastasis'
          : isApc3
            ? 'Complete SI + symphyseal dislocation'
            : undefined,
      isCutoutFragment: rightMoves,
      anatomicalGroup: 'primary',
    });
  }

  // Pubic Symphysis Fibrocartilage Disc (Primary Pelvic Ring)
  const symphysisTorn = isApc2 || isApc3 || isVertShear;
  const symphysisStretched = isApc1;
  specs.push({
    id: 'pubic-symphysis',
    label: symphysisTorn
      ? 'Disrupted Pubic Symphysis (> 2.5 cm Diastasis)'
      : symphysisStretched
        ? 'Stretched Pubic Symphysis (< 2.5 cm)'
        : 'Pubic Symphysis Fibrocartilage Disc',
    corticalGeo: buildPubicSymphysisDisc(symphysisTorn, S),
    cancellousGeo: null,
    colorHex: symphysisTorn ? '#d44854' : symphysisStretched ? '#d6884c' : '#bcc7ba',
    defaultColorHex: symphysisTorn ? '#d44854' : symphysisStretched ? '#d6884c' : '#bcc7ba',
    displacedPos: isVertShear
      ? [-0.06 * S, 0.24 * S, 0]
      : isApc2 || isApc3
        ? [-0.12 * S, 0, 0.04 * S]
        : [0, 0, 0],
    displacedScale: isApc1 ? [1.75, 0.92, 0.95] : symphysisTorn ? [1.25, 0.85, 0.90] : [1, 1, 1],
    explodePos: [0, -0.18 * S, 0.56 * S],
    pinSublabel: isApc1
      ? 'Diastasis < 2.5 cm (stable)'
      : isApc2 || isApc3
        ? 'Diastasis > 2.5 cm'
        : isVertShear
          ? 'Vertical symphyseal step-off'
          : undefined,
    isPathologyAccent: symphysisTorn || symphysisStretched,
    isCutoutFragment: symphysisTorn || symphysisStretched,
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP ('secondary' = Acetabulum & Ligaments):
  //    Acetabular Cup, Translucent Femoral Head, SI / Pelvic Floor Ligaments, Accents
  // --------------------------------------------------------------------------

  // Deep Hemispherical Right Acetabular Lunate Articular Cup
  specs.push({
    id: 'right-acetabular-cup',
    label: isPostWall
      ? 'Right Acetabular Cup (Posterior Wall Deficiency)'
      : 'Right Acetabular Cup (Lunate Articular Surface)',
    corticalGeo: buildRightAcetabularLunateCup(isPostWall, S),
    cancellousGeo: null,
    colorHex: isPostWall ? '#d6884c' : '#b7c7cc',
    defaultColorHex: isPostWall ? '#d6884c' : '#b7c7cc',
    displacedPos: rDispPos,
    displacedRot: rDispRot,
    explodePos: [-0.84 * S, -0.06 * S, 0.22 * S],
    isPathologyAccent: isPostWall,
    isCutoutFragment: rightMoves,
    anatomicalGroup: 'secondary',
  });

  // Translucent Right Femoral Head Silhouette (`opacity: 0.24`, bright legible ice-ivory)
  const femoralDispPos: [number, number, number] = isPostWall
    ? [-0.16 * S, 0.24 * S, -0.36 * S]
    : rDispPos;
  const femoralDispRot: [number, number, number] = isPostWall
    ? [-0.12, 0.14, 0.08]
    : rDispRot;
  specs.push({
    id: 'right-femoral-head',
    label: isPostWall
      ? 'Right Femoral Head (Posterior Subluxation)'
      : 'Right Femoral Head Silhouette (Congruent)',
    corticalGeo: buildRightFemoralHeadSilhouette(S),
    cancellousGeo: null,
    colorHex: '#ced8e2',
    defaultColorHex: '#ced8e2',
    opacity: 0.24,
    displacedPos: femoralDispPos,
    displacedRot: femoralDispRot,
    explodePos: [-1.18 * S, -0.22 * S, 0.28 * S],
    pinSublabel: isPostWall ? 'Posterosuperior hip subluxation' : undefined,
    isCutoutFragment: isPostWall || rightMoves,
    anatomicalGroup: 'secondary',
  });

  // LC-I Sacral Ala Impaction Crush Accent
  if (isLc1) {
    specs.push({
      id: 'sacral-ala-impaction',
      label: 'Right Sacral Ala Impaction Buckle (LC-I)',
      corticalGeo: buildSacralAlaImpactionAccent(S),
      cancellousGeo: null,
      colorHex: '#d6884c',
      defaultColorHex: '#d6884c',
      displacedPos: [0.04 * S, 0, -0.03 * S],
      displacedScale: [0.92, 1.04, 1.06],
      explodePos: [-0.28 * S, 0.34 * S, -0.44 * S],
      pinSublabel: 'Anterior sacral ala impaction',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // Right-Sided Pelvic Ring Ligaments (pathologic side — crisp intact vs torn states!)
  const antSiTorn = isApc2 || isApc3 || isVertShear;
  const postSiTorn = isApc3 || isVertShear;
  const pelvicFloorTorn = isApc2 || isApc3 || isVertShear;

  specs.push({
    id: 'anterior-si-ligament-right',
    label: antSiTorn
      ? 'Torn Right Anterior SI Ligament'
      : isApc1
        ? 'Stretched Right Anterior SI Ligament'
        : 'Right Anterior Sacroiliac Ligament',
    corticalGeo: buildPelvicLigamentBand('ant-si', 'right', antSiTorn, S),
    cancellousGeo: null,
    colorHex: antSiTorn ? '#d44854' : isApc1 ? '#d6a354' : '#9fb4a6',
    defaultColorHex: antSiTorn ? '#d44854' : isApc1 ? '#d6a354' : '#9fb4a6',
    displacedPos: antSiTorn ? [-0.10 * S, isVertShear ? 0.24 * S : 0, 0.05 * S] : [0, 0, 0],
    explodePos: [-0.46 * S, 0.24 * S, -0.18 * S],
    pinSublabel: antSiTorn ? 'Anterior SI rupture' : undefined,
    isPathologyAccent: antSiTorn || isApc1,
    isCutoutFragment: antSiTorn,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'posterior-si-ligament-right',
    label: postSiTorn
      ? 'Torn Right Posterior SI Ligament Complex'
      : isApc2
        ? 'Intact Right Posterior SI Hinge (APC-II)'
        : 'Right Posterior Sacroiliac Ligament Complex',
    corticalGeo: buildPelvicLigamentBand('post-si', 'right', postSiTorn, S),
    cancellousGeo: null,
    colorHex: postSiTorn ? '#d44854' : isApc2 ? '#6db38b' : '#94ab9c',
    defaultColorHex: postSiTorn ? '#d44854' : isApc2 ? '#6db38b' : '#94ab9c',
    displacedPos: postSiTorn ? [-0.14 * S, isVertShear ? 0.26 * S : 0.04 * S, -0.08 * S] : [0, 0, 0],
    explodePos: [-0.46 * S, 0.26 * S, -0.84 * S],
    pinSublabel: postSiTorn
      ? 'Complete posterior SI tear'
      : isApc2
        ? 'Intact posterior SI hinge'
        : undefined,
    isPathologyAccent: postSiTorn || isApc2,
    isCutoutFragment: postSiTorn,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrospinous-ligament-right',
    label: pelvicFloorTorn ? 'Torn Right Sacrospinous Ligament' : 'Right Sacrospinous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrospinous', 'right', pelvicFloorTorn, S),
    cancellousGeo: null,
    colorHex: pelvicFloorTorn ? '#d44854' : '#a8b7aa',
    defaultColorHex: pelvicFloorTorn ? '#d44854' : '#a8b7aa',
    displacedPos: pelvicFloorTorn ? [-0.08 * S, isVertShear ? 0.22 * S : 0, 0.04 * S] : [0, 0, 0],
    explodePos: [-0.42 * S, -0.14 * S, -0.62 * S],
    pinSublabel: pelvicFloorTorn ? 'Sacrospinous tear' : undefined,
    isPathologyAccent: pelvicFloorTorn,
    isCutoutFragment: pelvicFloorTorn,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrotuberous-ligament-right',
    label: pelvicFloorTorn ? 'Torn Right Sacrotuberous Ligament' : 'Right Sacrotuberous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrotuberous', 'right', pelvicFloorTorn, S),
    cancellousGeo: null,
    colorHex: pelvicFloorTorn ? '#d44854' : '#a2b2a4',
    defaultColorHex: pelvicFloorTorn ? '#d44854' : '#a2b2a4',
    displacedPos: pelvicFloorTorn ? [-0.08 * S, isVertShear ? 0.26 * S : -0.02 * S, -0.04 * S] : [0, 0, 0],
    explodePos: [-0.44 * S, -0.34 * S, -0.66 * S],
    pinSublabel: pelvicFloorTorn ? 'Sacrotuberous tear' : undefined,
    isPathologyAccent: pelvicFloorTorn,
    isCutoutFragment: pelvicFloorTorn,
    anatomicalGroup: 'secondary',
  });

  // Contralateral Left-Sided Reference Ligaments (always intact sage-ivory tone)
  specs.push({
    id: 'anterior-si-ligament-left',
    label: 'Left Anterior Sacroiliac Ligament',
    corticalGeo: buildPelvicLigamentBand('ant-si', 'left', false, S),
    cancellousGeo: null,
    colorHex: '#9fb4a6',
    defaultColorHex: '#9fb4a6',
    explodePos: [0.44 * S, 0.24 * S, -0.18 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'posterior-si-ligament-left',
    label: 'Left Posterior Sacroiliac Ligament Complex',
    corticalGeo: buildPelvicLigamentBand('post-si', 'left', false, S),
    cancellousGeo: null,
    colorHex: '#94ab9c',
    defaultColorHex: '#94ab9c',
    explodePos: [0.44 * S, 0.26 * S, -0.84 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrospinous-ligament-left',
    label: 'Left Sacrospinous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrospinous', 'left', false, S),
    cancellousGeo: null,
    colorHex: '#a8b7aa',
    defaultColorHex: '#a8b7aa',
    explodePos: [0.42 * S, -0.14 * S, -0.62 * S],
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'sacrotuberous-ligament-left',
    label: 'Left Sacrotuberous Ligament',
    corticalGeo: buildPelvicLigamentBand('sacrotuberous', 'left', false, S),
    cancellousGeo: null,
    colorHex: '#a2b2a4',
    defaultColorHex: '#a2b2a4',
    explodePos: [0.44 * S, -0.34 * S, -0.66 * S],
    anatomicalGroup: 'secondary',
  });

  return specs;
}
