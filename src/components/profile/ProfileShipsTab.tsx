import React, { useState } from 'react';
import { Rocket, Check, ArrowUpRight, Shield, Zap, Gauge } from 'lucide-react';
import { getShipDefinition, RARITY_CONFIG } from '../../game/shipCatalog';
import { GarageSaveData } from '../../game/garagePersistence';
import { ShipShowcase3D } from './ShipShowcase3D';
import { sound } from '../../game/audio';

interface ProfileShipsTabProps {
  garageData: GarageSaveData;
  onEquipShip: (shipId: string) => void;
  onOpenGarage: () => void;
}

export const ProfileShipsTab: React.FC<ProfileShipsTabProps> = ({
  garageData,
  onEquipShip,
  onOpenGarage,
}) => {
  const [inspectShipId, setInspectShipId] = useState<string>(garageData.equippedShipId);

  const inspectedDef = getShipDefinition(inspectShipId);
  const inspectedCustom = garageData.shipCustomizations[inspectedDef.id];
  const isEquipped = garageData.equippedShipId === inspectedDef.id;
  const isOwned = garageData.ownedShipIds.includes(inspectedDef.id);

  const upgrades = garageData.upgrades;
  const upgradeSum =
    (upgrades.engine || 0) +
    (upgrades.handling || 0) +
    (upgrades.boost || 0) +
    (upgrades.chassis || 0);
  const shipLevel = 1 + upgradeSum;

  const effSpeed = inspectedDef.baseStats.maxSpeed + (upgrades.engine || 0) * 12;
  const effAgility = inspectedDef.baseStats.handling + (upgrades.handling || 0) * 5;
  const effBoost = inspectedDef.baseStats.boost + (upgrades.boost || 0) * 8;
  const effArmor = inspectedDef.baseStats.armor + (upgrades.chassis || 0) * 12;

  const speedPct = Math.min(100, Math.round((effSpeed / 500) * 100));
  const agilityPct = Math.min(100, Math.round((effAgility / 155) * 100));
  const boostPct = Math.min(100, Math.round((effBoost / 185) * 100));
  const armorPct = Math.min(100, Math.round((effArmor / 200) * 100));

  return (
    <div className="space-y-5">
      {/* 3D Showcase + Detailed Ship Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-stretch">
        <ShipShowcase3D
          shipId={inspectedDef.id}
          primaryColor={inspectedCustom?.primaryColor}
          secondaryColor={inspectedCustom?.secondaryColor}
          className="h-[270px] sm:h-[320px]"
        />

        <div className="vr-glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                Ship Level {shipLevel} · {inspectedDef.class}
              </span>
              {isEquipped && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                  Equipped
                </span>
              )}
            </div>

            <h3 className="text-xl font-ui font-black text-white">
              {inspectedDef.name}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {inspectedDef.description}
            </p>
          </div>

          {/* Stat Meters */}
          <div className="space-y-2.5 text-xs font-mono tabular-nums">
            <SpecBar icon={<Gauge className="w-3.5 h-3.5 text-cyan-300" />} label="Speed" value={`${effSpeed} km/h`} pct={speedPct} barClass="from-cyan-400 to-sky-400" />
            <SpecBar icon={<Zap className="w-3.5 h-3.5 text-emerald-300" />} label="Agility" value={String(effAgility)} pct={agilityPct} barClass="from-teal-400 to-emerald-400" />
            <SpecBar icon={<Rocket className="w-3.5 h-3.5 text-amber-300" />} label="Boost" value={String(effBoost)} pct={boostPct} barClass="from-amber-400 to-orange-400" />
            <SpecBar icon={<Shield className="w-3.5 h-3.5 text-purple-300" />} label="Combat Armor" value={String(effArmor)} pct={armorPct} barClass="from-purple-400 to-fuchsia-400" />
          </div>

          <div className="flex items-center gap-2.5 pt-2 border-t border-white/10">
            {isOwned && !isEquipped && (
              <button
                type="button"
                onClick={() => {
                  sound.playMenuClick();
                  onEquipShip(inspectedDef.id);
                }}
                className="flex-1 vr-cta-primary rounded-xl min-h-[42px] px-4 py-2 text-[#030712] font-ui font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Equip Ship</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                sound.playMenuClick();
                onOpenGarage();
              }}
              className={`${isOwned && !isEquipped ? '' : 'flex-1'} vr-glass-tile rounded-xl min-h-[42px] px-4 py-2 text-xs font-sans font-semibold text-cyan-200 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
            >
              <span>Open Full Shipyard</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Owned Fleet Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-ui font-bold uppercase tracking-wider text-white">
            Owned Fleet ({garageData.ownedShipIds.length})
          </h4>
          <span className="text-xs font-mono text-slate-400">
            Select any vessel to inspect in 3D
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {garageData.ownedShipIds.map(id => {
            const def = getShipDefinition(id);
            const rCfg = RARITY_CONFIG[def.rarity] || RARITY_CONFIG.COMMON;
            const selected = def.id === inspectedDef.id;
            const equipped = garageData.equippedShipId === def.id;

            return (
              <button
                key={def.id}
                type="button"
                onClick={() => {
                  sound.playMenuClick();
                  setInspectShipId(def.id);
                }}
                className={`text-left rounded-xl p-3.5 transition-all cursor-pointer border ${
                  selected
                    ? 'bg-cyan-500/15 border-cyan-400/60 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                    : 'vr-glass-tile border-white/10 hover:border-cyan-400/35'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono text-slate-400">
                      {def.id} · {def.class}
                    </div>
                    <div className="text-sm font-ui font-bold text-white truncate mt-0.5">
                      {def.name}
                    </div>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded-full border text-[9px] font-mono font-bold uppercase shrink-0"
                    style={{ color: rCfg.color, borderColor: rCfg.border, backgroundColor: rCfg.bg }}
                  >
                    {equipped ? 'Active' : def.rarity}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mt-2 pt-2 border-t border-white/10 tabular-nums">
                  <span>SPD {def.baseStats.maxSpeed}</span>
                  <span>AGL {def.baseStats.handling}</span>
                  <span>BST {def.baseStats.boost}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SpecBar: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  pct: number;
  barClass: string;
}> = ({ icon, label, value, pct, barClass }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="flex items-center gap-1.5 text-slate-300">
        {icon}
        <span>{label}</span>
      </span>
      <span className="text-white font-bold">{value}</span>
    </div>
    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
      <div
        className={`h-full rounded-full bg-gradient-to-r ${barClass} transition-all duration-500`}
        style={{ width: `${pct}%` }}
      />
    </div>
  </div>
);
