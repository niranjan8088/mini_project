import React, { useState } from 'react';
import { HiSearch, HiShieldCheck, HiLockClosed, HiExclamation, HiRefresh, HiEye } from 'react-icons/hi';
import { inspectWebsitePage } from '../../services/api';

export default function PageContentInspector({ scanId, url, initialInspection, onInspectionComplete }) {
  const [inspection, setInspection] = useState(initialInspection || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInspect = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await inspectWebsitePage(scanId, url);
      setInspection(result);
      if (onInspectionComplete) onInspectionComplete(result);
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Page inspection failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const isInspected = inspection?.content_inspected === true;
  const isSsrfBlocked = inspection?.status === 'BLOCKED_SSRF' || inspection?.ssrf_blocked === true;

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '24px',
        marginBottom: '24px',
        boxShadow: 'var(--shadow-md)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>
            🌐 What is Inside This Website?
          </span>
          <h3 style={{ fontSize: '18px', fontWeight: '800', margin: '2px 0 0 0', color: 'var(--text-primary)' }}>
            Safe Page Inspection & Content Analysis
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
            Inspect remote webpage title, meta tags, login forms, and sensitive inputs under an isolated SSRF sandbox.
          </p>
        </div>

        <button
          type="button"
          onClick={handleInspect}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            fontWeight: '800',
            background: isInspected ? 'var(--bg-secondary)' : 'var(--gradient-primary)',
            color: isInspected ? 'var(--accent-cyan)' : '#000000',
            border: isInspected ? '1px solid var(--accent-cyan)' : 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {loading ? (
            <>
              <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
              Inspecting Safely...
            </>
          ) : isInspected ? (
            <>
              <HiRefresh /> Re-Inspect Website Information
            </>
          ) : (
            <>
              <HiEye /> Inspect Website Information
            </>
          )}
        </button>
      </div>

      {/* Security Boundary Statement */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          borderRadius: 'var(--radius-sm)',
          background: 'rgba(6, 182, 212, 0.08)',
          border: '1px solid rgba(6, 182, 212, 0.2)',
          fontSize: '11px',
          color: 'var(--text-secondary)',
          marginBottom: '16px',
        }}
      >
        <HiShieldCheck style={{ color: 'var(--accent-cyan)', fontSize: '16px', flexShrink: 0 }} />
        <span>
          <strong>Isolated Inspection Boundary:</strong> SSRF Firewall Active • Private IPs Blocked • No JavaScript Execution • No Credentials Entered
        </span>
      </div>

      {error && (
        <div style={{ padding: '12px', borderRadius: 'var(--radius-sm)', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--accent-red)', color: 'var(--accent-red)', fontSize: '12px', marginBottom: '16px' }}>
          ⚠️ {error}
        </div>
      )}

      {/* SSRF Blocked Display */}
      {isSsrfBlocked && (
        <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-red)', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-red)', fontWeight: '800', fontSize: '14px', marginBottom: '6px' }}>
            <HiExclamation style={{ fontSize: '20px' }} />
            <span>SSRF FIREWALL BLOCKED REMOTE INSPECTION</span>
          </div>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-primary)', lineHeight: '1.5' }}>
            {inspection?.message || 'The destination resolves to a private, loopback, or cloud metadata network address. Access is blocked to prevent Server-Side Request Forgery.'}
          </p>
        </div>
      )}

      {/* Level A: URL-Only View (When not yet inspected or offline) */}
      {!isInspected && !isSsrfBlocked && (
        <div
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '4px', background: 'rgba(148, 163, 184, 0.2)', color: 'var(--text-secondary)' }}>
              LEVEL A: URL-ONLY ANALYSIS ACTIVE
            </span>
          </div>
          <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
            Actual webpage content has not yet been fetched. PhishGuard's initial risk score was computed purely by inspecting the characters, syntax, and structure of the submitted web address string.
          </p>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            Click <strong>"Inspect Website Information"</strong> above to safely retrieve page title, meta description, and form fields under our isolated security boundary.
          </div>
        </div>
      )}

      {/* Level B: Inspected Page Content Details */}
      {isInspected && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {/* Title & Description Card */}
            <div
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700' }}>
                HTML Page Title Tag
              </span>
              <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '4px' }}>
                {inspection.page_title}
              </div>

              <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700', display: 'block', marginTop: '12px' }}>
                Meta Description
              </span>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '4px 0 0 0', lineHeight: '1.5' }}>
                {inspection.meta_description}
              </p>
            </div>

            {/* Form & Threat Sensors Card */}
            <div
              style={{
                padding: '14px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              <span style={{ fontSize: '10px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700' }}>
                Webpage Form & Credential Sensors
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Total &lt;form&gt; Elements:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{inspection.forms_count}</strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Password Input Fields:</span>
                  <span style={{ fontWeight: '800', color: inspection.has_password_field ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                    {inspection.has_password_field ? '⚠️ DETECTED' : '✓ None'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Payment / Credit Card Fields:</span>
                  <span style={{ fontWeight: '800', color: inspection.has_payment_field ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                    {inspection.has_payment_field ? '⚠️ DETECTED' : '✓ None'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Form Exfiltration to External Host:</span>
                  <span style={{ fontWeight: '800', color: inspection.external_form_action ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                    {inspection.external_form_action ? '🚨 YES (High Risk)' : '✓ No'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Inspected Threat Indicators (If any) */}
          {inspection.threat_indicators?.length > 0 && (
            <div
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid var(--accent-red)',
              }}
            >
              <strong style={{ color: 'var(--accent-red)', fontSize: '12px', textTransform: 'uppercase' }}>
                ⚠️ Content Threat Findings:
              </strong>
              <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: 'var(--text-primary)' }}>
                {inspection.threat_indicators.map((ind, i) => (
                  <li key={i}>{ind}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Visible Text Content Snippet */}
          {inspection.visible_text_preview && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                fontSize: '11px',
                color: 'var(--text-muted)',
              }}
            >
              <strong style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', fontSize: '10px', display: 'block', marginBottom: '4px' }}>
                Visible Page Text Preview:
              </strong>
              <span style={{ fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                "{inspection.visible_text_preview}..."
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

