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
  const hotspots = plate.hotspots;
  const safeIdx = hotspots.length > 0 ? Math.min(selectedIdx, hotspots.length - 1) : 0;
  const active = hotspots[safeIdx] ?? null;

  const goPrev = () => {
    if (hotspots.length === 0) return;
    setSelectedIdx((i) => (i - 1 + hotspots.length) % hotspots.length);
  };

  const goNext = () => {
    if (hotspots.length === 0) return;
    setSelectedIdx((i) => (i + 1) % hotspots.length);
  };

  return (
    <div className="v2-atlas-stage">
      <div className="v2-atlas-canvas-wrap">
        <div className="v2-atlas-frame">
          <img
            src={plate.src}
            alt={plate.title}
            className="v2-atlas-img"
            draggable={false}
          />

          {/* Optional subtle SVG vector cue (e.g., PPS displacement arrow or territory highlight) */}
          {!masked && plate.vectorArrow && (
            <svg
              className="v2-atlas-svg"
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
              <line
                x1={plate.vectorArrow.x1}
                y1={plate.vectorArrow.y1}
                x2={plate.vectorArrow.x2}
                y2={plate.vectorArrow.y2}
                stroke="#f2c45a"
                strokeWidth="0.7"
                strokeDasharray="1.8 1.1"
                markerEnd="url(#v2-atlas-arrowhead)"
              />
            </svg>
          )}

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
              onClick={() => onExpandPlate(plate.src, plate.title)}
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
            Inspect the anatomical plate above or switch to 3D Spin to answer in the quiz panel.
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
              <button
                type="button"
                className="v2-atlas-3d-cta"
                onClick={onSwitchTo3D}
                title="Switch to interactive 3D model"
              >
                <Box size={13} />
                <span>3D Spin</span>
              </button>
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
