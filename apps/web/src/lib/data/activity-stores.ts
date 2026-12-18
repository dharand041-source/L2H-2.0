'use client';

export interface PracticeAttemptRecord {
  id: string;
  challengeTitle: string;
  category: 'CODING' | 'SQL' | 'ROLE' | 'DSA' | 'DEBUGGING' | 'APTITUDE' | 'LOGICAL' | 'VERBAL';
  skillName: string;
  score: number;
  passed: boolean;
  details: string;
  attemptedAt: string;
}

export interface ProjectSubmissionRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  roleSlug: string;
  githubUrl: string;
  liveUrl?: string;
  notes: string;
  checklistCompleted: string[];
  status: 'PENDING_REVIEW' | 'REVISION_REQUESTED' | 'VERIFIED';
  submittedAt: string;
}

export interface InterviewSessionRecord {
  id: string;
  roleSlug: string;
  sessionType: string;
  overallScore: number;
  strengths: string[];
  improvements: string[];
  responsesCount: number;
  completedAt: string;
}

const PRACTICE_KEY = 'l2h_practice_attempts_v1';
const BOOKMARKS_KEY = 'l2h_learning_bookmarks_v1';
const SAVED_OPPS_KEY = 'l2h_saved_opportunities_v1';
const PROJECT_SUBS_KEY = 'l2h_project_submissions_v1';
const INTERVIEW_SESSIONS_KEY = 'l2h_interview_sessions_v1';

function readArray<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {}
}

export const PracticeHistoryStore = {
  getAll(): PracticeAttemptRecord[] {
    return readArray<PracticeAttemptRecord>(PRACTICE_KEY);
  },
  add(record: Omit<PracticeAttemptRecord, 'id' | 'attemptedAt'>): PracticeAttemptRecord {
    const entry: PracticeAttemptRecord = {
      ...record,
      id: `PRAC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      attemptedAt: new Date().toISOString(),
    };
    const next = [entry, ...this.getAll()].slice(0, 100);
    writeArray(PRACTICE_KEY, next);
    return entry;
  },
};

export const LearningBookmarksStore = {
  getAll(): string[] {
    return readArray<string>(BOOKMARKS_KEY);
  },
  toggle(resourceId: string): string[] {
    const current = this.getAll();
    const next = current.includes(resourceId)
      ? current.filter((id) => id !== resourceId)
      : [...current, resourceId];
    writeArray(BOOKMARKS_KEY, next);
    return next;
  },
};

export const SAVED_OPPS_CHANGED_EVENT = 'l2h:saved-opps-changed';
export const CUSTOM_OPPS_CHANGED_EVENT = 'l2h:custom-opps-changed';
export const OPP_REPORTS_CHANGED_EVENT = 'l2h:opp-reports-changed';

const CUSTOM_OPPS_KEY = 'l2h_employer_opportunities_v1';
const OPP_REPORTS_KEY = 'l2h_opportunity_reports_v1';

export interface OpportunityReportRecord {
  id: string;
  opportunityId: string;
  reason: 'SCAM' | 'EXPIRED' | 'MISLEADING_PAY' | 'DUPLICATE' | 'SPAM';
  details: string;
  reportedAt: string;
}

export const SavedOpportunitiesStore = {
  getAll(): string[] {
    return readArray<string>(SAVED_OPPS_KEY);
  },
  isSaved(oppId: string): boolean {
    return this.getAll().includes(oppId);
  },
  toggle(oppId: string): string[] {
    const current = this.getAll();
    const next = current.includes(oppId) ? current.filter((id) => id !== oppId) : [...current, oppId];
    writeArray(SAVED_OPPS_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SAVED_OPPS_CHANGED_EVENT, { detail: next }));
    }
    return next;
  },
  remove(oppId: string): string[] {
    const next = this.getAll().filter((id) => id !== oppId);
    writeArray(SAVED_OPPS_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(SAVED_OPPS_CHANGED_EVENT, { detail: next }));
    }
    return next;
  },
};

export const EmployerOpportunitiesStore = {
  getAll<T = any>(): T[] {
    return readArray<T>(CUSTOM_OPPS_KEY);
  },
  add<T = any>(item: T): T[] {
    const current = this.getAll<T>();
    const next = [item, ...current];
    writeArray(CUSTOM_OPPS_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CUSTOM_OPPS_CHANGED_EVENT, { detail: next }));
    }
    return next;
  },
};

export const OpportunityReportsStore = {
  getAll(): OpportunityReportRecord[] {
    return readArray<OpportunityReportRecord>(OPP_REPORTS_KEY);
  },
  hasReported(opportunityId: string): boolean {
    return this.getAll().some((r) => r.opportunityId === opportunityId);
  },
  submit(report: Omit<OpportunityReportRecord, 'id' | 'reportedAt'>): OpportunityReportRecord {
    const record: OpportunityReportRecord = {
      ...report,
      id: `REP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reportedAt: new Date().toISOString(),
    };
    const next = [record, ...this.getAll()];
    writeArray(OPP_REPORTS_KEY, next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(OPP_REPORTS_CHANGED_EVENT, { detail: next }));
    }
    return record;
  },
};

export const ProjectSubmissionsStore = {
  getAll(): ProjectSubmissionRecord[] {
    return readArray<ProjectSubmissionRecord>(PROJECT_SUBS_KEY);
  },
  getByProjectId(projectId: string): ProjectSubmissionRecord | undefined {
    return this.getAll().find((p) => p.projectId === projectId);
  },
  save(sub: Omit<ProjectSubmissionRecord, 'id' | 'submittedAt'>): ProjectSubmissionRecord {
    const record: ProjectSubmissionRecord = {
      ...sub,
      id: `SUB-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    };
    const filtered = this.getAll().filter((p) => p.projectId !== sub.projectId);
    writeArray(PROJECT_SUBS_KEY, [record, ...filtered]);
    return record;
  },
};

export const InterviewHistoryStore = {
  getAll(): InterviewSessionRecord[] {
    return readArray<InterviewSessionRecord>(INTERVIEW_SESSIONS_KEY);
  },
  getById(id: string): InterviewSessionRecord | undefined {
    return this.getAll().find((s) => s.id === id);
  },
  add(session: Omit<InterviewSessionRecord, 'id' | 'completedAt'> & { id?: string }): InterviewSessionRecord {
    const record: InterviewSessionRecord = {
      ...session,
      id: session.id || `INT-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    const next = [record, ...this.getAll().filter((s) => s.id !== record.id)].slice(0, 50);
    writeArray(INTERVIEW_SESSIONS_KEY, next);
    return record;
  },
};
