# Entity-Relationship Diagram & Schema

Multi-vendor marketplace. **Tenant boundary = Vendor.** Every vendor-scoped read/write is filtered by the `VendorProfile.id` derived from the JWT — never from client input. Buyers are scoped to their own `Order`s. Admin bypasses tenant filters.

## ER diagram

```
┌─────────────┐           ┌──────────────────┐
│    User     │ 1───────1 │  VendorProfile   │   (only when role = VENDOR)
│─────────────│           │──────────────────│
│ id (PK)     │           │ id (PK)          │
│ email (UQ)  │           │ userId (FK,UQ)   │
│ passwordHash│           │ businessName     │
│ name        │           │ approved (bool)  │
│ role  ◄─────┼── ADMIN   │ bio, phone       │
│   VENDOR    │           └────────┬─────────┘
│   USER      │                    │ 1
└──────┬──────┘                    │
       │ 1 (buyer)                 │ owns (N)
       │                  ┌────────▼─────────┐        ┌─────────────┐
       │                  │     Service      │ N────1 │  Category   │
       │                  │──────────────────│        │─────────────│
       │                  │ id (PK)          │        │ id (PK)     │
       │                  │ vendorId (FK)    │        │ name        │
       │                  │ categoryId (FK)  │        │ slug (UQ)   │
       │                  │ title, desc      │        └─────────────┘
       │                  │ priceCents       │
       │                  │ durationMin      │
       │                  │ active (bool)    │
       │                  └────────┬─────────┘
       │                           │ 1
       │ N (BuyerOrders)           │ N
  ┌────▼──────────────────────────▼────┐
  │              Order                  │
  │─────────────────────────────────────│
  │ id (PK)                             │
  │ buyerId (FK → User)                 │
  │ serviceId (FK → Service)            │
  │ vendorId (FK → VendorProfile)       │  denormalized for fast tenant filter
  │ amountCents   (price snapshot)      │
  │ status: PENDING|PAID|COMPLETED|CANCELLED │
  │ scheduledAt                         │
  └──────────────┬──────────────────────┘
                 │ 1───────1
        ┌────────▼──────────┐
        │    Transaction    │   (sandbox / MOCK gateway)
        │───────────────────│
        │ id (PK)           │
        │ orderId (FK, UQ)  │   one transaction per order
        │ provider = MOCK   │
        │ providerRef       │
        │ status: INITIATED|SUCCEEDED|FAILED │
        │ amountCents       │
        │ cardLast4         │   only last 4 stored — no full PAN/CVC
        └───────────────────┘
```

## Relationships

| From | To | Cardinality | Rule |
|---|---|---|---|
| User | VendorProfile | 1 : 0..1 | created only when role = VENDOR; `userId` unique |
| VendorProfile | Service | 1 : N | vendor owns its services (cascade delete) |
| Category | Service | 1 : N | catalog taxonomy |
| User (buyer) | Order | 1 : N | a customer's order history |
| Service | Order | 1 : N | bookings of a service |
| VendorProfile | Order | 1 : N | jobs received by a vendor |
| Order | Transaction | 1 : 0..1 | `orderId` unique → at most one payment record |

## Safety / integrity decisions

- **Price authority**: `Order.amountCents` and `Transaction.amountCents` are snapshotted server-side from `Service.priceCents` at booking. The client never supplies a price.
- **Tenant isolation**: vendor mutations use `where: { id, vendorId }` so a vendor cannot touch another vendor's rows even with a guessed id. Buyers pay only `where: { id, buyerId }`.
- **Card data**: only `cardLast4` is persisted. Full card number / CVC are never stored (sandbox accepts them, discards them).
- **Atomic payment**: writing the `Transaction` and flipping `Order.status` happen in one `prisma.$transaction` — no half-paid state.
- **Approval gate**: services are publicly listable only when `vendor.approved = true`, enforced in the query, not just the UI.
- **Referential integrity**: FKs enforced by Prisma/SQLite; cascade deletes on User→VendorProfile→Service and Order→Transaction.
