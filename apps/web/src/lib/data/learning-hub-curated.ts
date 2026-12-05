import { CareerCategoryGroup } from './careers-data';

export interface CuratedHubTutorial {
  id: string;
  topicTitle: string;
  sourceName:
    | 'W3Schools'
    | 'GeeksforGeeks'
    | 'Hugging Face'
    | 'MDN Web Docs'
    | 'Great Learning Academy'
    | 'Atlassian Product Guides'
    | 'Google PAIR'
    | 'Google Skillshop';
  categoryGroup: CareerCategoryGroup;
  targetSkillTag: string;
  roleSlugs: string[];
  guideUrl: string;
  practiceChallengeId: string;
  language: string;
}

export const CURATED_HUB_TUTORIALS: CuratedHubTutorial[] = [
  // Category 1: AI, Data & Analytics
  {
    id: 'hub-ai-py-01',
    topicTitle: 'Python Vectors, Loops & Matrix Normalization',
    sourceName: 'W3Schools',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Supervised / Unsupervised ML',
    roleSlugs: ['machine-learning-engineer', 'data-analyst', 'genai-automation-specialist', 'ai-agentic-ai-engineer', 'data-scientist'],
    guideUrl: 'https://www.w3schools.com/python/numpy/default.asp',
    practiceChallengeId: 'ch-py-ml-zscore',
    language: 'Python',
  },
  {
    id: 'hub-ai-ml-02',
    topicTitle: 'Supervised Classification & Precision/Recall Metrics',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Model Evaluation',
    roleSlugs: ['machine-learning-engineer', 'data-scientist'],
    guideUrl: 'https://www.geeksforgeeks.org/machine-learning/',
    practiceChallengeId: 'ch-py-ml-f1',
    language: 'Python',
  },
  {
    id: 'hub-ai-eda-03',
    topicTitle: 'Exploratory Data Analysis & Cleaning Pipelines',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Data Cleaning',
    roleSlugs: ['data-analyst', 'machine-learning-engineer', 'data-scientist'],
    guideUrl: 'https://www.geeksforgeeks.org/exploratory-data-analysis-in-python/',
    practiceChallengeId: 'ch-py-eda-clean',
    language: 'Python',
  },
  {
    id: 'hub-ai-sql-04',
    topicTitle: 'SQL Aggregations, Cohort Joins & Window Analytics',
    sourceName: 'W3Schools',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Statistical Modeling',
    roleSlugs: ['data-analyst', 'machine-learning-engineer', 'data-scientist'],
    guideUrl: 'https://www.w3schools.com/sql/',
    practiceChallengeId: 'ch-sql-bi-cohort',
    language: 'SQL',
  },
  {
    id: 'hub-ai-r-05',
    topicTitle: 'R Statistical Summaries & Vector Inference',
    sourceName: 'W3Schools',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Exploratory Analysis',
    roleSlugs: ['data-analyst', 'data-scientist'],
    guideUrl: 'https://www.w3schools.com/r/',
    practiceChallengeId: 'ch-py-eda-clean',
    language: 'Python',
  },
  {
    id: 'hub-ai-hf-06',
    topicTitle: 'Transformer Tokenizers, Embeddings & RAG Workflows',
    sourceName: 'Hugging Face',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'RAG Pipelines',
    roleSlugs: ['genai-automation-specialist', 'ai-agentic-ai-engineer', 'machine-learning-engineer'],
    guideUrl: 'https://huggingface.co/learn/llm-course/chapter1/1',
    practiceChallengeId: 'ch-py-genai-chunker',
    language: 'Python',
  },
  {
    id: 'hub-ai-ds-07',
    topicTitle: 'W3Schools Data Science Foundations & Linear Regressions',
    sourceName: 'W3Schools',
    categoryGroup: 'AI & Data',
    targetSkillTag: 'Feature Engineering',
    roleSlugs: ['data-analyst', 'machine-learning-engineer', 'data-scientist'],
    guideUrl: 'https://www.w3schools.com/datascience/',
    practiceChallengeId: 'ch-py-ml-zscore',
    language: 'Python',
  },

  // Category 2: Software & Web Development
  {
    id: 'hub-web-htmlcss-01',
    topicTitle: 'HTML5 Semantic Landmarks & Responsive Flexbox Grid',
    sourceName: 'W3Schools',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'Responsive UI',
    roleSlugs: ['frontend-developer', 'full-stack-developer'],
    guideUrl: 'https://www.w3schools.com/css/css3_flexbox.asp',
    practiceChallengeId: 'ch-html-fe-layout',
    language: 'HTML/CSS',
  },
  {
    id: 'hub-web-js-02',
    topicTitle: 'ES6+ Closures, Async Promises & State Debugging',
    sourceName: 'MDN Web Docs',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'State Management',
    roleSlugs: ['frontend-developer', 'full-stack-developer'],
    guideUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
    practiceChallengeId: 'ch-js-fe-debounce',
    language: 'JavaScript',
  },
  {
    id: 'hub-web-react-03',
    topicTitle: 'React Components, Custom Hooks & Memo Optimization',
    sourceName: 'W3Schools',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'Component Architecture',
    roleSlugs: ['frontend-developer', 'full-stack-developer'],
    guideUrl: 'https://www.w3schools.com/react/',
    practiceChallengeId: 'ch-js-fs-rate-limit',
    language: 'JavaScript',
  },
  {
    id: 'hub-web-node-04',
    topicTitle: 'Node.js Event Loop, REST API Routing & Middleware',
    sourceName: 'W3Schools',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'REST APIs',
    roleSlugs: ['full-stack-developer', 'backend-developer'],
    guideUrl: 'https://www.w3schools.com/nodejs/',
    practiceChallengeId: 'ch-js-fs-rate-limit',
    language: 'JavaScript',
  },
  {
    id: 'hub-web-sql-05',
    topicTitle: 'Relational Joins, Indexing & Query Filtering',
    sourceName: 'W3Schools',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'Database Indexing',
    roleSlugs: ['full-stack-developer', 'backend-developer'],
    guideUrl: 'https://www.w3schools.com/sql/sql_join.asp',
    practiceChallengeId: 'ch-sql-be-top-customers',
    language: 'SQL',
  },
  {
    id: 'hub-web-dsa-06',
    topicTitle: 'Algorithms, Caching Queues & Backend Java/Python',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'System Design',
    roleSlugs: ['backend-developer', 'full-stack-developer', 'devops-platform-engineer'],
    guideUrl: 'https://www.geeksforgeeks.org/data-structures/',
    practiceChallengeId: 'ch-java-be-lru',
    language: 'Java',
  },
  {
    id: 'hub-web-devops-07',
    topicTitle: 'Linux Permissions, Bash CI Scripts & Container Automation',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'Software & Web',
    targetSkillTag: 'CI/CD Pipelines',
    roleSlugs: ['devops-platform-engineer'],
    guideUrl: 'https://www.geeksforgeeks.org/devops-tutorial/',
    practiceChallengeId: 'ch-py-devops-log-parse',
    language: 'Python',
  },

  // Category 3: Design & Digital Media
  {
    id: 'hub-des-gl-01',
    topicTitle: 'UI/UX Foundations, Wireframing & Heuristic Prototyping',
    sourceName: 'Great Learning Academy',
    categoryGroup: 'Design & Media',
    targetSkillTag: 'Wireframing',
    roleSlugs: ['ui-ux-designer', 'graphic-brand-designer'],
    guideUrl: 'https://www.mygreatlearning.com/academy/learn-for-free/courses/ui-ux',
    practiceChallengeId: 'ch-html-ux-accessible-card',
    language: 'HTML/CSS',
  },
  {
    id: 'hub-des-html5-02',
    topicTitle: 'HTML5 Semantic Landmarks & Accessible Forms',
    sourceName: 'W3Schools',
    categoryGroup: 'Design & Media',
    targetSkillTag: 'Prototyping & Accessibility',
    roleSlugs: ['ui-ux-designer', 'content-creator-video-editor'],
    guideUrl: 'https://www.w3schools.com/html/html5_semantic_elements.asp',
    practiceChallengeId: 'ch-html-ux-accessible-card',
    language: 'HTML/CSS',
  },
  {
    id: 'hub-des-rwd-03',
    topicTitle: 'CSS3 Typography, Color Tokens & Responsive Web Design',
    sourceName: 'W3Schools',
    categoryGroup: 'Design & Media',
    targetSkillTag: 'Design Systems',
    roleSlugs: ['ui-ux-designer', 'graphic-brand-designer', 'content-creator-video-editor'],
    guideUrl: 'https://www.w3schools.com/css/css_rwd_intro.asp',
    practiceChallengeId: 'ch-html-brand-svg-hero',
    language: 'HTML/CSS',
  },

  // Category 4: Business, Growth & Marketing
  {
    id: 'hub-biz-sql-01',
    topicTitle: 'SQL Conversion Funnels, Retention Cohorts & Channel ROI',
    sourceName: 'W3Schools',
    categoryGroup: 'Business & Marketing',
    targetSkillTag: 'Analytics',
    roleSlugs: ['digital-marketing-specialist', 'business-product-analyst', 'technical-product-manager', 'growth-operations-associate'],
    guideUrl: 'https://www.w3schools.com/sql/sql_groupby.asp',
    practiceChallengeId: 'ch-sql-mkt-funnel',
    language: 'SQL',
  },
  {
    id: 'hub-biz-meta-02',
    topicTitle: 'HTML SEO Meta Tags, Canonical Links & Schema Markup',
    sourceName: 'W3Schools',
    categoryGroup: 'Business & Marketing',
    targetSkillTag: 'SEO & Search Intent',
    roleSlugs: ['digital-marketing-specialist'],
    guideUrl: 'https://www.w3schools.com/tags/tag_meta.asp',
    practiceChallengeId: 'ch-html-mkt-seo-meta',
    language: 'HTML/CSS',
  },
  {
    id: 'hub-biz-atlassian-03',
    topicTitle: 'Product Roadmapping, Agile User Stories & Prioritization',
    sourceName: 'Atlassian Product Guides',
    categoryGroup: 'Business & Marketing',
    targetSkillTag: 'Product Roadmapping',
    roleSlugs: ['technical-product-manager', 'business-product-analyst', 'growth-operations-associate'],
    guideUrl: 'https://www.atlassian.com/agile/product-management',
    practiceChallengeId: 'ch-js-pm-rice-sort',
    language: 'JavaScript',
  },
  {
    id: 'hub-biz-pair-04',
    topicTitle: 'Human-Centered AI Product & Experiment Design (PAIR)',
    sourceName: 'Google PAIR',
    categoryGroup: 'Business & Marketing',
    targetSkillTag: 'A/B Testing',
    roleSlugs: ['technical-product-manager', 'business-product-analyst'],
    guideUrl: 'https://pair.withgoogle.com/guidebook/',
    practiceChallengeId: 'ch-sql-ba-abtest',
    language: 'SQL',
  },
  {
    id: 'hub-biz-skillshop-05',
    topicTitle: 'Digital Ads Attribution, Analytics 4 & CRO Optimization',
    sourceName: 'Google Skillshop',
    categoryGroup: 'Business & Marketing',
    targetSkillTag: 'Paid Acquisition',
    roleSlugs: ['digital-marketing-specialist', 'growth-operations-associate'],
    guideUrl: 'https://skillshop.withgoogle.com/',
    practiceChallengeId: 'ch-js-ops-crm-dedupe',
    language: 'JavaScript',
  },

  // Category 5: Cybersecurity & Core Tech
  {
    id: 'hub-sec-gfg-01',
    topicTitle: 'Network Security, OWASP Defense & SOC Incident Triage',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'Cybersecurity & Core Tech',
    targetSkillTag: 'Threat Detection',
    roleSlugs: ['cybersecurity-architect'],
    guideUrl: 'https://www.geeksforgeeks.org/cyber-security-tutorial/',
    practiceChallengeId: 'ch-py-sec-brute-triage',
    language: 'Python',
  },
  {
    id: 'hub-sec-sql-02',
    topicTitle: 'SIEM Security Event Log Querying & Threat Correlation',
    sourceName: 'W3Schools',
    categoryGroup: 'Cybersecurity & Core Tech',
    targetSkillTag: 'Vulnerability Assessment',
    roleSlugs: ['cybersecurity-architect', 'qa-automation-tester'],
    guideUrl: 'https://www.w3schools.com/sql/sql_having.asp',
    practiceChallengeId: 'ch-sql-sec-siem',
    language: 'SQL',
  },
  {
    id: 'hub-qa-gfg-03',
    topicTitle: 'Software Testing Lifecycle, API Assertions & Test Automation',
    sourceName: 'GeeksforGeeks',
    categoryGroup: 'Cybersecurity & Core Tech',
    targetSkillTag: 'API & End-to-End Automation',
    roleSlugs: ['qa-automation-tester'],
    guideUrl: 'https://www.geeksforgeeks.org/software-testing-basics/',
    practiceChallengeId: 'ch-py-qa-boundary',
    language: 'Python',
  },
  {
    id: 'hub-iot-c-04',
    topicTitle: 'Embedded C Registers, Pointers & Bitwise Telemetry',
    sourceName: 'W3Schools',
    categoryGroup: 'Cybersecurity & Core Tech',
    targetSkillTag: 'Microcontroller Interfacing',
    roleSlugs: ['iot-embedded-engineer'],
    guideUrl: 'https://www.w3schools.com/c/',
    practiceChallengeId: 'ch-c-iot-bitmask',
    language: 'C',
  },
  {
    id: 'hub-iot-cpp-05',
    topicTitle: 'Embedded C++ Structs, Ring Buffers & Sensor Parsing',
    sourceName: 'W3Schools',
    categoryGroup: 'Cybersecurity & Core Tech',
    targetSkillTag: 'Edge Telemetry',
    roleSlugs: ['iot-embedded-engineer'],
    guideUrl: 'https://www.w3schools.com/cpp/',
    practiceChallengeId: 'ch-cpp-iot-moving-avg',
    language: 'C++',
  },
];

export function getCuratedHubTutorialsForRole(
  roleSlug: string,
  categoryGroup?: CareerCategoryGroup
): CuratedHubTutorial[] {
  const exact = CURATED_HUB_TUTORIALS.filter((t) => t.roleSlugs.includes(roleSlug));
  if (exact.length >= 3) return exact;
  if (categoryGroup) {
    const byCat = CURATED_HUB_TUTORIALS.filter((t) => t.categoryGroup === categoryGroup);
    return [...exact, ...byCat.filter((c) => !exact.some((e) => e.id === c.id))];
  }
  return CURATED_HUB_TUTORIALS;
}
