import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export interface StudioRig {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pmremGenerator: THREE.PMREMGenerator;
  envTarget: THREE.WebGLRenderTarget;
  dirLight: THREE.DirectionalLight;
  prefersReducedMotion: boolean;
}

/**
 * Computes an aspect-adaptive vertical FOV so narrow portrait phones (<320px-420px)
 * frame full multi-lane tracks and 3D boards without lateral clipping.
 */
export function computeAdaptiveFov(baseFov: number, aspect: number): number {
  if (aspect >= 0.85) return baseFov;
  const portraitDelta = Math.min(0.48, 0.85 - aspect);
  return Math.min(76, baseFov + portraitDelta * 36);
}

/**
 * Initializes an Apple-caliber PBR studio Three.js context with ACES filmic tone mapping,
 * RoomEnvironment IBL reflections, and soft shadows.
 */
export function createStudioScene(
  container: HTMLElement,
  opts?: {
    backgroundHex?: number;
    fogDensity?: number;
    baseFov?: number;
    far?: number;
    touchAction?: "none" | "pan-y" | "manipulation";
  }
): StudioRig {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const width = Math.max(container.clientWidth, 260);
  const height = Math.max(container.clientHeight, 260);
  const aspect = width / height;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = opts?.touchAction ?? "none";

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const bgHex = opts?.backgroundHex ?? 0x060b14;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  if (opts?.fogDensity) {
    scene.fog = new THREE.FogExp2(bgHex, opts.fogDensity);
  }

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;

  const baseFov = opts?.baseFov ?? 46;
  const camera = new THREE.PerspectiveCamera(
    computeAdaptiveFov(baseFov, aspect),
    aspect,
    0.1,
    opts?.far ?? 260
  );

  const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x080f1d, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xf8fbff, 2.25);
  dirLight.position.set(10, 18, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);
  scene.add(dirLight.target);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
  rimLight.position.set(-12, 8, -14);
  scene.add(rimLight);

  return {
    renderer,
    scene,
    camera,
    pmremGenerator,
    envTarget,
    dirLight,
    prefersReducedMotion,
  };
}

/**
 * Generates a sharp 2x retina CanvasTexture card for 3D portal gates and HUD signs.
 */
export function createHologramSignTexture(
  primaryText: string,
  accentHex = "#0A84FF",
  subLabel?: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);

    // Frosted dark glass card body
    ctx.fillStyle = "rgba(10, 17, 30, 0.88)";
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 228, 36);
    ctx.fill();

    // Rim stroke
    ctx.lineWidth = 6;
    ctx.strokeStyle = accentHex;
    ctx.stroke();

    // Subtle top sheen
    const sheen = ctx.createLinearGradient(0, 14, 0, 140);
    sheen.addColorStop(0, "rgba(255,255,255,0.16)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.roundRect(18, 18, 476, 110, 32);
    ctx.fill();

    if (subLabel) {
      ctx.fillStyle = "rgba(235, 235, 245, 0.72)";
      ctx.font = "600 28px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(subLabel, 256, 68);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 84px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(primaryText, 256, subLabel ? 148 : 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Cleanly releases WebGL geometries, materials, textures, PMREM targets, and context.
 */
export function disposeStudioRig(
  rig: StudioRig,
  extraDisposables: Array<{ dispose: () => void }> = []
): void {
  rig.scene.traverse((obj) => {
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

  for (const d of extraDisposables) {
    d.dispose();
  }
  rig.envTarget.dispose();
  rig.pmremGenerator.dispose();
  rig.renderer.dispose();
}
