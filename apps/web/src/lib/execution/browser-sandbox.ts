'use client';

/**
 * Client-side isolated Web Worker sandbox for JavaScript coding practice.
 *
 * Why a Web Worker?
 * Running user code inside a temporary browser Web Worker prevents untrusted code from
 * touching the Next.js server, DOM, localStorage, or network APIs, while allowing a hard
 * timeout (`worker.terminate()`) if the user accidentally writes an infinite loop.
 */
import {
  CodeExecutionRequest,
  CodeExecutionResponse,
  CodeExecutionTestResult,
  inspectCodeSafety,
} from './sandbox-service';

/**
 * Isolated browser Web Worker sandbox for JavaScript practice challenges.
 * Runs user code in an ephemeral Worker with shadowed network/storage globals
 * and enforces hard termination on timeout (no Node server code execution).
 */
export async function executeInBrowserWorker(
  req: CodeExecutionRequest
): Promise<CodeExecutionResponse> {
  const startTime = Date.now();
  const safety = inspectCodeSafety(req.code);

  if (!safety.isSafe) {
    return {
      status: 'SECURITY_VIOLATION',
      engine: 'browser-web-worker',
      testCasesPassed: 0,
      totalTestCases: req.testCases?.length || 1,
      executionTimeMs: Date.now() - startTime,
      output: `SECURITY VIOLATION: ${safety.reason}`,
      tests: [],
      error: safety.reason,
    };
  }

  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    return {
      status: 'UNAVAILABLE',
      engine: 'browser-web-worker',
      testCasesPassed: 0,
      totalTestCases: req.testCases?.length || 1,
      executionTimeMs: Date.now() - startTime,
      output: '',
      tests: [],
      error: 'Web Worker sandbox is only available in browser environments.',
    };
  }

  const timeoutMs = Math.min(req.timeoutMs || 2500, 3500);
  const testCases =
    req.testCases && req.testCases.length > 0
      ? req.testCases
      : [{ name: 'Syntax and module execution test', testExpression: 'true' }];

  const workerSource = `
    'use strict';
    const selfPost = self.postMessage.bind(self);
    // Shadow network & worker globals to isolate execution context
    const fetch = undefined;
    const XMLHttpRequest = undefined;
    const WebSocket = undefined;
    const importScripts = undefined;
    const indexedDB = undefined;
    const caches = undefined;

    self.onmessage = function(event) {
      const { code, testCases } = event.data;
      const logs = [];
      const origConsole = {
        log: (...args) => logs.push(args.map(String).join(' ')),
        warn: (...args) => logs.push('[WARN] ' + args.map(String).join(' ')),
        error: (...args) => logs.push('[ERROR] ' + args.map(String).join(' ')),
      };

      const tests = [];
      let passedCount = 0;

      try {
        // Evaluate student code + test assertions in one lexical scope inside the isolated worker
        const runner = new Function('console', 'testCases', code + '\\n' + \`
          const __results = [];
          for (const tc of testCases) {
            const t0 = Date.now();
            try {
              const expr = tc.testExpression || tc.input || 'true';
              const val = eval(expr);
              const passed = tc.expectedOutput !== undefined
                ? String(val).trim() === String(tc.expectedOutput).trim()
                : Boolean(val);
              const dt = Date.now() - t0;
              __results.push({
                name: tc.name,
                passed,
                durationMs: dt,
                executionTimeMs: dt,
                message: passed ? undefined : 'Assertion failed: got ' + String(val) + ', expected ' + String(tc.expectedOutput ?? true),
                error: passed ? undefined : 'Assertion failed: got ' + String(val)
              });
            } catch (err) {
              const dt = Date.now() - t0;
              __results.push({
                name: tc.name,
                passed: false,
                durationMs: dt,
                executionTimeMs: dt,
                message: err && err.message ? err.message : 'Test case threw an error',
                error: err && err.message ? err.message : 'Test case threw an error'
              });
            }
          }
          return __results;
        \`);

        const results = runner(origConsole, testCases);
        for (const r of results) {
          if (r.passed) passedCount++;
          tests.push(r);
        }

        selfPost({
          status: passedCount === testCases.length ? 'ACCEPTED' : 'FAILED',
          testCasesPassed: passedCount,
          totalTestCases: testCases.length,
          output: logs.join('\\n'),
          tests,
        });
      } catch (err) {
        selfPost({
          status: 'ERROR',
          testCasesPassed: 0,
          totalTestCases: testCases.length,
          output: logs.join('\\n'),
          tests: [],
          error: err && err.message ? err.message : 'Syntax or runtime error',
        });
      }
    };
  `;

  return await new Promise<CodeExecutionResponse>((resolve) => {
    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    const worker = new Worker(blobUrl);

    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(blobUrl);
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'TIME_LIMIT_EXCEEDED',
        engine: 'browser-web-worker',
        testCasesPassed: 0,
        totalTestCases: testCases.length,
        executionTimeMs: Date.now() - startTime,
        output: 'Time Limit Exceeded: Execution exceeded wall-time bound.',
        tests: [],
        error: 'Time Limit Exceeded',
      });
    }, timeoutMs);

    worker.onmessage = (e: MessageEvent) => {
      if (settled) return;
      settled = true;
      cleanup();
      const payload = e.data as {
        status: CodeExecutionResponse['status'];
        testCasesPassed: number;
        totalTestCases: number;
        output: string;
        tests: CodeExecutionTestResult[];
        error?: string;
      };
      resolve({
        ...payload,
        engine: 'browser-web-worker',
        executionTimeMs: Date.now() - startTime,
      });
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        status: 'ERROR',
        engine: 'browser-web-worker',
        testCasesPassed: 0,
        totalTestCases: testCases.length,
        executionTimeMs: Date.now() - startTime,
        output: '',
        tests: [],
        error: err.message || 'Worker execution error',
      });
    };

    worker.postMessage({ code: req.code, testCases });
  });
}
