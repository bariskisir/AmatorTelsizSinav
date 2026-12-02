import { useMemo, useState } from 'react';
import type { ExamResult } from '../../types/exam';
import { QUESTION_MAP } from '../../data/questions';
import { CATEGORY_ORDER, EXAM_RULES } from '../../domain/examRules';
import { formatDuration } from '../../domain/examEngine';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { QuestionCard } from '../../components/QuestionCard/QuestionCard';
import styles from './ExamResultView.module.scss';

type ReviewFilter = 'all' | 'wrong' | 'unanswered' | 'correct';

interface ExamResultViewProps {
  result: ExamResult;
}

export function ExamResultView({ result }: ExamResultViewProps) {
  const { t, startNewExam, setRoute, openExamResult } = useApp();
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const reviewItems = useMemo(() => {
    return result.questionIds
      .map((id, index) => {
        const question = QUESTION_MAP[id];
        if (!question) {
          return null;
        }
        const selected = result.answers[id];
        const status: 'correct' | 'wrong' | 'unanswered' =
          selected === undefined
            ? 'unanswered'
            : selected === question.correctOption
              ? 'correct'
              : 'wrong';
        return {
          index: index + 1,
          question,
          selected,
          status,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [result]);

  const filteredItems = useMemo(() => {
    if (filter === 'all') {
      return reviewItems;
    }
    return reviewItems.filter((item) => item.status === filter);
  }, [reviewItems, filter]);

  const clampedScore = Math.max(0, Math.min(100, result.score));

  return (
    <div className={styles.page}>
      <section className={styles.summary}>
        <div className={styles.summaryTop}>
          <div className={styles.scoreBlock}>
            <div className={styles.scoreLine}>
              <span className={styles.scoreNumber}>{result.score}</span>
              <span className={styles.scoreUnit}>{t.result.scoreOutOf}</span>
            </div>
            <span
              className={`${styles.licenseBadge} ${
                result.licenseClass === 'A'
                  ? styles.badgeA
                  : result.licenseClass === 'B'
                    ? styles.badgeB
                    : styles.badgeNone
              }`}
            >
              {t.license[result.licenseClass].title}
            </span>
          </div>

          <div className={styles.actions}>
            <button type="button" className={styles.primaryButton} onClick={startNewExam}>
              {t.result.startNewExam}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => {
                openExamResult(null);
                setRoute('home');
              }}
            >
              {t.result.backToHome}
            </button>
          </div>
        </div>

        <p className={styles.verdictText}>{t.license[result.licenseClass].summary}</p>

        <div className={styles.scaleWrap} aria-label={`${result.score} / 100`}>
          <div className={styles.scaleTrack}>
            <div
              className={`${styles.scaleFill} ${
                result.licenseClass === 'A'
                  ? styles.fillA
                  : result.licenseClass === 'B'
                    ? styles.fillB
                    : styles.fillNone
              }`}
              style={{ width: `${clampedScore}%` }}
            />
            <span className={styles.thresholdMark} style={{ left: `${EXAM_RULES.classBMinScore}%` }} />
            <span className={styles.thresholdMark} style={{ left: `${EXAM_RULES.classAMinScore}%` }} />
          </div>
          <div className={styles.scaleLabels}>
            <span className={styles.scaleZero}>0</span>
            <span
              className={styles.scaleLabelMark}
              style={{ left: `${EXAM_RULES.classBMinScore}%` }}
            >
              {t.result.scaleClassB}
            </span>
            <span
              className={styles.scaleLabelMark}
              style={{ left: `${EXAM_RULES.classAMinScore}%` }}
            >
              {t.result.scaleClassA}
            </span>
            <span className={styles.scaleMax}>100</span>
          </div>
        </div>

        <dl className={styles.metricsRow}>
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>{t.result.correctLabel}</dt>
            <dd className={`${styles.metricValue} ${styles.metricSuccess}`}>{result.totalCorrect}</dd>
          </div>
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>{t.result.wrongLabel}</dt>
            <dd className={`${styles.metricValue} ${styles.metricDanger}`}>{result.totalWrong}</dd>
          </div>
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>{t.result.unansweredLabel}</dt>
            <dd className={styles.metricValue}>{result.totalUnanswered}</dd>
          </div>
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>{t.result.durationLabel}</dt>
            <dd className={styles.metricValue}>{formatDuration(result.elapsedSeconds)}</dd>
          </div>
        </dl>
      </section>

      <section className={styles.breakdownSection}>
        <h2 className={styles.sectionTitle}>{t.result.breakdownHeading}</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t.result.tableCategory}</th>
                <th>{t.result.tableCorrect}</th>
                <th>{t.result.tableWrong}</th>
                <th>{t.result.tableBlank}</th>
                <th>{t.result.tablePoints}</th>
              </tr>
            </thead>
            <tbody>
              {CATEGORY_ORDER.map((category) => {
                const row = result.categoryBreakdown[category];
                return (
                  <tr key={category}>
                    <td className={styles.domainCell}>
                      <span className={styles.domainCode}>{t.categories[category].code}</span>
                      <span>{t.categories[category].name}</span>
                    </td>
                    <td className={styles.numCell}>{row.correct} / {row.total}</td>
                    <td className={styles.numCell}>{row.wrong}</td>
                    <td className={styles.numCell}>{row.unanswered}</td>
                    <td className={`${styles.numCell} ${styles.pointsCell}`}>
                      {row.points} / {row.maxPoints}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.reviewSection}>
        <div className={styles.reviewHeader}>
          <h2 className={styles.sectionTitle}>{t.result.reviewHeading}</h2>
          <div className={styles.filterGroup} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`${styles.filterTab} ${filter === 'all' ? styles.filterTabActive : ''}`}
              onClick={() => setFilter('all')}
            >
              {interpolate(t.result.filterAll, { count: reviewItems.length })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'wrong'}
              className={`${styles.filterTab} ${filter === 'wrong' ? styles.filterTabActive : ''}`}
              onClick={() => setFilter('wrong')}
            >
              {interpolate(t.result.filterWrong, { count: result.totalWrong })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'unanswered'}
              className={`${styles.filterTab} ${filter === 'unanswered' ? styles.filterTabActive : ''}`}
              onClick={() => setFilter('unanswered')}
            >
              {interpolate(t.result.filterUnanswered, { count: result.totalUnanswered })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'correct'}
              className={`${styles.filterTab} ${filter === 'correct' ? styles.filterTabActive : ''}`}
              onClick={() => setFilter('correct')}
            >
              {interpolate(t.result.filterCorrect, { count: result.totalCorrect })}
            </button>
          </div>
        </div>

        {filteredItems.length === 0 ? (
          <p className={styles.emptyFilter}>{t.result.emptyFilter}</p>
        ) : (
          <div className={styles.reviewList}>
            {filteredItems.map((item) => (
              <QuestionCard
                key={item.question.id}
                question={item.question}
                displayIndex={item.index}
                selectedOption={item.selected}
                revealAnswer
                locked
                showUnansweredTag
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
