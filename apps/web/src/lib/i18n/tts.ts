export type SupportedTtsLocale = 'en' | 'te' | 'hi';

export const TTS_LANG_MAP: Record<SupportedTtsLocale, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

export function resolveTtsLocale(locale: string): SupportedTtsLocale {
  if (locale === 'te' || locale === 'hi') return locale;
  return 'en';
}

export function selectMatchingVoice(
  voices: SpeechSynthesisVoice[],
  locale: SupportedTtsLocale
): SpeechSynthesisVoice | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const targetLang = TTS_LANG_MAP[locale].toLowerCase();
  const baseLang = locale.toLowerCase();

  // 1. Exact regional match (e.g. te-IN, hi-IN, en-IN)
  const exact = voices.find((v) => (v.lang || '').toLowerCase() === targetLang);
  if (exact) return exact;

  // 2. Base-language match (e.g. te, hi, en-US/en-GB for en) — NEVER fall back to English for te/hi
  const base = voices.find((v) => {
    const l = (v.lang || '').toLowerCase();
    return l === baseLang || l.startsWith(`${baseLang}-`) || l.startsWith(`${baseLang}_`);
  });
  return base || null;
}

export interface TtsSpeakOptions {
  locale: string;
  text: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (reason: 'unsupported' | 'no-voice' | 'synthesis-error') => void;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.speechSynthesis) &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopSpeechSynthesis(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}

export function speakLocalizedText(opts: TtsSpeakOptions): () => void {
  if (!isSpeechSynthesisSupported()) {
    opts.onError?.('unsupported');
    return () => {};
  }

  const locale = resolveTtsLocale(opts.locale);
  const targetLang = TTS_LANG_MAP[locale];
  const synth = window.speechSynthesis;
  let cancelled = false;
  let started = false;

  const trySpeak = () => {
    if (cancelled || started) return;
    const voices = synth.getVoices ? synth.getVoices() : [];
    const matchedVoice = selectMatchingVoice(voices, locale);

    if (!matchedVoice) {
      // Never silently read Telugu or Hindi with an English voice
      opts.onError?.('no-voice');
      return;
    }

    started = true;
    try {
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(opts.text);
      utter.lang = matchedVoice.lang || targetLang;
      utter.voice = matchedVoice;
      utter.onstart = () => opts.onStart?.();
      utter.onend = () => opts.onEnd?.();
      utter.onerror = () => opts.onError?.('synthesis-error');
      synth.speak(utter);
    } catch {
      opts.onError?.('synthesis-error');
    }
  };

  const initialVoices = synth.getVoices ? synth.getVoices() : [];
  if (initialVoices.length > 0) {
    trySpeak();
    return () => {
      cancelled = true;
      stopSpeechSynthesis();
    };
  }

  // Handle initially empty voice list via voiceschanged
  const onVoicesChanged = () => {
    synth.removeEventListener?.('voiceschanged', onVoicesChanged);
    trySpeak();
  };
  synth.addEventListener?.('voiceschanged', onVoicesChanged);

  return () => {
    cancelled = true;
    synth.removeEventListener?.('voiceschanged', onVoicesChanged);
    stopSpeechSynthesis();
  };
}
