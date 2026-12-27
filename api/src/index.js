import http from 'node:http';
import { config } from './config.js';
import { openDatabase } from './db.js';
import { seed, DEMO_PASSWORD } from './seed.js';
import { TTLCache } from './cache.js';
import { createApp } from './app.js';
import { createRealtime } from './realtime.js';

const db = openDatabase();
if (seed(db)) console.log(`Seeded demo data (password for all demo users: ${DEMO_PASSWORD})`);

const cache = new TTLCache({ ttlSeconds: config.cacheTtlSeconds });
// Events facade is created first (io is attached once the HTTP server exists).
const events = {};
const app = createApp({ db, cache, events });
const server = http.createServer(app);
Object.assign(events, createRealtime(server)); // Socket.IO must attach AFTER Express is the request handler

server.listen(config.port, () => {
  console.log(`CUI Resource Booking API listening on http://localhost:${config.port}`);
  console.log(`Socket.IO ready, CORS origin(s): ${config.clientOrigin.join(', ')}`);
});

const shutdown = () => server.close(() => { db.close(); process.exit(0); });
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
