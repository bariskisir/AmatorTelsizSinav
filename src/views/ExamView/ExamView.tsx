import { useCallback, useEffect, useRef, useState } from 'react';
import type { OptionKey } from '../../types/exam';
import { QUESTION_MAP } from '../../data/questions';
import { CATEGORY_ORDER, EXAM_RULES } from '../../domain/examRules';
import { formatDuration } from '../../domain/examEngine';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { QuestionCard } from '../../components/QuestionCard/QuestionCard';
import { ExamNavigator } from '../../components/ExamNavigator/ExamNavigator';
import { ExamResultView } from '../ExamResultView/ExamResultView';
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  GridIcon,
} from '../../components/Icons';
import styles from './ExamView.module.scss';

export function ExamView() {
  const {
    state,
    t,
    setRoute,
    selectedResultId,
    openExamResult,
    startNewExam,
    selectExamAnswer,
    setExamCurrentIndex,
    toggleExamFlag,
    tickExamElapsed,
    finishActiveExam,
    updateSettings,
  } = useApp();

  const [confirmingFinish, setConfirmingFinish] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const advanceTimerRef = useRef<number | null>(null);

  const selectedResult = selectedResultId
    ? state.examHistory.find((item) => item.id === selectedResultId) ?? null
    : null;

  const session = selectedResult ? null : state.activeExam;
  const currentQuestionId = session ? session.questionIds[session.currentIndex] : null;
  const currentQuestion = currentQuestionId ? QUESTION_MAP[currentQuestionId] : null;

  const cancelPendingAdvance = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => cancelPendingAdvance();
  }, [cancelPendingAdvance]);

  useEffect(() => {
    if (!session || confirmingFinish) {
      return;
    }
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        tickExamElapsed();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.id, confirmingFinish, tickExamElapsed]);

  const handleSelectOption = useCallback(
    (option: OptionKey) => {
      if (!session || !currentQuestion) {
        return;
      }
      if (session.lockedIds.includes(currentQuestion.id)) {
        return;
      }
      cancelPendingAdvance();
      selectExamAnswer(currentQuestion.id, option);

      if (state.settings.autoAdvance && session.currentIndex < session.questionIds.length - 1) {
        const nextIndex = session.currentIndex + 1;
        const delay = state.settings.showAnswerAfterSelect ? 1050 : 220;
        advanceTimerRef.current = window.setTimeout(() => {
          setExamCurrentIndex(nextIndex);
          advanceTimerRef.current = null;
        }, delay);
      }
    },
    [
      session,
      currentQuestion,
      cancelPendingAdvance,
      selectExamAnswer,
      state.settings.autoAdvance,
      state.settings.showAnswerAfterSelect,
      setExamCurrentIndex,
    ],
  );

  const navigateTo = useCallback(
    (index: number) => {
      cancelPendingAdvance();
      setExamCurrentIndex(index);
      setMobileNavOpen(false);
    },
    [cancelPendingAdvance, setExamCurrentIndex],
  );

  useEffect(() => {
    if (!session || !currentQuestion) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (document.querySelector('dialog[open]') || confirmingFinish || mobileNavOpen) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'arrowleft') {
        navigateTo(session.currentIndex - 1);
      } else if (key === 'arrowright') {
        navigateTo(session.currentIndex + 1);
      } else if (key === 'f') {
        toggleExamFlag(currentQuestion.id);
      } else if (key === 'a' || key === '1') {
        handleSelectOption('a');
      } else if (key === 'b' || key === '2') {
        handleSelectOption('b');
      } else if (key === 'c' || key === '3') {
        handleSelectOption('c');
      } else if (key === 'd' || key === '4') {
        handleSelectOption('d');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, currentQuestion, confirmingFinish, mobileNavOpen, navigateTo, toggleExamFlag, handleSelectOption]);

  if (selectedResult) {
    return <ExamResultView result={selectedResult} />;
  }

  if (!session || !currentQuestion) {
    const locale = state.settings.language === 'tr' ? 'tr-TR' : 'en-US';
    return (
      <div className={styles.setupPage}>
        <section className={styles.setupHeader}>
          <div className={styles.setupCopy}>
            <h1 className={styles.title}>{t.exam.setupTitle}</h1>
            <p className={styles.lead}>{t.exam.setupLead}</p>
          </div>
          <button type="button" className={styles.startButton} onClick={startNewExam}>
            <span>{t.exam.startButton}</span>
            <ArrowRightIcon size={16} />
          </button>
        </section>

        <div className={styles.setupGrid}>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t.exam.rulesHeading}</h2>
            <dl className={styles.ruleList}>
              <div className={styles.ruleRow}>
                <dt>{t.exam.totalQuestionsLabel}</dt>
                <dd>{EXAM_RULES.totalQuestions}</dd>
              </div>
              <div className={styles.ruleRow}>
                <dt>{t.exam.pointsPerQuestionLabel}</dt>
                <dd>{EXAM_RULES.pointsPerQuestion} {t.home.pointsShort}</dd>
              </div>
              <div className={styles.ruleRow}>
                <dt>{t.exam.wrongPenaltyLabel}</dt>
                <dd>{t.exam.wrongPenaltyValue}</dd>
              </div>
              <div className={styles.ruleRow}>
                <dt>{t.exam.passingThresholdLabel}</dt>
                <dd>{t.exam.passingThresholdValue}</dd>
              </div>
            </dl>

            <div className={styles.quotaStrip}>
              {CATEGORY_ORDER.map((category) => (
                <div key={category} className={styles.quotaCell}>
                  <span className={styles.quotaCode}>{t.categories[category].code}</span>
                  <span className={styles.quotaName}>{t.categories[category].short}</span>
                  <span className={styles.quotaNumbers}>
                    {EXAM_RULES.quotas[category].examQuestions} · {EXAM_RULES.quotas[category].maxPoints} {t.home.pointsShort}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t.exam.quickSettingsHeading}</h2>

            <div className={styles.quickSettingRow}>
              <div>
                <label htmlFor="exam-auto-advance" className={styles.settingTitle}>
                  {t.settings.autoAdvanceLabel}
                </label>
                <p className={styles.settingHint}>{t.settings.autoAdvanceDesc}</p>
              </div>
              <button
                id="exam-auto-advance"
                type="button"
                role="switch"
                aria-checked={state.settings.autoAdvance}
                className={`${styles.switch} ${state.settings.autoAdvance ? styles.switchOn : ''}`}
                onClick={() => updateSettings({ autoAdvance: !state.settings.autoAdvance })}
              >
                <span className={styles.switchThumb} />
              </button>
            </div>

            <div className={styles.quickSettingRow}>
              <div>
                <label htmlFor="exam-show-answer" className={styles.settingTitle}>
                  {t.settings.showAnswerLabel}
                </label>
                <p className={styles.settingHint}>{t.settings.showAnswerDesc}</p>
              </div>
              <button
                id="exam-show-answer"
                type="button"
                role="switch"
                aria-checked={state.settings.showAnswerAfterSelect}
                className={`${styles.switch} ${state.settings.showAnswerAfterSelect ? styles.switchOn : ''}`}
                onClick={() =>
                  updateSettings({ showAnswerAfterSelect: !state.settings.showAnswerAfterSelect })
                }
              >
                <span className={styles.switchThumb} />
              </button>
            </div>
          </section>
        </div>

        {state.examHistory.length > 0 && (
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t.exam.pastExamsHeading}</h2>
            <div className={styles.historyList}>
              {state.examHistory.slice(0, 10).map((item) => (
                <div key={item.id} className={styles.historyRow}>
                  <div className={styles.historyScoreWrap}>
                    <span className={styles.historyScore}>{item.score}</span>
                    <span
                      className={`${styles.licensePill} ${
                        item.licenseClass === 'A'
                          ? styles.pillA
                          : item.licenseClass === 'B'
                            ? styles.pillB
                            : styles.pillNone
                      }`}
                    >
                      {t.license[item.licenseClass].short}
                    </span>
                  </div>
                  <span className={styles.historyDate}>
                    {new Intl.DateTimeFormat(locale, {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(item.finishedAt))}
                  </span>
                  <span className={styles.historyDuration}>{formatDuration(item.elapsedSeconds)}</span>
                  <button
                    type="button"
                    className={styles.reviewButton}
                    onClick={() => openExamResult(item.id)}
                  >
                    {t.home.reviewExam}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  const answeredCount = Object.keys(session.answers).length;
  const unansweredCount = session.questionIds.length - answeredCount;
  const selectedOption = session.answers[currentQuestion.id];
  const isLocked = session.lockedIds.includes(currentQuestion.id);
  const revealCurrent = isLocked || (state.settings.showAnswerAfterSelect && selectedOption !== undefined);

  return (
    <div className={styles.runnerPage}>
      <div className={styles.statusBar}>
        <div className={styles.statusLeft}>
          <span className={styles.counter}>
            {interpolate(t.exam.questionCounter, {
              current: session.currentIndex + 1,
              total: session.questionIds.length,
            })}
          </span>
          <span className={styles.answeredMeta}>
            {interpolate(t.exam.answeredCounter, {
              answered: answeredCount,
              total: session.questionIds.length,
            })}
          </span>
          <span className={styles.timer}>
            <ClockIcon size={14} />
            <span>{formatDuration(session.elapsedSeconds)}</span>
          </span>
        </div>

        <div className={styles.statusActions}>
          <button
            type="button"
            className={styles.mobileNavTrigger}
            onClick={() => setMobileNavOpen(true)}
          >
            <GridIcon size={15} />
            <span>
              {interpolate(t.exam.navigatorToggle, {
                answered: answeredCount,
                total: session.questionIds.length,
              })}
            </span>
          </button>

          <button
            type="button"
            className={styles.exitButton}
            onClick={() => {
              cancelPendingAdvance();
              setRoute('home');
            }}
          >
            {t.exam.exitExam}
          </button>

          <button
            type="button"
            className={styles.finishButton}
            onClick={() => {
              cancelPendingAdvance();
              setConfirmingFinish(true);
            }}
          >
            {t.exam.finishButton}
          </button>
        </div>
      </div>

      {confirmingFinish && (
        <div className={styles.confirmBanner} role="region" aria-label={t.exam.confirmFinishTitle}>
          <div className={styles.confirmCopy}>
            <p className={styles.confirmTitle}>{t.exam.confirmFinishTitle}</p>
            <p className={styles.confirmDesc}>
              {unansweredCount > 0
                ? interpolate(t.exam.confirmFinishWithUnanswered, { count: unansweredCount })
                : t.exam.confirmFinishAllAnswered}
            </p>
          </div>
          <div className={styles.confirmActions}>
            <button
              type="button"
              className={styles.confirmProceed}
              onClick={() => {
                cancelPendingAdvance();
                setConfirmingFinish(false);
                finishActiveExam();
              }}
            >
              {t.exam.confirmFinishProceed}
            </button>
            <button
              type="button"
              className={styles.confirmCancel}
              onClick={() => setConfirmingFinish(false)}
            >
              {t.exam.confirmFinishCancel}
            </button>
          </div>
        </div>
      )}

      <div className={styles.workspace}>
        <div className={styles.mainColumn}>
          <QuestionCard
            question={currentQuestion}
            displayIndex={session.currentIndex + 1}
            selectedOption={selectedOption}
            revealAnswer={revealCurrent}
            locked={isLocked}
            onSelectOption={handleSelectOption}
            marked={session.flaggedIds.includes(currentQuestion.id)}
            markVariant="flag"
            onToggleMark={() => toggleExamFlag(currentQuestion.id)}
          />

          <div className={styles.navControls}>
            <button
              type="button"
              className={styles.stepButton}
              disabled={session.currentIndex === 0}
              onClick={() => navigateTo(session.currentIndex - 1)}
            >
              <ChevronLeftIcon size={16} />
              <span>{t.exam.prevButton}</span>
            </button>

            {session.currentIndex < session.questionIds.length - 1 ? (
              <button
                type="button"
                className={styles.stepButtonPrimary}
                onClick={() => navigateTo(session.currentIndex + 1)}
              >
                <span>{t.exam.nextButton}</span>
                <ChevronRightIcon size={16} />
              </button>
            ) : (
              <button
                type="button"
                className={styles.stepButtonPrimary}
                onClick={() => {
                  cancelPendingAdvance();
                  setConfirmingFinish(true);
                }}
              >
                <span>{t.exam.finishButton}</span>
              </button>
            )}
          </div>

          <p className={styles.keyboardHint}>{t.exam.keyboardHint}</p>
        </div>

        <div className={styles.desktopRail}>
          <ExamNavigator
            session={session}
            questionMap={QUESTION_MAP}
            onSelectIndex={navigateTo}
          />
        </div>
      </div>

      {mobileNavOpen && (
        <div
          className={styles.mobileSheetBackdrop}
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileNavOpen(false);
            }
          }}
        >
          <div className={styles.mobileSheet}>
            <div className={styles.mobileSheetHeader}>
              <span className={styles.mobileSheetTitle}>{t.exam.navigatorTitle}</span>
              <button
                type="button"
                className={styles.sheetClose}
                onClick={() => setMobileNavOpen(false)}
                aria-label={t.settings.close}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <ExamNavigator
              session={session}
              questionMap={QUESTION_MAP}
              onSelectIndex={navigateTo}
            />
          </div>
        </div>
      )}
    </div>
  );
}
