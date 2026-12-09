import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { HiAdjustments, HiLightningBolt, HiRefresh, HiCheck, HiArrowRight } from 'react-icons/hi';
import { scanURL } from '../../services/api';

export default function XaiUrlPlayground({ initialUrl, onScanSimulated }) {
  const [currentUrl, setCurrentUrl] = useState(initialUrl || '');
  const [hasHttps, setHasHttps] = useState(true);
  const [hasIp, setHasIp] = useState(false);
  const [hasSuspiciousKeywords, setHasSuspiciousKeywords] = useState(false);
  const [tldType, setTldType] = useState('com'); // 'com', 'xyz', 'tk'
  const [subdomains, setSubdomains] = useState(0);

  const [simulatedResult, setSimulatedResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  // Initialize toggles from URL
  useEffect(() => {
    if (initialUrl) {
      setCurrentUrl(initialUrl);
      setHasHttps(initialUrl.toLowerCase().startsWith('https://'));
      setHasIp(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(initialUrl));
      setHasSuspiciousKeywords(/(login|verify|account|security|update|banking|confirm)/i.test(initialUrl));
      if (initialUrl.includes('.xyz')) setTldType('xyz');
      else if (initialUrl.includes('.tk')) setTldType('tk');
      else setTldType('com');
    }
  }, [initialUrl]);

  // Construct mutated URL string
  const constructMutatedUrl = (overrides = {}) => {
    const proto = (overrides.hasHttps !== undefined ? overrides.hasHttps : hasHttps) ? 'https://' : 'http://';
    const isIp = overrides.hasIp !== undefined ? overrides.hasIp : hasIp;
    const tld = overrides.tldType !== undefined ? overrides.tldType : tldType;
    const subs = overrides.subdomains !== undefined ? overrides.subdomains : subdomains;
    const kw = overrides.hasSuspiciousKeywords !== undefined ? overrides.hasSuspiciousKeywords : hasSuspiciousKeywords;

    if (isIp) {
      return `${proto}192.168.1.105${kw ? '/login/verify-account.php' : '/index.html'}`;
    }

    let host = 'portal-secure';
    if (subs === 1) host = `auth.${host}`;
    if (subs >= 2) host = `accounts.verification.auth.${host}`;

    const path = kw ? '/user-security-login/authenticate' : '/dashboard/home';
    return `${proto}${host}.${tld}${path}`;
  };

  const handleSimulate = async (customUrl) => {
    const target = customUrl || constructMutatedUrl();
    setCurrentUrl(target);
    setSimulating(true);

    try {
      const res = await scanURL(target);
      setSimulatedResult(res);
      if (onScanSimulated) onScanSimulated(res);
    } catch (err) {
      console.warn('Simulation scan failed:', err);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="report-section cyber-card-glow" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>⚡</span>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800' }}>
            Interactive URL Feature Mutation Playground
          </h3>
          <span className="badge" style={{ background: 'var(--bg-elevated)', color: 'var(--accent-yellow)' }}>
            LIVE WHAT-IF ENGINE
          </span>
        </div>
      </div>

      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
        Tweak security parameters below and watch the AI prediction score update in real-time. Experience firsthand how adding encryption or removing suspicious keywords changes the AI decision boundary.
      </p>

      {/* Interactive Controls Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '16px' }}>
        {/* Toggle HTTPS */}
        <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>PROTOCOL ENCRYPTION</div>
          <button
            onClick={() => {
              const next = !hasHttps;
              setHasHttps(next);
              handleSimulate(constructMutatedUrl({ hasHttps: next }));
            }}
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid transparent',
              background: hasHttps ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              color: hasHttps ? 'var(--accent-green)' : 'var(--accent-red)',
              fontWeight: '700',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            {hasHttps ? '🔒 HTTPS (Enabled)' : '🔓 Plain HTTP (Insecure)'}
          </button>
        </div>

        {/* Toggle IP Address */}
        <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>HOSTNAME TYPE</div>
          <button
            onClick={() => {
              const next = !hasIp;
              setHasIp(next);
              handleSimulate(constructMutatedUrl({ hasIp: next }));
            }}
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid transparent',
              background: hasIp ? 'rgba(239, 68, 68, 0.2)' : 'rgba(6, 182, 212, 0.2)',
              color: hasIp ? 'var(--accent-red)' : 'var(--accent-cyan)',
              fontWeight: '700',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            {hasIp ? '⚠️ Numeric IP Address' : '🌐 Standard Domain'}
          </button>
        </div>

        {/* Toggle Keywords */}
        <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>SUSPICIOUS KEYWORDS</div>
          <button
            onClick={() => {
              const next = !hasSuspiciousKeywords;
              setHasSuspiciousKeywords(next);
              handleSimulate(constructMutatedUrl({ hasSuspiciousKeywords: next }));
            }}
            style={{
              width: '100%',
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid transparent',
              background: hasSuspiciousKeywords ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
              color: hasSuspiciousKeywords ? 'var(--accent-red)' : 'var(--accent-green)',
              fontWeight: '700',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            {hasSuspiciousKeywords ? '🎣 "login/verify" (Injected)' : '✓ Neutral Keywords'}
          </button>
        </div>

        {/* Switch TLD */}
        <div style={{ padding: '12px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>TOP LEVEL DOMAIN</div>
          <div style={{ display: 'flex', gap: '4px' }}>
            {['com', 'xyz', 'tk'].map((tld) => (
              <button
                key={tld}
                onClick={() => {
                  setTldType(tld);
                  handleSimulate(constructMutatedUrl({ tldType: tld }));
                }}
                style={{
                  flex: 1,
                  padding: '6px 4px',
                  borderRadius: 'var(--radius-sm)',
                  border: tldType === tld ? '1px solid var(--accent-cyan)' : '1px solid var(--border-color)',
                  background: tldType === tld ? 'var(--bg-card)' : 'transparent',
                  color: tldType === tld ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  fontWeight: '700',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                .{tld}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Generated Mutated URL Bar */}
      <div style={{
        padding: '12px 16px',
        background: 'var(--bg-elevated)',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mutated Simulated Target:</span>
          <div className="font-mono" style={{ fontSize: '13px', color: 'var(--accent-primary)', wordBreak: 'break-all' }}>
            {constructMutatedUrl()}
          </div>
        </div>

        <button
          onClick={() => handleSimulate()}
          disabled={simulating}
          style={{
            background: 'var(--accent-primary)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 16px',
            fontWeight: '700',
            fontSize: '12px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          {simulating ? 'Analyzing...' : <><HiRefresh /> Recalculate AI Risk</>}
        </button>
      </div>

      {/* Simulation Result Preview */}
      {simulatedResult && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            marginTop: '16px',
            padding: '14px',
            background: 'var(--bg-elevated)',
            borderRadius: 'var(--radius-sm)',
            borderLeft: `4px solid ${simulatedResult.risk_score >= 70 ? 'var(--accent-red)' : simulatedResult.risk_score >= 40 ? 'var(--accent-yellow)' : 'var(--accent-green)'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Simulated AI Output</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)' }}>
              Verdict: <span style={{ color: simulatedResult.risk_score >= 70 ? 'var(--accent-red)' : simulatedResult.risk_score >= 40 ? 'var(--accent-yellow)' : 'var(--accent-green)' }}>
                {simulatedResult.verdict.toUpperCase()}
              </span>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Risk Score: <strong className="font-mono">{simulatedResult.risk_score}/100</strong> • Confidence: <strong className="font-mono">{(simulatedResult.confidence * 100).toFixed(1)}%</strong>
            </div>
          </div>

          <div className="badge" style={{
            background: 'var(--bg-card)',
            color: simulatedResult.risk_score <= 30 ? 'var(--accent-green)' : simulatedResult.risk_score <= 70 ? 'var(--accent-yellow)' : 'var(--accent-red)',
            padding: '8px 14px',
            fontSize: '12px',
            fontWeight: '800'
          }}>
            {simulatedResult.risk_score <= 30 ? 'SAFE' : simulatedResult.risk_score <= 70 ? 'ELEVATED' : 'CRITICAL'}
          </div>
        </motion.div>
      )}
    </div>
  );
}

