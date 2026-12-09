import React from 'react';
import { INTRO_DURATION_SEC, INTRO_PHASES } from '../../utils/introConfig';

export default function IntroProgress({ currentPhase, elapsed, progressPct }) {
  return (
    <div className="pg-intro-hud-bottom">
      <div className="pg-phase-steps" style={{ gridTemplateColumns: `repeat(${INTRO_PHASES.length}, 1fr)` }} aria-hidden="true">
        {INTRO_PHASES.map((phase) => {
          const isDone = phase.id < currentPhase.id;
          const isActive = phase.id === currentPhase.id;
          return (
            <div
              key={phase.id}
              className={`pg-phase-step ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`}
            />
          );
        })}
      </div>

      <div className="pg-progress-track" role="progressbar" aria-valuenow={Math.round(progressPct)} aria-valuemin={0} aria-valuemax={100}>
        <div className="pg-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="pg-intro-meta-row">
        <span>
          SCENE {currentPhase.code} / 0{INTRO_PHASES.length} — {currentPhase.tag}
        </span>
        <span>
          {elapsed.toFixed(1)}s / {INTRO_DURATION_SEC.toFixed(1)}s ({Math.round(progressPct)}%)
        </span>
      </div>
    </div>
  );
}
