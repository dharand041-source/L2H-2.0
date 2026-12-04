# Integration Rules — Learn2Hire 2.0

1. **Color & Theme Lock:** Never modify `#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF` in `tokens.ts`, `tailwind.config.ts`, or `globals.css`.
2. **Route Registry Single Source of Truth:** Every `<Link href=...>` and `router.push(...)` must reference `ROUTES` in `apps/web/src/lib/routes.ts`, and every entry in `ROUTES` must resolve to an actual `page.tsx` without dynamic `[slug]`/`[id]` collision.
3. **Secret Hygiene:** AI keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`), `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_SECRET_KEY` must ONLY be read on the server (`apps/api` or Next.js Route Handlers), never prefixed with `NEXT_PUBLIC_`.
4. **Honesty & Anti-Fabrication:**
   - Never fabricate AI responses when no AI key is configured.
   - Never mark assessments, practice tasks, or projects as verified without actual execution/review criteria.
   - Never execute untrusted student code via Node `vm`, `eval`, or `subprocess` on the application server.
   - Distinguish `LOCAL_DEMO` / `DETERMINISTIC_RULE_ENGINE` from `AI_GENERATED` and `HUMAN_VERIFIED`.
5. **Pre-Merge Gate:** Every branch must pass `npm run typecheck`, `npm run lint`, `npm run build`, and `npm run test:master` before merging to `main`.
