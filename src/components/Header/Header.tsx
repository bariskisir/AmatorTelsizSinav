import type { AppRoute } from '../../types/exam';
import { useApp } from '../../context/AppContext';
import { MoonIcon, RadioSignalIcon, SettingsIcon, SunIcon } from '../Icons';
import styles from './Header.module.scss';

const NAV_ITEMS: AppRoute[] = ['home', 'bank', 'exam', 'guide'];

export function Header() {
  const { state, t, route, setRoute, updateSettings, setSettingsOpen } = useApp();
  const { theme, language } = state.settings;
  const hasActiveExam = state.activeExam !== null;

  const toggleTheme = () => {
    updateSettings({ theme: theme === 'dark' ? 'light' : 'dark' });
  };

  const toggleLanguage = () => {
    updateSettings({ language: language === 'tr' ? 'en' : 'tr' });
  };

  return (
    <>
      <header className={styles.header}>
        <div className={styles.inner}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => setRoute('home')}
          >
            <span className={styles.brandIcon}>
              <RadioSignalIcon size={20} />
            </span>
            <span className={styles.brandText}>
              <span className={styles.brandName}>{t.appName}</span>
            </span>
          </button>

          <nav className={styles.desktopNav} aria-label={t.appName}>
            {NAV_ITEMS.map((item) => {
              const active = route === item;
              return (
                <button
                  key={item}
                  type="button"
                  className={`${styles.navButton} ${active ? styles.navButtonActive : ''}`}
                  onClick={() => setRoute(item)}
                  aria-current={active ? 'page' : undefined}
                >
                  <span>{t.nav[item]}</span>
                  {item === 'exam' && hasActiveExam && <span className={styles.liveDot} aria-hidden="true" />}
                </button>
              );
            })}
          </nav>

          <div className={styles.controls}>
            <button
              type="button"
              className={styles.langToggle}
              onClick={toggleLanguage}
              aria-label={t.header.languageLabel}
              title={t.header.languageLabel}
            >
              <span className={language === 'tr' ? styles.langActive : styles.langInactive}>TR</span>
              <span className={styles.langSep} aria-hidden="true">/</span>
              <span className={language === 'en' ? styles.langActive : styles.langInactive}>EN</span>
            </button>

            <button
              type="button"
              className={styles.iconButton}
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.header.themeToLight : t.header.themeToDark}
              title={theme === 'dark' ? t.header.themeToLight : t.header.themeToDark}
            >
              {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
            </button>

            <button
              type="button"
              className={styles.iconButton}
              onClick={() => setSettingsOpen(true)}
              aria-label={t.header.settings}
              title={t.header.settings}
            >
              <SettingsIcon size={18} />
            </button>
          </div>
        </div>
      </header>

      <nav className={styles.mobileNav} aria-label={t.appName}>
        {NAV_ITEMS.map((item) => {
          const active = route === item;
          return (
            <button
              key={item}
              type="button"
              className={`${styles.mobileNavButton} ${active ? styles.mobileNavButtonActive : ''}`}
              onClick={() => setRoute(item)}
              aria-current={active ? 'page' : undefined}
            >
              <span className={styles.mobileNavLabel}>
                {t.nav[item]}
                {item === 'exam' && hasActiveExam && <span className={styles.liveDot} aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
