import * as THREE from 'three';
import {
  createBrakeRotorTexture,
  createHeadlightTexture,
  createHoneycombGrilleTexture,
  createSideWindowGlassTexture,
  createSoftHeadlightPoolTexture,
  createTaillightTexture,
} from './carTextures';
import type { CarTuningConfig, RimDesignId } from './multiplayerTypes';
import {
  createCarbonFiberTexture,
  createContactShadowTexture,
  createLiveryTexture,
  createTireTreadTexture,
  createUzbekPlateTexture,
} from './textures';
import type { VehicleSpec } from './vehicles';

export interface BuiltCarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: Array<{
    pivot: THREE.Group;
    spin: THREE.Group;
    radius: number;
    isFront: boolean;
    isLeft: boolean;
    basePos: THREE.Vector3;
  }>;
  leftDoorPivot: THREE.Group | null;
  rightDoorPivot: THREE.Group | null;
  headlightMeshes: THREE.Mesh[];
  headlightBeams: THREE.Mesh[];
  taillightMeshes: THREE.Mesh[];
  brakeMeshes: THREE.Mesh[];
  underglowMesh: THREE.Mesh | null;
  contactShadow: THREE.Mesh;
  plateTextures: THREE.Texture[];
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
  applyHeadlights: (on: boolean) => void;
  applyBraking: (on: boolean) => void;
  applyDoors: (openAmount: number) => void;
  applyDamage: (amount: number) => void;
  dispose: () => void;
}

const sharedContactShadow = createContactShadowTexture();
const sharedTireTread = createTireTreadTexture();
const sharedCarbonTex = createCarbonFiberTexture(8);
const sharedSideGlassTex = createSideWindowGlassTexture();
const sharedHeadlightPoolTex = createSoftHeadlightPoolTexture();

interface LoftStation {
  z: number; // -halfL (front) .. +halfL (rear)
  yBottom: number;
  yLowerMid: number;
  yBelt: number;
  yTop: number;
  wBottom: number;
  wMid: number;
  wBelt: number;
  wTop: number;
}

/**
 * Smoothly resamples longitudinal stations using Catmull-Rom interpolation
 * so hood slopes, fastback arches, and fender swells have zero faceting.
 */
function smoothStations(raw: LoftStation[], targetCount: number): LoftStation[] {
  if (raw.length < 3) return raw;
  const ts = raw.map((_, i) => i / (raw.length - 1));
  const curveZ = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.z)));
  const curveYB = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.yBottom)));
  const curveYM = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.yLowerMid)));
  const curveYBt = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.yBelt)));
  const curveYT = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.yTop)));
  const curveWB = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.wBottom)));
  const curveWM = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.wMid)));
  const curveWBt = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.wBelt)));
  const curveWT = new THREE.SplineCurve(raw.map((s, i) => new THREE.Vector2(ts[i], s.wTop)));

  const out: LoftStation[] = [];
  for (let i = 0; i < targetCount; i++) {
    const u = i / (targetCount - 1);
    const yBottom = curveYB.getPoint(u).y;
    const yBelt = Math.max(yBottom + 0.05, curveYBt.getPoint(u).y);
    const yTop = Math.max(yBelt + 0.01, curveYT.getPoint(u).y);
    const yLowerMid = THREE.MathUtils.clamp(curveYM.getPoint(u).y, yBottom + 0.02, yBelt - 0.01);
    out.push({
      z: curveZ.getPoint(u).y,
      yBottom,
      yLowerMid,
      yBelt,
      yTop,
      wBottom: Math.max(0.25, curveWB.getPoint(u).y),
      wMid: Math.max(0.28, curveWM.getPoint(u).y),
      wBelt: Math.max(0.26, curveWBt.getPoint(u).y),
      wTop: Math.max(0.22, curveWT.getPoint(u).y),
    });
  }
  return out;
}

/**
 * Generates a mathematically verified, WATERTIGHT, OUTWARD-FACING lofted hull mesh!
 * Cross-section ring winds CCW around +Z (looking from rear toward front):
 *   side (+X): tangent +Y, longitudinal +Z -> (+Y) x (+Z) = +X (OUTWARD!)
 *   side triangle: (v0, v1, v2) and (v0, v2, v3) where v0=a[j], v1=a[j+1], v2=b[j+1], v3=b[j]
 *   front cap (-Z): (center, jNext, j) -> (-Z OUTWARD!)
 *   rear cap  (+Z): (center, j, jNext) -> (+Z OUTWARD!)
 * Also runs a signed-volume check to guarantee normals ALWAYS face outward.
 */
function buildLoftedHullGeometry(
  stations: LoftStation[],
  geoms: THREE.BufferGeometry[],
  crownBoost = 0.032
): THREE.BufferGeometry {
  const ringPoints = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < stations.length; i++) {
    const s = stations[i];
    const vCoord = i / Math.max(1, stations.length - 1);
    const hDiff = s.yTop - s.yBelt;
    const yCrown = s.yTop + (hDiff > 0.08 ? crownBoost * 1.35 : crownBoost);
    const yShoulder = s.yTop + (hDiff > 0.08 ? crownBoost * 0.65 : crownBoost * 0.55);
    const yMidLo = s.yBottom + (s.yLowerMid - s.yBottom) * 0.52;
    const yUpperCrease = s.yLowerMid + (s.yBelt - s.yLowerMid) * 0.58;
    const wCrease = s.wMid * 1.015;

    const ring: Array<[number, number]> = [
      [0, s.yBottom],                        // 0: bottom center
      [s.wBottom * 0.88, s.yBottom + 0.008], // 1: right floor pan
      [s.wBottom, yMidLo],                   // 2: right tucked rocker sill
      [s.wMid, s.yLowerMid],                 // 3: right lower bulge / flare
      [wCrease, yUpperCrease],               // 4: right crisp body crease
      [s.wBelt, s.yBelt],                    // 5: right beltline sill
      [s.wTop, s.yTop],                      // 6: right shoulder / roof edge
      [s.wTop * 0.52, yShoulder],            // 7: right hood/roof dome
      [0, yCrown],                           // 8: top center crown
      [-s.wTop * 0.52, yShoulder],           // 9: left hood/roof dome
      [-s.wTop, s.yTop],                     // 10: left shoulder / roof edge
      [-s.wBelt, s.yBelt],                   // 11: left beltline sill
      [-wCrease, yUpperCrease],              // 12: left crisp body crease
      [-s.wMid, s.yLowerMid],                // 13: left lower bulge / flare
      [-s.wBottom, yMidLo],                  // 14: left tucked rocker sill
      [-s.wBottom * 0.88, s.yBottom + 0.008], // 15: left floor pan
    ];

    for (let j = 0; j < ringPoints; j++) {
      positions.push(ring[j][0], ring[j][1], s.z);
      uvs.push(j / ringPoints, vCoord);
    }
  }

  // Side quads — verified outward normals!
  for (let i = 0; i < stations.length - 1; i++) {
    const a0 = i * ringPoints;
    const b0 = (i + 1) * ringPoints;
    for (let j = 0; j < ringPoints; j++) {
      const jNext = (j + 1) % ringPoints;
      const v0 = a0 + j;
      const v1 = a0 + jNext;
      const v2 = b0 + jNext;
      const v3 = b0 + j;
      indices.push(v0, v1, v2);
      indices.push(v0, v2, v3);
    }
  }

  // Front cap (-Z outward)
  const frontCenterIdx = positions.length / 3;
  const fS = stations[0];
  positions.push(0, (fS.yBottom + fS.yTop) * 0.5, fS.z - 0.015);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPoints; j++) {
    const jNext = (j + 1) % ringPoints;
    indices.push(frontCenterIdx, jNext, j);
  }

  // Rear cap (+Z outward)
  const rearCenterIdx = positions.length / 3;
  const rS = stations[stations.length - 1];
  const rBase = (stations.length - 1) * ringPoints;
  positions.push(0, (rS.yBottom + rS.yTop) * 0.5, rS.z + 0.015);
  uvs.push(0.5, 0.5);
  for (let j = 0; j < ringPoints; j++) {
    const jNext = (j + 1) % ringPoints;
    indices.push(rearCenterIdx, rBase + j, rBase + jNext);
  }

  // Signed volume sanity check — guarantee outward normals ALWAYS!
  let vol = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] * 3;
    const ib = indices[i + 1] * 3;
    const ic = indices[i + 2] * 3;
    const ax = positions[ia], ay = positions[ia + 1], az = positions[ia + 2];
    const bx = positions[ib], by = positions[ib + 1], bz = positions[ib + 2];
    const cx = positions[ic], cy = positions[ic + 1], cz = positions[ic + 2];
    vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  if (vol < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const tmp = indices[i + 1];
      indices[i + 1] = indices[i + 2];
      indices[i + 2] = tmp;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geoms.push(geo);
  return geo;
}

/**
 * Builds lower sculpted body shell (below beltline) cleanly separated from greenhouse cabin!
 */
function buildLowerBodyStations(
  spec: VehicleSpec,
  clearance: number,
  beltY: number,
  frontAxleZ: number,
  rearAxleZ: number
): LoftStation[] {
  const halfL = spec.length / 2;
  const halfW = spec.width / 2;
  const nose = -halfL;
  const isMalibu = spec.archetype === 'malibu-xl' || spec.archetype === 'malibu';
  const isVan = spec.archetype === 'van-micro';
  const isTruck = spec.archetype === 'truck-micro';
  const isSuv = spec.archetype.startsWith('suv');

  const flareAt = (z: number) => {
    const dF = Math.abs(z - frontAxleZ);
    const dR = Math.abs(z - rearAxleZ);
    const r = spec.wheelRadius * 1.48;
    const f = Math.max(0, 1 - dF / r);
    const rr = Math.max(0, 1 - dR / r);
    return Math.max(f * f, rr * rr) * (isSuv ? 0.055 : isMalibu ? 0.048 : 0.036);
  };

  // [t, yBot, yBelt, wScale]
  const rawPts: Array<[number, number, number, number]> = isVan
    ? [
        [0.00, clearance + 0.04, beltY - 0.14, 0.88],
        [0.04, clearance + 0.01, beltY - 0.02, 0.98],
        [0.18, clearance, beltY, 1.00],
        [0.85, clearance, beltY, 1.00],
        [0.96, clearance + 0.01, beltY - 0.01, 0.97],
        [1.00, clearance + 0.05, beltY - 0.08, 0.90],
      ]
    : isTruck
    ? [
        [0.00, clearance + 0.04, beltY - 0.12, 0.88],
        [0.05, clearance + 0.01, beltY - 0.01, 0.98],
        [0.42, clearance, beltY, 1.00],
        [0.48, clearance, clearance + 0.34, 0.98],
        [0.98, clearance + 0.02, clearance + 0.34, 0.97],
        [1.00, clearance + 0.05, clearance + 0.28, 0.92],
      ]
    : isMalibu
    ? [
        [0.00, clearance + 0.04, beltY - 0.27, 0.72], // sharp pointed nose!
        [0.03, clearance + 0.01, beltY - 0.20, 0.88],
        [0.08, clearance, beltY - 0.13, 0.96],
        [0.18, clearance, beltY - 0.06, 1.00], // long sweeping hood
        [0.30, clearance, beltY, 1.00],        // base of windshield
        [0.52, clearance, beltY + 0.03, 1.00],
        [0.74, clearance, beltY + 0.06, 0.99], // muscular rising rear haunch!
        [0.89, clearance + 0.01, beltY + 0.07, 0.95], // crisp short fastback trunk deck
        [0.97, clearance + 0.03, beltY - 0.01, 0.89],
        [1.00, clearance + 0.07, beltY - 0.09, 0.78],
      ]
    : isSuv
    ? [
        [0.00, clearance + 0.06, beltY - 0.16, 0.80],
        [0.04, clearance + 0.01, beltY - 0.07, 0.93],
        [0.15, clearance, beltY, 0.99],
        [0.30, clearance, beltY + 0.03, 1.00],
        [0.80, clearance, beltY + 0.05, 1.00],
        [0.95, clearance + 0.02, beltY + 0.02, 0.95],
        [1.00, clearance + 0.07, beltY - 0.08, 0.85],
      ]
    : [
        [0.00, clearance + 0.04, beltY - 0.22, 0.75],
        [0.04, clearance + 0.01, beltY - 0.12, 0.91],
        [0.14, clearance, beltY - 0.04, 0.98],
        [0.27, clearance, beltY, 1.00],
        [0.64, clearance, beltY + 0.03, 1.00],
        [0.84, clearance, beltY + 0.04, 0.97],
        [0.96, clearance + 0.02, beltY - 0.01, 0.91],
        [1.00, clearance + 0.06, beltY - 0.08, 0.81],
      ];

  const stations: LoftStation[] = rawPts.map(([t, yB, yBt, ws]) => {
    const z = nose + spec.length * t;
    const fl = flareAt(z);
    return {
      z,
      yBottom: yB,
      yLowerMid: yB + (yBt - yB) * 0.44,
      yBelt: yBt,
      yTop: yBt + (isMalibu ? 0.045 : 0.035),
      wBottom: halfW * ws * 0.89,
      wMid: halfW * ws + fl,
      wBelt: halfW * ws * 0.935,
      wTop: halfW * ws * 0.86,
    };
  });

  return smoothStations(stations, isTruck ? 18 : 22);
}

/**
 * Builds sculpted upper cabin greenhouse (glass + raked windshield + fastback rear glass).
 */
function buildCabinStations(
  spec: VehicleSpec,
  beltY: number,
  roofY: number
): LoftStation[] {
  const halfL = spec.length / 2;
  const halfW = spec.width / 2;
  const nose = -halfL;
  const isMalibu = spec.archetype === 'malibu-xl' || spec.archetype === 'malibu';
  const isVan = spec.archetype === 'van-micro';
  const isTruck = spec.archetype === 'truck-micro';
  const isSuv = spec.archetype.startsWith('suv');
  const isHatch = spec.archetype === 'hatch-compact' || spec.archetype === 'hatch-micro';

  // [t, yBase, yTop, wScale]
  const rawPts: Array<[number, number, number, number]> = isVan
    ? [
        [0.06, beltY - 0.02, beltY + 0.04, 0.90],
        [0.16, beltY - 0.01, roofY - 0.03, 0.95],
        [0.65, beltY - 0.01, roofY, 0.96],
        [0.93, beltY - 0.01, roofY - 0.03, 0.94],
        [0.97, beltY - 0.02, beltY + 0.08, 0.89],
      ]
    : isTruck
    ? [
        [0.06, beltY - 0.02, beltY + 0.04, 0.89],
        [0.16, beltY - 0.01, roofY - 0.02, 0.94],
        [0.40, beltY - 0.01, roofY, 0.95],
        [0.44, beltY - 0.01, beltY + 0.04, 0.90],
      ]
    : isMalibu
    ? [
        [0.27, beltY - 0.02, beltY + 0.04, 0.89], // sleek low windshield base
        [0.39, beltY, roofY - 0.03, 0.91],
        [0.52, beltY + 0.02, roofY, 0.91],        // fastback peak
        [0.67, beltY + 0.03, roofY - 0.06, 0.90],
        [0.83, beltY + 0.04, beltY + 0.14, 0.86], // long sweeping fastback C-pillar!
        [0.87, beltY + 0.03, beltY + 0.05, 0.82],
      ]
    : isSuv
    ? [
        [0.25, beltY, beltY + 0.05, 0.92],
        [0.37, beltY + 0.01, roofY - 0.02, 0.94],
        [0.72, beltY + 0.02, roofY, 0.94],
        [0.88, beltY + 0.02, roofY - 0.05, 0.91],
        [0.95, beltY, beltY + 0.08, 0.86],
      ]
    : isHatch
    ? [
        [0.23, beltY - 0.01, beltY + 0.04, 0.90],
        [0.36, beltY + 0.01, roofY - 0.02, 0.92],
        [0.70, beltY + 0.02, roofY, 0.92],
        [0.90, beltY + 0.01, roofY - 0.08, 0.89],
        [0.95, beltY - 0.01, beltY + 0.08, 0.84],
      ]
    : [
        [0.25, beltY - 0.01, beltY + 0.04, 0.90],
        [0.38, beltY + 0.01, roofY - 0.02, 0.92],
        [0.62, beltY + 0.02, roofY, 0.92],
        [0.78, beltY + 0.02, beltY + 0.15, 0.88],
        [0.84, beltY + 0.01, beltY + 0.05, 0.84],
      ];

  const tumble = isSuv ? 0.83 : isMalibu ? 0.77 : isVan ? 0.88 : 0.80;

  const stations: LoftStation[] = rawPts.map(([t, yB, yT, ws]) => ({
    z: nose + spec.length * t,
    yBottom: yB,
    yLowerMid: yB + (yT - yB) * 0.35,
    yBelt: yB + (yT - yB) * 0.72,
    yTop: yT,
    wBottom: halfW * ws * 0.925,
    wMid: halfW * ws * 0.90,
    wBelt: halfW * ws * (tumble + 0.06),
    wTop: halfW * ws * tumble,
  }));

  return smoothStations(stations, 16);
}

function createPaintMaterial(tuning: CarTuningConfig): { mat: THREE.MeshPhysicalMaterial; tex: THREE.Texture | null } {
  const liveryTex = createLiveryTexture(tuning.livery, tuning.paintColor, tuning.liveryColor);
  const color = liveryTex ? new THREE.Color('#FFFFFF') : new THREE.Color(tuning.paintColor);

  let metalness = 0.72;
  let roughness = 0.15;
  let clearcoat = 1.0;
  let clearcoatRoughness = 0.04;
  let iridescence = 0;

  if (tuning.paintFinish === 'matte') {
    metalness = 0.18;
    roughness = 0.62;
    clearcoat = 0.08;
    clearcoatRoughness = 0.65;
  } else if (tuning.paintFinish === 'gloss') {
    metalness = 0.42;
    roughness = 0.12;
    clearcoat = 1.0;
    clearcoatRoughness = 0.03;
  } else if (tuning.paintFinish === 'metallic') {
    metalness = 0.88;
    roughness = 0.18;
    clearcoat = 1.0;
    clearcoatRoughness = 0.04;
  } else if (tuning.paintFinish === 'pearl') {
    metalness = 0.75;
    roughness = 0.14;
    clearcoat = 1.0;
    clearcoatRoughness = 0.03;
    iridescence = 0.68;
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color,
    map: liveryTex ?? undefined,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness,
    iridescence,
    iridescenceIOR: 1.4,
    envMapIntensity: 1.9,
  });
  return { mat, tex: liveryTex };
}

function buildMachinedAlloyRim(
  design: RimDesignId,
  rimRadius: number,
  width: number,
  rimMat: THREE.Material,
  darkBarrelMat: THREE.Material,
  geoms: THREE.BufferGeometry[]
): THREE.Group {
  const g = new THREE.Group();

  // Outer machined bright alloy lip
  const lipGeo = new THREE.TorusGeometry(rimRadius * 0.96, 0.019, 14, 36);
  lipGeo.rotateY(Math.PI / 2);
  geoms.push(lipGeo);
  const lip = new THREE.Mesh(lipGeo, rimMat);
  lip.position.x = width * 0.43;
  g.add(lip);

  // Dark gunmetal inner barrel
  const barrelGeo = new THREE.CylinderGeometry(rimRadius * 0.93, rimRadius * 0.93, width * 0.86, 32, 1, true);
  barrelGeo.rotateZ(Math.PI / 2);
  geoms.push(barrelGeo);
  g.add(new THREE.Mesh(barrelGeo, darkBarrelMat));

  // Inner backing disc for realistic dark wheel depth
  const backGeo = new THREE.CircleGeometry(rimRadius * 0.91, 28);
  backGeo.rotateY(Math.PI / 2);
  geoms.push(backGeo);
  const back = new THREE.Mesh(backGeo, darkBarrelMat);
  back.position.x = width * 0.05;
  g.add(back);

  // Center hub
  const hubGeo = new THREE.CylinderGeometry(rimRadius * 0.22, rimRadius * 0.26, width * 0.36, 20);
  hubGeo.rotateZ(Math.PI / 2);
  geoms.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  hub.position.x = width * 0.26;
  g.add(hub);

  // 5 Lug nuts
  const lugGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.032, 6);
  lugGeo.rotateZ(Math.PI / 2);
  geoms.push(lugGeo);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, darkBarrelMat);
    lug.position.set(width * 0.43, Math.sin(a) * rimRadius * 0.145, Math.cos(a) * rimRadius * 0.145);
    g.add(lug);
  }

  // Gold center cap Chevrolet emblem
  const capGeo = new THREE.CylinderGeometry(rimRadius * 0.068, rimRadius * 0.068, 0.016, 14);
  capGeo.rotateZ(Math.PI / 2);
  geoms.push(capGeo);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xd9b04a, metalness: 0.92, roughness: 0.18 });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.x = width * 0.44;
  g.add(cap);

  if (design === 'steel') {
    const discGeo = new THREE.CylinderGeometry(rimRadius * 0.90, rimRadius * 0.90, 0.038, 28);
    discGeo.rotateZ(Math.PI / 2);
    geoms.push(discGeo);
    const disc = new THREE.Mesh(discGeo, rimMat);
    disc.position.x = width * 0.32;
    g.add(disc);
  } else {
    const pairs = design === 'split-5' ? 5 : design === 'mesh-bbs' ? 6 : design === 'deep-dish' ? 5 : 8;
    const isSplit = design === 'split-5' || design === 'mesh-bbs';
    const spokeW = design === 'mesh-bbs' ? 0.022 : design === 'split-5' ? 0.03 : 0.046;
    const spokeGeo = new THREE.BoxGeometry(0.038, rimRadius * 0.80, spokeW);
    geoms.push(spokeGeo);

    for (let i = 0; i < pairs; i++) {
      const baseA = (i / pairs) * Math.PI * 2;
      const offsets = isSplit ? [-0.135, 0.135] : [0];
      for (const off of offsets) {
        const a = baseA + off;
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        const rMid = rimRadius * 0.56;
        sp.position.set(
          design === 'deep-dish' ? width * 0.18 : width * 0.36,
          Math.sin(a) * rMid,
          Math.cos(a) * rMid
        );
        sp.rotation.x = -a + (design === 'turbine' ? 0.36 : off * 1.15);
        g.add(sp);
      }
    }
  }

  return g;
}

export function buildVehicleMesh(
  spec: VehicleSpec,
  tuning: CarTuningConfig,
  isLowDetail = false
): BuiltCarRig {
  const geoms: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const root = new THREE.Group();
  root.name = `vehicle_${spec.id}`;
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const halfL = spec.length / 2;
  const halfW = spec.width / 2;
  const wheelY = spec.wheelRadius;
  const clearance = Math.max(0.08, spec.groundClearance + tuning.rideHeight * 0.65);
  const beltY = spec.groundClearance + (spec.height - spec.groundClearance) * (spec.archetype.startsWith('suv') ? 0.57 : spec.archetype === 'van-micro' ? 0.50 : 0.54);
  const roofY = spec.height + tuning.rideHeight * 0.55;
  const frontAxleZ = -(halfL - spec.frontOverhang);
  const rearAxleZ = frontAxleZ + spec.wheelbase;
  const noseZ = -halfL;
  const tailZ = halfL;

  const isMalibu = spec.archetype === 'malibu-xl' || spec.archetype === 'malibu';
  const isDamas = spec.id === 'damas';
  const isTruck = spec.archetype === 'truck-micro';
  const isSuv = spec.archetype.startsWith('suv');

  // --- MATERIALS ---
  const paintPack = createPaintMaterial(tuning);
  const paintMat = paintPack.mat;
  mats.push(paintMat);
  if (paintPack.tex) textures.push(paintPack.tex);

  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: sharedCarbonTex,
    color: 0xffffff,
    metalness: 0.35,
    roughness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const trimBlackMat = new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.45, metalness: 0.35 });
  const wheelArchMat = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.95, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.08, metalness: 0.98, envMapIntensity: 1.9 });
  const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.45 });
  const silverSkidMat = new THREE.MeshStandardMaterial({ color: 0xc2cbd6, roughness: 0.25, metalness: 0.82 });
  mats.push(carbonMat, trimBlackMat, wheelArchMat, chromeMat, redAccentMat, silverSkidMat);

  // Glossy curved automotive glass
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: sharedSideGlassTex,
    color: new THREE.Color().setScalar(Math.max(0.22, 0.78 * (1 - tuning.windowTint * 0.65))),
    metalness: 0.45,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.2,
  });
  mats.push(glassMat);

  // High-res Honeycomb Grille, Projector Headlights & Dual-Element Taillights
  const grilleTex = createHoneycombGrilleTexture(
    tuning.grille === 'blackout' || tuning.grille === 'mesh',
    tuning.grille === 'chrome',
    isDamas || isTruck
  );
  const hlTex = createHeadlightTexture(spec, tuning.headlights, true);
  const tlTex = createTaillightTexture(tuning.taillights);
  const rotorTex = createBrakeRotorTexture(tuning.brakeDisc);
  textures.push(grilleTex, hlTex, tlTex, rotorTex);

  const grilleMat = new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.34, metalness: 0.48 });
  const hlColor =
    tuning.headlights === 'electric-blue' ? 0x62beff :
    tuning.headlights === 'amber-drl' ? 0xffbe52 :
    tuning.headlights === 'halogen' ? 0xffe4b8 : 0xf4f9ff;
  const headlightMat = new THREE.MeshStandardMaterial({
    map: hlTex,
    emissiveMap: hlTex,
    emissive: new THREE.Color(hlColor),
    emissiveIntensity: 2.2,
    roughness: 0.06,
    metalness: 0.2,
  });
  const drlMat = new THREE.MeshBasicMaterial({ color: hlColor });
  const taillightMat = new THREE.MeshStandardMaterial({
    map: tlTex,
    emissiveMap: tlTex,
    emissive: new THREE.Color(0xff2630),
    emissiveIntensity: 1.45,
    roughness: 0.1,
    metalness: 0.15,
  });
  mats.push(grilleMat, headlightMat, drlMat, taillightMat);

  const headlightMeshes: THREE.Mesh[] = [];
  const headlightBeams: THREE.Mesh[] = [];
  const taillightMeshes: THREE.Mesh[] = [];
  const brakeMeshes: THREE.Mesh[] = [];

  // --- 1. VERIFIED OUTWARD-FACING SCULPTED LOWER BODY SHELL ---
  const lowerStations = buildLowerBodyStations(spec, clearance, beltY, frontAxleZ, rearAxleZ);
  const lowerGeo = buildLoftedHullGeometry(lowerStations, geoms, 0.036);
  const lowerMesh = new THREE.Mesh(lowerGeo, paintMat);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  bodyGroup.add(lowerMesh);

  // Subtle dark lower rocker trim panel along the bottom edge
  const rockerGeo = new THREE.BoxGeometry(spec.width * 0.94, 0.065, spec.wheelbase - spec.wheelRadius * 1.9);
  geoms.push(rockerGeo);
  const rocker = new THREE.Mesh(rockerGeo, trimBlackMat);
  rocker.position.set(0, clearance + 0.04, (frontAxleZ + rearAxleZ) / 2);
  bodyGroup.add(rocker);

  // Individual dark wheel-well backing cavities & upper fender lips (rims remain 100% unobstructed!)
  const archR = spec.wheelRadius * 1.07;
  const linerWidth = spec.wheelWidth * 0.72;
  const linerGeo = new THREE.CylinderGeometry(archR, archR, linerWidth, 24, 1, true, 0, Math.PI);
  linerGeo.rotateZ(Math.PI / 2); // axis -> X, theta=0..PI (+X) -> TOP (+Y)!
  geoms.push(linerGeo);

  const innerWallGeo = new THREE.CircleGeometry(archR, 24);
  innerWallGeo.rotateY(Math.PI / 2); // faces +X
  geoms.push(innerWallGeo);

  const archLipGeo = new THREE.TorusGeometry(archR * 1.01, isSuv ? 0.046 : 0.024, 10, 26, Math.PI);
  archLipGeo.rotateY(Math.PI / 2);
  geoms.push(archLipGeo);

  wheelArchMat.side = THREE.DoubleSide;

  for (const s of [-1, 1]) {
    for (const az of [frontAxleZ, rearAxleZ]) {
      const liner = new THREE.Mesh(linerGeo, wheelArchMat);
      liner.position.set(s * (spec.trackWidth / 2 - spec.wheelWidth * 0.25), wheelY + 0.02, az);
      bodyGroup.add(liner);

      const wall = new THREE.Mesh(innerWallGeo, wheelArchMat);
      wall.position.set(s * (spec.trackWidth / 2 - spec.wheelWidth * 0.62), wheelY + 0.02, az);
      wall.rotation.y = s < 0 ? Math.PI : 0; // face outward toward tire
      bodyGroup.add(wall);

      const lip = new THREE.Mesh(archLipGeo, isSuv ? trimBlackMat : paintMat);
      lip.position.set(s * (halfW * 0.965), wheelY + 0.015, az);
      bodyGroup.add(lip);
    }
  }

  // --- 2. VERIFIED OUTWARD-FACING SCULPTED CABIN GREENHOUSE + PAINTED ROOF & PILLARS ---
  const cabinStations = buildCabinStations(spec, beltY, roofY);
  const cabinGeo = buildLoftedHullGeometry(cabinStations, geoms, 0.032);
  const cabinGlass = new THREE.Mesh(cabinGeo, glassMat);
  cabinGlass.castShadow = true;
  bodyGroup.add(cabinGlass);

  // Painted Roof Skin Cap sitting cleanly on top of the glass greenhouse
  const zCabStart = cabinStations[0].z;
  const zCabEnd = cabinStations[cabinStations.length - 1].z;
  const roofStations = cabinStations
    .filter((s) => s.yTop > roofY - 0.14)
    .map((s) => ({
      ...s,
      yBottom: s.yTop - 0.015,
      yLowerMid: s.yTop + 0.005,
      yBelt: s.yTop + 0.02,
      yTop: s.yTop + 0.03,
      wBottom: s.wTop * 1.04,
      wMid: s.wTop * 1.03,
      wBelt: s.wTop * 0.99,
      wTop: s.wTop * 0.94,
    }));
  if (roofStations.length >= 2) {
    const rGeo = buildLoftedHullGeometry(roofStations, geoms, 0.025);
    const roofMat =
      tuning.roof === 'panoramic' ? glassMat :
      tuning.roof === 'black' ? trimBlackMat : paintMat;
    const roofCap = new THREE.Mesh(rGeo, roofMat);
    roofCap.castShadow = true;
    bodyGroup.add(roofCap);
  }

  // Glossy window beltline surround trim (chrome on standard, gloss black on Redline!)
  const beltTrimMat = tuning.grille === 'blackout' || spec.id === 'malibu-2-xl' ? trimBlackMat : chromeMat;
  const stripGeo = new THREE.BoxGeometry(spec.width * 0.905, 0.026, Math.max(0.5, zCabEnd - zCabStart - 0.25));
  geoms.push(stripGeo);
  const strip = new THREE.Mesh(stripGeo, beltTrimMat);
  strip.position.set(0, beltY + 0.035, (zCabStart + zCabEnd) * 0.5);
  bodyGroup.add(strip);

  // Crisp angled B-pillar window divider
  const bpGeo = new THREE.BoxGeometry(spec.width * 0.875, Math.max(0.28, roofY - beltY - 0.06), 0.095);
  geoms.push(bpGeo);
  const bp = new THREE.Mesh(bpGeo, trimBlackMat);
  bp.position.set(0, (beltY + roofY) * 0.5, (zCabStart + zCabEnd) * 0.5 - 0.06);
  bodyGroup.add(bp);

  // Subtle side door window frame C-pillar trim accent
  if (spec.id === 'malibu-2-xl') {
    const badgeGeo = new THREE.BoxGeometry(0.015, 0.028, 0.22);
    geoms.push(badgeGeo);
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(badgeGeo, redAccentMat);
      b.position.set(s * (halfW * 0.995), beltY - 0.22, frontAxleZ + spec.wheelRadius + 0.34);
      bodyGroup.add(b);
    }
  }

  // Roof rack / rails
  if (tuning.roof === 'rack' || (isSuv && spec.archetype === 'suv-full')) {
    const railGeo = new THREE.BoxGeometry(0.052, 0.052, spec.length * 0.36);
    geoms.push(railGeo);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(railGeo, tuning.roof === 'rack' ? trimBlackMat : chromeMat);
      r.position.set(s * spec.width * 0.34, roofY + 0.075, spec.length * 0.06);
      bodyGroup.add(r);
    }
  }

  // Shark-fin antenna
  if (isMalibu || spec.archetype === 'sedan-modern' || isSuv) {
    const finGeo = new THREE.ConeGeometry(0.036, 0.095, 4);
    finGeo.scale(0.55, 1, 2.3);
    geoms.push(finGeo);
    const fin = new THREE.Mesh(finGeo, paintMat);
    fin.position.set(0, roofY + 0.072, zCabEnd - 0.42);
    bodyGroup.add(fin);
  }

  // Iconic Damas side stripe decal
  if (isDamas) {
    const stripeGeo = new THREE.BoxGeometry(spec.width * 1.01, 0.11, spec.length * 0.62);
    geoms.push(stripeGeo);
    const stripe = new THREE.Mesh(stripeGeo, redAccentMat);
    stripe.position.set(0, beltY - 0.16, 0.25);
    bodyGroup.add(stripe);
  }

  // Labo pickup cargo bed
  if (isTruck) {
    const bedLen = spec.length * 0.50;
    const bedZ = noseZ + spec.length * 0.72;
    const sideGeo = new THREE.BoxGeometry(0.06, 0.36, bedLen);
    geoms.push(sideGeo);
    for (const s of [-1, 1]) {
      const sd = new THREE.Mesh(sideGeo, paintMat);
      sd.position.set(s * (halfW * 0.90), clearance + 0.56, bedZ);
      bodyGroup.add(sd);
    }
    const tgGeo = new THREE.BoxGeometry(spec.width * 0.92, 0.36, 0.06);
    geoms.push(tgGeo);
    const tg = new THREE.Mesh(tgGeo, paintMat);
    tg.position.set(0, clearance + 0.56, tailZ - 0.05);
    bodyGroup.add(tg);
  }

  // Hood styling (Carbon / Vented)
  if (tuning.hood === 'carbon' || tuning.hood === 'vented') {
    const hGeo = new THREE.BoxGeometry(spec.width * 0.68, 0.028, spec.length * 0.22);
    geoms.push(hGeo);
    const hp = new THREE.Mesh(hGeo, tuning.hood === 'carbon' ? carbonMat : paintMat);
    hp.position.set(0, beltY - 0.03, noseZ + spec.length * 0.19);
    hp.rotation.x = 0.16;
    bodyGroup.add(hp);
    if (tuning.hood === 'vented') {
      const vGeo = new THREE.BoxGeometry(spec.width * 0.18, 0.036, spec.length * 0.09);
      geoms.push(vGeo);
      for (const s of [-1, 1]) {
        const vent = new THREE.Mesh(vGeo, trimBlackMat);
        vent.position.set(s * spec.width * 0.19, beltY - 0.012, noseZ + spec.length * 0.19);
        vent.rotation.x = 0.16;
        bodyGroup.add(vent);
      }
    }
  }

  // --- 3. SCULPTED FRONT BUMPER, HONEYCOMB GRILLE, BOWTIE, PROJECTOR HEADLIGHTS & BOOMERANG DRLs ---
  const fGrilleW = spec.width * (isSuv ? 0.64 : isMalibu ? 0.62 : isDamas || isTruck ? 0.84 : 0.56);
  const fGrilleH = isSuv ? 0.38 : isMalibu ? 0.30 : isDamas || isTruck ? 0.40 : 0.25;
  const fGrilleY = clearance + (beltY - clearance) * (isDamas || isTruck ? 0.36 : isMalibu ? 0.35 : 0.41);

  // Recessed dark bezel surrounding grille
  const bezelGeo = new THREE.BoxGeometry(fGrilleW + 0.06, fGrilleH + 0.04, 0.06);
  geoms.push(bezelGeo);
  const bezel = new THREE.Mesh(bezelGeo, trimBlackMat);
  bezel.position.set(0, fGrilleY, noseZ - 0.01);
  bodyGroup.add(bezel);

  // High-res honeycomb mesh panel flush on bezel front
  const fGrilleGeo = new THREE.PlaneGeometry(fGrilleW, fGrilleH);
  geoms.push(fGrilleGeo);
  const fGrille = new THREE.Mesh(fGrilleGeo, grilleMat);
  fGrille.position.set(0, fGrilleY, noseZ - 0.042);
  fGrille.rotation.y = Math.PI;
  bodyGroup.add(fGrille);

  // Signature horizontal upper wing bar separating upper & lower grille ports
  const barMat = tuning.grille === 'blackout' || spec.id === 'malibu-2-xl' ? trimBlackMat : chromeMat;
  const barGeo = new THREE.BoxGeometry(fGrilleW * 1.06, 0.036, 0.055);
  geoms.push(barGeo);
  const bar = new THREE.Mesh(barGeo, barMat);
  bar.position.set(0, fGrilleY + fGrilleH * 0.25, noseZ - 0.038);
  bodyGroup.add(bar);

  // Authentic Chevrolet Bowtie (Silver on Redline Malibu XL, Gold on others)
  const btMat = spec.id === 'malibu-2-xl'
    ? new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 })
    : new THREE.MeshStandardMaterial({ color: 0xe5b74d, metalness: 0.88, roughness: 0.22 });
  mats.push(btMat);
  const btH = new THREE.BoxGeometry(0.16, 0.04, 0.03);
  const btV = new THREE.BoxGeometry(0.055, 0.066, 0.03);
  geoms.push(btH, btV);
  const bt1 = new THREE.Mesh(btH, btMat);
  bt1.position.set(0, fGrilleY + fGrilleH * 0.26, noseZ - 0.062);
  const bt2 = new THREE.Mesh(btV, btMat);
  bt2.position.set(0, fGrilleY + fGrilleH * 0.26, noseZ - 0.062);
  bodyGroup.add(bt1, bt2);

  // Captiva / Equinox silver skid plate lip
  if (spec.id === 'captiva' || spec.id === 'equinox') {
    const skGeo = new THREE.BoxGeometry(spec.width * 0.62, 0.085, 0.14);
    geoms.push(skGeo);
    const sk = new THREE.Mesh(skGeo, silverSkidMat);
    sk.position.set(0, clearance + 0.05, noseZ + 0.01);
    bodyGroup.add(sk);
  }

  // Swept-back Wrap-Around Projector Headlights
  const hlW = spec.width * (isMalibu ? 0.27 : 0.22);
  const hlH = spec.headlightShape === 'sleek-led' ? 0.088 : 0.128;
  const hlGeo = new THREE.BoxGeometry(hlW, hlH, 0.18);
  geoms.push(hlGeo);
  const hlY = fGrilleY + fGrilleH * 0.36 + 0.025;

  // Ultra-smooth flat feathered ground light pool (ZERO hard polygon cone artifacts!)
  const poolGeo = new THREE.PlaneGeometry(4.6, 13.5);
  poolGeo.rotateX(-Math.PI / 2);
  geoms.push(poolGeo);
  const poolMat = new THREE.MeshBasicMaterial({
    map: sharedHeadlightPoolTex,
    color: hlColor,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  mats.push(poolMat);

  if (!isLowDetail) {
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(0, 0.045, noseZ - 6.8);
    root.add(pool);
    headlightBeams.push(pool);
  }

  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(hlGeo, headlightMat);
    hl.position.set(s * (halfW * 0.61), hlY, noseZ + 0.045);
    hl.rotation.y = s * -0.34;
    hl.rotation.z = s * 0.05;
    bodyGroup.add(hl);
    headlightMeshes.push(hl);

    // Lower diagonal boomerang LED fog/DRL vents on Malibu 2 XL & Onix
    if (isMalibu || spec.id === 'onix') {
      const pocketGeo = new THREE.BoxGeometry(0.28, 0.095, 0.08);
      const drlGeo = new THREE.BoxGeometry(0.24, 0.026, 0.06);
      geoms.push(pocketGeo, drlGeo);
      const pocket = new THREE.Mesh(pocketGeo, trimBlackMat);
      pocket.position.set(s * (halfW * 0.69), fGrilleY - 0.10, noseZ + 0.05);
      pocket.rotation.y = s * -0.36;
      const drl = new THREE.Mesh(drlGeo, drlMat);
      drl.position.set(s * (halfW * 0.69), fGrilleY - 0.09, noseZ + 0.025);
      drl.rotation.z = s * 0.36;
      drl.rotation.y = s * -0.36;
      bodyGroup.add(pocket, drl);
      headlightMeshes.push(drl);
    }
  }

  // Aggressive sculpted lower chin splitter lip
  const lipGeo = new THREE.BoxGeometry(
    spec.width * (tuning.frontBumper !== 'stock' ? 0.99 : 0.92),
    tuning.frontBumper !== 'stock' ? 0.044 : 0.032,
    tuning.frontBumper !== 'stock' ? 0.22 : 0.12
  );
  geoms.push(lipGeo);
  const lip = new THREE.Mesh(lipGeo, tuning.frontBumper === 'xl-aero' ? carbonMat : trimBlackMat);
  lip.position.set(0, clearance + 0.018, noseZ - 0.02);
  bodyGroup.add(lip);

  // Side skirts aero
  if (tuning.sideSkirts === 'aero') {
    const skGeo = new THREE.BoxGeometry(0.085, 0.042, spec.wheelbase - spec.wheelRadius * 2.1);
    geoms.push(skGeo);
    for (const s of [-1, 1]) {
      const sk = new THREE.Mesh(skGeo, carbonMat);
      sk.position.set(s * (halfW * 0.99), clearance + 0.02, (frontAxleZ + rearAxleZ) / 2);
      bodyGroup.add(sk);
    }
  }

  // --- 4. REAR FASCIA (Dual-Element Glowing Taillights, Diffuser, Exhausts, Spoiler) ---
  const tlW = spec.width * (isMalibu ? 0.30 : 0.24);
  const tlH = spec.taillightShape === 'vertical' ? 0.28 : 0.115;
  const tlY = isTruck ? clearance + 0.28 : beltY - 0.11;
  const tlGeo = new THREE.BoxGeometry(tlW, tlH, 0.11);
  geoms.push(tlGeo);
  for (const s of [-1, 1]) {
    const tl = new THREE.Mesh(tlGeo, taillightMat);
    tl.position.set(s * (halfW * 0.59), tlY, tailZ - 0.015);
    tl.rotation.y = s * 0.22;
    bodyGroup.add(tl);
    taillightMeshes.push(tl);
    brakeMeshes.push(tl);
  }

  // Rear black diffuser & chrome exhaust tips
  const diffGeo = new THREE.BoxGeometry(spec.width * 0.84, 0.15, 0.14);
  geoms.push(diffGeo);
  const diff = new THREE.Mesh(diffGeo, tuning.rearBumper === 'stock' ? trimBlackMat : carbonMat);
  diff.position.set(0, clearance + 0.08, tailZ - 0.025);
  bodyGroup.add(diff);

  const tipGeo = new THREE.CylinderGeometry(0.046, 0.052, 0.16, 18);
  tipGeo.rotateX(Math.PI / 2);
  geoms.push(tipGeo);
  const tipOffsets =
    tuning.exhaust === 'single' ? [spec.width * 0.28] :
    tuning.exhaust === 'dual-chrome' ? [-spec.width * 0.30, spec.width * 0.30] :
    [-spec.width * 0.34, -spec.width * 0.24, spec.width * 0.24, spec.width * 0.34];
  for (const tx of tipOffsets) {
    const tip = new THREE.Mesh(tipGeo, chromeMat);
    tip.position.set(tx, clearance + 0.075, tailZ + 0.032);
    bodyGroup.add(tip);
  }

  // Rear Spoiler
  if (tuning.spoiler !== 'none' && !isTruck) {
    if (tuning.spoiler === 'lip' || tuning.spoiler === 'ducktail') {
      const spGeo = new THREE.BoxGeometry(spec.width * 0.78, tuning.spoiler === 'ducktail' ? 0.095 : 0.042, 0.14);
      geoms.push(spGeo);
      const sp = new THREE.Mesh(spGeo, tuning.spoiler === 'ducktail' ? paintMat : carbonMat);
      sp.position.set(0, beltY + 0.09, tailZ - 0.12);
      sp.rotation.x = 0.26;
      bodyGroup.add(sp);
    } else if (tuning.spoiler === 'gt-wing') {
      const wingGeo = new THREE.BoxGeometry(spec.width * 0.96, 0.038, 0.26);
      const standGeo = new THREE.BoxGeometry(0.035, 0.28, 0.12);
      geoms.push(wingGeo, standGeo);
      const wing = new THREE.Mesh(wingGeo, carbonMat);
      wing.position.set(0, beltY + 0.34, tailZ - 0.14);
      wing.rotation.x = 0.12;
      bodyGroup.add(wing);
      for (const s of [-1, 1]) {
        const st = new THREE.Mesh(standGeo, trimBlackMat);
        st.position.set(s * spec.width * 0.25, beltY + 0.20, tailZ - 0.14);
        bodyGroup.add(st);
      }
    }
  }

  // --- 5. UZBEK LICENSE PLATES ---
  const plateTex = createUzbekPlateTexture(tuning.plateRegion, tuning.plateText);
  textures.push(plateTex);
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.32, metalness: 0.22 });
  mats.push(plateMat);
  const plateGeo = new THREE.BoxGeometry(0.48, 0.105, 0.016);
  geoms.push(plateGeo);

  const fp = new THREE.Mesh(plateGeo, plateMat);
  fp.position.set(0, Math.max(clearance + 0.16, fGrilleY - 0.06), noseZ - 0.056);
  fp.rotation.y = Math.PI;
  bodyGroup.add(fp);

  const rp = new THREE.Mesh(plateGeo, plateMat);
  rp.position.set(0, Math.max(clearance + 0.36, beltY - 0.22), tailZ + 0.035);
  bodyGroup.add(rp);

  // --- 6. ARTICULATED DOORS, MIRRORS, REDLINE STRIPES & SEATS ---
  const mirrorMat = tuning.mirrors === 'carbon' ? carbonMat : paintMat;
  const mirrorGeo = new THREE.BoxGeometry(0.21, 0.092, 0.13);
  const stalkGeo = new THREE.BoxGeometry(0.11, 0.04, 0.055);
  geoms.push(mirrorGeo, stalkGeo);

  let leftDoorPivot: THREE.Group | null = null;
  let rightDoorPivot: THREE.Group | null = null;

  if (!isLowDetail) {
    const doorLen = Math.min(1.12, spec.wheelbase * 0.40);
    const handleGeo = new THREE.BoxGeometry(0.042, 0.028, 0.16);
    geoms.push(handleGeo);
    const doorHingeZ = noseZ + spec.length * (spec.hoodLengthRatio + 0.02);

    const makeMirror = (side: -1 | 1) => {
      const m = new THREE.Group();
      const stalk = new THREE.Mesh(stalkGeo, trimBlackMat);
      stalk.position.set(-side * 0.08, -0.02, 0.01);
      m.add(stalk);
      const cap = new THREE.Mesh(mirrorGeo, mirrorMat);
      m.add(cap);
      if (spec.id === 'malibu-2-xl') {
        const redGeo = new THREE.BoxGeometry(0.19, 0.024, 0.022);
        geoms.push(redGeo);
        const red = new THREE.Mesh(redGeo, redAccentMat);
        red.position.set(0, -0.012, -0.062);
        m.add(red);
      }
      m.position.set(side * 0.15, beltY + 0.025, 0.16);
      return m;
    };

    leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-halfW * 0.94, 0, doorHingeZ);
    const lHandle = new THREE.Mesh(handleGeo, paintMat);
    lHandle.position.set(-0.042, beltY - 0.10, doorLen * 0.78);
    leftDoorPivot.add(lHandle);
    leftDoorPivot.add(makeMirror(-1));
    bodyGroup.add(leftDoorPivot);

    rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(halfW * 0.94, 0, doorHingeZ);
    const rHandle = new THREE.Mesh(handleGeo, paintMat);
    rHandle.position.set(0.042, beltY - 0.10, doorLen * 0.78);
    rightDoorPivot.add(rHandle);
    rightDoorPivot.add(makeMirror(1));
    bodyGroup.add(rightDoorPivot);

    for (const s of [-1, 1]) {
      const rh = new THREE.Mesh(handleGeo, paintMat);
      rh.position.set(s * (halfW * 0.955), beltY - 0.08, doorHingeZ + doorLen + 0.56);
      bodyGroup.add(rh);
    }

    // Subtle interior seats visible behind glass
    const seatMat = new THREE.MeshStandardMaterial({ color: tuning.seatColor, roughness: 0.8 });
    mats.push(seatMat);
    const seatGeo = new THREE.BoxGeometry(0.42, 0.52, 0.36);
    geoms.push(seatGeo);
    for (const s of [-1, 1]) {
      const seat = new THREE.Mesh(seatGeo, seatMat);
      seat.position.set(s * spec.width * 0.22, clearance + 0.48, doorHingeZ + 0.55);
      bodyGroup.add(seat);
    }
  } else {
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(mirrorGeo, mirrorMat);
      m.position.set(s * (halfW + 0.06), beltY + 0.03, noseZ + spec.length * 0.33);
      bodyGroup.add(m);
    }
  }

  // --- 7. UNDERGLOW ---
  let underglowMesh: THREE.Mesh | null = null;
  if (tuning.underglowEnabled) {
    const ugGeo = new THREE.PlaneGeometry(spec.width * 1.18, spec.length * 0.86);
    ugGeo.rotateX(-Math.PI / 2);
    geoms.push(ugGeo);
    const ugMat = new THREE.MeshBasicMaterial({
      color: tuning.underglowColor,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    mats.push(ugMat);
    underglowMesh = new THREE.Mesh(ugGeo, ugMat);
    underglowMesh.position.y = 0.048;
    root.add(underglowMesh);
  }

  // --- 8. REALISTIC MACHINED ALLOY WHEELS + DRILLED ROTORS + BREMBO CALIPERS ---
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15181c,
    map: sharedTireTread,
    roughness: 0.86,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: tuning.rimColor,
    metalness: 0.94,
    roughness: 0.14,
    envMapIntensity: 1.85,
  });
  const darkBarrelMat = new THREE.MeshStandardMaterial({ color: 0x151920, metalness: 0.72, roughness: 0.38 });
  const rotorMat = new THREE.MeshStandardMaterial({ map: rotorTex, metalness: 0.86, roughness: 0.25 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: tuning.caliperColor, metalness: 0.45, roughness: 0.26 });
  mats.push(tireMat, rimMat, darkBarrelMat, rotorMat, caliperMat);

  const rimScaleFactor = tuning.rimSize / spec.defaultRimSize;
  const effRadius = spec.wheelRadius * (0.91 + (tuning.tireProfile - 0.3) * 0.26);
  const rimRadius = Math.min(effRadius * 0.80, effRadius * 0.69 * rimScaleFactor);
  const effWidth = spec.wheelWidth * tuning.wheelWidth;

  const tireGeo = new THREE.CylinderGeometry(effRadius, effRadius, effWidth, 36);
  tireGeo.rotateZ(Math.PI / 2);
  geoms.push(tireGeo);

  const shoulderGeo = new THREE.TorusGeometry(effRadius * 0.935, 0.036, 12, 34);
  shoulderGeo.rotateY(Math.PI / 2);
  geoms.push(shoulderGeo);

  const rotorGeo = new THREE.CylinderGeometry(rimRadius * 0.75, rimRadius * 0.75, 0.034, 24);
  rotorGeo.rotateZ(Math.PI / 2);
  geoms.push(rotorGeo);

  const caliperGeo = new THREE.BoxGeometry(0.072, rimRadius * 0.42, rimRadius * 0.28);
  geoms.push(caliperGeo);

  const wheelDefs = [
    { x: -spec.trackWidth / 2 - tuning.wheelOffset, z: frontAxleZ, isFront: true, isLeft: true },
    { x: spec.trackWidth / 2 + tuning.wheelOffset, z: frontAxleZ, isFront: true, isLeft: false },
    { x: -spec.trackWidth / 2 - tuning.wheelOffset, z: rearAxleZ, isFront: false, isLeft: true },
    { x: spec.trackWidth / 2 + tuning.wheelOffset, z: rearAxleZ, isFront: false, isLeft: false },
  ];

  const wheels: BuiltCarRig['wheels'] = [];
  for (const def of wheelDefs) {
    const pivot = new THREE.Group();
    const camberRad = THREE.MathUtils.degToRad(def.isFront ? tuning.frontCamber : tuning.rearCamber);
    const basePos = new THREE.Vector3(def.x, effRadius, def.z);
    pivot.position.copy(basePos);

    const camberHolder = new THREE.Group();
    camberHolder.rotation.z = def.isLeft ? camberRad : -camberRad;
    pivot.add(camberHolder);

    const cal = new THREE.Mesh(caliperGeo, caliperMat);
    cal.position.set(def.isLeft ? -effWidth * 0.14 : effWidth * 0.14, 0, -rimRadius * 0.54);
    camberHolder.add(cal);

    const spin = new THREE.Group();
    camberHolder.add(spin);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    spin.add(tire);

    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(shoulderGeo, tireMat);
      sh.position.x = side * (effWidth * 0.42);
      spin.add(sh);
    }

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = def.isLeft ? -effWidth * 0.11 : effWidth * 0.11;
    spin.add(rotor);

    const rim = buildMachinedAlloyRim(tuning.rimDesign, rimRadius, effWidth, rimMat, darkBarrelMat, geoms);
    if (def.isLeft) rim.rotation.y = Math.PI;
    spin.add(rim);

    root.add(pivot);
    wheels.push({ pivot, spin, radius: effRadius, isFront: def.isFront, isLeft: def.isLeft, basePos });
  }

  // Ground contact shadow directly underneath chassis & tires
  const shGeo = new THREE.PlaneGeometry(spec.width * 1.52, spec.length * 1.28);
  shGeo.rotateX(-Math.PI / 2);
  geoms.push(shGeo);
  const shMat = new THREE.MeshBasicMaterial({
    map: sharedContactShadow,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  mats.push(shMat);
  const contactShadow = new THREE.Mesh(shGeo, shMat);
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  const applyHeadlights = (on: boolean) => {
    headlightMat.emissiveIntensity = on ? 2.6 : 0.15;
    drlMat.color.setHex(on ? hlColor : 0x566375);
    for (const b of headlightBeams) b.visible = on;
  };
  const applyBraking = (on: boolean) => {
    taillightMat.emissiveIntensity = on ? 3.8 : 1.35;
  };
  const applyDoors = (openAmount: number) => {
    const a = openAmount * 0.95;
    if (leftDoorPivot) leftDoorPivot.rotation.y = -a;
    if (rightDoorPivot) rightDoorPivot.rotation.y = a;
  };
  const applyDamage = (amount: number) => {
    const c = Math.max(0, Math.min(1, amount));
    paintMat.roughness = Math.min(0.75, (tuning.paintFinish === 'matte' ? 0.62 : 0.15) + c * 0.25);
  };
  const dispose = () => {
    for (const g of geoms) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of textures) t.dispose();
  };

  return {
    root,
    bodyGroup,
    wheels,
    leftDoorPivot,
    rightDoorPivot,
    headlightMeshes,
    headlightBeams,
    taillightMeshes,
    brakeMeshes,
    underglowMesh,
    contactShadow,
    plateTextures: textures,
    disposables: { geometries: geoms, materials: mats, textures },
    applyHeadlights,
    applyBraking,
    applyDoors,
    applyDamage,
    dispose,
  };
}
