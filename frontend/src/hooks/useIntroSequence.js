import { useState, useEffect, useRef, useCallback } from 'react';
import {
  INTRO_DURATION_SEC,
  INTRO_SESSION_KEY,
  getPhaseAtTime,
  detectWebGLSupport,
  getQualityProfile,
} from '../utils/introConfig';
import { introAudio } from '../utils/introAudio';

/**
 * Manages the 15-second boot sequence timeline, sessionStorage gating,
 * reduced-motion handling, audio toggle, and failsafe completion.
 */
export function useIntroSequence({ forceShow = false, onComplete } = {}) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const [isVisible, setIsVisible] = useState(() => {
    if (forceShow) return true;
    if (typeof window === 'undefined') return false;
    try {
      return !sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return true;
    }
  });

  const [elapsed, setElapsed] = useState(0);
  const [isExiting, setIsExiting] = useState(false);
  const [muted, setMuted] = useState(true);
  const [webglAvailable] = useState(() => detectWebGLSupport());
  const [quality] = useState(() => getQualityProfile());

  const rafRef = useRef(null);
  const startTimeRef = useRef(null);
  const completedRef = useRef(false);

  const effectiveDuration = prefersReducedMotion ? 2.5 : INTRO_DURATION_SEC;

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;

    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }

    setIsExiting(true);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    setTimeout(() => {
      setIsVisible(false);
      introAudio.dispose();
      if (onComplete) onComplete();
    }, 550);
  }, [onComplete]);

  const skipIntro = useCallback(() => {
    finishIntro();
  }, [finishIntro]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      introAudio.setMuted(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isVisible) return undefined;

    completedRef.current = false;
    startTimeRef.current = performance.now();

    const tick = (now) => {
      const sec = Math.min((now - startTimeRef.current) / 1000, effectiveDuration);
      setElapsed(sec);

      const phase = getPhaseAtTime(
        prefersReducedMotion ? (sec / effectiveDuration) * INTRO_DURATION_SEC : sec
      );
      introAudio.playPhaseCue(phase.id);

      if (sec >= effectiveDuration) {
        finishIntro();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    // Failsafe guarantee: never leave the user stuck on loader
    const failsafeTimer = setTimeout(() => {
      finishIntro();
    }, (effectiveDuration + 2.0) * 1000);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      clearTimeout(failsafeTimer);
      introAudio.dispose();
    };
  }, [isVisible, effectiveDuration, prefersReducedMotion, finishIntro]);

  // Listen for reduced motion preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  // Keyboard accessibility: Escape skips intro
  useEffect(() => {
    if (!isVisible) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        skipIntro();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isVisible, skipIntro]);

  const timelineSeconds = prefersReducedMotion
    ? (elapsed / effectiveDuration) * INTRO_DURATION_SEC
    : elapsed;
  const currentPhase = getPhaseAtTime(timelineSeconds);
  const progressPct = Math.min(100, (elapsed / effectiveDuration) * 100);

  return {
    isVisible,
    isExiting,
    elapsed: timelineSeconds,
    progressPct,
    currentPhase,
    muted,
    toggleMute,
    skipIntro,
    webglAvailable,
    quality,
    prefersReducedMotion,
  };
}
