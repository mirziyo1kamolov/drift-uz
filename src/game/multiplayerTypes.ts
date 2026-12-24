export type MapId =
  | 'uzbekistan'
  | 'tashkent'
  | 'namangan'
  | 'samarkand'
  | 'arena'
  | 'mountains'
  | 'highway';

export type WeatherId = 'clear' | 'rain';
export type TimeOfDayId = 'day' | 'sunrise' | 'sunset' | 'night';

export type PaintFinish = 'gloss' | 'matte' | 'metallic' | 'pearl';
export type LiveryId = 'none' | 'stripes' | 'side-fade' | 'drift-uz' | 'two-tone';

export type FrontBumperId = 'stock' | 'sport' | 'xl-aero';
export type RearBumperId = 'stock' | 'diffuser' | 'aggressive';
export type SideSkirtId = 'stock' | 'aero';
export type SpoilerId = 'none' | 'lip' | 'ducktail' | 'gt-wing';
export type HoodId = 'stock' | 'vented' | 'carbon';
export type GrilleId = 'chrome' | 'blackout' | 'mesh';
export type HeadlightStyle = 'halogen' | 'led-white' | 'electric-blue' | 'amber-drl';
export type TaillightStyle = 'oem' | 'smoked' | 'clear';
export type MirrorStyle = 'body' | 'carbon';
export type ExhaustStyle = 'single' | 'dual-chrome' | 'quad-titanium';
export type RoofStyle = 'body' | 'black' | 'panoramic' | 'rack';

export type RimDesignId = 'stock-multi' | 'split-5' | 'mesh-bbs' | 'deep-dish' | 'turbine' | 'steel';
export type TireCompoundId = 'street' | 'sport' | 'drift' | 'semi-slick';
export type BrakeDiscId = 'standard' | 'drilled' | 'carbon-ceramic';

export type DrivetrainType = 'FWD' | 'RWD' | 'AWD';
export type DiffType = 'open' | 'lsd' | 'welded';
export type TurboStage = 0 | 1 | 2;

export interface CarTuningConfig {
  // Paint & Visuals
  paintColor: string;
  paintFinish: PaintFinish;
  livery: LiveryId;
  liveryColor: string;
  windowTint: number; // 0..0.95
  plateText: string;
  plateRegion: string;

  // Exterior
  frontBumper: FrontBumperId;
  rearBumper: RearBumperId;
  sideSkirts: SideSkirtId;
  spoiler: SpoilerId;
  hood: HoodId;
  grille: GrilleId;
  headlights: HeadlightStyle;
  taillights: TaillightStyle;
  mirrors: MirrorStyle;
  exhaust: ExhaustStyle;
  roof: RoofStyle;
  underglowEnabled: boolean;
  underglowColor: string;

  // Wheels & Brakes
  rimDesign: RimDesignId;
  rimSize: number; // 14..22
  wheelWidth: number; // 0.85..1.35
  tireProfile: number; // 0.3..0.65
  tireCompound: TireCompoundId;
  wheelOffset: number; // -0.05..0.12
  rimColor: string;
  caliperColor: string;
  brakeDisc: BrakeDiscId;

  // Suspension
  rideHeight: number; // -0.10..0.10 (meters relative to stock)
  stiffness: number; // 0.5..1.8
  frontCamber: number; // -12..0 degrees
  rearCamber: number; // -12..0 degrees
  toe: number; // -3..3 degrees

  // Engine & Drivetrain
  engineStage: number; // 0..3
  turboStage: TurboStage;
  ecuStage: number; // 0..3
  intakeStage: number; // 0..2
  exhaustStage: number; // 0..2
  coolingStage: number; // 0..2
  transmissionStage: number; // 0..2
  differential: DiffType;
  drivetrainOverride: DrivetrainType | null;

  // Interior
  seatColor: string;
  dashTrim: 'graphite' | 'carbon' | 'wood' | 'red';
  steeringWheel: 'oem' | 'sport' | 'drift-deep';
  interiorLightColor: string;
}

export interface NetCarTransform {
  x: number;
  y: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  speedKmh: number;
  driftAngle: number;
  drifting: boolean;
  headlightsOn: boolean;
  brakeOn: boolean;
  handbrakeOn: boolean;
  rpm: number;
  gear: number;
  ts: number;
}

export interface NetPlayerInfo {
  id: string;
  name: string;
  avatarColor: string;
  carId: string;
  tuning: CarTuningConfig;
  transform: NetCarTransform;
  score: number;
  pingMs: number;
}

export interface NetChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  ts: number;
  system?: boolean;
}

export interface RoomSummary {
  id: string;
  name: string;
  mapId: MapId;
  weather: WeatherId;
  timeOfDay: TimeOfDayId;
  isPrivate: boolean;
  inviteCode: string;
  playerCount: number;
  maxPlayers: number;
  hostName: string;
  createdAt: number;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  carId: string;
  mapId: MapId;
  mode: string;
  score: number;
  bestCombo: number;
  ts: number;
}

export type ClientToServerMessage =
  | {
      type: 'room:create';
      name: string;
      mapId: MapId;
      weather: WeatherId;
      timeOfDay: TimeOfDayId;
      isPrivate: boolean;
      maxPlayers: number;
      playerName: string;
      avatarColor: string;
      carId: string;
      tuning: CarTuningConfig;
    }
  | {
      type: 'room:join';
      roomId?: string;
      inviteCode?: string;
      playerName: string;
      avatarColor: string;
      carId: string;
      tuning: CarTuningConfig;
      reconnectToken?: string;
    }
  | { type: 'room:leave' }
  | { type: 'player:state'; transform: NetCarTransform; score: number }
  | { type: 'player:appearance'; carId: string; tuning: CarTuningConfig }
  | { type: 'chat:send'; text: string }
  | { type: 'ping'; clientTs: number };

export type ServerToClientMessage =
  | {
      type: 'room:joined';
      selfId: string;
      reconnectToken: string;
      room: RoomSummary;
      players: NetPlayerInfo[];
      chat: NetChatMessage[];
    }
  | { type: 'room:error'; message: string }
  | { type: 'player:joined'; player: NetPlayerInfo }
  | { type: 'player:left'; playerId: string }
  | { type: 'player:appearance'; playerId: string; carId: string; tuning: CarTuningConfig }
  | {
      type: 'world:snapshot';
      serverTs: number;
      players: Array<{
        id: string;
        transform: NetCarTransform;
        score: number;
      }>;
    }
  | { type: 'chat:message'; message: NetChatMessage }
  | { type: 'pong'; clientTs: number; serverTs: number };
