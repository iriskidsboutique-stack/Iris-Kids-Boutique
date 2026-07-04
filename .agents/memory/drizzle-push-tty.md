---
name: Drizzle push needs TTY
description: How to apply new DB schema in this repl when drizzle-kit push can't run interactively
---

`drizzle-kit push` prompts interactively (create table? truncate?) and hangs when run from a non-TTY shell in this environment.

**Why:** the agent shell has no TTY, so the prompt never resolves.

**How to apply:** still write the schema in `lib/db/src/schema/` as source of truth, but apply new tables/columns by executing the equivalent `CREATE TABLE` / `ALTER TABLE` SQL directly (e.g. via the database tool). Keep SQL exactly in sync with the Drizzle schema.
