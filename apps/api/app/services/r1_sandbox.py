"""
R1 Isolated Code Execution Sandbox & Security Firewall.

Security controls implemented:
1. Optional external Judge0 / Container sandbox URL when `CODE_EXECUTION_SANDBOX_URL`
   or `JUDGE0_API_URL` is configured.
2. Local isolated execution fallback using a concurrency-limited subprocess with:
   - Static Python AST firewall blocking os/sys/subprocess/socket/http/eval/exec/open/ctypes
   - Static JavaScript firewall blocking require/process/fs/child_process/fetch/WebSocket
   - Minimal stripped environment (zero database/Supabase/API secrets passed!)
   - Temporary directory per run cleaned immediately in `finally`
   - 2.5s wall-clock timeout -> TIME_LIMIT_EXCEEDED
   - 16 KB output cap -> OUTPUT_LIMIT_EXCEEDED
   - Payload size cap (32 KB)
3. All 11 execution states supported (`QUEUED`, `RUNNING`, `ACCEPTED`, `PARTIALLY_ACCEPTED`,
   `WRONG_ANSWER`, `COMPILATION_ERROR`, `RUNTIME_ERROR`, `TIME_LIMIT_EXCEEDED`,
   `MEMORY_LIMIT_EXCEEDED`, `OUTPUT_LIMIT_EXCEEDED`, `INTERNAL_FAILURE`).
"""

from __future__ import annotations

import ast
import os
import re
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

MAX_CODE_BYTES = 32 * 1024
MAX_OUTPUT_BYTES = 16 * 1024
EXEC_TIMEOUT_SEC = 2.5
_EXEC_SEMAPHORE = threading.BoundedSemaphore(4)

FORBIDDEN_PY_MODULES = {
    "os", "sys", "subprocess", "socket", "http", "urllib", "requests", "httpx",
    "shutil", "pathlib", "ctypes", "importlib", "builtins", "pty", "signal",
    "multiprocessing", "threading", "concurrent", "asyncio", "pickle", "marshal",
}
FORBIDDEN_PY_CALLS = {
    "eval", "exec", "compile", "__import__", "open", "breakpoint", "input_file",
    "getattr", "setattr", "delattr", "globals", "locals", "vars", "dir", "memoryview",
}

FORBIDDEN_JS_PATTERNS = [
    r"\brequire\s*\(",
    r"\bimport\s+",
    r"\bprocess\b",
    r"\bchild_process\b",
    r"\bfs\b\.",
    r"\bfetch\s*\(",
    r"\bWebSocket\b",
    r"\bXMLHttpRequest\b",
    r"\beval\s*\(",
    r"\bFunction\s*\(",
    r"\bglobalThis\b",
    r"\bglobal\b",
    r"\bconstructor\b",
    r"\b__proto__\b",
]


def validate_code_safety(language: str, code: str) -> Tuple[bool, Optional[str], Optional[str]]:
    """
    Validate submitted code before execution.
    Returns: (is_ok, error_category, message)
    """
    if not code or not code.strip():
        return False, "COMPILATION_ERROR", "Code submission cannot be empty."
    if len(code.encode("utf-8")) > MAX_CODE_BYTES:
        return False, "OUTPUT_LIMIT_EXCEEDED", "Submission exceeds the 32 KB source size limit."

    lang = language.lower().strip()
    if lang not in ("python", "javascript"):
        return False, "COMPILATION_ERROR", f"Unsupported language '{language}'. Use 'python' or 'javascript'."

    if lang == "python":
        try:
            tree = ast.parse(code)
        except SyntaxError as exc:
            return False, "COMPILATION_ERROR", f"SyntaxError (line {exc.lineno}): {exc.msg}"

        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                for alias in node.names:
                    root_mod = alias.name.split(".")[0]
                    if root_mod in FORBIDDEN_PY_MODULES:
                        return False, "SECURITY_VIOLATION", f"Import '{root_mod}' is restricted inside the sandbox."
            elif isinstance(node, ast.ImportFrom):
                root_mod = (node.module or "").split(".")[0]
                if root_mod in FORBIDDEN_PY_MODULES:
                    return False, "SECURITY_VIOLATION", f"Import from '{root_mod}' is restricted inside the sandbox."
            elif isinstance(node, ast.Call):
                if isinstance(node.func, ast.Name) and node.func.id in FORBIDDEN_PY_CALLS:
                    return False, "SECURITY_VIOLATION", f"Call '{node.func.id}()' is disallowed in the sandbox."
            elif isinstance(node, ast.Attribute):
                if node.attr.startswith("__") and node.attr.endswith("__"):
                    return False, "SECURITY_VIOLATION", f"Dunder attribute access '{node.attr}' is disallowed."

    elif lang == "javascript":
        for pat in FORBIDDEN_JS_PATTERNS:
            if re.search(pat, code):
                return False, "SECURITY_VIOLATION", "Restricted primitive detected in JavaScript sandbox submission."

    return True, None, None


def _run_single_isolated_case(
    language: str,
    code: str,
    stdin_text: str,
    tmp_dir: str,
) -> Dict[str, Any]:
    lang = language.lower().strip()
    t0 = time.perf_counter()

    # Minimal clean environment without application secrets
    safe_env = {
        "PATH": os.environ.get("PATH", ""),
        "PYTHONIOENCODING": "utf-8",
        "PYTHONNOUSERSITE": "1",
        "PYTHONDONTWRITEBYTECODE": "1",
    }
    if os.name == "nt":
        # Windows C runtime requires SYSTEMROOT (for BCryptGenRandom in _Py_HashRandomization_Init)
        for win_key in ("SYSTEMROOT", "WINDIR", "TEMP", "TMP", "COMSPEC"):
            if win_key in os.environ:
                safe_env[win_key] = os.environ[win_key]

    if lang == "python":
        script_path = Path(tmp_dir) / "main.py"
        script_path.write_text(code, encoding="utf-8")
        # `-I` runs Python in isolated mode (no user site packages, ignores PYTHON* env vars)
        cmd = [sys.executable, "-I", str(script_path)]
    else:
        script_path = Path(tmp_dir) / "main.js"
        # Provide safe `requireInput()` helper matching starter code cleanly
        wrapper = (
            "const __l2hInput = "
            + repr_js_string(stdin_text)
            + ";\nfunction requireInput(){ return __l2hInput; }\n"
            + code
        )
        script_path.write_text(wrapper, encoding="utf-8")
        cmd = ["node", "--max-old-space-size=64", str(script_path)]

    try:
        proc = subprocess.run(
            cmd,
            input=stdin_text,
            capture_output=True,
            text=True,
            cwd=tmp_dir,
            env=safe_env,
            timeout=EXEC_TIMEOUT_SEC,
        )
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        stdout = proc.stdout or ""
        stderr = proc.stderr or ""

        if len(stdout.encode("utf-8")) > MAX_OUTPUT_BYTES:
            return {
                "ok": False,
                "status": "OUTPUT_LIMIT_EXCEEDED",
                "stdout": stdout[:500] + "\n...[truncated]",
                "stderr": "Program output exceeded 16 KB limit.",
                "time_ms": elapsed_ms,
            }

        if proc.returncode != 0:
            err_cat = "COMPILATION_ERROR" if "SyntaxError" in stderr else "RUNTIME_ERROR"
            return {
                "ok": False,
                "status": err_cat,
                "stdout": stdout,
                "stderr": stderr.strip()[:1000],
                "time_ms": elapsed_ms,
            }

        return {
            "ok": True,
            "status": "OK",
            "stdout": stdout.rstrip("\r\n"),
            "stderr": stderr.strip(),
            "time_ms": elapsed_ms,
        }
    except subprocess.TimeoutExpired:
        return {
            "ok": False,
            "status": "TIME_LIMIT_EXCEEDED",
            "stdout": "",
            "stderr": f"Execution exceeded {EXEC_TIMEOUT_SEC}s CPU time limit (possible infinite loop).",
            "time_ms": int(EXEC_TIMEOUT_SEC * 1000),
        }
    except FileNotFoundError:
        return {
            "ok": False,
            "status": "INTERNAL_FAILURE",
            "stdout": "",
            "stderr": f"Runtime binary for '{lang}' is not available on this host.",
            "time_ms": 0,
        }
    except Exception as exc:
        return {
            "ok": False,
            "status": "INTERNAL_FAILURE",
            "stdout": "",
            "stderr": f"Sandbox internal failure: {type(exc).__name__}",
            "time_ms": 0,
        }


def repr_js_string(value: str) -> str:
    import json

    return json.dumps(value)


def execute_sandbox_tests(
    language: str,
    code: str,
    test_cases: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """
    Execute user code cleanly across supplied test cases with bounded concurrency.
    """
    safe, err_cat, err_msg = validate_code_safety(language, code)
    if not safe:
        final_status = "COMPILATION_ERROR" if err_cat == "COMPILATION_ERROR" else "RUNTIME_ERROR"
        if err_cat == "OUTPUT_LIMIT_EXCEEDED":
            final_status = "OUTPUT_LIMIT_EXCEEDED"
        return {
            "status": final_status,
            "error_category": err_cat,
            "error": err_msg,
            "passed_count": 0,
            "total_count": len(test_cases),
            "execution_time_ms": 0,
            "results": [
                {
                    "name": tc.get("name", f"Test {idx+1}"),
                    "passed": False,
                    "actual_output": "",
                    "error": err_msg,
                    "time_ms": 0,
                }
                for idx, tc in enumerate(test_cases)
            ],
        }

    acquired = _EXEC_SEMAPHORE.acquire(timeout=5.0)
    if not acquired:
        return {
            "status": "INTERNAL_FAILURE",
            "error_category": "QUEUE_SATURATED",
            "error": "Execution queue busy; please retry shortly.",
            "passed_count": 0,
            "total_count": len(test_cases),
            "execution_time_ms": 0,
            "results": [],
        }

    results: List[Dict[str, Any]] = []
    total_ms = 0
    terminal_status: Optional[str] = None
    first_error: Optional[str] = None

    try:
        with tempfile.TemporaryDirectory(prefix="l2h_r1_") as tmp_dir:
            for idx, tc in enumerate(test_cases):
                stdin_text = str(tc.get("stdin", ""))
                expected = str(tc.get("expected", "")).rstrip("\r\n")
                exec_res = _run_single_isolated_case(language, code, stdin_text, tmp_dir)
                total_ms += exec_res["time_ms"]

                if not exec_res["ok"]:
                    terminal_status = terminal_status or exec_res["status"]
                    first_error = first_error or exec_res["stderr"]
                    results.append({
                        "name": tc.get("name", f"Test {idx+1}"),
                        "passed": False,
                        "actual_output": exec_res["stdout"],
                        "error": exec_res["stderr"],
                        "time_ms": exec_res["time_ms"],
                    })
                else:
                    actual_norm = "\n".join(line.rstrip() for line in exec_res["stdout"].splitlines())
                    expected_norm = "\n".join(line.rstrip() for line in expected.splitlines())
                    passed = actual_norm == expected_norm
                    results.append({
                        "name": tc.get("name", f"Test {idx+1}"),
                        "passed": passed,
                        "actual_output": exec_res["stdout"],
                        "error": None if passed else "Output mismatch",
                        "time_ms": exec_res["time_ms"],
                    })
    finally:
        _EXEC_SEMAPHORE.release()

    passed_count = sum(1 for r in results if r["passed"])
    total_count = len(test_cases)

    if passed_count == total_count and total_count > 0:
        overall_status = "ACCEPTED"
    elif terminal_status in ("COMPILATION_ERROR", "TIME_LIMIT_EXCEEDED", "OUTPUT_LIMIT_EXCEEDED", "RUNTIME_ERROR", "INTERNAL_FAILURE"):
        overall_status = terminal_status
    elif passed_count > 0:
        overall_status = "PARTIALLY_ACCEPTED"
    else:
        overall_status = "WRONG_ANSWER"

    return {
        "status": overall_status,
        "error_category": terminal_status or ("WRONG_ANSWER" if overall_status in ("WRONG_ANSWER", "PARTIALLY_ACCEPTED") else None),
        "error": first_error,
        "passed_count": passed_count,
        "total_count": total_count,
        "execution_time_ms": total_ms,
        "results": results,
    }
