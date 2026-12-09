import React from 'react';
import { HiUser, HiShieldCheck, HiCode } from 'react-icons/hi';

export default function ExplanationLevelSelector({ currentLevel, onSelectLevel }) {
  const levels = [
    {
      id: 'simple',
      label: 'Level 1: Simple (ELI5)',
      desc: 'Plain everyday words & analogies — no technical jargon',
      icon: <HiUser />,
      color: 'var(--accent-green)',
    },
    {
      id: 'normal',
      label: 'Level 2: Normal',
      desc: 'Clear cybersecurity checks and why they matter',
      icon: <HiShieldCheck />,
      color: 'var(--accent-cyan)',
    },
    {
      id: 'technical',
      label: 'Level 3: Technical Specs',
      desc: 'Feature values, model contributions (ΔP), RFC standards',
      icon: <HiCode />,
      color: 'var(--accent-purple)',
    },
  ];

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '16px 20px',
        marginBottom: '24px',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-cyan)' }}>
            🧠 Human-Friendly Explainable AI (XAI)
          </span>
          <h3 style={{ fontSize: '16px', fontWeight: '800', margin: '2px 0 0 0', color: 'var(--text-primary)' }}>
            Choose Your Explanation Depth
          </h3>
        </div>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          Active depth: <strong style={{ color: 'var(--text-primary)', textTransform: 'uppercase' }}>{currentLevel}</strong>
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '10px',
        }}
      >
        {levels.map((lvl) => {
          const active = currentLevel === lvl.id;
          return (
            <button
              key={lvl.id}
              type="button"
              onClick={() => onSelectLevel(lvl.id)}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 'var(--radius-md)',
                background: active ? 'rgba(6, 182, 212, 0.12)' : 'var(--bg-secondary)',
                border: active ? `2px solid ${lvl.color}` : '1px solid var(--border-color)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: active ? lvl.color : 'var(--text-primary)', fontWeight: '800', fontSize: '13px' }}>
                <span style={{ fontSize: '16px' }}>{lvl.icon}</span>
                <span>{lvl.label}</span>
              </div>
              <span style={{ fontSize: '11px', color: active ? 'var(--text-primary)' : 'var(--text-muted)', lineHeight: '1.4' }}>
                {lvl.desc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
