import { useEffect, useRef } from 'react';
import { GameCanvas, type GameCanvasHandle, type MobileInputState } from './components/GameCanvas';
import { GameHud } from './components/GameHud';
import { GaragePanel } from './components/GaragePanel';
import { MultiplayerModal } from './components/MultiplayerModal';
import { LeaderboardsScreen, MapsScreen, ProfileScreen, SettingsScreen } from './components/SecondaryScreens';
import { TuningPanel } from './components/TuningPanel';
import { DriftAudioEngine } from './game/audio';
import { useTranslations, type LanguageId } from './game/i18n';
import { MultiplayerClient } from './game/multiplayerClient';
import type { MapId, NetCarTransform } from './game/multiplayerTypes';
import { getVehicleById } from './game/vehicles';
import { useGameStore } from './store/gameStore';

export default function App() {
  const {
    screen,
    language,
    selectedCarId,
    selectedMapId,
    weather,
    timeOfDay,
    profile,
    mpRoom,
    setScreen,
    setLanguage,
    setMpState,
    setMap,
    setMode,
  } = useGameStore();
  const t = useTranslations(language);
  const spec = getVehicleById(selectedCarId);

  const mobileInputRef = useRef<MobileInputState>({ steer: 0, throttle: 0, brake: 0, handbrake: false });
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const remoteStatesRef = useRef<Map<string, { transform: NetCarTransform; score: number }>>(new Map());
  const engineHandleRef = useRef<GameCanvasHandle | null>(null);
  const audioRef = useRef<DriftAudioEngine | null>(null);

  useEffect(() => {
    const audio = new DriftAudioEngine();
    audioRef.current = audio;

    const mp = new MultiplayerClient({
      onStatus: (mpStatus) => setMpState({ mpStatus }),
      onJoined: ({ selfId, room, players, chat }) => {
        setMpState({ mpSelfId: selfId, mpRoom: room, mpPlayers: players, mpChat: chat, mpError: null });
      },
      onError: (mpError) => setMpState({ mpError }),
      onPlayerJoined: (player) => {
        const cur = useGameStore.getState().mpPlayers;
        if (!cur.some((p) => p.id === player.id)) {
          setMpState({ mpPlayers: [...cur, player] });
        }
      },
      onPlayerLeft: (playerId) => {
        remoteStatesRef.current.delete(playerId);
        setMpState({ mpPlayers: useGameStore.getState().mpPlayers.filter((p) => p.id !== playerId) });
      },
      onPlayerAppearance: (playerId, carId, tuning) => {
        setMpState({
          mpPlayers: useGameStore.getState().mpPlayers.map((p) =>
            p.id === playerId ? { ...p, carId, tuning } : p
          ),
        });
      },
      onSnapshot: (_ts, players) => {
        const selfId = useGameStore.getState().mpSelfId;
        for (const p of players) {
          if (p.id === selfId) continue;
          remoteStatesRef.current.set(p.id, { transform: p.transform, score: p.score });
        }
      },
      onChat: (message) => {
        const cur = useGameStore.getState().mpChat;
        setMpState({ mpChat: [...cur.slice(-50), message] });
      },
      onPing: (mpPingMs) => setMpState({ mpPingMs }),
    });
    mpClientRef.current = mp;

    return () => {
      mp.disconnect();
      audio.dispose();
    };
  }, [setMpState]);

  const playClick = () => audioRef.current?.playClick();

  const syncAppearance = () => {
    const st = useGameStore.getState();
    if (st.mpStatus === 'connected' && st.mpRoom) {
      mpClientRef.current?.sendAppearance(st.selectedCarId, st.getCurrentTuning());
    }
  };

  const handleCreateRoom = (name: string, mapId: MapId, isPrivate: boolean) => {
    const st = useGameStore.getState();
    void mpClientRef.current?.createRoom({
      name,
      mapId,
      weather: st.weather,
      timeOfDay: st.timeOfDay,
      isPrivate,
      maxPlayers: 12,
      playerName: st.profile.name,
      avatarColor: st.profile.avatarColor,
      carId: st.selectedCarId,
      tuning: st.getCurrentTuning(),
    }).then(() => {
      setMap(mapId);
      setMode('online');
    }).catch(() => {
      setMpState({ mpError: 'Serverga ulanib bo\'lmadi (WebSocket error).' });
    });
  };

  const handleJoinRoom = (opts: { roomId?: string; inviteCode?: string }) => {
    const st = useGameStore.getState();
    void mpClientRef.current?.joinRoom({
      ...opts,
      playerName: st.profile.name,
      avatarColor: st.profile.avatarColor,
      carId: st.selectedCarId,
      tuning: st.getCurrentTuning(),
    }).catch(() => {
      setMpState({ mpError: 'Xonaga kirishda xatolik yuz berdi.' });
    });
  };

  const handleLeaveRoom = () => {
    mpClientRef.current?.leaveRoom();
    remoteStatesRef.current.clear();
    setMpState({ mpRoom: null, mpPlayers: [], mpChat: [], mpSelfId: null });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07090D]">
      {/* Permanent Full-Viewport Three.js Canvas */}
      <GameCanvas
        mobileInputRef={mobileInputRef}
        mpClientRef={mpClientRef}
        remoteStatesRef={remoteStatesRef}
        engineHandleRef={engineHandleRef}
        audioRef={audioRef}
      />

      {/* MAIN MENU — Clean Showroom Overlay (Unobstructed 3D Malibu 2 XL Centerpiece) */}
      {screen === 'menu' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
          {/* Strict 3-Zone Top Bar */}
          <header className="pointer-events-auto flex items-center justify-between gap-8 px-6 py-4 bg-gradient-to-b from-[#07090D]/90 to-transparent">
            <div className="font-display text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
              DRIFT UZ
            </div>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
              <button onClick={() => { playClick(); setScreen('garage'); }} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                {t.garage}
              </button>
              <button onClick={() => { playClick(); setScreen('tuning'); }} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                {t.tuning}
              </button>
              <button onClick={() => { playClick(); setScreen('maps'); }} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                {t.maps}
              </button>
              <button onClick={() => { playClick(); setScreen('multiplayer'); }} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                {t.multiplayer}
              </button>
              <button onClick={() => { playClick(); setScreen('leaderboards'); }} className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                {t.leaderboards}
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => { playClick(); setScreen('playing'); }}
                className="px-5 py-2 text-xs font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.play}
              </button>
            </div>
          </header>

          {/* Bottom Hero Strip */}
          <div className="pointer-events-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-6 pb-6 bg-gradient-to-t from-[#07090D]/92 via-[#07090D]/55 to-transparent pt-12">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight leading-none text-balance">
                {spec.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-2">
                {spec.engineLabel} · {spec.horsepower} HP · {selectedMapId.toUpperCase()} · {timeOfDay} / {weather}
                {mpRoom ? ` · ${mpRoom.inviteCode}` : ''}
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <button
                  onClick={() => { playClick(); setScreen('playing'); }}
                  className="px-6 py-2.5 text-sm font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.startDrive}
                </button>
                <button
                  onClick={() => { playClick(); setScreen('garage'); }}
                  className="px-4 py-2.5 text-xs font-medium bg-[#121721]/92 border border-white/15 hover:border-white/35 text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.garage}
                </button>
                <button
                  onClick={() => { playClick(); setScreen('tuning'); }}
                  className="px-4 py-2.5 text-xs font-medium bg-[#121721]/92 border border-white/15 hover:border-white/35 text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.tuning}
                </button>
                <button
                  onClick={() => { playClick(); setScreen('maps'); }}
                  className="px-4 py-2.5 text-xs font-medium bg-[#121721]/92 border border-white/15 hover:border-white/35 text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.maps}
                </button>
                <button
                  onClick={() => { playClick(); setScreen('multiplayer'); }}
                  className="px-4 py-2.5 text-xs font-medium bg-[#121721]/92 border border-white/15 hover:border-white/35 text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.multiplayer}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-300">
              <button onClick={() => { playClick(); setScreen('profile'); }} className="hover:text-white cursor-pointer whitespace-nowrap">
                {profile.name} · Lv {profile.level}
              </button>
              <span className="text-white/25">|</span>
              <button onClick={() => { playClick(); setScreen('settings'); }} className="hover:text-white cursor-pointer whitespace-nowrap">
                {t.settings}
              </button>
              <span className="text-white/25">|</span>
              <div className="flex gap-1">
                {(['uz', 'ru', 'en'] as LanguageId[]).map((id) => (
                  <button
                    key={id}
                    onClick={() => { playClick(); setLanguage(id); }}
                    className={`uppercase px-1.5 py-0.5 text-[11px] rounded-sm cursor-pointer ${
                      language === id ? 'bg-[#1D8CF8] text-white font-semibold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {screen === 'garage' && (
        <GaragePanel
          onPlayClick={playClick}
          onTriggerIgnition={() => engineHandleRef.current?.triggerIgnition()}
          onRevPulse={() => engineHandleRef.current?.revPulse()}
          onAppearanceChange={syncAppearance}
        />
      )}

      {screen === 'tuning' && (
        <TuningPanel onAppearanceChange={syncAppearance} onPlayClick={playClick} />
      )}

      {screen === 'maps' && <MapsScreen onPlayClick={playClick} />}
      {screen === 'leaderboards' && <LeaderboardsScreen onPlayClick={playClick} />}
      {screen === 'profile' && <ProfileScreen onPlayClick={playClick} />}
      {screen === 'settings' && <SettingsScreen onPlayClick={playClick} />}

      {screen === 'multiplayer' && (
        <MultiplayerModal
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onSendChat={(text) => mpClientRef.current?.sendChat(text)}
          onPlayClick={playClick}
        />
      )}

      {screen === 'playing' && (
        <GameHud
          mobileInputRef={mobileInputRef}
          onResetCar={() => engineHandleRef.current?.resetCar()}
          onShiftGear={(dir) => engineHandleRef.current?.shiftGear(dir)}
          onSendChat={(text) => mpClientRef.current?.sendChat(text)}
          onPlayClick={playClick}
        />
      )}
    </div>
  );
}
