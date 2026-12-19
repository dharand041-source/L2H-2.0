/**
 * Server-only AI provider abstraction for Learn-2-Hire 2.0.
 *
 * How it works:
 * - Checks which server environment variables exist (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`).
 * - Sends only non-sensitive career telemetry (target role, readiness score, weak/strong skills)
 *   plus recent chat history—never user emails, phone numbers, or database IDs.
 * - If no AI key is configured or the upstream provider fails, returns an explicit non-AI fallback
 *   so the UI can tell the user honestly rather than pretending a rule-based reply came from AI.
 */

import type { AppLocale } from '@/i18n/routing';
import { normalizeLocale } from '@/i18n/locale-utils';

export interface AIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AICoachContext {
  targetRoleTitle?: string;
  readinessScore?: number;
  stage?: string;
  weakSkills?: string[];
  strongSkills?: string[];
  locale?: AppLocale | string;
}

export interface AIProviderStatus {
  configured: boolean;
  activeProvider: 'gemini' | 'openai' | 'groq' | 'none';
  availableProviders: string[];
}

export interface AIGenerationResult {
  ok: boolean;
  configured: boolean;
  aiPowered: boolean;
  provider: string;
  reply: string;
  error?: string;
}

export function getAIProviderStatus(): AIProviderStatus {
  const available: string[] = [];
  if (process.env.GEMINI_API_KEY?.trim()) available.push('gemini');
  if (process.env.OPENAI_API_KEY?.trim()) available.push('openai');
  if (process.env.GROQ_API_KEY?.trim()) available.push('groq');

  const preferred = (process.env.AI_PROVIDER_DEFAULT || 'gemini').toLowerCase();
  let activeProvider: AIProviderStatus['activeProvider'] = 'none';

  if (preferred === 'gemini' && process.env.GEMINI_API_KEY?.trim()) activeProvider = 'gemini';
  else if (preferred === 'openai' && process.env.OPENAI_API_KEY?.trim()) activeProvider = 'openai';
  else if (preferred === 'groq' && process.env.GROQ_API_KEY?.trim()) activeProvider = 'groq';
  else if (available.length > 0) activeProvider = available[0] as AIProviderStatus['activeProvider'];

  return {
    configured: activeProvider !== 'none',
    activeProvider,
    availableProviders: available,
  };
}

function getCoachLanguageInstruction(locale: AppLocale): string {
  if (locale === 'te') {
    return 'Respond entirely in Telugu (తెలుగు). Preserve technical terminology where necessary. Keep the response concise and structured.';
  }
  if (locale === 'hi') {
    return 'Respond entirely in Hindi (हिन्दी). Preserve technical terminology where necessary. Keep the response concise and structured.';
  }
  return 'Respond entirely in English. Preserve technical terminology where necessary. Keep the response concise and structured.';
}

function buildSystemPrompt(ctx?: AICoachContext): string {
  const locale = normalizeLocale(ctx?.locale);
  // Data minimization: only pass role/skill/progress summary, never email/phone/user IDs.
  const roleLine = ctx?.targetRoleTitle ? `Target Role: ${ctx.targetRoleTitle}` : 'Target Role: Not yet selected';
  const scoreLine =
    typeof ctx?.readinessScore === 'number'
      ? `Calibrated Readiness Score: ${ctx.readinessScore}%`
      : 'Calibrated Readiness Score: Not yet assessed';
  const stageLine = ctx?.stage ? `Current Platform Stage: ${ctx.stage}` : '';
  const weakLine =
    ctx?.weakSkills && ctx.weakSkills.length > 0
      ? `Priority Skill Gaps: ${ctx.weakSkills.slice(0, 8).join(', ')}`
      : '';
  const strongLine =
    ctx?.strongSkills && ctx.strongSkills.length > 0
      ? `Demonstrated Skills: ${ctx.strongSkills.slice(0, 8).join(', ')}`
      : '';

  return [
    'You are the Learn2Hire AI Career Coach.',
    'Give practical, honest, concise guidance grounded ONLY in the candidate telemetry provided below.',
    'Never fabricate employer outcomes, fake job postings, or unverified skill mastery.',
    'Recommend open, free learning resources (MDN, freeCodeCamp, CS50, SQLBolt, NPTEL/SWAYAM, official docs) when suggesting study steps.',
    getCoachLanguageInstruction(locale),
    '',
    'Candidate Context:',
    roleLine,
    scoreLine,
    stageLine,
    weakLine,
    strongLine,
  ]
    .filter(Boolean)
    .join('\n');
}

async function callGemini(systemPrompt: string, history: AIChatMessage[], userMessage: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY!.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: userMessage }] },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 900,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
    if (!text) {
      throw new Error('Gemini API returned an empty response.');
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAICompatible(
  provider: 'openai' | 'groq',
  systemPrompt: string,
  history: AIChatMessage[],
  userMessage: string
): Promise<string> {
  const isGroq = provider === 'groq';
  const apiKey = (isGroq ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY)!.trim();
  const endpoint = isGroq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://api.openai.com/v1/chat/completions';
  const model = isGroq
    ? process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile'
    : process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: userMessage },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`${provider.toUpperCase()} API HTTP ${res.status}: ${errBody.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error(`${provider.toUpperCase()} API returned an empty response.`);
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAICoachReply(
  userMessage: string,
  history: AIChatMessage[],
  context?: AICoachContext
): Promise<AIGenerationResult> {
  const status = getAIProviderStatus();
  const locale = normalizeLocale(context?.locale);

  const unconfiguredMsg: Record<AppLocale, string> = {
    en: 'AI Career Coach provider is not configured on this server. Add GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY to your server environment (.env.local) to enable live AI coaching.',
    te: 'ఈ సర్వర్‌లో AI కెరీర్ కోచ్ ప్రొవైడర్ కాన్ఫిగర్ చేయబడలేదు. లైవ్ AI కోచింగ్ కోసం మీ సర్వర్ (.env.local) లో GEMINI_API_KEY, OPENAI_API_KEY లేదా GROQ_API_KEY జోడించండి.',
    hi: 'इस सर्वर पर AI करियर कोच प्रदाता कॉन्फ़िगर नहीं है। लाइव AI कोचिंग सक्षम करने के लिए अपने सर्वर (.env.local) में GEMINI_API_KEY, OPENAI_API_KEY या GROQ_API_KEY जोड़ें।',
  };

  const unreachableMsg: Record<AppLocale, string> = {
    en: 'The configured AI provider could not be reached right now. Please retry shortly.',
    te: 'ప్రస్తుతం కాన్ఫిగర్ చేసిన AI ప్రొవైడర్‌ను సంప్రదించడం సాధ్యం కాలేదు. దయచేసి కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.',
    hi: 'कॉन्फ़िगर किए गए AI प्रदाता से अभी संपर्क नहीं हो सका। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  };

  if (!status.configured) {
    return {
      ok: false,
      configured: false,
      aiPowered: false,
      provider: 'UNCONFIGURED',
      reply: unconfiguredMsg[locale],
      error: 'No server AI provider key configured.',
    };
  }

  const systemPrompt = buildSystemPrompt(context);

  try {
    let reply = '';
    if (status.activeProvider === 'gemini') {
      reply = await callGemini(systemPrompt, history, userMessage);
    } else if (status.activeProvider === 'openai' || status.activeProvider === 'groq') {
      reply = await callOpenAICompatible(status.activeProvider, systemPrompt, history, userMessage);
    }

    return {
      ok: true,
      configured: true,
      aiPowered: true,
      provider: status.activeProvider.toUpperCase(),
      reply,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      configured: true,
      aiPowered: false,
      provider: status.activeProvider.toUpperCase(),
      reply: unreachableMsg[locale],
      error: err instanceof Error ? err.message : 'AI provider request failed.',
    };
  }
}
