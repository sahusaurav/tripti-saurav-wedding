const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function createDatabase(file = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'wedding.sqlite')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  if (file !== ':memory:') fs.chmodSync(file, 0o600);
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)');
  const migrationDirectory = path.join(__dirname, '..', 'db', 'migrations');
  const applied = new Set(db.prepare('SELECT name FROM schema_migrations').all().map(({ name }) => name));
  for (const migration of fs.readdirSync(migrationDirectory).filter((name) => name.endsWith('.sql')).sort()) {
    if (applied.has(migration)) continue;
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(fs.readFileSync(path.join(migrationDirectory, migration), 'utf8'));
      db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(migration, new Date().toISOString());
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return db;
}

module.exports = { createDatabase };
