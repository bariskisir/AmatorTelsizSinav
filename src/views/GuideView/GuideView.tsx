import { ALL_QUESTIONS, QUESTIONS_BY_CATEGORY } from '../../data/questions';
import { CATEGORY_ORDER, EXAM_RULES, PDF_BANKS } from '../../domain/examRules';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { DownloadIcon } from '../../components/Icons';
import styles from './GuideView.module.scss';

export function GuideView() {
  const { t } = useApp();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.guide.title}</h1>
        <p className={styles.lead}>{t.guide.lead}</p>
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.guide.distributionHeading}</h2>
        <p className={styles.sectionLead}>{t.guide.distributionLead}</p>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t.guide.tableDomain}</th>
                <th>{t.guide.tablePool}</th>
                <th>{t.guide.tableExamCount}</th>
                <th>{t.guide.tablePointsEach}</th>
                <th>{t.guide.tableMaxPoints}</th>
                <th>{t.guide.tableShare}</th>
              </tr>
            </thead>
            <tbody>
              {CATEGORY_ORDER.map((category) => {
                const poolCount = QUESTIONS_BY_CATEGORY[category].length;
                const quota = EXAM_RULES.quotas[category];
                const share = Math.round((quota.maxPoints / EXAM_RULES.maxScore) * 100);
                return (
                  <tr key={category}>
                    <td className={styles.domainCell}>
                      <span className={styles.code}>{t.categories[category].code}</span>
                      <span>{t.categories[category].name}</span>
                    </td>
                    <td className={styles.numCell}>{poolCount}</td>
                    <td className={styles.numCell}>{quota.examQuestions}</td>
                    <td className={styles.numCell}>{EXAM_RULES.pointsPerQuestion}</td>
                    <td className={styles.numCell}>{quota.maxPoints}</td>
                    <td className={styles.numCell}>%{share}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>{t.guide.tableTotal}</td>
                <td className={styles.numCell}>{ALL_QUESTIONS.length}</td>
                <td className={styles.numCell}>{EXAM_RULES.totalQuestions}</td>
                <td className={styles.numCell}>{EXAM_RULES.pointsPerQuestion}</td>
                <td className={styles.numCell}>{EXAM_RULES.maxScore}</td>
                <td className={styles.numCell}>%100</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.guide.scoringHeading}</h2>
        <ul className={styles.ruleList}>
          {t.guide.scoringRules.map((rule) => (
            <li key={rule} className={styles.ruleItem}>
              {rule}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.guide.licensesHeading}</h2>
        <div className={styles.licenseList}>
          <div className={styles.licenseRow}>
            <div className={styles.licenseHeader}>
              <h3 className={styles.licenseTitle}>{t.guide.classATitle}</h3>
              <span className={`${styles.rangeBadge} ${styles.rangeA}`}>{t.guide.classARange}</span>
            </div>
            <p className={styles.licenseDesc}>{t.guide.classADesc}</p>
          </div>

          <div className={styles.licenseRow}>
            <div className={styles.licenseHeader}>
              <h3 className={styles.licenseTitle}>{t.guide.classBTitle}</h3>
              <span className={`${styles.rangeBadge} ${styles.rangeB}`}>{t.guide.classBRange}</span>
            </div>
            <p className={styles.licenseDesc}>{t.guide.classBDesc}</p>
          </div>

          <div className={styles.licenseRow}>
            <div className={styles.licenseHeader}>
              <h3 className={styles.licenseTitle}>{t.guide.failTitle}</h3>
              <span className={`${styles.rangeBadge} ${styles.rangeFail}`}>{t.guide.failRange}</span>
            </div>
            <p className={styles.licenseDesc}>{t.guide.failDesc}</p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.guide.downloadsHeading}</h2>
        <p className={styles.sectionLead}>{t.guide.downloadsLead}</p>
        <div className={styles.downloadList}>
          {CATEGORY_ORDER.map((category) => {
            const pdf = PDF_BANKS[category];
            const count = QUESTIONS_BY_CATEGORY[category].length;
            return (
              <div key={category} className={styles.downloadRow}>
                <div className={styles.downloadInfo}>
                  <span className={styles.code}>{t.categories[category].code}</span>
                  <div className={styles.downloadText}>
                    <span className={styles.downloadName}>{t.categories[category].name}</span>
                    <span className={styles.downloadMeta}>
                      {interpolate(t.home.questionsCount, { count })} · PDF
                    </span>
                  </div>
                </div>
                <a
                  href={pdf.href}
                  download={pdf.filename}
                  className={styles.downloadButton}
                >
                  <DownloadIcon size={15} />
                  <span>{t.guide.downloadAction}</span>
                </a>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t.guide.shortcutsHeading}</h2>
        <ul className={styles.shortcutList}>
          <li>{t.guide.shortcutSelect}</li>
          <li>{t.guide.shortcutNavigate}</li>
          <li>{t.guide.shortcutFlag}</li>
        </ul>
      </section>

      <footer className={styles.sourceNote}>
        <p>{t.guide.sourceNote}</p>
      </footer>
    </div>
  );
}
