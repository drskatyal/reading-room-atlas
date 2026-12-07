import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
  Palette,
  Pause,
  Scan,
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
  compactBadge?: string;
  onRemoveCompare?: () => void;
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
  compactBadge,
  onRemoveCompare,
}: ViewportProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const builtRef = useRef<BuiltStudioScene | null>(null);
  const springRef = useRef({
    disp: displaced ? 1 : 0,
    dispVel: 0,
    expl: exploded ? 1 : 0,
    explVel: 0,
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
    studioId,
  });
  useEffect(() => {
    stateRef.current = { displaced, exploded, xray, colorFragments, showNeighbors, showPins, studioId };
    if (builtRef.current) {
      applyStudioMaterialState(builtRef.current.parts, { xray, colorFragments, showNeighbors });
    }
  }, [displaced, exploded, xray, colorFragments, showNeighbors, showPins, studioId]);

  const camTargetRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(...cameraView.pos),
    target: new THREE.Vector3(...cameraView.target),
    active: false,
  });

  useEffect(() => {
    camTargetRef.current = {
      pos: new THREE.Vector3(...cameraView.pos),
      target: new THREE.Vector3(...cameraView.target),
      active: true,
    };
  }, [cameraView, cameraTrigger]);

  // Persistent WebGL renderer & OrbitControls (NEVER destroyed when switching types I–VI!)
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
    renderer.toneMappingExposure = 1.14;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 80);
    camera.position.set(...cameraView.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 1.6;
    controls.maxDistance = 14;
    controls.target.set(...cameraView.target);
    controls.addEventListener('start', () => {
      camTargetRef.current.active = false;
    });

    // Studio 3-Point + Soft Hemisphere Lighting
    scene.add(new THREE.HemisphereLight('#d6e6ff', '#161e34', 1.05));
    const keyLight = new THREE.DirectionalLight('#fff7ea', 1.75);
    keyLight.position.set(4.8, 6.8, 5.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#7bb4ff', 0.92);
    rimLight.position.set(-5.2, 3.2, -5.0);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight('#f4d8a8', 0.45);
    fillLight.position.set(-3.2, -3.0, 4.2);
    scene.add(fillLight);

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

      // Critically-damped spring physics (stiffness = 120, damping = 19) for tactile physical motion
      const dispTarget = st.displaced ? 1 : 0;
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

      // Update projected 3D pins every 3 frames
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
          for (const p of ordered) {
            if (p.isNeighbor || p.isGlassCortex) continue;
            if (hasAccents && st.studioId.startsWith('neuro-') && !p.isPathologyAccent && !p.pinSublabel) continue;
            if (nextPins.length >= 4) break;
            tmpWorld.copy(p.pinLocalPos);
            p.group.localToWorld(tmpWorld);
            tmpWorld.project(camera);
            const sx = (tmpWorld.x * 0.5 + 0.5) * w;
            let sy = (-tmpWorld.y * 0.5 + 0.5) * h;
            for (const existing of nextPins) {
              if (Math.abs(existing.x - sx) < 175 && Math.abs(existing.y - sy) < 36) {
                sy = existing.y + (sy >= existing.y ? 38 : -38);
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
      controls.dispose();
      builtRef.current?.dispose();
      builtRef.current = null;
      sceneRef.current = null;
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap fracture / pathology group seamlessly on the SAME live WebGL canvas (zero flash!)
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
        // Trigger subtle spring entrance from reduced -> displaced when switching types
        springRef.current.disp = stateRef.current.displaced ? 0.15 : 0;
        springRef.current.dispVel = 0;
        applyStudioMaterialState(built.parts, {
          xray: stateRef.current.xray,
          colorFragments: stateRef.current.colorFragments,
          showNeighbors: stateRef.current.showNeighbors,
        });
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

  const [displaced, setDisplaced] = useState(true);
  const [exploded, setExploded] = useState(false);
  const [xray, setXray] = useState(false);
  const [colorFragments, setColorFragments] = useState(true);
  const [showNeighbors, setShowNeighbors] = useState(true);
  const [showPins, setShowPins] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showRealCase, setShowRealCase] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'type' | 'classification' | 'dictation'>('type');
  const [copiedDictation, setCopiedDictation] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const activeCamera = studioDef.cameras[cameraIdx] ?? studioDef.cameras[0];

  useEffect(() => {
    setCameraIdx(0);
    setCompareIds([]);
    setExploded(false);
    setDisplaced(true);
    setXray(false);
  }, [studioDef.id]);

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

  // Keyboard shortcuts (exact pro workflow: D, E, X, C, N, V, Arrows)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (k === 'd') setDisplaced((v) => !v);
      else if (k === 'e') setExploded((v) => !v);
      else if (k === 'x') setXray((v) => !v);
      else if (k === 'c') setColorFragments((v) => !v);
      else if (k === 'n') setShowPins((v) => !v);
      else if (k === 'v') toggleCompare();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'Escape') {
        setDrawerOpen(false);
        setShowRealCase(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleCompare, goNext, goPrev]);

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
          />
        )}

        {/* Minimalist Floating Top-Left Controls */}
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
                    onClick={() => {
                      onSwitchStudio(s.id);
                      setStudioMenuOpen(false);
                    }}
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

        {/* Minimalist Floating Top-Right 3D Action Controls */}
        <div className="s3d-float-tr">
          <button
            type="button"
            className={`s3d-icon-pill ${exploded ? 'is-active' : ''}`}
            onClick={() => setExploded((v) => !v)}
            title="Explode fragments / lobes (E)"
          >
            <Expand size={14} />
            <span>Explode</span>
          </button>

          <button
            type="button"
            className={`s3d-icon-pill ${displaced ? 'is-active' : ''}`}
            onClick={() => setDisplaced((v) => !v)}
            title={`Toggle ${studioDef.displacedLabel} / ${studioDef.reducedLabel} (D)`}
          >
            <SlidersHorizontal size={14} />
            <span>{displaced ? studioDef.displacedLabel : studioDef.reducedLabel}</span>
          </button>

          <button
            type="button"
            className={`s3d-icon-pill ${xray ? 'is-active' : ''}`}
            onClick={() => setXray((v) => !v)}
            title={`${studioDef.xrayLabel} (X)`}
          >
            <Scan size={14} />
            <span>X-Ray</span>
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${colorFragments ? 'is-active' : ''}`}
            onClick={() => setColorFragments((v) => !v)}
            title="Color structures (C)"
          >
            <Palette size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${showNeighbors ? 'is-active' : ''}`}
            onClick={() => setShowNeighbors((v) => !v)}
            title="Toggle neighboring bones"
          >
            <Layers size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${showPins ? 'is-active' : ''}`}
            onClick={() => setShowPins((v) => !v)}
            title="Toggle 3D pins (N)"
          >
            <Tag size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${compareIds.length > 0 ? 'is-active' : ''}`}
            onClick={toggleCompare}
            title="Compare side-by-side (V)"
          >
            <Columns2 size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${showRealCase ? 'is-active' : ''}`}
            onClick={() => setShowRealCase((v) => !v)}
            title="Toggle Real Clinical CT/MRI Case Overlay"
          >
            <ImageIcon size={15} />
          </button>

          <button
            type="button"
            className={`s3d-circle-btn ${isPlayingAudio ? 'is-active' : ''}`}
            onClick={toggleAudio}
            title="Play ElevenLabs Studio Narration"
          >
            {isPlayingAudio ? <Pause size={15} /> : <Headphones size={15} />}
          </button>
        </div>

        {/* Optional PiP Real Clinical Case Overlay (Our unfair advantage — zero clutter!) */}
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

      {/* Sleek Collapsible Bottom Sheet (Roman/Type Pills + Editorial Drawer) */}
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
            <span>{drawerOpen ? 'Hide Notes' : 'Read Details & Dictation'}</span>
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
