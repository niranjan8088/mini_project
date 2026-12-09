import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';

import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import DashboardPage from './pages/DashboardPage';
import ScannerPage from './pages/ScannerPage';
import HistoryPage from './pages/HistoryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ModelsPage from './pages/ModelsPage';
import SimulatorPage from './pages/SimulatorPage';
import AboutPage from './pages/AboutPage';
import ComparePage from './pages/ComparePage';
import CasesPage from './pages/CasesPage';
import InvestigationPage from './pages/InvestigationPage';
import SettingsPage from './pages/SettingsPage';
import ResearchLabPage from './pages/ResearchLabPage';

import CommandPalette from './components/nexus/CommandPalette';
import GlobalSearch from './components/nexus/GlobalSearch';
import GlobalAiAssistant from './components/nexus/GlobalAiAssistant';
import PhishGuardIntro from './components/intro/PhishGuardIntro';

function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [replayIntroCount, setReplayIntroCount] = useState(0);

  const { prefs } = usePreferences();
  const collapsed = !!prefs.sidebarCollapsed;

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const closeSidebarMobile = () => {
    setSidebarOpen(false);
  };

  useEffect(() => {
    const handleOpenCmd = () => setCmdPaletteOpen(true);
    const handleReplayIntro = () => setReplayIntroCount((c) => c + 1);
    window.addEventListener('open-command-palette', handleOpenCmd);
    window.addEventListener('replay-phishguard-intro', handleReplayIntro);
    return () => {
      window.removeEventListener('open-command-palette', handleOpenCmd);
      window.removeEventListener('replay-phishguard-intro', handleReplayIntro);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  return (
    <div className={`app-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onCloseMobile={closeSidebarMobile} />

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeSidebarMobile}
          aria-hidden="true"
        />
      )}

      {/* Main Content Area with Header Shell */}
      <div className="main-wrapper">
        <Header
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
          onOpenCommandPalette={() => setCmdPaletteOpen(true)}
          onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
        />

        <main className="main-content">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/scan" element={<ScannerPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/cases/:caseId" element={<InvestigationPage />} />
            <Route path="/investigate/:caseId" element={<InvestigationPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/models" element={<ModelsPage />} />
            <Route path="/research-lab" element={<ResearchLabPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </main>
      </div>

      {/* Global Command Palette, Search, AI Q&A & Boot Sequence */}
      <CommandPalette isOpen={cmdPaletteOpen} onClose={() => setCmdPaletteOpen(false)} />
      <GlobalSearch isOpen={globalSearchOpen} onClose={() => setGlobalSearchOpen(false)} />
      <GlobalAiAssistant />
      <PhishGuardIntro key={replayIntroCount} forceShow={replayIntroCount > 0} />
    </div>
  );
}

function App() {
  return (
    <PreferencesProvider>
      <MainLayout />
    </PreferencesProvider>
  );
}

export default App;
