import React, { useState } from 'react';
import { HiShieldCheck, HiExclamation, HiInformationCircle, HiFilter, HiSearch } from 'react-icons/hi';

export default function RiskEvidenceExplorer({ evidenceItems, currentLevel = 'simple' }) {
  const [filter, setFilter] = useState('ALL'); // 'ALL', 'RISK', 'SAFE'
  const [search, setSearch] = useState('');

  if (!evidenceItems || evidenceItems.length === 0) return null;

  const filteredItems = evidenceItems.filter((item) => {
    if (filter === 'RISK' && item.direction !== 'INCREASES_RISK') return false;
    if (filter === 'SAFE' && item.direction !== 'DECREASES_RISK') return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchFinding = item.finding?.toLowerCase().includes(q);
      const matchVal = String(item.observed_value).toLowerCase().includes(q);
      const matchExp = (item.simple_explanation || item.normal_explanation)?.toLowerCase().includes(q);
      return matchFinding || matchVal || matchExp;
    }
    return true;
  });

  const getSeverityBadge = (sev, dir) => {
    if (dir === 'DECREASES_RISK' || sev === 'SAFE') {
      return { background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-green)', label: 'PROTECTIVE / SAFE' };
    }
    switch (sev) {
      case 'CRITICAL':
        return { background: 'rgba(239, 68, 68, 0.2)', color: 'var(--accent-red)', label: 'CRITICAL RISK' };
      case 'HIGH':
        return { background: 'rgba(249, 115, 22, 0.2)', color: 'var(--accent-orange)', label: 'HIGH RISK' };
      case 'MEDIUM':
        return { background: 'rgba(245, 158, 11, 0.2)', color: 'var(--accent-yellow)', label: 'MEDIUM RISK' };
      default:
        return { background: 'rgba(148, 163, 184, 0.15)', color: 'var(--text-secondary)', label: 'LOW RISK' };
    }
  };

  const getTypeBadge = (type) => {
    if (type === 'OBSERVED_FACT') {
      return { background: 'rgba(59, 130, 246, 0.12)', color: 'var(--accent-blue)', label: 'CONFIRMED FACT' };
    }
    if (type === 'MODEL_INFERENCE') {
      return { background: 'rgba(139, 92, 246, 0.12)', color: 'var(--accent-purple)', label: 'AI MODEL INFERENCE' };
    }
    return { background: 'rgba(148, 163, 184, 0.12)', color: 'var(--text-muted)', label: 'UNKNOWN / UNVERIFIED' };
  };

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
            🔬 Systematic Evidence Audit
          </span>
          <h3 style={{ fontSize: '18px', fontWeight: '800', margin: '2px 0 0 0', color: 'var(--text-primary)' }}>
            Risk & Evidence Explorer
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
            Verified observations and machine learning attributions for every inspected security indicator.
          </p>
        </div>

        {/* Filter Buttons & Search */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', padding: '2px', border: '1px solid var(--border-color)' }}>
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              style={{
                background: filter === 'ALL' ? 'var(--accent-cyan)' : 'transparent',
                color: filter === 'ALL' ? '#000000' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              All ({evidenceItems.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('RISK')}
              style={{
                background: filter === 'RISK' ? 'var(--accent-red)' : 'transparent',
                color: filter === 'RISK' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Risk Warnings Only
            </button>
            <button
              type="button"
              onClick={() => setFilter('SAFE')}
              style={{
                background: filter === 'SAFE' ? 'var(--accent-green)' : 'transparent',
                color: filter === 'SAFE' ? '#000000' : 'var(--text-secondary)',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              Safe Signals Only
            </button>
          </div>
        </div>
      </div>

      {/* Evidence Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {filteredItems.map((item, idx) => {
          const sev = getSeverityBadge(item.severity, item.direction);
          const typ = getTypeBadge(item.evidence_type);

          // Select explanation based on active level
          const explanationText =
            currentLevel === 'simple'
              ? item.simple_explanation || item.normal_explanation
              : currentLevel === 'technical'
              ? item.technical_explanation || item.normal_explanation
              : item.normal_explanation || item.simple_explanation;

          return (
            <div
              key={idx}
              style={{
                padding: '14px 18px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-secondary)',
                border: item.direction === 'INCREASES_RISK' ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                transition: 'all 0.15s ease',
              }}
            >
              {/* Card Header Row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '14px' }}>
                    {item.direction === 'INCREASES_RISK' ? '🚨' : item.direction === 'DECREASES_RISK' ? '✅' : 'ℹ️'}
                  </span>
                  <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>
                    {item.finding}
                  </strong>
                </div>

                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span
                    style={{
                      ...typ,
                      fontSize: '9px',
                      fontWeight: '800',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {typ.label}
                  </span>

                  <span
                    style={{
                      ...sev,
                      fontSize: '9px',
                      fontWeight: '800',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {sev.label}
                  </span>
                </div>
              </div>

              {/* Dynamic Explanation Text (Reacts to currentLevel) */}
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                {explanationText}
              </p>

              {/* Technical Observed Value & Source Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)', borderTop: '1px solid rgba(148, 163, 184, 0.08)', paddingTop: '6px', marginTop: '2px' }}>
                <div>
                  Observed Value: <span style={{ fontFamily: 'monospace', color: 'var(--accent-cyan)', fontWeight: '700' }}>{item.observed_value}</span>
                </div>
                <div>
                  Source: <span style={{ textTransform: 'uppercase', fontWeight: '600', color: 'var(--text-secondary)' }}>{item.evidence_source?.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

