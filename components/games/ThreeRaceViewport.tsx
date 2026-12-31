"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type {
  BoostPad,
  MatchState,
  SportDiscipline,
} from "@/lib/game/rules";
import {
  createRacerModelInstance,
  getCachedRaceModel,
  loadRaceModel,
  type BikeRigHandles,
  type CarRigHandles,
  type SprinterRigHandles,
} from "@/lib/game/race-models";

function computeAdaptiveFov(baseFov: number, aspect: number): number {
  if (aspect >= 0.85) return baseFov;
  const portraitDelta = Math.min(0.48, 0.85 - aspect);
  return Math.min(76, baseFov + portraitDelta * 36);
}

interface ThreeRaceViewportProps {
  matchRef: React.MutableRefObject<MatchState | null>;
  discipline: SportDiscipline;
  trackDistanceM: number;
  laneCount: number;
  hurdlePositionsM: number[];
  boostPads?: BoostPad[];
  isReplayMode?: boolean;
  matchInstanceKey?: number;
  /** Optional physics step callback run in the same rAF loop right before rendering. */
  onStepFrame?: (dtSec: number, nowMs: number) => void;
}

const LANE_WIDTH = 2.9;

interface RaceActor {
  kind: SportDiscipline;
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  modelHost: THREE.Group;
  proxyMesh: THREE.Mesh | null;
  flameMesh: THREE.Mesh | null;
  boostRing: THREE.Mesh | null;
  nameTag: THREE.Sprite;
  tagBaseY: number;
  prevLane: number;
  wheelAngle: number;
  stridePhase: number;
  colorHex: string;
  accentHex: string;
  hasCustomModel: boolean;
  customRig?: CarRigHandles | BikeRigHandles | SprinterRigHandles;
}

// ============================================================
// KEYFRAME INTERPOLATION SYSTEM (Smooth cosine easing)
// ============================================================
type KeyframePoint = readonly [t: number, value: number];

function sampleKeyframeTrack(
  keys: readonly KeyframePoint[],
  phase01: number
): number {
  const t = ((phase01 % 1) + 1) % 1;
  for (let i = 0; i < keys.length - 1; i += 1) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) {
      const span = Math.max(0.0001, t1 - t0);
      const u = (t - t0) / span;
      const eased = 0.5 - 0.5 * Math.cos(u * Math.PI);
      return v0 + (v1 - v0) * eased;
    }
  }
  return keys[keys.length - 1][1];
}

const SPRINTER_HIP_KEYS: readonly KeyframePoint[] = [
  [0.0, -0.98],
  [0.22, -0.25],
  [0.5, 0.84],
  [0.76, 0.15],
  [1.0, -0.98],
];
const SPRINTER_KNEE_KEYS: readonly KeyframePoint[] = [
  [0.0, 0.28],
  [0.22, 0.42],
  [0.48, 0.22],
  [0.74, 1.72],
  [1.0, 0.28],
];
const SPRINTER_SHOULDER_KEYS: readonly KeyframePoint[] = [
  [0.0, 0.82],
  [0.25, 0.1],
  [0.5, -1.02],
  [0.75, -0.1],
  [1.0, 0.82],
];
const SPRINTER_ELBOW_KEYS: readonly KeyframePoint[] = [
  [0.0, -1.12],
  [0.25, -1.42],
  [0.5, -1.78],
  [0.75, -1.45],
  [1.0, -1.12],
];
const SPRINTER_PELVIS_Y_KEYS: readonly KeyframePoint[] = [
  [0.0, 1.01],
  [0.16, 0.96],
  [0.36, 1.11],
  [0.5, 1.01],
  [0.66, 0.96],
  [0.86, 1.11],
  [1.0, 1.01],
];

// Module-level cached procedural textures (created once, never disposed on restart)
let cachedBlobShadowTex: THREE.CanvasTexture | null = null;
let cachedDaylightSkyTex: THREE.CanvasTexture | null = null;
let cachedGantryBannerTex: THREE.CanvasTexture | null = null;
let cachedPaddockSandstoneTex: THREE.CanvasTexture | null = null;
let cachedPaddockTerracottaTex: THREE.CanvasTexture | null = null;
let cachedCheckerTex: THREE.CanvasTexture | null = null;
let cachedBoostPadTex: THREE.CanvasTexture | null = null;
const cachedTrackTexMap = new Map<string, THREE.CanvasTexture>();
const cachedStartGridTexMap = new Map<number, THREE.CanvasTexture>();

function createBoostPadTexture(): THREE.CanvasTexture {
  if (cachedBoostPadTex) return cachedBoostPadTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(11, 18, 32, 0.72)";
    ctx.fillRect(8, 8, 112, 240);
    ctx.strokeStyle = "#FFA365";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 112, 240);

    // Three forward-pointing chevrons (-Z = top of canvas)
    const chevronsY = [78, 146, 214];
    chevronsY.forEach((cy, idx) => {
      ctx.beginPath();
      ctx.moveTo(28, cy);
      ctx.lineTo(64, cy - 42);
      ctx.lineTo(100, cy);
      ctx.strokeStyle = idx === 0 ? "#FFE2C8" : idx === 1 ? "#FFA365" : "#38BDF8";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  cachedBoostPadTex = tex;
  return tex;
}

function createPaddockFacadeTexture(isTerracotta: boolean): THREE.CanvasTexture {
  if (isTerracotta && cachedPaddockTerracottaTex) return cachedPaddockTerracottaTex;
  if (!isTerracotta && cachedPaddockSandstoneTex) return cachedPaddockSandstoneTex;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = isTerracotta ? "#8a3a35" : "#e2be84";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 62, 256, 10);
    for (const rowY of [18, 78]) {
      for (let i = 0; i < 4; i += 1) {
        const wx = 12 + i * 62;
        ctx.fillStyle = "#1f2b38";
        ctx.fillRect(wx, rowY, 42, 28);
        ctx.fillStyle = "rgba(174, 216, 255, 0.24)";
        ctx.fillRect(wx + 2, rowY + 2, 18, 12);
      }
    }
    ctx.fillStyle = isTerracotta ? "rgba(255,255,255,0.28)" : "rgba(60,45,30,0.3)";
    ctx.fillRect(0, 52, 256, 3);
    ctx.fillRect(0, 114, 256, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  if (isTerracotta) cachedPaddockTerracottaTex = tex;
  else cachedPaddockSandstoneTex = tex;
  return tex;
}

function createBlobShadowTexture(): THREE.CanvasTexture {
  if (cachedBlobShadowTex) return cachedBlobShadowTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(10,14,20,0.62)");
    grad.addColorStop(0.55, "rgba(10,14,20,0.28)");
    grad.addColorStop(1, "rgba(10,14,20,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  cachedBlobShadowTex = new THREE.CanvasTexture(canvas);
  return cachedBlobShadowTex;
}

function createDaylightSkyTexture(): THREE.CanvasTexture {
  if (cachedDaylightSkyTex) return cachedDaylightSkyTex;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#2E7AD1");
    grad.addColorStop(0.32, "#62ACE8");
    grad.addColorStop(0.52, "#BFE0F7");
    grad.addColorStop(0.62, "#C8D7C0");
    grad.addColorStop(1, "#787E52");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    const drawCloudCluster = (
      cx: number,
      cy: number,
      scaleX: number,
      scaleY: number
    ) => {
      const puffs: Array<[number, number, number]> = [
        [-26, 6, 18],
        [-10, -6, 24],
        [10, -10, 25],
        [28, -2, 20],
        [2, 8, 22],
      ];
      ctx.fillStyle = "rgba(250, 252, 255, 0.9)";
      for (const [px, py, r] of puffs) {
        ctx.beginPath();
        ctx.ellipse(
          cx + px * scaleX,
          cy + py * scaleY,
          r * scaleX,
          r * 0.74 * scaleY,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    };
    drawCloudCluster(70, 90, 0.95, 0.85);
    drawCloudCluster(190, 76, 1.25, 1.0);
    drawCloudCluster(330, 84, 1.15, 0.9);
    drawCloudCluster(450, 92, 0.9, 0.8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  cachedDaylightSkyTex = tex;
  return tex;
}

function createGantryBannerTexture(): THREE.CanvasTexture {
  if (cachedGantryBannerTex) return cachedGantryBannerTex;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#c8cfd8";
    ctx.fillRect(0, 0, 512, 64);
    const panels = [
      { x: 6, w: 92, bg: "#f8fafc", fg: "#0f172a", label: "OXYAIN" },
      { x: 104, w: 98, bg: "#b91c1c", fg: "#ffffff", label: "GRAND PRIX" },
      { x: 208, w: 96, bg: "#0f172a", fg: "#facc15", label: "CIRCUIT" },
      { x: 310, w: 98, bg: "#1565d8", fg: "#ffffff", label: "SPEED ARENA" },
      { x: 414, w: 92, bg: "#f8fafc", fg: "#0f172a", label: "FINISH" },
    ];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 13px system-ui, -apple-system, sans-serif";
    for (const p of panels) {
      ctx.fillStyle = p.bg;
      ctx.fillRect(p.x, 6, p.w, 52);
      ctx.fillStyle = p.fg;
      ctx.fillText(p.label, p.x + p.w / 2, 33);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  cachedGantryBannerTex = tex;
  return tex;
}

function createTrackSurfaceTexture(
  discipline: SportDiscipline,
  laneCount: number
): THREE.CanvasTexture {
  const cacheKey = `${discipline}:${laneCount}`;
  const existing = cachedTrackTexMap.get(cacheKey);
  if (existing) return existing;

  const width = 512;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const isSprinting = discipline === "sprinting";
    const curbPx = 15;
    const innerWidth = width - curbPx * 2;
    const lanePx = innerWidth / laneCount;

    if (isSprinting) {
      // Olympic terracotta Mondo running track
      ctx.fillStyle = "#B84A35";
      ctx.fillRect(0, 0, width, height);

      for (let l = 0; l < laneCount; l += 1) {
        const shade = l % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(40,12,8,0.06)";
        ctx.fillStyle = shade;
        ctx.fillRect(curbPx + l * lanePx, 0, lanePx, height);
      }

      let seed = 7331;
      for (let i = 0; i < 900; i += 1) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const x = seed & 511;
        const y = (seed >>> 9) & 511;
        ctx.fillStyle =
          (seed & 1) === 0 ? "rgba(255,220,200,0.06)" : "rgba(60,18,10,0.1)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Crisp white lane lines
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      for (let l = 1; l < laneCount; l += 1) {
        const x = curbPx + l * lanePx;
        ctx.fillRect(x - 1.5, 0, 3, height);
      }

      // White aluminum track rails & stadium turf edge
      ctx.fillStyle = "#4D7A3B";
      ctx.fillRect(0, 0, curbPx, height);
      ctx.fillRect(width - curbPx, 0, curbPx, height);
      ctx.fillStyle = "#F1F5F9";
      ctx.fillRect(curbPx - 2, 0, 4, height);
      ctx.fillRect(width - curbPx - 2, 0, 4, height);
    } else {
      ctx.fillStyle = "#5c6068";
      ctx.fillRect(0, 0, width, height);

      for (let l = 0; l < laneCount; l += 1) {
        const cx = curbPx + (l + 0.5) * lanePx;
        const grad = ctx.createLinearGradient(
          cx - lanePx * 0.44,
          0,
          cx + lanePx * 0.44,
          0
        );
        grad.addColorStop(0, "rgba(255,255,255,0.03)");
        grad.addColorStop(0.26, "rgba(26,28,32,0.19)");
        grad.addColorStop(0.5, "rgba(255,255,255,0.04)");
        grad.addColorStop(0.74, "rgba(26,28,32,0.19)");
        grad.addColorStop(1, "rgba(255,255,255,0.03)");
        ctx.fillStyle = grad;
        ctx.fillRect(curbPx + l * lanePx, 0, lanePx, height);
      }

      let seed = 4242;
      for (let i = 0; i < 650; i += 1) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const x = seed & 511;
        const y = (seed >>> 9) & 511;
        ctx.fillStyle =
          (seed & 1) === 0 ? "rgba(255,255,255,0.045)" : "rgba(18,20,24,0.09)";
        ctx.fillRect(x, y, 2, 2);
      }

      ctx.fillStyle = "rgba(255,255,255,0.42)";
      for (let l = 1; l < laneCount; l += 1) {
        const x = curbPx + l * lanePx;
        for (let y = 0; y < height; y += 64) {
          ctx.fillRect(x - 1, y + 9, 2, 26);
        }
      }

      ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
      ctx.fillRect(curbPx, 0, 3, height);
      ctx.fillRect(width - curbPx - 3, 0, 3, height);

      for (let y = 0; y < height; y += 32) {
        const isRed = (y / 32) % 2 === 0;
        ctx.fillStyle = isRed ? "#cc2929" : "#f4f6f8";
        ctx.fillRect(0, y, curbPx, 32);
        ctx.fillRect(width - curbPx, y, curbPx, 32);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 30);
  tex.anisotropy = 2;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTrackTexMap.set(cacheKey, tex);
  return tex;
}

function createStartGridTexture(laneCount: number): THREE.CanvasTexture {
  const existing = cachedStartGridTexMap.get(laneCount);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const padX = 20;
    const laneW = (512 - padX * 2) / laneCount;
    ctx.strokeStyle = "rgba(248, 250, 252, 0.88)";
    ctx.lineWidth = 7;
    for (let l = 0; l < laneCount; l += 1) {
      const staggerY = l % 2 === 0 ? 70 : 250;
      const boxLeft = padX + l * laneW + laneW * 0.14;
      const boxW = laneW * 0.72;
      const boxH = 140;
      ctx.beginPath();
      ctx.moveTo(boxLeft, staggerY + boxH);
      ctx.lineTo(boxLeft, staggerY);
      ctx.lineTo(boxLeft + boxW, staggerY);
      ctx.lineTo(boxLeft + boxW, staggerY + boxH);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedStartGridTexMap.set(laneCount, tex);
  return tex;
}

function createCheckeredBannerTexture(): THREE.CanvasTexture {
  if (cachedCheckerTex) return cachedCheckerTex;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const size = 32;
    for (let y = 0; y < 128; y += size) {
      for (let x = 0; x < 512; x += size) {
        ctx.fillStyle = ((x + y) / size) % 2 === 0 ? "#111827" : "#f8fafc";
        ctx.fillRect(x, y, size, size);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCheckerTex = tex;
  return tex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function createRacerTagSprite(
  name: string,
  isHuman: boolean,
  colorHex: string
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture } {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  const cleanName = (name.trim() || (isHuman ? "You" : "Racer")).slice(0, 14);

  if (ctx) {
    ctx.clearRect(0, 0, 320, 140);
    if (isHuman) {
      const displayLabel = cleanName.toUpperCase().startsWith("YOU")
        ? cleanName
        : `YOU • ${cleanName}`;
      const labelText = displayLabel.slice(0, 18);

      ctx.font = "800 26px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
      const metrics = ctx.measureText(labelText);
      const pillW = Math.min(304, Math.max(168, metrics.width + 64));
      const pillH = 56;
      const pillX = (320 - pillW) / 2;
      const pillY = 18;

      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 28);
      ctx.fillStyle = "rgba(11, 18, 32, 0.92)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#FF9F0A";
      ctx.stroke();

      const dotX = pillX + 26;
      const dotY = pillY + pillH / 2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#FF9F0A";
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, dotX + 18, dotY + 1);

      ctx.beginPath();
      ctx.moveTo(160 - 22, 84);
      ctx.lineTo(160 + 22, 84);
      ctx.lineTo(160, 126);
      ctx.closePath();
      ctx.fillStyle = "#FF9F0A";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();
    } else {
      ctx.font = "700 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
      const metrics = ctx.measureText(cleanName);
      const pillW = Math.min(260, Math.max(132, metrics.width + 54));
      const pillH = 48;
      const pillX = (320 - pillW) / 2;
      const pillY = 34;

      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = colorHex;
      ctx.stroke();

      const dotX = pillX + 22;
      const dotY = pillY + pillH / 2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
      ctx.fillStyle = colorHex;
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(cleanName, dotX + 16, dotY + 1);

      ctx.beginPath();
      ctx.moveTo(160 - 10, pillY + pillH);
      ctx.lineTo(160 + 10, pillY + pillH);
      ctx.lineTo(160, pillY + pillH + 16);
      ctx.closePath();
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  if (isHuman) {
    sprite.scale.set(2.5, 1.1, 1);
    sprite.renderOrder = 20;
  } else {
    sprite.scale.set(1.95, 0.85, 1);
    sprite.renderOrder = 15;
  }

  return { sprite, texture };
}

export function ThreeRaceViewport({
  matchRef,
  discipline,
  trackDistanceM,
  laneCount,
  boostPads = [],
  isReplayMode = false,
  matchInstanceKey = 0,
  onStepFrame,
}: ThreeRaceViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onStepFrameRef = useRef<ThreeRaceViewportProps["onStepFrame"]>(onStepFrame);
  const boostPadsRef = useRef<BoostPad[]>(boostPads);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    onStepFrameRef.current = onStepFrame;
  }, [onStepFrame]);

  useEffect(() => {
    boostPadsRef.current = boostPads;
  }, [boostPads]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 180);
    const isMobileViewport = width < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobileViewport,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("3D WebGL acceleration is unavailable in this browser.")
      );
      return;
    }

    // Lean DPR cap cuts HiDPI GPU pixel fill dramatically while keeping sharp edges
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1 : 1.25)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onWebglContextLost = (event: Event) => {
      event.preventDefault();
    };
    renderer.domElement.addEventListener("webglcontextlost", onWebglContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x5ba3e0);
    scene.fog = new THREE.FogExp2(0xb8dcf5, 0.0024);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 320);
    camera.position.set(0, 3.0, 7.2);

    // Minimal 2-light daylight rig (zero shadow-map or PointLight overhead)
    const hemiLight = new THREE.HemisphereLight(0xbbe0ff, 0x7a6f57, 1.45);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.2);
    sunLight.position.set(20, 30, 12);
    scene.add(sunLight);

    // Cached textures
    const tagTextures: THREE.CanvasTexture[] = [];
    const trackTex = createTrackSurfaceTexture(discipline, laneCount);
    const gridTex =
      discipline !== "sprinting" ? createStartGridTexture(laneCount) : null;
    const checkerTex = createCheckeredBannerTexture();
    const skyTex = createDaylightSkyTexture();
    const gantryBannerTex = createGantryBannerTexture();
    const blobShadowTex = createBlobShadowTexture();
    const boostPadTex = createBoostPadTexture();

    const trackWidth = laneCount * LANE_WIDTH + 1.2;
    const visualTrackLength = trackDistanceM + 260;
    const trackCenterZ = -trackDistanceM / 2;

    // Sky dome
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(220, 14, 10),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    scene.add(skyDome);

    // Grass / soil verge apron (fast MeshLambertMaterial)
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(180, visualTrackLength + 120),
      new THREE.MeshLambertMaterial({ color: 0x6f7444 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, -0.04, trackCenterZ);
    scene.add(apron);

    // Asphalt track surface (fast MeshLambertMaterial, zero clearcoat/bumpMap)
    const trackMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth, visualTrackLength),
      new THREE.MeshLambertMaterial({ map: trackTex })
    );
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, 0, trackCenterZ);
    scene.add(trackMesh);

    if (gridTex) {
      const startGrid = new THREE.Mesh(
        new THREE.PlaneGeometry(trackWidth - 0.8, 13.5),
        new THREE.MeshBasicMaterial({
          map: gridTex,
          transparent: true,
          depthWrite: false,
        })
      );
      startGrid.rotation.x = -Math.PI / 2;
      startGrid.position.set(0, 0.014, -4.5);
      scene.add(startGrid);
    }

    // Minimal concrete side barriers
    const barrierMat = new THREE.MeshBasicMaterial({ color: 0xd4ccbe });
    const barrierGeo = new THREE.BoxGeometry(0.42, 0.9, visualTrackLength);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(barrierGeo, barrierMat);
      wall.position.set(side * (trackWidth / 2 + 2.6), 0.45, trackCenterZ);
      scene.add(wall);
    }

    // Checkered finish strip
    const finishGround = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth - 0.6, 3.2),
      new THREE.MeshBasicMaterial({ map: checkerTex })
    );
    finishGround.rotation.x = -Math.PI / 2;
    finishGround.position.set(0, 0.015, -trackDistanceM);
    scene.add(finishGround);

    // 3D Nitro Boost Pad chevron strips (shared geometry & two materials)
    const activePads = matchRef.current?.boostPads ?? boostPadsRef.current;
    const padGeo = new THREE.PlaneGeometry(LANE_WIDTH * 0.72, 5.2);
    const padActiveMat = new THREE.MeshBasicMaterial({
      map: boostPadTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const padUsedMat = new THREE.MeshBasicMaterial({
      map: boostPadTex,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const padMeshes = new Map<string, THREE.Mesh>();
    for (const pad of activePads) {
      const mesh = new THREE.Mesh(padGeo, padActiveMat);
      const px = (pad.lane - (laneCount - 1) / 2) * LANE_WIDTH;
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(px, 0.018, -pad.distanceM);
      scene.add(mesh);
      padMeshes.set(pad.id, mesh);
    }

    // Streamlined Start & Finish gantries (2 total, 3 meshes each)
    const gantryMetalMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const gantryBannerMat = new THREE.MeshBasicMaterial({ map: gantryBannerTex });
    const finishBannerMat = new THREE.MeshBasicMaterial({ map: checkerTex });
    const pillarGeo = new THREE.BoxGeometry(0.42, 6.2, 0.42);
    const beamGeo = new THREE.BoxGeometry(trackWidth + 5.6, 0.96, 0.48);

    for (const zDist of [48, trackDistanceM]) {
      const gantry = new THREE.Group();
      gantry.position.set(0, 0, -zDist);
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(pillarGeo, gantryMetalMat);
        pillar.position.set(side * (trackWidth / 2 + 2.6), 3.1, 0);
        gantry.add(pillar);
      }
      const beam = new THREE.Mesh(
        beamGeo,
        zDist === trackDistanceM ? finishBannerMat : gantryBannerMat
      );
      beam.position.set(0, 5.75, 0);
      gantry.add(beam);
      scene.add(gantry);
    }

    // Lightweight recycled scenery pool (~7 meshes per block instead of ~41)
    const SCENERY_POOL_COUNT = isMobileViewport ? 4 : 5;
    const SCENERY_SPACING = 56;
    const sceneryBlocks: THREE.Group[] = [];

    const sandstoneMat = new THREE.MeshLambertMaterial({
      map: createPaddockFacadeTexture(false),
    });
    const terracottaMat = new THREE.MeshLambertMaterial({
      map: createPaddockFacadeTexture(true),
    });
    const grandstandMat = new THREE.MeshLambertMaterial({ color: 0xcfc6b6 });
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x646b73 });
    const treeMat = new THREE.MeshLambertMaterial({ color: 0x3b5e2b });
    const poleMat = new THREE.MeshBasicMaterial({ color: 0x9aa4b2 });

    const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 10.2, 6);
    const buildingGeo = new THREE.BoxGeometry(8.5, 8.6, 26);
    const tierBaseGeo = new THREE.BoxGeometry(9.5, 4.6, 32);
    const roofGeo = new THREE.BoxGeometry(11.4, 0.45, 34);
    const crownGeo = new THREE.SphereGeometry(5.2, 7, 6);

    for (let i = 0; i < SCENERY_POOL_COUNT; i += 1) {
      const block = new THREE.Group();

      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(side * (trackWidth / 2 + 3.1), 5.1, 0);
        block.add(pole);

        const tree = new THREE.Mesh(crownGeo, treeMat);
        tree.position.set(side * (trackWidth / 2 + 23), 4.6, -12);
        tree.scale.set(1.25, 0.85, 1.25);
        block.add(tree);
      }

      const building = new THREE.Mesh(
        buildingGeo,
        i % 2 === 1 ? terracottaMat : sandstoneMat
      );
      building.position.set(-(trackWidth / 2 + 12.2), 4.3, 0);
      block.add(building);

      const tier = new THREE.Mesh(tierBaseGeo, grandstandMat);
      tier.position.set(trackWidth / 2 + 12.4, 2.3, 0);
      block.add(tier);

      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(trackWidth / 2 + 11.8, 7.6, 0);
      roof.rotation.z = 0.12;
      block.add(roof);

      block.position.z = -i * SCENERY_SPACING + 12;
      scene.add(block);
      sceneryBlocks.push(block);
    }

    // Shared racer resources (1 blob shadow geometry/material + 1 flame/ring geometry/material)
    const blobShadowGeo = new THREE.PlaneGeometry(1, 1);
    const blobShadowMat = new THREE.MeshBasicMaterial({
      map: blobShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const flameGeo =
      discipline === "bike"
        ? new THREE.ConeGeometry(0.15, 1.2, 8)
        : new THREE.ConeGeometry(0.18, 1.35, 8);
    const ringGeo = new THREE.RingGeometry(0.48, 0.72, 18);

    const shadowScale =
      discipline === "racing"
        ? ([2.45, 4.95] as const)
        : discipline === "bike"
        ? ([1.55, 2.85] as const)
        : ([1.35, 1.35] as const);
    const proxyGeo =
      discipline === "racing"
        ? new THREE.BoxGeometry(1.5, 0.72, 3.2)
        : discipline === "bike"
        ? new THREE.BoxGeometry(0.6, 1.0, 2.0)
        : new THREE.BoxGeometry(0.55, 1.65, 0.45);
    const proxyY =
      discipline === "racing" ? 0.38 : discipline === "bike" ? 0.55 : 0.85;

    const cachedTemplate = getCachedRaceModel(discipline);
    const actors = new Map<string, RaceActor>();
    const initialPlayers = matchRef.current?.players ?? [];

    for (const p of initialPlayers) {
      const root = new THREE.Group();
      const bodyTiltGroup = new THREE.Group();
      root.add(bodyTiltGroup);

      // Shared soft blob shadow under every racer (zero real-time shadow pass!)
      const shadow = new THREE.Mesh(blobShadowGeo, blobShadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.02;
      shadow.scale.set(shadowScale[0], shadowScale[1], 1);
      root.add(shadow);

      let flameMesh: THREE.Mesh | null = null;
      let boostRing: THREE.Mesh | null = null;
      if (discipline === "sprinting") {
        boostRing = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            color: 0x30d158,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0,
          })
        );
        boostRing.rotation.x = -Math.PI / 2;
        boostRing.position.y = 0.03;
        root.add(boostRing);
      } else {
        flameMesh = new THREE.Mesh(
          flameGeo,
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        flameMesh.rotation.x = Math.PI / 2;
        flameMesh.position.set(
          discipline === "bike" ? 0.24 : 0,
          discipline === "bike" ? 0.78 : 0.34,
          discipline === "bike" ? 1.72 : 2.55
        );
        bodyTiltGroup.add(flameMesh);
      }

      const tagBaseY =
        discipline === "racing"
          ? p.isHuman
            ? 2.15
            : 1.95
          : p.isHuman
          ? 2.48
          : 2.28;
      const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
        p.name,
        p.isHuman,
        p.colorHex
      );
      nameTag.position.set(0, tagBaseY, 0);
      root.add(nameTag);
      tagTextures.push(tagTex);

      const modelHost = new THREE.Group();
      if (discipline === "sprinting") {
        root.add(modelHost);
      } else {
        bodyTiltGroup.add(modelHost);
      }

      let proxyMesh: THREE.Mesh | null = null;
      let customRig: RaceActor["customRig"];
      let hasCustomModel = false;

      if (cachedTemplate) {
        const rig = createRacerModelInstance(
          discipline,
          cachedTemplate,
          p.colorHex,
          p.accentHex,
          isMobileViewport
        );
        modelHost.add(rig.root);
        customRig = rig;
        hasCustomModel = true;
      } else {
        proxyMesh = new THREE.Mesh(
          proxyGeo,
          new THREE.MeshLambertMaterial({ color: p.colorHex })
        );
        proxyMesh.position.y = proxyY;
        modelHost.add(proxyMesh);
      }

      const laneOffsetX = (p.lane - (laneCount - 1) / 2) * LANE_WIDTH;
      root.position.set(laneOffsetX, 0, -p.distanceM);
      scene.add(root);

      actors.set(p.id, {
        kind: discipline,
        root,
        bodyTiltGroup,
        modelHost,
        proxyMesh,
        flameMesh,
        boostRing,
        nameTag,
        tagBaseY,
        prevLane: p.lane,
        wheelAngle: 0,
        stridePhase: Math.random(),
        colorHex: p.colorHex,
        accentHex: p.accentHex,
        hasCustomModel,
        customRig,
      });
    }

    // Swap lightweight cold-start proxy meshes as soon as GLB resolves
    let modelCancelled = false;
    if (!cachedTemplate) {
      void loadRaceModel(discipline)
        .then((template) => {
          if (modelCancelled) return;
          for (const actor of actors.values()) {
            if (actor.hasCustomModel) continue;
            const rig = createRacerModelInstance(
              discipline,
              template,
              actor.colorHex,
              actor.accentHex,
              isMobileViewport
            );
            actor.modelHost.add(rig.root);
            actor.customRig = rig;
            if (actor.proxyMesh) actor.proxyMesh.visible = false;
            actor.hasCustomModel = true;
          }
        })
        .catch(() => {
          // Keep proxy geometry if .glb fails to load
        });
    }

    // Scratch vectors for zero-GC animation loop
    const targetCamPos = new THREE.Vector3(0, 3.0, 7.2);
    const targetLookAt = new THREE.Vector3(0, 1.0, -14);
    const currentLookAt = new THREE.Vector3(0, 1.0, -14);

    let rafId = 0;
    let lastTimeMs = performance.now();
    let isTabHidden = typeof document !== "undefined" && document.hidden;

    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && rafId === 0) {
        lastTimeMs = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const animate = (nowMs: number) => {
      if (isTabHidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;

      onStepFrameRef.current?.(dt, nowMs);

      const state = matchRef.current;
      if (!state) {
        renderer.render(scene, camera);
        return;
      }

      let humanPlayer = state.players[0];

      for (const p of state.players) {
        if (p.isHuman) humanPlayer = p;
        const actor = actors.get(p.id);
        if (!actor) continue;

        const laneX = (p.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const zPos = -p.distanceM;
        let nextX = laneX;
        let nextZ = zPos;
        let laneVel = (p.lane - actor.prevLane) / dt;
        if (isReplayMode) {
          const blend = Math.min(1, dt * 8.5);
          nextX = THREE.MathUtils.lerp(actor.root.position.x, laneX, blend);
          nextZ = THREE.MathUtils.lerp(actor.root.position.z, zPos, blend);
          laneVel = (nextX - actor.root.position.x) / (LANE_WIDTH * dt);
        }
        actor.prevLane = p.lane;

        if (p.isHuman && !prefersReducedMotion) {
          actor.nameTag.position.y =
            actor.tagBaseY + Math.sin(nowMs * 0.0065) * 0.14;
        }

        if (actor.kind === "racing") {
          actor.root.position.set(nextX, 0, nextZ);

          const speedFactor = THREE.MathUtils.clamp(p.speedKmh / 160, 0.25, 1.6);
          const targetRoll = THREE.MathUtils.clamp(-laneVel * 0.045, -0.15, 0.15);
          const pitchBias = p.isBoosting
            ? 0.032
            : p.stumbleTimerSec > 0
            ? -0.048
            : 0;
          const suspensionRipple = prefersReducedMotion
            ? 0
            : Math.sin(nowMs * 0.028 + actor.wheelAngle) * 0.008 * speedFactor;
          const boostSquatY = p.isBoosting ? -0.025 : 0;
          const stumbleWobble =
            !prefersReducedMotion && p.stumbleTimerSec > 0
              ? Math.sin(nowMs * 0.04) * 0.045 * Math.min(1, p.stumbleTimerSec)
              : 0;

          actor.bodyTiltGroup.position.y = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.position.y,
            boostSquatY + suspensionRipple,
            Math.min(1, dt * 14)
          );
          actor.bodyTiltGroup.rotation.z = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.z,
            targetRoll + stumbleWobble,
            Math.min(1, dt * 12)
          );
          actor.bodyTiltGroup.rotation.x = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.x,
            pitchBias,
            Math.min(1, dt * 10)
          );

          actor.wheelAngle += p.speedKmh * 0.18 * dt;
          if (actor.customRig && actor.customRig.kind === "racing") {
            const targetSteer = THREE.MathUtils.clamp(-laneVel * 0.11, -0.32, 0.32);
            for (const sp of actor.customRig.frontSteerPivots) {
              sp.rotation.y = THREE.MathUtils.lerp(
                sp.rotation.y,
                targetSteer,
                Math.min(1, dt * 14)
              );
            }
            for (const w of actor.customRig.wheels) {
              w.rotation.x = actor.wheelAngle;
            }
          }

          if (actor.flameMesh) {
            const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
            if (p.isBoosting && !isReplayMode) {
              const flicker = 0.84 + Math.sin(nowMs * 0.045) * 0.16;
              flameMat.opacity = 0.82;
              actor.flameMesh.scale.set(1, flicker, 1);
            } else {
              flameMat.opacity = THREE.MathUtils.lerp(flameMat.opacity, 0, dt * 12);
            }
          }
        } else if (actor.kind === "bike") {
          actor.root.position.set(nextX, 0, nextZ);

          const speedFactor = THREE.MathUtils.clamp(p.speedKmh / 140, 0.25, 1.6);
          const targetRoll = THREE.MathUtils.clamp(-laneVel * 0.16, -0.56, 0.56);
          const boostWheelie = p.isBoosting
            ? 0.13
            : p.stumbleTimerSec > 0
            ? -0.06
            : 0;
          const suspensionRipple = prefersReducedMotion
            ? 0
            : Math.sin(nowMs * 0.03 + actor.wheelAngle) * 0.007 * speedFactor;

          actor.bodyTiltGroup.position.y = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.position.y,
            suspensionRipple,
            Math.min(1, dt * 14)
          );
          actor.bodyTiltGroup.rotation.z = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.z,
            targetRoll,
            Math.min(1, dt * 11)
          );
          actor.bodyTiltGroup.rotation.x = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.x,
            boostWheelie,
            Math.min(1, dt * 9)
          );

          actor.wheelAngle += p.speedKmh * 0.22 * dt;
          if (actor.customRig && actor.customRig.kind === "bike") {
            const counterSteer = THREE.MathUtils.clamp(laneVel * 0.05, -0.16, 0.16);
            const hangOffX = THREE.MathUtils.clamp(laneVel * 0.045, -0.18, 0.18);
            const tuckY = p.isBoosting
              ? -0.09
              : p.stumbleTimerSec > 0
              ? 0.05
              : -THREE.MathUtils.clamp((p.speedKmh - 100) / 240, 0, 1) * 0.07;
            const tuckPitch = p.isBoosting
              ? -0.14
              : p.stumbleTimerSec > 0
              ? 0.08
              : -THREE.MathUtils.clamp((p.speedKmh - 100) / 240, 0, 1) * 0.1;

            if (actor.customRig.frontSteerPivot) {
              actor.customRig.frontSteerPivot.rotation.y = THREE.MathUtils.lerp(
                actor.customRig.frontSteerPivot.rotation.y,
                counterSteer,
                Math.min(1, dt * 12)
              );
            }
            if (actor.customRig.riderGroup) {
              const rg = actor.customRig.riderGroup;
              const base = actor.customRig.riderBasePos;
              rg.position.x = THREE.MathUtils.lerp(
                rg.position.x,
                base.x - hangOffX,
                Math.min(1, dt * 10)
              );
              rg.position.y = THREE.MathUtils.lerp(
                rg.position.y,
                base.y + tuckY * 0.65,
                Math.min(1, dt * 10)
              );
              rg.rotation.x = THREE.MathUtils.lerp(
                rg.rotation.x,
                -tuckPitch * 1.15,
                Math.min(1, dt * 10)
              );
              rg.rotation.z = THREE.MathUtils.lerp(
                rg.rotation.z,
                -targetRoll * 0.28,
                Math.min(1, dt * 10)
              );
            }
            for (const w of actor.customRig.wheels) {
              w.rotation.x = actor.wheelAngle;
            }
          }

          if (actor.flameMesh) {
            const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
            if (p.isBoosting && !isReplayMode) {
              const flicker = 0.84 + Math.sin(nowMs * 0.05) * 0.18;
              flameMat.opacity = 0.86;
              actor.flameMesh.scale.set(1, flicker, 1);
            } else {
              flameMat.opacity = THREE.MathUtils.lerp(flameMat.opacity, 0, dt * 12);
            }
          }
        } else {
          actor.root.position.set(nextX, 0, nextZ);

          const cadenceHz =
            state.status === "playing" && !isReplayMode
              ? THREE.MathUtils.clamp((p.speedKmh / 100) * 1.95, 0.9, 3.6)
              : Math.max(0.25, p.speedKmh * 0.008);
          actor.stridePhase = (actor.stridePhase + cadenceHz * dt) % 1;

          const amp = p.isBoosting ? 1.15 : 1.0;
          if (actor.customRig && actor.customRig.kind === "sprinting") {
            const rig = actor.customRig;
            const gaitPhaseL = prefersReducedMotion ? 0.12 : actor.stridePhase;
            const gaitPhaseR = (gaitPhaseL + 0.5) % 1;
            const jumpLift =
              p.jumpPhase > 0.05 ? Math.sin(p.jumpPhase * Math.PI) * 0.45 : 0;

            rig.pelvisGroup.position.y =
              0.92 +
              (sampleKeyframeTrack(SPRINTER_PELVIS_Y_KEYS, gaitPhaseL) - 1.01) *
                0.9 +
              jumpLift;
            rig.pelvisGroup.rotation.z = prefersReducedMotion
              ? 0
              : -Math.sin(gaitPhaseL * Math.PI * 2) * 0.08 * amp;

            const targetLean = p.isBoosting
              ? 0.14
              : p.stumbleTimerSec > 0
              ? -0.16
              : 0.03;
            const stumbleSway =
              !prefersReducedMotion && p.stumbleTimerSec > 0
                ? Math.sin(nowMs * 0.03) * 0.1
                : 0;
            rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(
              rig.torsoGroup.rotation.x,
              targetLean,
              Math.min(1, dt * 10)
            );
            rig.torsoGroup.rotation.y = prefersReducedMotion
              ? 0
              : Math.sin(gaitPhaseL * Math.PI * 2) * 0.22 * amp;
            rig.torsoGroup.rotation.z = THREE.MathUtils.clamp(
              laneVel * 0.04 - stumbleSway,
              -0.18,
              0.18
            );

            rig.headGroup.rotation.y = -rig.torsoGroup.rotation.y * 0.75;
            rig.headGroup.rotation.x = -rig.torsoGroup.rotation.x * 0.55;

            const jumpBlend = p.jumpPhase;
            if (jumpBlend > 0.15) {
              rig.leftHip.rotation.x = -1.2 * jumpBlend;
              rig.leftKnee.rotation.x = 0.5 * jumpBlend;
              rig.rightHip.rotation.x = 0.65 * jumpBlend;
              rig.rightKnee.rotation.x = 1.2 * jumpBlend;
            } else {
              rig.leftHip.rotation.x =
                sampleKeyframeTrack(SPRINTER_HIP_KEYS, gaitPhaseL) * amp;
              rig.leftKnee.rotation.x =
                sampleKeyframeTrack(SPRINTER_KNEE_KEYS, gaitPhaseL) * amp;
              rig.rightHip.rotation.x =
                sampleKeyframeTrack(SPRINTER_HIP_KEYS, gaitPhaseR) * amp;
              rig.rightKnee.rotation.x =
                sampleKeyframeTrack(SPRINTER_KNEE_KEYS, gaitPhaseR) * amp;
            }

            rig.leftShoulder.rotation.x =
              sampleKeyframeTrack(SPRINTER_SHOULDER_KEYS, gaitPhaseL) * amp;
            rig.leftElbow.rotation.x = sampleKeyframeTrack(
              SPRINTER_ELBOW_KEYS,
              gaitPhaseL
            );
            rig.rightShoulder.rotation.x =
              sampleKeyframeTrack(SPRINTER_SHOULDER_KEYS, gaitPhaseR) * amp;
            rig.rightElbow.rotation.x = sampleKeyframeTrack(
              SPRINTER_ELBOW_KEYS,
              gaitPhaseR
            );
          }

          if (actor.boostRing) {
            const ringMat = actor.boostRing.material as THREE.MeshBasicMaterial;
            if (p.isBoosting) {
              ringMat.color.setHex(0x30d158);
              ringMat.opacity = 0.55;
            } else if (p.stumbleTimerSec > 0) {
              ringMat.color.setHex(0xff453a);
              ringMat.opacity = 0.55;
            } else {
              ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, 0, dt * 10);
            }
          }
        }
      }

      if (humanPlayer) {
        if (padMeshes.size > 0) {
          const usedIds = humanPlayer.triggeredPadIds;
          padMeshes.forEach((mesh, id) => {
            const targetMat = usedIds.includes(id) ? padUsedMat : padActiveMat;
            if (mesh.material !== targetMat) {
              mesh.material = targetMat;
            }
          });
        }

        const humanActor = actors.get(humanPlayer.id);
        const humanX =
          isReplayMode && humanActor
            ? humanActor.root.position.x
            : (humanPlayer.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const humanZ =
          isReplayMode && humanActor
            ? humanActor.root.position.z
            : -humanPlayer.distanceM;

        skyDome.position.set(humanX, 0, humanZ);

        const totalWindow = SCENERY_POOL_COUNT * SCENERY_SPACING;
        for (const block of sceneryBlocks) {
          while (block.position.z > humanZ + 55) {
            block.position.z -= totalWindow;
          }
          while (block.position.z < humanZ - totalWindow + 55) {
            block.position.z += totalWindow;
          }
        }

        const boostFactor = humanPlayer.isBoosting ? 1 : 0;
        const aspect = camera.aspect || 1;
        const portraitFactor = aspect < 0.9 ? Math.min(1, (0.9 - aspect) * 1.4) : 0;
        const camBack =
          (discipline === "racing" ? 6.6 : discipline === "bike" ? 6.0 : 5.8) +
          portraitFactor * 1.1;
        const camHeight =
          (discipline === "racing" ? 2.45 : discipline === "bike" ? 2.25 : 2.25) +
          portraitFactor * 0.5;
        const shakeX =
          !prefersReducedMotion && humanPlayer.stumbleTimerSec > 0
            ? Math.sin(nowMs * 0.07) * 0.1
            : 0;
        const shakeY =
          !prefersReducedMotion && humanPlayer.stumbleTimerSec > 0
            ? Math.cos(nowMs * 0.085) * 0.06
            : 0;

        targetCamPos.set(
          humanX * 0.45 + shakeX,
          camHeight + shakeY,
          humanZ + camBack
        );
        camera.position.lerp(targetCamPos, Math.min(1, dt * 8.5));

        targetLookAt.set(humanX * 0.35, 1.05, humanZ - 14);
        currentLookAt.lerp(targetLookAt, Math.min(1, dt * 10));
        camera.lookAt(currentLookAt);

        const baseFov = aspect < 0.85 ? computeAdaptiveFov(56, aspect) : 56;
        const desiredFov = prefersReducedMotion
          ? baseFov
          : baseFov +
            Math.max(0, (humanPlayer.speedKmh - 100) / 280) * 6 +
            boostFactor * 2.5;
        if (Math.abs(camera.fov - desiredFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(
            camera.fov,
            desiredFov,
            Math.min(1, dt * 6)
          );
          camera.updateProjectionMatrix();
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 180);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      modelCancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        onWebglContextLost
      );

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (
          mesh.geometry &&
          !mesh.userData?.sharedAsset &&
          !disposedGeos.has(mesh.geometry)
        ) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => {
              if (!m.userData?.sharedAsset && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (
            !mesh.material.userData?.sharedAsset &&
            !disposedMats.has(mesh.material)
          ) {
            disposedMats.add(mesh.material);
            mesh.material.dispose();
          }
        }
      });

      for (const tex of tagTextures) {
        tex.dispose();
      }
      renderer.dispose();
    };
  }, [
    discipline,
    trackDistanceM,
    laneCount,
    matchRef,
    isReplayMode,
    matchInstanceKey,
  ]);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#5BA3E0] p-6 text-center">
        <div className="max-w-sm rounded-[24px] border border-white/20 bg-[#0B1220]/90 p-6">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#FF9F0A] mb-2">
            3D Viewport Unavailable
          </p>
          <p className="text-[14px] text-white/80 leading-relaxed">
            {webglError} Your live telemetry, speed rank, and quiz deck remain active.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Live 3D Academic Tournament Track"
      className="relative h-full w-full select-none overflow-hidden bg-[#5BA3E0]"
    />
  );
}
