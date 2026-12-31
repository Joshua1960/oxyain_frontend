"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { scaleGameXp } from "@/lib/oxyain-data";
import { rememberSignature } from "@/lib/game/random-deck";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import { triggerHaptic } from "@/lib/pwa/haptics";
import {
  computeAdaptiveFov,
  createStudioScene,
  disposeStudioRig,
  type StudioRig,
} from "@/lib/game/three-studio";
import {
  SFArrowCounterClockwiseIcon,
  SFCheckSealIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface MemoryCube3DArenaProps {
  gameSlug: string;
  gameTitle: string;
  xpReward: number;
  autoStart?: boolean;
  onExit?: () => void;
}

interface LevelSpec {
  gridSize: 3 | 4;
  sequence: number[];
  stepMs: number;
}

interface TileEntry {
  index: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  x: number;
  z: number;
  targetY: number;
}

const MAX_LEVELS = 100;

/**
 * Generates a randomized non-repeating tile sequence across 100 levels.
 * Levels 1-2 use a 3x3 crystal matrix; levels 3-100 expand to 4x4.
 */
function generateRandomLevel(
  levelIndex: number,
  seenSignatures: Set<string>,
): LevelSpec {
  const gridSize: 3 | 4 = levelIndex < 2 ? 3 : 4;
  const totalTiles = gridSize * gridSize;
  const seqLength = Math.min(18, 3 + Math.floor(levelIndex * 0.65));
  const stepMs = Math.max(240, 460 - Math.min(levelIndex, 16) * 14);

  let sequence: number[] = [];
  let signature = "";

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const picked: number[] = [];
    const pool = Array.from({ length: totalTiles }, (_, i) => i);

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
    if (!seenSignatures.has(signature) && rememberSignature("recall-grid", signature, 260)) {
      break;
    }
  }

  if (seenSignatures.size > 180) {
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
    curveSegments: 4,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

function clearBoardMeshes(group: THREE.Group) {
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          obj.geometry.dispose();
          disposedGeos.add(obj.geometry);
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && !disposedMats.has(m)) {
            m.dispose();
            disposedMats.add(m);
          }
        });
      }
    });
  }
}

export function MemoryCube3DArena({
  gameSlug,
  gameTitle,
  xpReward,
  autoStart = false,
  onExit,
}: MemoryCube3DArenaProps) {
  const { recordGameSession } = useOxyain();
  const seenSignaturesRef = useRef<Set<string>>(new Set());

  const [isOpen, setIsOpen] = useState(autoStart);
  const [levelIdx, setLevelIdx] = useState(0);
  const [currentLevel, setCurrentLevel] = useState<LevelSpec>(() =>
    generateRandomLevel(0, new Set()),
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
  const rigRef = useRef<StudioRig | null>(null);
  const boardContentRef = useRef<THREE.Group | null>(null);
  const activeLightRef = useRef<THREE.PointLight | null>(null);
  const tileEntriesRef = useRef<TileEntry[]>([]);
  const hitMeshesRef = useRef<THREE.Mesh[]>([]);
  const gridSizeRef = useRef<3 | 4>(currentLevel.gridSize);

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
  const handleTileTapRef = useRef<(idx: number) => void>(() => {});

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
    setLevelIdx(0);
    setCurrentLevel(generateRandomLevel(0, seenSignaturesRef.current));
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

  const concludeGame = useCallback(
    (finalScore: number, finalBestStreak: number, victory: boolean) => {
      setPlayPhase("gameover");
      if (!xpAwardedRef.current) {
        xpAwardedRef.current = true;
        const raw = Math.max(40, Math.round(xpReward * 0.55 + finalScore / 14));
        const awarded = scaleGameXp(raw);
        setEarnedXp(awarded);
        void recordGameSession({
          slug: gameSlug,
          mode: "game3d",
          score: finalScore,
          bestStreak: finalBestStreak,
          xpEarned: awarded,
        });
        if (victory) {
          soundFX.playVictoryFanfare(true);
        }
      }
    },
    [gameSlug, recordGameSession, xpReward],
  );

  const handleTileTap = useCallback(
    (tileIdx: number) => {
      if (playPhase !== "recall") return;
      if (pickedSeq.includes(tileIdx)) return;

      const expected = currentLevel.sequence[pickedSeq.length];
      if (tileIdx !== expected) {
        soundFX.playWrongStumble();
        triggerHaptic("medium");
        setStreak(0);
        setPlayPhase("mistake");
        tileVisualRef.current.shakeUntilMs = performance.now() + 400;

        clearTransitionTimer();
        transitionTimerRef.current = window.setTimeout(() => {
          concludeGame(score, bestStreak, false);
        }, 520);
        return;
      }

      const nextPicked = [...pickedSeq, tileIdx];
      setPickedSeq(nextPicked);
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      soundFX.playCorrectBoost(nextStreak);
      triggerHaptic("light");

      if (nextPicked.length === currentLevel.sequence.length) {
        const pts = 180 + levelIdx * 65 + nextStreak * 15;
        const nextTotal = score + pts;
        setScore(nextTotal);
        setPlayPhase("success");
        triggerHaptic("success");

        clearTransitionTimer();
        transitionTimerRef.current = window.setTimeout(() => {
          if (levelIdx + 1 >= MAX_LEVELS) {
            concludeGame(nextTotal, nextBest, true);
          } else {
            const nextIdx = levelIdx + 1;
            setLevelIdx(nextIdx);
            setCurrentLevel(generateRandomLevel(nextIdx, seenSignaturesRef.current));
            setPickedSeq([]);
            setPlayPhase("memorize");
          }
        }, 420);
      }
    },
    [
      bestStreak,
      clearTransitionTimer,
      concludeGame,
      currentLevel.sequence,
      levelIdx,
      pickedSeq,
      playPhase,
      score,
      streak,
    ],
  );

  useEffect(() => {
    handleTileTapRef.current = handleTileTap;
  }, [handleTileTap]);

  useEffect(() => {
    tileVisualRef.current.activeIdx = activeLitIdx;
    tileVisualRef.current.picked = pickedSeq;
    tileVisualRef.current.phase = playPhase;
  }, [activeLitIdx, pickedSeq, playPhase]);

  useEffect(() => {
    gridSizeRef.current = currentLevel.gridSize;
  }, [currentLevel.gridSize]);

  // Snappy sequence playback during Memorize phase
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
      }, seq.length * interval + 140);

      timers.push(doneTimer);
    }, 180);

    timers.push(intro);
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [currentLevel, isOpen, levelIdx, playPhase]);

  // Persistent WebGL Renderer & Scene (mounted ONCE per open session — zero teardown between 3x3 -> 4x4)
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const container = stageRef.current;

    let rig: StudioRig;
    try {
      rig = createStudioScene(container, {
        backgroundHex: 0x111a2c,
        fogDensity: 0.012,
        baseFov: 44,
        touchAction: "none",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("WebGL hardware acceleration unavailable on this device."),
      );
      return;
    }

    rig.renderer.toneMappingExposure = 1.38;
    rig.dirLight.intensity = 2.8;

    rigRef.current = rig;
    const { scene, camera, renderer, prefersReducedMotion } = rig;

    // Soft ambient fill so angled tile bevels stay crisp and bright
    const fillLight = new THREE.AmbientLight(0xdbeafe, 0.95);
    scene.add(fillLight);

    const boardRoot = new THREE.Group();
    scene.add(boardRoot);

    const boardContent = new THREE.Group();
    boardRoot.add(boardContent);
    boardContentRef.current = boardContent;

    // Single shared PointLight (replaces 16 per-tile lights for massive GPU speedup)
    const activeLight = new THREE.PointLight(0xffa365, 0, 4.2, 1.5);
    activeLight.position.set(0, 0.7, 0);
    boardRoot.add(activeLight);
    activeLightRef.current = activeLight;

    // Lean floating quantum dust particles (70 points)
    const starPositions = new Float32Array(70 * 3);
    for (let i = 0; i < 70; i += 1) {
      const a = i * 2.3999;
      starPositions[i * 3] = Math.cos(a) * (4 + (i % 6));
      starPositions[i * 3 + 1] = ((i % 9) - 4) * 0.9;
      starPositions[i * 3 + 2] = Math.sin(a) * (4 + (i % 5));
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x93c5fd,
      size: 0.055,
      transparent: true,
      opacity: 0.55,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const applyCameraFit = (w: number, h: number, gridN: 3 | 4) => {
      const aspect = w / h;
      const isPortrait = aspect < 0.85;
      const camScale = isPortrait ? 1.24 : aspect > 1.75 ? 0.96 : 1.05;
      camera.aspect = aspect;
      camera.fov = computeAdaptiveFov(44, aspect);
      camera.updateProjectionMatrix();
      camera.position.set(
        0,
        (gridN === 4 ? 5.8 : 5.1) * camScale,
        (gridN === 4 ? 5.4 : 4.6) * camScale,
      );
      camera.lookAt(0, -0.1, 0);
      renderer.setSize(w, h);
    };

    applyCameraFit(
      Math.max(container.clientWidth, 240),
      Math.max(container.clientHeight, 200),
      gridSizeRef.current,
    );

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let isDragging = false;
    let userYaw = 0;
    let userPitch = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let startDragTotalDist = 0;

    const canvas = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      startDragTotalDist = 0;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      isDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || !pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      startDragTotalDist += Math.abs(dx) + Math.abs(dy);
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.0055, -0.55, 0.55);
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.004, -0.25, 0.3);
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      pointerDownPos = null;
      if (startDragTotalDist > 16) return;

      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const hits = raycaster.intersectObjects(hitMeshesRef.current, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData?.tileIdx;
        if (typeof idx === "number") {
          handleTileTapRef.current(idx);
        }
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) {
        lastTime = nowMs;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const vis = tileVisualRef.current;

      userYaw = THREE.MathUtils.lerp(userYaw, targetYaw, dt * 8);
      userPitch = THREE.MathUtils.lerp(userPitch, targetPitch, dt * 8);
      const shake =
        !prefersReducedMotion && nowMs < vis.shakeUntilMs
          ? Math.sin(nowMs * 0.085) * 0.055
          : 0;

      boardRoot.rotation.y = userYaw;
      boardRoot.rotation.x = userPitch;
      boardRoot.position.x = shake;
      boardRoot.position.y = prefersReducedMotion
        ? 0
        : Math.sin(nowMs * 0.0014) * 0.055;

      stars.rotation.y += dt * 0.04;

      let litFound = false;
      const entries = tileEntriesRef.current;
      for (let i = 0; i < entries.length; i += 1) {
        const entry = entries[i];
        const isActiveLit = vis.activeIdx === entry.index;
        const isPicked = vis.picked.includes(entry.index);
        const isSuccess = vis.phase === "success";
        const isMistake = vis.phase === "mistake";

        if (isSuccess) {
          entry.targetY = 0.24;
          entry.mat.color.setHex(0x6ee7b7);
          entry.mat.emissive.setHex(0x30d158);
          entry.mat.emissiveIntensity = 1.25;
        } else if (isActiveLit) {
          entry.targetY = 0.28;
          entry.mat.color.setHex(0xffd2a6);
          entry.mat.emissive.setHex(0xffa365);
          entry.mat.emissiveIntensity = 1.85;
          activeLight.color.setHex(0xffa365);
          activeLight.position.set(entry.x, 0.72, entry.z);
          activeLight.intensity = 5.0;
          litFound = true;
        } else if (isPicked) {
          entry.targetY = 0.0;
          entry.mat.color.setHex(0x7dd3fc);
          entry.mat.emissive.setHex(0x38bdf8);
          entry.mat.emissiveIntensity = 1.25;
        } else if (isMistake) {
          entry.targetY = 0.02;
          entry.mat.color.setHex(0xfca5a5);
          entry.mat.emissive.setHex(0xff453a);
          entry.mat.emissiveIntensity = 1.05;
        } else {
          entry.targetY = 0.08;
          entry.mat.color.setHex(0x4f688f);
          entry.mat.emissive.setHex(0x223656);
          entry.mat.emissiveIntensity = 0.6;
        }

        entry.mesh.position.y = THREE.MathUtils.lerp(
          entry.mesh.position.y,
          entry.targetY,
          dt * 16,
        );
      }

      if (vis.phase === "success") {
        activeLight.color.setHex(0x30d158);
        activeLight.position.set(0, 1.3, 0);
        activeLight.intensity = 3.2;
      } else if (!litFound) {
        activeLight.intensity = 0;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      applyCameraFit(
        Math.max(container.clientWidth, 240),
        Math.max(container.clientHeight, 180),
        gridSizeRef.current,
      );
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      clearBoardMeshes(boardContent);
      tileEntriesRef.current = [];
      hitMeshesRef.current = [];
      boardContentRef.current = null;
      activeLightRef.current = null;
      rigRef.current = null;
      disposeStudioRig(rig);
    };
  }, [isOpen]);

  // Swap only tray + cube meshes inside the persistent scene when gridSize changes (3x3 -> 4x4)
  useEffect(() => {
    const boardContent = boardContentRef.current;
    const rig = rigRef.current;
    const container = stageRef.current;
    if (!isOpen || !boardContent || !rig || !container) return;

    clearBoardMeshes(boardContent);

    const gridN = currentLevel.gridSize;
    const spacing = gridN === 4 ? 1.12 : 1.4;
    const tileSize = gridN === 4 ? 0.94 : 1.18;

    const boardSpan = gridN * spacing + 0.55;
    const trayGeo = createBevelTileGeometry(boardSpan, 0.32);
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0x1c2940,
      emissive: 0x0d1626,
      emissiveIntensity: 0.5,
      metalness: 0.12,
      roughness: 0.55,
    });
    const trayMesh = new THREE.Mesh(trayGeo, trayMat);
    trayMesh.position.y = -0.26;
    boardContent.add(trayMesh);

    const trimMat = new THREE.MeshBasicMaterial({
      color: 0xffa365,
      transparent: true,
      opacity: 0.78,
    });
    const trimMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boardSpan * 0.92, 0.04, boardSpan * 0.92),
      trimMat,
    );
    trimMesh.position.y = -0.44;
    boardContent.add(trimMesh);

    const tileGeo = createBevelTileGeometry(tileSize, 0.24);
    const edgeGeo = new THREE.EdgesGeometry(tileGeo, 28);
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xa8c7f0,
      transparent: true,
      opacity: 0.68,
    });
    const hitMeshes: THREE.Mesh[] = [];
    const tileEntries: TileEntry[] = [];

    for (let r = 0; r < gridN; r += 1) {
      for (let c = 0; c < gridN; c += 1) {
        const index = r * gridN + c;
        const x = (c - (gridN - 1) / 2) * spacing;
        const z = (r - (gridN - 1) / 2) * spacing;

        const mat = new THREE.MeshStandardMaterial({
          color: 0x4f688f,
          emissive: 0x223656,
          emissiveIntensity: 0.6,
          metalness: 0.1,
          roughness: 0.36,
        });

        const mesh = new THREE.Mesh(tileGeo, mat);
        mesh.position.set(x, 0.08, z);
        mesh.userData = { tileIdx: index };

        const outline = new THREE.LineSegments(edgeGeo, edgeMat);
        mesh.add(outline);

        boardContent.add(mesh);
        hitMeshes.push(mesh);
        tileEntries.push({ index, mesh, mat, x, z, targetY: 0.08 });
      }
    }

    hitMeshesRef.current = hitMeshes;
    tileEntriesRef.current = tileEntries;

    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 180);
    const aspect = w / h;
    const isPortrait = aspect < 0.85;
    const camScale = isPortrait ? 1.24 : aspect > 1.75 ? 0.96 : 1.05;
    rig.camera.aspect = aspect;
    rig.camera.fov = computeAdaptiveFov(44, aspect);
    rig.camera.updateProjectionMatrix();
    rig.camera.position.set(
      0,
      (gridN === 4 ? 5.8 : 5.1) * camScale,
      (gridN === 4 ? 5.4 : 4.6) * camScale,
    );
    rig.camera.lookAt(0, -0.1, 0);
  }, [currentLevel.gridSize, isOpen]);

  if (!isOpen) {
    return (
      <section
        aria-label={`${gameTitle} 3D Spatial Matrix`}
        className="flex-1 min-h-0 flex flex-col items-center justify-center rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-6 text-center space-y-4"
      >
        <h2 className="font-display text-[1.5rem] font-bold tracking-tight text-[var(--ios-label)]">
          {gameTitle} 3D
        </h2>
        <p className="text-[0.9375rem] text-[var(--ios-label-secondary)] max-w-md">
          Watch the glowing 3D crystal cubes light up in sequence, then tap them back in the exact same order across 100 randomized levels.
        </p>
        <button
          type="button"
          onClick={startSession}
          className="oxyain-btn-primary ios-touch px-8 cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Start 3D Recall Grid</span>
        </button>
      </section>
    );
  }

  const remaining = Math.max(0, currentLevel.sequence.length - pickedSeq.length);

  return (
    <section
      aria-label={`${gameTitle} 3D Arena`}
      className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-[24px] border border-[var(--ios-glass-border)] bg-[#111a2c] text-white ios-game-stage"
    >
      {/* Compact HUD Header */}
      <header className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5 bg-[#090F1A] border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[0.75rem] font-semibold tabular-nums whitespace-nowrap">
            Lv {levelIdx + 1}/{MAX_LEVELS}
          </span>
          <span className="hidden xs:inline text-[0.75rem] font-medium text-white/55 tabular-nums whitespace-nowrap">
            {currentLevel.gridSize}×{currentLevel.gridSize}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[0.75rem] font-semibold tabular-nums">
            <SFFlameIcon className="w-3.5 h-3.5 text-[#FFA365]" />
            {streak}×
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFA365]/22 border border-[#FFA365]/45 px-2.5 py-1 text-[0.75rem] font-bold tabular-nums text-[#FFA365]">
            <SFTrophyIcon className="w-3.5 h-3.5" />
            {score}
          </span>
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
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

      {/* Live 3D WebGL Matrix Stage */}
      <div className="relative flex-1 min-h-[220px] w-full overflow-hidden">
        {webglError ? (
          <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2">
            <p className="text-[0.9375rem] font-semibold text-white">{webglError}</p>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="oxyain-btn-secondary ios-touch px-6 cursor-pointer"
              >
                Back to Games
              </button>
            )}
          </div>
        ) : (
          <div ref={stageRef} className="absolute inset-0 h-full w-full" />
        )}

        {/* Game Over / Victory Overlay */}
        {playPhase === "gameover" && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="3D Recall Grid Result"
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/68 backdrop-blur-md p-4"
          >
            <div className="w-full max-w-xs sm:max-w-sm rounded-[26px] bg-[#101824] border border-white/16 p-5 sm:p-6 text-center text-white space-y-4">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#30D158]/20 border border-[#30D158]/40 text-[#30D158]">
                {levelIdx + 1 >= MAX_LEVELS ? (
                  <SFTrophyIcon className="w-6 h-6" />
                ) : (
                  <SFCheckSealIcon className="w-6 h-6" />
                )}
              </div>

              <div>
                <h2 className="font-display text-[1.375rem] font-bold tracking-tight">
                  {levelIdx + 1 >= MAX_LEVELS ? "All 100 Cleared!" : "Game Over"}
                </h2>
                <p className="mt-1 text-[0.8125rem] text-white/65">
                  Reached Level {levelIdx + 1} · +{earnedXp} XP saved
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-2.5">
                  <p className="text-[0.7rem] text-white/55">Score</p>
                  <p className="text-[1.25rem] font-bold tabular-nums">{score}</p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-2.5">
                  <p className="text-[0.7rem] text-white/55">Best Streak</p>
                  <p className="text-[1.25rem] font-bold tabular-nums text-[#FFA365]">
                    {bestStreak}×
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={startSession}
                  className="oxyain-btn-primary ios-touch w-full text-[0.875rem] px-3 cursor-pointer"
                >
                  <SFArrowCounterClockwiseIcon className="w-4 h-4 shrink-0" />
                  <span>Play Again</span>
                </button>
                {onExit && (
                  <button
                    type="button"
                    onClick={onExit}
                    className="oxyain-btn-secondary ios-touch w-full text-[0.875rem] px-3 cursor-pointer"
                  >
                    Back
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Bottom Status Strip */}
      <footer className="shrink-0 w-full bg-[#090F1A] border-t border-white/10 px-3 py-2 text-center space-y-0.5">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/12 px-3 py-1 text-[0.75rem] sm:text-[0.8125rem] font-semibold text-white">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              playPhase === "memorize"
                ? "bg-[#FFA365] animate-pulse"
                : playPhase === "recall" || playPhase === "success"
                  ? "bg-[#30D158]"
                  : "bg-[#FF453A]"
            }`}
          />
          <span>
            {playPhase === "memorize" && "Watch the 3D cube sequence…"}
            {playPhase === "recall" &&
              `Tap ${remaining} cube${remaining === 1 ? "" : "s"} in order`}
            {playPhase === "success" && "Sequence locked! Next level…"}
            {playPhase === "mistake" && "Wrong cube — Game Over"}
            {playPhase === "gameover" && `Final Score: ${score}`}
          </span>
        </div>
        <p className="text-[0.6875rem] font-medium text-white/45 truncate">
          Tap cubes directly in 3D · Drag gently to tilt
        </p>
      </footer>
    </section>
  );
}
