import React, { useState } from 'react';
import { Trophy, RotateCcw, Home, Zap, ChevronRight } from 'lucide-react';
import { RaceResult, GameMode } from '../types';
import { sound } from '../game/audio';
import { championshipManager, CHAMPIONSHIP_STAGES } from '../game/championshipManager';

interface ResultsModalProps {
  results: RaceResult[];
  localPlayerId: string;
  onRestart: () => void;
  onReturnToLobby: () => void;
  earnedCredits: number;
  gameMode?: GameMode;
  onNextChampionshipStage?: () => void;
}

export const ResultsModal: React.FC<ResultsModalProps> = ({
  results,
  localPlayerId,
  onRestart,
  onReturnToLobby,
  earnedCredits,
  gameMode,
  onNextChampionshipStage,
}) => {
  const [activeTab, setActiveTab] = useState<'RACE' | 'STANDINGS'>('RACE');

  const sorted = [...results].sort((a, b) => {
    if (a.completed && !b.completed) return -1;
    if (!a.completed && b.completed) return 1;
    return a.totalTime - b.totalTime;
  });

  const myRank = sorted.findIndex(r => r.playerId === localPlayerId) + 1;

  const isChampionship = gameMode === 'VOID_CHAMPIONSHIP';
  const isBlackHole = gameMode === 'BLACK_HOLE';
  const stageIndex = Math.min(championshipManager.currentStageIndex, CHAMPIONSHIP_STAGES.length - 1);
  const currentStage = CHAMPIONSHIP_STAGES[stageIndex];
  const standings = championshipManager.getStandings();
  const isChampionshipCompleted = championshipManager.isCompleted;

  const formatTime = (ms: number) => {
    if (ms <= 0) return 'DNF';
    const totalSec = Math.floor(ms / 1000);
    const min = Math.floor(totalSec / 60);
    const sec = totalSec % 60;
    const millis = Math.floor(ms % 1000);
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}.${millis
      .toString()
      .padStart(3, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-[#020611]/88 backdrop-blur-md animate-fadeIn select-none">
      <div
        className={`relative w-full max-w-xl vr-cut-lg p-6 sm:p-7 flex flex-col items-center max-h-[90vh] overflow-y-auto vr-scroll ${
          isBlackHole
            ? 'vr-panel-violet shadow-[0_24px_70px_rgba(168,85,247,0.3)]'
            : 'vr-panel shadow-[0_24px_70px_rgba(0,240,255,0.2)]'
        }`}
      >
        {/* Podium Emblem */}
        <div
          className={`p-3.5 vr-cut-md border mb-3 ${
            isBlackHole
              ? 'bg-purple-500/15 border-purple-400/60 text-purple-300 shadow-[0_0_24px_rgba(168,85,247,0.3)]'
              : 'bg-cyan-500/15 border-cyan-400/60 text-cyan-300 shadow-[0_0_24px_rgba(0,240,255,0.25)]'
          }`}
        >
          <Trophy className="w-8 h-8" />
        </div>

        <h2 className="text-xl sm:text-2xl font-ui font-black uppercase tracking-wider text-white text-center">
          {isBlackHole
            ? 'YOU SURVIVED THE FINAL COLLAPSE'
            : isChampionship
              ? isChampionshipCompleted
                ? 'VOID CHAMPIONSHIP CONCLUDED'
                : `${currentStage?.title || 'CHAMPIONSHIP STAGE'} COMPLETED`
              : 'SECTOR GRAND PRIX CONCLUDED'}
        </h2>
        <p className={`text-xs font-mono mt-1 text-center ${isBlackHole ? 'text-purple-300' : 'text-cyan-400'}`}>
          {isBlackHole
            ? 'EVACUATION TOWER SEALED // SINGULARITY CLEARED'
            : isChampionship
              ? `${currentStage?.subtitle || ''} // Authoritative telemetry verified`
              : 'Authoritative orbital timing verified'}
        </p>

        {/* Player Victory Summary */}
        <div
          className={`w-full my-4 p-4 vr-cut-md border flex flex-wrap items-center justify-between gap-3 ${
            isBlackHole
              ? 'bg-purple-950/40 border-purple-500/40'
              : 'bg-cyan-950/35 border-cyan-500/30'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 vr-cut-sm border flex items-center justify-center font-ui font-black text-lg tabular-nums ${
                isBlackHole
                  ? 'bg-purple-500/20 border-purple-400 text-purple-200'
                  : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
              }`}
            >
              {isBlackHole ? 'S' : myRank || 1}
            </div>
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase block">
                {isBlackHole ? 'EVACUATION RATING' : 'FINAL STANDING'}
              </span>
              <div className="text-base sm:text-lg font-ui font-black text-white">
                {isBlackHole
                  ? 'S-RANK SURVIVOR'
                  : myRank === 1
                    ? '1ST PLACE — GOLD'
                    : myRank === 2
                      ? '2ND PLACE — SILVER'
                      : myRank === 3
                        ? '3RD PLACE — BRONZE'
                        : `${myRank}TH PLACE`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 vr-cut-sm bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold tabular-nums">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <span>+{earnedCredits.toLocaleString()} CR</span>
          </div>
        </div>

        {/* Championship Tab Switcher */}
        {isChampionship && (
          <div className="w-full flex vr-cut-sm bg-[#020611]/90 p-1 border border-cyan-500/25 mb-4 gap-1">
            <button
              onClick={() => {
                sound.playMenuClick();
                setActiveTab('RACE');
              }}
              className={`flex-1 min-h-[38px] py-1.5 text-xs font-ui font-black tracking-wider vr-cut-sm transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'RACE'
                  ? 'bg-cyan-400 text-[#020611]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              STAGE RESULTS
            </button>
            <button
              onClick={() => {
                sound.playMenuClick();
                setActiveTab('STANDINGS');
              }}
              className={`flex-1 min-h-[38px] py-1.5 text-xs font-ui font-black tracking-wider vr-cut-sm transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'STANDINGS'
                  ? 'bg-cyan-400 text-[#020611]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              TOURNAMENT STANDINGS
            </button>
          </div>
        )}

        {/* Classification Table */}
        {activeTab === 'STANDINGS' && isChampionship ? (
          <div className="w-full space-y-2 mb-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-1.5">
              OVERALL CHAMPIONSHIP STANDINGS (6 PILOTS)
            </span>
            {standings.map((driver, idx) => (
              <div
                key={driver.id}
                className={`flex items-center justify-between p-3 vr-cut-sm border text-xs font-mono transition-all ${
                  driver.isPlayer
                    ? 'bg-cyan-950/45 border-cyan-400/70 text-white'
                    : 'bg-[#040a18]/75 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center font-ui font-black text-cyan-400 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="flex flex-col">
                    <span className="font-ui font-black text-sm uppercase">
                      {driver.name} {driver.isPlayer && '(YOU)'}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      STAGES: {driver.stageResults.length} / 6
                    </span>
                  </div>
                </div>

                <div className="text-right tabular-nums">
                  <div className="font-bold text-amber-300 text-sm">{driver.totalPoints} PTS</div>
                  <div className="text-[10px] text-slate-400">
                    {idx === 0 ? 'LEADER' : `-${standings[0].totalPoints - driver.totalPoints} PTS`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full space-y-2 mb-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-1.5">
              FINAL ORBITAL CLASSIFICATION
            </span>
            {sorted.map((res, idx) => {
              const isMe = res.playerId === localPlayerId;
              return (
                <div
                  key={res.playerId}
                  className={`flex items-center justify-between p-3 vr-cut-sm border text-xs font-mono transition-all ${
                    isMe
                      ? 'bg-cyan-950/45 border-cyan-400/70 text-white'
                      : 'bg-[#040a18]/75 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-ui font-black text-cyan-400 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex flex-col">
                      <span className="font-ui font-black text-sm uppercase">
                        {res.playerName} {isMe && '(YOU)'}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        BEST LAP: {formatTime(res.bestLapTime)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="font-bold text-white">{formatTime(res.totalTime)}</div>
                    <div className="text-[10px] text-slate-400">
                      {res.completed ? 'COMPLETED' : 'DNF'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Action Controls */}
        <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-4 border-t border-cyan-500/20">
          {isChampionship && !isChampionshipCompleted && onNextChampionshipStage && (
            <button
              onClick={() => {
                sound.playMenuClick();
                onNextChampionshipStage();
              }}
              className="flex-1 min-h-[44px] py-3 px-5 vr-cut-sm bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-[#020611] font-ui font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
            >
              <span>NEXT STAGE</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          <button
            onClick={() => {
              sound.playMenuClick();
              if (isChampionship) {
                championshipManager.retryCurrentStage();
              }
              onRestart();
            }}
            className="flex-1 min-h-[44px] py-3 px-5 vr-cut-sm bg-gradient-to-r from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-[#020611] font-ui font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>{isChampionship ? 'RETRY STAGE' : 'REMATCH'}</span>
          </button>

          <button
            onClick={() => {
              sound.playMenuClick();
              onReturnToLobby();
            }}
            className="flex-1 min-h-[44px] py-3 px-5 vr-cut-sm vr-panel hover:border-slate-500 text-slate-200 hover:text-white font-ui font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>COMMAND BRIDGE</span>
          </button>
        </div>

        {/* Attribution */}
        <div className="mt-4 pt-3 border-t border-slate-800/80 w-full flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="text-amber-400">★</span> OWNER: <span className="text-white font-ui font-bold">ADITYA</span>
          </span>
          <span className="bg-gradient-to-r from-orange-400 via-amber-200 to-emerald-400 bg-clip-text text-transparent font-bold">
            MADE IN INDIA
          </span>
        </div>
      </div>
    </div>
  );
};
