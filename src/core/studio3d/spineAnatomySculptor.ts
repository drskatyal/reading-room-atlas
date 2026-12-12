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
  const u2 = uY * uY;
  // Authentic concave lumbar cortical waist (~10% narrower mid-body) + crisp flared ring apophyses
  const ringFlare = 0.030 * u2 * u2 * u2;
  const waist = 0.905 + 0.095 * u2 + ringFlare;
  const levelWidth = isL5 ? 1.03 : 0.99;

  // 1. Concave-waisted kidney-shaped lumbar vertebral body with crisp superior & inferior apophyseal rims
  const dBodyXZ = sdKidneyBody2D(x, z, s, waist * levelWidth);
  const bowl = endplateBowlOffset(x, z, s);
  const yTop = yCenter + halfH - bowl;
  const yBot = yCenter - halfH + bowl;
  const dBodyY = Math.max(y - yTop, yBot - y);
  let d = smax(dBodyXZ, dBodyY, 0.032 * s);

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
  d = smin(d, dPedicle, 0.082 * s);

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
  d = smin(d, dTp, 0.072 * s);

  // Carve smooth anterior margin of central spinal canal so posterior body rim stays crisp
  const dCanalTrim = sdEllipse2D(x, z, 0, Z_CANAL * s, 0.30 * s, 0.22 * s);
  d = smax(d, -dCanalTrim, 0.042 * s);

  return d;
}

/**
 * Evaluates a visibly collapsed, anteriorly wedged L5 burst vertebral body SDF:
 * ~30% anterior height collapse sloping downward anteriorly, depressed central superior
 * endplate axial-load crater, and mild lateral interpedicular burst splay.
 */
function lumbarL5BurstAnteriorSdf(
  x: number,
  y: number,
  z: number,
  yCenter: number,
  s: number
): number {
  const halfH = BODY_H * 0.5 * s;
  const uY = Math.max(-1, Math.min(1, (y - yCenter) / halfH));
  const u2 = uY * uY;
  const ringFlare = 0.030 * u2 * u2 * u2;
  // Mild lateral burst expansion mid-body while retaining recognizable concave vertebral silhouette
  const burstSplay = 0.055 * (1 - u2);
  const waist = 0.905 + 0.095 * u2 + ringFlare + burstSplay;

  // Anterior wedge compression: progressively depress superior endplate anteriorly (~30% anterior loss)
  const zAntT = Math.max(0, Math.min(1, (z - (Z_BODY - 0.26) * s) / (0.78 * s)));
  const wedgeCollapse = 0.27 * s * Math.pow(zAntT, 1.15);

  // Central axial-load superior endplate impaction crater
  const nxC = x / (0.48 * s);
  const nzC = (z - (Z_BODY + 0.04) * s) / (0.38 * s);
  const centralCrush = 0.10 * s * Math.exp(-(nxC * nxC + nzC * nzC) * 1.35);

  const dBodyXZ = sdKidneyBody2D(x, z, s, waist * 1.05);
  const bowl = endplateBowlOffset(x, z, s);
  const yTop = yCenter + halfH - bowl - wedgeCollapse - centralCrush;
  const yBot = yCenter - halfH + bowl;
  const dBodyY = Math.max(y - yTop, yBot - y);
  let d = smax(dBodyXZ, dBodyY, 0.034 * s);

  // Widened interpedicular distance (authentic coronal burst fracture hallmark)
  const pedY = yCenter + 0.07 * s;
  const ax = Math.abs(x);
  const dPedicle = sdTaperedCapsule(
    ax, y, z,
    0.45 * s, pedY, -0.04 * s,
    0.49 * s, pedY, -0.52 * s,
    0.148 * s,
    0.136 * s
  );
  d = smin(d, dPedicle, 0.082 * s);

  const tpZ = (z + 0.54 * s) * 1.35 - 0.54 * s;
  const dTp =
    sdTaperedCapsule(
      ax, y, tpZ,
      0.47 * s, pedY, -0.49 * s,
      1.32 * s, pedY + 0.04 * s, -0.64 * s,
      0.118 * s,
      0.070 * s
    ) / 1.35;
  d = smin(d, dTp, 0.072 * s);

  const dCanalTrim = sdEllipse2D(x, z, 0, Z_CANAL * s, 0.30 * s, 0.22 * s);
  d = smax(d, -dCanalTrim, 0.042 * s);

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
  part: 'full' | 'anterior' | 'arch' | 'burst-anterior',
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

  // All 6 bounding box faces padded >= 5 voxels beyond max analytic extent for watertight CSG!
  if (part === 'full') {
    sdf = (x, y, z) => {
      const dAnt = lumbarAnteriorSdf(x, y, z, yCenter, isL5, s);
      const dPost = lumbarPosteriorArchSdf(x, y, z, yCenter, isL5, s);
      return smin(dAnt, dPost, 0.068 * s);
    };
    minB = [-1.64 * s, yCenter - 0.84 * s, -1.72 * s];
    maxB = [1.64 * s, yCenter + 0.84 * s, 1.22 * s];
    nx = 68;
    ny = 48;
    nz = 64;
  } else if (part === 'anterior') {
    sdf = (x, y, z) => lumbarAnteriorSdf(x, y, z, yCenter, isL5, s);
    minB = [-1.64 * s, yCenter - 0.68 * s, -1.04 * s];
    maxB = [1.64 * s, yCenter + 0.68 * s, 1.22 * s];
    nx = 64;
    ny = 44;
    nz = 54;
  } else if (part === 'burst-anterior') {
    sdf = (x, y, z) => lumbarL5BurstAnteriorSdf(x, y, z, yCenter, s);
    minB = [-1.68 * s, yCenter - 0.68 * s, -1.04 * s];
    maxB = [1.68 * s, yCenter + 0.68 * s, 1.26 * s];
    nx = 64;
    ny = 46;
    nz = 56;
  } else {
    sdf = (x, y, z) => lumbarPosteriorArchSdf(x, y, z, yCenter, isL5, s);
    minB = [-0.82 * s, yCenter - 0.84 * s, -1.72 * s];
    maxB = [0.82 * s, yCenter + 0.84 * s, -0.20 * s];
    nx = 42;
    ny = 46;
    nz = 46;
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
  burstConform?: boolean;     // Settle inferior surface into collapsed anteriorly-wedged L5 burst endplate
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
    let burstDrop = 0;
    if (opts.burstConform) {
      const zAntT = Math.max(0, Math.min(1, (zEff - (Z_BODY - 0.26) * s) / (0.78 * s)));
      burstDrop = 0.16 * s * Math.pow(zAntT, 1.15);
    }
    // Tiny 0.006 overlap into concave endplates ensures 100% flush contact with zero gap
    const yTop = HALF_DISC_H * hScale * s + bowl + (isNucleus ? -0.032 * s : 0.006 * s) - burstDrop * 0.45;
    const yBot = -(HALF_DISC_H * hScale * s + bowl + (isNucleus ? -0.032 * s : 0.006 * s)) - burstDrop;
    const dY = Math.max(y - yTop, yBot - y);

    let d = smax(dXZ, dY, (isNucleus ? 0.068 : 0.044) * s);

    // Subtle right posterolateral annular tear defect in Sequestration (visualizing the detached exit fissure!)
    if (opts.annularTearNotch && !isNucleus) {
      const dTear = sdSphere(x, y, zEff, -0.24 * s, -0.02 * s, -0.17 * s, 0.082 * s);
      d = smax(d, -dTear, 0.025 * s);
    }
    return d;
  };

  const pad = isNucleus ? 0.64 * s : (1.06 + bulge) * s;
  const yBotPad = opts.burstConform ? -0.52 * s : -0.36 * s;
  return extractSurfaceNets(
    discSdf,
    [-pad, yBotPad, -0.56 * s - bulge],
    [pad, 0.36 * s, 1.16 * s + Math.max(0, shearTopZ) + bulge],
    isNucleus ? 36 : 50,
    isNucleus ? 22 : 26,
    isNucleus ? 32 : 44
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
      const dBase = sdEllipsoid(x, y, z, -0.22 * s, -0.01 * s, -0.13 * s, 0.27 * s, 0.155 * s, 0.13 * s);
      // Smooth rounded posterolateral dome projecting into right lateral recess (narrower than base!)
      const dDome = sdEllipsoid(x, y, z, -0.25 * s, -0.02 * s, -0.28 * s, 0.158 * s, 0.128 * s, 0.145 * s);
      return smin(dBase, dDome, 0.065 * s);
    };
    return extractSurfaceNets(sdf, [-0.66 * s, -0.32 * s, -0.58 * s], [0.22 * s, 0.30 * s, 0.14 * s], 34, 26, 30);
  }

  if (kind === 'Extrusion') {
    // Narrow-necked right posterolateral disc EXTRUSION (DOME WIDER THAN NECK!) migrating caudally behind L5!
    const sdf: SdfFn = (x, y, z) => {
      // Narrow pedunculated annular fissure neck emerging from posterolateral disc
      const dNeck = sdTaperedCapsule(
        x, y, z,
        -0.21 * s, 0.0 * s, -0.11 * s,
        -0.25 * s, -0.08 * s, -0.30 * s,
        0.068 * s,
        0.062 * s
      );
      // Bulbous caudally-migrated extruded nuclear dome descending behind upper L5 body (>2.4x neck width!)
      const dDomeUpper = sdEllipsoid(x, y, z, -0.25 * s, -0.18 * s, -0.34 * s, 0.165 * s, 0.155 * s, 0.140 * s);
      const dDomeLower = sdEllipsoid(x, y, z, -0.26 * s, -0.36 * s, -0.33 * s, 0.142 * s, 0.165 * s, 0.126 * s);
      const dDome = smin(dDomeUpper, dDomeLower, 0.075 * s);
      return smin(dNeck, dDome, 0.048 * s);
    };
    return extractSurfaceNets(sdf, [-0.58 * s, -0.68 * s, -0.64 * s], [0.08 * s, 0.22 * s, 0.08 * s], 34, 40, 34);
  }

  if (kind === 'Sequestration') {
    // Complete FREE detached sequestered epidural disc fragment migrating caudally behind L5!
    const sdf: SdfFn = (x, y, z) => {
      const dMain = sdEllipsoid(x, y, z, -0.24 * s, -0.46 * s, -0.34 * s, 0.148 * s, 0.195 * s, 0.128 * s);
      const dLobe = sdEllipsoid(x, y, z, -0.21 * s, -0.60 * s, -0.35 * s, 0.108 * s, 0.120 * s, 0.105 * s);
      return smin(dMain, dLobe, 0.065 * s);
    };
    return extractSurfaceNets(sdf, [-0.54 * s, -0.88 * s, -0.64 * s], [0.08 * s, -0.12 * s, -0.06 * s], 32, 36, 30);
  }

  // Far-Lateral (Foraminal / Extraforaminal) herniation projecting directly into right neural foramen -> hits EXITING L4 root!
  const sdf: SdfFn = (x, y, z) => {
    const dNeck = sdTaperedCapsule(
      x, y, z,
      -0.46 * s, 0.02 * s, -0.05 * s,
      -0.60 * s, 0.14 * s, -0.25 * s,
      0.088 * s,
      0.098 * s
    );
    const dForaminalDome = sdEllipsoid(x, y, z, -0.63 * s, 0.19 * s, -0.29 * s, 0.172 * s, 0.148 * s, 0.142 * s);
    return smin(dNeck, dForaminalDome, 0.06 * s);
  };
  return extractSurfaceNets(sdf, [-0.98 * s, -0.22 * s, -0.60 * s], [-0.22 * s, 0.50 * s, 0.18 * s], 34, 32, 32);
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

function mergeSimpleGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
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

/** Builds a smooth watertight tapered ribbon along 3D control points with rounded end-caps. */
function buildWatertightRibbon(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  radialSegs = 10,
  pathSegs = 20,
  frayAmp = 0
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
    const endTaper =
      t < 0.08 ? Math.max(0.18, Math.sin((t / 0.08) * Math.PI * 0.5))
      : t > 0.92 ? Math.max(0.15, Math.sin(((1 - t) / 0.08) * Math.PI * 0.5))
      : 1.0;
    const r = (rStart + (rEnd - rStart) * t) * endTaper;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const fray = frayAmp > 0 && t > 0.65 ? frayAmp * ((t - 0.65) / 0.35) * Math.sin(ang * 3 + t * 18) : 0;
      const rEff = Math.max(0.004, r + fray);
      positions.push(
        pt.x + (N.x * cosA + B.x * sinA) * rEff,
        pt.y + (N.y * cosA + B.y * sinA) * rEff,
        pt.z + (N.z * cosA + B.z * sinA) * rEff
      );
      uvs.push(t, j / radialSegs);
    }
  }

  const stride = radialSegs + 1;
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

  // Watertight rounded start & end pole caps
  const startCenterIdx = positions.length / 3;
  const startPt = points[0];
  positions.push(startPt.x, startPt.y, startPt.z);
  uvs.push(0, 0.5);
  for (let j = 0; j < radialSegs; j++) {
    if (!flip) indices.push(startCenterIdx, j + 1, j);
    else indices.push(startCenterIdx, j, j + 1);
  }

  const endCenterIdx = positions.length / 3;
  const endPt = points[points.length - 1];
  positions.push(endPt.x, endPt.y, endPt.z);
  uvs.push(1, 0.5);
  const lastRing = pathSegs * stride;
  for (let j = 0; j < radialSegs; j++) {
    if (!flip) indices.push(endCenterIdx, lastRing + j, lastRing + j + 1);
    else indices.push(endCenterIdx, lastRing + j + 1, lastRing + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds crisp 3D crimson cortical burst fracture fissure ribbons hugging the collapsed,
 * anteriorly wedged L5 vertebral body (anterior vertical split + right lateral compression
 * cracks + superior collapsed endplate rim crack) for immediate multi-angle readability!
 */
function buildBurstCorticalFissures(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const ribbons: THREE.BufferGeometry[] = [
    // 1. Primary right anterolateral vertical comminuted burst split (highly visible from Sagittal & Posterolateral!)
    buildWatertightRibbon(
      [
        new THREE.Vector3(-0.34 * s, -0.44 * s, 0.78 * s),
        new THREE.Vector3(-0.46 * s, -0.58 * s, 0.72 * s),
        new THREE.Vector3(-0.49 * s, -0.76 * s, 0.67 * s),
        new THREE.Vector3(-0.44 * s, -0.98 * s, 0.72 * s),
      ],
      0.024 * s,
      0.016 * s,
      10,
      18
    ),
    // 2. Oblique right lateral waist burst crack sweeping toward the middle-column retropulsion line
    buildWatertightRibbon(
      [
        new THREE.Vector3(-0.48 * s, -0.56 * s, 0.70 * s),
        new THREE.Vector3(-0.66 * s, -0.58 * s, 0.44 * s),
        new THREE.Vector3(-0.70 * s, -0.64 * s, 0.16 * s),
        new THREE.Vector3(-0.56 * s, -0.52 * s, -0.08 * s),
      ],
      0.022 * s,
      0.015 * s,
      10,
      18
    ),
    // 3. Depressed superior anterior endplate cortical crush lip fissure
    buildWatertightRibbon(
      [
        new THREE.Vector3(-0.56 * s, -0.34 * s, 0.24 * s),
        new THREE.Vector3(-0.50 * s, -0.43 * s, 0.66 * s),
        new THREE.Vector3(-0.14 * s, -0.49 * s, 0.86 * s),
        new THREE.Vector3(0.30 * s, -0.46 * s, 0.80 * s),
      ],
      0.022 * s,
      0.018 * s,
      10,
      20
    ),
    // 4. Midline anterior vertical axial-load burst split
    buildWatertightRibbon(
      [
        new THREE.Vector3(-0.10 * s, -0.49 * s, 0.87 * s),
        new THREE.Vector3(-0.04 * s, -0.68 * s, 0.85 * s),
        new THREE.Vector3(0.06 * s, -0.92 * s, 0.88 * s),
      ],
      0.022 * s,
      0.015 * s,
      10,
      16
    ),
  ];
  const merged = mergeSimpleGeos(ribbons);
  for (const r of ribbons) r.dispose();
  return merged;
}

/** Builds the Posterior Ligamentous Complex (PLC) supraspinous, interspinous & flaval ribbons (torn in Burst-TLICS!). */
function buildPosteriorLigamentousComplex(isTorn: boolean, scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  if (!isTorn) {
    return buildWatertightRibbon(
      [
        new THREE.Vector3(0, Y_L4_CENTER * s - 0.30 * s, -1.28 * s),
        new THREE.Vector3(0, -0.14 * s, -1.24 * s),
        new THREE.Vector3(0, Y_L5_CENTER * s - 0.14 * s, -1.22 * s),
      ],
      0.045 * s,
      0.045 * s,
      12,
      18
    );
  }

  // Torn frayed vivid crimson PLC ribbons across widened interspinous gap (TLICS +3 PLC!):
  // 1) Upper torn supraspinous & interspinous stump whipping off L4 spinous process
  const upperSupraspinous = buildWatertightRibbon(
    [
      new THREE.Vector3(0, Y_L4_CENTER * s - 0.24 * s, -1.24 * s),
      new THREE.Vector3(-0.03 * s, 0.12 * s, -1.34 * s),
      new THREE.Vector3(0.04 * s, -0.08 * s, -1.46 * s),
    ],
    0.052 * s,
    0.028 * s,
    12,
    18,
    0.016 * s
  );
  // 2) Lower torn supraspinous & interspinous stump recoiling off L5 spinous process (leaving clear widened tear gap!)
  const lowerSupraspinous = buildWatertightRibbon(
    [
      new THREE.Vector3(0, Y_L5_CENTER * s - 0.26 * s, -1.18 * s),
      new THREE.Vector3(0.03 * s, -0.66 * s, -1.28 * s),
      new THREE.Vector3(-0.04 * s, -0.46 * s, -1.42 * s),
    ],
    0.050 * s,
    0.026 * s,
    12,
    18,
    0.016 * s
  );
  // 3) Torn interspinous / ligamentum flavum ribbon fluttering in the posterior interlaminar tension zone
  const tornFlavum = buildWatertightRibbon(
    [
      new THREE.Vector3(-0.06 * s, 0.24 * s, -0.82 * s),
      new THREE.Vector3(-0.10 * s, 0.02 * s, -0.98 * s),
      new THREE.Vector3(-0.04 * s, -0.22 * s, -1.06 * s),
    ],
    0.042 * s,
    0.022 * s,
    10,
    16,
    0.014 * s
  );

  const merged = mergeSimpleGeos([upperSupraspinous, lowerSupraspinous, tornFlavum]);
  upperSupraspinous.dispose();
  lowerSupraspinous.dispose();
  tornFlavum.dispose();
  return merged;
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

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = true;

    const boneBrush = new Brush(boneGeo, matA);
    const cutBrush = new Brush(cutterGeo, matB);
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
    matA.dispose();
    matB.dispose();

    // Vivid crimson stress-fracture shading around bilateral pars collar edges
    shadeSurfaceZone(antSplit.cortical, new THREE.Vector3(-0.41 * s, 0.54 * s, -0.57 * s), 0.25 * s, '#ede5d6', '#d83f4c', 0.85);
    shadeSurfaceZone(antSplit.cortical, new THREE.Vector3(0.41 * s, 0.54 * s, -0.57 * s), 0.25 * s, '#ede5d6', '#d83f4c', 0.85);
    shadeSurfaceZone(postSplit.cortical, new THREE.Vector3(-0.41 * s, 0.54 * s, -0.57 * s), 0.25 * s, '#ede5d6', '#d83f4c', 0.85);
    shadeSurfaceZone(postSplit.cortical, new THREE.Vector3(0.41 * s, 0.54 * s, -0.57 * s), 0.25 * s, '#ede5d6', '#d83f4c', 0.85);

    return {
      antCortical: antSplit.cortical,
      antCancellous: antSplit.cancellous.getAttribute('position')?.count ? antSplit.cancellous : null,
      postCortical: postSplit.cortical,
      postCancellous: postSplit.cancellous.getAttribute('position')?.count ? postSplit.cancellous : null,
    };
  } catch {
    cutterGeo.dispose();
    boneGeo.dispose();
    matA.dispose();
    matB.dispose();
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

  // Bold, sharp triangular-trapezoidal middle-column burst cutter carving the posterior-superior L5 wall
  const cutterSdf: SdfFn = (x, y, z) => {
    // Steep oblique fracture plane sloping down & posteriorly from depressed superior L5 endplate to lower posterior wall
    const dObliquePlane = z - (0.20 * s + (y + 0.24 * s) * 0.68);
    // Wide enough across central & right-paracentral posterior wall to read unmistakably from all camera angles
    const dWidth = Math.abs(x + 0.03 * s) - 0.42 * s;
    const dBottom = -0.70 * s - y;
    const dTop = y - -0.06 * s;
    const dBack = -0.40 * s - z;
    let d = smax(dObliquePlane, dWidth, 0.030 * s);
    d = smax(d, dBottom, 0.030 * s);
    d = smax(d, dTop, 0.026 * s);
    d = smax(d, dBack, 0.026 * s);
    // Subtle organic cortical fracture irregularity
    d += 0.011 * s * Math.sin(x * 16 + y * 14) * Math.cos(z * 12);
    return d;
  };

  // All 6 faces padded >= 5 voxels beyond max cutter extent
  const cutterGeo = extractSurfaceNets(
    cutterSdf,
    [-0.64 * s, -0.90 * s, -0.60 * s],
    [0.58 * s, 0.12 * s, 0.46 * s],
    30,
    28,
    28
  );
  const normCutter = normalizeForCsg(cutterGeo);
  cutterGeo.dispose();

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = true;

    const boneBrush = new Brush(boneGeo, matA);
    const cutBrush = new Brush(normCutter, matB);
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
    matA.dispose();
    matB.dispose();

    // Vivid multi-zone crimson cortical burst fracture shading directly onto collapsed L5 host bone
    shadeSurfaceZone(hostSplit.cortical, new THREE.Vector3(-0.02 * s, -0.32 * s, -0.04 * s), 0.56 * s, '#ede5d6', '#d83b48', 0.86);
    shadeSurfaceZone(hostSplit.cortical, new THREE.Vector3(-0.34 * s, -0.48 * s, 0.62 * s), 0.46 * s, '#ede5d6', '#d9444e', 0.78);
    shadeSurfaceZone(hostSplit.cortical, new THREE.Vector3(0.0, -0.44 * s, 0.46 * s), 0.48 * s, '#ede5d6', '#cc4a52', 0.68);
    shadeSurfaceZone(fragSplit.cortical, new THREE.Vector3(-0.02 * s, -0.34 * s, -0.10 * s), 0.52 * s, '#ede5d6', '#e44b4b', 0.85);

    const fragCount = fragSplit.cortical.getAttribute('position')?.count ?? 0;
    if (fragCount <= 24) {
      fragSplit.cortical.dispose();
      fragSplit.cancellous.dispose();
      throw new Error('Empty burst fragment');
    }

    return {
      hostCortical: hostSplit.cortical,
      hostCancellous: hostSplit.cancellous.getAttribute('position')?.count ? hostSplit.cancellous : null,
      fragCortical: fragSplit.cortical,
      fragCancellous: fragSplit.cancellous.getAttribute('position')?.count ? fragSplit.cancellous : null,
    };
  } catch {
    normCutter.dispose();
    boneGeo.dispose();
    matA.dispose();
    matB.dispose();
    const fallbackFrag = extractSurfaceNets(
      (x, y, z) => sdEllipsoid(x, y, z, -0.02 * s, -0.36 * s, -0.16 * s, 0.30 * s, 0.21 * s, 0.14 * s),
      [-0.48 * s, -0.70 * s, -0.44 * s],
      [0.44 * s, -0.04 * s, 0.14 * s],
      24,
      22,
      22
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

  const isNormal = typeId === 'Normal';
  const isBulge = typeId === 'Disc-Bulge';
  const isProtrusion = typeId === 'Protrusion';
  const isExtrusion = typeId === 'Extrusion';
  const isSequestration = typeId === 'Sequestration';
  const isFarLateral = typeId === 'Far-Lateral';
  const isSpondy = typeId === 'Spondylolysis';
  const isBurst = typeId === 'Burst-TLICS';

  const l4SlipZ = isSpondy ? 0.38 * S : 0;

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
      pinSublabel: 'Meyerding Grade II Anterior Slip (~30%)',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'l4-spondy-posterior',
      label: 'L4 Detached Posterior Arch (Bilateral Pars Defect)',
      corticalGeo: parsCsg.postCortical,
      cancellousGeo: parsCsg.postCancellous,
      colorHex: '#e44b4b',
      defaultColorHex: '#ede5d6',
      displacedPos: [0, 0.02 * S, -0.06 * S],
      explodePos: [0, 0.46 * S, -0.58 * S],
      pinSublabel: 'Bilateral CSG Pars Defect + Grade II Slip',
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
      displacedPos: isBurst ? [0, -0.07 * S, 0.04 * S] : [0, 0, 0],
      displacedRot: isBurst ? [0.09, 0, 0] : [0, 0, 0],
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
      opacity: 0.26,
      displacedPos: isBurst ? [0, -0.02 * S, 0.02 * S] : [0, 0, 0],
      displacedRot: isBurst ? [0.09, 0, 0] : [0, 0, 0],
      explodePos: [0, 0.56 * S, -0.52 * S],
      anatomicalGroup: 'primary',
    });

    if (isBurst) {
      // Real three-bvh-csg Collapsed & Anteriorly Wedged L5 Burst Body + Bold Retropulsed Middle-Column Wedge!
      const l5BurstAnt = buildLumbarVertebraPart('L5', 'burst-anterior', S);
      const burstCsg = carveL5BurstRetropulsion(l5BurstAnt, S);
      l5BurstAnt.dispose();

      specs.push({
        id: 'l5-burst-host',
        label: 'L5 Collapsed Burst Body (Anterior Wedge)',
        corticalGeo: burstCsg.hostCortical,
        cancellousGeo: burstCsg.hostCancellous,
        colorHex: '#ede5d6',
        defaultColorHex: '#ede5d6',
        displacedPos: [0, -0.04 * S, 0.04 * S],
        displacedScale: [1.04, 0.92, 1.03],
        explodePos: [0, -0.62 * S, 0.20 * S],
        pinSublabel: 'Collapsed Wedged L5 Burst Body',
        anatomicalGroup: 'primary',
      });

      // Vivid sculpted crimson cortical burst fracture fissures across collapsed anterior/lateral L5 body
      specs.push({
        id: 'l5-burst-fissures',
        label: 'L5 Comminuted Cortical Burst Fissures',
        corticalGeo: buildBurstCorticalFissures(S),
        cancellousGeo: null,
        colorHex: '#e44b4b',
        defaultColorHex: '#e44b4b',
        displacedPos: [0, -0.04 * S, 0.05 * S],
        displacedScale: [1.04, 0.92, 1.03],
        explodePos: [-0.22 * S, -0.62 * S, 0.34 * S],
        isPathologyAccent: true,
        anatomicalGroup: 'primary',
      });

      specs.push({
        id: 'l5-retropulsed-fragment',
        label: 'Retropulsed Posterior Cortical Wall Wedge',
        corticalGeo: burstCsg.fragCortical,
        cancellousGeo: burstCsg.fragCancellous,
        colorHex: '#e44b4b',
        defaultColorHex: '#e44b4b',
        displacedPos: [0, 0.03 * S, -0.34 * S],
        displacedRot: [0.22, 0, 0],
        explodePos: [0, -0.34 * S, -0.68 * S],
        pinSublabel: 'Retropulsed Middle-Column Wedge',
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
        opacity: 0.24,
        explodePos: [0, -0.60 * S, -0.54 * S],
        anatomicalGroup: 'primary',
      });

      // Vivid crimson torn Posterior Ligamentous Complex ribbons (supraspinous/interspinous/flavum = +3 TLICS!)
      specs.push({
        id: 'plc-torn',
        label: 'Disrupted Posterior Ligamentous Complex (PLC)',
        corticalGeo: buildPosteriorLigamentousComplex(true, S),
        cancellousGeo: null,
        colorHex: '#e44b4b',
        defaultColorHex: '#e44b4b',
        displacedPos: [0, 0.04 * S, -0.10 * S],
        displacedRot: [0.14, 0, 0],
        explodePos: [0, 0, -0.86 * S],
        pinSublabel: 'Torn PLC (TLICS +3)',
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
        opacity: 0.24,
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
  //    Translucent Ivory Thecal Sac, Bilateral L4 Exiting & L5 Traversing Roots
  // --------------------------------------------------------------------------
  const discOpts: DiscShapeOptions = {
    bulgeRadial: isBulge ? 0.15 : 0,
    heightScale: isBulge ? 0.88 : isSpondy ? 0.86 : isBurst ? 0.86 : 1.0,
    posteriorShearZ: isSpondy ? l4SlipZ * 0.62 : 0,
    annularTearNotch: isSequestration,
    burstConform: isBurst,
  };

  // Calm slate-blue parent Annulus Fibrosus (#6a88a8) contrasting sharply with coral-crimson herniations (#e84550)!
  const annulusGeo = buildIntervertebralDisc(false, S, discOpts);
  specs.push({
    id: 'l4-l5-annulus',
    label: isBulge
      ? 'L4–L5 Annulus Fibrosus (Circumferential Bulge > 25%)'
      : 'L4–L5 Annulus Fibrosus',
    corticalGeo: annulusGeo,
    cancellousGeo: null,
    colorHex: isBulge ? '#e84550' : '#6a88a8',
    defaultColorHex: isBulge ? '#e84550' : '#6a88a8',
    opacity: isBulge ? 0.58 : 0.46,
    displacedPos: isBulge ? [0, 0, -0.06 * S] : isBurst ? [0, -0.03 * S, 0.02 * S] : [0, 0, 0],
    displacedScale: isBulge ? [1.06, 0.94, 1.09] : [1, 1, 1],
    explodePos: [0, 0, 0.24 * S],
    pinSublabel: isBulge
      ? 'Symmetric Bulge (> 25% / > 90°)'
      : isSequestration
        ? 'Parent Annular Exit Fissure'
        : isSpondy
          ? 'Sheared L4–L5 Disc (Pseudo-Bulge)'
          : isNormal
            ? 'Intact Slate-Blue Annulus'
            : undefined,
    isPathologyAccent: isBulge,
    isCutoutFragment: isBulge,
    anatomicalGroup: 'secondary',
  });

  // Inner gel-like Nucleus Pulposus (#5582ac hydrated vs slightly desiccated in degenerative states)
  const nucleusGeo = buildIntervertebralDisc(true, S, discOpts);
  specs.push({
    id: 'l4-l5-nucleus',
    label: 'L4–L5 Nucleus Pulposus',
    corticalGeo: nucleusGeo,
    cancellousGeo: null,
    colorHex: isBulge || isSequestration ? '#496e94' : '#5b8ab8',
    defaultColorHex: isBulge || isSequestration ? '#496e94' : '#5b8ab8',
    displacedPos: isBurst ? [0, -0.03 * S, 0.02 * S] : [0, 0, 0],
    explodePos: [0, 0, 0.24 * S],
    anatomicalGroup: 'secondary',
  });

  // Vivid Glowing Coral-Crimson Focal Disc Herniation Pathology Meshes (#e84550, isPathologyAccent: true)
  if (isProtrusion) {
    specs.push({
      id: 'disc-protrusion',
      label: 'Broad-Based Posterolateral Disc Protrusion',
      corticalGeo: buildFocalHerniationMesh('Protrusion', S),
      cancellousGeo: null,
      colorHex: '#e84550',
      defaultColorHex: '#e84550',
      displacedPos: [-0.04 * S, 0, -0.10 * S],
      displacedScale: [1.06, 1.04, 1.14],
      explodePos: [-0.28 * S, 0, -0.34 * S],
      pinSublabel: 'Broad-Based Protrusion · Base > Dome',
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
      colorHex: '#e84550',
      defaultColorHex: '#e84550',
      displacedPos: [-0.04 * S, -0.10 * S, -0.11 * S],
      displacedScale: [1.08, 1.10, 1.12],
      explodePos: [-0.34 * S, -0.22 * S, -0.44 * S],
      pinSublabel: 'Caudal Extrusion · Compresses L5 Root',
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
      colorHex: '#e84550',
      defaultColorHex: '#e84550',
      displacedPos: [-0.04 * S, -0.18 * S, -0.12 * S],
      displacedRot: [0.14, 0.16, -0.12],
      explodePos: [-0.38 * S, -0.38 * S, -0.52 * S],
      pinSublabel: 'Detached Free Fragment · Compresses L5',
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
      colorHex: '#e84550',
      defaultColorHex: '#e84550',
      displacedPos: [-0.10 * S, 0.08 * S, -0.06 * S],
      displacedScale: [1.10, 1.08, 1.08],
      explodePos: [-0.62 * S, 0.16 * S, -0.28 * S],
      pinSublabel: 'Far-Lateral Herniation · Hits Exiting L4',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // Translucent Ivory Thecal Sac (Cauda Equina) visibly indented/flattened by retropulsion & herniations!
  let thecalIndent: ThecalIndent | undefined;
  if (isBulge) {
    thecalIndent = { x: 0, y: 0, z: -0.24, rx: 0.28, ry: 0.22, depth: 0.10 };
  } else if (isProtrusion) {
    thecalIndent = { x: -0.17, y: -0.02, z: -0.26, rx: 0.18, ry: 0.18, depth: 0.10 };
  } else if (isExtrusion) {
    thecalIndent = { x: -0.18, y: -0.22, z: -0.28, rx: 0.19, ry: 0.26, depth: 0.14 };
  } else if (isSequestration) {
    thecalIndent = { x: -0.17, y: -0.46, z: -0.28, rx: 0.17, ry: 0.24, depth: 0.12 };
  } else if (isBurst) {
    // Dramatic deep flattening/indentation of anterior thecal sac right where retropulsed L5 wedge strikes!
    thecalIndent = { x: -0.02, y: -0.34, z: -0.24, rx: 0.29, ry: 0.29, depth: 0.25 };
  }

  const thecalGeo = buildThecalSac(S, thecalIndent, l4SlipZ);
  specs.push({
    id: 'thecal-sac',
    label: isBurst ? 'Thecal Sac / Cauda Equina (Canal Compromise)' : 'Thecal Sac (Cauda Equina)',
    corticalGeo: thecalGeo,
    cancellousGeo: null,
    colorHex: '#efe2bc',
    defaultColorHex: '#efe2bc',
    opacity: 0.46,
    explodePos: [0, 0, -0.24 * S],
    pinSublabel: isBurst
      ? 'Flattened Thecal Sac (> 40% Canal)'
      : isBulge
        ? 'Broad Ventral Thecal Flattening'
        : isNormal
          ? 'Uncompressed Schizas Grade A Sac'
          : undefined,
    anatomicalGroup: 'secondary',
  });

  // Bilateral L4 Exiting Nerve Roots (Pale ivory base + warm amber-crimson compression tint when impinged!)
  const rightL4Geo = buildL4ExitingRoot('right', S, isFarLateral);
  if (isFarLateral) {
    // Highlight compressed L4 DRG + distal irritated root tip in warm amber-crimson against pale-ivory proximal root
    shadeSurfaceZone(rightL4Geo, new THREE.Vector3(-0.62 * S, 0.34 * S, -0.40 * S), 0.36 * S, '#ede4c8', '#e8523c', 0.94);
    shadeSurfaceZone(rightL4Geo, new THREE.Vector3(-1.02 * S, 0.04 * S, -0.20 * S), 0.44 * S, '#ede4c8', '#f0863a', 0.88);
  } else if (isSpondy) {
    // Subtle bilateral craniocaudal foraminal impingement tint beneath forward-slipped L4 pedicle
    shadeSurfaceZone(rightL4Geo, new THREE.Vector3(-0.58 * S, 0.25 * S, -0.31 * S), 0.30 * S, '#ede4c8', '#e87a3c', 0.78);
  }
  specs.push({
    id: 'right-l4-exiting-root',
    label: isFarLateral
      ? 'Right Exiting L4 Nerve Root (Compressed in Foramen!)'
      : 'Right Exiting L4 Nerve Root',
    corticalGeo: rightL4Geo,
    cancellousGeo: null,
    colorHex: isFarLateral ? '#f07c38' : '#ede4c8',
    defaultColorHex: '#ede4c8',
    displacedPos: isFarLateral ? [-0.05 * S, 0.08 * S, -0.08 * S] : [0, 0, 0],
    explodePos: [-0.34 * S, 0.16 * S, -0.18 * S],
    pinSublabel: isFarLateral
      ? 'Compressed Exiting L4 Root (DRG)'
      : isNormal
        ? 'Exiting L4 Root (Under L4 Pedicle)'
        : undefined,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'left-l4-exiting-root',
    label: 'Left Exiting L4 Nerve Root',
    corticalGeo: buildL4ExitingRoot('left', S, false),
    cancellousGeo: null,
    colorHex: '#ede4c8',
    defaultColorHex: '#ede4c8',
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

  const rightL5Geo = buildL5TraversingRoot('right', S, l5Mode);
  if (rightL5Compressed) {
    // Vivid warm amber-crimson impingement tint at focal compression site & distal irritated nerve root tip
    const hitY = l5Mode === 'protrusion' ? -0.06 * S : l5Mode === 'extrusion' ? -0.34 * S : -0.50 * S;
    shadeSurfaceZone(rightL5Geo, new THREE.Vector3(-0.34 * S, hitY, -0.44 * S), 0.36 * S, '#ede4c8', '#e84d3c', 0.94);
    shadeSurfaceZone(rightL5Geo, new THREE.Vector3(-0.90 * S, -0.98 * S, -0.22 * S), 0.50 * S, '#ede4c8', '#f28c38', 0.88);
  }
  specs.push({
    id: 'right-l5-traversing-root',
    label: rightL5Compressed
      ? 'Right Traversing L5 Nerve Root (Compressed!)'
      : 'Right Traversing L5 Nerve Root',
    corticalGeo: rightL5Geo,
    cancellousGeo: null,
    colorHex: rightL5Compressed ? '#f07c38' : '#ede4c8',
    defaultColorHex: '#ede4c8',
    displacedPos:
      l5Mode === 'extrusion'
        ? [-0.07 * S, -0.02 * S, -0.12 * S]
        : l5Mode === 'sequestration'
          ? [-0.06 * S, -0.03 * S, -0.10 * S]
          : l5Mode === 'protrusion'
            ? [-0.04 * S, 0, -0.07 * S]
            : [0, 0, 0],
    explodePos: [-0.34 * S, -0.18 * S, -0.22 * S],
    pinSublabel:
      l5Mode === 'protrusion'
        ? 'Impinged Traversing L5 Root'
        : l5Mode === 'extrusion'
          ? 'Compressed L5 Root (Lee Grade 3)'
          : l5Mode === 'sequestration'
            ? 'Compressed Right Traversing L5 Root'
            : isFarLateral
              ? 'Spared Traversing L5 Root'
              : isNormal
                ? 'Traversing L5 Root (Lateral Recess)'
                : undefined,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'left-l5-traversing-root',
    label: 'Left Traversing L5 Nerve Root',
    corticalGeo: buildL5TraversingRoot('left', S, 'none'),
    cancellousGeo: null,
    colorHex: '#ede4c8',
    defaultColorHex: '#ede4c8',
    explodePos: [0.34 * S, -0.18 * S, -0.22 * S],
    anatomicalGroup: 'secondary',
  });

  return specs;
}
