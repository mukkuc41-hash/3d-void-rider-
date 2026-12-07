import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  UserPlus,
  Check,
  X,
  Copy,
  Eye,
  Trash2,
  Lock,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import {
  AuthUserPublic,
  FriendsBundle,
  PilotSearchResult,
  PublicPilotProfile,
  authClient,
} from '../../services/authClient';
import { AvatarBadge, formatDateShort, formatPlayTime, resolveShipName } from './profileHelpers';

interface ProfileFriendsTabProps {
  user: AuthUserPublic | null;
  onOpenSecurityVault?: () => void;
}

export const ProfileFriendsTab: React.FC<ProfileFriendsTabProps> = ({
  user,
  onOpenSecurityVault,
}) => {
  const [bundle, setBundle] = useState<FriendsBundle>({ accepted: [], incoming: [], outgoing: [] });
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PilotSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [inspectedProfile, setInspectedProfile] = useState<PublicPilotProfile | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const isGuest = !user || user.isGuest;

  const loadFriends = async () => {
    if (isGuest) return;
    setLoading(true);
    try {
      const data = await authClient.getFriends();
      setBundle(data);
    } catch (e: any) {
      setErrorMsg(e?.message || 'Unable to load friends list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFriends();
  }, [user?.id, user?.isGuest]);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    setErrorMsg(null);
    try {
      const res = await authClient.searchFriends(q);
      setSearchResults(res.results || []);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Search failed.');
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (targetUserId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await authClient.sendFriendRequest({ targetUserId });
      setStatusMsg('Friend request sent.');
      await loadFriends();
      if (searchQuery.trim().length >= 2) {
        const res = await authClient.searchFriends(searchQuery.trim());
        setSearchResults(res.results || []);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to send friend request.');
    }
  };

  const handleRespond = async (requestId: string, action: 'ACCEPT' | 'DECLINE') => {
    setErrorMsg(null);
    try {
      await authClient.respondFriendRequest({ requestId, action });
      setStatusMsg(action === 'ACCEPT' ? 'Friend request accepted.' : 'Friend request declined.');
      await loadFriends();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to update friend request.');
    }
  };

  const handleRemove = async (friendUserId: string) => {
    setErrorMsg(null);
    try {
      await authClient.removeFriend(friendUserId);
      setStatusMsg('Removed connection.');
      await loadFriends();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to remove friend.');
    }
  };

  const handleInspectPilot = async (playerUid: string) => {
    setInspectLoading(true);
    setErrorMsg(null);
    try {
      const data = await authClient.getPublicPilotProfile(playerUid);
      setInspectedProfile(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load pilot profile.');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleCopyId = () => {
    if (!user?.playerUid) return;
    navigator.clipboard?.writeText(user.playerUid).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  if (isGuest) {
    return (
      <div className="vr-glass-card rounded-2xl p-6 sm:p-8 text-center space-y-4 border border-amber-400/30">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 mx-auto">
          <Users className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-ui font-bold text-white">
          Friends &amp; Squadron Network
        </h3>
        <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
          Adding friends, sending squadron requests, and saving your Player ID network require a registered Void-Rider account.
        </p>
        {onOpenSecurityVault && (
          <button
            type="button"
            onClick={onOpenSecurityVault}
            className="vr-cta-primary rounded-xl min-h-[42px] px-5 py-2 text-[#030712] font-ui font-black text-xs uppercase tracking-wider cursor-pointer"
          >
            Upgrade Guest Account
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Shareable Player ID Card */}
      <div className="vr-glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-cyan-500/25">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
            Your Shareable Player ID
          </div>
          <div className="text-lg font-mono font-bold text-white mt-0.5 tracking-wider">
            {user.playerUid}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Share your ID or username so friends can connect and view your career dossier.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyId}
          className="vr-glass-tile rounded-xl min-h-[40px] px-4 py-2 text-xs font-mono font-semibold text-cyan-200 hover:text-white flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {copiedId ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span>{copiedId ? 'Copied ID' : 'Copy Player ID'}</span>
        </button>
      </div>

      {/* Feedback messages */}
      {statusMsg && (
        <div className="rounded-xl px-4 py-2.5 bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono text-emerald-200">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl px-4 py-2.5 bg-rose-500/15 border border-rose-400/40 text-xs font-mono text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Search Pilots */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search pilot username or VRP-XXXX-XXXX..."
            className="w-full min-h-[42px] pl-10 pr-3 rounded-xl bg-[#040918] border border-white/15 focus:border-cyan-400 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={searching}
          className="vr-glass-tile rounded-xl min-h-[42px] px-4 text-xs font-sans font-semibold text-cyan-200 hover:text-white cursor-pointer whitespace-nowrap"
        >
          {searching ? 'Searching...' : 'Find Pilots'}
        </button>
      </form>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Search Results ({searchResults.length})
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {searchResults.map(pilot => (
              <div key={pilot.userId} className="vr-glass-tile rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    avatarUrl={pilot.avatarUrl}
                    username={pilot.username}
                    size="sm"
                    isOnline={pilot.isOnline}
                    showOnlineDot={pilot.showOnlineStatus}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-ui font-bold text-white truncate">
                      {pilot.username}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {pilot.playerUid} · Lv.{pilot.level}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleInspectPilot(pilot.playerUid)}
                    className="vr-glass-tile rounded-lg min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
                    title="Inspect Profile"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>

                  {pilot.relationshipStatus === 'ACCEPTED' ? (
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-mono text-emerald-300">
                      Friends
                    </span>
                  ) : pilot.relationshipStatus === 'PENDING' ? (
                    pilot.relationshipDirection === 'INCOMING' && pilot.requestId ? (
                      <button
                        type="button"
                        onClick={() => handleRespond(pilot.requestId!, 'ACCEPT')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-[#030712] text-[11px] font-ui font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-slate-400">
                        Pending
                      </span>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendRequest(pilot.userId)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30 text-[11px] font-sans font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Incoming Friend Requests */}
      {bundle.incoming.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-amber-300">
            Incoming Requests ({bundle.incoming.length})
          </h4>
          <div className="space-y-2">
            {bundle.incoming.map(req => (
              <div key={req.requestId} className="vr-glass-tile rounded-xl p-3 flex items-center justify-between gap-3 border border-amber-400/30">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge avatarUrl={req.pilot.avatarUrl} username={req.pilot.username} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-ui font-bold text-white truncate">
                      {req.pilot.username}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {req.pilot.playerUid} · Lv.{req.pilot.level}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRespond(req.requestId, 'ACCEPT')}
                    className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#030712] text-xs font-ui font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespond(req.requestId, 'DECLINE')}
                    className="min-h-[34px] px-2.5 rounded-lg bg-rose-500/15 border border-rose-400/40 text-rose-300 hover:bg-rose-500/25 text-xs font-mono cursor-pointer"
                    aria-label="Decline request"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accepted Friends List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-ui font-bold uppercase tracking-wider text-white">
            Squadron Friends ({bundle.accepted.length})
          </h4>
          {loading && <Loader2 className="w-4 h-4 text-cyan-300 animate-spin" />}
        </div>

        {bundle.accepted.length === 0 ? (
          <div className="vr-glass-tile rounded-xl p-5 text-center text-xs text-slate-400">
            No friends added yet. Search by pilot username or Player ID above to connect.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {bundle.accepted.map(({ pilot }) => (
              <div key={pilot.userId} className="vr-glass-tile rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    avatarUrl={pilot.avatarUrl}
                    username={pilot.username}
                    size="md"
                    isOnline={pilot.isOnline}
                    showOnlineDot={pilot.showOnlineStatus}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-ui font-bold text-white truncate">
                        {pilot.username}
                      </span>
                      {pilot.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 truncate">
                      {pilot.playerUid} · Lv.{pilot.level} · {pilot.wins}W/{pilot.races}P
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleInspectPilot(pilot.playerUid)}
                    className="vr-glass-tile rounded-lg min-h-[34px] px-2.5 text-xs font-sans text-cyan-200 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(pilot.userId)}
                    className="vr-glass-tile rounded-lg min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-rose-300 cursor-pointer"
                    title="Remove friend"
                    aria-label={`Remove ${pilot.username}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Outgoing Requests */}
      {bundle.outgoing.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Sent Requests ({bundle.outgoing.length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {bundle.outgoing.map(req => (
              <div key={req.requestId} className="vr-glass-tile rounded-xl px-3 py-2 flex items-center gap-2.5 text-xs">
                <span className="font-sans font-semibold text-white">{req.pilot.username}</span>
                <span className="text-[10px] font-mono text-slate-400">Pending</span>
                <button
                  type="button"
                  onClick={() => handleRemove(req.pilot.userId)}
                  className="text-slate-400 hover:text-rose-300 cursor-pointer"
                  title="Cancel request"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pilot Public Profile Viewer */}
      {(inspectedProfile || inspectLoading) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="vr-glass-card rounded-2xl p-5 max-w-md w-full border border-cyan-400/40 relative space-y-4">
            <button
              type="button"
              onClick={() => setInspectedProfile(null)}
              className="vr-glass-tile rounded-xl absolute top-3.5 right-3.5 w-8 h-8 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close pilot preview"
            >
              <X className="w-4 h-4" />
            </button>

            {inspectLoading || !inspectedProfile ? (
              <div className="py-10 flex items-center justify-center">
                <Loader2 className="w-6 h-6 text-cyan-300 animate-spin" />
              </div>
            ) : !inspectedProfile.visible ? (
              <div className="py-4 text-center space-y-3">
                <AvatarBadge avatarUrl={inspectedProfile.avatarUrl} username={inspectedProfile.username} size="lg" className="mx-auto" />
                <div className="text-lg font-ui font-bold text-white">{inspectedProfile.username}</div>
                <div className="text-xs font-mono text-slate-400">{inspectedProfile.playerUid}</div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300">
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  <span>{inspectedProfile.message || 'This profile is restricted.'}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4 tabular-nums">
                <div className="flex items-center gap-3.5">
                  <AvatarBadge
                    avatarUrl={inspectedProfile.avatarUrl}
                    username={inspectedProfile.username}
                    size="lg"
                    isOnline={inspectedProfile.isOnline}
                    showOnlineDot={true}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-lg font-ui font-bold text-white truncate">
                        {inspectedProfile.username}
                      </h4>
                      {inspectedProfile.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <div className="text-xs font-mono text-cyan-300">
                      {inspectedProfile.playerUid} · Level {inspectedProfile.level || 1}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      Joined {formatDateShort(inspectedProfile.createdAt)}
                    </div>
                  </div>
                </div>

                {inspectedProfile.bio && (
                  <p className="text-xs text-slate-300 bg-white/[0.03] rounded-xl p-3 border border-white/10">
                    {inspectedProfile.bio}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div className="vr-glass-tile rounded-xl p-3">
                    <div className="text-slate-400 text-[10px]">MATCHES</div>
                    <div className="text-white font-bold mt-0.5">
                      {inspectedProfile.stats?.racesWon || 0}W / {inspectedProfile.stats?.racesCompleted || 0}P
                    </div>
                  </div>
                  <div className="vr-glass-tile rounded-xl p-3">
                    <div className="text-slate-400 text-[10px]">PLAYTIME</div>
                    <div className="text-white font-bold mt-0.5">
                      {formatPlayTime(inspectedProfile.stats?.playTimeSeconds)}
                    </div>
                  </div>
                  <div className="vr-glass-tile rounded-xl p-3">
                    <div className="text-slate-400 text-[10px]">ACTIVE SHIP</div>
                    <div className="text-cyan-300 font-bold mt-0.5 truncate">
                      {resolveShipName(inspectedProfile.selectedShipId || 'VR-0002')}
                    </div>
                  </div>
                  <div className="vr-glass-tile rounded-xl p-3">
                    <div className="text-slate-400 text-[10px]">ACHIEVEMENTS</div>
                    <div className="text-purple-300 font-bold mt-0.5">
                      {inspectedProfile.achievementsUnlocked || 0} / {inspectedProfile.achievementsTotal || 10}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
