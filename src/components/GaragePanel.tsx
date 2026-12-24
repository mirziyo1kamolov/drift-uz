import { DoorOpen, Flame, Lightbulb, Power, Wrench } from 'lucide-react';
import { useTranslations } from '../game/i18n';
import { computePerformanceStats, getVehicleById, VEHICLES } from '../game/vehicles';
import { useGameStore } from '../store/gameStore';

interface GaragePanelProps {
  onPlayClick: () => void;
  onTriggerIgnition: () => void;
  onRevPulse: () => void;
  onAppearanceChange: () => void;
}

const REFERENCE_PHOTOS: Record<string, string> = {
  'malibu-2-xl': '/assets/aistudio/image_9e36eddf.png',
};

export function GaragePanel({
  onPlayClick,
  onTriggerIgnition,
  onRevPulse,
  onAppearanceChange,
}: GaragePanelProps) {
  const {
    language,
    selectedCarId,
    headlightsOn,
    doorsOpen,
    engineRunning,
    garageCameraPreset,
    selectCar,
    setScreen,
    setHeadlightsOn,
    setDoorsOpen,
    setEngineRunning,
    setGarageCameraPreset,
  } = useGameStore();
  const tuning = useGameStore((s) => s.getCurrentTuning());
  const t = useTranslations(language);

  const spec = getVehicleById(selectedCarId);
  const stats = computePerformanceStats(spec, tuning);
  const refPhoto = REFERENCE_PHOTOS[spec.id];

  const statBar = (label: string, val: number, unitText: string) => (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-400">{label}</span>
        <span className="font-mono tabular-nums text-white">{unitText}</span>
      </div>
      <div className="h-1 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#1D8CF8] transition-all duration-200"
          style={{ width: `${Math.min(100, Math.max(8, val))}%` }}
        />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4">
      {/* Top Row: Minimal Brand Back + Showroom Controls */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#0B0F16]/92 border border-white/12 p-4 rounded-sm max-w-[304px] w-full">
          <button
            onClick={() => {
              onPlayClick();
              setScreen('menu');
            }}
            className="text-xs text-slate-400 hover:text-white mb-2 block cursor-pointer"
          >
            ← {t.back}
          </button>
          <h2 className="font-display text-xl font-bold text-white leading-tight">{spec.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            {spec.year} · {spec.engineLabel} · {stats.drivetrain}
          </p>

          {refPhoto && (
            <div className="mt-3 bg-[#F4F6F9] rounded-sm p-1.5 border border-white/15 overflow-hidden">
              <img
                src={refPhoto}
                alt={spec.name}
                className="w-full h-24 object-contain"
              />
              <div className="text-[9px] font-mono text-slate-600 text-right pr-1 -mt-1">
                {language === 'uz' ? 'Asl ko‘rinish namunasi' : language === 'ru' ? 'Эталонный вид' : 'Real reference photo'}
              </div>
            </div>
          )}

          <div className="mt-3.5 flex flex-col gap-2">
            {statBar(t.horsepower, (stats.horsepower / 600) * 100, `${stats.horsepower} HP`)}
            {statBar(t.torque, (stats.torqueNm / 800) * 100, `${stats.torqueNm} Nm`)}
            {statBar(t.topSpeed, (stats.topSpeedKmh / 340) * 100, `${stats.topSpeedKmh} km/h`)}
            {statBar(t.handling, stats.handling, `${stats.handling}`)}
            {statBar(t.driftRating, stats.driftAbility, `${stats.driftAbility}`)}
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/8 text-slate-400">
              <span>{t.weight}: <span className="text-white tabular-nums">{stats.massKg} kg</span></span>
              <span>{t.zeroHundred}: <span className="text-white tabular-nums">{stats.zeroToHundred}s</span></span>
            </div>
          </div>

          <p className="mt-3 pt-2.5 border-t border-white/8 text-[10px] leading-relaxed text-slate-400">
            <strong className="text-slate-300">{t.modelNoteTitle}:</strong> {spec.note}
          </p>
        </div>

        {/* Top-right Quick Showroom Actions */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              onClick={() => {
                onPlayClick();
                setHeadlightsOn(!headlightsOn);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                headlightsOn ? 'bg-[#1D8CF8]/20 border-[#1D8CF8] text-white' : 'bg-[#0B0F16]/90 border-white/12 text-slate-300'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {t.headlights}
            </button>
            <button
              onClick={() => {
                onPlayClick();
                setDoorsOpen(!doorsOpen);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                doorsOpen ? 'bg-[#1D8CF8]/20 border-[#1D8CF8] text-white' : 'bg-[#0B0F16]/90 border-white/12 text-slate-300'
              }`}
            >
              <DoorOpen className="w-3.5 h-3.5" />
              {t.doors}
            </button>
            <button
              onClick={() => {
                const next = !engineRunning;
                setEngineRunning(next);
                if (next) onTriggerIgnition();
              }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-sm border cursor-pointer whitespace-nowrap shrink-0 ${
                engineRunning ? 'bg-[#EF4444]/25 border-[#EF4444] text-white' : 'bg-[#0B0F16]/90 border-white/12 text-slate-300'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {engineRunning ? t.stopEngine : t.startEngine}
            </button>
            <button
              onClick={onRevPulse}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#0B0F16]/90 border border-white/12 text-slate-200 hover:border-white/35 rounded-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5 text-[#F59E0B]" />
              {t.revEngine}
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#0B0F16]/90 border border-white/10 p-1 rounded-sm">
            {(['orbit', 'front', 'side', 'rear', 'wheels', 'interior'] as const).map((preset) => (
              <button
                key={preset}
                onClick={() => {
                  onPlayClick();
                  setGarageCameraPreset(preset);
                }}
                className={`px-2.5 py-1 text-[11px] font-medium capitalize rounded-sm cursor-pointer whitespace-nowrap shrink-0 ${
                  garageCameraPreset === preset ? 'bg-[#1D8CF8] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={() => {
                onPlayClick();
                setScreen('tuning');
              }}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-display font-semibold bg-[#141B26] border border-white/20 hover:border-[#1D8CF8] text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wrench className="w-3.5 h-3.5" />
              {t.customize}
            </button>
            <button
              onClick={() => {
                onPlayClick();
                setScreen('playing');
              }}
              className="px-5 py-2 text-xs font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.startDrive}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom 16-Car Horizontal Showroom Strip */}
      <div className="pointer-events-auto bg-[#0B0F16]/92 border border-white/12 p-2.5 rounded-sm">
        <div className="flex items-center justify-between px-1 pb-2 text-[11px] text-slate-400">
          <span>{t.selectVehicle} ({VEHICLES.length})</span>
          <span>Chevrolet Uzbekistan Fleet</span>
        </div>
        <div className="flex gap-2 overflow-x-auto drift-scroll pb-1">
          {VEHICLES.map((v) => {
            const active = v.id === selectedCarId;
            const thumb = REFERENCE_PHOTOS[v.id];
            return (
              <button
                key={v.id}
                onClick={() => {
                  onPlayClick();
                  selectCar(v.id);
                  onAppearanceChange();
                }}
                className={`min-w-[160px] text-left px-3 py-2 rounded-sm border transition-colors cursor-pointer shrink-0 flex flex-col justify-between ${
                  active
                    ? 'bg-[#1D8CF8]/16 border-[#1D8CF8] text-white'
                    : 'bg-[#121720] border-white/8 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0"
                    style={{ backgroundColor: v.defaultColor }}
                  />
                  <span className="text-[10px] font-mono text-slate-400">{v.drivetrain}</span>
                </div>
                {thumb && (
                  <div className="mt-1.5 bg-[#F4F6F9] rounded-sm px-1 py-0.5 flex items-center justify-center">
                    <img src={thumb} alt={v.name} className="h-9 w-auto object-contain" />
                  </div>
                )}
                <div className="font-display text-xs font-semibold mt-1.5 truncate">{v.name.replace('Chevrolet ', '')}</div>
                <div className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                  {v.horsepower} HP · {v.year}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
