import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import type { CSSProperties } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { getQuizQuestionsForStudio } from '../data/studio3dQuizData';

export interface Studio3DQuizPanelProps {
  studioId: string;
  activeTypeId: string;
  onSelectCaseType: (typeId: string) => void;
  onRevealChange?: (revealed: boolean) => void;
  onClose: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const ROOT_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minHeight: 0,
  background: 'var(--v2-bg-1, #0b0f1a)',
  color: 'var(--v2-ink-1, #f2ede4)',
  fontFamily: "var(--v2-font-sans, 'Instrument Sans', system-ui, sans-serif)",
};

const HEADER_STYLE: CSSProperties = {
  flexShrink: 0,
  padding: '14px 24px 12px',
  borderBottom: '1px solid var(--v2-line, rgba(242, 237, 228, 0.08))',
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
  background: 'var(--v2-bg-1, #0b0f1a)',
};

const HEADER_TOP_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
};

const HEADER_META_ROW_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
  fontSize: '11px',
  letterSpacing: '0.04em',
  color: 'var(--v2-ink-2, #8c96a9)',
};

const CASE_KICKER_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
  fontSize: '11px',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'var(--v2-gold-bright, #e7cca0)',
};

const DIFFICULTY_TEXT_STYLE: CSSProperties = {
  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
  fontSize: '10.5px',
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--v2-ink-2, #8c96a9)',
};

const EXIT_BTN_STYLE: CSSProperties = {
  height: '28px',
  padding: '0 10px',
  borderRadius: '5px',
  border: '1px solid var(--v2-line-strong, rgba(242, 237, 228, 0.16))',
  background: 'transparent',
  color: 'var(--v2-ink-2, #8c96a9)',
  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
  fontSize: '10.5px',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  cursor: 'pointer',
  transition: 'color 0.16s ease, border-color 0.16s ease, background 0.16s ease',
};

const SCROLL_BODY_STYLE: CSSProperties = {
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  padding: '22px 24px 36px',
  display: 'flex',
  flexDirection: 'column',
  gap: '18px',
};

const MICRO_LABEL_STYLE: CSSProperties = {
  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
  fontSize: '10px',
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  color: 'var(--v2-ink-2, #8c96a9)',
};

const STEM_BOX_STYLE: CSSProperties = {
  padding: '14px 16px',
  borderRadius: '6px',
  border: '1px solid var(--v2-line, rgba(242, 237, 228, 0.08))',
  background: 'var(--v2-bg-0, #06080f)',
  fontSize: '13.5px',
  lineHeight: 1.62,
  color: 'var(--v2-ink-1, #f2ede4)',
  margin: 0,
};

const QUESTION_TITLE_STYLE: CSSProperties = {
  margin: 0,
  fontFamily: "var(--v2-font-display, 'Cormorant Garamond', Georgia, serif)",
  fontSize: '23px',
  fontWeight: 500,
  lineHeight: 1.24,
  color: 'var(--v2-ink-1, #f2ede4)',
  letterSpacing: '-0.005em',
};

const OPTIONS_LIST_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '8px',
};

const RATIONALE_SECTION_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '14px',
  paddingTop: '16px',
  borderTop: '1px solid var(--v2-line, rgba(242, 237, 228, 0.08))',
};

const RATIONALE_TEXT_STYLE: CSSProperties = {
  margin: 0,
  fontSize: '13.5px',
  lineHeight: 1.62,
  color: 'var(--v2-ink-1, #f2ede4)',
  opacity: 0.94,
};

const PEARL_BOX_STYLE: CSSProperties = {
  padding: '13px 15px',
  borderLeft: '2px solid var(--v2-gold, #d6b676)',
  background: 'var(--v2-gold-soft, rgba(214, 182, 118, 0.08))',
  borderRadius: '0 6px 6px 0',
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
};

const PEARL_TEXT_STYLE: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  lineHeight: 1.58,
  color: 'var(--v2-ink-1, #f2ede4)',
};

const FOOTER_ACTIONS_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '10px',
  flexWrap: 'wrap',
  paddingTop: '6px',
};

const PRIMARY_BTN_STYLE: CSSProperties = {
  height: '38px',
  padding: '0 16px',
  borderRadius: '6px',
  border: '1px solid var(--v2-gold, #d6b676)',
  background: 'var(--v2-gold, #d6b676)',
  color: 'var(--v2-gold-ink, #080a12)',
  fontFamily: "var(--v2-font-sans, 'Instrument Sans', system-ui, sans-serif)",
  fontSize: '13px',
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  cursor: 'pointer',
};

const SECONDARY_BTN_STYLE: CSSProperties = {
  height: '38px',
  padding: '0 14px',
  borderRadius: '6px',
  border: '1px solid var(--v2-line-strong, rgba(242, 237, 228, 0.16))',
  background: 'transparent',
  color: 'var(--v2-ink-1, #f2ede4)',
  fontFamily: "var(--v2-font-sans, 'Instrument Sans', system-ui, sans-serif)",
  fontSize: '13px',
  fontWeight: 500,
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  cursor: 'pointer',
};

export const Studio3DQuizPanel: React.FC<Studio3DQuizPanelProps> = ({
  studioId,
  activeTypeId,
  onSelectCaseType,
  onRevealChange,
  onClose,
}) => {
  const questions = useMemo(() => getQuizQuestionsForStudio(studioId), [studioId]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [sessionSeed, setSessionSeed] = useState(0);
  const [hoveredOption, setHoveredOption] = useState<number | null>(null);
  const [exitHovered, setExitHovered] = useState(false);

  const onSelectCaseTypeRef = useRef(onSelectCaseType);
  onSelectCaseTypeRef.current = onSelectCaseType;

  const onRevealChangeRef = useRef(onRevealChange);
  onRevealChangeRef.current = onRevealChange;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);

  // Reset quiz progress whenever the user switches to a different 3D studio
  useEffect(() => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setScore(0);
    setAnsweredCount(0);
    setHoveredOption(null);
  }, [studioId]);

  const currentQuestion = questions[currentIndex] ?? null;
  const targetTypeId = currentQuestion?.targetTypeId ?? null;
  const isRevealed = selectedIndex !== null;
  const isLastQuestion = questions.length > 0 && currentIndex >= questions.length - 1;
  const isCorrectSelection =
    currentQuestion !== null && selectedIndex !== null && selectedIndex === currentQuestion.correctIndex;

  // Load the unknown case pathology into the 3D stage and mask title/dock clues
  useEffect(() => {
    if (!targetTypeId) return;
    onSelectCaseTypeRef.current(targetTypeId);
    onRevealChangeRef.current?.(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [studioId, currentIndex, sessionSeed, targetTypeId]);

  // Smoothly scroll Consultant Rationale, Board Pearl, and Next CTA into view upon reveal
  useEffect(() => {
    if (!isRevealed) return;
    revealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [isRevealed]);

  const handleSelectOption = useCallback(
    (optionIdx: number) => {
      if (!currentQuestion || selectedIndex !== null) return;
      setSelectedIndex(optionIdx);
      setAnsweredCount((prev) => prev + 1);
      if (optionIdx === currentQuestion.correctIndex) {
        setScore((prev) => prev + 1);
      }
      onRevealChangeRef.current?.(true);
    },
    [currentQuestion, selectedIndex],
  );

  const handleNextCase = useCallback(() => {
    if (isLastQuestion) return;
    setSelectedIndex(null);
    setHoveredOption(null);
    setCurrentIndex((prev) => prev + 1);
  }, [isLastQuestion]);

  const handleRestartQuiz = useCallback(() => {
    setCurrentIndex(0);
    setSelectedIndex(null);
    setScore(0);
    setAnsweredCount(0);
    setHoveredOption(null);
    setSessionSeed((prev) => prev + 1);
  }, []);

  // Keyboard selection (A-D / 1-4 while masked; Enter / ArrowRight to advance after reveal)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }

      if (!isRevealed) {
        const key = event.key.toLowerCase();
        const keyMap: Record<string, number> = {
          a: 0,
          '1': 0,
          b: 1,
          '2': 1,
          c: 2,
          '3': 2,
          d: 3,
          '4': 3,
        };
        const idx = keyMap[key];
        if (idx !== undefined) {
          event.preventDefault();
          handleSelectOption(idx);
        }
      } else if (!isLastQuestion && (event.key === 'Enter' || event.key === 'ArrowRight')) {
        event.preventDefault();
        handleNextCase();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNextCase, handleSelectOption, isLastQuestion, isRevealed]);

  if (!currentQuestion) {
    return (
      <div className="v2-quiz-panel" style={ROOT_STYLE} role="region" aria-label="Unknown Case Quiz">
        <div className="v2-quiz-header" style={HEADER_STYLE}>
          <div style={HEADER_TOP_ROW_STYLE}>
            <span style={CASE_KICKER_STYLE}>UNKNOWN CASE QUIZ</span>
            <button
              type="button"
              className="v2-quiz-exit"
              style={EXIT_BTN_STYLE}
              onClick={onClose}
            >
              <X size={12} />
              <span>Exit Quiz</span>
            </button>
          </div>
        </div>
        <div style={SCROLL_BODY_STYLE}>
          <p style={RATIONALE_TEXT_STYLE}>No board-style unknown cases are registered for this studio yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="v2-quiz-panel" style={ROOT_STYLE} role="region" aria-label="Board-style Unknown Case Quiz">
      {/* Quiet Editorial Header */}
      <div className="v2-quiz-header" style={HEADER_STYLE}>
        <div style={HEADER_TOP_ROW_STYLE}>
          <div style={CASE_KICKER_STYLE}>
            <span>
              UNKNOWN CASE {currentIndex + 1} / {questions.length}
            </span>
            <span style={{ opacity: 0.45 }} aria-hidden="true">
              ·
            </span>
            <span style={DIFFICULTY_TEXT_STYLE}>{currentQuestion.difficulty}</span>
          </div>

          <button
            type="button"
            className="v2-quiz-exit"
            style={{
              ...EXIT_BTN_STYLE,
              color: exitHovered ? 'var(--v2-ink-1, #f2ede4)' : 'var(--v2-ink-2, #8c96a9)',
              borderColor: exitHovered
                ? 'var(--v2-gold-line, rgba(214, 182, 118, 0.34))'
                : 'var(--v2-line-strong, rgba(242, 237, 228, 0.16))',
              background: exitHovered ? 'var(--v2-bg-2, #111625)' : 'transparent',
            }}
            onMouseEnter={() => setExitHovered(true)}
            onMouseLeave={() => setExitHovered(false)}
            onClick={onClose}
          >
            <X size={12} />
            <span>Exit Quiz</span>
          </button>
        </div>

        <div style={HEADER_META_ROW_STYLE}>
          <span className="v2-quiz-score">
            Score:{' '}
            <strong style={{ color: 'var(--v2-ink-1, #f2ede4)', fontWeight: 500 }}>
              {score} / {answeredCount}
            </strong>
          </span>
          <span
            style={{
              color: isRevealed
                ? 'var(--v2-gold-bright, #e7cca0)'
                : 'var(--v2-ink-2, #8c96a9)',
            }}
          >
            {isRevealed ? 'Specimen Unmasked' : 'Inspect 3D · Keys A–D'}
          </span>
        </div>
      </div>

      {/* Scrollable Vignette, Options, and Revealed Consultant Teaching */}
      <div ref={scrollRef} className="v2-quiz-body" style={SCROLL_BODY_STYLE}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={MICRO_LABEL_STYLE}>CLINICAL VIGNETTE</span>
          <p className="v2-quiz-stem" style={STEM_BOX_STYLE}>
            {currentQuestion.clinicalStem}
          </p>
        </div>

        <h2 className="v2-quiz-question" style={QUESTION_TITLE_STYLE}>
          {currentQuestion.question}
        </h2>

        <div className="v2-quiz-options" style={OPTIONS_LIST_STYLE} role="radiogroup" aria-label="Answer choices">
          {currentQuestion.options.map((optionText, idx) => {
            const isChosen = selectedIndex === idx;
            const isCorrectOpt = idx === currentQuestion.correctIndex;
            const isHovered = !isRevealed && hoveredOption === idx;

            let background = 'var(--v2-bg-2, #111625)';
            let borderColor = 'var(--v2-line-strong, rgba(242, 237, 228, 0.16))';
            let textColor = 'var(--v2-ink-1, #f2ede4)';
            let opacity = 1;
            let letterBg = 'rgba(242, 237, 228, 0.04)';
            let letterBorder = 'var(--v2-line-strong, rgba(242, 237, 228, 0.16))';
            let letterColor = 'var(--v2-ink-2, #8c96a9)';

            if (!isRevealed && isHovered) {
              borderColor = 'var(--v2-gold-line, rgba(214, 182, 118, 0.4))';
              letterBorder = 'var(--v2-gold-line, rgba(214, 182, 118, 0.45))';
              letterColor = 'var(--v2-gold-bright, #e7cca0)';
              letterBg = 'var(--v2-gold-soft, rgba(214, 182, 118, 0.12))';
            } else if (isRevealed && isCorrectOpt) {
              background = 'rgba(46, 160, 108, 0.13)';
              borderColor = 'rgba(74, 200, 140, 0.48)';
              textColor = 'var(--v2-ink-1, #f2ede4)';
              letterBg = 'rgba(74, 200, 140, 0.22)';
              letterBorder = 'rgba(74, 200, 140, 0.56)';
              letterColor = '#7ee0b0';
            } else if (isRevealed && isChosen && !isCorrectOpt) {
              background = 'rgba(204, 68, 75, 0.14)';
              borderColor = 'rgba(220, 92, 98, 0.52)';
              textColor = 'var(--v2-ink-1, #f2ede4)';
              letterBg = 'rgba(220, 92, 98, 0.22)';
              letterBorder = 'rgba(220, 92, 98, 0.58)';
              letterColor = '#f0959a';
            } else if (isRevealed) {
              background = 'var(--v2-bg-0, #06080f)';
              borderColor = 'var(--v2-line, rgba(242, 237, 228, 0.08))';
              opacity = 0.52;
            }

            const optionStyle: CSSProperties = {
              width: '100%',
              padding: '11px 13px',
              borderRadius: '6px',
              border: `1px solid ${borderColor}`,
              background,
              color: textColor,
              opacity,
              display: 'grid',
              gridTemplateColumns: '24px 1fr auto',
              alignItems: 'flex-start',
              gap: '11px',
              textAlign: 'left',
              cursor: isRevealed ? 'default' : 'pointer',
              fontFamily: "var(--v2-font-sans, 'Instrument Sans', system-ui, sans-serif)",
              fontSize: '13px',
              lineHeight: 1.46,
              transition: 'border-color 0.15s ease, background 0.15s ease, opacity 0.18s ease',
            };

            const letterStyle: CSSProperties = {
              width: '24px',
              height: '24px',
              borderRadius: '4px',
              border: `1px solid ${letterBorder}`,
              background: letterBg,
              color: letterColor,
              fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
              fontSize: '11px',
              fontWeight: 500,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '1px',
            };

            return (
              <button
                key={OPTION_LETTERS[idx]}
                type="button"
                role="radio"
                aria-checked={isChosen}
                disabled={isRevealed}
                className="v2-quiz-option"
                style={optionStyle}
                onMouseEnter={() => setHoveredOption(idx)}
                onMouseLeave={() => setHoveredOption((prev) => (prev === idx ? null : prev))}
                onClick={() => handleSelectOption(idx)}
              >
                <span style={letterStyle}>{OPTION_LETTERS[idx]}</span>
                <span>{optionText}</span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    marginTop: '3px',
                    minWidth: '15px',
                  }}
                  aria-hidden="true"
                >
                  {isRevealed && isCorrectOpt && <Check size={15} style={{ color: '#6cd4a0' }} />}
                  {isRevealed && isChosen && !isCorrectOpt && <X size={15} style={{ color: '#e6868b' }} />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Revealed Consultant Rationale & Board Pearl */}
        {isRevealed && (
          <div ref={revealRef} className="v2-quiz-reveal" style={RATIONALE_SECTION_STYLE} aria-live="polite">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
                  fontSize: '11px',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: isCorrectSelection ? '#6cd4a0' : '#e6868b',
                }}
              >
                {isCorrectSelection
                  ? 'Correct · Consultant Call'
                  : `Incorrect · Correct Answer: ${OPTION_LETTERS[currentQuestion.correctIndex]}`}
              </span>

              {activeTypeId !== currentQuestion.targetTypeId && (
                <button
                  type="button"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    cursor: 'pointer',
                    fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
                    fontSize: '10.5px',
                    color: 'var(--v2-gold-bright, #e7cca0)',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                  }}
                  onClick={() => onSelectCaseType(currentQuestion.targetTypeId)}
                >
                  Refocus Case Specimen
                </button>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={MICRO_LABEL_STYLE}>CONSULTANT RATIONALE</span>
              <p className="v2-quiz-rationale" style={RATIONALE_TEXT_STYLE}>
                {currentQuestion.consultantRationale}
              </p>
            </div>

            <div className="v2-quiz-pearl" style={PEARL_BOX_STYLE}>
              <span
                style={{
                  ...MICRO_LABEL_STYLE,
                  color: 'var(--v2-gold-bright, #e7cca0)',
                }}
              >
                FRCR / ABR BOARD PEARL
              </span>
              <p style={PEARL_TEXT_STYLE}>{currentQuestion.boardPearl}</p>
            </div>

            {isLastQuestion && (
              <div
                style={{
                  fontFamily: "var(--v2-font-mono, 'DM Mono', ui-monospace, monospace)",
                  fontSize: '11.5px',
                  color: 'var(--v2-ink-2, #8c96a9)',
                  paddingTop: '2px',
                }}
              >
                Session Complete · Final Score: {score} / {questions.length}
              </div>
            )}

            <div className="v2-quiz-actions" style={FOOTER_ACTIONS_STYLE}>
              {!isLastQuestion ? (
                <button
                  type="button"
                  className="v2-quiz-next"
                  style={PRIMARY_BTN_STYLE}
                  onClick={handleNextCase}
                >
                  <span>Next Unknown Case</span>
                  <ArrowRight size={14} />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="v2-quiz-restart"
                    style={PRIMARY_BTN_STYLE}
                    onClick={handleRestartQuiz}
                  >
                    <RotateCcw size={13} />
                    <span>Restart Quiz</span>
                  </button>
                  <button
                    type="button"
                    className="v2-quiz-done-exit"
                    style={SECONDARY_BTN_STYLE}
                    onClick={onClose}
                  >
                    <span>Return to Teaching Panel</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
