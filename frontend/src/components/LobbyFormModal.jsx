import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { gameUsesRank, gameUsesRole, getRolesForGame } from '../helpers';

export function LobbyFormModal({ isOpen, editingLobby, meta, user, onClose, onSave }) {
  const defaultGameId = meta.games[0]?.id || 1;
  const [form, setForm] = useState({
    title: '',
    game_id: defaultGameId,
    target_rank_tier: 3,
    needed_role: 'Flex',
    host_role: 'Flex',
    schedule_slot: 'malam',
    max_players: 5,
    status: 'open',
    notes: '',
    room_link: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingLobby) {
      setForm({
        title: editingLobby.title,
        game_id: editingLobby.game_id,
        target_rank_tier: editingLobby.target_rank_tier,
        needed_role: editingLobby.needed_role,
        host_role: user?.preferred_role || 'Flex',
        schedule_slot: editingLobby.schedule_slot,
        max_players: editingLobby.max_players,
        status: editingLobby.status,
        notes: editingLobby.notes || '',
        room_link: editingLobby.room_link || '',
      });
    } else {
      const gId = meta.games[0]?.id || 1;
      const roles = getRolesForGame(meta.games, gId);
      setForm({
        title: '',
        game_id: gId,
        target_rank_tier: 3,
        needed_role: roles[0] || 'Flex',
        host_role: roles[0] || 'Flex',
        schedule_slot: 'malam',
        max_players: meta.games[0]?.max_party_default || 5,
        status: 'open',
        notes: '',
        room_link: '',
      });
    }
  }, [isOpen, editingLobby, meta.games, user]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedGame = meta.games.find((g) => Number(g.id) === Number(form.game_id)) || meta.games[0];
  const usesRank = gameUsesRank(selectedGame);
  const usesRole = gameUsesRole(selectedGame);
  const roleOptions = usesRole ? getRolesForGame(meta.games, form.game_id) : ['Bebas'];

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        game_id: Number(form.game_id),
        target_rank_tier: usesRank ? Number(form.target_rank_tier) : 1,
        needed_role: usesRole ? form.needed_role : 'Bebas',
        schedule_slot: form.schedule_slot,
        max_players: Number(form.max_players),
        notes: form.notes.trim(),
        room_link: form.room_link.trim(),
      };
      if (editingLobby) {
        await onSave(editingLobby.id, { ...payload, status: form.status });
      } else {
        await onSave(null, { ...payload, host_role: usesRole ? form.host_role : 'Bebas' });
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lobby-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-zinc-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
          <h2 id="lobby-form-title" className="text-lg font-extrabold text-zinc-900">
            {editingLobby ? 'Edit Lobby' : 'Buat Lobby Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="f2-title" className="block text-xs font-semibold text-zinc-700 mb-1">
              Nama Lobby
            </label>
            <input
              id="f2-title"
              type="text"
              required
              minLength={4}
              maxLength={100}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Contoh: Mabar Santai Malam Ini"
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="f2-game" className="block text-xs font-semibold text-zinc-700 mb-1">Game</label>
              <select
                id="f2-game"
                value={form.game_id}
                onChange={(e) => {
                  const nextId = Number(e.target.value);
                  const nextGame = meta.games.find((g) => g.id === nextId);
                  const nextRoles = getRolesForGame(meta.games, nextId);
                  setForm({
                    ...form,
                    game_id: nextId,
                    needed_role: nextRoles[0] || 'Bebas',
                    host_role: nextRoles[0] || 'Bebas',
                    max_players: editingLobby ? form.max_players : (nextGame?.max_party_default || 5),
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
              >
                {meta.games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="f2-schedule" className="block text-xs font-semibold text-zinc-700 mb-1">Jam Main</label>
              <select
                id="f2-schedule"
                value={form.schedule_slot}
                onChange={(e) => setForm({ ...form, schedule_slot: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
              >
                {meta.schedule_slots.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            {!usesRank && !usesRole && (
              <div className="sm:col-span-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Untuk <strong>{selectedGame?.name}</strong>, tidak perlu mengatur level atau peran. Semua teman kampus bebas langsung bergabung.
              </div>
            )}

            {usesRank && (
              <div>
                <label htmlFor="f2-tier" className="block text-xs font-semibold text-zinc-700 mb-1">Target Level</label>
                <select
                  id="f2-tier"
                  value={form.target_rank_tier}
                  onChange={(e) => setForm({ ...form, target_rank_tier: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
                >
                  {meta.rank_tiers.map((t) => <option key={t.value} value={t.value}>Lv.{t.value} {t.label}</option>)}
                </select>
              </div>
            )}

            {usesRole && (
              <div>
                <label htmlFor="f2-role" className="block text-xs font-semibold text-zinc-700 mb-1">Peran yang Dicari</label>
                <select
                  id="f2-role"
                  value={form.needed_role}
                  onChange={(e) => setForm({ ...form, needed_role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
                >
                  {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="f2-max" className="block text-xs font-semibold text-zinc-700 mb-1">Jumlah Pemain (2-10)</label>
              <input
                id="f2-max"
                type="number"
                min={2}
                max={10}
                required
                value={form.max_players}
                onChange={(e) => setForm({ ...form, max_players: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
              />
            </div>

            {editingLobby ? (
              <div>
                <label htmlFor="f2-status" className="block text-xs font-semibold text-zinc-700 mb-1">Status</label>
                <select
                  id="f2-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
                >
                  <option value="open">Terbuka</option>
                  <option value="full">Penuh</option>
                  <option value="closed">Ditutup</option>
                </select>
              </div>
            ) : usesRole ? (
              <div>
                <label htmlFor="f2-host-role" className="block text-xs font-semibold text-zinc-700 mb-1">Peran Kamu</label>
                <select
                  id="f2-host-role"
                  value={form.host_role}
                  onChange={(e) => setForm({ ...form, host_role: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm bg-white"
                >
                  {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            ) : null}
          </div>

          <div>
            <label htmlFor="f2-link" className="block text-xs font-semibold text-zinc-700 mb-1">
              Link Voice / Kode Room / Server (Opsional)
            </label>
            <input
              id="f2-link"
              type="text"
              maxLength={240}
              value={form.room_link}
              onChange={(e) => setForm({ ...form, room_link: e.target.value })}
              placeholder="Hanya terlihat oleh anggota yang sudah bergabung"
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="f2-notes" className="block text-xs font-semibold text-zinc-700 mb-1">
              Catatan Singkat (Opsional)
            </label>
            <textarea
              id="f2-notes"
              rows={2}
              maxLength={240}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Misal: Main santai, mic opsional."
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : editingLobby ? 'Simpan Perubahan' : 'Buat Lobby'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
