"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface TextTextureOptions {
  size?: number;
  bg?: string;
  border?: string;
  borderWidth?: number;
  font?: string;
  color?: string;
  glow?: string;
}

interface RecallTileState {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  pulse: number;
  isGold: boolean;
}

interface McqCardState {
  mesh: THREE.Mesh;
  baseAngle: number;
}

interface ResponsiveLayout {
  xFactor: number;
  cameraZ: number;
  scale: number;
  fov: number;
}

const CANVAS_FONT_FAMILY =
  '"Plus Jakarta Sans", Inter, system-ui, -apple-system, sans-serif';

const STAGE_COUNT = 6;
const MAX_STAGE_INDEX = STAGE_COUNT - 1;
// Tight vertical spacing eliminates dead black gaps between scenes
const SPACING = 13.5;
// Complete all 6 scenes by 88% scroll so Backward Span is fully framed before footer ends
const SCROLL_END_RATIO = 0.88;
// Horizontal stage anchor offsets (scaled by responsive xFactor)
const STAGE_BASE_X = [1.8, -1.5, -1.4, 1.5, -1.2, 1.1] as const;

function computeLayout(width: number, height: number): ResponsiveLayout {
  const aspect = width / Math.max(1, height);
  if (aspect < 0.85) {
    // Portrait mobile: keep objects centered & comfortably inside narrow viewport
    return { xFactor: 0.16, cameraZ: 15.2, scale: 0.75, fov: 50 };
  }
  if (aspect < 1.25) {
    // Tablet / narrow landscape
    return { xFactor: 0.56, cameraZ: 13.0, scale: 0.88, fov: 47 };
  }
  // Desktop & ultrawide
  return { xFactor: 1.0, cameraZ: 11.6, scale: 1.0, fov: 46 };
}

function createTextTexture(
  text: string,
  options: TextTextureOptions = {},
): THREE.CanvasTexture {
  const size = options.size ?? 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    const drawRoundedRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number,
    ) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(x, y, w, h, r);
      } else {
        ctx.rect(x, y, w, h);
      }
    };

    if (options.bg) {
      ctx.fillStyle = options.bg;
      drawRoundedRect(12, 12, size - 24, size - 24, 34);
      ctx.fill();
    }
    if (options.border) {
      ctx.strokeStyle = options.border;
      ctx.lineWidth = options.borderWidth ?? 6;
      drawRoundedRect(12, 12, size - 24, size - 24, 34);
      ctx.stroke();
    }

    ctx.font =
      options.font ?? `700 ${Math.floor(size * 0.44)}px ${CANVAS_FONT_FAMILY}`;
    ctx.fillStyle = options.color ?? "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (options.glow) {
      ctx.shadowColor = options.glow;
      ctx.shadowBlur = 22;
    }

    ctx.fillText(text, size / 2, size / 2 + 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function Landing3DBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cleanupScene: (() => void) | null = null;
    let cancelled = false;
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;

    const initScene = () => {
      if (cancelled || !canvasRef.current) return;

      const isMobile = window.innerWidth < 768;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: !isMobile,
          alpha: true,
          powerPreference: "high-performance",
        });
      } catch {
        return;
      }

      const onWebglContextLost = (event: Event) => {
        event.preventDefault();
      };
      canvas.addEventListener("webglcontextlost", onWebglContextLost);

      const navConnection = (
        navigator as Navigator & { connection?: { saveData?: boolean } }
      ).connection;
      const isLowPowerDevice =
        (navigator.hardwareConcurrency ?? 4) <= 2 ||
        navConnection?.saveData === true;

      const prefersReducedMotion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        isLowPowerDevice;
      const isFinePointer = window.matchMedia("(pointer: fine)").matches;

      const getPixelRatio = () =>
        window.innerWidth < 768
          ? 1
          : Math.min(window.devicePixelRatio || 1, 1.75);

      let layout = computeLayout(window.innerWidth, window.innerHeight);

      renderer.setPixelRatio(getPixelRatio());
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x000000, 0.016);

      const camera = new THREE.PerspectiveCamera(
        layout.fov,
        window.innerWidth / Math.max(1, window.innerHeight),
        0.1,
        220,
      );
      camera.position.set(0, 1.15, layout.cameraZ);

      const disposableTextures: THREE.Texture[] = [];

      // Global Atmospheric Lighting (strict 3-colour palette: #FFA365, #000000, #FFFFFF)
      scene.add(new THREE.AmbientLight(0x262626, 1.35));

      const keyLight = new THREE.DirectionalLight(0xffa365, 2.45);
      keyLight.position.set(12, 18, 10);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xffffff, 1.75);
      rimLight.position.set(-14, 10, -12);
      scene.add(rimLight);

      const warmPoint = new THREE.PointLight(0xffa365, 2.6, 55, 1);
      warmPoint.position.set(0, 3, 5);
      scene.add(warmPoint);

      // Ambient floating dust particles enveloping all 6 tightly-spaced scenes
      const dustCount = isMobile ? 340 : 620;
      const dustGeo = new THREE.BufferGeometry();
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i += 1) {
        dustPos[i * 3] = (Math.random() - 0.5) * 60;
        dustPos[i * 3 + 1] = -Math.random() * 92 + 16;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 48;
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: 0xffa365,
        size: 0.11,
        transparent: true,
        opacity: 0.45,
      });
      scene.add(new THREE.Points(dustGeo, dustMat));

      // Shared 3-Colour Materials (#FFA365, #000000, #FFFFFF)
      const obsidianMat = new THREE.MeshStandardMaterial({
        color: 0x121214,
        metalness: 0.88,
        roughness: 0.22,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffa365,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x4a240e,
        emissiveIntensity: 0.35,
      });
      const cyanGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 1.25,
        roughness: 0.15,
      });
      const goldGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffa365,
        emissive: 0xffa365,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      });
      const redGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffa365,
        emissive: 0xffa365,
        emissiveIntensity: 1.5,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x1a1a1d,
        metalness: 0.1,
        roughness: 0.12,
        transparent: true,
        opacity: 0.62,
      });

      // Vertical stage containers (each centered around local x = 0)
      const stageGroups: THREE.Group[] = [];
      for (let i = 0; i < STAGE_COUNT; i += 1) {
        const g = new THREE.Group();
        g.position.set(STAGE_BASE_X[i] * layout.xFactor, -i * SPACING, 0);
        scene.add(g);
        stageGroups.push(g);
      }

      // ==========================================================
      // SCENE 01: CAR RACING (y = 0)
      // ==========================================================
      const carStage = stageGroups[0];
      const carGroup = new THREE.Group();

      const lowerBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.42, 4.9),
        obsidianMat,
      );
      lowerBody.position.y = 0.45;
      carGroup.add(lowerBody);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.58, 0.52, 2.35),
        glassMat,
      );
      canopy.position.set(0, 0.88, -0.15);
      carGroup.add(canopy);

      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.28, 1.8),
        goldMat,
      );
      hood.position.set(0, 0.62, 1.45);
      hood.rotation.x = 0.12;
      carGroup.add(hood);

      const skirtGeo = new THREE.BoxGeometry(0.18, 0.2, 4.2);
      const leftSkirt = new THREE.Mesh(skirtGeo, goldMat);
      leftSkirt.position.set(-1.12, 0.28, 0);
      carGroup.add(leftSkirt);
      const rightSkirt = new THREE.Mesh(skirtGeo, goldMat);
      rightSkirt.position.set(1.12, 0.28, 0);
      carGroup.add(rightSkirt);

      const wingDeck = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 0.58),
        obsidianMat,
      );
      wingDeck.position.set(0, 1.25, -2.15);
      wingDeck.rotation.x = -0.12;
      carGroup.add(wingDeck);

      const strutGeo = new THREE.BoxGeometry(0.08, 0.62, 0.22);
      [-0.7, 0.7].forEach((x) => {
        const strut = new THREE.Mesh(strutGeo, goldMat);
        strut.position.set(x, 0.92, -2.15);
        carGroup.add(strut);
      });

      const headlightGeo = new THREE.BoxGeometry(0.42, 0.08, 0.1);
      [-0.78, 0.78].forEach((x) => {
        const head = new THREE.Mesh(headlightGeo, cyanGlowMat);
        head.position.set(x, 0.56, 2.46);
        carGroup.add(head);
      });

      const tailStrip = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 0.08, 0.08),
        redGlowMat,
      );
      tailStrip.position.set(0, 0.62, -2.46);
      carGroup.add(tailStrip);

      const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 24);
      const rimGeo = new THREE.TorusGeometry(0.28, 0.035, 10, 18);
      const carWheels: THREE.Group[] = [];
      const wheelPositions: Array<[number, number, number]> = [
        [-1.12, 0.42, 1.48],
        [1.12, 0.42, 1.48],
        [-1.12, 0.42, -1.48],
        [1.12, 0.42, -1.48],
      ];
      wheelPositions.forEach(([x, y, z]) => {
        const wGroup = new THREE.Group();
        wGroup.position.set(x, y, z);
        const tire = new THREE.Mesh(tireGeo, obsidianMat);
        tire.rotation.z = Math.PI / 2;
        wGroup.add(tire);
        const rim = new THREE.Mesh(rimGeo, goldMat);
        rim.rotation.y = Math.PI / 2;
        wGroup.add(rim);
        carGroup.add(wGroup);
        carWheels.push(wGroup);
      });

      carGroup.position.set(0, -0.35, 0);
      carGroup.rotation.y = -0.38;
      carStage.add(carGroup);

      const trackCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-12, -1.1, -18),
        new THREE.Vector3(-4, -0.7, -7),
        new THREE.Vector3(0.3, -0.45, 0),
        new THREE.Vector3(5, -0.5, 9),
        new THREE.Vector3(10, -0.8, 19),
      ]);
      const trackMesh = new THREE.Mesh(
        new THREE.TubeGeometry(trackCurve, 64, 1.85, 8, false),
        new THREE.MeshStandardMaterial({
          color: 0x0b1220,
          metalness: 0.65,
          roughness: 0.35,
          transparent: true,
          opacity: 0.8,
        }),
      );
      trackMesh.scale.y = 0.08;
      carStage.add(trackMesh);

      const speedLineGeo = new THREE.BoxGeometry(0.03, 0.03, 1);
      const speedLines: THREE.Mesh[] = [];
      for (let i = 0; i < 42; i += 1) {
        const line = new THREE.Mesh(
          speedLineGeo,
          i % 3 === 0 ? goldGlowMat : cyanGlowMat,
        );
        line.scale.z = 1.6 + Math.random() * 2.4;
        line.position.set(
          (Math.random() - 0.5) * 16,
          Math.random() * 4.2 - 0.8,
          (Math.random() - 0.5) * 26,
        );
        carStage.add(line);
        speedLines.push(line);
      }

      // ==========================================================
      // SCENE 02: BIKE RACING (y = -SPACING)
      // ==========================================================
      const bikeStage = stageGroups[1];
      const bikeGroup = new THREE.Group();

      const bikeBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.72, 2.35),
        obsidianMat,
      );
      bikeBody.position.set(0, 0.88, 0);
      bikeGroup.add(bikeBody);

      const fairing = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.25, 6),
        goldMat,
      );
      fairing.rotation.x = Math.PI / 2;
      fairing.position.set(0, 1.05, 1.35);
      bikeGroup.add(fairing);

      const riderTorso = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.68, 0.82),
        glassMat,
      );
      riderTorso.position.set(0, 1.48, -0.05);
      riderTorso.rotation.x = 0.65;
      bikeGroup.add(riderTorso);
      const riderHelmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 18),
        obsidianMat,
      );
      riderHelmet.position.set(0, 1.82, 0.42);
      bikeGroup.add(riderHelmet);

      const bikeWheelGeo = new THREE.TorusGeometry(0.44, 0.14, 14, 28);
      const bikeNeonRingGeo = new THREE.TorusGeometry(0.32, 0.025, 10, 24);
      const bikeWheels: THREE.Mesh[] = [];
      [-1.08, 1.15].forEach((z) => {
        const bw = new THREE.Mesh(bikeWheelGeo, obsidianMat);
        bw.rotation.y = Math.PI / 2;
        bw.position.set(0, 0.55, z);
        bikeGroup.add(bw);
        const neonRing = new THREE.Mesh(bikeNeonRingGeo, cyanGlowMat);
        neonRing.rotation.y = Math.PI / 2;
        neonRing.position.set(0, 0.55, z);
        bikeGroup.add(neonRing);
        bikeWheels.push(bw);
      });

      const exhaustTrailGeo = new THREE.CylinderGeometry(0.05, 0.01, 4.8, 10);
      [-0.22, 0.22].forEach((x) => {
        const trail = new THREE.Mesh(exhaustTrailGeo, goldGlowMat);
        trail.rotation.x = Math.PI / 2;
        trail.position.set(x, 0.65, -3.4);
        bikeGroup.add(trail);
      });

      bikeGroup.position.set(0, -0.6, 0);
      bikeGroup.rotation.z = -0.34;
      bikeGroup.rotation.y = 0.42;
      bikeStage.add(bikeGroup);

      const tunnelRingGeo = new THREE.TorusGeometry(5.2, 0.06, 12, 48);
      const tunnelRings: THREE.Mesh[] = [];
      for (let i = 0; i < 10; i += 1) {
        const r = new THREE.Mesh(
          tunnelRingGeo,
          i % 2 === 0 ? cyanGlowMat : goldMat,
        );
        r.position.set(0, 0.4, -i * 2.8 + 7);
        bikeStage.add(r);
        tunnelRings.push(r);
      }

      // ==========================================================
      // SCENE 03: RECALL GRID GAME (y = -SPACING * 2)
      // ==========================================================
      const gridStage = stageGroups[2];
      const gridGroup = new THREE.Group();
      gridGroup.position.set(0, 0.2, 0);
      gridGroup.rotation.x = 0.48;
      gridGroup.rotation.y = 0.55;

      const gridTiles: RecallTileState[] = [];
      const tileGeo = new THREE.BoxGeometry(1.15, 0.28, 1.15);
      for (let x = -2; x <= 2; x += 1) {
        for (let z = -2; z <= 2; z += 1) {
          const mat = new THREE.MeshStandardMaterial({
            color: 0x161619,
            metalness: 0.45,
            roughness: 0.18,
            emissive: 0x000000,
            emissiveIntensity: 0,
          });
          const tile = new THREE.Mesh(tileGeo, mat);
          tile.position.set(x * 1.38, 0, z * 1.38);
          gridGroup.add(tile);
          gridTiles.push({
            mesh: tile,
            mat,
            pulse: 0,
            isGold: false,
          });
        }
      }
      gridStage.add(gridGroup);

      const basePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshStandardMaterial({
          color: 0x0a0a0b,
          metalness: 0.85,
          roughness: 0.22,
          transparent: true,
          opacity: 0.65,
        }),
      );
      basePlane.rotation.x = -Math.PI / 2;
      basePlane.position.set(0, -1.65, 0);
      gridStage.add(basePlane);

      // ==========================================================
      // SCENE 04: MCQ QUIZ (y = -SPACING * 3)
      // ==========================================================
      const mcqStage = stageGroups[3];
      const mcqGroup = new THREE.Group();
      mcqGroup.position.set(0, 0.3, 0);

      const coreCrystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.15, 0),
        goldGlowMat,
      );
      mcqGroup.add(coreCrystal);

      const crystalHalo = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.04, 12, 48),
        cyanGlowMat,
      );
      crystalHalo.rotation.x = Math.PI / 2;
      mcqGroup.add(crystalHalo);

      const mcqCardGeo = new THREE.BoxGeometry(1.55, 2.05, 0.14);
      const letters = ["A", "B", "C", "D"];
      const mcqCards: McqCardState[] = [];
      letters.forEach((letter, idx) => {
        const tex = createTextTexture(letter, {
          bg: "rgba(12, 12, 14, 0.9)",
          border: idx % 2 === 0 ? "#ffa365" : "#ffffff",
          color: "#ffffff",
          glow: idx % 2 === 0 ? "#ffa365" : "#ffffff",
        });
        disposableTextures.push(tex);
        const card = new THREE.Mesh(
          mcqCardGeo,
          new THREE.MeshStandardMaterial({
            map: tex,
            metalness: 0.3,
            roughness: 0.2,
          }),
        );
        const angle = (idx / 4) * Math.PI * 2;
        card.position.set(Math.cos(angle) * 3.85, 0, Math.sin(angle) * 3.85);
        mcqGroup.add(card);
        mcqCards.push({ mesh: card, baseAngle: angle });
      });
      mcqStage.add(mcqGroup);

      // ==========================================================
      // SCENE 05: NUMBER SERIES (y = -SPACING * 4)
      // ==========================================================
      const seriesStage = stageGroups[4];
      const seriesGroup = new THREE.Group();
      seriesGroup.position.set(0, 0.2, 0);

      const nodeRingGeo = new THREE.TorusGeometry(0.95, 0.04, 10, 28);
      const numbers = ["2", "4", "8", "16", "32", "64", "128", "256"];
      const helixPoints: THREE.Vector3[] = [];

      numbers.forEach((num, i) => {
        const angle = i * 0.85;
        const radius = 2.85;
        const x = Math.cos(angle) * radius;
        const y = (i - 3.5) * 0.95;
        const z = Math.sin(angle) * radius;
        helixPoints.push(new THREE.Vector3(x, y, z));

        const tex = createTextTexture(num, {
          bg: "rgba(12, 12, 14, 0.9)",
          border: "#ffa365",
          color: "#ffa365",
          glow: "#ffa365",
          font: `700 84px ${CANVAS_FONT_FAMILY}`,
        });
        disposableTextures.push(tex);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: tex, transparent: true }),
        );
        sprite.scale.set(1.55, 1.55, 1);
        sprite.position.set(x, y, z);
        seriesGroup.add(sprite);

        const nodeRing = new THREE.Mesh(nodeRingGeo, goldMat);
        nodeRing.position.set(x, y, z);
        seriesGroup.add(nodeRing);
      });

      const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
      const helixTube = new THREE.Mesh(
        new THREE.TubeGeometry(helixCurve, 72, 0.055, 8, false),
        goldGlowMat,
      );
      seriesGroup.add(helixTube);
      seriesStage.add(seriesGroup);

      // ==========================================================
      // SCENE 06: NUMBER BACKWARD SPAN (y = -SPACING * 5)
      // ==========================================================
      const backStage = stageGroups[5];
      const backGroup = new THREE.Group();
      backGroup.position.set(0, 0.2, 0);

      const focalRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.075, 14, 60),
        cyanGlowMat,
      );
      focalRing.position.z = -1.5;
      backGroup.add(focalRing);

      const plaqueGeo = new THREE.PlaneGeometry(1.75, 1.75);
      const digits = ["9", "4", "7", "2", "8", "5", "1", "6", "3"];
      const plaques: THREE.Mesh[] = [];
      digits.forEach((d, i) => {
        const tex = createTextTexture(d, {
          bg: "rgba(12, 12, 14, 0.88)",
          border: i % 2 === 0 ? "#ffffff" : "#ffa365",
          color: "#ffffff",
          glow: i % 2 === 0 ? "#ffffff" : "#ffa365",
        });
        disposableTextures.push(tex);
        const p = new THREE.Mesh(
          plaqueGeo,
          new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            side: THREE.DoubleSide,
          }),
        );
        const angle = i * 0.72;
        const rad = 1.9 + (i % 3) * 0.65;
        p.position.set(
          Math.cos(angle) * rad,
          Math.sin(angle) * rad * 0.65,
          -i * 2.8,
        );
        backGroup.add(p);
        plaques.push(p);
      });
      backStage.add(backGroup);

      // ==========================================================
      // HERMITE DEPTH-BLOOM TRANSITIONS & SCROLL SYNC
      // ==========================================================
      const applyStageTransitions = (progress: number) => {
        const activeStage = progress * MAX_STAGE_INDEX;
        for (let i = 0; i < stageGroups.length; i += 1) {
          const dist = Math.abs(i - activeStage);
          const group = stageGroups[i];
          group.visible = dist <= 2.2;
          if (!group.visible) continue;

          const prox = Math.max(0, 1 - dist * 0.65);
          const smooth = prox * prox * (3 - 2 * prox);
          const stageScale = layout.scale * (0.72 + 0.28 * smooth);
          group.scale.setScalar(stageScale);
          group.position.x = STAGE_BASE_X[i] * layout.xFactor;
          group.position.z = -3.2 * (1 - smooth);
        }
      };

      const computeScrollProgress = () => {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const rawProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        // Finish showing all 6 scenes by 88% scroll so none are cut off at bottom
        return Math.min(1, rawProgress / SCROLL_END_RATIO);
      };

      let targetScrollProgress = computeScrollProgress();
      let scrollProgress = targetScrollProgress;
      let mouseX = 0;
      let mouseY = 0;
      let smoothMouseX = 0;
      let smoothMouseY = 0;

      const updateMcqOrientation = () => {
        const mcqScale = stageGroups[3].scale.y;
        mcqCards.forEach((c) => {
          c.mesh.lookAt(
            camera.position.x,
            -SPACING * 3 + c.mesh.position.y * mcqScale,
            camera.position.z,
          );
        });
      };

      const renderStaticFrame = () => {
        applyStageTransitions(targetScrollProgress);
        const currentY = -targetScrollProgress * (SPACING * MAX_STAGE_INDEX);
        camera.position.set(0, currentY + 1.15, layout.cameraZ);
        camera.lookAt(0, currentY + 0.05, 0);
        warmPoint.position.set(0, currentY + 3.2, 5);
        if (stageGroups[3].visible) {
          updateMcqOrientation();
        }
        renderer.render(scene, camera);
      };

      const handleScroll = () => {
        targetScrollProgress = computeScrollProgress();
        if (prefersReducedMotion) {
          renderStaticFrame();
        }
      };

      const handleMouseMove = (e: MouseEvent) => {
        mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
      };

      let lastW = window.innerWidth;
      let lastH = window.innerHeight;
      const handleResize = () => {
        const w = window.innerWidth;
        const h = Math.max(1, window.innerHeight);
        // Ignore mobile address-bar show/hide height jitters during scroll
        if (w === lastW && Math.abs(h - lastH) < 120) return;
        lastW = w;
        lastH = h;
        layout = computeLayout(w, h);
        camera.fov = layout.fov;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(getPixelRatio());
        renderer.setSize(w, h);
        targetScrollProgress = computeScrollProgress();
        applyStageTransitions(scrollProgress);
        if (prefersReducedMotion) {
          renderStaticFrame();
        }
      };

      window.addEventListener("scroll", handleScroll, { passive: true });
      if (isFinePointer) {
        window.addEventListener("mousemove", handleMouseMove, { passive: true });
      }
      window.addEventListener("resize", handleResize);

      // Keep scroll sync accurate when lazy sections/images change document height
      const heightObserver = new ResizeObserver(() => {
        targetScrollProgress = computeScrollProgress();
      });
      heightObserver.observe(document.documentElement);

      // ==========================================================
      // 60FPS dt-NORMALIZED ANIMATION LOOP
      // ==========================================================
      const startMs = performance.now();
      let prevMs = startMs;
      let lastRenderMs = 0;
      const minFrameMs = isMobile ? 33 : 0;
      let lastPulseTime = 0;
      let rafId = 0;
      let disposed = false;

      const animate = (now: number) => {
        if (disposed || document.hidden) {
          rafId = 0;
          return;
        }
        rafId = window.requestAnimationFrame(animate);

        if (minFrameMs > 0 && now - lastRenderMs < minFrameMs) {
          return;
        }
        lastRenderMs = now;

        const dt = Math.min(0.05, Math.max(0.001, (now - prevMs) / 1000));
        prevMs = now;
        const t = (now - startMs) / 1000;
        const damp = 1 - Math.exp(-7.5 * dt);

        // Single-stage smooth exponential tracking (no double-lerp whiplash)
        scrollProgress += (targetScrollProgress - scrollProgress) * damp;
        smoothMouseX += (mouseX - smoothMouseX) * damp;
        smoothMouseY += (mouseY - smoothMouseY) * damp;

        applyStageTransitions(scrollProgress);

        const currentY = -scrollProgress * (SPACING * MAX_STAGE_INDEX);
        camera.position.set(
          smoothMouseX * 1.15,
          currentY + 1.15 + smoothMouseY * 0.6,
          layout.cameraZ +
            Math.sin(scrollProgress * Math.PI * MAX_STAGE_INDEX) * 0.55,
        );
        camera.lookAt(smoothMouseX * 0.2, currentY + 0.05, 0);

        warmPoint.position.set(
          camera.position.x * 0.55,
          currentY + 3.2,
          5,
        );

        // 01: Car Racing
        if (stageGroups[0].visible) {
          carWheels.forEach((w) => {
            w.rotation.x += 13 * dt;
          });
          carGroup.position.y = -0.35 + Math.sin(t * 2.4) * 0.08;
          speedLines.forEach((l) => {
            l.position.z += 28 * dt;
            if (l.position.z > 13) l.position.z = -13;
          });
        }

        // 02: Bike Racing
        if (stageGroups[1].visible) {
          bikeWheels.forEach((w) => {
            w.rotation.x += 15 * dt;
          });
          bikeGroup.position.y = -0.6 + Math.sin(t * 3.1) * 0.1;
          tunnelRings.forEach((r) => {
            r.position.z += 13 * dt;
            if (r.position.z > 10) r.position.z = -18;
          });
        }

        // 03: Recall Grid
        if (stageGroups[2].visible) {
          gridGroup.rotation.z = Math.sin(t * 0.5) * 0.06;
          if (t - lastPulseTime > 0.45) {
            lastPulseTime = t;
            const randomTile =
              gridTiles[Math.floor(Math.random() * gridTiles.length)];
            randomTile.pulse = 1.0;
            randomTile.isGold = Math.random() > 0.45;
          }
          gridTiles.forEach((item) => {
            if (item.pulse > 0.01) {
              item.pulse *= Math.pow(0.94, dt * 60);
              item.mat.emissive.setHex(item.isGold ? 0xffa365 : 0xffffff);
              item.mat.emissiveIntensity = item.pulse * 1.9;
              item.mesh.position.y = item.pulse * 0.35;
            } else {
              item.mat.emissiveIntensity = 0;
              item.mesh.position.y = 0;
            }
          });
        }

        // 04: MCQ Quiz
        if (stageGroups[3].visible) {
          coreCrystal.rotation.y += 0.85 * dt;
          coreCrystal.rotation.x += 0.48 * dt;
          crystalHalo.rotation.z -= 0.6 * dt;
          mcqCards.forEach((c, idx) => {
            const a = c.baseAngle + t * 0.42;
            c.mesh.position.x = Math.cos(a) * 3.85;
            c.mesh.position.z = Math.sin(a) * 3.85;
            c.mesh.position.y = Math.sin(t * 1.8 + idx) * 0.32;
          });
          updateMcqOrientation();
        }

        // 05: Number Series
        if (stageGroups[4].visible) {
          seriesGroup.rotation.y = t * 0.28;
        }

        // 06: Backward Span
        if (stageGroups[5].visible) {
          focalRing.rotation.z += 0.72 * dt;
          plaques.forEach((p) => {
            p.position.z += 5.4 * dt;
            if (p.position.z > 8.5) p.position.z = -17;
          });
        }

        renderer.render(scene, camera);
      };

      const handleVisibilityChange = () => {
        if (prefersReducedMotion || disposed) return;
        if (document.hidden) {
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        } else if (!rafId) {
          prevMs = performance.now();
          rafId = window.requestAnimationFrame(animate);
        }
      };

      document.addEventListener("visibilitychange", handleVisibilityChange);

      if (prefersReducedMotion) {
        renderStaticFrame();
      } else if (!document.hidden) {
        applyStageTransitions(scrollProgress);
        rafId = window.requestAnimationFrame(animate);
      }

      cleanupScene = () => {
        disposed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        heightObserver.disconnect();
        window.removeEventListener("scroll", handleScroll);
        if (isFinePointer) {
          window.removeEventListener("mousemove", handleMouseMove);
        }
        window.removeEventListener("resize", handleResize);
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
        canvas.removeEventListener("webglcontextlost", onWebglContextLost);

        const disposedGeometries = new Set<THREE.BufferGeometry>();
        const disposedMaterials = new Set<THREE.Material>();

        scene.traverse((obj) => {
          if (
            obj instanceof THREE.Mesh ||
            obj instanceof THREE.Points ||
            obj instanceof THREE.Sprite
          ) {
            if (obj.geometry && !disposedGeometries.has(obj.geometry)) {
              obj.geometry.dispose();
              disposedGeometries.add(obj.geometry);
            }
            const materials = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            materials.forEach((m) => {
              if (m && !disposedMaterials.has(m)) {
                m.dispose();
                disposedMaterials.add(m);
              }
            });
          }
        });

        disposableTextures.forEach((tex) => tex.dispose());
        renderer.dispose();
      };
    };

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(initScene, { timeout: 200 });
    } else {
      timeoutHandle = window.setTimeout(initScene, 90);
    }

    return () => {
      cancelled = true;
      if (
        idleHandle !== null &&
        typeof window.cancelIdleCallback === "function"
      ) {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        window.clearTimeout(timeoutHandle);
      }
      cleanupScene?.();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background:
          "radial-gradient(circle at 50% 0%, #141210 0%, #000000 58%, #000000 100%)",
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 45%, rgba(0, 0, 0, 0.72) 100%), linear-gradient(to bottom, rgba(0, 0, 0, 0.55) 0%, transparent 18%, transparent 82%, rgba(0, 0, 0, 0.72) 100%)",
        }}
      />
    </div>
  );
}
