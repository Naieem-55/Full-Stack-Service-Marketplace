# Vibe-Coding Engineering Workflow

How this marketplace was directed with an AI coding agent (Claude Code), where the AI carried the work, and where it needed manual correction.

## 1. Prompt structure

I worked in three deliberate layers rather than one giant "build me a marketplace" prompt:

1. **Investigate → plan first.** The opening instruction was *"investigate the requirements, then write `plan.md`, then implement."* Forcing a written plan before code meant the schema, route surface, and tenant model were decided up front, so the implementation prompts had a fixed target instead of drifting.
2. **Vertical slices, backend before frontend.** Prompts were scoped to one runnable layer at a time: schema → auth/RBAC → catalog → orders/payment → admin/vendor, *then* the React client. Each slice was typechecked and smoke-tested before the next, so errors stayed local.
3. **Constraint-loaded prompts.** Every code prompt carried the non-negotiables inline: "SQLite (no Docker, must run on Windows)", "price authority server-side", "tenant filter from the token, never client input", "mock gateway, no real network". Stating constraints in the prompt prevented the most common hallucinations before they happened.

Effective prompt shape: **`[component] + [explicit constraints] + [acceptance check]`** — e.g. *"vendor service routes; a vendor may only edit their own services (where id+vendorId); return 404 not 403 on cross-tenant access; verify with a forged id."*

## 2. Where the AI succeeded

- **Boilerplate velocity**: Express routers, Prisma schema, Zod validators, the React pages, Tailwind layout, and an axios+JWT interceptor came out fast and mostly correct.
- **Repetitive consistency**: RBAC middleware applied uniformly across ~6 routers; status-color maps and money formatting stayed consistent without re-specifying.
- **Seed + test data**: realistic categories/vendors/services generated in one shot, which made the app demoable immediately.
- **Glue code**: wiring the auth context, route guards, and the request interceptor — the tedious connective tissue — was handled well.

## 3. Where the AI failed / hallucinated → manual intervention

| Problem the AI introduced | Why it happened | Manual fix |
|---|---|---|
| Reached for **Prisma `enum`** for role/status | Trained on Postgres/MySQL examples | SQLite has no enums — switched to `String` + documented const value sets in `db.ts` |
| Tempted to **trust client-sent price** in the order body | Naive checkout tutorials do this | Hardcoded server-side price snapshot from `Service.priceCents`; client cannot set amount |
| Cross-tenant edit guarded only by **role check** | "VENDOR can edit services" reads as enough | Added ownership filter `where: { id, vendorId }` so one vendor can't edit another's rows |
| **PowerShell `2>&1`** on `npm` flagged success as failure | `NativeCommandError` wraps native stderr | Dropped the redirect; checked `$LASTEXITCODE` instead |
| Payment status flip done as **two separate writes** | Happy-path thinking | Wrapped Transaction insert + Order update in one `prisma.$transaction` for atomicity |
| `import.meta.env` typed as error | Missing Vite client types | Added `src/vite-env.d.ts` with the `vite/client` reference |
| Storing full card number implied by the form | Demo gateways often log everything | Persist only `cardLast4`; PAN/CVC discarded after the sandbox decision |

## 4. Verification loop (the part the AI cannot be trusted to skip)

After each slice I ran real checks, not vibes:
- `tsc --noEmit` on both packages.
- A scripted REST smoke test against the live API: register → search → order → **pay (approved)** → history shows `PAID`; plus the negative paths — **card ending 0000 → 402 decline**, **USER → vendor route → 403**, **VENDOR → admin route → 403**.
- `vite build` to confirm the client compiles for production.

The agent writes plausible code quickly; the engineer's job is owning that it actually runs and that the business rules (tenant isolation, price authority, RBAC, atomic payment) genuinely hold. Every security-relevant rule in this app was verified by an executed test, not by reading the generated code.
