"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { MatchState, SportDiscipline } from "@/lib/game/rules";
import { computeAdaptiveFov } from "@/lib/game/three-studio";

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
  flameMesh: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  prevLane: number;
  wheelAngle: number;
}

interface SprinterActor {
  kind: "sprinting";
  root: THREE.Group;
  torsoGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  boostRing: THREE.Mesh;
  stridePhase: number;
  prevLane: number;
}

interface BikeActor {
  kind: "bike";
  root: THREE.Group;
  bodyTiltGroup: THREE.Group;
  wheels: THREE.Group[];
  flameMesh: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  prevLane: number;
  wheelAngle: number;
}

type SceneActor = FormulaActor | SprinterActor | BikeActor;

// Module-level cached procedural textures (created once, reused across restarts)
let cachedBumpTex: THREE.CanvasTexture | null = null;
let cachedCarbonTex: THREE.CanvasTexture | null = null;
let cachedBlobShadowTex: THREE.CanvasTexture | null = null;

function createBlobShadowTexture(): THREE.CanvasTexture {
  if (cachedBlobShadowTex) return cachedBlobShadowTex;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, "rgba(0,0,0,0.68)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.32)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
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
  tex.repeat.set(8, 24);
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
    ctx.fillStyle = "#161920";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        const shift = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = shift ? "#252a34" : "#101318";
        ctx.fillRect(x, y, 6, 4);
        ctx.fillStyle = shift ? "#1c2028" : "#2c3340";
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

function createTrackSurfaceTexture(
  discipline: SportDiscipline,
  laneCount: number
): THREE.CanvasTexture {
  const width = 1024;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const isFormula = discipline === "racing" || discipline === "bike";
    // Base tarmac or Olympic Mondo cobalt track
    ctx.fillStyle = isFormula ? "#151922" : "#0e4484";
    ctx.fillRect(0, 0, width, height);

    // Subtle longitudinal wear / rubber groove in each lane
    const lanePx = width / laneCount;
    for (let l = 0; l < laneCount; l += 1) {
      const cx = (l + 0.5) * lanePx;
      const grad = ctx.createLinearGradient(
        cx - lanePx * 0.4,
        0,
        cx + lanePx * 0.4,
        0
      );
      if (isFormula) {
        grad.addColorStop(0, "rgba(255,255,255,0)");
        grad.addColorStop(0.5, "rgba(0,0,0,0.28)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
      } else {
        grad.addColorStop(0, "rgba(255,255,255,0.03)");
        grad.addColorStop(0.5, "rgba(10,132,255,0.12)");
        grad.addColorStop(1, "rgba(255,255,255,0.03)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(l * lanePx, 0, lanePx, height);
    }

    // Crisp micro-grain (kept light for fast launch)
    let seed = 4242;
    for (let i = 0; i < 1800; i += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const x = seed & 1023;
      const y = (seed >>> 10) & 1023;
      ctx.fillStyle =
        (seed & 1) === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(x, y, 2, 2);
    }

    // Lane dividers
    for (let l = 1; l < laneCount; l += 1) {
      const x = l * lanePx;
      if (isFormula) {
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        for (let y = 0; y < height; y += 96) {
          ctx.fillRect(x - 3, y + 12, 6, 48);
        }
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillRect(x - 3, 0, 6, height);
      }
    }

    // Outer shoulder borders / FIA curbs
    const borderPx = 22;
    if (isFormula) {
      for (let y = 0; y < height; y += 64) {
        const isRed = (y / 64) % 2 === 0;
        ctx.fillStyle = isRed ? "#e63946" : "#f8fafc";
        ctx.fillRect(0, y, borderPx, 64);
        ctx.fillRect(width - borderPx, y, borderPx, 64);
      }
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 10, height);
      ctx.fillRect(width - 10, 0, 10, height);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredBannerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const size = 32;
    for (let y = 0; y < 128; y += size) {
      for (let x = 0; x < 512; x += size) {
        const dark = ((x + y) / size) % 2 === 0;
        ctx.fillStyle = dark ? "#0f172a" : "#ffffff";
        ctx.fillRect(x, y, size, size);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture(colorStr: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, colorStr);
    grad.addColorStop(0.35, "rgba(210, 232, 255, 0.35)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBlobShadow(root: THREE.Group, width: number, length: number) {
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({
      map: createBlobShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);
}

function buildFormulaActor(
  colorHex: string,
  accentHex: string,
  carbonMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  isHuman: boolean,
  isMobile: boolean
): FormulaActor {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const paintMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        metalness: 0.42,
        roughness: 0.24,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        metalness: 0.38,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });

  const stripeMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        metalness: 0.3,
        roughness: 0.28,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(accentHex),
        metalness: 0.25,
        roughness: 0.22,
        clearcoat: 0.9,
      });

  const visorMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: 0x09131f,
        metalness: 0.85,
        roughness: 0.12,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x09131f,
        metalness: 0.9,
        roughness: 0.08,
        clearcoat: 1.0,
      });

  // Carbon floor plank
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.07, 4.45),
    carbonMat
  );
  floor.position.set(0, 0.14, 0);
  floor.castShadow = !isMobile;
  floor.receiveShadow = !isMobile;
  bodyTiltGroup.add(floor);

  // Main sculpted monocoque hull
  const monocoque = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.42, 3.0),
    paintMat
  );
  monocoque.position.set(0, 0.4, 0.05);
  monocoque.castShadow = !isMobile;
  bodyTiltGroup.add(monocoque);

  // Tapered aerodynamic nose cone (points toward -Z)
  const nose = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 1.35),
    paintMat
  );
  nose.position.set(0, 0.31, -1.78);
  nose.rotation.x = 0.09;
  bodyTiltGroup.add(nose);

  // Center accent livery stripe along engine cover & nose
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.04, 3.85),
    stripeMat
  );
  stripe.position.set(0, 0.62, -0.15);
  bodyTiltGroup.add(stripe);

  // Engine airbox & shark fin
  const airbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.44, 1.35),
    paintMat
  );
  airbox.position.set(0, 0.78, 0.72);
  bodyTiltGroup.add(airbox);

  // Dual aerodynamic sidepods
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.34, 1.95),
      paintMat
    );
    pod.position.set(side * 0.64, 0.35, 0.28);
    bodyTiltGroup.add(pod);

    const intake = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.24, 0.08),
      carbonMat
    );
    intake.position.set(side * 0.64, 0.36, -0.71);
    bodyTiltGroup.add(intake);
  }

  // Front wing assembly + endplates
  const frontWing = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.06, 0.48),
    carbonMat
  );
  frontWing.position.set(0, 0.16, -2.26);
  bodyTiltGroup.add(frontWing);

  for (const side of [-1, 1]) {
    const endplate = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.26, 0.56),
      paintMat
    );
    endplate.position.set(side * 1.04, 0.24, -2.24);
    bodyTiltGroup.add(endplate);
  }

  // Dual-plane DRS rear wing + swan-neck pylons
  const rearWingMain = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.06, 0.42),
    carbonMat
  );
  rearWingMain.position.set(0, 0.96, 1.98);
  rearWingMain.rotation.x = -0.14;
  bodyTiltGroup.add(rearWingMain);

  const rearWingFlap = new THREE.Mesh(
    new THREE.BoxGeometry(1.58, 0.04, 0.22),
    paintMat
  );
  rearWingFlap.position.set(0, 1.08, 2.12);
  rearWingFlap.rotation.x = -0.26;
  bodyTiltGroup.add(rearWingFlap);

  for (const side of [-1, 1]) {
    const rwPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.52, 0.58),
      carbonMat
    );
    rwPlate.position.set(side * 0.81, 0.85, 2.02);
    bodyTiltGroup.add(rwPlate);
  }

  // Titanium Halo & driver helmet with reflective visor
  const haloArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.042, 10, 24, Math.PI),
    carbonMat
  );
  haloArch.position.set(0, 0.66, -0.32);
  haloArch.rotation.x = Math.PI * 0.35;
  bodyTiltGroup.add(haloArch);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 20, 16),
    stripeMat
  );
  helmet.position.set(0, 0.72, -0.18);
  bodyTiltGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.1, 0.2),
    visorMat
  );
  visor.position.set(0, 0.74, -0.31);
  bodyTiltGroup.add(visor);

  // Rear rain LED light
  const ledTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.09, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xff2d20 })
  );
  ledTail.position.set(0, 0.34, 2.24);
  bodyTiltGroup.add(ledTail);

  // Translucent boost flame plume
  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 1.35, 16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flameMesh.rotation.x = Math.PI / 2;
  flameMesh.position.set(0, 0.34, 2.86);
  bodyTiltGroup.add(flameMesh);

  // 4 independent rotating wheels + metallic rims + brake glow rings
  const wheelPositions: Array<[number, number, number, number]> = [
    [-0.98, 0.34, -1.45, 1],
    [0.98, 0.34, -1.45, 1],
    [-1.02, 0.38, 1.38, 1.12],
    [1.02, 0.38, 1.38, 1.12],
  ];
  const wheels: THREE.Group[] = [];
  const brakeMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 });

  for (const [wx, wy, wz, radiusScale] of wheelPositions) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.34 * radiusScale,
        0.34 * radiusScale,
        0.38 * radiusScale,
        24
      ),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = false;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.21 * radiusScale,
        0.21 * radiusScale,
        0.4 * radiusScale,
        16
      ),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    const caliper = new THREE.Mesh(
      new THREE.TorusGeometry(0.14 * radiusScale, 0.025, 8, 16),
      brakeMat
    );
    caliper.rotation.y = Math.PI / 2;
    wheelGroup.add(caliper);

    root.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  const underglowLight = isHuman
    ? new THREE.PointLight(new THREE.Color(colorHex), 0, 7.5)
    : null;
  if (underglowLight) {
    underglowLight.position.set(0, 0.3, 0);
    root.add(underglowLight);
  }

  if (isMobile) {
    addBlobShadow(root, 2.3, 4.9);
  }

  return {
    kind: "racing",
    root,
    bodyTiltGroup,
    wheels,
    flameMesh,
    underglowLight,
    prevLane: 0,
    wheelAngle: 0,
  };
}

function buildSprinterActor(
  discipline: "sprinting",
  colorHex: string,
  accentHex: string,
  isMobile: boolean
): SprinterActor {
  const root = new THREE.Group();
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.05;
  root.add(torsoGroup);

  const kitMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.46,
        metalness: 0.12,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.42,
        metalness: 0.12,
        clearcoat: 0.35,
      });
  const shortMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.55,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a17c,
    roughness: 0.48,
  });
  const shoeMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.3,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.25,
        clearcoat: 0.8,
      });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0a84ff,
    metalness: 0.9,
    roughness: 0.1,
  });

  // Torso & head
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.62, 0.26),
    kitMat
  );
  chest.position.y = 0.3;
  chest.castShadow = !isMobile;
  torsoGroup.add(chest);

  const pelvis = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.2, 0.24),
    shortMat
  );
  pelvis.position.y = -0.02;
  torsoGroup.add(pelvis);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 16),
    skinMat
  );
  head.position.y = 0.78;
  torsoGroup.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.08, 0.12),
    visorMat
  );
  visor.position.set(0, 0.8, -0.12);
  torsoGroup.add(visor);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.54, 0);
    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.065, 0.26, 6, 12),
      skinMat
    );
    upperArm.position.y = -0.16;
    shoulder.add(upperArm);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.24, 6, 12),
      skinMat
    );
    forearm.position.set(0, -0.36, -0.12);
    forearm.rotation.x = -0.95;
    shoulder.add(forearm);

    torsoGroup.add(shoulder);
    return shoulder;
  };

  const leftShoulder = makeArm(-1);
  const rightShoulder = makeArm(1);

  // Articulated legs (Hip -> Thigh -> Knee -> Shin + Spike Shoe)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.14, 1.0, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.36, 6, 12),
      shortMat
    );
    thigh.position.y = -0.22;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.065, 0.36, 6, 12),
      skinMat
    );
    shin.position.y = -0.22;
    knee.add(shin);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.29),
      shoeMat
    );
    shoe.position.set(0, -0.46, -0.06);
    knee.add(shoe);

    root.add(hip);
    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Subtle translucent speed ring beneath runner
  const boostRing = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.72, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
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

  return {
    kind: discipline,
    root,
    torsoGroup,
    leftShoulder,
    rightShoulder,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    boostRing,
    stridePhase: 0,
    prevLane: 0,
  };
}

function buildBikeActor(
  colorHex: string,
  accentHex: string,
  carbonMat: THREE.MeshStandardMaterial,
  tireMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  isHuman: boolean,
  isMobile: boolean
): BikeActor {
  const root = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  root.add(bodyTiltGroup);

  const paintMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.24,
        metalness: 0.68,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorHex),
        roughness: 0.18,
        metalness: 0.72,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
  const accentMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        roughness: 0.28,
        metalness: 0.52,
      })
    : new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(accentHex),
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xff2d20,
    metalness: 0.65,
    roughness: 0.28,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.92,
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
  const tailLedMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const headLedMat = new THREE.MeshBasicMaterial({ color: 0xf8fbff });

  // Sculpted front & rear slick tires + brake discs + anodized calipers
  const wheels: THREE.Group[] = [];
  const wheelCoords = [
    { z: -0.96, r: 0.36, w: 0.16 },
    { z: 0.92, r: 0.39, w: 0.24 },
  ];
  for (const wc of wheelCoords) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, wc.r, wc.z);

    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(wc.r - wc.w * 0.34, wc.w * 0.38, 12, 28),
      tireMat
    );
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = false;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wc.r * 0.58, wc.r * 0.58, wc.w * 0.72, 18),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    for (const rot of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(wc.w * 0.78, wc.r * 1.12, 0.045),
        paintMat
      );
      spoke.rotation.x = rot;
      wheelGroup.add(spoke);
    }

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(wc.r * 0.48, wc.r * 0.48, 0.02, 20),
      discMat
    );
    disc.rotation.z = Math.PI / 2;
    disc.position.x = wc.w * 0.44;
    wheelGroup.add(disc);

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.12, 0.1),
      caliperMat
    );
    caliper.position.set(wc.w * 0.46, wc.r + wc.r * 0.34, wc.z - wc.r * 0.22);
    bodyTiltGroup.add(caliper);

    bodyTiltGroup.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  // Front inverted forks
  for (const side of [-0.14, 0.14]) {
    const fork = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.026, 0.82, 10),
      rimMat
    );
    fork.position.set(side, 0.72, -0.78);
    fork.rotation.x = 0.38;
    bodyTiltGroup.add(fork);
  }

  // Twin-spar carbon chassis + rounded sculpted fairing & tank
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.38, 1.48),
    carbonMat
  );
  chassis.position.set(0, 0.68, 0.02);
  chassis.castShadow = !isMobile;
  bodyTiltGroup.add(chassis);

  const tank = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.48, 10, 16),
    paintMat
  );
  tank.rotation.x = Math.PI / 2 + 0.08;
  tank.position.set(0, 0.96, -0.08);
  bodyTiltGroup.add(tank);

  const fairing = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.44, 10, 16),
    paintMat
  );
  fairing.rotation.x = Math.PI / 2 + 0.26;
  fairing.position.set(0, 0.88, -0.72);
  bodyTiltGroup.add(fairing);

  const windscreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat
  );
  windscreen.position.set(0, 1.06, -0.66);
  windscreen.rotation.x = -0.55;
  windscreen.scale.set(0.95, 0.85, 1.35);
  bodyTiltGroup.add(windscreen);

  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.055, 0.04),
    headLedMat
  );
  headlight.position.set(0, 0.9, -1.04);
  bodyTiltGroup.add(headlight);

  const tail = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.16, 0.72),
    accentMat
  );
  tail.position.set(0, 0.98, 0.78);
  tail.rotation.x = -0.22;
  bodyTiltGroup.add(tail);

  const taillight = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.045, 0.03),
    tailLedMat
  );
  taillight.position.set(0, 1.04, 1.12);
  bodyTiltGroup.add(taillight);

  // Dual brushed titanium exhausts
  for (const side of [-0.2, 0.2]) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.042, 0.62, 12),
      rimMat
    );
    pipe.rotation.x = Math.PI / 2 - 0.18;
    pipe.position.set(side, 0.8, 0.86);
    bodyTiltGroup.add(pipe);
  }

  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.78, 10),
    rimMat
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.05, -0.58);
  bodyTiltGroup.add(bar);

  // Articulated tucked aerodynamic rider (torso, arms, legs, helmet + visor)
  const riderSuitMat = isMobile
    ? new THREE.MeshStandardMaterial({
        color: 0x18202c,
        roughness: 0.46,
        metalness: 0.16,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x18202c,
        roughness: 0.42,
        metalness: 0.18,
        clearcoat: 0.35,
      });
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.21, 0.42, 8, 14),
    riderSuitMat
  );
  torso.position.set(0, 1.24, 0.14);
  torso.rotation.x = Math.PI / 2 - 0.36;
  torso.castShadow = !isMobile;
  bodyTiltGroup.add(torso);

  for (const side of [-0.24, 0.24]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.068, 0.42, 6, 10),
      riderSuitMat
    );
    arm.position.set(side, 1.13, -0.26);
    arm.rotation.x = Math.PI / 2 - 0.22;
    arm.rotation.z = side > 0 ? 0.18 : -0.18;
    bodyTiltGroup.add(arm);

    const leg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.088, 0.44, 6, 10),
      riderSuitMat
    );
    leg.position.set(side * 1.08, 0.78, 0.26);
    leg.rotation.x = 0.55;
    bodyTiltGroup.add(leg);
  }

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 20, 18),
    accentMat
  );
  helmet.position.set(0, 1.44, -0.24);
  helmet.scale.set(0.95, 0.98, 1.08);
  bodyTiltGroup.add(helmet);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 16, 12, -0.9, 1.8, 0.9, 0.65),
    glassMat
  );
  visor.position.set(0, 1.44, -0.26);
  bodyTiltGroup.add(visor);

  const flameMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 1.35, 12),
    new THREE.MeshBasicMaterial({
      color: 0x30d158,
      transparent: true,
      opacity: 0,
    })
  );
  flameMesh.rotation.x = Math.PI / 2;
  flameMesh.position.set(0, 0.84, 1.72);
  bodyTiltGroup.add(flameMesh);

  const underglowLight = isHuman
    ? new THREE.PointLight(new THREE.Color(colorHex), 0, 6.5)
    : null;
  if (underglowLight) {
    underglowLight.position.set(0, 0.28, 0);
    bodyTiltGroup.add(underglowLight);
  }

  if (isMobile) {
    addBlobShadow(root, 1.45, 2.75);
  }

  return {
    kind: "bike",
    root,
    bodyTiltGroup,
    wheels,
    flameMesh,
    underglowLight,
    prevLane: 0,
    wheelAngle: 0,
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

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() =>
        setWebglError("3D WebGL acceleration is unavailable in this browser.")
      );
      return;
    }

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 180);
    const isMobileViewport = width < 768;

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isMobileViewport ? 1.35 : 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = !isMobileViewport;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b14);
    scene.fog = new THREE.FogExp2(0x060b14, 0.0052);

    // Studio IBL via PMREM + RoomEnvironment for photorealistic reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.2, 420);
    camera.position.set(0, 4.4, 8.2);

    // Lighting rig: Cool hemisphere + Crisp stadium key light with tracking shadow + rim fill
    const hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x0b1220, 0.85);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xf8fbff, 2.35);
    dirLight.position.set(16, 28, 14);
    dirLight.castShadow = !isMobileViewport;
    dirLight.shadow.mapSize.width = isMobileViewport ? 1024 : 2048;
    dirLight.shadow.mapSize.height = isMobileViewport ? 1024 : 2048;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 140;
    dirLight.shadow.camera.left = -28;
    dirLight.shadow.camera.right = 28;
    dirLight.shadow.camera.top = 48;
    dirLight.shadow.camera.bottom = -48;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    scene.add(dirLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-18, 12, -26);
    scene.add(rimLight);

    // Night Sky Dome with deeper royal twilight tint
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x0c1930,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(280, 24, 16),
      skyMat
    );
    scene.add(skyDome);

    // Procedural Textures & Materials
    const bumpTex = createMicroReliefBumpTexture();
    const carbonTex = createCarbonWeaveTexture();
    const trackTex = createTrackSurfaceTexture(discipline, laneCount);
    const checkerTex = createCheckeredBannerTexture();
    const floodGlowTex = createRadialGlowTexture("rgba(235, 245, 255, 0.95)");

    const trackWidth = laneCount * LANE_WIDTH;
    const visualTrackLength = trackDistanceM + 260;
    const trackCenterZ = -(trackDistanceM * 0.5);

    // Ground infield / surrounding stadium apron
    const apronMat = new THREE.MeshStandardMaterial({
      color: 0x0a101b,
      roughness: 0.92,
      metalness: 0.05,
    });
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(160, visualTrackLength + 160),
      apronMat
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(0, -0.04, trackCenterZ);
    apron.receiveShadow = true;
    scene.add(apron);

    // Main racing/sprinting track surface
    const trackMat = new THREE.MeshPhysicalMaterial({
      map: trackTex,
      bumpMap: bumpTex,
      bumpScale: discipline === "racing" ? 0.045 : 0.035,
      roughness: discipline === "racing" ? 0.56 : 0.48,
      metalness: 0.06,
      clearcoat: discipline === "racing" ? 0.14 : 0.22,
      clearcoatRoughness: 0.65,
    });
    const trackMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth, visualTrackLength),
      trackMat
    );
    trackMesh.rotation.x = -Math.PI / 2;
    trackMesh.position.set(0, 0, trackCenterZ);
    trackMesh.receiveShadow = true;
    scene.add(trackMesh);

    // Metallic Side Guardrails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.72,
      roughness: 0.3,
    });
    const ledStripMat = new THREE.MeshBasicMaterial({ color: 0x0a84ff });
    for (const side of [-1, 1]) {
      const xPos = side * (trackWidth / 2 + 0.65);
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.68, visualTrackLength),
        railMat
      );
      rail.position.set(xPos, 0.34, trackCenterZ);
      rail.receiveShadow = true;
      scene.add(rail);

      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.1, visualTrackLength),
        ledStripMat
      );
      strip.position.set(xPos - side * 0.11, 0.52, trackCenterZ);
      scene.add(strip);
    }

    // Finish Line Ground Strip & Overhead Checkered Gantry
    const finishGround = new THREE.Mesh(
      new THREE.PlaneGeometry(trackWidth, 3.4),
      new THREE.MeshBasicMaterial({ map: checkerTex })
    );
    finishGround.rotation.x = -Math.PI / 2;
    finishGround.position.set(0, 0.015, -trackDistanceM);
    scene.add(finishGround);

    const gantryMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.8,
      roughness: 0.28,
    });
    const gantryPositions = new Set<number>([trackDistanceM]);
    for (let m = 300; m < trackDistanceM - 120; m += 350) {
      gantryPositions.add(m);
    }

    for (const zDist of gantryPositions) {
      const isFinish = zDist === trackDistanceM;
      const gantry = new THREE.Group();
      gantry.position.set(0, 0, -zDist);

      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 5.8, 0.45),
          gantryMat
        );
        pillar.position.set(side * (trackWidth / 2 + 1.05), 2.9, 0);
        pillar.castShadow = true;
        gantry.add(pillar);
      }

      const header = new THREE.Mesh(
        new THREE.BoxGeometry(trackWidth + 2.5, 1.15, 0.65),
        isFinish
          ? new THREE.MeshBasicMaterial({ map: checkerTex })
          : new THREE.MeshStandardMaterial({
              color: 0x0f172a,
              emissive: 0x0a84ff,
              emissiveIntensity: 0.32,
              roughness: 0.3,
            })
      );
      header.position.set(0, 5.5, 0);
      gantry.add(header);
      scene.add(gantry);
    }

    // Recycled Stadium Floodlight Towers & Grandstand Silhouettes (pool of 14 pairs moving cleanly with camera!)
    const FLOOD_PAIR_COUNT = 14;
    const FLOOD_SPACING = 34;
    const floodPairs: THREE.Group[] = [];
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.78,
      roughness: 0.28,
    });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xeff6ff });
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
    });

    for (let i = 0; i < FLOOD_PAIR_COUNT; i += 1) {
      const pairGroup = new THREE.Group();
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.2, 11.5, 8),
          poleMat
        );
        pole.position.set(side * (trackWidth / 2 + 5.2), 5.75, 0);
        pairGroup.add(pole);

        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 0.9, 2.2),
          lampMat
        );
        head.position.set(side * (trackWidth / 2 + 4.4), 11.2, 0);
        head.rotation.z = side * 0.42;
        pairGroup.add(head);

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: floodGlowTex,
            color: 0xdbeafe,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        halo.position.set(side * (trackWidth / 2 + 4.2), 11.2, 0);
        halo.scale.set(7, 7, 1);
        pairGroup.add(halo);

        // Stadium tiered stand block
        const stand = new THREE.Mesh(
          new THREE.BoxGeometry(6.5, 3.8, FLOOD_SPACING * 0.86),
          standMat
        );
        stand.position.set(side * (trackWidth / 2 + 9.5), 1.9, 0);
        pairGroup.add(stand);
      }
      pairGroup.position.z = -i * FLOOD_SPACING + 20;
      scene.add(pairGroup);
      floodPairs.push(pairGroup);
    }

    // Shared Materials for racers
    const carbonMat = new THREE.MeshStandardMaterial({
      map: carbonTex,
      bumpMap: carbonTex,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.45,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.78,
      metalness: 0.08,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.22,
    });

    // Spawn 3D Actors matching initial match state
    const actors = new Map<string, SceneActor>();
    const initialPlayers = matchRef.current?.players ?? [];
    for (const p of initialPlayers) {
      const actor: SceneActor =
        discipline === "racing"
          ? buildFormulaActor(
              p.colorHex,
              p.accentHex,
              carbonMat,
              tireMat,
              rimMat,
              p.isHuman,
              isMobileViewport
            )
          : discipline === "bike"
          ? buildBikeActor(
              p.colorHex,
              p.accentHex,
              carbonMat,
              tireMat,
              rimMat,
              p.isHuman,
              isMobileViewport
            )
          : buildSprinterActor(
              discipline,
              p.colorHex,
              p.accentHex,
              isMobileViewport
            );

      actor.prevLane = p.lane;
      const laneOffsetX = (p.lane - (laneCount - 1) / 2) * LANE_WIDTH;
      actor.root.position.set(laneOffsetX, 0, -p.distanceM);
      scene.add(actor.root);
      actors.set(p.id, actor);
    }

    // Pre-allocated scratch vectors for zero-GC animation loop
    const targetCamPos = new THREE.Vector3(0, 4.4, 8.2);
    const targetLookAt = new THREE.Vector3(0, 1.2, -12);
    const currentLookAt = new THREE.Vector3(0, 1.2, -12);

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

      let humanPlayer = state.players[0];

      for (const p of state.players) {
        if (p.isHuman) humanPlayer = p;
        const actor = actors.get(p.id);
        if (!actor) continue;

        const laneX = (p.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const zPos = -p.distanceM;
        const laneVel = (p.lane - actor.prevLane) / dt;
        actor.prevLane = p.lane;

        if (actor.kind === "racing") {
          actor.root.position.set(laneX, 0, zPos);

          // Subtle realistic chassis roll & squat under boost/stumble
          const targetRoll = THREE.MathUtils.clamp(-laneVel * 0.038, -0.14, 0.14);
          const pitchBias = p.isBoosting ? 0.02 : p.stumbleTimerSec > 0 ? -0.03 : 0;
          actor.bodyTiltGroup.rotation.z = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.z,
            targetRoll,
            Math.min(1, dt * 12)
          );
          actor.bodyTiltGroup.rotation.x = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.x,
            pitchBias,
            Math.min(1, dt * 10)
          );

          // Spin wheels smoothly relative to speed
          const wheelSpinDelta = (p.speedKmh * 0.18) * dt;
          actor.wheelAngle += wheelSpinDelta;
          for (const w of actor.wheels) {
            w.rotation.x = -actor.wheelAngle;
          }

          // DRS / Boost flame plume & subtle neon underglow (human car retains subtle telemetry glow so player tracks itself clearly)
          const baseHumanGlow = p.isHuman ? 1.55 : 0;
          const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
          if (p.isBoosting && !isReplayMode) {
            const flicker = 0.85 + Math.sin(nowMs * 0.045) * 0.18;
            flameMat.opacity = 0.82;
            actor.flameMesh.scale.set(1, flicker, 1);
            if (actor.underglowLight) actor.underglowLight.intensity = 3.6;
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

          // Deep MotoGP-style lean when weaving lanes + subtle wheelie pitch on boost
          const targetRoll = THREE.MathUtils.clamp(-laneVel * 0.14, -0.52, 0.52);
          const pitchBias = p.isBoosting ? 0.085 : p.stumbleTimerSec > 0 ? -0.05 : 0;
          actor.bodyTiltGroup.rotation.z = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.z,
            targetRoll,
            Math.min(1, dt * 11)
          );
          actor.bodyTiltGroup.rotation.x = THREE.MathUtils.lerp(
            actor.bodyTiltGroup.rotation.x,
            pitchBias,
            Math.min(1, dt * 10)
          );

          // Spin sportbike wheels smoothly
          const wheelSpinDelta = p.speedKmh * 0.22 * dt;
          actor.wheelAngle += wheelSpinDelta;
          for (const w of actor.wheels) {
            w.rotation.x = -actor.wheelAngle;
          }

          const baseHumanGlow = p.isHuman ? 1.55 : 0;
          const flameMat = actor.flameMesh.material as THREE.MeshBasicMaterial;
          if (p.isBoosting && !isReplayMode) {
            const flicker = 0.85 + Math.sin(nowMs * 0.05) * 0.22;
            flameMat.opacity = 0.86;
            actor.flameMesh.scale.set(1, flicker, 1);
            if (actor.underglowLight) actor.underglowLight.intensity = 3.8;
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
          // Articulated Sprinter animation
          actor.root.position.set(laneX, 0, zPos);

          const cadenceSpeed =
            state.status === "playing" && !isReplayMode
              ? (p.speedKmh / 100) * 10.5
              : p.speedKmh * 0.04;
          actor.stridePhase += cadenceSpeed * dt;

          const s = Math.sin(actor.stridePhase);
          const c = Math.cos(actor.stridePhase);
          const jumpBlend = p.jumpPhase;

          // Forward sprint lean
          const forwardLean = p.isBoosting ? -0.34 : -0.22;
          actor.torsoGroup.rotation.x = forwardLean - jumpBlend * 0.18;
          actor.torsoGroup.rotation.z = THREE.MathUtils.clamp(
            -laneVel * 0.045,
            -0.16,
            0.16
          );
          actor.torsoGroup.position.y = 1.05 + Math.abs(c) * 0.06;

          if (jumpBlend > 0.15) {
            // Classic lead-leg hurdle clearance pose
            actor.leftHip.rotation.x = -1.25 * jumpBlend;
            actor.leftKnee.rotation.x = 0.25 * jumpBlend;
            actor.rightHip.rotation.x = 0.55 * jumpBlend;
            actor.rightKnee.rotation.x = 1.15 * jumpBlend;
          } else {
            actor.leftHip.rotation.x = s * 0.92;
            actor.rightHip.rotation.x = -s * 0.92;
            actor.leftKnee.rotation.x = Math.max(0, -s) * 1.15;
            actor.rightKnee.rotation.x = Math.max(0, s) * 1.15;
          }

          actor.leftShoulder.rotation.x = -s * 0.85;
          actor.rightShoulder.rotation.x = s * 0.85;

          const ringMat = actor.boostRing.material as THREE.MeshBasicMaterial;
          if (p.isBoosting) {
            ringMat.color.setHex(0x30d158);
            ringMat.opacity = 0.65;
          } else if (p.stumbleTimerSec > 0) {
            ringMat.color.setHex(0xff453a);
            ringMat.opacity = 0.65;
          } else {
            ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, 0, dt * 10);
          }
        }
      }

      if (humanPlayer) {
        const humanX =
          (humanPlayer.lane - (state.laneCount - 1) / 2) * LANE_WIDTH;
        const humanZ = -humanPlayer.distanceM;

        // Track key light shadow box to follow player
        dirLight.position.set(humanX + 16, 28, humanZ + 14);
        dirLight.target.position.set(humanX, 0, humanZ - 16);
        dirLight.target.updateMatrixWorld();

        // Sky dome centered on camera
        skyDome.position.set(humanX, 0, humanZ);

        // Recycle floodlight pairs cleanly ahead/behind player
        const totalWindow = FLOOD_PAIR_COUNT * FLOOD_SPACING;
        for (const pair of floodPairs) {
          while (pair.position.z > humanZ + 45) {
            pair.position.z -= totalWindow;
          }
          while (pair.position.z < humanZ - totalWindow + 45) {
            pair.position.z += totalWindow;
          }
        }

        // Hero close chase camera framing human player clearly in lower-center of upper viewport + rivals ahead
        const boostFactor = humanPlayer.isBoosting ? 1 : 0;
        const aspect = camera.aspect || 1;
        const portraitFactor = aspect < 0.9 ? Math.min(1, (0.9 - aspect) * 1.6) : 0;
        const camBack =
          (discipline === "racing" ? 5.8 : 4.5) + portraitFactor * 0.85;
        const camHeight =
          (discipline === "racing" ? 2.45 : 2.15) + portraitFactor * 0.45;
        const shakeX =
          !prefersReducedMotion && humanPlayer.stumbleTimerSec > 0
            ? Math.sin(nowMs * 0.07) * 0.12
            : 0;
        const shakeY =
          !prefersReducedMotion && humanPlayer.stumbleTimerSec > 0
            ? Math.cos(nowMs * 0.085) * 0.08
            : 0;

        targetCamPos.set(
          humanX * 0.76 + shakeX,
          camHeight + shakeY,
          humanZ + camBack
        );
        camera.position.lerp(targetCamPos, Math.min(1, dt * 8.5));

        targetLookAt.set(humanX * 0.55, 0.72, humanZ - 7.5);
        currentLookAt.lerp(targetLookAt, Math.min(1, dt * 10));
        camera.lookAt(currentLookAt);

        // Smooth FOV speed sensation (adapts subtly on ultra-narrow mobile screens without pushing car away)
        const baseFov = aspect < 0.85 ? computeAdaptiveFov(52, aspect) : 54;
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
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();

      document.removeEventListener("visibilitychange", onVisibilityChange);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });

      trackTex.dispose();
      checkerTex.dispose();
      floodGlowTex.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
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
      <div className="flex h-full w-full items-center justify-center bg-[#060B14] p-6 text-center">
        <div className="max-w-sm rounded-[24px] border border-white/15 bg-[#121C29] p-6 shadow-2xl">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#0A84FF] mb-2">
            3D Viewport Unavailable
          </p>
          <p className="text-[14px] text-white/75 leading-relaxed">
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
      className="relative h-full w-full select-none overflow-hidden bg-[#060B14]"
    />
  );
}
