# MABAR.IDX

Aplikasi web pencarian teman mabar kampus (Looking-for-Group / LFG) dengan **Adaptive Simple Additive Weighting (SAW)**, **Ruang Kumpul Tim**, dan **Role-Based Access Control (User vs Admin)**.

Stack teknologi (sesuai ketentuan tugas besar individu):
- **Frontend**: React 19 + Vite + Tailwind CSS v4
- **Backend API**: Node.js + Express 5
- **Cloud Database**: Supabase PostgreSQL (6 tabel bersih)

---

## 1. Struktur Proyek Final

```text
Program/
├── DESIGN.md                  # Panduan tampilan light mode ramah pengguna
├── README.md                  # Dokumentasi lengkap, setup, deploy, dan cheatsheet dosen
├── render.yaml                # Konfigurasi deploy Backend API ke Render
├── database/
│   ├── schema.sql             # Struktur 6 tabel PostgreSQL + RLS + GRANT service_role
│   └── seed.sql               # Data contoh fiktif (4 game, 11 akun termasuk admin, 10 lobby)
├── backend/
│   ├── .env.example           # Template environment variable backend
│   ├── package.json
│   └── src/
│       ├── constants.js       # Skala level (1-5), slot jadwal, bobot default SAW
│       ├── auth.js            # Hash password (scrypt), token sesi HMAC, requireAdmin
│       ├── saw.js             # Mesin Adaptive SAW (otomatis abaikan rank/role utk Roblox)
│       ├── db.js              # Koneksi & seluruh query CRUD Supabase PostgreSQL Cloud
│       ├── seedData.js        # Data uji khusus unit test verifySaw.js
│       ├── server.js          # Seluruh endpoint REST API Express
│       └── verifySaw.js       # Uji otomatis logika Adaptive SAW
└── frontend/
    ├── .env.example           # Template environment variable frontend
    ├── vercel.json            # Konfigurasi routing SPA untuk Vercel
    ├── package.json
    ├── vite.config.js         # Port dev 5173 + proxy /api -> http://localhost:4000
    ├── public/images/         # 4 ilustrasi arena game (VAL, MLBB, DOTA2, RBLX)
    └── src/
        ├── api.js
        ├── helpers.js
        ├── index.css
        ├── App.jsx
        └── components/
            ├── AuthModal.jsx
            ├── ExploreView.jsx
            ├── LobbyDetailModal.jsx
            ├── LobbyFormModal.jsx
            ├── MyLobbiesView.jsx
            ├── PartyRoomSection.jsx
            └── RecommendationSettingsView.jsx
```

---

## 2. Arsitektur & Alur Data

```text
[ React (Vite) - frontend ]
          |
          |  REST JSON (fetch + Authorization: Bearer <token>)
          v
[ Node.js Express API - backend ]  --->  backend/src/saw.js (Adaptive SAW)
          |
          |  @supabase/supabase-js (service_role / sb_secret_*, hanya di server)
          v
[ Supabase PostgreSQL Cloud - 6 Tabel ]
  games | saw_weights | users | lobbies | lobby_members | lobby_messages
```

### Peran & Hak Akses
- **Tamu / User Biasa (`role = 'user'`)**: hanya melihat 2 tab utama (**`Cari Mabar`** dan **`Lobby Saya`**). Bebas memilih game & jam main secara cepat tiap kali mencari teman mabar, bergabung ke lobby, menandai status siap main, melihat link voice/server khusus anggota, dan mengirim obrolan tim.
- **Admin (`role = 'admin'`)**: mendapatkan tab ke-3 (**`Atur Rekomendasi`**) untuk mensimulasikan dan menyimpan bobot global SAW di tabel `saw_weights` (dilindungi middleware `requireAdmin` di API; tamu mendapat `401`, user biasa mendapat `403`).

### Akun Demo dari `database/seed.sql`
| Peran | Username | Password |
|-------|----------|----------|
| User biasa | `demo` | `demo1234` |
| Admin sistem | `admin` | `admin1234` |
| Pemain fiktif lain | `naufal_k`, `alya_p`, dst. | `mabar1234` |

---

## 3. Metode Adaptive SAW (Bahan Bab Metodologi Jurnal SINTA 4)

Setiap game di tabel `games` memiliki kolom boolean `uses_rank` dan `uses_role`:
- **Valorant, Mobile Legends, Dota 2**: `uses_rank = TRUE`, `uses_role = TRUE` (4 kriteria aktif: `C1 Game`, `C2 Level`, `C3 Peran`, `C4 Jadwal`).
- **Roblox**: `uses_rank = FALSE`, `uses_role = FALSE` (hanya 2 kriteria aktif: `C1 Game`, `C4 Jadwal`).

Ketika kriteria tertentu tidak berlaku pada suatu game, nilainya ditandai `N/A` dan bobot kriteria aktif **dinormalisasi ulang otomatis**:
$$\hat{w}_{ij} = \frac{w_j}{\sum_{m \in A_i} w_m}, \qquad r_{ij} = \frac{x_{ij}}{\max_k(x_{kj})}, \qquad V_i = \sum_{j \in A_i} \hat{w}_{ij} \cdot r_{ij}$$

Dengan cara ini, lobby game kasual seperti **Roblox** tetap bisa mencapai skor penuh **`1.0000` (`100%`)** tanpa terhukum oleh kriteria level/peran yang memang tidak relevan.

---

## 4. Menjalankan di Lokal

### Prasyarat Database (Supabase Cloud)
1. Buat project gratis di [supabase.com](https://supabase.com).
2. Jalankan [database/schema.sql](database/schema.sql) lalu [database/seed.sql](database/seed.sql) di **SQL Editor**.
3. Pastikan file `backend/.env` berisi `DATA_MODE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, dan `CORS_ORIGIN=http://localhost:5173`.

### Menjalankan Backend & Frontend
Terminal 1 (Backend API):
```powershell
cd backend
npm install
npm start
```
Terminal 2 (Frontend React):
```powershell
cd frontend
npm install
npm run dev
```
Buka `http://localhost:5173` di browser. Cek `http://localhost:4000/api/health` untuk memastikan `source_label` bernilai `"SUPABASE_CLOUD"`.

### Menjalankan Uji Otomatis SAW
```powershell
cd backend
npm run test:saw
```

---

## 5. Daftar Endpoint API Utama

| Method | Endpoint | Akses | Fungsi |
|--------|----------|-------|--------|
| `GET` | `/api/health` | Publik | Status server, sumber DB, dan jumlah baris 6 tabel |
| `GET` | `/api/meta` | Publik | Daftar game, level, slot jadwal, dan bobot SAW |
| `POST` | `/api/auth/register` | Publik | Daftar akun baru (selalu `role = 'user'`) |
| `POST` | `/api/auth/login` | Publik | Masuk akun & terima token sesi HMAC |
| `GET` | `/api/auth/me` | Login | Info akun sedang login |
| `GET` | `/api/lobbies` | Publik/Login | Daftar lobby terurut Adaptive SAW + filter cepat |
| `POST` | `/api/lobbies` | Login | Buat lobby baru (otomatis abaikan rank/role jika game non-rank/role) |
| `PUT` | `/api/lobbies/:id` | Pembuat | Edit lobby / ubah status `open`, `full`, `closed` |
| `PUT` | `/api/lobbies/:id/room-link` | Pembuat | Simpan link Discord / kode room / private server |
| `DELETE` | `/api/lobbies/:id` | Pembuat | Hapus lobby |
| `POST` | `/api/lobbies/:id/join` | Login | Gabung lobby (otomatis set `full` bila penuh) |
| `POST` | `/api/lobbies/:id/leave` | Anggota | Keluar lobby (otomatis set `open` kembali bila tadinya `full`) |
| `POST` | `/api/lobbies/:id/ready` | Anggota | Toggle status siap main (`is_ready`) |
| `GET/POST` | `/api/lobbies/:id/messages` | Anggota/Pembuat | Baca & kirim obrolan ruang kumpul tim |
| `POST` | `/api/saw/simulate` | **Admin** | Simulasi perubahan bobot & matriks `X`, `R`, `V` |
| `PUT` | `/api/saw/weights` | **Admin** | Simpan bobot global baru ke tabel `saw_weights` |

---

## 6. Cheatsheet Test Case Dosen

| Permintaan Dosen | Tempat Mengubah |
|------------------|-----------------|
| Tambah game kasual baru (mis. `Minecraft`) | Supabase Table Editor -> tabel `games` -> Insert row dengan `uses_rank = false`, `uses_role = false`. Form & pencarian otomatis menyesuaikan! |
| Ubah daftar peran sebuah game | Supabase Table Editor -> tabel `games` -> ubah `roles_csv` (dipisah koma). |
| Ubah bobot default SAW | Login sebagai **`admin`** -> tab **`Atur Rekomendasi`**, atau edit langsung tabel `saw_weights` di Supabase. |
| Jadikan user lain sebagai admin | Supabase Table Editor -> tabel `users` -> ubah kolom `role` dari `user` ke `admin`. |
| Ubah rumus perhitungan nilai `x_ij` | File `backend/src/saw.js` (`scoreGame`, `scoreRank`, `scoreRole`, `scoreSchedule`). |
| Reset seluruh database ke kondisi awal | Jalankan ulang `database/seed.sql` di Supabase SQL Editor. |

---

## 7. Deploy Online (Render + Vercel)

- **Backend (Render)**: gunakan [render.yaml](render.yaml) (Root Directory `backend`, Build `npm install`, Start `npm start`), isi env `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SESSION_SECRET`, dan `CORS_ORIGIN` (domain Vercel).
- **Frontend (Vercel)**: import repo dengan Root Directory `frontend`, isi env `VITE_API_URL` dengan URL backend Render (tanpa `/` di akhir).

---

## 8. Catatan Etika Jurnal SINTA 4

Data pemain, lobby, dan pesan awal pada `database/seed.sql` adalah **data sintetis/fiktif** untuk pengujian fungsional dan simulasi algoritma Adaptive SAW. Untuk pengajuan jurnal SINTA 4, jelaskan penggunaan dataset sintetis secara transparan pada simulasi algoritma, dan gunakan respons pengguna asli bila menyertakan evaluasi kuesioner *usability* (misalnya **SUS**).
