# R4 Evidence — Security, RBAC, Private Resumes & Audit Logs (7 Marks)

- **Source Code**: `apps/api/app/core/auth.py`, `apps/api/app/core/rate_limit.py`, `apps/api/app/domains/r4.py`, `apps/api/app/services/resume_storage.py`, `apps/web/src/middleware.ts`
- **Permission Matrix**: See [SECURITY.md](../../../SECURITY.md)
- **Automated Tests**: `apps/api/tests/test_r4_security_foundation.py`, `apps/api/tests/test_api_comprehensive_pytest.py`, `apps/web/tests/routing/middleware-auth.test.ts`, `apps/web/tests/e2e/public-and-auth.spec.ts`
- **Verified Behavior**: Strict Bearer token verification (`401` when missing/invalid), server-side role enforcement (`403` on self-elevation or cross-user IDOR), private resume storage with 60s HMAC-signed URLs (`allow_admin=False`), sliding-window rate limiting (`429`), and persistent `audit_logs`.
