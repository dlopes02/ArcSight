import * as THREE from 'three';
import type {
  ArenaHudStats,
  ArenaTheme,
  SessionTelemetry,
  TargetSizePreset,
  TrainingMode
} from '../types';
import { soundEngine } from './sound';

export interface ArenaEngineConfig {
  mode: TrainingMode;
  degreesPerCount: number;
  fov: number;
  durationSec: number;
  targetSize: TargetSizePreset;
  theme: ArenaTheme;
  targetScale?: number;
  targetDistance?: number;
  targetColor?: string | null;
  mapColor?: string | null;
  onHudUpdate: (stats: ArenaHudStats) => void;
}

interface TargetItem {
  mesh: THREE.Mesh;
  gridIndex: number;
  spawnedAt: number;
  enteredNearAt?: number;
  expiresAt?: number;
  hp?: number;
  maxHp?: number;
  vel?: THREE.Vector3;
  isHead?: boolean;
  groupId?: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}

const DEG_TO_RAD = Math.PI / 180;
const MAX_PITCH = 85 * DEG_TO_RAD;

const SIZE_SCALE: Record<TargetSizePreset, number> = {
  small: 0.72,
  normal: 1.0,
  large: 1.28
};

const THEME_PALETTES: Record<
  ArenaTheme,
  {
    bg: number;
    wall: number;
    floorGridMain: number;
    floorGridSub: number;
    wallGridBase: number;
    wallGridCenter: number;
    ambient: number;
    target: number;
    targetEmissive: number;
    accent: number;
  }
> = {
  default: {
    bg: 0x050507,
    wall: 0x090b10,
    floorGridMain: 0x163844,
    floorGridSub: 0x0c1b22,
    wallGridBase: 0x0f1a22,
    wallGridCenter: 0x1b3644,
    ambient: 0xd8f3ff,
    target: 0x00f5d4,
    targetEmissive: 0x009e8c,
    accent: 0x00e5ff
  },
  cyber: {
    bg: 0x120826,
    wall: 0x1d0f3d,
    floorGridMain: 0x7c3aed,
    floorGridSub: 0x311860,
    wallGridBase: 0x2e1759,
    wallGridCenter: 0x6d28d9,
    ambient: 0xe9d5ff,
    target: 0xf038ff,
    targetEmissive: 0xa21caf,
    accent: 0x00f5d4
  },
  tactical: {
    bg: 0x1e293b,
    wall: 0x334155,
    floorGridMain: 0x64748b,
    floorGridSub: 0x475569,
    wallGridBase: 0x475569,
    wallGridCenter: 0x94a3b8,
    ambient: 0xf1f5f9,
    target: 0xfacc15,
    targetEmissive: 0xca8a04,
    accent: 0x38bdf8
  },
  crimson: {
    bg: 0x1c070b,
    wall: 0x340e16,
    floorGridMain: 0x991b1b,
    floorGridSub: 0x450a0a,
    wallGridBase: 0x4c111b,
    wallGridCenter: 0x9f1239,
    ambient: 0xffe4e6,
    target: 0xff3b4e,
    targetEmissive: 0xbe123c,
    accent: 0xf97316
  }
};

/**
 * Same material, lit as if it were on the opposite side of the room. The key light comes from the
 * right, so the right wall would otherwise be much darker than the left one.
 */
function createMirroredMaterial(source: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const material = source.clone();
  const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
    /vec3 geometryClearcoatNormal/,
    `vec3 sideAxis = normalize( ( viewMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz );
geometryPosition -= 2.0 * ( dot( geometryPosition, sideAxis ) + cameraPosition.x ) * sideAxis;
geometryNormal = reflect( geometryNormal, sideAxis );
geometryViewDir = reflect( geometryViewDir, sideAxis );
vec3 geometryClearcoatNormal`
  );
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
  };
  return material;
}

interface PeekSpot {
  /** Feet of the target while hidden */
  hidden: THREE.Vector3;
  /** How far it comes out */
  move: THREE.Vector3;
}

const PEEK_COVERS = [
  { x: -12, floor: 3 },
  { x: -6, floor: 0 },
  { x: 0, floor: 5.4 },
  { x: 6, floor: 0 },
  { x: 12, floor: 4.2 }
];

export class AimArenaEngine {
  private container: HTMLElement;
  private config: ArenaEngineConfig;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private raycaster = new THREE.Raycaster();
  private centerNdc = new THREE.Vector2(0, 0);

  private yaw = 0;
  private pitch = 0;

  private targets: TargetItem[] = [];
  private particles: BurstParticle[] = [];
  private trackingTarget: THREE.Mesh | null = null;
  private trackingTime = 0;
  private trackingSampleAccum = 0;
  private reflexCooldown = 0;

  private state: ArenaHudStats['state'] = 'idle';
  private score = 0;
  private timeLeft: number;
  private elapsedSec = 0;
  private hits = 0;
  private shots = 0;
  private streak = 0;
  private bestStreak = 0;
  private reactionTimes: number[] = [];
  private hitFlashId = 0;
  private isLocked = false;
  private rawInputActive = false;

  // Telemetry & Pro modes state
  private overshoots = 0;
  private undershoots = 0;
  private quadrantMisses = { tl: 0, tr: 0, bl: 0, br: 0 };
  private timeToTargetList: number[] = [];
  private microCorrectionList: number[] = [];
  private lastHitAt = 0;
  // When the round clock stopped (before the start or on pause); null while it runs
  private clockStoppedAt: number | null = performance.now();
  private lastMoveX = 0;
  private lastMoveY = 0;

  // Strafe tracking state
  private strafePos = new THREE.Vector3(0, 3.0, -13.5);
  private strafeVelX = 3.2;
  private strafeSwitchTimer = 0.65;

  // Peek hold state
  private coverPillars: THREE.Mesh[] = [];
  private peekSpots: PeekSpot[] = [];
  private peekSpotIndex = -1;
  private peekProgress = 0;
  private peekPhase: 'out' | 'hold' | 'in' | 'wait' = 'wait';
  private peekTimer = 0.3;

  // Counter-strafe state
  private keyLeftDown = false;
  private keyRightDown = false;
  private playerX = 0;
  private playerVelX = 0;
  private lastMoveKeyUpAt = 0;
  private counterStrafeErrors: number[] = [];

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private lastHudEmitAt = 0;
  private tempProj = new THREE.Vector3();
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  private wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x0d1424,
    roughness: 0.85,
    metalness: 0.15
  });
  private rightWallMaterial = createMirroredMaterial(this.wallMaterial);
  private bottomStripMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
  private topStripMat = new THREE.MeshBasicMaterial({ color: 0xff4655 });
  private ambientLight: THREE.AmbientLight | null = null;
  private floorGrid: THREE.GridHelper | null = null;
  private frameGrid: THREE.LineSegments | null = null;
  private rimLight: THREE.PointLight | null = null;
  private accentLight: THREE.PointLight | null = null;

  private targetGeometryGrid = new THREE.SphereGeometry(0.62, 24, 24);
  private targetGeometryMicro = new THREE.SphereGeometry(0.32, 20, 20);
  private targetGeometrySixshot = new THREE.SphereGeometry(0.24, 18, 18);
  private targetGeometryReflex = new THREE.SphereGeometry(0.46, 22, 22);
  private targetGeometryTrack = new THREE.SphereGeometry(0.68, 28, 28);
  private targetGeometryHead = new THREE.SphereGeometry(0.24, 20, 20);
  private targetGeometryBody = new THREE.CylinderGeometry(0.28, 0.34, 0.95, 16);
  private coverGeometry = new THREE.BoxGeometry(1, 1, 1);
  private particleGeometry = new THREE.SphereGeometry(0.08, 8, 8);

  private coverMaterial = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
    metalness: 0.3
  });
  private damagedMaterial = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2
  });

  private targetMaterial = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00a896,
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.2
  });

  private trackingActiveMaterial = new THREE.MeshStandardMaterial({
    color: 0xff4655,
    emissive: 0xff4655,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.25
  });

  private particleMaterial = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });

  constructor(container: HTMLElement, config: ArenaEngineConfig) {
    this.container = container;
    this.config = config;
    this.timeLeft = config.durationSec;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070b14);
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.014);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(
      this.verticalFovFromHorizontal(config.fov, width / height),
      width / height,
      0.1,
      140
    );
    this.camera.position.set(0, 1.7, 0);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.buildArenaRoom();
    this.applyTheme(config.theme);
    this.spawnInitialTargets();
    this.bindEvents();
    this.emitHud();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private verticalFovFromHorizontal(hFovDeg: number, aspect: number): number {
    const hRad = hFovDeg * DEG_TO_RAD;
    const vRad = 2 * Math.atan(Math.tan(hRad / 2) / Math.max(aspect, 0.5));
    // Wide windows need a small vertical FOV and narrow ones a large one: tighter limits would
    // leave part of the 70-120 range with no effect
    return THREE.MathUtils.clamp(vRad / DEG_TO_RAD, 10, 150);
  }

  private buildArenaRoom(): void {
    this.ambientLight = new THREE.AmbientLight(0xd8f3ff, 0.78);
    this.scene.add(this.ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(6, 12, 8);
    this.scene.add(keyLight);

    this.rimLight = new THREE.PointLight(0x00f5d4, 1.6, 50);
    this.rimLight.position.set(-12, 7, -16);
    this.scene.add(this.rimLight);

    this.accentLight = new THREE.PointLight(0xff4655, 1.2, 50);
    this.accentLight.position.set(12, 6, -18);
    this.scene.add(this.accentLight);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), this.wallMaterial);
    backWall.position.set(0, 15, -38);
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), this.wallMaterial);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-26, 15, -12);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), this.rightWallMaterial);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(26, 15, -12);
    this.scene.add(rightWall);

    const bottomStrip = new THREE.Mesh(new THREE.BoxGeometry(52, 0.08, 0.08), this.bottomStripMat);
    bottomStrip.position.set(0, 0.1, -37.9);
    this.scene.add(bottomStrip);

    const topStrip = new THREE.Mesh(new THREE.BoxGeometry(52, 0.06, 0.06), this.topStripMat);
    topStrip.position.set(0, 25.1, -37.9);
    this.scene.add(topStrip);
  }

  private rebuildFloorGrid(mainColor: number, subColor: number): void {
    if (this.floorGrid) {
      this.scene.remove(this.floorGrid);
      this.floorGrid.geometry.dispose();
      const mat = this.floorGrid.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
    const grid = new THREE.GridHelper(90, 64, mainColor, subColor);
    grid.position.set(0, 0, -20);
    this.floorGrid = grid;
    this.scene.add(grid);
  }

  private rebuildFrameGrid(baseHex: number, centerHex: number): void {
    if (this.frameGrid) {
      this.scene.remove(this.frameGrid);
      this.frameGrid.geometry.dispose();
      const mat = this.frameGrid.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }

    const cols = 32;
    const rows = 15;
    const gridW = 52;
    const gridH = 25;
    const startX = -gridW / 2;
    const startY = 0.1;
    const gridZ = -37.85;
    const positions: number[] = [];
    const colors: number[] = [];
    const baseCol = new THREE.Color(baseHex);
    const centerCol = new THREE.Color(centerHex);

    const pushSeg = (x1: number, y1: number, x2: number, y2: number, col: THREE.Color) => {
      positions.push(x1, y1, gridZ, x2, y2, gridZ);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    };

    for (let c = 0; c <= cols; c++) {
      const x = startX + (c / cols) * gridW;
      pushSeg(x, startY, x, startY + gridH, c === cols / 2 ? centerCol : baseCol);
    }
    for (let r = 0; r <= rows; r++) {
      const y = startY + (r / rows) * gridH;
      pushSeg(startX, y, startX + gridW, y, baseCol);
    }

    const frameGeom = new THREE.BufferGeometry();
    frameGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    frameGeom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    this.frameGrid = new THREE.LineSegments(
      frameGeom,
      new THREE.LineBasicMaterial({ vertexColors: true })
    );
    this.scene.add(this.frameGrid);
  }

  private applyTheme(theme: ArenaTheme): void {
    const p = THEME_PALETTES[theme] ?? THEME_PALETTES.default;
    this.ambientLight?.color.setHex(p.ambient);

    if (this.config.mapColor) {
      const mapCol = new THREE.Color(this.config.mapColor);
      this.wallMaterial.color.copy(mapCol);
      const bgCol = mapCol.clone().multiplyScalar(0.55);
      this.scene.background = bgCol;
      this.scene.fog = new THREE.FogExp2(bgCol.getHex(), 0.012);
      const gridMain = mapCol.clone().lerp(new THREE.Color(0xffffff), 0.2).getHex();
      const gridSub = mapCol.clone().lerp(new THREE.Color(0x000000), 0.25).getHex();
      this.rebuildFloorGrid(gridMain, gridSub);
      this.rebuildFrameGrid(gridSub, gridMain);
    } else {
      this.scene.background = new THREE.Color(p.bg);
      this.scene.fog = new THREE.FogExp2(p.bg, 0.012);
      this.wallMaterial.color.setHex(p.wall);
      this.rebuildFloorGrid(p.floorGridMain, p.floorGridSub);
      this.rebuildFrameGrid(p.wallGridBase, p.wallGridCenter);
    }

    this.rightWallMaterial.color.copy(this.wallMaterial.color);

    if (this.config.targetColor) {
      const tgtCol = new THREE.Color(this.config.targetColor);
      this.targetMaterial.color.copy(tgtCol);
      this.targetMaterial.emissive.copy(tgtCol).multiplyScalar(0.7);
      this.particleMaterial.color.copy(tgtCol);
      this.bottomStripMat.color.copy(tgtCol);
      this.rimLight?.color.copy(tgtCol);
    } else {
      this.targetMaterial.color.setHex(p.target);
      this.targetMaterial.emissive.setHex(p.targetEmissive);
      this.particleMaterial.color.setHex(p.target);
      this.bottomStripMat.color.setHex(p.target);
      this.rimLight?.color.setHex(p.target);
    }

    this.topStripMat.color.setHex(p.accent);
    this.trackingActiveMaterial.color.setHex(p.accent);
    this.trackingActiveMaterial.emissive.setHex(p.accent);
    this.accentLight?.color.setHex(p.accent);
  }

  public updateConfig(
    next: Partial<
      Pick<
        ArenaEngineConfig,
        | 'mode'
        | 'degreesPerCount'
        | 'fov'
        | 'durationSec'
        | 'targetSize'
        | 'theme'
        | 'targetScale'
        | 'targetDistance'
        | 'targetColor'
        | 'mapColor'
      >
    >
  ): void {
    const modeChanged = next.mode && next.mode !== this.config.mode;
    const durationChanged =
      next.durationSec !== undefined && next.durationSec !== this.config.durationSec;
    const sizeChanged = next.targetSize && next.targetSize !== this.config.targetSize;
    const scaleChanged =
      next.targetScale !== undefined && next.targetScale !== this.config.targetScale;
    const distChanged =
      next.targetDistance !== undefined && next.targetDistance !== this.config.targetDistance;
    const themeChanged = next.theme && next.theme !== this.config.theme;
    const colorChanged =
      (next.targetColor !== undefined && next.targetColor !== this.config.targetColor) ||
      (next.mapColor !== undefined && next.mapColor !== this.config.mapColor);

    this.config = { ...this.config, ...next };

    if (themeChanged || colorChanged) {
      this.applyTheme(this.config.theme);
    }

    if (next.fov) {
      const aspect = this.container.clientWidth / Math.max(this.container.clientHeight, 1);
      this.camera.fov = this.verticalFovFromHorizontal(this.config.fov, aspect);
      this.camera.updateProjectionMatrix();
    }

    if (modeChanged || durationChanged || sizeChanged || scaleChanged || distChanged) {
      this.resetSession();
    }
  }

  private isInfiniteDuration(): boolean {
    return this.config.durationSec <= 0;
  }

  public startOrResume(): void {
    if (this.state === 'finished') {
      this.resetSession();
    }
    this.state = 'playing';
    // Keys used while playing must not press the last clicked button
    (document.activeElement as HTMLElement | null)?.blur();
    this.requestPointerLock();
    this.emitHud();
  }

  public finishSession(): void {
    if (this.state === 'idle' || this.state === 'finished') return;
    this.state = 'finished';
    soundEngine.playFinish();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.emitHud();
  }

  public resetSession(): void {
    this.state = 'idle';
    this.score = 0;
    this.timeLeft = this.config.durationSec;
    this.elapsedSec = 0;
    this.hits = 0;
    this.shots = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.reactionTimes = [];
    this.overshoots = 0;
    this.undershoots = 0;
    this.quadrantMisses = { tl: 0, tr: 0, bl: 0, br: 0 };
    this.timeToTargetList = [];
    this.microCorrectionList = [];
    this.lastHitAt = 0;
    this.clockStoppedAt = performance.now();
    this.lastMoveX = 0;
    this.lastMoveY = 0;
    this.strafePos.set(0, 3.0, -13.5);
    this.strafeVelX = 3.2;
    this.strafeSwitchTimer = 0.65;
    this.peekPhase = 'wait';
    this.peekProgress = 0;
    this.peekTimer = 0.25;
    this.keyLeftDown = false;
    this.keyRightDown = false;
    this.playerX = 0;
    this.playerVelX = 0;
    this.lastMoveKeyUpAt = 0;
    this.counterStrafeErrors = [];
    this.yaw = 0;
    this.pitch = 0;
    this.camera.position.set(0, 1.7, 0);
    this.camera.rotation.set(0, 0, 0);
    this.trackingTime = 0;
    this.trackingSampleAccum = 0;
    this.reflexCooldown = 0;
    this.clearTargets();
    this.spawnInitialTargets();
    this.emitHud();
  }

  public requestPointerLock(): void {
    const canvas = this.renderer.domElement as HTMLCanvasElement & {
      requestPointerLock: (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try {
        const res = canvas.requestPointerLock({ unadjustedMovement: true });
        if (res && typeof (res as Promise<void>).then === 'function') {
          (res as Promise<void>)
            .then(() => {
              this.rawInputActive = true;
              this.emitHud();
            })
            .catch(() => {
              this.rawInputActive = false;
              try {
                // Refused for about a second after ESC: the round stays paused
                void Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
              } catch {
                // ignore
              }
            });
        }
      } catch {
        this.rawInputActive = false;
        try {
          canvas.requestPointerLock();
        } catch {
          // Ignore if browser rejects outside user gesture
        }
      }
    }
  }

  private clearTargets(): void {
    for (const t of this.targets) {
      this.scene.remove(t.mesh);
    }
    this.targets = [];
    if (this.trackingTarget) {
      this.scene.remove(this.trackingTarget);
      this.trackingTarget = null;
    }
    for (const p of this.coverPillars) {
      this.scene.remove(p);
    }
    this.coverPillars = [];
  }

  private scaledZ(baseZ: number): number {
    return baseZ * (this.config.targetDistance ?? 1.0);
  }

  private getGridPositions(): THREE.Vector3[] {
    const positions: THREE.Vector3[] = [];
    const { mode } = this.config;
    const cols = mode === 'reflex' || mode === 'sixshot' ? 8 : 7;
    const rows = 5;
    const isMicro = mode === 'micro' || mode === 'sixshot';
    const spacingX = mode === 'sixshot' ? 2.45 : isMicro ? 1.95 : mode === 'reflex' ? 2.85 : 3.2;
    const spacingY = mode === 'sixshot' ? 1.75 : isMicro ? 1.5 : 2.15;
    const z = this.scaledZ(isMicro ? -17.5 : mode === 'reflex' ? -15.5 : -14);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * spacingX;
        const y = 1.2 + r * spacingY;
        positions.push(new THREE.Vector3(x, y, z));
      }
    }
    return positions;
  }

  private currentScale(): number {
    return (SIZE_SCALE[this.config.targetSize] ?? 1.0) * (this.config.targetScale ?? 1.0);
  }

  private spawnInitialTargets(): void {
    this.clearTargets();
    const scale = this.currentScale();

    if (this.config.mode === 'tracking' || this.config.mode === 'strafetrack') {
      const mesh = new THREE.Mesh(this.targetGeometryTrack, this.targetMaterial);
      mesh.scale.setScalar(this.config.mode === 'strafetrack' ? scale * 0.85 : scale);
      mesh.position.set(0, 3.0, this.scaledZ(-13.5));
      this.scene.add(mesh);
      this.trackingTarget = mesh;
      return;
    }

    if (this.config.mode === 'reflex') {
      this.spawnReflexTarget();
      this.lookAtGridCentre();
      return;
    }

    if (this.config.mode === 'switching') {
      for (let i = 0; i < 4; i++) {
        this.spawnSwitchingTarget(i);
      }
      this.lookAtHeight(5, this.scaledZ(-15));
      return;
    }

    if (this.config.mode === 'peekhold') {
      this.buildPeekCovers();
      this.spawnPeekTarget();
      this.lookAtHeight(4, this.scaledZ(-14.4));
      return;
    }

    const count = this.config.mode === 'sixshot' ? 6 : 3;
    const used = new Set<number>();
    for (let i = 0; i < count; i++) {
      this.spawnGridTarget(used);
    }
    this.lookAtGridCentre();
  }

  /** The round starts facing the middle row, so there are targets above and below the crosshair. */
  private lookAtGridCentre(): void {
    const grid = this.getGridPositions();
    this.lookAtHeight((grid[0].y + grid[grid.length - 1].y) / 2, grid[0].z);
  }

  private lookAtHeight(y: number, z: number): void {
    this.pitch = Math.atan2(y - this.camera.position.y, -z);
    this.camera.rotation.x = this.pitch;
  }

  private spawnSwitchingTarget(idx: number): void {
    const mesh = new THREE.Mesh(this.targetGeometryGrid, this.targetMaterial);
    mesh.scale.setScalar(this.currentScale() * 0.9);
    const x = (Math.random() - 0.5) * 20;
    const y = 1.8 + Math.random() * 6.8;
    const z = this.scaledZ(-13.0 - Math.random() * 4.5);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.targets.push({
      mesh,
      gridIndex: idx,
      spawnedAt: performance.now(),
      hp: 3,
      maxHp: 3,
      vel: new THREE.Vector3((Math.random() > 0.5 ? 1 : -1) * (2.4 + Math.random() * 1.8), (Math.random() - 0.5) * 1.2, 0)
    });
  }

  private addCover(x: number, bottom: number, z: number, w: number, h: number, d: number): void {
    const mesh = new THREE.Mesh(this.coverGeometry, this.coverMaterial);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, bottom + h / 2, z);
    this.scene.add(mesh);
    this.coverPillars.push(mesh);
  }

  /** Five covers: crates on the floor and pillars on platforms of different heights. */
  private buildPeekCovers(): void {
    this.peekSpots = [];
    this.peekSpotIndex = -1;
    // Larger targets need larger covers to hide behind
    const k = Math.max(1, this.currentScale());
    const coverZ = this.scaledZ(-14.4);
    const targetZ = coverZ - 0.9;
    const behind = targetZ / coverZ;
    const coverW = 1.6 * k;
    // From the middle of the cover, as seen by the player, until the whole target is out
    const sideStep = (coverW / 2) * behind + 0.34 * k + 0.35;
    // Closer covers sit closer together, but never so much that one hides the next one's target
    const spread = Math.max(
      THREE.MathUtils.clamp(this.config.targetDistance ?? 1, 0.75, 1),
      (2 * sideStep + 0.9 * k) / (12 - 6 * behind)
    );

    for (const cover of PEEK_COVERS) {
      const x = cover.x * spread;
      // Seen from below, the platform edge would cover the feet: stand just above that line
      const edgeZ = coverZ + 0.25;
      const lift = (Math.max(0, cover.floor - 1.7) * (edgeZ - targetZ)) / -edgeZ;
      const hidden = new THREE.Vector3(x * behind, cover.floor + lift, targetZ);
      if (cover.floor > 0) {
        this.addCover(x, 0, coverZ - 0.85, (sideStep + 0.5 * k) * 2, cover.floor, 2.2);
        this.addCover(x, cover.floor, coverZ, coverW, 2.1 * k, 0.5);
      } else {
        this.addCover(x, 0, coverZ, coverW, 1.65 * k, 0.9);
        this.peekSpots.push({ hidden, move: new THREE.Vector3(0, 1.35 * k, 0) });
      }
      for (const side of [-1, 1]) {
        this.peekSpots.push({ hidden, move: new THREE.Vector3(side * sideStep, 0, 0) });
      }
    }
  }

  private spawnPeekTarget(): void {
    for (const t of this.targets) this.scene.remove(t.mesh);
    this.targets = [];
    // Never the same spot twice in a row
    const step = 1 + Math.floor(Math.random() * (this.peekSpots.length - 1));
    this.peekSpotIndex =
      this.peekSpotIndex < 0
        ? Math.floor(Math.random() * this.peekSpots.length)
        : (this.peekSpotIndex + step) % this.peekSpots.length;
    this.peekPhase = 'out';
    this.peekProgress = 0;
    this.peekTimer = 0.75 + Math.random() * 0.55;

    const scale = this.currentScale();
    const body = new THREE.Mesh(this.targetGeometryBody, this.targetMaterial);
    body.scale.setScalar(scale);
    const head = new THREE.Mesh(this.targetGeometryHead, this.trackingActiveMaterial);
    head.scale.setScalar(scale);

    this.scene.add(body, head);
    const now = performance.now();
    this.targets.push(
      { mesh: head, gridIndex: 0, spawnedAt: now, isHead: true },
      { mesh: body, gridIndex: 1, spawnedAt: now, isHead: false }
    );
    this.placePeekTarget();
  }

  private placePeekTarget(): void {
    const spot = this.peekSpots[this.peekSpotIndex];
    const scale = this.currentScale();
    for (const t of this.targets) {
      t.mesh.position.copy(spot.hidden).addScaledVector(spot.move, this.peekProgress);
      t.mesh.position.y += (t.isHead ? 1.155 : 0.475) * scale;
    }
  }

  private spawnReflexTarget(lastIndex = -1): void {
    const grid = this.getGridPositions();
    let chosen = Math.floor(Math.random() * grid.length);
    if (chosen === lastIndex) {
      chosen = (chosen + 1) % grid.length;
    }

    const mesh = new THREE.Mesh(this.targetGeometryReflex, this.targetMaterial);
    mesh.scale.setScalar(this.currentScale());
    mesh.position.copy(grid[chosen]);
    this.scene.add(mesh);

    const now = performance.now();
    this.targets.push({
      mesh,
      gridIndex: chosen,
      spawnedAt: now,
      expiresAt: now + 1150
    });
  }

  private spawnGridTarget(excludeIndices: Set<number>): void {
    const grid = this.getGridPositions();
    const available: number[] = [];
    for (let i = 0; i < grid.length; i++) {
      if (!excludeIndices.has(i)) available.push(i);
    }
    if (available.length === 0) return;

    const chosen = available[Math.floor(Math.random() * available.length)];
    excludeIndices.add(chosen);

    const geom =
      this.config.mode === 'sixshot'
        ? this.targetGeometrySixshot
        : this.config.mode === 'micro'
          ? this.targetGeometryMicro
          : this.targetGeometryGrid;
    const mesh = new THREE.Mesh(geom, this.targetMaterial);
    mesh.scale.setScalar(this.currentScale());
    mesh.position.copy(grid[chosen]);
    this.scene.add(mesh);

    this.targets.push({
      mesh,
      gridIndex: chosen,
      spawnedAt: performance.now()
    });
  }

  private spawnBurst(origin: THREE.Vector3): void {
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(this.particleGeometry, this.particleMaterial);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4
        ),
        life: 0.28
      });
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.config.mode !== 'counterstrafe' || this.state !== 'playing') return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') this.keyLeftDown = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') this.keyRightDown = true;
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
      if (this.keyLeftDown) this.lastMoveKeyUpAt = performance.now();
      this.keyLeftDown = false;
    }
    if (e.code === 'KeyD' || e.code === 'ArrowRight') {
      if (this.keyRightDown) this.lastMoveKeyUpAt = performance.now();
      this.keyRightDown = false;
    }
  };

  /** Time spent before the start or on pause must not count as reaction time. */
  private syncClock(): void {
    const running = this.state === 'playing' && this.isLocked;
    const now = performance.now();
    if (!running) {
      this.clockStoppedAt ??= now;
      return;
    }
    if (this.clockStoppedAt === null) return;

    const stoppedAt = this.clockStoppedAt;
    this.clockStoppedAt = null;
    const shift = (at: number) => at + now - Math.max(stoppedAt, at);
    for (const t of this.targets) {
      const spawnedAt = shift(t.spawnedAt);
      if (t.expiresAt !== undefined) t.expiresAt += spawnedAt - t.spawnedAt;
      t.spawnedAt = spawnedAt;
      if (t.enteredNearAt !== undefined) t.enteredNearAt = shift(t.enteredNearAt);
    }
    if (this.lastHitAt > 0) this.lastHitAt = shift(this.lastHitAt);
    if (this.lastMoveKeyUpAt > 0) this.lastMoveKeyUpAt = shift(this.lastMoveKeyUpAt);
  }

  /** Tracks when the crosshair last arrived near each target; leaving the area clears it. */
  private updateNearTargets(now: number): void {
    this.camera.updateMatrixWorld();
    for (const t of this.targets) {
      this.tempProj.copy(t.mesh.position).project(this.camera);
      const dist = Math.hypot(this.tempProj.x, this.tempProj.y);
      if (dist < 0.14) t.enteredNearAt ??= now;
      else if (dist > 0.2) t.enteredNearAt = undefined;
    }
  }

  private recordMissTelemetry(): void {
    const candidates = this.trackingTarget
      ? [this.trackingTarget.position]
      : this.targets.map((t) => t.mesh.position);
    if (candidates.length === 0) return;

    let bestDist = Infinity;
    let bestNdcX = 0;
    let bestNdcY = 0;
    for (const pos of candidates) {
      this.tempProj.copy(pos).project(this.camera);
      const d = Math.hypot(this.tempProj.x, this.tempProj.y);
      if (d < bestDist) {
        bestDist = d;
        bestNdcX = this.tempProj.x;
        bestNdcY = this.tempProj.y;
      }
    }

    if (bestNdcX < 0 && bestNdcY >= 0) this.quadrantMisses.tl += 1;
    else if (bestNdcX >= 0 && bestNdcY >= 0) this.quadrantMisses.tr += 1;
    else if (bestNdcX < 0 && bestNdcY < 0) this.quadrantMisses.bl += 1;
    else this.quadrantMisses.br += 1;

    // If cursor movement was opposite to target's remaining NDC offset, player overshot
    const dot = this.lastMoveX * bestNdcX + -this.lastMoveY * bestNdcY;
    if (dot < -0.05) this.overshoots += 1;
    else this.undershoots += 1;
  }

  private buildTelemetry(): SessionTelemetry {
    const avgTimeToTargetMs =
      this.timeToTargetList.length > 0
        ? Math.round(
            this.timeToTargetList.reduce((s, v) => s + v, 0) / this.timeToTargetList.length
          )
        : 0;
    const avgMicroCorrectionMs =
      this.microCorrectionList.length > 0
        ? Math.round(
            this.microCorrectionList.reduce((s, v) => s + v, 0) /
              this.microCorrectionList.length
          )
        : 0;

    let sensAdvice: SessionTelemetry['sensAdvice'] = 'optimal';
    let suggestedCmDeltaPct = 0;
    if (this.overshoots > this.undershoots * 1.35 && this.overshoots >= 3) {
      sensAdvice = 'lower';
      suggestedCmDeltaPct = 8;
    } else if (this.undershoots > this.overshoots * 1.35 && this.undershoots >= 3) {
      sensAdvice = 'raise';
      suggestedCmDeltaPct = -8;
    }

    const counterStrafeAvgErrorMs =
      this.counterStrafeErrors.length > 0
        ? Math.round(
            this.counterStrafeErrors.reduce((s, v) => s + v, 0) /
              this.counterStrafeErrors.length
          )
        : undefined;

    return {
      overshoots: this.overshoots,
      undershoots: this.undershoots,
      avgTimeToTargetMs,
      avgMicroCorrectionMs,
      quadrantMisses: { ...this.quadrantMisses },
      sensAdvice,
      suggestedCmDeltaPct,
      ...(counterStrafeAvgErrorMs !== undefined ? { counterStrafeAvgErrorMs } : {})
    };
  }

  private handlePointerMove = (e: MouseEvent): void => {
    if (!this.isLocked || this.state !== 'playing') return;
    // The browser joins all the movement of a frame, so a fast flick is far above 300 counts. Only
    // without raw input can such a value be a false jump of the cursor.
    if (!this.rawInputActive && (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300)) return;

    this.lastMoveX = e.movementX;
    this.lastMoveY = e.movementY;

    const radPerCount = this.config.degreesPerCount * DEG_TO_RAD;
    this.yaw -= e.movementX * radPerCount;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - e.movementY * radPerCount,
      -MAX_PITCH,
      MAX_PITCH
    );

    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;

    this.updateNearTargets(performance.now());
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0) return;

    this.syncClock();
    if (!this.isLocked) {
      if (this.state === 'idle' || this.state === 'paused') {
        this.startOrResume();
      }
      return;
    }

    if (
      this.state !== 'playing' ||
      this.config.mode === 'tracking' ||
      this.config.mode === 'strafetrack' ||
      this.config.mode === 'switching'
    ) {
      return;
    }

    this.shots += 1;

    let stoppedToShoot = false;
    // Counter-strafe inaccuracy check
    if (this.config.mode === 'counterstrafe') {
      const speed = Math.abs(this.playerVelX);
      if (speed <= 1.25 && this.lastMoveKeyUpAt > 0) {
        // Only the first shot after each stop is timed
        const sinceStop = performance.now() - this.lastMoveKeyUpAt;
        this.counterStrafeErrors.push(Math.min(Math.round(sinceStop), 500));
        stoppedToShoot = sinceStop <= 400;
        this.lastMoveKeyUpAt = 0;
      }
      if (speed > 1.25) {
        this.streak = 0;
        this.score = Math.max(0, this.score - 120);
        soundEngine.playMiss();
        this.emitHud();
        return;
      }
    }

    this.raycaster.setFromCamera(this.centerNdc, this.camera);
    const meshes = this.targets.map((t) => t.mesh);
    // Covers stop the shot
    const intersects = this.raycaster.intersectObjects([...meshes, ...this.coverPillars], false);

    if (intersects.length > 0 && meshes.includes(intersects[0].object as THREE.Mesh)) {
      const hitMesh = intersects[0].object as THREE.Mesh;
      const idx = this.targets.findIndex((t) => t.mesh === hitMesh);
      if (idx !== -1) {
        const hitTarget = this.targets[idx];
        const now = performance.now();
        const reaction = Math.min(now - hitTarget.spawnedAt, 3000);

        // With several targets on screen, each one is timed from the previous hit, not from when
        // it appeared, so waiting for its turn does not count. Travel + correction = targetTime.
        const startedAt = Math.max(hitTarget.spawnedAt, this.lastHitAt);
        const targetTime = Math.min(now - startedAt, 10000);
        const travelTime = Math.min(
          Math.max(0, (hitTarget.enteredNearAt ?? now) - startedAt),
          targetTime
        );
        this.lastHitAt = now;
        this.reactionTimes.push(targetTime);
        this.timeToTargetList.push(travelTime);
        this.microCorrectionList.push(targetTime - travelTime);

        this.hits += 1;
        this.streak += 1;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        this.hitFlashId += 1;

        const speedBonus = Math.max(0, Math.round((850 - reaction) * 0.65));
        const modeMultiplier =
          this.config.mode === 'reflex'
            ? 1.35
            : this.config.mode === 'sixshot' || this.config.mode === 'micro'
              ? 1.25
              : this.config.mode === 'peekhold' && hitTarget.isHead
                ? 2.0
                : stoppedToShoot
                  ? 1.3
                  : 1.0;
        const sizeMultiplier =
          this.config.targetSize === 'small'
            ? 1.2
            : this.config.targetSize === 'large'
              ? 0.85
              : 1.0;
        const comboBonus = 1 + Math.min(this.streak, 25) * 0.01;
        this.score += Math.round((650 + speedBonus) * modeMultiplier * sizeMultiplier * comboBonus);

        this.spawnBurst(hitTarget.mesh.position);
        soundEngine.playHit();

        const exclude = new Set(this.targets.map((t) => t.gridIndex));
        if (this.config.mode === 'peekhold') {
          this.spawnPeekTarget();
        } else {
          this.scene.remove(hitTarget.mesh);
          this.targets.splice(idx, 1);
          if (this.config.mode === 'reflex') {
            this.reflexCooldown = 0.24;
          } else {
            this.spawnGridTarget(exclude);
          }
        }
      }
    } else {
      this.streak = 0;
      this.score = Math.max(0, this.score - 120);
      this.recordMissTelemetry();
      soundEngine.playMiss();
    }

    this.emitHud();
  };

  private handlePointerLockChange = (): void => {
    this.isLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.isLocked && this.state === 'playing') {
      this.state = 'paused';
    }
    if (!this.isLocked) {
      // Releasing a key outside the window is never reported
      this.keyLeftDown = false;
      this.keyRightDown = false;
    }
    this.syncClock();
    this.emitHud();
  };

  private handlePointerLockError = (): void => {
    this.isLocked = false;
    this.rawInputActive = false;
    if (this.state === 'playing') {
      this.state = 'paused';
    }
    this.syncClock();
    this.emitHud();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.fov = this.verticalFovFromHorizontal(this.config.fov, width / height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private handleFullscreenChange = (): void => {
    this.handleResize();
    requestAnimationFrame(() => this.handleResize());
  };

  private bindEvents(): void {
    document.addEventListener('mousemove', this.handlePointerMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('resize', this.handleResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private emitHud(): void {
    const accuracy =
      this.shots > 0
        ? Math.round((this.hits / this.shots) * 1000) / 10
        : this.state === 'finished'
          ? 0
          : 100;
    const avgReactionMs =
      this.reactionTimes.length > 0
        ? Math.round(
            this.reactionTimes.reduce((sum, val) => sum + val, 0) /
              this.reactionTimes.length
          )
        : 0;

    this.config.onHudUpdate({
      state: this.state,
      score: this.score,
      timeLeft: this.isInfiniteDuration() ? 0 : Math.max(0, Math.round(this.timeLeft * 10) / 10),
      elapsedSec: Math.round(this.elapsedSec * 10) / 10,
      hits: this.hits,
      shots: this.shots,
      accuracy,
      avgReactionMs,
      streak: this.streak,
      bestStreak: this.bestStreak,
      isLocked: this.isLocked,
      hitFlashId: this.hitFlashId,
      rawInputActive: this.rawInputActive,
      moveInaccuracy:
        this.config.mode === 'counterstrafe' ? Math.min(1, Math.abs(this.playerVelX) / 4.5) : 0,
      telemetry: this.state === 'finished' ? this.buildTelemetry() : undefined
    });
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      const scale = Math.max(0.01, p.life / 0.28);
      p.mesh.scale.setScalar(scale);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    this.syncClock();
    if (this.state === 'playing' && this.isLocked) {
      this.elapsedSec += dt;
      if (!this.isInfiniteDuration()) {
        this.timeLeft -= dt;
      }

      // Reflex mode: expire unshot targets and spawn next after brief cooldown
      if (this.config.mode === 'reflex') {
        if (this.targets.length > 0) {
          const active = this.targets[0];
          if (active.expiresAt && now >= active.expiresAt) {
            this.scene.remove(active.mesh);
            this.targets = [];
            this.streak = 0;
            this.reflexCooldown = 0.25;
          }
        } else {
          this.reflexCooldown -= dt;
          if (this.reflexCooldown <= 0) {
            this.spawnReflexTarget();
          }
        }
      }

      if (this.config.mode === 'tracking' && this.trackingTarget) {
        this.trackingTime += dt;
        const x =
          Math.sin(this.trackingTime * 1.45) * 6.2 + Math.cos(this.trackingTime * 0.7) * 1.8;
        const y = 3.4 + Math.sin(this.trackingTime * 2.1) * 1.8;
        const z = this.scaledZ(-13.5) + Math.cos(this.trackingTime * 0.9) * 2.4;
        this.trackingTarget.position.set(x, y, z);

        this.trackingSampleAccum += dt;
        if (this.trackingSampleAccum >= 0.08) {
          // Keep the remainder: the same number of samples on every refresh rate
          this.trackingSampleAccum -= 0.08;
          this.shots += 1;
          this.raycaster.setFromCamera(this.centerNdc, this.camera);
          const hit = this.raycaster.intersectObject(this.trackingTarget, false).length > 0;
          if (hit) {
            this.hits += 1;
            this.streak += 1;
            if (this.streak > this.bestStreak) this.bestStreak = this.streak;
            this.score += 220;
            this.hitFlashId += 1;
            this.trackingTarget.material = this.trackingActiveMaterial;
            soundEngine.playTrackTick();
          } else {
            this.streak = 0;
            this.trackingTarget.material = this.targetMaterial;
            this.recordMissTelemetry();
          }
        }
      }

      if (this.config.mode === 'strafetrack' && this.trackingTarget) {
        this.strafeSwitchTimer -= dt;
        if (this.strafeSwitchTimer <= 0) {
          this.strafeSwitchTimer = 0.35 + Math.random() * 0.75;
          this.strafeVelX = -this.strafeVelX * (0.85 + Math.random() * 0.35);
          this.strafeVelX = THREE.MathUtils.clamp(this.strafeVelX, -6.5, 6.5);
        }
        this.strafePos.x += this.strafeVelX * dt;
        if (this.strafePos.x > 7.8 || this.strafePos.x < -7.8) {
          this.strafePos.x = THREE.MathUtils.clamp(this.strafePos.x, -7.8, 7.8);
          this.strafeVelX = -this.strafeVelX;
        }
        this.strafePos.y = 3.0 + Math.sin(now * 0.004) * 0.65;
        this.strafePos.z = this.scaledZ(-13.5);
        this.trackingTarget.position.copy(this.strafePos);

        this.trackingSampleAccum += dt;
        if (this.trackingSampleAccum >= 0.08) {
          // Keep the remainder: the same number of samples on every refresh rate
          this.trackingSampleAccum -= 0.08;
          this.shots += 1;
          this.raycaster.setFromCamera(this.centerNdc, this.camera);
          const hit = this.raycaster.intersectObject(this.trackingTarget, false).length > 0;
          if (hit) {
            this.hits += 1;
            this.streak += 1;
            if (this.streak > this.bestStreak) this.bestStreak = this.streak;
            this.score += 260;
            this.hitFlashId += 1;
            this.trackingTarget.material = this.trackingActiveMaterial;
            soundEngine.playTrackTick();
          } else {
            this.streak = 0;
            this.trackingTarget.material = this.targetMaterial;
            this.recordMissTelemetry();
          }
        }
      }

      if (this.config.mode === 'switching') {
        for (const t of this.targets) {
          if (t.vel) {
            t.mesh.position.addScaledVector(t.vel, dt);
            const { x, y } = t.mesh.position;
            if (Math.abs(x) > 11.5) t.vel.x = -Math.sign(x) * Math.abs(t.vel.x);
            if (y > 9) t.vel.y = -Math.abs(t.vel.y);
            else if (y < 1.5) t.vel.y = Math.abs(t.vel.y);
          }
        }
        this.trackingSampleAccum += dt;
        if (this.trackingSampleAccum >= 0.09) {
          this.trackingSampleAccum -= 0.09;
          this.shots += 1;
          this.raycaster.setFromCamera(this.centerNdc, this.camera);
          const hits = this.raycaster.intersectObjects(
            this.targets.map((t) => t.mesh),
            false
          );
          if (hits.length > 0) {
            const idx = this.targets.findIndex((t) => t.mesh === hits[0].object);
            if (idx !== -1) {
              const tgt = this.targets[idx];
              this.hits += 1;
              this.streak += 1;
              if (this.streak > this.bestStreak) this.bestStreak = this.streak;
              this.score += 280;
              this.hitFlashId += 1;
              tgt.hp = (tgt.hp ?? 3) - 1;
              tgt.mesh.material = tgt.hp === 1 ? this.trackingActiveMaterial : this.damagedMaterial;
              soundEngine.playTrackTick();
              if (tgt.hp <= 0) {
                this.spawnBurst(tgt.mesh.position);
                soundEngine.playHit();
                this.score += 450;
                this.scene.remove(tgt.mesh);
                this.targets.splice(idx, 1);
                this.spawnSwitchingTarget(tgt.gridIndex);
              }
            }
          } else {
            this.streak = 0;
          }
        }
      }

      if (this.config.mode === 'peekhold') {
        if (this.peekPhase === 'out') {
          this.peekProgress = Math.min(1, this.peekProgress + dt * 4.5);
          if (this.peekProgress >= 1) this.peekPhase = 'hold';
        } else if (this.peekPhase === 'hold') {
          this.peekTimer -= dt;
          if (this.peekTimer <= 0) this.peekPhase = 'in';
        } else if (this.peekPhase === 'in') {
          this.peekProgress = Math.max(0, this.peekProgress - dt * 4.5);
          if (this.peekProgress <= 0) this.spawnPeekTarget();
        }
        this.placePeekTarget();
      }

      if (this.config.mode === 'counterstrafe') {
        const dir = (this.keyRightDown ? 1 : 0) - (this.keyLeftDown ? 1 : 0);
        if (dir !== 0) {
          this.playerVelX = THREE.MathUtils.lerp(this.playerVelX, dir * 5.2, Math.min(1, dt * 12));
        } else {
          this.playerVelX = THREE.MathUtils.lerp(this.playerVelX, 0, Math.min(1, dt * 16));
        }
        this.playerX = THREE.MathUtils.clamp(this.playerX + this.playerVelX * dt, -6.5, 6.5);
        this.camera.position.x = this.playerX;
      }

      this.updateNearTargets(performance.now());

      if (!this.isInfiniteDuration() && this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.state = 'finished';
        soundEngine.playFinish();
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock();
        }
        this.lastHudEmitAt = now;
        this.emitHud();
      } else if (now - this.lastHudEmitAt >= 60) {
        this.lastHudEmitAt = now;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    document.removeEventListener('mousemove', this.handlePointerMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);
    document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }

    this.targetGeometryGrid.dispose();
    this.targetGeometryMicro.dispose();
    this.targetGeometrySixshot.dispose();
    this.targetGeometryReflex.dispose();
    this.targetGeometryTrack.dispose();
    this.targetGeometryHead.dispose();
    this.targetGeometryBody.dispose();
    this.coverGeometry.dispose();
    this.particleGeometry.dispose();
    this.wallMaterial.dispose();
    this.rightWallMaterial.dispose();
    this.bottomStripMat.dispose();
    this.topStripMat.dispose();
    this.targetMaterial.dispose();
    this.trackingActiveMaterial.dispose();
    this.coverMaterial.dispose();
    this.damagedMaterial.dispose();
    this.particleMaterial.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
