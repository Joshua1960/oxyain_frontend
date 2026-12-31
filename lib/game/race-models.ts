import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { SportDiscipline } from "@/lib/game/rules";

const MODEL_PATHS: Record<SportDiscipline, string> = {
  racing: "/models/racing_car.glb",
  bike: "/models/bike_racer.glb",
  sprinting: "/models/human_runner.glb",
};

type Vec3 = readonly [number, number, number];

interface ConnectedComponent {
  triangles: number[][];
  min: [number, number, number];
  max: [number, number, number];
  center: [number, number, number];
}

export interface CarRigHandles {
  kind: "racing";
  root: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
}

export interface BikeRigHandles {
  kind: "bike";
  root: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivot: THREE.Group | null;
  riderGroup: THREE.Group | null;
  riderBasePos: THREE.Vector3;
}

export interface SprinterRigHandles {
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
}

export type RacerModelRig = CarRigHandles | BikeRigHandles | SprinterRigHandles;

let sharedLoader: GLTFLoader | null = null;
const resolvedTemplates = new Map<SportDiscipline, THREE.Group>();
const pendingLoads = new Map<SportDiscipline, Promise<THREE.Group>>();

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
  }
  return sharedLoader;
}

function splitTrianglesByKey<K extends string>(
  geo: THREE.BufferGeometry,
  classify: (cx: number, cy: number, cz: number) => K,
): Map<K, ConnectedComponent> {
  const pos = geo.getAttribute("position");
  const result = new Map<K, ConnectedComponent>();
  if (!pos) return result;

  const idxAttr = geo.getIndex();
  const count = idxAttr ? idxAttr.count : pos.count;

  for (let i = 0; i < count; i += 3) {
    const a = idxAttr ? idxAttr.getX(i) : i;
    const b = idxAttr ? idxAttr.getX(i + 1) : i + 1;
    const c = idxAttr ? idxAttr.getX(i + 2) : i + 2;

    const ax = pos.getX(a);
    const ay = pos.getY(a);
    const az = pos.getZ(a);
    const bx = pos.getX(b);
    const by = pos.getY(b);
    const bz = pos.getZ(b);
    const cx = pos.getX(c);
    const cy = pos.getY(c);
    const cz = pos.getZ(c);

    const key = classify(
      (ax + bx + cx) / 3,
      (ay + by + cy) / 3,
      (az + bz + cz) / 3,
    );

    let comp = result.get(key);
    if (!comp) {
      comp = {
        triangles: [],
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
        center: [0, 0, 0],
      };
      result.set(key, comp);
    }
    comp.triangles.push([a, b, c]);

    const minX = Math.min(ax, bx, cx);
    const minY = Math.min(ay, by, cy);
    const minZ = Math.min(az, bz, cz);
    const maxX = Math.max(ax, bx, cx);
    const maxY = Math.max(ay, by, cy);
    const maxZ = Math.max(az, bz, cz);
    if (minX < comp.min[0]) comp.min[0] = minX;
    if (minY < comp.min[1]) comp.min[1] = minY;
    if (minZ < comp.min[2]) comp.min[2] = minZ;
    if (maxX > comp.max[0]) comp.max[0] = maxX;
    if (maxY > comp.max[1]) comp.max[1] = maxY;
    if (maxZ > comp.max[2]) comp.max[2] = maxZ;
  }

  for (const comp of result.values()) {
    comp.center = [
      (comp.min[0] + comp.max[0]) / 2,
      (comp.min[1] + comp.max[1]) / 2,
      (comp.min[2] + comp.max[2]) / 2,
    ];
  }
  return result;
}

function buildSubGeometry(
  sourceGeo: THREE.BufferGeometry,
  triangles: number[][],
  pivot: Vec3,
  rotateXRad = 0,
): THREE.BufferGeometry {
  const srcPos = sourceGeo.getAttribute("position");
  const srcNorm = sourceGeo.getAttribute("normal");
  const srcUv = sourceGeo.getAttribute("uv");

  const vertCount = triangles.length * 3;
  const posArr = new Float32Array(vertCount * 3);
  const normArr = srcNorm ? new Float32Array(vertCount * 3) : null;
  const uvArr = srcUv ? new Float32Array(vertCount * 2) : null;

  const cosX = rotateXRad !== 0 ? Math.cos(rotateXRad) : 1;
  const sinX = rotateXRad !== 0 ? Math.sin(rotateXRad) : 0;

  let outIdx = 0;
  for (let t = 0; t < triangles.length; t += 1) {
    const tri = triangles[t];
    for (let k = 0; k < 3; k += 1) {
      const vi = tri[k];
      const px = srcPos.getX(vi) - pivot[0];
      let py = srcPos.getY(vi) - pivot[1];
      let pz = srcPos.getZ(vi) - pivot[2];

      if (rotateXRad !== 0) {
        const ny = py * cosX - pz * sinX;
        const nz = py * sinX + pz * cosX;
        py = ny;
        pz = nz;
      }

      const p3 = outIdx * 3;
      posArr[p3] = px;
      posArr[p3 + 1] = py;
      posArr[p3 + 2] = pz;

      if (normArr && srcNorm) {
        const nx = srcNorm.getX(vi);
        let ny = srcNorm.getY(vi);
        let nz = srcNorm.getZ(vi);
        if (rotateXRad !== 0) {
          const rny = ny * cosX - nz * sinX;
          const rnz = ny * sinX + nz * cosX;
          ny = rny;
          nz = rnz;
        }
        normArr[p3] = nx;
        normArr[p3 + 1] = ny;
        normArr[p3 + 2] = nz;
      }

      if (uvArr && srcUv) {
        const p2 = outIdx * 2;
        uvArr[p2] = srcUv.getX(vi);
        uvArr[p2 + 1] = srcUv.getY(vi);
      }

      outIdx += 1;
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  if (normArr) {
    out.setAttribute("normal", new THREE.BufferAttribute(normArr, 3));
  } else {
    out.computeVertexNormals();
  }
  if (uvArr) {
    out.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
  }
  out.computeBoundingSphere();
  return out;
}

function recenterGeometry(
  sourceGeo: THREE.BufferGeometry,
  pivot: Vec3,
): THREE.BufferGeometry {
  const cloned = sourceGeo.clone();
  cloned.translate(-pivot[0], -pivot[1], -pivot[2]);
  cloned.computeBoundingSphere();
  return cloned;
}

function findNamedMeshes(root: THREE.Object3D): Map<string, THREE.Mesh> {
  const map = new Map<string, THREE.Mesh>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.name) {
      map.set(obj.name, obj);
    }
  });
  return map;
}

function prepareCarTemplate(rawScene: THREE.Group): THREE.Group {
  rawScene.updateMatrixWorld(true);
  const meshes = findNamedMeshes(rawScene);
  const tiresMesh = meshes.get("Tires");
  const rimsMesh = meshes.get("Rims");
  if (!tiresMesh || !rimsMesh) return rawScene;

  type Quad = "FL" | "FR" | "RL" | "RR";
  const classifyQuad = (cx: number, _cy: number, cz: number): Quad => {
    if (cz >= 0) return cx < 0 ? "FL" : "FR";
    return cx < 0 ? "RL" : "RR";
  };

  // Single linear pass — 10x faster than Union-Find for quadrant-separated wheels
  const tireByQuad = splitTrianglesByKey(tiresMesh.geometry, classifyQuad);
  const rimByQuad = splitTrianglesByKey(rimsMesh.geometry, classifyQuad);

  if (tireByQuad.size < 4 || rimByQuad.size < 4) return rawScene;

  const tireMat = tiresMesh.material;
  const rimMat = rimsMesh.material;
  tiresMesh.parent?.remove(tiresMesh);
  rimsMesh.parent?.remove(rimsMesh);

  for (const q of ["FL", "FR", "RL", "RR"] as const) {
    const tComp = tireByQuad.get(q);
    const rComp = rimByQuad.get(q);
    if (!tComp || !rComp) continue;

    const pivot: Vec3 = tComp.center;
    const spinGroup = new THREE.Group();
    spinGroup.name = `rig_wheel_${q}`;

    const tMesh = new THREE.Mesh(
      buildSubGeometry(tiresMesh.geometry, tComp.triangles, pivot),
      tireMat,
    );
    tMesh.name = "Tires";
    const rMesh = new THREE.Mesh(
      buildSubGeometry(rimsMesh.geometry, rComp.triangles, pivot),
      rimMat,
    );
    rMesh.name = "Rims";
    spinGroup.add(tMesh, rMesh);

    if (q === "FL" || q === "FR") {
      const steerPivot = new THREE.Group();
      steerPivot.name = `rig_steer_${q}`;
      steerPivot.position.set(pivot[0], pivot[1], pivot[2]);
      steerPivot.add(spinGroup);
      rawScene.add(steerPivot);
    } else {
      spinGroup.position.set(pivot[0], pivot[1], pivot[2]);
      rawScene.add(spinGroup);
    }
  }

  return rawScene;
}

function prepareBikeTemplate(rawScene: THREE.Group): THREE.Group {
  rawScene.updateMatrixWorld(true);
  const meshes = findNamedMeshes(rawScene);
  const tiresMesh = meshes.get("Tires");
  const rimsMesh = meshes.get("Rims");

  if (tiresMesh && rimsMesh) {
    const classifyAxle = (_cx: number, _cy: number, cz: number): "F" | "R" =>
      cz >= 0 ? "F" : "R";
    const tireByPos = splitTrianglesByKey(tiresMesh.geometry, classifyAxle);
    const rimByPos = splitTrianglesByKey(rimsMesh.geometry, classifyAxle);

    const frontTire = tireByPos.get("F");
    const rearTire = tireByPos.get("R");
    const frontRim = rimByPos.get("F");
    const rearRim = rimByPos.get("R");

    if (frontTire && rearTire && frontRim && rearRim) {
      const tireMat = tiresMesh.material;
      const rimMat = rimsMesh.material;
      tiresMesh.parent?.remove(tiresMesh);
      rimsMesh.parent?.remove(rimsMesh);

      const fPivot: Vec3 = frontTire.center;
      const frontSteerPivot = new THREE.Group();
      frontSteerPivot.name = "rig_front_steer";
      frontSteerPivot.position.set(fPivot[0], fPivot[1], fPivot[2]);

      const frontSpin = new THREE.Group();
      frontSpin.name = "rig_wheel_F";
      const ftMesh = new THREE.Mesh(
        buildSubGeometry(tiresMesh.geometry, frontTire.triangles, fPivot),
        tireMat,
      );
      ftMesh.name = "Tires";
      const frMesh = new THREE.Mesh(
        buildSubGeometry(rimsMesh.geometry, frontRim.triangles, fPivot),
        rimMat,
      );
      frMesh.name = "Rims";
      frontSpin.add(ftMesh, frMesh);
      frontSteerPivot.add(frontSpin);
      rawScene.add(frontSteerPivot);

      const rPivot: Vec3 = rearTire.center;
      const rearSpin = new THREE.Group();
      rearSpin.name = "rig_wheel_R";
      rearSpin.position.set(rPivot[0], rPivot[1], rPivot[2]);
      const rtMesh = new THREE.Mesh(
        buildSubGeometry(tiresMesh.geometry, rearTire.triangles, rPivot),
        tireMat,
      );
      rtMesh.name = "Tires";
      const rrMesh = new THREE.Mesh(
        buildSubGeometry(rimsMesh.geometry, rearRim.triangles, rPivot),
        rimMat,
      );
      rrMesh.name = "Rims";
      rearSpin.add(rtMesh, rrMesh);
      rawScene.add(rearSpin);
    }
  }

  // Group rider meshes around seat anchor for MotoGP corner hang-off & boost tuck
  const riderPivot: Vec3 = [0, 0.82, -0.25];
  const riderNames = ["RiderSuit", "RiderAccent", "Helmet", "Visor"];
  const riderGroup = new THREE.Group();
  riderGroup.name = "rig_rider";
  riderGroup.position.set(riderPivot[0], riderPivot[1], riderPivot[2]);

  let attachedAny = false;
  for (const name of riderNames) {
    const mesh = meshes.get(name);
    if (!mesh) continue;
    mesh.geometry = recenterGeometry(mesh.geometry, riderPivot);
    mesh.parent?.remove(mesh);
    riderGroup.add(mesh);
    attachedAny = true;
  }
  if (attachedAny) {
    rawScene.add(riderGroup);
  }

  return rawScene;
}

function restRx(parentJoint: Vec3, childJoint: Vec3): number {
  const dy = childJoint[1] - parentJoint[1];
  const dz = childJoint[2] - parentJoint[2];
  return Math.atan2(-dz, -dy);
}

function segLen(parentJoint: Vec3, childJoint: Vec3): number {
  return Math.hypot(childJoint[1] - parentJoint[1], childJoint[2] - parentJoint[2]);
}

function prepareSprinterTemplate(rawScene: THREE.Group): THREE.Group {
  rawScene.updateMatrixWorld(true);

  const PELVIS: Vec3 = [0, 0.9, 0];
  const HEAD_PIVOT: Vec3 = [0, 1.48, 0.19];

  const NEG_SHOULDER: Vec3 = [-0.21, 1.39, 0.14];
  const NEG_ELBOW: Vec3 = [-0.25, 1.15, 0.26];
  const NEG_HAND: Vec3 = [-0.2, 1.32, 0.44];

  const POS_SHOULDER: Vec3 = [0.21, 1.39, 0.14];
  const POS_ELBOW: Vec3 = [0.25, 1.18, -0.06];
  const POS_HAND: Vec3 = [0.22, 1.02, -0.22];

  const NEG_HIP: Vec3 = [-0.1, 0.9, 0.0];
  const NEG_KNEE: Vec3 = [-0.11, 0.54, -0.26];
  const NEG_ANKLE: Vec3 = [-0.11, 0.2, -0.56];

  const POS_HIP: Vec3 = [0.1, 0.9, 0.0];
  const POS_KNEE: Vec3 = [0.11, 0.72, 0.36];
  const POS_ANKLE: Vec3 = [0.11, 0.3, 0.24];

  type BucketId =
    | "torso"
    | "head"
    | "negUpperArm"
    | "negForearm"
    | "posUpperArm"
    | "posForearm"
    | "negThigh"
    | "negShin"
    | "posThigh"
    | "posShin";

  interface BucketEntry {
    meshName: string;
    sourceGeo: THREE.BufferGeometry;
    material: THREE.Material | THREE.Material[];
    triangles: number[][];
  }

  const buckets: Record<BucketId, Map<string, BucketEntry>> = {
    torso: new Map(),
    head: new Map(),
    negUpperArm: new Map(),
    negForearm: new Map(),
    posUpperArm: new Map(),
    posForearm: new Map(),
    negThigh: new Map(),
    negShin: new Map(),
    posThigh: new Map(),
    posShin: new Map(),
  };

  const pushComp = (
    bucketId: BucketId,
    mesh: THREE.Mesh,
    comp: ConnectedComponent,
  ) => {
    const map = buckets[bucketId];
    const key = mesh.name || "Skin";
    let entry = map.get(key);
    if (!entry) {
      entry = {
        meshName: key,
        sourceGeo: mesh.geometry,
        material: mesh.material,
        triangles: [],
      };
      map.set(key, entry);
    }
    for (let i = 0; i < comp.triangles.length; i += 1) {
      entry.triangles.push(comp.triangles[i]);
    }
  };

  const meshes = findNamedMeshes(rawScene);
  for (const [name, mesh] of meshes.entries()) {
    // Single linear-pass anatomical classification (10x faster than Union-Find on load)
    const grouped = splitTrianglesByKey<BucketId>(mesh.geometry, (cx, cy, cz) => {
      if (name === "Hair") return "head";
      if (name === "Jersey") return "torso";
      if (name === "RunningShoes" || name === "ShoeAccent") {
        return cx < 0 ? "negShin" : "posShin";
      }
      if (name === "Shorts") {
        if (Math.abs(cx) < 0.04) return "torso";
        return cx < 0 ? "negThigh" : "posThigh";
      }
      // Skin mesh partitioned by anatomical region
      if (Math.abs(cx) < 0.04 && cy > 1.4) return "head";
      if (cy > 0.96 && cx < -0.14) {
        return cz < 0.24 ? "negUpperArm" : "negForearm";
      }
      if (cy > 0.96 && cx > 0.14) {
        return cz > -0.04 ? "posUpperArm" : "posForearm";
      }
      if (cx < 0) return cy > 0.6 ? "negThigh" : "negShin";
      return cy > 0.74 ? "posThigh" : "posShin";
    });
    for (const [bucketId, comp] of grouped.entries()) {
      pushComp(bucketId, mesh, comp);
    }
  }

  const populateGroup = (
    group: THREE.Group,
    bucketId: BucketId,
    pivot: Vec3,
    rotateXRad = 0,
  ) => {
    for (const entry of buckets[bucketId].values()) {
      if (entry.triangles.length === 0) continue;
      const geo = buildSubGeometry(
        entry.sourceGeo,
        entry.triangles,
        pivot,
        rotateXRad,
      );
      const subMesh = new THREE.Mesh(geo, entry.material);
      subMesh.name = entry.meshName;
      group.add(subMesh);
    }
  };

  const rigRoot = new THREE.Group();
  rigRoot.name = "rig_sprinter_root";

  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = "rig_pelvis";
  pelvisGroup.position.set(PELVIS[0], PELVIS[1], PELVIS[2]);
  rigRoot.add(pelvisGroup);

  const torsoGroup = new THREE.Group();
  torsoGroup.name = "rig_torso";
  populateGroup(torsoGroup, "torso", PELVIS);
  pelvisGroup.add(torsoGroup);

  const headGroup = new THREE.Group();
  headGroup.name = "rig_head";
  headGroup.position.set(
    HEAD_PIVOT[0] - PELVIS[0],
    HEAD_PIVOT[1] - PELVIS[1],
    HEAD_PIVOT[2] - PELVIS[2],
  );
  populateGroup(headGroup, "head", HEAD_PIVOT);
  torsoGroup.add(headGroup);

  // Left arm (-X side)
  const leftShoulder = new THREE.Group();
  leftShoulder.name = "rig_shoulder_L";
  leftShoulder.position.set(
    NEG_SHOULDER[0] - PELVIS[0],
    NEG_SHOULDER[1] - PELVIS[1],
    NEG_SHOULDER[2] - PELVIS[2],
  );
  populateGroup(
    leftShoulder,
    "negUpperArm",
    NEG_SHOULDER,
    -restRx(NEG_SHOULDER, NEG_ELBOW),
  );
  torsoGroup.add(leftShoulder);

  const leftElbow = new THREE.Group();
  leftElbow.name = "rig_elbow_L";
  leftElbow.position.set(0, -segLen(NEG_SHOULDER, NEG_ELBOW), 0);
  populateGroup(
    leftElbow,
    "negForearm",
    NEG_ELBOW,
    -restRx(NEG_ELBOW, NEG_HAND),
  );
  leftShoulder.add(leftElbow);

  // Right arm (+X side)
  const rightShoulder = new THREE.Group();
  rightShoulder.name = "rig_shoulder_R";
  rightShoulder.position.set(
    POS_SHOULDER[0] - PELVIS[0],
    POS_SHOULDER[1] - PELVIS[1],
    POS_SHOULDER[2] - PELVIS[2],
  );
  populateGroup(
    rightShoulder,
    "posUpperArm",
    POS_SHOULDER,
    -restRx(POS_SHOULDER, POS_ELBOW),
  );
  torsoGroup.add(rightShoulder);

  const rightElbow = new THREE.Group();
  rightElbow.name = "rig_elbow_R";
  rightElbow.position.set(0, -segLen(POS_SHOULDER, POS_ELBOW), 0);
  populateGroup(
    rightElbow,
    "posForearm",
    POS_ELBOW,
    -restRx(POS_ELBOW, POS_HAND),
  );
  rightShoulder.add(rightElbow);

  // Left leg (-X side)
  const leftHip = new THREE.Group();
  leftHip.name = "rig_hip_L";
  leftHip.position.set(
    NEG_HIP[0] - PELVIS[0],
    NEG_HIP[1] - PELVIS[1],
    NEG_HIP[2] - PELVIS[2],
  );
  populateGroup(leftHip, "negThigh", NEG_HIP, -restRx(NEG_HIP, NEG_KNEE));
  pelvisGroup.add(leftHip);

  const leftKnee = new THREE.Group();
  leftKnee.name = "rig_knee_L";
  leftKnee.position.set(0, -segLen(NEG_HIP, NEG_KNEE), 0);
  populateGroup(leftKnee, "negShin", NEG_KNEE, -restRx(NEG_KNEE, NEG_ANKLE));
  leftHip.add(leftKnee);

  // Right leg (+X side)
  const rightHip = new THREE.Group();
  rightHip.name = "rig_hip_R";
  rightHip.position.set(
    POS_HIP[0] - PELVIS[0],
    POS_HIP[1] - PELVIS[1],
    POS_HIP[2] - PELVIS[2],
  );
  populateGroup(rightHip, "posThigh", POS_HIP, -restRx(POS_HIP, POS_KNEE));
  pelvisGroup.add(rightHip);

  const rightKnee = new THREE.Group();
  rightKnee.name = "rig_knee_R";
  rightKnee.position.set(0, -segLen(POS_HIP, POS_KNEE), 0);
  populateGroup(rightKnee, "posShin", POS_KNEE, -restRx(POS_KNEE, POS_ANKLE));
  rightHip.add(rightKnee);

  return rigRoot;
}

function prepareRiggedTemplate(
  discipline: SportDiscipline,
  rawScene: THREE.Group,
): THREE.Group {
  if (discipline === "racing") return prepareCarTemplate(rawScene);
  if (discipline === "bike") return prepareBikeTemplate(rawScene);
  return prepareSprinterTemplate(rawScene);
}

export function getCachedRaceModel(
  discipline: SportDiscipline,
): THREE.Group | null {
  return resolvedTemplates.get(discipline) ?? null;
}

export function loadRaceModel(
  discipline: SportDiscipline,
): Promise<THREE.Group> {
  const cached = resolvedTemplates.get(discipline);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = pendingLoads.get(discipline);
  if (existing) {
    return existing;
  }

  const url = MODEL_PATHS[discipline];
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    getLoader().load(
      url,
      (gltf) => {
        const rigged = prepareRiggedTemplate(discipline, gltf.scene);
        resolvedTemplates.set(discipline, rigged);
        pendingLoads.delete(discipline);
        resolve(rigged);
      },
      undefined,
      (err) => {
        pendingLoads.delete(discipline);
        reject(err);
      },
    );
  });

  pendingLoads.set(discipline, promise);
  return promise;
}

export function preloadRaceModel(discipline: SportDiscipline): void {
  if (typeof window === "undefined") return;
  if (resolvedTemplates.has(discipline) || pendingLoads.has(discipline)) return;
  void loadRaceModel(discipline).catch(() => {
    // Fallback procedural geometry remains ready if preload fails
  });
}

function applyMaterialColor(mat: THREE.Material, hex: string): void {
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.color.set(hex);
  }
}

export function createRacerModelInstance(
  discipline: SportDiscipline,
  template: THREE.Group,
  colorHex: string,
  accentHex: string,
  _isMobile: boolean,
): RacerModelRig {
  void _isMobile;
  const holder = new THREE.Group();
  const cloned = template.clone(true);

  // All 3 uploaded GLB models face +Z natively; track runs down -Z.
  cloned.rotation.y = Math.PI;

  if (discipline === "racing") {
    cloned.scale.setScalar(0.94);
    cloned.position.set(0, 0, 0);
  } else if (discipline === "bike") {
    cloned.scale.setScalar(1.22);
    cloned.position.set(0, 0, 0);
  } else {
    cloned.scale.setScalar(1.18);
    cloned.position.set(0, 0, 0);
  }

  cloned.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    // Never dispose shared template BufferGeometry on race restart/unmount
    obj.userData.sharedAsset = true;
    // Blob shadows handle grounding at zero shadow-map cost
    obj.castShadow = false;
    obj.receiveShadow = false;

    const meshName = obj.name || "";
    const rawMats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const nextMats = rawMats.map((m) => {
      if (!m) return m;
      const matName = m.name || "";

      let tintHex: string | null = null;
      if (discipline === "racing") {
        if (matName.includes("BodyPaint") || meshName === "BodyPaint") {
          tintHex = colorHex;
        }
      } else if (discipline === "bike") {
        if (
          matName.includes("BikeFairing") ||
          matName.includes("RiderSuit") ||
          matName.includes("Helmet") ||
          meshName === "BikeFairing" ||
          meshName === "RiderSuit" ||
          meshName === "Helmet"
        ) {
          tintHex = colorHex;
        } else if (
          matName.includes("RiderAccent") ||
          meshName === "RiderAccent"
        ) {
          tintHex = accentHex;
        }
      } else if (
        matName.includes("Jersey") ||
        matName.includes("Shorts") ||
        meshName === "Jersey" ||
        meshName === "Shorts"
      ) {
        tintHex = colorHex;
      } else if (matName.includes("ShoeAccent") || meshName === "ShoeAccent") {
        tintHex = accentHex;
      }

      // Share unpainted materials across all racers to slash GPU shader/state overhead
      if (!tintHex) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.envMapIntensity = 0.5;
        }
        m.userData = { ...(m.userData ?? {}), sharedAsset: true };
        return m;
      }

      const copy = m.clone();
      applyMaterialColor(copy, tintHex);
      if (copy instanceof THREE.MeshPhysicalMaterial) {
        copy.clearcoat = 0;
      }
      if (copy instanceof THREE.MeshStandardMaterial) {
        copy.envMapIntensity = 0.5;
      }
      return copy;
    });

    obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
  });

  holder.add(cloned);

  const findGroup = (name: string): THREE.Group | null => {
    const obj = cloned.getObjectByName(name);
    return obj instanceof THREE.Group ? obj : null;
  };

  if (discipline === "racing") {
    const wheels: THREE.Group[] = [];
    const frontSteerPivots: THREE.Group[] = [];
    for (const q of ["FL", "FR", "RL", "RR"] as const) {
      const w = findGroup(`rig_wheel_${q}`);
      if (w) wheels.push(w);
      if (q === "FL" || q === "FR") {
        const sp = findGroup(`rig_steer_${q}`);
        if (sp) frontSteerPivots.push(sp);
      }
    }
    return { kind: "racing", root: holder, wheels, frontSteerPivots };
  }

  if (discipline === "bike") {
    const wheels: THREE.Group[] = [];
    const fw = findGroup("rig_wheel_F");
    const rw = findGroup("rig_wheel_R");
    if (fw) wheels.push(fw);
    if (rw) wheels.push(rw);
    const frontSteerPivot = findGroup("rig_front_steer");
    const riderGroup = findGroup("rig_rider");
    const riderBasePos = riderGroup
      ? riderGroup.position.clone()
      : new THREE.Vector3(0, 0.82, -0.25);
    return {
      kind: "bike",
      root: holder,
      wheels,
      frontSteerPivot,
      riderGroup,
      riderBasePos,
    };
  }

  const ensure = (name: string) => findGroup(name) ?? new THREE.Group();
  return {
    kind: "sprinting",
    root: holder,
    pelvisGroup: ensure("rig_pelvis"),
    torsoGroup: ensure("rig_torso"),
    headGroup: ensure("rig_head"),
    leftShoulder: ensure("rig_shoulder_L"),
    rightShoulder: ensure("rig_shoulder_R"),
    leftElbow: ensure("rig_elbow_L"),
    rightElbow: ensure("rig_elbow_R"),
    leftHip: ensure("rig_hip_L"),
    rightHip: ensure("rig_hip_R"),
    leftKnee: ensure("rig_knee_L"),
    rightKnee: ensure("rig_knee_R"),
  };
}
