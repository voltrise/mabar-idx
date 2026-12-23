-- =====================================================================
-- MABAR.IDX - Seed Data Sintetis / Fiktif (Supabase PostgreSQL)
-- PERHATIAN: File ini berisi DATASET CONTOH FIKTIF untuk demo & uji API.
-- Menjalankan file ini akan mereset seluruh isi 6 tabel ke kondisi awal.
-- Akun user demo : username = demo  | password = demo1234
-- Akun admin     : username = admin | password = admin1234
-- Akun pemain fiktif lain: password = mabar1234
-- =====================================================================

BEGIN;

TRUNCATE TABLE lobby_messages, lobby_members, lobbies, users, saw_weights, games RESTART IDENTITY CASCADE;

-- 1. Daftar Game Default (Roblox diset uses_rank = FALSE & uses_role = FALSE)
INSERT INTO games (code, name, genre, roles_csv, max_party_default, uses_rank, uses_role, is_active) VALUES
    ('VAL',   'Valorant',       'Tactical FPS',  'Duelist,Initiator,Controller,Sentinel,Flex', 5, TRUE,  TRUE,  TRUE),
    ('MLBB',  'Mobile Legends', 'MOBA',          'Goldlane,ExpLane,Midlane,Jungler,Roamer,Flex', 5, TRUE, TRUE, TRUE),
    ('DOTA2', 'Dota 2',         'MOBA',          'Carry,Mid,Offlane,Support,HardSupport,Flex', 5, TRUE,  TRUE,  TRUE),
    ('RBLX',  'Roblox',         'Sandbox/Co-op', 'Bebas', 4, FALSE, FALSE, TRUE);

-- 2. Bobot Awal SAW (total = 1.0000; dinormalisasi otomatis per game jika kriteria tertentu tidak aktif)
INSERT INTO saw_weights (criterion_code, criterion_key, label, weight_value, description) VALUES
    ('C1', 'game',     'Kesesuaian Game',   0.3500, 'Bernilai 1.00 jika game lobby sama dengan pilihan pencari, 0.10 jika berbeda.'),
    ('C2', 'rank',     'Kedekatan Level',   0.2500, 'Hanya dihitung untuk game dengan uses_rank = TRUE.'),
    ('C3', 'role',     'Kecocokan Peran',   0.2000, 'Hanya dihitung untuk game dengan uses_role = TRUE.'),
    ('C4', 'schedule', 'Kesesuaian Jadwal', 0.2000, 'Jarak melingkar 5 slot waktu (pagi s.d. dini_hari): 1.00 tepat, 0.60 berdekatan, 0.20 jauh.');

-- 3. 10 Akun Pemain Fiktif + 1 Akun Admin (Password hash dibuat dengan Node.js crypto.scryptSync)
INSERT INTO users (username, password_hash, display_name, role, preferred_game_id, rank_tier, preferred_role, schedule_slot) VALUES
    ('demo',     'scrypt:a1b2c3d4e5f60718:f308d20b86554ddebf3148c17f8960e6e76d1c1742eaa3b526f8ffa06a261f81', 'Arka Pratama (Demo)', 'user',  1, 3, 'Controller', 'malam'),
    ('naufal_k', 'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Naufal Kurnia',       'user',  1, 3, 'Duelist',    'malam'),
    ('alya_p',   'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Alya Putri',          'user',  2, 4, 'Midlane',    'malam'),
    ('dimas_r',  'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Dimas Ramadhan',      'user',  2, 3, 'Jungler',    'sore'),
    ('bintang',  'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Bintang Mahendra',    'user',  1, 4, 'Sentinel',   'dini_hari'),
    ('farhan_d', 'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Farhan Dwi',          'user',  3, 3, 'Support',    'malam'),
    ('salsa_n',  'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Salsa Nabila',        'user',  2, 2, 'Roamer',     'siang'),
    ('keisha_m', 'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Keisha Maharani',     'user',  4, 1, 'Bebas',      'sore'),
    ('rafi_s',   'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Rafi Saputra',        'user',  3, 5, 'Carry',      'dini_hari'),
    ('tara_w',   'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a', 'Tara Wijaya',         'user',  4, 1, 'Bebas',      'pagi'),
    ('admin',    'scrypt:c9e8d7f6a5b40123:db7cc50e25fe4d4843736079e17f980ce650f2c38a131f889fa48266a77e1453', 'Admin Sistem',        'admin', 1, 3, 'Flex',       'malam');

-- 4. 10 Lobby Mabar Fiktif (termasuk room_link contoh yang hanya tampil setelah bergabung)
INSERT INTO lobbies (code, title, game_id, host_id, target_rank_tier, needed_role, schedule_slot, max_players, status, notes, room_link) VALUES
    ('LBY-001', 'Ranked Malam Santai Asc/Plat',   1, 1,  3, 'Initiator',  'malam',     5, 'open',   'Fokus komunikasi singkat via Discord kampus, hindari toxic.', 'https://discord.gg/contoh-mabar-val1'),
    ('LBY-002', 'Push 5-Stack Valorant Weekend',  1, 2,  3, 'Controller', 'malam',     5, 'open',   'Butuh smoke rapi untuk map Ascent dan Bind.',                 'https://discord.gg/contoh-mabar-val2'),
    ('LBY-003', 'Scrim Tengah Malam Kompetitif',  1, 5,  4, 'Flex',       'dini_hari', 5, 'open',   'Warmup deathmatch 10 menit sebelum queue.',                   'https://discord.gg/contoh-scrim-val3'),
    ('LBY-004', 'Classic & Ranked MLBB Full',     2, 3,  4, 'Roamer',     'malam',     5, 'full',   'Slot sudah penuh, bisa jadi cadangan minggu depan.',          'Kode Room MLBB: 882104'),
    ('LBY-005', 'Mabar Sore Lepas Kuliah',        2, 4,  3, 'Midlane',    'sore',      5, 'open',   'Santai 2-3 match sebelum maghrib.',                           'Kode Room MLBB: 441920'),
    ('LBY-006', 'Trio MLBB Pemula Ramah',         2, 7,  2, 'Flex',       'siang',     3, 'open',   'Cocok untuk mahasiswa yang baru belajar rotasi lane.',        'Kode Room MLBB: 775102'),
    ('LBY-007', 'Dota 2 Turbo & All Pick',        3, 6,  3, 'Support',    'malam',     5, 'open',   'Bisa ajarin dasar ward dan pull camp.',                       'https://discord.gg/contoh-dota-7'),
    ('LBY-008', 'Dota 2 Party Ranked Dini Hari',  3, 9,  5, 'Offlane',    'dini_hari', 5, 'open',   'Prioritas pemain tier 4-5 dengan mic aktif.',                 'ID Party Steam: 10948271'),
    ('LBY-009', 'Roblox Co-op Horror & Obby',     4, 8,  1, 'Bebas',      'sore',      4, 'open',   'Cocok buat rehat habis praktikum. Semua bebas ikut!',         'https://www.roblox.com/share?code=contoh-lobby-9'),
    ('LBY-010', 'Roblox Hangout & Mini Games',    4, 10, 1, 'Bebas',      'pagi',      4, 'closed', 'Sesi sudah selesai minggu ini.',                              '');

-- 5. Anggota Lobby (host tercatat sebagai anggota pertama)
INSERT INTO lobby_members (lobby_id, user_id, role_taken, is_ready) VALUES
    (1, 1, 'Controller', TRUE),  (1, 2, 'Duelist', TRUE),    (1, 5, 'Sentinel', FALSE),
    (2, 2, 'Duelist', TRUE),     (2, 6, 'Initiator', FALSE),
    (3, 5, 'Sentinel', TRUE),    (3, 2, 'Duelist', TRUE),    (3, 9, 'Flex', FALSE),
    (4, 3, 'Midlane', TRUE),     (4, 4, 'Jungler', TRUE),    (4, 7, 'Roamer', TRUE), (4, 8, 'Goldlane', TRUE), (4, 10, 'ExpLane', TRUE),
    (5, 4, 'Jungler', TRUE),     (5, 7, 'Roamer', FALSE),    (5, 10, 'ExpLane', FALSE),
    (6, 7, 'Roamer', TRUE),      (6, 8, 'Goldlane', FALSE),
    (7, 6, 'Support', TRUE),     (7, 9, 'Carry', FALSE),
    (8, 9, 'Carry', TRUE),       (8, 2, 'Mid', TRUE),        (8, 6, 'HardSupport', FALSE),
    (9, 8, 'Bebas', TRUE),       (9, 10, 'Bebas', FALSE),
    (10, 10, 'Bebas', TRUE),     (10, 3, 'Bebas', TRUE),     (10, 8, 'Bebas', TRUE), (10, 4, 'Bebas', TRUE);

-- 6. Pesan Awal di Ruang Kumpul Lobby
INSERT INTO lobby_messages (lobby_id, user_id, message) VALUES
    (1, 1, 'Halo semua, kita kumpul jam 19.30 di link Discord di atas ya.'),
    (1, 2, 'Siap! Aku sudah update game, tinggal tunggu 1-2 orang lagi.'),
    (2, 2, 'Lagi butuh Controller buat Ascent/Bind nih, langsung klik siap kalau sudah di PC.');

COMMIT;
