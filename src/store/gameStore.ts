import { create } from 'zustand';
import type { LanguageId } from '../game/i18n';
import type {
  CarTuningConfig,
  MapId,
  NetChatMessage,
  NetPlayerInfo,
  RoomSummary,
  TimeOfDayId,
  WeatherId,
} from '../game/multiplayerTypes';
import { createDefaultTuning, getVehicleById, VEHICLES } from '../game/vehicles';

export type ScreenId =
  | 'menu'
  | 'garage'
  | 'tuning'
  | 'maps'
  | 'multiplayer'
  | 'leaderboards'
  | 'profile'
  | 'settings'
  | 'playing';

export type GameModeId =
  | 'free'
  | 'drift'
  | 'battle'
  | 'online'
  | 'drag'
  | 'career'
  | 'parking'
  | 'time-attack';

export type CameraModeId = 'chase' | 'cockpit' | 'hood' | 'front' | 'rear' | 'cinematic';
export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra';

export interface SavedPreset {
  id: string;
  name: string;
  carId: string;
  tuning: CarTuningConfig;
  ts: number;
}

export interface HudTelemetry {
  speedKmh: number;
  rpm: number;
  redlineRpm: number;
  gear: number;
  driftAngle: number;
  drifting: boolean;
  activeDriftScore: number;
  totalDriftScore: number;
  bestDriftScore: number;
  combo: number;
  rank: string;
  damagePct: number;
  fps: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  turboBar: number;
  modeStatus: string;
  modeTimer: number;
  modeProgress: number;
  modeGoal: number;
  modeCompleted: boolean;
  dragLightStage: number; // 0=off,1=red,2=yellow,3=green
  dragElapsed: number;
  checkpointIndex: number;
  totalCheckpoints: number;
  regionName: string;
}

export interface PlayerProfileData {
  name: string;
  avatarColor: string;
  level: number;
  xp: number;
  coins: number;
  reputation: number;
  totalDrifts: number;
  bestScoreAllTime: number;
  unlockedCars: string[];
  achievements: string[];
}

interface PersistedState {
  language: LanguageId;
  selectedCarId: string;
  tuningByCar: Record<string, CarTuningConfig>;
  savedPresets: SavedPreset[];
  selectedMapId: MapId;
  selectedMode: GameModeId;
  weather: WeatherId;
  timeOfDay: TimeOfDayId;
  graphics: GraphicsPresetId;
  soundEnabled: boolean;
  soundVolume: number;
  showFps: boolean;
  gyroEnabled: boolean;
  mobileControlScale: number;
  manualGearbox: boolean;
  profile: PlayerProfileData;
}

const STORAGE_KEY = 'drift_uz_save_v1';

function buildInitialTuningMap(): Record<string, CarTuningConfig> {
  const map: Record<string, CarTuningConfig> = {};
  for (const v of VEHICLES) {
    map[v.id] = createDefaultTuning(v);
  }
  return map;
}

const DEFAULT_PROFILE: PlayerProfileData = {
  name: 'ToshkentDrifter',
  avatarColor: '#1D8CF8',
  level: 1,
  xp: 0,
  coins: 50000,
  reputation: 0,
  totalDrifts: 0,
  bestScoreAllTime: 0,
  unlockedCars: VEHICLES.map((v) => v.id),
  achievements: [],
};

function loadPersisted(): PersistedState {
  const base: PersistedState = {
    language: 'uz',
    selectedCarId: 'malibu-2-xl',
    tuningByCar: buildInitialTuningMap(),
    savedPresets: [],
    selectedMapId: 'uzbekistan',
    selectedMode: 'drift',
    weather: 'clear',
    timeOfDay: 'day',
    graphics: 'high',
    soundEnabled: true,
    soundVolume: 0.55,
    showFps: true,
    gyroEnabled: false,
    mobileControlScale: 1.0,
    manualGearbox: false,
    profile: DEFAULT_PROFILE,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedTuning = buildInitialTuningMap();
    if (parsed.tuningByCar && typeof parsed.tuningByCar === 'object') {
      for (const v of VEHICLES) {
        if (parsed.tuningByCar[v.id]) {
          mergedTuning[v.id] = { ...mergedTuning[v.id], ...parsed.tuningByCar[v.id] };
        }
      }
    }
    return {
      ...base,
      ...parsed,
      tuningByCar: mergedTuning,
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
      savedPresets: Array.isArray(parsed.savedPresets) ? parsed.savedPresets : [],
    };
  } catch {
    return base;
  }
}

function savePersisted(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const initial = loadPersisted();

export interface GameStoreState extends PersistedState {
  screen: ScreenId;
  paused: boolean;
  cameraMode: CameraModeId;
  headlightsOn: boolean;
  doorsOpen: boolean;
  engineRunning: boolean;
  compareStock: boolean;
  garageCameraPreset: 'orbit' | 'front' | 'side' | 'rear' | 'interior' | 'wheels';
  hud: HudTelemetry;
  // Multiplayer live state
  mpStatus: 'disconnected' | 'connecting' | 'connected';
  mpSelfId: string | null;
  mpRoom: RoomSummary | null;
  mpPlayers: NetPlayerInfo[];
  mpChat: NetChatMessage[];
  mpError: string | null;
  mpPingMs: number;
  // Actions
  setScreen: (screen: ScreenId) => void;
  setPaused: (paused: boolean) => void;
  setLanguage: (lang: LanguageId) => void;
  selectCar: (carId: string) => void;
  updateTuning: (patch: Partial<CarTuningConfig>) => void;
  resetCarTuning: () => void;
  setCompareStock: (val: boolean) => void;
  savePreset: (name: string) => void;
  loadPreset: (presetId: string) => void;
  deletePreset: (presetId: string) => void;
  setMap: (mapId: MapId) => void;
  setMode: (mode: GameModeId) => void;
  setWeather: (weather: WeatherId) => void;
  setTimeOfDay: (tod: TimeOfDayId) => void;
  setGraphics: (preset: GraphicsPresetId) => void;
  setSoundEnabled: (val: boolean) => void;
  setSoundVolume: (val: number) => void;
  setShowFps: (val: boolean) => void;
  setGyroEnabled: (val: boolean) => void;
  setMobileControlScale: (val: number) => void;
  setManualGearbox: (val: boolean) => void;
  setCameraMode: (mode: CameraModeId) => void;
  cycleCameraMode: () => void;
  setHeadlightsOn: (val: boolean) => void;
  setDoorsOpen: (val: boolean) => void;
  setEngineRunning: (val: boolean) => void;
  setGarageCameraPreset: (preset: GameStoreState['garageCameraPreset']) => void;
  updateProfile: (patch: Partial<PlayerProfileData>) => void;
  awardDriftReward: (score: number, bestCombo: number) => void;
  setHud: (partial: Partial<HudTelemetry>) => void;
  setMpState: (partial: Partial<Pick<GameStoreState, 'mpStatus' | 'mpSelfId' | 'mpRoom' | 'mpPlayers' | 'mpChat' | 'mpError' | 'mpPingMs'>>) => void;
  getCurrentTuning: () => CarTuningConfig;
}

const DEFAULT_HUD: HudTelemetry = {
  speedKmh: 0,
  rpm: 850,
  redlineRpm: 6500,
  gear: 1,
  driftAngle: 0,
  drifting: false,
  activeDriftScore: 0,
  totalDriftScore: 0,
  bestDriftScore: 0,
  combo: 1,
  rank: 'D',
  damagePct: 0,
  fps: 60,
  playerX: 0,
  playerZ: 0,
  playerYaw: 0,
  turboBar: 0,
  modeStatus: '',
  modeTimer: 0,
  modeProgress: 0,
  modeGoal: 0,
  modeCompleted: false,
  dragLightStage: 0,
  dragElapsed: 0,
  checkpointIndex: 0,
  totalCheckpoints: 0,
  regionName: 'TOSHKENT',
};

function persistFromStore(s: GameStoreState): void {
  savePersisted({
    language: s.language,
    selectedCarId: s.selectedCarId,
    tuningByCar: s.tuningByCar,
    savedPresets: s.savedPresets,
    selectedMapId: s.selectedMapId,
    selectedMode: s.selectedMode,
    weather: s.weather,
    timeOfDay: s.timeOfDay,
    graphics: s.graphics,
    soundEnabled: s.soundEnabled,
    soundVolume: s.soundVolume,
    showFps: s.showFps,
    gyroEnabled: s.gyroEnabled,
    mobileControlScale: s.mobileControlScale,
    manualGearbox: s.manualGearbox,
    profile: s.profile,
  });
}

const CAMERA_CYCLE: CameraModeId[] = ['chase', 'cockpit', 'hood', 'front', 'rear', 'cinematic'];

export const useGameStore = create<GameStoreState>((set, get) => ({
  ...initial,
  screen: 'menu',
  paused: false,
  cameraMode: 'chase',
  headlightsOn: true,
  doorsOpen: false,
  engineRunning: false,
  compareStock: false,
  garageCameraPreset: 'orbit',
  hud: DEFAULT_HUD,
  mpStatus: 'disconnected',
  mpSelfId: null,
  mpRoom: null,
  mpPlayers: [],
  mpChat: [],
  mpError: null,
  mpPingMs: 0,

  setScreen: (screen) =>
    set({
      screen,
      paused: false,
      compareStock: false,
      garageCameraPreset: screen === 'tuning' ? 'orbit' : 'orbit',
    }),
  setPaused: (paused) => set({ paused }),
  setLanguage: (language) => {
    set({ language });
    persistFromStore(get());
  },
  selectCar: (carId) => {
    const spec = getVehicleById(carId);
    const current = get().tuningByCar[spec.id] ?? createDefaultTuning(spec);
    set((s) => ({
      selectedCarId: spec.id,
      tuningByCar: { ...s.tuningByCar, [spec.id]: current },
      compareStock: false,
    }));
    persistFromStore(get());
  },
  updateTuning: (patch) => {
    const carId = get().selectedCarId;
    const spec = getVehicleById(carId);
    set((s) => ({
      tuningByCar: {
        ...s.tuningByCar,
        [carId]: { ...(s.tuningByCar[carId] ?? createDefaultTuning(spec)), ...patch },
      },
      compareStock: false,
    }));
    persistFromStore(get());
  },
  resetCarTuning: () => {
    const spec = getVehicleById(get().selectedCarId);
    set((s) => ({
      tuningByCar: { ...s.tuningByCar, [spec.id]: createDefaultTuning(spec) },
      compareStock: false,
    }));
    persistFromStore(get());
  },
  setCompareStock: (compareStock) => set({ compareStock }),
  savePreset: (name) => {
    const carId = get().selectedCarId;
    const tuning = get().getCurrentTuning();
    const preset: SavedPreset = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim().slice(0, 28) || 'Custom Setup',
      carId,
      tuning: { ...tuning },
      ts: Date.now(),
    };
    set((s) => ({ savedPresets: [preset, ...s.savedPresets].slice(0, 24) }));
    persistFromStore(get());
  },
  loadPreset: (presetId) => {
    const found = get().savedPresets.find((p) => p.id === presetId);
    if (!found) return;
    set((s) => ({
      selectedCarId: found.carId,
      tuningByCar: { ...s.tuningByCar, [found.carId]: { ...found.tuning } },
    }));
    persistFromStore(get());
  },
  deletePreset: (presetId) => {
    set((s) => ({ savedPresets: s.savedPresets.filter((p) => p.id !== presetId) }));
    persistFromStore(get());
  },
  setMap: (selectedMapId) => {
    set({ selectedMapId });
    persistFromStore(get());
  },
  setMode: (selectedMode) => {
    set({ selectedMode });
    persistFromStore(get());
  },
  setWeather: (weather) => {
    set({ weather });
    persistFromStore(get());
  },
  setTimeOfDay: (timeOfDay) => {
    set({ timeOfDay });
    persistFromStore(get());
  },
  setGraphics: (graphics) => {
    set({ graphics });
    persistFromStore(get());
  },
  setSoundEnabled: (soundEnabled) => {
    set({ soundEnabled });
    persistFromStore(get());
  },
  setSoundVolume: (soundVolume) => {
    set({ soundVolume: Math.max(0, Math.min(1, soundVolume)) });
    persistFromStore(get());
  },
  setShowFps: (showFps) => {
    set({ showFps });
    persistFromStore(get());
  },
  setGyroEnabled: (gyroEnabled) => {
    set({ gyroEnabled });
    persistFromStore(get());
  },
  setMobileControlScale: (mobileControlScale) => {
    set({ mobileControlScale: Math.max(0.75, Math.min(1.3, mobileControlScale)) });
    persistFromStore(get());
  },
  setManualGearbox: (manualGearbox) => {
    set({ manualGearbox });
    persistFromStore(get());
  },
  setCameraMode: (cameraMode) => set({ cameraMode }),
  cycleCameraMode: () => {
    const idx = CAMERA_CYCLE.indexOf(get().cameraMode);
    set({ cameraMode: CAMERA_CYCLE[(idx + 1) % CAMERA_CYCLE.length] });
  },
  setHeadlightsOn: (headlightsOn) => set({ headlightsOn }),
  setDoorsOpen: (doorsOpen) => set({ doorsOpen }),
  setEngineRunning: (engineRunning) => set({ engineRunning }),
  setGarageCameraPreset: (garageCameraPreset) => set({ garageCameraPreset }),
  updateProfile: (patch) => {
    set((s) => ({ profile: { ...s.profile, ...patch } }));
    persistFromStore(get());
  },
  awardDriftReward: (score, bestCombo) => {
    if (score < 50) return;
    set((s) => {
      const xpGain = Math.round(score / 12);
      const coinsGain = Math.round(score / 6);
      const nextXp = s.profile.xp + xpGain;
      const nextLevel = Math.max(s.profile.level, Math.floor(Math.sqrt(nextXp / 250)) + 1);
      const achievements = new Set(s.profile.achievements);
      if (score >= 500) achievements.add('first_drift');
      if (score >= 5000) achievements.add('street_legend');
      if (bestCombo >= 4) achievements.add('combo_master');
      if (s.profile.totalDrifts + 1 >= 10) achievements.add('tire_burner');
      return {
        profile: {
          ...s.profile,
          xp: nextXp,
          level: nextLevel,
          coins: s.profile.coins + coinsGain,
          reputation: s.profile.reputation + Math.round(score / 25),
          totalDrifts: s.profile.totalDrifts + 1,
          bestScoreAllTime: Math.max(s.profile.bestScoreAllTime, score),
          achievements: Array.from(achievements),
        },
      };
    });
    persistFromStore(get());
  },
  setHud: (partial) => set((s) => ({ hud: { ...s.hud, ...partial } })),
  setMpState: (partial) => set(partial),
  getCurrentTuning: () => {
    const s = get();
    const spec = getVehicleById(s.selectedCarId);
    if (s.compareStock) return createDefaultTuning(spec);
    return s.tuningByCar[spec.id] ?? createDefaultTuning(spec);
  },
}));
