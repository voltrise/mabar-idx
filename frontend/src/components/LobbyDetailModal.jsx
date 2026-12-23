import { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Gamepad2,
  Link2,
  LogOut,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  describeMatch,
  gameUsesRank,
  gameUsesRole,
  getAvatarTone,
  getGameImage,
  getInitials,
  getMatchTone,
  getRolesForGame,
  getScheduleName,
  getTierName,
} from '../helpers';
import { PartyRoomSection } from './PartyRoomSection';

export function LobbyDetailModal({
  lobby,
  meta,
  user,
  effectiveProfile,
  weights,
  busy,
  onClose,
  onJoin,
  onLeave,
  onToggleReady,
  onSaveRoomLink,
  onOpenAuth,
  onManage,
}) {
  const [joinRole, setJoinRole] = useState('');
  const [showSawDetail, setShowSawDetail] = useState(false);

  useEffect(() => {
    setJoinRole('');
    setShowSawDetail(false);
  }, [lobby?.id]);

  useEffect(() => {
    if (!lobby) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lobby, onClose]);

  if (!lobby) return null;

  const isHost = Boolean(user && lobby.host_id === user.id);
  const myMembership = user ? lobby.members.find((m) => m.user_id === user.id) : null;
  const isMember = Boolean(myMembership);
  const inRoom = isHost || isMember;

  const img = getGameImage(lobby.game?.code);
  const pct = lobby.saw?.match_percent ?? 0;
  const usesRank = gameUsesRank(lobby.game);
  const usesRole = gameUsesRole(lobby.game);
  const roles = usesRole ? getRolesForGame(meta.games, lobby.game_id) : ['Bebas'];
  const chosenRole = usesRole
    ? roles.includes(joinRole)
      ? joinRole
      : roles.includes(effectiveProfile.preferred_role)
        ? effectiveProfile.preferred_role
        : roles[0] || 'Flex'
    : 'Bebas';
  const remaining = Math.max(0, lobby.max_players - lobby.member_count);
  const effW = lobby.saw?.effective_weights || weights?.normalized || { game: 0.35, rank: 0.25, role: 0.2, schedule: 0.2 };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lobby-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-zinc-200">
        {/* 1. Banner Game */}
        <div className="relative h-40 bg-zinc-100 overflow-hidden">
          {img ? (
            <img src={img} alt={`Arena ${lobby.game?.name}`} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-blue-600 text-white text-3xl font-extrabold">
              {lobby.game?.code}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/75 via-zinc-900/20 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail lobby"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-zinc-800 flex items-center justify-center shadow hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className={`text-xs font-bold px-3 py-1 rounded-full shadow-sm ${getMatchTone(pct)}`}>
              {Math.round(pct)}% Cocok
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/95 text-zinc-800">
              {lobby.status === 'open' ? 'Masih Terbuka' : lobby.status === 'full' ? 'Sudah Penuh' : 'Ditutup'}
            </span>
          </div>

          <div className="absolute bottom-3 left-4 right-4 text-white">
            <div className="text-xs font-medium text-white/85">
              {lobby.game?.name} · {lobby.code}
            </div>
            <h2 id="lobby-detail-title" className="text-xl font-extrabold leading-tight mt-0.5">
              {lobby.title}
            </h2>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* 2. Ringkasan Kecocokan & Atribut Game */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-blue-50 text-blue-900 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
            <p className="leading-snug">{describeMatch(lobby)}</p>
          </div>

          <div className={`grid gap-2.5 text-center ${usesRank && usesRole ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
              <CalendarClock className="w-4 h-4 mx-auto text-emerald-600 mb-1" />
              <div className="text-[11px] text-zinc-500">Jam Main</div>
              <div className="text-sm font-bold text-zinc-900 mt-0.5">{getScheduleName(lobby.schedule_slot)}</div>
            </div>
            {usesRole && (
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                <Gamepad2 className="w-4 h-4 mx-auto text-blue-600 mb-1" />
                <div className="text-[11px] text-zinc-500">Peran Dicari</div>
                <div className="text-sm font-bold text-zinc-900 mt-0.5">{lobby.needed_role}</div>
              </div>
            )}
            {usesRank && (
              <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                <Shield className="w-4 h-4 mx-auto text-amber-500 mb-1" />
                <div className="text-[11px] text-zinc-500">Level Main</div>
                <div className="text-sm font-bold text-zinc-900 mt-0.5">{getTierName(lobby.target_rank_tier)}</div>
              </div>
            )}
            {!usesRank && !usesRole && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                <Users className="w-4 h-4 mx-auto text-amber-600 mb-1" />
                <div className="text-[11px] text-amber-800">Tipe Sesi</div>
                <div className="text-sm font-bold text-amber-900 mt-0.5">Santai / Bebas</div>
              </div>
            )}
          </div>

          {lobby.notes && (
            <div className="text-sm text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-xl p-3.5">
              <span className="font-semibold text-zinc-900">Catatan pembuat: </span>
              {lobby.notes}
            </div>
          )}

          {/* 3. Daftar Anggota Tim */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h3 className="text-sm font-bold text-zinc-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-zinc-500" />
                Anggota Tim ({lobby.member_count}/{lobby.max_players})
              </h3>
              <span className="text-xs font-semibold text-emerald-700">
                {lobby.ready_count} dari {lobby.member_count} siap main
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {lobby.members.map((member, idx) => {
                const isLobbyHost = member.user_id === lobby.host_id;
                return (
                  <div
                    key={member.id}
                    className={`flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-full border bg-white ${
                      member.is_ready ? 'border-emerald-300' : 'border-zinc-200'
                    }`}
                  >
                    <span className={`relative w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${getAvatarTone(idx)}`}>
                      {getInitials(member.user?.display_name)}
                      <span
                        title={member.is_ready ? 'Siap main' : 'Belum siap'}
                        className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                          member.is_ready ? 'bg-emerald-500' : 'bg-zinc-300'
                        }`}
                      />
                    </span>
                    <div className="leading-tight">
                      <div className="text-xs font-semibold text-zinc-900 flex items-center gap-1">
                        {member.user?.display_name || `Pemain #${member.user_id}`}
                        {isLobbyHost && <Crown className="w-3 h-3 text-amber-500" aria-label="Pembuat lobby" />}
                      </div>
                      <div className="text-[10.5px] text-zinc-500">
                        {usesRole ? `${member.role_taken} · ` : ''}
                        {member.is_ready ? 'Siap' : 'Menunggu'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. Ruang Kumpul Tim (Hanya terbuka untuk pembuat & anggota) */}
          {inRoom ? (
            <PartyRoomSection
              lobby={lobby}
              user={user}
              isHost={isHost}
              myMembership={myMembership}
              busy={busy}
              onToggleReady={onToggleReady}
              onSaveRoomLink={onSaveRoomLink}
            />
          ) : (
            lobby.has_room_link && (
              <div className="p-3 rounded-xl bg-zinc-50 border border-dashed border-zinc-300 text-xs text-zinc-600 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-zinc-400 shrink-0" />
                Link voice / kode room tersedia dan akan terbuka otomatis setelah kamu bergabung.
              </div>
            )
          )}

          {/* 5. Tombol Aksi Utama */}
          <div className="pt-2 border-t border-zinc-200 flex flex-wrap gap-2.5">
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth('login');
                }}
                className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Masuk untuk Gabung &amp; Buka Ruang Tim
              </button>
            ) : isHost ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onManage();
                }}
                className="w-full py-3 rounded-xl bg-zinc-900 text-white text-sm font-bold hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Atur Lobby Ini di Lobby Saya
              </button>
            ) : isMember ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => onLeave(lobby.id)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {busy ? 'Memproses...' : 'Keluar dari Lobby'}
              </button>
            ) : (
              <>
                {usesRole && (
                  <select
                    aria-label="Pilih peran saat bergabung"
                    value={chosenRole}
                    onChange={(e) => setJoinRole(e.target.value)}
                    className="sm:w-44 px-3 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm font-medium text-zinc-900"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        Peran: {r}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={busy || lobby.status !== 'open' || remaining <= 0}
                  onClick={() => onJoin(lobby.id, chosenRole)}
                  className="flex-1 py-3 px-5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:bg-zinc-200 disabled:text-zinc-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {lobby.status === 'closed'
                    ? 'Lobby Sudah Ditutup'
                    : remaining <= 0 || lobby.status === 'full'
                      ? 'Slot Sudah Penuh'
                      : busy
                        ? 'Menyimpan...'
                        : usesRole
                          ? `Gabung sebagai ${chosenRole}`
                          : 'Gabung ke Lobby Ini'}
                </button>
              </>
            )}
          </div>

          {/* 6. Rincian Perhitungan SAW (Opsional) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowSawDetail((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-800 cursor-pointer"
            >
              {showSawDetail ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showSawDetail ? 'Sembunyikan rincian hitungan SAW' : 'Lihat rincian hitungan skor (SAW Adaptif)'}
            </button>

            {showSawDetail && (
              <div className="mt-2.5 overflow-x-auto rounded-xl border border-zinc-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 text-zinc-600 border-b border-zinc-200">
                      <th className="py-2 px-3 font-semibold">Kriteria</th>
                      <th className="py-2 px-2 font-semibold text-right">Nilai (X)</th>
                      <th className="py-2 px-2 font-semibold text-right">Normalisasi (R)</th>
                      <th className="py-2 px-2 font-semibold text-right">Bobot Aktif</th>
                      <th className="py-2 px-3 font-semibold text-right">Kontribusi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { label: 'Game', key: 'game' },
                      { label: 'Level', key: 'rank' },
                      { label: 'Peran', key: 'role' },
                      { label: 'Jadwal', key: 'schedule' },
                    ].map((item) => {
                      const active = lobby.saw?.active_criteria?.[item.key];
                      const xVal = lobby.saw?.x?.[item.key];
                      const rVal = lobby.saw?.r?.[item.key];
                      return (
                        <tr key={item.key} className="border-b border-zinc-100 last:border-b-0">
                          <td className="py-2 px-3 font-medium text-zinc-800">{item.label}</td>
                          <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                            {typeof xVal === 'number' ? xVal.toFixed(2) : 'N/A'}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                            {typeof rVal === 'number' ? rVal.toFixed(4) : 'N/A'}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                            {active ? (effW[item.key] ?? 0).toFixed(2) : '-'}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums font-bold text-blue-700">
                            {active ? (lobby.saw?.contributions?.[item.key] ?? 0).toFixed(4) : 'Diabaikan'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
