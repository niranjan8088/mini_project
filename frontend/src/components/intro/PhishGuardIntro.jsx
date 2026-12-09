import React, { Suspense, lazy } from 'react';
import { Shield } from 'lucide-react';
import { useIntroSequence } from '../../hooks/useIntroSequence';
import PhaseVisuals from './PhaseVisuals';
import IntroProgress from './IntroProgress';
import IntroControls from './IntroControls';
import './intro.css';

const NexusOmegaStage = lazy(() => import('./NexusOmegaStage'));

/**
 * PhishGuard Nexus SOC — Project Omega 15-Second Boot Sequence Overlay.
 * Runs one continuous 3D WebGL camera journey across 8 choreographed scenes.
 * Displays once per browser session (sessionStorage) or on Replay from Settings.
 * Gracefully falls back to CSS cyber grid if WebGL is unavailable.
 */
export default function PhishGuardIntro({ forceShow = false, onComplete }) {
  const {
    isVisible,
    isExiting,
    elapsed,
    progressPct,
    currentPhase,
    muted,
    toggleMute,
    skipIntro,
    webglAvailable,
    quality,
    prefersReducedMotion,
  } = useIntroSequence({ forceShow, onComplete });

  if (!isVisible) return null;

  return (
    <div
      className={`pg-intro-overlay ${isExiting ? 'is-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="PhishGuard Nexus SOC Project Omega Boot Sequence"
    >
      {/* Continuous 3D WebGL Universe (lazy-loaded) */}
      {webglAvailable && !prefersReducedMotion && (
        <Suspense fallback={null}>
          <NexusOmegaStage
            sceneId={currentPhase.id}
            elapsed={elapsed}
            quality={quality}
            isExiting={isExiting}
          />
        </Suspense>
      )}

      {/* Atmospheric Grid & Light Sweep Handoff */}
      <div className="pg-intro-grid-bg" aria-hidden="true" />
      <div className="pg-intro-scanline" aria-hidden="true" />

      {/* Top HUD */}
      <div className="pg-intro-hud-top">
        <div className="pg-intro-brand-pill">
          <span className="pg-intro-dot" />
          <Shield size={14} color="#22d3ee" />
          <span>PHISHGUARD NEXUS SOC • PROJECT OMEGA</span>
        </div>

        <IntroControls
          muted={muted}
          onToggleMute={toggleMute}
          onSkip={skipIntro}
        />
      </div>

      {/* Center Stage Spatial HUD */}
      <div className="pg-intro-center">
        <div className="pg-intro-stage-card">
          <div className="pg-intro-phase-badge">
            SCENE {currentPhase.code} • {currentPhase.tag}
          </div>

          <PhaseVisuals phaseId={currentPhase.id} elapsed={elapsed} />

          <div>
            <h2 className="pg-intro-title">{currentPhase.title}</h2>
            <p className="pg-intro-subtitle" style={{ marginTop: '8px' }}>
              {currentPhase.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom 8-Scene Timeline Progress */}
      <IntroProgress
        currentPhase={currentPhase}
        elapsed={elapsed}
        progressPct={progressPct}
      />
    </div>
  );
}
