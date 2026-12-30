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
 * Computes an aspect-adaptive vertical FOV so narrow portrait phones and tablets
 * frame full 3D boards cleanly without lateral clipping.
 */
export function computeAdaptiveFov(baseFov: number, aspect: number): number {
  if (aspect >= 0.85) return baseFov;
  const portraitDelta = Math.min(0.48, 0.85 - aspect);
  return Math.min(76, baseFov + portraitDelta * 36);
}

/**
 * Initializes a PBR studio Three.js context with ACES filmic tone mapping,
 * RoomEnvironment IBL reflections, and PCF shadow mapping.
 */
export function createStudioScene(
  container: HTMLElement,
  opts?: {
    backgroundHex?: number;
    fogDensity?: number;
    baseFov?: number;
    far?: number;
    touchAction?: "none" | "pan-y" | "manipulation";
  },
): StudioRig {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const width = Math.max(container.clientWidth, 240);
  const height = Math.max(container.clientHeight, 200);
  const aspect = width / height;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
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
    opts?.far ?? 220,
  );

  const hemiLight = new THREE.HemisphereLight(0xb8dcff, 0x080f1d, 0.92);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xf8fbff, 2.2);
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
 * Cleanly releases WebGL geometries, materials, textures, PMREM targets, and context.
 */
export function disposeStudioRig(
  rig: StudioRig,
  extraDisposables: Array<{ dispose: () => void }> = [],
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
