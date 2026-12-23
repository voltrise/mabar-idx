const assert = require('node:assert/strict');
const { computeSawAnalysis } = require('./saw');
const { createSeedState } = require('./seedData');

const state = createSeedState();
const gameMap = new Map(state.games.map((g) => [g.id, g]));
const lobbies = state.lobbies.map((l) => ({ ...l, game: gameMap.get(l.game_id) }));

// 1. Valorant (uses_rank=true, uses_role=true): LBY-002 harus #1 dengan skor 1.0000
const valProfile = { preferred_game_id: 1, rank_tier: 3, preferred_role: 'Controller', schedule_slot: 'malam' };
const valRes = computeSawAnalysis(lobbies, valProfile, state.saw_weights);
assert.equal(valRes.rows[0].lobby_code, 'LBY-002');
assert.equal(valRes.rows[0].score, 1);

// 2. Adaptive Roblox (uses_rank=false, uses_role=false): rank/role diabaikan, jam sore cocok -> LBY-009 skor 1.0000!
const rblxProfile = { preferred_game_id: 4, rank_tier: null, preferred_role: 'all', schedule_slot: 'sore' };
const rblxRes = computeSawAnalysis(lobbies, rblxProfile, state.saw_weights);
const lby009 = rblxRes.rows.find((r) => r.lobby_code === 'LBY-009');
assert.equal(lby009.score, 1, 'Roblox LBY-009 harus bisa mencapai skor 1.0000 tanpa penalti rank/role');
assert.equal(lby009.x.rank, null);
assert.equal(lby009.x.role, null);

// 3. Filter kosong ("Semua Game" + "Kapan saja") tidak crash dan tetap valid
const openRes = computeSawAnalysis(
  lobbies,
  { preferred_game_id: null, rank_tier: null, preferred_role: 'all', schedule_slot: 'all' },
  state.saw_weights
);
assert.equal(openRes.rows.length, 10);

console.log('Adaptive SAW verification passed (3/3 assertions).');
console.table(
  rblxRes.rows.slice(0, 4).map((r) => ({
    rank: r.rank_position,
    code: r.lobby_code,
    game: r.game_code,
    x_rank: r.x.rank,
    x_role: r.x.role,
    effW_game: r.effective_weights.game,
    effW_sched: r.effective_weights.schedule,
    score: r.score,
  }))
);
