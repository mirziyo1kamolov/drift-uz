import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useTranslations } from '../game/i18n';
import type {
  BrakeDiscId,
  DiffType,
  DrivetrainType,
  ExhaustStyle,
  FrontBumperId,
  GrilleId,
  HeadlightStyle,
  HoodId,
  LiveryId,
  PaintFinish,
  RearBumperId,
  RimDesignId,
  RoofStyle,
  SideSkirtId,
  SpoilerId,
  TaillightStyle,
  TireCompoundId,
  TurboStage,
} from '../game/multiplayerTypes';
import { computePerformanceStats, getVehicleById } from '../game/vehicles';
import { useGameStore } from '../store/gameStore';

type TuningTab = 'paint' | 'exterior' | 'wheels' | 'suspension' | 'engine' | 'interior';

const PAINT_SWATCHES = [
  '#111419', '#0B132B', '#FFFFFF', '#D6DBE2', '#475569',
  '#B91C1C', '#1D4ED8', '#0284C7', '#0F766E', '#CA8A04', '#7E22CE',
];

const RIM_COLORS = ['#C7CDD6', '#111419', '#B89B5E', '#64748B', '#DC2626', '#E5E7EB'];
const CALIPER_COLORS = ['#DC2626', '#1D8CF8', '#FACC15', '#10B981', '#F97316', '#94A3B8'];

interface TuningPanelProps {
  onAppearanceChange: () => void;
  onPlayClick: () => void;
}

export function TuningPanel({ onAppearanceChange, onPlayClick }: TuningPanelProps) {
  const {
    language,
    selectedCarId,
    tuningByCar,
    compareStock,
    savedPresets,
    updateTuning,
    resetCarTuning,
    setCompareStock,
    savePreset,
    loadPreset,
    deletePreset,
    setScreen,
    setGarageCameraPreset,
  } = useGameStore();

  const t = useTranslations(language);
  const spec = getVehicleById(selectedCarId);
  const tuning = useGameStore((s) => s.getCurrentTuning());
  const stats = computePerformanceStats(spec, tuning);

  const [tab, setTab] = useState<TuningTab>('paint');
  const [collapsed, setCollapsed] = useState(false);
  const [presetName, setPresetName] = useState('');

  const apply = (patch: Parameters<typeof updateTuning>[0]) => {
    updateTuning(patch);
    onAppearanceChange();
    onPlayClick();
  };

  const tabs: Array<{ id: TuningTab; label: string; cam: 'orbit' | 'front' | 'wheels' | 'side' | 'interior' }> = [
    { id: 'paint', label: t.paint, cam: 'orbit' },
    { id: 'exterior', label: t.exterior, cam: 'front' },
    { id: 'wheels', label: t.wheels, cam: 'wheels' },
    { id: 'suspension', label: t.suspension, cam: 'side' },
    { id: 'engine', label: t.engine, cam: 'front' },
    { id: 'interior', label: t.interior, cam: 'interior' },
  ];

  const OptionBtn = ({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) => (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-medium rounded-sm border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
        active
          ? 'bg-[#1D8CF8] border-[#1D8CF8] text-white'
          : 'bg-[#141A24] border-white/10 text-slate-300 hover:border-white/30 hover:text-white'
      }`}
    >
      {label}
    </button>
  );

  const SliderRow = ({
    label,
    value,
    min,
    max,
    step,
    suffix,
    onChange,
  }: {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    suffix?: string;
    onChange: (val: number) => void;
  }) => (
    <label className="flex flex-col gap-1 min-w-[140px]">
      <div className="flex items-center justify-between text-[11px] text-slate-300">
        <span>{label}</span>
        <span className="font-mono tabular-nums text-white">
          {value.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)}
          {suffix ?? ''}
        </span>
      </div>
      <input
        type="range"
        className="drift-slider w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );

  const carPresets = savedPresets.filter((p) => p.carId === spec.id);
  void tuningByCar;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 pointer-events-none flex flex-col items-center">
      {/* Compact top-left live stats bar */}
      <div className="fixed top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-4 bg-[#0B0F16]/92 border border-white/10 px-4 py-2 rounded-sm">
          <button
            onClick={() => {
              onPlayClick();
              setScreen('garage');
            }}
            className="text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            ← {t.garage}
          </button>
          <span className="h-4 w-px bg-white/12" />
          <div className="text-sm font-display font-semibold text-white whitespace-nowrap">{spec.name}</div>
          <span className="hidden sm:inline text-xs text-slate-400 tabular-nums whitespace-nowrap">
            {stats.horsepower} HP · {stats.torqueNm} Nm · {stats.drivetrain} · {stats.topSpeedKmh} km/h
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() => {
              onPlayClick();
              setCompareStock(!compareStock);
            }}
            className={`px-3 py-2 text-xs font-medium rounded-sm border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              compareStock
                ? 'bg-[#EF4444] border-[#EF4444] text-white'
                : 'bg-[#0B0F16]/92 border-white/15 text-slate-200 hover:border-white/35'
            }`}
          >
            {compareStock ? 'Stock Preview ON' : t.compareBeforeAfter}
          </button>
          <button
            onClick={() => {
              onPlayClick();
              resetCarTuning();
              onAppearanceChange();
            }}
            title={t.resetStock}
            className="p-2 bg-[#0B0F16]/92 border border-white/15 text-slate-300 hover:text-white rounded-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              onPlayClick();
              setScreen('playing');
            }}
            className="px-4 py-2 text-xs font-display font-semibold bg-[#1D8CF8] hover:bg-[#197be0] text-white rounded-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.startDrive}
          </button>
        </div>
      </div>

      {/* Collapse handle */}
      <button
        onClick={() => setCollapsed((v) => !v)}
        className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 bg-[#0B0F16]/95 border border-b-0 border-white/12 text-[11px] text-slate-300 hover:text-white rounded-t-sm cursor-pointer"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? t.showControls : t.hideControls}</span>
      </button>

      {/* Main bottom tuning dock */}
      <div
        className={`pointer-events-auto w-full max-w-[1060px] bg-[#0B0F16]/96 border border-b-0 border-white/12 transition-transform duration-200 ${
          collapsed ? 'translate-y-full' : 'translate-y-0'
        }`}
      >
        {/* Tab bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-white/8 overflow-x-auto drift-scroll">
          <div className="flex items-center gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onPlayClick();
                  setTab(item.id);
                  setGarageCameraPreset(item.cam);
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-[#1D8CF8] text-white'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-1.5">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="Preset nomi..."
              maxLength={24}
              className="w-28 px-2 py-1 text-xs bg-[#141A24] border border-white/12 text-white rounded-sm outline-none focus:border-[#1D8CF8]"
            />
            <button
              onClick={() => {
                onPlayClick();
                savePreset(presetName || `${spec.id} custom`);
                setPresetName('');
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-xs bg-[#1A2332] border border-white/15 text-white hover:border-[#1D8CF8] rounded-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              {t.savePreset}
            </button>
          </div>
        </div>

        {/* Active Tab Controls */}
        <div className="px-4 py-3.5 max-h-[210px] overflow-y-auto drift-scroll">
          {tab === 'paint' && (
            <div className="flex flex-wrap items-start gap-6">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-slate-400">Rang / Color</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PAINT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => apply({ paintColor: hex })}
                      className={`w-7 h-7 rounded-sm border cursor-pointer ${
                        tuning.paintColor.toLowerCase() === hex.toLowerCase()
                          ? 'border-[#1D8CF8] ring-1 ring-[#1D8CF8]'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={tuning.paintColor}
                    onChange={(e) => apply({ paintColor: e.target.value })}
                    className="w-8 h-7 bg-transparent border border-white/20 rounded-sm cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-slate-400">Finish</span>
                <div className="flex items-center gap-1.5">
                  {(['gloss', 'matte', 'metallic', 'pearl'] as PaintFinish[]).map((f) => (
                    <OptionBtn
                      key={f}
                      active={tuning.paintFinish === f}
                      label={f}
                      onClick={() => apply({ paintFinish: f })}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-slate-400">Livery / Vinyl</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['none', 'stripes', 'side-fade', 'drift-uz', 'two-tone'] as LiveryId[]).map((lv) => (
                    <OptionBtn
                      key={lv}
                      active={tuning.livery === lv}
                      label={lv}
                      onClick={() => apply({ livery: lv })}
                    />
                  ))}
                  {tuning.livery !== 'none' && (
                    <input
                      type="color"
                      value={tuning.liveryColor}
                      onChange={(e) => apply({ liveryColor: e.target.value })}
                      className="w-7 h-7 bg-transparent border border-white/20 rounded-sm cursor-pointer"
                    />
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-slate-400">Davlat raqami (UZ Plate)</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={tuning.plateRegion}
                    maxLength={2}
                    onChange={(e) => apply({ plateRegion: e.target.value.replace(/[^0-9]/g, '') })}
                    className="w-11 px-2 py-1 text-xs font-mono bg-[#141A24] border border-white/15 text-white rounded-sm text-center"
                    placeholder="01"
                  />
                  <input
                    type="text"
                    value={tuning.plateText}
                    maxLength={8}
                    onChange={(e) => apply({ plateText: e.target.value.toUpperCase() })}
                    className="w-28 px-2 py-1 text-xs font-mono bg-[#141A24] border border-white/15 text-white rounded-sm"
                    placeholder="A 777 AA"
                  />
                </div>
              </div>

              <SliderRow
                label="Window Tint"
                value={tuning.windowTint * 100}
                min={0}
                max={95}
                step={5}
                suffix="%"
                onChange={(v) => apply({ windowTint: v / 100 })}
              />

              {carPresets.length > 0 && (
                <div className="w-full flex items-center gap-2 pt-2 border-t border-white/8 flex-wrap">
                  <span className="text-[11px] text-slate-400">Saved:</span>
                  {carPresets.map((p) => (
                    <div key={p.id} className="flex items-center gap-1 bg-[#141A24] border border-white/10 px-2 py-1 rounded-sm">
                      <button
                        onClick={() => {
                          onPlayClick();
                          loadPreset(p.id);
                          onAppearanceChange();
                        }}
                        className="text-xs text-white hover:text-[#1D8CF8] cursor-pointer"
                      >
                        {p.name}
                      </button>
                      <button onClick={() => deletePreset(p.id)} className="text-slate-400 hover:text-[#EF4444] cursor-pointer">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'exterior' && (
            <div className="flex flex-wrap gap-5">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Front Bumper</span>
                <div className="flex gap-1.5">
                  {(['stock', 'sport', 'xl-aero'] as FrontBumperId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.frontBumper === v} label={v} onClick={() => apply({ frontBumper: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Rear Diffuser</span>
                <div className="flex gap-1.5">
                  {(['stock', 'diffuser', 'aggressive'] as RearBumperId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.rearBumper === v} label={v} onClick={() => apply({ rearBumper: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Side Skirts</span>
                <div className="flex gap-1.5">
                  {(['stock', 'aero'] as SideSkirtId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.sideSkirts === v} label={v} onClick={() => apply({ sideSkirts: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Spoiler</span>
                <div className="flex gap-1.5">
                  {(['none', 'lip', 'ducktail', 'gt-wing'] as SpoilerId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.spoiler === v} label={v} onClick={() => apply({ spoiler: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Hood</span>
                <div className="flex gap-1.5">
                  {(['stock', 'vented', 'carbon'] as HoodId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.hood === v} label={v} onClick={() => apply({ hood: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Grille</span>
                <div className="flex gap-1.5">
                  {(['chrome', 'blackout', 'mesh'] as GrilleId[]).map((v) => (
                    <OptionBtn key={v} active={tuning.grille === v} label={v} onClick={() => apply({ grille: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Headlights</span>
                <div className="flex gap-1.5">
                  {(['halogen', 'led-white', 'electric-blue', 'amber-drl'] as HeadlightStyle[]).map((v) => (
                    <OptionBtn key={v} active={tuning.headlights === v} label={v} onClick={() => apply({ headlights: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Taillights</span>
                <div className="flex gap-1.5">
                  {(['oem', 'smoked', 'clear'] as TaillightStyle[]).map((v) => (
                    <OptionBtn key={v} active={tuning.taillights === v} label={v} onClick={() => apply({ taillights: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Exhaust</span>
                <div className="flex gap-1.5">
                  {(['single', 'dual-chrome', 'quad-titanium'] as ExhaustStyle[]).map((v) => (
                    <OptionBtn key={v} active={tuning.exhaust === v} label={v} onClick={() => apply({ exhaust: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Roof</span>
                <div className="flex gap-1.5">
                  {(['body', 'black', 'panoramic', 'rack'] as RoofStyle[]).map((v) => (
                    <OptionBtn key={v} active={tuning.roof === v} label={v} onClick={() => apply({ roof: v })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Mirrors & Underglow</span>
                <div className="flex gap-1.5 items-center">
                  <OptionBtn active={tuning.mirrors === 'body'} label="Body" onClick={() => apply({ mirrors: 'body' })} />
                  <OptionBtn active={tuning.mirrors === 'carbon'} label="Carbon" onClick={() => apply({ mirrors: 'carbon' })} />
                  <OptionBtn
                    active={tuning.underglowEnabled}
                    label="Neon"
                    onClick={() => apply({ underglowEnabled: !tuning.underglowEnabled })}
                  />
                  {tuning.underglowEnabled && (
                    <input
                      type="color"
                      value={tuning.underglowColor}
                      onChange={(e) => apply({ underglowColor: e.target.value })}
                      className="w-7 h-7 bg-transparent border border-white/20 rounded-sm cursor-pointer"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'wheels' && (
            <div className="flex flex-wrap gap-5 items-start">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Rim Design</span>
                <div className="flex gap-1.5 flex-wrap">
                  {(['stock-multi', 'split-5', 'mesh-bbs', 'deep-dish', 'turbine', 'steel'] as RimDesignId[]).map((r) => (
                    <OptionBtn key={r} active={tuning.rimDesign === r} label={r} onClick={() => apply({ rimDesign: r })} />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Tire Compound</span>
                <div className="flex gap-1.5">
                  {(['street', 'sport', 'drift', 'semi-slick'] as TireCompoundId[]).map((c) => (
                    <OptionBtn key={c} active={tuning.tireCompound === c} label={c} onClick={() => apply({ tireCompound: c })} />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Brake Disc</span>
                <div className="flex gap-1.5">
                  {(['standard', 'drilled', 'carbon-ceramic'] as BrakeDiscId[]).map((b) => (
                    <OptionBtn key={b} active={tuning.brakeDisc === b} label={b} onClick={() => apply({ brakeDisc: b })} />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Rim Color</span>
                <div className="flex gap-1.5">
                  {RIM_COLORS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => apply({ rimColor: hex })}
                      className={`w-6 h-6 rounded-sm border cursor-pointer ${
                        tuning.rimColor === hex ? 'border-[#1D8CF8]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Caliper</span>
                <div className="flex gap-1.5">
                  {CALIPER_COLORS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => apply({ caliperColor: hex })}
                      className={`w-6 h-6 rounded-sm border cursor-pointer ${
                        tuning.caliperColor === hex ? 'border-[#1D8CF8]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <SliderRow label="Rim Size" value={tuning.rimSize} min={13} max={22} step={1} suffix='"' onChange={(v) => apply({ rimSize: v })} />
              <SliderRow label="Width" value={tuning.wheelWidth} min={0.85} max={1.35} step={0.05} suffix="x" onChange={(v) => apply({ wheelWidth: v })} />
              <SliderRow label="Profile" value={tuning.tireProfile} min={0.30} max={0.65} step={0.05} onChange={(v) => apply({ tireProfile: v })} />
              <SliderRow label="Offset" value={tuning.wheelOffset * 100} min={-4} max={12} step={1} suffix="cm" onChange={(v) => apply({ wheelOffset: v / 100 })} />
            </div>
          )}

          {tab === 'suspension' && (
            <div className="flex flex-wrap gap-6">
              <SliderRow
                label="Ride Height"
                value={tuning.rideHeight * 100}
                min={-9}
                max={9}
                step={1}
                suffix=" cm"
                onChange={(v) => apply({ rideHeight: v / 100 })}
              />
              <SliderRow
                label="Stiffness"
                value={tuning.stiffness}
                min={0.5}
                max={1.8}
                step={0.1}
                suffix="x"
                onChange={(v) => apply({ stiffness: v })}
              />
              <SliderRow
                label="Front Camber"
                value={tuning.frontCamber}
                min={-12}
                max={0}
                step={0.5}
                suffix="°"
                onChange={(v) => apply({ frontCamber: v })}
              />
              <SliderRow
                label="Rear Camber"
                value={tuning.rearCamber}
                min={-12}
                max={0}
                step={0.5}
                suffix="°"
                onChange={(v) => apply({ rearCamber: v })}
              />
              <SliderRow
                label="Toe Angle"
                value={tuning.toe}
                min={-3}
                max={3}
                step={0.5}
                suffix="°"
                onChange={(v) => apply({ toe: v })}
              />
            </div>
          )}

          {tab === 'engine' && (
            <div className="flex flex-wrap gap-5 items-start">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Engine Stage</span>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3].map((s) => (
                    <OptionBtn key={s} active={tuning.engineStage === s} label={s === 0 ? 'Stock' : `Stage ${s}`} onClick={() => apply({ engineStage: s })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Turbocharger</span>
                <div className="flex gap-1.5">
                  {([0, 1, 2] as TurboStage[]).map((s) => (
                    <OptionBtn
                      key={s}
                      active={tuning.turboStage === s}
                      label={s === 0 ? 'NA' : s === 1 ? 'Street' : 'Big Turbo'}
                      onClick={() => apply({ turboStage: s })}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">ECU Tune</span>
                <div className="flex gap-1.5">
                  {[0, 1, 2, 3].map((s) => (
                    <OptionBtn key={s} active={tuning.ecuStage === s} label={`Map ${s}`} onClick={() => apply({ ecuStage: s })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Differential</span>
                <div className="flex gap-1.5">
                  {(['open', 'lsd', 'welded'] as DiffType[]).map((d) => (
                    <OptionBtn key={d} active={tuning.differential === d} label={d.toUpperCase()} onClick={() => apply({ differential: d })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Drivetrain Swap (Drift Conversion)</span>
                <div className="flex gap-1.5">
                  <OptionBtn
                    active={tuning.drivetrainOverride === null}
                    label={`OEM (${spec.drivetrain})`}
                    onClick={() => apply({ drivetrainOverride: null })}
                  />
                  {(['FWD', 'RWD', 'AWD'] as DrivetrainType[]).map((dt) => (
                    <OptionBtn
                      key={dt}
                      active={tuning.drivetrainOverride === dt}
                      label={dt}
                      onClick={() => apply({ drivetrainOverride: dt })}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Intake / Exhaust / Cooling / Trans</span>
                <div className="flex gap-1.5 flex-wrap">
                  <OptionBtn active={tuning.intakeStage > 0} label={`Intake S${tuning.intakeStage}`} onClick={() => apply({ intakeStage: (tuning.intakeStage + 1) % 3 })} />
                  <OptionBtn active={tuning.exhaustStage > 0} label={`Exhaust S${tuning.exhaustStage}`} onClick={() => apply({ exhaustStage: (tuning.exhaustStage + 1) % 3 })} />
                  <OptionBtn active={tuning.coolingStage > 0} label={`Cooling S${tuning.coolingStage}`} onClick={() => apply({ coolingStage: (tuning.coolingStage + 1) % 3 })} />
                  <OptionBtn active={tuning.transmissionStage > 0} label={`Trans S${tuning.transmissionStage}`} onClick={() => apply({ transmissionStage: (tuning.transmissionStage + 1) % 3 })} />
                </div>
              </div>
            </div>
          )}

          {tab === 'interior' && (
            <div className="flex flex-wrap gap-6 items-start">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Dash Trim</span>
                <div className="flex gap-1.5">
                  {(['graphite', 'carbon', 'wood', 'red'] as const).map((d) => (
                    <OptionBtn key={d} active={tuning.dashTrim === d} label={d} onClick={() => apply({ dashTrim: d })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Steering Wheel</span>
                <div className="flex gap-1.5">
                  {(['oem', 'sport', 'drift-deep'] as const).map((w) => (
                    <OptionBtn key={w} active={tuning.steeringWheel === w} label={w} onClick={() => apply({ steeringWheel: w })} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Seat Color</span>
                <div className="flex gap-1.5">
                  {['#1A1E24', '#6E141A', '#7C5333', '#D4D7DC', '#1B4B91'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() => apply({ seatColor: hex })}
                      className={`w-7 h-7 rounded-sm border cursor-pointer ${
                        tuning.seatColor === hex ? 'border-[#1D8CF8]' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] text-slate-400">Ambient Lighting</span>
                <div className="flex gap-1.5">
                  {['#1D8CF8', '#EF4444', '#FFFFFF', '#A855F7', '#10B981', '#F59E0B'].map((hex) => (
                    <button
                      key={hex}
                      onClick={() => apply({ interiorLightColor: hex })}
                      className={`w-7 h-7 rounded-sm border cursor-pointer ${
                        tuning.interiorLightColor === hex ? 'border-white' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
