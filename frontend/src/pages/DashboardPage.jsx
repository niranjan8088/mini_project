import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  HiShieldCheck, HiShieldExclamation, HiExclamation, HiSearch, HiClock,
  HiArrowRight, HiBriefcase, HiChip, HiLightningBolt, HiExternalLink,
  HiFilter, HiRefresh, HiCheckCircle
} from 'react-icons/hi';
import { getAnalytics, getCases, getCaseStats } from '../services/api';
import { usePreferences } from '../context/PreferencesContext';

const EXAMPLE_TARGETS = [
  { label: 'Legitimate Domain (Google)', url: 'https://google.com', note: 'Safe baseline' },
  { label: 'Brand Typosquatting (PayPal)', url: 'http://paypa1-secure-login.tk/verification', note: 'Homoglyph spoof' },
  { label: 'Direct IP Evasion', url: 'http://192.168.1.100/login/verify.html', note: 'Numeric host' },
  { label: 'Subdomain Mimicry', url: 'http://login.amazon.security-update.xyz/signin', note: 'Deep hierarchy' },
];

export default function DashboardPage() {
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [casesData, setCasesData] = useState(null);
  const [caseStats, setCaseStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const { prefs } = usePreferences();
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, casesRes, statsRes] = await Promise.all([
        getAnalytics().catch(() => null),
        getCases({ limit: 6 }).catch(() => ({ cases: [], total: 0 })),
        getCaseStats().catch(() => null),
      ]);
      setAnalytics(analyticsRes);
      setCasesData(casesRes);
      setCaseStats(statsRes);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = (e) => {
    if (e) e.preventDefault();
    const clean = url.trim();
    if (!clean) {
      setUrlError('Please enter a website URL before analyzing.');
      return;
    }
    setUrlError('');
    navigate('/scan', { state: { autoScanUrl: clean } });
  };

  const handleSelectExample = (targetUrl) => {
    setUrl(targetUrl);
    setUrlError('');
  };

  const casesList = casesData?.cases || [];
  const totalCases = caseStats?.total ?? casesData?.total ?? 0;
  const openCasesCount = caseStats?.open_cases ?? casesList.filter(c => c.status === 'NEW' || c.status === 'INVESTIGATING').length;
  const criticalCasesCount = caseStats?.high_risk_queue ?? casesList.filter(c => c.severity === 'CRITICAL' || c.severity === 'HIGH').length;

  // Real Threat Level Indicator
  const computeThreatLevel = () => {
    if (!analytics || analytics.total_scans === 0) {
      return { level: 'NO ACTIVE THREATS', color: 'var(--accent-green)', bg: 'rgba(34, 197, 94, 0.1)' };
    }
    const ratio = analytics.phishing_count / Math.max(1, analytics.total_scans);
    if (criticalCasesCount > 2 || ratio > 0.4) {
      return { level: 'CRITICAL THREAT LEVEL', color: 'var(--accent-red)', bg: 'rgba(244, 63, 94, 0.1)' };
    }
    if (criticalCasesCount > 0 || ratio > 0.2) {
      return { level: 'ELEVATED RISK', color: 'var(--accent-orange)', bg: 'rgba(249, 115, 22, 0.1)' };
    }
    if (analytics.suspicious_count > 0 || ratio > 0.1) {
      return { level: 'GUARDED', color: 'var(--accent-yellow)', bg: 'rgba(245, 158, 11, 0.1)' };
    }
    return { level: 'NORMAL MONITORING', color: 'var(--accent-green)', bg: 'rgba(34, 197, 94, 0.1)' };
  };

  const threatLevel = computeThreatLevel();

  // Pie chart data
  const pieData = analytics ? [
    { name: 'Safe', value: analytics.safe_count, color: 'var(--risk-low)' },
    { name: 'Suspicious', value: analytics.suspicious_count, color: 'var(--risk-medium)' },
    { name: 'Phishing', value: analytics.phishing_count, color: 'var(--risk-critical)' },
  ].filter(d => d.value > 0) : [];

  // Bar chart data for risk score ranges
  const riskDistData = analytics?.risk_distribution
    ? Object.entries(analytics.risk_distribution).map(([range, count]) => ({
        range: `${range}`,
        count,
      }))
    : [];

  return (
    <div style={{ width: '100%' }}>
      {/* ─── 1. SOC Control Center Hero & Unified Scan Bar ─── */}
      <motion.div
        className="dashboard-hero"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="hero-columns">
          {/* Main Content Column */}
          <div className="hero-content-col">
            <div className="hero-badge-row">
              <span className="hero-pill-tag">PHISHGUARD NEXUS</span>
              <span className="hero-pill-sep">•</span>
              <span className="hero-pill-subtitle">AUTONOMOUS THREAT INTELLIGENCE</span>
            </div>

            <h1 className="hero-title">
              AI Threat Operations Center
            </h1>
            <p className="hero-description">
              Real-time URL phishing detection powered by 4 Phase-2-verified machine learning models, zero-network security isolation, and explainable AI telemetry.
            </p>

            {/* Scan Input Form */}
            <form onSubmit={handleAnalyze} className="hero-scan-form">
              <div className="hero-input-group">
                <div className="hero-input-wrapper">
                  <input
                    id="dashboard-url-input"
                    type="text"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (urlError) setUrlError('');
                    }}
                    placeholder="Enter or paste a website URL (e.g., https://example.com)..."
                    className={`hero-url-input ${urlError ? 'has-error' : ''}`}
                  />
                  {urlError && (
                    <div className="hero-input-error">
                      {urlError}
                    </div>
                  )}
                </div>

                <button
                  id="dashboard-scan-button"
                  type="submit"
                  className="btn btn-primary hero-scan-button"
                >
                  <HiSearch style={{ fontSize: '16px', flexShrink: 0 }} />
                  <span>Analyze URL</span>
                </button>
              </div>

              {/* Clearly Labeled Examples (Populate Only, No Auto-Scan!) */}
              <div className="hero-examples-row">
                <span className="hero-examples-label">
                  Example targets (click to fill):
                </span>
                <div className="hero-examples-chips">
                  {EXAMPLE_TARGETS.map((target, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectExample(target.url)}
                      className="hero-example-chip"
                      title={target.note}
                    >
                      {target.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* Meaningful Real Threat Telemetry Column */}
          <div className="hero-telemetry-col">
            <div className="hero-telemetry-card">
              <div className="telemetry-card-header">
                <span className="telemetry-card-title">SOC THREAT STATUS</span>
                <div
                  className="telemetry-status-badge"
                  style={{
                    background: threatLevel.bg,
                    borderColor: `${threatLevel.color}40`,
                    color: threatLevel.color
                  }}
                >
                  <span className="telemetry-status-dot" style={{ background: threatLevel.color }} />
                  <span>{threatLevel.level}</span>
                </div>
              </div>

              <div className="telemetry-metrics-list">
                <div className="telemetry-metric-item">
                  <span className="telemetry-metric-name">Verified Models:</span>
                  <span className="telemetry-metric-val font-mono">4 (RF · GB · DT · LR)</span>
                </div>
                <div className="telemetry-metric-item">
                  <span className="telemetry-metric-name">Phishing Detection Rate:</span>
                  <span className="telemetry-metric-val font-mono" style={{ color: 'var(--accent-red)' }}>
                    {analytics?.total_scans ? `${((analytics.phishing_count / analytics.total_scans) * 100).toFixed(1)}%` : '0.0%'}
                  </span>
                </div>
                <div className="telemetry-metric-item">
                  <span className="telemetry-metric-name">Active Case Queue:</span>
                  <span className="telemetry-metric-val font-mono" style={{ color: openCasesCount > 0 ? 'var(--accent-yellow)' : 'var(--accent-green)' }}>
                    {openCasesCount} Pending
                  </span>
                </div>
                <div className="telemetry-metric-item">
                  <span className="telemetry-metric-name">Analysis Engine:</span>
                  <span className="telemetry-metric-val font-mono" style={{ color: 'var(--accent-cyan)' }}>
                    22 Lexical Features (Offline)
                  </span>
                </div>
              </div>

              <div className="telemetry-card-footer">
                <button
                  type="button"
                  className="btn btn-outline telemetry-action-btn"
                  onClick={() => navigate('/cases')}
                >
                  <HiBriefcase /> View Investigation Cases
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ─── 2. Responsive 4-Column KPI Grid ─── */}
      <div className="stats-grid">
        {/* KPI 1: Total Scans */}
        <div className="stat-card cyan">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="stat-label">Total URLs Analyzed</div>
              <div className="stat-value">{loading ? '...' : analytics?.total_scans ?? 0}</div>
            </div>
            <div style={{ padding: '8px', borderRadius: 'var(--radius-sm)', background: 'rgba(6, 182, 212, 0.1)', color: 'var(--accent-cyan)' }}>
              <HiSearch style={{ fontSize: '20px' }} />
            </div>
          </div>
          <div className="stat-change" style={{ color: 'var(--text-secondary)' }}>
            Database verified records
          </div>
        </div>

        {/* KPI 2: Phishing Threats Flagged */}
        <div className="stat-card red">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="stat-label">Phishing Flagged</div>
              <div className="stat-value" style={{ color: 'var(--accent-red)' }}>
                {loading ? '...' : analytics?.phishing_count ?? 0}
              </div>
            </div>
            <div style={{ padding: '8px', borderRadius: 'var(--radius-sm)', background: 'rgba(244, 63, 94, 0.1)', color: 'var(--accent-red)' }}>
              <HiShieldExclamation style={{ fontSize: '20px' }} />
            </div>
          </div>
          <div className="stat-change" style={{ color: 'var(--accent-red)' }}>
            {analytics?.total_scans ? `${((analytics.phishing_count / analytics.total_scans) * 100).toFixed(1)}% detection rate` : 'High confidence detections'}
          </div>
        </div>

        {/* KPI 3: Safe Baseline Predictions */}
        <div className="stat-card green">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="stat-label">Clean / Legitimate</div>
              <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
                {loading ? '...' : analytics?.safe_count ?? 0}
              </div>
            </div>
            <div style={{ padding: '8px', borderRadius: 'var(--radius-sm)', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--accent-green)' }}>
              <HiShieldCheck style={{ fontSize: '20px' }} />
            </div>
          </div>
          <div className="stat-change" style={{ color: 'var(--accent-green)' }}>
            {analytics?.total_scans ? `${((analytics.safe_count / analytics.total_scans) * 100).toFixed(1)}% verified benign` : 'Low-risk targets'}
          </div>
        </div>

        {/* KPI 4: Active Threat Cases */}
        <div className="stat-card purple">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="stat-label">SOC Investigation Cases</div>
              <div className="stat-value" style={{ color: 'var(--accent-primary)' }}>
                {loading ? '...' : totalCases}
              </div>
            </div>
            <div style={{ padding: '8px', borderRadius: 'var(--radius-sm)', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--accent-primary)' }}>
              <HiBriefcase style={{ fontSize: '20px' }} />
            </div>
          </div>
          <div className="stat-change" style={{ color: 'var(--text-secondary)' }}>
            Active: <strong style={{ color: 'var(--accent-yellow)' }}>{openCasesCount}</strong> | Critical: <strong style={{ color: 'var(--accent-red)' }}>{criticalCasesCount}</strong>
          </div>
        </div>
      </div>

      {/* ─── 3. Analytics Charts Grid ─── */}
      <div className="dashboard-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px', marginBottom: '24px' }}>
        {/* Risk Distribution Donut */}
        <div className="card" style={{ background: 'var(--bg-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                Verdict Classification Distribution
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                Ensemble predictions across all historical records
              </p>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>
              {analytics?.total_scans ?? 0} Total
            </span>
          </div>

          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  dataKey="value"
                  paddingAngle={4}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              No classification data recorded yet.
            </div>
          )}
        </div>

        {/* Risk Score Breakdown Bar Chart */}
        <div className="card" style={{ background: 'var(--bg-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
                Risk Score Distribution (/100)
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                Calibrated probability quintiles
              </p>
            </div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700' }}>
              5 Tiers
            </span>
          </div>

          {riskDistData.some(d => d.count > 0) ? (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={riskDistData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="range" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} allowDecimals={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    color: 'var(--text-primary)',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              No risk score data recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* ─── 4. Recent Scan Activity & Threat Cases Grid ─── */}
      <div className="dashboard-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: '20px', marginBottom: '24px' }}>
        {/* Recent Scan Activity Table */}
        <div className="card" style={{ background: 'var(--bg-card)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HiClock style={{ color: 'var(--accent-cyan)' }} /> Recent Scan Telemetry
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                Latest inspected targets from database
              </p>
            </div>
            <button
              className="btn btn-outline"
              style={{ fontSize: '11px', padding: '4px 10px' }}
              onClick={() => navigate('/history')}
            >
              View Full History <HiArrowRight />
            </button>
          </div>

          {analytics?.recent_scans && analytics.recent_scans.length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table className="history-table" style={{ width: '100%', fontSize: '12px' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '8px 10px' }}>Target URL</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px' }}>Verdict</th>
                    <th style={{ textAlign: 'left', padding: '8px 10px' }}>Risk Score</th>
                    <th style={{ textAlign: 'right', padding: '8px 10px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.recent_scans.slice(0, 5).map((scan) => {
                    const isPhish = scan.verdict === 'Phishing';
                    const isSusp = scan.verdict === 'Suspicious';
                    const verdictColor = isPhish ? 'var(--risk-critical)' : isSusp ? 'var(--risk-medium)' : 'var(--risk-low)';

                    return (
                      <tr key={scan.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '8px 10px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={scan.url}>
                          <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{scan.url}</span>
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '2px 7px',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '10px',
                              fontWeight: '800',
                              background: `${verdictColor}15`,
                              color: verdictColor,
                              border: `1px solid ${verdictColor}35`
                            }}
                          >
                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: verdictColor }} />
                            <span>{scan.verdict?.toUpperCase()}</span>
                          </span>
                        </td>
                        <td style={{ padding: '8px 10px' }}>
                          <span className="font-mono" style={{ fontWeight: '700', color: verdictColor }}>
                            {scan.risk_score}/100
                          </span>
                        </td>
                        <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                          <button
                            onClick={() => navigate('/scan', { state: { autoScanUrl: scan.url } })}
                            style={{
                              background: 'var(--bg-elevated)',
                              border: '1px solid var(--border-color)',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--text-secondary)',
                              padding: '2px 8px',
                              fontSize: '11px',
                              cursor: 'pointer'
                            }}
                            title="Re-analyze or view full report"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              No recent scans available. Submit a URL above to generate telemetry.
            </div>
          )}
        </div>

        {/* Open Threat Cases Queue */}
        <div className="card" style={{ background: 'var(--bg-card)', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <HiBriefcase style={{ color: 'var(--accent-primary)' }} /> Threat Investigation Cases
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                Active analyst investigation cases
              </p>
            </div>
            <button
              className="btn btn-outline"
              style={{ fontSize: '11px', padding: '4px 10px' }}
              onClick={() => navigate('/cases')}
            >
              Cases Board ({totalCases}) <HiArrowRight />
            </button>
          </div>

          {casesList.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {casesList.slice(0, 4).map((c) => {
                const isCrit = c.severity === 'CRITICAL' || c.severity === 'HIGH';
                const badgeColor = isCrit ? 'var(--risk-critical)' : 'var(--risk-medium)';

                return (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/cases/${c.id}`)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'var(--bg-elevated)',
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'border-color 0.2s ease'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span className="font-mono" style={{ fontSize: '11px', fontWeight: '800', color: 'var(--accent-primary)' }}>
                        #{c.case_number}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 'min(240px, 40vw)' }} title={c.url}>
                        {c.url}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: '800',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          background: `${badgeColor}15`,
                          color: badgeColor,
                          border: `1px solid ${badgeColor}40`
                        }}
                      >
                        {c.severity || c.verdict}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          color: 'var(--text-muted)',
                          background: 'var(--bg-card)',
                          padding: '2px 6px',
                          borderRadius: '3px',
                          border: '1px solid var(--border-color)'
                        }}
                      >
                        {c.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
              No threat investigation cases recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
