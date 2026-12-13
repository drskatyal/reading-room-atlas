import { useState } from 'react';
import { Box, ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import type { AtlasPlateConfig } from '../data/studioAtlasPlates';

export interface AtlasPlateStageProps {
  plate: AtlasPlateConfig;
  masked?: boolean;
  onSwitchTo3D: () => void;
  onExpandPlate?: (src: string, title: string) => void;
}

export function AtlasPlateStage({
  plate,
  masked = false,
  onSwitchTo3D,
  onExpandPlate,
}: AtlasPlateStageProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showPathology, setShowPathology] = useState(true);
  const [useAltView, setUseAltView] = useState(false);

  const activeView = useAltView && plate.altView ? plate.altView : plate;
  const hotspots = activeView.hotspots;
  const safeIdx = hotspots.length > 0 ? Math.min(selectedIdx, hotspots.length - 1) : 0;
  const active = hotspots[safeIdx] ?? null;
  const hasVisualOverlay = Boolean((activeView.overlays && activeView.overlays.length > 0) || activeView.vectorArrow);
  const hasAltView = Boolean(plate.altView);
  const hasTopControls = plate.hide3DToggle && (hasVisualOverlay || hasAltView);
  const label3D = plate.toggle3DLabel ?? '3D Spin';

  const handleSelectView = (nextAlt: boolean) => {
    setUseAltView(nextAlt);
    setSelectedIdx(0);
  };

  const goPrev = () => {
    if (hotspots.length === 0) return;
    setSelectedIdx((i) => (i - 1 + hotspots.length) % hotspots.length);
  };

  const goNext = () => {
    if (hotspots.length === 0) return;
    setSelectedIdx((i) => (i + 1) % hotspots.length);
  };

  const renderCompareSwitch = (variantClass: string) => (
    <div
      className={`v2-atlas-compare-switch ${variantClass}`}
      role="group"
      aria-label="Toggle pathology overlay"
    >
      <button
        type="button"
        aria-pressed={showPathology}
        className={showPathology ? 'is-active is-pathology' : ''}
        onClick={() => setShowPathology(true)}
      >
        Pathology
      </button>
      <button
        type="button"
        aria-pressed={!showPathology}
        className={!showPathology ? 'is-active' : ''}
        onClick={() => setShowPathology(false)}
      >
        Normal
      </button>
    </div>
  );

  return (
    <div className={`v2-atlas-stage ${plate.hide3DToggle && !hasTopControls ? 'is-no-top-switch' : ''}`}>
      {/* Quiet Top-Center Control Rail on Pure Atlas Brain Studios */}
      {!masked && hasTopControls && (
        <div className="v2-atlas-top-controls">
          {plate.altView && (
            <div className="v2-atlas-compare-switch" role="tablist" aria-label="Anatomical plane">
              <button
                type="button"
                role="tab"
                aria-selected={!useAltView}
                className={!useAltView ? 'is-active' : ''}
                onClick={() => handleSelectView(false)}
              >
                {plate.altView.primaryLabel}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={useAltView}
                className={useAltView ? 'is-active' : ''}
                onClick={() => handleSelectView(true)}
              >
                {plate.altView.label}
              </button>
            </div>
          )}
          {hasVisualOverlay && renderCompareSwitch('')}
        </div>
      )}

      <div className="v2-atlas-canvas-wrap">
        <div className="v2-atlas-frame">
          <img
            src={activeView.src}
            alt={activeView.title}
            className="v2-atlas-img"
            draggable={false}
          />

          {/* Calibrated Anatomical Pathology SVG Overlays + Harnsberger Displacement Vectors */}
          {!masked && hasVisualOverlay && (
            <svg
              className={`v2-atlas-svg ${showPathology ? 'is-visible' : 'is-hidden'}`}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="v2-atlas-arrowhead"
                  markerWidth="6"
                  markerHeight="6"
                  refX="4.5"
                  refY="3"
                  orient="auto"
                >
                  <path d="M 0 0.5 L 5.5 3 L 0 5.5 Z" fill="#f2c45a" />
                </marker>
              </defs>

              {activeView.overlays?.map((ov, i) => {
                if (ov.kind === 'path') {
                  return (
                    <path
                      key={`ov-p-${i}`}
                      d={ov.d}
                      fill={ov.fill ?? 'none'}
                      stroke={ov.stroke ?? 'none'}
                      strokeWidth={ov.strokeWidth ?? 0.45}
                      strokeDasharray={ov.dash}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={ov.opacity ?? 1}
                    />
                  );
                }
                if (ov.kind === 'ellipse') {
                  return (
                    <ellipse
                      key={`ov-e-${i}`}
                      cx={ov.cx}
                      cy={ov.cy}
                      rx={ov.rx}
                      ry={ov.ry}
                      transform={ov.rot ? `rotate(${ov.rot} ${ov.cx} ${ov.cy})` : undefined}
                      fill={ov.fill ?? 'none'}
                      stroke={ov.stroke ?? 'none'}
                      strokeWidth={ov.strokeWidth ?? 0.4}
                      strokeDasharray={ov.dash}
                      opacity={ov.opacity ?? 1}
                    />
                  );
                }
                return (
                  <line
                    key={`ov-l-${i}`}
                    x1={ov.x1}
                    y1={ov.y1}
                    x2={ov.x2}
                    y2={ov.y2}
                    stroke={ov.stroke}
                    strokeWidth={ov.strokeWidth ?? 0.45}
                    strokeDasharray={ov.dash}
                    strokeLinecap="round"
                    opacity={ov.opacity ?? 1}
                  />
                );
              })}

              {activeView.vectorArrow && (
                <line
                  x1={activeView.vectorArrow.x1}
                  y1={activeView.vectorArrow.y1}
                  x2={activeView.vectorArrow.x2}
                  y2={activeView.vectorArrow.y2}
                  stroke="#f2c45a"
                  strokeWidth="0.7"
                  strokeDasharray="1.8 1.1"
                  strokeLinecap="round"
                  markerEnd="url(#v2-atlas-arrowhead)"
                />
              )}
            </svg>
          )}

          {/* Compact Corner Pathology | Normal Blink Switch when outer 3D toggle occupies top-center */}
          {!masked && hasVisualOverlay && !plate.hide3DToggle && renderCompareSwitch('is-frame-corner')}

          {/* Crisp Interactive Numbered Hotspot Pins */}
          {!masked &&
            hotspots.map((hs, idx) => {
              const isActive = idx === safeIdx;
              return (
                <button
                  key={hs.id}
                  type="button"
                  className={`v2-atlas-pin ${hs.isPathology ? 'is-pathology' : 'is-landmark'} ${isActive ? 'is-active' : ''}`}
                  style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                  onClick={() => setSelectedIdx(idx)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  aria-label={`${hs.num}. ${hs.label}`}
                  aria-pressed={isActive}
                >
                  <span className="v2-atlas-pin-ring" />
                  <span className="v2-atlas-pin-num">{hs.num}</span>
                </button>
              );
            })}

          {onExpandPlate && (
            <button
              type="button"
              className="v2-atlas-expand-btn"
              onClick={() => onExpandPlate(activeView.src, activeView.title)}
              title="Expand plate full screen"
              aria-label="Expand atlas plate"
            >
              <Expand size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Quiet Bottom Interactive Callout Strip — Never Covers the Illustration */}
      {masked ? (
        <div className="v2-atlas-card is-masked">
          <span className="v2-atlas-card-kicker">UNKNOWN CASE · BLIND INSPECTION</span>
          <p className="v2-atlas-card-summary">
            {plate.hide3DToggle
              ? 'Inspect the anatomical plate above and answer in the quiz panel.'
              : `Inspect the anatomical plate above or switch to ${label3D} to answer in the quiz panel.`}
          </p>
        </div>
      ) : active ? (
        <div className="v2-atlas-footer">
          <div className={`v2-atlas-card ${active.isPathology ? 'is-pathology' : ''}`}>
            <div className="v2-atlas-card-body">
              <div className="v2-atlas-card-meta">
                <span className="v2-atlas-card-step">
                  {String(safeIdx + 1).padStart(2, '0')} / {String(hotspots.length).padStart(2, '0')}
                </span>
                <span className={`v2-atlas-card-badge ${active.isPathology ? 'is-pathology' : ''}`}>
                  {active.badge}
                </span>
              </div>
              <div className="v2-atlas-card-title">{active.label}</div>
              <p className="v2-atlas-card-summary">{active.summary}</p>
            </div>

            <div className="v2-atlas-card-actions">
              <button
                type="button"
                className="v2-icon-btn"
                onClick={goPrev}
                aria-label="Previous anatomical callout"
                title="Previous callout"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="v2-icon-btn"
                onClick={goNext}
                aria-label="Next anatomical callout"
                title="Next callout"
              >
                <ChevronRight size={15} />
              </button>
              {!plate.hide3DToggle && (
                <button
                  type="button"
                  className="v2-atlas-3d-cta"
                  onClick={onSwitchTo3D}
                  title={`Switch to interactive ${label3D} model`}
                >
                  <Box size={13} />
                  <span>{label3D}</span>
                </button>
              )}
            </div>
          </div>

          <div className="v2-atlas-pills" role="tablist" aria-label="Anatomical hotspots">
            {hotspots.map((hs, idx) => (
              <button
                key={hs.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIdx}
                className={`v2-atlas-pill ${hs.isPathology ? 'is-pathology' : ''} ${idx === safeIdx ? 'is-active' : ''}`}
                onClick={() => setSelectedIdx(idx)}
              >
                <span className="v2-atlas-pill-num">{hs.num}</span>
                <span>{hs.shortLabel ?? hs.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
