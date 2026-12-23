import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, RotateCcw, Save } from 'lucide-react';
import { apiRequest } from '../api';
import { getScheduleName, getTierName } from '../helpers';

const ITEMS = [
  { key: 'game', label: 'Game yang sama', desc: 'Utamakan lobby yang memainkan game favoritmu.' },
  { key: 'rank', label: 'Level main seimbang', desc: 'Cari teman yang tingkat keahliannya dekat.' },
  { key: 'role', label: 'Peran yang cocok', desc: 'Sesuaikan dengan peran yang biasa kamu mainkan.' },
  { key: 'schedule', label: 'Jam main yang sama', desc: 'Pilih lobby yang jadwal mainnya pas buatmu.' },
];

export function RecommendationSettingsView({ meta, user, dbWeights, guestProfile, onWeightsSaved, onOpenAuth }) {
  const [draft, setDraft] = useState(() =>
    ITEMS.map((item) => {
      const found = dbWeights.find((w) => w.criterion_key === item.key);
      return { criterion_key: item.key, weight_value: found ? Number(found.weight_value) : 0.25 };
    })
  );
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showAcademicTables, setShowAcademicTables] = useState(false);

  const profile = guestProfile || user;

  useEffect(() => {
    setDraft(
      ITEMS.map((item) => {
        const found = dbWeights.find((w) => w.criterion_key === item.key);
        return { criterion_key: item.key, weight_value: found ? Number(found.weight_value) : 0.25 };
      })
    );
  }, [dbWeights]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setError('');
      try {
        const data = await apiRequest('/api/saw/simulate', {
          method: 'POST',
          body: { weights: draft, profile },
        });
        if (!cancelled) setResult(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [draft, profile]);

  const totalRaw = draft.reduce((sum, item) => sum + (Number(item.weight_value) || 0), 0);

  function setWeight(key, val) {
    const num = Math.max(0, Math.min(1, Number(val) || 0));
    setDraft((prev) =>
      prev.map((item) => (item.criterion_key === key ? { ...item, weight_value: Math.round(num * 100) / 100 } : item))
    );
  }

  function reset() {
    setDraft(meta.default_weights.map((item) => ({ criterion_key: item.criterion_key, weight_value: Number(item.weight_value) })));
  }

  async function save() {
    if (!user) {
      onOpenAuth('login');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = await apiRequest('/api/saw/weights', { method: 'PUT', body: { weights: draft } });
      onWeightsSaved(data.weights);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900">
          Atur Prioritas Rekomendasi
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-1">
          Geser slider di bawah untuk menentukan apa yang paling penting saat mencari teman mabar. Urutan lobby di sebelah kanan langsung berubah.
        </p>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kiri: 4 Slider Ramah */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-zinc-200 shadow-sm p-5 space-y-5">
          <div className="space-y-4">
            {ITEMS.map((item) => {
              const rawVal = draft.find((w) => w.criterion_key === item.key)?.weight_value ?? 0;
              const norm = result?.simulated?.weights?.normalized?.[item.key] ?? 0;
              const pct = Math.round(norm * 100);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`s2-${item.key}`} className="text-sm font-bold text-zinc-900">
                      {item.label}
                    </label>
                    <span className="text-sm font-extrabold text-blue-600 tabular-nums">{pct}%</span>
                  </div>
                  <p className="text-xs text-zinc-500">{item.desc}</p>
                  <input
                    id={`s2-${item.key}`}
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={rawVal}
                    onChange={(e) => setWeight(item.key, e.target.value)}
                    className="soft-range mt-1"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-zinc-100">
            <button
              type="button"
              disabled={saving || totalRaw <= 0}
              onClick={save}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Menyimpan...' : user ? 'Terapkan ke Daftar Mabar' : 'Masuk untuk Menyimpan'}
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-zinc-300 bg-white text-zinc-700 text-sm font-semibold hover:bg-zinc-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
          <p className="text-[11.5px] text-zinc-500">
            Persentase selalu otomatis diseimbangkan menjadi total 100% agar mudah dibandingkan.
          </p>
        </div>

        {/* Kanan: Pratinjau Ranking Berbentuk Bar Horizontal Sederhana */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-zinc-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-zinc-900">
              Hasil Urutan Langsung
            </h2>
            <span className="text-xs text-zinc-500">
              Dibandingkan dengan urutan yang tersimpan sekarang
            </span>
          </div>

          {result && (
            <div className="space-y-3">
              {result.simulated.rows.map((row) => (
                <div key={row.lobby_id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 text-center text-xs font-extrabold text-zinc-400 tabular-nums shrink-0">
                        #{row.rank_position}
                      </span>
                      <span className="font-semibold text-zinc-900 truncate">{row.lobby_title}</span>
                      <span className="hidden sm:inline text-xs text-zinc-400 shrink-0">
                        ({row.game_code})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {row.rank_delta > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          <ArrowUp className="w-3 h-3" />
                          {row.rank_delta}
                        </span>
                      )}
                      {row.rank_delta < 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                          <ArrowDown className="w-3 h-3" />
                          {Math.abs(row.rank_delta)}
                        </span>
                      )}
                      <span className="text-xs font-bold text-zinc-900 w-10 text-right tabular-nums">
                        {Math.round(row.match_percent)}%
                      </span>
                    </div>
                  </div>
                  <div className="pl-8">
                    <div className="h-2.5 rounded-full bg-zinc-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          row.rank_position === 1 ? 'bg-amber-400' : row.rank_delta > 0 ? 'bg-emerald-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.max(4, Math.round(row.match_percent))}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Accordion Opsional: Tabel Matematis SAW untuk Dosen / Jurnal SINTA 4 */}
      <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAcademicTables((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 cursor-pointer"
        >
          <div>
            <div className="text-sm font-bold text-zinc-900">
              Tampilkan Tabel Hitungan SAW (Untuk Dosen &amp; Laporan Jurnal)
            </div>
            <div className="text-xs text-zinc-500">
              Berisi Matriks Keputusan (X), Matriks Normalisasi (R), dan Skor Akhir (V).
            </div>
          </div>
          {showAcademicTables ? <ChevronUp className="w-5 h-5 text-zinc-500" /> : <ChevronDown className="w-5 h-5 text-zinc-500" />}
        </button>

        {showAcademicTables && result && (
          <div className="p-5 pt-2 border-t border-zinc-100 space-y-5">
            <div className="overflow-x-auto rounded-xl border border-zinc-200">
              <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-700">
                    <th className="py-2.5 px-3 font-bold">Kode</th>
                    <th className="py-2.5 px-2 font-bold">Game / Level / Peran / Jadwal</th>
                    <th className="py-2.5 px-2 font-bold text-right">C1 (X/R)</th>
                    <th className="py-2.5 px-2 font-bold text-right">C2 (X/R)</th>
                    <th className="py-2.5 px-2 font-bold text-right">C3 (X/R)</th>
                    <th className="py-2.5 px-2 font-bold text-right">C4 (X/R)</th>
                    <th className="py-2.5 px-3 font-bold text-right">Nilai Akhir (V)</th>
                  </tr>
                </thead>
                <tbody>
                  {result.simulated.rows.map((row) => (
                    <tr key={row.lobby_id} className="border-b border-zinc-100 last:border-b-0">
                      <td className="py-2 px-3 font-bold text-zinc-900">{row.lobby_code}</td>
                      <td className="py-2 px-2 text-zinc-600">
                        {row.game_code} · {typeof row.x.rank === 'number' ? getTierName(row.target_rank_tier) : 'Tanpa level'} · {typeof row.x.role === 'number' ? row.needed_role : 'Tanpa peran'} · {getScheduleName(row.schedule_slot)}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                        {typeof row.x.game === 'number' ? row.x.game.toFixed(2) : 'N/A'} / {typeof row.r.game === 'number' ? row.r.game.toFixed(2) : 'N/A'}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                        {typeof row.x.rank === 'number' ? row.x.rank.toFixed(2) : 'N/A'} / {typeof row.r.rank === 'number' ? row.r.rank.toFixed(2) : 'N/A'}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                        {typeof row.x.role === 'number' ? row.x.role.toFixed(2) : 'N/A'} / {typeof row.r.role === 'number' ? row.r.role.toFixed(2) : 'N/A'}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-zinc-600">
                        {typeof row.x.schedule === 'number' ? row.x.schedule.toFixed(2) : 'N/A'} / {typeof row.r.schedule === 'number' ? row.r.schedule.toFixed(2) : 'N/A'}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-bold text-blue-700">
                        {row.score.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
