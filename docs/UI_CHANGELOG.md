# UI Changelog — Learn2Hire 2.0

## Preserved Visual Identity
- **Locked Palette:** `#E43D12` (orange), `#D6536D` (rose), `#FFA2B6` (pink), `#EFB11D` (yellow), `#EBE9E1` (cream), `#171714` (ink), `#F7F5EF` (paper).
- **Typography:** `Anton` / `Bebas Neue` display + `Inter` body with Swiss Editorial `1.5px` ink borders and solid offset shadows.

## Enhancements Made
1. **React Bits Suite (`apps/web/src/components/reactbits/`):**
   - Added `SplitText`, `BlurText`, `CountUp`, `SpotlightCard`, `TiltedCard`, and `AnimatedList` with `prefers-reduced-motion` (`useReducedMotion()`) support.
   - Applied `SplitText`, `BlurText`, and `SpotlightCard` to Landing Page (`/`), `CountUp` to Dashboard, Analytics, and Leaderboard KPIs, and `TiltedCard` to Career Atlas (`/app/career/atlas`).
2. **21st.dev Cleanup:**
   - Removed unused `UserProfileSidebarDemo` (external demo avatar URL) from `apps/web/src/components/ui/menu.tsx`.
3. **New Navigation & Modules:**
   - Added **AI Career Coach** (`/app/coach`), **Leaderboard** (`/app/leaderboard`), and **Admin Governance** (`/app/admin`) to `PortalSidebar`.
   - Resolved 22 missing/colliding `ROUTES` pages (`/auth/reset-password`, `/app/career/*`, `/app/assessments/*`, `/app/projects/[id]/evaluation`, `/app/skill-proof/public`, `/app/interview/[id]/results`, `/app/analytics/[section]`).
