---
name: Image focus point
description: How product image crop/positioning works — saved as imagePosition CSS value, used everywhere via objectPosition style.
---

## Rule
Products have an `imagePosition` field (`text`, nullable) storing a CSS `object-position` value like `"60% 30%"`.

**Why:** Product photos have varying aspect ratios; the storefront uses `object-cover` in cards and `overflow-hidden` in modals. Without a saved focus point, important content (baby's face, outfit top) gets cropped unpredictably.

## How to apply
- DB column: `image_position text` on the `products` table (already migrated).
- Admin sets it via `FocusPointPicker` in `AdminPanel.tsx` (inline component) — tap/drag on full image, live 4:3 preview updates in real time.
- Storefront: `style={{ objectPosition: prod.imagePosition ?? "50% 50%" }}` on every product image that uses `object-cover`.
- Default when null: `"50% 50%"` (CSS center).
- OpenAPI: `imagePosition: ["string", "null"]` in Product, ProductUpdate, ProductCreate schemas.
