---
name: Storefront product mapping
description: New API product fields must be explicitly copied in the App.tsx mapping or they silently disappear.
---

The storefront maps API products to its local Product shape field-by-field (in `artifacts/iris-kids/src/App.tsx`, `customProducts` mapping).

**Why:** Twice a new field (`cardImage`, `imagePosition`) was added end-to-end (DB → API → types) but had no visible effect because the mapping dropped it.

**How to apply:** Whenever adding a field to the Product API type, also add it to the storefront mapping — check there first when a new field "doesn't work."
