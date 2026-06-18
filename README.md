# Full-Stack Service Marketplace

Multi-vendor service marketplace (inspired by Sheba.xyz). Secure, multi-tenant, three roles: **Admin / Vendor / End-User**.

- **Backend** — Node + Express + TypeScript + Prisma + SQLite, JWT auth, RBAC.
- **Frontend** — React + Vite + TypeScript + Tailwind + React Router.
- **Payment** — mock/sandbox gateway (no real charges).

See [`plan.md`](./plan.md) for the build plan, [`docs/ERD.md`](./docs/ERD.md) for the schema/ERD, and [`docs/VIBE_CODING.md`](./docs/VIBE_CODING.md) for the AI-assisted workflow writeup.

## Quick start

Requires Node 18+ (built on Node 22). No Docker needed — SQLite is file-based.

```bash
# 1. install deps + create & seed the database
npm run setup

# 2. run the two services in SEPARATE terminals
npm run dev:server   # API on http://localhost:4000
npm run dev:web      # UI  on http://localhost:5173
```

Open http://localhost:5173.

### Seeded accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@market.test | admin123 |
| Vendor | sparkle@market.test (also fixit@, glow@) | vendor123 |
| Customer | user@market.test | user123 |

## Features

- **Auth + RBAC** — register as Customer or Vendor; login issues a 7-day JWT; routes gated by `requireAuth` + `requireRole`. Admin is seeded only.
- **End-User** — browse/search the catalog, filter by category, book a service, pay, view order history.
- **Vendor** — dashboard to add/hide/delete services, set pricing, and see jobs received (pending admin approval before listings go public).
- **Admin** — view all users, approve vendor tenants.
- **Service discovery** — `GET /services?q=&category=` full-text-ish search + category filter.
- **Checkout** — `POST /orders` (PENDING) → `POST /orders/:id/pay` mock gateway. **Sandbox rule: any card ending in `0000` is declined**, everything else succeeds. Transaction + order status update are atomic.

## Mock payment (sandbox)

No real gateway / network call. The endpoint validates card fields, decides approve/decline by the last 4 digits, stores only `cardLast4` + a generated `providerRef`, and writes a `Transaction` row alongside the order status flip inside one DB transaction. Test cards: `4242 4242 4242 4242` (approved), `4000 0000 0000 0000` (declined).

## API summary

```
POST /auth/register | /auth/login        GET /auth/me
GET  /categories                          POST /categories            (admin)
GET  /services?q=&category= | /services/:id
POST /services | PATCH /services/:id | DELETE /services/:id           (vendor, own only)
GET  /vendor/me | /vendor/services | /vendor/orders                   (vendor)
POST /orders | POST /orders/:id/pay | GET /orders                     (user)
GET  /admin/users | /admin/orders | PATCH /admin/vendors/:id/approve  (admin)
```

## Project layout

```
server/   Express API, Prisma schema + seed, RBAC, mock gateway
web/      React SPA (pages: marketplace, detail, checkout, orders, vendor, admin)
docs/     ERD.md, VIBE_CODING.md
plan.md   investigation + build plan
```

## Verify

```bash
npm run typecheck   # both packages
npm run build       # server tsc + web vite build
```
