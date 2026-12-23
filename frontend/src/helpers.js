const GAME_IMAGES = {
  VAL: '/images/game-val.jpg',
  MLBB: '/images/game-mlbb.jpg',
  DOTA2: '/images/game-dota2.jpg',
  RBLX: '/images/game-rblx.svg',
};

export function getGameImage(code) {
  return GAME_IMAGES[String(code || '').toUpperCase()] || null;
}

export function getRolesForGame(games, gameId) {
  const game = games.find((item) => Number(item.id) === Number(gameId));
  if (!game || !game.roles_csv) return ['Flex'];
  return game.roles_csv
    .split(',')
    .map((role) => role.trim())
    .filter(Boolean);
}

export function gameUsesRank(game) {
  return game ? game.uses_rank !== false : true;
}

export function gameUsesRole(game) {
  return game ? game.uses_role !== false : true;
}

export function getScheduleName(slot) {
  const map = {
    all: 'Kapan saja',
    pagi: 'Pagi',
    siang: 'Siang',
    sore: 'Sore',
    malam: 'Malam',
    dini_hari: 'Dini Hari',
  };
  return map[slot] || slot;
}

export function getTierName(tier) {
  const map = {
    1: 'Pemula',
    2: 'Santai',
    3: 'Menengah',
    4: 'Serius',
    5: 'Kompetitif',
  };
  return map[Number(tier)] || `Level ${tier}`;
}

export function getInitials(name) {
  return String(name || 'P')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function getAvatarTone(index = 0) {
  const tones = [
    'bg-blue-100 text-blue-700',
    'bg-amber-100 text-amber-800',
    'bg-emerald-100 text-emerald-700',
    'bg-indigo-100 text-indigo-700',
    'bg-sky-100 text-sky-700',
  ];
  return tones[index % tones.length];
}

export function getMatchTone(percent) {
  if (percent >= 80) return 'bg-emerald-600 text-white';
  if (percent >= 55) return 'bg-blue-600 text-white';
  return 'bg-zinc-700 text-white';
}

export function describeMatch(lobby) {
  const saw = lobby?.saw;
  if (!saw?.x) return 'Skor dihitung dari kesesuaian game dan jadwal yang kamu pilih.';
  const reasons = [];
  if (saw.active_criteria?.game && saw.x.game >= 1) reasons.push('game sama');
  if (saw.active_criteria?.rank && saw.x.rank >= 0.75) reasons.push('level seimbang');
  if (saw.active_criteria?.role && saw.x.role >= 0.75) reasons.push('peran sesuai');
  if (saw.active_criteria?.schedule && saw.x.schedule >= 1) reasons.push('jam main pas');
  else if (saw.active_criteria?.schedule && saw.x.schedule >= 0.6) reasons.push('jam main berdekatan');

  const isCasual = !gameUsesRank(lobby.game) && !gameUsesRole(lobby.game);
  if (reasons.length === 0) {
    return isCasual
      ? 'Game santai tanpa batas level atau peran. Bebas gabung kapan saja.'
      : 'Berbeda di beberapa pilihan, tapi tetap bisa kamu coba untuk cari tim baru.';
  }
  const suffix = isCasual ? ' (game santai, tanpa batas level/peran)' : '';
  if (reasons.length === 1) return `Cocok karena ${reasons[0]}${suffix}.`;
  const last = reasons.pop();
  return `Cocok karena ${reasons.join(', ')} dan ${last}${suffix}.`;
}

export function formatTimeShort(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}
