import { useEffect, useState } from 'react';
import { Award, CloudRain, Moon, Sun, Sunrise, Sunset, Trophy } from 'lucide-react';
import { useTranslations, type LanguageId } from '../game/i18n';
import { MAP_LIST } from '../game/maps';
import type { LeaderboardEntry, TimeOfDayId, WeatherId } from '../game/multiplayerTypes';
import { getVehicleById, VEHICLES } from '../game/vehicles';
import { useGameStore, type GameModeId, type GraphicsPresetId } from '../store/gameStore';

interface SecondaryProps {
  onPlayClick: () => void;
}

export function MapsScreen({ onPlayClick }: SecondaryProps) {
  const {
    language,
    selectedMapId,
    selectedMode,
    weather,
    timeOfDay,
    setMap,
    setMode,
    setWeather,
    setTimeOfDay,
    setScreen,
  } = useGameStore();
  const t = useTranslations(language);

  const modes: Array<{ id: GameModeId; label: string }> = [
    { id: 'free', label: t.freeDrive },
    { id: 'drift', label: t.driftMode },
    { id: 'battle', label: t.driftBattle },
    { id: 'drag', label: t.dragRacing },
    { id: 'career', label: t.careerMode },
    { id: 'parking', label: t.parkingMode },
    { id: 'time-attack', label: t.timeAttack },
  ];

  const times: Array<{ id: TimeOfDayId; label: string; icon: React.ReactNode }> = [
    { id: 'day', label: t.day, icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'sunrise', label: t.sunrise, icon: <Sunrise className="w-3.5 h-3.5" /> },
    { id: 'sunset', label: t.sunset, icon: <Sunset className="w-3.5 h-3.5" /> },
    { id: 'night', label: t.night, icon: <Moon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-30 bg-[#07090D]/92 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-[980px] bg-[#0D1118] border border-white/12 rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button onClick={() => { onPlayClick(); setScreen('menu'); }} className="text-xs text-slate-400 hover:text-white cursor-pointer">
              ← {t.back}
            </button>
            <h2 className="font-display text-lg font-bold text-white">{t.selectMap}</h2>
          </div>
          <button
            onClick={() => { onPlayClick(); setScreen('playing'); }}
            className="px-5 py-2 text-xs font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer"
          >
            {t.startDrive}
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {/* 6 Maps Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {MAP_LIST.map((m) => {
              const active = m.id === selectedMapId;
              const name = language === 'ru' ? m.nameRu : language === 'en' ? m.nameEn : m.nameUz;
              const desc = language === 'en' ? m.subtitleEn : m.subtitleUz;
              return (
                <button
                  key={m.id}
                  onClick={() => { onPlayClick(); setMap(m.id); }}
                  className={`text-left p-4 rounded-sm border transition-colors cursor-pointer ${
                    active ? 'bg-[#1D8CF8]/14 border-[#1D8CF8]' : 'bg-[#121721] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono text-slate-400 uppercase">{m.id}</span>
                    <span className="w-3 h-1 rounded-full" style={{ backgroundColor: m.accent }} />
                  </div>
                  <div className="font-display text-base font-bold text-white">{name}</div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{desc}</p>
                </button>
              );
            })}
          </div>

          {/* Game Modes */}
          <div className="flex flex-col gap-2 pt-3 border-t border-white/8">
            <span className="text-xs text-slate-400">{t.selectMode}</span>
            <div className="flex flex-wrap gap-2">
              {modes.map((md) => (
                <button
                  key={md.id}
                  onClick={() => { onPlayClick(); setMode(md.id); }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedMode === md.id ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {md.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day & Weather */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/8">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-slate-400 mr-1">{t.timeOfDay}:</span>
              {times.map((tm) => (
                <button
                  key={tm.id}
                  onClick={() => { onPlayClick(); setTimeOfDay(tm.id); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                    timeOfDay === tm.id ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/10 text-slate-300'
                  }`}
                >
                  {tm.icon}
                  {tm.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">{t.weather}:</span>
              {(['clear', 'rain'] as WeatherId[]).map((w) => (
                <button
                  key={w}
                  onClick={() => { onPlayClick(); setWeather(w); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                    weather === w ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/10 text-slate-300'
                  }`}
                >
                  {w === 'rain' ? <CloudRain className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  {w === 'rain' ? t.rain : t.clear}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LeaderboardsScreen({ onPlayClick }: SecondaryProps) {
  const { language, setScreen } = useGameStore();
  const t = useTranslations(language);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/leaderboards')
      .then((r) => r.json())
      .then((d: { entries?: LeaderboardEntry[] }) => {
        setEntries(Array.isArray(d.entries) ? d.entries : []);
      })
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-30 bg-[#07090D]/92 flex items-center justify-center p-4">
      <div className="w-full max-w-[780px] bg-[#0D1118] border border-white/12 rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button onClick={() => { onPlayClick(); setScreen('menu'); }} className="text-xs text-slate-400 hover:text-white cursor-pointer">
              ← {t.back}
            </button>
            <Trophy className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="font-display text-lg font-bold text-white">{t.leaderboards}</h2>
          </div>
        </div>
        <div className="p-5 max-h-[420px] overflow-y-auto drift-scroll">
          {loading ? (
            <p className="text-xs text-slate-400 text-center py-8">Yuklanmoqda...</p>
          ) : entries.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Hozircha natijalar yo&apos;q. Drift qiling va birinchi bo&apos;lib reytingga kiring!
            </p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-[11px] text-slate-400">
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3">Vehicle</th>
                  <th className="py-2 pr-3">Map</th>
                  <th className="py-2 text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={e.id} className="border-b border-white/6 text-xs">
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-400">{i + 1}</td>
                    <td className="py-2.5 pr-3 font-semibold text-white">{e.playerName}</td>
                    <td className="py-2.5 pr-3 text-slate-300">{getVehicleById(e.carId).name.replace('Chevrolet ', '')}</td>
                    <td className="py-2.5 pr-3 text-slate-400 uppercase">{e.mapId}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1D8CF8] font-semibold">
                      {e.score.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProfileScreen({ onPlayClick }: SecondaryProps) {
  const { language, profile, updateProfile, setScreen } = useGameStore();
  const t = useTranslations(language);

  const achievements = [
    { id: 'first_drift', title: 'Birinchi drift', desc: '500+ ball bitta driftda' },
    { id: 'combo_master', title: 'Kombo ustasi', desc: '4x yoki undan yuqori kombo' },
    { id: 'street_legend', title: "Ko'cha afsonasi", desc: '5,000+ ball bitta driftda' },
    { id: 'tire_burner', title: 'Shina yondiruvchi', desc: '10 ta muvaffaqiyatli drift' },
  ];

  return (
    <div className="fixed inset-0 z-30 bg-[#07090D]/92 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-[780px] bg-[#0D1118] border border-white/12 rounded-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <button onClick={() => { onPlayClick(); setScreen('menu'); }} className="text-xs text-slate-400 hover:text-white cursor-pointer">
              ← {t.back}
            </button>
            <h2 className="font-display text-lg font-bold text-white">{t.profile}</h2>
          </div>
        </div>

        <div className="p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <div
              className="w-14 h-14 rounded-sm flex items-center justify-center font-display text-xl font-bold text-white"
              style={{ backgroundColor: profile.avatarColor }}
            >
              {profile.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-[11px] text-slate-400 block mb-1">Haydovchi ismi</label>
              <input
                type="text"
                value={profile.name}
                maxLength={20}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="w-full max-w-xs px-3 py-1.5 text-sm bg-[#141A24] border border-white/15 text-white rounded-sm outline-none focus:border-[#1D8CF8]"
              />
            </div>
            <div className="flex gap-2">
              {['#1D8CF8', '#EF4444', '#10B981', '#F59E0B', '#A855F7'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateProfile({ avatarColor: c })}
                  className={`w-6 h-6 rounded-sm border cursor-pointer ${profile.avatarColor === c ? 'border-white' : 'border-white/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/8">
            <div className="p-3 bg-[#141A24] border border-white/8 rounded-sm">
              <div className="text-[11px] text-slate-400">{t.level}</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">{profile.level}</div>
            </div>
            <div className="p-3 bg-[#141A24] border border-white/8 rounded-sm">
              <div className="text-[11px] text-slate-400">XP</div>
              <div className="font-display text-xl font-bold text-[#1D8CF8] tabular-nums">{profile.xp.toLocaleString()}</div>
            </div>
            <div className="p-3 bg-[#141A24] border border-white/8 rounded-sm">
              <div className="text-[11px] text-slate-400">{t.bestScore}</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">{profile.bestScoreAllTime.toLocaleString()}</div>
            </div>
            <div className="p-3 bg-[#141A24] border border-white/8 rounded-sm">
              <div className="text-[11px] text-slate-400">{t.garage}</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">{VEHICLES.length}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/8">
            <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-white">
              <Award className="w-4 h-4 text-[#1D8CF8]" />
              {t.achievements}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {achievements.map((a) => {
                const done = profile.achievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className={`p-3 rounded-sm border ${done ? 'bg-[#1D8CF8]/12 border-[#1D8CF8]/60' : 'bg-[#121720] border-white/8 opacity-65'}`}
                  >
                    <div className="text-xs font-semibold text-white">{a.title}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{a.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsScreen({ onPlayClick }: SecondaryProps) {
  const {
    language,
    graphics,
    soundEnabled,
    soundVolume,
    showFps,
    gyroEnabled,
    manualGearbox,
    setLanguage,
    setGraphics,
    setSoundEnabled,
    setSoundVolume,
    setShowFps,
    setGyroEnabled,
    setManualGearbox,
    setScreen,
  } = useGameStore();
  const t = useTranslations(language);

  return (
    <div className="fixed inset-0 z-30 bg-[#07090D]/92 flex items-center justify-center p-4">
      <div className="w-full max-w-[560px] bg-[#0D1118] border border-white/12 rounded-sm overflow-hidden">
        <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/10">
          <button onClick={() => { onPlayClick(); setScreen('menu'); }} className="text-xs text-slate-400 hover:text-white cursor-pointer">
            ← {t.back}
          </button>
          <h2 className="font-display text-lg font-bold text-white">{t.settings}</h2>
        </div>

        <div className="p-5 flex flex-col gap-5 text-xs">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">{t.language}</span>
            <div className="flex gap-1.5">
              {([['uz', "O'zbek"], ['ru', 'Русский'], ['en', 'English']] as Array<[LanguageId, string]>).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => { onPlayClick(); setLanguage(id); }}
                  className={`px-3 py-1.5 rounded-sm border cursor-pointer ${
                    language === id ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">{t.graphics}</span>
            <div className="flex gap-1.5">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsPresetId[]).map((g) => (
                <button
                  key={g}
                  onClick={() => { onPlayClick(); setGraphics(g); }}
                  className={`px-3 py-1.5 capitalize rounded-sm border cursor-pointer ${
                    graphics === g ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">{t.sound}</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`px-3 py-1.5 rounded-sm border cursor-pointer ${
                  soundEnabled ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-400'
                }`}
              >
                {soundEnabled ? 'ON' : 'OFF'}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundVolume}
                onChange={(e) => setSoundVolume(Number(e.target.value))}
                className="drift-slider w-24"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">Manual Gearbox (Q / E)</span>
            <button
              onClick={() => setManualGearbox(!manualGearbox)}
              className={`px-3 py-1.5 rounded-sm border cursor-pointer ${
                manualGearbox ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-400'
              }`}
            >
              {manualGearbox ? 'Manual' : 'Auto'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">{t.gyroscope} (Mobile)</span>
            <button
              onClick={() => setGyroEnabled(!gyroEnabled)}
              className={`px-3 py-1.5 rounded-sm border cursor-pointer ${
                gyroEnabled ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-400'
              }`}
            >
              {gyroEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-300">FPS Display</span>
            <button
              onClick={() => setShowFps(!showFps)}
              className={`px-3 py-1.5 rounded-sm border cursor-pointer ${
                showFps ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white' : 'bg-[#141A24] border-white/12 text-slate-400'
              }`}
            >
              {showFps ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
