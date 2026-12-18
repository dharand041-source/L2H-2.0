'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, AlertTriangle, Trash2, Bot, User } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: string;
  aiPowered?: boolean;
  createdAt: string;
}

const COACH_STORAGE_KEY = 'l2h_coach_messages_v1';

export default function AICareerCoachPage() {
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<{
    configured: boolean;
    activeProvider: string;
  }>({ configured: false, activeProvider: 'checking' });

  const endRef = useRef<HTMLDivElement>(null);

  const weakSkills = state.skills.filter((s) => s.gap > 0).map((s) => s.name);
  const strongSkills = state.skills.filter((s) => s.currentLevel !== 'L0' && s.gap === 0).map((s) => s.name);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COACH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {}

    fetch('/api/coach/chat')
      .then((r) => r.json())
      .then((d) => {
        setProviderStatus({
          configured: Boolean(d.configured),
          activeProvider: String(d.activeProvider || 'none').toUpperCase(),
        });
      })
      .catch(() => {
        setProviderStatus({ configured: false, activeProvider: 'UNAVAILABLE' });
      });
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const persistMessages = (next: CoachMessage[]) => {
    setMessages(next);
    try {
      localStorage.setItem(COACH_STORAGE_KEY, JSON.stringify(next.slice(-40)));
    } catch {}
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || isSending) return;

    setError(null);
    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    persistMessages(nextHistory);
    if (!textToSend) setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          context: {
            targetRoleTitle: currentRole?.title || state.targetCareerSlug,
            readinessScore: state.assessmentScore !== undefined ? state.readinessScore : undefined,
            stage: state.stage,
            weakSkills,
            strongSkills,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Coach request failed.');
        return;
      }

      if (!data.ok) {
        setError(data.reply || data.error || 'AI provider unavailable.');
        return;
      }

      const assistantMsg: CoachMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        provider: data.provider,
        aiPowered: Boolean(data.aiPowered),
        createdAt: new Date().toISOString(),
      };
      persistMessages([...nextHistory, assistantMsg]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error reaching AI Career Coach.');
    } finally {
      setIsSending(false);
    }
  };

  const suggestedPrompts = [
    `Create a 2-week study plan to close my ${weakSkills[0] || 'core'} gap for ${currentRole?.title || 'my target role'}.`,
    `What portfolio project best demonstrates readiness for ${currentRole?.title || 'this career'}?`,
    'How should I structure technical and behavioral answers for entry-level interviews?',
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="border-b-[1.5px] border-brand-ink pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="editorial-badge bg-brand-orange text-white">AI Career Coach</span>
            <Badge variant={providerStatus.configured ? 'yellow' : 'rose'}>
              Provider: {providerStatus.configured ? providerStatus.activeProvider : 'NOT CONFIGURED'}
            </Badge>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            Your Career Mentor
          </h1>
          <p className="text-sm text-brand-ink/80 mt-1 max-w-2xl">
            Ask for study plans, portfolio project ideas, interview prep, or resume tips. Only your target role and skill progress are shared to keep your details private.
          </p>
        </div>

        {messages.length > 0 && (
          <Button variant="outline" size="sm" onClick={() => persistMessages([])}>
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Clear Thread
          </Button>
        )}
      </div>

      {!providerStatus.configured && providerStatus.activeProvider !== 'checking' && (
        <div className="p-4 bg-amber-50 border-[1.5px] border-brand-ink text-xs text-brand-ink flex items-start gap-3 shadow-editorial-sm">
          <AlertTriangle className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong className="uppercase block">Server AI Provider Key Required</strong>
            <span>
              Set <code className="font-mono font-bold">GEMINI_API_KEY</code> (or <code className="font-mono font-bold">OPENAI_API_KEY</code> / <code className="font-mono font-bold">GROQ_API_KEY</code>) in <code className="font-mono">apps/web/.env.local</code> and restart the server. Learn2Hire never fabricates AI replies when no provider is configured.
            </span>
          </div>
        </div>
      )}

      {/* Context Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <Card className="p-3.5">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">Target Role</span>
          <span className="font-bold text-brand-ink">{currentRole?.title || state.targetCareerSlug}</span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">Readiness</span>
          <span className="font-bold text-brand-orange">
            {state.assessmentScore !== undefined ? `${state.readinessScore}%` : 'Not Yet Assessed'}
          </span>
        </Card>
        <Card className="p-3.5">
          <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 block">Priority Gaps</span>
          <span className="font-bold text-brand-ink truncate block">
            {weakSkills.slice(0, 3).join(', ') || 'None'}
          </span>
        </Card>
      </div>

      {/* Chat Shell */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink shadow-editorial flex flex-col min-h-[420px] max-h-[600px]">
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="py-8 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-brand-orange mx-auto" />
              <h2 className="font-display text-2xl uppercase text-brand-ink">Start a Coaching Session</h2>
              <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="text-left text-xs font-semibold p-3 bg-brand-cream border border-brand-ink hover:bg-brand-yellow/30 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] p-4 border-[1.5px] border-brand-ink text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-brand-ink text-brand-paper'
                      : 'bg-brand-cream text-brand-ink shadow-editorial-sm'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider mb-1.5 opacity-75">
                    {m.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-brand-orange" />}
                    <span>{m.role === 'user' ? 'You' : `AI Coach (${m.provider || 'AI'})`}</span>
                  </div>
                  {m.content}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="p-3 bg-brand-cream border border-brand-ink/40 text-xs font-bold text-brand-ink/70 w-fit">
              Analyzing your skill context...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div className="mx-4 mb-2 p-3 bg-red-50 border border-brand-rose text-brand-rose text-xs font-semibold">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 sm:p-4 border-t-[1.5px] border-brand-ink bg-brand-cream flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skill gaps, roadmap steps, projects, or interviews..."
            className="flex-1 p-3 bg-brand-paper border border-brand-ink text-xs sm:text-sm font-medium text-brand-ink focus:outline-none"
          />
          <Button variant="primary" size="md" type="submit" disabled={isSending || !input.trim()}>
            <Send className="w-4 h-4 mr-1.5 inline" /> Send
          </Button>
        </form>
      </div>
    </div>
  );
}
