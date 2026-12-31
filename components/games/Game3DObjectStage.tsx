"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type Game3DVariant =
  | "atom"
  | "globe"
  | "prism"
  | "cryptex"
  | "gears"
  | "math-core";

interface Game3DObjectStageProps {
  variant: Game3DVariant;
  streak?: number;
  pulse?: "idle" | "correct" | "wrong";
  label?: string;
  className?: string;
}

function createEarthHologramTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
    oceanGrad.addColorStop(0, "#0b2447");
    oceanGrad.addColorStop(0.5, "#06152b");
    oceanGrad.addColorStop(1, "#0b2447");
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(100, 210, 255, 0.18)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += w / 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const drawPoly = (pts: Array<[number, number]>) => {
      ctx.beginPath();
      pts.forEach(([lon, lat], idx) => {
        const px = ((lon + 180) / 360) * w;
        const py = ((90 - lat) / 180) * h;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    ctx.fillStyle = "#1668b2";
    ctx.strokeStyle = "#ffa365";
    ctx.lineWidth = 1.4;

    drawPoly([
      [-165, 65], [-135, 70], [-95, 72], [-65, 58], [-70, 42], [-82, 26],
      [-98, 22], [-112, 24], [-125, 44], [-145, 58],
    ]);
    drawPoly([
      [-80, 10], [-62, 10], [-36, -6], [-40, -22], [-56, -38], [-74, -42], [-78, -12],
    ]);
    drawPoly([
      [-10, 36], [10, 44], [-4, 58], [16, 70], [42, 66], [44, 48], [26, 40],
    ]);
    drawPoly([
      [-16, 34], [10, 37], [32, 32], [50, 12], [40, -14], [26, -34], [14, -26], [8, 4], [-16, 14],
    ]);
    drawPoly([
      [28, 42], [44, 68], [95, 75], [142, 68], [168, 64], [140, 44], [122, 32], [100, 4], [78, 8], [62, 24],
    ]);
    drawPoly([
      [114, -22], [130, -12], [148, -18], [152, -36], [134, -36], [116, -34],
    ]);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGearGeometry(outerR: number, innerR: number, teeth: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  const toothH = (outerR - innerR) * 0.45;
  const rootR = outerR - toothH;

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.2;
    const a2 = a0 + step * 0.3;
    const a3 = a0 + step * 0.7;
    const a4 = a0 + step * 0.8;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR * 0.48, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function Game3DObjectStage({
  variant,
  streak = 0,
  pulse = "idle",
  label,
  className = "",
}: Game3DObjectStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const stateRef = useRef<{
    streak: number;
    pulse: "idle" | "correct" | "wrong";
    pulseUntil: number;
  }>({ streak: 0, pulse: "idle", pulseUntil: 0 });

  useEffect(() => {
    stateRef.current.streak = streak;
    if (pulse !== "idle") {
      stateRef.current.pulse = pulse;
      stateRef.current.pulseUntil = performance.now() + 720;
    }
  }, [pulse, streak]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = Math.max(container.clientWidth, 180);
    const height = Math.max(container.clientHeight, 84);
    const isMobile = width < 640;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      queueMicrotask(() => setUnavailable(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.35));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "pan-y";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 0.25, 4.9);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x0b1020, 1.0));
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const accentLight = new THREE.PointLight(0xffa365, 2.6, 12);
    accentLight.position.set(-3, 1.2, 3);
    scene.add(accentLight);

    const root = new THREE.Group();
    scene.add(root);

    const extraDisposables: Array<{ dispose: () => void }> = [];
    const orbiters: Array<{ obj: THREE.Object3D; speedX: number; speedY: number; speedZ: number }> = [];

    if (variant === "atom") {
      const protonMat = new THREE.MeshStandardMaterial({
        color: 0xffa365,
        emissive: 0xff7722,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.3,
      });
      const neutronMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.8,
        roughness: 0.2,
      });
      const nucGeo = new THREE.SphereGeometry(0.18, 16, 14);
      const offsets: Array<[number, number, number]> = [
        [0, 0, 0], [0.18, 0.12, 0.08], [-0.18, -0.1, 0.1], [0.1, -0.18, -0.12], [-0.12, 0.16, -0.12],
      ];
      offsets.forEach(([x, y, z], i) => {
        const s = new THREE.Mesh(nucGeo, i % 2 === 0 ? protonMat : neutronMat);
        s.position.set(x, y, z);
        root.add(s);
      });
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x64d2ff, transparent: true, opacity: 0.78 });
      const elecGeo = new THREE.SphereGeometry(0.08, 12, 10);
      const elecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (let i = 0; i < 3; i += 1) {
        const g = new THREE.Group();
        const r = 1.05 + i * 0.22;
        g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 8, 36), ringMat));
        const e = new THREE.Mesh(elecGeo, elecMat);
        e.position.set(r, 0, 0);
        g.add(e);
        g.rotation.set(0.55 + i * 0.45, 0, -0.4 + i * 0.6);
        root.add(g);
        orbiters.push({ obj: g, speedX: 0, speedY: 0, speedZ: 1.2 + i * 0.4 });
      }
    } else if (variant === "globe") {
      const tex = createEarthHologramTexture();
      extraDisposables.push(tex);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 24, 16),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.2 }),
      );
      root.add(globe);
      orbiters.push({ obj: globe, speedX: 0, speedY: 0.55, speedZ: 0 });
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(1.27, 20, 14),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.BackSide }),
      );
      root.add(atmo);
      const satRing = new THREE.Group();
      satRing.add(
        new THREE.Mesh(
          new THREE.TorusGeometry(1.55, 0.015, 8, 56),
          new THREE.MeshBasicMaterial({ color: 0xffa365, transparent: true, opacity: 0.65 }),
        ),
      );
      const sat = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.11),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      sat.position.set(1.55, 0, 0);
      satRing.add(sat);
      satRing.rotation.set(0.55, 0, 0.3);
      root.add(satRing);
      orbiters.push({ obj: satRing, speedX: 0, speedY: 0, speedZ: 0.9 });
    } else if (variant === "prism") {
      const prism = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.86, 0),
        new THREE.MeshStandardMaterial({
          color: 0xffa365,
          emissive: 0x803500,
          emissiveIntensity: 0.35,
          metalness: 0.45,
          roughness: 0.16,
        }),
      );
      root.add(prism);
      orbiters.push({ obj: prism, speedX: 0.35, speedY: 0.85, speedZ: 0 });
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(1.22, 0.025, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
      );
      ringA.rotation.set(1.1, 0.3, 0);
      root.add(ringA);
      orbiters.push({ obj: ringA, speedX: 0, speedY: 0, speedZ: 0.8 });
      const ringB = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.018, 10, 48),
        new THREE.MeshBasicMaterial({ color: 0xffa365, transparent: true, opacity: 0.62 }),
      );
      ringB.rotation.set(0.5, -0.7, 0.4);
      root.add(ringB);
      orbiters.push({ obj: ringB, speedX: 0, speedY: 0, speedZ: -0.65 });
    } else if (variant === "cryptex") {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.54, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0a4a7a, emissiveIntensity: 0.6, metalness: 0.35, roughness: 0.12 }),
      );
      root.add(core);
      orbiters.push({ obj: core, speedX: 0.4, speedY: 0.9, speedZ: 0 });
      const matA = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
      const matB = new THREE.MeshStandardMaterial({ color: 0xffa365, metalness: 0.8, roughness: 0.24 });
      for (let i = 0; i < 3; i += 1) {
        const rg = new THREE.Group();
        const r = 0.84 + i * 0.25;
        rg.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 12, 48), i % 2 === 0 ? matA : matB));
        for (let k = 0; k < 4; k += 1) {
          const ang = (k * Math.PI) / 2;
          const stud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), i % 2 === 0 ? matB : matA);
          stud.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0);
          rg.add(stud);
        }
        rg.rotation.set(i * 0.55, i * 0.3, i * 0.4);
        root.add(rg);
        orbiters.push({ obj: rg, speedX: 0, speedY: i % 2 === 0 ? 0.55 : -0.45, speedZ: 0.45 });
      }
    } else if (variant === "gears") {
      const g1 = new THREE.Mesh(
        createGearGeometry(0.95, 0.62, 10, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xffa365, metalness: 0.78, roughness: 0.24 }),
      );
      g1.position.set(-0.78, 0.06, 0);
      root.add(g1);
      const g2 = new THREE.Mesh(
        createGearGeometry(0.68, 0.44, 8, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.82, roughness: 0.24 }),
      );
      g2.position.set(0.75, -0.06, 0);
      g2.rotation.z = Math.PI / 8;
      root.add(g2);
      orbiters.push({ obj: g1, speedX: 0, speedY: 0, speedZ: 0.95 });
      orbiters.push({ obj: g2, speedX: 0, speedY: 0, speedZ: -1.19 });
    } else {
      // math-core
      const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.68, 0.19, 40, 8),
        new THREE.MeshStandardMaterial({ color: 0xffa365, metalness: 0.72, roughness: 0.2 }),
      );
      root.add(knot);
      orbiters.push({ obj: knot, speedX: 0.35, speedY: 0.65, speedZ: 0 });
      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.32, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.22 }),
      );
      root.add(cage);
      orbiters.push({ obj: cage, speedX: -0.15, speedY: -0.25, speedZ: 0 });
    }

    let dragYaw = 0;
    let pointerDown = false;
    let lastX = 0;
    const canvas = renderer.domElement;

    const onDown = (e: PointerEvent) => {
      pointerDown = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!pointerDown) return;
      dragYaw += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      pointerDown = false;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderMs = 0;
    const minFrameMs = isMobile ? 33 : 0;
    let isVisible = true;
    const targetScale = new THREE.Vector3(1, 1, 1);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !isVisible) {
        lastTime = now;
        return;
      }
      if (minFrameMs > 0 && now - lastRenderMs < minFrameMs) {
        return;
      }
      lastRenderMs = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = stateRef.current;
      const speedBoost = prefersReducedMotion ? 0 : 1 + Math.min(s.streak, 8) * 0.16;
      const inPulse = now < s.pulseUntil;

      if (inPulse) {
        accentLight.color.setHex(s.pulse === "correct" ? 0x30d158 : 0xff453a);
        accentLight.intensity = 4.2;
        const shake = !prefersReducedMotion && s.pulse === "wrong" ? Math.sin(now * 0.06) * 0.08 : 0;
        root.position.x = shake;
        const scale = !prefersReducedMotion && s.pulse === "correct" ? 1.09 : 0.96;
        targetScale.set(scale, scale, scale);
        root.scale.lerp(targetScale, dt * 12);
      } else {
        accentLight.color.setHex(0xffa365);
        accentLight.intensity = 2.6;
        root.position.x = 0;
        targetScale.set(1, 1, 1);
        root.scale.lerp(targetScale, dt * 10);
      }

      root.rotation.y = dragYaw + (prefersReducedMotion ? 0 : Math.sin(now * 0.0007) * 0.12);

      for (const orb of orbiters) {
        orb.obj.rotation.x += orb.speedX * speedBoost * dt;
        orb.obj.rotation.y += orb.speedY * speedBoost * dt;
        orb.obj.rotation.z += orb.speedZ * speedBoost * dt;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = Math.max(container.clientWidth, 180);
      const nh = Math.max(container.clientHeight, 84);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      extraDisposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [variant]);

  if (unavailable) return null;

  return (
    <div
      className={`relative shrink-0 h-[86px] sm:h-[108px] lg:h-[120px] w-full rounded-[18px] overflow-hidden bg-[linear-gradient(135deg,#0B111E_0%,#05070C_100%)] border border-white/[0.1] ${className}`}
    >
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />
      {label && (
        <span className="pointer-events-none absolute top-2 left-2.5 rounded-full bg-black/55 border border-white/12 px-2.5 py-0.5 text-[0.6875rem] font-medium text-white/80">
          {label}
        </span>
      )}
    </div>
  );
}
