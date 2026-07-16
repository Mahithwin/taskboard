# Real-Time Task Board

A shared Trello-style board (To Do / In Progress / Done) that syncs live across
every open browser over a WebSocket, backed by Postgres. Built for the Hyring
take-home task.

## Design

The UI leans into a concrete metaphor — a leather portfolio on a walnut
desk — rather than a generic dark theme: warm charcoal background, cream
note-cards, and a single muted brass accent standing in for gold leaf. Each
card carries a small brass "pin," a literal nod to a physical pinboard that
also marks the drag handle. Fraunces (serif) carries the page title, Manrope
handles UI text, and IBM Plex Mono is reserved for counts and status badges.
Delete requires an inline confirm (no accidental data loss, no jarring
browser `confirm()` dialog); empty columns get a direct prompt instead of
looking broken.

## Troubleshooting

**`SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`**
Postgres never received a password — meaning `DATABASE_URL` isn't reaching
the app. In order of likelihood:
1. **`.env` doesn't exist, or isn't really named `.env`.** Windows/Explorer
   sometimes saves it as `.env.txt` with the extension hidden. Confirm with
   `dir /a` (cmd) or `Get-ChildItem -Force` (PowerShell) in the project root
   — you should see `.env` sitting next to `package.json`.
2. **You edited `.env` while the server was already running.** Env vars are
   only read at startup — stop (`Ctrl+C`) and re-run `npm run dev`.
3. **Your Postgres password has special characters** (`@ : / % #` etc.) that
   need URL-encoding inside `postgres://user:PASSWORD@host:port/db`. Easiest
   fix: temporarily set a plain alphanumeric password for the `postgres`
   role, or percent-encode the special characters.

**`ECONNREFUSED 127.0.0.1:5432`**
Postgres isn't running. Start it (Windows: Services app → find the
`postgresql-x64-*` service; macOS/Linux: `brew services start postgresql` or
`sudo service postgresql start`), then re-run `npm run dev`.

**`relation "cards" does not exist`**
Migrations haven't run against this database yet: `npm run migrate`.

## Stack

- **Next.js 14** (App Router) — UI + REST API routes
- **Node** custom server — wraps Next.js and a `ws` WebSocket hub on the same
  HTTP server/port
- **Postgres** (raw SQL via `pg`, no ORM) — source of truth

## Setup

```bash
npm install
cp .env.example .env      # Windows (PowerShell/cmd): copy .env.example .env
npm run migrate           # creates the cards table
npm run seed               # optional: adds a few sample cards
npm run dev                 # http://localhost:3000
```

Everything else (`npm run dev` / `build` / `start` / `migrate` / `seed`) works
the same on Windows, macOS, and Linux — the scripts use `cross-env` so
`NODE_ENV` gets set correctly regardless of shell.

For production: `npm run build` then `npm start` (also runs `server.js`, so
the WebSocket hub is included).

### Env vars

| Var            | Purpose                                      | Example                                              |
|----------------|-----------------------------------------------|-------------------------------------------------------|
| `DATABASE_URL` | Postgres connection string                    | `postgres://postgres:postgres@localhost:5432/taskboard` |
| `PORT`         | HTTP + WebSocket port                          | `3000`                                                 |

## Try the live sync

Open `http://localhost:3000` in two browser windows side by side. Add,
rename, move, or delete a card in one — it appears in the other within a
moment, no reload. Kill the dev server and restart it: the board reloads
exactly as you left it, straight from Postgres.

## How it fits together

- **`server.js`** — a plain `http` server. Next handles normal HTTP requests;
  anything hitting `/ws` gets upgraded into a WebSocket by `ws`. The
  broadcast function is stashed on `global.__broadcast` so API routes
  (running in the same process) can call it after a DB write.
- **API routes** (`app/api/cards/...`) do the Postgres write, then call
  `global.__broadcast(event, sourceClientId)`.
- **Client** (`lib/useBoardSocket.js`) opens the socket, listens for
  `card:created` / `card:updated` / `card:deleted` / `presence`, and applies
  them to React state.
- **Avoiding double-apply**: each browser tab generates a `clientId`
  (`sessionStorage`, see `lib/clientId.js`) and sends it as `x-client-id` on
  every REST call. Broadcasts echo it back as `sourceClientId`. The
  originating tab already applied the change from the REST response, so it
  ignores any broadcast where `sourceClientId` matches its own id.
- **Reconnect**: `useBoardSocket` reconnects with exponential backoff
  (1s → 2s → 4s… capped at 10s) on close. On every successful (re)connect —
  including the first one — it triggers a full `GET /api/cards` re-fetch, so
  a tab that was offline for a while resyncs to current state instead of
  replaying a stale event log. The pill in the header reflects
  `connecting` / `connected` / `reconnecting`.
- **Ordering**: cards store a floating-point `position`. Moving a card only
  ever updates that one row — the server takes the midpoint between its new
  neighbors' positions (see `app/api/cards/[id]/move/route.js`). No
  renumbering the rest of the column, no races with other concurrent moves.

## What's implemented

**Required**
- Cards table (`id`, `title`, `status`, `position`, `version`, timestamps),
  migration in `migrations/001_init.sql`
- Page load reads the board from Postgres (`app/page.js`, server component)
- Full CRUD: create, rename, move between columns, delete — all through API
  routes that write to Postgres
- Live WebSocket sync of every change, with origin dedup so the sender
  doesn't double-apply its own change
- Reconnect with backoff + full resync, plus a connected/reconnecting
  indicator

**Bonuses**
- ✅ **Presence** — a live count of connected WebSocket clients (`👥 N
  online`), driven off `wss.clients.size`, updated on every connect/close
- ✅ **Drag & drop ordering** — reorder within or across columns; order
  persists (fractional `position`) and syncs live to other clients
- ✅ **Conflict handling** — see below
- ⬜ Per-user cursors/avatars — skipped for time; presence count only

### Conflict handling

Every update bumps `version` and `updated_at`. The strategy is **last-write-wins**:
whoever's PATCH/move lands last in Postgres wins, and the resulting row —
including the new `version` — is broadcast to everyone, so all clients
converge on the same state within a moment even if two people edited the
same card at once. This is simple and matches the brief's "anonymous users,
no auth" scope, where a hard "someone else changed this" prompt would be
more friction than it's worth for a shared, low-stakes board.

`version` is tracked specifically so this can be tightened later: the PATCH
handler is a couple of lines away from also accepting an expected `version`
and returning `409` (with the current row) if it doesn't match, letting the
client show a "this card changed — reload?" prompt instead of silently
overwriting. Left out for now to keep the UI simple, per the brief's
"pick a strategy and explain it" ask.

## Trade-offs & what I'd improve with more time

- **No auth / single shared board**, per the brief. All writes are
  anonymous and trusted.
- **Fractional positions never rebalance.** Repeated inserts between the
  same two cards will eventually lose float precision. In practice this
  takes a lot of reordering to hit; a real fix is a periodic "renumber this
  column to 1024, 2048, 3072…" job, which I'd add first with more time.
- **Drag and drop uses the native HTML5 DnD API** (no extra dependency)
  rather than a library like `dnd-kit`. It's a bit rougher on touch devices;
  I'd swap in a pointer-event-based implementation for mobile support.
- **Presence is a raw connection count**, not deduped per human (two tabs =
  2). Good enough for "is anyone else looking at this," not for a precise
  headcount.
- **No optimistic-locking prompt on conflicts** (see above) — last-write-wins
  is intentional for this scope, but a real product would want the 409 path
  wired up to a UI.
- **No tests.** With more time I'd add a couple of integration tests around
  the move endpoint's position math (the trickiest part) and a WebSocket
  broadcast test with two mock clients.
