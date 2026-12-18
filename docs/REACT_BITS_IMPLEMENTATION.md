# React Bits Implementation — Learn2Hire 2.0

All components under `apps/web/src/components/reactbits/` are TypeScript + Tailwind + `framer-motion` implementations adapted to Learn2Hire's exact design tokens (`#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF`) with zero WebGL bloat and strict `useReducedMotion()` accessibility support.

| Component | File | Integrated In | Purpose |
|---|---|---|---|
| `SplitText` | `components/reactbits/split-text.tsx` | `/` (`app/page.tsx`) | Staggered editorial headline entrance |
| `BlurText` | `components/reactbits/blur-text.tsx` | `/` (`app/page.tsx`) | Smooth subheadline entrance |
| `CountUp` | `components/reactbits/count-up.tsx` | `/app/dashboard`, `/app/analytics`, `/app/leaderboard` | Smooth numeric KPI interpolation |
| `SpotlightCard` | `components/reactbits/spotlight-card.tsx` | `/` (`app/page.tsx`) | Subtle warm `#E43D12` pointer highlight on editorial cards |
| `TiltedCard` | `components/reactbits/tilted-card.tsx` | `/app/career/atlas` | Subtle `<= 3deg` perspective tilt preserving `1.5px` ink borders |
| `AnimatedList` | `components/reactbits/animated-list.tsx` | `components/reactbits/index.ts` | Reusable staggered list wrapper |
