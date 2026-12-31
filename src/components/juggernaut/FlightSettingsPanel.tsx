/**
 * VOID-RIDER 3D — JUGGERNAUT ADVANCED FLIGHT, ASSIST & CONTROL SETTINGS PANEL
 *
 * Modular tabbed customizer embedded inside JuggernautHUD's Settings modal.
 * Zero backdrop-filter over active WebGL. Persists live via localStorage and
 * notifies juggernautCombatManager immediately mid-match.
 */
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Gamepad2,
  Keyboard,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Smartphone,
} from 'lucide-react';
import {
  DEFAULT_FLIGHT_SETTINGS,
  DEFAULT_GAMEPAD_BUTTONS,
  DEFAULT_KEYBINDINGS_CLASSIC,
  DEFAULT_KEYBINDINGS_PRO,
  DEFAULT_MOBILE_LAYOUT,
  FLIGHT_ASSIST_PRESETS,
  FlightAssistConfig,
  FlightAssistPreset,
  FlightSettingsProfile,
  GamepadButtonMap,
  KEY_BINDING_META,
  KeyBindingAction,
  cloneFlightSettings,
  detectBindingConflicts,
  formatKeyCode,
  loadSavedFlightProfiles,
  saveCustomFlightProfile,
  saveFlightSettings,
} from '../../game/juggernaut/juggernautFlightConfig';

type SettingsTab = 'FLIGHT' | 'ASSIST' | 'KEYS' | 'MOBILE' | 'GAMEPAD';

export interface FlightSettingsPanelProps {
  settings: FlightSettingsProfile;
  gamepadConnected: boolean;
  onSettingsChange: (next: FlightSettingsProfile) => void;
}

const ASSIST_ITEMS: Array<{
  key: keyof Omit<FlightAssistConfig, 'preset'>;
  label: string;
  desc: string;
}> = [
  { key: 'rotationStabilization', label: 'Rotation Stabilization', desc: 'Damps unwanted angular spin after turning.' },
  { key: 'autoLevel', label: 'Auto-Level', desc: 'Gently levels roll when no roll input is held.' },
  { key: 'directionStabilization', label: 'Direction Stabilization', desc: 'Aligns momentum toward current nose heading.' },
  { key: 'momentumAssistance', label: 'Momentum Assistance', desc: 'Smooths inertial velocity transitions.' },
  { key: 'driftAssistance', label: 'Drift Assistance', desc: 'Enhances controlled slide during combat drifts.' },
  { key: 'autoBraking', label: 'Auto-Braking', desc: 'Slows craft automatically with no thrust input.' },
  { key: 'speedAssistance', label: 'Speed Assistance', desc: 'Caps top velocity gently around cruise profile.' },
  { key: 'orientationAssistance', label: 'Orientation Assistance', desc: 'Subtle pitch horizon stabilization while idle.' },
  { key: 'collisionWarning', label: 'Collision Warning', desc: 'Displays proximity warnings for obstacles.' },
];

const GAMEPAD_BUTTON_META: Array<{ key: keyof GamepadButtonMap; label: string }> = [
  { key: 'firePrimary', label: 'Primary Fire' },
  { key: 'fireSecondary', label: 'Secondary Fire' },
  { key: 'boost', label: 'Afterburner Boost' },
  { key: 'drift', label: 'Combat Drift' },
  { key: 'brake', label: 'Emergency Brake' },
  { key: 'rollLeft', label: 'Roll CCW' },
  { key: 'rollRight', label: 'Roll CW' },
  { key: 'transform', label: 'Transform Ship' },
  { key: 'barrelRoll', label: 'Barrel Roll' },
  { key: 'evade', label: 'Evasive Dodge' },
  { key: 'reverseTurn', label: 'Reverse Turn (180°)' },
  { key: 'cameraSwitch', label: 'Switch Camera' },
  { key: 'targetLock', label: 'Target Lock' },
  { key: 'cycleTarget', label: 'Switch Target' },
  { key: 'specialSlot1', label: 'Ability Slot 1' },
];

export const FlightSettingsPanel: React.FC<FlightSettingsPanelProps> = ({
  settings,
  gamepadConnected,
  onSettingsChange,
}) => {
  const [tab, setTab] = useState<SettingsTab>('FLIGHT');
  const [rebindingAction, setRebindingAction] = useState<KeyBindingAction | null>(null);
  const [profileName, setProfileName] = useState(settings.name || 'Custom');
  const [savedProfiles, setSavedProfiles] = useState<FlightSettingsProfile[]>(() =>
    loadSavedFlightProfiles()
  );

  const conflicts = useMemo(() => detectBindingConflicts(settings.bindings), [settings.bindings]);
  const conflictedActions = useMemo(() => {
    const set = new Set<KeyBindingAction>();
    conflicts.forEach((c) => c.actions.forEach((a) => set.add(a)));
    return set;
  }, [conflicts]);

  const commit = (next: FlightSettingsProfile) => {
    saveFlightSettings(next);
    onSettingsChange(next);
  };

  const update = (mutator: (draft: FlightSettingsProfile) => void) => {
    const draft = cloneFlightSettings(settings);
    mutator(draft);
    commit(draft);
  };

  const handleCaptureKey = (action: KeyBindingAction, e: React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.code === 'Escape' && action !== 'pause') {
      setRebindingAction(null);
      return;
    }
    update((d) => {
      d.bindings[action] = e.code;
      d.bindingPreset = 'CUSTOM';
    });
    setRebindingAction(null);
  };

  const handleSaveProfile = () => {
    const entry = cloneFlightSettings(settings);
    entry.name = profileName.trim() || 'Custom';
    const nextList = saveCustomFlightProfile(entry);
    setSavedProfiles(nextList);
    commit(entry);
  };

  const balanceLabel =
    settings.arcadeRealisticBalance <= 25
      ? 'Arcade'
      : settings.arcadeRealisticBalance >= 75
      ? 'Realistic'
      : 'Hybrid';

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'FLIGHT', label: 'Flight', icon: <Sliders className="h-3 w-3" /> },
    { id: 'ASSIST', label: 'Assist', icon: <Shield className="h-3 w-3" /> },
    { id: 'KEYS', label: 'Keys', icon: <Keyboard className="h-3 w-3" /> },
    { id: 'MOBILE', label: 'Mobile', icon: <Smartphone className="h-3 w-3" /> },
    { id: 'GAMEPAD', label: 'Gamepad', icon: <Gamepad2 className="h-3 w-3" /> },
  ];

  return (
    <div className="space-y-3 text-[11px]">
      {/* Tab Bar */}
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setRebindingAction(null);
              setTab(t.id);
            }}
            className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[10px] font-bold transition ${
              tab === t.id
                ? 'border-cyan-300 bg-cyan-500/25 text-white'
                : 'border-slate-700/80 bg-[#091529] text-slate-300 hover:border-cyan-400/45 hover:text-white'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ── FLIGHT TAB ───────────────────────────────────────────────────── */}
      {tab === 'FLIGHT' && (
        <div className="space-y-3">
          {/* Hybrid Model Balance */}
          <div className="rounded-lg border border-cyan-400/30 bg-[#061124] p-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-cyan-300">FLIGHT MODEL BALANCE</span>
              <span className="font-mono tabular-nums text-white">
                {balanceLabel} ({settings.arcadeRealisticBalance}%)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.arcadeRealisticBalance}
              onChange={(e) =>
                update((d) => {
                  d.arcadeRealisticBalance = Number(e.target.value);
                })
              }
              className="mt-1.5 w-full accent-cyan-400"
            />
            <div className="mt-0.5 flex justify-between text-[9px] text-slate-400">
              <span>Arcade (Snappy)</span>
              <span>Hybrid</span>
              <span>Realistic (Inertia)</span>
            </div>
          </div>

          {/* Sensitivities */}
          <div className="grid grid-cols-3 gap-2">
            <label className="block rounded-lg border border-white/10 bg-[#061124] p-2">
              <span className="block text-[9px] font-bold text-slate-300">
                Flight Sens ({settings.flightSensitivity.toFixed(2)}x)
              </span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={settings.flightSensitivity}
                onChange={(e) =>
                  update((d) => {
                    d.flightSensitivity = Number(e.target.value);
                  })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
            <label className="block rounded-lg border border-white/10 bg-[#061124] p-2">
              <span className="block text-[9px] font-bold text-slate-300">
                Mouse Sens ({settings.mouseSensitivity.toFixed(2)}x)
              </span>
              <input
                type="range"
                min={0.3}
                max={2.5}
                step={0.05}
                value={settings.mouseSensitivity}
                onChange={(e) =>
                  update((d) => {
                    d.mouseSensitivity = Number(e.target.value);
                  })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
            <label className="block rounded-lg border border-white/10 bg-[#061124] p-2">
              <span className="block text-[9px] font-bold text-slate-300">
                Cam Sens ({settings.cameraSensitivity.toFixed(2)}x)
              </span>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={settings.cameraSensitivity}
                onChange={(e) =>
                  update((d) => {
                    d.cameraSensitivity = Number(e.target.value);
                  })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
          </div>

          {/* Axis Inversions & Modes */}
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                ['invertPitch', 'Invert Pitch'],
                ['invertYaw', 'Invert Yaw'],
                ['invertStrafe', 'Invert Strafe'],
                ['pointerLockEnabled', 'Pointer Lock Aim'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  update((d) => {
                    d[key] = !d[key];
                  })
                }
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[10px] font-bold ${
                  settings[key]
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-[#061124] text-slate-300'
                }`}
              >
                <span>{label}</span>
                <span className={settings[key] ? 'text-cyan-300' : 'text-slate-500'}>
                  {settings[key] ? 'ON' : 'OFF'}
                </span>
              </button>
            ))}
          </div>

          {/* Hold vs Toggle */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['boostHoldMode', 'Boost'],
                ['driftHoldMode', 'Drift'],
                ['brakeHoldMode', 'Brake'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  update((d) => {
                    d[key] = !d[key];
                  })
                }
                className="flex flex-col items-center rounded-lg border border-slate-700 bg-[#061124] px-2 py-1.5 text-[9px] font-bold text-slate-200 hover:border-cyan-400"
              >
                <span className="text-slate-400">{label}</span>
                <span className="text-cyan-300">{settings[key] ? 'HOLD' : 'TOGGLE'}</span>
              </button>
            ))}
          </div>

          {/* Quick Binding Presets */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                update((d) => {
                  d.bindings = { ...DEFAULT_KEYBINDINGS_PRO };
                  d.bindingPreset = 'PRO';
                })
              }
              className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
                settings.bindingPreset === 'PRO'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : 'border-slate-700 bg-[#061124] text-slate-300 hover:text-white'
              }`}
            >
              Preset: 6-Axis Pro
            </button>
            <button
              type="button"
              onClick={() =>
                update((d) => {
                  d.bindings = { ...DEFAULT_KEYBINDINGS_CLASSIC };
                  d.bindingPreset = 'CLASSIC';
                })
              }
              className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
                settings.bindingPreset === 'CLASSIC'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-slate-700 bg-[#061124] text-slate-300 hover:text-white'
              }`}
            >
              Preset: Classic
            </button>
          </div>

          {/* Save / Load Custom Profiles */}
          <div className="rounded-lg border border-white/10 bg-[#061124] p-2.5">
            <div className="mb-1.5 text-[9px] font-bold tracking-wider text-purple-300">
              CUSTOM PROFILES
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={28}
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Profile name..."
                className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-white outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={handleSaveProfile}
                className="flex items-center gap-1 rounded border border-cyan-400/60 bg-cyan-500/20 px-2.5 py-1 text-[10px] font-bold text-cyan-100 hover:bg-cyan-500/35"
              >
                <Save className="h-3 w-3" /> Save
              </button>
              <button
                type="button"
                onClick={() => commit(cloneFlightSettings(DEFAULT_FLIGHT_SETTINGS))}
                title="Reset all flight settings to defaults"
                className="rounded border border-slate-700 px-2 py-1 text-slate-300 hover:border-red-400 hover:text-red-200"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
            {savedProfiles.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {savedProfiles.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => {
                      setProfileName(p.name);
                      commit(cloneFlightSettings(p));
                    }}
                    className="rounded border border-purple-400/40 bg-purple-950/50 px-2 py-0.5 text-[9px] font-bold text-purple-200 hover:bg-purple-800/60"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── ASSIST TAB ───────────────────────────────────────────────────── */}
      {tab === 'ASSIST' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {(['ASSISTED', 'HYBRID', 'MANUAL'] as FlightAssistPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  update((d) => {
                    d.assist = { ...FLIGHT_ASSIST_PRESETS[preset] };
                  })
                }
                className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${
                  settings.assist.preset === preset
                    ? 'border-emerald-300 bg-emerald-500/25 text-white'
                    : 'border-slate-700 bg-[#061124] text-slate-300 hover:text-white'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {ASSIST_ITEMS.map((item) => {
              const enabled = settings.assist[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    update((d) => {
                      d.assist[item.key] = !d.assist[item.key];
                    })
                  }
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition ${
                    enabled
                      ? 'border-cyan-400/50 bg-[#081b33] text-white'
                      : 'border-slate-800 bg-[#061124] text-slate-400'
                  }`}
                >
                  <div className="pr-2">
                    <div className="text-[10px] font-bold">{item.label}</div>
                    <div className="text-[9px] text-slate-400">{item.desc}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black ${
                      enabled ? 'bg-cyan-500/30 text-cyan-200' : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {enabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── KEYS TAB ─────────────────────────────────────────────────────── */}
      {tab === 'KEYS' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  update((d) => {
                    d.bindings = { ...DEFAULT_KEYBINDINGS_PRO };
                    d.bindingPreset = 'PRO';
                  })
                }
                className="rounded border border-cyan-400/50 bg-cyan-500/15 px-2 py-1 text-[9px] font-bold text-cyan-200 hover:bg-cyan-500/30"
              >
                Reset Pro
              </button>
              <button
                type="button"
                onClick={() =>
                  update((d) => {
                    d.bindings = { ...DEFAULT_KEYBINDINGS_CLASSIC };
                    d.bindingPreset = 'CLASSIC';
                  })
                }
                className="rounded border border-slate-700 bg-[#061124] px-2 py-1 text-[9px] font-bold text-slate-300 hover:text-white"
              >
                Reset Classic
              </button>
            </div>
            {conflicts.length > 0 ? (
              <div className="flex items-center gap-1 rounded border border-amber-400/70 bg-amber-950/90 px-2 py-0.5 text-[9px] font-bold text-amber-200">
                <AlertTriangle className="h-3 w-3 text-amber-300" />
                {conflicts.length} conflict{conflicts.length > 1 ? 's' : ''}
              </div>
            ) : (
              <span className="text-[9px] font-bold text-emerald-300">No conflicts</span>
            )}
          </div>

          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {(['FLIGHT', 'MANOEUVRE', 'COMBAT', 'SYSTEM'] as const).map((group) => (
              <div key={group}>
                <div className="mb-1 text-[9px] font-black tracking-wider text-cyan-300">
                  {group}
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {KEY_BINDING_META.filter((m) => m.group === group).map((meta) => {
                    const isListening = rebindingAction === meta.action;
                    const isConflicted = conflictedActions.has(meta.action);
                    return (
                      <div
                        key={meta.action}
                        className={`flex items-center justify-between rounded border px-2 py-1 ${
                          isConflicted
                            ? 'border-amber-400/75 bg-amber-950/40'
                            : 'border-slate-800 bg-[#061124]'
                        }`}
                      >
                        <span className="truncate pr-1 text-[10px] text-slate-200">
                          {meta.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => setRebindingAction(isListening ? null : meta.action)}
                          onKeyDown={isListening ? (e) => handleCaptureKey(meta.action, e) : undefined}
                          className={`min-w-[54px] rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                            isListening
                              ? 'border-cyan-300 bg-cyan-500/35 text-white'
                              : isConflicted
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-600 bg-slate-900 text-cyan-200 hover:border-cyan-400'
                          }`}
                        >
                          {isListening ? 'KEY...' : formatKeyCode(settings.bindings[meta.action])}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="text-[9px] text-slate-400">
            Click a key badge and press any key to rebind (Esc cancels).
          </div>
        </div>
      )}

      {/* ── MOBILE TAB ───────────────────────────────────────────────────── */}
      {tab === 'MOBILE' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ['leftStickScale', 'Left Stick Size', 0.7, 1.35, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                ['rightStickScale', 'Right Stick Size', 0.7, 1.35, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                ['buttonScale', 'Button Scale', 0.75, 1.35, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                ['opacity', 'Touch Opacity', 0.45, 1.0, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                ['joystickSensitivity', 'Stick Sensitivity', 0.5, 2.0, 0.1, (v: number) => `${v.toFixed(1)}x`],
                ['leftStickOffsetX', 'Left Stick X', -40, 80, 4, (v: number) => `${v}px`],
                ['leftStickOffsetY', 'Left Stick Y', -80, 20, 4, (v: number) => `${v}px`],
                ['rightStickOffsetX', 'Right Stick X', -80, 40, 4, (v: number) => `${v}px`],
                ['rightStickOffsetY', 'Right Stick Y', -80, 20, 4, (v: number) => `${v}px`],
              ] as const
            ).map(([key, label, min, max, step, fmt]) => (
              <label key={key} className="block rounded-lg border border-white/10 bg-[#061124] p-2">
                <div className="flex justify-between text-[9px] font-bold">
                  <span className="text-slate-300">{label}</span>
                  <span className="font-mono tabular-nums text-cyan-300">{fmt(settings.mobile[key])}</span>
                </div>
                <input
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={settings.mobile[key]}
                  onChange={(e) =>
                    update((d) => {
                      d.mobile[key] = Number(e.target.value);
                    })
                  }
                  className="mt-1 w-full accent-cyan-400"
                />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['showVerticalControls', 'Vertical U/D'],
                ['showRollControls', 'Roll L/R'],
                ['showManoeuvreRow', 'Manoeuvres'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  update((d) => {
                    d.mobile[key] = !d.mobile[key];
                  })
                }
                className={`rounded-lg border px-2 py-1.5 text-[9px] font-bold ${
                  settings.mobile[key]
                    ? 'border-cyan-400 bg-cyan-500/20 text-white'
                    : 'border-slate-700 bg-[#061124] text-slate-400'
                }`}
              >
                {label}: {settings.mobile[key] ? 'ON' : 'OFF'}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              update((d) => {
                d.mobile = { ...DEFAULT_MOBILE_LAYOUT };
              })
            }
            className="w-full rounded-lg border border-slate-700 bg-[#061124] py-1.5 text-[10px] font-bold text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            Reset Mobile Layout
          </button>
        </div>
      )}

      {/* ── GAMEPAD TAB ──────────────────────────────────────────────────── */}
      {tab === 'GAMEPAD' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#061124] px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold">
              <Gamepad2 className={`h-4 w-4 ${gamepadConnected ? 'text-emerald-300' : 'text-slate-500'}`} />
              <span className={gamepadConnected ? 'text-emerald-300' : 'text-slate-400'}>
                {gamepadConnected ? 'Controller Connected' : 'No Controller Detected'}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                update((d) => {
                  d.gamepad.buttons = { ...DEFAULT_GAMEPAD_BUTTONS };
                  d.gamepad.deadzone = 0.14;
                  d.gamepad.lookSensitivity = 1.15;
                })
              }
              className="rounded border border-slate-700 px-2 py-0.5 text-[9px] font-bold text-slate-300 hover:text-white"
            >
              Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block rounded-lg border border-white/10 bg-[#061124] p-2">
              <div className="flex justify-between text-[9px] font-bold">
                <span className="text-slate-300">Stick Deadzone</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {Math.round(settings.gamepad.deadzone * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.35}
                step={0.01}
                value={settings.gamepad.deadzone}
                onChange={(e) =>
                  update((d) => {
                    d.gamepad.deadzone = Number(e.target.value);
                  })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
            <label className="block rounded-lg border border-white/10 bg-[#061124] p-2">
              <div className="flex justify-between text-[9px] font-bold">
                <span className="text-slate-300">Look Sensitivity</span>
                <span className="font-mono tabular-nums text-cyan-300">
                  {settings.gamepad.lookSensitivity.toFixed(2)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.2}
                step={0.05}
                value={settings.gamepad.lookSensitivity}
                onChange={(e) =>
                  update((d) => {
                    d.gamepad.lookSensitivity = Number(e.target.value);
                  })
                }
                className="mt-1 w-full accent-cyan-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['invertPitch', 'Inv. Pitch'],
                ['invertYaw', 'Inv. Yaw'],
                ['vibrationEnabled', 'Vibration'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  update((d) => {
                    d.gamepad[key] = !d.gamepad[key];
                  })
                }
                className={`rounded-lg border px-2 py-1.5 text-[9px] font-bold ${
                  settings.gamepad[key]
                    ? 'border-purple-400 bg-purple-500/20 text-purple-100'
                    : 'border-slate-700 bg-[#061124] text-slate-400'
                }`}
              >
                {label}: {settings.gamepad[key] ? 'ON' : 'OFF'}
              </button>
            ))}
          </div>

          <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-1">
              {GAMEPAD_BUTTON_META.map((bm) => (
                <label
                  key={bm.key}
                  className="flex items-center justify-between rounded border border-slate-800 bg-[#061124] px-2 py-1"
                >
                  <span className="truncate pr-1 text-[9px] text-slate-200">{bm.label}</span>
                  <input
                    type="number"
                    min={0}
                    max={17}
                    value={settings.gamepad.buttons[bm.key]}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(17, Number(e.target.value) || 0));
                      update((d) => {
                        d.gamepad.buttons[bm.key] = val;
                      });
                    }}
                    className="w-11 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-center font-mono text-[9px] font-bold text-cyan-200"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
