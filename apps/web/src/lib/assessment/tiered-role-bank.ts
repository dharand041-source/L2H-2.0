import { computeNormalizedHash } from './normalization';
import { AssessmentDifficulty, AssessmentQuestion } from './question-types';

type TierKey = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

interface CompactTierItem {
  skill: string;
  topic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIdx: 0 | 1 | 2 | 3;
  explanation: string;
}

const TIER_DIFF_MAP: Record<TierKey, AssessmentDifficulty> = {
  BEGINNER: 'L1',
  INTERMEDIATE: 'L3',
  ADVANCED: 'L4',
};

const TIER_ROLE_CATALOG: Record<string, Record<TierKey, CompactTierItem[]>> = {
  'frontend-developer': {
    BEGINNER: [
      {
        skill: 'Responsive UI',
        topic: 'HTML5 Semantic Landmarks',
        prompt: 'Which HTML5 landmark element identifies the primary self-contained content area of a web page for assistive screen readers?',
        options: [
          '<main> marks the dominant unique body content of the document',
          '<div class="wrapper"> automatically registers a semantic landmark',
          '<span> defines block-level landmark regions inside forms',
          '<header> is restricted exclusively to footer navigation links',
        ],
        correctIdx: 0,
        explanation: 'The semantic <main> landmark tells screen readers where the primary page content begins.',
      },
      {
        skill: 'Responsive UI',
        topic: 'CSS Flexbox Alignment',
        prompt: 'In CSS Flexbox with flex-direction: row, which property centers child items along the horizontal main axis?',
        options: [
          'justify-content: center',
          'align-items: baseline',
          'grid-auto-flow: dense',
          'position: sticky',
        ],
        correctIdx: 0,
        explanation: 'justify-content aligns items along the flex container main axis (horizontal when flex-direction is row).',
      },
      {
        skill: 'Component Architecture',
        topic: 'ES6 Array & Object Syntax',
        prompt: 'Which ES6 JavaScript syntax safely extracts the title property from a card object into a local constant?',
        options: [
          'const { title } = card;',
          'let title <- card[title];',
          'extract(card.title) as const;',
          'import title from card;',
        ],
        correctIdx: 0,
        explanation: 'Object destructuring const { title } = card cleanly binds the property value to a variable.',
      },
      {
        skill: 'Component Architecture',
        topic: 'React JSX & Props',
        prompt: 'How does a parent React component pass read-only configuration data down to a child component?',
        options: [
          'Through JSX attributes known as props',
          'By mutating window.localStorage inside render',
          'Via SQL joins inside the DOM tree',
          'By writing inline Python decorators in JSX',
        ],
        correctIdx: 0,
        explanation: 'Props pass immutable input values from parent components down to child UI components.',
      },
      {
        skill: 'State Management',
        topic: 'React useState Hook',
        prompt: 'What happens when you call the state setter returned by React useState with a new value?',
        options: [
          'React schedules a component re-render with the updated state value',
          'React immediately clears all browser cookies and reloads the tab',
          'The variable mutates silently without updating the rendered UI',
          'Only CSS stylesheets are recalculated without running the component function',
        ],
        correctIdx: 0,
        explanation: 'Calling the useState setter enqueues a re-render so the UI reflects the updated state.',
      },
    ],
    INTERMEDIATE: [
      {
        skill: 'State Management',
        topic: 'useEffect Cleanup & Dependencies',
        prompt: 'Why should an event listener or timer registered inside React useEffect return a cleanup function?',
        options: [
          'To unsubscribe stale listeners on unmount or dependency changes and prevent memory leaks',
          'To force useEffect to run synchronously inside CSS keyframes',
          'To compile TypeScript interfaces at browser runtime',
          'To automatically bypass CORS restrictions on REST calls',
        ],
        correctIdx: 0,
        explanation: 'Returning a cleanup callback detaches timers and subscriptions before the next effect or unmount.',
      },
      {
        skill: 'Component Architecture',
        topic: 'Custom React Hooks',
        prompt: 'What naming and compositional rule allows a custom React hook (e.g. useDebounce) to manage stateful logic?',
        options: [
          'Name it starting with "use" and invoke built-in hooks unconditionally at the top level',
          'Wrap every hook call inside conditional if/else blocks inside render',
          'Prefix the file extension with .hook.sql for automatic bundling',
          'Return raw HTML strings instead of state values',
        ],
        correctIdx: 0,
        explanation: 'Custom hooks follow the "use*" convention and call React hooks unconditionally at the top level.',
      },
      {
        skill: 'State Management',
        topic: 'Async REST API Integration',
        prompt: 'When fetching a REST endpoint inside a React component, how should race conditions from fast search typing be prevented?',
        options: [
          'Cancel superseded requests using AbortController in the effect cleanup',
          'Disable the keyboard input permanently after the first character',
          'Store all API responses inside CSS custom properties',
          'Replace fetch() with synchronous while-loops',
        ],
        correctIdx: 0,
        explanation: 'AbortController aborts older in-flight fetch calls so stale responses cannot overwrite fresh results.',
      },
      {
        skill: 'State Management',
        topic: 'React State Debugging',
        prompt: 'A React list fails to update when calling items.push(newItem); setItems(items). Why did React skip rendering?',
        options: [
          'Mutating the array in place keeps the same object reference, failing React Object.is comparison',
          'Array.push only executes inside Node.js and never in browsers',
          'React requires sorting arrays alphabetically before every render',
          'setItems refuses arrays with fewer than ten elements',
        ],
        correctIdx: 0,
        explanation: 'Immutable updates like setItems([...items, newItem]) create a new reference so React detects the change.',
      },
      {
        skill: 'Responsive UI',
        topic: 'TypeScript Generic UI Props',
        prompt: 'How does TypeScript improve reusability in a Table<T> React component?',
        options: [
          'Generics preserve exact row column types for rowRenderers without using any',
          'Generics turn all browser events into untyped strings',
          'Generics replace CSS media queries during production builds',
          'Generics cache REST API tokens automatically in IndexedDB',
        ],
        correctIdx: 0,
        explanation: 'TypeScript generics let UI primitives enforce strict type safety for arbitrary data shapes.',
      },
    ],
    ADVANCED: [
      {
        skill: 'Web Performance',
        topic: 'useMemo, useCallback & React.memo',
        prompt: 'When does pairing React.memo on a child row with useCallback on a parent handler avoid wasted re-renders?',
        options: [
          'When the parent re-renders frequently and the child receives stable function references and props',
          'Whenever the child contains only static plain text with zero props',
          'Only when all callbacks are rewritten as global window functions',
          'It disables DOM painting across the entire browser window',
        ],
        correctIdx: 0,
        explanation: 'React.memo performs shallow prop comparison, which succeeds when handlers retain stable references via useCallback.',
      },
      {
        skill: 'Web Performance',
        topic: 'Route Code Splitting',
        prompt: 'How do dynamic import() and React.lazy reduce Largest Contentful Paint (LCP) on large SPAs?',
        options: [
          'They split heavy non-critical routes into separate chunks loaded on demand rather than initial JS',
          'They inline all third-party video assets inside the HTML <head>',
          'They convert JavaScript files into synchronous C++ executables',
          'They remove browser HTTP caching headers from static assets',
        ],
        correctIdx: 0,
        explanation: 'Code splitting shrinks the initial JavaScript bundle so critical above-the-fold UI hydrates faster.',
      },
      {
        skill: 'Web Performance',
        topic: 'SSR & Hydration Mismatches',
        prompt: 'What causes a React hydration mismatch error in a Next.js Server-Side Rendered page?',
        options: [
          'Initial client JSX reads browser-only APIs like Date.now() or window width differing from server HTML',
          'Using semantic HTML5 tags such as <article> inside JSX',
          'Applying Tailwind utility classes to a button element',
          'Exporting TypeScript types from a shared interface file',
        ],
        correctIdx: 0,
        explanation: 'Server HTML and initial client render must match deterministically; browser-only values belong inside useEffect.',
      },
      {
        skill: 'Component Architecture',
        topic: 'Frontend XSS Security',
        prompt: 'Why is passing unsanitized user input to dangerouslySetInnerHTML a severe frontend security vulnerability?',
        options: [
          'Attackers can inject executable <script> or event handlers leading to Cross-Site Scripting (XSS)',
          'It deletes local TypeScript declaration files on the user machine',
          'It converts UTF-8 characters into raw SQL tables',
          'It forces CSS Flexbox containers into fixed grid tracks',
        ],
        correctIdx: 0,
        explanation: 'Injected HTML can execute arbitrary JavaScript in the user session unless strictly escaped or sanitized with DOMPurify.',
      },
      {
        skill: 'Component Architecture',
        topic: 'Micro-Frontend & Architecture Trade-offs',
        prompt: 'Which pattern isolates shared design system tokens and business logic cleanly across multi-team React apps?',
        options: [
          'Versioned headless primitives, semantic CSS variables, and strict API boundary contracts',
          'Copy-pasting node_modules folders across repositories manually',
          'Storing raw JSX components inside SQL database columns',
          'Using !important overrides on every global element selector',
        ],
        correctIdx: 0,
        explanation: 'Tokenized headless components and strict versioned package boundaries keep large UI codebases maintainable.',
      },
    ],
  },

  'full-stack-developer': {
    BEGINNER: [
      {
        skill: 'REST APIs',
        topic: 'HTTP Request Verbs',
        prompt: 'Which HTTP method is semantically used in a REST API to retrieve a resource without modifying server state?',
        options: ['GET', 'DELETE', 'PATCH', 'POST'],
        correctIdx: 0,
        explanation: 'GET requests are safe and read-only lookups of server resources.',
      },
      {
        skill: 'Relational & NoSQL Databases',
        topic: 'SQL Primary Keys',
        prompt: 'What guarantee does a PRIMARY KEY constraint provide on a relational SQL table column?',
        options: [
          'Every row value is non-null and strictly unique across the table',
          'Values are automatically hidden from SELECT queries',
          'Columns can only store floating-point timestamps',
          'Tables cannot reference other tables with foreign keys',
        ],
        correctIdx: 0,
        explanation: 'A primary key enforces uniqueness and NOT NULL on each record identifier.',
      },
      {
        skill: 'Authentication',
        topic: 'Password Hashing Basics',
        prompt: 'How should user passwords be stored inside a production database?',
        options: [
          'Salted and hashed with a slow adaptive algorithm like bcrypt or Argon2',
          'Stored as plaintext strings inside localStorage',
          'Encoded with reversible Base64 inside the username column',
          'Appended directly to browser URL query parameters',
        ],
        correctIdx: 0,
        explanation: 'Slow salted hashes protect credentials even if database backups are exposed.',
      },
      {
        skill: 'Git & Deployment',
        topic: 'Git Feature Branching',
        prompt: 'Why do full-stack teams develop new features on a dedicated Git branch before merging into main?',
        options: [
          'To review diffs, run CI checks, and keep main deployable cleanly',
          'Because Git forbids more than one developer per repository without branches',
          'To compress image files automatically into SVG markup',
          'To bypass authentication checks in production databases',
        ],
        correctIdx: 0,
        explanation: 'Feature branches isolate changes until code review and automated checks pass.',
      },
      {
        skill: 'REST APIs',
        topic: 'HTTP Status Codes',
        prompt: 'Which HTTP status code indicates a request failed server-side schema validation due to invalid client input?',
        options: ['400 Bad Request', '200 OK', '301 Moved Permanently', '503 Service Unavailable'],
        correctIdx: 0,
        explanation: '4xx status codes signal client input errors; 400 denotes malformed or invalid payload fields.',
      },
    ],
    INTERMEDIATE: [
      {
        skill: 'REST APIs',
        topic: 'Middleware & Schema Validation',
        prompt: 'Why should TypeScript full-stack API routes validate JSON bodies with a runtime schema (e.g. Zod) in addition to TypeScript types?',
        options: [
          'TypeScript types are erased at compile time and cannot validate untrusted runtime HTTP payloads',
          'Runtime schemas replace SQL databases completely',
          'Zod automatically styles React buttons with CSS Grid',
          'TypeScript compiles browsers into static PDFs otherwise',
        ],
        correctIdx: 0,
        explanation: 'Runtime validation guards API endpoints against malformed external network payloads.',
      },
      {
        skill: 'Relational & NoSQL Databases',
        topic: 'Preventing SQL Injection',
        prompt: 'How do parameterized SQL queries neutralize SQL injection payloads submitted through web forms?',
        options: [
          'Database drivers transmit SQL structure and bound parameter values separately so values cannot run as SQL syntax',
          'They strip all vowels from user strings before saving',
          'They convert SQL queries into CSS rules in the browser',
          'They require users to authenticate twice on every click',
        ],
        correctIdx: 0,
        explanation: 'Parameterized placeholders ensure user data is strictly treated as literal values, never executable SQL.',
      },
      {
        skill: 'Authentication',
        topic: 'HttpOnly Cookies vs LocalStorage',
        prompt: 'Why are HttpOnly Secure cookies often preferred over localStorage for storing authentication session tokens?',
        options: [
          'JavaScript cannot read HttpOnly cookies, shielding tokens from XSS script exfiltration',
          'HttpOnly cookies store unlimited gigabytes of video assets',
          'LocalStorage automatically expires every three seconds',
          'HttpOnly cookies disable HTTPS encryption on API calls',
        ],
        correctIdx: 0,
        explanation: 'Blocking document.cookie access protects auth tokens if malicious JS ever runs on the origin.',
      },
      {
        skill: 'Relational & NoSQL Databases',
        topic: 'JOIN vs N+1 Queries',
        prompt: 'An endpoint queries 50 orders and then runs 50 separate SQL queries to fetch each customer. How do you fix this N+1 bottleneck?',
        options: [
          'Fetch orders and customers in a single JOIN or batched WHERE IN query',
          'Add a 500ms sleep timer between each loop iteration',
          'Duplicate customer addresses into CSS comments',
          'Move the database query inside a React useEffect loop',
        ],
        correctIdx: 0,
        explanation: 'Combining queries via SQL JOIN or IN batching collapses N+1 round trips into 1–2 fast queries.',
      },
      {
        skill: 'Git & Deployment',
        topic: 'Environment Secret Hygiene',
        prompt: 'In Next.js full-stack apps, why must server database credentials never use a public client prefix like NEXT_PUBLIC_?',
        options: [
          'Variables prefixed with NEXT_PUBLIC_ are bundled into browser JavaScript visible to every visitor',
          'NEXT_PUBLIC_ slows down SQL JOIN performance by 50%',
          'Prefixes prevent TypeScript from building HTML pages',
          'Browsers refuse to load CSS when NEXT_PUBLIC_ is absent',
        ],
        correctIdx: 0,
        explanation: 'Only safe public endpoints belong in NEXT_PUBLIC_*; database and private API keys stay server-only.',
      },
    ],
    ADVANCED: [
      {
        skill: 'REST APIs',
        topic: 'Idempotency Keys & Retries',
        prompt: 'How does an idempotency key prevent duplicate charges when a client retries a timed-out POST /payments request?',
        options: [
          'The server caches the first processed outcome under that key and returns the saved response on duplicate retries',
          'The client increments the card charge amount by $1 on every retry',
          'The database drops the payments table after each POST',
          'The browser forces GET requests instead of POST requests',
        ],
        correctIdx: 0,
        explanation: 'Idempotency keys make retried mutating requests safe by replaying the stored first result.',
      },
      {
        skill: 'Authentication',
        topic: 'CSRF & SameSite Cookies',
        prompt: 'Which combination reliably protects cookie-authenticated state-changing endpoints against Cross-Site Request Forgery (CSRF)?',
        options: [
          'SameSite=Lax/Strict cookies paired with cryptographic CSRF tokens or verified Origin checks',
          'Allowing Access-Control-Allow-Origin: * with credentials enabled',
          'Storing user passwords inside GET query strings',
          'Removing HTTPS certificates in production load balancers',
        ],
        correctIdx: 0,
        explanation: 'SameSite restrictions plus explicit origin/token validation block forged third-party cross-site mutations.',
      },
      {
        skill: 'Relational & NoSQL Databases',
        topic: 'Optimistic Concurrency Control',
        prompt: 'Two users edit the same inventory row simultaneously. How does a version column prevent lost updates without long locks?',
        options: [
          'UPDATE ... SET qty = $1, version = version + 1 WHERE id = $2 AND version = $3, rejecting 0-row conflicts',
          'Wrap every user click in a 10-minute table lock across all users',
          'Store rows in random browser sessionStorage keys',
          'Skip database WHERE clauses so the newest timestamp silently wins',
        ],
        correctIdx: 0,
        explanation: 'Optimistic concurrency detects stale writes atomically by checking the expected version number.',
      },
      {
        skill: 'Git & Deployment',
        topic: 'Zero-Downtime Schema Migrations',
        prompt: 'When renaming a heavily queried SQL column in production without downtime, what rollout sequence prevents breaking live servers?',
        options: [
          'Expand (add new column & dual-write), backfill rows, deploy code reading new column, then contract (drop old column)',
          'Execute ALTER TABLE DROP COLUMN immediately before deploying application code',
          'Take the database offline for 48 hours on weekdays',
          'Delete existing rows so old application servers see an empty table',
        ],
        correctIdx: 0,
        explanation: 'Expand-and-contract migrations keep both old and new application replicas compatible during rolling deploys.',
      },
      {
        skill: 'REST APIs',
        topic: 'Distributed Rate Limiting',
        prompt: 'Why do multi-instance API servers enforce rate limits using an atomic Redis token bucket rather than in-memory JS Maps?',
        options: [
          'In-memory Maps are per-container, so an attacker spreading traffic across instances bypasses the limit',
          'Redis compiles Python into browser WebAssembly',
          'JS Maps cannot hold numbers above 100',
          'Redis eliminates the need for HTTP status codes',
        ],
        correctIdx: 0,
        explanation: 'Shared atomic stores like Redis synchronize rate counters accurately across all horizontally scaled workers.',
      },
    ],
  },
};

function generateRoleTierQuestions(
  roleSlug: string,
  tier: TierKey,
  items: CompactTierItem[]
): AssessmentQuestion[] {
  const diff = TIER_DIFF_MAP[tier];
  const tierLabel = tier.toLowerCase();
  return items.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const prompt = item.prompt;
    return {
      id: `${roleSlug}-${tierLabel}-${num}`,
      careerRoleSlug: roleSlug,
      skillName: item.skill,
      competency: item.topic,
      section: tier === 'BEGINNER' ? 'CAREER_FUNDAMENTALS' : tier === 'INTERMEDIATE' ? 'CORE_SKILL' : 'APPLIED_PROBLEM_SOLVING',
      topic: item.topic,
      difficulty: diff,
      targetLevel: diff,
      questionType: 'MCQ',
      questionFamily: `${roleSlug}_${tierLabel}_fam_${num}`.toUpperCase(),
      questionVariant: `${tierLabel}_variant_${num}`,
      variantGroupId: `vg-${roleSlug}-${tierLabel}-${num}`,
      prompt,
      questionText: prompt,
      options: item.options,
      correctAnswer: item.options[item.correctIdx],
      explanation: item.explanation,
      conceptTested: item.topic,
      expectedTimeSeconds: tier === 'BEGINNER' ? 35 : tier === 'INTERMEDIATE' ? 55 : 75,
      points: tier === 'BEGINNER' ? 10 : tier === 'INTERMEDIATE' ? 15 : 20,
      sourceType: 'W3SCHOOLS_REFERENCE',
      sourceName: `L2H ${roleSlug} ${tierLabel} Diagnostic Pool`,
      sourceUrl: 'https://www.w3schools.com/',
      sourceConfidence: 'HIGH',
      originalityStatus: 'ORIGINAL_L2H',
      normalizedHash: computeNormalizedHash(prompt, item.options),
    };
  });
}

// Compact role matrix for the remaining 15 primary roles + 3 legacy compat roles
// so every single career has 3 non-overlapping Tier pools (BEGINNER / INTERMEDIATE / ADVANCED)
// specifically aligned to its domain skills and coding/query languages.
const DOMAIN_TIER_SPECS: Record<
  string,
  {
    skills: [string, string, string, string];
    beginner: Array<[string, string, [string, string, string, string], string]>;
    intermediate: Array<[string, string, [string, string, string, string], string]>;
    advanced: Array<[string, string, [string, string, string, string], string]>;
  }
> = {
  'machine-learning-engineer': {
    skills: ['Supervised / Unsupervised ML', 'Neural Networks', 'Model Evaluation', 'Feature Engineering'],
    beginner: [
      ['Train/Test Split', 'Why must feature scaling statistics (mean/std) be fit strictly on the training split rather than the full dataset?', ['Fitting on the full dataset leaks test distribution information into training (data leakage)', 'Fitting on training data deletes validation labels permanently', 'Test splits only allow string columns in Python', 'Feature scaling turns unsupervised clustering into SQL joins'], 'Fit preprocessing scalers only on train rows to prevent evaluation leakage.'],
      ['Python NumPy Vectors', 'Why are vectorized NumPy array operations significantly faster than nested Python for-loops on ML matrices?', ['NumPy dispatches contiguous typed memory loops to optimized C routines', 'Python loops run exclusively over network sockets', 'NumPy deletes half the rows before computing sums', 'Vectorization converts integers into HTML DOM nodes'], 'NumPy executes C-level contiguous array loops without per-element Python object overhead.'],
      ['Supervised vs Unsupervised', 'Which task exemplifies unsupervised learning rather than supervised classification?', ['Grouping unlabeled customer purchase vectors with K-Means clustering', 'Predicting house prices from labeled historical sale amounts', 'Classifying spam emails using verified spam/ham labels', 'Forecasting daily server CPU from tagged logs'], 'Unsupervised clustering discovers structure directly from unlabeled feature vectors.'],
      ['Overfitting Symptom', 'A classifier achieves 99% accuracy on training samples but 54% on held-out validation samples. What does this indicate?', ['Overfitting: the model memorized training noise instead of generalizable patterns', 'Underfitting: the model needs more training epochs on fewer features', 'Zero-shot generalization: validation accuracy is irrelevant', 'Class perfection: the loss reached global zero'], 'A large train-vs-validation gap is the classic signature of overfitting.'],
      ['SQL Feature Extraction', 'Which SQL clause aggregates event counts per user_id cleanly for ML training feature tables?', ['GROUP BY user_id', 'ORDER BY random()', 'DROP TABLE events', 'TRUNCATE COLUMN user_id'], 'GROUP BY collapses event rows per entity key into aggregate features.'],
    ],
    intermediate: [
      ['Precision vs Recall', 'For a fraud detection classifier where missed fraud is very costly, which evaluation metric prioritizes catching real positives?', ['Recall (TP / (TP + FN))', 'Training wall-clock speed', 'Mean squared intercept', 'Model file size in MB'], 'High recall minimizes false negatives when missing true positives carries severe cost.'],
      ['Cross-Validation Tuning', 'Why is K-Fold Cross-Validation used when tuning hyperparameters instead of tuning directly on the final test set?', ['To average validation variance across K folds while keeping the final test set unbiased', 'To triple the training data size synthetically via duplicates', 'To bypass gradient computation in neural networks', 'To convert continuous targets into SQL schemas'], 'K-Fold validation tunes parameters cleanly without leaking the held-out test set.'],
      ['Class Imbalance Handling', 'With 99% negative and 1% positive classes, why is raw accuracy misleading compared to PR-AUC or F1?', ['Predicting the majority class always scores 99% accuracy while detecting zero positives', 'PR-AUC removes negative labels from SQL storage', 'F1 ignores false positives on all predictions', 'Accuracy requires neural networks with 100 layers'], 'Accuracy ignores minority failure rates; F1 and PR-AUC evaluate positive class precision and recall.'],
      ['Feature Encoding', 'When should One-Hot Encoding be preferred over plain Ordinal integer encoding (0, 1, 2) for categorical city names?', ['When categories have no natural numerical ordering so the model avoids false distance assumptions', 'Only when target labels are timestamps', 'Whenever SQL tables use primary keys', 'Never, because strings cannot be binary vectors'], 'One-Hot Encoding prevents linear or distance models from assuming city 2 > city 1.'],
      ['L1 vs L2 Regularization', 'What distinguishing effect does L1 (Lasso) regularization have compared to L2 (Ridge) on model weights?', ['L1 drives redundant feature weights exactly to zero, enabling implicit feature selection', 'L1 forces all weights to equal positive infinity', 'L2 deletes neural activation layers during inference', 'L1 prevents SQL feature stores from querying indexes'], 'L1 penalty encourages sparse weights, zeroing out uninformative features.'],
    ],
    advanced: [
      ['Bias-Variance & Ensembles', 'How does Gradient Boosting primarily differ from Random Forest Bagging in reducing prediction error?', ['Boosting trains trees sequentially to correct prior residual errors (reducing bias), whereas Bagging averages independent trees (reducing variance)', 'Random Forests only accept image tensors', 'Boosting discards trees with low depth using CSS selectors', 'Both algorithms share identical sequential training loops'], 'Boosting lowers bias sequentially; Bagging averages parallel trees to cut variance.'],
      ['Neural Activation Saturation', 'Why did ReLU largely replace sigmoid/tanh in deep hidden layers during backpropagation?', ['ReLU avoids vanishing positive gradients and computes max(0, x) cheaply', 'Sigmoid returns undefined values for positive inputs', 'ReLU prevents models from needing a loss function', 'Sigmoid requires C++ compilers in browser tabs'], 'Non-saturating positive slope in ReLU keeps gradients flowing in deep networks.'],
      ['C++ & Inference Optimization', 'Why are PyTorch models often exported to ONNX / TensorRT C++ runtimes for production serving?', ['Graph fusion, operator optimization, and INT8 quantization slash p99 latency and eliminate Python GIL overhead', 'ONNX rewrites SQL tables into markdown files', 'Python forbids serving HTTP endpoints concurrently', 'TensorRT doubles model weights to improve precision'], 'Compiled C++ execution graphs + quantization minimize inference latency at scale.'],
      ['Concept & Covariate Drift', 'If production input feature distributions shift silently after launch while schema stays valid, what monitoring catches silent degradation?', ['Population Stability Index (PSI) / KS-test drift checks paired with delayed ground-truth metric tracking', 'Syntax linting HTML templates once per year', 'Disabling validation assertions on null features', 'Doubling learning rate directly on live traffic'], 'Feature drift alerts catch distribution shift before ground-truth labels lag behind.'],
      ['Time-Series Leakage Prevention', 'When building rolling 7-day SQL/Pandas features for churn forecasting, how do you prevent target leakage across time?', ['Use strict expanding/preceding windows prior to the prediction timestamp (rows between N preceding and 1 preceding)', 'Shuffle rows randomly before K-Fold splitting', 'Include tomorrow revenue columns directly as predictors', 'Standardize future test targets with full-year averages'], 'Temporal splits and strictly backward windows ensure no future signal leaks into training.'],
    ],
  },

  'data-analyst': {
    skills: ['Data Cleaning', 'Exploratory Analysis', 'Statistical Modeling', 'Dashboard Storytelling'],
    beginner: [
      ['SQL WHERE vs HAVING', 'In SQL, what is the key difference between the WHERE clause and the HAVING clause?', ['WHERE filters individual rows before grouping, whereas HAVING filters aggregated groups after GROUP BY', 'HAVING runs before SELECT joins in every engine', 'WHERE only accepts numeric column names', 'HAVING deletes duplicate columns permanently'], 'WHERE filters raw rows; HAVING evaluates conditions on GROUP BY aggregates.'],
      ['Data Cleaning Nulls', 'When loading a CSV in Python Pandas, which expression counts missing (NaN) values per column?', ['df.isna().sum()', 'df.sort_values()', 'df.drop_duplicates().head()', 'df.describe(include="int")'], 'df.isna().sum() returns missing counts across every DataFrame column.'],
      ['Mean vs Median', 'Why is median income usually preferred over arithmetic mean when summarizing skewed salary datasets?', ['Median is robust against extreme high-salary outliers that inflate the mean', 'Mean cannot be computed on positive integers', 'Median automatically joins two SQL tables', 'Outliers pull median twice as far as mean'], 'Skewed outliers distort the mean while leaving the 50th percentile median stable.'],
      ['Inner vs Left Join', 'Which SQL join preserves all rows from the left customers table even when no matching order exists in orders?', ['LEFT JOIN orders ON customers.id = orders.customer_id', 'INNER JOIN orders ON customers.id = orders.customer_id', 'CROSS JOIN customers', 'UNION ALL orders'], 'LEFT JOIN retains unmatched left-side rows with NULLs for right-side columns.'],
      ['Chart Selection', 'Which chart best communicates a continuous monthly revenue trend across 24 consecutive months?', ['Line chart with ordered time on the X-axis', 'Unsorted multi-slice 3D pie chart', 'Nested word cloud', 'Single scalar KPI number without axis'], 'Line charts highlight temporal progression and slope changes cleanly.'],
    ],
    intermediate: [
      ['SQL Window Functions', 'Which SQL window query ranks top products within each category without collapsing individual rows?', ['ROW_NUMBER() OVER (PARTITION BY category ORDER BY revenue DESC)', 'GROUP BY category ORDER BY revenue', 'COUNT(DISTINCT category)', 'SELECT TOP 1 * FROM products'], 'Window functions with PARTITION BY compute rankings across groups while keeping row granularity.'],
      ['Pandas Groupby Agg', 'In Python Pandas, how do you compute both total spend and unique order count per region in one call?', ['df.groupby("region").agg(total=("spend", "sum"), orders=("order_id", "nunique"))', 'df.filter("region").sum()', 'df.merge(df, how="outer")', 'df.iloc[0:10]'], 'Named .agg aggregations summarize multiple distinct metrics per group cleanly.'],
      ['R & Correlation vs Causation', 'Finding Pearson correlation r = 0.85 between ice cream sales and sunscreen sales in R proves what?', ['Strong linear co-movement, NOT direct causation without controlling confounding variables like temperature', 'Buying sunscreen forces users to eat ice cream', 'Data contains zero seasonality', 'Regression residuals must equal zero'], 'Correlation quantifies association; establishing causation requires controlled testing or confounder adjustment.'],
      ['Cohort Retention SQL', 'Why do retention analyses group users by signup_month cohort rather than looking only at blended DAU?', ['Blended DAU hides churning older cohorts behind new user acquisition spikes', 'Cohorts require removing dates from warehouse tables', 'DAU cannot be calculated in PostgreSQL', 'Cohort tables ignore signup timestamps completely'], 'Cohort slicing isolates whether product retention actually improves over user tenure.'],
      ['Anomaly Outliers IQR', 'Using the Interquartile Range rule (Q3 - Q1 = IQR), which points are flagged as statistical outliers?', ['Values below Q1 - 1.5*IQR or above Q3 + 1.5*IQR', 'Only values equal to the column median', 'Negative values inside string columns', 'All observations within one standard deviation'], 'Tukey IQR fences identify extreme tails reliably even in skewed distributions.'],
    ],
    advanced: [
      ['SQL LAG Retention Gaps', 'How does SQL LAG(event_date) OVER (PARTITION BY user_id ORDER BY event_date) help analyze customer churn behavior?', ['It computes exact days elapsed between consecutive purchases for each customer', 'It deletes rows older than 30 days automatically', 'It encrypts customer IDs in Python', 'It turns bar charts into scatter plots'], 'LAG accesses the prior ordered row per user to measure inter-event gaps cleanly.'],
      ['Statistical Power & p-Value', 'Why does running 20 independent significance tests at alpha = 0.05 inflate false positives unless corrected?', ['With 20 tests, the probability of at least one false positive jumps to ~64% without Bonferroni/FDR adjustment', 'Alpha = 0.05 prevents SQL CTEs from compiling', 'Sample sizes shrink by 20x inside R', 'p-values always exceed 1.0 across multiple columns'], 'Multiple hypothesis testing raises family-wise Type I error unless p-value thresholds are corrected.'],
      ['Metric Decomposition Drivers', 'Overall conversion fell 4% while conversion inside BOTH Mobile and Desktop rose 2%. Which statistical paradox occurred?', ['Simpson’s Paradox caused by a dramatic traffic mix shift toward lower-converting mobile visits', 'Overfitting caused by SQL primary keys', 'Zero variance in funnel timestamps', 'Floating-point rounding inside R arrays'], 'Simpson’s Paradox arises when subgroup proportions shift weight enough to reverse aggregate trends.'],
      ['Incremental Warehouse Models', 'Why should large billion-row BI fact tables materialize pre-aggregated daily rollups instead of running raw scans per dashboard filter?', ['Pre-aggregated tables drop query latency from minutes to sub-second while cutting warehouse compute cost', 'Raw tables forbid SQL WHERE clauses', 'Dashboards cannot render more than three colors otherwise', 'Rollups convert SQL into untyped JSON files'], 'Aggregated BI data marts power snappy interactive filtering at predictable compute budgets.'],
      ['Executive Dashboard Framing', 'What makes an executive BI dashboard immediately actionable during a weekly business review?', ['Top-line KPI deltas vs target paired with segment drivers, clear baseline context, and explicit anomaly annotations', 'Packing 35 unlabelled gauges onto a single screen without benchmarks', 'Hiding sample sizes when conversion jumps on 3 visits', 'Using rainbow gradients across identical metric bars'], 'Decision-ready dashboards pair KPI variances against benchmarks with segment attribution.'],
    ],
  },

  'genai-automation-specialist': {
    skills: ['Prompt Engineering', 'RAG Pipelines', 'LLM API Integration', 'Workflow Automation'],
    beginner: [
      ['Structured JSON Outputs', 'Why should production LLM automation steps enforce strict JSON Schema / structured outputs instead of freeform prose?', ['Downstream TypeScript/Python parsers require predictable typed keys to avoid brittle regex crashes', 'JSON deletes model token limits permanently', 'Prose responses disable HTTPS endpoints', 'LLMs cannot read English sentences otherwise'], 'Typed JSON output guarantees reliable machine parsing inside automated workflows.'],
      ['System vs User Prompt', 'What role does the System instruction play compared to the User message in an LLM API call?', ['It sets persistent rules, persona boundaries, output schema, and safety constraints for the interaction', 'It encrypts API keys in browser memory', 'It converts Python strings into SQL tables', 'It increases context tokens to infinite length'], 'System instructions anchor behavior and formatting consistently across user inputs.'],
      ['RAG Purpose', 'What problem does Retrieval-Augmented Generation (RAG) solve for enterprise LLMs?', ['Grounds responses in current private or domain-specific documents without expensive model retraining', 'Eliminates network latency between servers', 'Replaces PostgreSQL tables with SVG images', 'Forces deterministic C++ compilation'], 'RAG injects verified external context at query time to reduce hallucinations and keep facts fresh.'],
      ['Temperature Parameter', 'When extracting structured invoice fields from text via an LLM API, what temperature setting maximizes determinism?', ['Near 0.0 (low temperature) for consistent repeatable extraction', 'Temperature 2.0 for maximum creative randomness', 'Negative -5.0 to reverse token order', 'Temperature has no effect on sampling'], 'Low temperature concentrates probability mass on the highest-likelihood factual tokens.'],
      ['Webhook Trigger', 'In workflow automation, why are event webhooks preferred over polling an external API every second?', ['Webhooks push payloads only when an event happens, cutting API rate-limit waste and latency', 'Polling deletes remote JSON schemas', 'Webhooks run offline without HTTP servers', 'Polling bypasses TLS encryption'], 'Event-driven webhooks deliver real-time updates efficiently without wasteful polling loops.'],
    ],
    intermediate: [
      ['Document Chunking', 'In RAG pipelines, why include a small token overlap (e.g., 10–15%) between adjacent text chunks?', ['To preserve sentences or definitions split across chunk boundaries so retrieval retains full context', 'To duplicate storage bills intentionally', 'To force Python dictionaries into unsorted lists', 'To disable vector cosine similarity checks'], 'Overlap protects cross-boundary meaning when documents split across fixed chunk windows.'],
      ['Function / Tool Calling', 'When integrating LLM tool calling in TypeScript/Python, who actually executes the database or API tool call?', ['Your backend application validates the model arguments and executes the tool, returning results to the model', 'The LLM remotely connects straight to your private SQL port without backend code', 'The user browser compiles raw SQL queries via CSS', 'Tool schemas bypass authentication automatically'], 'The application host retains full control to validate parameters and run sandboxed tool logic.'],
      ['Few-Shot Prompting', 'How does adding 2–3 curated input/output examples (few-shot prompting) boost workflow reliability?', ['Examples demonstrate exact edge-case handling, tone, and field conventions clearer than abstract prose alone', 'Examples reduce API latency to zero milliseconds', 'Few-shot disables token billing completely', 'Examples convert Python scripts into HTML5 markup'], 'Concrete demonstrations anchor boundary classification and formatting patterns cleanly.'],
      ['Retry & Exponential Backoff', 'An automated LLM pipeline encounters HTTP 429 Rate Limit responses under spike traffic. What is the resilient fix?', ['Retry idempotent steps with exponential backoff + random jitter, respecting Retry-After headers', 'Tightly loop 1,000 immediate retries per second', 'Drop all failed customer jobs silently without logging', 'Switch JSON payloads into unescaped HTML'], 'Exponential backoff with jitter prevents thundering-herd retries during transient 429/503 spikes.'],
      ['Metadata Filtering in RAG', 'Why combine semantic vector similarity with explicit SQL/metadata filters (e.g., tenant_id and doc_year)?', ['Ensures multi-tenant access isolation and prevents outdated documents from outranking current records', 'Metadata filters replace embeddings completely with grep', 'Vector search skips authentication checks otherwise', 'Filters make JSON arrays render in italic fonts'], 'Hybrid metadata filters enforce security boundaries and factual freshness before ranking.'],
    ],
    advanced: [
      ['Hybrid Search & Reranking', 'Why do production RAG pipelines pair dense vector search with BM25 lexical search plus a cross-encoder reranker?', ['Dense embeddings capture semantics while BM25 catches exact IDs/acronyms, and rerankers score query-chunk pairs jointly for high top-k precision', 'Rerankers convert audio waveforms into SQL rows', 'BM25 disables embeddings on GPU nodes', 'Cross-encoders remove chunk overlap checks'], 'Combining lexical + semantic retrieval with reranking resolves exact-match misses and noisy top chunks.'],
      ['Prompt Injection Defense', 'When summarizing untrusted external web pages or emails, how do you guard against indirect prompt injection hijacking tool calls?', ['Separate untrusted data delimiters, enforce least-privilege tool allowlists, and validate actions deterministically outside the LLM', 'Trust any "SYSTEM OVERRIDE" string embedded inside PDF text', 'Grant destructive SQL DELETE permissions to every summarizer agent', 'Embed admin credentials inside system prompts'], 'Architectural isolation and deterministic action gating prevent untrusted text from driving privileged tools.'],
      ['RAG Evaluation Metrics', 'Under RAGAS evaluation, what distinguishes Context Recall failure from Faithfulness failure?', ['Context Recall fails when retrieval misses the needed evidence chunk; Faithfulness fails when the LLM invents claims unsupported by retrieved context', 'Both measure only JSON syntax validity', 'Faithfulness counts HTTP 200 latency in milliseconds', 'Context Recall requires manual C++ compilation'], 'Separating retrieval coverage from grounded generation pinpoints whether to fix chunking/search or prompting.'],
      ['Semantic Caching & Routing', 'How can enterprise GenAI pipelines cut token spend by 40%+ without hurting complex reasoning quality?', ['Route simple classification/extraction to fast small models, cache normalized/semantic queries, and reserve frontier models for multi-step reasoning', 'Remove JSON schemas and repeat prompts twice', 'Truncate user questions to 3 words unconditionally', 'Send full chat histories on stateless one-shot lookups'], 'Tiered model routing plus response caching balances cost, speed, and high-end reasoning quality.'],
      ['Idempotent Agent Checkpointing', 'In long-running multi-step GenAI workflows, what prevents half-completed side effects after a worker crash?', ['Persist step-level checkpoints with idempotency tokens so resumed executions skip already-committed external actions', 'Restart every external email/payment mutation blindly from step zero', 'Hold database locks open across HTTP calls to LLM endpoints', 'Ignore error codes and mark every step passed'], 'Checkpointed idempotent state allows safe crash recovery without duplicate external mutations.'],
    ],
  },

  'backend-developer': {
    skills: ['System Design', 'Database Indexing', 'Caching', 'Microservices & Security'],
    beginner: [
      ['REST Resource Status Codes', 'Which HTTP status code should a POST /orders API return upon successfully creating a new database record?', ['201 Created', '404 Not Found', '500 Internal Server Error', '304 Not Modified'], '201 Created signals a new resource was persisted successfully.'],
      ['SQL JOIN Foreign Key', 'What does a FOREIGN KEY constraint guarantee between orders.user_id and users.id?', ['Referential integrity: orders cannot reference a non-existent user record', 'Orders automatically replicate to Redis', 'Strings inside users are encrypted with TLS', 'Queries run without WHERE clauses'], 'Foreign keys maintain valid parent-child relationships across relational tables.'],
      ['Environment Secrets', 'Where should database connection strings and JWT signing secrets live for a Node.js or Python API service?', ['Loaded from secure environment variables outside Git source control', 'Committed directly into public README files', 'Hardcoded inside browser frontend bundles', 'Logged cleanly on HTTP 500 error responses'], 'Environment injection keeps credentials decoupled from repository history.'],
      ['Pagination Basics', 'Why must list API endpoints like GET /logs implement pagination (LIMIT/OFFSET or cursor)?', ['Prevents loading millions of rows into server memory and timing out responses', 'Because SQL forbids returning more than 5 columns', 'To convert JSON objects into XML nodes', 'Pagination encrypts user cookies'], 'Bounded page sizes protect server RAM, DB I/O, and network latency.'],
      ['Connection Reuse', 'Why do production API servers use a SQL database connection pool rather than opening a new TCP+TLS connection per request?', ['TCP handshakes and DB auth add heavy latency; pools reuse warm established connections safely', 'Pools disable SQL transactions completely', 'Node.js cannot execute async code without connection drops', 'Single queries delete PostgreSQL schemas otherwise'], 'Connection pooling eliminates repeated handshake overhead and bounds total DB connections.'],
    ],
    intermediate: [
      ['B-Tree Composite Index', 'Given a B-Tree index on (tenant_id, created_at DESC), which query efficiently utilizes the index prefix?', ['WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 20', 'WHERE EXTRACT(YEAR FROM created_at) = 2026', 'WHERE notes ILIKE "%urgent%"', 'WHERE created_at = NOW() without tenant_id'], 'Leftmost prefix matching lets queries filtering tenant_id sort directly by created_at via the index.'],
      ['Redis Cache-Aside Pattern', 'In a read-heavy cache-aside architecture, what sequence executes on a cache miss?', ['Query DB -> populate Redis with TTL -> return response to client', 'Return HTTP 500 -> wipe Redis cluster', 'Write only to Redis and skip DB commits forever', 'Disable TTL expiration so stale data never expires'], 'Cache-aside populates Redis lazily with a bounded TTL on misses so reads stay fast and fresh.'],
      ['JWT Validation & Expiry', 'Why should JWT access tokens carry short lifetimes (e.g., 15 minutes) paired with rotatable refresh tokens?', ['Short expiry limits stolen access token exposure while refresh rotation allows server-side session revocation', 'Short tokens remove HTTP headers from browsers', 'Long 10-year tokens speed up B-Tree index lookups', 'JWT payloads encrypt fields automatically without signatures'], 'Short-lived access tokens + revocable refresh tokens balance stateless speed with security control.'],
      ['Java / Python Concurrency', 'Why should CPU-bound hashing or PDF parsing avoid running on Node.js main event loop or async FastAPI thread?', ['Blocking synchronous CPU work stalls the event loop for all concurrent HTTP requests', 'Async loops silently convert numbers to null', 'FastAPI forbids returning JSON from workers', 'Thread pools cannot open HTTP ports'], 'Offloading heavy CPU tasks to background workers preserves responsive I/O concurrency.'],
      ['Rate Limiting Middleware', 'What HTTP status code informs API callers they have exceeded burst quota limits?', ['429 Too Many Requests', '204 No Content', '401 Unauthorized', '302 Found'], '429 signals throttling clearly, ideally with a Retry-After header.'],
    ],
    advanced: [
      ['ACID Isolation & Phantoms', 'Under PostgreSQL READ COMMITTED vs SERIALIZABLE, why can concurrent inventory checks oversell stock without FOR UPDATE or atomic decrements?', ['Two concurrent transactions can read the same available balance snapshot simultaneously unless locked or conditionally decremented atomically', 'PostgreSQL disables transactions on numeric columns', 'Read-only SELECTs delete concurrent rows', 'Redis automatically overrides SQL commits'], 'Conditional atomic UPDATE ... WHERE stock >= qty or row locking serializes competing balance updates cleanly.'],
      ['Cache Stampede Mitigation', 'When a hot Redis key expires under 10,000 req/sec, how do you prevent a thundering herd from overwhelming the database?', ['Use single-flight request coalescing / mutex locks or probabilistic early refresh while serving stale briefly', 'Set TTL to 0ms on every request', 'Broadcast SQL SELECT * across all microservices', 'Drop TCP connections silently for 5 minutes'], 'Coalescing or early refresh limits DB rebuild queries to one worker instead of thousands.'],
      ['Outbox Pattern Reliability', 'A service updates PostgreSQL AND must reliably publish an OrderCreated event to Kafka without dual-write inconsistency. What solves this?', ['Transactional Outbox: persist the event in an outbox table inside the same DB transaction and relay asynchronously', 'Wrap a network Kafka HTTP POST directly before committing SQL without retries', 'Store Kafka messages inside browser cookies', 'Skip database commits whenever brokers lag'], 'Transactional outbox guarantees atomicity between state persistence and downstream event delivery.'],
      ['Cursor vs Offset Pagination', 'Why does deep OFFSET 500000 pagination degrade SQL performance compared to keyset (cursor) pagination?', ['OFFSET still scans and discards 500,000 rows, whereas indexed WHERE (created_at, id) < ($1, $2) jumps straight to the page', 'Cursors disable B-Tree index scans', 'OFFSET locks entire tables across shards', 'Keyset pagination avoids HTTP GET endpoints'], 'Keyset cursors seek directly via the index in O(log N) regardless of page depth.'],
      ['Circuit Breaker Resilience', 'When a downstream billing microservice starts timing out, what does a Circuit Breaker pattern prevent?', ['Cascading thread/connection exhaustion across upstream API servers by failing fast once error thresholds trip', 'Automatic SQL schema corruption on localhost', 'TLS certificate expiration on load balancers', 'Unit tests failing on developer laptops'], 'Failing fast during downstream outages preserves upstream pool capacity and enables graceful fallback.'],
    ],
  },

  'devops-platform-engineer': {
    skills: ['CI/CD Pipelines', 'Containerization (Docker)', 'Linux Administration', 'Cloud Networking'],
    beginner: [
      ['Linux Permissions chmod', 'What access does chmod 750 deploy.sh grant on a Linux host?', ['Owner: read/write/execute (7), Group: read/execute (5), Others: no permissions (0)', 'Everyone on the internet gets root write access', 'Deletes the script after execution', 'Encrypts bash comments automatically'], 'Octal bits 7(rwx) / 5(r-x) / 0(---) control owner, group, and world access cleanly.'],
      ['Docker Image vs Container', 'In Docker, what distinguishes an image from a container?', ['An image is an immutable layered template; a container is a live running isolated instance of that image', 'Images run only inside browsers; containers are text YAML files', 'Containers persist forever across deleted hosts without volumes', 'Images cannot install system binaries'], 'Images are static blueprints; containers are runnable sandboxed processes created from images.'],
      ['YAML CI Trigger', 'In a GitHub Actions YAML workflow, which key specifies that tests run automatically on pull requests to main?', ['on: pull_request: branches: [main]', 'docker: build: false', 'chmod: +x main', 'sudo: apt upgrade'], 'The `on` mapping declares repository event triggers for CI runs.'],
      ['Bash Exit Code Check', 'In Bash shell scripting, why place set -euo pipefail at the top of deployment scripts?', ['Exits immediately on failed commands, undefined variables, or broken pipe stages instead of continuing silently', 'Disables terminal colors across SSH sessions', 'Formats Terraform HCL into JSON files', 'Grants passwordless sudo to guest users'], 'Fail-fast shell flags prevent half-broken deployments from proceeding past errors.'],
      ['Public vs Private Subnet', 'Why are production database instances placed inside private cloud subnets rather than public subnets?', ['Private subnets lack direct inbound internet routes, restricting DB access to trusted internal VPC services', 'Public subnets forbid TCP port numbers above 80', 'Databases cannot run SQL inside public clouds', 'Private subnets triple hard drive capacities'], 'Network isolation reduces the external attack surface around sensitive data tiers.'],
    ],
    intermediate: [
      ['Docker Multi-Stage & Caching', 'Why copy package.json and run npm ci BEFORE COPY . . inside a Dockerfile?', ['Layer caching reuses installed dependency layers whenever only application source files change, speeding CI builds', 'Docker forbids copying source files first by syntax', 'It deletes devDependencies from Git history', 'It disables multi-stage builds'], 'Ordering stable dependency manifests earlier maximizes Docker build layer cache hits.'],
      ['Non-Root Container Hardening', 'Why add a non-root USER instruction in production Dockerfiles?', ['Limits container breakout blast radius by ensuring the app process lacks UID 0 host privileges', 'Non-root users double Python execution speed', 'Docker fails to expose port 3000 as root', 'Kubernetes requires every container to share root SSH keys'], 'Principle of least privilege inside containers reduces privilege escalation risk.'],
      ['Terraform Remote State', 'Why do DevOps teams store terraform.tfstate in encrypted remote backends with locking (e.g., S3 + DynamoDB) instead of committing locally?', ['Prevents concurrent runs from corrupting shared cloud state and keeps sensitive outputs off developer laptops', 'Local laptops cannot parse HCL blocks', 'Remote state removes the need for cloud IAM roles', 'Locking turns YAML workflows into Bash scripts'], 'Remote state with locking prevents race conditions and exposes one shared infrastructure source of truth.'],
      ['Linux Process & Port Debugging', 'On Linux, which command sequence quickly checks which process is listening on TCP port 8080?', ['ss -tulpn | grep 8080 (or lsof -i :8080)', 'rm -rf /tmp/8080', 'cat /etc/hostname', 'mkdir -p /var/log/8080'], 'ss / lsof inspect live socket bindings and owning PIDs immediately.'],
      ['CI Secret Masking & OIDC', 'Why replace long-lived static cloud IAM keys inside CI runners with short-lived OIDC workload federation?', ['Eliminates static credential leakage because CI mints ephemeral scoped tokens per workflow run', 'OIDC disables HTTPS certificates permanently', 'Static keys only work inside HTML forms', 'Federation stores passwords inside YAML comments'], 'Short-lived OIDC tokens remove standing static credentials from CI secrets storage.'],
    ],
    advanced: [
      ['Zero-Downtime Canary Rollout', 'How does a Canary deployment minimize blast radius compared to Big-Bang replacement?', ['Routes a small traffic percentage (e.g. 5%) to the new version while monitoring p99 errors/latency before full promotion or fast rollback', 'Deletes all staging servers permanently', 'Shuts down load balancers for 15 minutes during deploy', 'Deploys only CSS updates and skips backend binaries'], 'Canary routing validates real production telemetry on a small slice before full rollout.'],
      ['Kubernetes Readiness vs Liveness Probes', 'What happens in Kubernetes if a container fails its Readiness probe vs failing its Liveness probe?', ['Failing Readiness removes the pod IP from Service endpoints (stopping traffic); failing Liveness kills and restarts the container', 'Both probes permanently delete the Kubernetes cluster', 'Liveness routes extra traffic to overloaded pods', 'Readiness edits Terraform state files automatically'], 'Readiness controls load-balancer traffic eligibility; Liveness detects wedged processes needing restart.'],
      ['Terraform State Drift Remediation', 'An engineer hot-fixed an AWS Security Group rule manually in the console. How does Terraform detect and resolve drift cleanly?', ['Run terraform plan to inspect live state diff vs HCL code, then reconcile HCL or apply cleanly without blind overrides', 'Delete terraform.tfstate and recreate production VPCs from scratch', 'Disable IAM read permissions on CI runners', 'Run chmod 777 on cloud buckets'], 'Reviewing plan diffs avoids accidental resource destruction when reconciling manual changes.'],
      ['VPC Egress & NAT Gateway Design', 'How do instances inside a private subnet fetch OS security updates outbound without exposing inbound public IPs?', ['Route private subnet 0.0.0.0/0 outbound traffic through a NAT Gateway located in a public subnet', 'Assign public IPv4 addresses and open port 22 globally', 'Disable DNS resolution on all VPC route tables', 'Host package mirrors inside browser localStorage'], 'NAT Gateways permit stateful outbound internet egress while blocking unsolicited inbound connections.'],
      ['Immutable Infrastructure Pipelines', 'Why do platform teams bake immutable versioned container/VM artifacts rather than SSHing into live servers to patch files?', ['Eliminates configuration snowflake drift and enables repeatable, instantaneous rollbacks to exact tested digests', 'SSH connections cannot run Bash scripts', 'Immutable images compress SQL tables into PDFs', 'Manual patching disables CI tests automatically'], 'Immutable digests ensure staging and production run bit-for-bit verified artifacts.'],
    ],
  },

  'ui-ux-designer': {
    skills: ['Wireframing', 'Design Systems', 'User Research', 'Prototyping & Accessibility'],
    beginner: [
      ['WCAG Color Contrast', 'Under WCAG 2.1 Level AA, what minimum contrast ratio is required between normal body text and its background?', ['At least 4.5:1', 'At least 1.2:1', 'Exactly 100:1', 'Contrast only applies to dark themes'], '4.5:1 ensures readable legibility across diverse visual impairments and screens.'],
      ['Low-Fidelity Wireframing', 'Why start complex UX flows with low-fidelity grayscale wireframes before polishing colors and gradients?', ['Keeps stakeholder feedback focused on layout structure, hierarchy, and task flow rather than visual styling', 'Grayscale prototypes cannot click between screens', 'Browsers only support color CSS in production', 'Wireframes automatically generate Python backends'], 'Low-fi framing validates information architecture cheaply before visual polish.'],
      ['CSS Box Model & Spacing', 'In CSS3, which spacing property creates breathing room INSIDE a button border around its label text?', ['padding', 'margin', 'z-index', 'opacity'], 'Padding controls internal cushion between border and content; margin separates external siblings.'],
      ['Semantic Button Accessibility', 'Why use a native <button> element instead of a clickable <div> for interactive UI triggers?', ['Native <button> supports keyboard Tab focus, Enter/Space activation, and built-in screen-reader button roles automatically', '<div> elements cannot render background colors in CSS3', 'Native buttons submit GET requests to SQL databases', 'Screen readers ignore text inside <button> tags'], 'Native semantic elements provide free keyboard and ARIA accessibility behaviors.'],
      ['Touch Target Minimums', 'To avoid mis-taps on mobile interfaces, what minimum hit target size should primary interactive controls aim for?', ['At least 44x44 CSS pixels (or 48dp)', '8x8 CSS pixels max', '100% viewport width on every icon', '2x2 pixels inside SVG borders'], 'Generous tap targets prevent accidental errors across thumb interaction zones.'],
    ],
    intermediate: [
      ['Design System Semantic Tokens', 'Why define semantic tokens (e.g., --surface-card, --feedback-error) mapping onto palette primitives instead of hardcoding hex strings?', ['Enables consistent theme updates, dark/light switching, and status coherence from a single change point', 'Semantic CSS variables execute faster than C++ compilers', 'Hex values fail to parse inside React apps', 'Tokens delete font weights automatically'], 'Semantic tokens decouple visual intent from raw color hexes for scalable design systems.'],
      ['Usability Testing vs Opinion', 'During moderated usability testing, why should the facilitator ask open task prompts without guiding where to click?', ['Observing real user friction reveals mental-model mismatches that leading hints would mask', 'Leading hints shorten audio recordings', 'Participants should memorize CSS class names', 'Usability testing only evaluates logo colors'], 'Unprompted observation surfaces authentic discoverability and wording flaws.'],
      ['Form Inline Error States', 'Which validation feedback pattern prevents user frustration on multi-field onboarding forms?', ['Preserve neutral styling until interaction, show inline field-level error copy below invalid fields, and never rely on color alone', 'Erase every form field if one input fails', 'Flash a red modal blocking typing on the first keystroke', 'Hide validation rules until final account deletion'], 'Accessible validation pairs color with explicit icons and clear corrective messages.'],
      ['CSS Clamp & Fluid Responsive', 'How does CSS font-size: clamp(1rem, 2.5vw, 1.75rem) improve cross-device typography?', ['Smoothly scales heading size between strict readable minimum and maximum bounds without sudden jumps', 'Locks text at 2px on mobile phones', 'Disables line-height inside grid containers', 'Replaces semantic <h1> tags with <span>'], 'clamp() enforces fluid viewport scaling bounded safely within accessible limits.'],
      ['Micro-Interaction Focus Rings', 'Why must designers keep clear :focus-visible outlines on keyboard-navigated controls instead of removing outline: none blindly?', ['Keyboard-only and assistive users rely on visible focus indicators to know where they are on the page', 'Focus rings double JavaScript array sorting speed', 'Removing outlines disables mouse click events', 'Focus states only show inside Safari print previews'], ':focus-visible preserves clean mouse clicks while keeping keyboard navigation unmistakable.'],
    ],
    advanced: [
      ['Design-to-Code Token Parity', 'How do cross-functional design teams keep Figma variables synced continuously with production Tailwind/CSS tokens?', ['Maintain a canonical JSON token source (W3C Design Tokens format) transformed cleanly into both Figma variables and CSS/TS theme outputs', 'Screenshot Figma inspect panels and share via zip files yearly', 'Allow each squad to invent custom purple hex codes per button', 'Store font sizes inside PostgreSQL rows'], 'Single-source design tokens prevent UI drift between design files and shipped code.'],
      ['Optimistic UI & Skeleton Loading', 'When designing high-latency workflows, why prefer content-matched skeleton placeholders or optimistic states over full-screen blocking spinners?', ['Reduces perceived wait time, prevents cumulative layout shift (CLS), and keeps user orientation intact', 'Skeletons bypass backend APIs entirely', 'Spinners execute heavy SQL joins in browser workers', 'Optimistic updates remove the need for error handling'], 'Matched skeletons preserve spatial stability and lower perceived waiting friction.'],
      ['Hick’s Law in High-Density UI', 'How should a product designer simplify an overcrowded dashboard showing 18 competing actions on one card?', ['Apply progressive disclosure: highlight 1 primary CTA, group secondary metadata cleanly, and tuck infrequent actions into menus', 'Shrink all font sizes to 7px to fit everything above the fold', 'Add blinking yellow banners around every button', 'Remove labels and show raw UUIDs only'], 'Progressive disclosure lowers cognitive load while keeping deep capabilities one click away.'],
      ['JS Interaction State Machines', 'Why model complex multi-state UI widgets (modals, drag-and-drop, inline validation) cleanly with explicit UI states?', ['Prevents impossible overlapping states like showing both "Loading" and "Submitted Success" concurrently', 'State machines force CSS flexbox into tables', 'Reduces HTML file tags to zero', 'Replaces all unit tests automatically'], 'Explicit finite UI states eliminate race conditions and jarring visual flickers.'],
      ['Inclusive Empty & Zero States', 'What makes a Zero-State screen high-converting on first login rather than an intimidating blank box?', ['Clear concise explanation of the empty section, what value goes here, and one obvious primary action button to populate it', 'Displaying "404 NO DATA FOUND" in large red monospace text', 'Hiding navigation links until database rows exist', 'Filling the screen with lorem ipsum filler cards'], 'Thoughtful empty states educate new users and turn dead ends into clear onboarding steps.'],
    ],
  },

  'graphic-brand-designer': {
    skills: ['Typography', 'Visual Hierarchy', 'Color Theory', 'Brand Identity & Layout Systems'],
    beginner: [
      ['Typography Hierarchy', 'What primary role does typographic scale (size, weight, letter-spacing contrast) play on a hero layout?', ['Guides the reader eye effortlessly from primary headline to supporting copy without ambiguity', 'Forces every browser to download 20 font files', 'Removes padding inside grid cards', 'Converts SVG paths into SQL tables'], 'Clear scale establishes instant scan order across headlines, subheads, and captions.'],
      ['60-30-10 Color Balance', 'In visual brand systems, how does the 60-30-10 rule preserve balanced compositions?', ['60% dominant calm neutral canvas, 30% secondary supporting tone, 10% vivid accent reserved for focal CTAs', 'Equal 33% neon pink, bright yellow, and pure black on every pixel', '60 different fonts per poster', 'Removing whitespace between cards'], 'Disciplined proportion keeps accents punchy without overwhelming viewers.'],
      ['SVG vs PNG Vector Assets', 'Why export brand logos and UI icons as clean SVG XML rather than low-res PNG bitmaps?', ['SVG describes mathematical vector paths that stay razor-sharp at any resolution or Retina zoom', 'PNG supports infinite mathematical zooming cleanly', 'SVG embeds video audio tracks automatically', 'PNG loads faster only at 10MB resolution'], 'Scalable Vector Graphics render crisp edges on every display density at tiny file sizes.'],
      ['Line Length Readability', 'For comfortable multi-line body paragraphs on web pages, what ideal measure (characters per line) prevents eye fatigue?', ['Roughly 55 to 75 characters per line (e.g., max-w-prose)', '200+ characters edge-to-edge on ultra-wide monitors', 'Exactly 12 characters per line', 'Zero spacing between paragraphs'], 'Controlled line length helps the eye track cleanly back to each next line.'],
      ['Whitespace Proximity', 'Under Gestalt design laws, what does the Principle of Proximity communicate when spacing elements cleanly?', ['Items positioned closer together are perceived as a related group, reducing need for heavy divider boxes', 'All cards must touch with 0px gap', 'Distant elements automatically link URLs', 'Dark borders carry more weight than whitespace'], 'Whitespace creates clean visual grouping without boxy border clutter.'],
    ],
    intermediate: [
      ['SVG viewBox & Clean Markup', 'Why ensure every exported brand SVG has an explicit clean viewBox="0 0 W H" and optimized paths?', ['Allows responsive CSS sizing and currentColor inheritance without clipping or distorted aspect ratios', 'Converts XML tags into Python variables', 'Prevents browsers from caching CSS stylesheets', 'Forces bitmap pixelation on mobile'], 'Proper viewBox coordinates make SVG assets responsive and easy to style via HTML/CSS.'],
      ['Leading & Optical Kerning', 'Why do large display headlines typically require tighter line-height (e.g., 1.1) and slight negative tracking compared to small 14px body text?', ['Large uppercase glyphs magnify vertical gaps visually; tighter leading keeps multi-line titles cohesive', 'Browsers refuse 1.5 line-height above 18px', 'Small text requires 0px line spacing', 'CSS ignores typography rules on headings'], 'Adjusting line-height inversely with font size preserves balanced optical density.'],
      ['Brand Color Contrast Safety', 'A brand primary pastel yellow (#FEF3C7) fails text contrast when paired with white lettering. How should a brand designer fix it cleanly?', ['Keep the pastel yellow as a surface fill paired with high-contrast dark slate text (#1E293B)', 'Shrink text to 10px bold', 'Blur background cards behind white text', 'Abandon yellow brand identity completely'], 'Preserving brand hues as surfaces with dark ink keeps identity intact and WCAG compliant.'],
      ['Grid Consistency & Alignment', 'Why align headlines, avatars, and badges to a strict 8px baseline spacing grid across campaign assets?', ['Subtle mathematical rhythm makes multi-card interfaces feel intentional, calm, and trustworthy', 'Grid units force SVG icons into circles', '8px multiples bypass CSS flexbox syntax', 'Monitors can only light multiples of 8 pixels'], 'Consistent spatial multiples create visual harmony across varied screen widths.'],
      ['Brand Voice vs Layout Density', 'When refreshing an editorial SaaS visual identity, how do HTML/CSS style variables prevent brand drift?', ['Define canonical border-radius, font-family, palette hexes, and shadow tokens in one stylesheet', 'Ask designers to eyeball hex values manually per slide', 'Mix sharp 0px boxes and 32px pills randomly on the same card', 'Embed text inside compressed JPEG banners'], 'Tokenized brand styles lock visual identity consistently across products and collateral.'],
    ],
    advanced: [
      ['Multi-Brand Token Architecture', 'How do design teams support seasonal or dark-mode brand variations without duplicating SVG logos and CSS rules?', ['Bind SVG fill/stroke to currentColor and map semantic CSS variables across light and dark theme layers', 'Maintain two separate React repositories per color theme', 'Bake hardcoded white backgrounds inside every JPEG icon', 'Disable responsive breakpoints on campaign pages'], 'currentColor + semantic CSS variables adapt assets dynamically with zero duplication.'],
      ['Editorial Art Direction & Focal Flow', 'On a cluttered promotional card, which single adjustment fastest creates an unmistakable Z-pattern focal hierarchy?', ['Establish one dominant scale anchor, mute secondary metadata weight, and isolate the primary CTA with generous margin', 'Add four competing bright badges and drop shadows on every sentence', 'Center-align five nested bordered boxes', 'Make headline and body text identical 14px weight'], 'Scale contrast and negative space establish clear focal priority immediately.'],
      ['Accessible Motion & SVG Trim', 'When exporting interactive brand illustrations for web hero banners, what technical checks preserve smooth 60fps performance?', ['Flatten unnecessary hidden layers, simplify Bezier anchor points, and animate compositor-friendly transform/opacity properties', 'Export 4K uncompressed GIF loops at 45MB', 'Animate CSS box-shadow and width every frame on 200 DOM nodes', 'Inline base64 raster noise inside every button'], 'Clean SVG geometry paired with GPU-composited transforms preserves crisp 60fps motion.'],
      ['Print-to-Web Color Gamut Mapping', 'A vibrant CMYK print brand magenta looks washed out or neon on sRGB displays. How should a brand system handle it?', ['Calibrate curated sRGB hex equivalents tested across standard laptop displays and pair with contrast-verified text tokens', 'Ship raw CMYK TIFF files directly inside <img> tags', 'Invert all background hex colors randomly', 'Remove accent colors on digital products'], 'Maintaining vetted digital sRGB hex equivalents ensures predictable color fidelity across screens.'],
      ['System Governance & Pattern Audits', 'When auditing an existing product for brand visual fragmentation, what high-leverage step prevents new rogue styles?', ['Consolidate overlapping card radii, button variants, and text scales into documented reusable UI primitives', 'Delete all comments and stylesheets weekly', 'Write unique inline style attributes on every element', 'Disable UI design reviews entirely'], 'Reusable primitives encode brand rules automatically so teams stay aligned effortlessly.'],
    ],
  },

  'content-creator-video-editor': {
    skills: ['Short-Form Storytelling', 'Pacing & Retention Hooks', 'Audio Mixing', 'Thumbnail Design'],
    beginner: [
      ['First 3-Second Hook', 'Why do high-performing short-form videos open immediately with a visual pattern interrupt or clear curiosity gap in the first 3 seconds?', ['Viewers decide within seconds whether to keep watching or swipe away before context lands', 'Platforms mute all audio after second 4', 'Short videos forbid editing cuts after 5 seconds', 'Thumbnails replace titles inside mobile feeds'], 'Winning attention in the opening 3 seconds drives initial retention hold rate.'],
      ['Markdown Show Notes', 'In Markdown creator scripts and show notes, which syntax creates a bold key takeaway?', ['**Key Takeaway**', '// Key Takeaway //', '<bold:Key Takeaway>', '##=Key Takeaway'], 'Double asterisks (**text**) format strong bold emphasis cleanly in Markdown.'],
      ['Audio Clarity Priority', 'Viewers tolerate modest camera resolution far longer than muddy, clipping dialogue audio. Why?', ['Straining to hear muffled or distorted voice audio causes immediate viewer drop-off', 'Microphones increase video export FPS automatically', 'Clean audio removes the need for storytelling', 'Platforms compress resolution only if stereo is absent'], 'Crisp intelligible speech keeps audience engagement comfortable across devices.'],
      ['Thumbnail 3-Word Rule', 'Why do high-CTR YouTube/creator thumbnails limit overlay text to 2–4 large high-contrast words?', ['Mobile thumbnails display tiny in feeds; concise text complements the title instead of repeating it invisibly', 'Renderers crash on 5-word thumbnails', 'HTML/CSS forbids paragraphs on video sites', 'More words hide audio waveform peaks'], 'Clean concise thumbnail text creates instant visual curiosity alongside the video title.'],
      ['Creator Landing Page HTML', 'Which HTML/CSS feature centers a vertical creator link-in-bio stack cleanly across mobile screens?', ['Flexbox column layout with max-width container and auto horizontal margins', 'Fixed 1920px pixel table widths', 'Nested <blockquote> tags for buttons', 'Inline Python print calls'], 'Centered responsive Flex stacks adapt smoothly on any mobile viewport.'],
    ],
    intermediate: [
      ['J-Cuts & L-Cuts Pacing', 'How does using a J-cut (bringing next scene audio in 1 second before the visual cut) improve video retention?', ['Creates seamless psychological momentum so edits feel fluid rather than abrupt stop-start gaps', 'Doubles file size cleanly for archival', 'Silences background music permanently', 'Replaces voiceover EQ filters'], 'Audio-leading J-cuts smooth visual transitions and maintain narrative flow.'],
      ['Background Music Ducking', 'While mixing a tutorial timeline, what loudness gap (or sidechain ducking) keeps background music supportive without masking narration?', ['Duck BGM roughly 15–20 dB below primary spoken voice levels (around -28 to -32 dBFS under -14 LUFS voice)', 'Set voice and music sliders identically to 0 dB peaking', 'Mute dialogue whenever beats drop', 'Apply heavy reverb exclusively to voice tracks'], 'Consistent voice-over-music separation preserves clarity while maintaining energy.'],
      ['Retention Graph Drop-Off Diagnosis', 'Your analytics retention curve drops sharply by 25% at timestamp 0:22. What edit fix targets that pattern?', ['Trim repetitive throat-clearing intros, speed up transition pacing, and insert a visual B-roll payoff earlier', 'Raise video export bitrate from 15 Mbps to 90 Mbps', 'Rename the CSS stylesheet of your creator landing page', 'Remove captions across the entire video'], 'Diagnosing timestamp exits pinpoints slow setup segments that need tighter visual pacing.'],
      ['Hook-Body-Payoff Arc', 'Why structure a 45-second explainer into Hook (claim/problem) -> Tight Escalation -> Satisfying Payoff rather than saving the topic for the end?', ['Open loops reward continued attention when every beat advances toward the promised payoff', 'Viewers prefer waiting 40 seconds to learn what the video is about', 'Platforms clip every video at 10 seconds', 'Captions fail on concluding frames'], 'Setting clear stakes upfront and escalating quickly minimizes mid-roll abandonment.'],
      ['Accessible Caption Timing', 'When burning dynamic subtitles onto short-form edits, where should captions sit to avoid platform UI overlaps?', ['Inside the central safe zone above bottom description bars and left of side action buttons', 'At the very bottom 5% edge pixel row', 'Rotating diagonally across the speaker face', 'Smaller than 8px grey text'], 'Safe-zone caption placement ensures readability on Reels, Shorts, and TikTok alike.'],
    ],
    advanced: [
      ['Title + Thumbnail Packaging Loop', 'Top creators finalize the Title + Thumbnail concept BEFORE scripting or shooting. Why?', ['Ensures the video narrative delivers seamlessly on the packaging curiosity hook rather than scrambling for a clickbait wrap afterward', 'Thumbnails dictate camera shutter speed directly', 'Markdown files fail to parse without images', 'HTML meta tags overwrite audio codecs'], 'Packaging-first ideation aligns visual promise, story arc, and audience payoff cleanly.'],
      ['A/B Thumbnail & CTR Testing', 'When A/B testing two thumbnail variants, what single isolation rule yields trustworthy data?', ['Test distinct visual focal concepts (e.g., emotion vs outcome visual) one pair at a time while keeping title fixed', 'Swap titles, thumbnails, and video audio every 10 minutes simultaneously', 'Test two identical thumbnails differing by 1% hue', 'Judge winners after 4 total impressions'], 'Isolating clear conceptual differences yields statistically meaningful CTR insights.'],
      ['Loudness Normalization (LUFS)', 'Why master final web video mixes around -14 LUFS integrated with -1.0 dBTP true peak?', ['Matches YouTube/Spotify loudness normalization targets so playback neither clips nor gets unexpectedly turned down', 'Makes silent sections louder than voice peaks', 'Compresses HTML/CSS creator pages automatically', 'Converts stereo tracks into 8-bit chiptunes'], 'Targeted LUFS mastering prevents harsh limiter pumping or weak volume after platform normalization.'],
      ['Creator Funnel Landing Optimization', 'On a creator HTML/CSS newsletter landing page, what removes signup friction best above the fold?', ['Clear single-line subscriber benefit, single email field, high-contrast #4F46E5 CTA, and concise social proof', 'Four competing navigation drawers and a 12-field survey form', 'Autoplaying unmuted 50MB background video loops', 'Hiding the submit button inside a collapsed footer'], 'Focused single-purpose layout drives highest visitor-to-subscriber conversion.'],
      ['Multi-Format Repurposing SOP', 'How do solo creator pipelines turn one 20-minute deep-dive episode into 5 native shorts without feeling like chopped out-of-context clips?', ['Extract self-contained micro-insights and re-edit each with a fresh custom opening hook, tight pacing, and complete mini-payoff', 'Slice random 30-second timestamps mid-sentence', 'Export landscape 16:9 with massive black bars and zero captions', 'Upload identical raw timelines unedited'], 'Native re-hooking preserves standalone storytelling quality across each aspect ratio.'],
    ],
  },

  'data-scientist': {
    skills: ['Python & R', 'SQL & Analytics DBs', 'A/B Testing & Statistics', 'Predictive Modeling'],
    beginner: [
      ['Exploratory Distribution Skew', 'In Python Pandas, if mean >> median on session duration, what does the distribution look like?', ['Right-skewed with a long tail of high-duration sessions', 'Symmetric normal bell curve', 'Uniform flat distribution', 'Strictly negative values'], 'A long right tail pulls the arithmetic mean well above the 50th percentile median.'],
      ['SQL Aggregations', 'Which SQL query calculates average order value per country safely ignoring NULL amounts?', ['SELECT country, AVG(amount) FROM orders GROUP BY country', 'SELECT SUM(country) FROM orders', 'SELECT DISTINCT * FROM orders', 'UPDATE orders SET country = NULL'], 'SQL AVG skips NULL row values automatically when grouped per segment.'],
      ['Null Hypothesis Framing', 'In A/B testing, what does the null hypothesis (H0) assert?', ['There is zero true difference in outcome metric between control A and variant B', 'Variant B is guaranteed 50% better before running the test', 'All users clicked variant A twice', 'SQL queries returned empty rows'], 'H0 serves as the no-effect baseline we seek statistical evidence to reject.'],
      ['Classification Target Type', 'Predicting whether a subscriber will cancel next month (Yes/No) is an example of what modeling task?', ['Binary classification', 'K-Means clustering', 'PCA dimensionality reduction', 'SQL index fragmentation'], 'Binary classification outputs probabilities over two discrete classes.'],
      ['p-Value Interpretation', 'What does p = 0.02 mean under a valid experiment with alpha = 0.05?', ['Assuming H0 (no effect) is true, there is a 2% chance of seeing a result at least this extreme, supporting rejection of H0', 'There is a 98% probability the revenue doubles forever', '2% of users encountered a server bug', 'Data contains 2% null columns'], 'The p-value measures extremity under H0, prompting H0 rejection when below alpha.'],
    ],
    intermediate: [
      ['Sample Size & MDE', 'Lowering the Minimum Detectable Effect (MDE) you want an A/B test to catch does what to required sample size?', ['Increases required sample size quadratically to detect subtler differences reliably', 'Shrinks required visitors to fewer than 10', 'Eliminates control group allocation', 'Turns linear regression into clustering'], 'Detecting smaller true lifts requires more observations to preserve statistical power.'],
      ['Window Functions Ranking', 'Which SQL window function assigns consecutive ranks without gaps (1, 2, 2, 3) on ties?', ['DENSE_RANK() OVER (ORDER BY score DESC)', 'ROW_NUMBER() OVER (ORDER BY score DESC)', 'LAG(score) OVER ()', 'SUM(score) OVER ()'], 'DENSE_RANK keeps identical rank values on ties without skipping numbers afterward.'],
      ['Precision-Recall vs ROC', 'Why evaluate rare positive fraud prediction using Precision-Recall curves rather than ROC alone?', ['ROC can look overly optimistic under severe class imbalance due to massive true-negative denominators', 'Precision-Recall removes model probabilities', 'ROC only functions in R and not Python', 'PR curves forbid cross-validation'], 'PR curves focus strictly on positive detection precision and recall quality.'],
      ['Multicollinearity Effects', 'In linear regression, what happens to coefficient interpretability when two predictor features are 0.99 correlated?', ['Coefficient estimates become unstable with inflated variance even if overall predictions still fit', 'MSE automatically drops to negative infinity', 'Python throws a JSON syntax error', 'Classification becomes unsupervised clustering'], 'Severe multicollinearity inflates coefficient standard errors and flips signs unpredictably.'],
      ['Tree vs Linear Boundary', 'Why do gradient-boosted trees often outperform plain linear regression on tabular churn data without heavy manual interactions?', ['Trees naturally partition non-linear threshold rules and feature interactions across splits', 'Trees ignore numeric columns safely', 'Linear regression forbids more than 2 features', 'Trees store predictions inside CSS rules'], 'Tree splits capture thresholds and non-linear feature combinations natively.'],
    ],
    advanced: [
      ['SHAP Interpretability', 'How do SHAP values improve stakeholder trust in complex gradient-boosted models compared to global Gini importance?', ['SHAP quantifies exact positive/negative directional feature contributions for every individual prediction grounded in game theory', 'SHAP forces deep networks into 2-variable linear equations', 'Gini importance exports live SQL dashboards', 'SHAP removes validation test splits'], 'Local additive SHAP attributions explain WHY an individual customer received a specific risk score.'],
      ['Novelty Effect in A/B Tests', 'A redesigned homepage scores +12% clicks in week 1 then steadily decays toward +0.5% in week 4. What phenomenon explains this?', ['Novelty effect: existing users explored the change out of curiosity before habits stabilized', 'Network latency dropped monotonically', 'Primary keys overflowed integers', 'Random assignment failed permanently'], 'Tracking cohort tenure and running tests across multi-week cycles isolates novelty spikes from durable lift.'],
      ['Causal Uplift Modeling', 'Why does churn retention marketing use Uplift (CATE) modeling rather than naive high-churn-probability targeting?', ['To target "persuadables" whose retention changes BECAUSE of the offer, avoiding wasted discounts on "sure things" or "lost causes"', 'To spam every customer randomly regardless of model score', 'To optimize SQL storage size on backups', 'To replace confidence intervals with bar charts'], 'Causal uplift focuses interventions strictly on positive incremental treatment impact.'],
      ['Prophet / ARIMA Seasonality', 'When forecasting daily retail demand with yearly holidays, weekly cycles, and trend shifts, what evaluation split prevents leakage?', ['Expanding-window time-series cross-validation evaluating strictly future horizons', 'Random 5-fold shuffling across all dates mixed together', 'Training on December holiday surges to predict past January', 'Dropping timestamps completely'], 'Walk-forward temporal validation respects chronological causality cleanly.'],
      ['Bayesian vs Frequentist Testing', 'What practical decision advantage do Bayesian A/B posterior intervals offer product teams over fixed-horizon p-values?', ['Directly express probability that Variant B exceeds A by a practical threshold (Expected Loss) without strict peeking penalties', 'Require zero prior domain assumptions or data logs', 'Automatically double sample conversion rates', 'Replace Python with HTML stylesheets'], 'Bayesian posteriors report direct probability of beating baseline and expected downside risk.'],
    ],
  },

  'ai-agentic-ai-engineer': {
    skills: ['Python', 'LLMs & Prompt Engineering', 'Vector DBs & pgvector', 'Agent Frameworks'],
    beginner: [
      ['Agent Loop Core', 'What distinguishes an Agentic AI workflow from a single zero-shot LLM prompt?', ['Agents iteratively observe tool results, plan next actions, invoke external tools, and refine until completion criteria are met', 'Agents run exclusively inside HTML CSS transitions', 'Single prompts always spin up infinite loops automatically', 'Agents disable Python functions permanently'], 'Agent loops couple reasoning steps with external tool feedback until the goal resolves.'],
      ['JSON Schema Validation', 'Why wrap LLM function-calling outputs in Pydantic validation in Python?', ['Verifies exact field types, bounds, and enums safely before executing downstream actions', 'Converts Python functions into HTML headings', 'Removes network timeouts completely', 'Doubles model token window sizes'], 'Strict Pydantic models catch malformed tool parameters early before execution.'],
      ['Embedding Meaning', 'What does a text embedding vector capture for semantic RAG search?', ['Dense numerical coordinates encoding conceptual meaning so related ideas lie close in vector space', 'Exact alphabet letter count in Base64', 'Raw CSS color codes per paragraph', 'Encrypted user passwords'], 'Embeddings allow similarity matching beyond exact keyword overlap.'],
      ['pgvector Index Purpose', 'Why attach an HNSW index on a PostgreSQL pgvector column containing 1M document chunks?', ['Enables fast approximate nearest-neighbor vector lookup in milliseconds instead of slow full-table cosine scans', 'Compresses JSON schemas into plain text', 'Eliminates primary key columns', 'Blocks SQL WHERE filters permanently'], 'HNSW indexing accelerates high-dimensional vector similarity queries at scale.'],
      ['Max Step Budget Guardrail', 'Why must every autonomous agent loop enforce a strict max_iterations / token budget?', ['Prevents runaway infinite retry loops and unexpected API cost spikes when tools fail repeatedly', 'Increases hallucination probability deliberately', 'Clears browser localStorage automatically', 'Converts async Python into CSS grids'], 'Iteration and cost caps act as circuit breakers for autonomous agents.'],
    ],
    intermediate: [
      ['HNSW Distance Choice', 'When vectors are L2-normalized embeddings, which pgvector distance operator evaluates cosine similarity cleanly?', ['<=> (cosine distance)', '-> (JSON field extract)', '|| (string concat)', '<< (bitwise left shift)'], 'pgvector uses <=> for cosine distance ranking between normalized embeddings.'],
      ['Structured Tool Error Recovery', 'When an agent invokes a tool with an invalid date format, what feedback helps the agent self-correct on the next turn?', ['Return a concise structured error string explaining expected format so the model repairs arguments cleanly', 'Crash the entire Python server process immediately', 'Retry the exact corrupted input 50 times silently', 'Return HTTP 200 OK with empty string'], 'Actionable tool error messages let reasoning models recover cleanly on the next iteration.'],
      ['Context Window Compression', 'As multi-turn agent tool logs grow toward context limits, how do production orchestrators keep reasoning sharp?', ['Summarize settled earlier tool trace findings while retaining active instructions and latest raw tool outputs', 'Drop system instructions first while keeping old 10KB stack traces', 'Send random subsets of characters from every turn', 'Restart the user session discarding the goal'], 'Hierarchical summarization preserves core constraints without drowning attention in stale logs.'],
      ['Hybrid Semantic + SQL Search', 'Why pair pgvector similarity with relational SQL metadata filters (e.g., workspace_id, permission_tier)?', ['Enforces strict tenant authorization and structural constraints inside the single PostgreSQL query', 'PostgreSQL forbids joins alongside indexes otherwise', 'Vector cosine similarity enforces RBAC automatically', 'HTML templates require vector columns'], 'Combining pgvector with relational predicates protects tenant privacy and relevance.'],
      ['Deterministic Routing vs Open Autonomy', 'When building enterprise workflows, why prefer constrained state graphs (explicit transitions) over unrestricted free-roaming loops?', ['Constrained graphs enforce predictable compliance gates, human approvals, and auditable execution paths', 'State graphs disable Python async functions', 'Open loops consume zero tokens per turn', 'Graphs automatically translate code to C++'], 'Structured state graphs combine LLM flexibility on nodes with reliable deterministic control flow.'],
    ],
    advanced: [
      ['Multi-Agent Handoff Contracts', 'In a supervisor-worker multi-agent architecture, what prevents context bloat and conflicting tool edits?', ['Pass concise scoped task briefs with explicit ownership and structured return schemas rather than full shared scratchpads', 'Broadcast every subagent raw debug log to every peer simultaneously', 'Let multiple agents overwrite identical files with no isolation', 'Skip validation before merging worker outputs'], 'Scoped briefs and isolated state prevent crosstalk and redundant token explosion.'],
      ['Human-in-the-Loop Checkpointing', 'How should an agent safely handle high-stakes irreversible actions (e.g., sending external emails or DB drops)?', ['Pause execution at a persistent state checkpoint and require explicit human approval before dispatching the sensitive tool', 'Execute immediately and log a warning afterwards', 'Ask the model itself whether it feels confident twice', 'Hide tool parameters from audit logs'], 'Persistent interrupts enforce human oversight prior to irreversible external actions.'],
      ['Automated Agent Evals & Regression', 'Why evaluate multi-agent releases against trajectory benchmarks (tool precision, step efficiency, final outcome) instead of single-turn BLEU scores?', ['Text similarity ignores whether agents picked correct tools, respected invariants, or wasted redundant retries', 'BLEU counts PostgreSQL row indexes', 'Trajectory checks eliminate prompt authoring', 'Single-turn prompts test async workers automatically'], 'End-to-end trajectory evals measure both tool accuracy and final factual grounding.'],
      ['Speculative & Parallel Tool Execution', 'How can an orchestrator slash agent wall-clock latency when researching 5 independent API endpoints?', ['Issue independent tool calls concurrently in a parallel batch rather than serial one-tool-per-turn round trips', 'Slow down model temperature to 0.01', 'Concatenate all HTTP responses into a single PNG', 'Poll each endpoint sequentially inside sleep loops'], 'Parallel tool execution collapses N serial LLM round trips into one wait window.'],
      ['Subagent Security Sandboxing', 'When executing agent-generated analysis code, why isolate execution inside ephemeral container/worker sandboxes?', ['Prevents prompt-injected or buggy generated scripts from reading host secrets, filesystem keys, or internal metadata endpoints', 'Sandboxes double floating-point accuracy', 'Ephemeral workers remove JSON formatting', 'Containers allow global root access to host secrets'], 'Execution sandboxes contain untrusted code safely away from production credentials and host state.'],
    ],
  },

  'digital-marketing-specialist': {
    skills: ['SEO & Search Intent', 'Paid Acquisition', 'Conversion Rate Optimization (CRO)', 'Analytics'],
    beginner: [
      ['HTML Title & Meta Description', 'In on-page SEO HTML, what primary impact does a crisp descriptive <meta name="description"> tag have?', ['Improves search result snippet click-through rate (CTR) by clarifying page value to searchers', 'Directly boosts CSS grid column speed', 'Hides the page from search engine crawlers', 'Replaces PostgreSQL tables automatically'], 'Compelling meta descriptions lift organic search CTR even though meta tags do not directly rank alone.'],
      ['UTM Campaign Hygiene', 'Why tag outbound paid and social URLs consistently with utm_source, utm_medium, and utm_campaign?', ['Ensures analytics tools attribute traffic and conversions accurately across channels instead of lumping into Direct', 'Increases page load bandwidth by 10x', 'Forces browsers to ignore cookies', 'Compresses hero images into SVG'], 'Consistent UTM taxonomy preserves clean channel-level ROI attribution.'],
      ['Search Intent Types', 'A user searches "best CRM software for 10-person startups pricing". Which search intent category fits best?', ['Commercial investigation intent comparing options prior to purchase', 'Purely navigational brand login intent', 'Local weather forecast intent', 'Code compiler syntax debugging'], 'Matching commercial comparison pages to commercial intent aligns landing pages with buyer stage.'],
      ['Landing Page Above-the-Fold CTA', 'In Conversion Rate Optimization (CRO), why place a clear headline value proposition and primary CTA immediately above the fold?', ['Captures immediate clarity and action before impatient visitors bounce off the page', 'Disables scrolling for mobile visitors', 'Removes analytics tracking scripts', 'Improves CSS margin inheritance'], 'Clear upfront value and next step reduce bounce rate on paid traffic landings.'],
      ['SQL Funnel Drop-Off Query', 'In a marketing funnel SQL table with stage events, how do you count distinct users reaching checkout?', ['SELECT COUNT(DISTINCT user_id) FROM funnel_events WHERE stage = \'checkout\'', 'SELECT SUM(stage) FROM funnel_events', 'DELETE FROM funnel_events WHERE stage = \'checkout\'', 'SELECT TOP 1 user_id FROM funnel_events'], 'COUNT(DISTINCT user_id) avoids double-counting repeat clicks by the same visitor.'],
    ],
    intermediate: [
      ['Canonical Tag Duplicate Prevention', 'Why add <link rel="canonical" href="https://example.com/guide" /> when query parameters (?ref=ad1) spawn duplicate URLs?', ['Consolidates ranking equity and crawl budget onto the single preferred URL rather than splitting signals', 'Redirects users automatically to external domains', 'Encrypts tracking pixel JavaScript payloads', 'Deletes Google Ads billing history'], 'Canonical tags prevent parameter URL variants from diluting organic search signals.'],
      ['JSON-LD Structured Schema', 'Why embed structured JSON-LD <script type="application/ld+json"> metadata for FAQs, products, or job postings?', ['Helps search crawlers parse entities cleanly for rich search snippets and higher SERP visibility', 'Executes SQL queries directly inside CSS classes', 'Blocks mobile indexing across search engines', 'Replaces semantic <h1> tags'], 'Valid JSON-LD gives crawlers machine-readable context for rich search results.'],
      ['JS Tracking Pixel Firing Order', 'When firing a conversion JavaScript pixel after form submit, why await server confirmation before firing?', ['Firing blindly on button click records failed validation attempts as bogus ad conversions, skewing paid bidding', 'Waiting disables browser cookies completely', 'HTML forms cannot execute JavaScript otherwise', 'Bidding algorithms ignore conversion accuracy'], 'Accurate server-confirmed conversion events keep automated ad bidding aligned to real revenue.'],
      ['CAC vs LTV Payback Ratio', 'If Customer Acquisition Cost (CAC) is $120 and Customer Lifetime Value (LTV) is $150 with $10/mo gross margin, what risk appears?', ['Thin LTV:CAC ratio (1.25:1) and 12-month payback strain cash flow unless retention or conversion improves', 'Marketing profit margin is overwhelmingly healthy at 50x', 'Channel requires zero budget optimization', 'Paid clicks cost negative dollars'], 'Evaluating LTV:CAC and payback period prevents unprofitable scale on vanity lead volume.'],
      ['CRO Headline Split Test', 'During a landing page A/B test, why split traffic concurrently 50/50 rather than running Variant A in May and Variant B in June?', ['Concurrent randomized splits isolate seasonal, holiday, and ad-creative shifts from confounding page results', 'Sequential months force SQL databases offline', '50/50 splits disable UTM campaign tags', 'June always has fewer days than May'], 'Simultaneous randomization removes calendar seasonality bias from CRO measurements.'],
    ],
    advanced: [
      ['Multi-Touch vs Last-Click Attribution', 'Why does strict Last-Click attribution systematically undervalue top-of-funnel content & video awareness channels?', ['Last-click awards 100% credit to final branded search/direct visits while ignoring earlier discovery touchpoints that created demand', 'Last-click ignores purchase timestamps completely', 'Top-of-funnel channels forbid UTM tags', 'SQL JOINs cannot aggregate timestamps'], 'Data-driven or multi-touch models prevent cutting awareness channels that feed branded search volume.'],
      ['Core Web Vitals & Paid/Organic ROI', 'How does slowing Largest Contentful Paint (LCP) from 1.8s to 5.2s degrade BOTH SEO rankings and paid ad ROAS?', ['Google incorporates page experience signals in organic ranking, and slow loads drive paid clicks away before pixel/landing load (inflating effective CPA)', 'Faster LCP disables JSON-LD schema parsing', 'Ad networks reward high bounce rates with lower CPC', 'CSS files block DNS lookups permanently'], 'Technical speed protects organic visibility and stops wasted paid click spend on pre-load bounces.'],
      ['Server-Side Conversion Tracking', 'Why do growth marketing teams implement server-side conversion APIs (CAPI) alongside browser JS pixels?', ['Browser privacy blockers and ITP clip client-side cookies/pixels; verified server events recover attribution accuracy cleanly', 'Server APIs generate free ad impressions automatically', 'CAPI removes HTML meta tags from pages', 'JS pixels cannot read numbers above 100'], 'First-party server conversion pipelines pair privacy governance with resilient ad optimization signals.'],
      ['Programmatic SEO Quality Guardrails', 'When scaling programmatic landing pages from structured data, what prevents "thin content" search penalties?', ['Ensure each generated page pairs unique local/entity data, practical calculators or comparison insights, and clean internal linking', 'Duplicate identical 50-word paragraphs swapping only a city keyword across 5,000 URLs', 'Block CSS stylesheets via robots.txt', 'Add hidden white keywords inside page footers'], 'Substantive differentiated entity utility keeps large programmatic SEO clusters high-value and indexable.'],
      ['Incrementality Geo-Holdout Testing', 'How do senior marketers verify whether branded search ads create truly net-new sales vs harvesting organic traffic?', ['Run a controlled geographic holdout experiment pausing brand ads in matched test regions to measure true incremental lift', 'Ask an LLM whether the brand looks popular', 'Turn off organic Google Search Console tracking', 'Double ad bids blindly for 48 hours'], 'Geo-holdouts isolate true causal incremental revenue beyond correlated click attribution.'],
    ],
  },

  'business-product-analyst': {
    skills: ['Requirement Gathering', 'KPI & Funnel Metrics', 'A/B Testing', 'Process Mapping'],
    beginner: [
      ['SQL Funnel Conversion Query', 'How do you calculate Step-1-to-Step-2 funnel conversion percentage cleanly in SQL?', ['COUNT(DISTINCT step2_users) * 100.0 / NULLIF(COUNT(DISTINCT step1_users), 0)', 'SUM(step1_users) - SUM(step2_users)', 'SELECT * FROM users LIMIT 1', 'ORDER BY step1_users DESC'], 'Guarding division with NULLIF avoids divide-by-zero errors while floating 100.0 preserves decimals.'],
      ['Excel XLOOKUP / VLOOKUP Match', 'In Excel formula modeling, why include exact-match mode (0 or FALSE) inside VLOOKUP / XLOOKUP?', ['Prevents returning an approximate wrong row when lookup IDs are missing or unsorted', 'Converts numeric amounts into text strings', 'Deletes duplicate worksheet tabs', 'Forces Excel to connect to Python locally'], 'Exact match avoids silent mismatches on non-sequential business identifiers.'],
      ['Functional vs Non-Functional Reqs', 'Which statement captures a Non-Functional Requirement rather than a Functional feature?', ['"Dashboard export queries must complete in under 2 seconds at 500 concurrent users"', '"Users can filter transactions by invoice status"', '"Analysts can download CSV summaries"', '"Admins can add a new product SKU"'], 'Latency, throughput, and uptime define non-functional system quality thresholds.'],
      ['Process Bottleneck Mapping', 'On a cross-team swimlane process map, how do you identify the primary turnaround delay?', ['Pinpoint handoff steps showing highest queue wait time and frequent rework loops back to upstream teams', 'Count the number of blue rectangles used in the slide', 'Remove swimlane owner names completely', 'Merge every step into a single box'], 'Swimlanes expose cross-department handoff waits and rework loops driving SLA slips.'],
      ['North Star vs Vanity Metric', 'Which metric represents actionable product value rather than a shallow vanity counter?', ['Weekly Active Users completing a core workflow (e.g., solved challenge or sent invoice) vs cumulative all-time signups', 'Total cumulative landing page hits since 2020', 'Social media followers with zero product logins', 'Raw lines of backend code written'], 'Actionable metrics measure recurring delivered user value rather than monotonically rising totals.'],
    ],
    intermediate: [
      ['SQL Cohort Retention Matrix', 'When building a monthly D30 retention table in SQL, why divide retained users by the original month-0 cohort size?', ['Prevents denominator shrinkage so each tenure month compares cleanly against the initial cohort baseline', 'Cohort rows delete NULL user IDs automatically', 'Excel formulas forbid division by zero otherwise', 'It doubles apparent retention every quarter'], 'Anchoring percentages on M0 cohort headcount creates valid apple-to-apple retention curves.'],
      ['Excel SUMIFS Multi-Criteria', 'Which Excel formula cleanly sums revenue strictly for "Enterprise" tier in region "APAC"?', ['=SUMIFS(D2:D500, B2:B500, "Enterprise", C2:C500, "APAC")', '=COUNT(D2:D500)', '=VLOOKUP("Enterprise", B2:D500, 1)', '=AVERAGE(B2:B500)'], 'SUMIFS applies AND logic across multiple range/criteria pairs cleanly.'],
      ['A/B Guardrail Metrics', 'An aggressive checkout banner boosts click-through by 8% (p=0.01) while refund/support tickets jump 40%. What should the analyst recommend?', ['Reject or redesign: guardrail metrics exposed hidden customer frustration eroding net long-term value', 'Ship immediately because primary CTR p-value passed', 'Delete refund logs from the warehouse', 'Run the exact banner only on weekends'], 'Guardrail metrics protect customer trust and margin against short-sighted local optimizations.'],
      ['Python Pandas Outlier Check', 'During revenue KPI audit in Python, one enterprise whale order exceeds median by 500x. What reporting safeguard helps stakeholders?', ['Report both median/trimmed mean alongside total mean and annotate the top whale outlier segment separately', 'Delete the real enterprise customer record quietly', 'Average percentages across unequal country sizes blindly', 'Hide axis labels on executive slides'], 'Segmenting extreme whales keeps average benchmarks realistic without erasing real revenue.'],
      ['BRD Acceptance Criteria', 'What turns an ambiguous stakeholder goal ("Make onboarding faster") into testable analyst acceptance criteria?', ['"Reduce median onboarding completion steps from 6 to 3 and raise Step-1-to-Dashboard completion from 42% to 60%"', '"Make onboarding visually prettier using purple cards"', '"Ask developers to optimize whatever looks slow"', '"Remove user name validation completely"'], 'Quantified before/after metrics align engineering, design, and analytics around one verifiable target.'],
    ],
    advanced: [
      ['Metric Tree Root-Cause Triage', 'Weekly Subscription Revenue fell 9% WoW. Using a KPI driver tree (Visitors * Signup% * Trial->Paid% * ARPU), how do you isolate root cause?', ['Slice each multiplicative node WoW by channel, device, and geo in SQL to pinpoint which branch shifted first', 'Rewrite the company pricing PDF immediately', 'Recompute 5-year moving averages blindly', 'Skip segmentation and blame seasonality without checking logs'], 'Driver-tree decomposition isolates exact funnel, mix, or pricing shifts cleanly.'],
      ['Experiment Contamination & Peeking', 'Why does stopping an A/B test early the first morning p < 0.05 appears inflate false ship rates dramatically?', ['Repeated peeking inflates Type I error well above 5% unless sequential alpha-spending adjustments are applied', 'Databases lock rows permanently during peeks', 'Python rounds small p-values to 1.0 automatically', 'Traffic always drops on Tuesday afternoons'], 'Honoring pre-calculated sample sizes or sequential bounds preserves true false-positive control.'],
      ['Sensitivity & Break-Even Excel Models', 'When evaluating a proposed 10% subscription discount, what financial metric determines whether volume lift covers margin loss?', ['Contribution margin break-even lift: % volume gain required so (New Price - Variable Cost) * New Vol >= Old Gross Profit', 'Raw gross clicks divided by font size', 'Total email opens regardless of cancellations', 'Counting only free-tier users'], 'Unit contribution break-even modeling distinguishes profitable growth from margin-destroying promos.'],
      ['Zero-Based Process Redesign', 'Rather than automating a slow legacy 9-approval manual SOP step-for-step, what should a Business Analyst audit first?', ['Eliminate redundant handoffs and unnecessary approvals before automating the streamlined core flow', 'Convert every slow email chain into 9 separate PDF forms', 'Add 3 extra manual sign-offs for safety', 'Skip interviewing operations staff handling tickets'], 'Automating broken processes merely speeds up waste; simplifying flow first unlocks real leverage.'],
      ['Proxy vs Causal Metric Risk', 'How does Goodhart’s Law apply when an analyst ties support team bonuses purely to "Ticket Closed Count"?', ['Agents optimize closing volume (splitting issues or rushing incomplete replies), inflating repeats while real customer satisfaction drops', 'Customer satisfaction always hits 100% automatically', 'SQL queries run twice as fast', 'Ticket counts become impossible to query'], 'Single-target incentives without quality counter-metrics (CSAT/reopen rate) invite metric gaming.'],
    ],
  },

  'technical-product-manager': {
    skills: ['Product Roadmapping', 'User Stories', 'Prioritization Frameworks', 'Go-To-Market Strategy'],
    beginner: [
      ['User Story Format', 'What standard structure keeps agile User Stories focused on customer value rather than premature UI instructions?', ['"As a [persona], I want [capability], so that [measurable outcome]" paired with Given/When/Then acceptance criteria', '"Build a blue SQL button on line 42"', '"Copy competitor layout without analytics"', '"Deploy database tables before scoping"'], 'Outcome-focused stories align teams around user intent while leaving implementation craft flexible.'],
      ['RICE Prioritization Inputs', 'In the RICE scoring framework, what four dimensions rank competing product roadmap initiatives?', ['Reach, Impact, Confidence divided by Effort', 'Revenue minus CSS lines', 'Random Intuition, Color, Aesthetics, Speed', 'Requests multiplied by Database Size'], 'RICE compares expected breadth & lift adjusted by confidence per unit of team effort.'],
      ['JSON / REST Contract Basics', 'When reviewing an API integration spec, why inspect example JSON request/response payloads and HTTP error codes?', ['Clarifies required inputs, edge-case validation errors, and exact data fields available to UI states', 'JSON compiles HTML pages automatically', 'REST endpoints replace user research interviews', 'Status codes dictate brand typography'], 'Checking payload contracts prevents costly frontend-backend mismatches mid-sprint.'],
      ['SQL Product Adoption Metric', 'An APM wants to know how many distinct users tried the new Resume Studio at least once this week. Which SQL aggregate gives the answer?', ['COUNT(DISTINCT user_id) filtered to event = \'resume_studio_opened\' in the last 7 days', 'SUM(user_id)', 'SELECT COUNT(*) FROM careers', 'MAX(email)'], 'Distinct active actors over a defined window measure true feature adoption.'],
      ['MVP Scope Discipline', 'What defines a strong Minimum Viable Product (MVP) launch?', ['Smallest coherent end-to-end solution that tests the core user value hypothesis cleanly', 'A half-broken screen missing error handling and saving zero data', 'Waiting 18 months to build every requested nice-to-have before talking to one user', 'Launching marketing ads with zero product'], 'An MVP maximizes validated learning while delivering a reliable core experience.'],
    ],
    intermediate: [
      ['PRD Edge Cases & Failure States', 'Beyond happy-path screenshots, what critical sections distinguish a crisp engineering-ready PRD?', ['Validation rules, empty/error states, non-functional latency targets, permissions, and instrumentation events', 'Only color palette swatches and team photos', 'Raw compiled C++ binaries', 'Unscoped 10-page essays without metrics'], 'Specifying edge states and telemetry upfront slashes mid-sprint engineering blockers.'],
      ['MoSCoW vs Cost of Delay', 'When an enterprise contract blocks on an upcoming deadline while minor UI polish competes for sprint slots, how should an APM decide?', ['Quantify Cost of Delay & strategic impact alongside engineering effort rather than treating every request equal', 'Say yes to both in the same sprint without increasing capacity', 'Pick whichever ticket appears highest alphabetically', 'Defer all bugs indefinitely'], 'Evaluating cost of delay balances urgent business value against sustainable sprint capacity.'],
      ['REST API Backward Compatibility', 'Engineering plans to drop an old field from an existing v1 API response used by mobile clients. What PM safeguard avoids breaking older app versions?', ['Version or deprecate gracefully (additive fields first, usage telemetry check, clear sunset window) before removing old keys', 'Remove the field unannounced on Friday evening', 'Force every user to uninstall and reinstall immediately', 'Disable HTTP GET responses globally'], 'Additive migrations and deprecation windows protect live client compatibility cleanly.'],
      ['GTM Launch Staged Rollout', 'Why ship a major new scoring engine behind a feature flag to 10% beta users before 100% general availability?', ['Validates real accuracy, latency, and telemetry safely on a controlled slice with instant one-click rollback', 'Feature flags turn SQL tables into HTML spreadsheets', 'Prevents marketing teams from writing release notes', 'Eliminates unit tests cleanly'], 'Progressive rollouts de-risk major launches while enabling real production feedback.'],
      ['Feature vs Tech Debt Negotiation', 'How should an APM frame allocating 20% sprint capacity toward fixing flaky CI/DB bottlenecks with leadership?', ['Connect tech debt paydown directly to faster future feature velocity, lower incident outages, and retention SLA protection', 'Hide tech debt tickets under fake marketing titles', 'Demand zero new user features for two years', 'Ignore engineering warnings until checkout goes down'], 'Framing reliability and velocity investments in business outcomes wins durable alignment.'],
    ],
    advanced: [
      ['Diagnosing Metric Trade-Offs', 'Launching an AI autocomplete feature lifts task completion speed +25%, yet overall user retention stays flat after 30 days. Why?', ['Either downstream workflow bottlenecks remain untouched, or autocomplete solves a non-core friction that fails to deepen habitual value', 'SQL JOINs lost 30 days of historical rows', 'Retention only responds to dark-mode buttons', 'Higher speed proves the feature should be deleted immediately'], 'Isolating local speed gains from true retention drivers keeps roadmaps focused on durable value.'],
      ['API Product Pricing & Quotas', 'When designing tiers for a developer B2B API platform, why align pricing metrics with customer value moments (e.g., active processed workflows) alongside burst rate limits?', ['Aligns revenue expansion naturally as customer ROI grows while shielding backend clusters against runaway bursts', 'Charging per byte of HTML comment encourages shorter variable names', 'Unbounded free tiers guarantee instant profitability', 'Disabling rate limits improves p99 uptime'], 'Value-aligned metering + fair rate guards scale B2B revenue sustainably alongside platform health.'],
      ['Two-Sided Marketplace Liquidity', 'On a student-employer hiring platform, early candidates churn due to empty job feeds while recruiters churn without screened talent. How should an APM sequence GTM?', ['Constrict initial geography/role niche tightly (e.g., 2 high-demand tracks) to achieve dense liquidity before expanding categories', 'Launch 200 unrelated industries on day one with 1 job each', 'Hide job descriptions behind 8 verification forms', 'Disable employer notifications completely'], 'Dense liquidity within a focused initial niche solves marketplace cold-start friction cleanly.'],
      ['Post-Launch Telemetry Audits', 'Two weeks after launching a split-screen CV enhancer, 70% start uploading but only 12% reach "ATS Verified". What immediate diagnostic SQL query guides iteration?', ['Funnel step drop-off analysis tracking error codes, file sizes rejected, enhancement click rate, and latency per stage', 'Total cumulative landing page views from last quarter', 'Server CPU temperature over 30 days', 'Count of CSS classes inside the navbar'], 'Step-level behavioral instrumentation pinpoints exact friction forcing exits mid-workflow.'],
      ['Build vs Buy vs Partner Strategy', 'When deciding whether to build a custom PDF parsing engine vs adopting a battle-tested library/API, what APM lens anchors the decision?', ['Differentiated core IP value and long-term maintenance TCO vs commodity capability speed-to-market', 'Whether developers feel bored this week', 'Always building every utility from scratch regardless of deadline', 'Buying every third-party widget even for core secret sauce'], 'Build core differentiators; leverage proven ecosystem tools for non-differentiating commodities.'],
    ],
  },

  'growth-operations-associate': {
    skills: ['Lifecycle Funnels', 'CRM Automation', 'SOP Optimization', 'Unit Economics'],
    beginner: [
      ['Lifecycle Funnel Stages', 'In SaaS growth operations, what sequence accurately reflects the AARRR Pirate Funnel?', ['Acquisition -> Activation -> Retention -> Referral -> Revenue', 'Revenue -> Deletion -> Refund -> Bounce -> Auth', 'Design -> SQL -> Git -> CSS -> Docker', 'Acquisition -> Latency -> Bandwidth -> Cache'], 'AARRR organizes growth execution cleanly across user lifecycle progression.'],
      ['Activation Aha Moment', 'What distinguishes an "Activated" user from a mere raw signup?', ['User experienced the core product value moment early (e.g., completed first practice pass or ATS scan)', 'User typed an email and immediately closed the tab', 'User clicked Terms of Service once', 'Account exists in CRM for 90 days idle'], 'Activation correlates strongly with long-term habit retention and conversion.'],
      ['SQL CRM Lead Segmentation', 'Which SQL query cleanly retrieves high-intent leads who signed up over 3 days ago without booking an onboarding call?', ['SELECT * FROM leads WHERE booked_call = FALSE AND created_at < NOW() - INTERVAL \'3 days\'', 'DELETE FROM leads WHERE booked_call = FALSE', 'SELECT COUNT(booked_call) FROM leads', 'UPDATE leads SET booked_call = TRUE'], 'Targeted SQL segments power timely automated CRM nudges without spamming active users.'],
      ['Google Apps Script Automation', 'How can Google Apps Script automate operational workflows across Google Sheets, Forms, and webhooks?', ['JavaScript-based cloud triggers respond automatically to form submits or timed schedules to call CRM APIs and send alerts', 'Apps Script converts CSS grids into C++ binaries', 'Sheets triggers require physical desktop restarts hourly', 'Apps Script encrypts PostgreSQL indexes locally'], 'Serverless Apps Script triggers bridge spreadsheets seamlessly to CRM endpoints and team alerts.'],
      ['SOP Documentation Value', 'Why standardize repetitive operations (refunds, candidate onboarding, escalation) into crisp numbered SOPs?', ['Eliminates tribal guesswork, cuts error rates across new hires, and makes handoffs auditable', 'Prevents teams from automating tasks later', 'Increases manual turnaround delays intentionally', 'Replaces analytics tracking SQL completely'], 'Clear SOPs create repeatable baseline execution ready for tooling automation.'],
    ],
    intermediate: [
      ['CRM Data Hygiene Deduplication', 'When multiple web forms create duplicate company contacts in a CRM, what downstream failure occurs?', ['Two reps email the same prospect conflicting pitches, ruining trust and corrupting funnel attribution', 'Apps Script speeds up by 10x', 'Unit economics margins double automatically', 'SQL primary keys merge alphabetically'], 'Domain/email upsert matching prevents embarrassing duplicate outreach and broken reporting.'],
      ['Apps Script Webhook Error Guard', 'When sending CRM updates from a Google Apps Script UrlFetchApp.fetch loop, why use muteHttpExceptions: true and log failed status codes?', ['Prevents one 429/500 failure from aborting the entire batch while allowing targeted retries on skipped rows', 'Deletes sheet formulas automatically', 'Bypasses authentication requirements completely', 'Forces HTTP requests into HTML buttons'], 'Graceful error capture isolates batch failures cleanly inside Apps Script automations.'],
      ['CAC Payback Window Math', 'A user acquires for $80 CAC, subscribes at $25/mo with 80% gross margin ($20/mo gross profit). What is the CAC payback period?', ['4 months ($80 / $20 monthly gross profit)', '3.2 years', '1 month', '20 months'], 'Payback period divides CAC by monthly gross margin contribution ($80 / $20 = 4 months).'],
      ['Dormant Churn Reactivation Trigger', 'Instead of blasting generic weekly newsletters to churning cohorts, what automated lifecycle trigger drives higher reactivation?', ['Behavior-triggered personalized nudges tied to unfinished milestones (e.g., "Finish 1 challenge to unlock Ready to Apply jobs")', 'Emailing random uppercase warnings at 3 AM daily', 'Deleting inactive user profiles after 24 hours', 'Hiding unsubscribe links cleanly'], 'Contextual milestone reminders reconnect users directly to concrete unfinished value.'],
      ['Cycle-Time Bottleneck Audit', 'Operational SLA from application approval to onboarding dropped from 4 days to 6 hours after removing a manual spreadsheet export. What Ops lesson applies?', ['Eliminate redundant manual data re-entry handoffs via direct API/webhook syncs rather than adding extra coordinators', 'Hire 5 people solely to copy-paste CSV columns', 'Ask customers to email spreadsheets twice', 'Extend SLAs to 14 days permanently'], 'Automating repetitive data bridges removes delay and human transcription errors together.'],
    ],
    advanced: [
      ['LTV / Churn Sensitivity', 'Monthly churn improves from 5% to 2.5% while ARPU stays constant. How does steady-state Customer Lifetime (1/churn) change?', ['Doubles from 20 months to 40 months, doubling gross LTV and expanding sustainable acquisition headroom', 'Shrinks by half to 10 months', 'Unchanged because retention has no impact on LTV', 'Turns gross margin negative'], 'Small recurring retention wins compound dramatically into lifetime unit economics leverage.'],
      ['RevOps Idempotent Lead Routing', 'How do senior Growth Ops engineers prevent territory routing triggers from re-assigning an active prospect mid-deal when enrichment runs?', ['Lock ownership flags once stage advances past New/Assigned and guard webhook handlers with idempotency keys', 'Run round-robin overwrites hourly on every CRM row', 'Clear account owner fields before every API sync', 'Disable CRM audit logs completely'], 'State-aware routing locks protect live sales ownership while allowing background enrichment safely.'],
      ['Cohort Margin Expansion', 'Enterprise onboarding costs $400 per customer initially, dropping to $40 after self-serve guided templates launch. What financial metric improves most?', ['Gross margin and Net Dollar Retention payback speed across new mid-market cohorts', 'Server SQL bandwidth decreases by 1 byte', 'Font line-height increases on mobile', 'Ad click cost doubles cleanly'], 'Productized onboarding slashes variable implementation cost and accelerates payback.'],
      ['Lead Scoring Calibration', 'When building a SQL/CRM Product-Qualified Lead (PQL) score, how do you validate that scoring weights predict real paid conversion?', ['Backtest historical behavior weights against closed-won conversion rates and precision/recall rather than guessing arbitrary point values', 'Assign +100 points to anyone who opens a footer link', 'Ignore trial usage telemetry completely', 'Score leads solely by alphabetical company name'], 'Empirical conversion correlation ensures sales reps spend energy on highest-intent PQLs.'],
      ['Ops Automation Circuit Breakers', 'Before enabling an automated CRM email workflow targeting 50,000 contacts, what operational safety check prevents mass misfires?', ['Dry-run row count bounds check, staging canary test batch, and automatic halt threshold if bounce/error rates spike', 'Run immediately on all 50,000 rows without preview', 'Turn off reply-to monitoring completely', 'Hardcode personal sandbox credentials inside public sheets'], 'Dry-run counts and canary batches prevent irreversible mass-communication incidents.'],
    ],
  },

  'cybersecurity-architect': {
    skills: ['Network Protocols', 'Threat Detection', 'Vulnerability Assessment', 'Incident Response'],
    beginner: [
      ['TCP 3-Way Handshake', 'In network protocols, what exact packet sequence establishes a standard TCP connection?', ['SYN -> SYN-ACK -> ACK', 'GET -> POST -> 200 OK', 'DNS -> ARP -> ICMP', 'FIN -> RST -> PSH'], 'Client sends SYN, server replies SYN-ACK, client confirms ACK before data flows.'],
      ['CIA Triad Core', 'What three foundational pillars form the CIA information security triad?', ['Confidentiality, Integrity, Availability', 'Cookies, Indexes, APIs', 'Compute, Infrastructure, Automation', 'Encryption, Firewalls, Passwords'], 'Security architectures defend secrecy (Confidentiality), tamper resistance (Integrity), and uptime (Availability).'],
      ['Principle of Least Privilege', 'What does the Principle of Least Privilege require for user accounts, IAM roles, and services?', ['Grant only the minimum permissions strictly required to perform the authorized task, nothing extra', 'Give every developer permanent root admin keys to speed up testing', 'Disable authentication on internal databases', 'Share one global admin password via email'], 'Minimal privilege containment shrinks lateral movement if any identity is compromised.'],
      ['SQL Injection Root Cause', 'Under OWASP Top 10, why do string-concatenated SQL queries allow attackers to dump or alter database tables?', ['Untrusted user characters break out of quoted data context and alter executable SQL command syntax', 'Database engines read HTML colors into passwords', 'TCP ports cannot encrypt SQL keywords', 'SQL servers accept only uppercase inputs'], 'Concatenating raw input conflates user data with query commands; parameterized binding eliminates this.'],
      ['Bash / PowerShell Log Triage', 'In Linux SOC analysis, which command filters failed SSH authentication lines quickly out of /var/log/auth.log?', ['grep "Failed password" /var/log/auth.log', 'chmod 777 /var/log/auth.log', 'rm -rf /var/log/', 'ping -c 1 127.0.0.1'], 'Filtering auth logs for failure signatures surfaces brute-force and credential stuffing spikes fast.'],
    ],
    intermediate: [
      ['SQL SIEM Log Correlation', 'In a SOC event warehouse, how do you query IPs attempting more than 20 failed logins within a short window?', ['SELECT src_ip, COUNT(*) FROM auth_logs WHERE status = \'FAIL\' GROUP BY src_ip HAVING COUNT(*) > 20', 'SELECT * FROM auth_logs LIMIT 5', 'DELETE FROM auth_logs WHERE status = \'FAIL\'', 'SELECT DISTINCT status FROM auth_logs'], 'Grouping and HAVING threshold filters highlight anomalous brute-force source IPs fast.'],
      ['STRIDE Threat Modeling', 'Under Microsoft STRIDE threat modeling, what threat category covers an attacker modifying monetary transfer payloads in transit?', ['Tampering', 'Repudiation', 'Denial of Service', 'Information Disclosure'], 'Tampering refers to unauthorized modification of data in transit or at rest.'],
      ['PowerShell Process Suspicion', 'Why do SOC analysts closely monitor encoded PowerShell commands (-EncodedCommand / hidden windows) spawned by Office documents?', ['Attackers commonly obfuscate payload downloaders launched via malicious macro phishing attachments', 'All PDF readers require encoded PowerShell to render fonts', 'PowerShell compresses CSS grids automatically', 'Encoded commands disable Windows firewalls permanently'], 'Base64-encoded child PowerShell processes under productivity apps are a classic malware IOC.'],
      ['OWASP Broken Object Level Auth', 'A logged-in user changes ?invoice_id=102 to ?invoice_id=103 and reads another customer’s invoice. Which vulnerability occurred?', ['Broken Object Level Authorization (BOLA / IDOR) — missing server ownership check on the requested resource ID', 'Cross-Site Styling overflow', 'DNS Cache Poisoning', 'Weak CSS border contrast'], 'Server endpoints must verify authenticated user ownership/permissions per specific object ID.'],
      ['Python IOC Deduplication', 'When parsing thousands of firewall alert lines in Python, why collect suspect source IPs into a set before threat-intel API lookup?', ['Sets deduplicate repeated noisy alerts automatically in O(1) lookup time, cutting external API rate usage', 'Python lists forbid storing IP strings', 'Sets encrypt IP addresses with AES-256', 'Loops stop after 10 items on lists'], 'Deduplicating noisy indicator streams saves API quota and speeds SOC enrichment scripts.'],
    ],
    advanced: [
      ['Zero Trust Architecture', 'Why does modern Zero Trust Architecture abolish implicit trust for traffic simply originating inside a corporate VPN/LAN?', ['Assumes breach: every request must authenticate identity, device posture, and least-privilege context with mTLS encryption regardless of network location', 'Zero Trust bans TLS encryption inside offices', 'VPNs delete firewall logs automatically', 'Internal servers run with zero passwords safely'], 'Zero Trust verifies explicitly on every hop rather than trusting static network perimeters.'],
      ['SOC Incident Containment vs Eradication', 'Upon confirming an active compromised workstation beacon, why isolate the host via EDR network containment BEFORE blindly wiping or rebooting?', ['Preserves volatile memory and forensic indicators while immediately halting lateral movement and C2 exfiltration', 'Rebooting recovers deleted RAM keys cleanly', 'Wiping immediately speeds attacker persistence', 'Ignoring beacons lets SIEM thresholds expire'], 'Isolating hosts first stops ongoing damage without destroying forensic evidence needed for full eradication.'],
      ['TLS 1.3 & mTLS Service Security', 'What additional guarantee does Mutual TLS (mTLS) provide between backend microservices beyond standard server TLS?', ['Both client and server verify cryptographic X.509 certificates, stopping unauthorized spoofed callers inside the cluster', 'mTLS skips server certificate verification cleanly', 'Standard TLS forbids encrypting JSON payloads', 'mTLS lowers CPU usage to zero'], 'Two-way certificate verification prevents rogue workloads from impersonating trusted internal services.'],
      ['DNS Tunneling Detection in SIEM', 'What signal in DNS query logs often reveals covert DNS tunneling command-and-control exfiltration?', ['Abnormally long high-entropy subdomain labels (e.g., hex/base64 payloads) sent frequently to uncommon external TXT/A records', 'Standard short queries to cdn.jsdelivr.net once per hour', 'Localhost 127.0.0.1 loopback lookups', 'HTTP 301 browser redirects'], 'High subdomain entropy and bursty query volume to obscure domains expose covert DNS data channels.'],
      ['MITRE ATT&CK Threat Hunting', 'During threat hunting for Living-off-the-Land (LotL) attacks, why monitor signed admin utilities (certutil, curl, vssadmin) alongside unknown binaries?', ['Adversaries abuse legitimate built-in OS tools for discovery, payload fetch, and shadow-copy deletion to evade signature AV', 'Built-in tools cannot run on patched servers', 'Antivirus blocks all Python loops by default', 'LotL attacks only modify SVG icon metadata'], 'Behavioral detection on built-in admin binary abuse catches stealthy post-exploitation activity.'],
    ],
  },

  'qa-automation-tester': {
    skills: ['Test Case Design', 'API & End-to-End Automation', 'Bug Lifecycle', 'CI Test Integration'],
    beginner: [
      ['Boundary Value Analysis', 'An age field accepts integers 18 to 65 inclusive. Which test input set applies Boundary Value Analysis effectively?', ['17, 18, 65, 66 (plus invalid types/empty)', 'Only 25 and 40', 'Only 1000 and 5000', 'Random colors like "blue" only'], 'Defects cluster around off-by-one edges; testing just inside and outside bounds catches boundary bugs fast.'],
      ['HTTP Status Assertions', 'In automated Python/JS REST API tests, deleting a missing user ID should typically return which non-2xx status?', ['404 Not Found', '200 OK', '201 Created', '304 Not Modified'], 'Asserting accurate 4xx error responses catches broken error handling alongside happy paths.'],
      ['Reproducible Bug Report', 'Which detail is essential in a high-quality bug report so developers can verify and fix immediately?', ['Exact numbered repro steps, environment/browser, actual vs expected behavior, and payload/console logs', '"App broken lol fix ASAP"', 'Unlabelled cropped screenshot showing only whitespace', 'Guessing internal SQL password'], 'Deterministic repro steps plus logs eliminate endless back-and-forth triage.'],
      ['SQL Database Verification', 'Why verify database rows with SQL after a UI "Save Profile" test passes?', ['Confirms persistence succeeded cleanly in backend storage rather than only mutating temporary client state', 'SQL queries execute browser click events', 'UI assertions automatically encrypt columns', 'Tests fail unless SQL deletes saved profiles'], 'Checking backend persistence catches silent API drops hidden behind optimistic UI state.'],
      ['Severity vs Priority', 'A typo in the company copyright footer has low functional impact yet marketing wants it fixed pre-launch. How is it classified?', ['Low Severity, High Priority', 'Critical Severity, Zero Priority', 'Syntax Compiler Error', 'Database Deadlock'], 'Severity reflects technical system impact; priority reflects business urgency order.'],
    ],
    intermediate: [
      ['Eliminating Flaky UI Waits', 'Why replace brittle time.sleep(5) delays in Playwright/Selenium scripts with explicit web-first assertions (e.g., expect(locator).toBeVisible())?', ['Auto-retrying assertions resolve immediately when elements settle and retry cleanly under CI load without arbitrary slow sleeps', 'sleep(5) disconnects SQL pools permanently', 'Explicit waits bypass browser rendering', 'Locators run only on Java 8'], 'Condition-based auto-waiting cuts both CI test runtime and random timing flakes.'],
      ['Resilient DOM Locators', 'Which Playwright/Selenium locator strategy resists innocent CSS layout refactors best?', ['Semantic role/label or dedicated data-testid attributes (e.g., getByRole / data-testid)', 'Deep positional XPaths like /html/body/div[3]/div[2]/span[1]', 'Random generated CSS-in-JS hashed class names', 'Exact screen pixel coordinates (click 412, 209)'], 'Accessible roles and explicit test IDs stay intact across styling updates.'],
      ['Data-Driven Parametrized Tests', 'In pytest or JUnit, why parametrize 8 invalid email strings into one test function instead of copy-pasting 8 separate functions?', ['Reports each edge case clearly while keeping setup, assertions, and maintenance DRY in one place', 'Copy-pasting improves CI execution by 50%', 'Parametrized suites skip failing inputs automatically', 'Java forbids loops inside test suites'], 'Parametrization scales test coverage cleanly with zero duplicated boilerplate.'],
      ['Test Isolation & State Hygiene', 'Tests pass individually yet fail intermittently when run in parallel in CI. What root cause is most likely?', ['Shared mutable test account or database state causing race collisions between concurrent workers', 'Browsers run slower when using semantic HTML', 'Java compiles lowercase methods alphabetically', 'CI containers lack fonts'], 'Per-test isolated fixtures/users guarantee reliable parallel CI execution without cross-test pollution.'],
      ['API Schema Contract Testing', 'Why assert response JSON keys and data types (schema) in automated API tests alongside status == 200?', ['Catches silent breaking payload changes (e.g., renamed field or string instead of number) before UI crashes in prod', 'Status 200 guarantees JSON matches every client UI component', 'Schemas make Java execute without a JVM', 'API endpoints skip database queries'], 'Contract validation surfaces subtle serialization regressions immediately.'],
    ],
    advanced: [
      ['Test Pyramid Architecture', 'Why balance fast unit + API integration tests heavily below a concise suite of critical end-to-end browser journeys?', ['Maximizes rapid PR feedback and deterministic pinpointing while keeping expensive brittle full-browser runs focused on key user flows', 'UI-only testing catches unit math 10x faster', 'Unit tests automatically verify cross-browser CSS grids', 'Deleting integration tests speeds up deployments'], 'A balanced test pyramid delivers fast confidence without multi-hour flaky E2E bottlenecks.'],
      ['Sharded Parallel CI Quality Gates', 'When an E2E regression suite grows to 25 minutes on pull requests, how do QA engineers keep PR feedback under 5 minutes cleanly?', ['Shard specs across parallel CI containers, keep fast smoke checks blocking PRs, and run heavy cross-browser matrix nightly', 'Disable failing tests permanently on Fridays', 'Force developers to run suites manually on phones', 'Remove assertions inside login tests'], 'Parallel sharding + tiered smoke/nightly cadence balances rapid merge velocity with deep safety.'],
      ['Mocking Third-Party Payment Sandboxes', 'During automated checkout tests, how do you test declined cards, 503 timeouts, and retries deterministically?', ['Intercept/stub external gateway calls (e.g., Playwright page.route or WireMock) returning deterministic fault payloads', 'Charge real corporate credit cards in CI every commit', 'Skip error-path testing completely', 'Sleep 60 seconds hoping external sandboxes fail'], 'Controlled network fault injection validates resilience paths reproducibly in seconds.'],
      ['SQL Transaction Rollback Fixtures', 'How can backend integration tests assert real PostgreSQL behavior cleanly at high speed across hundreds of cases?', ['Execute each test inside an isolated transaction rolled back automatically in teardown (or ephemeral per-worker schema)', 'Drop and recreate entire cloud databases per test', 'Point CI runners directly at live production data', 'Avoid SQL assertions entirely'], 'Transactional rollback or isolated schemas give realistic DB semantics with minimal reset overhead.'],
      ['Flakiness Root-Cause Quarantine', 'A critical checkout E2E test passes 95% and flakes 5% in CI. What disciplined action restores trust in CI signals?', ['Capture trace/video/network artifacts on failure, fix async race condition cleanly, and avoid blind retry masking forever', 'Add retries: 10 so broken flows hide until customers hit them', 'Delete all assertions in checkout', 'Turn off CI checks on main'], 'Debugging failure traces fixes true race defects—often uncovering real user bugs too.'],
    ],
  },

  'iot-embedded-engineer': {
    skills: ['Microcontroller Interfacing', 'Sensor Protocols (I2C/SPI/UART)', 'Edge Telemetry', 'Embedded C / C++ Optimization'],
    beginner: [
      ['Bitwise Register Masking in C', 'In embedded C, which expression cleanly sets bit 3 of an 8-bit hardware control register reg without altering other bits?', ['reg |= (1U << 3);', 'reg = 3;', 'reg &= 0;', 'reg = reg + 3;'], 'Bitwise OR with shifted mask (1U << 3) turns on bit 3 while keeping all sibling register bits intact.'],
      ['I2C Pull-Up Resistors', 'Why do I2C SDA and SCL lines require pull-up resistors to VCC on microcontroller boards?', ['I2C drivers use open-drain outputs that only pull lines LOW, relying on resistors to pull lines back HIGH', 'Resistors convert analog audio into UART ASCII', 'Microcontrollers short-circuit without pull-downs on SPI', 'Pull-ups increase flash memory size'], 'Open-drain I2C buses share multiple devices safely without contention using external/internal pull-ups.'],
      ['UART Common Baud Rate', 'Two microcontrollers communicate over UART TX/RX yet receive garbled random bytes. What is the first check?', ['Confirm both devices share identical baud rate, data bits, parity, and common GND reference', 'Swap C++ structs into HTML CSS grids', 'Add pull-up resistors to VCC power pins', 'Increase RAM heap size to 4GB'], 'Asynchronous UART relies on matching clock timing rates and shared ground reference rather than an external clock wire.'],
      ['MicroPython Pin Read', 'In MicroPython on an ESP32/Pico, what purpose does machine.ADC serve compared to digital Pin.IN?', ['Samples continuous analog voltages (e.g., thermistor/potentiometer) into discrete digital counts', 'Compiles C++ pointers on the cloud', 'Controls SPI chip select strictly high/low', 'Deletes MQTT broker topics'], 'Analog-to-Digital Converters translate variable sensor voltages into integer telemetry readings.'],
      ['GPIO Debouncing', 'A mechanical push button triggers 5 interrupt counts on a single press. What hardware/firmware issue occurred?', ['Switch contact bounce: physical metal contacts chatter briefly before settling, needing timer/RC debounce', 'Flash memory overflowed integer limits', 'UART baud rate doubled silently', 'I2C address collided with Wi-Fi'], 'Debouncing filters millisecond mechanical chatter into one clean button transition.'],
    ],
    intermediate: [
      ['Volatile Keyword in C', 'Why declare a global flag shared between an Interrupt Service Routine (ISR) and main() in C as volatile?', ['Prevents compiler optimization from caching the variable in a CPU register, forcing fresh RAM reads on every check', 'Encrypts pointer values inside EEPROM', 'Forces C structs to allocate dynamically on heap', 'Automatically locks mutexes across RTOS cores'], 'volatile tells the compiler external hardware or interrupts can change that variable unexpectedly at any time.'],
      ['I2C vs SPI Selection', 'When wiring a high-speed TFT display requiring 20+ Mbps updates vs 4 slow environmental sensors, which bus fits each best?', ['SPI (full-duplex high speed) for the fast display; I2C (2 shared wires with addressing) for low-pin-count slow sensors', 'UART at 9600 baud for HD video', 'Analog ADC pins for digital displays', 'I2C for 50 Mbps streaming'], 'SPI sacrifices extra chip-select wires for raw duplex speed; I2C saves pins across addressed slow sensors.'],
      ['ISR Latency & Ring Buffers', 'Why should an Interrupt Service Routine (ISR) never execute blocking printf logs, malloc(), or slow network MQTT writes?', ['Long blocking ISRs starve higher-priority timing tasks, corrupt peripherals, or trigger watchdog resets', 'printf deletes all C++ classes cleanly', 'Ring buffers only store floating-point strings', 'ISRs run only once after power-on'], 'Push raw sensor bytes into a lock-free ring buffer inside the ISR and process safely inside the main/worker loop.'],
      ['Signed Bit-Shift Telemetry Parsing', 'A 16-bit signed temperature sensor arrives big-endian as highByte and lowByte. How do you reconstruct int16_t safely in C/C++?', ['(int16_t)(((uint16_t)highByte << 8) | lowByte)', 'highByte + lowByte', '(highByte >> 8) & lowByte', 'highByte * 100'], 'Shifting via unsigned width first avoids undefined signed overflow while combining MSB/LSB accurately.'],
      ['Edge MQTT QoS & Offline Buffering', 'Battery edge sensors intermittently lose Wi-Fi/LTE connectivity. How do you avoid losing critical readings without draining battery continuously?', ['Buffer timestamped packets locally in flash/ring queue and batch flush on reconnect with CRC integrity check', 'Spin Wi-Fi radios at 100% power every millisecond', 'Discard sensor packets whenever pings fail', 'Hardcode static sleep timers for 30 days'], 'Local store-and-forward queues protect telemetry continuity across spotty wireless links.'],
    ],
    advanced: [
      ['Static Allocation vs Heap Fragmentation', 'Why do mission-critical embedded C++ firmware guidelines (MISRA/safety-critical) avoid runtime malloc/new inside continuous loops?', ['Repeated variable-size heap allocations fragment scarce microcontroller RAM until long-running firmware fails unpredictably', 'Static arrays compile slower than Python', 'new/malloc only exist in JavaScript', 'Global buffers cannot store 32-bit integers'], 'Fixed static pools and ring buffers guarantee deterministic bounded RAM forever.'],
      ['DMA + Sleep Power Budgets', 'How does pairing Direct Memory Access (DMA) with MCU deep-sleep states slash battery IoT power consumption?', ['DMA streams peripheral ADC/SPI bursts straight into RAM while CPU cores sleep, waking only to process completed buffers', 'Polling tight while-loops keeps power lowest', 'Increasing clock frequencies to max 240MHz always saves energy', 'Disabling peripheral clocks deletes sensor values'], 'Offloading byte movement to DMA minimizes active CPU wake cycles cleanly.'],
      ['FreeRTOS Priority Inversion', 'In a real-time OS (FreeRTOS), a low-priority task holds a shared SPI mutex while a high-priority control task waits and medium tasks preempt. How is Priority Inversion fixed?', ['Use a mutex supporting Priority Inheritance so the low-priority holder temporarily runs at the waiting high-priority level until release', 'Disable all task priorities randomly', 'Poll SPI mutexes inside hardware ISRs', 'Remove mutexes and corrupt buffers'], 'Priority inheritance eliminates unbounded blocking delays on shared embedded peripherals.'],
      ['Atomic Critical Sections', 'Reading a multi-byte 32-bit tick counter modified in an ISR on an 8/16-bit MCU risks torn half-updated reads. What guarantees consistency?', ['Briefly guard the read inside an atomic critical section (disable/restore interrupts cleanly) or double-read verify', 'Convert integers to Markdown strings', 'Add 5-second sleep delays before reading', 'Compile with -O0 globally forever'], 'Interrupt-guarded critical sections ensure multi-instruction loads read one consistent snapshot.'],
      ['Secure OTA Firmware Bootloaders', 'What two hardware/cryptographic safeguards protect IoT fleets against bricking or malicious Over-The-Air (OTA) updates?', ['Cryptographic signature verification before flashing plus dual A/B bank rollback if health checks fail after reboot', 'Download plain HTTP binaries directly into active flash over old bootloader', 'Disable CRC checks to save 2ms', 'Expose unencrypted UART debug consoles in prod'], 'Signed dual-slot A/B bootloaders ensure only authentic firmware boots and broken updates revert safely.'],
    ],
  },

  'talent-acquisition-partner': {
    skills: ['Talent Sourcing & Boolean Search', 'Structured Interviewing', 'ATS & Pipeline Management', 'Offer Negotiation & Closing'],
    beginner: [
      ['Boolean AND/OR Operators', 'In LinkedIn or search engine sourcing, what does ("Backend" OR "API") AND Python NOT "Intern" return?', ['Profiles mentioning Backend or API alongside Python while excluding Intern roles', 'Only internship profiles missing Python', 'All profiles lacking both Python and API', 'Encrypted resumes hidden from recruiters'], 'Parenthesized OR groups with AND/NOT refine sourcing precision immediately.'],
      ['Structured Interview Rubric', 'Why evaluate every candidate using standardized behavioral rubrics rather than unstructured casual chats?', ['Reduces unconscious bias, aligns hiring managers on true role competencies, and predicts job success reliably', 'Unstructured chats always finish in 3 minutes', 'Rubrics hide compensation bands', 'ATS tools forbid interview notes'], 'Standardized scorecards improve hiring fairness and cross-interviewer calibration.'],
      ['ATS Funnel Stage Hygiene', 'Why keep candidate stages updated promptly inside an Applicant Tracking System (Greenhouse/Lever)?', ['Ensures timely candidate communication, accurate Time-to-Hire metrics, and prevents lost drop-offs', 'Deletes rejected emails automatically', 'Turns resumes into C++ code', 'Hides open job requisitions from managers'], 'Clean pipeline stages power responsive candidate experience and honest bottleneck reporting.'],
      ['Passive Outreach Personalization', 'Why mention a candidate’s specific shipped work or technical focus in an outreach note instead of generic "Exciting opportunity!" blasts?', ['Demonstrates genuine relevance and respect, lifting passive response rates markedly', 'Generic templates trigger spam blocks faster', 'Personalized notes disable ATS tracking', 'Recruiters forbid reading candidate bios'], 'Targeted context earns trust immediately among busy passive specialists.'],
      ['SLA Responsiveness', 'Why set a 48-hour feedback SLA with hiring managers after onsite loops?', ['Top candidates hold competing offers; sluggish scheduling causes avoidable offer declines', 'Waiting 4 weeks lowers interview scores', 'SLAs delete technical rounds cleanly', 'Managers prefer ignoring candidate notes'], 'Tight turnaround velocity separates high-closing talent teams in competitive markets.'],
    ],
    intermediate: [
      ['X-Ray Boolean Site Search', 'How does site:github.com "TypeScript" "Maintainer" help technical sourcers beyond standard job boards?', ['Indexes public open-source contributors directly via search engines without relying solely on paid InMail seats', 'Hacks private user passwords safely', 'Deletes GitHub repositories automatically', 'Converts HTML into SQL databases'], 'Site-scoped X-ray queries discover active builders in niche engineering communities.'],
      ['Behavioral STAR Probing', 'When a candidate answers "We launched the new payment service", what follow-up isolates individual ownership cleanly?', ['"What specific technical or alignment bottleneck did YOU personally diagnose and resolve in that launch?"', '"Did your team enjoy the office pizza afterwards?"', '"Please recite dictionary definitions of REST"', '"Wait—what is your current salary?"'], 'Probing individual actions and trade-offs separates personal mastery from team halo effects.'],
      ['Calibration Session Early', 'Why review 4–5 diverse sample profiles with the hiring manager BEFORE launching full sourcing outreach?', ['Aligns must-have vs nice-to-have calibration early, preventing weeks wasted sourcing mismatched profiles', 'Eliminates technical assessments entirely', 'Locks compensation lower automatically', 'Replaces job descriptions permanently'], 'Early profile calibration tightens search criteria and prevents mid-search resets.'],
      ['Pipeline Pass-Through Metrics', 'Only 10% of phone-screened candidates pass the hiring manager technical round (vs 65% benchmark). What does that funnel drop diagnose?', ['Misaligned screening criteria or unclear intake expectations between TA and the hiring manager', 'Compensation bands are too generous', 'Candidates forgot email etiquette', 'ATS software slowed down'], 'Low screen-to-onsite conversion points straight to intake calibration misalignment.'],
      ['Handling Early Counteroffer Risk', 'When extending an offer to a high-priority finalist, how do seasoned recruiters surface counteroffer and start-date risks proactively?', ['Explore compensation motivations, growth goals, and current-employer pushback early during pre-close check-ins', 'Wait silently until signed acceptance expires', 'Avoid discussing base vs equity until offer night', 'Pressure candidates with 2-hour exploding deadlines'], 'Early transparent discovery lets recruiters address real objections collaboratively.'],
    ],
    advanced: [
      ['Capacity & Workforce Planning', 'Engineering needs 12 senior hires in Q3 while current onsite-to-offer yield is 25% and recruiter capacity handles 6 reqs. What must TA present leadership?', ['Quantified top-of-funnel volume, interviewer panel hour load, realistic timeline, and sourcing channel trade-offs', 'Promise all 12 offers by Friday blindly', 'Drop interview quality bars silently', 'Hide interviewer burnout metrics'], 'Capacity math aligns hiring commitments realistically with interviewer bandwidth and market yield.'],
      ['Mitigating Anchoring & Halo Bias', 'During debrief panels, why collect independent written feedback scorecards BEFORE verbal group discussion?', ['Prevents strong vocal personalities or early seniority from swaying peers (groupthink/anchoring bias)', 'Shortens ATS SQL queries', 'Forces every interviewer to give identical scores', 'Replaces legal compliance checks'], 'Blind written submission preserves independent signal quality across every interview focus area.'],
      ['Offer Acceptance Conversion Diagnostics', 'Offer acceptance dropped from 88% to 62% while onsite pass rates rose. What diagnostic audit targets the leak?', ['Survey declined finalists on base/equity competitiveness, role clarity, closing velocity, and competitor packages', 'Double cold outreach spam volume', 'Remove behavioral rounds entirely', 'Hide salary ranges until day 1'], 'Close-rate drops point to competitiveness, closing experience, or candidate expectation alignment gaps.'],
      ['Structured Diversity Funnel Equity', 'When reviewing stage pass-through across anonymized demographic cohorts, an automated keyword screen disproportionately filters career-returners. What fix aligns both rigor and equity?', ['Shift to structured work-sample/skills evaluations grounded in core role outcomes while auditing rubric criteria regularly', 'Delete skill evaluations completely', 'Rely strictly on prestigious university names', 'Hide all feedback notes'], 'Competency-grounded assessments expand qualified talent reach without lowering true performance standards.'],
      ['Executive Stakeholder Realignment', 'A hiring manager demands "unicorn" 10-year expertise in a 2-year-old framework at entry-level pay. How does a strategic TA Partner reset expectations?', ['Bring live market supply data, active compensation benchmarks, and adjacency trade-offs to reshape an attainable role profile', 'Search silently for 6 months knowing zero candidates exist', 'Agree verbally while lowering job level quietly', 'Cancel the team budget without discussion'], 'Empirical labor-market intelligence turns tense wish-lists into pragmatic hiring partnerships.'],
    ],
  },
};

// Reuse high-signal domain pools cleanly for roles already in universal-bank.ts
// so all 17 primary + 3 legacy roles have explicit 3-tier Beginner/Intermediate/Advanced coverage.
const ALIAS_SPECS: Record<string, string> = {};

function buildCompactPool(): AssessmentQuestion[] {
  const result: AssessmentQuestion[] = [];

  for (const [slug, tiers] of Object.entries(TIER_ROLE_CATALOG)) {
    result.push(...generateRoleTierQuestions(slug, 'BEGINNER', tiers.BEGINNER));
    result.push(...generateRoleTierQuestions(slug, 'INTERMEDIATE', tiers.INTERMEDIATE));
    result.push(...generateRoleTierQuestions(slug, 'ADVANCED', tiers.ADVANCED));
  }

  for (const [slug, spec] of Object.entries(DOMAIN_TIER_SPECS)) {
    const mapTuples = (
      tuples: Array<[string, string, [string, string, string, string], string]>,
      tier: TierKey
    ): CompactTierItem[] =>
      tuples.map(([topic, prompt, options, explanation], i) => ({
        skill: spec.skills[i % spec.skills.length],
        topic,
        prompt,
        options,
        correctIdx: 0,
        explanation,
      }));

    result.push(
      ...generateRoleTierQuestions(
        slug,
        'BEGINNER',
        mapTuples(spec.beginner, 'BEGINNER').map((item, idx) => {
          const shift = (idx + 1) % 4;
          const rotated: [string, string, string, string] = [
            item.options[(4 - shift) % 4],
            item.options[(5 - shift) % 4],
            item.options[(6 - shift) % 4],
            item.options[(7 - shift) % 4],
          ];
          return { ...item, options: rotated, correctIdx: shift as 0 | 1 | 2 | 3 };
        })
      )
    );
    result.push(
      ...generateRoleTierQuestions(
        slug,
        'INTERMEDIATE',
        mapTuples(spec.intermediate, 'INTERMEDIATE').map((item, idx) => {
          const shift = (idx + 2) % 4;
          const rotated: [string, string, string, string] = [
            item.options[(4 - shift) % 4],
            item.options[(5 - shift) % 4],
            item.options[(6 - shift) % 4],
            item.options[(7 - shift) % 4],
          ];
          return { ...item, options: rotated, correctIdx: shift as 0 | 1 | 2 | 3 };
        })
      )
    );
    result.push(
      ...generateRoleTierQuestions(
        slug,
        'ADVANCED',
        mapTuples(spec.advanced, 'ADVANCED').map((item, idx) => {
          const shift = (idx + 3) % 4;
          const rotated: [string, string, string, string] = [
            item.options[(4 - shift) % 4],
            item.options[(5 - shift) % 4],
            item.options[(6 - shift) % 4],
            item.options[(7 - shift) % 4],
          ];
          return { ...item, options: rotated, correctIdx: shift as 0 | 1 | 2 | 3 };
        })
      )
    );
  }

  for (const [aliasSlug, targetSlug] of Object.entries(ALIAS_SPECS)) {
    const targetItems = result.filter((q) => q.careerRoleSlug === targetSlug);
    targetItems.forEach((item, idx) => {
      result.push({
        ...item,
        id: `${aliasSlug}-alias-${idx + 1}`,
        careerRoleSlug: aliasSlug,
      });
    });
  }

  return result;
}

export const TIERED_ROLE_QUESTIONS: AssessmentQuestion[] = buildCompactPool();
