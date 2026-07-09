---
name: Bilingual content fields
description: Pattern for Arabic/Hebrew DB-driven content in the Iris Kids storefront
---

Rule: DB-driven content gets a nullable Hebrew twin column (e.g. nameHe, titleHe). Display picks Hebrew only when lang==="he" AND the field is non-empty, else falls back to Arabic (helpers: `loc(lang, ar, he)` in App.tsx, `productName` in types.ts, `catLabel` for categories).

**Why:** Hebrew fields are optional; admin may fill only one language. Gating visibility/behavior (e.g. hero subtitle/promo render, promo color persistence) on the Arabic field alone hides Hebrew-only content — gate on the localized value or "either language present".

**How to apply:** When adding new DB-driven text: add *He column via raw SQL (drizzle push hangs on TTY prompt), extend openapi.yaml + codegen, persist in api-server routes, add admin input, and localize every display site including modals/WhatsApp messages. Category *filtering* keys stay the raw Arabic `name` — only labels are translated.
