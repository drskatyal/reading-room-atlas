import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Contrast,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Headphones,
  List,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  OrganSystemMeta,
  SubspecialtyModule,
  SubspecialtySlide,
} from '../data/subspecialtyCurriculum';
import { ShoulderInstabilityInteractive } from './ShoulderInstabilityInteractive';

interface SubspecialtyModulePlayerProps {
  moduleDef: SubspecialtyModule;
  systemMeta: OrganSystemMeta;
  slideIndex: number;
  onSelectSlide: (index: number) => void;
  onExitToLibrary: () => void;
  onLaunch3DShoulder?: () => void;
  autoPlayOnMount?: boolean;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SubspecialtyModulePlayer({
  moduleDef,
  systemMeta,
  slideIndex,
  onSelectSlide,
  onExitToLibrary,
  onLaunch3DShoulder,
  autoPlayOnMount = false,
}: SubspecialtyModulePlayerProps) {
  const slide: SubspecialtySlide = moduleDef.slides[slideIndex] ?? moduleDef.slides[0];
  const totalSlides = moduleDef.slides.length;
  const fullTitle = `${moduleDef.titlePrefix}${moduleDef.titleItalic}`;

  const playerRootRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [slidesDrawerOpen, setSlidesDrawerOpen] = useState(false);
  const [gradingDrawerOpen, setGradingDrawerOpen] = useState(false);
  const [activeGradeIdx, setActiveGradeIdx] = useState(0);
  const [notesCollapsed, setNotesCollapsed] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  // Viewer controls (Zoom + Window contrast)
  const [zoomLevel, setZoomLevel] = useState<1 | 1.65 | 2.25>(1);
  const [windowPreset, setWindowPreset] = useState<'standard' | 'high-contrast' | 'invert'>('standard');

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const wantsAutoPlayRef = useRef(autoPlayOnMount);

  // Reset viewer state on slide change
  useEffect(() => {
    setZoomLevel(1);
    setWindowPreset('standard');
  }, [slide.id, moduleDef.id]);

  // Reset quiz & grade selection when module changes
  useEffect(() => {
    setQuizIdx(0);
    setQuizAnswers({});
    setActiveGradeIdx(0);
  }, [moduleDef.id]);

  const togglePresentMode = useCallback(() => {
    const el = playerRootRef.current ?? document.documentElement;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Audio sync
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    setCurrentTime(0);
    setDuration(0);
    audio.pause();
    audio.src = slide.audioUrl;
    audio.load();

    if (wantsAutoPlayRef.current) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(false);
    }
  }, [slide.audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = isMuted;
  }, [isMuted]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      wantsAutoPlayRef.current = true;
      audio
        .play()
        .then(() => {
          setAudioError(null);
          setIsPlaying(true);
        })
        .catch(() => {
          setAudioError('Click play again to enable studio audio.');
          setIsPlaying(false);
        });
    } else {
      wantsAutoPlayRef.current = false;
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  const goNext = useCallback(() => {
    if (slideIndex < totalSlides - 1) onSelectSlide(slideIndex + 1);
  }, [slideIndex, totalSlides, onSelectSlide]);

  const goPrev = useCallback(() => {
    if (slideIndex > 0) onSelectSlide(slideIndex - 1);
  }, [slideIndex, onSelectSlide]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'g' || e.key === 'G') {
        setGradingDrawerOpen((v) => !v);
      } else if (e.key === 'f' || e.key === 'F') {
        togglePresentMode();
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMuted((v) => !v);
      } else if (e.key === 'c' || e.key === 'C') {
        setShowCaptions((v) => !v);
      } else if (e.key === 'Escape') {
        setSlidesDrawerOpen(false);
        setGradingDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, togglePlayPause, togglePresentMode]);

  const handleCopyDictation = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(moduleDef.dictationTemplate.rawText).catch(() => {});
    }
    setCopiedReport(true);
    window.setTimeout(() => setCopiedReport(false), 2000);
  }, [moduleDef.dictationTemplate.rawText]);

  const cycleZoom = () => {
    setZoomLevel((prev) => (prev === 1 ? 1.65 : prev === 1.65 ? 2.25 : 1));
  };

  const cycleWindow = () => {
    setWindowPreset((prev) =>
      prev === 'standard' ? 'high-contrast' : prev === 'high-contrast' ? 'invert' : 'standard'
    );
  };

  const activeQuiz = moduleDef.quizCases[quizIdx] ?? moduleDef.quizCases[0];
  const selectedQuizAnswer = activeQuiz ? quizAnswers[activeQuiz.id] : undefined;
  const activeGrade =
    moduleDef.gradingMatrix.stages[activeGradeIdx] ?? moduleDef.gradingMatrix.stages[0];

  const imgFilter =
    windowPreset === 'high-contrast'
      ? 'contrast(1.28) brightness(1.04)'
      : windowPreset === 'invert'
        ? 'invert(1) contrast(1.08)'
        : 'none';

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div ref={playerRootRef} className="mc-player-shell">
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          setIsPlaying(false);
          if (autoAdvance && slideIndex < totalSlides - 1) {
            wantsAutoPlayRef.current = true;
            onSelectSlide(slideIndex + 1);
          }
        }}
        onError={() => {
          setAudioError('Audio unavailable for this slide.');
          setIsPlaying(false);
        }}
      />

      {/* Minimalist Top Bar (≤ 6 controls) */}
      <header className="mc-topbar">
        <div className="mc-topbar-left">
          <button
            type="button"
            className="mc-top-btn"
            onClick={onExitToLibrary}
            title="Return to Curriculum Library"
          >
            <ArrowLeft size={14} />
            <span>Library</span>
          </button>

          <div className="mc-top-title">
            <span className="mc-player-system-badge">{systemMeta.shortLabel}</span>
            <span className="mc-top-deck-name">{fullTitle}</span>
            <span className="mc-top-counter">
              {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
          </div>
        </div>

        <div className="mc-topbar-right">
          <button
            type="button"
            className={`mc-top-btn ${isPlaying ? 'is-gold-active' : ''}`}
            onClick={togglePlayPause}
            title="Play or pause studio voiceover (Space)"
          >
            <Headphones size={13} />
            <span>{isPlaying ? 'Pause' : 'Voiceover'}</span>
          </button>

          <button
            type="button"
            className={`mc-top-btn ${gradingDrawerOpen ? 'is-gold-active' : ''}`}
            onClick={() => setGradingDrawerOpen((v) => !v)}
            title="Open First-Principles → Consultant Grading Matrix (G)"
          >
            <GitBranch size={13} />
            <span>Grading</span>
          </button>

          <button
            type="button"
            className={`mc-top-btn ${slidesDrawerOpen ? 'is-gold-active' : ''}`}
            onClick={() => setSlidesDrawerOpen((v) => !v)}
            title="Open slide outline"
          >
            <List size={13} />
            <span>Slides</span>
          </button>

          <button
            type="button"
            className="mc-top-btn"
            onClick={togglePresentMode}
            title="Toggle Fullscreen Present Mode (F)"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{isFullscreen ? 'Exit' : 'Present'}</span>
          </button>
        </div>
      </header>

      {/* Main Split Body: Slim 44px Roman Rail + Theatrical Stage */}
      <div className="mc-body">
        {/* Left Roman-Numeral Navigation Rail */}
        <nav className="mc-chapter-rail" aria-label="Module chapters">
          {moduleDef.slides.map((s, idx) => {
            const active = idx === slideIndex;
            const visited = idx < slideIndex;
            return (
              <button
                key={s.id}
                type="button"
                className={`mc-rail-btn ${active ? 'is-active' : visited ? 'is-visited' : ''}`}
                onClick={() => onSelectSlide(idx)}
                title={`${ROMAN[idx] ?? idx + 1}. ${s.title}`}
              >
                {ROMAN[idx] ?? idx + 1}
              </button>
            );
          })}
        </nav>

        <div className="mc-stage">
          {/* Dedicated 292px Editorial Column (Zero overlap with right stage) */}
          <aside className={`mc-teaching-card ${notesCollapsed ? 'is-collapsed' : ''}`}>
          <div className="mc-teaching-head">
            <div>
              <span className="mc-teaching-kicker">{slide.kicker}</span>
              <h1 className="mc-teaching-title">{slide.title}</h1>
            </div>
            <button
              type="button"
              className="mc-icon-btn"
              onClick={() => setNotesCollapsed((v) => !v)}
              title={notesCollapsed ? 'Expand teaching notes' : 'Collapse teaching notes'}
            >
              {notesCollapsed ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </div>

          {!notesCollapsed && (
            <div className="mc-teaching-body">
              <p className="mc-teaching-lead">{slide.lead}</p>

              {slide.bullets.length > 0 && (
                <ul className="mc-teaching-bullets">
                  {slide.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}

              <div className="mc-pearl-box">
                <span className="mc-pearl-label">CONSULTANT PEARL</span>
                <p>{slide.consultantPearl}</p>
              </div>

              {slide.kind === 'report' && (
                <button
                  type="button"
                  className="mc-btn-gold subspec-copy-cta"
                  onClick={handleCopyDictation}
                >
                  {copiedReport ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedReport ? 'Dictation Copied' : 'Copy Structured Dictation'}</span>
                </button>
              )}

              {slide.kind !== 'grading' && (
                <button
                  type="button"
                  className="mc-btn-glass subspec-grading-cta"
                  onClick={() => setGradingDrawerOpen(true)}
                >
                  <GitBranch size={13} />
                  <span>Open {moduleDef.gradingMatrix.shortLabel}</span>
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Right Full-Bleed Unclipped Clinical Stage */}
        <section className="subspec-stage-pane" aria-label="Clinical imaging and decision stage">
          {slide.kind === 'interactive-shoulder' ? (
            <ShoulderInstabilityInteractive onLaunch3DShoulder={onLaunch3DShoulder} />
          ) : slide.kind === 'grading' ? (
            <div className="subspec-stage-scroll">
              <div className="subspec-stage-header">
                <span className="mc-eyebrow">{moduleDef.gradingMatrix.eyebrow}</span>
                <h2 className="subspec-stage-h2">{moduleDef.gradingMatrix.title}</h2>
                <p className="subspec-stage-sub">{moduleDef.gradingMatrix.mentalModelLabel}</p>
              </div>

              <div className="subspec-grading-grid">
                {moduleDef.gradingMatrix.stages.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`subspec-grade-card is-${st.severity} ${
                      activeGradeIdx === idx ? 'is-selected' : ''
                    }`}
                    onClick={() => setActiveGradeIdx(idx)}
                  >
                    <div className="subspec-grade-top">
                      <span className="subspec-grade-code">{st.code}</span>
                      <span className={`subspec-sev-dot is-${st.severity}`} />
                    </div>
                    <div className="subspec-grade-label">{st.label}</div>
                    <p className="subspec-grade-sign">{st.imagingSign}</p>
                  </button>
                ))}
              </div>

              {activeGrade && (
                <div className="subspec-grade-detail">
                  <div className="subspec-grade-detail-col">
                    <span className="subspec-detail-kicker">
                      <BookOpen size={12} /> REGISTRAR CRITERION
                    </span>
                    <p>{activeGrade.registrarRule}</p>
                  </div>
                  <div className="subspec-grade-detail-col is-consultant">
                    <span className="subspec-detail-kicker">
                      <ShieldAlert size={12} /> CONSULTANT MANAGEMENT IMPACT
                    </span>
                    <p>{activeGrade.consultantImpact}</p>
                  </div>
                </div>
              )}

              <div className="subspec-pearls-strip">
                <span className="subspec-detail-kicker">
                  <Sparkles size={12} /> REPORTING CHECKLIST PEARLS
                </span>
                <ul>
                  {moduleDef.gradingMatrix.dictationPearls.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : slide.kind === 'report' ? (
            <div className="subspec-stage-scroll">
              <div className="subspec-report-card">
                <div className="subspec-report-head">
                  <div>
                    <span className="mc-eyebrow">STRUCTURED RADIOLOGY DICTATION</span>
                    <h2 className="subspec-stage-h2">{moduleDef.dictationTemplate.examHeader}</h2>
                  </div>
                  <button
                    type="button"
                    className="mc-btn-gold"
                    onClick={handleCopyDictation}
                  >
                    {copiedReport ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedReport ? 'Copied!' : 'Copy Template'}</span>
                  </button>
                </div>

                <div className="subspec-report-meta">
                  <div>
                    <strong>CLINICAL INDICATION:</strong> {moduleDef.dictationTemplate.indication}
                  </div>
                  <div>
                    <strong>TECHNIQUE:</strong> {moduleDef.dictationTemplate.technique}
                  </div>
                </div>

                <div className="subspec-report-rows">
                  {moduleDef.dictationTemplate.findings.map((f, i) => (
                    <div
                      key={i}
                      className={`subspec-report-row ${f.highlight ? 'is-highlight' : ''}`}
                    >
                      <span className="subspec-report-comp">{f.section}</span>
                      <span className="subspec-report-text">{f.text}</span>
                    </div>
                  ))}
                </div>

                <div className="subspec-report-impression">
                  <span className="subspec-detail-kicker">IMPRESSION</span>
                  <ol>
                    {moduleDef.dictationTemplate.impression.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ol>
                  <p className="subspec-report-rec">
                    <strong>RECOMMENDATION:</strong> {moduleDef.dictationTemplate.recommendation}
                  </p>
                </div>
              </div>
            </div>
          ) : slide.kind === 'quiz' && activeQuiz ? (
            <div className="subspec-quiz-stage">
              <div className="subspec-case-viewer is-quiz-split">
                <div className="subspec-viewer-bar">
                  <span className="subspec-viewer-badge">
                    BOARD CASE {quizIdx + 1} / {moduleDef.quizCases.length} · {activeQuiz.modalityBadge}
                  </span>
                  <div className="subspec-viewer-tools">
                    <button
                      type="button"
                      className="mc-top-btn"
                      onClick={cycleZoom}
                    >
                      {zoomLevel > 1 ? <ZoomOut size={12} /> : <ZoomIn size={12} />}
                      <span>{zoomLevel === 1 ? 'Zoom' : `${zoomLevel}×`}</span>
                    </button>
                    <button
                      type="button"
                      className="mc-top-btn"
                      onClick={cycleWindow}
                    >
                      <Contrast size={12} />
                      <span>
                        {windowPreset === 'standard'
                          ? 'Window'
                          : windowPreset === 'high-contrast'
                            ? 'High Contrast'
                            : 'Inverted'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="subspec-viewer-canvas">
                  <img
                    src={activeQuiz.caseImage}
                    alt={activeQuiz.modalityBadge}
                    className="subspec-case-img"
                    style={{
                      transform: `scale(${zoomLevel})`,
                      filter: imgFilter,
                    }}
                  />
                </div>
              </div>

              <div className="subspec-quiz-panel">
                <div className="subspec-quiz-header">
                  <span className="mc-eyebrow">ACTIVE RECALL · FELLOWSHIP LEVEL</span>
                  <div className="subspec-quiz-nav">
                    {moduleDef.quizCases.map((q, idx) => (
                      <button
                        key={q.id}
                        type="button"
                        className={`subspec-quiz-dot ${idx === quizIdx ? 'is-active' : ''} ${
                          quizAnswers[q.id] === q.correctOptionId
                            ? 'is-correct'
                            : quizAnswers[q.id]
                              ? 'is-wrong'
                              : ''
                        }`}
                        onClick={() => setQuizIdx(idx)}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="subspec-quiz-stem">{activeQuiz.stem}</p>

                <div className="subspec-quiz-options">
                  {activeQuiz.options.map((opt) => {
                    const isPicked = selectedQuizAnswer === opt.id;
                    const isRight = opt.id === activeQuiz.correctOptionId;
                    let cls = 'subspec-quiz-opt';
                    if (selectedQuizAnswer) {
                      if (isRight) cls += ' is-correct';
                      else if (isPicked) cls += ' is-wrong';
                    }
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={cls}
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [activeQuiz.id]: opt.id }))
                        }
                      >
                        <span className="subspec-opt-letter">{opt.id.toUpperCase()}</span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedQuizAnswer && (
                  <div
                    className={`mc-pearl-box ${
                      selectedQuizAnswer === activeQuiz.correctOptionId ? 'is-emerald' : ''
                    }`}
                  >
                    <span className="mc-pearl-label">
                      {selectedQuizAnswer === activeQuiz.correctOptionId
                        ? 'CORRECT · CONSULTANT EXPLANATION'
                        : 'REVIEW · CONSULTANT EXPLANATION'}
                    </span>
                    <p>{activeQuiz.explanation}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Default Clinical Case / Approach Viewer — Zero Clipping */
            <div className="subspec-case-viewer">
              <div className="subspec-viewer-bar">
                <div className="subspec-viewer-title-group">
                  <span className="subspec-viewer-badge">{slide.modalityBadge}</span>
                  <span className="subspec-viewer-caption">{slide.caseTitle}</span>
                </div>
                <div className="subspec-viewer-tools">
                  <button
                    type="button"
                    className={`mc-top-btn ${zoomLevel > 1 ? 'is-gold-active' : ''}`}
                    onClick={cycleZoom}
                    title="Cycle clinical image zoom"
                  >
                    {zoomLevel > 1 ? <ZoomOut size={12} /> : <ZoomIn size={12} />}
                    <span>{zoomLevel === 1 ? 'Zoom' : `${zoomLevel}×`}</span>
                  </button>
                  <button
                    type="button"
                    className={`mc-top-btn ${windowPreset !== 'standard' ? 'is-gold-active' : ''}`}
                    onClick={cycleWindow}
                    title="Toggle Window/Level contrast preset"
                  >
                    <Contrast size={12} />
                    <span>
                      {windowPreset === 'standard'
                        ? 'Window'
                        : windowPreset === 'high-contrast'
                          ? 'High Contrast'
                          : 'Inverted'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="subspec-viewer-canvas">
                <img
                  src={slide.caseImage ?? moduleDef.coverImage}
                  alt={slide.caseTitle ?? fullTitle}
                  className="subspec-case-img"
                  style={{
                    transform: `scale(${zoomLevel})`,
                    filter: imgFilter,
                  }}
                />
              </div>

              {slide.keyFindings && slide.keyFindings.length > 0 && (
                <div className="subspec-findings-footer">
                  <span className="subspec-findings-label">KEY IMAGING FINDINGS</span>
                  <div className="subspec-findings-chips">
                    {slide.keyFindings.map((f, idx) => (
                      <span key={idx} className="subspec-finding-chip">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
        </div>
      </div>

      {/* Bottom Studio Voiceover Dock (identical to MasterclassPlayer) */}
      <footer className="mc-dock">
        <div className="mc-dock-nav">
          <button
            type="button"
            className="mc-dock-step-btn"
            onClick={goPrev}
            disabled={slideIndex === 0}
            aria-label="Previous slide"
          >
            <ChevronLeft size={14} />
            <span>Prev</span>
          </button>
        </div>

        <div className="mc-dock-center">
          <div className="mc-audio-row">
            <button
              type="button"
              className="mc-play-circle"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Pause narration' : 'Play narration'}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
            </button>

            <div className="mc-audio-track">
              <div className="mc-audio-meta">
                <span className="mc-audio-title">
                  {audioError ?? `${ROMAN[slideIndex] ?? slideIndex + 1}. ${slide.title}`}
                </span>
                <span className="mc-audio-time">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </span>
              </div>
              <div className="mc-scrubber-wrap">
                <div className="mc-scrubber-fill" style={{ width: `${progressPct}%` }} />
                <input
                  type="range"
                  className="mc-scrubber"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = v;
                    setCurrentTime(v);
                  }}
                  aria-label="Scrub voiceover audio"
                />
              </div>
            </div>

            <button
              type="button"
              className={`mc-pill-toggle ${showCaptions ? 'is-on' : ''}`}
              onClick={() => setShowCaptions((v) => !v)}
              title="Toggle captions (C)"
            >
              CC
            </button>

            <button
              type="button"
              className={`mc-pill-toggle ${autoAdvance ? 'is-on' : ''}`}
              onClick={() => setAutoAdvance((v) => !v)}
              title="Auto-advance to next chapter when audio completes"
            >
              Auto
            </button>

            <button
              type="button"
              className="mc-icon-btn"
              onClick={() => setIsMuted((v) => !v)}
              title="Mute or unmute audio (M)"
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>

          {showCaptions && slide.narrationText && (
            <div className="mc-caption-line" aria-live="polite" title={slide.narrationText}>
              {slide.narrationText}
            </div>
          )}
        </div>

        <div className="mc-dock-nav">
          <button
            type="button"
            className="mc-dock-step-btn is-next"
            onClick={goNext}
            disabled={slideIndex >= totalSlides - 1}
            aria-label="Next slide"
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </footer>

      {/* Slide Outline Drawer */}
      {slidesDrawerOpen && (
        <aside className="mc-drawer" aria-label="Slide outline">
          <div className="mc-drawer-head">
            <div>
              <span className="mc-eyebrow">{systemMeta.label.toUpperCase()}</span>
              <h3>{fullTitle}</h3>
            </div>
            <button
              type="button"
              className="mc-icon-btn"
              onClick={() => setSlidesDrawerOpen(false)}
              aria-label="Close slide outline"
            >
              <X size={15} />
            </button>
          </div>
          <div className="mc-drawer-list">
            {moduleDef.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`mc-drawer-slide-btn ${idx === slideIndex ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectSlide(idx);
                  setSlidesDrawerOpen(false);
                }}
              >
                <span className="mc-drawer-num">{ROMAN[idx] ?? idx + 1}</span>
                <div>
                  <div className="mc-drawer-title">{s.title}</div>
                  <div className="mc-drawer-kicker">{s.kicker}</div>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Interactive Grading Matrix Modal Drawer */}
      {gradingDrawerOpen && (
        <div
          className="mc-schematic-backdrop"
          onClick={() => setGradingDrawerOpen(false)}
          role="presentation"
        >
          <div
            className="mc-schematic-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={moduleDef.gradingMatrix.title}
          >
            <div className="mc-schematic-head">
              <div>
                <span className="mc-eyebrow">{moduleDef.gradingMatrix.eyebrow}</span>
                <h3>{moduleDef.gradingMatrix.title}</h3>
                <p>{moduleDef.gradingMatrix.mentalModelLabel}</p>
              </div>
              <button
                type="button"
                className="mc-icon-btn"
                onClick={() => setGradingDrawerOpen(false)}
                aria-label="Close grading matrix"
              >
                <X size={16} />
              </button>
            </div>

            <div className="subspec-grading-grid">
              {moduleDef.gradingMatrix.stages.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  className={`subspec-grade-card is-${st.severity} ${
                    activeGradeIdx === idx ? 'is-selected' : ''
                  }`}
                  onClick={() => setActiveGradeIdx(idx)}
                >
                  <div className="subspec-grade-top">
                    <span className="subspec-grade-code">{st.code}</span>
                    <span className={`subspec-sev-dot is-${st.severity}`} />
                  </div>
                  <div className="subspec-grade-label">{st.label}</div>
                  <p className="subspec-grade-sign">{st.imagingSign}</p>
                </button>
              ))}
            </div>

            {activeGrade && (
              <div className="subspec-grade-detail">
                <div className="subspec-grade-detail-col">
                  <span className="subspec-detail-kicker">
                    <BookOpen size={12} /> REGISTRAR CRITERION
                  </span>
                  <p>{activeGrade.registrarRule}</p>
                </div>
                <div className="subspec-grade-detail-col is-consultant">
                  <span className="subspec-detail-kicker">
                    <ShieldAlert size={12} /> CONSULTANT MANAGEMENT IMPACT
                  </span>
                  <p>{activeGrade.consultantImpact}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
