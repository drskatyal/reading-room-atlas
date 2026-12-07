import { useState } from 'react';
import { AlertCircle, Layers2, ZoomIn, ZoomOut } from 'lucide-react';

interface PathologyCaseMriPanelProps {
  imageSrc: string;
  title: string;
  caption: string;
  onToggleCompareNormal: () => void;
}

export function PathologyCaseMriPanel({
  imageSrc,
  title,
  caption,
  onToggleCompareNormal,
}: PathologyCaseMriPanelProps) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <section className="stage-pane mc-patho-panel" aria-label={`Clinical pathology MRI case: ${title}`}>
      <header className="mc-patho-header">
        <div className="mc-patho-head-left">
          <span className="mc-patho-pill">
            <AlertCircle size={11} />
            <span>REAL PATHOLOGY MRI</span>
          </span>
          <span className="mc-patho-title">{title}</span>
        </div>

        <div className="mc-patho-head-actions">
          <button
            type="button"
            className="mc-top-btn"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Fit image to frame' : 'Inspect closer'}
          >
            {zoomed ? <ZoomOut size={12} /> : <ZoomIn size={12} />}
            <span>{zoomed ? 'Fit' : 'Zoom'}</span>
          </button>

          <button
            type="button"
            className="mc-top-btn is-gold-active"
            onClick={onToggleCompareNormal}
            title="Switch to interactive scrollable normal 3T MRI stack to compare"
          >
            <Layers2 size={12} />
            <span>Compare Normal 3T</span>
          </button>
        </div>
      </header>

      <div
        className={`mc-patho-stage ${zoomed ? 'is-zoomed' : ''}`}
        onClick={() => setZoomed((z) => !z)}
        role="button"
        tabIndex={0}
        aria-label="Toggle zoom on pathology MRI image"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setZoomed((z) => !z);
          }
        }}
      >
        <img src={imageSrc} alt={title} className="mc-patho-img" />
      </div>

      <footer className="mc-patho-caption">
        <span className="mc-patho-cap-label">KEY IMAGING FINDINGS</span>
        <p>{caption}</p>
      </footer>
    </section>
  );
}
