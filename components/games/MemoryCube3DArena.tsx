"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import {
  computeAdaptiveFov,
  createStudioScene,
  disposeStudioRig,
} from "@/lib/game/three-studio";
import {
  SFArrowCounterClockwiseIcon,
  SFCheckSealIcon,
  SFChevronLeftIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface MemoryCube3DArenaProps {
  gameSlug: string;
  gameTitle: string;
  xpReward: number;
  variant?: "pattern" | "recall";
}

interface LevelSpec {
  gridSize: 3 | 4;
  sequence: number[];
  stepMs: number;
}

/**
 * Generates a randomized tile sequence that avoids repeating previously seen patterns
 * and never repeats the exact same tile back-to-back.
 */
function generateRandomLevel(
  levelIndex: number,
  seenSignatures: Set<string>
): LevelSpec {
  const gridSize: 3 | 4 = levelIndex < 2 ? 3 : 4;
  const totalTiles = gridSize * gridSize;
  const seqLength = Math.min(14, 3 + levelIndex);
  const stepMs = Math.max(340, 620 - levelIndex * 32);

  let sequence: number[] = [];
  let signature = "";

  for (let attempt = 0; attempt < 32; attempt += 1) {
    const picked: number[] = [];
    const pool = Array.from({ length: totalTiles }, (_, i) => i);

    // Shuffle pool using Fisher-Yates for even spatial distribution
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    for (let step = 0; step < seqLength; step += 1) {
      if (step < pool.length) {
        picked.push(pool[step]);
      } else {
        const prev = picked[picked.length - 1];
        const candidates = pool.filter((t) => t !== prev);
        picked.push(candidates[Math.floor(Math.random() * candidates.length)]);
      }
    }

    signature = `${gridSize}:${picked.join("-")}`;
    sequence = picked;
    if (!seenSignatures.has(signature)) break;
  }

  // Keep memory bounded while preventing recent pattern repeats
  if (seenSignatures.size > 120) {
    seenSignatures.clear();
  }
  seenSignatures.add(signature);

  return { gridSize, sequence, stepMs };
}

function createBevelTileGeometry(size: number, depth: number): THREE.ExtrudeGeometry {
  const s = size * 0.46;
  const r = size * 0.14;
  const shape = new THREE.Shape();
  shape.moveTo(-s + r, -s);
  shape.lineTo(s - r, -s);
  shape.quadraticCurveTo(s, -s, s, -s + r);
  shape.lineTo(s, s - r);
  shape.quadraticCurveTo(s, s, s - r, s);
  shape.lineTo(-s + r, s);
  shape.quadraticCurveTo(-s, s, -s, s - r);
  shape.lineTo(-s, -s + r);
  shape.quadraticCurveTo(-s, -s, -s + r, -s);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

export function MemoryCube3DArena({
  gameSlug,
  gameTitle,
  xpReward,
}: MemoryCube3DArenaProps) {
  const { recordGameSession } = useOxyain();
  const seenSignaturesRef = useRef<Set<string>>(new Set());

  const [isOpen, setIsOpen] = useState(false);
  const [levelIdx, setLevelIdx] = useState(0);
  const [currentLevel, setCurrentLevel] = useState<LevelSpec>(() =>
    generateRandomLevel(0, new Set())
  );
  const [playPhase, setPlayPhase] = useState<
    "memorize" | "recall" | "success" | "mistake" | "gameover"
  >("memorize");
  const [activeLitIdx, setActiveLitIdx] = useState<number | null>(null);
  const [pickedSeq, setPickedSeq] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [muted, setMuted] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const tileVisualRef = useRef<{
    activeIdx: number | null;
    picked: number[];
    phase: string;
    shakeUntilMs: number;
  }>({
    activeIdx: null,
    picked: [],
    phase: "memorize",
    shakeUntilMs: 0,
  });

  const xpAwardedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);
  const handleTileTapRef = useRef<(idx: number) => void>(() => { });

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearTransitionTimer, [clearTransitionTimer]);

  const startSession = useCallback(() => {
    clearTransitionTimer();
    xpAwardedRef.current = false;
    const nextLevel = generateRandomLevel(0, seenSignaturesRef.current);
    setLevelIdx(0);
    setCurrentLevel(nextLevel);
    setPickedSeq([]);
    setActiveLitIdx(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setEarnedXp(0);
    setPlayPhase("memorize");
    setIsOpen(true);
  }, [clearTransitionTimer]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  const finishGameOver = useCallback(
    (finalScore: number, finalBestStreak: number) => {
      setPlayPhase("gameover");
      if (!xpAwardedRef.current) {
        xpAwardedRef.current = true;
        const awarded =
          finalScore > 0
            ? Math.max(40, Math.round(xpReward * 0.35 + finalScore / 12))
            : 10;
        setEarnedXp(awarded);
        void recordGameSession({
          slug: gameSlug,
          mode: "game3d",
          score: finalScore,
          bestStreak: finalBestStreak,
          xpEarned: awarded,
        });
      }
    },
    [gameSlug, recordGameSession, xpReward]
  );

  const handleTileTap = useCallback(
    (tileIdx: number) => {
      if (playPhase !== "recall") return;
      if (pickedSeq.includes(tileIdx)) return;

      const expected = currentLevel.sequence[pickedSeq.length];
      if (tileIdx !== expected) {
        soundFX.playWrongStumble();
        setStreak(0);
        setPlayPhase("mistake");
        tileVisualRef.current.shakeUntilMs = performance.now() + 500;

        clearTransitionTimer();
        transitionTimerRef.current = window.setTimeout(() => {
          finishGameOver(score, bestStreak);
        }, 680);
        return;
      }

      const nextPicked = [...pickedSeq, tileIdx];
      setPickedSeq(nextPicked);
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      soundFX.playCorrectBoost(nextStreak);

      if (nextPicked.length === currentLevel.sequence.length) {
        const pts = 180 + levelIdx * 65 + nextStreak * 15;
        const nextTotal = score + pts;
        setScore(nextTotal);
        setPlayPhase("success");

        clearTransitionTimer();
        transitionTimerRef.current = window.setTimeout(() => {
          const nextIdx = levelIdx + 1;
          setLevelIdx(nextIdx);
          setCurrentLevel(generateRandomLevel(nextIdx, seenSignaturesRef.current));
          setPickedSeq([]);
          setPlayPhase("memorize");
        }, 720);
      }
    },
    [
      bestStreak,
      clearTransitionTimer,
      currentLevel.sequence,
      finishGameOver,
      levelIdx,
      pickedSeq,
      playPhase,
      score,
      streak,
    ]
  );

  useEffect(() => {
    handleTileTapRef.current = handleTileTap;
  }, [handleTileTap]);

  useEffect(() => {
    tileVisualRef.current.activeIdx = activeLitIdx;
    tileVisualRef.current.picked = pickedSeq;
    tileVisualRef.current.phase = playPhase;
  }, [activeLitIdx, pickedSeq, playPhase]);

  // Sequence playback during Memorize phase
  useEffect(() => {
    if (!isOpen || playPhase !== "memorize") return;
    let cancelled = false;
    const timers: number[] = [];

    const seq = currentLevel.sequence;
    const interval = currentLevel.stepMs;

    const intro = window.setTimeout(() => {
      seq.forEach((tileIdx, step) => {
        const onTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActiveLitIdx(tileIdx);
          soundFX.playCorrectBoost(step);
        }, step * interval);

        const offTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActiveLitIdx(null);
        }, step * interval + Math.round(interval * 0.72));

        timers.push(onTimer, offTimer);
      });

      const doneTimer = window.setTimeout(() => {
        if (cancelled) return;
        setActiveLitIdx(null);
        setPlayPhase("recall");
      }, seq.length * interval + 180);

      timers.push(doneTimer);
    }, 360);

    timers.push(intro);
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [currentLevel, isOpen, levelIdx, playPhase]);

  // WebGL 3D Matrix Scene
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const container = stageRef.current;

    let rig: ReturnType<typeof createStudioScene>;
    try {
      rig = createStudioScene(container, {
        backgroundHex: 0x050912,
        fogDensity: 0.014,
        baseFov: 44,
        touchAction: "none",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("WebGL hardware acceleration unavailable on this device.")
      );
      return;
    }

    const { scene, camera, renderer, prefersReducedMotion } = rig;
    const gridN = currentLevel.gridSize;
    const spacing = gridN === 4 ? 1.12 : 1.4;
    const tileSize = gridN === 4 ? 0.94 : 1.18;

    const boardRoot = new THREE.Group();
    scene.add(boardRoot);

    // Sculptural anodized obsidian floating base tray
    const boardSpan = gridN * spacing + 0.55;
    const trayGeo = createBevelTileGeometry(boardSpan, 0.34);
    const trayMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d1421,
      metalness: 0.65,
      roughness: 0.28,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.y = -0.26;
    trayMesh.receiveShadow = true;
    boardRoot.add(trayMesh);

    // Subtle cobalt edge rim halo under tray
    const trimMat = new THREE.MeshBasicMaterial({
      color: 0x0a84ff,
      transparent: true,
      opacity: 0.35,
    });
    const trimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan * 0.92, 0.04, boardSpan * 0.92),
      trimMat
    );
    trimMesh.position.y = -0.45;
    boardRoot.add(trimMesh);

    // 3D Crystal Keycap Tiles
    const tileGeo = createBevelTileGeometry(tileSize, 0.24);
    const hitMeshes: THREE.Mesh[] = [];
    const tileEntries: Array<{
      index: number;
      mesh: THREE.Mesh;
      mat: THREE.MeshPhysicalMaterial;
      haloLight: THREE.PointLight;
      targetY: number;
    }> = [];

    for (let r = 0; r < gridN; r += 1) {
      for (let c = 0; c < gridN; c += 1) {
        const index = r * gridN + c;
        const x = (c - (gridN - 1) / 2) * spacing;
        const z = (r - (gridN - 1) / 2) * spacing;

        const mat = new THREE.MeshPhysicalMaterial({
          color: 0x1a2638,
          emissive: 0x000000,
          emissiveIntensity: 0,
          metalness: 0.28,
          roughness: 0.16,
          clearcoat: 1.0,
          clearcoatRoughness: 0.06,
        });

        const mesh = new THREE.Mesh(tileGeo, mat);
        mesh.position.set(x, 0.08, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData = { tileIdx: index };

        const haloLight = new THREE.PointLight(0x38bdf8, 0, 3.2);
        haloLight.position.set(x, 0.45, z);

        boardRoot.add(mesh);
        boardRoot.add(haloLight);
        hitMeshes.push(mesh);
        tileEntries.push({ index, mesh, mat, haloLight, targetY: 0.08 });
      }
    }

    // Subtle floating quantum dust particles
    const starPositions = new Float32Array(120 * 3);
    for (let i = 0; i < 120; i += 1) {
      const a = i * 2.3999;
      starPositions[i * 3] = Math.cos(a) * (4 + (i % 6));
      starPositions[i * 3 + 1] = ((i % 9) - 4) * 0.9;
      starPositions[i * 3 + 2] = Math.sin(a) * (4 + (i % 5));
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x64d2ff,
      size: 0.05,
      transparent: true,
      opacity: 0.45,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const initW = Math.max(container.clientWidth, 240);
    const initH = Math.max(container.clientHeight, 180);
    const initAspect = initW / initH;
    const isPortrait = initAspect < 0.85;
    camera.aspect = initAspect;
    camera.fov = computeAdaptiveFov(44, initAspect);
    camera.updateProjectionMatrix();
    const camScale = isPortrait ? 1.18 : 1.0;
    camera.position.set(
      0,
      (gridN === 4 ? 5.8 : 5.1) * camScale,
      (gridN === 4 ? 5.4 : 4.6) * camScale
    );
    camera.lookAt(0, -0.1, 0);

    // Drag-to-tilt + accurate Raycast tap picking
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let isDragging = false;
    let userYaw = 0;
    let userPitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      isDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.0055, -0.55, 0.55);
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.004, -0.25, 0.3);
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    let startDragTotalDist = 0;
    const onPointerDownTrack = (e: PointerEvent) => {
      startDragTotalDist = 0;
      onPointerDown(e);
    };
    const onPointerMoveTrack = (e: PointerEvent) => {
      if (pointerDownPos) {
        startDragTotalDist +=
          Math.abs(e.clientX - pointerDownPos.x) +
          Math.abs(e.clientY - pointerDownPos.y);
      }
      onPointerMove(e);
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      pointerDownPos = null;
      if (startDragTotalDist > 16) return;

      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData?.tileIdx;
        if (typeof idx === "number") {
          handleTileTapRef.current(idx);
        }
      }
    };

    canvas.addEventListener("pointerdown", onPointerDownTrack);
    canvas.addEventListener("pointermove", onPointerMoveTrack);
    canvas.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const vis = tileVisualRef.current;

      // Gentle board levitation & user drag tilt
      userYaw = THREE.MathUtils.lerp(userYaw, targetYaw, dt * 8);
      userPitch = THREE.MathUtils.lerp(userPitch, targetPitch, dt * 8);
      const shake =
        !prefersReducedMotion && nowMs < vis.shakeUntilMs
          ? Math.sin(nowMs * 0.075) * 0.055
          : 0;

      boardRoot.rotation.y = userYaw;
      boardRoot.rotation.x = userPitch;
      boardRoot.position.x = shake;
      boardRoot.position.y = prefersReducedMotion
        ? 0
        : Math.sin(nowMs * 0.0014) * 0.06;

      stars.rotation.y += dt * 0.04;

      for (const entry of tileEntries) {
        const isActiveLit = vis.activeIdx === entry.index;
        const isPicked = vis.picked.includes(entry.index);
        const isSuccess = vis.phase === "success";
        const isMistake = vis.phase === "mistake";

        if (isSuccess) {
          entry.targetY = 0.24;
          entry.mat.color.setHex(0x30d158);
          entry.mat.emissive.setHex(0x248a3d);
          entry.mat.emissiveIntensity = 0.95;
          entry.haloLight.color.setHex(0x30d158);
          entry.haloLight.intensity = 1.8;
        } else if (isActiveLit) {
          entry.targetY = 0.28;
          entry.mat.color.setHex(0x38bdf8);
          entry.mat.emissive.setHex(0x0a84ff);
          entry.mat.emissiveIntensity = 1.45;
          entry.haloLight.color.setHex(0x38bdf8);
          entry.haloLight.intensity = 2.6;
        } else if (isPicked) {
          entry.targetY = 0.0;
          entry.mat.color.setHex(0x0a84ff);
          entry.mat.emissive.setHex(0x0066d6);
          entry.mat.emissiveIntensity = 0.85;
          entry.haloLight.color.setHex(0x0a84ff);
          entry.haloLight.intensity = 1.4;
        } else if (isMistake) {
          entry.targetY = 0.02;
          entry.mat.color.setHex(0x521d23);
          entry.mat.emissive.setHex(0xff453a);
          entry.mat.emissiveIntensity = 0.45;
          entry.haloLight.intensity = 0;
        } else {
          entry.targetY = 0.08;
          entry.mat.color.setHex(0x1a2638);
          entry.mat.emissive.setHex(0x000000);
          entry.mat.emissiveIntensity = 0;
          entry.haloLight.intensity = 0;
        }

        entry.mesh.position.y = THREE.MathUtils.lerp(
          entry.mesh.position.y,
          entry.targetY,
          dt * 14
        );
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 180);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = computeAdaptiveFov(44, aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDownTrack);
      canvas.removeEventListener("pointermove", onPointerMoveTrack);
      canvas.removeEventListener("pointerup", onPointerUp);
      disposeStudioRig(rig);
    };
  }, [currentLevel.gridSize, isOpen]);

  // ==================== INLINE LAUNCHER CARD ====================
  if (!isOpen) {
    return (
      <section
        aria-label={`${gameTitle} 3D Spatial Matrix`}
        className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 sm:p-7 shadow-xl text-center space-y-5"
      >
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
          <SFSparklesIcon className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <span className="inline-flex items-center rounded-full bg-[var(--ios-accent-tint)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ios-accent)]">
            Interactive 3D Matrix
          </span>
          <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[var(--ios-label)]">
            {gameTitle} 3D
          </h2>
          <p className="text-[14px] text-[var(--ios-label-secondary)] leading-relaxed">
            Tap glowing crystal tiles in order directly in 3D space. Every round generates a fresh randomized sequence — one wrong tile ends the run.
          </p>
        </div>
        <button
          type="button"
          onClick={startSession}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-bold text-[15px] px-8 py-3.5 shadow-[0_10px_28px_rgba(10,132,255,0.35)] active:scale-95 transition-all cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Enter 3D Matrix</span>
        </button>
      </section>
    );
  }

  const remaining = Math.max(0, currentLevel.sequence.length - pickedSeq.length);

  // ==================== FULLSCREEN SPLIT MOBILE-NATIVE 3D ARENA ====================
  return (
    <div className="fixed inset-0 z-50 h-[100dvh] ios-game-stage bg-[#050912] flex flex-col overflow-hidden">
      {/* Upper Zone: Unobstructed Interactive 3D Pad Matrix */}
      <div className="relative flex-1 min-h-[220px] w-full overflow-hidden">
        {webglError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-white">
            <p className="max-w-sm text-[14px] text-white/75">{webglError}</p>
          </div>
        ) : (
          <div ref={stageRef} className="h-full w-full" />
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 sm:p-4 pt-safe">
          <header className="pointer-events-auto w-full max-w-3xl mx-auto rounded-2xl bg-[#090F1A]/75 backdrop-blur-2xl border border-white/15 px-2 xs:px-3 py-1.5 flex items-center justify-between gap-1.5 shadow-xl">
            <div className="flex items-center gap-1.5 xs:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Exit 3D Matrix"
                className="min-h-[36px] min-w-[36px] sm:px-2.5 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <SFChevronLeftIcon className="w-4 h-4" />
                <span className="hidden sm:inline text-[12px] font-semibold ml-0.5 pr-0.5">
                  Exit
                </span>
              </button>
              <div className="min-w-0 leading-tight">
                <p className="hidden sm:block text-[9px] font-semibold uppercase tracking-wider text-white/55 truncate">
                  {currentLevel.gridSize}×{currentLevel.gridSize} Spatial Deck
                </p>
                <p className="text-[12px] xs:text-[13px] font-bold text-white tabular-nums truncate">
                  Lv {levelIdx + 1}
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

      {/* Lower Zone: Compact Instruction Strip */}
      <footer className="shrink-0 w-full bg-[#090F1A] border-t border-white/12 px-3 py-2.5 pb-safe text-center space-y-1">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/8 border border-white/12 px-3.5 py-1.5 text-[12px] xs:text-[13px] font-bold text-white">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${playPhase === "memorize"
              ? "bg-[#0A84FF] animate-pulse"
              : playPhase === "recall" || playPhase === "success"
                ? "bg-[#30D158]"
                : "bg-[#FF453A]"
              }`}
          />
          <span>
            {playPhase === "memorize" && "Watch the 3D pulse sequence..."}
            {playPhase === "recall" &&
              `Tap ${remaining} glowing tile${remaining === 1 ? "" : "s"} in order`}
            {playPhase === "success" && "Sequence Locked!"}
            {playPhase === "mistake" && "Wrong tile — Game Over!"}
          </span>
        </div>
        <p className="text-[10.5px] font-medium text-white/45 truncate">
          Tap cubes directly in 3D • Drag gently to tilt board
        </p>
      </footer>

      {/* Game Over Modal */}
      {playPhase === "gameover" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Over"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 xs:p-4"
        >
          <div className="w-full max-w-sm rounded-[28px] bg-[#000000] border border-white/16 p-6 text-center text-white shadow-2xl space-y-5">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF453A]">
              {score >= 500 ? (
                <SFTrophyIcon className="w-7 h-7" />
              ) : (
                <SFCheckSealIcon className="w-7 h-7" />
              )}
            </div>

            <div>
              <h2 className="font-display text-[24px] font-extrabold tracking-tight">
                Game Over
              </h2>
              <p className="mt-1 text-[13px] text-white/65">
                You reached Level {levelIdx + 1} • +{earnedXp} XP earned
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/6 border border-white/10 p-3">
                <p className="text-[11px] text-white/55">Level</p>
                <p className="text-[20px] font-extrabold tabular-nums">
                  {levelIdx + 1}
                </p>
              </div>
              <div className="rounded-2xl bg-white/6 border border-white/10 p-3">
                <p className="text-[11px] text-white/55">Score</p>
                <p className="text-[20px] font-extrabold tabular-nums">
                  {score}
                </p>
              </div>
              <div className="rounded-2xl bg-white/6 border border-white/10 p-3">
                <p className="text-[11px] text-white/55">Streak</p>
                <p className="text-[20px] font-extrabold tabular-nums text-[#64D2FF]">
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
