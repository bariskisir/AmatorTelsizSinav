import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { CloseIcon } from '../Icons';
import styles from './SettingsDialog.module.scss';

export function SettingsDialog() {
  const { state, t, settingsOpen, setSettingsOpen, updateSettings, resetProgress } = useApp();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (settingsOpen && !dialog.open) {
      dialog.showModal();
    } else if (!settingsOpen && dialog.open) {
      dialog.close();
      setConfirmingReset(false);
    }
  }, [settingsOpen]);

  const handleClose = () => {
    setConfirmingReset(false);
    setSettingsOpen(false);
  };

  const bankSolvedCount = Object.keys(state.bankProgress.answers).length;
  const examCount = state.examHistory.length;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          handleClose();
        }
      }}
      aria-labelledby="settings-dialog-title"
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <h2 id="settings-dialog-title" className={styles.title}>
            {t.settings.title}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={handleClose}
            aria-label={t.settings.close}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className={styles.body}>
          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>{t.settings.examBehaviorHeading}</h3>

            <div className={styles.settingRow}>
              <div className={styles.settingCopy}>
                <label htmlFor="setting-auto-advance" className={styles.settingLabel}>
                  {t.settings.autoAdvanceLabel}
                </label>
                <p className={styles.settingDesc}>{t.settings.autoAdvanceDesc}</p>
              </div>
              <button
                id="setting-auto-advance"
                type="button"
                role="switch"
                aria-checked={state.settings.autoAdvance}
                className={`${styles.switch} ${state.settings.autoAdvance ? styles.switchOn : ''}`}
                onClick={() => updateSettings({ autoAdvance: !state.settings.autoAdvance })}
              >
                <span className={styles.switchThumb} />
              </button>
            </div>

            <div className={styles.settingRow}>
              <div className={styles.settingCopy}>
                <label htmlFor="setting-show-answer" className={styles.settingLabel}>
                  {t.settings.showAnswerLabel}
                </label>
                <p className={styles.settingDesc}>{t.settings.showAnswerDesc}</p>
              </div>
              <button
                id="setting-show-answer"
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

          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>{t.settings.appearanceHeading}</h3>

            <div className={styles.inlineControls}>
              <div className={styles.inlineGroup}>
                <span className={styles.settingLabel}>{t.settings.themeLabel}</span>
                <div className={styles.segmented}>
                  <button
                    type="button"
                    className={`${styles.segment} ${state.settings.theme === 'dark' ? styles.segmentActive : ''}`}
                    onClick={() => updateSettings({ theme: 'dark' })}
                  >
                    {t.settings.themeDark}
                  </button>
                  <button
                    type="button"
                    className={`${styles.segment} ${state.settings.theme === 'light' ? styles.segmentActive : ''}`}
                    onClick={() => updateSettings({ theme: 'light' })}
                  >
                    {t.settings.themeLight}
                  </button>
                </div>
              </div>

              <div className={styles.inlineGroup}>
                <span className={styles.settingLabel}>{t.settings.languageLabel}</span>
                <div className={styles.segmented}>
                  <button
                    type="button"
                    className={`${styles.segment} ${state.settings.language === 'tr' ? styles.segmentActive : ''}`}
                    onClick={() => updateSettings({ language: 'tr' })}
                  >
                    {t.settings.languageTr}
                  </button>
                  <button
                    type="button"
                    className={`${styles.segment} ${state.settings.language === 'en' ? styles.segmentActive : ''}`}
                    onClick={() => updateSettings({ language: 'en' })}
                  >
                    {t.settings.languageEn}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>{t.settings.dataHeading}</h3>
            <p className={styles.dataSummary}>
              {interpolate(t.settings.dataSummary, {
                bankSolved: bankSolvedCount,
                examCount,
              })}
            </p>

            {!confirmingReset ? (
              <button
                type="button"
                className={styles.dangerButton}
                onClick={() => setConfirmingReset(true)}
                disabled={bankSolvedCount === 0 && examCount === 0 && state.activeExam === null}
              >
                {t.settings.resetButton}
              </button>
            ) : (
              <div className={styles.confirmBox}>
                <p className={styles.confirmText}>{t.settings.resetConfirmPrompt}</p>
                <div className={styles.confirmActions}>
                  <button
                    type="button"
                    className={styles.confirmDanger}
                    onClick={() => {
                      resetProgress();
                      setConfirmingReset(false);
                    }}
                  >
                    {t.settings.resetConfirmYes}
                  </button>
                  <button
                    type="button"
                    className={styles.confirmCancel}
                    onClick={() => setConfirmingReset(false)}
                  >
                    {t.settings.resetConfirmCancel}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}
