/**
 * LEARN-2-HIRE 2.0: SAFE CODE EXECUTION GATEWAY (SERVER)
 *
 * Security model:
 * - Never executes untrusted user code via Node `vm`, `eval`, or `child_process` on the server.
 * - First inspects submitted source code with `inspectCodeSafety()` to reject dangerous imports
 *   or network/storage calls.
 * - Next either forwards to an isolated external sandbox (when `CODE_EXECUTION_SANDBOX_URL`
 *   is configured) or returns `CLIENT_SANDBOX_REQUIRED` so the browser runs JS in a Web Worker.
 */

export interface CodeExecutionRequest {
  code: string;
  language: 'javascript' | 'typescript' | 'python' | 'sql';
  challengeId?: string;
  testCases?: Array<{
    id?: string;
    name: string;
    input?: string;
    expectedOutput?: string;
    testExpression?: string;
    isHidden?: boolean;
  }>;
  timeoutMs?: number;
  timeLimitMs?: number;
}

export interface CodeExecutionTestResult {
  name: string;
  passed: boolean;
  durationMs: number;
  executionTimeMs: number;
  message?: string;
  error?: string;
}

export interface CodeExecutionResponse {
  status:
    | 'ACCEPTED'
    | 'PASSED'
    | 'FAILED'
    | 'ERROR'
    | 'SECURITY_VIOLATION'
    | 'TIME_LIMIT_EXCEEDED'
    | 'CLIENT_SANDBOX_REQUIRED'
    | 'UNAVAILABLE';
  engine?: string;
  testCasesPassed: number;
  totalTestCases: number;
  executionTimeMs: number;
  output: string;
  tests: CodeExecutionTestResult[];
  error?: string;
}

/**
 * Static security analyzer to reject hostile payloads before any runner invocation.
 */
export function inspectCodeSafety(code: string): { isSafe: boolean; reason?: string } {
  const dangerousPatterns = [
    /require\s*\(\s*['"](?:child_process|fs|net|http|https|os|vm|worker_threads|cluster)['"]\s*\)/i,
    /\bimport\s+.*from\s+['"](?:child_process|fs|net|http|https|os|vm|worker_threads|node:.*)['"]/i,
    /\bprocess\s*\.\s*(exit|kill|env|binding|mainModule|dlopen)/i,
    /\bglobalThis\s*\.\s*process/i,
    /\bconstructor\s*\.\s*constructor/i,
    /__dirname/i,
    /__filename/i,
    /\bfetch\s*\(/i,
    /\bXMLHttpRequest\b/i,
    /\bWebSocket\b/i,
    /\bimportScripts\b/i,
    /\blocalStorage\b/i,
    /\bsessionStorage\b/i,
    /\bdocument\s*\./i,
    /\bwindow\s*\./i,
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(code)) {
      return {
        isSafe: false,
        reason:
          'Restricted security boundary: Network calls, DOM/storage access, and host runtime primitives are disallowed in sandboxed execution.',
      };
    }
  }

  return { isSafe: true };
}

/**
 * Server gateway: validates code safety and forwards to configured isolated remote sandbox
 * or instructs the browser to use its isolated Web Worker sandbox for JS/TS.
 */
export async function executeCodeSafely(req: CodeExecutionRequest): Promise<CodeExecutionResponse> {
  const startTime = Date.now();
  const safety = inspectCodeSafety(req.code);

  if (!safety.isSafe) {
    return {
      status: 'SECURITY_VIOLATION',
      engine: 'l2h-static-guard',
      testCasesPassed: 0,
      totalTestCases: req.testCases?.length || 1,
      executionTimeMs: Date.now() - startTime,
      output: `SECURITY VIOLATION: ${safety.reason}`,
      tests: [],
      error: safety.reason,
    };
  }

  const externalRunnerUrl = process.env.CODE_EXECUTION_SANDBOX_URL?.trim();
  if (externalRunnerUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Math.min(req.timeoutMs || 4000, 5000));
      const res = await fetch(externalRunnerUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.CODE_EXECUTION_SANDBOX_TOKEN
            ? { Authorization: `Bearer ${process.env.CODE_EXECUTION_SANDBOX_TOKEN}` }
            : {}),
        },
        body: JSON.stringify(req),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.ok) {
        return (await res.json()) as CodeExecutionResponse;
      }
    } catch (err: unknown) {
      return {
        status: 'UNAVAILABLE',
        engine: 'external-sandbox',
        testCasesPassed: 0,
        totalTestCases: req.testCases?.length || 1,
        executionTimeMs: Date.now() - startTime,
        output: '',
        tests: [],
        error: err instanceof Error ? err.message : 'External sandbox unreachable.',
      };
    }
  }

  if (req.language === 'javascript' || req.language === 'typescript') {
    return {
      status: 'CLIENT_SANDBOX_REQUIRED',
      engine: 'browser-web-worker',
      testCasesPassed: 0,
      totalTestCases: req.testCases?.length || 1,
      executionTimeMs: Date.now() - startTime,
      output: 'Server execution disabled for security; execute inside isolated browser Web Worker.',
      tests: [],
    };
  }

  return {
    status: 'UNAVAILABLE',
    engine: 'unconfigured',
    testCasesPassed: 0,
    totalTestCases: req.testCases?.length || 1,
    executionTimeMs: Date.now() - startTime,
    output: `No isolated ${req.language.toUpperCase()} runner configured. Set CODE_EXECUTION_SANDBOX_URL on the server for remote ${req.language} execution.`,
    tests: [],
    error: `Server-side ${req.language} execution requires CODE_EXECUTION_SANDBOX_URL.`,
  };
}
