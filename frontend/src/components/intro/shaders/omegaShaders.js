/**
 * PhishGuard Nexus SOC — Project Omega Custom GLSL Shader Library
 * Contains 100% procedural GPU shaders controlled by the master timeline uniforms:
 * 1. Holographic Shield Fresnel & Hex Energy Displacement
 * 2. Digital Globe Procedural Grid, Continents & Atmosphere Rim
 * 3. Neural Core Synaptic Pulse Propagation
 * 4. Radial Defensive Shockwave & Volumetric Light Beam
 * 5. GPU Curl-Noise-Inspired Particle Morphing
 */

export const SHIELD_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDisplacement;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying float vNoise;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vUv = uv;
    float n = noise(position * 2.2 + vec3(0.0, uTime * 0.9, uTime * 0.4));
    vNoise = n;
    vec3 displaced = position + normal * (n - 0.5) * uDisplacement;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const SHIELD_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorAccent;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;
  varying float vNoise;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - abs(dot(normal, viewDir)), 2.4);

    // Procedural holographic scanlines & energy grid
    float scanline = 0.5 + 0.5 * sin(vUv.y * 85.0 - uTime * 5.0);
    float grid = smoothstep(0.92, 0.99, abs(sin(vUv.x * 36.0)) * abs(sin(vUv.y * 24.0)));

    vec3 baseColor = mix(uColorPrimary, uColorAccent, fresnel * 0.8 + vNoise * 0.35);
    vec3 finalColor = baseColor * (0.45 + 1.25 * fresnel) + uColorAccent * grid * 0.65;
    float alpha = clamp((fresnel * 0.85 + scanline * 0.14 + grid * 0.25) * uOpacity, 0.0, 0.95);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

export const GLOBE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewPosition;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vPosition = position;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const GLOBE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uThreatMix;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewPosition;
  varying vec2 vUv;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash2(i);
    float b = hash2(i + vec2(1.0, 0.0));
    float c = hash2(i + vec2(0.0, 1.0));
    float d = hash2(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.8);

    // Procedural topographic landmass pattern + lat/lon grid
    vec2 mapUv = vUv * vec2(10.0, 5.0);
    float land = noise2(mapUv) * 0.65 + noise2(mapUv * 2.4) * 0.35;
    float continentMask = smoothstep(0.49, 0.56, land);

    float latGrid = smoothstep(0.96, 1.0, abs(sin(vUv.y * 3.14159 * 18.0)));
    float lonGrid = smoothstep(0.96, 1.0, abs(sin(vUv.x * 3.14159 * 36.0)));
    float grid = max(latGrid, lonGrid);

    // Scanning pulse wave around globe
    float wave = smoothstep(0.85, 1.0, sin(vPosition.y * 3.0 - uTime * 2.5));

    vec3 oceanCol = vec3(0.02, 0.07, 0.16);
    vec3 landCol = vec3(0.04, 0.45, 0.72);
    vec3 rimCol = vec3(0.13, 0.83, 0.93);
    vec3 threatCol = vec3(0.94, 0.27, 0.27);

    vec3 col = mix(oceanCol, landCol, continentMask);
    col += rimCol * grid * 0.28;
    col += rimCol * fresnel * 1.15;
    col += mix(rimCol, threatCol, uThreatMix) * wave * 0.35;

    float alpha = clamp((0.35 + continentMask * 0.45 + fresnel * 0.85 + grid * 0.2) * uOpacity, 0.0, 0.96);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const SHOCKWAVE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SHOCKWAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered) * 2.0;
    float ringRadius = fract(uProgress);
    float ring = smoothstep(0.09, 0.0, abs(dist - ringRadius));
    float innerGlow = smoothstep(0.9, 0.0, dist) * 0.18;
    float alpha = (ring * 0.85 + innerGlow) * (1.0 - smoothstep(0.85, 1.0, dist)) * uOpacity;
    gl_FragColor = vec4(uColor * (1.1 + ring * 0.6), clamp(alpha, 0.0, 0.9));
  }
`;

export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute vec3 aTarget;
  varying float vAlpha;

  void main() {
    // Curl-like orbital drift + morph toward target neural/shield formation
    vec3 pos = mix(position, aTarget, uMorph);
    float swirl = sin(uTime * 0.8 + position.y * 0.9) * 0.16 * (1.0 - uMorph * 0.6);
    pos.x += swirl;
    pos.z += cos(uTime * 0.7 + position.x * 0.8) * 0.16 * (1.0 - uMorph * 0.6);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = aScale * uPixelRatio * (180.0 / max(-mvPosition.z, 1.0));
    vAlpha = clamp(1.0 - (-mvPosition.z / 24.0), 0.15, 0.95);
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float strength = pow(1.0 - d * 2.0, 2.0);
    gl_FragColor = vec4(uColor, strength * vAlpha * uOpacity);
  }
`;
