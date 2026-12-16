import * as THREE from 'three';
import type { ArenaHudStats, TrainingMode } from '../types';
import { soundEngine } from './sound';

export interface ArenaEngineConfig {
  mode: TrainingMode;
  degreesPerCount: number;
  fov: number;
  durationSec: number;
  onHudUpdate: (stats: ArenaHudStats) => void;
}

interface TargetItem {
  mesh: THREE.Mesh;
  gridIndex: number;
  spawnedAt: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
}

const DEG_TO_RAD = Math.PI / 180;
const MAX_PITCH = 85 * DEG_TO_RAD;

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

  private state: ArenaHudStats['state'] = 'idle';
  private score = 0;
  private timeLeft: number;
  private hits = 0;
  private shots = 0;
  private reactionTimes: number[] = [];
  private hitFlashId = 0;
  private isLocked = false;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;

  private targetGeometryGrid = new THREE.SphereGeometry(0.62, 24, 24);
  private targetGeometryMicro = new THREE.SphereGeometry(0.32, 20, 20);
  private targetGeometryTrack = new THREE.SphereGeometry(0.68, 28, 28);
  private particleGeometry = new THREE.SphereGeometry(0.08, 8, 8);

  private targetMaterial = new THREE.MeshStandardMaterial({
    color: 0x00f5d4,
    emissive: 0x00a896,
    emissiveIntensity: 0.45,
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
    this.scene.fog = new THREE.FogExp2(0x070b14, 0.022);

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(this.verticalFovFromHorizontal(config.fov, width / height), width / height, 0.1, 100);
    this.camera.position.set(0, 1.7, 0);
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.appendChild(this.renderer.domElement);

    this.buildArenaRoom();
    this.spawnInitialTargets();
    this.bindEvents();
    this.emitHud();

    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private verticalFovFromHorizontal(hFovDeg: number, aspect: number): number {
    const hRad = hFovDeg * DEG_TO_RAD;
    const vRad = 2 * Math.atan(Math.tan(hRad / 2) / Math.max(aspect, 0.5));
    return THREE.MathUtils.clamp(vRad / DEG_TO_RAD, 45, 110);
  }

  private buildArenaRoom(): void {
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.75);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
    keyLight.position.set(6, 12, 8);
    this.scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x00f5d4, 1.6, 35);
    rimLight.position.set(-8, 6, -12);
    this.scene.add(rimLight);

    const accentLight = new THREE.PointLight(0xff4655, 1.2, 35);
    accentLight.position.set(8, 5, -14);
    this.scene.add(accentLight);

    // Floor grid
    const floorGrid = new THREE.GridHelper(40, 40, 0x1e3a5f, 0x111c33);
    floorGrid.position.set(0, 0, -10);
    this.scene.add(floorGrid);

    // Back tactical wall
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x0d1424,
      roughness: 0.85,
      metalness: 0.15
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 14), wallMat);
    backWall.position.set(0, 7, -18);
    this.scene.add(backWall);

    // Side walls
    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-15, 7, -6);
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(36, 14), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(15, 7, -6);
    this.scene.add(rightWall);

    // Neon horizon strip on back wall for visual depth
    const neonStripMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });
    const bottomStrip = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 0.08), neonStripMat);
    bottomStrip.position.set(0, 0.1, -17.9);
    this.scene.add(bottomStrip);

    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.06, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xff4655 })
    );
    topStrip.position.set(0, 8.2, -17.9);
    this.scene.add(topStrip);

    // Subtle shooting range frame
    const frameGrid = new THREE.GridHelper(16, 16, 0x1f2e4a, 0x121d33);
    frameGrid.rotation.x = Math.PI / 2;
    frameGrid.position.set(0, 4.2, -17.85);
    this.scene.add(frameGrid);
  }

  public updateConfig(next: Partial<Pick<ArenaEngineConfig, 'mode' | 'degreesPerCount' | 'fov' | 'durationSec'>>): void {
    const modeChanged = next.mode && next.mode !== this.config.mode;
    const durationChanged = next.durationSec && next.durationSec !== this.config.durationSec;

    this.config = { ...this.config, ...next };

    if (next.fov) {
      const aspect = this.container.clientWidth / Math.max(this.container.clientHeight, 1);
      this.camera.fov = this.verticalFovFromHorizontal(this.config.fov, aspect);
      this.camera.updateProjectionMatrix();
    }

    if (modeChanged || durationChanged) {
      this.resetSession();
    }
  }

  public startOrResume(): void {
    if (this.state === 'finished') {
      this.resetSession();
    }
    this.state = 'playing';
    this.requestPointerLock();
    this.emitHud();
  }

  public resetSession(): void {
    this.state = 'idle';
    this.score = 0;
    this.timeLeft = this.config.durationSec;
    this.hits = 0;
    this.shots = 0;
    this.reactionTimes = [];
    this.yaw = 0;
    this.pitch = 0;
    this.camera.rotation.set(0, 0, 0);
    this.trackingTime = 0;
    this.trackingSampleAccum = 0;
    this.clearTargets();
    this.spawnInitialTargets();
    this.emitHud();
  }

  public requestPointerLock(): void {
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      try {
        canvas.requestPointerLock();
      } catch {
        // Ignore if browser rejects outside user gesture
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
  }

  private getGridPositions(): THREE.Vector3[] {
    const positions: THREE.Vector3[] = [];
    const cols = 4;
    const rows = 3;
    const isMicro = this.config.mode === 'micro';
    const spacingX = isMicro ? 1.55 : 2.55;
    const spacingY = isMicro ? 1.2 : 1.95;
    const z = isMicro ? -15.5 : -12;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - (cols - 1) / 2) * spacingX;
        const y = 2.0 + r * spacingY;
        positions.push(new THREE.Vector3(x, y, z));
      }
    }
    return positions;
  }

  private spawnInitialTargets(): void {
    this.clearTargets();

    if (this.config.mode === 'tracking') {
      const mesh = new THREE.Mesh(this.targetGeometryTrack, this.targetMaterial);
      mesh.position.set(0, 2.8, -11.5);
      this.scene.add(mesh);
      this.trackingTarget = mesh;
      return;
    }

    const used = new Set<number>();
    for (let i = 0; i < 3; i++) {
      this.spawnGridTarget(used);
    }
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
      this.config.mode === 'micro' ? this.targetGeometryMicro : this.targetGeometryGrid;
    const mesh = new THREE.Mesh(geom, this.targetMaterial);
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

  private handlePointerMove = (e: MouseEvent): void => {
    if (!this.isLocked || this.state !== 'playing') return;

    // Guard against browser pointer lock jump spikes
    if (Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) return;

    const radPerCount = this.config.degreesPerCount * DEG_TO_RAD;
    this.yaw -= e.movementX * radPerCount;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - e.movementY * radPerCount,
      -MAX_PITCH,
      MAX_PITCH
    );

    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0) return;

    if (!this.isLocked) {
      if (this.state === 'idle' || this.state === 'paused') {
        this.startOrResume();
      }
      return;
    }

    if (this.state !== 'playing' || this.config.mode === 'tracking') return;

    this.shots += 1;
    this.raycaster.setFromCamera(this.centerNdc, this.camera);
    const meshes = this.targets.map((t) => t.mesh);
    const intersects = this.raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
      const hitMesh = intersects[0].object as THREE.Mesh;
      const idx = this.targets.findIndex((t) => t.mesh === hitMesh);
      if (idx !== -1) {
        const hitTarget = this.targets[idx];
        const reaction = Math.min(performance.now() - hitTarget.spawnedAt, 3000);
        this.reactionTimes.push(reaction);
        this.hits += 1;
        this.hitFlashId += 1;

        const speedBonus = Math.max(0, Math.round((800 - reaction) * 0.6));
        const modeMultiplier = this.config.mode === 'micro' ? 1.25 : 1;
        this.score += Math.round((650 + speedBonus) * modeMultiplier);

        this.spawnBurst(hitTarget.mesh.position);
        soundEngine.playHit();

        const exclude = new Set(this.targets.map((t) => t.gridIndex));
        this.scene.remove(hitTarget.mesh);
        this.targets.splice(idx, 1);
        this.spawnGridTarget(exclude);
      }
    } else {
      this.score = Math.max(0, this.score - 120);
      soundEngine.playMiss();
    }

    this.emitHud();
  };

  private handlePointerLockChange = (): void => {
    this.isLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.isLocked && this.state === 'playing') {
      this.state = 'paused';
    }
    this.emitHud();
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.fov = this.verticalFovFromHorizontal(this.config.fov, width / height);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private bindEvents(): void {
    document.addEventListener('mousemove', this.handlePointerMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('fullscreenchange', this.handleResize);
    this.renderer.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('resize', this.handleResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private emitHud(): void {
    const accuracy =
      this.shots > 0 ? Math.round((this.hits / this.shots) * 1000) / 10 : 100;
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
      timeLeft: Math.max(0, Math.round(this.timeLeft * 10) / 10),
      hits: this.hits,
      shots: this.shots,
      accuracy,
      avgReactionMs,
      isLocked: this.isLocked,
      hitFlashId: this.hitFlashId
    });
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    // Update hit particles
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

    if (this.state === 'playing' && this.isLocked) {
      this.timeLeft -= dt;

      if (this.config.mode === 'tracking' && this.trackingTarget) {
        this.trackingTime += dt;
        const x = Math.sin(this.trackingTime * 1.45) * 4.4 + Math.cos(this.trackingTime * 0.7) * 1.2;
        const y = 3.0 + Math.sin(this.trackingTime * 2.1) * 1.25;
        const z = -11.5 + Math.cos(this.trackingTime * 0.9) * 1.6;
        this.trackingTarget.position.set(x, y, z);

        this.trackingSampleAccum += dt;
        if (this.trackingSampleAccum >= 0.08) {
          this.trackingSampleAccum = 0;
          this.shots += 1;
          this.raycaster.setFromCamera(this.centerNdc, this.camera);
          const hit = this.raycaster.intersectObject(this.trackingTarget, false).length > 0;
          if (hit) {
            this.hits += 1;
            this.score += 220;
            this.hitFlashId += 1;
            this.trackingTarget.material = this.trackingActiveMaterial;
            soundEngine.playTrackTick();
          } else {
            this.trackingTarget.material = this.targetMaterial;
          }
        }
      }

      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.state = 'finished';
        soundEngine.playFinish();
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock();
        }
      }

      this.emitHud();
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    document.removeEventListener('mousemove', this.handlePointerMove);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('fullscreenchange', this.handleResize);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }

    this.targetGeometryGrid.dispose();
    this.targetGeometryMicro.dispose();
    this.targetGeometryTrack.dispose();
    this.particleGeometry.dispose();
    this.targetMaterial.dispose();
    this.trackingActiveMaterial.dispose();
    this.particleMaterial.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
