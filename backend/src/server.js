require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createDatabase } = require('./db');
const { hashPassword, verifyPassword, createSessionToken, buildAuthMiddleware } = require('./auth');
const { computeSawAnalysis } = require('./saw');
const { RANK_TIERS, SCHEDULE_SLOTS, DEFAULT_SAW_WEIGHTS, LOBBY_STATUSES } = require('./constants');

const app = express();
const db = createDatabase();
const { optionalAuth, requireAuth, requireAdmin } = buildAuthMiddleware(db);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
if (process.env.VERCEL_URL) allowedOrigins.push(`https://${process.env.VERCEL_URL}`);
if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  allowedOrigins.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} tidak diizinkan oleh kebijakan CORS.`));
    },
  })
);
app.use(express.json());

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function isValidSchedule(slot) {
  return SCHEDULE_SLOTS.some((item) => item.value === slot);
}

function isValidTier(tier) {
  return Number.isInteger(tier) && tier >= 1 && tier <= 5;
}

function isMemberOrHost(lobby, user) {
  if (!lobby || !user) return false;
  return lobby.host_id === user.id || lobby.members.some((m) => m.user_id === user.id);
}

// Sembunyikan room_link dari orang luar; tampil hanya untuk host & anggota
function sanitizeLobbyForViewer(lobby, user) {
  if (isMemberOrHost(lobby, user)) {
    return lobby;
  }
  return { ...lobby, room_link: '' };
}

// Query params pencarian cepat selalu menang atas profil akun tersimpan
function resolveProfile(req, sourceObj = {}) {
  const rawGame = sourceObj.preferred_game_id ?? sourceObj.gameId;
  let preferredGameId = null;
  if (rawGame === 'all' || rawGame === '' || rawGame === null) {
    preferredGameId = null;
  } else if (rawGame !== undefined) {
    preferredGameId = parsePositiveInt(rawGame, null);
  } else {
    preferredGameId = req.user?.preferred_game_id ?? null;
  }

  const rawRank = sourceObj.rank_tier ?? sourceObj.rankTier;
  let rankTier = null;
  if (rawRank === 'all' || rawRank === '' || rawRank === null) {
    rankTier = null;
  } else if (rawRank !== undefined) {
    const parsed = Number.parseInt(rawRank, 10);
    rankTier = isValidTier(parsed) ? parsed : null;
  } else {
    rankTier = req.user?.rank_tier ?? 3;
  }

  const rawRole = sourceObj.preferred_role ?? sourceObj.role;
  let preferredRole = 'all';
  if (rawRole !== undefined) {
    preferredRole = String(rawRole).trim() || 'all';
  } else {
    preferredRole = req.user?.preferred_role || 'all';
  }

  const rawSchedule = sourceObj.schedule_slot ?? sourceObj.schedule;
  let scheduleSlot = 'all';
  if (rawSchedule === 'all' || rawSchedule === '' || rawSchedule === null) {
    scheduleSlot = 'all';
  } else if (rawSchedule !== undefined) {
    scheduleSlot = isValidSchedule(rawSchedule) ? rawSchedule : 'all';
  } else {
    scheduleSlot = req.user?.schedule_slot || 'all';
  }

  return {
    preferred_game_id: preferredGameId,
    rank_tier: rankTier,
    preferred_role: preferredRole,
    schedule_slot: scheduleSlot,
  };
}

function attachSawToLobbies(lobbies, sawResult, viewer) {
  const scoreMap = new Map(sawResult.rows.map((row) => [row.lobby_id, row]));
  return lobbies
    .map((lobby) => ({
      ...sanitizeLobbyForViewer(lobby, viewer),
      saw: scoreMap.get(lobby.id) || null,
    }))
    .sort((a, b) => (a.saw?.rank_position ?? 999) - (b.saw?.rank_position ?? 999));
}

// ---------- Health & Metadata ----------
app.get('/api/health', async (_req, res) => {
  const counts = await db.getCounts();
  res.json({
    ok: true,
    service: 'MABAR.IDX API',
    data_mode: db.mode,
    source_label: db.sourceLabel,
    counts,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/meta', async (_req, res) => {
  const [games, weights] = await Promise.all([db.listGames(), db.listSawWeights()]);
  res.json({
    games,
    rank_tiers: RANK_TIERS,
    schedule_slots: SCHEDULE_SLOTS,
    default_weights: DEFAULT_SAW_WEIGHTS,
    saw_weights: weights,
    source_label: db.sourceLabel,
  });
});

// ---------- Autentikasi Sederhana ----------
app.post('/api/auth/register', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const displayName = String(req.body.display_name || '').trim();
  const preferredGameId = parsePositiveInt(req.body.preferred_game_id, 1);
  const rankParsed = Number.parseInt(req.body.rank_tier, 10);
  const rankTier = isValidTier(rankParsed) ? rankParsed : 3;
  const preferredRole = String(req.body.preferred_role || 'Flex').trim().slice(0, 32);
  const scheduleSlot = isValidSchedule(req.body.schedule_slot) ? req.body.schedule_slot : 'malam';

  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return res.status(400).json({ error: 'Username harus 3-24 karakter (huruf kecil, angka, atau underscore).' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter.' });
  }
  if (displayName.length < 2 || displayName.length > 60) {
    return res.status(400).json({ error: 'Nama panggilan harus 2-60 karakter.' });
  }

  const existing = await db.getUserByUsername(username);
  if (existing) {
    return res.status(409).json({ error: 'Username sudah digunakan. Silakan pilih username lain.' });
  }

  const games = await db.listGames();
  const safeGameId = games.some((g) => g.id === preferredGameId) ? preferredGameId : (games[0]?.id || 1);

  const user = await db.createUser({
    username,
    password_hash: hashPassword(password),
    display_name: displayName,
    role: 'user',
    preferred_game_id: safeGameId,
    rank_tier: rankTier,
    preferred_role: preferredRole || 'Flex',
    schedule_slot: scheduleSlot,
  });

  const token = createSessionToken(user);
  res.status(201).json({ token, user });
});

app.post('/api/auth/login', async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi.' });
  }

  const account = await db.getUserByUsername(username);
  if (!account || !verifyPassword(password, account.password_hash)) {
    return res.status(401).json({ error: 'Username atau password salah.' });
  }

  const safeUser = await db.getUserById(account.id);
  const token = createSessionToken(safeUser);
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ---------- Lobbies & Adaptive SAW ----------
app.get('/api/lobbies', optionalAuth, async (req, res) => {
  const [lobbies, weights] = await Promise.all([db.listLobbies(), db.listSawWeights()]);
  const profile = resolveProfile(req, req.query);
  const sawResult = computeSawAnalysis(lobbies, profile, weights);

  let ranked = attachSawToLobbies(lobbies, sawResult, req.user);

  if (req.query.filterGameId && req.query.filterGameId !== 'all') {
    const filterId = parsePositiveInt(req.query.filterGameId, 0);
    ranked = ranked.filter((lobby) => lobby.game_id === filterId);
  }
  if (req.query.status && req.query.status !== 'all') {
    ranked = ranked.filter((lobby) => lobby.status === req.query.status);
  }
  if (req.query.search) {
    const keyword = String(req.query.search).trim().toLowerCase();
    ranked = ranked.filter(
      (lobby) =>
        lobby.title.toLowerCase().includes(keyword) ||
        lobby.code.toLowerCase().includes(keyword) ||
        (lobby.game?.name || '').toLowerCase().includes(keyword) ||
        lobby.needed_role.toLowerCase().includes(keyword)
    );
  }
  if (req.query.mine === 'true' && req.user) {
    ranked = ranked.filter((lobby) => lobby.host_id === req.user.id);
  }
  if (req.query.joined === 'true' && req.user) {
    ranked = ranked.filter(
      (lobby) => lobby.host_id !== req.user.id && lobby.members.some((m) => m.user_id === req.user.id)
    );
  }

  res.json({
    profile_used: profile,
    weights: sawResult.weights,
    total_all: lobbies.length,
    total_filtered: ranked.length,
    lobbies: ranked,
  });
});

app.get('/api/lobbies/:id', optionalAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  if (!id) return res.status(400).json({ error: 'ID lobby tidak valid.' });
  const [lobbies, weights] = await Promise.all([db.listLobbies(), db.listSawWeights()]);
  const target = lobbies.find((l) => l.id === id);
  if (!target) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  const profile = resolveProfile(req, req.query);
  const sawResult = computeSawAnalysis(lobbies, profile, weights);
  const sawRow = sawResult.rows.find((r) => r.lobby_id === id) || null;
  res.json({ lobby: { ...sanitizeLobbyForViewer(target, req.user), saw: sawRow }, weights: sawResult.weights });
});

app.post('/api/lobbies', requireAuth, async (req, res) => {
  const title = String(req.body.title || '').trim();
  const gameId = parsePositiveInt(req.body.game_id, 0);
  const scheduleSlot = String(req.body.schedule_slot || '').trim();
  const maxPlayers = Number.parseInt(req.body.max_players, 10);
  const notes = String(req.body.notes || '').trim().slice(0, 240);
  const roomLink = String(req.body.room_link || '').trim().slice(0, 240);

  if (title.length < 4 || title.length > 100) {
    return res.status(400).json({ error: 'Nama lobby harus 4-100 karakter.' });
  }
  const games = await db.listGames();
  const game = games.find((g) => g.id === gameId);
  if (!game) return res.status(400).json({ error: 'Game tidak valid.' });
  if (!isValidSchedule(scheduleSlot)) return res.status(400).json({ error: 'Slot jadwal tidak valid.' });
  if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 10) {
    return res.status(400).json({ error: 'Jumlah maksimal pemain harus antara 2 sampai 10.' });
  }

  let targetRankTier = 1;
  if (game.uses_rank !== false) {
    const parsedTier = Number.parseInt(req.body.target_rank_tier, 10);
    if (!isValidTier(parsedTier)) return res.status(400).json({ error: 'Target level harus 1 sampai 5.' });
    targetRankTier = parsedTier;
  }

  const neededRole =
    game.uses_role === false
      ? 'Bebas'
      : String(req.body.needed_role || 'Flex').trim().slice(0, 32) || 'Flex';
  const hostRole =
    game.uses_role === false
      ? 'Bebas'
      : String(req.body.host_role || 'Flex').trim().slice(0, 32) || 'Flex';

  const created = await db.createLobby(
    {
      title,
      game_id: gameId,
      host_id: req.user.id,
      target_rank_tier: targetRankTier,
      needed_role: neededRole,
      schedule_slot: scheduleSlot,
      max_players: maxPlayers,
      notes,
      room_link: roomLink,
    },
    hostRole
  );
  res.status(201).json({ lobby: created });
});

app.put('/api/lobbies/:id', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const existing = await db.getLobbyById(id);
  if (!existing) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  if (existing.host_id !== req.user.id) {
    return res.status(403).json({ error: 'Hanya pembuat lobby yang boleh mengubahnya.' });
  }

  const games = await db.listGames();
  const nextGameId = req.body.game_id !== undefined ? parsePositiveInt(req.body.game_id, 0) : existing.game_id;
  const game = games.find((g) => g.id === nextGameId);
  if (!game) return res.status(400).json({ error: 'Game tidak valid.' });

  const patch = { game_id: nextGameId };
  if (req.body.title !== undefined) {
    const title = String(req.body.title).trim();
    if (title.length < 4 || title.length > 100) {
      return res.status(400).json({ error: 'Nama lobby harus 4-100 karakter.' });
    }
    patch.title = title;
  }
  if (game.uses_rank === false) {
    patch.target_rank_tier = 1;
  } else if (req.body.target_rank_tier !== undefined) {
    const tier = Number.parseInt(req.body.target_rank_tier, 10);
    if (!isValidTier(tier)) return res.status(400).json({ error: 'Target level harus 1 sampai 5.' });
    patch.target_rank_tier = tier;
  }
  if (game.uses_role === false) {
    patch.needed_role = 'Bebas';
  } else if (req.body.needed_role !== undefined) {
    patch.needed_role = String(req.body.needed_role).trim().slice(0, 32) || 'Flex';
  }
  if (req.body.schedule_slot !== undefined) {
    if (!isValidSchedule(req.body.schedule_slot)) return res.status(400).json({ error: 'Slot jadwal tidak valid.' });
    patch.schedule_slot = req.body.schedule_slot;
  }
  if (req.body.max_players !== undefined) {
    const maxPlayers = Number.parseInt(req.body.max_players, 10);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 10) {
      return res.status(400).json({ error: 'Maksimal pemain harus antara 2 sampai 10.' });
    }
    if (maxPlayers < existing.member_count) {
      return res.status(400).json({
        error: `Maksimal pemain (${maxPlayers}) tidak boleh lebih kecil dari anggota saat ini (${existing.member_count}).`,
      });
    }
    patch.max_players = maxPlayers;
  }
  if (req.body.notes !== undefined) patch.notes = String(req.body.notes).trim().slice(0, 240);
  if (req.body.room_link !== undefined) patch.room_link = String(req.body.room_link).trim().slice(0, 240);
  if (req.body.status !== undefined) {
    if (!LOBBY_STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Status tidak valid.' });
    patch.status = req.body.status;
  }

  const effectiveMax = patch.max_players ?? existing.max_players;
  const effectiveStatus = patch.status ?? existing.status;
  if (effectiveStatus !== 'closed') {
    patch.status = existing.member_count >= effectiveMax ? 'full' : 'open';
  }

  const updated = await db.updateLobby(id, patch);
  res.json({ lobby: updated });
});

app.put('/api/lobbies/:id/room-link', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const existing = await db.getLobbyById(id);
  if (!existing) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  if (existing.host_id !== req.user.id) {
    return res.status(403).json({ error: 'Hanya pembuat lobby yang boleh mengatur link kumpul.' });
  }
  const roomLink = String(req.body.room_link || '').trim().slice(0, 240);
  const updated = await db.updateLobby(id, { room_link: roomLink });
  res.json({ lobby: updated });
});

app.delete('/api/lobbies/:id', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const existing = await db.getLobbyById(id);
  if (!existing) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  if (existing.host_id !== req.user.id) {
    return res.status(403).json({ error: 'Hanya pembuat lobby yang boleh menghapusnya.' });
  }
  await db.deleteLobby(id);
  res.json({ deleted: true, id });
});

app.post('/api/lobbies/:id/join', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const lobby = await db.getLobbyById(id);
  if (!lobby) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  const roleTaken =
    lobby.game?.uses_role === false
      ? 'Bebas'
      : String(req.body?.role_taken || 'Flex').trim().slice(0, 32) || 'Flex';
  const result = await db.joinLobby(id, req.user.id, roleTaken);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.json({ lobby: result.data });
});

app.post('/api/lobbies/:id/leave', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const result = await db.leaveLobby(id, req.user.id);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.json({ lobby: result.data });
});

// ---------- Ruang Kumpul Lobby: Ready Toggle & Obrolan ----------
app.post('/api/lobbies/:id/ready', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const result = await db.setMemberReady(id, req.user.id, Boolean(req.body?.is_ready));
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.json({ lobby: result.data });
});

app.get('/api/lobbies/:id/messages', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const lobby = await db.getLobbyById(id);
  if (!lobby) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  if (!isMemberOrHost(lobby, req.user)) {
    return res.status(403).json({ error: 'Gabung ke lobby dulu untuk membaca obrolan tim.' });
  }
  const messages = await db.listMessages(id);
  res.json({ messages });
});

app.post('/api/lobbies/:id/messages', requireAuth, async (req, res) => {
  const id = parsePositiveInt(req.params.id, 0);
  const lobby = await db.getLobbyById(id);
  if (!lobby) return res.status(404).json({ error: 'Lobby tidak ditemukan.' });
  if (!isMemberOrHost(lobby, req.user)) {
    return res.status(403).json({ error: 'Gabung ke lobby dulu untuk mengirim pesan.' });
  }
  const message = String(req.body?.message || '').trim().slice(0, 300);
  if (!message) return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
  const created = await db.createMessage(id, req.user.id, message);
  res.status(201).json({ message: created });
});

// ---------- SAW Weights & Simulasi ----------
app.get('/api/saw/weights', async (_req, res) => {
  const weights = await db.listSawWeights();
  res.json({ weights });
});

app.put('/api/saw/weights', requireAdmin, async (req, res) => {
  const input = req.body.weights;
  if (!Array.isArray(input) || input.length !== 4) {
    return res.status(400).json({ error: 'Payload weights harus berisi 4 kriteria (game, rank, role, schedule).' });
  }

  const validKeys = ['game', 'rank', 'role', 'schedule'];
  const sanitized = [];
  for (const key of validKeys) {
    const found = input.find((item) => item.criterion_key === key);
    if (!found) return res.status(400).json({ error: `Kriteria ${key} wajib disertakan.` });
    const val = Number(found.weight_value);
    if (!Number.isFinite(val) || val < 0 || val > 100) {
      return res.status(400).json({ error: `Nilai bobot ${key} harus 0 sampai 100.` });
    }
    sanitized.push({ criterion_key: key, weight_value: Math.round(val * 10000) / 10000 });
  }

  const total = sanitized.reduce((sum, item) => sum + item.weight_value, 0);
  if (total <= 0) return res.status(400).json({ error: 'Minimal satu kriteria harus lebih dari 0.' });

  const updated = await db.updateSawWeights(sanitized);
  res.json({ weights: updated });
});

app.post('/api/saw/simulate', requireAdmin, async (req, res) => {
  const [lobbies, dbWeights] = await Promise.all([db.listLobbies(), db.listSawWeights()]);
  const profile = resolveProfile(req, req.body?.profile || {});

  const baseline = computeSawAnalysis(lobbies, profile, dbWeights);

  let simWeights = dbWeights;
  if (Array.isArray(req.body?.weights) && req.body.weights.length === 4) {
    simWeights = dbWeights.map((row) => {
      const override = req.body.weights.find((w) => w.criterion_key === row.criterion_key);
      const val = override !== undefined ? Math.max(0, Number(override.weight_value) || 0) : row.weight_value;
      return { ...row, weight_value: val };
    });
  }

  const simulated = computeSawAnalysis(lobbies, profile, simWeights);
  const baselineMap = new Map(baseline.rows.map((row) => [row.lobby_id, row]));

  const comparison = simulated.rows.map((row) => {
    const baseRow = baselineMap.get(row.lobby_id);
    const rankDelta = baseRow ? baseRow.rank_position - row.rank_position : 0;
    const scoreDelta = baseRow ? Math.round((row.score - baseRow.score) * 10000) / 10000 : 0;
    return {
      ...row,
      baseline_rank: baseRow?.rank_position ?? null,
      baseline_score: baseRow?.score ?? null,
      baseline_percent: baseRow?.match_percent ?? null,
      rank_delta: rankDelta,
      score_delta: scoreDelta,
    };
  });

  res.json({
    profile_used: profile,
    baseline: { weights: baseline.weights, max_values: baseline.max_values, rows: baseline.rows },
    simulated: { weights: simulated.weights, max_values: simulated.max_values, rows: comparison },
  });
});

app.use((err, _req, res, _next) => {
  console.error('[API ERROR]', err.message);
  if (err.message.includes('CORS')) return res.status(403).json({ error: err.message });
  res.status(500).json({ error: err.message || 'Terjadi kesalahan pada server.' });
});

const port = Number(process.env.PORT || 4000);
if (require.main === module) {
  app.listen(port, () => {
    console.log(`MABAR.IDX API listening on http://localhost:${port} [SOURCE: ${db.sourceLabel}]`);
  });
}

module.exports = app;
