# Contributing to Learn2Hire 2.0

Thank you for helping improve Learn2Hire 2.0. Please follow these guidelines to keep the codebase reliable, readable, and visually consistent.

## Development Workflow

1. **Preserve the Visual Design System:**
   Keep the existing warm editorial color tokens (`#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF`), fonts (`Anton` + `Inter`), crisp `1.5px` ink borders, and light theme across all new and updated screens.
2. **Keep Secrets Safe:**
   Never commit `.env`, `.env.local`, service-role keys, database passwords, or LLM API keys. Keep public browser values strictly under `NEXT_PUBLIC_*`.
3. **Never Fabricate Data or Execution Results:**
   When a backend service or API key is unconfigured, show an honest message or fallback notice instead of synthetic results.
4. **Comment Complex Code Simply:**
   Include short header comments explaining what non-obvious helpers, API routes, or database rules do and why they exist.

## Pre-PR Verification Checklist

Run these checks from the repository root before opening a pull request:

```bash
npm run typecheck
npm run lint
npx tsx scripts/test-platform-enhancements.ts
npm run test
npm run test:phase0
npm run test:universal
npm run test:practice
npm run test:roadmap
npm run test:master
python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -q
npm run build
```
