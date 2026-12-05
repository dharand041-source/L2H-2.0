/**
 * LEARN-2-HIRE 2.0: INTERVIEW INTELLIGENCE & DYNAMIC FOLLOW-UP ENGINE
 * Generates structured interview turns, contextual follow-ups, and rubric scoring.
 */

import { InterviewTurn } from './question-types';
import { getCareerBySlug } from '../data/careers-data';

/**
 * Generates an initial interview question set for a target career role.
 */
export function getInitialInterviewQuestions(
  roleSlug: string,
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT' = 'INTERMEDIATE'
): InterviewTurn[] {
  const role = getCareerBySlug(roleSlug);
  const roleTitle = role ? role.title : 'Full-Stack Developer';
  const topics = role?.interviewTopics && role.interviewTopics.length > 0
    ? role.interviewTopics
    : ['System Architecture', 'Production Reliability', 'Security & Scale'];

  const t1 = topics[0] || 'Core Architecture';
  const t2 = topics[1] || topics[0] || 'System Design';

  if (role?.track === 'NON_TECHNICAL' || roleSlug.includes('product') || roleSlug.includes('marketing') || roleSlug.includes('talent')) {
    if (difficulty === 'BEGINNER') {
      return [
        {
          id: `int-tech-1-${roleSlug}-beg`,
          stage: 'TECHNICAL',
          questionText: `As an aspiring ${roleTitle}, what are the fundamental concepts behind ${t1}, and how do you apply them in basic day-to-day tasks?`,
          expectedConcepts: ['Foundational concepts', 'KPI basics', 'Team communication', 'Iterative prioritization'],
        },
        {
          id: `int-sys-2-${roleSlug}-beg`,
          stage: 'SYSTEM_DESIGN',
          questionText: `Walk through how you organize and execute a project related to ${t2} when given clear requirements and team guidance.`,
          expectedConcepts: ['Task breakdown', 'Time management', 'Clear milestones', 'Quality checks'],
        },
        {
          id: `int-beh-3-${roleSlug}-beg`,
          stage: 'BEHAVIORAL',
          questionText: `Tell me about a time you received constructive feedback on a project. How did you adapt your approach and implement the suggestions?`,
          expectedConcepts: ['STAR method: Situation & Task', 'Receptiveness to feedback', 'Action taken', 'Growth outcome'],
        },
      ];
    }

    return [
      {
        id: `int-tech-1-${roleSlug}`,
        stage: 'TECHNICAL',
        questionText: `As a ${roleTitle}, how do you approach ${t1}? Walk through the exact methodologies, frameworks, and metrics you rely on when evaluating trade-offs.`,
        expectedConcepts: ['Evidence-based decision making', 'KPI / Metric definition', 'Stakeholder alignment', 'Iterative prioritization'],
      },
      {
        id: `int-sys-2-${roleSlug}`,
        stage: 'SYSTEM_DESIGN',
        questionText: `Describe how you would design a scalable strategy around ${t2} when facing ambiguous requirements, tight cross-functional constraints, and competing deadlines.`,
        expectedConcepts: ['Structured discovery framework', 'Risk mitigation', 'Clear milestone tracking', 'Outcome validation'],
      },
      {
        id: `int-beh-3-${roleSlug}`,
        stage: 'BEHAVIORAL',
        questionText: `Tell me about a time you had to persuade senior stakeholders or cross-functional team members to adopt a difficult strategy. How did you structure your argument and navigate pushback?`,
        expectedConcepts: ['STAR method: Situation & Task', 'Data and qualitative evidence', 'Consensus building', 'Measurable business outcome'],
      },
    ];
  }

  // Technical Track
  if (difficulty === 'BEGINNER') {
    return [
      {
        id: `int-tech-1-${roleSlug}-beg`,
        stage: 'TECHNICAL',
        questionText: `From a foundational perspective in ${roleTitle}, how do you explain the core concepts of ${t1}? What basic patterns or principles should every junior engineer master?`,
        expectedConcepts: [
          t1,
          'Core syntax and mechanics',
          'Basic error handling',
          'Code readability and standards',
        ],
      },
      {
        id: `int-sys-2-${roleSlug}-beg`,
        stage: 'SYSTEM_DESIGN',
        questionText: `How would you structure a clean, maintainable module focusing on ${t2} for a single-service application with straightforward requirements?`,
        expectedConcepts: [
          t2,
          'Modular code structure',
          'Data validation',
          'Separation of concerns',
        ],
      },
      {
        id: `int-beh-3-${roleSlug}-beg`,
        stage: 'BEHAVIORAL',
        questionText: `Tell me about a time you encountered a technical concept you didn't understand while learning ${roleTitle}. How did you approach researching and mastering it?`,
        expectedConcepts: [
          'STAR method: Situation & Task',
          'Documentation & research',
          'Hands-on experimentation',
          'Learned takeaway',
        ],
      },
    ];
  }

  if (difficulty === 'EXPERT') {
    return [
      {
        id: `int-tech-1-${roleSlug}-exp`,
        stage: 'TECHNICAL',
        questionText: `As a principal authority in ${roleTitle}, how do you design governance, security boundaries, and protocol-level abstractions around ${t1}? How do you balance extreme scale with developer ergonomics?`,
        expectedConcepts: [
          t1,
          'Event loop non-blocking I/O',
          'Worker threads or background queue',
          'Connection pooling',
          'Zero Trust & security boundaries',
          'Observability and SLIs/SLOs',
        ],
      },
      {
        id: `int-sys-2-${roleSlug}-exp`,
        stage: 'SYSTEM_DESIGN',
        questionText: `Architect a global, multi-region distributed ecosystem addressing ${t2} with strict latency SLOs, cross-region replication consistency, and automated disaster recovery.`,
        expectedConcepts: [
          t2,
          'Decoupled modular architecture',
          'Fault isolation & recovery',
          'Cache-aside with Redis',
          'Distributed consensus & replication',
          'Automated failover',
        ],
      },
      {
        id: `int-beh-3-${roleSlug}-exp`,
        stage: 'BEHAVIORAL',
        questionText: `Tell me about a time you drove a company-wide architectural overhaul or cultural engineering shift. How did you align conflicting VP/C-level stakeholders and navigate systemic resistance?`,
        expectedConcepts: [
          'STAR method: Situation & Task',
          'Executive stakeholder alignment',
          'Risk mitigation and phased rollout',
          'Measurable organizational outcome',
        ],
      },
    ];
  }

  return [
    {
      id: `int-tech-1-${roleSlug}`,
      stage: 'TECHNICAL',
      questionText: `In an enterprise ${roleTitle} environment, how do you architect solutions around ${t1}? What edge cases, failure modes, and performance trade-offs do you account for?`,
      expectedConcepts: [
        t1,
        'Event loop non-blocking I/O',
        'Worker threads or background queue',
        'Connection pooling',
        'Error handling & resilience',
        'Performance / latency trade-offs',
      ],
    },
    {
      id: `int-sys-2-${roleSlug}`,
      stage: 'SYSTEM_DESIGN',
      questionText: `Imagine you need to design an enterprise system focusing on ${t2} that must handle rapid scale and high availability. How do you partition responsibilities and ensure resilience against single points of failure?`,
      expectedConcepts: [
        t2,
        'Decoupled modular architecture',
        'Fault isolation & recovery',
        'Cache-aside with Redis',
        'Database pessimistic/optimistic locking',
        'Security & access control',
      ],
    },
    {
      id: `int-beh-3-${roleSlug}`,
      stage: 'BEHAVIORAL',
      questionText: `Tell me about a time you diagnosed a severe production failure or architectural blocker in ${roleTitle} work. What telemetry or diagnostic tools did you use to find the root cause, and how did you resolve it?`,
      expectedConcepts: [
        'STAR method: Situation & Task',
        'Action with root cause analysis',
        'Metrics and profiling telemetry',
        'Result with post-mortem',
        'Automated regression safeguards',
      ],
    },
  ];
}

/**
 * Dynamically synthesizes a deep contextual follow-up question based on the candidate's answer
 * and the previous question's architectural context.
 */
export function generateContextualFollowUp(
  previousQuestion: InterviewTurn,
  candidateAnswer: string
): InterviewTurn {
  const answerLower = (candidateAnswer || '').toLowerCase();

  // Pattern A: Mentioned Caching / Redis
  if (answerLower.includes('cache') || answerLower.includes('redis') || answerLower.includes('memcached')) {
    return {
      id: `int-fu-cache-${Date.now()}`,
      stage: 'FOLLOW_UP',
      questionText: 'You mentioned using caching. When scaling this across multiple microservice replicas, how do you handle cache invalidation during database write mutations, and what strategy prevents a cache stampede (thundering herd) when a key expires?',
      expectedConcepts: ['TTL jittering', 'Mutex/distributed locking on cache miss', 'Write-through vs Cache-aside', 'CDC (Change Data Capture)'],
    };
  }

  // Pattern B: Mentioned Database / SQL / Locking
  if (answerLower.includes('database') || answerLower.includes('lock') || answerLower.includes('postgres') || answerLower.includes('sql') || answerLower.includes('transaction')) {
    return {
      id: `int-fu-db-${Date.now()}`,
      stage: 'FOLLOW_UP',
      questionText: 'Regarding your database strategy, what isolation level would you specify for concurrent financial or booking transactions, and how does your architecture prevent deadlocks when multiple transactions update related rows in different orders?',
      expectedConcepts: ['Serializable or Repeatable Read', 'Deterministic resource lock ordering', 'Transaction retry loops with backoff', 'MVCC snapshots'],
    };
  }

  // Pattern C: Mentioned Microservices / Queues / Async
  if (answerLower.includes('queue') || answerLower.includes('kafka') || answerLower.includes('rabbit') || answerLower.includes('event') || answerLower.includes('async')) {
    return {
      id: `int-fu-queue-${Date.now()}`,
      stage: 'FOLLOW_UP',
      questionText: 'With asynchronous message queues in place, what happens if a downstream consumer crashes mid-processing? How do you guarantee at-least-once delivery without creating duplicate business records?',
      expectedConcepts: ['Message acknowledgements (ACK/NACK)', 'Dead-Letter Queues (DLQ)', 'Consumer idempotency keying', 'Exponential retry backoff'],
    };
  }

  // Pattern D: Default Deep-Dive Trade-off Follow-up
  return {
    id: `int-fu-gen-${Date.now()}`,
    stage: 'FOLLOW_UP',
    questionText: 'That addresses the primary functional requirement. Now, what observability metrics and alert thresholds (SLIs/SLOs) would you configure to detect if this specific component begins degrading in production before end-users report errors?',
    expectedConcepts: ['P95/P99 latency thresholds', 'HTTP 5xx error rate spikes', 'Database connection pool saturation', 'Distributed tracing (OpenTelemetry)'],
  };
}

/**
 * Evaluates candidate interview response using structured rubrics.
 */
export function evaluateInterviewResponse(
  question: InterviewTurn,
  candidateAnswer: string
): NonNullable<InterviewTurn['evaluation']> {
  const answer = (candidateAnswer || '').trim();
  const wordCount = answer.split(/\s+/).filter(Boolean).length;
  const answerLower = answer.toLowerCase();

  let matchedConcepts = 0;
  for (const concept of question.expectedConcepts) {
    const keywords = concept.toLowerCase().split(/\s+/);
    if (keywords.some(k => k.length > 3 && answerLower.includes(k))) {
      matchedConcepts++;
    }
  }

  const conceptCoverage = Math.min(matchedConcepts / Math.max(question.expectedConcepts.length, 1), 1);

  // Compute rubric components
  let technicalCorrectness = Math.round(55 + conceptCoverage * 40);
  let communication = wordCount >= 35 ? 88 : wordCount >= 18 ? 76 : 60;
  let problemSolving = Math.round(60 + conceptCoverage * 35);
  let structuralClarity = answerLower.includes('because') || answerLower.includes('first') || answerLower.includes('trade-off') || answerLower.includes('however') ? 86 : 74;

  if (wordCount < 10) {
    technicalCorrectness = 45;
    communication = 40;
    problemSolving = 45;
    structuralClarity = 40;
  }

  const strengths: string[] = [];
  const growthAreas: string[] = [];

  if (conceptCoverage >= 0.5) {
    strengths.push('Demonstrated accurate foundational vocabulary and technical principles');
  } else {
    growthAreas.push('Could incorporate more specific architectural terminology and concrete mechanics');
  }

  if (wordCount >= 40) {
    strengths.push('Thorough articulation with comprehensive structural depth');
  } else {
    growthAreas.push('Answer was relatively brief; consider expanding on trade-offs and edge cases');
  }

  const feedbackText = conceptCoverage >= 0.5
    ? `Strong response addressing key dimensions of ${question.expectedConcepts.slice(0, 2).join(' and ')}. Effectively justified trade-offs.`
    : `Good starting point, but would benefit from directly explaining trade-offs surrounding ${question.expectedConcepts.join(', ')}.`;

  const overallScore = Math.round((technicalCorrectness + communication + problemSolving + structuralClarity) / 4);

  return {
    technicalCorrectness,
    communication,
    problemSolving,
    structuralClarity,
    overallScore,
    feedbackText,
    detailedReport: feedbackText,
    strengths,
    growthAreas,
  };
}

export type RemastoRoundType =
  | 'WARM_UP'
  | 'ROLE_TECHNICAL'
  | 'BEHAVIORAL_STAR'
  | 'LIVE_CODING_CASE';

export type RemastoDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface RemastoQuestionItem extends InterviewTurn {
  claimSource?: string;
  sampleImprovedAnswer: string;
}

export interface RemastoTurnScore {
  confidenceFluency: number;
  starStructure: number;
  domainResumeRelevance: number;
  communicationClarity: number;
  overallScore: number;
  feedbackText: string;
  sampleImprovedAnswer: string;
}

export function extractResumeHighlights(resumeText: string): {
  bullets: string[];
  keywordsFound: string[];
} {
  const lines = (resumeText || '')
    .split('\n')
    .map((l) => l.replace(/^[-*•]\s*/, '').trim())
    .filter((l) => l.length >= 20 && l.length <= 180 && !l.includes('@'));

  const keywords = (resumeText || '')
    .split(/[\s,;|/]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && /^[a-zA-Z0-9.+#-]+$/.test(w));

  return {
    bullets: lines.slice(0, 4),
    keywordsFound: Array.from(new Set(keywords)).slice(0, 12),
  };
}

export function generateRemastoInterviewSet(
  roleSlug: string,
  roundType: RemastoRoundType,
  difficulty: RemastoDifficulty,
  resumeText: string,
  jobDescription?: string
): RemastoQuestionItem[] {
  const role = getCareerBySlug(roleSlug);
  const roleTitle = role?.title || 'Full-Stack Web Developer';
  const topics = role?.interviewTopics || ['Core Workflows', 'Trade-offs', 'Debugging'];
  const skills = role?.requiredSkills.map((s) => s.name) || ['Core Skills'];
  const langs = role?.codingLanguages || ['Core Tooling'];
  const { bullets } = extractResumeHighlights(resumeText);

  const primaryClaim = bullets[0] || `your recent ${skills[0]} work`;
  const jdSnippet = (jobDescription || '').trim().split('\n')[0]?.slice(0, 90);
  const jdContext = jdSnippet ? ` for "${jdSnippet}"` : '';

  const levelAdjective =
    difficulty === 'BEGINNER'
      ? 'foundational'
      : difficulty === 'ADVANCED'
      ? 'senior production-scale'
      : 'practical applied';

  if (roundType === 'WARM_UP') {
    return [
      {
        id: `rem-warm-1-${roleSlug}`,
        stage: 'BEHAVIORAL',
        claimSource: primaryClaim,
        questionText: `Welcome! Looking at your resume for ${roleTitle}${jdContext}, walk me through "${primaryClaim}" and why this role excites you right now.`,
        expectedConcepts: [skills[0] || 'Motivation', roleTitle, 'Impact metric', 'Goal alignment'],
        sampleImprovedAnswer: `In my recent project (${primaryClaim}), I focused directly on ${skills[0]} using ${langs[0]}. By breaking the problem into measurable milestones and validating outcomes cleanly, I lifted reliability by ~25% — which directly aligns with what I want to bring as a ${roleTitle}.`,
      },
      {
        id: `rem-warm-2-${roleSlug}`,
        stage: 'TECHNICAL',
        claimSource: `Resume Skill: ${skills[0]}`,
        questionText: `At a ${levelAdjective} level, which ${langs[0]} or ${skills[0]} concept on your CV do you feel strongest in, and what is one edge case you always double-check?`,
        expectedConcepts: [langs[0] || 'Tooling', skills[0] || 'Edge cases', 'Verification'],
        sampleImprovedAnswer: `I am most confident working with ${langs[0]} on ${skills[0]}. Before shipping, I always double-check input validation, boundary conditions, and performance metrics so failures never happen silently in production.`,
      },
      {
        id: `rem-warm-3-${roleSlug}`,
        stage: 'BEHAVIORAL',
        questionText: `When stepping into an unfamiliar codebase or workflow in week one as a ${roleTitle}, how do you ramp up quickly without slowing your team down?`,
        expectedConcepts: ['Documentation review', 'Small starter deliverables', 'Clarifying questions', 'Telemetry'],
        sampleImprovedAnswer: `First I map existing workflows and tests locally, reproduce an open low-risk bug to understand end-to-end conventions, and prepare batched clarifying questions for onboarding check-ins so I contribute value within days.`,
      },
    ];
  }

  if (roundType === 'BEHAVIORAL_STAR') {
    return [
      {
        id: `rem-star-1-${roleSlug}`,
        stage: 'BEHAVIORAL',
        claimSource: primaryClaim,
        questionText: `Tell me about the toughest blocker behind "${primaryClaim}" using the STAR structure (Situation, Task, Action, Result). What trade-off did you make?`,
        expectedConcepts: ['Situation', 'Task', 'Action', 'Quantified Result'],
        sampleImprovedAnswer: `Situation: A recurring bottleneck threatened launch quality. Task: I owned diagnosing and resolving it within two days. Action: I isolated root causes with structured logs, tested a targeted fix with ${langs[0]}, and added validation guards. Result: Reduced failure rates by 35% ahead of deadline.`,
      },
      {
        id: `rem-star-2-${roleSlug}`,
        stage: 'BEHAVIORAL',
        questionText: `Describe a time a stakeholder or teammate disagreed with your recommendation around ${skills[1] || skills[0]}. How did you resolve it constructively?`,
        expectedConcepts: ['Empathy', 'Data/evidence', 'Alignment', 'Measured outcome'],
        sampleImprovedAnswer: `I listened to their constraints first, benchmarked both options side-by-side against our shared KPIs, and proposed a small time-boxed test to decide objectively with evidence rather than opinion.`,
      },
      {
        id: `rem-star-3-${roleSlug}`,
        stage: 'BEHAVIORAL',
        questionText: `Share a mistake or missed detail you caught after shipping in ${roleTitle} work. How did you prevent it from happening again?`,
        expectedConcepts: ['Ownership', 'Immediate mitigation', 'Root cause', 'Preventive safeguard'],
        sampleImprovedAnswer: `Once a validation edge case slipped into review. I owned it immediately, communicated timeline clearly, shipped the fix cleanly, and added an automated regression check to our checklist so it never recurred.`,
      },
    ];
  }

  if (roundType === 'LIVE_CODING_CASE') {
    return [
      {
        id: `rem-case-1-${roleSlug}`,
        stage: 'SYSTEM_DESIGN',
        claimSource: `Languages: ${langs.join(', ')}`,
        questionText: `Live ${levelAdjective} Case for ${roleTitle}${jdContext}: Using ${langs[0]}, walk step-by-step through how you handle dirty edge inputs, time/space trade-offs, and test verification for "${topics[0]}".`,
        expectedConcepts: [topics[0], langs[0], 'Edge cases', 'Complexity/verification'],
        sampleImprovedAnswer: `I start by clarifying input bounds and empty/null edge cases, outline a clean linear pass avoiding nested bottlenecks, trace two sample inputs by hand, and verify both normal and boundary edge cases systematically.`,
      },
      {
        id: `rem-case-2-${roleSlug}`,
        stage: 'TECHNICAL',
        questionText: `In a ${roleTitle} scenario involving "${topics[1] || skills[1] || skills[0]}", if performance degrades 5x under peak traffic, walk through your exact step-by-step triage plan.`,
        expectedConcepts: ['Profiling/telemetry', 'Bottleneck isolation', 'Caching/indexing', 'Validation'],
        sampleImprovedAnswer: `First isolate whether latency sits in compute, network, or query plans using metrics; inspect slowest paths, eliminate redundant N+1 work or unindexed lookups, benchmark before/after p95, and monitor alerting thresholds.`,
      },
      {
        id: `rem-case-3-${roleSlug}`,
        stage: 'SYSTEM_DESIGN',
        questionText: `How would you design 5 visible + edge-case tests to guarantee zero regressions before deploying changes in ${skills[0]}?`,
        expectedConcepts: ['Happy path', 'Boundary edges', 'Invalid/null input', 'Automated regression'],
        sampleImprovedAnswer: `Cover standard happy-path baseline, exact inclusive lower/upper edges, empty or null inputs, duplicate/concurrent bursts, and expected schema/type contracts cleanly in automated CI checks.`,
      },
    ];
  }

  // Default: ROLE_TECHNICAL (verifies CV claims + JD + role topics)
  return [
    {
      id: `rem-tech-1-${roleSlug}`,
      stage: 'TECHNICAL',
      claimSource: primaryClaim,
      questionText: `Your resume highlights "${primaryClaim}". At a ${levelAdjective} ${roleTitle} bar${jdContext}, explain the underlying architecture or mechanics behind "${topics[0] || skills[0]}" and key trade-offs you balanced.`,
      expectedConcepts: [topics[0] || skills[0] || 'Architecture', skills[0] || 'Core Competency', 'Trade-offs', 'Reliability'],
      sampleImprovedAnswer: `When working on ${topics[0] || skills[0]}, I balance simplicity, maintainability, and latency. Choosing explicit contracts and validated boundaries ensures ${skills[0]} components scale safely without fragile assumptions.`,
    },
    {
      id: `rem-tech-2-${roleSlug}`,
      stage: 'SYSTEM_DESIGN',
      claimSource: `Core Skill: ${skills[1] || skills[0]}`,
      questionText: `Walking deeper into "${topics[1] || topics[0]}", how does ${langs[0]} / ${skills[1] || skills[0]} behave under unexpected partial failure or malformed inputs?`,
      expectedConcepts: [skills[1] || skills[0], 'Error boundaries', 'Recovery/idempotency', 'Observability'],
      sampleImprovedAnswer: `Instead of failing silently, I enforce strict schema guards at entry boundaries, apply structured retries or graceful fallbacks, and log actionable telemetry so anomalies surface immediately.`,
    },
    {
      id: `rem-tech-3-${roleSlug}`,
      stage: 'BEHAVIORAL',
      questionText: `If hired as a ${roleTitle}, how would your verified experience in ${skills.slice(0, 2).join(' and ')} let you deliver measurable value within your first 30 days?`,
      expectedConcepts: ['30-day execution', 'Metrics focus', 'Collaboration', skills[0]],
      sampleImprovedAnswer: `In the first 30 days I would align on core team KPIs, audit quick wins in ${skills[0]}, deliver cleanly tested increments with peers, and establish repeatable metrics tracking measurable impact.`,
    },
  ];
}

export function evaluateRemastoTurn(
  question: RemastoQuestionItem,
  candidateAnswer: string,
  resumeText: string
): RemastoTurnScore {
  const base = evaluateInterviewResponse(question, candidateAnswer);
  const lower = (candidateAnswer || '').toLowerCase();
  const wordCount = lower.split(/\s+/).filter(Boolean).length;

  const hasStarMarkers =
    ['situation', 'task', 'action', 'result', 'because', 'therefore', 'first', 'then'].filter((m) =>
      lower.includes(m)
    ).length;
  const hasMetrics = /\d+(%|\+|x|ms|s|hrs?|k)?/i.test(candidateAnswer);

  const starStructure =
    wordCount < 10
      ? 42
      : Math.min(96, 62 + hasStarMarkers * 9 + (hasMetrics ? 10 : 0));

  const confidenceFluency =
    wordCount < 10
      ? 44
      : Math.min(
          95,
          Math.round(
            base.communication * 0.75 +
              (lower.includes('um ') || lower.includes('maybe') ? 10 : 22)
          )
        );

  // Check CV / Domain term overlap
  const { keywordsFound } = extractResumeHighlights(resumeText);
  const cvMatches = keywordsFound.filter((k) => lower.includes(k.toLowerCase())).length;
  const domainResumeRelevance =
    wordCount < 10
      ? 40
      : Math.min(97, Math.round(base.technicalCorrectness * 0.8 + Math.min(cvMatches * 5, 18)));

  const communicationClarity = base.structuralClarity;
  const overallScore = Math.round(
    (confidenceFluency + starStructure + domainResumeRelevance + communicationClarity) / 4
  );

  return {
    confidenceFluency,
    starStructure,
    domainResumeRelevance,
    communicationClarity,
    overallScore,
    feedbackText: base.detailedReport || base.feedbackText || 'Structured answer evaluated.',
    sampleImprovedAnswer: question.sampleImprovedAnswer,
  };
}
