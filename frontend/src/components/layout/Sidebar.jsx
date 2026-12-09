import { NavLink } from 'react-router-dom';
import {
  HiShieldCheck as ShieldIcon,
  HiSearch as SearchIcon,
  HiClock as ClockIcon,
  HiChartBar as ChartIcon,
  HiCube as CubeIcon,
  HiLightningBolt as BoltIcon,
  HiInformationCircle as InfoIcon,
  HiChartSquareBar as AnalyticsIcon,
  HiBriefcase as CasesIcon,
  HiCog as SettingsIcon,
  HiBeaker as BeakerIcon,
  HiChevronLeft,
  HiChevronRight,
  HiX
} from 'react-icons/hi';
import { usePreferences } from '../../context/PreferencesContext';

const NAV_ITEMS = [
  { path: '/', icon: <ChartIcon />, label: 'Dashboard' },
  { path: '/scan', icon: <SearchIcon />, label: 'Scanner', badge: 'XAI' },
  { path: '/history', icon: <ClockIcon />, label: 'Scan History' },
  { path: '/cases', icon: <CasesIcon />, label: 'Threat Cases' },
  { path: '/analytics', icon: <AnalyticsIcon />, label: 'Threat Analytics' },
  { path: '/models', icon: <CubeIcon />, label: 'AI Model Lab' },
  { path: '/research-lab', icon: <BeakerIcon />, label: 'Research Lab' },
  { path: '/simulator', icon: <BoltIcon />, label: 'Threat Simulator' },
  { path: '/settings', icon: <SettingsIcon />, label: 'Settings' },
  { path: '/about', icon: <InfoIcon />, label: 'About PhishGuard' },
];

export default function Sidebar({ isOpen, onCloseMobile }) {
  const { prefs, updatePref } = usePreferences();
  const collapsed = !!prefs.sidebarCollapsed;

  const toggleCollapse = () => {
    updatePref('sidebarCollapsed', !collapsed);
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open-mobile' : ''} ${collapsed ? 'collapsed' : ''}`}>
      {/* Brand Header */}
      <div className="sidebar-logo">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="logo-icon">
            <ShieldIcon style={{ color: '#FFFFFF', fontSize: '22px' }} />
          </div>
          {!collapsed && (
            <div className="logo-text-wrapper">
              <span className="logo-text">PhishGuard</span>
              <span className="logo-subtext">NEXUS SOC</span>
            </div>
          )}
        </div>
        {isOpen && (
          <button
            className="sidebar-mobile-close"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <HiX />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onCloseMobile}
            title={collapsed ? item.label : undefined}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && (
              <span className="nav-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '9px',
                      fontWeight: '800',
                      background: 'var(--gradient-primary)',
                      color: '#000000',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      letterSpacing: '0.04em'
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Collapse Toggle & Subtle Version */}
      <div className="sidebar-footer">
        <button
          onClick={toggleCollapse}
          className="nav-item"
          style={{
            marginBottom: '8px',
            border: '1px solid var(--border-color)',
            justifyContent: 'center',
            padding: '8px'
          }}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          <span className="nav-icon" style={{ fontSize: '18px' }}>
            {collapsed ? <HiChevronRight /> : <HiChevronLeft />}
          </span>
          {!collapsed && (
            <span className="nav-label" style={{ fontSize: '12px' }}>
              Collapse Rail
            </span>
          )}
        </button>

        {!collapsed && (
          <div className="version-tag" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
            <span className="version-title">PHISHGUARD v1.0</span>
            <span className="version-desc">Autonomous SOC Platform</span>
          </div>
        )}
      </div>
    </aside>
  );
}
