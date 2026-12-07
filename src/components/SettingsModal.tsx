import React, { useState, useEffect } from 'react';
import {
  Volume2,
  X,
  Monitor,
  Camera,
  ShieldAlert,
  Move,
  Layout,
  Gauge,
  Radio,
} from 'lucide-react';
import { sound } from '../game/audio';
import { CameraMode, GraphicsQuality, PlayerCollisionConfig } from '../types';
import { TelemetryLayoutEditor } from './layout/TelemetryLayoutEditor';
import { HUDLayoutEditor } from './layout/HUDLayoutEditor';

export type SettingsTab = 'COSMIC_TELEMETRY' | 'AV_HUD';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCameraMode: CameraMode;
  onSelectCameraMode: (mode: CameraMode) => void;
  cameraShakeEnabled: boolean;
  onToggleCameraShake: (enabled: boolean) => void;
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  collisionConfig?: PlayerCollisionConfig;
  onUpdateCollisionConfig?: (config: Partial<PlayerCollisionConfig>) => void;
  initialTab?: SettingsTab;
  onAudioSettingsChange?: (audio: { sfxVolume: number; musicVolume: number; isMuted: boolean }) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentCameraMode,
  onSelectCameraMode,
  cameraShakeEnabled,
  onToggleCameraShake,
  graphicsQuality,
  onSelectGraphicsQuality,
  collisionConfig,
  onUpdateCollisionConfig,
  initialTab = 'COSMIC_TELEMETRY',
  onAudioSettingsChange,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [isEditingLayout, setIsEditingLayout] = useState<boolean>(false);

  const [sfxVolume, setSfxVolume] = useState<number>(Math.round(sound.sfxVolume * 100));
  const [musicVolume, setMusicVolume] = useState<number>(Math.round(sound.musicVolume * 100));
  const [isMuted, setIsMuted] = useState<boolean>(sound.isMuted);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSfxVolume(Math.round(sound.sfxVolume * 100));
      setMusicVolume(Math.round(sound.musicVolume * 100));
      setIsMuted(sound.isMuted);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleSfxChange = (val: number) => {
    setSfxVolume(val);
    sound.setSFXVolume(val / 100);
    onAudioSettingsChange?.({ sfxVolume: val / 100, musicVolume: musicVolume / 100, isMuted });
  };

  const handleMusicChange = (val: number) => {
    setMusicVolume(val);
    sound.setMusicVolume(val / 100);
    onAudioSettingsChange?.({ sfxVolume: sfxVolume / 100, musicVolume: val / 100, isMuted });
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.toggleMute(next);
    onAudioSettingsChange?.({ sfxVolume: sfxVolume / 100, musicVolume: musicVolume / 100, isMuted: next });
  };

  if (isEditingLayout) {
    if (activeTab === 'COSMIC_TELEMETRY') {
      return (
        <TelemetryLayoutEditor
          currentCameraMode={currentCameraMode}
          onSelectCameraMode={onSelectCameraMode}
          cameraShakeEnabled={cameraShakeEnabled}
          onToggleCameraShake={onToggleCameraShake}
          graphicsQuality={graphicsQuality}
          onSelectGraphicsQuality={onSelectGraphicsQuality}
          collisionConfig={collisionConfig}
          onUpdateCollisionConfig={onUpdateCollisionConfig}
          onExit={() => setIsEditingLayout(false)}
        />
      );
    }
    return <HUDLayoutEditor onExit={() => setIsEditingLayout(false)} />;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#020611]/86 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-2xl max-h-[92vh] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-5 sm:p-7 flex flex-col max-h-[92vh] overflow-y-auto vr-scroll">
          {/* Header & Tabs */}
          <div className="flex flex-col gap-3.5 pb-4 border-b border-cyan-500/20">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-cyan-400 block">
                  SYSTEM CALIBRATION
                </span>
                <h2 className="text-xl sm:text-2xl font-ui font-black uppercase tracking-wider text-white">
                  {activeTab === 'COSMIC_TELEMETRY'
                    ? 'COSMIC FLIGHT TELEMETRY'
                    : 'AV & FLIGHT HUD SETTINGS'}
                </h2>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {activeTab === 'COSMIC_TELEMETRY'
                    ? 'Optics, acoustic output, and physical collision dynamics'
                    : 'Audio-visual output and in-flight cockpit HUD layout'}
                </p>
              </div>
              <button
                onClick={() => {
                  sound.playMenuClick();
                  onClose();
                }}
                className="min-w-[40px] min-h-[40px] p-2 vr-cut-sm vr-panel text-slate-300 hover:text-white hover:border-cyan-400/60 transition-all cursor-pointer flex items-center justify-center"
                aria-label="Close Settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs & Edit Layout */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1 p-1 vr-cut-sm bg-[#040a18]/90 border border-slate-800">
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    setActiveTab('COSMIC_TELEMETRY');
                  }}
                  className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm font-mono text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'COSMIC_TELEMETRY'
                      ? 'bg-cyan-500/20 border border-cyan-400/70 text-cyan-200'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>COSMIC TELEMETRY</span>
                </button>

                <button
                  onClick={() => {
                    sound.playMenuClick();
                    setActiveTab('AV_HUD');
                  }}
                  className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm font-mono text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'AV_HUD'
                      ? 'bg-cyan-500/20 border border-cyan-400/70 text-cyan-200'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>AV & HUD LAYOUT</span>
                </button>
              </div>

              <button
                onClick={() => {
                  sound.playMenuClick();
                  setIsEditingLayout(true);
                }}
                className="min-h-[38px] flex items-center gap-2 px-4 py-1.5 vr-cut-sm bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/70 text-cyan-200 hover:text-white font-ui font-black text-xs uppercase tracking-wider transition-all cursor-pointer active:scale-[0.98] whitespace-nowrap"
              >
                <Layout className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>EDIT LAYOUT</span>
              </button>
            </div>
          </div>

          {/* Tab 1: COSMIC TELEMETRY */}
          {activeTab === 'COSMIC_TELEMETRY' && (
            <div className="mt-5 space-y-4 animate-fadeIn">
              {/* Audio Systems */}
              <div className="p-4 vr-cut-md vr-panel space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 flex items-center gap-2">
                    <Volume2 className="w-4 h-4 shrink-0" /> ACOUSTIC SYNTHESIZER
                  </span>
                  <button
                    onClick={handleToggleMute}
                    className={`min-h-[34px] px-3 py-1 vr-cut-sm text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isMuted
                        ? 'bg-rose-500/20 border border-rose-400 text-rose-200'
                        : 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                    }`}
                  >
                    {isMuted ? 'UNMUTE ALL' : 'MUTE ALL'}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-2">
                    <span className="text-slate-300">SFX & THRUSTER RESONANCE</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{sfxVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sfxVolume}
                    onChange={e => handleSfxChange(parseInt(e.target.value, 10))}
                    className="w-full vr-range cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-mono mb-2">
                    <span className="text-slate-300">SYNTHWAVE & COSMIC HARMONICS</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{musicVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={musicVolume}
                    onChange={e => handleMusicChange(parseInt(e.target.value, 10))}
                    className="w-full vr-range cursor-pointer"
                  />
                </div>
              </div>

              {/* Camera System Mode */}
              <div className="p-4 vr-cut-md vr-panel">
                <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-3 flex items-center gap-2">
                  <Camera className="w-4 h-4 shrink-0" /> FLIGHT PERSPECTIVE & CAMERA
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['CHASE_NEAR', 'CHASE_FAR', 'COCKPIT', 'WHOLE_BLACK_HOLE'] as CameraMode[]).map(mode => {
                    const isSel = currentCameraMode === mode;
                    return (
                      <button
                        key={mode}
                        onClick={() => {
                          sound.playMenuClick();
                          onSelectCameraMode(mode);
                        }}
                        className={`min-h-[42px] py-2 px-2 vr-cut-sm border text-center transition-all cursor-pointer ${
                          isSel
                            ? 'border-purple-400 bg-purple-950/60 text-purple-200'
                            : 'border-slate-800 bg-[#040a18]/80 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="text-[11px] font-ui font-black uppercase tracking-tight">
                          {mode === 'WHOLE_BLACK_HOLE' ? 'WHOLE BLACK HOLE' : mode.replace('_', ' ')}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-cyan-500/15">
                  <div className="flex flex-col">
                    <span className="text-xs font-mono text-slate-200">CAMERA SHAKE FX</span>
                    <span className="text-[10px] text-slate-400">
                      Dynamic G-force vibrations on boost & impacts
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onToggleCameraShake(!cameraShakeEnabled);
                    }}
                    className={`min-h-[36px] px-3.5 py-1 vr-cut-sm text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                      cameraShakeEnabled
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border border-slate-700 text-slate-400'
                    }`}
                  >
                    {cameraShakeEnabled ? 'ENABLED' : 'DISABLED'}
                  </button>
                </div>
              </div>

              {/* Graphics Fidelity */}
              <div className="p-4 vr-cut-md vr-panel">
                <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-3 flex items-center gap-2">
                  <Monitor className="w-4 h-4 shrink-0" /> GRAPHICS FIDELITY & RESOLUTION
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH', 'ULTRA'] as GraphicsQuality[]).map(qual => {
                    const isSel = graphicsQuality === qual;
                    return (
                      <button
                        key={qual}
                        onClick={() => {
                          sound.playMenuClick();
                          onSelectGraphicsQuality(qual);
                        }}
                        className={`min-h-[52px] py-2 px-2.5 vr-cut-sm border text-center transition-all cursor-pointer ${
                          isSel
                            ? 'border-cyan-400 bg-cyan-950/60 text-cyan-200'
                            : 'border-slate-800 bg-[#040a18]/80 text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-ui font-black uppercase">{qual}</div>
                        <div className="text-[9px] font-mono text-slate-400 mt-0.5 tabular-nums">
                          {qual === 'LOW'
                            ? '1.0x FAST'
                            : qual === 'MEDIUM'
                              ? '1.25x BALANCED'
                              : qual === 'HIGH'
                                ? 'HDR + SHADOWS'
                                : '2.0x MAX HDR'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spacecraft Collision Dynamics */}
              {collisionConfig && onUpdateCollisionConfig && (
                <div className="p-4 vr-cut-md vr-panel">
                  <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-1 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" /> SPACECRAFT COLLISION DYNAMICS
                  </span>
                  <p className="text-[10px] text-slate-400 mb-3">
                    Player & AI collision response, knockback torque, and crash thresholds.
                  </p>

                  <div className="mb-3">
                    <div className="flex justify-between items-center text-xs font-mono text-slate-300 mb-1.5">
                      <span>CRASH THRESHOLD</span>
                      <span className="text-rose-300 font-bold tabular-nums">
                        {collisionConfig.crashThreshold.toFixed(1)} FORCE
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'CASUAL', value: 12.0, sub: 'Rare Crashes' },
                        { label: 'ARCADE', value: 8.0, sub: 'Balanced' },
                        { label: 'HARDCORE', value: 5.5, sub: 'Punishing' },
                      ].map(preset => {
                        const isSel = Math.abs(collisionConfig.crashThreshold - preset.value) < 0.5;
                        return (
                          <button
                            key={preset.label}
                            onClick={() => {
                              sound.playMenuClick();
                              onUpdateCollisionConfig({ crashThreshold: preset.value });
                            }}
                            className={`min-h-[46px] py-2 px-2 vr-cut-sm border text-center transition-all cursor-pointer ${
                              isSel
                                ? 'border-rose-400 bg-rose-950/50 text-rose-200'
                                : 'border-slate-800 bg-[#040a18]/80 text-slate-400 hover:text-white'
                            }`}
                          >
                            <div className="text-[11px] font-ui font-black uppercase">{preset.label}</div>
                            <div className="text-[9px] font-mono text-slate-400">{preset.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-xs font-mono text-slate-300 mb-1.5">
                      <span>KNOCKBACK IMPULSE</span>
                      <span className="text-cyan-300 font-bold tabular-nums">
                        {collisionConfig.knockbackMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: 'LIGHT', val: 0.75 },
                        { label: 'BALANCED', val: 1.0 },
                        { label: 'HEAVY', val: 1.35 },
                      ].map(kb => {
                        const isSel = Math.abs(collisionConfig.knockbackMultiplier - kb.val) < 0.1;
                        return (
                          <button
                            key={kb.label}
                            onClick={() => {
                              sound.playMenuClick();
                              onUpdateCollisionConfig({ knockbackMultiplier: kb.val });
                            }}
                            className={`min-h-[38px] py-1.5 px-2 vr-cut-sm border text-center transition-all cursor-pointer ${
                              isSel
                                ? 'border-cyan-400 bg-cyan-950/50 text-cyan-200'
                                : 'border-slate-800 bg-[#040a18]/80 text-slate-400 hover:text-white'
                            }`}
                          >
                            <div className="text-[10px] font-ui font-black uppercase">{kb.label}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: AV / HUD LAYOUT */}
          {activeTab === 'AV_HUD' && (
            <div className="mt-5 space-y-4 animate-fadeIn">
              <div className="p-4 vr-cut-md vr-panel space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 flex items-center gap-2">
                    <Gauge className="w-4 h-4 shrink-0" /> IN-FLIGHT HUD TELEMETRY WIDGETS
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold tabular-nums">
                    7 ACTIVE MODULES
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Reposition, resize, or snap in-flight HUD widgets (Tachometer, Quantum Countdown Pod, Sector Radar, Cockpit Visor, Tactical Action Deck) to fit your preferred cockpit layout.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {[
                    'COCKPIT VISOR // TIMER',
                    'DIGITAL TACHOMETER & VITALS',
                    'SECTOR RADAR // MINIMAP',
                    'TACTICAL ACTION DECK',
                  ].map(modName => (
                    <div
                      key={modName}
                      className="p-2.5 vr-cut-sm bg-[#040a18]/80 border border-slate-800 text-[11px] font-mono text-slate-300 flex items-center justify-between"
                    >
                      <span>{modName}</span>
                      <span className="text-cyan-400 font-bold">RESIZABLE</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      setIsEditingLayout(true);
                    }}
                    className="w-full min-h-[44px] py-3 vr-cut-sm bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611] font-ui font-black text-xs uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Move className="w-4 h-4 shrink-0" />
                    <span>LAUNCH HUD LAYOUT EDITOR</span>
                  </button>
                </div>
              </div>

              <div className="p-4 vr-cut-md vr-panel space-y-3">
                <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 flex items-center gap-2">
                  <Volume2 className="w-4 h-4 shrink-0" /> ACOUSTIC SYNTHESIZER LEVELS
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-slate-800">
                    <div className="text-slate-400 mb-1">SFX RESONANCE</div>
                    <div className="text-lg font-black text-cyan-300 tabular-nums">{sfxVolume}%</div>
                  </div>
                  <div className="p-3 vr-cut-sm bg-[#040a18]/80 border border-slate-800">
                    <div className="text-slate-400 mb-1">SYNTHWAVE HARMONICS</div>
                    <div className="text-lg font-black text-cyan-300 tabular-nums">{musicVolume}%</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-cyan-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tracking-wider">
              <span className="text-amber-400 font-bold">★ OWNER: ADITYA</span>
              <span className="text-cyan-500/40">//</span>
              <span className="bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent font-bold">
                MADE IN INDIA
              </span>
            </div>
            <button
              onClick={() => {
                sound.playMenuClick();
                onClose();
              }}
              className="w-full sm:w-auto min-h-[44px] px-8 py-2.5 vr-cut-sm bg-cyan-400 hover:bg-cyan-300 text-[#020611] font-ui font-black text-xs uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap"
            >
              CONFIRM & CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
