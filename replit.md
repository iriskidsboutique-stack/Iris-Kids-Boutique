# [Project name]

_Replace the heading above with the project's name, and this line with one sentence describing what this app does for users._

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/iris-kids` — Arabic RTL storefront (React + Vite)
- `artifacts/api-server` — Express API: admin login + products CRUD (`src/routes/admin.ts`, `src/routes/products.ts`, auth helpers in `src/lib/adminAuth.ts`) + hero slides & categories CRUD (`src/routes/siteContent.ts`)
- `lib/db/src/schema/products.ts` — products table; `lib/db/src/schema/siteContent.ts` — hero_slides + categories tables
- Hero slides & categories are admin-editable; storefront falls back to 2 built-in slides when hero_slides is empty. Category rename cascades to products; delete is blocked while products reference it.
- `lib/api-spec/openapi.yaml` — API contract (regenerate hooks/schemas via codegen after edits)

## Admin auth

- Password is verified server-side: sha256(password) compared to `ADMIN_PASSWORD_HASH` env var (shared). To change the password, set a new sha256 hex hash in that env var.
- Login returns a stateless HMAC token (signed with `SESSION_SECRET`, 12h expiry); client stores it in sessionStorage (`iris_admin_token`).
- `/api/admin/login` is rate-limited: 10 attempts per IP per 15 min (in-memory).

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- `POST /api/products/extend-image` (Gemini outpainting) exists server-side but has no UI — the admin button was removed because the user's free Google tier has 0 quota for image models. Re-add the button only if billing gets enabled.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
