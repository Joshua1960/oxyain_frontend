"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useOxyain } from "@/components/providers/OxyainProvider";
import { soundFX } from "@/lib/game/sound";
import {
  computeAdaptiveFov,
  createHologramSignTexture,
  createStudioScene,
  disposeStudioRig,
} from "@/lib/game/three-studio";
import {
  SFArrowCounterClockwiseIcon,
  SFBoltIcon,
  SFCheckSealIcon,
  SFChevronLeftIcon,
  SFFlameIcon,
  SFPlayIcon,
  SFSparklesIcon,
  SFSpeakerSlashIcon,
  SFSpeakerWaveIcon,
  SFTrophyIcon,
} from "@/components/icons/SFSymbols";

interface MathRunner3DArenaProps {
  gameSlug: string;
  gameTitle: string;
  xpReward: number;
  variant?: "arithmetic" | "algebra";
}

interface GateProblem {
  round: number;
  prompt: string;
  answerLabel: string;
  choices: [string, string, string];
  correctLane: 0 | 1 | 2;
}

const TOTAL_ROUNDS = 12;
const LANE_SPACING = 3.1;

function createMathGateProblem(
  round: number,
  variant: "arithmetic" | "algebra"
): GateProblem {
  let prompt = "";
  let correctVal = 0;

  if (variant === "algebra" && round % 2 === 0) {
    const m = 2 + (round % 6);
    const x = 3 + ((round * 3 + 1) % 9);
    const k = 4 + ((round * 5) % 11);
    const rhs = m * x + k;
    prompt = `${m}x + ${k} = ${rhs}`;
    correctVal = x;
  } else {
    const mode = round % 3;
    const a = 5 + ((round * 7 + 3) % 16);
    const b = 4 + ((round * 5 + 2) % 13);
    if (mode === 0) {
      correctVal = a + b * 2;
      prompt = `${a} + ${b} × 2`;
    } else if (mode === 1) {
      const m1 = 4 + (round % 9);
      const m2 = 5 + ((round * 3) % 8);
      correctVal = m1 * m2;
      prompt = `${m1} × ${m2}`;
    } else {
      const top = 36 + round * 7;
      const sub = 11 + (round % 13);
      correctVal = top - sub;
      prompt = `${top} − ${sub}`;
    }
  }

  const d1 = correctVal + (round % 2 === 0 ? 4 : -3);
  const d2 = Math.max(1, correctVal + (round % 2 === 0 ? -5 : 7));
  const raw = [
    String(correctVal),
    String(d1 === correctVal ? correctVal + 6 : d1),
    String(
      d2 === correctVal || d2 === d1 ? correctVal + 9 : d2
    ),
  ];

  // Rotate deterministically across Left / Center / Right lanes
  const correctLane = (round % 3) as 0 | 1 | 2;
  const choices: [string, string, string] = ["", "", ""];
  choices[correctLane] = raw[0];
  choices[(correctLane + 1) % 3] = raw[1];
  choices[(correctLane + 2) % 3] = raw[2];

  return {
    round,
    prompt,
    answerLabel:
      variant === "algebra" && round % 2 === 0
        ? `x = ${correctVal}`
        : String(correctVal),
    choices,
    correctLane,
  };
}

function buildHydroGlider(): {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  thrusterLeft: THREE.Mesh;
  thrusterRight: THREE.Mesh;
  underglow: THREE.PointLight;
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a84ff,
    metalness: 0.45,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.24,
  });
  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    metalness: 0.35,
    roughness: 0.42,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x081326,
    metalness: 0.9,
    roughness: 0.08,
    clearcoat: 1.0,
  });

  // Sculpted fuselage spline
  const fuselage = new THREE.Mesh(
    new THREE.ConeGeometry(0.46, 3.2, 8),
    hullMat
  );
  fuselage.rotation.x = -Math.PI / 2;
  fuselage.scale.set(1.1, 1, 0.52);
  fuselage.position.set(0, 0.48, -0.2);
  fuselage.castShadow = true;
  bodyGroup.add(fuselage);

  // Rear engine cowling
  const tailBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.34, 1.05),
    darkCarbonMat
  );
  tailBlock.position.set(0, 0.46, 0.95);
  tailBlock.castShadow = true;
  bodyGroup.add(tailBlock);

  // Tinted glass canopy
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 12),
    canopyMat
  );
  canopy.scale.set(0.9, 0.6, 1.9);
  canopy.position.set(0, 0.66, -0.05);
  bodyGroup.add(canopy);

  // Extruded swept delta aero wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.25, -0.6);
  wingShape.lineTo(1.55, 0.55);
  wingShape.lineTo(1.42, 0.92);
  wingShape.lineTo(0.32, 0.65);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0, 0.42, 0.25);
  rightWing.castShadow = true;
  bodyGroup.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, hullMat);
  leftWing.scale.x = -1;
  leftWing.position.set(0, 0.42, 0.25);
  leftWing.castShadow = true;
  bodyGroup.add(leftWing);

  // Titanium wingtips & ventral rail skids
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.32, 0.58),
      titaniumMat
    );
    fin.position.set(side * 1.46, 0.54, 0.92);
    fin.rotation.z = side * -0.2;
    bodyGroup.add(fin);

    const skid = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 2.0),
      titaniumMat
    );
    skid.position.set(side * 0.45, 0.2, 0.1);
    bodyGroup.add(skid);
  }

  // Twin sapphire ion exhaust thrusters
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x64d2ff,
    transparent: true,
    opacity: 0.85,
  });
  const thrusterLeft = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.95, 14),
    thrusterMat
  );
  thrusterLeft.rotation.x = Math.PI / 2;
  thrusterLeft.position.set(-0.24, 0.45, 1.9);
  bodyGroup.add(thrusterLeft);

  const thrusterRight = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.95, 14),
    thrusterMat.clone()
  );
  thrusterRight.rotation.x = Math.PI / 2;
  thrusterRight.position.set(0.24, 0.45, 1.9);
  bodyGroup.add(thrusterRight);

  const underglow = new THREE.PointLight(0x0a84ff, 2.4, 7.5);
  underglow.position.set(0, 0.28, 0.2);
  bodyGroup.add(underglow);

  return { root, bodyGroup, thrusterLeft, thrusterRight, underglow };
}

export function MathRunner3DArena({
  gameSlug,
  gameTitle,
  xpReward,
  variant = "arithmetic",
}: MathRunner3DArenaProps) {
  const { recordGameSession } = useOxyain();

  const [isOpen, setIsOpen] = useState(false);
  const [roundIdx, setRoundIdx] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [speedVal, setSpeedVal] = useState(160);
  const [targetLane, setTargetLane] = useState<0 | 1 | 2>(1);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [muted, setMuted] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const problem = createMathGateProblem(roundIdx, variant);
  const problemRef = useRef<GateProblem>(problem);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const simRef = useRef<{
    targetLane: 0 | 1 | 2;
    currentLaneX: number;
    gateZ: number;
    speedMps: number;
    displaySpeed: number;
    flashOkUntil: number;
    flashBadUntil: number;
    pendingBurstBoost: boolean;
  }>({
    targetLane: 1,
    currentLaneX: 0,
    gateZ: -54,
    speedMps: 21,
    displaySpeed: 160,
    flashOkUntil: 0,
    flashBadUntil: 0,
    pendingBurstBoost: false,
  });

  const roundRef = useRef(1);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestStreakRef = useRef(0);
  const correctRef = useRef(0);
  const finishedRef = useRef(false);
  const xpAwardedRef = useRef(false);
  const rebuildGateSignsRef = useRef<(prob: GateProblem) => void>(() => {});

  useEffect(() => {
    problemRef.current = problem;
  }, [problem]);

  const finishRun = useCallback(
    (finalScore: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);
      soundFX.playVictoryFanfare(finalScore >= 900);

      if (!xpAwardedRef.current) {
        xpAwardedRef.current = true;
        const awarded = Math.max(90, Math.round(xpReward * 0.75 + finalScore / 14));
        setEarnedXp(awarded);
        void recordGameSession({
          slug: gameSlug,
          mode: "game3d",
          score: finalScore,
          bestStreak: bestStreakRef.current,
          accuracy: Math.round((correctRef.current / 10) * 100),
          xpEarned: awarded,
        });
      }
    },
    [gameSlug, recordGameSession, xpReward]
  );

  const startSession = useCallback(() => {
    xpAwardedRef.current = false;
    finishedRef.current = false;
    roundRef.current = 1;
    scoreRef.current = 0;
    streakRef.current = 0;
    bestStreakRef.current = 0;
    correctRef.current = 0;

    simRef.current = {
      targetLane: 1,
      currentLaneX: 0,
      gateZ: -52,
      speedMps: 21,
      displaySpeed: 160,
      flashOkUntil: 0,
      flashBadUntil: 0,
      pendingBurstBoost: false,
    };

    const p1 = createMathGateProblem(1, variant);
    problemRef.current = p1;

    setRoundIdx(1);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setSpeedVal(160);
    setTargetLane(1);
    setFeedback(null);
    setFinished(false);
    setEarnedXp(0);
    setIsOpen(true);

    rebuildGateSignsRef.current(p1);
  }, [variant]);

  const steerToLane = useCallback((lane: 0 | 1 | 2, surge = false) => {
    if (finishedRef.current) return;
    simRef.current.targetLane = lane;
    if (surge) {
      simRef.current.pendingBurstBoost = true;
    }
    setTargetLane(lane);
    soundFX.playLaneShift();
  }, []);

  const stepLane = useCallback(
    (delta: -1 | 1) => {
      const next = Math.max(
        0,
        Math.min(2, simRef.current.targetLane + delta)
      ) as 0 | 1 | 2;
      if (next !== simRef.current.targetLane) {
        steerToLane(next, false);
      }
    },
    [steerToLane]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen || finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        stepLane(-1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        stepLane(1);
      } else if (e.key === "1") {
        e.preventDefault();
        steerToLane(0, true);
      } else if (e.key === "2") {
        e.preventDefault();
        steerToLane(1, true);
      } else if (e.key === "3") {
        e.preventDefault();
        steerToLane(2, true);
      } else if (e.key === " ") {
        e.preventDefault();
        simRef.current.pendingBurstBoost = true;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished, isOpen, steerToLane, stepLane]);

  // WebGL 3D Tunnel & Hydrofoil Glider Scene
  useEffect(() => {
    if (!isOpen || !stageRef.current) return;
    const container = stageRef.current;

    let rig: ReturnType<typeof createStudioScene>;
    try {
      rig = createStudioScene(container, {
        backgroundHex: 0x050912,
        fogDensity: 0.015,
        baseFov: 56,
        far: 160,
        touchAction: "pan-y",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("WebGL hardware acceleration unavailable on this device.")
      );
      return;
    }

    const { scene, camera, renderer, prefersReducedMotion } = rig;
    const glCanvas = renderer.domElement;

    // Monorail Deck + Illuminated Track Rails
    const deckWidth = LANE_SPACING * 3 + 1.4;
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c1424,
      metalness: 0.55,
      roughness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(deckWidth, 180),
      deckMat
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(0, 0, -68);
    deck.receiveShadow = true;
    scene.add(deck);

    // Subtle neon guide lines marking the 3 lanes
    const railMat = new THREE.MeshBasicMaterial({
      color: 0x0a84ff,
      transparent: true,
      opacity: 0.6,
    });
    for (const divX of [-LANE_SPACING * 0.5, LANE_SPACING * 0.5]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.02, 180),
        railMat
      );
      strip.position.set(divX, 0.015, -68);
      scene.add(strip);
    }

    // Tunnel Architectural Ribs (recycled continuously)
    const RIBS_COUNT = 12;
    const RIB_SPACING = 11;
    const ribs: THREE.Group[] = [];
    const ribMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.28,
    });
    const ribGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    for (let i = 0; i < RIBS_COUNT; i += 1) {
      const g = new THREE.Group();
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.34), ribMat);
        post.position.set(side * (deckWidth * 0.52), 2.6, 0);
        g.add(post);

        const accent = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 4.4, 0.08),
          ribGlowMat
        );
        accent.position.set(side * (deckWidth * 0.52 - 0.14), 2.4, 0);
        g.add(accent);
      }
      const spanBeam = new THREE.Mesh(
        new THREE.BoxGeometry(deckWidth * 1.06, 0.28, 0.34),
        ribMat
      );
      spanBeam.position.set(0, 5.2, 0);
      g.add(spanBeam);

      g.position.z = -i * RIB_SPACING;
      scene.add(g);
      ribs.push(g);
    }

    // Hydrofoil Glider
    const glider = buildHydroGlider();
    glider.root.position.set(0, 0.14, 0);
    scene.add(glider.root);

    // 3 Holographic Answer Gates Cluster (moves toward camera along -Z -> 0)
    const gatesGroup = new THREE.Group();
    scene.add(gatesGroup);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.85,
      roughness: 0.22,
    });
    const gateSignMaterials: THREE.MeshBasicMaterial[] = [];
    const gateTextures: Array<THREE.CanvasTexture | null> = [null, null, null];
    const gateBorders: THREE.MeshBasicMaterial[] = [];

    for (let lane = 0; lane < 3; lane += 1) {
      const x = (lane - 1) * LANE_SPACING;
      const g = new THREE.Group();
      g.position.set(x, 0, 0);

      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 2.75, 0.24),
          frameMat
        );
        pillar.position.set(side * 1.18, 1.38, 0);
        pillar.castShadow = true;
        g.add(pillar);
      }

      const borderMat = new THREE.MeshBasicMaterial({
        color: 0x0a84ff,
        transparent: true,
        opacity: 0.55,
      });
      gateBorders.push(borderMat);

      const portalGlow = new THREE.Mesh(
        new THREE.BoxGeometry(2.26, 0.08, 0.18),
        borderMat
      );
      portalGlow.position.set(0, 2.74, 0);
      g.add(portalGlow);

      const signMat = new THREE.MeshBasicMaterial({
        transparent: true,
        side: THREE.DoubleSide,
      });
      gateSignMaterials.push(signMat);

      const signPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.05),
        signMat
      );
      signPlane.position.set(0, 1.95, 0);
      g.add(signPlane);

      gatesGroup.add(g);
    }

    const rebuildSigns = (prob: GateProblem) => {
      for (let i = 0; i < 3; i += 1) {
        gateTextures[i]?.dispose();
        const tex = createHologramSignTexture(
          prob.choices[i],
          "#0A84FF",
          variant === "algebra" && prob.prompt.includes("x") ? "SOLVE x" : "GATE"
        );
        gateTextures[i] = tex;
        gateSignMaterials[i].map = tex;
        gateSignMaterials[i].needsUpdate = true;
        gateBorders[i].color.setHex(0x0a84ff);
      }
    };
    rebuildGateSignsRef.current = rebuildSigns;
    rebuildSigns(problemRef.current);

    // Swipe Left / Right touch support directly on the WebGL canvas
    let touchStartX: number | null = null;
    const onPointerDown = (e: PointerEvent) => {
      touchStartX = e.clientX;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (touchStartX === null) return;
      const dx = e.clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) >= 28) {
        stepLane(dx > 0 ? 1 : -1);
      }
    };
    glCanvas.addEventListener("pointerdown", onPointerDown);
    glCanvas.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let lastTimeMs = performance.now();

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;

      const sim = simRef.current;
      if (finishedRef.current) {
        glider.bodyGroup.rotation.z = THREE.MathUtils.lerp(
          glider.bodyGroup.rotation.z,
          0,
          dt * 6
        );
        renderer.render(scene, camera);
        return;
      }

      // Smooth lateral lane interpolation + aero banking roll
      const targetX = (sim.targetLane - 1) * LANE_SPACING;
      const prevX = sim.currentLaneX;
      sim.currentLaneX = THREE.MathUtils.lerp(
        sim.currentLaneX,
        targetX,
        Math.min(1, dt * 13)
      );
      const lateralVel = (sim.currentLaneX - prevX) / dt;
      glider.root.position.set(
        sim.currentLaneX,
        0.16 + Math.sin(nowMs * 0.005) * 0.035,
        0
      );
      glider.bodyGroup.rotation.z = THREE.MathUtils.clamp(
        -lateralVel * 0.038,
        -0.36,
        0.36
      );

      // Advance forward gates toward player
      const effectiveSpeed = sim.pendingBurstBoost
        ? Math.max(sim.speedMps, 46)
        : sim.speedMps;
      sim.gateZ += effectiveSpeed * dt;
      gatesGroup.position.z = sim.gateZ;

      // Recycle tunnel ribs smoothly
      const ribTotal = RIBS_COUNT * RIB_SPACING;
      for (const rib of ribs) {
        rib.position.z += effectiveSpeed * 0.9 * dt;
        if (rib.position.z > 8) {
          rib.position.z -= ribTotal;
        }
      }

      // Highlight the lane gate currently lined up with the craft
      for (let l = 0; l < 3; l += 1) {
        gateBorders[l].color.setHex(
          l === sim.targetLane ? 0x64d2ff : 0x0a84ff
        );
        gateBorders[l].opacity = l === sim.targetLane ? 0.95 : 0.35;
      }

      // Thruster flicker + underglow reaction
      const isOkFlash = nowMs < sim.flashOkUntil;
      const isBadFlash = nowMs < sim.flashBadUntil;
      const flicker = 0.85 + Math.sin(nowMs * 0.05) * 0.2;
      glider.thrusterLeft.scale.set(1, isOkFlash ? 1.55 : flicker, 1);
      glider.thrusterRight.scale.set(1, isOkFlash ? 1.55 : flicker, 1);
      glider.underglow.color.setHex(
        isBadFlash ? 0xff453a : isOkFlash ? 0x30d158 : 0x0a84ff
      );
      glider.underglow.intensity = isOkFlash ? 4.2 : isBadFlash ? 3.5 : 2.2;

      // Gate collision evaluation at Z >= -0.4
      if (sim.gateZ >= -0.4) {
        const activeProb = problemRef.current;
        const hitCorrect = sim.targetLane === activeProb.correctLane;
        sim.pendingBurstBoost = false;

        if (hitCorrect) {
          const nextStreak = streakRef.current + 1;
          streakRef.current = nextStreak;
          bestStreakRef.current = Math.max(bestStreakRef.current, nextStreak);
          correctRef.current += 1;
          const pts = 140 + nextStreak * 30;
          scoreRef.current += pts;

          sim.speedMps = Math.min(34, sim.speedMps + 2.2);
          sim.displaySpeed = Math.min(360, sim.displaySpeed + 22);
          sim.flashOkUntil = nowMs + 600;
          soundFX.playCorrectBoost(nextStreak);

          setStreak(nextStreak);
          setBestStreak(bestStreakRef.current);
          setCorrectCount(correctRef.current);
          setScore(scoreRef.current);
          setSpeedVal(sim.displaySpeed);
          setFeedback({ ok: true, msg: `+${pts} pts • Velocity Surge!` });
        } else {
          streakRef.current = 0;
          sim.speedMps = Math.max(15, sim.speedMps - 2.6);
          sim.displaySpeed = Math.max(110, sim.displaySpeed - 25);
          sim.flashBadUntil = nowMs + 650;
          soundFX.playWrongStumble();

          setStreak(0);
          setSpeedVal(sim.displaySpeed);
          setFeedback({
            ok: false,
            msg: `Missed — Answer was ${activeProb.answerLabel}`,
          });
        }

        if (roundRef.current >= TOTAL_ROUNDS) {
          finishRun(scoreRef.current);
        } else {
          const nextR = roundRef.current + 1;
          roundRef.current = nextR;
          const nextProb = createMathGateProblem(nextR, variant);
          problemRef.current = nextProb;
          setRoundIdx(nextR);
          sim.gateZ = -52;
          rebuildSigns(nextProb);
        }
      }

      // Portrait-adaptive close chase camera so the Hydrofoil Craft stays clearly visible in upper viewport
      const aspect = camera.aspect || 1;
      const portraitShift = aspect < 0.85 ? Math.min(1, (0.85 - aspect) * 1.6) : 0;
      const shakeX =
        !prefersReducedMotion && isBadFlash ? Math.sin(nowMs * 0.08) * 0.14 : 0;

      camera.position.set(
        sim.currentLaneX * 0.55 + shakeX,
        2.3 + portraitShift * 0.65,
        4.8 + portraitShift * 1.15
      );
      camera.lookAt(sim.currentLaneX * 0.4, 0.85, -10);

      const adaptiveFov = computeAdaptiveFov(54, aspect);
      const targetFov = prefersReducedMotion
        ? adaptiveFov
        : adaptiveFov + (isOkFlash ? 4 : 0);
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 8);
        camera.updateProjectionMatrix();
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
      camera.fov = computeAdaptiveFov(54, aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      glCanvas.removeEventListener("pointerdown", onPointerDown);
      glCanvas.removeEventListener("pointerup", onPointerUp);
      disposeStudioRig(rig, gateTextures.filter(Boolean) as THREE.CanvasTexture[]);
    };
  }, [finishRun, isOpen, stepLane, variant]);

  if (!isOpen) {
    return (
      <section
        aria-label={`${gameTitle} 3D Gate Runner`}
        className="rounded-[24px] border border-[var(--ios-glass-border)] bg-[var(--ios-elevated)] p-5 sm:p-7 shadow-xl text-center space-y-5"
      >
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--ios-accent-tint)] text-[var(--ios-accent)]">
          <SFBoltIcon className="w-7 h-7" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <span className="inline-flex items-center rounded-full bg-[var(--ios-accent-tint)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--ios-accent)]">
            3D Hyper-Gate Runner
          </span>
          <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[var(--ios-label)]">
            {gameTitle} 3D
          </h2>
          <p className="text-[14px] text-[var(--ios-label-secondary)] leading-relaxed">
            Pilot a 3D hydrofoil craft through live equation gates. Swipe left/right or tap any gate lane to lock your solution at speed.
          </p>
        </div>
        <button
          type="button"
          onClick={startSession}
          className="ios-touch inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ios-accent)] hover:bg-[var(--ios-accent-hover)] text-white font-bold text-[15px] px-8 py-3.5 shadow-[0_10px_28px_rgba(10,132,255,0.35)] active:scale-95 transition-all cursor-pointer"
        >
          <SFPlayIcon className="w-4 h-4" />
          <span>Launch 3D Runner</span>
        </button>
      </section>
    );
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] ios-game-stage bg-[#050912] flex flex-col overflow-hidden">
      {/* Upper Zone: 3D Monorail Craft & Approaching Gates */}
      <div className="relative flex-1 min-h-[200px] w-full overflow-hidden">
        {webglError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-white">
            <p className="max-w-sm text-[14px] text-white/75">{webglError}</p>
          </div>
        ) : (
          <div ref={stageRef} className="h-full w-full" />
        )}

        {/* Slim Floating Top HUD & Equation Pill */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-2 sm:p-4 pt-safe space-y-2">
          <header className="pointer-events-auto max-w-3xl mx-auto rounded-2xl bg-[#090F1A]/76 backdrop-blur-2xl border border-white/15 px-2 xs:px-3 py-1.5 flex items-center justify-between gap-1.5 shadow-xl">
            <div className="flex items-center gap-1.5 xs:gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Exit 3D Runner"
                className="min-h-[36px] min-w-[36px] sm:px-2.5 inline-flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer shrink-0"
              >
                <SFChevronLeftIcon className="w-4 h-4" />
                <span className="hidden sm:inline text-[12px] font-semibold ml-0.5 pr-0.5">
                  Exit
                </span>
              </button>
              <div className="min-w-0 leading-tight">
                <p className="text-[12px] xs:text-[13px] font-bold text-white tabular-nums truncate">
                  Gate {roundIdx}/{TOTAL_ROUNDS}
                  <span className="hidden sm:inline text-white/55 ml-1.5">
                    • {speedVal} km/h
                  </span>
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

          {/* Compact Equation Capsule */}
          <div className="mx-auto w-fit max-w-[92%] rounded-2xl bg-[#090F1A]/85 backdrop-blur-2xl border border-[#0A84FF]/45 px-4 py-1.5 text-center shadow-xl">
            <p className="font-mono text-[19px] xs:text-[23px] font-extrabold text-white tracking-tight leading-snug">
              {problem.prompt}
            </p>
            {feedback && (
              <p
                className={`text-[11px] font-bold ${
                  feedback.ok ? "text-[#30D158]" : "text-[#FF6961]"
                }`}
              >
                {feedback.msg}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Lower Zone: Docked 3-Gate Steer Controls (Never obscures glider) */}
      <section
        aria-label="Gate Lane Selector"
        className="shrink-0 w-full bg-[#090F1A] border-t border-white/14 px-2.5 xs:px-4 pt-2.5 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.45)]"
      >
        <div className="max-w-xl mx-auto space-y-1.5 pb-1">
          <div className="grid grid-cols-3 gap-1.5 xs:gap-2.5">
            {([0, 1, 2] as const).map((laneIdx) => {
              const selected = targetLane === laneIdx;
              const laneName =
                laneIdx === 0 ? "Left" : laneIdx === 1 ? "Center" : "Right";
              return (
                <button
                  key={laneIdx}
                  type="button"
                  onClick={() => steerToLane(laneIdx, true)}
                  className={`ios-touch rounded-xl px-1.5 py-2 border text-center transition-all active:scale-95 cursor-pointer ${
                    selected
                      ? "bg-[#0A84FF] border-white/60 text-white shadow-[0_6px_20px_rgba(10,132,255,0.45)]"
                      : "bg-white/8 border-white/14 text-white hover:bg-white/15"
                  }`}
                >
                  <span className="block text-[9px] font-semibold uppercase tracking-wider opacity-70">
                    {laneName}
                  </span>
                  <span className="block font-mono text-[16px] xs:text-[19px] font-extrabold tabular-nums">
                    {problem.choices[laneIdx]}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-center text-[10.5px] font-medium text-white/50 truncate">
            Swipe left/right in 3D or tap a gate number to boost
          </p>
        </div>
      </section>

      {/* Podium Modal */}
      {finished && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="3D Gate Runner Finished"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-md p-3 xs:p-4"
        >
          <div className="w-full max-w-sm rounded-[28px] bg-[#101824] border border-white/16 p-6 text-center text-white shadow-2xl space-y-5">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0A84FF]/20 border border-[#0A84FF]/40 text-[#0A84FF]">
              {correctCount >= 9 ? (
                <SFTrophyIcon className="w-7 h-7" />
              ) : (
                <SFCheckSealIcon className="w-7 h-7" />
              )}
            </div>
            <div>
              <h2 className="font-display text-[24px] font-extrabold tracking-tight">
                Run Complete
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
                <p className="text-[10px] text-white/55">Gates</p>
                <p className="text-[18px] font-extrabold tabular-nums">
                  {correctCount}/{TOTAL_ROUNDS}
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
