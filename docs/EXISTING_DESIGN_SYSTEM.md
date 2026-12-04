# Existing Design System — Learn2Hire 2.0 (Baseline Snapshot)

> **Preservation Mandate:** All colors, typography, borders, shadows, and Swiss Editorial surface rules below are locked and MUST NOT be altered. Every new module, React Bits effect, or 21st.dev component must map strictly to these tokens.

## 1. Mandatory Color Palette

Recorded from `packages/design-system/src/tokens.ts`, `apps/web/tailwind.config.ts`, and `apps/web/src/styles/globals.css`:

| Token | Tailwind Class | CSS Variable | Hex / Value | Role |
|---|---|---|---|---|
| **Orange** | `brand-orange` / `l2h-orange` | `--color-orange` | `#E43D12` | Primary CTAs, active nav, urgent badges, key highlights |
| **Rose** | `brand-rose` / `l2h-rose` | `--color-rose` | `#D6536D` | Assessments, interviews, secondary status, errors |
| **Pink** | `brand-pink` / `l2h-pink` | `--color-pink` | `#FFA2B6` | Learning tags, L2 level badges, soft highlights |
| **Yellow** | `brand-yellow` / `l2h-yellow` | `--color-yellow` | `#EFB11D` | Progress rings, L3 badges, attention badges |
| **Cream** | `brand-cream` / `l2h-cream` | `--color-cream` | `#EBE9E1` | Dominant page canvas background |
| **Ink** | `brand-ink` / `l2h-ink` | `--color-ink` | `#171714` | Primary typography, `1.5px` borders, offset shadows, dark CTA sections |
| **Paper** | `brand-paper` / `l2h-paper` | `--color-paper` | `#F7F5EF` | Elevated card & modal surfaces, input backgrounds |

## 2. Typography & Scale

- **Display Font:** `Anton`, `Bebas Neue`, `sans-serif` (`--font-display`, `.font-display`, `.font-display-hero`, `.font-display-h1`, `.font-display-h2`, `.font-display-h3`) — uppercase, letter-spacing `0.04em`–`0.05em`.
- **Body Font:** `Inter`, `Manrope`, `sans-serif` (`--font-body`) — letter-spacing `0.025em`, line-height `1.65`.

## 3. Borders, Elevation & Surfaces

- **Borders:** `1.5px solid #171714` (`.editorial-border`, `border-[1.5px] border-brand-ink`).
- **Offset Drop Shadows (Zero soft SaaS blurs):**
  - `shadow-editorial-sm`: `2px 2px 0px #171714`
  - `shadow-editorial`: `3px 3px 0px #171714`
  - `shadow-editorial-hover`: `5px 5px 0px #171714`
  - `shadow-editorial-lg`: `8px 8px 0px #171714`
- **Background Grid:** `.bg-grid-subtle` (`40px x 40px` `rgba(23, 23, 20, 0.04)` lines).
- **Motion:** `150ms`–`400ms`, `cubic-bezier(0.16, 1, 0.3, 1)`, with `@media (prefers-reduced-motion: reduce)` override in `globals.css`.

## 4. Theme Modes

- The existing app implements a **Light Swiss Editorial theme** (`bg-brand-cream text-brand-ink`). No dark mode switcher or dark palette overrides exist in the codebase. Any future optional dark surface accents must preserve `#171714` (ink) and `#F7F5EF` / `#EBE9E1` contrast without replacing the light identity.
