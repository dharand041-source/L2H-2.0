#!/usr/bin/env node
/**
 * Validates completeness, JSON validity, non-empty strings, and placeholder parity
 * across en.json, te.json, and hi.json.
 * Usage: node apps/web/scripts/validate-translations.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const messagesDir = path.resolve(__dirname, '..', 'messages');
const locales = ['en', 'te', 'hi'];

function flattenKeys(obj, prefix = '') {
  const result = {};
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(result, flattenKeys(v, fullKey));
    } else {
      result[fullKey] = v;
    }
  }
  return result;
}

function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{[a-zA-Z0-9_]+\}/g) || [];
  return Array.from(new Set(matches)).sort();
}

export function validateTranslations(dir = messagesDir) {
  const loaded = {};
  const errors = [];

  for (const locale of locales) {
    const filePath = path.join(dir, `${locale}.json`);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing translation file: ${filePath}`);
      continue;
    }
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      loaded[locale] = flattenKeys(parsed);
    } catch (err) {
      errors.push(`Invalid JSON in ${locale}.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (errors.length > 0 || !loaded.en) {
    return { ok: false, errors, keyCount: 0 };
  }

  const baseKeys = Object.keys(loaded.en);

  for (const locale of locales) {
    const dict = loaded[locale];
    for (const key of baseKeys) {
      if (!(key in dict)) {
        errors.push(`[${locale}] Missing translation key: "${key}"`);
        continue;
      }
      const val = dict[key];
      if (typeof val !== 'string' || val.trim().length === 0) {
        errors.push(`[${locale}] Empty or non-string translation for key: "${key}"`);
        continue;
      }
      const expectedVars = extractPlaceholders(loaded.en[key]);
      const actualVars = extractPlaceholders(val);
      if (expectedVars.join(',') !== actualVars.join(',')) {
        errors.push(
          `[${locale}] Placeholder mismatch for "${key}": expected [${expectedVars.join(', ')}], got [${actualVars.join(', ')}]`
        );
      }
    }

    for (const key of Object.keys(dict)) {
      if (!(key in loaded.en)) {
        errors.push(`[${locale}] Extra translation key not in en.json: "${key}"`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    keyCount: baseKeys.length,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const res = validateTranslations();
  if (!res.ok) {
    console.error(`Translation validation FAILED (${res.errors.length} issues):`);
    res.errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
  console.log(`Translation validation PASSED: ${res.keyCount} keys verified across en, te, hi.`);
}
