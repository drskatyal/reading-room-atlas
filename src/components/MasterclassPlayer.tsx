import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  GitBranch,
  Headphones,
  Layers2,
  List,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MasterclassDeck, MasterclassSlide } from '../data/masterclassDecks';
import { RadiologySchematicDrawer } from './RadiologySchematicDrawer';
import type {
  JointAtlasDefinition,
  LayerSelectMode,
  ResidentQuizQuestion,
  StructureId,
  TissueGroup,
} from '../types/atlas';

interface MasterclassPlayerProps {
  jointDef: JointAtlasDefinition;
  deck: MasterclassDeck;
  slideIndex: number;
  onSelectSlide: (index: number) => void;
  onExitToOverview: () => void;
  onOpenClassicWorkstation: () => void;
  autoPlayOnMount?: boolean;
  startPresentOnMount?: boolean;
  // Synchronized stage state
  showAllLabels: boolean;
  onToggleAllLabels: () => void;
  stageFocus: 'split' | '3d' | 'mri';
  onChangeStageFocus: (focus: 'split' | '3d' | 'mri') => void;
  isNarrating: boolean;
  onNarratingChange: (playing: boolean) => void;
  // Layers drawer (only used on Workstation slide or when user opens Layers)
  enabledStructures: ReadonlySet<StructureId>;
  layerMode: LayerSelectMode;
  onChangeLayerMode: (mode: LayerSelectMode) => void;
  onToggleStructure: (id: StructureId) => void;
  onToggleLayerGroup: (group: TissueGroup, enable: boolean) => void;
  onEnableAllStructures: () => void;
  // Quiz integration for Board Cases slide
  quizQuestions: ResidentQuizQuestion[];
  quizIndex: number;
  quizAnswers: Record<string, string>;
  onSelectQuizQuestion: (idx: number) => void;
  onAnswerQuiz: (optionId: string) => void;
  onResetQuiz: () => void;
  // Prologue auto-cycle pathology callback
  onPrologueHighlightChange?: (moduleId: string, label: string) => void;
  // Live 3D + MRI stage slot rendered by App (persistent zero-lag WebGL)
  children: React.ReactNode;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MasterclassPlayer({
  jointDef,
  deck,
  slideIndex,
  onSelectSlide,
  onExitToOverview,
  onOpenClassicWorkstation,
  autoPlayOnMount = false,
  startPresentOnMount = false,
  showAllLabels,
  onToggleAllLabels,
  stageFocus,
  onChangeStageFocus,
  isNarrating,
  onNarratingChange,
  enabledStructures,
  layerMode,
  onChangeLayerMode,
  onToggleStructure,
  onToggleLayerGroup,
  onEnableAllStructures,
  quizQuestions,
  quizIndex,
  quizAnswers,
  onSelectQuizQuestion,
  onAnswerQuiz,
  onResetQuiz,
  onPrologueHighlightChange,
  children,
}: MasterclassPlayerProps) {
  const slide: MasterclassSlide = deck.slides[slideIndex] ?? deck.slides[0];
  const deckTitle = `${deck.titlePrefix}${deck.titleItalic}`;
  const totalSlides = deck.slides.length;
  const prologueHighlights = slide.prologueCycle ?? deck.slides[0]?.prologueCycle ?? [];

  const playerRootRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [slidesDrawerOpen, setSlidesDrawerOpen] = useState(false);
  const [layersDrawerOpen, setLayersDrawerOpen] = useState(false);
  const [schematicOpen, setSchematicOpen] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [notesCollapsed, setNotesCollapsed] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [blankScreen, setBlankScreen] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [prologueCycleIdx, setPrologueCycleIdx] = useState(0);

  const wantsAutoPlayRef = useRef(autoPlayOnMount);

  // Fullscreen management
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
    if (startPresentOnMount) {
      const el = playerRootRef.current ?? document.documentElement;
      el.requestFullscreen?.().catch(() => {});
    }
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [startPresentOnMount]);

  // Prologue live pathology overlay cycling ("Now showing · ...")
  useEffect(() => {
    if (slide.kind !== 'prologue') return;
    if (!prologueHighlights.length) return;
    const current = prologueHighlights[prologueCycleIdx % prologueHighlights.length];
    onPrologueHighlightChange?.(current.moduleId, current.label);

    const timer = window.setInterval(() => {
      setPrologueCycleIdx((prev) => (prev + 1) % prologueHighlights.length);
    }, 4200);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide.kind, slide.id, deck.jointId, prologueCycleIdx]);

  // Audio playback synchronization when slide changes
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
        .then(() => {
          onNarratingChange(true);
        })
        .catch(() => {
          onNarratingChange(false);
        });
    } else {
      onNarratingChange(false);
    }
  }, [slide.audioUrl, onNarratingChange]);

  // Cleanup audio on unmount
  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      onNarratingChange(false);
    };
  }, [onNarratingChange]);

  const togglePlayAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      wantsAutoPlayRef.current = true;
      audio
        .play()
        .then(() => {
          setAudioError(null);
          onNarratingChange(true);
        })
        .catch(() => {
          setAudioError('Tap Play to enable audio');
          onNarratingChange(false);
        });
    } else {
      wantsAutoPlayRef.current = false;
      audio.pause();
      onNarratingChange(false);
    }
  }, [onNarratingChange]);

  const goPrev = useCallback(() => {
    if (slideIndex > 0) onSelectSlide(slideIndex - 1);
  }, [slideIndex, onSelectSlide]);

  const goNext = useCallback(() => {
    if (slideIndex < totalSlides - 1) onSelectSlide(slideIndex + 1);
  }, [slideIndex, totalSlides, onSelectSlide]);

  // Keyboard shortcuts (← → Space L F B Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayAudio();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        onToggleAllLabels();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        togglePresentMode();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        setBlankScreen((v) => !v);
      } else if (e.key === 'Escape') {
        setSlidesDrawerOpen(false);
        setLayersDrawerOpen(false);
        setBlankScreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, togglePlayAudio, onToggleAllLabels, togglePresentMode]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const val = Number(e.target.value);
    audio.currentTime = val;
    setCurrentTime(val);
  };

  const handleToggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  };

  const activeHighlight =
    prologueHighlights[prologueCycleIdx % Math.max(1, prologueHighlights.length)];
  const activeQuiz = quizQuestions[quizIndex] ?? quizQuestions[0];
  const selectedQuizAnswer = activeQuiz ? quizAnswers[activeQuiz.id] : undefined;
  const quizIsCorrect = Boolean(
    activeQuiz && selectedQuizAnswer && selectedQuizAnswer === activeQuiz.correctOptionId
  );

  const workstationSlideIdx = Math.max(
    0,
    deck.slides.findIndex((s) => s.kind === 'workstation')
  );
  const quizSlideIdx = Math.max(
    0,
    deck.slides.findIndex((s) => s.kind === 'quiz')
  );

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={playerRootRef}
      className={`mc-player-shell ${isFullscreen ? 'is-fullscreen' : ''}`}
      data-slide-kind={slide.kind}
    >
      {/* Hidden native HTML5 Audio Engine */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => onNarratingChange(true)}
        onPause={() => onNarratingChange(false)}
        onEnded={() => {
          onNarratingChange(false);
          if (autoAdvance && slideIndex < totalSlides - 1) {
            wantsAutoPlayRef.current = true;
            onSelectSlide(slideIndex + 1);
          } else {
            wantsAutoPlayRef.current = false;
          }
        }}
        onError={() => {
          setAudioError('Audio unavailable');
          onNarratingChange(false);
        }}
      />

      {/* Minimal Museum Top Bar (strictly ≤ 6 controls) */}
      <header className="mc-topbar">
        <div className="mc-topbar-left">
          <button
            type="button"
            className="mc-top-btn"
            onClick={onExitToOverview}
            title="Return to module overview"
          >
            <ArrowLeft size={14} />
            <span>Overview</span>
          </button>
          <div className="mc-top-title">
            <span className="mc-top-deck-name">{deckTitle}</span>
            <span className="mc-top-counter">
              {String(slideIndex + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
          </div>
        </div>

        <div className="mc-topbar-right">
          {slide.kind !== 'prologue' && slide.kind !== 'report' && (
            <div className="mc-stage-switch" role="group" aria-label="Viewport focus">
              {(['split', '3d', 'mri'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`mc-stage-switch-btn ${stageFocus === mode ? 'is-active' : ''}`}
                  onClick={() => onChangeStageFocus(mode)}
                >
                  {mode === 'split' ? 'Split' : mode === '3d' ? '3D' : 'MRI'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            className={`mc-top-btn ${isNarrating ? 'is-gold-active' : ''}`}
            onClick={togglePlayAudio}
            title="Play or pause physician voiceover (Space)"
          >
            {isNarrating ? <Pause size={13} /> : <Headphones size={13} />}
            <span>{isNarrating ? 'Narrating' : 'Voiceover'}</span>
          </button>

          {slide.kind !== 'prologue' && slide.kind !== 'report' && (
            <button
              type="button"
              className={`mc-top-btn ${showAllLabels ? 'is-gold-active' : ''}`}
              onClick={onToggleAllLabels}
              title="Toggle synchronized 3D & MRI anatomical labels (L)"
            >
              <Tag size={13} />
              <span>{showAllLabels ? 'Labels On' : 'Labels'}</span>
            </button>
          )}

          {(slide.kind === 'workstation' || slide.kind === 'anatomy' || slide.kind === 'pathology') && (
            <button
              type="button"
              className={`mc-top-btn ${layersDrawerOpen ? 'is-gold-active' : ''}`}
              onClick={() => {
                setLayersDrawerOpen((v) => !v);
                setSlidesDrawerOpen(false);
              }}
              title="Toggle 3D anatomical structure layers"
            >
              <SlidersHorizontal size={13} />
              <span>Layers</span>
            </button>
          )}

          <button
            type="button"
            className={`mc-top-btn ${schematicOpen ? 'is-gold-active' : ''}`}
            onClick={() => {
              setSchematicOpen((v) => !v);
              setSlidesDrawerOpen(false);
              setLayersDrawerOpen(false);
            }}
            title="Open First-Principles → Registrar → Consultant Grading & Decision Matrix"
          >
            <GitBranch size={13} />
            <span>Grading</span>
          </button>

          <button
            type="button"
            className={`mc-top-btn ${slidesDrawerOpen ? 'is-gold-active' : ''}`}
            onClick={() => {
              setSlidesDrawerOpen((v) => !v);
              setLayersDrawerOpen(false);
            }}
            title="Open chapter slides drawer"
          >
            <List size={13} />
            <span>Slides</span>
          </button>

          <button
            type="button"
            className="mc-top-btn"
            onClick={togglePresentMode}
            title="Toggle fullscreen presentation mode (F)"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            <span>{isFullscreen ? 'Exit' : 'Present'}</span>
          </button>
        </div>
      </header>

      {/* Main Content Body: Slim Roman Chapter Rail + Theatrical Stage */}
      <div className="mc-body">
        <nav className="mc-chapter-rail" aria-label="Module chapters">
          {deck.slides.map((s, idx) => {
            const active = idx === slideIndex;
            const visited = idx < slideIndex;
            return (
              <button
                key={s.id}
                type="button"
                className={`mc-rail-btn ${active ? 'is-active' : ''} ${visited ? 'is-visited' : ''}`}
                onClick={() => onSelectSlide(idx)}
                title={`${s.roman}. ${s.title}`}
                aria-label={`Slide ${idx + 1}: ${s.title}`}
                aria-current={active ? 'step' : undefined}
              >
                <span className="mc-rail-roman">{s.roman}</span>
              </button>
            );
          })}
        </nav>

        {/* Central Theatrical Stage */}
        <div className={`mc-stage kind-${slide.kind}`}>
          {/* PROLOGUE LEFT EDITORIAL COVER */}
          {slide.kind === 'prologue' && (
            <aside className="mc-prologue-panel">
              <span className="mc-eyebrow">{deck.regionLabel} · {deck.modalityLabel}</span>
              <h1 className="mc-prologue-title">
                {deck.titlePrefix}<em>{deck.titleItalic}</em>
              </h1>
              <p className="mc-prologue-lead">{slide.subtitle}</p>

              <div className="mc-prologue-pills">
                <button
                  type="button"
                  className="mc-btn-gold"
                  onClick={() => onSelectSlide(1)}
                >
                  <span>Begin Module</span>
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  className="mc-btn-glass"
                  onClick={() => {
                    wantsAutoPlayRef.current = true;
                    togglePlayAudio();
                  }}
                >
                  <Play size={13} fill="currentColor" />
                  <span>Narrated Tour</span>
                </button>
                <button
                  type="button"
                  className="mc-btn-glass"
                  onClick={() => onSelectSlide(workstationSlideIdx)}
                >
                  <Layers2 size={13} />
                  <span>MRI Workstation</span>
                </button>
                <button
                  type="button"
                  className="mc-btn-glass"
                  onClick={() => onSelectSlide(quizSlideIdx)}
                >
                  <Sparkles size={13} />
                  <span>Board Cases</span>
                </button>
              </div>

              <div className="mc-prologue-meta">
                <span>{deck.slides.length} interactive chapters</span>
                <span>·</span>
                <span>{deck.sequenceCount} real 3T sequences</span>
                <span>·</span>
                <span>Studio voiceover</span>
              </div>

              {activeHighlight && (
                <div className="mc-now-showing" aria-live="polite">
                  <span className="mc-now-dot" />
                  <span className="mc-now-label">Now showing · {activeHighlight.label}</span>
                </div>
              )}
            </aside>
          )}

          {/* REPORT GUIDE SLIDE */}
          {slide.kind === 'report' && (
            <div className="mc-report-slide">
              <div className="mc-report-header">
                <span className="mc-eyebrow">
                  {slide.roman} · {slide.chapter}
                </span>
                <h2 className="mc-report-title">{slide.title}</h2>
                <p className="mc-report-lead">{slide.subtitle}</p>
              </div>

              <div className="mc-report-columns">
                <div className="mc-report-card">
                  <h3>
                    <BookOpen size={14} />
                    <span>Structured Dictation Checklist</span>
                  </h3>
                  <ul className="mc-report-list">
                    {jointDef.reportGuide.chapters.map((ch) => (
                      <li key={ch.id}>
                        <strong>
                          {ch.number}. {ch.title}
                        </strong>
                        <span>{ch.lead}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mc-report-card">
                  <h3>
                    <Sparkles size={14} />
                    <span>High-Yield Reporting Pearls</span>
                  </h3>
                  <ul className="mc-teaching-bullets">
                    {slide.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <div className="mc-pearl-box">
                    <span className="mc-pearl-label">CONSULTANT PEARL</span>
                    <p>{slide.pearl}</p>
                  </div>
                  <div className="mc-report-actions">
                    <button
                      type="button"
                      className="mc-btn-gold mc-btn-sm"
                      onClick={() => {
                        const template = [
                          `EXAM: MRI ${jointDef.shortName.toUpperCase()} WITHOUT CONTRAST (3.0T)`,
                          `TECHNIQUE: Multiplanar T1, PD-FS, and T2-FS / STIR sequences.`,
                          `FINDINGS:`,
                          ...jointDef.reportGuide.chapters.map(
                            (ch) => `- ${ch.title}: Unremarkable. (${ch.lead})`
                          ),
                          `IMPRESSION:`,
                          `1. No acute fracture, high-grade ligament tear, or unstable osteochondral lesion.`,
                        ].join('\n');
                        navigator.clipboard?.writeText(template).catch(() => {});
                        setCopiedReport(true);
                        window.setTimeout(() => setCopiedReport(false), 2200);
                      }}
                    >
                      {copiedReport ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedReport ? 'Copied Dictation Template' : 'Copy Structured Template'}</span>
                    </button>
                    <button
                      type="button"
                      className="mc-btn-glass mc-btn-sm"
                      onClick={onOpenClassicWorkstation}
                    >
                      <Layers2 size={13} />
                      <span>Full Monograph</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* EDITORIAL TEACHING COLUMN FOR ANATOMY & PATHOLOGY SLIDES (Zero viewport overlap!) */}
          {(slide.kind === 'anatomy' || slide.kind === 'pathology') && (
            <aside className={`mc-teaching-card ${notesCollapsed ? 'is-collapsed' : ''}`}>
              <div className="mc-teaching-head">
                <div>
                  <span className="mc-teaching-kicker">
                    {slide.roman} · {slide.chapter}
                  </span>
                  <h2 className="mc-teaching-title">{slide.title}</h2>
                </div>
                <button
                  type="button"
                  className="mc-icon-btn"
                  onClick={() => setNotesCollapsed((v) => !v)}
                  title={notesCollapsed ? 'Expand teaching notes' : 'Collapse teaching notes'}
                  aria-label={notesCollapsed ? 'Expand teaching notes' : 'Collapse teaching notes'}
                >
                  {notesCollapsed ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              </div>

              {!notesCollapsed && (
                <div className="mc-teaching-body">
                  <p className="mc-teaching-lead">{slide.subtitle}</p>
                  <ul className="mc-teaching-bullets">
                    {slide.bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  <div className="mc-pearl-box">
                    <span className="mc-pearl-label">CONSULTANT PEARL</span>
                    <p>{slide.pearl}</p>
                  </div>
                  <button
                    type="button"
                    className="mc-inline-matrix-btn"
                    onClick={() => setSchematicOpen(true)}
                  >
                    <GitBranch size={12} />
                    <span>Open Grading &amp; Surgical Matrix</span>
                  </button>
                </div>
              )}
            </aside>
          )}

          {/* BOARD CASES QUIZ COLUMN ON QUIZ SLIDE */}
          {slide.kind === 'quiz' && activeQuiz && (
            <aside className="mc-quiz-card">
              <div className="mc-teaching-head">
                <div>
                  <span className="mc-teaching-kicker">
                    CASE {quizIndex + 1} OF {quizQuestions.length} · ACTIVE RECALL
                  </span>
                  <h2 className="mc-teaching-title">{jointDef.shortName} Board Case</h2>
                </div>
                <div className="mc-quiz-nav">
                  {quizQuestions.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      className={`mc-quiz-dot ${idx === quizIndex ? 'is-active' : ''} ${
                        quizAnswers[q.id]
                          ? quizAnswers[q.id] === q.correctOptionId
                            ? 'is-correct'
                            : 'is-wrong'
                          : ''
                      }`}
                      onClick={() => onSelectQuizQuestion(idx)}
                      aria-label={`Case ${idx + 1}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <p className="mc-quiz-prompt">{activeQuiz.prompt}</p>
              <p className="mc-teaching-lead">{activeQuiz.hint}</p>

              <div className="mc-quiz-options">
                {activeQuiz.options.map((opt) => {
                  const chosen = selectedQuizAnswer === opt.id;
                  const revealed = Boolean(selectedQuizAnswer);
                  const isCorrectOpt = opt.id === activeQuiz.correctOptionId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`mc-quiz-opt ${chosen ? 'is-chosen' : ''} ${
                        revealed && isCorrectOpt ? 'is-right' : ''
                      } ${revealed && chosen && !isCorrectOpt ? 'is-wrong' : ''}`}
                      onClick={() => onAnswerQuiz(opt.id)}
                    >
                      <span className="mc-quiz-opt-id">{opt.id.toUpperCase()}</span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedQuizAnswer && (
                <div className={`mc-pearl-box ${quizIsCorrect ? 'is-emerald' : ''}`}>
                  <span className="mc-pearl-label">
                    {quizIsCorrect ? 'CORRECT · CLINICAL RATIONALE' : 'REVIEW · CLINICAL RATIONALE'}
                  </span>
                  <p>{activeQuiz.explanation}</p>
                </div>
              )}

              <div className="mc-quiz-footer">
                <button
                  type="button"
                  className="mc-top-btn"
                  onClick={onResetQuiz}
                >
                  Reset Cases
                </button>
                {quizIndex < quizQuestions.length - 1 && (
                  <button
                    type="button"
                    className="mc-btn-gold mc-btn-sm"
                    onClick={() => onSelectQuizQuestion(quizIndex + 1)}
                  >
                    <span>Next Case</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </aside>
          )}

          {/* LIVE PERSISTENT 3D + REAL CLINICAL MRI VIEWPORTS (hidden on pure report slide) */}
          <div className={`mc-live-viewports ${slide.kind === 'report' ? 'is-hidden' : ''}`}>
            {children}
          </div>
        </div>
      </div>

      {/* Bottom Theatrical Narration & Playback Dock */}
      <footer className="mc-dock">
        <div className="mc-dock-nav">
          <button
            type="button"
            className="mc-dock-step-btn"
            disabled={slideIndex <= 0}
            onClick={goPrev}
            title="Previous slide (←)"
          >
            <ChevronLeft size={15} />
            <span>Prev</span>
          </button>
        </div>

        <div className="mc-dock-center">
          <div className="mc-audio-row">
            <button
              type="button"
              className="mc-play-circle"
              onClick={togglePlayAudio}
              aria-label={isNarrating ? 'Pause voiceover' : 'Play voiceover'}
              title={isNarrating ? 'Pause voiceover (Space)' : 'Play studio voiceover (Space)'}
            >
              {isNarrating ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
            </button>

            <div className="mc-audio-track">
              <div className="mc-audio-meta">
                <span className="mc-audio-title">
                  {slide.roman}. {slide.title}
                </span>
                <span className="mc-audio-time">
                  {audioError ?? `${formatTime(currentTime)} / ${formatTime(duration)}`}
                </span>
              </div>
              <div className="mc-scrubber-wrap">
                <div className="mc-scrubber-fill" style={{ width: `${progressPct}%` }} />
                <input
                  type="range"
                  className="mc-scrubber"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  aria-label="Voiceover timeline"
                />
              </div>
            </div>

            <button
              type="button"
              className="mc-icon-btn"
              onClick={handleToggleMute}
              title={isMuted ? 'Unmute voiceover' : 'Mute voiceover'}
              aria-label={isMuted ? 'Unmute voiceover' : 'Mute voiceover'}
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <button
              type="button"
              className={`mc-pill-toggle ${autoAdvance ? 'is-on' : ''}`}
              onClick={() => setAutoAdvance((v) => !v)}
              title="Automatically advance to the next slide when narration finishes"
            >
              Auto-Next
            </button>

            <button
              type="button"
              className={`mc-pill-toggle ${showCaptions ? 'is-on' : ''}`}
              onClick={() => setShowCaptions((v) => !v)}
              title="Show or hide synchronized narration transcript"
            >
              CC
            </button>
          </div>

          {showCaptions && (
            <div className="mc-caption-line" aria-live="polite">
              {slide.narration}
            </div>
          )}
        </div>

        <div className="mc-dock-nav">
          <button
            type="button"
            className="mc-dock-step-btn is-next"
            disabled={slideIndex >= totalSlides - 1}
            onClick={goNext}
            title="Next slide (→)"
          >
            <span>Next</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </footer>

      {/* Collapsible Slides Drawer (Right Overlay) */}
      {slidesDrawerOpen && (
        <aside className="mc-drawer" aria-label="Slide index">
          <div className="mc-drawer-head">
            <div>
              <span className="mc-eyebrow">{deckTitle}</span>
              <h3>Slides ({totalSlides})</h3>
            </div>
            <button
              type="button"
              className="mc-icon-btn"
              onClick={() => setSlidesDrawerOpen(false)}
              aria-label="Close slides drawer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="mc-drawer-list">
            {deck.slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`mc-drawer-item ${idx === slideIndex ? 'is-active' : ''}`}
                onClick={() => {
                  onSelectSlide(idx);
                  setSlidesDrawerOpen(false);
                }}
              >
                <span className="mc-drawer-num">{String(idx + 1).padStart(2, '0')}</span>
                <div className="mc-drawer-copy">
                  <span className="mc-drawer-title">{s.title}</span>
                  <span className="mc-drawer-sub">{s.chapter}</span>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Collapsible Layers Drawer (Hidden by default — zero permanent 23-toggle wall!) */}
      {layersDrawerOpen && (
        <aside className="mc-drawer" aria-label="Anatomical layers">
          <div className="mc-drawer-head">
            <div>
              <span className="mc-eyebrow">3D DISSECTION LAYERS</span>
              <h3>Structures</h3>
            </div>
            <button
              type="button"
              className="mc-icon-btn"
              onClick={() => setLayersDrawerOpen(false)}
              aria-label="Close layers drawer"
            >
              <X size={15} />
            </button>
          </div>
          <div className="mc-layers-toolbar">
            <button
              type="button"
              className={`mc-pill-toggle ${layerMode === 'multiple' ? 'is-on' : ''}`}
              onClick={() => onChangeLayerMode('multiple')}
            >
              Multi
            </button>
            <button
              type="button"
              className={`mc-pill-toggle ${layerMode === 'single' ? 'is-on' : ''}`}
              onClick={() => onChangeLayerMode('single')}
            >
              Isolate
            </button>
            <button type="button" className="mc-pill-toggle" onClick={onEnableAllStructures}>
              Show All
            </button>
          </div>
          <div className="mc-drawer-list">
            {jointDef.anatomySystemGroups.map((grp) => {
              const allOn = grp.entries.every((e) => enabledStructures.has(e.structureId));
              return (
                <div key={grp.id} className="mc-layer-group">
                  <div className="mc-layer-group-head">
                    <span>{grp.title}</span>
                    <button
                      type="button"
                      className="mc-layer-grp-btn"
                      onClick={() => onToggleLayerGroup(grp.id, !allOn)}
                    >
                      {allOn ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="mc-layer-chips">
                    {grp.entries.map((entry) => {
                      const on = enabledStructures.has(entry.structureId);
                      return (
                        <button
                          key={entry.structureId}
                          type="button"
                          className={`mc-layer-chip ${on ? 'is-on' : ''}`}
                          onClick={() => onToggleStructure(entry.structureId)}
                        >
                          {entry.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* Interactive First-Principles → Registrar → Consultant Grading Matrix */}
      {schematicOpen && (
        <RadiologySchematicDrawer
          jointId={jointDef.id}
          onClose={() => setSchematicOpen(false)}
        />
      )}

      {/* Presentation Blackout Screen (Key: B) */}
      {blankScreen && (
        <div
          className="mc-blank-overlay"
          role="button"
          tabIndex={0}
          onClick={() => setBlankScreen(false)}
          onKeyDown={() => setBlankScreen(false)}
        >
          <span>Screen paused · Press B or click to resume</span>
        </div>
      )}
    </div>
  );
}
