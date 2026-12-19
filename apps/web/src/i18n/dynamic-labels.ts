import type { TranslationValues } from 'next-intl';

export type DynamicTranslator = (key: string, values?: TranslationValues) => string;

const PRIORITY_KEY_MAP: Record<string, string> = {
  CRITICAL: 'priorityCritical',
  HIGH: 'priorityHigh',
  MEDIUM: 'priorityMedium',
  LOW: 'priorityLow',
  SATISFIED: 'prioritySatisfied',
};

const WORK_MODE_KEY_MAP: Record<string, string> = {
  REMOTE: 'workModeRemote',
  HYBRID: 'workModeHybrid',
  ONSITE: 'workModeOnsite',
  'ON-SITE': 'workModeOnsite',
};

const TRACK_KEY_MAP: Record<string, string> = {
  TECHNICAL: 'trackTechnical',
  'NON-TECHNICAL': 'trackNonTechnical',
  NON_TECHNICAL: 'trackNonTechnical',
  HYBRID: 'trackHybrid',
};

const STATUS_KEY_MAP: Record<string, string> = {
  APPLIED: 'statusApplied',
  SAVED: 'statusSaved',
  INTERVIEW: 'statusInterview',
  OFFER: 'statusOffer',
  REJECTED: 'statusRejected',
};

export function formatDynamicPriority(priority: string | undefined, tDynamic: DynamicTranslator): string {
  const key = PRIORITY_KEY_MAP[(priority || '').toUpperCase()];
  return key ? tDynamic(key) : priority || '';
}

export function formatDynamicWorkMode(mode: string | undefined, tDynamic: DynamicTranslator): string {
  const key = WORK_MODE_KEY_MAP[(mode || '').toUpperCase()];
  return key ? tDynamic(key) : mode || '';
}

export function formatDynamicTrack(track: string | undefined, tDynamic: DynamicTranslator): string {
  const key = TRACK_KEY_MAP[(track || '').toUpperCase()];
  return key ? tDynamic(key) : track || '';
}

export function formatDynamicStatus(status: string | undefined, tDynamic: DynamicTranslator): string {
  const key = STATUS_KEY_MAP[(status || '').toUpperCase()];
  return key ? tDynamic(key) : status || '';
}

export function formatDynamicSkillAction(
  skill: string,
  targetLevel: string,
  isGap: boolean,
  tDynamic: DynamicTranslator
): string {
  return isGap
    ? tDynamic('gapAction', { skill, level: targetLevel })
    : tDynamic('maintainAction', { skill, level: targetLevel });
}
