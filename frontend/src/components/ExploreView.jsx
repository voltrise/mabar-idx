import { CalendarClock, Search, Users } from 'lucide-react';
import {
  gameUsesRank,
  gameUsesRole,
  getGameImage,
  getMatchTone,
  getRolesForGame,
  getScheduleName,
  getTierName,
} from '../helpers';

export function ExploreView({
  meta,
  lobbies,
  totalCount,
  loading,
  error,
  filters,
  onFilterChange,
  quickQuery,
  onQuickQueryChange,
  onResetAll,
  onSelectLobby,
  onRetry,
  currentUserId,
}) {
  const selectedGame =
    quickQuery.gameId !== 'all'
      ? meta.games.find((g) => String(g.id) === String(quickQuery.gameId)) || null
      : null;

  const showRank = selectedGame ? gameUsesRank(selectedGame) : false;
  const showRole = selectedGame ? gameUsesRole(selectedGame) : false;
  const roleOptions = selectedGame ? getRolesForGame(meta.games, selectedGame.id) : [];

  return (
    <div className="space-y-6">
      {/* Header + Quick Game Finder 1-Klik */}
      <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900">
            Mau mabar game apa sekarang?
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Langsung pilih game dan jam main di bawah. Tidak perlu ribet atur profil dulu.
          </p>
        </div>

        {/* 1. Pill Game Cepat */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onQuickQueryChange({ gameId: 'all', rankTier: 'all', role: 'all', schedule: quickQuery.schedule });
              onFilterChange({ ...filters, filterGameId: 'all' });
            }}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              quickQuery.gameId === 'all'
                ? 'bg-zinc-900 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            Semua Game ({totalCount})
          </button>

          {meta.games.map((g) => {
            const active = String(quickQuery.gameId) === String(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onQuickQueryChange({
                    gameId: String(g.id),
                    rankTier: gameUsesRank(g) ? (quickQuery.rankTier === 'all' ? '3' : quickQuery.rankTier) : 'all',
                    role: gameUsesRole(g) ? 'all' : 'all',
                    schedule: quickQuery.schedule,
                  });
                  onFilterChange({ ...filters, filterGameId: String(g.id) });
                }}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>

        {/* 2. Kontrol Cepat Kondisional Sesuai Game */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
              placeholder="Cari nama lobby..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Pilih jam main"
            value={quickQuery.schedule}
            onChange={(e) => onQuickQueryChange({ ...quickQuery, schedule: e.target.value })}
            className="px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-800 font-medium focus:bg-white"
          >
            <option value="all">Jam main: Kapan saja</option>
            {meta.schedule_slots.map((s) => (
              <option key={s.value} value={s.value}>
                Jam: {s.label}
              </option>
            ))}
          </select>

          {showRank && (
            <select
              aria-label="Tingkat keahlian"
              value={quickQuery.rankTier}
              onChange={(e) => onQuickQueryChange({ ...quickQuery, rankTier: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-800 font-medium focus:bg-white"
            >
              <option value="all">Level: Semua level</option>
              {meta.rank_tiers.map((t) => (
                <option key={t.value} value={String(t.value)}>
                  Level {t.value}: {t.label}
                </option>
              ))}
            </select>
          )}

          {showRole && (
            <select
              aria-label="Peran yang ingin dimainkan"
              value={quickQuery.role}
              onChange={(e) => onQuickQueryChange({ ...quickQuery, role: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-sm text-zinc-800 font-medium focus:bg-white"
            >
              <option value="all">Peran: Bebas</option>
              {roleOptions.map((r) => (
                <option key={r} value={r}>
                  Peran: {r}
                </option>
              ))}
            </select>
          )}

          {selectedGame && !showRank && !showRole && (
            <div className="sm:col-span-2 flex items-center px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
              Untuk {selectedGame.name}, tidak perlu pilih level atau peran. Cukup cocokkan jam main saja.
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filters.status === 'open'}
              onChange={(e) => onFilterChange({ ...filters, status: e.target.checked ? 'open' : 'all' })}
              className="w-4 h-4 rounded accent-blue-600"
            />
            Tampilkan yang masih terbuka saja
          </label>

          <button
            type="button"
            onClick={onResetAll}
            className="font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            Reset pencarian
          </button>
        </div>
      </div>

      {/* States */}
      {loading && (
        <div role="status" className="py-16 text-center text-sm text-zinc-500">
          Mencari lobby yang pas untukmu...
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !error && lobbies.length === 0 && (
        <div className="p-10 rounded-2xl bg-white border border-dashed border-zinc-300 text-center space-y-3">
          <h2 className="text-base font-bold text-zinc-900">Belum ada lobby yang cocok</h2>
          <p className="text-sm text-zinc-500">Coba ganti game, ubah jam main, atau tampilkan semua lobby.</p>
          <button
            type="button"
            onClick={onResetAll}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
          >
            Tampilkan Semua
          </button>
        </div>
      )}

      {/* Grid Kartu Lobby */}
      {!loading && !error && lobbies.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {lobbies.map((lobby) => {
            const img = getGameImage(lobby.game?.code);
            const pct = Math.round(lobby.saw?.match_percent ?? 0);
            const fillRatio = Math.min(100, Math.round((lobby.member_count / lobby.max_players) * 100));
            const usesRank = gameUsesRank(lobby.game);
            const usesRole = gameUsesRole(lobby.game);
            const joined = Boolean(
              currentUserId && (lobby.host_id === currentUserId || lobby.members.some((m) => m.user_id === currentUserId))
            );
            const showMatchBadge =
              quickQuery.gameId !== 'all' || quickQuery.schedule !== 'all';

            return (
              <article
                key={lobby.id}
                className="group bg-white rounded-2xl border border-zinc-200 shadow-sm hover:shadow-md hover:border-zinc-300 transition-all overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectLobby(lobby)}
                  className="relative h-36 bg-zinc-100 overflow-hidden text-left cursor-pointer"
                >
                  {img ? (
                    <img
                      src={img}
                      alt={`Ilustrasi ${lobby.game?.name}`}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-blue-600 text-white flex items-center justify-center text-2xl font-extrabold">
                      {lobby.game?.code}
                    </div>
                  )}

                  {showMatchBadge && (
                    <span className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full shadow-sm ${getMatchTone(pct)}`}>
                      {pct}% Cocok
                    </span>
                  )}

                  {joined && (
                    <span className="absolute top-3 right-3 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-400 text-zinc-900 shadow-sm">
                      Sudah Gabung
                    </span>
                  )}
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-blue-600">{lobby.game?.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          lobby.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : lobby.status === 'full'
                              ? 'bg-zinc-100 text-zinc-600'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {lobby.status === 'open' ? 'Terbuka' : lobby.status === 'full' ? 'Penuh' : 'Ditutup'}
                      </span>
                    </div>

                    <h3 className="text-[16px] font-bold text-zinc-900 leading-snug line-clamp-2">
                      {lobby.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-600">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5 text-zinc-400" />
                        {getScheduleName(lobby.schedule_slot)}
                      </span>
                      {usesRole && <span>· Butuh {lobby.needed_role}</span>}
                      {usesRank && <span>· {getTierName(lobby.target_rank_tier)}</span>}
                      {!usesRank && !usesRole && <span>· Santai, bebas gabung</span>}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {lobby.member_count} dari {lobby.max_players} pemain
                        </span>
                        <span className="font-semibold text-zinc-700">
                          {lobby.ready_count > 0 ? `${lobby.ready_count} siap` : lobby.max_players - lobby.member_count > 0 ? `Sisa ${lobby.max_players - lobby.member_count}` : 'Penuh'}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-zinc-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${lobby.status === 'open' ? 'bg-blue-600' : 'bg-zinc-400'}`}
                          style={{ width: `${fillRatio}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectLobby(lobby)}
                      className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                        joined
                          ? 'bg-blue-600 text-white hover:bg-blue-700'
                          : 'bg-zinc-900 text-white hover:bg-blue-600'
                      }`}
                    >
                      {joined ? 'Buka Ruang Kumpul' : 'Lihat & Gabung'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
