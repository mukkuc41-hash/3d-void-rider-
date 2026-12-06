import React from 'react';
import {
  Users,
  Play,
  Bot,
  CheckCircle2,
  XCircle,
  Copy,
  LogOut,
  MapPin,
  Sparkles,
  Eye,
} from 'lucide-react';
import { PlayerInfo, RoomState, TrackId, CustomRoomSettings } from '../types';
import { TRACK_CONFIGS } from '../game/trackData';
import { sound } from '../game/audio';

interface LobbyViewProps {
  room: RoomState;
  playerId: string;
  onSetReady: (ready: boolean) => void;
  onStartRace: () => void;
  onAddBot: () => void;
  onSelectTrack: (trackId: TrackId) => void;
  onLeaveRoom: () => void;
  onOpenGarage: () => void;
  onToggleTeam?: () => void;
  onToggleRole?: () => void;
  onUpdateSettings?: (settings: CustomRoomSettings) => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  room,
  playerId,
  onSetReady,
  onStartRace,
  onAddBot,
  onSelectTrack,
  onLeaveRoom,
  onOpenGarage,
  onToggleTeam,
  onToggleRole,
}) => {
  const isHost = room.hostId === playerId;
  const currentPlayer = room.players?.[playerId];
  const allReady = Object.values(room.players || {}).every(
    (p: PlayerInfo) => p.isReady || p.isBot || p.isSpectator
  );
  const trackId = room.trackId || 'circuit_alpha';
  const trackConfig = TRACK_CONFIGS[trackId] || TRACK_CONFIGS.circuit_alpha;
  const roomCode = room.id || room.code || 'WARP01';
  const settings = room.settings;

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    sound.playMenuClick();
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-3 sm:p-6 bg-[#020611]/86 backdrop-blur-md text-slate-100 select-none">
      <div className="vr-bevel-frame vr-cut-lg w-full max-w-4xl max-h-[92vh] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        <div className="vr-bevel-inner vr-cut-lg vr-grid-backdrop p-4 sm:p-7 flex flex-col gap-5 max-h-[92vh] overflow-y-auto vr-scroll">
          {/* Top Room Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cyan-500/20">
            <div className="flex items-center gap-3.5">
              <div className="p-3 vr-cut-md bg-cyan-500/15 border border-cyan-400/50 text-cyan-300">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono text-cyan-400 uppercase tracking-widest">
                    WARP SECTOR STAGING
                  </span>
                  <span className="px-2 py-0.5 vr-cut-sm bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-300 tabular-nums">
                    {Object.keys(room.players).length} / {room.maxPlayers} PILOTS
                  </span>
                  {settings?.mode && (
                    <span className="px-2 py-0.5 vr-cut-sm bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold">
                      {settings.mode === 'DUEL_1V1' ? '1v1 DUEL' : settings.mode}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-ui font-black uppercase text-white tracking-wider mt-0.5 tabular-nums">
                  {roomCode}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={copyRoomCode}
                className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 vr-cut-sm vr-panel hover:border-cyan-400/60 text-slate-200 hover:text-white transition-all text-xs font-mono cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>COPY CODE</span>
              </button>
              <button
                onClick={() => {
                  sound.playMenuClick();
                  onLeaveRoom();
                }}
                className="min-h-[40px] flex items-center gap-2 px-3.5 py-2 vr-cut-sm vr-panel-crimson hover:border-rose-400/60 text-rose-200 hover:text-white transition-all text-xs font-mono cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>LEAVE</span>
              </button>
            </div>
          </div>

          {/* Sector Rules & Telemetry Badges */}
          <div className="flex flex-wrap items-center gap-2 p-3 vr-cut-md bg-[#040a18]/80 border border-cyan-500/18 text-xs font-mono">
            <span className="text-slate-400 uppercase text-[10px] tracking-wider mr-1">RULES:</span>
            <span className="px-2.5 py-1 vr-cut-sm bg-slate-900/90 border border-slate-700 text-cyan-300">
              {settings?.collisionsEnabled ? 'IMPACT COLLISIONS' : 'GHOST NO-CLIP'}
            </span>
            <span className="px-2.5 py-1 vr-cut-sm bg-slate-900/90 border border-slate-700 text-fuchsia-300">
              {settings?.powerUpsEnabled ? 'TACTICAL POWER-UPS ON' : 'PURIST (NO POWER-UPS)'}
            </span>
            <span className="px-2.5 py-1 vr-cut-sm bg-slate-900/90 border border-slate-700 text-amber-300">
              {settings?.damageMode === 'SIMULATION' ? 'SIMULATION DAMAGE' : 'ARCADE DAMAGE'}
            </span>
            <span className="px-2.5 py-1 vr-cut-sm bg-slate-900/90 border border-slate-700 text-emerald-300 tabular-nums">
              {room.laps} LAPS
            </span>

            <div className="ml-auto flex items-center gap-2">
              {onToggleTeam && (
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onToggleTeam();
                  }}
                  className={`min-h-[34px] px-3 py-1 vr-cut-sm text-[11px] font-ui font-black uppercase transition-all cursor-pointer whitespace-nowrap ${
                    currentPlayer?.team === 'ALPHA'
                      ? 'bg-cyan-400 text-[#020611]'
                      : 'bg-fuchsia-400 text-[#020611]'
                  }`}
                >
                  {currentPlayer?.team === 'ALPHA' ? 'ALPHA FLEET' : 'OMEGA FLEET'}
                </button>
              )}

              {onToggleRole && (
                <button
                  onClick={() => {
                    sound.playMenuClick();
                    onToggleRole();
                  }}
                  className={`min-h-[34px] px-3 py-1 vr-cut-sm text-[11px] font-mono transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    currentPlayer?.isSpectator
                      ? 'bg-cyan-950 border border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border border-slate-700 text-slate-300'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span>{currentPlayer?.isSpectator ? 'SPECTATOR' : 'RACER'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Middle Section: Pilots Roster + Circuit Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Pilots Grid */}
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-widest text-cyan-400 tabular-nums">
                  ACTIVE ROSTER ({Object.keys(room.players).length})
                </span>
                {isHost && (
                  <button
                    onClick={() => {
                      sound.playMenuClick();
                      onAddBot();
                    }}
                    className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 vr-cut-sm vr-panel hover:border-cyan-400 text-cyan-300 text-xs font-mono transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Bot className="w-3.5 h-3.5 shrink-0" />
                    <span>+ ADD AI BOT</span>
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {Object.entries(room.players || {}).map(([id, rawPlayer]) => {
                  const player = rawPlayer as PlayerInfo;
                  const isMe = id === playerId;
                  return (
                    <div
                      key={id}
                      className={`flex items-center justify-between p-3.5 vr-cut-sm border transition-all ${
                        isMe
                          ? 'bg-cyan-950/35 border-cyan-400/70'
                          : 'bg-[#040a18]/75 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 vr-cut-sm flex items-center justify-center border border-white/25 shrink-0"
                          style={{ backgroundColor: player.color }}
                        >
                          {player.isBot ? (
                            <Bot className="w-4 h-4 text-[#020611]" />
                          ) : player.isSpectator ? (
                            <Eye className="w-4 h-4 text-cyan-200" />
                          ) : (
                            <div className="w-2.5 h-2.5 bg-white rotate-45" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-ui font-black uppercase text-sm text-white truncate">
                              {player.name}
                            </span>
                            {player.team && (
                              <span
                                className={`px-1.5 py-0.5 vr-cut-sm text-[9px] font-ui font-black uppercase ${
                                  player.team === 'ALPHA'
                                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                    : 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40'
                                }`}
                              >
                                {player.team}
                              </span>
                            )}
                            {player.isSpectator && (
                              <span className="px-1.5 py-0.5 vr-cut-sm bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[9px] font-mono">
                                OBSERVER
                              </span>
                            )}
                            {id === room.hostId && (
                              <span className="px-1.5 py-0.5 vr-cut-sm bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-mono">
                                HOST
                              </span>
                            )}
                            {isMe && (
                              <span className="px-1.5 py-0.5 vr-cut-sm bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[9px] font-mono">
                                YOU
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] font-mono text-slate-400 block truncate">
                            {player.isSpectator
                              ? 'TACTICAL OBSERVER'
                              : player.shipId
                                ? player.shipId.replace('_', ' ').toUpperCase()
                                : 'INTERCEPTOR'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {player.isReady || player.isBot || player.isSpectator ? (
                          <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-mono">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{player.isSpectator ? 'MONITORING' : 'READY'}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-slate-400 text-xs font-mono">
                            <XCircle className="w-4 h-4 shrink-0" />
                            <span>TUNING</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Track Selector */}
            <div className="flex flex-col gap-4 vr-panel vr-cut-md p-5">
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" /> CIRCUIT DESTINATION
                </span>
                <h3 className="text-lg font-ui font-black uppercase text-white mt-1">
                  {trackConfig.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {trackConfig.description}
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-cyan-500/15 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">TRACK LENGTH</span>
                  <span className="text-cyan-300 font-bold">{trackConfig.length} M</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">RACE DURATION</span>
                  <span className="text-cyan-300 font-bold">{trackConfig.laps} LAPS</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">HAZARDS</span>
                  <span className="text-rose-400 font-bold">ASTEROIDS & SHIFTS</span>
                </div>
              </div>

              {isHost && (
                <div className="pt-3 border-t border-cyan-500/15">
                  <span className="text-[10px] font-mono text-slate-400 block mb-2 uppercase tracking-wider">
                    SELECT TRACK
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(TRACK_CONFIGS).map(([tid, conf]) => (
                      <button
                        key={tid}
                        onClick={() => {
                          sound.playMenuClick();
                          onSelectTrack(tid as TrackId);
                        }}
                        className={`min-h-[38px] p-2 vr-cut-sm border text-center transition-all text-[11px] font-mono font-bold cursor-pointer ${
                          room.trackId === tid
                            ? 'bg-cyan-400 text-[#020611] border-cyan-300'
                            : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:text-white'
                        }`}
                      >
                        {conf.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Actions Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-cyan-500/20">
            <button
              onClick={() => {
                sound.playMenuClick();
                onOpenGarage();
              }}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 vr-cut-sm vr-panel hover:border-cyan-400 text-slate-200 hover:text-white font-ui font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>OPEN SHIPYARD</span>
            </button>

            <div className="w-full sm:w-auto flex items-center gap-3">
              <button
                onClick={() => {
                  sound.playMenuClick();
                  onSetReady(!currentPlayer?.isReady);
                }}
                className={`flex-1 sm:flex-none min-h-[44px] px-6 py-2.5 vr-cut-sm font-ui font-black text-xs uppercase tracking-widest transition-all cursor-pointer whitespace-nowrap ${
                  currentPlayer?.isReady
                    ? 'bg-emerald-950/70 border border-emerald-400 text-emerald-300'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-[#020611]'
                }`}
              >
                {currentPlayer?.isReady ? 'CANCEL READY' : 'SET READY'}
              </button>

              {isHost && (
                <button
                  disabled={!allReady}
                  onClick={() => {
                    sound.playMenuClick();
                    onStartRace();
                  }}
                  className={`flex-1 sm:flex-none min-h-[44px] px-8 py-2.5 vr-cut-sm font-ui font-black text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-2 whitespace-nowrap ${
                    allReady
                      ? 'bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611] shadow-[0_0_24px_rgba(0,240,255,0.35)] cursor-pointer'
                      : 'bg-slate-900 text-slate-500 cursor-not-allowed border border-slate-800'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>LAUNCH RACE</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
