import React, { useState } from 'react';
import { HiQuestionMarkCircle, HiInformationCircle, HiLightBulb, HiShieldCheck, HiArrowCircleRight } from 'react-icons/hi';

export default function WhatWhyHowSection({ whatWhyHow, verdict, riskScore }) {
  const [activeTab, setActiveTab] = useState('what');

  if (!whatWhyHow) return null;

  const { what, why, how, what_next } = whatWhyHow;

  const tabs = [
    { id: 'what', label: '1. WHAT is this site?', icon: <HiQuestionMarkCircle /> },
    { id: 'why', label: '2. WHY this decision?', icon: <HiInformationCircle /> },
    { id: 'how', label: '3. HOW did AI decide?', icon: <HiLightBulb /> },
    { id: 'next', label: '4. WHAT NEXT?', icon: <HiArrowCircleRight /> },
  ];

  const getUrgencyBadge = (urgency) => {
    switch (urgency) {
      case 'CRITICAL':
        return { background: 'rgba(239, 68, 68, 0.2)', color: 'var(--accent-red)', border: '1px solid var(--accent-red)' };
      case 'HIGH':
        return { background: 'rgba(249, 115, 22, 0.2)', color: 'var(--accent-orange)', border: '1px solid var(--accent-orange)' };
      case 'MEDIUM':
        return { background: 'rgba(245, 158, 11, 0.2)', color: 'var(--accent-yellow)', border: '1px solid var(--accent-yellow)' };
      default:
        return { background: 'rgba(16, 185, 129, 0.2)', color: 'var(--accent-green)', border: '1px solid var(--accent-green)' };
    }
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
      <div style={{ marginBottom: '16px' }}>
        <span style={{ fontSize: '11px', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>
          🔍 Website Intelligence Assessment
        </span>
        <h3 style={{ fontSize: '18px', fontWeight: '800', margin: '2px 0 0 0', color: 'var(--text-primary)' }}>
          What, Why, and How PhishGuard Analyzed This URL
        </h3>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '12px',
          marginBottom: '20px',
          overflowX: 'auto',
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: 'var(--radius-sm)',
                fontSize: '13px',
                fontWeight: '700',
                background: isActive ? 'var(--gradient-primary)' : 'var(--bg-secondary)',
                color: isActive ? '#000000' : 'var(--text-secondary)',
                border: isActive ? 'none' : '1px solid var(--border-color)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: WHAT */}
      {activeTab === 'what' && (
        <div>
          <div
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              marginBottom: '16px',
            }}
          >
            <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', color: 'var(--accent-cyan)', fontWeight: '800' }}>
              {what.summary}
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {what.detail}
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: WHY */}
      {activeTab === 'why' && (
        <div>
          <div
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              marginBottom: '16px',
            }}
          >
            <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', color: verdict === 'Safe' ? 'var(--accent-green)' : verdict === 'Suspicious' ? 'var(--accent-yellow)' : 'var(--accent-red)', fontWeight: '800' }}>
              {why.summary}
            </h4>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {why.detail}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              {why.top_risk_factors?.length > 0 && (
                <div style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--accent-red)', textTransform: 'uppercase' }}>
                    🚨 Key Suspicion Triggers:
                  </span>
                  <ul style={{ margin: '6px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: 'var(--text-primary)' }}>
                    {why.top_risk_factors.map((f, i) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}

              {why.top_safe_factors?.length > 0 && (
                <div style={{ background: 'rgba(16, 185, 129, 0.08)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--accent-green)', textTransform: 'uppercase' }}>
                    ✅ Protective Safety Signals:
                  </span>
                  <ul style={{ margin: '6px 0 0 0', paddingLeft: '18px', fontSize: '12px', color: 'var(--text-primary)' }}>
                    {why.top_safe_factors.map((f, i) => (
                      <li key={i} style={{ marginBottom: '4px' }}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: HOW */}
      {activeTab === 'how' && (
        <div>
          {/* Everyday Analogy */}
          <div
            style={{
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1), rgba(139, 92, 246, 0.1))',
              border: '1px solid rgba(6, 182, 212, 0.3)',
              marginBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <HiLightBulb style={{ color: 'var(--accent-yellow)', fontSize: '20px' }} />
              <strong style={{ fontSize: '13px', color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Everyday Analogy: How Detection Works
              </strong>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)', lineHeight: '1.6' }}>
              {how.analogy}
            </p>
          </div>

          {/* Step-by-Step Breakdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {how.steps?.map((step, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                }}
              >
                <span style={{ color: 'var(--accent-cyan)', fontWeight: '800' }}>#{idx + 1}</span>
                <span>{step.replace(/^\d+\.\s*/, '')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: WHAT NEXT */}
      {activeTab === 'next' && (
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {what_next?.actions?.map((act, i) => {
              const badge = getUrgencyBadge(act.urgency);
              return (
                <div
                  key={i}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <h5 style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {act.action}
                    </h5>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                      {act.description}
                    </p>
                  </div>
                  <span
                    style={{
                      ...badge,
                      fontSize: '10px',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    {act.urgency}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

