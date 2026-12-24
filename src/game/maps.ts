import * as THREE from 'three';
import { createHighwaySignTexture } from './carTextures';
import type { MapId, TimeOfDayId, WeatherId } from './multiplayerTypes';
import { createAsphaltTextures, createBuildingFacadeTexture } from './textures';

export interface WorldCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface ClippingZone {
  x: number;
  z: number;
  radius: number;
  bonusMultiplier: number;
}

export interface MapMeta {
  id: MapId;
  nameUz: string;
  nameRu: string;
  nameEn: string;
  subtitleUz: string;
  subtitleEn: string;
  accent: string;
  spawn: { x: number; z: number; yaw: number };
  parkingBay: { x: number; z: number; yaw: number };
  checkpoints: Array<{ x: number; z: number }>;
  dragStart: { x: number; z: number; yaw: number; finishZ: number };
}

export interface RegionPin {
  id: string;
  name: string;
  x: number;
  z: number;
  color: string;
}

export const UZ_REGION_PINS: RegionPin[] = [
  { id: 'tashkent', name: 'TOSHKENT', x: 0, z: 0, color: '#1D8CF8' },
  { id: 'qamchiq', name: "QAMCHIQ TOG'I", x: 245, z: 0, color: '#38BDF8' },
  { id: 'namangan', name: 'NAMANGAN', x: 460, z: -90, color: '#22C55E' },
  { id: 'fergana', name: "FARG'ONA", x: 460, z: 110, color: '#10B981' },
  { id: 'samarkand', name: 'SAMARQAND', x: -300, z: 0, color: '#14B8A6' },
  { id: 'bukhara', name: 'BUXORO', x: -560, z: 0, color: '#F59E0B' },
  { id: 'khiva', name: 'XIVA', x: -560, z: 260, color: '#FB923C' },
  { id: 'arena', name: 'DRIFT ARENA', x: 0, z: 260, color: '#EF4444' },
];

export function getUzbekRegionAt(x: number, z: number, mapId: MapId): string {
  if (mapId !== 'uzbekistan') {
    const m = MAP_LIST.find((item) => item.id === mapId);
    return (m?.nameUz ?? mapId).toUpperCase();
  }
  let closest = UZ_REGION_PINS[0];
  let bestD = Infinity;
  for (const p of UZ_REGION_PINS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < bestD) {
      bestD = d;
      closest = p;
    }
  }
  return closest.name;
}

export const MAP_LIST: MapMeta[] = [
  {
    id: 'uzbekistan',
    nameUz: "Butun O'zbekiston",
    nameRu: 'Весь Узбекистан',
    nameEn: 'All Uzbekistan Tour',
    subtitleUz: "Toshkent, Samarqand, Buxoro, Xiva, Qamchiq, Namangan, Farg'ona va Drift Arena — bitta ochiq xaritada!",
    subtitleEn: 'Seamless open highway linking Tashkent, Samarkand, Bukhara, Khiva, Qamchiq Pass, Namangan, Fergana & Drift Arena',
    accent: '#1D8CF8',
    spawn: { x: 0, z: 42, yaw: 0 },
    parkingBay: { x: 26, z: -24, yaw: Math.PI / 2 },
    checkpoints: [
      { x: 0, z: -38 },
      { x: -160, z: 0 },
      { x: -300, z: 0 },
      { x: -560, z: 0 },
      { x: -560, z: 260 },
      { x: 0, z: 260 },
      { x: 245, z: 0 },
      { x: 460, z: -90 },
      { x: 460, z: 110 },
    ],
    dragStart: { x: 0, z: 140, yaw: 0, finishZ: -180 },
  },
  {
    id: 'tashkent',
    nameUz: 'Toshkent Shahri',
    nameRu: 'Ташкент Сити',
    nameEn: 'Tashkent City',
    subtitleUz: 'Keng shoh ko\'chalar, zamonaviy osmono\'par binolar va drift maydoni',
    subtitleEn: 'Modern boulevards, glass towers, and wide urban drift plazas',
    accent: '#1D8CF8',
    spawn: { x: 0, z: 32, yaw: 0 },
    parkingBay: { x: 26, z: -22, yaw: Math.PI / 2 },
    checkpoints: [
      { x: 0, z: -38 },
      { x: 56, z: -56 },
      { x: 82, z: 18 },
      { x: 24, z: 68 },
      { x: -58, z: 38 },
      { x: -56, z: -48 },
    ],
    dragStart: { x: 0, z: 180, yaw: 0, finishZ: -220 },
  },
  {
    id: 'namangan',
    nameUz: 'Namangan Shahri',
    nameRu: 'Наманган',
    nameEn: 'Namangan City',
    subtitleUz: 'Daraxtzor ko\'chalar, aylanma maydon va mahalliy me\'morchilik',
    subtitleEn: 'Tree-lined avenues, central roundabout, and warm local architecture',
    accent: '#0EA5E9',
    spawn: { x: 0, z: 42, yaw: 0 },
    parkingBay: { x: -24, z: -18, yaw: 0 },
    checkpoints: [
      { x: 0, z: -35 },
      { x: 64, z: -36 },
      { x: 64, z: 44 },
      { x: -64, z: 44 },
      { x: -64, z: -36 },
    ],
    dragStart: { x: 0, z: 170, yaw: 0, finishZ: -230 },
  },
  {
    id: 'samarkand',
    nameUz: 'Samarqand',
    nameRu: 'Самарканд',
    nameEn: 'Samarkand',
    subtitleUz: 'Moviy gumbazlar, Registondan ilhomlangan tarixiy maydon',
    subtitleEn: 'Turquoise ribbed domes and grand Registan-inspired avenues',
    accent: '#14B8A6',
    spawn: { x: 0, z: 54, yaw: 0 },
    parkingBay: { x: 22, z: 18, yaw: 0 },
    checkpoints: [
      { x: 0, z: -20 },
      { x: 52, z: -18 },
      { x: 52, z: 58 },
      { x: -52, z: 58 },
      { x: -52, z: -18 },
    ],
    dragStart: { x: 0, z: 175, yaw: 0, finishZ: -225 },
  },
  {
    id: 'arena',
    nameUz: 'Drift Arena',
    nameRu: 'Дрифт Арена',
    nameEn: 'Drift Arena',
    subtitleUz: 'Professional drift trassasi, kliping zonalari va tribunalar',
    subtitleEn: 'Pro drift circuit with glowing clipping zones and grandstands',
    accent: '#EF4444',
    spawn: { x: -60, z: 45, yaw: -Math.PI / 2 },
    parkingBay: { x: -10, z: 10, yaw: 0 },
    checkpoints: [
      { x: 0, z: 45 },
      { x: 65, z: 10 },
      { x: 35, z: -55 },
      { x: -45, z: -50 },
      { x: -75, z: 0 },
    ],
    dragStart: { x: -95, z: 0, yaw: -Math.PI / 2, finishZ: 0 },
  },
  {
    id: 'mountains',
    nameUz: "Tog' Yo'llari",
    nameRu: 'Горный Серпантин',
    nameEn: 'Mountain Roads',
    subtitleUz: 'Qamchiq va Chimyondan ilhomlangan keskin burilishli yo\'llar',
    subtitleEn: 'Scenic Chimgan-inspired canyon curves and alpine vistas',
    accent: '#38BDF8',
    spawn: { x: 0, z: 80, yaw: 0 },
    parkingBay: { x: 18, z: 42, yaw: 0 },
    checkpoints: [
      { x: 25, z: 30 },
      { x: -30, z: -15 },
      { x: 38, z: -65 },
      { x: -20, z: -120 },
      { x: 30, z: -165 },
    ],
    dragStart: { x: 0, z: 160, yaw: 0, finishZ: -240 },
  },
  {
    id: 'highway',
    nameUz: 'Tezkor Magistral',
    nameRu: 'Скоростная Трасса',
    nameEn: 'Express Highway',
    subtitleUz: 'Uzun to\'g\'ri yo\'l, tezlik sinovlari va drag poygalar',
    subtitleEn: 'Long multi-lane speedway for top-speed runs and drag battles',
    accent: '#F59E0B',
    spawn: { x: 0, z: 140, yaw: 0 },
    parkingBay: { x: 16, z: 95, yaw: 0 },
    checkpoints: [
      { x: 0, z: 60 },
      { x: 0, z: -40 },
      { x: 0, z: -140 },
      { x: 0, z: -240 },
    ],
    dragStart: { x: -4, z: 180, yaw: 0, finishZ: -220 },
  },
];

export interface BuiltWorld {
  group: THREE.Group;
  colliders: WorldCollider[];
  clippingZones: ClippingZone[];
  lampLights: THREE.Mesh[];
  markerGroup: THREE.Group;
  meta: MapMeta;
  dispose: () => void;
}

export function getMapMeta(id: MapId): MapMeta {
  return MAP_LIST.find((m) => m.id === id) ?? MAP_LIST[0];
}

export function applyEnvironmentMood(
  scene: THREE.Scene,
  sunLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
  timeOfDay: TimeOfDayId,
  weather: WeatherId,
  preserveBackground = false
): void {
  const isRain = weather === 'rain';
  let skyHex = 0x7cb6e8;
  let fogDensity = isRain ? 0.0022 : 0.00085;
  let sunColor = 0xffffff;
  let sunIntensity = 2.05;
  let sunPos: [number, number, number] = [85, 130, 65];
  let hemiSky = 0xdbeeff;
  let hemiGround = 0x626b7a;
  let hemiIntensity = 1.65;

  if (timeOfDay === 'day') {
    skyHex = isRain ? 0x6a7c90 : 0x8cc3ee;
    sunColor = isRain ? 0xe5eef7 : 0xfffbf2;
    sunIntensity = isRain ? 1.25 : 2.1;
    sunPos = [85, 135, 65];
    hemiSky = isRain ? 0xa5b6c9 : 0xe0f0ff;
    hemiGround = 0x6b7485;
    hemiIntensity = isRain ? 1.45 : 1.75;
  } else if (timeOfDay === 'sunrise') {
    skyHex = isRain ? 0x4b5368 : 0xd99e82;
    sunColor = 0xffcfa8;
    sunIntensity = isRain ? 1.15 : 1.85;
    sunPos = [-120, 68, -85];
    hemiSky = 0xffdfd0;
    hemiGround = 0x564e5d;
    hemiIntensity = 1.5;
  } else if (timeOfDay === 'sunset') {
    skyHex = isRain ? 0x32394f : 0x4b4368;
    sunColor = 0xffc092;
    sunIntensity = isRain ? 1.05 : 1.75;
    sunPos = [110, 60, -95];
    hemiSky = 0xa2aedb;
    hemiGround = 0x443d52;
    hemiIntensity = 1.45;
  } else {
    skyHex = 0x0e1628;
    sunColor = 0xb8d0ff;
    sunIntensity = 1.05;
    sunPos = [-55, 110, 65];
    hemiSky = 0x4c689c;
    hemiGround = 0x262e3e;
    hemiIntensity = 1.2;
    fogDensity = isRain ? 0.0028 : 0.0014;
  }

  if (!preserveBackground) {
    scene.background = new THREE.Color(skyHex);
  }
  if (scene.fog instanceof THREE.FogExp2) {
    scene.fog.color.setHex(skyHex);
    scene.fog.density = fogDensity;
  } else {
    scene.fog = new THREE.FogExp2(skyHex, fogDensity);
  }
  sunLight.color.setHex(sunColor);
  sunLight.intensity = sunIntensity;
  sunLight.position.set(sunPos[0], sunPos[1], sunPos[2]);
  hemiLight.color.setHex(hemiSky);
  hemiLight.groundColor.setHex(hemiGround);
  hemiLight.intensity = hemiIntensity;
}

export function buildMapWorld(
  mapId: MapId,
  weather: WeatherId,
  maxAniso: number
): BuiltWorld {
  const meta = getMapMeta(mapId);
  const group = new THREE.Group();
  const colliders: WorldCollider[] = [];
  const clippingZones: ClippingZone[] = [];
  const lampLights: THREE.Mesh[] = [];
  const geoms: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const isWet = weather === 'rain';
  const asphalt = createAsphaltTextures(isWet, maxAniso);
  textures.push(asphalt.map, asphalt.roughnessMap, asphalt.bumpMap);

  const groundSize = mapId === 'uzbekistan' ? 2800 : 1800;
  const groundMat = new THREE.MeshStandardMaterial({
    color: mapId === 'mountains' ? 0x354434 : mapId === 'samarkand' ? 0x6c5a44 : mapId === 'uzbekistan' ? 0x4b5342 : 0x2e3540,
    roughness: isWet ? 0.45 : 0.92,
    metalness: 0.03,
  });
  mats.push(groundMat);

  const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize);
  groundGeo.rotateX(-Math.PI / 2);
  geoms.push(groundGeo);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  group.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    roughnessMap: asphalt.roughnessMap,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.04,
    roughness: isWet ? 0.42 : 0.9,
    metalness: isWet ? 0.25 : 0.05,
  });
  mats.push(roadMat);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xe8ecf1 });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xf5b82e });
  const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.72 });
  const curbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.72 });
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x20252e, metalness: 0.75, roughness: 0.42 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffd27a,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const glassTex = createBuildingFacadeTexture('glass-tower', maxAniso);
  const samTex = createBuildingFacadeTexture('samarkand', maxAniso);
  const namTex = createBuildingFacadeTexture('namangan', maxAniso);
  textures.push(glassTex, samTex, namTex);

  const glassTowerMat = new THREE.MeshStandardMaterial({
    map: glassTex,
    roughness: 0.25,
    metalness: 0.65,
    envMapIntensity: 1.2,
  });
  const samMat = new THREE.MeshStandardMaterial({ map: samTex, roughness: 0.78, metalness: 0.08 });
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d94ab,
    roughness: 0.26,
    metalness: 0.35,
    clearcoat: 0.9,
    clearcoatRoughness: 0.16,
  });
  const namMat = new THREE.MeshStandardMaterial({ map: namTex, roughness: 0.82, metalness: 0.05 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e5e32, roughness: 0.82 });
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x28323e, roughness: 0.92, metalness: 0.05 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.85 });

  mats.push(
    lineMat, yellowLineMat, curbRedMat, curbWhiteMat, lampPoleMat, lampGlowMat,
    glassTowerMat, samMat, domeMat, namMat, trunkMat, leafMat, mountainMat, concreteMat
  );

  // Helper to place asphalt slab
  const addRoad = (x: number, z: number, w: number, l: number, dashed = true) => {
    const rGeo = new THREE.PlaneGeometry(w, l);
    rGeo.rotateX(-Math.PI / 2);
    geoms.push(rGeo);
    const mesh = new THREE.Mesh(rGeo, roadMat);
    mesh.position.set(x, 0.01, z);
    mesh.receiveShadow = true;
    group.add(mesh);

    if (dashed) {
      const horiz = w > l;
      const segLen = 5;
      const step = 11;
      const total = horiz ? w : l;
      const dGeo = new THREE.PlaneGeometry(horiz ? segLen : 0.24, horiz ? 0.24 : segLen);
      dGeo.rotateX(-Math.PI / 2);
      geoms.push(dGeo);
      for (let p = -total / 2 + 8; p < total / 2 - 8; p += step) {
        const dash = new THREE.Mesh(dGeo, yellowLineMat);
        dash.position.set(horiz ? x + p : x, 0.025, horiz ? z : z + p);
        group.add(dash);
      }

      // Crisp white outer road shoulder lines
      const edgeGeo = new THREE.PlaneGeometry(horiz ? total - 2 : 0.22, horiz ? 0.22 : total - 2);
      edgeGeo.rotateX(-Math.PI / 2);
      geoms.push(edgeGeo);
      const off = (horiz ? l : w) / 2 - 1.1;
      for (const s of [-1, 1]) {
        const edge = new THREE.Mesh(edgeGeo, lineMat);
        edge.position.set(horiz ? x : x + s * off, 0.024, horiz ? z + s * off : z);
        group.add(edge);
      }
    }
  };

  // Helper to place solid collider building
  const addBuilding = (x: number, z: number, w: number, h: number, d: number, mat: THREE.Material, addCollider = true) => {
    const bGeo = new THREE.BoxGeometry(w, h, d);
    geoms.push(bGeo);
    const b = new THREE.Mesh(bGeo, mat);
    b.position.set(x, h / 2, z);
    b.castShadow = true;
    b.receiveShadow = true;
    group.add(b);
    if (addCollider) {
      colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    }
    return b;
  };

  // Helper to place streetlight
  const addLamp = (x: number, z: number, rotY = 0) => {
    const pGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.5, 8);
    const armGeo = new THREE.BoxGeometry(2.2, 0.12, 0.14);
    const headGeo = new THREE.BoxGeometry(0.8, 0.18, 0.36);
    geoms.push(pGeo, armGeo, headGeo);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const pole = new THREE.Mesh(pGeo, lampPoleMat);
    pole.position.y = 3.75;
    g.add(pole);
    const arm = new THREE.Mesh(armGeo, lampPoleMat);
    arm.position.set(1.0, 7.45, 0);
    g.add(arm);
    const head = new THREE.Mesh(headGeo, lampGlowMat);
    head.position.set(1.85, 7.35, 0);
    g.add(head);
    lampLights.push(head);
    group.add(g);
  };

  // Helper to place clipping zone arc on asphalt
  const addClippingZone = (x: number, z: number, radius: number, bonusMultiplier = 1.5) => {
    clippingZones.push({ x, z, radius, bonusMultiplier });
    const ringGeo = new THREE.RingGeometry(radius - 0.65, radius, 40);
    ringGeo.rotateX(-Math.PI / 2);
    geoms.push(ringGeo);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x1d8cf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    mats.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(x, 0.032, z);
    group.add(ring);
  };

  // Shared distant mountain range horizon (natural outdoor perimeter)
  const mtGeo = new THREE.ConeGeometry(85, 110, 7);
  geoms.push(mtGeo);
  const mtCount = 36;
  const mtInst = new THREE.InstancedMesh(mtGeo, mountainMat, mtCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < mtCount; i++) {
    const angle = (i / mtCount) * Math.PI * 2;
    const dist = (mapId === 'uzbekistan' ? 980 : 480) + (i % 3) * 85;
    const sc = 1.0 + (i % 5) * 0.28;
    dummy.position.set(Math.cos(angle) * dist, 42 * sc, Math.sin(angle) * dist);
    dummy.scale.set(sc * 1.6, sc * (mapId === 'mountains' ? 1.5 : 0.8), sc * 1.3);
    dummy.rotation.y = i * 1.1;
    dummy.updateMatrix();
    mtInst.setMatrixAt(i, dummy.matrix);
  }
  mtInst.computeBoundingSphere();
  group.add(mtInst);

  // Helper to place green Uzbekistan highway overhead signboards
  const addHighwaySign = (x: number, z: number, rotY: number, title: string, subtitle: string) => {
    const tex = createHighwaySignTexture(title, subtitle);
    textures.push(tex);
    const sMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
    mats.push(sMat);
    const postGeo = new THREE.CylinderGeometry(0.18, 0.24, 8.8, 8);
    const boardGeo = new THREE.PlaneGeometry(11.5, 2.85);
    geoms.push(postGeo, boardGeo);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const p1 = new THREE.Mesh(postGeo, lampPoleMat);
    p1.position.set(-5.8, 4.4, 0);
    const p2 = new THREE.Mesh(postGeo, lampPoleMat);
    p2.position.set(5.8, 4.4, 0);
    const board = new THREE.Mesh(boardGeo, sMat);
    board.position.set(0, 7.6, 0);
    g.add(p1, p2, board);
    group.add(g);
  };

  // Shared tree instancing helper
  const placeTrees = (coords: Array<[number, number, number]>) => {
    if (coords.length === 0) return;
    const trGeo = new THREE.CylinderGeometry(0.22, 0.32, 3.2, 6);
    const crownGeo = new THREE.DodecahedronGeometry(2.2, 0);
    geoms.push(trGeo, crownGeo);
    const trInst = new THREE.InstancedMesh(trGeo, trunkMat, coords.length);
    const crInst = new THREE.InstancedMesh(crownGeo, leafMat, coords.length);
    const color = new THREE.Color();
    coords.forEach(([tx, tz, sc], idx) => {
      dummy.position.set(tx, 1.6 * sc, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.set(0, idx * 0.7, 0);
      dummy.updateMatrix();
      trInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 4.2 * sc, tz);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      crInst.setMatrixAt(idx, dummy.matrix);
      color.setHSL(0.32 + (idx % 5) * 0.012, 0.35, 0.28 + (idx % 4) * 0.03);
      crInst.setColorAt(idx, color);
    });
    trInst.computeBoundingSphere();
    crInst.computeBoundingSphere();
    group.add(trInst, crInst);
  };

  // --- MAP-SPECIFIC LAYOUTS ---
  if (mapId === 'uzbekistan') {
    // 1. CONNECTED INTER-CITY HIGHWAYS (Seamless driving across ALL of Uzbekistan!)
    addRoad(0, 0, 1180, 22, true);       // M39 East-West spine: Buxoro <-> Samarqand <-> Toshkent <-> Qamchiq <-> Vodiy
    addRoad(0, 120, 24, 340, true);      // Toshkent <-> Drift Arena
    addRoad(460, 10, 22, 260, true);     // Namangan <-> Farg'ona valley highway
    addRoad(-560, 130, 22, 300, true);   // Buxoro <-> Xiva Silk Road highway
    addRoad(-280, 260, 580, 20, true);   // Xiva <-> Drift Arena Southern Ring Highway
    addRoad(230, 190, 480, 20, true);    // Drift Arena <-> Farg'ona Southern Highway

    // Overhead green directional Uzbekistan highway gantries
    addHighwaySign(-115, 0, Math.PI / 2, 'SAMARQAND · BUXORO', '← 300 m / 560 m');
    addHighwaySign(115, 0, -Math.PI / 2, "QAMCHIQ · NAMANGAN", '→ 245 m / 460 m');
    addHighwaySign(0, 115, 0, 'DRIFT ARENA', '↓ 260 m');
    addHighwaySign(-430, 0, Math.PI / 2, 'BUXORO · XIVA', '← 130 m');
    addHighwaySign(-560, 120, 0, 'XIVA — ICHAN QALA', '↓ 140 m');
    addHighwaySign(460, 0, 0, "FARG'ONA · NAMANGAN", '↑↓ VODIY');

    // 2. TOSHKENT (0, 0) — Modern glass towers, TV Tower, glowing fountain plaza
    const tPlaza = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 0.03, 40), roadMat);
    geoms.push(tPlaza.geometry);
    tPlaza.position.set(0, 0.015, 0);
    tPlaza.receiveShadow = true;
    group.add(tPlaza);
    addClippingZone(0, 0, 20, 1.8);
    const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 0.16, 28), new THREE.MeshPhysicalMaterial({ color: 0x1d8cf8, roughness: 0.1, clearcoat: 1 }));
    geoms.push(waterDisc.geometry);
    mats.push(waterDisc.material as THREE.Material);
    waterDisc.position.set(0, 0.08, 0);
    group.add(waterDisc);
    colliders.push({ minX: -5, maxX: 5, minZ: -5, maxZ: 5 });

    const tw = new THREE.Group();
    tw.position.set(-28, 0, -110);
    const twS = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 7.0, 145, 10), concreteMat);
    const twP = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 7.0, 12, 14), glassTowerMat);
    const twSp = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.0, 52, 8), lampGlowMat);
    geoms.push(twS.geometry, twP.geometry, twSp.geometry);
    twS.position.y = 72;
    twP.position.y = 104;
    twSp.position.y = 171;
    tw.add(twS, twP, twSp);
    group.add(tw);

    for (const [tx, tz, w, h, d] of [
      [-64, -52, 24, 68, 22], [62, -52, 24, 92, 22], [-66, 52, 22, 54, 20], [66, 52, 24, 60, 22],
    ]) {
      addBuilding(tx, tz, w, h, d, glassTowerMat);
    }

    // 3. SAMARQAND (-300, 0) — Turquoise-domed Registan-inspired grand madrasas
    const sPlaza = new THREE.Mesh(new THREE.BoxGeometry(92, 0.04, 96), roadMat);
    geoms.push(sPlaza.geometry);
    sPlaza.position.set(-300, 0.015, 0);
    sPlaza.receiveShadow = true;
    group.add(sPlaza);
    addClippingZone(-300, 0, 22, 2.0);
    const addRegistan = (cx: number, cz: number, rotY: number) => {
      const m = new THREE.Group();
      m.position.set(cx, 0, cz);
      m.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(38, 16, 16), samMat);
      base.position.y = 8;
      const iwan = new THREE.Mesh(new THREE.BoxGeometry(14, 24, 18), samMat);
      iwan.position.set(0, 12, 1.5);
      const dGeo = new THREE.SphereGeometry(6.0, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
      const mGeo = new THREE.CylinderGeometry(1.4, 2.1, 34, 10);
      geoms.push(base.geometry, iwan.geometry, dGeo, mGeo);
      m.add(base, iwan);
      for (const dx of [-11, 11]) {
        const dm = new THREE.Mesh(dGeo, domeMat);
        dm.position.set(dx, 16.5, 0);
        dm.scale.set(1, 1.25, 1);
        m.add(dm);
      }
      for (const mx of [-20, 20]) {
        const mn = new THREE.Mesh(mGeo, samMat);
        mn.position.set(mx, 17, 6);
        m.add(mn);
      }
      group.add(m);
      colliders.push({ minX: cx - 20, maxX: cx + 20, minZ: cz - 10, maxZ: cz + 10 });
    };
    addRegistan(-300, -58, 0);
    addRegistan(-358, 0, Math.PI / 2);

    // 4. BUXORO (-560, 0) — Sandstone Silk-Road plaza & Kalyan Minaret
    const bPlaza = new THREE.Mesh(new THREE.BoxGeometry(82, 0.04, 82), roadMat);
    geoms.push(bPlaza.geometry);
    bPlaza.position.set(-560, 0.015, 0);
    bPlaza.receiveShadow = true;
    group.add(bPlaza);
    addClippingZone(-560, 0, 18, 1.8);
    const kalyan = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, 56, 14), samMat);
    geoms.push(kalyan.geometry);
    kalyan.position.set(-592, 28, -32);
    group.add(kalyan);
    colliders.push({ minX: -598, maxX: -586, minZ: -38, maxZ: -26 });
    addBuilding(-560, -50, 44, 15, 14, samMat);

    // 5. XIVA (-560, 260) — Terracotta walls & turquoise Kalta Minor tower
    const xPlaza = new THREE.Mesh(new THREE.BoxGeometry(80, 0.04, 80), roadMat);
    geoms.push(xPlaza.geometry);
    xPlaza.position.set(-560, 0.015, 260);
    xPlaza.receiveShadow = true;
    group.add(xPlaza);
    addClippingZone(-560, 260, 18, 1.8);
    const kalta = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.2, 26, 18), domeMat);
    geoms.push(kalta.geometry);
    kalta.position.set(-594, 13, 285);
    group.add(kalta);
    colliders.push({ minX: -602, maxX: -586, minZ: 277, maxZ: 293 });
    addBuilding(-606, 260, 8, 10, 74, samMat);

    // 6. QAMCHIQ TOG'I PASS (245, 0) — Alpine peaks flanking the road
    const rockGeo = new THREE.DodecahedronGeometry(16, 0);
    geoms.push(rockGeo);
    for (const [rx, rz, sc] of [
      [195, -42, 1.7], [245, -46, 2.2], [295, -44, 1.8],
      [200, 42, 1.8], [250, 48, 2.3], [305, 42, 1.6],
    ]) {
      const r = new THREE.Mesh(rockGeo, mountainMat);
      r.position.set(rx, 9 * sc, rz);
      r.scale.set(sc * 1.4, sc * 1.8, sc * 1.1);
      group.add(r);
      colliders.push({ minX: rx - 12 * sc, maxX: rx + 12 * sc, minZ: rz - 10 * sc, maxZ: rz + 10 * sc });
    }

    // 7. NAMANGAN (460, -90) & FARG'ONA (460, 110) — Green Valley Towns
    for (const [vx, vz] of [[460, -90], [460, 110]]) {
      const vp = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 0.03, 32), roadMat);
      geoms.push(vp.geometry);
      vp.position.set(vx, 0.015, vz);
      vp.receiveShadow = true;
      group.add(vp);
      addClippingZone(vx, vz, 16, 1.7);
      addBuilding(vx + 48, vz - 18, 22, 20, 28, namMat);
      addBuilding(vx - 48, vz + 18, 22, 18, 28, namMat);
    }

    // 8. DRIFT ARENA (0, 260) — Red/White Pro Circuit Pad & Floodlights
    const aPad = new THREE.Mesh(new THREE.BoxGeometry(150, 0.04, 110), roadMat);
    geoms.push(aPad.geometry);
    aPad.position.set(0, 0.014, 260);
    aPad.receiveShadow = true;
    group.add(aPad);
    addClippingZone(0, 260, 22, 2.2);
    const aCurbGeo = new THREE.BoxGeometry(6, 0.34, 1.4);
    geoms.push(aCurbGeo);
    for (let x = -66; x <= 66; x += 6) {
      const m = Math.abs(Math.round(x / 6)) % 2 === 0 ? curbRedMat : curbWhiteMat;
      const c1 = new THREE.Mesh(aCurbGeo, m);
      c1.position.set(x, 0.17, 314);
      group.add(c1);
    }
    const fPostGeo = new THREE.CylinderGeometry(0.4, 0.7, 20, 8);
    const fHeadGeo = new THREE.BoxGeometry(6.5, 2.0, 1.0);
    geoms.push(fPostGeo, fHeadGeo);
    for (const [lx, lz] of [[-68, 214], [68, 214], [-68, 308], [68, 308]]) {
      const tw = new THREE.Group();
      tw.position.set(lx, 0, lz);
      tw.lookAt(0, 0, 260);
      const p = new THREE.Mesh(fPostGeo, lampPoleMat);
      p.position.y = 10;
      const h = new THREE.Mesh(fHeadGeo, lampGlowMat);
      h.position.set(0, 20.2, 0.5);
      tw.add(p, h);
      lampLights.push(h);
      group.add(tw);
    }

    // Highway street lamps & scenic valley trees across Uzbekistan
    for (let x = -480; x <= 480; x += 80) {
      addLamp(x, -13.5, Math.PI / 2);
      addLamp(x, 13.5, -Math.PI / 2);
    }
    const uzTrees: Array<[number, number, number]> = [];
    for (let x = 160; x <= 500; x += 34) {
      uzTrees.push([x, -22, 1.15], [x, 22, 1.15]);
    }
    for (let z = -130; z <= 150; z += 28) {
      uzTrees.push([436, z, 1.2], [484, z, 1.15]);
    }
    placeTrees(uzTrees);
  } else if (mapId === 'tashkent') {
    // Wide main boulevard + cross avenues + central drift plaza
    addRoad(0, 0, 26, 600, true);
    addRoad(0, 0, 600, 26, true);
    addRoad(64, 0, 18, 220, true);
    addRoad(-64, 0, 18, 220, true);
    addRoad(0, 68, 220, 18, true);
    addRoad(0, -68, 220, 18, true);

    // Central open drift plaza pad
    const plazaGeo = new THREE.CylinderGeometry(36, 36, 0.02, 48);
    geoms.push(plazaGeo);
    const plaza = new THREE.Mesh(plazaGeo, roadMat);
    plaza.position.set(0, 0.014, 0);
    plaza.receiveShadow = true;
    group.add(plaza);
    addClippingZone(0, 0, 22, 1.8);
    addClippingZone(64, -56, 14, 1.5);
    addClippingZone(-64, 48, 14, 1.5);

    // Central fountain pedestal with glowing blue water basin + red/white roundabout curb
    const pedGeo = new THREE.CylinderGeometry(4.2, 4.8, 1.1, 24);
    const waterGeo = new THREE.CylinderGeometry(5.6, 5.6, 0.14, 32);
    const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x1d8cf8, roughness: 0.08, metalness: 0.1, clearcoat: 1 });
    mats.push(waterMat);
    geoms.push(pedGeo, waterGeo);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(0, 0.08, 0);
    const ped = new THREE.Mesh(pedGeo, concreteMat);
    ped.position.set(0, 0.55, 0);
    group.add(water, ped);
    const segCount = 24;
    const rcGeo = new THREE.BoxGeometry(1.5, 0.24, 0.65);
    geoms.push(rcGeo);
    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2;
      const rc = new THREE.Mesh(rcGeo, i % 2 === 0 ? curbRedMat : curbWhiteMat);
      rc.position.set(Math.cos(a) * 6.0, 0.12, Math.sin(a) * 6.0);
      rc.rotation.y = -a + Math.PI / 2;
      group.add(rc);
    }
    colliders.push({ minX: -5.8, maxX: 5.8, minZ: -5.8, maxZ: 5.8 });

    // Iconic Tashkent TV Tower silhouette on northern skyline
    const twShaft = new THREE.CylinderGeometry(2.6, 7.5, 165, 12);
    const twPod = new THREE.CylinderGeometry(11, 7.5, 14, 16);
    const twSpire = new THREE.CylinderGeometry(0.4, 2.2, 65, 8);
    geoms.push(twShaft, twPod, twSpire);
    const tower = new THREE.Group();
    tower.position.set(-28, 0, -280);
    const sMesh = new THREE.Mesh(twShaft, concreteMat);
    sMesh.position.y = 82;
    const pMesh = new THREE.Mesh(twPod, glassTowerMat);
    pMesh.position.y = 112;
    const spMesh = new THREE.Mesh(twSpire, lampGlowMat);
    spMesh.position.y = 196;
    tower.add(sMesh, pMesh, spMesh);
    group.add(tower);

    // Modern Tashkent City skyscrapers
    const towers: Array<[number, number, number, number, number]> = [
      [-98, -32, 26, 72, 24],
      [-98, -98, 30, 96, 26],
      [-32, -108, 28, 64, 22],
      [34, -108, 24, 118, 24], // Nest One-inspired slim tall tower
      [102, -98, 32, 82, 26],
      [102, -32, 24, 58, 24],
      [102, 32, 28, 68, 26],
      [102, 102, 30, 52, 26],
      [-102, 36, 28, 62, 24],
      [-102, 102, 26, 48, 26],
      [-38, 106, 24, 42, 22],
      [38, 106, 26, 46, 22],
    ];
    for (const [tx, tz, w, h, d] of towers) {
      addBuilding(tx, tz, w, h, d, glassTowerMat);
    }

    for (let z = -120; z <= 160; z += 36) {
      addLamp(-15.5, z, 0);
      addLamp(15.5, z, Math.PI);
    }
    const trees: Array<[number, number, number]> = [];
    for (let i = -140; i <= 140; i += 28) {
      if (Math.abs(i) < 38) continue;
      trees.push([-20, i, 1.0], [20, i, 1.05], [i, -20, 0.95], [i, 20, 1.0]);
    }
    placeTrees(trees);
  } else if (mapId === 'samarkand') {
    // Grand Registan-inspired turquoise dome plaza
    addRoad(0, 0, 26, 520, true);
    addRoad(0, 18, 260, 24, false);
    const plazaGeo = new THREE.BoxGeometry(116, 0.04, 128);
    geoms.push(plazaGeo);
    const pMesh = new THREE.Mesh(plazaGeo, roadMat);
    pMesh.position.set(0, 0.01, 20);
    pMesh.receiveShadow = true;
    group.add(pMesh);
    addClippingZone(0, 20, 26, 2.0);
    addClippingZone(38, -22, 14, 1.5);
    addClippingZone(-38, -22, 14, 1.5);

    const buildMadrasa = (cx: number, cz: number, rotY: number) => {
      const m = new THREE.Group();
      m.position.set(cx, 0, cz);
      m.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 20), samMat);
      base.position.y = 9;
      geoms.push(base.geometry);
      m.add(base);

      // Tall central iwan portal
      const iwan = new THREE.Mesh(new THREE.BoxGeometry(16, 27, 22), samMat);
      iwan.position.set(0, 13.5, 1.5);
      geoms.push(iwan.geometry);
      m.add(iwan);

      // Turquoise ribbed domes
      const domeGeo = new THREE.SphereGeometry(6.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65);
      geoms.push(domeGeo);
      for (const dx of [-13, 13]) {
        const d = new THREE.Mesh(domeGeo, domeMat);
        d.position.set(dx, 18.5, 0);
        d.scale.set(1, 1.25, 1);
        m.add(d);
      }

      // Twin minarets
      const minGeo = new THREE.CylinderGeometry(1.6, 2.3, 38, 12);
      geoms.push(minGeo);
      for (const mx of [-24, 24]) {
        const min = new THREE.Mesh(minGeo, samMat);
        min.position.set(mx, 19, 8);
        m.add(min);
      }
      group.add(m);
      colliders.push({ minX: cx - 22, maxX: cx + 22, minZ: cz - 14, maxZ: cz + 14 });
    };

    buildMadrasa(0, -68, 0);
    buildMadrasa(-74, 20, Math.PI / 2);
    buildMadrasa(74, 20, -Math.PI / 2);

    for (let x = -48; x <= 48; x += 24) {
      addLamp(x, 76, -Math.PI / 2);
      addLamp(x, -36, Math.PI / 2);
    }
    placeTrees([[-42, 86, 1.2], [42, 86, 1.1], [-66, -42, 1.15], [66, -42, 1.2], [-22, 92, 0.95], [22, 92, 1.0]]);
  } else if (mapId === 'namangan') {
    addRoad(0, 0, 22, 500, true);
    addRoad(0, 0, 220, 22, true);
    addRoad(64, 0, 16, 140, true);
    addRoad(-64, 0, 16, 140, true);
    addRoad(0, 56, 145, 16, true);
    addRoad(0, -56, 145, 16, true);

    const plazaGeo = new THREE.CylinderGeometry(28, 28, 0.025, 36);
    geoms.push(plazaGeo);
    const plaza = new THREE.Mesh(plazaGeo, roadMat);
    plaza.position.y = 0.015;
    plaza.receiveShadow = true;
    group.add(plaza);
    addClippingZone(0, 0, 18, 1.8);

    const blocks: Array<[number, number, number, number, number]> = [
      [-94, -26, 22, 22, 34],
      [-94, 28, 22, 26, 30],
      [94, -26, 22, 24, 34],
      [94, 28, 22, 20, 30],
      [-34, -92, 34, 18, 20],
      [34, -92, 34, 24, 20],
      [-34, 92, 34, 22, 20],
      [34, 92, 34, 20, 20],
    ];
    for (const [bx, bz, w, h, d] of blocks) {
      addBuilding(bx, bz, w, h, d, namMat);
    }
    for (let z = -100; z <= 120; z += 32) {
      addLamp(-13.5, z, 0);
      addLamp(13.5, z, Math.PI);
    }
    const trees: Array<[number, number, number]> = [];
    for (let i = -110; i <= 110; i += 20) {
      if (Math.abs(i) < 28) continue;
      trees.push([-17, i, 1.1], [17, i, 1.05], [i, -17, 1.0], [i, 17, 1.1]);
    }
    placeTrees(trees);
  } else if (mapId === 'arena') {
    // Pro-level DRIFT ARENA: wide asphalt pad, painted drift lines, apex curbs, tire stacks, tiered grandstands & floodlights
    const padGeo = new THREE.BoxGeometry(224, 0.04, 174);
    geoms.push(padGeo);
    const pad = new THREE.Mesh(padGeo, roadMat);
    pad.position.set(0, 0.01, 0);
    pad.receiveShadow = true;
    group.add(pad);

    // Crisp white painted outer circuit track guide & inner oval lane
    const outerRingGeo = new THREE.RingGeometry(64, 64.9, 64);
    outerRingGeo.rotateX(-Math.PI / 2);
    const innerRingGeo = new THREE.RingGeometry(24, 24.8, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    geoms.push(outerRingGeo, innerRingGeo);
    const outerRing = new THREE.Mesh(outerRingGeo, lineMat);
    outerRing.position.set(0, 0.036, 0);
    outerRing.scale.set(1.42, 1, 1.08);
    const innerRing = new THREE.Mesh(innerRingGeo, yellowLineMat);
    innerRing.position.set(0, 0.036, 0);
    group.add(outerRing, innerRing);

    // Central apex island with red/white rumble curbs
    const apexGeo = new THREE.CylinderGeometry(11, 11.4, 0.35, 36);
    geoms.push(apexGeo);
    const apex = new THREE.Mesh(apexGeo, concreteMat);
    apex.position.set(0, 0.17, 0);
    group.add(apex);
    colliders.push({ minX: -11, maxX: 11, minZ: -11, maxZ: 11 });
    const aCurbGeo = new THREE.BoxGeometry(2.1, 0.28, 0.75);
    geoms.push(aCurbGeo);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const c = new THREE.Mesh(aCurbGeo, i % 2 === 0 ? curbRedMat : curbWhiteMat);
      c.position.set(Math.cos(a) * 11.8, 0.14, Math.sin(a) * 11.8);
      c.rotation.y = -a + Math.PI / 2;
      group.add(c);
    }

    // Clipping zones for pro scoring
    addClippingZone(0, 45, 16, 2.0);
    addClippingZone(62, 10, 16, 2.2);
    addClippingZone(35, -50, 16, 2.0);
    addClippingZone(-48, -48, 16, 2.0);
    addClippingZone(-68, 0, 15, 1.8);

    // Red/white drift curbs around full 4-sided perimeter
    const curbHGeo = new THREE.BoxGeometry(6, 0.36, 1.5);
    const curbVGeo = new THREE.BoxGeometry(1.5, 0.36, 6);
    geoms.push(curbHGeo, curbVGeo);
    for (let x = -105; x <= 105; x += 6) {
      const m = Math.abs(Math.round(x / 6)) % 2 === 0 ? curbRedMat : curbWhiteMat;
      const c1 = new THREE.Mesh(curbHGeo, m);
      c1.position.set(x, 0.18, 85);
      const c2 = new THREE.Mesh(curbHGeo, m);
      c2.position.set(x, 0.18, -85);
      group.add(c1, c2);
    }
    for (let z = -81; z <= 81; z += 6) {
      const m = Math.abs(Math.round(z / 6)) % 2 === 0 ? curbRedMat : curbWhiteMat;
      const c3 = new THREE.Mesh(curbVGeo, m);
      c3.position.set(-111, 0.18, z);
      const c4 = new THREE.Mesh(curbVGeo, m);
      c4.position.set(111, 0.18, z);
      group.add(c3, c4);
    }
    colliders.push(
      { minX: -114, maxX: 114, minZ: 84.5, maxZ: 88 },
      { minX: -114, maxX: 114, minZ: -88, maxZ: -84.5 },
      { minX: -114, maxX: -110.5, minZ: -86, maxZ: 86 },
      { minX: 110.5, maxX: 114, minZ: -86, maxZ: 86 }
    );

    // Stacked painted tire barriers along outer drift zones
    const tireBarGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.35, 14);
    geoms.push(tireBarGeo);
    const tireCoords: Array<[number, number]> = [
      [-86, -68], [-82, -68], [-78, -68], [86, -68], [82, -68], [78, -68],
      [-86, 68], [-82, 68], [86, 68], [82, 68], [-98, -12], [-98, 0], [-98, 12], [98, -12], [98, 0], [98, 12],
    ];
    tireCoords.forEach(([tx, tz], i) => {
      const tb = new THREE.Mesh(tireBarGeo, i % 2 === 0 ? curbRedMat : curbWhiteMat);
      tb.position.set(tx, 0.68, tz);
      tb.castShadow = true;
      group.add(tb);
    });

    // Start/Finish Gantry with glowing LED arch strip
    const postGeo = new THREE.BoxGeometry(1.4, 10.5, 1.4);
    const barGeo = new THREE.BoxGeometry(24, 1.8, 1.8);
    const ledGeo = new THREE.BoxGeometry(22.5, 0.35, 2.0);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x1d8cf8 });
    mats.push(ledMat);
    geoms.push(postGeo, barGeo, ledGeo);
    const gPost1 = new THREE.Mesh(postGeo, lampPoleMat);
    gPost1.position.set(-12.5, 5.25, 45);
    const gPost2 = new THREE.Mesh(postGeo, lampPoleMat);
    gPost2.position.set(12.5, 5.25, 45);
    const gBar = new THREE.Mesh(barGeo, lampPoleMat);
    gBar.position.set(0, 9.8, 45);
    const gLed = new THREE.Mesh(ledGeo, ledMat);
    gLed.position.set(0, 9.2, 45);
    group.add(gPost1, gPost2, gBar, gLed);

    // Tiered spectator grandstands with angled canopy roofs & glowing ribbon boards
    const buildGrandstand = (gz: number, facing: number) => {
      const g = new THREE.Group();
      g.position.set(0, 0, gz);
      g.rotation.y = facing;
      for (let tier = 0; tier < 5; tier++) {
        const sGeo = new THREE.BoxGeometry(82, 1.6, 3.0);
        geoms.push(sGeo);
        const step = new THREE.Mesh(sGeo, tier % 2 === 0 ? concreteMat : lampPoleMat);
        step.position.set(0, 0.8 + tier * 1.65, -tier * 2.4);
        step.castShadow = true;
        step.receiveShadow = true;
        g.add(step);
      }
      const roofGeo = new THREE.BoxGeometry(84, 0.65, 16);
      geoms.push(roofGeo);
      const roof = new THREE.Mesh(roofGeo, lampPoleMat);
      roof.position.set(0, 13.5, -5.0);
      roof.rotation.x = 0.08;
      g.add(roof);
      const bannerGeo = new THREE.BoxGeometry(78, 0.6, 0.4);
      geoms.push(bannerGeo);
      const banner = new THREE.Mesh(bannerGeo, ledMat);
      banner.position.set(0, 10.6, 1.6);
      g.add(banner);
      group.add(g);
    };
    buildGrandstand(100, Math.PI);
    buildGrandstand(-100, 0);

    // Tall stadium floodlight towers at all 4 corners
    const towerPoleGeo = new THREE.CylinderGeometry(0.45, 0.85, 22, 8);
    const towerHeadGeo = new THREE.BoxGeometry(7.2, 2.2, 1.2);
    geoms.push(towerPoleGeo, towerHeadGeo);
    for (const [lx, lz] of [[-96, 76], [96, 76], [-96, -76], [96, -76]]) {
      const tw = new THREE.Group();
      tw.position.set(lx, 0, lz);
      tw.lookAt(0, 0, 0);
      const p = new THREE.Mesh(towerPoleGeo, lampPoleMat);
      p.position.y = 11;
      const h = new THREE.Mesh(towerHeadGeo, lampGlowMat);
      h.position.set(0, 22.2, 0.6);
      h.rotation.x = 0.35;
      tw.add(p, h);
      lampLights.push(h);
      group.add(tw);
    }
  } else if (mapId === 'mountains') {
    // Sweeping canyon highway winding between alpine ridges
    addRoad(0, 0, 18, 520, true);
    const wideTurns: Array<[number, number, number, number]> = [
      [22, 32, 46, 20],
      [-26, -15, 52, 22],
      [28, -68, 56, 22],
      [-22, -125, 50, 22],
    ];
    for (const [tx, tz, w, l] of wideTurns) {
      addRoad(tx, tz, w, l, false);
      addClippingZone(tx, tz, 11, 2.2);
    }
    const rockGeo = new THREE.DodecahedronGeometry(14, 0);
    geoms.push(rockGeo);
    const rockCoords: Array<[number, number, number]> = [
      [-48, 80, 1.3], [48, 70, 1.5], [-55, 22, 1.8], [62, 0, 1.6],
      [-64, -62, 2.0], [72, -105, 1.9], [-58, -165, 2.2], [58, -180, 1.8],
    ];
    for (const [rx, rz, sc] of rockCoords) {
      const rock = new THREE.Mesh(rockGeo, mountainMat);
      rock.position.set(rx, 8 * sc, rz);
      rock.scale.set(sc * 1.4, sc * 1.9, sc * 1.2);
      group.add(rock);
      colliders.push({ minX: rx - 10 * sc, maxX: rx + 10 * sc, minZ: rz - 10 * sc, maxZ: rz + 10 * sc });
    }
    const pines: Array<[number, number, number]> = [];
    for (let z = -190; z <= 140; z += 18) {
      pines.push([-22 - (Math.abs(z) % 16), z, 1.15], [22 + (Math.abs(z * 3) % 18), z, 1.25]);
    }
    placeTrees(pines);
  } else {
    // Express Highway / Drag Strip
    addRoad(0, -20, 32, 860, true);
    addClippingZone(0, -60, 14, 1.5);
    addClippingZone(0, -140, 14, 1.5);
    for (let z = -320; z <= 220; z += 40) {
      addLamp(-18.5, z, 0);
      addLamp(18.5, z, Math.PI);
    }
    // Overpass bridge
    addBuilding(0, -100, 68, 2.6, 12, concreteMat, false);
    const pilGeo = new THREE.BoxGeometry(3.2, 11, 8);
    geoms.push(pilGeo);
    for (const sx of [-22, 22]) {
      const pil = new THREE.Mesh(pilGeo, concreteMat);
      pil.position.set(sx, 5.5, -100);
      group.add(pil);
      colliders.push({ minX: sx - 2, maxX: sx + 2, minZ: -104, maxZ: -96 });
    }
    const bridgeDeck = group.children[group.children.length - 3] as THREE.Mesh;
    bridgeDeck.position.y = 10.5;
  }

  // Dynamic mode markers (drag gantry / parking bay / checkpoints)
  const markerGroup = new THREE.Group();
  group.add(markerGroup);

  const dispose = () => {
    for (const g of geoms) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    group,
    colliders,
    clippingZones,
    lampLights,
    markerGroup,
    meta,
    dispose,
  };
}
