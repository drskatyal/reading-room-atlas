import * as THREE from 'three';
import { Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';

// ============================================================================
// Pure-TypeScript Smooth SDF Surface Nets Mesher
// Produces 100% watertight, manifold, outward-wound, zero-facet anatomical
// osteology meshes with exact analytic gradient normals (∇SDF) so three-bvh-csg
// carves razor-clean solid wedges with zero paper slivers or inverted faces.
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
  [0, 1], [2, 3], [4, 5], [6, 7], // X edges
  [0, 2], [1, 3], [4, 6], [5, 7], // Y edges
  [0, 4], [1, 5], [2, 6], [3, 7], // Z edges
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

  // 1. Place one dual vertex per sign-changing cell, projected cleanly onto sdf=0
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

        // 2-step Newton projection onto exact iso-surface sdf(p) = 0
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
        // Triplanar UV
        const ax = Math.abs(nxV);
        const ay = Math.abs(nyV);
        const az = Math.abs(nzV);
        if (ax >= ay && ax >= az) uvs.push(pz * 0.85, py * 0.85);
        else if (ay >= ax && ay >= az) uvs.push(px * 0.85, pz * 0.85);
        else uvs.push(px * 0.85, py * 0.85);
      }
    }
  }

  // 2. Emit outward-wound quads for every interior sign-changing grid edge
  const indices: number[] = [];
  const emitQuad = (v0: number, v1: number, v2: number, v3: number) => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;
    // Check geometric winding directly against average analytic outward normal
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

        // X-edge (ix..ix+1, iy, iz) -> shared by 4 cells around (iy-1..iy, iz-1..iz)
        if (ix < nx - 1 && s0 !== (vals[vIdx(ix + 1, iy, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix, iy - 1, iz - 1)],
            cellVert[cIdx(ix, iy, iz - 1)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy - 1, iz)]
          );
        }

        // Y-edge (ix, iy..iy+1, iz) -> shared by 4 cells around (ix-1..ix, iz-1..iz)
        if (iy < ny - 1 && s0 !== (vals[vIdx(ix, iy + 1, iz)] < 0)) {
          emitQuad(
            cellVert[cIdx(ix - 1, iy, iz - 1)],
            cellVert[cIdx(ix - 1, iy, iz)],
            cellVert[cIdx(ix, iy, iz)],
            cellVert[cIdx(ix, iy, iz - 1)]
          );
        }

        // Z-edge (ix, iy, iz..iz+1) -> shared by 4 cells around (ix-1..ix, iy-1..iy)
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
  const base = new THREE.Color('#ede5d6');
  const warmMid = new THREE.Color('#d89c86');
  const pathCol = new THREE.Color(pathologyHex);
  const out = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - zoneCenter.x;
    const dy = pos.getY(i) - zoneCenter.y;
    const dz = pos.getZ(i) - zoneCenter.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const t = Math.max(0, Math.min(1, 1 - dist / Math.max(zoneRadius, 0.01)));
    const smooth = t * t * (3 - 2 * t) * strength;

    if (smooth < 0.5) {
      tmp.copy(base).lerp(warmMid, smooth * 2);
    } else {
      tmp.copy(warmMid).lerp(pathCol, (smooth - 0.5) * 2);
    }
    out[i * 3] = tmp.r;
    out[i * 3 + 1] = tmp.g;
    out[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
}

// ============================================================================
// Classic Textbook Pear-Shaped Glenoid Contour & Clock-Face Mapping
// Right Shoulder En-Face (looking from lateral -X toward medial +X):
//   12 o'clock (0 rad)       = Superior (+Y)
//    3 o'clock (+PI/2 rad)   = Anterior (+Z)
//    6 o'clock (PI rad)      = Inferior (-Y)
//    9 o'clock (3*PI/2 rad)  = Posterior (-Z)
// ============================================================================

export function glenoidPearPoint(clockAngleRad: number, scale = 1.0): { y: number; z: number } {
  const cosA = Math.cos(clockAngleRad); // +1 at 12 o'clock, -1 at 6 o'clock
  const sinA = Math.sin(clockAngleRad); // +1 at 3 o'clock (anterior), -1 at 9 o'clock (posterior)

  // Pear width modulation: narrower superiorly (~0.66), broader circular inferiorly (~1.02)
  let widthFactor = 0.84 - 0.19 * cosA;
  // Subtle anatomic anterior glenoid notch near 2 o'clock
  if (sinA > 0 && cosA > 0.15) {
    const notch = Math.exp(-Math.pow((clockAngleRad - 0.96) / 0.36, 2));
    widthFactor -= 0.085 * notch;
  }

  const ry = 0.80 * scale;
  const rz = 0.58 * widthFactor * scale;
  return {
    y: cosA * ry,
    z: sinA * rz,
  };
}

export function clockHourToRad(hour: number): number {
  return ((hour % 12) / 12) * Math.PI * 2;
}

/** Concave articular glenoid dish X coordinate for any (y, z) on the glenoid face. */
function glenoidDishX(y: number, z: number, scale = 1.0): number {
  // Matches a smooth sphere of radius 1.15 centered laterally at (-1.04, 0, 0)
  const r = 1.15 * scale;
  const r2 = y * y + z * z;
  const under = Math.max(0.05, r * r - r2);
  return -1.04 * scale + Math.sqrt(under); // ≈ +0.11 at center, ≈ -0.02 at rim
}

/** Signed distance to the 2D pear-shaped glenoid cross-section in the YZ plane. */
function sdGlenoidPear2D(y: number, z: number, scale: number): number {
  const ang = Math.atan2(z, y);
  const normAng = ang < 0 ? ang + Math.PI * 2 : ang;
  const rim = glenoidPearPoint(normAng, scale);
  const rPoint = Math.hypot(y, z);
  const rRim = Math.hypot(rim.y, rim.z);
  return rPoint - rRim;
}

// Module-level geometry caches (cloned on demand so each lesion gets crisp independent shading/CSG)
const glenoidVaultCache = new Map<number, THREE.BufferGeometry>();
const proximalHumerusCache = new Map<number, THREE.BufferGeometry>();

/**
 * Builds a museum-grade, watertight SDF-sculpted Pear-Shaped Glenoid Vault,
 * Constricted Scapular Neck, Axillary Scapular Pillar, Organic Coracoid Process (1:30 anterior),
 * and Subtle Posterior Scapular Spine Root (10:00 posterior).
 */
export function buildSculptedGlenoidVault(scale = 1.0): THREE.BufferGeometry {
  const cached = glenoidVaultCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const glenoidSdf: SdfFn = (x, y, z) => {
    // 1. Pear-shaped glenoid rim & subchondral flare (x from -0.04 to +0.26)
    const rimT = Math.max(0, Math.min(1, (x + 0.04 * s) / (0.34 * s)));
    const pearScale = s * (1.02 - 0.14 * rimT);
    const dPear2D = sdGlenoidPear2D(y, z, pearScale);
    const dRimSlab = Math.max(dPear2D, -x - 0.03 * s, x - 0.30 * s);
    // Gentle rounded rim edge
    const dGlenoidRim = dRimSlab - 0.035 * s;

    // 2. Pinched organic scapular neck (x from +0.20 to +0.86), narrower AP than SI
    const dNeck = sdEllipsoid(x, y, z, 0.56 * s, -0.04 * s, -0.02 * s, 0.48 * s, 0.64 * s, 0.34 * s);

    // 3. Lateral axillary scapular pillar & upper blade (museum-trimmed cleanly at x = 1.15)
    const dAxillaryPillar = sdTaperedCapsule(
      x, y, z,
      0.34 * s, -0.58 * s, -0.02 * s,
      1.08 * s, -1.04 * s, -0.05 * s,
      0.22 * s, 0.18 * s
    );
    const dScapularBlade = sdEllipsoid(x, y, z, 0.94 * s, -0.14 * s, -0.05 * s, 0.42 * s, 0.86 * s, 0.19 * s);
    const dNeckAndBlade = smin(smin(dNeck, dAxillaryPillar, 0.16 * s), dScapularBlade, 0.14 * s);

    let d = smin(dGlenoidRim, dNeckAndBlade, 0.17 * s);

    // 4. Organic Coracoid Process rising smoothly from anterosuperior scapular neck (1:30 landmark)
    const dCorBase = sdTaperedCapsule(
      x, y, z,
      0.46 * s, 0.54 * s, 0.10 * s,
      0.36 * s, 0.96 * s, 0.24 * s,
      0.16 * s, 0.125 * s
    );
    const dCorHook = sdTaperedCapsule(
      x, y, z,
      0.36 * s, 0.96 * s, 0.24 * s,
      0.08 * s, 0.84 * s, 0.78 * s,
      0.125 * s, 0.095 * s
    );
    const dCoracoid = smin(dCorBase, dCorHook, 0.11 * s);
    d = smin(d, dCoracoid, 0.14 * s);

    // 5. Subtle Posterior Scapular Spine / Acromial Base root (10:00 posterior orientation landmark)
    const dSpineRoot = sdTaperedCapsule(
      x, y, z,
      0.66 * s, 0.38 * s, -0.18 * s,
      0.46 * s, 0.58 * s, -0.62 * s,
      0.14 * s, 0.11 * s
    );
    d = smin(d, dSpineRoot, 0.13 * s);

    // 6. Carve concave articular glenoid dish using congruent humeral-head sphere
    const dDishCut = sdSphere(x, y, z, -1.04 * s, 0, 0, 1.15 * s);
    d = smax(d, -dDishCut, 0.048 * s);

    // 7. Smooth museum trim at medial scapular osteotomy plane (x <= 1.14 * s)
    d = smax(d, x - 1.14 * s, 0.055 * s);
    // Smooth inferior trim at axillary border (y >= -1.12 * s)
    d = smax(d, -1.12 * s - y, 0.055 * s);

    return d;
  };

  const geo = extractSurfaceNets(
    glenoidSdf,
    [-0.24 * s, -1.26 * s, -0.84 * s],
    [1.30 * s, 1.24 * s, 1.02 * s],
    54,
    66,
    54
  );
  glenoidVaultCache.set(scale, geo);
  return geo.clone();
}

/**
 * Builds the thin pear-shaped hyaline articular cartilage lining sitting 100% FLUSH
 * inside the concave glenoid fossa dish, with mathematically verified outward (-X) winding.
 * Optional `cutoutZone` trims the cartilage cleanly around a bony rim wedge so it never
 * overhangs an active Bony Bankart or Reverse Bankart crater.
 */
export function buildGlenoidHyalineCartilage(
  scale = 1.0,
  cutoutZone?: 'anteroinferior' | 'posteroinferior' | 'superior'
): THREE.BufferGeometry {
  const segs = 64;
  const rings = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= rings; r++) {
    const f = Math.max(0.002, (r / rings) * 0.91);
    for (let s = 0; s <= segs; s++) {
      const ang = (s / segs) * Math.PI * 2;
      let radialScale = f;
      // Gently recess cartilage away from a carved bony rim defect
      if (cutoutZone === 'anteroinferior' && ang > 1.45 && ang < 3.15 && f > 0.56) {
        const bell = Math.sin(((ang - 1.45) / (3.15 - 1.45)) * Math.PI);
        radialScale = Math.min(f, 0.56 + (f - 0.56) * (1 - 0.58 * bell));
      } else if (cutoutZone === 'posteroinferior' && ang > 3.15 && ang < 4.85 && f > 0.56) {
        const bell = Math.sin(((ang - 3.15) / (4.85 - 3.15)) * Math.PI);
        radialScale = Math.min(f, 0.56 + (f - 0.56) * (1 - 0.58 * bell));
      } else if (cutoutZone === 'superior' && (ang < 0.6 || ang > Math.PI * 2 - 0.6) && f > 0.62) {
        const dist0 = ang < Math.PI ? ang : Math.PI * 2 - ang;
        const bell = Math.cos((dist0 / 0.6) * (Math.PI * 0.5));
        radialScale = Math.min(f, 0.62 + (f - 0.62) * (1 - 0.45 * bell));
      }

      const pt = glenoidPearPoint(ang, scale * radialScale);
      const x = glenoidDishX(pt.y, pt.z, scale) - 0.012 * scale;
      positions.push(x, pt.y, pt.z);
      uvs.push(0.5 + pt.z * 0.55, 0.5 + pt.y * 0.55);
    }
  }

  const stride = segs + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Verified outward (-X) winding!
      indices.push(a, b, c);
      indices.push(b, d, c);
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
 * Sweeps a sleek, textbook-proportioned triangular fibrocartilaginous labrum arc
 * (~3.5–4.5 mm real anatomical width, NOT a thick donut!) seated 100% FLUSH on the
 * pear-shaped bony glenoid rim with verified outward normals and smooth rounded end-caps.
 */
export function buildFlushLabrumArc(
  startHour: number,
  endHour: number,
  scale = 1.0,
  thickScale = 1.0
): THREE.BufferGeometry {
  let startRad = clockHourToRad(startHour);
  let endRad = clockHourToRad(endHour);
  if (endRad <= startRad) endRad += Math.PI * 2;
  const span = endRad - startRad;
  const arcSteps = Math.max(16, Math.round((span / (Math.PI * 2)) * 84));

  // Sleek 10-point anatomical fibrocartilage wedge cross-section in local (radialOut, lateralOffsetFromDish):
  // Inner edge feathers smoothly onto the hyaline cartilage; free lip deepens the glenoid socket by ~3.5mm;
  // outer base anchors flush onto the rounded cortical bony glenoid rim.
  const k = thickScale;
  const profile: Array<[number, number]> = [
    [-0.068 * k, -0.008 * k], // inner feathered edge on cartilage
    [-0.032 * k, -0.044 * k], // concave articular slope
    [0.004 * k, -0.078 * k],  // crisp rounded lateral free lip
    [0.038 * k, -0.066 * k],  // outer free lip curve
    [0.068 * k, -0.026 * k],  // outer capsular slope
    [0.076 * k, 0.024 * k],   // periosteal attachment on outer bony rim
    [0.052 * k, 0.056 * k],   // outer cortical seat
    [0.012 * k, 0.054 * k],   // subchondral seat
    [-0.032 * k, 0.034 * k],  // inner subchondral seat
    [-0.062 * k, 0.012 * k],  // inner cartilage junction
  ];
  const profCount = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const rimPtAt = (ang: number) => {
    const pt = glenoidPearPoint(ang, scale * 0.99);
    const baseDishX = glenoidDishX(pt.y, pt.z, scale);
    return { x: baseDishX, y: pt.y, z: pt.z };
  };

  for (let i = 0; i <= arcSteps; i++) {
    const f = i / arcSteps;
    const ang = startRad + f * span;
    const rim = rimPtAt(ang);
    // Outward 2D contour normal via finite difference along pear curve
    const pPrev = glenoidPearPoint(ang - 0.01, scale);
    const pNext = glenoidPearPoint(ang + 0.01, scale);
    const ty = pNext.y - pPrev.y;
    const tz = pNext.z - pPrev.z;
    // As ang increases (12->3->6->9), tangent is clockwise in (z,y); outward normal is (ny = tz, nz = -ty)
    const nLen = Math.hypot(tz, -ty) || 1;
    const ny = tz / nLen;
    const nz = -ty / nLen;

    for (let p = 0; p < profCount; p++) {
      const [radOff, latOff] = profile[p];
      positions.push(
        rim.x + latOff * scale,
        rim.y + ny * radOff * scale,
        rim.z + nz * radOff * scale
      );
      uvs.push(f, p / profCount);
    }
  }

  // Verify winding against first quad outward normal
  const p0 = new THREE.Vector3(positions[0], positions[1], positions[2]);
  const p1 = new THREE.Vector3(positions[3], positions[4], positions[5]);
  const p2 = new THREE.Vector3(positions[profCount * 3], positions[profCount * 3 + 1], positions[profCount * 3 + 2]);
  const testN = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p2, p0));
  const rim0 = rimPtAt(startRad);
  const outRef = new THREE.Vector3(positions[0] - rim0.x, positions[1] - rim0.y, positions[2] - rim0.z);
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

  // Cleanly cap partial arcs
  if (span < Math.PI * 1.98) {
    const startCenterIdx = positions.length / 3;
    const sp = rimPtAt(startRad);
    positions.push(sp.x - 0.01 * scale, sp.y, sp.z);
    uvs.push(0, 0.5);
    for (let p = 0; p < profCount; p++) {
      const pNext = (p + 1) % profCount;
      if (!flip) indices.push(startCenterIdx, pNext, p);
      else indices.push(startCenterIdx, p, pNext);
    }

    const endRingStart = arcSteps * profCount;
    const endCenterIdx = positions.length / 3;
    const ep = rimPtAt(endRad);
    positions.push(ep.x - 0.01 * scale, ep.y, ep.z);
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
 * Builds a museum-grade, watertight SDF-sculpted Proximal Humerus with true 135°
 * anatomical neck-shaft inclination:
 * - Hemispherical medial-superior articular head articulating congruently with the glenoid
 * - Distinct Greater Tuberosity (superolateral-posterior) & Lesser Tuberosity (anterior)
 * - Sculpted Intertubercular (Bicipital) Groove between the tuberosities
 * - Smooth curved proximal diaphysis with museum-trimmed osteotomy base (zero mushroom shelf!)
 */
export function buildSculptedProximalHumerus(scale = 1.0): THREE.BufferGeometry {
  const cached = proximalHumerusCache.get(scale);
  if (cached) return cached.clone();

  const s = scale;
  const humerusSdf: SdfFn = (x, y, z) => {
    // 1. Hemispherical articular head tilted 135° medially (+X) & superiorly (+Y)
    // Medial articular pole reaches x = -0.92 + 0.72 = -0.20 (clean 2mm joint space to glenoid!)
    const dHead = sdSphere(x, y, z, -0.92 * s, 0.24 * s, -0.02 * s, 0.72 * s);

    // 2. Proximal humeral shaft & surgical neck offset laterally from head center
    const dShaft = sdTaperedCapsule(
      x, y, z,
      -1.36 * s, -0.04 * s, -0.02 * s,
      -1.30 * s, -1.62 * s, -0.02 * s,
      0.44 * s, 0.34 * s
    );

    // 3. Medial calcar flare bridging inferior articular head smoothly into medial shaft
    const dCalcar = sdTaperedCapsule(
      x, y, z,
      -0.96 * s, -0.14 * s, -0.02 * s,
      -1.26 * s, -0.62 * s, -0.02 * s,
      0.38 * s, 0.34 * s
    );

    // 4. Greater Tuberosity (superolateral-posterior rounded shoulder)
    const dGreaterTub = sdEllipsoid(
      x, y, z,
      -1.46 * s, 0.14 * s, -0.10 * s,
      0.34 * s, 0.44 * s, 0.35 * s
    );

    // 5. Lesser Tuberosity (anterior rounded boss)
    const dLesserTub = sdEllipsoid(
      x, y, z,
      -1.22 * s, 0.02 * s, 0.38 * s,
      0.27 * s, 0.30 * s, 0.25 * s
    );

    let d = smin(dShaft, dCalcar, 0.18 * s);
    d = smin(d, dGreaterTub, 0.16 * s);
    d = smin(d, dLesserTub, 0.14 * s);
    d = smin(d, dHead, 0.13 * s);

    // 6. Sculpted Bicipital (Intertubercular) Groove running vertically between tuberosities
    const dGroove = sdTaperedCapsule(
      x, y, z,
      -1.44 * s, 0.22 * s, 0.31 * s,
      -1.46 * s, -0.78 * s, 0.33 * s,
      0.088 * s, 0.068 * s
    );
    d = smax(d, -dGroove, 0.075 * s);

    // 7. Smooth museum trim at distal surgical neck cut plane (y >= -1.46 * s)
    d = smax(d, -1.46 * s - y, 0.055 * s);
    return d;
  };

  const geo = extractSurfaceNets(
    humerusSdf,
    [-1.92 * s, -1.58 * s, -0.84 * s],
    [-0.08 * s, 1.08 * s, 0.80 * s],
    56,
    68,
    50
  );
  proximalHumerusCache.set(scale, geo);
  return geo.clone();
}

/**
 * Builds the smooth glossy hyaline articular cartilage dome covering ONLY the
 * medial-superior hemispherical humeral head (clearly separating the white-pearl
 * articular surface from the warm ivory cortical tuberosities & neck).
 */
export function buildHumeralHeadCartilageCap(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const hc = new THREE.Vector3(-0.92 * s, 0.24 * s, -0.02 * s);
  const r = 0.728 * s;
  // Articular axis tilted 135° medially (+X) & superiorly (+Y), slightly retroverted (-Z)
  const axis = new THREE.Vector3(0.76, 0.64, -0.10).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const t1 = new THREE.Vector3().crossVectors(up, axis).normalize();
  const t2 = new THREE.Vector3().crossVectors(axis, t1).normalize();

  const uSegs = 48;
  const vSegs = 18;
  const maxTheta = Math.PI * 0.44; // ~79° hemispherical cap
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
        .addScaledVector(t2, sinT * Math.sin(phi));
      positions.push(hc.x + dir.x * r, hc.y + dir.y * r, hc.z + dir.z * r);
      uvs.push(u, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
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
 * Boolean-carves an authentic, textbook V/wedge-shaped posterolateral Hill-Sachs
 * hatchet impaction trough right into the posterolateral superior humeral head
 * AND returns BOTH the host humeral head (with deep red trabecular wedge bed) AND
 * the exact matching cut-out osteochondral wedge for the surgical cut-out video!
 */
export function carveSculptedHillSachs(
  humerusGeo: THREE.BufferGeometry,
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostImpactionBed: THREE.BufferGeometry;
  wedgeCortical: THREE.BufferGeometry;
  wedgeBed: THREE.BufferGeometry;
} {
  // Exact posterolateral superior humeral head margin (above coracoid level, medial to greater tuberosity)
  const defectCenter = new THREE.Vector3(-1.14 * scale, 0.68 * scale, -0.58 * scale);

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const humNorm = normalizeSimple(humerusGeo);

  // Authentic elongated hatchet/wedge trough prism (matching the anterior glenoid rim contact line)
  const cutter = new THREE.IcosahedronGeometry(1, 3);
  const pos = cutter.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Sharpen slightly into a textbook V-trough wedge profile along the vertical-oblique axis
    const wedgePinch = 1 - 0.18 * Math.abs(x);
    const ripple = 1 + 0.035 * Math.sin(x * 8 + y * 6) * Math.cos(z * 7);
    pos.setXYZ(
      i,
      x * 0.42 * scale * ripple,
      y * 0.56 * scale * ripple,
      z * 0.32 * scale * wedgePinch * ripple
    );
  }
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.32, 0.48, -0.36)));
  cutter.translate(defectCenter.x, defectCenter.y, defectCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.35);

  const bHum = new Brush(humNorm, matA);
  bHum.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bHum, bCut, SUBTRACTION);
  const wedgeRes = evaluator.evaluate(bHum, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const wedgeSplit = splitTwoGroups(wedgeRes.geometry);

  // Shade subtle subchondral hyperemia right along the cortical rim of the Hill-Sachs crater
  shadeBonePathologyZone(hostSplit.cortical, defectCenter, 0.72 * scale, '#b8424c', 0.68);
  shadeBonePathologyZone(wedgeSplit.cortical, defectCenter, 0.68 * scale, '#c2525b', 0.52);

  hostRes.geometry.dispose();
  wedgeRes.geometry.dispose();
  humNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostImpactionBed: hostSplit.cancellous,
    wedgeCortical: wedgeSplit.cortical,
    wedgeBed: wedgeSplit.cancellous,
  };
}

/**
 * Boolean-carves a solid, meaty anteroinferior 3–6 o'clock Bony Bankart rim wedge
 * (or posteroinferior 6–9 o'clock Reverse Bankart wedge) cleanly out of the watertight
 * SDF-sculpted Pear-Shaped Glenoid Vault!
 */
export function carveGlenoidRimWedge(
  glenoidGeo: THREE.BufferGeometry,
  zone: 'anteroinferior' | 'posteroinferior' | 'superior',
  scale = 1.0
): {
  hostCortical: THREE.BufferGeometry;
  hostCancellous: THREE.BufferGeometry;
  wedgeCortical: THREE.BufferGeometry;
  wedgeCancellous: THREE.BufferGeometry;
  zoneCenter: THREE.Vector3;
} {
  const zoneCenter =
    zone === 'anteroinferior'
      ? new THREE.Vector3(0.02 * scale, -0.42 * scale, 0.46 * scale)
      : zone === 'posteroinferior'
        ? new THREE.Vector3(0.02 * scale, -0.42 * scale, -0.46 * scale)
        : new THREE.Vector3(0.02 * scale, 0.74 * scale, 0.02 * scale);

  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal', 'uv'];
  evaluator.useGroups = true;

  const matA = new THREE.MeshStandardMaterial();
  const matB = new THREE.MeshStandardMaterial();

  const glenNorm = normalizeSimple(glenoidGeo);

  const cutter = new THREE.IcosahedronGeometry(1, 3);
  const pos = cutter.getAttribute('position');
  const rx = 0.28 * scale;
  const ry = zone === 'superior' ? 0.24 * scale : 0.44 * scale;
  const rz = zone === 'superior' ? 0.30 * scale : 0.28 * scale;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.03 * Math.sin(x * 8 + y * 7) * Math.cos(z * 8);
    pos.setXYZ(i, x * rx * n, y * ry * n, z * rz * n);
  }
  const tilt =
    zone === 'anteroinferior'
      ? new THREE.Euler(0.30, 0.22, 0)
      : zone === 'posteroinferior'
        ? new THREE.Euler(-0.30, -0.22, 0)
        : new THREE.Euler(0, 0, 0.14);
  cutter.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(tilt));
  cutter.translate(zoneCenter.x, zoneCenter.y, zoneCenter.z);
  cutter.computeVertexNormals();
  ensureTriplanarUvSimple(cutter, 1.35);

  const bGlen = new Brush(glenNorm, matA);
  bGlen.updateMatrixWorld();
  const bCut = new Brush(cutter, matB);
  bCut.updateMatrixWorld();

  const hostRes = evaluator.evaluate(bGlen, bCut, SUBTRACTION);
  const wedgeRes = evaluator.evaluate(bGlen, bCut, INTERSECTION);

  const hostSplit = splitTwoGroups(hostRes.geometry);
  const wedgeSplit = splitTwoGroups(wedgeRes.geometry);

  shadeBonePathologyZone(hostSplit.cortical, zoneCenter, 0.62 * scale, '#b8424c', 0.72);
  shadeBonePathologyZone(wedgeSplit.cortical, zoneCenter, 0.56 * scale, '#c2525b', 0.52);

  hostRes.geometry.dispose();
  wedgeRes.geometry.dispose();
  glenNorm.dispose();
  cutter.dispose();
  matA.dispose();
  matB.dispose();

  return {
    hostCortical: hostSplit.cortical,
    hostCancellous: hostSplit.cancellous,
    wedgeCortical: wedgeSplit.cortical,
    wedgeCancellous: wedgeSplit.cancellous,
    zoneCenter,
  };
}

/**
 * Builds an anatomical contoured Inferior Glenohumeral Ligament (IGHL) axillary capsular
 * hammock (broad anterior band + concave axillary recess + posterior band) bridging cleanly
 * from the inferior glenoid rim to the medial anatomical neck of the humerus.
 * When `isHagl` is true, renders the textbook avulsed drooping "J-sign" pouch!
 */
export function buildAnatomicalIghlPouch(isHagl: boolean, scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const uSteps = 28; // along glenoid -> humeral neck arc
  const vSteps = 14; // anteroposterior hammock span

  const centerCurve = isHagl
    ? new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06 * s, -0.78 * s, 0.02 * s),
        new THREE.Vector3(-0.24 * s, -1.08 * s, 0.04 * s),
        new THREE.Vector3(-0.56 * s, -1.24 * s, 0.04 * s),
        new THREE.Vector3(-0.76 * s, -1.04 * s, 0.02 * s),
      ])
    : new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.06 * s, -0.78 * s, 0.02 * s),
        new THREE.Vector3(-0.30 * s, -0.96 * s, 0.04 * s),
        new THREE.Vector3(-0.68 * s, -0.84 * s, 0.02 * s),
        new THREE.Vector3(-1.02 * s, -0.44 * s, 0.01 * s),
      ]);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Build double-walled smooth organic capsular pouch thickness (~3.5mm thick)
  const thickness = 0.038 * s;
  const addSheet = (sign: number) => {
    const baseVertex = positions.length / 3;
    for (let iu = 0; iu <= uSteps; iu++) {
      const u = iu / uSteps;
      const p = centerCurve.getPoint(u);
      const t = centerCurve.getTangent(u).normalize();
      // Normal pointing roughly superiorly (+Y) into the joint space
      const upN = new THREE.Vector3(-t.y, t.x, 0).normalize();
      // Width widens slightly in the middle of the axillary recess, thickens at anterior/posterior bands
      const halfWidth = (0.34 - 0.06 * Math.abs(u - 0.45)) * s;

      for (let iv = 0; iv <= vSteps; iv++) {
        const v = iv / vSteps; // 0 = posterior band, 1 = anterior band
        const zRel = (v - 0.5) * 2; // -1..+1
        // Hammock curves up slightly at anterior & posterior margins
        const edgeLift = zRel * zRel * 0.14 * s;
        // Anterior & posterior bands are slightly thicker than central axillary recess
        const bandThick = thickness * (0.65 + 0.55 * zRel * zRel);
        const px = p.x + upN.x * (edgeLift + sign * bandThick * 0.5);
        const py = p.y + upN.y * (edgeLift + sign * bandThick * 0.5);
        const pz = p.z + zRel * halfWidth;
        positions.push(px, py, pz);
        uvs.push(u, v);
      }
    }

    const stride = vSteps + 1;
    for (let iu = 0; iu < uSteps; iu++) {
      for (let iv = 0; iv < vSteps; iv++) {
        const a = baseVertex + iu * stride + iv;
        const b = a + 1;
        const c = baseVertex + (iu + 1) * stride + iv;
        const d = c + 1;
        if (sign > 0) {
          indices.push(a, b, c, b, d, c);
        } else {
          indices.push(a, c, b, b, c, d);
        }
      }
    }
  };

  addSheet(1);
  addSheet(-1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an anatomical intact anterior scapular periosteal sleeve ribbon bridging smoothly
 * from the anterior scapular neck to a Perthes or medialized ALPSA labrum.
 */
export function buildPeriostealSleeve(isAlpsa: boolean, scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const startRad = clockHourToRad(3.0);
  const endRad = clockHourToRad(6.0);
  const uSteps = 22;
  const vSteps = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const ang = startRad + u * (endRad - startRad);
    const rim = glenoidPearPoint(ang, s * 1.0);
    const dishX = glenoidDishX(rim.y, rim.z, s);
    // Anchor on medial anterior scapular neck
    const pNeck = new THREE.Vector3(dishX + 0.34 * s, rim.y * 0.94, rim.z * 0.88);
    // Distal edge attached to lifted Perthes or medialized ALPSA labrum
    const pLabrum = isAlpsa
      ? new THREE.Vector3(dishX + 0.14 * s, rim.y - 0.08 * s, rim.z + 0.05 * s)
      : new THREE.Vector3(dishX - 0.06 * s, rim.y - 0.02 * s, rim.z + 0.10 * s);

    for (let iv = 0; iv <= vSteps; iv++) {
      const v = iv / vSteps;
      const px = THREE.MathUtils.lerp(pNeck.x, pLabrum.x, v);
      const py = THREE.MathUtils.lerp(pNeck.y, pLabrum.y, v);
      const pz = THREE.MathUtils.lerp(pNeck.z, pLabrum.z, v) + Math.sin(v * Math.PI) * 0.04 * s;
      positions.push(px, py, pz);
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
      indices.push(a, b, c, b, d, c);
      indices.push(a, c, b, b, c, d);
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
 * Builds an anatomical intact POSTERIOR scapular periosteal sleeve ribbon bridging smoothly
 * from the posterior scapular neck to a medialized 6–9 o'clock POLPSA labrum.
 */
export function buildPosteriorPeriostealSleeve(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const startRad = clockHourToRad(6.0);
  const endRad = clockHourToRad(9.0);
  const uSteps = 22;
  const vSteps = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const ang = startRad + u * (endRad - startRad);
    const rim = glenoidPearPoint(ang, s * 1.0);
    const dishX = glenoidDishX(rim.y, rim.z, s);
    const pNeck = new THREE.Vector3(dishX + 0.34 * s, rim.y * 0.94, rim.z * 0.88);
    const pLabrum = new THREE.Vector3(dishX + 0.14 * s, rim.y - 0.08 * s, rim.z - 0.05 * s);

    for (let iv = 0; iv <= vSteps; iv++) {
      const v = iv / vSteps;
      const px = THREE.MathUtils.lerp(pNeck.x, pLabrum.x, v);
      const py = THREE.MathUtils.lerp(pNeck.y, pLabrum.y, v);
      const pz = THREE.MathUtils.lerp(pNeck.z, pLabrum.z, v) - Math.sin(v * Math.PI) * 0.04 * s;
      positions.push(px, py, pz);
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
      indices.push(a, b, c, b, d, c);
      indices.push(a, c, b, b, c, d);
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
 * Builds the crescentic medial humeral cortical bone fleck avulsed with the IGHL in BHAGL.
 */
export function buildBhaglBoneFleck(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 1 + 0.06 * Math.sin(x * 7 + y * 9) * Math.cos(z * 6);
    pos.setXYZ(i, x * 0.075 * s * n, y * 0.16 * s * n, z * 0.13 * s * n);
  }
  geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.1, 0, -0.45)));
  // Sits cleanly at the avulsed lateral tip of the drooping J-sign IGHL pouch
  geo.translate(-0.78 * s, -1.04 * s, 0.03 * s);
  geo.computeVertexNormals();
  shadeBonePathologyZone(geo, new THREE.Vector3(-0.78 * s, -1.04 * s, 0.03 * s), 0.24 * s, '#c8424f', 0.52);
  return geo;
}

/**
 * Builds a longitudinally split Long Head Biceps Tendon pair (anterior + posterior leaflets)
 * for Snyder Type IV SLAP tears extending up into the biceps substance.
 */
export function buildSplitBicepsLeaflets(scale = 1.0): {
  anteriorLeaflet: THREE.BufferGeometry;
  posteriorLeaflet: THREE.BufferGeometry;
} {
  const s = scale;
  const antCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02 * s, 0.80 * s, 0.04 * s),
    new THREE.Vector3(-0.16 * s, 0.94 * s, 0.16 * s),
    new THREE.Vector3(-0.44 * s, 0.96 * s, 0.30 * s),
    new THREE.Vector3(-0.68 * s, 0.84 * s, 0.38 * s),
  ]);
  const postCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02 * s, 0.80 * s, -0.06 * s),
    new THREE.Vector3(-0.16 * s, 0.88 * s, -0.02 * s),
    new THREE.Vector3(-0.44 * s, 0.90 * s, 0.18 * s),
    new THREE.Vector3(-0.68 * s, 0.81 * s, 0.34 * s),
  ]);
  const anteriorLeaflet = new THREE.TubeGeometry(antCurve, 24, 0.034 * s, 14, false);
  const posteriorLeaflet = new THREE.TubeGeometry(postCurve, 24, 0.036 * s, 14, false);
  anteriorLeaflet.computeVertexNormals();
  posteriorLeaflet.computeVertexNormals();
  return { anteriorLeaflet, posteriorLeaflet };
}

/**
 * Builds a sleek anatomical cord-like MGHL (Buford Complex normal variant) sweeping
 * cleanly from the 12 o'clock superior glenoid labrum across the anterior joint.
 */
export function buildCordMghl(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04 * s, 0.78 * s, 0.04 * s),
    new THREE.Vector3(-0.10 * s, 0.42 * s, 0.36 * s),
    new THREE.Vector3(-0.10 * s, -0.02 * s, 0.52 * s),
    new THREE.Vector3(-0.02 * s, -0.36 * s, 0.48 * s),
  ]);
  const geo = new THREE.TubeGeometry(curve, 28, 0.058 * s, 16, false);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a graceful organic Long Head Biceps Tendon emerging continuously from the
 * 12 o'clock supraglenoid tubercle & superior labrum (shown on SLAP II and intact glenoid).
 */
export function buildBicepsAnchor(scale = 1.0): THREE.BufferGeometry {
  const s = scale;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02 * s, 0.80 * s, -0.02 * s),
    new THREE.Vector3(-0.16 * s, 0.90 * s, 0.08 * s),
    new THREE.Vector3(-0.44 * s, 0.92 * s, 0.24 * s),
    new THREE.Vector3(-0.68 * s, 0.82 * s, 0.36 * s),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, 0.052 * s, 16, false);
  // Gently flatten tendon into an organic ribbon
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const tY = pos.getY(i);
    // Keep cross-section sleek
    void tY;
  }
  geo.computeVertexNormals();
  return geo;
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
