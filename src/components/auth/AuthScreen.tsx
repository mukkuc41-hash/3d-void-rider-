import React, { useState } from 'react';
import {
  LogIn,
  UserPlus,
  KeyRound,
  ShieldCheck,
  Zap,
  RotateCcw,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  AlertCircle,
  Crown,
} from 'lucide-react';
import {
  authClient,
  AuthUserPublic,
  POLICY_EFFECTIVE_DATE,
  UserProfileBundle,
} from '../../services/authClient';
import { CryptoKeyRevealCard } from './CryptoKeyRevealCard';
import { sound } from '../../game/audio';

type AuthModeTab = 'LOGIN' | 'SIGNUP' | 'RECOVER';
type LoginMethod = 'PASSWORD' | 'CRYPTO_KEY';

interface AuthScreenProps {
  onAuthenticated: (user: AuthUserPublic, profileData: UserProfileBundle) => void;
  onOpenPrivacyPolicy: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
  onOpenPrivacyPolicy,
}) => {
  const [tab, setTab] = useState<AuthModeTab>('LOGIN');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('PASSWORD');

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginCryptoKey, setLoginCryptoKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Signup fields
  const [signupEmail, setSignupEmail] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  // Recover fields
  const [recoverIdentifier, setRecoverIdentifier] = useState('');
  const [recoverKey256, setRecoverKey256] = useState('');
  const [recoverNewPassword, setRecoverNewPassword] = useState('');

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingReveal, setPendingReveal] = useState<{
    user: AuthUserPublic;
    profileData: UserProfileBundle;
    authKey256: string;
  } | null>(null);

  const sanitizedKeyCount = (val: string) => val.replace(/\s+/g, '').replace(/[^0-9]/g, '').length;

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.loginWithPassword({
        identifier: loginIdentifier.trim(),
        password: loginPassword,
        acceptPolicy: true,
      });
      if (res.user && res.profileData) {
        sound.playGatePowerUp();
        onAuthenticated(res.user, res.profileData);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in with those credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleCryptoKeyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = loginCryptoKey.replace(/\s+/g, '');
    if (!/^[0-9]{256}$/.test(cleaned)) {
      setError(`Enter all 256 numeric digits (currently ${sanitizedKeyCount(loginCryptoKey)}/256 digits).`);
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.loginWithCryptoKey({
        authKey256: cleaned,
        identifier: loginIdentifier.trim() || undefined,
        acceptPolicy: true,
      });
      if (res.user && res.profileData) {
        sound.playGatePowerUp();
        onAuthenticated(res.user, res.profileData);
      }
    } catch (err: any) {
      setError(err?.message || '256-digit cryptographic authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.register({
        email: signupEmail.trim(),
        username: signupUsername.trim(),
        password: signupPassword,
        acceptPolicy: true,
      });
      if (res.user && res.profileData && res.authKey256) {
        sound.playGatePowerUp();
        setPendingReveal({
          user: res.user,
          profileData: res.profileData,
          authKey256: res.authKey256,
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Account registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestContinue = async () => {
    sound.playMenuClick();
    setError(null);
    setLoading(true);
    try {
      const res = await authClient.loginAsGuest(true);
      if (res.user && res.profileData) {
        sound.playGatePowerUp();
        onAuthenticated(res.user, res.profileData);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not start guest session.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanedKey = recoverKey256.replace(/\s+/g, '');
    if (!/^[0-9]{256}$/.test(cleanedKey)) {
      setError(`Recovery requires your exact 256 cryptographic digits (${sanitizedKeyCount(recoverKey256)}/256).`);
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.recoverPassword({
        identifier: recoverIdentifier.trim(),
        authKey256: cleanedKey,
        newPassword: recoverNewPassword,
      });
      if (res.user && res.profileData) {
        sound.playGatePowerUp();
        onAuthenticated(res.user, res.profileData);
      }
    } catch (err: any) {
      setError(err?.message || 'Password recovery verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 overflow-y-auto vr-scroll select-none"
      style={{
        background:
          'radial-gradient(85% 60% at 15% 15%, rgba(56, 189, 248, 0.16) 0%, transparent 65%), radial-gradient(75% 55% at 85% 85%, rgba(99, 102, 241, 0.2) 0%, transparent 68%), rgba(3, 7, 18, 0.88)',
      }}
    >
      <div className="vr-glass-card rounded-3xl w-full max-w-md max-h-[94dvh] flex flex-col overflow-hidden animate-vr-enter">
        {/* Top Identity Header */}
        <div className="p-5 pb-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 p-[1px] shrink-0 shadow-[0_8px_22px_-6px_rgba(56,189,248,0.6)]">
              <div className="w-full h-full rounded-[11px] bg-[#060b1c] flex items-center justify-center">
                <svg className="w-5 h-5 text-cyan-300" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 2L20 19L12 15.5L4 19L12 2Z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="11.5" r="1.8" fill="#38bdf8" />
                </svg>
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-ui font-black tracking-[0.1em] text-white truncate">
                PILOT ACCOUNT
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] font-sans text-slate-400">
                <span className="text-sky-300 font-medium">VOID-RIDER 3D</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-amber-200">
                  <Crown className="w-3 h-3 text-amber-400" />
                  ADITYA
                </span>
              </div>
            </div>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-400/35 text-[10px] font-mono text-emerald-300 shrink-0">
            256-DIGIT AUTH
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto vr-scroll space-y-4">
          {pendingReveal ? (
            <CryptoKeyRevealCard
              username={pendingReveal.user.username}
              authKey256={pendingReveal.authKey256}
              isGuest={pendingReveal.user.isGuest}
              onContinue={() => onAuthenticated(pendingReveal.user, pendingReveal.profileData)}
            />
          ) : (
            <>
              {/* Cryptographic Security Spec Banner */}
              <div className="vr-glass-tile rounded-2xl p-3 space-y-1.5 text-[11px] font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Auth Protocol:</span>
                  <span className="text-cyan-300 font-semibold">256 Cryptographic Digits</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Session Security:</span>
                  <span className="text-emerald-300 font-semibold">HttpOnly · Revocable Tokens</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Profile Isolation:</span>
                  <span className="text-indigo-200 font-semibold">Per-Account Encrypted Store</span>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    sound.playMenuClick();
                    setTab('LOGIN');
                    setError(null);
                  }}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'LOGIN'
                      ? 'bg-gradient-to-b from-sky-400/25 to-cyan-500/15 text-white border border-sky-300/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 text-cyan-300" />
                  <span>LOG IN</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playMenuClick();
                    setTab('SIGNUP');
                    setError(null);
                  }}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'SIGNUP'
                      ? 'bg-gradient-to-b from-sky-400/25 to-cyan-500/15 text-white border border-sky-300/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 text-sky-300" />
                  <span>SIGN UP</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playMenuClick();
                    setTab('RECOVER');
                    setError(null);
                  }}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    tab === 'RECOVER'
                      ? 'bg-gradient-to-b from-sky-400/25 to-cyan-500/15 text-white border border-sky-300/40'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                  <span>RECOVER</span>
                </button>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-start gap-2 text-xs text-rose-100">
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* TAB 1: LOG IN */}
              {tab === 'LOGIN' && (
                <div className="space-y-3.5">
                  {/* Password vs 256-Digit Crypto Key Toggle */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playMenuClick();
                        setLoginMethod('PASSWORD');
                        setError(null);
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        loginMethod === 'PASSWORD'
                          ? 'bg-sky-500/20 border-sky-400/50 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5 text-sky-300" />
                      <span>Password Login</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playMenuClick();
                        setLoginMethod('CRYPTO_KEY');
                        setError(null);
                      }}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-sans font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        loginMethod === 'CRYPTO_KEY'
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-white'
                          : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5 text-cyan-300" />
                      <span>256-Digit Key</span>
                    </button>
                  </div>

                  {loginMethod === 'PASSWORD' ? (
                    <form onSubmit={handlePasswordLogin} className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-sans font-medium text-slate-300">
                          Email or Username
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            autoComplete="username"
                            value={loginIdentifier}
                            onChange={(e) => setLoginIdentifier(e.target.value)}
                            placeholder="Enter email or pilot username"
                            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-sans font-medium text-slate-300">Password</label>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playMenuClick();
                              setTab('RECOVER');
                              setRecoverIdentifier(loginIdentifier);
                            }}
                            className="text-[11px] font-sans text-cyan-300 hover:text-cyan-200 cursor-pointer"
                          >
                            Recover password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                            aria-label="Toggle password visibility"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full vr-cta-primary rounded-xl min-h-[46px] px-5 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-55"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>{loading ? 'Authenticating...' : 'Log In to Account'}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleCryptoKeyLogin} className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-sans font-medium text-slate-300">
                          Account Identifier <span className="text-slate-500">(Optional verification)</span>
                        </label>
                        <input
                          type="text"
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder="Username or email (optional)"
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label className="font-sans font-medium text-slate-300">
                            256-Digit Cryptographic Key
                          </label>
                          <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                            {sanitizedKeyCount(loginCryptoKey)} / 256
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          required
                          value={loginCryptoKey}
                          onChange={(e) => setLoginCryptoKey(e.target.value)}
                          placeholder="Paste your 256 cryptographic numeric digits..."
                          className="w-full p-3 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 font-mono text-xs text-cyan-200 placeholder:text-slate-500 focus:outline-none vr-scroll"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full vr-cta-primary rounded-xl min-h-[46px] px-5 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-55"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>{loading ? 'Verifying 256 Digits...' : 'Authenticate with 256-Digit Key'}</span>
                      </button>
                    </form>
                  )}

                  {/* Guest Instant Entry */}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGuestContinue}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/35 text-amber-200 font-sans font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-55"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>Continue as Guest (Isolated 256-Digit Session)</span>
                  </button>
                </div>
              )}

              {/* TAB 2: SIGN UP */}
              {tab === 'SIGNUP' && (
                <form onSubmit={handleSignUp} className="space-y-3">
                  <div className="p-3 rounded-2xl bg-indigo-500/12 border border-indigo-400/30 flex items-start gap-2.5 text-[11px] text-slate-200 leading-relaxed">
                    <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">Permanent Pilot Account</div>
                      Your credentials, level, credits, unlocked ships, achievements, and unique 256-digit key are
                      persisted in an isolated server profile.
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-sans font-medium text-slate-300">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="pilot@voidrider.space"
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-sans font-medium text-slate-300">
                      Unique Username <span className="text-slate-500">(3–24 chars)</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={24}
                        autoComplete="username"
                        value={signupUsername}
                        onChange={(e) => setSignupUsername(e.target.value)}
                        placeholder="e.g. AdityaVortex"
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-sans font-medium text-slate-300">
                      Password <span className="text-slate-500">(Min 8 characters)</span>
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full vr-cta-primary rounded-xl min-h-[46px] px-5 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-55"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{loading ? 'Minting 256-Digit Key...' : 'Create Permanent Account'}</span>
                  </button>
                </form>
              )}

              {/* TAB 3: PASSWORD RECOVERY WITH 256-DIGIT KEY */}
              {tab === 'RECOVER' && (
                <form onSubmit={handleRecoverPassword} className="space-y-3">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-100 leading-relaxed">
                    Verify account ownership with your <strong className="text-white">256-Digit Cryptographic Key</strong>{' '}
                    to reset your password and revoke older sessions immediately.
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-sans font-medium text-slate-300">Email or Username</label>
                    <input
                      type="text"
                      required
                      value={recoverIdentifier}
                      onChange={(e) => setRecoverIdentifier(e.target.value)}
                      placeholder="Registered email or username"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-sans font-medium text-slate-300">256-Digit Recovery Key</label>
                      <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
                        {sanitizedKeyCount(recoverKey256)} / 256
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      required
                      value={recoverKey256}
                      onChange={(e) => setRecoverKey256(e.target.value)}
                      placeholder="Paste your 256-digit cryptographic recovery key..."
                      className="w-full p-3 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 font-mono text-xs text-cyan-200 placeholder:text-slate-500 focus:outline-none vr-scroll"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-sans font-medium text-slate-300">
                      New Password <span className="text-slate-500">(Min 8 characters)</span>
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={recoverNewPassword}
                      onChange={(e) => setRecoverNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040919]/90 border border-white/15 focus:border-cyan-400 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full vr-cta-primary rounded-xl min-h-[46px] px-5 py-2.5 text-[#030712] font-ui font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-55"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{loading ? 'Resetting & Securing...' : 'Reset Password & Sign In'}</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* Footer Policy Reference */}
        {!pendingReveal && (
          <div className="px-5 py-3.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between gap-2 text-[11px] font-sans text-slate-400">
            <span>By continuing, you agree to our</span>
            <button
              type="button"
              onClick={() => {
                sound.playMenuClick();
                onOpenPrivacyPolicy();
              }}
              className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer text-right"
            >
              Privacy Policy &amp; Terms ({POLICY_EFFECTIVE_DATE})
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
