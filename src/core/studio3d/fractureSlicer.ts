import * as THREE from 'three';

export interface SlicedMeshResult {
  positiveCortical: THREE.BufferGeometry;
  positiveCap: THREE.BufferGeometry;
  negativeCortical: THREE.BufferGeometry;
  negativeCap: THREE.BufferGeometry;
}

/**
 * Slices a BufferGeometry cleanly along an arbitrary 3D plane (n · p + d = 0),
 * producing exact split cortical meshes PLUS fan-triangulated cancellous caps
 * over the cut cross-section so exposed bone interiors look solid and realistic.
 */
export function sliceGeometryByPlane(
  source: THREE.BufferGeometry,
  planeNormal: THREE.Vector3,
  planePoint: THREE.Vector3
): SlicedMeshResult {
  const n = planeNormal.clone().normalize();
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, planePoint);

  const nonIndexed = source.index ? source.toNonIndexed() : source;
  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');

  const posVerts: number[] = [];
  const posNorms: number[] = [];
  const negVerts: number[] = [];
  const negNorms: number[] = [];
  const cutEdges: Array<[THREE.Vector3, THREE.Vector3]> = [];

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const nA = new THREE.Vector3();
  const nB = new THREE.Vector3();
  const nC = new THREE.Vector3();

  const pushTri = (
    verts: number[],
    norms: number[],
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    na: THREE.Vector3,
    nb: THREE.Vector3,
    nc: THREE.Vector3
  ) => {
    verts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    norms.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
  };

  const lerpVert = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    d1: number,
    d2: number
  ): { p: THREE.Vector3; t: number } => {
    const t = d1 / (d1 - d2);
    return { p: p1.clone().lerp(p2, t), t };
  };

  const triCount = Math.floor(posAttr.count / 3);
  for (let i = 0; i < triCount; i++) {
    const idx = i * 3;
    vA.fromBufferAttribute(posAttr, idx);
    vB.fromBufferAttribute(posAttr, idx + 1);
    vC.fromBufferAttribute(posAttr, idx + 2);

    if (normAttr) {
      nA.fromBufferAttribute(normAttr, idx);
      nB.fromBufferAttribute(normAttr, idx + 1);
      nC.fromBufferAttribute(normAttr, idx + 2);
    } else {
      const fn = new THREE.Vector3()
        .subVectors(vB, vA)
        .cross(new THREE.Vector3().subVectors(vC, vA))
        .normalize();
      nA.copy(fn);
      nB.copy(fn);
      nC.copy(fn);
    }

    const dA = plane.distanceToPoint(vA);
    const dB = plane.distanceToPoint(vB);
    const dC = plane.distanceToPoint(vC);

    const pts = [
      { v: vA.clone(), n: nA.clone(), d: dA },
      { v: vB.clone(), n: nB.clone(), d: dB },
      { v: vC.clone(), n: nC.clone(), d: dC },
    ];
    const above = pts.filter((p) => p.d >= 0);
    const below = pts.filter((p) => p.d < 0);

    if (above.length === 3) {
      pushTri(posVerts, posNorms, vA, vB, vC, nA, nB, nC);
    } else if (below.length === 3) {
      pushTri(negVerts, negNorms, vA, vB, vC, nA, nB, nC);
    } else if (above.length === 1 && below.length === 2) {
      const a0 = above[0];
      const b0 = below[0];
      const b1 = below[1];
      const i0 = lerpVert(a0.v, b0.v, a0.d, b0.d);
      const i1 = lerpVert(a0.v, b1.v, a0.d, b1.d);
      const ni0 = a0.n.clone().lerp(b0.n, i0.t).normalize();
      const ni1 = a0.n.clone().lerp(b1.n, i1.t).normalize();

      pushTri(posVerts, posNorms, a0.v, i0.p, i1.p, a0.n, ni0, ni1);
      pushTri(negVerts, negNorms, i0.p, b0.v, b1.v, ni0, b0.n, b1.n);
      pushTri(negVerts, negNorms, i0.p, b1.v, i1.p, ni0, b1.n, ni1);
      cutEdges.push([i0.p, i1.p]);
    } else if (above.length === 2 && below.length === 1) {
      const b0 = below[0];
      const a0 = above[0];
      const a1 = above[1];
      const i0 = lerpVert(b0.v, a0.v, b0.d, a0.d);
      const i1 = lerpVert(b0.v, a1.v, b0.d, a1.d);
      const ni0 = b0.n.clone().lerp(a0.n, i0.t).normalize();
      const ni1 = b0.n.clone().lerp(a1.n, i1.t).normalize();

      pushTri(negVerts, negNorms, b0.v, i0.p, i1.p, b0.n, ni0, ni1);
      pushTri(posVerts, posNorms, i0.p, a0.v, a1.v, ni0, a0.n, a1.n);
      pushTri(posVerts, posNorms, i0.p, a1.v, i1.p, ni0, a1.n, ni1);
      cutEdges.push([i0.p, i1.p]);
    }
  }

  const buildGeo = (verts: number[], norms: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    if (norms.length === verts.length) {
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    } else {
      g.computeVertexNormals();
    }
    return g;
  };

  // Build fan-triangulated cancellous caps on the cut plane using centroid of intersection points
  const buildCap = (flipNormal: boolean) => {
    if (cutEdges.length < 3) return new THREE.BufferGeometry();
    const centroid = new THREE.Vector3();
    for (const [p0, p1] of cutEdges) {
      centroid.add(p0).add(p1);
    }
    centroid.divideScalar(cutEdges.length * 2);

    const capVerts: number[] = [];
    const capNorms: number[] = [];
    const capN = flipNormal ? n.clone().negate() : n.clone();
    for (const [p0, p1] of cutEdges) {
      if (flipNormal) {
        capVerts.push(centroid.x, centroid.y, centroid.z, p1.x, p1.y, p1.z, p0.x, p0.y, p0.z);
      } else {
        capVerts.push(centroid.x, centroid.y, centroid.z, p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
      capNorms.push(capN.x, capN.y, capN.z, capN.x, capN.y, capN.z, capN.x, capN.y, capN.z);
    }
    return buildGeo(capVerts, capNorms);
  };

  return {
    positiveCortical: buildGeo(posVerts, posNorms),
    positiveCap: buildCap(true),
    negativeCortical: buildGeo(negVerts, negNorms),
    negativeCap: buildCap(false),
  };
}
