import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Copy,
  Expand,
  Headphones,
  Image as ImageIcon,
  Layers,
  MoreHorizontal,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Scan,
  Scissors,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import {
  applyStudioMaterialState,
  buildStudio3DScene,
  type BuiltStudioScene,
  type StudioKind,
} from '../core/studio3d/studioSceneBuilder';
import {
  STUDIO_3D_CATALOG,
  type Studio3DDefinition,
  type StudioCameraView,
} from '../data/studio3dCatalog';

interface Studio3DWorkspaceProps {
  studioDef: Studio3DDefinition;
  activeTypeId: string;
  onSelectType: (typeId: string) => void;
  onSwitchStudio: (studioId: StudioKind) => void;
  onExitToLibrary: () => void;
}

interface ProjectedPin {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  visible: boolean;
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
  showPins: boolean;
  animateMotion: boolean;
  sliceEnabled: boolean;
  slicePos: number; // -1 to 1
  sliceAxis: SliceAxis;
  peeledIds: ReadonlySet<string>;
  onPeelPart?: (partId: string) => void;
  onHoverPart?: (label: string | null) => void;
  compactBadge?: string;
  onRemoveCompare?: () => void;
}

function getSliceNormal(axis: SliceAxis): THREE.Vector3 {
  if (axis === 'sagittal') return new THREE.Vector3(-1, 0, 0);
  if (axis === 'axial') return new THREE.Vector3(0, -1, 0);
  return new THREE.Vector3(0, 0, -1);
}

function computeFramedCamera(
  view: StudioCameraView,
  center: THREE.Vector3,
  radius: number
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  const dir = new THREE.Vector3(...view.pos)
    .sub(new THREE.Vector3(...view.target))
    .normalize();
  // Museum-grade 3.35x radius distance ensures generous darkroom negative space on all sides
  const dist = Math.max(radius * 3.35, 5.2);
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
  showPins,
  animateMotion,
  sliceEnabled,
  slicePos,
  sliceAxis,
  peeledIds,
  onPeelPart,
  onHoverPart,
  compactBadge,
  onRemoveCompare,
}: ViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const builtRef = useRef<BuiltStudioScene | null>(null);
  const clipPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, 0, -1), 10));
  const hoveredIdRef = useRef<string | null>(null);
  const onPeelRef = useRef(onPeelPart);
  const onHoverRef = useRef(onHoverPart);
  onPeelRef.current = onPeelPart;
  onHoverRef.current = onHoverPart;

  const springRef = useRef({
    disp: displaced ? 1 : 0,
    dispVel: 0,
    expl: exploded ? 1 : 0,
    explVel: 0,
    motionPhase: 0,
  });
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [loading, setLoading] = useState(true);

  const stateRef = useRef({
    displaced,
    exploded,
    xray,
    colorFragments,
    showNeighbors,
    showPins,
    animateMotion,
    sliceEnabled,
    slicePos,
    sliceAxis,
    peeledIds,
    studioId,
    cameraView,
  });

  useEffect(() => {
    stateRef.current = {
      displaced,
      exploded,
      xray,
      colorFragments,
      showNeighbors,
      showPins,
      animateMotion,
      sliceEnabled,
      slicePos,
      sliceAxis,
      peeledIds,
      studioId,
      cameraView,
    };
    if (rendererRef.current) {
      rendererRef.current.localClippingEnabled = sliceEnabled;
    }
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
      });
      // Attach clipping plane to every mesh material when Cutaway Slice is active
      for (const p of builtRef.current.parts) {
        const mats = [...p.corticalMeshes, ...p.cancellousMeshes].map(
          (m) => m.material as THREE.Material
        );
        for (const mt of mats) {
          mt.clippingPlanes = sliceEnabled ? [clipPlaneRef.current] : [];
          mt.clipShadows = sliceEnabled;
        }
      }
    }
  }, [
    displaced,
    exploded,
    xray,
    colorFragments,
    showNeighbors,
    showPins,
    animateMotion,
    sliceEnabled,
    slicePos,
    sliceAxis,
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
    const center = builtRef.current?.center ?? new THREE.Vector3(0, 0, 0);
    const radius = builtRef.current?.boundingRadius ?? 1.8;
    const framed = computeFramedCamera(cameraView, center, radius);
    camTargetRef.current = { pos: framed.pos, target: framed.target, active: true };
  }, [cameraView, cameraTrigger]);

  // Persistent WebGLRenderer & OrbitControls
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.localClippingEnabled = stateRef.current.sliceEnabled;
    rendererRef.current = renderer;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Museum-grade PMREM studio IBL reflections so cortical ivory, trabecular marrow, and glass cortex pop
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.62;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 80);
    camera.position.set(0, 0.4, 7.6);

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

    scene.add(new THREE.HemisphereLight('#dceaff', '#141c32', 0.92));
    const keyLight = new THREE.DirectionalLight('#fff7eb', 1.65);
    keyLight.position.set(4.8, 6.8, 5.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#7db8ff', 0.96);
    rimLight.position.set(-5.2, 3.2, -5.0);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight('#f4d4a2', 0.42);
    fillLight.position.set(-3.2, -3.0, 4.2);
    scene.add(fillLight);

    // Raycast Click-to-Peel + Hover structure inspection
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const pickPart = (clientX: number, clientY: number) => {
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
        targets.push(...p.corticalMeshes);
      }
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length === 0) return null;
      const pid = hits[0].object.userData?.partId as string | undefined;
      return pid ? built.parts.find((p) => p.id === pid) ?? null : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (userOrbiting) return;
      const hit = pickPart(e.clientX, e.clientY);
      const nextId = hit?.id ?? null;
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
        onHoverRef.current?.(hit ? hit.label : null);
        if (builtRef.current) {
          applyStudioMaterialState(builtRef.current.parts, {
            xray: stateRef.current.xray,
            colorFragments: stateRef.current.colorFragments,
            showNeighbors: stateRef.current.showNeighbors,
            peeledIds: stateRef.current.peeledIds,
            hoveredId: nextId,
          });
        }
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      const distSq = (e.clientX - downX) ** 2 + (e.clientY - downY) ** 2;
      if (distSq > 25) return; // Dragged camera, not a peel click
      const hit = pickPart(e.clientX, e.clientY);
      if (hit && onPeelRef.current) {
        hoveredIdRef.current = null;
        onHoverRef.current?.(null);
        onPeelRef.current(hit.id);
      }
    };
    const onPointerLeave = () => {
      if (hoveredIdRef.current) {
        hoveredIdRef.current = null;
        renderer.domElement.style.cursor = 'grab';
        onHoverRef.current?.(null);
        if (builtRef.current) {
          applyStudioMaterialState(builtRef.current.parts, {
            xray: stateRef.current.xray,
            colorFragments: stateRef.current.colorFragments,
            showNeighbors: stateRef.current.showNeighbors,
            peeledIds: stateRef.current.peeledIds,
            hoveredId: null,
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
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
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

    const animate = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(animate);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      const sp = springRef.current;

      // Live Motion Animation: deliberate dwell at Reduced & Displaced + gentle inspection sway
      let dispTarget = st.displaced ? 1 : 0;
      if (st.animateMotion) {
        sp.motionPhase += dt * 1.25;
        const rawWave = 0.5 - 0.5 * Math.cos(sp.motionPhase);
        const clamped = Math.max(0, Math.min(1, (rawWave - 0.14) / 0.72));
        dispTarget = clamped * clamped * (3 - 2 * clamped);
      }
      const explTarget = st.exploded ? 1 : 0;

      // Critically-damped spring physics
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
        if (st.animateMotion && !userOrbiting) {
          const targetYaw = Math.sin(sp.motionPhase * 0.42) * 0.28;
          built.root.rotation.y += (targetYaw - built.root.rotation.y) * Math.min(1, dt * 4.5);
        } else if (!st.animateMotion) {
          built.root.rotation.y += (0 - built.root.rotation.y) * Math.min(1, dt * 6);
        }

        for (const p of built.parts) {
          tmpPos.copy(p.basePos).lerp(p.displacedPos, sp.disp);
          tmpPos.addScaledVector(p.explodePos, sp.expl);
          p.group.position.copy(tmpPos);

          targetQuat.setFromEuler(p.displacedRot);
          tmpQuat.copy(baseQuat).slerp(targetQuat, Math.max(0, Math.min(1.15, sp.disp)));
          p.group.quaternion.copy(tmpQuat);

          tmpScale.set(1, 1, 1).lerp(p.displacedScale, Math.max(0, Math.min(1.15, sp.disp)));
          p.group.scale.copy(tmpScale);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      frameCount++;
      if (built && frameCount % 3 === 0) {
        if (!st.showPins) {
          setPins((prev) => (prev.length ? [] : prev));
        } else {
          const w = host.clientWidth;
          const h = host.clientHeight;
          const nextPins: ProjectedPin[] = [];
          const hasAccents = built.parts.some((bp) => bp.isPathologyAccent || bp.pinSublabel);
          const ordered = [...built.parts].sort(
            (a, b) =>
              Number(Boolean(b.isPathologyAccent || b.pinSublabel)) -
              Number(Boolean(a.isPathologyAccent || a.pinSublabel))
          );
          const seenPinLabels = new Set<string>();
          for (const p of ordered) {
            if (p.isNeighbor || p.isGlassCortex || !p.group.visible) continue;
            if (hasAccents && st.studioId.startsWith('neuro-') && !p.isPathologyAccent && !p.pinSublabel) continue;
            if (seenPinLabels.has(p.label)) continue;
            if (nextPins.length >= 3) break;
            seenPinLabels.add(p.label);
            tmpWorld.copy(p.pinLocalPos);
            p.group.localToWorld(tmpWorld);
            tmpWorld.project(camera);
            const sx = (tmpWorld.x * 0.5 + 0.5) * w;
            let sy = (-tmpWorld.y * 0.5 + 0.5) * h;
            for (const existing of nextPins) {
              if (Math.abs(existing.x - sx) < 185 && Math.abs(existing.y - sy) < 38) {
                sy = existing.y + (sy >= existing.y ? 40 : -40);
              }
            }
            const visible = tmpWorld.z < 1 && sx > 32 && sx < w - 32 && sy > 52 && sy < h - 32;
            nextPins.push({
              id: p.id,
              label: p.label,
              sublabel: p.pinSublabel,
              x: sx,
              y: sy,
              visible,
            });
          }
          setPins(nextPins);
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
      envTex.dispose();
      builtRef.current?.dispose();
      builtRef.current = null;
      sceneRef.current = null;
      rendererRef.current = null;
      renderer.dispose();
    };
  }, []);

  // Seamless zero-flash model swap + automatic bounding-sphere framing!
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
        const prevStudioChanged = isInitialLoad;
        if (builtRef.current) {
          sceneRef.current.remove(builtRef.current.root);
          builtRef.current.dispose();
        }
        builtRef.current = built;
        sceneRef.current.add(built.root);

        // Auto-frame camera generously around exact bounding sphere
        const framed = computeFramedCamera(stateRef.current.cameraView, built.center, built.boundingRadius);
        camTargetRef.current = { pos: framed.pos, target: framed.target, active: true };
        if (prevStudioChanged) {
          springRef.current.disp = 0;
        } else {
          springRef.current.disp = stateRef.current.displaced ? 0.12 : 0;
        }
        springRef.current.dispVel = 0;

        applyStudioMaterialState(built.parts, {
          xray: stateRef.current.xray,
          colorFragments: stateRef.current.colorFragments,
          showNeighbors: stateRef.current.showNeighbors,
          peeledIds: stateRef.current.peeledIds,
          hoveredId: null,
        });
        if (stateRef.current.sliceEnabled) {
          clipPlaneRef.current.normal.copy(getSliceNormal(stateRef.current.sliceAxis));
          clipPlaneRef.current.constant = stateRef.current.slicePos * built.boundingRadius * 1.15;
          for (const p of built.parts) {
            for (const m of [...p.corticalMeshes, ...p.cancellousMeshes]) {
              (m.material as THREE.Material).clippingPlanes = [clipPlaneRef.current];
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

  return (
    <div className="s3d-viewport-cell">
      <div ref={hostRef} className="s3d-webgl-host" />
      {loading && (
        <div className="s3d-loading-pill">
          <span>Preparing 3D anatomy…</span>
        </div>
      )}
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
      {showPins &&
        pins.map(
          (pin) =>
            pin.visible && (
              <div
                key={pin.id}
                className="s3d-pin"
                style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
              >
                <span className="s3d-pin-dot" />
                <span className="s3d-pin-text">
                  {pin.label}
                  {pin.sublabel ? <em> · {pin.sublabel}</em> : null}
                </span>
              </div>
            )
        )}
    </div>
  );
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

  const [cameraIdx, setCameraIdx] = useState(0);
  const [cameraTrigger, setCameraTrigger] = useState(1);
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [studioMenuOpen, setStudioMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [displaced, setDisplaced] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [animateMotion, setAnimateMotion] = useState(true);
  const [sliceEnabled, setSliceEnabled] = useState(false);
  const [slicePos, setSlicePos] = useState(0.05);
  const [sliceAxis, setSliceAxis] = useState<SliceAxis>('coronal');
  const [peeledIds, setPeeledIds] = useState<Set<string>>(() => new Set());
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [xray, setXray] = useState(false);
  const [colorFragments, setColorFragments] = useState(true);
  const [showNeighbors, setShowNeighbors] = useState(true);
  const [showPins, setShowPins] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showRealCase, setShowRealCase] = useState(false);

  // Reset peeled structures whenever switching studio or type
  useEffect(() => {
    setPeeledIds(new Set());
    setHoveredLabel(null);
  }, [studioDef.id, activeType.id]);

  const handlePeelPart = useCallback((partId: string) => {
    setPeeledIds((prev) => {
      const next = new Set(prev);
      next.add(partId);
      return next;
    });
  }, []);

  const restorePeeled = useCallback(() => {
    setPeeledIds(new Set());
  }, []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'type' | 'classification' | 'dictation'>('type');
  const [copiedDictation, setCopiedDictation] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const activeCamera = studioDef.cameras[cameraIdx] ?? studioDef.cameras[0];

  const handleSwitchStudio = useCallback(
    (nextId: StudioKind) => {
      setCameraIdx(0);
      setCompareIds([]);
      setExploded(false);
      setDisplaced(true);
      setXray(false);
      setSliceEnabled(false);
      setStudioMenuOpen(false);
      onSwitchStudio(nextId);
    },
    [onSwitchStudio]
  );

  const toggleCompare = useCallback(() => {
    setCompareIds((prev) => {
      if (prev.length > 0) return [];
      const others = studioDef.types.filter((t) => t.id !== activeType.id).slice(0, 2);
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
        setAnimateMotion((v) => !v);
      } else if (k === 'd') {
        setAnimateMotion(false);
        setDisplaced((v) => !v);
      } else if (k === 'e') setExploded((v) => !v);
      else if (k === 's') setSliceEnabled((v) => !v);
      else if (k === 'r') restorePeeled();
      else if (k === 'x') setXray((v) => !v);
      else if (k === 'c') setColorFragments((v) => !v);
      else if (k === 'n') setShowPins((v) => !v);
      else if (k === 'v') toggleCompare();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowRealCase(false);
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleCompare, goNext, goPrev, restorePeeled]);

  const copyDictation = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(studioDef.dictationTemplate).catch(() => {});
    }
    setCopiedDictation(true);
    window.setTimeout(() => setCopiedDictation(false), 1800);
  };

  return (
    <div className="s3d-shell">
      <audio
        ref={audioRef}
        onEnded={() => setIsPlayingAudio(false)}
        onError={() => setIsPlayingAudio(false)}
      />

      {/* 85% Full-Bleed Midnight-Obsidian 3D Stage */}
      <div className={`s3d-stage ${compareIds.length > 0 ? 'is-compare' : ''}`}>
        {compareIds.length > 0 ? (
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
                showPins={showPins}
                animateMotion={animateMotion}
                sliceEnabled={sliceEnabled}
                slicePos={slicePos}
                sliceAxis={sliceAxis}
                peeledIds={peeledIds}
                onPeelPart={handlePeelPart}
                onHoverPart={setHoveredLabel}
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
            showPins={showPins}
            animateMotion={animateMotion}
            sliceEnabled={sliceEnabled}
            slicePos={slicePos}
            sliceAxis={sliceAxis}
            peeledIds={peeledIds}
            onPeelPart={handlePeelPart}
            onHoverPart={setHoveredLabel}
          />
        )}

        {/* Minimalist Top-Left Cluster */}
        <div className="s3d-float-tl">
          <button
            type="button"
            className="s3d-circle-btn"
            onClick={onExitToLibrary}
            title="Back to Library"
            aria-label="Back to Library"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="s3d-dropdown-wrap">
            <button
              type="button"
              className="s3d-pill-btn"
              onClick={() => {
                setCameraMenuOpen((v) => !v);
                setStudioMenuOpen(false);
                setMoreMenuOpen(false);
              }}
            >
              <Camera size={13} />
              <span>{activeCamera.label}</span>
              <ChevronDown size={13} />
            </button>
            {cameraMenuOpen && (
              <div className="s3d-dropdown-menu">
                {studioDef.cameras.map((cam, idx) => (
                  <button
                    key={cam.id}
                    type="button"
                    className={idx === cameraIdx ? 'is-active' : ''}
                    onClick={() => {
                      setCameraIdx(idx);
                      setCameraTrigger((t) => t + 1);
                      setCameraMenuOpen(false);
                    }}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="s3d-dropdown-wrap">
            <button
              type="button"
              className="s3d-pill-btn is-gold"
              onClick={() => {
                setStudioMenuOpen((v) => !v);
                setCameraMenuOpen(false);
                setMoreMenuOpen(false);
              }}
            >
              <span>
                {studioDef.titlePrefix}
                {studioDef.titleItalic}
              </span>
              <ChevronDown size={13} />
            </button>
            {studioMenuOpen && (
              <div className="s3d-dropdown-menu is-wide">
                {STUDIO_3D_CATALOG.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={s.id === studioDef.id ? 'is-active' : ''}
                    onClick={() => handleSwitchStudio(s.id)}
                  >
                    <strong>
                      {s.titlePrefix}
                      {s.titleItalic}
                    </strong>
                    <span>{s.regionBadge}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Minimalist Top-Right Circular Icon Cluster (Zero Clutter) */}
        <div className="s3d-float-tr">
          <button
            type="button"
            className={`s3d-circle-btn ${animateMotion ? 'is-active' : ''}`}
            onClick={() => setAnimateMotion((v) => !v)}
            title="Play / Pause live injury & atrophy motion (Space)"
            aria-label="Play or pause motion"
          >
            {animateMotion ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${exploded ? 'is-active' : ''}`}
            onClick={() => setExploded((v) => !v)}
            title="Explode apart to see inner anatomy (E)"
            aria-label="Explode view"
          >
            <Expand size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${displaced && !animateMotion ? 'is-active' : ''}`}
            onClick={() => {
              setAnimateMotion(false);
              setDisplaced((v) => !v);
            }}
            title={`Toggle ${studioDef.displacedLabel} / ${studioDef.reducedLabel} (D)`}
            aria-label="Toggle displaced or reduced"
          >
            <SlidersHorizontal size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${sliceEnabled ? 'is-active' : ''}`}
            onClick={() => setSliceEnabled((v) => !v)}
            title="Cutaway Cross-Section Slice (S)"
            aria-label="Toggle cutaway slice"
          >
            <Scissors size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${xray ? 'is-active' : ''}`}
            onClick={() => setXray((v) => !v)}
            title={`${studioDef.xrayLabel} (X)`}
            aria-label="Toggle X-Ray shader"
          >
            <Scan size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${compareIds.length > 0 ? 'is-active' : ''}`}
            onClick={toggleCompare}
            title="Compare side-by-side (V)"
            aria-label="Compare side by side"
          >
            <Columns2 size={15} />
          </button>

          <div className="s3d-dropdown-wrap">
            <button
              type="button"
              className={`s3d-circle-btn ${moreMenuOpen ? 'is-active' : ''}`}
              onClick={() => {
                setMoreMenuOpen((v) => !v);
                setCameraMenuOpen(false);
                setStudioMenuOpen(false);
              }}
              title="More options"
              aria-label="More options"
            >
              <MoreHorizontal size={16} />
            </button>
            {moreMenuOpen && (
              <div className="s3d-dropdown-menu is-right">
                <button
                  type="button"
                  className={colorFragments ? 'is-active' : ''}
                  onClick={() => setColorFragments((v) => !v)}
                >
                  <span className="s3d-menu-row">
                    <Palette size={13} /> Color structures (C)
                  </span>
                </button>
                <button
                  type="button"
                  className={showNeighbors ? 'is-active' : ''}
                  onClick={() => setShowNeighbors((v) => !v)}
                >
                  <span className="s3d-menu-row">
                    <Layers size={13} /> Neighbouring bones
                  </span>
                </button>
                <button
                  type="button"
                  className={showPins ? 'is-active' : ''}
                  onClick={() => setShowPins((v) => !v)}
                >
                  <span className="s3d-menu-row">
                    <Tag size={13} /> Name the fragments (N)
                  </span>
                </button>
                <button
                  type="button"
                  className={showRealCase ? 'is-active' : ''}
                  onClick={() => {
                    setShowRealCase((v) => !v);
                    setMoreMenuOpen(false);
                  }}
                >
                  <span className="s3d-menu-row">
                    <ImageIcon size={13} /> Real Clinical CT/MRI Case
                  </span>
                </button>
                <button
                  type="button"
                  className={isPlayingAudio ? 'is-active' : ''}
                  onClick={() => {
                    toggleAudio();
                    setMoreMenuOpen(false);
                  }}
                >
                  <span className="s3d-menu-row">
                    <Headphones size={13} /> {isPlayingAudio ? 'Pause Voiceover' : 'Play Studio Voiceover'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Left Interactive Peel & Hover HUD */}
        <div className="s3d-float-bl">
          {peeledIds.size > 0 && (
            <button
              type="button"
              className="s3d-pill-btn is-gold"
              onClick={restorePeeled}
              title="Restore all peeled structures (R)"
            >
              <RotateCcw size={13} />
              <span>Restore Peeled ({peeledIds.size})</span>
            </button>
          )}
          {hoveredLabel && (
            <div className="s3d-hover-badge">
              <strong>{hoveredLabel}</strong>
              <span>Click to peel</span>
            </div>
          )}
        </div>

        {/* Interactive Multi-Plane Cutaway Cross-Section Slider (appears when Slice is active) */}
        {sliceEnabled && (
          <div className="s3d-slice-bar">
            <Scissors size={13} />
            <div className="s3d-slice-axes" role="group" aria-label="Cutaway plane">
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

        {/* Optional PiP Real Clinical Case Overlay */}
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

      {/* Sleek Collapsible Bottom Sheet */}
      <section className={`s3d-bottom-sheet ${drawerOpen ? 'is-open' : ''}`}>
        <button
          type="button"
          className="s3d-sheet-handle"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-label={drawerOpen ? 'Collapse details' : 'Expand details'}
        >
          <span className="s3d-handle-bar" />
        </button>

        <div className="s3d-sheet-top">
          <button
            type="button"
            className="s3d-step-arrow"
            onClick={goPrev}
            disabled={activeTypeIdx === 0}
            aria-label="Previous type"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="s3d-type-pills" role="tablist">
            {studioDef.types.map((t) => (
              <div key={t.id} className="s3d-pill-group">
                <button
                  type="button"
                  role="tab"
                  aria-selected={t.id === activeType.id}
                  className={`s3d-type-pill ${t.id === activeType.id ? 'is-active' : ''} ${
                    compareIds.includes(t.id) ? 'is-compared' : ''
                  }`}
                  onClick={() => onSelectType(t.id)}
                >
                  {t.pillLabel}
                </button>
                {t.dividerAfter && <span className="s3d-pill-divider" aria-hidden="true" />}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="s3d-step-arrow"
            onClick={goNext}
            disabled={activeTypeIdx >= studioDef.types.length - 1}
            aria-label="Next type"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="s3d-sheet-summary">
          <div>
            <div className="s3d-summary-title-row">
              <span className="s3d-kicker">{activeType.kicker}</span>
              <h1 className="s3d-title">{activeType.title}</h1>
            </div>
            <p className="s3d-subtitle">{activeType.shortSubtitle}</p>
          </div>

          <button
            type="button"
            className="s3d-expand-btn"
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <span>{drawerOpen ? 'Hide Notes' : 'Details & Dictation'}</span>
            {drawerOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>

        {drawerOpen && (
          <div className="s3d-drawer-body">
            <div className="s3d-drawer-tabs">
              <button
                type="button"
                className={drawerTab === 'type' ? 'is-active' : ''}
                onClick={() => setDrawerTab('type')}
              >
                TYPE
              </button>
              <button
                type="button"
                className={drawerTab === 'classification' ? 'is-active' : ''}
                onClick={() => setDrawerTab('classification')}
              >
                CLASSIFICATION
              </button>
              <button
                type="button"
                className={drawerTab === 'dictation' ? 'is-active' : ''}
                onClick={() => setDrawerTab('dictation')}
              >
                DICTATION
              </button>
            </div>

            {drawerTab === 'type' && (
              <div className="s3d-drawer-grid">
                <div>
                  <span className="s3d-micro-head">DEFINITION</span>
                  <p className="s3d-serif-def">{activeType.definition}</p>
                  <span className="s3d-micro-head">WHAT IT MEANS</span>
                  <p className="s3d-body-copy">{activeType.whatItMeans}</p>
                </div>
                <div>
                  <span className="s3d-micro-head">ON IMAGING</span>
                  <ul className="s3d-bullets">
                    {activeType.onImaging.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                  <span className="s3d-micro-head">3D STRUCTURES / FRAGMENTS</span>
                  <div className="s3d-frag-chips">
                    {activeType.fragments.map((f, i) => (
                      <span key={i} className="s3d-frag-chip">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {drawerTab === 'classification' && (
              <div className="s3d-drawer-grid">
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
                  <span className="s3d-micro-head">STRUCTURED READING-ROOM TEMPLATE</span>
                  <button type="button" className="mc-btn-gold" onClick={copyDictation}>
                    {copiedDictation ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedDictation ? 'Copied!' : 'Copy Dictation'}</span>
                  </button>
                </div>
                <pre className="s3d-dictation-pre">{studioDef.dictationTemplate}</pre>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
