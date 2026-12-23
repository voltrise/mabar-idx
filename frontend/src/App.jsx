import { useCallback, useEffect, useState } from 'react';
import { Gamepad2, LogOut, X } from 'lucide-react';
import { apiRequest, getStoredToken, setStoredToken } from './api';
import { AuthModal } from './components/AuthModal';
import { ExploreView } from './components/ExploreView';
import { LobbyDetailModal } from './components/LobbyDetailModal';
import { LobbyFormModal } from './components/LobbyFormModal';
import { MyLobbiesView } from './components/MyLobbiesView';
import { RecommendationSettingsView } from './components/RecommendationSettingsView';
import { getInitials } from './helpers';

const DEFAULT_META = {
  games: [],
  rank_tiers: [],
  schedule_slots: [],
  default_weights: [],
  saw_weights: [],
  source_label: 'CONNECTING',
};

const BASE_TABS = [
  { id: 'explore', label: 'Cari Mabar' },
  { id: 'mine', label: 'Lobby Saya' },
];
const ADMIN_TAB = { id: 'settings', label: 'Atur Rekomendasi' };

export default function App() {
  const [tab, setTab] = useState('explore');
  const [meta, setMeta] = useState(DEFAULT_META);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState('');

  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [allLobbies, setAllLobbies] = useState([]);
  const [lobbies, setLobbies] = useState([]);
  const [weightsInfo, setWeightsInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLobbyId, setSelectedLobbyId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingLobby, setEditingLobby] = useState(null);
  const [toast, setToast] = useState(null);

  const [filters, setFilters] = useState({ search: '', filterGameId: 'all', status: 'all' });
  // Pilihan pencarian cepat selalu independen dari profil akun agar bebas ganti game kapan saja
  const [quickQuery, setQuickQuery] = useState({
    gameId: 'all',
    rankTier: 'all',
    role: 'all',
    schedule: 'all',
  });

  const notify = useCallback((type, text) => {
    setToast({ type, text });
  }, []);

  const loadMeta = useCallback(async () => {
    setMetaLoading(true);
    setMetaError('');
    try {
      const m = await apiRequest('/api/meta');
      setMeta(m);
      if (getStoredToken()) {
        try {
          const me = await apiRequest('/api/auth/me');
          setUser(me.user);
        } catch {
          setStoredToken('');
          setUser(null);
        }
      }
    } catch (err) {
      setMetaError(err.message);
    } finally {
      setMetaLoading(false);
    }
  }, []);

  const loadLobbies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const base = new URLSearchParams();
      base.set('gameId', quickQuery.gameId);
      base.set('rankTier', quickQuery.rankTier);
      base.set('role', quickQuery.role);
      base.set('schedule', quickQuery.schedule);

      const filtered = new URLSearchParams(base);
      if (filters.filterGameId !== 'all') filtered.set('filterGameId', filters.filterGameId);
      if (filters.status !== 'all') filtered.set('status', filters.status);
      if (filters.search.trim()) filtered.set('search', filters.search.trim());

      const [allData, filtData] = await Promise.all([
        apiRequest(`/api/lobbies?${base.toString()}`),
        apiRequest(`/api/lobbies?${filtered.toString()}`),
      ]);

      setAllLobbies(allData.lobbies);
      setLobbies(filtData.lobbies);
      setWeightsInfo(filtData.weights);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, quickQuery, user]);

  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { if (!metaLoading && !metaError) loadLobbies(); }, [metaLoading, metaError, loadLobbies]);

  const isAdmin = user?.role === 'admin';
  const visibleTabs = isAdmin ? [...BASE_TABS, ADMIN_TAB] : BASE_TABS;
  const selectedLobby = allLobbies.find((l) => l.id === selectedLobbyId) || null;
  const ownedLobbies = user ? allLobbies.filter((l) => l.host_id === user.id) : [];
  const joinedLobbies = user
    ? allLobbies.filter((l) => l.host_id !== user.id && l.members.some((m) => m.user_id === user.id))
    : [];

  useEffect(() => {
    if (!isAdmin && tab === 'settings') {
      setTab('explore');
    }
  }, [isAdmin, tab]);

  function openAuth(mode = 'login') {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  function resetAll() {
    setFilters({ search: '', filterGameId: 'all', status: 'all' });
    setQuickQuery({ gameId: 'all', rankTier: 'all', role: 'all', schedule: 'all' });
  }

  async function handleJoin(id, roleTaken) {
    setActionBusy(true);
    try {
      await apiRequest(`/api/lobbies/${id}/join`, { method: 'POST', body: { role_taken: roleTaken } });
      await loadLobbies();
      notify('success', 'Berhasil bergabung! Ruang kumpul tim sudah terbuka di dalam detail lobby.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleLeave(id) {
    setActionBusy(true);
    try {
      await apiRequest(`/api/lobbies/${id}/leave`, { method: 'POST' });
      await loadLobbies();
      notify('success', 'Kamu sudah keluar dari lobby.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleToggleReady(id, nextReady) {
    setActionBusy(true);
    try {
      await apiRequest(`/api/lobbies/${id}/ready`, { method: 'POST', body: { is_ready: nextReady } });
      await loadLobbies();
      notify('success', nextReady ? 'Status kamu diubah jadi Siap Main.' : 'Status kamu diubah jadi Belum Siap.');
    } catch (err) {
      notify('error', err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleSaveRoomLink(id, roomLink) {
    try {
      await apiRequest(`/api/lobbies/${id}/room-link`, { method: 'PUT', body: { room_link: roomLink } });
      await loadLobbies();
      notify('success', 'Link kumpul lobby berhasil diperbarui.');
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleSaveLobby(id, payload) {
    if (id) {
      await apiRequest(`/api/lobbies/${id}`, { method: 'PUT', body: payload });
      notify('success', 'Perubahan lobby berhasil disimpan.');
    } else {
      const created = await apiRequest('/api/lobbies', { method: 'POST', body: payload });
      notify('success', `Lobby ${created.lobby.code} berhasil dibuat.`);
    }
    await loadLobbies();
  }

  async function handleToggleStatus(lobby) {
    const nextStatus = lobby.status === 'closed' ? 'open' : 'closed';
    try {
      await apiRequest(`/api/lobbies/${lobby.id}`, { method: 'PUT', body: { status: nextStatus } });
      await loadLobbies();
      notify('success', nextStatus === 'open' ? 'Lobby dibuka kembali.' : 'Lobby ditutup.');
    } catch (err) {
      notify('error', err.message);
    }
  }

  async function handleDeleteLobby(id) {
    await apiRequest(`/api/lobbies/${id}`, { method: 'DELETE' });
    await loadLobbies();
    notify('success', 'Lobby berhasil dihapus.');
  }

  const effectiveSimProfile = {
    preferred_game_id: quickQuery.gameId !== 'all' ? Number(quickQuery.gameId) : (meta.games[0]?.id || 1),
    rank_tier: quickQuery.rankTier !== 'all' ? Number(quickQuery.rankTier) : 3,
    preferred_role: quickQuery.role,
    schedule_slot: quickQuery.schedule,
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-zinc-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-zinc-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setTab('explore')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-zinc-900">MABAR.IDX</span>
          </button>

          <nav aria-label="Menu utama" className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-zinc-100">
            {visibleTabs.map((t) => {
              const badgeCount = t.id === 'mine' && user ? ownedLobbies.length + joinedLobbies.length : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    tab === t.id ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {t.label}
                  {badgeCount > 0 && (
                    <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 leading-none">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {user ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden md:inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-zinc-100 text-xs font-semibold text-zinc-800">
                <span className={`w-6 h-6 rounded-full text-white flex items-center justify-center text-[10px] font-bold ${isAdmin ? 'bg-amber-600' : 'bg-blue-600'}`}>
                  {getInitials(user.display_name)}
                </span>
                {user.display_name}
                {isAdmin && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                    ADMIN
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  setStoredToken('');
                  setUser(null);
                  notify('success', 'Kamu berhasil keluar.');
                }}
                aria-label="Keluar akun"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
            >
              Masuk
            </button>
          )}
        </div>

        <nav aria-label="Menu utama mobile" className={`sm:hidden grid border-t border-zinc-100 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2.5 text-xs font-bold border-b-2 cursor-pointer ${
                tab === t.id ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-zinc-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {toast && (
          <div
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => setToast(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {metaLoading && <div className="py-20 text-center text-sm text-zinc-500">Menyiapkan aplikasi...</div>}

        {!metaLoading && metaError && (
          <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
            <p className="text-sm font-semibold text-rose-800">{metaError}</p>
            <button type="button" onClick={loadMeta} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer">
              Coba Lagi
            </button>
          </div>
        )}

        {!metaLoading && !metaError && tab === 'explore' && (
          <ExploreView
            meta={meta}
            lobbies={lobbies}
            totalCount={allLobbies.length}
            loading={loading}
            error={error}
            filters={filters}
            onFilterChange={setFilters}
            quickQuery={quickQuery}
            onQuickQueryChange={setQuickQuery}
            onResetAll={resetAll}
            onSelectLobby={(lobby) => setSelectedLobbyId(lobby.id)}
            onRetry={loadLobbies}
            currentUserId={user?.id || null}
          />
        )}

        {!metaLoading && !metaError && tab === 'mine' && (
          <MyLobbiesView
            user={user}
            ownedLobbies={ownedLobbies}
            joinedLobbies={joinedLobbies}
            onCreateClick={() => {
              setEditingLobby(null);
              setFormOpen(true);
            }}
            onEditClick={(lobby) => {
              setEditingLobby(lobby);
              setFormOpen(true);
            }}
            onOpenRoom={(lobby) => setSelectedLobbyId(lobby.id)}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDeleteLobby}
            onOpenAuth={openAuth}
          />
        )}

        {!metaLoading && !metaError && tab === 'settings' && isAdmin && (
          <RecommendationSettingsView
            meta={meta}
            user={user}
            dbWeights={meta.saw_weights}
            guestProfile={effectiveSimProfile}
            onWeightsSaved={async (newWeights) => {
              setMeta((prev) => ({ ...prev, saw_weights: newWeights }));
              await loadLobbies();
              notify('success', 'Prioritas baru diterapkan ke daftar Cari Mabar.');
            }}
            onOpenAuth={openAuth}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <span>MABAR.IDX: Platform Cari Teman Mabar Kampus</span>
          <span>
            Sumber: {meta.source_label === 'SUPABASE_CLOUD' ? 'Supabase Cloud' : 'Demo Lokal'} · Data contoh fiktif
          </span>
        </div>
      </footer>

      <LobbyDetailModal
        lobby={selectedLobby}
        meta={meta}
        user={user}
        effectiveProfile={effectiveSimProfile}
        weights={weightsInfo}
        busy={actionBusy}
        onClose={() => setSelectedLobbyId(null)}
        onJoin={handleJoin}
        onLeave={handleLeave}
        onToggleReady={handleToggleReady}
        onSaveRoomLink={handleSaveRoomLink}
        onOpenAuth={openAuth}
        onManage={() => setTab('mine')}
      />

      <AuthModal
        isOpen={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onSuccess={(token, authenticatedUser) => {
          setStoredToken(token);
          setUser(authenticatedUser);
          notify('success', `Selamat datang, ${authenticatedUser.display_name}.`);
        }}
      />

      <LobbyFormModal
        isOpen={formOpen}
        editingLobby={editingLobby}
        meta={meta}
        user={user}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveLobby}
      />
    </div>
  );
}
