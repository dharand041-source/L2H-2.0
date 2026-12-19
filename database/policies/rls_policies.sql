-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/policies/rls_policies.sql
-- Purpose: Hardened Row Level Security (RLS) covering ALL 51 public tables.
-- Execution Order: 8 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Prerequisite: Run `database/functions/functions.sql` first.
--
-- KEY SECURITY FIXES OVER EXISTING 001–009 MIGRATIONS:
--   1. Fixes Migration 008 crash: `questions` policy uses `status = 'ACTIVE'`
--      (NOT nonexistent `is_active = true`).
--   2. Locks `profiles.role` on INSERT (`role = 'student'`) and UPDATE
--      (`role = public.get_my_role()`) so users cannot self-promote to admin/employer.
--   3. Locks `employer_members.verification_status` (only admins can verify).
--   4. Enables RLS on 4 previously unprotected tables: `question_sources`,
--      `assessment_blueprints`, `resource_providers`, `job_providers`.
--   5. Adds `WITH CHECK` on all user-scoped `FOR ALL` / `UPDATE` policies.
--   6. Preserves intentional public read-only catalogs and public contact form
--      INSERT (documented below).
-- ==============================================================================

-- ==============================================================================
-- 1. ENABLE RLS ON ALL 51 TABLES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_role_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_blueprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_question_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.improvement_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.validation_test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_careers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_coach_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_coach_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. PROFILES (HARDENED AGAINST ROLE ESCALATION)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can read own profile or public profiles" ON public.profiles;
CREATE POLICY "Users can read own profile or public profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR is_public_profile = true OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'student');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = public.get_my_role())
  );

-- Note: No DELETE policy for regular users (profile deletion follows auth.users cascade).

-- ==============================================================================
-- 3. DIRECT USER-OWNED TABLES (`user_id = auth.uid()`)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can manage own education" ON public.education;
CREATE POLICY "Users can manage own education"
  ON public.education FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own experience" ON public.experience;
CREATE POLICY "Users can manage own experience"
  ON public.experience FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own user_skills" ON public.user_skills;
CREATE POLICY "Users can manage own user_skills"
  ON public.user_skills FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own skill_gaps" ON public.skill_gaps;
CREATE POLICY "Users can manage own skill_gaps"
  ON public.skill_gaps FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own assessment_attempts" ON public.assessment_attempts;
CREATE POLICY "Users can manage own assessment_attempts"
  ON public.assessment_attempts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own question history" ON public.user_question_history;
CREATE POLICY "Users can manage own question history"
  ON public.user_question_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Learning paths (keep single clean set of policies matching Migration 001 + 005)
DROP POLICY IF EXISTS "Users can manage own learning_paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can view their own learning paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can insert their own learning paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can update their own learning paths" ON public.learning_paths;
CREATE POLICY "Users can manage own learning_paths"
  ON public.learning_paths FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Practice attempts (keep clean CRUD matching Migration 004)
DROP POLICY IF EXISTS "Users can manage own practice_attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can read own practice attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can insert own practice attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can update own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can read own practice attempts"
  ON public.practice_attempts FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own practice attempts"
  ON public.practice_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own practice attempts"
  ON public.practice_attempts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own project_submissions" ON public.project_submissions;
CREATE POLICY "Users can manage own project_submissions"
  ON public.project_submissions FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own interview_sessions" ON public.interview_sessions;
CREATE POLICY "Users can manage own interview_sessions"
  ON public.interview_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Resume versions (Migration 006)
DROP POLICY IF EXISTS "Users can manage own resume_versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can view own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can create own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can update own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can delete own resume versions" ON public.resume_versions;
CREATE POLICY "Users can view own resume versions"
  ON public.resume_versions FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create own resume versions"
  ON public.resume_versions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own resume versions"
  ON public.resume_versions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own resume versions"
  ON public.resume_versions FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own saved_opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can manage own saved_opportunities"
  ON public.saved_opportunities FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own applications" ON public.applications;
CREATE POLICY "Users can manage own applications"
  ON public.applications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own improvement_plans" ON public.improvement_plans;
CREATE POLICY "Users can manage own improvement_plans"
  ON public.improvement_plans FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own notifications" ON public.notifications;
CREATE POLICY "Users can manage own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own saved_careers" ON public.saved_careers;
CREATE POLICY "Users can manage own saved_careers"
  ON public.saved_careers FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own learning_bookmarks" ON public.learning_bookmarks;
CREATE POLICY "Users can manage own learning_bookmarks"
  ON public.learning_bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own coach conversations" ON public.ai_coach_conversations;
CREATE POLICY "Users can manage own coach conversations"
  ON public.ai_coach_conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 4. CHILD / INDIRECT OWNERSHIP TABLES (Verified via parent FK)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can manage own skill_evidence" ON public.skill_evidence;
CREATE POLICY "Users can manage own skill_evidence"
  ON public.skill_evidence FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_skills u
      WHERE u.id = skill_evidence.user_skill_id AND u.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_skills u
      WHERE u.id = skill_evidence.user_skill_id AND u.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own assessment_answers" ON public.assessment_answers;
CREATE POLICY "Users can manage own assessment_answers"
  ON public.assessment_answers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts a
      WHERE a.id = assessment_answers.attempt_id AND a.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts a
      WHERE a.id = assessment_answers.attempt_id AND a.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Candidates can view their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Candidates can update their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Candidates can insert their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Users can manage own learning_path_items" ON public.learning_path_items;
CREATE POLICY "Users can manage own learning_path_items"
  ON public.learning_path_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.learning_paths lp
      WHERE lp.id = learning_path_items.learning_path_id AND lp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.learning_paths lp
      WHERE lp.id = learning_path_items.learning_path_id AND lp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view evaluations for own submissions" ON public.project_evaluations;
CREATE POLICY "Users can view evaluations for own submissions"
  ON public.project_evaluations FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = project_evaluations.submission_id AND ps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own interview_feedback" ON public.interview_feedback;
CREATE POLICY "Users can manage own interview_feedback"
  ON public.interview_feedback FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view own resume analyses" ON public.resume_analyses;
DROP POLICY IF EXISTS "Users can insert own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can view own resume analyses"
  ON public.resume_analyses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert own resume analyses"
  ON public.resume_analyses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own application events" ON public.application_events;
CREATE POLICY "Users can manage own application events"
  ON public.application_events FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_events.application_id AND a.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_events.application_id AND a.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own coach messages" ON public.ai_coach_messages;
CREATE POLICY "Users can manage own coach messages"
  ON public.ai_coach_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_coach_conversations c
      WHERE c.id = ai_coach_messages.conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_coach_conversations c
      WHERE c.id = ai_coach_messages.conversation_id AND c.user_id = auth.uid()
    )
  );

-- ==============================================================================
-- 5. EMPLOYER MEMBERS & OPPORTUNITY REPORTS (HARDENED)
-- ==============================================================================
DROP POLICY IF EXISTS "Employer members manage own membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can view own employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can request employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can update own employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Admins can manage employer memberships" ON public.employer_members;

CREATE POLICY "Users can view own employer membership"
  ON public.employer_members FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can request employer membership"
  ON public.employer_members FOR INSERT
  WITH CHECK (auth.uid() = user_id AND verification_status = 'PENDING');

CREATE POLICY "Users can update own employer membership"
  ON public.employer_members FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = user_id AND verification_status = 'PENDING')
  );

CREATE POLICY "Admins can manage employer memberships"
  ON public.employer_members FOR DELETE
  USING (public.is_admin());

-- Verified employers can insert opportunities linked to their own employer_member row
DROP POLICY IF EXISTS "Verified employers can insert opportunities" ON public.opportunities;
CREATE POLICY "Verified employers can insert opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.employer_members em
      WHERE em.id = opportunities.posted_by_employer_id
        AND em.user_id = auth.uid()
        AND em.verification_status = 'VERIFIED'
    )
  );

DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.opportunity_reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.opportunity_reports;
DROP POLICY IF EXISTS "Admins can update reports" ON public.opportunity_reports;

CREATE POLICY "Authenticated users can submit reports"
  ON public.opportunity_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_user_id AND status = 'OPEN');

CREATE POLICY "Users can view their own reports"
  ON public.opportunity_reports FOR SELECT
  USING (auth.uid() = reporter_user_id OR public.is_admin());

CREATE POLICY "Admins can update reports"
  ON public.opportunity_reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. QUESTIONS (FIXED: uses `status = 'ACTIVE'`, NOT nonexistent `is_active`)
--    NOTE: To fully protect `correct_answer` from curious authenticated users,
--    avoid selecting `correct_answer` in client code — serve grading server-side.
-- ==============================================================================
DROP POLICY IF EXISTS "Authenticated users can view active questions" ON public.questions;
CREATE POLICY "Authenticated users can view active questions"
  ON public.questions FOR SELECT
  USING (
    public.is_admin()
    OR (auth.role() = 'authenticated' AND COALESCE(status, 'ACTIVE') = 'ACTIVE')
  );

-- ==============================================================================
-- 7. AUDIT LOGS & CONTACT MESSAGES
-- ==============================================================================
DROP POLICY IF EXISTS "Admins can view audit_logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Users can insert own audit_logs" ON public.audit_logs;

CREATE POLICY "Admins can view audit_logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Users can insert own audit_logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Intentional public INSERT for the unauthenticated /contact form (API validates via Zod).
-- Only admins may read or delete submitted contact messages.
DROP POLICY IF EXISTS "Anyone can submit contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can view contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact_messages" ON public.contact_messages;

CREATE POLICY "Anyone can submit contact_messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view contact_messages"
  ON public.contact_messages FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can delete contact_messages"
  ON public.contact_messages FOR DELETE
  USING (public.is_admin());

-- ==============================================================================
-- 8. PUBLIC READ-ONLY CATALOG TABLES (Admin-only writes via service_role/admin)
-- ==============================================================================
DROP POLICY IF EXISTS "Anyone can view career categories" ON public.career_categories;
CREATE POLICY "Anyone can view career categories" ON public.career_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view career roles" ON public.career_roles;
CREATE POLICY "Anyone can view career roles" ON public.career_roles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view competencies" ON public.competencies;
CREATE POLICY "Anyone can view competencies" ON public.competencies FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view skills" ON public.skills;
CREATE POLICY "Anyone can view skills" ON public.skills FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view career role skills" ON public.career_role_skills;
CREATE POLICY "Anyone can view career role skills" ON public.career_role_skills FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view question_sources" ON public.question_sources;
CREATE POLICY "Anyone can view question_sources" ON public.question_sources FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view assessment_blueprints" ON public.assessment_blueprints;
CREATE POLICY "Anyone can view assessment_blueprints" ON public.assessment_blueprints FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view resource_providers" ON public.resource_providers;
CREATE POLICY "Anyone can view resource_providers" ON public.resource_providers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view learning resources" ON public.resources;
CREATE POLICY "Anyone can view learning resources" ON public.resources FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view active practice categories" ON public.practice_categories;
CREATE POLICY "Anyone can view active practice categories" ON public.practice_categories FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can view active practice challenges" ON public.practice_challenges;
CREATE POLICY "Anyone can view active practice challenges" ON public.practice_challenges FOR SELECT USING (COALESCE(status, 'ACTIVE') = 'ACTIVE' OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can view projects" ON public.projects;
CREATE POLICY "Anyone can view projects" ON public.projects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view project_milestones" ON public.project_milestones;
CREATE POLICY "Anyone can view project_milestones" ON public.project_milestones FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view companies" ON public.companies;
CREATE POLICY "Anyone can view companies" ON public.companies FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view company_patterns" ON public.company_patterns;
CREATE POLICY "Anyone can view company_patterns" ON public.company_patterns FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view job_providers" ON public.job_providers;
CREATE POLICY "Anyone can view job_providers" ON public.job_providers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view opportunities" ON public.opportunities;
CREATE POLICY "Anyone can view opportunities" ON public.opportunities FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view verified job snapshots" ON public.job_snapshots;
CREATE POLICY "Public can view verified job snapshots" ON public.job_snapshots FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can read validation test runs" ON public.validation_test_runs;
CREATE POLICY "Anyone can read validation test runs" ON public.validation_test_runs FOR SELECT USING (true);

SELECT 'L2H 2.0 hardened RLS policies applied across all 51 tables.' AS status;
