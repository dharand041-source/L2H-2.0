# Learn-2-Hire 2.0 — Multilingual (i18n) Developer Guide

Learn-2-Hire supports **English (`en`)**, **Telugu (`te`, `తెలుగు`)**, and **Hindi (`hi`, `हिन्दी`)** across static UI, locale-prefixed App Router routes (`/[locale]/...`), and language-aware backend APIs.

---

## 1. Architecture Summary

- **Routing & Configuration**:
  - `apps/web/src/i18n/routing.ts` — defines `SUPPORTED_LOCALES = ['en', 'te', 'hi']`, `LOCALE_LABELS`, and `defaultLocale: 'en'`.
  - `apps/web/src/i18n/navigation.ts` — exports locale-aware `Link`, `useRouter`, `usePathname`, `redirect`, and `getPathname`.
  - `apps/web/src/i18n/request.ts` — loads `apps/web/messages/{locale}.json` with safe English fallback.
  - `apps/web/src/i18n/locale-utils.ts` — locale normalization, persistence (`NEXT_LOCALE` cookie & `l2h_locale`), and `getLocaleHeaders(locale)`.
  - `apps/web/src/i18n/dynamic-labels.ts` — translates fixed platform enum badges (work modes, tracks, priority tags, statuses) safely.
- **Middleware**:
  - `apps/web/src/middleware.ts` runs `next-intl` routing first and passes its response into Supabase `updateSession` (`apps/web/src/lib/supabase/middleware.ts`), keeping `/api/*` and `/auth/callback` unprefixed and preserving localized login redirects and RBAC checks.
- **Fonts**:
  - `Noto Sans Telugu` and `Noto Sans Devanagari` are loaded as script fallback fonts in `apps/web/src/app/layout.tsx` without changing English display or body typography.

---

## 2. Rules When Adding a New Feature

Every user-facing UI component MUST use translation keys instead of hardcoded English strings:

1. Add keys to **all three** dictionaries with identical nesting and `{placeholder}` names:
   - `apps/web/messages/en.json`
   - `apps/web/messages/te.json`
   - `apps/web/messages/hi.json`
2. Use `Link` / `useRouter` / `usePathname` from `@/i18n/navigation` (never bare `next/link` for internal app links).
3. Use `useTranslations('<Namespace>')` in Client Components or `getTranslations('<Namespace>')` in Server Components:

```tsx
'use client';

import { useTranslations, useLocale } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';

export function MyNewFeature() {
  const t = useTranslations('Feature');
  const locale = useLocale();

  const callApi = () =>
    fetch('/api/example', {
      headers: { ...getLocaleHeaders(locale) },
    });

  return (
    <section>
      <h2>{t('title')}</h2>
      <p>{t('description')}</p>
    </section>
  );
}
```

4. For new dynamic FastAPI endpoints returning feedback, recommendations, or AI prompts:
   - Resolve locale via `resolve_request_locale(explicit_locale, x_l2h_locale, accept_language)` from `apps/api/app/core/i18n.py`.
   - Use `get_ai_language_instruction(locale)` in AI prompts and preserve the exact JSON response schema.
   - Never mutate or overwrite stored database job descriptions or user-uploaded resumes in another language.

---

## 3. Automated Validation & Test Commands

Run before committing any UI or backend change:

```bash
# Check en.json, te.json, and hi.json parity (missing keys, extra keys, empty values, placeholders)
npm run validate:i18n

# Frontend Vitest suite (i18n config, language selector, translated UI, middleware auth, API locale)
npm run test --workspace=apps/web

# TypeScript & Lint & Production Build
npm run typecheck --workspace=apps/web
npm run lint --workspace=apps/web
npm run build --workspace=apps/web

# FastAPI Backend Unit & i18n Tests
python -m unittest discover -s apps/api/tests -p "test_*.py"
```
