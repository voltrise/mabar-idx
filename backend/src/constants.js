const RANK_TIERS = [
  { value: 1, code: 'T1', label: 'Casual / Pemula' },
  { value: 2, code: 'T2', label: 'Amateur' },
  { value: 3, code: 'T3', label: 'Intermediate' },
  { value: 4, code: 'T4', label: 'Competitive' },
  { value: 5, code: 'T5', label: 'High-Skill / Semi-Pro' },
];

const SCHEDULE_SLOTS = [
  { value: 'pagi', index: 0, label: 'Pagi (06:00-11:00)' },
  { value: 'siang', index: 1, label: 'Siang (11:00-15:00)' },
  { value: 'sore', index: 2, label: 'Sore (15:00-18:30)' },
  { value: 'malam', index: 3, label: 'Malam (18:30-23:00)' },
  { value: 'dini_hari', index: 4, label: 'Dini Hari (23:00-03:00)' },
];

const DEFAULT_SAW_WEIGHTS = [
  { criterion_code: 'C1', criterion_key: 'game', label: 'Kesesuaian Game', weight_value: 0.35 },
  { criterion_code: 'C2', criterion_key: 'rank', label: 'Kedekatan Rank', weight_value: 0.25 },
  { criterion_code: 'C3', criterion_key: 'role', label: 'Kecocokan Role', weight_value: 0.20 },
  { criterion_code: 'C4', criterion_key: 'schedule', label: 'Kesesuaian Jadwal', weight_value: 0.20 },
];

const LOBBY_STATUSES = ['open', 'full', 'closed'];

module.exports = {
  RANK_TIERS,
  SCHEDULE_SLOTS,
  DEFAULT_SAW_WEIGHTS,
  LOBBY_STATUSES,
};
