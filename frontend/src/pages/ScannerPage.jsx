import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiSearch, HiShieldCheck, HiShieldExclamation, HiExclamation,
  HiDownload, HiRefresh, HiClock, HiChevronDown, HiChevronUp,
  HiScale, HiInformationCircle, HiBriefcase, HiSparkles, HiLightningBolt
} from 'react-icons/hi';
import { scanURL, createCase } from '../services/api';
import { generateDynamicRecommendations } from '../services/threatIntelligence';

import ThreatProfileRadar from '../components/threat/ThreatProfileRadar';
import UrlDnaVisualizer from '../components/threat/UrlDnaVisualizer';
import ScanTimeline from '../components/threat/ScanTimeline';
import SecurityEducationPanel from '../components/threat/SecurityEducationPanel';

// Phase 13 — Intelligence Fusion Components
import ThreatEvidenceSummary from '../components/fusion/ThreatEvidenceSummary';
import IntelligenceScorecard from '../components/fusion/IntelligenceScorecard';
import ThreatReasoningGraph from '../components/fusion/ThreatReasoningGraph';
import AttackIndicators from '../components/fusion/AttackIndicators';
import ModelEvidencePanel from '../components/fusion/ModelEvidencePanel';
import AnalystDecisionAssistant from '../components/fusion/AnalystDecisionAssistant';
import MissingEvidencePanel from '../components/fusion/MissingEvidencePanel';

// Advanced Explainable AI (XAI) Suite
import {
  XaiWaterfallExplainer,
  XaiExecutiveBriefing,
  XaiTyposquatDetector,
  XaiCopilotModal,
  ModelConsensusMatrix,
  XaiUrlPlayground
} from '../components/xai';

// Advanced AI Website Explainer & Human-Friendly XAI Suite
import AiWebsiteExplainer from '../components/explainer/AiWebsiteExplainer';

const PRESET_QUICK_URLS = [
  { label: 'Google (Clean)', url: 'https://google.com', type: 'safe' },
  { label: 'PayPal Spoof (Typosquat)', url: 'http://paypa1-secure-login.tk/verification', type: 'phishing' },
  { label: 'IP Host Evasion', url: 'http://192.168.1.100/login/verify.html', type: 'phishing' },
  { label: 'Amazon Subdomain Abuse', url: 'http://login.amazon.security-update.xyz/signin', type: 'phishing' },
];

const SCAN_SEQUENCE = [
  { label: 'URL RECEIVED', icon: '📥' },
  { label: 'VALIDATED', icon: '🔍' },
  { label: 'FEATURES EXTRACTED', icon: '⚡' },
  { label: 'MODEL EVALUATED', icon: '🤖' },
  { label: 'RISK CALCULATED', icon: '⚖️' },
  { label: 'EXPLANATION GENERATED', icon: '🧠' },
];

export default function ScannerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [report, setReport] = useState(location.state?.report || null);
  const [error, setError] = useState(null);
  const [showTechnicalFeatures, setShowTechnicalFeatures] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);

  useEffect(() => {
    if (location.state?.autoScanUrl) {
      const autoUrl = location.state.autoScanUrl;
      setUrl(autoUrl);
      executeScan(autoUrl);
    } else if (location.state?.report) {
      setReport(location.state.report);
    }
  }, [location.state]);

  const executeScan = async (targetUrl) => {
    const inputUrl = targetUrl || url;
    if (!inputUrl.trim()) {
      setError('Please enter a website URL');
      return;
    }

    setError(null);
    setScanning(true);
    setReport(null);
    setCurrentStep(0);

    const stepInterval = setInterval(() => {
      setCurrentStep((prev) => (prev < SCAN_SEQUENCE.length - 1 ? prev + 1 : prev));
    }, 350);

    try {
      const result = await scanURL(inputUrl.trim());
      clearInterval(stepInterval);
      setCurrentStep(SCAN_SEQUENCE.length);
      setTimeout(() => {
        setReport(result);
        setScanning(false);
      }, 250);
    } catch (err) {
      clearInterval(stepInterval);
      const detail = err.response?.data?.detail || err.message || 'Analysis unavailable. Make sure backend is running.';
      setError(detail);
      setScanning(false);
    }
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const dataStr = JSON.stringify(report, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `phishguard-scan-${report.id || 'report'}.json`;
    link.click();
    URL.revokeObjectURL(blobUrl);
  };

  const handleStartInvestigation = async () => {
    if (!report) return;
    try {
      const caseData = await createCase({
        url: report.url,
        verdict: report.verdict,
        risk_score: report.risk_score,
        severity: report.risk_level || (report.risk_score <= 30 ? 'LOW' : report.risk_score <= 70 ? 'MEDIUM' : 'CRITICAL'),
        scan_id: report.id,
        status: 'NEW',
        analyst_notes: `Investigation initiated from Scanner result #${report.id}.`,
        evidence_summary: report.features,
      });
      navigate(`/cases/${caseData.id}`);
    } catch (err) {
      console.error('Failed to create investigation case:', err);
      alert('Could not start investigation case.');
    }
  };

  const categorizeFeatures = (features) => {
    if (!features) return {};
    const categories = {
      'URL Structure': ['url_length', 'domain_length', 'path_length', 'subdomain_count', 'url_depth', 'query_param_count'],
      'Security & Protocol': ['has_https', 'has_ip_address', 'has_port', 'is_shortened', 'has_ssl_in_domain', 'has_punycode'],
      'Suspicious Indicators': ['has_suspicious_tld', 'has_suspicious_keywords', 'has_at_symbol', 'has_hyphen_in_domain', 'double_slash_redirect', 'url_entropy'],
      'Lexical Ratios': ['digit_ratio', 'letter_ratio', 'special_char_ratio', 'num_digits_in_domain']
    };
    const categorized = {};
    Object.entries(categories).forEach(([catName, keys]) => {
      categorized[catName] = keys.map(key => ({
        key,
        value: features[key] !== undefined ? features[key] : 'N/A'
      }));
    });
    return categorized;
  };

  const dynamicRecommendations = report ? generateDynamicRecommendations(report.features, report.verdict, report.risk_score) : [];

  return (
    <div style={{ width: '100%', maxWidth: '1440px', margin: '0 auto' }}>
      <div className="scanner-hero">
        <h1 className="page-title" style={{ fontSize: '30px', marginBottom: '8px' }}>
          Analyze a Website
        </h1>
        <p className="page-subtitle">
          Submit any website URL for real-time machine learning analysis & explainable threat inspection
        </p>
      </div>

      <div className="scanner-container">
        <div className="url-input-wrapper">
          <div className="url-input-group">
            <input
              id="scanner-url-input"
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter URL to analyze (e.g. https://example.com)..."
              onKeyDown={(e) => e.key === 'Enter' && executeScan()}
              disabled={scanning}
            />
            <button
              id="scanner-scan-button"
              className={`scan-button ${scanning ? 'scanning' : ''}`}
              onClick={() => executeScan()}
              disabled={scanning}
            >
              {scanning ? (
                <>
                  <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
                  Analyzing...
                </>
              ) : (
                <>
                  <HiSearch /> ANALYZE WEBSITE
                </>
              )}
            </button>
          </div>

          {/* Quick Preset Test Targets (Populates input only, no auto-scan!) */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '600' }}>
              <HiLightningBolt style={{ color: 'var(--accent-yellow)' }} /> Example targets (click to fill):
            </span>
            {PRESET_QUICK_URLS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setUrl(preset.url)}
                disabled={scanning}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: preset.type === 'safe' ? 'var(--accent-green)' : 'var(--accent-red)',
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>{preset.type === 'safe' ? '✓' : '⚠️'}</span>
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Visual Scanning Sequence */}
        <AnimatePresence>
          {scanning && (
            <motion.div
              className="scan-progress"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${((currentStep + 1) / SCAN_SEQUENCE.length) * 100}%` }}
                />
              </div>
              <div className="progress-steps" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                {SCAN_SEQUENCE.map((seq, i) => (
                  <div
                    key={i}
                    className={`progress-step ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}`}
                    style={{
                      padding: '8px 12px',
                      background: i === currentStep ? 'rgba(6, 182, 212, 0.1)' : 'var(--bg-card)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)'
                    }}
                  >
                    <span className="step-icon">{i < currentStep ? '✓' : seq.icon}</span>
                    <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '0.04em' }}>{seq.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <motion.div
            className="disclaimer-banner alert-banner"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ marginBottom: '24px' }}
          >
            <HiExclamation className="disclaimer-icon" style={{ color: 'var(--accent-red)' }} />
            <div>
              <strong className="disclaimer-title">⚠️ ANALYSIS UNAVAILABLE</strong>
              <p className="disclaimer-text">
                PhishGuard could not complete the analysis. Details: <span className="font-mono">{error}</span>
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Security Report & Advanced Threat Intelligence */}
      <AnimatePresence>
        {report && (
          <motion.div
            className="report-container"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Header Verdict Card */}
            <div className={`report-header ${report.verdict?.toLowerCase()}`}>
              <div className="verdict-section">
                <div className={`verdict-icon ${report.verdict?.toLowerCase()}`}>
                  {report.verdict === 'Phishing' ? <HiShieldExclamation /> :
                   report.verdict === 'Suspicious' ? <HiExclamation /> : <HiShieldCheck />}
                </div>

                <div className="verdict-text">
                  <div className="verdict-level-pill" style={{
                    fontSize: '11px',
                    fontWeight: '800',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: '4px',
                    color: report.verdict === 'Phishing' ? 'var(--accent-red)' :
                           report.verdict === 'Suspicious' ? 'var(--accent-yellow)' : 'var(--accent-green)'
                  }}>
                    {report.risk_level ? `${report.risk_level} RISK LEVEL` : (report.verdict === 'Phishing' ? 'CRITICAL THREAT' : report.verdict === 'Suspicious' ? 'ELEVATED RISK' : 'LOW RISK')}
                  </div>
                  <h2 className={report.verdict?.toLowerCase()}>
                    {report.verdict === 'Phishing' ? 'PHISHING DETECTED' :
                     report.verdict === 'Suspicious' ? 'SUSPICIOUS INDICATORS DETECTED' :
                     'NO SIGNIFICANT PHISHING INDICATORS DETECTED'}
                  </h2>
                  <div className="verdict-url">{report.url}</div>
                </div>
              </div>

              {/* Risk Gauge */}
              <div className="risk-gauge">
                <div className="gauge-container" style={{ width: '130px', height: '70px', position: 'relative' }}>
                  <svg viewBox="0 0 120 70" style={{ width: '130px', height: '70px' }}>
                    <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="var(--bg-elevated)" strokeWidth="10" strokeLinecap="round" />
                    <path
                      d="M 10 60 A 50 50 0 0 1 110 60"
                      fill="none"
                      stroke={report.risk_score <= 20 ? 'var(--accent-green)' : report.risk_score <= 40 ? 'var(--accent-blue)' : report.risk_score <= 60 ? 'var(--accent-yellow)' : 'var(--accent-red)'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(report.risk_score / 100) * 157} 157`}
                      style={{ transition: 'stroke-dasharray 1.2s ease' }}
                    />
                  </svg>
                  <div style={{ position: 'absolute', bottom: '0', left: '50%', transform: 'translateX(-50%)', textAlign: 'center' }}>
                    <span className="gauge-score" style={{
                      color: report.risk_score <= 20 ? 'var(--accent-green)' : report.risk_score <= 40 ? 'var(--accent-blue)' : report.risk_score <= 60 ? 'var(--accent-yellow)' : 'var(--accent-red)'
                    }}>
                      {report.risk_score}
                    </span>
                  </div>
                </div>
                <div className="gauge-label">RISK SCORE (/100)</div>
              </div>
            </div>

            {/* Inconclusive / High-Uncertainty Advisory Banner */}
            {report.is_inconclusive && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  margin: '16px 0 8px 0',
                  padding: '14px 18px',
                  background: 'rgba(234, 179, 8, 0.1)',
                  border: '1px solid var(--accent-yellow)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                }}
              >
                <HiInformationCircle style={{ color: 'var(--accent-yellow)', fontSize: '22px', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ color: 'var(--accent-yellow)', fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                    ⚠️ INCONCLUSIVE SCAN RESULT — ELEVATED MODEL UNCERTAINTY
                  </strong>
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    {report.inconclusive_reason || 'The ensemble models exhibited elevated variance on this URL structure. While no critical exploit indicators were confirmed, manual verification or sandboxed evaluation is recommended.'}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Gemini AI Natural-Language Security Briefing (when available) */}
            {report.gemini_narrative && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                  margin: '16px 0 8px 0',
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.08), rgba(99, 102, 241, 0.08))',
                  border: '1px solid rgba(6, 182, 212, 0.3)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: '0 4px 20px rgba(6, 182, 212, 0.05)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <HiSparkles style={{ color: 'var(--accent-cyan)', fontSize: '18px' }} />
                  <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--accent-cyan)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    PhishGuard AI Security Briefing
                  </span>
                  <span style={{ fontSize: '10px', background: 'rgba(6, 182, 212, 0.2)', color: 'var(--accent-cyan)', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>
                    AI SYNTHESIZED
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6', fontStyle: 'italic' }}>
                  "{report.gemini_narrative}"
                </p>
              </motion.div>
            )}

            {/* Quick Action Ribbon with XAI Copilot trigger */}
            <div style={{
              display: 'flex',
              gap: '10px',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              margin: '16px 0 24px 0',
              padding: '12px 16px',
              background: 'var(--bg-card)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="status-dot animate-pulse" />
                <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  Analysis Complete: <strong style={{ color: 'var(--text-primary)' }}>{(report.confidence * 100).toFixed(1)}% Confidence</strong>
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  className="btn"
                  onClick={() => setCopilotOpen(true)}
                  style={{
                    background: 'var(--gradient-primary)',
                    color: '#000000',
                    fontWeight: '800',
                    fontSize: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-sm)',
                    boxShadow: '0 0 16px var(--accent-cyan-glow)'
                  }}
                >
                  <HiSparkles /> Ask PhishGuard AI Copilot
                </button>

                <button
                  className="btn btn-outline"
                  onClick={handleDownloadReport}
                  style={{ fontSize: '12px', padding: '8px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <HiDownload /> Export Dossier (JSON)
                </button>
              </div>
            </div>

            {/* 🌟 Advanced AI Website Explainer & Human-Friendly XAI Suite */}
            <AiWebsiteExplainer scanReport={report} />

            {/* 1. XAI Executive Narrative Reasoning */}
            <XaiExecutiveBriefing scanReport={report} />

            {/* 2. Interactive SHAP Waterfall Attribution */}
            <XaiWaterfallExplainer scanReport={report} />

            {/* 3. Brand Impersonation & Typosquatting Lens */}
            <XaiTyposquatDetector url={report.url} />

            {/* 4. Multi-Model Consensus & Accuracy Engine */}
            <ModelConsensusMatrix scanReport={report} />

            {/* 5. Interactive URL Mutation Playground */}
            <XaiUrlPlayground initialUrl={report.url} onScanSimulated={(res) => setReport(res)} />

            {/* 6. Security Timeline */}
            <ScanTimeline />

            {/* 7. Threat Profile Radar */}
            <ThreatProfileRadar features={report.features} />

            {/* 8. PhishGuard URL DNA Fingerprint */}
            <UrlDnaVisualizer features={report.features} />

            {/* 9. Dynamic Recommendation Engine */}
            <div className="report-section" style={{ marginBottom: '24px' }}>
              <h3>🛡️ Dynamic Security Recommendations</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Actionable guidelines triggered by specific detected URL features:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                {dynamicRecommendations.map((rec, i) => (
                  <div key={i} className={`recommendation-card ${rec.type}`}>
                    <span className="icon">{rec.icon}</span>
                    <span>{rec.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 10. Security Education Panel */}
            <SecurityEducationPanel features={report.features} />

            {/* ═══════════════════════════════════════════════════════════
                PHASE 13 — INTELLIGENCE FUSION ENGINE
            ════════════════════════════════════════════════════════════ */}

            {/* Phase 13.1 — Threat Evidence Summary */}
            <ThreatEvidenceSummary scanReport={report} />

            {/* Phase 13.2 — Intelligence Scorecard */}
            <IntelligenceScorecard scanReport={report} />

            {/* Phase 13.3 — Model vs Evidence Separation */}
            <ModelEvidencePanel scanReport={report} />

            {/* Phase 13.4 — Attack Indicator Classification */}
            <AttackIndicators scanReport={report} />

            {/* Phase 13.5 — Threat Reasoning Graph */}
            <ThreatReasoningGraph scanReport={report} />

            {/* Phase 13.6 — Analyst Decision Assistant */}
            <AnalystDecisionAssistant scanReport={report} />

            {/* Phase 13.7 — Missing Evidence Panel */}
            <MissingEvidencePanel scanReport={report} />

            {/* 22-Feature Analysis */}
            <div className="report-section" style={{ marginBottom: '24px' }}>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                onClick={() => setShowTechnicalFeatures(!showTechnicalFeatures)}
              >
                <h3>🔬 Technical 22-Feature Analysis</h3>
                <button className="btn btn-outline" style={{ padding: '6px 12px', fontSize: '12px' }}>
                  {showTechnicalFeatures ? <><HiChevronUp /> Hide Features</> : <><HiChevronDown /> Expand 22 Features</>}
                </button>
              </div>

              <AnimatePresence>
                {showTechnicalFeatures && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    style={{ marginTop: '16px' }}
                  >
                    {Object.entries(categorizeFeatures(report.features)).map(([catName, featList]) => (
                      <div key={catName} style={{ marginBottom: '16px' }}>
                        <h4 style={{ fontSize: '12px', color: 'var(--accent-cyan)', marginBottom: '8px', textTransform: 'uppercase' }}>
                          {catName}
                        </h4>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}>
                          {featList.map(({ key, value }) => (
                            <div key={key} className="feature-item" style={{ fontSize: '12px' }}>
                              <span className="feature-name">{key}</span>
                              <span className="feature-value">
                                {typeof value === 'number' ? (Number.isInteger(value) ? value : value.toFixed(4)) : String(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Result Actions */}
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" style={{ background: 'var(--accent-cyan)', color: '#000', fontWeight: '800' }} onClick={handleStartInvestigation}>
                <HiBriefcase /> START INVESTIGATION
              </button>
              <button className="btn btn-primary" onClick={() => { setReport(null); setUrl(''); }}>
                <HiRefresh /> NEW SCAN
              </button>
              <button className="btn btn-outline" onClick={() => navigate('/history')}>
                <HiClock /> VIEW HISTORY
              </button>
              <button className="btn btn-outline" onClick={() => navigate('/compare', { state: { scanA: report } })}>
                <HiScale /> COMPARE SCAN
              </button>
              <button className="btn btn-outline" onClick={handleDownloadReport}>
                <HiDownload /> GENERATE REPORT (JSON)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Interactive Explainable AI Copilot Modal */}
      <XaiCopilotModal
        isOpen={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        scanReport={report}
      />
    </div>
  );
}
