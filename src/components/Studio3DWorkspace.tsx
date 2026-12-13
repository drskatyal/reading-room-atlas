import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Drawer } from 'vaul';
import {
  ArrowLeft,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Columns2,
  Copy,
  Expand,
  Headphones,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  Palette,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Scan,
  Scissors,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import {
  applyStudioMaterialState,
  buildStudio3DScene,
  type AnatomicalFocus,
  type BrainInteriorMode,
  type BuiltStudioScene,
  type StudioKind,
} from '../core/studio3d/studioSceneBuilder';
import {
  attachStudioLighting,
  createSoftboxEnvironment,
  createStudioPostPipeline,
  enableBvhRaycasting,
  type StudioPostPipeline,
} from '../core/studio3d/studioRenderer';
import {
  STUDIO_3D_CATALOG,
  type Studio3DDefinition,
  type StudioCameraView,
} from '../data/studio3dCatalog';
import { getRadiologistDepth } from '../data/studio3dClinicalDepth';
import { OrientationGizmo3D, type OrientationGizmo3DProps } from './OrientationGizmo3D';
import { Studio3DQuizPanel } from './Studio3DQuizPanel';
import { AtlasPlateStage } from './AtlasPlateStage';
import { getAtlasPlateForCase } from '../data/studioAtlasPlates';

interface Studio3DWorkspaceProps {
  studioDef: Studio3DDefinition;
  activeTypeId: string;
  onSelectType: (typeId: string) => void;
  onSwitchStudio: (studioId: StudioKind) => void;
  onExitToLibrary: () => void;
}

interface MarginCallout {
  id: string;
  label: string;
  sublabel?: string;
  anchorX: number;
  anchorY: number;
  labelY: number;
  halfH: number;
  side: 'left' | 'right';
  isPathology?: boolean;
}

type SliceAxis = 'coronal' | 'sagittal' | 'axial';

interface ViewportProps {
  studioId: StudioKind;
  typeId: string;
  cameraView: StudioCameraView;
  cameraTrigger: number;
  displaced: boolean;
  exploded: boolean;
  xray: boolean;
  colorFragments: boolean;
  showNeighbors: boolean;
  showLabels: boolean;
  animateMotion: boolean;
  manualTimeline: number | null;
  onTimelineProgress?: (t: number) => void;
  sliceEnabled: boolean;
  slicePos: number;
  sliceAxis: SliceAxis;
  anatomicalFocus: AnatomicalFocus;
  brainViewMode: BrainInteriorMode;
  caliperMode: boolean;
  caliperClearTrigger: number;
  peeledIds: ReadonlySet<string>;
  onPeelPart?: (partId: string) => void;
  onHoverPart?: (label: string | null) => void;
  onCaliperUpdate?: (mm: number | null, pointCount: number) => void;
  compactBadge?: string;
  onRemoveCompare?: () => void;
}

function evaluateCutoutVideoTimeline(tNorm: number): {
  disp: number;
  highlight: number;
  phaseLabel: string;
} {
  const t = ((tNorm % 1) + 1) % 1;
  const smooth = (u: number) => {
    const c = Math.max(0, Math.min(1, u));
    return c * c * (3 - 2 * c);
  };

  if (t < 0.14) {
    return { disp: 0, highlight: 0, phaseLabel: 'Intact' };
  }
  if (t < 0.28) {
    const u = (t - 0.14) / 0.14;
    return { disp: smooth(u) * 0.08, highlight: smooth(u), phaseLabel: 'Pathology' };
  }
  if (t < 0.54) {
    const u = (t - 0.28) / 0.26;
    return { disp: 0.08 + smooth(u) * 0.92, highlight: 1 - smooth(u) * 0.55, phaseLabel: 'Cut-Out' };
  }
  if (t < 0.78) {
    return { disp: 1.0, highlight: 0.42, phaseLabel: 'Cut-Out' };
  }
  const u = (t - 0.78) / 0.22;
  return { disp: 1 - smooth(u), highlight: (1 - smooth(u)) * 0.42, phaseLabel: 'Reducing' };
}

function getSliceNormal(axis: SliceAxis): THREE.Vector3 {
  if (axis === 'sagittal') return new THREE.Vector3(-1, 0, 0);
  if (axis === 'axial') return new THREE.Vector3(0, -1, 0);
  return new THREE.Vector3(0, 0, -1);
}

function computeFocusedBounds(
  built: BuiltStudioScene | null,
  focus: AnatomicalFocus,
  brainViewMode?: BrainInteriorMode
): { center: THREE.Vector3; radius: number; tight?: boolean } {
  if (!built) return { center: new THREE.Vector3(0, 0, 0), radius: 1.8 };
  if (brainViewMode === 'willis') {
    const hasCvstClot = built.parts.some((p) => p.id === 'sss-thrombus-cast');
    const box = new THREE.Box3();
    let count = 0;
    for (const p of built.parts) {
      const includePart = hasCvstClot
        ? p.id === 'dural-venous-sinuses' || p.id === 'sss-thrombus-cast'
        : p.id === 'circle-of-willis' ||
          (p.brainLayer === 'lesion' &&
            p.id !== 'dural-venous-sinuses' &&
            p.id !== 'cranial-sutures' &&
            p.id !== 'midline-falx');
      if (includePart) {
        box.expandByObject(p.group);
        count++;
      }
    }
    if (count > 0 && !box.isEmpty()) {
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      return { center: sphere.center.clone(), radius: Math.max(sphere.radius, 0.72), tight: true };
    }
  }
  if (brainViewMode === 'deep') {
    const box = new THREE.Box3();
    let count = 0;
    for (const p of built.parts) {
      if (p.brainLayer === 'deep-core' || p.brainLayer === 'lesion') {
        box.expandByObject(p.group);
        count++;
      }
    }
    if (count > 0 && !box.isEmpty()) {
      const sphere = new THREE.Sphere();
      box.getBoundingSphere(sphere);
      return { center: sphere.center.clone(), radius: Math.max(sphere.radius, 0.95), tight: true };
    }
  }
  if (focus === 'together') {
    return { center: built.center.clone(), radius: built.boundingRadius };
  }
  const box = new THREE.Box3();
  let count = 0;
  for (const p of built.parts) {
    if (p.anatomicalGroup === focus) {
      box.expandByObject(p.group);
      count++;
    }
  }
  if (count === 0 || box.isEmpty()) {
    return { center: built.center.clone(), radius: built.boundingRadius };
  }
  const sphere = new THREE.Sphere();
  box.getBoundingSphere(sphere);
  return { center: sphere.center.clone(), radius: Math.max(sphere.radius, 0.9) };
}

function computeFramedCamera(
  view: StudioCameraView,
  center: THREE.Vector3,
  radius: number,
  tight = false
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const dir = new THREE.Vector3(...view.pos)
    .sub(new THREE.Vector3(...view.target))
    .normalize();
  // Generous 3.35x radius framing preserves >= 45% calm negative space; tighter zoom for isolated Willis/Deep Core
  const dist = tight ? Math.max(radius * 2.65, 2.35) : Math.max(radius * 3.35, 3.8);
  return {
    pos: center.clone().addScaledVector(dir, dist),
    target: center.clone(),
  };
}

function Studio3DViewport({
  studioId,
  typeId,
  cameraView,
  cameraTrigger,
  displaced,
  exploded,
  xray,
  colorFragments,
  showNeighbors,
  showLabels,
  animateMotion,
  manualTimeline,
  onTimelineProgress,
  sliceEnabled,
  slicePos,
  sliceAxis,
  anatomicalFocus,
  brainViewMode,
  caliperMode,
  caliperClearTrigger,
  peeledIds,
  onPeelPart,
  onHoverPart,
  onCaliperUpdate,
  compactBadge,
  onRemoveCompare,
}: ViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const pipelineRef = useRef<StudioPostPipeline | null>(null);
  const builtRef = useRef<BuiltStudioScene | null>(null);
  const clipPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, 0, -1), 10));
  const hoveredIdRef = useRef<string | null>(null);

  // Caliper 3D overlay objects
  const caliperGroupRef = useRef<THREE.Group | null>(null);
  const caliperPtsRef = useRef<THREE.Vector3[]>([]);

  const onPeelRef = useRef(onPeelPart);
  const onHoverRef = useRef(onHoverPart);
  const onCaliperRef = useRef(onCaliperUpdate);
  const onTimelineRef = useRef(onTimelineProgress);
  useEffect(() => {
    onPeelRef.current = onPeelPart;
    onHoverRef.current = onHoverPart;
    onCaliperRef.current = onCaliperUpdate;
    onTimelineRef.current = onTimelineProgress;
  }, [onPeelPart, onHoverPart, onCaliperUpdate, onTimelineProgress]);

  const springRef = useRef({
    disp: displaced ? 1 : 0,
    dispVel: 0,
    expl: exploded ? 1 : 0,
    explVel: 0,
    videoT: 0.24,
  });
  const [marginCallouts, setMarginCallouts] = useState<MarginCallout[]>([]);
  const [orientationBasis, setOrientationBasis] = useState<OrientationGizmo3DProps['basis']>(null);
  const lastBasisRef = useRef<OrientationGizmo3DProps['basis']>(null);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 1280, h: 660 });
  const [loading, setLoading] = useState(true);

  const stateRef = useRef({
    displaced,
    exploded,
    xray,
    colorFragments,
    showNeighbors,
    showLabels,
    animateMotion,
    manualTimeline,
    sliceEnabled,
    slicePos,
    sliceAxis,
    anatomicalFocus,
    brainViewMode,
    caliperMode,
    peeledIds,
    studioId,
    cameraView,
  });

  const clearCaliperVisuals = useCallback(() => {
    caliperPtsRef.current = [];
    const grp = caliperGroupRef.current;
    if (grp) {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        if ((ch as THREE.Mesh).geometry) (ch as THREE.Mesh).geometry.dispose();
        const mat = (ch as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      }
    }
    onCaliperRef.current?.(null, 0);
  }, []);

  useEffect(() => {
    clearCaliperVisuals();
  }, [caliperClearTrigger, caliperMode, studioId, typeId, clearCaliperVisuals]);

  useEffect(() => {
    stateRef.current = {
      displaced,
      exploded,
      xray,
      colorFragments,
      showNeighbors,
      showLabels,
      animateMotion,
      manualTimeline,
      sliceEnabled,
      slicePos,
      sliceAxis,
      anatomicalFocus,
      brainViewMode,
      caliperMode,
      peeledIds,
      studioId,
      cameraView,
    };
    if (!showLabels) {
      setMarginCallouts((prev) => (prev.length ? [] : prev));
    }
    if (rendererRef.current) {
      rendererRef.current.localClippingEnabled = sliceEnabled;
    }
    pipelineRef.current?.setXrayMode(xray);

    const radius = builtRef.current?.boundingRadius ?? 1.8;
    clipPlaneRef.current.normal.copy(getSliceNormal(sliceAxis));
    clipPlaneRef.current.constant = sliceEnabled ? slicePos * radius * 1.15 : 100;

    if (builtRef.current) {
      applyStudioMaterialState(builtRef.current.parts, {
        xray,
        colorFragments,
        showNeighbors,
        peeledIds,
        hoveredId: hoveredIdRef.current,
        anatomicalFocus,
        brainViewMode,
      });
      for (const p of builtRef.current.parts) {
        const isNeuroShell = p.brainLayer === 'right-shell' || p.brainLayer === 'left-shell';
        const isNeuroDeepOrLesion = p.brainLayer === 'deep-core' || p.brainLayer === 'lesion';
        const shouldClip = sliceEnabled && !isNeuroDeepOrLesion;
        const mats = [...p.corticalMeshes, ...p.cancellousMeshes].map(
          (m) => m.material as THREE.Material
        );
        for (const mt of mats) {
          mt.clippingPlanes = shouldClip ? [clipPlaneRef.current] : [];
          mt.clipShadows = shouldClip;
          if (mt.userData?.kind === 'cortical') {
            mt.side = shouldClip || isNeuroShell ? THREE.DoubleSide : THREE.FrontSide;
          }
        }
      }
    }
  }, [
    displaced,
    exploded,
    xray,
    colorFragments,
    showNeighbors,
    showLabels,
    animateMotion,
    manualTimeline,
    sliceEnabled,
    slicePos,
    sliceAxis,
    anatomicalFocus,
    brainViewMode,
    caliperMode,
    peeledIds,
    studioId,
    cameraView,
  ]);

  const camTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(...cameraView.pos),
    target: new THREE.Vector3(...cameraView.target),
    active: false,
  });

  useEffect(() => {
    const { center, radius, tight } = computeFocusedBounds(builtRef.current, anatomicalFocus, brainViewMode);
    const framed = computeFramedCamera(cameraView, center, radius, tight);
    camTargetRef.current = { pos: framed.pos, target: framed.target, active: true };
  }, [cameraView, cameraTrigger, anatomicalFocus, brainViewMode]);

  // Persistent WebGL2 + N8AO Composer + Photographic Softbox IBL
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    enableBvhRaycasting();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0e18');
    sceneRef.current = scene;

    const caliperGroup = new THREE.Group();
    caliperGroup.name = '__caliper-group';
    scene.add(caliperGroup);
    caliperGroupRef.current = caliperGroup;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = stateRef.current.sliceEnabled;
    rendererRef.current = renderer;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Photographic Studio Softbox PMREM Environment
    const envTex = createSoftboxEnvironment(renderer);
    scene.environment = envTex;
    scene.environmentIntensity = 0.72;
    attachStudioLighting(scene);

    const initW = Math.max(host.clientWidth, 2);
    const initH = Math.max(host.clientHeight, 2);
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.05, 80);
    camera.position.set(0, 0.4, 7.6);

    const pipeline = createStudioPostPipeline(renderer, scene, camera, initW, initH);
    pipeline.setXrayMode(stateRef.current.xray);
    pipelineRef.current = pipeline;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 2.0;
    controls.maxDistance = 18;
    let userOrbiting = false;
    controls.addEventListener('start', () => {
      camTargetRef.current.active = false;
      userOrbiting = true;
    });
    controls.addEventListener('end', () => {
      userOrbiting = false;
    });

    // BVH-accelerated Raycasting for Hover, Click-to-Peel, and Caliper mm Measurement
    const raycaster = new THREE.Raycaster();
    (raycaster as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const raycastSpecimen = (clientX: number, clientY: number) => {
      const built = builtRef.current;
      if (!built) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const targets: THREE.Object3D[] = [];
      for (const p of built.parts) {
        if (!p.group.visible || p.isNeighbor) continue;
        targets.push(...p.corticalMeshes, ...p.cancellousMeshes);
      }
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const hit = hits[0];
      const pid = hit.object.userData?.partId as string | undefined;
      const part = pid ? built.parts.find((p) => p.id === pid) ?? null : null;
      return { part, point: hit.point.clone() };
    };

    const addCaliperPoint = (pt: THREE.Vector3) => {
      const grp = caliperGroupRef.current;
      const built = builtRef.current;
      if (!grp || !built) return;

      if (caliperPtsRef.current.length >= 2) {
        clearCaliperVisuals();
      }
      caliperPtsRef.current.push(pt);

      const dotGeo = new THREE.OctahedronGeometry(0.038, 1);
      const dotMat = new THREE.MeshBasicMaterial({ color: '#e7cca0', depthTest: false });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(pt);
      dot.renderOrder = 20;
      grp.add(dot);

      if (caliperPtsRef.current.length === 2) {
        const [a, b] = caliperPtsRef.current;
        const lineGeo = new THREE.BufferGeometry().setFromPoints([a, b]);
        const lineMat = new THREE.LineBasicMaterial({ color: '#e7cca0', depthTest: false });
        const line = new THREE.Line(lineGeo, lineMat);
        line.renderOrder = 19;
        grp.add(line);

        const distMm = a.distanceTo(b) * built.mmPerUnit;
        onCaliperRef.current?.(Math.round(distMm * 10) / 10, 2);
      } else {
        onCaliperRef.current?.(null, 1);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (userOrbiting) return;
      if (stateRef.current.caliperMode) {
        renderer.domElement.style.cursor = 'crosshair';
        return;
      }
      const res = raycastSpecimen(e.clientX, e.clientY);
      const nextId = res?.part?.id ?? null;
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
        onHoverRef.current?.(res?.part ? res.part.label : null);
        if (builtRef.current) {
          applyStudioMaterialState(builtRef.current.parts, {
            xray: stateRef.current.xray,
            colorFragments: stateRef.current.colorFragments,
            showNeighbors: stateRef.current.showNeighbors,
            peeledIds: stateRef.current.peeledIds,
            hoveredId: nextId,
            anatomicalFocus: stateRef.current.anatomicalFocus,
            brainViewMode: stateRef.current.brainViewMode,
          });
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const distSq = (e.clientX - downX) ** 2 + (e.clientY - downY) ** 2;
      if (distSq > 25) return;
      const res = raycastSpecimen(e.clientX, e.clientY);
      if (!res) return;
      if (stateRef.current.caliperMode) {
        addCaliperPoint(res.point);
        return;
      }
      if (res.part && onPeelRef.current) {
        hoveredIdRef.current = null;
        onHoverRef.current?.(null);
        onPeelRef.current(res.part.id);
      }
    };

    const onPointerLeave = () => {
      if (hoveredIdRef.current) {
        hoveredIdRef.current = null;
        renderer.domElement.style.cursor = stateRef.current.caliperMode ? 'crosshair' : 'grab';
        onHoverRef.current?.(null);
        if (builtRef.current) {
          applyStudioMaterialState(builtRef.current.parts, {
            xray: stateRef.current.xray,
            colorFragments: stateRef.current.colorFragments,
            showNeighbors: stateRef.current.showNeighbors,
            peeledIds: stateRef.current.peeledIds,
            hoveredId: null,
            anatomicalFocus: stateRef.current.anatomicalFocus,
            brainViewMode: stateRef.current.brainViewMode,
          });
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const resize = () => {
      const w = Math.max(host.clientWidth, 2);
      const h = Math.max(host.clientHeight, 2);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      pipeline.setSize(w, h);
      setViewportSize({ w, h });
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let rafId = 0;
    let frameCount = 0;
    let lastTime = performance.now();
    const tmpPos = new THREE.Vector3();
    const tmpScale = new THREE.Vector3();
    const tmpWorld = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const baseQuat = new THREE.Quaternion();
    const targetQuat = new THREE.Quaternion();
    const tmpCamRight = new THREE.Vector3();
    const tmpCamUp = new THREE.Vector3();
    const tmpCamFwd = new THREE.Vector3();
    const tmpInvRootQuat = new THREE.Quaternion();

    const animate = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      const sp = springRef.current;

      let dispTarget = st.displaced ? 1 : 0;
      let cutoutGlow = 0;

      if (st.manualTimeline !== null) {
        sp.videoT = st.manualTimeline;
        const evalRes = evaluateCutoutVideoTimeline(sp.videoT);
        dispTarget = evalRes.disp;
        cutoutGlow = evalRes.highlight;
      } else if (st.animateMotion) {
        sp.videoT = (sp.videoT + dt / 7.2) % 1;
        const evalRes = evaluateCutoutVideoTimeline(sp.videoT);
        dispTarget = evalRes.disp;
        cutoutGlow = evalRes.highlight;
      }
      const explTarget = st.exploded ? 1 : 0;

      const k = 120;
      const d = 19;
      sp.dispVel += ((dispTarget - sp.disp) * k - sp.dispVel * d) * dt;
      sp.disp += sp.dispVel * dt;
      sp.explVel += ((explTarget - sp.expl) * k - sp.explVel * d) * dt;
      sp.expl += sp.explVel * dt;

      if (camTargetRef.current.active) {
        const camAlpha = 1 - Math.exp(-8.5 * dt);
        camera.position.lerp(camTargetRef.current.pos, camAlpha);
        controls.target.lerp(camTargetRef.current.target, camAlpha);
        if (
          camera.position.distanceTo(camTargetRef.current.pos) < 0.015 &&
          controls.target.distanceTo(camTargetRef.current.target) < 0.015
        ) {
          camTargetRef.current.active = false;
        }
      }

      const built = builtRef.current;
      if (built) {
        if (st.animateMotion && !userOrbiting && !st.caliperMode) {
          const targetYaw = Math.sin(sp.videoT * Math.PI * 2) * 0.16;
          built.root.rotation.y += (targetYaw - built.root.rotation.y) * Math.min(1, dt * 4.0);
        } else if (!st.animateMotion) {
          built.root.rotation.y += (0 - built.root.rotation.y) * Math.min(1, dt * 6);
        }

        for (const p of built.parts) {
          // For 3D Brain Studios, ONLY slide the Right Hemisphere shell open in 'open' mode!
          // In 'axial', 'coronal', and 'glass' modes, keep both hemispheres aligned symmetrically.
          const partDisp = p.brainLayer === 'right-shell' && st.brainViewMode !== 'open' ? 0 : sp.disp;

          tmpPos.copy(p.basePos).lerp(p.displacedPos, partDisp);
          tmpPos.addScaledVector(p.explodePos, sp.expl);
          p.group.position.copy(tmpPos);

          targetQuat.setFromEuler(p.displacedRot);
          tmpQuat.copy(baseQuat).slerp(targetQuat, Math.max(0, Math.min(1.15, partDisp)));
          p.group.quaternion.copy(tmpQuat);

          tmpScale.set(1, 1, 1).lerp(p.displacedScale, Math.max(0, Math.min(1.15, sp.disp)));
          p.group.scale.copy(tmpScale);

          // Diagnostic pathology spotlight glow (0.16 at rest, softly boosted up to 0.34 during Pathology phase)
          const isPathologySpotlight =
            Boolean(p.isPathologyAccent) ||
            (Boolean(p.isCutoutFragment) && p.brainLayer !== 'right-shell');
          if (isPathologySpotlight && !p.isNeighbor && !st.xray && hoveredIdRef.current !== p.id) {
            for (const m of p.corticalMeshes) {
              const mt = m.material;
              if (mt instanceof THREE.MeshPhysicalMaterial || mt instanceof THREE.MeshStandardMaterial) {
                mt.emissive.set(p.colorHex);
                mt.emissiveIntensity = 0.16 + cutoutGlow * 0.18;
              }
            }
          }
        }
      }

      controls.update();
      pipeline.render(dt);

      frameCount++;
      if (st.animateMotion && st.manualTimeline === null && frameCount % 6 === 0) {
        onTimelineRef.current?.(sp.videoT);
      }
      if (frameCount === 1 || frameCount % 4 === 0) {
        camera.updateMatrixWorld();
        camera.matrixWorld.extractBasis(tmpCamRight, tmpCamUp, tmpCamFwd);
        if (built) {
          tmpInvRootQuat.copy(built.root.quaternion).invert();
          tmpCamRight.applyQuaternion(tmpInvRootQuat);
          tmpCamUp.applyQuaternion(tmpInvRootQuat);
          tmpCamFwd.applyQuaternion(tmpInvRootQuat);
        }
        const prev = lastBasisRef.current;
        const eps = 0.0025;
        if (
          !prev ||
          Math.abs(prev.rx - tmpCamRight.x) > eps ||
          Math.abs(prev.ry - tmpCamRight.y) > eps ||
          Math.abs(prev.rz - tmpCamRight.z) > eps ||
          Math.abs(prev.ux - tmpCamUp.x) > eps ||
          Math.abs(prev.uy - tmpCamUp.y) > eps ||
          Math.abs(prev.uz - tmpCamUp.z) > eps ||
          Math.abs(prev.fx - tmpCamFwd.x) > eps ||
          Math.abs(prev.fy - tmpCamFwd.y) > eps ||
          Math.abs(prev.fz - tmpCamFwd.z) > eps
        ) {
          const nextBasis = {
            rx: tmpCamRight.x,
            ry: tmpCamRight.y,
            rz: tmpCamRight.z,
            ux: tmpCamUp.x,
            uy: tmpCamUp.y,
            uz: tmpCamUp.z,
            fx: tmpCamFwd.x,
            fy: tmpCamFwd.y,
            fz: tmpCamFwd.z,
          };
          lastBasisRef.current = nextBasis;
          setOrientationBasis(nextBasis);
        }
      }
      if (built && frameCount % 3 === 0) {
        if (!st.showLabels) {
          setMarginCallouts((prev) => (prev.length ? [] : prev));
        } else {
          const w = host.clientWidth;
          const h = host.clientHeight;
          const isGlassBrain =
            st.studioId === 'neuro-dementia' ||
            st.studioId === 'neuro-leukodystrophy' ||
            st.studioId === 'neuro-hiv-cns' ||
            st.studioId === 'neuro-vascular';

          const isPathologyPart = (part: BuiltStudioScene['parts'][number]) =>
            Boolean(part.isPathologyAccent) ||
            (Boolean(part.isCutoutFragment) && part.brainLayer !== 'right-shell');

          const getPriority = (part: BuiltStudioScene['parts'][number]) => {
            const pathFlag = isPathologyPart(part);
            const hasSub = Boolean(part.pinSublabel);
            if (pathFlag && hasSub) return 4; // Tier 1: Pathology/cutout with pinSublabel
            if (hasSub) return 3;             // Tier 2: Key anatomical landmark with pinSublabel
            if (pathFlag) return 2;           // Tier 3: Unlabeled pathology/cutout (only if < 2 callouts)
            return 1;                         // Tier 4: Generic unlabeled background (only if < 2 callouts)
          };

          const estimateHalfHeight = (label: string, sublabel: string | undefined, isPath: boolean) => {
            const titleLines = Math.min(2, Math.max(1, Math.ceil(label.length / (isPath ? 17 : 21))));
            const subLines = sublabel ? Math.min(2, Math.max(1, Math.ceil(sublabel.length / 22))) : 0;
            const totalHeight = 10 + titleLines * 15 + (subLines > 0 ? 3 + subLines * 14 : 0);
            return Math.ceil(totalHeight * 0.5) + 2;
          };

          const hasAccents = built.parts.some((bp) => isPathologyPart(bp) || Boolean(bp.pinSublabel));
          const ordered = [...built.parts].sort((a, b) => getPriority(b) - getPriority(a));

          const rawItems: MarginCallout[] = [];
          const seen = new Set<string>();
          for (const p of ordered) {
            if (p.isNeighbor || p.isGlassCortex || !p.group.visible) continue;
            const pathFlag = isPathologyPart(p);
            const cleanSub =
              p.pinSublabel && p.pinSublabel.trim().toLowerCase() !== p.label.trim().toLowerCase()
                ? p.pinSublabel
                : undefined;
            const hasSub = Boolean(p.pinSublabel);
            if (p.brainLayer === 'right-shell' && !pathFlag && !hasSub) continue;
            if (hasAccents && isGlassBrain && !pathFlag && !hasSub) continue;
            // Tier 3 (unlabeled cutaway/pathology) & Tier 4 (generic background) only emit if < 2 callouts found
            if (!hasSub && rawItems.length >= 2) break;
            if (seen.has(p.label)) continue;
            if (rawItems.length >= 3) break;
            seen.add(p.label);

            tmpWorld.copy(p.pinLocalPos);
            p.group.localToWorld(tmpWorld);
            tmpWorld.project(camera);
            if (tmpWorld.z >= 1 || tmpWorld.z < -1) continue;

            const sx = (tmpWorld.x * 0.5 + 0.5) * w;
            const sy = (-tmpWorld.y * 0.5 + 0.5) * h;
            if (sx < 40 || sx > w - 40 || sy < 40 || sy > h - 40) continue;

            const side: 'left' | 'right' = sx < w * 0.5 ? 'left' : 'right';
            const halfH = estimateHalfHeight(p.label, cleanSub, pathFlag);
            const topBase = side === 'right' ? 112 : 78;
            const minY = topBase + halfH;
            const maxY = Math.max(minY, h - 118 - halfH);

            rawItems.push({
              id: p.id,
              label: p.label,
              sublabel: cleanSub,
              anchorX: sx,
              anchorY: sy,
              labelY: Math.max(minY, Math.min(maxY, sy)),
              halfH,
              side,
              isPathology: pathFlag,
            });
          }

          // Dynamic box-height collision resolution per margin column (forward + backward passes)
          for (const side of ['left', 'right'] as const) {
            const topBase = side === 'right' ? 112 : 78;
            const col = rawItems.filter((c) => c.side === side).sort((a, b) => a.labelY - b.labelY);
            if (col.length === 0) continue;
            col[0].labelY = Math.max(topBase + col[0].halfH, col[0].labelY);
            for (let i = 1; i < col.length; i++) {
              const minAllowed = col[i - 1].labelY + col[i - 1].halfH + col[i].halfH + 14;
              if (col[i].labelY < minAllowed) {
                col[i].labelY = minAllowed;
              }
            }
            const last = col[col.length - 1];
            const lastMaxY = Math.max(topBase + last.halfH, h - 118 - last.halfH);
            if (last.labelY > lastMaxY) {
              last.labelY = lastMaxY;
              for (let i = col.length - 2; i >= 0; i--) {
                const maxAllowed = col[i + 1].labelY - col[i + 1].halfH - col[i].halfH - 14;
                if (col[i].labelY > maxAllowed) {
                  col[i].labelY = Math.max(topBase + col[i].halfH, maxAllowed);
                }
              }
            }
          }
          setMarginCallouts(rawItems);
        }
      }
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      controls.dispose();
      pipeline.dispose();
      envTex.dispose();
      builtRef.current?.dispose();
      builtRef.current = null;
      sceneRef.current = null;
      rendererRef.current = null;
      pipelineRef.current = null;
      renderer.dispose();
    };
  }, [clearCaliperVisuals]);

  // Load / swap sculpted 3D studio scene seamlessly
  useEffect(() => {
    let cancelled = false;
    const isInitialLoad = !builtRef.current;
    if (isInitialLoad) setLoading(true);

    buildStudio3DScene(studioId, typeId)
      .then((built) => {
        if (cancelled || !sceneRef.current) {
          built.dispose();
          return;
        }
        if (builtRef.current) {
          sceneRef.current.remove(builtRef.current.root);
          builtRef.current.dispose();
        }
        builtRef.current = built;
        sceneRef.current.add(built.root);

        const { center, radius, tight } = computeFocusedBounds(
          built,
          stateRef.current.anatomicalFocus,
          stateRef.current.brainViewMode
        );
        const framed = computeFramedCamera(stateRef.current.cameraView, center, radius, tight);
        camTargetRef.current = { pos: framed.pos, target: framed.target, active: true };
        springRef.current.disp = stateRef.current.displaced ? (isInitialLoad ? 0.92 : 0.15) : 0;
        springRef.current.dispVel = 0;

        applyStudioMaterialState(built.parts, {
          xray: stateRef.current.xray,
          colorFragments: stateRef.current.colorFragments,
          showNeighbors: stateRef.current.showNeighbors,
          peeledIds: stateRef.current.peeledIds,
          hoveredId: null,
          anatomicalFocus: stateRef.current.anatomicalFocus,
          brainViewMode: stateRef.current.brainViewMode,
        });
        if (rendererRef.current) {
          rendererRef.current.localClippingEnabled = stateRef.current.sliceEnabled;
        }
        if (stateRef.current.sliceEnabled) {
          clipPlaneRef.current.normal.copy(getSliceNormal(stateRef.current.sliceAxis));
          clipPlaneRef.current.constant = stateRef.current.slicePos * built.boundingRadius * 1.15;
          for (const p of built.parts) {
            const shouldClip = p.brainLayer !== 'deep-core' && p.brainLayer !== 'lesion';
            for (const m of [...p.corticalMeshes, ...p.cancellousMeshes]) {
              const mt = m.material as THREE.Material;
              mt.clippingPlanes = shouldClip ? [clipPlaneRef.current] : [];
              mt.clipShadows = shouldClip;
              if (mt.userData?.kind === 'cortical' && shouldClip) {
                mt.side = THREE.DoubleSide;
              }
            }
          }
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [studioId, typeId]);

  const leftEdgeX = Math.min(190, viewportSize.w * 0.24);
  const rightEdgeX = Math.max(viewportSize.w - 190, viewportSize.w * 0.76);

  return (
    <div className="v2-s3d-viewport-cell">
      <div ref={hostRef} className="v2-s3d-canvas-host" />

      {!compactBadge && <OrientationGizmo3D basis={orientationBasis} />}

      {loading && <div className="v2-s3d-loading">Preparing sculpted anatomy…</div>}

      {compactBadge && (
        <div className="s3d-compare-badge">
          <span>{compactBadge}</span>
          {onRemoveCompare && (
            <button type="button" onClick={onRemoveCompare} aria-label={`Remove ${compactBadge}`}>
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {/* Editorial Pathology-First Margin Callouts (masked automatically during Unknown Case Quiz) */}
      {showLabels && marginCallouts.length > 0 && (
        <>
          <svg
            className="v2-s3d-leaders-svg"
            viewBox={`0 0 ${viewportSize.w} ${viewportSize.h}`}
            aria-hidden="true"
          >
            {marginCallouts.map((c) => {
              const elbowX = c.side === 'left' ? leftEdgeX : rightEdgeX;
              const isPath = Boolean(c.isPathology);
              return (
                <g key={c.id}>
                  <polyline
                    points={`${c.anchorX},${c.anchorY} ${elbowX},${c.labelY}`}
                    fill="none"
                    stroke={isPath ? 'rgba(240, 90, 94, 0.55)' : 'rgba(214, 182, 118, 0.34)'}
                    strokeWidth="1"
                  />
                  {isPath ? (
                    <>
                      <circle
                        cx={c.anchorX}
                        cy={c.anchorY}
                        r="6"
                        fill="none"
                        stroke="rgba(240, 90, 94, 0.45)"
                        strokeWidth="1"
                      />
                      <circle cx={c.anchorX} cy={c.anchorY} r="3.5" fill="#f05a5e" />
                    </>
                  ) : (
                    <circle cx={c.anchorX} cy={c.anchorY} r="2.5" fill="#d9be88" />
                  )}
                </g>
              );
            })}
          </svg>
          {marginCallouts.map((c) => (
            <div
              key={c.id}
              className={`v2-s3d-margin-label ${c.side === 'left' ? 'is-left' : 'is-right'}${c.isPathology ? ' is-pathology' : ''}`}
              style={{ top: `${c.labelY}px` }}
            >
              <span className="v2-s3d-margin-name">{c.label}</span>
              {c.sublabel && <span className="v2-s3d-margin-sub">{c.sublabel}</span>}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

interface FocusOption {
  id: AnatomicalFocus;
  label: string;
  camId: string;
}

const STUDIO_FOCUS_OPTIONS: Partial<Record<StudioKind, readonly FocusOption[]>> = {
  'shoulder-instability': [
    { id: 'together', label: 'Together', camId: 'ap' },
    { id: 'glenoid', label: 'Glenoid', camId: 'enface' },
    { id: 'humerus', label: 'Humeral Head', camId: 'posterolat' },
  ],
  'hip-fai': [
    { id: 'together', label: 'Together', camId: 'ap' },
    { id: 'primary', label: 'Acetabulum', camId: 'enface' },
    { id: 'secondary', label: 'Femoral Head', camId: 'dunn' },
  ],
  'knee-meniscus': [
    { id: 'together', label: 'Together', camId: 'above' },
    { id: 'primary', label: 'Medial', camId: 'above' },
    { id: 'secondary', label: 'Lateral', camId: 'above' },
  ],
  'wrist-tfcc': [
    { id: 'together', label: 'Together', camId: 'pa' },
    { id: 'primary', label: 'Carpus', camId: 'pa' },
    { id: 'secondary', label: 'TFCC', camId: 'above' },
  ],
  'lumbar-spine': [
    { id: 'together', label: 'Together', camId: 'oblique' },
    { id: 'primary', label: 'Vertebrae', camId: 'sagittal' },
    { id: 'secondary', label: 'Disc & Nerves', camId: 'axial' },
  ],
  'pelvis-acetabulum': [
    { id: 'together', label: 'Together', camId: 'ap' },
    { id: 'primary', label: 'Pelvic Ring', camId: 'ap' },
    { id: 'secondary', label: 'Acetabulum', camId: 'judet' },
  ],
  'aortic-vascular': [
    { id: 'together', label: 'Together', camId: 'laO' },
    { id: 'primary', label: 'Aorta', camId: 'laO' },
    { id: 'secondary', label: 'Pulmonary', camId: 'pa' },
  ],
  'renal-bosniak': [
    { id: 'together', label: 'Together', camId: 'coronal' },
    { id: 'primary', label: 'Parenchyma', camId: 'coronal' },
    { id: 'secondary', label: 'Lesion & Hilum', camId: 'hilum' },
  ],
  'liver-lirads': [
    { id: 'together', label: 'Together', camId: 'ap' },
    { id: 'primary', label: 'Capsule', camId: 'ap' },
    { id: 'secondary', label: 'Vessels & Lesions', camId: 'oblique' },
  ],
  'headneck-spaces': [
    { id: 'together', label: 'Together', camId: 'axial34' },
    { id: 'primary', label: 'Bones & Airway', camId: 'axial34' },
    { id: 'secondary', label: 'Spaces & Masses', camId: 'topAxial' },
  ],
};

function getDefaultAnatomicalFocus(
  studioId: StudioKind,
  typeId: string
): { focus: AnatomicalFocus; camId: string } | null {
  if (studioId === 'shoulder-instability') {
    if (typeId === 'Hill-Sachs') return { focus: 'humerus', camId: 'posterolat' };
    if (typeId === 'Normal' || typeId === 'Perthes' || typeId === 'HAGL' || typeId === 'BHAGL') {
      return { focus: 'together', camId: 'ap' };
    }
    if (typeId === 'Reverse' || typeId === 'Kim' || typeId === 'POLPSA') {
      return { focus: 'glenoid', camId: 'postglenoid' };
    }
    return { focus: 'glenoid', camId: 'enface' };
  }
  if (studioId === 'hip-fai') {
    if (typeId === 'AVN-Steinberg') return { focus: 'secondary', camId: 'ap' };
    if (typeId === 'Cam') return { focus: 'together', camId: 'dunn' };
    if (typeId === 'Labral-Tear' || typeId === 'Chondral-Delam') {
      return { focus: 'primary', camId: 'enface' };
    }
    return { focus: 'together', camId: 'ap' };
  }
  if (studioId === 'knee-meniscus') {
    if (typeId === 'Root-Tear' || typeId === 'Ramp-Lesion') {
      return { focus: 'together', camId: 'posterior' };
    }
    if (typeId === 'Horizontal-Cleavage') {
      return { focus: 'together', camId: 'oblique' };
    }
    return { focus: 'together', camId: 'above' };
  }
  if (studioId === 'wrist-tfcc') {
    if (typeId === 'Perilunate') return { focus: 'together', camId: 'lat' };
    if (typeId === 'SLIL-DISI') return { focus: 'together', camId: 'dorsal' };
    return { focus: 'together', camId: 'pa' };
  }
  if (studioId === 'lumbar-spine') {
    if (typeId === 'Spondylolysis' || typeId === 'Burst-TLICS') {
      return { focus: 'together', camId: 'sagittal' };
    }
    if (typeId === 'Far-Lateral') return { focus: 'together', camId: 'ap' };
    return { focus: 'together', camId: 'oblique' };
  }
  if (studioId === 'aortic-vascular') {
    if (typeId === 'Saddle-PE') return { focus: 'together', camId: 'pa' };
    return { focus: 'together', camId: 'laO' };
  }
  if (studioId === 'renal-bosniak') {
    if (typeId === 'Clear-Cell-RCC') return { focus: 'together', camId: 'oblique' };
    return { focus: 'together', camId: 'coronal' };
  }
  if (studioId === 'liver-lirads') {
    if (typeId === 'LR-M-Cholangio') return { focus: 'together', camId: 'oblique' };
    return { focus: 'together', camId: 'ap' };
  }
  if (studioId === 'pelvis-acetabulum') {
    if (typeId === 'Acetabular-Post-Wall') return { focus: 'together', camId: 'judet' };
    return { focus: 'together', camId: 'ap' };
  }
  if (studioId === 'headneck-spaces') {
    return { focus: 'together', camId: 'axial34' };
  }
  return null;
}

function getDefaultBrainInterior(
  studioId: StudioKind,
  typeId: string
): {
  mode: BrainInteriorMode;
  camId: string;
  sliceAxis: SliceAxis;
  slicePos: number;
} {
  if (studioId === 'neuro-vascular') {
    if (typeId === 'Normal') {
      return { mode: 'willis', camId: 'willis', sliceAxis: 'axial', slicePos: 0.14 };
    }
    if (typeId === 'Epidural-Hematoma' || typeId === 'Subdural-Hematoma') {
      return { mode: 'full', camId: 'anterior34', sliceAxis: 'axial', slicePos: 0.14 };
    }
    if (typeId === 'Venous-Sinus-CVST') {
      return { mode: 'willis', camId: 'sagittal', sliceAxis: 'axial', slicePos: 0.14 };
    }
    if (typeId === 'Basal-Ganglia-ICH') {
      return { mode: 'axial', camId: 'axial', sliceAxis: 'axial', slicePos: 0.05 };
    }
    if (typeId === 'Aneurysmal-SAH') {
      return { mode: 'willis', camId: 'willis', sliceAxis: 'axial', slicePos: 0.08 };
    }
    return { mode: 'glass', camId: 'anterior34', sliceAxis: 'axial', slicePos: 0.16 };
  }
  // Midline brainstem & basal cistern pathologies -> Right Hemisphere peels cleanly aside!
  if (typeId === 'PSP' || typeId === 'MSA' || typeId === 'CNS-TB' || typeId === 'Normal') {
    return { mode: 'peel', camId: 'lat', sliceAxis: 'sagittal', slicePos: 0.02 };
  }
  // Hippocampal MTA, NPH Callosal Angle (DESH), FTD anterior temporal, ADLD descending CST -> Coronal Cut!
  if (typeId === 'Alzheimer' || typeId === 'NPH' || typeId === 'FTD' || typeId === 'ADLD') {
    return { mode: 'coronal', camId: 'ap', sliceAxis: 'coronal', slicePos: 0.14 };
  }
  // Basal ganglia rings, corpus callosum butterfly, U-fibers, splenium, tigroid, periventricular WM -> Axial Cut!
  return { mode: 'axial', camId: 'above', sliceAxis: 'axial', slicePos: 0.06 };
}

export function Studio3DWorkspace({
  studioDef,
  activeTypeId,
  onSelectType,
  onSwitchStudio,
  onExitToLibrary,
}: Studio3DWorkspaceProps) {
  const activeTypeIdx = Math.max(
    0,
    studioDef.types.findIndex((t) => t.id === activeTypeId)
  );
  const activeType = studioDef.types[activeTypeIdx] ?? studioDef.types[0];
  const isGlassBrainStudio =
    studioDef.id === 'neuro-dementia' ||
    studioDef.id === 'neuro-leukodystrophy' ||
    studioDef.id === 'neuro-hiv-cns' ||
    studioDef.id === 'neuro-vascular';

  const [anatomicalFocus, setAnatomicalFocus] = useState<AnatomicalFocus>(() => {
    const def = getDefaultAnatomicalFocus(studioDef.id, activeType.id);
    return def ? def.focus : 'together';
  });
  const [brainViewMode, setBrainViewMode] = useState<BrainInteriorMode>(() =>
    isGlassBrainStudio ? getDefaultBrainInterior(studioDef.id, activeType.id).mode : 'open'
  );
  const [cameraIdx, setCameraIdx] = useState(() => {
    const focusDef = getDefaultAnatomicalFocus(studioDef.id, activeType.id);
    if (focusDef) {
      const idx = studioDef.cameras.findIndex((c) => c.id === focusDef.camId);
      if (idx >= 0) return idx;
    } else if (isGlassBrainStudio) {
      const targetId = getDefaultBrainInterior(studioDef.id, activeType.id).camId;
      const idx = studioDef.cameras.findIndex((c) => c.id === targetId);
      if (idx >= 0) return idx;
    }
    return 0;
  });
  const [cameraTrigger, setCameraTrigger] = useState(1);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [studioMenuOpen, setStudioMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [displaced, setDisplaced] = useState(true);
  const [exploded, setExploded] = useState(false);
  // Plays surgical cut-out explainer video loop automatically by default for all pathologies!
  const [animateMotion, setAnimateMotion] = useState(true);
  const [timelinePos, setTimelinePos] = useState(0.62);
  const [manualTimeline, setManualTimeline] = useState<number | null>(null);
  const [sliceEnabled, setSliceEnabled] = useState(() => {
    if (!isGlassBrainStudio) return false;
    const def = getDefaultBrainInterior(studioDef.id, activeType.id);
    return def.mode === 'axial' || def.mode === 'coronal';
  });
  const [slicePos, setSlicePos] = useState(() =>
    isGlassBrainStudio ? getDefaultBrainInterior(studioDef.id, activeType.id).slicePos : 0.05
  );
  const [sliceAxis, setSliceAxis] = useState<SliceAxis>(() =>
    isGlassBrainStudio ? getDefaultBrainInterior(studioDef.id, activeType.id).sliceAxis : 'coronal'
  );
  const [peeledIds, setPeeledIds] = useState<Set<string>>(() => new Set());
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [xray, setXray] = useState(false);
  // Natural museum-ivory bone with direct pathology shading by default (no flat mint/orange tinting)
  const [colorFragments, setColorFragments] = useState(false);
  const [showNeighbors, setShowNeighbors] = useState(true);
  // Editorial pathology-first margin callouts ON by default (automatically masked during Quiz Mode)
  const [showLabels, setShowLabels] = useState(true);
  const [caliperMode, setCaliperMode] = useState(false);
  const [caliperMm, setCaliperMm] = useState<number | null>(null);
  const [caliperPoints, setCaliperPoints] = useState(0);
  const [caliperClearTrigger, setCaliperClearTrigger] = useState(0);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showRealCase, setShowRealCase] = useState(false);
  const [activePlateIdx, setActivePlateIdx] = useState(0);
  const [lightboxPlate, setLightboxPlate] = useState<{ src: string; title: string } | null>(null);

  const atlasPlate = getAtlasPlateForCase(studioDef.id, activeType.id);
  const [stageMode, setStageMode] = useState<'plate' | '3d'>(() => atlasPlate?.defaultMode ?? '3d');
  const isShowingPlate = Boolean(atlasPlate) && stageMode === 'plate' && compareIds.length === 0;

  const isExtraAxialHematoma =
    studioDef.id === 'neuro-vascular' &&
    (activeType.id === 'Epidural-Hematoma' || activeType.id === 'Subdural-Hematoma');

  const referencePlates: Array<{ label: string; title: string; src: string }> =
    studioDef.id === 'neuro-vascular'
      ? activeType.id === 'Venous-Sinus-CVST'
        ? [
            {
              label: 'Dural Sinuses',
              title: 'Cerebral Dural Venous Sinuses & Bridging Veins Reference Plate',
              src: '/cases/neuro/cvst-sinuses-plate.jpg',
            },
            {
              label: 'Clinical CT/MRI',
              title: studioDef.realCaseTitle,
              src: studioDef.realCaseImage,
            },
            {
              label: 'Axial Brain',
              title: 'Axial Basal Ganglia & Suture Anatomy Reference Plate',
              src: '/cases/neuro/axial-brain-ganglia-plate.jpg',
            },
          ]
        : [
            {
              label: 'Clinical CT/MRI',
              title: isExtraAxialHematoma
                ? 'Extra-Axial Hematoma — Sagittal MRI & Axial NCCT Correlation'
                : studioDef.realCaseTitle,
              src: isExtraAxialHematoma
                ? '/cases/neuro/intracranial-hemorrhage-ct-mri.jpg'
                : studioDef.realCaseImage,
            },
            {
              label: 'Circle of Willis',
              title: '3D Circle of Willis Cerebral Angiography Reference Plate',
              src: '/cases/neuro/circle-of-willis-3d-plate.jpg',
            },
            {
              label: 'Axial Brain',
              title: 'Axial Basal Ganglia & Suture Anatomy Reference Plate',
              src: '/cases/neuro/axial-brain-ganglia-plate.jpg',
            },
            {
              label: 'Deep Brain',
              title: 'Internal Deep Brain Structures Dissection Reference Plate',
              src: '/cases/neuro/deep-brain-structures-plate.jpg',
            },
          ]
      : studioDef.id === 'headneck-spaces'
        ? [
            {
              label: 'Clinical CECT',
              title: studioDef.realCaseTitle,
              src: studioDef.realCaseImage,
            },
            {
              label: 'Axial Neck Map',
              title: 'Suprahyoid Deep Neck Spaces Harnsberger Axial Plate',
              src: '/cases/head-neck/suprahyoid-spaces-plate.jpg',
            },
          ]
        : isGlassBrainStudio
          ? [
              {
                label: 'Clinical MRI',
                title: studioDef.realCaseTitle,
                src: studioDef.realCaseImage,
              },
              {
                label: 'Deep Structures',
                title: 'Internal Deep Brain Structures Dissection Reference Plate',
                src: '/cases/neuro/deep-brain-structures-plate.jpg',
              },
            ]
          : [
              {
                label: 'Clinical Case',
                title: studioDef.realCaseTitle,
                src: studioDef.realCaseImage,
              },
            ];
  const currentRefPlate = referencePlates[activePlateIdx] ?? referencePlates[0];

  const [showSidePanel, setShowSidePanel] = useState(true);
  const [quizMode, setQuizMode] = useState(false);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'type' | 'measurements' | 'classification' | 'dictation'>('type');
  const [copiedDictation, setCopiedDictation] = useState(false);

  const isQuizMasked = quizMode && !quizRevealed;

  const radDepth = getRadiologistDepth(studioDef.id, activeType.id);
  const activeDictationText = radDepth?.synopticDictation ?? studioDef.dictationTemplate;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Reset Board Unknown Case Quiz, reference plate & stage mode whenever studio changes
  useEffect(() => {
    setQuizMode(false);
    setQuizRevealed(false);
    setActivePlateIdx(0);
    setLightboxPlate(null);
    const nextPlate = getAtlasPlateForCase(studioDef.id, studioDef.types[0]?.id ?? 'Normal');
    setStageMode(nextPlate?.defaultMode ?? '3d');
  }, [studioDef.id, studioDef.types]);

  // Smart default anatomical focus + interior brain cut plane per lesion
  useEffect(() => {
    setPeeledIds(new Set());
    setHoveredLabel(null);
    setActivePlateIdx(0);
    const nextPlate = getAtlasPlateForCase(studioDef.id, activeType.id);
    if (nextPlate?.hide3DToggle) {
      setStageMode('plate');
    }
    const focusDef = getDefaultAnatomicalFocus(studioDef.id, activeType.id);
    if (focusDef) {
      setAnatomicalFocus(focusDef.focus);
      setSliceEnabled(false);
      const idx = studioDef.cameras.findIndex((c) => c.id === focusDef.camId);
      if (idx >= 0) {
        setCameraIdx(idx);
        setCameraTrigger((t) => t + 1);
      }
    } else if (isGlassBrainStudio) {
      setAnatomicalFocus('together');
      const def = getDefaultBrainInterior(studioDef.id, activeType.id);
      setBrainViewMode(def.mode);
      setSliceAxis(def.sliceAxis);
      setSlicePos(def.slicePos);
      setSliceEnabled(def.mode === 'axial' || def.mode === 'coronal');
      const idx = studioDef.cameras.findIndex((c) => c.id === def.camId);
      if (idx >= 0) {
        setCameraIdx(idx);
        setCameraTrigger((t) => t + 1);
      }
    } else {
      setAnatomicalFocus('together');
      setSliceEnabled(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioDef.id, activeType.id]);

  const handleSelectBrainInterior = useCallback(
    (nextMode: BrainInteriorMode) => {
      setBrainViewMode(nextMode);
      const isVasc = studioDef.id === 'neuro-vascular';
      if (nextMode === 'axial') {
        setSliceAxis('axial');
        setSlicePos(isVasc ? 0.05 : 0.06);
        setSliceEnabled(true);
        const idx = studioDef.cameras.findIndex((c) => c.id === (isVasc ? 'axial' : 'above'));
        if (idx >= 0) setCameraIdx(idx);
      } else if (nextMode === 'coronal') {
        setSliceAxis('coronal');
        setSlicePos(isVasc ? 0.16 : 0.14);
        setSliceEnabled(true);
        const idx = studioDef.cameras.findIndex((c) => c.id === (isVasc ? 'anterior34' : 'ap'));
        if (idx >= 0) setCameraIdx(idx);
      } else if (nextMode === 'willis') {
        setSliceEnabled(false);
        const idx = studioDef.cameras.findIndex((c) => c.id === 'willis');
        if (idx >= 0) setCameraIdx(idx);
      } else if (nextMode === 'peel' || nextMode === 'open') {
        setSliceEnabled(false);
        const idx = studioDef.cameras.findIndex((c) => c.id === (isVasc ? 'anterior34' : 'lat'));
        if (idx >= 0) setCameraIdx(idx);
      } else if (nextMode === 'deep') {
        setSliceEnabled(false);
        const idx = studioDef.cameras.findIndex((c) => c.id === (isVasc ? 'anterior34' : 'ap'));
        if (idx >= 0) setCameraIdx(idx);
      } else if (nextMode === 'full') {
        setSliceEnabled(false);
        const idx = studioDef.cameras.findIndex((c) => c.id === 'anterior34');
        if (idx >= 0) setCameraIdx(idx);
      } else {
        setSliceEnabled(false);
        const idx = studioDef.cameras.findIndex((c) => c.id === (isVasc ? 'anterior34' : 'ap'));
        if (idx >= 0) setCameraIdx(idx);
      }
      setCameraTrigger((t) => t + 1);
    },
    [studioDef.id, studioDef.cameras]
  );

  const focusOptions = STUDIO_FOCUS_OPTIONS[studioDef.id];

  const handleSelectAnatomicalFocus = useCallback(
    (nextFocus: AnatomicalFocus) => {
      setAnatomicalFocus(nextFocus);
      const opt = STUDIO_FOCUS_OPTIONS[studioDef.id]?.find((o) => o.id === nextFocus);
      if (opt) {
        const idx = studioDef.cameras.findIndex((c) => c.id === opt.camId);
        if (idx >= 0) setCameraIdx(idx);
        setCameraTrigger((t) => t + 1);
      }
    },
    [studioDef.id, studioDef.cameras]
  );

  const activeCamera = studioDef.cameras[cameraIdx] ?? studioDef.cameras[0];

  const handlePeelPart = useCallback((partId: string) => {
    setPeeledIds((prev) => {
      const next = new Set(prev);
      next.add(partId);
      return next;
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    setManualTimeline(null);
    setAnimateMotion((v) => !v);
  }, []);

  const handleScrubTimeline = useCallback((val: number) => {
    setAnimateMotion(false);
    setManualTimeline(val);
    setTimelinePos(val);
  }, []);

  const restorePeeled = useCallback(() => {
    setPeeledIds(new Set());
  }, []);

  const handleToggleQuiz = useCallback(() => {
    setQuizMode((prev) => {
      const next = !prev;
      setQuizRevealed(false);
      if (next) {
        setShowSidePanel(true);
        setCompareIds([]);
        setShowRealCase(false);
      }
      return next;
    });
  }, []);

  const handleSwitchStudio = useCallback(
    (nextId: StudioKind) => {
      setCameraIdx(0);
      setCompareIds([]);
      setExploded(false);
      setDisplaced(true);
      setManualTimeline(null);
      setAnimateMotion(true);
      setXray(false);
      setSliceEnabled(false);
      setCaliperMode(false);
      setQuizMode(false);
      setQuizRevealed(false);
      setStudioMenuOpen(false);
      onSwitchStudio(nextId);
    },
    [onSwitchStudio]
  );

  const toggleCompare = useCallback(() => {
    setCompareIds((prev) => {
      if (prev.length > 0) return [];
      const others = studioDef.types.filter((t) => t.id !== activeType.id).slice(0, 1);
      return [activeType.id, ...others.map((o) => o.id)];
    });
  }, [studioDef.types, activeType.id]);

  const toggleAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.src = studioDef.audioUrl;
      a.play()
        .then(() => setIsPlayingAudio(true))
        .catch(() => setIsPlayingAudio(false));
    } else {
      a.pause();
      setIsPlayingAudio(false);
    }
  }, [studioDef.audioUrl]);

  const goPrev = useCallback(() => {
    if (activeTypeIdx > 0) onSelectType(studioDef.types[activeTypeIdx - 1].id);
  }, [activeTypeIdx, studioDef.types, onSelectType]);

  const goNext = useCallback(() => {
    if (activeTypeIdx < studioDef.types.length - 1) onSelectType(studioDef.types[activeTypeIdx + 1].id);
  }, [activeTypeIdx, studioDef.types, onSelectType]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (e.key === ' ') {
        e.preventDefault();
        handleTogglePlay();
      } else if (!quizMode && k === 'd') {
        setManualTimeline(null);
        setAnimateMotion(false);
        setDisplaced((v) => !v);
      } else if (k === 'e') setExploded((v) => !v);
      else if (k === 's') setSliceEnabled((v) => !v);
      else if (k === 'r') restorePeeled();
      else if (k === 'x') setXray((v) => !v);
      else if (!quizMode && k === 'c') setColorFragments((v) => !v);
      else if (!quizMode && k === 'n') setShowLabels((v) => !v);
      else if (k === 'm') setCaliperMode((v) => !v);
      else if (k === 'p') setShowSidePanel((v) => !v);
      else if (!quizMode && k === 'v') toggleCompare();
      else if (!quizMode && e.key === 'ArrowRight') goNext();
      else if (!quizMode && e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowRealCase(false);
        setMoreMenuOpen(false);
        setCameraMenuOpen(false);
        setStudioMenuOpen(false);
        setCaliperMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quizMode, toggleCompare, goNext, goPrev, restorePeeled, handleTogglePlay]);

  const copyDictation = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(activeDictationText).catch(() => {});
    }
    setCopiedDictation(true);
    window.setTimeout(() => setCopiedDictation(false), 1800);
  };

  return (
    <div className="v2-s3d-shell">
      <audio
        ref={audioRef}
        onEnded={() => setIsPlayingAudio(false)}
        onError={() => setIsPlayingAudio(false)}
      />

      {/* Unified 48px Architectural Top Bar (Left: Back/Studio/Camera · Center: Title · Right: 5 Icons) */}
      <header className="v2-topbar is-fluid">
        <div className="v2-topbar-inner">
          <div className="v2-topbar-left">
            <button
              type="button"
              className="v2-icon-btn"
              onClick={onExitToLibrary}
              title="Back to Library"
              aria-label="Back to Library"
            >
              <ArrowLeft size={16} />
            </button>

            <div className="v2-menu-wrap">
              <button
                type="button"
                className="v2-nav-link"
                onClick={() => {
                  setStudioMenuOpen((v) => !v);
                  setCameraMenuOpen(false);
                  setMoreMenuOpen(false);
                }}
              >
                <span>Studios</span>
                <ChevronDown size={13} />
              </button>
              {studioMenuOpen && (
                <div className="v2-menu-panel is-left">
                  {STUDIO_3D_CATALOG.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`v2-menu-item ${s.id === studioDef.id ? 'is-active' : ''}`}
                      onClick={() => handleSwitchStudio(s.id)}
                    >
                      <span>
                        {s.titlePrefix}
                        {s.titleItalic}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!isShowingPlate && (
              <div className="v2-menu-wrap">
                <button
                  type="button"
                  className="v2-nav-link"
                  onClick={() => {
                    setCameraMenuOpen((v) => !v);
                    setStudioMenuOpen(false);
                    setMoreMenuOpen(false);
                  }}
                  aria-label="Select camera angle"
                >
                  <Camera size={13} />
                  <span>{activeCamera.label}</span>
                </button>
                {cameraMenuOpen && (
                  <div className="v2-menu-panel is-left">
                    {studioDef.cameras.map((cam, idx) => (
                      <button
                        key={cam.id}
                        type="button"
                        className={`v2-menu-item ${idx === cameraIdx ? 'is-active' : ''}`}
                        onClick={() => {
                          setCameraIdx(idx);
                          setCameraTrigger((t) => t + 1);
                          setCameraMenuOpen(false);
                        }}
                      >
                        <span>{cam.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="v2-topbar-center">
            <span className="v2-topbar-title">
              {studioDef.titlePrefix}
              <em>{studioDef.titleItalic}</em>
            </span>
          </div>

          {/* Calm 4-Control Topbar Action Rail */}
          <div className="v2-topbar-right" style={{ gap: '6px' }}>
            {!isShowingPlate && (
              <button
                type="button"
                className={`v2-icon-btn ${showLabels && !isQuizMasked ? 'is-active' : ''}`}
                onClick={() => {
                  if (!isQuizMasked) setShowLabels((v) => !v);
                }}
                disabled={isQuizMasked}
                title="Toggle Pathology Callouts (N)"
                aria-label="Toggle pathology callouts"
              >
                <Tag size={15} />
              </button>
            )}

            <button
              type="button"
              className={`v2-s3d-quiz-btn ${quizMode ? 'is-active' : ''}`}
              onClick={handleToggleQuiz}
              aria-pressed={quizMode}
              title={quizMode ? 'Exit Unknown Case Quiz' : 'Start Unknown Case Quiz'}
            >
              <ClipboardCheck size={13} />
              <span>Quiz</span>
            </button>

            <button
              type="button"
              className={`v2-icon-btn ${showSidePanel ? 'is-active' : ''}`}
              onClick={() => setShowSidePanel((v) => !v)}
              title={showSidePanel ? 'Hide teaching panel (P)' : 'Show teaching panel (P)'}
              aria-label="Toggle teaching panel"
            >
              <PanelRight size={15} />
            </button>

            <div className="v2-menu-wrap">
              <button
                type="button"
                className={`v2-icon-btn ${moreMenuOpen || caliperMode || compareIds.length > 0 ? 'is-active' : ''}`}
                onClick={() => {
                  setMoreMenuOpen((v) => !v);
                  setCameraMenuOpen(false);
                  setStudioMenuOpen(false);
                }}
                title="Tools & View Options"
                aria-label="More options"
              >
                <MoreHorizontal size={16} />
              </button>

              {moreMenuOpen && (
                <div className="v2-menu-panel">
                  {atlasPlate && (
                    <>
                      <button
                        type="button"
                        className={`v2-menu-item ${stageMode === '3d' ? 'is-active' : ''}`}
                        onClick={() => {
                          setStageMode((m) => (m === 'plate' ? '3d' : 'plate'));
                          setMoreMenuOpen(false);
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Box size={13} /> {stageMode === 'plate' ? '3D Model View (Beta)' : 'Return to Atlas Plate'}
                        </span>
                      </button>
                      <div className="v2-menu-sep" />
                    </>
                  )}
                  <button
                    type="button"
                    className={`v2-menu-item ${sliceEnabled ? 'is-active' : ''}`}
                    onClick={() => {
                      setSliceEnabled((v) => !v);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Scissors size={13} /> Cross-Section Slice
                    </span>
                    <span className="v2-kbd-hint">S</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${exploded ? 'is-active' : ''}`}
                    onClick={() => {
                      setExploded((v) => !v);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Expand size={13} /> Explode Anatomy
                    </span>
                    <span className="v2-kbd-hint">E</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${xray ? 'is-active' : ''}`}
                    onClick={() => {
                      setXray((v) => !v);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Scan size={13} /> {studioDef.xrayLabel}
                    </span>
                    <span className="v2-kbd-hint">X</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${displaced ? 'is-active' : ''}`}
                    onClick={() => {
                      setAnimateMotion(false);
                      setDisplaced((v) => !v);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <SlidersHorizontal size={13} />
                      {displaced ? studioDef.displacedLabel : studioDef.reducedLabel}
                    </span>
                    <span className="v2-kbd-hint">D</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${showLabels && !isQuizMasked ? 'is-active' : ''}`}
                    disabled={isQuizMasked}
                    onClick={() => {
                      if (!isQuizMasked) setShowLabels((v) => !v);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Tag size={13} /> Pathology Callouts
                    </span>
                    <span className="v2-kbd-hint">N</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${caliperMode ? 'is-active' : ''}`}
                    onClick={() => {
                      setCaliperMode((v) => !v);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Ruler size={13} /> Caliper (mm)
                    </span>
                    <span className="v2-kbd-hint">M</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${compareIds.length > 0 ? 'is-active' : ''}`}
                    onClick={() => {
                      toggleCompare();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Columns2 size={13} /> Compare 50 / 50
                    </span>
                    <span className="v2-kbd-hint">V</span>
                  </button>

                  <div className="v2-menu-sep" />

                  <button
                    type="button"
                    className={`v2-menu-item ${colorFragments ? 'is-active' : ''}`}
                    onClick={() => setColorFragments((v) => !v)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Palette size={13} /> Tint Fragments
                    </span>
                    <span className="v2-kbd-hint">C</span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${showNeighbors ? 'is-active' : ''}`}
                    onClick={() => setShowNeighbors((v) => !v)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Layers size={13} /> Ghosted Neighbors
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${showRealCase ? 'is-active' : ''}`}
                    onClick={() => {
                      setShowRealCase((v) => !v);
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <ImageIcon size={13} /> Clinical Reference Plate
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`v2-menu-item ${isPlayingAudio ? 'is-active' : ''}`}
                    onClick={() => {
                      toggleAudio();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                      <Headphones size={13} /> {isPlayingAudio ? 'Pause Voiceover' : 'Play Voiceover'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Split Reading-Room Workspace: Left 3D Specimen Canvas | Right Editorial Teaching Panel */}
      <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <div className="v2-s3d-body">
          <div className="v2-s3d-main">
            {/* Clean Zero-Clutter 3D Stage */}
            <div className={`v2-s3d-stage ${compareIds.length > 0 ? 'is-compare' : ''}`}>
        {/* Clean Stage Mode Toggle: Shown for 2D/3D hybrid studios (hidden on pure Brain Atlas plates unless user entered 3D from More menu) */}
        {atlasPlate && !atlasPlate.hide3DToggle && compareIds.length === 0 && (
          <div className="v2-stage-mode-switch" role="tablist" aria-label="Stage view mode">
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === 'plate'}
              className={stageMode === 'plate' ? 'is-active' : ''}
              onClick={() => setStageMode('plate')}
            >
              Atlas Plate
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={stageMode === '3d'}
              className={stageMode === '3d' ? 'is-active' : ''}
              onClick={() => setStageMode('3d')}
            >
              {atlasPlate.toggle3DLabel ?? '3D Spin'}
            </button>
          </div>
        )}

        {atlasPlate && atlasPlate.hide3DToggle && stageMode === '3d' && compareIds.length === 0 && (
          <div className="v2-stage-mode-switch" role="group" aria-label="Return to illustrated atlas">
            <button
              type="button"
              className="is-active"
              onClick={() => setStageMode('plate')}
            >
              ← Illustrated Atlas
            </button>
          </div>
        )}

        {isShowingPlate && atlasPlate ? (
          <AtlasPlateStage
            key={`${studioDef.id}:${activeType.id}`}
            plate={atlasPlate}
            masked={isQuizMasked}
            onSwitchTo3D={() => setStageMode('3d')}
            onExpandPlate={(src, title) => setLightboxPlate({ src, title })}
          />
        ) : compareIds.length > 0 ? (
          compareIds.map((cid) => {
            const spec = studioDef.types.find((t) => t.id === cid) ?? activeType;
            return (
              <Studio3DViewport
                key={cid}
                studioId={studioDef.id}
                typeId={cid}
                cameraView={activeCamera}
                cameraTrigger={cameraTrigger}
                displaced={displaced}
                exploded={exploded}
                xray={xray}
                colorFragments={colorFragments}
                showNeighbors={showNeighbors}
                showLabels={showLabels && !isQuizMasked}
                animateMotion={animateMotion}
                manualTimeline={manualTimeline}
                sliceEnabled={sliceEnabled}
                slicePos={slicePos}
                sliceAxis={sliceAxis}
                anatomicalFocus={anatomicalFocus}
                brainViewMode={brainViewMode}
                caliperMode={caliperMode}
                caliperClearTrigger={caliperClearTrigger}
                peeledIds={peeledIds}
                onPeelPart={handlePeelPart}
                onHoverPart={setHoveredLabel}
                onCaliperUpdate={(mm, count) => {
                  setCaliperMm(mm);
                  setCaliperPoints(count);
                }}
                compactBadge={`${spec.pillLabel} · ${spec.title}`}
                onRemoveCompare={() =>
                  setCompareIds((prev) => (prev.length <= 2 ? [] : prev.filter((x) => x !== cid)))
                }
              />
            );
          })
        ) : (
          <Studio3DViewport
            studioId={studioDef.id}
            typeId={activeType.id}
            cameraView={activeCamera}
            cameraTrigger={cameraTrigger}
            displaced={displaced}
            exploded={exploded}
            xray={xray}
            colorFragments={colorFragments}
            showNeighbors={showNeighbors}
            showLabels={showLabels && !isQuizMasked}
            animateMotion={animateMotion}
            manualTimeline={manualTimeline}
            onTimelineProgress={setTimelinePos}
            sliceEnabled={sliceEnabled}
            slicePos={slicePos}
            sliceAxis={sliceAxis}
            anatomicalFocus={anatomicalFocus}
            brainViewMode={brainViewMode}
            caliperMode={caliperMode}
            caliperClearTrigger={caliperClearTrigger}
            peeledIds={peeledIds}
            onPeelPart={handlePeelPart}
            onHoverPart={setHoveredLabel}
            onCaliperUpdate={(mm, count) => {
              setCaliperMm(mm);
              setCaliperPoints(count);
            }}
          />
        )}

        {/* Interactive Caliper HUD (only visible in 3D when Caliper mode is active) */}
        {!isShowingPlate && caliperMode && (
          <div className="v2-s3d-caliper-hud">
            <Ruler size={13} />
            {caliperMm !== null ? (
              <span>
                Distance <strong>{caliperMm.toFixed(1)} mm</strong>
              </span>
            ) : (
              <span>
                {caliperPoints === 1
                  ? 'Click second landmark on specimen'
                  : 'Click two points to measure (mm)'}
              </span>
            )}
            {caliperPoints > 0 && (
              <button
                type="button"
                className="v2-s3d-caliper-clear"
                onClick={() => setCaliperClearTrigger((n) => n + 1)}
                aria-label="Clear caliper measurement"
                title="Clear measurement"
              >
                <RotateCcw size={12} />
              </button>
            )}
            <button
              type="button"
              className="v2-s3d-caliper-clear"
              onClick={() => setCaliperMode(false)}
              aria-label="Exit caliper mode"
              title="Exit caliper (Esc)"
            >
              <X size={13} />
            </button>
          </div>
        )}

        {/* Quiet Bottom-Left Focus Switcher (3D Mode Only) */}
        {!isShowingPlate && (
        <div className="v2-s3d-hud-bl">
          {focusOptions && (
            <div className="v2-s3d-focus-bar" role="group" aria-label="Anatomical focus">
              {focusOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={anatomicalFocus === opt.id ? 'is-active' : ''}
                  onClick={() => handleSelectAnatomicalFocus(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          {isGlassBrainStudio && (
            <div className="v2-s3d-focus-bar" role="group" aria-label="Brain peel and interior view">
              {(
                studioDef.id === 'neuro-vascular'
                  ? ([
                      { id: 'full', label: 'Brain', title: 'Full intact gyrated cortex' },
                      { id: 'peel', label: 'Peel', title: 'Peel outer cortex to reveal deep internal structures' },
                      { id: 'axial', label: 'Axial', title: 'Interactive axial CT/DWI surgical slice' },
                      { id: 'willis', label: 'Willis', title: 'Symmetrical 3D Circle of Willis arteries only' },
                      { id: 'glass', label: 'Glass', title: 'Translucent glass cortex with vascular territory tint' },
                    ] as const)
                  : ([
                      { id: 'axial', label: 'Axial', title: 'Axial surgical cut plane' },
                      { id: 'coronal', label: 'Coronal', title: 'Coronal surgical cut plane' },
                      { id: 'peel', label: 'Peel', title: 'Peel outer cortex to reveal deep structures' },
                      { id: 'glass', label: 'Glass', title: 'Translucent glass brain' },
                    ] as const)
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  className={
                    brainViewMode === opt.id || (opt.id === 'peel' && (brainViewMode === 'open' || brainViewMode === 'deep'))
                      ? 'is-active'
                      : ''
                  }
                  onClick={() => handleSelectBrainInterior(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
          {peeledIds.size > 0 && (
            <button
              type="button"
              className="v2-s3d-notes-trigger"
              onClick={restorePeeled}
              title="Restore peeled structures (R)"
            >
              <RotateCcw size={13} />
              <span>Restore ({peeledIds.size})</span>
            </button>
          )}
          {hoveredLabel && !caliperMode && !isQuizMasked && (
            <div className="v2-s3d-hover-readout">
              {hoveredLabel}
              <span>· Click to peel</span>
            </div>
          )}
        </div>
        )}

              {/* Video-Style Surgical Cut-Out Timeline Scrubber */}
              {!isShowingPlate && !sliceEnabled && (
                <div className="v2-s3d-timeline" aria-label="Surgical cut-out video timeline">
                  <button
                    type="button"
                    className="v2-s3d-timeline-play"
                    onClick={handleTogglePlay}
                    title={animateMotion ? 'Pause cut-out animation (Space)' : 'Play cut-out animation (Space)'}
                    aria-label={animateMotion ? 'Pause animation' : 'Play animation'}
                  >
                    {animateMotion ? <Pause size={12} /> : <Play size={12} fill="currentColor" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={0.99}
                    step={0.01}
                    value={timelinePos}
                    onChange={(e) => handleScrubTimeline(Number(e.target.value))}
                    aria-label="Scrub cut-out animation"
                  />
                  <span className="v2-s3d-timeline-phase">
                    {evaluateCutoutVideoTimeline(timelinePos).phaseLabel}
                  </span>
                </div>
              )}

              {/* Multi-Plane Cutaway Cross-Section Bar */}
        {!isShowingPlate && sliceEnabled && (
          <div className="v2-s3d-slice-bar">
            <Scissors size={13} style={{ color: 'var(--v2-gold)' }} />
            <div className="v2-s3d-slice-axes" role="group" aria-label="Cutaway plane">
              {(['coronal', 'sagittal', 'axial'] as const).map((ax) => (
                <button
                  key={ax}
                  type="button"
                  className={sliceAxis === ax ? 'is-active' : ''}
                  onClick={() => setSliceAxis(ax)}
                >
                  {ax.slice(0, 3).toUpperCase()}
                </button>
              ))}
            </div>
            <input
              type="range"
              min={-0.95}
              max={0.95}
              step={0.02}
              value={slicePos}
              onChange={(e) => setSlicePos(Number(e.target.value))}
              aria-label="Cutaway cross-section depth"
            />
          </div>
        )}

        {/* Optional PiP Clinical Reference Plate */}
        {showRealCase && (
          <div className="s3d-real-case-pip">
            <div className="s3d-pip-head">
              <span>{studioDef.realCaseTitle}</span>
              <button type="button" onClick={() => setShowRealCase(false)} aria-label="Close case">
                <X size={13} />
              </button>
            </div>
            <img src={studioDef.realCaseImage} alt={studioDef.realCaseTitle} />
          </div>
        )}
      </div>

            {/* Ultra-Low-Profile Bottom Classification Bar (masked during active unrevealed Unknown Case Quiz) */}
            {isQuizMasked ? (
              <footer className="v2-s3d-dock is-quiz-masked" role="status" aria-live="polite">
                <span className="v2-s3d-quiz-mask-dot" aria-hidden="true" />
                <span className="v2-s3d-quiz-mask-text">
                  Unknown Case Active · Inspect the 3D specimen and answer in the panel
                </span>
              </footer>
            ) : (
              <footer className={`v2-s3d-dock ${showSidePanel ? '' : 'has-drawer-trigger'}`}>
                {!showSidePanel && (
                  <div className="v2-s3d-dock-left">
                    <h1 className="v2-s3d-dock-title">{activeType.title}</h1>
                  </div>
                )}

                <div className="v2-s3d-type-bar" role="tablist" aria-label="Classification types">
                  <button
                    type="button"
                    className="v2-icon-btn v2-s3d-type-arrow"
                    onClick={goPrev}
                    disabled={activeTypeIdx === 0}
                    aria-label="Previous type"
                  >
                    <ChevronLeft size={15} />
                  </button>

                  <div className="v2-s3d-type-scroll">
                    {studioDef.types.map((t) => (
                      <div key={t.id} style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={t.id === activeType.id}
                          className={`v2-s3d-type-btn ${t.id === activeType.id ? 'is-active' : ''}`}
                          onClick={(e) => {
                            onSelectType(t.id);
                            e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                          }}
                        >
                          {t.pillLabel}
                        </button>
                        {t.dividerAfter && <span className="v2-s3d-type-divider" aria-hidden="true" />}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="v2-icon-btn v2-s3d-type-arrow"
                    onClick={goNext}
                    disabled={activeTypeIdx >= studioDef.types.length - 1}
                    aria-label="Next type"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                {!showSidePanel && (
                  <div className="v2-s3d-dock-right">
                    <Drawer.Trigger asChild>
                      <button type="button" className="v2-s3d-notes-trigger">
                        <span>Notes &amp; Dictation</span>
                        <ChevronUp size={14} />
                      </button>
                    </Drawer.Trigger>
                  </div>
                )}
              </footer>
            )}
          </div>

          {/* Persistent Editorial Clinical Teaching Panel / Board-Style Unknown Case Quiz Drawer */}
          {showSidePanel && (
            <aside
              className="v2-s3d-panel"
              aria-label={quizMode ? 'Board-style unknown case quiz' : 'Clinical explanation and imaging features'}
            >
              {quizMode ? (
                <Studio3DQuizPanel
                  studioId={studioDef.id}
                  activeTypeId={activeType.id}
                  onSelectCaseType={onSelectType}
                  onRevealChange={setQuizRevealed}
                  onClose={() => {
                    setQuizMode(false);
                    setQuizRevealed(false);
                  }}
                />
              ) : (
                <>
                  <div className="v2-s3d-panel-tabs" role="tablist">
                <div className="v2-vaul-tabs">
                  {(
                    [
                      { id: 'type', label: 'Imaging' },
                      { id: 'measurements', label: 'Metrics & Mimics' },
                      { id: 'classification', label: 'Framework' },
                      { id: 'dictation', label: 'Dictation' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={drawerTab === tab.id}
                      className={`v2-tab ${drawerTab === tab.id ? 'is-active' : ''}`}
                      onClick={() => setDrawerTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="v2-icon-btn"
                  onClick={() => setShowSidePanel(false)}
                  title="Collapse panel for full-width 3D (P)"
                  aria-label="Collapse teaching panel"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="v2-s3d-panel-scroll">
                {drawerTab === 'type' && (
                  <>
                    <div>
                      <span className="v2-cat-label">{activeType.kicker}</span>
                      <h1 className="v2-s3d-panel-title">{activeType.title}</h1>
                    </div>

                    <p className="v2-s3d-summary-lead">{activeType.shortSubtitle}</p>

                    {currentRefPlate && (
                      <div className="v2-s3d-plate-card">
                        <div className="v2-s3d-plate-head">
                          <span className="s3d-micro-head">VISUAL GUIDE</span>
                          {referencePlates.length > 1 && (
                            <div className="v2-s3d-plate-tabs" role="tablist" aria-label="Reference plates">
                              {referencePlates.map((pl, idx) => (
                                <button
                                  key={pl.label}
                                  type="button"
                                  className={idx === activePlateIdx ? 'is-active' : ''}
                                  onClick={() => setActivePlateIdx(idx)}
                                >
                                  {pl.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          className="v2-s3d-plate-frame"
                          onClick={() => setLightboxPlate(currentRefPlate)}
                          title="Click to inspect high-resolution plate"
                        >
                          <img src={currentRefPlate.src} alt={currentRefPlate.title} loading="lazy" />
                          <span className="v2-s3d-plate-expand">
                            <Expand size={12} /> Expand
                          </span>
                        </button>
                      </div>
                    )}

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">WHAT TO LOOK FOR</span>
                      <ul className="v2-s3d-panel-list">
                        {activeType.onImaging.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">BOTTOM LINE</span>
                      <div className="v2-s3d-clinch-box">{activeType.whatItMeans}</div>
                    </div>

                    <details className="v2-s3d-details">
                      <summary>
                        <span>
                          Detailed CT / MRI Signal Matrix &amp; Overview
                          {radDepth && radDepth.sequences.length > 0 ? ` (${radDepth.sequences.length})` : ''}
                        </span>
                        <ChevronDown size={14} className="v2-s3d-details-chev" />
                      </summary>
                      <div className="v2-s3d-details-body">
                        <p className="v2-s3d-panel-def">{activeType.definition}</p>
                        {radDepth && radDepth.sequences.length > 0 && (
                          <div className="v2-rad-table">
                            {radDepth.sequences.map((row, idx) => (
                              <div key={idx} className="v2-rad-seq-row">
                                <span className="v2-rad-seq-name">{row.sequence}</span>
                                <p className="v2-rad-seq-body">{row.appearance}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </details>
                  </>
                )}

                {drawerTab === 'measurements' && (
                  <>
                    <div>
                      <span className="v2-cat-label">QUANTITATIVE PROTOCOL</span>
                      <h2 className="v2-s3d-panel-title">{activeType.title}</h2>
                    </div>

                    {radDepth && radDepth.measurements.length > 0 && (
                      <div className="v2-s3d-panel-block">
                        <span className="s3d-micro-head">MEASUREMENT PROTOCOL &amp; CUTOFFS</span>
                        <div className="v2-rad-measure-list">
                          {radDepth.measurements.map((m, idx) => (
                            <div key={idx} className="v2-rad-measure-card">
                              <div className="v2-rad-measure-head">{m.metric}</div>
                              <p className="v2-rad-measure-method">{m.method}</p>
                              <div className="v2-rad-measure-cutoff">{m.cutoff}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {radDepth && radDepth.mimics.length > 0 && (
                      <div className="v2-s3d-panel-block">
                        <span className="s3d-micro-head">DON’T CONFUSE WITH (MIMICS &amp; VARIANTS)</span>
                        <div className="v2-rad-table">
                          {radDepth.mimics.map((mx, idx) => (
                            <div key={idx} className="v2-rad-seq-row">
                              <span className="v2-rad-mimic-name">{mx.mimic}</span>
                              <p className="v2-rad-seq-body">{mx.differentiator}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">HIGH-YIELD PITFALL</span>
                      <div className="v2-s3d-pitfall-box">{studioDef.classification.pitfalls}</div>
                    </div>
                  </>
                )}

                {drawerTab === 'classification' && (
                  <>
                    <div>
                      <span className="v2-cat-label">FRAMEWORK &amp; CORRELATION</span>
                      <h2 className="v2-s3d-panel-title">
                        {studioDef.titlePrefix}
                        <em>{studioDef.titleItalic}</em>
                      </h2>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">CLINICAL CASE CORRELATION</span>
                      <button
                        type="button"
                        className="v2-rad-case-plate"
                        onClick={() => setShowRealCase((v) => !v)}
                        title="Toggle larger clinical reference plate"
                      >
                        <img src={studioDef.realCaseImage} alt={studioDef.realCaseTitle} />
                        <span className="v2-rad-case-cap">{studioDef.realCaseTitle}</span>
                      </button>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">WHY IT IS USED</span>
                      <p className="v2-s3d-panel-def">{studioDef.classification.whyUsed}</p>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">GRADED ON</span>
                      <p className="v2-s3d-panel-def">{studioDef.classification.gradedOn}</p>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">HOW TO READ IT</span>
                      <p className="v2-s3d-panel-def">{studioDef.classification.readingIt}</p>
                    </div>

                    <div className="v2-s3d-panel-block">
                      <span className="s3d-micro-head">HIGH-YIELD PITFALLS</span>
                      <div className="v2-s3d-clinch-box">{studioDef.classification.pitfalls}</div>
                    </div>
                  </>
                )}

                {drawerTab === 'dictation' && (
                  <>
                    {radDepth && radDepth.surgeonChecklist.length > 0 && (
                      <div className="v2-s3d-panel-block">
                        <span className="s3d-micro-head">SURGEON / CLINICIAN ACTIONABLE CHECKLIST</span>
                        <ul className="v2-s3d-panel-list v2-rad-checklist">
                          {radDepth.surgeonChecklist.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="s3d-dictation-box">
                      <div className="s3d-dictation-head">
                        <span className="s3d-micro-head">LESION-SPECIFIC SYNOPTIC DICTATION</span>
                        <button
                          type="button"
                          className="v2-btn-primary"
                          style={{ height: '32px', padding: '0 14px', fontSize: '12.5px' }}
                          onClick={copyDictation}
                        >
                          {copiedDictation ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedDictation ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <pre className="v2-vaul-dictation">{activeDictationText}</pre>
                    </div>
                  </>
                )}
              </div>
                </>
              )}
            </aside>
          )}
        </div>

        <Drawer.Portal>
          <Drawer.Overlay className="v2-vaul-overlay" />
          <Drawer.Content className="v2-vaul-content" aria-describedby={undefined}>
            <div className="v2-vaul-handle" />
            <div className="v2-vaul-inner">
              <div className="v2-vaul-head">
                <div>
                  <span className="v2-cat-label">{activeType.kicker}</span>
                  <Drawer.Title asChild>
                    <h2 className="v2-section-title" style={{ fontSize: '28px', marginTop: '4px' }}>
                      {activeType.title}
                    </h2>
                  </Drawer.Title>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div className="v2-vaul-tabs" role="tablist">
                    {(
                      [
                        { id: 'type', label: 'Imaging' },
                        { id: 'measurements', label: 'Metrics' },
                        { id: 'classification', label: 'Framework' },
                        { id: 'dictation', label: 'Dictation' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={drawerTab === tab.id}
                        className={`v2-tab ${drawerTab === tab.id ? 'is-active' : ''}`}
                        onClick={() => setDrawerTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <Drawer.Close asChild>
                    <button type="button" className="v2-icon-btn" aria-label="Close drawer">
                      <X size={16} />
                    </button>
                  </Drawer.Close>
                </div>
              </div>

              {drawerTab === 'type' && (
                <div className="v2-vaul-grid">
                  <div>
                    <span className="s3d-micro-head">DEFINITION</span>
                    <p className="s3d-serif-def">{activeType.definition}</p>
                    <span className="s3d-micro-head">CLINICAL SIGNIFICANCE</span>
                    <p className="s3d-body-copy">{activeType.whatItMeans}</p>
                  </div>
                  <div>
                    <span className="s3d-micro-head">SEQUENCE-BY-SEQUENCE MATRIX</span>
                    <div className="v2-rad-table">
                      {(radDepth?.sequences ?? []).map((row, i) => (
                        <div key={i} className="v2-rad-seq-row">
                          <span className="v2-rad-seq-name">{row.sequence}</span>
                          <p className="v2-rad-seq-body">{row.appearance}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'measurements' && (
                <div className="v2-vaul-grid">
                  <div>
                    <span className="s3d-micro-head">MEASUREMENT PROTOCOL</span>
                    <div className="v2-rad-measure-list">
                      {(radDepth?.measurements ?? []).map((m, i) => (
                        <div key={i} className="v2-rad-measure-card">
                          <div className="v2-rad-measure-head">{m.metric}</div>
                          <p className="v2-rad-measure-method">{m.method}</p>
                          <div className="v2-rad-measure-cutoff">{m.cutoff}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="s3d-micro-head">DON’T CONFUSE WITH</span>
                    <div className="v2-rad-table">
                      {(radDepth?.mimics ?? []).map((mx, i) => (
                        <div key={i} className="v2-rad-seq-row">
                          <span className="v2-rad-mimic-name">{mx.mimic}</span>
                          <p className="v2-rad-seq-body">{mx.differentiator}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'classification' && (
                <div className="v2-vaul-grid">
                  <div>
                    <span className="s3d-micro-head">WHY IT IS USED</span>
                    <p className="s3d-body-copy">{studioDef.classification.whyUsed}</p>
                    <span className="s3d-micro-head">GRADED ON</span>
                    <p className="s3d-body-copy">{studioDef.classification.gradedOn}</p>
                  </div>
                  <div>
                    <span className="s3d-micro-head">READING IT</span>
                    <p className="s3d-body-copy">{studioDef.classification.readingIt}</p>
                    <span className="s3d-micro-head">HIGH-YIELD PITFALLS</span>
                    <p className="s3d-body-copy is-gold">{studioDef.classification.pitfalls}</p>
                  </div>
                </div>
              )}

              {drawerTab === 'dictation' && (
                <div className="s3d-dictation-box">
                  <div className="s3d-dictation-head">
                    <span className="s3d-micro-head">LESION-SPECIFIC SYNOPTIC DICTATION</span>
                    <button type="button" className="v2-btn-primary" style={{ height: '34px' }} onClick={copyDictation}>
                      {copiedDictation ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedDictation ? 'Copied' : 'Copy Dictation'}</span>
                    </button>
                  </div>
                  <pre className="v2-vaul-dictation">{activeDictationText}</pre>
                </div>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {lightboxPlate && (
        <div
          className="v2-s3d-plate-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPlate.title}
          onClick={() => setLightboxPlate(null)}
        >
          <div className="v2-s3d-plate-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="v2-s3d-plate-lightbox-head">
              <span>{lightboxPlate.title}</span>
              <button
                type="button"
                className="v2-icon-btn"
                onClick={() => setLightboxPlate(null)}
                aria-label="Close reference plate"
              >
                <X size={15} />
              </button>
            </div>
            <img src={lightboxPlate.src} alt={lightboxPlate.title} />
          </div>
        </div>
      )}
    </div>
  );
}
