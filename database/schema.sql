-- =====================================================================
-- MABAR.IDX - Schema Database (Supabase PostgreSQL)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. Tabel Game (multi-game; uses_rank & uses_role mengatur apakah game butuh level/peran)
CREATE TABLE IF NOT EXISTS games (
    id                SERIAL PRIMARY KEY,
    code              VARCHAR(16) NOT NULL UNIQUE,
    name              VARCHAR(60) NOT NULL,
    genre             VARCHAR(40) NOT NULL,
    roles_csv         TEXT NOT NULL DEFAULT 'Flex',
    max_party_default INT NOT NULL DEFAULT 5 CHECK (max_party_default BETWEEN 2 AND 10),
    uses_rank         BOOLEAN NOT NULL DEFAULT TRUE,
    uses_role         BOOLEAN NOT NULL DEFAULT TRUE,
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Bobot Kriteria SAW (bisa diedit langsung di Supabase atau via tab MOD.03 // SAW_SIMULATION)
CREATE TABLE IF NOT EXISTS saw_weights (
    id              SERIAL PRIMARY KEY,
    criterion_code  VARCHAR(10) NOT NULL UNIQUE,
    criterion_key   VARCHAR(24) NOT NULL UNIQUE CHECK (criterion_key IN ('game', 'rank', 'role', 'schedule')),
    label           VARCHAR(80) NOT NULL,
    weight_value    NUMERIC(6,4) NOT NULL CHECK (weight_value >= 0),
    description     TEXT NOT NULL DEFAULT '',
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Pemain / Akun Login Sederhana (password disimpan sebagai hash scrypt)
CREATE TABLE IF NOT EXISTS users (
    id                 SERIAL PRIMARY KEY,
    username           VARCHAR(32) NOT NULL UNIQUE,
    password_hash      TEXT NOT NULL,
    display_name       VARCHAR(60) NOT NULL,
    role               VARCHAR(16) NOT NULL DEFAULT 'user'
                       CHECK (role IN ('user', 'admin')),
    preferred_game_id  INT REFERENCES games(id) ON DELETE SET NULL,
    rank_tier          INT NOT NULL DEFAULT 3 CHECK (rank_tier BETWEEN 1 AND 5),
    preferred_role     VARCHAR(32) NOT NULL DEFAULT 'Flex',
    schedule_slot      VARCHAR(24) NOT NULL DEFAULT 'malam'
                       CHECK (schedule_slot IN ('pagi', 'siang', 'sore', 'malam', 'dini_hari')),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Lobby Mabar
CREATE TABLE IF NOT EXISTS lobbies (
    id                SERIAL PRIMARY KEY,
    code              VARCHAR(16) NOT NULL UNIQUE,
    title             VARCHAR(100) NOT NULL,
    game_id           INT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    host_id           INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_rank_tier  INT NOT NULL CHECK (target_rank_tier BETWEEN 1 AND 5),
    needed_role       VARCHAR(32) NOT NULL DEFAULT 'Flex',
    schedule_slot     VARCHAR(24) NOT NULL
                      CHECK (schedule_slot IN ('pagi', 'siang', 'sore', 'malam', 'dini_hari')),
    max_players       INT NOT NULL DEFAULT 5 CHECK (max_players BETWEEN 2 AND 10),
    status            VARCHAR(16) NOT NULL DEFAULT 'open'
                      CHECK (status IN ('open', 'full', 'closed')),
    notes             TEXT NOT NULL DEFAULT '',
    room_link         TEXT NOT NULL DEFAULT '',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabel Anggota Lobby (relasi many-to-many antara users dan lobbies)
CREATE TABLE IF NOT EXISTS lobby_members (
    id          SERIAL PRIMARY KEY,
    lobby_id    INT NOT NULL REFERENCES lobbies(id) ON DELETE CASCADE,
    user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_taken  VARCHAR(32) NOT NULL DEFAULT 'Flex',
    is_ready    BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (lobby_id, user_id)
);

-- 6. Tabel Pesan Ruang Kumpul Lobby (chat singkat koordinasi antar anggota)
CREATE TABLE IF NOT EXISTS lobby_messages (
    id          SERIAL PRIMARY KEY,
    lobby_id    INT NOT NULL REFERENCES lobbies(id) ON DELETE CASCADE,
    user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index ringan agar filter & join tetap cepat
CREATE INDEX IF NOT EXISTS idx_lobbies_game_id ON lobbies(game_id);
CREATE INDEX IF NOT EXISTS idx_lobbies_status ON lobbies(status);
CREATE INDEX IF NOT EXISTS idx_lobby_members_lobby_id ON lobby_members(lobby_id);
CREATE INDEX IF NOT EXISTS idx_lobby_members_user_id ON lobby_members(user_id);
CREATE INDEX IF NOT EXISTS idx_lobby_messages_lobby_id ON lobby_messages(lobby_id);

-- Catatan keamanan RLS:
-- Seluruh akses dari frontend WAJIB melalui Backend API Node.js (service_role key).
-- Jika RLS diaktifkan, service_role key tetap punya akses penuh di sisi server,
-- sedangkan anon key publik dari browser tidak bisa membaca/mengubah tabel secara langsung.
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE saw_weights ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE lobbies ENABLE ROW LEVEL SECURITY;
ALTER TABLE lobby_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE lobby_messages ENABLE ROW LEVEL SECURITY;

-- Pastikan role server (service_role / sb_secret_*) memiliki izin CRUD pada seluruh tabel & sequence.
-- Role anon (publik) tetap TIDAK diberi akses langsung sehingga semua request wajib lewat API Node.js.
GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO service_role;
