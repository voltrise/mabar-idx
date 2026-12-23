const { createClient } = require('@supabase/supabase-js');

function stripPassword(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

function hydrateLobbies(lobbies, games, users, members, messages = []) {
  const gameMap = new Map(games.map((g) => [g.id, g]));
  const userMap = new Map(users.map((u) => [u.id, stripPassword(u)]));

  return lobbies.map((lobby) => {
    const lobbyMembers = members
      .filter((m) => m.lobby_id === lobby.id)
      .map((m) => ({
        id: m.id,
        user_id: m.user_id,
        role_taken: m.role_taken,
        is_ready: Boolean(m.is_ready),
        joined_at: m.joined_at,
        user: userMap.get(m.user_id) || null,
      }));

    return {
      ...lobby,
      room_link: lobby.room_link || '',
      has_room_link: Boolean(lobby.room_link && lobby.room_link.trim()),
      game: gameMap.get(lobby.game_id) || null,
      host: userMap.get(lobby.host_id) || null,
      members: lobbyMembers,
      member_count: lobbyMembers.length,
      ready_count: lobbyMembers.filter((m) => m.is_ready).length,
      message_count: messages.filter((msg) => msg.lobby_id === lobby.id).length,
    };
  });
}

function formatLobbyCode(id) {
  return `LBY-${String(id).padStart(3, '0')}`;
}

function createDatabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || url.includes('PROJECT-REF') || key.includes('your-service-role-key')) {
    throw new Error(
      'Kredensial Supabase belum diisi di backend/.env (SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY).'
    );
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  function assertNoError(error, context) {
    if (error) {
      const detail = error.message || error.details || error.hint || error.code || 'unknown error';
      throw new Error(`Supabase error (${context}): ${detail}`);
    }
  }

  return {
    mode: 'supabase',
    sourceLabel: 'SUPABASE_CLOUD',

    async getCounts() {
      const tables = ['games', 'users', 'lobbies', 'lobby_members', 'lobby_messages', 'saw_weights'];
      const entries = await Promise.all(
        tables.map(async (table) => {
          const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
          assertNoError(error, `count ${table}`);
          return [table, count ?? 0];
        })
      );
      return Object.fromEntries(entries);
    },

    async listGames() {
      const { data, error } = await supabase.from('games').select('*').eq('is_active', true).order('id');
      assertNoError(error, 'listGames');
      return data || [];
    },

    async listSawWeights() {
      const { data, error } = await supabase.from('saw_weights').select('*').order('criterion_code');
      assertNoError(error, 'listSawWeights');
      return (data || []).map((row) => ({ ...row, weight_value: Number(row.weight_value) }));
    },

    async updateSawWeights(updates) {
      const now = new Date().toISOString();
      for (const item of updates) {
        const { error } = await supabase
          .from('saw_weights')
          .update({ weight_value: Number(item.weight_value), updated_at: now })
          .eq('criterion_key', item.criterion_key);
        assertNoError(error, `updateSawWeights ${item.criterion_key}`);
      }
      return this.listSawWeights();
    },

    async getUserByUsername(username) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .ilike('username', username)
        .maybeSingle();
      assertNoError(error, 'getUserByUsername');
      return data || null;
    },

    async getUserById(id) {
      const { data, error } = await supabase
        .from('users')
        .select('id, username, display_name, role, created_at')
        .eq('id', Number(id))
        .maybeSingle();
      assertNoError(error, 'getUserById');
      return data || null;
    },

    async createUser(payload) {
      const { data, error } = await supabase
        .from('users')
        .insert(payload)
        .select('id, username, display_name, role, created_at')
        .single();
      assertNoError(error, 'createUser');
      return data;
    },

    async listLobbies() {
      const [gamesRes, usersRes, lobbiesRes, membersRes, msgsRes] = await Promise.all([
        supabase.from('games').select('*'),
        supabase.from('users').select('id, username, display_name'),
        supabase.from('lobbies').select('*').order('id'),
        supabase.from('lobby_members').select('*').order('id'),
        supabase.from('lobby_messages').select('id, lobby_id'),
      ]);
      assertNoError(gamesRes.error, 'listLobbies.games');
      assertNoError(usersRes.error, 'listLobbies.users');
      assertNoError(lobbiesRes.error, 'listLobbies.lobbies');
      assertNoError(membersRes.error, 'listLobbies.members');
      assertNoError(msgsRes.error, 'listLobbies.messages');
      return hydrateLobbies(
        lobbiesRes.data || [],
        gamesRes.data || [],
        usersRes.data || [],
        membersRes.data || [],
        msgsRes.data || []
      );
    },

    async getLobbyById(id) {
      const all = await this.listLobbies();
      return all.find((l) => l.id === Number(id)) || null;
    },

    async createLobby(payload, hostRole) {
      const tempCode = `TMP-${Date.now().toString(36).toUpperCase()}`;
      const { data: created, error } = await supabase
        .from('lobbies')
        .insert({ room_link: '', ...payload, code: tempCode, status: 'open' })
        .select('*')
        .single();
      assertNoError(error, 'createLobby');

      const { error: codeErr } = await supabase
        .from('lobbies')
        .update({ code: formatLobbyCode(created.id) })
        .eq('id', created.id);
      assertNoError(codeErr, 'createLobby.code');

      const { error: memberErr } = await supabase.from('lobby_members').insert({
        lobby_id: created.id,
        user_id: payload.host_id,
        role_taken: hostRole || 'Bebas',
        is_ready: true,
      });
      assertNoError(memberErr, 'createLobby.hostMember');

      return this.getLobbyById(created.id);
    },

    async updateLobby(id, patch) {
      const { error } = await supabase.from('lobbies').update(patch).eq('id', Number(id));
      assertNoError(error, 'updateLobby');
      return this.getLobbyById(id);
    },

    async deleteLobby(id) {
      const { error, count } = await supabase
        .from('lobbies')
        .delete({ count: 'exact' })
        .eq('id', Number(id));
      assertNoError(error, 'deleteLobby');
      return (count ?? 0) > 0;
    },

    async joinLobby(lobbyId, userId, roleTaken) {
      const lobby = await this.getLobbyById(lobbyId);
      if (!lobby) return { error: 'Lobby tidak ditemukan.', status: 404 };
      if (lobby.status === 'closed') return { error: 'Lobby sudah ditutup.', status: 400 };
      if (lobby.members.some((m) => m.user_id === Number(userId))) {
        return { error: 'Kamu sudah bergabung di lobby ini.', status: 409 };
      }
      if (lobby.member_count >= lobby.max_players) {
        return { error: 'Slot lobby sudah penuh.', status: 400 };
      }

      const { error } = await supabase.from('lobby_members').insert({
        lobby_id: Number(lobbyId),
        user_id: Number(userId),
        role_taken: roleTaken || 'Bebas',
        is_ready: false,
      });
      assertNoError(error, 'joinLobby');

      if (lobby.member_count + 1 >= lobby.max_players) {
        await supabase.from('lobbies').update({ status: 'full' }).eq('id', Number(lobbyId));
      }
      return { data: await this.getLobbyById(lobbyId) };
    },

    async leaveLobby(lobbyId, userId) {
      const lobby = await this.getLobbyById(lobbyId);
      if (!lobby) return { error: 'Lobby tidak ditemukan.', status: 404 };
      if (lobby.host_id === Number(userId)) {
        return { error: 'Pembuat lobby tidak bisa keluar. Hapus atau tutup lobby di Lobby Saya.', status: 400 };
      }
      if (!lobby.members.some((m) => m.user_id === Number(userId))) {
        return { error: 'Kamu belum bergabung di lobby ini.', status: 404 };
      }

      const { error } = await supabase
        .from('lobby_members')
        .delete()
        .eq('lobby_id', Number(lobbyId))
        .eq('user_id', Number(userId));
      assertNoError(error, 'leaveLobby');

      if (lobby.status === 'full' && lobby.member_count - 1 < lobby.max_players) {
        await supabase.from('lobbies').update({ status: 'open' }).eq('id', Number(lobbyId));
      }
      return { data: await this.getLobbyById(lobbyId) };
    },

    async setMemberReady(lobbyId, userId, isReady) {
      const lobby = await this.getLobbyById(lobbyId);
      if (!lobby) return { error: 'Lobby tidak ditemukan.', status: 404 };
      if (!lobby.members.some((m) => m.user_id === Number(userId))) {
        return { error: 'Kamu bukan anggota lobby ini.', status: 403 };
      }
      const { error } = await supabase
        .from('lobby_members')
        .update({ is_ready: Boolean(isReady) })
        .eq('lobby_id', Number(lobbyId))
        .eq('user_id', Number(userId));
      assertNoError(error, 'setMemberReady');
      return { data: await this.getLobbyById(lobbyId) };
    },

    async listMessages(lobbyId) {
      const [msgsRes, usersRes] = await Promise.all([
        supabase.from('lobby_messages').select('*').eq('lobby_id', Number(lobbyId)).order('created_at'),
        supabase.from('users').select('id, username, display_name'),
      ]);
      assertNoError(msgsRes.error, 'listMessages');
      assertNoError(usersRes.error, 'listMessages.users');
      const userMap = new Map((usersRes.data || []).map((u) => [u.id, u]));
      return (msgsRes.data || []).map((msg) => ({ ...msg, user: userMap.get(msg.user_id) || null }));
    },

    async createMessage(lobbyId, userId, message) {
      const { data, error } = await supabase
        .from('lobby_messages')
        .insert({ lobby_id: Number(lobbyId), user_id: Number(userId), message })
        .select('*')
        .single();
      assertNoError(error, 'createMessage');
      const user = await this.getUserById(userId);
      return { ...data, user };
    },
  };
}

module.exports = { createDatabase };
