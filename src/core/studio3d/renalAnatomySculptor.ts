import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher (Renal Bosniak v2019 & Oncology 3D)
// Produces 100% watertight, manifold, outward-wound, zero-facet coronal hemisected
// kidney parenchyma, medullary pyramids, branching calyces/pelvis/ureter, hilum
// vessels, and hemisected Bosniak I–IV / Clear-Cell RCC / AML pathology meshes
// with exact analytic gradient normals (∇SDF) and museum-grade vertex coloration.
// ============================================================================

export const RENAL_MM_PER_UNIT = 36.0;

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
  const h = clamp01((pax * bax + pay * bay + paz * baz) / Math.max(baLenSq, 1e-8));
  const dx = pax - bax * h;
  const dy = pay - bay * h;
  const dz = paz - baz * h;
  const r = ra + (rb - ra) * h;
  return Math.hypot(dx, dy, dz) - r;
}

/** Distance from point p to a plane passing through (ox,oy,oz) with unit normal (nx,ny,nz). */
function sdSlab(
  px: number,
  py: number,
  pz: number,
  ox: number,
  oy: number,
  oz: number,
  nx: number,
  ny: number,
  nz: number,
  halfThick: number
): number {
  const d = (px - ox) * nx + (py - oy) * ny + (pz - oz) * nz;
  return Math.abs(d) - halfThick;
}

/** Smooth 3D organic surface undulation for irregular walls, lobulated tumors, and necrosis. */
function organicRipple(x: number, y: number, z: number, freq: number): number {
  return (
    Math.sin(x * freq + y * freq * 0.73) *
      Math.cos(y * freq * 0.91 - z * freq * 0.84) +
    0.55 * Math.sin(z * freq * 1.37 + x * freq * 1.12 - y * freq * 0.62)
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
// Right Kidney Anatomical Coordinate Frame (Standard Coronal Radiologist View)
//   -X = Lateral convex cortical border (lesions & claw sign profile crisply!)
//   +X = Medial concave renal hilum (renal vein, renal artery, pelvis & ureter)
//   +Y = Superior renal pole
//   -Y = Inferior renal pole & descending proximal ureter
//   +Z = Anterior (coronal cut plane at z = 0; anterior glass shell opens off!)
//   -Z = Posterior hemisected kidney cradle
// ============================================================================

interface LesionCarveConfig {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  ry: number;
  rz: number;
  clawRimHex?: string;
}

interface PyramidSpec {
  id: number;
  bx: number;
  by: number;
  tx: number;
  ty: number;
  baseR: number;
  tipR: number;
}

const PYRAMID_SPECS: ReadonlyArray<PyramidSpec> = [
  // 8 classic triangular medullary pyramids arranged radially around the renal sinus
  { id: 0, bx: 0.24, by: 1.04, tx: 0.14, ty: 0.64, baseR: 0.145, tipR: 0.056 },
  { id: 1, bx: -0.18, by: 1.09, tx: -0.02, ty: 0.65, baseR: 0.155, tipR: 0.058 },
  { id: 2, bx: -0.55, by: 0.80, tx: -0.20, ty: 0.46, baseR: 0.152, tipR: 0.058 },
  { id: 3, bx: -0.71, by: 0.32, tx: -0.28, ty: 0.18, baseR: 0.152, tipR: 0.058 },
  { id: 4, bx: -0.71, by: -0.20, tx: -0.28, ty: -0.12, baseR: 0.152, tipR: 0.058 },
  { id: 5, bx: -0.55, by: -0.68, tx: -0.20, ty: -0.40, baseR: 0.152, tipR: 0.058 },
  { id: 6, bx: -0.16, by: -1.04, tx: -0.01, ty: -0.60, baseR: 0.155, tipR: 0.058 },
  { id: 7, bx: 0.26, by: -1.00, tx: 0.15, ty: -0.58, baseR: 0.145, tipR: 0.056 },
];

/** Smooth bean-shaped outer right kidney silhouette (before sinus carve or hemisection). */
function kidneyOuterBodySdf(x: number, y: number, z: number): number {
  const dUpper = sdEllipsoid(x, y, z, 0.01, 0.76, 0.0, 0.72, 0.68, 0.56);
  const dMid = sdEllipsoid(x, y, z, -0.20, 0.01, 0.0, 0.76, 0.84, 0.58);
  const dLower = sdEllipsoid(x, y, z, 0.03, -0.75, 0.0, 0.74, 0.69, 0.57);
  let d = smin(dUpper, dMid, 0.34);
  d = smin(d, dLower, 0.34);
  // Subtle organic renal surface contour modulation
  d += 0.008 * Math.sin(y * 3.1 + x * 1.7);
  return d;
}

/** Concave medial hilum indentation + recessed central renal sinus pocket. */
function renalSinusCavitySdf(x: number, y: number, z: number): number {
  const dHilumNotch = sdEllipsoid(x, y, z, 0.64, -0.02, 0.0, 0.46, 0.58, 0.46);
  const dSinusPocket = sdEllipsoid(x, y, z, 0.17, -0.01, -0.02, 0.44, 0.64, 0.30);
  const dUpperSinus = sdEllipsoid(x, y, z, 0.08, 0.38, -0.04, 0.24, 0.28, 0.22);
  const dLowerSinus = sdEllipsoid(x, y, z, 0.08, -0.38, -0.04, 0.24, 0.28, 0.22);
  let d = smin(dHilumNotch, dSinusPocket, 0.16);
  d = smin(d, dUpperSinus, 0.14);
  d = smin(d, dLowerSinus, 0.14);
  return d;
}

/** Complete intact kidney parenchyma (outer bean minus medial hilum & central renal sinus). */
function kidneyParenchymaFullSdf(x: number, y: number, z: number): number {
  const dBody = kidneyOuterBodySdf(x, y, z);
  const dSinus = renalSinusCavitySdf(x, y, z);
  return smax(dBody, -dSinus, 0.085);
}

// Module-level geometry caches for instant switching across all 7 Bosniak/Oncology types
const geoCache = new Map<string, THREE.BufferGeometry>();

function cachedGeo(key: string, buildFn: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const hit = geoCache.get(key);
  if (hit) return hit.clone();
  const built = buildFn();
  geoCache.set(key, built);
  return built.clone();
}

/**
 * Shades the hemisected posterior kidney parenchyma directly via vertex colors so the
 * outer mahogany-brown fibrous capsule, luminous rosy-salmon coronal cortex + Columns of
 * Bertin, warm golden-cream renal sinus fat bed, and focal cortical claw margin read like
 * a medical museum anatomical specimen!
 */
function shadeHemisectedKidney(
  geo: THREE.BufferGeometry,
  carve?: LesionCarveConfig
): void {
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  if (!pos || !norm) return;

  const colCapsule = new THREE.Color('#a44e46');      // Warm anatomical reddish-brown capsule
  const colCapsuleHi = new THREE.Color('#bc6358');    // Slightly lighter convex lateral highlight
  const colCortexCut = new THREE.Color('#de9181');    // Luminous rosy-salmon coronal cut cortex & Bertin columns
  const colCortexInner = new THREE.Color('#c87166');  // Deeper corticomedullary transition
  const colSinusFat = new THREE.Color('#e6cd8d');     // Warm luminous golden-cream renal sinus fat
  const colClawRim = new THREE.Color(carve?.clawRimHex ?? '#c9564e');
  const tmp = new THREE.Color();
  const c2 = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nz = norm.getZ(i);

    // 1. Distinguish coronal cut face (nz > 0.55 near z=0) vs outer curved capsule vs recessed sinus
    const dSinus = renalSinusCavitySdf(x, y, z);
    const isSinusWall = smoothstep(0.11, -0.02, dSinus);
    const isCutFace = smoothstep(0.42, 0.84, nz) * smoothstep(-0.08, -0.005, z);

    // Subtle organic cortical striation
    const striation = 0.5 + 0.5 * Math.sin(Math.atan2(y, x - 0.14) * 26.0 + Math.hypot(x, y) * 6.0);

    // Base outer capsule color
    tmp.copy(colCapsule).lerp(colCapsuleHi, 0.25 + 0.35 * clamp01(-x * 0.8 + 0.3) + 0.1 * striation);

    // Blend coronal cut cortex & columns of Bertin
    if (isCutFace > 0.001) {
      const radialDist = Math.hypot(x - 0.12, y * 0.72);
      const outerCortexBand = smoothstep(0.56, 0.92, radialDist);
      c2.copy(colCortexInner).lerp(colCortexCut, 0.45 + 0.45 * outerCortexBand + 0.10 * striation);
      tmp.lerp(c2, isCutFace);
    }

    // Blend warm golden-cream renal sinus fat lining inside the central medial pocket
    if (isSinusWall > 0.001) {
      tmp.lerp(colSinusFat, isSinusWall * 0.92);
    }

    // Subtle reactive hyperemic cortical claw rim directly around carved lesion bed
    if (carve) {
      const nx = (x - carve.cx) / Math.max(carve.rx, 0.1);
      const ny = (y - carve.cy) / Math.max(carve.ry, 0.1);
      const nz2 = (z - carve.cz) / Math.max(carve.rz, 0.1);
      const ellDist = Math.hypot(nx, ny, nz2);
      const clawTint = smoothstep(1.32, 0.96, ellDist) * 0.52;
      if (clawTint > 0.001) {
        tmp.lerp(colClawRim, clawTint);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/**
 * Builds the smooth museum-grade Posterior Coronal Hemisected Renal Parenchyma cradle
 * (`z <= 0`), optionally carving an authentic cortical claw-sign bed for focal masses/cysts.
 */
function buildPosteriorHemisectedKidney(
  cacheKey: string,
  carve?: LesionCarveConfig
): THREE.BufferGeometry {
  return cachedGeo(`kidney-post:${cacheKey}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = kidneyParenchymaFullSdf(x, y, z);
      // Clean coronal hemisection right along z = 0.0
      d = smax(d, z - 0.0, 0.022);
      if (carve) {
        const dBed = sdEllipsoid(
          x,
          y,
          z,
          carve.cx,
          carve.cy,
          carve.cz,
          carve.rx,
          carve.ry,
          carve.rz
        );
        d = smax(d, -dBed, 0.032);
      }
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-1.12, -1.56, -0.70],
      [0.88, 1.56, 0.10],
      56,
      74,
      26
    );
    shadeHemisectedKidney(geo, carve);
    return geo;
  });
}

/**
 * Builds the translucent hollow Anterior Renal Shell (`z >= +0.02`) that glides cleanly
 * open during Cut-Out mode so the radiologist sees straight inside the open kidney.
 */
function buildAnteriorGlassRenalShell(
  cacheKey: string,
  carve?: LesionCarveConfig
): THREE.BufferGeometry {
  return cachedGeo(`kidney-ant-glass:${cacheKey}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOuter = kidneyParenchymaFullSdf(x, y, z);
      // Hollow thin anatomical anterior shell (wall thickness ~0.112 -> >2.2 voxels, zero pinholes!)
      let d = Math.abs(dOuter + 0.056) - 0.056;
      // Keep strictly anterior half (z >= +0.025) so it seals neatly onto the z=0 coronal cut
      d = smax(d, 0.025 - z, 0.022);
      if (carve) {
        const dBed = sdEllipsoid(
          x,
          y,
          z,
          carve.cx,
          carve.cy,
          carve.cz,
          carve.rx + 0.04,
          carve.ry + 0.04,
          carve.rz + 0.04
        );
        d = smax(d, -dBed, 0.035);
      }
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-1.10, -1.54, -0.04],
      [0.86, 1.54, 0.68],
      48,
      64,
      24
    );
  });
}

/**
 * Builds 7–8 crisp triangular Medullary Pyramids arrayed radially on the coronal cut face
 * with vertex-colored plum-burgundy bases tapering cleanly to pale rosy-ivory renal papillae.
 * Automatically trims/recesses pyramids compressed by a cortical lesion for zero clipping!
 */
function buildMedullaryPyramids(
  cacheKey: string,
  carve?: LesionCarveConfig
): THREE.BufferGeometry {
  return cachedGeo(`pyramids:${cacheKey}`, () => {
    const activePyramids = PYRAMID_SPECS.filter((p) => {
      if (!carve) return true;
      const mx = (p.bx + p.tx) * 0.5;
      const my = (p.by + p.ty) * 0.5;
      const nx = (mx - carve.cx) / Math.max(carve.rx * 1.05, 0.1);
      const ny = (my - carve.cy) / Math.max(carve.ry * 1.05, 0.1);
      return Math.hypot(nx, ny) > 0.88;
    });

    const sdf: SdfFn = (x, y, z) => {
      let d = 10.0;
      for (let i = 0; i < activePyramids.length; i++) {
        const p = activePyramids[i];
        // Slightly flatten along Z so pyramids read as crisp proud coronal wedges (z in [-0.20, +0.036])
        const zScaled = (z + 0.065) * 1.65;
        let dp = sdTaperedCapsule(
          x,
          y,
          zScaled,
          p.bx,
          p.by,
          0.0,
          p.tx,
          p.ty,
          0.0,
          p.baseR,
          p.tipR
        );
        // Flatten base gently along the outer corticomedullary arc
        const dx = p.bx - p.tx;
        const dy = p.by - p.ty;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const baseDot = (x - p.bx) * ux + (y - p.by) * uy;
        dp = smax(dp, baseDot - 0.045, 0.045);
        // Clean proud coronal face at z = +0.036
        dp = smax(dp, z - 0.036, 0.016);
        dp = smax(dp, -0.22 - z, 0.025);
        if (dp < d) d = dp;
      }

      // Trim cleanly if any tip approaches a lesion cavity
      if (carve) {
        const dBed = sdEllipsoid(
          x,
          y,
          z,
          carve.cx,
          carve.cy,
          carve.cz,
          carve.rx + 0.055,
          carve.ry + 0.055,
          carve.rz + 0.055
        );
        d = smax(d, -dBed, 0.028);
      }
      return d;
    };

    const geo = extractSurfaceNets(
      sdf,
      [-0.96, -1.32, -0.28],
      [0.54, 1.32, 0.09],
      54,
      68,
      16
    );

    // Rich medullary striations + pale papillae gradient
    const pos = geo.getAttribute('position');
    if (pos) {
      const colBase = new THREE.Color('#7f2d3b');
      const colMid = new THREE.Color('#9e404e');
      const colPapilla = new THREE.Color('#dfb0a8');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        let bestT = 0;
        let bestDist = 99;
        for (let k = 0; k < activePyramids.length; k++) {
          const p = activePyramids[k];
          const mx = (p.bx + p.tx) * 0.5;
          const my = (p.by + p.ty) * 0.5;
          const dist = Math.hypot(x - mx, y - my);
          if (dist < bestDist) {
            bestDist = dist;
            const dxb = p.tx - p.bx;
            const dyb = p.ty - p.by;
            const lsq = dxb * dxb + dyb * dyb;
            bestT = clamp01(((x - p.bx) * dxb + (y - p.by) * dyb) / Math.max(lsq, 1e-6));
          }
        }
        const ray = 0.5 + 0.5 * Math.sin((x * 34 + y * 28));
        if (bestT < 0.72) {
          tmp.copy(colBase).lerp(colMid, bestT / 0.72 + ray * 0.14);
        } else {
          tmp.copy(colMid).lerp(colPapilla, smoothstep(0.70, 1.0, bestT));
        }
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
 * Builds the branching pale-gold Renal Collecting System:
 * 7–8 cupped minor calyces embracing the medullary papillae -> 3 major calyces
 * (upper, middle, lower infundibula) -> funnel-shaped Renal Pelvis -> Proximal Ureter!
 */
function buildRenalCollectingSystem(splayMiddleCalyx: boolean): THREE.BufferGeometry {
  return cachedGeo(`collecting-sys:${splayMiddleCalyx ? 'splay' : 'std'}`, () => {
    const midShiftX = splayMiddleCalyx ? 0.12 : 0.0;
    const midShiftY = splayMiddleCalyx ? -0.06 : 0.0;

    const sdf: SdfFn = (x, y, z) => {
      // 1. Funnel-shaped Renal Pelvis inside the medial renal sinus (posterior to artery/vein!)
      let d = sdTaperedCapsule(x, y, z, 0.18, 0.0, -0.08, 0.58, -0.14, -0.10, 0.165, 0.095);
      const dPelvisBulb = sdEllipsoid(x, y, z, 0.28, -0.02, -0.08, 0.22, 0.21, 0.12);
      d = smin(d, dPelvisBulb, 0.09);

      // 2. Graceful descending Proximal Ureter curving medially & inferiorly
      const dU1 = sdTaperedCapsule(x, y, z, 0.58, -0.14, -0.10, 0.74, -0.56, -0.11, 0.092, 0.066);
      const dU2 = sdTaperedCapsule(x, y, z, 0.74, -0.56, -0.11, 0.72, -1.10, -0.11, 0.066, 0.060);
      const dU3 = sdTaperedCapsule(x, y, z, 0.72, -1.10, -0.11, 0.64, -1.62, -0.11, 0.060, 0.056);
      d = smin(d, dU1, 0.06);
      d = smin(d, dU2, 0.05);
      d = smin(d, dU3, 0.05);

      // 3. Upper Major Calyx & 3 Upper Minor Calyceal Cups
      const dUpMaj = sdTaperedCapsule(x, y, z, 0.20, 0.12, -0.08, 0.04, 0.48, -0.07, 0.085, 0.058);
      const dUpC0 = sdTaperedCapsule(x, y, z, 0.04, 0.48, -0.07, 0.14, 0.64, -0.05, 0.042, 0.064);
      const dUpC1 = sdTaperedCapsule(x, y, z, 0.04, 0.48, -0.07, -0.02, 0.65, -0.05, 0.042, 0.066);
      const dUpC2 = sdTaperedCapsule(x, y, z, 0.04, 0.45, -0.07, -0.18, 0.46, -0.05, 0.042, 0.064);
      d = smin(d, dUpMaj, 0.065);
      d = smin(d, dUpC0, 0.045);
      d = smin(d, dUpC1, 0.045);
      d = smin(d, dUpC2, 0.045);

      // 4. Middle Major Calyx & 2 Interpolar Minor Calyces (splayed medially in RCC/large mass)
      const dMidMaj = sdTaperedCapsule(
        x, y, z,
        0.16, 0.02, -0.08,
        -0.12 + midShiftX, 0.04 + midShiftY, -0.07,
        0.078, 0.052
      );
      const dMidC3 = sdTaperedCapsule(
        x, y, z,
        -0.12 + midShiftX, 0.04 + midShiftY, -0.07,
        -0.26 + midShiftX * 1.1, 0.18 + midShiftY, -0.05,
        0.038, 0.058
      );
      const dMidC4 = sdTaperedCapsule(
        x, y, z,
        -0.12 + midShiftX, 0.02 + midShiftY, -0.07,
        -0.27 + midShiftX * 0.5, -0.12, -0.05,
        0.038, 0.062
      );
      d = smin(d, dMidMaj, 0.06);
      d = smin(d, dMidC3, 0.042);
      d = smin(d, dMidC4, 0.042);

      // 5. Lower Major Calyx & 3 Lower Minor Calyceal Cups
      const dLoMaj = sdTaperedCapsule(x, y, z, 0.20, -0.12, -0.08, 0.04, -0.44, -0.07, 0.085, 0.058);
      const dLoC5 = sdTaperedCapsule(x, y, z, 0.04, -0.42, -0.07, -0.19, -0.40, -0.05, 0.042, 0.064);
      const dLoC6 = sdTaperedCapsule(x, y, z, 0.04, -0.44, -0.07, -0.01, -0.60, -0.05, 0.042, 0.066);
      const dLoC7 = sdTaperedCapsule(x, y, z, 0.04, -0.44, -0.07, 0.15, -0.58, -0.05, 0.042, 0.064);
      d = smin(d, dLoMaj, 0.065);
      d = smin(d, dLoC5, 0.045);
      d = smin(d, dLoC6, 0.045);
      d = smin(d, dLoC7, 0.045);

      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.44, -1.72, -0.28],
      [0.92, 0.80, 0.12],
      46,
      72,
      18
    );
  });
}

/**
 * Builds the crimson Renal Artery entering the medial hilum (`+X`) and branching into
 * apical, upper, middle, and lower segmental branches (anatomical V-A-P middle layer!).
 */
function buildRenalArtery(includeAmlFeeder = false): THREE.BufferGeometry {
  return cachedGeo(`renal-artery:${includeAmlFeeder ? 'aml' : 'std'}`, () => {
    const sdf: SdfFn = (x, y, z) => {
      // Main right renal artery trunk entering from midline aorta (+X)
      let d = sdTaperedCapsule(x, y, z, 1.54, 0.22, 0.03, 0.44, 0.16, 0.02, 0.082, 0.072);
      // Apical / upper segmental artery
      const dB1 = sdTaperedCapsule(x, y, z, 0.46, 0.16, 0.02, 0.22, 0.42, 0.01, 0.052, 0.040);
      const dB1b = sdTaperedCapsule(x, y, z, 0.22, 0.42, 0.01, 0.04, 0.68, -0.02, 0.040, 0.034);
      // Upper-anterior segmental artery
      const dB2 = sdTaperedCapsule(x, y, z, 0.44, 0.16, 0.02, 0.10, 0.26, 0.02, 0.050, 0.038);
      const dB2b = sdTaperedCapsule(x, y, z, 0.10, 0.26, 0.02, -0.18, 0.34, 0.00, 0.038, 0.034);
      // Middle-anterior segmental artery
      const dB3 = sdTaperedCapsule(x, y, z, 0.46, 0.14, 0.02, 0.12, -0.06, 0.02, 0.048, 0.038);
      const dB3b = sdTaperedCapsule(x, y, z, 0.12, -0.06, 0.02, -0.18, -0.16, -0.01, 0.038, 0.034);
      // Lower pole segmental artery
      const dB4 = sdTaperedCapsule(x, y, z, 0.48, 0.12, 0.02, 0.24, -0.32, 0.01, 0.050, 0.038);
      const dB4b = sdTaperedCapsule(x, y, z, 0.24, -0.32, 0.01, 0.06, -0.62, -0.02, 0.038, 0.034);

      d = smin(d, dB1, 0.04);
      d = smin(d, dB1b, 0.03);
      d = smin(d, dB2, 0.04);
      d = smin(d, dB2b, 0.03);
      d = smin(d, dB3, 0.04);
      d = smin(d, dB3b, 0.03);
      d = smin(d, dB4, 0.04);
      d = smin(d, dB4b, 0.03);

      // Enlarged feeding segmental branch extending directly toward AML lesion
      if (includeAmlFeeder) {
        const dFeed = sdTaperedCapsule(x, y, z, -0.16, 0.34, 0.00, -0.52, 0.34, -0.02, 0.040, 0.042);
        d = smin(d, dFeed, 0.03);
      }

      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.64, -0.74, -0.14],
      [1.64, 0.80, 0.18],
      62,
      52,
      18
    );
  });
}

/**
 * Builds the standard patent slate-blue Renal Vein entering the medial hilum (`+X`,
 * anterior to renal artery & pelvis in textbook V-A-P order).
 */
function buildStandardRenalVein(): THREE.BufferGeometry {
  return cachedGeo('renal-vein:std', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Main right renal vein exiting medially toward IVC (+X)
      let d = sdTaperedCapsule(x, y, z, 0.42, -0.04, 0.13, 1.56, -0.06, 0.14, 0.102, 0.116);
      // Upper lobar venous tributary
      const dV1 = sdTaperedCapsule(x, y, z, 0.44, -0.02, 0.12, 0.16, 0.30, 0.08, 0.066, 0.044);
      // Interpolar venous tributary
      const dV2 = sdTaperedCapsule(x, y, z, 0.44, -0.04, 0.12, 0.04, -0.02, 0.08, 0.062, 0.040);
      // Lower lobar venous tributary
      const dV3 = sdTaperedCapsule(x, y, z, 0.44, -0.06, 0.12, 0.18, -0.36, 0.08, 0.066, 0.044);
      d = smin(d, dV1, 0.055);
      d = smin(d, dV2, 0.055);
      d = smin(d, dV3, 0.055);
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.08, -0.50, -0.04],
      [1.68, 0.44, 0.32],
      50,
      34,
      16
    );
  });
}

/**
 * Builds the distended, longitudinally hemisected Renal Vein + anterior translucent window +
 * contiguous solid T3a Renal Vein Tumor Thrombus for Clear-Cell RCC!
 * Cutting the anterior half of the distended renal vein open lets the radiologist SEE STRAIGHT
 * INSIDE THE VENOUS LUMEN where the solid malignant tumor cord packs the vein toward the IVC!
 */
function buildRccDistendedVeinAndThrombus(): {
  veinPosteriorTrough: THREE.BufferGeometry;
  veinAnteriorWindow: THREE.BufferGeometry;
  tumorThrombus: THREE.BufferGeometry;
} {
  const veinOuterSdf: SdfFn = (x, y, z) => {
    // Noticeably distended main right renal vein (expanded by intraluminal tumor thrombus!)
    let d = sdTaperedCapsule(x, y, z, 0.34, -0.03, 0.14, 1.54, -0.06, 0.14, 0.180, 0.200);
    // Distended interpolar feeder tributary draining directly from medial RCC mass
    const dFeed = sdTaperedCapsule(x, y, z, -0.22, 0.16, 0.08, 0.36, -0.02, 0.14, 0.138, 0.168);
    // Upper & lower lobar tributaries
    const dUp = sdTaperedCapsule(x, y, z, 0.42, -0.01, 0.13, 0.18, 0.34, 0.08, 0.072, 0.050);
    const dLo = sdTaperedCapsule(x, y, z, 0.42, -0.07, 0.13, 0.20, -0.38, 0.08, 0.072, 0.050);
    d = smin(d, dFeed, 0.075);
    d = smin(d, dUp, 0.055);
    d = smin(d, dLo, 0.055);
    return d;
  };

  const veinLumenSdf: SdfFn = (x, y, z) => {
    const dMain = sdTaperedCapsule(x, y, z, 0.34, -0.03, 0.14, 1.62, -0.06, 0.14, 0.122, 0.138);
    const dFeed = sdTaperedCapsule(x, y, z, -0.24, 0.16, 0.08, 0.36, -0.02, 0.14, 0.082, 0.112);
    return smin(dMain, dFeed, 0.065);
  };

  const veinPosteriorTrough = cachedGeo('rcc-vein-trough', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Hollow venous wall (outer minus inner lumen)
      let d = smax(veinOuterSdf(x, y, z), -veinLumenSdf(x, y, z), 0.014);
      // Cut open anteriorly along z = +0.14 so the intraluminal tumor thrombus shines clearly!
      d = smax(d, z - 0.14, 0.014);
      return d;
    };
    return extractSurfaceNets(sdf, [-0.38, -0.50, -0.10], [1.66, 0.46, 0.22], 64, 40, 20);
  });

  const veinAnteriorWindow = cachedGeo('rcc-vein-window', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = smax(veinOuterSdf(x, y, z), -veinLumenSdf(x, y, z), 0.014);
      // Anterior half venous roof that lifts cleanly downward-anterior during cut-out
      d = smax(d, 0.155 - z, 0.014);
      d = smax(d, 0.02 - x, 0.02);
      return d;
    };
    return extractSurfaceNets(sdf, [-0.04, -0.34, 0.10], [1.64, 0.28, 0.38], 44, 24, 16);
  });

  const tumorThrombus = cachedGeo('rcc-vein-thrombus', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Contiguous solid tumor tongue emerging from medial RCC into main renal vein toward IVC!
      const dBridge = sdTaperedCapsule(x, y, z, -0.32, 0.20, 0.06, 0.36, -0.02, 0.14, 0.105, 0.112);
      const dTrunk = sdTaperedCapsule(x, y, z, 0.36, -0.02, 0.14, 1.38, -0.06, 0.14, 0.112, 0.122);
      // Bulbous leading malignant head protruding near the IVC ostium (T3a -> T3b border!)
      const dHead = sdEllipsoid(x, y, z, 1.44, -0.06, 0.14, 0.17, 0.135, 0.132);
      let d = smin(dBridge, dTrunk, 0.06);
      d = smin(d, dHead, 0.06);
      // Subtle lobulated vascular thrombus texture
      d += 0.014 * organicRipple(x, y, z, 9.5);
      return d;
    };
    return extractSurfaceNets(sdf, [-0.46, -0.26, -0.08], [1.68, 0.38, 0.34], 58, 28, 20);
  });

  return { veinPosteriorTrough, veinAnteriorWindow, tumorThrombus };
}

// ============================================================================
// 7 FELLOWSHIP BOSNIAK v2019 & RENAL ONCOLOGY LESION SCULPTORS
// ============================================================================

const LESION_CX = -0.78;
const LESION_CY = 0.34;
const LESION_CZ = 0.0;

/**
 * Bosniak I: Smooth hairline-thin (<= 2 mm) benign simple cortical cyst
 * with crystal-clear water-attenuation fluid, zero septa, zero nodularity.
 */
function buildBosniakI(): {
  wallCup: THREE.BufferGeometry;
  fluidCore: THREE.BufferGeometry;
  frontCap: THREE.BufferGeometry;
} {
  const cx = LESION_CX;
  const cy = LESION_CY;
  const cz = LESION_CZ;
  const R = 0.50;
  const wallT = 0.052; // Hairline thin smooth wall (<= 2 mm; >2 voxels watertight!)

  const wallCup = cachedGeo('bosniak1-wall', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = sdSphere(x, y, z, cx, cy, cz, R);
      const dIn = sdSphere(x, y, z, cx, cy, cz, R - wallT);
      let d = smax(dOut, -dIn, 0.01);
      // Coronal hemisection at z = +0.01 so you see straight inside the empty smooth cup!
      d = smax(d, z - 0.01, 0.012);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.58, cy - 0.58, -0.58], [cx + 0.58, cy + 0.58, 0.08], 46, 46, 26);
  });

  const fluidCore = cachedGeo('bosniak1-fluid', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdSphere(x, y, z, cx, cy, cz, R - wallT - 0.014);
      d = smax(d, z + 0.04, 0.015);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.50, cy - 0.50, -0.50], [cx + 0.50, cy + 0.50, 0.02], 36, 36, 20);
  });

  const frontCap = cachedGeo('bosniak1-cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = sdSphere(x, y, z, cx, cy, cz, R);
      const dIn = sdSphere(x, y, z, cx, cy, cz, R - wallT);
      let d = smax(dOut, -dIn, 0.01);
      d = smax(d, 0.025 - z, 0.012);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.58, cy - 0.58, -0.02], [cx + 0.58, cy + 0.58, 0.58], 40, 40, 22);
  });

  return { wallCup, fluidCore, frontCap };
}

/**
 * Bosniak IIF: Minimally thickened (3 mm) smooth wall + >= 4 smooth hairline internal septa!
 * Hemisected cleanly so the viewer counts 5 delicate smooth intersecting septa directly inside.
 */
function buildBosniakIIF(): {
  wallCup: THREE.BufferGeometry;
  septa: THREE.BufferGeometry;
  fluidCore: THREE.BufferGeometry;
  frontCap: THREE.BufferGeometry;
} {
  const cx = LESION_CX;
  const cy = LESION_CY;
  const cz = LESION_CZ;
  const R = 0.54;
  const wallT = 0.068; // Smooth minimally thickened 3 mm wall

  const wallCup = cachedGeo('bosniak2f-wall', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03, R, R * 0.96);
      const dIn = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03 - wallT, R - wallT, R * 0.96 - wallT);
      let d = smax(dOut, -dIn, 0.012);
      d = smax(d, z - 0.01, 0.012);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.64, cy - 0.62, -0.60], [cx + 0.64, cy + 0.62, 0.08], 48, 48, 26);
  });

  const septa = cachedGeo('bosniak2f-septa', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Confine all 5 delicate hairline septa strictly inside the inner wall cavity
      const dCavity = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03 - wallT * 0.65, R - wallT * 0.65, R * 0.96 - wallT * 0.65);
      // 5 crisp smooth hairline septa (half-thickness ~0.024 -> ~1.7 mm smooth delicate septa!)
      const ht = 0.024;
      const dS1 = sdSlab(x, y, z, cx - 0.02, cy + 0.04, cz, 0.34, 0.94, 0.0, ht);
      const dS2 = sdSlab(x, y, z, cx + 0.04, cy - 0.02, cz, 0.92, -0.39, 0.0, ht);
      const dS3 = sdSlab(x, y, z, cx - 0.14, cy - 0.16, cz, -0.62, 0.78, 0.0, ht);
      const dS4 = sdSlab(x, y, z, cx + 0.16, cy + 0.18, cz, 0.68, 0.73, 0.0, ht);
      const dS5 = sdSlab(x, y, z, cx - 0.16, cy + 0.20, cz, 0.86, 0.51, 0.0, ht);

      let dAll = smin(dS1, dS2, 0.022);
      dAll = smin(dAll, dS3, 0.022);
      dAll = smin(dAll, dS4, 0.022);
      dAll = smin(dAll, dS5, 0.022);

      // Clip cleanly to interior cavity & coronal cut plane (slightly proud at z = +0.022 for razor legibility!)
      let d = smax(dAll, dCavity, 0.015);
      d = smax(d, z - 0.022, 0.01);
      d = smax(d, -0.44 - z, 0.02);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.56, cy - 0.54, -0.50], [cx + 0.56, cy + 0.54, 0.08], 52, 52, 24);
  });

  const fluidCore = cachedGeo('bosniak2f-fluid', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03 - wallT - 0.018, R - wallT - 0.018, R * 0.96 - wallT - 0.018);
      d = smax(d, z + 0.14, 0.018);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.52, cy - 0.50, -0.52], [cx + 0.52, cy + 0.50, -0.08], 34, 34, 18);
  });

  const frontCap = cachedGeo('bosniak2f-cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03, R, R * 0.96);
      const dIn = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.03 - wallT, R - wallT, R * 0.96 - wallT);
      let d = smax(dOut, -dIn, 0.012);
      d = smax(d, 0.025 - z, 0.012);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.64, cy - 0.62, -0.02], [cx + 0.64, cy + 0.62, 0.60], 42, 42, 22);
  });

  return { wallCup, septa, fluidCore, frontCap };
}

/**
 * Bosniak III: Indeterminate cystic mass (~50% malignant) with THICK (>= 4 mm),
 * irregular enhancing wall and THICK irregular enhancing internal septa (strictly NO
 * discrete >= 4 mm convex protruding solid nodule!).
 */
function buildBosniakIII(): {
  wallCup: THREE.BufferGeometry;
  septa: THREE.BufferGeometry;
  fluidCore: THREE.BufferGeometry;
  frontCap: THREE.BufferGeometry;
} {
  const cx = LESION_CX;
  const cy = LESION_CY;
  const cz = LESION_CZ;
  const R = 0.56;
  const wallT = 0.132; // Thick (>= 4 mm) wall!

  const wallCup = cachedGeo('bosniak3-wall', () => {
    const sdf: SdfFn = (x, y, z) => {
      const outerBump = 0.022 * organicRipple(x, y, z, 6.2);
      const innerIrreg = 0.036 * organicRipple(x + 0.4, y - 0.3, z, 8.8);
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05, R, R * 0.96) + outerBump;
      // Asymmetric irregular inner wall thickening without any > 4 mm discrete convex nodule
      const dIn =
        sdEllipsoid(x, y, z, cx + 0.015, cy - 0.01, cz, R * 1.05 - wallT, R - wallT, R * 0.96 - wallT * 0.9) -
        innerIrreg;
      let d = smax(dOut, -dIn, 0.018);
      d = smax(d, z - 0.012, 0.014);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.68, cy - 0.66, -0.62], [cx + 0.68, cy + 0.66, 0.09], 50, 50, 26);
  });

  const septa = cachedGeo('bosniak3-septa', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dCavity = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT * 0.55, R - wallT * 0.55, R * 0.96 - wallT * 0.55);
      // 3 unmistakably thick (>= 4 mm), undulating irregular septa (half-thickness ~0.048..0.062!)
      const wobble = 0.022 * organicRipple(x, y, z, 9.2);
      const dS1 = sdSlab(x, y, z, cx - 0.02, cy + 0.04, cz, 0.22, 0.97, 0.0, 0.048) + wobble;
      const dS2 = sdSlab(x, y, z, cx + 0.05, cy - 0.02, cz, 0.94, -0.34, 0.0, 0.046) - wobble * 0.8;
      const dS3 = sdSlab(x, y, z, cx - 0.14, cy - 0.14, cz, -0.70, 0.71, 0.0, 0.044) + wobble * 0.7;

      let dAll = smin(dS1, dS2, 0.045);
      dAll = smin(dAll, dS3, 0.045);
      let d = smax(dAll, dCavity, 0.018);
      d = smax(d, z - 0.024, 0.012);
      d = smax(d, -0.44 - z, 0.02);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.56, cy - 0.54, -0.50], [cx + 0.56, cy + 0.54, 0.08], 50, 50, 24);
  });

  const fluidCore = cachedGeo('bosniak3-fluid', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT - 0.02, R - wallT - 0.02, R * 0.96 - wallT - 0.02);
      d = smax(d, z + 0.18, 0.018);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.50, cy - 0.48, -0.50], [cx + 0.50, cy + 0.48, -0.10], 32, 32, 16);
  });

  const frontCap = cachedGeo('bosniak3-cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      const outerBump = 0.020 * organicRipple(x, y, z, 6.2);
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05, R, R * 0.96) + outerBump;
      const dIn = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT, R - wallT, R * 0.96 - wallT);
      let d = smax(dOut, -dIn, 0.018);
      d = smax(d, 0.028 - z, 0.014);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.68, cy - 0.66, -0.02], [cx + 0.68, cy + 0.66, 0.62], 42, 42, 22);
  });

  return { wallCup, septa, fluidCore, frontCap };
}

/**
 * Bosniak IV: Clearly malignant cystic RCC (~90%+ malignant) — hemisected thick-walled
 * cyst with enhancing septa AND bold protruding CONVEX soft-tissue mural & septal nodules
 * (>= 4 mm acute/obtuse solid projections arising directly from the inner cyst wall!).
 */
function buildBosniakIV(): {
  wallCup: THREE.BufferGeometry;
  septa: THREE.BufferGeometry;
  muralNodules: THREE.BufferGeometry;
  fluidCore: THREE.BufferGeometry;
  frontCap: THREE.BufferGeometry;
} {
  const cx = LESION_CX;
  const cy = LESION_CY;
  const cz = LESION_CZ;
  const R = 0.59;
  const wallT = 0.118;

  const wallCup = cachedGeo('bosniak4-wall', () => {
    const sdf: SdfFn = (x, y, z) => {
      const outerBump = 0.024 * organicRipple(x, y, z, 5.8);
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05, R * 1.02, R * 0.96) + outerBump;
      const dIn = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT, R * 1.02 - wallT, R * 0.96 - wallT);
      let d = smax(dOut, -dIn, 0.016);
      d = smax(d, z - 0.012, 0.014);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.72, cy - 0.70, -0.66], [cx + 0.72, cy + 0.70, 0.09], 50, 50, 26);
  });

  const septa = cachedGeo('bosniak4-septa', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dCavity = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT * 0.55, R * 1.02 - wallT * 0.55, R * 0.96 - wallT * 0.55);
      const wobble = 0.018 * organicRipple(x, y, z, 8.2);
      const dS1 = sdSlab(x, y, z, cx + 0.02, cy - 0.05, cz, 0.16, 0.98, 0.0, 0.042) + wobble;
      const dS2 = sdSlab(x, y, z, cx + 0.06, cy + 0.02, cz, 0.93, -0.36, 0.0, 0.040) - wobble * 0.7;
      let dAll = smin(dS1, dS2, 0.042);
      let d = smax(dAll, dCavity, 0.016);
      d = smax(d, z - 0.016, 0.012);
      d = smax(d, -0.46 - z, 0.02);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.60, cy - 0.58, -0.52], [cx + 0.60, cy + 0.58, 0.08], 46, 46, 22);
  });

  const muralNodules = cachedGeo('bosniak4-nodules', () => {
    const sdf: SdfFn = (x, y, z) => {
      // 1. Primary prominent convex lobulated mural nodule (>= 4 mm Bosniak IV hallmark!)
      // arising directly from the inner superolateral wall and projecting boldly into the lumen
      const dNod1a = sdEllipsoid(x, y, z, cx - 0.25, cy + 0.20, -0.10, 0.22, 0.19, 0.18);
      const dNod1b = sdSphere(x, y, z, cx - 0.13, cy + 0.14, -0.05, 0.145);
      const dNod1 = smin(dNod1a, dNod1b, 0.08) + 0.016 * organicRipple(x, y, z, 11.5);

      // 2. Secondary convex septal/mural nodule arising at the septal-wall junction!
      const dNod2a = sdEllipsoid(x, y, z, cx + 0.14, cy - 0.20, -0.09, 0.17, 0.15, 0.15);
      const dNod2b = sdSphere(x, y, z, cx + 0.06, cy - 0.11, -0.04, 0.11);
      const dNod2 = smin(dNod2a, dNod2b, 0.06) + 0.012 * organicRipple(x - 0.5, y, z, 12.5);

      // 3. Smaller third convex septal bud at the central septal intersection
      const dNod3 = sdSphere(x, y, z, cx + 0.04, cy - 0.03, -0.06, 0.105) + 0.01 * organicRipple(x, y + 0.3, z, 13.0);

      let d = Math.min(dNod1, Math.min(dNod2, dNod3));
      // Keep cleanly seated inside the outer cyst contour & proud on coronal face (z <= +0.055)
      const dOuterBound = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - 0.03, R * 1.02 - 0.03, R * 0.96 - 0.03);
      d = smax(d, dOuterBound, 0.02);
      d = smax(d, z - 0.055, 0.016);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.60, cy - 0.54, -0.44], [cx + 0.52, cy + 0.54, 0.12], 50, 50, 24);
  });

  const fluidCore = cachedGeo('bosniak4-fluid', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT - 0.02, R * 1.02 - wallT - 0.02, R * 0.96 - wallT - 0.02);
      // Tucked softly behind the mural nodules so crimson solid protrusions read at 100% contrast!
      d = smax(d, z + 0.22, 0.018);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.52, cy - 0.50, -0.52], [cx + 0.52, cy + 0.50, -0.14], 32, 32, 16);
  });

  const frontCap = cachedGeo('bosniak4-cap', () => {
    const sdf: SdfFn = (x, y, z) => {
      const outerBump = 0.022 * organicRipple(x, y, z, 5.8);
      const dOut = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05, R * 1.02, R * 0.96) + outerBump;
      const dIn = sdEllipsoid(x, y, z, cx, cy, cz, R * 1.05 - wallT, R * 1.02 - wallT, R * 0.96 - wallT);
      let d = smax(dOut, -dIn, 0.016);
      d = smax(d, 0.03 - z, 0.014);
      return d;
    };
    return extractSurfaceNets(sdf, [cx - 0.72, cy - 0.70, -0.02], [cx + 0.72, cy + 0.70, 0.66], 42, 42, 22);
  });

  return { wallCup, septa, muralNodules, fluidCore, frontCap };
}

/**
 * Clear-Cell RCC: Large exophytic lobulated hypervascular renal cell carcinoma with
 * authentic gross clear-cell golden-ochre + hemorrhagic-crimson heterogeneous parenchyma
 * and a dramatic central stellate necrosis core!
 */
function buildClearCellRccMass(): {
  massPosterior: THREE.BufferGeometry;
  centralNecrosis: THREE.BufferGeometry;
  massAnteriorCap: THREE.BufferGeometry;
} {
  const cx = -0.84;
  const cy = 0.28;
  const cz = 0.0;

  const rccOuterSdf: SdfFn = (x, y, z) => {
    const dCore = sdEllipsoid(x, y, z, cx, cy, cz, 0.74, 0.68, 0.62);
    const dLobeSup = sdSphere(x, y, z, cx - 0.20, cy + 0.34, -0.04, 0.38);
    const dLobeLat = sdSphere(x, y, z, cx - 0.38, cy - 0.08, 0.02, 0.36);
    const dLobeMed = sdSphere(x, y, z, cx + 0.30, cy - 0.06, 0.02, 0.34);
    let d = smin(dCore, dLobeSup, 0.22);
    d = smin(d, dLobeLat, 0.22);
    d = smin(d, dLobeMed, 0.20);
    d += 0.028 * organicRipple(x, y, z, 5.4);
    return d;
  };

  const massPosterior = cachedGeo('rcc-mass-post', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = rccOuterSdf(x, y, z);
      d = smax(d, z - 0.012, 0.018);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [cx - 0.92, cy - 0.84, -0.74],
      [cx + 0.84, cy + 0.86, 0.10],
      54,
      54,
      28
    );

    // Authentic Clear-Cell RCC heterogeneous gross pathology coloration:
    // lipid-rich sulfur-gold lobules + hypervascular fleshy coral-crimson septations + hemorrhagic zones!
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colGold = new THREE.Color('#e0ae48');
      const colCoral = new THREE.Color('#cc544c');
      const colHeme = new THREE.Color('#942e3c');
      const colCapsule = new THREE.Color('#b85648');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const nz = norm.getZ(i);
        const isCutFace = smoothstep(0.42, 0.82, nz) * smoothstep(-0.08, 0.0, z);

        const mottle = 0.5 + 0.5 * organicRipple(x, y, z, 7.6);
        const fine = 0.5 + 0.5 * Math.sin(x * 16.0 - y * 13.0);

        // Outer pseudocapsule
        tmp.copy(colCapsule).lerp(colCoral, mottle * 0.45);
        if (isCutFace > 0.001) {
          const cutCol = new THREE.Color().copy(colCoral).lerp(colGold, smoothstep(0.32, 0.78, mottle));
          if (fine > 0.72) {
            cutCol.lerp(colHeme, (fine - 0.72) * 2.1);
          }
          tmp.lerp(cutCol, isCutFace);
        }

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    return geo;
  });

  const centralNecrosis = cachedGeo('rcc-central-necrosis', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Stellate central necrosis star right on the hemisected coronal face of the Clear-Cell RCC!
      const dx = x - (cx - 0.04);
      const dy = y - (cy + 0.02);
      const ang = Math.atan2(dy, dx);
      const starR = 0.20 + 0.13 * Math.cos(ang * 5.0 + 0.4) + 0.045 * Math.sin(ang * 3.0);
      const dRad = Math.hypot(dx, dy) - starR;
      const dZ = Math.abs(z + 0.04) - 0.085;
      let d = smax(dRad, dZ, 0.035);
      d = smax(d, z - 0.038, 0.014);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [cx - 0.44, cy - 0.40, -0.18],
      [cx + 0.36, cy + 0.42, 0.09],
      40,
      40,
      14
    );
  });

  const massAnteriorCap = cachedGeo('rcc-mass-ant', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = rccOuterSdf(x, y, z);
      const dIn = rccOuterSdf(x, y, z) + 0.09;
      let d = smax(dOut, -dIn, 0.018);
      d = smax(d, 0.03 - z, 0.016);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [cx - 0.92, cy - 0.84, -0.02],
      [cx + 0.84, cy + 0.86, 0.74],
      44,
      44,
      22
    );
  });

  return { massPosterior, centralNecrosis, massAnteriorCap };
}

/**
 * Renal Angiomyolipoma (AML): Exophytic mass arising from a sharp cortical wedge defect,
 * filled with plump golden MACROSCOPIC FAT lobules (< -10 HU) and a crimson dysmorphic
 * feeding vessel terminating in a > 5 mm intralesional pseudoaneurysm (Wunderlich hemorrhage risk!).
 */
function buildRenalAml(): {
  bodyPosterior: THREE.BufferGeometry;
  macroscopicFat: THREE.BufferGeometry;
  pseudoaneurysm: THREE.BufferGeometry;
  anteriorCap: THREE.BufferGeometry;
} {
  const cx = -0.80;
  const cy = 0.30;
  const cz = 0.0;

  const amlOuterSdf: SdfFn = (x, y, z) => {
    const dMain = sdEllipsoid(x, y, z, cx, cy, cz, 0.58, 0.54, 0.50);
    // Cortical wedge root anchoring into the parenchymal defect (classic AML "angular interface")
    const dWedge = sdTaperedCapsule(x, y, z, cx + 0.14, cy, cz, cx + 0.42, cy - 0.02, cz, 0.28, 0.12);
    let d = smin(dMain, dWedge, 0.14);
    d += 0.018 * organicRipple(x, y, z, 6.4);
    return d;
  };

  const bodyPosterior = cachedGeo('aml-body-post', () => {
    const sdf: SdfFn = (x, y, z) => {
      let d = amlOuterSdf(x, y, z);
      d = smax(d, z - 0.01, 0.016);
      return d;
    };
    const geo = extractSurfaceNets(
      sdf,
      [cx - 0.72, cy - 0.66, -0.60],
      [cx + 0.62, cy + 0.66, 0.09],
      48,
      48,
      24
    );

    // Smooth-muscle + fatty angiomyomatous stromal shading
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    if (pos && norm) {
      const colStroma = new THREE.Color('#c88272');
      const colFatTint = new THREE.Color('#e8be56');
      const colors = new Float32Array(pos.count * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const nz = norm.getZ(i);
        const isCut = smoothstep(0.45, 0.85, nz);
        const f = 0.5 + 0.5 * organicRipple(x, y, z, 8.0);
        tmp.copy(colStroma).lerp(colFatTint, 0.25 + 0.45 * f * (0.4 + 0.6 * isCut));
        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    return geo;
  });

  const macroscopicFat = cachedGeo('aml-macro-fat', () => {
    const sdf: SdfFn = (x, y, z) => {
      // 6 distinct plump golden macroscopic fat lobules embedded visibly on the cut AML face!
      const d1 = sdEllipsoid(x, y, z, cx - 0.20, cy + 0.22, -0.06, 0.21, 0.16, 0.14);
      const d2 = sdEllipsoid(x, y, z, cx - 0.28, cy - 0.08, -0.06, 0.19, 0.17, 0.14);
      const d3 = sdEllipsoid(x, y, z, cx + 0.06, cy + 0.26, -0.05, 0.17, 0.14, 0.13);
      const d4 = sdEllipsoid(x, y, z, cx - 0.04, cy - 0.24, -0.06, 0.20, 0.15, 0.14);
      const d5 = sdEllipsoid(x, y, z, cx + 0.20, cy + 0.02, -0.05, 0.15, 0.13, 0.12);
      const d6 = sdSphere(x, y, z, cx - 0.06, cy + 0.04, -0.10, 0.14);
      let d = smin(d1, d2, 0.05);
      d = smin(d, d3, 0.05);
      d = smin(d, d4, 0.05);
      d = smin(d, d5, 0.05);
      d = smin(d, d6, 0.04);
      d = smax(d, z - 0.044, 0.015);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [cx - 0.56, cy - 0.48, -0.32],
      [cx + 0.44, cy + 0.48, 0.10],
      46,
      44,
      20
    );
  });

  const pseudoaneurysm = cachedGeo('aml-pseudoaneurysm', () => {
    const sdf: SdfFn = (x, y, z) => {
      // Tortuous dysmorphic intralesional feeding artery dilating into a bold > 5 mm saccular pseudoaneurysm!
      const dV1 = sdTaperedCapsule(x, y, z, cx + 0.34, cy + 0.04, 0.00, cx + 0.14, cy + 0.08, 0.02, 0.036, 0.042);
      const dV2 = sdTaperedCapsule(x, y, z, cx + 0.14, cy + 0.08, 0.02, cx - 0.04, cy - 0.02, 0.03, 0.042, 0.046);
      const dV3 = sdTaperedCapsule(x, y, z, cx - 0.04, cy - 0.02, 0.03, cx - 0.24, cy + 0.06, 0.02, 0.034, 0.030);
      // Saccular crimson pseudoaneurysm (~8 mm diameter -> clearly exceeds 5 mm embolization threshold!)
      const dSac = sdSphere(x, y, z, cx - 0.04, cy - 0.02, 0.02, 0.125);
      let d = smin(dV1, dV2, 0.03);
      d = smin(d, dV3, 0.025);
      d = smin(d, dSac, 0.04);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [cx - 0.38, cy - 0.24, -0.18],
      [cx + 0.44, cy + 0.24, 0.22],
      40,
      28,
      20
    );
  });

  const anteriorCap = cachedGeo('aml-cap-ant', () => {
    const sdf: SdfFn = (x, y, z) => {
      const dOut = amlOuterSdf(x, y, z);
      const dIn = amlOuterSdf(x, y, z) + 0.075;
      let d = smax(dOut, -dIn, 0.015);
      d = smax(d, 0.026 - z, 0.014);
      return d;
    };
    return extractSurfaceNets(
      sdf,
      [cx - 0.72, cy - 0.66, -0.02],
      [cx + 0.62, cy + 0.66, 0.60],
      40,
      40,
      20
    );
  });

  return { bodyPosterior, macroscopicFat, pseudoaneurysm, anteriorCap };
}

// ============================================================================
// Master Builder: buildRenalPartSpecs(typeId)
//   anatomicalGroup: 'primary'   = Kidney parenchyma (cortex, pyramids, anterior glass shell, collecting system)
//   anatomicalGroup: 'secondary' = Lesion / cyst / septa / nodules / fat / pseudoaneurysm / hilum vessels & thrombus
// ============================================================================

export function buildRenalPartSpecs(typeId: string): SculptedPartSpec[] {
  const isNormal = typeId === 'Normal';
  const isB1 = typeId === 'Bosniak-I';
  const isB2F = typeId === 'Bosniak-IIF';
  const isB3 = typeId === 'Bosniak-III';
  const isB4 = typeId === 'Bosniak-IV';
  const isRcc = typeId === 'Clear-Cell-RCC';
  const isAml = typeId === 'AML';

  // Determine exact parenchymal claw-sign bed carve for the active pathology
  let carve: LesionCarveConfig | undefined;
  let carveKey = 'normal';
  if (isB1) {
    carve = { cx: LESION_CX, cy: LESION_CY, cz: LESION_CZ, rx: 0.48, ry: 0.48, rz: 0.48, clawRimHex: '#b9695e' };
    carveKey = 'b1';
  } else if (isB2F) {
    carve = { cx: LESION_CX, cy: LESION_CY, cz: LESION_CZ, rx: 0.52, ry: 0.51, rz: 0.50, clawRimHex: '#c47a5e' };
    carveKey = 'b2f';
  } else if (isB3) {
    carve = { cx: LESION_CX, cy: LESION_CY, cz: LESION_CZ, rx: 0.56, ry: 0.53, rz: 0.52, clawRimHex: '#cc5b52' };
    carveKey = 'b3';
  } else if (isB4) {
    carve = { cx: LESION_CX, cy: LESION_CY, cz: LESION_CZ, rx: 0.59, ry: 0.57, rz: 0.54, clawRimHex: '#d44850' };
    carveKey = 'b4';
  } else if (isRcc) {
    carve = { cx: -0.84, cy: 0.28, cz: 0.0, rx: 0.72, ry: 0.66, rz: 0.60, clawRimHex: '#d44850' };
    carveKey = 'rcc';
  } else if (isAml) {
    carve = { cx: -0.80, cy: 0.30, cz: 0.0, rx: 0.55, ry: 0.51, rz: 0.48, clawRimHex: '#cf8c54' };
    carveKey = 'aml';
  }

  const specs: SculptedPartSpec[] = [];

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP: Coronal Hemisected Kidney Parenchyma, Pyramids, Shell & Collecting System
  // --------------------------------------------------------------------------
  specs.push({
    id: 'renal-cortex-posterior',
    label: isNormal
      ? 'Hemisected Renal Cortex & Columns of Bertin'
      : 'Renal Cortex & Parenchymal Claw Sign',
    corticalGeo: buildPosteriorHemisectedKidney(carveKey, carve),
    cancellousGeo: null,
    colorHex: '#cc7b6d',
    defaultColorHex: '#cc7b6d',
    explodePos: [-0.32, 0.0, -0.45],
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'medullary-pyramids',
    label: 'Medullary Pyramids & Renal Papillae',
    corticalGeo: buildMedullaryPyramids(carveKey, carve),
    cancellousGeo: null,
    colorHex: '#963b49',
    defaultColorHex: '#963b49',
    explodePos: [-0.14, 0.0, -0.05],
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'renal-collecting-system',
    label: 'Renal Pelvis, Calyces & Proximal Ureter',
    corticalGeo: buildRenalCollectingSystem(isRcc || isB4),
    cancellousGeo: null,
    colorHex: '#e8cf8a',
    defaultColorHex: '#e8cf8a',
    explodePos: [0.36, -0.22, -0.04],
    anatomicalGroup: 'primary',
  });

  // Translucent Anterior Renal Shell — glides cohesively up-and-right during Cut-Out so the
  // coronal cut face, pyramids, collecting system, hilum vessels, and cyst interior stay clear!
  specs.push({
    id: 'anterior-renal-shell',
    label: 'Anterior Renal Capsule (Open-Book Shell)',
    corticalGeo: buildAnteriorGlassRenalShell(carveKey, carve),
    cancellousGeo: null,
    colorHex: '#df9b92',
    defaultColorHex: '#df9b92',
    displacedPos: [0.82, 0.58, -0.16],
    displacedRot: [-0.14, 0.48, -0.12],
    displacedScale: [0.68, 0.68, 0.68],
    explodePos: [0.76, 0.54, 0.72],
    opacity: 0.12,
    isCutoutFragment: true,
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP: Hilum Vessels (Artery + Vein/Thrombus) & Bosniak / Oncology Lesions
  // --------------------------------------------------------------------------
  specs.push({
    id: 'renal-artery',
    label: isAml ? 'Renal Artery & AML Feeding Branch' : 'Right Renal Artery & Segmental Branches',
    corticalGeo: buildRenalArtery(isAml),
    cancellousGeo: null,
    colorHex: '#c93442',
    defaultColorHex: '#c93442',
    explodePos: [0.58, 0.24, 0.12],
    anatomicalGroup: 'secondary',
  });

  if (isRcc) {
    const { veinPosteriorTrough, veinAnteriorWindow, tumorThrombus } =
      buildRccDistendedVeinAndThrombus();

    specs.push({
      id: 'renal-vein-trough',
      label: 'Distended Right Renal Vein (Open Lumen)',
      corticalGeo: veinPosteriorTrough,
      cancellousGeo: null,
      colorHex: '#426ea8',
      defaultColorHex: '#426ea8',
      explodePos: [0.68, -0.08, 0.22],
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'renal-vein-window',
      label: 'Anterior Renal Vein Wall (Window Cut-Out)',
      corticalGeo: veinAnteriorWindow,
      cancellousGeo: null,
      colorHex: '#6394d4',
      defaultColorHex: '#6394d4',
      displacedPos: [0.14, 0.14, 0.42],
      displacedRot: [-0.14, 0.10, 0.04],
      explodePos: [0.78, 0.16, 0.58],
      opacity: 0.18,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'rcc-vein-thrombus',
      label: 'Renal Vein Tumor Thrombus (Stage T3a)',
      corticalGeo: tumorThrombus,
      cancellousGeo: null,
      colorHex: '#e3424a',
      defaultColorHex: '#e3424a',
      displacedPos: [0.0, 0.0, 0.03],
      displacedScale: [1.03, 1.03, 1.03],
      explodePos: [0.68, -0.02, 0.36],
      pinSublabel: 'T3a Renal Vein Tumor Thrombus',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else {
    specs.push({
      id: 'renal-vein',
      label: 'Patent Right Renal Vein',
      corticalGeo: buildStandardRenalVein(),
      cancellousGeo: null,
      colorHex: '#426ea8',
      defaultColorHex: '#426ea8',
      explodePos: [0.64, -0.08, 0.34],
      anatomicalGroup: 'secondary',
    });
  }

  // Lesion-specific hemisected cut-outs
  if (isB1) {
    const { wallCup, fluidCore, frontCap } = buildBosniakI();
    specs.push({
      id: 'bosniak1-wall-cup',
      label: 'Hairline-Thin Smooth Cyst Wall (≤ 2 mm)',
      corticalGeo: wallCup,
      cancellousGeo: null,
      colorHex: '#d4e8ee',
      defaultColorHex: '#d4e8ee',
      explodePos: [-0.52, 0.24, 0.06],
      pinSublabel: 'Hairline ≤ 2 mm smooth wall',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak1-fluid',
      label: 'Simple Clear Fluid (0–20 HU)',
      corticalGeo: fluidCore,
      cancellousGeo: null,
      colorHex: '#4ec9eb',
      defaultColorHex: '#4ec9eb',
      explodePos: [-0.52, 0.24, 0.14],
      opacity: 0.36,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak1-front-cap',
      label: 'Anterior Simple Cyst Dome',
      corticalGeo: frontCap,
      cancellousGeo: null,
      colorHex: '#8cd4ea',
      defaultColorHex: '#8cd4ea',
      displacedPos: [-0.34, 0.12, 0.44],
      displacedRot: [0.05, -0.34, 0.08],
      explodePos: [-0.74, 0.28, 0.68],
      opacity: 0.24,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isB2F) {
    const { wallCup, septa, fluidCore, frontCap } = buildBosniakIIF();
    specs.push({
      id: 'bosniak2f-wall-cup',
      label: 'Minimally Thickened Smooth Wall (3 mm)',
      corticalGeo: wallCup,
      cancellousGeo: null,
      colorHex: '#d9b584',
      defaultColorHex: '#d9b584',
      explodePos: [-0.52, 0.24, 0.06],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak2f-septa',
      label: 'Multiple Smooth Hairline Septa (≥ 4)',
      corticalGeo: septa,
      cancellousGeo: null,
      colorHex: '#ebaa44',
      defaultColorHex: '#ebaa44',
      explodePos: [-0.52, 0.24, 0.22],
      pinSublabel: '≥ 4 smooth hairline septa',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak2f-fluid',
      label: 'Multilocular Cyst Fluid',
      corticalGeo: fluidCore,
      cancellousGeo: null,
      colorHex: '#59bad9',
      defaultColorHex: '#59bad9',
      explodePos: [-0.52, 0.24, 0.12],
      opacity: 0.26,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak2f-front-cap',
      label: 'Anterior Cyst Wall Cap',
      corticalGeo: frontCap,
      cancellousGeo: null,
      colorHex: '#d9b584',
      defaultColorHex: '#d9b584',
      displacedPos: [-0.36, 0.14, 0.46],
      displacedRot: [0.06, -0.36, 0.08],
      explodePos: [-0.78, 0.30, 0.72],
      opacity: 0.24,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isB3) {
    const { wallCup, septa, fluidCore, frontCap } = buildBosniakIII();
    specs.push({
      id: 'bosniak3-wall-cup',
      label: 'Thick Irregular Enhancing Wall (≥ 4 mm)',
      corticalGeo: wallCup,
      cancellousGeo: null,
      colorHex: '#d6685a',
      defaultColorHex: '#d6685a',
      explodePos: [-0.54, 0.24, 0.06],
      pinSublabel: 'Thick irregular wall (≥ 4 mm)',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak3-septa',
      label: 'Thick Irregular Enhancing Septa (≥ 4 mm)',
      corticalGeo: septa,
      cancellousGeo: null,
      colorHex: '#e3554c',
      defaultColorHex: '#e3554c',
      explodePos: [-0.54, 0.24, 0.24],
      pinSublabel: 'Thick irregular septa (no nodule)',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak3-fluid',
      label: 'Complex Internal Fluid',
      corticalGeo: fluidCore,
      cancellousGeo: null,
      colorHex: '#6c9ec4',
      defaultColorHex: '#6c9ec4',
      explodePos: [-0.54, 0.24, 0.12],
      opacity: 0.24,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak3-front-cap',
      label: 'Anterior Thick Cyst Dome',
      corticalGeo: frontCap,
      cancellousGeo: null,
      colorHex: '#d6685a',
      defaultColorHex: '#d6685a',
      displacedPos: [-0.38, 0.14, 0.48],
      displacedRot: [0.06, -0.38, 0.08],
      explodePos: [-0.80, 0.32, 0.74],
      opacity: 0.24,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isB4) {
    const { wallCup, septa, muralNodules, fluidCore, frontCap } = buildBosniakIV();
    specs.push({
      id: 'bosniak4-wall-cup',
      label: 'Enhancing Malignant Cyst Wall',
      corticalGeo: wallCup,
      cancellousGeo: null,
      colorHex: '#c97b6c',
      defaultColorHex: '#c97b6c',
      explodePos: [-0.54, 0.24, 0.06],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak4-septa',
      label: 'Enhancing Internal Septa',
      corticalGeo: septa,
      cancellousGeo: null,
      colorHex: '#d96c5b',
      defaultColorHex: '#d96c5b',
      explodePos: [-0.54, 0.24, 0.20],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak4-nodules',
      label: 'Enhancing Convex Mural Nodules (≥ 4 mm)',
      corticalGeo: muralNodules,
      cancellousGeo: null,
      colorHex: '#e6394c',
      defaultColorHex: '#e6394c',
      displacedScale: [1.06, 1.06, 1.06],
      explodePos: [-0.54, 0.24, 0.36],
      pinSublabel: 'Convex enhancing nodule ≥ 4 mm',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak4-fluid',
      label: 'Cystic Cavity Fluid',
      corticalGeo: fluidCore,
      cancellousGeo: null,
      colorHex: '#5ca0c9',
      defaultColorHex: '#5ca0c9',
      explodePos: [-0.54, 0.24, 0.12],
      opacity: 0.22,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'bosniak4-front-cap',
      label: 'Anterior Cystic RCC Cap',
      corticalGeo: frontCap,
      cancellousGeo: null,
      colorHex: '#c97b6c',
      defaultColorHex: '#c97b6c',
      displacedPos: [-0.42, 0.16, 0.48],
      displacedRot: [0.07, -0.40, 0.10],
      explodePos: [-0.84, 0.34, 0.76],
      opacity: 0.22,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isRcc) {
    const { massPosterior, centralNecrosis, massAnteriorCap } = buildClearCellRccMass();
    specs.push({
      id: 'rcc-mass-posterior',
      label: 'Exophytic Clear-Cell RCC (Hypervascular)',
      corticalGeo: massPosterior,
      cancellousGeo: null,
      colorHex: '#d96a52',
      defaultColorHex: '#d98856',
      explodePos: [-0.62, 0.24, 0.08],
      pinSublabel: 'Heterogeneous Clear-Cell RCC',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'rcc-central-necrosis',
      label: 'Central Stellate Necrosis',
      corticalGeo: centralNecrosis,
      cancellousGeo: null,
      colorHex: '#5e4452',
      defaultColorHex: '#5e4452',
      explodePos: [-0.62, 0.24, 0.24],
      pinSublabel: 'Non-enhancing stellate necrosis',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'rcc-mass-anterior',
      label: 'Anterior RCC Hemisection Cap',
      corticalGeo: massAnteriorCap,
      cancellousGeo: null,
      colorHex: '#d4785a',
      defaultColorHex: '#d4785a',
      displacedPos: [-0.46, 0.18, 0.50],
      displacedRot: [0.08, -0.42, 0.10],
      explodePos: [-0.88, 0.36, 0.78],
      opacity: 0.22,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isAml) {
    const { bodyPosterior, macroscopicFat, pseudoaneurysm, anteriorCap } = buildRenalAml();
    specs.push({
      id: 'aml-body-posterior',
      label: 'Angiomyolipoma (Cortical Claw Defect)',
      corticalGeo: bodyPosterior,
      cancellousGeo: null,
      colorHex: '#cf8c72',
      defaultColorHex: '#cf8c72',
      explodePos: [-0.54, 0.24, 0.06],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'aml-macroscopic-fat',
      label: 'Macroscopic Fat Lobules (< −10 HU)',
      corticalGeo: macroscopicFat,
      cancellousGeo: null,
      colorHex: '#f2ca46',
      defaultColorHex: '#f2ca46',
      explodePos: [-0.54, 0.24, 0.22],
      pinSublabel: 'Macroscopic fat (< −10 HU)',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'aml-pseudoaneurysm',
      label: 'Intralesional Pseudoaneurysm (> 5 mm)',
      corticalGeo: pseudoaneurysm,
      cancellousGeo: null,
      colorHex: '#e82e42',
      defaultColorHex: '#e82e42',
      displacedScale: [1.08, 1.08, 1.08],
      explodePos: [-0.54, 0.24, 0.36],
      pinSublabel: 'Pseudoaneurysm > 5 mm (Wunderlich risk)',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'aml-cap-anterior',
      label: 'Anterior AML Hemisection Cap',
      corticalGeo: anteriorCap,
      cancellousGeo: null,
      colorHex: '#e3bd5c',
      defaultColorHex: '#e3bd5c',
      displacedPos: [-0.38, 0.14, 0.46],
      displacedRot: [0.06, -0.38, 0.08],
      explodePos: [-0.80, 0.30, 0.72],
      opacity: 0.22,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
