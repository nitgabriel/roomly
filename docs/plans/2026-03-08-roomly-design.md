# Roomly — Design Document

**Date:** 2026-03-08
**Status:** Approved

---

## 1. Concept & Scope

A household finance manager where roommates track shared bills, mark payments, and see status updates live via Server-Sent Events (SSE).

### Core Features (MVP)
- Create/join a household via invite code
- Add recurring or one-time bills (rent, electricity, internet, etc.)
- Each bill has a due date, total amount, and a configurable split per member
- Split modes: **Equal**, **By Percentage**, **By Income Ratio**
- Each member marks their portion as paid
- One member can mark everyone as paid (with confirmation step), tracking who confirmed it
- Notes on bills visible to all household members
- **Live updates via SSE**: when a split is marked paid, all connected household members see it instantly — no page refresh

### Out of Scope (MVP)
- In-app chat
- Mobile app
- Payment integrations (Stripe, etc.)
- Email/push notifications
- Multiple households per user

---

## 2. Architecture

```
┌─────────────────────┐         ┌──────────────────────────┐
│      React SPA      │ ──REST──▶   Spring Boot (WebFlux)  │
│                     │ ◀──SSE──   Reactive endpoints       │
└─────────────────────┘         └────────────┬─────────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   PostgreSQL     │
                                    │  (Flyway migs)   │
                                    └─────────────────┘
```

### Backend
- **Spring Boot + WebFlux** — reactive, non-blocking
- **R2DBC** — reactive PostgreSQL driver (keeps the reactive chain unbroken end-to-end)
- **Flyway** — database migrations
- **Spring Security + JWT** — authentication
- **SSE per household** — members subscribe on page load, unsubscribe on disconnect

### Frontend
- **React** — SPA
- **React Query** — data fetching and caching
- **EventSource API** — SSE consumption
- **Tailwind CSS** — styling

---

## 3. Data Model

```sql
users
  id, name, email, password_hash, monthly_income (nullable), created_at

households
  id, name, invite_code, created_by, created_at

household_members
  household_id, user_id, role (OWNER | MEMBER), joined_at

bills
  id, household_id, title, description, due_date,
  recurrence (ONCE | MONTHLY | WEEKLY),
  total_amount, split_mode (EQUAL | PERCENTAGE | INCOME_RATIO),
  created_by, created_at

bill_splits
  id, bill_id, user_id, amount_owed, paid_at (nullable),
  paid_by (nullable), note (nullable)
  -- paid_by tracks who marked it paid (self or on behalf of another)

bill_notes
  id, bill_id, user_id, content, created_at
```

### Key Decisions
- `monthly_income` on user is optional — only used when a household uses `INCOME_RATIO` split mode
- `bill_splits` stores computed amounts at creation time — avoids recalculating on every read
- `paid_by` captures accountability for "mark all as paid" feature
- `bill_notes` is bill-level, not split-level — notes belong to the bill as a whole

---

## 4. Reactive SSE Flow

```
Member marks a bill split as paid
         │
         ▼
PATCH /bills/{billId}/splits/{splitId}
         │
         ▼
Service updates DB via R2DBC
         │
         ▼
Publishes BillEvent to per-household Sinks.Many<BillEvent>
         │
         ▼
SSE endpoint streams event to all connected household members
         │
         ▼
React receives event via EventSource, updates UI without refresh
```

### BillEvent Shape
```json
{
  "type": "SPLIT_PAID",
  "billId": "...",
  "splitId": "...",
  "paidBy": "Gabriel",
  "timestamp": "2026-03-08T10:00:00Z"
}
```

### Event Types
- `SPLIT_PAID` — a single member marked their portion paid
- `SPLIT_MARKED_ALL_PAID` — one member marked all splits as paid on behalf of everyone
- `BILL_CREATED` — new bill added to household
- `BILL_UPDATED` — bill details edited

### Implementation Notes
- One `Sinks.Many` per household, stored in a `ConcurrentHashMap`
- Members subscribe on page load via `GET /households/{id}/events` (SSE endpoint)
- Disconnect cleans up subscription automatically via WebFlux lifecycle

---

## 5. Frontend Pages

| Route | Description |
|---|---|
| `/login` | Email + password |
| `/register` | Name, email, password, optional monthly income |
| `/dashboard` | Bills due this month, live payment summary per bill |
| `/bills` | Full bill list, create bill, filter by status/month |
| `/bills/:id` | Bill detail: splits, paid status, notes, mark-as-paid actions |
| `/household` | Member list, invite code, household settings |

### Key UI Moments
- Dashboard badge "2 of 4 members paid" updating live without refresh
- Confirmation modal for mark-all-as-paid action
- Split mode selector on bill creation with live amount preview
- Notes thread at bottom of each bill detail page

---

## 6. Tech Stack Summary

| Layer | Technology |
|---|---|
| Backend framework | Spring Boot + WebFlux |
| Reactive DB driver | R2DBC (PostgreSQL) |
| Database | PostgreSQL |
| Migrations | Flyway |
| Auth | Spring Security + JWT |
| Real-time | Server-Sent Events (SSE) |
| Frontend | React + React Query + Tailwind CSS |
| Real-time client | EventSource API |
