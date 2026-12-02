import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header/Header';
import { SettingsDialog } from './components/SettingsDialog/SettingsDialog';
import { HomeView } from './views/HomeView/HomeView';
import { QuestionBankView } from './views/QuestionBankView/QuestionBankView';
import { ExamView } from './views/ExamView/ExamView';
import { GuideView } from './views/GuideView/GuideView';
import styles from './App.module.scss';

function AppShell() {
  const { route } = useApp();

  return (
    <div className={styles.shell}>
      <Header />
      <main className={styles.main}>
        {route === 'home' && <HomeView />}
        {route === 'bank' && <QuestionBankView />}
        {route === 'exam' && <ExamView />}
        {route === 'guide' && <GuideView />}
      </main>
      <SettingsDialog />
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
