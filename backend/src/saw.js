const { SCHEDULE_SLOTS } = require('./constants');

const SLOT_INDEX = Object.fromEntries(SCHEDULE_SLOTS.map((slot) => [slot.value, slot.index]));

function round4(value) {
  return Math.round(value * 10000) / 10000;
}

function scoreGame(lobbyGameId, playerGameId) {
  if (!playerGameId) return 1.0; // jika user memilih "Semua Game", semua game setara
  return Number(lobbyGameId) === Number(playerGameId) ? 1.0 : 0.1;
}

function scoreRank(lobbyRank, playerRank) {
  const diff = Math.abs(Number(lobbyRank) - Number(playerRank));
  return Math.max(0.1, round4(1 - diff / 4));
}

function scoreRole(lobbyRole, playerRole) {
  const a = String(lobbyRole || 'Flex').trim().toLowerCase();
  const b = String(playerRole || 'Flex').trim().toLowerCase();
  if (a === b) return 1.0;
  if (a === 'flex' || b === 'flex' || a === 'bebas' || b === 'bebas') return 0.75;
  return 0.25;
}

function scoreSchedule(lobbySlot, playerSlot) {
  if (!playerSlot || playerSlot === 'all') return 1.0; // jika user memilih "Kapan saja"
  const a = SLOT_INDEX[lobbySlot];
  const b = SLOT_INDEX[playerSlot];
  if (a === undefined || b === undefined) return 0.2;
  const linear = Math.abs(a - b);
  const circular = Math.min(linear, SCHEDULE_SLOTS.length - linear);
  if (circular === 0) return 1.0;
  if (circular === 1) return 0.6;
  return 0.2;
}

function normalizeWeights(weights) {
  const map = { game: 0, rank: 0, role: 0, schedule: 0 };
  for (const row of weights) {
    const num = Math.max(0, Number(row.weight_value) || 0);
    if (Object.hasOwn(map, row.criterion_key)) {
      map[row.criterion_key] = num;
    }
  }
  const total = map.game + map.rank + map.role + map.schedule;
  if (total <= 0) {
    return { raw: map, normalized: { game: 0.25, rank: 0.25, role: 0.25, schedule: 0.25 }, total: 0 };
  }
  return {
    raw: map,
    normalized: {
      game: round4(map.game / total),
      rank: round4(map.rank / total),
      role: round4(map.role / total),
      schedule: round4(map.schedule / total),
    },
    total: round4(total),
  };
}

/**
 * Adaptive SAW (Simple Additive Weighting):
 * Kriteria C2 (rank) dan C3 (role) otomatis diabaikan dan bobotnya dinormalisasi ulang
 * untuk lobby dari game yang tidak memakai rank/role (misalnya Roblox).
 */
function computeSawAnalysis(lobbies, profile, weightRows) {
  const weightSummary = normalizeWeights(weightRows);
  const baseW = weightSummary.normalized;

  const decisionRows = lobbies.map((lobby) => {
    const usesRank = lobby.game?.uses_rank !== false;
    const usesRole = lobby.game?.uses_role !== false;
    const activeFlags = {
      game: Boolean(profile.preferred_game_id),
      rank: usesRank && Boolean(profile.rank_tier),
      role: usesRole && Boolean(profile.preferred_role && profile.preferred_role !== 'all'),
      schedule: Boolean(profile.schedule_slot && profile.schedule_slot !== 'all'),
    };

    return {
      lobby_id: lobby.id,
      lobby_code: lobby.code,
      lobby_title: lobby.title,
      game_name: lobby.game?.name || '-',
      game_code: lobby.game?.code || '-',
      target_rank_tier: lobby.target_rank_tier,
      needed_role: lobby.needed_role,
      schedule_slot: lobby.schedule_slot,
      status: lobby.status,
      active_criteria: activeFlags,
      x: {
        game: scoreGame(lobby.game_id, profile.preferred_game_id),
        rank: usesRank ? scoreRank(lobby.target_rank_tier, profile.rank_tier || 3) : null,
        role: usesRole ? scoreRole(lobby.needed_role, profile.preferred_role || 'Flex') : null,
        schedule: scoreSchedule(lobby.schedule_slot, profile.schedule_slot),
      },
    };
  });

  const maxOf = (values) => {
    const valid = values.filter((v) => typeof v === 'number');
    return valid.length > 0 ? Math.max(...valid) : 0;
  };

  const maxCol = {
    game: maxOf(decisionRows.map((row) => row.x.game)),
    rank: maxOf(decisionRows.map((row) => row.x.rank)),
    role: maxOf(decisionRows.map((row) => row.x.role)),
    schedule: maxOf(decisionRows.map((row) => row.x.schedule)),
  };

  const evaluated = decisionRows.map((row) => {
    const r = {
      game: maxCol.game > 0 ? round4(row.x.game / maxCol.game) : 0,
      rank: row.x.rank !== null && maxCol.rank > 0 ? round4(row.x.rank / maxCol.rank) : null,
      role: row.x.role !== null && maxCol.role > 0 ? round4(row.x.role / maxCol.role) : null,
      schedule: maxCol.schedule > 0 ? round4(row.x.schedule / maxCol.schedule) : 0,
    };

    // Normalisasi ulang bobot hanya untuk kriteria yang berlaku bagi lobby & filter aktif
    const activeSum = ['game', 'rank', 'role', 'schedule'].reduce(
      (sum, key) => sum + (row.active_criteria[key] ? baseW[key] : 0),
      0
    );

    const effW = { game: 0, rank: 0, role: 0, schedule: 0 };
    if (activeSum > 0) {
      for (const key of ['game', 'rank', 'role', 'schedule']) {
        effW[key] = row.active_criteria[key] ? round4(baseW[key] / activeSum) : 0;
      }
    } else {
      // Fallback bila pencari tidak memilih filter apa pun ("Semua Game" + "Kapan saja")
      effW.game = 0.5;
      effW.schedule = 0.5;
    }

    const contributions = {
      game: round4(effW.game * (r.game ?? 0)),
      rank: row.active_criteria.rank ? round4(effW.rank * (r.rank ?? 0)) : 0,
      role: row.active_criteria.role ? round4(effW.role * (r.role ?? 0)) : 0,
      schedule: round4(effW.schedule * (r.schedule ?? 0)),
    };

    const score = round4(
      contributions.game + contributions.rank + contributions.role + contributions.schedule
    );

    return {
      ...row,
      r,
      effective_weights: effW,
      contributions,
      score,
      match_percent: Math.round(score * 1000) / 10,
    };
  });

  const statusPriority = { open: 0, full: 1, closed: 2 };
  const ranked = [...evaluated].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const sa = statusPriority[a.status] ?? 9;
    const sb = statusPriority[b.status] ?? 9;
    if (sa !== sb) return sa - sb;
    return a.lobby_code.localeCompare(b.lobby_code);
  });

  ranked.forEach((row, idx) => {
    row.rank_position = idx + 1;
  });

  return {
    weights: weightSummary,
    max_values: maxCol,
    rows: ranked,
  };
}

module.exports = {
  computeSawAnalysis,
  normalizeWeights,
};
