import React from 'react';
import { Volume2, VolumeX, FastForward } from 'lucide-react';

export default function IntroControls({ muted, onToggleMute, onSkip }) {
  return (
    <div className="pg-intro-controls">
      <button
        type="button"
        className="pg-intro-btn"
        onClick={onToggleMute}
        aria-label={muted ? 'Enable startup audio cues' : 'Mute startup audio cues'}
        title={muted ? 'Enable Audio Cues' : 'Mute Audio Cues'}
      >
        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        <span>{muted ? 'Audio Off' : 'Audio On'}</span>
      </button>

      <button
        type="button"
        className="pg-intro-btn"
        onClick={onSkip}
        aria-label="Skip intro sequence (Escape)"
        title="Skip Intro (Esc)"
      >
        <FastForward size={14} />
        <span>Skip Intro</span>
      </button>
    </div>
  );
}
