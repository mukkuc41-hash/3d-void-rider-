import React, { useState } from 'react';
import {
  X,
  UserCheck,
  RefreshCw,
  LogOut,
  ShieldAlert,
  KeyRound,
  LogIn,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Shield,
} from 'lucide-react';
import {
  authClient,
  AuthUserPublic,
  POLICY_EFFECTIVE_DATE,
  UserProfileBundle,
} from '../../services/authClient';
import { CryptoKeyRevealCard } from './CryptoKeyRevealCard';
import { sound } from '../../game/audio';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUserPublic;
  onUserUpdated: (user: AuthUserPublic, profileData?: UserProfileBundle) => void;
  onLoggedOut: () => void;
  onOpenPrivacyPolicy: () => void;
}

type AccountSwitchTab = 'OVERVIEW' | 'UPGRADE' | 'SWITCH';

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  user,
  onUserUpdated,
  onLoggedOut,
  onOpenPrivacyPolicy,
}) => {
  const [subView, setSubView] = useState<AccountSwitchTab>('OVERVIEW');
  const [switchMode, setSwitchMode] = useState<'LOGIN' | 'SIGNUP'>('LOGIN');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [rotatedKeyReveal, setRotatedKeyReveal] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleBurnAndRotateSession = async () => {
    sound.playMenuClick();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await authClient.rotateSession();
      onUserUpdated(res.user);
      setFeedback({ type: 'ok', text: 'Session burned & rotated. Previous token is immediately invalidated.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not rotate session.' });
    } finally {
      setLoading(false);
    }
  };

  const handleRotate256Key = async () => {
    sound.playMenuClick();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await authClient.rotateCryptoKey();
      onUserUpdated(res.user);
      if (res.authKey256) {
        setRotatedKeyReveal(res.authKey256);
      }
      setFeedback({
        type: 'ok',
        text: 'New 256-digit cryptographic key issued. All previous devices & keys were revoked.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to rotate 256-digit key.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    sound.playMenuClick();
    setLoading(true);
    try {
      await authClient.logout();
      onLoggedOut();
    } catch {
      onLoggedOut();
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    sound.playMenuClick();
    setLoading(true);
    try {
      await authClient.logoutAllDevices();
      onLoggedOut();
    } catch {
      onLoggedOut();
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradeGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await authClient.upgradeGuest({
        email: email.trim(),
        username: username.trim(),
        password,
      });
      onUserUpdated(res.user, res.profileData);
      setSubView('OVERVIEW');
      setFeedback({
        type: 'ok',
        text: 'Guest account upgraded to Permanent Account. Credits, ships, and progress preserved.',
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Upgrade failed.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      if (switchMode === 'LOGIN') {
        const res = await authClient.loginWithPassword({
          identifier: identifier.trim(),
          password,
          acceptPolicy: true,
        });
        if (res.user && res.profileData) {
          onUserUpdated(res.user, res.profileData);
          setSubView('OVERVIEW');
          setPassword('');
          setFeedback({ type: 'ok', text: `Switched active pilot to ${res.user.username}.` });
        }
      } else {
        const res = await authClient.register({
          email: email.trim(),
          username: username.trim(),
          password,
          acceptPolicy: true,
        });
        if (res.user && res.profileData) {
          onUserUpdated(res.user, res.profileData);
          if (res.authKey256) setRotatedKeyReveal(res.authKey256);
          setSubView('OVERVIEW');
          setPassword('');
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Account switch failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-5 bg-[#020611]/85 backdrop-blur-md animate-fadeIn select-none">
      <div className="vr-glass-modal rounded-3xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden animate-vr-enter">
        {/* Header */}
        <div className="p-5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-ui font-bold text-white tracking-wide">
                User Account &amp; Security
              </h2>
              <p className="text-[11px] font-mono text-slate-400">
                256-Digit Key · Session Token Revocation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playMenuClick();
              onClose();
            }}
            className="vr-glass-tile rounded-xl min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Account Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto vr-scroll space-y-4">
          {rotatedKeyReveal ? (
            <CryptoKeyRevealCard
              username={user.username}
              authKey256={rotatedKeyReveal}
              isGuest={user.isGuest}
              continueLabel="Done & Return to Account"
              onContinue={() => setRotatedKeyReveal(null)}
            />
          ) : (
            <>
              {/* Active Identity Card (matching User Account screenshot layout) */}
              <div className="vr-glass-tile rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                      ACTIVE IDENTITY
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <span className="text-base font-ui font-black text-white truncate">
                        {user.username}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold border ${
                          user.isGuest
                            ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                            : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        }`}
                      >
                        {user.isGuest ? 'Guest Session' : 'Registered Account'}
                      </span>
                    </div>
                    {user.email && (
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">{user.email}</div>
                    )}
                  </div>

                  {/* Quick Revocation Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleBurnAndRotateSession}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[11px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Burn &amp; Rotate Session</span>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleLogoutAllDevices}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <ShieldAlert className="w-3 h-3" />
                      <span>Log Out All Devices</span>
                    </button>

                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleLogout}
                      className="min-h-[34px] px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[11px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <LogOut className="w-3 h-3" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>

                {/* Cryptographic Telemetry Grid */}
                <div className="pt-2.5 border-t border-white/10 space-y-1.5 text-[11px] font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <KeyRound className="w-3 h-3 text-amber-300" /> Security Token:
                    </span>
                    <span className="text-slate-200">{user.sessionPreview}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">256-Digit Auth Key:</span>
                    <span className="text-cyan-300">{user.authKeyPreview}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Cookie Protection:</span>
                    <span className="text-emerald-300">{user.cookieProtection}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Keyspace Entropy:</span>
                    <span className="text-slate-200">{user.keyspaceEntropy}</span>
                  </div>
                </div>
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl border flex items-start gap-2 text-xs ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                      : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                  }`}
                >
                  {feedback.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}

              {/* Sub-Navigation */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    sound.playMenuClick();
                    setSubView('OVERVIEW');
                  }}
                  className={`min-h-[36px] px-2 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer ${
                    subView === 'OVERVIEW'
                      ? 'bg-sky-500/25 text-white border border-sky-300/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Key Security
                </button>
                {user.isGuest && (
                  <button
                    type="button"
                    onClick={() => {
                      sound.playMenuClick();
                      setSubView('UPGRADE');
                    }}
                    className={`min-h-[36px] px-2 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer ${
                      subView === 'UPGRADE'
                        ? 'bg-sky-500/25 text-white border border-sky-300/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    Save Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    sound.playMenuClick();
                    setSubView('SWITCH');
                  }}
                  className={`min-h-[36px] px-2 rounded-lg text-xs font-sans font-semibold transition-all cursor-pointer ${
                    !user.isGuest ? 'col-span-2' : ''
                  } ${
                    subView === 'SWITCH'
                      ? 'bg-sky-500/25 text-white border border-sky-300/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Switch Pilot Account
                </button>
              </div>

              {subView === 'OVERVIEW' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-ui font-bold text-white flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Rotate 256-Digit Cryptographic Key</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Generates 256 new cryptographic digits and revokes all older sessions.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRotate256Key}
                      className="vr-glass-tile rounded-xl min-h-[38px] px-3.5 py-1.5 text-xs font-sans font-semibold text-cyan-200 hover:text-white shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Rotate Key
                    </button>
                  </div>
                </div>
              )}

              {subView === 'UPGRADE' && user.isGuest && (
                <form onSubmit={handleUpgradeGuest} className="space-y-3">
                  <div className="p-3 rounded-2xl bg-indigo-500/12 border border-indigo-400/30 text-[11px] text-slate-200">
                    Convert your current guest progress (credits, unlocked ships, XP, and stats) into a permanent
                    account.
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Choose unique username"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 8 chars)"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full vr-cta-primary rounded-xl min-h-[44px] text-[#030712] font-ui font-black text-xs tracking-wide cursor-pointer"
                  >
                    {loading ? 'Upgrading...' : 'Save as Permanent Account'}
                  </button>
                </form>
              )}

              {subView === 'SWITCH' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSwitchMode('LOGIN')}
                      className={`min-h-[34px] rounded-xl text-xs font-sans font-semibold flex items-center justify-center gap-1.5 border cursor-pointer ${
                        switchMode === 'LOGIN'
                          ? 'bg-sky-500/20 border-sky-400/50 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400'
                      }`}
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Log In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSwitchMode('SIGNUP')}
                      className={`min-h-[34px] rounded-xl text-xs font-sans font-semibold flex items-center justify-center gap-1.5 border cursor-pointer ${
                        switchMode === 'SIGNUP'
                          ? 'bg-sky-500/20 border-sky-400/50 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>New Account</span>
                    </button>
                  </div>

                  <form onSubmit={handleSwitchAccount} className="space-y-2.5">
                    {switchMode === 'LOGIN' ? (
                      <input
                        type="text"
                        required
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="Email or username"
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                      />
                    ) : (
                      <>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email address"
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={24}
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Unique username"
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                        />
                      </>
                    )}
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full vr-cta-primary rounded-xl min-h-[44px] text-[#030712] font-ui font-black text-xs tracking-wide cursor-pointer"
                    >
                      {loading ? 'Switching...' : switchMode === 'LOGIN' ? 'Switch Account' : 'Create & Switch'}
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-white/[0.02] flex items-center justify-between text-[11px] font-sans text-slate-400">
          <span>Player ID: <code className="font-mono text-slate-300">{user.id.slice(0, 12)}...</code></span>
          <button
            type="button"
            onClick={() => {
              sound.playMenuClick();
              onOpenPrivacyPolicy();
            }}
            className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
          >
            Privacy Policy &amp; Terms ({POLICY_EFFECTIVE_DATE})
          </button>
        </div>
      </div>
    </div>
  );
};
