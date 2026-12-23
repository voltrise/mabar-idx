import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, MessageSquare, RefreshCw, Send } from 'lucide-react';
import { apiRequest } from '../api';
import { formatTimeShort } from '../helpers';

export function PartyRoomSection({
  lobby,
  user,
  isHost,
  myMembership,
  busy,
  onToggleReady,
  onSaveRoomLink,
}) {
  const [messages, setMessages] = useState([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  const [msgError, setMsgError] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const [editingLink, setEditingLink] = useState(false);
  const [linkDraft, setLinkDraft] = useState(lobby.room_link || '');
  const [copied, setCopied] = useState(false);

  const loadMessages = useCallback(async () => {
    setMsgLoading(true);
    setMsgError('');
    try {
      const data = await apiRequest(`/api/lobbies/${lobby.id}/messages`);
      setMessages(data.messages || []);
    } catch (err) {
      setMsgError(err.message);
    } finally {
      setMsgLoading(false);
    }
  }, [lobby.id]);

  useEffect(() => {
    setEditingLink(false);
    setLinkDraft(lobby.room_link || '');
    setCopied(false);
    setDraftMsg('');
  }, [lobby.id, lobby.room_link]);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 8000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  async function handleSendMessage(e) {
    e.preventDefault();
    const clean = draftMsg.trim();
    if (!clean) return;
    setSendingMsg(true);
    setMsgError('');
    try {
      const data = await apiRequest(`/api/lobbies/${lobby.id}/messages`, {
        method: 'POST',
        body: { message: clean },
      });
      setMessages((prev) => [...prev, data.message]);
      setDraftMsg('');
    } catch (err) {
      setMsgError(err.message);
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(lobby.room_link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function handleSaveLink(e) {
    e.preventDefault();
    await onSaveRoomLink(lobby.id, linkDraft.trim());
    setEditingLink(false);
  }

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-zinc-900">Ruang Kumpul Tim</h3>
          <p className="text-xs text-zinc-600">Koordinasi link voice/server dan ngobrol sebelum mulai main.</p>
        </div>

        {myMembership && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onToggleReady(lobby.id, !myMembership.is_ready)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              myMembership.is_ready
                ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-white border-zinc-300 text-zinc-800 hover:border-emerald-500 hover:text-emerald-700'
            }`}
          >
            {myMembership.is_ready ? '✓ Saya Siap Main' : 'Tandai Siap Main'}
          </button>
        )}
      </div>

      {/* Info Kumpul / Link Voice atau Private Server */}
      <div className="bg-white rounded-xl border border-zinc-200 p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800">
            <Link2 className="w-3.5 h-3.5 text-blue-600" />
            Link Voice / Kode Party / Server
          </span>
          {isHost && !editingLink && (
            <button
              type="button"
              onClick={() => setEditingLink(true)}
              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              {lobby.room_link ? 'Ubah' : 'Tambah Link'}
            </button>
          )}
        </div>

        {editingLink ? (
          <form onSubmit={handleSaveLink} className="flex gap-2">
            <input
              type="text"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              placeholder="Link Discord, kode room, atau link server Roblox..."
              className="flex-1 px-3 py-1.5 rounded-lg border border-zinc-300 text-xs"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer">
              Simpan
            </button>
            <button type="button" onClick={() => setEditingLink(false)} className="px-2.5 py-1.5 rounded-lg border border-zinc-300 text-xs cursor-pointer">
              Batal
            </button>
          </form>
        ) : lobby.room_link ? (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-50 border border-zinc-200">
            <span className="text-xs font-medium text-zinc-900 break-all">{lobby.room_link}</span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            {isHost
              ? 'Belum ada link kumpul. Tambahkan link Discord atau kode room agar anggota gampang masuk.'
              : 'Pembuat lobby belum menaruh link kumpul. Tanyakan lewat obrolan di bawah.'}
          </p>
        )}
      </div>

      {/* Obrolan Singkat Tim */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-100 bg-zinc-50">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800">
            <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
            Obrolan Tim ({messages.length})
          </span>
          <button
            type="button"
            onClick={loadMessages}
            aria-label="Segarkan obrolan"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${msgLoading ? 'animate-spin' : ''}`} />
            Segarkan
          </button>
        </div>

        <div className="max-h-44 overflow-y-auto p-3 space-y-2.5">
          {msgError && <p className="text-xs text-rose-600">{msgError}</p>}
          {!msgLoading && messages.length === 0 && (
            <p className="text-xs text-zinc-400 text-center py-4">
              Belum ada pesan. Sapa teman satu timmu dulu!
            </p>
          )}
          {messages.map((msg) => {
            const mine = user && msg.user_id === user.id;
            return (
              <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <span className="text-[10.5px] text-zinc-500 mb-0.5 px-1">
                  {mine ? 'Kamu' : msg.user?.display_name || `Pemain #${msg.user_id}`} · {formatTimeShort(msg.created_at)}
                </span>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                    mine ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-zinc-100 text-zinc-800 rounded-bl-sm'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleSendMessage} className="flex items-center gap-2 p-2.5 border-t border-zinc-100">
          <input
            type="text"
            value={draftMsg}
            onChange={(e) => setDraftMsg(e.target.value)}
            placeholder="Tulis pesan singkat untuk tim..."
            maxLength={300}
            className="flex-1 px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:bg-white focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={sendingMsg || !draftMsg.trim()}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Kirim
          </button>
        </form>
      </div>
    </div>
  );
}
