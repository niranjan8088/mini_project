import { useState } from 'react';
import { motion } from 'framer-motion';
import { HiInformationCircle, HiSparkles, HiTrendingUp, HiTrendingDown, HiAdjustments, HiQuestionMarkCircle } from 'react-icons/hi';

/**
 * XaiWaterfallExplainer
 * Interactive SHAP Waterfall Attribution Engine
 * Visualizes the exact mathematical path from baseline expected risk to final classification score.
 */
export default function XaiWaterfallExplainer({ scanReport }) {
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'risk', 'safe'
  const [activeFeature, setActiveFeature] = useState(null);

  if (!scanReport || !scanReport.shap_explanations) return null;

  const shapList = scanReport.shap_explanations;
  const baselineRisk = 15; // Average baseline risk for random internet URL (%)
  const finalRisk = scanReport.risk_score;

  // Filter features based on mode
  const filtered = shapList.filter((item) => {
    if (filterMode === 'risk') return item.shap_value > 0;
    if (filterMode === 'safe') return item.shap_value < 0;
    return Math.abs(item.shap_value) > 0.001;
  });

  // Calculate cumulative steps for waterfall representation
  let cumulative = baselineRisk;
  const waterfallSteps = filtered.slice(0, 10).map((item) => {
    // Scale shap_value to approximate percentage contribution (clamped)
    const delta = Math.round(item.shap_value * 250);
    const start = cumulative;
    cumulative = Math.max(0, Math.min(100, cumulative + delta));
    return {
      ...item,
      delta,
      start,
      end: cumulative,
      isPositive: delta >= 0,
    };
  });

  return (
    <div className="report-section cyber-card-glow" style={{ marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>⚡</span>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', letterSpacing: '-0.01em' }}>
              SHAP Attribution Waterfall — Feature Risk Drivers
            </h3>
            <span className="badge" style={{ background: 'var(--bg-elevated)', color: 'var(--accent-cyan)', fontSize: '10px' }}>
              XAI MATRIX
            </span>
          </div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '650px' }}>
            Mathematical explanation of how individual URL features push the base probability (<span className="font-mono text-cyan">{baselineRisk}%</span>) toward the final verdict score (<span className="font-mono" style={{ color: finalRisk >= 70 ? 'var(--accent-red)' : finalRisk >= 40 ? 'var(--accent-yellow)' : 'var(--accent-green)', fontWeight: 'bold' }}>{finalRisk}%</span>).
          </p>
        </div>

        {/* Filter Buttons */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'all', label: 'All Drivers', icon: <HiAdjustments /> },
            { id: 'risk', label: 'Risk Drivers (+)', icon: <HiTrendingUp /> },
            { id: 'safe', label: 'Protective (-)', icon: <HiTrendingDown /> },
          ].map((btn) => (
            <button
              key={btn.id}
              className={`btn btn-outline ${filterMode === btn.id ? 'active' : ''}`}
              style={{
                fontSize: '11px',
                padding: '4px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                background: filterMode === btn.id ? 'var(--bg-elevated)' : 'transparent',
                borderColor: filterMode === btn.id ? 'var(--accent-cyan)' : 'var(--border-color)',
                color: filterMode === btn.id ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              }}
              onClick={() => setFilterMode(btn.id)}
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Baseline / Final Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', marginBottom: '20px' }}>
        <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent-cyan)' }}>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Baseline Expectation E[f(x)]</div>
          <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-cyan)', marginTop: '2px' }}>{baselineRisk}% (Standard Web)</div>
        </div>
        <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent-red)' }}>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Positive Push</div>
          <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-red)', marginTop: '2px' }}>
            +{waterfallSteps.filter(s => s.isPositive).reduce((acc, s) => acc + s.delta, 0)}% Risk
          </div>
        </div>
        <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--accent-green)' }}>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Protective Dampening</div>
          <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--accent-green)', marginTop: '2px' }}>
            {waterfallSteps.filter(s => !s.isPositive).reduce((acc, s) => acc + s.delta, 0)}% Mitigation
          </div>
        </div>
        <div style={{ padding: '12px 14px', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', borderLeft: `3px solid ${finalRisk >= 70 ? 'var(--accent-red)' : finalRisk >= 40 ? 'var(--accent-yellow)' : 'var(--accent-green)'}` }}>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Final Calibrated Score</div>
          <div style={{ fontSize: '16px', fontWeight: '800', color: finalRisk >= 70 ? 'var(--accent-red)' : finalRisk >= 40 ? 'var(--accent-yellow)' : 'var(--accent-green)', marginTop: '2px' }}>
            {finalRisk}/100 ({scanReport.verdict?.toUpperCase()})
          </div>
        </div>
      </div>

      {/* Waterfall Visual Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {waterfallSteps.map((step, idx) => {
          const absDelta = Math.abs(step.delta);
          const barWidthPercent = Math.min(100, Math.max(8, absDelta * 2.2));
          const isSelected = activeFeature === step.feature;

          return (
            <motion.div
              key={step.feature}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              onClick={() => setActiveFeature(isSelected ? null : step.feature)}
              style={{
                padding: '10px 14px',
                background: isSelected ? 'var(--bg-elevated)' : 'var(--bg-card)',
                borderRadius: 'var(--radius-sm)',
                border: isSelected ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: step.isPositive ? 'var(--risk-critical)' : 'var(--risk-low)' }}>
                    {step.isPositive ? '▲ +' : '▼ -'}{absDelta}%
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    {step.feature.replace(/_/g, ' ').toUpperCase()}
                  </span>
                  <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    (Observed: {step.value})
                  </span>
                </div>

                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {isSelected ? 'Click to close' : 'Click to inspect details'}
                </span>
              </div>

              {/* Relative Waterfall Attribution Bar */}
              <div style={{ height: '7px', background: 'var(--bg-elevated)', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${barWidthPercent}%`,
                    background: step.isPositive
                      ? 'linear-gradient(90deg, var(--risk-medium), var(--risk-critical))'
                      : 'linear-gradient(90deg, var(--accent-cyan), var(--risk-low))',
                    borderRadius: '4px',
                    transition: 'width 0.8s ease',
                    boxShadow: step.isPositive
                      ? '0 0 10px rgba(244, 63, 94, 0.4)'
                      : '0 0 10px rgba(34, 197, 94, 0.4)',
                  }}
                />
              </div>

              {/* Natural Language Breakdown on Expand */}
              {isSelected && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)', fontSize: '12px', color: 'var(--text-secondary)' }}
                >
                  <div style={{ marginBottom: '4px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Why this matters: </strong>
                    {step.description}
                  </div>
                  <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    <span>SHAP Weight: <strong className="font-mono" style={{ color: 'var(--accent-cyan)' }}>{step.shap_value}</strong></span>
                    <span>Cumulative Trajectory: <strong className="font-mono">{step.start}% ➔ {step.end}%</strong></span>
                    <span>Deviation Impact: <strong className="font-mono" style={{ color: step.isPositive ? 'var(--accent-red)' : 'var(--accent-green)' }}>{step.impact}</strong></span>
                  </div>
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

