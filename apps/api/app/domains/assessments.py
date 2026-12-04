from fastapi import APIRouter, Query
from typing import List, Dict, Any, Optional
from uuid import UUID
from datetime import datetime
from app.schemas.domain_schemas import QuestionRead, DifficultyLevel, QuestionType, AssessmentSubmission, CandidateEntryLevel

router = APIRouter(prefix="/assessments", tags=["Assessments"])

BACKEND_QUESTION_BANK = [
    {
        "id": UUID("70000000-0000-0000-0000-000000000001"),
        "skill_id": UUID("40000000-0000-0000-0000-000000000001"),
        "topic": "JavaScript Fundamentals",
        "difficulty": DifficultyLevel.L1,
        "question_type": QuestionType.MCQ,
        "prompt": "Which HTTP status code indicates a resource was successfully created on the server?",
        "options": ["200 OK", "201 Created", "204 No Content", "301 Moved Permanently"],
        "correct_answer": "201 Created",
        "concept_tested": "HTTP Semantics",
    },
    {
        "id": UUID("70000000-0000-0000-0000-000000000002"),
        "skill_id": UUID("40000000-0000-0000-0000-000000000001"),
        "topic": "Lexical Scope & Closures",
        "difficulty": DifficultyLevel.L2,
        "question_type": QuestionType.MCQ,
        "prompt": "What happens when an inner function retains access to variables of an outer function after the outer function returns?",
        "options": [
            "ReferenceError: variable is garbage collected",
            "The inner function retains access via lexical scope (Closure)",
            "undefined",
            "SyntaxError",
        ],
        "correct_answer": "The inner function retains access via lexical scope (Closure)",
        "concept_tested": "Lexical Environment and Scoping",
    },
    {
        "id": UUID("70000000-0000-0000-0000-000000000003"),
        "skill_id": UUID("40000000-0000-0000-0000-000000000004"),
        "topic": "Relational Databases",
        "difficulty": DifficultyLevel.L3,
        "question_type": QuestionType.MCQ,
        "prompt": "Which PostgreSQL clause filters grouped rows after aggregate functions like COUNT() have been computed?",
        "options": ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
        "correct_answer": "HAVING",
        "concept_tested": "SQL Aggregation Filtering",
    },
]


@router.get("/questions/next", response_model=List[QuestionRead])
async def get_next_questions(
    role_id: UUID,
    entry_level: Optional[CandidateEntryLevel] = Query(None, description="Candidate entry calibration level"),
    difficulty: DifficultyLevel = DifficultyLevel.L2,
    count: int = Query(default=5, ge=1, le=25),
):
    """Select non-repetitive assessment questions tailored to entry level and difficulty."""
    calibrated = difficulty
    if entry_level == CandidateEntryLevel.BEGINNER:
        calibrated = DifficultyLevel.L1
    elif entry_level == CandidateEntryLevel.PROFESSIONAL:
        calibrated = DifficultyLevel.L3

    matched = [q for q in BACKEND_QUESTION_BANK if q["difficulty"] == calibrated] or BACKEND_QUESTION_BANK
    return [
        QuestionRead(
            id=q["id"],
            skill_id=q["skill_id"],
            topic=q["topic"],
            difficulty=q["difficulty"],
            question_type=q["question_type"],
            prompt=q["prompt"],
            options=q["options"],
            concept_tested=q["concept_tested"],
            source_type="LEARN_2_HIRE_ORIGINAL",
            quality_score=4.9,
        )
        for q in matched[:count]
    ]


@router.post("/submit")
async def submit_assessment(payload: AssessmentSubmission):
    """Evaluate submitted answers against stored answer keys."""
    answer_key = {str(q["id"]): q["correct_answer"] for q in BACKEND_QUESTION_BANK}
    total = len(payload.answers)
    correct = 0
    for ans in payload.answers:
        expected = answer_key.get(str(ans.question_id))
        if expected is not None and ans.user_answer == expected:
            correct += 1

    score = round((correct / total) * 100.0, 1) if total > 0 else 0.0
    return {
        "status": "success",
        "attempt_id": payload.attempt_id,
        "total_questions": total,
        "correct_count": correct,
        "score": score,
        "passed": score >= 60.0 and total > 0,
        "evaluated_at": datetime.utcnow(),
    }


@router.post("/execute-code")
async def execute_code_payload(payload: Dict[str, Any]):
    """
    Static security guard only. Untrusted student code is NEVER executed on the Python backend server.
    """
    code = str(payload.get("code", ""))
    forbidden = ["import os", "import sys", "subprocess", "exec(", "eval(", "open(", "fs.unlink"]
    for f in forbidden:
        if f in code:
            return {
                "status": "SECURITY_VIOLATION",
                "error": f"Blocked forbidden operation: '{f}'",
                "test_cases_passed": 0,
                "total_test_cases": 0,
                "execution_time_ms": 0.0,
            }

    return {
        "status": "CLIENT_SANDBOX_REQUIRED",
        "execution_time_ms": 0.0,
        "output": "Server-side execution disabled by security policy; run JS/TS in isolated browser Web Worker.",
        "test_cases_passed": 0,
        "total_test_cases": 0,
    }
