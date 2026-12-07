import React, { useRef, useState } from 'react';
import {
  User,
  Upload,
  Lock,
  Bell,
  Volume2,
  Monitor,
  KeyRound,
  LogOut,
  Trash2,
  Check,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  AuthUserPublic,
  NotificationPrefs,
  ProfileVisibility,
  UserProfileBundle,
  authClient,
} from '../../services/authClient';
import { CameraMode, GraphicsQuality } from '../../types';
import { sound } from '../../game/audio';
import { AVATAR_PRESETS, AvatarBadge, compressAvatarFile } from './profileHelpers';

interface ProfileSettingsTabProps {
  user: AuthUserPublic | null;
  onUserIdentityUpdated: (user: AuthUserPublic, profileData?: UserProfileBundle) => void;
  onLoggedOut: () => void;
  onOpenSecurityVault?: () => void;
  cameraMode: CameraMode;
  onSelectCameraMode: (mode: CameraMode) => void;
  cameraShakeEnabled: boolean;
  onToggleCameraShake: (enabled: boolean) => void;
  graphicsQuality: GraphicsQuality;
  onSelectGraphicsQuality: (quality: GraphicsQuality) => void;
  onAudioSettingsChange: (audio: { sfxVolume: number; musicVolume: number; isMuted: boolean }) => void;
}

export const ProfileSettingsTab: React.FC<ProfileSettingsTabProps> = ({
  user,
  onUserIdentityUpdated,
  onLoggedOut,
  onOpenSecurityVault,
  cameraMode,
  onSelectCameraMode,
  cameraShakeEnabled,
  onToggleCameraShake,
  graphicsQuality,
  onSelectGraphicsQuality,
  onAudioSettingsChange,
}) => {
  const isGuest = !user || user.isGuest;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Identity state
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || 'preset:vanguard');
  const [bio, setBio] = useState(user?.bio || '');
  const [visibility, setVisibility] = useState<ProfileVisibility>(user?.visibility || 'PUBLIC');
  const [showOnlineStatus, setShowOnlineStatus] = useState(user?.showOnlineStatus ?? true);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(
    user?.notificationPrefs || {
      achievements: true,
      friendRequests: true,
      raceInvites: true,
      matchSummaries: true,
    }
  );
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [identitySuccess, setIdentitySuccess] = useState<string | null>(null);
  const [identityError, setIdentityError] = useState<string | null>(null);

  // Audio local state synced with sound singleton
  const [sfxVol, setSfxVol] = useState(Math.round(sound.sfxVolume * 100));
  const [musicVol, setMusicVol] = useState(Math.round(sound.musicVolume * 100));
  const [muted, setMuted] = useState(sound.isMuted);

  // Password Change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Account Deletion state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdentityError(null);
    try {
      const compressed = await compressAvatarFile(file);
      setAvatarUrl(compressed);
    } catch (err: any) {
      setIdentityError(err?.message || 'Unable to process image.');
    }
    e.target.value = '';
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuest) return;
    setSavingIdentity(true);
    setIdentitySuccess(null);
    setIdentityError(null);
    try {
      const res = await authClient.updateProfileIdentity({
        username: username.trim(),
        avatarUrl,
        bio: bio.trim(),
        visibility,
        showOnlineStatus,
        notificationPrefs: notifPrefs,
      });
      onUserIdentityUpdated(res.user, res.profileData);
      setIdentitySuccess('Profile identity and preferences saved.');
    } catch (err: any) {
      setIdentityError(err?.message || 'Failed to update profile.');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    setPwError(null);
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await authClient.changePassword({ currentPassword, newPassword });
      onUserIdentityUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMessage('Password updated and previous sessions revoked.');
    } catch (err: any) {
      setPwError(err?.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = async () => {
    await authClient.logout();
    onLoggedOut();
  };

  const handleLogoutAll = async () => {
    await authClient.logoutAllDevices();
    onLoggedOut();
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      await authClient.deleteAccount({
        confirmationText: deleteText,
        password: isGuest ? undefined : deletePassword,
      });
      onLoggedOut();
    } catch (err: any) {
      setDeleteError(err?.message || 'Account deletion failed.');
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Identity & Privacy Settings */}
      <form onSubmit={handleSaveIdentity} className="vr-glass-card rounded-2xl p-4 sm:p-5 space-y-5 border border-cyan-500/20">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-300" />
            <span>Identity &amp; Privacy</span>
          </h3>
          {isGuest && (
            <span className="text-[11px] font-mono text-amber-300">
              Register account to save identity edits
            </span>
          )}
        </div>

        {/* Avatar Picker + Upload */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <AvatarBadge avatarUrl={avatarUrl} username={username || 'Pilot'} size="xl" />
          <div className="space-y-2.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {AVATAR_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  disabled={isGuest}
                  onClick={() => setAvatarUrl(p.id)}
                  className={`p-1 rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                    avatarUrl === p.id
                      ? 'border-cyan-400 bg-cyan-500/20'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                  title={p.label}
                >
                  <AvatarBadge avatarUrl={p.id} size="xs" />
                </button>
              ))}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={isGuest}
                onClick={() => fileInputRef.current?.click()}
                className="vr-glass-tile rounded-xl min-h-[36px] px-3 py-1.5 text-xs font-sans font-semibold text-cyan-200 hover:text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Avatar</span>
              </button>
            </div>
            <p className="text-[11px] font-mono text-slate-400">
              Select a squadron emblem or upload a custom PNG/JPEG/WebP portrait.
            </p>
          </div>
        </div>

        {/* Username & Visibility */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              Unique Username (3–24 chars)
            </label>
            <input
              type="text"
              disabled={isGuest}
              value={username}
              onChange={e => setUsername(e.target.value)}
              maxLength={24}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-sm text-white focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
              Profile Visibility
            </label>
            <select
              disabled={isGuest}
              value={visibility}
              onChange={e => setVisibility(e.target.value as ProfileVisibility)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-sm text-white focus:outline-none disabled:opacity-50"
            >
              <option value="PUBLIC">Public (Anyone can search &amp; view)</option>
              <option value="FRIENDS">Friends Only</option>
              <option value="PRIVATE">Private (Hidden from search)</option>
            </select>
          </div>
        </div>

        {/* Bio */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            <span>Pilot Bio</span>
            <span>{bio.length}/180</span>
          </div>
          <textarea
            disabled={isGuest}
            value={bio}
            onChange={e => setBio(e.target.value.slice(0, 180))}
            rows={2}
            placeholder="Share your racing discipline, favorite sector, or squadron motto..."
            className="w-full p-3 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none resize-none disabled:opacity-50"
          />
        </div>

        {/* Online status & Notifications */}
        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <div className="text-xs font-ui font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-purple-300" />
            <span>Status &amp; Notification Preferences</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <ToggleRow
              label="Show Online Status"
              checked={showOnlineStatus}
              disabled={isGuest}
              onChange={setShowOnlineStatus}
            />
            <ToggleRow
              label="Achievement Unlock Toasts"
              checked={notifPrefs.achievements}
              disabled={isGuest}
              onChange={v => setNotifPrefs(p => ({ ...p, achievements: v }))}
            />
            <ToggleRow
              label="Friend Request Alerts"
              checked={notifPrefs.friendRequests}
              disabled={isGuest}
              onChange={v => setNotifPrefs(p => ({ ...p, friendRequests: v }))}
            />
            <ToggleRow
              label="Post-Match Telemetry Alerts"
              checked={notifPrefs.matchSummaries}
              disabled={isGuest}
              onChange={v => setNotifPrefs(p => ({ ...p, matchSummaries: v }))}
            />
          </div>
        </div>

        {identitySuccess && (
          <div className="rounded-xl px-3.5 py-2 bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono text-emerald-200 flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{identitySuccess}</span>
          </div>
        )}
        {identityError && (
          <div className="rounded-xl px-3.5 py-2 bg-rose-500/15 border border-rose-400/40 text-xs font-mono text-rose-200">
            {identityError}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isGuest || savingIdentity}
            className="vr-cta-primary rounded-xl min-h-[42px] px-5 py-2 text-[#030712] font-ui font-black text-xs uppercase tracking-wider disabled:opacity-45 cursor-pointer"
          >
            {savingIdentity ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>

      {/* 2. Audio & Graphics Preferences */}
      <div className="vr-glass-card rounded-2xl p-4 sm:p-5 space-y-4 border border-white/10">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <Monitor className="w-4 h-4 text-cyan-300" />
            <span>Sound &amp; Graphics</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              sound.toggleMute(next);
              onAudioSettingsChange({ sfxVolume: sfxVol / 100, musicVolume: musicVol / 100, isMuted: next });
            }}
            className={`px-3 py-1 rounded-lg text-xs font-mono border cursor-pointer flex items-center gap-1.5 ${
              muted
                ? 'bg-rose-500/15 border-rose-400/45 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{muted ? 'Audio Muted' : 'Audio Active'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
          <div>
            <div className="flex justify-between text-slate-300 mb-1.5">
              <span>SFX Volume</span>
              <span className="text-cyan-300">{sfxVol}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sfxVol}
              onChange={e => {
                const v = Number(e.target.value);
                setSfxVol(v);
                sound.setSFXVolume(v / 100);
                onAudioSettingsChange({ sfxVolume: v / 100, musicVolume: musicVol / 100, isMuted: muted });
              }}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-slate-300 mb-1.5">
              <span>Music Volume</span>
              <span className="text-purple-300">{musicVol}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={musicVol}
              onChange={e => {
                const v = Number(e.target.value);
                setMusicVol(v);
                sound.setMusicVolume(v / 100);
                onAudioSettingsChange({ sfxVolume: sfxVol / 100, musicVolume: v / 100, isMuted: muted });
              }}
              className="w-full accent-purple-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <div className="text-[11px] font-mono text-slate-400 mb-1.5">Graphics Preset</div>
            <select
              value={graphicsQuality}
              onChange={e => onSelectGraphicsQuality(e.target.value as GraphicsQuality)}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#040918] border border-white/15 text-white focus:outline-none"
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="ULTRA">Ultra</option>
            </select>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 mb-1.5">Camera Mode</div>
            <select
              value={cameraMode}
              onChange={e => onSelectCameraMode(e.target.value as CameraMode)}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#040918] border border-white/15 text-white focus:outline-none"
            >
              <option value="CHASE_NEAR">Chase Near</option>
              <option value="CHASE_FAR">Chase Far</option>
              <option value="COCKPIT">Cockpit</option>
            </select>
          </div>

          <div className="flex items-end">
            <ToggleRow
              label="Camera Shake"
              checked={cameraShakeEnabled}
              onChange={onToggleCameraShake}
            />
          </div>
        </div>
      </div>

      {/* 3. Password & Cryptographic Security */}
      {!isGuest && (
        <form onSubmit={handleChangePassword} className="vr-glass-card rounded-2xl p-4 sm:p-5 space-y-4 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-ui font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-300" />
              <span>Password &amp; 256-Digit Auth Security</span>
            </h3>
            {onOpenSecurityVault && (
              <button
                type="button"
                onClick={onOpenSecurityVault}
                className="vr-glass-tile rounded-xl min-h-[34px] px-3 py-1 text-xs font-sans font-semibold text-emerald-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-300" />
                <span>256-Digit Key Vault</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="min-h-[40px] px-3 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-xs sm:text-sm text-white focus:outline-none"
            />
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="min-h-[40px] px-3 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-xs sm:text-sm text-white focus:outline-none"
            />
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              className="min-h-[40px] px-3 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-xs sm:text-sm text-white focus:outline-none"
            />
          </div>

          {pwMessage && (
            <div className="rounded-xl px-3.5 py-2 bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono text-emerald-200">
              {pwMessage}
            </div>
          )}
          {pwError && (
            <div className="rounded-xl px-3.5 py-2 bg-rose-500/15 border border-rose-400/40 text-xs font-mono text-rose-200">
              {pwError}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={pwSaving}
              className="vr-glass-tile rounded-xl min-h-[38px] px-4 py-1.5 text-xs font-ui font-bold text-cyan-200 hover:text-white cursor-pointer"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      )}

      {/* 4. Session Controls & Account Deletion */}
      <div className="vr-glass-card rounded-2xl p-4 sm:p-5 space-y-4 border border-rose-500/20">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {onOpenSecurityVault && isGuest && (
              <button
                type="button"
                onClick={onOpenSecurityVault}
                className="vr-cta-primary rounded-xl min-h-[40px] px-4 py-2 text-[#030712] font-ui font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Upgrade / Sign In</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="vr-glass-tile rounded-xl min-h-[40px] px-4 py-2 text-xs font-sans font-semibold text-slate-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-cyan-300" />
              <span>Log Out</span>
            </button>
            <button
              type="button"
              onClick={handleLogoutAll}
              className="vr-glass-tile rounded-xl min-h-[40px] px-4 py-2 text-xs font-sans font-semibold text-amber-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-amber-300" />
              <span>Log Out All Devices</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(s => !s)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-500/10 border border-rose-500/35 text-rose-300 hover:bg-rose-500/20 text-xs font-sans font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Account</span>
          </button>
        </div>

        {showDeleteConfirm && (
          <form onSubmit={handleDeleteAccount} className="pt-3 border-t border-rose-500/25 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>
                Permanent action: this deletes your profile, ships, match history, achievements, friends, and active cryptographic sessions.
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={deleteText}
                onChange={e => setDeleteText(e.target.value)}
                placeholder={`Type DELETE or ${user?.username || 'username'}`}
                className="min-h-[40px] px-3 rounded-xl bg-[#040918] border border-rose-400/40 text-xs sm:text-sm text-white focus:outline-none"
              />
              {!isGuest && (
                <input
                  type="password"
                  value={deletePassword}
                  onChange={e => setDeletePassword(e.target.value)}
                  placeholder="Confirm current password"
                  className="min-h-[40px] px-3 rounded-xl bg-[#040918] border border-rose-400/40 text-xs sm:text-sm text-white focus:outline-none"
                />
              )}
            </div>
            {deleteError && (
              <div className="text-xs font-mono text-rose-300">{deleteError}</div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="vr-glass-tile rounded-xl min-h-[38px] px-4 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-ui font-bold uppercase cursor-pointer disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Permanent Delete'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, disabled = false, onChange }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className="w-full vr-glass-tile rounded-xl min-h-[40px] px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-50"
  >
    <span className="text-slate-200">{label}</span>
    <span
      className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
        checked ? 'bg-cyan-400 justify-end' : 'bg-slate-700 justify-start'
      }`}
    >
      <span className="w-4 h-4 rounded-full bg-white shadow" />
    </span>
  </button>
);
