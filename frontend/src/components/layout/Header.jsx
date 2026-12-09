import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  HiMenu, HiX, HiShieldCheck, HiSearch, HiTerminal, HiSparkles,
  HiChevronDown, HiCube, HiClock, HiBriefcase, HiChartSquareBar,
  HiBeaker, HiLightningBolt, HiCog, HiInformationCircle
} from 'react-icons/hi';
import { getHealth } from '../../services/api';
import { usePreferences, THEMES_LIST } from '../../context/PreferencesContext';

const ROUTE_TITLES = {
  '/': { title: 'AI Threat Operations Center', category: 'SOC Overview', icon: <HiShieldCheck /> },
  '/scan': { title: 'Threat Scanner & Explainable AI', category: 'Deep URL Forensics', icon: <HiSearch /> },
  '/history': { title: 'Scan History & Forensic Logs', category: 'Audit Trail', icon: <HiClock /> },
  '/cases': { title: 'Active Threat Investigation Cases', category: 'Incident Response', icon: <HiBriefcase /> },
  '/analytics': { title: 'Threat Intelligence Analytics', category: 'Risk Metrics', icon: <HiChartSquareBar /> },
  '/models': { title: 'Machine Learning Model Lab', category: 'Ensemble Performance', icon: <HiCube /> },
  '/research-lab': { title: 'Zero-Network Research Lab', category: 'Offline Tools', icon: <HiBeaker /> },
  '/simulator': { title: 'Threat Feature Simulator', category: 'What-If Playground', icon: <HiLightningBolt /> },
  '/settings': { title: 'Workspace Settings & Preferences', category: 'Configuration', icon: <HiCog /> },
  '/about': { title: 'Architecture & Verification', category: 'PhishGuard Nexus', icon: <HiInformationCircle /> },
};

export default function Header({ onToggleSidebar, sidebarOpen, onOpenCommandPalette, onOpenGlobalSearch }) {
  const [health, setHealth] = useState({ status: 'checking', models_loaded: false });
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const { prefs, updatePref } = usePreferences();
  const location = useLocation();

  const currentRouteMeta = ROUTE_TITLES[location.pathname] || {
    title: location.pathname.startsWith('/cases/') ? 'Case Investigation Dossier' : 'PhishGuard Nexus',
    category: 'Security Operations',
    icon: <HiShieldCheck />
  };

  useEffect(() => {
    checkSystemStatus();
    const interval = setInterval(checkSystemStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkSystemStatus = async () => {
    const data = await getHealth();
    setHealth(data);
  };

  const isOnline = health.status === 'healthy' && health.models_loaded;
  const isChecking = health.status === 'checking';
  const currentTheme = THEMES_LIST.find((t) => t.id === prefs.theme) || THEMES_LIST[0];

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          className="mobile-toggle-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <HiX /> : <HiMenu />}
        </button>

        {/* Dynamic Contextual Breadcrumb */}
        <div className="header-breadcrumb">
          <div className="breadcrumb-icon">
            {currentRouteMeta.icon}
          </div>
          <div className="breadcrumb-text-group">
            <div className="breadcrumb-category">
              {currentRouteMeta.category}
            </div>
            <div className="breadcrumb-title">
              {currentRouteMeta.title}
            </div>
          </div>
        </div>
      </div>

      <div className="header-right">
        {/* Global Search / Command Palette Trigger */}
        <button
          className="header-search-pill"
          onClick={onOpenCommandPalette}
          title="Search or execute commands (Ctrl+K)"
          aria-label="Open Command Palette"
        >
          <HiSearch className="search-pill-icon" />
          <span className="search-pill-label">Search or command...</span>
          <kbd className="search-pill-kbd font-mono">
            Ctrl+K
          </kbd>
        </button>

        {/* Theme Selector Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            className="header-theme-btn"
            onClick={() => setThemeDropdownOpen((prev) => !prev)}
            aria-label="Select Theme"
          >
            <span
              className="theme-swatch-dot"
              style={{
                background: currentTheme.color,
                boxShadow: `0 0 6px ${currentTheme.color}`
              }}
            />
            <span className="theme-selector-label">{currentTheme.name}</span>
            <HiChevronDown className="theme-selector-chevron" />
          </button>

          {themeDropdownOpen && (
            <>
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                onClick={() => setThemeDropdownOpen(false)}
              />
              <div
                className="theme-dropdown-menu"
              >
                <div style={{ padding: '6px 8px', fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '800' }}>
                  Select Theme
                </div>
                {THEMES_LIST.map((thm) => (
                  <button
                    key={thm.id}
                    onClick={() => {
                      updatePref('theme', thm.id);
                      setThemeDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      background: prefs.theme === thm.id ? 'var(--bg-elevated)' : 'transparent',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      color: prefs.theme === thm.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontSize: '12px',
                      fontWeight: prefs.theme === thm.id ? '700' : '500',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: thm.color,
                        boxShadow: prefs.theme === thm.id ? `0 0 6px ${thm.color}` : 'none'
                      }}
                    />
                    <span>{thm.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Real Backend / AI Status Indicator (No fake indicator!) */}
        <div
          className="header-ai-status"
          style={{
            background: isOnline ? 'rgba(34, 197, 94, 0.1)' : isChecking ? 'rgba(245, 158, 11, 0.1)' : 'rgba(244, 63, 94, 0.1)',
            borderColor: isOnline ? 'rgba(34, 197, 94, 0.25)' : isChecking ? 'rgba(245, 158, 11, 0.25)' : 'rgba(244, 63, 94, 0.25)',
            color: isOnline ? 'var(--accent-green)' : isChecking ? 'var(--accent-yellow)' : 'var(--accent-red)'
          }}
          title={isOnline ? "FastAPI Backend is running and ML models are loaded" : "Backend is offline or models not loaded"}
        >
          <span
            className="ai-status-dot"
            style={{
              background: isOnline ? 'var(--accent-green)' : isChecking ? 'var(--accent-yellow)' : 'var(--accent-red)',
              boxShadow: isOnline ? '0 0 8px var(--accent-green)' : 'none'
            }}
          />
          <span className="ai-status-label">{isOnline ? 'AI ONLINE' : isChecking ? 'CONNECTING...' : 'OFFLINE'}</span>
        </div>
      </div>
    </header>
  );
}
