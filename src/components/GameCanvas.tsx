import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { DriftAudioEngine } from '../game/audio';
import { buildVehicleMesh, type BuiltCarRig } from '../game/carBuilder';
import { createSkyEquirectTexture, createSmokePuffTexture, createStudioEnvTexture } from '../game/carTextures';
import { applyEnvironmentMood, buildMapWorld, getMapMeta, getUzbekRegionAt, type BuiltWorld } from '../game/maps';
import type { MultiplayerClient } from '../game/multiplayerClient';
import type { CarTuningConfig, NetCarTransform, NetPlayerInfo } from '../game/multiplayerTypes';
import { createInitialPhysicsState, stepVehiclePhysics, type VehicleInput, type VehiclePhysicsState } from '../game/physics';
import { createShowroomFloorTexture } from '../game/textures';
import { computePerformanceStats, getVehicleById } from '../game/vehicles';
import { useGameStore, type CameraModeId, type GraphicsPresetId, type ScreenId } from '../store/gameStore';

export interface MobileInputState {
  steer: number; // -1..1
  throttle: number; // 0..1
  brake: number; // 0..1
  handbrake: boolean;
}

export interface GameCanvasHandle {
  resetCar: () => void;
  revPulse: () => void;
  shiftGear: (dir: 1 | -1) => void;
  triggerIgnition: () => void;
}

interface GameCanvasProps {
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  mpClientRef: React.MutableRefObject<MultiplayerClient | null>;
  remoteStatesRef: React.MutableRefObject<Map<string, { transform: NetCarTransform; score: number }>>;
  engineHandleRef: React.MutableRefObject<GameCanvasHandle | null>;
  audioRef: React.MutableRefObject<DriftAudioEngine | null>;
}

const isSoftwareGl = (() => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
})();

function makeNameSprite(name: string, color: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(7,9,13,0.78)';
  ctx.fillRect(16, 12, 224, 40);
  ctx.strokeStyle = color || '#1D8CF8';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 12, 224, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 14), 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.7, 1);
  return sprite;
}

function getGraphicsPixelRatio(preset: GraphicsPresetId): number {
  if (isSoftwareGl) return 1;
  const dpr = window.devicePixelRatio || 1;
  if (preset === 'low') return 1;
  if (preset === 'medium') return Math.min(dpr, 1.35);
  if (preset === 'high') return Math.min(dpr, 1.75);
  return Math.min(dpr, 2.0);
}

const GARAGE_PRESETS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  orbit: { pos: [4.35, 1.38, -4.25], target: [0, 0.72, 0] },
  front: { pos: [0, 1.12, -5.25], target: [0, 0.68, -0.3] },
  side: { pos: [6.0, 1.28, 0.05], target: [0, 0.72, 0] },
  rear: { pos: [0, 1.28, 5.45], target: [0, 0.72, 0.15] },
  interior: { pos: [-0.36, 1.16, 0.18], target: [-0.35, 0.90, -1.25] },
  wheels: { pos: [2.65, 0.62, -1.95], target: [0.85, 0.34, -1.35] },
};

// Reusable scratch vectors to eliminate GC churn inside render loop
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();

export function GameCanvas({
  mobileInputRef,
  mpClientRef,
  remoteStatesRef,
  engineHandleRef,
  audioRef,
}: GameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(getGraphicsPixelRatio(useGameStore.getState().graphics));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161b24);
    scene.fog = new THREE.FogExp2(0x161b24, 0.015);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const studioEqTex = createStudioEnvTexture();
    const studioEnvTarget = pmrem.fromEquirectangular(studioEqTex);
    scene.environment = studioEnvTarget.texture;
    let activeSkyTex: THREE.CanvasTexture | null = null;
    let activeSkyEnvTarget: THREE.WebGLRenderTarget | null = null;
    let lastSkyKey = '';
    let lastMoodKey = '';

    const updateSkyAndEnv = (isPlay: boolean, tod: 'day' | 'sunrise' | 'sunset' | 'night', wth: 'clear' | 'rain') => {
      if (!isPlay) {
        scene.environment = studioEnvTarget.texture;
        scene.background = new THREE.Color(0x1a202c);
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.setHex(0x1a202c);
          scene.fog.density = 0.014;
        } else {
          scene.fog = new THREE.FogExp2(0x1a202c, 0.014);
        }
        lastSkyKey = '';
        lastMoodKey = '';
        return;
      }
      const key = `${tod}:${wth}`;
      if (key === lastSkyKey) {
        if (activeSkyTex && scene.background !== activeSkyTex) {
          scene.background = activeSkyTex;
        }
        return;
      }
      lastSkyKey = key;
      activeSkyTex?.dispose();
      activeSkyEnvTarget?.dispose();
      activeSkyTex = createSkyEquirectTexture(tod, wth);
      activeSkyEnvTarget = pmrem.fromEquirectangular(activeSkyTex);
      scene.background = activeSkyTex;
      scene.environment = activeSkyEnvTarget.texture;
    };

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      2600
    );
    camera.position.set(4.35, 1.38, -4.25);

    // Subtle crisp post-processing bloom on hardware GPUs (zero harsh hazy glow!)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight),
        0.14,
        0.30,
        0.98
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.4;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 0.72, 0);

    let cameraTransitionActive = false;
    let targetCamPos = new THREE.Vector3(4.35, 1.38, -4.25);
    let targetLookAt = new THREE.Vector3(0, 0.72, 0);
    controls.addEventListener('start', () => {
      cameraTransitionActive = false;
    });

    // Lighting rig (initialized bright & high-contrast for the showroom hero shot on frame 1!)
    const hemiLight = new THREE.HemisphereLight(0xe8f2ff, 0x4b5568, 1.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 3.6);
    keyLight.position.set(14, 24, -14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 160;
    keyLight.shadow.camera.left = -45;
    keyLight.shadow.camera.right = 45;
    keyLight.shadow.camera.top = 45;
    keyLight.shadow.camera.bottom = -45;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);
    scene.add(keyLight.target);

    const rimLight = new THREE.DirectionalLight(0x60b4ff, 1.75);
    rimLight.position.set(-14, 10, 14);
    scene.add(rimLight);

    // Showroom studio softbox lights (skipped on software WebGL for speed)
    const showroomLights: THREE.Object3D[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const strip1 = new THREE.RectAreaLight(0xffffff, 4.5, 9, 1.4);
      strip1.position.set(0, 4.8, 0);
      strip1.lookAt(0, 0, 0);
      const strip2 = new THREE.RectAreaLight(0x52a8ff, 3.2, 7, 0.8);
      strip2.position.set(-4.5, 2.8, -2);
      strip2.lookAt(0, 0.7, 0);
      scene.add(strip1, strip2);
      showroomLights.push(strip1, strip2);
    }

    // --- PRO SHOWROOM STUDIO (Bright commercial configurator contrast so glossy black Malibu 2 XL gleams!) ---
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const showroomGroup = new THREE.Group();
    const floorTex = createShowroomFloorTexture(maxAniso);
    const floorGeo = new THREE.PlaneGeometry(54, 54);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0x5c6778,
      roughness: 0.16,
      metalness: 0.38,
      envMapIntensity: 1.55,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    showroomGroup.add(floor);

    // Subtle electric-blue turntable ring
    const ringGeo = new THREE.RingGeometry(3.45, 3.53, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.012;
    showroomGroup.add(ring);

    // Polished slate pedestal turntable
    const daisGeo = new THREE.CylinderGeometry(3.45, 3.65, 0.08, 64);
    const daisMat = new THREE.MeshStandardMaterial({ color: 0x343f52, roughness: 0.16, metalness: 0.45 });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.position.y = -0.04;
    dais.receiveShadow = true;
    showroomGroup.add(dais);

    // Overhead glowing LED light frame bars (creates razor-sharp commercial reflection streaks!)
    const ohGeo = new THREE.BoxGeometry(7.6, 0.06, 1.9);
    const ohMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const ohBar = new THREE.Mesh(ohGeo, ohMat);
    ohBar.position.set(0, 4.6, 0);
    showroomGroup.add(ohBar);
    const ohSideGeo = new THREE.BoxGeometry(0.16, 0.06, 6.6);
    const ohL = new THREE.Mesh(ohSideGeo, ohMat);
    ohL.position.set(-3.4, 4.0, 0);
    const ohR = new THREE.Mesh(ohSideGeo, ohMat);
    ohR.position.set(3.4, 4.0, 0);
    showroomGroup.add(ohL, ohR);

    // Bright studio slate cyclorama backdrop wall so black bodywork silhouette reads razor-sharp!
    const wallGeo = new THREE.CylinderGeometry(20, 20, 18, 48, 1, true);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x455268,
      roughness: 0.65,
      metalness: 0.08,
      side: THREE.BackSide,
    });
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.y = 9;
    showroomGroup.add(wall);
    scene.add(showroomGroup);

    // --- MASSIVE VOLUMETRIC REAR-TIRE DRIFT SMOKE + SKID MARKS + RAIN ---
    const smokeTex = createSmokePuffTexture();
    const SMOKE_COUNT = isSoftwareGl ? 110 : 300;
    const smokePool: Array<{
      sprite: THREE.Sprite;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
      startScale: number;
      endScale: number;
    }> = [];
    const smokeGroup = new THREE.Group();
    scene.add(smokeGroup);
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xf1f5f9,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      smokeGroup.add(sprite);
      smokePool.push({ sprite, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, startScale: 0.8, endScale: 4.5 });
    }
    let smokeCursor = 0;

    const spawnSmoke = (x: number, y: number, z: number, intensity: number) => {
      const p = smokePool[smokeCursor];
      smokeCursor = (smokeCursor + 1) % SMOKE_COUNT;
      p.sprite.position.set(x + (Math.random() - 0.5) * 0.42, y + Math.random() * 0.15, z + (Math.random() - 0.5) * 0.42);
      p.startScale = 0.75 + Math.random() * 0.45;
      p.endScale = 3.2 + intensity * 2.2 + Math.random() * 1.4;
      p.sprite.scale.setScalar(p.startScale);
      p.vx = (Math.random() - 0.5) * 2.4;
      p.vy = 0.95 + Math.random() * 1.45;
      p.vz = (Math.random() - 0.5) * 2.4;
      p.maxLife = 1.05 + Math.random() * 0.85;
      p.life = p.maxLife;
      (p.sprite.material as THREE.SpriteMaterial).opacity = Math.min(0.82, 0.48 + intensity * 0.34);
      p.sprite.visible = true;
    };

    // High-density dual rubber skid mark ring buffer
    const SKID_MAX = isSoftwareGl ? 320 : 1100;
    const skidGeo = new THREE.PlaneGeometry(0.32, 0.95);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({
      color: 0x07080a,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const skidInst = new THREE.InstancedMesh(skidGeo, skidMat, SKID_MAX);
    skidInst.frustumCulled = false;
    const skidDummy = new THREE.Object3D();
    skidDummy.scale.set(0, 0, 0);
    skidDummy.updateMatrix();
    for (let i = 0; i < SKID_MAX; i++) skidInst.setMatrixAt(i, skidDummy.matrix);
    scene.add(skidInst);
    let skidCursor = 0;
    const stampSkid = (x: number, z: number, yaw: number) => {
      skidDummy.position.set(x, 0.036, z);
      skidDummy.rotation.set(0, yaw, 0);
      skidDummy.scale.set(1, 1, 1);
      skidDummy.updateMatrix();
      skidInst.setMatrixAt(skidCursor, skidDummy.matrix);
      skidInst.instanceMatrix.needsUpdate = true;
      skidCursor = (skidCursor + 1) % SKID_MAX;
    };

    // Rain particle lines
    const RAIN_COUNT = isSoftwareGl ? 240 : 650;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 68;
      const ry = Math.random() * 28;
      const rz = (Math.random() - 0.5) * 68;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx;
      rainPositions[i * 6 + 4] = ry - 1.1;
      rainPositions[i * 6 + 5] = rz;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({ color: 0x99ccff, transparent: true, opacity: 0.38 });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    scene.add(rainLines);

    // --- ACTIVE PLAYER CAR, WORLD, REMOTE PLAYERS ---
    let playerCarRig: BuiltCarRig | null = null;
    let builtCarKey = '';
    let activeWorld: BuiltWorld | null = null;
    let builtWorldKey = '';
    let physics: VehiclePhysicsState = createInitialPhysicsState(0, 0, 0);
    let doorAnim = 0;
    let revPulseAmt = 0;

    // Mode mission trackers
    let modeTimer = 0;
    let modeCompleted = false;
    let dragStartTime = 0;
    let dragStarted = false;
    let dragElapsed = 0;
    let dragLightStage = 0;
    let checkpointIdx = 0;
    let lapCount = 1;
    let parkingHoldTimer = 0;
    let currentMarkerMesh: THREE.Object3D | null = null;

    // Remote multiplayer cars
    const remoteCarMap = new Map<
      string,
      { rig: BuiltCarRig; sprite: THREE.Sprite; key: string; curX: number; curZ: number; curYaw: number }
    >();

    // Keyboard inputs
    const keys = new Set<string>();
    let shiftUpQueued = false;
    let shiftDownQueued = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      keys.add(code);
      const st = useGameStore.getState();
      if (st.screen === 'playing') {
        if (code === 'KeyC') st.cycleCameraMode();
        if (code === 'KeyL') st.setHeadlightsOn(!st.headlightsOn);
        if (code === 'KeyR') engineHandleRef.current?.resetCar();
        if (code === 'KeyE') shiftUpQueued = true;
        if (code === 'KeyQ') shiftDownQueued = true;
        if (code === 'Escape') st.setPaused(!st.paused);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Optional mobile gyroscope steering
    let gyroSteer = 0;
    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      if (!useGameStore.getState().gyroEnabled) {
        gyroSteer = 0;
        return;
      }
      const gamma = ev.gamma ?? 0;
      gyroSteer = Math.max(-1, Math.min(1, gamma / 24));
    };
    window.addEventListener('deviceorientation', onDeviceOrientation);

    const clearMarkers = () => {
      if (activeWorld && currentMarkerMesh) {
        activeWorld.markerGroup.remove(currentMarkerMesh);
        currentMarkerMesh = null;
      }
    };

    const rebuildPlayerCar = (carId: string, tuning: CarTuningConfig, forcePlayPos: boolean) => {
      const key = `${carId}:${JSON.stringify(tuning)}`;
      if (key === builtCarKey && playerCarRig) return;
      builtCarKey = key;

      if (playerCarRig) {
        scene.remove(playerCarRig.root);
        playerCarRig.dispose();
        playerCarRig = null;
      }
      const spec = getVehicleById(carId);
      playerCarRig = buildVehicleMesh(spec, tuning, false);
      if (forcePlayPos) {
        playerCarRig.root.position.set(physics.x, physics.y, physics.z);
        playerCarRig.root.rotation.y = physics.yaw;
      }
      scene.add(playerCarRig.root);
      audioRef.current?.setProfile(spec.soundProfile);
    };

    const resetCarToModeSpawn = () => {
      const st = useGameStore.getState();
      const meta = getMapMeta(st.selectedMapId);
      let sx = meta.spawn.x;
      let sz = meta.spawn.z;
      let syaw = meta.spawn.yaw;
      if (st.selectedMode === 'drag') {
        sx = meta.dragStart.x;
        sz = meta.dragStart.z;
        syaw = meta.dragStart.yaw;
        dragStartTime = performance.now();
        dragStarted = false;
        dragElapsed = 0;
        dragLightStage = 1;
      } else {
        dragLightStage = 0;
      }
      physics = createInitialPhysicsState(sx, sz, syaw);
      modeTimer = st.selectedMode === 'battle' ? 90 : 0;
      modeCompleted = false;
      checkpointIdx = 0;
      lapCount = 1;
      parkingHoldTimer = 0;
      for (let i = 0; i < SKID_MAX; i++) {
        skidDummy.scale.set(0, 0, 0);
        skidDummy.updateMatrix();
        skidInst.setMatrixAt(i, skidDummy.matrix);
      }
      skidInst.instanceMatrix.needsUpdate = true;
      updateModeMarker();
    };

    const updateModeMarker = () => {
      clearMarkers();
      if (!activeWorld) return;
      const st = useGameStore.getState();
      const meta = activeWorld.meta;

      if (st.selectedMode === 'parking') {
        const bayGeo = new THREE.BoxGeometry(3.2, 0.08, 6.0);
        const bayMat = new THREE.MeshBasicMaterial({
          color: 0x1d8cf8,
          transparent: true,
          opacity: 0.42,
          wireframe: false,
        });
        const edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 0.6, 6.0));
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
        const g = new THREE.Group();
        g.add(new THREE.Mesh(bayGeo, bayMat));
        const ed = new THREE.LineSegments(edgeGeo, edgeMat);
        ed.position.y = 0.3;
        g.add(ed);
        g.position.set(meta.parkingBay.x, 0.08, meta.parkingBay.z);
        g.rotation.y = meta.parkingBay.yaw;
        activeWorld.markerGroup.add(g);
        currentMarkerMesh = g;
      } else if (st.selectedMode === 'time-attack' || st.selectedMode === 'career') {
        const cp = meta.checkpoints[checkpointIdx % meta.checkpoints.length];
        if (cp) {
          const ringGeo = new THREE.TorusGeometry(4.2, 0.32, 10, 32);
          ringGeo.rotateX(Math.PI / 2);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0x1d8cf8 });
          const mesh = new THREE.Mesh(ringGeo, ringMat);
          mesh.position.set(cp.x, 0.6, cp.z);
          activeWorld.markerGroup.add(mesh);
          currentMarkerMesh = mesh;
        }
      } else if (st.selectedMode === 'drag') {
        const lineGeo = new THREE.PlaneGeometry(24, 1.4);
        lineGeo.rotateX(-Math.PI / 2);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
        const g = new THREE.Group();
        const startLine = new THREE.Mesh(lineGeo, lineMat);
        startLine.position.set(meta.dragStart.x, 0.06, meta.dragStart.z - 2);
        const finishLine = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        finishLine.position.set(meta.dragStart.x, 0.06, meta.dragStart.finishZ);
        g.add(startLine, finishLine);
        activeWorld.markerGroup.add(g);
        currentMarkerMesh = g;
      }
    };

    const rebuildWorld = (mapId: string, weather: 'clear' | 'rain') => {
      const key = `${mapId}:${weather}`;
      if (key === builtWorldKey && activeWorld) return;
      builtWorldKey = key;
      if (activeWorld) {
        scene.remove(activeWorld.group);
        activeWorld.dispose();
        activeWorld = null;
      }
      activeWorld = buildMapWorld(mapId as typeof activeWorld extends null ? never : BuiltWorld['meta']['id'], weather, maxAniso);
      scene.add(activeWorld.group);
      resetCarToModeSpawn();
    };

    // Imperative handle exposed to React UI
    engineHandleRef.current = {
      resetCar: () => resetCarToModeSpawn(),
      revPulse: () => {
        revPulseAmt = 1.0;
        const spec = getVehicleById(useGameStore.getState().selectedCarId);
        audioRef.current?.startEngine(spec.soundProfile);
        audioRef.current?.playBlowOff();
      },
      shiftGear: (dir) => {
        if (dir === 1) shiftUpQueued = true;
        else shiftDownQueued = true;
      },
      triggerIgnition: () => {
        const spec = getVehicleById(useGameStore.getState().selectedCarId);
        audioRef.current?.playIgnition();
        audioRef.current?.startEngine(spec.soundProfile);
      },
    };

    // Sync remote multiplayer cars helper
    const syncRemotePlayers = (players: NetPlayerInfo[], selfId: string | null, isPlaying: boolean, dt: number) => {
      const activeIds = new Set<string>();
      if (isPlaying) {
        for (const p of players) {
          if (p.id === selfId) continue;
          activeIds.add(p.id);
          const key = `${p.carId}:${p.tuning?.paintColor ?? ''}:${p.tuning?.spoiler ?? ''}:${p.tuning?.rimDesign ?? ''}`;
          let entry = remoteCarMap.get(p.id);
          if (!entry || entry.key !== key) {
            if (entry) {
              scene.remove(entry.rig.root);
              scene.remove(entry.sprite);
              entry.rig.dispose();
            }
            const spec = getVehicleById(p.carId);
            const rig = buildVehicleMesh(spec, p.tuning, true);
            const sprite = makeNameSprite(p.name, p.avatarColor);
            scene.add(rig.root);
            scene.add(sprite);
            entry = {
              rig,
              sprite,
              key,
              curX: p.transform.x,
              curZ: p.transform.z,
              curYaw: p.transform.yaw,
            };
            remoteCarMap.set(p.id, entry);
          }

          const latest = remoteStatesRef.current.get(p.id)?.transform ?? p.transform;
          const lerpAlpha = 1 - Math.exp(-12 * dt);
          entry.curX += (latest.x - entry.curX) * lerpAlpha;
          entry.curZ += (latest.z - entry.curZ) * lerpAlpha;
          let dyaw = latest.yaw - entry.curYaw;
          while (dyaw > Math.PI) dyaw -= Math.PI * 2;
          while (dyaw < -Math.PI) dyaw += Math.PI * 2;
          entry.curYaw += dyaw * lerpAlpha;

          entry.rig.root.position.set(entry.curX, latest.y, entry.curZ);
          entry.rig.root.rotation.y = entry.curYaw;
          entry.rig.applyHeadlights(latest.headlightsOn);
          entry.rig.applyBraking(latest.brakeOn || latest.handbrakeOn);
          entry.sprite.position.set(entry.curX, 2.35, entry.curZ);
          for (const w of entry.rig.wheels) {
            if (w.isFront) w.pivot.rotation.y = latest.steerAngle;
            w.spin.rotation.x = -latest.wheelSpin;
          }
          if (latest.drifting && Math.random() < 0.35) {
            spawnSmoke(entry.curX, 0.25, entry.curZ, 0.7);
          }
        }
      }
      for (const [id, entry] of remoteCarMap.entries()) {
        if (!activeIds.has(id)) {
          scene.remove(entry.rig.root);
          scene.remove(entry.sprite);
          entry.rig.dispose();
          remoteCarMap.delete(id);
        }
      }
    };

    // WebGL context lost safety
    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      bloomPass?.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    // State tracking across frames
    let prevScreen: ScreenId = useGameStore.getState().screen;
    let prevGaragePreset = useGameStore.getState().garageCameraPreset;
    let prevGraphics = useGameStore.getState().graphics;
    let lastHudPush = 0;
    let lastNetSend = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;
    let currentFps = 60;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      fpsAccum += dt;
      fpsFrames += 1;
      if (fpsAccum >= 0.45) {
        currentFps = Math.round(fpsFrames / fpsAccum);
        fpsAccum = 0;
        fpsFrames = 0;
      }

      const st = useGameStore.getState();
      const isPlaying = st.screen === 'playing';
      const spec = getVehicleById(st.selectedCarId);
      const tuning = st.getCurrentTuning();
      const stats = computePerformanceStats(spec, tuning);

      // Dynamic graphics quality update
      if (st.graphics !== prevGraphics) {
        prevGraphics = st.graphics;
        renderer.setPixelRatio(getGraphicsPixelRatio(st.graphics));
        renderer.shadowMap.enabled = !isSoftwareGl && st.graphics !== 'low';
      }

      // Rebuild player car when model or tuning changes
      rebuildPlayerCar(spec.id, tuning, isPlaying);

      // Audio configuration sync
      audioRef.current?.setConfig(st.soundEnabled, st.soundVolume);

      // Switch Showroom vs Driving World cleanly
      if (isPlaying !== (prevScreen === 'playing')) {
        if (isPlaying) {
          showroomGroup.visible = false;
          for (const sl of showroomLights) sl.visible = false;
          controls.enabled = false;
          rebuildWorld(st.selectedMapId, st.weather);
          if (activeWorld) activeWorld.group.visible = true;
          updateSkyAndEnv(true, st.timeOfDay, st.weather);
          resetCarToModeSpawn();
          audioRef.current?.startEngine(spec.soundProfile);
          camera.fov = 62;
          camera.updateProjectionMatrix();
        } else {
          showroomGroup.visible = true;
          for (const sl of showroomLights) sl.visible = true;
          if (activeWorld) activeWorld.group.visible = false;
          rainLines.visible = false;
          controls.enabled = true;
          audioRef.current?.silence();
          updateSkyAndEnv(false, st.timeOfDay, st.weather);
          keyLight.color.setHex(0xffffff);
          keyLight.intensity = 3.6;
          keyLight.position.set(14, 24, -14);
          keyLight.target.position.set(0, 0, 0);
          hemiLight.color.setHex(0xe8f2ff);
          hemiLight.groundColor.setHex(0x4b5568);
          hemiLight.intensity = 1.65;
          camera.fov = 45;
          camera.updateProjectionMatrix();
          if (playerCarRig) {
            playerCarRig.root.position.set(0, 0, 0);
            playerCarRig.root.rotation.set(0, 0, 0);
            playerCarRig.bodyGroup.rotation.set(0, 0, 0);
          }
          const preset = GARAGE_PRESETS.orbit;
          targetCamPos.set(...preset.pos);
          targetLookAt.set(...preset.target);
          cameraTransitionActive = true;
        }
        prevScreen = st.screen;
      }

      // Garage camera preset transitions
      if (!isPlaying && st.garageCameraPreset !== prevGaragePreset) {
        prevGaragePreset = st.garageCameraPreset;
        const p = GARAGE_PRESETS[st.garageCameraPreset] ?? GARAGE_PRESETS.orbit;
        targetCamPos.set(...p.pos);
        targetLookAt.set(...p.target);
        cameraTransitionActive = true;
      }

      if (!isPlaying) {
        // --- SHOWROOM / GARAGE / TUNING MODE ---
        if (playerCarRig) {
          // Smooth showroom turntable rotation on Main Menu
          if (st.screen === 'menu') {
            playerCarRig.root.rotation.y += dt * 0.22;
          } else {
            playerCarRig.root.rotation.y = THREE.MathUtils.damp(playerCarRig.root.rotation.y, 0.42, 3.2, dt);
          }
          playerCarRig.applyHeadlights(st.headlightsOn);
          playerCarRig.applyBraking(false);

          // Articulated doors animation
          const targetDoor = st.doorsOpen ? 1 : 0;
          doorAnim = THREE.MathUtils.damp(doorAnim, targetDoor, 5.5, dt);
          playerCarRig.applyDoors(doorAnim);

          // Engine rev vibration + sound in garage
          if (st.engineRunning || revPulseAmt > 0.02) {
            revPulseAmt = Math.max(0, revPulseAmt - dt * 1.4);
            const rumble = (0.002 + revPulseAmt * 0.005) * Math.sin(now * 0.06);
            playerCarRig.bodyGroup.position.y = rumble;
            audioRef.current?.update(920 + revPulseAmt * 4600, revPulseAmt, 0, stats.hasTurbo);
          } else {
            playerCarRig.bodyGroup.position.y = 0;
          }
        }

        if (cameraTransitionActive) {
          camera.position.lerp(targetCamPos, 1 - Math.exp(-5.5 * dt));
          controls.target.lerp(targetLookAt, 1 - Math.exp(-5.5 * dt));
          if (camera.position.distanceTo(targetCamPos) < 0.05) {
            cameraTransitionActive = false;
          }
        }
        controls.update();
        syncRemotePlayers([], null, false, dt);
      } else {
        // --- ACTIVE 3D DRIVING & DRIFTING WORLD ---
        rebuildWorld(st.selectedMapId, st.weather);
        if (activeWorld) {
          activeWorld.group.visible = true;
          const moodKey = `${st.timeOfDay}:${st.weather}`;
          if (moodKey !== lastMoodKey) {
            lastMoodKey = moodKey;
            applyEnvironmentMood(scene, keyLight, hemiLight, st.timeOfDay, st.weather, true);
            renderer.toneMappingExposure = st.timeOfDay === 'night' ? 1.06 : 1.14;
          }
          updateSkyAndEnv(true, st.timeOfDay, st.weather);
          const lampsOn = st.timeOfDay === 'night' || st.timeOfDay === 'sunset';
          for (const lamp of activeWorld.lampLights) {
            (lamp.material as THREE.MeshStandardMaterial).emissiveIntensity = lampsOn ? 2.6 : 0.2;
          }
        }

        // Gather merged desktop + mobile multi-touch input
        const kbThrottle = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
        const kbBrake = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
        const kbSteer = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
        const kbHandbrake = keys.has('Space');
        const mIn = mobileInputRef.current;

        let dragLocked = false;
        if (st.selectedMode === 'drag') {
          const sinceStart = (now - dragStartTime) / 1000;
          if (sinceStart < 1.2) {
            dragLightStage = 1;
            dragLocked = true;
          } else if (sinceStart < 2.4) {
            dragLightStage = 2;
            dragLocked = true;
          } else {
            dragLightStage = 3;
            if (!dragStarted && (kbThrottle > 0 || mIn.throttle > 0)) {
              dragStarted = true;
            }
            if (dragStarted && !modeCompleted) {
              dragElapsed += dt;
            }
          }
        }

        const input: VehicleInput = {
          throttle: dragLocked ? 0 : Math.max(kbThrottle, mIn.throttle),
          brake: Math.max(kbBrake, mIn.brake),
          steer: Math.max(-1, Math.min(1, kbSteer + mIn.steer + gyroSteer)),
          handbrake: kbHandbrake || mIn.handbrake,
          shiftUp: shiftUpQueued,
          shiftDown: shiftDownQueued,
        };
        shiftUpQueued = false;
        shiftDownQueued = false;

        if (!st.paused && activeWorld) {
          stepVehiclePhysics(
            physics,
            input,
            spec,
            tuning,
            activeWorld.colliders,
            activeWorld.clippingZones,
            st.weather === 'rain',
            st.manualGearbox,
            dt,
            (banked, combo) => {
              st.awardDriftReward(banked, combo);
              // Submit score to real backend leaderboard
              if (banked >= 500) {
                void fetch('/api/leaderboards', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    playerName: st.profile.name,
                    carId: st.selectedCarId,
                    mapId: st.selectedMapId,
                    mode: st.selectedMode,
                    score: banked,
                    bestCombo: combo,
                  }),
                }).catch(() => {});
              }
            },
            (intensity) => audioRef.current?.playCollision(intensity)
          );

          // Mode-specific gameplay loops
          const meta = activeWorld.meta;
          if (st.selectedMode === 'battle') {
            modeTimer = Math.max(0, modeTimer - dt);
            if (modeTimer <= 0 && !modeCompleted) {
              modeCompleted = true;
              st.awardDriftReward(Math.max(400, Math.round(physics.totalDriftScore * 0.25)), 2);
            }
          } else if (st.selectedMode === 'parking') {
            const dBay = Math.hypot(physics.x - meta.parkingBay.x, physics.z - meta.parkingBay.z);
            if (dBay < 2.2 && Math.abs(physics.speedKmh) < 3.5) {
              parkingHoldTimer += dt;
              if (parkingHoldTimer >= 1.4 && !modeCompleted) {
                modeCompleted = true;
                st.awardDriftReward(1200, 2);
              }
            } else {
              parkingHoldTimer = 0;
            }
          } else if (st.selectedMode === 'time-attack' || st.selectedMode === 'career') {
            modeTimer += dt;
            const cp = meta.checkpoints[checkpointIdx % meta.checkpoints.length];
            if (cp && Math.hypot(physics.x - cp.x, physics.z - cp.z) < 6.5) {
              checkpointIdx += 1;
              if (checkpointIdx >= meta.checkpoints.length) {
                lapCount += 1;
                checkpointIdx = 0;
                if (st.selectedMode === 'career' && !modeCompleted) {
                  modeCompleted = true;
                  st.awardDriftReward(2200, 3);
                }
              }
              updateModeMarker();
            }
          } else if (st.selectedMode === 'drag') {
            if (!modeCompleted && dragStarted && physics.z <= meta.dragStart.finishZ) {
              modeCompleted = true;
              st.awardDriftReward(1800, 2);
            }
          }
        }

        // Update player 3D car rig transform
        if (playerCarRig) {
          playerCarRig.root.position.set(physics.x, physics.y, physics.z);
          playerCarRig.root.rotation.y = physics.yaw;
          playerCarRig.bodyGroup.rotation.x = physics.pitch;
          playerCarRig.bodyGroup.rotation.z = physics.roll;
          playerCarRig.applyHeadlights(st.headlightsOn);
          playerCarRig.applyBraking(input.brake > 0.1 || input.handbrake);
          playerCarRig.applyDoors(0);
          playerCarRig.applyDamage(physics.damagePct / 100);

          for (const w of playerCarRig.wheels) {
            if (w.isFront) w.pivot.rotation.y = physics.steerAngle;
            w.spin.rotation.x = -physics.wheelSpin;
          }

          // Emit MASSIVE billowing tire smoke plumes & crisp skid ribbons directly from BOTH rear tires!
          if (physics.driftIntensity > 0.08) {
            const cos = Math.cos(physics.yaw);
            const sin = Math.sin(physics.yaw);
            const puffsPerWheel = isSoftwareGl ? 2 : Math.max(2, Math.ceil(physics.driftIntensity * 4));
            for (const w of playerCarRig.wheels) {
              if (!w.isFront) {
                const wx = physics.x + w.basePos.x * cos + w.basePos.z * sin;
                const wz = physics.z - w.basePos.x * sin + w.basePos.z * cos;
                for (let k = 0; k < puffsPerWheel; k++) {
                  spawnSmoke(wx, 0.28 + Math.random() * 0.14, wz, physics.driftIntensity);
                }
                if (Math.abs(physics.speedKmh) > 5) {
                  stampSkid(wx, wz, physics.yaw);
                }
              }
            }
          }
        }

        // Keep sun shadow frustum centered around player car
        keyLight.target.position.set(physics.x, 0, physics.z);
        keyLight.position.set(physics.x + 55, 78, physics.z + 40);

        // Animate rain around player
        rainLines.visible = st.weather === 'rain';
        if (rainLines.visible) {
          rainLines.position.set(physics.x, 0, physics.z);
          const posArr = rainGeo.attributes.position.array as Float32Array;
          for (let i = 0; i < RAIN_COUNT; i++) {
            const idx = i * 6;
            posArr[idx + 1] -= dt * 36;
            posArr[idx + 4] -= dt * 36;
            if (posArr[idx + 1] < 0) {
              const newY = 24 + Math.random() * 6;
              posArr[idx + 1] = newY;
              posArr[idx + 4] = newY - 1.15;
            }
          }
          rainGeo.attributes.position.needsUpdate = true;
        }

        // Smooth camera system (6 angles!)
        const camMode: CameraModeId = st.cameraMode;
        const speedNorm = Math.min(1, Math.abs(physics.speedKmh) / 180);
        const fx = -Math.sin(physics.yaw);
        const fz = -Math.cos(physics.yaw);
        const rx = Math.cos(physics.yaw);
        const rz = -Math.sin(physics.yaw);

        if (camMode === 'chase') {
          const dist = 6.2 + speedNorm * 1.45;
          const height = 2.45 + speedNorm * 0.35;
          _vA.set(physics.x - fx * dist, physics.y + height, physics.z - fz * dist);
          _vB.set(physics.x + fx * 3.8, physics.y + 0.95, physics.z + fz * 3.8);
          camera.position.lerp(_vA, 1 - Math.exp(-7.5 * dt));
          camera.lookAt(_vB);
          camera.fov = THREE.MathUtils.damp(camera.fov, 60 + speedNorm * 14, 4.5, dt);
          camera.updateProjectionMatrix();
        } else if (camMode === 'cockpit') {
          _vA.set(physics.x - rx * (spec.width * 0.21) + fx * 0.15, physics.y + spec.height * 0.78, physics.z - rz * (spec.width * 0.21) + fz * 0.15);
          _vB.set(_vA.x + fx * 18, _vA.y - 0.15, _vA.z + fz * 18);
          camera.position.copy(_vA);
          camera.lookAt(_vB);
        } else if (camMode === 'hood') {
          _vA.set(physics.x + fx * (spec.length * 0.18), physics.y + spec.height * 0.74, physics.z + fz * (spec.length * 0.18));
          _vB.set(_vA.x + fx * 22, _vA.y - 0.3, _vA.z + fz * 22);
          camera.position.copy(_vA);
          camera.lookAt(_vB);
        } else if (camMode === 'front') {
          _vA.set(physics.x + fx * 5.2, physics.y + 1.45, physics.z + fz * 5.2);
          _vB.set(physics.x, physics.y + 0.85, physics.z);
          camera.position.lerp(_vA, 1 - Math.exp(-9 * dt));
          camera.lookAt(_vB);
        } else if (camMode === 'rear') {
          _vA.set(physics.x - fx * 3.2, physics.y + 1.25, physics.z - fz * 3.2);
          _vB.set(physics.x + fx * 8, physics.y + 0.9, physics.z + fz * 8);
          camera.position.copy(_vA);
          camera.lookAt(_vB);
        } else {
          // Cinematic orbit sweep
          const angle = now * 0.00055;
          _vA.set(physics.x + Math.cos(angle) * 7.5, physics.y + 2.6 + Math.sin(angle * 0.7) * 0.8, physics.z + Math.sin(angle) * 7.5);
          _vB.set(physics.x, physics.y + 0.9, physics.z);
          camera.position.lerp(_vA, 1 - Math.exp(-3.5 * dt));
          camera.lookAt(_vB);
        }

        // Update audio synthesizer
        audioRef.current?.update(physics.rpm, input.throttle, physics.driftIntensity, stats.hasTurbo);

        // Sync remote multiplayer cars
        syncRemotePlayers(st.mpPlayers, st.mpSelfId, true, dt);

        // Send authoritative state update to WebSocket server at ~18 Hz
        if (st.mpStatus === 'connected' && st.mpRoom && now - lastNetSend > 55) {
          lastNetSend = now;
          mpClientRef.current?.sendState(
            {
              x: physics.x,
              y: physics.y,
              z: physics.z,
              yaw: physics.yaw,
              vx: physics.vx,
              vz: physics.vz,
              steerAngle: physics.steerAngle,
              wheelSpin: physics.wheelSpin,
              pitch: physics.pitch,
              roll: physics.roll,
              speedKmh: physics.speedKmh,
              driftAngle: physics.driftAngleDeg,
              drifting: physics.drifting,
              headlightsOn: st.headlightsOn,
              brakeOn: input.brake > 0.1,
              handbrakeOn: input.handbrake,
              rpm: physics.rpm,
              gear: physics.gear,
              ts: Date.now(),
            },
            physics.totalDriftScore
          );
        }

        // Push throttled HUD telemetry to React (~16 Hz so React never stalls WebGL)
        if (now - lastHudPush > 62) {
          lastHudPush = now;
          st.setHud({
            speedKmh: Math.round(Math.abs(physics.speedKmh)),
            rpm: Math.round(physics.rpm),
            redlineRpm: spec.redlineRpm,
            gear: physics.gear,
            driftAngle: Math.round(physics.driftAngleDeg),
            drifting: physics.drifting,
            activeDriftScore: Math.round(physics.activeDriftScore * physics.combo),
            totalDriftScore: physics.totalDriftScore,
            bestDriftScore: physics.bestDriftScore,
            combo: physics.combo,
            rank: physics.rank,
            damagePct: Math.round(physics.damagePct),
            fps: currentFps,
            playerX: physics.x,
            playerZ: physics.z,
            playerYaw: physics.yaw,
            turboBar: physics.turboBar,
            modeTimer,
            modeCompleted,
            dragLightStage,
            dragElapsed,
            checkpointIndex: checkpointIdx,
            totalCheckpoints: activeWorld?.meta.checkpoints.length ?? 0,
            modeProgress: st.selectedMode === 'battle' ? physics.totalDriftScore : lapCount,
            modeGoal: st.selectedMode === 'battle' ? 12000 : 1,
            regionName: getUzbekRegionAt(physics.x, physics.z, st.selectedMapId),
          });
        }
      }

      // Advance volumetric billowing drift smoke plumes tinted by sun/sunset/night sky
      const smokeTint =
        st.timeOfDay === 'sunset' ? 0xffdfc2 :
        st.timeOfDay === 'sunrise' ? 0xffe8d2 :
        st.timeOfDay === 'night' ? 0x94a3b8 : 0xf1f5f9;
      for (const p of smokePool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.sprite.visible = false;
          continue;
        }
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt;
        p.sprite.position.z += p.vz * dt;
        const frac = p.life / p.maxLife;
        const progress = 1 - frac;
        p.sprite.scale.setScalar(p.startScale + progress * (p.endScale - p.startScale));
        const sm = p.sprite.material as THREE.SpriteMaterial;
        sm.color.setHex(smokeTint);
        sm.opacity = Math.pow(frac, 1.3) * 0.72;
      }

      _vC.set(0, 0, 0);
      if (composer) composer.render();
      else renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      playerCarRig?.dispose();
      activeWorld?.dispose();
      for (const entry of remoteCarMap.values()) {
        entry.rig.dispose();
      }
      remoteCarMap.clear();
      controls.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorTex.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      daisGeo.dispose();
      daisMat.dispose();
      ohGeo.dispose();
      ohMat.dispose();
      wallGeo.dispose();
      wallMat.dispose();
      smokeTex.dispose();
      skidGeo.dispose();
      skidMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      studioEqTex.dispose();
      studioEnvTarget.dispose();
      activeSkyTex?.dispose();
      activeSkyEnvTarget?.dispose();
      pmrem.dispose();
      bloomPass?.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [audioRef, engineHandleRef, mobileInputRef, mpClientRef, remoteStatesRef]);

  return <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />;
}
