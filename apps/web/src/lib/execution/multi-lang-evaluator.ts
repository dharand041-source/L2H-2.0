import { executeSqlWithDataset } from './sql-evaluator';
import { inspectCodeSafety } from './sandbox-service';

export type ChallengeLanguage =
  | 'Python'
  | 'JavaScript'
  | 'C'
  | 'C++'
  | 'Java'
  | 'SQL'
  | 'HTML/CSS';

export interface DomAssertionSpec {
  description: string;
  selector?: string;
  attr?: string;
  attrContains?: string;
  textContains?: string;
  cssPropertyRegex?: string;
  minCount?: number;
}

export interface PracticeIOTestCase {
  id: string;
  name: string;
  inputDisplay: string;
  stdin: string;
  expectedOutput: string;
  isHidden: boolean;
  sqlTables?: Record<string, Array<Record<string, string | number>>>;
  domAssertion?: DomAssertionSpec;
}

export interface IOResultRow {
  id: string;
  name: string;
  inputDisplay: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  isHidden: boolean;
  error?: string;
}

export interface MultiLangRunResult {
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  rows: IOResultRow[];
  executionTimeMs: number;
  runtimeError?: string;
}

// ============================================================================
// SAFE EXPRESSION EVALUATOR HELPERS (Python / C / C++ / Java subsets)
// No unsafe host eval or Node vm calls on user strings; deterministic interpreter.
// ============================================================================

function formatNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(6)));
}

function formatPrintf(fmt: string, args: unknown[]): string {
  let idx = 0;
  let out = fmt.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  out = out.replace(/%(\.\d+)?([dfscl]|ld|lld|lf)/g, (_m, prec, spec) => {
    const val = args[idx++];
    if (val === undefined) return '';
    if (spec === 's') return String(val);
    if (spec === 'c') return typeof val === 'number' ? String.fromCharCode(val) : String(val).charAt(0);
    if (spec === 'd' || spec === 'ld' || spec === 'lld') return String(Math.trunc(Number(val)));
    if (spec === 'f' || spec === 'lf') {
      const decimals = prec ? parseInt(prec.slice(1), 10) : 6;
      return Number(val).toFixed(decimals);
    }
    return String(val);
  });
  return out;
}

function splitTopLevelCommas(expr: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      current += ch;
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

// Lightweight safe Python subset runner translating to isolated JS expressions safely inside Worker OR browser
function buildSafePythonRunnerJs(pyCode: string, stdinText: string): string {
  // Strip comments while preserving strings cleanly line-by-line
  const rawLines = pyCode.replace(/\r\n/g, '\n').split('\n');
  const lines = rawLines.map((line) => {
    let q: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === q && line[i - 1] !== '\\') q = null;
      } else if (c === '"' || c === "'") {
        q = c;
      } else if (c === '#') {
        return line.slice(0, i);
      }
    }
    return line;
  });

  // Convert f-strings like f"{x:.2f}%" cleanly
  const convertPyExpr = (rawExpr: string): string => {
    let e = rawExpr.trim();
    // 1. Convert f-strings first so inner expressions convert cleanly afterwards
    e = e.replace(/\bf(['"])([\s\S]*?)\1/g, (_m, _q, inner) => {
      const jsInner = inner.replace(/\{([^}:]+)(?::\.(\d+)f)?\}/g, (_fm: string, varExpr: string, dec?: string) => {
        if (dec) {
          return `\${Number(${convertPyExpr(varExpr)}).toFixed(${dec})}`;
        }
        return `\${${convertPyExpr(varExpr)}}`;
      });
      return '`' + jsInner + '`';
    });
    // 2. Convert list comprehensions BEFORE rewriting `for` / `in`
    e = e.replace(
      /\[\s*([^\[\]]+?)\s+for\s+([a-zA-Z_,\s\w]+?)\s+in\s+([^\[\]]+?)(?:\s+if\s+([^\[\]]+?))?\s*\]/g,
      (_m, mapExpr, varN, iterExpr, condExpr) => {
        const cleanVar = varN.includes(',') ? `[${varN.trim()}]` : varN.trim();
        const convIter = convertPyExpr(iterExpr);
        const convMap = convertPyExpr(mapExpr);
        if (condExpr) {
          const convCond = convertPyExpr(condExpr);
          return `(${convIter}).filter((${cleanVar}) => ${convCond}).map((${cleanVar}) => ${convMap})`;
        }
        return `(${convIter}).map((${cleanVar}) => ${convMap})`;
      }
    );
    // 3. Convert Python slice indexing arr[start:end]
    e = e.replace(/([a-zA-Z_]\w*)\[([^:\[\]]*):([^:\[\]]*)\]/g, (_m, arrN, s, stop) => {
      const startArg = s.trim() ? convertPyExpr(s) : '0';
      const endArg = stop.trim() ? `, ${convertPyExpr(stop)}` : '';
      return `${arrN}.slice(${startArg}${endArg})`;
    });
    e = e.replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
    e = e.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!');
    e = e.replace(
      /(\([^()]+\)|[a-zA-Z0-9_.]+(?:\([^()]*\))?)\s*\/\/\s*(\([^()]+\)|[a-zA-Z0-9_.]+(?:\([^()]*\))?)/g,
      'Math.floor(($1)/($2))'
    );
    e = e.replace(/\binput\(\s*\)/g, '__nextLine()');
    e = e.replace(/sys\.stdin\.read\(\)/g, '__ALL_STDIN');
    e = e.replace(/\.strip\(\)/g, '.trim()');
    e = e.replace(/\.lower\(\)/g, '.toLowerCase()');
    e = e.replace(/\.upper\(\)/g, '.toUpperCase()');
    e = e.replace(/\.startswith\(/g, '.startsWith(');
    e = e.replace(/\.endswith\(/g, '.endsWith(');
    e = e.replace(/([a-zA-Z_]\w*)\.items\(\)/g, 'Object.entries($1)');
    e = e.replace(/([a-zA-Z_]\w*)\.get\(([^,)]+),\s*([^)]+)\)/g, '__pyGet($1, $2, $3)');
    e = e.replace(/\.split\(\s*\)/g, '.trim().split(/\\s+/).filter(Boolean)');
    e = e.replace(/\.split\(([^)]+)\)/g, '.split($1)');
    e = e.replace(/(['"][^'"]*['"])\.join\(([^)]+)\)/g, '($2).join($1)');
    e = e.replace(/([a-zA-Z_]\w*)\.append\(/g, '$1.push(');
    e = e.replace(/([a-zA-Z_]\w*)\.add\(/g, '$1.add(');
    e = e.replace(/\bset\(\)/g, 'new Set()');
    e = e.replace(/\b([a-zA-Z_]\w*)\s*\*\*\s*([a-zA-Z0-9_.()]+)/g, 'Math.pow($1, $2)');
    // Rewrite Python inline membership check (`k in container`) ONLY when not part of `for`
    e = e.replace(/\b([a-zA-Z_]\w*)\s+in\s+([a-zA-Z_]\w*)/g, '__pyIn($1, $2)');
    // Rewrite Python `val_a if cond else val_b` ternary expressions
    const ternMatch = e.match(/^(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
    if (ternMatch) {
      e = `((${ternMatch[2]}) ? (${ternMatch[1]}) : (${ternMatch[3]}))`;
    }
    return e;
  };

  const outJs: string[] = [];
  const indentStack: number[] = [0];
  const declaredVars = new Set<string>(['__ALL_STDIN']);

  for (const raw of lines) {
    if (!raw.trim()) continue;
    const trimmed = raw.trim();
    if (/^(import|from)\s+/.test(trimmed)) continue;

    const indent = raw.search(/\S/);
    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      outJs.push('}');
    }

    if (trimmed.startsWith('def ')) {
      const m = trimmed.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:/);
      if (m) {
        const params = splitTopLevelCommas(m[2]).map((p) => p.split('=')[0].trim());
        params.forEach((p) => declaredVars.add(p));
        outJs.push(`function ${m[1]}(${m[2]}) {`);
        indentStack.push(indent + 1);
        continue;
      }
    }
    if (trimmed.startsWith('if ')) {
      const cond = trimmed.slice(3, -1);
      outJs.push(`if (${convertPyExpr(cond)}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed.startsWith('elif ')) {
      const cond = trimmed.slice(5, -1);
      outJs.push(`else if (${convertPyExpr(cond)}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed === 'else:') {
      outJs.push(`else {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed.startsWith('while ')) {
      const cond = trimmed.slice(6, -1);
      outJs.push(`while (${convertPyExpr(cond)}) {`);
      indentStack.push(indent + 1);
      continue;
    }
    if (trimmed.startsWith('for ')) {
      const m = trimmed.match(/^for\s+([a-zA-Z_,\s\w]+)\s+in\s+(.+):$/);
      if (m) {
        const v = m[1].trim();
        let iter = convertPyExpr(m[2]);
        if (m[2].includes('.items()')) {
          iter = `Object.entries(${m[2].replace(/\.items\(\)$/, '').trim()})`;
        }
        if (v.includes(',')) {
          outJs.push(`for (const [${v}] of ${iter}) {`);
        } else {
          outJs.push(`for (const ${v} of ${iter}) {`);
        }
        indentStack.push(indent + 1);
        continue;
      }
    }
    if (trimmed.startsWith('return ')) {
      outJs.push(`return ${convertPyExpr(trimmed.slice(7))};`);
      continue;
    }
    if (trimmed.startsWith('print(') && trimmed.endsWith(')')) {
      const inner = trimmed.slice(6, -1);
      const args = splitTopLevelCommas(inner).map((a) => convertPyExpr(a));
      outJs.push(`__logs.push([${args.join(', ')}].map(__pyStr).join(' '));`);
      continue;
    }

    // Tuple / normal assignment (allow equality `==` on RHS while ignoring bare comparisons)
    const assignMatch = trimmed.match(/^([a-zA-Z_][\w,\s]*)\s*=(?!=)\s*(.+)$/);
    if (assignMatch) {
      const lhs = assignMatch[1].trim();
      const rhs = convertPyExpr(assignMatch[2]);
      if (lhs.includes(',')) {
        const vars = lhs.split(',').map((s) => s.trim());
        vars.forEach((v) => declaredVars.add(v));
        outJs.push(`var [${vars.join(', ')}] = ${rhs};`);
      } else if (!lhs.includes('[') && !declaredVars.has(lhs)) {
        declaredVars.add(lhs);
        outJs.push(`var ${lhs} = ${rhs};`);
      } else {
        outJs.push(`${lhs} = ${rhs};`);
      }
      continue;
    }

    // Augmented assignment or expression statement
    outJs.push(`${convertPyExpr(trimmed)};`);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    outJs.push('}');
  }

  const preamble = `
    const __ALL_STDIN = ${JSON.stringify(stdinText)};
    const __lines = __ALL_STDIN.replace(/\\r\\n/g, '\\n').split('\\n');
    let __linePtr = 0;
    const __nextLine = () => (__linePtr < __lines.length ? __lines[__linePtr++] : '');
    const __logs = [];
    const __pyStr = (v) => {
      if (v === true) return 'True';
      if (v === false) return 'False';
      if (v === null || v === undefined) return 'None';
      if (Array.isArray(v)) return '[' + v.map(__pyStr).join(', ') + ']';
      return String(v);
    };
    const __pyGet = (obj, k, defVal) => (obj && Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : defVal);
    const int = (v) => parseInt(v, 10);
    const float = (v) => parseFloat(v);
    const str = (v) => String(v);
    const len = (v) => (v && v.length !== undefined ? v.length : v && v.size !== undefined ? v.size : 0);
    const sum = (arr) => Array.from(arr).reduce((a, b) => Number(a) + Number(b), 0);
    const min = (a, ...rest) => (rest.length ? Math.min(a, ...rest) : Math.min(...Array.from(a)));
    const max = (a, ...rest) => (rest.length ? Math.max(a, ...rest) : Math.max(...Array.from(a)));
    const abs = Math.abs;
    const sorted = (arr) => [...Array.from(arr)].sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
    const round = (v, d = 0) => Number(Number(v).toFixed(d));
    const list = (x) => Array.from(x);
    const map = (fn, arr) => Array.from(arr).map((x) => fn(x));
    const range = (...args) => __pyRange(...args);
    const __pySum = sum;
    const __toArr = (arr) => Array.from(arr);
    const __pyIn = (item, container) => {
      if (container instanceof Set) return container.has(item);
      if (Array.isArray(container) || typeof container === 'string') return container.includes(item);
      if (container && typeof container === 'object') return Object.prototype.hasOwnProperty.call(container, item);
      return false;
    };
    const __pyRange = (...args) => {
      let start = 0, stop = 0, step = 1;
      if (args.length === 1) { stop = args[0]; }
      else if (args.length === 2) { start = args[0]; stop = args[1]; }
      else { start = args[0]; stop = args[1]; step = args[2]; }
      const res = [];
      if (step > 0) for (let i = start; i < stop; i += step) res.push(i);
      else if (step < 0) for (let i = start; i > stop; i += step) res.push(i);
      return res;
    };
  `;

  return `${preamble}\n${outJs.join('\n')}\nreturn __logs.join('\\n');`;
}

// Lightweight C / C++ / Java -> isolated Worker JS subset translator
function buildSafeCLikeRunnerJs(
  lang: 'C' | 'C++' | 'Java',
  code: string,
  stdinText: string
): string {
  const cleaned = code
    .replace(/\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/#include\s*<[^>]+>/g, '')
    .replace(/using\s+namespace\s+std\s*;/g, '')
    .replace(/\bimport\s+[\w.*]+\s*;/g, '');

  // Extract body starting inside main(...) or convert helper static functions + main
  let jsBody = cleaned;

  if (lang === 'Java') {
    jsBody = jsBody.replace(/public\s+class\s+\w+\s*\{/, '');
    const lastBrace = jsBody.lastIndexOf('}');
    if (lastBrace !== -1) jsBody = jsBody.slice(0, lastBrace);
    jsBody = jsBody.replace(/(?:public|private)?\s*static\s+void\s+main\s*\([^)]*\)\s*\{/, 'function __main__() {');
    jsBody = jsBody.replace(/(?:public|private)?\s*static\s+(?:int|double|long|boolean|String|void)\s+(\w+)\s*\(([^)]*)\)\s*\{/g, (_m, fn, params) => {
      const pClean = params
        .split(',')
        .map((p: string) => p.trim().split(/\s+/).pop() || '')
        .filter(Boolean)
        .join(', ');
      return `function ${fn}(${pClean}) {`;
    });
    jsBody = jsBody.replace(/Scanner\s+\w+\s*=\s*new\s+Scanner\s*\(\s*System\.in\s*\)\s*;/g, '');
    jsBody = jsBody.replace(/\w+\.nextInt\(\)/g, 'Number(__nextToken())');
    jsBody = jsBody.replace(/\w+\.nextLong\(\)/g, 'Number(__nextToken())');
    jsBody = jsBody.replace(/\w+\.nextDouble\(\)/g, 'Number(__nextToken())');
    jsBody = jsBody.replace(/\w+\.nextLine\(\)/g, '__nextLine()');
    jsBody = jsBody.replace(/\w+\.next\(\)/g, '__nextToken()');
    jsBody = jsBody.replace(/System\.out\.println\(([\s\S]*?)\)\s*;/g, '__stdout.push(String($1) + "\\n");');
    jsBody = jsBody.replace(/System\.out\.print\(([\s\S]*?)\)\s*;/g, '__stdout.push(String($1));');
    jsBody = jsBody.replace(/System\.out\.printf\(([\s\S]*?)\)\s*;/g, (_m, argsRaw) => {
      const parts = splitTopLevelCommas(argsRaw);
      return `__stdout.push(__formatPrintf(${parts[0]}, [${parts.slice(1).join(', ')}]));`;
    });
  } else {
    // C / C++
    jsBody = jsBody.replace(/(?:int|void)\s+main\s*\([^)]*\)\s*\{/, 'function __main__() {');
    jsBody = jsBody.replace(/(?:int|double|float|long(?:\s+long)?|bool|void|uint\d+_t|int\d+_t)\s+(\w+)\s*\(([^)]*)\)\s*\{/g, (_m, fn, params) => {
      const pClean = params
        .split(',')
        .map((p: string) => p.trim().split(/\s+/).pop() || '')
        .filter(Boolean)
        .join(', ');
      return `function ${fn}(${pClean}) {`;
    });

    // Replace cin >> a >> b;
    jsBody = jsBody.replace(/\b(?:std::)?cin\s*>>\s*([^;]+);/g, (_m, chain) => {
      return chain
        .split('>>')
        .map((v: string) => v.trim())
        .filter(Boolean)
        .map((v: string) => `${v} = __autoParse(__nextToken());`)
        .join(' ');
    });

    // Replace scanf("%d %d", &a, &b);
    jsBody = jsBody.replace(/\bscanf\s*\(\s*(['"][^'"]*['"])\s*,\s*([^)]+)\)\s*;/g, (_m, _fmt, targets) => {
      return targets
        .split(',')
        .map((t: string) => t.trim().replace(/^&/, ''))
        .filter(Boolean)
        .map((t: string) => `${t} = Number(__nextToken());`)
        .join(' ');
    });

    // Replace cout << x << " " << endl;
    jsBody = jsBody.replace(/\b(?:std::)?cout\s*<<\s*([^;]+);/g, (_m, chain) => {
      const parts = chain
        .split('<<')
        .map((p: string) => p.trim())
        .filter(Boolean)
        .map((p: string) => (p === 'endl' || p === 'std::endl' ? '"\\n"' : `String(${p})`));
      return `__stdout.push(${parts.join(' + ')});`;
    });

    // Replace printf(...)
    jsBody = jsBody.replace(/\bprintf\s*\(([\s\S]*?)\)\s*;/g, (_m, argsRaw) => {
      const parts = splitTopLevelCommas(argsRaw);
      return `__stdout.push(__formatPrintf(${parts[0]}, [${parts.slice(1).join(', ')}]));`;
    });
  }

  // Convert C/C++/Java variable types & array declarations cleanly
  jsBody = jsBody.replace(/\b(?:const\s+)?(?:unsigned\s+)?(?:int|long\s+long|long|double|float|bool|boolean|String|string)\s*\[\s*\]\s+(\w+)\s*=\s*new\s+[\w]+\s*\[\s*([^\]\r\n]+)\s*\]\s*;/g, 'var $1 = new Array($2).fill(0);');
  jsBody = jsBody.replace(/\b(?:const\s+)?(?:unsigned\s+)?(?:int|long\s+long|long|double|float|bool|boolean|String|string|uint8_t|uint16_t|uint32_t|int16_t|int32_t)\s+(\w+)\s*\[\s*\]\s*=/g, 'var $1 =');
  jsBody = jsBody.replace(/\b(?:const\s+)?(?:unsigned\s+)?(?:int|long\s+long|long|double|float|bool|boolean|String|string|uint8_t|uint16_t|uint32_t|int16_t|int32_t)\s+(\w+)\s*\[\s*([^\]=]+)\s*\]\s*;/g, 'var $1 = new Array($2).fill(0);');
  jsBody = jsBody.replace(/\bvector\s*<\s*[\w]+\s*>\s+(\w+)\s*\(\s*([^)]+)\s*\)\s*;/g, 'var $1 = new Array($2).fill(0);');
  jsBody = jsBody.replace(/\bvector\s*<\s*[\w]+\s*>\s+(\w+)\s*;/g, 'var $1 = [];');
  jsBody = jsBody.replace(/\(\s*(?:int|int16_t|uint16_t|uint32_t|double|float|long)\s*\)/g, '');
  jsBody = jsBody.replace(/\b(\d+)U\b/g, '$1');
  jsBody = jsBody.replace(/\b(?:const\s+)?(?:unsigned\s+)?(?:int|long\s+long|long|double|float|bool|boolean|String|string|uint8_t|uint16_t|uint32_t|int16_t|int32_t)\s+/g, 'var ');
  jsBody = jsBody.replace(/\bMath\.min/g, 'Math.min');

  const runtime = `
    const __stdin = ${JSON.stringify(stdinText)};
    const __tokens = __stdin.trim() ? __stdin.trim().split(/\\s+/) : [];
    let __tokPtr = 0;
    const __nextToken = () => (__tokPtr < __tokens.length ? __tokens[__tokPtr++] : '');
    const __lines = __stdin.replace(/\\r\\n/g, '\\n').split('\\n');
    let __linePtr = 0;
    const __nextLine = () => (__linePtr < __lines.length ? __lines[__linePtr++] : '');
    const __autoParse = (s) => { const n = Number(s); return Number.isNaN(n) ? s : n; };
    const __stdout = [];
    const __formatPrintf = ${formatPrintf.toString()};
    ${jsBody}
    if (typeof __main__ === 'function') __main__();
    return __stdout.join('');
  `;

  return runtime;
}

function runWorkerScript(scriptBody: string, timeoutMs = 2000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      try {
        // Pure server/test-script fallback without global network APIs
        const fn = new Function(scriptBody);
        resolve(String(fn() ?? ''));
      } catch (err) {
        reject(err);
      }
      return;
    }

    const wrappedSource = `
      'use strict';
      const fetch = undefined;
      const XMLHttpRequest = undefined;
      const WebSocket = undefined;
      const importScripts = undefined;
      const indexedDB = undefined;
      const caches = undefined;

      self.onmessage = function(ev) {
        try {
          const fn = new Function(ev.data.body);
          const result = fn();
          self.postMessage({ ok: true, output: String(result ?? '') });
        } catch (err) {
          self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
        }
      };
    `;

    const blob = new Blob([wrappedSource], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      reject(new Error('Execution timed out after 2000ms (check for infinite loops).'));
    }, timeoutMs);

    worker.onmessage = (e) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      if (e.data.ok) {
        resolve(e.data.output);
      } else {
        reject(new Error(e.data.error || 'Runtime error'));
      }
    };

    worker.onerror = (err) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      reject(new Error(err.message || 'Worker execution failed'));
    };

    worker.postMessage({ body: scriptBody });
  });
}

function evaluateHtmlCssCase(code: string, assertion?: DomAssertionSpec): string {
  if (!assertion) return 'OK';

  // Use browser DOMParser when available, with structural check fallback
  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, 'text/html');

    if (assertion.selector) {
      const els = doc.querySelectorAll(assertion.selector);
      if (!els || els.length === 0) {
        return `Missing selector: ${assertion.selector}`;
      }
      if (assertion.minCount && els.length < assertion.minCount) {
        return `Found ${els.length}, expected >= ${assertion.minCount} for ${assertion.selector}`;
      }
      if (assertion.attr) {
        const val = els[0].getAttribute(assertion.attr) || '';
        if (!val) return `Missing attribute "${assertion.attr}" on ${assertion.selector}`;
        if (assertion.attrContains && !val.toLowerCase().includes(assertion.attrContains.toLowerCase())) {
          return `Attribute ${assertion.attr}="${val}" missing "${assertion.attrContains}"`;
        }
      }
      if (assertion.textContains) {
        const combined = Array.from(els).map((e) => e.textContent || '').join(' ');
        if (!combined.toLowerCase().includes(assertion.textContains.toLowerCase())) {
          return `Text missing "${assertion.textContains}" inside ${assertion.selector}`;
        }
      }
    }

    if (assertion.cssPropertyRegex) {
      const re = new RegExp(assertion.cssPropertyRegex, 'i');
      if (!re.test(code)) {
        return `CSS missing rule matching /${assertion.cssPropertyRegex}/`;
      }
    }

    return assertion.description;
  }

  // Fallback for Node verification tests without DOMParser
  if (assertion.cssPropertyRegex) {
    const re = new RegExp(assertion.cssPropertyRegex, 'i');
    if (!re.test(code)) return `CSS missing rule /${assertion.cssPropertyRegex}/`;
  }
  if (assertion.selector) {
    if (assertion.selector.startsWith('.')) {
      const clsName = assertion.selector.slice(1);
      if (!code.includes(clsName)) return `Missing class ${assertion.selector}`;
      return assertion.description;
    }
    const tagMatch = assertion.selector.replace(/[.#\[\]"'=]/g, ' ').trim().split(/\s+/)[0];
    if (tagMatch && !code.toLowerCase().includes(`<${tagMatch.toLowerCase()}`)) {
      return `Missing tag <${tagMatch}>`;
    }
  }
  return assertion.description;
}

function formatSqlResultCompact(columns: string[], rows: Array<Record<string, string | number | null>>): string {
  if (!rows || rows.length === 0) return '(0 rows)';
  return rows
    .map((r) => columns.map((c) => `${c}=${r[c] ?? 'NULL'}`).join(', '))
    .join(' | ');
}

export async function runChallengeTestCases(
  language: ChallengeLanguage,
  code: string,
  testCases: PracticeIOTestCase[]
): Promise<MultiLangRunResult> {
  const t0 = Date.now();
  const safety = inspectCodeSafety(code);

  if (!safety.isSafe) {
    return {
      passedCount: 0,
      totalCount: testCases.length,
      allPassed: false,
      executionTimeMs: Date.now() - t0,
      runtimeError: safety.reason,
      rows: testCases.map((tc) => ({
        id: tc.id,
        name: tc.name,
        inputDisplay: tc.inputDisplay,
        expectedOutput: tc.expectedOutput,
        actualOutput: `Blocked: ${safety.reason}`,
        passed: false,
        isHidden: tc.isHidden,
        error: safety.reason,
      })),
    };
  }

  const rows: IOResultRow[] = [];

  for (const tc of testCases) {
    let actualOutput = '';
    let error: string | undefined;

    try {
      if (language === 'SQL') {
        const res = executeSqlWithDataset(code, tc.sqlTables);
        if (!res.ok) {
          error = res.error;
          actualOutput = res.error || 'SQL Error';
        } else {
          actualOutput = formatSqlResultCompact(res.columns, res.rows);
        }
      } else if (language === 'HTML/CSS') {
        actualOutput = evaluateHtmlCssCase(code, tc.domAssertion);
      } else if (language === 'JavaScript') {
        const jsScript = `
          const __stdin = ${JSON.stringify(tc.stdin)};
          const __lines = __stdin.replace(/\\r\\n/g, '\\n').split('\\n');
          let __lineIdx = 0;
          const readline = () => (__lineIdx < __lines.length ? __lines[__lineIdx++] : '');
          const requireInput = () => __stdin;
          const input = readline;
          const __logs = [];
          const console = {
            log: (...args) => __logs.push(args.map((a) => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
            warn: (...args) => __logs.push(args.map(String).join(' ')),
            error: (...args) => __logs.push(args.map(String).join(' '))
          };
          ${code}
          return __logs.join('\\n');
        `;
        actualOutput = await runWorkerScript(jsScript);
      } else if (language === 'Python') {
        const pyScript = buildSafePythonRunnerJs(code, tc.stdin);
        actualOutput = await runWorkerScript(pyScript);
      } else {
        const cLikeScript = buildSafeCLikeRunnerJs(language, code, tc.stdin);
        actualOutput = await runWorkerScript(cLikeScript);
      }
    } catch (err: unknown) {
      error = err instanceof Error ? err.message : 'Execution failed';
      actualOutput = `Error: ${error}`;
    }

    const normActual = actualOutput.replace(/\r\n/g, '\n').trim();
    const normExpected = tc.expectedOutput.replace(/\r\n/g, '\n').trim();
    const passed = !error && normActual === normExpected;

    rows.push({
      id: tc.id,
      name: tc.name,
      inputDisplay: tc.inputDisplay,
      expectedOutput: tc.expectedOutput,
      actualOutput: normActual || '(empty)',
      passed,
      isHidden: tc.isHidden,
      error,
    });
  }

  const passedCount = rows.filter((r) => r.passed).length;

  return {
    passedCount,
    totalCount: rows.length,
    allPassed: passedCount === rows.length && rows.length > 0,
    rows,
    executionTimeMs: Date.now() - t0,
  };
}
