import {
  ChallengeLanguage,
  PracticeIOTestCase,
} from '../execution/multi-lang-evaluator';

export type ChallengeDifficultyBand = 'Very Easy' | 'Easy' | 'Medium' | 'Hard';

export interface ProgramizChallenge {
  id: string;
  title: string;
  language: ChallengeLanguage;
  fileName: string;
  difficulty: ChallengeDifficultyBand;
  xpReward: number;
  topic: string;
  targetSkill: string;
  roleSlugs: string[];
  problemStatement: string;
  examples: Array<{ input: string; output: string; explanation: string }>;
  hints: string[];
  traceSteps: string[];
  starterCode: string;
  testCases: PracticeIOTestCase[];
  // Internal verifier benchmark (never surfaced in UI editor)
  _verifySolution: string;
}

export const PROGRAMIZ_IO_CHALLENGES: ProgramizChallenge[] = [
  // 1. Python - AI / ML Z-Score Standardization
  {
    id: 'ch-py-ml-zscore',
    title: 'Min-Max Feature Normalization',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Very Easy',
    xpReward: 20,
    topic: 'Feature Scaling',
    targetSkill: 'Supervised / Unsupervised ML',
    roleSlugs: ['machine-learning-engineer', 'data-analyst', 'data-scientist'],
    problemStatement:
      'Read space-separated integers on one line and print their min-max normalized values formatted to 2 decimal places separated by single spaces. Formula: (x - min_val) / (max_val - min_val). If all values are equal, print 0.00 for each.',
    examples: [
      { input: '10 20 30', output: '0.00 0.50 1.00', explanation: 'min=10, max=30, range=20' },
      { input: '5 5 5', output: '0.00 0.00 0.00', explanation: 'Zero variance safely yields 0.00' },
    ],
    hints: [
      'Parse input using nums = [int(x) for x in input().split()].',
      'Guard division by zero when max(nums) == min(nums).',
    ],
    traceSteps: [
      '1. Read raw line from stdin and split whitespace into numeric tokens.',
      '2. Find lo = min(nums) and hi = max(nums); compute span = hi - lo.',
      '3. For each value x: scaled = 0.0 if span == 0 else (x - lo) / span.',
      '4. Format each value to 2 decimal places using f"{val:.2f}" and join by space.',
    ],
    starterCode: `nums = [int(x) for x in input().split()]
lo = min(nums)
hi = max(nums)
span = hi - lo
# TODO: Compute min-max normalized strings to 2 decimals and print
`,
    _verifySolution: `nums = [int(x) for x in input().split()]
lo = min(nums)
hi = max(nums)
span = hi - lo
out = [f"{0.0 if span == 0 else (x - lo) / span:.2f}" for x in nums]
print(" ".join(out))`,
    testCases: [
      { id: 't1', name: 'Sample Case 1', inputDisplay: '10 20 30', stdin: '10 20 30', expectedOutput: '0.00 0.50 1.00', isHidden: false },
      { id: 't2', name: 'Sample Case 2 (Uniform)', inputDisplay: '5 5 5', stdin: '5 5 5', expectedOutput: '0.00 0.00 0.00', isHidden: false },
      { id: 't3', name: 'Negative Values', inputDisplay: '-10 0 10 30', stdin: '-10 0 10 30', expectedOutput: '0.00 0.25 0.50 1.00', isHidden: true },
      { id: 't4', name: 'Reverse Ordered', inputDisplay: '100 50 0', stdin: '100 50 0', expectedOutput: '1.00 0.50 0.00', isHidden: true },
      { id: 't5', name: 'Single Element', inputDisplay: '42', stdin: '42', expectedOutput: '0.00', isHidden: true },
    ],
  },

  // 2. Python - ML F1 Score Metric
  {
    id: 'ch-py-ml-f1',
    title: 'Binary Classifier F1 Score',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Model Evaluation',
    targetSkill: 'Model Evaluation',
    roleSlugs: ['machine-learning-engineer', 'data-scientist'],
    problemStatement:
      'Read three integers TP FP FN separated by spaces. Compute Precision = TP / (TP + FP), Recall = TP / (TP + FN), and F1 = 2 * P * R / (P + R). Print F1 rounded to 4 decimal places (or 0.0000 if undefined).',
    examples: [
      { input: '40 10 10', output: '0.8000', explanation: 'P=0.80, R=0.80 -> F1=0.8000' },
      { input: '0 5 5', output: '0.0000', explanation: 'Zero true positives yields 0.0000' },
    ],
    hints: [
      'Unpack tp, fp, fn = [int(x) for x in input().split()].',
      'Check if tp == 0 first to return 0.0000 cleanly.',
    ],
    traceSteps: [
      '1. Parse TP, FP, FN integers.',
      '2. Compute precision = tp / (tp + fp) if (tp + fp) > 0 else 0.',
      '3. Compute recall = tp / (tp + fn) if (tp + fn) > 0 else 0.',
      '4. Compute F1 = (2 * precision * recall) / (precision + recall) and print f"{f1:.4f}".',
    ],
    starterCode: `tp, fp, fn = [int(x) for x in input().split()]
# TODO: Compute F1 score to 4 decimal places
`,
    _verifySolution: `tp, fp, fn = [int(x) for x in input().split()]
if tp == 0:
    print("0.0000")
else:
    p = tp / (tp + fp)
    r = tp / (tp + fn)
    f1 = (2 * p * r) / (p + r)
    print(f"{f1:.4f}")`,
    testCases: [
      { id: 't1', name: 'Balanced Confusion Matrix', inputDisplay: '40 10 10', stdin: '40 10 10', expectedOutput: '0.8000', isHidden: false },
      { id: 't2', name: 'Zero True Positives', inputDisplay: '0 5 5', stdin: '0 5 5', expectedOutput: '0.0000', isHidden: false },
      { id: 't3', name: 'Perfect Classifier', inputDisplay: '50 0 0', stdin: '50 0 0', expectedOutput: '1.0000', isHidden: true },
      { id: 't4', name: 'High Recall Low Precision', inputDisplay: '18 12 2', stdin: '18 12 2', expectedOutput: '0.7200', isHidden: true },
      { id: 't5', name: 'Sparse Positive Class', inputDisplay: '2 8 10', stdin: '2 8 10', expectedOutput: '0.1818', isHidden: true },
    ],
  },

  // 3. Python - Data Cleaning Null Imputation
  {
    id: 'ch-py-eda-clean',
    title: 'Missing Value Median Imputer',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Data Cleaning',
    targetSkill: 'Data Cleaning',
    roleSlugs: ['data-analyst', 'machine-learning-engineer', 'data-scientist'],
    problemStatement:
      'Read comma-separated numeric strings where "NA" indicates missing data. Compute the integer median of valid numbers (if even count, take floor of middle two average) and replace every "NA" with that median, printing space-separated integers.',
    examples: [
      { input: '10,NA,30,20', output: '10 20 30 20', explanation: 'Valid=[10,20,30], median=20' },
      { input: '4,8,NA,12,16', output: '4 8 10 12 16', explanation: 'Valid=[4,8,12,16], middle avg=(8+12)//2=10' },
    ],
    hints: [
      'Filter non-"NA" tokens into a sorted integer list first.',
      'Handle empty valid list edge case by defaulting fill value to 0.',
    ],
    traceSteps: [
      '1. Split comma tokens and trim whitespace.',
      '2. Extract sorted valid integer list.',
      '3. Compute median (odd: middle item; even: (a + b) // 2).',
      '4. Map each token: keep number or substitute median.',
    ],
    starterCode: `tokens = [t.strip() for t in input().split(',')]
# TODO: Replace "NA" entries with integer median of valid values
`,
    _verifySolution: `tokens = [t.strip() for t in input().split(',')]
valid = sorted([int(t) for t in tokens if t != "NA"])
if len(valid) == 0:
    med = 0
elif len(valid) % 2 == 1:
    med = valid[len(valid) // 2]
else:
    mid = len(valid) // 2
    med = (valid[mid - 1] + valid[mid]) // 2
res = [str(med) if t == "NA" else t for t in tokens]
print(" ".join(res))`,
    testCases: [
      { id: 't1', name: 'Odd Valid Count', inputDisplay: '10,NA,30,20', stdin: '10,NA,30,20', expectedOutput: '10 20 30 20', isHidden: false },
      { id: 't2', name: 'Even Valid Count', inputDisplay: '4,8,NA,12,16', stdin: '4,8,NA,12,16', expectedOutput: '4 8 10 12 16', isHidden: false },
      { id: 't3', name: 'Multiple NAs', inputDisplay: 'NA,100,NA,200,300', stdin: 'NA,100,NA,200,300', expectedOutput: '200 100 200 200 300', isHidden: true },
      { id: 't4', name: 'Negative Outliers', inputDisplay: '-5,NA,5,15', stdin: '-5,NA,5,15', expectedOutput: '-5 5 5 15', isHidden: true },
      { id: 't5', name: 'All NAs Fallback', inputDisplay: 'NA,NA', stdin: 'NA,NA', expectedOutput: '0 0', isHidden: true },
    ],
  },

  // 4. SQL - Data Analyst Readiness Cohort Query
  {
    id: 'ch-sql-bi-cohort',
    title: 'City Average Readiness Ranking',
    language: 'SQL',
    fileName: 'query.sql',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'SQL Aggregations',
    targetSkill: 'Statistical Modeling',
    roleSlugs: ['data-analyst', 'data-scientist', 'business-product-analyst'],
    problemStatement:
      'Query table `candidates` (columns: id, full_name, target_role, readiness_score, city). Return `city` and `AVG(readiness_score) AS avg_score` grouped by `city` and ordered by `avg_score DESC`.',
    examples: [
      { input: 'candidates (5 sample rows)', output: 'city=Coimbatore, avg_score=92 | ...', explanation: 'Groups scores cleanly per city highest first' },
      { input: 'candidates filtered', output: 'Exact city avg_score descending', explanation: 'Sorted descending by average readiness' },
    ],
    hints: [
      'Use SELECT city, AVG(readiness_score) AS avg_score FROM candidates.',
      'Add GROUP BY city ORDER BY avg_score DESC.',
    ],
    traceSteps: [
      '1. Scan rows in `candidates`.',
      '2. Partition rows by `city`.',
      '3. Compute AVG(readiness_score) aliased as `avg_score`.',
      '4. Sort descending by `avg_score`.',
    ],
    starterCode: `-- Write a SELECT query returning city and AVG(readiness_score) AS avg_score
SELECT city, AVG(readiness_score) AS avg_score
FROM candidates
`,
    _verifySolution: `SELECT city, AVG(readiness_score) AS avg_score FROM candidates GROUP BY city ORDER BY avg_score DESC`,
    testCases: [
      {
        id: 't1',
        name: 'Default Candidate Dataset',
        inputDisplay: 'candidates (5 rows)',
        stdin: '',
        expectedOutput: 'city=Coimbatore, avg_score=92 | city=Madurai, avg_score=88 | city=Chennai, avg_score=80 | city=Bengaluru, avg_score=79',
        isHidden: false,
      },
      {
        id: 't2',
        name: 'Two-City Comparison',
        inputDisplay: 'candidates (Chennai vs Pune)',
        stdin: '',
        expectedOutput: 'city=Pune, avg_score=90 | city=Chennai, avg_score=70',
        isHidden: false,
        sqlTables: {
          candidates: [
            { id: 1, full_name: 'A', target_role: 'Data Analyst', readiness_score: 70, city: 'Chennai' },
            { id: 2, full_name: 'B', target_role: 'Data Analyst', readiness_score: 90, city: 'Pune' },
          ],
        },
      },
      {
        id: 't3',
        name: 'Fractional Average Rounding',
        inputDisplay: 'candidates (Delhi 85, 86, 88)',
        stdin: '',
        expectedOutput: 'city=Delhi, avg_score=86.33 | city=Kochi, avg_score=80',
        isHidden: true,
        sqlTables: {
          candidates: [
            { id: 1, full_name: 'A', target_role: 'Analyst', readiness_score: 85, city: 'Delhi' },
            { id: 2, full_name: 'B', target_role: 'Analyst', readiness_score: 86, city: 'Delhi' },
            { id: 3, full_name: 'C', target_role: 'Analyst', readiness_score: 88, city: 'Delhi' },
            { id: 4, full_name: 'D', target_role: 'Analyst', readiness_score: 80, city: 'Kochi' },
          ],
        },
      },
      {
        id: 't4',
        name: 'Single City Only',
        inputDisplay: 'candidates (Mumbai only)',
        stdin: '',
        expectedOutput: 'city=Mumbai, avg_score=75',
        isHidden: true,
        sqlTables: {
          candidates: [{ id: 1, full_name: 'X', target_role: 'Analyst', readiness_score: 75, city: 'Mumbai' }],
        },
      },
      {
        id: 't5',
        name: 'Tie Score Cities',
        inputDisplay: 'candidates (Hyderabad 82 vs Jaipur 82)',
        stdin: '',
        expectedOutput: 'city=Hyderabad, avg_score=82 | city=Jaipur, avg_score=82',
        isHidden: true,
        sqlTables: {
          candidates: [
            { id: 1, full_name: 'A', target_role: 'BI', readiness_score: 82, city: 'Hyderabad' },
            { id: 2, full_name: 'B', target_role: 'BI', readiness_score: 82, city: 'Jaipur' },
          ],
        },
      },
    ],
  },

  // 5. Python - GenAI Sliding Window Document Chunker
  {
    id: 'ch-py-genai-chunker',
    title: 'RAG Sliding Word Chunker',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'RAG Pipelines',
    targetSkill: 'RAG Pipelines',
    roleSlugs: ['genai-automation-specialist', 'ai-agentic-ai-engineer'],
    problemStatement:
      'Line 1 gives integers `chunk_size overlap`. Line 2 gives space-separated words. Slice words into overlapping chunks stepping by `step = chunk_size - overlap`. Print each chunk joined with `-`, separated across chunks by ` | `. Stop once a chunk reaches the end.',
    examples: [
      { input: '3 1\na b c d e', output: 'a-b-c | c-d-e', explanation: 'Step=2: [0..3], [2..5] reaches end' },
      { input: '2 0\nrag is fast', output: 'rag-is | fast', explanation: 'Zero overlap steps cleanly by 2' },
    ],
    hints: [
      'step = max(1, size - overlap)',
      'Break as soon as i + size >= len(words) after appending that final window.',
    ],
    traceSteps: [
      '1. Read size and overlap integers, then read word list.',
      '2. Set step = size - overlap and index i = 0.',
      '3. Slice words[i : i + size], join with "-", append to chunks.',
      '4. Stop when i + size >= len(words); else i += step.',
    ],
    starterCode: `size, overlap = [int(x) for x in input().split()]
words = input().split()
# TODO: Produce overlapping word chunks joined by " | "
`,
    _verifySolution: `size, overlap = [int(x) for x in input().split()]
words = input().split()
step = max(1, size - overlap)
chunks = []
i = 0
while i < len(words):
    chunks.append("-".join(words[i:i + size]))
    if i + size >= len(words):
        break
    i = i + step
print(" | ".join(chunks))`,
    testCases: [
      { id: 't1', name: 'Standard Overlap Chunking', inputDisplay: '3 1 | a b c d e', stdin: '3 1\na b c d e', expectedOutput: 'a-b-c | c-d-e', isHidden: false },
      { id: 't2', name: 'Zero Overlap Tail', inputDisplay: '2 0 | rag is fast', stdin: '2 0\nrag is fast', expectedOutput: 'rag-is | fast', isHidden: false },
      { id: 't3', name: 'Short Input < Chunk Size', inputDisplay: '5 2 | hello world', stdin: '5 2\nhello world', expectedOutput: 'hello-world', isHidden: true },
      { id: 't4', name: 'Exact Step Boundary', inputDisplay: '4 2 | one two three four five six', stdin: '4 2\none two three four five six', expectedOutput: 'one-two-three-four | three-four-five-six', isHidden: true },
      { id: 't5', name: 'Overlap Size 2 Step 1', inputDisplay: '3 2 | w1 w2 w3 w4', stdin: '3 2\nw1 w2 w3 w4', expectedOutput: 'w1-w2-w3 | w2-w3-w4', isHidden: true },
    ],
  },

  // 6. HTML/CSS - Frontend Semantic Flexbox Layout
  {
    id: 'ch-html-fe-layout',
    title: 'Semantic Flexbox Header Bar',
    language: 'HTML/CSS',
    fileName: 'index.html',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Responsive UI',
    targetSkill: 'Responsive UI',
    roleSlugs: ['frontend-developer', 'full-stack-developer'],
    problemStatement:
      'Build an accessible HTML5 + CSS <header> bar containing a <nav aria-label="Main"> navigation bar and a styled Flexbox container (.nav-bar) using display: flex and justify-content: space-between, plus a primary <button type="button">Sign In</button>.',
    examples: [
      { input: 'DOM Check: header nav[aria-label]', output: 'Valid semantic <header> + <nav>', explanation: 'Includes semantic landmark tags' },
      { input: 'CSS Check: flex + space-between', output: 'Valid Flexbox alignment', explanation: 'Uses display: flex & justify-content: space-between' },
    ],
    hints: [
      'Wrap navigation links inside <header><nav aria-label="Main" class="nav-bar">...</nav></header>.',
      'Include <style>.nav-bar { display: flex; justify-content: space-between; align-items: center; }</style>.',
    ],
    traceSteps: [
      '1. Declare semantic <header> landmark wrapper.',
      '2. Add <nav aria-label="Main" class="nav-bar"> for navigation.',
      '3. Style .nav-bar with display: flex and justify-content: space-between.',
      '4. Include accessible <button type="button"> action element.',
    ],
    starterCode: `<style>
  /* TODO: Add .nav-bar with display: flex and justify-content: space-between */
</style>
<header>
  <!-- TODO: Add <nav aria-label="Main" class="nav-bar"> with brand and button -->
</header>`,
    _verifySolution: `<style>
  .nav-bar { display: flex; justify-content: space-between; align-items: center; }
</style>
<header>
  <nav aria-label="Main" class="nav-bar">
    <span>Learn2Hire</span>
    <button type="button">Sign In</button>
  </nav>
</header>`,
    testCases: [
      { id: 't1', name: 'Semantic <header> Landmark', inputDisplay: 'Selector: header nav', stdin: '', expectedOutput: 'Valid <header><nav> landmark', isHidden: false, domAssertion: { selector: 'header nav', description: 'Valid <header><nav> landmark' } },
      { id: 't2', name: 'Flexbox Layout Rules', inputDisplay: 'CSS: display: flex & space-between', stdin: '', expectedOutput: 'Flexbox alignment defined', isHidden: false, domAssertion: { cssPropertyRegex: 'display\\s*:\\s*flex[\\s\\S]*justify-content\\s*:\\s*space-between', description: 'Flexbox alignment defined' } },
      { id: 't3', name: 'ARIA Label on <nav>', inputDisplay: 'Attr: nav[aria-label]', stdin: '', expectedOutput: 'ARIA label present on nav', isHidden: true, domAssertion: { selector: 'nav', attr: 'aria-label', description: 'ARIA label present on nav' } },
      { id: 't4', name: 'Native <button type="button">', inputDisplay: 'Selector: button[type="button"]', stdin: '', expectedOutput: 'Interactive button present', isHidden: true, domAssertion: { selector: 'button[type="button"]', description: 'Interactive button present' } },
      { id: 't5', name: 'Nav Class Alignment', inputDisplay: 'Selector: .nav-bar', stdin: '', expectedOutput: 'Nav container class applied', isHidden: true, domAssertion: { selector: '.nav-bar', description: 'Nav container class applied' } },
    ],
  },

  // 7. JavaScript - Frontend Search Filter Deduplication
  {
    id: 'ch-js-fe-debounce',
    title: 'Case-Insensitive Skill Tag Deduplicator',
    language: 'JavaScript',
    fileName: 'index.js',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'State Management',
    targetSkill: 'State Management',
    roleSlugs: ['frontend-developer', 'full-stack-developer'],
    problemStatement:
      'Read one comma-separated line using readline(). Trim spaces, skip empty entries, deduplicate case-insensitively keeping the FIRST encountered casing cleanly, and console.log the unique tags joined by ", ". Print "NONE" if zero valid tags remain.',
    examples: [
      { input: 'React, react , TypeScript,  , CSS', output: 'React, TypeScript, CSS', explanation: 'Preserves first React casing and drops empty tokens' },
      { input: '  ,  ', output: 'NONE', explanation: 'Empty tags return NONE' },
    ],
    hints: [
      'Track seen lowercase keys inside a Set().',
      'Preserve the original trimmed token when unseen.',
    ],
    traceSteps: [
      '1. Read raw line via readline() and split by ",".',
      '2. Trim each tag; skip blank strings.',
      '3. Maintain seen = new Set() of tag.toLowerCase().',
      '4. Collect first occurrences and print out.length ? out.join(", ") : "NONE".',
    ],
    starterCode: `const raw = readline();
// TODO: Trim, deduplicate case-insensitively preserving first casing, log result
`,
    _verifySolution: `const raw = readline();
const seen = new Set();
const out = [];
for (const part of raw.split(',')) {
  const clean = part.trim();
  if (!clean) continue;
  const key = clean.toLowerCase();
  if (!seen.has(key)) {
    seen.add(key);
    out.push(clean);
  }
}
console.log(out.length ? out.join(', ') : 'NONE');`,
    testCases: [
      { id: 't1', name: 'Mixed Case + Empty Slots', inputDisplay: 'React, react , TypeScript,  , CSS', stdin: 'React, react , TypeScript,  , CSS', expectedOutput: 'React, TypeScript, CSS', isHidden: false },
      { id: 't2', name: 'All Empty Tokens', inputDisplay: '  ,  ', stdin: '  ,  ', expectedOutput: 'NONE', isHidden: false },
      { id: 't3', name: 'Upper vs Lower First Seen', inputDisplay: 'SQL, sql, Sql', stdin: 'SQL, sql, Sql', expectedOutput: 'SQL', isHidden: true },
      { id: 't4', name: 'Single Item With Spaces', inputDisplay: '  Next.js  ', stdin: '  Next.js  ', expectedOutput: 'Next.js', isHidden: true },
      { id: 't5', name: 'Preserves Original Order', inputDisplay: 'HTML, CSS, JS, css, html', stdin: 'HTML, CSS, JS, css, html', expectedOutput: 'HTML, CSS, JS', isHidden: true },
    ],
  },

  // 8. JavaScript - Full-Stack / Backend Sliding Rate Limiter
  {
    id: 'ch-js-fs-rate-limit',
    title: 'API Sliding Window Rate Limiter',
    language: 'JavaScript',
    fileName: 'index.js',
    difficulty: 'Medium',
    xpReward: 40,
    topic: 'REST APIs',
    targetSkill: 'REST APIs',
    roleSlugs: ['full-stack-developer', 'backend-developer'],
    problemStatement:
      'Line 1 gives `limit windowSec`. Line 2 gives sorted integer timestamps (in seconds) of incoming API requests. Allow a request only if strictly fewer than `limit` allowed timestamps occurred in `[t - windowSec + 1, t]`. Log `ALLOW` or `429` space-separated.',
    examples: [
      { input: '2 5\n1 2 4 7', output: 'ALLOW ALLOW 429 ALLOW', explanation: 'At t=4, prior window [0..4] has [1,2] (count=2>=limit) -> 429; at t=7, window [3..7] has [1,2 evicted]' },
      { input: '1 3\n1 2 3 4', output: 'ALLOW 429 429 ALLOW', explanation: 'Window [t-2..t] allows t=1 and t=4' },
    ],
    hints: [
      'Keep an array of accepted timestamps `kept`.',
      'Evict timestamps `< t - window + 1` before checking `kept.length < limit`.',
    ],
    traceSteps: [
      '1. Parse limit and window from line 1, timestamps from line 2.',
      '2. Maintain queue of accepted timestamps.',
      '3. For timestamp t, shift items < t - window + 1.',
      '4. If queue.length < limit, push t and append "ALLOW", else append "429".',
    ],
    starterCode: `const [limit, win] = readline().trim().split(/\\s+/).map(Number);
const times = readline().trim().split(/\\s+/).filter(Boolean).map(Number);
// TODO: Simulate sliding window rate limiter decisions
`,
    _verifySolution: `const [limit, win] = readline().trim().split(/\\s+/).map(Number);
const times = readline().trim().split(/\\s+/).filter(Boolean).map(Number);
const kept = [];
const res = [];
for (const t of times) {
  while (kept.length > 0 && kept[0] < t - win + 1) kept.shift();
  if (kept.length < limit) {
    kept.push(t);
    res.push('ALLOW');
  } else {
    res.push('429');
  }
}
console.log(res.join(' '));`,
    testCases: [
      { id: 't1', name: 'Window Limit 2 in 5s', inputDisplay: '2 5 | 1 2 4 7', stdin: '2 5\n1 2 4 7', expectedOutput: 'ALLOW ALLOW 429 ALLOW', isHidden: false },
      { id: 't2', name: 'Strict 1 Req Per 3s', inputDisplay: '1 3 | 1 2 3 4', stdin: '1 3\n1 2 3 4', expectedOutput: 'ALLOW 429 429 ALLOW', isHidden: false },
      { id: 't3', name: 'Duplicate Burst Same Second', inputDisplay: '3 10 | 5 5 5 5', stdin: '3 10\n5 5 5 5', expectedOutput: 'ALLOW ALLOW ALLOW 429', isHidden: true },
      { id: 't4', name: 'High Limit Never Blocks', inputDisplay: '5 2 | 1 1 2 2', stdin: '5 2\n1 1 2 2', expectedOutput: 'ALLOW ALLOW ALLOW ALLOW', isHidden: true },
      { id: 't5', name: 'Exact Eviction Edge', inputDisplay: '1 4 | 1 5 9', stdin: '1 4\n1 5 9', expectedOutput: 'ALLOW ALLOW ALLOW', isHidden: true },
    ],
  },

  // 9. SQL - Backend / Full-Stack High Readiness JOIN
  {
    id: 'ch-sql-be-top-customers',
    title: 'Join High-Match Interview Pipeline',
    language: 'SQL',
    fileName: 'query.sql',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'SQL Joins',
    targetSkill: 'Database Indexing',
    roleSlugs: ['backend-developer', 'full-stack-developer'],
    problemStatement:
      'Join `candidates` (id, full_name, readiness_score) with `applications` (candidate_id, company, match_score) ON candidates.id = applications.candidate_id. Select `candidates.full_name, applications.company, applications.match_score` WHERE `applications.match_score >= 85` ORDER BY `match_score DESC`.',
    examples: [
      { input: 'candidates + applications', output: 'Priya Sharma -> TCS Digital (94) ...', explanation: 'Matches scores >= 85 descending' },
      { input: 'Filtered custom rows', output: 'Joined matching pairs only', explanation: 'Excludes match_score < 85' },
    ],
    hints: [
      'Use INNER JOIN applications ON candidates.id = applications.candidate_id.',
      'Filter WHERE applications.match_score >= 85 ORDER BY match_score DESC.',
    ],
    traceSteps: [
      '1. Join candidates.id to applications.candidate_id.',
      '2. Filter rows where match_score >= 85.',
      '3. Project full_name, company, match_score.',
      '4. Order results descending by match_score.',
    ],
    starterCode: `SELECT candidates.full_name, applications.company, applications.match_score
FROM candidates
-- TODO: JOIN applications, filter match_score >= 85, sort DESC
`,
    _verifySolution: `SELECT candidates.full_name, applications.company, applications.match_score FROM candidates JOIN applications ON candidates.id = applications.candidate_id WHERE applications.match_score >= 85 ORDER BY match_score DESC`,
    testCases: [
      {
        id: 't1',
        name: 'Default Sandbox Join',
        inputDisplay: 'candidates JOIN applications',
        stdin: '',
        expectedOutput: 'full_name=Priya Sharma, company=TCS Digital, match_score=94 | full_name=Elena Rostova, company=Zoho Corp, match_score=91 | full_name=Priya Sharma, company=Chargebee, match_score=89',
        isHidden: false,
      },
      {
        id: 't2',
        name: 'Exact Threshold 85 Boundary',
        inputDisplay: 'Boundary match_score 85 vs 84',
        stdin: '',
        expectedOutput: 'full_name=Neha, company=Stripe, match_score=85',
        isHidden: false,
        sqlTables: {
          candidates: [{ id: 1, full_name: 'Neha', target_role: 'Backend', readiness_score: 80, city: 'Pune' }],
          applications: [
            { id: 1, candidate_id: 1, company: 'Stripe', status: 'APPLIED', match_score: 85 },
            { id: 2, candidate_id: 1, company: 'LegacyCo', status: 'APPLIED', match_score: 84 },
          ],
        },
      },
      {
        id: 't3',
        name: 'Empty Match Result',
        inputDisplay: 'All below 85',
        stdin: '',
        expectedOutput: '(0 rows)',
        isHidden: true,
        sqlTables: {
          candidates: [{ id: 1, full_name: 'Dev', target_role: 'BE', readiness_score: 60, city: 'Goa' }],
          applications: [{ id: 1, candidate_id: 1, company: 'Co', status: 'APPLIED', match_score: 70 }],
        },
      },
      {
        id: 't4',
        name: 'Multiple Applications Ordered DESC',
        inputDisplay: 'Single candidate 2 offers',
        stdin: '',
        expectedOutput: 'full_name=Sam, company=Beta, match_score=98 | full_name=Sam, company=Alpha, match_score=87',
        isHidden: true,
        sqlTables: {
          candidates: [{ id: 7, full_name: 'Sam', target_role: 'BE', readiness_score: 90, city: 'Delhi' }],
          applications: [
            { id: 10, candidate_id: 7, company: 'Alpha', status: 'OFFER', match_score: 87 },
            { id: 11, candidate_id: 7, company: 'Beta', status: 'OFFER', match_score: 98 },
          ],
        },
      },
      {
        id: 't5',
        name: 'Unmatched Foreign Keys Ignored',
        inputDisplay: 'Orphan application excluded',
        stdin: '',
        expectedOutput: 'full_name=Riya, company=Postman, match_score=92',
        isHidden: true,
        sqlTables: {
          candidates: [{ id: 2, full_name: 'Riya', target_role: 'BE', readiness_score: 88, city: 'Bengaluru' }],
          applications: [
            { id: 1, candidate_id: 2, company: 'Postman', status: 'INTERVIEW', match_score: 92 },
            { id: 2, candidate_id: 99, company: 'Ghost', status: 'APPLIED', match_score: 99 },
          ],
        },
      },
    ],
  },

  // 10. Java - Backend System Caching Simulation
  {
    id: 'ch-java-be-lru',
    title: 'Cache Hit Ratio Simulator',
    language: 'Java',
    fileName: 'Main.java',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'Caching',
    targetSkill: 'Caching',
    roleSlugs: ['backend-developer', 'qa-automation-tester'],
    problemStatement:
      'Read capacity `C`, request count `N`, followed by `N` integer keys representing reads to an FIFO bounded cache of size `C`. Track hits and evict the oldest key when full on miss. Print `hits` and `misses` separated by a space.',
    examples: [
      { input: '2 5\n1 2 1 3 1', output: '2 3', explanation: 'Hits at second 1 and last 1? Wait: cache[1,2]->hit 1->evict 1 insert 3 cache[2,3]->miss 1 => hits=1 misses=4' },
      { input: '3 4\n10 20 10 30', output: '1 3', explanation: '10 hits once, others load into cap 3' },
    ],
    hints: [
      'Use an array or queue of capacity C to check membership in order.',
      'Only shift/evict the oldest element on miss when size == C.',
    ],
    traceSteps: [
      '1. Read capacity cap and total N keys.',
      '2. Track active cache keys in FIFO insertion order.',
      '3. On hit increment hits; on miss increment misses, evict oldest if full, append key.',
      '4. Print hits + " " + misses.',
    ],
    starterCode: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int cap = sc.nextInt();
        int n = sc.nextInt();
        // TODO: Read n integer keys, simulate FIFO cache of size cap, print "hits misses"
    }
}`,
    _verifySolution: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int cap = sc.nextInt();
        int n = sc.nextInt();
        int[] cache = new int[cap];
        int size = 0;
        int hits = 0;
        int misses = 0;
        for (int i = 0; i < n; i++) {
            int key = sc.nextInt();
            boolean found = false;
            for (int j = 0; j < size; j++) {
                if (cache[j] == key) { found = true; break; }
            }
            if (found) {
                hits++;
            } else {
                misses++;
                if (cap > 0) {
                    if (size < cap) {
                        cache[size++] = key;
                    } else {
                        for (int k = 1; k < cap; k++) cache[k - 1] = cache[k];
                        cache[cap - 1] = key;
                    }
                }
            }
        }
        System.out.println(hits + " " + misses);
    }
}`,
    testCases: [
      { id: 't1', name: 'FIFO Eviction Flow', inputDisplay: 'cap=2, n=5 | 1 2 1 3 1', stdin: '2 5\n1 2 1 3 1', expectedOutput: '1 4', isHidden: false },
      { id: 't2', name: 'Fits Inside Capacity 3', inputDisplay: 'cap=3, n=4 | 10 20 10 30', stdin: '3 4\n10 20 10 30', expectedOutput: '1 3', isHidden: false },
      { id: 't3', name: 'All Same Key Hits', inputDisplay: 'cap=1, n=4 | 7 7 7 7', stdin: '1 4\n7 7 7 7', expectedOutput: '3 1', isHidden: true },
      { id: 't4', name: 'Capacity 1 Thrashing', inputDisplay: 'cap=1, n=4 | 1 2 1 2', stdin: '1 4\n1 2 1 2', expectedOutput: '0 4', isHidden: true },
      { id: 't5', name: 'Zero Requests', inputDisplay: 'cap=2, n=0', stdin: '2 0\n', expectedOutput: '0 0', isHidden: true },
    ],
  },

  // 11. Python - DevOps CI Exit Code & Log Parser
  {
    id: 'ch-py-devops-log-parse',
    title: 'CI Pipeline Error Counter',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'CI/CD Pipelines',
    targetSkill: 'CI/CD Pipelines',
    roleSlugs: ['devops-platform-engineer'],
    problemStatement:
      'Line 1 gives integer N log lines. Next N lines are build logs formatted as `STATUS:message`. Count lines starting with `ERROR:` and `WARN:`. Print `PASS` if error_count == 0, else `FAIL`, followed by ` errors=X warnings=Y`.',
    examples: [
      { input: '3\nINFO:built\nWARN:cache miss\nINFO:deployed', output: 'PASS errors=0 warnings=1', explanation: '0 errors passes build' },
      { input: '2\nINFO:test\nERROR:timeout', output: 'FAIL errors=1 warnings=0', explanation: '1 error fails CI gate' },
    ],
    hints: [
      'Loop range(n) reading line = input().strip().',
      'Check line.startswith("ERROR:") and line.startswith("WARN:").',
    ],
    traceSteps: [
      '1. Parse log line count n.',
      '2. Initialize err = 0, warn = 0.',
      '3. Scan n lines checking prefix match.',
      '4. Print PASS/FAIL summary string.',
    ],
    starterCode: `n = int(input())
# TODO: Count ERROR: and WARN: lines and print PASS/FAIL summary
`,
    _verifySolution: `n = int(input())
err = 0
warn = 0
for _ in range(n):
    line = input().strip()
    if line.startswith("ERROR:"):
        err = err + 1
    elif line.startswith("WARN:"):
        warn = warn + 1
verdict = "PASS" if err == 0 else "FAIL"
print(f"{verdict} errors={err} warnings={warn}")`,
    testCases: [
      { id: 't1', name: 'Zero Errors Warning Allowed', inputDisplay: '3 logs (1 WARN)', stdin: '3\nINFO:built\nWARN:cache miss\nINFO:deployed', expectedOutput: 'PASS errors=0 warnings=1', isHidden: false },
      { id: 't2', name: 'Failing Build Log', inputDisplay: '2 logs (1 ERROR)', stdin: '2\nINFO:test\nERROR:timeout', expectedOutput: 'FAIL errors=1 warnings=0', isHidden: false },
      { id: 't3', name: 'Substring Not Prefix Ignored', inputDisplay: '1 log (INFO:zero ERROR:)', stdin: '1\nINFO:no ERROR: inside', expectedOutput: 'PASS errors=0 warnings=0', isHidden: true },
      { id: 't4', name: 'Empty Log Stream', inputDisplay: '0 logs', stdin: '0', expectedOutput: 'PASS errors=0 warnings=0', isHidden: true },
      { id: 't5', name: 'Multiple Errors & Warnings', inputDisplay: '4 logs (2 ERR, 2 WARN)', stdin: '4\nERROR:lint\nWARN:dep\nERROR:unit\nWARN:cache', expectedOutput: 'FAIL errors=2 warnings=2', isHidden: true },
    ],
  },

  // 12. HTML/CSS - UI/UX Accessible Card Component
  {
    id: 'ch-html-ux-accessible-card',
    title: 'WCAG Accessible Profile Card',
    language: 'HTML/CSS',
    fileName: 'index.html',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Prototyping & Accessibility',
    targetSkill: 'Wireframing',
    roleSlugs: ['ui-ux-designer'],
    problemStatement:
      'Write semantic accessible HTML/CSS inside `<article class="card">` containing an `<img alt="Candidate portrait">` (non-empty alt), a `<h2>` title, a native `<button type="button">Connect</button>`, and CSS `.card { border-radius: 24px; }` styling.',
    examples: [
      { input: 'DOM Check: article.card img[alt]', output: 'Valid image alt description', explanation: 'Screen readers announce image context' },
      { input: 'CSS Check: border-radius: 24px', output: 'Card tokens matched', explanation: 'Inherits rounded-card design language' },
    ],
    hints: [
      'Add alt="Candidate portrait" to <img>.',
      'Style .card with border-radius: 24px and readable dark text color #1E293B.',
    ],
    traceSteps: [
      '1. Wrap card inside semantic <article class="card">.',
      '2. Add descriptive alt attribute on <img>.',
      '3. Add clear <h2> heading and <button type="button">.',
      '4. Style .card border-radius: 24px cleanly.',
    ],
    starterCode: `<style>
  /* TODO: Style .card with border-radius: 24px */
</style>
<article class="card">
  <!-- TODO: Add <img alt="...">, <h2>, and <button type="button"> -->
</article>`,
    _verifySolution: `<style>
  .card { border-radius: 24px; background: #ffffff; color: #1E293B; padding: 24px; }
</style>
<article class="card">
  <img src="avatar.png" alt="Candidate portrait" />
  <h2>Product Designer</h2>
  <button type="button">Connect</button>
</article>`,
    testCases: [
      { id: 't1', name: 'Semantic <article class="card">', inputDisplay: 'Selector: article.card h2', stdin: '', expectedOutput: 'Card heading structure valid', isHidden: false, domAssertion: { selector: 'article.card h2', description: 'Card heading structure valid' } },
      { id: 't2', name: 'Rounded 24px CSS Token', inputDisplay: 'CSS: border-radius: 24px', stdin: '', expectedOutput: 'Rounded token applied', isHidden: false, domAssertion: { cssPropertyRegex: 'border-radius\\s*:\\s*24px', description: 'Rounded token applied' } },
      { id: 't3', name: 'Image Non-Empty Alt', inputDisplay: 'Attr: img[alt]', stdin: '', expectedOutput: 'Accessible alt text present', isHidden: true, domAssertion: { selector: 'img', attr: 'alt', description: 'Accessible alt text present' } },
      { id: 't4', name: 'Semantic Action Button', inputDisplay: 'Selector: button[type="button"]', stdin: '', expectedOutput: 'Accessible button present', isHidden: true, domAssertion: { selector: 'button[type="button"]', description: 'Accessible button present' } },
      { id: 't5', name: 'High Contrast Text Hex', inputDisplay: 'CSS: #1E293B', stdin: '', expectedOutput: 'Charcoal text token preserved', isHidden: true, domAssertion: { cssPropertyRegex: '#1e293b', description: 'Charcoal text token preserved' } },
    ],
  },

  // 13. HTML/CSS - Graphic Brand / Creator SVG Hero Banner
  {
    id: 'ch-html-brand-svg-hero',
    title: 'Scalable SVG Brand Hero',
    language: 'HTML/CSS',
    fileName: 'index.html',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Design Systems',
    targetSkill: 'Design Systems',
    roleSlugs: ['graphic-brand-designer', 'content-creator-video-editor'],
    problemStatement:
      'Create a responsive brand showcase `<section class="hero">` containing an `<svg viewBox="0 0 120 120">` brand emblem with `<circle>`, a display `<h1>` headline, and CSS `max-width` container layout.',
    examples: [
      { input: 'DOM Check: svg[viewBox]', output: 'Vector SVG viewBox defined', explanation: 'Ensures crisp scaling across displays' },
      { input: 'DOM Check: section.hero h1', output: 'Hero display heading present', explanation: 'Clear focal typography hierarchy' },
    ],
    hints: [
      'Include viewBox="0 0 120 120" directly on <svg>.',
      'Include at least one <circle> shape inside the <svg>.',
    ],
    traceSteps: [
      '1. Wrap showcase in <section class="hero">.',
      '2. Author crisp <svg viewBox="0 0 120 120"><circle .../></svg>.',
      '3. Add bold <h1> brand headline.',
      '4. Constrain width cleanly with CSS max-width.',
    ],
    starterCode: `<style>
  .hero { max-width: 720px; margin: 0 auto; }
</style>
<section class="hero">
  <!-- TODO: Add crisp <svg viewBox="0 0 120 120"> with <circle> and <h1> headline -->
</section>`,
    _verifySolution: `<style>
  .hero { max-width: 720px; margin: 0 auto; }
</style>
<section class="hero">
  <svg viewBox="0 0 120 120" width="64" height="64"><circle cx="60" cy="60" r="48" fill="#4F46E5" /></svg>
  <h1>Brand Identity Studio</h1>
</section>`,
    testCases: [
      { id: 't1', name: 'SVG ViewBox Attribute', inputDisplay: 'Attr: svg[viewBox]', stdin: '', expectedOutput: 'Vector viewBox configured', isHidden: false, domAssertion: { selector: 'svg', attr: 'viewBox', description: 'Vector viewBox configured' } },
      { id: 't2', name: 'Hero Typography Headline', inputDisplay: 'Selector: section.hero h1', stdin: '', expectedOutput: 'Hero headline rendered', isHidden: false, domAssertion: { selector: 'section.hero h1', description: 'Hero headline rendered' } },
      { id: 't3', name: 'Vector Circle Primitive', inputDisplay: 'Selector: svg circle', stdin: '', expectedOutput: 'SVG shape element present', isHidden: true, domAssertion: { selector: 'svg circle', description: 'SVG shape element present' } },
      { id: 't4', name: 'Responsive Max-Width CSS', inputDisplay: 'CSS: max-width', stdin: '', expectedOutput: 'Container measure constrained', isHidden: true, domAssertion: { cssPropertyRegex: 'max-width\\s*:', description: 'Container measure constrained' } },
      { id: 't5', name: 'Semantic Section Wrapper', inputDisplay: 'Selector: section.hero', stdin: '', expectedOutput: 'Section container valid', isHidden: true, domAssertion: { selector: 'section.hero', description: 'Section container valid' } },
    ],
  },

  // 14. SQL - Digital Marketing Funnel Conversion Query
  {
    id: 'ch-sql-mkt-funnel',
    title: 'Active Pipeline Company Funnel Count',
    language: 'SQL',
    fileName: 'query.sql',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Analytics',
    targetSkill: 'Analytics',
    roleSlugs: ['digital-marketing-specialist', 'growth-operations-associate'],
    problemStatement:
      'Query table `applications` (columns: id, candidate_id, company, status, match_score). Select `status, COUNT(*) AS total` GROUP BY `status` ORDER BY `total DESC`.',
    examples: [
      { input: 'applications (5 sample rows)', output: 'status=INTERVIEW, total=2 | ...', explanation: 'Aggregates pipeline count per status' },
      { input: 'Custom rows', output: 'Exact grouped status counts descending', explanation: 'Highest stage volume listed first' },
    ],
    hints: [
      'Use SELECT status, COUNT(*) AS total FROM applications.',
      'Add GROUP BY status ORDER BY total DESC.',
    ],
    traceSteps: [
      '1. Scan rows from applications.',
      '2. Group rows by funnel status.',
      '3. Count rows per group as total.',
      '4. Order results descending by total.',
    ],
    starterCode: `SELECT status, COUNT(*) AS total
FROM applications
-- TODO: Group by status and sort descending
`,
    _verifySolution: `SELECT status, COUNT(*) AS total FROM applications GROUP BY status ORDER BY total DESC`,
    testCases: [
      {
        id: 't1',
        name: 'Default Applications Funnel',
        inputDisplay: 'applications (5 rows)',
        stdin: '',
        expectedOutput: 'status=INTERVIEW, total=2 | status=APPLIED, total=1 | status=OFFER, total=1 | status=SCREENING, total=1',
        isHidden: false,
      },
      {
        id: 't2',
        name: 'Heavy Top-of-Funnel Stage',
        inputDisplay: '3 APPLIED, 1 OFFER',
        stdin: '',
        expectedOutput: 'status=APPLIED, total=3 | status=OFFER, total=1',
        isHidden: false,
        sqlTables: {
          applications: [
            { id: 1, candidate_id: 1, company: 'A', status: 'APPLIED', match_score: 80 },
            { id: 2, candidate_id: 2, company: 'B', status: 'APPLIED', match_score: 82 },
            { id: 3, candidate_id: 3, company: 'C', status: 'APPLIED', match_score: 85 },
            { id: 4, candidate_id: 4, company: 'D', status: 'OFFER', match_score: 95 },
          ],
        },
      },
      {
        id: 't3',
        name: 'Single Stage Only',
        inputDisplay: '2 INTERVIEW rows',
        stdin: '',
        expectedOutput: 'status=INTERVIEW, total=2',
        isHidden: true,
        sqlTables: {
          applications: [
            { id: 1, candidate_id: 1, company: 'X', status: 'INTERVIEW', match_score: 90 },
            { id: 2, candidate_id: 2, company: 'Y', status: 'INTERVIEW', match_score: 88 },
          ],
        },
      },
      {
        id: 't4',
        name: 'All Offers',
        inputDisplay: '1 OFFER row',
        stdin: '',
        expectedOutput: 'status=OFFER, total=1',
        isHidden: true,
        sqlTables: {
          applications: [{ id: 9, candidate_id: 1, company: 'Z', status: 'OFFER', match_score: 99 }],
        },
      },
      {
        id: 't5',
        name: 'Equal 2 vs 2 Split',
        inputDisplay: '2 SCREENING, 2 INTERVIEW',
        stdin: '',
        expectedOutput: 'status=SCREENING, total=2 | status=INTERVIEW, total=2',
        isHidden: true,
        sqlTables: {
          applications: [
            { id: 1, candidate_id: 1, company: 'A', status: 'SCREENING', match_score: 75 },
            { id: 2, candidate_id: 2, company: 'B', status: 'SCREENING', match_score: 78 },
            { id: 3, candidate_id: 3, company: 'C', status: 'INTERVIEW', match_score: 85 },
            { id: 4, candidate_id: 4, company: 'D', status: 'INTERVIEW', match_score: 89 },
          ],
        },
      },
    ],
  },

  // 15. HTML/CSS - Digital Marketing SEO Metadata
  {
    id: 'ch-html-mkt-seo-meta',
    title: 'Technical SEO Meta & Canonical Head',
    language: 'HTML/CSS',
    fileName: 'index.html',
    difficulty: 'Very Easy',
    xpReward: 20,
    topic: 'SEO & Search Intent',
    targetSkill: 'SEO & Search Intent',
    roleSlugs: ['digital-marketing-specialist'],
    problemStatement:
      'Construct an SEO-ready `<head>` + `<main>` snippet containing `<title>`, `<meta name="description" content="...">`, `<link rel="canonical" href="https://learn2hire.app/careers">`, and one primary `<h1>` headline.',
    examples: [
      { input: 'DOM Check: meta[name="description"]', output: 'Description meta tag valid', explanation: 'Controls SERP snippet clarity' },
      { input: 'DOM Check: link[rel="canonical"]', output: 'Canonical tag prevents duplicates', explanation: 'Consolidates organic ranking signals' },
    ],
    hints: [
      'Include exact attribute rel="canonical" with href starting with https://.',
      'Ensure <meta name="description" content="..."> has non-empty copy.',
    ],
    traceSteps: [
      '1. Set descriptive <title>.',
      '2. Add <meta name="description" content="...">.',
      '3. Declare <link rel="canonical" href="https://...">.',
      '4. Include single <h1> matching primary search intent.',
    ],
    starterCode: `<head>
  <title>Career Tracks</title>
  <!-- TODO: Add meta description and link canonical -->
</head>
<main>
  <!-- TODO: Add primary <h1> -->
</main>`,
    _verifySolution: `<head>
  <title>Career Tracks & Diagnostics | Learn2Hire</title>
  <meta name="description" content="Explore 17 structured career blueprints, ATS resume checks, and interview prep." />
  <link rel="canonical" href="https://learn2hire.app/careers" />
</head>
<main>
  <h1>Explore Verified Career Roadmaps</h1>
</main>`,
    testCases: [
      { id: 't1', name: 'Meta Description Tag', inputDisplay: 'Attr: meta[name="description"]', stdin: '', expectedOutput: 'SEO meta description present', isHidden: false, domAssertion: { selector: 'meta[name="description"]', attr: 'content', description: 'SEO meta description present' } },
      { id: 't2', name: 'Canonical URL Link', inputDisplay: 'Attr: link[rel="canonical"]', stdin: '', expectedOutput: 'Canonical link href configured', isHidden: false, domAssertion: { selector: 'link[rel="canonical"]', attr: 'href', attrContains: 'https://', description: 'Canonical link href configured' } },
      { id: 't3', name: 'Single Primary <h1>', inputDisplay: 'Selector: main h1', stdin: '', expectedOutput: 'Primary H1 heading present', isHidden: true, domAssertion: { selector: 'main h1', description: 'Primary H1 heading present' } },
      { id: 't4', name: 'Non-Empty Document Title', inputDisplay: 'Selector: title', stdin: '', expectedOutput: 'Title tag present', isHidden: true, domAssertion: { selector: 'title', description: 'Title tag present' } },
      { id: 't5', name: 'Semantic Main Content', inputDisplay: 'Selector: main', stdin: '', expectedOutput: 'Main content landmark valid', isHidden: true, domAssertion: { selector: 'main', description: 'Main content landmark valid' } },
    ],
  },

  // 16. JavaScript - APM RICE Prioritization Sorter
  {
    id: 'ch-js-pm-rice-sort',
    title: 'RICE Backlog Prioritization Sorter',
    language: 'JavaScript',
    fileName: 'index.js',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Prioritization Frameworks',
    targetSkill: 'Prioritization Frameworks',
    roleSlugs: ['technical-product-manager', 'business-product-analyst'],
    problemStatement:
      'Line 1 gives integer N features. Next N lines are `name reach impact confidence effort`. Compute `RICE = (reach * impact * confidence) / effort` (rounded to 1 decimal). Sort features descending by RICE (ties alphabetically by name) and log `name:RICE` separated by ` | `.',
    examples: [
      { input: '2\nATS 100 3 0.8 2\nSearch 200 2 1.0 4', output: 'ATS:120.0 | Search:100.0', explanation: 'ATS=(100*3*0.8)/2=120.0 > Search=100.0' },
      { input: '1\nAuth 50 2 1 1', output: 'Auth:100.0', explanation: 'Single feature formatted to 1 decimal' },
    ],
    hints: [
      'Parse numeric fields via Number() and compute raw score before sorting.',
      'Use .toFixed(1) when formatting output strings.',
    ],
    traceSteps: [
      '1. Read N count.',
      '2. For each line calculate rice = (reach * impact * confidence) / effort.',
      '3. Sort descending by rice (break ties ascending by name).',
      '4. Format `${name}:${rice.toFixed(1)}` joined by " | ".',
    ],
    starterCode: `const n = Number(readline());
// TODO: Parse N feature rows, compute RICE, sort DESC, console.log "name:RICE | ..."
`,
    _verifySolution: `const n = Number(readline());
const items = [];
for (let i = 0; i < n; i++) {
  const [name, r, imp, c, e] = readline().trim().split(/\\s+/);
  const rice = (Number(r) * Number(imp) * Number(c)) / Number(e);
  items.push({ name, rice });
}
items.sort((a, b) => (b.rice !== a.rice ? b.rice - a.rice : a.name.localeCompare(b.name)));
console.log(items.map((x) => x.name + ':' + x.rice.toFixed(1)).join(' | '));`,
    testCases: [
      { id: 't1', name: 'Two Features Distinct RICE', inputDisplay: '2 rows: ATS vs Search', stdin: '2\nATS 100 3 0.8 2\nSearch 200 2 1.0 4', expectedOutput: 'ATS:120.0 | Search:100.0', isHidden: false },
      { id: 't2', name: 'Single Initiative', inputDisplay: '1 row: Auth', stdin: '1\nAuth 50 2 1 1', expectedOutput: 'Auth:100.0', isHidden: false },
      { id: 't3', name: 'Exact Score Tie Alphabetical Break', inputDisplay: '2 tied rows: Zeta vs Alpha', stdin: '2\nZeta 10 2 1 1\nAlpha 20 1 1 1', expectedOutput: 'Alpha:20.0 | Zeta:20.0', isHidden: true },
      { id: 't4', name: 'Three Features Ordered', inputDisplay: '3 backlog items', stdin: '3\nChat 40 2 0.5 2\nJobs 300 3 0.9 3\nDocs 50 1 0.8 1', expectedOutput: 'Jobs:270.0 | Docs:40.0 | Chat:20.0', isHidden: true },
      { id: 't5', name: 'Fractional Effort Division', inputDisplay: 'Effort 3 fractional', stdin: '1\nQuiz 100 2 0.5 3', expectedOutput: 'Quiz:33.3', isHidden: true },
    ],
  },

  // 17. SQL - Business Analyst High-Match Experiment Query
  {
    id: 'ch-sql-ba-abtest',
    title: 'Experiment Variant Conversion Summary',
    language: 'SQL',
    fileName: 'query.sql',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'A/B Testing',
    targetSkill: 'A/B Testing',
    roleSlugs: ['business-product-analyst', 'technical-product-manager'],
    problemStatement:
      'Query table `experiments` (columns: id, variant, converted, latency_ms). Return `variant, SUM(converted) AS conversions, AVG(latency_ms) AS avg_ms` GROUP BY `variant` ORDER BY `conversions DESC`.',
    examples: [
      { input: 'experiments A vs B', output: 'variant=B, conversions=3, avg_ms=42 | ...', explanation: 'Summarizes variant conversions and speed guardrail' },
      { input: 'Custom rows', output: 'Exact variant conversion sum and avg latency', explanation: 'Sorted descending by conversions' },
    ],
    hints: [
      'Use SUM(converted) AS conversions and AVG(latency_ms) AS avg_ms.',
      'Group by variant and order by conversions DESC.',
    ],
    traceSteps: [
      '1. Scan rows in `experiments`.',
      '2. Group by variant (A vs B).',
      '3. Compute SUM(converted) and AVG(latency_ms).',
      '4. Order descending by conversions.',
    ],
    starterCode: `SELECT variant, SUM(converted) AS conversions, AVG(latency_ms) AS avg_ms
FROM experiments
-- TODO: Group by variant and sort descending
`,
    _verifySolution: `SELECT variant, SUM(converted) AS conversions, AVG(latency_ms) AS avg_ms FROM experiments GROUP BY variant ORDER BY conversions DESC`,
    testCases: [
      {
        id: 't1',
        name: 'A vs B Sample Experiment',
        inputDisplay: 'experiments (4 rows)',
        stdin: '',
        expectedOutput: 'variant=B, conversions=2, avg_ms=45 | variant=A, conversions=1, avg_ms=40',
        isHidden: false,
        sqlTables: {
          experiments: [
            { id: 1, variant: 'A', converted: 1, latency_ms: 35 },
            { id: 2, variant: 'A', converted: 0, latency_ms: 45 },
            { id: 3, variant: 'B', converted: 1, latency_ms: 40 },
            { id: 4, variant: 'B', converted: 1, latency_ms: 50 },
          ],
        },
      },
      {
        id: 't2',
        name: 'Guardrail Latency Spike in B',
        inputDisplay: 'experiments (B slow)',
        stdin: '',
        expectedOutput: 'variant=B, conversions=1, avg_ms=300 | variant=A, conversions=0, avg_ms=25',
        isHidden: false,
        sqlTables: {
          experiments: [
            { id: 1, variant: 'A', converted: 0, latency_ms: 25 },
            { id: 2, variant: 'B', converted: 1, latency_ms: 300 },
          ],
        },
      },
      {
        id: 't3',
        name: 'Variant A Wins',
        inputDisplay: 'experiments A leads 2-0',
        stdin: '',
        expectedOutput: 'variant=A, conversions=2, avg_ms=30 | variant=B, conversions=0, avg_ms=32',
        isHidden: true,
        sqlTables: {
          experiments: [
            { id: 1, variant: 'A', converted: 1, latency_ms: 28 },
            { id: 2, variant: 'A', converted: 1, latency_ms: 32 },
            { id: 3, variant: 'B', converted: 0, latency_ms: 32 },
          ],
        },
      },
      {
        id: 't4',
        name: 'Zero Conversions Both',
        inputDisplay: 'Zero conversions',
        stdin: '',
        expectedOutput: 'variant=A, conversions=0, avg_ms=50 | variant=B, conversions=0, avg_ms=60',
        isHidden: true,
        sqlTables: {
          experiments: [
            { id: 1, variant: 'A', converted: 0, latency_ms: 50 },
            { id: 2, variant: 'B', converted: 0, latency_ms: 60 },
          ],
        },
      },
      {
        id: 't5',
        name: 'Single Variant Rollout',
        inputDisplay: 'Control A only',
        stdin: '',
        expectedOutput: 'variant=A, conversions=2, avg_ms=20',
        isHidden: true,
        sqlTables: {
          experiments: [
            { id: 1, variant: 'A', converted: 1, latency_ms: 15 },
            { id: 2, variant: 'A', converted: 1, latency_ms: 25 },
          ],
        },
      },
    ],
  },

  // 18. JavaScript - Growth & Ops CRM Email Deduplication
  {
    id: 'ch-js-ops-crm-dedupe',
    title: 'CRM Lead Email Normalizer & Dedupe',
    language: 'JavaScript',
    fileName: 'index.js',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'CRM Automation',
    targetSkill: 'CRM Automation',
    roleSlugs: ['growth-operations-associate', 'digital-marketing-specialist'],
    problemStatement:
      'Line 1 gives integer N lead strings formatted `Name<space>Email`. Trim and lowercase emails, deduplicate keeping first occurrence per unique normalized email (skip rows missing `@`), and log `Total=K | emails` comma-separated.',
    examples: [
      { input: '3\nAarav AARAV@Co.com\nBadLine nope\nAarav2 aarav@co.com', output: 'Total=1 | aarav@co.com', explanation: 'Normalized duplicate and malformed entry dropped' },
      { input: '2\nAna A@X.io\nBob B@Y.io', output: 'Total=2 | a@x.io, b@y.io', explanation: '2 valid unique emails kept in order' },
    ],
    hints: [
      'Normalize email via email.trim().toLowerCase().',
      'Skip entries lacking "@" before inserting into Set.',
    ],
    traceSteps: [
      '1. Read count N.',
      '2. Parse each line splitting name and email.',
      '3. Validate "@" presence and lowercase email.',
      '4. Dedupe preserving order and format `Total=N | list`.',
    ],
    starterCode: `const n = Number(readline());
// TODO: Normalize, validate '@', deduplicate CRM emails, log summary
`,
    _verifySolution: `const n = Number(readline());
const seen = new Set();
const out = [];
for (let i = 0; i < n; i++) {
  const parts = readline().trim().split(/\\s+/);
  const email = (parts[1] || '').trim().toLowerCase();
  if (!email.includes('@') || seen.has(email)) continue;
  seen.add(email);
  out.push(email);
}
console.log('Total=' + out.length + (out.length ? ' | ' + out.join(', ') : ''));`,
    testCases: [
      { id: 't1', name: 'Duplicate Case + Invalid Dropped', inputDisplay: '3 leads (1 dupe, 1 invalid)', stdin: '3\nAarav AARAV@Co.com\nBadLine nope\nAarav2 aarav@co.com', expectedOutput: 'Total=1 | aarav@co.com', isHidden: false },
      { id: 't2', name: 'Two Valid Distinct Leads', inputDisplay: '2 leads distinct', stdin: '2\nAna A@X.io\nBob B@Y.io', expectedOutput: 'Total=2 | a@x.io, b@y.io', isHidden: false },
      { id: 't3', name: 'Zero Valid Emails', inputDisplay: '1 malformed lead', stdin: '1\nNobody invalid_email', expectedOutput: 'Total=0', isHidden: true },
      { id: 't4', name: 'Preserves Arrival Order', inputDisplay: '3 ordered leads', stdin: '3\nZoe Z@co.in\nAmy A@co.in\nZoe2 z@co.in', expectedOutput: 'Total=2 | z@co.in, a@co.in', isHidden: true },
      { id: 't5', name: 'Zero Rows', inputDisplay: '0 leads', stdin: '0', expectedOutput: 'Total=0', isHidden: true },
    ],
  },

  // 19. Python - Cybersecurity Brute-Force IP Triage
  {
    id: 'ch-py-sec-brute-triage',
    title: 'SOC Auth Brute-Force Detector',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'Threat Detection',
    targetSkill: 'Threat Detection',
    roleSlugs: ['cybersecurity-architect'],
    problemStatement:
      'Line 1 gives `threshold N`. Next N lines give `ip status` (status is OK or FAIL). Count consecutive or total FAIL events per IP. Print all IPs with `fail_count >= threshold` sorted lexicographically, separated by spaces (or `CLEAN` if none).',
    examples: [
      { input: '3 5\n10.0.0.5 FAIL\n10.0.0.5 FAIL\n10.0.0.5 FAIL\n10.0.0.8 OK\n10.0.0.8 FAIL', output: '10.0.0.5', explanation: '10.0.0.5 reached 3 FAIL attempts' },
      { input: '2 2\n1.1.1.1 OK\n1.1.1.1 FAIL', output: 'CLEAN', explanation: 'No IP crossed threshold=2' },
    ],
    hints: [
      'Accumulate fail counts in a Python dictionary `counts = {}`.',
      'Sort matching IPs using sorted([...]).',
    ],
    traceSteps: [
      '1. Parse threshold and log count n.',
      '2. Increment counts[ip] whenever status == "FAIL".',
      '3. Filter ips where count >= threshold and sort.',
      '4. Join with space or output "CLEAN".',
    ],
    starterCode: `thresh, n = [int(x) for x in input().split()]
counts = {}
# TODO: Tally FAIL attempts per IP and print flagged IPs sorted or CLEAN
`,
    _verifySolution: `thresh, n = [int(x) for x in input().split()]
counts = {}
for _ in range(n):
    ip, status = input().split()
    if status == "FAIL":
        counts[ip] = counts.get(ip, 0) + 1
flagged = sorted([ip for ip, c in counts.items() if c >= thresh])
print(" ".join(flagged) if len(flagged) > 0 else "CLEAN")`,
    testCases: [
      { id: 't1', name: 'Flagged Single Attacker', inputDisplay: 'thresh=3, 5 logs', stdin: '3 5\n10.0.0.5 FAIL\n10.0.0.5 FAIL\n10.0.0.5 FAIL\n10.0.0.8 OK\n10.0.0.8 FAIL', expectedOutput: '10.0.0.5', isHidden: false },
      { id: 't2', name: 'Clean Below Threshold', inputDisplay: 'thresh=2, 2 logs', stdin: '2 2\n1.1.1.1 OK\n1.1.1.1 FAIL', expectedOutput: 'CLEAN', isHidden: false },
      { id: 't3', name: 'Multiple Flagged Sorted', inputDisplay: 'thresh=2, 2 flagged IPs', stdin: '2 4\n9.9.9.9 FAIL\n2.2.2.2 FAIL\n9.9.9.9 FAIL\n2.2.2.2 FAIL', expectedOutput: '2.2.2.2 9.9.9.9', isHidden: true },
      { id: 't4', name: 'OK Status Does Not Count', inputDisplay: 'thresh=2, 3 OK logs', stdin: '2 3\n5.5.5.5 OK\n5.5.5.5 OK\n5.5.5.5 FAIL', expectedOutput: 'CLEAN', isHidden: true },
      { id: 't5', name: 'Zero Events CLEAN', inputDisplay: 'thresh=1, 0 logs', stdin: '1 0', expectedOutput: 'CLEAN', isHidden: true },
    ],
  },

  // 20. SQL - Cybersecurity SIEM Log Threshold
  {
    id: 'ch-sql-sec-siem',
    title: 'SIEM Failed Auth Anomaly Query',
    language: 'SQL',
    fileName: 'query.sql',
    difficulty: 'Easy',
    xpReward: 25,
    topic: 'Vulnerability Assessment',
    targetSkill: 'Vulnerability Assessment',
    roleSlugs: ['cybersecurity-architect'],
    problemStatement:
      'Query table `auth_logs` (columns: id, src_ip, event_status). Select `src_ip, COUNT(*) AS fail_count` WHERE `event_status = \'FAIL\'` GROUP BY `src_ip` HAVING `COUNT(*) >= 3` ORDER BY `fail_count DESC`.',
    examples: [
      { input: 'auth_logs with brute-force IP', output: 'src_ip=185.12.4.9, fail_count=3', explanation: 'HAVING filters >= 3 failed events' },
      { input: 'Clean traffic', output: '(0 rows)', explanation: 'Returns 0 rows when no IP exceeds 2 fails' },
    ],
    hints: [
      'Filter event_status = \'FAIL\' in WHERE before GROUP BY src_ip.',
      'Use HAVING COUNT(*) >= 3 to catch repeat attackers.',
    ],
    traceSteps: [
      '1. Filter auth_logs strictly to FAIL events.',
      '2. Group attempts by src_ip.',
      '3. Apply HAVING COUNT(*) >= 3.',
      '4. Sort descending by fail_count.',
    ],
    starterCode: `SELECT src_ip, COUNT(*) AS fail_count
FROM auth_logs
-- TODO: Filter FAIL events, GROUP BY src_ip HAVING COUNT(*) >= 3
`,
    _verifySolution: `SELECT src_ip, COUNT(*) AS fail_count FROM auth_logs WHERE event_status = 'FAIL' GROUP BY src_ip HAVING COUNT(*) >= 3 ORDER BY fail_count DESC`,
    testCases: [
      {
        id: 't1',
        name: 'Single Flagged Attacker IP',
        inputDisplay: 'auth_logs (5 rows)',
        stdin: '',
        expectedOutput: 'src_ip=185.12.4.9, fail_count=3',
        isHidden: false,
        sqlTables: {
          auth_logs: [
            { id: 1, src_ip: '185.12.4.9', event_status: 'FAIL' },
            { id: 2, src_ip: '185.12.4.9', event_status: 'FAIL' },
            { id: 3, src_ip: '185.12.4.9', event_status: 'FAIL' },
            { id: 4, src_ip: '10.0.1.5', event_status: 'OK' },
            { id: 5, src_ip: '10.0.1.5', event_status: 'FAIL' },
          ],
        },
      },
      {
        id: 't2',
        name: 'All Below Threshold (Clean)',
        inputDisplay: 'auth_logs (max 2 fails)',
        stdin: '',
        expectedOutput: '(0 rows)',
        isHidden: false,
        sqlTables: {
          auth_logs: [
            { id: 1, src_ip: '10.0.0.1', event_status: 'FAIL' },
            { id: 2, src_ip: '10.0.0.1', event_status: 'FAIL' },
            { id: 3, src_ip: '10.0.0.2', event_status: 'OK' },
          ],
        },
      },
      {
        id: 't3',
        name: 'OK Log Volume Ignored',
        inputDisplay: '3 OK logs for same IP',
        stdin: '',
        expectedOutput: '(0 rows)',
        isHidden: true,
        sqlTables: {
          auth_logs: [
            { id: 1, src_ip: '172.16.0.4', event_status: 'OK' },
            { id: 2, src_ip: '172.16.0.4', event_status: 'OK' },
            { id: 3, src_ip: '172.16.0.4', event_status: 'OK' },
          ],
        },
      },
      {
        id: 't4',
        name: 'Two Attackers Ordered DESC',
        inputDisplay: '4 fails vs 3 fails',
        stdin: '',
        expectedOutput: 'src_ip=203.0.113.7, fail_count=4 | src_ip=198.51.100.2, fail_count=3',
        isHidden: true,
        sqlTables: {
          auth_logs: [
            { id: 1, src_ip: '198.51.100.2', event_status: 'FAIL' },
            { id: 2, src_ip: '198.51.100.2', event_status: 'FAIL' },
            { id: 3, src_ip: '198.51.100.2', event_status: 'FAIL' },
            { id: 4, src_ip: '203.0.113.7', event_status: 'FAIL' },
            { id: 5, src_ip: '203.0.113.7', event_status: 'FAIL' },
            { id: 6, src_ip: '203.0.113.7', event_status: 'FAIL' },
            { id: 7, src_ip: '203.0.113.7', event_status: 'FAIL' },
          ],
        },
      },
      {
        id: 't5',
        name: 'Exact Boundary 3',
        inputDisplay: '3 FAIL + 1 OK same IP',
        stdin: '',
        expectedOutput: 'src_ip=8.8.4.4, fail_count=3',
        isHidden: true,
        sqlTables: {
          auth_logs: [
            { id: 1, src_ip: '8.8.4.4', event_status: 'FAIL' },
            { id: 2, src_ip: '8.8.4.4', event_status: 'OK' },
            { id: 3, src_ip: '8.8.4.4', event_status: 'FAIL' },
            { id: 4, src_ip: '8.8.4.4', event_status: 'FAIL' },
          ],
        },
      },
    ],
  },

  // 21. Python - QA Boundary Value Validator
  {
    id: 'ch-py-qa-boundary',
    title: 'Age Form Boundary Validator',
    language: 'Python',
    fileName: 'main.py',
    difficulty: 'Very Easy',
    xpReward: 20,
    topic: 'Test Case Design',
    targetSkill: 'Test Case Design',
    roleSlugs: ['qa-automation-tester'],
    problemStatement:
      'Read `min_age max_age` on line 1 and space-separated test inputs on line 2. For each token, print `VALID` if it represents an integer inside `[min_age, max_age]` inclusive, else `INVALID`, joined by spaces.',
    examples: [
      { input: '18 65\n17 18 65 66', output: 'INVALID VALID VALID INVALID', explanation: 'Catches inclusive edges 18 and 65' },
      { input: '0 10\n-1 0 10', output: 'INVALID VALID VALID', explanation: 'Boundary at 0 inclusive' },
    ],
    hints: [
      'Check integer range lo <= val <= hi.',
      'Be careful when parsing negative numbers cleanly.',
    ],
    traceSteps: [
      '1. Parse lo and hi inclusive integer bounds.',
      '2. Parse space-separated test tokens.',
      '3. Evaluate lo <= n <= hi -> VALID else INVALID.',
      '4. Join all verdicts with spaces.',
    ],
    starterCode: `lo, hi = [int(x) for x in input().split()]
vals = [int(x) for x in input().split()]
# TODO: Print VALID/INVALID for each value checked against [lo, hi]
`,
    _verifySolution: `lo, hi = [int(x) for x in input().split()]
vals = [int(x) for x in input().split()]
res = ["VALID" if lo <= v and v <= hi else "INVALID" for v in vals]
print(" ".join(res))`,
    testCases: [
      { id: 't1', name: 'Standard Age Bounds [18..65]', inputDisplay: '18 65 | 17 18 65 66', stdin: '18 65\n17 18 65 66', expectedOutput: 'INVALID VALID VALID INVALID', isHidden: false },
      { id: 't2', name: 'Zero Lower Edge [0..10]', inputDisplay: '0 10 | -1 0 10', stdin: '0 10\n-1 0 10', expectedOutput: 'INVALID VALID VALID', isHidden: false },
      { id: 't3', name: 'Single Allowed Point', inputDisplay: '5 5 | 4 5 6', stdin: '5 5\n4 5 6', expectedOutput: 'INVALID VALID INVALID', isHidden: true },
      { id: 't4', name: 'Negative Range [-10..-1]', inputDisplay: '-10 -1 | -11 -10 -1 0', stdin: '-10 -1\n-11 -10 -1 0', expectedOutput: 'INVALID VALID VALID INVALID', isHidden: true },
      { id: 't5', name: 'Midpoints Valid', inputDisplay: '1 100 | 1 50 100', stdin: '1 100\n1 50 100', expectedOutput: 'VALID VALID VALID', isHidden: true },
    ],
  },

  // 22. C - IoT / Embedded Bitwise Register Flag Toggle
  {
    id: 'ch-c-iot-bitmask',
    title: 'Hardware Register Bitmask Controller',
    language: 'C',
    fileName: 'main.c',
    difficulty: 'Easy',
    xpReward: 30,
    topic: 'Microcontroller Interfacing',
    targetSkill: 'Microcontroller Interfacing',
    roleSlugs: ['iot-embedded-engineer'],
    problemStatement:
      'Read three integers `reg set_bit clear_bit`. Set bit `set_bit` in `reg` using bitwise OR `(reg | (1 << set_bit))`, then clear bit `clear_bit` using `reg & ~(1 << clear_bit)`. Print the resulting integer register value.',
    examples: [
      { input: '4 1 2', output: '2', explanation: '4 (0100) | (1<<1=0010) -> 0110 (6) & ~(1<<2=0100) -> 0010 (2)' },
      { input: '0 3 0', output: '8', explanation: 'Sets bit 3 cleanly -> 8' },
    ],
    hints: [
      'Use scanf("%d %d %d", &reg, &sbit, &cbit);',
      'Apply reg |= (1 << sbit); then reg &= ~(1 << cbit);',
    ],
    traceSteps: [
      '1. Read integer reg, set bit index sbit, clear bit index cbit.',
      '2. Apply reg = reg | (1 << sbit).',
      '3. Apply reg = reg & ~(1 << cbit).',
      '4. Print final integer register state with printf("%d", reg).',
    ],
    starterCode: `#include <stdio.h>

int main() {
    int reg, sbit, cbit;
    scanf("%d %d %d", &reg, &sbit, &cbit);
    // TODO: Set sbit and clear cbit in reg, then print reg
    return 0;
}`,
    _verifySolution: `#include <stdio.h>

int main() {
    int reg, sbit, cbit;
    scanf("%d %d %d", &reg, &sbit, &cbit);
    reg = reg | (1 << sbit);
    reg = reg & ~(1 << cbit);
    printf("%d", reg);
    return 0;
}`,
    testCases: [
      { id: 't1', name: 'Set Bit 1 & Clear Bit 2', inputDisplay: '4 1 2', stdin: '4 1 2', expectedOutput: '2', isHidden: false },
      { id: 't2', name: 'Set Bit 3 From Zero', inputDisplay: '0 3 0', stdin: '0 3 0', expectedOutput: '8', isHidden: false },
      { id: 't3', name: 'Set And Clear Same Bit', inputDisplay: '15 2 2', stdin: '15 2 2', expectedOutput: '11', isHidden: true },
      { id: 't4', name: 'Bit 0 Toggle Edge', inputDisplay: '1 3 0', stdin: '1 3 0', expectedOutput: '8', isHidden: true },
      { id: 't5', name: 'High Bit 7 Flag', inputDisplay: '0 7 3', stdin: '0 7 3', expectedOutput: '128', isHidden: true },
    ],
  },

  // 23. C++ - IoT Sensor Telemetry Moving Average
  {
    id: 'ch-cpp-iot-moving-avg',
    title: 'Sensor Stream Moving Average Filter',
    language: 'C++',
    fileName: 'main.cpp',
    difficulty: 'Medium',
    xpReward: 35,
    topic: 'Edge Telemetry',
    targetSkill: 'Edge Telemetry',
    roleSlugs: ['iot-embedded-engineer', 'machine-learning-engineer'],
    problemStatement:
      'Read window `W` and sample count `N`, followed by `N` integer sensor readings. Compute integer-floored moving average for every full window of size `W` (`sum / W` truncated toward zero for positives) and print separated by spaces.',
    examples: [
      { input: '3 5\n10 20 30 40 50', output: '20 30 40', explanation: 'Windows: (10+20+30)/3=20, (20+30+40)/3=30, (30+40+50)/3=40' },
      { input: '2 4\n5 10 15 20', output: '7 12 17', explanation: 'Integer division floor of 15/2=7, 25/2=12, 35/2=17' },
    ],
    hints: [
      'Maintain a running sum adding new element and subtracting arr[i - W].',
      'Use static integer division Math truncation (sum - (sum % W)) / W cleanly.',
    ],
    traceSteps: [
      '1. Read W and N, then N sensor samples.',
      '2. Accumulate running window sum up to index i.',
      '3. Once i >= W - 1, record Math.trunc(sum / W) and subtract outgoing sample.',
      '4. Output filtered readings separated by single spaces.',
    ],
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int w, n;
    cin >> w >> n;
    // TODO: Read n integers, compute moving averages of window w
    return 0;
}`,
    _verifySolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int w, n;
    cin >> w >> n;
    vector<int> arr(n);
    for (int i = 0; i < n; i++) cin >> arr[i];
    int sum = 0;
    bool first = true;
    for (int i = 0; i < n; i++) {
        sum = sum + arr[i];
        if (i >= w) sum = sum - arr[i - w];
        if (i >= w - 1) {
            if (!first) cout << " ";
            cout << ((sum - (sum % w)) / w);
            first = false;
        }
    }
    return 0;
}`,
    testCases: [
      { id: 't1', name: 'Window 3 Clean Integers', inputDisplay: 'w=3, n=5 | 10 20 30 40 50', stdin: '3 5\n10 20 30 40 50', expectedOutput: '20 30 40', isHidden: false },
      { id: 't2', name: 'Window 2 Truncation', inputDisplay: 'w=2, n=4 | 5 10 15 20', stdin: '2 4\n5 10 15 20', expectedOutput: '7 12 17', isHidden: false },
      { id: 't3', name: 'Window Equals N', inputDisplay: 'w=4, n=4 | 2 4 6 8', stdin: '4 4\n2 4 6 8', expectedOutput: '5', isHidden: true },
      { id: 't4', name: 'Window Size 1 Pass-Through', inputDisplay: 'w=1, n=3 | 9 4 11', stdin: '1 3\n9 4 11', expectedOutput: '9 4 11', isHidden: true },
      { id: 't5', name: 'Noisy Spike Smoothing', inputDisplay: 'w=3, n=5 | 20 20 80 20 20', stdin: '3 5\n20 20 80 20 20', expectedOutput: '40 40 40', isHidden: true },
    ],
  },
];

export function getProgramizChallengeById(id?: string | null): ProgramizChallenge | undefined {
  if (!id) return undefined;
  return PROGRAMIZ_IO_CHALLENGES.find((c) => c.id === id);
}

export function getProgramizChallengesForRole(roleSlug: string): ProgramizChallenge[] {
  const exact = PROGRAMIZ_IO_CHALLENGES.filter((c) => c.roleSlugs.includes(roleSlug));
  return exact.length > 0 ? exact : PROGRAMIZ_IO_CHALLENGES.slice(0, 4);
}
