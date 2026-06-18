# Plan — Assessment 4: Full-Stack Service Marketplace

Multi-vendor service marketplace (Sheba.xyz-inspired). Secure, multi-tenant, three roles.

## 1. Requirements → mapping

| Requirement | Where implemented |
|---|---|
| Auth + RBAC (Admin / Vendor / End-User) | `server` JWT auth, `requireAuth` + `requireRole` middleware |
| End-User profile: browse + order history | `web` marketplace + `/orders` history page |
| Vendor profile: list services, manage pricing, view jobs | `web` vendor dashboard + vendor REST routes |
| Service discovery: searchable catalog, categories | `GET /services?q=&category=`, marketplace UI |
| Checkout + simulated payment (sandbox) | `POST /orders` → `POST /orders/:id/pay` mock gateway |
| Multi-tenant safety | every vendor/buyer query scoped by auth-derived id |
| ERD / schema | Prisma schema + `docs/ERD.md` |
| Vibe-coding writeup | `docs/VIBE_CODING.md` |

## 2. Stack

- **Backend**: Node 22, Express, TypeScript, Prisma ORM, SQLite, JWT (`jsonwebtoken`), `bcryptjs`, `zod` validation.
- **Frontend**: React 18, Vite, TypeScript, React Router, Tailwind, axios.
- **DB**: SQLite file (`server/prisma/dev.db`) — zero-infra, runs on Windows.
- Monorepo: `server/` + `web/`, root scripts to run both.

## 3. Data model (multi-tenant core)

```
User(id, email⊥, passwordHash, name, role)            role ∈ {ADMIN,VENDOR,USER}
VendorProfile(id, userId⊥→User, businessName, bio, phone, approved)
Category(id, name, slug⊥)
Service(id, vendorId→VendorProfile, categoryId→Category, title, description, priceCents, durationMin, active)
Order(id, buyerId→User, serviceId→Service, vendorId→VendorProfile, status, amountCents, scheduledAt)
                                                      status ∈ {PENDING,PAID,COMPLETED,CANCELLED}
Transaction(id, orderId⊥→Order, provider, providerRef, status, amountCents, cardLast4)
                                                      status ∈ {INITIATED,SUCCEEDED,FAILED}
```
- Tenant = Vendor. Vendor owns Services + receives Orders. Buyer (USER) owns Orders.
- Isolation rule: vendor routes filter by `vendorProfile.id` from token; buyer routes filter by `buyerId`; admin bypasses. Never trust client-supplied owner ids.

## 4. API surface

- `POST /auth/register` (role USER or VENDOR), `POST /auth/login`, `GET /auth/me`
- `GET /categories`, `POST /categories` (admin)
- `GET /services?q=&category=` (public search), `GET /services/:id`
- `POST /services` `PATCH /services/:id` `DELETE /services/:id` (vendor, own only)
- `GET /vendor/services`, `GET /vendor/orders` (jobs received)
- `POST /orders` (create PENDING), `POST /orders/:id/pay` (mock gateway), `GET /orders` (buyer history)
- `GET /admin/users`, `PATCH /admin/vendors/:id/approve`

## 5. Mock payment gateway

`POST /orders/:id/pay { cardNumber, expiry, cvc }`:
- Sandbox rule: card ending `0000` → FAILED, else SUCCEEDED. Generates `providerRef`.
- On success: Transaction SUCCEEDED + Order → PAID (single Prisma transaction = atomic).
- No real network. Documented as test-only.

## 6. Build order

1. Scaffold `server/` — deps, tsconfig, Prisma schema, migrate.
2. Auth + RBAC middleware + zod.
3. Catalog routes (categories, services, search).
4. Orders + mock payment.
5. Admin + vendor routes.
6. Seed script (admin, vendors, categories, services).
7. Scaffold `web/` — Vite, router, auth context, axios client.
8. Pages: login/register, marketplace, service detail, checkout, order history, vendor dashboard, admin.
9. Root run scripts, README, ERD.md, VIBE_CODING.md.
10. Verify: typecheck, start both, smoke test register→list→order→pay.

## 7. Acceptance smoke test

register USER → login → browse services → search by category → create order → pay (sandbox) → see PAID in history; vendor logs in → sees job; admin lists users.
