// Custom server: one HTTP server that serves Next.js (pages + API routes)
// and upgrades /ws connections into a WebSocket hub used to broadcast
// card create/update/delete events and presence to every connected client.
//
// The broadcast function is exposed on `global.__broadcast` so the Next.js
// API routes (which run in this same process) can call it after a
// successful Postgres write.

require('dotenv').config();
const { createServer } = require('http');
const { parse } = require('url');
const { randomUUID } = require('crypto');
const next = require('next');
const { WebSocketServer } = require('ws');

const dev = process.env.NODE_ENV !== 'production';
const port = parseInt(process.env.PORT || '3000', 10);

if (!process.env.DATABASE_URL) {
  console.warn(
    '\n[taskboard] Warning: DATABASE_URL is not set (checked .env). ' +
      'API routes that hit Postgres will fail until this is fixed.\n'
  );
}

const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const wss = new WebSocketServer({ noServer: true });

  function broadcastRaw(payload) {
    for (const client of wss.clients) {
      if (client.readyState === client.OPEN) {
        client.send(payload);
      }
    }
  }

  function broadcastPresence() {
    broadcastRaw(JSON.stringify({ type: 'presence', count: wss.clients.size }));
  }

  // Called by API routes after a DB write. `sourceClientId` lets the
  // originating browser tab ignore its own echoed event instead of
  // double-applying a change it already applied optimistically.
  function broadcast(event, sourceClientId) {
    broadcastRaw(JSON.stringify({ ...event, sourceClientId: sourceClientId || null }));
  }

  global.__broadcast = broadcast;

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });
    ws.on('close', () => broadcastPresence());
    broadcastPresence();
  });

  // Heartbeat: terminate dead sockets so presence counts and reconnects stay accurate.
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  server.on('upgrade', (req, socket, head) => {
    const { pathname, query } = parse(req.url, true);
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        ws.clientId = (query && query.clientId) || randomUUID();
        wss.emit('connection', ws, req);
      });
    } else {
      socket.destroy();
    }
  });

  server.once('close', () => clearInterval(heartbeat));

  server.listen(port, () => {
    console.log(`> Ready on http://localhost:${port} (ws on /ws)`);
  });
});
