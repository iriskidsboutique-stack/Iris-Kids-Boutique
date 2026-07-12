---
name: AI image extension is dormant
description: Server endpoint for Gemini image outpainting exists but the admin UI button was removed; why and how to re-enable.
---

The "extend image with AI" (zoom-out/outpaint) feature is built server-side (`POST /api/products/extend-image`, Gemini `gemini-2.5-flash-image` via `GEMINI_API_KEY`) but the admin-panel button was removed on 2026-07-12 at the user's request.

**Why:** Google's free tier has quota limit 0 for Gemini image-generation models (429 RESOURCE_EXHAUSTED even with a valid key). The user declined to enable Google billing or Replit AI phone verification, and prefers making zoomed-out images in ChatGPT manually and uploading them.

**How to apply:** If the user later enables billing on their Google account (or switches to Replit AI Integrations), re-add the button in AdminPanel (it called `useExtendProductImage`, replaced `images[0]`, reset zoom/position, with an undo that restored the previous image). The server route and OpenAPI spec are still in place and tested — only the key's quota was the blocker. A ChatGPT Plus subscription does NOT grant OpenAI API access; that was explained to the user.
