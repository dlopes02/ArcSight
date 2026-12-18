import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export interface SetupProfileRow {
  id: number;
  name: string;
  source_game: string;
  target_game: string;
  source_dpi: number;
  target_dpi: number;
  source_sens: number;
  target_sens: number;
  cm_per_360: number;
  fov: number;
  crosshair_json: string;
  created_at: string;
}

export interface AimSessionRow {
  id: number;
  player_name: string;
  mode:
    | 'gridshot'
    | 'tracking'
    | 'micro'
    | 'reflex'
    | 'sixshot'
    | 'switching'
    | 'strafetrack'
    | 'peekhold'
    | 'counterstrafe';
  game_id: string;
  dpi: number;
  sensitivity: number;
  cm_per_360: number;
  score: number;
  accuracy: number;
  avg_reaction_ms: number;
  hits: number;
  shots: number;
  duration_sec: number;
  telemetry_json?: string;
  created_at: string;
}

const MIGRATIONS: Array<{ id: number; name: string; sql: string }> = [
  {
    id: 1,
    name: '001_init',
    sql: `
      CREATE TABLE IF NOT EXISTS setup_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        source_game TEXT NOT NULL,
        target_game TEXT NOT NULL,
        source_dpi INTEGER NOT NULL,
        target_dpi INTEGER NOT NULL,
        source_sens REAL NOT NULL,
        target_sens REAL NOT NULL,
        cm_per_360 REAL NOT NULL,
        fov REAL NOT NULL DEFAULT 103,
        crosshair_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS aim_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_name TEXT NOT NULL DEFAULT 'Guest',
        mode TEXT NOT NULL CHECK (mode IN ('gridshot', 'tracking', 'micro')),
        game_id TEXT NOT NULL,
        dpi INTEGER NOT NULL,
        sensitivity REAL NOT NULL,
        cm_per_360 REAL NOT NULL,
        score INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        avg_reaction_ms REAL NOT NULL,
        hits INTEGER NOT NULL,
        shots INTEGER NOT NULL,
        duration_sec INTEGER NOT NULL DEFAULT 30,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE INDEX IF NOT EXISTS idx_aim_sessions_mode_score
        ON aim_sessions (mode, score DESC);
    `
  },
  {
    id: 2,
    name: '002_reflex_mode',
    sql: `
      CREATE TABLE IF NOT EXISTS aim_sessions_v2 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_name TEXT NOT NULL DEFAULT 'Guest',
        mode TEXT NOT NULL CHECK (mode IN ('gridshot', 'tracking', 'micro', 'reflex')),
        game_id TEXT NOT NULL,
        dpi INTEGER NOT NULL,
        sensitivity REAL NOT NULL,
        cm_per_360 REAL NOT NULL,
        score INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        avg_reaction_ms REAL NOT NULL,
        hits INTEGER NOT NULL,
        shots INTEGER NOT NULL,
        duration_sec INTEGER NOT NULL DEFAULT 30,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO aim_sessions_v2 (
        id, player_name, mode, game_id, dpi, sensitivity, cm_per_360,
        score, accuracy, avg_reaction_ms, hits, shots, duration_sec, created_at
      )
      SELECT
        id, player_name, mode, game_id, dpi, sensitivity, cm_per_360,
        score, accuracy, avg_reaction_ms, hits, shots, duration_sec, created_at
      FROM aim_sessions;

      DROP TABLE aim_sessions;
      ALTER TABLE aim_sessions_v2 RENAME TO aim_sessions;

      CREATE INDEX IF NOT EXISTS idx_aim_sessions_mode_score
        ON aim_sessions (mode, score DESC);
    `
  },
  {
    id: 3,
    name: '003_pro_modes_and_telemetry',
    sql: `
      CREATE TABLE IF NOT EXISTS aim_sessions_v3 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_name TEXT NOT NULL DEFAULT 'Guest',
        mode TEXT NOT NULL CHECK (mode IN ('gridshot', 'tracking', 'micro', 'reflex', 'sixshot', 'switching', 'strafetrack', 'peekhold', 'counterstrafe')),
        game_id TEXT NOT NULL,
        dpi INTEGER NOT NULL,
        sensitivity REAL NOT NULL,
        cm_per_360 REAL NOT NULL,
        score INTEGER NOT NULL,
        accuracy REAL NOT NULL,
        avg_reaction_ms REAL NOT NULL,
        hits INTEGER NOT NULL,
        shots INTEGER NOT NULL,
        duration_sec INTEGER NOT NULL DEFAULT 30,
        telemetry_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO aim_sessions_v3 (
        id, player_name, mode, game_id, dpi, sensitivity, cm_per_360,
        score, accuracy, avg_reaction_ms, hits, shots, duration_sec, created_at
      )
      SELECT
        id, player_name, mode, game_id, dpi, sensitivity, cm_per_360,
        score, accuracy, avg_reaction_ms, hits, shots, duration_sec, created_at
      FROM aim_sessions;

      DROP TABLE aim_sessions;
      ALTER TABLE aim_sessions_v3 RENAME TO aim_sessions;

      CREATE INDEX IF NOT EXISTS idx_aim_sessions_mode_score
        ON aim_sessions (mode, score DESC);
    `
  }
];

export function createDatabase(dbPath: string, seedDemoData = true): DatabaseSync {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const applied = new Set<number>(
    (db.prepare('SELECT id FROM schema_migrations').all() as Array<{ id: number }>).map(
      (r) => r.id
    )
  );

  for (const migration of MIGRATIONS) {
    if (!applied.has(migration.id)) {
      db.exec(migration.sql);
      db.prepare('INSERT INTO schema_migrations (id, name) VALUES (?, ?)').run(
        migration.id,
        migration.name
      );
    }
  }

  if (seedDemoData) {
    seedInitialData(db);
  }

  return db;
}

function seedInitialData(db: DatabaseSync): void {
  const profileCount = (
    db.prepare('SELECT COUNT(*) as count FROM setup_profiles').get() as { count: number }
  ).count;

  if (profileCount === 0) {
    const insertProfile = db.prepare(`
      INSERT INTO setup_profiles (
        name, source_game, target_game, source_dpi, target_dpi,
        source_sens, target_sens, cm_per_360, fov, crosshair_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertProfile.run(
      'Pro Precision (Valorant → CS2)',
      'valorant',
      'cs2',
      800,
      800,
      0.32,
      1.0182,
      51.03,
      103,
      JSON.stringify({ color: '#00f5d4', size: 6, thickness: 2, gap: 3, dot: true })
    );
    insertProfile.run(
      'Fast Entry (Apex → Valorant)',
      'apex',
      'valorant',
      1600,
      800,
      1.1,
      0.6914,
      23.62,
      103,
      JSON.stringify({ color: '#ff4655', size: 5, thickness: 2, gap: 2, dot: false })
    );
  }

  const sessionCount = (
    db.prepare('SELECT COUNT(*) as count FROM aim_sessions').get() as { count: number }
  ).count;

  if (sessionCount === 0) {
    const insertSession = db.prepare(`
      INSERT INTO aim_sessions (
        player_name, mode, game_id, dpi, sensitivity, cm_per_360,
        score, accuracy, avg_reaction_ms, hits, shots, duration_sec
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertSession.run('Vektor', 'gridshot', 'valorant', 800, 0.35, 46.65, 58400, 93.4, 248, 71, 76, 30);
    insertSession.run('KiraFPS', 'gridshot', 'cs2', 800, 1.1, 47.23, 52100, 89.2, 274, 64, 72, 30);
    insertSession.run('Nyx', 'tracking', 'apex', 1600, 0.9, 28.86, 44900, 84.5, 190, 142, 168, 30);
    insertSession.run('ZeroLatency', 'micro', 'valorant', 800, 0.28, 58.32, 41200, 95.1, 312, 58, 61, 30);
  }
}
