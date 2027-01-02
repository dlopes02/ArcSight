import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { GAMES, getGameById } from '../domain/games.js';
import { convertSensitivity } from '../domain/sensitivity.js';
import { openApiSpec } from '../docs/openapi.js';
import type { AimSessionRow, SetupProfileRow } from '../db/database.js';

const convertSchema = z.object({
  sourceGameId: z.string().min(1),
  targetGameId: z.string().min(1),
  sourceSensitivity: z.number().positive().max(1000),
  sourceDpi: z.number().int().min(100).max(32000),
  targetDpi: z.number().int().min(100).max(32000)
});

const crosshairSchema = z.object({
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#00f5d4'),
  size: z.number().min(0).max(24).default(6),
  thickness: z.number().min(1).max(6).default(2),
  gap: z.number().min(0).max(16).default(3),
  dot: z.boolean().default(true),
  outline: z.boolean().optional(),
  tStyle: z.boolean().optional()
});

const createProfileSchema = z.object({
  name: z.string().trim().min(1).max(60),
  sourceGameId: z.string().min(1),
  targetGameId: z.string().min(1),
  sourceDpi: z.number().int().min(100).max(32000),
  targetDpi: z.number().int().min(100).max(32000),
  sourceSens: z.number().positive().max(1000),
  fov: z.number().min(60).max(130).default(103),
  crosshair: crosshairSchema.optional()
});

const modeSchema = z.enum([
  'gridshot',
  'tracking',
  'micro',
  'reflex',
  'sixshot',
  'switching',
  'strafetrack',
  'peekhold',
  'counterstrafe'
]);

const telemetrySchema = z
  .object({
    overshoots: z.number().int().min(0).default(0),
    undershoots: z.number().int().min(0).default(0),
    avgTimeToTargetMs: z.number().min(0).default(0),
    avgMicroCorrectionMs: z.number().min(0).default(0),
    quadrantMisses: z
      .object({
        tl: z.number().int().min(0).default(0),
        tr: z.number().int().min(0).default(0),
        bl: z.number().int().min(0).default(0),
        br: z.number().int().min(0).default(0)
      })
      .default({ tl: 0, tr: 0, bl: 0, br: 0 }),
    sensAdvice: z.enum(['raise', 'lower', 'optimal']).default('optimal'),
    suggestedCmDeltaPct: z.number().default(0),
    counterStrafeAvgErrorMs: z.number().min(0).optional()
  })
  .optional();

const createSessionSchema = z.object({
  playerName: z.string().trim().min(1).max(32).default('Guest'),
  mode: modeSchema,
  gameId: z.string().min(1),
  dpi: z.number().int().min(100).max(32000),
  sensitivity: z.number().positive().max(1000),
  cmPer360: z.number().positive().max(500),
  score: z.number().int().min(0).max(1000000),
  accuracy: z.number().min(0).max(100),
  avgReactionMs: z.number().min(0).max(10000),
  hits: z.number().int().min(0).max(10000),
  shots: z.number().int().min(0).max(100000),
  durationSec: z.number().int().min(5).max(300).default(30),
  telemetry: telemetrySchema
});

function formatProfile(row: SetupProfileRow) {
  let crosshair = { color: '#00f5d4', size: 6, thickness: 2, gap: 3, dot: true };
  try {
    crosshair = { ...crosshair, ...JSON.parse(row.crosshair_json) };
  } catch {
    // fallback to default
  }
  return {
    id: row.id,
    name: row.name,
    sourceGameId: row.source_game,
    targetGameId: row.target_game,
    sourceDpi: row.source_dpi,
    targetDpi: row.target_dpi,
    sourceSens: row.source_sens,
    targetSens: row.target_sens,
    cmPer360: row.cm_per_360,
    fov: row.fov,
    crosshair,
    createdAt: row.created_at
  };
}

function formatSession(row: AimSessionRow) {
  let telemetry: Record<string, unknown> | undefined;
  if (row.telemetry_json && row.telemetry_json !== '{}') {
    try {
      const parsed = JSON.parse(row.telemetry_json) as Record<string, unknown>;
      if (parsed && Object.keys(parsed).length > 0) telemetry = parsed;
    } catch {
      // ignore invalid json
    }
  }
  return {
    id: row.id,
    playerName: row.player_name,
    mode: row.mode,
    gameId: row.game_id,
    dpi: row.dpi,
    sensitivity: row.sensitivity,
    cmPer360: row.cm_per_360,
    score: row.score,
    accuracy: row.accuracy,
    avgReactionMs: row.avg_reaction_ms,
    hits: row.hits,
    shots: row.shots,
    durationSec: row.duration_sec,
    ...(telemetry ? { telemetry } : {}),
    createdAt: row.created_at
  };
}

export function createApiRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'arcsight-api', timestamp: new Date().toISOString() });
  });

  router.get('/docs', (_req: Request, res: Response) => {
    res.json(openApiSpec);
  });

  router.get('/games', (_req: Request, res: Response) => {
    res.json({ games: GAMES });
  });

  router.post('/convert', (req: Request, res: Response) => {
    const parsed = convertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid conversion parameters',
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    if (!getGameById(parsed.data.sourceGameId) || !getGameById(parsed.data.targetGameId)) {
      res.status(400).json({ error: 'Unknown source or target game ID' });
      return;
    }

    const result = convertSensitivity(parsed.data);
    res.json(result);
  });

  router.get('/profiles', (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM setup_profiles ORDER BY id DESC LIMIT 50')
      .all() as unknown as SetupProfileRow[];
    res.json({ profiles: rows.map(formatProfile) });
  });

  router.post('/profiles', (req: Request, res: Response) => {
    const parsed = createProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid profile payload',
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const data = parsed.data;
    if (!getGameById(data.sourceGameId) || !getGameById(data.targetGameId)) {
      res.status(400).json({ error: 'Unknown source or target game ID' });
      return;
    }

    const converted = convertSensitivity({
      sourceGameId: data.sourceGameId,
      targetGameId: data.targetGameId,
      sourceSensitivity: data.sourceSens,
      sourceDpi: data.sourceDpi,
      targetDpi: data.targetDpi
    });

    const crosshairJson = JSON.stringify(
      data.crosshair ?? { color: '#00f5d4', size: 6, thickness: 2, gap: 3, dot: true }
    );

    const info = db
      .prepare(
        `INSERT INTO setup_profiles (
          name, source_game, target_game, source_dpi, target_dpi,
          source_sens, target_sens, cm_per_360, fov, crosshair_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.name,
        data.sourceGameId,
        data.targetGameId,
        data.sourceDpi,
        data.targetDpi,
        converted.sourceSensitivity,
        converted.targetSensitivity,
        converted.cmPer360,
        data.fov,
        crosshairJson
      );

    const created = db
      .prepare('SELECT * FROM setup_profiles WHERE id = ?')
      .get(info.lastInsertRowid) as unknown as SetupProfileRow;

    res.status(201).json({ profile: formatProfile(created) });
  });

  router.delete('/profiles/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid profile ID' });
      return;
    }

    const result = db.prepare('DELETE FROM setup_profiles WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }

    res.json({ deleted: true, id });
  });

  router.get('/sessions', (req: Request, res: Response) => {
    const modeQuery = req.query.mode;
    if (typeof modeQuery === 'string' && modeQuery.length > 0) {
      const parsedMode = modeSchema.safeParse(modeQuery);
      if (!parsedMode.success) {
        res.status(400).json({ error: 'Invalid mode filter' });
        return;
      }
      const rows = db
        .prepare('SELECT * FROM aim_sessions WHERE mode = ? ORDER BY id DESC')
        .all(parsedMode.data) as unknown as AimSessionRow[];
      res.json({ sessions: rows.map(formatSession) });
      return;
    }

    const rows = db
      .prepare('SELECT * FROM aim_sessions ORDER BY id DESC')
      .all() as unknown as AimSessionRow[];
    res.json({ sessions: rows.map(formatSession) });
  });

  router.post('/sessions', (req: Request, res: Response) => {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid aim session payload',
        details: parsed.error.flatten().fieldErrors
      });
      return;
    }

    const d = parsed.data;
    if (!getGameById(d.gameId)) {
      res.status(400).json({ error: 'Unknown game ID' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO aim_sessions (
          player_name, mode, game_id, dpi, sensitivity, cm_per_360,
          score, accuracy, avg_reaction_ms, hits, shots, duration_sec, telemetry_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        d.playerName,
        d.mode,
        d.gameId,
        d.dpi,
        d.sensitivity,
        d.cmPer360,
        d.score,
        d.accuracy,
        d.avgReactionMs,
        d.hits,
        d.shots,
        d.durationSec,
        JSON.stringify(d.telemetry ?? {})
      );

    const created = db
      .prepare('SELECT * FROM aim_sessions WHERE id = ?')
      .get(info.lastInsertRowid) as unknown as AimSessionRow;

    const formatted = formatSession(created);

    // Optional Discord Webhook notification when DISCORD_WEBHOOK_URL is configured
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl && webhookUrl.startsWith('https://discord.com/api/webhooks/')) {
      const gameLabel = getGameById(d.gameId)?.name ?? d.gameId.toUpperCase();
      void fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'ArcSight Arena',
          embeds: [
            {
              title: `🎯 Nova pontuação — ${d.mode.toUpperCase()}`,
              color: 0x00f5d4,
              fields: [
                { name: 'Jogador', value: `**${d.playerName}**`, inline: true },
                { name: 'Pontuação', value: `**${d.score.toLocaleString('pt-PT')} pts**`, inline: true },
                { name: 'Precisão', value: `${d.accuracy.toFixed(1)}%`, inline: true },
                {
                  name: 'Reação média',
                  value: d.avgReactionMs > 0 ? `${Math.round(d.avgReactionMs)} ms` : '—',
                  inline: true
                },
                {
                  name: 'Setup',
                  value: `${gameLabel} · Sens ${d.sensitivity} (${d.dpi} DPI · ${d.cmPer360} cm/360°)`,
                  inline: false
                }
              ],
              timestamp: new Date().toISOString()
            }
          ]
        })
      }).catch(() => {
        // Ignore webhook delivery failures so API response is unaffected
      });
    }

    res.status(201).json({ session: formatted });
  });

  router.get('/leaderboard', (req: Request, res: Response) => {
    const modeRaw = typeof req.query.mode === 'string' ? req.query.mode : 'gridshot';
    const parsedMode = modeSchema.safeParse(modeRaw);
    if (!parsedMode.success) {
      res.status(400).json({ error: 'Invalid mode. Use gridshot, tracking, or micro.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT * FROM aim_sessions
         WHERE mode = ?
         ORDER BY score * 1.0 / MAX(duration_sec, 15) DESC, accuracy DESC
         LIMIT 10`
      )
      .all(parsedMode.data) as unknown as AimSessionRow[];

    res.json({ mode: parsedMode.data, entries: rows.map(formatSession) });
  });

  return router;
}
