"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useOxyain } from "@/components/providers/OxyainProvider";
import type { QuizQuestion } from "@/lib/oxyain-data";
import { soundFX } from "@/lib/game/sound";
import {
  computeAdaptiveFov,
  createStudioScene,
  disposeStudioRig,
} from "@/lib/game/three-studio";
import {
  SFArrowCounterClockwiseIcon,
  SFBrainIcon,
  SFCheckSealIcon,
  SFChevronDownIcon,
  SFChevronLeftIcon,
  SFChevronUpIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFTrophyIcon,
  SFXMarkIcon,
} from "@/components/icons/SFSymbols";

export type SubjectWorldTheme = "science" | "logic" | "geography" | "word";

interface SubjectWorld3DArenaProps {
  gameSlug: string;
  gameTitle: string;
  xpReward: number;
  theme: SubjectWorldTheme;
  questions: QuizQuestion[];
}

const THEME_COPY: Record<
  SubjectWorldTheme,
  { badge: string; blurb: string; cta: string; accentHex: string }
> = {
  science: {
    badge: "3D Quantum Orrery",
    blurb:
      "Inspect a live 3D atomic reactor. Build streaks to unlock excited electron shells and harmonic orbit speeds.",
    cta: "Launch 3D Quantum Lab",
    accentHex: "#0A84FF",
  },
  logic: {
    badge: "3D Cryptex Vault",
    blurb:
      "Decode deductive logic to align interlocking titanium gimbal rings and unlock the central sapphire prism.",
    cta: "Unlock 3D Cryptex",
    accentHex: "#5E5CE6",
  },
  geography: {
    badge: "3D Global Hologram",
    blurb:
      "Spin the illuminated 3D Earth holographic globe with live orbital telemetry across Silk Road and world capitals.",
    cta: "Explore 3D Earth",
    accentHex: "#30D158",
  },
  word: {
    badge: "3D Lexical Prism",
    blurb:
      "Crystallize vocabulary streaks inside an iridescent refracting prism rig with kinetic holographic orbital rings.",
    cta: "Enter 3D Prism",
    accentHex: "#64D2FF",
  },
};

function createEarthHologramTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep oceanic abyssal base
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
    oceanGrad.addColorStop(0, "#0b2447");
    oceanGrad.addColorStop(0.5, "#06152b");
    oceanGrad.addColorStop(1, "#0b2447");
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, w, h);

    // Latitude & Longitude graticule grid
    ctx.strokeStyle = "rgba(100, 210, 255, 0.14)";
    ctx.lineWidth = 1.2;
    for (let x = 0; x <= w; x += w / 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += h / 9) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Simplified crisp stylized continental landmasses (lon/lat -> px)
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
    ctx.strokeStyle = "#64d2ff";
    ctx.lineWidth = 2;

    // North America
    drawPoly([
      [-165, 65], [-135, 70], [-95, 72], [-65, 58], [-70, 42], [-82, 26],
      [-98, 22], [-105, 16], [-112, 24], [-125, 44], [-145, 58],
    ]);
    // South America
    drawPoly([
      [-80, 10], [-62, 10], [-36, -6], [-40, -22], [-56, -38], [-68, -54],
      [-74, -42], [-78, -12],
    ]);
    // Europe
    drawPoly([
      [-10, 36], [4, 44], [-4, 58], [16, 70], [42, 66], [44, 48], [26, 40],
      [12, 38],
    ]);
    // Africa
    drawPoly([
      [-16, 34], [10, 37], [32, 32], [50, 12], [40, -14], [26, -34],
      [14, -26], [8, 4], [-16, 14],
    ]);
    // Eurasia / Asia
    drawPoly([
      [28, 42], [44, 68], [95, 75], [142, 68], [168, 64], [140, 44], [122, 32],
      [108, 16], [100, 4], [78, 8], [62, 24], [38, 32],
    ]);
    // Australia
    drawPoly([
      [114, -22], [130, -12], [148, -18], [152, -36], [134, -36], [116, -34],
    ]);
    // Polar caps band
    ctx.fillStyle = "rgba(186, 230, 253, 0.35)";
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 22, w, 22);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function SubjectWorld3DArena({
  gameSlug,
  gameTitle,
  xpReward,
  theme,
  questions,
}: SubjectWorld3DArenaProps) {
  const { recordGameSession } = useOxyain();
  const copy = THEME_COPY[theme];

  const [isOpen, setIsOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [deckCollapsed, setDeckCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const xpAwardedRef = useRef(false);

  const fxRef = useRef<{
    streak: number;
    progress: number;
    boostUntil: number;
    wobbleUntil: number;
    questionIdx: number;
  }>({
    streak: 0,
    progress: 0,
    boostUntil: 0,
    wobbleUntil: 0,
    questionIdx: 0,
  });

  const activeQuestion = useMemo(() => questions[index], [index, questions]);

  useEffect(() => {
    fxRef.current.streak = streak;
    fxRef.current.questionIdx = index;
    fxRef.current.progress =
      questions.length > 0 ? correctCount / questions.length : 0;
  }, [correctCount, index, questions.length, streak]);

  const startSession = useCallback(() => {
    xpAwardedRef.current = false;
    setIndex(0);
    setSelected(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setFinished(false);
    setDeckCollapsed(false);
    setEarnedXp(0);
    fxRef.current = {
      streak: 0,
      progress: 0,
      boostUntil: 0,
      wobbleUntil: 0,
      questionIdx: 0,
    };
    setIsOpen(true);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!activeQuestion || selected !== null || finished) return;
      setSelected(optIdx);

      const isCorrect = optIdx === activeQuestion.correctIndex;
      const now = performance.now();

      if (isCorrect) {
        const nextStreak = streak + 1;
        const pts = 150 + nextStreak * 30;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((c) => c + 1);
        setScore((s) => s + pts);
        fxRef.current.boostUntil = now + 1100;
        soundFX.playCorrectBoost(nextStreak);
      } else {
        setStreak(0);
        setScore((s) => s + 25);
        fxRef.current.wobbleUntil = now + 700;
        soundFX.playWrongStumble();
      }
    },
    [activeQuestion, finished, selected, streak]
  );

  const handleNextQuestion = useCallback(() => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      soundFX.playVictoryFanfare(correctCount >= Math.ceil(questions.length * 0.6));

      if (!xpAwardedRef.current) {
        xpAwardedRef.current = true;
        const awarded = Math.max(85, Math.round(xpReward * 0.8 + score / 16));
        setEarnedXp(awarded);
        void recordGameSession({
          slug: gameSlug,
          mode: "game3d",
          score,
          bestStreak,
          accuracy:
            questions.length > 0
              ? Math.round((correctCount / questions.length) * 100)
              : undefined,
          xpEarned: awarded,
        });
      }
    } else {
      setSelected(null);
      setIndex((i) => i + 1);
    }
  }, [
    bestStreak,
    correctCount,
    gameSlug,
    index,
    questions.length,
    recordGameSession,
    score,
    xpReward,
  ]);

  // Keyboard shortcuts (1-4 answer, Enter/Space next)
  useEffect(() => {
    if (!isOpen || finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (selected === null && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        handleSelectOption(Number(e.key) - 1);
      } else if (selected !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, handleNextQuestion, handleSelectOption, isOpen, selected]);

  // WebGL Interactive 3D World
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const container = stageRef.current;

    let rig: ReturnType<typeof createStudioScene>;
    try {
      rig = createStudioScene(container, {
        backgroundHex: 0x050912,
        fogDensity: 0.016,
        baseFov: 46,
        touchAction: "none",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("WebGL hardware acceleration unavailable on this device.")
      );
      return;
    }

    const { scene, camera, renderer, prefersReducedMotion } = rig;
    const extraDisposables: Array<{ dispose: () => void }> = [];

    const centerpiece = new THREE.Group();
    scene.add(centerpiece);

    const accentPoint = new THREE.PointLight(
      new THREE.Color(copy.accentHex),
      2.6,
      14
    );
    accentPoint.position.set(0, 1.5, 2.5);
    scene.add(accentPoint);

    // Floating bokeh stars
    const ptPositions = new Float32Array(140 * 3);
    for (let i = 0; i < 140; i += 1) {
      const th = i * 2.3999;
      const rad = 4.2 + (i % 7) * 0.85;
      ptPositions[i * 3] = Math.cos(th) * rad;
      ptPositions[i * 3 + 1] = ((i % 11) - 5) * 0.9;
      ptPositions[i * 3 + 2] = Math.sin(th) * rad - 1;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(ptPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0x93c5fd,
        size: 0.05,
        transparent: true,
        opacity: 0.5,
      })
    );
    scene.add(stars);

    // Per-theme animated refs
    const orbiters: Array<{
      ring: THREE.Group;
      speed: number;
      tiltX: number;
      tiltZ: number;
    }> = [];
    let coreMesh: THREE.Object3D | null = null;

    if (theme === "science") {
      // Cluster nucleus + glowing nucleons
      const protonMat = new THREE.MeshPhysicalMaterial({
        color: 0x0a84ff,
        emissive: 0x0040aa,
        emissiveIntensity: 0.8,
        roughness: 0.15,
        clearcoat: 1.0,
      });
      const neutronMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2,
      });
      const nuclGeo = new THREE.SphereGeometry(0.22, 18, 16);
      const offsets: Array<[number, number, number]> = [
        [0, 0, 0], [0.22, 0.16, 0.1], [-0.22, -0.12, 0.12],
        [0.14, -0.22, -0.14], [-0.16, 0.2, -0.16], [0, 0.04, 0.24],
      ];
      offsets.forEach(([ox, oy, oz], idx) => {
        const s = new THREE.Mesh(nuclGeo, idx % 2 === 0 ? protonMat : neutronMat);
        s.position.set(ox, oy, oz);
        centerpiece.add(s);
      });

      const orbTrackMat = new THREE.MeshPhysicalMaterial({
        color: 0x64d2ff,
        metalness: 0.4,
        roughness: 0.12,
        clearcoat: 1,
        transparent: true,
        opacity: 0.72,
      });
      const elecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const elecGeo = new THREE.SphereGeometry(0.11, 14, 12);

      for (let i = 0; i < 4; i += 1) {
        const ringGroup = new THREE.Group();
        const radius = 1.25 + i * 0.34;
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.022, 12, 64),
          orbTrackMat
        );
        ringGroup.add(torus);

        const electron = new THREE.Mesh(elecGeo, elecMat);
        electron.position.set(radius, 0, 0);
        ringGroup.add(electron);

        const tiltX = 0.55 + i * 0.42;
        const tiltZ = -0.35 + i * 0.52;
        ringGroup.rotation.set(tiltX, 0, tiltZ);
        centerpiece.add(ringGroup);
        orbiters.push({ ring: ringGroup, speed: 1.1 + i * 0.35, tiltX, tiltZ });
      }
    } else if (theme === "logic") {
      // Sculpted Sapphire Core Octahedron + 4 Precision Cryptex Gimbal Rings
      const crystalMat = new THREE.MeshPhysicalMaterial({
        color: 0x5e5ce6,
        emissive: 0x241f78,
        emissiveIntensity: 0.65,
        metalness: 0.25,
        roughness: 0.08,
        clearcoat: 1.0,
      });
      coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
      centerpiece.add(coreMesh);

      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.88,
        roughness: 0.22,
      });
      const titaniumMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.85,
        roughness: 0.26,
      });

      for (let i = 0; i < 4; i += 1) {
        const rg = new THREE.Group();
        const radius = 1.05 + i * 0.28;
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.055, 16, 56),
          i % 2 === 0 ? titaniumMat : brassMat
        );
        rg.add(torus);

        // 4 machined cipher studs around each ring
        for (let k = 0; k < 4; k += 1) {
          const ang = (k * Math.PI) / 2;
          const stud = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.14, 0.18),
            i % 2 === 0 ? brassMat : titaniumMat
          );
          stud.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
          stud.rotation.z = ang;
          rg.add(stud);
        }

        const tiltX = i * 0.45;
        const tiltZ = i * 0.35;
        rg.rotation.set(tiltX, 0, tiltZ);
        centerpiece.add(rg);
        orbiters.push({ ring: rg, speed: 0.75 + i * 0.2, tiltX, tiltZ });
      }
    } else if (theme === "geography") {
      // Illuminated Procedural 3D Earth Globe + Atmospheric Rim + GPS Satellites
      const earthTex = createEarthHologramTexture();
      extraDisposables.push(earthTex);

      const earthMat = new THREE.MeshPhysicalMaterial({
        map: earthTex,
        roughness: 0.34,
        metalness: 0.18,
        clearcoat: 0.75,
        clearcoatRoughness: 0.2,
      });
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(1.38, 48, 32),
        earthMat
      );
      centerpiece.add(globe);
      coreMesh = globe;

      // Subtle cobalt atmosphere shell
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(1.48, 36, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.12,
          side: THREE.BackSide,
        })
      );
      centerpiece.add(atmo);

      // Glowing beacon pin pinned on Samarkand / Eurasian belt (adjusts slightly per question)
      const pinMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x30d158 })
      );
      pinMesh.position.set(0.65, 0.78, 0.94);
      globe.add(pinMesh);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x64d2ff,
        transparent: true,
        opacity: 0.42,
      });
      for (let i = 0; i < 2; i += 1) {
        const satRing = new THREE.Group();
        satRing.add(
          new THREE.Mesh(new THREE.TorusGeometry(1.85 + i * 0.22, 0.015, 8, 64), ringMat)
        );
        const sat = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.12, 0.12),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        sat.position.set(1.85 + i * 0.22, 0, 0);
        satRing.add(sat);
        const tiltX = 0.65 + i * 0.6;
        const tiltZ = -0.3 + i * 0.75;
        satRing.rotation.set(tiltX, 0, tiltZ);
        centerpiece.add(satRing);
        orbiters.push({ ring: satRing, speed: 0.6 + i * 0.35, tiltX, tiltZ });
      }
    } else {
      // Lexical Prism Icosahedron + Counter-Rotating Cobalt Rings
      const prismMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0a4a8f,
        emissiveIntensity: 0.55,
        metalness: 0.2,
        roughness: 0.08,
        clearcoat: 1.0,
        flatShading: true,
      });
      coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.02, 0), prismMat);
      centerpiece.add(coreMesh);

      const cage = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.06, 0),
        new THREE.MeshBasicMaterial({
          color: 0xbae6fd,
          wireframe: true,
          transparent: true,
          opacity: 0.35,
        })
      );
      coreMesh.add(cage);

      const arcMat = new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2,
      });
      for (let i = 0; i < 3; i += 1) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.24, 0.025, 10, 64), arcMat));
        const tiltX = 0.4 + i * 0.55;
        const tiltZ = -0.4 + i * 0.45;
        g.rotation.set(tiltX, 0, tiltZ);
        centerpiece.add(g);
        orbiters.push({ ring: g, speed: 0.7 + i * 0.3, tiltX, tiltZ });
      }
    }

    // Touch-drag inertial inspect controls
    const canvas = renderer.domElement;
    let dragging = false;
    let prevPt = { x: 0, y: 0 };
    let rotVelX = 0;
    let rotVelY = 0;
    let manualYaw = 0;
    let manualPitch = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      prevPt = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevPt.x;
      const dy = e.clientY - prevPt.y;
      rotVelY = dx * 0.008;
      rotVelX = dy * 0.006;
      manualYaw += rotVelY;
      manualPitch = THREE.MathUtils.clamp(manualPitch + rotVelX, -0.75, 0.75);
      prevPt = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => {
      dragging = false;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const frameCameraForAspect = () => {
      const aspect = camera.aspect || 1;
      const isPortrait = aspect < 0.85;
      // Frame the 3D centerpiece dead-center inside the upper flex-1 viewport
      camera.fov = computeAdaptiveFov(44, aspect);
      camera.position.set(0, 0.25, isPortrait ? 5.2 : 4.5);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    frameCameraForAspect();

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const fx = fxRef.current;
      const isBoost = nowMs < fx.boostUntil;
      const isWobble = nowMs < fx.wobbleUntil;

      if (!dragging) {
        manualYaw += rotVelY;
        rotVelY *= Math.pow(0.04, dt);
        rotVelX *= Math.pow(0.04, dt);
        manualYaw += dt * (isBoost ? 1.4 : 0.32 + fx.streak * 0.08);
      }

      const wobbleX =
        !prefersReducedMotion && isWobble ? Math.sin(nowMs * 0.065) * 0.14 : 0;
      centerpiece.rotation.y = manualYaw;
      centerpiece.rotation.x = manualPitch + wobbleX;
      centerpiece.position.y = prefersReducedMotion
        ? 0
        : Math.sin(nowMs * 0.0015) * 0.09;

      if (coreMesh && theme !== "geography") {
        coreMesh.rotation.y += dt * (isBoost ? 2.2 : 0.6);
        coreMesh.rotation.x += dt * 0.35;
      }

      const alignBlend = theme === "logic" ? Math.min(1, fx.progress) : 0;
      orbiters.forEach((o, idx) => {
        if (theme === "logic") {
          const targetRotX = o.tiltX * (1 - alignBlend);
          const targetRotZ = o.tiltZ * (1 - alignBlend);
          o.ring.rotation.x = THREE.MathUtils.lerp(
            o.ring.rotation.x,
            targetRotX,
            dt * 3
          );
          o.ring.rotation.z = THREE.MathUtils.lerp(
            o.ring.rotation.z,
            targetRotZ + nowMs * 0.0005 * (idx % 2 === 0 ? 1 : -1) * (1 - alignBlend * 0.7),
            dt * 3
          );
        } else {
          o.ring.rotation.z +=
            dt * o.speed * (isBoost ? 2.4 : 1 + fx.streak * 0.18);
        }
      });

      accentPoint.intensity = isBoost ? 4.8 : isWobble ? 3.2 : 2.4;
      accentPoint.color.set(
        isWobble ? "#FF453A" : isBoost ? "#30D158" : copy.accentHex
      );

      stars.rotation.y += dt * 0.045;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      renderer.setSize(w, h);
      frameCameraForAspect();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      disposeStudioRig(rig, extraDisposables);
    };
  }, [copy.accentHex, isOpen, theme]);

  if (!isOpen) {
    return (
      <section
        aria-label={`${gameTitle} ${copy.badge}`}
        className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 sm:p-7 shadow-xl text-center space-y-5"
      >
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
          <SFBrainIcon className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <span className="inline-flex items-center rounded-full bg-[var(--ios-accent-tint)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ios-accent)]">
            {copy.badge}
          </span>
          <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[var(--ios-label)]">
            {gameTitle} 3D
          </h2>
          <p className="text-[14px] text-[var(--ios-label-secondary)] leading-relaxed">
            {copy.blurb}
          </p>
        </div>
        <button
          type="button"
          onClick={startSession}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-bold text-[15px] px-8 py-3.5 shadow-[0_10px_28px_rgba(10,132,255,0.35)] active:scale-95 transition-all cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>{copy.cta}</span>
        </button>
      </section>
    );
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] ios-game-stage bg-[#050912] flex flex-col overflow-hidden">
      {/* Upper Zone: Unobstructed Interactive 3D Subject Stage */}
      <div className="relative flex-1 min-h-[190px] w-full overflow-hidden">
        {webglError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-white">
            <p className="max-w-sm text-[14px] text-white/75">{webglError}</p>
          </div>
        ) : (
          <div ref={stageRef} className="h-full w-full" />
        )}

        {/* Slim Single-Row Apple Top Bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 sm:p-4 pt-safe">
          <header className="pointer-events-auto w-full max-w-3xl mx-auto rounded-2xl bg-[#090F1A]/75 backdrop-blur-2xl border border-white/15 px-2 xs:px-3 py-1.5 flex items-center justify-between gap-1.5 shadow-xl">
            <div className="flex items-center gap-1.5 xs:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Exit 3D Session"
                className="min-h-[36px] min-w-[36px] sm:px-2.5 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <SFChevronLeftIcon className="w-4 h-4" />
                <span className="hidden sm:inline text-[12px] font-semibold ml-0.5 pr-0.5">
                  Exit
                </span>
              </button>
              <div className="min-w-0 leading-tight">
                <p className="hidden sm:block text-[9px] font-semibold uppercase tracking-wider text-white/55 truncate">
                  {copy.badge}
                </p>
                <p className="text-[12px] xs:text-[13px] font-bold text-white tabular-nums truncate">
                  Q{index + 1}/{questions.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 xs:gap-1.5 shrink-0">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/10 border border-white/12 px-2 py-1 text-[11px] xs:text-[12px] font-bold tabular-nums text-white">
                <SFFlameIcon className="w-3 h-3 text-[#FF9F0A]" />
                {streak}×
              </span>
              <span className="inline-flex items-center rounded-full bg-[#0A84FF]/28 border border-[#0A84FF]/50 px-2 py-1 text-[11px] xs:text-[12px] font-bold tabular-nums text-white">
                {score}
              </span>
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? "Unmute" : "Mute"}
                className="h-9 w-9 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                {muted ? (
                  <SFSpeakerSlashIcon className="w-4 h-4 text-white/65" />
                ) : (
                  <SFSpeakerWaveIcon className="w-4 h-4" />
                )}
              </button>
            </div>
          </header>
        </div>
      </div>

      {/* Lower Zone: Compact Docked 2x2 Apple Quiz Deck (Never covers the 3D sculpture) */}
      {activeQuestion && !finished && (
        <section
          aria-label={`${gameTitle} interactive questions`}
          className="shrink-0 w-full bg-[#090F1A] border-t border-white/14 px-2.5 xs:px-3.5 sm:px-5 pt-2 pb-safe text-white shadow-[0_-10px_30px_rgba(0,0,0,0.45)]"
        >
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-white/55 truncate">
                Drag 3D model to inspect • {copy.badge}
              </p>
              <button
                type="button"
                onClick={() => setDeckCollapsed((c) => !c)}
                aria-label={deckCollapsed ? "Expand quiz" : "Minimize quiz"}
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                {deckCollapsed ? (
                  <SFChevronUpIcon className="w-4 h-4" />
                ) : (
                  <SFChevronDownIcon className="w-4 h-4" />
                )}
              </button>
            </div>

            {!deckCollapsed && (
              <div className="mt-1.5 space-y-2 pb-1">
                <h2 className="text-[13px] xs:text-[14px] sm:text-[16px] font-bold leading-snug text-white line-clamp-2">
                  {activeQuestion.prompt}
                </h2>

                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                  {activeQuestion.options.map((opt, optIdx) => {
                    const isChosen = selected === optIdx;
                    const isCorrect = optIdx === activeQuestion.correctIndex;
                    let cls =
                      "bg-white/8 hover:bg-[#0A84FF]/25 border-white/14 hover:border-[#0A84FF]/65 text-white";
                    if (selected !== null) {
                      if (isCorrect) {
                        cls =
                          "bg-[#30D158]/22 border-[#30D158] text-[#A3F7B5]";
                      } else if (isChosen) {
                        cls =
                          "bg-[#FF453A]/22 border-[#FF453A] text-[#FFB4AF]";
                      } else {
                        cls = "bg-white/4 border-white/8 text-white/45";
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={selected !== null}
                        onClick={() => handleSelectOption(optIdx)}
                        className={`min-h-[44px] w-full flex items-center gap-1.5 xs:gap-2 rounded-xl border px-2 xs:px-3 py-1.5 text-left transition-all cursor-pointer ${cls}`}
                      >
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/12 text-[10px] font-bold tabular-nums">
                          {optIdx + 1}
                        </span>
                        <span className="text-[11.5px] xs:text-[13px] font-semibold leading-tight line-clamp-2 break-words">
                          {opt}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selected !== null && (
                  <div className="rounded-xl bg-white/6 border border-white/12 px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
                      {selected === activeQuestion.correctIndex ? (
                        <SFCheckSealIcon className="w-3.5 h-3.5 shrink-0 text-[#30D158]" />
                      ) : (
                        <SFXMarkIcon className="w-3.5 h-3.5 shrink-0 text-[#FF453A]" />
                      )}
                      <span className="text-white/80 truncate">
                        {activeQuestion.explanation}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="min-h-[34px] shrink-0 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-bold text-[12px] px-4 py-1 cursor-pointer"
                    >
                      {index + 1 >= questions.length ? "Finish" : "Next →"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Finish Podium */}
      {finished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="3D Challenge Completed"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-md p-3 xs:p-4"
        >
          <div className="w-full max-w-sm rounded-[28px] bg-[#101824] border border-white/16 p-6 text-center text-white shadow-2xl space-y-5">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A84FF]/20 border border-[#0A84FF]/40 text-[#0A84FF]">
              <SFTrophyIcon className="w-7 h-7" />
            </div>
            <div>
              <h2 className="font-display text-[24px] font-extrabold tracking-tight">
                {gameTitle} Complete
              </h2>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5CE67E]">
                <SFSparklesIcon className="w-4 h-4" />+{earnedXp} XP Added
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/6 border border-white/10 p-2.5">
                <p className="text-[10px] text-white/55">Score</p>
                <p className="text-[18px] font-extrabold tabular-nums">
                  {score}
                </p>
              </div>
              <div className="rounded-2xl bg-white/6 border border-white/10 p-2.5">
                <p className="text-[10px] text-white/55">Accuracy</p>
                <p className="text-[18px] font-extrabold tabular-nums">
                  {questions.length > 0
                    ? Math.round((correctCount / questions.length) * 100)
                    : 100}
                  %
                </p>
              </div>
              <div className="rounded-2xl bg-white/6 border border-white/10 p-2.5">
                <p className="text-[10px] text-white/55">Streak</p>
                <p className="text-[18px] font-extrabold tabular-nums text-[#64D2FF]">
                  {bestStreak}×
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={startSession}
                className="ios-touch w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0A84FF] hover:bg-[#2E96FF] text-white font-bold text-[15px] py-3 cursor-pointer"
              >
                <SFArrowCounterClockwiseIcon className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="ios-touch w-full inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/16 text-white font-semibold text-[14px] py-2.5 cursor-pointer"
              >
                Back to Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
