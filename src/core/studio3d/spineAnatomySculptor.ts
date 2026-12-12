import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import type { SculptedPartSpec } from './hipAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher (Lumbar Spine L4–L5 Studio)
// Produces 100% watertight, manifold, outward-wound, zero-facet lumbar
// osteology (L4 & L5 kidney-shaped bodies, concave endplates, pedicles,
// transverse processes, articular facets, pars interarticularis, laminae,
// oblique spinous processes) with analytic gradient normals (∇SDF) so
// three-bvh-csg carves razor-clean bilateral pars defects ("Scottie Dog
// collar") and L5 vertebral burst retropulsion wedges with zero inverted faces.
// ============================================================================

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

function sdEllipse2D(x: number, z: number, cx: number, cz: number, rx: number, rz: number): number {
  const dx = x - cx;
  const dz = z - cz;
  const k0 = Math.hypot(dx / rx, dz / rz);
  if (k0 < 1e-6) return -Math.min(rx, rz);
  const k1 = Math.hypot(dx / (rx * rx), dz / (rz * rz));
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
// Osteologic Pathology Shading Directly Onto Cortical Bone / Neural Tissue
// ============================================================================

function shadeSurfaceZone(
  geo: THREE.BufferGeometry,
  zoneCenter: THREE.Vector3,
  zoneRadius: number,
  baseHex: string,
  pathologyHex: string,
  strength = 0.78
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const existing = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  const base = new THREE.Color(baseHex);
  const warmMid = base.clone().lerp(new THREE.Color(pathologyHex), 0.45);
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
// L4–L5 Lumbar Spine Motion Segment Coordinate System (mmPerUnit = 32.0)
//   +Y = Superior (L4 above, cranial)
//   -Y = Inferior (L5 below, caudal)
//   +Z = Anterior (kidney-shaped vertebral bodies, ALL)
//   -Z = Posterior (spinal canal, lamina, facet joints, oblique spinous process)
//   -X = Patient's Right (pathologic side: right L4 exiting & L5 traversing roots)
//   +X = Patient's Left (normal contralateral reference side)
// ============================================================================

const Z_BODY = 0.34;
const RX_BODY = 0.72;
const RZ_BODY = 0.53;
const HALF_DISC_H = 0.19;
const BODY_H = 0.88;
const Y_L4_CENTER = HALF_DISC_H + BODY_H * 0.5; // +0.63
const Y_L5_CENTER = -(HALF_DISC_H + BODY_H * 0.5); // -0.63
const Z_CANAL = -0.42;

/** Concave central vertebral endplate dish shared mathematically by L4, L5 & Disc. */
function endplateBowlOffset(x: number, z: number, s: number): number {
  const nx = x / (0.58 * s);
  const nz = (z - Z_BODY * s) / (0.44 * s);
  return 0.044 * s * Math.exp(-(nx * nx + nz * nz) * 1.45);
}

/** Exact smooth reniform (kidney-shaped) 2D lumbar vertebral body SDF in XZ. */
function sdKidneyBody2D(x: number, z: number, s: number, scaleMult = 1.0): number {
  const rx = RX_BODY * s * scaleMult;
  const rz = RZ_BODY * s * scaleMult;
  const cz = Z_BODY * s;
  const dOuter = sdEllipse2D(x, z, 0, cz, rx, rz);
  // Subtle concave posterior wall embracing the anterior spinal canal
  const dPostConcav = sdEllipse2D(x, z, 0, cz - rz * 1.16, rx * 0.46, rz * 0.38);
  return smax(dOuter, -dPostConcav, 0.13 * s);
}

/** Evaluates anterior complex (vertebral body + pedicles + transverse processes) SDF. */
function lumbarAnteriorSdf(
  x: number,
  y: number,
  z: number,
  yCenter: number,
  isL5: boolean,
  s: number
): number {
  const halfH = BODY_H * 0.5 * s;
  const uY = Math.max(-1, Math.min(1, (y - yCenter) / halfH));
  // Subtle hourglass mid-body cortical waisting with crisp superior & inferior ring apophyses
  const waist = 1.0 - 0.088 * (1 - uY * uY);
  const levelWidth = isL5 ? 1.03 : 0.99;

  // 1. Kidney-shaped lumbar vertebral body
  const dBodyXZ = sdKidneyBody2D(x, z, s, waist * levelWidth);
  const bowl = endplateBowlOffset(x, z, s);
  const yTop = yCenter + halfH - bowl;
  const yBot = yCenter - halfH + bowl;
  const dBodyY = Math.max(y - yTop, yBot - y);
  let d = smax(dBodyXZ, dBodyY, 0.058 * s);

  // 2. Bilateral stout lumbar pedicles in the superior half of the vertebral body
  const pedY = yCenter + 0.11 * s;
  const ax = Math.abs(x);
  const dPedicle = sdTaperedCapsule(
    ax, y, z,
    0.42 * s, pedY, -0.04 * s,
    0.45 * s, pedY, -0.52 * s,
    (isL5 ? 0.15 : 0.14) * s,
    (isL5 ? 0.138 : 0.128) * s
  );
  d = smin(d, dPedicle, 0.085 * s);

  // 3. Bilateral transverse processes sweeping laterally & slightly posteriorly
  // Flatten Z slightly for authentic ribbon/blade lumbar transverse process profile (1-Lipschitz scaled)
  const tpZ = (z + 0.54 * s) * 1.35 - 0.54 * s;
  const dTp =
    sdTaperedCapsule(
      ax, y, tpZ,
      0.44 * s, pedY, -0.49 * s,
      (isL5 ? 1.30 : 1.24) * s, pedY + 0.04 * s, -0.64 * s,
      (isL5 ? 0.12 : 0.105) * s,
      (isL5 ? 0.072 : 0.062) * s
    ) / 1.35;
  d = smin(d, dTp, 0.075 * s);

  // Carve smooth anterior margin of central spinal canal so posterior body rim stays crisp
  const dCanalTrim = sdEllipse2D(x, z, 0, Z_CANAL * s, 0.30 * s, 0.22 * s);
  d = smax(d, -dCanalTrim, 0.045 * s);

  return d;
}

/** Evaluates posterior neural arch (SAP, pars interarticularis, IAP, laminae, oblique spinous process) SDF. */
function lumbarPosteriorArchSdf(
  x: number,
  y: number,
  z: number,
  yCenter: number,
  isL5: boolean,
  s: number
): number {
  const ax = Math.abs(x);
  const pedY = yCenter + 0.11 * s;

  // 1. Superior Articular Processes (SAP) rising cranially from pedicle-TP junction
  const dSap = sdTaperedCapsule(
    ax, y, z,
    0.44 * s, pedY + 0.04 * s, -0.53 * s,
    0.43 * s, yCenter + 0.56 * s, -0.58 * s,
    0.115 * s,
    0.095 * s
  );

  // 2. Pars Interarticularis ("Scottie Dog Neck") — oblique bridge from pedicle/SAP down to lamina/IAP
  const dPars = sdTaperedCapsule(
    ax, y, z,
    0.45 * s, pedY, -0.51 * s,
    0.37 * s, yCenter - 0.22 * s, -0.64 * s,
    0.112 * s,
    0.102 * s
  );

  // 3. Inferior Articular Processes (IAP) descending to articulate inside subjacent SAP
  const dIap = sdTaperedCapsule(
    ax, y, z,
    0.36 * s, yCenter - 0.18 * s, -0.64 * s,
    0.32 * s, yCenter - 0.54 * s, -0.66 * s,
    0.102 * s,
    0.088 * s
  );

  // 4. Curved Bilateral Laminae forming the posterior roof of the spinal canal
  const dLaminaUpper = sdTaperedCapsule(
    ax, y, z,
    0.41 * s, yCenter - 0.02 * s, -0.62 * s,
    0.02 * s, yCenter - 0.10 * s, -0.82 * s,
    0.105 * s,
    0.105 * s
  );
  const dLaminaLower = sdTaperedCapsule(
    ax, y, z,
    0.37 * s, yCenter - 0.24 * s, -0.65 * s,
    0.02 * s, yCenter - 0.28 * s, -0.84 * s,
    0.102 * s,
    0.102 * s
  );
  const dLamina = smin(dLaminaUpper, dLaminaLower, 0.09 * s);

  // 5. Oblique hatchet-shaped lumbar Spinous Process (tall in Y, sleek in X, angling posteriorly & slightly downward)
  const spX = x * 1.45;
  const dSpinousTop = sdTaperedCapsule(
    spX, y, z,
    0, yCenter - 0.08 * s, -0.80 * s,
    0, yCenter - 0.24 * s, (isL5 ? -1.26 : -1.36) * s,
    0.115 * s,
    0.088 * s
  );
  const dSpinousBot = sdTaperedCapsule(
    spX, y, z,
    0, yCenter - 0.26 * s, -0.82 * s,
    0, yCenter - 0.42 * s, (isL5 ? -1.24 : -1.34) * s,
    0.112 * s,
    0.085 * s
  );
  const dSpinous = smin(dSpinousTop, dSpinousBot, 0.085 * s) / 1.45;

  let d = smin(dSap, dPars, 0.065 * s);
  d = smin(d, dIap, 0.065 * s);
  d = smin(d, dLamina, 0.075 * s);
  d = smin(d, dSpinous, 0.08 * s);

  // Keep central spinal canal interior 100% smooth and unobstructed around thecal sac
  const dCanal = sdEllipse2D(x, z, 0, Z_CANAL * s, 0.31 * s, 0.23 * s);
  d = smax(d, -dCanal, 0.048 * s);

  return d;
}

// Module-level base geometry caches (cloned on demand so each pathology gets crisp independent shading/CSG)
const vertebraCache = new Map<string, THREE.BufferGeometry>();

function buildLumbarVertebraPart(
  level: 'L4' | 'L5',
  part: 'full' | 'anterior' | 'arch',
  scale = 1.0
): THREE.BufferGeometry {
  const key = `${level}-${part}-${scale.toFixed(2)}`;
  const cached = vertebraCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const isL5 = level === 'L5';
  const yCenter = (isL5 ? Y_L5_CENTER : Y_L4_CENTER) * s;

  let sdf: SdfFn;
  let minB: [number, number, number];
  let maxB: [number, number, number];
  let nx: number;
  let ny: number;
  let nz: number;

  if (part === 'full') {
    sdf = (x, y, z) => {
      const dAnt = lumbarAnteriorSdf(x, y, z, yCenter, isL5, s);
      const dPost = lumbarPosteriorArchSdf(x, y, z, yCenter, isL5, s);
      return smin(dAnt, dPost, 0.068 * s);
    };
    minB = [-1.46 * s, yCenter - 0.72 * s, -1.52 * s];
    maxB = [1.46 * s, yCenter + 0.74 * s, 1.04 * s];
    nx = 66;
    ny = 46;
    nz = 62;
  } else if (part === 'anterior') {
    sdf = (x, y, z) => lumbarAnteriorSdf(x, y, z, yCenter, isL5, s);
    minB = [-1.46 * s, yCenter - 0.56 * s, -0.88 * s];
    maxB = [1.46 * s, yCenter + 0.58 * s, 1.04 * s];
    nx = 62;
    ny = 42;
    nz = 50;
  } else {
    sdf = (x, y, z) => lumbarPosteriorArchSdf(x, y, z, yCenter, isL5, s);
    minB = [-0.68 * s, yCenter - 0.72 * s, -1.52 * s];
    maxB = [0.68 * s, yCenter + 0.74 * s, -0.34 * s];
    nx = 40;
    ny = 44;
    nz = 44;
  }

  const geo = extractSurfaceNets(sdf, minB, maxB, nx, ny, nz);
  vertebraCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// Flush Conformal L4–L5 Intervertebral Disc (Annulus Fibrosus + Nucleus Pulposus)
// ============================================================================

interface DiscShapeOptions {
  bulgeRadial?: number;       // Symmetric circumferential (>25% / >90 deg) annular bulge
  heightScale?: number;       // Mild degenerative disc height narrowing (e.g. 0.86)
  posteriorShearZ?: number;   // Shear top endplate anteriorly in Grade II spondylolisthesis
  annularTearNotch?: boolean; // Subtle posterolateral annular fissure defect for Sequestration
}

function buildIntervertebralDisc(
  isNucleus: boolean,
  scale = 1.0,
  opts: DiscShapeOptions = {}
): THREE.BufferGeometry {
  const s = scale;
  const bulge = (opts.bulgeRadial ?? 0) * s;
  const hScale = opts.heightScale ?? 1.0;
  const shearTopZ = (opts.posteriorShearZ ?? 0) * s;
  const rMult = isNucleus ? 0.56 : 0.99;

  const discSdf: SdfFn = (x, y, z) => {
    // Smooth linear shear from L5 superior endplate (t=0) to L4 inferior endplate (t=1)
    const tH = Math.max(0, Math.min(1, (y + HALF_DISC_H * s) / (2 * HALF_DISC_H * s)));
    const zEff = z - shearTopZ * tH;

    // Slight convex peripheral barreling of outer lamellar annulus fibrosus
    const midY = 1 - Math.pow(Math.max(-1, Math.min(1, y / (HALF_DISC_H * s * hScale))), 2);
    const barrel = (isNucleus ? 0.032 : 0.055) * s * midY;

    // Circumferential >120 deg posterior/posterolateral bulge for Disc-Bulge
    let bulgeExtra = 0;
    if (bulge > 0 && !isNucleus) {
      const ang = Math.atan2(zEff - Z_BODY * s, x); // -PI/2 is pure posterior
      const postWeight = Math.max(0, -Math.sin(ang)); // broad across entire posterior 180 deg arc!
      bulgeExtra = bulge * (0.48 + 0.62 * Math.pow(postWeight, 0.75)) * (0.55 + 0.45 * midY);
    }

    const czShift = isNucleus ? -0.03 * s : 0;
    const dXZ = sdKidneyBody2D(x, zEff - czShift, s, rMult) - barrel - bulgeExtra;

    const bowl = endplateBowlOffset(x, zEff, s);
    // Tiny 0.005 overlap into concave endplates ensures 100% flush contact with zero gap
    const yTop = (HALF_DISC_H * hScale * s + bowl + (isNucleus ? -0.032 * s : 0.006 * s));
    const yBot = -(HALF_DISC_H * hScale * s + bowl + (isNucleus ? -0.032 * s : 0.006 * s));
    const dY = Math.max(y - yTop, yBot - y);

    let d = smax(dXZ, dY, (isNucleus ? 0.068 : 0.044) * s);

    // Subtle right posterolateral annular tear defect in Sequestration (visualizing the detached exit fissure!)
    if (opts.annularTearNotch && !isNucleus) {
      const dTear = sdSphere(x, y, zEff, -0.24 * s, -0.02 * s, -0.17 * s, 0.075 * s);
      d = smax(d, -dTear, 0.025 * s);
    }
    return d;
  };

  const pad = isNucleus ? 0.54 * s : (0.94 + bulge) * s;
  return extractSurfaceNets(
    discSdf,
    [-pad, -0.30 * s, -0.44 * s - bulge],
    [pad, 0.30 * s, 1.02 * s + Math.max(0, shearTopZ) + bulge],
    isNucleus ? 34 : 48,
    isNucleus ? 20 : 24,
    isNucleus ? 30 : 42
  );
}

// ============================================================================
// Focal Disc Herniation Pathology Meshes (Protrusion, Extrusion, Sequestration, Far-Lateral)
// ============================================================================

function buildFocalHerniationMesh(
  kind: 'Protrusion' | 'Extrusion' | 'Sequestration' | 'Far-Lateral',
  scale = 1.0
): THREE.BufferGeometry {
  const s = scale;

  if (kind === 'Protrusion') {
    // Broad-based right posterolateral (subarticular) disc protrusion: BASE WIDER THAN DOME!
    const sdf: SdfFn = (x, y, z) => {
      // Wide base anchored seamlessly into posterior right annulus
      const dBase = sdEllipsoid(x, y, z, -0.22 * s, -0.01 * s, -0.14 * s, 0.25 * s, 0.145 * s, 0.12 * s);
      // Smooth rounded posterolateral dome projecting into right lateral recess (narrower than base!)
      const dDome = sdEllipsoid(x, y, z, -0.24 * s, -0.02 * s, -0.26 * s, 0.145 * s, 0.115 * s, 0.135 * s);
      return smin(dBase, dDome, 0.065 * s);
    };
    return extractSurfaceNets(sdf, [-0.56 * s, -0.26 * s, -0.46 * s], [0.14 * s, 0.24 * s, 0.04 * s], 30, 24, 28);
  }

  if (kind === 'Extrusion') {
    // Narrow-necked right posterolateral disc EXTRUSION (DOME WIDER THAN NECK!) migrating caudally behind L5!
    const sdf: SdfFn = (x, y, z) => {
      // Narrow pedunculated annular fissure neck emerging from posterolateral disc
      const dNeck = sdTaperedCapsule(
        x, y, z,
        -0.21 * s, 0.0 * s, -0.12 * s,
        -0.24 * s, -0.08 * s, -0.28 * s,
        0.068 * s,
        0.062 * s
      );
      // Bulbous caudally-migrated extruded nuclear dome descending behind upper L5 body (>2x neck width!)
      const dDomeUpper = sdEllipsoid(x, y, z, -0.24 * s, -0.17 * s, -0.32 * s, 0.145 * s, 0.14 * s, 0.125 * s);
      const dDomeLower = sdEllipsoid(x, y, z, -0.25 * s, -0.33 * s, -0.31 * s, 0.125 * s, 0.15 * s, 0.11 * s);
      const dDome = smin(dDomeUpper, dDomeLower, 0.075 * s);
      return smin(dNeck, dDome, 0.048 * s);
    };
    return extractSurfaceNets(sdf, [-0.48 * s, -0.56 * s, -0.52 * s], [0.02 * s, 0.16 * s, -0.02 * s], 30, 36, 30);
  }

  if (kind === 'Sequestration') {
    // Complete FREE detached sequestered epidural disc fragment migrating caudally behind L5!
    const sdf: SdfFn = (x, y, z) => {
      const dMain = sdEllipsoid(x, y, z, -0.23 * s, -0.44 * s, -0.32 * s, 0.132 * s, 0.185 * s, 0.115 * s);
      const dLobe = sdEllipsoid(x, y, z, -0.20 * s, -0.57 * s, -0.34 * s, 0.095 * s, 0.11 * s, 0.095 * s);
      return smin(dMain, dLobe, 0.065 * s);
    };
    return extractSurfaceNets(sdf, [-0.44 * s, -0.76 * s, -0.52 * s], [-0.02 * s, -0.18 * s, -0.12 * s], 28, 32, 26);
  }

  // Far-Lateral (Foraminal / Extraforaminal) herniation projecting directly into right neural foramen -> hits EXITING L4 root!
  const sdf: SdfFn = (x, y, z) => {
    const dNeck = sdTaperedCapsule(
      x, y, z,
      -0.46 * s, 0.02 * s, -0.06 * s,
      -0.58 * s, 0.14 * s, -0.24 * s,
      0.088 * s,
      0.095 * s
    );
    const dForaminalDome = sdEllipsoid(x, y, z, -0.60 * s, 0.18 * s, -0.28 * s, 0.155 * s, 0.135 * s, 0.13 * s);
    return smin(dNeck, dForaminalDome, 0.06 * s);
  };
  return extractSurfaceNets(sdf, [-0.86 * s, -0.14 * s, -0.50 * s], [-0.30 * s, 0.40 * s, 0.10 * s], 30, 28, 28);
}

// ============================================================================
// Organic Thecal Sac (Cauda Equina) & Bilateral Exiting L4 / Traversing L5 Roots
// ============================================================================

interface ThecalIndent {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  depth: number;
}

function buildThecalSac(scale = 1.0, indent?: ThecalIndent, spondyloShiftTopZ = 0): THREE.BufferGeometry {
  const s = scale;
  const radialSegs = 40;
  const heightSegs = 52;
  const yTop = 1.28 * s;
  const yBot = -1.26 * s;
  const rxBase = 0.215 * s;
  const rzBase = 0.185 * s;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = yBot + v * (yTop - yBot);
    // Gentle smooth anterior shift above L4-L5 in spondylolisthesis (widened AP canal stays decompressed!)
    const sShift = spondyloShiftTopZ * (0.5 + 0.5 * Math.tanh((y - 0.12 * s) / (0.35 * s))) * 0.45;
    // Slight smooth end-taper at extreme cranial/caudal caps
    const capTaper =
      v < 0.04 ? Math.sin((v / 0.04) * Math.PI * 0.5)
      : v > 0.96 ? Math.sin(((1 - v) / 0.04) * Math.PI * 0.5)
      : 1.0;

    for (let ir = 0; ir <= radialSegs; ir++) {
      const u = ir / radialSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Subtle organic longitudinal cauda equina rootlet fluting along the dural sleeve
      const flute = 1.0 + 0.022 * Math.cos(6 * theta) + 0.012 * Math.sin(10 * theta + v * 3.0);
      let x = cosT * rxBase * flute * capTaper;
      let z = (Z_CANAL * s + sShift) + sinT * rzBase * flute * capTaper;

      // Apply authentic focal compression indentation on the anterior (+Z) / anterolateral wall!
      if (indent && sinT > -0.15) {
        const dx = (x - indent.x * s) / (indent.rx * s);
        const dy = (y - indent.y * s) / (indent.ry * s);
        const falloff = Math.exp(-(dx * dx + dy * dy));
        const frontMask = Math.max(0, (sinT + 0.15) / 1.15);
        z -= indent.depth * s * falloff * frontMask;
      }

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ir = 0; ir < radialSegs; ir++) {
      const a = iy * stride + ir;
      const b = a + 1;
      const c = (iy + 1) * stride + ir;
      const d = c + 1;
      // Verified outward winding: (c - a) = +Y, (b - a) = +theta -> (+Y) x (+theta) = outward radial!
      indices.push(a, c, b, b, c, d);
    }
  }

  // Cap top and bottom cleanly
  const botCenterIdx = positions.length / 3;
  positions.push(0, yBot, Z_CANAL * s);
  uvs.push(0.5, 0);
  for (let ir = 0; ir < radialSegs; ir++) {
    indices.push(botCenterIdx, ir, ir + 1);
  }

  const topCenterIdx = positions.length / 3;
  const topRing = heightSegs * stride;
  positions.push(0, yTop, Z_CANAL * s + spondyloShiftTopZ * 0.45);
  uvs.push(0.5, 1);
  for (let ir = 0; ir < radialSegs; ir++) {
    indices.push(topCenterIdx, topRing + ir + 1, topRing + ir);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sweeps a smooth organic tapered nerve root sleeve along a 3D CatmullRom path with an
 * authentic fusiform Dorsal Root Ganglion (DRG) swelling inside the neural foramen and
 * smooth hemispherical end-caps (zero harsh flat tube cuts!).
 */
function buildOrganicNerveRoot(
  points: THREE.Vector3[],
  baseRadius: number,
  drgT: number,
  drgBoost: number,
  radialSegs = 14,
  pathSegs = 36
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(pathSegs, false);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= pathSegs; i++) {
    const t = i / pathSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Smooth proximal shoulder flare, fusiform DRG swelling in foramen, gentle distal taper + rounded tip
    const shoulder = 1.0 + 0.34 * Math.exp(-Math.pow(t / 0.14, 2));
    const drg = 1.0 + drgBoost * Math.exp(-Math.pow((t - drgT) / 0.12, 2));
    const distalTaper = 1.0 - 0.24 * t;
    const tipCap = t > 0.94 ? Math.max(0.06, Math.cos(((t - 0.94) / 0.06) * Math.PI * 0.48)) : 1.0;
    const r = baseRadius * shoulder * drg * distalTaper * tipCap;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      positions.push(
        pt.x + (N.x * cosA + B.x * sinA) * r,
        pt.y + (N.y * cosA + B.y * sinA) * r,
        pt.z + (N.z * cosA + B.z * sinA) * r
      );
      uvs.push(t, j / radialSegs);
    }
  }

  const stride = radialSegs + 1;
  // Verify outward winding on first quad
  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
  const triN = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const outRef = p0.clone().sub(points[0]);
  const flip = triN.dot(outRef) < 0;

  for (let i = 0; i < pathSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      if (!flip) indices.push(a, b, c, b, d, c);
      else indices.push(a, c, b, b, c, d);
    }
  }

  // Cap distal tip cleanly
  const tipCenterIdx = positions.length / 3;
  const endPt = points[points.length - 1];
  positions.push(endPt.x, endPt.y, endPt.z);
  uvs.push(1, 0.5);
  const lastRing = pathSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    if (!flip) indices.push(tipCenterIdx, lastRing + j, lastRing + j + 1);
    else indices.push(tipCenterIdx, lastRing + j + 1, lastRing + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds an Exiting L4 Nerve Root coursing directly under the L4 pedicle through the L4–L5 neural foramen. */
function buildL4ExitingRoot(
  side: 'right' | 'left',
  scale = 1.0,
  compressedByFarLateral = false
): THREE.BufferGeometry {
  const s = scale;
  const sx = side === 'right' ? -1 : 1;
  const liftY = compressedByFarLateral ? 0.12 * s : 0;
  const pushZ = compressedByFarLateral ? -0.11 * s : 0;

  const pts = [
    new THREE.Vector3(sx * 0.14 * s, 0.44 * s, -0.40 * s),
    new THREE.Vector3(sx * 0.34 * s, 0.36 * s + liftY * 0.4, -0.36 * s + pushZ * 0.35),
    // Directly inside upper keyhole of L4–L5 neural foramen beneath L4 pedicle (DRG sits here!)
    new THREE.Vector3(sx * 0.58 * s, 0.25 * s + liftY, -0.31 * s + pushZ),
    new THREE.Vector3(sx * 0.88 * s, 0.10 * s + liftY * 0.55, -0.22 * s + pushZ * 0.5),
    new THREE.Vector3(sx * 1.18 * s, -0.06 * s, -0.10 * s),
  ];
  return buildOrganicNerveRoot(pts, 0.056 * s, 0.52, 0.32);
}

/** Builds a Traversing L5 Nerve Root descending directly behind the posterolateral L4–L5 disc! */
function buildL5TraversingRoot(
  side: 'right' | 'left',
  scale = 1.0,
  compressionMode: 'none' | 'protrusion' | 'extrusion' | 'sequestration' = 'none'
): THREE.BufferGeometry {
  const s = scale;
  const sx = side === 'right' ? -1 : 1;

  const pushDiscZ =
    compressionMode === 'protrusion' ? -0.10 * s
    : compressionMode === 'extrusion' ? -0.14 * s
    : compressionMode === 'sequestration' ? -0.05 * s
    : 0;
  const pushCaudalZ =
    compressionMode === 'extrusion' ? -0.15 * s
    : compressionMode === 'sequestration' ? -0.14 * s
    : 0;
  const pushLatX =
    compressionMode === 'extrusion' || compressionMode === 'sequestration' ? sx * 0.07 * s
    : compressionMode === 'protrusion' ? sx * 0.04 * s
    : 0;

  const pts = [
    new THREE.Vector3(sx * 0.14 * s, 0.20 * s, -0.36 * s),
    // Directly behind posterolateral L4–L5 intervertebral disc (subarticular lateral recess!)
    new THREE.Vector3(sx * 0.25 * s + pushLatX * 0.7, -0.04 * s, -0.29 * s + pushDiscZ),
    // Medial to L5 pedicle (retro-vertebral epidural zone where extrusions/sequestrations compress L5!)
    new THREE.Vector3(sx * 0.29 * s + pushLatX, -0.44 * s, -0.32 * s + pushCaudalZ),
    // Exiting inferiorly beneath L5 pedicle (L5–S1 foramen)
    new THREE.Vector3(sx * 0.58 * s, -0.82 * s, -0.28 * s + pushCaudalZ * 0.35),
    new THREE.Vector3(sx * 1.06 * s, -1.06 * s, -0.12 * s),
  ];
  return buildOrganicNerveRoot(pts, 0.056 * s, 0.76, 0.28);
}

/** Builds the Posterior Ligamentous Complex (PLC) supraspinous & interspinous band (torn in Burst-TLICS!). */
function buildPosteriorLigamentousComplex(isTorn: boolean, scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  if (!isTorn) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, Y_L4_CENTER * s - 0.30 * s, -1.28 * s),
      new THREE.Vector3(0, -0.14 * s, -1.24 * s),
      new THREE.Vector3(0, Y_L5_CENTER * s - 0.14 * s, -1.22 * s),
    ]);
    const geo = new THREE.TubeGeometry(curve, 18, 0.045 * s, 12, false);
    geo.computeVertexNormals();
    return geo;
  }

  // Torn frayed PLC supraspinous/interspinous ligament stumps across widened interspinous gap (TLICS +3 PLC!)
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, Y_L4_CENTER * s - 0.30 * s, -1.26 * s),
    new THREE.Vector3(0.03 * s, 0.08 * s, -1.32 * s),
    new THREE.Vector3(-0.04 * s, -0.06 * s, -1.40 * s),
  ]);
  const geo = new THREE.TubeGeometry(upperCurve, 18, 0.052 * s, 12, false);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y < 0.04 * s) {
      const fray = (0.04 * s - y) * 0.28;
      pos.setXYZ(
        i,
        x + Math.sin(z * 40 + y * 32) * fray,
        y,
        z + Math.cos(x * 38 + y * 28) * fray
      );
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// Real three-bvh-csg Surgical Fracture Engines (Spondylolysis & Burst-TLICS)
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
  if (cancellous.getAttribute('position')?.count) ensureTriplanarUvSimple(cancellous, 1.35);
  return { cortical, cancellous };
}

/**
 * Real three-bvh-csg Bilateral L4 Pars Interarticularis Cleavage ("Scottie Dog Collar"):
 * Splits the watertight L4 vertebra cleanly across BOTH oblique pars bridges so the anterior
 * complex (body + pedicles + transverse processes + SAP) slides anteriorly in Grade II
 * spondylolisthesis while the detached posterior arch (IAP + laminae + spinous process)
 * stays behind, exposing genuine trabecular cancellous bone inside both pars defects!
 */
function carveBilateralParsDefect(
  l4FullGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  antCortical: THREE.BufferGeometry;
  antCancellous: THREE.BufferGeometry | null;
  postCortical: THREE.BufferGeometry;
  postCancellous: THREE.BufferGeometry | null;
} {
  const s = scale;
  const boneGeo = normalizeForCsg(l4FullGeo);

  // Build oblique half-space cutter cleanly bisecting both bilateral L4 pars interarticulares!
  // Plane normal pointing anterosuperiorly: (0, 0.52, 0.855) through pars midpoint (0, 0.50*s, -0.59*s)
  // Keeps body, pedicles, full transverse processes, and SAP 100% anterior; IAP, laminae & spinous 100% posterior.
  const normal = new THREE.Vector3(0, 0.52, 0.855).normalize();
  const planeOrigin = new THREE.Vector3(0, 0.50 * s, -0.59 * s);
  const boxSize = 4.2 * s;
  const cutterGeo = new THREE.BoxGeometry(boxSize, boxSize, boxSize, 12, 12, 12);

  // Subtle organic fracture rugosity on the cutting face (-Z face of box in local space before orienting)
  const cPos = cutterGeo.getAttribute('position');
  for (let i = 0; i < cPos.count; i++) {
    const lx = cPos.getX(i);
    const ly = cPos.getY(i);
    const lz = cPos.getZ(i);
    if (lz < -boxSize * 0.48) {
      const ripple = (Math.sin(lx * 11.0 + ly * 8.5) * 0.012 + Math.cos(lx * 19.0 - ly * 13.0) * 0.006) * s;
      cPos.setZ(i, lz + ripple);
    }
  }
  // Shift box so its -Z face sits at origin, then rotate +Z onto `normal` -> box covers the anterior half-space!
  cutterGeo.translate(0, 0, boxSize * 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
  cutterGeo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
  cutterGeo.translate(planeOrigin.x, planeOrigin.y, planeOrigin.z);
  cutterGeo.computeVertexNormals();
  ensureTriplanarUvSimple(cutterGeo, 1.2);

  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = true;

    const boneBrush = new Brush(boneGeo, new THREE.MeshStandardMaterial());
    const cutBrush = new Brush(cutterGeo, new THREE.MeshStandardMaterial());
    boneBrush.updateMatrixWorld();
    cutBrush.updateMatrixWorld();

    // Anterior complex (body + pedicles + TP + SAP) = INTERSECTION with anterior half-space
    const antRes = evaluator.evaluate(boneBrush, cutBrush, INTERSECTION);
    // Posterior arch (IAP + lamina + spinous process) = SUBTRACTION of anterior half-space
    const postRes = evaluator.evaluate(boneBrush, cutBrush, SUBTRACTION);

    const antSplit = splitTwoGroups(antRes.geometry);
    const postSplit = splitTwoGroups(postRes.geometry);

    antRes.geometry.dispose();
    postRes.geometry.dispose();
    cutterGeo.dispose();
    boneGeo.dispose();

    // Subtle crimson stress-fracture shading around bilateral pars collar edges
    shadeSurfaceZone(antSplit.cortical, new THREE.Vector3(-0.41 * s, 0.54 * s, -0.57 * s), 0.24 * s, '#ede5d6', '#c8424f', 0.78);
    shadeSurfaceZone(antSplit.cortical, new THREE.Vector3(0.41 * s, 0.54 * s, -0.57 * s), 0.24 * s, '#ede5d6', '#c8424f', 0.78);
    shadeSurfaceZone(postSplit.cortical, new THREE.Vector3(-0.41 * s, 0.54 * s, -0.57 * s), 0.24 * s, '#ede5d6', '#c8424f', 0.78);
    shadeSurfaceZone(postSplit.cortical, new THREE.Vector3(0.41 * s, 0.54 * s, -0.57 * s), 0.24 * s, '#ede5d6', '#c8424f', 0.78);

    return {
      antCortical: antSplit.cortical,
      antCancellous: antSplit.cancellous.getAttribute('position')?.count ? antSplit.cancellous : null,
      postCortical: postSplit.cortical,
      postCancellous: postSplit.cancellous.getAttribute('position')?.count ? postSplit.cancellous : null,
    };
  } catch {
    cutterGeo.dispose();
    boneGeo.dispose();
    return {
      antCortical: buildLumbarVertebraPart('L4', 'anterior', scale),
      antCancellous: null,
      postCortical: buildLumbarVertebraPart('L4', 'arch', scale),
      postCancellous: null,
    };
  }
}

/**
 * Real three-bvh-csg L5 Vertebral Body Burst Fracture + Sharp Retropulsed Posterior Wall Wedge:
 * Carves the classic middle-column posterior-superior cortical wedge right out of the watertight
 * L5 vertebral body so the sharp retropulsed fragment drives posteriorly into the spinal canal,
 * exposing authentic trabecular cancellous bone inside the L5 burst crater!
 */
function carveL5BurstRetropulsion(
  l5BodyGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry | null;
  fragCortical: THREE.BufferGeometry;
  fragCancellous: THREE.BufferGeometry | null;
} {
  const s = scale;
  const boneGeo = normalizeForCsg(l5BodyGeo);

  // Sharp triangular-trapezoidal middle-column burst cutter carving the posterior-superior L5 wall
  const cutterSdf: SdfFn = (x, y, z) => {
    // Tilted oblique fracture plane sloping down & posteriorly from mid-superior L5 endplate to mid-posterior wall
    const dObliquePlane = (z - (0.14 * s + (y + 0.24 * s) * 0.62));
    // Stay strictly posterior to anterior column and inside central-to-right canal-facing posterior wall
    const dWidth = Math.abs(x + 0.03 * s) - 0.38 * s;
    const dBottom = (-0.64 * s - y);
    const dTop = (y - (-0.06 * s));
    const dBack = (-0.36 * s - z);
    let d = smax(dObliquePlane, dWidth, 0.035 * s);
    d = smax(d, dBottom, 0.035 * s);
    d = smax(d, dTop, 0.03 * s);
    d = smax(d, dBack, 0.03 * s);
    // Subtle organic cortical fracture line irregularity
    d += 0.012 * s * Math.sin(x * 16 + y * 14) * Math.cos(z * 12);
    return d;
  };

  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-0.52 * s, -0.76 * s, -0.44 * s],
    [0.48 * s, 0.02 * s, 0.34 * s],
    26,
    24,
    24
  );
  const normCutter = normalizeForCsg(cutterGeo);
  cutterGeo.dispose();

  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = true;

    const boneBrush = new Brush(boneGeo, new THREE.MeshStandardMaterial());
    const cutBrush = new Brush(normCutter, new THREE.MeshStandardMaterial());
    boneBrush.updateMatrixWorld();
    cutBrush.updateMatrixWorld();

    const hostRes = evaluator.evaluate(boneBrush, cutBrush, SUBTRACTION);
    const fragRes = evaluator.evaluate(boneBrush, cutBrush, INTERSECTION);

    const hostSplit = splitTwoGroups(hostRes.geometry);
    const fragSplit = splitTwoGroups(fragRes.geometry);

    hostRes.geometry.dispose();
    fragRes.geometry.dispose();
    normCutter.dispose();
    boneGeo.dispose();

    const burstCenter = new THREE.Vector3(-0.02 * s, -0.34 * s, -0.06 * s);
    shadeSurfaceZone(hostSplit.cortical, burstCenter, 0.56 * s, '#ede5d6', '#c24652', 0.72);
    shadeSurfaceZone(fragSplit.cortical, burstCenter, 0.48 * s, '#ede5d6', '#c94c57', 0.65);

    return {
      hostCortical: hostSplit.cortical,
      hostCancellous: hostSplit.cancellous.getAttribute('position')?.count ? hostSplit.cancellous : null,
      fragCortical: fragSplit.cortical,
      fragCancellous: fragSplit.cancellous.getAttribute('position')?.count ? fragSplit.cancellous : null,
    };
  } catch {
    normCutter.dispose();
    boneGeo.dispose();
    const fallbackFrag = extractSurfaceNets(
      (x, y, z) => sdEllipsoid(x, y, z, -0.02 * s, -0.36 * s, -0.16 * s, 0.28 * s, 0.19 * s, 0.13 * s),
      [-0.38 * s, -0.60 * s, -0.34 * s],
      [0.34 * s, -0.12 * s, 0.04 * s],
      22,
      20,
      20
    );
    return {
      hostCortical: l5BodyGeo.clone(),
      hostCancellous: null,
      fragCortical: fallbackFrag,
      fragCancellous: null,
    };
  }
}

// ============================================================================
// Unified Scene-Descriptor Builder for All 8 Lumbar Spine Fellowship Types
//   anatomicalGroup: 'primary'   -> Vertebrae (L4/L5 bodies, facets, pars, burst, PLC)
//   anatomicalGroup: 'secondary' -> Disc & Nerves (annulus, nucleus, herniation, thecal sac, L4/L5 roots)
// ============================================================================

export function buildSpinePartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;
  const specs: SculptedPartSpec[] = [];

  const isBulge = typeId === 'Disc-Bulge';
  const isProtrusion = typeId === 'Protrusion';
  const isExtrusion = typeId === 'Extrusion';
  const isSequestration = typeId === 'Sequestration';
  const isFarLateral = typeId === 'Far-Lateral';
  const isSpondy = typeId === 'Spondylolysis';
  const isBurst = typeId === 'Burst-TLICS';

  const l4SlipZ = isSpondy ? 0.36 * S : 0;

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP ('primary' = Vertebrae): L4 & L5 Osteology, Pars & Burst CSG
  // --------------------------------------------------------------------------
  if (isSpondy) {
    // Real three-bvh-csg Bilateral L4 Pars Interarticularis Defect ("Scottie Dog Collar")
    // + Meyerding Grade II Anterior Spondylolisthesis (L4 body slips anteriorly, arch stays behind!)
    const l4Full = buildLumbarVertebraPart('L4', 'full', S);
    const parsCsg = carveBilateralParsDefect(l4Full, S);
    l4Full.dispose();

    specs.push({
      id: 'l4-spondy-anterior',
      label: 'L4 Body & Pedicles (Grade II Anterior Slip)',
      corticalGeo: parsCsg.antCortical,
      cancellousGeo: parsCsg.antCancellous,
      colorHex: '#d89b78',
      defaultColorHex: '#ede5d6',
      displacedPos: [0, -0.04 * S, l4SlipZ],
      displacedRot: [0.05, 0, 0],
      explodePos: [0, 0.56 * S, 0.42 * S],
      pinSublabel: 'Meyerding Grade II anterolisthesis (~30%)',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'l4-spondy-posterior',
      label: 'L4 Detached Posterior Arch (Bilateral Pars Defect)',
      corticalGeo: parsCsg.postCortical,
      cancellousGeo: parsCsg.postCancellous,
      colorHex: '#c84c57',
      defaultColorHex: '#ede5d6',
      displacedPos: [0, 0.02 * S, -0.05 * S],
      explodePos: [0, 0.46 * S, -0.58 * S],
      pinSublabel: 'Bilateral pars defect (Scottie Dog collar)',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    // Solid intact L5 vertebra directly beneath the slipping L4 body
    const l5Full = buildLumbarVertebraPart('L5', 'full', S);
    shadeSurfaceZone(l5Full, new THREE.Vector3(0, -0.22 * S, 0.56 * S), 0.44 * S, '#ede5d6', '#c97b5d', 0.44);
    specs.push({
      id: 'l5-vertebra',
      label: 'L5 Vertebra (Intact Base)',
      corticalGeo: l5Full,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0, -0.58 * S, 0],
      anatomicalGroup: 'primary',
    });
  } else {
    // Solid L4 Vertebral Body + Pedicles + Transverse Processes
    const l4Ant = buildLumbarVertebraPart('L4', 'anterior', S);
    if (isBulge || isProtrusion || isExtrusion) {
      // Subtle Modic Type I/II reactive endplate marrow stress along inferior L4 endplate
      shadeSurfaceZone(l4Ant, new THREE.Vector3(-0.14 * S, 0.22 * S, 0.04 * S), 0.42 * S, '#ede5d6', '#c66858', 0.45);
    }
    specs.push({
      id: 'l4-body-pedicles',
      label: 'L4 Vertebral Body & Pedicles',
      corticalGeo: l4Ant,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0, 0.56 * S, 0.14 * S],
      anatomicalGroup: 'primary',
    });

    // Translucent L4 Posterior Arch (laminae, facet joints, oblique spinous process)
    // Keeps full vertebral anatomy silhouette crisp while opening a crystal-clear canal window!
    const l4Arch = buildLumbarVertebraPart('L4', 'arch', S);
    specs.push({
      id: 'l4-posterior-arch',
      label: 'L4 Posterior Arch & Facets (Canal Window)',
      corticalGeo: l4Arch,
      cancellousGeo: null,
      colorHex: '#dfd7c8',
      defaultColorHex: '#dfd7c8',
      opacity: 0.28,
      explodePos: [0, 0.56 * S, -0.52 * S],
      anatomicalGroup: 'primary',
    });

    if (isBurst) {
      // Real three-bvh-csg L5 Vertebral Body Burst Fracture + Sharp Retropulsed Posterior Wall Wedge!
      const l5BaseAnt = buildLumbarVertebraPart('L5', 'anterior', S);
      const burstCsg = carveL5BurstRetropulsion(l5BaseAnt, S);
      l5BaseAnt.dispose();

      specs.push({
        id: 'l5-burst-host',
        label: 'L5 Vertebral Body (Burst Fracture Bed)',
        corticalGeo: burstCsg.hostCortical,
        cancellousGeo: burstCsg.hostCancellous,
        colorHex: '#ede5d6',
        defaultColorHex: '#ede5d6',
        displacedPos: [0, -0.05 * S, 0.05 * S],
        displacedScale: [1.03, 0.90, 1.03],
        explodePos: [0, -0.62 * S, 0.20 * S],
        anatomicalGroup: 'primary',
      });

      specs.push({
        id: 'l5-retropulsed-fragment',
        label: 'Retropulsed Posterior Cortical Wall Fragment',
        corticalGeo: burstCsg.fragCortical,
        cancellousGeo: burstCsg.fragCancellous,
        colorHex: '#d44854',
        defaultColorHex: '#ede5d6',
        displacedPos: [0, 0.05 * S, -0.25 * S],
        displacedRot: [0.18, 0, 0],
        explodePos: [0, -0.34 * S, -0.64 * S],
        pinSublabel: 'Retropulsed wall (TLICS middle column)',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'primary',
      });

      // Translucent L5 Posterior Arch so retropulsed fragment & indented thecal sac stay 100% unobstructed
      const l5Arch = buildLumbarVertebraPart('L5', 'arch', S);
      specs.push({
        id: 'l5-posterior-arch',
        label: 'L5 Posterior Arch & Spinous Process (Canal Window)',
        corticalGeo: l5Arch,
        cancellousGeo: null,
        colorHex: '#dfd7c8',
        defaultColorHex: '#dfd7c8',
        opacity: 0.28,
        explodePos: [0, -0.60 * S, -0.54 * S],
        anatomicalGroup: 'primary',
      });

      // Torn Posterior Ligamentous Complex (PLC — supraspinous/interspinous ligament disruption = +3 TLICS!)
      specs.push({
        id: 'plc-torn',
        label: 'Disrupted Posterior Ligamentous Complex (PLC)',
        corticalGeo: buildPosteriorLigamentousComplex(true, S),
        cancellousGeo: null,
        colorHex: '#d44854',
        defaultColorHex: '#d44854',
        displacedPos: [0, 0.08 * S, -0.12 * S],
        displacedRot: [0.22, 0, 0],
        explodePos: [0, 0, -0.82 * S],
        pinSublabel: 'PLC disruption (+3 TLICS)',
        isPathologyAccent: true,
        isCutoutFragment: true,
        anatomicalGroup: 'primary',
      });
    } else if (isExtrusion || isSequestration) {
      // Solid L5 body + translucent L5 posterior arch so caudally migrated extrusion/sequestration behind L5 is 100% clear!
      const l5Ant = buildLumbarVertebraPart('L5', 'anterior', S);
      shadeSurfaceZone(l5Ant, new THREE.Vector3(-0.20 * S, -0.24 * S, -0.12 * S), 0.40 * S, '#ede5d6', '#c66858', 0.42);
      specs.push({
        id: 'l5-body-pedicles',
        label: 'L5 Vertebral Body & Pedicles',
        corticalGeo: l5Ant,
        cancellousGeo: null,
        colorHex: '#ede5d6',
        defaultColorHex: '#ede5d6',
        explodePos: [0, -0.58 * S, 0.14 * S],
        anatomicalGroup: 'primary',
      });

      const l5Arch = buildLumbarVertebraPart('L5', 'arch', S);
      specs.push({
        id: 'l5-posterior-arch',
        label: 'L5 Posterior Arch (Retro-Vertebral Window)',
        corticalGeo: l5Arch,
        cancellousGeo: null,
        colorHex: '#dfd7c8',
        defaultColorHex: '#dfd7c8',
        opacity: 0.28,
        explodePos: [0, -0.58 * S, -0.52 * S],
        anatomicalGroup: 'primary',
      });
    } else {
      // Solid intact L5 vertebra for Normal, Disc-Bulge, Protrusion, and Far-Lateral
      const l5Full = buildLumbarVertebraPart('L5', 'full', S);
      if (isBulge || isProtrusion) {
        shadeSurfaceZone(l5Full, new THREE.Vector3(-0.14 * S, -0.22 * S, 0.04 * S), 0.42 * S, '#ede5d6', '#c66858', 0.40);
      }
      specs.push({
        id: 'l5-vertebra',
        label: 'L5 Vertebra & Posterior Arch',
        corticalGeo: l5Full,
        cancellousGeo: null,
        colorHex: '#ede5d6',
        defaultColorHex: '#ede5d6',
        explodePos: [0, -0.58 * S, 0],
        anatomicalGroup: 'primary',
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP ('secondary' = Disc & Nerves): Annulus, Nucleus, Herniations,
  //    Thecal Sac (Cauda Equina), Bilateral L4 Exiting & L5 Traversing Roots
  // --------------------------------------------------------------------------
  const discOpts: DiscShapeOptions = {
    bulgeRadial: isBulge ? 0.14 : 0,
    heightScale: isBulge ? 0.88 : isSpondy ? 0.86 : isBurst ? 0.92 : 1.0,
    posteriorShearZ: isSpondy ? l4SlipZ * 0.62 : 0,
    annularTearNotch: isSequestration,
  };

  // Translucent fibrocartilaginous Annulus Fibrosus (#c9d4dc) revealing the inner gel Nucleus Pulposus!
  const annulusGeo = buildIntervertebralDisc(false, S, discOpts);
  specs.push({
    id: 'l4-l5-annulus',
    label: isBulge
      ? 'L4–L5 Annulus Fibrosus (Circumferential Bulge > 25%)'
      : 'L4–L5 Annulus Fibrosus',
    corticalGeo: annulusGeo,
    cancellousGeo: null,
    colorHex: isBulge ? '#d69c84' : '#c9d4dc',
    defaultColorHex: isBulge ? '#d69c84' : '#c9d4dc',
    opacity: isBulge ? 0.56 : 0.44,
    displacedPos: isBulge ? [0, 0, -0.05 * S] : [0, 0, 0],
    displacedScale: isBulge ? [1.05, 0.94, 1.08] : [1, 1, 1],
    explodePos: [0, 0, 0.24 * S],
    pinSublabel: isBulge ? 'Broad symmetric bulge (> 90°)' : undefined,
    isPathologyAccent: isBulge,
    isCutoutFragment: isBulge,
    anatomicalGroup: 'secondary',
  });

  // Inner gel-like Nucleus Pulposus (#6baed6 hydrated vs slightly desiccated in degenerative states)
  const nucleusGeo = buildIntervertebralDisc(true, S, discOpts);
  specs.push({
    id: 'l4-l5-nucleus',
    label: 'L4–L5 Nucleus Pulposus',
    corticalGeo: nucleusGeo,
    cancellousGeo: null,
    colorHex: isBulge || isSequestration ? '#548bb3' : '#6baed6',
    defaultColorHex: isBulge || isSequestration ? '#548bb3' : '#6baed6',
    explodePos: [0, 0, 0.24 * S],
    anatomicalGroup: 'secondary',
  });

  // Focal Herniation Pathology Meshes (Protrusion / Extrusion / Sequestration / Far-Lateral)
  if (isProtrusion) {
    specs.push({
      id: 'disc-protrusion',
      label: 'Broad-Based Posterolateral Disc Protrusion',
      corticalGeo: buildFocalHerniationMesh('Protrusion', S),
      cancellousGeo: null,
      colorHex: '#d65c66',
      defaultColorHex: '#d65c66',
      displacedPos: [-0.03 * S, 0, -0.09 * S],
      displacedScale: [1.05, 1.04, 1.14],
      explodePos: [-0.28 * S, 0, -0.34 * S],
      pinSublabel: 'Base wider than dome (subarticular)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isExtrusion) {
    specs.push({
      id: 'disc-extrusion',
      label: 'Narrow-Necked Caudally Migrated Disc Extrusion',
      corticalGeo: buildFocalHerniationMesh('Extrusion', S),
      cancellousGeo: null,
      colorHex: '#d44250',
      defaultColorHex: '#d44250',
      displacedPos: [-0.04 * S, -0.10 * S, -0.11 * S],
      displacedScale: [1.08, 1.10, 1.12],
      explodePos: [-0.34 * S, -0.22 * S, -0.44 * S],
      pinSublabel: 'Dome > neck · caudal migration',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isSequestration) {
    specs.push({
      id: 'disc-sequestration',
      label: 'Free Sequestered Epidural Disc Fragment',
      corticalGeo: buildFocalHerniationMesh('Sequestration', S),
      cancellousGeo: null,
      colorHex: '#d44250',
      defaultColorHex: '#d44250',
      displacedPos: [-0.04 * S, -0.20 * S, -0.12 * S],
      displacedRot: [0.14, 0.16, -0.12],
      explodePos: [-0.38 * S, -0.38 * S, -0.52 * S],
      pinSublabel: 'Free detached epidural fragment',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isFarLateral) {
    specs.push({
      id: 'disc-far-lateral',
      label: 'Far-Lateral / Foraminal Disc Herniation',
      corticalGeo: buildFocalHerniationMesh('Far-Lateral', S),
      cancellousGeo: null,
      colorHex: '#d44250',
      defaultColorHex: '#d44250',
      displacedPos: [-0.10 * S, 0.08 * S, -0.06 * S],
      displacedScale: [1.10, 1.08, 1.08],
      explodePos: [-0.62 * S, 0.16 * S, -0.28 * S],
      pinSublabel: 'Foraminal / extraforaminal (hits exiting L4)',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // Thecal Sac (Cauda Equina) with authentic focal ventral/anterolateral compression indentation
  let thecalIndent: ThecalIndent | undefined;
  if (isBulge) {
    thecalIndent = { x: 0, y: 0, z: -0.24, rx: 0.28, ry: 0.22, depth: 0.075 };
  } else if (isProtrusion) {
    thecalIndent = { x: -0.17, y: -0.02, z: -0.26, rx: 0.18, ry: 0.18, depth: 0.085 };
  } else if (isExtrusion) {
    thecalIndent = { x: -0.18, y: -0.22, z: -0.28, rx: 0.18, ry: 0.24, depth: 0.115 };
  } else if (isSequestration) {
    thecalIndent = { x: -0.17, y: -0.44, z: -0.28, rx: 0.16, ry: 0.22, depth: 0.095 };
  } else if (isBurst) {
    thecalIndent = { x: -0.02, y: -0.34, z: -0.26, rx: 0.26, ry: 0.26, depth: 0.175 };
  }

  const thecalGeo = buildThecalSac(S, thecalIndent, l4SlipZ);
  if (isBurst) {
    shadeSurfaceZone(thecalGeo, new THREE.Vector3(-0.02 * S, -0.34 * S, -0.28 * S), 0.34 * S, '#e8d59e', '#d44250', 0.85);
  } else if (isBulge) {
    shadeSurfaceZone(thecalGeo, new THREE.Vector3(0, 0, -0.26 * S), 0.28 * S, '#e8d59e', '#d67c68', 0.52);
  }
  specs.push({
    id: 'thecal-sac',
    label: isBurst ? 'Thecal Sac / Cauda Equina (Canal Compromise)' : 'Thecal Sac (Cauda Equina)',
    corticalGeo: thecalGeo,
    cancellousGeo: null,
    colorHex: '#e8d59e',
    defaultColorHex: '#e8d59e',
    explodePos: [0, 0, -0.24 * S],
    anatomicalGroup: 'secondary',
  });

  // Bilateral L4 Exiting Nerve Roots (Right L4 compressed in Far-Lateral!)
  const rightL4Geo = buildL4ExitingRoot('right', S, isFarLateral);
  specs.push({
    id: 'right-l4-exiting-root',
    label: isFarLateral
      ? 'Right Exiting L4 Nerve Root (Compressed in Foramen!)'
      : 'Right Exiting L4 Nerve Root',
    corticalGeo: rightL4Geo,
    cancellousGeo: null,
    colorHex: isFarLateral ? '#d94452' : '#e8d59e',
    defaultColorHex: isFarLateral ? '#d94452' : '#e8d59e',
    displacedPos: isFarLateral ? [-0.05 * S, 0.08 * S, -0.08 * S] : [0, 0, 0],
    explodePos: [-0.34 * S, 0.16 * S, -0.18 * S],
    pinSublabel: isFarLateral ? 'Exiting L4 compressed (far-lateral rule)' : undefined,
    isPathologyAccent: isFarLateral,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'left-l4-exiting-root',
    label: 'Left Exiting L4 Nerve Root',
    corticalGeo: buildL4ExitingRoot('left', S, false),
    cancellousGeo: null,
    colorHex: '#e8d59e',
    defaultColorHex: '#e8d59e',
    explodePos: [0.34 * S, 0.16 * S, -0.18 * S],
    anatomicalGroup: 'secondary',
  });

  // Bilateral L5 Traversing Nerve Roots (Right L5 compressed in Protrusion, Extrusion & Sequestration!)
  const l5Mode: 'none' | 'protrusion' | 'extrusion' | 'sequestration' = isProtrusion
    ? 'protrusion'
    : isExtrusion
      ? 'extrusion'
      : isSequestration
        ? 'sequestration'
        : 'none';
  const rightL5Compressed = l5Mode !== 'none';

  specs.push({
    id: 'right-l5-traversing-root',
    label: rightL5Compressed
      ? 'Right Traversing L5 Nerve Root (Compressed!)'
      : 'Right Traversing L5 Nerve Root',
    corticalGeo: buildL5TraversingRoot('right', S, l5Mode),
    cancellousGeo: null,
    colorHex: rightL5Compressed ? '#d94452' : '#e8d59e',
    defaultColorHex: rightL5Compressed ? '#d94452' : '#e8d59e',
    displacedPos:
      l5Mode === 'extrusion'
        ? [-0.07 * S, -0.02 * S, -0.12 * S]
        : l5Mode === 'sequestration'
          ? [-0.06 * S, -0.03 * S, -0.10 * S]
          : l5Mode === 'protrusion'
            ? [-0.04 * S, 0, -0.07 * S]
            : [0, 0, 0],
    explodePos: [-0.34 * S, -0.18 * S, -0.22 * S],
    pinSublabel: rightL5Compressed ? 'Traversing L5 compressed (paracentral rule)' : undefined,
    isPathologyAccent: rightL5Compressed,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'left-l5-traversing-root',
    label: 'Left Traversing L5 Nerve Root',
    corticalGeo: buildL5TraversingRoot('left', S, 'none'),
    cancellousGeo: null,
    colorHex: '#e8d59e',
    defaultColorHex: '#e8d59e',
    explodePos: [0.34 * S, -0.18 * S, -0.22 * S],
    anatomicalGroup: 'secondary',
  });

  return specs;
}
