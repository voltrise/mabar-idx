// Snapshot data fiktif identik dengan database/seed.sql.
// Hanya dipakai oleh skrip uji offline backend/src/verifySaw.js.

function createSeedState() {
  const now = new Date().toISOString();

  const games = [
    { id: 1, code: 'VAL', name: 'Valorant', genre: 'Tactical FPS', roles_csv: 'Duelist,Initiator,Controller,Sentinel,Flex', max_party_default: 5, uses_rank: true, uses_role: true, is_active: true, created_at: now },
    { id: 2, code: 'MLBB', name: 'Mobile Legends', genre: 'MOBA', roles_csv: 'Goldlane,ExpLane,Midlane,Jungler,Roamer,Flex', max_party_default: 5, uses_rank: true, uses_role: true, is_active: true, created_at: now },
    { id: 3, code: 'DOTA2', name: 'Dota 2', genre: 'MOBA', roles_csv: 'Carry,Mid,Offlane,Support,HardSupport,Flex', max_party_default: 5, uses_rank: true, uses_role: true, is_active: true, created_at: now },
    { id: 4, code: 'RBLX', name: 'Roblox', genre: 'Sandbox/Co-op', roles_csv: 'Bebas', max_party_default: 4, uses_rank: false, uses_role: false, is_active: true, created_at: now },
  ];

  const saw_weights = [
    { id: 1, criterion_code: 'C1', criterion_key: 'game', label: 'Kesesuaian Game', weight_value: 0.35, description: 'Bernilai 1.00 jika game lobby sama dengan pilihan pencari, 0.10 jika berbeda.', updated_at: now },
    { id: 2, criterion_code: 'C2', criterion_key: 'rank', label: 'Kedekatan Level', weight_value: 0.25, description: 'Hanya dihitung untuk game dengan uses_rank = TRUE.', updated_at: now },
    { id: 3, criterion_code: 'C3', criterion_key: 'role', label: 'Kecocokan Peran', weight_value: 0.2, description: 'Hanya dihitung untuk game dengan uses_role = TRUE.', updated_at: now },
    { id: 4, criterion_code: 'C4', criterion_key: 'schedule', label: 'Kesesuaian Jadwal', weight_value: 0.2, description: 'Jarak melingkar 5 slot waktu (pagi s.d. dini_hari): 1.00 tepat, 0.60 berdekatan, 0.20 jauh.', updated_at: now },
  ];

  const demoHash = 'scrypt:a1b2c3d4e5f60718:f308d20b86554ddebf3148c17f8960e6e76d1c1742eaa3b526f8ffa06a261f81';
  const playerHash = 'scrypt:1807f6e5d4c3b2a1:b77d85f16c0dc8e0259fd2aa022568562d8da8d1c70732d95fedb2255f0a149a';
  const adminHash = 'scrypt:c9e8d7f6a5b40123:db7cc50e25fe4d4843736079e17f980ce650f2c38a131f889fa48266a77e1453';

  const users = [
    { id: 1, username: 'demo', password_hash: demoHash, display_name: 'Arka Pratama (Demo)', role: 'user', preferred_game_id: 1, rank_tier: 3, preferred_role: 'Controller', schedule_slot: 'malam', created_at: now },
    { id: 2, username: 'naufal_k', password_hash: playerHash, display_name: 'Naufal Kurnia', role: 'user', preferred_game_id: 1, rank_tier: 3, preferred_role: 'Duelist', schedule_slot: 'malam', created_at: now },
    { id: 3, username: 'alya_p', password_hash: playerHash, display_name: 'Alya Putri', role: 'user', preferred_game_id: 2, rank_tier: 4, preferred_role: 'Midlane', schedule_slot: 'malam', created_at: now },
    { id: 4, username: 'dimas_r', password_hash: playerHash, display_name: 'Dimas Ramadhan', role: 'user', preferred_game_id: 2, rank_tier: 3, preferred_role: 'Jungler', schedule_slot: 'sore', created_at: now },
    { id: 5, username: 'bintang', password_hash: playerHash, display_name: 'Bintang Mahendra', role: 'user', preferred_game_id: 1, rank_tier: 4, preferred_role: 'Sentinel', schedule_slot: 'dini_hari', created_at: now },
    { id: 6, username: 'farhan_d', password_hash: playerHash, display_name: 'Farhan Dwi', role: 'user', preferred_game_id: 3, rank_tier: 3, preferred_role: 'Support', schedule_slot: 'malam', created_at: now },
    { id: 7, username: 'salsa_n', password_hash: playerHash, display_name: 'Salsa Nabila', role: 'user', preferred_game_id: 2, rank_tier: 2, preferred_role: 'Roamer', schedule_slot: 'siang', created_at: now },
    { id: 8, username: 'keisha_m', password_hash: playerHash, display_name: 'Keisha Maharani', role: 'user', preferred_game_id: 4, rank_tier: 1, preferred_role: 'Bebas', schedule_slot: 'sore', created_at: now },
    { id: 9, username: 'rafi_s', password_hash: playerHash, display_name: 'Rafi Saputra', role: 'user', preferred_game_id: 3, rank_tier: 5, preferred_role: 'Carry', schedule_slot: 'dini_hari', created_at: now },
    { id: 10, username: 'tara_w', password_hash: playerHash, display_name: 'Tara Wijaya', role: 'user', preferred_game_id: 4, rank_tier: 1, preferred_role: 'Bebas', schedule_slot: 'pagi', created_at: now },
    { id: 11, username: 'admin', password_hash: adminHash, display_name: 'Admin Sistem', role: 'admin', preferred_game_id: 1, rank_tier: 3, preferred_role: 'Flex', schedule_slot: 'malam', created_at: now },
  ];

  const lobbies = [
    { id: 1, code: 'LBY-001', title: 'Ranked Malam Santai Asc/Plat', game_id: 1, host_id: 1, target_rank_tier: 3, needed_role: 'Initiator', schedule_slot: 'malam', max_players: 5, status: 'open', notes: 'Fokus komunikasi singkat via Discord kampus, hindari toxic.', room_link: 'https://discord.gg/contoh-mabar-val1', created_at: now },
    { id: 2, code: 'LBY-002', title: 'Push 5-Stack Valorant Weekend', game_id: 1, host_id: 2, target_rank_tier: 3, needed_role: 'Controller', schedule_slot: 'malam', max_players: 5, status: 'open', notes: 'Butuh smoke rapi untuk map Ascent dan Bind.', room_link: 'https://discord.gg/contoh-mabar-val2', created_at: now },
    { id: 3, code: 'LBY-003', title: 'Scrim Tengah Malam Kompetitif', game_id: 1, host_id: 5, target_rank_tier: 4, needed_role: 'Flex', schedule_slot: 'dini_hari', max_players: 5, status: 'open', notes: 'Warmup deathmatch 10 menit sebelum queue.', room_link: 'https://discord.gg/contoh-scrim-val3', created_at: now },
    { id: 4, code: 'LBY-004', title: 'Classic & Ranked MLBB Full', game_id: 2, host_id: 3, target_rank_tier: 4, needed_role: 'Roamer', schedule_slot: 'malam', max_players: 5, status: 'full', notes: 'Slot sudah penuh, bisa jadi cadangan minggu depan.', room_link: 'Kode Room MLBB: 882104', created_at: now },
    { id: 5, code: 'LBY-005', title: 'Mabar Sore Lepas Kuliah', game_id: 2, host_id: 4, target_rank_tier: 3, needed_role: 'Midlane', schedule_slot: 'sore', max_players: 5, status: 'open', notes: 'Santai 2-3 match sebelum maghrib.', room_link: 'Kode Room MLBB: 441920', created_at: now },
    { id: 6, code: 'LBY-006', title: 'Trio MLBB Pemula Ramah', game_id: 2, host_id: 7, target_rank_tier: 2, needed_role: 'Flex', schedule_slot: 'siang', max_players: 3, status: 'open', notes: 'Cocok untuk mahasiswa yang baru belajar rotasi lane.', room_link: 'Kode Room MLBB: 775102', created_at: now },
    { id: 7, code: 'LBY-007', title: 'Dota 2 Turbo & All Pick', game_id: 3, host_id: 6, target_rank_tier: 3, needed_role: 'Support', schedule_slot: 'malam', max_players: 5, status: 'open', notes: 'Bisa ajarin dasar ward dan pull camp.', room_link: 'https://discord.gg/contoh-dota-7', created_at: now },
    { id: 8, code: 'LBY-008', title: 'Dota 2 Party Ranked Dini Hari', game_id: 3, host_id: 9, target_rank_tier: 5, needed_role: 'Offlane', schedule_slot: 'dini_hari', max_players: 5, status: 'open', notes: 'Prioritas pemain tier 4-5 dengan mic aktif.', room_link: 'ID Party Steam: 10948271', created_at: now },
    { id: 9, code: 'LBY-009', title: 'Roblox Co-op Horror & Obby', game_id: 4, host_id: 8, target_rank_tier: 1, needed_role: 'Bebas', schedule_slot: 'sore', max_players: 4, status: 'open', notes: 'Cocok buat rehat habis praktikum. Semua bebas ikut!', room_link: 'https://www.roblox.com/share?code=contoh-lobby-9', created_at: now },
    { id: 10, code: 'LBY-010', title: 'Roblox Hangout & Mini Games', game_id: 4, host_id: 10, target_rank_tier: 1, needed_role: 'Bebas', schedule_slot: 'pagi', max_players: 4, status: 'closed', notes: 'Sesi sudah selesai minggu ini.', room_link: '', created_at: now },
  ];

  const memberRows = [
    [1, 1, 'Controller', true], [1, 2, 'Duelist', true], [1, 5, 'Sentinel', false],
    [2, 2, 'Duelist', true], [2, 6, 'Initiator', false],
    [3, 5, 'Sentinel', true], [3, 2, 'Duelist', true], [3, 9, 'Flex', false],
    [4, 3, 'Midlane', true], [4, 4, 'Jungler', true], [4, 7, 'Roamer', true], [4, 8, 'Goldlane', true], [4, 10, 'ExpLane', true],
    [5, 4, 'Jungler', true], [5, 7, 'Roamer', false], [5, 10, 'ExpLane', false],
    [6, 7, 'Roamer', true], [6, 8, 'Goldlane', false],
    [7, 6, 'Support', true], [7, 9, 'Carry', false],
    [8, 9, 'Carry', true], [8, 2, 'Mid', true], [8, 6, 'HardSupport', false],
    [9, 8, 'Bebas', true], [9, 10, 'Bebas', false],
    [10, 10, 'Bebas', true], [10, 3, 'Bebas', true], [10, 8, 'Bebas', true], [10, 4, 'Bebas', true],
  ];

  const lobby_members = memberRows.map(([lobby_id, user_id, role_taken, is_ready], index) => ({
    id: index + 1,
    lobby_id,
    user_id,
    role_taken,
    is_ready,
    joined_at: now,
  }));

  const lobby_messages = [
    { id: 1, lobby_id: 1, user_id: 1, message: 'Halo semua, kita kumpul jam 19.30 di link Discord di atas ya.', created_at: now },
    { id: 2, lobby_id: 1, user_id: 2, message: 'Siap! Aku sudah update game, tinggal tunggu 1-2 orang lagi.', created_at: now },
    { id: 3, lobby_id: 2, user_id: 2, message: 'Lagi butuh Controller buat Ascent/Bind nih, langsung klik siap kalau sudah di PC.', created_at: now },
  ];

  return {
    games,
    saw_weights,
    users,
    lobbies,
    lobby_members,
    lobby_messages,
    nextUserId: users.length + 1,
    nextLobbyId: lobbies.length + 1,
    nextMemberId: lobby_members.length + 1,
    nextMessageId: lobby_messages.length + 1,
  };
}

module.exports = { createSeedState };
