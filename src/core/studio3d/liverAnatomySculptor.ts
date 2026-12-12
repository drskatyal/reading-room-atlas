import * as THREE from 'three';
import type { SculptedPartSpec } from './hipAnatomySculptor';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets + Tapered Vascular Cast Engine
// (Liver Couinaud & LI-RADS v2018 3D Studio)
//
// Design Principle:
// - Translucent glass-rose hepatic capsule (opacity: 0.22) renders with
//   depthWrite=false Fresnel silhouette clarity so the entire internal
//   Portal Venous Tree, 3 Hepatic Veins + Retrohepatic IVC, Gallbladder &
//   Biliary Tree, and all 7 LI-RADS / Focal Lesions remain 100% vividly
//   visible in 3D from every viewing angle.
//
// Anatomical Coordinate Frame (Patient viewed from Anterior +Z):
//   -X = Patient RIGHT (Right Hepatic Lobe: Segments V, VI, VII, VIII)
//   +X = Patient LEFT  (Left Hepatic Lobe: Segments II, III, IVa, IVb)
//   +Y = Superior      (Diaphragmatic Dome, Suprahepatic IVC Confluence)
//   -Y = Inferior      (Visceral Surface, Porta Hepatis, Gallbladder Fossa)
//   +Z = Anterior      (Convex Anterior Surface, Falciform Notch, GB Fundus)
//   -Z = Posterior     (Retrohepatic IVC Sulcus, Caudate Lobe Segment I)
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
        if (ax >= ay && ax >= az) uvs.push(pz * 0.8, py * 0.8);
        else if (ay >= ax && ay >= az) uvs.push(px * 0.8, pz * 0.8);
        else uvs.push(px * 0.8, py * 0.8);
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
// Tapered Organic Vascular & Biliary Tree Sweeper (Watertight Rounded Caps)
// ============================================================================

interface VesselBranchSpec {
  pts: Array<[number, number, number]>;
  rStart: number;
  rEnd: number;
  tubularSegs?: number;
  radialSegs?: number;
  beadedAmp?: number;
  beadedFreq?: number;
}

function mergeGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const valid = geos.filter((g) => (g.getAttribute('position')?.count ?? 0) > 0);
  if (valid.length === 0) return new THREE.BufferGeometry();
  if (valid.length === 1) return valid[0];

  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];
  let hasColor = true;
  for (const g of valid) {
    if (!g.getAttribute('color')) hasColor = false;
  }
  const colAll: number[] = [];

  for (const raw of valid) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const c = hasColor ? g.getAttribute('color') : null;
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      else normAll.push(0, 1, 0);
      if (uv) uvAll.push(uv.getX(i), uv.getY(i));
      else uvAll.push(0, 0);
      if (c) colAll.push(c.getX(i), c.getY(i), c.getZ(i));
    }
    if (g !== raw) g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  if (hasColor && colAll.length === posAll.length) {
    out.setAttribute('color', new THREE.Float32BufferAttribute(colAll, 3));
  }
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
    if (spec.beadedAmp && spec.beadedFreq) {
      r *= 1 + spec.beadedAmp * Math.sin(u * Math.PI * spec.beadedFreq);
    }

    for (let j = 0; j <= radSegs; j++) {
      const v = (j / radSegs) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);
      nrm.set(
        cosV * N.x + sinV * B.x,
        cosV * N.y + sinV * B.y,
        cosV * N.z + sinV * B.z
      ).normalize();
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

  // Verify outward winding using first quad normal vs radial normal
  const pA = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const pB = new THREE.Vector3(positions[ringStride * 3], positions[ringStride * 3 + 1], positions[ringStride * 3 + 2]);
  const pD = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const triN = new THREE.Vector3().subVectors(pD, pA).cross(new THREE.Vector3().subVectors(pB, pA));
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

  // Add smooth rounded spherical end-caps at start and end so bifurcations & tips are 100% seamless
  const startCap = new THREE.SphereGeometry(spec.rStart * scale * 1.02, 12, 10);
  startCap.translate(vectors[0].x, vectors[0].y, vectors[0].z);
  const endCap = new THREE.SphereGeometry(spec.rEnd * scale * 1.02, 10, 8);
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

function applyVertexGradient(
  geo: THREE.BufferGeometry,
  baseHex: string,
  accentHex: string,
  weightFn: (x: number, y: number, z: number) => number
): void {
  const pos = geo.getAttribute('position');
  if (!pos) return;
  const base = new THREE.Color(baseHex);
  const accent = new THREE.Color(accentHex);
  const tmp = new THREE.Color();
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const w = Math.max(0, Math.min(1, weightFn(pos.getX(i), pos.getY(i), pos.getZ(i))));
    tmp.copy(base).lerp(accent, w);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

// ============================================================================
// Module-Level Geometry Caches (Cloned on demand for instant switching)
// ============================================================================

const liverCapsuleCache = new Map<string, THREE.BufferGeometry>();
const portalTreeCache = new Map<string, THREE.BufferGeometry>();
const hepaticVeinCache = new Map<number, THREE.BufferGeometry>();
const gallbladderCache = new Map<number, THREE.BufferGeometry>();
const biliaryTreeCache = new Map<string, THREE.BufferGeometry>();

// ============================================================================
// 1. Translucent Glass-Rose Anatomical Couinaud Liver Capsule (Watertight SDF)
// ============================================================================

function buildSculptedLiverCapsule(scale = 1.0, hasCapsularRetraction = false): THREE.BufferGeometry {
  const cacheKey = `${scale.toFixed(3)}:${hasCapsularRetraction ? 'retract' : 'smooth'}`;
  const cached = liverCapsuleCache.get(cacheKey);
  if (cached) return cached.clone();

  const s = scale;
  const liverSdf: SdfFn = (x, y, z) => {
    // 1. Broad domed Right Hepatic Lobe (Segments VII & VIII superiorly, V & VI inferiorly)
    const dRightDome = sdEllipsoid(
      x, y, z,
      -0.66 * s, 0.24 * s, -0.02 * s,
      1.04 * s, 0.88 * s, 0.78 * s
    );
    // Inferior right lateral tip extending down to Segment VI / V
    const dRightInferior = sdEllipsoid(
      x, y, z,
      -1.06 * s, -0.44 * s, -0.06 * s,
      0.58 * s, 0.64 * s, 0.56 * s
    );
    // Right anterior convex contour (Segments V / VIII)
    const dRightAnterior = sdEllipsoid(
      x, y, z,
      -0.56 * s, 0.04 * s, 0.28 * s,
      0.78 * s, 0.68 * s, 0.52 * s
    );

    // 2. Central Segment IV bridge (IVa superior + IVb quadrate medial lobe)
    const dSegIV = sdEllipsoid(
      x, y, z,
      0.10 * s, 0.28 * s, 0.12 * s,
      0.66 * s, 0.62 * s, 0.56 * s
    );

    // 3. Gracefully tapering Left Lateral Section (Segments II & III)
    // Flatten subtly in Z so the left lobe tapers into an authentic anatomical wedge
    const dLeftWedge = sdTaperedCapsule(
      x, y, z * 1.24,
      0.28 * s, 0.36 * s, 0.08 * s,
      1.38 * s, 0.44 * s, 0.06 * s,
      0.48 * s, 0.14 * s
    ) / 1.12;
    const dLeftAntEdge = sdEllipsoid(
      x, y, z,
      0.78 * s, 0.22 * s, 0.22 * s,
      0.56 * s, 0.34 * s, 0.34 * s
    );

    // 4. Posterior Caudate Lobe (Segment I) hugging directly anterior-left of retrohepatic IVC
    const dCaudate = sdEllipsoid(
      x, y, z,
      0.06 * s, 0.10 * s, -0.58 * s,
      0.32 * s, 0.40 * s, 0.24 * s
    );

    let d = smin(dRightDome, dRightInferior, 0.24 * s);
    d = smin(d, dRightAnterior, 0.20 * s);
    d = smin(d, dSegIV, 0.22 * s);
    d = smin(d, dLeftWedge, 0.20 * s);
    d = smin(d, dLeftAntEdge, 0.18 * s);
    d = smin(d, dCaudate, 0.12 * s);

    // 5. Carve authentic Oblique Concave Inferior Visceral Surface (slopes up from right tip to left tip)
    // Plane equation: normal pointing inferior-posterior-left -> trims excess underbelly cleanly
    const obliqueVisceral = (-0.42 * x - 0.88 * y - 0.22 * z) - 0.56 * s;
    d = smax(d, obliqueVisceral, 0.16 * s);

    // Soft inferior visceral concave impressions (right renal posteriorly, gastric left-posteriorly)
    const dRenalImp = sdEllipsoid(x, y, z, -0.84 * s, -0.88 * s, -0.48 * s, 0.62 * s, 0.46 * s, 0.46 * s);
    const dGastricImp = sdEllipsoid(x, y, z, 0.86 * s, -0.44 * s, -0.44 * s, 0.72 * s, 0.52 * s, 0.54 * s);
    d = smax(d, -dRenalImp, 0.14 * s);
    d = smax(d, -dGastricImp, 0.14 * s);

    // 6. Carve Falciform / Umbilical Fissure Notch anteriorly between Seg IVb and Seg III
    const dFalciformNotch = sdTaperedCapsule(
      x, y, z,
      0.36 * s, -0.58 * s, 0.58 * s,
      0.34 * s, 0.28 * s, 0.64 * s,
      0.14 * s, 0.08 * s
    );
    d = smax(d, -dFalciformNotch, 0.08 * s);

    // 7. Carve Inferior Gallbladder Fossa along Cantlie's line
    const dGbFossa = sdTaperedCapsule(
      x, y, z,
      -0.34 * s, -0.74 * s, 0.52 * s,
      -0.18 * s, -0.36 * s, 0.08 * s,
      0.21 * s, 0.14 * s
    );
    d = smax(d, -dGbFossa, 0.07 * s);

    // 8. Carve Posterior Retrohepatic IVC Groove so the IVC nests cleanly into the bare area
    const dIvcGroove = sdTaperedCapsule(
      x, y, z,
      -0.16 * s, -0.92 * s, -0.68 * s,
      -0.14 * s, 1.02 * s, -0.60 * s,
      0.19 * s, 0.19 * s
    );
    d = smax(d, -dIvcGroove, 0.06 * s);

    // 9. Carve Porta Hepatis hilar recess inferior-centrally
    const dPorta = sdEllipsoid(x, y, z, -0.06 * s, -0.44 * s, -0.10 * s, 0.28 * s, 0.24 * s, 0.24 * s);
    d = smax(d, -dPorta, 0.07 * s);

    // 10. Classic LR-M Cholangiocarcinoma Overlying Hepatic Capsular Retraction Dimple!
    if (hasCapsularRetraction) {
      const dRetract = sdEllipsoid(
        x, y, z,
        -1.36 * s, 0.54 * s, 0.40 * s,
        0.34 * s, 0.28 * s, 0.30 * s
      );
      d = smax(d, -dRetract, 0.10 * s);
    }

    return d;
  };

  const geo = extractSurfaceNets(
    liverSdf,
    [-1.85 * s, -1.24 * s, -1.04 * s],
    [1.68 * s, 1.32 * s, 1.02 * s],
    60,
    48,
    44
  );
  liverCapsuleCache.set(cacheKey, geo);
  return geo.clone();
}

/** Subtle translucent falciform ligament fin seated in the anterior umbilical notch (Seg IV vs Seg II/III). */
function buildFalciformLigamentFin(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const finSdf: SdfFn = (x, y, z) =>
    sdEllipsoid(x, y, z, 0.35 * s, 0.08 * s, 0.56 * s, 0.032 * s, 0.42 * s, 0.18 * s);
  return extractSurfaceNets(
    finSdf,
    [0.24 * s, -0.42 * s, 0.32 * s],
    [0.46 * s, 0.58 * s, 0.80 * s],
    14,
    24,
    16
  );
}

// ============================================================================
// 2. Internal Portal Venous Tree (Horizontal Couinaud Landmark Plane)
// ============================================================================

function buildPortalVenousTree(scale = 1.0, expandedForTiv = false): THREE.BufferGeometry {
  const cacheKey = `${scale.toFixed(3)}:${expandedForTiv ? 'tiv-expanded' : 'patent'}`;
  const cached = portalTreeCache.get(cacheKey);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [];

  if (!expandedForTiv) {
    // Main Portal Vein -> Porta Hepatis Bifurcation
    branches.push({
      pts: [
        [0.18, -1.14, -0.22],
        [0.08, -0.78, -0.17],
        [-0.04, -0.44, -0.12],
        [-0.12, -0.16, -0.08],
      ],
      rStart: 0.118,
      rEnd: 0.110,
      tubularSegs: 20,
      radialSegs: 16,
    });
    // Right Portal Vein trunk (horizontal Couinaud divider)
    branches.push({
      pts: [
        [-0.12, -0.16, -0.08],
        [-0.36, -0.10, -0.07],
        [-0.58, -0.06, -0.06],
      ],
      rStart: 0.098,
      rEnd: 0.088,
      tubularSegs: 14,
      radialSegs: 14,
    });
  }

  // Right Anterior Portal Branch -> Seg VIII (superior) & Seg V (inferior)
  branches.push(
    {
      pts: [
        [-0.56, -0.06, -0.06],
        [-0.72, -0.01, 0.12],
        [-0.84, 0.04, 0.24],
      ],
      rStart: 0.076,
      rEnd: 0.062,
    },
    // Seg VIII ascending superior-anterior pedicle
    {
      pts: [
        [-0.82, 0.04, 0.22],
        [-0.84, 0.34, 0.26],
        [-0.76, 0.64, 0.22],
      ],
      rStart: 0.056,
      rEnd: 0.030,
    },
    {
      pts: [
        [-0.82, 0.26, 0.25],
        [-0.58, 0.56, 0.30],
        [-0.44, 0.76, 0.20],
      ],
      rStart: 0.042,
      rEnd: 0.024,
    },
    // Seg V descending inferior-anterior pedicle
    {
      pts: [
        [-0.82, 0.02, 0.22],
        [-0.82, -0.28, 0.30],
        [-0.74, -0.58, 0.28],
      ],
      rStart: 0.054,
      rEnd: 0.028,
    },
    // Right Posterior Portal Branch -> Seg VII (superior) & Seg VI (inferior)
    {
      pts: [
        [-0.56, -0.06, -0.06],
        [-0.82, -0.08, -0.18],
        [-1.06, -0.08, -0.26],
      ],
      rStart: 0.076,
      rEnd: 0.060,
    },
    // Seg VII ascending superior-posterior pedicle
    {
      pts: [
        [-1.04, -0.07, -0.26],
        [-1.16, 0.24, -0.32],
        [-1.14, 0.58, -0.26],
      ],
      rStart: 0.054,
      rEnd: 0.028,
    },
    {
      pts: [
        [-1.12, 0.22, -0.30],
        [-1.36, 0.36, -0.14],
      ],
      rStart: 0.038,
      rEnd: 0.022,
    },
    // Seg VI descending inferior-posterior pedicle
    {
      pts: [
        [-1.04, -0.08, -0.26],
        [-1.18, -0.38, -0.22],
        [-1.16, -0.72, -0.14],
      ],
      rStart: 0.056,
      rEnd: 0.028,
    },
    // Left Portal Vein horizontal trunk -> Umbilical portion (Rex recess)
    {
      pts: [
        [-0.12, -0.16, -0.08],
        [0.14, -0.09, -0.02],
        [0.36, -0.04, 0.12],
        [0.44, -0.03, 0.28],
      ],
      rStart: 0.086,
      rEnd: 0.068,
      tubularSegs: 18,
    },
    // Seg IVa (superior medial left)
    {
      pts: [
        [0.36, -0.03, 0.18],
        [0.24, 0.24, 0.26],
        [0.12, 0.54, 0.24],
      ],
      rStart: 0.048,
      rEnd: 0.024,
    },
    // Seg IVb (inferior medial left / quadrate)
    {
      pts: [
        [0.42, -0.04, 0.26],
        [0.26, -0.18, 0.34],
        [0.10, -0.34, 0.38],
      ],
      rStart: 0.046,
      rEnd: 0.024,
    },
    // Seg II (superior left lateral)
    {
      pts: [
        [0.36, -0.04, 0.12],
        [0.72, 0.24, 0.04],
        [1.14, 0.44, 0.00],
      ],
      rStart: 0.056,
      rEnd: 0.024,
    },
    // Seg III (inferior-anterior left lateral)
    {
      pts: [
        [0.44, -0.03, 0.28],
        [0.72, 0.06, 0.30],
        [0.98, 0.22, 0.22],
      ],
      rStart: 0.052,
      rEnd: 0.024,
    },
    // Seg I (Caudate posterior twig)
    {
      pts: [
        [-0.04, -0.12, -0.08],
        [0.04, 0.04, -0.32],
        [0.08, 0.14, -0.48],
      ],
      rStart: 0.036,
      rEnd: 0.020,
    }
  );

  const geo = buildVesselTree(branches, scale);
  portalTreeCache.set(cacheKey, geo);
  return geo.clone();
}

/**
 * Translucent expanded/distended Right + Main Portal Vein sleeve for LR-TIV so
 * users SEE STRAIGHT INSIDE the expanded portal lumen around the solid tumor cast!
 */
function buildExpandedPortalSleeveForTiv(scale = 1.0): THREE.BufferGeometry {
  const branches: VesselBranchSpec[] = [
    // Distended Main Portal Vein -> Bifurcation (1.55x dilated lumen!)
    {
      pts: [
        [0.18, -1.14, -0.22],
        [0.08, -0.78, -0.17],
        [-0.04, -0.44, -0.12],
        [-0.12, -0.16, -0.08],
      ],
      rStart: 0.148,
      rEnd: 0.176,
      tubularSegs: 20,
      radialSegs: 18,
    },
    // Markedly expanded Right Portal Vein trunk directly invaded by parenchymal HCC
    {
      pts: [
        [-0.12, -0.16, -0.08],
        [-0.36, -0.10, -0.07],
        [-0.64, -0.04, -0.04],
      ],
      rStart: 0.172,
      rEnd: 0.156,
      tubularSegs: 16,
      radialSegs: 18,
    },
  ];
  return buildVesselTree(branches, scale);
}

// ============================================================================
// 3. Three Hepatic Veins (RHV, MHV/Cantlie, LHV) + Retrohepatic IVC
// ============================================================================

function buildHepaticVeinsAndIvc(scale = 1.0): THREE.BufferGeometry {
  const cached = hepaticVeinCache.get(scale);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [
    // Retrohepatic Inferior Vena Cava (IVC) hugging the posterior bare area groove
    {
      pts: [
        [-0.17, -1.10, -0.64],
        [-0.16, -0.35, -0.60],
        [-0.15, 0.42, -0.56],
        [-0.14, 1.18, -0.52],
      ],
      rStart: 0.158,
      rEnd: 0.172,
      tubularSegs: 24,
      radialSegs: 18,
    },
    // Right Hepatic Vein (RHV) — divides Right Anterior (V/VIII) from Right Posterior (VI/VII)
    {
      pts: [
        [-0.18, 0.84, -0.50],
        [-0.58, 0.64, -0.34],
        [-1.02, 0.34, -0.18],
        [-1.36, -0.08, -0.14],
      ],
      rStart: 0.098,
      rEnd: 0.036,
      tubularSegs: 20,
    },
    {
      pts: [
        [-0.86, 0.46, -0.24],
        [-1.24, 0.56, -0.26],
      ],
      rStart: 0.054,
      rEnd: 0.026,
    },
    {
      pts: [
        [-1.06, 0.30, -0.18],
        [-1.28, -0.44, -0.20],
      ],
      rStart: 0.048,
      rEnd: 0.024,
    },
    // Middle Hepatic Vein (MHV) — defines CANTLIE'S LINE (Right vs Left Hemiliver!)
    {
      pts: [
        [-0.12, 0.86, -0.48],
        [-0.16, 0.58, -0.12],
        [-0.22, 0.24, 0.24],
        [-0.28, -0.14, 0.46],
      ],
      rStart: 0.092,
      rEnd: 0.034,
      tubularSegs: 20,
    },
    {
      pts: [
        [-0.18, 0.42, 0.08],
        [-0.50, 0.26, 0.38],
      ],
      rStart: 0.048,
      rEnd: 0.024,
    },
    {
      pts: [
        [-0.20, 0.36, 0.14],
        [0.06, 0.18, 0.38],
      ],
      rStart: 0.044,
      rEnd: 0.024,
    },
    // Left Hepatic Vein (LHV) — divides Left Medial (IV) from Left Lateral (II/III)
    {
      pts: [
        [-0.08, 0.86, -0.46],
        [0.24, 0.72, -0.18],
        [0.64, 0.54, 0.04],
        [1.10, 0.44, 0.06],
      ],
      rStart: 0.088,
      rEnd: 0.030,
      tubularSegs: 18,
    },
    {
      pts: [
        [0.44, 0.62, -0.06],
        [0.76, 0.34, 0.24],
      ],
      rStart: 0.046,
      rEnd: 0.024,
    },
  ];

  const geo = buildVesselTree(branches, scale);
  hepaticVeinCache.set(scale, geo);
  return geo.clone();
}

// ============================================================================
// 4. Pear-Shaped Gallbladder & Extrahepatic / Intrahepatic Biliary Tree
// ============================================================================

function buildSculptedGallbladder(scale = 1.0): THREE.BufferGeometry {
  const cached = gallbladderCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const gbSdf: SdfFn = (x, y, z) => {
    // Pear-shaped gallbladder nestled in Cantlie's inferior fossa (fundus anterior-inferior -> neck posterior-superior)
    const dBody = sdTaperedCapsule(
      x, y, z,
      -0.36 * s, -0.78 * s, 0.54 * s,
      -0.21 * s, -0.42 * s, 0.14 * s,
      0.165 * s, 0.072 * s
    );
    const dFundus = sdSphere(x, y, z, -0.38 * s, -0.80 * s, 0.57 * s, 0.172 * s);
    const dHartmann = sdSphere(x, y, z, -0.24 * s, -0.49 * s, 0.22 * s, 0.105 * s);
    let d = smin(dBody, dFundus, 0.06 * s);
    d = smin(d, dHartmann, 0.05 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    gbSdf,
    [-0.64 * s, -1.06 * s, -0.02 * s],
    [-0.04 * s, -0.24 * s, 0.84 * s],
    28,
    30,
    30
  );
  gallbladderCache.set(scale, geo);
  return geo.clone();
}

function buildBiliaryTree(scale = 1.0): THREE.BufferGeometry {
  const cacheKey = `${scale.toFixed(3)}:normal`;
  const cached = biliaryTreeCache.get(cacheKey);
  if (cached) return cached.clone();

  const branches: VesselBranchSpec[] = [
    // Common Bile Duct / Common Hepatic Duct (courses anterior to Main Portal Vein!)
    {
      pts: [
        [0.09, -1.08, -0.05],
        [0.02, -0.74, -0.01],
        [-0.05, -0.42, 0.02],
        [-0.10, -0.06, 0.04],
      ],
      rStart: 0.036,
      rEnd: 0.034,
      tubularSegs: 18,
      radialSegs: 12,
    },
    // Spiral Cystic Duct bridging Gallbladder Neck to CHD
    {
      pts: [
        [-0.21, -0.42, 0.14],
        [-0.14, -0.40, 0.08],
        [-0.11, -0.48, 0.05],
        [-0.04, -0.52, 0.01],
      ],
      rStart: 0.032,
      rEnd: 0.026,
      tubularSegs: 14,
      radialSegs: 10,
    },
    // Right Hepatic Duct -> Anterior & Posterior intrahepatic radicles
    {
      pts: [
        [-0.10, -0.06, 0.04],
        [-0.36, 0.02, 0.06],
        [-0.62, 0.08, 0.08],
      ],
      rStart: 0.030,
      rEnd: 0.024,
    },
    {
      pts: [
        [-0.60, 0.08, 0.08],
        [-0.78, 0.36, 0.28],
        [-0.76, 0.64, 0.28],
      ],
      rStart: 0.022,
      rEnd: 0.014,
    },
    {
      pts: [
        [-0.60, 0.08, 0.08],
        [-0.98, 0.14, -0.14],
        [-1.16, 0.42, -0.18],
      ],
      rStart: 0.022,
      rEnd: 0.014,
    },
    {
      pts: [
        [-0.60, 0.08, 0.08],
        [-0.86, -0.34, 0.18],
      ],
      rStart: 0.020,
      rEnd: 0.014,
    },
    // Left Hepatic Duct -> Seg IV & II/III radicles
    {
      pts: [
        [-0.10, -0.06, 0.04],
        [0.18, 0.03, 0.10],
        [0.44, 0.10, 0.24],
      ],
      rStart: 0.028,
      rEnd: 0.022,
    },
    {
      pts: [
        [0.40, 0.08, 0.20],
        [0.84, 0.34, 0.12],
      ],
      rStart: 0.020,
      rEnd: 0.013,
    },
    {
      pts: [
        [0.34, 0.06, 0.16],
        [0.16, 0.42, 0.30],
      ],
      rStart: 0.019,
      rEnd: 0.013,
    },
  ];

  const geo = buildVesselTree(branches, scale);
  biliaryTreeCache.set(cacheKey, geo);
  return geo.clone();
}

/**
 * Upstream peripheral intrahepatic biliary ductal dilation radiating distal to
 * an obstructing LR-M Intrahepatic Cholangiocarcinoma in Segment VIII/VII!
 */
function buildDilatedUpstreamBileDucts(scale = 1.0): THREE.BufferGeometry {
  const branches: VesselBranchSpec[] = [
    // Obstructed peripheral Seg VIII/VII biliary radicles beaded & dilated (2.5x normal caliber!)
    {
      pts: [
        [-0.92, 0.34, 0.18],
        [-1.08, 0.56, 0.10],
        [-1.24, 0.72, -0.04],
        [-1.36, 0.76, -0.18],
      ],
      rStart: 0.044,
      rEnd: 0.034,
      tubularSegs: 20,
      radialSegs: 12,
      beadedAmp: 0.24,
      beadedFreq: 7,
    },
    {
      pts: [
        [-1.04, 0.44, 0.16],
        [-1.26, 0.34, 0.02],
        [-1.44, 0.22, -0.12],
      ],
      rStart: 0.042,
      rEnd: 0.030,
      tubularSegs: 18,
      radialSegs: 12,
      beadedAmp: 0.22,
      beadedFreq: 6,
    },
    {
      pts: [
        [-0.98, 0.46, 0.20],
        [-0.92, 0.74, 0.16],
        [-0.86, 0.90, 0.04],
      ],
      rStart: 0.038,
      rEnd: 0.028,
      tubularSegs: 16,
      radialSegs: 12,
      beadedAmp: 0.22,
      beadedFreq: 5,
    },
  ];
  return buildVesselTree(branches, scale);
}

// ============================================================================
// 5. Focal LI-RADS v2018 & Benign Hepatic Lesion Sculptors
// ============================================================================

/**
 * Hemangioma (Segment VII/VIII subcapsular):
 * - Smooth ovoid T2-"lightbulb" cavernous venous lake center
 * - 7 discontinuous peripheral nodular arterial blood-pool puddles ringing the rim
 */
function buildHemangiomaParts(scale = 1.0): {
  coreGeo: THREE.BufferGeometry;
  nodulesGeo: THREE.BufferGeometry;
} {
  const s = scale;
  const cx = -1.12 * s;
  const cy = 0.42 * s;
  const cz = -0.08 * s;

  const coreSdf: SdfFn = (x, y, z) =>
    sdEllipsoid(x, y, z, cx, cy, cz, 0.25 * s, 0.22 * s, 0.23 * s);
  const coreGeo = extractSurfaceNets(
    coreSdf,
    [cx - 0.34 * s, cy - 0.30 * s, cz - 0.32 * s],
    [cx + 0.34 * s, cy + 0.30 * s, cz + 0.32 * s],
    26,
    24,
    24
  );

  // Discontinuous peripheral nodular globular puddles matching aortic blood pool!
  const puddleOffsets: Array<[number, number, number, number]> = [
    [-0.22, 0.12, 0.14, 0.088],
    [0.14, 0.18, 0.15, 0.084],
    [0.23, -0.04, 0.13, 0.082],
    [0.02, -0.19, 0.16, 0.090],
    [-0.20, -0.14, 0.12, 0.080],
    [-0.18, 0.14, -0.16, 0.084],
    [0.18, -0.12, -0.16, 0.082],
    [0.04, 0.20, -0.14, 0.078],
  ];

  const nodulePieces: THREE.BufferGeometry[] = [];
  for (const [ox, oy, oz, rad] of puddleOffsets) {
    const g = new THREE.SphereGeometry(rad * s, 14, 12);
    // Slightly flatten radially into plump globular peripheral puddles hugging the rim
    g.scale(1.12, 0.96, 1.06);
    g.translate(cx + ox * s, cy + oy * s, cz + oz * s);
    nodulePieces.push(g);
  }
  const nodulesGeo = mergeGeos(nodulePieces);
  for (const g of nodulePieces) g.dispose();

  return { coreGeo, nodulesGeo };
}

/**
 * Focal Nodular Hyperplasia (FNH, Segment IVa/II):
 * - Lobulated HBP-retaining hepatocyte body split into posterior bed + anterior lift-out cap
 * - Crisp central stellate T2-bright fibrous scar
 * - Spoke-wheel central feeding hepatic artery radiating from the scar center
 */
function buildFnhParts(scale = 1.0): {
  posteriorBed: THREE.BufferGeometry;
  anteriorCap: THREE.BufferGeometry;
  stellateScar: THREE.BufferGeometry;
  spokeWheelArtery: THREE.BufferGeometry;
} {
  const s = scale;
  const cx = 0.42 * s;
  const cy = 0.34 * s;
  const cz = 0.24 * s;

  const baseLobule = (x: number, y: number, z: number) => {
    const lx = x - cx;
    const ly = y - cy;
    const lz = z - cz;
    const ang = Math.atan2(ly, lx);
    const lobulation = 0.022 * s * Math.cos(ang * 5) * Math.cos(lz * 6);
    return sdEllipsoid(x, y, z, cx, cy, cz, 0.28 * s, 0.25 * s, 0.24 * s) + lobulation;
  };

  // Hollow central pocket slightly so the stellate scar shines cleanly when cap lifts open!
  const scarPocket = (x: number, y: number, z: number) =>
    sdSphere(x, y, z, cx, cy, cz + 0.02 * s, 0.14 * s);

  const bedSdf: SdfFn = (x, y, z) => {
    const body = smax(baseLobule(x, y, z), z - (cz + 0.02 * s), 0.025 * s);
    return smax(body, -scarPocket(x, y, z), 0.02 * s);
  };
  const capSdf: SdfFn = (x, y, z) => {
    const body = smax(baseLobule(x, y, z), (cz + 0.02 * s) - z, 0.025 * s);
    return smax(body, -scarPocket(x, y, z), 0.02 * s);
  };

  const minB: [number, number, number] = [cx - 0.36 * s, cy - 0.34 * s, cz - 0.32 * s];
  const maxB: [number, number, number] = [cx + 0.36 * s, cy + 0.34 * s, cz + 0.32 * s];

  const posteriorBed = extractSurfaceNets(bedSdf, minB, maxB, 28, 26, 26);
  const anteriorCap = extractSurfaceNets(capSdf, minB, maxB, 28, 26, 26);

  // Crisp 6-ray Central Stellate Fibrous Scar
  const scarSdf: SdfFn = (x, y, z) => {
    let d = sdSphere(x, y, z, cx, cy, cz + 0.02 * s, 0.074 * s);
    const rays: Array<[number, number, number]> = [
      [0.21, 0.04, 0.03],
      [-0.20, 0.06, 0.03],
      [0.06, 0.20, 0.02],
      [-0.08, -0.19, 0.02],
      [0.15, -0.15, 0.03],
      [-0.15, 0.16, 0.02],
    ];
    for (const [rx, ry, rz] of rays) {
      const seg = sdTaperedCapsule(
        x, y, z,
        cx, cy, cz + 0.02 * s,
        cx + rx * s, cy + ry * s, cz + rz * s,
        0.048 * s, 0.024 * s
      );
      d = smin(d, seg, 0.024 * s);
    }
    return d;
  };
  const stellateScar = extractSurfaceNets(
    scarSdf,
    [cx - 0.28 * s, cy - 0.28 * s, cz - 0.16 * s],
    [cx + 0.28 * s, cy + 0.28 * s, cz + 0.22 * s],
    34,
    34,
    24
  );

  // Spoke-wheel central hepatic feeding artery entering the stellate scar and radiating outward
  const arteryBranches: VesselBranchSpec[] = [
    {
      pts: [
        [-0.06, -0.22, 0.06],
        [0.16, 0.04, 0.16],
        [0.34, 0.24, 0.22],
        [0.42, 0.34, 0.26],
      ],
      rStart: 0.024,
      rEnd: 0.018,
    },
    { pts: [[0.42, 0.34, 0.26], [0.60, 0.38, 0.29]], rStart: 0.016, rEnd: 0.009 },
    { pts: [[0.42, 0.34, 0.26], [0.24, 0.40, 0.29]], rStart: 0.016, rEnd: 0.009 },
    { pts: [[0.42, 0.34, 0.26], [0.46, 0.52, 0.27]], rStart: 0.016, rEnd: 0.009 },
    { pts: [[0.42, 0.34, 0.26], [0.34, 0.17, 0.28]], rStart: 0.016, rEnd: 0.009 },
    { pts: [[0.42, 0.34, 0.26], [0.55, 0.21, 0.28]], rStart: 0.016, rEnd: 0.009 },
  ];
  const spokeWheelArtery = buildVesselTree(arteryBranches, scale);

  return { posteriorBed, anteriorCap, stellateScar, spokeWheelArtery };
}

/**
 * Hepatic Adenoma (Segment VI, > 5 cm subcapsular, rupture risk):
 * - Well-circumscribed hepatocyte mass with NO central scar
 * - Golden intracellular lipid/steatosis lobule + crimson subacute hemorrhage pocket lifting out
 */
function buildAdenomaParts(scale = 1.0): {
  massBed: THREE.BufferGeometry;
  fatHemorrhageWedge: THREE.BufferGeometry;
  hemorrhageCore: THREE.BufferGeometry;
} {
  const s = scale;
  const cx = -1.08 * s;
  const cy = -0.44 * s;
  const cz = 0.06 * s;

  const massSdf = (x: number, y: number, z: number) =>
    sdEllipsoid(x, y, z, cx, cy, cz, 0.33 * s, 0.30 * s, 0.29 * s);

  const cutPlane = (x: number, _y: number, z: number) =>
    (z - (cz + 0.03 * s)) * 0.78 + ((cx - 0.02 * s) - x) * 0.62;

  const bedSdf: SdfFn = (x, y, z) => smax(massSdf(x, y, z), cutPlane(x, y, z), 0.028 * s);
  const wedgeSdf: SdfFn = (x, y, z) => smax(massSdf(x, y, z), -cutPlane(x, y, z), 0.028 * s);

  const minB: [number, number, number] = [cx - 0.42 * s, cy - 0.38 * s, cz - 0.38 * s];
  const maxB: [number, number, number] = [cx + 0.42 * s, cy + 0.38 * s, cz + 0.38 * s];

  const massBed = extractSurfaceNets(bedSdf, minB, maxB, 30, 28, 28);
  const fatHemorrhageWedge = extractSurfaceNets(wedgeSdf, minB, maxB, 30, 28, 28);

  // Subacute intralesional hemorrhage pool nestled at the inferior subcapsular margin
  const hemSdf: SdfFn = (x, y, z) => {
    const h1 = sdEllipsoid(x, y, z, cx - 0.04 * s, cy - 0.08 * s, cz + 0.06 * s, 0.16 * s, 0.13 * s, 0.14 * s);
    const h2 = sdSphere(x, y, z, cx - 0.12 * s, cy - 0.14 * s, cz + 0.12 * s, 0.10 * s);
    return smin(h1, h2, 0.04 * s);
  };
  const hemorrhageCore = extractSurfaceNets(
    hemSdf,
    [cx - 0.30 * s, cy - 0.30 * s, cz - 0.16 * s],
    [cx + 0.22 * s, cy + 0.14 * s, cz + 0.30 * s],
    24,
    24,
    24
  );

  // Subtle lipid-steatotic warmth painted onto the host adenoma bed
  applyVertexGradient(massBed, '#c96f5b', '#e6b84c', (x, y, z) => {
    const d = Math.hypot(x - (cx + 0.08 * s), y - (cy + 0.08 * s), z - (cz + 0.04 * s));
    return Math.max(0, 1 - d / (0.28 * s)) * 0.72;
  });

  return { massBed, fatHemorrhageWedge, hemorrhageCore };
}

/**
 * Classic LI-RADS 5 Hepatocellular Carcinoma (LR-5, >= 20 mm, Segment VIII):
 * - Vivid non-rim APHE mosaic arterial HCC core
 * - Crisp enhancing fibrous capsule rim split cleanly into posterior cradle + anterior lift-out dome!
 * - Unpaired neo-arterial hepatic feeder supplying the arterial hyperenhancement
 */
function buildLr5HccParts(scale = 1.0): {
  hccCore: THREE.BufferGeometry;
  capsulePosterior: THREE.BufferGeometry;
  capsuleAnteriorLift: THREE.BufferGeometry;
  neoArtery: THREE.BufferGeometry;
} {
  const s = scale;
  const cx = -0.74 * s;
  const cy = 0.44 * s;
  const cz = 0.24 * s;
  const rCore = 0.265 * s;

  // Mosaic nodule-in-nodule arterial hyperenhancing core
  const coreSdf: SdfFn = (x, y, z) => {
    const lx = (x - cx) / s;
    const ly = (y - cy) / s;
    const lz = (z - cz) / s;
    const mosaicRipple = 0.012 * s * (Math.sin(lx * 18) * Math.cos(ly * 18) + Math.sin(lz * 16));
    return sdEllipsoid(x, y, z, cx, cy, cz, rCore * 1.05, rCore * 0.96, rCore * 0.98) + mosaicRipple;
  };
  const minB: [number, number, number] = [cx - 0.40 * s, cy - 0.38 * s, cz - 0.38 * s];
  const maxB: [number, number, number] = [cx + 0.40 * s, cy + 0.38 * s, cz + 0.38 * s];

  const hccCore = extractSurfaceNets(coreSdf, minB, maxB, 32, 30, 30);
  // Paint subtle mosaic internal nodule-in-nodule contrast onto the arterial HCC core
  applyVertexGradient(hccCore, '#d8384a', '#f28b50', (x, y, z) => {
    const wave = 0.5 + 0.5 * Math.sin((x - cx) * 14 + (y - cy) * 11) * Math.cos((z - cz) * 13);
    return wave * 0.42;
  });

  // Sleek Conformal Enhancing Fibrous Capsule Rim (rInner=0.270 -> rOuter=0.308)
  const shellSdf = (x: number, y: number, z: number) => {
    const outer = sdEllipsoid(x, y, z, cx, cy, cz, 0.308 * s, 0.288 * s, 0.292 * s);
    const inner = sdEllipsoid(x, y, z, cx, cy, cz, 0.270 * s, 0.252 * s, 0.256 * s);
    return Math.max(outer, -inner);
  };
  const splitPlane = (x: number, y: number, z: number) =>
    (z - (cz + 0.08 * s)) * 0.90 + ((cx - 0.02 * s) - x) * 0.32 + (y - cy) * 0.24;

  const capsulePosterior = extractSurfaceNets(
    (x, y, z) => smax(shellSdf(x, y, z), splitPlane(x, y, z), 0.014 * s),
    minB,
    maxB,
    44,
    42,
    42
  );
  const capsuleAnteriorLift = extractSurfaceNets(
    (x, y, z) => smax(shellSdf(x, y, z), -splitPlane(x, y, z), 0.014 * s),
    minB,
    maxB,
    44,
    42,
    42
  );

  // Unpaired hepatic neo-arterial feeder driving non-rim APHE
  const neoArtery = buildVesselTree(
    [
      {
        pts: [
          [-0.08, -0.34, 0.06],
          [-0.32, -0.08, 0.14],
          [-0.54, 0.18, 0.20],
          [-0.68, 0.34, 0.22],
        ],
        rStart: 0.028,
        rEnd: 0.020,
      },
      {
        pts: [
          [-0.56, 0.20, 0.20],
          [-0.86, 0.34, 0.32],
        ],
        rStart: 0.018,
        rEnd: 0.011,
      },
    ],
    scale
  );

  return { hccCore, capsulePosterior, capsuleAnteriorLift, neoArtery };
}

/**
 * Intrahepatic Mass-Forming Cholangiocarcinoma (LR-M):
 * - Targetoid peripheral rim APHE shell (split so anterior crescent lifts out!)
 * - Dense central delayed-enhancing desmoplastic / fibrotic core
 * - Paired with overlying hepatic capsular retraction + upstream dilated biliary radicles!
 */
function buildLrMCholangioParts(scale = 1.0): {
  fibroticCore: THREE.BufferGeometry;
  rimPosterior: THREE.BufferGeometry;
  rimAnteriorLift: THREE.BufferGeometry;
} {
  const s = scale;
  const cx = -1.14 * s;
  const cy = 0.44 * s;
  const cz = 0.22 * s;

  const minB: [number, number, number] = [cx - 0.42 * s, cy - 0.38 * s, cz - 0.38 * s];
  const maxB: [number, number, number] = [cx + 0.42 * s, cy + 0.38 * s, cz + 0.38 * s];

  // Central desmoplastic fibrotic core (delayed central enhancement, T2-dark fibrous center)
  const coreSdf: SdfFn = (x, y, z) =>
    sdEllipsoid(x, y, z, cx, cy, cz, 0.21 * s, 0.185 * s, 0.19 * s);
  const fibroticCore = extractSurfaceNets(coreSdf, minB, maxB, 28, 26, 26);

  // Thick targetoid peripheral viable-tumor APHE rim (irregular lobulated perimeter!)
  const rimSdf = (x: number, y: number, z: number) => {
    const lx = (x - cx) / s;
    const ly = (y - cy) / s;
    const lz = (z - cz) / s;
    const lob = 0.022 * s * Math.sin(lx * 14 + ly * 12) * Math.cos(lz * 13);
    const outer = sdEllipsoid(x, y, z, cx, cy, cz, 0.315 * s, 0.285 * s, 0.28 * s) + lob;
    const inner = sdEllipsoid(x, y, z, cx, cy, cz, 0.222 * s, 0.198 * s, 0.20 * s);
    return Math.max(outer, -inner);
  };
  const splitPlane = (x: number, _y: number, z: number) =>
    (z - (cz + 0.02 * s)) * 0.85 + ((cx - 0.02 * s) - x) * 0.48;

  const rimPosterior = extractSurfaceNets(
    (x, y, z) => smax(rimSdf(x, y, z), splitPlane(x, y, z), 0.02 * s),
    minB,
    maxB,
    32,
    30,
    30
  );
  const rimAnteriorLift = extractSurfaceNets(
    (x, y, z) => smax(rimSdf(x, y, z), -splitPlane(x, y, z), 0.02 * s),
    minB,
    maxB,
    32,
    30,
    30
  );

  return { fibroticCore, rimPosterior, rimAnteriorLift };
}

/**
 * LI-RADS Tumor in Vein (LR-TIV):
 * - Infiltrative right-lobe parenchymal HCC contiguous with the Right Portal Vein
 * - Solid enhancing intravascular tumor cast expanding & packing the Right + Main Portal Vein
 *   (lifts anteroinferiorly out of the translucent expanded portal sleeve during Cut-Out!)
 */
function buildLrTivParts(scale = 1.0): {
  parenchymalMass: THREE.BufferGeometry;
  tumorInVeinCast: THREE.BufferGeometry;
} {
  const s = scale;
  // Infiltrative right-lobe parenchymal HCC mass in Seg V/VIII abutting the Right Portal Vein
  const cx = -0.88 * s;
  const cy = 0.06 * s;
  const cz = 0.12 * s;
  const massSdf: SdfFn = (x, y, z) => {
    const m1 = sdEllipsoid(x, y, z, cx, cy, cz, 0.34 * s, 0.30 * s, 0.28 * s);
    const m2 = sdEllipsoid(x, y, z, cx - 0.14 * s, cy + 0.18 * s, cz + 0.06 * s, 0.22 * s, 0.20 * s, 0.20 * s);
    const m3 = sdTaperedCapsule(
      x, y, z,
      cx + 0.12 * s, cy - 0.04 * s, cz - 0.04 * s,
      -0.54 * s, -0.06 * s, -0.06 * s,
      0.16 * s, 0.13 * s
    );
    return smin(smin(m1, m2, 0.10 * s), m3, 0.08 * s);
  };
  const parenchymalMass = extractSurfaceNets(
    massSdf,
    [-1.42 * s, -0.36 * s, -0.28 * s],
    [-0.36 * s, 0.56 * s, 0.52 * s],
    34,
    32,
    30
  );

  // Solid enhancing intravascular tumor cast distending Right Portal Vein & extending into Main Portal Vein!
  const tivCastBranches: VesselBranchSpec[] = [
    // Right Portal Vein main intravascular tumor cast (expanded & lobulated)
    {
      pts: [
        [-0.64, -0.04, -0.04],
        [-0.40, -0.09, -0.07],
        [-0.12, -0.16, -0.08],
        [-0.03, -0.44, -0.12],
        [0.06, -0.78, -0.17],
        [0.12, -0.96, -0.20],
      ],
      rStart: 0.132,
      rEnd: 0.112,
      tubularSegs: 24,
      radialSegs: 16,
      beadedAmp: 0.08,
      beadedFreq: 5,
    },
    // Proximal Right Anterior portal branch tumor tongue
    {
      pts: [
        [-0.58, -0.06, -0.05],
        [-0.72, -0.01, 0.10],
        [-0.82, 0.04, 0.18],
      ],
      rStart: 0.096,
      rEnd: 0.076,
      tubularSegs: 14,
    },
    // Proximal Right Posterior portal branch tumor tongue
    {
      pts: [
        [-0.58, -0.06, -0.05],
        [-0.82, -0.08, -0.17],
      ],
      rStart: 0.092,
      rEnd: 0.064,
      tubularSegs: 12,
    },
  ];
  const tumorInVeinCast = buildVesselTree(tivCastBranches, scale);
  // Paint subtle arterial "thread-and-streaks" neovascular golden highlights along the crimson tumor thrombus!
  applyVertexGradient(tumorInVeinCast, '#e03c4e', '#f4bd58', (x, y, z) => {
    const streak = 0.5 + 0.5 * Math.sin(x * 26 + y * 18 - z * 22);
    return streak > 0.72 ? (streak - 0.72) * 2.4 : 0;
  });

  return { parenchymalMass, tumorInVeinCast };
}

// ============================================================================
// Unified Scene-Descriptor Builder for All 7 Couinaud & LI-RADS v2018 Types
//   'primary'   = 'segments' (Translucent liver capsule + falciform + gallbladder/biliary)
//   'secondary' = 'vessels'  (Portal vein tree + 3 Hepatic veins/IVC + focal LI-RADS lesions)
//   Suggested mmPerUnit = 62.0
// ============================================================================

export function buildLiverPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;
  const specs: SculptedPartSpec[] = [];

  const isHemangioma = typeId === 'Hemangioma';
  const isFnh = typeId === 'FNH';
  const isAdenoma = typeId === 'Adenoma';
  const isLr5 = typeId === 'LR-5-HCC';
  const isLrM = typeId === 'LR-M-Cholangio';
  const isLrTiv = typeId === 'LR-TIV';

  // --------------------------------------------------------------------------
  // 1. PRIMARY GROUP ('segments'): Translucent Glass-Rose Liver Capsule,
  //    Falciform Landmark, Pear-Shaped Gallbladder & Biliary Tree
  // --------------------------------------------------------------------------
  specs.push({
    id: 'liver-capsule',
    label: isLrM
      ? 'Hepatic Capsule (Overlying Retraction)'
      : 'Couinaud Hepatic Capsule (Segments I–VIII)',
    corticalGeo: buildSculptedLiverCapsule(S, isLrM),
    cancellousGeo: null,
    colorHex: '#b86872',
    defaultColorHex: '#b86872',
    opacity: 0.22,
    explodePos: [0, 0.36, -0.22],
    pinSublabel: isLrM ? 'Capsular retraction dimple' : 'Translucent parenchymal shell',
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'falciform-ligament',
    label: 'Falciform Ligament (Seg IV / II–III Plane)',
    corticalGeo: buildFalciformLigamentFin(S),
    cancellousGeo: null,
    colorHex: '#d8c5a3',
    defaultColorHex: '#d8c5a3',
    opacity: 0.34,
    explodePos: [0.18, 0.24, 0.42],
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'gallbladder',
    label: 'Gallbladder (Cantlie Fossa)',
    corticalGeo: buildSculptedGallbladder(S),
    cancellousGeo: null,
    colorHex: '#5ca376',
    defaultColorHex: '#5ca376',
    explodePos: [-0.24, -0.52, 0.48],
    anatomicalGroup: 'primary',
  });

  specs.push({
    id: 'biliary-tree',
    label: 'Common & Intrahepatic Bile Ducts',
    corticalGeo: buildBiliaryTree(S),
    cancellousGeo: null,
    colorHex: '#6ba37c',
    defaultColorHex: '#6ba37c',
    explodePos: [0.08, -0.34, 0.32],
    anatomicalGroup: 'primary',
  });

  if (isLrM) {
    specs.push({
      id: 'dilated-upstream-ducts',
      label: 'Upstream Dilated Intrahepatic Bile Ducts',
      corticalGeo: buildDilatedUpstreamBileDucts(S),
      cancellousGeo: null,
      colorHex: '#64d490',
      defaultColorHex: '#64d490',
      displacedPos: [-0.14, 0.14, 0.16],
      displacedScale: [1.10, 1.10, 1.10],
      explodePos: [-0.52, 0.44, 0.22],
      pinSublabel: 'Peripheral ductal obstruction',
      isPathologyAccent: true,
      anatomicalGroup: 'primary',
    });
  }

  // --------------------------------------------------------------------------
  // 2. SECONDARY GROUP ('vessels'): Portal Vein Tree, 3 Hepatic Veins + IVC,
  //    and Focal LI-RADS v2018 / Benign Lesions with Cut-Out Architecture
  // --------------------------------------------------------------------------
  specs.push({
    id: 'portal-vein-tree',
    label: isLrTiv
      ? 'Distal Portal Venous Tree (Left & Peripheral Right)'
      : 'Portal Vein Tree (Horizontal Couinaud Plane)',
    corticalGeo: buildPortalVenousTree(S, isLrTiv),
    cancellousGeo: null,
    colorHex: '#4b88c7',
    defaultColorHex: '#4b88c7',
    explodePos: [0, -0.36, 0.16],
    anatomicalGroup: 'secondary',
  });

  if (isLrTiv) {
    specs.push({
      id: 'portal-vein-expanded-sleeve',
      label: 'Expanded Right & Main Portal Vein Lumen',
      corticalGeo: buildExpandedPortalSleeveForTiv(S),
      cancellousGeo: null,
      colorHex: '#5ca0e0',
      defaultColorHex: '#5ca0e0',
      opacity: 0.26,
      displacedScale: [1.08, 1.02, 1.08],
      explodePos: [-0.08, -0.36, 0.24],
      pinSublabel: 'Vein expansion > 1.5x caliber',
      anatomicalGroup: 'secondary',
    });
  }

  specs.push({
    id: 'hepatic-veins-ivc',
    label: '3 Hepatic Veins (RHV, MHV, LHV) & IVC',
    corticalGeo: buildHepaticVeinsAndIvc(S),
    cancellousGeo: null,
    colorHex: '#6c7eb8',
    defaultColorHex: '#6c7eb8',
    explodePos: [0, 0.44, -0.46],
    anatomicalGroup: 'secondary',
  });

  // --------------------------------------------------------------------------
  // 3. LESION-SPECIFIC 3D ARCHITECTURE & SURGICAL CUT-OUT LIFT-OUTS
  // --------------------------------------------------------------------------
  if (isHemangioma) {
    const { coreGeo, nodulesGeo } = buildHemangiomaParts(S);
    specs.push({
      id: 'hemangioma-core',
      label: 'Cavernous Hemangioma Core (Seg VII/VIII)',
      corticalGeo: coreGeo,
      cancellousGeo: null,
      colorHex: '#4690c4',
      defaultColorHex: '#4690c4',
      explodePos: [-0.62, 0.38, -0.10],
      pinSublabel: 'T2 lightbulb blood-pool center',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'hemangioma-nodules',
      label: 'Discontinuous Peripheral Nodular Puddles',
      corticalGeo: nodulesGeo,
      cancellousGeo: null,
      colorHex: '#d94858',
      defaultColorHex: '#d94858',
      displacedPos: [-0.26, 0.22, 0.30],
      displacedScale: [1.14, 1.14, 1.14],
      explodePos: [-0.82, 0.56, 0.24],
      pinSublabel: 'Matches aortic blood pool',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isFnh) {
    const { posteriorBed, anteriorCap, stellateScar, spokeWheelArtery } = buildFnhParts(S);
    specs.push({
      id: 'fnh-bed',
      label: 'FNH Hyperplastic Parenchyma (Seg IV/II)',
      corticalGeo: posteriorBed,
      cancellousGeo: null,
      colorHex: '#d48d72',
      defaultColorHex: '#d48d72',
      explodePos: [0.46, 0.32, 0.14],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'fnh-anterior-cap',
      label: 'FNH Anterior Lobule (HBP Iso/Hyperintense)',
      corticalGeo: anteriorCap,
      cancellousGeo: null,
      colorHex: '#de9a7c',
      defaultColorHex: '#de9a7c',
      displacedPos: [0.34, 0.18, 0.46],
      displacedRot: [0.10, 0.26, -0.12],
      explodePos: [0.68, 0.42, 0.62],
      pinSublabel: 'Retains Eovist on 20m HBP',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'fnh-stellate-scar',
      label: 'Central Stellate T2-Bright Fibrous Scar',
      corticalGeo: stellateScar,
      cancellousGeo: null,
      colorHex: '#f2e4be',
      defaultColorHex: '#f2e4be',
      displacedPos: [0.06, 0.04, 0.16],
      displacedScale: [1.12, 1.12, 1.12],
      explodePos: [0.54, 0.36, 0.38],
      pinSublabel: 'Delayed enhancing stellate scar',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'fnh-spoke-wheel-artery',
      label: 'Spoke-Wheel Central Feeding Artery',
      corticalGeo: spokeWheelArtery,
      cancellousGeo: null,
      colorHex: '#e04252',
      defaultColorHex: '#e04252',
      explodePos: [0.32, 0.16, 0.30],
      pinSublabel: 'Centrifugal arterial blush',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isAdenoma) {
    const { massBed, fatHemorrhageWedge, hemorrhageCore } = buildAdenomaParts(S);
    specs.push({
      id: 'adenoma-body',
      label: 'Hepatic Adenoma > 5 cm (Seg VI · No Scar)',
      corticalGeo: massBed,
      cancellousGeo: null,
      colorHex: '#c96f5b',
      defaultColorHex: '#c96f5b',
      explodePos: [-0.64, -0.44, 0.12],
      pinSublabel: 'HBP dark · rupture risk > 5 cm',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'adenoma-fat-wedge',
      label: 'Intracellular Lipid / Steatosis Zone',
      corticalGeo: fatHemorrhageWedge,
      cancellousGeo: null,
      colorHex: '#e6b84c',
      defaultColorHex: '#e6b84c',
      displacedPos: [-0.36, -0.22, 0.44],
      displacedRot: [0.14, -0.22, 0.16],
      explodePos: [-0.88, -0.58, 0.56],
      pinSublabel: 'Chemical-shift T1 fat drop',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'adenoma-hemorrhage',
      label: 'Intralesional Hemorrhage Pocket',
      corticalGeo: hemorrhageCore,
      cancellousGeo: null,
      colorHex: '#9e2234',
      defaultColorHex: '#9e2234',
      displacedPos: [-0.14, -0.10, 0.18],
      explodePos: [-0.74, -0.52, 0.34],
      pinSublabel: 'Subacute T1-bright hemorrhage',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isLr5) {
    const { hccCore, capsulePosterior, capsuleAnteriorLift, neoArtery } = buildLr5HccParts(S);
    specs.push({
      id: 'hcc-core',
      label: 'LR-5 HCC Core (Seg VIII · Non-Rim APHE)',
      corticalGeo: hccCore,
      cancellousGeo: null,
      colorHex: '#d8384a',
      defaultColorHex: '#d8384a',
      explodePos: [-0.54, 0.44, 0.30],
      pinSublabel: '>= 20 mm · APHE + washout',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'hcc-capsule-posterior',
      label: 'Enhancing Fibrous Capsule Bed',
      corticalGeo: capsulePosterior,
      cancellousGeo: null,
      colorHex: '#e4be6c',
      defaultColorHex: '#e4be6c',
      explodePos: [-0.54, 0.44, 0.18],
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'hcc-capsule-lift',
      label: 'Enhancing Fibrous Capsule Rim (Cut-Out)',
      corticalGeo: capsuleAnteriorLift,
      cancellousGeo: null,
      colorHex: '#ebd082',
      defaultColorHex: '#ebd082',
      displacedPos: [-0.11, 0.10, 0.22],
      displacedRot: [0.10, -0.16, 0.08],
      explodePos: [-0.66, 0.56, 0.56],
      pinSublabel: 'Smooth delayed fibrous rim',
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'hcc-neoartery',
      label: 'Unpaired Hepatic Neo-Arterial Feeder',
      corticalGeo: neoArtery,
      cancellousGeo: null,
      colorHex: '#ef5350',
      defaultColorHex: '#ef5350',
      explodePos: [-0.32, 0.20, 0.24],
      anatomicalGroup: 'secondary',
    });
  } else if (isLrM) {
    const { fibroticCore, rimPosterior, rimAnteriorLift } = buildLrMCholangioParts(S);
    specs.push({
      id: 'cholangio-fibrotic-core',
      label: 'Central Delayed-Enhancing Fibrotic Core',
      corticalGeo: fibroticCore,
      cancellousGeo: null,
      colorHex: '#9ba6c4',
      defaultColorHex: '#9ba6c4',
      explodePos: [-0.66, 0.40, 0.20],
      pinSublabel: 'Desmoplastic central retention',
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cholangio-rim-posterior',
      label: 'LR-M Targetoid Rim (Posterior Wall)',
      corticalGeo: rimPosterior,
      cancellousGeo: null,
      colorHex: '#c93c56',
      defaultColorHex: '#c93c56',
      explodePos: [-0.66, 0.40, 0.14],
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'cholangio-rim-lift',
      label: 'Targetoid Peripheral Rim APHE (Cut-Out)',
      corticalGeo: rimAnteriorLift,
      cancellousGeo: null,
      colorHex: '#e04a64',
      defaultColorHex: '#e04a64',
      displacedPos: [-0.14, 0.10, 0.24],
      displacedRot: [0.10, -0.16, 0.10],
      explodePos: [-0.76, 0.54, 0.56],
      pinSublabel: 'Rim APHE + peripheral washout',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  } else if (isLrTiv) {
    const { parenchymalMass, tumorInVeinCast } = buildLrTivParts(S);
    specs.push({
      id: 'tiv-parenchymal-hcc',
      label: 'Right-Lobe Contiguous Parenchymal HCC',
      corticalGeo: parenchymalMass,
      cancellousGeo: null,
      colorHex: '#b83242',
      defaultColorHex: '#b83242',
      explodePos: [-0.66, 0.12, 0.20],
      pinSublabel: 'Infiltrative Seg V/VIII primary',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
    specs.push({
      id: 'tiv-portal-cast',
      label: 'LR-TIV Enhancing Portal Vein Tumor Cast',
      corticalGeo: tumorInVeinCast,
      cancellousGeo: null,
      colorHex: '#e34252',
      defaultColorHex: '#e34252',
      displacedPos: [0, 0, 0],
      displacedRot: [0, 0, 0],
      displacedScale: [1.04, 1.02, 1.04],
      explodePos: [-0.20, -0.42, 0.52],
      pinSublabel: 'Expands RPV/MPV · thread-and-streaks',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
