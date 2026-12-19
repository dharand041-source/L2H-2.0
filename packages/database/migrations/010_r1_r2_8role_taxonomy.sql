-- ============================================================================
-- LEARN-2-HIRE 2.0: DATABASE MIGRATION 008
-- PHASE-2 R1 (SKILL-EVIDENCE AUTO-GRADED CHALLENGES),
-- R2 (SKILL-GAP TO JOB-MATCH SCORING), AND 8-ROLE CANONICAL TAXONOMY
-- ============================================================================

-- 1. SHARED CANONICAL LOWERCASE SKILL TAXONOMY + ALIASES
CREATE TABLE IF NOT EXISTS public.canonical_skills (
  id TEXT PRIMARY KEY, -- lowercase canonical tag e.g. 'javascript', 'rest-api'
  display_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'technical',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.canonical_skill_aliases (
  alias TEXT PRIMARY KEY, -- lowercase alias e.g. 'js', 'postgres', 'sklearn'
  canonical_skill_id TEXT NOT NULL REFERENCES public.canonical_skills(id) ON DELETE CASCADE
);

-- 2. 8-ROLE CANONICAL TAXONOMY (SINGLE SOURCE OF TRUTH: role_id)
CREATE TABLE IF NOT EXISTS public.canonical_roles (
  role_id TEXT PRIMARY KEY CHECK (
    role_id IN (
      'frontend',
      'backend',
      'data_ml',
      'fullstack',
      'data_analyst',
      'ai_llm',
      'qa_automation',
      'devops'
    )
  ),
  role_name TEXT NOT NULL,
  r1_tier TEXT NOT NULL,
  reuses_from TEXT[] NOT NULL DEFAULT '{}',
  core_skills TEXT[] NOT NULL DEFAULT '{}',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add role_id column to profiles and learning_paths non-destructively if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role_id') THEN
      ALTER TABLE public.profiles ADD COLUMN role_id TEXT;
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'learning_paths') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'learning_paths' AND column_name = 'role_id') THEN
      ALTER TABLE public.learning_paths ADD COLUMN role_id TEXT;
    END IF;
  END IF;
END $$;

-- 3. R1 CHALLENGES, SUBMISSIONS, AND VERIFIED BADGES TABLES
CREATE TABLE IF NOT EXISTS public.challenges (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prompt TEXT NOT NULL,
  starter_code TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('javascript', 'python', 'sql')),
  sample_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  skill_tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mapping table so roles 4-8 reuse subsets of the 12 core challenges cleanly
CREATE TABLE IF NOT EXISTS public.role_challenge_map (
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  display_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'error', 'timeout')),
  score INT NOT NULL CHECK (score >= 0 AND score <= 100),
  test_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  runtime_ms INT NOT NULL DEFAULT 0,
  attempt_number INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.verified_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  skill_tag TEXT NOT NULL REFERENCES public.canonical_skills(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id, skill_tag)
);

-- 4. R2 USER SKILL GAPS & LEARNING PATH AUTO-UPDATE TABLE
CREATE TABLE IF NOT EXISTS public.user_skill_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  job_title TEXT NOT NULL,
  match_score INT NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
  matched_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  explanations JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_learning_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_challenges_role_id ON public.challenges(role_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_challenge ON public.submissions(user_id, challenge_id, attempt_number DESC);
CREATE INDEX IF NOT EXISTS idx_verified_badges_role_skill ON public.verified_badges(role_id, skill_tag);
CREATE INDEX IF NOT EXISTS idx_verified_badges_user ON public.verified_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skill_gaps_user_role ON public.user_skill_gaps(user_id, role_id);

-- RLS Policies (preserving existing user isolation pattern)
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skill_gaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own submissions" ON public.submissions;
CREATE POLICY "Users can view own submissions"
  ON public.submissions FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own submissions" ON public.submissions;
CREATE POLICY "Users can insert own submissions"
  ON public.submissions FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Public readable verified badges" ON public.verified_badges;
CREATE POLICY "Public readable verified badges"
  ON public.verified_badges FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can manage own skill gaps" ON public.user_skill_gaps;
CREATE POLICY "Users can manage own skill gaps"
  ON public.user_skill_gaps FOR ALL
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- ============================================================================
-- SEED DATA: CANONICAL SKILLS, ALIASES, 8 ROLES, AND 12 CORE CHALLENGES
-- ============================================================================

INSERT INTO public.canonical_skills (id, display_name, category) VALUES
  ('javascript', 'JavaScript', 'frontend'),
  ('typescript', 'TypeScript', 'frontend'),
  ('react', 'React', 'frontend'),
  ('html', 'HTML', 'frontend'),
  ('css', 'CSS', 'frontend'),
  ('rest-api', 'REST API', 'backend'),
  ('git', 'Git', 'tooling'),
  ('responsive-design', 'Responsive Design', 'frontend'),
  ('python', 'Python', 'backend'),
  ('fastapi', 'FastAPI', 'backend'),
  ('sql', 'SQL', 'data'),
  ('postgresql', 'PostgreSQL', 'data'),
  ('docker', 'Docker', 'devops'),
  ('authentication', 'Authentication', 'security'),
  ('pytest', 'Pytest', 'testing'),
  ('pandas', 'Pandas', 'data'),
  ('scikit-learn', 'Scikit-Learn', 'ml'),
  ('machine-learning', 'Machine Learning', 'ml'),
  ('data-cleaning', 'Data Cleaning', 'data'),
  ('statistics', 'Statistics', 'data'),
  ('nlp', 'NLP', 'ai'),
  ('data-visualization', 'Data Visualization', 'data'),
  ('prompt-engineering', 'Prompt Engineering', 'ai'),
  ('embeddings', 'Embeddings', 'ai'),
  ('test-automation', 'Test Automation', 'testing'),
  ('linux', 'Linux', 'devops'),
  ('ci-cd', 'CI/CD', 'devops')
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  category = EXCLUDED.category;

INSERT INTO public.canonical_skill_aliases (alias, canonical_skill_id) VALUES
  ('js', 'javascript'),
  ('ecmascript', 'javascript'),
  ('es6', 'javascript'),
  ('ts', 'typescript'),
  ('reactjs', 'react'),
  ('react.js', 'react'),
  ('nextjs', 'react'),
  ('next.js', 'react'),
  ('html5', 'html'),
  ('css3', 'css'),
  ('tailwind', 'css'),
  ('tailwind css', 'css'),
  ('restful api', 'rest-api'),
  ('rest apis', 'rest-api'),
  ('rest', 'rest-api'),
  ('github', 'git'),
  ('git & github', 'git'),
  ('mobile-first', 'responsive-design'),
  ('py', 'python'),
  ('python3', 'python'),
  ('fast-api', 'fastapi'),
  ('postgres', 'postgresql'),
  ('psql', 'postgresql'),
  ('sql & relational dbs', 'sql'),
  ('mysql', 'sql'),
  ('sqlite', 'sql'),
  ('containers', 'docker'),
  ('docker & deployment', 'docker'),
  ('oauth', 'authentication'),
  ('jwt', 'authentication'),
  ('auth', 'authentication'),
  ('unit testing', 'pytest'),
  ('pd', 'pandas'),
  ('sklearn', 'scikit-learn'),
  ('scikit learn', 'scikit-learn'),
  ('ml', 'machine-learning'),
  ('supervised learning', 'machine-learning'),
  ('eda', 'data-cleaning'),
  ('feature engineering', 'data-cleaning'),
  ('stats', 'statistics'),
  ('natural language processing', 'nlp'),
  ('matplotlib', 'data-visualization'),
  ('power bi', 'data-visualization'),
  ('tableau', 'data-visualization'),
  ('llm', 'prompt-engineering'),
  ('llms', 'prompt-engineering'),
  ('rag', 'embeddings'),
  ('vector search', 'embeddings'),
  ('playwright', 'test-automation'),
  ('selenium', 'test-automation'),
  ('cypress', 'test-automation'),
  ('bash', 'linux'),
  ('shell', 'linux'),
  ('github actions', 'ci-cd'),
  ('cicd', 'ci-cd')
ON CONFLICT (alias) DO UPDATE SET
  canonical_skill_id = EXCLUDED.canonical_skill_id;

INSERT INTO public.canonical_roles (role_id, role_name, r1_tier, reuses_from, core_skills, display_order) VALUES
  ('frontend', 'Frontend Developer', 'Primary (4 challenges)', '{}', ARRAY['javascript','typescript','react','html','css','rest-api','git','responsive-design'], 1),
  ('backend', 'Backend Developer', 'Primary (4 challenges)', '{}', ARRAY['python','fastapi','rest-api','sql','postgresql','docker','authentication','pytest'], 2),
  ('data_ml', 'Data / ML Engineer', 'Primary (4 challenges)', '{}', ARRAY['python','sql','pandas','scikit-learn','machine-learning','data-cleaning','statistics','nlp'], 3),
  ('fullstack', 'Full-Stack Developer', 'Reuses frontend + backend', ARRAY['frontend','backend'], ARRAY['react','typescript','python','fastapi','sql','rest-api','git','docker'], 4),
  ('data_analyst', 'Data Analyst', 'Reuses data_ml', ARRAY['data_ml'], ARRAY['sql','python','pandas','statistics','data-cleaning','data-visualization'], 5),
  ('ai_llm', 'AI / LLM Engineer', 'Reuses data_ml + backend', ARRAY['data_ml','backend'], ARRAY['python','nlp','machine-learning','fastapi','rest-api','prompt-engineering','embeddings'], 6),
  ('qa_automation', 'QA / Automation Engineer', 'Reuses backend + frontend', ARRAY['backend','frontend'], ARRAY['python','pytest','javascript','rest-api','git','sql','test-automation'], 7),
  ('devops', 'DevOps / Cloud Engineer', 'Reuses backend', ARRAY['backend'], ARRAY['docker','git','python','sql','linux','ci-cd','authentication'], 8)
ON CONFLICT (role_id) DO UPDATE SET
  role_name = EXCLUDED.role_name,
  r1_tier = EXCLUDED.r1_tier,
  reuses_from = EXCLUDED.reuses_from,
  core_skills = EXCLUDED.core_skills,
  display_order = EXCLUDED.display_order;

-- Seed 12 Core Challenges (4 per Primary Role)
INSERT INTO public.challenges (id, role_id, title, difficulty, prompt, starter_code, language, sample_tests, hidden_tests, skill_tags) VALUES
  (
    'fe-debounce',
    'frontend',
    'Debounce Utility',
    'medium',
    'Implement `debounce(fn, delayMs)` in JavaScript that delays invoking `fn` until after `delayMs` milliseconds have elapsed since the last call, forwarding the latest arguments.',
    'function debounce(fn, delayMs) {\n  // TODO: Return a debounced function\n  let timer = null;\n  return function (...args) {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn.apply(this, args), delayMs);\n  };\n}',
    'javascript',
    '[{"id":"s1","name":"Coalesces rapid calls into one"},{"id":"s2","name":"Forwards latest arguments"}]'::jsonb,
    '[{"id":"h1","name":"Fires again after cooldown"},{"id":"h2","name":"Preserves multiple arguments"},{"id":"h3","name":"Zero delay handles async tick"}]'::jsonb,
    ARRAY['javascript','typescript','react']
  ),
  (
    'fe-state-filter-sort',
    'frontend',
    'State Filter & Sort Logic',
    'easy',
    'Implement `filterAndSortItems(items, query, sortBy)` in JavaScript. Filter items whose `title` or `tag` matches `query` (case-insensitive) and sort by `score` descending or `title` ascending.',
    'function filterAndSortItems(items, query, sortBy = "score") {\n  // TODO: Filter and return a new sorted array without mutating input\n  const q = (query || "").trim().toLowerCase();\n  const filtered = items.filter((item) => {\n    if (!q) return true;\n    return (\n      String(item.title || "").toLowerCase().includes(q) ||\n      String(item.tag || "").toLowerCase().includes(q)\n    );\n  });\n  return [...filtered].sort((a, b) => {\n    if (sortBy === "title") return String(a.title).localeCompare(String(b.title));\n    return (b.score || 0) - (a.score || 0);\n  });\n}',
    'javascript',
    '[{"id":"s1","name":"Case-insensitive query filter"},{"id":"s2","name":"Sort by score descending"}]'::jsonb,
    '[{"id":"h1","name":"Sort by title ascending"},{"id":"h2","name":"Does not mutate input array"},{"id":"h3","name":"Empty query returns all items"}]'::jsonb,
    ARRAY['javascript','react','responsive-design']
  ),
  (
    'fe-form-validation',
    'frontend',
    'Form Validation Parser',
    'easy',
    'Implement `validateSignupForm(payload)` returning `{ valid: boolean, errors: Record<string, string> }` checking email format, password length >= 8, and non-empty `fullName`.',
    'function validateSignupForm(payload) {\n  const errors = {};\n  const email = String(payload?.email || "").trim();\n  const password = String(payload?.password || "");\n  const fullName = String(payload?.fullName || "").trim();\n  if (!fullName) errors.fullName = "Name is required";\n  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) errors.email = "Invalid email";\n  if (password.length < 8) errors.password = "Password must be at least 8 characters";\n  return { valid: Object.keys(errors).length === 0, errors };\n}',
    'javascript',
    '[{"id":"s1","name":"Valid payload passes"},{"id":"s2","name":"Invalid email and short password fail"}]'::jsonb,
    '[{"id":"h1","name":"Whitespace-only name fails"},{"id":"h2","name":"Nullish payload handled safely"},{"id":"h3","name":"Boundary 8-char password passes"}]'::jsonb,
    ARRAY['javascript','typescript','html','css']
  ),
  (
    'fe-array-tree-flatten',
    'frontend',
    'Array & Tree Flattening for UI',
    'medium',
    'Implement `flattenNavigationTree(nodes)` in JavaScript to convert nested `{ id, label, children?: Node[] }` trees into a flat ordered list of `{ id, label, depth }` items.',
    'function flattenNavigationTree(nodes, depth = 0) {\n  const out = [];\n  for (const node of nodes || []) {\n    out.push({ id: node.id, label: node.label, depth });\n    if (Array.isArray(node.children) && node.children.length > 0) {\n      out.push(...flattenNavigationTree(node.children, depth + 1));\n    }\n  }\n  return out;\n}',
    'javascript',
    '[{"id":"s1","name":"Flattens 2-level menu tree"},{"id":"s2","name":"Preserves depth metadata"}]'::jsonb,
    '[{"id":"h1","name":"Deep 4-level nesting"},{"id":"h2","name":"Empty and missing children"},{"id":"h3","name":"Preserves pre-order traversal"}]'::jsonb,
    ARRAY['javascript','typescript','react']
  ),
  (
    'be-jwt-validator',
    'backend',
    'JWT Payload Validator',
    'medium',
    'Implement `validate_jwt_claims(claims: dict, now_ts: int, required_role: str | None = None) -> dict` in Python. Verify `sub`, `exp > now_ts`, and optional `role == required_role`. Return `{"valid": bool, "reason": str}`.',
    'def validate_jwt_claims(claims: dict, now_ts: int, required_role: str | None = None) -> dict:\n    if not isinstance(claims, dict) or not claims.get("sub"):\n        return {"valid": False, "reason": "missing_sub"}\n    exp = claims.get("exp")\n    if not isinstance(exp, (int, float)) or exp <= now_ts:\n        return {"valid": False, "reason": "token_expired"}\n    if required_role and claims.get("role") != required_role:\n        return {"valid": False, "reason": "insufficient_role"}\n    return {"valid": True, "reason": "ok"}',
    'python',
    '[{"id":"s1","name":"Valid non-expired token"},{"id":"s2","name":"Expired token rejected"}]'::jsonb,
    '[{"id":"h1","name":"Missing sub rejected"},{"id":"h2","name":"Role mismatch rejected"},{"id":"h3","name":"Boundary exp == now_ts rejected"}]'::jsonb,
    ARRAY['python','authentication','fastapi']
  ),
  (
    'be-rate-limiter',
    'backend',
    'Rate-Limiter Bucket Logic',
    'medium',
    'Implement a `TokenBucketLimiter` or `check_rate_limit(timestamps: list[int], now_ts: int, limit: int, window_sec: int) -> tuple[bool, list[int]]` sliding window rate limiter in Python.',
    'def check_rate_limit(timestamps: list, now_ts: int, limit: int, window_sec: int):\n    active = [t for t in timestamps if now_ts - t < window_sec]\n    if len(active) >= limit:\n        return False, active\n    active.append(now_ts)\n    return True, active',
    'python',
    '[{"id":"s1","name":"Allows requests within limit"},{"id":"s2","name":"Blocks request exceeding window limit"}]'::jsonb,
    '[{"id":"h1","name":"Prunes expired timestamps"},{"id":"h2","name":"Exact window boundary expires"},{"id":"h3","name":"Empty history starts at count 1"}]'::jsonb,
    ARRAY['python','fastapi','rest-api','docker']
  ),
  (
    'be-json-normalizer',
    'backend',
    'JSON Schema Normalizer',
    'easy',
    'Implement `normalize_job_payload(raw: dict) -> dict` in Python to normalize `title` (stripped), `skills` (lowercase deduplicated list preserving order), and `is_remote` (boolean).',
    'def normalize_job_payload(raw: dict) -> dict:\n    title = str(raw.get("title", "")).strip()\n    raw_skills = raw.get("skills") or []\n    seen = set()\n    skills = []\n    for s in raw_skills:\n        clean = str(s).strip().lower()\n        if clean and clean not in seen:\n            seen.add(clean)\n            skills.append(clean)\n    remote_val = raw.get("is_remote", False)\n    if isinstance(remote_val, str):\n        is_remote = remote_val.strip().lower() in ("true", "1", "yes")\n    else:\n        is_remote = bool(remote_val)\n    return {"title": title, "skills": skills, "is_remote": is_remote}',
    'python',
    '[{"id":"s1","name":"Lowercases and deduplicates skills"},{"id":"s2","name":"Coerces string remote flag"}]'::jsonb,
    '[{"id":"h1","name":"Preserves first-seen skill order"},{"id":"h2","name":"Handles missing optional fields"},{"id":"h3","name":"Strips whitespace around title and skills"}]'::jsonb,
    ARRAY['python','rest-api','pytest']
  ),
  (
    'be-pagination-filter',
    'backend',
    'Pagination & Filter Query Builder',
    'medium',
    'Implement `paginate_and_filter(rows: list[dict], role_id: str | None = None, page: int = 1, page_size: int = 10) -> dict` returning `items`, `total`, `page`, `total_pages`.',
    'import math\n\ndef paginate_and_filter(rows: list, role_id: str | None = None, page: int = 1, page_size: int = 10) -> dict:\n    filtered = [r for r in rows if not role_id or r.get("role_id") == role_id]\n    total = len(filtered)\n    safe_size = max(1, int(page_size))\n    total_pages = max(1, math.ceil(total / safe_size)) if total > 0 else 0\n    safe_page = max(1, int(page))\n    start = (safe_page - 1) * safe_size\n    return {\n        "items": filtered[start:start + safe_size],\n        "total": total,\n        "page": safe_page,\n        "total_pages": total_pages,\n    }',
    'python',
    '[{"id":"s1","name":"Filters by role_id and paginates"},{"id":"s2","name":"Computes total_pages accurately"}]'::jsonb,
    '[{"id":"h1","name":"Out-of-range page returns empty items"},{"id":"h2","name":"Empty result gives total_pages 0"},{"id":"h3","name":"None role_id returns all rows"}]'::jsonb,
    ARRAY['python','sql','postgresql','fastapi']
  ),
  (
    'ml-missing-imputer',
    'data_ml',
    'Missing-Value Imputer',
    'easy',
    'Implement `impute_numeric_mean(values: list[float | None]) -> list[float]` in Python replacing `None` entries with the rounded mean (2 decimals) of non-null entries, or `0.0` if all values are `None`.',
    'def impute_numeric_mean(values: list) -> list:\n    valid = [float(v) for v in values if v is not None]\n    fill = round(sum(valid) / len(valid), 2) if valid else 0.0\n    return [round(float(v), 2) if v is not None else fill for v in values]',
    'python',
    '[{"id":"s1","name":"Replaces None with column mean"},{"id":"s2","name":"All-None list falls back to 0.0"}]'::jsonb,
    '[{"id":"h1","name":"Handles negative numbers"},{"id":"h2","name":"Preserves original order"},{"id":"h3","name":"Handles empty list"}]'::jsonb,
    ARRAY['python','pandas','data-cleaning']
  ),
  (
    'ml-precision-recall',
    'data_ml',
    'Precision & Recall Calculator',
    'easy',
    'Implement `classification_metrics(y_true: list[int], y_pred: list[int]) -> dict` in Python returning `{"precision": float, "recall": float, "f1": float}` rounded to 4 decimals.',
    'def classification_metrics(y_true: list, y_pred: list) -> dict:\n    tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 1)\n    fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 0 and yp == 1)\n    fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 0)\n    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0\n    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0\n    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0\n    return {\n        "precision": round(precision, 4),\n        "recall": round(recall, 4),\n        "f1": round(f1, 4),\n    }',
    'python',
    '[{"id":"s1","name":"Computes precision, recall, f1"},{"id":"s2","name":"Handles zero true positives"}]'::jsonb,
    '[{"id":"h1","name":"Perfect prediction returns 1.0"},{"id":"h2","name":"All negative predictions safe"},{"id":"h3","name":"Imbalanced class rounding"}]'::jsonb,
    ARRAY['python','scikit-learn','machine-learning','statistics']
  ),
  (
    'ml-feature-scaling',
    'data_ml',
    'Feature Scaling & Normalization',
    'medium',
    'Implement `min_max_scale(values: list[float]) -> list[float]` in Python scaling values into `[0.0, 1.0]` rounded to 4 decimals. Constant arrays return `0.0` for all elements.',
    'def min_max_scale(values: list) -> list:\n    if not values:\n        return []\n    lo = min(values)\n    hi = max(values)\n    span = hi - lo\n    if span == 0:\n        return [0.0 for _ in values]\n    return [round((v - lo) / span, 4) for v in values]',
    'python',
    '[{"id":"s1","name":"Scales ascending vector"},{"id":"s2","name":"Constant vector returns zeros"}]'::jsonb,
    '[{"id":"h1","name":"Handles negative numbers"},{"id":"h2","name":"Handles empty vector"},{"id":"h3","name":"Handles single element"}]'::jsonb,
    ARRAY['python','scikit-learn','machine-learning','data-cleaning']
  ),
  (
    'ml-top-n-sql',
    'data_ml',
    'Top-N SQL Aggregation Query',
    'medium',
    'Write a SQL SELECT query against `candidate_scores(role_id, candidate_name, score)` returning `role_id`, `avg_score` (ROUND(AVG(score), 2)), and `total_attempts` (COUNT(*)) grouped by `role_id`, ordered by `avg_score` DESC, `role_id` ASC, limited to top 3.',
    'SELECT\n  role_id,\n  ROUND(AVG(score), 2) AS avg_score,\n  COUNT(*) AS total_attempts\nFROM candidate_scores\nGROUP BY role_id\nORDER BY avg_score DESC, role_id ASC\nLIMIT 3;',
    'sql',
    '[{"id":"s1","name":"Returns top 3 roles ordered by avg_score"},{"id":"s2","name":"Includes avg_score and total_attempts"}]'::jsonb,
    '[{"id":"h1","name":"Handles tie-breaking by role_id ASC"},{"id":"h2","name":"Rounds avg_score to 2 decimals"},{"id":"h3","name":"Read-only SELECT validation"}]'::jsonb,
    ARRAY['sql','statistics','data-visualization']
  )
ON CONFLICT (id) DO UPDATE SET
  role_id = EXCLUDED.role_id,
  title = EXCLUDED.title,
  difficulty = EXCLUDED.difficulty,
  prompt = EXCLUDED.prompt,
  starter_code = EXCLUDED.starter_code,
  language = EXCLUDED.language,
  sample_tests = EXCLUDED.sample_tests,
  hidden_tests = EXCLUDED.hidden_tests,
  skill_tags = EXCLUDED.skill_tags;

-- Role-Challenge Mapping across all 8 roles
INSERT INTO public.role_challenge_map (role_id, challenge_id, display_order) VALUES
  -- Primary 1: frontend
  ('frontend', 'fe-debounce', 1),
  ('frontend', 'fe-state-filter-sort', 2),
  ('frontend', 'fe-form-validation', 3),
  ('frontend', 'fe-array-tree-flatten', 4),
  -- Primary 2: backend
  ('backend', 'be-jwt-validator', 1),
  ('backend', 'be-rate-limiter', 2),
  ('backend', 'be-json-normalizer', 3),
  ('backend', 'be-pagination-filter', 4),
  -- Primary 3: data_ml
  ('data_ml', 'ml-missing-imputer', 1),
  ('data_ml', 'ml-precision-recall', 2),
  ('data_ml', 'ml-feature-scaling', 3),
  ('data_ml', 'ml-top-n-sql', 4),
  -- Role 4: fullstack (reuses frontend + backend)
  ('fullstack', 'fe-debounce', 1),
  ('fullstack', 'fe-form-validation', 2),
  ('fullstack', 'be-rate-limiter', 3),
  ('fullstack', 'be-pagination-filter', 4),
  -- Role 5: data_analyst (reuses data_ml)
  ('data_analyst', 'ml-missing-imputer', 1),
  ('data_analyst', 'ml-feature-scaling', 2),
  ('data_analyst', 'ml-top-n-sql', 3),
  -- Role 6: ai_llm (reuses data_ml + backend)
  ('ai_llm', 'ml-precision-recall', 1),
  ('ai_llm', 'ml-feature-scaling', 2),
  ('ai_llm', 'be-rate-limiter', 3),
  ('ai_llm', 'be-json-normalizer', 4),
  -- Role 7: qa_automation (reuses backend + frontend)
  ('qa_automation', 'fe-form-validation', 1),
  ('qa_automation', 'fe-state-filter-sort', 2),
  ('qa_automation', 'be-jwt-validator', 3),
  ('qa_automation', 'be-json-normalizer', 4),
  -- Role 8: devops (reuses backend)
  ('devops', 'be-jwt-validator', 1),
  ('devops', 'be-rate-limiter', 2),
  ('devops', 'be-pagination-filter', 3)
ON CONFLICT (role_id, challenge_id) DO UPDATE SET
  display_order = EXCLUDED.display_order;
