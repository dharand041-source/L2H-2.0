import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateTranslations } from '../../scripts/validate-translations.mjs';

const MESSAGES_DIR = path.resolve(__dirname, '../../messages');

function flattenKeys(obj: Record<string, unknown>, prefix = ''): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v as Record<string, unknown>, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

describe('Translation Completeness & Validation', () => {
  it('passes full recursive key, placeholder, and non-empty parity across en, te, and hi', () => {
    const result = validateTranslations(MESSAGES_DIR);
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.keyCount).toBeGreaterThan(2000);
  });

  it('has identical top-level namespaces in en.json, te.json, and hi.json', () => {
    const en = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'en.json'), 'utf8'));
    const te = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'te.json'), 'utf8'));
    const hi = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, 'hi.json'), 'utf8'));

    const enNs = Object.keys(en).sort();
    expect(Object.keys(te).sort()).toEqual(enNs);
    expect(Object.keys(hi).sort()).toEqual(enNs);

    const enFlat = flattenKeys(en);
    const teFlat = flattenKeys(te);
    const hiFlat = flattenKeys(hi);
    expect(Object.keys(teFlat).length).toBe(Object.keys(enFlat).length);
    expect(Object.keys(hiFlat).length).toBe(Object.keys(enFlat).length);
  });

  it('detects missing keys, extra keys, empty strings, and placeholder mismatches', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'l2h-i18n-keys-'));
    try {
      fs.writeFileSync(
        path.join(tmp, 'en.json'),
        JSON.stringify({ Nav: { home: 'Home', greet: 'Hi {name}', count: '{n} items' } })
      );
      fs.writeFileSync(
        path.join(tmp, 'te.json'),
        JSON.stringify({ Nav: { home: '', extra: 'Extra', count: '{wrong} అంశాలు' } })
      );
      fs.writeFileSync(
        path.join(tmp, 'hi.json'),
        JSON.stringify({ Nav: { home: 'होम', greet: 'नमस्ते {name}', count: '{n} आइटम' } })
      );

      const res = validateTranslations(tmp);
      expect(res.ok).toBe(false);
      expect(res.errors.some((e: string) => e.includes('[te] Missing translation key: "Nav.greet"'))).toBe(true);
      expect(res.errors.some((e: string) => e.includes('[te] Empty or non-string translation for key: "Nav.home"'))).toBe(true);
      expect(res.errors.some((e: string) => e.includes('[te] Extra translation key not in en.json: "Nav.extra"'))).toBe(true);
      expect(res.errors.some((e: string) => e.includes('[te] Placeholder mismatch for "Nav.count"'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('detects invalid JSON syntax in any locale dictionary', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'l2h-i18n-json-'));
    try {
      fs.writeFileSync(path.join(tmp, 'en.json'), JSON.stringify({ Nav: { home: 'Home' } }));
      fs.writeFileSync(path.join(tmp, 'te.json'), JSON.stringify({ Nav: { home: 'హోమ్' } }));
      fs.writeFileSync(path.join(tmp, 'hi.json'), '{ invalid json');

      const res = validateTranslations(tmp);
      expect(res.ok).toBe(false);
      expect(res.errors.some((e: string) => e.includes('Invalid JSON in hi.json'))).toBe(true);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
