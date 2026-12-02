import { ALL_QUESTIONS, QUESTIONS_BY_CATEGORY } from '../../data/questions';
import { CATEGORY_ORDER, EXAM_RULES } from '../../domain/examRules';
import { formatDuration } from '../../domain/examEngine';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { ArrowRightIcon } from '../../components/Icons';
import styles from './HomeView.module.scss';

export function HomeView() {
  const {
    state,
    t,
    setRoute,
    openBankCategory,
    openExamResult,
    startNewExam,
    discardActiveExam,
  } = useApp();

  const { activeExam, examHistory, bankProgress, settings } = state;
  const locale = settings.language === 'tr' ? 'tr-TR' : 'en-US';

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className={styles.title}>{t.home.title}</h1>
          <p className={styles.lead}>{t.home.lead}</p>
        </div>
        <div className={styles.heroActions}>
          <button type="button" className={styles.primaryButton} onClick={startNewExam}>
            <span>{t.home.startExamCta}</span>
            <ArrowRightIcon size={16} />
          </button>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => openBankCategory('all')}
          >
            {t.home.browseBankCta}
          </button>
        </div>
      </section>

      {activeExam && (
        <section className={styles.resumeBar} aria-label={t.home.resumeBannerTitle}>
          <div className={styles.resumeInfo}>
            <span className={styles.resumeDot} aria-hidden="true" />
            <div>
              <p className={styles.resumeTitle}>{t.home.resumeBannerTitle}</p>
              <p className={styles.resumeMeta}>
                {interpolate(t.home.resumeBannerMeta, {
                  answered: Object.keys(activeExam.answers).length,
                  total: activeExam.questionIds.length,
                  duration: formatDuration(activeExam.elapsedSeconds),
                })}
              </p>
            </div>
          </div>
          <div className={styles.resumeActions}>
            <button
              type="button"
              className={styles.resumeButton}
              onClick={() => {
                openExamResult(null);
              }}
            >
              {t.home.resumeBannerAction}
            </button>
            <button
              type="button"
              className={styles.discardButton}
              onClick={discardActiveExam}
            >
              {t.home.discardExamAction}
            </button>
          </div>
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{t.home.banksHeading}</h2>
          <span className={styles.sectionMeta}>
            {interpolate(t.home.questionsCount, { count: ALL_QUESTIONS.length })}
          </span>
        </div>

        <div className={styles.bankTable}>
          {CATEGORY_ORDER.map((category) => {
            const questions = QUESTIONS_BY_CATEGORY[category];
            const quota = EXAM_RULES.quotas[category];
            let solved = 0;
            let correct = 0;
            for (const q of questions) {
              const ans = bankProgress.answers[q.id];
              if (ans) {
                solved += 1;
                if (ans === q.correctOption) {
                  correct += 1;
                }
              }
            }
            const percent = questions.length > 0 ? Math.round((solved / questions.length) * 100) : 0;
            const accuracy = solved > 0 ? Math.round((correct / solved) * 100) : null;

            return (
              <button
                key={category}
                type="button"
                className={styles.bankRow}
                onClick={() => openBankCategory(category)}
              >
                <div className={styles.bankMain}>
                  <span className={styles.bankCode}>{t.categories[category].code}</span>
                  <div className={styles.bankText}>
                    <span className={styles.bankName}>{t.categories[category].name}</span>
                    <span className={styles.bankDesc}>{t.categories[category].description}</span>
                  </div>
                </div>

                <div className={styles.bankStats}>
                  <div className={styles.bankProgressGroup}>
                    <div className={styles.bankProgressMeta}>
                      <span>
                        {interpolate(t.home.solvedOf, { solved, total: questions.length })}
                      </span>
                      {accuracy !== null && (
                        <span className={styles.accuracy}>
                          {interpolate(t.home.accuracyLabel, { rate: accuracy })}
                        </span>
                      )}
                    </div>
                    <div className={styles.progressTrack} aria-hidden="true">
                      <div className={styles.progressFill} style={{ width: `${percent}%` }} />
                    </div>
                  </div>

                  <div className={styles.bankQuota}>
                    <span>{quota.examQuestions} / {EXAM_RULES.totalQuestions}</span>
                    <span className={styles.quotaSub}>
                      {quota.maxPoints} {t.home.pointsShort}
                    </span>
                  </div>

                  <span className={styles.bankArrow} aria-hidden="true">
                    <ArrowRightIcon size={16} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <div className={styles.bottomSplit}>
        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{t.home.recentExamsHeading}</h2>
          </div>

          {examHistory.length === 0 ? (
            <div className={styles.emptyHistory}>
              <p className={styles.emptyTitle}>{t.home.noExamsYet}</p>
              <p className={styles.emptyHint}>{t.home.noExamsHint}</p>
            </div>
          ) : (
            <div className={styles.historyList}>
              {examHistory.slice(0, 6).map((item) => (
                <div key={item.id} className={styles.historyRow}>
                  <div className={styles.historyLeft}>
                    <span className={styles.historyScore}>{item.score}</span>
                    <span
                      className={`${styles.licenseTag} ${
                        item.licenseClass === 'A'
                          ? styles.licenseA
                          : item.licenseClass === 'B'
                            ? styles.licenseB
                            : styles.licenseNone
                      }`}
                    >
                      {t.license[item.licenseClass].short}
                    </span>
                  </div>
                  <div className={styles.historyMeta}>
                    <span>{formatDate(item.finishedAt)}</span>
                    <span className={styles.historyDuration}>
                      {formatDuration(item.elapsedSeconds)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.reviewLink}
                    onClick={() => openExamResult(item.id)}
                  >
                    {t.home.reviewExam}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>{t.home.poolSummaryHeading}</h2>
          </div>

          <p className={styles.summaryText}>{t.home.poolSummaryText}</p>

          <div className={styles.distributionBar} aria-hidden="true">
            <span className={styles.segOperating} style={{ flex: 20 }} />
            <span className={styles.segTechnical} style={{ flex: 15 }} />
            <span className={styles.segRegulations} style={{ flex: 15 }} />
          </div>

          <div className={styles.distributionLegend}>
            {CATEGORY_ORDER.map((category) => (
              <div key={category} className={styles.distItem}>
                <span className={styles.distCode}>{t.categories[category].code}</span>
                <span className={styles.distValues}>
                  {EXAM_RULES.quotas[category].examQuestions} ({EXAM_RULES.quotas[category].maxPoints}{' '}
                  {t.home.pointsShort})
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className={styles.guideLink}
            onClick={() => setRoute('guide')}
          >
            <span>{t.home.openGuide}</span>
            <ArrowRightIcon size={15} />
          </button>
        </section>
      </div>
    </div>
  );
}
