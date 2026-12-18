# 21st.dev Component Implementation — Learn2Hire 2.0

| Component | File | Integrated In | Adaptation Notes |
|---|---|---|---|
| `UserProfileSidebar` | `components/ui/menu.tsx` | `components/layout/portal-sidebar.tsx` | Adapted to `brand-cream`, `brand-paper`, `brand-orange`, `brand-ink`; removed unused `UserProfileSidebarDemo` external `cdn.21st.dev` demo URL |
| `EditorialTabs` | `components/ui/editorial-tabs.tsx` | `/app/settings` | Accessible `role="tablist"` / `role="tab"` segmented tabs with `framer-motion` indicator and `useReducedMotion()` fallback |
| `TimelineStepper` | `components/ui/timeline-stepper.tsx` | `/app/dashboard` | 8-stage continuous student journey tracker (`Discover -> Get Hired`) driven by live `useCandidateState()` milestones |
