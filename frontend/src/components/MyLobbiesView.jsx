import { useState } from 'react';
import { CalendarClock, MessageSquare, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { gameUsesRank, gameUsesRole, getGameImage, getScheduleName, getTierName } from '../helpers';

export function MyLobbiesView({
  user,
  ownedLobbies,
  joinedLobbies,
  onCreateClick,
  onEditClick,
  onOpenRoom,
  onToggleStatus,
  onDelete,
  onOpenAuth,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-white rounded-2xl border border-zinc-200 shadow-sm p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-zinc-900">Kelola Lobby &amp; Ruang Tim Kamu</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Masuk dulu untuk melihat lobby yang kamu buat, lobby yang sedang kamu ikuti, link voice, dan obrolan tim.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="px-6 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Masuk / Daftar Gratis
        </button>
      </div>
    );
  }

  async function handleDelete(id) {
    setBusyId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900">
            Lobby Saya
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Buka ruang kumpul untuk cek siapa yang sudah siap, lihat link voice/server, dan ngobrol dengan tim.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateClick}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 text-white text-sm font-bold shadow-sm hover:bg-blue-700 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Lobby Baru
        </button>
      </div>

      {/* Lobby yang sedang diikuti */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900">
          Lobby yang Sedang Kamu Ikuti ({joinedLobbies.length})
        </h2>
        {joinedLobbies.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white border border-dashed border-zinc-300 text-sm text-zinc-500">
            Kamu belum bergabung ke lobby orang lain. Cari teman mabar di tab <strong>Cari Mabar</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {joinedLobbies.map((lobby) => (
              <article key={lobby.id} className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-600">{lobby.game?.name}</span>
                    <span className="text-emerald-700 font-semibold">
                      {lobby.ready_count}/{lobby.member_count} siap
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-900">{lobby.title}</h3>
                  <div className="text-xs text-zinc-600 flex flex-wrap gap-x-2">
                    <span>{getScheduleName(lobby.schedule_slot)}</span>
                    <span>· {lobby.member_count}/{lobby.max_players} pemain</span>
                    {lobby.message_count > 0 && <span>· {lobby.message_count} pesan</span>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRoom(lobby)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Buka Ruang Kumpul
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Lobby yang dibuat sendiri */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-zinc-900">
          Lobby yang Kamu Buat ({ownedLobbies.length})
        </h2>

        {ownedLobbies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-zinc-300 p-10 text-center space-y-3">
            <h3 className="text-base font-bold text-zinc-900">Belum ada lobby buatanmu</h3>
            <p className="text-sm text-zinc-500">Buat satu lobby supaya teman kampus bisa langsung bergabung.</p>
            <button
              type="button"
              onClick={onCreateClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Buat Lobby Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ownedLobbies.map((lobby) => {
              const img = getGameImage(lobby.game?.code);
              const usesRank = gameUsesRank(lobby.game);
              const usesRole = gameUsesRole(lobby.game);
              return (
                <article key={lobby.id} className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="relative h-28 bg-zinc-100">
                    {img && <img src={img} alt={lobby.game?.name} className="w-full h-full object-cover" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/65 to-transparent" />
                    <span
                      className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
                        lobby.status === 'open' ? 'bg-emerald-500 text-white' : lobby.status === 'full' ? 'bg-zinc-700 text-white' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {lobby.status === 'open' ? 'Terbuka' : lobby.status === 'full' ? 'Penuh' : 'Ditutup'}
                    </span>
                    <div className="absolute bottom-2.5 left-4 text-white text-xs font-semibold">
                      {lobby.game?.name} · {lobby.code}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <h3 className="text-lg font-bold text-zinc-900">{lobby.title}</h3>
                      <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-xs text-zinc-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5 text-zinc-400" />
                          {getScheduleName(lobby.schedule_slot)}
                        </span>
                        {usesRole && <span>· Butuh {lobby.needed_role}</span>}
                        {usesRank && <span>· {getTierName(lobby.target_rank_tier)}</span>}
                        <span>· {lobby.ready_count}/{lobby.member_count} siap</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => onOpenRoom(lobby)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Buka Ruang Kumpul ({lobby.message_count} pesan)
                      </button>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-zinc-100">
                        <button
                          type="button"
                          onClick={() => onEditClick(lobby)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-300 bg-white text-zinc-800 text-xs font-semibold hover:bg-zinc-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleStatus(lobby)}
                          className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 cursor-pointer"
                        >
                          {lobby.status === 'closed' ? 'Buka Lagi' : 'Tutup'}
                        </button>

                        {confirmDeleteId === lobby.id ? (
                          <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-xs text-rose-700 font-medium">Hapus?</span>
                            <button
                              type="button"
                              disabled={busyId === lobby.id}
                              onClick={() => handleDelete(lobby.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-lg border border-zinc-300 text-xs cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(lobby.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold ml-auto cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
