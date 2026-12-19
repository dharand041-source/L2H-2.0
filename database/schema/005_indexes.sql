-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/schema/005_indexes.sql
-- Purpose: Complete idempotent performance indexes for all 51 tables
-- Execution Order: 5 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- ==============================================================================

-- Identity, Education & Experience
CREATE INDEX IF NOT EXISTS idx_profiles_target_role ON public.profiles(target_role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_career_track ON public.profiles(career_track);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_public_readiness ON public.profiles(readiness_score DESC) WHERE is_public_profile = true;
CREATE INDEX IF NOT EXISTS idx_education_user_id ON public.education(user_id);
CREATE INDEX IF NOT EXISTS idx_experience_user_id ON public.experience(user_id);

-- Careers & Skills Taxonomy
CREATE INDEX IF NOT EXISTS idx_career_roles_category ON public.career_roles(category_id);
CREATE INDEX IF NOT EXISTS idx_career_roles_track ON public.career_roles(track);
CREATE INDEX IF NOT EXISTS idx_skills_competency ON public.skills(competency_id);
CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_role ON public.career_role_skills(career_role_id);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_skill ON public.career_role_skills(skill_id);

-- User Skills, Evidence & Gaps
CREATE INDEX IF NOT EXISTS idx_user_skills_user ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_skill_evidence_user_skill ON public.skill_evidence(user_skill_id);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_user ON public.skill_gaps(user_id);

-- Questions, Assessments & Anti-Repetition
CREATE INDEX IF NOT EXISTS idx_questions_skill_diff ON public.questions(skill_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions(question_type);
CREATE INDEX IF NOT EXISTS idx_questions_role ON public.questions(career_role_id);
CREATE INDEX IF NOT EXISTS idx_questions_family ON public.questions(question_family);
CREATE INDEX IF NOT EXISTS idx_questions_hash ON public.questions(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_questions_status ON public.questions(status);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_role ON public.assessment_attempts(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_entry_level ON public.assessment_attempts(entry_level);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_role ON public.assessment_attempts(user_id, career_role_id);

CREATE INDEX IF NOT EXISTS idx_assessment_answers_attempt ON public.assessment_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_role ON public.assessment_answers(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_skill ON public.assessment_answers(skill_id);

CREATE INDEX IF NOT EXISTS idx_uqh_user_hash ON public.user_question_history(user_id, normalized_hash);
CREATE INDEX IF NOT EXISTS idx_uqh_user_family ON public.user_question_history(user_id, question_family);
CREATE INDEX IF NOT EXISTS idx_uqh_user_role ON public.user_question_history(user_id, career_role_id);

-- Learning Hub & Roadmap Engine
CREATE INDEX IF NOT EXISTS idx_resources_skill ON public.resources(skill_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_user ON public.learning_paths(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_target_role ON public.learning_paths(target_role_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_path ON public.learning_path_items(learning_path_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_status ON public.learning_path_items(learning_path_id, node_status);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_phase ON public.learning_path_items(learning_path_id, phase_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_id ON public.learning_path_items(node_id);

-- Practice Arena
CREATE INDEX IF NOT EXISTS idx_practice_categories_role ON public.practice_categories(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_categories_order ON public.practice_categories(display_order);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_skill_cat ON public.practice_challenges(skill_id, category);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_role ON public.practice_challenges(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_role_cat ON public.practice_challenges(career_role_id, category_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_hash ON public.practice_challenges(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_family ON public.practice_challenges(question_family);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user ON public.practice_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_role ON public.practice_attempts(user_id, career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_challenge ON public.practice_attempts(challenge_id);

-- Projects
CREATE INDEX IF NOT EXISTS idx_project_milestones_proj ON public.project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_project_submissions_user ON public.project_submissions(user_id);

-- Companies & Interviews
CREATE INDEX IF NOT EXISTS idx_company_patterns_company ON public.company_patterns(company_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON public.interview_sessions(user_id);

-- Resumes & Analyses
CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON public.resume_versions(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_versions_checksum ON public.resume_versions(checksum);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_version ON public.resume_analyses(resume_version_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_score ON public.resume_analyses(compatibility_score DESC);

-- Opportunities, Snapshots, Employer & Reports
CREATE INDEX IF NOT EXISTS idx_opportunities_type ON public.opportunities(employment_type);
CREATE INDEX IF NOT EXISTS idx_opportunities_remote ON public.opportunities(is_remote);
CREATE INDEX IF NOT EXISTS idx_opportunities_posted ON public.opportunities(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_snapshots_active ON public.job_snapshots(is_active, verification_status);
CREATE INDEX IF NOT EXISTS idx_job_snapshots_tamil_nadu ON public.job_snapshots(is_tamil_nadu);
CREATE INDEX IF NOT EXISTS idx_saved_opportunities_user ON public.saved_opportunities(user_id);
CREATE INDEX IF NOT EXISTS idx_employer_members_user ON public.employer_members(user_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_reports_reporter ON public.opportunity_reports(reporter_user_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_reports_status ON public.opportunity_reports(status);

-- Application Tracker & Events
CREATE INDEX IF NOT EXISTS idx_applications_user_status ON public.applications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_user_role ON public.applications(user_id, career_role_slug);
CREATE INDEX IF NOT EXISTS idx_applications_user_applied ON public.applications(user_id, applied_date);
CREATE INDEX IF NOT EXISTS idx_applications_updated ON public.applications(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_events_app ON public.application_events(application_id);
CREATE INDEX IF NOT EXISTS idx_application_events_app_time ON public.application_events(application_id, event_timestamp DESC);

-- Improvement, Notifications, Audit & Validation
CREATE INDEX IF NOT EXISTS idx_improvement_plans_user ON public.improvement_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_validation_test_runs_test_id ON public.validation_test_runs(test_id);
CREATE INDEX IF NOT EXISTS idx_validation_test_runs_status ON public.validation_test_runs(status);

-- Migration 008 Modules
CREATE INDEX IF NOT EXISTS idx_saved_careers_user ON public.saved_careers(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_bookmarks_user ON public.learning_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_coach_conversations_user ON public.ai_coach_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_coach_messages_conv ON public.ai_coach_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON public.contact_messages(created_at DESC);

SELECT 'L2H 2.0 performance indexes verified/created.' AS status;
