---
name: Modal image framing
description: The product quick-view modal image format the user finally accepted, and the rejected alternatives.
---

The quick-view modal image must render exactly like the admin panel's "customer preview": full-width `aspect-[4/3]` container, `object-cover`, `objectPosition` from the product's admin-chosen focus point.

**Why:** Portrait photos make "full width + no crop + compact height" geometrically impossible. The user rejected: taller modal (removed maxHeight), object-contain with side strips (even white ones), and cropped feet. The accepted resolution: cover-crop at 4:3 with the admin controlling what's visible via the focus point picker.

**How to apply:** Don't reintroduce object-contain or maxHeight-based variants in the modal. If a photo's framing looks wrong, the fix is adjusting the focus point in the admin panel, not changing modal CSS. FocusPointPicker starts locked to prevent accidental changes.
