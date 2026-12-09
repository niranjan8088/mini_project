/**
 * PhishGuard Nexus SOC — Project Omega 15-Second Boot Sequence Configuration
 * Defines the continuous 8-scene camera journey (0–15s), threat classifications,
 * project modules, and adaptive device quality presets.
 */

export const INTRO_DURATION_SEC = 15.0;
export const INTRO_SESSION_KEY = 'phishguard_nexus_intro_seen_v1';

export const INTRO_PHASES = [
  {
    id: 1,
    code: '01',
    start: 0.0,
    end: 2.0,
    title: 'NEXUS OMEGA',
    subtitle: 'INITIALIZING AUTONOMOUS DEFENSE CORE',
    tag: 'THE VOID AWAKENS',
    accent: '#06b6d4',
  },
  {
    id: 2,
    code: '02',
    start: 2.0,
    end: 4.0,
    title: 'NETWORK INFRASTRUCTURE',
    subtitle: 'ESTABLISHING INTELLIGENCE CHANNELS',
    tag: 'INFRASTRUCTURE AWAKENING',
    accent: '#3b82f6',
  },
  {
    id: 3,
    code: '03',
    start: 4.0,
    end: 6.0,
    title: 'GLOBAL THREAT INTELLIGENCE',
    subtitle: 'ANALYZING DIGITAL ATTACK SURFACES',
    tag: 'DIGITAL GLOBE TELEMETRY',
    accent: '#ef4444',
  },
  {
    id: 4,
    code: '04',
    start: 6.0,
    end: 8.0,
    title: 'NEXUS ARTIFICIAL INTELLIGENCE',
    subtitle: 'NEURAL ANALYSIS ENGINE ONLINE',
    tag: 'AI NEURAL CORE',
    accent: '#8b5cf6',
  },
  {
    id: 5,
    code: '05',
    start: 8.0,
    end: 10.0,
    title: 'INTELLIGENCE PROCESSING',
    subtitle: 'BEHAVIORAL ANALYSIS COMPLETE',
    tag: 'SPATIAL ANALYTICS',
    accent: '#3b82f6',
  },
  {
    id: 6,
    code: '06',
    start: 10.0,
    end: 12.0,
    title: 'NEXUS DEFENSE PROTOCOL',
    subtitle: 'PROTECTION SYSTEM INITIALIZED',
    tag: 'AUTONOMOUS DEFENSE',
    accent: '#06b6d4',
  },
  {
    id: 7,
    code: '07',
    start: 12.0,
    end: 14.0,
    title: 'NEXUS COMMAND CENTER',
    subtitle: 'ALL SOC MODULES SYNCHRONIZED',
    tag: 'COMMAND CENTER REVEAL',
    accent: '#10b981',
  },
  {
    id: 8,
    code: '08',
    start: 14.0,
    end: 15.0,
    title: 'PHISHGUARD NEXUS SOC',
    subtitle: 'AUTONOMOUS. ADAPTIVE. ALWAYS ON.',
    tag: 'CINEMATIC HANDOFF',
    accent: '#10b981',
  },
];

export const THREAT_CLASSIFICATIONS = [
  'PHISHING',
  'MALICIOUS URL',
  'SOCIAL ENGINEERING',
  'SUSPICIOUS DOMAIN',
  'CREDENTIAL THEFT',
];

export const NEXUS_MODULES = [
  'Dashboard',
  'ScannerXAI',
  'Scan History',
  'Threat Cases',
  'Threat Analytics',
  'AI Model Lab',
  'Research Lab',
  'Threat Simulator',
  'Settings',
];

export function getPhaseAtTime(elapsedSec) {
  for (let i = INTRO_PHASES.length - 1; i >= 0; i -= 1) {
    if (elapsedSec >= INTRO_PHASES[i].start) {
      return INTRO_PHASES[i];
    }
  }
  return INTRO_PHASES[0];
}

export function detectWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export function getQualityProfile() {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  if (isMobile || cores <= 2) {
    return {
      particleCount: 320,
      pixelRatio: 1,
      neuralNodes: 24,
      isMobile,
    };
  }
  return {
    particleCount: 1200,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 1.75),
    neuralNodes: 48,
    isMobile: false,
  };
}
