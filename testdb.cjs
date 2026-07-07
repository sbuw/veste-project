const db = require('better-sqlite3')('./veste.db');

try {
  const exchanges = db.prepare('SELECT * FROM exchanges ORDER BY deadline DESC').all();
  console.log('exchanges', exchanges.length);
} catch (e) {
  console.error('exchanges error', e.message);
}

try {
  const ideas = db.prepare(`
    SELECT ideas.*, COALESCE(users.name || ' ' || users.surname, 'Система') as initiatorName 
    FROM ideas 
    LEFT JOIN users ON ideas.initiatorId = users.id 
    ORDER BY ideas.createdAt DESC`).all();
  console.log('ideas', ideas.length);
} catch (e) {
  console.error('ideas error', e.message);
}

try {
  const teams = db.prepare(`
    SELECT t.*, (SELECT COUNT(*) FROM team_members WHERE teamId = t.id) as memberCount
    FROM teams t
  `).all();
  console.log('teams', teams.length);
} catch (e) {
  console.error('teams error', e.message);
}
