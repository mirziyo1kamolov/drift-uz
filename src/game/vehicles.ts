import type { CarTuningConfig, DrivetrainType, RimDesignId } from './multiplayerTypes';

export type VehicleArchetype =
  | 'malibu-xl'
  | 'malibu'
  | 'sedan-classic'
  | 'sedan-modern'
  | 'hatch-compact'
  | 'hatch-micro'
  | 'van-micro'
  | 'truck-micro'
  | 'suv-compact'
  | 'suv-mid'
  | 'suv-full';

export type EngineSoundProfile = 'i3' | 'i4' | 'i4-turbo' | 'v6' | 'v8';

export interface VehicleSpec {
  id: string;
  name: string;
  year: string;
  category: string;
  archetype: VehicleArchetype;
  price: number;
  unlockedByDefault: boolean;
  // Exact real-world dimensions in meters (Three.js scene scale 1 unit = 1 meter)
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  trackWidth: number;
  wheelRadius: number;
  wheelWidth: number;
  groundClearance: number;
  // Authentic factory powertrain
  drivetrain: DrivetrainType;
  engineLabel: string;
  horsepower: number;
  torqueNm: number;
  massKg: number;
  topSpeedKmh: number;
  zeroToHundred: number;
  gears: number;
  redlineRpm: number;
  hasFactoryTurbo: boolean;
  supportsTurboUpgrade: boolean;
  soundProfile: EngineSoundProfile;
  // Visual defaults
  defaultColor: string;
  defaultRimDesign: RimDesignId;
  defaultRimSize: number;
  defaultPlate: string;
  defaultRegion: string;
  // Silhouette fine tuning
  hoodLengthRatio: number;
  cabinLengthRatio: number;
  cabinHeightRatio: number;
  windshieldRake: number; // higher = sleeker
  rearWindowRake: number;
  frontOverhang: number;
  rearOverhang: number;
  grilleStyle: 'dual-port-xl' | 'dual-port' | 'classic-bar' | 'split-sharp' | 'wide-suv';
  headlightShape: 'sleek-led' | 'almond' | 'round' | 'split-drl' | 'square-suv';
  taillightShape: 'dual-led' | 'wrap' | 'compact' | 'vertical' | 'c-bar';
  note: string;
}

export interface ComputedStats {
  horsepower: number;
  torqueNm: number;
  massKg: number;
  topSpeedKmh: number;
  zeroToHundred: number;
  braking: number; // 0..100
  handling: number; // 0..100
  grip: number; // 0..100
  driftAbility: number; // 0..100
  drivetrain: DrivetrainType;
  hasTurbo: boolean;
}

export const VEHICLES: VehicleSpec[] = [
  {
    id: 'malibu-2-xl',
    name: 'Chevrolet Malibu 2 XL',
    year: '2022',
    category: 'Business Sedan',
    archetype: 'malibu-xl',
    price: 0,
    unlockedByDefault: true,
    length: 4.933,
    width: 1.854,
    height: 1.466,
    wheelbase: 2.829,
    trackWidth: 1.60,
    wheelRadius: 0.345,
    wheelWidth: 0.245,
    groundClearance: 0.145,
    drivetrain: 'FWD',
    engineLabel: '2.0L Turbo I4',
    horsepower: 253,
    torqueNm: 353,
    massKg: 1495,
    topSpeedKmh: 245,
    zeroToHundred: 6.2,
    gears: 9,
    redlineRpm: 6500,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i4-turbo',
    defaultColor: '#111419',
    defaultRimDesign: 'split-5',
    defaultRimSize: 19,
    defaultPlate: 'A 777 AA',
    defaultRegion: '01',
    hoodLengthRatio: 0.295,
    cabinLengthRatio: 0.455,
    cabinHeightRatio: 0.38,
    windshieldRake: 0.62,
    rearWindowRake: 0.72,
    frontOverhang: 0.94,
    rearOverhang: 1.16,
    grilleStyle: 'dual-port-xl',
    headlightShape: 'sleek-led',
    taillightShape: 'dual-led',
    note: 'Procedural Malibu 2 XL silhouette replica. Drop in a licensed GLB scan for factory CAD parity.',
  },
  {
    id: 'malibu-2',
    name: 'Chevrolet Malibu 2',
    year: '2019',
    category: 'Business Sedan',
    archetype: 'malibu',
    price: 18000,
    unlockedByDefault: true,
    length: 4.922,
    width: 1.854,
    height: 1.466,
    wheelbase: 2.829,
    trackWidth: 1.59,
    wheelRadius: 0.34,
    wheelWidth: 0.235,
    groundClearance: 0.15,
    drivetrain: 'FWD',
    engineLabel: '1.5L Turbo I4',
    horsepower: 160,
    torqueNm: 250,
    massKg: 1435,
    topSpeedKmh: 215,
    zeroToHundred: 8.6,
    gears: 6,
    redlineRpm: 6200,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i4-turbo',
    defaultColor: '#D6DBE2',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 18,
    defaultPlate: 'M 202 MM',
    defaultRegion: '01',
    hoodLengthRatio: 0.29,
    cabinLengthRatio: 0.46,
    cabinHeightRatio: 0.39,
    windshieldRake: 0.58,
    rearWindowRake: 0.65,
    frontOverhang: 0.93,
    rearOverhang: 1.16,
    grilleStyle: 'dual-port',
    headlightShape: 'almond',
    taillightShape: 'dual-led',
    note: 'Procedural Malibu 2 (pre-XL) silhouette.',
  },
  {
    id: 'gentra',
    name: 'Chevrolet Gentra / Lacetti',
    year: '2023',
    category: 'Compact Sedan',
    archetype: 'sedan-classic',
    price: 0,
    unlockedByDefault: true,
    length: 4.515,
    width: 1.725,
    height: 1.445,
    wheelbase: 2.600,
    trackWidth: 1.48,
    wheelRadius: 0.305,
    wheelWidth: 0.195,
    groundClearance: 0.155,
    drivetrain: 'FWD',
    engineLabel: '1.5L DOHC I4',
    horsepower: 107,
    torqueNm: 141,
    massKg: 1210,
    topSpeedKmh: 182,
    zeroToHundred: 11.9,
    gears: 5,
    redlineRpm: 6300,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i4',
    defaultColor: '#ECEFF3',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 15,
    defaultPlate: 'Z 555 ZZ',
    defaultRegion: '01',
    hoodLengthRatio: 0.26,
    cabinLengthRatio: 0.49,
    cabinHeightRatio: 0.42,
    windshieldRake: 0.42,
    rearWindowRake: 0.46,
    frontOverhang: 0.87,
    rearOverhang: 1.04,
    grilleStyle: 'classic-bar',
    headlightShape: 'almond',
    taillightShape: 'wrap',
    note: 'Procedural Gentra / Lacetti silhouette.',
  },
  {
    id: 'cobalt',
    name: 'Chevrolet Cobalt',
    year: '2024',
    category: 'Compact Sedan',
    archetype: 'sedan-modern',
    price: 0,
    unlockedByDefault: true,
    length: 4.479,
    width: 1.735,
    height: 1.514,
    wheelbase: 2.620,
    trackWidth: 1.50,
    wheelRadius: 0.31,
    wheelWidth: 0.195,
    groundClearance: 0.165,
    drivetrain: 'FWD',
    engineLabel: '1.5L B15D2 I4',
    horsepower: 106,
    torqueNm: 134,
    massKg: 1170,
    topSpeedKmh: 178,
    zeroToHundred: 11.7,
    gears: 5,
    redlineRpm: 6200,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i4',
    defaultColor: '#1E2530',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 15,
    defaultPlate: 'B 404 BB',
    defaultRegion: '50',
    hoodLengthRatio: 0.24,
    cabinLengthRatio: 0.51,
    cabinHeightRatio: 0.44,
    windshieldRake: 0.38,
    rearWindowRake: 0.38,
    frontOverhang: 0.83,
    rearOverhang: 1.03,
    grilleStyle: 'dual-port',
    headlightShape: 'almond',
    taillightShape: 'compact',
    note: 'Procedural Cobalt silhouette.',
  },
  {
    id: 'nexia-2',
    name: 'Chevrolet Nexia 2',
    year: '2014',
    category: 'Classic Sedan',
    archetype: 'sedan-classic',
    price: 5500,
    unlockedByDefault: true,
    length: 4.482,
    width: 1.662,
    height: 1.393,
    wheelbase: 2.520,
    trackWidth: 1.42,
    wheelRadius: 0.295,
    wheelWidth: 0.185,
    groundClearance: 0.155,
    drivetrain: 'FWD',
    engineLabel: '1.6L DOHC I4',
    horsepower: 109,
    torqueNm: 150,
    massKg: 1025,
    topSpeedKmh: 185,
    zeroToHundred: 11.0,
    gears: 5,
    redlineRpm: 6400,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i4',
    defaultColor: '#9AA4B2',
    defaultRimDesign: 'steel',
    defaultRimSize: 14,
    defaultPlate: 'N 002 NX',
    defaultRegion: '30',
    hoodLengthRatio: 0.27,
    cabinLengthRatio: 0.47,
    cabinHeightRatio: 0.42,
    windshieldRake: 0.36,
    rearWindowRake: 0.42,
    frontOverhang: 0.84,
    rearOverhang: 1.12,
    grilleStyle: 'classic-bar',
    headlightShape: 'almond',
    taillightShape: 'wrap',
    note: 'Procedural Nexia 2 silhouette.',
  },
  {
    id: 'nexia-3',
    name: 'Chevrolet Nexia 3',
    year: '2021',
    category: 'Compact Sedan',
    archetype: 'sedan-modern',
    price: 8500,
    unlockedByDefault: true,
    length: 4.330,
    width: 1.690,
    height: 1.505,
    wheelbase: 2.480,
    trackWidth: 1.46,
    wheelRadius: 0.30,
    wheelWidth: 0.185,
    groundClearance: 0.155,
    drivetrain: 'FWD',
    engineLabel: '1.5L DOHC I4',
    horsepower: 105,
    torqueNm: 141,
    massKg: 1080,
    topSpeedKmh: 179,
    zeroToHundred: 12.2,
    gears: 5,
    redlineRpm: 6200,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i4',
    defaultColor: '#D42E2E',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 15,
    defaultPlate: 'X 003 NX',
    defaultRegion: '50',
    hoodLengthRatio: 0.24,
    cabinLengthRatio: 0.50,
    cabinHeightRatio: 0.44,
    windshieldRake: 0.42,
    rearWindowRake: 0.42,
    frontOverhang: 0.82,
    rearOverhang: 1.03,
    grilleStyle: 'dual-port',
    headlightShape: 'almond',
    taillightShape: 'compact',
    note: 'Procedural Nexia 3 silhouette.',
  },
  {
    id: 'onix',
    name: 'Chevrolet Onix',
    year: '2024',
    category: 'Modern Sedan',
    archetype: 'sedan-modern',
    price: 14000,
    unlockedByDefault: true,
    length: 4.474,
    width: 1.730,
    height: 1.471,
    wheelbase: 2.600,
    trackWidth: 1.51,
    wheelRadius: 0.31,
    wheelWidth: 0.205,
    groundClearance: 0.145,
    drivetrain: 'FWD',
    engineLabel: '1.2L Turbo I3',
    horsepower: 132,
    torqueNm: 190,
    massKg: 1125,
    topSpeedKmh: 195,
    zeroToHundred: 9.8,
    gears: 6,
    redlineRpm: 6400,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i3',
    defaultColor: '#1B4B91',
    defaultRimDesign: 'split-5',
    defaultRimSize: 16,
    defaultPlate: 'O 101 OX',
    defaultRegion: '01',
    hoodLengthRatio: 0.255,
    cabinLengthRatio: 0.495,
    cabinHeightRatio: 0.41,
    windshieldRake: 0.54,
    rearWindowRake: 0.58,
    frontOverhang: 0.87,
    rearOverhang: 1.00,
    grilleStyle: 'dual-port-xl',
    headlightShape: 'sleek-led',
    taillightShape: 'wrap',
    note: 'Procedural Onix silhouette.',
  },
  {
    id: 'epica',
    name: 'Chevrolet Epica',
    year: '2012',
    category: 'Executive Sedan',
    archetype: 'malibu',
    price: 9500,
    unlockedByDefault: true,
    length: 4.805,
    width: 1.810,
    height: 1.450,
    wheelbase: 2.700,
    trackWidth: 1.55,
    wheelRadius: 0.32,
    wheelWidth: 0.215,
    groundClearance: 0.15,
    drivetrain: 'FWD',
    engineLabel: '2.5L Inline-6',
    horsepower: 156,
    torqueNm: 237,
    massKg: 1510,
    topSpeedKmh: 209,
    zeroToHundred: 9.9,
    gears: 6,
    redlineRpm: 6500,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'v6',
    defaultColor: '#14171D',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 17,
    defaultPlate: 'E 250 EP',
    defaultRegion: '01',
    hoodLengthRatio: 0.275,
    cabinLengthRatio: 0.47,
    cabinHeightRatio: 0.40,
    windshieldRake: 0.48,
    rearWindowRake: 0.50,
    frontOverhang: 0.94,
    rearOverhang: 1.16,
    grilleStyle: 'classic-bar',
    headlightShape: 'almond',
    taillightShape: 'wrap',
    note: 'Procedural Epica silhouette.',
  },
  {
    id: 'spark',
    name: 'Chevrolet Spark',
    year: '2022',
    category: 'City Hatchback',
    archetype: 'hatch-compact',
    price: 6000,
    unlockedByDefault: true,
    length: 3.640,
    width: 1.597,
    height: 1.522,
    wheelbase: 2.375,
    trackWidth: 1.40,
    wheelRadius: 0.28,
    wheelWidth: 0.165,
    groundClearance: 0.145,
    drivetrain: 'FWD',
    engineLabel: '1.25L DOHC I4',
    horsepower: 85,
    torqueNm: 113,
    massKg: 940,
    topSpeedKmh: 164,
    zeroToHundred: 12.4,
    gears: 5,
    redlineRpm: 6400,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i4',
    defaultColor: '#25B8D9',
    defaultRimDesign: 'split-5',
    defaultRimSize: 14,
    defaultPlate: 'S 333 SP',
    defaultRegion: '50',
    hoodLengthRatio: 0.22,
    cabinLengthRatio: 0.65,
    cabinHeightRatio: 0.49,
    windshieldRake: 0.36,
    rearWindowRake: 0.18,
    frontOverhang: 0.68,
    rearOverhang: 0.58,
    grilleStyle: 'dual-port',
    headlightShape: 'sleek-led',
    taillightShape: 'vertical',
    note: 'Procedural Spark silhouette.',
  },
  {
    id: 'matiz',
    name: 'Chevrolet Matiz',
    year: '2016',
    category: 'Micro Hatchback',
    archetype: 'hatch-micro',
    price: 3200,
    unlockedByDefault: true,
    length: 3.495,
    width: 1.495,
    height: 1.485,
    wheelbase: 2.340,
    trackWidth: 1.31,
    wheelRadius: 0.265,
    wheelWidth: 0.155,
    groundClearance: 0.15,
    drivetrain: 'FWD',
    engineLabel: '0.8L I3',
    horsepower: 51,
    torqueNm: 69,
    massKg: 810,
    topSpeedKmh: 144,
    zeroToHundred: 17.0,
    gears: 5,
    redlineRpm: 6000,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i3',
    defaultColor: '#E5B217',
    defaultRimDesign: 'steel',
    defaultRimSize: 13,
    defaultPlate: 'M 080 MT',
    defaultRegion: '01',
    hoodLengthRatio: 0.19,
    cabinLengthRatio: 0.68,
    cabinHeightRatio: 0.52,
    windshieldRake: 0.28,
    rearWindowRake: 0.14,
    frontOverhang: 0.62,
    rearOverhang: 0.53,
    grilleStyle: 'classic-bar',
    headlightShape: 'round',
    taillightShape: 'compact',
    note: 'Procedural Matiz silhouette.',
  },
  {
    id: 'damas',
    name: 'Chevrolet Damas',
    year: '2024',
    category: 'Microvan',
    archetype: 'van-micro',
    price: 4500,
    unlockedByDefault: true,
    length: 3.485,
    width: 1.400,
    height: 1.920,
    wheelbase: 1.840,
    trackWidth: 1.21,
    wheelRadius: 0.27,
    wheelWidth: 0.155,
    groundClearance: 0.165,
    drivetrain: 'RWD',
    engineLabel: '0.8L I3 Mid-Engine',
    horsepower: 38,
    torqueNm: 63,
    massKg: 850,
    topSpeedKmh: 118,
    zeroToHundred: 22.0,
    gears: 5,
    redlineRpm: 5800,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i3',
    defaultColor: '#F1F5F9',
    defaultRimDesign: 'steel',
    defaultRimSize: 12,
    defaultPlate: 'D 999 DM',
    defaultRegion: '50',
    hoodLengthRatio: 0.08,
    cabinLengthRatio: 0.88,
    cabinHeightRatio: 0.48,
    windshieldRake: 0.14,
    rearWindowRake: 0.06,
    frontOverhang: 0.72,
    rearOverhang: 0.92,
    grilleStyle: 'classic-bar',
    headlightShape: 'square-suv',
    taillightShape: 'vertical',
    note: 'Procedural Damas RWD microvan silhouette.',
  },
  {
    id: 'labo',
    name: 'Chevrolet Labo',
    year: '2024',
    category: 'Mini Truck',
    archetype: 'truck-micro',
    price: 4800,
    unlockedByDefault: true,
    length: 3.485,
    width: 1.400,
    height: 1.710,
    wheelbase: 1.840,
    trackWidth: 1.21,
    wheelRadius: 0.27,
    wheelWidth: 0.155,
    groundClearance: 0.175,
    drivetrain: 'RWD',
    engineLabel: '0.8L I3 Utility',
    horsepower: 38,
    torqueNm: 63,
    massKg: 805,
    topSpeedKmh: 115,
    zeroToHundred: 21.5,
    gears: 5,
    redlineRpm: 5800,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'i3',
    defaultColor: '#E8ECF1',
    defaultRimDesign: 'steel',
    defaultRimSize: 12,
    defaultPlate: 'L 707 LB',
    defaultRegion: '60',
    hoodLengthRatio: 0.08,
    cabinLengthRatio: 0.34,
    cabinHeightRatio: 0.49,
    windshieldRake: 0.14,
    rearWindowRake: 0.05,
    frontOverhang: 0.72,
    rearOverhang: 0.92,
    grilleStyle: 'classic-bar',
    headlightShape: 'square-suv',
    taillightShape: 'compact',
    note: 'Procedural Labo RWD pickup silhouette.',
  },
  {
    id: 'tracker',
    name: 'Chevrolet Tracker',
    year: '2024',
    category: 'Compact Crossover',
    archetype: 'suv-compact',
    price: 16500,
    unlockedByDefault: true,
    length: 4.270,
    width: 1.791,
    height: 1.627,
    wheelbase: 2.570,
    trackWidth: 1.54,
    wheelRadius: 0.345,
    wheelWidth: 0.215,
    groundClearance: 0.175,
    drivetrain: 'FWD',
    engineLabel: '1.2L Turbo I3',
    horsepower: 132,
    torqueNm: 190,
    massKg: 1245,
    topSpeedKmh: 192,
    zeroToHundred: 10.6,
    gears: 6,
    redlineRpm: 6300,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i3',
    defaultColor: '#B91C1C',
    defaultRimDesign: 'split-5',
    defaultRimSize: 17,
    defaultPlate: 'T 222 TR',
    defaultRegion: '01',
    hoodLengthRatio: 0.24,
    cabinLengthRatio: 0.56,
    cabinHeightRatio: 0.41,
    windshieldRake: 0.42,
    rearWindowRake: 0.28,
    frontOverhang: 0.85,
    rearOverhang: 0.85,
    grilleStyle: 'dual-port-xl',
    headlightShape: 'sleek-led',
    taillightShape: 'wrap',
    note: 'Procedural Tracker crossover silhouette.',
  },
  {
    id: 'captiva',
    name: 'Chevrolet Captiva',
    year: '2024',
    category: 'Mid-Size SUV',
    archetype: 'suv-mid',
    price: 24000,
    unlockedByDefault: true,
    length: 4.715,
    width: 1.835,
    height: 1.760,
    wheelbase: 2.750,
    trackWidth: 1.57,
    wheelRadius: 0.365,
    wheelWidth: 0.235,
    groundClearance: 0.195,
    drivetrain: 'FWD',
    engineLabel: '1.5L Turbo I4',
    horsepower: 149,
    torqueNm: 250,
    massKg: 1620,
    topSpeedKmh: 196,
    zeroToHundred: 10.4,
    gears: 6,
    redlineRpm: 6100,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i4-turbo',
    defaultColor: '#374151',
    defaultRimDesign: 'stock-multi',
    defaultRimSize: 18,
    defaultPlate: 'C 888 CP',
    defaultRegion: '01',
    hoodLengthRatio: 0.23,
    cabinLengthRatio: 0.62,
    cabinHeightRatio: 0.42,
    windshieldRake: 0.36,
    rearWindowRake: 0.20,
    frontOverhang: 0.94,
    rearOverhang: 1.02,
    grilleStyle: 'wide-suv',
    headlightShape: 'split-drl',
    taillightShape: 'c-bar',
    note: 'Procedural Captiva SUV silhouette.',
  },
  {
    id: 'equinox',
    name: 'Chevrolet Equinox',
    year: '2023',
    category: 'Mid-Size AWD SUV',
    archetype: 'suv-mid',
    price: 28000,
    unlockedByDefault: true,
    length: 4.652,
    width: 1.843,
    height: 1.691,
    wheelbase: 2.725,
    trackWidth: 1.58,
    wheelRadius: 0.37,
    wheelWidth: 0.235,
    groundClearance: 0.19,
    drivetrain: 'AWD',
    engineLabel: '2.0L Turbo I4 AWD',
    horsepower: 237,
    torqueNm: 350,
    massKg: 1665,
    topSpeedKmh: 218,
    zeroToHundred: 7.4,
    gears: 9,
    redlineRpm: 6400,
    hasFactoryTurbo: true,
    supportsTurboUpgrade: true,
    soundProfile: 'i4-turbo',
    defaultColor: '#0F172A',
    defaultRimDesign: 'split-5',
    defaultRimSize: 19,
    defaultPlate: 'Q 909 EQ',
    defaultRegion: '01',
    hoodLengthRatio: 0.25,
    cabinLengthRatio: 0.58,
    cabinHeightRatio: 0.41,
    windshieldRake: 0.44,
    rearWindowRake: 0.30,
    frontOverhang: 0.92,
    rearOverhang: 1.00,
    grilleStyle: 'wide-suv',
    headlightShape: 'split-drl',
    taillightShape: 'wrap',
    note: 'Procedural Equinox AWD silhouette.',
  },
  {
    id: 'tahoe',
    name: 'Chevrolet Tahoe',
    year: '2024',
    category: 'Full-Size V8 SUV',
    archetype: 'suv-full',
    price: 45000,
    unlockedByDefault: true,
    length: 5.352,
    width: 2.058,
    height: 1.927,
    wheelbase: 3.071,
    trackWidth: 1.74,
    wheelRadius: 0.425,
    wheelWidth: 0.275,
    groundClearance: 0.215,
    drivetrain: 'AWD',
    engineLabel: '5.3L EcoTec3 V8',
    horsepower: 355,
    torqueNm: 519,
    massKg: 2560,
    topSpeedKmh: 212,
    zeroToHundred: 7.1,
    gears: 10,
    redlineRpm: 6000,
    hasFactoryTurbo: false,
    supportsTurboUpgrade: true,
    soundProfile: 'v8',
    defaultColor: '#0C0F14',
    defaultRimDesign: 'deep-dish',
    defaultRimSize: 22,
    defaultPlate: 'T 001 TH',
    defaultRegion: '01',
    hoodLengthRatio: 0.26,
    cabinLengthRatio: 0.62,
    cabinHeightRatio: 0.44,
    windshieldRake: 0.28,
    rearWindowRake: 0.12,
    frontOverhang: 1.02,
    rearOverhang: 1.26,
    grilleStyle: 'wide-suv',
    headlightShape: 'square-suv',
    taillightShape: 'vertical',
    note: 'Procedural Tahoe full-size V8 SUV silhouette.',
  },
];

export function getVehicleById(id: string): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export function createDefaultTuning(spec: VehicleSpec): CarTuningConfig {
  return {
    paintColor: spec.defaultColor,
    paintFinish: spec.id === 'malibu-2-xl' || spec.id === 'tahoe' ? 'metallic' : 'gloss',
    livery: 'none',
    liveryColor: '#1D8CF8',
    windowTint: spec.id === 'malibu-2-xl' ? 0.55 : 0.25,
    plateText: spec.defaultPlate,
    plateRegion: spec.defaultRegion,

    frontBumper: 'stock',
    rearBumper: 'stock',
    sideSkirts: 'stock',
    spoiler: 'none',
    hood: 'stock',
    grille: spec.id === 'malibu-2-xl' ? 'blackout' : 'chrome',
    headlights: spec.hasFactoryTurbo ? 'led-white' : 'halogen',
    taillights: 'oem',
    mirrors: 'body',
    exhaust: spec.id === 'malibu-2-xl' || spec.id === 'tahoe' ? 'dual-chrome' : 'single',
    roof: 'body',
    underglowEnabled: false,
    underglowColor: '#1D8CF8',

    rimDesign: spec.defaultRimDesign,
    rimSize: spec.defaultRimSize,
    wheelWidth: 1.0,
    tireProfile: spec.archetype.startsWith('suv') ? 0.55 : 0.42,
    tireCompound: 'sport',
    wheelOffset: 0.0,
    rimColor: spec.id === 'malibu-2-xl' ? '#C7CDD6' : '#B8C0CC',
    caliperColor: spec.id === 'malibu-2-xl' ? '#DC2626' : '#64748B',
    brakeDisc: spec.id === 'malibu-2-xl' ? 'drilled' : 'standard',

    rideHeight: 0,
    stiffness: 1.0,
    frontCamber: -1.0,
    rearCamber: -1.2,
    toe: 0,

    engineStage: 0,
    turboStage: spec.hasFactoryTurbo ? 1 : 0,
    ecuStage: 0,
    intakeStage: 0,
    exhaustStage: 0,
    coolingStage: 0,
    transmissionStage: 0,
    differential: spec.drivetrain === 'RWD' || spec.drivetrain === 'AWD' ? 'lsd' : 'open',
    drivetrainOverride: null,

    seatColor: '#1A1E24',
    dashTrim: 'graphite',
    steeringWheel: 'oem',
    interiorLightColor: '#1D8CF8',
  };
}

export function computePerformanceStats(spec: VehicleSpec, tuning: CarTuningConfig): ComputedStats {
  const engineMult = 1 + tuning.engineStage * 0.14;
  const ecuMult = 1 + tuning.ecuStage * 0.08;
  const intakeAdd = tuning.intakeStage * 0.04;
  const exhaustAdd = tuning.exhaustStage * 0.05;
  const coolingMult = 1 + tuning.coolingStage * 0.025;

  const baseTurboFactor = spec.hasFactoryTurbo ? 1.0 : 1.0;
  let turboBoost = 1.0;
  if (tuning.turboStage === 1 && !spec.hasFactoryTurbo) turboBoost = 1.28;
  if (tuning.turboStage === 2) turboBoost = spec.hasFactoryTurbo ? 1.42 : 1.56;

  const totalPowerMult = baseTurboFactor * engineMult * ecuMult * turboBoost * (1 + intakeAdd + exhaustAdd) * coolingMult;
  const hp = Math.round(spec.horsepower * totalPowerMult);
  const tq = Math.round(spec.torqueNm * (totalPowerMult * 0.96 + 0.04));

  const hoodWeight = tuning.hood === 'carbon' ? -18 : 0;
  const spoilerWeight = tuning.spoiler === 'gt-wing' ? 8 : 0;
  const massKg = Math.max(720, spec.massKg + hoodWeight + spoilerWeight - tuning.engineStage * 12);

  const drivetrain = tuning.drivetrainOverride ?? spec.drivetrain;

  const compoundGrip: Record<typeof tuning.tireCompound, number> = {
    street: 0.90,
    sport: 1.00,
    drift: 0.84,
    'semi-slick': 1.15,
  };
  const baseGrip = compoundGrip[tuning.tireCompound];
  const widthBonus = (tuning.wheelWidth - 1.0) * 0.25;
  const stanceBonus = Math.max(0, -tuning.rideHeight) * 0.55;
  const spoilerDownforce = tuning.spoiler === 'gt-wing' ? 0.08 : tuning.spoiler === 'ducktail' ? 0.03 : 0;

  const powerRatio = hp / spec.horsepower;
  const topSpeedKmh = Math.round(
    spec.topSpeedKmh * (0.88 + 0.12 * Math.cbrt(powerRatio)) * (1 + tuning.transmissionStage * 0.04)
  );
  const zeroToHundred = Number(
    Math.max(
      2.6,
      spec.zeroToHundred / Math.pow(powerRatio, 0.55) * (drivetrain === 'AWD' ? 0.9 : 1.0) * (1 - tuning.transmissionStage * 0.05)
    ).toFixed(1)
  );

  const braking = Math.round(
    Math.min(
      99,
      62 +
        (tuning.brakeDisc === 'carbon-ceramic' ? 18 : tuning.brakeDisc === 'drilled' ? 10 : 0) +
        (baseGrip - 0.84) * 40 +
        (1600 / massKg) * 4
    )
  );

  const handling = Math.round(
    Math.min(
      99,
      54 +
        (tuning.stiffness - 1.0) * 14 +
        stanceBonus * 80 +
        spoilerDownforce * 120 +
        widthBonus * 25 +
        (spec.archetype.startsWith('van') || spec.archetype.startsWith('truck') ? -14 : 0)
    )
  );

  const grip = Math.round(
    Math.min(99, Math.max(30, 58 * baseGrip + widthBonus * 25 + spoilerDownforce * 90 + (drivetrain === 'AWD' ? 10 : 0)))
  );

  const diffDrift = tuning.differential === 'welded' ? 18 : tuning.differential === 'lsd' ? 10 : 0;
  const dtDrift = drivetrain === 'RWD' ? 22 : drivetrain === 'AWD' ? 12 : -4;
  const driftAbility = Math.round(
    Math.min(
      99,
      Math.max(
        28,
        46 +
          dtDrift +
          diffDrift +
          (tuning.tireCompound === 'drift' ? 14 : 0) +
          Math.min(20, (hp / massKg) * 95) +
          Math.abs(tuning.rearCamber) * 0.8
      )
    )
  );

  return {
    horsepower: hp,
    torqueNm: tq,
    massKg,
    topSpeedKmh,
    zeroToHundred,
    braking,
    handling,
    grip,
    driftAbility,
    drivetrain,
    hasTurbo: spec.hasFactoryTurbo || tuning.turboStage > 0,
  };
}
