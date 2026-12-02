import type { ExamSession, Question } from '../../types/exam';
import { CATEGORY_ORDER, EXAM_RULES } from '../../domain/examRules';
import { useApp } from '../../context/AppContext';
import styles from './ExamNavigator.module.scss';

interface ExamNavigatorProps {
  session: ExamSession;
  questionMap: Record<string, Question>;
  onSelectIndex: (index: number) => void;
}

export function ExamNavigator({ session, questionMap, onSelectIndex }: ExamNavigatorProps) {
  const { t } = useApp();

  return (
    <aside className={styles.panel} aria-label={t.exam.navigatorTitle}>
      <div className={styles.header}>
        <h2 className={styles.title}>{t.exam.navigatorTitle}</h2>
        <span className={styles.count}>
          {Object.keys(session.answers).length}/{session.questionIds.length}
        </span>
      </div>

      <div className={styles.bands}>
        {CATEGORY_ORDER.map((category) => {
          const quota = EXAM_RULES.quotas[category];
          const indices: number[] = [];
          for (let i = quota.startIndex; i <= quota.endIndex && i < session.questionIds.length; i += 1) {
            indices.push(i);
          }

          return (
            <div key={category} className={styles.band}>
              <div className={styles.bandHeader}>
                <span className={styles.bandCode}>{t.categories[category].code}</span>
                <span className={styles.bandName}>{t.categories[category].short}</span>
                <span className={styles.bandRange}>
                  {quota.startIndex + 1}–{quota.endIndex + 1}
                </span>
              </div>

              <div className={styles.grid}>
                {indices.map((index) => {
                  const qId = session.questionIds[index];
                  const question = questionMap[qId];
                  const answered = session.answers[qId];
                  const isCurrent = index === session.currentIndex;
                  const isFlagged = session.flaggedIds.includes(qId);
                  const isLocked = session.lockedIds.includes(qId);

                  let cellClass = styles.cell;
                  if (isCurrent) {
                    cellClass = `${styles.cell} ${styles.cellCurrent}`;
                  } else if (isLocked && answered && question) {
                    cellClass = `${styles.cell} ${
                      answered === question.correctOption ? styles.cellCorrect : styles.cellWrong
                    }`;
                  } else if (answered) {
                    cellClass = `${styles.cell} ${styles.cellAnswered}`;
                  }

                  return (
                    <button
                      key={qId}
                      type="button"
                      className={cellClass}
                      onClick={() => onSelectIndex(index)}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`${t.questionCard.questionPrefix} ${index + 1}`}
                    >
                      <span>{index + 1}</span>
                      {isFlagged && <span className={styles.flagDot} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchCurrent}`} />
          {t.exam.legendCurrent}
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchAnswered}`} />
          {t.exam.legendAnswered}
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchFlagged}`} />
          {t.exam.legendFlagged}
        </span>
      </div>
    </aside>
  );
}
