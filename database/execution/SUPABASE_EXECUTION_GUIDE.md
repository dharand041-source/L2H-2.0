# L2H 2.0 — Beginner-Friendly Supabase SQL Editor Execution Guide

Follow these exact steps to safely set up your Supabase database using the scripts in `database/`.

---

## 1. Open Your Supabase Project
1. Go to https://supabase.com/dashboard and sign in.
2. Select your L2H 2.0 project (`vhkpvfjtjrtfofytzrtr`).

## 2. Open the SQL Editor
1. In the left sidebar, click **SQL Editor** (the `>_` icon).
2. Click **+ New query** (top left of the SQL Editor panel).

## 3. Run Each Script in This EXACT Order

For each file below: open it in VS Code / your IDE → select all (`Ctrl + A`) → copy (`Ctrl + C`) → paste into a fresh Supabase SQL Editor tab (`Ctrl + V`) → click **Run** (`Ctrl + Enter`).

| Order | File Path | What It Does | Expected Success Output |
| --- | --- | --- | --- |
| **1** | `database/schema/001_extensions.sql` | Enables `uuid-ossp`, `pgcrypto`, and `vector` | Table listing 3 extensions (`pgcrypto`, `uuid-ossp`, `vector`) |
| **2** | `database/schema/002_enums.sql` | Confirms `TEXT + CHECK` domain strategy | `"L2H 2.0 domain strategy verified..."` |
| **3** | `database/schema/003_tables.sql` | Creates/updates all **51 tables** safely | `"L2H 2.0 tables verified/created (51 tables, idempotent)."` |
| **4** | `database/schema/004_relationships.sql` | Adds all FKs, UNIQUEs & updated CHECK constraints | `"L2H 2.0 foreign keys, unique constraints, and check constraints verified."` |
| **5** | `database/schema/005_indexes.sql` | Creates all performance indexes | `"L2H 2.0 performance indexes verified/created."` |
| **6** | `database/functions/functions.sql` | Creates helper & RBAC security functions | `"L2H 2.0 helper functions created/updated."` |
| **7** | `database/triggers/triggers.sql` | Creates `updated_at`, signup, and employer-guard triggers | `"L2H 2.0 triggers created/updated."` |
| **8** | `database/policies/rls_policies.sql` | Enables & hardens RLS on all 51 tables | `"L2H 2.0 hardened RLS policies applied across all 51 tables."` |
| **9** *(Optional)* | `database/storage/storage_setup.sql` | Private `resumes` bucket (commented out by default) | `"Storage setup skipped (optional)..."` |
| **10** | `database/seeds/seed_data.sql` | Inserts safe reference data + default blueprint + 4 missing skills | `"L2H 2.0 seed data applied safely (idempotent)."` |

> **Tip:** Never paste all 10 files at once — run them **one by one** in order so if any error happens, you immediately know which step caused it.

---

## 4. Verify Tables, Relationships & Security

Run these two **read-only** scripts (safe anytime):

1. **`database/validation/database_validation.sql`**
   - Result 1: Every table should show `table_status = OK` (zero `MISSING`).
   - Result 2: Every compatibility column should show `column_status = OK`.
   - Result 3: Foreign keys listed per table.
   - Result 4: 3 extensions shown (`pgcrypto`, `uuid-ossp`, `vector`).
   - Result 5: Triggers listed including `on_auth_user_created` and `trg_protect_employer_verification`.
   - Result 6: Row counts match (e.g., `skills = 13`, `career_roles = 3`, `assessment_blueprints = 1`, `companies = 4`).
2. **`database/validation/security_validation.sql`**
   - Result 1 (RLS disabled tables): **MUST return 0 rows.**
   - Result 2 (RLS enabled with 0 policies): **Should return 0 rows.**
   - Result 3 (Policies using `true`): Should show **only** public read-only catalog tables + `contact_messages` INSERT.
   - Result 5 (`SECURITY DEFINER` functions): Confirm `function_config` shows `search_path=public`.

---

## 5. Inspect Visually in Supabase Dashboard
- **Table Editor** (left sidebar): Browse all 51 tables (`profiles`, `career_roles`, `skills`, `applications`, etc.).
- **Database → Schema Visualizer**: See foreign key relationships visually as a diagram.
- **Authentication → Policies**: Verify green RLS shields appear on all user-sensitive tables.

---

## 6. Common Troubleshooting

| Error Message | Likely Cause & Safe Fix |
| --- | --- |
| `relation "public.xxx" does not exist` | You skipped Step 3 (`003_tables.sql`) or ran scripts out of order. Run Step 3 first. |
| `function public.is_admin() does not exist` | You ran `triggers.sql` or `rls_policies.sql` before Step 6 (`functions.sql`). Run Step 6 first. |
| `type "vector" does not exist` | Step 1 (`001_extensions.sql`) wasn't run, or `vector` is in `extensions` schema. Re-run Step 1. |
| `permission denied for table users` | Make sure you run `triggers.sql` directly inside Supabase Dashboard → SQL Editor (owner role). |
| `duplicate key value violates unique constraint` | Usually means existing manual data conflicts with a new UNIQUE rule — inspect the table before making any changes. |

---

## 7. Verify Your App Connection
1. Make sure `apps/web/.env.local` has your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Restart the frontend dev server (`Ctrl + C`, then `npm run dev` inside `apps/web`).
3. Visit `/auth/signup`, create a test account, and verify:
   - User appears under **Authentication → Users**
   - Profile row automatically appears under **Table Editor → `profiles`** with `role = 'student'`.
4. Visit `/onboarding`, complete setup, and refresh `profiles` to confirm `target_career_slug` and `onboarding_completed = true` saved!

> **Making yourself an Admin (manual, SQL Editor only):**  
> Regular users can never promote themselves via the app. To grant admin access to your own account later:
> ```sql
> UPDATE public.profiles SET role = 'admin' WHERE id = '<YOUR-AUTH-USER-UUID>';
> ```
