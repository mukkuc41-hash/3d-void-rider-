import React, { useState } from 'react';
import { KeyRound, Copy, Check, Download, ShieldAlert, ArrowRight } from 'lucide-react';
import { sound } from '../../game/audio';

interface CryptoKeyRevealCardProps {
  username: string;
  authKey256: string;
  isGuest?: boolean;
  onContinue: () => void;
  continueLabel?: string;
}

export const CryptoKeyRevealCard: React.FC<CryptoKeyRevealCardProps> = ({
  username,
  authKey256,
  isGuest = false,
  onContinue,
  continueLabel = 'Enter Void-Rider 3D',
}) => {
  const [copied, setCopied] = useState(false);
  const [acknowledged, setAcknowledged] = useState(isGuest);

  const groupedDigits = authKey256.match(/.{1,16}/g)?.join(' ') || authKey256;

  const handleCopy = async () => {
    sound.playMenuClick();
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(authKey256);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = authKey256;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownload = () => {
    sound.playMenuClick();
    const content = [
      'VOID-RIDER 3D — 256-DIGIT CRYPTOGRAPHIC AUTHENTICATION KEY',
      `Pilot Username: ${username}`,
      `Account Type: ${isGuest ? 'Guest Session' : 'Permanent Account'}`,
      `Issued: ${new Date().toISOString()}`,
      '',
      'KEEP THIS KEY PRIVATE. IT CAN BE USED TO LOG IN AND RECOVER YOUR PASSWORD.',
      '',
      '256-DIGIT KEY (CONTINUOUS):',
      authKey256,
      '',
      '256-DIGIT KEY (GROUPED):',
      groupedDigits,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `void-rider-256key-${username.toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setAcknowledged(true);
  };

  return (
    <div className="space-y-4 animate-vr-enter">
      <div className="p-4 rounded-2xl bg-cyan-500/12 border border-cyan-400/35 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
          <KeyRound className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-ui font-bold text-white uppercase tracking-wider">
            256-Digit Cryptographic Key Issued
          </div>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            For <strong className="text-cyan-300">{username}</strong>. This exact 256-digit CSPRNG token is shown only
            once and is hashed on the server. Save it for direct key sign-in and password recovery.
          </p>
        </div>
      </div>

      {/* Key Box */}
      <div className="vr-glass-tile rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-slate-400">KEY LENGTH: {authKey256.length} DIGITS</span>
          <span className="text-emerald-300 font-semibold">~850-BIT CSPRNG</span>
        </div>

        <div className="p-3 rounded-xl bg-[#030712]/90 border border-white/10 font-mono text-[11px] sm:text-xs text-cyan-200 leading-relaxed break-all select-all max-h-36 overflow-y-auto vr-scroll">
          {groupedDigits}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="vr-glass-tile rounded-xl min-h-[40px] px-3 py-2 text-xs font-sans font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer hover:border-cyan-400/50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5 text-cyan-300" />}
            <span>{copied ? 'Copied 256 Digits' : 'Copy 256 Digits'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="vr-glass-tile rounded-xl min-h-[40px] px-3 py-2 text-xs font-sans font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer hover:border-sky-400/50"
          >
            <Download className="w-3.5 h-3.5 text-sky-300" />
            <span>Save Key (.txt)</span>
          </button>
        </div>
      </div>

      {!isGuest && (
        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 cursor-pointer text-xs text-amber-100">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-0.5 accent-cyan-400 w-4 h-4 shrink-0 cursor-pointer"
          />
          <span className="leading-snug">
            I have copied or downloaded my 256-digit cryptographic key and understand it is required for cryptographic
            sign-in and password recovery.
          </span>
        </label>
      )}

      {!acknowledged && !isGuest && (
        <div className="flex items-center gap-2 text-[11px] font-mono text-amber-300">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>Confirm above after copying or saving your 256-digit key.</span>
        </div>
      )}

      <button
        type="button"
        disabled={!acknowledged}
        onClick={() => {
          sound.playMenuClick();
          onContinue();
        }}
        className="w-full vr-cta-primary rounded-xl min-h-[46px] px-5 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
      >
        <span>{continueLabel}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
};
