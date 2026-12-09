import React from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  ShieldCheck,
  Cpu,
  Activity,
  CheckCircle2,
  Network,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { NEXUS_MODULES, THREAT_CLASSIFICATIONS } from '../../utils/introConfig';

/**
 * Spatial 3D-perspective HUD overlays synchronized with the NexusOmegaStage 3D camera.
 * Keeps the center open so the 3D WebGL Globe, Neural Core, and Holographic Shield shine.
 */
export default function PhaseVisuals({ phaseId, elapsed }) {
  // Scene 01: The Void Awakens
  if (phaseId === 1) {
    return (
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '12px 0' }}
      >
        <div
          style={{
            width: '74px',
            height: '74px',
            borderRadius: '50%',
            border: '1.5px solid rgba(34, 211, 238, 0.55)',
            background: 'radial-gradient(circle, rgba(6, 182, 212, 0.18), transparent 72%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 32px rgba(6, 182, 212, 0.35)',
          }}
        >
          <Shield size={36} color="#22d3ee" strokeWidth={1.6} />
        </div>
      </motion.div>
    );
  }

  // Scene 02: Digital Infrastructure Awakening
  if (phaseId === 2) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', padding: '10px 0' }}>
        {[
          { label: 'EDGE GATEWAY', val: 'SYNCED' },
          { label: 'NODE MESH', val: 'ACTIVE' },
          { label: 'TELEMETRY BUS', val: 'READY' },
        ].map((item, idx) => (
          <div
            key={idx}
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              background: 'rgba(10, 18, 36, 0.72)',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              backdropFilter: 'blur(8px)',
              minWidth: '145px',
            }}
          >
            <div style={{ fontSize: '9px', color: '#94a3b8', letterSpacing: '0.1em', fontWeight: 700 }}>{item.label}</div>
            <div style={{ fontSize: '12px', color: '#38bdf8', fontWeight: 800, marginTop: '4px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Network size={13} /> {item.val}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Scene 03: Global Threat Intelligence (explicitly marked Visualization)
  if (phaseId === 3) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', maxWidth: '580px' }}>
          {THREAT_CLASSIFICATIONS.map((cls, idx) => (
            <span
              key={cls}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                background: idx % 2 === 0 ? 'rgba(239, 68, 68, 0.16)' : 'rgba(6, 182, 212, 0.14)',
                border: `1px solid ${idx % 2 === 0 ? 'rgba(239, 68, 68, 0.5)' : 'rgba(6, 182, 212, 0.45)'}`,
                color: idx % 2 === 0 ? '#fca5a5' : '#67e8f9',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <AlertTriangle size={11} /> {cls}
            </span>
          ))}
        </div>
        <div style={{ fontSize: '10px', color: '#64748b', letterSpacing: '0.1em' }}>
          SIMULATED VECTOR VISUALIZATION — INTERCEPT READY
        </div>
      </div>
    );
  }

  // Scene 04: Nexus AI Neural Core
  if (phaseId === 4) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px', borderRadius: '12px', background: 'rgba(139, 92, 246, 0.14)', border: '1px solid rgba(167, 139, 250, 0.45)' }}
      >
        <Cpu size={24} color="#c4b5fd" />
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#ede9fe', letterSpacing: '0.08em' }}>
            SYNAPTIC INFERENCE CORE
          </div>
          <div style={{ fontSize: '10px', color: '#c4b5fd' }}>
            22-Feature Lexical DNA • Multi-Model Ensemble • Exact Tree Path XAI
          </div>
        </div>
      </motion.div>
    );
  }

  // Scene 05: Spatial 3D-Perspective Intelligence Processing
  if (phaseId === 5) {
    return (
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', perspective: '900px' }}>
        <div
          className="pg-analytics-grid"
          style={{
            transform: 'rotateX(8deg)',
            transformStyle: 'preserve-3d',
          }}
        >
          {[
            { label: 'THREAT CLASSIFIER', val: '4 Models', sub: 'RF • GB • DT • LR', color: '#22d3ee' },
            { label: 'RISK SCORING', val: '0–100', sub: 'Calibrated Bands', color: '#3b82f6' },
            { label: 'CONFIDENCE ENGINE', val: 'Soft Vote', sub: 'Consensus Matrix', color: '#a78bfa' },
            { label: 'ANOMALY GUARD', val: 'SSRF Safe', sub: 'Isolated Inspector', color: '#10b981' },
          ].map((tile, idx) => (
            <div key={idx} className="pg-analytics-tile">
              <div style={{ fontSize: '9px', fontWeight: 700, color: '#94a3b8', letterSpacing: '0.08em' }}>{tile.label}</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: tile.color, margin: '4px 0 2px' }}>{tile.val}</div>
              <div style={{ fontSize: '10px', color: '#64748b' }}>{tile.sub}</div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: '10px', color: '#64748b', letterSpacing: '0.08em', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Activity size={12} color="#3b82f6" /> INITIALIZATION PREVIEW — LIVE TELEMETRY LOADS ON DASHBOARD
        </div>
      </div>
    );
  }

  // Scene 06: Autonomous Defense Activation
  if (phaseId === 6) {
    return (
      <motion.div
        initial={{ scale: 0.85, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 22px', borderRadius: '999px', background: 'rgba(6, 182, 212, 0.14)', border: '1px solid rgba(34, 211, 238, 0.55)', boxShadow: '0 0 34px rgba(6, 182, 212, 0.3)' }}
      >
        <ShieldCheck size={28} color="#22d3ee" />
        <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.1em', color: '#e0f2fe' }}>
          DEFENSIVE ENERGY BARRIER ENGAGED • THREAT VECTORS NEUTRALIZED
        </span>
      </motion.div>
    );
  }

  // Scene 07: Nexus Command Center Reveal (9 modules + verified operational states)
  if (phaseId === 7) {
    const activeCount = Math.min(NEXUS_MODULES.length, Math.floor((elapsed - 12.0) * 6) + 3);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%' }}>
        <div className="pg-module-grid">
          {NEXUS_MODULES.map((mod, idx) => {
            const synced = idx < activeCount;
            return (
              <div
                key={mod}
                className="pg-module-pill"
                style={{
                  borderColor: synced ? 'rgba(16, 185, 129, 0.65)' : 'rgba(148, 163, 184, 0.2)',
                  opacity: synced ? 1 : 0.45,
                }}
              >
                <Layers size={12} color={synced ? '#10b981' : '#64748b'} />
                <span>{mod}</span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em' }}>
          <span style={{ color: '#10b981' }}>SYSTEM STATUS: ONLINE</span>
          <span style={{ color: '#64748b' }}>•</span>
          <span style={{ color: '#22d3ee' }}>NEXUS AI: READY</span>
          <span style={{ color: '#64748b' }}>•</span>
          <span style={{ color: '#10b981' }}>SECURITY CORE: ACTIVE</span>
          <span style={{ color: '#64748b' }}>•</span>
          <span style={{ color: '#38bdf8' }}>PLATFORM: INITIALIZED</span>
        </div>
      </div>
    );
  }

  // Scene 08: Cinematic Handoff
  return (
    <motion.div
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        padding: '14px 28px',
        borderRadius: '14px',
        background: 'rgba(16, 185, 129, 0.12)',
        border: '1px solid rgba(16, 185, 129, 0.55)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        color: '#10b981',
        fontWeight: 800,
        fontSize: '13px',
        letterSpacing: '0.1em',
      }}
    >
      <CheckCircle2 size={20} color="#10b981" />
      <span>ENTERING PHISHGUARD COMMAND CENTER...</span>
    </motion.div>
  );
}
