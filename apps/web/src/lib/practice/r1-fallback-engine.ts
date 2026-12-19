import type { ChallengeLanguage } from '../execution/multi-lang-evaluator';
import { inspectCodeSafety } from '../execution/sandbox-service';

export interface R1TestCase {
  name: string;
  stdin: string;
  expected: string;
}

export interface R1ChallengeDefinition {
  challenge_id: string;
  role_slug: string;
  sequence_number: number;
  prerequisite_id: string | null;
  level_code: string;
  difficulty_label: string;
  title: string;
  skill_tested: string;
  badge_title: string;
  description: string;
  instructions: string;
  io_format: string;
  constraints: string;
  starter_code: Record<string, string>;
  supported_languages: string[];
  examples: Array<{ input: string; output: string }>;
  public_tests: R1TestCase[];
  hidden_tests: R1TestCase[];
  max_score: number;
  pass_threshold: number;
  remediation_topic: string;
}

export interface R1RolePathway {
  role_slug: string;
  role_title: string;
  description: string;
  display_order: number;
}

export const R1_ROLE_PATHWAYS: R1RolePathway[] = [
  {
    role_slug: 'python-developer',
    role_title: 'Python Developer',
    description:
      'Progressive Python fundamentals, control flow, string/list manipulation, and structured record processing.',
    display_order: 1,
  },
  {
    role_slug: 'data-analyst',
    role_title: 'Data Analyst',
    description:
      'Dataset inspection, counting, aggregations, filtering, missing values, median computation, and student performance analytics.',
    display_order: 2,
  },
  {
    role_slug: 'ai-ml-engineer',
    role_title: 'AI / ML Engineer',
    description:
      'Numerical array math, Euclidean distance, normalization, prediction error, accuracy, precision, recall, and F1 evaluation.',
    display_order: 3,
  },
];

function ch(
  challenge_id: string,
  role_slug: string,
  sequence_number: number,
  prerequisite_id: string | null,
  level_code: string,
  title: string,
  skill_tested: string,
  description: string,
  instructions: string,
  io_format: string,
  constraints: string,
  pyStarter: string,
  jsStarter: string,
  examples: Array<{ input: string; output: string }>,
  public_tests: R1TestCase[],
  hidden_tests: R1TestCase[],
  pass_threshold = 70,
  remediation_topic = 'Python Fundamentals'
): R1ChallengeDefinition {
  const rolePretty = role_slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const diffLabel = level_code
    .replace('LEVEL_', 'Level ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    challenge_id,
    role_slug,
    sequence_number,
    prerequisite_id,
    level_code,
    difficulty_label: diffLabel,
    title,
    skill_tested,
    badge_title: `${skill_tested} Verified (${rolePretty})`,
    description,
    instructions,
    io_format,
    constraints,
    starter_code: { python: pyStarter, javascript: jsStarter },
    supported_languages: ['python', 'javascript'],
    examples,
    public_tests,
    hidden_tests,
    max_score: 100,
    pass_threshold,
    remediation_topic,
  };
}

export const R1_CHALLENGES: R1ChallengeDefinition[] = [
  // ================= PATHWAY 1: PYTHON DEVELOPER =================
  ch(
    'py-01', 'python-developer', 1, null, 'LEVEL_1_BEGINNER',
    'Print Hello World', 'Python Output Basics',
    'Write a program that prints the exact greeting Hello, World! to standard output.',
    'Print Hello, World! with no extra leading or trailing whitespace.',
    'Input: None | Output: Hello, World!', 'Exact match required.',
    'print("Hello, World!")\n',
    "console.log('Hello, World!');\n",
    [{ input: '(none)', output: 'Hello, World!' }],
    [{ name: 'Greeting output', stdin: '', expected: 'Hello, World!' }],
    [{ name: 'Exact casing and punctuation', stdin: '', expected: 'Hello, World!' }],
    100, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'py-02', 'python-developer', 2, 'py-01', 'LEVEL_1_BEGINNER',
    'Add Two Numbers', 'Variables & Arithmetic',
    'Read two space-separated integers a and b from standard input and print their sum.',
    'Use input().split() and int() conversion in Python, then print a + b.',
    'Input: a b | Output: integer sum', '-10^6 <= a, b <= 10^6',
    'a, b = map(int, input().split())\n# Print sum below\n',
    "const [a, b] = readline().trim().split(/\\s+/).map(Number);\nconsole.log(a + b);\n",
    [{ input: '3 5', output: '8' }, { input: '-4 10', output: '6' }],
    [{ name: 'Positive integers', stdin: '3 5\n', expected: '8' }],
    [{ name: 'Negative & zero', stdin: '-12 5\n', expected: '-7' }],
    70, 'Python Fundamentals'
  ),
  ch(
    'py-03', 'python-developer', 3, 'py-02', 'LEVEL_2_BASIC',
    'Check Even or Odd', 'Conditional Statements',
    'Given a single integer n on standard input, print EVEN if n is divisible by 2, otherwise print ODD.',
    'Parse integer n and check n % 2 == 0.',
    'Input: integer n | Output: EVEN or ODD', '-10^6 <= n <= 10^6',
    'n = int(input().strip())\n# Check parity and print EVEN or ODD\n',
    "const n = parseInt(readline().trim(), 10);\nconsole.log(n % 2 === 0 ? 'EVEN' : 'ODD');\n",
    [{ input: '4', output: 'EVEN' }, { input: '7', output: 'ODD' }],
    [{ name: 'Even number', stdin: '12\n', expected: 'EVEN' }],
    [{ name: 'Zero', stdin: '0\n', expected: 'EVEN' }],
    70, 'Python Conditionals & Flow'
  ),
  ch(
    'py-04', 'python-developer', 4, 'py-03', 'LEVEL_2_BASIC',
    'Find the Largest of Two Numbers', 'Comparison Logic',
    'Read two space-separated numbers and print the larger value.',
    'Read two numbers as integers (or floats cleanly) and print the greater number.',
    'Input: a b | Output: larger integer', '-10^6 <= a, b <= 10^6',
    'a, b = map(int, input().split())\n# Print the maximum\n',
    "const [a, b] = readline().trim().split(/\\s+/).map(Number);\nconsole.log(Math.max(a, b));\n",
    [{ input: '14 9', output: '14' }],
    [{ name: 'Distinct pair', stdin: '14 9\n', expected: '14' }],
    [{ name: 'Negative numbers', stdin: '-3 -8\n', expected: '-3' }],
    70, 'Python Conditionals & Flow'
  ),
  ch(
    'py-05', 'python-developer', 5, 'py-04', 'LEVEL_2_BASIC',
    'Calculate Factorial', 'Loops & Iteration',
    'Read a non-negative integer n (0 <= n <= 12) and print n! (factorial of n).',
    'Handle 0! = 1 cleanly using an iterative loop or recursion.',
    'Input: integer n | Output: n!', '0 <= n <= 12',
    'n = int(input().strip())\n# Compute factorial of n\n',
    "const n = parseInt(readline().trim(), 10);\nlet f = 1; for (let i = 2; i <= n; i++) f *= i; console.log(f);\n",
    [{ input: '5', output: '120' }, { input: '0', output: '1' }],
    [{ name: 'n = 5', stdin: '5\n', expected: '120' }],
    [{ name: 'Base case n = 0', stdin: '0\n', expected: '1' }],
    70, 'Python Loops & Functions'
  ),
  ch(
    'py-06', 'python-developer', 6, 'py-05', 'LEVEL_3_INTERMEDIATE',
    'Reverse a String', 'String Manipulation',
    'Read a line of text from stdin and print the characters in reverse order.',
    'Preserve internal spaces when reversing; strip only the trailing newline.',
    'Input: single line string s | Output: reversed string', '1 <= len(s) <= 500',
    's = input().rstrip("\\r\\n")\nprint(s[::-1])\n',
    "const s = readline().replace(/\\r?\\n$/, '');\nconsole.log(s.split('').reverse().join(''));\n",
    [{ input: 'learn2hire', output: 'erih2nrael' }],
    [{ name: 'Word reverse', stdin: 'python\n', expected: 'nohtyp' }],
    [{ name: 'Phrase with space', stdin: 'hi dev\n', expected: 'ved ih' }],
    70, 'Python Strings & Collections'
  ),
  ch(
    'py-07', 'python-developer', 7, 'py-06', 'LEVEL_3_INTERMEDIATE',
    'Check Palindrome', 'String Normalization & Two Pointers',
    'Read a string, ignore case and spaces, and print PALINDROME or NOT PALINDROME.',
    'Normalize with s.replace(" ", "").lower() and compare against its reverse.',
    'Input: string s | Output: PALINDROME or NOT PALINDROME', '1 <= len(s) <= 500',
    's = input().replace(" ", "").lower()\n# Print PALINDROME or NOT PALINDROME\n',
    "const s = readline().trim().replace(/\\s+/g, '').toLowerCase();\nconsole.log(s === s.split('').reverse().join('') ? 'PALINDROME' : 'NOT PALINDROME');\n",
    [{ input: 'Race Car', output: 'PALINDROME' }],
    [{ name: 'Case-insensitive palindrome', stdin: 'Race Car\n', expected: 'PALINDROME' }],
    [{ name: 'Non-palindrome', stdin: 'Developer\n', expected: 'NOT PALINDROME' }],
    70, 'Python Strings & Collections'
  ),
  ch(
    'py-08', 'python-developer', 8, 'py-07', 'LEVEL_3_INTERMEDIATE',
    'Remove Duplicate Elements', 'Lists & Sets Ordering',
    'Read space-separated integers and print unique integers in original first-appearance order.',
    'Track seen values using a set while preserving input order.',
    'Input: space-separated integers | Output: deduplicated integers', '1 <= count <= 1000',
    'nums = input().split()\nseen = set()\nout = []\n# Deduplicate preserving order\n',
    "const nums = readline().trim().split(/\\s+/);\nconsole.log([...new Set(nums)].join(' '));\n",
    [{ input: '4 2 4 1 2 9', output: '4 2 1 9' }],
    [{ name: 'Preserve first order', stdin: '4 2 4 1 2 9\n', expected: '4 2 1 9' }],
    [{ name: 'All unique', stdin: '1 2 3\n', expected: '1 2 3' }],
    70, 'Python Data Structures'
  ),
  ch(
    'py-09', 'python-developer', 9, 'py-08', 'LEVEL_4_ADVANCED',
    'Find Frequency of Elements', 'Dictionaries & Hash Maps',
    'Read space-separated lowercase words and print each unique word sorted alphabetically as word:count lines.',
    'Count occurrences in a dict and iterate over sorted keys.',
    'Input: space-separated words | Output: word:count sorted by word', '1 <= word count <= 500',
    'words = input().split()\ncounts = {}\n# Compute sorted word frequencies\n',
    "const words = readline().trim().split(/\\s+/); const m = {}; words.forEach(w => m[w]=(m[w]||0)+1); Object.keys(m).sort().forEach(k => console.log(`${k}:${m[k]}`));\n",
    [{ input: 'sql python sql docker', output: 'docker:1\npython:1\nsql:2' }],
    [{ name: 'Word frequencies', stdin: 'sql python sql docker\n', expected: 'docker:1\npython:1\nsql:2' }],
    [{ name: 'Single repeated word', stdin: 'api api api\n', expected: 'api:3' }],
    70, 'Python Dictionaries & Algorithms'
  ),
  ch(
    'py-10', 'python-developer', 10, 'py-09', 'LEVEL_4_ADVANCED',
    'Build a Simple Student Record Processor', 'Structured Record Processing',
    'Read N followed by N lines of name,score. Print TOP:<name>|AVG:<score> (2 decimals).',
    'Parse CSV lines, track max score, and compute mean formatted to 2 decimals.',
    'Input: N then N name,score lines | Output: TOP:<name>|AVG:<val>', '1 <= N <= 200',
    'n = int(input().strip())\nrecords = [input().strip().split(",") for _ in range(n)]\n# Compute top student and average formatted to 2 decimals\n',
    "const n = parseInt(readline(),10); let topN='', topS=-1e9, sum=0; for(let i=0;i<n;i++){const [name,s]=readline().split(','); const v=Number(s); sum+=v; if(v>topS){topS=v; topN=name;}} console.log(`TOP:${topN}|AVG:${(sum/n).toFixed(2)}`);\n",
    [{ input: '3\nAsha,88\nRavi,94\nKiran,80', output: 'TOP:Ravi|AVG:87.33' }],
    [{ name: '3 student records', stdin: '3\nAsha,88\nRavi,94\nKiran,80\n', expected: 'TOP:Ravi|AVG:87.33' }],
    [{ name: 'Tie handling & rounding', stdin: '2\nMaya,90\nLiam,90\n', expected: 'TOP:Maya|AVG:90.00' }],
    70, 'Python Data Structures & Clean Functions'
  ),

  // ================= PATHWAY 2: DATA ANALYST =================
  ch(
    'da-01', 'data-analyst', 1, null, 'LEVEL_1_BEGINNER',
    'Display a Dataset', 'Tabular Inspection',
    'Read N followed by N CSV rows and print each row trimmed on its own line.',
    'Read line count N and echo the next N lines cleanly.',
    'Input: N then N rows | Output: trimmed rows', '1 <= N <= 50',
    'n = int(input().strip())\nfor _ in range(n):\n    print(input().strip())\n',
    "const n = parseInt(readline(),10); for(let i=0;i<n;i++) console.log(readline().trim());\n",
    [{ input: '2\nSales,120\nOps,80', output: 'Sales,120\nOps,80' }],
    [{ name: 'Display 2 rows', stdin: '2\nSales,120\nOps,80\n', expected: 'Sales,120\nOps,80' }],
    [{ name: 'Single row', stdin: '1\nHR,45\n', expected: 'HR,45' }],
    100, 'Exploratory Data Analysis & Cleaning Pipelines'
  ),
  ch(
    'da-02', 'data-analyst', 2, 'da-01', 'LEVEL_1_BEGINNER',
    'Count Dataset Records', 'Row Counting & Header Handling',
    'First line is integer total_lines including header. Print count of non-header data rows (N - 1).',
    'Read first line total and print max(0, total - 1).',
    'Input: integer total_lines followed by lines | Output: data_row_count', 'total_lines >= 1',
    'total = int(input().strip())\n# Print count of non-header records\n',
    "console.log(Math.max(0, parseInt(readline(),10) - 1));\n",
    [{ input: '4\nname,score\nA,80\nB,90\nC,75', output: '3' }],
    [{ name: 'Header + 3 rows', stdin: '4\nname,score\nA,80\nB,90\nC,75\n', expected: '3' }],
    [{ name: 'Header only', stdin: '1\nname,score\n', expected: '0' }],
    70, 'Exploratory Data Analysis & Cleaning Pipelines'
  ),
  ch(
    'da-03', 'data-analyst', 3, 'da-02', 'LEVEL_2_BASIC',
    'Calculate Total Values', 'Metric Aggregation (SUM)',
    'Read space-separated numeric sales values and print their total rounded to 2 decimals.',
    'Convert values to float and sum them.',
    'Input: space-separated numbers | Output: sum formatted to 2 decimals', '1 <= count <= 1000',
    'vals = [float(x) for x in input().split()]\nprint(f"{sum(vals):.2f}")\n',
    "const vals = readline().trim().split(/\\s+/).map(Number); console.log(vals.reduce((a,b)=>a+b,0).toFixed(2));\n",
    [{ input: '10.5 20 30.25', output: '60.75' }],
    [{ name: 'Sum decimals', stdin: '10.5 20 30.25\n', expected: '60.75' }],
    [{ name: 'Whole numbers', stdin: '100 200 50\n', expected: '350.00' }],
    70, 'SQL Aggregations, Cohort Joins & Window Analytics'
  ),
  ch(
    'da-04', 'data-analyst', 4, 'da-03', 'LEVEL_2_BASIC',
    'Calculate Average', 'Arithmetic Mean',
    'Read space-separated numbers and print their mean formatted to 2 decimals.',
    'Compute sum(vals) / len(vals) and format with .2f.',
    'Input: space-separated numbers | Output: average (2 decimals)', '1 <= count <= 1000',
    'vals = [float(x) for x in input().split()]\n# Print mean to 2 decimals\n',
    "const vals = readline().trim().split(/\\s+/).map(Number); console.log((vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2));\n",
    [{ input: '10 20 30', output: '20.00' }],
    [{ name: 'Mean of 3 numbers', stdin: '10 20 30\n', expected: '20.00' }],
    [{ name: 'Decimal average', stdin: '10 15 20 25\n', expected: '17.50' }],
    70, 'SQL Aggregations, Cohort Joins & Window Analytics'
  ),
  ch(
    'da-05', 'data-analyst', 5, 'da-04', 'LEVEL_2_BASIC',
    'Find Minimum and Maximum', 'Range Diagnostics',
    'Read space-separated integers and print MIN:<min>|MAX:<max>.',
    'Compute min(vals) and max(vals).',
    'Input: space-separated integers | Output: MIN:<v>|MAX:<v>', '1 <= count <= 1000',
    'vals = [int(x) for x in input().split()]\nprint(f"MIN:{min(vals)}|MAX:{max(vals)}")\n',
    "const vals = readline().trim().split(/\\s+/).map(Number); console.log(`MIN:${Math.min(...vals)}|MAX:${Math.max(...vals)}`);\n",
    [{ input: '12 4 19 8', output: 'MIN:4|MAX:19' }],
    [{ name: 'Basic range', stdin: '12 4 19 8\n', expected: 'MIN:4|MAX:19' }],
    [{ name: 'Negatives', stdin: '-10 0 15 -2\n', expected: 'MIN:-10|MAX:15' }],
    70, 'Exploratory Data Analysis & Cleaning Pipelines'
  ),
  ch(
    'da-06', 'data-analyst', 6, 'da-05', 'LEVEL_3_INTERMEDIATE',
    'Filter Records Using a Condition', 'Data Filtering',
    'Read N T followed by N item,value lines. Print items with value >= T (or NONE).',
    'Split each record on comma and compare value >= T.',
    'Input: N T then N item,value lines | Output: matching items or NONE', '1 <= N <= 200',
    'n, thresh = map(int, input().split())\n# Filter matching records >= thresh\n',
    "const [n, t] = readline().split(/\\s+/).map(Number); const out=[]; for(let i=0;i<n;i++){const [k,v]=readline().split(','); if(Number(v)>=t) out.push(k);} console.log(out.length ? out.join('\\n') : 'NONE');\n",
    [{ input: '3 50\nA,40\nB,55\nC,70', output: 'B\nC' }],
    [{ name: 'Threshold filter', stdin: '3 50\nA,40\nB,55\nC,70\n', expected: 'B\nC' }],
    [{ name: 'None pass', stdin: '2 95\nA,80\nB,90\n', expected: 'NONE' }],
    70, 'Exploratory Data Analysis & Cleaning Pipelines'
  ),
  ch(
    'da-07', 'data-analyst', 7, 'da-06', 'LEVEL_3_INTERMEDIATE',
    'Count Category Frequencies', 'Categorical Grouping',
    'Read space-separated category names and print sorted category:count lines.',
    'Aggregate frequencies into a dict and sort keys.',
    'Input: space-separated categories | Output: category:count sorted by key', '1 <= items <= 500',
    'cats = input().split()\n# Group and print sorted frequencies\n',
    "const cats = readline().trim().split(/\\s+/); const c={}; cats.forEach(x=>c[x]=(c[x]||0)+1); Object.keys(c).sort().forEach(k=>console.log(`${k}:${c[k]}`));\n",
    [{ input: 'tech finance tech retail', output: 'finance:1\nretail:1\ntech:2' }],
    [{ name: 'Category counts', stdin: 'tech finance tech retail\n', expected: 'finance:1\nretail:1\ntech:2' }],
    [{ name: 'Single category', stdin: 'ai ai ai\n', expected: 'ai:3' }],
    70, 'SQL Aggregations, Cohort Joins & Window Analytics'
  ),
  ch(
    'da-08', 'data-analyst', 8, 'da-07', 'LEVEL_3_INTERMEDIATE',
    'Handle Missing Values', 'Data Imputation & Cleaning',
    'Replace NA, NULL, or - tokens with mean of valid numeric values (2 decimals).',
    'Compute valid mean and print cleaned space-separated 2-decimal floats.',
    'Input: space-separated tokens | Output: cleaned 2-decimal floats', 'At least 1 valid number',
    'tokens = input().split()\n# Replace NA / NULL / - with mean of valid numbers\n',
    "const toks = readline().trim().split(/\\s+/); const valid = toks.filter(t => !['NA','NULL','-',''].includes(t.toUpperCase())).map(Number); const mean = valid.length ? valid.reduce((a,b)=>a+b,0)/valid.length : 0; console.log(toks.map(t => ['NA','NULL','-',''].includes(t.toUpperCase()) ? mean.toFixed(2) : Number(t).toFixed(2)).join(' '));\n",
    [{ input: '10 NA 20 NULL', output: '10.00 15.00 20.00 15.00' }],
    [{ name: 'Mean imputation', stdin: '10 NA 20 NULL\n', expected: '10.00 15.00 20.00 15.00' }],
    [{ name: 'Hyphen missing', stdin: '4 - 8\n', expected: '4.00 6.00 8.00' }],
    70, 'Exploratory Data Analysis & Cleaning Pipelines'
  ),
  ch(
    'da-09', 'data-analyst', 9, 'da-08', 'LEVEL_4_ADVANCED',
    'Calculate Median', 'Order Statistics',
    'Read space-separated numbers and print the median formatted to 2 decimals.',
    'Sort values and pick middle (odd) or mean of middle pair (even).',
    'Input: space-separated numbers | Output: median (2 decimals)', '1 <= count <= 1000',
    'nums = sorted(float(x) for x in input().split())\n# Compute median and print with .2f\n',
    "const nums = readline().trim().split(/\\s+/).map(Number).sort((a,b)=>a-b); const m=Math.floor(nums.length/2); const med = nums.length%2===1 ? nums[m] : (nums[m-1]+nums[m])/2; console.log(med.toFixed(2));\n",
    [{ input: '30 10 20', output: '20.00' }],
    [{ name: 'Odd count', stdin: '30 10 20\n', expected: '20.00' }],
    [{ name: 'Even count', stdin: '10 40 20 30\n', expected: '25.00' }],
    70, 'R Statistical Summaries & Vector Inference'
  ),
  ch(
    'da-10', 'data-analyst', 10, 'da-09', 'LEVEL_4_ADVANCED',
    'Analyze a Student Performance Dataset', 'Analytical Cohort Summary',
    'Read N followed by N name,score lines. Print PASS:<p>|FAIL:<f>|MEAN:<avg> (PASS >= 60).',
    'Count PASS/FAIL and overall mean formatted to 2 decimals.',
    'Input: N then N name,score lines | Output: PASS:<p>|FAIL:<f>|MEAN:<avg>', '1 <= N <= 500',
    'n = int(input().strip())\n# Analyze pass/fail counts and class mean\n',
    "const n = parseInt(readline(),10); let p=0,f=0,s=0; for(let i=0;i<n;i++){const v=Number(readline().split(',')[1]); s+=v; if(v>=60) p++; else f++;} console.log(`PASS:${p}|FAIL:${f}|MEAN:${(s/n).toFixed(2)}`);\n",
    [{ input: '4\nA,80\nB,55\nC,60\nD,45', output: 'PASS:2|FAIL:2|MEAN:60.00' }],
    [{ name: '4 students', stdin: '4\nA,80\nB,55\nC,60\nD,45\n', expected: 'PASS:2|FAIL:2|MEAN:60.00' }],
    [{ name: 'All pass', stdin: '2\nX,90\nY,70\n', expected: 'PASS:2|FAIL:0|MEAN:80.00' }],
    70, 'SQL Aggregations, Cohort Joins & Window Analytics'
  ),

  // ================= PATHWAY 3: AI/ML ENGINEER =================
  ch(
    'ml-01', 'ai-ml-engineer', 1, null, 'LEVEL_1_BEGINNER',
    'Store Numerical Values', 'Numeric Arrays & Vectors',
    'Read space-separated integers and print COUNT:<n>|FIRST:<v0>|LAST:<vn>.',
    'Parse into a list and inspect length, first element, and last element.',
    'Input: space-separated integers | Output: COUNT:<n>|FIRST:<first>|LAST:<last>', '1 <= len <= 500',
    'vals = [int(x) for x in input().split()]\nprint(f"COUNT:{len(vals)}|FIRST:{vals[0]}|LAST:{vals[-1]}")\n',
    "const vals = readline().trim().split(/\\s+/).map(Number); console.log(`COUNT:${vals.length}|FIRST:${vals[0]}|LAST:${vals[vals.length-1]}`);\n",
    [{ input: '2 5 9 11', output: 'COUNT:4|FIRST:2|LAST:11' }],
    [{ name: '4-element vector', stdin: '2 5 9 11\n', expected: 'COUNT:4|FIRST:2|LAST:11' }],
    [{ name: 'Single element', stdin: '42\n', expected: 'COUNT:1|FIRST:42|LAST:42' }],
    100, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'ml-02', 'ai-ml-engineer', 2, 'ml-01', 'LEVEL_1_BEGINNER',
    'Calculate Sum and Average', 'Vector Reduction Basics',
    'Read space-separated floats and print SUM:<sum_2dec>|AVG:<avg_2dec>.',
    'Compute sum and mean formatted to 2 decimals.',
    'Input: space-separated numbers | Output: SUM:<sum>|AVG:<avg>', '1 <= len <= 500',
    'vals = [float(x) for x in input().split()]\n# Print SUM and AVG to 2 decimals\n',
    "const vals = readline().trim().split(/\\s+/).map(Number); const s=vals.reduce((a,b)=>a+b,0); console.log(`SUM:${s.toFixed(2)}|AVG:${(s/vals.length).toFixed(2)}`);\n",
    [{ input: '2 4 6', output: 'SUM:12.00|AVG:4.00' }],
    [{ name: 'Vector reduction', stdin: '2 4 6\n', expected: 'SUM:12.00|AVG:4.00' }],
    [{ name: 'Floats', stdin: '1.5 2.5 3.5\n', expected: 'SUM:7.50|AVG:2.50' }],
    70, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'ml-03', 'ai-ml-engineer', 3, 'ml-02', 'LEVEL_2_BASIC',
    'Find the Distance Between Two Numbers', '1D L1 Distance',
    'Read two numbers a and b and print |a - b| to 2 decimals.',
    'Use abs(a - b) and format to 2 decimals.',
    'Input: a b | Output: |a - b| (2 decimals)', '-10^6 <= a, b <= 10^6',
    'a, b = map(float, input().split())\nprint(f"{abs(a - b):.2f}")\n',
    "const [a, b] = readline().trim().split(/\\s+/).map(Number); console.log(Math.abs(a - b).toFixed(2));\n",
    [{ input: '3 10', output: '7.00' }],
    [{ name: '1D difference', stdin: '3 10\n', expected: '7.00' }],
    [{ name: 'Cross-zero', stdin: '5.5 -2.5\n', expected: '8.00' }],
    70, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'ml-04', 'ai-ml-engineer', 4, 'ml-03', 'LEVEL_2_BASIC',
    'Calculate Euclidean Distance', 'Multi-Dimensional Vector Distance',
    'Read vector A on line 1 and vector B on line 2. Print Euclidean distance to 2 decimals.',
    'Compute sqrt(sum((ai - bi)^2)) formatted to .2f.',
    'Input: Line 1 A, Line 2 B | Output: Euclidean distance (2 decimals)', '1 <= dim <= 100',
    'import math\na = [float(x) for x in input().split()]\nb = [float(x) for x in input().split()]\n# Compute Euclidean distance\n',
    "const a=readline().split(/\\s+/).map(Number), b=readline().split(/\\s+/).map(Number); console.log(Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)).toFixed(2));\n",
    [{ input: '0 0\n3 4', output: '5.00' }],
    [{ name: '3-4-5 triangle', stdin: '0 0\n3 4\n', expected: '5.00' }],
    [{ name: '3D vectors', stdin: '1 2 3\n4 6 3\n', expected: '5.00' }],
    70, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'ml-05', 'ai-ml-engineer', 5, 'ml-04', 'LEVEL_2_BASIC',
    'Normalize Numerical Values', 'Min-Max Feature Scaling',
    'Read space-separated numbers and print Min-Max normalized values in [0, 1] to 2 decimals.',
    'Scale using (x - lo) / (hi - lo) with zero-span guard.',
    'Input: numbers | Output: normalized floats (2 decimals)', '1 <= len <= 500',
    'nums = [float(x) for x in input().split()]\nlo, hi = min(nums), max(nums)\n# Normalize safely\n',
    "const nums = readline().trim().split(/\\s+/).map(Number); const lo=Math.min(...nums), hi=Math.max(...nums), sp=hi-lo; console.log(nums.map(x => (sp===0 ? 0 : (x-lo)/sp).toFixed(2)).join(' '));\n",
    [{ input: '10 20 30', output: '0.00 0.50 1.00' }],
    [{ name: 'Linear scale', stdin: '10 20 30\n', expected: '0.00 0.50 1.00' }],
    [{ name: 'Zero variance', stdin: '5 5 5\n', expected: '0.00 0.00 0.00' }],
    70, 'Python Vectors, Loops & Matrix Normalization'
  ),
  ch(
    'ml-06', 'ai-ml-engineer', 6, 'ml-05', 'LEVEL_3_INTERMEDIATE',
    'Calculate Prediction Error', 'Regression Error Metrics (MAE)',
    'Read y_true on line 1 and y_pred on line 2. Print MAE formatted to 2 decimals.',
    'Compute sum(|y_true[i] - y_pred[i]|) / len(y_true).',
    'Input: y_true line, y_pred line | Output: MAE (2 decimals)', '1 <= n <= 500',
    'y_true = [float(x) for x in input().split()]\ny_pred = [float(x) for x in input().split()]\n# Print MAE formatted to 2 decimals\n',
    "const yt=readline().split(/\\s+/).map(Number), yp=readline().split(/\\s+/).map(Number); console.log((yt.reduce((s,v,i)=>s+Math.abs(v-yp[i]),0)/yt.length).toFixed(2));\n",
    [{ input: '3 5 2\n2.5 5 4', output: '0.83' }],
    [{ name: 'MAE sample', stdin: '3 5 2\n2.5 5 4\n', expected: '0.83' }],
    [{ name: 'Exact predictions', stdin: '1 2 3\n1 2 3\n', expected: '0.00' }],
    70, 'Supervised Classification & Precision/Recall Metrics'
  ),
  ch(
    'ml-07', 'ai-ml-engineer', 7, 'ml-06', 'LEVEL_3_INTERMEDIATE',
    'Calculate Classification Accuracy', 'Classification Evaluation',
    'Read actual and predicted binary labels 0/1 and print accuracy in [0, 1] to 2 decimals.',
    'Count matching positions divided by N.',
    'Input: actual, predicted lines | Output: accuracy (2 decimals)', '1 <= n <= 500',
    'actual = input().split()\npred = input().split()\n# Print accuracy ratio formatted to 2 decimals\n',
    "const a=readline().split(/\\s+/), p=readline().split(/\\s+/); console.log((a.filter((v,i)=>v===p[i]).length/a.length).toFixed(2));\n",
    [{ input: '1 0 1 1\n1 0 0 1', output: '0.75' }],
    [{ name: '3/4 correct', stdin: '1 0 1 1\n1 0 0 1\n', expected: '0.75' }],
    [{ name: 'Perfect accuracy', stdin: '1 1 0\n1 1 0\n', expected: '1.00' }],
    70, 'Supervised Classification & Precision/Recall Metrics'
  ),
  ch(
    'ml-08', 'ai-ml-engineer', 8, 'ml-07', 'LEVEL_3_INTERMEDIATE',
    'Calculate Precision', 'Positive Predictive Value',
    'Read actual 0/1 and predicted 0/1. Print Precision = TP / (TP + FP) to 2 decimals.',
    'Compute TP (actual=1, pred=1) and FP (actual=0, pred=1).',
    'Input: actual, predicted lines | Output: precision (2 decimals)', '1 <= n <= 500',
    'actual = [int(x) for x in input().split()]\npred = [int(x) for x in input().split()]\n# Print Precision to 2 decimals\n',
    "const a=readline().split(/\\s+/).map(Number), p=readline().split(/\\s+/).map(Number); let tp=0,fp=0; a.forEach((v,i)=>{if(p[i]===1){if(v===1)tp++;else fp++;}}); console.log((tp+fp===0?0:tp/(tp+fp)).toFixed(2));\n",
    [{ input: '1 0 1 0\n1 1 0 0', output: '0.50' }],
    [{ name: '1 TP, 1 FP', stdin: '1 0 1 0\n1 1 0 0\n', expected: '0.50' }],
    [{ name: 'Zero predicted positives', stdin: '1 0 1\n0 0 0\n', expected: '0.00' }],
    70, 'Supervised Classification & Precision/Recall Metrics'
  ),
  ch(
    'ml-09', 'ai-ml-engineer', 9, 'ml-08', 'LEVEL_4_ADVANCED',
    'Calculate Recall', 'Sensitivity / True Positive Rate',
    'Read actual 0/1 and predicted 0/1. Print Recall = TP / (TP + FN) to 2 decimals.',
    'Compute TP (actual=1, pred=1) and FN (actual=1, pred=0).',
    'Input: actual, predicted lines | Output: recall (2 decimals)', '1 <= n <= 500',
    'actual = [int(x) for x in input().split()]\npred = [int(x) for x in input().split()]\n# Print Recall to 2 decimals\n',
    "const a=readline().split(/\\s+/).map(Number), p=readline().split(/\\s+/).map(Number); let tp=0,fn=0; a.forEach((v,i)=>{if(v===1){if(p[i]===1)tp++;else fn++;}}); console.log((tp+fn===0?0:tp/(tp+fn)).toFixed(2));\n",
    [{ input: '1 1 0 0\n1 0 0 0', output: '0.50' }],
    [{ name: '1 TP, 1 FN', stdin: '1 1 0 0\n1 0 0 0\n', expected: '0.50' }],
    [{ name: 'All positives caught', stdin: '1 1 0\n1 1 1\n', expected: '1.00' }],
    70, 'Supervised Classification & Precision/Recall Metrics'
  ),
  ch(
    'ml-10', 'ai-ml-engineer', 10, 'ml-09', 'LEVEL_4_ADVANCED',
    'Evaluate a Simple Classification Result', 'Full Binary Classifier Metrics (P / R / F1)',
    'Compute Precision, Recall, and F1 = 2*P*R/(P+R) and print P:<p>|R:<r>|F1:<f1>.',
    'Guard zero denominators safely when P + R == 0.',
    'Input: actual, predicted lines | Output: P:<p>|R:<r>|F1:<f1>', '1 <= n <= 500',
    'actual = [int(x) for x in input().split()]\npred = [int(x) for x in input().split()]\n# Compute P, R, F1 and print P:<p>|R:<r>|F1:<f1>\n',
    "const a=readline().split(/\\s+/).map(Number), p=readline().split(/\\s+/).map(Number); let tp=0,fp=0,fn=0; a.forEach((v,i)=>{if(v===1&&p[i]===1)tp++;else if(v===0&&p[i]===1)fp++;else if(v===1&&p[i]===0)fn++;}); const pr=tp+fp?tp/(tp+fp):0; const rc=tp+fn?tp/(tp+fn):0; const f1=pr+rc?2*pr*rc/(pr+rc):0; console.log(`P:${pr.toFixed(2)}|R:${rc.toFixed(2)}|F1:${f1.toFixed(2)}`);\n",
    [{ input: '1 1 0 1 0\n1 0 0 1 1', output: 'P:0.67|R:0.67|F1:0.67' }],
    [{ name: 'Balanced binary eval', stdin: '1 1 0 1 0\n1 0 0 1 1\n', expected: 'P:0.67|R:0.67|F1:0.67' }],
    [{ name: 'Perfect model', stdin: '1 0 1 0\n1 0 1 0\n', expected: 'P:1.00|R:1.00|F1:1.00' }],
    70, 'Supervised Classification & Precision/Recall Metrics'
  ),
];

export const R1_CHALLENGE_BY_ID: Record<string, R1ChallengeDefinition> = Object.fromEntries(
  R1_CHALLENGES.map((c) => [c.challenge_id, c])
);

export const R1_CHALLENGES_BY_ROLE: Record<string, R1ChallengeDefinition[]> = Object.fromEntries(
  R1_ROLE_PATHWAYS.map((r) => [
    r.role_slug,
    R1_CHALLENGES.filter((c) => c.role_slug === r.role_slug).sort(
      (a, b) => a.sequence_number - b.sequence_number
    ),
  ])
);

export function sanitizeR1ChallengeForClient(ch: R1ChallengeDefinition) {
  const { hidden_tests: _hidden, ...pub } = ch;
  return pub;
}

export function normalizeR1Language(lang?: string): ChallengeLanguage {
  return String(lang || '').toLowerCase() === 'javascript' ? 'JavaScript' : 'Python';
}

export function getFallbackR1Roles(userId: string) {
  return {
    user_id: userId,
    source: 'nextjs-fallback',
    roles: R1_ROLE_PATHWAYS.map((r) => ({
      ...r,
      total_challenges: (R1_CHALLENGES_BY_ROLE[r.role_slug] || []).length,
      completed_count: 0,
      highest_passed_seq: 0,
      earned_badges_count: 0,
    })),
  };
}

export function getFallbackR1RoleChallenges(roleSlug: string) {
  const list = R1_CHALLENGES_BY_ROLE[roleSlug] || [];
  return {
    role_slug: roleSlug,
    highest_passed_seq: 0,
    source: 'nextjs-fallback',
    challenges: list.map((ch) => ({
      ...sanitizeR1ChallengeForClient(ch),
      is_unlocked: ch.sequence_number === 1,
      is_completed: false,
      best_score: 0,
      attempts_count: 0,
      badge_status: 'NOT_EARNED',
    })),
  };
}

export function getFallbackR1ChallengeDetail(challengeId: string) {
  const ch = R1_CHALLENGE_BY_ID[challengeId];
  if (!ch) return null;
  return {
    challenge: sanitizeR1ChallengeForClient(ch),
    is_unlocked: ch.sequence_number === 1,
    is_completed: false,
    attempts_history: [],
    source: 'nextjs-fallback',
  };
}

export function getFallbackR1Portfolio(userId: string) {
  return {
    user_id: userId,
    verified_skills: [],
    badges: [],
    role_progress: {},
    languages_used: [],
    attempts: [],
    completed_challenges_count: 0,
    source: 'nextjs-fallback',
  };
}

export function validateCodeSafetyOnly(code: string) {
  return inspectCodeSafety(code);
}
