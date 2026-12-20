# R5 Evidence — English, Telugu, Hindi & Accessibility (5 Marks)

- **Source Code**: `apps/web/messages/{en,te,hi}.json`, `apps/web/src/i18n/{routing,request,navigation,locale-utils}.ts`, `apps/api/app/core/i18n.py`
- **Translation Validation**: `npm run validate:i18n` (`2,951` identical keys verified across `en`, `te`, `hi`)
- **Accessibility & 360px Report**: `reports/accessibility-report.html` (`174` passed `@axe-core/playwright` WCAG 2.1 AA rules across 8 routes; `0` horizontal overflow at `360px` width on `/en`, `/en/careers`, `/en/app/dashboard`, `/en/app/events`)
- **Screenshots**: `docs/screenshots/home-en.png`, `docs/screenshots/mobile-360px.png`, `docs/screenshots/dashboard-en.png`, `docs/screenshots/dashboard-te.png`, `docs/screenshots/dashboard-hi.png`
- **Automated Tests**: `apps/web/tests/i18n/config.test.ts`, `apps/web/tests/translations/completeness.test.ts`, `apps/web/tests/components/{language-selector,translated-ui}.test.tsx`, `apps/api/tests/test_i18n_unittest.py`
