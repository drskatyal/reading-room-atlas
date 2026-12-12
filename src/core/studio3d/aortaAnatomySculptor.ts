import * as THREE from 'three';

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

// ============================================================================
// Anatomical Coordinate System (Standard Radiological Thoracic Frame)
//   -X = Patient Right  (Ascending Aorta bias, Brachiocephalic, Right PA, RV)
//   +X = Patient Left   (Aortic Arch sweep, Descending Aorta, Left PA, LV apex)
//   +Y = Superior       (Arch Apex & 3 Great Vessels)
//   -Y = Inferior       (Aortic Root, LV/RV Base, Diaphragmatic Hiatus)
//   +Z = Anterior       (Sternum, Ascending Aorta, Main PA, Surgical Cutaway)
//   -Z = Posterior      (Thoracic Spine, Descending Thoracic Aorta)
//
// Calibrated at mmPerUnit = 44.0 (1.0 world unit = 44 mm):
//   Normal Aortic Root ≈ 33 mm (r ≈ 0.375)
//   Normal Ascending Aorta ≈ 30 mm (r ≈ 0.340)
//   Normal Arch ≈ 27 mm (r ≈ 0.305)
//   Normal Descending Thoracic Aorta ≈ 24 mm (r ≈ 0.272)
//   Descending Fusiform Aneurysm ≈ 64 mm (r ≈ 0.730)
//   Normal Main PA ≈ 26 mm (r ≈ 0.295) | Dilated PE Main PA ≈ 32 mm (r ≈ 0.365)
// ============================================================================

type SdfFn = (x: number, y: number, z: number) => number;

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(edge1 - edge0, 1e-6)));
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

/**
 * Pure-TypeScript Smooth SDF Surface Nets Mesher with Newton surface projection
 * and exact analytic gradient normals (∇SDF) verifying 100% outward triangle winding.
 */
function extractSurfaceNets(
  sdf: SdfFn,
  minB: [number, number, number],
  maxB: [number, number, number],
  nx: number,
  ny: number,
  nz: number,
  colorFn?: (x: number, y: number, z: number) => [number, number, number]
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
  const colors: number[] = [];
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

        if (colorFn) {
          const [cr, cg, cb] = colorFn(px, py, pz);
          colors.push(cr, cg, cb);
        }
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
  if (colorFn && colors.length === positions.length) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geo.setIndex(indices);
  return geo;
}

// ============================================================================
// Geometry Merge Utility (Preserves Optional Vertex Colors Cleanly)
// ============================================================================

function mergeBufferGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const valid = geos.filter((g) => (g.getAttribute('position')?.count ?? 0) > 0);
  if (valid.length === 0) return new THREE.BufferGeometry();
  if (valid.length === 1) return valid[0];

  const anyColor = valid.some((g) => Boolean(g.getAttribute('color')));
  const posAll: number[] = [];
  const normAll: number[] = [];
  const uvAll: number[] = [];
  const colAll: number[] = [];

  for (const raw of valid) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    const u = g.getAttribute('uv');
    const c = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      posAll.push(p.getX(i), p.getY(i), p.getZ(i));
      normAll.push(n.getX(i), n.getY(i), n.getZ(i));
      if (u) uvAll.push(u.getX(i), u.getY(i));
      else uvAll.push(0, 0);
      if (anyColor) {
        if (c) colAll.push(c.getX(i), c.getY(i), c.getZ(i));
        else colAll.push(0.85, 0.72, 0.68);
      }
    }
    if (g !== raw) g.dispose();
    raw.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(posAll, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normAll, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uvAll, 2));
  if (anyColor) {
    out.setAttribute('color', new THREE.Float32BufferAttribute(colAll, 3));
  }
  return out;
}

// ============================================================================
// Thoracic Aorta Centerline & Twist-Free LAO Camera-Facing Frame
// ============================================================================

const AORTA_WINDOW_DIR = new THREE.Vector3(0.54, 0.04, 0.84).normalize();

function createAortaCenterline(scale = 1.0): THREE.CatmullRomCurve3 {
  const s = scale;
  const pts = [
    new THREE.Vector3(-0.18 * s, -0.78 * s, 0.36 * s), // u=0.00 Aortic annulus
    new THREE.Vector3(-0.22 * s, -0.56 * s, 0.39 * s), // u=0.08 Sinuses of Valsalva
    new THREE.Vector3(-0.27 * s, -0.28 * s, 0.41 * s), // u=0.16 Sinotubular junction
    new THREE.Vector3(-0.34 * s, 0.16 * s, 0.42 * s),  // u=0.25 Mid ascending aorta
    new THREE.Vector3(-0.28 * s, 0.68 * s, 0.32 * s),  // u=0.34 Distal ascending
    new THREE.Vector3(-0.12 * s, 1.05 * s, 0.16 * s),  // u=0.42 Proximal arch (Brachiocephalic)
    new THREE.Vector3(0.10 * s, 1.18 * s, -0.02 * s),  // u=0.50 Arch apex (LCCA)
    new THREE.Vector3(0.32 * s, 1.05 * s, -0.22 * s),  // u=0.58 Distal arch (LSCA)
    new THREE.Vector3(0.47 * s, 0.74 * s, -0.40 * s),  // u=0.66 Aortic isthmus
    new THREE.Vector3(0.50 * s, 0.28 * s, -0.48 * s),  // u=0.74 Upper descending
    new THREE.Vector3(0.44 * s, -0.30 * s, -0.48 * s), // u=0.83 Mid descending (PAU / Aneurysm)
    new THREE.Vector3(0.34 * s, -0.94 * s, -0.44 * s), // u=0.92 Lower descending
    new THREE.Vector3(0.24 * s, -1.52 * s, -0.38 * s), // u=1.00 Diaphragmatic hiatus
  ];
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

interface CurveFrame {
  pos: THREE.Vector3;
  tangent: THREE.Vector3;
  uWin: THREE.Vector3; // Points toward camera-facing surgical cutaway window
  vBin: THREE.Vector3; // Orthogonal axis in vessel cross-section (tangent × uWin)
}

function evalWindowFrame(
  curve: THREE.CatmullRomCurve3,
  u: number,
  windowDir: THREE.Vector3
): CurveFrame {
  const pos = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u).normalize();
  // Project windowDir orthogonal to tangent (never singular along aorta or PA!)
  const dot = windowDir.dot(tangent);
  const uWin = windowDir.clone().addScaledVector(tangent, -dot);
  if (uWin.lengthSq() < 1e-6) {
    uWin.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
  }
  uWin.normalize();
  const vBin = new THREE.Vector3().crossVectors(tangent, uWin).normalize();
  return { pos, tangent, uWin, vBin };
}

/**
 * Computes true anatomical Thoracic Aorta inner/outer radii along centerline u ∈ [0, 1].
 * Includes 3 bulbous Sinuses of Valsalva at the root, smooth STJ taper, gentle arch taper,
 * and optional dramatic fusiform descending thoracic aortic aneurysm (> 6.0 cm).
 */
function aortaRadiiAt(
  u: number,
  phi: number,
  scale: number,
  hasAneurysm: boolean
): { rIn: number; rOut: number } {
  const s = scale;
  // Base inner lumen radius tapering from root -> ascending -> arch -> descending
  let rBase: number;
  if (u < 0.16) {
    // Root + Sinotubular Junction
    rBase = 0.275 + 0.018 * smoothstep(0.0, 0.16, u);
  } else if (u < 0.44) {
    // Ascending aorta (~30 mm outer diameter)
    rBase = 0.292 - 0.020 * smoothstep(0.16, 0.44, u);
  } else if (u < 0.66) {
    // Arch tapering gently toward aortic isthmus
    rBase = 0.272 - 0.044 * smoothstep(0.44, 0.66, u);
  } else {
    // Descending thoracic aorta (~24 mm outer diameter)
    rBase = 0.228 - 0.016 * smoothstep(0.66, 1.0, u);
  }

  // Three distinct bulbous Sinuses of Valsalva around u ∈ [0.02, 0.15]
  const sinusBell =
    Math.sin(Math.max(0, Math.min(1, (u - 0.01) / 0.145)) * Math.PI) ** 1.35;
  const threeCusps = 0.056 + 0.036 * Math.cos(3 * phi + 0.45);
  rBase += sinusBell * threeCusps;

  // Dramatic Fusiform Descending Thoracic Aortic Aneurysm (> 6.0 cm!)
  let wallThick = 0.056;
  if (hasAneurysm) {
    const aneuBell = Math.sin(Math.max(0, Math.min(1, (u - 0.67) / 0.28)) * Math.PI) ** 1.45;
    // Eccentric posterolateral fusiform dilation peaking at ~64 mm outer diameter
    const latBias = 0.84 + 0.24 * Math.sin(phi - 0.65);
    rBase += aneuBell * 0.365 * latBias;
    // Slightly thinner stretched aneurysmal wall at peak dilation
    wallThick = 0.056 - aneuBell * 0.010;
  }

  return {
    rIn: rBase * s,
    rOut: (rBase + wallThick) * s,
  };
}

// ============================================================================
// Watertight Thick-Walled Open-Window Cutaway Vessel Shell Builder
// Generates a closed solid cross-sectional C-trough with:
//   - Outward-normal outer adventitia
//   - Inward-normal luminous luminal intima (straight visibility inside!)
//   - Smooth 3-segment beveled surgical cutaway edges (media thickness)
//   - Clean proximal & distal beveled arterial ring end caps
//   - Per-vertex anatomical coloring (adventitia / media bevel / bright intima)
// ============================================================================

function buildOpenWindowVesselShell(params: {
  curve: THREE.CatmullRomCurve3;
  uSteps: number;
  arcSteps: number;
  windowDir: THREE.Vector3;
  radiusFn: (u: number, phi: number) => { rIn: number; rOut: number };
  windowHalfAngleFn: (u: number) => number;
  outerHex: string;
  edgeHex: string;
  innerHex: string;
}): THREE.BufferGeometry {
  const {
    curve,
    uSteps,
    arcSteps,
    windowDir,
    radiusFn,
    windowHalfAngleFn,
    outerHex,
    edgeHex,
    innerHex,
  } = params;

  const colOuter = new THREE.Color(outerHex);
  const colEdge = new THREE.Color(edgeHex);
  const colInner = new THREE.Color(innerHex);

  // Closed cross-sectional loop around the thick-walled C-trough:
  //   0 .. arcSteps            : Outer wall from phi = alpha -> 2*PI - alpha
  //   bevel steps (2 mid pts)  : Right cut edge from rOut -> rIn at phi = 2*PI - alpha
  //   arcSteps .. 0            : Inner luminal wall from phi = 2*PI - alpha -> alpha
  //   bevel steps (2 mid pts)  : Left cut edge from rIn -> rOut at phi = alpha
  const ringCount = (arcSteps + 1) + 2 + (arcSteps + 1) + 2;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const evalRingPoint = (
    frame: CurveFrame,
    phi: number,
    rad: number
  ): [number, number, number] => {
    const c = Math.cos(phi);
    const sn = Math.sin(phi);
    return [
      frame.pos.x + (frame.uWin.x * c + frame.vBin.x * sn) * rad,
      frame.pos.y + (frame.uWin.y * c + frame.vBin.y * sn) * rad,
      frame.pos.z + (frame.uWin.z * c + frame.vBin.z * sn) * rad,
    ];
  };

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const frame = evalWindowFrame(curve, u, windowDir);
    const alpha = Math.max(0.08, Math.min(Math.PI * 0.62, windowHalfAngleFn(u)));
    const phiStart = alpha;
    const phiEnd = Math.PI * 2 - alpha;
    const subtleWave = 0.96 + 0.04 * Math.sin(u * 26);

    // 1. Outer wall arc (phiStart -> phiEnd)
    for (let j = 0; j <= arcSteps; j++) {
      const f = j / arcSteps;
      const phi = phiStart + f * (phiEnd - phiStart);
      const { rOut } = radiusFn(u, phi);
      const [px, py, pz] = evalRingPoint(frame, phi, rOut);
      positions.push(px, py, pz);
      uvs.push(u * 3.0, f);
      colors.push(colOuter.r * subtleWave, colOuter.g * subtleWave, colOuter.b * subtleWave);
    }

    // 2. Right cut-edge bevel (2 smooth rounded steps at phiEnd)
    {
      const { rIn, rOut } = radiusFn(u, phiEnd);
      const rMid1 = rOut * 0.68 + rIn * 0.32;
      const rMid2 = rOut * 0.32 + rIn * 0.68;
      const phiLip = phiEnd + 0.025;
      const [p1x, p1y, p1z] = evalRingPoint(frame, phiLip, rMid1);
      positions.push(p1x, p1y, p1z);
      uvs.push(u * 3.0, 1.02);
      colors.push(colEdge.r, colEdge.g, colEdge.b);

      const [p2x, p2y, p2z] = evalRingPoint(frame, phiLip, rMid2);
      positions.push(p2x, p2y, p2z);
      uvs.push(u * 3.0, 1.04);
      colors.push(colEdge.r, colEdge.g, colEdge.b);
    }

    // 3. Inner luminal wall arc (phiEnd -> phiStart)
    for (let j = arcSteps; j >= 0; j--) {
      const f = j / arcSteps;
      const phi = phiStart + f * (phiEnd - phiStart);
      const { rIn } = radiusFn(u, phi);
      const [px, py, pz] = evalRingPoint(frame, phi, rIn);
      positions.push(px, py, pz);
      uvs.push(u * 3.0, f);
      // Slight warm depth gradient inside the concave trough while keeping lumen bright & legible
      const depthShade = 0.90 + 0.10 * Math.abs(Math.cos(phi));
      colors.push(colInner.r * depthShade, colInner.g * depthShade, colInner.b * depthShade);
    }

    // 4. Left cut-edge bevel (2 smooth rounded steps at phiStart)
    {
      const { rIn, rOut } = radiusFn(u, phiStart);
      const rMid1 = rIn * 0.68 + rOut * 0.32;
      const rMid2 = rIn * 0.32 + rOut * 0.68;
      const phiLip = phiStart - 0.025;
      const [p1x, p1y, p1z] = evalRingPoint(frame, phiLip, rMid1);
      positions.push(p1x, p1y, p1z);
      uvs.push(u * 3.0, -0.04);
      colors.push(colEdge.r, colEdge.g, colEdge.b);

      const [p2x, p2y, p2z] = evalRingPoint(frame, phiLip, rMid2);
      positions.push(p2x, p2y, p2z);
      uvs.push(u * 3.0, -0.02);
      colors.push(colEdge.r, colEdge.g, colEdge.b);
    }
  }

  // Verify outer surface winding on the middle outer quad so outer normals point strictly OUTWARD
  // (which simultaneously guarantees inner luminal normals point strictly INWARD into the lumen!)
  const midU = Math.floor(uSteps * 0.5);
  const midJ = Math.floor(arcSteps * 0.5);
  const testA = midU * ringCount + midJ;
  const testB = midU * ringCount + midJ + 1;
  const testC = (midU + 1) * ringCount + midJ;
  const vA = new THREE.Vector3(positions[testA * 3], positions[testA * 3 + 1], positions[testA * 3 + 2]);
  const vB = new THREE.Vector3(positions[testB * 3], positions[testB * 3 + 1], positions[testB * 3 + 2]);
  const vC = new THREE.Vector3(positions[testC * 3], positions[testC * 3 + 1], positions[testC * 3 + 2]);
  const triNorm = new THREE.Vector3().subVectors(vB, vA).cross(new THREE.Vector3().subVectors(vC, vA));
  const midCenter = curve.getPointAt(midU / uSteps);
  const outwardRef = vA.clone().sub(midCenter);
  const flip = triNorm.dot(outwardRef) < 0;

  for (let iu = 0; iu < uSteps; iu++) {
    const row0 = iu * ringCount;
    const row1 = (iu + 1) * ringCount;
    for (let k = 0; k < ringCount; k++) {
      const kNext = (k + 1) % ringCount;
      const a = row0 + k;
      const b = row0 + kNext;
      const c = row1 + k;
      const d = row1 + kNext;
      if (!flip) {
        indices.push(a, b, c, b, d, c);
      } else {
        indices.push(a, c, b, b, c, d);
      }
    }
  }

  // Stitch watertight end-ring caps (connecting outer arc directly to inner arc at u=0 and u=1)
  const addEndRingCap = (ringStart: number, outwardTangent: THREE.Vector3) => {
    const innerStart = ringStart + (arcSteps + 1) + 2;
    for (let j = 0; j < arcSteps; j++) {
      const o0 = ringStart + j;
      const o1 = ringStart + j + 1;
      const i0 = innerStart + (arcSteps - j);
      const i1 = innerStart + (arcSteps - (j + 1));

      const pO0 = new THREE.Vector3(positions[o0 * 3], positions[o0 * 3 + 1], positions[o0 * 3 + 2]);
      const pO1 = new THREE.Vector3(positions[o1 * 3], positions[o1 * 3 + 1], positions[o1 * 3 + 2]);
      const pI0 = new THREE.Vector3(positions[i0 * 3], positions[i0 * 3 + 1], positions[i0 * 3 + 2]);
      const nCap = new THREE.Vector3().subVectors(pO1, pO0).cross(new THREE.Vector3().subVectors(pI0, pO0));
      if (nCap.dot(outwardTangent) >= 0) {
        indices.push(o0, o1, i0, o1, i1, i0);
      } else {
        indices.push(o0, i0, o1, o1, i0, i1);
      }
    }
  };

  const tStart = curve.getTangentAt(0).normalize().negate();
  const tEnd = curve.getTangentAt(1).normalize();
  addEndRingCap(0, tStart);
  addEndRingCap(uSteps * ringCount, tEnd);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a smooth closed hollow thick-walled arterial branch (with flared ostial collar
 * seated flush onto the aortic arch and open beveled distal arterial ring).
 */
function buildHollowBranchVessel(params: {
  curve: THREE.CatmullRomCurve3;
  rInStart: number;
  rInEnd: number;
  wallThick: number;
  uSteps?: number;
  radSteps?: number;
  outerHex: string;
  edgeHex: string;
  innerHex: string;
}): THREE.BufferGeometry {
  const {
    curve,
    rInStart,
    rInEnd,
    wallThick,
    uSteps = 26,
    radSteps = 24,
    outerHex,
    edgeHex,
    innerHex,
  } = params;

  const colOut = new THREE.Color(outerHex);
  const colEdge = new THREE.Color(edgeHex);
  const colIn = new THREE.Color(innerHex);

  const refDir = new THREE.Vector3(0, 0, 1);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  // Build outer sleeve, then inner sleeve, then top/bottom beveled rings
  const ringVerts = radSteps;
  const evalRad = (u: number) => {
    const ostialFlare = 1.0 + 0.28 * Math.exp(-u * 8.5);
    const rIn = (rInStart + (rInEnd - rInStart) * u) * ostialFlare;
    return { rIn, rOut: rIn + wallThick };
  };

  // Outer vertices: 0 .. (uSteps+1)*ringVerts - 1
  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const fr = evalWindowFrame(curve, u, refDir);
    const { rOut } = evalRad(u);
    for (let j = 0; j < radSteps; j++) {
      const phi = (j / radSteps) * Math.PI * 2;
      const c = Math.cos(phi);
      const sn = Math.sin(phi);
      positions.push(
        fr.pos.x + (fr.uWin.x * c + fr.vBin.x * sn) * rOut,
        fr.pos.y + (fr.uWin.y * c + fr.vBin.y * sn) * rOut,
        fr.pos.z + (fr.uWin.z * c + fr.vBin.z * sn) * rOut
      );
      uvs.push(u, j / radSteps);
      colors.push(colOut.r, colOut.g, colOut.b);
    }
  }

  const innerOffset = positions.length / 3;
  // Inner vertices
  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const fr = evalWindowFrame(curve, u, refDir);
    const { rIn } = evalRad(u);
    for (let j = 0; j < radSteps; j++) {
      const phi = (j / radSteps) * Math.PI * 2;
      const c = Math.cos(phi);
      const sn = Math.sin(phi);
      positions.push(
        fr.pos.x + (fr.uWin.x * c + fr.vBin.x * sn) * rIn,
        fr.pos.y + (fr.uWin.y * c + fr.vBin.y * sn) * rIn,
        fr.pos.z + (fr.uWin.z * c + fr.vBin.z * sn) * rIn
      );
      uvs.push(u, j / radSteps);
      const cMix = u > 0.88 ? colEdge : colIn;
      colors.push(cMix.r, cMix.g, cMix.b);
    }
  }

  // Verify outer winding
  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(
    positions[ringVerts * 3],
    positions[ringVerts * 3 + 1],
    positions[ringVerts * 3 + 2]
  );
  const testN = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const outRef = p0.clone().sub(curve.getPointAt(0));
  const flip = testN.dot(outRef) < 0;

  for (let iu = 0; iu < uSteps; iu++) {
    for (let j = 0; j < radSteps; j++) {
      const jNext = (j + 1) % radSteps;
      const a = iu * ringVerts + j;
      const b = iu * ringVerts + jNext;
      const c = (iu + 1) * ringVerts + j;
      const d = (iu + 1) * ringVerts + jNext;
      if (!flip) {
        indices.push(a, b, c, b, d, c);
        indices.push(innerOffset + a, innerOffset + c, innerOffset + b, innerOffset + b, innerOffset + c, innerOffset + d);
      } else {
        indices.push(a, c, b, b, c, d);
        indices.push(innerOffset + a, innerOffset + b, innerOffset + c, innerOffset + b, innerOffset + d, innerOffset + c);
      }
    }
  }

  // Cap top and bottom rings cleanly
  const capRing = (uIdx: number, outTan: THREE.Vector3) => {
    const oBase = uIdx * ringVerts;
    const iBase = innerOffset + uIdx * ringVerts;
    for (let j = 0; j < radSteps; j++) {
      const jNext = (j + 1) % radSteps;
      const o0 = oBase + j;
      const o1 = oBase + jNext;
      const i0 = iBase + j;
      const i1 = iBase + jNext;
      const vO0 = new THREE.Vector3(positions[o0 * 3], positions[o0 * 3 + 1], positions[o0 * 3 + 2]);
      const vO1 = new THREE.Vector3(positions[o1 * 3], positions[o1 * 3 + 1], positions[o1 * 3 + 2]);
      const vI0 = new THREE.Vector3(positions[i0 * 3], positions[i0 * 3 + 1], positions[i0 * 3 + 2]);
      const nC = new THREE.Vector3().subVectors(vO1, vO0).cross(new THREE.Vector3().subVectors(vI0, vO0));
      if (nC.dot(outTan) >= 0) {
        indices.push(o0, o1, i0, o1, i1, i0);
      } else {
        indices.push(o0, i0, o1, o1, i0, i1);
      }
    }
  };

  capRing(0, curve.getTangentAt(0).normalize().negate());
  capRing(uSteps, curve.getTangentAt(1).normalize());

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// 1. Thoracic Aorta Cutaway Shell + 3 Great Vessels + Aortic Valve Cusps
// ============================================================================

const aortaShellCache = new Map<string, THREE.BufferGeometry>();

/**
 * Builds the museum-grade Open-Window Cutaway Thoracic Aorta:
 * - Bulbous 3-Sinus Aortic Root (Sinuses of Valsalva) + Sinotubular Junction
 * - Ascending Aorta, Aortic Arch, and Descending Thoracic Aorta with a wide
 *   longitudinal anterior-LAO surgical cutaway window revealing the entire
 *   luminous smooth interior lumen!
 * - All 3 Great Vessels (Brachiocephalic with RCCA/RSCA stubs, Left Common Carotid,
 *   and Left Subclavian Artery) rising cleanly from the intact superior arch crest.
 * - Optional fusiform descending thoracic aortic aneurysm (> 6.0 cm) and optional
 *   windowed Brachiocephalic trunk for Stanford Type A arch-branch dissection.
 */
export function buildAorticArchCutaway(
  scale = 1.0,
  hasAneurysm = false,
  windowBrachiocephalic = false
): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${hasAneurysm ? 1 : 0}:${windowBrachiocephalic ? 1 : 0}`;
  const cached = aortaShellCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const aortaCurve = createAortaCenterline(s);

  const outerHex = '#be4e48';
  const edgeHex = '#e6c2b4';
  const innerHex = '#f1bbaa';

  // Main Thoracic Aorta open-window surgical cutaway trough
  const mainAorta = buildOpenWindowVesselShell({
    curve: aortaCurve,
    uSteps: 132,
    arcSteps: 44,
    windowDir: AORTA_WINDOW_DIR,
    radiusFn: (u, phi) => aortaRadiiAt(u, phi, s, hasAneurysm),
    windowHalfAngleFn: (u) => {
      // Smooth wide anterior-LAO cutaway (~148 deg) from root sinuses down to hiatus
      const proxRamp = smoothstep(0.0, 0.05, u);
      const distRamp = 1.0 - smoothstep(0.95, 1.0, u);
      const env = Math.min(proxRamp, distRamp);
      return 0.68 + 0.64 * env;
    },
    outerHex,
    edgeHex,
    innerHex,
  });

  // Great Vessel 1: Brachiocephalic (Innominate) Artery + proximal RCCA / RSCA bifurcation
  // Anchored cleanly at the superior arch crest roof so ZERO pipe stubs intrude into the open arch lumen!
  const brachioCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18 * s, 1.24 * s, 0.18 * s),
    new THREE.Vector3(-0.26 * s, 1.56 * s, 0.18 * s),
    new THREE.Vector3(-0.34 * s, 1.84 * s, 0.18 * s),
  ]);

  const brachioGeo = windowBrachiocephalic
    ? buildOpenWindowVesselShell({
        curve: brachioCurve,
        uSteps: 30,
        arcSteps: 22,
        windowDir: AORTA_WINDOW_DIR,
        radiusFn: (u) => {
          const flare = 1.0 + 0.24 * Math.exp(-u * 6.5);
          const rIn = (0.105 - 0.008 * u) * flare * s;
          return { rIn, rOut: rIn + 0.034 * s };
        },
        windowHalfAngleFn: (u) => 0.72 + 0.42 * Math.sin(u * Math.PI),
        outerHex,
        edgeHex,
        innerHex,
      })
    : buildHollowBranchVessel({
        curve: brachioCurve,
        rInStart: 0.108 * s,
        rInEnd: 0.098 * s,
        wallThick: 0.036 * s,
        outerHex,
        edgeHex,
        innerHex,
      });

  const rSubclavian = buildHollowBranchVessel({
    curve: new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.33 * s, 1.80 * s, 0.18 * s),
      new THREE.Vector3(-0.48 * s, 1.98 * s, 0.15 * s),
      new THREE.Vector3(-0.60 * s, 2.08 * s, 0.12 * s),
    ]),
    rInStart: 0.068 * s,
    rInEnd: 0.058 * s,
    wallThick: 0.028 * s,
    uSteps: 14,
    radSteps: 18,
    outerHex,
    edgeHex,
    innerHex,
  });

  const rCarotid = buildHollowBranchVessel({
    curve: new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.33 * s, 1.80 * s, 0.18 * s),
      new THREE.Vector3(-0.29 * s, 2.02 * s, 0.21 * s),
      new THREE.Vector3(-0.26 * s, 2.18 * s, 0.22 * s),
    ]),
    rInStart: 0.062 * s,
    rInEnd: 0.054 * s,
    wallThick: 0.026 * s,
    uSteps: 14,
    radSteps: 18,
    outerHex,
    edgeHex,
    innerHex,
  });

  // Great Vessel 2: Left Common Carotid Artery (LCCA) rising cleanly off arch apex roof
  const lcca = buildHollowBranchVessel({
    curve: new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09 * s, 1.40 * s, -0.02 * s),
      new THREE.Vector3(0.09 * s, 1.78 * s, -0.01 * s),
      new THREE.Vector3(0.09 * s, 2.14 * s, 0.00 * s),
    ]),
    rInStart: 0.072 * s,
    rInEnd: 0.062 * s,
    wallThick: 0.030 * s,
    outerHex,
    edgeHex,
    innerHex,
  });

  // Great Vessel 3: Left Subclavian Artery (LSCA) rising cleanly off distal arch crest
  const lsca = buildHollowBranchVessel({
    curve: new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.36 * s, 1.24 * s, -0.25 * s),
      new THREE.Vector3(0.45 * s, 1.66 * s, -0.29 * s),
      new THREE.Vector3(0.54 * s, 2.06 * s, -0.32 * s),
    ]),
    rInStart: 0.084 * s,
    rInEnd: 0.072 * s,
    wallThick: 0.032 * s,
    outerHex,
    edgeHex,
    innerHex,
  });

  const combined = mergeBufferGeometries([
    mainAorta,
    brachioGeo,
    rSubclavian,
    rCarotid,
    lcca,
    lsca,
  ]);

  aortaShellCache.set(key, combined);
  return combined.clone();
}

/**
 * Builds the 3 delicate pearly Semilunar Aortic Valve Cusps (Right, Left, Non-Coronary)
 * seated flush inside the Aortic Root Sinuses of Valsalva.
 */
function buildAorticValveCusps(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const curve = createAortaCenterline(s);
  const fr = evalWindowFrame(curve, 0.045, AORTA_WINDOW_DIR);
  const cusps: THREE.BufferGeometry[] = [];

  for (let c = 0; c < 3; c++) {
    const basePhi = c * ((Math.PI * 2) / 3) + 0.55;
    const span = (Math.PI * 2) / 3 - 0.16;
    const uSegs = 14;
    const vSegs = 8;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const thick = 0.016 * s;

    const evalCusp = (u: number, v: number, topOffset: number): THREE.Vector3 => {
      const phi = basePhi - span * 0.5 + u * span;
      const arch = Math.sin(u * Math.PI);
      const rOuter = 0.275 * s;
      const r = rOuter * (1 - v * 0.72);
      // Cupped semilunar belly dipping inferiorly at center, rising at commissures
      const axial = (0.08 * (1 - arch) * (1 - v) + 0.05 * v + topOffset) * s;
      return fr.pos
        .clone()
        .addScaledVector(fr.uWin, Math.cos(phi) * r)
        .addScaledVector(fr.vBin, Math.sin(phi) * r)
        .addScaledVector(fr.tangent, axial);
    };

    const stride = vSegs + 1;
    // Top face
    for (let iu = 0; iu <= uSegs; iu++) {
      for (let iv = 0; iv <= vSegs; iv++) {
        const p = evalCusp(iu / uSegs, iv / vSegs, thick * 0.5);
        positions.push(p.x, p.y, p.z);
        uvs.push(iu / uSegs, iv / vSegs);
      }
    }
    const botOff = positions.length / 3;
    // Bottom face
    for (let iu = 0; iu <= uSegs; iu++) {
      for (let iv = 0; iv <= vSegs; iv++) {
        const p = evalCusp(iu / uSegs, iv / vSegs, -thick * 0.5);
        positions.push(p.x, p.y, p.z);
        uvs.push(iu / uSegs, iv / vSegs);
      }
    }

    // Verify top face winding against +fr.tangent (outward into ascending lumen)
    const cP0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
    const cP1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
    const cP2 = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
    const cTestN = new THREE.Vector3().subVectors(cP1, cP0).cross(new THREE.Vector3().subVectors(cP2, cP0));
    const cFlip = cTestN.dot(fr.tangent) < 0;

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * stride + iv;
        const b = a + 1;
        const d = (iu + 1) * stride + iv;
        const e = d + 1;
        if (!cFlip) {
          indices.push(a, b, d, b, e, d);
          indices.push(botOff + a, botOff + d, botOff + b, botOff + b, botOff + d, botOff + e);
        } else {
          indices.push(a, d, b, b, d, e);
          indices.push(botOff + a, botOff + b, botOff + d, botOff + b, botOff + e, botOff + d);
        }
      }
    }
    // Stitch free inner cusp edge (iv = vSegs)
    for (let iu = 0; iu < uSegs; iu++) {
      const t0 = iu * stride + vSegs;
      const t1 = (iu + 1) * stride + vSegs;
      if (!cFlip) indices.push(t0, botOff + t0, t1, t1, botOff + t0, botOff + t1);
      else indices.push(t0, t1, botOff + t0, t1, botOff + t1, botOff + t0);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    cusps.push(g);
  }

  return mergeBufferGeometries(cusps);
}

// ============================================================================
// 2. Main, Right & Left Pulmonary Artery Bifurcation (Watertight SDF Cutaway!)
// ============================================================================

const paTreeCache = new Map<string, THREE.BufferGeometry>();

/**
 * Evaluates the exact anatomical Pulmonary Artery Y-Bifurcation outer/inner SDF:
 * - Main Pulmonary Artery rising anteriorly-leftward into the aortopulmonary window
 * - Right Pulmonary Artery coursing rightward strictly behind the Ascending Aorta
 * - Left Pulmonary Artery arching leftward-posteriorly anterior to Descending Aorta
 */
function evalPulmonaryTreeSdf(
  x: number,
  y: number,
  z: number,
  s: number,
  hasRvStrain: boolean
): { dOuter: number; dInner: number } {
  const mpaDil = hasRvStrain ? 1.24 : 1.0;
  const brDil = hasRvStrain ? 1.15 : 1.0;
  const wall = 0.064 * s;

  // Main Pulmonary Artery (RVOT -> Bifurcation Carina)
  const dMpa1 = sdTaperedCapsule(
    x, y, z,
    0.14 * s, -0.52 * s, 0.64 * s,
    0.18 * s, -0.02 * s, 0.44 * s,
    0.275 * mpaDil * s, 0.295 * mpaDil * s
  );
  const dMpa2 = sdTaperedCapsule(
    x, y, z,
    0.18 * s, -0.02 * s, 0.44 * s,
    0.14 * s, 0.34 * s, 0.14 * s,
    0.295 * mpaDil * s, 0.290 * mpaDil * s
  );
  const dMpaOut = smin(dMpa1, dMpa2, 0.12 * s);

  // Right Pulmonary Artery (curving rightward behind ascending aorta)
  const dRpa1 = sdTaperedCapsule(
    x, y, z,
    0.12 * s, 0.34 * s, 0.12 * s,
    -0.46 * s, 0.24 * s, -0.14 * s,
    0.235 * brDil * s, 0.215 * brDil * s
  );
  const dRpa2 = sdTaperedCapsule(
    x, y, z,
    -0.46 * s, 0.24 * s, -0.14 * s,
    -0.96 * s, 0.14 * s, -0.12 * s,
    0.215 * brDil * s, 0.185 * brDil * s
  );
  const dRpaOut = smin(dRpa1, dRpa2, 0.10 * s);

  // Left Pulmonary Artery (arching leftward anterior to descending aorta)
  const dLpa1 = sdTaperedCapsule(
    x, y, z,
    0.16 * s, 0.36 * s, 0.14 * s,
    0.66 * s, 0.42 * s, 0.04 * s,
    0.230 * brDil * s, 0.210 * brDil * s
  );
  const dLpa2 = sdTaperedCapsule(
    x, y, z,
    0.66 * s, 0.42 * s, 0.04 * s,
    1.04 * s, 0.28 * s, -0.10 * s,
    0.210 * brDil * s, 0.175 * brDil * s
  );
  const dLpaOut = smin(dLpa1, dLpa2, 0.10 * s);

  const dOuter = smin(smin(dMpaOut, dRpaOut, 0.15 * s), dLpaOut, 0.15 * s);
  const dInner = dOuter + wall;
  return { dOuter, dInner };
}

/**
 * Builds the Main, Right & Left Pulmonary Artery Bifurcation:
 * - When `openWindow = true` (`Normal` & `Saddle-PE`): watertight thick-walled SDF
 *   hollow Y-bifurcation with a crisp anterior surgical cutaway window revealing
 *   the bright pale-blue luminal interior and straddling Saddle PE!
 * - When `openWindow = false` (aortic-only pathologies): smooth translucent outer
 *   anatomical reference shell framing the aortopulmonary window cleanly.
 */
export function buildPulmonaryTree(
  scale = 1.0,
  hasRvStrain = false,
  openWindow = true
): THREE.BufferGeometry {
  const key = `${scale.toFixed(3)}:${hasRvStrain ? 1 : 0}:${openWindow ? 1 : 0}`;
  const cached = paTreeCache.get(key);
  if (cached) return cached.clone();

  const s = scale;
  const colOuter = new THREE.Color('#4a709e');
  const colEdge = new THREE.Color('#b9d1e8');
  const colInner = new THREE.Color('#a4c9e8');

  const sdf: SdfFn = (x, y, z) => {
    const { dOuter, dInner } = evalPulmonaryTreeSdf(x, y, z, s, hasRvStrain);
    if (!openWindow) {
      // Trim ends cleanly for translucent contextual PA tree
      let d = dOuter;
      d = smax(d, -0.54 * s - y, 0.04 * s);
      d = smax(d, -0.98 * s - x, 0.04 * s);
      d = smax(d, x - 1.06 * s, 0.04 * s);
      return d;
    }

    // Hollow thick-walled Y-bifurcation shell
    let dShell = Math.max(dOuter, -dInner);

    // Trim proximal MPA & distal RPA/LPA cuffs cleanly open
    dShell = smax(dShell, -0.50 * s - y, 0.025 * s);
    dShell = smax(dShell, -0.94 * s - x, 0.025 * s);
    dShell = smax(dShell, x - 1.02 * s, 0.025 * s);

    // Carve clean longitudinal anterior surgical cutaway window across MPA + carina + RPA + LPA!
    // Window cutting surface follows the anterior midline of the PA tree so the posterior 55% trough stays solid.
    const zCutPlane =
      x < -0.10 * s
        ? -0.10 * s // RPA anterior cut
        : x > 0.32 * s
          ? 0.03 * s // LPA anterior cut
          : 0.16 * s + Math.max(0, 0.25 * s - y) * 0.62; // MPA & Carina anterior cut

    const dWindowSlab = Math.max(
      zCutPlane - z, // Cuts everything anterior to zCutPlane (z > zCutPlane -> negative)
      Math.max(
        -0.44 * s - y, // Keep small proximal MPA collar
        Math.max(-0.88 * s - x, x - 0.96 * s) // Keep distal RPA/LPA cuff rims
      )
    );
    dShell = smax(dShell, -dWindowSlab, 0.024 * s);
    return dShell;
  };

  const colorFn = openWindow
    ? (x: number, y: number, z: number): [number, number, number] => {
        const { dOuter, dInner } = evalPulmonaryTreeSdf(x, y, z, s, hasRvStrain);
        const absOut = Math.abs(dOuter);
        const absIn = Math.abs(dInner);
        if (absIn < absOut * 0.72) {
          return [colInner.r, colInner.g, colInner.b];
        }
        if (Math.abs(absOut - absIn) < 0.038 * s || (absOut > 0.022 * s && absIn > 0.022 * s)) {
          return [colEdge.r, colEdge.g, colEdge.b];
        }
        return [colOuter.r, colOuter.g, colOuter.b];
      }
    : undefined;

  const geo = extractSurfaceNets(
    sdf,
    [-1.22 * s, -0.78 * s, -0.58 * s],
    [1.30 * s, 0.84 * s, 1.08 * s],
    openWindow ? 74 : 52,
    openWindow ? 54 : 38,
    openWindow ? 52 : 38,
    colorFn
  );

  paTreeCache.set(key, geo);
  return geo.clone();
}

// ============================================================================
// 3. Translucent Right & Left Ventricular Base Silhouette (RV/LV Ratio!)
// ============================================================================

function buildVentricularChambers(
  scale = 1.0,
  hasRvStrain = false
): { rvGeo: THREE.BufferGeometry; lvGeo: THREE.BufferGeometry; septumGeo: THREE.BufferGeometry | null } {
  const s = scale;

  // Left Ventricle: normal plump conical ellipsoid vs D-shaped compressed LV in Saddle-PE
  const lvSdf: SdfFn = (x, y, z) => {
    const lvBase = sdEllipsoid(
      x, y, z,
      (hasRvStrain ? 0.30 : 0.24) * s,
      -1.12 * s,
      0.24 * s,
      (hasRvStrain ? 0.36 : 0.44) * s,
      0.56 * s,
      0.42 * s
    );
    const lvOutflow = sdTaperedCapsule(
      x, y, z,
      0.16 * s, -0.96 * s, 0.28 * s,
      -0.16 * s, -0.74 * s, 0.35 * s,
      0.28 * s, 0.24 * s
    );
    let d = smin(lvBase, lvOutflow, 0.18 * s);
    if (hasRvStrain) {
      // Classic D-shaped flattening of the interventricular septum bulging INTO the LV!
      const septalIndent = sdEllipsoid(x, y, z, -0.02 * s, -1.04 * s, 0.56 * s, 0.34 * s, 0.48 * s, 0.34 * s);
      d = smax(d, -septalIndent, 0.08 * s);
    }
    return d;
  };

  // Right Ventricle: normal sleek anterior crescent vs visibly dilated RV (RV/LV > 1.2) in Saddle-PE
  const rvSdf: SdfFn = (x, y, z) => {
    const rvScale = hasRvStrain ? 1.32 : 1.0;
    const rvBody = sdEllipsoid(
      x, y, z,
      (hasRvStrain ? -0.18 : -0.14) * s,
      -1.08 * s,
      (hasRvStrain ? 0.68 : 0.62) * s,
      0.38 * rvScale * s,
      0.50 * (hasRvStrain ? 1.12 : 1.0) * s,
      0.34 * rvScale * s
    );
    const rvot = sdTaperedCapsule(
      x, y, z,
      -0.06 * s, -0.94 * s, 0.64 * s,
      0.14 * s, -0.52 * s, 0.64 * s,
      0.28 * (hasRvStrain ? 1.18 : 1.0) * s,
      0.25 * (hasRvStrain ? 1.20 : 1.0) * s
    );
    return smin(rvBody, rvot, 0.18 * s);
  };

  const lvGeo = extractSurfaceNets(
    lvSdf,
    [-0.48 * s, -1.78 * s, -0.32 * s],
    [0.86 * s, -0.44 * s, 0.80 * s],
    38,
    38,
    34
  );
  const rvGeo = extractSurfaceNets(
    rvSdf,
    [-0.86 * s, -1.76 * s, 0.14 * s],
    [0.54 * s, -0.34 * s, 1.24 * s],
    40,
    38,
    34
  );

  let septumGeo: THREE.BufferGeometry | null = null;
  if (hasRvStrain) {
    // Highlighted Interventricular Septum bowing leftward into LV (McConnell / D-sign visual cue)
    const septSdf: SdfFn = (x, y, z) => {
      const shellOut = sdEllipsoid(x, y, z, -0.02 * s, -1.08 * s, 0.50 * s, 0.30 * s, 0.42 * s, 0.28 * s);
      const shellIn = sdEllipsoid(x, y, z, -0.06 * s, -1.08 * s, 0.54 * s, 0.26 * s, 0.39 * s, 0.25 * s);
      let d = Math.max(shellOut, -shellIn);
      // Keep only the bowed posterolateral septal crescent interfacing RV and LV
      d = smax(d, 0.04 * s - x, 0.04 * s);
      d = smax(d, z - 0.56 * s, 0.04 * s);
      return d;
    };
    septumGeo = extractSurfaceNets(
      septSdf,
      [-0.12 * s, -1.58 * s, 0.16 * s],
      [0.42 * s, -0.60 * s, 0.68 * s],
      30,
      34,
      28
    );
  }

  return { rvGeo, lvGeo, septumGeo };
}

// ============================================================================
// 4. Pathology Sculptors (Stanford-A, Stanford-B, IMH, PAU, Saddle-PE, Aneurysm)
// ============================================================================

/**
 * Builds a watertight, undulating 3D helical Intimal Dissection Flap spanning cleanly
 * across the aortic lumen from wall to wall, dividing smaller True Lumen from larger
 * outer-curvature False Lumen. Includes a rolled crimson Intimal Entry Tear lip!
 */
function buildDissectionFlapAssembly(
  scale: number,
  isTypeA: boolean
): {
  flapGeo: THREE.BufferGeometry;
  entryTearGeo: THREE.BufferGeometry;
  trueLumenGeo: THREE.BufferGeometry;
  falseLumenGeo: THREE.BufferGeometry;
  cobwebGeo: THREE.BufferGeometry;
} {
  const s = scale;
  const curve = createAortaCenterline(s);
  const uStart = isTypeA ? 0.16 : 0.61; // Type A: above STJ; Type B: strictly distal to LSCA!
  const uEnd = 0.96;
  const uSteps = isTypeA ? 96 : 56;
  const wSteps = 12;
  const halfThick = 0.015 * s;

  // Helical angle of the flap plane inside the lumen (rotates ~130 deg along course!)
  const flapAngleAt = (u: number): number => {
    const f = (u - uStart) / Math.max(uEnd - uStart, 0.01);
    return (isTypeA ? 0.35 : 0.55) + f * (isTypeA ? 2.35 : 1.75);
  };

  // Shift flap slightly toward inner/medial curvature so True Lumen is SMALLER and False Lumen is LARGER!
  const flapShiftAt = (u: number): number => {
    const f = (u - uStart) / Math.max(uEnd - uStart, 0.01);
    const ramp = smoothstep(0.0, 0.08, f) * (1 - 0.15 * smoothstep(0.92, 1.0, f));
    return -0.26 * ramp; // negative shifts toward True Lumen side (making True smaller!)
  };

  // Build watertight undulating ribbon slab
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const evalFlapPt = (u: number, wNorm: number, nSign: number): THREE.Vector3 => {
    const fr = evalWindowFrame(curve, u, AORTA_WINDOW_DIR);
    const ang = flapAngleAt(u);
    const { rIn } = aortaRadiiAt(u, ang, s, false);

    // Tangent direction across the flap chord & normal perpendicular to the flap
    const chordDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, Math.cos(ang))
      .addScaledVector(fr.vBin, Math.sin(ang))
      .normalize();
    const perpDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, -Math.sin(ang))
      .addScaledVector(fr.vBin, Math.cos(ang))
      .normalize();

    const shiftFrac = flapShiftAt(u);
    const shiftDist = shiftFrac * rIn;
    // Exact chord half-length inside circular lumen of radius rIn at offset shiftDist
    const chordHalf = Math.sqrt(Math.max(0.01, rIn * rIn - shiftDist * shiftDist)) * 0.96;

    // Gentle hemodynamic undulation wave across the flap ribbon
    const ripple =
      Math.sin((u - uStart) * 34 + wNorm * 2.4) * 0.022 * s * (1 - wNorm * wNorm);

    return fr.pos
      .clone()
      .addScaledVector(chordDir, wNorm * chordHalf)
      .addScaledVector(perpDir, shiftDist + ripple + nSign * halfThick);
  };

  const stride = wSteps + 1;
  // Front face (+normal)
  for (let iu = 0; iu <= uSteps; iu++) {
    const u = uStart + (iu / uSteps) * (uEnd - uStart);
    for (let iw = 0; iw <= wSteps; iw++) {
      const wNorm = -1 + (iw / wSteps) * 2;
      const p = evalFlapPt(u, wNorm, 1);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSteps, iw / wSteps);
    }
  }
  const backOff = positions.length / 3;
  // Back face (-normal)
  for (let iu = 0; iu <= uSteps; iu++) {
    const u = uStart + (iu / uSteps) * (uEnd - uStart);
    for (let iw = 0; iw <= wSteps; iw++) {
      const wNorm = -1 + (iw / wSteps) * 2;
      const p = evalFlapPt(u, wNorm, -1);
      positions.push(p.x, p.y, p.z);
      uvs.push(iu / uSteps, iw / wSteps);
    }
  }

  // Verify front winding against perpDir
  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(positions[stride * 3], positions[stride * 3 + 1], positions[stride * 3 + 2]);
  const nTest = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const pBack = new THREE.Vector3(positions[backOff * 3], positions[backOff * 3 + 1], positions[backOff * 3 + 2]);
  const outRef = p0.clone().sub(pBack);
  const flip = nTest.dot(outRef) < 0;

  for (let iu = 0; iu < uSteps; iu++) {
    for (let iw = 0; iw < wSteps; iw++) {
      const a = iu * stride + iw;
      const b = a + 1;
      const c = (iu + 1) * stride + iw;
      const d = c + 1;
      if (!flip) {
        indices.push(a, b, c, b, d, c);
        indices.push(backOff + a, backOff + c, backOff + b, backOff + b, backOff + c, backOff + d);
      } else {
        indices.push(a, c, b, b, c, d);
        indices.push(backOff + a, backOff + b, backOff + c, backOff + b, backOff + d, backOff + c);
      }
    }
  }

  // Stitch perimeter edges watertight
  const stitch = (f0: number, f1: number, b0: number, b1: number) => {
    if (!flip) indices.push(f0, f1, b0, f1, b1, b0);
    else indices.push(f0, b0, f1, f1, b0, b1);
  };
  for (let iu = 0; iu < uSteps; iu++) {
    stitch((iu + 1) * stride, iu * stride, backOff + (iu + 1) * stride, backOff + iu * stride);
    stitch(
      iu * stride + wSteps,
      (iu + 1) * stride + wSteps,
      backOff + iu * stride + wSteps,
      backOff + (iu + 1) * stride + wSteps
    );
  }
  for (let iw = 0; iw < wSteps; iw++) {
    stitch(iw, iw + 1, backOff + iw, backOff + iw + 1);
    const e0 = uSteps * stride + iw;
    stitch(e0 + 1, e0, backOff + e0 + 1, backOff + e0);
  }

  let flapGeo = new THREE.BufferGeometry();
  flapGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  flapGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  flapGeo.setIndex(indices);
  flapGeo.computeVertexNormals();

  // In Stanford Type A, propagate a crisp branch dissection flap straight into the Brachiocephalic Artery!
  if (isTypeA) {
    const brachioCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.17 * s, 1.22 * s, 0.18 * s),
      new THREE.Vector3(-0.26 * s, 1.56 * s, 0.18 * s),
      new THREE.Vector3(-0.33 * s, 1.80 * s, 0.18 * s),
    ]);
    const bPos: number[] = [];
    const bUv: number[] = [];
    const bIdx: number[] = [];
    const bHalf = 0.076 * s;
    const bThick = 0.012 * s;
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      const fr = evalWindowFrame(brachioCurve, f, AORTA_WINDOW_DIR);
      const rScale = 1 - 0.15 * f;
      for (const sgn of [-1, 1]) {
        const p = fr.pos.clone().addScaledVector(fr.vBin, sgn * bHalf * rScale).addScaledVector(fr.uWin, bThick);
        bPos.push(p.x, p.y, p.z);
        bUv.push(f, sgn < 0 ? 0 : 1);
      }
    }
    const bBack = bPos.length / 3;
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      const fr = evalWindowFrame(brachioCurve, f, AORTA_WINDOW_DIR);
      const rScale = 1 - 0.15 * f;
      for (const sgn of [-1, 1]) {
        const p = fr.pos.clone().addScaledVector(fr.vBin, sgn * bHalf * rScale).addScaledVector(fr.uWin, -bThick);
        bPos.push(p.x, p.y, p.z);
        bUv.push(f, sgn < 0 ? 0 : 1);
      }
    }
    // Verify branch flap front winding against +uWin
    const bp0 = new THREE.Vector3(bPos[0], bPos[1], bPos[2]);
    const bp1 = new THREE.Vector3(bPos[3], bPos[4], bPos[5]);
    const bp2 = new THREE.Vector3(bPos[6], bPos[7], bPos[8]);
    const bNorm = new THREE.Vector3().subVectors(bp1, bp0).cross(new THREE.Vector3().subVectors(bp2, bp0));
    const bFlip = bNorm.dot(AORTA_WINDOW_DIR) < 0;
    for (let i = 0; i < 16; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (!bFlip) {
        bIdx.push(a, b, c, b, d, c);
        bIdx.push(bBack + a, bBack + c, bBack + b, bBack + b, bBack + c, bBack + d);
        bIdx.push(a, c, bBack + a, c, bBack + c, bBack + a);
        bIdx.push(b, bBack + b, d, d, bBack + b, bBack + d);
      } else {
        bIdx.push(a, c, b, b, c, d);
        bIdx.push(bBack + a, bBack + b, bBack + c, bBack + b, bBack + d, bBack + c);
        bIdx.push(a, bBack + a, c, c, bBack + a, bBack + c);
        bIdx.push(b, d, bBack + b, d, bBack + d, bBack + b);
      }
    }
    const branchFlap = new THREE.BufferGeometry();
    branchFlap.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    branchFlap.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
    branchFlap.setIndex(bIdx);
    branchFlap.computeVertexNormals();
    flapGeo = mergeBufferGeometries([flapGeo, branchFlap]);
  }

  // Intimal Entry Tear rolled crimson ring accent right at uStart!
  const tearPts: THREE.Vector3[] = [];
  const tearSteps = 20;
  for (let i = 0; i <= tearSteps; i++) {
    const f = i / tearSteps;
    const p = evalFlapPt(uStart + 0.008 * Math.sin(f * Math.PI), -0.78 + f * 1.56, 0);
    tearPts.push(p);
  }
  const entryTearGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(tearPts),
    24,
    0.028 * s,
    12,
    false
  );
  entryTearGeo.computeVertexNormals();

  // Translucent True Lumen (smaller, bright arterial) vs False Lumen (larger, darker burgundy + Beak Sign)
  const truePts: THREE.Vector3[] = [];
  const falsePts: THREE.Vector3[] = [];
  const colSamples = 32;
  for (let i = 0; i <= colSamples; i++) {
    const u = uStart + 0.02 + (i / colSamples) * (uEnd - uStart - 0.04);
    const fr = evalWindowFrame(curve, u, AORTA_WINDOW_DIR);
    const ang = flapAngleAt(u);
    const { rIn } = aortaRadiiAt(u, ang, s, false);
    const perpDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, -Math.sin(ang))
      .addScaledVector(fr.vBin, Math.cos(ang))
      .normalize();
    // True lumen sits on negative perpDir side (smaller, tighter)
    truePts.push(fr.pos.clone().addScaledVector(perpDir, -rIn * 0.56));
    // False lumen wraps outer positive perpDir side (larger, broader)
    falsePts.push(fr.pos.clone().addScaledVector(perpDir, rIn * 0.34));
  }

  const trueLumenGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(truePts),
    48,
    0.088 * s,
    14,
    false
  );
  trueLumenGeo.computeVertexNormals();

  const falseLumenGeo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(falsePts),
    48,
    0.132 * s,
    14,
    false
  );
  falseLumenGeo.computeVertexNormals();

  // Cobweb Sign: 6 slender pale-fibrous medial strands bridging across the False Lumen
  const strandGeos: THREE.BufferGeometry[] = [];
  const strandFracs = isTypeA ? [0.12, 0.28, 0.44, 0.62, 0.78, 0.90] : [0.14, 0.30, 0.48, 0.66, 0.80, 0.92];
  for (let idx = 0; idx < strandFracs.length; idx++) {
    const u = uStart + strandFracs[idx] * (uEnd - uStart);
    const fr = evalWindowFrame(curve, u, AORTA_WINDOW_DIR);
    const ang = flapAngleAt(u);
    const { rIn } = aortaRadiiAt(u, ang, s, false);
    const chordDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, Math.cos(ang))
      .addScaledVector(fr.vBin, Math.sin(ang))
      .normalize();
    const perpDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, -Math.sin(ang))
      .addScaledVector(fr.vBin, Math.cos(ang))
      .normalize();

    const wStart = (idx % 2 === 0 ? 0.35 : -0.30);
    const pFlap = evalFlapPt(u, wStart, 1);
    const pWall = fr.pos
      .clone()
      .addScaledVector(perpDir, rIn * 0.92)
      .addScaledVector(chordDir, wStart * rIn * 0.42);
    const pMid = pFlap.clone().lerp(pWall, 0.5).addScaledVector(fr.tangent, 0.025 * s);
    const strand = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([pFlap, pMid, pWall]),
      10,
      0.011 * s,
      8,
      false
    );
    strand.computeVertexNormals();
    strandGeos.push(strand);
  }
  const cobwebGeo = mergeBufferGeometries(strandGeos);

  return { flapGeo, entryTearGeo, trueLumenGeo, falseLumenGeo, cobwebGeo };
}

/**
 * Builds a thick, smooth Crescentic Intramural Hematoma (IMH) seated strictly inside
 * the aortic media along the lateral/posterior descending & distal arch wall
 * (smooth outer wall, crescentic inward luminal compression, ZERO dissection flap!).
 */
function buildImhCrescent(
  scale: number,
  uStart = 0.52,
  uEnd = 0.92,
  maxThickFrac = 0.48
): THREE.BufferGeometry {
  const s = scale;
  const curve = createAortaCenterline(s);
  const uSteps = 44;
  const arcSteps = 22;

  // Crescent centered along the posterolateral wall (phi ≈ 3.45 rad, visible cleanly inside cutaway!)
  const phiCenter = Math.PI * 1.12;
  const halfArcMax = 1.28; // ~146 deg crescentic circumferential span

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const ringVerts = (arcSteps + 1) * 2; // outer arc + inner arc

  for (let iu = 0; iu <= uSteps; iu++) {
    const fU = iu / uSteps;
    const u = uStart + fU * (uEnd - uStart);
    const envU = Math.sin(fU * Math.PI) ** 0.72;
    const fr = evalWindowFrame(curve, u, AORTA_WINDOW_DIR);
    const halfArc = Math.max(0.18, halfArcMax * (0.35 + 0.65 * envU));

    // Outer face hugging the inner adventitia/media boundary
    for (let j = 0; j <= arcSteps; j++) {
      const fA = j / arcSteps;
      const phi = phiCenter - halfArc + fA * (2 * halfArc);
      const { rIn, rOut } = aortaRadiiAt(u, phi, s, false);
      const rMediaOut = rOut - 0.012 * s;
      const r = rIn + (rMediaOut - rIn) * 0.72;
      const p = fr.pos
        .clone()
        .addScaledVector(fr.uWin, Math.cos(phi) * r)
        .addScaledVector(fr.vBin, Math.sin(phi) * r);
      positions.push(p.x, p.y, p.z);
      uvs.push(fU, fA);
    }

    // Inner face bulging smoothly inward into the aortic lumen (crescentic thickness > 5 mm!)
    for (let j = arcSteps; j >= 0; j--) {
      const fA = j / arcSteps;
      const phi = phiCenter - halfArc + fA * (2 * halfArc);
      const { rIn } = aortaRadiiAt(u, phi, s, false);
      const envArc = Math.sin(fA * Math.PI) ** 0.85;
      const thick = rIn * maxThickFrac * envU * envArc;
      const r = Math.max(0.05 * s, rIn - thick);
      const p = fr.pos
        .clone()
        .addScaledVector(fr.uWin, Math.cos(phi) * r)
        .addScaledVector(fr.vBin, Math.sin(phi) * r);
      positions.push(p.x, p.y, p.z);
      uvs.push(fU, fA);
    }
  }

  // Verify outward winding
  const midU = Math.floor(uSteps * 0.5);
  const midJ = Math.floor(arcSteps * 0.5);
  const tA = midU * ringVerts + midJ;
  const tB = midU * ringVerts + midJ + 1;
  const tC = (midU + 1) * ringVerts + midJ;
  const vA = new THREE.Vector3(positions[tA * 3], positions[tA * 3 + 1], positions[tA * 3 + 2]);
  const vB = new THREE.Vector3(positions[tB * 3], positions[tB * 3 + 1], positions[tB * 3 + 2]);
  const vC = new THREE.Vector3(positions[tC * 3], positions[tC * 3 + 1], positions[tC * 3 + 2]);
  const triN = new THREE.Vector3().subVectors(vB, vA).cross(new THREE.Vector3().subVectors(vC, vA));
  const cMid = curve.getPointAt(uStart + 0.5 * (uEnd - uStart));
  const flip = triN.dot(vA.clone().sub(cMid)) < 0;

  for (let iu = 0; iu < uSteps; iu++) {
    const r0 = iu * ringVerts;
    const r1 = (iu + 1) * ringVerts;
    for (let k = 0; k < ringVerts; k++) {
      const kNext = (k + 1) % ringVerts;
      const a = r0 + k;
      const b = r0 + kNext;
      const c = r1 + k;
      const d = r1 + kNext;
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
}

/**
 * Builds crisp arcuate bright bone-white Intimal Calcification plaques:
 * - For `IMH`: displaced INWARD along the inner luminal margin of the crescentic hematoma!
 * - For `PAU`: heavy irregular atherosclerotic intimal bed with a disrupted ulcer gap at u = 0.78!
 * - For `Aneurysm-Rupture`: stretched outer aneurysmal wall calcifications!
 */
function buildIntimalCalcifications(
  scale: number,
  mode: 'imh' | 'pau' | 'aneurysm'
): THREE.BufferGeometry {
  const s = scale;
  const curve = createAortaCenterline(s);
  const plaques: THREE.BufferGeometry[] = [];

  const configs: Array<{ u: number; phi: number; rOffset: number; sx: number; sy: number; sz: number }> =
    mode === 'imh'
      ? [
          // Displaced INWARD along the inner margin of the crescentic IMH!
          { u: 0.60, phi: 3.35, rOffset: -0.075, sx: 0.036, sy: 0.068, sz: 0.022 },
          { u: 0.66, phi: 3.65, rOffset: -0.095, sx: 0.042, sy: 0.075, sz: 0.024 },
          { u: 0.72, phi: 3.40, rOffset: -0.105, sx: 0.045, sy: 0.082, sz: 0.024 },
          { u: 0.77, phi: 3.82, rOffset: -0.090, sx: 0.038, sy: 0.070, sz: 0.022 },
          { u: 0.82, phi: 3.30, rOffset: -0.080, sx: 0.040, sy: 0.072, sz: 0.022 },
          { u: 0.87, phi: 3.55, rOffset: -0.058, sx: 0.034, sy: 0.060, sz: 0.020 },
        ]
      : mode === 'pau'
        ? [
            // Dense calcified atheroma surrounding the disrupted mid-descending PAU ulcer neck (u = 0.80)
            { u: 0.72, phi: 3.25, rOffset: -0.015, sx: 0.048, sy: 0.085, sz: 0.024 },
            { u: 0.75, phi: 3.65, rOffset: -0.014, sx: 0.045, sy: 0.075, sz: 0.024 },
            { u: 0.76, phi: 2.90, rOffset: -0.014, sx: 0.042, sy: 0.070, sz: 0.022 },
            { u: 0.84, phi: 3.30, rOffset: -0.015, sx: 0.048, sy: 0.082, sz: 0.024 },
            { u: 0.85, phi: 3.72, rOffset: -0.014, sx: 0.044, sy: 0.072, sz: 0.024 },
            { u: 0.80, phi: 2.65, rOffset: -0.014, sx: 0.040, sy: 0.078, sz: 0.022 },
            { u: 0.80, phi: 4.05, rOffset: -0.014, sx: 0.040, sy: 0.078, sz: 0.022 },
          ]
        : [
            // Stretched outer aneurysmal wall calcifications
            { u: 0.73, phi: 3.20, rOffset: 0.038, sx: 0.055, sy: 0.092, sz: 0.024 },
            { u: 0.78, phi: 3.85, rOffset: 0.042, sx: 0.062, sy: 0.105, sz: 0.026 },
            { u: 0.82, phi: 2.75, rOffset: 0.040, sx: 0.058, sy: 0.095, sz: 0.024 },
            { u: 0.86, phi: 3.45, rOffset: 0.040, sx: 0.055, sy: 0.088, sz: 0.024 },
            { u: 0.89, phi: 4.10, rOffset: 0.036, sx: 0.048, sy: 0.076, sz: 0.022 },
          ];

  for (const cfg of configs) {
    const fr = evalWindowFrame(curve, cfg.u, AORTA_WINDOW_DIR);
    const { rIn } = aortaRadiiAt(cfg.u, cfg.phi, s, mode === 'aneurysm');
    const r = Math.max(0.06 * s, rIn + cfg.rOffset * s);
    const radDir = new THREE.Vector3()
      .addScaledVector(fr.uWin, Math.cos(cfg.phi))
      .addScaledVector(fr.vBin, Math.sin(cfg.phi))
      .normalize();
    const tangCirc = new THREE.Vector3().crossVectors(fr.tangent, radDir).normalize();
    const center = fr.pos.clone().addScaledVector(radDir, r);

    const g = new THREE.SphereGeometry(1, 12, 10);
    g.scale(cfg.sx * s, cfg.sy * s, cfg.sz * s);
    const mat = new THREE.Matrix4().makeBasis(tangCirc, fr.tangent, radDir);
    g.applyMatrix4(mat);
    g.translate(center.x, center.y, center.z);
    g.computeVertexNormals();
    plaques.push(g);
  }

  return mergeBufferGeometries(plaques);
}

/**
 * Builds the unmistakable Mushroom-Shaped / Collar-Button Penetrating Atherosclerotic Ulcer (PAU)
 * piercing directly out of the mid-descending thoracic aortic lumen through calcified atheroma
 * into the media/adventitia!
 */
function buildPauMushroomCrater(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const curve = createAortaCenterline(s);
  const uPau = 0.80;
  const phiPau = Math.PI * 1.08; // Lateral-left posterolateral wall — visible cleanly from LAO & AP!
  const fr = evalWindowFrame(curve, uPau, AORTA_WINDOW_DIR);
  const { rIn, rOut } = aortaRadiiAt(uPau, phiPau, s, false);
  const outDir = new THREE.Vector3()
    .addScaledVector(fr.uWin, Math.cos(phiPau))
    .addScaledVector(fr.vBin, Math.sin(phiPau))
    .normalize();

  const pNeckIn = fr.pos.clone().addScaledVector(outDir, rIn - 0.04 * s);
  const pNeckOut = fr.pos.clone().addScaledVector(outDir, rOut + 0.07 * s);
  const pCap = fr.pos.clone().addScaledVector(outDir, rOut + 0.17 * s);

  const pauSdf: SdfFn = (x, y, z) => {
    // Narrow ulcerated intimal neck piercing the atheroma
    const dNeck = sdTaperedCapsule(
      x, y, z,
      pNeckIn.x, pNeckIn.y, pNeckIn.z,
      pNeckOut.x, pNeckOut.y, pNeckOut.z,
      0.068 * s, 0.056 * s
    );
    // Broad mushroom / collar-button outpouching crater bulging beyond outer contour
    const dCap = sdEllipsoid(
      x, y, z,
      pCap.x, pCap.y, pCap.z,
      0.135 * s, 0.165 * s, 0.145 * s
    );
    // Subtle luminal crater mouth dimple
    const dMouth = sdSphere(x, y, z, pNeckIn.x, pNeckIn.y, pNeckIn.z, 0.082 * s);
    return smin(smin(dNeck, dCap, 0.065 * s), dMouth, 0.045 * s);
  };

  const c = pNeckOut;
  const pad = 0.42 * s;
  return extractSurfaceNets(
    pauSdf,
    [c.x - pad, c.y - pad, c.z - pad],
    [c.x + pad, c.y + pad, c.z + pad],
    34,
    34,
    34
  );
}

/**
 * Builds the massive, organic crimson-purple Saddle Pulmonary Embolus (PE)
 * straddling the Main Pulmonary Artery bifurcation carina and extending as
 * undulating thromboembolic arms deep into BOTH Right & Left Pulmonary Arteries!
 */
function buildSaddlePeThrombus(scale = 1.0): THREE.BufferGeometry {
  const s = scale;

  const peSdf: SdfFn = (x, y, z) => {
    // Central bulky saddle body draped straight across the bifurcation carina
    const dCarina = sdEllipsoid(x, y, z, 0.14 * s, 0.34 * s, 0.14 * s, 0.21 * s, 0.17 * s, 0.17 * s);
    // Proximal MPA tail dangling slightly down into the dilated main PA trunk
    const dMpaTail = sdTaperedCapsule(
      x, y, z,
      0.16 * s, 0.30 * s, 0.16 * s,
      0.18 * s, 0.02 * s, 0.36 * s,
      0.145 * s, 0.105 * s
    );
    // Right PA occlusive thromboembolic arm (serpentine, extending into right interlobar branch!)
    const dRpa1 = sdTaperedCapsule(
      x, y, z,
      0.08 * s, 0.34 * s, 0.12 * s,
      -0.44 * s, 0.25 * s, -0.14 * s,
      0.165 * s, 0.148 * s
    );
    const dRpa2 = sdTaperedCapsule(
      x, y, z,
      -0.44 * s, 0.25 * s, -0.14 * s,
      -0.88 * s, 0.15 * s, -0.12 * s,
      0.142 * s, 0.105 * s
    );
    // Left PA occlusive thromboembolic arm (arching into left main & lobar PA!)
    const dLpa1 = sdTaperedCapsule(
      x, y, z,
      0.20 * s, 0.36 * s, 0.14 * s,
      0.64 * s, 0.42 * s, 0.04 * s,
      0.160 * s, 0.142 * s
    );
    const dLpa2 = sdTaperedCapsule(
      x, y, z,
      0.64 * s, 0.42 * s, 0.04 * s,
      0.96 * s, 0.29 * s, -0.09 * s,
      0.138 * s, 0.096 * s
    );

    let d = smin(dCarina, dMpaTail, 0.09 * s);
    d = smin(d, smin(dRpa1, dRpa2, 0.07 * s), 0.09 * s);
    d = smin(d, smin(dLpa1, dLpa2, 0.07 * s), 0.09 * s);
    // Subtle organic clot lobulation so it reads as fresh layered thrombus, not a smooth pipe
    const lobule = 0.015 * s * Math.sin(x * 16.0) * Math.cos(y * 14.0 + z * 12.0);
    return d + lobule;
  };

  return extractSurfaceNets(
    peSdf,
    [-1.10 * s, -0.22 * s, -0.42 * s],
    [1.18 * s, 0.72 * s, 0.62 * s],
    64,
    40,
    42
  );
}

/**
 * Builds the thick Laminated Crescentic Mural Thrombus lining the Descending Thoracic
 * Aortic Aneurysm + the glowing crimson Hyperdense Crescent Sign of impending rupture
 * + the translucent Periaortic Mediastinal Hematoma!
 */
function buildAneurysmPathology(scale = 1.0): {
  muralThrombusGeo: THREE.BufferGeometry;
  hyperdenseCrescentGeo: THREE.BufferGeometry;
  periaorticHematomaGeo: THREE.BufferGeometry;
} {
  const s = scale;
  const curve = createAortaCenterline(s);
  const uStart = 0.69;
  const uEnd = 0.93;
  const uSteps = 40;
  const arcSteps = 26;
  const phiCenter = Math.PI * 1.16;
  const halfArcMax = 1.48;

  // 1. Thick Laminated Mural Thrombus (fills posterolateral aneurysmal sac, sparing narrow central flow lumen)
  const buildCrescentLayer = (
    innerFrac: number,
    outerFrac: number,
    arcScale: number,
    uPad: number
  ): THREE.BufferGeometry => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const ringVerts = (arcSteps + 1) * 2;
    const u0 = uStart + uPad;
    const u1 = uEnd - uPad;

    for (let iu = 0; iu <= uSteps; iu++) {
      const fU = iu / uSteps;
      const u = u0 + fU * (u1 - u0);
      const envU = Math.sin(fU * Math.PI) ** 0.78;
      const fr = evalWindowFrame(curve, u, AORTA_WINDOW_DIR);
      const halfArc = Math.max(0.22, halfArcMax * arcScale * (0.40 + 0.60 * envU));

      // Outer wall of layer
      for (let j = 0; j <= arcSteps; j++) {
        const fA = j / arcSteps;
        const phi = phiCenter - halfArc + fA * (2 * halfArc);
        const { rIn } = aortaRadiiAt(u, phi, s, true);
        const rNormal = 0.215 * s;
        const sacDepth = Math.max(0.03 * s, rIn - rNormal);
        const r = rNormal + sacDepth * (innerFrac + (outerFrac - innerFrac) * Math.sin(fA * Math.PI) ** 0.45);
        const p = fr.pos
          .clone()
          .addScaledVector(fr.uWin, Math.cos(phi) * r)
          .addScaledVector(fr.vBin, Math.sin(phi) * r);
        pos.push(p.x, p.y, p.z);
        uv.push(fU, fA);
      }

      // Inner luminal margin of layer
      for (let j = arcSteps; j >= 0; j--) {
        const fA = j / arcSteps;
        const phi = phiCenter - halfArc + fA * (2 * halfArc);
        const { rIn } = aortaRadiiAt(u, phi, s, true);
        const rNormal = 0.215 * s;
        const sacDepth = Math.max(0.03 * s, rIn - rNormal);
        const r = rNormal + sacDepth * (innerFrac * (0.35 + 0.65 * (1 - envU * Math.sin(fA * Math.PI))));
        const p = fr.pos
          .clone()
          .addScaledVector(fr.uWin, Math.cos(phi) * r)
          .addScaledVector(fr.vBin, Math.sin(phi) * r);
        pos.push(p.x, p.y, p.z);
        uv.push(fU, fA);
      }
    }

    const midU = Math.floor(uSteps * 0.5);
    const midJ = Math.floor(arcSteps * 0.5);
    const tA = midU * ringVerts + midJ;
    const tB = midU * ringVerts + midJ + 1;
    const tC = (midU + 1) * ringVerts + midJ;
    const vA = new THREE.Vector3(pos[tA * 3], pos[tA * 3 + 1], pos[tA * 3 + 2]);
    const vB = new THREE.Vector3(pos[tB * 3], pos[tB * 3 + 1], pos[tB * 3 + 2]);
    const vC = new THREE.Vector3(pos[tC * 3], pos[tC * 3 + 1], pos[tC * 3 + 2]);
    const triN = new THREE.Vector3().subVectors(vB, vA).cross(new THREE.Vector3().subVectors(vC, vA));
    const flip = triN.dot(vA.clone().sub(curve.getPointAt((u0 + u1) * 0.5))) < 0;

    for (let iu = 0; iu < uSteps; iu++) {
      const r0 = iu * ringVerts;
      const r1 = (iu + 1) * ringVerts;
      for (let k = 0; k < ringVerts; k++) {
        const kNext = (k + 1) % ringVerts;
        const a = r0 + k;
        const b = r0 + kNext;
        const c = r1 + k;
        const d = r1 + kNext;
        if (!flip) idx.push(a, b, c, b, d, c);
        else idx.push(a, c, b, b, c, d);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  const muralThrombusGeo = buildCrescentLayer(0.08, 0.94, 1.0, 0.0);

  // 2. Hyperdense Crescent Sign (vivid acute blood dissecting through outer mural thrombus!)
  const hyperdenseCrescentGeo = buildCrescentLayer(0.72, 0.98, 0.72, 0.045);

  // 3. Periaortic Mediastinal Hematoma (translucent irregular blood cloud hugging posterolateral sac)
  const midPt = curve.getPointAt(0.81);
  const hemaSdf: SdfFn = (x, y, z) => {
    const h1 = sdEllipsoid(x, y, z, midPt.x + 0.52 * s, midPt.y + 0.05 * s, midPt.z - 0.34 * s, 0.38 * s, 0.58 * s, 0.36 * s);
    const h2 = sdEllipsoid(x, y, z, midPt.x + 0.26 * s, midPt.y - 0.24 * s, midPt.z - 0.52 * s, 0.40 * s, 0.48 * s, 0.30 * s);
    const h3 = sdEllipsoid(x, y, z, midPt.x + 0.62 * s, midPt.y - 0.30 * s, midPt.z - 0.14 * s, 0.26 * s, 0.36 * s, 0.28 * s);
    let d = smin(smin(h1, h2, 0.16 * s), h3, 0.14 * s);
    // Carve out the inner aneurysmal lumen space so hematoma strictly hugs outside the wall!
    const dAortaVoid = sdEllipsoid(x, y, z, midPt.x, midPt.y, midPt.z, 0.56 * s, 0.68 * s, 0.56 * s);
    d = smax(d, -dAortaVoid, 0.08 * s);
    return d;
  };

  const periaorticHematomaGeo = extractSurfaceNets(
    hemaSdf,
    [midPt.x - 0.25 * s, midPt.y - 0.90 * s, midPt.z - 0.98 * s],
    [midPt.x + 1.08 * s, midPt.y + 0.80 * s, midPt.z + 0.28 * s],
    38,
    44,
    38
  );

  return { muralThrombusGeo, hyperdenseCrescentGeo, periaorticHematomaGeo };
}

// ============================================================================
// 5. Master Studio Part Assembler: buildAortaPartSpecs(typeId)
//    'primary'   = Thoracic Aorta + Arch Branches + Dissection Flaps / IMH / PAU / Aneurysm
//    'secondary' = Pulmonary Artery Bifurcation + Saddle PE + RV/LV Ventricular Base
// ============================================================================

export function buildAortaPartSpecs(typeId: string): SculptedPartSpec[] {
  const S = 1.0;
  const specs: SculptedPartSpec[] = [];

  const isNormal = typeId === 'Normal';
  const isTypeA = typeId === 'Stanford-A';
  const isTypeB = typeId === 'Stanford-B';
  const isImh = typeId === 'IMH';
  const isPau = typeId === 'PAU';
  const isSaddlePe = typeId === 'Saddle-PE';
  const isAneurysm = typeId === 'Aneurysm-Rupture';

  // --------------------------------------------------------------------------
  // PRIMARY GROUP ('primary'): Thoracic Aorta, Arch Branches & Aortic Pathology
  // --------------------------------------------------------------------------
  const aortaShell = buildAorticArchCutaway(S, isAneurysm, isTypeA);
  specs.push({
    id: 'thoracic-aorta-shell',
    label: isAneurysm
      ? 'Fusiform Descending Aortic Aneurysm (> 6 cm)'
      : 'Thoracic Aorta & Great Vessels (Cutaway)',
    corticalGeo: aortaShell,
    cancellousGeo: null,
    colorHex: isSaddlePe ? '#c86862' : '#c65a54',
    defaultColorHex: isSaddlePe ? '#c86862' : '#c65a54',
    opacity: isSaddlePe ? 0.26 : undefined,
    explodePos: [0.36, 0.22, -0.18],
    anatomicalGroup: 'primary',
  });

  // Semilunar Aortic Valve Cusps inside the Sinuses of Valsalva (visible in open root!)
  if (!isSaddlePe) {
    specs.push({
      id: 'aortic-valve-cusps',
      label: 'Aortic Valve Cusps (Sinuses of Valsalva)',
      corticalGeo: buildAorticValveCusps(S),
      cancellousGeo: null,
      colorHex: '#f0e2cf',
      defaultColorHex: '#f0e2cf',
      explodePos: [0.16, -0.18, 0.22],
      anatomicalGroup: 'primary',
    });
  }

  // Stanford Type A or Stanford Type B Intimal Dissection Assembly
  if (isTypeA || isTypeB) {
    const dis = buildDissectionFlapAssembly(S, isTypeA);
    const flapDisp: [number, number, number] = isTypeA ? [0.18, 0.06, 0.24] : [0.26, -0.02, 0.22];

    specs.push({
      id: 'intimal-dissection-flap',
      label: isTypeA
        ? 'Ascending-to-Arch Intimal Dissection Flap'
        : 'Descending Intimal Dissection Flap (Distal to LSCA)',
      corticalGeo: dis.flapGeo,
      cancellousGeo: null,
      colorHex: '#f0cb78',
      defaultColorHex: '#f0cb78',
      displacedPos: flapDisp,
      explodePos: [0.46, 0.16, 0.36],
      pinSublabel: isTypeA ? 'Surgical Emergency · Arch Extension' : 'Starts Distal to LSCA',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'intimal-entry-tear',
      label: isTypeA ? 'Ascending Intimal Entry Tear' : 'Isthmic Intimal Entry Tear',
      corticalGeo: dis.entryTearGeo,
      cancellousGeo: null,
      colorHex: '#e63c4c',
      defaultColorHex: '#e63c4c',
      displacedPos: flapDisp,
      explodePos: [0.42, 0.22, 0.44],
      pinSublabel: 'Primary Entry Tear',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'true-lumen-core',
      label: 'True Lumen (Smaller, Bright Contrast)',
      corticalGeo: dis.trueLumenGeo,
      cancellousGeo: null,
      colorHex: '#ff6464',
      defaultColorHex: '#ff6464',
      opacity: 0.30,
      explodePos: [0.18, 0.08, 0.18],
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'false-lumen-column',
      label: 'False Lumen (Larger, Beak Sign)',
      corticalGeo: dis.falseLumenGeo,
      cancellousGeo: null,
      colorHex: '#6e1934',
      defaultColorHex: '#6e1934',
      opacity: 0.36,
      displacedPos: [flapDisp[0] * 0.65, flapDisp[1] * 0.65, flapDisp[2] * 0.65],
      explodePos: [0.58, 0.12, -0.08],
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'cobweb-sign-strands',
      label: 'Cobweb Sign (False Lumen Medial Strands)',
      corticalGeo: dis.cobwebGeo,
      cancellousGeo: null,
      colorHex: '#efe0c8',
      defaultColorHex: '#efe0c8',
      displacedPos: flapDisp,
      explodePos: [0.54, 0.16, 0.24],
      pinSublabel: 'Cobweb Sign · False Lumen',
      isPathologyAccent: true,
      anatomicalGroup: 'primary',
    });
  }

  // Intramural Hematoma (IMH) — Crescentic Media Hemorrhage + Displaced Intimal Calcifications
  if (isImh) {
    specs.push({
      id: 'imh-crescent-hematoma',
      label: 'Crescentic Intramural Hematoma (> 5 mm)',
      corticalGeo: buildImhCrescent(S, 0.52, 0.92, 0.48),
      cancellousGeo: null,
      colorHex: '#a32136',
      defaultColorHex: '#a32136',
      displacedPos: [0.26, 0.02, 0.20],
      explodePos: [0.64, 0.08, 0.18],
      pinSublabel: 'Hyperdense on Non-Contrast CT · No Flap',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'imh-displaced-calcifications',
      label: 'Inwardly Displaced Intimal Calcifications',
      corticalGeo: buildIntimalCalcifications(S, 'imh'),
      cancellousGeo: null,
      colorHex: '#f5efe0',
      defaultColorHex: '#f5efe0',
      displacedPos: [0.22, 0.02, 0.24],
      explodePos: [0.44, 0.08, 0.36],
      pinSublabel: 'Displaced Inward by Wall Hematoma',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });
  }

  // Penetrating Atherosclerotic Ulcer (PAU) — Mushroom Crater + Calcified Atheroma + Focal IMH
  if (isPau) {
    specs.push({
      id: 'pau-mushroom-crater',
      label: 'Penetrating Atherosclerotic Ulcer Crater',
      corticalGeo: buildPauMushroomCrater(S),
      cancellousGeo: null,
      colorHex: '#e6454e',
      defaultColorHex: '#e6454e',
      displacedPos: [0.28, 0.02, 0.18],
      displacedScale: [1.08, 1.08, 1.08],
      explodePos: [0.74, 0.04, 0.12],
      pinSublabel: 'Mushroom Outpouching Through Media',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'pau-focal-imh',
      label: 'Focal Perilesional Intramural Hematoma',
      corticalGeo: buildImhCrescent(S, 0.69, 0.89, 0.36),
      cancellousGeo: null,
      colorHex: '#8c1d30',
      defaultColorHex: '#8c1d30',
      displacedPos: [0.20, 0.0, 0.14],
      explodePos: [0.58, 0.02, 0.12],
      isPathologyAccent: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'pau-calcified-atheroma',
      label: 'Disrupted Calcified Atherosclerotic Plaque',
      corticalGeo: buildIntimalCalcifications(S, 'pau'),
      cancellousGeo: null,
      colorHex: '#f2ead8',
      defaultColorHex: '#f2ead8',
      displacedPos: [0.16, 0.0, 0.18],
      explodePos: [0.46, 0.02, 0.28],
      pinSublabel: 'Ulcerated Calcified Intima',
      isPathologyAccent: true,
      anatomicalGroup: 'primary',
    });
  }

  // Descending Thoracic Aortic Aneurysm (> 5.5–6.0 cm) & Impending Rupture
  if (isAneurysm) {
    const aneu = buildAneurysmPathology(S);

    specs.push({
      id: 'aneurysm-mural-thrombus',
      label: 'Laminated Crescentic Mural Thrombus',
      corticalGeo: aneu.muralThrombusGeo,
      cancellousGeo: null,
      colorHex: '#7e3642',
      defaultColorHex: '#7e3642',
      displacedPos: [0.30, 0.0, 0.24],
      explodePos: [0.68, -0.06, 0.24],
      pinSublabel: 'Eccentric Laminated Sac Thrombus',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'hyperdense-crescent-sign',
      label: 'Hyperdense Crescent Sign (Impending Rupture)',
      corticalGeo: aneu.hyperdenseCrescentGeo,
      cancellousGeo: null,
      colorHex: '#ff4b42',
      defaultColorHex: '#ff4b42',
      displacedPos: [0.34, 0.0, 0.28],
      explodePos: [0.84, -0.06, 0.28],
      pinSublabel: 'Acute Hemorrhage Into Mural Thrombus',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'aneurysm-outer-calcifications',
      label: 'Disrupted Aneurysmal Wall Calcifications',
      corticalGeo: buildIntimalCalcifications(S, 'aneurysm'),
      cancellousGeo: null,
      colorHex: '#f2ebdc',
      defaultColorHex: '#f2ebdc',
      explodePos: [0.56, -0.06, -0.10],
      anatomicalGroup: 'primary',
    });

    specs.push({
      id: 'periaortic-mediastinal-hematoma',
      label: 'Periaortic Mediastinal Hematoma',
      corticalGeo: aneu.periaorticHematomaGeo,
      cancellousGeo: null,
      colorHex: '#a31e36',
      defaultColorHex: '#a31e36',
      opacity: 0.42,
      displacedScale: [1.08, 1.06, 1.08],
      explodePos: [0.92, -0.10, -0.34],
      pinSublabel: 'Contained Periaortic Rupture Blood',
      isPathologyAccent: true,
      anatomicalGroup: 'primary',
    });
  }

  // --------------------------------------------------------------------------
  // SECONDARY GROUP ('secondary'): Pulmonary Artery Bifurcation, Saddle PE & RV/LV
  // --------------------------------------------------------------------------
  const paOpenWindow = isNormal || isSaddlePe;
  const paGeo = buildPulmonaryTree(S, isSaddlePe, paOpenWindow);
  specs.push({
    id: 'pulmonary-artery-tree',
    label: isSaddlePe
      ? 'Dilated Pulmonary Artery Bifurcation (Cutaway)'
      : 'Main, Right & Left Pulmonary Arteries',
    corticalGeo: paGeo,
    cancellousGeo: null,
    colorHex: '#5278a8',
    defaultColorHex: '#5278a8',
    opacity: paOpenWindow ? undefined : 0.22,
    explodePos: [-0.42, -0.10, 0.48],
    anatomicalGroup: 'secondary',
  });

  // Massive Saddle Pulmonary Embolus straddling MPA -> RPA & LPA
  if (isSaddlePe) {
    specs.push({
      id: 'saddle-pe-thrombus',
      label: 'Saddle Pulmonary Embolus (MPA → RPA & LPA)',
      corticalGeo: buildSaddlePeThrombus(S),
      cancellousGeo: null,
      colorHex: '#961b3f',
      defaultColorHex: '#961b3f',
      displacedPos: [0.0, 0.08, 0.42],
      displacedScale: [1.05, 1.05, 1.05],
      explodePos: [-0.26, 0.14, 0.86],
      pinSublabel: 'Straddling PA Carina · Massive PE',
      isPathologyAccent: true,
      isCutoutFragment: true,
      anatomicalGroup: 'secondary',
    });
  }

  // Translucent Right & Left Ventricular Base Silhouette (shows RV/LV > 1.0 & septal bowing in Saddle-PE!)
  const chambers = buildVentricularChambers(S, isSaddlePe);
  specs.push({
    id: 'right-ventricle-base',
    label: isSaddlePe ? 'Dilated Right Ventricle (RV/LV > 1.2)' : 'Right Ventricle Base Silhouette',
    corticalGeo: chambers.rvGeo,
    cancellousGeo: null,
    colorHex: isSaddlePe ? '#d4586a' : '#5878a8',
    defaultColorHex: isSaddlePe ? '#d4586a' : '#5878a8',
    opacity: isSaddlePe ? 0.44 : 0.18,
    displacedScale: isSaddlePe ? [1.09, 1.05, 1.09] : [1, 1, 1],
    explodePos: [-0.36, -0.46, 0.44],
    pinSublabel: isSaddlePe ? 'RV Strain · RV/LV > 1.0' : undefined,
    isPathologyAccent: isSaddlePe,
    anatomicalGroup: 'secondary',
  });

  specs.push({
    id: 'left-ventricle-base',
    label: isSaddlePe ? 'Compressed D-Shaped Left Ventricle' : 'Left Ventricle Base Silhouette',
    corticalGeo: chambers.lvGeo,
    cancellousGeo: null,
    colorHex: '#b85c62',
    defaultColorHex: '#b85c62',
    opacity: isSaddlePe ? 0.30 : 0.16,
    explodePos: [0.22, -0.48, 0.22],
    anatomicalGroup: 'secondary',
  });

  if (chambers.septumGeo) {
    specs.push({
      id: 'bowed-iv-septum',
      label: 'Leftward Bowed Interventricular Septum',
      corticalGeo: chambers.septumGeo,
      cancellousGeo: null,
      colorHex: '#eb9d4c',
      defaultColorHex: '#eb9d4c',
      displacedPos: [0.06, 0.0, -0.04],
      explodePos: [0.08, -0.44, 0.32],
      pinSublabel: 'D-Shaped LV Septal Bowing',
      isPathologyAccent: true,
      anatomicalGroup: 'secondary',
    });
  }

  return specs;
}
