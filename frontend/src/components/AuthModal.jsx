import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../api';

export function AuthModal({ isOpen, initialMode = 'login', onClose, onSuccess }) {
  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function submitAuth(payload, endpoint) {
    setError('');
    setSubmitting(true);
    try {
      const data = await apiRequest(endpoint, { method: 'POST', body: payload });
      onSuccess(data.token, data.user);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (mode === 'login') {
      submitAuth({ username: username.trim(), password }, '/api/auth/login');
    } else {
      submitAuth(
        { username: username.trim(), password, display_name: displayName.trim() },
        '/api/auth/register'
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-zinc-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <div>
            <h2 id="auth-title" className="text-lg font-extrabold text-zinc-900">
              {mode === 'login' ? 'Masuk ke MABAR.IDX' : 'Buat Akun Baru'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Cukup isi nama panggilan. Game dipilih langsung tiap kali mau mabar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 text-sm font-semibold">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`py-2 rounded-lg transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Daftar Baru
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="text-xs text-amber-900 font-medium">
                Masuk cepat untuk mencoba demo:
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAuth({ username: 'demo', password: 'demo1234' }, '/api/auth/login')}
                  className="px-3 py-2 rounded-lg bg-white border border-amber-300 text-zinc-900 text-xs font-bold hover:bg-amber-100 cursor-pointer"
                >
                  User (demo)
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitAuth({ username: 'admin', password: 'admin1234' }, '/api/auth/login')}
                  className="px-3 py-2 rounded-lg bg-amber-400 border border-amber-500 text-zinc-900 text-xs font-bold hover:bg-amber-500 cursor-pointer"
                >
                  Admin (admin)
                </button>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-username" className="block text-xs font-semibold text-zinc-700 mb-1">Username</label>
            <input
              id="auth-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="misal: bintang_m"
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-zinc-700 mb-1">Password</label>
            <input
              id="auth-password"
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimal 6 karakter' : 'Masukkan password'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-displayname" className="block text-xs font-semibold text-zinc-700 mb-1">Nama Panggilan</label>
              <input
                id="auth-displayname"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama yang terlihat teman timmu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Buat Akun & Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
