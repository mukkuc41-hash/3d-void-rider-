import React, { useState } from 'react';
import {
  ShieldCheck,
  FileText,
  Lock,
  Database,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import { POLICY_EFFECTIVE_DATE, POLICY_VERSION } from '../../services/authClient';
import { sound } from '../../game/audio';

interface PrivacyPolicyScreenProps {
  isRenewal?: boolean;
  previousAcceptedVersion?: string | null;
  onAccept: () => void;
  onDecline?: () => void;
  isSubmitting?: boolean;
}

type DocTab = 'PRIVACY' | 'TERMS';

export const PrivacyPolicyScreen: React.FC<PrivacyPolicyScreenProps> = ({
  isRenewal = false,
  previousAcceptedVersion,
  onAccept,
  onDecline,
  isSubmitting = false,
}) => {
  const [activeTab, setActiveTab] = useState<DocTab>('PRIVACY');
  const [declinedState, setDeclinedState] = useState(false);

  const handleAccept = () => {
    sound.playMenuClick();
    setDeclinedState(false);
    onAccept();
  };

  const handleDecline = () => {
    sound.playMenuClick();
    setDeclinedState(true);
    onDecline?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 overflow-y-auto vr-scroll select-none"
      style={{
        background:
          'radial-gradient(85% 60% at 18% 15%, rgba(56, 189, 248, 0.16) 0%, transparent 65%), radial-gradient(75% 55% at 85% 85%, rgba(99, 102, 241, 0.18) 0%, transparent 65%), rgba(3, 7, 18, 0.9)',
      }}
    >
      <div className="vr-glass-card rounded-3xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden animate-vr-enter">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-300">
                  VOID-RIDER 3D · POLICY v{POLICY_VERSION}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  ({POLICY_EFFECTIVE_DATE})
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-ui font-black text-white tracking-wide mt-0.5">
                {isRenewal
                  ? 'Updated Privacy Policy & Terms'
                  : 'Privacy Policy & Pilot Terms'}
              </h1>
            </div>
          </div>

          {/* Privacy / Terms Switcher */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playMenuClick();
                setActiveTab('PRIVACY');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'PRIVACY'
                  ? 'bg-sky-500/25 text-white border border-sky-300/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <Lock className="w-3.5 h-3.5 text-cyan-300" />
              <span>Privacy Policy</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playMenuClick();
                setActiveTab('TERMS');
              }}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'TERMS'
                  ? 'bg-sky-500/25 text-white border border-sky-300/40'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-indigo-300" />
              <span>Terms of Service</span>
            </button>
          </div>
        </div>

        {/* Policy Update Notice */}
        {isRenewal && (
          <div className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-2xl bg-amber-500/12 border border-amber-400/35 flex items-start gap-2.5 text-xs text-amber-100">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Material Policy Update:</span> Our Privacy Policy and Terms updated
              {previousAcceptedVersion ? ` from v${previousAcceptedVersion}` : ''} to v{POLICY_VERSION}. Please
              review and accept to continue accessing your pilot profile.
            </div>
          </div>
        )}

        {/* Declined Notice */}
        {declinedState && (
          <div className="mx-5 sm:mx-6 mt-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-400/40 flex items-start gap-2.5 text-xs text-rose-100">
            <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Consent Required to Enter:</span> Void-Rider 3D stores isolated account
              credentials, cryptographic session tokens, and your saved ship progression on the backend. You must
              accept the Privacy Policy &amp; Terms of Service before authenticating or launching a race.
            </div>
          </div>
        )}

        {/* Scrollable Document Body */}
        <div className="p-5 sm:p-6 overflow-y-auto vr-scroll space-y-4 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
          {activeTab === 'PRIVACY' ? (
            <>
              <div className="vr-glass-tile rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-sky-300 font-ui font-bold text-xs uppercase tracking-wider">
                  <Database className="w-4 h-4" />
                  <span>1. Account Information We Collect</span>
                </div>
                <p>
                  When you register or enter a pilot session in Void-Rider 3D, we collect and store:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-300/95">
                  <li>
                    <strong className="text-white">Account Identity:</strong> Your unique pilot username, registered
                    email address (for permanent accounts), and policy acceptance version &amp; timestamp.
                  </li>
                  <li>
                    <strong className="text-white">Cryptographic Credentials:</strong> Salted password verifiers and a
                    256-digit cryptographic authentication key issued per account (never stored in plaintext).
                  </li>
                  <li>
                    <strong className="text-white">Pilot Profile &amp; Progression:</strong> Player ID, level, XP, Void
                    Credits, unlocked/equipped spacecraft, upgrades, achievements, career statistics, and AV/HUD settings.
                  </li>
                </ul>
              </div>

              <div className="vr-glass-tile rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-cyan-300 font-ui font-bold text-xs uppercase tracking-wider">
                  <KeyRound className="w-4 h-4" />
                  <span>2. How Your Data Is Used &amp; Protected</span>
                </div>
                <p>
                  Your data is used exclusively to authenticate your pilot identity, isolate your progression from every
                  other player, synchronize ships and credits across sessions, and support multiplayer lobbies.
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-300/95">
                  <li>
                    <strong className="text-white">Password Security:</strong> Hashed server-side using{' '}
                    <code className="font-mono text-cyan-300">scrypt</code> with unique 128-bit cryptographic salts.
                  </li>
                  <li>
                    <strong className="text-white">256-Digit Auth &amp; Revocation:</strong> Each account receives a
                    CSPRNG 256-digit cryptographic key and revocable session tokens bound to{' '}
                    <code className="font-mono text-emerald-300">HttpOnly · SameSite</code> cookies.
                  </li>
                  <li>
                    <strong className="text-white">Instant Session Control:</strong> You can rotate your active token or
                    revoke every active device session at any time from your Account Security console.
                  </li>
                </ul>
              </div>

              <div className="vr-glass-tile rounded-2xl p-4 space-y-1.5">
                <div className="text-indigo-300 font-ui font-bold text-xs uppercase tracking-wider">
                  3. Data Isolation &amp; Policy Updates
                </div>
                <p>
                  Every profile row is strictly scoped to your authenticated Player ID on the backend database. No
                  other pilot can access or overwrite your ships, credits, or telemetry. If this Privacy Policy
                  materially changes, Void-Rider 3D records the new version ({POLICY_VERSION}) and requests renewed
                  acceptance before sign-in.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="vr-glass-tile rounded-2xl p-4 space-y-2">
                <div className="text-sky-300 font-ui font-bold text-xs uppercase tracking-wider">
                  1. Pilot Accounts &amp; 256-Digit Keys
                </div>
                <p>
                  You are responsible for safeguarding your account password and your 256-digit cryptographic
                  authentication key. Your 256-digit key acts as both a high-entropy login credential and your account
                  recovery verifier. If you suspect unauthorized access, immediately trigger{' '}
                  <strong className="text-white">Log Out All Devices</strong> or{' '}
                  <strong className="text-white">Rotate 256-Digit Key</strong> inside your Account panel.
                </p>
              </div>

              <div className="vr-glass-tile rounded-2xl p-4 space-y-2">
                <div className="text-cyan-300 font-ui font-bold text-xs uppercase tracking-wider">
                  2. Fair Play Across 21 Circuits &amp; Multiplayer
                </div>
                <p>
                  All 21 racing and combat modes—including Black Hole (Final Collapse), Convoy Guardian, Juggernaut
                  Combat, and Multiplayer Circuits—enforce server-side speed, lap, and profile ownership validation.
                  Automated exploits or attempts to tamper with another player&apos;s session are prohibited.
                </p>
              </div>

              <div className="vr-glass-tile rounded-2xl p-4 space-y-2">
                <div className="text-indigo-300 font-ui font-bold text-xs uppercase tracking-wider">
                  3. Guest Sessions &amp; Upgrades
                </div>
                <p>
                  Instant Guest sessions receive an isolated server profile and 256-digit session keyspace. You can
                  upgrade a Guest account into a Permanent Account with an email and password at any time without losing
                  unlocked ships, credits, or statistics.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 sm:p-6 border-t border-white/10 bg-white/[0.02] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-[11px] font-mono text-slate-400 text-center sm:text-left">
            Policy Version <span className="text-cyan-300 font-semibold">v{POLICY_VERSION}</span> · Recorded on
            acceptance
          </div>

          <div className="w-full sm:w-auto flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={handleDecline}
              disabled={isSubmitting}
              className="vr-glass-tile rounded-xl min-h-[44px] px-5 py-2.5 text-xs font-sans font-semibold text-slate-300 hover:text-rose-200 hover:border-rose-400/40 transition-all cursor-pointer disabled:opacity-50"
            >
              Decline
            </button>

            <button
              type="button"
              onClick={handleAccept}
              disabled={isSubmitting}
              className="vr-cta-primary rounded-xl min-h-[46px] px-6 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isSubmitting ? 'Recording Consent...' : 'Accept & Continue'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
