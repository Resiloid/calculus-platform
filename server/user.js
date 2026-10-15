const Avatar = require('../public/js/avatar');
const db = require('./db');

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    avatarColor: row.avatar_color,
    avatar: Avatar.normalize({
      head:   row.avatar_head,
      torso:  row.avatar_torso,
      weapon: row.avatar_weapon,
    }),
    unlocks: row.id != null ? db.listUnlocks(row.id) : [],
  };
}

module.exports = { publicUser, Avatar };
