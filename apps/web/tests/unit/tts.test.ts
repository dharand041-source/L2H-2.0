import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TTS_LANG_MAP,
  isSpeechSynthesisSupported,
  selectMatchingVoice,
  speakLocalizedText,
  stopSpeechSynthesis,
} from '@/lib/i18n/tts';

describe('Localized Text-to-Speech (en-IN, te-IN, hi-IN)', () => {
  const originalSynth = globalThis.window?.speechSynthesis;
  const originalUtter = globalThis.SpeechSynthesisUtterance;

  beforeEach(() => {
    class MockUtterance {
      text: string;
      lang = '';
      voice: SpeechSynthesisVoice | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = MockUtterance;
  });

  afterEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSynth,
      configurable: true,
      writable: true,
    });
    (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = originalUtter;
  });

  it('maps en, te, and hi to en-IN, te-IN, and hi-IN', () => {
    expect(TTS_LANG_MAP.en).toBe('en-IN');
    expect(TTS_LANG_MAP.te).toBe('te-IN');
    expect(TTS_LANG_MAP.hi).toBe('hi-IN');
  });

  it('never falls back to English voice when Telugu or Hindi voice is unavailable', () => {
    const englishOnly = [{ lang: 'en-IN', name: 'English India' } as SpeechSynthesisVoice];
    expect(selectMatchingVoice(englishOnly, 'en')?.lang).toBe('en-IN');
    expect(selectMatchingVoice(englishOnly, 'te')).toBeNull();
    expect(selectMatchingVoice(englishOnly, 'hi')).toBeNull();
  });

  it('selects exact regional voice or base-language voice for te and hi', () => {
    const voices = [
      { lang: 'en-US', name: 'English US' },
      { lang: 'te-IN', name: 'Telugu India' },
      { lang: 'hi', name: 'Hindi Base' },
    ] as SpeechSynthesisVoice[];
    expect(selectMatchingVoice(voices, 'te')?.lang).toBe('te-IN');
    expect(selectMatchingVoice(voices, 'hi')?.lang).toBe('hi');
  });

  it('handles delayed voice loading via voiceschanged and supports cancellation', () => {
    let voices: SpeechSynthesisVoice[] = [];
    const listeners: Record<string, Array<() => void>> = {};
    const speakMock = vi.fn((u: { onstart?: () => void }) => u.onstart?.());
    const cancelMock = vi.fn();

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => voices,
        speak: speakMock,
        cancel: cancelMock,
        addEventListener: (ev: string, fn: () => void) => {
          listeners[ev] = listeners[ev] || [];
          listeners[ev].push(fn);
        },
        removeEventListener: (ev: string, fn: () => void) => {
          listeners[ev] = (listeners[ev] || []).filter((f) => f !== fn);
        },
      },
    });

    const onStart = vi.fn();
    const cancelFn = speakLocalizedText({ locale: 'te', text: 'మ్యాచ్ స్కోర్ 85', onStart });
    expect(speakMock).not.toHaveBeenCalled();

    voices = [{ lang: 'te-IN', name: 'Telugu India' } as SpeechSynthesisVoice];
    (listeners['voiceschanged'] || []).forEach((fn) => fn());
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledTimes(1);

    cancelFn();
    stopSpeechSynthesis();
    expect(cancelMock).toHaveBeenCalled();
  });

  it('reports unsupported or no-voice errors cleanly without throwing', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: undefined,
    });
    expect(isSpeechSynthesisSupported()).toBe(false);
    const onError = vi.fn();
    speakLocalizedText({ locale: 'hi', text: 'स्कोर 80', onError });
    expect(onError).toHaveBeenCalledWith('unsupported');
  });
});
