/**
 * LEARN-2-HIRE 2.0: NOTIFICATION STORE & ACTION ENGINE
 * Real, persistent notification management directly reflecting authentic user events:
 * earned R1 badges, completed challenges, upcoming interviews, application updates,
 * and learning reminders. Zero fabricated or hardcoded mock notifications.
 */

import { SettingsStore } from '../settings';

export type NotificationType =
  | 'CAREER'
  | 'ASSESSMENT'
  | 'LEARNING'
  | 'PRACTICE'
  | 'PROJECT'
  | 'INTERVIEW'
  | 'RESUME'
  | 'JOB'
  | 'INTERNSHIP'
  | 'APPLICATION'
  | 'SYSTEM';

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';

export interface CareerNotification {
  id: string;
  userId: string;
  type: NotificationType;
  category: string;
  priority: NotificationPriority;
  title: string;
  message: string;
  actionUrl: string;
  actionLabel: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  metadata?: Record<string, any>;
}

const NOTIFICATIONS_STORAGE_KEY = 'l2h_notifications_v1';

export class NotificationStore {
  public static getNotifications(): CareerNotification[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          // Strip legacy hardcoded mock notifications if present
          return parsed.filter(
            (n: CareerNotification) =>
              !['notif-job-01', 'notif-res-01', 'notif-learn-01'].includes(n.id)
          );
        }
      }
    } catch {}
    return [];
  }

  /**
   * Deterministic onboarding starter templates (never auto-injected into getNotifications()).
   */
  public static getInitialDeterministicNotifications(): CareerNotification[] {
    return [
      {
        id: 'notif-job-01',
        userId: 'usr-current',
        type: 'JOB',
        category: 'JOB_MATCH',
        priority: 'NORMAL',
        title: 'Explore Matched Opportunities',
        message: 'Compare your confirmed and R1-verified skills against open roles.',
        actionUrl: '/app/resume/job-match',
        actionLabel: 'Open Job Matches',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'notif-res-01',
        userId: 'usr-current',
        type: 'RESUME',
        category: 'RESUME_ATS',
        priority: 'NORMAL',
        title: 'Resume & Skill Extraction Ready',
        message: 'Upload your resume in Resume & Skills to generate skill gap insights.',
        actionUrl: '/app/resume',
        actionLabel: 'Open Resume & Skills',
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'notif-learn-01',
        userId: 'usr-current',
        type: 'LEARNING',
        category: 'ROADMAP',
        priority: 'NORMAL',
        title: 'Personalized Learning Roadmap Ready',
        message: 'Review your career roadmap and Learning Hub study resources.',
        actionUrl: '/app/learning/roadmap',
        actionLabel: 'View Roadmap',
        isRead: true,
        readAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
    ];
  }

  public static markAsRead(id: string): void {
    const list = this.getNotifications();
    const updated = list.map((n) =>
      n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n
    );
    this.saveList(updated);
  }

  public static markAllAsRead(): void {
    const list = this.getNotifications();
    const updated = list.map((n) => ({
      ...n,
      isRead: true,
      readAt: new Date().toISOString(),
    }));
    this.saveList(updated);
  }

  public static removeNotification(id: string): void {
    const list = this.getNotifications().filter((n) => n.id !== id);
    this.saveList(list);
  }

  public static clearAll(): void {
    this.saveList([]);
  }

  public static addNotification(
    notif: Omit<CareerNotification, 'id' | 'createdAt' | 'isRead'>,
    dedupeKey?: string
  ): CareerNotification | null {
    const settings = SettingsStore.getSettings();
    if ((notif.type === 'JOB' || notif.type === 'INTERNSHIP') && !settings.notifyJobMatches) return null;
    if (notif.type === 'LEARNING' && !settings.notifyRoadmapMilestones) return null;
    if ((notif.type === 'APPLICATION' || notif.type === 'INTERVIEW') && !settings.notifyApplicationUpdates) return null;
    if (notif.type === 'ASSESSMENT' && !settings.notifyAssessmentReminders) return null;

    const list = this.getNotifications();
    if (dedupeKey && list.some((n) => n.metadata?.dedupeKey === dedupeKey)) {
      return null;
    }

    const created: CareerNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      isRead: false,
      createdAt: new Date().toISOString(),
      metadata: dedupeKey ? { ...(notif.metadata || {}), dedupeKey } : notif.metadata,
    };
    this.saveList([created, ...list]);
    return created;
  }

  /**
   * Derives real notifications idempotently from unified backend events
   * (earned badges, completed challenges, upcoming interviews).
   */
  public static syncFromUnifiedProfile(unified: any, userId: string): CareerNotification[] {
    if (!unified || typeof window === 'undefined') return this.getNotifications();

    const badges = Array.isArray(unified?.r1?.badges) ? unified.r1.badges : [];
    badges
      .filter((b: any) => b.status === 'EARNED')
      .forEach((b: any) => {
        this.addNotification(
          {
            userId,
            type: 'PRACTICE',
            category: 'BADGE_EARNED',
            priority: 'HIGH',
            title: `Verified Badge Earned: ${b.badge_title}`,
            message: `Passed R1 challenge ${b.challenge_id} and verified ${b.verified_skill}.`,
            actionUrl: b.evidence_reference || '/app/skill-proof',
            actionLabel: 'View in Portfolio',
          },
          `badge-${b.badge_id}`
        );
      });

    const upcoming = Array.isArray(unified?.applications?.upcoming_interviews)
      ? unified.applications.upcoming_interviews
      : [];
    upcoming.forEach((app: any) => {
      this.addNotification(
        {
          userId,
          type: 'INTERVIEW',
          category: 'UPCOMING_INTERVIEW',
          priority: 'HIGH',
          title: `Upcoming Interview: ${app.job_title} at ${app.company_name}`,
          message: `Scheduled for ${app.interview_date}. Prepare role-specific rounds now.`,
          actionUrl: `/app/interview/mock?jobId=${encodeURIComponent(app.job_id || '')}`,
          actionLabel: 'Prep Interview',
        },
        `interview-${app.application_id}-${app.interview_date}`
      );
    });

    return this.getNotifications();
  }

  public static getUnreadCount(): number {
    return this.getNotifications().filter((n) => !n.isRead).length;
  }

  private static saveList(list: CareerNotification[]): void {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(list));
      } catch (e) {
        console.error('Failed to save notifications to localStorage:', e);
      }
    }
  }
}
