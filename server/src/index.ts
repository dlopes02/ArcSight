import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './db/database.js';
import { createApp } from './app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const DB_PATH =
  process.env.DB_PATH || path.resolve(__dirname, '..', 'data', 'arcsight.sqlite');

const db = createDatabase(DB_PATH, true);
const app = createApp(db);

// This computer only: "localhost" can resolve to either address, so listen on both
app.listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`ArcSight API listening on http://localhost:${PORT}`);
});
app.listen(PORT, '::1', (error) => {
  if (error) console.warn(`IPv6 loopback not available: ${error.message}`);
});
