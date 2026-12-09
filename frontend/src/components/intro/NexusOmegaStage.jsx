import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  SHIELD_VERTEX_SHADER,
  SHIELD_FRAGMENT_SHADER,
  GLOBE_VERTEX_SHADER,
  GLOBE_FRAGMENT_SHADER,
  SHOCKWAVE_VERTEX_SHADER,
  SHOCKWAVE_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
  PARTICLE_FRAGMENT_SHADER,
} from './shaders/omegaShaders';

/**
 * NEXUS OMEGA — Continuous 3D Autonomous Defense Core
 * One uninterrupted 15-second camera journey through 8 choreographed 3D scenes:
 * Particle Void -> Instanced Network Infrastructure -> Shader Digital Globe ->
 * AI Neural Core -> Spatial Intelligence -> Defensive Shield & Shockwave ->
 * Command Center Convergence -> Camera Fly-Through Handoff.
 */
export default function NexusOmegaStage({ sceneId, elapsed, quality, isExiting }) {
  const containerRef = useRef(null);
  const stateRef = useRef({ sceneId, elapsed, isExiting });
  const pointerRef = useRef({ x: 0, y: 0 });
  const camTargetRef = useRef({ z: 12.5, fov: 52 });

  useEffect(() => {
    stateRef.current = { sceneId, elapsed, isExiting };
  }, [sceneId, elapsed, isExiting]);

  // GSAP Camera Choreography keyed to the 8-scene master timeline
  useEffect(() => {
    const camZMap = {
      1: 7.4,
      2: 6.2,
      3: 5.8,
      4: 4.5,
      5: 5.6,
      6: 6.4,
      7: 8.2,
      8: 0.7,
    };
    const targetZ = isExiting ? 0.5 : camZMap[sceneId] ?? 6.4;
    gsap.to(camTargetRef.current, {
      z: targetZ,
      duration: sceneId === 8 || isExiting ? 0.85 : 1.6,
      ease: sceneId === 8 || isExiting ? 'power3.in' : 'power2.inOut',
    });
  }, [sceneId, isExiting]);

  useEffect(() => {
    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    let frameId;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.042);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 100);
    camera.position.set(0, 0, 12.5);

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !quality?.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(quality?.pixelRatio || 1);
    container.appendChild(renderer.domElement);

    // ─── 1. GPU Morphing Particle Universe ────────────────────────────────
    const pCount = quality?.isMobile ? 360 : 1200;
    const pPos = new Float32Array(pCount * 3);
    const pTarget = new Float32Array(pCount * 3);
    const pScale = new Float32Array(pCount);

    for (let i = 0; i < pCount; i += 1) {
      // Initial cosmic void distribution
      pPos[i * 3] = (Math.random() - 0.5) * 22;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 18;

      // Target spherical/neural formation
      const phi = Math.acos(1 - (2 * (i + 0.5)) / pCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const rad = 2.0 + (i % 5) * 0.28;
      pTarget[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      pTarget[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
      pTarget[i * 3 + 2] = rad * Math.cos(phi);

      pScale[i] = 0.6 + Math.random() * 1.4;
    }

    const particleGeom = new THREE.BufferGeometry();
    particleGeom.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    particleGeom.setAttribute('aTarget', new THREE.BufferAttribute(pTarget, 3));
    particleGeom.setAttribute('aScale', new THREE.BufferAttribute(pScale, 1));

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uPixelRatio: { value: quality?.pixelRatio || 1 },
        uColor: { value: new THREE.Color(0x22d3ee) },
        uOpacity: { value: 0.85 },
      },
    });
    const particlePoints = new THREE.Points(particleGeom, particleMat);
    scene.add(particlePoints);

    // ─── 2. Instanced Network Infrastructure (Scene 02) ──────────────────
    const nodeTotal = quality?.isMobile ? 64 : 140;
    const nodeGeom = new THREE.IcosahedronGeometry(0.06, 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeom, nodeMat, nodeTotal);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < nodeTotal; i += 1) {
      const angle = (i / nodeTotal) * Math.PI * 10;
      const radius = 3.2 + (i % 7) * 0.55;
      dummy.position.set(
        Math.cos(angle) * radius,
        ((i % 9) - 4) * 0.65,
        Math.sin(angle) * radius
      );
      dummy.updateMatrix();
      instancedNodes.setMatrixAt(i, dummy.matrix);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    scene.add(instancedNodes);

    // ─── 3. Digital Threat Globe (Scene 03) ──────────────────────────────
    const globeGeom = new THREE.SphereGeometry(1.75, 48, 48);
    const globeMat = new THREE.ShaderMaterial({
      vertexShader: GLOBE_VERTEX_SHADER,
      fragmentShader: GLOBE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
        uThreatMix: { value: 0.7 },
      },
    });
    const globeMesh = new THREE.Mesh(globeGeom, globeMat);
    scene.add(globeMesh);

    // Threat & Defense orbital arcs around Globe
    const arcGroup = new THREE.Group();
    const arcConfigs = [
      { rx: 0.4, ry: 0.2, color: 0xef4444, r: 1.95 },
      { rx: -0.6, ry: 0.8, color: 0xef4444, r: 2.02 },
      { rx: 1.1, ry: -0.4, color: 0x06b6d4, r: 2.08 },
      { rx: -0.2, ry: 1.3, color: 0x22d3ee, r: 2.15 },
    ];
    const arcMats = [];
    arcConfigs.forEach((cfg) => {
      const ag = new THREE.TorusGeometry(cfg.r, 0.012, 8, 80, Math.PI * 1.15);
      const am = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.0,
      });
      arcMats.push(am);
      const mesh = new THREE.Mesh(ag, am);
      mesh.rotation.set(cfg.rx, cfg.ry, 0);
      arcGroup.add(mesh);
    });
    scene.add(arcGroup);

    // ─── 4. AI Neural Core (Scene 04) ────────────────────────────────────
    const neuralGeom = new THREE.IcosahedronGeometry(1.45, 2);
    const neuralMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.0,
    });
    const neuralMesh = new THREE.Mesh(neuralGeom, neuralMat);
    scene.add(neuralMesh);

    // ─── 5. Holographic Shield Shader & Energy Rings (Scene 01, 06–08) ────
    const shieldGeom = new THREE.IcosahedronGeometry(1.92, 3);
    const shieldMat = new THREE.ShaderMaterial({
      vertexShader: SHIELD_VERTEX_SHADER,
      fragmentShader: SHIELD_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDisplacement: { value: 0.14 },
        uOpacity: { value: 0.35 },
        uColorPrimary: { value: new THREE.Color(0x0284c7) },
        uColorAccent: { value: new THREE.Color(0x22d3ee) },
      },
    });
    const shieldMesh = new THREE.Mesh(shieldGeom, shieldMat);
    scene.add(shieldMesh);

    // Dual Command Center Rings
    const ringGeom1 = new THREE.TorusGeometry(2.55, 0.018, 12, 110);
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.45 });
    const ring1 = new THREE.Mesh(ringGeom1, ringMat1);
    ring1.rotation.x = Math.PI / 2.5;
    scene.add(ring1);

    const ringGeom2 = new THREE.TorusGeometry(3.05, 0.014, 12, 110);
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, transparent: true, opacity: 0.35 });
    const ring2 = new THREE.Mesh(ringGeom2, ringMat2);
    ring2.rotation.y = Math.PI / 3.2;
    scene.add(ring2);

    // ─── 6. Radial Plasma Shockwave Plane (Scene 06) ─────────────────────
    const shockGeom = new THREE.PlaneGeometry(11, 11);
    const shockMat = new THREE.ShaderMaterial({
      vertexShader: SHOCKWAVE_VERTEX_SHADER,
      fragmentShader: SHOCKWAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOpacity: { value: 0 },
        uColor: { value: new THREE.Color(0x22d3ee) },
      },
    });
    const shockPlane = new THREE.Mesh(shockGeom, shockMat);
    shockPlane.position.z = -0.4;
    scene.add(shockPlane);

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      const { sceneId: activeScene, elapsed: sec } = stateRef.current;

      // Smooth camera Z + restrained mouse parallax
      camera.position.z += (camTargetRef.current.z - camera.position.z) * 0.08;
      const targetCamX = pointerRef.current.x * 0.42;
      const targetCamY = pointerRef.current.y * 0.28;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.lookAt(0, 0, 0);

      // Update global shader time
      particleMat.uniforms.uTime.value = t;
      globeMat.uniforms.uTime.value = t;
      shieldMat.uniforms.uTime.value = t;
      shockMat.uniforms.uTime.value = t;

      // Scene-choreographed shader & geometry transitions
      // Morph particles into core during Scenes 4–7
      const morphTarget = activeScene >= 4 && activeScene <= 7 ? 0.72 : activeScene === 8 ? 0.1 : 0.25;
      particleMat.uniforms.uMorph.value += (morphTarget - particleMat.uniforms.uMorph.value) * 0.04;
      particlePoints.rotation.y = t * 0.06;

      // Scene 2: Instanced network infrastructure visibility
      const netOp = activeScene === 2 ? 0.85 : activeScene === 3 ? 0.35 : 0.12;
      nodeMat.opacity += (netOp - nodeMat.opacity) * 0.06;
      instancedNodes.rotation.y = t * 0.14;

      // Scene 3: Digital Globe & threat arcs
      const globeOp = activeScene === 3 ? 0.95 : activeScene === 2 ? 0.2 : 0.0;
      globeMat.uniforms.uOpacity.value += (globeOp - globeMat.uniforms.uOpacity.value) * 0.07;
      globeMesh.rotation.y = t * 0.28;
      arcGroup.rotation.y = -t * 0.42;
      arcGroup.rotation.z = t * 0.18;
      arcMats.forEach((m) => {
        const targetArc = activeScene === 3 ? 0.78 : activeScene === 6 ? 0.35 : 0.0;
        m.opacity += (targetArc - m.opacity) * 0.07;
      });

      // Scene 4: AI Neural Core
      const neuralOp = activeScene === 4 ? 0.65 : activeScene === 5 ? 0.32 : 0.08;
      neuralMat.opacity += (neuralOp - neuralMat.opacity) * 0.07;
      neuralMesh.rotation.y = -t * 0.38;
      neuralMesh.rotation.x = Math.sin(t * 0.5) * 0.25;

      // Scene 6–8: Holographic Defensive Shield & Shockwave
      const shieldOp = activeScene === 1 ? 0.48 : activeScene >= 6 ? 0.88 : 0.16;
      shieldMat.uniforms.uOpacity.value += (shieldOp - shieldMat.uniforms.uOpacity.value) * 0.06;
      shieldMat.uniforms.uDisplacement.value = activeScene === 6 ? 0.22 : 0.09;
      if (activeScene >= 7) {
        shieldMat.uniforms.uColorAccent.value.setHex(0x10b981);
      } else {
        shieldMat.uniforms.uColorAccent.value.setHex(0x22d3ee);
      }
      shieldMesh.rotation.y = t * 0.32;

      const shockOp = activeScene === 6 ? 0.9 : activeScene === 1 ? 0.35 : 0.0;
      shockMat.uniforms.uOpacity.value += (shockOp - shockMat.uniforms.uOpacity.value) * 0.08;
      shockMat.uniforms.uProgress.value = (sec % 2.0) / 2.0;

      ring1.rotation.z = t * 0.45;
      ring2.rotation.z = -t * 0.35;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener('resize', onResize);
      gsap.killTweensOf(camTargetRef.current);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss?.();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [quality]);

  return <div ref={containerRef} className="pg-intro-webgl-wrap" aria-hidden="true" />;
}
