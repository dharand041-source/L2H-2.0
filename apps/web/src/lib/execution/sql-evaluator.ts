/**
 * Deterministic in-memory SQL query evaluator for SQL Practice Arena.
 *
 * Why this exists:
 * Instead of running arbitrary user SQL against the live PostgreSQL database or returning fake
 * pass messages, this module evaluates read-only `SELECT` queries honestly in memory against
 * sample `candidates` and `applications` tables.
 * Supports SELECT, DISTINCT, FROM, JOIN ... ON, WHERE (=, !=, >, <, >=, <=, LIKE, AND),
 * GROUP BY + aggregates (COUNT, AVG, SUM, MAX, MIN), ORDER BY, and LIMIT.
 */

export interface SqlDataset {
  candidates: Array<Record<string, string | number>>;
  applications: Array<Record<string, string | number>>;
}

export const SQL_SANDBOX_TABLES: SqlDataset = {
  candidates: [
    { id: 1, full_name: 'Elena Rostova', target_role: 'Full Stack Developer', readiness_score: 86, city: 'Chennai' },
    { id: 2, full_name: 'Marcus Vance', target_role: 'Data Scientist', readiness_score: 79, city: 'Bengaluru' },
    { id: 3, full_name: 'Priya Sharma', target_role: 'Full Stack Developer', readiness_score: 92, city: 'Coimbatore' },
    { id: 4, full_name: 'Arjun Nair', target_role: 'Backend Engineer', readiness_score: 74, city: 'Chennai' },
    { id: 5, full_name: 'Meera Krishnan', target_role: 'Data Analyst', readiness_score: 88, city: 'Madurai' },
  ],
  applications: [
    { id: 101, candidate_id: 1, company: 'Zoho Corp', status: 'INTERVIEW', match_score: 91 },
    { id: 102, candidate_id: 2, company: 'Freshworks', status: 'APPLIED', match_score: 84 },
    { id: 103, candidate_id: 3, company: 'TCS Digital', status: 'OFFER', match_score: 94 },
    { id: 104, candidate_id: 3, company: 'Chargebee', status: 'INTERVIEW', match_score: 89 },
    { id: 105, candidate_id: 4, company: 'PayPal India', status: 'SCREENING', match_score: 78 },
  ],
};

export interface SqlExecutionResult {
  ok: boolean;
  columns: string[];
  rows: Array<Record<string, string | number | null>>;
  rowCount: number;
  executionTimeMs: number;
  error?: string;
}

function parseValue(raw: string): string | number {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }
  const num = Number(trimmed);
  return Number.isNaN(num) ? trimmed : num;
}

function evaluateWhere(row: Record<string, string | number>, whereClause: string): boolean {
  const conditions = whereClause.split(/\s+AND\s+/i);
  for (const cond of conditions) {
    const match = cond.trim().match(/^([a-zA-Z0-9_.]+)\s*(=|!=|<>|>=|<=|>|<|LIKE)\s*(.+)$/i);
    if (!match) {
      throw new Error(`Unsupported WHERE condition: "${cond.trim()}"`);
    }
    const [, colRaw, opRaw, valRaw] = match;
    const col = colRaw.includes('.') ? colRaw.split('.').pop()! : colRaw;
    const cell = row[col] ?? row[colRaw];
    const target = parseValue(valRaw);
    const op = opRaw.toUpperCase();

    if (cell === undefined) {
      throw new Error(`Unknown column in WHERE clause: "${colRaw}"`);
    }

    if (op === '=') {
      if (String(cell).toLowerCase() !== String(target).toLowerCase()) return false;
    } else if (op === '!=' || op === '<>') {
      if (String(cell).toLowerCase() === String(target).toLowerCase()) return false;
    } else if (op === '>') {
      if (Number(cell) <= Number(target)) return false;
    } else if (op === '<') {
      if (Number(cell) >= Number(target)) return false;
    } else if (op === '>=') {
      if (Number(cell) < Number(target)) return false;
    } else if (op === '<=') {
      if (Number(cell) > Number(target)) return false;
    } else if (op === 'LIKE') {
      const regex = new RegExp(
        '^' + String(target).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$',
        'i'
      );
      if (!regex.test(String(cell))) return false;
    }
  }
  return true;
}

export function executeSqlQuery(query: string): SqlExecutionResult {
  return executeSqlWithDataset(query, SQL_SANDBOX_TABLES as unknown as Record<string, Array<Record<string, string | number>>>);
}

export function executeSqlWithDataset(
  query: string,
  tables: Record<string, Array<Record<string, string | number>>> = SQL_SANDBOX_TABLES as unknown as Record<string, Array<Record<string, string | number>>>
): SqlExecutionResult {
  const t0 = Date.now();
  const normalized = query.trim().replace(/;+\s*$/, '').replace(/\s+/g, ' ');

  if (!normalized) {
    return { ok: false, columns: [], rows: [], rowCount: 0, executionTimeMs: 0, error: 'SQL query cannot be empty.' };
  }

  if (!/^SELECT\s+/i.test(normalized)) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs: Date.now() - t0,
      error: 'Read-only sandbox: Only SELECT queries are permitted.',
    };
  }

  try {
    const selectMatch = normalized.match(
      /^SELECT\s+(DISTINCT\s+)?(.+?)\s+FROM\s+([a-zA-Z0-9_]+)(?:\s+(?:AS\s+)?([a-zA-Z0-9_]+))?(?:\s+(?:INNER\s+)?JOIN\s+([a-zA-Z0-9_]+)(?:\s+(?:AS\s+)?([a-zA-Z0-9_]+))?\s+ON\s+([a-zA-Z0-9_.]+)\s*=\s*([a-zA-Z0-9_.]+))?(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+(.+?))?(?:\s+HAVING\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i
    );

    if (!selectMatch) {
      throw new Error('Could not parse SQL SELECT syntax. Supported clauses: SELECT, FROM, JOIN ... ON, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.');
    }

    const [
      ,
      distinctFlag,
      selectColsRaw,
      baseTableRaw,
      baseAlias,
      joinTableRaw,
      joinAlias,
      joinLeft,
      joinRight,
      whereClause,
      groupByClause,
      havingClause,
      orderByClause,
      limitRaw,
    ] = selectMatch;

    const baseTableName = baseTableRaw.toLowerCase();
    const baseTable = tables[baseTableName];
    if (!baseTable) {
      throw new Error(`Unknown table "${baseTableRaw}". Available tables: ${Object.keys(tables).join(', ')}.`);
    }

    let workingRows: Array<Record<string, string | number>> = baseTable.map((r) => {
      const prefixed: Record<string, string | number> = { ...r };
      const prefix = baseAlias || baseTableRaw;
      Object.entries(r).forEach(([k, v]) => {
        prefixed[`${prefix}.${k}`] = v;
      });
      return prefixed;
    });

    if (joinTableRaw) {
      const joinTable = tables[joinTableRaw.toLowerCase()];
      if (!joinTable) {
        throw new Error(`Unknown JOIN table "${joinTableRaw}".`);
      }
      const jPrefix = joinAlias || joinTableRaw;
      const joined: Array<Record<string, string | number>> = [];
      for (const leftRow of workingRows) {
        for (const rightRow of joinTable) {
          const rPrefixed: Record<string, string | number> = {};
          Object.entries(rightRow).forEach(([k, v]) => {
            rPrefixed[`${jPrefix}.${k}`] = v;
          });
          const merged = { ...rightRow, ...leftRow, ...rPrefixed };
          const lVal = leftRow[joinLeft] ?? leftRow[joinLeft.split('.').pop()!];
          const rVal = rPrefixed[joinRight] ?? rightRow[joinRight.split('.').pop()!];
          if (lVal !== undefined && lVal === rVal) {
            joined.push(merged);
          }
        }
      }
      workingRows = joined;
    }

    if (whereClause) {
      workingRows = workingRows.filter((row) => evaluateWhere(row, whereClause));
    }

    const selectItems = selectColsRaw.split(',').map((s) => s.trim());
    const hasAggregate = selectItems.some((item) => /^(COUNT|AVG|SUM|MIN|MAX)\s*\(/i.test(item));

    let resultRows: Array<Record<string, string | number | null>> = [];
    let resultCols: string[] = [];

    if (groupByClause || hasAggregate) {
      const groupCol = groupByClause ? groupByClause.trim().split('.').pop()! : '__all__';
      const groups = new Map<string, Array<Record<string, string | number>>>();
      for (const row of workingRows) {
        const key = groupCol === '__all__' ? '__all__' : String(row[groupCol] ?? '');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(row);
      }

      for (const [, groupRows] of Array.from(groups.entries())) {
        const out: Record<string, string | number | null> = {};
        for (const item of selectItems) {
          const aliasMatch = item.match(/^(.+?)\s+AS\s+([a-zA-Z0-9_]+)$/i);
          const expr = aliasMatch ? aliasMatch[1].trim() : item;
          const outKey = aliasMatch ? aliasMatch[2] : expr;

          const aggMatch = expr.match(/^(COUNT|AVG|SUM|MIN|MAX)\s*\(\s*([^)]+)\s*\)$/i);
          if (aggMatch) {
            const fn = aggMatch[1].toUpperCase();
            const arg = aggMatch[2].trim().split('.').pop()!;
            if (fn === 'COUNT') {
              out[outKey] = groupRows.length;
            } else {
              const nums = groupRows.map((r) => Number(r[arg])).filter((n) => !Number.isNaN(n));
              if (nums.length === 0) out[outKey] = null;
              else if (fn === 'SUM') out[outKey] = nums.reduce((a, b) => a + b, 0);
              else if (fn === 'AVG') out[outKey] = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
              else if (fn === 'MIN') out[outKey] = Math.min(...nums);
              else if (fn === 'MAX') out[outKey] = Math.max(...nums);
            }
          } else {
            const col = expr.split('.').pop()!;
            out[outKey] = groupRows[0]?.[expr] ?? groupRows[0]?.[col] ?? null;
          }
        }
        resultRows.push(out);
      }
      resultRows = resultRows.filter((row) => {
        if (!havingClause) return true;
        const hMatch = havingClause.trim().match(/^(COUNT\([^)]+\)|AVG\([^)]+\)|SUM\([^)]+\)|[a-zA-Z0-9_]+)\s*(>=|<=|>|<|=|!=)\s*(\d+(?:\.\d+)?)$/i);
        if (!hMatch) return true;
        const [, lhsRaw, op, numStr] = hMatch;
        const target = Number(numStr);
        const valKey = Object.keys(row).find((k) => k.toLowerCase() === lhsRaw.toLowerCase()) || Object.keys(row).find((k) => k.toLowerCase().includes('count') && lhsRaw.toLowerCase().startsWith('count'));
        const cell = valKey ? Number(row[valKey]) : NaN;
        if (Number.isNaN(cell)) return true;
        if (op === '>=') return cell >= target;
        if (op === '<=') return cell <= target;
        if (op === '>') return cell > target;
        if (op === '<') return cell < target;
        if (op === '=') return cell === target;
        if (op === '!=') return cell !== target;
        return true;
      });
      resultCols = Object.keys(resultRows[0] || {});
    } else {
      if (selectItems.length === 1 && selectItems[0] === '*') {
        const sampleKeys = Object.keys(baseTable[0] || {});
        resultCols = sampleKeys;
        resultRows = workingRows.map((r) => {
          const clean: Record<string, string | number | null> = {};
          sampleKeys.forEach((k) => {
            clean[k] = r[k] ?? null;
          });
          return clean;
        });
      } else {
        resultRows = workingRows.map((r) => {
          const out: Record<string, string | number | null> = {};
          for (const item of selectItems) {
            const aliasMatch = item.match(/^(.+?)\s+AS\s+([a-zA-Z0-9_]+)$/i);
            const expr = aliasMatch ? aliasMatch[1].trim() : item;
            const outKey = aliasMatch ? aliasMatch[2] : expr.split('.').pop()!;
            const col = expr.split('.').pop()!;
            const val = r[expr] !== undefined ? r[expr] : r[col];
            if (val === undefined) {
              throw new Error(`Unknown column "${expr}"`);
            }
            out[outKey] = val;
          }
          return out;
        });
        resultCols =
          resultRows.length > 0
            ? Object.keys(resultRows[0])
            : selectItems.map((i) => i.split(/\s+AS\s+/i).pop()!.split('.').pop()!);
      }
    }

    if (distinctFlag) {
      const seen = new Set<string>();
      resultRows = resultRows.filter((r) => {
        const sig = JSON.stringify(r);
        if (seen.has(sig)) return false;
        seen.add(sig);
        return true;
      });
    }

    if (orderByClause) {
      const [ordColRaw, ordDirRaw] = orderByClause.trim().split(/\s+/);
      const ordCol = ordColRaw.split('.').pop()!;
      const desc = ordDirRaw?.toUpperCase() === 'DESC';
      resultRows.sort((a, b) => {
        const av = a[ordCol] ?? a[ordColRaw];
        const bv = b[ordCol] ?? b[ordColRaw];
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        const cmp = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
        return desc ? -cmp : cmp;
      });
    }

    if (limitRaw) {
      resultRows = resultRows.slice(0, Math.max(0, parseInt(limitRaw, 10)));
    }

    return {
      ok: true,
      columns: resultCols,
      rows: resultRows,
      rowCount: resultRows.length,
      executionTimeMs: Date.now() - t0,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      columns: [],
      rows: [],
      rowCount: 0,
      executionTimeMs: Date.now() - t0,
      error: err instanceof Error ? err.message : 'SQL execution failed.',
    };
  }
}
