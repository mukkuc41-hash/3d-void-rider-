/**
 * VOID-RIDER 3D — JUGGERNAUT COMMAND HUB (COMPLETE REDESIGN)
 *
 * Tabs: PLAY | CLASSES | HANGAR | MULTIPLAYER | TRAINING | CAREER | CONTROLS
 * Preserves the signature dark navy / frosted-sapphire glass aesthetic.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Crosshair,
  Shield,
  Zap,
  Play,
  Trophy,
  Wrench,
  Users,
  Sliders,
  Sparkles,
  Check,
  Lock,
  Film,
  Compass,
  Award,
  Search,
} from 'lucide-react';
import { JuggernautMatchConfig, JuggernautRole } from '../../game/juggernaut/juggernautTypes';
import {
  COSMETIC_PRESETS,
  getShipClassDef,
  SPACESHIP_CLASS_LIST,
  SpaceshipClassId,
} from '../../game/juggernaut/juggernautClasses';
import {
  JUGGERNAUT_ARENA_LIST,
  JUGGERNAUT_VARIANT_LIST,
  JuggernautArenaId,
  JuggernautTrainingModuleId,
  JuggernautVariantId,
  TRAINING_MODULES,
} from '../../game/juggernaut/juggernautVariants';
import { AI_DIFFICULTY_LIST, JuggernautAIDifficulty } from '../../game/juggernaut/juggernautAI';
import {
  getXpForLevel,
  JUGGERNAUT_ACHIEVEMENTS,
  JUGGERNAUT_SEASON_INFO,
  JuggernautProfileState,
  JuggernautReplayData,
  loadJuggernautProfile,
  saveJuggernautProfile,
  unlockShipClass,
  upgradeShipClass,
} from '../../game/juggernaut/juggernautProgression';
import { JuggernautHangarPreview } from './JuggernautHangarPreview';
import { networkClient } from '../../network/client';
import { CENTRAL_SHIP_CATALOG } from '../../game/shipCatalog';
import { getShipAbilityLoadout } from '../../game/juggernaut/juggernautAbilityGenerator';

type HubTab = 'PLAY' | 'CLASSES' | 'HANGAR' | 'MULTIPLAYER' | 'TRAINING' | 'CAREER' | 'CONTROLS';

interface JuggernautModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartMatch: (config: JuggernautMatchConfig) => void;
  playerShipId?: string;
}

export const JuggernautModal: React.FC<JuggernautModalProps> = ({
  isOpen,
  onClose,
  onStartMatch,
  playerShipId = 'VR-0777',
}) => {
  const [tab, setTab] = useState<HubTab>('PLAY');
  const [profile, setProfile] = useState<JuggernautProfileState>(() => loadJuggernautProfile());
  const [variantId, setVariantId] = useState<JuggernautVariantId>(profile.preferredVariantId);
  const [arenaId, setArenaId] = useState<JuggernautArenaId>(profile.preferredArenaId);
  const [difficulty, setDifficulty] = useState<JuggernautAIDifficulty>(profile.preferredDifficulty);
  const [classId, setClassId] = useState<SpaceshipClassId>(profile.preferredClassId);
  const [selectedShipId, setSelectedShipId] = useState<string>(playerShipId);
  const [rosterView, setRosterView] = useState<'CATALOG' | 'CHASSIS'>('CHASSIS');
  const [shipSearch, setShipSearch] = useState('');
  const [shipClassFilter, setShipClassFilter] = useState<string>('ALL');
  const [role, setRole] = useState<JuggernautRole>('JUGGERNAUT');
  const [ranked, setRanked] = useState(false);
  const [shrinking, setShrinking] = useState(false);
  const [previewStage, setPreviewStage] = useState(0);
  const [roomCode, setRoomCode] = useState('');
  const [queueStatus, setQueueStatus] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [leaderboard, setLeaderboard] = useState<any[]>([]);

  useEffect(() => {
    if (playerShipId) setSelectedShipId(playerShipId);
  }, [playerShipId]);

  useEffect(() => {
    if (!isOpen) return;
    setProfile(loadJuggernautProfile());
    fetch('/api/juggernaut/leaderboard')
      .then((r) => r.json())
      .then((d) => setLeaderboard(Array.isArray(d.entries) ? d.entries : []))
      .catch(() => setLeaderboard([]));
  }, [isOpen, tab]);

  const catalogClassOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(CENTRAL_SHIP_CATALOG.map((s) => s.class))).sort()],
    []
  );

  const filteredCatalogShips = useMemo(() => {
    const q = shipSearch.trim().toLowerCase();
    return CENTRAL_SHIP_CATALOG.filter((s) => {
      if (shipClassFilter !== 'ALL' && s.class !== shipClassFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.class.toLowerCase().includes(q) ||
        s.rarity.toLowerCase().includes(q)
      );
    }).slice(0, 60);
  }, [shipSearch, shipClassFilter]);

  const selectedLoadout = useMemo(
    () => getShipAbilityLoadout(selectedShipId || classId),
    [selectedShipId, classId]
  );

  if (!isOpen) return null;

  const selectedVariant = JUGGERNAUT_VARIANT_LIST.find((v) => v.id === variantId) || JUGGERNAUT_VARIANT_LIST[0];
  const selectedClass = getShipClassDef(classId);
  const equippedCosmeticId =
    profile.equippedCosmeticByClass[classId] || selectedClass.defaultCosmeticId;
  const classMastery = profile.masteryByClass[classId];

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 2600);
  };

  const launchMatch = (extra?: Partial<JuggernautMatchConfig>) => {
    const nextProfile = {
      ...profile,
      preferredVariantId: variantId,
      preferredArenaId: arenaId,
      preferredDifficulty: difficulty,
      preferredClassId: classId,
    };
    saveJuggernautProfile(nextProfile);
    setProfile(nextProfile);

    onStartMatch({
      mode: selectedVariant.legacyMode,
      variantId,
      arenaId,
      playerRole: role,
      playerShipId: selectedShipId || playerShipId,
      playerClassId: classId,
      playerCosmeticId: equippedCosmeticId,
      difficulty,
      matchDurationSeconds: selectedVariant.defaultDurationSeconds,
      shrinkingBoundary: shrinking,
      ranked: ranked && selectedVariant.allowRanked,
      ...extra,
    });
    onClose();
  };

  const launchTraining = (moduleId: JuggernautTrainingModuleId) => {
    const mod = TRAINING_MODULES.find((m) => m.id === moduleId);
    launchMatch({
      trainingModuleId: moduleId,
      arenaId: mod?.recommendedArena || arenaId,
      ranked: false,
      matchDurationSeconds: 600,
    });
  };

  const launchReplay = (replay: JuggernautReplayData) => {
    launchMatch({
      variantId: replay.variantId,
      arenaId: replay.arenaId,
      replayData: replay,
      ranked: false,
    });
  };

  const handleUnlockClass = (id: SpaceshipClassId) => {
    const copy = { ...profile, unlockedClassIds: [...profile.unlockedClassIds] };
    const res = unlockShipClass(copy, id);
    if (res.ok) {
      setProfile(copy);
      setClassId(id);
      notify(`${getShipClassDef(id).name} unlocked!`);
    } else {
      notify(res.reason || 'Unable to unlock ship class.');
    }
  };

  const handleUpgradeClass = (id: SpaceshipClassId) => {
    const copy = { ...profile, masteryByClass: { ...profile.masteryByClass } };
    const res = upgradeShipClass(copy, id);
    if (res.ok) {
      setProfile(copy);
      notify(`Upgraded ${getShipClassDef(id).codename} to Tier ${res.newLevel}!`);
    } else {
      notify(res.reason || 'Upgrade unavailable.');
    }
  };

  const handleEquipCosmetic = (cosmeticId: string) => {
    const preset = COSMETIC_PRESETS.find((c) => c.id === cosmeticId);
    if (!preset) return;
    const copy: JuggernautProfileState = {
      ...profile,
      unlockedCosmeticIds: [...profile.unlockedCosmeticIds],
      equippedCosmeticByClass: { ...profile.equippedCosmeticByClass },
    };
    if (!copy.unlockedCosmeticIds.includes(cosmeticId)) {
      if (copy.credits < preset.unlockCostCredits) {
        notify(`Needs ${preset.unlockCostCredits} CR`);
        return;
      }
      copy.credits -= preset.unlockCostCredits;
      copy.unlockedCosmeticIds.push(cosmeticId);
    }
    copy.equippedCosmeticByClass[classId] = cosmeticId;
    saveJuggernautProfile(copy);
    setProfile(copy);
    notify(`Applied ${preset.name}`);
  };

  const handleQueue = (isRanked: boolean) => {
    networkClient.connect();
    networkClient.joinJuggernautQueue(
      `Pilot_${playerShipId}`,
      variantId,
      arenaId,
      isRanked,
      classId
    );
    setQueueStatus(
      `Queued for ${isRanked ? 'Ranked' : 'Casual'} ${selectedVariant.name} (${selectedVariant.shortTag}) — AI fill enabled.`
    );
  };

  const updateControlPref = <K extends keyof JuggernautProfileState['controls']>(
    key: K,
    value: JuggernautProfileState['controls'][K]
  ) => {
    const next: JuggernautProfileState = {
      ...profile,
      controls: { ...profile.controls, [key]: value },
    };
    saveJuggernautProfile(next);
    setProfile(next);
  };

  const tabs: Array<{ id: HubTab; label: string; icon: React.ReactNode }> = [
    { id: 'PLAY', label: 'Play', icon: <Play className="h-3.5 w-3.5" /> },
    { id: 'CLASSES', label: 'Ships & Kits', icon: <Crosshair className="h-3.5 w-3.5" /> },
    { id: 'HANGAR', label: '3D Hangar', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'MULTIPLAYER', label: 'Multiplayer', icon: <Users className="h-3.5 w-3.5" /> },
    { id: 'TRAINING', label: 'Training', icon: <Compass className="h-3.5 w-3.5" /> },
    { id: 'CAREER', label: 'Career & Ranked', icon: <Trophy className="h-3.5 w-3.5" /> },
    { id: 'CONTROLS', label: 'Controls', icon: <Sliders className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/90 p-2 sm:p-4">
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-sky-400/25 bg-[#081226] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-400/15 bg-[#0b1833] px-4 py-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-sky-400">
                Juggernaut Command Bridge
              </span>
              <span className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                Spaceships Only
              </span>
            </div>
            <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              {selectedVariant.name} · {selectedClass.codename}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 rounded-xl border border-sky-400/20 bg-[#060e20] px-3 py-1.5 text-xs sm:flex">
              <span className="font-bold text-amber-300">{profile.credits.toLocaleString()} CR</span>
              <span className="text-slate-600">|</span>
              <span className="font-semibold text-sky-300">Lv.{profile.level}</span>
              <span className="text-slate-600">|</span>
              <span className="font-semibold text-purple-300">{profile.elo} MMR</span>
            </div>
            <button
              onClick={onClose}
              aria-label="Close Juggernaut Hub"
              className="rounded-xl border border-slate-700 bg-slate-900/70 p-2 text-slate-300 hover:border-sky-400/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Nav Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-sky-400/10 bg-[#060f22] px-3 py-2 sm:px-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'border border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {feedbackMsg && (
          <div className="border-b border-emerald-400/20 bg-emerald-500/10 px-6 py-1.5 text-center text-xs font-semibold text-emerald-300">
            {feedbackMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* ── PLAY TAB ────────────────────────────────────────────────── */}
          {tab === 'PLAY' && (
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-300">
                    Match Variants (7 Modes)
                  </h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {JUGGERNAUT_VARIANT_LIST.map((v) => {
                      const active = v.id === variantId;
                      return (
                        <button
                          key={v.id}
                          onClick={() => {
                            setVariantId(v.id);
                            setArenaId(v.recommendedArenaId);
                            setShrinking(v.shrinkingBoundaryDefault);
                            setRole(v.teams[0].defaultRole);
                          }}
                          className={`rounded-2xl border p-3 text-left transition ${
                            active
                              ? 'border-sky-400 bg-sky-500/15'
                              : 'border-slate-700/70 bg-[#0b1730] hover:border-sky-400/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-white">{v.name}</span>
                            <div className="flex items-center gap-1">
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                                {v.shortTag}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                  v.releaseStatus === 'RELEASED'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-purple-500/20 text-purple-300'
                                }`}
                              >
                                {v.releaseStatus === 'RELEASED' ? 'CORE' : 'NEW'}
                              </span>
                            </div>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-slate-300">
                            {v.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-300">
                    Space Arenas (5 Full-3D Sectors)
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
                    {JUGGERNAUT_ARENA_LIST.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setArenaId(a.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          arenaId === a.id
                            ? 'border-sky-400 bg-sky-500/15 text-white'
                            : 'border-slate-700/70 bg-[#0b1730] text-slate-300 hover:border-sky-400/35'
                        }`}
                      >
                        <div className="text-xs font-bold leading-tight">{a.name}</div>
                        <div className="mt-0.5 text-[10px] text-slate-400">{a.subtitle}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Configuration Column */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-sky-400/20 bg-[#060f22] p-4">
                <div className="space-y-4">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Team / Role Selection
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedVariant.teams.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setRole(t.defaultRole)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                            role === t.defaultRole
                              ? 'border-sky-400 bg-sky-500/20 text-white'
                              : 'border-slate-700 bg-slate-900/60 text-slate-300'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Fair AI Difficulty (Zero Stat Cheats)
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {AI_DIFFICULTY_LIST.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => setDifficulty(d.id)}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                            difficulty === d.id
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700 bg-slate-900/60 text-slate-400'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-slate-800 bg-[#0a1428] p-3 text-xs">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="text-slate-300">Ranked Match (MMR)</span>
                      <input
                        type="checkbox"
                        checked={ranked && selectedVariant.allowRanked}
                        disabled={!selectedVariant.allowRanked}
                        onChange={(e) => setRanked(e.target.checked)}
                        className="accent-sky-400"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="text-slate-300">Shrinking Arena Zone</span>
                      <input
                        type="checkbox"
                        checked={shrinking}
                        onChange={(e) => setShrinking(e.target.checked)}
                        className="accent-sky-400"
                      />
                    </label>
                  </div>

                  <div className="rounded-xl border border-cyan-400/25 bg-[#071326] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Active Spacecraft
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('CLASSES')}
                        className="rounded border border-cyan-400/35 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200 hover:bg-cyan-500/15"
                      >
                        Switch Ship
                      </button>
                    </div>
                    <div className="mt-0.5 text-sm font-black text-white">{selectedLoadout.shipName}</div>
                    <div className="text-[10px] text-slate-400">
                      {selectedLoadout.shipClassLabel} · Chassis: {selectedClass.name}
                    </div>
                    <div className="mt-2 grid grid-cols-1 gap-1 text-[10px]">
                      <div className="grid grid-cols-3 gap-1">
                        {selectedLoadout.actives.map((a, idx) => (
                          <div
                            key={a.id}
                            title={a.description}
                            className="rounded border border-cyan-400/25 bg-[#0b1b36] px-1.5 py-1"
                          >
                            <div className="font-mono text-[8px] font-black text-cyan-300">
                              ACT {idx + 1}
                            </div>
                            <div className="truncate font-bold text-white">{a.shortName}</div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between rounded border border-emerald-400/25 bg-[#071d24] px-2 py-1">
                        <span className="text-[8px] font-black text-emerald-300">PASSIVE</span>
                        <span className="truncate font-semibold text-emerald-100">
                          {selectedLoadout.passive.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded border border-amber-400/30 bg-[#1a1521] px-2 py-1">
                        <span className="text-[8px] font-black text-amber-300">ULTIMATE</span>
                        <span className="truncate font-semibold text-amber-100">
                          {selectedLoadout.ultimate.name}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => launchMatch()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-500 to-cyan-400 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-sky-500/25 transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Launch Juggernaut Match
                </button>
              </div>
            </div>
          )}

          {/* ── SHIPS & 5-ABILITY KITS TAB (1,000 CATALOG + 10 CHASSIS) ── */}
          {tab === 'CLASSES' && (
            <div className="space-y-4">
              {/* Roster mode switcher + Live 5-ability preview */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/25 bg-[#071326] p-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRosterView('CHASSIS')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      rosterView === 'CHASSIS'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    10 Combat Frames
                  </button>
                  <button
                    type="button"
                    onClick={() => setRosterView('CATALOG')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      rosterView === 'CATALOG'
                        ? 'bg-cyan-500 text-slate-950'
                        : 'border border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                    }`}
                  >
                    All {CENTRAL_SHIP_CATALOG.length} Catalog Ships
                  </button>
                </div>
                <div className="text-[11px] text-slate-300">
                  Equipped: <span className="font-black text-white">{selectedLoadout.shipName}</span>{' '}
                  <span className="text-cyan-300">({selectedLoadout.shipClassLabel})</span>
                </div>
              </div>

              {/* Exact 5-Ability Preview Banner for Selected Ship */}
              <div className="rounded-2xl border border-cyan-400/30 bg-[#050f20] p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[10px] font-black tracking-wider text-cyan-300">
                    EQUIPPED 5-ABILITY LOADOUT — {selectedLoadout.shipName.toUpperCase()}
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">
                    3 ACTIVE · 1 PASSIVE (AUTO) · 1 ULTIMATE
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-5">
                  {selectedLoadout.actives.map((a, idx) => (
                    <div
                      key={a.id}
                      className="rounded-xl border border-cyan-400/30 bg-[#081a33] p-2 text-[10px]"
                    >
                      <div className="flex items-center justify-between font-mono text-[8px] font-black text-cyan-300">
                        <span>ACTIVE {idx + 1}</span>
                        <span>{a.cooldownSeconds}s</span>
                      </div>
                      <div className="mt-0.5 truncate font-bold text-white">{a.name}</div>
                      <div className="mt-0.5 line-clamp-2 text-[9px] text-slate-300">
                        {a.description}
                      </div>
                    </div>
                  ))}
                  <div className="rounded-xl border border-emerald-400/35 bg-[#061820] p-2 text-[10px]">
                    <div className="flex items-center justify-between font-mono text-[8px] font-black text-emerald-300">
                      <span>PASSIVE</span>
                      <span>AUTO</span>
                    </div>
                    <div className="mt-0.5 truncate font-bold text-emerald-100">
                      {selectedLoadout.passive.name}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[9px] text-slate-300">
                      {selectedLoadout.passive.description}
                    </div>
                  </div>
                  <div className="rounded-xl border border-amber-400/40 bg-[#181326] p-2 text-[10px]">
                    <div className="flex items-center justify-between font-mono text-[8px] font-black text-amber-300">
                      <span>ULTIMATE</span>
                      <span>KEY 4</span>
                    </div>
                    <div className="mt-0.5 truncate font-bold text-amber-100">
                      {selectedLoadout.ultimate.name}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[9px] text-slate-300">
                      {selectedLoadout.ultimate.description}
                    </div>
                  </div>
                </div>
              </div>

              {rosterView === 'CATALOG' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={shipSearch}
                        onChange={(e) => setShipSearch(e.target.value)}
                        placeholder="Search by ship name, ID (VR-0777), class, or rarity..."
                        className="w-full rounded-xl border border-slate-700 bg-[#071326] py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <select
                      value={shipClassFilter}
                      onChange={(e) => setShipClassFilter(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-[#071326] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      {catalogClassOptions.map((cls) => (
                        <option key={cls} value={cls}>
                          {cls === 'ALL' ? 'All 20 Ship Classes' : cls}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Showing up to 60 matching spacecraft from {CENTRAL_SHIP_CATALOG.length} total. Every ship carries its own unique 5-ability kit and flight handling profile.
                  </div>
                  <div className="grid max-h-[380px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCatalogShips.map((ship) => {
                      const isEquipped = selectedShipId === ship.id;
                      const shipKit = getShipAbilityLoadout(ship.id);
                      return (
                        <button
                          key={ship.id}
                          type="button"
                          onClick={() => {
                            setSelectedShipId(ship.id);
                            setClassId(shipKit.recommendedChassisId);
                            notify(`${ship.name} (${ship.id}) equipped with its 5-ability kit`);
                          }}
                          className={`flex flex-col gap-1.5 rounded-xl border p-3 text-left transition ${
                            isEquipped
                              ? 'border-cyan-400 bg-cyan-500/15'
                              : 'border-slate-800 bg-[#0b1730] hover:border-cyan-400/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-mono text-[9px] font-bold text-cyan-300">
                                {ship.id} · {ship.rarity}
                              </div>
                              <div className="truncate text-xs font-black text-white">
                                {ship.name}
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                {ship.class}
                              </div>
                            </div>
                            {isEquipped && (
                              <span className="shrink-0 rounded bg-cyan-500 px-1.5 py-0.5 text-[8px] font-black text-slate-950">
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-center font-mono text-[9px] tabular-nums">
                            <div className="rounded bg-[#060f22] py-0.5">
                              <span className="text-slate-500">SPD </span>
                              <span className="text-cyan-200">{ship.baseStats.maxSpeed}</span>
                            </div>
                            <div className="rounded bg-[#060f22] py-0.5">
                              <span className="text-slate-500">HND </span>
                              <span className="text-cyan-200">{ship.baseStats.handling}</span>
                            </div>
                            <div className="rounded bg-[#060f22] py-0.5">
                              <span className="text-slate-500">SHD </span>
                              <span className="text-emerald-200">{ship.baseStats.shield}</span>
                            </div>
                            <div className="rounded bg-[#060f22] py-0.5">
                              <span className="text-slate-500">ARM </span>
                              <span className="text-amber-200">{ship.baseStats.armor}</span>
                            </div>
                          </div>
                          <div className="truncate text-[9px] text-slate-300">
                            {shipKit.actives.map((a) => a.shortName).join(' · ')} ·{' '}
                            <span className="text-amber-300">{shipKit.ultimate.shortName}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SPACESHIP_CLASS_LIST.map((c) => {
                    const unlocked = profile.unlockedClassIds.includes(c.id);
                    const selected = selectedShipId === c.id || (selectedShipId === playerShipId && c.id === classId);
                    const mastery = profile.masteryByClass[c.id];
                    return (
                      <div
                        key={c.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                          selected
                            ? 'border-sky-400 bg-sky-500/15'
                            : 'border-slate-700/70 bg-[#0b1730]'
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-widest text-sky-400">
                                {c.weightClass} · {c.codename}
                              </div>
                              <h4 className="text-sm font-extrabold text-white">{c.name}</h4>
                            </div>
                            {unlocked ? (
                              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <Lock className="h-4 w-4 shrink-0 text-amber-400" />
                            )}
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-300">{c.tagline}</p>

                          <div className="mt-3 grid grid-cols-5 gap-1 text-center text-[10px]">
                            {[
                              ['PWR', c.ratings.firepower],
                              ['ARM', c.ratings.armor],
                              ['SPD', c.ratings.speed],
                              ['AGL', c.ratings.agility],
                              ['UTL', c.ratings.utility],
                            ].map(([lbl, val]) => (
                              <div key={String(lbl)} className="rounded bg-[#060f22] p-1">
                                <div className="text-slate-500">{lbl}</div>
                                <div className="font-bold text-sky-200">{val}</div>
                              </div>
                            ))}
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] text-slate-300">
                            <span className="rounded bg-slate-800/80 px-1.5 py-0.5">
                              {c.transformationStages.length} Stages
                            </span>
                            {c.hasRepairAbility && (
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                                Repair
                              </span>
                            )}
                            {c.hasDefensiveDrones && (
                              <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-cyan-300">
                                Drones
                              </span>
                            )}
                            {c.hasCloak && (
                              <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-purple-300">
                                Cloak
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex gap-2">
                          {unlocked ? (
                            <>
                              <button
                                onClick={() => {
                                  setClassId(c.id);
                                  setSelectedShipId(c.id);
                                  notify(`${c.name} equipped`);
                                }}
                                className={`flex-1 rounded-xl py-1.5 text-xs font-bold ${
                                  selected
                                    ? 'bg-sky-500 text-slate-950'
                                    : 'border border-sky-400/40 text-sky-200 hover:bg-sky-500/15'
                                }`}
                              >
                                {selected ? 'Equipped' : 'Select'}
                              </button>
                              <button
                                onClick={() => handleUpgradeClass(c.id)}
                                className="flex items-center gap-1 rounded-xl border border-amber-400/40 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/15"
                              >
                                <Wrench className="h-3 w-3" />
                                T{mastery?.upgradeLevel ?? 0}
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleUnlockClass(c.id)}
                              className="w-full rounded-xl bg-amber-500/20 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/30"
                            >
                              Unlock · {c.unlockCostCredits} CR (Lv.{c.unlockLevelRequired})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── 3D HANGAR & COSMETICS TAB ──────────────────────────────── */}
          {tab === 'HANGAR' && (
            <div className="grid gap-5 lg:grid-cols-5">
              <div className="space-y-3 lg:col-span-3">
                <JuggernautHangarPreview
                  classId={classId}
                  cosmeticId={equippedCosmeticId}
                  stageIndex={previewStage}
                  heightClass="h-72 sm:h-80"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Transformation Preview:
                  </span>
                  {selectedClass.transformationStages.map((s) => (
                    <button
                      key={s.stage}
                      onClick={() => setPreviewStage(s.stage)}
                      className={`rounded-xl border px-3 py-1 text-xs font-bold ${
                        previewStage === s.stage
                          ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                          : 'border-slate-700 bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      {s.code}: {s.name}
                    </button>
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(['PRIMARY', 'SECONDARY', 'SPECIAL', 'SIGNATURE'] as const).map((slot) => {
                    const w = selectedClass.weapons[slot];
                    return (
                      <div key={slot} className="rounded-xl border border-slate-800 bg-[#0b1730] p-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-300">{slot}</span>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                            {w.keyLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 font-bold text-white">{w.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {w.delivery} · DMG {w.damage} · RNG {w.range}m
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-2">
                <div className="rounded-2xl border border-sky-400/20 bg-[#060f22] p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    Hull Cosmetics (Zero Stat Advantage)
                  </div>
                  <div className="mt-3 space-y-2">
                    {COSMETIC_PRESETS.map((preset) => {
                      const owned = profile.unlockedCosmeticIds.includes(preset.id);
                      const active = equippedCosmeticId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          onClick={() => handleEquipCosmetic(preset.id)}
                          className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition ${
                            active
                              ? 'border-sky-400 bg-sky-500/20'
                              : 'border-slate-800 bg-[#0b1730] hover:border-sky-400/40'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-6 w-6 rounded-lg border border-white/20"
                              style={{ background: `linear-gradient(135deg, ${preset.primaryColor}, ${preset.accentColor})` }}
                            />
                            <div>
                              <div className="text-xs font-bold text-white">{preset.name}</div>
                              <div className="text-[10px] text-slate-400">
                                {preset.finish} · {preset.victoryAnimation}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-300">
                            {active ? 'ACTIVE' : owned ? 'OWNED' : `${preset.unlockCostCredits} CR`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {classMastery && (
                  <div className="rounded-2xl border border-slate-800 bg-[#0b1730] p-4 text-xs">
                    <div className="font-bold text-sky-300">{selectedClass.codename} Mastery</div>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded bg-[#060f22] p-2">
                        <div className="text-slate-500">Lvl</div>
                        <div className="font-bold text-white">{classMastery.level}</div>
                      </div>
                      <div className="rounded bg-[#060f22] p-2">
                        <div className="text-slate-500">Wins</div>
                        <div className="font-bold text-emerald-300">{classMastery.wins}</div>
                      </div>
                      <div className="rounded bg-[#060f22] p-2">
                        <div className="text-slate-500">Kills</div>
                        <div className="font-bold text-amber-300">{classMastery.kills}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── MULTIPLAYER & MATCHMAKING TAB ──────────────────────────── */}
          {tab === 'MULTIPLAYER' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-sky-400/20 bg-[#0b1730] p-5">
                <h3 className="text-sm font-extrabold text-white">Online Matchmaking (Up to 8 Ships)</h3>
                <p className="text-xs text-slate-300">
                  Joins live WebSocket rooms hosted on this server with automatic AI slot fill so matches launch immediately.
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleQueue(false)}
                    className="flex-1 rounded-xl bg-sky-500 py-2.5 text-xs font-black text-slate-950 hover:brightness-110"
                  >
                    Quick Match (Casual)
                  </button>
                  <button
                    onClick={() => handleQueue(true)}
                    disabled={!selectedVariant.allowRanked}
                    className="flex-1 rounded-xl border border-purple-400/50 bg-purple-500/20 py-2.5 text-xs font-black text-purple-200 hover:bg-purple-500/30 disabled:opacity-40"
                  >
                    Ranked Queue
                  </button>
                </div>
                {queueStatus && (
                  <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 text-xs text-sky-200">
                    {queueStatus}
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-700/70 bg-[#0b1730] p-5">
                <h3 className="text-sm font-extrabold text-white">Custom Private Room</h3>
                <p className="text-xs text-slate-300">
                  Create or enter a 6-character code for friends. Note: dedicated regional game servers and WebRTC voice chat require external hosting infrastructure.
                </p>
                <div className="flex gap-2">
                  <input
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
                    placeholder="ROOM CODE"
                    className="flex-1 rounded-xl border border-slate-700 bg-[#060f22] px-3 py-2 text-xs font-bold tracking-widest text-white outline-none focus:border-sky-400"
                  />
                  <button
                    onClick={() => {
                      if (roomCode.length < 4) return notify('Enter a valid room code');
                      launchMatch({ isMultiplayer: true, customRoomCode: roomCode });
                    }}
                    className="rounded-xl border border-sky-400/50 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-200"
                  >
                    Join
                  </button>
                </div>
                <button
                  onClick={() => launchMatch({ isMultiplayer: false })}
                  className="w-full rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-200"
                >
                  Start Instant 8-Ship AI Match
                </button>
              </div>
            </div>
          )}

          {/* ── TRAINING CENTRE TAB ────────────────────────────────────── */}
          {tab === 'TRAINING' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TRAINING_MODULES.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-[#0b1730] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                      <span className="text-cyan-300">{m.category}</span>
                      <span className="text-slate-400">{m.durationHint}</span>
                    </div>
                    <h4 className="mt-1 text-sm font-bold text-white">{m.title}</h4>
                    <p className="mt-1 text-[11px] text-slate-300">{m.description}</p>
                  </div>
                  <button
                    onClick={() => launchTraining(m.id)}
                    className="mt-3 rounded-xl border border-sky-400/40 bg-sky-500/15 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
                  >
                    Launch Module
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ── CAREER, RANKED & REPLAYS TAB ───────────────────────────── */}
          {tab === 'CAREER' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="rounded-2xl border border-sky-400/20 bg-[#0b1730] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                      {JUGGERNAUT_SEASON_INFO.name}
                    </span>
                    <span className="text-sm font-black text-purple-300">{profile.elo} MMR</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${Math.min(100, (profile.xp / getXpForLevel(profile.level)) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center text-[11px]">
                    <div className="rounded bg-[#060f22] p-2">
                      <div className="text-slate-500">Matches</div>
                      <div className="font-bold text-white">{profile.totalMatches}</div>
                    </div>
                    <div className="rounded bg-[#060f22] p-2">
                      <div className="text-slate-500">Wins</div>
                      <div className="font-bold text-emerald-300">{profile.totalWins}</div>
                    </div>
                    <div className="rounded bg-[#060f22] p-2">
                      <div className="text-slate-500">Kills</div>
                      <div className="font-bold text-amber-300">{profile.totalKills}</div>
                    </div>
                    <div className="rounded bg-[#060f22] p-2">
                      <div className="text-slate-500">Peak MMR</div>
                      <div className="font-bold text-purple-300">{profile.peakElo}</div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0b1730] p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Award className="h-3.5 w-3.5" /> Achievements
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {JUGGERNAUT_ACHIEVEMENTS.map((a) => {
                      const unlocked = profile.unlockedAchievementIds.includes(a.id);
                      return (
                        <div
                          key={a.id}
                          className={`rounded-xl border p-2 text-[11px] ${
                            unlocked
                              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                              : 'border-slate-800 bg-[#060f22] text-slate-400'
                          }`}
                        >
                          <div className="font-bold">{a.title}</div>
                          <div className="text-[10px] opacity-80">{a.description}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-800 bg-[#0b1730] p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-300">
                    <Film className="h-3.5 w-3.5" /> Saved Match Replays ({profile.savedReplays.length})
                  </div>
                  {profile.savedReplays.length === 0 ? (
                    <div className="text-xs text-slate-400">Complete a match to auto-save its replay snapshot.</div>
                  ) : (
                    <div className="space-y-2">
                      {profile.savedReplays.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060f22] px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-white">{rep.variantId} · {rep.arenaId}</div>
                            <div className="text-[10px] text-slate-400">
                              {rep.durationSec}s · {rep.highlights.length} highlights
                            </div>
                          </div>
                          <button
                            onClick={() => launchReplay(rep)}
                            className="rounded-lg bg-purple-500/25 px-3 py-1 text-[11px] font-bold text-purple-200"
                          >
                            Watch
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0b1730] p-4">
                  <div className="mb-2 text-xs font-bold uppercase tracking-wider text-sky-300">
                    Server Ranked Leaderboard
                  </div>
                  {leaderboard.length === 0 ? (
                    <div className="text-xs text-slate-400">No ranked entries recorded yet.</div>
                  ) : (
                    <div className="space-y-1 text-xs">
                      {leaderboard.slice(0, 8).map((row, idx) => (
                        <div
                          key={row.pilot_id}
                          className="flex items-center justify-between rounded-lg bg-[#060f22] px-3 py-1.5"
                        >
                          <span className="font-bold text-slate-200">
                            #{idx + 1} {row.pilot_name}
                          </span>
                          <span className="font-bold text-sky-300">{row.elo} MMR</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── CONTROLS & AUDIO TAB ───────────────────────────────────── */}
          {tab === 'CONTROLS' && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0b1730] p-4 text-xs">
                <h3 className="text-sm font-extrabold text-white">Input & Mobile Touch</h3>
                <label className="block">
                  <div className="mb-1 flex justify-between">
                    <span>Aim Sensitivity</span>
                    <span className="text-sky-300">{profile.controls.sensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.1}
                    value={profile.controls.sensitivity}
                    onChange={(e) => updateControlPref('sensitivity', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 flex justify-between">
                    <span>Mobile Button Scale</span>
                    <span className="text-sky-300">{profile.controls.mobileButtonScale.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.1}
                    value={profile.controls.mobileButtonScale}
                    onChange={(e) => updateControlPref('mobileButtonScale', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Invert Pitch</span>
                  <input
                    type="checkbox"
                    checked={profile.controls.invertPitch}
                    onChange={(e) => updateControlPref('invertPitch', e.target.checked)}
                    className="accent-sky-400"
                  />
                </label>
                <div className="rounded-xl bg-[#060f22] p-3 text-[11px] text-slate-300">
                  <div className="mb-1 font-bold text-sky-300">Default Bindings (Gamepad Supported)</div>
                  WASD Move · U/J Alt · Shift Boost · X Brake · Space/LMB Primary · F/RMB Secondary · E Special · Q Signature · T Transform · Z/C Barrel Roll · V Evade · R Countermeasure · B Emergency Power · 1–4 Reactor Split
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0b1730] p-4 text-xs">
                <h3 className="text-sm font-extrabold text-white">Procedural Combat Audio</h3>
                <label className="block">
                  <div className="mb-1 flex justify-between">
                    <span>Weapons & Alert SFX</span>
                    <span className="text-sky-300">{Math.round(profile.controls.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={profile.controls.sfxVolume}
                    onChange={(e) => updateControlPref('sfxVolume', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 flex justify-between">
                    <span>Class Engine Hum</span>
                    <span className="text-sky-300">{Math.round(profile.controls.engineHumVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={profile.controls.engineHumVolume}
                    onChange={(e) => updateControlPref('engineHumVolume', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Mute Juggernaut Audio</span>
                  <input
                    type="checkbox"
                    checked={profile.controls.muted}
                    onChange={(e) => updateControlPref('muted', e.target.checked)}
                    className="accent-sky-400"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
