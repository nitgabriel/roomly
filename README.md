# Roomly

A household finance manager where roommates track shared bills and see payment status update **live** — no page refresh required.

Built to demonstrate a fully reactive stack: Spring Boot WebFlux + R2DBC on the backend pushing Server-Sent Events to a React frontend that invalidates its React Query cache in real time.

---

## Architecture

```
┌─────────────────────┐         ┌──────────────────────────┐
│      React SPA      │ ──REST──▶   Spring Boot (WebFlux)  │
│   React Query       │ ◀──SSE──   Reactive endpoints       │
│   EventSource API   │         └────────────┬─────────────┘
└─────────────────────┘                      │
                                    ┌────────▼────────┐
                                    │   PostgreSQL     │
                                    │  (Flyway migs)   │
                                    └─────────────────┘
```

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3, WebFlux |
| Reactive DB | R2DBC + PostgreSQL |
| Migrations | Flyway |
| Auth | Spring Security + JJWT |
| Real-time | Server-Sent Events (SSE) via `Sinks.Many` |
| Frontend | React 18, React Query, React Router |
| Styling | Tailwind CSS |
| Build | Gradle (backend), Vite (frontend) |
| Infra | Docker Compose |

## Key Technical Highlights

- **End-to-end reactive pipeline** — WebFlux + R2DBC keeps every request non-blocking from HTTP layer down to the database. No thread-per-request blocking anywhere.
- **SSE live updates** — One `Sinks.Many<BillEvent>` per household in a `ConcurrentHashMap`. When any member marks a split as paid, all connected household members see the update instantly via `EventSource`.
- **Split calculation modes** — Bills support three split strategies computed at creation time: `EQUAL` (divide evenly), `PERCENTAGE` (custom % per member), `INCOME_RATIO` (proportional to each member's monthly income).
- **JWT auth** — Stateless authentication with bearer tokens. SSE endpoint accepts token via query param since `EventSource` doesn't support custom headers.
- **Flyway migrations** — Schema versioned and reproducible across environments.

---

## Running Locally

### With Docker Compose (recommended)

```bash
git clone <repo>
cd roomly

# Copy env template (optional — defaults work for local)
cp .env.example .env

docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8080

### Without Docker

**Prerequisites:** Java 21, Node 22, PostgreSQL 16 running on port 5432

```bash
# Start PostgreSQL
docker run --name roomly-db \
  -e POSTGRES_USER=roomly -e POSTGRES_PASSWORD=roomly -e POSTGRES_DB=roomly \
  -p 5432:5432 -d postgres:16

# Backend
cd backend
./gradlew bootRun

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/register` | Create account |
| `POST` | `/auth/login` | Returns JWT token |

### Households
| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/households` | Create household (owner) |
| `GET` | `/households/mine` | Get current user's household |
| `POST` | `/households/join/:code` | Join via invite code |

### Bills
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/households/:id/bills` | List all bills |
| `POST` | `/households/:id/bills` | Create bill with splits |
| `PATCH` | `/households/:id/bills/:bid/splits/:sid/pay` | Mark one split paid |
| `PATCH` | `/households/:id/bills/:bid/splits/pay-all` | Mark all splits paid |
| `GET` | `/households/:id/bills/:bid/notes` | List notes |
| `POST` | `/households/:id/bills/:bid/notes` | Add note |

### Real-time
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/households/:id/events` | SSE stream (`text/event-stream`) |

#### SSE Event Types
```json
{ "type": "BILL_CREATED",          "billId": "...", "triggeredBy": "...", "timestamp": "..." }
{ "type": "SPLIT_PAID",            "billId": "...", "splitId": "...",     "triggeredBy": "...", "timestamp": "..." }
{ "type": "SPLIT_MARKED_ALL_PAID", "billId": "...",                       "triggeredBy": "...", "timestamp": "..." }
```

---

## Project Structure

```
roomly/
├── backend/
│   ├── src/main/java/com/roomly/
│   │   ├── auth/          # JWT, register/login
│   │   ├── bill/          # Bill + splits + notes
│   │   ├── config/        # Security, R2DBC
│   │   ├── household/     # Household + members
│   │   ├── sse/           # Event bus + SSE controller
│   │   └── user/          # User entity
│   └── src/main/resources/db/migration/   # Flyway SQL
├── frontend/
│   └── src/
│       ├── api/           # Axios client per domain
│       ├── components/    # BillCard, Layout, Toast, Skeleton...
│       ├── hooks/         # useHouseholdEvents (SSE), useToast
│       └── pages/         # Login, Register, Dashboard, Bills, BillDetail, Household
└── docker-compose.yml
```

---

## Data Model

```
users            — id, name, email, password_hash, monthly_income
households       — id, name, invite_code, created_by
household_members— household_id, user_id, role (OWNER | MEMBER)
bills            — id, household_id, title, due_date, recurrence, total_amount, split_mode
bill_splits      — id, bill_id, user_id, amount_owed, paid_at, paid_by
bill_notes       — id, bill_id, user_id, content, created_at
```

`bill_splits.paid_by` tracks accountability — captures who confirmed payment (self-pay or on behalf of others).

---

## Running Tests

```bash
cd backend
./gradlew test
```

Tests use **Testcontainers** — a real PostgreSQL 16 container spins up per test class, Flyway migrations apply, then the test runs against real SQL. No mocks for the database layer.
