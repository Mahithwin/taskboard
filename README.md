# Real-Time Task Board

A collaborative Trello-style task board built with **Next.js**, **Node.js**, **PostgreSQL**, and **WebSockets**. All changes are synchronized in real time across connected clients without requiring a page refresh.

## Features

### Required Features

- Three board columns:
  - To Do
  - In Progress
  - Done
- Create a new task
- Edit task title
- Move tasks between columns
- Delete tasks
- Persist all data in PostgreSQL
- Real-time synchronization using WebSockets
- Automatic reconnection when the WebSocket connection is lost
- Connected/Reconnecting status indicator

### Bonus Features (if implemented)

- Online user count
- Drag-and-drop task ordering
- Position persistence
- Conflict handling (Last Write Wins)

---

## Tech Stack

### Frontend

- Next.js
- React
- CSS / Tailwind CSS

### Backend

- Node.js
- Express.js
- WebSocket (ws)

### Database

- PostgreSQL

---

## Project Structure

```
taskboard/
│
├── components/
├── pages/
├── lib/
├── server.js
├── migrations/
│   └── 001_init.sql
├── scripts/
│   ├── migrate.js
│   └── seed.js
├── public/
├── package.json
├── README.md
└── .env.example
```

---

## Database Schema

```sql
CREATE TABLE cards (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    status VARCHAR(30) NOT NULL,
    position INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Installation

### Clone Repository

```bash
git clone <repository-url>

cd taskboard
```

### Install Dependencies

```bash
npm install
```

---

## Environment Variables

Create a `.env` file.

Example:

```env
DATABASE_URL=postgres://postgres:password@localhost:5432/taskboard

PORT=3000

NEXT_PUBLIC_WS_URL=ws://localhost:3000
```

---

## Database Setup

Create the PostgreSQL database.

```sql
CREATE DATABASE taskboard;
```

Run migrations.

```bash
npm run migrate
```

(Optional)

Run seed script if available.

```bash
npm run seed
```

---

## Running the Project

Development

```bash
npm run dev
```

Production

```bash
npm run build

npm start
```

---

## API Endpoints

### Get all cards

```
GET /api/cards
```

### Create card

```
POST /api/cards
```

### Update card

```
PUT /api/cards/:id
```

### Delete card

```
DELETE /api/cards/:id
```

---

## Real-Time Synchronization

Whenever a card is:

- Created
- Updated
- Moved
- Deleted

The backend broadcasts the event through a WebSocket.

All connected clients update immediately without refreshing the page.

The originating client does not re-apply its own update.

---

## Reconnection Strategy

If the WebSocket connection is interrupted:

- Client shows **Reconnecting...**
- Automatically reconnects
- Reloads the latest board state from PostgreSQL
- Updates the UI
- Shows **Connected** once reconnected

---

## Design Decisions

- PostgreSQL is the single source of truth.
- REST APIs handle all database operations.
- WebSockets are used only for broadcasting successful changes.
- Client maintains local state and synchronizes with server events.
- Automatic reconnect prevents stale board data.
- Anonymous shared board (authentication intentionally omitted as per requirements).

---

## Trade-offs

- No authentication or authorization.
- Single shared board.
- Conflict resolution uses **Last Write Wins**.
- Focused on correctness and real-time synchronization rather than advanced UI.

---

## Future Improvements

- User authentication
- Multiple boards
- Board sharing
- Task descriptions
- Due dates
- File attachments
- Labels
- Activity history
- Undo/Redo
- Presence avatars
- Drag-and-drop ordering
- Optimistic updates with rollback
- Unit and integration tests
- Docker support
- CI/CD pipeline deployment

---

## Available Scripts

```bash
npm install
```

Install dependencies.

```bash
npm run dev
```

Start development server.

```bash
npm run build
```

Build production application.

```bash
npm start
```

Start production server.

```bash
npm run migrate
```

Run PostgreSQL migrations.

```bash
npm run seed
```

Seed initial data.

---

## Submission Checklist

- Source code
- README.md
- .env.example
- PostgreSQL migration
- Full Git history
- Working WebSocket implementation

---

## Author

**Mahithwin**

Full Stack Developer

Tech Stack:
- Next.js
- React.js
- Node.js
- Express.js
- PostgreSQL
- MongoDB
- WebSockets
- AWS