export type CareerCategoryGroup =
  | 'AI & Data'
  | 'Software & Web'
  | 'Design & Media'
  | 'Business & Marketing'
  | 'Cybersecurity & Core Tech';

export const CAREER_CATEGORY_FILTERS = [
  'All Roles',
  'AI & Data',
  'Software & Web',
  'Design & Media',
  'Business & Marketing',
  'Cybersecurity & Core Tech',
] as const;

export type CareerCategoryFilter = (typeof CAREER_CATEGORY_FILTERS)[number];

export const EDUCATION_OPTIONS = [
  'Currently Pursuing Undergraduate (B.Tech / B.Sc / BBA / B.Com / B.A.)',
  'Computer Science, AI & Data Science (B.Tech / B.E. / B.Sc)',
  'IT, Electronics & Core Engineering (B.Tech / B.E.)',
  'Business, Commerce & Management (BBA / B.Com / MBA)',
  'Arts, Design, Media & Humanities (B.A. / B.Des / Mass Comm)',
  'Postgraduate / Master’s Degree (M.Tech / M.S. / MCA / M.Sc)',
  'Diploma / Polytechnic / Associate Degree',
  'High School / Pre-University (10th / 12th)',
  'Self-Taught / Skill-First / Bootcamp Graduate',
] as const;

export interface CareerRoleDetail {
  slug: string;
  title: string;
  category: string;
  categoryGroup: CareerCategoryGroup;
  track: 'TECHNICAL' | 'NON_TECHNICAL' | 'HYBRID';
  complexity: 'Low' | 'Medium' | 'High' | 'Very High';
  reliance: 'Heavy Code/Automation' | 'Moderate Code' | 'Systems/Config' | 'Strategy/Creative';
  shortDesc: string;
  description: string;
  averageSalary: string;
  growthRate: string;
  marketDemand: 'VERY_HIGH' | 'HIGH' | 'MODERATE' | 'SPECIALIZED';
  openRolesCount: number;
  codingLanguages: string[];
  isLegacyCompat?: boolean;
  responsibilities: string[];
  tasks: string[];
  requiredSkills: Array<{
    name: string;
    level: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
    importance: number;
    description: string;
  }>;
  beginnerPath: string[];
  intermediatePath: string[];
  advancedPath: string[];
  interviewTopics: string[];
  resumeKeywords: string[];
}

export const CAREER_ROLES_CATALOG: CareerRoleDetail[] = [
  // ================= CATEGORY 1: AI, DATA & ANALYTICS =================
  {
    slug: 'machine-learning-engineer',
    title: 'AI / Machine Learning Engineer',
    category: 'AI, Data & Analytics',
    categoryGroup: 'AI & Data',
    track: 'TECHNICAL',
    complexity: 'Very High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Train, evaluate, and deploy production ML models.',
    description:
      'AI / Machine Learning Engineers build, train, evaluate, and operationalize predictive models and deep neural networks with reliable feature pipelines.',
    averageSalary: '$130,000 / yr',
    growthRate: '+34% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 3180,
    codingLanguages: ['Python', 'SQL', 'C++ (basics)'],
    responsibilities: [
      'Clean datasets and engineer predictive features from structured and unstructured sources',
      'Train and tune supervised, unsupervised, and neural network architectures',
      'Benchmark model generalization using cross-validation and ROC-AUC metrics',
      'Package low-latency inference services with automated drift checks',
    ],
    tasks: [
      'Build reproducible Scikit-Learn and PyTorch training runs with artifact versioning',
      'Optimize feature extraction SQL queries and vectorized NumPy transforms',
      'Deploy quantized inference endpoints and track validation accuracy over time',
    ],
    requiredSkills: [
      { name: 'Supervised / Unsupervised ML', level: 'L4', importance: 0.95, description: 'Regression, classification, clustering, and ensemble tree models' },
      { name: 'Neural Networks', level: 'L4', importance: 0.9, description: 'Backpropagation, loss optimization, and deep learning architectures' },
      { name: 'Model Evaluation', level: 'L3', importance: 0.9, description: 'Cross-validation, precision/recall, ROC-AUC, and bias-variance tuning' },
      { name: 'Feature Engineering', level: 'L4', importance: 0.85, description: 'Scaling, encoding, leakage prevention, and feature pipelines' },
    ],
    beginnerPath: ['Python & NumPy Basics', 'Descriptive Statistics', 'Supervised Regression & Classification', 'Train/Test Validation'],
    intermediatePath: ['Tree Ensembles & XGBoost', 'Neural Network Foundations', 'Feature Engineering Pipelines', 'Model Evaluation & Tuning'],
    advancedPath: ['Deep Learning Optimization', 'Distributed Training Workflows', 'Quantized Model Serving', 'Drift Detection & MLOps'],
    interviewTopics: ['Bias-Variance Trade-off', 'Regularization (L1/L2)', 'Class Imbalance Handling', 'Gradient Descent Variants', 'Inference Latency Tuning'],
    resumeKeywords: ['Python', 'SQL', 'C++', 'Supervised ML', 'Neural Networks', 'Model Evaluation', 'Feature Engineering', 'PyTorch', 'Scikit-Learn'],
  },
  {
    slug: 'data-analyst',
    title: 'Data Analyst / Business Intelligence Analyst',
    category: 'AI, Data & Analytics',
    categoryGroup: 'AI & Data',
    track: 'TECHNICAL',
    complexity: 'Medium',
    reliance: 'Moderate Code',
    shortDesc: 'Turn raw datasets into actionable BI insights.',
    description:
      'Data & Business Intelligence Analysts clean operational datasets, run exploratory statistical analysis, and deliver clear executive dashboards.',
    averageSalary: '$88,000 / yr',
    growthRate: '+25% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 3920,
    codingLanguages: ['SQL', 'Python (Pandas/NumPy)', 'R'],
    responsibilities: [
      'Clean, normalize, and reconcile multi-source operational datasets',
      'Perform exploratory data analysis and statistical trend modeling',
      'Author window-function SQL reports for revenue and retention cohorts',
      'Build interactive executive BI dashboards with clear visual narratives',
    ],
    tasks: [
      'Write optimized SQL CTEs and aggregations across warehouse tables',
      'Automate recurring Pandas cleaning notebooks for weekly KPI syncs',
      'Spot anomalies, seasonality, and statistical variance in funnel metrics',
    ],
    requiredSkills: [
      { name: 'Data Cleaning', level: 'L4', importance: 0.95, description: 'Deduplication, null imputation, type normalization, and outlier handling' },
      { name: 'Exploratory Analysis', level: 'L4', importance: 0.9, description: 'Pandas profiling, cohort slicing, correlation checks, and distributions' },
      { name: 'Statistical Modeling', level: 'L3', importance: 0.85, description: 'Hypothesis testing, regressions, confidence intervals, and trend forecasting' },
      { name: 'Dashboard Storytelling', level: 'L4', importance: 0.85, description: 'KPI hierarchy, chart selection, and stakeholder decision framing' },
    ],
    beginnerPath: ['SQL SELECT & Aggregations', 'Data Cleaning Basics', 'Spreadsheet & CSV Profiling', 'Charting Fundamentals'],
    intermediatePath: ['SQL Window Functions & CTEs', 'Python Pandas Exploratory Analysis', 'Statistical Significance Testing', 'BI Dashboard Design'],
    advancedPath: ['Predictive Cohort Modeling', 'Warehouse Metric Modeling (dbt)', 'Automated BI Pipelines', 'Executive Narrative Synthesis'],
    interviewTopics: ['SQL Window Functions (RANK/LAG)', 'Handling Missing Data', 'Choosing Right Chart Types', 'Statistical Significance', 'KPI Decomposition'],
    resumeKeywords: ['SQL', 'Python', 'Pandas', 'NumPy', 'R', 'Data Cleaning', 'Exploratory Analysis', 'Statistical Modeling', 'Dashboard Storytelling'],
  },
  {
    slug: 'genai-automation-specialist',
    title: 'GenAI & Automation Specialist',
    category: 'AI, Data & Analytics',
    categoryGroup: 'AI & Data',
    track: 'HYBRID',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Build RAG pipelines and automated LLM workflows.',
    description:
      'GenAI & Automation Specialists design reliable prompt architectures, retrieval-augmented generation (RAG) systems, and API-driven workflow automations.',
    averageSalary: '$118,000 / yr',
    growthRate: '+48% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 2740,
    codingLanguages: ['Python', 'JavaScript / TypeScript', 'JSON'],
    responsibilities: [
      'Engineer structured prompt templates with deterministic JSON schema outputs',
      'Build RAG ingestion, chunking, embedding, and hybrid retrieval pipelines',
      'Connect LLM APIs with external SaaS webhooks and internal automation tools',
      'Evaluate hallucination rates, fallback routing, and token cost budgets',
    ],
    tasks: [
      'Implement semantic document chunking and vector similarity lookup',
      'Build multi-step workflow automations with strict validation guardrails',
      'Benchmark prompt accuracy across edge-case user queries',
    ],
    requiredSkills: [
      { name: 'Prompt Engineering', level: 'L4', importance: 0.95, description: 'Few-shot framing, system constraints, chain-of-thought, and guardrails' },
      { name: 'RAG Pipelines', level: 'L4', importance: 0.9, description: 'Document chunking, embeddings, vector retrieval, and reranking' },
      { name: 'LLM API Integration', level: 'L4', importance: 0.9, description: 'Streaming responses, function/tool calling, retries, and JSON schemas' },
      { name: 'Workflow Automation', level: 'L3', importance: 0.85, description: 'Event triggers, multi-step orchestration, webhooks, and error recovery' },
    ],
    beginnerPath: ['Structured Prompting & JSON', 'LLM API Calling Basics', 'Text Chunking Concepts', 'Webhook Automation'],
    intermediatePath: ['Vector Embeddings & RAG', 'Tool-Calling Agents', 'TypeScript / Python Automations', 'Eval Dataset Testing'],
    advancedPath: ['Hybrid Search & Rerankers', 'Multi-Agent Guardrails', 'Latency & Token Optimization', 'Enterprise Workflow Governance'],
    interviewTopics: ['RAG Retrieval Failure Modes', 'Structured JSON Output Enforcement', 'Prompt Injection Defense', 'Chunk Size Trade-offs', 'Workflow Idempotency'],
    resumeKeywords: ['Python', 'JavaScript', 'TypeScript', 'JSON', 'Prompt Engineering', 'RAG Pipelines', 'LLM APIs', 'Workflow Automation'],
  },

  // ================= CATEGORY 2: SOFTWARE & WEB DEVELOPMENT =================
  {
    slug: 'full-stack-developer',
    title: 'Full-Stack Web Developer',
    category: 'Software & Web Development',
    categoryGroup: 'Software & Web',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Build end-to-end web apps, APIs, and databases.',
    description:
      'Full-Stack Web Developers design interactive user interfaces, REST API services, authentication flows, and relational/NoSQL database schemas.',
    averageSalary: '$112,000 / yr',
    growthRate: '+24% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 4450,
    codingLanguages: ['JavaScript', 'TypeScript', 'HTML/CSS', 'SQL'],
    responsibilities: [
      'Build responsive frontend screens and reusable TypeScript UI components',
      'Architect secure REST API endpoints with schema validation and auth middleware',
      'Design normalized relational tables and efficient SQL/NoSQL queries',
      'Manage Git workflows, automated tests, and cloud production deployments',
    ],
    tasks: [
      'Implement JWT/session authentication and role-based route protection',
      'Connect React forms to typed REST endpoints with optimistic error handling',
      'Write database migrations and profile slow end-to-end requests',
    ],
    requiredSkills: [
      { name: 'JavaScript', level: 'L4', importance: 0.95, description: 'ES6+, async control flow, DOM, and browser/server execution' },
      { name: 'REST APIs', level: 'L4', importance: 0.95, description: 'Resource routing, HTTP semantics, validation, and error handling' },
      { name: 'Relational & NoSQL Databases', level: 'L4', importance: 0.9, description: 'Schema design, SQL joins, indexing, and document modeling' },
      { name: 'Authentication', level: 'L3', importance: 0.85, description: 'Password hashing, JWT, OAuth2 sessions, and CORS/CSRF safety' },
      { name: 'Git & Deployment', level: 'L3', importance: 0.85, description: 'Branching workflows, environment configs, CI builds, and hosting' },
    ],
    beginnerPath: ['HTML/CSS & Responsive Layouts', 'JavaScript Fundamentals', 'SQL CRUD Basics', 'Git Version Control'],
    intermediatePath: ['TypeScript & React Apps', 'REST API Design', 'Auth & Session Security', 'Cloud Deployment'],
    advancedPath: ['End-to-End Type Safety', 'Database Query Optimization', 'Caching & Rate Limiting', 'CI/CD Release Pipelines'],
    interviewTopics: ['REST API Idempotency', 'SQL vs NoSQL Modeling', 'JWT vs Cookie Sessions', 'CORS & Preflight Checks', 'Deployment Rollbacks'],
    resumeKeywords: ['JavaScript', 'TypeScript', 'HTML/CSS', 'SQL', 'REST APIs', 'Authentication', 'Git', 'Full-Stack'],
  },
  {
    slug: 'frontend-developer',
    title: 'Frontend / React Developer',
    category: 'Software & Web Development',
    categoryGroup: 'Software & Web',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Craft fast React interfaces and accessible design systems.',
    description:
      'Frontend / React Developers engineer modular component architectures, predictable state management, responsive layouts, and high Lighthouse performance.',
    averageSalary: '$98,000 / yr',
    growthRate: '+22% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 3680,
    codingLanguages: ['JavaScript (ES6+)', 'TypeScript', 'HTML5', 'CSS3'],
    responsibilities: [
      'Build reusable, accessible React component libraries using TypeScript',
      'Manage complex local and server state cleanly without prop drilling',
      'Implement responsive CSS Grid/Flexbox layouts with zero layout shift',
      'Optimize bundle size, rendering performance, and Core Web Vitals',
    ],
    tasks: [
      'Refactor slow components using memoization and code splitting',
      'Wire custom React hooks to async REST APIs with loading/error states',
      'Verify keyboard navigation and semantic HTML5 accessibility landmarks',
    ],
    requiredSkills: [
      { name: 'Component Architecture', level: 'L4', importance: 0.95, description: 'Composable UI primitives, strict TypeScript props, and clean boundaries' },
      { name: 'State Management', level: 'L4', importance: 0.9, description: 'Hooks, context, reducer patterns, and async cache synchronization' },
      { name: 'Responsive UI', level: 'L4', importance: 0.9, description: 'CSS Grid, Flexbox, fluid typography, and mobile-first breakpoints' },
      { name: 'Web Performance', level: 'L3', importance: 0.85, description: 'Code splitting, memoization, SSR/hydration, and Core Web Vitals' },
    ],
    beginnerPath: ['HTML5 Semantics', 'CSS3 Flexbox & Grid', 'ES6+ JavaScript Basics', 'React JSX & useState'],
    intermediatePath: ['TypeScript with React', 'useEffect & Custom Hooks', 'Async REST Data Fetching', 'State Debugging Patterns'],
    advancedPath: ['useMemo / useCallback Tuning', 'Code Splitting & Lazy Loading', 'SSR & Hydration Safety', 'XSS Defense & UI Architecture'],
    interviewTopics: ['React Re-render Optimization', 'useEffect Dependency Pitfalls', 'SSR vs CSR Hydration', 'XSS Prevention in UI', 'CSS Specificity & Layout'],
    resumeKeywords: ['JavaScript', 'ES6+', 'TypeScript', 'HTML5', 'CSS3', 'React', 'Component Architecture', 'State Management', 'Web Performance'],
  },
  {
    slug: 'backend-developer',
    title: 'Backend / API Engineer',
    category: 'Software & Web Development',
    categoryGroup: 'Software & Web',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Architect scalable APIs, indexed databases, and microservices.',
    description:
      'Backend / API Engineers build fault-tolerant server architectures, optimize database indexing and caching, and secure distributed microservices.',
    averageSalary: '$114,000 / yr',
    growthRate: '+23% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 3820,
    codingLanguages: ['Python', 'Node.js (JS)', 'Java', 'SQL'],
    responsibilities: [
      'Design high-throughput REST/RPC APIs with clean service boundaries',
      'Tune B-Tree database indexes, transactions, and connection pools',
      'Implement Redis caching layers and rate-limiting middleware',
      'Secure microservices with strict input validation and zero-trust auth',
    ],
    tasks: [
      'Eliminate N+1 query bottlenecks using EXPLAIN execution plans',
      'Implement idempotent payment/webhook endpoints with retry guards',
      'Write integration tests for concurrent transactions and lock handling',
    ],
    requiredSkills: [
      { name: 'System Design', level: 'L4', importance: 0.95, description: 'Load balancing, queues, horizontal scaling, and service boundaries' },
      { name: 'Database Indexing', level: 'L4', importance: 0.9, description: 'Composite indexes, query plans, ACID transactions, and normalization' },
      { name: 'Caching', level: 'L4', importance: 0.85, description: 'Cache-aside, TTL invalidation, Redis structures, and thundering herd control' },
      { name: 'Microservices & Security', level: 'L3', importance: 0.85, description: 'Service contracts, RBAC auth, input sanitization, and rate limiting' },
    ],
    beginnerPath: ['HTTP Methods & Status Codes', 'SQL SELECT & Joins', 'Basic Server Routing', 'JSON Serialization'],
    intermediatePath: ['B-Tree Indexing & Query Tuning', 'Redis Cache Patterns', 'JWT & RBAC Security', 'Async Workers & Queues'],
    advancedPath: ['Distributed Locks & Idempotency', 'Database Sharding & Replication', 'Circuit Breakers & Observability', 'High-Concurrency System Design'],
    interviewTopics: ['ACID Isolation Levels', 'Database Index Internals', 'Cache Invalidation Trade-offs', 'Idempotent APIs', 'Horizontal Scaling'],
    resumeKeywords: ['Python', 'Node.js', 'Java', 'SQL', 'System Design', 'Database Indexing', 'Caching', 'Microservices', 'APIs'],
  },
  {
    slug: 'devops-platform-engineer',
    title: 'Cloud & DevOps Associate',
    category: 'Software & Web Development',
    categoryGroup: 'Software & Web',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Systems/Config',
    shortDesc: 'Automate CI/CD pipelines, Docker containers, and cloud.',
    description:
      'Cloud & DevOps Associates streamline software delivery with automated CI/CD workflows, Docker containers, Linux administration, and cloud networking.',
    averageSalary: '$108,000 / yr',
    growthRate: '+27% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 3350,
    codingLanguages: ['Bash / Shell', 'Python', 'YAML', 'HCL (Terraform)'],
    responsibilities: [
      'Build automated CI/CD test and deployment pipelines in GitHub Actions',
      'Author minimal multi-stage Dockerfiles and container compose stacks',
      'Manage Linux processes, systemd services, permissions, and shell scripts',
      'Configure cloud VPC subnets, security groups, DNS, and Terraform IaC',
    ],
    tasks: [
      'Automate zero-downtime staging-to-production deployment workflows',
      'Write Bash/Python health checks and log rotation monitors',
      'Modularize reusable Terraform cloud infrastructure templates',
    ],
    requiredSkills: [
      { name: 'CI/CD Pipelines', level: 'L4', importance: 0.95, description: 'Automated testing, artifact caching, secret scanning, and rollbacks' },
      { name: 'Containerization (Docker)', level: 'L4', importance: 0.9, description: 'Multi-stage images, container networking, volumes, and compose' },
      { name: 'Linux Administration', level: 'L4', importance: 0.85, description: 'Bash scripting, permissions, process inspection, and firewall rules' },
      { name: 'Cloud Networking', level: 'L3', importance: 0.85, description: 'Subnets, load balancers, TLS certificates, IAM, and Terraform IaC' },
    ],
    beginnerPath: ['Linux CLI & File Permissions', 'Bash Scripting Essentials', 'Docker Containers 101', 'YAML Workflow Syntax'],
    intermediatePath: ['GitHub Actions CI/CD', 'Docker Multi-Stage Builds', 'Terraform Infrastructure as Code', 'Cloud VPC & IAM Basics'],
    advancedPath: ['Kubernetes Deployments', 'Zero-Downtime Blue/Green', 'Automated Cloud Security', 'Observability & Incident Runbooks'],
    interviewTopics: ['Docker Layer Caching', 'Blue-Green vs Canary Releases', 'Terraform State Locking', 'Linux Process & Port Debugging', 'VPC Subnet Routing'],
    resumeKeywords: ['Bash', 'Shell', 'Python', 'YAML', 'HCL', 'Terraform', 'CI/CD', 'Docker', 'Linux', 'Cloud Networking'],
  },

  // ================= CATEGORY 3: DESIGN & DIGITAL MEDIA =================
  {
    slug: 'ui-ux-designer',
    title: 'UI/UX & Product Designer',
    category: 'Design & Digital Media',
    categoryGroup: 'Design & Media',
    track: 'HYBRID',
    complexity: 'Medium',
    reliance: 'Strategy/Creative',
    shortDesc: 'Design accessible interfaces, systems, and user prototypes.',
    description:
      'UI/UX & Product Designers conduct user research, map intuitive flows, build scalable design systems, and prototype accessible web interfaces.',
    averageSalary: '$92,000 / yr',
    growthRate: '+19% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2290,
    codingLanguages: ['HTML5', 'CSS3', 'JavaScript (UI interactions)'],
    responsibilities: [
      'Translate user interviews and usability tests into clean journey maps',
      'Create low-fidelity wireframes and interactive clickable prototypes',
      'Maintain reusable component libraries and spacing/color design tokens',
      'Ensure WCAG AA color contrast, focus visibility, and semantic markup',
    ],
    tasks: [
      'Audit onboarding funnels to eliminate friction and drop-off points',
      'Collaborate with frontend developers on CSS layout fidelity and states',
      'Validate responsive mobile and desktop breakpoints before handoff',
    ],
    requiredSkills: [
      { name: 'Wireframing', level: 'L4', importance: 0.9, description: 'Information architecture, user flows, and rapid structural layouts' },
      { name: 'Design Systems', level: 'L4', importance: 0.9, description: 'Component variants, semantic tokens, typography, and spacing rules' },
      { name: 'User Research', level: 'L3', importance: 0.85, description: 'Usability testing, heuristic audits, and task completion analysis' },
      { name: 'Prototyping & Accessibility', level: 'L4', importance: 0.9, description: 'Interactive flows, WCAG contrast, keyboard navigation, and states' },
    ],
    beginnerPath: ['Visual Hierarchy & Grid Layout', 'Low-Fidelity Wireframing', 'HTML5 & CSS3 Basics', 'WCAG Contrast Fundamentals'],
    intermediatePath: ['Modular Design Systems', 'Usability Testing Sessions', 'Interactive UI States & CSS', 'Mobile-First Flows'],
    advancedPath: ['Tokenized Multi-Brand Systems', 'Micro-Interaction Prototyping', 'Conversion UX Auditing', 'Design-to-Code Handoff'],
    interviewTopics: ['Case Study Walkthrough', 'Balancing Delight & Usability', 'WCAG AA Compliance Checks', 'Token Architecture', 'Usability Test Synthesis'],
    resumeKeywords: ['HTML5', 'CSS3', 'JavaScript', 'Wireframing', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility', 'Figma'],
  },
  {
    slug: 'graphic-brand-designer',
    title: 'Graphic & Brand Designer',
    category: 'Design & Digital Media',
    categoryGroup: 'Design & Media',
    track: 'NON_TECHNICAL',
    complexity: 'Medium',
    reliance: 'Strategy/Creative',
    shortDesc: 'Shape brand identity systems, typography, and layout.',
    description:
      'Graphic & Brand Designers craft cohesive visual identities, expressive typographic hierarchies, color systems, and scalable SVG/web brand assets.',
    averageSalary: '$72,000 / yr',
    growthRate: '+14% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 1840,
    codingLanguages: ['HTML/CSS (Web assets)', 'SVG / XML'],
    responsibilities: [
      'Establish cohesive brand guidelines covering typography, color, and grid rules',
      'Design crisp scalable vector logos, icon sets, and campaign visuals',
      'Structure editorial and web visual hierarchy for instant readability',
      'Export lightweight web-ready SVG and CSS style specifications',
    ],
    tasks: [
      'Build type scales and harmonious brand color palettes with contrast safety',
      'Clean up SVG path markup and viewBox alignment for web crispness',
      'Produce launch collateral spanning social cards, decks, and hero visuals',
    ],
    requiredSkills: [
      { name: 'Typography', level: 'L4', importance: 0.95, description: 'Font pairing, modular scales, kerning, tracking, and line-height rhythm' },
      { name: 'Visual Hierarchy', level: 'L4', importance: 0.9, description: 'Focal anchors, whitespace balance, contrast, and directional flow' },
      { name: 'Color Theory', level: 'L4', importance: 0.9, description: 'Palette harmonies, brand tone, accessibility contrast, and semantic states' },
      { name: 'Brand Identity & Layout Systems', level: 'L3', importance: 0.85, description: 'Grid frameworks, vector systems, guidelines, and multi-format assets' },
    ],
    beginnerPath: ['Typography & Grid Basics', 'Color Harmony & Contrast', 'Clean SVG & Vector Exports', 'Brand Consistency Rules'],
    intermediatePath: ['Modular Layout Systems', 'HTML/CSS Brand Asset Styling', 'SVG Optimization & Icons', 'Visual Campaign Packaging'],
    advancedPath: ['Multi-Channel Brand Architecture', 'Motion & Editorial Art Direction', 'Design Guideline Governance', 'Web Brand Performance'],
    interviewTopics: ['Critiquing Typography Pairing', 'SVG vs Raster Asset Decisions', 'Building Brand Guidelines', 'Color Contrast Under Brand Constraints', 'Grid Balance'],
    resumeKeywords: ['HTML/CSS', 'SVG', 'XML', 'Typography', 'Visual Hierarchy', 'Color Theory', 'Brand Identity', 'Layout Systems'],
  },
  {
    slug: 'content-creator-video-editor',
    title: 'Content Creator & Video Editor',
    category: 'Design & Digital Media',
    categoryGroup: 'Design & Media',
    track: 'NON_TECHNICAL',
    complexity: 'Medium',
    reliance: 'Strategy/Creative',
    shortDesc: 'Produce high-retention videos, hooks, and creator pages.',
    description:
      'Content Creators & Video Editors craft compelling short-form and long-form narratives engineered for viewer retention, crisp audio pacing, and high click-through thumbnails.',
    averageSalary: '$66,000 / yr',
    growthRate: '+28% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2150,
    codingLanguages: ['Markdown', 'HTML/CSS (Creator landing pages)'],
    responsibilities: [
      'Script punchy 3-second opening hooks and structured story arcs',
      'Edit multi-track video timelines with rhythmic pacing and pattern interrupts',
      'Mix voiceover levels, EQ, noise reduction, and music ducking cleanly',
      'Design curiosity-driven thumbnails paired with clear Markdown/web show notes',
    ],
    tasks: [
      'Analyze audience retention drop-off curves to tighten edit pacing',
      'Publish creator landing pages and show notes with semantic HTML/Markdown',
      'A/B test thumbnail contrast and title framing for higher CTR',
    ],
    requiredSkills: [
      { name: 'Short-Form Storytelling', level: 'L4', importance: 0.95, description: '3-act compression, hook-body-payoff structure, and narrative clarity' },
      { name: 'Pacing & Retention Hooks', level: 'L4', importance: 0.9, description: 'J-cuts/L-cuts, visual rhythm, caption timing, and retention analysis' },
      { name: 'Audio Mixing', level: 'L3', importance: 0.85, description: 'LUFS loudness targets, voice clarity, compression, and BGM ducking' },
      { name: 'Thumbnail Design', level: 'L4', importance: 0.85, description: '3-word rule, visual contrast, focal hierarchy, and CTR alignment' },
    ],
    beginnerPath: ['Story Hooks & Script Markdown', 'Clean Timeline Cuts & Captions', 'Basic Audio Normalization', 'Creator Landing Page HTML'],
    intermediatePath: ['Retention Curve Diagnostics', 'Sound Design & Audio Ducking', 'High-CTR Thumbnail Systems', 'Multi-Platform Repurposing'],
    advancedPath: ['Creator Funnel Pages (HTML/CSS)', 'Editorial Series Strategy', 'Cross-Channel Analytics Optimization', 'Production SOP Automation'],
    interviewTopics: ['Fixing a 15-Second Drop-off', 'Audio Loudness Standards', 'Thumbnail + Title Alignment', 'Short vs Long-Form Pacing', 'Creator Audience Funnels'],
    resumeKeywords: ['Markdown', 'HTML/CSS', 'Short-Form Storytelling', 'Pacing', 'Retention Hooks', 'Audio Mixing', 'Thumbnail Design'],
  },

  // ================= CATEGORY 4: BUSINESS, GROWTH & MARKETING =================
  {
    slug: 'digital-marketing-specialist',
    title: 'Digital Marketing Specialist',
    category: 'Business, Growth & Marketing',
    categoryGroup: 'Business & Marketing',
    track: 'NON_TECHNICAL',
    complexity: 'Medium',
    reliance: 'Strategy/Creative',
    shortDesc: 'Drive SEO growth, paid acquisition, and CRO.',
    description:
      'Digital Marketing Specialists orchestrate high-ROI organic and paid acquisition funnels, technical SEO schema, conversion testing, and funnel analytics.',
    averageSalary: '$74,000 / yr',
    growthRate: '+18% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2540,
    codingLanguages: ['HTML (Meta/Schema tags)', 'SQL (Funnel data)', 'JavaScript (Tracking pixels)'],
    responsibilities: [
      'Execute technical and on-page SEO using clean semantic HTML and JSON-LD schema',
      'Manage paid search and social acquisition budgets tuned for target CAC/ROAS',
      'Design landing page A/B tests to elevate conversion rates (CRO)',
      'Query funnel conversion events and configure reliable tracking pixels',
    ],
    tasks: [
      'Implement structured JSON-LD metadata and canonical URL tags',
      'Audit UTM tracking parameters and event pixel firing in browser tools',
      'Report weekly SQL funnel drop-off and channel ROI metrics',
    ],
    requiredSkills: [
      { name: 'SEO & Search Intent', level: 'L4', importance: 0.95, description: 'Keyword clustering, meta/schema markup, technical crawlability, and intent' },
      { name: 'Paid Acquisition', level: 'L3', importance: 0.85, description: 'Google/Meta campaign structure, bidding strategy, and creative testing' },
      { name: 'Conversion Rate Optimization (CRO)', level: 'L4', importance: 0.9, description: 'Landing page UX, A/B experiments, copy clarity, and friction removal' },
      { name: 'Analytics', level: 'L4', importance: 0.9, description: 'Funnel SQL queries, GA4 events, UTM hygiene, and channel attribution' },
    ],
    beginnerPath: ['Search Intent & Keyword Mapping', 'HTML Meta & Canonical Tags', 'Tracking Pixel & UTM Basics', 'Conversion Funnel Metrics'],
    intermediatePath: ['JSON-LD Schema & Technical SEO', 'Paid Acquisition Testing', 'SQL Funnel Analysis', 'Landing Page CRO Experiments'],
    advancedPath: ['Multi-Touch Attribution', 'Programmatic SEO Scale', 'CAC/LTV Modeling', 'Server-Side Conversion Tracking'],
    interviewTopics: ['Recovering Organic Traffic Drops', 'Designing a Landing Page CRO Test', 'CAC vs LTV Payback Window', 'Attribution Pitfalls', 'Tracking Pixel Debugging'],
    resumeKeywords: ['HTML', 'SQL', 'JavaScript', 'SEO', 'Paid Acquisition', 'CRO', 'Analytics', 'Google Analytics', 'Schema Markup'],
  },
  {
    slug: 'business-product-analyst',
    title: 'Business / Product Analyst',
    category: 'Business, Growth & Marketing',
    categoryGroup: 'Business & Marketing',
    track: 'HYBRID',
    complexity: 'Medium',
    reliance: 'Moderate Code',
    shortDesc: 'Connect product telemetry, KPIs, and business processes.',
    description:
      'Business / Product Analysts translate stakeholder requirements into clear process maps, query product KPIs in SQL/Python, and validate A/B experiments.',
    averageSalary: '$94,000 / yr',
    growthRate: '+23% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 2890,
    codingLanguages: ['SQL', 'Python (Data analysis)', 'Excel Formulas'],
    responsibilities: [
      'Gather functional requirements and document operational workflow maps',
      'Define north-star KPIs, activation metrics, and funnel conversion benchmarks',
      'Evaluate product A/B tests for sample power, bias, and statistical lift',
      'Synthesize SQL, Python, and spreadsheet analyses into decision briefs',
    ],
    tasks: [
      'Track feature adoption cohorts with SQL joins and window functions',
      'Build automated Excel and Python sensitivity models for pricing shifts',
      'Run root-cause diagnostics on sudden retention or conversion changes',
    ],
    requiredSkills: [
      { name: 'Requirement Gathering', level: 'L4', importance: 0.9, description: 'Stakeholder interviews, acceptance criteria, and scope clarity' },
      { name: 'KPI & Funnel Metrics', level: 'L4', importance: 0.95, description: 'Activation, retention cohorts, conversion ratios, and SQL reporting' },
      { name: 'A/B Testing', level: 'L3', importance: 0.9, description: 'Control/variant design, p-values, guardrail metrics, and novelty bias' },
      { name: 'Process Mapping', level: 'L3', importance: 0.85, description: 'Swimlane diagrams, bottleneck analysis, and workflow optimization' },
    ],
    beginnerPath: ['Excel Lookup & Pivot Formulas', 'SQL Joins & Funnel Queries', 'Process Flow Mapping', 'Requirement Documentation'],
    intermediatePath: ['Cohort & Retention SQL', 'Python Funnel Diagnostics', 'A/B Test Significance Math', 'Executive KPI Reviews'],
    advancedPath: ['Cross-Functional Metric Trees', 'Experimentation Platform Governance', 'Unit Economics Modeling', 'Automated Insight Reporting'],
    interviewTopics: ['Diagnosing a DAU Drop', 'Selecting Guardrail Metrics for A/B Tests', 'Translating Vague Stakeholder Requests', 'SQL Cohort Calculations', 'Process Bottleneck Audits'],
    resumeKeywords: ['SQL', 'Python', 'Excel Formulas', 'Requirement Gathering', 'KPI Metrics', 'Funnel Metrics', 'A/B Testing', 'Process Mapping'],
  },
  {
    slug: 'technical-product-manager',
    title: 'Associate Product Manager (APM)',
    category: 'Business, Growth & Marketing',
    categoryGroup: 'Business & Marketing',
    track: 'HYBRID',
    complexity: 'High',
    reliance: 'Strategy/Creative',
    shortDesc: 'Shape roadmaps, user stories, and product launches.',
    description:
      'Associate Product Managers partner with engineering and design to prioritize high-impact features, write crisp user stories, query product SQL metrics, and drive go-to-market launches.',
    averageSalary: '$105,000 / yr',
    growthRate: '+21% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2480,
    codingLanguages: ['SQL (Product metrics)', 'JSON / REST basics'],
    responsibilities: [
      'Maintain prioritized quarterly product roadmaps tied to measurable KPIs',
      'Author clear PRDs and user stories with testable acceptance criteria',
      'Evaluate feature trade-offs using RICE/MoSCoW prioritization frameworks',
      'Coordinate cross-functional go-to-market launches and post-launch telemetry',
    ],
    tasks: [
      'Query product adoption events using SQL to validate feature hypotheses',
      'Inspect REST/JSON API payload contracts during sprint handoffs',
      'Synthesize customer interviews into crisp problem statements',
    ],
    requiredSkills: [
      { name: 'Product Roadmapping', level: 'L4', importance: 0.95, description: 'Outcome-driven sequencing, quarterly milestones, and stakeholder alignment' },
      { name: 'User Stories', level: 'L4', importance: 0.9, description: 'Given/When/Then acceptance criteria, edge cases, and PRDs' },
      { name: 'Prioritization Frameworks', level: 'L4', importance: 0.9, description: 'RICE scoring, Kano model, effort vs impact trade-offs' },
      { name: 'Go-To-Market Strategy', level: 'L3', importance: 0.85, description: 'Launch checklists, positioning, rollout tiers, and adoption tracking' },
    ],
    beginnerPath: ['User Story & PRD Writing', 'SQL Product Metric Basics', 'JSON / REST Payload Literacy', 'RICE Prioritization'],
    intermediatePath: ['Outcome Roadmapping', 'Funnel Telemetry Diagnostics', 'API Feature Scoping', 'GTM Launch Execution'],
    advancedPath: ['Platform Pricing & Packaging', 'Multi-Segment Experimentation', 'Tech Debt vs Feature Balancing', 'Executive Product Strategy'],
    interviewTopics: ['Prioritizing Competing Features', 'Designing Onboarding Metrics', 'Reading JSON/REST Trade-offs', 'Handling Launch Rollbacks', 'GTM Launch Plan'],
    resumeKeywords: ['SQL', 'JSON', 'REST', 'Product Roadmapping', 'User Stories', 'Prioritization Frameworks', 'Go-To-Market', 'APM'],
  },
  {
    slug: 'growth-operations-associate',
    title: 'Growth & Operations Associate',
    category: 'Business, Growth & Marketing',
    categoryGroup: 'Business & Marketing',
    track: 'HYBRID',
    complexity: 'Medium',
    reliance: 'Moderate Code',
    shortDesc: 'Scale CRM automations, SOPs, and lifecycle funnels.',
    description:
      'Growth & Operations Associates optimize user lifecycle funnels, automate CRM workflows via Apps Script and SQL, standardize operating procedures, and improve unit economics.',
    averageSalary: '$76,000 / yr',
    growthRate: '+22% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2040,
    codingLanguages: ['SQL', 'Google Apps Script (JavaScript)'],
    responsibilities: [
      'Audit and optimize user acquisition-to-retention lifecycle funnels',
      'Automate repetitive CRM routing, alerts, and reporting via Apps Script',
      'Document repeatable team SOPs that reduce operational turnaround times',
      'Track contribution margin, CAC payback, and cohort unit economics',
    ],
    tasks: [
      'Write SQL queries to segment dormant vs activated CRM accounts',
      'Build Google Apps Script triggers syncing forms, sheets, and webhooks',
      'Eliminate manual handoff delays across sales and onboarding ops',
    ],
    requiredSkills: [
      { name: 'Lifecycle Funnels', level: 'L4', importance: 0.9, description: 'Activation triggers, retention loops, churn interventions, and segmentation' },
      { name: 'CRM Automation', level: 'L4', importance: 0.9, description: 'Lead routing, workflow triggers, Apps Script webhooks, and data hygiene' },
      { name: 'SOP Optimization', level: 'L3', importance: 0.85, description: 'Playbook standardization, SLA tracking, and cycle-time reduction' },
      { name: 'Unit Economics', level: 'L3', importance: 0.85, description: 'CAC, LTV, gross margin, payback period, and cohort profitability' },
    ],
    beginnerPath: ['Funnel Stage Mapping', 'SQL CRM Segmentation', 'Apps Script Trigger Basics', 'SOP Documentation'],
    intermediatePath: ['Automated CRM Workflows', 'Cohort Retention Analysis', 'Unit Economics Spreadsheets', 'SLA Bottleneck Audits'],
    advancedPath: ['Multi-System RevOps Sync', 'Predictive Churn Triggers', 'Scalable Ops Automation', 'Margin Expansion Strategy'],
    interviewTopics: ['Fixing Onboarding Drop-off', 'Designing Automated CRM Alerts', 'CAC Payback Calculation', 'Standardizing Chaotic Workflows', 'SQL Segment Debugging'],
    resumeKeywords: ['SQL', 'Google Apps Script', 'JavaScript', 'Lifecycle Funnels', 'CRM Automation', 'SOP Optimization', 'Unit Economics'],
  },

  // ================= CATEGORY 5: CYBERSECURITY & CORE TECH =================
  {
    slug: 'cybersecurity-architect',
    title: 'Cybersecurity / SOC Analyst',
    category: 'Cybersecurity & Core Tech',
    categoryGroup: 'Cybersecurity & Core Tech',
    track: 'TECHNICAL',
    complexity: 'Very High',
    reliance: 'Systems/Config',
    shortDesc: 'Detect network threats, triage alerts, and harden.',
    description:
      'Cybersecurity / SOC Analysts monitor network protocols, investigate SIEM threat alerts, run vulnerability assessments, apply Zero Trust Threat Modeling, and execute rapid incident containment.',
    averageSalary: '$118,000 / yr',
    growthRate: '+32% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 2650,
    codingLanguages: ['Python', 'Bash / PowerShell', 'SQL'],
    responsibilities: [
      'Analyze TCP/IP, DNS, HTTP, and TLS traffic logs for anomalous patterns',
      'Triage SIEM security alerts and correlate indicators of compromise with SQL',
      'Conduct OWASP/network vulnerability scans and prioritize CVSS remediations',
      'Execute incident containment runbooks and Zero Trust threat modeling checks',
    ],
    tasks: [
      'Write Python and Bash/PowerShell scripts to parse suspicious auth logs',
      'Query SIEM event tables in SQL to trace lateral movement timelines',
      'Validate least-privilege IAM rules and close exposed port misconfigurations',
    ],
    requiredSkills: [
      { name: 'Network Protocols', level: 'L4', importance: 0.95, description: 'TCP/IP handshakes, DNS, TLS, firewall inspection, and packet analysis' },
      { name: 'Threat Detection & Zero Trust', level: 'L4', importance: 0.95, description: 'SIEM correlation rules, log triage, Zero Trust boundaries, and IOC hunting' },
      { name: 'Vulnerability Assessment', level: 'L4', importance: 0.9, description: 'OWASP Top 10, CVSS severity triage, patch verification, and Threat Modeling' },
      { name: 'Incident Response', level: 'L3', importance: 0.85, description: 'Containment, eradication, forensic log preservation, and Zero Trust defense' },
    ],
    beginnerPath: ['TCP/IP, DNS & Port Foundations', 'Linux & PowerShell Log Inspection', 'OWASP Top 10 Basics', 'CIA Triad & Least Privilege'],
    intermediatePath: ['SIEM SQL Log Correlation', 'Python Log Parsing Scripts', 'Vulnerability Triage & Threat Modeling', 'SOC Incident Triage'],
    advancedPath: ['Zero Trust Micro-Segmentation', 'MITRE ATT&CK Threat Hunting', 'Automated SOAR Playbooks', 'Forensic Timeline Reconstruction'],
    interviewTopics: ['TCP Handshake & SYN Floods', 'Triaging Suspicious Auth Alerts', 'OWASP Injection Mitigation', 'Zero Trust Principles', 'Incident Containment Steps'],
    resumeKeywords: ['Python', 'Bash', 'PowerShell', 'SQL', 'Network Protocols', 'Threat Detection', 'Vulnerability Assessment', 'Incident Response', 'SOC', 'Zero Trust'],
  },
  {
    slug: 'qa-automation-tester',
    title: 'QA & Automation Testing Engineer',
    category: 'Cybersecurity & Core Tech',
    categoryGroup: 'Cybersecurity & Core Tech',
    track: 'TECHNICAL',
    complexity: 'Medium',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Automate API, UI, and CI regression tests.',
    description:
      'QA & Automation Testing Engineers design structured test suites, build resilient API and end-to-end browser automation scripts, verify SQL database state, and wire quality gates into CI.',
    averageSalary: '$86,000 / yr',
    growthRate: '+20% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2590,
    codingLanguages: ['Python', 'Java', 'JavaScript', 'SQL'],
    responsibilities: [
      'Author boundary-value, equivalence, and negative test case matrices',
      'Automate REST API contract checks and end-to-end Playwright/Selenium flows',
      'Verify database post-conditions directly with SQL assertions',
      'Integrate fast, non-flaky test suites into CI pull-request gates',
    ],
    tasks: [
      'Eliminate flaky selectors using role/test-id locators and explicit waits',
      'Document reproducible bug reports with logs, payloads, and severity tags',
      'Build data-driven regression runners across critical checkout/auth flows',
    ],
    requiredSkills: [
      { name: 'Test Case Design', level: 'L4', importance: 0.95, description: 'Boundary value analysis, state transitions, edge cases, and coverage' },
      { name: 'API & End-to-End Automation', level: 'L4', importance: 0.9, description: 'Playwright/Selenium UI assertions, REST status/schema verification' },
      { name: 'Bug Lifecycle', level: 'L3', importance: 0.85, description: 'Triage, severity vs priority, minimal repro steps, and verification' },
      { name: 'CI Test Integration', level: 'L3', importance: 0.85, description: 'Headless runners, parallel test sharding, and automated PR quality gates' },
    ],
    beginnerPath: ['Boundary & Negative Test Cases', 'HTTP Status & JSON Assertions', 'SQL Verification Queries', 'Bug Report Hygiene'],
    intermediatePath: ['Playwright / Selenium E2E Suites', 'Automated API Test Scripts', 'Fixing Flaky Test Waits', 'CI Pipeline Integration'],
    advancedPath: ['Contract & Load Testing', 'Parallel Sharded Test Grids', 'Visual Regression Diffing', 'Release Quality Engineering'],
    interviewTopics: ['Severity vs Priority', 'Eliminating Flaky UI Tests', 'Testing Edge Inputs & Nulls', 'API Schema Validation', 'CI Quality Gates'],
    resumeKeywords: ['Python', 'Java', 'JavaScript', 'SQL', 'Test Case Design', 'API Automation', 'End-to-End Automation', 'Bug Lifecycle', 'CI Testing'],
  },
  {
    slug: 'iot-embedded-engineer',
    title: 'IoT / Embedded Systems Engineer',
    category: 'Cybersecurity & Core Tech',
    categoryGroup: 'Cybersecurity & Core Tech',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Program microcontrollers, sensor buses, and edge telemetry.',
    description:
      'IoT / Embedded Systems Engineers write deterministic C/C++ and MicroPython firmware for microcontrollers, interface I2C/SPI/UART sensors, and stream reliable edge telemetry.',
    averageSalary: '$108,000 / yr',
    growthRate: '+21% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 1890,
    codingLanguages: ['C', 'C++', 'Python (MicroPython)'],
    responsibilities: [
      'Write deterministic bare-metal and RTOS C/C++ firmware with strict RAM budgets',
      'Interface digital and analog sensors over I2C, SPI, UART, and PWM pins',
      'Implement buffered MQTT/BLE telemetry with checksum validation and sleep modes',
      'Debug timing jitter, interrupts, and hardware register states cleanly',
    ],
    tasks: [
      'Parse raw 16-bit sensor frames using bitwise masks and shifts in C/C++',
      'Keep interrupt service routines (ISRs) minimal with ring-buffer queues',
      'Validate edge packet retries using MicroPython test harnesses',
    ],
    requiredSkills: [
      { name: 'Microcontroller Interfacing', level: 'L4', importance: 0.95, description: 'GPIO, ADC/DAC, PWM timers, interrupts, and memory-mapped registers' },
      { name: 'Sensor Protocols (I2C/SPI/UART)', level: 'L4', importance: 0.9, description: 'Clock/data framing, baud rates, chip-select wiring, and bus arbitration' },
      { name: 'Edge Telemetry', level: 'L3', importance: 0.85, description: 'MQTT payloads, CRC integrity checks, ring buffers, and low-power sleep' },
      { name: 'Embedded C / C++ Optimization', level: 'L4', importance: 0.9, description: 'Bitwise operations, static allocation, volatile semantics, and ISR safety' },
    ],
    beginnerPath: ['C Pointers & Bitwise Math', 'GPIO, ADC & Timer Basics', 'UART Serial Framing', 'MicroPython Sensor Reads'],
    intermediatePath: ['I2C & SPI Bus Drivers', 'Interrupts & Ring Buffers', 'C++ Firmware Structs', 'MQTT Edge Telemetry'],
    advancedPath: ['FreeRTOS Task Scheduling', 'DMA Transfers & Power Budgets', 'OTA Firmware Signing', 'Hardware-in-the-Loop Testing'],
    interviewTopics: ['Volatile Keyword in C', 'I2C vs SPI Trade-offs', 'Interrupt Service Routine Constraints', 'Bitwise Register Masking', 'Avoiding Heap Fragmentation'],
    resumeKeywords: ['C', 'C++', 'Python', 'MicroPython', 'Microcontroller', 'I2C', 'SPI', 'UART', 'Edge Telemetry', 'Embedded Systems'],
  },

  // ================= LEGACY COMPATIBILITY ENTRIES (Preserved for existing test contracts) =================
  {
    slug: 'ai-agentic-ai-engineer',
    title: 'AI / Agentic AI Engineer',
    category: 'Artificial Intelligence & Machine Learning',
    categoryGroup: 'AI & Data',
    track: 'TECHNICAL',
    complexity: 'Very High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Build multi-agent workflows and tool-calling LLM systems.',
    description:
      'Agentic AI Engineers architect autonomous multi-agent systems, Retrieval-Augmented Generation (RAG) vector pipelines, and deterministic tool-calling workflows.',
    averageSalary: '$135,000 / yr',
    growthRate: '+45% YoY',
    marketDemand: 'VERY_HIGH',
    openRolesCount: 2940,
    codingLanguages: ['Python', 'TypeScript', 'JSON'],
    isLegacyCompat: true,
    responsibilities: [
      'Design autonomous agent loops with structured tool-calling schemas',
      'Implement enterprise RAG pipelines using vector search and hybrid retrieval',
      'Evaluate agent completion rates and token cost economics',
    ],
    tasks: [
      'Build self-correcting agent chains with retry mechanisms',
      'Integrate vector embeddings with relational metadata filtering',
    ],
    requiredSkills: [
      { name: 'Python', level: 'L4', importance: 0.95, description: 'Asynchronous Python and typed data validation' },
      { name: 'LLMs & Prompt Engineering', level: 'L4', importance: 0.95, description: 'System instructions, tool calling, and token budgets' },
      { name: 'Vector DBs & pgvector', level: 'L3', importance: 0.9, description: 'Embeddings, similarity search, and chunking' },
      { name: 'Agent Frameworks', level: 'L3', importance: 0.9, description: 'State graphs and memory persistence' },
    ],
    beginnerPath: ['Python Essentials', 'LLM API Fundamentals', 'Prompt Engineering', 'JSON Validation'],
    intermediatePath: ['RAG Pipeline Construction', 'Vector Embeddings', 'Tool-Calling Agents', 'Error Recovery'],
    advancedPath: ['Multi-Agent Collaboration', 'Automated Evals & Guardrails', 'Model Serving'],
    interviewTopics: ['RAG Evaluation', 'Agent Loop Mitigation', 'Function Calling Schemas'],
    resumeKeywords: ['Agentic AI', 'Python', 'LLMs', 'RAG', 'Prompt Engineering'],
  },
  {
    slug: 'data-scientist',
    title: 'Data Scientist',
    category: 'Data & Analytics',
    categoryGroup: 'AI & Data',
    track: 'TECHNICAL',
    complexity: 'High',
    reliance: 'Heavy Code/Automation',
    shortDesc: 'Extract predictive insights using statistical modeling.',
    description:
      'Data Scientists formulate statistical hypotheses, execute A/B experiment designs, and build predictive regression and classification models.',
    averageSalary: '$115,000 / yr',
    growthRate: '+20% YoY',
    marketDemand: 'HIGH',
    openRolesCount: 2800,
    codingLanguages: ['Python', 'SQL', 'R'],
    isLegacyCompat: true,
    responsibilities: [
      'Design randomized controlled A/B experiments',
      'Construct predictive regression and classification pipelines',
    ],
    tasks: ['Write window-function analytical SQL queries', 'Validate statistical power'],
    requiredSkills: [
      { name: 'Python & R', level: 'L4', importance: 0.95, description: 'Statistical programming and EDA' },
      { name: 'SQL & Analytics DBs', level: 'L4', importance: 0.9, description: 'Window functions and CTEs' },
      { name: 'A/B Testing & Statistics', level: 'L4', importance: 0.9, description: 'Hypothesis testing and causal inference' },
      { name: 'Predictive Modeling', level: 'L3', importance: 0.85, description: 'Classification and regression' },
    ],
    beginnerPath: ['SQL Aggregations', 'Python EDA', 'Statistics Basics'],
    intermediatePath: ['A/B Testing', 'Scikit-Learn Pipelines', 'Data Visualization'],
    advancedPath: ['Causal Inference', 'Time Series Forecasting'],
    interviewTopics: ['p-Value Interpretation', 'SQL Window Functions', 'Model Interpretability'],
    resumeKeywords: ['Data Science', 'Python', 'SQL', 'A/B Testing', 'Statistics'],
  },
  {
    slug: 'talent-acquisition-partner',
    title: 'Talent Acquisition Partner',
    category: 'Operations & HR',
    categoryGroup: 'Business & Marketing',
    track: 'NON_TECHNICAL',
    complexity: 'Medium',
    reliance: 'Strategy/Creative',
    shortDesc: 'Source top talent and run structured interviews.',
    description:
      'Talent Acquisition Partners drive full-lifecycle recruitment, Boolean search sourcing, structured competency interviewing, and offer negotiation.',
    averageSalary: '$74,000 / yr',
    growthRate: '+14% YoY',
    marketDemand: 'MODERATE',
    openRolesCount: 1600,
    codingLanguages: ['Boolean Search', 'SQL (HR metrics)'],
    isLegacyCompat: true,
    responsibilities: [
      'Execute proactive Boolean search and talent mapping',
      'Conduct structured competency interviews and manage ATS pipelines',
    ],
    tasks: ['Manage Greenhouse/Lever pipelines', 'Benchmark compensation offers'],
    requiredSkills: [
      { name: 'Talent Sourcing & Boolean Search', level: 'L4', importance: 0.95, description: 'Advanced search syntax and outreach' },
      { name: 'Structured Interviewing', level: 'L4', importance: 0.9, description: 'Competency rubrics and bias mitigation' },
      { name: 'ATS & Pipeline Management', level: 'L3', importance: 0.85, description: 'Workflow stages and candidate SLAs' },
      { name: 'Offer Negotiation & Closing', level: 'L3', importance: 0.85, description: 'Compensation modeling and closing' },
    ],
    beginnerPath: ['Recruitment Fundamentals', 'Boolean Search Basics', 'Structured Screening'],
    intermediatePath: ['Technical Sourcing', 'Competency Rubrics', 'Offer Negotiation'],
    advancedPath: ['Executive Search', 'Workforce Capacity Modeling'],
    interviewTopics: ['Boolean Sourcing', 'Unbiased Rubrics', 'Offer Closing'],
    resumeKeywords: ['Talent Acquisition', 'Boolean Search', 'Structured Interviewing', 'ATS'],
  },
];

export const PRIMARY_CAREER_ROLES: CareerRoleDetail[] = CAREER_ROLES_CATALOG.filter(
  (role) => !role.isLegacyCompat
);

const R2_ROLE_ALIAS_MAP: Record<string, { baseSlug: string; title: string }> = {
  'ai-ml-engineer': { baseSlug: 'machine-learning-engineer', title: 'AI / ML Engineer' },
  'python-developer': { baseSlug: 'backend-developer', title: 'Python Developer' },
  'cloud-engineer': { baseSlug: 'devops-platform-engineer', title: 'Cloud Engineer' },
  'data-engineer': { baseSlug: 'data-analyst', title: 'Data Engineer' },
  'software-engineer': { baseSlug: 'full-stack-developer', title: 'Software Engineer' },
};

export function getCareerBySlug(slug: string): CareerRoleDetail | undefined {
  const direct = CAREER_ROLES_CATALOG.find((c) => c.slug === slug);
  if (direct) return direct;
  const alias = R2_ROLE_ALIAS_MAP[slug];
  if (!alias) return undefined;
  const base = CAREER_ROLES_CATALOG.find((c) => c.slug === alias.baseSlug);
  if (!base) return undefined;
  return {
    ...base,
    slug,
    title: alias.title,
  };
}

export function mapCareerSlugToR1Pathway(slug?: string | null): 'python-developer' | 'data-analyst' | 'ai-ml-engineer' | null {
  const s = (slug || '').toLowerCase().trim();
  if (s === 'python-developer' || s === 'backend-developer') return 'python-developer';
  if (s === 'data-analyst' || s === 'data-engineer' || s === 'data-scientist') return 'data-analyst';
  if (
    s === 'ai-ml-engineer' ||
    s === 'machine-learning-engineer' ||
    s === 'genai-automation-specialist' ||
    s === 'ai-agentic-ai-engineer'
  ) {
    return 'ai-ml-engineer';
  }
  return null;
}

/**
 * Maps Step 1 Education selection to the top 2–3 recommended Career Role slugs.
 */
export function getRecommendedSlugsForEducation(education?: string | null): string[] {
  const edu = (education || '').toLowerCase();
  if (edu.includes('computer science, ai & data science')) {
    return ['machine-learning-engineer', 'data-analyst', 'genai-automation-specialist'];
  }
  if (edu.includes('it, electronics & core engineering')) {
    return ['backend-developer', 'devops-platform-engineer', 'iot-embedded-engineer'];
  }
  if (edu.includes('business, commerce & management')) {
    return ['business-product-analyst', 'technical-product-manager', 'growth-operations-associate'];
  }
  if (edu.includes('arts, design, media & humanities')) {
    return ['ui-ux-designer', 'graphic-brand-designer', 'content-creator-video-editor'];
  }
  if (edu.includes('postgraduate')) {
    return ['machine-learning-engineer', 'cybersecurity-architect', 'backend-developer'];
  }
  if (edu.includes('diploma') || edu.includes('polytechnic')) {
    return ['qa-automation-tester', 'iot-embedded-engineer', 'frontend-developer'];
  }
  if (edu.includes('high school') || edu.includes('pre-university')) {
    return ['frontend-developer', 'content-creator-video-editor', 'digital-marketing-specialist'];
  }
  if (edu.includes('self-taught') || edu.includes('bootcamp')) {
    return ['full-stack-developer', 'frontend-developer', 'genai-automation-specialist'];
  }
  // Default / Currently Pursuing Undergraduate
  return ['full-stack-developer', 'data-analyst', 'technical-product-manager'];
}
