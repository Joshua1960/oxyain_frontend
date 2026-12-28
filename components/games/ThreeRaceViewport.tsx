"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { MatchState, SportDiscipline } from "@/lib/game/rules";
import { computeAdaptiveFov } from "@/lib/game/three-studio";
import {
  createRacerModelInstance,
  getCachedRaceModel,
  loadRaceModel,
  type BikeRigHandles,
  type CarRigHandles,
  type SprinterRigHandles,
} from "@/lib/game/race-models";

interface ThreeRaceViewportProps {
  matchRef: React.MutableRefObject<MatchState | null>;
  discipline: SportDiscipline;
  trackDistanceM: number;
  laneCount: number;
  hurdlePositionsM: number[];
  isReplayMode?: boolean;
  matchInstanceKey?: number;
  /** Optional physics step callback run in the same rAF loop right before rendering. */
  onStepFrame?: (dtSec: number, nowMs: number) => void;
}

const LANE_WIDTH = 2.9;

interface FormulaActor {
  kind: "racing";
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  flameMesh: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  nameTag: THREE.Sprite;
  tagBaseY: number;
  prevLane: number;
  wheelAngle: number;
  colorHex: string;
  accentHex: string;
  modelHost: THREE.Group;
  fallbackVisuals: THREE.Object3D[];
  hasCustomModel: boolean;
  customRig?: CarRigHandles;
}

interface SprinterActor {
  kind: "sprinting";
  root: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightAnkle: THREE.Group;
  boostRing: THREE.Mesh;
  nameTag: THREE.Sprite;
  tagBaseY: number;
  stridePhase: number;
  prevLane: number;
  colorHex: string;
  accentHex: string;
  modelHost: THREE.Group;
  fallbackVisuals: THREE.Object3D[];
  hasCustomModel: boolean;
  customRig?: SprinterRigHandles;
}

interface BikeActor {
  kind: "bike";
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  frontSteerGroup: THREE.Group;
  riderGroup: THREE.Group;
  wheels: THREE.Group[];
  flameMesh: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  nameTag: THREE.Sprite;
  tagBaseY: number;
  prevLane: number;
  wheelAngle: number;
  colorHex: string;
  accentHex: string;
  modelHost: THREE.Group;
  fallbackVisuals: THREE.Object3D[];
  hasCustomModel: boolean;
  customRig?: BikeRigHandles;
}

type SceneActor = FormulaActor | SprinterActor | BikeActor;

// ============================================================
// KEYFRAME INTERPOLATION SYSTEM (Smooth cosine/Hermite easing)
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

// Biomechanical 5-keyframe sprint gait tracks (right-handed, racer faces -Z):
// Negative X rotates downward limb forward (-Z); positive X bends knee heel up (+Z).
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
const SPRINTER_ANKLE_KEYS: readonly KeyframePoint[] = [
  [0.0, -0.18],
  [0.22, 0.08],
  [0.5, 0.52],
  [0.76, -0.22],
  [1.0, -0.18],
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

// Module-level cached procedural textures (created once, reused across restarts)
let cachedBumpTex: THREE.CanvasTexture | null = null;
let cachedCarbonTex: THREE.CanvasTexture | null = null;
let cachedBlobShadowTex: THREE.CanvasTexture | null = null;
let cachedDaylightSkyTex: THREE.CanvasTexture | null = null;
let cachedGantryBannerTex: THREE.CanvasTexture | null = null;
let cachedPaddockSandstoneTex: THREE.CanvasTexture | null = null;
let cachedPaddockTerracottaTex: THREE.CanvasTexture | null = null;
let cachedCheckerTex: THREE.CanvasTexture | null = null;
const cachedTrackTexMap = new Map<string, THREE.CanvasTexture>();
const cachedStartGridTexMap = new Map<number, THREE.CanvasTexture>();

function createPaddockFacadeTexture(isTerracotta: boolean): THREE.CanvasTexture {
  if (isTerracotta && cachedPaddockTerracottaTex) return cachedPaddockTerracottaTex;
  if (!isTerracotta && cachedPaddockSandstoneTex) return cachedPaddockSandstoneTex;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Base warm stucco facade
    ctx.fillStyle = isTerracotta ? "#8a3a35" : "#e2be84";
    ctx.fillRect(0, 0, 256, 128);

    // Subtle awning shadows under balcony slabs
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(0, 0, 256, 10);
    ctx.fillRect(0, 62, 256, 10);

    // Two rows of crisp recessed dark windows with glazing sheen & mullions
    for (const rowY of [18, 78]) {
      for (let i = 0; i < 4; i += 1) {
        const wx = 12 + i * 62;
        ctx.fillStyle = "#1f2b38";
        ctx.fillRect(wx, rowY, 42, 28);
        // Subtle sky reflection sheen
        ctx.fillStyle = "rgba(174, 216, 255, 0.24)";
        ctx.fillRect(wx + 2, rowY + 2, 18, 12);
        // Window frame divider
        ctx.fillStyle = isTerracotta ? "#d6b47c" : "#64748b";
        ctx.fillRect(wx + 20, rowY, 2, 28);
      }
    }

    // Balcony railing line on upper & lower decks
    ctx.fillStyle = isTerracotta ? "rgba(255,255,255,0.28)" : "rgba(60,45,30,0.3)";
    ctx.fillRect(0, 52, 256, 3);
    ctx.fillRect(0, 114, 256, 3);
    for (let x = 8; x < 256; x += 16) {
      ctx.fillRect(x, 52, 2, 10);
      ctx.fillRect(x, 114, 2, 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  if (isTerracotta) {
    cachedPaddockTerracottaTex = tex;
  } else {
    cachedPaddockSandstoneTex = tex;
  }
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

function createMicroReliefBumpTexture(): THREE.CanvasTexture {
  if (cachedBumpTex) return cachedBumpTex;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);
    let seed = 1337;
    for (let i = 0; i < 2400; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = seed & 255;
      const y = (seed >>> 8) & 255;
      const v = 96 + ((seed >>> 16) & 63);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 28);
  cachedBumpTex = tex;
  return tex;
}

function createCarbonWeaveTexture(): THREE.CanvasTexture {
  if (cachedCarbonTex) return cachedCarbonTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#181c24";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        const shift = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = shift ? "#262c36" : "#12161d";
        ctx.fillRect(x, y, 6, 4);
        ctx.fillStyle = shift ? "#1e232c" : "#2f3644";
        ctx.fillRect(x + 2, y + 4, 6, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCarbonTex = tex;
  return tex;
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

    // Soft layered cumulus cloud puffs across upper & mid daylight sky
    const drawCloudCluster = (
      cx: number,
      cy: number,
      scaleX: number,
      scaleY: number
    ) => {
      const puffs: Array<[number, number, number]> = [
        [-28, 6, 18],
        [-12, -6, 24],
        [8, -10, 26],
        [28, -2, 20],
        [42, 8, 15],
        [-42, 10, 14],
        [2, 8, 22],
      ];
      // Soft blue-grey base shadow
      ctx.fillStyle = "rgba(182, 208, 232, 0.55)";
      for (const [px, py, r] of puffs) {
        ctx.beginPath();
        ctx.ellipse(
          cx + px * scaleX,
          cy + (py + 5) * scaleY,
          r * scaleX,
          r * 0.72 * scaleY,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      // Sun-lit bright white cloud top
      const puffGrad = ctx.createLinearGradient(
        cx,
        cy - 34 * scaleY,
        cx,
        cy + 20 * scaleY
      );
      puffGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      puffGrad.addColorStop(0.7, "rgba(245, 250, 255, 0.88)");
      puffGrad.addColorStop(1, "rgba(220, 235, 248, 0.45)");
      ctx.fillStyle = puffGrad;
      for (const [px, py, r] of puffs) {
        ctx.beginPath();
        ctx.ellipse(
          cx + px * scaleX,
          cy + py * scaleY,
          r * scaleX,
          r * 0.76 * scaleY,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    };

    const clusters: Array<[number, number, number, number]> = [
      [58, 92, 0.95, 0.85],
      [152, 74, 1.25, 1.05],
      [256, 86, 1.15, 0.92],
      [365, 76, 1.3, 1.02],
      [462, 95, 0.92, 0.82],
      [105, 112, 0.72, 0.56],
      [212, 114, 0.8, 0.55],
      [320, 110, 0.78, 0.58],
      [428, 115, 0.74, 0.52],
    ];
    for (const [cx, cy, sx, sy] of clusters) {
      drawCloudCluster(cx, cy, sx, sy);
    }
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
    // Silver metallic frame background
    ctx.fillStyle = "#c8cfd8";
    ctx.fillRect(0, 0, 512, 64);

    const panels: Array<{ x: number; w: number; bg: string; fg: string; label: string }> = [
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
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(p.x, 6, p.w, 8);
      ctx.fillStyle = p.fg;
      ctx.fillText(p.label, p.x + p.w / 2, 33);
    }

    // Subtle truss cross lines
    ctx.strokeStyle = "rgba(30,41,59,0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 508, 60);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
    // Shared sunny weathered asphalt circuit matching all 3 reference photos
    ctx.fillStyle = "#5c6068";
    ctx.fillRect(0, 0, width, height);

    const curbPx = 15;
    const innerWidth = width - curbPx * 2;
    const lanePx = innerWidth / laneCount;

    // Subtle longitudinal dark tire/rubber grooves per lane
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

    // Light weathered aggregate grain
    let seed = 4242;
    for (let i = 0; i < 900; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = seed & 511;
      const y = (seed >>> 9) & 511;
      ctx.fillStyle =
        (seed & 1) === 0 ? "rgba(255,255,255,0.045)" : "rgba(18,20,24,0.095)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle faint lane dividers so players clearly read lanes without breaking realism
    const isSprinting = discipline === "sprinting";
    for (let l = 1; l < laneCount; l += 1) {
      const x = curbPx + l * lanePx;
      ctx.fillStyle = isSprinting
        ? "rgba(255,255,255,0.22)"
        : "rgba(255,255,255,0.42)";
      if (isSprinting) {
        ctx.fillRect(x - 1, 0, 2, height);
      } else {
        for (let y = 0; y < height; y += 64) {
          ctx.fillRect(x - 1, y + 9, 2, 26);
        }
      }
    }

    // Crisp outer white track edge sidelines
    ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
    ctx.fillRect(curbPx, 0, 3, height);
    ctx.fillRect(width - curbPx - 3, 0, 3, height);

    // Bold alternating red & white FIA rumble curbs on both edges
    for (let y = 0; y < height; y += 32) {
      const isRed = (y / 32) % 2 === 0;
      ctx.fillStyle = isRed ? "#cc2929" : "#f4f6f8";
      ctx.fillRect(0, y, curbPx, 32);
      ctx.fillRect(width - curbPx, y, curbPx, 32);
      // Subtle curb seam line
      ctx.fillStyle = "rgba(0,0,0,0.16)";
      ctx.fillRect(0, y, curbPx, 1);
      ctx.fillRect(width - curbPx, y, curbPx, 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 30);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTrackTexMap.set(cacheKey, tex);
  return tex;
}

function createStartGridTexture(laneCount: number): THREE.CanvasTexture {
  const existing = cachedStartGridTexMap.get(laneCount);
  if (existing) return existing;

  const width = 512;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const padX = 20;
    const laneW = (width - padX * 2) / laneCount;
    ctx.strokeStyle = "rgba(248, 250, 252, 0.88)";
    ctx.lineWidth = 7;

    for (let l = 0; l < laneCount; l += 1) {
      const staggerY = l % 2 === 0 ? 70 : 250;
      const boxLeft = padX + l * laneW + laneW * 0.14;
      const boxW = laneW * 0.72;
      const boxH = 140;

      // Painted U-shaped starting grid bracket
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
        const dark = ((x + y) / size) % 2 === 0;
        ctx.fillStyle = dark ? "#111827" : "#f8fafc";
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

      // Soft outer glow behind active player badge
      ctx.save();
      ctx.shadowColor = "rgba(255, 159, 10, 0.65)";
      ctx.shadowBlur = 16;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 28);
      ctx.fillStyle = "rgba(11, 18, 32, 0.92)";
      ctx.fill();
      ctx.restore();

      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 28);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#FF9F0A";
      ctx.stroke();

      // Active orange indicator dot
      const dotX = pillX + 26;
      const dotY = pillY + pillH / 2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#FF9F0A";
      ctx.fill();

      // Crisp bold white name
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(labelText, dotX + 18, dotY + 1);

      // Bold downward active arrow/chevron directly pointing to player's head/roof
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 6;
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
      ctx.restore();
    } else {
      ctx.font = "700 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
      const metrics = ctx.measureText(cleanName);
      const pillW = Math.min(260, Math.max(132, metrics.width + 54));
      const pillH = 48;
      const pillX = (320 - pillW) / 2;
      const pillY = 34;

      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 24);
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = colorHex;
      ctx.stroke();

      // Color swatch dot
      const dotX = pillX + 22;
      const dotY = pillY + pillH / 2;
      ctx.beginPath();
      ctx.arc(dotX, dotY, 7, 0, Math.PI * 2);
      ctx.fillStyle = colorHex;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(cleanName, dotX + 16, dotY + 1);

      // Tiny subtle pointer notch beneath rival pill
      ctx.beginPath();
      ctx.moveTo(160 - 10, pillY + pillH);
      ctx.lineTo(160 + 10, pillY + pillH);
      ctx.lineTo(160, pillY + pillH + 16);
      ctx.closePath();
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = colorHex;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const sprite = new THREE.Sprite(material);
  if (isHuman) {
    sprite.scale.set(2.5, 1.1, 1);
    sprite.renderOrder = 20;
  } else {
    sprite.scale.set(1.95, 0.85, 1);
    sprite.renderOrder = 15;
  }

  return { sprite, texture };
}

function addBlobShadow(root: THREE.Group, width: number, length: number) {
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({
      map: createBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);
}

function createMaterialPaint(
  colorHex: string,
  isMobile: boolean,
  opts?: { metalness?: number; roughness?: number; clearcoat?: number; envMapIntensity?: number }
): THREE.MeshStandardMaterial {
  const metalness = opts?.metalness ?? 0.42;
  const roughness = opts?.roughness ?? 0.2;
  const envMapIntensity = opts?.envMapIntensity ?? 0.85;
  if (isMobile) {
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      metalness,
      roughness: Math.min(1, roughness + 0.06),
      envMapIntensity,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    metalness,
    roughness,
    clearcoat: opts?.clearcoat ?? 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity,
  });
}

// ============================================================
// 1. GT3 SUPERCAR (Matches daylight circuit reference image 1)
// ============================================================
function buildFormulaActor(
  name: string,
  colorHex: string,
  accentHex: string,
  carbonMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  isHuman: boolean,
  isMobile: boolean,
  tagTextures: THREE.CanvasTexture[]
): FormulaActor {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const paintMat = createMaterialPaint(colorHex, isMobile, {
    metalness: 0.36,
    roughness: 0.16,
    clearcoat: 1.0,
    envMapIntensity: 0.9,
  });
  const stripeMat = createMaterialPaint(accentHex, isMobile, {
    metalness: 0.2,
    roughness: 0.22,
    clearcoat: 0.9,
    envMapIntensity: 0.75,
  });
  const glassMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: 0x0b1524,
        metalness: 0.82,
        roughness: 0.1,
        envMapIntensity: 1.0,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x0b1524,
        metalness: 0.85,
        roughness: 0.06,
        clearcoat: 1.0,
        envMapIntensity: 1.1,
      });
  const tailLedMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e });
  const grilleMat = new THREE.MeshStandardMaterial({
    color: 0x101319,
    roughness: 0.88,
    metalness: 0.2,
    envMapIntensity: 0.2,
  });
  const plateMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Carbon aerodynamic floor undertray + front splitter
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(2.02, 0.08, 4.42),
    carbonMat
  );
  floor.position.set(0, 0.16, 0);
  floor.castShadow = !isMobile;
  floor.receiveShadow = !isMobile;
  bodyTiltGroup.add(floor);

  // Main low-slung GT3 body shell
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.92, 0.44, 4.08),
    paintMat
  );
  mainBody.position.set(0, 0.44, 0.02);
  mainBody.castShadow = !isMobile;
  bodyTiltGroup.add(mainBody);

  // Sloped front hood & bumper nose (faces -Z)
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.22, 1.38),
    paintMat
  );
  hood.position.set(0, 0.56, -1.42);
  hood.rotation.x = 0.14;
  bodyTiltGroup.add(hood);

  // Sculpted wide rear fenders / haunches
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.46, 1.72),
      paintMat
    );
    haunch.position.set(side * 0.84, 0.56, 1.12);
    bodyTiltGroup.add(haunch);

    const frontFender = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.36, 1.24),
      paintMat
    );
    frontFender.position.set(side * 0.84, 0.5, -1.25);
    bodyTiltGroup.add(frontFender);

    // Side skirt blade
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 2.2),
      carbonMat
    );
    skirt.position.set(side * 1.0, 0.18, -0.05);
    bodyTiltGroup.add(skirt);

    // Aero side mirror
    const mirror = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.11, 0.14),
      paintMat
    );
    mirror.position.set(side * 0.98, 0.82, -0.58);
    bodyTiltGroup.add(mirror);
  }

  // Tapered aerodynamic cabin greenhouse
  const cabinRoof = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.36, 1.65),
    paintMat
  );
  cabinRoof.position.set(0, 0.92, 0.02);
  cabinRoof.castShadow = !isMobile;
  bodyTiltGroup.add(cabinRoof);

  // Center livery racing stripe over roof & rear deck
  const centerStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.03, 3.65),
    stripeMat
  );
  centerStripe.position.set(0, 1.11, 0.05);
  bodyTiltGroup.add(centerStripe);

  // Front raked windshield
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.38, 0.65),
    glassMat
  );
  windshield.position.set(0, 0.86, -0.82);
  windshield.rotation.x = 0.72;
  bodyTiltGroup.add(windshield);

  // Side tinted windows
  for (const side of [-1, 1]) {
    const sideGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.28, 1.24),
      glassMat
    );
    sideGlass.position.set(side * 0.65, 0.9, 0.0);
    bodyTiltGroup.add(sideGlass);
  }

  // Rear louvered engine glass sloping down to deck
  const rearGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.16, 1.18),
    glassMat
  );
  rearGlass.position.set(0, 0.88, 1.15);
  rearGlass.rotation.x = -0.34;
  bodyTiltGroup.add(rearGlass);

  // Authentic GT3 rear fascia: recessed mesh grille + 4 circular glowing taillights
  const rearGrille = new THREE.Mesh(
    new THREE.BoxGeometry(1.74, 0.28, 0.08),
    grilleMat
  );
  rearGrille.position.set(0, 0.52, 2.05);
  bodyTiltGroup.add(rearGrille);

  for (const tx of [-0.74, -0.5, 0.5, 0.74]) {
    const tailLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.082, 0.082, 0.05, 16),
      tailLedMat
    );
    tailLamp.rotation.x = Math.PI / 2;
    tailLamp.position.set(tx, 0.55, 2.09);
    bodyTiltGroup.add(tailLamp);
  }

  // White rear race plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), plateMat);
  plate.position.set(0, 0.5, 2.08);
  bodyTiltGroup.add(plate);

  // Multi-fin carbon rear diffuser
  const diffuserBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.2, 0.24),
    carbonMat
  );
  diffuserBase.position.set(0, 0.24, 2.04);
  bodyTiltGroup.add(diffuserBase);

  for (const fx of [-0.66, -0.34, 0, 0.34, 0.66]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.24, 0.28),
      carbonMat
    );
    fin.position.set(fx, 0.24, 2.1);
    bodyTiltGroup.add(fin);
  }

  // Quad chrome exhaust tips
  for (const ex of [-0.46, -0.32, 0.32, 0.46]) {
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12),
      rimMat
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ex, 0.32, 2.14);
    bodyTiltGroup.add(tip);
  }

  // Swan-neck wide carbon GT3 rear wing & endplates
  const wingBlade = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.06, 0.38),
    carbonMat
  );
  wingBlade.position.set(0, 1.18, 1.94);
  wingBlade.rotation.x = -0.14;
  bodyTiltGroup.add(wingBlade);

  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.44, 0.18),
      carbonMat
    );
    pylon.position.set(side * 0.46, 0.96, 1.88);
    pylon.rotation.x = -0.18;
    bodyTiltGroup.add(pylon);

    const endplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.36, 0.48),
      carbonMat
    );
    endplate.position.set(side * 1.03, 1.16, 1.94);
    bodyTiltGroup.add(endplate);
  }

  // Translucent exhaust boost flame plume
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.25, 12),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flameMesh.rotation.x = Math.PI / 2;
  flameMesh.position.set(0, 0.34, 2.75);
  bodyTiltGroup.add(flameMesh);

  // 4 deep-dish wide slick wheels + multi-spoke silver rims + red calipers
  const wheelCoords: Array<[number, number, number, number]> = [
    [-0.98, 0.36, -1.28, 1.0],
    [0.98, 0.36, -1.28, 1.0],
    [-1.02, 0.39, 1.24, 1.09],
    [1.02, 0.39, 1.24, 1.09],
  ];
  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.6,
    roughness: 0.3,
  });

  for (const [wx, wy, wz, scale] of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    root.add(steerPivot);
    if (wz < 0) {
      frontSteerPivots.push(steerPivot);
    }

    const wheelGroup = new THREE.Group();

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36 * scale, 0.36 * scale, 0.38 * scale, 22),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.4 * scale, 16),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    // 5-spoke inner star
    for (let s = 0; s < 5; s += 1) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.41 * scale, 0.44 * scale, 0.045),
        rimMat
      );
      spoke.rotation.x = (s * Math.PI) / 5;
      wheelGroup.add(spoke);
    }

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, 0.12),
      caliperMat
    );
    caliper.position.set(wx < 0 ? 0.06 : -0.06, 0.14, -0.14);
    steerPivot.add(caliper);

    steerPivot.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  // Max 1 PointLight (human racer only)
  const underglowLight = isHuman
    ? new THREE.PointLight(new THREE.Color(colorHex), 0, 7.5)
    : null;
  if (underglowLight) {
    underglowLight.position.set(0, 0.35, 0.8);
    root.add(underglowLight);
  }

  if (isMobile) {
    addBlobShadow(root, 2.45, 4.95);
  }

  const tagBaseY = isHuman ? 2.15 : 1.95;
  const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
    name,
    isHuman,
    colorHex
  );
  nameTag.position.set(0, tagBaseY, 0);
  root.add(nameTag);
  tagTextures.push(tagTex);

  const fallbackVisuals: THREE.Object3D[] = bodyTiltGroup.children.filter(
    (child) => child !== flameMesh && child !== underglowLight
  );
  for (const child of root.children) {
    if (
      child !== bodyTiltGroup &&
      child !== underglowLight &&
      child !== nameTag &&
      child instanceof THREE.Group
    ) {
      fallbackVisuals.push(child);
    }
  }
  const modelHost = new THREE.Group();
  bodyTiltGroup.add(modelHost);

  return {
    kind: "racing",
    root,
    bodyTiltGroup,
    wheels,
    frontSteerPivots,
    flameMesh,
    underglowLight,
    nameTag,
    tagBaseY,
    prevLane: 0,
    wheelAngle: 0,
    colorHex,
    accentHex,
    modelHost,
    fallbackVisuals,
    hasCustomModel: false,
  };
}

// ============================================================
// 2. MUSCULAR ARTICULATED SPRINTER (Matches reference image 2)
// ============================================================
function buildSprinterActor(
  name: string,
  colorHex: string,
  accentHex: string,
  isHuman: boolean,
  isMobile: boolean,
  tagTextures: THREE.CanvasTexture[]
): SprinterActor {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x5c3422,
    roughness: 0.42,
    metalness: 0.08,
    envMapIntensity: 0.45,
  });
  const kitMat = createMaterialPaint(colorHex, isMobile, {
    metalness: 0.06,
    roughness: 0.46,
    clearcoat: 0.15,
    envMapIntensity: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.5,
    envMapIntensity: 0.3,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x161210,
    roughness: 0.9,
    envMapIntensity: 0.15,
  });
  const shoeSoleMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    envMapIntensity: 0.25,
  });
  const bibMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const bibStripeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

  // Hierarchical biomechanical pelvis root (handles vertical bounce + hip roll)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 1.02;
  root.add(pelvisGroup);

  const pelvis = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.22, 0.26),
    kitMat
  );
  pelvis.position.y = 0;
  pelvisGroup.add(pelvis);

  // Torso (forward lean + shoulder yaw counter-rotation)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.08;
  pelvisGroup.add(torsoGroup);

  // Muscular tapered chest & back singlet
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.21, 0.56, 12),
    kitMat
  );
  chest.scale.set(1.0, 1.0, 0.68);
  chest.position.y = 0.28;
  chest.castShadow = !isMobile;
  torsoGroup.add(chest);

  // Exposed muscular shoulders
  for (const side of [-1, 1]) {
    const deltoid = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      skinMat
    );
    deltoid.position.set(side * 0.29, 0.5, 0);
    torsoGroup.add(deltoid);
  }

  // Crisp white race bib pinned on back (+Z faces chase camera)
  const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.03), bibMat);
  bib.position.set(0, 0.3, 0.165);
  torsoGroup.add(bib);
  const bibBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.045, 0.035),
    bibStripeMat
  );
  bibBar.position.set(0, 0.34, 0.17);
  torsoGroup.add(bibBar);

  // Neck, headGroup & short athletic hair cap (headGroup counter-rotates to keep gaze locked ahead)
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.09, 0.14, 10),
    skinMat
  );
  neck.position.y = 0.62;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.79;
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 14),
    skinMat
  );
  head.scale.set(0.92, 1.05, 0.98);
  head.castShadow = !isMobile;
  headGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.y = 0.02;
  hair.rotation.x = 0.18;
  headGroup.add(hair);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm + Hand)
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.49, 0);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.24, 6, 10),
      skinMat
    );
    upperArm.position.y = -0.17;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.32;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.056, 0.22, 6, 10),
      skinMat
    );
    forearm.position.y = -0.15;
    elbow.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      skinMat
    );
    hand.position.y = -0.3;
    elbow.add(hand);

    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Articulated Legs attached to pelvis (Hip -> Muscular Thigh -> Knee -> Calf + Shoe)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, -0.05, 0);

    const shortLeg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.105, 0.18, 6, 10),
      kitMat
    );
    shortLeg.position.y = -0.13;
    hip.add(shortLeg);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.092, 0.24, 6, 10),
      skinMat
    );
    thigh.position.y = -0.28;
    thigh.castShadow = !isMobile;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.45;
    hip.add(knee);

    const calf = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.34, 6, 10),
      skinMat
    );
    calf.position.y = -0.22;
    knee.add(calf);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.44, 0);
    knee.add(ankle);

    const shoeUpper = new THREE.Mesh(
      new THREE.BoxGeometry(0.135, 0.085, 0.28),
      accentMat
    );
    shoeUpper.position.set(0, -0.02, -0.06);
    ankle.add(shoeUpper);

    const shoeSole = new THREE.Mesh(
      new THREE.BoxGeometry(0.142, 0.04, 0.3),
      shoeSoleMat
    );
    shoeSole.position.set(0, -0.07, -0.06);
    ankle.add(shoeSole);

    pelvisGroup.add(hip);
    return { hip, knee, ankle };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Subtle boost / stumble ring on track
  const boostRing = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.72, 24),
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

  if (isMobile) {
    addBlobShadow(root, 1.35, 1.35);
  }

  const tagBaseY = isHuman ? 2.55 : 2.35;
  const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
    name,
    isHuman,
    colorHex
  );
  nameTag.position.set(0, tagBaseY, 0);
  root.add(nameTag);
  tagTextures.push(tagTex);

  const modelHost = new THREE.Group();
  root.add(modelHost);

  return {
    kind: "sprinting",
    root,
    pelvisGroup,
    torsoGroup,
    headGroup,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightAnkle: rightLeg.ankle,
    boostRing,
    nameTag,
    tagBaseY,
    stridePhase: Math.random(),
    prevLane: 0,
    colorHex,
    accentHex,
    modelHost,
    fallbackVisuals: [pelvisGroup],
    hasCustomModel: false,
  };
}

// ============================================================
// 3. MOTOGP SUPERBIKE + TUCKED RIDER (Matches reference image 3)
// ============================================================
function buildBikeActor(
  name: string,
  colorHex: string,
  accentHex: string,
  carbonMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  isHuman: boolean,
  isMobile: boolean,
  tagTextures: THREE.CanvasTexture[]
): BikeActor {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const paintMat = createMaterialPaint(colorHex, isMobile, {
    metalness: 0.56,
    roughness: 0.18,
    clearcoat: 1.0,
    envMapIntensity: 0.9,
  });
  const accentMat = createMaterialPaint(accentHex, isMobile, {
    metalness: 0.3,
    roughness: 0.24,
    clearcoat: 0.85,
    envMapIntensity: 0.75,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.65,
    roughness: 0.28,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.24,
  });
  const glassMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        roughness: 0.12,
        metalness: 0.82,
        transparent: true,
        opacity: 0.88,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x0b1220,
        roughness: 0.06,
        metalness: 0.85,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      });
  const tailLedMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.55,
    metalness: 0.2,
  });

  // Front steering assembly (forks, front wheel & clip-on handlebars counter-steer into turns)
  const frontSteerGroup = new THREE.Group();
  frontSteerGroup.position.set(0, 0.72, -0.78);
  bodyTiltGroup.add(frontSteerGroup);

  // Wide muscular rear slick + front slick tires with multi-spoke rims & brakes
  const wheels: THREE.Group[] = [];
  const wheelCoords = [
    { z: -0.98, r: 0.35, w: 0.18 },
    { z: 0.94, r: 0.38, w: 0.28 },
  ];
  for (const wc of wheelCoords) {
    const isFront = wc.z < 0;
    const wheelGroup = new THREE.Group();
    if (isFront) {
      wheelGroup.position.set(0, wc.r - 0.72, wc.z + 0.78);
    } else {
      wheelGroup.position.set(0, wc.r, wc.z);
    }

    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(wc.r - wc.w * 0.32, wc.w * 0.36, 12, 24),
      tireMat
    );
    tire.rotation.y = Math.PI / 2;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wc.r * 0.56, wc.r * 0.56, wc.w * 0.72, 16),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    for (const rot of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(wc.w * 0.78, wc.r * 1.08, 0.045),
        paintMat
      );
      spoke.rotation.x = rot;
      wheelGroup.add(spoke);
    }

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(wc.r * 0.46, wc.r * 0.46, 0.02, 18),
      discMat
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = wc.w * 0.44;
    wheelGroup.add(disc);

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.11, 0.1),
      caliperMat
    );
    if (isFront) {
      caliper.position.set(wc.w * 0.46, wc.r - 0.72 + wc.r * 0.34, wc.z + 0.78 - wc.r * 0.2);
      frontSteerGroup.add(caliper);
      frontSteerGroup.add(wheelGroup);
    } else {
      caliper.position.set(wc.w * 0.46, wc.r + wc.r * 0.34, wc.z - wc.r * 0.2);
      bodyTiltGroup.add(caliper);
      bodyTiltGroup.add(wheelGroup);
    }
    wheels.push(wheelGroup);
  }

  // Rear swingarm connecting chassis to rear axle
  for (const side of [-0.18, 0.18]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.11, 0.72),
      rimMat
    );
    arm.position.set(side, 0.44, 0.62);
    arm.rotation.x = 0.18;
    bodyTiltGroup.add(arm);
  }

  // Front inverted forks (relative to frontSteerGroup pivot)
  for (const side of [-0.14, 0.14]) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.026, 0.82, 10),
      rimMat
    );
    fork.position.set(side, 0, 0);
    fork.rotation.x = 0.38;
    frontSteerGroup.add(fork);
  }

  // Twin-spar carbon chassis, contoured tank, aerodynamic fairing & sharp tail
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.38, 1.48),
    carbonMat
  );
  chassis.position.set(0, 0.68, 0.02);
  chassis.castShadow = !isMobile;
  bodyTiltGroup.add(chassis);

  const tank = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.48, 8, 14),
    paintMat
  );
  tank.rotation.x = Math.PI / 2 + 0.08;
  tank.position.set(0, 0.96, -0.08);
  bodyTiltGroup.add(tank);

  const fairing = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.23, 0.46, 8, 14),
    paintMat
  );
  fairing.rotation.x = Math.PI / 2 + 0.24;
  fairing.position.set(0, 0.88, -0.74);
  bodyTiltGroup.add(fairing);

  const windscreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat
  );
  windscreen.position.set(0, 1.08, -0.66);
  windscreen.rotation.x = -0.55;
  windscreen.scale.set(0.95, 0.85, 1.35);
  bodyTiltGroup.add(windscreen);

  // Sharp upswept MotoGP tail section with glowing LED strip
  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.74),
    paintMat
  );
  tail.position.set(0, 1.02, 0.78);
  tail.rotation.x = -0.28;
  bodyTiltGroup.add(tail);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.055, 0.04),
    tailLedMat
  );
  taillight.position.set(0, 1.1, 1.14);
  bodyTiltGroup.add(taillight);

  // Angled right-side titanium/carbon exhaust canister
  const exhaustPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.052, 0.72, 12),
    carbonMat
  );
  exhaustPipe.rotation.x = Math.PI / 2 - 0.34;
  exhaustPipe.position.set(0.24, 0.62, 0.86);
  bodyTiltGroup.add(exhaustPipe);

  const exhaustTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12),
    rimMat
  );
  exhaustTip.rotation.x = Math.PI / 2 - 0.34;
  exhaustTip.position.set(0.24, 0.73, 1.2);
  bodyTiltGroup.add(exhaustTip);

  // Clip-on handlebars (turn with frontSteerGroup)
  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.78, 10),
    rimMat
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.33, 0.22);
  frontSteerGroup.add(bar);

  // Nested Rider Group for authentic MotoGP hang-off body English
  const riderGroup = new THREE.Group();
  bodyTiltGroup.add(riderGroup);

  const riderSuitMat = createMaterialPaint(colorHex, isMobile, {
    metalness: 0.14,
    roughness: 0.38,
    clearcoat: 0.45,
    envMapIntensity: 0.5,
  });

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.42, 8, 12),
    riderSuitMat
  );
  torso.position.set(0, 1.28, 0.18);
  torso.rotation.x = Math.PI / 2 - 0.42;
  torso.castShadow = !isMobile;
  riderGroup.add(torso);

  // Aerodynamic leather speed hump on upper back
  const hump = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.24, 6, 10),
    accentMat
  );
  hump.position.set(0, 1.44, 0.14);
  hump.rotation.x = Math.PI / 2 - 0.48;
  riderGroup.add(hump);

  // Tucked shoulders, gloved arms, bent thighs, calves, knee sliders & racing boots
  for (const side of [-1, 1]) {
    const sx = side * 0.25;
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.42, 6, 8),
      riderSuitMat
    );
    arm.position.set(sx, 1.16, -0.24);
    arm.rotation.x = Math.PI / 2 - 0.22;
    arm.rotation.z = side > 0 ? 0.18 : -0.18;
    riderGroup.add(arm);

    const shoulderStripe = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 10, 8),
      accentMat
    );
    shoulderStripe.position.set(side * 0.22, 1.32, -0.02);
    riderGroup.add(shoulderStripe);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.095, 0.34, 6, 8),
      riderSuitMat
    );
    thigh.position.set(side * 0.27, 0.9, 0.22);
    thigh.rotation.x = 0.68;
    thigh.rotation.z = side * -0.16;
    riderGroup.add(thigh);

    const slider = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.09, 0.11),
      accentMat
    );
    slider.position.set(side * 0.36, 0.78, 0.04);
    riderGroup.add(slider);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.1, 0.26),
      bootMat
    );
    boot.position.set(side * 0.26, 0.56, 0.36);
    riderGroup.add(boot);
  }

  // Full-face aerodynamic racing helmet + visor
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 18, 16),
    paintMat
  );
  helmet.position.set(0, 1.52, -0.22);
  helmet.scale.set(0.95, 0.98, 1.1);
  riderGroup.add(helmet);

  const helmetStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.28, 0.38),
    accentMat
  );
  helmetStripe.position.set(0, 1.58, -0.22);
  riderGroup.add(helmetStripe);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.206, 14, 10, -0.9, 1.8, 0.9, 0.65),
    glassMat
  );
  visor.position.set(0, 1.52, -0.24);
  riderGroup.add(visor);

  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 1.2, 10),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flameMesh.rotation.x = Math.PI / 2;
  flameMesh.position.set(0.24, 0.78, 1.72);
  bodyTiltGroup.add(flameMesh);

  // Max 1 PointLight (human racer only)
  const underglowLight = isHuman
    ? new THREE.PointLight(new THREE.Color(colorHex), 0, 6.5)
    : null;
  if (underglowLight) {
    underglowLight.position.set(0, 0.32, 0.6);
    bodyTiltGroup.add(underglowLight);
  }

  if (isMobile) {
    addBlobShadow(root, 1.55, 2.85);
  }

  const tagBaseY = isHuman ? 2.45 : 2.25;
  const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
    name,
    isHuman,
    colorHex
  );
  nameTag.position.set(0, tagBaseY, 0);
  root.add(nameTag);
  tagTextures.push(tagTex);

  const fallbackVisuals: THREE.Object3D[] = bodyTiltGroup.children.filter(
    (child) => child !== flameMesh && child !== underglowLight
  );
  const modelHost = new THREE.Group();
  bodyTiltGroup.add(modelHost);

  return {
    kind: "bike",
    root,
    bodyTiltGroup,
    frontSteerGroup,
    riderGroup,
    wheels,
    flameMesh,
    underglowLight,
    nameTag,
    tagBaseY,
    prevLane: 0,
    wheelAngle: 0,
    colorHex,
    accentHex,
    modelHost,
    fallbackVisuals,
    hasCustomModel: false,
  };
}

export function ThreeRaceViewport({
  matchRef,
  discipline,
  trackDistanceM,
  laneCount,
  isReplayMode = false,
  matchInstanceKey = 0,
  onStepFrame,
}: ThreeRaceViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onStepFrameRef = useRef<ThreeRaceViewportProps["onStepFrame"]>(onStepFrame);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    onStepFrameRef.current = onStepFrame;
  }, [onStepFrame]);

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

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.25 : 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isMobileViewport;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
    scene.fog = new THREE.FogExp2(0xb8dcf5, 0.0022);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 420);
    camera.position.set(0, 3.2, 7.6);

    // Sunny daylight outdoor lighting rig (no synchronous PMREMGenerator bake)
    const hemiLight = new THREE.HemisphereLight(0xaed8ff, 0x7a6f57, 1.38);
    scene.add(hemiLight);

    const skyFillLight = new THREE.DirectionalLight(0xaed8ff, 0.52);
    skyFillLight.position.set(-18, 22, 16);
    scene.add(skyFillLight);

    const sunLight = new THREE.DirectionalLight(0xfff6e5, 2.55);
    sunLight.position.set(24, 34, -16);
    sunLight.castShadow = !isMobileViewport;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 140;
    sunLight.shadow.camera.left = -28;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 48;
    sunLight.shadow.camera.bottom = -48;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(0xc2e0ff, 0.5);
    fillLight.position.set(-20, 14, 18);
    scene.add(fillLight);

    // Cached module-level textures (NEVER disposed in unmount cleanup)
    const skyTex = createDaylightSkyTexture();
    const gantryBannerTex = createGantryBannerTexture();
    const bumpTex = createMicroReliefBumpTexture();
    const carbonTex = createCarbonWeaveTexture();

    // Per-mount textures (DISPOSED in unmount cleanup)
    const trackTex = createTrackSurfaceTexture(discipline, laneCount);
    const gridTex =
      discipline === "racing" || discipline === "bike"
        ? createStartGridTexture(laneCount)
        : null;
    const checkerTex = createCheckeredBannerTexture();
    const tagTextures: THREE.CanvasTexture[] = [];

    // Daylight Sky Dome with cumulus clouds
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 24, 16),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
      })
    );
    scene.add(skyDome);

    const trackWidth = laneCount * LANE_WIDTH;
    const visualTrackLength = trackDistanceM + 260;
    const trackCenterZ = -(trackDistanceM * 0.5);

    // Dry grass & earth infield surrounding the circuit
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x787e52,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.25,
    });
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(240, visualTrackLength + 200),
      apronMat
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, -0.04, trackCenterZ);
    apron.receiveShadow = !isMobileViewport;
    scene.add(apron);

    // Sun-baked weathered asphalt track surface (low clearcoat so it looks dry & realistic)
    const trackMat = isMobileViewport
      ? new THREE.MeshStandardMaterial({
          map: trackTex,
          bumpMap: bumpTex,
          bumpScale: 0.03,
          roughness: 0.8,
          metalness: 0.02,
          envMapIntensity: 0.28,
        })
      : new THREE.MeshPhysicalMaterial({
          map: trackTex,
          bumpMap: bumpTex,
          bumpScale: 0.04,
          roughness: 0.78,
          metalness: 0.02,
          clearcoat: 0.08,
          clearcoatRoughness: 0.8,
          envMapIntensity: 0.3,
        });
    const trackMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth, visualTrackLength),
      trackMat
    );
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, 0, trackCenterZ);
    trackMesh.receiveShadow = !isMobileViewport;
    scene.add(trackMesh);

    // Painted white staggered starting grid boxes (cars & bikes)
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

    // Concrete barrier walls + translucent wire catch-fence panels along both verges
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xcfc7b8,
      roughness: 0.9,
      metalness: 0.04,
      envMapIntensity: 0.28,
    });
    const fenceMat = new THREE.MeshBasicMaterial({
      color: 0x8b95a1,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const side of [-1, 1]) {
      const wallX = side * (trackWidth / 2 + 2.8);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.95, visualTrackLength),
        barrierMat
      );
      wall.position.set(wallX, 0.475, trackCenterZ);
      wall.receiveShadow = !isMobileViewport;
      scene.add(wall);

      const fence = new THREE.Mesh(
        new THREE.PlaneGeometry(visualTrackLength, 2.2),
        fenceMat
      );
      fence.rotation.y = Math.PI / 2;
      fence.position.set(wallX, 2.05, trackCenterZ);
      scene.add(fence);
    }

    // Checkered Finish Line Strip on Asphalt
    const finishGround = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth - 0.6, 3.2),
      new THREE.MeshBasicMaterial({ map: checkerTex })
    );
    finishGround.rotation.x = -Math.PI / 2;
    finishGround.position.set(0, 0.015, -trackDistanceM);
    scene.add(finishGround);

    // Metallic Overhead Start/Intermediate/Finish Truss Gantries with Sponsor Banners & Light Pods
    const gantryMetalMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.72,
      roughness: 0.36,
      envMapIntensity: 0.6,
    });
    const podHousingMat = new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.5,
      metalness: 0.3,
    });
    const startLampMat = new THREE.MeshBasicMaterial({ color: 0xff2d20 });
    const gantryBannerMat = new THREE.MeshBasicMaterial({ map: gantryBannerTex });

    const gantryPositions = new Set<number>([48, trackDistanceM]);
    for (let m = 340; m < trackDistanceM - 120; m += 340) {
      gantryPositions.add(m);
    }

    for (const zDist of gantryPositions) {
      const isFinish = zDist === trackDistanceM;
      const gantry = new THREE.Group();
      gantry.position.set(0, 0, -zDist);

      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 6.2, 0.42),
          gantryMetalMat
        );
        pillar.position.set(side * (trackWidth / 2 + 2.6), 3.1, 0);
        gantry.add(pillar);
      }

      const spanW = trackWidth + 5.6;
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(spanW, 0.96, 0.48),
        isFinish
          ? new THREE.MeshBasicMaterial({ map: checkerTex })
          : gantryBannerMat
      );
      beam.position.set(0, 5.75, 0);
      gantry.add(beam);

      // 5 hanging start/race signal light pods under center
      for (let p = -2; p <= 2; p += 1) {
        const pod = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.58, 0.24),
          podHousingMat
        );
        pod.position.set(p * 0.46, 4.96, 0);
        gantry.add(pod);

        const lamp = new THREE.Mesh(
          new THREE.CircleGeometry(0.08, 10),
          isFinish
            ? new THREE.MeshBasicMaterial({ color: 0x30d158 })
            : startLampMat
        );
        lamp.position.set(p * 0.46, 4.86, 0.13);
        gantry.add(lamp);
      }
      scene.add(gantry);
    }

    // Recycled Daylight Scenery Pool with shared geometries & textured paddock facades
    const SCENERY_POOL_COUNT = isMobileViewport ? 6 : 9;
    const SCENERY_SPACING = 46;
    const sceneryBlocks: THREE.Group[] = [];
    const wavingFlags: Array<{
      strips: [THREE.Mesh, THREE.Mesh, THREE.Mesh];
      phase: number;
    }> = [];

    const sandstoneFacadeMat = new THREE.MeshStandardMaterial({
      map: createPaddockFacadeTexture(false),
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const terracottaFacadeMat = new THREE.MeshStandardMaterial({
      map: createPaddockFacadeTexture(true),
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const sandstoneTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe2be84,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const terracottaTrimMat = new THREE.MeshStandardMaterial({
      color: 0x8a3a35,
      roughness: 0.86,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const grandstandMat = new THREE.MeshStandardMaterial({
      color: 0xcfc6b6,
      roughness: 0.9,
      envMapIntensity: 0.25,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x646b73,
      roughness: 0.72,
      metalness: 0.25,
      envMapIntensity: 0.35,
    });
    const crowdBandMat = new THREE.MeshStandardMaterial({
      color: 0x2a3548,
      roughness: 0.85,
      envMapIntensity: 0.2,
    });
    const treeMat = new THREE.MeshStandardMaterial({
      color: 0x3b5e2b,
      roughness: 0.92,
      envMapIntensity: 0.2,
    });
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x9aa4b2,
      metalness: 0.72,
      roughness: 0.35,
      envMapIntensity: 0.55,
    });
    const solarMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.22,
    });
    const flagGreenMat = new THREE.MeshStandardMaterial({
      color: 0x008751,
      side: THREE.DoubleSide,
      roughness: 0.78,
    });
    const flagWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      side: THREE.DoubleSide,
      roughness: 0.78,
    });

    // Shared scenery geometries (created once, reused across every recycled block)
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 10.6, 8);
    const armGeo = new THREE.BoxGeometry(1.5, 0.12, 0.14);
    const solarGeo = new THREE.BoxGeometry(1.8, 0.08, 0.9);
    const fPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6);
    const buildingGeo = new THREE.BoxGeometry(8.5, 8.6, 26);
    const slabGeo = new THREE.BoxGeometry(10.6, 0.36, 26.8);
    const tierBaseGeo = new THREE.BoxGeometry(9.5, 4.4, 34);
    const crowdGeo = new THREE.BoxGeometry(6.8, 2.2, 32.4);
    const roofGeo = new THREE.BoxGeometry(11.5, 0.42, 35.6);
    const supportGeo = new THREE.BoxGeometry(0.32, 6.2, 0.32);
    const crownGeo = new THREE.SphereGeometry(4.8, 10, 8);
    const flagPoleGeo = new THREE.CylinderGeometry(0.08, 0.11, 13.5, 8);
    const flagStripGeo = new THREE.BoxGeometry(0.08, 2.2, 1.15);

    for (let i = 0; i < SCENERY_POOL_COUNT; i += 1) {
      const block = new THREE.Group();

      // Angled silver solar/LED street lamps (both sides, every 23m)
      for (const side of [-1, 1]) {
        const wallX = side * (trackWidth / 2 + 2.8);
        for (const zOff of [-11.5, 11.5]) {
          const pole = new THREE.Mesh(poleGeo, poleMat);
          pole.position.set(wallX + side * 0.45, 5.3, zOff);
          block.add(pole);

          const arm = new THREE.Mesh(armGeo, poleMat);
          arm.position.set(wallX - side * 0.2, 10.5, zOff);
          arm.rotation.z = side * 0.22;
          block.add(arm);

          const solarPanel = new THREE.Mesh(solarGeo, solarMat);
          solarPanel.position.set(wallX + side * 0.45, 10.85, zOff);
          solarPanel.rotation.x = 0.25;
          block.add(solarPanel);
        }

        // Fence support posts (desktop only for extra draw-call headroom on mobile)
        if (!isMobileViewport) {
          for (let fz = -18; fz <= 18; fz += 9) {
            const fPost = new THREE.Mesh(fPostGeo, poleMat);
            fPost.position.set(wallX, 1.6, fz);
            block.add(fPost);
          }
        }
      }

      // LEFT SIDE: Textured 2-story paddock/pit building + 2 overhanging balcony slabs
      const leftBaseX = -(trackWidth / 2 + 12.2);
      const isTerracotta = i % 3 === 1;
      const building = new THREE.Mesh(
        buildingGeo,
        isTerracotta ? terracottaFacadeMat : sandstoneFacadeMat
      );
      building.position.set(leftBaseX, 4.3, 0);
      block.add(building);

      for (const by of [4.1, 8.75]) {
        const slab = new THREE.Mesh(
          slabGeo,
          isTerracotta ? sandstoneTrimMat : terracottaTrimMat
        );
        slab.position.set(leftBaseX + 0.9, by, 0);
        block.add(slab);
      }

      // Flagpole flying a multi-segment waving green-white-green Nigerian flag on every 2nd block
      if (i % 2 === 0) {
        const flagPoleX = -(trackWidth / 2 + 5.8);
        const flagPole = new THREE.Mesh(flagPoleGeo, poleMat);
        flagPole.position.set(flagPoleX, 6.75, -6);
        block.add(flagPole);

        const flagPivot = new THREE.Group();
        flagPivot.position.set(flagPoleX, 12.1, -6);
        const greenLeft = new THREE.Mesh(flagStripGeo, flagGreenMat);
        greenLeft.position.set(0.6, 0, 0);
        greenLeft.rotation.y = Math.PI / 2;

        const whiteMid = new THREE.Mesh(flagStripGeo, flagWhiteMat);
        whiteMid.position.set(1.72, 0, 0);
        whiteMid.rotation.y = Math.PI / 2;

        const greenRight = new THREE.Mesh(flagStripGeo, flagGreenMat);
        greenRight.position.set(2.84, 0, 0);
        greenRight.rotation.y = Math.PI / 2;

        flagPivot.add(greenLeft, whiteMid, greenRight);
        block.add(flagPivot);
        wavingFlags.push({
          strips: [greenLeft, whiteMid, greenRight],
          phase: i * 1.1,
        });
      }

      // RIGHT SIDE: Covered stadium grandstand with sloped roof overhang & crowd band
      const rightBaseX = trackWidth / 2 + 12.4;
      const tierBase = new THREE.Mesh(tierBaseGeo, grandstandMat);
      tierBase.position.set(rightBaseX, 2.2, 0);
      block.add(tierBase);

      const crowdBand = new THREE.Mesh(crowdGeo, crowdBandMat);
      crowdBand.position.set(rightBaseX - 1.1, 4.9, 0);
      crowdBand.rotation.z = 0.24;
      block.add(crowdBand);

      const standRoof = new THREE.Mesh(roofGeo, roofMat);
      standRoof.position.set(rightBaseX - 0.6, 9.8, 0);
      standRoof.rotation.z = 0.14;
      block.add(standRoof);

      for (let cz = -14; cz <= 14; cz += 7) {
        const support = new THREE.Mesh(supportGeo, poleMat);
        support.position.set(rightBaseX - 4.5, 6.4, cz);
        block.add(support);
      }

      // Tropical dark-green tree crown clusters behind both sides
      for (const side of [-1, 1]) {
        const tx = side * (trackWidth / 2 + 23.5);
        for (const tz of [-16, -2, 12]) {
          const crown = new THREE.Mesh(crownGeo, treeMat);
          const s = 0.92 + ((i + Math.abs(tz)) % 3) * 0.16;
          crown.position.set(tx + (tz % 4), 4.6, tz);
          crown.scale.set(1.2 * s, 0.85 * s, 1.2 * s);
          block.add(crown);
        }
      }

      block.position.z = -i * SCENERY_SPACING + 12;
      scene.add(block);
      sceneryBlocks.push(block);
    }

    // Check if the rigged .glb template is already cached so we can skip building heavy fallback meshes
    const cachedTemplate = getCachedRaceModel(discipline);

    // Shared racer materials (only needed when spawning procedural fallback geometry)
    const carbonMat = cachedTemplate
      ? null
      : new THREE.MeshStandardMaterial({
          map: carbonTex,
          bumpMap: carbonTex,
          bumpScale: 0.02,
          roughness: 0.42,
          metalness: 0.35,
          envMapIntensity: 0.45,
        });
    const tireMat = cachedTemplate
      ? null
      : new THREE.MeshStandardMaterial({
          color: 0x16181d,
          roughness: 0.86,
          metalness: 0.04,
          envMapIntensity: 0.25,
        });
    const rimMat = cachedTemplate
      ? null
      : new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.88,
          roughness: 0.22,
          envMapIntensity: 0.95,
        });

    const buildLightFormulaActor = (
      name: string,
      colorHex: string,
      accentHex: string,
      isHuman: boolean,
      template: THREE.Group
    ): FormulaActor => {
      const root = new THREE.Group();
      const bodyTiltGroup = new THREE.Group();
      root.add(bodyTiltGroup);

      const flameMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 1.35, 10),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flameMesh.rotation.x = Math.PI / 2;
      flameMesh.position.set(0, 0.34, 2.55);
      bodyTiltGroup.add(flameMesh);

      const underglowLight = isHuman
        ? new THREE.PointLight(new THREE.Color(colorHex), 0, 7.5)
        : null;
      if (underglowLight) {
        underglowLight.position.set(0, 0.35, 0.8);
        root.add(underglowLight);
      }
      if (isMobileViewport) addBlobShadow(root, 2.45, 4.95);

      const tagBaseY = isHuman ? 2.15 : 1.95;
      const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
        name,
        isHuman,
        colorHex
      );
      nameTag.position.set(0, tagBaseY, 0);
      root.add(nameTag);
      tagTextures.push(tagTex);

      const modelHost = new THREE.Group();
      bodyTiltGroup.add(modelHost);
      const rig = createRacerModelInstance(
        "racing",
        template,
        colorHex,
        accentHex,
        isMobileViewport
      );
      modelHost.add(rig.root);

      return {
        kind: "racing",
        root,
        bodyTiltGroup,
        wheels: [],
        frontSteerPivots: [],
        flameMesh,
        underglowLight,
        nameTag,
        tagBaseY,
        prevLane: 0,
        wheelAngle: 0,
        colorHex,
        accentHex,
        modelHost,
        fallbackVisuals: [],
        hasCustomModel: true,
        customRig: rig.kind === "racing" ? rig : undefined,
      };
    };

    const buildLightBikeActor = (
      name: string,
      colorHex: string,
      accentHex: string,
      isHuman: boolean,
      template: THREE.Group
    ): BikeActor => {
      const root = new THREE.Group();
      const bodyTiltGroup = new THREE.Group();
      root.add(bodyTiltGroup);

      const flameMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 1.2, 10),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flameMesh.rotation.x = Math.PI / 2;
      flameMesh.position.set(0.24, 0.78, 1.72);
      bodyTiltGroup.add(flameMesh);

      const underglowLight = isHuman
        ? new THREE.PointLight(new THREE.Color(colorHex), 0, 6.5)
        : null;
      if (underglowLight) {
        underglowLight.position.set(0, 0.32, 0.6);
        bodyTiltGroup.add(underglowLight);
      }
      if (isMobileViewport) addBlobShadow(root, 1.55, 2.85);

      const tagBaseY = isHuman ? 2.45 : 2.25;
      const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
        name,
        isHuman,
        colorHex
      );
      nameTag.position.set(0, tagBaseY, 0);
      root.add(nameTag);
      tagTextures.push(tagTex);

      const modelHost = new THREE.Group();
      bodyTiltGroup.add(modelHost);
      const rig = createRacerModelInstance(
        "bike",
        template,
        colorHex,
        accentHex,
        isMobileViewport
      );
      modelHost.add(rig.root);

      return {
        kind: "bike",
        root,
        bodyTiltGroup,
        frontSteerGroup: new THREE.Group(),
        riderGroup: new THREE.Group(),
        wheels: [],
        flameMesh,
        underglowLight,
        nameTag,
        tagBaseY,
        prevLane: 0,
        wheelAngle: 0,
        colorHex,
        accentHex,
        modelHost,
        fallbackVisuals: [],
        hasCustomModel: true,
        customRig: rig.kind === "bike" ? rig : undefined,
      };
    };

    const buildLightSprinterActor = (
      name: string,
      colorHex: string,
      accentHex: string,
      isHuman: boolean,
      template: THREE.Group
    ): SprinterActor => {
      const root = new THREE.Group();
      const empty = () => new THREE.Group();

      const boostRing = new THREE.Mesh(
        new THREE.RingGeometry(0.48, 0.72, 24),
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

      if (isMobileViewport) addBlobShadow(root, 1.35, 1.35);

      const tagBaseY = isHuman ? 2.55 : 2.35;
      const { sprite: nameTag, texture: tagTex } = createRacerTagSprite(
        name,
        isHuman,
        colorHex
      );
      nameTag.position.set(0, tagBaseY, 0);
      root.add(nameTag);
      tagTextures.push(tagTex);

      const modelHost = new THREE.Group();
      root.add(modelHost);
      const rig = createRacerModelInstance(
        "sprinting",
        template,
        colorHex,
        accentHex,
        isMobileViewport
      );
      modelHost.add(rig.root);

      return {
        kind: "sprinting",
        root,
        pelvisGroup: empty(),
        torsoGroup: empty(),
        headGroup: empty(),
        leftShoulder: empty(),
        rightShoulder: empty(),
        leftElbow: empty(),
        rightElbow: empty(),
        leftHip: empty(),
        rightHip: empty(),
        leftKnee: empty(),
        rightKnee: empty(),
        leftAnkle: empty(),
        rightAnkle: empty(),
        boostRing,
        nameTag,
        tagBaseY,
        stridePhase: Math.random(),
        prevLane: 0,
        colorHex,
        accentHex,
        modelHost,
        fallbackVisuals: [],
        hasCustomModel: true,
        customRig: rig.kind === "sprinting" ? rig : undefined,
      };
    };

    // Spawn 3D Actors matching initial match state
    const actors = new Map<string, SceneActor>();
    const initialPlayers = matchRef.current?.players ?? [];
    for (const p of initialPlayers) {
      const actor: SceneActor = cachedTemplate
        ? discipline === "racing"
          ? buildLightFormulaActor(
              p.name,
              p.colorHex,
              p.accentHex,
              p.isHuman,
              cachedTemplate
            )
          : discipline === "bike"
          ? buildLightBikeActor(
              p.name,
              p.colorHex,
              p.accentHex,
              p.isHuman,
              cachedTemplate
            )
          : buildLightSprinterActor(
              p.name,
              p.colorHex,
              p.accentHex,
              p.isHuman,
              cachedTemplate
            )
        : discipline === "racing"
        ? buildFormulaActor(
            p.name,
            p.colorHex,
            p.accentHex,
            carbonMat!,
            tireMat!,
            rimMat!,
            p.isHuman,
            isMobileViewport,
            tagTextures
          )
        : discipline === "bike"
        ? buildBikeActor(
            p.name,
            p.colorHex,
            p.accentHex,
            carbonMat!,
            tireMat!,
            rimMat!,
            p.isHuman,
            isMobileViewport,
            tagTextures
          )
        : buildSprinterActor(
            p.name,
            p.colorHex,
            p.accentHex,
            p.isHuman,
            isMobileViewport,
            tagTextures
          );

      actor.prevLane = p.lane;
      const laneOffsetX = (p.lane - (laneCount - 1) / 2) * LANE_WIDTH;
      actor.root.position.set(laneOffsetX, 0, -p.distanceM);
      scene.add(actor.root);
      actors.set(p.id, actor);
    }

    // Swap procedural racer meshes once async .glb load completes (cold start only)
    let modelCancelled = false;
    const attachCustomModels = (template: THREE.Group) => {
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
        if (actor.kind === "racing" && rig.kind === "racing") {
          actor.customRig = rig;
        } else if (actor.kind === "bike" && rig.kind === "bike") {
          actor.customRig = rig;
        } else if (actor.kind === "sprinting" && rig.kind === "sprinting") {
          actor.customRig = rig;
        }
        for (const fb of actor.fallbackVisuals) {
          fb.visible = false;
        }
        actor.hasCustomModel = true;
      }
    };
    if (!cachedTemplate) {
      void loadRaceModel(discipline)
        .then(attachCustomModels)
        .catch(() => {
          // Keep procedural fallback visuals if the .glb cannot be loaded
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

      // Single unified rAF loop: step match physics right before rendering
      onStepFrameRef.current?.(dt, nowMs);

      const state = matchRef.current;
      if (!state) {
        renderer.render(scene, camera);
        return;
      }

      // Start gantry signal light keyframe (crimson launch lights -> green Go!)
      startLampMat.color.setHex(state.elapsedSec < 0.75 ? 0xff2d20 : 0x30d158);

      // Multi-segment cloth wave keyframe for Nigerian flags
      if (!prefersReducedMotion) {
        const waveTime = nowMs * 0.0045;
        for (const f of wavingFlags) {
          for (let si = 0; si < 3; si += 1) {
            const strip = f.strips[si];
            const phase = waveTime + f.phase + si * 0.75;
            strip.rotation.y = Math.PI / 2 + Math.sin(phase) * (0.08 + si * 0.07);
            strip.position.z = Math.sin(phase) * (0.05 + si * 0.08);
          }
        }
      }

      let humanPlayer = state.players[0];

      for (const p of state.players) {
        if (p.isHuman) humanPlayer = p;
        const actor = actors.get(p.id);
        if (!actor) continue;

        const laneX = (p.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const zPos = -p.distanceM;
        const laneVel = (p.lane - actor.prevLane) / dt;
        actor.prevLane = p.lane;

        // Active player arrow tag vertical bob animation
        if (p.isHuman && !prefersReducedMotion) {
          actor.nameTag.position.y =
            actor.tagBaseY + Math.sin(nowMs * 0.0065) * 0.14;
        }

        if (actor.kind === "racing") {
          actor.root.position.set(laneX, 0, zPos);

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

          // Front wheel steering & 360° tire/rim spin (rigged GLB or procedural fallback)
          actor.wheelAngle += p.speedKmh * 0.18 * dt;
          if (actor.customRig) {
            const targetSteer = THREE.MathUtils.clamp(-laneVel * 0.11, -0.32, 0.32);
            for (const sp of actor.customRig.frontSteerPivots) {
              sp.rotation.y = THREE.MathUtils.lerp(
                sp.rotation.y,
                targetSteer,
                Math.min(1, dt * 14)
              );
            }
            for (const w of actor.customRig.wheels) {
              // GLB faces +Z natively (parent rotated π), so +X rotation rolls forward down track
              w.rotation.x = actor.wheelAngle;
            }
          } else {
            const targetSteer = THREE.MathUtils.clamp(-laneVel * 0.09, -0.26, 0.26);
            for (const sp of actor.frontSteerPivots) {
              sp.rotation.y = THREE.MathUtils.lerp(
                sp.rotation.y,
                targetSteer,
                Math.min(1, dt * 14)
              );
            }
            for (const w of actor.wheels) {
              w.rotation.x = -actor.wheelAngle;
            }
          }

          const baseHumanGlow = p.isHuman ? 0.65 : 0;
          const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
          if (p.isBoosting && !isReplayMode) {
            const flicker =
              0.84 +
              Math.sin(nowMs * 0.045) * 0.16 +
              Math.sin(nowMs * 0.095) * 0.08;
            flameMat.opacity = 0.82;
            actor.flameMesh.scale.set(1, flicker, 1);
            if (actor.underglowLight) actor.underglowLight.intensity = 2.8;
          } else {
            flameMat.opacity = THREE.MathUtils.lerp(flameMat.opacity, 0, dt * 12);
            if (actor.underglowLight) {
              actor.underglowLight.intensity = THREE.MathUtils.lerp(
                actor.underglowLight.intensity,
                baseHumanGlow,
                dt * 10
              );
            }
          }
        } else if (actor.kind === "bike") {
          actor.root.position.set(laneX, 0, zPos);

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

          // Front counter-steering, rider hang-off/tuck & wheel spin (rigged GLB or procedural)
          actor.wheelAngle += p.speedKmh * 0.22 * dt;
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

          if (actor.customRig) {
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
          } else {
            actor.frontSteerGroup.rotation.y = THREE.MathUtils.lerp(
              actor.frontSteerGroup.rotation.y,
              counterSteer,
              Math.min(1, dt * 12)
            );
            actor.riderGroup.position.x = THREE.MathUtils.lerp(
              actor.riderGroup.position.x,
              hangOffX,
              Math.min(1, dt * 10)
            );
            actor.riderGroup.position.y = THREE.MathUtils.lerp(
              actor.riderGroup.position.y,
              tuckY,
              Math.min(1, dt * 10)
            );
            actor.riderGroup.rotation.x = THREE.MathUtils.lerp(
              actor.riderGroup.rotation.x,
              tuckPitch,
              Math.min(1, dt * 10)
            );
            actor.riderGroup.rotation.z = THREE.MathUtils.lerp(
              actor.riderGroup.rotation.z,
              targetRoll * 0.28,
              Math.min(1, dt * 10)
            );
            for (const w of actor.wheels) {
              w.rotation.x = -actor.wheelAngle;
            }
          }

          const baseHumanGlow = p.isHuman ? 0.65 : 0;
          const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
          if (p.isBoosting && !isReplayMode) {
            const flicker =
              0.84 +
              Math.sin(nowMs * 0.05) * 0.18 +
              Math.sin(nowMs * 0.11) * 0.09;
            flameMat.opacity = 0.86;
            actor.flameMesh.scale.set(1, flicker, 1);
            if (actor.underglowLight) actor.underglowLight.intensity = 2.8;
          } else {
            flameMat.opacity = THREE.MathUtils.lerp(flameMat.opacity, 0, dt * 12);
            if (actor.underglowLight) {
              actor.underglowLight.intensity = THREE.MathUtils.lerp(
                actor.underglowLight.intensity,
                baseHumanGlow,
                dt * 10
              );
            }
          }
        } else {
          // 5-Keyframe Biomechanical Articulated Sprinter Gait Cycle
          actor.root.position.set(laneX, 0, zPos);

          const cadenceHz =
            state.status === "playing" && !isReplayMode
              ? THREE.MathUtils.clamp((p.speedKmh / 100) * 1.95, 0.9, 3.6)
              : Math.max(0.25, p.speedKmh * 0.008);
          actor.stridePhase = (actor.stridePhase + cadenceHz * dt) % 1;

          const phaseL = actor.stridePhase;
          const phaseR = (phaseL + 0.5) % 1;
          const amp = p.isBoosting ? 1.15 : 1.0;

          if (actor.customRig) {
            // Drive the full hierarchical skeleton extracted from human_runner.glb
            actor.modelHost.position.set(0, 0, 0);
            actor.modelHost.rotation.set(0, 0, 0);

            const rig = actor.customRig;
            const gaitPhaseL = prefersReducedMotion ? 0.12 : phaseL;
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

            // Stabilize runner gaze straight down the track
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
          } else {
            // Double-peak flight bounce + hip roll
            actor.pelvisGroup.position.y = sampleKeyframeTrack(
              SPRINTER_PELVIS_Y_KEYS,
              phaseL
            );
            actor.pelvisGroup.rotation.z =
              Math.sin(phaseL * Math.PI * 2) * 0.085 * amp;

            // Smooth boost lean & stumble recoil envelopes
            const targetLean = p.isBoosting
              ? -0.36
              : p.stumbleTimerSec > 0
              ? 0.16
              : -0.24;
            const stumbleSway =
              !prefersReducedMotion && p.stumbleTimerSec > 0
                ? Math.sin(nowMs * 0.03) * 0.12
                : 0;
            actor.torsoGroup.rotation.x = THREE.MathUtils.lerp(
              actor.torsoGroup.rotation.x,
              targetLean,
              Math.min(1, dt * 10)
            );
            actor.torsoGroup.rotation.y =
              Math.sin(phaseL * Math.PI * 2) * 0.22 * amp;
            actor.torsoGroup.rotation.z = THREE.MathUtils.clamp(
              -laneVel * 0.04 + stumbleSway,
              -0.18,
              0.18
            );

            // Stabilize runner gaze straight down the track
            actor.headGroup.rotation.y = -actor.torsoGroup.rotation.y * 0.75;
            actor.headGroup.rotation.x = -actor.torsoGroup.rotation.x * 0.55;

            const jumpBlend = p.jumpPhase;
            if (jumpBlend > 0.15) {
              actor.leftHip.rotation.x = -1.2 * jumpBlend;
              actor.leftKnee.rotation.x = 0.5 * jumpBlend;
              actor.leftAnkle.rotation.x = -0.2 * jumpBlend;
              actor.rightHip.rotation.x = 0.65 * jumpBlend;
              actor.rightKnee.rotation.x = 1.2 * jumpBlend;
              actor.rightAnkle.rotation.x = 0.4 * jumpBlend;
            } else {
              actor.leftHip.rotation.x =
                sampleKeyframeTrack(SPRINTER_HIP_KEYS, phaseL) * amp;
              actor.leftKnee.rotation.x =
                sampleKeyframeTrack(SPRINTER_KNEE_KEYS, phaseL) * amp;
              actor.leftAnkle.rotation.x =
                sampleKeyframeTrack(SPRINTER_ANKLE_KEYS, phaseL) * amp;

              actor.rightHip.rotation.x =
                sampleKeyframeTrack(SPRINTER_HIP_KEYS, phaseR) * amp;
              actor.rightKnee.rotation.x =
                sampleKeyframeTrack(SPRINTER_KNEE_KEYS, phaseR) * amp;
              actor.rightAnkle.rotation.x =
                sampleKeyframeTrack(SPRINTER_ANKLE_KEYS, phaseR) * amp;
            }

            actor.leftShoulder.rotation.x =
              sampleKeyframeTrack(SPRINTER_SHOULDER_KEYS, phaseL) * amp;
            actor.leftElbow.rotation.x = sampleKeyframeTrack(
              SPRINTER_ELBOW_KEYS,
              phaseL
            );
            actor.rightShoulder.rotation.x =
              sampleKeyframeTrack(SPRINTER_SHOULDER_KEYS, phaseR) * amp;
            actor.rightElbow.rotation.x = sampleKeyframeTrack(
              SPRINTER_ELBOW_KEYS,
              phaseR
            );
          }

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

      if (humanPlayer) {
        const humanX =
          (humanPlayer.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const humanZ = -humanPlayer.distanceM;

        // Track sun light shadow frustum so shadows cast crisply rear-left on asphalt
        sunLight.position.set(humanX + 24, 34, humanZ - 16);
        sunLight.target.position.set(humanX, 0, humanZ - 14);
        sunLight.target.updateMatrixWorld();

        // Keep sky dome centered on camera
        skyDome.position.set(humanX, 0, humanZ);

        // Recycle scenery blocks seamlessly ahead/behind player
        const totalWindow = SCENERY_POOL_COUNT * SCENERY_SPACING;
        for (const block of sceneryBlocks) {
          while (block.position.z > humanZ + 55) {
            block.position.z -= totalWindow;
          }
          while (block.position.z < humanZ - totalWindow + 55) {
            block.position.z += totalWindow;
          }
        }

        // Low, wide broadcast chase camera matching the 3 daylight circuit reference images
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
              if (!disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            });
          } else if (!disposedMats.has(mesh.material)) {
            disposedMats.add(mesh.material);
            mesh.material.dispose();
          }
        }
      });

      // Only dispose per-mount textures; NEVER dispose cached module singletons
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
        <div className="max-w-sm rounded-[24px] border border-white/20 bg-[#0B1220]/90 p-6 shadow-2xl">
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
