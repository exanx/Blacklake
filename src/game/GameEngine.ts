import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BinauralAudioEngine } from './binauralAudio';
import { HorrorDirector } from './horrorDirector';
import {
  CHAPTER_CARDS,
  DIFFICULTY_CONFIG,
  DIRECTORS_PASS_CODE,
  DIRECTORS_PASS_STORAGE_KEY,
  NOTES,
  normalizeDifficulty,
  REQUIRED_TAPES_FOR_GOOD_ENDING,
  SAVE_STORAGE_KEY,
  TAPES,
} from './storyData';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import { SurgeryVideoController } from './surgeryVideo';
import {
  ActiveModal,
  ChapterCardData,
  EndingId,
  FloorSurface,
  GameSettings,
  HudSnapshot,
  MutantState,
  OnboardingTipData,
  SaveData,
  ZoneId,
} from './types';
import { VhsRenderPipeline } from './vhsRenderer';
import {
  AabbCollider,
  buildMutantEntity,
  buildStalkerEntity,
  buildZoneWorld,
  BuiltZone,
  HidingLocker,
  SwingingDoor,
  WorldInteractable,
} from './worldBuilder';

const _forwardVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _rayCenter = new THREE.Vector2(0, 0);

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onContextLost: (lost: boolean) => void;
  onSettingsSync?: (settings: GameSettings) => void;
}

export class GameEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly vhsPipeline: VhsRenderPipeline;
  private readonly textures: ProceduralTextureSet;
  public readonly audio: BinauralAudioEngine;
  private readonly director: HorrorDirector;
  private readonly raycaster = new THREE.Raycaster();

  private readonly camcorderSpot: THREE.SpotLight;
  private readonly camcorderSpillSpot: THREE.SpotLight;
  private readonly camcorderFillLight: THREE.PointLight;
  private readonly camcorderTarget = new THREE.Object3D();
  private readonly ambientLight: THREE.HemisphereLight;
  private readonly outdoorEnvironment: THREE.Texture;
  private readonly entityGroup: THREE.Group;
  private readonly mutantGroup: THREE.Group;
  private readonly surgeryVideo: SurgeryVideoController;

  // Live 3D Tape Playback Preview Resources (shares primary WebGL context)
  private previewScene: THREE.Scene | null = null;
  private previewCamera: THREE.PerspectiveCamera | null = null;
  private previewAmbient: THREE.HemisphereLight | null = null;
  private previewSpot: THREE.SpotLight | null = null;
  private previewFill: THREE.PointLight | null = null;
  private previewSpotTarget: THREE.Object3D | null = null;
  private previewEntity: THREE.Group | null = null;
  private previewMutant: THREE.Group | null = null;
  private previewPartner: THREE.Group | null = null;
  private previewZone: BuiltZone | null = null;
  private previewZoneId: ZoneId | null = null;
  private previewLightsBlackout = 1.0;

  private currentZone: BuiltZone | null = null;
  private settings: GameSettings;

  // Player & Runtime State
  private isPlaying = false;
  private isPaused = false;
  private pointerLocked = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private zoneId: ZoneId = 'gatehouse';
  private playerPos = new THREE.Vector3(0, 1.65, 13.2);
  private yaw = 0;
  private pitch = 0;
  private prevYawForBank = 0;
  private rollBank = 0;
  private bobPhase = 0;
  private stepDistAccum = 0;
  private sprintExhausted = false;
  private sprintFovOffset = 0;

  private battery = 100;
  private sanity = 100;
  private spareCells = 2;
  private batteryReloading = false;
  private batteryReloadTimer = 0;
  private readonly batteryReloadDuration = 2.5;
  private batteryReloadStartPct = 0;
  private preReloadFlashlight = true;
  private preReloadNightVision = false;
  private flashlightOn = true;
  private nightVisionOn = false;
  private zoomLevel = 1.0;
  private targetZoom = 1.0;
  private stamina = 100;
  private elapsedTapeSeconds = 0;

  private activeLocker: HidingLocker | null = null;
  private lockerSlitBlend = 0;
  private lastSanityWarp = 0;

  private collectedTapes = new Set<string>();
  private watchedTapes = new Set<string>();
  private collectedNotes = new Set<string>();
  private inventoryItems = new Set<string>();
  private unlockedDoors = new Set<string>();
  private solvedPuzzles = new Set<string>();
  private visitedChapters = new Set<ZoneId>();
  private breakerState: [boolean, boolean, boolean] = [false, true, false];
  private wardBreakerState: [boolean, boolean, boolean] = [false, false, false];
  private activeLightSwitches = new Set<string>();
  private valveProgress = 0;
  private scaresEndured = 0;
  private escapeActive = false;
  private escapeTimer = 55.0;
  private cctvActivated = false;
  private surgeryPlaybackTimer = 0;
  private vaultDoorGrowlPlayed = false;
  private vaultBreachTriggered = false;
  private vaultBreachWaitingTurn = false;
  private vaultBreachTurnTimer = 0;
  private soundOverloadActive = false;
  private soundOverloadTimer = 10.0;
  private soundOverloadLastWholeSec = 10;
  private soundOverloadDone = false;
  private mutantState: MutantState = 'idle';
  private mutantPos = new THREE.Vector3(0, 0, 14);
  private mutantStepTimer = 0;
  private sewerSealedDeathTimer = 0;
  private graveyardEscapeActive = false;
  private boatDepartureActive = false;
  private boatDepartureTimer = 0;
  private subBasementIncidentDone = false;
  private pendingTape05Incident = false;
  private tape05IncidentPhase: 'none' | 'flicker' | 'approach' = 'none';
  private tape05IncidentTimer = 0;
  private lightLockoutTimer = 0;
  private incidentStepTimer = 0;
  private incidentPos = new THREE.Vector3();
  private incidentFlickerMult = 1.0;
  private completed = false;
  private endingId?: EndingId;
  private directorsPass = false;
  private pendingGateTransitionTimer = 0;
  private autosaveAccum = 0;

  // Narrative & Feedback Overlays
  private prologueActive = false;
  private prologueTimer = 0;
  private prologueCaption: string | null = null;
  private chapterCard: ChapterCardData | null = null;
  private chapterCardTimer = 0;
  private blackoutBanner: string | null = null;
  private blackoutBannerTimer = 0;
  private blackoutFlashTimer = 0;
  private onboardingStep = -1;
  private onboardingStepTimer = 0;

  private activeWhisper: string | null = null;
  private activeWhisperTimer = 0;
  private cutBanner: string | null = null;
  private cutBannerTimer = 0;
  private manualCutTear = 0;
  private hoveredInteractable: WorldInteractable | null = null;

  private keys = new Set<string>();
  private touchMoveF = 0;
  private touchMoveR = 0;
  private touchSprinting = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;
  private raycastAccum = 0;
  private frameId = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = {
      ...initialSettings,
      difficulty: normalizeDifficulty(initialSettings.difficulty),
    };
    this.callbacks = callbacks;

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.directorsPass = this.loadStoredDirectorsPass();
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060606);
    this.scene.fog = new THREE.FogExp2(0x060606, 0.09);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.outdoorEnvironment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.outdoorEnvironment;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 65);
    this.vhsPipeline = new VhsRenderPipeline(width / height);
    this.textures = createProceduralTextures(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    this.audio = new BinauralAudioEngine();
    this.audio.setMasterVolume(this.settings.masterVolume);
    this.director = new HorrorDirector();

    this.raycaster.layers.set(1);
    this.raycaster.far = 3.2;

    // Lighting rig (0 indoor ambient when unlit; bounded bounce when switched room lights are ON)
    this.ambientLight = new THREE.HemisphereLight(0xe4e8f0, 0x3c3c3c, 0.08);
    this.scene.add(this.ambientLight);

    // High-output halogen camcorder beam: strong long-throw cone + wide bounce spill + crisp close rim
    this.camcorderSpot = new THREE.SpotLight(
      0xfff4e0,
      28.0,
      58,
      Math.PI / 2.85,
      0.72,
      1.18
    );
    this.camcorderSpot.castShadow = !this.isSoftwareGl;
    this.camcorderSpot.shadow.mapSize.set(1024, 1024);
    this.camcorderSpot.shadow.bias = -0.0004;
    this.camcorderSpot.shadow.normalBias = 0.02;
    this.scene.add(this.camcorderSpot);
    this.scene.add(this.camcorderTarget);
    this.camcorderSpot.target = this.camcorderTarget;

    this.camcorderSpillSpot = new THREE.SpotLight(
      0xf0eadc,
      5.4,
      24,
      Math.PI / 1.95,
      0.96,
      1.35
    );
    this.camcorderSpillSpot.castShadow = false;
    this.camcorderSpillSpot.target = this.camcorderTarget;
    this.scene.add(this.camcorderSpillSpot);

    this.camcorderFillLight = new THREE.PointLight(0xfff2dd, 0.95, 5.5, 1.7);
    this.scene.add(this.camcorderFillLight);

    // Entity silhouette + dedicated 3D Mutant creature
    this.entityGroup = buildStalkerEntity();
    this.entityGroup.visible = false;
    this.scene.add(this.entityGroup);

    this.mutantGroup = buildMutantEntity();
    this.mutantGroup.visible = false;
    this.scene.add(this.mutantGroup);

    this.surgeryVideo = new SurgeryVideoController(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    // Load preview backdrop zone (Gatehouse)
    this.loadZone('gatehouse', false);

    this.bindEvents();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.startLoop();
  }

  private handleBeforeUnload = () => {
    this.saveCheckpoint();
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('beforeunload', this.handleBeforeUnload);
    window.addEventListener('pagehide', this.handleBeforeUnload);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleCanvasMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  public handleViewportResize(): void {
    this.handleResize();
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.vhsPipeline.updateInternalSize(width / height);
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handlePointerLockError = () => {
    this.pointerLocked = false;
    this.emitHud();
  };

  public requestPointerLock(): void {
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement === canvas) return;

    const nav = navigator as unknown as { userActivation?: { isActive: boolean } };
    if (nav.userActivation && !nav.userActivation.isActive) {
      return;
    }

    try {
      const result = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Ignore iframe/gesture pointer lock rejections; drag-to-look remains active
        });
      }
    } catch {
      // Fallback drag-to-look remains active if iframe blocks pointer lock
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore exit errors
    }
  }

  private handleCanvasMouseDown = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    this.audio.resume();

    if (this.prologueActive) {
      this.skipPrologue();
      return;
    }

    if (e.button === 2) {
      this.targetZoom = this.targetZoom > 1.3 ? 1.0 : 2.2;
      this.audio.playUiSound('click');
      return;
    }

    if (e.button === 0) {
      if (!this.pointerLocked) {
        this.requestPointerLock();
        this.draggingLook = true;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
      }
      if (this.activeLocker) {
        this.exitLocker();
        return;
      }
      if (this.hoveredInteractable) {
        this.interactWith(this.hoveredInteractable);
      }
    }
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;
    const sens = 0.0021 * this.settings.mouseSensitivity;
    let dx = 0;
    let dy = 0;
    if (this.pointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.draggingLook) {
      dx = e.clientX - this.lastPointerX;
      dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      dx *= 1.15;
      dy *= 1.15;
    } else {
      return;
    }

    if (this.activeLocker) {
      const baseYaw = this.activeLocker.lookYaw;
      this.yaw = THREE.MathUtils.clamp(this.yaw - dx * sens, baseYaw - 0.45, baseYaw + 0.45);
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.32, 0.32);
    } else {
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens,
        -Math.PI * 0.43,
        Math.PI * 0.43
      );
    }
  };

  private handleMouseUp = () => {
    this.draggingLook = false;
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.isPlaying) return;
    this.keys.add(e.code);

    if (e.code === 'Escape') {
      if (this.boatDepartureActive || this.pendingGateTransitionTimer > 0) return;
      if (!this.isPaused) {
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'pause' });
      }
      return;
    }

    if (this.prologueActive) {
      if (e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        this.skipPrologue();
      }
      return;
    }

    if (this.boatDepartureActive || this.pendingGateTransitionTimer > 0) return;

    if (e.code === 'Tab' || e.code === 'KeyT') {
      e.preventDefault();
      if (!this.isPaused) {
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'tape_deck' });
      }
      return;
    }

    if (e.code === 'KeyJ') {
      e.preventDefault();
      if (!this.isPaused) {
        this.setPaused(true);
        this.callbacks.onOpenModal({ type: 'archive' });
      }
      return;
    }

    if (this.isPaused) return;

    if (e.code === 'KeyF') {
      this.toggleFlashlight();
    } else if (e.code === 'KeyN') {
      this.toggleNightVision();
    } else if (e.code === 'KeyZ') {
      this.toggleZoom();
    } else if (e.code === 'KeyR') {
      this.reloadBatteryCell();
    } else if (e.code === 'KeyE' || e.code === 'Space') {
      this.triggerPrimaryInteract();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public setTouchMove(moveRight: number, moveForward: number, sprinting: boolean): void {
    this.touchMoveR = THREE.MathUtils.clamp(moveRight, -1, 1);
    this.touchMoveF = THREE.MathUtils.clamp(moveForward, -1, 1);
    this.touchSprinting = sprinting;
  }

  public applyTouchLookDelta(dx: number, dy: number): void {
    if (!this.isPlaying || this.isPaused || this.prologueActive) return;
    this.audio.resume();
    const sens = 0.0036 * this.settings.mouseSensitivity;
    if (this.activeLocker) {
      const baseYaw = this.activeLocker.lookYaw;
      this.yaw = THREE.MathUtils.clamp(this.yaw - dx * sens, baseYaw - 0.45, baseYaw + 0.45);
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -0.32, 0.32);
    } else {
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens,
        -Math.PI * 0.43,
        Math.PI * 0.43
      );
    }
  }

  public toggleFlashlight(): void {
    if (!this.isPlaying || this.isPaused || this.pendingGateTransitionTimer > 0) return;
    if (this.batteryReloading) {
      this.audio.playUiSound('locked');
      this.showWhisper('Swapping battery cell — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.tape05IncidentPhase === 'flicker' || this.lightLockoutTimer > 0) {
      this.flashlightOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Camcorder optics overloaded — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.directorsPass || this.battery > 0) {
      this.flashlightOn = !this.flashlightOn;
      this.audio.playUiSound('flashlight_toggle');
      this.saveCheckpoint();
    } else {
      this.flashlightOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Battery depleted. Reload a spare cell.');
    }
    this.emitHud();
  }

  private isIrUnlocked(): boolean {
    return (
      this.visitedChapters.has('reception') ||
      this.graveyardEscapeActive ||
      (this.zoneId !== 'gatehouse' && this.zoneId !== 'graveyard')
    );
  }

  public toggleNightVision(): void {
    if (!this.isPlaying || this.isPaused || this.pendingGateTransitionTimer > 0) return;
    if (!this.isIrUnlocked()) {
      this.nightVisionOn = false;
      this.syncNvVisibility();
      this.audio.playUiSound('locked');
      this.showWhisper('IR Night Vision locked — enter the sanatorium first.');
      this.emitHud();
      return;
    }
    if (this.batteryReloading) {
      this.audio.playUiSound('locked');
      this.showWhisper('Swapping battery cell — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.tape05IncidentPhase === 'flicker' || this.lightLockoutTimer > 0) {
      this.nightVisionOn = false;
      this.syncNvVisibility();
      this.audio.playUiSound('locked');
      this.showWhisper('Camcorder optics overloaded — wait a moment.');
      this.emitHud();
      return;
    }
    if (this.directorsPass || this.battery > 0) {
      this.nightVisionOn = !this.nightVisionOn;
      this.audio.playUiSound('nv_toggle');
      this.syncNvVisibility();
      this.saveCheckpoint();
    } else {
      this.nightVisionOn = false;
      this.audio.playUiSound('locked');
      this.showWhisper('Battery depleted. Reload a spare cell.');
    }
    this.emitHud();
  }

  public toggleZoom(): void {
    if (!this.isPlaying || this.isPaused || this.pendingGateTransitionTimer > 0) return;
    this.targetZoom = this.targetZoom > 1.3 ? 1.0 : 2.2;
    this.audio.playUiSound('click');
    this.emitHud();
  }

  public triggerPrimaryInteract(): void {
    if (!this.isPlaying || this.isPaused || this.pendingGateTransitionTimer > 0) return;
    this.audio.resume();
    if (this.prologueActive) {
      this.skipPrologue(false);
      return;
    }
    if (this.activeLocker) {
      this.exitLocker();
    } else if (this.hoveredInteractable) {
      this.interactWith(this.hoveredInteractable);
    }
  }

  public skipPrologue(fromUserGesture = true): void {
    if (!this.prologueActive) return;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.pitch = 0;
    this.onboardingStep = 0;
    this.onboardingStepTimer = 9.0;
    this.triggerChapterCard('gatehouse');
    this.showWhisper('Blacklake Pier, Oct 24 1986. Check the guard booth & east boathouse shed.');
    if (fromUserGesture) {
      this.requestPointerLock();
    }
    this.emitHud();
  }

  public dismissOnboardingTip(): void {
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;
    this.emitHud();
  }

  public nextOnboardingTip(): void {
    if (this.onboardingStep < 0) return;
    if (this.onboardingStep >= 2) {
      this.onboardingStep = -1;
      this.onboardingStepTimer = 0;
    } else {
      this.onboardingStep += 1;
      this.onboardingStepTimer = 9.5;
    }
    this.emitHud();
  }

  private triggerChapterCard(zoneId: ZoneId): void {
    if (this.visitedChapters.has(zoneId)) return;
    this.visitedChapters.add(zoneId);
    this.chapterCard = CHAPTER_CARDS[zoneId];
    this.chapterCardTimer = 3.6;
    this.audio.playUiSound('chapter_sting');
    this.emitHud();
  }

  private loadStoredDirectorsPass(): boolean {
    try {
      const raw = localStorage.getItem(DIRECTORS_PASS_STORAGE_KEY);
      return raw === 'true' || raw === '1';
    } catch {
      return false;
    }
  }

  public isDirectorsPassActive(): boolean {
    return this.directorsPass;
  }

  private grantDirectorsPassTapes(): void {
    for (const tape of TAPES) {
      this.collectedTapes.add(tape.id);
    }
    if (this.currentZone) {
      for (const item of this.currentZone.interactables) {
        if (item.kind === 'tape' && !item.collected) {
          item.collected = true;
          item.mesh.visible = false;
          item.hitBox.layers.disableAll();
        }
      }
    }
  }

  public setDirectorsPass(enabled: boolean): void {
    this.directorsPass = enabled;
    try {
      localStorage.setItem(DIRECTORS_PASS_STORAGE_KEY, enabled ? 'true' : 'false');
    } catch {
      // Ignore storage quota issues
    }
    if (enabled) {
      this.grantDirectorsPassTapes();
      this.battery = 100;
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
      this.sanity = 100;
      this.entityGroup.visible = false;
      this.lastSanityWarp = 0;
      this.blackoutBanner = null;
      this.blackoutFlashTimer = 0;
      this.pendingTape05Incident = false;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentFlickerMult = 1.0;
      this.audio.playUiSound('unlock');
      if (this.isPlaying) {
        this.showWhisper(
          'Director’s Pass active: all 8 VHS tapes unlocked, unlimited battery & no hallucinations.'
        );
      }
    } else {
      this.audio.playUiSound('click');
      if (this.isPlaying) {
        this.showWhisper('Director’s Pass disabled.');
      }
    }
    this.saveCheckpoint();
    this.emitHud();
  }

  public redeemDirectorCode(code: string): boolean {
    if (code.trim().toLowerCase() === DIRECTORS_PASS_CODE) {
      this.setDirectorsPass(true);
      return true;
    }
    this.audio.playUiSound('locked');
    return false;
  }

  public markTapeWatched(tapeId: string): void {
    const newlyWatched = !this.watchedTapes.has(tapeId);
    if (newlyWatched) {
      this.watchedTapes.add(tapeId);
    }
    if (tapeId === 'tape_05' && !this.subBasementIncidentDone && !this.directorsPass) {
      this.pendingTape05Incident = true;
    }
    if (newlyWatched) {
      this.saveCheckpoint();
    }
  }

  public getWatchedTapes(): string[] {
    return Array.from(this.watchedTapes);
  }

  public reloadBatteryCell(): void {
    if (this.batteryReloading) return;
    if (this.directorsPass) {
      this.battery = 100;
      this.showWhisper('Director’s Pass active: unlimited camcorder power.');
      this.emitHud();
      return;
    }
    if (this.spareCells <= 0) {
      this.audio.playUiSound('locked');
      this.showWhisper('No spare NiCd cells remaining.');
      return;
    }
    if (this.battery >= 92) {
      this.showWhisper('Camcorder cell is already charged.');
      return;
    }
    this.batteryReloading = true;
    this.batteryReloadTimer = 0;
    this.batteryReloadStartPct = this.battery;
    this.preReloadFlashlight = this.flashlightOn;
    this.preReloadNightVision = this.nightVisionOn;
    this.flashlightOn = false;
    this.nightVisionOn = false;
    this.syncNvVisibility();
    this.audio.playUiSound('click');
    this.showWhisper('Inserting spare NiCd battery cell...');
    this.emitHud();
  }

  public updateSettings(next: GameSettings): void {
    this.settings = {
      ...next,
      difficulty: normalizeDifficulty(next.difficulty),
    };
    this.audio.setMasterVolume(next.masterVolume);
    this.vhsPipeline.uniforms.uGrain.value = next.vhsGrain;
    if (this.isPlaying) {
      this.saveCheckpoint();
    }
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.keys.clear();
    this.touchMoveF = 0;
    this.touchMoveR = 0;
    this.touchSprinting = false;
    this.draggingLook = false;
    if (paused) {
      this.saveCheckpoint();
      this.exitPointerLock();
    } else if (this.isPlaying) {
      this.audio.resume();
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    this.saveCheckpoint();
    if (this.activeLocker) {
      this.activeLocker.collider.active = true;
      this.activeLocker = null;
    }
    this.pendingGateTransitionTimer = 0;
    this.lockerSlitBlend = 0;
    this.sprintExhausted = false;
    this.sprintFovOffset = 0;
    this.rollBank = 0;
    this.vhsPipeline.uniforms.uLockerSlits.value = 0;
    this.vhsPipeline.uniforms.uSanityWarp.value = 0;
    this.prologueActive = false;
    this.prologueCaption = null;
    this.chapterCard = null;
    this.blackoutBanner = null;
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;
    this.pendingTape05Incident = false;
    this.tape05IncidentPhase = 'none';
    this.tape05IncidentTimer = 0;
    this.lightLockoutTimer = 0;
    this.incidentFlickerMult = 1.0;
    this.isPlaying = false;
    this.isPaused = false;
    this.keys.clear();
    this.touchMoveF = 0;
    this.touchMoveR = 0;
    this.touchSprinting = false;
    this.exitPointerLock();
    this.loadZone('gatehouse', false);
    this.emitHud();
  }

  public startNewGame(): void {
    this.audio.init();
    this.collectedTapes.clear();
    this.watchedTapes.clear();
    this.collectedNotes.clear();
    this.inventoryItems.clear();
    this.unlockedDoors.clear();
    this.solvedPuzzles.clear();
    this.visitedChapters.clear();
    this.breakerState = [false, true, false];
    this.wardBreakerState = [false, false, false];
    this.activeLightSwitches.clear();
    this.valveProgress = 0;
    this.scaresEndured = 0;
    this.escapeActive = false;
    this.escapeTimer = 55.0;
    this.cctvActivated = false;
    this.surgeryPlaybackTimer = 0;
    this.vaultDoorGrowlPlayed = false;
    this.vaultBreachTriggered = false;
    this.vaultBreachWaitingTurn = false;
    this.vaultBreachTurnTimer = 0;
    this.soundOverloadActive = false;
    this.soundOverloadTimer = 10.0;
    this.soundOverloadLastWholeSec = 10;
    this.soundOverloadDone = false;
    this.mutantState = 'idle';
    this.mutantGroup.visible = false;
    this.mutantGroup.position.y = 0;
    this.sewerSealedDeathTimer = 0;
    this.graveyardEscapeActive = false;
    this.boatDepartureActive = false;
    this.boatDepartureTimer = 0;
    this.subBasementIncidentDone = false;
    this.pendingTape05Incident = false;
    this.tape05IncidentPhase = 'none';
    this.tape05IncidentTimer = 0;
    this.lightLockoutTimer = 0;
    this.incidentStepTimer = 0;
    this.incidentFlickerMult = 1.0;
    this.completed = false;
    this.endingId = undefined;
    this.directorsPass = this.loadStoredDirectorsPass();
    if (this.directorsPass) {
      this.grantDirectorsPassTapes();
    }
    this.pendingGateTransitionTimer = 0;
    this.autosaveAccum = 0;
    this.battery = 100;
    this.batteryReloading = false;
    this.batteryReloadTimer = 0;
    this.sanity = 100;
    this.spareCells = 2;
    this.flashlightOn = true;
    this.nightVisionOn = false;
    this.zoomLevel = 1.0;
    this.targetZoom = 1.0;
    this.stamina = 100;
    this.sprintExhausted = false;
    this.sprintFovOffset = 0;
    this.rollBank = 0;
    this.elapsedTapeSeconds = 0;
    this.activeLocker = null;
    this.lockerSlitBlend = 0;
    this.chapterCard = null;
    this.blackoutBanner = null;
    this.blackoutFlashTimer = 0;
    this.onboardingStep = -1;
    this.onboardingStepTimer = 0;

    // Guided Boat-Pier Prologue
    this.prologueActive = true;
    this.prologueTimer = 0;
    this.prologueCaption = 'OCT 24 1986 // BLACKLAKE PIER';

    this.loadZone('gatehouse', true);
    this.playerPos.set(0, 1.65, 13.5);
    this.yaw = 0;
    this.prevYawForBank = 0;
    this.pitch = 0.22;

    this.isPlaying = true;
    this.isPaused = false;
    this.saveCheckpoint();
    this.requestPointerLock();
    this.emitHud();
  }

  public resumeSavedGame(): boolean {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return false;
    try {
      const save = JSON.parse(raw) as Partial<SaveData>;
      const validZones: ZoneId[] = [
        'gatehouse',
        'graveyard',
        'reception',
        'cells',
        'infirmary',
        'hydrotherapy',
        'basement',
        'vault',
        'sewer',
      ];
      const targetZone: ZoneId =
        save.zone && validZones.includes(save.zone) ? save.zone : 'gatehouse';

      this.audio.init();
      this.collectedTapes = new Set(Array.isArray(save.collectedTapes) ? save.collectedTapes : []);
      this.watchedTapes = new Set(Array.isArray(save.watchedTapes) ? save.watchedTapes : []);
      this.collectedNotes = new Set(Array.isArray(save.collectedNotes) ? save.collectedNotes : []);
      this.inventoryItems = new Set(Array.isArray(save.inventoryItems) ? save.inventoryItems : []);
      this.unlockedDoors = new Set(Array.isArray(save.unlockedDoors) ? save.unlockedDoors : []);
      this.solvedPuzzles = new Set(Array.isArray(save.solvedPuzzles) ? save.solvedPuzzles : []);
      this.visitedChapters = new Set(
        Array.isArray(save.visitedChapters) ? save.visitedChapters : ['gatehouse']
      );
      this.breakerState = Array.isArray(save.breakerState) && save.breakerState.length === 3
        ? (save.breakerState as [boolean, boolean, boolean])
        : [false, true, false];
      this.wardBreakerState =
        Array.isArray(save.wardBreakerState) && save.wardBreakerState.length === 3
          ? (save.wardBreakerState as [boolean, boolean, boolean])
          : [false, false, false];
      this.activeLightSwitches = new Set(
        Array.isArray(save.activeLightSwitches) ? save.activeLightSwitches : []
      );
      this.valveProgress = save.valveProgress ?? 0;
      this.scaresEndured = save.scaresEndured ?? 0;
      this.escapeActive = Boolean(save.escapeActive);
      this.escapeTimer = save.escapeTimer ?? 55.0;
      this.soundOverloadDone = Boolean(save.soundOverloadDone);
      // Never resume mid-10s-timer death trap: restore cleanly before CCTV agro if overload wasn't finished
      this.cctvActivated = this.soundOverloadDone ? Boolean(save.cctvActivated) : false;
      this.surgeryPlaybackTimer = 0;
      this.vaultDoorGrowlPlayed = false;
      this.vaultBreachTriggered = false;
      this.vaultBreachWaitingTurn = false;
      this.vaultBreachTurnTimer = 0;
      this.soundOverloadActive = false;
      this.soundOverloadTimer = 10.0;
      this.soundOverloadLastWholeSec = 10;
      this.graveyardEscapeActive = Boolean(save.graveyardEscapeActive);
      this.subBasementIncidentDone = Boolean(save.subBasementIncidentDone);
      this.pendingTape05Incident = false;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentStepTimer = 0;
      this.incidentFlickerMult = 1.0;
      this.sewerSealedDeathTimer = 0;
      this.boatDepartureActive = false;
      this.boatDepartureTimer = 0;
      this.completed = Boolean(save.completed);
      this.endingId = save.endingId;
      this.directorsPass = Boolean(save.directorsPass) || this.loadStoredDirectorsPass();
      if (this.directorsPass) {
        this.grantDirectorsPassTapes();
      }
      if (save.difficulty !== undefined) {
        const restoredDifficulty = normalizeDifficulty(save.difficulty);
        if (restoredDifficulty !== this.settings.difficulty) {
          this.settings = { ...this.settings, difficulty: restoredDifficulty };
          this.callbacks.onSettingsSync?.({ ...this.settings });
        }
      }
      this.pendingGateTransitionTimer = 0;
      this.autosaveAccum = 0;
      this.battery = this.directorsPass ? 100 : (save.battery ?? 85);
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
      this.sanity = this.directorsPass ? 100 : (save.sanity ?? 100);
      this.spareCells = save.spareCells ?? 1;
      this.flashlightOn = save.flashlightOn ?? true;
      this.nightVisionOn = save.nightVisionOn ?? false;
      this.elapsedTapeSeconds = save.elapsedTapeSeconds ?? 0;
      this.prologueActive = false;
      this.prologueCaption = null;
      this.onboardingStep = -1;
      this.onboardingStepTimer = 0;
      this.activeLocker = null;
      this.lockerSlitBlend = 0;

      this.loadZone(targetZone, true);
      if (!this.isIrUnlocked()) {
        this.nightVisionOn = false;
      }
      if (Array.isArray(save.playerPos) && save.playerPos.length === 3) {
        const safe = this.findClearPosition(save.playerPos[0], save.playerPos[2], targetZone);
        this.playerPos.set(safe.x, save.playerPos[1] || 1.65, safe.z);
      }
      this.yaw = save.yaw ?? 0;
      this.prevYawForBank = this.yaw;
      this.rollBank = 0;
      this.sprintExhausted = false;
      this.sprintFovOffset = 0;
      this.pitch = save.pitch ?? 0;
      this.syncNvVisibility();

      this.isPlaying = true;
      this.isPaused = false;
      this.showWhisper('Tape resumed.');
      this.requestPointerLock();
      this.emitHud();
      return true;
    } catch {
      return false;
    }
  }

  public saveCheckpoint(): void {
    if (!this.isPlaying) return;
    const pos = this.activeLocker
      ? this.findSafeLockerExit(this.activeLocker)
      : this.playerPos;
    const data: SaveData = {
      zone: this.zoneId,
      playerPos: [pos.x, pos.y, pos.z],
      yaw: this.yaw,
      pitch: this.pitch,
      battery: Math.round(this.directorsPass ? 100 : this.battery),
      sanity: Math.round(this.directorsPass ? 100 : this.sanity),
      spareCells: this.spareCells,
      elapsedTapeSeconds: Math.round(this.elapsedTapeSeconds),
      flashlightOn: this.flashlightOn,
      nightVisionOn: this.nightVisionOn,
      escapeTimer: Math.round(this.escapeTimer),
      collectedTapes: Array.from(this.collectedTapes),
      watchedTapes: Array.from(this.watchedTapes),
      collectedNotes: Array.from(this.collectedNotes),
      inventoryItems: Array.from(this.inventoryItems),
      unlockedDoors: Array.from(this.unlockedDoors),
      solvedPuzzles: Array.from(this.solvedPuzzles),
      visitedChapters: Array.from(this.visitedChapters),
      breakerState: [...this.breakerState] as [boolean, boolean, boolean],
      wardBreakerState: [...this.wardBreakerState] as [boolean, boolean, boolean],
      activeLightSwitches: Array.from(this.activeLightSwitches),
      valveProgress: this.valveProgress,
      scaresEndured: this.scaresEndured,
      escapeActive: this.escapeActive,
      cctvActivated: this.cctvActivated,
      soundOverloadDone: this.soundOverloadDone,
      graveyardEscapeActive: this.graveyardEscapeActive,
      subBasementIncidentDone: this.subBasementIncidentDone,
      completed: this.completed,
      directorsPass: this.directorsPass,
      difficulty: normalizeDifficulty(this.settings.difficulty),
      endingId: this.endingId,
    };
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota issues
    }
  }

  private loadZone(
    zoneId: ZoneId,
    resetPlayerToSpawn = true,
    overrideSpawn?: { x: number; z: number; yaw: number }
  ): void {
    if (this.activeLocker) {
      this.activeLocker.collider.active = true;
      this.activeLocker = null;
    }
    this.lockerSlitBlend = 0;

    if (this.currentZone) {
      this.scene.remove(this.currentZone.root);
      this.currentZone.dispose();
    }

    this.zoneId = zoneId;
    this.batteryReloading = false;
    this.batteryReloadTimer = 0;
    this.sewerSealedDeathTimer = 0;
    this.boatDepartureActive = false;
    this.boatDepartureTimer = 0;
    if (zoneId !== 'basement') {
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.lightLockoutTimer = 0;
      this.incidentFlickerMult = 1.0;
    }

    const built = buildZoneWorld(
      zoneId,
      this.textures,
      {
        collectedTapes: this.collectedTapes,
        collectedNotes: this.collectedNotes,
        inventoryItems: this.inventoryItems,
        unlockedDoors: this.unlockedDoors,
        solvedPuzzles: this.solvedPuzzles,
        activeLightSwitches: this.activeLightSwitches,
        valveProgress: this.valveProgress,
        escapeActive: this.escapeActive,
        cctvActivated: this.cctvActivated,
        soundOverloadDone: this.soundOverloadDone,
        graveyardEscapeActive: this.graveyardEscapeActive,
      },
      this.isSoftwareGl
    );

    this.currentZone = built;
    this.scene.add(built.root);
    const isOutdoor = zoneId === 'gatehouse' || zoneId === 'graveyard';
    this.scene.environment = isOutdoor ? this.outdoorEnvironment : null;
    const skyBg = isOutdoor ? 0x06080b : 0x000000;
    (this.scene.background as THREE.Color).setHex(skyBg);
    (this.scene.fog as THREE.FogExp2).color.setHex(skyBg);
    (this.scene.fog as THREE.FogExp2).density = built.fogDensity;
    this.ambientLight.intensity = built.ambientIntensity;
    this.hoveredInteractable = null;

    if (built.projectionScreenMat) {
      built.projectionScreenMat.map = this.surgeryVideo.texture;
      built.projectionScreenMat.color.setHex(0xffffff);
      built.projectionScreenMat.needsUpdate = true;
    }
    if (built.crtScreenMat) {
      built.crtScreenMat.map = this.surgeryVideo.crtTexture;
      built.crtScreenMat.color.setHex(0xffffff);
      built.crtScreenMat.needsUpdate = true;
    }

    // Sync dedicated mutant AI state across zone transitions (never appears pre-CCTV)
    this.mutantGroup.position.y = 0;
    if (zoneId === 'vault') {
      if (this.soundOverloadDone) {
        this.mutantState = 'disoriented';
        this.mutantPos.set(-3.2, 0, 4.5);
        this.mutantGroup.visible = true;
      } else {
        this.mutantState = 'idle';
        this.mutantGroup.visible = false;
      }
      this.surgeryVideo.update(
        this.cctvActivated,
        this.surgeryPlaybackTimer,
        this.soundOverloadActive,
        this.soundOverloadDone
      );
    } else if (zoneId === 'basement' && this.soundOverloadDone) {
      this.mutantState = 'disoriented';
      this.mutantPos.set(3.5, 0, 4.5);
      this.mutantGroup.visible = true;
    } else if (zoneId === 'sewer') {
      this.mutantState = 'sewer_pursuit';
      this.mutantPos.set(0, 0, -25.2);
      this.mutantGroup.visible = true;
    } else {
      this.mutantState = 'idle';
      this.mutantGroup.visible = false;
    }

    if (overrideSpawn) {
      this.playerPos.set(overrideSpawn.x, 1.65, overrideSpawn.z);
      this.yaw = overrideSpawn.yaw;
      this.prevYawForBank = this.yaw;
      this.pitch = 0;
    } else if (resetPlayerToSpawn) {
      this.playerPos.copy(built.spawnPos);
      this.yaw = built.spawnYaw;
      this.prevYawForBank = this.yaw;
      this.pitch = 0;
    }

    if (!this.isIrUnlocked()) {
      this.nightVisionOn = false;
    }
    this.syncNvVisibility();
    const initialLitRatio = this.getIndoorLitRoomRatio();
    if (initialLitRatio > 0) {
      this.ambientLight.intensity = Math.max(built.ambientIntensity, 0.56 * initialLitRatio);
      (this.scene.fog as THREE.FogExp2).density =
        built.fogDensity * (1 - 0.68 * initialLitRatio);
    }
    this.director.resetForZone(zoneId, this.playerPos);
    this.manualCutTear = 0.85;
    this.cutBanner =
      zoneId === 'gatehouse'
        ? 'CAM-A // LAKESIDE PIER'
        : zoneId === 'graveyard'
          ? this.graveyardEscapeActive
            ? 'CAM-A // MEMORIAL CEMETERY'
            : 'CAM-A // MEMORIAL CRYPT'
          : zoneId === 'reception'
            ? 'CAM-A // MAIN RECEPTION'
            : zoneId === 'cells'
              ? 'CAM-A // THE CELLS'
              : zoneId === 'infirmary'
                ? 'CAM-A // ST. JUDE INFIRMARY'
                : zoneId === 'hydrotherapy'
                  ? 'CAM-A // HYDROTHERAPY WING'
                  : zoneId === 'basement'
                    ? 'CAM-A // FLOODED SUB-BASEMENT'
                    : zoneId === 'sewer'
                      ? 'CAM-A // FLOODED STORM SEWER'
                      : 'CAM-A // CCTV SECURITY ROOM';
    this.cutBannerTimer = 2.4;

    if (this.isPlaying && !this.prologueActive) {
      this.triggerChapterCard(zoneId);
    }
  }

  private syncNvVisibility(): void {
    if (!this.currentZone) return;
    for (const m of this.currentZone.nvMarks) {
      m.visible = this.nightVisionOn;
    }
  }

  private getIndoorLitRoomRatio(): number {
    if (!this.currentZone || this.zoneId === 'gatehouse' || this.zoneId === 'graveyard') {
      return 0;
    }
    let best = 0;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    for (const fl of this.currentZone.flickerLights) {
      if (!fl.active || !fl.roomBounds || fl.light.intensity <= 0.5) continue;
      for (const b of fl.roomBounds) {
        if (px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ) {
          const ratio = Math.min(1, fl.light.intensity / Math.max(1, fl.baseIntensity));
          if (ratio > best) best = ratio;
          break;
        }
      }
    }
    return best;
  }

  private showWhisper(text: string): void {
    this.activeWhisper = text;
    this.activeWhisperTimer = 4.2;
    this.emitHud();
  }

  private interactWith(item: WorldInteractable): void {
    if (item.collected) return;

    if (item.kind === 'tape') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.collectedTapes.add(item.id);
      this.audio.playUiSound('tape_insert');
      if (item.id === 'tape_08' && !this.directorsPass) {
        this.director.spawnHallwaySighting(this.entityGroup, this.playerPos, this.yaw, 9.5);
      }
      this.saveCheckpoint();
      this.setPaused(true);
      this.callbacks.onOpenModal({ type: 'tape_deck', initialTapeId: item.id });
      return;
    }

    if (item.kind === 'note') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.collectedNotes.add(item.id);
      this.audio.playUiSound('click');
      this.saveCheckpoint();
      this.setPaused(true);
      this.callbacks.onOpenModal({ type: 'archive', initialNoteId: item.id });
      return;
    }

    if (item.kind === 'headstone') {
      this.audio.playUiSound('click');
      this.showWhisper(item.targetId ?? item.label);
      return;
    }

    if (item.kind === 'grave_marker') {
      this.audio.playUiSound('click');
      this.solvedPuzzles.add(item.id);
      this.showWhisper(item.targetId ?? item.label);
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'crypt_altar') {
      this.audio.playUiSound('click');
      if (this.solvedPuzzles.has('crypt_altar')) {
        this.showWhisper('Crypt Stone Altar already disengaged (0629). Check the open reliquary behind it.');
        return;
      }
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'keypad',
        puzzleId: 'crypt_altar',
        label: 'Crypt Stone Altar Cipher',
        expectedCode: '0629',
        hint: 'Read the 3 marked headstones outside: E. Mercer (06), R. Vance (2), D. Hollis (9).',
      });
      return;
    }

    if (item.kind === 'battery') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      this.spareCells += 1;
      this.audio.playUiSound('battery_load');
      this.showWhisper('Collected NiCd Battery Cell. Press R when power is low.');
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'item') {
      item.collected = true;
      item.mesh.visible = false;
      item.hitBox.layers.disableAll();
      this.inventoryItems.add(item.id);
      this.audio.playUiSound('unlock');
      if (item.id === 'item_brass_key') {
        this.showWhisper('Picked up Brass Wing Key (Nurses’ Station).');
        if (!this.directorsPass) {
          this.director.spawnHallwaySighting(this.entityGroup, this.playerPos, this.yaw, 7.5);
        }
        const nursesDoor = this.currentZone?.swingingDoors.find(
          (d) => d.id === 'door_nurses_station'
        );
        if (nursesDoor && nursesDoor.locked) {
          nursesDoor.interactable.subLabel = 'Unlock with Brass Wing Key';
        }
      } else if (item.id === 'item_hydro_card') {
        this.showWhisper('Picked up East Wing Keycard (Large Infirmary / Hydrotherapy).');
      } else if (item.id === 'item_infirmary_key') {
        this.showWhisper('Picked up Hydrotherapy Airlock Key.');
        const airlockDoor = this.currentZone?.interactables.find(
          (i) => i.id === 'door_infirmary_to_hydro'
        );
        if (airlockDoor) {
          airlockDoor.subLabel = 'Unlock with Hydrotherapy Airlock Key';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
      return;
    }

    if (item.kind === 'swing_door') {
      this.handleSwingDoorInteraction(item);
      return;
    }

    if (item.kind === 'locker') {
      this.handleLockerInteraction(item);
      return;
    }

    if (item.kind === 'keypad') {
      this.audio.playUiSound('click');
      if (item.targetId === 'gatehouse_main_gate') {
        if (this.unlockedDoors.has('gatehouse_main_gate')) {
          this.showWhisper('Gatehouse lock is already disengaged.');
          return;
        }
        this.setPaused(true);
        this.callbacks.onOpenModal({
          type: 'keypad',
          puzzleId: 'gatehouse_main_gate',
          label: 'Gatehouse Security Keypad',
          expectedCode: '1024',
          hint: 'Guard Roster & Tape 01 mention the October closing date.',
        });
      } else if (item.targetId === 'door_basement_lift') {
        if (!this.solvedPuzzles.has('hydro_breaker')) {
          this.audio.playUiSound('locked');
          this.showWhisper('Lift keypad has no power. Check the Breaker Cabinet.');
          return;
        }
        if (this.unlockedDoors.has('door_basement_lift')) {
          this.showWhisper('Service lift override already active.');
          return;
        }
        this.setPaused(true);
        this.callbacks.onOpenModal({
          type: 'keypad',
          puzzleId: 'door_basement_lift',
          label: 'Service Lift Override',
          expectedCode: '0408',
          hint: 'Check Tape 03 or use Night Vision inside Isolation Cell 104 / Observation.',
        });
      } else if (item.targetId === 'graveyard_pier_gate') {
        if (this.unlockedDoors.has('graveyard_pier_gate')) {
          this.showWhisper('South Pier Gate is already open! Walk down the pier to board the boat.');
          return;
        }
        this.setPaused(true);
        this.callbacks.onOpenModal({
          type: 'tomb_lock',
          puzzleId: 'graveyard_pier_gate',
          hint: 'Inspect the 4 carved markers (Cross, Skull, Crescent, Lantern) around the cemetery & crypt.',
        });
      }
      return;
    }

    if (item.kind === 'tomb_lock') {
      this.audio.playUiSound('click');
      if (this.unlockedDoors.has('graveyard_pier_gate')) {
        this.showWhisper('South Pier Gate is already open! Walk down the pier to board the boat.');
        return;
      }
      this.setPaused(true);
      this.callbacks.onOpenModal({
        type: 'tomb_lock',
        puzzleId: 'graveyard_pier_gate',
        hint: 'Match the 4 Tombstone & Crypt symbols with their engraved numbers.',
      });
      return;
    }

    if (item.kind === 'breaker') {
      this.audio.playUiSound('click');
      this.setPaused(true);
      if (item.targetId === 'ward_breaker') {
        this.callbacks.onOpenModal({
          type: 'breaker',
          puzzleId: 'ward_breaker',
          title: 'St. Jude Ward Breaker Box',
          description:
            'Route emergency current to the St. Jude Infirmary ceiling switches (check the relay placard above this cabinet).',
          solution: [true, true, false],
          energizedLabel: 'Ward Lighting Bus: ENERGIZED',
          offlineLabel: 'Ward Lighting Bus: OFFLINE',
        });
      } else {
        this.callbacks.onOpenModal({ type: 'breaker', puzzleId: 'hydro_breaker' });
      }
      return;
    }

    if (item.kind === 'light_switch') {
      this.handleLightSwitchInteraction(item);
      return;
    }

    if (item.kind === 'valve') {
      this.handleValveInteraction(item);
      return;
    }

    if (item.kind === 'master_deck') {
      if (this.cctvActivated) {
        this.showWhisper(
          this.soundOverloadDone
            ? 'CCTV active. Run upstairs to the Sub-Basement Secret Sewer Door!'
            : this.soundOverloadActive
              ? 'Hit SOUND ON / MAX VOLUME on the East Rack before 0!'
              : 'Incident 408 playback running — watch the main screen!'
        );
        return;
      }
      this.activateCctvSystem();
      return;
    }

    if (item.kind === 'sound_overload') {
      this.triggerSoundOverload();
      return;
    }

    if (item.kind === 'sewer_exit') {
      if (!this.soundOverloadDone) {
        this.audio.playUiSound('locked');
        this.showWhisper('The sewer outfall is locked until the CCTV purge trips upstairs.');
        return;
      }
      this.enterSecretSewerTunnel();
      return;
    }

    if (item.kind === 'sewer_ladder') {
      if (this.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING) {
        this.climbSewerLadderToGraveyard();
      } else {
        this.audio.playUiSound('locked');
        this.audio.playUiSound('mutant_roar');
        this.showWhisper('The overhead manhole hatch is welded shut — you needed at least 8 of 10 VHS tapes!');
        this.sewerSealedDeathTimer = Math.max(this.sewerSealedDeathTimer, 0.01);
      }
      return;
    }

    if (item.kind === 'pier_boat') {
      this.startBoatDeparture();
      return;
    }

    if (item.kind === 'door') {
      this.handleDoorInteraction(item);
    }
  }

  private hasActiveOverlap(x: number, z: number, ignoreCol?: AabbCollider): boolean {
    if (!this.currentZone) return false;
    const radius = 0.36;
    for (const col of this.currentZone.colliders) {
      if (!col.active || col === ignoreCol) continue;
      if (
        x + radius > col.minX &&
        x - radius < col.maxX &&
        z + radius > col.minZ &&
        z - radius < col.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  private findClearPosition(x: number, z: number, _zone?: ZoneId): { x: number; z: number } {
    if (!this.hasActiveOverlap(x, z)) return { x, z };
    const offsets: Array<[number, number]> = [
      [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5],
      [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9],
      [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7],
    ];
    for (const [ox, oz] of offsets) {
      if (!this.hasActiveOverlap(x + ox, z + oz)) {
        return { x: x + ox, z: z + oz };
      }
    }
    return this.currentZone
      ? { x: this.currentZone.spawnPos.x, z: this.currentZone.spawnPos.z }
      : { x, z };
  }

  private findSafeLockerExit(locker: HidingLocker): THREE.Vector3 {
    const dir = new THREE.Vector3()
      .subVectors(locker.outsidePos, locker.insidePos)
      .setY(0);
    if (dir.lengthSq() < 0.001) {
      dir.set(0, 0, 1);
    } else {
      dir.normalize();
    }
    const right = new THREE.Vector3(-dir.z, 0, dir.x);
    const distances = [1.18, 1.38, 1.56, 0.98];
    const laterals = [0, 0.48, -0.48];
    for (const lat of laterals) {
      for (const dist of distances) {
        const cx = locker.insidePos.x + dir.x * dist + right.x * lat;
        const cz = locker.insidePos.z + dir.z * dist + right.z * lat;
        if (!this.hasActiveOverlap(cx, cz, locker.collider)) {
          return new THREE.Vector3(cx, 1.65, cz);
        }
      }
    }
    return locker.outsidePos.clone();
  }

  private pushPlayerOutOfDoor(col: AabbCollider): void {
    const radius = 0.36;
    if (
      !(
        this.playerPos.x + radius > col.minX &&
        this.playerPos.x - radius < col.maxX &&
        this.playerPos.z + radius > col.minZ &&
        this.playerPos.z - radius < col.maxZ
      )
    ) {
      return;
    }

    const spanX = col.maxX - col.minX;
    const spanZ = col.maxZ - col.minZ;
    const pad = 0.44;
    if (spanX >= spanZ) {
      const centerZ = (col.minZ + col.maxZ) * 0.5;
      const primaryZ = this.playerPos.z >= centerZ ? col.maxZ + pad : col.minZ - pad;
      const fallbackZ = this.playerPos.z >= centerZ ? col.minZ - pad : col.maxZ + pad;
      if (!this.hasActiveOverlap(this.playerPos.x, primaryZ, col)) {
        this.playerPos.z = primaryZ;
      } else if (!this.hasActiveOverlap(this.playerPos.x, fallbackZ, col)) {
        this.playerPos.z = fallbackZ;
      } else {
        this.playerPos.z = primaryZ;
      }
    } else {
      const centerX = (col.minX + col.maxX) * 0.5;
      const primaryX = this.playerPos.x >= centerX ? col.maxX + pad : col.minX - pad;
      const fallbackX = this.playerPos.x >= centerX ? col.minX - pad : col.maxX + pad;
      if (!this.hasActiveOverlap(primaryX, this.playerPos.z, col)) {
        this.playerPos.x = primaryX;
      } else if (!this.hasActiveOverlap(fallbackX, this.playerPos.z, col)) {
        this.playerPos.x = fallbackX;
      } else {
        this.playerPos.x = primaryX;
      }
    }
  }

  private handleSwingDoorInteraction(item: WorldInteractable): void {
    const door: SwingingDoor | undefined = this.currentZone?.swingingDoors.find(
      (d) => d.id === item.id
    );
    if (!door) return;

    if (door.locked) {
      if (door.id === 'swing_secret_sewer') {
        this.audio.playUiSound('locked');
        this.showWhisper(
          this.collectedNotes.has('note_16')
            ? 'Former Patient’s Map: Secret Sewer Door unbolts when CCTV Sound Overload trips.'
            : 'Concealed Sewer Door is bolted shut. Check Hydrotherapy for a drainage map & trigger CCTV below.'
        );
        return;
      }
      if (door.requiredItem && this.inventoryItems.has(door.requiredItem)) {
        door.locked = false;
        this.unlockedDoors.add(door.id);
        door.isOpen = true;
        door.targetAngle = 1.52;
        door.collider.active = false;
        item.label = item.label.replace(' [Locked]', '');
        item.subLabel = 'Close Door';
        this.audio.playUiSound('unlock');
        this.audio.playDoorCreak(door.worldPos, true);
        this.showWhisper('Unlocked Nurses’ Station with Brass Wing Key.');
        this.saveCheckpoint();
        this.emitHud();
      } else {
        this.audio.playUiSound('locked');
        this.showWhisper('Padlocked. Look for the Brass Wing Key in Isolation Cell 103.');
      }
      return;
    }

    door.isOpen = !door.isOpen;
    door.targetAngle = door.isOpen ? 1.52 : 0;
    if (!door.isOpen) {
      this.pushPlayerOutOfDoor(door.collider);
    }
    door.collider.active = !door.isOpen;
    item.subLabel = door.isOpen ? 'Close Door' : 'Open Door';
    this.audio.playDoorCreak(door.worldPos, door.isOpen);
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleLockerInteraction(item: WorldInteractable): void {
    if (this.activeLocker) {
      this.exitLocker();
      return;
    }
    const locker = this.currentZone?.lockers.find((l) => l.id === item.id);
    if (!locker) return;

    this.activeLocker = locker;
    locker.collider.active = false;
    locker.doorCurrentAngle = -1.45;
    locker.doorTargetAngle = 0;
    locker.doorPivot.rotation.y = locker.doorCurrentAngle;
    this.playerPos.copy(locker.insidePos);
    this.yaw = locker.lookYaw;
    this.prevYawForBank = this.yaw;
    this.pitch = 0;
    locker.interactable.label = 'Exit Steel Locker';
    locker.interactable.subLabel = 'Kill lamp to recover sanity and hide';
    this.audio.playLockerLatch(locker.insidePos, true);
    this.showWhisper(
      this.flashlightOn
        ? 'Inside locker. Press F to kill your lamp while hiding.'
        : 'Inside locker. Breathing steady—entity cannot spot you.'
    );
    this.emitHud();
  }

  private exitLocker(): void {
    if (!this.activeLocker) return;
    const locker = this.activeLocker;
    const safePos = this.findSafeLockerExit(locker);
    this.playerPos.copy(safePos);
    locker.doorCurrentAngle = -1.45;
    locker.doorTargetAngle = 0;
    locker.doorPivot.rotation.y = locker.doorCurrentAngle;
    // Activate locker collider only once player is clear of its bounds
    locker.collider.active = true;
    locker.interactable.label = 'Hide in Steel Locker';
    locker.interactable.subLabel = 'Calms panic & breaks line of sight';
    this.audio.playLockerLatch(safePos, false);
    this.activeLocker = null;
    this.saveCheckpoint();
    this.emitHud();
  }

  private countCompletedTasks(): number {
    let count = 0;
    if (this.unlockedDoors.has('gatehouse_main_gate')) count++;
    if (this.solvedPuzzles.has('crypt_altar')) count++;
    if (this.inventoryItems.has('item_brass_key')) count++;
    if (this.inventoryItems.has('item_hydro_card')) count++;
    if (this.inventoryItems.has('item_infirmary_key')) count++;
    if (this.unlockedDoors.has('door_infirmary_to_hydro')) count++;
    if (this.solvedPuzzles.has('hydro_breaker')) count++;
    if (this.unlockedDoors.has('door_basement_lift')) count++;
    if (this.solvedPuzzles.has('basement_valves')) count++;
    if (this.collectedNotes.has('note_16')) count++;
    if (this.cctvActivated) count++;
    if (this.soundOverloadDone) count++;
    if (this.unlockedDoors.has('graveyard_pier_gate')) count++;
    return count;
  }

  private triggerEnding(endingId: EndingId): void {
    this.audio.playUiSound(endingId === 'bad_death' ? 'mutant_roar' : 'unlock');
    this.completed = true;
    this.escapeActive = false;
    this.soundOverloadActive = false;
    this.graveyardEscapeActive = false;
    this.boatDepartureActive = false;
    this.boatDepartureTimer = 0;
    this.sewerSealedDeathTimer = 0;
    this.mutantState = 'idle';
    this.mutantGroup.visible = false;
    this.endingId = endingId;
    this.saveCheckpoint();
    this.setPaused(true);
    this.callbacks.onOpenModal({
      type: 'ending',
      endingId,
      tapesFound: this.collectedTapes.size,
      notesFound: this.collectedNotes.size,
      tasksCompleted: this.countCompletedTasks(),
      timeSeconds: Math.round(this.elapsedTapeSeconds),
      scaresEndured: this.scaresEndured,
    });
  }

  private triggerDeath(reason: string, fromOverloadTimeout: boolean): void {
    this.soundOverloadActive = false;
    this.escapeActive = false;
    this.mutantState = 'idle';
    this.mutantGroup.visible = false;
    this.audio.playUiSound('blackout_collapse');
    this.audio.playUiSound('mutant_roar');
    this.manualCutTear = 1.0;
    this.setPaused(true);
    this.callbacks.onOpenModal({
      type: 'death',
      reason,
      fromOverloadTimeout,
    });
  }

  public retryFromDeath(): void {
    this.soundOverloadActive = false;
    this.soundOverloadTimer = 10.0;
    this.soundOverloadLastWholeSec = 10;
    this.sewerSealedDeathTimer = 0;
    this.boatDepartureActive = false;
    this.boatDepartureTimer = 0;
    this.sanity = Math.max(this.sanity, 68);
    this.battery = Math.max(this.battery, 55);
    this.stamina = 100;

    if (this.zoneId === 'sewer') {
      this.loadZone('sewer', true);
      this.showWhisper('Sprint straight ahead down the flooded storm sewer to the vertical exit ladder!');
    } else if (this.graveyardEscapeActive) {
      this.loadZone('graveyard', true);
      this.showWhisper('Explore the foggy graveyard, align the 4 Symbol & Date dials, and pilot the pier boat.');
    } else {
      this.cctvActivated = false;
      this.surgeryPlaybackTimer = 0;
      this.vaultDoorGrowlPlayed = false;
      this.vaultBreachTriggered = false;
      this.vaultBreachWaitingTurn = false;
      this.vaultBreachTurnTimer = 0;
      this.soundOverloadDone = false;
      this.mutantState = 'idle';
      this.mutantGroup.visible = false;
      this.loadZone('vault', true);
      this.showWhisper('Check the CCTV console and prepare to sprint to SOUND ON / MAX VOLUME.');
    }
    this.isPaused = false;
    this.requestPointerLock();
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleValveInteraction(item: WorldInteractable): void {
    if (this.solvedPuzzles.has('basement_valves')) {
      this.showWhisper('All pressure valves are open. Proceed to the Vault Hatch.');
      return;
    }

    const expected =
      this.valveProgress === 0 ? 'valve_b' : this.valveProgress === 1 ? 'valve_c' : 'valve_a';
    if (item.id === expected) {
      this.valveProgress += 1;
      const boilerValve = this.currentZone?.boilerValves?.find((v) => v.id === item.id);
      if (boilerValve) {
        boilerValve.targetRotX += Math.PI * 1.5;
      } else {
        item.mesh.rotation.x += Math.PI * 1.5;
      }
      this.audio.playUiSound('valve_turn');

      if (this.valveProgress === 1) {
        item.label = 'Valve B (North Boiler) [Open]';
        this.showWhisper('Valve B bled. Pressure rising toward East Sump (Valve C).');
      } else if (this.valveProgress === 2) {
        item.label = 'Valve C (East Sump) [Open]';
        this.showWhisper('Valve C bled. Open Valve A (South Trunk) last.');
        if (!this.directorsPass) {
          this.director.triggerScriptedScare(
            this.entityGroup,
            this.playerPos,
            this.yaw,
            this.audio,
            'Something lunged from the steam!'
          );
        }
      } else if (this.valveProgress === 3) {
        item.label = 'Valve A (South Trunk) [Open]';
        this.solvedPuzzles.add('basement_valves');
        this.audio.playUiSound('unlock');
        this.showWhisper('Sub-Lake Vault Hatch unlocked in the south-east corridor.');
        const hatch = this.currentZone?.interactables.find((i) => i.id === 'door_basement_to_vault');
        if (hatch) {
          hatch.label = 'Sub-Lake Vault Hatch';
          hatch.subLabel = 'Descend to Projection Vault';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
    } else {
      this.valveProgress = 0;
      if (this.currentZone?.boilerValves) {
        for (const bv of this.currentZone.boilerValves) {
          bv.targetRotX = 0;
        }
      }
      this.audio.playUiSound('locked');
      this.audio.playSpatialCue('pipe_creak', {
        x: this.playerPos.x,
        y: 2.2,
        z: this.playerPos.z,
      });
      this.showWhisper('Manifold jammed! Sequence reset. Check Maintenance Tag (B -> C -> A).');
      if (this.currentZone) {
        for (const inter of this.currentZone.interactables) {
          if (inter.id === 'valve_b') inter.label = 'Turn Valve B (North Boiler)';
          if (inter.id === 'valve_c') inter.label = 'Turn Valve C (East Sump)';
          if (inter.id === 'valve_a') inter.label = 'Turn Valve A (South Trunk)';
        }
      }
      this.saveCheckpoint();
      this.emitHud();
    }
  }

  private handleLightSwitchInteraction(item: WorldInteractable): void {
    if (!this.currentZone) return;
    const sw = this.currentZone.lightSwitches.find((s) => s.id === item.id);
    if (!sw) return;

    if (sw.requiresBreakerId && !this.solvedPuzzles.has(sw.requiresBreakerId)) {
      this.audio.playUiSound('locked');
      this.showWhisper('Dead switch — fix the St. Jude Ward Breaker Box first.');
      return;
    }

    sw.isOn = !sw.isOn;
    if (sw.isOn) {
      this.activeLightSwitches.add(sw.circuitId);
    } else {
      this.activeLightSwitches.delete(sw.circuitId);
    }
    sw.leverPivot.rotation.x = sw.isOn ? 0.55 : -0.55;
    sw.indicatorMat.color.setHex(sw.isOn ? 0xf2f2f2 : 0x2e2e2e);
    sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';

    for (const fl of this.currentZone.flickerLights) {
      if (fl.circuitId === sw.circuitId) {
        fl.active = sw.isOn;
        fl.light.intensity = sw.isOn ? fl.baseIntensity : 0;
        if (fl.bulbMesh) {
          (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setHex(
            sw.isOn ? 0xf4f4f4 : 0x161616
          );
        }
      }
    }

    this.audio.playUiSound('breaker_flip');
    this.saveCheckpoint();
    this.emitHud();
  }

  private handleDoorInteraction(item: WorldInteractable): void {
    if (item.id === 'door_gatehouse_to_reception') {
      if (!this.unlockedDoors.has('gatehouse_main_gate')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Iron gate is locked. Enter code on the keypad to the left.');
        return;
      }
      this.audio.playUiSound('unlock');
      this.loadZone('reception', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_graveyard_to_gatehouse') {
      if (this.graveyardEscapeActive) {
        this.audio.playUiSound('locked');
        this.showWhisper('Gatehouse Courtyard is sealed! Sprint south through the fog to the Pier Boat!');
        return;
      }
      this.audio.playUiSound('unlock');
      this.loadZone('gatehouse', true, { x: -12.8, z: -3.8, yaw: -Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_reception_to_gatehouse') {
      this.audio.playUiSound('locked');
      this.showWhisper(
        'Main Exterior Gate is deadbolted from outside — you cannot exit the building until you escape from within.'
      );
      return;
    }

    if (item.id === 'door_reception_to_infirmary') {
      if (!this.unlockedDoors.has('door_infirmary')) {
        if (this.inventoryItems.has('item_hydro_card')) {
          this.unlockedDoors.add('door_infirmary');
          this.audio.playUiSound('unlock');
          this.showWhisper('Swiped East Wing Keycard into St. Jude Large Infirmary.');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper('Keycard required. Check inside the Nurses’ Station.');
          return;
        }
      }
      this.loadZone('infirmary', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_reception_to_cells') {
      this.audio.playUiSound('unlock');
      this.loadZone('cells', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_cells_to_reception') {
      this.audio.playUiSound('unlock');
      this.loadZone('reception', true, { x: -12.0, z: 0, yaw: -Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_infirmary_to_reception') {
      this.audio.playUiSound('unlock');
      this.loadZone('reception', true, { x: 12.2, z: 0, yaw: Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_infirmary_to_hydro') {
      if (!this.unlockedDoors.has('door_infirmary_to_hydro')) {
        if (this.inventoryItems.has('item_infirmary_key')) {
          this.unlockedDoors.add('door_infirmary_to_hydro');
          this.audio.playUiSound('unlock');
          this.showWhisper('Unlocked Hydrotherapy Airlock Door.');
        } else {
          this.audio.playUiSound('locked');
          this.showWhisper('Airlock locked. Search the South-West Surgical Scrub Room in the Infirmary.');
          return;
        }
      }
      this.loadZone('hydrotherapy', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_hydro_to_infirmary') {
      this.audio.playUiSound('unlock');
      this.loadZone('infirmary', true, { x: 14.0, z: 0, yaw: Math.PI / 2 });
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_graveyard_pier_gate') {
      if (!this.unlockedDoors.has('graveyard_pier_gate')) {
        this.audio.playUiSound('locked');
        this.showWhisper(
          'South Pier Gate is padlocked! Inspect the 3 fog-lit stones & enter code on the keypad beside the gate.'
        );
        return;
      }
      this.showWhisper('Pier Gate is open — sprint south to the Escape Boat!');
      return;
    }

    if (item.id === 'door_hydro_to_basement') {
      if (!this.solvedPuzzles.has('hydro_breaker')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Service lift has no power. Configure the Breaker Cabinet.');
        return;
      }
      if (!this.unlockedDoors.has('door_basement_lift')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Lift requires 4-digit override code on the adjacent keypad.');
        return;
      }
      this.audio.playUiSound('unlock');
      this.loadZone('basement', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_basement_to_vault') {
      if (!this.solvedPuzzles.has('basement_valves')) {
        this.audio.playUiSound('locked');
        this.showWhisper('Stairwell flooded. Bleed Boiler Valves B -> C -> A first.');
        return;
      }
      this.audio.playUiSound('unlock');
      this.loadZone('vault', true);
      this.saveCheckpoint();
      return;
    }

    if (item.id === 'door_vault_to_basement') {
      this.audio.playUiSound('unlock');
      this.loadZone('basement', true, { x: 13.8, z: 10.5, yaw: Math.PI / 2 });
      if (this.soundOverloadDone) {
        this.showWhisper('Mutant remains disoriented! Head to the South-West Secret Sewer Door!');
      }
      this.saveCheckpoint();
      return;
    }

    const targetZone = item.targetId as ZoneId | undefined;
    if (targetZone) {
      this.audio.playUiSound('unlock');
      this.loadZone(targetZone, true);
      this.saveCheckpoint();
    }
  }

  private activateCctvSystem(): void {
    this.cctvActivated = true;
    this.surgeryPlaybackTimer = 0;
    this.vaultDoorGrowlPlayed = false;
    this.vaultBreachTriggered = false;
    this.vaultBreachWaitingTurn = false;
    this.vaultBreachTurnTimer = 0;
    this.entityGroup.visible = false;
    this.manualCutTear = 0.85;
    this.audio.playUiSound('tape_insert');
    this.audio.playUiSound('unlock');

    if (this.currentZone) {
      const deckInter = this.currentZone.interactables.find((i) => i.id === 'master_broadcast_deck');
      if (deckInter) {
        deckInter.label = 'CCTV System [ACTIVE]';
        deckInter.subLabel = 'Incident 408 Screening Active';
      }
      if (this.currentZone.projectorSpot) {
        this.currentZone.projectorSpot.intensity = 17.5;
      }
      if (this.currentZone.projectorBounceLight) {
        this.currentZone.projectorBounceLight.intensity = 3.6;
      }
      if (this.currentZone.projectorBeamMesh) {
        this.currentZone.projectorBeamMesh.visible = true;
      }
      if (this.currentZone.soundButtonBeaconLight) {
        this.currentZone.soundButtonBeaconLight.intensity = 2.4;
      }
      if (this.currentZone.vaultAnteDoor && this.playerPos.z < 10.8) {
        const door = this.currentZone.vaultAnteDoor;
        door.isOpen = false;
        door.locked = true;
        door.targetAngle = 0;
        door.collider.active = true;
        door.interactable.subLabel = 'Sealed During Screening';
        this.audio.playDoorCreak(door.worldPos, false);
      }
    }

    this.surgeryVideo.update(true, 0, false, false);
    this.showWhisper('Projector online! Watch the Incident 408 screening feed...');
    this.emitHud();
  }

  private triggerSoundOverload(): void {
    if (!this.cctvActivated) {
      this.audio.playUiSound('locked');
      this.showWhisper('Activate the CCTV Console first to retrieve the incident recordings.');
      return;
    }
    if (this.soundOverloadDone) {
      this.showWhisper('Speakers already maxed! Sprint upstairs to the South-West Secret Sewer Door!');
      return;
    }
    if (!this.soundOverloadActive && !this.vaultBreachWaitingTurn) {
      this.audio.playUiSound('click');
      this.showWhisper('Watch the full screening until the breach behind the door!');
      return;
    }

    this.vaultBreachWaitingTurn = false;
    this.vaultBreachTurnTimer = 0;
    this.soundOverloadActive = false;
    this.soundOverloadDone = true;
    this.mutantState = 'disoriented';
    this.unlockedDoors.add('secret_sewer_door');
    this.manualCutTear = 0.95;
    this.audio.playUiSound('sound_overload_blast');
    this.audio.playUiSound('mutant_scream');
    this.surgeryVideo.update(true, this.surgeryPlaybackTimer, false, true);

    if (this.currentZone?.soundButtonBeaconLight) {
      this.currentZone.soundButtonBeaconLight.intensity = 0.45;
    }
    if (this.currentZone?.vaultAnteDoor) {
      const door = this.currentZone.vaultAnteDoor;
      door.locked = false;
      door.isOpen = true;
      door.targetAngle = 1.55;
      door.collider.active = false;
      door.interactable.subLabel = 'Exit to Flooded Sub-Basement';
    }

    this.showWhisper(
      'LOUD SOUND OVERLOAD! Mutant screamed & is disoriented — flee into the Sub-Basement Secret Sewer Door!'
    );
    this.saveCheckpoint();
    this.emitHud();
  }

  private enterSecretSewerTunnel(): void {
    this.stamina = 100;
    this.audio.playUiSound('mutant_roar');
    this.loadZone('sewer', true);
    this.saveCheckpoint();
    this.showWhisper(
      this.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING
        ? 'The giant mutant plunged into the sewer behind you — SPRINT [Shift] straight to the exit ladder!'
        : 'The mutant is pursuing down the flooded culvert — run!'
    );
    this.emitHud();
  }

  private climbSewerLadderToGraveyard(): void {
    this.audio.playUiSound('unlock');
    this.graveyardEscapeActive = true;
    this.mutantState = 'idle';
    this.mutantGroup.visible = false;
    this.loadZone('graveyard', true);
    this.saveCheckpoint();
    this.showWhisper(
      'You pulled the manhole shut behind you—the mutant cannot climb! Solve the 4 Tomb Symbol/Date Seals to unlock the Pier Boat.'
    );
    this.emitHud();
  }

  private startBoatDeparture(): void {
    if (this.boatDepartureActive) return;
    if (!this.unlockedDoors.has('graveyard_pier_gate')) {
      this.audio.playUiSound('locked');
      this.showWhisper('Unlock the South Pier Gate first via the Crypt & Tombstone Symbol/Date Lock.');
      return;
    }
    this.boatDepartureActive = true;
    this.boatDepartureTimer = 0;
    this.audio.playUiSound('unlock');
    this.audio.playBoatOutboard();
    this.showWhisper('Engine caught — pulling out from Blacklake pier...');
    this.emitHud();
  }

  public solveTombLock(puzzleId: string): void {
    if (puzzleId === 'graveyard_pier_gate' && this.currentZone) {
      this.unlockedDoors.add('graveyard_pier_gate');
      this.audio.playUiSound('unlock');
      if (this.currentZone.pierGateCollider) {
        this.currentZone.pierGateCollider.active = false;
      }
      this.currentZone.pierGateTargetX = -2.95;
      this.audio.playGateSlide({ x: 0, y: 1.25, z: 14.0 });
      const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_pier_gate');
      if (kp) kp.subLabel = 'Unlocked (Cross 1 · Skull 9 · Crescent 8 · Lantern 4)';
      const gateDoor = this.currentZone.interactables.find((i) => i.id === 'door_graveyard_pier_gate');
      if (gateDoor) {
        gateDoor.label = 'South Pier Gate [Open]';
        gateDoor.subLabel = 'Walk South to Escape Boat';
      }
      this.showWhisper('South Pier Gate unbolted! Walk down the wooden pier to board your boat.');
      this.saveCheckpoint();
      this.emitHud();
    }
  }

  public solveKeypad(puzzleId: string): void {
    this.audio.playUiSound('unlock');

    if (puzzleId === 'gatehouse_main_gate' && this.currentZone) {
      this.unlockedDoors.add(puzzleId);
      const col = this.currentZone.colliders.find((c) => c.id === 'gate_lock');
      if (col) col.active = false;
      this.currentZone.gateTargetAngle = 1.32;
      this.audio.playDoorCreak({ x: 0, y: 1.5, z: -5.5 }, true);
      const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_gatehouse');
      if (kp) kp.subLabel = 'Unlocked (1024)';
      const door = this.currentZone.interactables.find((i) => i.id === 'door_gatehouse_to_reception');
      if (door) {
        door.label = 'Sanatorium Iron Gate';
        door.subLabel = 'Enter Main Reception';
      }
      // Show the twin wrought-iron gates swinging wide open, then enter Blacklake Sanatorium immediately
      this.playerPos.set(-0.6, 1.65, -2.5);
      this.pendingGateTransitionTimer = 1.35;
      this.showWhisper('Gatehouse lock disengaged. Opening Blacklake Sanatorium...');
    } else if (puzzleId === 'door_basement_lift' && this.currentZone) {
      this.unlockedDoors.add(puzzleId);
      const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_basement_lift');
      if (kp) kp.subLabel = 'Unlocked (0408)';
      const door = this.currentZone.interactables.find((i) => i.id === 'door_hydro_to_basement');
      if (door) {
        door.label = 'Sub-Basement Service Lift';
        door.subLabel = 'Descend to Flooded Sub-Basement';
      }
      this.showWhisper('Service lift override accepted. Enter the lift.');
    } else if (puzzleId === 'crypt_altar' && this.currentZone) {
      this.solvedPuzzles.add('crypt_altar');
      this.currentZone.cryptLidOpen = true;
      const sealInter = this.currentZone.interactables.find((i) => i.id === 'crypt_reliquary_seal');
      if (sealInter) {
        sealInter.collected = true;
        sealInter.hitBox.layers.disableAll();
      }
      const t8Inter = this.currentZone.interactables.find((i) => i.id === 'tape_08');
      if (t8Inter) {
        t8Inter.hitBox.layers.enable(1);
      }
      const altarInter = this.currentZone.interactables.find((i) => i.id === 'puzzle_crypt_altar');
      if (altarInter) {
        altarInter.label = 'Crypt Stone Altar [Unsealed]';
        altarInter.subLabel = 'Reliquary Seal Open (0629)';
      }
      this.audio.playStoneGrind({ x: 0, y: 1.0, z: -20.6 });
      this.showWhisper('The stone reliquary lid ground open behind the altar! Retrieve TAPE 08.');
    } else if (puzzleId === 'graveyard_pier_gate' && this.currentZone) {
      this.unlockedDoors.add('graveyard_pier_gate');
      if (this.currentZone.pierGateCollider) {
        this.currentZone.pierGateCollider.active = false;
      }
      this.currentZone.pierGateTargetX = -2.95;
      this.audio.playGateSlide({ x: 0, y: 1.25, z: 14.0 });
      const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_pier_gate');
      if (kp) kp.subLabel = 'Unlocked (1984)';
      const gateDoor = this.currentZone.interactables.find((i) => i.id === 'door_graveyard_pier_gate');
      if (gateDoor) {
        gateDoor.label = 'South Pier Gate [Open]';
        gateDoor.subLabel = 'Sprint South to Escape Boat';
      }
      this.showWhisper('Pier Gate unlocked (1984)! Sprint south down the pier to the Escape Boat!');
    }
    this.saveCheckpoint();
    this.emitHud();
  }

  public updateBreaker(puzzleId: string, switches: [boolean, boolean, boolean]): boolean {
    this.audio.playUiSound('breaker_flip');

    if (puzzleId === 'ward_breaker') {
      this.wardBreakerState = [...switches] as [boolean, boolean, boolean];
      if (switches[0] && switches[1] && !switches[2]) {
        this.solvedPuzzles.add('ward_breaker');
        this.audio.playUiSound('unlock');
        if (this.currentZone) {
          const br = this.currentZone.interactables.find((i) => i.id === 'puzzle_ward_breaker');
          if (br) br.subLabel = 'Ward Lights Energized';
          for (const sw of this.currentZone.lightSwitches) {
            if (sw.requiresBreakerId === 'ward_breaker') {
              sw.interactable.subLabel = sw.isOn ? 'Turn Lights OFF' : 'Turn Lights ON';
            }
          }
        }
        this.showWhisper(
          'St. Jude Ward power restored! Wall light switches across the Infirmary are now live.'
        );
        this.saveCheckpoint();
        this.emitHud();
        return true;
      }
      this.saveCheckpoint();
      this.emitHud();
      return false;
    }

    this.breakerState = [...switches] as [boolean, boolean, boolean];
    if (switches[0] && !switches[1] && switches[2]) {
      this.solvedPuzzles.add('hydro_breaker');
      this.audio.playUiSound('unlock');
      if (this.currentZone) {
        const br = this.currentZone.interactables.find((i) => i.id === 'puzzle_hydro_breaker');
        if (br) br.subLabel = 'Lift Relay Energized';
        const kp = this.currentZone.interactables.find((i) => i.id === 'keypad_basement_lift');
        if (kp) {
          kp.subLabel = this.unlockedDoors.has('door_basement_lift')
            ? 'Unlocked (0408)'
            : 'Enter 4-Digit Override Code';
        }
      }
      this.showWhisper('Lift relay energized! Enter override code on the lift keypad.');
      this.saveCheckpoint();
      this.emitHud();
      return true;
    }
    this.saveCheckpoint();
    this.emitHud();
    return false;
  }

  public getCollectedTapes(): string[] {
    return Array.from(this.collectedTapes);
  }

  public getCollectedNotes(): string[] {
    return Array.from(this.collectedNotes);
  }

  public getBreakerState(puzzleId?: string): [boolean, boolean, boolean] {
    if (puzzleId === 'ward_breaker') {
      return [...this.wardBreakerState] as [boolean, boolean, boolean];
    }
    return [...this.breakerState] as [boolean, boolean, boolean];
  }

  public getObjectiveWhisper(): string {
    if (this.boatDepartureActive) {
      return 'Pulling away from Blacklake Sanatorium across the fog...';
    }
    if (this.zoneId === 'sewer') {
      return this.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING
        ? 'SPRINT [Shift] down the flooded sewer and climb the vertical exit ladder!'
        : 'Outrun the giant mutant down the flooded sewer — reach the exit hatch!';
    }
    if (this.graveyardEscapeActive) {
      return this.unlockedDoors.has('graveyard_pier_gate')
        ? 'South Pier Gate open! Walk down the wooden pier to pilot the Escape Boat.'
        : 'Inspect the 4 Tombstone & Crypt Symbol/Date markers to unbolt the South Pier Gate.';
    }
    if (this.vaultBreachWaitingTurn) {
      return 'MUTANT BREACHED BEHIND YOU — TURN AROUND! Loud sound at East Rack can disorient it!';
    }
    if (this.soundOverloadActive) {
      return `MUTANT AGGRESSIVE! Sprint to East Rack & press SOUND ON / MAX VOLUME (${Math.ceil(this.soundOverloadTimer)}s)!`;
    }
    if (this.soundOverloadDone) {
      return this.zoneId === 'vault'
        ? 'Mutant disoriented! Run upstairs to the Flooded Sub-Basement Secret Sewer Door!'
        : 'Enter the Secret Sewer Door along the South-West Sub-Basement wall!';
    }
    if (this.cctvActivated) {
      return 'Watch the Incident 408 projector screening — listen closely behind the south door...';
    }
    if (this.zoneId === 'gatehouse') {
      return this.unlockedDoors.has('gatehouse_main_gate')
        ? 'Enter Main Reception through the Iron Gate, or explore the West Memorial Graveyard.'
        : 'Search the Guard Booth (1024) or explore the West Memorial Graveyard & Crypt.';
    }
    if (this.zoneId === 'graveyard') {
      if (!this.solvedPuzzles.has('crypt_altar')) {
        return 'Read the 3 marked cipher headstones outside, then unlock the Stone Crypt Altar.';
      }
      if (!this.collectedTapes.has('tape_08')) {
        return 'Retrieve TAPE 08 from the unsealed Stone Reliquary inside the Crypt.';
      }
      return 'Return east through the cemetery gate to the Gatehouse Courtyard.';
    }
    if (this.zoneId === 'reception') {
      if (!this.inventoryItems.has('item_brass_key')) {
        return 'Search the Isolation Cells (101–104) or West Detention Cells for the Brass Wing Key.';
      }
      if (!this.inventoryItems.has('item_hydro_card')) {
        return 'Unlock the Nurses’ Station to retrieve the East Wing Keycard.';
      }
      return 'Proceed east into St. Jude Large Infirmary.';
    }
    if (this.zoneId === 'cells') {
      return 'Inspect Patient Detention Cells (P-01 to P-06) & Guard Desk, or return east to Main Reception.';
    }
    if (this.zoneId === 'infirmary') {
      if (!this.inventoryItems.has('item_infirmary_key')) {
        return 'Search the 14-bed Large Infirmary & South-West Scrub Room for the Hydrotherapy Airlock Key.';
      }
      return 'Unlock the East Hydrotherapy Airlock Door.';
    }
    if (this.zoneId === 'hydrotherapy') {
      if (!this.solvedPuzzles.has('hydro_breaker')) {
        return 'Inspect the Observation Booth (grab Patient Map & check NV) and set the Breaker Cabinet.';
      }
      if (!this.unlockedDoors.has('door_basement_lift')) {
        return 'Enter the 4-digit Lift Override Code (0408) at the East Service Lift.';
      }
      return 'Take the Service Lift down into the Flooded Sub-Basement.';
    }
    if (this.zoneId === 'basement') {
      if (!this.solvedPuzzles.has('basement_valves')) {
        return `Bleed the boiler valves in sequence: B -> C -> A (${this.valveProgress}/3 open).`;
      }
      return 'Descend to the CCTV Room to turn on the CCTV cameras and retrieve the old incident recordings.';
    }
    return 'Turn on the CCTV cameras and retrieve the old incident recordings.';
  }

  private resolveFloorSurface(x: number, z: number): FloorSurface {
    if (!this.currentZone) return 'concrete';
    for (const sz of this.currentZone.surfaceZones) {
      if (x >= sz.minX && x <= sz.maxX && z >= sz.minZ && z <= sz.maxZ) {
        return sz.surface;
      }
    }
    return this.currentZone.defaultSurface;
  }

  private tryMovePlayer(dx: number, dz: number): void {
    if (!this.currentZone) return;
    const radius = 0.36;
    const collides = (tx: number, tz: number, col: AabbCollider) =>
      col.active &&
      tx + radius > col.minX &&
      tx - radius < col.maxX &&
      tz + radius > col.minZ &&
      tz - radius < col.maxZ;

    // Penetration-safe X step: allow sliding out if currently overlapping a collider
    let nextX = this.playerPos.x + dx;
    for (const col of this.currentZone.colliders) {
      if (collides(nextX, this.playerPos.z, col)) {
        const alreadyInside = collides(this.playerPos.x, this.playerPos.z, col);
        const cx = (col.minX + col.maxX) * 0.5;
        if (alreadyInside && Math.abs(nextX - cx) > Math.abs(this.playerPos.x - cx)) {
          continue;
        }
        nextX = this.playerPos.x;
        break;
      }
    }
    this.playerPos.x = nextX;

    // Penetration-safe Z step
    let nextZ = this.playerPos.z + dz;
    for (const col of this.currentZone.colliders) {
      if (collides(this.playerPos.x, nextZ, col)) {
        const alreadyInside = collides(this.playerPos.x, this.playerPos.z, col);
        const cz = (col.minZ + col.maxZ) * 0.5;
        if (alreadyInside && Math.abs(nextZ - cz) > Math.abs(this.playerPos.z - cz)) {
          continue;
        }
        nextZ = this.playerPos.z;
        break;
      }
    }
    this.playerPos.z = nextZ;
  }

  private triggerSignalBlackout(): void {
    if (this.activeLocker) {
      this.exitLocker();
    }
    this.audio.playUiSound('blackout_collapse');
    this.blackoutBanner = 'SIGNAL LOST — RECOVERING TAPE HEAD';
    this.blackoutBannerTimer = 3.4;
    this.blackoutFlashTimer = 1.65;
    this.manualCutTear = 1.0;

    if (this.currentZone) {
      this.playerPos.copy(this.currentZone.spawnPos);
      this.yaw = this.currentZone.spawnYaw;
      this.pitch = 0;
    }
    this.sanity = 48;
    this.battery = Math.max(this.battery, 25);
    this.saveCheckpoint();
    this.emitHud();
  }

  private updateFrame(dt: number): void {
    this.elapsed += dt;
    if (this.cutBannerTimer > 0) {
      this.cutBannerTimer -= dt;
      if (this.cutBannerTimer <= 0) this.cutBanner = null;
    }
    if (this.activeWhisperTimer > 0) {
      this.activeWhisperTimer -= dt;
      if (this.activeWhisperTimer <= 0) this.activeWhisper = null;
    }
    if (this.chapterCardTimer > 0) {
      this.chapterCardTimer -= dt;
      if (this.chapterCardTimer <= 0) this.chapterCard = null;
    }
    if (this.blackoutBannerTimer > 0) {
      this.blackoutBannerTimer -= dt;
      if (this.blackoutBannerTimer <= 0) this.blackoutBanner = null;
    }
    if (this.blackoutFlashTimer > 0) {
      this.blackoutFlashTimer = Math.max(0, this.blackoutFlashTimer - dt);
    }
    this.manualCutTear = Math.max(0, this.manualCutTear - dt * 0.9);

    // Update flickering ceiling lights, swinging doors, particles, & water shader
    if (this.currentZone) {
      if (this.currentZone.waterUniforms) {
        this.currentZone.waterUniforms.uTime.value = this.elapsed;
      }
      for (const fl of this.currentZone.flickerLights) {
        if (!fl.active) {
          fl.light.intensity = 0;
          if (fl.bulbMesh) {
            (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setHex(0x161616);
          }
          continue;
        }
        const wave =
          Math.sin(this.elapsed * fl.speed + fl.phase) *
          Math.sin(this.elapsed * (fl.speed * 2.3) + fl.phase);
        const dropout = fl.steady
          ? 0.96 + Math.sin(this.elapsed * 24 + fl.phase) * 0.04
          : wave > 0.72
            ? 0.12
            : 1.0;
        const escapeBoost = this.escapeActive ? (Math.sin(this.elapsed * 16) > 0 ? 1.5 : 0.15) : 1.0;
        const directorDrop = this.isPlaying ? this.previewLightsBlackout : 1.0;
        fl.light.intensity = fl.baseIntensity * dropout * escapeBoost * directorDrop;
        if (fl.bulbMesh) {
          (fl.bulbMesh.material as THREE.MeshBasicMaterial).color.setScalar(
            dropout < 0.5 || directorDrop < 0.5 ? 0.16 : 0.98
          );
        }
      }
      if (this.zoneId !== 'gatehouse' && this.zoneId !== 'graveyard') {
        const litRatio = this.getIndoorLitRoomRatio();
        const targetAmbient =
          litRatio > 0
            ? Math.max(this.currentZone.ambientIntensity, 0.56 * litRatio)
            : this.currentZone.ambientIntensity;
        const targetFog =
          litRatio > 0
            ? this.currentZone.fogDensity * (1 - 0.68 * litRatio)
            : this.currentZone.fogDensity;
        this.ambientLight.intensity = THREE.MathUtils.damp(
          this.ambientLight.intensity,
          targetAmbient,
          16,
          dt
        );
        const fog = this.scene.fog as THREE.FogExp2;
        fog.density = THREE.MathUtils.damp(fog.density, targetFog, 14, dt);
      }
      if (
        this.currentZone.gateLeftPivot &&
        this.currentZone.gateRightPivot &&
        this.currentZone.gateCurrentAngle !== undefined &&
        this.currentZone.gateTargetAngle !== undefined &&
        Math.abs(this.currentZone.gateCurrentAngle - this.currentZone.gateTargetAngle) > 0.002
      ) {
        this.currentZone.gateCurrentAngle = THREE.MathUtils.damp(
          this.currentZone.gateCurrentAngle,
          this.currentZone.gateTargetAngle,
          5.5,
          dt
        );
        this.currentZone.gateLeftPivot.rotation.y = -this.currentZone.gateCurrentAngle;
        this.currentZone.gateRightPivot.rotation.y = this.currentZone.gateCurrentAngle;
      }
      for (const door of this.currentZone.swingingDoors) {
        if (Math.abs(door.currentAngle - door.targetAngle) > 0.002) {
          door.currentAngle = THREE.MathUtils.damp(door.currentAngle, door.targetAngle, 7.5, dt);
          door.pivot.rotation.y = door.baseRotY + door.currentAngle;
        }
      }
      for (const locker of this.currentZone.lockers) {
        if (Math.abs(locker.doorCurrentAngle - locker.doorTargetAngle) > 0.002) {
          locker.doorCurrentAngle = THREE.MathUtils.damp(
            locker.doorCurrentAngle,
            locker.doorTargetAngle,
            7.0,
            dt
          );
          locker.doorPivot.rotation.y = locker.doorCurrentAngle;
        }
      }
      if (
        this.currentZone.pierGateGroup &&
        this.currentZone.pierGateTargetX !== undefined &&
        Math.abs(this.currentZone.pierGateGroup.position.x - this.currentZone.pierGateTargetX) > 0.002
      ) {
        this.currentZone.pierGateGroup.position.x = THREE.MathUtils.damp(
          this.currentZone.pierGateGroup.position.x,
          this.currentZone.pierGateTargetX,
          4.2,
          dt
        );
      }
      if (this.currentZone.cryptReliquaryLid) {
        const lid = this.currentZone.cryptReliquaryLid;
        const targetX = this.currentZone.cryptLidOpen ? 1.45 : 0;
        const targetRotY = this.currentZone.cryptLidOpen ? 0.22 : 0;
        if (Math.abs(lid.position.x - targetX) > 0.002 || Math.abs(lid.rotation.y - targetRotY) > 0.002) {
          lid.position.x = THREE.MathUtils.damp(lid.position.x, targetX, 3.8, dt);
          lid.rotation.y = THREE.MathUtils.damp(lid.rotation.y, targetRotY, 3.8, dt);
        }
      }
      if (this.currentZone.boilerValves) {
        for (const bv of this.currentZone.boilerValves) {
          if (Math.abs(bv.currentRotX - bv.targetRotX) > 0.002) {
            bv.currentRotX = THREE.MathUtils.damp(bv.currentRotX, bv.targetRotX, 6.2, dt);
            bv.mesh.rotation.x = bv.currentRotX;
          }
        }
      }
      if (this.currentZone.arrivalBoatGroup) {
        const boat = this.currentZone.arrivalBoatGroup;
        boat.position.y = 0.04 + Math.sin(this.elapsed * 1.4) * 0.025;
        boat.rotation.z = Math.sin(this.elapsed * 1.15) * 0.022;
        boat.rotation.x = Math.cos(this.elapsed * 0.95) * 0.015;
      }
      if (this.currentZone.escapeBoatGroup && !this.boatDepartureActive) {
        const boat = this.currentZone.escapeBoatGroup;
        boat.position.y = 0.08 + Math.sin(this.elapsed * 1.55) * 0.028;
        boat.rotation.z = Math.sin(this.elapsed * 1.25) * 0.025;
        boat.rotation.x = Math.cos(this.elapsed * 1.05) * 0.016;
      }
      if (this.currentZone.particles) {
        const posAttr = this.currentZone.particles.geometry.getAttribute(
          'position'
        ) as THREE.BufferAttribute;
        const driftY = this.currentZone.particleDriftY ?? 0.08;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < posAttr.count; i++) {
          const idx = i * 3;
          arr[idx + 1] += driftY * dt;
          arr[idx] += Math.sin(this.elapsed * 0.6 + i) * 0.025 * dt;
          if (arr[idx + 1] > 3.3) arr[idx + 1] = 0.2;
        }
        posAttr.needsUpdate = true;
      }
    }

    // Title screen slow haunting pan from foggy pier toward Sanatorium Iron Gate
    if (!this.isPlaying) {
      this.camera.position.set(Math.sin(this.elapsed * 0.14) * 1.4, 1.85, 7.8);
      this.camera.lookAt(0, 1.95, -5.8);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.set(0, 1.9, -6.2);
      this.camcorderSpot.intensity = 18.0;
      this.camcorderSpillSpot.intensity = 3.8;
      this.camcorderFillLight.position
        .copy(this.camera.position)
        .addScaledVector(_forwardVec, 0.9);
      this.camcorderFillLight.intensity = 0.75;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value =
        0.06 + (Math.sin(this.elapsed * 0.9) > 0.94 ? 0.25 : 0);
      this.vhsPipeline.uniforms.uNightVision.value = 0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;
      return;
    }

    if (this.isPaused) {
      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      return;
    }

    // Guided Boat-Pier Prologue
    if (this.prologueActive) {
      this.prologueTimer += dt;
      if (this.prologueTimer < 3.2) {
        this.prologueCaption = 'OCT 24 1986 // BLACKLAKE PIER';
      } else if (this.prologueTimer < 6.4) {
        this.prologueCaption = 'The documentary crew never returned from the lower wards.';
      } else {
        this.prologueCaption = 'Camcorder online. Search the guard booth.';
      }

      const targetPitch = this.prologueTimer < 3.5 ? 0.08 : 0.0;
      this.pitch = THREE.MathUtils.damp(this.pitch, targetPitch, 1.2, dt);
      this.camera.position.set(
        Math.sin(this.elapsed * 0.5) * 0.04,
        1.65 + Math.sin(this.elapsed * 1.1) * 0.015,
        13.5 - Math.min(0.6, this.prologueTimer * 0.06)
      );
      const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
      this.camcorderSpot.intensity = 9.5;
      this.camcorderSpillSpot.intensity = 2.2;
      this.camcorderFillLight.position
        .copy(this.camera.position)
        .addScaledVector(_forwardVec, 0.7);
      this.camcorderFillLight.intensity = 0.5;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value = Math.max(0.05, this.manualCutTear);
      this.vhsPipeline.uniforms.uNightVision.value = 0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = this.prologueTimer < 1.2 ? 1.0 - this.prologueTimer / 1.2 : 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;

      if (this.prologueTimer >= 9.2) {
        this.skipPrologue(false);
      } else {
        this.hudEmitAccum += dt;
        if (this.hudEmitAccum >= 0.08) {
          this.hudEmitAccum = 0;
          this.emitHud();
        }
      }
      return;
    }

    this.elapsedTapeSeconds += dt;

    if (!this.chapterCard && this.onboardingStep >= 0 && this.onboardingStep < 3) {
      this.onboardingStepTimer -= dt;
      if (this.onboardingStepTimer <= 0) {
        this.nextOnboardingTip();
      }
    }

    // Boat Departure Cutscene Animation (5.5s gliding into Blacklake fog -> Best Ending)
    if (this.boatDepartureActive) {
      this.boatDepartureTimer += dt;
      const boat = this.currentZone?.escapeBoatGroup;
      const t = this.boatDepartureTimer;
      if (boat) {
        boat.position.z = 26.2 + t * 4.0;
        boat.position.x = Math.sin(t * 0.9) * 0.35;
        boat.rotation.z = Math.sin(t * 2.4) * 0.04;
        boat.rotation.x = -0.025 + Math.cos(t * 1.9) * 0.018;
      }
      const bx = boat ? boat.position.x : 0;
      const bz = boat ? boat.position.z : 26.2 + t * 4.0;
      this.camera.position.set(bx, 1.38 + Math.sin(t * 2.6) * 0.03, bz - 0.5);
      // Pan gaze slowly from receding Blacklake pier/lantern toward open fog horizon
      const lookBackProgress = Math.min(1, t / 3.4);
      const lookX = Math.sin(lookBackProgress * 0.65) * 1.4;
      const lookZ = bz - 16.0;
      this.camera.lookAt(lookX, 2.05, lookZ);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 10);
      this.camcorderSpot.intensity = 16.0;
      this.camcorderSpillSpot.intensity = 3.2;
      this.camcorderFillLight.position.copy(this.camera.position).addScaledVector(_forwardVec, 0.85);
      this.camcorderFillLight.intensity = 0.65;

      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
      this.vhsPipeline.uniforms.uTrackingTear.value = 0.05;
      this.vhsPipeline.uniforms.uNightVision.value = this.nightVisionOn ? 1.0 : 0.0;
      this.vhsPipeline.uniforms.uFlash.value = 0;
      this.vhsPipeline.uniforms.uBlackout.value = t > 4.2 ? Math.min(1.0, (t - 4.2) / 1.25) : 0;
      this.vhsPipeline.uniforms.uZoom.value = 1.0;
      this.vhsPipeline.uniforms.uSanityWarp.value = 0;
      this.vhsPipeline.uniforms.uLockerSlits.value = 0;

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.08) {
        this.hudEmitAccum = 0;
        this.emitHud(0.18, null);
      }

      if (t >= 5.5) {
        this.triggerEnding('witness');
      }
      return;
    }

    // Periodic autosave every 8s while actively playing
    this.autosaveAccum += dt;
    if (this.autosaveAccum >= 8.0) {
      this.autosaveAccum = 0;
      this.saveCheckpoint();
    }

    // Cinematic Gatehouse opening transition immediately spawning inside Main Reception
    if (this.pendingGateTransitionTimer > 0) {
      this.pendingGateTransitionTimer -= dt;
      this.yaw = THREE.MathUtils.damp(this.yaw, 0, 5.5, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, 0.04, 5.5, dt);
      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, 0, 3.0, dt);
      this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, -5.2, 2.2, dt);

      this.camera.position.copy(this.playerPos);
      const gateEuler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(gateEuler);
      this.camera.getWorldDirection(_forwardVec);
      this.camcorderSpot.position.copy(this.camera.position);
      this.camcorderSpillSpot.position.copy(this.camera.position);
      this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
      this.camcorderSpot.intensity = 28.0;
      this.camcorderSpillSpot.intensity = 5.4;
      this.camcorderFillLight.position.copy(this.camera.position).addScaledVector(_forwardVec, 0.85);
      this.camcorderFillLight.intensity = 0.95;
      this.vhsPipeline.uniforms.uTime.value = this.elapsed;
      this.vhsPipeline.uniforms.uTrackingTear.value = 0.08;

      if (this.pendingGateTransitionTimer <= 0) {
        this.pendingGateTransitionTimer = 0;
        this.loadZone('reception', true);
        this.showWhisper('Entered Blacklake Sanatorium — Main Reception.');
        this.saveCheckpoint();
        this.emitHud();
      }
      return;
    }

    // Keyboard turn fallback (Q)
    const turnSpeed = 1.85;
    if (this.keys.has('KeyQ') && !this.activeLocker) {
      this.yaw += turnSpeed * dt;
    }

    // Movement (disabled while hiding inside locker)
    let moveF = 0;
    let moveR = 0;
    if (!this.activeLocker) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveF += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveF -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveR += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveR -= 1;
      moveF += this.touchMoveF;
      moveR += this.touchMoveR;
    }

    const rawLen = Math.hypot(moveF, moveR);
    const moving = rawLen > 0.05;
    const clampedMag = Math.min(1, rawLen);
    if (this.stamina <= 0.5) {
      this.sprintExhausted = true;
    } else if (this.stamina >= 20) {
      this.sprintExhausted = false;
    }
    const wantsSprint =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprinting;
    const sprinting = moving && wantsSprint && !this.sprintExhausted && this.stamina > 0.5;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 14 * dt);
    }

    const baseSpeed = sprinting ? 4.4 : 2.65;
    const waterSlow =
      this.resolveFloorSurface(this.playerPos.x, this.playerPos.z) === 'water' ? 0.8 : 1.0;
    const speed = baseSpeed * waterSlow;

    if (moving) {
      const nf = (moveF / rawLen) * clampedMag;
      const nr = (moveR / rawLen) * clampedMag;
      const dirX = -Math.sin(this.yaw) * nf + Math.cos(this.yaw) * nr;
      const dirZ = -Math.cos(this.yaw) * nf - Math.sin(this.yaw) * nr;
      const prevX = this.playerPos.x;
      const prevZ = this.playerPos.z;
      this.tryMovePlayer(dirX * speed * dt, dirZ * speed * dt);

      const movedDist = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
      this.bobPhase += movedDist * (sprinting ? 3.2 : 2.6);
      this.stepDistAccum += movedDist;
      if (this.stepDistAccum >= 1.28) {
        this.stepDistAccum = 0;
        const surf = this.resolveFloorSurface(this.playerPos.x, this.playerPos.z);
        this.audio.playFootstep(
          surf,
          { x: this.playerPos.x, y: 0.1, z: this.playerPos.z },
          sprinting ? 0.34 : 0.21
        );
      }
    } else {
      this.bobPhase += dt * 1.2;
    }

    // 2.5s walkable battery swap or normal battery drain: slow Halogen Lamp (~0.14%/s) vs. fast IR Night Vision (~1.05%/s)
    if (this.directorsPass) {
      this.battery = 100;
      this.batteryReloading = false;
      this.batteryReloadTimer = 0;
    } else if (this.batteryReloading) {
      this.batteryReloadTimer += dt;
      if (this.batteryReloadTimer >= this.batteryReloadDuration) {
        this.batteryReloading = false;
        this.batteryReloadTimer = 0;
        this.spareCells = Math.max(0, this.spareCells - 1);
        this.battery = 100;
        if (this.tape05IncidentPhase !== 'flicker' && this.lightLockoutTimer <= 0) {
          const canRestoreIr = this.isIrUnlocked() && this.preReloadNightVision;
          if (!this.preReloadFlashlight && !canRestoreIr) {
            this.flashlightOn = true;
          } else {
            this.flashlightOn = this.preReloadFlashlight;
            this.nightVisionOn = canRestoreIr;
          }
          this.syncNvVisibility();
        }
        this.audio.playUiSound('battery_load');
        this.showWhisper('Loaded fresh NiCd battery cell.');
        this.saveCheckpoint();
        this.emitHud();
      }
    } else {
      const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
      let drainRate = 0.02;
      if (this.flashlightOn) drainRate += 0.14;
      if (this.nightVisionOn) drainRate += 1.05;
      this.battery = Math.max(0, this.battery - drainRate * diffCfg.batteryDrainMult * dt);
      if (this.battery <= 0) {
        if (this.flashlightOn || this.nightVisionOn) {
          this.flashlightOn = false;
          this.nightVisionOn = false;
          this.syncNvVisibility();
          this.audio.playUiSound('locked');
          this.showWhisper('Camcorder battery depleted! Press R to load spare cell.');
        }
      }
    }

    // Automatic Secret Sewer Tunnel entry once stepping inside the unlocked sewer chamber
    if (
      this.zoneId === 'basement' &&
      this.soundOverloadDone &&
      this.playerPos.z >= 17.6 &&
      this.playerPos.x >= -12.8 &&
      this.playerPos.x <= -6.2
    ) {
      this.enterSecretSewerTunnel();
      return;
    }

    // Sewer Tunnel Ladder shaft check at South End (z >= 23.6)
    if (this.zoneId === 'sewer' && this.playerPos.z >= 23.6 && Math.abs(this.playerPos.x) <= 2.3) {
      if (this.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING) {
        this.climbSewerLadderToGraveyard();
        return;
      } else if (this.sewerSealedDeathTimer <= 0) {
        this.sewerSealedDeathTimer = 0.01;
        this.audio.playUiSound('locked');
        this.audio.playUiSound('mutant_roar');
        this.showWhisper('The manhole grate above the ladder is welded shut — you needed at least 8 of 10 VHS tapes!');
      }
    }

    if (this.zoneId === 'sewer' && this.sewerSealedDeathTimer > 0) {
      this.sewerSealedDeathTimer += dt;
      if (this.sewerSealedDeathTimer >= 1.2) {
        this.triggerEnding('bad_death');
        return;
      }
    }

    // Automatic Boat boarding at the end of Graveyard Escape Pier (once South Pier Gate unlocked)
    if (
      this.zoneId === 'graveyard' &&
      this.graveyardEscapeActive &&
      this.unlockedDoors.has('graveyard_pier_gate') &&
      this.playerPos.z >= 23.4 &&
      Math.abs(this.playerPos.x) <= 2.2
    ) {
      this.startBoatDeparture();
      return;
    }

    // One-time post-Tape-05 Sub-Basement incident (flicker -> optics off & 3s lockout -> fast sanity drop -> slow ghost walk & jumpscare)
    if (
      this.pendingTape05Incident &&
      !this.subBasementIncidentDone &&
      this.zoneId === 'basement' &&
      this.tape05IncidentPhase === 'none' &&
      !this.directorsPass
    ) {
      this.pendingTape05Incident = false;
      this.startTape05Incident();
    }
    this.updateTape05Incident(dt);

    // CCTV Room Screening Video Playback, Projector Light, Behind-Door Growl & Breach Loop
    if (this.zoneId === 'vault' && this.cctvActivated && this.currentZone) {
      const bounceFlicker =
        0.88 + Math.sin(this.elapsed * 31) * 0.07 + Math.cos(this.elapsed * 17) * 0.05;
      if (this.currentZone.projectorSpot) {
        this.currentZone.projectorSpot.intensity = 17.5 * bounceFlicker;
      }
      if (this.currentZone.projectorBounceLight) {
        this.currentZone.projectorBounceLight.intensity = 3.6 * bounceFlicker;
      }
      if (this.currentZone.projectorBeamMesh) {
        this.currentZone.projectorBeamMesh.visible = true;
      }

      if (!this.soundOverloadDone) {
        this.surgeryPlaybackTimer += dt;
        this.surgeryVideo.update(
          true,
          this.surgeryPlaybackTimer,
          this.soundOverloadActive || this.vaultBreachWaitingTurn,
          false
        );

        // 11.5s: Mutant crawling and guttural growls emanate from behind the south CCTV door
        if (this.surgeryPlaybackTimer >= 11.5 && !this.vaultDoorGrowlPlayed) {
          this.vaultDoorGrowlPlayed = true;
          this.audio.playSpatialCue('mutant_crawl_growl', { x: 0, y: 0.9, z: 13.0 });
          this.manualCutTear = Math.max(this.manualCutTear, 0.48);
          this.showWhisper(
            'Wet crawling and deep growls echoed right behind the south CCTV door...'
          );
        }

        // 14.0s: Mutant tears open the south CCTV door and enters aggressively
        if (this.surgeryPlaybackTimer >= 14.0 && !this.vaultBreachTriggered) {
          this.vaultBreachTriggered = true;
          if (this.currentZone.vaultAnteDoor) {
            const door = this.currentZone.vaultAnteDoor;
            door.locked = false;
            door.isOpen = true;
            door.targetAngle = 1.55;
            door.collider.active = false;
            door.interactable.subLabel = 'Breached Open';
            this.audio.playDoorCreak(door.worldPos, true);
          }
          this.audio.playSpatialCue('mutant_crawl_growl', { x: 0, y: 1.1, z: 10.5 });
          this.mutantState = 'aggressive';
          this.mutantPos.set(0, 0, 9.6);
          this.mutantGroup.visible = true;
          this.vaultBreachWaitingTurn = true;
          this.vaultBreachTurnTimer = 4.0;
          this.manualCutTear = 0.9;
          if (this.currentZone.soundButtonBeaconLight) {
            this.currentZone.soundButtonBeaconLight.intensity = 3.2;
          }
          this.showWhisper(
            'The blast door burst open behind you — TURN AROUND! Loud sound can disorient the mutant!'
          );
          this.emitHud();
        }

        // Start 10s countdown when player turns toward the door/mutant OR after 4s fail-safe
        if (this.vaultBreachWaitingTurn) {
          this.vaultBreachTurnTimer -= dt;
          const lookX = -Math.sin(this.yaw);
          const lookZ = -Math.cos(this.yaw);
          const toMutX = this.mutantPos.x - this.playerPos.x;
          const toMutZ = this.mutantPos.z - this.playerPos.z;
          const toMutLen = Math.hypot(toMutX, toMutZ) || 1;
          const dot = (lookX * toMutX + lookZ * toMutZ) / toMutLen;
          if (dot > 0.35 || this.vaultBreachTurnTimer <= 0) {
            this.vaultBreachWaitingTurn = false;
            this.soundOverloadActive = true;
            this.soundOverloadTimer = 10.0;
            this.soundOverloadLastWholeSec = 10;
            this.audio.playUiSound('mutant_roar');
            this.manualCutTear = 0.85;
            this.showWhisper(
              'LOUD SOUND DISORIENTS IT! Sprint to East Rack & press SOUND ON / MAX VOLUME!'
            );
            this.emitHud();
          }
        }

        if (this.soundOverloadActive) {
          this.soundOverloadTimer -= dt;
          const wholeSec = Math.ceil(this.soundOverloadTimer);
          if (wholeSec < this.soundOverloadLastWholeSec && wholeSec > 0) {
            this.soundOverloadLastWholeSec = wholeSec;
            this.audio.playUiSound('countdown_tick');
          }
          if (this.soundOverloadTimer <= 0) {
            this.soundOverloadTimer = 0;
            if (!this.directorsPass) {
              this.triggerDeath(
                'You failed to trigger SOUND ON / MAX VOLUME before the mutant tore across the CCTV room.',
                true
              );
              return;
            }
          }
        }
      } else {
        // Post-overload loop keeps the projector screen lit while the mutant stays disoriented
        this.surgeryPlaybackTimer += dt;
        this.surgeryVideo.update(true, this.surgeryPlaybackTimer, false, true);
      }
    }

    // Dedicated Mutant AI State Machine (Aggressive / Disoriented / Sewer Pursuit)
    this.updateMutantBehavior(dt);

    // Smooth optical zoom, subtle sprint push, & camcorder FOV
    this.zoomLevel = THREE.MathUtils.damp(this.zoomLevel, this.targetZoom, 8.5, dt);
    const targetSprintFov =
      !Boolean(this.activeLocker) && sprinting && !this.settings.reducedFlash ? 4.5 : 0;
    this.sprintFovOffset = THREE.MathUtils.damp(this.sprintFovOffset, targetSprintFov, 7.0, dt);
    const targetFov = (62 + this.sprintFovOffset) / this.zoomLevel;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    // Horror Director update (yields random stalker when climax/sewer/scripted-incident owns scene; safe tomb ambiance in graveyard finale)
    const isHiding = Boolean(this.activeLocker);
    const graveyardSafeFinale = this.zoneId === 'graveyard' && this.graveyardEscapeActive;
    const suppressDirectorStalker =
      this.mutantState !== 'idle' ||
      this.cctvActivated ||
      this.soundOverloadDone ||
      this.zoneId === 'sewer' ||
      this.tape05IncidentPhase !== 'none' ||
      graveyardSafeFinale;
    const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
    const dirOut = this.currentZone
      ? this.director.update(
          dt,
          this.elapsed,
          this.currentZone,
          this.entityGroup,
          this.playerPos,
          this.yaw,
          this.pitch,
          this.flashlightOn,
          this.nightVisionOn,
          this.zoomLevel,
          this.escapeActive,
          this.settings.reducedFlash,
          this.sanity,
          isHiding,
          this.audio,
          this.directorsPass,
          suppressDirectorStalker,
          graveyardSafeFinale,
          diffCfg.sanityDropMult
        )
      : {
          tension: 0.1,
          trackingTear: 0.04,
          flash: 0,
          blackout: 0,
          lightsBlackout: 1.0,
          whisperText: null,
          cameraNudgeYaw: 0,
          cameraNudgePitch: 0,
          batteryDrain: 0,
          scareTriggered: false,
          doorSlamTriggered: false,
          sanityDelta: 0,
          sanityWarp: 0,
          blackoutTriggered: false,
        };

    this.previewLightsBlackout = dirOut.lightsBlackout;
    if (this.tape05IncidentPhase === 'none') {
      this.sanity = THREE.MathUtils.clamp(this.sanity + dirOut.sanityDelta, 0, 100);
    } else {
      this.sanity = THREE.MathUtils.clamp(this.sanity, 18, 100);
    }
    this.lastSanityWarp = dirOut.sanityWarp;

    if (dirOut.scareTriggered) {
      this.scaresEndured += 1;
      this.battery = Math.max(6, this.battery - dirOut.batteryDrain * diffCfg.batteryDrainMult);
      if (!this.settings.reducedFlash && !this.activeLocker) {
        this.yaw += dirOut.cameraNudgeYaw;
        this.pitch = THREE.MathUtils.clamp(
          this.pitch + dirOut.cameraNudgePitch,
          -Math.PI * 0.43,
          Math.PI * 0.43
        );
      }
    }

    if (dirOut.blackoutTriggered && this.tape05IncidentPhase === 'none') {
      this.triggerSignalBlackout();
      return;
    }

    // Camera position with handheld sway/bob, turn roll inertia, & dip during 2.5s battery swap
    const reloadEase = this.batteryReloading
      ? Math.sin(Math.min(1, this.batteryReloadTimer / this.batteryReloadDuration) * Math.PI)
      : 0;
    const motionAtten = this.settings.reducedFlash ? 0.35 : 1.0;
    const bobAmp = isHiding
      ? 0.004
      : (moving ? (sprinting ? 0.055 : 0.032) : 0.008) * motionAtten;
    const bobY = Math.sin(this.bobPhase * 2) * bobAmp - 0.028 * reloadEase;
    const swayX = Math.cos(this.bobPhase) * bobAmp * 0.6;
    this.camera.position.set(this.playerPos.x + swayX, this.playerPos.y + bobY, this.playerPos.z);

    const yawRate = THREE.MathUtils.clamp((this.yaw - this.prevYawForBank) / Math.max(0.001, dt), -6, 6);
    this.prevYawForBank = this.yaw;
    const maxBank = isHiding || this.settings.reducedFlash ? 0 : 0.022;
    const targetBank = THREE.MathUtils.clamp(-yawRate * 0.0045, -maxBank, maxBank);
    this.rollBank = THREE.MathUtils.damp(this.rollBank, targetBank, 9.0, dt);
    const stepRoll =
      isHiding || this.settings.reducedFlash
        ? 0
        : Math.cos(this.bobPhase) * (moving ? (sprinting ? 0.014 : 0.0065) : 0.0015);

    const euler = new THREE.Euler(
      this.pitch - 0.075 * reloadEase,
      this.yaw,
      0.05 * reloadEase + this.rollBank + stepRoll,
      'YXZ'
    );
    this.camera.quaternion.setFromEuler(euler);
    this.camera.getWorldDirection(_forwardVec);

    // Matte-dark water tuning: soft diffuse lamp falloff without blinding specular sun glare
    if (this.currentZone) {
      const applyWaterMat = (mesh: THREE.Mesh) => {
        const wMat = mesh.material as THREE.MeshStandardMaterial;
        wMat.envMapIntensity = 0;
        if (this.flashlightOn) {
          wMat.roughness = 0.76;
          wMat.metalness = 0.04;
        } else {
          wMat.roughness = 0.94;
          wMat.metalness = 0.02;
        }
      };
      if (this.currentZone.waterMesh) applyWaterMat(this.currentZone.waterMesh);
      if (this.currentZone.extraWaterMeshes) {
        for (const extraW of this.currentZone.extraWaterMeshes) {
          applyWaterMat(extraW);
        }
      }
    }

    // High-output halogen camcorder lamp & spill (zero light indoors when lamp + IR are off)
    const lowFlicker = this.battery < 12 ? (Math.sin(this.elapsed * 25) > 0 ? 1 : 0.35) : 1;
    const incidentFlicker = this.tape05IncidentPhase === 'flicker' ? this.incidentFlickerMult : 1.0;
    const approachGlow = this.tape05IncidentPhase === 'approach' ? 0.35 : 0.0;
    this.camcorderSpot.position.copy(this.camera.position);
    this.camcorderSpillSpot.position.copy(this.camera.position);
    this.camcorderTarget.position.copy(this.camera.position).addScaledVector(_forwardVec, 8);
    this.camcorderSpot.intensity = this.flashlightOn
      ? 28.0 * lowFlicker * incidentFlicker
      : this.nightVisionOn
        ? 4.6 * incidentFlicker
        : approachGlow;

    this.camcorderSpillSpot.intensity = this.flashlightOn
      ? 5.4 * lowFlicker * incidentFlicker
      : this.nightVisionOn
        ? 1.7 * incidentFlicker
        : approachGlow * 0.4;

    this.camcorderFillLight.position
      .copy(this.camera.position)
      .addScaledVector(_forwardVec, 0.55);
    this.camcorderFillLight.intensity = this.flashlightOn
      ? 0.95 * lowFlicker * incidentFlicker
      : this.nightVisionOn
        ? 0.72 * incidentFlicker
        : approachGlow * 0.35;

    // Sync HRTF AudioListener to camera orientation
    this.audio.updateListener(
      {
        x: this.camera.position.x,
        y: this.camera.position.y,
        z: this.camera.position.z,
      },
      { x: _forwardVec.x, y: _forwardVec.y, z: _forwardVec.z },
      { x: _upVec.x, y: _upVec.y, z: _upVec.z }
    );
    this.audio.updateAtmosphere(this.zoneId, dirOut.tension, this.nightVisionOn);

    // Update VHS Shader uniforms
    this.lockerSlitBlend = THREE.MathUtils.damp(this.lockerSlitBlend, isHiding ? 1.0 : 0.0, 12, dt);
    const lowBatTear = this.battery < 15 ? 0.14 : 0;
    const collapseBlackout = this.blackoutFlashTimer > 0 ? Math.min(0.95, this.blackoutFlashTimer * 0.8) : 0;

    this.vhsPipeline.uniforms.uTime.value = this.elapsed;
    this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
    this.vhsPipeline.uniforms.uTrackingTear.value = Math.min(
      1.0,
      Math.max(dirOut.trackingTear, this.manualCutTear, lowBatTear)
    );
    this.vhsPipeline.uniforms.uNightVision.value = this.nightVisionOn ? incidentFlicker : 0.0;
    this.vhsPipeline.uniforms.uFlash.value = dirOut.flash;
    this.vhsPipeline.uniforms.uBlackout.value = Math.max(dirOut.blackout, collapseBlackout);
    this.vhsPipeline.uniforms.uZoom.value = this.zoomLevel;
    this.vhsPipeline.uniforms.uSanityWarp.value = this.lastSanityWarp;
    this.vhsPipeline.uniforms.uLockerSlits.value = this.lockerSlitBlend;

    // Throttled interactable raycast (15 Hz)
    this.raycastAccum += dt;
    if (this.raycastAccum >= 0.065 && this.currentZone) {
      this.raycastAccum = 0;
      if (this.activeLocker) {
        this.hoveredInteractable = this.activeLocker.interactable;
      } else {
        this.raycaster.setFromCamera(_rayCenter, this.camera);
        const targets = this.currentZone.interactables
          .filter((i) => !i.collected)
          .map((i) => i.hitBox);
        const hits = this.raycaster.intersectObjects(targets, false);
        this.hoveredInteractable =
          hits.length > 0 ? (hits[0].object.userData.interactable as WorldInteractable) : null;
      }
    }

    // Throttled HUD snapshot emission (12 Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud(dirOut.tension, dirOut.whisperText);
    }
  }

  private startTape05Incident(): void {
    if (!this.flashlightOn && !this.nightVisionOn) {
      this.flashlightOn = true;
    }
    this.tape05IncidentPhase = 'flicker';
    this.tape05IncidentTimer = 1.8;
    this.incidentFlickerMult = 1.0;
    this.audio.playSpatialCue('static_pop', {
      x: this.playerPos.x,
      y: 1.65,
      z: this.playerPos.z,
    });
    this.showWhisper('Camcorder interference surging — something is in the water...');
  }

  private findClearIncidentSpawn(): void {
    const candidateAngles = [
      this.yaw,
      this.yaw + Math.PI * 0.35,
      this.yaw - Math.PI * 0.35,
      this.yaw + Math.PI,
    ];
    for (const dist of [6.4, 5.2, 4.0]) {
      for (const ang of candidateAngles) {
        const tx = this.playerPos.x - Math.sin(ang) * dist;
        const tz = this.playerPos.z - Math.cos(ang) * dist;
        if (!this.hasActiveOverlap(tx, tz)) {
          this.incidentPos.set(tx, 0, tz);
          return;
        }
      }
    }
    const fallback = this.findClearPosition(this.playerPos.x, this.playerPos.z - 4.2, 'basement');
    this.incidentPos.set(fallback.x, 0, fallback.z);
  }

  private updateTape05Incident(dt: number): void {
    if (this.lightLockoutTimer > 0) {
      this.lightLockoutTimer = Math.max(0, this.lightLockoutTimer - dt);
    }

    if (this.tape05IncidentPhase === 'none') return;

    const diffCfg = DIFFICULTY_CONFIG[normalizeDifficulty(this.settings.difficulty)];
    if (this.tape05IncidentPhase === 'flicker') {
      this.tape05IncidentTimer -= dt;
      this.sanity = Math.max(18, this.sanity - 14 * diffCfg.sanityDropMult * dt);
      this.manualCutTear = Math.max(this.manualCutTear, 0.36);

      if (this.settings.reducedFlash) {
        this.incidentFlickerMult = 0.35 + Math.sin(this.elapsed * 9) * 0.25;
      } else {
        this.incidentFlickerMult =
          Math.sin(this.elapsed * 47) * Math.cos(this.elapsed * 31) > -0.15 ? 0.95 : 0.06;
      }

      if (this.tape05IncidentTimer <= 0) {
        this.flashlightOn = false;
        this.nightVisionOn = false;
        this.syncNvVisibility();
        this.lightLockoutTimer = 3.0;
        this.incidentFlickerMult = 1.0;
        this.manualCutTear = 0.85;
        this.audio.playUiSound('blackout_collapse');

        this.findClearIncidentSpawn();
        this.entityGroup.position.set(this.incidentPos.x, 0, this.incidentPos.z);
        this.entityGroup.lookAt(this.playerPos.x, 0, this.playerPos.z);
        this.entityGroup.visible = true;

        this.tape05IncidentPhase = 'approach';
        this.tape05IncidentTimer = 0;
        this.incidentStepTimer = 0.22;
        this.showWhisper('Camcorder optics failed! Something is walking toward you through the water...');
      }
      return;
    }

    // Approach phase: ghost walks slowly toward player while sanity drops quickly, culminating in a single jumpscare
    this.tape05IncidentTimer += dt;
    this.sanity = Math.max(18, this.sanity - 18 * diffCfg.sanityDropMult * dt);

    const dx = this.playerPos.x - this.incidentPos.x;
    const dz = this.playerPos.z - this.incidentPos.z;
    const dist = Math.hypot(dx, dz);
    const speed = 1.55;

    if (dist > 0.2) {
      const stepX = (dx / dist) * speed * dt;
      const stepZ = (dz / dist) * speed * dt;
      if (!this.hasActiveOverlap(this.incidentPos.x + stepX, this.incidentPos.z)) {
        this.incidentPos.x += stepX;
      }
      if (!this.hasActiveOverlap(this.incidentPos.x, this.incidentPos.z + stepZ)) {
        this.incidentPos.z += stepZ;
      }
    }

    this.entityGroup.position.set(
      this.incidentPos.x,
      Math.abs(Math.sin(this.elapsed * 4.5)) * 0.04,
      this.incidentPos.z
    );
    this.entityGroup.lookAt(this.playerPos.x, 0, this.playerPos.z);
    {
      const torsoG = this.entityGroup.userData.torsoGroup as THREE.Group | undefined;
      const headG = this.entityGroup.userData.headGroup as THREE.Group | undefined;
      const lArm = this.entityGroup.userData.leftArm as THREE.Group | undefined;
      const rArm = this.entityGroup.userData.rightArm as THREE.Group | undefined;
      const lLeg = this.entityGroup.userData.leftLeg as THREE.Group | undefined;
      const rLeg = this.entityGroup.userData.rightLeg as THREE.Group | undefined;
      if (headG) headG.rotation.z = 0.19 + Math.sin(this.elapsed * 20) * 0.07;
      if (torsoG) torsoG.rotation.z = Math.sin(this.elapsed * 4.5) * 0.07;
      if (lLeg && rLeg) {
        const stride = Math.sin(this.elapsed * 5.2) * 0.4;
        lLeg.rotation.x = stride;
        rLeg.rotation.x = -stride;
      }
      if (lArm && rArm) {
        const swing = Math.sin(this.elapsed * 5.2) * 0.34;
        lArm.rotation.x = -0.32 - swing;
        rArm.rotation.x = -0.32 + swing;
      }
    }

    this.incidentStepTimer -= dt;
    if (this.incidentStepTimer <= 0) {
      this.incidentStepTimer = 0.56;
      this.audio.playFootstep(
        'water',
        { x: this.incidentPos.x, y: 0.2, z: this.incidentPos.z },
        0.38
      );
    }

    if (dist < 5.5) {
      this.manualCutTear = Math.max(this.manualCutTear, (5.5 - dist) / 7.5);
    }

    if (dist < 1.45 || this.tape05IncidentTimer >= 8.5) {
      this.subBasementIncidentDone = true;
      this.tape05IncidentPhase = 'none';
      this.tape05IncidentTimer = 0;
      this.scaresEndured += 1;
      this.director.triggerScriptedScare(
        this.entityGroup,
        this.playerPos,
        this.yaw,
        this.audio,
        'Your optics died—and it walked straight out of the dark water.'
      );
      this.saveCheckpoint();
    }
  }

  private updateMutantBehavior(dt: number): void {
    if (this.mutantState === 'idle') {
      this.mutantGroup.visible = false;
      return;
    }

    this.mutantGroup.visible = true;
    const dx = this.playerPos.x - this.mutantPos.x;
    const dz = this.playerPos.z - this.mutantPos.z;
    const dist = Math.hypot(dx, dz);

    const pelvisGroup = this.mutantGroup.userData.pelvisGroup as THREE.Group | undefined;
    const leftLeg = this.mutantGroup.userData.leftLeg as THREE.Group | undefined;
    const rightLeg = this.mutantGroup.userData.rightLeg as THREE.Group | undefined;
    const torsoGroup = this.mutantGroup.userData.torsoGroup as THREE.Group | undefined;
    const headGroup = this.mutantGroup.userData.headGroup as THREE.Group | undefined;
    const leftArm = this.mutantGroup.userData.leftArm as THREE.Group | undefined;
    const rightArm = this.mutantGroup.userData.rightArm as THREE.Group | undefined;

    if (this.mutantState === 'aggressive' || this.mutantState === 'sewer_pursuit') {
      const isSewer = this.mutantState === 'sewer_pursuit';
      const hasRequiredTapes = this.collectedTapes.size >= REQUIRED_TAPES_FOR_GOOD_ENDING;
      const waitingTurn = !isSewer && this.vaultBreachWaitingTurn;
      const speed = waitingTurn ? 0 : !isSewer ? 2.15 : hasRequiredTapes ? 2.48 : 2.78;
      if (!waitingTurn && dist > 0.15) {
        this.mutantPos.x += (dx / dist) * speed * dt;
        this.mutantPos.z += (dz / dist) * speed * dt;
      } else if (waitingTurn) {
        // Menacing aggressive posture at breached doorway before rushing the player
        this.mutantPos.x = Math.sin(this.elapsed * 3.8) * 0.45;
      }
      this.mutantGroup.position.set(
        this.mutantPos.x,
        waitingTurn ? 0 : Math.abs(Math.sin(this.elapsed * 14)) * 0.08,
        this.mutantPos.z
      );
      this.mutantGroup.lookAt(this.playerPos.x, 0, this.playerPos.z);

      // Towering hunched pursuit stride with hind-leg gallop & doorway thrashing
      const legStride = waitingTurn ? Math.sin(this.elapsed * 9) * 0.22 : Math.sin(this.elapsed * 14) * 0.58;
      if (pelvisGroup) {
        pelvisGroup.rotation.z = waitingTurn
          ? Math.sin(this.elapsed * 12) * 0.08
          : Math.sin(this.elapsed * 14) * 0.1;
      }
      if (leftLeg) leftLeg.rotation.x = legStride;
      if (rightLeg) rightLeg.rotation.x = -legStride;
      if (torsoGroup) {
        torsoGroup.rotation.x = waitingTurn
          ? 0.45 + Math.sin(this.elapsed * 18) * 0.22
          : 0.65 + Math.sin(this.elapsed * 16) * 0.12;
      }
      if (headGroup) headGroup.rotation.z = Math.sin(this.elapsed * 24) * 0.24;
      if (leftArm) {
        leftArm.rotation.x = waitingTurn
          ? -1.25 + Math.sin(this.elapsed * 19) * 0.55
          : Math.sin(this.elapsed * 14) * 0.68;
        leftArm.rotation.z = waitingTurn ? -0.25 : 0;
      }
      if (rightArm) {
        rightArm.rotation.x = waitingTurn
          ? -1.25 - Math.sin(this.elapsed * 19) * 0.55
          : -Math.sin(this.elapsed * 14) * 0.68;
        rightArm.rotation.z = waitingTurn ? 0.25 : 0;
      }

      this.mutantStepTimer -= dt;
      if (this.mutantStepTimer <= 0 && dist < 24) {
        this.mutantStepTimer = waitingTurn ? 0.42 : isSewer ? 0.36 : 0.34;
        this.audio.playFootstep(
          isSewer ? 'water' : 'concrete',
          { x: this.mutantPos.x, y: 0.2, z: this.mutantPos.z },
          isSewer ? 0.45 : 0.38
        );
      }

      if (dist < 5.5) {
        this.manualCutTear = Math.max(this.manualCutTear, (5.5 - dist) / 6.2);
      }

      const catchRadius = isSewer ? 1.4 : 1.2;
      if (!waitingTurn && dist < catchRadius) {
        if (isSewer && !hasRequiredTapes) {
          this.triggerEnding('bad_death');
        } else if (!this.directorsPass) {
          this.triggerDeath(
            isSewer
              ? 'The giant mutant caught you inside the flooded storm sewer before you reached the exit ladder.'
              : 'The enraged mutant caught you inside the CCTV Security Room.',
            false
          );
        }
      }
    } else if (this.mutantState === 'disoriented') {
      // Disoriented, non-lethal state: clutches skull and staggers harmlessly until player reaches the sewer tunnel
      if (dist < 3.4 && dist > 0.1) {
        this.mutantPos.x -= (dx / dist) * 1.1 * dt;
        this.mutantPos.z -= (dz / dist) * 1.1 * dt;
      } else {
        this.mutantPos.x += Math.sin(this.elapsed * 1.4) * 0.45 * dt;
        this.mutantPos.z += Math.cos(this.elapsed * 1.1) * 0.45 * dt;
      }
      this.mutantGroup.position.set(
        this.mutantPos.x,
        Math.abs(Math.sin(this.elapsed * 6.4)) * 0.04,
        this.mutantPos.z
      );
      this.mutantGroup.rotation.y += Math.sin(this.elapsed * 3.2) * 1.8 * dt;

      if (pelvisGroup) pelvisGroup.rotation.z = Math.sin(this.elapsed * 6.4) * 0.12;
      if (leftLeg) leftLeg.rotation.x = Math.sin(this.elapsed * 6.4) * 0.28;
      if (rightLeg) rightLeg.rotation.x = -Math.sin(this.elapsed * 6.4) * 0.28;
      if (torsoGroup) torsoGroup.rotation.x = 0.28 + Math.sin(this.elapsed * 9) * 0.14;
      if (headGroup) headGroup.rotation.z = Math.sin(this.elapsed * 19) * 0.38;
      if (leftArm) {
        leftArm.rotation.x = -1.95 + Math.sin(this.elapsed * 14) * 0.24;
        leftArm.rotation.z = -0.35;
      }
      if (rightArm) {
        rightArm.rotation.x = -1.95 - Math.sin(this.elapsed * 14) * 0.24;
        rightArm.rotation.z = 0.35;
      }
    }
  }

  private emitHud(tension = 0.15, directorWhisper: string | null = null): void {
    const zoneTitles: Record<ZoneId, string> = {
      gatehouse: 'Lakeside Gatehouse & Pier',
      graveyard: 'Blacklake Memorial Graveyard & Crypt',
      reception: 'Main Reception & Isolation Ward',
      cells: 'Patient Detention Block ("The Cells")',
      infirmary: 'St. Jude Large Infirmary Ward',
      hydrotherapy: 'Hydrotherapy & Observation Wing',
      basement: 'Flooded Sub-Basement & Boilers',
      vault: 'CCTV Security & Screening Room',
      sewer: 'Flooded Storm Sewer Culvert',
    };

    const onboardingTips: OnboardingTipData[] = [
      {
        stepLabel: 'GUIDE 1 / 3',
        title: 'Move, Look & Inspect',
        detail:
          'WASD move · Shift sprint · Mouse look · E or Left-Click opens doors, lockers & collects hidden tapes (check dark alcoves & under cots).',
      },
      {
        stepLabel: 'GUIDE 2 / 3',
        title: 'Lamp vs. IR Battery',
        detail:
          'F toggles Halogen Lamp (slow battery drain, calms panic). N toggles IR Night Vision (fast drain — save for UV clues). R reloads a spare cell.',
      },
      {
        stepLabel: 'GUIDE 3 / 3',
        title: 'Tapes, Notes & Hiding',
        detail:
          'Press T / Tab for VHS Tape Deck, J for Crew Notes & Maps, and hide inside Steel Lockers (lamp OFF) when static rises. Find 8 of 10 tapes.',
      },
    ];
    const onboardingTip =
      !this.prologueActive &&
      !this.chapterCard &&
      this.onboardingStep >= 0 &&
      this.onboardingStep < onboardingTips.length
        ? onboardingTips[this.onboardingStep]
        : null;

    const reloadProgress = this.batteryReloading
      ? Math.min(1, this.batteryReloadTimer / this.batteryReloadDuration)
      : 0;
    const displayBattery = this.directorsPass
      ? 100
      : this.batteryReloading
        ? THREE.MathUtils.lerp(this.batteryReloadStartPct, 100, reloadProgress)
        : this.battery;

    this.callbacks.onHudUpdate({
      isPlaying: this.isPlaying,
      isPaused: this.isPaused,
      pointerLocked: this.pointerLocked,
      zone: this.zoneId,
      zoneTitle: zoneTitles[this.zoneId],
      battery: Math.round(displayBattery),
      sanity: Math.round(this.directorsPass ? 100 : this.sanity),
      spareCells: this.spareCells,
      flashlightOn: this.flashlightOn,
      nightVisionOn: this.nightVisionOn,
      isHiding: Boolean(this.activeLocker),
      directorsPass: this.directorsPass,
      zoomLevel: Number(this.zoomLevel.toFixed(1)),
      stamina: Math.round(this.stamina),
      elapsedTapeSeconds: Math.floor(this.elapsedTapeSeconds),
      targetPrompt: this.hoveredInteractable?.label ?? null,
      targetSubPrompt: this.hoveredInteractable?.subLabel ?? null,
      objectiveWhisper: this.getObjectiveWhisper(),
      whisperText: this.activeWhisper ?? directorWhisper,
      tension:
        this.soundOverloadActive ||
        this.vaultBreachWaitingTurn ||
        this.zoneId === 'sewer' ||
        this.tape05IncidentPhase !== 'none'
          ? Math.max(0.85, tension)
          : tension,
      escapeActive: this.escapeActive,
      escapeTimer: Math.max(0, Math.ceil(this.escapeTimer)),
      cctvActivated: this.cctvActivated,
      soundOverloadActive: this.soundOverloadActive,
      soundOverloadTimer: Number(this.soundOverloadTimer.toFixed(1)),
      soundOverloadDone: this.soundOverloadDone,
      vaultBreachAwaitingTurn: this.vaultBreachWaitingTurn,
      mutantState: this.mutantState,
      graveyardEscapeActive: this.graveyardEscapeActive,
      boatDeparting: this.boatDepartureActive,
      collectedTapesCount: this.collectedTapes.size,
      collectedNotesCount: this.collectedNotes.size,
      scaresEndured: this.scaresEndured,
      cutBanner: this.cutBanner,
      prologueActive: this.prologueActive,
      prologueCaption: this.prologueCaption,
      chapterCard: this.chapterCard,
      blackoutBanner: this.blackoutBanner,
      onboardingTip,
      isReloadingBattery: this.batteryReloading,
      batteryReloadProgress: reloadProgress,
      difficulty: normalizeDifficulty(this.settings.difficulty),
      irUnlocked: this.isIrUnlocked(),
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      this.updateFrame(dt);
      this.vhsPipeline.render(this.renderer, this.scene, this.camera);
      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.clock.start();
    tick();
  }

  public getAllTapeStats(): { totalTapes: number; totalNotes: number } {
    return { totalTapes: TAPES.length, totalNotes: NOTES.length };
  }

  private buildPreviewPartner(): THREE.Group {
    const g = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x26292c, roughness: 0.85, metalness: 0.05 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x181818, roughness: 0.9, metalness: 0.1 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb6b6b6, roughness: 0.72, metalness: 0.02 });

    const createLeg = (side: -1 | 1): THREE.Group => {
      const p = new THREE.Group();
      p.position.set(side * 0.1, 0.88, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.88, 7), packMat);
      leg.position.y = -0.44;
      p.add(leg);
      return p;
    };
    const leftLeg = createLeg(-1);
    const rightLeg = createLeg(1);
    g.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.24), jacketMat);
    torso.position.y = 1.18;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.16), packMat);
    pack.position.set(0, 1.2, 0.18);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
    head.position.set(0, 1.63, 0);
    g.add(torso, pack, head);

    g.userData.leftLeg = leftLeg;
    g.userData.rightLeg = rightLeg;
    return g;
  }

  public disposeTapeFlashback(): void {
    const disposeGroup = (group: THREE.Group | null) => {
      if (!group) return;
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    };

    if (this.previewZone) {
      this.previewScene?.remove(this.previewZone.root);
      this.previewZone.dispose();
      this.previewZone = null;
    }
    if (this.previewScene && this.previewEntity) {
      this.previewScene.remove(this.previewEntity);
    }
    disposeGroup(this.previewEntity);
    if (this.previewScene && this.previewMutant) {
      this.previewScene.remove(this.previewMutant);
    }
    disposeGroup(this.previewMutant);
    if (this.previewScene && this.previewPartner) {
      this.previewScene.remove(this.previewPartner);
    }
    disposeGroup(this.previewPartner);
    this.previewEntity = null;
    this.previewMutant = null;
    this.previewPartner = null;
    this.previewScene = null;
    this.previewCamera = null;
    this.previewAmbient = null;
    this.previewSpot = null;
    this.previewFill = null;
    this.previewSpotTarget = null;
    this.previewZoneId = null;
  }

  public renderTapeFlashback(
    tapeId: string,
    timeSec: number,
    isScrubbing: boolean,
    targetCanvas: HTMLCanvasElement
  ): void {
    if (this.disposed) return;
    const tape = TAPES.find((t) => t.id === tapeId);
    if (!tape) return;

    // 1. Lazily initialize preview scene + zone assets matching this tape's zone
    if (!this.previewScene) {
      this.previewScene = new THREE.Scene();
      this.previewScene.background = new THREE.Color(0x060606);
      this.previewScene.fog = new THREE.FogExp2(0x060606, 0.085);
      this.previewScene.environment = this.outdoorEnvironment;

      this.previewCamera = new THREE.PerspectiveCamera(
        60,
        targetCanvas.width / Math.max(1, targetCanvas.height),
        0.1,
        65
      );
      this.previewAmbient = new THREE.HemisphereLight(0xd4d4d4, 0x181818, 0.16);
      this.previewScene.add(this.previewAmbient);

      this.previewSpot = new THREE.SpotLight(0xffffff, 11.5, 38, Math.PI / 3.8, 0.68, 1.15);
      this.previewSpotTarget = new THREE.Object3D();
      this.previewScene.add(this.previewSpot, this.previewSpotTarget);
      this.previewSpot.target = this.previewSpotTarget;

      this.previewFill = new THREE.PointLight(0xffffff, 1.9, 8.5, 1.6);
      this.previewScene.add(this.previewFill);

      this.previewEntity = buildStalkerEntity();
      this.previewEntity.visible = false;
      this.previewScene.add(this.previewEntity);

      this.previewMutant = buildMutantEntity();
      this.previewMutant.visible = false;
      this.previewScene.add(this.previewMutant);

      this.previewPartner = this.buildPreviewPartner();
      this.previewPartner.visible = false;
      this.previewScene.add(this.previewPartner);
    }

    if (this.previewZoneId !== tape.zone || !this.previewZone) {
      if (this.previewZone) {
        this.previewScene.remove(this.previewZone.root);
        this.previewZone.dispose();
      }
      this.previewZoneId = tape.zone;
      this.previewZone = buildZoneWorld(
        tape.zone,
        this.textures,
        {
          collectedTapes: new Set<string>(),
          collectedNotes: new Set<string>(),
          inventoryItems: new Set<string>(),
          unlockedDoors: new Set<string>(),
          solvedPuzzles: new Set<string>(),
          activeLightSwitches: new Set<string>(),
          valveProgress: 0,
          escapeActive: tapeId === 'tape_07',
          cctvActivated: tapeId === 'tape_07',
        },
        true
      );
      this.previewScene.add(this.previewZone.root);
      if (this.previewZone.projectionScreenMat) {
        this.previewZone.projectionScreenMat.map = this.surgeryVideo.texture;
        this.previewZone.projectionScreenMat.color.setHex(0xffffff);
        this.previewZone.projectionScreenMat.needsUpdate = true;
      }
      if (this.previewZone.crtScreenMat) {
        this.previewZone.crtScreenMat.map = this.surgeryVideo.crtTexture;
        this.previewZone.crtScreenMat.color.setHex(0xffffff);
        this.previewZone.crtScreenMat.needsUpdate = true;
      }
      (this.previewScene.fog as THREE.FogExp2).density = this.previewZone.fogDensity;
      if (this.previewAmbient) {
        this.previewAmbient.intensity = this.previewZone.ambientIntensity;
      }
    }

    const pScene = this.previewScene;
    const pCam = this.previewCamera!;
    const pZone = this.previewZone;
    const pSpot = this.previewSpot!;
    const pFill = this.previewFill!;
    const pTarget = this.previewSpotTarget!;
    const pEntity = this.previewEntity!;
    const pMutant = this.previewMutant!;
    const pPartner = this.previewPartner!;

    const t = Math.max(0, Math.min(tape.durationSeconds, timeSec));
    const prog = t / Math.max(1, tape.durationSeconds);

    // Deterministic flicker & water animation inside tape preview
    if (pZone.waterUniforms) {
      pZone.waterUniforms.uTime.value = t;
    }
    for (const fl of pZone.flickerLights) {
      if (!fl.active) {
        fl.light.intensity = 0;
        continue;
      }
      const wave = Math.sin(t * fl.speed + fl.phase) * Math.sin(t * (fl.speed * 2.3) + fl.phase);
      fl.light.intensity = fl.baseIntensity * (fl.steady ? 0.98 : wave > 0.72 ? 0.14 : 1.0);
    }

    // Reset dynamic door/prop/entity states per frame so scrubbing backwards/forwards is 100% deterministic
    for (const d of pZone.swingingDoors) {
      d.pivot.rotation.y = d.baseRotY + (d.isOpen ? 1.52 : 0);
    }
    for (const m of pZone.nvMarks) {
      m.visible = false;
    }
    if (pZone.obsHandSilhouette) {
      pZone.obsHandSilhouette.visible = false;
    }
    if (pZone.cryptReliquaryLid) {
      pZone.cryptReliquaryLid.position.set(0, 0.98, -20.6);
      pZone.cryptReliquaryLid.rotation.y = 0;
    }
    if (pZone.boilerValves) {
      for (const bv of pZone.boilerValves) {
        bv.mesh.rotation.x = 0;
      }
    }
    pEntity.visible = false;
    pMutant.visible = false;
    pPartner.visible = false;

    const posePreviewMutant = (x: number, z: number, lookXPos: number, lookZPos: number, stridePhase: number) => {
      pMutant.visible = true;
      pMutant.position.set(x, Math.abs(Math.sin(stridePhase * 11)) * 0.06, z);
      pMutant.lookAt(lookXPos, 0, lookZPos);
      const pelvis = pMutant.userData.pelvisGroup as THREE.Group | undefined;
      const lLeg = pMutant.userData.leftLeg as THREE.Group | undefined;
      const rLeg = pMutant.userData.rightLeg as THREE.Group | undefined;
      const torso = pMutant.userData.torsoGroup as THREE.Group | undefined;
      const head = pMutant.userData.headGroup as THREE.Group | undefined;
      const lArm = pMutant.userData.leftArm as THREE.Group | undefined;
      const rArm = pMutant.userData.rightArm as THREE.Group | undefined;
      const stride = Math.sin(stridePhase * 11) * 0.52;
      if (pelvis) pelvis.rotation.z = Math.sin(stridePhase * 11) * 0.09;
      if (lLeg) lLeg.rotation.x = stride;
      if (rLeg) rLeg.rotation.x = -stride;
      if (torso) torso.rotation.x = 0.64 + Math.sin(stridePhase * 12) * 0.1;
      if (head) head.rotation.z = Math.sin(stridePhase * 18) * 0.18;
      if (lArm) lArm.rotation.x = Math.sin(stridePhase * 11) * 0.55;
      if (rArm) rArm.rotation.x = -Math.sin(stridePhase * 11) * 0.55;
    };

    const posePreviewStalker = (x: number, z: number, lookXPos: number, lookZPos: number, phase: number, walking = true) => {
      pEntity.visible = true;
      pEntity.position.set(x, walking ? Math.abs(Math.sin(phase * 5.2)) * 0.03 : 0, z);
      pEntity.lookAt(lookXPos, 0, lookZPos);
      const torso = pEntity.userData.torsoGroup as THREE.Group | undefined;
      const head = pEntity.userData.headGroup as THREE.Group | undefined;
      const lArm = pEntity.userData.leftArm as THREE.Group | undefined;
      const rArm = pEntity.userData.rightArm as THREE.Group | undefined;
      const lLeg = pEntity.userData.leftLeg as THREE.Group | undefined;
      const rLeg = pEntity.userData.rightLeg as THREE.Group | undefined;
      const stride = walking ? Math.sin(phase * 5.2) * 0.36 : 0;
      if (head) head.rotation.z = 0.19 + Math.sin(phase * 20) * 0.06;
      if (torso) torso.rotation.z = Math.sin(phase * 3.6) * 0.05;
      if (lLeg) lLeg.rotation.x = stride;
      if (rLeg) rLeg.rotation.x = -stride;
      if (lArm) lArm.rotation.x = -0.25 - stride * 0.8;
      if (rArm) rArm.rotation.x = -0.25 + stride * 0.8;
    };

    let camX = 0;
    let camY = 1.65;
    let camZ = 0;
    let lookX = 0;
    let lookY = 1.6;
    let lookZ = -5;
    let roll = 0;
    let fov = 60;
    let nvMode = 0;
    let spotIntensity = 11.0;
    let fillIntensity = 1.8;
    let tear = isScrubbing ? 0.52 : 0.08;
    let flash = 0;
    let overlayCaption: string | null = null;
    let glitchIntensity = 0;

    if (tapeId === 'tape_01') {
      // Crew partner walking ahead down the foggy Blacklake pier toward the iron gate keypad (1024), then whip-pan back toward dark rippling water
      const sway = Math.sin(t * 5.2) * 0.03;
      if (t < 7.5) {
        const u = t / 7.5;
        pPartner.visible = true;
        pPartner.position.set(Math.sin(t * 1.1) * 0.12 - u * 0.65, 0, 7.6 - u * 10.6);
        pPartner.lookAt(-1.6, 0, -4.8);
        const lL = pPartner.userData.leftLeg as THREE.Group | undefined;
        const rL = pPartner.userData.rightLeg as THREE.Group | undefined;
        if (lL && rL) {
          lL.rotation.x = Math.sin(t * 5.8) * 0.42;
          rL.rotation.x = -Math.sin(t * 5.8) * 0.42;
        }
        camX = Math.sin(t * 2.5) * 0.05;
        camY = 1.62 + sway;
        camZ = 10.6 - u * 10.2;
        lookX = pPartner.position.x;
        lookY = 1.45;
        lookZ = pPartner.position.z - 2.0;
      } else if (t < 13.0) {
        const u = (t - 7.5) / 5.5;
        pPartner.visible = true;
        pPartner.position.set(-1.35, 0, -3.5);
        pPartner.lookAt(-2.35, 0, -4.85);
        camX = -0.8 - u * 0.45;
        camY = 1.48 + Math.sin(t * 3.1) * 0.015;
        camZ = -1.2 - u * 1.8;
        lookX = -2.35;
        lookY = 1.32;
        lookZ = -4.85;
        fov = 60 - Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * 24;
        if (t >= 8.2) overlayCaption = 'KEYPAD CODE: 1024';
      } else {
        const u = (t - 13.0) / 5.0;
        camX = -1.1 + u * 1.25;
        camY = 1.64 + Math.sin(t * 9) * 0.03;
        camZ = -2.8 + u * 6.4;
        lookX = Math.sin(t * 3.2) * 0.35;
        lookY = 1.25;
        lookZ = 11.5;
        if (t > 14.2) {
          posePreviewStalker(2.8, 12.2, camX, camZ, t, false);
        }
        glitchIntensity = t < 16.5 ? 0.55 : 0.8;
        if (t > 15.6) tear = 0.65;
      }
    } else if (tapeId === 'tape_02') {
      // Reception lobby -> wheelchair rolls by itself across isolation corridor -> Cell 103 cot (Brass Key) -> whip-pan back down hall
      const wardDoor = pZone.swingingDoors.find((d) => d.id === 'swing_ward_corridor');
      if (wardDoor) {
        wardDoor.pivot.rotation.y = wardDoor.baseRotY + Math.min(1.5, t * 0.48);
      }
      const cell103 = pZone.swingingDoors.find((d) => d.id === 'swing_cell_103');
      if (cell103 && t >= 5.5) {
        cell103.pivot.rotation.y = cell103.baseRotY + Math.min(1.48, (t - 5.5) * 0.58);
      }
      const chair = pZone.displaceableProps[0];
      if (chair) {
        if (t >= 2.2 && t <= 7.4) {
          const cu = (t - 2.2) / 5.2;
          chair.position.set(-2.4 + cu * 5.2, 0, -0.35);
          chair.rotation.y = Math.PI / 2 + Math.sin(cu * Math.PI) * 0.14;
        } else {
          chair.position.set(3.2, 0, 8.2);
          chair.rotation.y = -0.8;
        }
      }
      if (t < 5.2) {
        const u = t / 5.2;
        camX = 0.0;
        camY = 1.6 + Math.sin(t * 6.4) * 0.025;
        camZ = 9.5 - u * 9.3;
        lookX = u * 0.55;
        lookY = 1.18;
        lookZ = -1.2;
      } else if (t < 8.6) {
        const u = (t - 5.2) / 3.4;
        camX = u * 2.2;
        camY = 1.58 + Math.sin(t * 5.2) * 0.02;
        camZ = 0.2 - u * 0.5;
        lookX = 2.1;
        lookY = 1.15;
        lookZ = -4.5;
      } else if (t < 14.0) {
        const u = (t - 8.6) / 5.4;
        camX = 2.2;
        camY = 1.56 + Math.sin(t * 4.5) * 0.02;
        camZ = -0.3 - u * 5.9;
        lookX = 2.0;
        lookY = 0.72;
        lookZ = -8.4;
        fov = 60 - u * 18;
        overlayCaption = 'CELL 103 COT // BRASS KEY';
      } else {
        const u = Math.min(1, (t - 14.0) / 1.4);
        camX = 2.2;
        camY = 1.62 + Math.sin(t * 14) * 0.04;
        camZ = -6.2;
        lookX = 2.2 - u * 0.4;
        lookY = 1.55;
        lookZ = -6.2 + u * 9.5;
        posePreviewStalker(1.6, 0.8, camX, camZ, t, false);
        glitchIntensity = 0.68;
        tear = 0.58;
      }
    } else if (tapeId === 'tape_03') {
      // IR surveillance sweep past Cell 104, articulated Mutant retreating into shadows, UV lift code 0408
      nvMode = 1;
      for (const m of pZone.nvMarks) m.visible = true;
      spotIntensity = 2.6;
      fillIntensity = 0.7;
      const wardDoor = pZone.swingingDoors.find((d) => d.id === 'swing_ward_corridor');
      if (wardDoor) wardDoor.pivot.rotation.y = wardDoor.baseRotY + 1.45;
      const cell104 = pZone.swingingDoors.find((d) => d.id === 'swing_cell_104');
      if (cell104) cell104.pivot.rotation.y = cell104.baseRotY + 1.15;

      if (t < 8.5) {
        const u = t / 8.5;
        camX = 3.5 + u * 4.7;
        camY = 1.68 + Math.sin(t * 4.2) * 0.02;
        camZ = 0.3 - Math.max(0, u - 0.5) * 3.8;
        lookX = 8.2;
        lookY = 1.45;
        lookZ = -8.5;
        if (t >= 3.0 && t <= 8.4) {
          posePreviewMutant(7.8, -7.6 - (t - 3.0) * 0.32, camX, camZ, t);
          glitchIntensity = 0.45;
        }
      } else {
        const u = Math.min(1, (t - 8.5) / 6.0);
        camX = 8.2;
        camY = 1.65;
        camZ = -2.2 - u * 4.5;
        lookX = 8.2;
        lookY = 1.7;
        lookZ = -12.85;
        fov = 60 - u * 24;
        glitchIntensity = t < 16.0 ? 0.42 : 0.88;
        if (t >= 9.5) overlayCaption = 'LIFT OVERRIDE: 0408';
        if (t > 16.5) {
          tear = 0.85;
          flash = 0.35;
        }
      }
    } else if (tapeId === 'tape_04') {
      // Hydrotherapy tub hall -> pale hand silhouette pressed against cracked Observation glass -> interior IR UV relay marks (zero wall clipping)
      const obsDoor = pZone.swingingDoors.find((d) => d.id === 'swing_obs_booth');
      if (obsDoor) obsDoor.pivot.rotation.y = obsDoor.baseRotY + 1.42;

      if (t < 8.5) {
        const u = t / 8.5;
        camX = -4.8 + u * 2.7;
        camY = 1.56 + Math.sin(t * 4.6) * 0.025;
        camZ = -1.5 - u * 5.8;
        lookX = -2.0;
        lookY = 1.62;
        lookZ = -9.5;
        if (pZone.obsHandSilhouette && t >= 4.2) {
          pZone.obsHandSilhouette.visible = true;
          pZone.obsHandSilhouette.position.x = -2.05 + Math.sin(t * 7.5) * 0.025;
        }
        if (t > 5.0 && t < 8.2) {
          glitchIntensity = 0.62;
          flash = Math.sin(t * 36) > 0.78 ? 0.25 : 0;
        }
      } else {
        nvMode = 1;
        for (const m of pZone.nvMarks) m.visible = true;
        spotIntensity = 2.6;
        fillIntensity = 0.7;
        const u = Math.min(1, (t - 8.5) / 6.0);
        camX = -4.6 + u * 4.7;
        camY = 1.72;
        camZ = -10.8;
        lookX = 0.2;
        lookY = 1.85;
        lookZ = -13.85;
        fov = 60 - u * 18;
        overlayCaption = 'BREAKERS: I UP · II DN · III UP';
      }
    } else if (tapeId === 'tape_05') {
      // Flooded sub-basement north aisle past Boiler Valve B -> East Sump Valve C -> wet concrete drop (stays clear of boiler walls)
      if (pZone.boilerValves) {
        const vB = pZone.boilerValves.find((v) => v.id === 'valve_b');
        const vC = pZone.boilerValves.find((v) => v.id === 'valve_c');
        if (vB) vB.mesh.rotation.x = Math.min(1, Math.max(0, (t - 1.8) / 2.2)) * Math.PI * 1.5;
        if (vC) vC.mesh.rotation.x = Math.min(1, Math.max(0, (t - 8.2) / 2.2)) * Math.PI * 1.5;
      }
      if (t < 6.5) {
        const u = t / 6.5;
        camX = -4.2 + u * 5.2;
        camY = 1.48 + Math.sin(t * 5.4) * 0.03;
        camZ = -11.4 - u * 0.8;
        lookX = 0.9;
        lookY = 1.25;
        lookZ = -12.2;
        overlayCaption = 'VALVE B (NORTH) FIRST';
      } else if (t < 13.2) {
        const u = (t - 6.5) / 6.7;
        camX = 1.0 + u * 8.4;
        camY = 1.45 + Math.sin(t * 5.8) * 0.035;
        camZ = -12.2 + u * 2.2;
        lookX = 12.2;
        lookY = 1.25;
        lookZ = -9.0;
        overlayCaption = 'VALVE C (EAST) -> VALVE A (SOUTH)';
        if (t >= 9.0) {
          posePreviewMutant(10.6, -2.5 - (t - 9.0) * 1.05, camX, camZ, t);
        }
      } else {
        const drop = Math.min(1, (t - 13.2) / 1.5);
        camX = 9.4;
        camY = 1.45 - drop * 1.15;
        camZ = -10.0;
        lookX = 9.4;
        lookY = 1.05;
        lookZ = -2.0;
        roll = drop * 0.68;
        posePreviewMutant(9.4, -6.2 + drop * 1.2, camX, camZ, t);
        glitchIntensity = 0.8;
        tear = 0.44 + drop * 0.45;
      }
    } else if (tapeId === 'tape_06') {
      // Dropped camcorder sideways on flooded east sub-basement floor as towering mutant stalks past steel locker
      camX = 9.4;
      camY = 0.34;
      camZ = 8.2;
      roll = 0.84;
      lookX = 9.4;
      lookY = 1.18;
      lookZ = -2.5;
      if (t >= 4.5) {
        const stalkZ = -2.5 + Math.min(8.2, (t - 4.5) * 0.78);
        posePreviewMutant(9.4, stalkZ, camX, camZ, t);
      }
      glitchIntensity = t > 7.5 ? 0.68 : 0.22;
      tear = t > 14 ? 0.55 : 0.14;
      overlayCaption = 'KILL LAMP INSIDE LOCKERS';
    } else if (tapeId === 'tape_08') {
      // IR sweep across 3 cipher headstones (06 · 2 · 9) -> swinging crypt gate -> stone reliquary lid sliding open -> mutant beside altar
      nvMode = 1;
      for (const m of pZone.nvMarks) m.visible = true;
      spotIntensity = 2.8;
      fillIntensity = 0.75;
      const cryptDoor = pZone.swingingDoors.find((d) => d.id === 'swing_crypt_entrance');
      if (cryptDoor) {
        cryptDoor.pivot.rotation.y = cryptDoor.baseRotY + Math.min(1.48, Math.max(0, (t - 6.0) * 0.65));
      }
      if (pZone.cryptReliquaryLid) {
        const openU = Math.min(1, Math.max(0, (t - 10.2) / 2.0));
        pZone.cryptReliquaryLid.position.set(openU * 1.45, 0.98, -20.6);
        pZone.cryptReliquaryLid.rotation.y = openU * 0.22;
      }
      if (t < 7.2) {
        const u = t / 7.2;
        camX = Math.sin(u * Math.PI * 2) * 0.8;
        camY = 1.62 + Math.sin(t * 4.8) * 0.025;
        camZ = 8.4 - u * 13.8;
        if (u < 0.35) {
          lookX = -3.8;
          lookY = 1.05;
          lookZ = 7.2;
        } else if (u < 0.7) {
          lookX = 3.8;
          lookY = 1.05;
          lookZ = 3.2;
        } else {
          lookX = -3.8;
          lookY = 1.05;
          lookZ = -0.8;
        }
        overlayCaption = 'HEADSTONES: 06 · 2 · 9';
      } else {
        const u = Math.min(1, (t - 7.2) / 8.0);
        camX = 0;
        camY = 1.6 + Math.sin(t * 5.2) * 0.025;
        camZ = -6.2 - u * 11.4;
        lookX = 0.35;
        lookY = 1.3;
        lookZ = -20.6;
        if (t >= 10.5) {
          posePreviewMutant(1.45, -18.8 + Math.sin(t * 0.7) * 0.55, camX, camZ, t);
        }
        if (t > 11.5) glitchIntensity = 0.62;
        overlayCaption = 'ALTAR CIPHER: 0629';
        if (t > 14.8) tear = 0.58;
      }
    } else if (tapeId === 'tape_07') {
      // tape_07: Live Surgery Video on CRT & Projector Screen + volumetric projector beam + mutant lunging toward East Sound Rack
      const bounceFlicker = 0.88 + Math.sin(t * 31) * 0.07 + Math.cos(t * 17) * 0.05;
      if (pZone.projectorSpot) pZone.projectorSpot.intensity = 17.5 * bounceFlicker;
      if (pZone.projectorBounceLight) pZone.projectorBounceLight.intensity = 3.6 * bounceFlicker;
      if (pZone.projectorBeamMesh) pZone.projectorBeamMesh.visible = true;
      this.surgeryVideo.update(true, t, t >= 12.0, false);

      const u = Math.min(1, prog);
      camX = -2.2 + u * 2.4;
      camY = 1.68 + Math.sin(t * 1.4) * 0.02;
      camZ = 6.2 - u * 4.8;
      lookX = u > 0.75 ? 4.2 : 0;
      lookY = 1.65;
      lookZ = u > 0.75 ? 2.5 : -3.5;
      fov = 60 - Math.max(0, u - 0.5) * 16;
      if (t >= 8.5) {
        const lungeZ = -3.2 + Math.min(2.6, (t - 8.5) * 0.28);
        posePreviewMutant(0.35, lungeZ, camX, camZ, t);
      }
      if (t > 12.0) {
        glitchIntensity = 0.85;
        flash = Math.sin(t * 28) > 0.65 ? 0.35 : 0;
        tear = 0.38;
      }
      if (t >= 10.0) overlayCaption = 'COLLECT 8 OF 10 TAPES FOR SEWER!';
    } else if (tapeId === 'tape_09') {
      // Detention aisle handheld pan past barred cells toward P-04 as iron door rattles and silhouette stalks inside
      const p04Door = pZone.swingingDoors.find((d) => d.id === 'swing_cell_p04');
      if (p04Door) {
        const rattle = t >= 4.0 && t <= 7.0 ? Math.sin(t * 28) * 0.08 : 0;
        p04Door.pivot.rotation.y = p04Door.baseRotY + Math.max(0, Math.min(0.9, (t - 7.5) * 0.28)) + rattle;
      }
      const u = Math.min(1, prog);
      camX = -11.5 + u * 6.2;
      camY = 1.62 + Math.sin(t * 4.5) * 0.025;
      camZ = 0.35 + Math.sin(t * 1.1) * 0.35;
      lookX = u < 0.45 ? -5.0 : -6.5;
      lookY = 1.35;
      lookZ = u < 0.35 ? -1.5 : 8.2;
      spotIntensity = 22.0;
      fillIntensity = 1.4;
      if (t >= 6.5) {
        posePreviewStalker(-7.2, 8.8 - Math.min(2.8, (t - 6.5) * 0.38), camX, camZ, t, true);
      }
      if (t >= 11.5) {
        glitchIntensity = 0.55;
        overlayCaption = 'CELL P-04: CHECK UNDER BUNK';
      }
      if (t >= 15.5) tear = 0.52;
    } else if (tapeId === 'tape_10') {
      // IR Night Vision surveillance sweep into Cell P-03 -> UV wall scratch glow -> Subject 408 at bars
      nvMode = 1;
      for (const m of pZone.nvMarks) m.visible = true;
      spotIntensity = 4.2;
      fillIntensity = 0.9;
      const p03Door = pZone.swingingDoors.find((d) => d.id === 'swing_cell_p03');
      if (p03Door) {
        p03Door.pivot.rotation.y = p03Door.baseRotY + 1.18;
      }
      if (t < 8.5) {
        const u = t / 8.5;
        camX = 3.5 + u * 4.2;
        camY = 1.64 + Math.sin(t * 4.2) * 0.02;
        camZ = -1.2 - u * 4.5;
        lookX = 7.5;
        lookY = 1.55;
        lookZ = -12.6;
        overlayCaption = 'IR SCAN // CELL P-03';
      } else {
        const u = Math.min(1, (t - 8.5) / 11.5);
        camX = 7.7 - u * 0.8;
        camY = 1.62 + Math.sin(t * 5.6) * 0.028;
        camZ = -5.7 + u * 2.4;
        lookX = 7.5;
        lookY = 1.5;
        lookZ = -8.6;
        fov = 60 - u * 14;
        if (t >= 10.5) {
          const mutZ = -10.2 + Math.min(4.8, (t - 10.5) * 0.55);
          posePreviewMutant(7.2, mutZ, camX, camZ, t);
        }
        glitchIntensity = t > 14.0 ? 0.72 : 0.25;
        tear = t > 17.5 ? 0.55 : 0.14;
        overlayCaption = 'CELL P-03: SEARCH CRATES · 8 OF 10 TAPES';
      }
    }

    pCam.aspect = targetCanvas.width / Math.max(1, targetCanvas.height);
    pCam.fov = fov;
    pCam.updateProjectionMatrix();
    pCam.position.set(camX, camY, camZ);
    pCam.lookAt(lookX, lookY, lookZ);
    if (roll !== 0) {
      pCam.rotateZ(roll);
    }

    pCam.getWorldDirection(_forwardVec);
    pSpot.position.copy(pCam.position);
    pTarget.position.copy(pCam.position).addScaledVector(_forwardVec, 8);
    pSpot.intensity = spotIntensity;
    pFill.position.copy(pCam.position).addScaledVector(_forwardVec, 0.85);
    pFill.intensity = fillIntensity;

    // Save main VHS pipeline uniform values, render preview frame, and restore cleanly
    const uTime = this.vhsPipeline.uniforms.uTime.value;
    const uGrain = this.vhsPipeline.uniforms.uGrain.value;
    const uTear = this.vhsPipeline.uniforms.uTrackingTear.value;
    const uNv = this.vhsPipeline.uniforms.uNightVision.value;
    const uFlash = this.vhsPipeline.uniforms.uFlash.value;
    const uBlackout = this.vhsPipeline.uniforms.uBlackout.value;
    const uZoom = this.vhsPipeline.uniforms.uZoom.value;
    const uWarp = this.vhsPipeline.uniforms.uSanityWarp.value;
    const uSlits = this.vhsPipeline.uniforms.uLockerSlits.value;

    this.vhsPipeline.uniforms.uTime.value = t;
    this.vhsPipeline.uniforms.uGrain.value = this.settings.vhsGrain;
    this.vhsPipeline.uniforms.uTrackingTear.value = tear;
    this.vhsPipeline.uniforms.uNightVision.value = nvMode;
    this.vhsPipeline.uniforms.uFlash.value = flash;
    this.vhsPipeline.uniforms.uBlackout.value = 0;
    this.vhsPipeline.uniforms.uZoom.value = 60 / fov;
    this.vhsPipeline.uniforms.uSanityWarp.value = isScrubbing ? 0.25 : 0.04;
    this.vhsPipeline.uniforms.uLockerSlits.value = 0;

    this.vhsPipeline.render(this.renderer, pScene, pCam);

    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(this.renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);

      // Subliminal VHS static faces & shadow glitches (ambiguous pareidolia silhouettes, never an obvious monster)
      const pulse = Math.sin(t * 17.3) * Math.cos(t * 29.7);
      if (glitchIntensity > 0.15 && (pulse > 0.42 || isScrubbing)) {
        const w = targetCanvas.width;
        const h = targetCanvas.height;
        const alpha = Math.min(0.42, glitchIntensity * 0.45);
        // Horizontal magnetic tracking tear shadows
        for (let i = 0; i < 6; i++) {
          const bandY = ((Math.sin(t * 43 + i * 7.1) * 0.5 + 0.5) * h) | 0;
          const bandH = 3 + ((i * 5) % 11);
          ctx.fillStyle = `rgba(12,12,12,${alpha})`;
          ctx.fillRect(0, bandY, w, bandH);
          ctx.fillStyle = `rgba(235,235,235,${alpha * 0.38})`;
          ctx.fillRect((Math.sin(t * 61 + i) * 18) | 0, bandY + 1, w * 0.72, 1.5);
        }

        // Subtle off-center shadow figure & fleeting pareidolia face smudge in the static
        const fx = w * (0.38 + Math.sin(t * 9.1) * 0.24);
        const fy = h * (0.42 + Math.cos(t * 7.4) * 0.1);
        const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, 52);
        grad.addColorStop(0, `rgba(6,6,6,${alpha * 1.15})`);
        grad.addColorStop(1, 'rgba(6,6,6,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 34, 48, 0, 0, Math.PI * 2);
        ctx.fill();

        // Barely-there pale eye pinpoints + curved hairline smile smudge
        ctx.fillStyle = `rgba(225,225,225,${alpha * 0.45})`;
        ctx.fillRect(fx - 9, fy - 7, 3, 2);
        ctx.fillRect(fx + 6, fy - 7, 3, 2);
        ctx.strokeStyle = `rgba(210,210,210,${alpha * 0.28})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(fx, fy + 4, 11, 0.22 * Math.PI, 0.78 * Math.PI);
        ctx.stroke();
      }

      // Subtle VHS timestamp stamp & clue readout on top of real 3D footage
      const s = Math.max(0, Math.floor(t));
      const clockStr = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, targetCanvas.width, 24);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(tape.timestamp, 10, 16);
      ctx.textAlign = 'right';
      ctx.fillText(
        `${nvMode > 0 ? 'IR // ' : 'SP // '}${clockStr}`,
        targetCanvas.width - 10,
        16
      );

      if (overlayCaption) {
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(targetCanvas.width * 0.14, targetCanvas.height - 34, targetCanvas.width * 0.72, 24);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.strokeRect(targetCanvas.width * 0.14, targetCanvas.height - 34, targetCanvas.width * 0.72, 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(overlayCaption, targetCanvas.width / 2, targetCanvas.height - 18);
      }
    }

    // Restore main pipeline uniforms & live surgery video state if currently in CCTV Vault
    if (tapeId === 'tape_07' && this.zoneId === 'vault') {
      this.surgeryVideo.update(
        this.cctvActivated,
        this.surgeryPlaybackTimer,
        this.soundOverloadActive || this.vaultBreachWaitingTurn,
        this.soundOverloadDone
      );
    }
    this.vhsPipeline.uniforms.uTime.value = uTime;
    this.vhsPipeline.uniforms.uGrain.value = uGrain;
    this.vhsPipeline.uniforms.uTrackingTear.value = uTear;
    this.vhsPipeline.uniforms.uNightVision.value = uNv;
    this.vhsPipeline.uniforms.uFlash.value = uFlash;
    this.vhsPipeline.uniforms.uBlackout.value = uBlackout;
    this.vhsPipeline.uniforms.uZoom.value = uZoom;
    this.vhsPipeline.uniforms.uSanityWarp.value = uWarp;
    this.vhsPipeline.uniforms.uLockerSlits.value = uSlits;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('beforeunload', this.handleBeforeUnload);
    window.removeEventListener('pagehide', this.handleBeforeUnload);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.handleCanvasMouseDown);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.exitPointerLock();
    this.disposeTapeFlashback();
    this.surgeryVideo.dispose();
    this.currentZone?.dispose();
    this.outdoorEnvironment.dispose();
    this.vhsPipeline.dispose();
    this.textures.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
