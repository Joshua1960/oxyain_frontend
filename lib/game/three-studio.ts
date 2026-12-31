import * as THREE from "three";

export interface StudioRig {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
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
 * Initializes a lightweight studio Three.js context with ACES filmic tone mapping
 * and zero PMREM/shadow-map overhead for fast startup on mobile and desktop.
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
  const isMobile = width < 768;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5),
  );
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = false;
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

  const baseFov = opts?.baseFov ?? 46;
  const camera = new THREE.PerspectiveCamera(
    computeAdaptiveFov(baseFov, aspect),
    aspect,
    0.1,
    opts?.far ?? 220,
  );

  const hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x0a1222, 1.15);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e8, 2.1);
  dirLight.position.set(10, 18, 12);
  dirLight.castShadow = false;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x64d2ff, 1.1);
  rimLight.position.set(-12, 8, -14);
  scene.add(rimLight);

  return {
    renderer,
    scene,
    camera,
    dirLight,
    prefersReducedMotion,
  };
}

/**
 * Cleanly releases WebGL geometries, materials, textures, and renderer context.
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
  rig.renderer.dispose();
}
