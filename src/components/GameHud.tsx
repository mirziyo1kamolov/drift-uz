import { useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Lightbulb,
  MapPin,
  MessageSquare,
  Moon,
  Pause,
  RotateCcw,
  Send,
  Sun,
  Sunset,
} from 'lucide-react';
import { useTranslations } from '../game/i18n';
import { UZ_REGION_PINS } from '../game/maps';
import { getVehicleById } from '../game/vehicles';
import { useGameStore } from '../store/gameStore';
import type { MobileInputState } from './GameCanvas';

interface GameHudProps {
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  onResetCar: () => void;
  onShiftGear: (dir: 1 | -1) => void;
  onSendChat: (text: string) => void;
  onPlayClick: () => void;
}

export function GameHud({
  mobileInputRef,
  onResetCar,
  onShiftGear,
  onSendChat,
  onPlayClick,
}: GameHudProps) {
  const {
    language,
    hud,
    paused,
    cameraMode,
    headlightsOn,
    showFps,
    selectedCarId,
    selectedMapId,
    selectedMode,
    manualGearbox,
    mpRoom,
    mpPlayers,
    mpChat,
    mpSelfId,
    timeOfDay,
    weather,
    setPaused,
    cycleCameraMode,
    setHeadlightsOn,
    setScreen,
    setTimeOfDay,
    setWeather,
  } = useGameStore();
  const t = useTranslations(language);
  const spec = getVehicleById(selectedCarId);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');

  const rpmPct = Math.min(100, (hud.rpm / Math.max(4000, hud.redlineRpm)) * 100);
  const redline = rpmPct > 86;

  // Bind touch helpers cleanly for multi-touch mobile play
  const setSteerLeft = (down: boolean) => {
    mobileInputRef.current.steer = down ? -1 : mobileInputRef.current.steer < 0 ? 0 : mobileInputRef.current.steer;
  };
  const setSteerRight = (down: boolean) => {
    mobileInputRef.current.steer = down ? 1 : mobileInputRef.current.steer > 0 ? 0 : mobileInputRef.current.steer;
  };
  const setThrottle = (down: boolean) => {
    mobileInputRef.current.throttle = down ? 1 : 0;
  };
  const setBrake = (down: boolean) => {
    mobileInputRef.current.brake = down ? 1 : 0;
  };
  const setHandbrake = (down: boolean) => {
    mobileInputRef.current.handbrake = down;
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Top Bar: Drift Score / Mode Info / Quick Actions */}
      <div className="flex items-start justify-between p-3 sm:p-4 gap-2">
        {/* Left: Active Region Indicator + Score + Uzbekistan Minimap */}
        <div className="flex flex-col gap-2">
          <div className="bg-[#0B0F16]/88 border border-white/12 px-3 py-2 rounded-sm flex items-center gap-4">
            <div>
              <div className="text-[10px] text-slate-400 uppercase">{t.driftScore}</div>
              <div className="font-display text-lg font-bold text-white tabular-nums leading-tight">
                {hud.totalDriftScore.toLocaleString()}
              </div>
            </div>
            <span className="h-6 w-px bg-white/12" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase">{t.bestScore}</div>
              <div className="font-display text-sm font-semibold text-[#1D8CF8] tabular-nums">
                {hud.bestDriftScore.toLocaleString()}
              </div>
            </div>
            {showFps && (
              <>
                <span className="hidden sm:block h-6 w-px bg-white/12" />
                <div className="hidden sm:block text-[11px] font-mono tabular-nums text-slate-300">
                  {hud.fps} FPS
                </div>
              </>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 self-start bg-[#0B0F16]/88 border border-white/12 px-2.5 py-1 rounded-sm">
            <MapPin className="w-3 h-3 text-[#1D8CF8]" />
            <span className="font-display text-[11px] font-semibold tracking-wide text-white">
              {hud.regionName}
            </span>
          </div>

          {/* Minimap Radar with All-Uzbekistan City Pins */}
          <div className="hidden sm:block relative w-32 h-32 bg-[#0B0F16]/85 border border-white/12 rounded-sm overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[length:14px_14px]" />
            {selectedMapId === 'uzbekistan' &&
              UZ_REGION_PINS.map((pin) => {
                const dx = ((pin.x - hud.playerX) / 680) * 58;
                const dz = ((pin.z - hud.playerZ) / 680) * 58;
                if (Math.abs(dx) > 58 || Math.abs(dz) > 58) return null;
                return (
                  <div
                    key={pin.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                    style={{ left: `${64 + dx}px`, top: `${64 + dz}px` }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pin.color }} />
                    <span className="text-[7px] font-mono text-white/85 whitespace-nowrap leading-none mt-0.5">
                      {pin.name.split(' ')[0]}
                    </span>
                  </div>
                );
              })}
            {/* Remote multiplayer players */}
            {mpPlayers.map((p) => {
              if (p.id === mpSelfId) return null;
              const scale = selectedMapId === 'uzbekistan' ? 680 : 220;
              const dx = ((p.transform.x - hud.playerX) / scale) * 58;
              const dz = ((p.transform.z - hud.playerZ) / scale) * 58;
              if (Math.abs(dx) > 58 || Math.abs(dz) > 58) return null;
              return (
                <div
                  key={p.id}
                  className="absolute w-2 h-2 rounded-full bg-[#F59E0B] -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${64 + dx}px`, top: `${64 + dz}px` }}
                />
              );
            })}
            {/* Self arrow at center */}
            <div
              className="absolute left-1/2 top-1/2 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[10px] border-l-transparent border-r-transparent border-b-[#1D8CF8]"
              style={{ transform: `translate(-50%, -50%) rotate(${-hud.playerYaw}rad)` }}
            />
          </div>
        </div>

        {/* Center: Live Active Drift Counter / Mode Status */}
        <div className="flex flex-col items-center gap-1.5">
          {hud.drifting && hud.activeDriftScore > 0 && (
            <div className="bg-[#0B0F16]/90 border border-[#1D8CF8]/70 px-4 py-1.5 rounded-sm text-center">
              <div className="flex items-baseline justify-center gap-2">
                <span className="font-display text-2xl font-bold text-white tabular-nums">
                  +{hud.activeDriftScore.toLocaleString()}
                </span>
                <span className="font-display text-sm font-bold text-[#1D8CF8] tabular-nums">
                  {hud.combo}x
                </span>
                <span className="font-display text-sm font-bold text-[#EF4444]">
                  {hud.rank}
                </span>
              </div>
              <div className="text-[10px] text-slate-300 font-mono tabular-nums">
                {hud.driftAngle}° Drift
              </div>
            </div>
          )}

          {selectedMode === 'drag' && (
            <div className="bg-[#0B0F16]/92 border border-white/15 px-4 py-1.5 rounded-sm text-center">
              <div className={`font-display text-sm font-bold ${hud.dragLightStage === 3 ? 'text-[#22C55E]' : hud.dragLightStage === 2 ? 'text-[#F59E0B]' : 'text-[#EF4444]'}`}>
                {hud.dragLightStage < 3 ? t.dragReady : hud.modeCompleted ? `${t.victory} ${hud.dragElapsed.toFixed(2)}s` : `${t.dragGo} ${hud.dragElapsed.toFixed(2)}s`}
              </div>
            </div>
          )}

          {selectedMode === 'parking' && (
            <div className="bg-[#0B0F16]/90 border border-white/12 px-3 py-1 rounded-sm text-xs text-white">
              {hud.modeCompleted ? t.victory : t.parkingHint}
            </div>
          )}

          {selectedMode === 'battle' && (
            <div className="bg-[#0B0F16]/90 border border-white/12 px-3 py-1 rounded-sm text-xs font-mono tabular-nums text-white">
              {Math.ceil(hud.modeTimer)}s · {hud.totalDriftScore.toLocaleString()} / {hud.modeGoal.toLocaleString()}
            </div>
          )}

          {(selectedMode === 'time-attack' || selectedMode === 'career') && (
            <div className="bg-[#0B0F16]/90 border border-white/12 px-3 py-1 rounded-sm text-xs font-mono tabular-nums text-white">
              {hud.modeCompleted ? t.victory : `${hud.modeTimer.toFixed(1)}s · ${t.checkpoint} ${hud.checkpointIndex + 1}/${hud.totalCheckpoints}`}
            </div>
          )}
        </div>

        {/* Right: Utility Buttons + Quick Mood Toggle */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {mpRoom && (
              <button
                onClick={() => setChatOpen((v) => !v)}
                className="p-2 bg-[#0B0F16]/88 border border-white/12 text-slate-200 hover:border-[#1D8CF8] rounded-sm cursor-pointer"
                title="Chat"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => { onPlayClick(); setHeadlightsOn(!headlightsOn); }}
              className={`p-2 bg-[#0B0F16]/88 border rounded-sm cursor-pointer ${headlightsOn ? 'border-[#1D8CF8] text-white' : 'border-white/12 text-slate-400'}`}
              title={`${t.headlights} (L)`}
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              onClick={() => { onPlayClick(); cycleCameraMode(); }}
              className="flex items-center gap-1 px-2.5 py-2 bg-[#0B0F16]/88 border border-white/12 text-slate-200 hover:border-[#1D8CF8] rounded-sm text-[11px] font-medium cursor-pointer"
              title={`${t.camera} (C)`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline capitalize">{cameraMode}</span>
            </button>
            <button
              onClick={() => { onPlayClick(); onResetCar(); }}
              className="p-2 bg-[#0B0F16]/88 border border-white/12 text-slate-200 hover:border-white/35 rounded-sm cursor-pointer"
              title="Reset (R)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => { onPlayClick(); setPaused(true); }}
              className="p-2 bg-[#0B0F16]/88 border border-white/12 text-slate-200 hover:border-white/35 rounded-sm cursor-pointer"
              title={`${t.pause} (Esc)`}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-1 bg-[#0B0F16]/85 border border-white/10 p-1 rounded-sm">
            <button
              onClick={() => { onPlayClick(); setTimeOfDay('day'); }}
              className={`p-1.5 rounded-sm cursor-pointer ${timeOfDay === 'day' ? 'bg-[#1D8CF8] text-white' : 'text-slate-400 hover:text-white'}`}
              title="Day"
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => { onPlayClick(); setTimeOfDay('sunset'); }}
              className={`p-1.5 rounded-sm cursor-pointer ${timeOfDay === 'sunset' ? 'bg-[#1D8CF8] text-white' : 'text-slate-400 hover:text-white'}`}
              title="Sunset"
            >
              <Sunset className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => { onPlayClick(); setTimeOfDay('night'); }}
              className={`p-1.5 rounded-sm cursor-pointer ${timeOfDay === 'night' ? 'bg-[#1D8CF8] text-white' : 'text-slate-400 hover:text-white'}`}
              title="Night"
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
            <span className="h-4 w-px bg-white/12 mx-0.5" />
            <button
              onClick={() => { onPlayClick(); setWeather(weather === 'rain' ? 'clear' : 'rain'); }}
              className={`p-1.5 rounded-sm cursor-pointer ${weather === 'rain' ? 'bg-[#1D8CF8] text-white' : 'text-slate-400 hover:text-white'}`}
              title={weather === 'rain' ? 'Rain' : 'Clear'}
            >
              <CloudRain className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Multiplayer Chat Overlay */}
      {mpRoom && chatOpen && (
        <div className="pointer-events-auto fixed top-16 right-4 w-72 bg-[#0B0F16]/94 border border-white/12 rounded-sm flex flex-col max-h-60">
          <div className="flex-1 overflow-y-auto drift-scroll p-2.5 flex flex-col gap-1">
            {mpChat.slice(-18).map((m) => (
              <div key={m.id} className={`text-[11px] ${m.system ? 'text-slate-400 italic' : 'text-slate-200'}`}>
                {!m.system && <span className="font-semibold text-[#1D8CF8] mr-1">{m.senderName}:</span>}
                {m.text}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatText.trim()) return;
              onSendChat(chatText.trim());
              setChatText('');
            }}
            className="flex border-t border-white/10"
          >
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder={t.sendMessage}
              className="flex-1 px-2.5 py-1.5 text-xs bg-transparent text-white outline-none"
            />
            <button type="submit" className="px-2.5 text-[#1D8CF8] cursor-pointer">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Bottom Right Digital Tachometer & Speedometer (Desktop) */}
      <div className="hidden md:flex fixed bottom-4 right-4 items-end gap-3 bg-[#0B0F16]/90 border border-white/12 px-4 py-3 rounded-sm">
        <div className="flex flex-col gap-1.5 w-40">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{spec.name.replace('Chevrolet ', '')}</span>
            <span className="font-mono tabular-nums">{hud.rpm} RPM</span>
          </div>
          <div className="h-2 bg-white/10 rounded-sm overflow-hidden">
            <div
              className={`h-full transition-all duration-75 ${redline ? 'bg-[#EF4444]' : 'bg-[#1D8CF8]'}`}
              style={{ width: `${rpmPct}%` }}
            />
          </div>
          {hud.turboBar > 0.05 && (
            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span>BOOST</span>
              <div className="flex-1 h-1 bg-white/10 rounded-sm overflow-hidden">
                <div className="h-full bg-[#38BDF8]" style={{ width: `${hud.turboBar * 100}%` }} />
              </div>
            </div>
          )}
        </div>
        <div className="text-right">
          <div className="font-display text-4xl font-bold text-white tabular-nums leading-none">
            {hud.speedKmh}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">km/h</div>
        </div>
        <div className="w-10 h-11 bg-[#141A24] border border-white/15 rounded-sm flex items-center justify-center font-display text-xl font-bold text-[#1D8CF8]">
          {hud.gear < 0 ? 'R' : hud.gear}
        </div>
      </div>

      {/* Desktop Keyboard Hint */}
      <div className="hidden md:block fixed bottom-4 left-4 text-[11px] font-mono text-slate-300/80 bg-[#0B0F16]/75 border border-white/8 px-3 py-1.5 rounded-sm">
        WASD / Arrows · Space Handbrake · C Camera · R Reset · L Lights
      </div>

      {/* Mobile Multi-Touch Controls (always available on small screens / touch devices) */}
      <div className="flex md:hidden fixed inset-x-0 bottom-0 justify-between items-end p-3 pb-4 pointer-events-none">
        {/* Left: Steering buttons */}
        <div className="pointer-events-auto flex gap-2.5">
          <button
            className="touch-control w-16 h-16 bg-[#0B0F16]/80 border border-white/25 active:bg-[#1D8CF8] rounded-sm flex items-center justify-center text-white"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setSteerLeft(true); }}
            onPointerUp={() => setSteerLeft(false)}
            onPointerCancel={() => setSteerLeft(false)}
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            className="touch-control w-16 h-16 bg-[#0B0F16]/80 border border-white/25 active:bg-[#1D8CF8] rounded-sm flex items-center justify-center text-white"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setSteerRight(true); }}
            onPointerUp={() => setSteerRight(false)}
            onPointerCancel={() => setSteerRight(false)}
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>

        {/* Center Compact Speed Readout */}
        <div className="bg-[#0B0F16]/82 border border-white/12 px-3 py-1 rounded-sm text-center mb-1">
          <span className="font-display text-lg font-bold text-white tabular-nums">{hud.speedKmh}</span>
          <span className="text-[10px] text-slate-400 ml-1">km/h · {hud.gear < 0 ? 'R' : hud.gear}</span>
        </div>

        {/* Right: Handbrake, Brake, Gas */}
        <div className="pointer-events-auto flex items-end gap-2">
          {manualGearbox && (
            <div className="flex flex-col gap-1">
              <button onClick={() => onShiftGear(1)} className="w-10 h-8 bg-[#141A24]/90 border border-white/20 text-xs font-bold text-white rounded-sm">+</button>
              <button onClick={() => onShiftGear(-1)} className="w-10 h-8 bg-[#141A24]/90 border border-white/20 text-xs font-bold text-white rounded-sm">-</button>
            </div>
          )}
          <button
            className="touch-control w-14 h-12 bg-[#EF4444]/35 border border-[#EF4444]/70 active:bg-[#EF4444] rounded-sm text-[10px] font-display font-bold text-white"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHandbrake(true); }}
            onPointerUp={() => setHandbrake(false)}
            onPointerCancel={() => setHandbrake(false)}
          >
            BRK
          </button>
          <button
            className="touch-control w-14 h-16 bg-[#0B0F16]/85 border border-white/25 active:bg-[#EF4444] rounded-sm text-[11px] font-display font-semibold text-white"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setBrake(true); }}
            onPointerUp={() => setBrake(false)}
            onPointerCancel={() => setBrake(false)}
          >
            S
          </button>
          <button
            className="touch-control w-16 h-20 bg-[#1D8CF8]/35 border border-[#1D8CF8] active:bg-[#1D8CF8] rounded-sm text-xs font-display font-bold text-white"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setThrottle(true); }}
            onPointerUp={() => setThrottle(false)}
            onPointerCancel={() => setThrottle(false)}
          >
            GAS
          </button>
        </div>
      </div>

      {/* Pause Menu Overlay */}
      {paused && (
        <div className="pointer-events-auto fixed inset-0 z-40 bg-[#07090D]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-[320px] bg-[#0D1118] border border-white/15 p-5 rounded-sm flex flex-col gap-2.5">
            <h2 className="font-display text-xl font-bold text-white mb-2">{t.pause}</h2>
            <button
              onClick={() => { onPlayClick(); setPaused(false); }}
              className="w-full py-2.5 text-sm font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer"
            >
              {t.resume}
            </button>
            <button
              onClick={() => { onPlayClick(); onResetCar(); setPaused(false); }}
              className="w-full py-2.5 text-sm font-medium bg-[#141A24] border border-white/12 text-white hover:border-white/30 rounded-sm cursor-pointer"
            >
              {t.restart}
            </button>
            <button
              onClick={() => { onPlayClick(); setPaused(false); setScreen('tuning'); }}
              className="w-full py-2.5 text-sm font-medium bg-[#141A24] border border-white/12 text-white hover:border-white/30 rounded-sm cursor-pointer"
            >
              {t.tuning}
            </button>
            <button
              onClick={() => { onPlayClick(); setPaused(false); setScreen('menu'); }}
              className="w-full py-2.5 text-sm font-medium bg-[#141A24] border border-white/12 text-slate-300 hover:text-white rounded-sm cursor-pointer"
            >
              {t.exitToMenu}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
