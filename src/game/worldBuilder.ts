import * as THREE from 'three';
import { REQUIRED_TAPES_FOR_GOOD_ENDING } from './storyData';
import { createNightVisionWallMark, ProceduralTextureSet } from './textures';
import { FloorSurface, InteractableKind, ZoneId } from './types';

export interface AabbCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
  active: boolean;
}

export interface WorldInteractable {
  id: string;
  kind: InteractableKind;
  label: string;
  subLabel?: string;
  targetId?: string;
  mesh: THREE.Object3D;
  hitBox: THREE.Mesh;
  collected?: boolean;
}

export interface SwingingDoor {
  id: string;
  pivot: THREE.Group;
  baseRotY: number;
  currentAngle: number;
  targetAngle: number;
  isOpen: boolean;
  locked: boolean;
  requiredItem?: string;
  collider: AabbCollider;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface HidingLocker {
  id: string;
  doorPivot: THREE.Group;
  doorCurrentAngle: number;
  doorTargetAngle: number;
  insidePos: THREE.Vector3;
  outsidePos: THREE.Vector3;
  lookYaw: number;
  collider: AabbCollider;
  interactable: WorldInteractable;
}

export interface RoomLightBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface FlickerLight {
  light: THREE.PointLight;
  bulbMesh?: THREE.Mesh;
  baseIntensity: number;
  speed: number;
  phase: number;
  active: boolean;
  circuitId?: string;
  steady?: boolean;
  roomBounds?: RoomLightBounds[];
}

export interface LightSwitch {
  id: string;
  circuitId: string;
  leverPivot: THREE.Group;
  indicatorMat: THREE.MeshBasicMaterial;
  isOn: boolean;
  requiresBreakerId?: string;
  interactable: WorldInteractable;
  worldPos: THREE.Vector3;
}

export interface BuiltZone {
  zoneId: ZoneId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  defaultSurface: FloorSurface;
  surfaceZones: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; surface: FloorSurface }>;
  colliders: AabbCollider[];
  interactables: WorldInteractable[];
  swingingDoors: SwingingDoor[];
  lockers: HidingLocker[];
  nvMarks: THREE.Mesh[];
  flickerLights: FlickerLight[];
  lightSwitches: LightSwitch[];
  displaceableProps: THREE.Object3D[];
  particles?: THREE.Points;
  particleDriftY?: number;
  waterMesh?: THREE.Mesh;
  extraWaterMeshes?: THREE.Mesh[];
  waterUniforms?: { uTime: { value: number } };
  crtScreens: THREE.Mesh[];
  crtScreenMat?: THREE.MeshBasicMaterial;
  projectionScreenMat?: THREE.MeshBasicMaterial;
  projectorSpot?: THREE.SpotLight;
  projectorBounceLight?: THREE.PointLight;
  projectorBeamMesh?: THREE.Mesh;
  vaultAnteDoor?: SwingingDoor;
  soundButtonBeaconLight?: THREE.PointLight;
  soundButtonCapMat?: THREE.MeshBasicMaterial;
  secretSewerDoor?: SwingingDoor;
  sewerEmergencyLight?: THREE.PointLight;
  escapeGateCollider?: AabbCollider;
  escapePortalMesh?: THREE.Object3D;
  pierGateCollider?: AabbCollider;
  pierGateGroup?: THREE.Group;
  pierGateTargetX?: number;
  gateLeftPivot?: THREE.Group;
  gateRightPivot?: THREE.Group;
  gateTargetAngle?: number;
  gateCurrentAngle?: number;
  cryptReliquaryLid?: THREE.Object3D;
  cryptLidOpen?: boolean;
  escapeBoatGroup?: THREE.Group;
  arrivalBoatGroup?: THREE.Group;
  boilerValves?: Array<{ id: string; mesh: THREE.Object3D; currentRotX: number; targetRotX: number }>;
  obsHandSilhouette?: THREE.Group;
  fogDensity: number;
  ambientIntensity: number;
  dispose: () => void;
}

export interface ZoneRuntimeState {
  collectedTapes: Set<string>;
  collectedNotes: Set<string>;
  inventoryItems: Set<string>;
  unlockedDoors: Set<string>;
  solvedPuzzles: Set<string>;
  activeLightSwitches?: Set<string>;
  valveProgress: number;
  escapeActive: boolean;
  cctvActivated?: boolean;
  soundOverloadDone?: boolean;
  graveyardEscapeActive?: boolean;
}

export function buildStalkerEntity(): THREE.Group {
  const group = new THREE.Group();
  const darkCoat = new THREE.MeshStandardMaterial({
    color: 0x161616,
    roughness: 0.9,
    metalness: 0.05,
  });
  const paleSkin = new THREE.MeshStandardMaterial({
    color: 0x9b9b9b,
    roughness: 0.75,
    metalness: 0.02,
  });
  const voidBlack = new THREE.MeshBasicMaterial({ color: 0x020202 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.29, 0.36, 8), darkCoat);
  pelvis.position.y = 1.02;
  group.add(pelvis);

  const createCoatLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.12, 1.04, 0);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.02, 7), darkCoat);
    legMesh.position.y = -0.51;
    const footMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.24), darkCoat);
    footMesh.position.set(0, -0.99, 0.05);
    legPivot.add(legMesh, footMesh);
    return legPivot;
  };
  const leftLeg = createCoatLeg(-1);
  const rightLeg = createCoatLeg(1);
  group.add(leftLeg, rightLeg);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.12, 0);
  group.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.85, 8), darkCoat);
  torso.position.y = 0.36;
  torsoGroup.add(torso);

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.24), darkCoat);
  shoulders.position.y = 0.76;
  torsoGroup.add(shoulders);

  const createArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.36, 0.74, 0.03);
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.65, 6), darkCoat);
    upperArm.position.set(0, -0.32, 0);
    upperArm.rotation.z = side * 0.06;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.62, 6), paleSkin);
    forearm.position.set(side * 0.05, -0.88, 0.09);
    forearm.rotation.x = -0.22;
    armPivot.add(upperArm, forearm);
    return armPivot;
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoGroup.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.04);
  headGroup.rotation.z = 0.19;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 6), paleSkin);
  neck.position.y = 0.06;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), paleSkin);
  skull.scale.set(0.86, 1.24, 0.96);
  skull.position.y = 0.24;
  headGroup.add(skull);

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), voidBlack);
    socket.position.set(side * 0.055, 0.26, 0.125);
    headGroup.add(socket);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 4, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(side * 0.055, 0.26, 0.155);
    headGroup.add(glint);
  }

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.08), voidBlack);
  jaw.position.set(0, 0.14, 0.11);
  headGroup.add(jaw);

  torsoGroup.add(headGroup);
  group.userData.torsoGroup = torsoGroup;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.headGroup = headGroup;
  return group;
}

export function buildMutantEntity(): THREE.Group {
  const group = new THREE.Group();
  const darkFlesh = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.78,
    metalness: 0.08,
  });
  const paleScarSkin = new THREE.MeshStandardMaterial({
    color: 0xafafaf,
    roughness: 0.62,
    metalness: 0.05,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd9d9d9,
    roughness: 0.52,
    metalness: 0.04,
  });
  const voidBlack = new THREE.MeshBasicMaterial({ color: 0x020202 });
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0, 0);
  group.add(bodyPivot);

  // Hunched lower pelvis + articulated crouched hind legs
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.set(0, 0.48, -0.16);
  bodyPivot.add(pelvisGroup);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.48, 8), darkFlesh);
  pelvis.position.set(0, -0.02, -0.02);
  pelvis.rotation.x = 0.55;
  pelvisGroup.add(pelvis);

  const createHindLeg = (side: -1 | 1): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.24, 0, -0.02);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.36, 6), paleScarSkin);
    thigh.position.set(0, -0.15, -0.08);
    thigh.rotation.x = -0.52;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.34, 6), darkFlesh);
    shin.position.set(0, -0.34, -0.06);
    shin.rotation.x = 0.36;
    const clawFoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.22), boneMat);
    clawFoot.position.set(0, -0.46, 0.04);
    legPivot.add(thigh, shin, clawFoot);
    return legPivot;
  };
  const leftLeg = createHindLeg(-1);
  const rightLeg = createHindLeg(1);
  pelvisGroup.add(leftLeg, rightLeg);

  // Ribbed hunched torso leaning sharply forward
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.76, 0.04);
  torsoGroup.rotation.x = 0.62;
  bodyPivot.add(torsoGroup);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.2, 0.78, 8), darkFlesh);
  chest.position.y = 0.25;
  torsoGroup.add(chest);

  // Exposed spinal ridges / ribs
  for (let r = 0; r < 4; r++) {
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.28), boneMat);
    ridge.position.set(0, 0.05 + r * 0.14, -0.08);
    torsoGroup.add(ridge);
  }

  // Articulated elongated clawed arms
  const createArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.34, 0.52, 0.06);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.58, 6), paleScarSkin);
    upper.position.y = -0.26;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.032, 0.62, 6), paleScarSkin);
    fore.position.set(0, -0.76, 0.14);
    fore.rotation.x = -0.45;
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 5), boneMat);
    claw.position.set(0, -1.06, 0.28);
    claw.rotation.x = Math.PI * 0.75;
    armPivot.add(upper, fore, claw);
    return armPivot;
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  torsoGroup.add(leftArm, rightArm);

  // Distorted scarred skull & wide unhinged jaw
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.16);
  headGroup.rotation.x = -0.48;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), paleScarSkin);
  skull.scale.set(0.92, 1.25, 1.05);
  skull.position.y = 0.12;
  headGroup.add(skull);

  for (const side of [-1, 1]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), voidBlack);
    socket.position.set(side * 0.065, 0.15, 0.145);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 5, 5), eyeGlintMat);
    glint.position.set(side * 0.065, 0.15, 0.18);
    headGroup.add(socket, glint);
  }

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.1), voidBlack);
  jaw.position.set(0, -0.02, 0.13);
  headGroup.add(jaw);

  torsoGroup.add(headGroup);

  group.userData.bodyPivot = bodyPivot;
  group.userData.pelvisGroup = pelvisGroup;
  group.userData.leftLeg = leftLeg;
  group.userData.rightLeg = rightLeg;
  group.userData.torsoGroup = torsoGroup;
  group.userData.headGroup = headGroup;
  group.userData.leftArm = leftArm;
  group.userData.rightArm = rightArm;
  // Towering ~2.8m silhouette — noticeably larger than human size
  group.scale.setScalar(1.68);
  return group;
}

export function buildZoneWorld(
  zoneId: ZoneId,
  textures: ProceduralTextureSet,
  state: ZoneRuntimeState,
  isSoftwareGl: boolean
): BuiltZone {
  const root = new THREE.Group();
  const colliders: AabbCollider[] = [];
  const interactables: WorldInteractable[] = [];
  const swingingDoors: SwingingDoor[] = [];
  const lockers: HidingLocker[] = [];
  const nvMarks: THREE.Mesh[] = [];
  const flickerLights: FlickerLight[] = [];
  const lightSwitches: LightSwitch[] = [];
  const displaceableProps: THREE.Object3D[] = [];
  const crtScreens: THREE.Mesh[] = [];
  let crtScreenMat: THREE.MeshBasicMaterial | undefined;
  let projectionScreenMat: THREE.MeshBasicMaterial | undefined;
  let projectorSpot: THREE.SpotLight | undefined;
  let projectorBounceLight: THREE.PointLight | undefined;
  let projectorBeamMesh: THREE.Mesh | undefined;
  let vaultAnteDoor: SwingingDoor | undefined;
  let soundButtonBeaconLight: THREE.PointLight | undefined;
  let soundButtonCapMat: THREE.MeshBasicMaterial | undefined;
  let secretSewerDoor: SwingingDoor | undefined;
  let sewerEmergencyLight: THREE.PointLight | undefined;
  let pierGateCollider: AabbCollider | undefined;
  let pierGateGroup: THREE.Group | undefined;
  let escapeBoatGroup: THREE.Group | undefined;
  const surfaceZones: BuiltZone['surfaceZones'] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared monochrome PBR materials
  const matPlaster = track(
    new THREE.MeshStandardMaterial({ map: textures.plasterWall, roughness: 0.92, metalness: 0.02 })
  );
  const matTileWall = track(
    new THREE.MeshStandardMaterial({ map: textures.hydroTile, roughness: 0.42, metalness: 0.08 })
  );
  const matLinoleum = track(
    new THREE.MeshStandardMaterial({ map: textures.linoleumFloor, roughness: 0.52, metalness: 0.05 })
  );
  const matConcrete = track(
    new THREE.MeshStandardMaterial({ map: textures.concreteFloor, roughness: 0.88, metalness: 0.04 })
  );
  const matMetal = track(
    new THREE.MeshStandardMaterial({ map: textures.rustedMetal, roughness: 0.62, metalness: 0.34 })
  );
  const matDarkMetal = track(
    new THREE.MeshStandardMaterial({ color: 0x3b3b3b, roughness: 0.56, metalness: 0.38 })
  );
  const matWood = track(
    new THREE.MeshStandardMaterial({ map: textures.darkWood, roughness: 0.82, metalness: 0.04 })
  );
  const matGravel = track(
    new THREE.MeshStandardMaterial({ map: textures.gravelGround, roughness: 0.96, metalness: 0.0 })
  );
  const matCeiling = track(
    new THREE.MeshStandardMaterial({ color: 0x525252, roughness: 0.94, metalness: 0.02 })
  );
  const matPaper = track(
    new THREE.MeshStandardMaterial({ map: textures.paperSheet, roughness: 0.85, metalness: 0.0 })
  );
  const matTapeShell = track(
    new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.55, metalness: 0.15 })
  );
  const matTapeLabel = track(
    new THREE.MeshStandardMaterial({ color: 0xd8d8d8, roughness: 0.75, metalness: 0.02 })
  );
  const matBulbOn = track(new THREE.MeshBasicMaterial({ color: 0xf4f4f4 }));

  const addWall = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    height = 3.6,
    mat: THREE.Material = matPlaster,
    addCollider = true,
    colliderId?: string
  ): THREE.Mesh => {
    const w = Math.max(0.18, Math.abs(x2 - x1));
    const d = Math.max(0.18, Math.abs(z2 - z1));
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const geo = track(new THREE.BoxGeometry(w, height, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, height / 2, cz);
    mesh.receiveShadow = !isSoftwareGl;
    mesh.castShadow = !isSoftwareGl;
    root.add(mesh);
    if (addCollider) {
      colliders.push({
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minZ: cz - d / 2,
        maxZ: cz + d / 2,
        id: colliderId,
        active: true,
      });
    }
    return mesh;
  };

  const addDoorLintel = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    doorTop = 2.65,
    ceilY = 3.6,
    mat: THREE.Material = matPlaster
  ) => {
    const h = Math.max(0.2, ceilY - doorTop);
    const w = Math.max(0.2, Math.abs(x2 - x1));
    const d = Math.max(0.2, Math.abs(z2 - z1));
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set((x1 + x2) / 2, doorTop + h / 2, (z1 + z2) / 2);
    root.add(mesh);
  };

  const addFloorCeiling = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    floorMat: THREE.Material,
    hasCeiling = true,
    ceilingY = 3.6,
    floorY = 0
  ) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;

    const floorGeo = track(new THREE.PlaneGeometry(w, d));
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, floorY, cz);
    floor.receiveShadow = !isSoftwareGl;
    root.add(floor);

    if (hasCeiling) {
      const ceil = new THREE.Mesh(floorGeo, matCeiling);
      ceil.rotation.x = Math.PI / 2;
      ceil.position.set(cx, ceilingY, cz);
      root.add(ceil);
    }
  };

  const addFlickerLight = (
    x: number,
    y: number,
    z: number,
    intensity: number,
    distance: number,
    speed = 3.5,
    withFixture = true,
    options?: {
      circuitId?: string;
      initialOn?: boolean;
      caged?: boolean;
      color?: number;
      steady?: boolean;
      decay?: number;
      roomBounds?: RoomLightBounds[];
    }
  ) => {
    const initialOn = options?.initialOn ?? true;
    const light = new THREE.PointLight(
      options?.color ?? 0xffffff,
      initialOn ? intensity : 0,
      distance,
      options?.decay ?? 1.8
    );
    light.position.set(x, y, z);
    root.add(light);

    let bulbMesh: THREE.Mesh | undefined;
    if (withFixture) {
      const fixture = new THREE.Group();
      fixture.position.set(x, y + 0.14, z);
      const bulbMat = track(
        new THREE.MeshBasicMaterial({ color: initialOn ? 0xf4f4f4 : 0x161616 })
      );
      if (options?.caged) {
        const stem = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6)),
          matDarkMetal
        );
        stem.position.y = 0.08;
        const hood = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.18, 0.28, 0.1, 10)),
          matDarkMetal
        );
        hood.position.y = -0.02;
        bulbMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 8)), bulbMat);
        bulbMesh.position.y = -0.1;
        const cage = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.17, 0.14, 0.22, 8, 1, true)),
          track(new THREE.MeshBasicMaterial({ color: 0x3f3f3f, wireframe: true }))
        );
        cage.position.y = -0.12;
        fixture.add(stem, hood, bulbMesh, cage);
      } else {
        const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.08, 0.2)), matDarkMetal);
        bulbMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.04, 0.08)), bulbMat);
        bulbMesh.position.y = -0.05;
        fixture.add(housing, bulbMesh);
      }
      root.add(fixture);
    }

    flickerLights.push({
      light,
      bulbMesh,
      baseIntensity: intensity,
      speed,
      phase: Math.random() * Math.PI * 2,
      active: initialOn,
      circuitId: options?.circuitId,
      steady: options?.steady,
      roomBounds: options?.roomBounds,
    });
  };

  const addWallLightSwitch = (
    id: string,
    circuitId: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    requiresBreakerId?: string
  ): boolean => {
    const breakerReady = !requiresBreakerId || state.solvedPuzzles.has(requiresBreakerId);
    const isOn = Boolean(state.activeLightSwitches?.has(circuitId)) && breakerReady;

    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const conduit = new THREE.Mesh(track(new THREE.BoxGeometry(0.032, 2.25, 0.032)), matDarkMetal);
    conduit.position.set(0, 1.22, -0.01);

    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.3, 0.06)), matDarkMetal);
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.22, 0.02)), matMetal);
    trim.position.z = 0.035;

    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0, 0.05);
    leverPivot.rotation.x = isOn ? 0.55 : -0.55;

    const lever = new THREE.Mesh(track(new THREE.BoxGeometry(0.038, 0.085, 0.06)), matTapeLabel);
    lever.position.z = 0.028;
    leverPivot.add(lever);

    const indicatorMat = track(
      new THREE.MeshBasicMaterial({ color: isOn ? 0xf2f2f2 : 0x2e2e2e })
    );
    const indicator = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.024, 0.02)), indicatorMat);
    indicator.position.set(0, 0.085, 0.048);

    g.add(conduit, plate, trim, leverPivot, indicator);
    root.add(g);

    const subLabel = !breakerReady
      ? 'No Power — Fix St. Jude Ward Breaker Box'
      : isOn
        ? 'Turn Lights OFF'
        : 'Turn Lights ON';

    const interactable = registerInteractable(
      id,
      'light_switch',
      label,
      g,
      new THREE.Vector3(x, y, z),
      [0.58, 0.72, 0.58],
      subLabel,
      circuitId
    );

    lightSwitches.push({
      id,
      circuitId,
      leverPivot,
      indicatorMat,
      isOn,
      requiresBreakerId,
      interactable,
      worldPos: new THREE.Vector3(x, y, z),
    });

    return isOn;
  };

  const addNvMark = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    lines: string[],
    w = 1.6,
    h = 0.8
  ) => {
    const tex = track(createNightVisionWallMark(lines));
    const mat = track(
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const mesh = new THREE.Mesh(track(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.visible = false;
    root.add(mesh);
    nvMarks.push(mesh);
  };

  const registerInteractable = (
    id: string,
    kind: InteractableKind,
    label: string,
    mesh: THREE.Object3D,
    hitPos: THREE.Vector3,
    hitSize: [number, number, number],
    subLabel?: string,
    targetId?: string
  ): WorldInteractable => {
    const hitGeo = track(new THREE.BoxGeometry(...hitSize));
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitBox = new THREE.Mesh(hitGeo, hitMat);
    hitBox.position.copy(hitPos);
    hitBox.layers.enable(1);
    root.add(hitBox);

    const item: WorldInteractable = {
      id,
      kind,
      label,
      subLabel,
      targetId,
      mesh,
      hitBox,
      collected: false,
    };
    hitBox.userData.interactable = item;
    interactables.push(item);
    return item;
  };

  // Physical hinged swinging door (anchors pivot at edge so door rotates realistically)
  const addSwingingDoor = (
    id: string,
    cx: number,
    cz: number,
    width: number,
    axis: 'x' | 'z',
    label: string,
    options?: {
      locked?: boolean;
      requiredItem?: string;
      mat?: THREE.Material;
      startOpen?: boolean;
      hasViewport?: boolean;
      barred?: boolean;
      ceilY?: number;
    }
  ) => {
    const locked = Boolean(options?.locked && !state.unlockedDoors.has(id));
    const startOpen = Boolean(options?.startOpen && !locked);
    const mat = options?.mat ?? matWood;
    // Note: panel extends along +X from pivot. At angle=0, -PI/2 maps +X to +Z so it spans [cz-w/2, cz+w/2].
    const baseRotY = axis === 'x' ? 0 : -Math.PI / 2;

    if (axis === 'x') {
      addDoorLintel(cx - width / 2, cz, cx + width / 2, cz, 2.62, options?.ceilY ?? 3.6);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 2.64, 0.22)), matDarkMetal);
        jamb.position.set(cx + side * (width / 2 - 0.04), 1.32, cz);
        root.add(jamb);
      }
    } else {
      addDoorLintel(cx, cz - width / 2, cx, cz + width / 2, 2.62, options?.ceilY ?? 3.6);
      for (const side of [-1, 1]) {
        const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.64, 0.1)), matDarkMetal);
        jamb.position.set(cx, 1.32, cz + side * (width / 2 - 0.04));
        root.add(jamb);
      }
    }

    const pivot = new THREE.Group();
    if (axis === 'x') {
      pivot.position.set(cx - width / 2, 0, cz);
    } else {
      pivot.position.set(cx, 0, cz - width / 2);
    }
    const initAngle = startOpen ? 1.48 : 0;
    pivot.rotation.y = baseRotY + initAngle;

    if (options?.barred) {
      // Open steel-barred prison cell gate (allows seeing & shining lamp light straight through)
      const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.1, 0.09)), matDarkMetal);
      topBar.position.set(width / 2, 2.53, 0);
      const midBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.07, 0.08)), matDarkMetal);
      midBar.position.set(width / 2, 1.24, 0);
      const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.14, 0.09)), matDarkMetal);
      botBar.position.set(width / 2, 0.09, 0);
      const hingeStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.56, 0.09)), matDarkMetal);
      hingeStile.position.set(0.05, 1.28, 0);
      const latchStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.56, 0.09)), matDarkMetal);
      latchStile.position.set(width - 0.07, 1.28, 0);
      const lockPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.28, 0.13)), matMetal);
      lockPlate.position.set(width - 0.14, 1.18, 0);
      pivot.add(topBar, midBar, botBar, hingeStile, latchStile, lockPlate);

      const barCount = Math.max(4, Math.floor((width - 0.25) / 0.22));
      for (let i = 1; i <= barCount; i++) {
        const bx = 0.08 + (i / (barCount + 1)) * (width - 0.18);
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 2.48, 6)), matMetal);
        bar.position.set(bx, 1.29, 0);
        pivot.add(bar);
      }
    } else {
      // Solid door panel offset from hinge by +width/2 along local X
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.06, 2.58, 0.1)), mat);
      panel.position.set(width / 2, 1.29, 0);
      const handleF = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.04, 0.2)), matTapeLabel);
      handleF.position.set(width - 0.22, 1.12, 0);
      const trimTop = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.04, 0.08, 0.12)), matDarkMetal);
      trimTop.position.set(width / 2, 2.54, 0);
      const kickPlate = new THREE.Mesh(track(new THREE.BoxGeometry(width - 0.12, 0.34, 0.115)), matDarkMetal);
      kickPlate.position.set(width / 2, 0.19, 0);
      pivot.add(panel, handleF, trimTop, kickPlate);

      if (options?.hasViewport) {
        const slit = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.48, 0.125)), matDarkMetal);
        slit.position.set(width / 2, 1.68, 0);
        pivot.add(slit);
      }
    }

    root.add(pivot);

    const collider: AabbCollider =
      axis === 'x'
        ? {
            minX: cx - width / 2,
            maxX: cx + width / 2,
            minZ: cz - 0.14,
            maxZ: cz + 0.14,
            id,
            active: !startOpen,
          }
        : {
            minX: cx - 0.14,
            maxX: cx + 0.14,
            minZ: cz - width / 2,
            maxZ: cz + width / 2,
            id,
            active: !startOpen,
          };
    colliders.push(collider);

    const hitBoxSize: [number, number, number] =
      axis === 'x' ? [width * 0.9, 2.4, 0.65] : [0.65, 2.4, width * 0.9];

    const sub = locked
      ? options?.requiredItem === 'item_brass_key'
        ? state.inventoryItems.has('item_brass_key')
          ? 'Unlock with Brass Wing Key'
          : 'Locked (Requires Brass Key)'
        : 'Locked'
      : startOpen
        ? 'Close Door'
        : 'Open Door';

    const interactable = registerInteractable(
      id,
      'swing_door',
      locked ? `${label} [Locked]` : label,
      pivot,
      new THREE.Vector3(cx, 1.3, cz),
      hitBoxSize,
      sub,
      id
    );

    swingingDoors.push({
      id,
      pivot,
      baseRotY,
      currentAngle: initAngle,
      targetAngle: initAngle,
      isOpen: startOpen,
      locked,
      requiredItem: options?.requiredItem,
      collider,
      interactable,
      worldPos: new THREE.Vector3(cx, 1.3, cz),
    });
  };

  // Interactive Steel Hiding Locker (composite 6-part prop)
  const addHidingLocker = (id: string, x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const backPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.18, 0.06)), matDarkMetal);
    backPanel.position.set(0, 1.09, -0.39);
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideL.position.set(-0.43, 1.09, 0);
    const sideR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideR.position.set(0.43, 1.09, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 0.84)), matDarkMetal);
    topCap.position.set(0, 2.14, 0);

    // Hinged slatted locker door
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.42, 0, 0.4);
    const doorFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 2.1, 0.05)), matMetal);
    doorFace.position.set(0.42, 1.05, 0);
    const louvers = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.32, 0.07)), matDarkMetal);
    louvers.position.set(0.42, 1.62, 0);
    const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 0.08)), matTapeLabel);
    handle.position.set(0.74, 1.12, 0.03);
    doorPivot.add(doorFace, louvers, handle);

    g.add(backPanel, sideL, sideR, topCap, doorPivot);
    root.add(g);

    const collider: AabbCollider = {
      minX: x - 0.5,
      maxX: x + 0.5,
      minZ: z - 0.5,
      maxZ: z + 0.5,
      id: `col_${id}`,
      active: true,
    };
    colliders.push(collider);

    const forward = new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));
    const insidePos = new THREE.Vector3(x, 1.62, z);
    const outsidePos = new THREE.Vector3(
      x + forward.x * 1.15,
      1.65,
      z + forward.z * 1.15
    );
    const lookYaw = Math.atan2(-forward.x, -forward.z);

    const interactable = registerInteractable(
      id,
      'locker',
      'Hide in Steel Locker',
      g,
      new THREE.Vector3(x + forward.x * 0.25, 1.2, z + forward.z * 0.25),
      [1.0, 2.1, 1.0],
      'Calms panic & breaks line of sight',
      id
    );

    lockers.push({
      id,
      doorPivot,
      doorCurrentAngle: 0,
      doorTargetAngle: 0,
      insidePos,
      outsidePos,
      lookYaw,
      collider,
      interactable,
    });
  };

  // Propped-open steel storage locker with shelf (non-occluding front so items inside remain cleanly inspectable)
  const addOpenStorageLocker = (x: number, z: number, rotY: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const backPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 2.18, 0.06)), matDarkMetal);
    backPanel.position.set(0, 1.09, -0.39);
    const sideL = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideL.position.set(-0.43, 1.09, 0);
    const sideR = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.18, 0.82)), matMetal);
    sideR.position.set(0.43, 1.09, 0);
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.08, 0.84)), matDarkMetal);
    topCap.position.set(0, 2.14, 0);
    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.04, 0.74)), matDarkMetal);
    shelf.position.set(0, 0.92, -0.02);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.42, 0, 0.4);
    doorPivot.rotation.y = -2.05;
    const doorFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 2.1, 0.05)), matMetal);
    doorFace.position.set(0.42, 1.05, 0);
    const louvers = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.32, 0.07)), matDarkMetal);
    louvers.position.set(0.42, 1.62, 0);
    doorPivot.add(doorFace, louvers);

    g.add(backPanel, sideL, sideR, topCap, shelf, doorPivot);
    root.add(g);

    const halfW = Math.abs(Math.cos(rotY)) * 0.46 + Math.abs(Math.sin(rotY)) * 0.42;
    const halfD = Math.abs(Math.sin(rotY)) * 0.46 + Math.abs(Math.cos(rotY)) * 0.42;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  // Extra dense institutional props
  const addMedicalCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.85, 0.45)), matDarkMetal);
    body.position.y = 0.925;
    const glass = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.85, 0.04)), matPlaster);
    glass.position.set(0, 1.32, 0.22);
    const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.94, 0.55, 0.04)), matMetal);
    drawer.position.set(0, 0.42, 0.22);
    g.add(body, glass, drawer);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.56 + Math.abs(Math.sin(rotY)) * 0.25;
    const halfD = Math.abs(Math.sin(rotY)) * 0.56 + Math.abs(Math.cos(rotY)) * 0.25;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addIvStand = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6)), matDarkMetal);
    base.position.y = 0.03;
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 1.95, 6)), matMetal);
    pole.position.y = 1.0;
    const bag = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.22, 0.06)), matPaper);
    bag.position.set(0.12, 1.72, 0);
    g.add(base, pole, bag);
    root.add(g);
  };

  const addRadiator = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    for (let i = -3; i <= 3; i++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.68, 0.18)), matMetal);
      fin.position.set(i * 0.14, 0.38, 0);
      g.add(fin);
    }
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6)), matDarkMetal);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.62;
    g.add(bar);
    root.add(g);
  };

  const addHangingChain = (x: number, yTop: number, z: number, len = 1.6) => {
    const g = new THREE.Group();
    g.position.set(x, yTop, z);
    const links = Math.max(4, Math.floor(len / 0.18));
    for (let i = 0; i < links; i++) {
      const link = new THREE.Mesh(track(new THREE.TorusGeometry(0.045, 0.014, 5, 8)), matDarkMetal);
      link.position.y = -i * 0.16 - 0.08;
      link.rotation.y = (i % 2) * (Math.PI / 2);
      g.add(link);
    }
    root.add(g);
  };

  const addFilingCabinet = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 1.48, 0.62)), matMetal);
    body.position.y = 0.74;
    g.add(body);
    for (let d = 0; d < 4; d++) {
      const drawer = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.03)), matDarkMetal);
      drawer.position.set(0, 0.25 + d * 0.33, 0.315);
      const pull = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.03, 0.03)), matTapeLabel);
      pull.position.set(0, 0.25 + d * 0.33, 0.335);
      g.add(drawer, pull);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.3 + Math.abs(Math.sin(rotY)) * 0.33;
    const halfD = Math.abs(Math.sin(rotY)) * 0.3 + Math.abs(Math.cos(rotY)) * 0.33;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addSupplyCrates = (x: number, z: number, rotY = 0, stacked = false) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.66, 0.78)), matWood);
    base.position.y = 0.33;
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.08, 0.82)), matDarkMetal);
    trim.position.y = 0.62;
    g.add(base, trim);
    if (stacked) {
      const topBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.48, 0.54)), matWood);
      topBox.position.set(0.05, 0.9, -0.04);
      topBox.rotation.y = 0.24;
      g.add(topBox);
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.45 + Math.abs(Math.sin(rotY)) * 0.42;
    const halfD = Math.abs(Math.sin(rotY)) * 0.45 + Math.abs(Math.cos(rotY)) * 0.42;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addGurney = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.78, 0.08, 1.92)), matMetal);
    deck.position.y = 0.72;
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.1, 1.84)), matPlaster);
    pad.position.y = 0.8;
    const railL = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.24, 1.3)), matDarkMetal);
    railL.position.set(-0.39, 0.9, 0);
    const railR = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.24, 1.3)), matDarkMetal);
    railR.position.set(0.39, 0.9, 0);
    g.add(deck, pad, railL, railR);
    for (const sx of [-0.32, 0.32]) {
      for (const sz of [-0.82, 0.82]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 6)), matDarkMetal);
        leg.position.set(sx, 0.36, sz);
        g.add(leg);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.42 + Math.abs(Math.sin(rotY)) * 0.98;
    const halfD = Math.abs(Math.sin(rotY)) * 0.42 + Math.abs(Math.cos(rotY)) * 0.98;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addOverturnedChair = (x: number, z: number, rotY = 0, tipped = false) => {
    const g = new THREE.Group();
    g.position.set(x, tipped ? 0.24 : 0, z);
    g.rotation.y = rotY;
    if (tipped) {
      g.rotation.z = Math.PI / 2 - 0.14;
    }
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.05, 0.44)), matWood);
    seat.position.y = 0.45;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.05)), matWood);
    back.position.set(0, 0.72, -0.2);
    g.add(seat, back);
    for (const lx of [-0.19, 0.19]) {
      for (const lz of [-0.18, 0.18]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6)), matDarkMetal);
        leg.position.set(lx, 0.22, lz);
        g.add(leg);
      }
    }
    root.add(g);
    displaceableProps.push(g);
  };

  const addWallClipboardRack = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.78, 0.04)), matWood);
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.85, 0.03)), matDarkMetal);
    frame.position.z = -0.01;
    const sheet1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.015)), matPaper);
    sheet1.position.set(-0.28, 0.08, 0.025);
    sheet1.rotation.z = 0.08;
    const sheet2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.015)), matPaper);
    sheet2.position.set(0.18, -0.04, 0.025);
    sheet2.rotation.z = -0.11;
    g.add(frame, board, sheet1, sheet2);
    root.add(g);
  };

  const addCeilingConduit = (x1: number, z1: number, x2: number, z2: number, y = 3.28) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.055, len, 7)), matDarkMetal);
    pipe.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    pipe.rotation.x = Math.PI / 2;
    pipe.rotation.z = -Math.atan2(dx, dz);
    root.add(pipe);
  };

  const addPrisonBarsSection = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    ceilY = 3.5
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) return;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const rotY = Math.atan2(dz, dx);

    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    g.rotation.y = -rotY;

    // Low concrete sill + top transom header so bars remain open from y=0.52 to y=2.62
    const sill = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.52, 0.22)), matConcrete);
    sill.position.y = 0.26;
    const topWall = new THREE.Mesh(track(new THREE.BoxGeometry(len, Math.max(0.2, ceilY - 2.62), 0.22)), matConcrete);
    topWall.position.y = 2.62 + Math.max(0.2, ceilY - 2.62) / 2;
    const railLow = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.08, 0.12)), matDarkMetal);
    railLow.position.y = 0.56;
    const railMid = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.1)), matDarkMetal);
    railMid.position.y = 1.56;
    const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.08, 0.12)), matDarkMetal);
    railTop.position.y = 2.58;
    g.add(sill, topWall, railLow, railMid, railTop);

    const barCount = Math.max(2, Math.floor(len / 0.25));
    for (let i = 0; i <= barCount; i++) {
      const bx = -len / 2 + (i / barCount) * len;
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.04, 6)), matMetal);
      bar.position.set(bx, 1.57, 0);
      g.add(bar);
    }
    root.add(g);

    const isMostlyX = Math.abs(dx) >= Math.abs(dz);
    colliders.push({
      minX: isMostlyX ? Math.min(x1, x2) : cx - 0.12,
      maxX: isMostlyX ? Math.max(x1, x2) : cx + 0.12,
      minZ: isMostlyX ? cz - 0.12 : Math.min(z1, z2),
      maxZ: isMostlyX ? cz + 0.12 : Math.max(z1, z2),
      active: true,
    });
  };

  const addPrisonBunk = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const lowerFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.07, 1.96)), matDarkMetal);
    lowerFrame.position.y = 0.44;
    const lowerMatt = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.11, 1.88)), matPlaster);
    lowerMatt.position.y = 0.52;
    const upperFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.07, 1.96)), matDarkMetal);
    upperFrame.position.y = 1.48;
    const upperMatt = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.1, 1.88)), matPlaster);
    upperMatt.position.y = 1.56;
    g.add(lowerFrame, lowerMatt, upperFrame, upperMatt);
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.94, 0.94]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 6)), matDarkMetal);
        post.position.set(sx, 0.825, sz);
        g.add(post);
      }
    }
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.0;
    const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.0;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
  };

  const addPrisonToiletSink = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const ped = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.42, 0.56)), matMetal);
    ped.position.set(0, 0.21, 0.08);
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.14, 0.08, 10)), matDarkMetal);
    bowl.position.set(0, 0.43, 0.14);
    const sinkBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.54, 0.3)), matMetal);
    sinkBack.position.set(0, 0.68, -0.14);
    const basin = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.06, 0.22)), matDarkMetal);
    basin.position.set(0, 0.96, -0.1);
    g.add(ped, bowl, sinkBack, basin);
    root.add(g);
    colliders.push({ minX: x - 0.34, maxX: x + 0.34, minZ: z - 0.34, maxZ: z + 0.34, active: true });
  };

  const addWallShackles = (x: number, y: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.14, 0.04)), matDarkMetal);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.055, 0.015, 6, 10)), matMetal);
    ring.position.z = 0.03;
    g.add(plate, ring);
    for (const sx of [-0.09, 0.09]) {
      for (let i = 0; i < 4; i++) {
        const link = new THREE.Mesh(track(new THREE.TorusGeometry(0.03, 0.01, 5, 8)), matDarkMetal);
        link.position.set(sx, -0.1 - i * 0.1, 0.04);
        link.rotation.y = (i % 2) * (Math.PI / 2);
        g.add(link);
      }
      const cuff = new THREE.Mesh(track(new THREE.TorusGeometry(0.052, 0.014, 5, 10)), matMetal);
      cuff.position.set(sx, -0.52, 0.05);
      cuff.rotation.x = Math.PI / 2;
      g.add(cuff);
    }
    root.add(g);
  };

  const addAtmosphericParticles = (
    count: number,
    spreadX: number,
    spreadZ: number,
    minY: number,
    maxY: number,
    size: number,
    opacity: number
  ): THREE.Points => {
    const geo = track(new THREE.BufferGeometry());
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spreadX;
      pos[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = track(
      new THREE.PointsMaterial({
        color: 0xd8d8d8,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
      })
    );
    const pts = new THREE.Points(geo, mat);
    root.add(pts);
    return pts;
  };

  // Standard collectible builders
  const addVhsTapeProp = (tapeId: string, label: string, x: number, y: number, z: number, rotY = 0) => {
    if (state.collectedTapes.has(tapeId)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.036, 0.14)), matTapeShell);
    body.position.y = 0.018;
    const spineLabel = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.004, 0.08)), matTapeLabel);
    spineLabel.position.set(0, 0.037, 0);
    const reelL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.039, 10)), matTapeLabel);
    reelL.position.set(-0.055, 0.018, 0.015);
    const reelR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.039, 10)), matTapeLabel);
    reelR.position.set(0.055, 0.018, 0.015);
    g.add(body, spineLabel, reelL, reelR);
    root.add(g);

    registerInteractable(
      tapeId,
      'tape',
      `Take ${label}`,
      g,
      new THREE.Vector3(x, y + 0.05, z),
      [0.48, 0.38, 0.48],
      'VHS Cassette',
      tapeId
    );
  };

  const addNoteProp = (noteId: string, label: string, x: number, y: number, z: number, rotY = 0) => {
    if (state.collectedNotes.has(noteId)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const page1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.006, 0.31)), matPaper);
    page1.position.y = 0.003;
    const page2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.006, 0.29)), matPaper);
    page2.position.set(0.02, 0.008, -0.01);
    page2.rotation.y = 0.18;
    g.add(page1, page2);
    root.add(g);

    registerInteractable(
      noteId,
      'note',
      `Read ${label}`,
      g,
      new THREE.Vector3(x, y + 0.05, z),
      [0.48, 0.38, 0.48],
      'Clinical Record',
      noteId
    );
  };

  const addBatteryProp = (id: string, x: number, y: number, z: number) => {
    if (state.inventoryItems.has(id)) return;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const pack = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.09, 0.08)), matDarkMetal);
    pack.position.y = 0.045;
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.02, 0.06)), matTapeLabel);
    cap.position.y = 0.095;
    const termA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matMetal);
    termA.position.set(-0.03, 0.11, 0);
    const termB = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 8)), matMetal);
    termB.position.set(0.03, 0.11, 0);
    g.add(pack, cap, termA, termB);
    root.add(g);

    registerInteractable(
      id,
      'battery',
      'Collect NiCd Battery Cell',
      g,
      new THREE.Vector3(x, y + 0.08, z),
      [0.42, 0.42, 0.42],
      'Camcorder Power +1 Cell',
      id
    );
  };

  const addDesk = (x: number, z: number, rotY = 0, addCol = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const top = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.08, 0.85)), matWood);
    top.position.y = 0.78;
    const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legL.position.set(-0.62, 0.37, 0);
    const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.74, 0.78)), matDarkMetal);
    legR.position.set(0.62, 0.37, 0);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 10)), matMetal);
    lampBase.position.set(-0.55, 0.84, -0.18);
    const lampNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.35, 6)), matMetal);
    lampNeck.position.set(-0.55, 1.0, -0.18);
    g.add(top, legL, legR, lampBase, lampNeck);
    root.add(g);
    if (addCol) {
      const halfW = Math.abs(Math.cos(rotY)) * 0.9 + Math.abs(Math.sin(rotY)) * 0.45;
      const halfD = Math.abs(Math.sin(rotY)) * 0.9 + Math.abs(Math.cos(rotY)) * 0.45;
      colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    }
    return g;
  };

  const addWheelchair = (x: number, z: number, rotY = 0, displaceable = true) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.06, 0.52)), matDarkMetal);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.56, 0.05)), matDarkMetal);
    back.position.set(0, 0.78, -0.24);
    for (const side of [-1, 1]) {
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.32, 0.03, 8, 16)), matMetal);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(side * 0.32, 0.34, -0.04);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.04, 0.48)), matMetal);
      arm.position.set(side * 0.28, 0.68, 0);
      const frontWheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 10)), matMetal);
      frontWheel.rotation.z = Math.PI / 2;
      frontWheel.position.set(side * 0.26, 0.08, 0.24);
      g.add(wheel, arm, frontWheel);
    }
    g.add(seat, back);
    root.add(g);
    if (displaceable) displaceableProps.push(g);
    return g;
  };

  const addCot = (x: number, z: number, rotY = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.08, 2.0)), matMetal);
    frame.position.y = 0.42;
    const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.14, 1.9)), matPlaster);
    mattress.position.y = 0.52;
    const headRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.55, 0.06)), matMetal);
    headRail.position.set(0, 0.65, -0.98);
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.92, 0.92]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6)), matDarkMetal);
        leg.position.set(sx, 0.21, sz);
        g.add(leg);
      }
    }
    g.add(frame, mattress, headRail);
    root.add(g);
    const halfW = Math.abs(Math.cos(rotY)) * 0.48 + Math.abs(Math.sin(rotY)) * 1.0;
    const halfD = Math.abs(Math.sin(rotY)) * 0.48 + Math.abs(Math.cos(rotY)) * 1.0;
    colliders.push({ minX: x - halfW, maxX: x + halfW, minZ: z - halfD, maxZ: z + halfD, active: true });
    return g;
  };

  const addDoorPortal = (
    id: string,
    x: number,
    z: number,
    rotY: number,
    label: string,
    subLabel: string,
    targetZone: ZoneId,
    mat: THREE.Material = matMetal,
    locked = false
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const panel = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 2.6, 0.14)), mat);
    panel.position.y = 1.3;
    const frameL = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matDarkMetal);
    frameL.position.set(-0.92, 1.36, 0);
    const frameR = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 2.72, 0.24)), matDarkMetal);
    frameR.position.set(0.92, 1.36, 0);
    const header = new THREE.Mesh(track(new THREE.BoxGeometry(1.98, 0.16, 0.24)), matDarkMetal);
    header.position.set(0, 2.68, 0);
    const pushBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.06, 0.2)), matTapeLabel);
    pushBar.position.set(0, 1.1, 0);
    const porthole = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.46, 0.16)), matDarkMetal);
    porthole.position.set(0, 1.72, 0);
    g.add(panel, frameL, frameR, header, pushBar, porthole);
    root.add(g);

    registerInteractable(
      id,
      'door',
      locked ? `${label} [Locked]` : label,
      g,
      new THREE.Vector3(x, 1.3, z),
      [2.0, 2.7, 1.8],
      subLabel,
      targetZone
    );
  };

  let spawnPos = new THREE.Vector3(0, 1.65, 10);
  let spawnYaw = 0;
  let defaultSurface: FloorSurface = 'concrete';
  let fogDensity = 0.08;
  let ambientIntensity = 0.14;
  let waterMesh: THREE.Mesh | undefined;
  const extraWaterMeshes: THREE.Mesh[] = [];
  let waterUniforms: { uTime: { value: number } } | undefined;
  let escapeGateCollider: AabbCollider | undefined;
  let escapePortalMesh: THREE.Object3D | undefined;
  let gateLeftPivot: THREE.Group | undefined;
  let gateRightPivot: THREE.Group | undefined;
  let gateCurrentAngle = 0;
  let gateTargetAngle = 0;
  let pierGateTargetX = 0;
  let cryptReliquaryLid: THREE.Object3D | undefined;
  let cryptLidOpen = false;
  let arrivalBoatGroup: THREE.Group | undefined;
  const boilerValves: Array<{ id: string; mesh: THREE.Object3D; currentRotX: number; targetRotX: number }> = [];
  let obsHandSilhouette: THREE.Group | undefined;
  let particles: THREE.Points | undefined;
  let particleDriftY = -0.35;

  // =========================================================================
  // ZONE 1: LAKESIDE GATEHOUSE & FOGGY PIER
  // =========================================================================
  if (zoneId === 'gatehouse') {
    defaultSurface = 'gravel';
    fogDensity = 0.092;
    ambientIntensity = 0.08;
    spawnPos = new THREE.Vector3(0, 1.65, 13.4);
    spawnYaw = 0;

    addFloorCeiling(-16, 16, -16, 4.5, matGravel, false);
    waterUniforms = { uTime: { value: 0 } };
    const lakeGeo = track(new THREE.PlaneGeometry(46, 26, 28, 18));
    const lakeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x050709,
        roughness: 0.78,
        metalness: 0.04,
        envMapIntensity: 0,
      })
    );
    lakeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 0.65 + uTime * 1.45) * 0.045
                       + cos(position.y * 0.85 - uTime * 1.15) * 0.04;
        `
      );
    };
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(0, -0.05, 16.5);
    root.add(lake);
    waterMesh = lake;

    addFloorCeiling(-2.2, 2.2, 4.0, 15.5, matWood, false, 3.6, 0.04);
    surfaceZones.push({ minX: -2.4, maxX: 2.4, minZ: 3.8, maxZ: 16, surface: 'wood' });

    colliders.push({ minX: -16, maxX: -2.1, minZ: 4.2, maxZ: 16, active: true });
    colliders.push({ minX: 2.1, maxX: 16, minZ: 4.2, maxZ: 16, active: true });
    colliders.push({ minX: -3, maxX: 3, minZ: 15.1, maxZ: 16.2, active: true });
    for (let pz = 5; pz <= 14.5; pz += 2.3) {
      for (const px of [-2.05, 2.05]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.09, 1.1, 7)), matWood);
        post.position.set(px, 0.55, pz);
        root.add(post);
      }
    }

    // Moored Arrival Wooden Rowboat resting calmly behind the player at the south pier edge
    const arrivalBoat = new THREE.Group();
    arrivalBoat.position.set(0.25, 0.04, 16.75);
    arrivalBoat.rotation.y = 0.08;
    const abHull = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.56, 1.55)), matWood);
    abHull.position.y = 0.28;
    const abBow = new THREE.Mesh(track(new THREE.ConeGeometry(0.78, 1.15, 4)), matWood);
    abBow.rotation.z = -Math.PI / 2;
    abBow.rotation.x = Math.PI / 4;
    abBow.position.set(2.35, 0.34, 0);
    const abSeat1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 0.1, 1.32)), matDarkMetal);
    abSeat1.position.set(-0.7, 0.48, 0);
    const abSeat2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 0.1, 1.32)), matDarkMetal);
    abSeat2.position.set(0.65, 0.48, 0);
    const abOar1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6)), matMetal);
    abOar1.rotation.z = Math.PI / 2;
    abOar1.position.set(-0.1, 0.56, 0.38);
    const abOar2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6)), matMetal);
    abOar2.rotation.z = Math.PI / 2;
    abOar2.position.set(-0.1, 0.56, -0.38);
    const abMoorPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.1, 1.0, 8)), matDarkMetal);
    abMoorPost.position.set(-1.75, 0.48, -1.15);
    arrivalBoat.add(abHull, abBow, abSeat1, abSeat2, abOar1, abOar2, abMoorPost);
    root.add(arrivalBoat);
    arrivalBoatGroup = arrivalBoat;

    // West Perimeter Wall split around the Memorial Graveyard Archway (z = -5.0..-2.6)
    addWall(-15.5, -14, -15.5, -5.0, 3.5, matDarkMetal);
    addWall(-15.5, -2.6, -15.5, 4.5, 3.5, matDarkMetal);
    addWall(15.5, -14, 15.5, 4.5, 3.5, matDarkMetal);
    addWall(-15.5, -13.5, 15.5, -13.5, 4.8, matPlaster);

    // West Memorial Graveyard Path & Wrought-Iron Archway
    for (const sz of [-5.0, -2.6]) {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 3.1, 0.55)), matConcrete);
      post.position.set(-15.35, 1.55, sz);
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.2, 0.7)), matPlaster);
      cap.position.set(-15.35, 3.18, sz);
      root.add(post, cap);
    }
    const cemArch = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.25, 2.7)), matDarkMetal);
    cemArch.position.set(-15.35, 2.95, -3.8);
    root.add(cemArch);
    addFlickerLight(-13.8, 2.75, -3.8, 1.25, 11, 3.6, false);

    addDoorPortal(
      'door_gatehouse_to_graveyard',
      -15.3,
      -3.8,
      Math.PI / 2,
      'Memorial Graveyard Gate',
      'Enter West Cemetery & Crypt',
      'graveyard',
      matDarkMetal,
      false
    );

    const treePositions = [
      [-11, -1], [-13, -4], [10, -2], [12.5, 1], [-9, 2.5], [9, 2.8], [-12, -10], [11, -10],
    ];
    for (const [tx, tz] of treePositions) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.24, 2.6, 7)), matWood);
      trunk.position.y = 1.3;
      const cone1 = new THREE.Mesh(track(new THREE.ConeGeometry(1.4, 2.4, 7)), matDarkMetal);
      cone1.position.y = 3.1;
      const cone2 = new THREE.Mesh(track(new THREE.ConeGeometry(1.0, 2.0, 7)), matDarkMetal);
      cone2.position.y = 4.4;
      tg.add(trunk, cone1, cone2);
      root.add(tg);
    }

    // Guard Booth with physical swinging door
    addFloorCeiling(-7, -2.6, -2.2, 2.2, matConcrete, true, 2.8);
    addWall(-7, -2.2, -2.6, -2.2, 2.8, matPlaster);
    addWall(-7, 2.2, -2.6, 2.2, 2.8, matPlaster);
    addWall(-7, -2.2, -7, 2.2, 2.8, matPlaster);
    addWall(-2.6, -2.2, -2.6, -0.9, 2.8, matPlaster);
    addWall(-2.6, 0.9, -2.6, 2.2, 2.8, matPlaster);
    addSwingingDoor('swing_guard_booth', -2.6, 0, 1.8, 'z', 'Guard Booth Door', {
      mat: matWood,
      hasViewport: true,
      ceilY: 2.8,
      startOpen: true,
    });

    addDesk(-5.6, 0, Math.PI / 2, true);
    addRadiator(-4.5, -2.0, 0);
    addOverturnedChair(-4.2, 0.35, -0.8, false);
    addWallClipboardRack(-6.86, 1.48, 0.25, Math.PI / 2);
    addSupplyCrates(-6.2, 1.55, 0.12, false);
    addNoteProp('note_01', 'Mara’s Pier Arrival Note', -5.4, 0.82, 0.25, 0.2);
    addBatteryProp('bat_gatehouse', -5.5, 0.82, -0.35);
    addFlickerLight(-4.6, 2.45, 0, 1.3, 9, 4.2, true);

    // Bench & exterior crates outside booth
    const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.45, 0.55)), matWood);
    bench.position.set(3.4, 0.225, 1.4);
    root.add(bench);
    colliders.push({ minX: 2.6, maxX: 4.2, minZ: 1.1, maxZ: 1.7, active: true });
    addSupplyCrates(-8.4, -4.6, 0.25, true);
    addSupplyCrates(4.5, -4.4, -0.18, true);

    // East Boathouse Shed (extends Chapter I exploration)
    addFloorCeiling(5.6, 10.6, -2.0, 2.8, matConcrete, true, 2.8);
    addWall(5.6, -2.0, 10.6, -2.0, 2.8, matWood);
    addWall(5.6, 2.8, 10.6, 2.8, 2.8, matWood);
    addWall(10.6, -2.0, 10.6, 2.8, 2.8, matWood);
    addWall(5.6, -2.0, 5.6, -0.5, 2.8, matWood);
    addWall(5.6, 1.3, 5.6, 2.8, 2.8, matWood);
    addSwingingDoor('swing_boathouse', 5.6, 0.4, 1.8, 'z', 'Boathouse Shed Door', {
      mat: matWood,
      hasViewport: true,
      ceilY: 2.8,
      startOpen: false,
    });
    addDesk(8.8, 0.4, -Math.PI / 2, true);
    addOpenStorageLocker(9.95, -1.25, -Math.PI / 2);
    addSupplyCrates(9.6, 2.0, 0.15, true);
    addOverturnedChair(7.3, -1.2, 0.55, true);
    addWallClipboardRack(8.2, 1.48, -1.86, 0);
    addVhsTapeProp('tape_01', 'TAPE 01: Pier Arrival', 9.82, 0.94, -1.25, 0.35);
    addNoteProp('note_11', 'Boathouse Backup Skiff Note', 8.7, 0.82, 0.2, -0.2);
    addBatteryProp('bat_boathouse', 8.7, 0.82, 0.7);
    addFlickerLight(8.0, 2.45, 0.4, 1.1, 8, 5.4, true);

    // Stone Coping + Wrought-Iron Picket Perimeter Fence (left & right of main gate)
    for (const [fx1, fx2] of [
      [-15.5, -1.95],
      [1.95, 15.5],
    ] as const) {
      addWall(fx1, -5.5, fx2, -5.5, 0.85, matPlaster, true);
      const len = Math.abs(fx2 - fx1);
      const midX = (fx1 + fx2) / 2;
      const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.06)), matDarkMetal);
      topRail.position.set(midX, 2.75, -5.5);
      const midRail = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.05, 0.05)), matDarkMetal);
      midRail.position.set(midX, 1.75, -5.5);
      root.add(topRail, midRail);

      const count = Math.floor(len / 0.48);
      for (let i = 0; i <= count; i++) {
        const px = fx1 + (i / count) * len;
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 2.15, 6)), matDarkMetal);
        bar.position.set(px, 1.9, -5.5);
        const tip = new THREE.Mesh(track(new THREE.ConeGeometry(0.04, 0.14, 5)), matDarkMetal);
        tip.position.set(px, 3.02, -5.5);
        root.add(bar, tip);
      }
      colliders.push({ minX: fx1, maxX: fx2, minZ: -5.75, maxZ: -5.25, active: true });
    }

    // Looming Sanatorium Entrance Portico Facade behind the Iron Gate
    const facade = new THREE.Mesh(track(new THREE.BoxGeometry(12, 6.2, 2.2)), matPlaster);
    facade.position.set(0, 3.1, -12.6);
    const portico = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 3.8, 1.6)), matConcrete);
    portico.position.set(0, 1.9, -11.2);
    const sanatoriumDoors = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.7, 0.2)), matDarkMetal);
    sanatoriumDoors.position.set(0, 1.35, -10.35);
    root.add(facade, portico, sanatoriumDoors);

    addFlickerLight(0, 3.4, -7.2, 1.85, 16, 2.4, false);
    addFlickerLight(0, 2.4, 5.2, 0.42, 7.5, 1.5, false);

    // Realistic Fluted Stone Gate Pillars + Overhead Wrought-Iron Arch + Sign
    for (const side of [-1, 1]) {
      const px = side * 1.95;
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.5, 0.9)), matConcrete);
      base.position.set(px, 0.25, -5.5);
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 3.2, 0.68)), matPlaster);
      shaft.position.set(px, 2.0, -5.5);
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.22, 0.86)), matConcrete);
      cap.position.set(px, 3.65, -5.5);
      const lanternPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 6)), matDarkMetal);
      lanternPole.position.set(px, 3.95, -5.5);
      const lanternBulb = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.24, 0.18)), matBulbOn);
      lanternBulb.position.set(px, 4.24, -5.5);
      root.add(base, shaft, cap, lanternPole, lanternBulb);
      colliders.push({ minX: px - 0.46, maxX: px + 0.46, minZ: -5.96, maxZ: -5.04, active: true });
    }

    // Overhead Iron Arch & Engraved Sanatorium Plaque
    const archBeam = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.14, 0.14)), matDarkMetal);
    archBeam.position.set(0, 3.48, -5.5);
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sctx = signCanvas.getContext('2d');
    if (sctx) {
      sctx.fillStyle = '#121212';
      sctx.fillRect(0, 0, 512, 128);
      sctx.strokeStyle = '#d4d4d4';
      sctx.lineWidth = 5;
      sctx.strokeRect(8, 8, 496, 112);
      sctx.fillStyle = '#efefef';
      sctx.font = 'bold 34px Georgia, serif';
      sctx.textAlign = 'center';
      sctx.fillText('BLACKLAKE SANATORIUM', 256, 62);
      sctx.font = '20px monospace';
      sctx.fillStyle = '#bdbdbd';
      sctx.fillText('ESTABLISHED 1954 · RESTRICTED', 256, 98);
    }
    const signTex = track(new THREE.CanvasTexture(signCanvas));
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
    const signBoard = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 0.62, 0.08)), signMat);
    signBoard.position.set(0, 3.85, -5.5);
    root.add(archBeam, signBoard);

    // Twin Hinged Wrought-Iron Picket Gate Leaves
    const gateUnlocked = state.unlockedDoors.has('gatehouse_main_gate');
    const initGateAngle = gateUnlocked ? 1.32 : 0;
    gateCurrentAngle = initGateAngle;
    gateTargetAngle = initGateAngle;

    const buildGateLeaf = (dir: 1 | -1): THREE.Group => {
      const leaf = new THREE.Group();
      const leafW = 1.56;
      const topR = new THREE.Mesh(track(new THREE.BoxGeometry(leafW, 0.07, 0.06)), matDarkMetal);
      topR.position.set(dir * (leafW / 2), 2.75, 0);
      const midR = new THREE.Mesh(track(new THREE.BoxGeometry(leafW, 0.06, 0.06)), matDarkMetal);
      midR.position.set(dir * (leafW / 2), 1.55, 0);
      const botR = new THREE.Mesh(track(new THREE.BoxGeometry(leafW, 0.08, 0.07)), matDarkMetal);
      botR.position.set(dir * (leafW / 2), 0.35, 0);
      const outerStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.9, 0.08)), matDarkMetal);
      outerStile.position.set(dir * 0.04, 1.45, 0);
      const innerStile = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.9, 0.08)), matDarkMetal);
      innerStile.position.set(dir * (leafW - 0.04), 1.45, 0);
      leaf.add(topR, midR, botR, outerStile, innerStile);

      for (let i = 1; i <= 6; i++) {
        const px = dir * (i * (leafW / 7));
        const picket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 2.65, 6)), matDarkMetal);
        picket.position.set(px, 1.62, 0);
        const spear = new THREE.Mesh(track(new THREE.ConeGeometry(0.042, 0.16, 5)), matDarkMetal);
        spear.position.set(px, 3.02, 0);
        leaf.add(picket, spear);
      }

      const clasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.18, 0.1)), matMetal);
      clasp.position.set(dir * (leafW - 0.06), 1.32, 0);
      leaf.add(clasp);
      return leaf;
    };

    gateLeftPivot = buildGateLeaf(1);
    gateLeftPivot.position.set(-1.58, 0, -5.5);
    gateLeftPivot.rotation.y = -initGateAngle;
    gateRightPivot = buildGateLeaf(-1);
    gateRightPivot.position.set(1.58, 0, -5.5);
    gateRightPivot.rotation.y = initGateAngle;
    const gateGroup = new THREE.Group();
    gateGroup.add(gateLeftPivot, gateRightPivot);
    root.add(gateGroup);

    registerInteractable(
      'door_gatehouse_to_reception',
      'door',
      gateUnlocked ? 'Sanatorium Iron Gate' : 'Sanatorium Iron Gate [Locked]',
      gateGroup,
      new THREE.Vector3(0, 1.4, -5.5),
      [3.1, 2.9, 1.5],
      gateUnlocked ? 'Enter Main Reception' : 'Requires 4-Digit Keypad Code',
      'reception'
    );
    if (!gateUnlocked) {
      colliders.push({ minX: -1.65, maxX: 1.65, minZ: -5.75, maxZ: -5.25, id: 'gate_lock', active: true });
    }

    const kpGroup = new THREE.Group();
    kpGroup.position.set(-2.35, 0, -4.9);
    const kpPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.3, 0.16)), matDarkMetal);
    kpPost.position.y = 0.65;
    const kpBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.32, 0.12)), matMetal);
    kpBox.position.set(0, 1.32, 0.05);
    const kpFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.22, 0.02)), matTapeLabel);
    kpFace.position.set(0, 1.32, 0.115);
    kpGroup.add(kpPost, kpBox, kpFace);
    root.add(kpGroup);

    registerInteractable(
      'keypad_gatehouse',
      'keypad',
      'Gatehouse Security Keypad',
      kpGroup,
      new THREE.Vector3(-2.35, 1.32, -4.85),
      [0.7, 0.9, 0.7],
      gateUnlocked ? 'Unlocked (1024)' : 'Enter 4-Digit Code',
      'gatehouse_main_gate'
    );

    addNvMark(-2.45, 1.5, 0, -Math.PI / 2, ['GATE RESET:', 'OCT 24 (1024)'], 1.3, 0.65);
    particles = addAtmosphericParticles(180, 28, 30, 0.2, 5.0, 0.06, 0.35);
    particleDriftY = -0.9;
  }

  // =========================================================================
  // ZONE 1B: BLACKLAKE MEMORIAL GRAVEYARD & STONE CRYPT
  // =========================================================================
  else if (zoneId === 'graveyard') {
    const isEscapeRun = Boolean(state.graveyardEscapeActive);
    defaultSurface = 'gravel';
    fogDensity = isEscapeRun ? 0.142 : 0.088;
    ambientIntensity = isEscapeRun ? 0.065 : 0.075;
    spawnPos = isEscapeRun ? new THREE.Vector3(-9.5, 1.65, -7.2) : new THREE.Vector3(13.2, 1.65, 8.0);
    spawnYaw = isEscapeRun ? Math.PI : Math.PI / 2;

    // Wide Cemetery Grounds extending past stone walls into fog
    addFloorCeiling(-26, 26, -26, 22, matGravel, false);

    // Cemetery Low Stone Perimeter Walls & Wrought-Iron Return Gate
    if (isEscapeRun) {
      const pierGateOpen = state.unlockedDoors.has('graveyard_pier_gate');
      pierGateTargetX = pierGateOpen ? -2.95 : 0;
      addWall(-16, 14, -1.8, 14, 2.1, matPlaster);
      addWall(1.8, 14, 16, 14, 2.1, matPlaster);

      // Padlocked South Pier Iron Gate blocking the pier until solved via graveyard cipher (1984)
      pierGateCollider = {
        minX: -1.85,
        maxX: 1.85,
        minZ: 13.7,
        maxZ: 14.3,
        id: 'graveyard_pier_gate_lock',
        active: !pierGateOpen,
      };
      colliders.push(pierGateCollider);

      pierGateGroup = new THREE.Group();
      pierGateGroup.position.set(pierGateOpen ? -2.95 : 0, 0, 14.0);
      const pgTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.08, 0.08)), matDarkMetal);
      pgTop.position.y = 2.35;
      const pgMid = new THREE.Mesh(track(new THREE.BoxGeometry(3.5, 0.07, 0.08)), matDarkMetal);
      pgMid.position.y = 1.25;
      pierGateGroup.add(pgTop, pgMid);
      for (let bx = -1.55; bx <= 1.55; bx += 0.31) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 2.45, 6)), matDarkMetal);
        bar.position.set(bx, 1.25, 0);
        pierGateGroup.add(bar);
      }
      root.add(pierGateGroup);

      registerInteractable(
        'door_graveyard_pier_gate',
        'door',
        pierGateOpen ? 'South Pier Gate [Open]' : 'South Pier Gate [Locked]',
        pierGateGroup,
        new THREE.Vector3(0, 1.25, 14.0),
        [3.3, 2.4, 1.2],
        pierGateOpen ? 'Walk South to Escape Boat' : 'Unlock via Crypt & Tombstone Symbol Lock',
        'graveyard_pier_gate'
      );

      // Pier Gate Symbol & Date Lock Pedestal beside South Gate
      const pgKpGroup = new THREE.Group();
      pgKpGroup.position.set(-2.35, 0, 13.45);
      const pgKpPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.25, 0.16)), matDarkMetal);
      pgKpPost.position.y = 0.625;
      const pgKpBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.36, 0.14)), matMetal);
      pgKpBox.position.set(0, 1.28, 0.04);
      const pgKpFace = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.24, 0.02)), matTapeLabel);
      pgKpFace.position.set(0, 1.28, 0.115);
      pgKpGroup.add(pgKpPost, pgKpBox, pgKpFace);
      root.add(pgKpGroup);

      registerInteractable(
        'keypad_pier_gate',
        'tomb_lock',
        'Crypt & Tombstone Symbol/Date Lock',
        pgKpGroup,
        new THREE.Vector3(-2.35, 1.28, 13.45),
        [0.9, 1.05, 0.9],
        pierGateOpen ? 'Unlocked (Cross 1 · Skull 9 · Crescent 8 · Lantern 4)' : 'Align 4 Symbol & Date Dials',
        'graveyard_pier_gate'
      );

      // 4 Fog-Lit Cemetery Symbol/Date Markers (Cross=1, Skull=9, Crescent=8, Lantern=4)
      const escapeMarkers: Array<{ id: string; x: number; z: number; label: string; clue: string }> = [
        {
          id: 'grave_marker_1',
          x: -9.6,
          z: 9.5,
          label: 'Inspect Carved Cross Stone',
          clue: 'TOMB SEAL I · Carved CROSS (+) beside freshly upturned earth: SLOT 1 = CROSS · 1',
        },
        {
          id: 'grave_marker_2',
          x: 9.6,
          z: 4.0,
          label: 'Inspect Carved Skull Stone',
          clue: 'TOMB SEAL II · Weathered SKULL brass plate gouged deep: SLOT 2 = SKULL · 9',
        },
        {
          id: 'grave_marker_3',
          x: -9.6,
          z: -1.5,
          label: 'Inspect Carved Crescent Stone',
          clue: 'TOMB SEAL III · Soot-stained CRESCENT moon carving: SLOT 3 = CRESCENT · 8',
        },
        {
          id: 'grave_marker_4',
          x: 2.8,
          z: -8.6,
          label: 'Inspect Crypt Lantern Relief',
          clue: 'TOMB SEAL IV · Stillwater Crypt LANTERN relief: SLOT 4 = LANTERN · 4 (1984)',
        },
      ];
      for (const em of escapeMarkers) {
        const markerG = new THREE.Group();
        markerG.position.set(em.x, 0, em.z);
        const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.28, 0.5)), matConcrete);
        plinth.position.y = 0.14;
        const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 1.25, 0.24)), matPlaster);
        pillar.position.y = 0.88;
        const candle = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.18, 0.14)), matBulbOn);
        candle.position.set(0, 1.6, 0);
        markerG.add(plinth, pillar, candle);
        root.add(markerG);
        colliders.push({ minX: em.x - 0.5, maxX: em.x + 0.5, minZ: em.z - 0.35, maxZ: em.z + 0.35, active: true });
        addFlickerLight(em.x, 1.85, em.z, 0.72, 6.5, 4.5, false);

        registerInteractable(
          em.id,
          'grave_marker',
          em.label,
          markerG,
          new THREE.Vector3(em.x, 1.0, em.z),
          [1.3, 1.8, 1.1],
          'Symbol & Date Lock Clue',
          em.clue
        );
      }

      // Shoreline Water & Wooden Pier Extension leading to Moored Boat
      addFloorCeiling(-24, 24, 14.2, 32, matConcrete, false);
      waterUniforms = { uTime: { value: 0 } };
      const escapeLakeMat = track(
        new THREE.MeshStandardMaterial({ color: 0x07090b, roughness: 0.78, metalness: 0.04, envMapIntensity: 0 })
      );
      escapeLakeMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = waterUniforms!.uTime;
        shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          transformed.z += sin(position.x * 0.65 + uTime * 1.45) * 0.045
                         + cos(position.y * 0.85 - uTime * 1.15) * 0.04;
          `
        );
      };
      const lakeFloor = new THREE.Mesh(
        track(new THREE.PlaneGeometry(68, 42, 30, 20)),
        escapeLakeMat
      );
      lakeFloor.rotation.x = -Math.PI / 2;
      lakeFloor.position.set(0, 0.04, 34.0);
      root.add(lakeFloor);
      waterMesh = lakeFloor;

      const pierDeck = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.24, 11.2)), matWood);
      pierDeck.position.set(0, 0.14, 19.2);
      root.add(pierDeck);
      addWall(-1.85, 14.0, -1.85, 24.6, 1.0, matDarkMetal, true);
      addWall(1.85, 14.0, 1.85, 24.6, 1.0, matDarkMetal, true);
      addWall(-1.85, 24.6, 1.85, 24.6, 1.0, matDarkMetal, true);

      // Pier Beacon Lantern
      const pierPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.07, 2.7, 6)), matDarkMetal);
      pierPost.position.set(1.45, 1.35, 22.8);
      const pierBulb = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.34, 0.28)), matBulbOn);
      pierBulb.position.set(1.45, 2.75, 22.8);
      root.add(pierPost, pierBulb);
      addFlickerLight(1.45, 2.75, 22.8, 1.6, 14, 4.0, false);

      // Multi-part Moored Shoreline Escape Boat facing south (+Z) into Blacklake mist
      const boatG = new THREE.Group();
      boatG.position.set(0, 0.08, 26.2);
      boatG.rotation.y = -Math.PI / 2;
      const hull = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.68, 1.9)), matWood);
      hull.position.y = 0.34;
      const bow = new THREE.Mesh(track(new THREE.ConeGeometry(0.95, 1.3, 4)), matWood);
      bow.rotation.z = -Math.PI / 2;
      bow.rotation.x = Math.PI / 4;
      bow.position.set(2.55, 0.42, 0);
      const benchSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.14, 1.55)), matDarkMetal);
      benchSeat.position.set(0, 0.56, 0);
      const outboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.55, 0.36)), matMetal);
      outboard.position.set(-2.15, 0.55, 0);
      boatG.add(hull, bow, benchSeat, outboard);
      root.add(boatG);
      escapeBoatGroup = boatG;

      registerInteractable(
        'graveyard_pier_boat',
        'pier_boat',
        'Board Shoreline Escape Boat',
        boatG,
        new THREE.Vector3(0, 1.1, 24.1),
        [3.4, 2.2, 2.2],
        'Pilot Boat Out Into Blacklake',
        'witness'
      );
    } else {
      addWall(-16, 14, 16, 14, 1.9, matPlaster);
    }
    addWall(-16, -10, -16, 14, 1.9, matPlaster);
    addWall(16, -10, 16, 6.7, 1.9, matPlaster);
    addWall(16, 9.3, 16, 14, 1.9, matPlaster);
    addWall(-16, -10, -5.5, -10, 1.9, matPlaster);
    addWall(5.5, -10, 16, -10, 1.9, matPlaster);

    addDoorPortal(
      'door_graveyard_to_gatehouse',
      15.5,
      8.0,
      Math.PI / 2,
      isEscapeRun ? 'Gatehouse Courtyard [Sealed]' : 'Return to Gatehouse Courtyard',
      isEscapeRun ? 'Head South Through Fog to the Pier Boat!' : 'Sanatorium Exterior',
      'gatehouse',
      matDarkMetal,
      isEscapeRun
    );

    // Outer Dead Cypress Trees in Fog
    const cyTrees = [
      [-19, 10], [-20, 2], [-19, -8], [19, 12], [20, 0], [19, -9],
      [-11, 17], [0, 18], [11, 17], [-12, -16], [12, -16],
    ];
    for (const [tx, tz] of cyTrees) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.25, 2.9, 7)), matWood);
      trunk.position.y = 1.45;
      const crownA = new THREE.Mesh(track(new THREE.ConeGeometry(1.3, 2.7, 7)), matDarkMetal);
      crownA.position.y = 3.4;
      const crownB = new THREE.Mesh(track(new THREE.ConeGeometry(0.9, 2.2, 7)), matDarkMetal);
      crownB.position.y = 4.9;
      tg.add(trunk, crownA, crownB);
      root.add(tg);
    }

    // Cemetery Iron Path Lanterns
    const lanternSpots: Array<[number, number]> = [
      [11.0, 6.4],
      [2.6, 6.4],
      [-2.6, 1.2],
      [2.6, -4.8],
    ];
    for (const [lx, lz] of lanternSpots) {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.07, 2.5, 6)), matDarkMetal);
      post.position.set(lx, 1.25, lz);
      const lampHead = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.32, 0.24)), matBulbOn);
      lampHead.position.set(lx, 2.6, lz);
      root.add(post, lampHead);
      colliders.push({ minX: lx - 0.22, maxX: lx + 0.22, minZ: lz - 0.22, maxZ: lz + 0.22, active: true });
      addFlickerLight(lx, 2.6, lz, 1.15, 11, 4.2, false);
    }

    // Multi-part Procedural Headstones
    const addHeadstone = (
      x: number,
      z: number,
      rotY: number,
      tiltZ: number,
      isCross: boolean,
      heroData?: { id: string; label: string; subLabel: string; epitaph: string }
    ) => {
      const hg = new THREE.Group();
      hg.position.set(x, 0, z);
      hg.rotation.set(0, rotY, tiltZ);

      const plinth = new THREE.Mesh(
        track(new THREE.BoxGeometry(heroData ? 1.05 : 0.85, 0.22, heroData ? 0.52 : 0.42)),
        matConcrete
      );
      plinth.position.y = 0.11;
      hg.add(plinth);

      if (isCross) {
        const stem = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 1.35, 0.16)), matPlaster);
        stem.position.y = 0.88;
        const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.2, 0.16)), matPlaster);
        arm.position.y = 1.18;
        hg.add(stem, arm);
      } else {
        const slab = new THREE.Mesh(
          track(new THREE.BoxGeometry(heroData ? 0.82 : 0.66, heroData ? 1.28 : 1.02, 0.18)),
          matPlaster
        );
        slab.position.y = heroData ? 0.86 : 0.72;
        const crown = new THREE.Mesh(
          track(new THREE.CylinderGeometry(heroData ? 0.41 : 0.33, heroData ? 0.41 : 0.33, 0.18, 10)),
          matPlaster
        );
        crown.rotation.x = Math.PI / 2;
        crown.position.y = heroData ? 1.5 : 1.22;
        hg.add(slab, crown);
      }

      if (heroData) {
        const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.42, 0.04)), matDarkMetal);
        plaque.position.set(0, 0.92, 0.1);
        const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.08, 0.05)), matTapeLabel);
        trim.position.set(0, 1.02, 0.105);
        hg.add(plaque, trim);
      }

      root.add(hg);
      colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.35, maxZ: z + 0.35, active: true });

      if (heroData) {
        registerInteractable(
          heroData.id,
          'headstone',
          heroData.label,
          hg,
          new THREE.Vector3(x, 0.95, z),
          [1.2, 1.8, 1.0],
          heroData.subLabel,
          heroData.epitaph
        );
      }
    };

    // 3 Hero Cipher Headstones along the cemetery path (06 - 2 - 9 -> 0629)
    addHeadstone(-3.8, 7.2, Math.PI / 2, -0.04, false, {
      id: 'headstone_1',
      label: 'Read Headstone: E. Mercer (Plot 06)',
      subLabel: 'Weathered Staff Marker',
      epitaph: 'E. MERCER (1912–1984) · PLOT 06 · First cipher mark etched deep: 0 6',
    });
    addHeadstone(3.8, 3.2, -Math.PI / 2, 0.05, false, {
      id: 'headstone_2',
      label: 'Read Headstone: R. Vance (Plot 2)',
      subLabel: 'Weathered Staff Marker',
      epitaph: 'R. VANCE (1938–1986) · PLOT 2 · Two chisel notches beneath the cross: 2',
    });
    addHeadstone(-3.8, -0.8, Math.PI / 2, 0.03, false, {
      id: 'headstone_3',
      label: 'Read Headstone: D. Hollis (Plot 9)',
      subLabel: 'Weathered Staff Marker',
      epitaph: 'D. HOLLIS (1931–1984) · PLOT 9 · Scratched into the ash line: 9',
    });

    // Background Cemetery Graves (West & East Plots)
    const gravePlots: Array<[number, number, number, boolean]> = [
      [-11.5, 9.5, 0.05, false], [-8.0, 9.5, -0.06, true], [8.0, 10.5, 0.04, false], [11.5, 10.8, -0.04, true],
      [-11.5, 4.5, -0.05, true], [-8.0, 4.5, 0.07, false], [8.5, 4.0, -0.06, false], [12.0, 3.5, 0.04, true],
      [-11.5, -0.5, 0.06, false], [-8.0, -0.5, -0.04, true], [8.5, -1.5, 0.05, true], [12.0, -1.5, -0.05, false],
      [-11.0, -5.5, -0.06, false], [-7.5, -5.5, 0.04, true], [8.0, -5.5, -0.05, false], [11.5, -5.5, 0.06, true],
    ];
    for (const [gx, gz, tilt, cross] of gravePlots) {
      addHeadstone(gx, gz, gz > 5 ? Math.PI : 0, tilt, cross);
    }

    // Stillwater Stone Crypt (x = -5.5..5.5, z = -10.0..-23.0)
    addFloorCeiling(-5.5, 5.5, -23.0, -10.0, matConcrete, true, 3.4);
    addWall(-5.5, -23.0, 5.5, -23.0, 3.4, matConcrete);
    addWall(-5.5, -23.0, -5.5, -10.0, 3.4, matConcrete);
    addWall(5.5, -23.0, 5.5, -10.0, 3.4, matConcrete);
    addWall(-5.5, -10.0, -1.2, -10.0, 3.8, matConcrete);
    addWall(1.2, -10.0, 5.5, -10.0, 3.8, matConcrete);

    // Crypt Pediment Banner
    const cryptSignCanvas = document.createElement('canvas');
    cryptSignCanvas.width = 512;
    cryptSignCanvas.height = 96;
    const cctx = cryptSignCanvas.getContext('2d');
    if (cctx) {
      cctx.fillStyle = '#181818';
      cctx.fillRect(0, 0, 512, 96);
      cctx.strokeStyle = '#c8c8c8';
      cctx.lineWidth = 4;
      cctx.strokeRect(6, 6, 500, 84);
      cctx.fillStyle = '#ececec';
      cctx.font = 'bold 30px Georgia, serif';
      cctx.textAlign = 'center';
      cctx.fillText('STILLWATER CRYPT · 1954', 256, 58);
    }
    const cryptSignTex = track(new THREE.CanvasTexture(cryptSignCanvas));
    cryptSignTex.colorSpace = THREE.SRGBColorSpace;
    const cryptSignMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.4, 0.6, 0.14)),
      track(new THREE.MeshBasicMaterial({ map: cryptSignTex }))
    );
    cryptSignMesh.position.set(0, 3.25, -9.88);
    root.add(cryptSignMesh);

    addSwingingDoor('swing_crypt_entrance', 0, -10.0, 2.4, 'x', 'Stone Crypt Iron Door', {
      mat: matDarkMetal,
      hasViewport: true,
      ceilY: 3.4,
      startOpen: false,
    });

    // Night Vision Clue outside Crypt Door
    addNvMark(-3.3, 1.85, -9.84, 0, ['CRYPT CIPHER:', 'MERCER 06 · VANCE 2', 'HOLLIS 9 -> 0629'], 2.1, 0.95);

    // Crypt Interior Niches, Sconces, Hiding Locker, & Burial Ledger
    for (const nz of [-14.0, -18.5]) {
      for (const nx of [-4.75, 4.75]) {
        const niche = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.2, 2.2)), matPlaster);
        niche.position.set(nx, 0.6, nz);
        root.add(niche);
        colliders.push({ minX: nx - 0.6, maxX: nx + 0.6, minZ: nz - 1.15, maxZ: nz + 1.15, active: true });
      }
    }
    addHidingLocker('locker_crypt', -4.5, -11.8, Math.PI / 2);
    addSupplyCrates(-4.4, -21.9, 0.18, true);
    addFilingCabinet(4.5, -21.9, -Math.PI / 2);
    addOverturnedChair(2.2, -16.2, 0.65, false);
    addWallClipboardRack(5.36, 1.55, -16.2, -Math.PI / 2);
    addHangingChain(-2.4, 3.35, -13.0, 1.4);
    addHangingChain(2.4, 3.35, -19.5, 1.5);
    addFlickerLight(0, 2.95, -14.0, 1.1, 11, 3.9, true);
    addFlickerLight(0, 2.95, -19.8, 1.0, 11, 5.4, true);

    addDesk(3.2, -16.2, -Math.PI / 2, true);
    addNoteProp('note_15', 'Graveyard Crypt Cipher Note', 3.1, 0.82, -16.0, -0.2);
    addBatteryProp('bat_crypt', 3.1, 0.82, -16.55);

    // Central Crypt Stone Altar (Puzzle Cipher: 0629)
    const cryptSolved = state.solvedPuzzles.has('crypt_altar');
    const altarG = new THREE.Group();
    altarG.position.set(0, 0, -16.6);
    const altarBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.4, 1.2)), matConcrete);
    altarBase.position.y = 0.2;
    const altarPedestal = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.72, 0.85)), matPlaster);
    altarPedestal.position.y = 0.76;
    const altarDial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12)), matDarkMetal);
    altarDial.position.set(0, 1.16, 0.18);
    const altarCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.04, 0.18)), matTapeLabel);
    altarCap.position.set(0, 1.22, 0.18);
    altarG.add(altarBase, altarPedestal, altarDial, altarCap);
    root.add(altarG);
    colliders.push({ minX: -0.85, maxX: 0.85, minZ: -17.25, maxZ: -15.95, active: true });

    registerInteractable(
      'puzzle_crypt_altar',
      'crypt_altar',
      cryptSolved ? 'Crypt Stone Altar [Unsealed]' : 'Crypt Stone Altar Cipher',
      altarG,
      new THREE.Vector3(0, 1.05, -16.5),
      [1.4, 1.4, 1.2],
      cryptSolved ? 'Reliquary Seal Open (0629)' : 'Enter 4-Digit Headstone Cipher',
      'crypt_altar'
    );

    // Inner Stone Reliquary Sarcophagus holding TAPE 08
    const relG = new THREE.Group();
    relG.position.set(0, 0, -20.6);
    const relBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.84, 1.05)), matConcrete);
    relBase.position.y = 0.42;
    const relTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.95, 0.1, 1.15)), matDarkMetal);
    relTrim.position.y = 0.86;
    relG.add(relBase, relTrim);
    root.add(relG);
    colliders.push({ minX: -1.0, maxX: 1.0, minZ: -21.2, maxZ: -20.0, active: true });

    // Sliding Stone Reliquary Lid
    cryptLidOpen = cryptSolved;
    const lidMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.16, 0.96)), matPlaster);
    lidMesh.position.set(cryptSolved ? 1.45 : 0, 0.98, -20.6);
    if (cryptSolved) lidMesh.rotation.y = 0.22;
    root.add(lidMesh);
    cryptReliquaryLid = lidMesh;

    addVhsTapeProp('tape_08', 'TAPE 08: Crypt Exhumation', 0, 0.91, -20.6, 0.15);
    if (!cryptSolved) {
      const t8 = interactables.find((i) => i.id === 'tape_08');
      if (t8) {
        t8.hitBox.layers.disableAll();
      }
      registerInteractable(
        'crypt_reliquary_seal',
        'crypt_altar',
        'Stone Reliquary [Sealed]',
        lidMesh,
        new THREE.Vector3(0, 1.0, -20.6),
        [1.8, 0.9, 1.1],
        'Unlock the Crypt Stone Altar Cipher first',
        'crypt_altar'
      );
    }

    particles = addAtmosphericParticles(180, 30, 32, 0.18, 3.6, 0.055, 0.36);
    particleDriftY = -0.32;
  }

  // =========================================================================
  // ZONE 2: MAIN RECEPTION & ISOLATION WARD
  // =========================================================================
  else if (zoneId === 'reception') {
    defaultSurface = 'tile';
    fogDensity = 0.105;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, 11.4);
    spawnYaw = 0;

    addFloorCeiling(-14, 14, -13, 13.5, matLinoleum, true, 3.6);
    addWall(-14, -13, 14, -13, 3.6, matPlaster);
    addWall(-14, 13.5, 14, 13.5, 3.6, matPlaster);
    addWall(-14, -13, -14, 13.5, 3.6, matPlaster);
    addWall(14, -13, 14, 13.5, 3.6, matPlaster);

    addDesk(0, 5.5, 0, true);
    addNoteProp('note_02', 'Main Lobby Crew Memo', -0.45, 0.82, 5.55, 0.12);
    addFlickerLight(0, 3.3, 8.0, 34.0, 14, 2.8, true, {
      steady: true,
      decay: 0.55,
      color: 0xeef4fa,
      roomBounds: [{ minX: -5.5, maxX: 5.5, minZ: 2.0, maxZ: 13.5 }],
    });

    addWheelchair(3.2, 8.2, -0.8, true);
    addMedicalCabinet(-4.4, 12.6, 0);
    addFilingCabinet(-4.9, 5.5, Math.PI / 2);
    addOverturnedChair(-3.2, 9.8, 0.45, false);
    addOverturnedChair(-2.2, 9.8, -0.25, true);
    addOverturnedChair(4.3, 10.6, -0.7, false);
    addSupplyCrates(4.5, 12.6, 0.1, true);
    addWallClipboardRack(-1.8, 1.55, 2.16, 0);
    addRadiator(2.8, 13.2, 0);
    addCeilingConduit(-13.5, 0.8, 13.5, 0.8, 3.35);
    addCeilingConduit(-13.5, -0.8, 13.5, -0.8, 3.35);
    addHidingLocker('locker_reception_lobby', 4.9, 4.2, -Math.PI / 2);

    // West Archive Room with Swinging Door
    addWall(-5.5, 2.0, -5.5, 6.9, 3.6, matPlaster);
    addWall(-5.5, 9.1, -5.5, 13.5, 3.6, matPlaster);
    addSwingingDoor('swing_archive', -5.5, 8.0, 2.2, 'z', 'Archive Door', {
      mat: matWood,
      hasViewport: true,
    });
    addDesk(-10.5, 7.5, Math.PI / 2, true);
    addMedicalCabinet(-13.2, 4.4, Math.PI / 2);
    addFilingCabinet(-13.3, 11.2, Math.PI / 2);
    addFilingCabinet(-13.3, 12.1, Math.PI / 2);
    addSupplyCrates(-7.2, 12.4, 0.14, true);
    addGurney(-9.4, 11.4, Math.PI / 2);
    addOverturnedChair(-9.2, 7.6, -0.6, true);
    addWallClipboardRack(-13.86, 1.55, 7.5, Math.PI / 2);
    addOpenStorageLocker(-13.25, 2.85, Math.PI / 2);
    addVhsTapeProp('tape_02', 'TAPE 02: Intake Hallway', -13.12, 0.94, 2.85, -0.25);
    addBatteryProp('bat_reception_west', -10.5, 0.82, 7.6);
    const recArchiveOn = addWallLightSwitch(
      'sw_rec_archive',
      'circuit_rec_archive',
      -5.61,
      1.35,
      6.2,
      -Math.PI / 2,
      'Archive Room Light Switch'
    );
    addFlickerLight(-9.5, 3.3, 7.5, 38.0, 14, 4.0, true, {
      circuitId: 'circuit_rec_archive',
      initialOn: recArchiveOn,
      steady: true,
      decay: 0.52,
      color: 0xeef4fa,
      roomBounds: [{ minX: -14.0, maxX: -5.5, minZ: 2.0, maxZ: 13.5 }],
    });

    // Nurses' Station with Locked Swinging Door
    addWall(5.5, 2.0, 5.5, 6.9, 3.6, matPlaster);
    addWall(5.5, 9.1, 5.5, 13.5, 3.6, matPlaster);
    addSwingingDoor('door_nurses_station', 5.5, 8.0, 2.2, 'z', 'Nurses’ Station Door', {
      mat: matWood,
      locked: true,
      requiredItem: 'item_brass_key',
      hasViewport: true,
    });

    addDesk(10.5, 8.0, -Math.PI / 2, true);
    addMedicalCabinet(13.2, 4.5, -Math.PI / 2);
    addFilingCabinet(13.3, 11.4, -Math.PI / 2);
    addSupplyCrates(6.9, 12.4, -0.1, true);
    addOverturnedChair(9.1, 8.2, 0.4, false);
    addWallClipboardRack(13.86, 1.55, 8.0, -Math.PI / 2);
    addIvStand(8.2, 11.2);
    addNoteProp('note_04', 'Nurses’ Station Power Note', 10.4, 0.82, 7.5, 0.15);
    addBatteryProp('bat_nurses', 10.5, 0.82, 8.4);
    if (!state.inventoryItems.has('item_hydro_card')) {
      const card = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.012, 0.09)), matTapeLabel);
      card.position.set(10.6, 0.83, 8.0);
      root.add(card);
      registerInteractable(
        'item_hydro_card',
        'item',
        'Take Hydrotherapy Keycard',
        card,
        new THREE.Vector3(10.6, 0.85, 8.0),
        [0.48, 0.38, 0.48],
        'East Wing Access',
        'item_hydro_card'
      );
    }
    addFlickerLight(9.5, 3.3, 8.0, 34.0, 14, 4.5, true, {
      steady: true,
      decay: 0.55,
      color: 0xeef4fa,
      roomBounds: [{ minX: 5.5, maxX: 14.0, minZ: 2.0, maxZ: 13.5 }],
    });

    // Wall separating Lobby & North Isolation Corridor with Physical Ward Corridor Door
    addWall(-14, 2.0, -1.1, 2.0, 3.6, matPlaster);
    addWall(1.1, 2.0, 14, 2.0, 3.6, matPlaster);
    addSwingingDoor('swing_ward_corridor', 0, 2.0, 2.2, 'x', 'Isolation Ward Door', {
      mat: matWood,
      hasViewport: true,
    });

    // Isolation Corridor Locker (shifted south against partition so West door to The Cells stays unobstructed)
    addHidingLocker('locker_isolation_hall', -6.2, 1.42, Math.PI);
    addRadiator(-9.8, 1.72, 0);
    addRadiator(7.5, 1.72, 0);

    // Isolation Cells (101..104) + East Linen Closet with physical swinging doors!
    addWall(-7, -13, -7, -2, 3.6, matPlaster);
    addWall(-1, -13, -1, -2, 3.6, matPlaster);
    addWall(5, -13, 5, -2, 3.6, matPlaster);
    addWall(11.0, -13, 11.0, -2, 3.6, matPlaster);

    addWall(-14, -2, -11.2, -2, 3.6, matPlaster);
    addWall(-9.2, -2, -5.2, -2, 3.6, matPlaster);
    addWall(-3.2, -2, 1.2, -2, 3.6, matPlaster);
    addWall(3.2, -2, 7.2, -2, 3.6, matPlaster);
    addWall(9.2, -2, 11.6, -2, 3.6, matPlaster);
    addWall(13.4, -2, 14.0, -2, 3.6, matPlaster);

    addSwingingDoor('swing_cell_101', -10.2, -2, 2.0, 'x', 'Isolation Cell 101', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_cell_102', -4.2, -2, 2.0, 'x', 'Isolation Cell 102', { mat: matMetal, hasViewport: true, startOpen: true });
    addSwingingDoor('swing_cell_103', 2.2, -2, 2.0, 'x', 'Isolation Cell 103', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_cell_104', 8.2, -2, 2.0, 'x', 'Isolation Cell 104', { mat: matMetal, hasViewport: true });
    addSwingingDoor('swing_linen_closet', 12.5, -2, 1.8, 'x', 'Linen & Restraint Closet', { mat: matWood, hasViewport: true });

    // Inside East Linen Closet (dark until switched on)
    addMedicalCabinet(12.5, -11.8, 0);
    addSupplyCrates(12.5, -5.5, 0.15, true);
    addNoteProp('note_12', 'Mirrored Corridor Warning', 12.5, 0.04, -7.2, 0.2);
    addBatteryProp('bat_linen_closet', 12.5, 0.02, -9.2);
    const recClosetOn = addWallLightSwitch(
      'sw_rec_closet',
      'circuit_rec_closet',
      11.11,
      1.35,
      -3.5,
      Math.PI / 2,
      'Linen Closet Light Switch'
    );
    addFlickerLight(12.5, 3.3, -7.5, 34.0, 12, 4.0, true, {
      circuitId: 'circuit_rec_closet',
      initialOn: recClosetOn,
      steady: true,
      decay: 0.52,
      color: 0xeef4fa,
      roomBounds: [{ minX: 11.0, maxX: 14.0, minZ: -13.0, maxZ: -2.0 }],
    });

    // Isolation Corridor Switch & Overhead Fixtures (dark by default)
    const recIsoOn = addWallLightSwitch(
      'sw_rec_iso',
      'circuit_rec_iso',
      -1.65,
      1.35,
      1.89,
      Math.PI,
      'Isolation Corridor Light Switch'
    );
    const isoBounds: RoomLightBounds[] = [{ minX: -14.0, maxX: 11.0, minZ: -13.0, maxZ: 2.0 }];
    addFlickerLight(-5.0, 3.3, 0, 44.0, 18, 4.2, true, {
      circuitId: 'circuit_rec_iso',
      initialOn: recIsoOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: isoBounds,
    });
    addFlickerLight(4.5, 3.3, 0, 44.0, 18, 4.4, true, {
      circuitId: 'circuit_rec_iso',
      initialOn: recIsoOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: isoBounds,
    });

    addCot(-10.5, -8.5, 0);
    addIvStand(-8.5, -10.5);
    addSupplyCrates(-12.6, -11.6, 0.2, false);
    addOverturnedChair(-8.2, -5.5, 0.7, true);

    addCot(-4.0, -8.5, 0);
    addWheelchair(-2.3, -6.0, 2.2, true);
    addFilingCabinet(-6.3, -11.6, Math.PI / 2);
    addNoteProp('note_03', 'Elias’s Isolation Corridor Scratchpad', -4.0, 0.62, -8.3, 0.3);

    addCot(2.0, -8.5, 0);
    addMedicalCabinet(0.2, -12.2, 0);
    addWallShackles(2.0, 1.65, -12.82, 0);
    if (!state.inventoryItems.has('item_brass_key')) {
      const keyG = new THREE.Group();
      keyG.position.set(2.0, 0.61, -8.4);
      const bow = new THREE.Mesh(track(new THREE.TorusGeometry(0.035, 0.01, 6, 12)), matTapeLabel);
      bow.rotation.x = Math.PI / 2;
      const shaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.01, 0.11)), matTapeLabel);
      shaft.position.z = 0.07;
      keyG.add(bow, shaft);
      root.add(keyG);
      registerInteractable(
        'item_brass_key',
        'item',
        'Take Brass Wing Key',
        keyG,
        new THREE.Vector3(2.0, 0.65, -8.4),
        [0.48, 0.38, 0.48],
        'Opens Nurses’ Station',
        'item_brass_key'
      );
    }
    addNvMark(2.0, 1.7, -12.85, 0, ['IT WAITS WHEN', 'YOU LOOK AWAY'], 2.2, 0.9);

    addCot(8.2, -8.5, 0);
    addSupplyCrates(9.6, -11.6, -0.25, true);
    addWallShackles(8.2, 1.65, -12.82, 0);
    addVhsTapeProp('tape_03', 'TAPE 03: Night Rounds', 8.2, 0.03, -7.82, 0.4);
    addNvMark(8.2, 1.7, -12.85, 0, ['LIFT OVERRIDE:', '0408'], 2.0, 0.9);

    addDoorPortal(
      'door_reception_to_cells',
      -13.8,
      0,
      Math.PI / 2,
      'Patient Detention Block ("The Cells")',
      'Enter Barred Cell Block',
      'cells',
      matDarkMetal,
      false
    );

    addDoorPortal(
      'door_reception_to_gatehouse',
      0,
      13.3,
      0,
      'Main Exterior Gate [Sealed]',
      'Deadbolted from outside — cannot exit building',
      'gatehouse',
      matMetal,
      true
    );

    const infirmaryUnlocked = state.unlockedDoors.has('door_infirmary');
    addDoorPortal(
      'door_reception_to_infirmary',
      13.8,
      0,
      Math.PI / 2,
      'St. Jude Large Infirmary Door',
      infirmaryUnlocked
        ? 'Enter St. Jude Large Infirmary'
        : state.inventoryItems.has('item_hydro_card')
          ? 'Swipe East Wing Keycard'
          : 'Requires Keycard (Nurses’ Station)',
      'infirmary',
      matMetal,
      !infirmaryUnlocked
    );

    particles = addAtmosphericParticles(120, 26, 25, 0.4, 3.2, 0.035, 0.28);
    particleDriftY = -0.06;
  }

  // =========================================================================
  // ZONE 2B: PATIENT DETENTION BLOCK ("THE CELLS") — PRISON-STYLE WARDS
  // =========================================================================
  else if (zoneId === 'cells') {
    defaultSurface = 'concrete';
    fogDensity = 0.115;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-14.2, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -14, 14, matConcrete, true, 3.5);
    addWall(-16, -14, 16, -14, 3.5, matConcrete);
    addWall(-16, 14, 16, 14, 3.5, matConcrete);
    addWall(-16, -14, -16, 14, 3.5, matConcrete);
    addWall(16, -14, 16, 14, 3.5, matConcrete);

    addDoorPortal(
      'door_cells_to_reception',
      -15.8,
      0,
      Math.PI / 2,
      'Return to Main Reception',
      'Isolation Corridor',
      'reception',
      matDarkMetal,
      false
    );

    // Overhead cellblock conduit & steam pipes running down central guard aisle
    addCeilingConduit(-15.5, 1.2, 15.5, 1.2, 3.28);
    addCeilingConduit(-15.5, -1.2, 15.5, -1.2, 3.28);
    addCeilingConduit(-15.5, 0, 15.5, 0, 3.36);

    // West Guard Check-In Desk, Filing Cabinets, Hiding Locker & Intake Sheet
    addDesk(-12.6, -5.6, 0, true);
    addFilingCabinet(-15.3, -9.2, Math.PI / 2);
    addFilingCabinet(-15.3, -8.3, Math.PI / 2);
    addSupplyCrates(-14.8, -12.6, 0.16, true);
    addOverturnedChair(-12.6, -4.4, 0.4, false);
    addWallClipboardRack(-15.86, 1.55, -5.6, Math.PI / 2);
    addHidingLocker('locker_cells_west', -15.1, 5.4, Math.PI / 2);
    addNoteProp('note_20', 'Detention Block Intake Sheet', -12.8, 0.82, -5.5, 0.14);
    addBatteryProp('bat_cells_1', -12.1, 0.82, -5.7);

    // East Detention Inspection Bay (x = 11..16)
    addDesk(13.4, 6.2, -Math.PI / 2, true);
    addFilingCabinet(15.3, 9.6, -Math.PI / 2);
    addSupplyCrates(14.8, 12.6, -0.2, true);
    addGurney(13.4, -7.8, 0);
    addHidingLocker('locker_cells_east', 15.1, -4.4, -Math.PI / 2);
    addWallClipboardRack(15.86, 1.55, 6.2, -Math.PI / 2);

    // Partitions dividing 3 North Cells (P-01..P-03) and 3 South Cells (P-04..P-06)
    for (const px of [-10, -3, 4, 11]) {
      addWall(px, -14, px, -3, 3.5, matConcrete);
      addWall(px, 3, px, 14, 3.5, matConcrete);
    }

    // North Row Barred Cell Fronts (z = -3.0) + Hinged Barred Cell Doors
    addPrisonBarsSection(-10.0, -3.0, -7.4, -3.0, 3.5);
    addPrisonBarsSection(-5.6, -3.0, -3.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p01', -6.5, -3.0, 1.8, 'x', 'Cell P-01 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(-3.0, -3.0, -0.4, -3.0, 3.5);
    addPrisonBarsSection(1.4, -3.0, 4.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p02', 0.5, -3.0, 1.8, 'x', 'Cell P-02 Gate', {
      barred: true,
      startOpen: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(4.0, -3.0, 6.6, -3.0, 3.5);
    addPrisonBarsSection(8.4, -3.0, 11.0, -3.0, 3.5);
    addSwingingDoor('swing_cell_p03', 7.5, -3.0, 1.8, 'x', 'Cell P-03 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    // South Row Barred Cell Fronts (z = +3.0) + Hinged Barred Cell Doors
    addPrisonBarsSection(-10.0, 3.0, -7.4, 3.0, 3.5);
    addPrisonBarsSection(-5.6, 3.0, -3.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p04', -6.5, 3.0, 1.8, 'x', 'Cell P-04 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(-3.0, 3.0, -0.4, 3.0, 3.5);
    addPrisonBarsSection(1.4, 3.0, 4.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p05', 0.5, 3.0, 1.8, 'x', 'Cell P-05 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    addPrisonBarsSection(4.0, 3.0, 6.6, 3.0, 3.5);
    addPrisonBarsSection(8.4, 3.0, 11.0, 3.0, 3.5);
    addSwingingDoor('swing_cell_p06', 7.5, 3.0, 1.8, 'x', 'Cell P-06 Gate', {
      barred: true,
      ceilY: 3.5,
    });

    // Cell P-01 Props
    addPrisonBunk(-8.8, -10.5, 0);
    addPrisonToiletSink(-4.1, -13.1, 0);
    addWallShackles(-6.5, 1.65, -13.86, 0);
    addOverturnedChair(-5.6, -7.4, 0.65, true);
    addNvMark(-6.5, 1.7, -13.84, 0, ['PATIENT 408', 'NEVER SLEPT'], 2.2, 0.9);

    // Cell P-02 Props (ajar door, wheelchair & hidden spare battery)
    addPrisonBunk(-1.8, -10.5, 0);
    addPrisonToiletSink(2.9, -13.1, 0);
    addWheelchair(1.4, -7.8, 2.5, true);
    addWallShackles(0.5, 1.65, -13.86, 0);
    addBatteryProp('bat_cells_2', -1.8, 0.6, -10.2);

    // Cell P-03 Props (supply crates with hidden TAPE 10 on crate top)
    addPrisonBunk(5.2, -10.5, 0);
    addPrisonToiletSink(9.9, -13.1, 0);
    addHangingChain(7.5, 3.45, -9.2, 1.5);
    addSupplyCrates(9.4, -7.2, 0.3, false);
    addVhsTapeProp('tape_10', 'TAPE 10: Subject 408 Restraint Log', 9.4, 0.66, -7.2, 0.28);
    addNvMark(7.5, 1.7, -13.84, 0, ['SCRATCHES', 'INSIDE THE STONE'], 2.2, 0.9);

    // Cell P-04 Props (hidden TAPE 09 beside bunk + updated 8-reel NV clue)
    addPrisonBunk(-8.8, 10.5, Math.PI);
    addPrisonToiletSink(-4.1, 13.1, Math.PI);
    addWallShackles(-6.5, 1.65, 13.86, Math.PI);
    addOverturnedChair(-5.4, 7.6, -0.5, false);
    addVhsTapeProp('tape_09', 'TAPE 09: Cell Block Intake', -8.0, 0.02, 10.4, -0.35);
    addNvMark(-6.5, 1.7, 13.84, Math.PI, ['8 REELS', 'OR STAY BELOW'], 2.2, 0.9);

    // Cell P-05 Props
    addPrisonBunk(-1.8, 10.5, Math.PI);
    addPrisonToiletSink(2.9, 13.1, Math.PI);
    addMedicalCabinet(3.1, 7.4, -Math.PI / 2);
    addSupplyCrates(-1.6, 6.2, 0.22, false);

    // Cell P-06 Props
    addPrisonBunk(5.2, 10.5, Math.PI);
    addPrisonToiletSink(9.9, 13.1, Math.PI);
    addWallShackles(7.5, 1.65, 13.86, Math.PI);
    addOverturnedChair(8.6, 8.2, 1.1, true);
    addBatteryProp('bat_cells_3', 5.2, 0.6, 10.2);

    // Detention Block Light Switches (flush on walls, both OFF by default -> pitch black until flipped!)
    const cellsCorridorOn = addWallLightSwitch(
      'sw_cells_corridor',
      'circuit_cells_corridor',
      -15.89,
      1.35,
      -2.15,
      Math.PI / 2,
      'Detention Corridor Light Switch'
    );
    const cellsCorridorBounds: RoomLightBounds[] = [
      { minX: -16.0, maxX: 16.0, minZ: -3.2, maxZ: 3.2 },
      { minX: -16.0, maxX: -10.0, minZ: -14.0, maxZ: 14.0 },
      { minX: 11.0, maxX: 16.0, minZ: -14.0, maxZ: 14.0 },
    ];
    for (const [lx, spd] of [
      [-12.5, 3.6],
      [-5.0, 3.8],
      [2.5, 4.2],
      [12.5, 3.4],
    ] as const) {
      addFlickerLight(lx, 3.24, 0, 42.0, 15, spd, true, {
        circuitId: 'circuit_cells_corridor',
        initialOn: cellsCorridorOn,
        caged: true,
        steady: true,
        decay: 0.5,
        color: 0xf6ecdc,
        roomBounds: cellsCorridorBounds,
      });
    }

    const cellsBlockOn = addWallLightSwitch(
      'sw_cells_block',
      'circuit_cells_block',
      11.11,
      1.35,
      3.75,
      Math.PI / 2,
      'Cell Row Overhead Light Switch'
    );
    const cellsBlockBounds: RoomLightBounds[] = [
      { minX: -10.0, maxX: 11.0, minZ: -14.0, maxZ: -3.0 },
      { minX: -10.0, maxX: 11.0, minZ: 3.0, maxZ: 14.0 },
    ];
    for (const [cx, cz, spd] of [
      [-6.5, -8.5, 4.2],
      [0.5, -8.5, 4.4],
      [7.5, -8.5, 4.0],
      [-6.5, 8.5, 4.1],
      [0.5, 8.5, 4.5],
      [7.5, 8.5, 4.3],
    ] as const) {
      addFlickerLight(cx, 3.24, cz, 40.0, 13, spd, true, {
        circuitId: 'circuit_cells_block',
        initialOn: cellsBlockOn,
        caged: true,
        steady: true,
        decay: 0.5,
        color: 0xf6ecdc,
        roomBounds: cellsBlockBounds,
      });
    }

    particles = addAtmosphericParticles(130, 28, 24, 0.3, 3.2, 0.038, 0.28);
    particleDriftY = -0.05;
  }

  // =========================================================================
  // ZONE 3: ST. JUDE LARGE INFIRMARY WARD (COMPLETE ELECTRICAL BLACKOUT)
  // =========================================================================
  else if (zoneId === 'infirmary') {
    defaultSurface = 'tile';
    fogDensity = 0.12;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-13.8, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -16, 16, matLinoleum, true, 3.7);
    addWall(-16, -16, 16, -16, 3.7, matPlaster);
    addWall(-16, 16, 16, 16, 3.7, matPlaster);
    addWall(-16, -16, -16, 16, 3.7, matPlaster);
    addWall(16, -16, 16, 16, 3.7, matPlaster);
    addCeilingConduit(-15.5, -1.6, 15.5, -1.6, 3.42);
    addCeilingConduit(-15.5, 1.6, 15.5, 1.6, 3.42);

    addDoorPortal(
      'door_infirmary_to_reception',
      -15.8,
      0,
      Math.PI / 2,
      'Return to Main Reception',
      'Isolation Ward',
      'reception',
      matWood,
      false
    );

    // North-West Isolation & Curtain Ward (x = -16..-5.5, z = -16..-5.5) — complete blackout
    addWall(-16, -5.5, -5.5, -5.5, 3.7, matPlaster);
    addWall(-5.5, -16, -5.5, -11.6, 3.7, matPlaster);
    addWall(-5.5, -9.4, -5.5, -5.5, 3.7, matPlaster);
    addSwingingDoor('swing_infirmary_north', -5.5, -10.5, 2.2, 'z', 'Isolation Annex Door', {
      mat: matWood,
      hasViewport: true,
      ceilY: 3.7,
    });
    addCot(-12.5, -11.5, 0);
    addCot(-12.5, -8.2, 0);
    addFilingCabinet(-15.2, -14.8, Math.PI / 2);
    addSupplyCrates(-14.9, -6.5, 0.14, true);
    addOverturnedChair(-9.2, -11.4, 0.55, true);
    addHidingLocker('locker_infirmary_north', -6.6, -14.9, 0);
    addNoteProp('note_18', 'Curtain Wing Audio Log', -12.3, 0.62, -11.4, 0.2);
    addBatteryProp('bat_infirmary_2', -12.4, 0.62, -8.1);
    addNvMark(-15.85, 1.75, -10.5, Math.PI / 2, ['IT CRAWLS LOW', 'BENEATH BEDS 05-12', 'KILL YOUR LAMP'], 2.2, 0.95);

    // South-West Surgical Scrub & Key Bay (x = -16..-5.5, z = 5.5..16) — complete blackout
    addWall(-16, 5.5, -5.5, 5.5, 3.7, matTileWall);
    addWall(-5.5, 5.5, -5.5, 9.4, 3.7, matTileWall);
    addWall(-5.5, 11.6, -5.5, 16, 3.7, matTileWall);
    addSwingingDoor('swing_infirmary_scrub', -5.5, 10.5, 2.2, 'z', 'Surgical Scrub & Prep Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.7,
    });
    addDesk(-11.5, 12.2, 0, true);
    addMedicalCabinet(-15.1, 9.0, Math.PI / 2);
    addGurney(-14.6, 13.8, Math.PI / 2);
    addFilingCabinet(-9.0, 15.2, Math.PI);
    addWallClipboardRack(-15.86, 1.6, 12.2, Math.PI / 2);
    addHidingLocker('locker_infirmary_scrub', -6.6, 14.9, Math.PI);
    addNoteProp('note_17', 'Blackout Ward Airlock Log', -11.9, 0.82, 12.2, -0.15);
    addBatteryProp('bat_infirmary_1', -11.1, 0.82, 12.4);

    if (!state.inventoryItems.has('item_infirmary_key')) {
      const airlockKeyG = new THREE.Group();
      airlockKeyG.position.set(-11.4, 0.83, 11.95);
      const kBow = new THREE.Mesh(track(new THREE.TorusGeometry(0.04, 0.011, 6, 12)), matTapeLabel);
      kBow.rotation.x = Math.PI / 2;
      const kShaft = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.012, 0.12)), matTapeLabel);
      kShaft.position.z = 0.075;
      airlockKeyG.add(kBow, kShaft);
      root.add(airlockKeyG);
      registerInteractable(
        'item_infirmary_key',
        'item',
        'Take Hydrotherapy Airlock Key',
        airlockKeyG,
        new THREE.Vector3(-11.4, 0.86, 11.95),
        [0.52, 0.42, 0.52],
        'Unlocks East Hydrotherapy Airlock',
        'item_infirmary_key'
      );
    }

    // Main Central Infirmary Ward: 12 Additional Cots (14 total!) + Privacy Curtains & IV Stands
    const matCurtain = track(
      new THREE.MeshStandardMaterial({
        color: 0xc8c8c8,
        roughness: 0.94,
        metalness: 0.0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const wardBedCoords: Array<[number, number, number]> = [
      // North Ward Row (6 beds)
      [-2.2, -13.2, 0],
      [1.2, -13.2, 0],
      [4.6, -13.2, 0],
      [8.0, -13.2, 0],
      [-2.2, -6.4, Math.PI],
      [4.6, -6.4, Math.PI],
      // South Ward Row (6 beds)
      [-2.2, 13.2, Math.PI],
      [1.2, 13.2, Math.PI],
      [4.6, 13.2, Math.PI],
      [8.0, 13.2, Math.PI],
      [-2.2, 6.4, 0],
      [4.6, 6.4, 0],
    ];
    wardBedCoords.forEach(([bx, bz, rotY], idx) => {
      addCot(bx, bz, rotY);
      if (idx % 2 === 0) {
        addIvStand(bx + 1.05, bz);
      }
      // Privacy curtain panel suspended between adjacent cots
      if (idx < 3 || (idx >= 6 && idx < 9)) {
        const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(1.75, 2.1)), matCurtain);
        curtain.rotation.y = Math.PI / 2;
        curtain.position.set(bx + 1.7, 1.35, bz);
        root.add(curtain);
      }
    });

    // Bed #09 secret wheelchair + East Nurses' Island + extra ward clutter
    addWheelchair(1.2, -6.4, 0.45, true);
    addGurney(12.2, -12.6, 0);
    addMedicalCabinet(15.2, -9.2, -Math.PI / 2);
    addSupplyCrates(14.5, 11.4, -0.2, true);
    addFilingCabinet(15.2, 13.6, -Math.PI / 2);
    addOverturnedChair(8.4, 6.5, 0.8, true);
    addRadiator(14.6, -3.6, -Math.PI / 2);
    addDesk(10.8, -5.5, -Math.PI / 2, true);
    addNoteProp('note_19', 'Cemetery Pier Gate Escape Note', 10.7, 0.82, -5.3, 0.2);
    addHidingLocker('locker_infirmary_east', 14.9, 6.8, -Math.PI / 2);

    // St. Jude Ward Breaker Box on the east wall of Surgical Scrub (faces +X into Main Ward)
    const wardBreakerSolved = state.solvedPuzzles.has('ward_breaker');
    const wardBreakerG = new THREE.Group();
    wardBreakerG.position.set(-5.32, 1.45, 7.4);
    wardBreakerG.rotation.y = Math.PI / 2;
    const wbCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 1.22, 0.26)), matMetal);
    const wbDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 1.08, 0.06)), matDarkMetal);
    wbDoor.position.z = 0.13;
    const wbIndicator = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.06, 0.04)),
      track(new THREE.MeshBasicMaterial({ color: wardBreakerSolved ? 0xf2f2f2 : 0x383838 }))
    );
    wbIndicator.position.set(0, 0.44, 0.16);
    wardBreakerG.add(wbCab, wbDoor, wbIndicator);
    root.add(wardBreakerG);

    // Maintenance tag mounted right above Ward Breaker Box
    const wbTagCanvas = document.createElement('canvas');
    wbTagCanvas.width = 256;
    wbTagCanvas.height = 96;
    const wbCtx = wbTagCanvas.getContext('2d');
    if (wbCtx) {
      wbCtx.fillStyle = '#141414';
      wbCtx.fillRect(0, 0, 256, 96);
      wbCtx.strokeStyle = '#d4d4d4';
      wbCtx.lineWidth = 4;
      wbCtx.strokeRect(4, 4, 248, 88);
      wbCtx.fillStyle = '#f2f2f2';
      wbCtx.font = 'bold 20px monospace';
      wbCtx.textAlign = 'center';
      wbCtx.fillText('WARD RELAY BUS', 128, 34);
      wbCtx.font = '18px monospace';
      wbCtx.fillText('I UP · II UP · III DN', 128, 66);
    }
    const wbTagTex = track(new THREE.CanvasTexture(wbTagCanvas));
    wbTagTex.colorSpace = THREE.SRGBColorSpace;
    const wbTag = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.86, 0.32)),
      track(new THREE.MeshBasicMaterial({ map: wbTagTex }))
    );
    wbTag.position.set(-5.36, 2.3, 7.4);
    wbTag.rotation.y = Math.PI / 2;
    root.add(wbTag);

    registerInteractable(
      'puzzle_ward_breaker',
      'breaker',
      'St. Jude Ward Breaker Box',
      wardBreakerG,
      new THREE.Vector3(-5.24, 1.45, 7.4),
      [0.9, 1.6, 1.2],
      wardBreakerSolved ? 'Ward Lights Energized' : 'Restore Power to Ward Light Switches',
      'ward_breaker'
    );

    // Ward Light Switches (flush on walls, all OFF by default, require Ward Breaker Box)
    const wardMainOn = addWallLightSwitch(
      'sw_ward_main',
      'circuit_ward_main',
      -5.39,
      1.35,
      6.1,
      Math.PI / 2,
      'Main Ward Light Switch',
      'ward_breaker'
    );
    const wardMainBounds: RoomLightBounds[] = [
      { minX: -5.5, maxX: 16.0, minZ: -16.0, maxZ: 16.0 },
      { minX: -16.0, maxX: -5.5, minZ: -5.5, maxZ: 5.5 },
    ];
    for (const [lx, lz, spd] of [
      [1.2, -10.2, 3.4],
      [9.5, -10.2, 4.2],
      [1.2, 10.2, 3.8],
      [9.5, 10.2, 4.6],
      [-3.5, 0.0, 3.9],
      [9.5, 0.0, 4.1],
    ] as const) {
      addFlickerLight(lx, 3.5, lz, 48.0, 15, spd, true, {
        circuitId: 'circuit_ward_main',
        initialOn: wardMainOn,
        steady: true,
        decay: 0.48,
        color: 0xeef4fa,
        roomBounds: wardMainBounds,
      });
    }

    const wardNorthOn = addWallLightSwitch(
      'sw_ward_north',
      'circuit_ward_north',
      -5.61,
      1.35,
      -8.5,
      -Math.PI / 2,
      'Isolation Annex Light Switch',
      'ward_breaker'
    );
    addFlickerLight(-10.5, 3.5, -10.5, 40.0, 12.5, 4.4, true, {
      circuitId: 'circuit_ward_north',
      initialOn: wardNorthOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: [{ minX: -16.0, maxX: -5.5, minZ: -16.0, maxZ: -5.5 }],
    });

    const wardScrubOn = addWallLightSwitch(
      'sw_ward_scrub',
      'circuit_ward_scrub',
      -5.61,
      1.35,
      12.4,
      -Math.PI / 2,
      'Surgical Scrub Light Switch',
      'ward_breaker'
    );
    addFlickerLight(-10.8, 3.5, 10.8, 40.0, 12.5, 4.1, true, {
      circuitId: 'circuit_ward_scrub',
      initialOn: wardScrubOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: [{ minX: -16.0, maxX: -5.5, minZ: 5.5, maxZ: 16.0 }],
    });

    const hydroAirlockOpen = state.unlockedDoors.has('door_infirmary_to_hydro');
    addDoorPortal(
      'door_infirmary_to_hydro',
      15.8,
      0,
      Math.PI / 2,
      'Hydrotherapy Airlock Door',
      hydroAirlockOpen
        ? 'Enter Hydrotherapy Wing'
        : state.inventoryItems.has('item_infirmary_key')
          ? 'Unlock with Hydrotherapy Airlock Key'
          : 'Locked (Search SW Scrub Room for Key)',
      'hydrotherapy',
      matMetal,
      !hydroAirlockOpen
    );

    particles = addAtmosphericParticles(150, 30, 30, 0.35, 3.3, 0.038, 0.3);
    particleDriftY = -0.05;
  }

  // =========================================================================
  // ZONE 4: HYDROTHERAPY & OBSERVATION WING
  // =========================================================================
  else if (zoneId === 'hydrotherapy') {
    defaultSurface = 'tile';
    fogDensity = 0.11;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-11.8, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-14, 14, -14, 14, matLinoleum, true, 3.8);
    addWall(-14, -14, 14, -14, 3.8, matTileWall);
    addWall(-14, 14, 14, 14, 3.8, matTileWall);
    addWall(-14, -14, -14, 14, 3.8, matTileWall);
    addWall(14, -14, 14, 14, 3.8, matTileWall);
    addCeilingConduit(-13.5, -2.0, 13.5, -2.0, 3.52);
    addCeilingConduit(-13.5, 2.0, 13.5, 2.0, 3.52);

    addDoorPortal(
      'door_hydro_to_infirmary',
      -13.8,
      0,
      Math.PI / 2,
      'Return to Large Infirmary',
      'St. Jude Ward',
      'infirmary',
      matMetal,
      false
    );

    // Observation Booth with Swinging Door & Cracked Observation Glass Window
    addWall(-14, -9.5, -7.5, -9.5, 3.8, matTileWall);
    addWall(-5.3, -9.5, -3.8, -9.5, 3.8, matTileWall);
    addWall(-0.2, -9.5, 4.0, -9.5, 3.8, matTileWall);
    // Low sill + upper lintel around observation window (x = -3.8..-0.2)
    addWall(-3.8, -9.5, -0.2, -9.5, 1.05, matTileWall);
    const obsHeader = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 1.35, 0.22)), matTileWall);
    obsHeader.position.set(-2.0, 3.125, -9.5);
    root.add(obsHeader);
    const obsGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9fb2b4,
        roughness: 0.25,
        metalness: 0.15,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const obsGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(3.56, 1.4)), obsGlassMat);
    obsGlass.position.set(-2.0, 1.75, -9.5);
    root.add(obsGlass);
    // Subtle diagonal crack lines etched across the observation glass
    for (const [cx, cy, rot, len] of [
      [-1.4, 1.85, 0.62, 0.95],
      [-1.18, 1.55, -0.45, 0.72],
      [-1.62, 1.98, 1.15, 0.48],
    ] as const) {
      const crack = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.014, 0.02)), matDarkMetal);
      crack.position.set(cx, cy, -9.49);
      crack.rotation.z = rot;
      root.add(crack);
    }
    // Pale pressed hand silhouette on inner observation glass (used in Tape 04 playback)
    const handSilG = new THREE.Group();
    handSilG.position.set(-2.1, 1.62, -9.54);
    const palmMat = track(new THREE.MeshBasicMaterial({ color: 0xcfd5d0, transparent: true, opacity: 0.78 }));
    const palm = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.14, 0.01)), palmMat);
    handSilG.add(palm);
    for (let fi = -2; fi <= 2; fi++) {
      const fLen = fi === -2 ? 0.075 : 0.115 - Math.abs(fi) * 0.012;
      const finger = new THREE.Mesh(track(new THREE.BoxGeometry(0.018, fLen, 0.01)), palmMat);
      finger.position.set(fi * 0.024, 0.09 + fLen * 0.4, 0);
      finger.rotation.z = -fi * 0.08;
      handSilG.add(finger);
    }
    handSilG.visible = false;
    root.add(handSilG);
    obsHandSilhouette = handSilG;
    colliders.push({ minX: -3.9, maxX: -0.1, minZ: -9.66, maxZ: -9.34, active: true });

    addSwingingDoor('swing_obs_booth', -6.4, -9.5, 2.2, 'x', 'Observation Booth Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
    });
    addDesk(-1.5, -11.5, 0, true);
    addMedicalCabinet(-12.5, -13.2, 0);
    addFilingCabinet(-10.5, -13.2, 0);
    addSupplyCrates(-13.1, -10.8, 0.2, true);
    addOverturnedChair(-1.4, -12.6, 0.35, false);
    addWallClipboardRack(-8.5, 1.6, -13.86, 0);
    addNoteProp('note_06', 'Documentary Crew Call Sheet', -1.2, 0.82, -11.4, 0.2);
    addNoteProp('note_16', 'Samir’s Sub-Basement Escape Sketch', -2.05, 0.82, -11.45, -0.22);
    addNvMark(0.2, 1.85, -13.85, 0, ['BREAKERS:', 'I UP · II DN · III UP', 'LIFT: 0408'], 2.4, 1.0);
    addFlickerLight(-2.0, 3.4, -11.5, 30.0, 13, 4.8, true, {
      steady: true,
      decay: 0.55,
      color: 0xeef4fa,
      roomBounds: [{ minX: -14.0, maxX: 4.0, minZ: -14.0, maxZ: -9.5 }],
    });

    // 3 Hydrotherapy Immersion Tubs + Rippled Dark Water + IV stands
    waterUniforms = { uTime: { value: 0 } };
    const tubWaterMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x090c0e,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    tubWaterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 4.5 + uTime * 2.2) * 0.012
                       + cos(position.y * 5.2 - uTime * 1.9) * 0.012;
        `
      );
    };
    const tubSpots = [
      [-6.5, -3.5],
      [-1.0, -3.5],
      [-6.5, 4.5],
    ];
    for (const [tx, tz] of tubSpots) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      const outer = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.82, 1.2)), matTileWall);
      outer.position.y = 0.41;
      const basin = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.08, 0.92)), matDarkMetal);
      basin.position.y = 0.8;
      const tubWater = new THREE.Mesh(track(new THREE.PlaneGeometry(1.86, 0.88, 12, 8)), tubWaterMat);
      tubWater.rotation.x = -Math.PI / 2;
      tubWater.position.y = 0.845;
      extraWaterMeshes.push(tubWater);
      const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8)), matMetal);
      faucet.position.set(-0.95, 0.96, 0);
      tg.add(outer, basin, tubWater, faucet);
      root.add(tg);
      colliders.push({ minX: tx - 1.15, maxX: tx + 1.15, minZ: tz - 0.65, maxZ: tz + 0.65, active: true });
      addIvStand(tx + 1.35, tz);
    }

    addHidingLocker('locker_hydro_chamber', 3.1, -7.8, -Math.PI / 2);
    addGurney(2.6, -4.2, 0);
    addSupplyCrates(2.8, 12.6, -0.15, true);
    addRadiator(-8.0, 5.2, 0);
    addDesk(-1.0, 4.5, Math.PI / 2, true);
    addNoteProp('note_05', 'Breaker Relay Field Sketch', -1.0, 0.82, 4.8, -0.2);
    addBatteryProp('bat_hydro', -11.0, 0.02, 4.5);
    addWheelchair(-4.0, 4.0, 1.2, true);

    // Cold Shower & Immersion Annex (South-West Partition — dark until wall switch flipped)
    addWall(-14, 6.2, -4.5, 6.2, 3.8, matTileWall);
    addWall(-4.5, 6.2, -4.5, 8.9, 3.8, matTileWall);
    addWall(-4.5, 11.1, -4.5, 14.0, 3.8, matTileWall);
    addSwingingDoor('swing_shower_annex', -4.5, 10.0, 2.2, 'z', 'Cold Shower Annex Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
    });
    addWall(-10.5, 6.2, -10.5, 10.5, 2.6, matTileWall);
    addHidingLocker('locker_hydro_south', -6.0, 13.1, Math.PI);
    addOpenStorageLocker(-13.25, 7.1, Math.PI / 2);
    addSupplyCrates(-12.9, 13.0, 0.1, false);
    addOverturnedChair(-7.4, 7.5, -0.8, true);
    addVhsTapeProp('tape_04', 'TAPE 04: The Tank Session', -13.12, 0.94, 7.1, 0.25);
    addNoteProp('note_13', 'Drainage Pipe Echoes', -12.2, 0.04, 11.5, 0.35);
    addHangingChain(-8.5, 3.7, 10.5, 1.6);
    const hydroShowerOn = addWallLightSwitch(
      'sw_hydro_shower',
      'circuit_hydro_shower',
      -4.61,
      1.35,
      12.0,
      -Math.PI / 2,
      'Cold Shower Annex Light Switch'
    );
    addFlickerLight(-9.5, 3.4, 10.5, 40.0, 12.5, 4.5, true, {
      circuitId: 'circuit_hydro_shower',
      initialOn: hydroShowerOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: [{ minX: -14.0, maxX: -4.5, minZ: 6.2, maxZ: 14.0 }],
    });

    const hydroMainBounds: RoomLightBounds[] = [
      { minX: -14.0, maxX: 4.0, minZ: -9.5, maxZ: 6.2 },
      { minX: -4.5, maxX: 4.0, minZ: 6.2, maxZ: 14.0 },
    ];
    addFlickerLight(-4.5, 3.5, 0.5, 34.0, 16, 3.2, true, {
      steady: true,
      decay: 0.55,
      color: 0xeef4fa,
      roomBounds: hydroMainBounds,
    });
    addFlickerLight(2.0, 3.5, 3.0, 30.0, 14, 5.0, true, {
      steady: true,
      decay: 0.55,
      color: 0xeef4fa,
      roomBounds: hydroMainBounds,
    });

    // East Service Lift Lobby with heavy swinging door
    addWall(4.0, -14, 4.0, -1.2, 3.8, matTileWall);
    addWall(4.0, 1.2, 4.0, 14, 3.8, matTileWall);
    addSwingingDoor('swing_lift_lobby', 4.0, 0, 2.4, 'z', 'Service Lift Lobby Door', {
      mat: matMetal,
      hasViewport: true,
      ceilY: 3.8,
      startOpen: true,
    });
    addFilingCabinet(5.2, -13.2, 0);
    addFilingCabinet(6.0, -13.2, 0);
    addSupplyCrates(12.6, 12.6, 0.2, true);
    addGurney(12.2, -8.5, 0);
    addFlickerLight(9.0, 3.5, 0, 1.2, 11, 5.1, true);

    const breakerGroup = new THREE.Group();
    breakerGroup.position.set(9.0, 1.45, -13.7);
    const bCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.25, 0.28)), matMetal);
    const bDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 1.12, 0.06)), matDarkMetal);
    bDoor.position.z = 0.14;
    breakerGroup.add(bCab, bDoor);
    root.add(breakerGroup);

    const breakerSolved = state.solvedPuzzles.has('hydro_breaker');
    registerInteractable(
      'puzzle_hydro_breaker',
      'breaker',
      'Hydrotherapy Breaker Cabinet',
      breakerGroup,
      new THREE.Vector3(9.0, 1.45, -13.5),
      [1.2, 1.6, 0.9],
      breakerSolved ? 'Lift Relay Energized' : 'Configure 3 Power Relays',
      'hydro_breaker'
    );

    const liftUnlocked = state.unlockedDoors.has('door_basement_lift');
    addDoorPortal(
      'door_hydro_to_basement',
      13.8,
      0,
      Math.PI / 2,
      'Sub-Basement Service Lift',
      !breakerSolved
        ? 'No Power (Check Breaker Cabinet)'
        : liftUnlocked
          ? 'Descend to Flooded Sub-Basement'
          : 'Requires Override Code (0408)',
      'basement',
      matMetal,
      !liftUnlocked || !breakerSolved
    );

    const liftKp = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.24)), matMetal);
    liftKp.position.set(13.65, 1.35, 1.9);
    root.add(liftKp);
    registerInteractable(
      'keypad_basement_lift',
      'keypad',
      'Service Lift Override Keypad',
      liftKp,
      new THREE.Vector3(13.6, 1.35, 1.9),
      [0.7, 0.8, 0.7],
      !breakerSolved
        ? 'Relay Offline (Restore Breaker Power First)'
        : liftUnlocked
          ? 'Unlocked (0408)'
          : 'Enter 4-Digit Override Code',
      'door_basement_lift'
    );

    particles = addAtmosphericParticles(130, 26, 26, 0.3, 3.4, 0.04, 0.3);
    particleDriftY = 0.12;
  }

  // =========================================================================
  // ZONE 4: FLOODED SUB-BASEMENT & BOILER TUNNELS (COMPLETE BLACKOUT)
  // =========================================================================
  else if (zoneId === 'basement') {
    defaultSurface = 'water';
    fogDensity = 0.132;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(-13.5, 1.65, 0);
    spawnYaw = -Math.PI / 2;

    addFloorCeiling(-16, 16, -16, 16, matConcrete, true, 3.5);
    addWall(-16, -16, 16, -16, 3.5, matConcrete);
    addWall(-16, 16, -10.8, 16, 3.5, matConcrete);
    addWall(-8.2, 16, 16, 16, 3.5, matConcrete);
    addWall(-16, -16, -16, 16, 3.5, matConcrete);
    addWall(16, -16, 16, 16, 3.5, matConcrete);

    // Secret Sewer Tunnel Room off the South-West Sub-Basement (x = -12.8..-6.2, z = 16.0..25.0)
    const sewerOpen = Boolean(state.soundOverloadDone);
    addFloorCeiling(-12.8, -6.2, 16.0, 25.0, matConcrete, true, 3.1);
    surfaceZones.push({ minX: -12.8, maxX: -6.2, minZ: 16.0, maxZ: 25.0, surface: 'water' });
    addWall(-12.8, 16.0, -12.8, 25.0, 3.1, matConcrete);
    addWall(-6.2, 16.0, -6.2, 25.0, 3.1, matConcrete);
    addWall(-12.8, 25.0, -6.2, 25.0, 3.1, matMetal);
    addWall(-12.8, 16.0, -10.8, 16.0, 3.1, matConcrete);
    addWall(-8.2, 16.0, -6.2, 16.0, 3.1, matConcrete);

    // Sewer drainage floor grates & arched ribs
    for (let gz = 17.5; gz <= 23.5; gz += 2.0) {
      const grate = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.04, 1.1)), matDarkMetal);
      grate.position.set(-9.5, 0.11, gz);
      const archL = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.0, 0.24)), matDarkMetal);
      archL.position.set(-12.6, 1.5, gz);
      const archR = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.0, 0.24)), matDarkMetal);
      archR.position.set(-6.4, 1.5, gz);
      root.add(grate, archL, archR);
    }

    addSwingingDoor('swing_secret_sewer', -9.5, 16.0, 2.6, 'x', 'Concealed Sewer Door', {
      mat: matMetal,
      locked: !sewerOpen,
      hasViewport: true,
      ceilY: 3.1,
      startOpen: sewerOpen,
    });
    secretSewerDoor = swingingDoors[swingingDoors.length - 1];
    if (!sewerOpen) {
      secretSewerDoor.interactable.subLabel = 'Samir Map Clue — Unbolts on CCTV Surge';
    }

    const sewerBeacon = new THREE.PointLight(0xffffff, sewerOpen ? 2.2 : 0, 11, 1.5);
    sewerBeacon.position.set(-9.5, 2.75, 20.5);
    root.add(sewerBeacon);
    sewerEmergencyLight = sewerBeacon;

    const outfallG = new THREE.Group();
    outfallG.position.set(-9.5, 1.35, 24.75);
    const outfallFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.5, 0.24)), matDarkMetal);
    const outfallBars = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 2.1, 0.12)), matMetal);
    outfallG.add(outfallFrame, outfallBars);
    root.add(outfallG);
    registerInteractable(
      'sewer_tunnel_exit',
      'sewer_exit',
      'Descend Storm Sewer Culvert',
      outfallG,
      new THREE.Vector3(-9.5, 1.35, 24.6),
      [2.2, 2.4, 0.9],
      'Enter Underground Partially-Flooded Tunnel',
      'sewer_tunnel_exit'
    );

    waterUniforms = { uTime: { value: 0 } };
    const wMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x060606,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    wMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 1.6 + uTime * 2.1) * 0.015
                       + cos(position.y * 1.9 - uTime * 1.7) * 0.015;
        `
      );
    };
    const wGeo = track(new THREE.PlaneGeometry(31.8, 31.8, 36, 36));
    waterMesh = new THREE.Mesh(wGeo, wMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.09;
    root.add(waterMesh);

    const sewerWaterGeo = track(new THREE.PlaneGeometry(6.5, 8.95, 10, 14));
    const sewerWater = new THREE.Mesh(sewerWaterGeo, wMat);
    sewerWater.rotation.x = -Math.PI / 2;
    sewerWater.position.set(-9.5, 0.09, 20.48);
    root.add(sewerWater);
    extraWaterMeshes.push(sewerWater);

    addDoorPortal(
      'door_basement_to_hydro',
      -15.8,
      0,
      Math.PI / 2,
      'Service Lift Up',
      'Return to Hydrotherapy Wing',
      'hydrotherapy',
      matMetal,
      false
    );

    addWall(-6, -10, -4, -3.5, 3.5, matConcrete);
    addWall(-6, 3.5, -4, 10, 3.5, matConcrete);
    addWall(4, -10, 6, -3.5, 3.5, matConcrete);
    addWall(4, 3.5, 6, 10, 3.5, matConcrete);

    // Steel Hiding Lockers along tunnels
    addHidingLocker('locker_basement_west', -14.8, -8.5, Math.PI / 2);
    addHidingLocker('locker_basement_east', 14.8, 2.5, -Math.PI / 2);

    const addBoilerUnit = (bx: number, bz: number, valveId: string, valveLabel: string, turned: boolean) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.9, 0.9, 2.3, 12)), matMetal);
      tank.position.y = 1.25;
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 8)), matDarkMetal);
      pipe.position.set(0.95, 1.2, 0);
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.035, 8, 14)), matTapeLabel);
      wheel.rotation.y = Math.PI / 2;
      wheel.rotation.x = turned ? Math.PI * 1.5 : 0;
      wheel.position.set(1.08, 1.25, 0);
      bg.add(tank, pipe, wheel);
      root.add(bg);
      colliders.push({ minX: bx - 1.0, maxX: bx + 1.0, minZ: bz - 1.0, maxZ: bz + 1.0, active: true });
      boilerValves.push({ id: valveId, mesh: wheel, currentRotX: wheel.rotation.x, targetRotX: wheel.rotation.x });

      registerInteractable(
        valveId,
        'valve',
        turned ? `${valveLabel} [Open]` : `Turn ${valveLabel}`,
        wheel,
        new THREE.Vector3(bx + 1.08, 1.25, bz),
        [0.9, 1.0, 0.9],
        turned ? 'Pressure Bled' : 'Steam Drain Manifold',
        valveId
      );
    };

    const vp = state.valveProgress;
    addBoilerUnit(0, -12.2, 'valve_b', 'Valve B (North Boiler)', vp >= 1);
    addBoilerUnit(12.2, -9.0, 'valve_c', 'Valve C (East Sump)', vp >= 2);
    addBoilerUnit(-1.0, 12.2, 'valve_a', 'Valve A (South Trunk)', vp >= 3);

    for (let x = -12; x <= 12; x += 6) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 30, 8)), matDarkMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, 3.1, 0);
      root.add(pipe);
    }
    addHangingChain(-8, 3.5, -2.5, 1.8);
    addHangingChain(2, 3.5, 2.8, 1.5);
    addHangingChain(8, 3.5, -2.8, 1.9);

    const crate1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate1.position.set(2.2, 0.375, -13.5);
    root.add(crate1);
    colliders.push({ minX: 1.7, maxX: 2.7, minZ: -14.0, maxZ: -13.0, active: true });
    addNoteProp('note_07', 'Sub-Basement Valve Sequence', 2.2, 0.76, -13.5, 0.25);

    const crate2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate2.position.set(13.8, 0.375, -5.0);
    root.add(crate2);
    colliders.push({ minX: 13.3, maxX: 14.3, minZ: -5.5, maxZ: -4.5, active: true });
    addBatteryProp('bat_basement_1', 13.8, 0.76, -4.6);

    addOpenStorageLocker(-15.25, -3.2, Math.PI / 2);
    addVhsTapeProp('tape_05', 'TAPE 05: Below Waterline', -15.12, 0.94, -3.2, -0.4);

    const crate3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.75, 0.9)), matWood);
    crate3.position.set(-4.0, 0.375, 13.5);
    root.add(crate3);
    colliders.push({ minX: -4.5, maxX: -3.5, minZ: 13.0, maxZ: 14.0, active: true });
    addNoteProp('note_08', 'Torn Notebook Page (Mara)', -4.0, 0.76, 13.5, 0.1);
    addBatteryProp('bat_basement_2', -3.7, 0.76, 13.5);

    addOpenStorageLocker(7.2, 15.2, Math.PI);
    addVhsTapeProp('tape_06', 'TAPE 06: Crew Log', 7.2, 0.94, 15.07, 0.7);
    addNoteProp('note_14', 'Elias’s Dropped Field Card', -9.2, 0.12, 8.2, -0.4);
    addBatteryProp('bat_basement_catwalk', -9.6, 0.12, 8.6);
    addHidingLocker('locker_basement_south', -14.8, 10.2, Math.PI / 2);

    // Denser industrial basement clutter along walls/bays
    addSupplyCrates(-14.6, -14.2, 0.25, true);
    addSupplyCrates(14.5, -14.4, -0.3, true);
    addFilingCabinet(-15.2, 14.4, Math.PI / 2);
    addMedicalCabinet(15.2, -1.5, -Math.PI / 2);
    addOverturnedChair(2.6, 13.8, -0.6, true);
    addCeilingConduit(-15.2, -5.5, 15.2, -5.5, 3.18);
    addCeilingConduit(-15.2, 5.5, 15.2, 5.5, 3.18);

    addNvMark(0, 1.8, -15.85, 0, ['DRAIN ORDER:', 'B -> C -> A'], 2.2, 0.9);
    addNvMark(-9.5, 1.85, 15.85, 0, ['SECRET SEWER', 'TUNNEL ->'], 2.2, 0.9);
    addNvMark(15.85, 1.8, 0, Math.PI / 2, ['HIDE IN LOCKERS', 'KILL YOUR LAMP'], 2.2, 0.9);

    // Single caged overhead boiler room lamp (ON by default, casting one soft glow pool onto the water)
    addFlickerLight(0, 3.24, -4.5, 5.4, 15, 2.4, true, {
      caged: true,
      initialOn: true,
      steady: true,
      decay: 1.3,
      color: 0xf4eee4,
    });

    const vaultUnlocked = state.solvedPuzzles.has('basement_valves');
    addDoorPortal(
      'door_basement_to_vault',
      15.8,
      10.5,
      Math.PI / 2,
      'CCTV Room Hatch',
      vaultUnlocked ? 'Descend to CCTV Security Room' : 'Flooded Lockup (Drain Valves B -> C -> A)',
      'vault',
      matMetal,
      !vaultUnlocked
    );

    particles = addAtmosphericParticles(160, 30, 30, 0.25, 3.2, 0.055, 0.34);
    particleDriftY = 0.22;
  }

  // =========================================================================
  // ZONE 5: CCTV SECURITY & INCIDENT SCREENING ROOM (BLACKOUT + PROJECTOR RIG)
  // =========================================================================
  else if (zoneId === 'vault') {
    defaultSurface = 'concrete';
    fogDensity = 0.095;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, 18.0);
    spawnYaw = 0;

    // Main CCTV Screening Hall + Ante-Chamber Vestibule (z = 11.5..19.8)
    addFloorCeiling(-11, 11, -4, 11.5, matConcrete, true, 3.6);
    addFloorCeiling(-3.6, 3.6, 11.5, 19.8, matConcrete, true, 3.4);

    // Ante-Chamber walls & Blast Door into CCTV Screening Hall
    addWall(-3.6, 19.8, 3.6, 19.8, 3.4, matConcrete);
    addWall(-3.6, 11.5, -3.6, 19.8, 3.4, matConcrete);
    addWall(3.6, 11.5, 3.6, 19.8, 3.4, matConcrete);
    addWall(-11, 11.5, -1.2, 11.5, 3.6, matConcrete);
    addWall(1.2, 11.5, 11, 11.5, 3.6, matConcrete);
    addSwingingDoor('swing_vault_ante', 0, 11.5, 2.4, 'x', 'CCTV Room Blast Door', {
      mat: matMetal,
      hasViewport: true,
      startOpen: true,
    });
    vaultAnteDoor = swingingDoors[swingingDoors.length - 1];
    addMedicalCabinet(-2.9, 15.6, Math.PI / 2);
    addMedicalCabinet(2.9, 15.6, -Math.PI / 2);
    addSupplyCrates(-2.8, 12.6, 0.15, false);
    addFilingCabinet(2.9, 13.0, -Math.PI / 2);
    const vaultAnteOn = addWallLightSwitch(
      'sw_vault_ante',
      'circuit_vault_ante',
      -3.49,
      1.35,
      17.4,
      Math.PI / 2,
      'Ante-Chamber Light Switch'
    );
    addFlickerLight(0, 3.18, 15.8, 36.0, 12, 4.1, true, {
      circuitId: 'circuit_vault_ante',
      initialOn: vaultAnteOn,
      caged: true,
      steady: true,
      decay: 0.5,
      color: 0xf6ecdc,
      roomBounds: [{ minX: -3.6, maxX: 3.6, minZ: 11.5, maxZ: 19.8 }],
    });

    addWall(-11, -4, -11, 11.5, 3.6, matConcrete);
    addWall(11, -4, 11, 11.5, 3.6, matConcrete);
    addWall(-11, -4, 11, -4, 3.6, matConcrete);

    // Main Projection Screen centered on North Wall (z = -3.76)
    const screenFrame = new THREE.Mesh(track(new THREE.BoxGeometry(6.7, 3.42, 0.16)), matDarkMetal);
    screenFrame.position.set(0, 1.92, -3.84);
    projectionScreenMat = track(new THREE.MeshBasicMaterial({ color: 0x161616 }));
    const projScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(6.35, 3.1)), projectionScreenMat);
    projScreen.position.set(0, 1.92, -3.74);
    root.add(screenFrame, projScreen);

    // Overhead Film Projector Housing above Central Console
    const projBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.36, 0.85)), matDarkMetal);
    projBox.position.set(0, 3.25, 2.0);
    const projLens = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 0.3, 10)), matMetal);
    projLens.rotation.x = Math.PI / 2;
    projLens.position.set(0, 3.22, 1.5);
    root.add(projBox, projLens);

    // Real Overhead Projector Spotlight + Screen Bounce Light + Volumetric Beam Cone
    const projOn = Boolean(state.cctvActivated);
    projectorSpot = new THREE.SpotLight(0xf6f6f6, projOn ? 17.5 : 0, 22, Math.PI / 4.2, 0.55, 1.1);
    projectorSpot.position.set(0, 3.22, 1.45);
    projectorSpot.target.position.set(0, 1.92, -3.74);
    root.add(projectorSpot, projectorSpot.target);

    projectorBounceLight = new THREE.PointLight(0xebebeb, projOn ? 3.6 : 0, 18, 1.25);
    projectorBounceLight.position.set(0, 1.95, -2.5);
    root.add(projectorBounceLight);

    const beamGeo = track(new THREE.ConeGeometry(2.75, 5.35, 24, 1, true));
    beamGeo.rotateX(-Math.PI / 2);
    const beamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.055,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    projectorBeamMesh = new THREE.Mesh(beamGeo, beamMat);
    projectorBeamMesh.position.set(0, 2.57, -1.145);
    projectorBeamMesh.lookAt(0, 1.92, -3.74);
    projectorBeamMesh.visible = projOn;
    root.add(projectorBeamMesh);

    // 12 Wall-Mounted CRT TVs flanking the Main Projection Screen (all turn ON simultaneously)
    crtScreenMat = track(new THREE.MeshBasicMaterial({ color: 0x090909 }));
    for (let row = 0; row < 2; row++) {
      for (const cx of [-8.4, -6.5, -4.6, 4.6, 6.5, 8.4]) {
        const cy = 1.15 + row * 1.05;
        const crtBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.82, 0.68)), matDarkMetal);
        crtBody.position.set(cx, cy, -3.55);
        const screen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.64)), crtScreenMat);
        screen.position.set(cx, cy, -3.2);
        root.add(crtBody, screen);
        crtScreens.push(screen);
      }
    }

    // CCTV Master Console & Incident Recordings Deck
    const consoleG = new THREE.Group();
    consoleG.position.set(0, 0, 2.0);
    const pedestal = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.95, 0.95)), matDarkMetal);
    pedestal.position.y = 0.475;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.24, 0.56)), matMetal);
    deck.position.set(0, 1.07, 0);
    const slot = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.06, 0.05)), matTapeLabel);
    slot.position.set(0, 1.09, 0.29);
    const consoleScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.06)), crtScreenMat);
    consoleScreen.position.set(0, 1.31, -0.1);
    consoleScreen.rotation.x = -0.25;
    consoleG.add(pedestal, deck, slot, consoleScreen);
    root.add(consoleG);
    colliders.push({ minX: -0.85, maxX: 0.85, minZ: 1.48, maxZ: 2.52, active: true });

    registerInteractable(
      'master_broadcast_deck',
      'master_deck',
      state.cctvActivated
        ? 'CCTV System [ACTIVE]'
        : 'Turn On CCTV & Retrieve Incident Recordings',
      deck,
      new THREE.Vector3(0, 1.1, 2.0),
      [1.3, 1.0, 1.15],
      state.cctvActivated ? 'Wall Monitors & Screening Active' : 'Incident 408 Screening Console',
      'master_broadcast_deck'
    );

    // East Acoustic Rack: "SOUND ON / MAX VOLUME" Emergency Button
    const ampG = new THREE.Group();
    ampG.position.set(7.2, 0, 3.6);
    ampG.rotation.y = -Math.PI / 3;
    const ampRack = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.45, 0.65)), matDarkMetal);
    ampRack.position.y = 0.725;
    const speakerGrill = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.58, 0.06)), matMetal);
    speakerGrill.position.set(0, 0.45, 0.34);
    const btnBezel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.2, 0.09, 14)), matMetal);
    btnBezel.rotation.x = Math.PI / 2;
    btnBezel.position.set(0, 1.16, 0.35);
    soundButtonCapMat = track(new THREE.MeshBasicMaterial({ color: 0xe0e0e0 }));
    const btnCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14)), soundButtonCapMat);
    btnCap.rotation.x = Math.PI / 2;
    btnCap.position.set(0, 1.16, 0.4);

    // Sign plaque on Acoustic Rack
    const btnSignCanvas = document.createElement('canvas');
    btnSignCanvas.width = 256;
    btnSignCanvas.height = 64;
    const bctx = btnSignCanvas.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#111111';
      bctx.fillRect(0, 0, 256, 64);
      bctx.strokeStyle = '#efefef';
      bctx.lineWidth = 4;
      bctx.strokeRect(4, 4, 248, 56);
      bctx.fillStyle = '#ffffff';
      bctx.font = 'bold 20px monospace';
      bctx.textAlign = 'center';
      bctx.fillText('SOUND ON / MAX VOL', 128, 40);
    }
    const btnSignTex = track(new THREE.CanvasTexture(btnSignCanvas));
    btnSignTex.colorSpace = THREE.SRGBColorSpace;
    const btnSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.9, 0.22)),
      track(new THREE.MeshBasicMaterial({ map: btnSignTex }))
    );
    btnSign.position.set(0, 0.92, 0.35);
    ampG.add(ampRack, speakerGrill, btnBezel, btnCap, btnSign);
    root.add(ampG);
    colliders.push({ minX: 6.5, maxX: 7.9, minZ: 2.9, maxZ: 4.3, active: true });

    soundButtonBeaconLight = new THREE.PointLight(0xffffff, projOn ? 2.4 : 0, 9.5, 1.5);
    soundButtonBeaconLight.position.set(7.0, 2.2, 3.6);
    root.add(soundButtonBeaconLight);

    registerInteractable(
      'btn_sound_overload',
      'sound_overload',
      'SOUND ON / MAX VOLUME',
      btnCap,
      new THREE.Vector3(7.0, 1.16, 3.6),
      [1.2, 1.3, 1.2],
      'Emergency Acoustic Overload Switch',
      'btn_sound_overload'
    );

    addDesk(-6.5, 6.0, Math.PI / 2, true);
    addOpenStorageLocker(-10.35, 0.8, Math.PI / 2);
    addFilingCabinet(-10.3, 4.4, Math.PI / 2);
    addFilingCabinet(-10.3, 5.3, Math.PI / 2);
    addSupplyCrates(-9.6, 10.2, 0.18, true);
    addOverturnedChair(-1.4, 3.4, 0.7, false);
    addOverturnedChair(1.8, 3.8, -0.5, true);
    addSupplyCrates(9.6, 10.2, -0.22, true);
    addFilingCabinet(10.3, 0.8, -Math.PI / 2);
    addCeilingConduit(-6.0, -3.2, -6.0, 11.2, 3.36);
    addCeilingConduit(6.0, -3.2, 6.0, 11.2, 3.36);
    addVhsTapeProp('tape_07', 'TAPE 07: Incident 408', -10.22, 0.94, 0.8, 0.15);
    addNoteProp('note_09', 'Samir’s Screening Console Note', -6.4, 0.82, 6.3, -0.2);

    addDesk(6.5, 7.6, -Math.PI / 2, true);
    addNoteProp('note_10', 'Elias’s Acoustic Overload Plan', 6.4, 0.82, 7.5, 0.1);
    addBatteryProp('bat_vault', 6.4, 0.82, 7.95);

    addNvMark(0, 2.2, 11.35, Math.PI, ['OVERLOAD AUDIO ->', 'FLEE TO SEWER DOOR'], 2.6, 0.85);

    const vaultWorkOn = addWallLightSwitch(
      'sw_vault_work',
      'circuit_vault_work',
      -1.85,
      1.35,
      11.39,
      Math.PI,
      'Screening Hall Work Light Switch'
    );
    const vaultHallBounds: RoomLightBounds[] = [{ minX: -11.0, maxX: 11.0, minZ: -4.0, maxZ: 11.5 }];
    addFlickerLight(-5.5, 3.45, 7.0, 44.0, 16, 4.1, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(5.5, 3.45, 7.0, 44.0, 16, 4.6, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(-5.5, 3.45, 0.4, 42.0, 16, 4.3, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: vaultHallBounds,
    });
    addFlickerLight(5.5, 3.45, 0.4, 42.0, 16, 4.5, true, {
      circuitId: 'circuit_vault_work',
      initialOn: vaultWorkOn,
      steady: true,
      decay: 0.5,
      color: 0xeef4fa,
      roomBounds: vaultHallBounds,
    });

    addDoorPortal(
      'door_vault_to_basement',
      0,
      19.6,
      0,
      'Return to Flooded Sub-Basement',
      'Boiler Tunnels & Secret Sewer',
      'basement',
      matMetal,
      false
    );

    particles = addAtmosphericParticles(120, 20, 24, 0.3, 3.3, 0.04, 0.25);
    particleDriftY = 0.08;
  }

  // =========================================================================
  // ZONE 7: FLOODED UNDERGROUND STORM SEWER CULVERT
  // =========================================================================
  else if (zoneId === 'sewer') {
    defaultSurface = 'water';
    fogDensity = 0.105;
    ambientIntensity = 0;
    spawnPos = new THREE.Vector3(0, 1.65, -20.5);
    spawnYaw = Math.PI; // Faces straight down +Z toward exit ladder shaft

    addFloorCeiling(-2.5, 2.5, -26.5, 26.5, matConcrete, true, 3.4);
    addWall(-2.5, -26.5, -2.5, 26.5, 3.4, matConcrete);
    addWall(2.5, -26.5, 2.5, 26.5, 3.4, matConcrete);
    addWall(-2.5, -26.5, 2.5, -26.5, 3.4, matMetal);
    addWall(-2.5, 26.5, 2.5, 26.5, 3.4, matConcrete);

    // Concrete tunnel ribs & overhead sewer pipes
    for (let sz = -22; sz <= 22; sz += 4.4) {
      for (const side of [-2.28, 2.28]) {
        const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 3.4, 0.36)), matDarkMetal);
        rib.position.set(side, 1.7, sz);
        root.add(rib);
      }
      const beam = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.26, 0.36)), matDarkMetal);
      beam.position.set(0, 3.28, sz);
      root.add(beam);
    }
    for (const px of [-1.4, 1.4]) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 52, 8)), matMetal);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, 2.95, 0);
      root.add(pipe);
    }

    // Partially-flooded runoff water plane (shin-deep dark undulating water)
    waterUniforms = { uTime: { value: 0 } };
    const swMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x060606,
        roughness: 0.76,
        metalness: 0.04,
        envMapIntensity: 0,
        transparent: true,
        opacity: 0.9,
      })
    );
    swMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = waterUniforms!.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        transformed.z += sin(position.x * 2.1 + uTime * 2.8) * 0.018
                       + cos(position.y * 2.4 - uTime * 2.2) * 0.018;
        `
      );
    };
    const swGeo = track(new THREE.PlaneGeometry(4.8, 52.8, 12, 64));
    waterMesh = new THREE.Mesh(swGeo, swMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.22;
    root.add(waterMesh);

    // Side storm-drain ledges (slightly above waterline along walls)
    for (const cx of [-2.05, 2.05]) {
      const curb = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.28, 52.0)), matConcrete);
      curb.position.set(cx, 0.14, 0);
      root.add(curb);
    }

    // Vertical Steel Exit Ladder & Overhead Manhole Shaft at South End (z = 24.4)
    const ladderOpen = state.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING;
    const ladderG = new THREE.Group();
    ladderG.position.set(0, 0, 25.4);
    for (const rx of [-0.28, 0.28]) {
      const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 3.4, 8)), matMetal);
      rail.position.set(rx, 1.7, 0);
      ladderG.add(rail);
    }
    for (let ry = 0.4; ry <= 3.1; ry += 0.34) {
      const rung = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8)), matTapeLabel);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, ry, 0);
      ladderG.add(rung);
    }
    // Overhead manhole shaft ring
    const shaftRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.78, 0.78, 0.25, 16)), matDarkMetal);
    shaftRing.position.set(0, 3.32, -0.45);
    ladderG.add(shaftRing);

    if (!ladderOpen) {
      // Heavy welded grate bars sealing the hatch when < 7 tapes recovered
      for (const ang of [-0.65, 0.65]) {
        const sealBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.09, 0.09)), matDarkMetal);
        sealBar.position.set(0, 3.18, -0.45);
        sealBar.rotation.y = ang;
        ladderG.add(sealBar);
      }
    } else {
      const shaftGlow = new THREE.Mesh(track(new THREE.CircleGeometry(0.66, 14)), matBulbOn);
      shaftGlow.rotation.x = Math.PI / 2;
      shaftGlow.position.set(0, 3.24, -0.45);
      ladderG.add(shaftGlow);
    }
    root.add(ladderG);

    registerInteractable(
      'ladder_sewer_escape',
      'sewer_ladder',
      ladderOpen ? 'Climb Vertical Escape Ladder' : 'Manhole Hatch Welded Shut [Need 7/8 Tapes]',
      ladderG,
      new THREE.Vector3(0, 1.4, 24.85),
      [2.2, 2.8, 1.6],
      ladderOpen ? 'Climb Out to Memorial Graveyard' : 'Sealed — Collect at Least 7/8 Tapes to Unbolt',
      ladderOpen ? 'open' : 'sealed'
    );

    // Cage lights spaced along the sewer spine toward the exit shaft
    for (const lz of [-18, -8, 2, 12, 23.5]) {
      addFlickerLight(0, 3.1, lz, lz > 20 ? 2.4 : 1.05, lz > 20 ? 15 : 11, 3.5 + Math.random() * 2.5, true);
    }

    particles = addAtmosphericParticles(140, 4.5, 50, 0.35, 3.1, 0.048, 0.32);
    particleDriftY = -0.18;
  }

  return {
    zoneId,
    root,
    spawnPos,
    spawnYaw,
    defaultSurface,
    surfaceZones,
    colliders,
    interactables,
    swingingDoors,
    lockers,
    nvMarks,
    flickerLights,
    lightSwitches,
    displaceableProps,
    particles,
    particleDriftY,
    waterMesh,
    extraWaterMeshes,
    waterUniforms,
    crtScreens,
    crtScreenMat,
    projectionScreenMat,
    projectorSpot,
    projectorBounceLight,
    projectorBeamMesh,
    vaultAnteDoor,
    soundButtonBeaconLight,
    soundButtonCapMat,
    secretSewerDoor,
    sewerEmergencyLight,
    escapeGateCollider: undefined,
    escapePortalMesh: undefined,
    pierGateCollider,
    pierGateGroup,
    pierGateTargetX,
    gateLeftPivot,
    gateRightPivot,
    gateCurrentAngle,
    gateTargetAngle,
    cryptReliquaryLid,
    cryptLidOpen,
    escapeBoatGroup,
    arrivalBoatGroup,
    boilerValves,
    obsHandSilhouette,
    fogDensity,
    ambientIntensity,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
