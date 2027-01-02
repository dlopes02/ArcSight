import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type { DatabaseSync } from 'node:sqlite';
import { createDatabase } from '../src/db/database.js';
import { createApp } from '../src/app.js';

describe('ArcSight REST API integration', () => {
  let db: DatabaseSync;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    db = createDatabase(':memory:', false);
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  it('GET /api/health and /api/games return valid payloads', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const games = await request(app).get('/api/games');
    expect(games.status).toBe(200);
    expect(games.body.games.length).toBeGreaterThanOrEqual(5);
  });

  it('POST /api/convert validates input and computes converted sensitivity', async () => {
    const bad = await request(app).post('/api/convert').send({
      sourceGameId: 'valorant',
      targetGameId: 'cs2',
      sourceSensitivity: -1,
      sourceDpi: 800,
      targetDpi: 800
    });
    expect(bad.status).toBe(400);

    const ok = await request(app).post('/api/convert').send({
      sourceGameId: 'valorant',
      targetGameId: 'cs2',
      sourceSensitivity: 0.35,
      sourceDpi: 800,
      targetDpi: 800
    });
    expect(ok.status).toBe(200);
    expect(ok.body.targetSensitivity).toBeCloseTo(1.1136, 3);
    expect(ok.body.cmPer360).toBeGreaterThan(40);
  });

  it('supports full setup profile lifecycle (create, list, delete)', async () => {
    const created = await request(app).post('/api/profiles').send({
      name: 'Ranked Valorant → CS2',
      sourceGameId: 'valorant',
      targetGameId: 'cs2',
      sourceDpi: 800,
      targetDpi: 800,
      sourceSens: 0.32,
      fov: 103,
      crosshair: { color: '#00f5d4', size: 6, thickness: 2, gap: 3, dot: true }
    });
    expect(created.status).toBe(201);
    const id = created.body.profile.id;
    expect(id).toBeTypeOf('number');

    const listed = await request(app).get('/api/profiles');
    expect(listed.status).toBe(200);
    expect(listed.body.profiles).toHaveLength(1);
    expect(listed.body.profiles[0].name).toBe('Ranked Valorant → CS2');

    const deleted = await request(app).delete(`/api/profiles/${id}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.deleted).toBe(true);

    const afterDelete = await request(app).get('/api/profiles');
    expect(afterDelete.body.profiles).toHaveLength(0);
  });

  it('saves a dot-only crosshair with its outline and T style', async () => {
    const crosshair = { color: '#ff4655', size: 0, thickness: 4, gap: 0, dot: true, outline: true, tStyle: true };
    const res = await request(app).post('/api/profiles').send({
      name: 'A',
      sourceGameId: 'valorant',
      targetGameId: 'cs2',
      sourceDpi: 800,
      targetDpi: 800,
      sourceSens: 0.35,
      fov: 103,
      crosshair
    });
    expect(res.status).toBe(201);
    expect(res.body.profile.crosshair).toEqual(crosshair);
  });

  it('does not let other websites read the local data', async () => {
    const other = await request(app).get('/api/sessions').set('Origin', 'https://example.com');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
    const local = await request(app).get('/api/sessions').set('Origin', 'http://localhost:5173');
    expect(local.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('records 3D aim sessions and ranks them on /api/leaderboard', async () => {
    await request(app).post('/api/sessions').send({
      playerName: 'PlayerA',
      mode: 'gridshot',
      gameId: 'valorant',
      dpi: 800,
      sensitivity: 0.35,
      cmPer360: 46.65,
      score: 42000,
      accuracy: 88.5,
      avgReactionMs: 290,
      hits: 54,
      shots: 61,
      durationSec: 30
    });

    await request(app).post('/api/sessions').send({
      playerName: 'PlayerB',
      mode: 'gridshot',
      gameId: 'cs2',
      dpi: 800,
      sensitivity: 1.1,
      cmPer360: 47.23,
      score: 61500,
      accuracy: 94.2,
      avgReactionMs: 235,
      hits: 72,
      shots: 76,
      durationSec: 30
    });

    const lb = await request(app).get('/api/leaderboard?mode=gridshot');
    expect(lb.status).toBe(200);
    expect(lb.body.entries).toHaveLength(2);
    expect(lb.body.entries[0].playerName).toBe('PlayerB');
    expect(lb.body.entries[1].playerName).toBe('PlayerA');
  });
});
