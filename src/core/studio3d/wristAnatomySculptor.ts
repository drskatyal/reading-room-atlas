import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import { shadeBonePathologyZone } from './shoulderAnatomySculptor';

// ============================================================================
// Shared Sculpted Part Spec Interface (consumed by studioSceneBuilder.ts)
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

export type TfccMode = 'normal' | '1B' | '1A' | '2C';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher
// Produces 100% watertight, manifold, outward-wound (verified against ∇SDF),
// Newton-projected anatomical osteology & fibrocartilage meshes with zero
// inverted faces and zero faceted caps.
//
// Right Wrist Anatomical Coordinate Frame:
//   -X = Radial (Lateral)   |  +X = Ulnar (Medial)
//   +Y = Distal (Carpus)    |  -Y = Proximal (Forearm)
//   +Z = Volar (Palmar)     |  -Z = Dorsal (Posterior)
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

function sdRoundBox(
  px: number,
  py: number,
  pz: number,
  cx: number,
  cy: number,
  cz: number,
  hx: number,
  hy: number,
  hz: number,
  rad: number
): number {
  const qx = Math.abs(px - cx) - hx;
  const qy = Math.abs(py - cy) - hy;
  const qz = Math.abs(pz - cz) - hz;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  const inn = Math.min(Math.max(qx, Math.max(qy, qz)), 0);
  return out + inn - rad;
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
        if (ax >= ay && ax >= az) uvs.push(pz * 0.9, py * 0.9);
        else if (ay >= ax && ay >= az) uvs.push(px * 0.9, pz * 0.9);
        else uvs.push(px * 0.9, py * 0.9);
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
// Multi-Zone Bone Pathology Shading (e.g., AVN Proximal Pole + Fracture Margin)
// ============================================================================

function shadeBoneMultiZone(
  geo: THREE.BufferGeometry,
  zones: Array<{
    center: THREE.Vector3;
    radius: number;
    hex: string;
    strength: number;
  }>
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const base = new THREE.Color('#ede5d6');
  const out = new Float32Array(pos.count * 3);
  const acc = new THREE.Color();
  const zCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    acc.copy(base);
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    for (const z of zones) {
      const dist = Math.hypot(px - z.center.x, py - z.center.y, pz - z.center.z);
      const t = Math.max(0, Math.min(1, 1 - dist / Math.max(z.radius, 0.01)));
      const smooth = t * t * (3 - 2 * t) * z.strength;
      if (smooth > 0.001) {
        zCol.set(z.hex);
        acc.lerp(zCol, smooth);
      }
    }
    out[i * 3] = acc.r;
    out[i * 3 + 1] = acc.g;
    out[i * 3 + 2] = acc.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

// ============================================================================
// Module-Level Geometry Caches (cloned per build for independent CSG/shading)
// ============================================================================

const distalRadiusCache = new Map<number, THREE.BufferGeometry>();
const distalRadiusCartCache = new Map<number, THREE.BufferGeometry>();
const distalUlnaCache = new Map<string, THREE.BufferGeometry>();
const scaphoidCache = new Map<number, THREE.BufferGeometry>();
const lunateCache = new Map<number, THREE.BufferGeometry>();
const triquetrumCache = new Map<number, THREE.BufferGeometry>();
const capitateCache = new Map<number, THREE.BufferGeometry>();
const tfccCache = new Map<string, THREE.BufferGeometry>();
const slilIntactCache = new Map<number, THREE.BufferGeometry>();
const slilTornCache = new Map<number, { scaphoidStump: THREE.BufferGeometry; lunateStump: THREE.BufferGeometry }>();

// ============================================================================
// 1. Sculpted Distal Radius
//    - Flared radial metaphysis with anatomical 22° radial inclination & 11° volar tilt
//    - Prominent lateral Radial Styloid (-X, +Y)
//    - Distinct concave Scaphoid Fossa & Lunate Fossa separated by interfacet ridge
//    - Dorsal Lister's Tubercle (-Z)
//    - Medial concave Sigmoid Notch (+X) articulating with distal ulnar head
// ============================================================================

export function buildSculptedDistalRadius(scale = 1.0): THREE.BufferGeometry {
  const cached = distalRadiusCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const radiusSdf: SdfFn = (x, y, z) => {
    // 1. Proximal radial diaphysis gently curving toward flared distal metaphysis
    const dShaft = sdTaperedCapsule(
      x, y, z,
      -0.64 * s, -1.56 * s, 0.0,
      -0.56 * s, -0.72 * s, 0.0,
      0.24 * s, 0.29 * s
    );

    // 2. Broad metaphyseal flare (wider radioulnarly than anteroposteriorly)
    const dRadialColumn = sdEllipsoid(
      x, y, z,
      -0.80 * s, -0.26 * s, 0.01 * s,
      0.34 * s, 0.36 * s, 0.30 * s
    );
    const dUlnarColumn = sdEllipsoid(
      x, y, z,
      -0.22 * s, -0.29 * s, 0.01 * s,
      0.42 * s, 0.31 * s, 0.31 * s
    );
    const dMetaphysisBridge = sdEllipsoid(
      x, y, z,
      -0.52 * s, -0.54 * s, 0.0,
      0.38 * s, 0.34 * s, 0.28 * s
    );

    // 3. Prominent Lateral Radial Styloid Process (-X, +Y)
    const dStyloid = sdTaperedCapsule(
      x, y, z,
      -0.90 * s, -0.24 * s, 0.02 * s,
      -1.14 * s, 0.14 * s, 0.02 * s,
      0.21 * s, 0.095 * s
    );

    // 4. Dorsal Rim & Lister's Tubercle (-Z) — projects slightly more distally (11° volar tilt!)
    const dDorsalRim = sdTaperedCapsule(
      x, y, z,
      -0.92 * s, -0.05 * s, -0.22 * s,
      0.06 * s, -0.11 * s, -0.21 * s,
      0.11 * s, 0.105 * s
    );
    const dLister = sdTaperedCapsule(
      x, y, z,
      -0.56 * s, -0.36 * s, -0.28 * s,
      -0.56 * s, -0.07 * s, -0.33 * s,
      0.085 * s, 0.065 * s
    );

    // 5. Volar Buttress Rim (+Z)
    const dVolarRim = sdTaperedCapsule(
      x, y, z,
      -0.88 * s, -0.10 * s, 0.21 * s,
      0.06 * s, -0.15 * s, 0.20 * s,
      0.11 * s, 0.105 * s
    );

    let d = smin(dShaft, dMetaphysisBridge, 0.18 * s);
    d = smin(d, dRadialColumn, 0.16 * s);
    d = smin(d, dUlnarColumn, 0.16 * s);
    d = smin(d, dStyloid, 0.13 * s);
    d = smin(d, dDorsalRim, 0.09 * s);
    d = smin(d, dVolarRim, 0.09 * s);
    d = smin(d, dLister, 0.08 * s);

    // 6. Carve concave Scaphoid Fossa (radial distal facet, +Y)
    const dScaphoidFossa = sdSphere(x, y, z, -0.74 * s, 0.48 * s, 0.06 * s, 0.54 * s);
    d = smax(d, -dScaphoidFossa, 0.042 * s);

    // 7. Carve concave Lunate Fossa (ulnar distal facet, +Y) leaving subtle interfacet ridge at x ≈ -0.44
    const dLunateFossa = sdSphere(x, y, z, -0.16 * s, 0.42 * s, 0.04 * s, 0.50 * s);
    d = smax(d, -dLunateFossa, 0.042 * s);

    // 8. Carve concave medial Sigmoid Notch (+X) for congruent DRUJ ulnar head articulation
    const dSigmoidNotch = sdTaperedCapsule(
      x, y, z,
      0.56 * s, -0.50 * s, -0.01 * s,
      0.56 * s, 0.04 * s, -0.01 * s,
      0.40 * s, 0.40 * s
    );
    d = smax(d, -dSigmoidNotch, 0.045 * s);

    // 9. Smooth museum osteotomy trim at proximal forearm cut plane (y >= -1.46 * s)
    d = smax(d, -1.46 * s - y, 0.05 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    radiusSdf,
    [-1.42 * s, -1.60 * s, -0.54 * s],
    [0.36 * s, 0.36 * s, 0.50 * s],
    50,
    56,
    40
  );
  distalRadiusCache.set(scale, geo);
  return geo.clone();
}

/**
 * Builds the thin conformal hyaline articular cartilage lining sitting flush inside
 * the concave scaphoid & lunate fossae of the distal radius.
 */
export function buildDistalRadiusCartilage(scale = 1.0): THREE.BufferGeometry {
  const cached = distalRadiusCartCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const uSteps = 34; // radioulnar (-1.00 .. +0.10)
  const vSteps = 18; // dorsovolar (-0.21 .. +0.21)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const x = THREE.MathUtils.lerp(-0.98 * s, 0.11 * s, u);
    // Oval taper narrower near radial styloid tip & sigmoid notch corners
    const edgeT = Math.sin(u * Math.PI);
    const halfZ = (0.09 + 0.135 * Math.pow(edgeT, 0.55)) * s;

    for (let iv = 0; iv <= vSteps; iv++) {
      const v = iv / vSteps;
      const z = THREE.MathUtils.lerp(-halfZ, halfZ, v);

      // Exact lower surface of scaphoid & lunate fossa spheres (smin blend across interfacet ridge)
      const dxS = x + 0.74 * s;
      const dzS = z - 0.06 * s;
      const rS = 0.54 * s;
      const yScaph = 0.48 * s - Math.sqrt(Math.max(0.02 * s * s, rS * rS - dxS * dxS - dzS * dzS));

      const dxL = x + 0.16 * s;
      const dzL = z - 0.04 * s;
      const rL = 0.50 * s;
      const yLun = 0.42 * s - Math.sqrt(Math.max(0.02 * s * s, rL * rL - dxL * dxL - dzL * dzL));

      // Smoothly follow whichever fossa sits higher (reproducing the subtle sagittal interfacet ridge!)
      const yBase = -smin(-yScaph, -yLun, 0.04 * s) + 0.012 * s;
      positions.push(x, yBase, z);
      uvs.push(u, v);
    }
  }

  const stride = vSteps + 1;
  for (let iu = 0; iu < uSteps; iu++) {
    for (let iv = 0; iv < vSteps; iv++) {
      const a = iu * stride + iv;
      const b = a + 1;
      const c = (iu + 1) * stride + iv;
      const d = c + 1;
      // Verified outward (+Y distal) winding
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  distalRadiusCartCache.set(scale, geo);
  return geo.clone();
}

// ============================================================================
// 2. Sculpted Distal Ulna
//    - Smooth cylindrical distal ulnar head articulating with sigmoid notch
//    - Sharp medial-dorsal Ulnar Styloid Process (+X, -Z, +Y)
//    - Distinct sculpted Ulnar Fovea depression right at the radial base of the styloid
//    - Supports positive ulnar variance shift (+Y) for Ulnar Impaction Syndrome (TFCC-2C)
// ============================================================================

export function buildSculptedDistalUlna(scale = 1.0, ulnarVarianceOffset = 0.0): THREE.BufferGeometry {
  const cacheKey = `${scale.toFixed(3)}:${ulnarVarianceOffset.toFixed(3)}`;
  const cached = distalUlnaCache.get(cacheKey);
  if (cached) return cached.clone();

  const s = scale;
  const uv = ulnarVarianceOffset * s;

  const ulnaSdf: SdfFn = (x, y, z) => {
    // 1. Slender ulnar diaphysis / neck
    const dShaft = sdTaperedCapsule(
      x, y, z,
      0.66 * s, -1.56 * s, -0.02 * s,
      0.60 * s, -0.46 * s + uv, -0.01 * s,
      0.20 * s, 0.18 * s
    );

    // 2. Smooth cylindrical / dome-topped distal ulnar head articulating in DRUJ sigmoid notch
    const dHead = sdEllipsoid(
      x, y, z,
      0.56 * s, -0.25 * s + uv, -0.01 * s,
      0.30 * s, 0.21 * s, 0.28 * s
    );
    // Subtle flattened distal articular dome (neutral variance aligns flush with sigmoid notch at y ≈ -0.08)
    const dHeadPole = smax(dHead, y - (-0.075 * s + uv), 0.065 * s);

    // 3. Sharp Ulnar Styloid Process medially & slightly dorsally (+X, -Z, +Y)
    const dStyloid = sdTaperedCapsule(
      x, y, z,
      0.80 * s, -0.22 * s + uv, -0.08 * s,
      0.89 * s, 0.14 * s + uv, -0.11 * s,
      0.115 * s, 0.052 * s
    );

    let d = smin(dShaft, dHeadPole, 0.13 * s);
    d = smin(d, dStyloid, 0.085 * s);

    // 4. Carve distinct concave Ulnar Fovea depression right at the radial base of the styloid!
    const dFovea = sdSphere(x, y, z, 0.72 * s, -0.015 * s + uv, -0.04 * s, 0.135 * s);
    d = smax(d, -dFovea, 0.032 * s);

    // 5. Smooth proximal museum trim (y >= -1.46 * s)
    d = smax(d, -1.46 * s - y, 0.05 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    ulnaSdf,
    [0.14 * s, -1.60 * s, -0.44 * s],
    [1.12 * s, (0.34 + Math.max(0, ulnarVarianceOffset)) * s, 0.42 * s],
    40,
    54,
    38
  );
  distalUlnaCache.set(cacheKey, geo);
  return geo.clone();
}

// ============================================================================
// 3. Sculpted Proximal Carpal Row + Distal Capitate
// ============================================================================

/** Sculpted peanut-shaped Scaphoid: proximal pole, pinched waist, distal pole & volar tubercle. */
export function buildSculptedScaphoid(scale = 1.0): THREE.BufferGeometry {
  const cached = scaphoidCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const scaphSdf: SdfFn = (x, y, z) => {
    // Proximal pole nestled tightly in radial scaphoid fossa & apposed cleanly to lunate
    const dProx = sdEllipsoid(x, y, z, -0.575 * s, 0.23 * s, -0.03 * s, 0.21 * s, 0.20 * s, 0.19 * s);
    // Pinched oblique waist bridging proximal & distal poles
    const dWaist = sdTaperedCapsule(
      x, y, z,
      -0.585 * s, 0.24 * s, -0.03 * s,
      -0.875 * s, 0.52 * s, 0.10 * s,
      0.165 * s, 0.155 * s
    );
    // Distal pole & prominent volar scaphoid tubercle (+Z)
    const dDist = sdEllipsoid(x, y, z, -0.915 * s, 0.58 * s, 0.15 * s, 0.195 * s, 0.185 * s, 0.19 * s);
    const dTubercle = sdSphere(x, y, z, -0.975 * s, 0.62 * s, 0.26 * s, 0.115 * s);

    let d = smin(dProx, dWaist, 0.08 * s);
    d = smin(d, dDist, 0.08 * s);
    d = smin(d, dTubercle, 0.075 * s);

    // Subtle concave medial capitate-side waist contour
    const dCapitateGroove = sdSphere(x, y, z, -0.535 * s, 0.60 * s, 0.04 * s, 0.23 * s);
    d = smax(d, -dCapitateGroove, 0.04 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    scaphSdf,
    [-1.30 * s, -0.10 * s, -0.36 * s],
    [-0.20 * s, 0.94 * s, 0.52 * s],
    42,
    42,
    38
  );
  scaphoidCache.set(scale, geo);
  return geo.clone();
}

/** Sculpted semilunar crescent-shaped Lunate with volar/dorsal horns & deep distal capitate cup. */
export function buildSculptedLunate(scale = 1.0): THREE.BufferGeometry {
  const cached = lunateCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const lunateSdf: SdfFn = (x, y, z) => {
    // Convex proximal body seated cleanly in radial lunate fossa (tight resting SL apposition)
    const dBody = sdEllipsoid(x, y, z, -0.095 * s, 0.21 * s, -0.01 * s, 0.235 * s, 0.195 * s, 0.235 * s);
    // Larger volar horn (+Z)
    const dVolarHorn = sdTaperedCapsule(
      x, y, z,
      -0.095 * s, 0.23 * s, 0.10 * s,
      -0.095 * s, 0.44 * s, 0.23 * s,
      0.165 * s, 0.105 * s
    );
    // Slightly smaller dorsal horn (-Z)
    const dDorsalHorn = sdTaperedCapsule(
      x, y, z,
      -0.095 * s, 0.23 * s, -0.10 * s,
      -0.095 * s, 0.42 * s, -0.21 * s,
      0.15 * s, 0.095 * s
    );

    let d = smin(dBody, dVolarHorn, 0.085 * s);
    d = smin(d, dDorsalHorn, 0.085 * s);

    // Carve deep concave distal semilunar cup matching the spherical head of the Capitate!
    const dCapCup = sdSphere(x, y, z, -0.095 * s, 0.65 * s, 0.01 * s, 0.345 * s);
    d = smax(d, -dCapCup, 0.042 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    lunateSdf,
    [-0.48 * s, -0.12 * s, -0.44 * s],
    [0.28 * s, 0.66 * s, 0.46 * s],
    38,
    38,
    38
  );
  lunateCache.set(scale, geo);
  return geo.clone();
}

/** Sculpted pyramidal Triquetrum articulating snugly above the TFCC disc & lunate. */
export function buildSculptedTriquetrum(scale = 1.0): THREE.BufferGeometry {
  const cached = triquetrumCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const triqSdf: SdfFn = (x, y, z) => {
    const dBase = sdEllipsoid(x, y, z, 0.36 * s, 0.25 * s, -0.03 * s, 0.175 * s, 0.175 * s, 0.18 * s);
    const dApex = sdTaperedCapsule(
      x, y, z,
      0.36 * s, 0.25 * s, -0.03 * s,
      0.66 * s, 0.35 * s, -0.06 * s,
      0.16 * s, 0.085 * s
    );
    return smin(dBase, dApex, 0.08 * s);
  };

  const geo = extractSurfaceNets(
    triqSdf,
    [0.06 * s, -0.06 * s, -0.34 * s],
    [0.92 * s, 0.60 * s, 0.28 * s],
    34,
    34,
    34
  );
  triquetrumCache.set(scale, geo);
  return geo.clone();
}

/** Sculpted Capitate (spherical proximal head + distal body) for coaxial carpal & Perilunate orientation. */
export function buildSculptedCapitate(scale = 1.0): THREE.BufferGeometry {
  const cached = capitateCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const capSdf: SdfFn = (x, y, z) => {
    const dHead = sdSphere(x, y, z, -0.10 * s, 0.66 * s, 0.01 * s, 0.225 * s);
    const dNeck = sdTaperedCapsule(
      x, y, z,
      -0.10 * s, 0.70 * s, 0.01 * s,
      -0.15 * s, 1.06 * s, 0.03 * s,
      0.185 * s, 0.225 * s
    );
    const dBody = sdEllipsoid(x, y, z, -0.15 * s, 1.06 * s, 0.03 * s, 0.245 * s, 0.23 * s, 0.195 * s);
    let d = smin(dHead, dNeck, 0.075 * s);
    d = smin(d, dBody, 0.085 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    capSdf,
    [-0.54 * s, 0.32 * s, -0.32 * s],
    [0.26 * s, 1.42 * s, 0.36 * s],
    34,
    42,
    34
  );
  capitateCache.set(scale, geo);
  return geo.clone();
}

// ============================================================================
// 4. Flush Triangular Fibrocartilage Complex (TFCC)
//    - Sleek, organic biconcave oval-triangular fibrocartilage articular disc
//      hugging the curved ulnar head dome (thin central wafer tapering smoothly
//      into thicker dorsal & volar radioulnar margins — zero boxy brick!)
//    - Bifurcates ulnarly into Deep Foveal Lamina (anchoring into ulnar fovea!)
//      and Superficial Styloid Lamina (anchoring to ulnar styloid!)
// ============================================================================

export function buildTfccDiscAndAttachments(scale = 1.0, mode: TfccMode = 'normal'): THREE.BufferGeometry {
  const cacheKey = `${scale.toFixed(3)}:${mode}`;
  const cached = tfccCache.get(cacheKey);
  if (cached) return cached.clone();

  const s = scale;
  const uv = mode === '2C' ? 0.16 * s : 0.0;
  const discY = -0.018 * s + uv * 0.52;

  const tfccSdf: SdfFn = (x, y, z) => {
    // 1. Sleek organic biconcave elliptical-triangular fibrocartilage disc seated snugly on ulnar head
    const uX = (x - 0.37 * s) / (0.245 * s); // -1 at radial sigmoid notch, +1 near ulnar fovea
    // True triangular flare: slightly narrower AP at radial attachment, broader over ulnar head
    const halfZSpan = (0.19 + 0.035 * Math.max(-1, Math.min(1, uX))) * s;
    const uZ = z / halfZSpan;
    const r2 = uX * uX * 0.90 + uZ * uZ;

    // Gentle anatomic hammock curvature over the ulnar head dome (bows gently upward in 2C impaction)
    const domeCurve =
      mode === '2C'
        ? Math.max(0, 1 - r2) * 0.034 * s
        : (Math.min(1, r2) - 0.5) * 0.018 * s + 0.014 * s * Math.min(1, uZ * uZ);
    const yMid = discY + domeCurve;

    // True biconcave fibrocartilage thickness: wafer-thin centrally (~1.5 mm), thickening smoothly
    // into the peripheral dorsal (-Z) & volar (+Z) radioulnar ligament rims (~3.5 mm)
    const halfThick = (0.015 + 0.022 * Math.min(1.15, uZ * uZ) + 0.008 * Math.min(1, uX * uX)) * s;
    const dPlanar = (Math.sqrt(r2 + 1e-6) - 1.0) * 0.20 * s;
    const dVert = Math.abs(y - yMid) - halfThick;
    const dDisc = smax(dPlanar, dVert, 0.022 * s);

    // 2. Sleek Dorsal Radioulnar Ligament (DRUL, -Z rim) curving smoothly around dorsal ulnar head
    const dDrul = sdTaperedCapsule(
      x, y, z,
      0.13 * s, -0.045 * s, -0.175 * s,
      mode === '1B' ? 0.54 * s : 0.71 * s,
      mode === '1B' ? -0.01 * s : (-0.015 * s + uv * 0.75),
      mode === '1B' ? -0.175 * s : -0.135 * s,
      0.034 * s,
      0.029 * s
    );

    // 3. Sleek Volar Radioulnar Ligament (VRUL, +Z rim)
    const dVrul = sdTaperedCapsule(
      x, y, z,
      0.13 * s, -0.05 * s, 0.175 * s,
      mode === '1B' ? 0.54 * s : 0.68 * s,
      mode === '1B' ? -0.012 * s : (-0.035 * s + uv * 0.75),
      mode === '1B' ? 0.155 * s : 0.05 * s,
      0.034 * s,
      0.028 * s
    );

    let d = smin(dDisc, dDrul, 0.032 * s);
    d = smin(d, dVrul, 0.032 * s);

    if (mode !== '1B') {
      // 4. Deep Foveal Lamina (Proximal Lamina — primary DRUJ stabilizer diving directly into ulnar fovea!)
      const dFoveal = sdTaperedCapsule(
        x, y, z,
        0.54 * s, discY - 0.004 * s, -0.02 * s,
        0.71 * s, -0.058 * s + uv * 0.88, -0.04 * s,
        0.042 * s, 0.032 * s
      );
      // 5. Superficial Styloid Lamina (Distal Lamina sweeping to ulnar styloid)
      const dStyloidLam = sdTaperedCapsule(
        x, y, z,
        0.56 * s, discY + 0.008 * s, -0.04 * s,
        0.85 * s, 0.088 * s + uv * 0.88, -0.10 * s,
        0.034 * s, 0.024 * s
      );
      d = smin(d, dFoveal, 0.032 * s);
      d = smin(d, dStyloidLam, 0.032 * s);
    } else {
      // In Palmer 1B, trim the intact radial/central disc cleanly with an organic curved tear edge
      const tearCutX = 0.545 * s - 0.025 * s * (uZ * uZ);
      d = smax(d, x - tearCutX, 0.018 * s);
    }

    // 6. Palmer 1A: Crisp sagittal central/radial slit perforation (~2 mm ulnar to sigmoid notch)
    if (mode === '1A') {
      const dSlit = sdEllipsoid(
        x, y, z,
        0.245 * s, discY, 0.0,
        0.038 * s, 0.14 * s, 0.118 * s
      );
      d = smax(d, -dSlit, 0.012 * s);
    }

    // 7. Palmer 2C: Wide central degenerative perforation directly over the impinging positive-variance ulnar head
    if (mode === '2C') {
      const dPerf = sdEllipsoid(
        x, y, z,
        0.43 * s, discY + 0.025 * s, -0.01 * s,
        0.13 * s, 0.16 * s, 0.125 * s
      );
      d = smax(d, -dPerf, 0.016 * s);
    }

    return d;
  };

  const geo = extractSurfaceNets(
    tfccSdf,
    [0.02 * s, -0.22 * s, -0.34 * s],
    [0.98 * s, (0.24 + (mode === '2C' ? 0.18 : 0)) * s, 0.34 * s],
    52,
    32,
    42
  );
  tfccCache.set(cacheKey, geo);
  return geo.clone();
}

/**
 * Builds the sleek detached ulnar foveal + superficial styloid lamina complex for Palmer 1B
 * so it animates lifting cleanly away from the crimson-shaded ulnar fovea bed!
 */
export function buildTfcc1bAvulsedLamina(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const sdf: SdfFn = (x, y, z) => {
    const dBridge = sdEllipsoid(x, y, z, 0.58 * s, -0.014 * s, -0.03 * s, 0.065 * s, 0.032 * s, 0.125 * s);
    const dFoveal = sdTaperedCapsule(
      x, y, z,
      0.55 * s, -0.016 * s, -0.02 * s,
      0.71 * s, -0.058 * s, -0.04 * s,
      0.044 * s, 0.034 * s
    );
    const dStyloidLam = sdTaperedCapsule(
      x, y, z,
      0.57 * s, -0.004 * s, -0.04 * s,
      0.84 * s, 0.088 * s, -0.10 * s,
      0.035 * s, 0.025 * s
    );
    const dDorsalStub = sdTaperedCapsule(
      x, y, z,
      0.55 * s, -0.01 * s, -0.165 * s,
      0.71 * s, -0.015 * s, -0.135 * s,
      0.030 * s, 0.028 * s
    );
    const dVolarStub = sdTaperedCapsule(
      x, y, z,
      0.55 * s, -0.012 * s, 0.145 * s,
      0.68 * s, -0.035 * s, 0.05 * s,
      0.030 * s, 0.026 * s
    );
    let d = smin(dBridge, dFoveal, 0.028 * s);
    d = smin(d, dStyloidLam, 0.028 * s);
    d = smin(d, dDorsalStub, 0.026 * s);
    d = smin(d, dVolarStub, 0.026 * s);
    return d;
  };

  return extractSurfaceNets(
    sdf,
    [0.44 * s, -0.18 * s, -0.26 * s],
    [0.96 * s, 0.20 * s, 0.24 * s],
    30,
    24,
    28
  );
}

/**
 * Builds a sleek crimson tear-margin ring highlighting the Palmer 1A central slit
 * or Palmer 2C central degenerative perforation cleanly on the biconcave TFCC disc.
 */
function buildTfccPerforationRing(mode: '1A' | '2C', scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const cx = mode === '1A' ? 0.245 * s : 0.43 * s;
  const cy = mode === '1A' ? -0.016 * s : 0.092 * s;
  const cz = mode === '1A' ? 0.0 : -0.01 * s;
  const rx = mode === '1A' ? 0.042 * s : 0.132 * s;
  const rz = mode === '1A' ? 0.12 * s : 0.128 * s;
  const tubeR = mode === '1A' ? 0.015 * s : 0.018 * s;

  const pts: THREE.Vector3[] = [];
  const segs = 32;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(cx + Math.cos(a) * rx, cy, cz + Math.sin(a) * rz));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  const geo = new THREE.TubeGeometry(curve, 36, tubeR, 12, true);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 5. Scapholunate Interosseous Ligament (SLIL)
//    - Sleek, continuous thin C-shaped horseshoe fibrocartilage ribbon hugging
//      the tight proximal/dorsal/volar scapholunate contour (zero chunky pills!)
//    - Dorsal Band (-Z): biomechanically stoutest segment
//    - Proximal Membranous Arch: wafer-thin proximal roof
//    - Volar Band (+Z): delicate secondary band
// ============================================================================

function evalSlilHorseshoeSdf(x: number, y: number, z: number, s: number): number {
  const cy = 0.245 * s;
  const cz = -0.015 * s;
  const R = 0.155 * s;

  const dy = y - cy;
  const dz = z - cz;
  // Angle along the horseshoe C-curve: 0 = proximal nadir (-Y), -PI/2 = dorsal (-Z), +PI/2 = volar (+Z)
  const ang = Math.atan2(dz, -dy);
  const angC = Math.max(-2.05, Math.min(1.82, ang));

  const pyArc = cy - R * Math.cos(angC);
  const pzArc = cz + R * Math.sin(angC);
  const dArcYZ = Math.hypot(y - pyArc, z - pzArc);

  // Smooth anatomical thickness profile: stout dorsal band, wafer-thin proximal membrane, slim volar band
  let radYZ = 0.016 * s;
  if (angC < -0.55) {
    const tD = Math.min(1, (-0.55 - angC) / 1.15);
    const smoothD = tD * tD * (3 - 2 * tD);
    radYZ = (0.016 + 0.018 * smoothD) * s; // dorsal peaks at 0.034s (stoutest band)
  } else if (angC > 0.55) {
    const tV = Math.min(1, (angC - 0.55) / 1.1);
    const smoothV = tV * tV * (3 - 2 * tV);
    radYZ = (0.016 + 0.008 * smoothV) * s; // volar peaks at 0.024s (slimmer than dorsal)
  }

  // Gently taper tips at the dorsal/volar distal horns of the C-arc
  const tipDist = Math.min(Math.abs(angC + 2.05), Math.abs(angC - 1.82));
  if (tipDist < 0.22) {
    radYZ *= 0.65 + 0.35 * (tipDist / 0.22);
  }

  // Span cleanly across the tightened resting scapholunate gap (x ∈ [-0.40, -0.295])
  const dX = Math.abs(x + 0.348 * s) - 0.056 * s;
  return smax(dArcYZ - radYZ, dX, 0.012 * s);
}

export function buildSlilBand(isTorn: boolean, scale = 1.0): THREE.BufferGeometry {
  if (!isTorn) {
    const cached = slilIntactCache.get(scale);
    if (cached) return cached.clone();
  }

  const s = scale;
  const slilSdf: SdfFn = (x, y, z) => {
    let d = evalSlilHorseshoeSdf(x, y, z, s);
    if (isTorn) {
      const dTear = sdRoundBox(
        x, y, z,
        -0.348 * s, 0.24 * s, -0.02 * s,
        0.022 * s, 0.26 * s, 0.24 * s,
        0.006 * s
      );
      d = smax(d, -dTear, 0.010 * s);
    }
    return d;
  };

  const geo = extractSurfaceNets(
    slilSdf,
    [-0.48 * s, 0.02 * s, -0.26 * s],
    [-0.22 * s, 0.44 * s, 0.24 * s],
    32,
    36,
    38
  );
  if (!isTorn) {
    slilIntactCache.set(scale, geo);
    return geo.clone();
  }
  return geo;
}

/**
 * Builds separate sleek scaphoid-side and lunate-side torn horseshoe SLIL stumps
 * so each stump retracts anatomically with its parent bone as the Terry Thomas gap opens!
 */
export function buildTornSlilStumps(scale = 1.0): {
  scaphoidStump: THREE.BufferGeometry;
  lunateStump: THREE.BufferGeometry;
} {
  const cached = slilTornCache.get(scale);
  if (cached) {
    return {
      scaphoidStump: cached.scaphoidStump.clone(),
      lunateStump: cached.lunateStump.clone(),
    };
  }

  const s = scale;
  const makeHalf = (side: 'scaphoid' | 'lunate'): THREE.BufferGeometry => {
    const sdf: SdfFn = (x, y, z) => {
      let d = evalSlilHorseshoeSdf(x, y, z, s);
      const ripple = 0.009 * s * Math.sin(y * 24 / s + z * 18 / s);
      const splitX = -0.348 * s + ripple;
      if (side === 'scaphoid') {
        d = smax(d, x - (splitX - 0.008 * s), 0.010 * s);
      } else {
        d = smax(d, (splitX + 0.008 * s) - x, 0.010 * s);
      }
      return d;
    };

    return extractSurfaceNets(
      sdf,
      [-0.48 * s, 0.02 * s, -0.26 * s],
      [-0.22 * s, 0.44 * s, 0.24 * s],
      28,
      34,
      36
    );
  };

  const result = {
    scaphoidStump: makeHalf('scaphoid'),
    lunateStump: makeHalf('lunate'),
  };
  slilTornCache.set(scale, result);
  return {
    scaphoidStump: result.scaphoidStump.clone(),
    lunateStump: result.lunateStump.clone(),
  };
}

// ============================================================================
// 6. Real three-bvh-csg Fracture Carvers
//    a) Oblique Scaphoid Waist Fracture (SUBTRACTION + INTERSECTION + deep trabecular interior + AVN shading)
//    b) Ulnar Styloid Base Avulsion Fracture (Palmer 1B bony foveal-styloid avulsion)
// ============================================================================

export function carveScaphoidWaistFracture(
  scaphoidGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  proximalCortical: THREE.BufferGeometry;
  proximalCancellous: THREE.BufferGeometry;
  distalCortical: THREE.BufferGeometry;
  distalCancellous: THREE.BufferGeometry;
} {
  const s = scale;
  const waistCenter = new THREE.Vector3(-0.725 * s, 0.39 * s, 0.04 * s);
  // Oblique fracture normal pointing distally-radially-volarly along scaphoid long axis
  const fracNormal = new THREE.Vector3(-0.62, 0.72, 0.31).normalize();

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const scaphNorm = normalizeSimple(scaphoidGeo);

  // Build organic rippled half-space cutting box covering the entire distal pole
  const boxSize = 1.45 * s;
  const cutter = new THREE.BoxGeometry(boxSize, boxSize, boxSize, 16, 16, 16);
  // Shift so local y = 0 is the organic fracture plane, and box spans y ∈ [0, boxSize]
  cutter.translate(0, boxSize * 0.5, 0);
  const pos = cutter.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.abs(y) < 0.02 * s) {
      const ripple = 0.016 * s * Math.sin(x * 16 / s) * Math.cos(z * 14 / s);
      pos.setY(i, y + ripple);
    }
  }
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fracNormal);
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
  cutter.translate(waistCenter.x, waistCenter.y, waistCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.4);

  const bScaph = new Brush(scaphNorm, matA);
  bScaph.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const proxRes = evaluator.evaluate(bScaph, bCut, SUBTRACTION);
  const distRes = evaluator.evaluate(bScaph, bCut, INTERSECTION);

  const proxSplit = splitTwoGroups(proxRes.geometry);
  const distSplit = splitTwoGroups(distRes.geometry);

  // Shade dark dusky osteonecrosis / AVN risk zone across the proximal pole
  // (retrograde dorsal carpal branch blood supply!) + crimson fracture margin!
  shadeBoneMultiZone(proxSplit.cortical, [
    {
      center: new THREE.Vector3(-0.56 * s, 0.22 * s, -0.04 * s),
      radius: 0.44 * s,
      hex: '#6a3b4c', // dark ischemic proximal pole AVN risk tint
      strength: 0.82,
    },
    {
      center: waistCenter,
      radius: 0.22 * s,
      hex: '#b8424c',
      strength: 0.55,
    },
  ]);

  // Shade warm fracture-line hyperemia along the distal pole waist edge
  shadeBonePathologyZone(distSplit.cortical, waistCenter, 0.28 * s, '#b8424c', 0.62);

  proxRes.geometry.dispose();
  distRes.geometry.dispose();
  scaphNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    proximalCortical: proxSplit.cortical,
    proximalCancellous: proxSplit.cancellous,
    distalCortical: distSplit.cortical,
    distalCancellous: distSplit.cancellous,
  };
}

/**
 * Boolean-carves a crisp Ulnar Styloid Base avulsion fragment cleanly off the distal ulna
 * for Palmer 1B (DRUJ foveal-styloid instability!), exposing a real trabecular bone bed!
 */
export function carveUlnarStyloidAvulsion(
  ulnaGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry;
  styloidCortical: THREE.BufferGeometry;
  styloidCancellous: THREE.BufferGeometry;
} {
  const s = scale;
  const cutCenter = new THREE.Vector3(0.84 * s, -0.05 * s, -0.09 * s);
  const cutNormal = new THREE.Vector3(0.45, 0.86, -0.22).normalize();

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const ulnaNorm = normalizeSimple(ulnaGeo);

  const boxSize = 0.72 * s;
  const cutter = new THREE.BoxGeometry(boxSize, boxSize, boxSize, 10, 10, 10);
  cutter.translate(0, boxSize * 0.5, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), cutNormal);
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
  cutter.translate(cutCenter.x, cutCenter.y, cutCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.5);

  const bUlna = new Brush(ulnaNorm, matA);
  bUlna.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bUlna, bCut, SUBTRACTION);
  const stylRes = evaluator.evaluate(bUlna, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const stylSplit = splitTwoGroups(stylRes.geometry);

  // Shade inflamed crimson avulsion bed directly onto the ulnar fovea & styloid base!
  shadeBonePathologyZone(
    hostSplit.cortical,
    new THREE.Vector3(0.74 * s, -0.04 * s, -0.05 * s),
    0.34 * s,
    '#c4424e',
    0.85
  );
  shadeBonePathologyZone(
    stylSplit.cortical,
    cutCenter,
    0.26 * s,
    '#c8505b',
    0.60
  );

  hostRes.geometry.dispose();
  stylRes.geometry.dispose();
  ulnaNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostCancellous: hostSplit.cancellous,
    styloidCortical: stylSplit.cortical,
    styloidCancellous: stylSplit.cancellous,
  };
}

// ============================================================================
// 7. Complete Scene Descriptor Builder across All 7 Wrist Fellowship Types
//    'primary'   = Carpus (Scaphoid, Lunate, Triquetrum, SLIL, Capitate)
//    'secondary' = TFCC & Forearm (Distal Radius, Distal Ulna, TFCC Complex)
// ============================================================================

export function buildWristPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.05;
  const specs: SculptedPartSpec[] = [];

  const isTfcc1B = typeId === 'TFCC-1B';
  const isTfcc1A = typeId === 'TFCC-1A';
  const isTfcc2C = typeId === 'TFCC-2C';
  const isSlilDisi = typeId === 'SLIL-DISI';
  const isScaphWaist = typeId === 'Scaphoid-Waist';
  const isPerilunate = typeId === 'Perilunate';

  // --------------------------------------------------------------------------
  // A. DISTAL RADIUS + CONFORMAL HYALINE ARTICULAR CARTILAGE (secondary: TFCC)
  // --------------------------------------------------------------------------
  const radiusGeo = buildSculptedDistalRadius(S);
  if (isTfcc1A) {
    // Subtle crimson highlight at radial sigmoid-notch margin adjacent to Palmer 1A slit
    shadeBonePathologyZone(radiusGeo, new THREE.Vector3(0.14 * S, -0.07 * S, 0.0), 0.24 * S, '#c84c57', 0.56);
  }
  specs.push({
    id: 'distal-radius',
    label: 'Distal Radius & Lister Tubercle',
    corticalGeo: radiusGeo,
    cancellousGeo: null,
    colorHex: '#ede5d6',
    defaultColorHex: '#ede5d6',
    explodePos: [-0.36, -0.32, 0],
    anatomicalGroup: 'secondary',
  });

  const radiusCartGeo = buildDistalRadiusCartilage(S);
  specs.push({
    id: 'radius-cartilage',
    label: 'Scaphoid & Lunate Fossae Cartilage',
    corticalGeo: radiusCartGeo,
    cancellousGeo: null,
    colorHex: '#bfd3de',
    defaultColorHex: '#bfd3de',
    explodePos: [-0.36, -0.24, 0],
    anatomicalGroup: 'secondary',
  });

  // --------------------------------------------------------------------------
  // B. DISTAL ULNA (secondary: TFCC) — Positive Variance in TFCC-2C, Styloid Avulsion in TFCC-1B
  // --------------------------------------------------------------------------
  const ulnarVar = isTfcc2C ? 0.16 : 0.0;
  const baseUlna = buildSculptedDistalUlna(S, ulnarVar);

  if (isTfcc1B) {
    const carved = carveUlnarStyloidAvulsion(baseUlna, S);
    baseUlna.dispose();

    specs.push({
      id: 'distal-ulna',
      label: 'Distal Ulna & Exposed Fovea',
      corticalGeo: carved.hostCortical,
      cancellousGeo: carved.hostCancellous,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      explodePos: [0.42, -0.32, 0],
      pinSublabel: 'Bare ulnar fovea (DRUJ unstable)',
      anatomicalGroup: 'secondary',
    });

    specs.push({
      id: 'ulnar-styloid-avulsion',
      label: 'Ulnar Styloid Base Avulsion',
      corticalGeo: carved.styloidCortical,
      cancellousGeo: carved.styloidCancellous,
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: [0.16, 0.22, -0.06],
      displacedRot: [-0.14, 0.08, -0.26],
      explodePos: [0.68, 0.12, -0.14],
      pinSublabel: 'Styloid base avulsion',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else {
    if (isTfcc2C) {
      // Shade subchondral sclerosis / impaction hyperemia right onto the prominent distal ulnar dome!
      shadeBonePathologyZone(
        baseUlna,
        new THREE.Vector3(0.52 * S, 0.08 * S, -0.01 * S),
        0.34 * S,
        '#c4424e',
        0.78
      );
    }
    specs.push({
      id: 'distal-ulna',
      label: isTfcc2C ? 'Positive-Variance Distal Ulna (+3 mm)' : 'Distal Ulna & Fovea',
      corticalGeo: baseUlna,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: isTfcc2C ? [0, 0.075, 0] : [0, 0, 0],
      explodePos: [0.42, -0.32, 0],
      pinSublabel: isTfcc2C ? '+3 mm positive variance' : undefined,
      isCutoutFragment: isTfcc2C,
      anatomicalGroup: 'secondary',
    });
  }

  // --------------------------------------------------------------------------
  // C. TRIANGULAR FIBROCARTILAGE COMPLEX — TFCC (secondary: TFCC)
  // --------------------------------------------------------------------------
  const tfccMode: TfccMode = isTfcc1B ? '1B' : isTfcc1A ? '1A' : isTfcc2C ? '2C' : 'normal';
  const tfccGeo = buildTfccDiscAndAttachments(S, tfccMode);
  specs.push({
    id: 'tfcc-disc',
    label:
      isTfcc1A
        ? 'TFCC Disc (Palmer 1A Radial Slit)'
        : isTfcc2C
          ? 'TFCC Disc (Palmer 2C Central Wear)'
          : isTfcc1B
            ? 'TFCC Central Disc (Intact Radial Base)'
            : 'TFCC Disc, Foveal & Styloid Laminae',
    corticalGeo: tfccGeo,
    cancellousGeo: null,
    colorHex: '#dfd3be',
    defaultColorHex: '#dfd3be',
    explodePos: [0.36, 0.04, 0.14],
    anatomicalGroup: 'secondary',
  });

  if (isTfcc1B) {
    const avulsedGeo = buildTfcc1bAvulsedLamina(S);
    specs.push({
      id: 'tfcc-foveal-avulsion',
      label: 'Avulsed Deep Foveal & Styloid Lamina (1B)',
      corticalGeo: avulsedGeo,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [-0.05, 0.24, 0.06],
      displacedRot: [0.08, 0.06, 0.30],
      explodePos: [0.58, 0.34, 0.18],
      pinSublabel: 'Palmer 1B foveal detachment',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isTfcc1A) {
    const slitRing = buildTfccPerforationRing('1A', S);
    specs.push({
      id: 'tfcc-1a-slit',
      label: 'Palmer 1A Central Slit Perforation',
      corticalGeo: slitRing,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [0, 0.14, 0.04],
      displacedScale: [1.32, 1.0, 1.08],
      explodePos: [0.22, 0.28, 0.22],
      pinSublabel: 'Avascular slit 2 mm from radius',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isTfcc2C) {
    const perfRing = buildTfccPerforationRing('2C', S);
    specs.push({
      id: 'tfcc-2c-perf',
      label: 'Palmer 2C Degenerative Perforation',
      corticalGeo: perfRing,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: [0, 0.10, 0],
      displacedScale: [1.14, 1.0, 1.14],
      explodePos: [0.38, 0.24, 0.18],
      pinSublabel: 'Central wear perforation',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // --------------------------------------------------------------------------
  // D. SCAPHOID (primary: Carpus) — Real three-bvh-csg Oblique Waist Fracture + AVN Shading
  // --------------------------------------------------------------------------
  const baseScaphoid = buildSculptedScaphoid(S);

  if (isScaphWaist) {
    const carved = carveScaphoidWaistFracture(baseScaphoid, S);
    baseScaphoid.dispose();

    specs.push({
      id: 'scaphoid-proximal',
      label: 'Scaphoid Proximal Pole (AVN Risk)',
      corticalGeo: carved.proximalCortical,
      cancellousGeo: carved.proximalCancellous,
      colorHex: '#8d6473',
      defaultColorHex: '#ede5d6',
      displacedPos: [0.06, -0.04, -0.06],
      displacedRot: [-0.08, 0.04, -0.05],
      explodePos: [-0.28, 0.24, -0.10],
      pinSublabel: 'Retrograde blood supply · AVN risk',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'scaphoid-distal',
      label: 'Scaphoid Distal Pole & Tubercle',
      corticalGeo: carved.distalCortical,
      cancellousGeo: carved.distalCancellous,
      colorHex: '#d48c78',
      defaultColorHex: '#ede5d6',
      displacedPos: [-0.24, 0.18, 0.16],
      displacedRot: [0.28, 0.08, 0.16],
      explodePos: [-0.74, 0.56, 0.22],
      pinSublabel: 'Oblique waist split (> 1 mm)',
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else {
    if (isSlilDisi || isPerilunate) {
      // Shade torn SLIL footprint on ulnar aspect of scaphoid proximal pole
      shadeBonePathologyZone(
        baseScaphoid,
        new THREE.Vector3(-0.40 * S, 0.24 * S, -0.08 * S),
        0.26 * S,
        '#c4424e',
        0.74
      );
    }
    specs.push({
      id: 'scaphoid',
      label: isSlilDisi ? 'Flexed Scaphoid (Signet Ring)' : 'Scaphoid',
      corticalGeo: baseScaphoid,
      cancellousGeo: null,
      colorHex: '#ede5d6',
      defaultColorHex: '#ede5d6',
      displacedPos: isSlilDisi ? [-0.25, -0.04, 0.10] : isPerilunate ? [-0.14, -0.06, -0.08] : [0, 0, 0],
      displacedRot: isSlilDisi ? [0.46, 0.06, 0.14] : isPerilunate ? [0.16, 0, 0.08] : [0, 0, 0],
      explodePos: [-0.52, 0.34, 0.06],
      pinSublabel: isSlilDisi ? 'Volar flexion + SL gap > 3 mm' : undefined,
      isCutoutFragment: isSlilDisi,
      anatomicalGroup: 'primary',
    });
  }

  // --------------------------------------------------------------------------
  // E. LUNATE (primary: Carpus) — Ulnar Impaction Edema (2C), DISI Tilt, or Spilled Teacup!
  // --------------------------------------------------------------------------
  const lunateGeo = buildSculptedLunate(S);
  if (isTfcc2C) {
    // Classic MRI triad: crimson subchondral marrow edema / cyst directly on proximal ulnar Lunate!
    shadeBonePathologyZone(
      lunateGeo,
      new THREE.Vector3(0.06 * S, 0.08 * S, -0.01 * S),
      0.32 * S,
      '#c83c48',
      0.88
    );
  } else if (isSlilDisi) {
    shadeBonePathologyZone(
      lunateGeo,
      new THREE.Vector3(-0.29 * S, 0.23 * S, -0.08 * S),
      0.26 * S,
      '#c4424e',
      0.76
    );
  } else if (isPerilunate) {
    shadeBoneMultiZone(lunateGeo, [
      { center: new THREE.Vector3(-0.28 * S, 0.23 * S, -0.04 * S), radius: 0.24 * S, hex: '#c8424f', strength: 0.72 },
      { center: new THREE.Vector3(0.12 * S, 0.23 * S, -0.04 * S), radius: 0.24 * S, hex: '#c8424f', strength: 0.72 },
    ]);
  }

  specs.push({
    id: 'lunate',
    label:
      isPerilunate
        ? 'Dislocated Lunate ("Spilled Teacup")'
        : isSlilDisi
          ? 'Dorsally Tilted Lunate (DISI)'
          : isTfcc2C
            ? 'Lunate (Ulnar Impaction Edema)'
            : 'Lunate',
    corticalGeo: lunateGeo,
    cancellousGeo: null,
    colorHex: isPerilunate ? '#d48c78' : '#ede5d6',
    defaultColorHex: '#ede5d6',
    displacedPos: isPerilunate
      ? [0.02, -0.10, 0.58]
      : isSlilDisi
        ? [0.12, 0.02, -0.05]
        : [0, 0, 0],
    displacedRot: isPerilunate
      ? [1.32, 0.06, -0.06] // ~76° volar tilt -> textbook Spilled Teacup on lateral view!
      : isSlilDisi
        ? [-0.48, 0, -0.06] // ~27° dorsal tilt -> textbook DISI (> 15° RL angle)!
        : [0, 0, 0],
    explodePos: [0, 0.42, isPerilunate ? 0.55 : 0],
    pinSublabel: isPerilunate
      ? 'Volar Spilled Teacup sign'
      : isSlilDisi
        ? 'DISI dorsal tilt (RL > 15°)'
        : isTfcc2C
          ? 'Subchondral marrow edema'
          : undefined,
    isCutoutFragment: isPerilunate || isSlilDisi,
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // F. TRIQUETRUM (primary: Carpus) — Radial Impaction Edema in TFCC-2C
  // --------------------------------------------------------------------------
  const triqGeo = buildSculptedTriquetrum(S);
  if (isTfcc2C) {
    // Crimson subchondral marrow edema directly on the proximal radial aspect of Triquetrum!
    shadeBonePathologyZone(
      triqGeo,
      new THREE.Vector3(0.28 * S, 0.13 * S, -0.02 * S),
      0.30 * S,
      '#c83c48',
      0.86
    );
  } else if (isPerilunate) {
    shadeBonePathologyZone(
      triqGeo,
      new THREE.Vector3(0.22 * S, 0.25 * S, -0.03 * S),
      0.22 * S,
      '#c4424e',
      0.66
    );
  }

  specs.push({
    id: 'triquetrum',
    label: isTfcc2C ? 'Triquetrum (Radial Impaction Edema)' : 'Triquetrum',
    corticalGeo: triqGeo,
    cancellousGeo: null,
    colorHex: '#ede5d6',
    defaultColorHex: '#ede5d6',
    displacedPos: isPerilunate ? [0.14, -0.06, -0.10] : isSlilDisi ? [0.08, 0.0, -0.02] : [0, 0, 0],
    displacedRot: isPerilunate ? [-0.14, 0, -0.10] : [0, 0, 0],
    explodePos: [0.54, 0.36, -0.06],
    pinSublabel: isTfcc2C ? 'Proximal radial marrow edema' : undefined,
    anatomicalGroup: 'primary',
  });

  // --------------------------------------------------------------------------
  // G. SCAPHOLUNATE INTEROSSEOUS LIGAMENT — SLIL (primary: Carpus)
  // --------------------------------------------------------------------------
  if (isSlilDisi || isPerilunate) {
    const { scaphoidStump, lunateStump } = buildTornSlilStumps(S);
    specs.push({
      id: 'slil-scaphoid-stump',
      label: 'Torn SLIL (Scaphoid Stump)',
      corticalGeo: scaphoidStump,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: isSlilDisi ? [-0.26, -0.03, 0.09] : [-0.16, -0.04, -0.08],
      displacedRot: isSlilDisi ? [0.42, 0.06, 0.14] : [0.14, 0, 0.08],
      explodePos: [-0.42, 0.36, -0.18],
      pinSublabel: isSlilDisi ? 'Terry Thomas gap > 3 mm' : 'Mayfield I–IV disruption',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
    specs.push({
      id: 'slil-lunate-stump',
      label: 'Torn SLIL (Lunate Stump)',
      corticalGeo: lunateStump,
      cancellousGeo: null,
      colorHex: '#c84c57',
      defaultColorHex: '#c84c57',
      displacedPos: isPerilunate ? [0.02, -0.08, 0.50] : [0.12, 0.02, -0.05],
      displacedRot: isPerilunate ? [1.22, 0.06, -0.06] : [-0.44, 0, -0.06],
      explodePos: [0.04, 0.44, -0.18],
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  } else {
    const slilGeo = buildSlilBand(false, S);
    specs.push({
      id: 'slil-intact',
      label: 'Scapholunate Ligament (Dorsal/Membranous/Volar)',
      corticalGeo: slilGeo,
      cancellousGeo: null,
      colorHex: '#bcc7ba',
      defaultColorHex: '#bcc7ba',
      explodePos: [-0.26, 0.40, -0.18],
      anatomicalGroup: 'primary',
    });
  }

  // --------------------------------------------------------------------------
  // H. CAPITATE (primary: Carpus) — Subtle Translucent Orientation Landmark
  //    (Solid & animated dropping proximally toward lunate fossa in Perilunate!)
  // --------------------------------------------------------------------------
  const capitateGeo = buildSculptedCapitate(S);
  if (isPerilunate) {
    shadeBonePathologyZone(
      capitateGeo,
      new THREE.Vector3(-0.09 * S, 0.60 * S, 0.0),
      0.28 * S,
      '#c8424f',
      0.64
    );
  }
  specs.push({
    id: 'capitate',
    label: isPerilunate ? 'Capitate (Proximal Collapse)' : 'Capitate (Distal Reference)',
    corticalGeo: capitateGeo,
    cancellousGeo: null,
    colorHex: isPerilunate ? '#ede5d6' : '#9cb8d4',
    defaultColorHex: isPerilunate ? '#ede5d6' : '#9cb8d4',
    opacity: isPerilunate ? undefined : 0.26,
    displacedPos: isPerilunate ? [0.01, -0.36, -0.14] : isSlilDisi ? [-0.04, -0.06, -0.04] : [0, 0, 0],
    displacedRot: isPerilunate ? [-0.16, 0, 0] : [0, 0, 0],
    explodePos: [-0.08, 0.88, 0.02],
    pinSublabel: isPerilunate ? 'Drops toward lunate fossa' : undefined,
    isCutoutFragment: isPerilunate,
    anatomicalGroup: 'primary',
  });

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
  if (cancellous.getAttribute('position')?.count) ensureTriplanarUvSimple(cancellous, 1.35);
  return { cortical, cancellous };
}
