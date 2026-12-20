# Text-to-Speech (TTS) Verification Report — R5

- **Implementation**: [`apps/web/src/lib/i18n/tts.ts`](../apps/web/src/lib/i18n/tts.ts) & [`apps/web/src/app/[locale]/app/interview/mock/page.tsx`](../apps/web/src/app/[locale]/app/interview/mock/page.tsx)
- **Language Mappings**:
  - English → `en-IN`
  - Telugu → `te-IN`
  - Hindi → `hi-IN`
- **Safety & Fallback Guarantees**:
  - Checks `typeof window !== 'undefined' && 'speechSynthesis' in window`.
  - Handles initially empty `getVoices()` via `voiceschanged` listener and cleans up on unmount.
  - Never silently falls back to an English voice when speaking Telugu (`te`) or Hindi (`hi`).
  - Localized unavailable messages (`Common.voiceUnavailable`):
    - `en`: `"Voice output is not available on this device."`
    - `te`: `"ఈ పరికరంలో వాయిస్ సౌకర్యం అందుబాటులో లేదు."`
    - `hi`: `"इस डिवाइस पर आवाज़ की सुविधा उपलब्ध नहीं है।"`
- **Automated Control-Flow Tests**: `apps/web/tests/unit/tts.test.ts` (Vitest mocked `speechSynthesis`, 5/5 tests).
- **Physical Device Audible Listening Status**: **MANUAL CONFIRMATION REQUIRED** (mocked tests verify control flow only; physical device speaker playback must be listened to by a human).

## Manual Verification Procedure
1. Open the application (`http://localhost:3000/en`).
2. Switch language to **తెలుగు (Telugu)** and open **Mock Interview** or **Job Match**.
3. Trigger the speaker button and listen for native Telugu (`te-IN`) voice output (or the localized unavailable notice if your OS lacks a Telugu TTS voice pack).
4. Switch to **हिन्दी (Hindi)** and repeat (`hi-IN`).
5. On Windows 10/11, install **Settings → Time & language → Speech → Add voices** (Telugu / Hindi) if a device voice is missing.
