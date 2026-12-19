/**
 * LEARN-2-HIRE 2.0 — R2 TypeScript Skill Intelligence & 60/20/20 Matching Engine
 *
 * Mirrors the Python FastAPI `app.r2` package (`skill_catalog`, `matching_engine`,
 * `learning_engine`, `career_roles`) so Next.js Route Handlers and frontend views
 * stay 100% functional both when FastAPI is running and in standalone Vercel mode.
 */

export interface R2CanonicalSkill {
  skill_id: string;
  canonical_name: string;
  category: string;
  aliases: string[];
  related_skills: string[];
}

export interface R2ExtractedSkill {
  skill_id: string;
  canonical_name: string;
  original_text: string;
  category: string;
  source_type: 'RESUME' | 'MANUAL' | 'ASSESSMENT' | 'PRACTICE' | 'JOB_DESCRIPTION';
  extraction_method: string;
  confidence: number;
  supporting_text: string;
  evidence_location: string;
  is_confirmed: boolean;
}

export interface R2SkillGapItem {
  rank: number;
  skill_id: string;
  skill_name: string;
  requirement_type: 'REQUIRED' | 'PREFERRED';
  priority: 'CRITICAL' | 'RECOMMENDED';
  why_required: string;
  requirement_satisfied: string;
  what_to_learn: string;
  recommended_resource: {
    title: string | null;
    provider: string | null;
    url: string | null;
    is_free?: boolean;
    status: 'AVAILABLE' | 'RESOURCE_NEEDED';
    note?: string;
  };
}

export interface R2JobMatchResult {
  job_id: string;
  job_title: string;
  company_name: string;
  location?: string;
  work_mode?: string;
  employment_type?: string;
  source_name?: string;
  availability_status?: string;
  last_verified_at?: string;
  original_application_url?: string;
  status: 'MATCHED' | 'INSUFFICIENT_DATA';
  insufficient_data: boolean;
  match_score: number | null;
  fit_label: 'GOOD_FIT' | 'POOR_FIT' | 'INSUFFICIENT_DATA';
  fit_tier?: 'EXCELLENT_FIT' | 'GOOD_FIT' | 'MODERATE_FIT' | 'LOW_FIT';
  weights: { required: number; preferred: number; related: number; base_model?: string };
  breakdown: {
    required_score: number;
    preferred_score: number;
    related_score: number;
    required_matched_count?: number;
    required_total_count?: number;
    preferred_matched_count?: number;
    preferred_total_count?: number;
    related_matched_count?: number;
    related_total_count?: number;
  };
  matched_skills: string[];
  matched_skill_names: string[];
  missing_required_skills: string[];
  missing_required_skill_names: string[];
  missing_preferred_skills: string[];
  missing_preferred_skill_names: string[];
  top_three_missing_skills: R2SkillGapItem[];
  explanation: string;
  note?: string;
  disclaimer: string;
}

export const R2_REVIEW_CATEGORIES = [
  'Programming',
  'Data Science',
  'Artificial Intelligence',
  'Web Development',
  'Databases',
  'Cloud and DevOps',
  'Tools and Frameworks',
] as const;

export type R2ReviewCategory = (typeof R2_REVIEW_CATEGORIES)[number];

export interface R2ParsedEducationItem {
  degree?: string;
  institution?: string;
  fieldOfStudy?: string;
  startYear?: number;
  endYear?: number;
  grade?: string;
}

export interface R2ParsedExperienceItem {
  title?: string;
  company?: string;
  description?: string;
  technologies?: Array<string | { name?: string; title?: string }>;
  technologiesUsed?: string[];
  yearsEstimated?: number;
}

export interface R2ParsedProjectItem {
  title?: string;
  description?: string;
  technologies?: Array<string | { name?: string; title?: string }>;
  hasAuditableMetrics?: boolean;
}

export interface R2ResumeParseMeta {
  ok?: boolean;
  status?: 'PARSED' | 'NEEDS_OCR' | 'EMPTY' | 'CORRUPTED' | 'UNSUPPORTED' | 'UNAVAILABLE' | string;
  file_name?: string;
  file_type?: string;
  file_size_bytes?: number;
  extractor?: string;
  is_duplicate?: boolean;
  needs_ocr?: boolean;
  checksum?: string;
  contact?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    linkedIn?: string | null;
    github?: string | null;
  };
  education?: Array<string | R2ParsedEducationItem>;
  experience?: Array<string | R2ParsedExperienceItem>;
  projects?: Array<string | R2ParsedProjectItem>;
  certifications?: string[];
  total_years_experience?: number;
}

export function getSafeEducationLabel(item: string | R2ParsedEducationItem | null | undefined): string {
  if (!item) return '';
  if (typeof item === 'string') return item;
  const parts = [item.degree, item.fieldOfStudy, item.institution].filter(
    (p): p is string => typeof p === 'string' && p.trim().length > 0 && p !== 'Parsed from Resume'
  );
  return parts.join(' — ') || item.degree || 'Academic Qualification';
}

export function getSafeExperienceTitle(item: string | R2ParsedExperienceItem | null | undefined): string {
  if (!item) return '';
  if (typeof item === 'string') return item;
  const title = item.title || item.description || 'Experience Entry';
  return item.company ? `${title} @ ${item.company}` : title;
}

export function getSafeProjectTitle(item: string | R2ParsedProjectItem | null | undefined): {
  title: string;
  description: string;
} {
  if (!item) return { title: 'Project', description: '' };
  if (typeof item === 'string') return { title: item, description: '' };
  return {
    title: item.title || 'Project',
    description: item.description || '',
  };
}

export function getSafeTechnologiesList(
  techs: Array<string | { name?: string; title?: string } | null | undefined> | undefined | null
): string[] {
  if (!Array.isArray(techs)) return [];
  return techs
    .map((t) => {
      if (!t) return '';
      if (typeof t === 'string') return t.trim();
      return String(t.name || t.title || '').trim();
    })
    .filter(Boolean);
}

export function mapSkillToReviewCategory(categoryRaw: string, skillId?: string): R2ReviewCategory {
  const cat = (categoryRaw || '').toLowerCase();
  const id = (skillId || '').toLowerCase();
  if (cat === 'programming_language') return 'Programming';
  if (cat === 'machine_learning' || id === 'nlp' || id === 'pytorch' || id === 'tensorflow' || id === 'scikit-learn') {
    return 'Artificial Intelligence';
  }
  if (cat === 'data_science' || cat === 'data_analytics') return 'Data Science';
  if (cat === 'database') return 'Databases';
  if (cat === 'cloud_platform' || cat === 'devops') return 'Cloud and DevOps';
  if (cat === 'web_development' || ['react', 'next.js', 'node.js', 'tailwind-css'].includes(id)) {
    return 'Web Development';
  }
  return 'Tools and Frameworks';
}

export interface R2CoreRoleDefinition {
  role_slug: string;
  role_title: string;
  description: string;
  required_skills: string[];
  preferred_skills: string[];
  related_skills: string[];
  job_categories: string[];
}

export const R2_CORE_CAREER_ROLES: R2CoreRoleDefinition[] = [
  {
    role_slug: 'ai-ml-engineer',
    role_title: 'AI / ML Engineer',
    description: 'Designs, trains, evaluates, and deploys machine learning, NLP, and LLM-powered production systems.',
    required_skills: ['python', 'machine-learning', 'scikit-learn', 'sql', 'docker'],
    preferred_skills: ['pytorch', 'nlp', 'fastapi', 'aws', 'model-deployment'],
    related_skills: ['pandas', 'numpy', 'statistics', 'prompt-engineering', 'embeddings', 'git'],
    job_categories: ['AI & Machine Learning', 'Applied AI', 'MLOps'],
  },
  {
    role_slug: 'data-analyst',
    role_title: 'Data Analyst',
    description: 'Transforms structured business and product datasets into SQL queries, KPI dashboards, and statistical insights.',
    required_skills: ['sql', 'python', 'pandas', 'data-cleaning', 'data-visualization', 'statistics'],
    preferred_skills: ['excel', 'postgresql', 'git'],
    related_skills: ['numpy', 'machine-learning'],
    job_categories: ['Data Analytics', 'Business Intelligence'],
  },
  {
    role_slug: 'python-developer',
    role_title: 'Python Developer',
    description: 'Builds backend services, automation pipelines, APIs, and data-processing scripts in Python.',
    required_skills: ['python', 'rest-api', 'sql', 'git', 'pytest'],
    preferred_skills: ['fastapi', 'postgresql', 'docker', 'linux'],
    related_skills: ['ci-cd', 'aws'],
    job_categories: ['Python Engineering', 'Backend Services'],
  },
  {
    role_slug: 'data-scientist',
    role_title: 'Data Scientist',
    description: 'Applies statistical modeling, experimentation, feature engineering, and ML algorithms to solve analytical problems.',
    required_skills: ['python', 'sql', 'pandas', 'statistics', 'machine-learning', 'scikit-learn'],
    preferred_skills: ['data-cleaning', 'nlp', 'data-visualization', 'numpy'],
    related_skills: ['pytorch', 'tensorflow', 'deep-learning', 'aws'],
    job_categories: ['Data Science', 'Predictive Modeling'],
  },
  {
    role_slug: 'full-stack-developer',
    role_title: 'Full-Stack Developer',
    description: 'Delivers end-to-end web products combining TypeScript/React UIs, backend APIs, relational databases, and deployment.',
    required_skills: ['javascript', 'typescript', 'react', 'node.js', 'sql', 'rest-api', 'git'],
    preferred_skills: ['next.js', 'postgresql', 'docker', 'tailwind-css', 'authentication'],
    related_skills: ['python', 'fastapi', 'ci-cd', 'test-automation', 'html', 'css'],
    job_categories: ['Full-Stack Engineering', 'Web Engineering'],
  },
  {
    role_slug: 'cloud-engineer',
    role_title: 'Cloud Engineer',
    description: 'Provisions, secures, automates, and monitors cloud infrastructure, containers, and CI/CD pipelines.',
    required_skills: ['aws', 'linux', 'docker', 'ci-cd', 'git'],
    preferred_skills: ['kubernetes', 'terraform', 'python', 'authentication'],
    related_skills: ['gcp', 'azure', 'sql', 'rest-api', 'system-design'],
    job_categories: ['Cloud Engineering', 'DevOps', 'SRE'],
  },
  {
    role_slug: 'backend-developer',
    role_title: 'Backend Developer',
    description: 'Architects resilient REST/GraphQL APIs, authentication, caching, and PostgreSQL/SQL data models.',
    required_skills: ['python', 'fastapi', 'rest-api', 'sql', 'postgresql', 'git'],
    preferred_skills: ['docker', 'authentication', 'pytest', 'redis'],
    related_skills: ['node.js', 'linux', 'ci-cd', 'system-design'],
    job_categories: ['Backend Engineering', 'API Engineering'],
  },
  {
    role_slug: 'frontend-developer',
    role_title: 'Frontend Developer',
    description: 'Builds accessible, responsive, high-performance web applications with React, TypeScript, and modern CSS.',
    required_skills: ['javascript', 'typescript', 'react', 'html', 'css', 'rest-api', 'git'],
    preferred_skills: ['next.js', 'tailwind-css', 'responsive-design', 'accessibility'],
    related_skills: ['test-automation', 'node.js'],
    job_categories: ['Frontend Engineering', 'UI Engineering'],
  },
  {
    role_slug: 'data-engineer',
    role_title: 'Data Engineer',
    description: 'Builds reliable batch and streaming ETL pipelines, data warehouses, and clean analytical schemas.',
    required_skills: ['python', 'sql', 'postgresql', 'data-cleaning', 'data-engineering'],
    preferred_skills: ['aws', 'docker', 'linux', 'git'],
    related_skills: ['pandas', 'ci-cd', 'pytest', 'mongodb'],
    job_categories: ['Data Engineering', 'ETL & Pipelines'],
  },
  {
    role_slug: 'software-engineer',
    role_title: 'Software Engineer',
    description: 'Designs, tests, and maintains reliable software systems across algorithms, APIs, databases, and version control.',
    required_skills: ['python', 'javascript', 'sql', 'rest-api', 'git', 'system-design'],
    preferred_skills: ['typescript', 'docker', 'pytest', 'ci-cd'],
    related_skills: ['java', 'c++', 'linux', 'react', 'postgresql'],
    job_categories: ['Software Engineering', 'Systems Development'],
  },
];

export interface R2RoleRecommendation {
  role: R2CoreRoleDefinition;
  matchedRequired: string[];
  matchedPreferred: string[];
  missingRequired: string[];
  missingPreferred: string[];
  suitabilityReason: string;
  compatibilityRankScore: number; // deterministic internal sort score (matched coverage)
}

export function recommendCareerRolesTS(confirmedSkillsRaw: string[]): {
  insufficientData: boolean;
  recommendations: R2RoleRecommendation[];
} {
  const skillSet = new Set(
    confirmedSkillsRaw
      .map((raw) => {
        const tok = normalizeSkillTokenTS(raw);
        return tok ? tok.skill_id : raw.trim().toLowerCase().replace(/\s+/g, '-');
      })
      .filter(Boolean)
  );

  const toName = (sid: string) => SKILL_MAP.get(sid)?.canonical_name || sid;

  const recs: R2RoleRecommendation[] = R2_CORE_CAREER_ROLES.map((role) => {
    const matchedReqIds = role.required_skills.filter((s) => skillSet.has(s));
    const matchedPrefIds = role.preferred_skills.filter((s) => skillSet.has(s));
    const missingReqIds = role.required_skills.filter((s) => !skillSet.has(s));
    const missingPrefIds = role.preferred_skills.filter((s) => !skillSet.has(s));

    const reqCoverage = role.required_skills.length > 0 ? matchedReqIds.length / role.required_skills.length : 0;
    const prefCoverage = role.preferred_skills.length > 0 ? matchedPrefIds.length / role.preferred_skills.length : 0;
    const rankScore = Math.round((reqCoverage * 75 + prefCoverage * 25) * 10) / 10;

    const matchedNames = [...matchedReqIds, ...matchedPrefIds].map(toName);
    const suitabilityReason =
      matchedNames.length > 0
        ? `Confirmed profile evidence matches ${matchedReqIds.length} of ${role.required_skills.length} required skills (${matchedNames.slice(0, 4).join(', ')}).`
        : `No direct overlap found yet with ${role.role_title} required skills; explore if transitioning into this track.`;

    return {
      role,
      matchedRequired: matchedReqIds.map(toName),
      matchedPreferred: matchedPrefIds.map(toName),
      missingRequired: missingReqIds.map(toName),
      missingPreferred: missingPrefIds.map(toName),
      suitabilityReason,
      compatibilityRankScore: rankScore,
    };
  }).sort((a, b) => b.compatibilityRankScore - a.compatibilityRankScore);

  return {
    insufficientData: skillSet.size < 2,
    recommendations: recs,
  };
}

export interface R2DetailedMissingSkillExplanation {
  skill_id: string;
  skill_name: string;
  kind: 'REQUIRED' | 'PREFERRED';
  priority: 'CRITICAL' | 'RECOMMENDED';
  whatItMeans: string;
  whyItMatters: string;
  whyNeededForRole: string;
  prerequisites: string[];
  resource: {
    title: string | null;
    provider: string | null;
    url: string | null;
    action: string;
    estimatedHours: number | null;
    status: 'AVAILABLE' | 'RESOURCE_NEEDED';
  };
}

export interface R2RoleSkillComparison {
  role: R2CoreRoleDefinition;
  possessedSkills: Array<{ skill_id: string; skill_name: string; kind: 'REQUIRED' | 'PREFERRED' }>;
  missingRequired: R2DetailedMissingSkillExplanation[];
  preferredSkillsStatus: Array<{
    skill_id: string;
    skill_name: string;
    possessed: boolean;
    explanation: R2DetailedMissingSkillExplanation;
  }>;
}

const PREREQUISITES_BY_SKILL: Record<string, string[]> = {
  'next.js': ['JavaScript', 'React'],
  react: ['HTML', 'CSS', 'JavaScript'],
  typescript: ['JavaScript'],
  fastapi: ['Python', 'REST API'],
  'scikit-learn': ['Python', 'Pandas', 'Statistics'],
  'machine-learning': ['Python', 'Statistics'],
  'deep-learning': ['Python', 'Machine Learning'],
  pytorch: ['Python', 'Deep Learning'],
  tensorflow: ['Python', 'Deep Learning'],
  nlp: ['Python', 'Machine Learning'],
  'model-deployment': ['Python', 'FastAPI', 'Docker'],
  kubernetes: ['Linux', 'Docker'],
  terraform: ['Linux', 'AWS'],
  postgresql: ['SQL'],
  pandas: ['Python'],
  'data-engineering': ['Python', 'SQL'],
  'ci-cd': ['Git'],
};

export function buildDetailedSkillGapAnalysisTS(
  confirmedSkillsRaw: string[],
  roleSlug: string
): R2RoleSkillComparison {
  const role =
    R2_CORE_CAREER_ROLES.find((r) => r.role_slug === roleSlug) || R2_CORE_CAREER_ROLES[0];
  const skillSet = new Set(
    confirmedSkillsRaw
      .map((raw) => {
        const tok = normalizeSkillTokenTS(raw);
        return tok ? tok.skill_id : raw.trim().toLowerCase().replace(/\s+/g, '-');
      })
      .filter(Boolean)
  );
  const toName = (sid: string) => SKILL_MAP.get(sid)?.canonical_name || sid;

  const makeDetail = (sid: string, kind: 'REQUIRED' | 'PREFERRED'): R2DetailedMissingSkillExplanation => {
    const name = toName(sid);
    const res = R2_LEARNING_RESOURCES[sid];
    const prereqs = PREREQUISITES_BY_SKILL[sid] || [];
    return {
      skill_id: sid,
      skill_name: name,
      kind,
      priority: kind === 'REQUIRED' ? 'CRITICAL' : 'RECOMMENDED',
      whatItMeans: `${name} is a canonical ${SKILL_MAP.get(sid)?.category.replace(/_/g, ' ') || 'technical'} competency used in modern engineering teams.`,
      whyItMatters: `Practicing ${name} unlocks reliable implementation, debugging, and technical evaluation readiness.`,
      whyNeededForRole: `Identified as a ${kind.toLowerCase()} capability for ${role.role_title}: ${role.description}`,
      prerequisites: prereqs,
      resource: res
        ? {
            title: res.title,
            provider: res.provider,
            url: res.url,
            action: res.step_action,
            estimatedHours: res.estimated_hours,
            status: 'AVAILABLE',
          }
        : {
            title: null,
            provider: null,
            url: null,
            action: `Complete a focused hands-on exercise applying ${name} inside a ${role.role_title} task.`,
            estimatedHours: null,
            status: 'RESOURCE_NEEDED',
          },
    };
  };

  const possessedSkills: R2RoleSkillComparison['possessedSkills'] = [];
  const missingRequired: R2DetailedMissingSkillExplanation[] = [];

  for (const sid of role.required_skills) {
    if (skillSet.has(sid)) {
      possessedSkills.push({ skill_id: sid, skill_name: toName(sid), kind: 'REQUIRED' });
    } else {
      missingRequired.push(makeDetail(sid, 'REQUIRED'));
    }
  }

  const preferredSkillsStatus: R2RoleSkillComparison['preferredSkillsStatus'] = [];
  for (const sid of role.preferred_skills) {
    const possessed = skillSet.has(sid);
    if (possessed) {
      possessedSkills.push({ skill_id: sid, skill_name: toName(sid), kind: 'PREFERRED' });
    }
    preferredSkillsStatus.push({
      skill_id: sid,
      skill_name: toName(sid),
      possessed,
      explanation: makeDetail(sid, 'PREFERRED'),
    });
  }

  return {
    role,
    possessedSkills,
    missingRequired,
    preferredSkillsStatus,
  };
}

export type R2LearningLevelNumber = 1 | 2 | 3 | 4 | 5;

export interface R2FiveLevelStep {
  step_id: string;
  level: R2LearningLevelNumber;
  levelTitle: string;
  skill_id: string;
  topic: string;
  explanation: string;
  priority: 'CRITICAL' | 'RECOMMENDED' | 'READINESS';
  prerequisites: string[];
  resourceTitle: string | null;
  resourceProvider: string | null;
  resourceUrl: string | null;
  resourceStatus: 'AVAILABLE' | 'RESOURCE_NEEDED';
  practicalTask: string;
  estimatedHours: number | null;
  completed: boolean;
}

export function buildFiveLevelLearningPathTS(
  comparison: R2RoleSkillComparison,
  completedStepIds: string[] = []
): R2FiveLevelStep[] {
  const doneSet = new Set(completedStepIds);
  const steps: R2FiveLevelStep[] = [];
  const seenSkills = new Set<string>();

  const missingReq = comparison.missingRequired;
  const missingPref = comparison.preferredSkillsStatus.filter((p) => !p.possessed).map((p) => p.explanation);

  const pushStep = (
    detail: R2DetailedMissingSkillExplanation,
    level: R2LearningLevelNumber,
    levelTitle: string,
    practicalOverride?: string
  ) => {
    if (seenSkills.has(detail.skill_id)) return;
    seenSkills.add(detail.skill_id);
    const stepId = `r2-lvl${level}-${detail.skill_id}`;
    steps.push({
      step_id: stepId,
      level,
      levelTitle,
      skill_id: detail.skill_id,
      topic: detail.skill_name,
      explanation: detail.whyNeededForRole,
      priority: detail.priority,
      prerequisites: detail.prerequisites,
      resourceTitle: detail.resource.title,
      resourceProvider: detail.resource.provider,
      resourceUrl: detail.resource.url,
      resourceStatus: detail.resource.status,
      practicalTask: practicalOverride || detail.resource.action,
      estimatedHours: detail.resource.estimatedHours,
      completed: doneSet.has(stepId) || doneSet.has(`r2-step-${detail.skill_id}`),
    });
  };

  // Level 1: Fundamentals (missing foundational languages, git, html, css, sql, linux, statistics)
  const fundamentalIds = new Set(['python', 'javascript', 'html', 'css', 'sql', 'git', 'linux', 'statistics']);
  missingReq
    .filter((m) => fundamentalIds.has(m.skill_id))
    .forEach((m) => pushStep(m, 1, 'LEVEL 1 — FUNDAMENTALS'));

  // Level 2: Core Technical Skills (remaining missing required skills)
  missingReq
    .filter((m) => !fundamentalIds.has(m.skill_id))
    .forEach((m) => pushStep(m, 2, 'LEVEL 2 — CORE TECHNICAL SKILLS'));

  // Level 3: Practical Application (applied project task tying target role skills together)
  const practiceLead = missingReq[0] || comparison.preferredSkillsStatus[0]?.explanation;
  if (practiceLead) {
    const pracId = `r2-lvl3-project-${comparison.role.role_slug}`;
    steps.push({
      step_id: pracId,
      level: 3,
      levelTitle: 'LEVEL 3 — PRACTICAL APPLICATION',
      skill_id: `project-${comparison.role.role_slug}`,
      topic: `${comparison.role.role_title} Portfolio Mini-Project`,
      explanation: `Apply your confirmed skills alongside ${missingReq.slice(0, 2).map((m) => m.skill_name).join(' & ') || 'core tools'} in a measurable deliverable.`,
      priority: 'RECOMMENDED',
      prerequisites: missingReq.slice(0, 2).map((m) => m.skill_name),
      resourceTitle: null,
      resourceProvider: null,
      resourceUrl: null,
      resourceStatus: 'RESOURCE_NEEDED',
      practicalTask: `Build and document one end-to-end repository solving a ${comparison.role.role_title} use case with automated checks.`,
      estimatedHours: 8,
      completed: doneSet.has(pracId),
    });
  }

  // Level 4: Advanced Skills (missing preferred skills)
  missingPref.forEach((m) => pushStep(m, 4, 'LEVEL 4 — ADVANCED SKILLS'));

  // Level 5: Career Readiness
  const readyStepId = `r2-lvl5-readiness-${comparison.role.role_slug}`;
  steps.push({
    step_id: readyStepId,
    level: 5,
    levelTitle: 'LEVEL 5 — CAREER READINESS',
    skill_id: `readiness-${comparison.role.role_slug}`,
    topic: `Role Interview & Resume Calibration (${comparison.role.role_title})`,
    explanation: `Align your confirmed skill profile, CV bullet evidence, and job-match comparison for ${comparison.role.role_title} openings.`,
    priority: 'READINESS',
    prerequisites: ['Levels 1–4 Complete or Active'],
    resourceTitle: null,
    resourceProvider: null,
    resourceUrl: null,
    resourceStatus: 'RESOURCE_NEEDED',
    practicalTask: 'Review job matches in My Job Matches and verify project evidence before applying.',
    estimatedHours: 3,
    completed: doneSet.has(readyStepId),
  });

  return steps;
}

export const R2_CANONICAL_SKILLS: R2CanonicalSkill[] = [
  { skill_id: 'python', canonical_name: 'Python', category: 'programming_language', aliases: ['python', 'python programming', 'python3', 'py'], related_skills: ['fastapi', 'django', 'flask', 'pandas', 'scikit-learn'] },
  { skill_id: 'javascript', canonical_name: 'JavaScript', category: 'programming_language', aliases: ['javascript', 'js', 'ecmascript', 'es6', 'es6+'], related_skills: ['typescript', 'react', 'node.js', 'html', 'css'] },
  { skill_id: 'typescript', canonical_name: 'TypeScript', category: 'programming_language', aliases: ['typescript', 'ts'], related_skills: ['javascript', 'react', 'next.js', 'node.js'] },
  { skill_id: 'sql', canonical_name: 'SQL', category: 'database', aliases: ['sql', 'structured query language', 'sql & relational dbs', 't-sql', 'pl/sql'], related_skills: ['postgresql', 'mysql', 'data-cleaning', 'data-visualization'] },
  { skill_id: 'java', canonical_name: 'Java', category: 'programming_language', aliases: ['java', 'core java', 'jdk'], related_skills: ['spring-boot', 'rest-api', 'microservices'] },
  { skill_id: 'c++', canonical_name: 'C++', category: 'programming_language', aliases: ['c++', 'cpp'], related_skills: ['linux', 'system-design'] },
  { skill_id: 'html', canonical_name: 'HTML', category: 'web_development', aliases: ['html', 'html5', 'semantic html'], related_skills: ['css', 'javascript', 'responsive-design', 'accessibility'] },
  { skill_id: 'css', canonical_name: 'CSS', category: 'web_development', aliases: ['css', 'css3', 'sass', 'scss'], related_skills: ['html', 'tailwind-css', 'responsive-design'] },
  { skill_id: 'tailwind-css', canonical_name: 'Tailwind CSS', category: 'framework', aliases: ['tailwind', 'tailwind css', 'tailwindcss'], related_skills: ['css', 'html', 'responsive-design', 'react'] },
  { skill_id: 'react', canonical_name: 'React', category: 'framework', aliases: ['react', 'reactjs', 'react.js', 'react hooks'], related_skills: ['javascript', 'typescript', 'next.js', 'redux'] },
  { skill_id: 'next.js', canonical_name: 'Next.js', category: 'framework', aliases: ['next.js', 'nextjs'], related_skills: ['react', 'typescript', 'node.js', 'rest-api'] },
  { skill_id: 'node.js', canonical_name: 'Node.js', category: 'framework', aliases: ['node.js', 'nodejs', 'node js', 'express', 'express.js'], related_skills: ['javascript', 'typescript', 'rest-api', 'postgresql'] },
  { skill_id: 'fastapi', canonical_name: 'FastAPI', category: 'framework', aliases: ['fastapi', 'fast-api'], related_skills: ['python', 'rest-api', 'postgresql'] },
  { skill_id: 'rest-api', canonical_name: 'REST API', category: 'software_engineering', aliases: ['rest api', 'rest apis', 'restful api', 'restful apis', 'openapi', 'swagger'], related_skills: ['fastapi', 'node.js', 'graphql', 'authentication'] },
  { skill_id: 'postgresql', canonical_name: 'PostgreSQL', category: 'database', aliases: ['postgresql', 'postgresql database', 'postgres', 'psql', 'pgvector'], related_skills: ['sql', 'mysql', 'redis', 'fastapi'] },
  { skill_id: 'mysql', canonical_name: 'MySQL', category: 'database', aliases: ['mysql'], related_skills: ['sql', 'postgresql'] },
  { skill_id: 'mongodb', canonical_name: 'MongoDB', category: 'database', aliases: ['mongodb', 'mongo', 'nosql'], related_skills: ['node.js', 'postgresql', 'redis'] },
  { skill_id: 'redis', canonical_name: 'Redis', category: 'database', aliases: ['redis', 'caching'], related_skills: ['postgresql', 'docker', 'fastapi'] },
  { skill_id: 'aws', canonical_name: 'AWS', category: 'cloud_platform', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'aws lambda'], related_skills: ['docker', 'kubernetes', 'terraform', 'linux'] },
  { skill_id: 'azure', canonical_name: 'Azure', category: 'cloud_platform', aliases: ['azure', 'microsoft azure'], related_skills: ['aws', 'gcp', 'docker'] },
  { skill_id: 'gcp', canonical_name: 'GCP', category: 'cloud_platform', aliases: ['gcp', 'google cloud', 'google cloud platform'], related_skills: ['aws', 'azure', 'docker'] },
  { skill_id: 'docker', canonical_name: 'Docker', category: 'devops', aliases: ['docker', 'docker & deployment', 'containerization', 'containers'], related_skills: ['kubernetes', 'linux', 'ci-cd', 'aws'] },
  { skill_id: 'kubernetes', canonical_name: 'Kubernetes', category: 'devops', aliases: ['kubernetes', 'k8s'], related_skills: ['docker', 'aws', 'terraform', 'linux'] },
  { skill_id: 'terraform', canonical_name: 'Terraform', category: 'devops', aliases: ['terraform', 'infrastructure as code', 'iac'], related_skills: ['aws', 'kubernetes', 'docker'] },
  { skill_id: 'linux', canonical_name: 'Linux', category: 'devops', aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'], related_skills: ['docker', 'aws', 'ci-cd', 'git'] },
  { skill_id: 'ci-cd', canonical_name: 'CI/CD', category: 'devops', aliases: ['ci/cd', 'cicd', 'ci cd', 'github actions', 'jenkins'], related_skills: ['docker', 'git', 'pytest'] },
  { skill_id: 'machine-learning', canonical_name: 'Machine Learning', category: 'machine_learning', aliases: ['machine learning', 'ml', 'supervised learning'], related_skills: ['scikit-learn', 'python', 'deep-learning', 'statistics', 'model-deployment'] },
  { skill_id: 'deep-learning', canonical_name: 'Deep Learning', category: 'machine_learning', aliases: ['deep learning', 'neural networks'], related_skills: ['pytorch', 'tensorflow', 'machine-learning'] },
  { skill_id: 'pytorch', canonical_name: 'PyTorch', category: 'library', aliases: ['pytorch', 'torch'], related_skills: ['deep-learning', 'machine-learning', 'python'] },
  { skill_id: 'tensorflow', canonical_name: 'TensorFlow', category: 'library', aliases: ['tensorflow', 'keras'], related_skills: ['deep-learning', 'machine-learning', 'python'] },
  { skill_id: 'scikit-learn', canonical_name: 'Scikit-Learn', category: 'library', aliases: ['scikit-learn', 'scikit learn', 'sklearn'], related_skills: ['machine-learning', 'python', 'pandas', 'numpy'] },
  { skill_id: 'nlp', canonical_name: 'NLP', category: 'machine_learning', aliases: ['nlp', 'natural language processing', 'spacy'], related_skills: ['machine-learning', 'python', 'prompt-engineering', 'embeddings'] },
  { skill_id: 'prompt-engineering', canonical_name: 'Prompt Engineering', category: 'machine_learning', aliases: ['prompt engineering', 'llm', 'llms', 'large language models', 'generative ai'], related_skills: ['nlp', 'embeddings', 'python'] },
  { skill_id: 'embeddings', canonical_name: 'Embeddings & RAG', category: 'machine_learning', aliases: ['embeddings', 'rag', 'vector search', 'langchain'], related_skills: ['nlp', 'prompt-engineering', 'postgresql'] },
  { skill_id: 'model-deployment', canonical_name: 'Model Deployment', category: 'machine_learning', aliases: ['model deployment', 'mlops', 'model serving'], related_skills: ['docker', 'fastapi', 'aws', 'machine-learning'] },
  { skill_id: 'pandas', canonical_name: 'Pandas', category: 'data_science', aliases: ['pandas'], related_skills: ['python', 'numpy', 'data-cleaning', 'sql'] },
  { skill_id: 'numpy', canonical_name: 'NumPy', category: 'data_science', aliases: ['numpy'], related_skills: ['python', 'pandas', 'scikit-learn'] },
  { skill_id: 'data-cleaning', canonical_name: 'Data Cleaning', category: 'data_science', aliases: ['data cleaning', 'data wrangling', 'etl', 'eda', 'feature engineering'], related_skills: ['pandas', 'sql', 'python', 'data-engineering'] },
  { skill_id: 'statistics', canonical_name: 'Statistics', category: 'data_analytics', aliases: ['statistics', 'statistical analysis', 'a/b testing', 'hypothesis testing'], related_skills: ['python', 'pandas', 'sql', 'machine-learning'] },
  { skill_id: 'data-visualization', canonical_name: 'Data Visualization', category: 'data_analytics', aliases: ['data visualization', 'power bi', 'tableau', 'matplotlib', 'seaborn'], related_skills: ['sql', 'pandas', 'statistics', 'excel'] },
  { skill_id: 'excel', canonical_name: 'Excel', category: 'data_analytics', aliases: ['excel', 'microsoft excel'], related_skills: ['sql', 'data-visualization', 'statistics'] },
  { skill_id: 'data-engineering', canonical_name: 'Data Engineering', category: 'data_science', aliases: ['data engineering', 'data pipelines', 'spark', 'pyspark', 'airflow', 'dbt'], related_skills: ['python', 'sql', 'aws', 'data-cleaning', 'postgresql'] },
  { skill_id: 'git', canonical_name: 'Git', category: 'developer_tool', aliases: ['git', 'github', 'gitlab', 'git & github', 'version control'], related_skills: ['ci-cd', 'linux'] },
  { skill_id: 'authentication', canonical_name: 'Authentication & Security', category: 'software_engineering', aliases: ['authentication', 'oauth', 'jwt', 'rbac', 'row-level security'], related_skills: ['rest-api', 'postgresql', 'fastapi'] },
  { skill_id: 'pytest', canonical_name: 'Pytest', category: 'software_engineering', aliases: ['pytest', 'unit testing'], related_skills: ['python', 'fastapi', 'ci-cd', 'test-automation'] },
  { skill_id: 'test-automation', canonical_name: 'Test Automation', category: 'software_engineering', aliases: ['test automation', 'playwright', 'jest', 'selenium', 'cypress'], related_skills: ['pytest', 'javascript', 'typescript'] },
  { skill_id: 'responsive-design', canonical_name: 'Responsive Design', category: 'web_development', aliases: ['responsive design', 'mobile-first'], related_skills: ['css', 'html', 'tailwind-css'] },
  { skill_id: 'accessibility', canonical_name: 'Web Accessibility', category: 'web_development', aliases: ['web accessibility', 'wcag', 'a11y'], related_skills: ['html', 'responsive-design', 'react'] },
  { skill_id: 'system-design', canonical_name: 'System Design', category: 'software_engineering', aliases: ['system design', 'microservices', 'distributed systems'], related_skills: ['docker', 'redis', 'postgresql', 'rest-api'] },
];

const SKILL_MAP = new Map(R2_CANONICAL_SKILLS.map((s) => [s.skill_id, s]));
const ALIAS_MAP = new Map<string, R2CanonicalSkill>();
for (const spec of R2_CANONICAL_SKILLS) {
  ALIAS_MAP.set(spec.skill_id, spec);
  ALIAS_MAP.set(spec.canonical_name.toLowerCase(), spec);
  for (const al of spec.aliases) ALIAS_MAP.set(al.toLowerCase(), spec);
}

export const R2_LEARNING_RESOURCES: Record<string, { title: string; provider: string; url: string; step_action: string; estimated_hours: number }> = {
  python: { title: 'Harvard CS50P: Introduction to Programming with Python', provider: 'Harvard CS50', url: 'https://cs50.harvard.edu/python/', step_action: 'Master Python functions, data structures, and unit tests.', estimated_hours: 12 },
  javascript: { title: 'MDN Web Docs: JavaScript Guide', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', step_action: 'Study closures, promises, async/await, and array transformations.', estimated_hours: 10 },
  typescript: { title: 'TypeScript Official Handbook', provider: 'TypeScript Docs', url: 'https://www.typescriptlang.org/docs/handbook/intro.html', step_action: 'Practice interfaces, generics, and type narrowing.', estimated_hours: 6 },
  react: { title: 'React Official Documentation: Learn React', provider: 'React Docs', url: 'https://react.dev/learn', step_action: 'Build stateful components, custom hooks, and forms.', estimated_hours: 10 },
  'next.js': { title: 'Next.js App Router Foundations', provider: 'Next.js Docs', url: 'https://nextjs.org/learn', step_action: 'Learn Server/Client Components and App Router APIs.', estimated_hours: 8 },
  'node.js': { title: 'freeCodeCamp Back End Development and APIs', provider: 'freeCodeCamp', url: 'https://www.freecodecamp.org/learn/back-end-development-and-apis/', step_action: 'Build Node/Express REST APIs with validation.', estimated_hours: 10 },
  fastapi: { title: 'FastAPI Official User Guide', provider: 'FastAPI Docs', url: 'https://fastapi.tiangolo.com/tutorial/', step_action: 'Create typed Pydantic endpoints and OpenAPI routes.', estimated_hours: 6 },
  'rest-api': { title: 'MDN HTTP & RESTful API Design', provider: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP', step_action: 'Design REST endpoints, status codes, and contracts.', estimated_hours: 4 },
  sql: { title: 'SQLBolt: Interactive SQL Queries & Joins', provider: 'SQLBolt', url: 'https://sqlbolt.com/', step_action: 'Practice SELECT, JOIN, GROUP BY, HAVING, and ORDER BY.', estimated_hours: 5 },
  postgresql: { title: 'PostgreSQL Official Tutorial', provider: 'PostgreSQL Docs', url: 'https://www.postgresql.org/docs/current/tutorial.html', step_action: 'Design relational schemas, indexes, and RLS policies.', estimated_hours: 6 },
  docker: { title: 'Docker Official Get Started Guide', provider: 'Docker Docs', url: 'https://docs.docker.com/get-started/', step_action: 'Containerize a Python/Node service with Dockerfile & Compose.', estimated_hours: 6 },
  kubernetes: { title: 'Kubernetes Official Basics Tutorial', provider: 'Kubernetes Docs', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', step_action: 'Deploy pods, services, and rolling updates.', estimated_hours: 8 },
  aws: { title: 'AWS Skill Builder: Cloud Essentials', provider: 'AWS Skill Builder', url: 'https://explore.skillbuilder.aws/learn', step_action: 'Learn IAM, S3, containers, and managed databases.', estimated_hours: 8 },
  linux: { title: 'The Linux Command Line (Free Edition)', provider: 'LinuxCommand.org', url: 'https://linuxcommand.org/tlcl.php', step_action: 'Practice shell commands, permissions, and process logs.', estimated_hours: 6 },
  'ci-cd': { title: 'GitHub Actions Official Quickstart', provider: 'GitHub Docs', url: 'https://docs.github.com/en/actions/quickstart', step_action: 'Automate lint, typecheck, and pytest pipelines.', estimated_hours: 4 },
  git: { title: 'Pro Git Official Book', provider: 'Git SCM', url: 'https://git-scm.com/book/en/v2', step_action: 'Practice branching, merge resolution, and commits.', estimated_hours: 4 },
  'machine-learning': { title: 'Kaggle Learn: Intro to Machine Learning', provider: 'Kaggle', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', step_action: 'Train and validate supervised ML models cleanly.', estimated_hours: 8 },
  'scikit-learn': { title: 'Scikit-Learn Official User Guide', provider: 'Scikit-Learn Docs', url: 'https://scikit-learn.org/stable/user_guide.html', step_action: 'Build Pipelines, cross-validation, and confusion matrices.', estimated_hours: 7 },
  nlp: { title: 'Hugging Face NLP Course', provider: 'Hugging Face', url: 'https://huggingface.co/learn/nlp-course/chapter1/1', step_action: 'Master tokenization, text classification, and similarity.', estimated_hours: 8 },
  'model-deployment': { title: 'FastAPI + Docker ML Serving Guide', provider: 'FastAPI Docs', url: 'https://fastapi.tiangolo.com/deployment/docker/', step_action: 'Wrap trained models inside FastAPI + Docker.', estimated_hours: 5 },
  pandas: { title: 'freeCodeCamp Data Analysis with Python', provider: 'freeCodeCamp', url: 'https://www.freecodecamp.org/learn/data-analysis-with-python/', step_action: 'Filter, group, join, and clean DataFrames.', estimated_hours: 8 },
  'data-cleaning': { title: 'Kaggle Learn: Data Cleaning', provider: 'Kaggle', url: 'https://www.kaggle.com/learn/data-cleaning', step_action: 'Handle missing values, date parsing, and outliers.', estimated_hours: 4 },
  statistics: { title: 'MIT OCW: Probability and Statistics', provider: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu/', step_action: 'Study distributions, hypothesis testing, and A/B tests.', estimated_hours: 10 },
  'data-visualization': { title: 'Kaggle Learn: Data Visualization', provider: 'Kaggle', url: 'https://www.kaggle.com/learn/data-visualization', step_action: 'Build clear analytical charts and KPI summaries.', estimated_hours: 4 },
  pytest: { title: 'Pytest Official Getting Started', provider: 'Pytest Docs', url: 'https://docs.pytest.org/en/stable/getting-started.html', step_action: 'Write parametrized unit and API integration tests.', estimated_hours: 4 },
};

export function normalizeSkillTokenTS(raw: string): R2CanonicalSkill | null {
  const cleaned = (raw || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/\s+database$/, '').trim();
  if (!cleaned) return null;
  return ALIAS_MAP.get(cleaned) || ALIAS_MAP.get(cleaned.replace(/\s+/g, '-')) || null;
}

export function extractR2SkillsTS(text: string, sourceType: R2ExtractedSkill['source_type'] = 'RESUME'): R2ExtractedSkill[] {
  const lines = (text || '').split('\n');
  const found = new Map<string, R2ExtractedSkill>();
  let currentSection = 'HEADER';

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) return;
    if (/^(summary|profile|skills|technical skills|experience|work experience|projects|education)\b/i.test(line) && line.length < 45) {
      currentSection = line.toUpperCase();
    }

    for (const spec of R2_CANONICAL_SKILLS) {
      for (const alias of spec.aliases) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`(^|[^a-z0-9_])${escaped}($|[^a-z0-9_])`, 'i');
        const match = re.exec(line);
        if (match) {
          const isExact = alias.toLowerCase() === spec.canonical_name.toLowerCase();
          const conf = isExact ? 0.96 : 0.9;
          const prev = found.get(spec.skill_id);
          if (!prev || prev.confidence < conf) {
            found.set(spec.skill_id, {
              skill_id: spec.skill_id,
              canonical_name: spec.canonical_name,
              original_text: match[0].trim(),
              category: spec.category,
              source_type: sourceType,
              extraction_method: isExact ? 'EXACT_LEXICON_MATCH' : 'ALIAS_NORMALIZATION',
              confidence: conf,
              supporting_text: line.slice(0, 180),
              evidence_location: `${currentSection} (line ${idx + 1})`,
              is_confirmed: true,
            });
          }
          break;
        }
      }
    }
  });

  return Array.from(found.values()).sort((a, b) => b.confidence - a.confidence);
}

export function matchLearnerToJobTS(
  learnerSkillsRaw: string[],
  job: {
    job_id?: string;
    id?: string;
    job_title?: string;
    title?: string;
    company_name?: string;
    companyName?: string;
    location?: string;
    work_mode?: string;
    workMode?: string;
    employment_type?: string;
    employmentType?: string;
    source_name?: string;
    source?: string;
    last_verified_at?: string;
    lastVerifiedAt?: string;
    original_application_url?: string;
    applyUrl?: string;
    required_skills?: string[];
    requiredSkills?: string[];
    preferred_skills?: string[];
    preferredSkills?: string[];
    related_skills?: string[];
    description?: string;
  }
): R2JobMatchResult {
  const normList = (arr: string[]) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const r of arr) {
      const s = normalizeSkillTokenTS(r);
      const id = s ? s.skill_id : r.trim().toLowerCase().replace(/\s+/g, '-');
      if (id && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  };

  const learnerSet = new Set(normList(learnerSkillsRaw));
  const rawReq = job.required_skills || job.requiredSkills || [];
  let reqIds = normList(rawReq);
  if (reqIds.length === 0 && job.description) {
    reqIds = extractR2SkillsTS(job.description, 'JOB_DESCRIPTION').map((s) => s.skill_id);
  }
  const reqSet = new Set(reqIds);
  const prefIds = normList(job.preferred_skills || job.preferredSkills || []).filter((id) => !reqSet.has(id));
  const usedRP = new Set([...reqIds, ...prefIds]);
  let relIds = normList(job.related_skills || []).filter((id) => !usedRP.has(id));
  if (relIds.length === 0) {
    const relOut: string[] = [];
    for (const sid of [...reqIds, ...prefIds]) {
      const spec = SKILL_MAP.get(sid);
      for (const rel of spec?.related_skills || []) {
        if (!usedRP.has(rel) && !relOut.includes(rel)) relOut.push(rel);
      }
    }
    relIds = relOut.slice(0, 6);
  }

  const jobId = String(job.job_id || job.id || 'job');
  const jobTitle = String(job.job_title || job.title || 'Target Role');

  if (reqIds.length === 0 && prefIds.length === 0) {
    return {
      job_id: jobId,
      job_title: jobTitle,
      company_name: job.company_name || job.companyName || 'Employer',
      status: 'INSUFFICIENT_DATA',
      insufficient_data: true,
      match_score: null,
      fit_label: 'INSUFFICIENT_DATA',
      weights: { required: 60, preferred: 20, related: 20, base_model: '60/20/20' },
      breakdown: { required_score: 0, preferred_score: 0, related_score: 0 },
      matched_skills: [],
      matched_skill_names: [],
      missing_required_skills: [],
      missing_required_skill_names: [],
      missing_preferred_skills: [],
      missing_preferred_skill_names: [],
      top_three_missing_skills: [],
      explanation: `No structured skill requirements were found for '${jobTitle}'.`,
      disclaimer: 'Match score reflects skill coverage only and is not a hiring probability.',
    };
  }

  const scoreBucket = (ids: string[]) => {
    if (ids.length === 0) return { matched: [] as string[], missing: [] as string[], partial: 0, ratio: 0 };
    const matched: string[] = [];
    const missing: string[] = [];
    let earned = 0;
    let partial = 0;
    for (const sid of ids) {
      if (learnerSet.has(sid)) {
        matched.push(sid);
        earned += 1;
      } else {
        missing.push(sid);
        const rels = SKILL_MAP.get(sid)?.related_skills || [];
        if (rels.some((r) => learnerSet.has(r))) {
          earned += 0.35;
          partial += 1;
        }
      }
    }
    return { matched, missing, partial, ratio: Math.min(1, earned / ids.length) };
  };

  const reqRes = scoreBucket(reqIds);
  const prefRes = scoreBucket(prefIds);
  const relMatched = relIds.filter((r) => learnerSet.has(r));
  const relRatio = relIds.length > 0 ? relMatched.length / relIds.length : 0;

  const wReq = reqIds.length > 0 ? 60 : 0;
  const wPref = prefIds.length > 0 ? 20 : 0;
  const wRel = relIds.length > 0 ? 20 : 0;
  const scale = 100 / Math.max(wReq + wPref + wRel, 1);

  const reqPoints = Math.round(reqRes.ratio * wReq * scale * 10) / 10;
  const prefPoints = Math.round(prefRes.ratio * wPref * scale * 10) / 10;
  const relPoints = Math.round(relRatio * wRel * scale * 10) / 10;
  const totalScore = Math.min(100, Math.round(reqPoints + prefPoints + relPoints));

  const fitTier =
    totalScore >= 80 ? 'EXCELLENT_FIT' : totalScore >= 60 ? 'GOOD_FIT' : totalScore >= 45 ? 'MODERATE_FIT' : 'LOW_FIT';

  const toName = (sid: string) => SKILL_MAP.get(sid)?.canonical_name || sid;
  const prioritized = [
    ...reqRes.missing.map((s) => ({ sid: s, kind: 'REQUIRED' as const })),
    ...prefRes.missing.map((s) => ({ sid: s, kind: 'PREFERRED' as const })),
  ].slice(0, 3);

  const topThree: R2SkillGapItem[] = prioritized.map(({ sid, kind }, i) => {
    const name = toName(sid);
    const res = R2_LEARNING_RESOURCES[sid];
    return {
      rank: i + 1,
      skill_id: sid,
      skill_name: name,
      requirement_type: kind,
      priority: kind === 'REQUIRED' ? 'CRITICAL' : 'RECOMMENDED',
      why_required: `${name} is requested for ${jobTitle} production workflows and technical evaluation.`,
      requirement_satisfied: `Satisfies a ${kind.toLowerCase()} skill requirement for ${jobTitle}.`,
      what_to_learn: res?.step_action || `Study core ${name} fundamentals and build a practical exercise.`,
      recommended_resource: res
        ? { title: res.title, provider: res.provider, url: res.url, is_free: true, status: 'AVAILABLE' }
        : { title: null, provider: null, url: null, status: 'RESOURCE_NEEDED', note: `Add a verified resource for ${name}.` },
    };
  });

  const matchedAll = Array.from(new Set([...reqRes.matched, ...prefRes.matched, ...relMatched]));
  return {
    job_id: jobId,
    job_title: jobTitle,
    company_name: job.company_name || job.companyName || 'Employer',
    location: job.location,
    work_mode: job.work_mode || job.workMode,
    employment_type: job.employment_type || job.employmentType,
    source_name: job.source_name || job.source,
    availability_status: 'ACTIVE',
    last_verified_at: job.last_verified_at || job.lastVerifiedAt,
    original_application_url: job.original_application_url || job.applyUrl,
    status: 'MATCHED',
    insufficient_data: false,
    match_score: totalScore,
    fit_label: totalScore >= 45 ? 'GOOD_FIT' : 'POOR_FIT',
    fit_tier: fitTier,
    weights: {
      required: Math.round(wReq * scale * 10) / 10,
      preferred: Math.round(wPref * scale * 10) / 10,
      related: Math.round(wRel * scale * 10) / 10,
      base_model: '60/20/20',
    },
    breakdown: {
      required_score: reqPoints,
      preferred_score: prefPoints,
      related_score: relPoints,
      required_matched_count: reqRes.matched.length,
      required_total_count: reqIds.length,
      preferred_matched_count: prefRes.matched.length,
      preferred_total_count: prefIds.length,
      related_matched_count: relMatched.length,
      related_total_count: relIds.length,
    },
    matched_skills: matchedAll,
    matched_skill_names: matchedAll.map(toName),
    missing_required_skills: reqRes.missing,
    missing_required_skill_names: reqRes.missing.map(toName),
    missing_preferred_skills: prefRes.missing,
    missing_preferred_skill_names: prefRes.missing.map(toName),
    top_three_missing_skills: topThree,
    explanation: `Scored ${totalScore}/100: Matched ${reqRes.matched.length}/${reqIds.length} required (${reqPoints} pts), ${prefRes.matched.length}/${prefIds.length} preferred (${prefPoints} pts), ${relMatched.length}/${relIds.length} related (${relPoints} pts).`,
    note: 'Missing skills highlight recommended learning priorities and do not imply inability to perform the role.',
    disclaimer: 'Match score reflects skill coverage only and is not a hiring probability.',
  };
}
