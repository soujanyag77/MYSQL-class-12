/**
 * Lightweight In-Browser MySQL Engine for Class XII CS (083)
 * Supports SELECT (with step-by-step execution trace), Joins, Aggregates,
 * GROUP BY / HAVING, ORDER BY, INSERT, UPDATE, DELETE, CREATE TABLE, ALTER TABLE, DESC.
 * Works both in browser (window.MiniSQL) and Node.js (module.exports).
 */
(function (root) {
  'use strict';

  const KEYWORDS = new Set([
    'SELECT', 'DISTINCT', 'FROM', 'WHERE', 'GROUP', 'BY', 'HAVING', 'ORDER',
    'ASC', 'DESC', 'AS', 'AND', 'OR', 'NOT', 'IS', 'NULL', 'IN', 'BETWEEN',
    'LIKE', 'NATURAL', 'INNER', 'CROSS', 'JOIN', 'ON', 'INSERT', 'INTO',
    'VALUES', 'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE', 'ALTER', 'ADD',
    'MODIFY', 'CHANGE', 'DROP', 'COLUMN', 'PRIMARY', 'KEY', 'UNIQUE',
    'DEFAULT', 'CHECK', 'REFERENCES', 'FOREIGN', 'DESCRIBE', 'SHOW', 'TABLES'
  ]);

  function cloneTable(tbl) {
    return {
      name: tbl.name,
      columns: tbl.columns.slice(),
      types: tbl.types ? tbl.types.slice() : tbl.columns.map(() => 'VARCHAR(30)'),
      pk: tbl.pk ? tbl.pk.slice() : [],
      rows: tbl.rows.map(r => r.slice())
    };
  }

  function tokenize(sql) {
    const tokens = [];
    let i = 0;
    const n = sql.length;
    while (i < n) {
      const ch = sql[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '-' && sql[i + 1] === '-') {
        while (i < n && sql[i] !== '\n') i++;
        continue;
      }
      if (ch === "'" || ch === '"') {
        const q = ch;
        let val = '';
        i++;
        while (i < n) {
          if (sql[i] === '\\' && i + 1 < n) { val += sql[i + 1]; i += 2; continue; }
          if (sql[i] === q && sql[i + 1] === q) { val += q; i += 2; continue; }
          if (sql[i] === q) { i++; break; }
          val += sql[i++];
        }
        tokens.push({ type: 'STR', value: val });
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(sql[i + 1] || ''))) {
        let num = '';
        while (i < n && /[0-9.]/.test(sql[i])) num += sql[i++];
        tokens.push({ type: 'NUM', value: Number(num) });
        continue;
      }
      const two = sql.slice(i, i + 2);
      if (['<=', '>=', '<>', '!='].includes(two)) {
        tokens.push({ type: 'OP', value: two });
        i += 2;
        continue;
      }
      if ('=<>+-*/(),.;'.includes(ch)) {
        tokens.push({ type: 'SYM', value: ch });
        i++;
        continue;
      }
      if (/[A-Za-z_`]/.test(ch)) {
        let id = '';
        if (ch === '`') {
          i++;
          while (i < n && sql[i] !== '`') id += sql[i++];
          if (sql[i] === '`') i++;
          tokens.push({ type: 'ID', value: id });
        } else {
          while (i < n && /[A-Za-z0-9_$]/.test(sql[i])) id += sql[i++];
          const up = id.toUpperCase();
          tokens.push({ type: KEYWORDS.has(up) ? 'KW' : 'ID', value: KEYWORDS.has(up) ? up : id });
        }
        continue;
      }
      throw new Error(`Unexpected character "${ch}" near "${sql.slice(Math.max(0, i - 6), i + 10)}"`);
    }
    return tokens;
  }

  function makeParser(tokens) {
    let pos = 0;
    const peek = (k = 0) => tokens[pos + k] || null;
    const next = () => tokens[pos++] || null;
    const isKW = (w, k = 0) => {
      const t = peek(k);
      return t && (t.type === 'KW' || t.type === 'ID') && String(t.value).toUpperCase() === w;
    };
    const isSYM = (s, k = 0) => {
      const t = peek(k);
      return t && (t.type === 'SYM' || t.type === 'OP') && t.value === s;
    };
    const eatKW = w => {
      if (!isKW(w)) return false;
      pos++;
      return true;
    };
    const expectKW = w => {
      if (!eatKW(w)) throw new Error(`Expected ${w}, found "${peek() ? peek().value : 'end of query'}"`);
    };
    const eatSYM = s => {
      if (!isSYM(s)) return false;
      pos++;
      return true;
    };
    const expectSYM = s => {
      if (!eatSYM(s)) throw new Error(`Expected "${s}", found "${peek() ? peek().value : 'end of query'}"`);
    };
    const readIdent = () => {
      const t = next();
      if (!t || (t.type !== 'ID' && t.type !== 'KW')) {
        throw new Error(`Expected identifier, found "${t ? t.value : 'end of query'}"`);
      }
      return String(t.value);
    };
    return { peek, next, isKW, isSYM, eatKW, expectKW, eatSYM, expectSYM, readIdent, getPos: () => pos };
  }

  /* -------- Expression Parser -------- */
  const AGG_NAMES = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

  function parseExpr(p) {
    return parseOr(p);
  }
  function parseOr(p) {
    let left = parseAnd(p);
    while (p.eatKW('OR')) {
      left = { kind: 'bin', op: 'OR', left, right: parseAnd(p) };
    }
    return left;
  }
  function parseAnd(p) {
    let left = parseNot(p);
    while (p.eatKW('AND')) {
      left = { kind: 'bin', op: 'AND', left, right: parseNot(p) };
    }
    return left;
  }
  function parseNot(p) {
    if (p.eatKW('NOT')) {
      return { kind: 'not', expr: parseNot(p) };
    }
    return parsePredicate(p);
  }
  function parsePredicate(p) {
    let left = parseAdd(p);
    if (p.eatKW('IS')) {
      const neg = p.eatKW('NOT');
      p.expectKW('NULL');
      return { kind: 'isnull', expr: left, neg };
    }
    let neg = false;
    if (p.isKW('NOT') && (p.isKW('BETWEEN', 1) || p.isKW('IN', 1) || p.isKW('LIKE', 1))) {
      p.next();
      neg = true;
    }
    if (p.eatKW('BETWEEN')) {
      const low = parseAdd(p);
      p.expectKW('AND');
      const high = parseAdd(p);
      return { kind: 'between', expr: left, low, high, neg };
    }
    if (p.eatKW('IN')) {
      p.expectSYM('(');
      const list = [];
      if (!p.isSYM(')')) {
        do { list.push(parseAdd(p)); } while (p.eatSYM(','));
      }
      p.expectSYM(')');
      return { kind: 'in', expr: left, list, neg };
    }
    if (p.eatKW('LIKE')) {
      const pat = parseAdd(p);
      return { kind: 'like', expr: left, pat, neg };
    }
    if (neg) throw new Error('Invalid NOT predicate');
    const t = p.peek();
    if (t && ['=', '<', '>', '<=', '>=', '<>', '!='].includes(t.value)) {
      p.next();
      const right = parseAdd(p);
      return { kind: 'cmp', op: t.value, left, right };
    }
    return left;
  }
  function parseAdd(p) {
    let left = parseMul(p);
    while (p.isSYM('+') || p.isSYM('-')) {
      const op = p.next().value;
      left = { kind: 'arith', op, left, right: parseMul(p) };
    }
    return left;
  }
  function parseMul(p) {
    let left = parseUnary(p);
    while (p.isSYM('*') || p.isSYM('/')) {
      const op = p.next().value;
      left = { kind: 'arith', op, left, right: parseUnary(p) };
    }
    return left;
  }
  function parseUnary(p) {
    if (p.eatSYM('-')) {
      const e = parseUnary(p);
      if (e.kind === 'lit' && typeof e.value === 'number') return { kind: 'lit', value: -e.value };
      return { kind: 'arith', op: '-', left: { kind: 'lit', value: 0 }, right: e };
    }
    if (p.eatSYM('+')) return parseUnary(p);
    return parseAtom(p);
  }
  function parseAtom(p) {
    const t = p.peek();
    if (!t) throw new Error('Unexpected end of expression');
    if (t.type === 'NUM' || t.type === 'STR') {
      p.next();
      return { kind: 'lit', value: t.value };
    }
    if (p.eatKW('NULL')) return { kind: 'lit', value: null };
    if (p.eatSYM('(')) {
      const e = parseExpr(p);
      p.expectSYM(')');
      return e;
    }
    if (t.type === 'ID' || t.type === 'KW') {
      const name = String(p.next().value);
      const up = name.toUpperCase();
      if (p.eatSYM('(')) {
        let distinct = false;
        let arg = null;
        if (p.eatSYM('*')) {
          arg = { kind: 'star' };
        } else {
          if (p.eatKW('DISTINCT')) distinct = true;
          if (!p.isSYM(')')) arg = parseExpr(p);
        }
        p.expectSYM(')');
        if (AGG_NAMES.has(up)) {
          return { kind: 'agg', fn: up, distinct, arg };
        }
        return { kind: 'fn', fn: up, arg };
      }
      if (p.eatSYM('.')) {
        if (p.eatSYM('*')) return { kind: 'col', table: name, col: '*' };
        const col = p.readIdent();
        return { kind: 'col', table: name, col };
      }
      return { kind: 'col', table: null, col: name };
    }
    throw new Error(`Unexpected token "${t.value}" in expression`);
  }

  function hasAgg(node) {
    if (!node || typeof node !== 'object') return false;
    if (node.kind === 'agg') return true;
    return hasAgg(node.left) || hasAgg(node.right) || hasAgg(node.expr) || hasAgg(node.arg) ||
      hasAgg(node.low) || hasAgg(node.high) || hasAgg(node.pat) ||
      (Array.isArray(node.list) && node.list.some(hasAgg));
  }

  function exprLabel(node) {
    if (!node) return '';
    switch (node.kind) {
      case 'lit': return node.value === null ? 'NULL' : String(node.value);
      case 'col': return node.table ? `${node.table}.${node.col}` : node.col;
      case 'star': return '*';
      case 'agg': return `${node.fn}(${node.distinct ? 'DISTINCT ' : ''}${exprLabel(node.arg)})`;
      case 'fn': return `${node.fn}(${exprLabel(node.arg)})`;
      case 'arith': return `${exprLabel(node.left)}${node.op}${exprLabel(node.right)}`;
      default: return 'expr';
    }
  }

  /* -------- Evaluation (SQL 3-valued logic) -------- */
  function resolveCol(ctxRow, table, col) {
    const colLow = col.toLowerCase();
    if (table) {
      const tLow = table.toLowerCase();
      const hit = ctxRow.fields.find(f => f.aliasLow === tLow && f.colLow === colLow);
      if (!hit) throw new Error(`Unknown column '${table}.${col}'`);
      return ctxRow.values[hit.idx];
    }
    const matches = ctxRow.fields.filter(f => f.colLow === colLow);
    if (matches.length === 0) throw new Error(`Unknown column '${col}'`);
    if (matches.length > 1) throw new Error(`Column '${col}' is ambiguous — qualify it as Table.${col}`);
    return ctxRow.values[matches[0].idx];
  }

  function compareVals(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    const na = Number(a), nb = Number(b);
    if (a !== '' && b !== '' && typeof a !== 'boolean' && typeof b !== 'boolean' && !Number.isNaN(na) && !Number.isNaN(nb) &&
        (typeof a === 'number' || typeof b === 'number')) {
      return na - nb;
    }
    const sa = String(a).toLowerCase(), sb = String(b).toLowerCase();
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }

  function likeToRegex(pattern) {
    let re = '^';
    for (let i = 0; i < pattern.length; i++) {
      const c = pattern[i];
      if (c === '%') re += '[\\s\\S]*';
      else if (c === '_') re += '[\\s\\S]';
      else re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    re += '$';
    return new RegExp(re, 'i');
  }

  function evalExpr(node, ctxRow, groupRows) {
    switch (node.kind) {
      case 'lit': return node.value;
      case 'col': return resolveCol(ctxRow, node.table, node.col);
      case 'arith': {
        const l = evalExpr(node.left, ctxRow, groupRows);
        const r = evalExpr(node.right, ctxRow, groupRows);
        if (l === null || r === null) return null;
        const nl = Number(l), nr = Number(r);
        if (Number.isNaN(nl) || Number.isNaN(nr)) return null;
        if (node.op === '+') return nl + nr;
        if (node.op === '-') return nl - nr;
        if (node.op === '*') return Math.round((nl * nr) * 1e9) / 1e9;
        if (node.op === '/') return nr === 0 ? null : Math.round((nl / nr) * 1e6) / 1e6;
        return null;
      }
      case 'not': {
        const v = evalExpr(node.expr, ctxRow, groupRows);
        if (v === null) return null;
        return !v;
      }
      case 'bin': {
        const l = evalExpr(node.left, ctxRow, groupRows);
        const r = evalExpr(node.right, ctxRow, groupRows);
        if (node.op === 'AND') {
          if (l === false || r === false) return false;
          if (l === null || r === null) return null;
          return Boolean(l && r);
        }
        if (node.op === 'OR') {
          if (l === true || r === true) return true;
          if (l === null || r === null) return null;
          return Boolean(l || r);
        }
        return null;
      }
      case 'isnull': {
        const v = evalExpr(node.expr, ctxRow, groupRows);
        return node.neg ? v !== null : v === null;
      }
      case 'cmp': {
        const l = evalExpr(node.left, ctxRow, groupRows);
        const r = evalExpr(node.right, ctxRow, groupRows);
        if (l === null || r === null) return null;
        const c = compareVals(l, r);
        switch (node.op) {
          case '=': return c === 0;
          case '<>': case '!=': return c !== 0;
          case '<': return c < 0;
          case '>': return c > 0;
          case '<=': return c <= 0;
          case '>=': return c >= 0;
        }
        return false;
      }
      case 'between': {
        const v = evalExpr(node.expr, ctxRow, groupRows);
        const lo = evalExpr(node.low, ctxRow, groupRows);
        const hi = evalExpr(node.high, ctxRow, groupRows);
        if (v === null || lo === null || hi === null) return null;
        const inside = compareVals(v, lo) >= 0 && compareVals(v, hi) <= 0;
        return node.neg ? !inside : inside;
      }
      case 'in': {
        const v = evalExpr(node.expr, ctxRow, groupRows);
        if (v === null) return null;
        let hasNull = false;
        for (const item of node.list) {
          const iv = evalExpr(item, ctxRow, groupRows);
          if (iv === null) { hasNull = true; continue; }
          if (compareVals(v, iv) === 0) return node.neg ? false : true;
        }
        if (hasNull) return null;
        return node.neg ? true : false;
      }
      case 'like': {
        const v = evalExpr(node.expr, ctxRow, groupRows);
        const pat = evalExpr(node.pat, ctxRow, groupRows);
        if (v === null || pat === null) return null;
        const m = likeToRegex(String(pat)).test(String(v));
        return node.neg ? !m : m;
      }
      case 'fn': {
        const v = node.arg ? evalExpr(node.arg, ctxRow, groupRows) : null;
        if (v === null) return null;
        if (node.fn === 'UPPER' || node.fn === 'UCASE') return String(v).toUpperCase();
        if (node.fn === 'LOWER' || node.fn === 'LCASE') return String(v).toLowerCase();
        if (node.fn === 'LENGTH') return String(v).length;
        if (node.fn === 'ROUND') return Math.round(Number(v));
        if (node.fn === 'YEAR') return Number(String(v).slice(0, 4));
        if (node.fn === 'MONTH') return Number(String(v).slice(5, 7));
        throw new Error(`Unsupported function ${node.fn}`);
      }
      case 'agg': {
        const rows = groupRows || (ctxRow ? [ctxRow] : []);
        if (node.fn === 'COUNT' && node.arg && node.arg.kind === 'star') {
          return rows.length;
        }
        let vals = rows.map(r => evalExpr(node.arg, r, null)).filter(v => v !== null);
        if (node.distinct) {
          const seen = new Set();
          vals = vals.filter(v => {
            const k = typeof v + ':' + String(v).toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        }
        if (node.fn === 'COUNT') return vals.length;
        if (vals.length === 0) return null;
        if (node.fn === 'SUM') {
          return Math.round(vals.reduce((a, b) => a + Number(b), 0) * 1e9) / 1e9;
        }
        if (node.fn === 'AVG') {
          const sum = vals.reduce((a, b) => a + Number(b), 0);
          return Math.round((sum / vals.length) * 100) / 100;
        }
        if (node.fn === 'MIN') {
          return vals.reduce((a, b) => compareVals(a, b) <= 0 ? a : b);
        }
        if (node.fn === 'MAX') {
          return vals.reduce((a, b) => compareVals(a, b) >= 0 ? a : b);
        }
        throw new Error(`Unsupported aggregate ${node.fn}`);
      }
      default:
        throw new Error(`Cannot evaluate node ${node.kind}`);
    }
  }

  function findTable(schema, name) {
    const low = name.toLowerCase();
    const key = Object.keys(schema).find(k => k.toLowerCase() === low);
    if (!key) throw new Error(`Table '${name}' doesn't exist`);
    return schema[key];
  }

  function buildFields(tbl, alias) {
    return tbl.columns.map((c, idx) => ({
      table: tbl.name,
      alias: alias || tbl.name,
      aliasLow: (alias || tbl.name).toLowerCase(),
      col: c,
      colLow: c.toLowerCase(),
      idx
    }));
  }

  function makeCtxRow(fields, values, rowIds) {
    return { fields, values, rowIds: rowIds || [] };
  }

  /* -------- SELECT Executor -------- */
  function execSelect(p, schema) {
    p.expectKW('SELECT');
    const distinct = p.eatKW('DISTINCT');

    const selectItems = [];
    do {
      if (p.eatSYM('*')) {
        selectItems.push({ star: true, table: null });
      } else {
        const expr = parseExpr(p);
        let alias = null;
        if (p.eatKW('AS')) {
          const t = p.peek();
          if (t && t.type === 'STR') { p.next(); alias = t.value; }
          else alias = p.readIdent();
        } else if (p.peek() && (p.peek().type === 'ID') && !p.isKW('FROM')) {
          alias = p.readIdent();
        }
        selectItems.push({ star: false, expr, alias });
      }
    } while (p.eatSYM(','));

    p.expectKW('FROM');

    // Parse FROM tables & joins
    const firstName = p.readIdent();
    const firstTbl = findTable(schema, firstName);
    let firstAlias = firstTbl.name;
    if (p.eatKW('AS')) firstAlias = p.readIdent();
    else if (p.peek() && p.peek().type === 'ID') firstAlias = p.readIdent();

    let fields = buildFields(firstTbl, firstAlias);
    let rows = firstTbl.rows.map((r, idx) => makeCtxRow(fields, r.slice(), [idx]));
    let joinType = null;

    while (p.isSYM(',') || p.isKW('NATURAL') || p.isKW('INNER') || p.isKW('CROSS') || p.isKW('JOIN')) {
      let mode = 'CROSS';
      if (p.eatSYM(',')) {
        mode = 'CROSS';
      } else if (p.eatKW('NATURAL')) {
        p.expectKW('JOIN');
        mode = 'NATURAL';
      } else if (p.eatKW('INNER')) {
        p.expectKW('JOIN');
        mode = 'INNER';
      } else if (p.eatKW('CROSS')) {
        p.expectKW('JOIN');
        mode = 'CROSS';
      } else if (p.eatKW('JOIN')) {
        mode = 'INNER';
      }
      joinType = mode;

      const nextName = p.readIdent();
      const nextTbl = findTable(schema, nextName);
      let nextAlias = nextTbl.name;
      if (p.eatKW('AS')) nextAlias = p.readIdent();
      else if (p.peek() && p.peek().type === 'ID') nextAlias = p.readIdent();

      let onExpr = null;
      if (mode === 'INNER' && p.eatKW('ON')) {
        onExpr = parseExpr(p);
      }

      if (mode === 'NATURAL') {
        const rightColsLow = nextTbl.columns.map(c => c.toLowerCase());
        const common = fields.filter(f => rightColsLow.includes(f.colLow));
        const commonSet = new Set(common.map(f => f.colLow));
        const keptRight = nextTbl.columns
          .map((c, idx) => ({ col: c, colLow: c.toLowerCase(), idx }))
          .filter(x => !commonSet.has(x.colLow));

        // Common columns first (MySQL NATURAL JOIN style), then remaining left, then remaining right
        const leftNonCommon = fields.filter(f => !commonSet.has(f.colLow));
        const orderedLeft = [...common, ...leftNonCommon];
        const newFields = [
          ...orderedLeft.map((f, i) => ({ ...f, idx: i })),
          ...keptRight.map((r, i) => ({
            table: nextTbl.name,
            alias: nextAlias,
            aliasLow: nextAlias.toLowerCase(),
            col: r.col,
            colLow: r.colLow,
            idx: orderedLeft.length + i
          }))
        ];
        const newRows = [];
        for (const lr of rows) {
          for (let rIdx = 0; rIdx < nextTbl.rows.length; rIdx++) {
            const rr = nextTbl.rows[rIdx];
            const ok = common.every(cf => {
              const rColIdx = nextTbl.columns.findIndex(c => c.toLowerCase() === cf.colLow);
              const lv = lr.values[cf.idx];
              const rv = rr[rColIdx];
              return lv !== null && rv !== null && compareVals(lv, rv) === 0;
            });
            if (ok) {
              const vals = [
                ...orderedLeft.map(f => lr.values[f.idx]),
                ...keptRight.map(r => rr[r.idx])
              ];
              newRows.push(makeCtxRow(newFields, vals, [...lr.rowIds, rIdx]));
            }
          }
        }
        fields = newFields;
        rows = newRows;
      } else {
        const rightFields = buildFields(nextTbl, nextAlias).map((f, i) => ({ ...f, idx: fields.length + i }));
        const combinedFields = [...fields, ...rightFields];
        const newRows = [];
        for (const lr of rows) {
          for (let rIdx = 0; rIdx < nextTbl.rows.length; rIdx++) {
            const rr = nextTbl.rows[rIdx];
            const candidate = makeCtxRow(combinedFields, [...lr.values, ...rr], [...lr.rowIds, rIdx]);
            if (!onExpr || evalExpr(onExpr, candidate, null) === true) {
              newRows.push(candidate);
            }
          }
        }
        fields = combinedFields;
        rows = newRows;
      }
    }

    const trace = {
      fromCount: rows.length,
      fromRows: rows.map(r => r.values.slice()),
      fields: fields.map(f => f.col),
      joinType
    };

    // WHERE
    let whereExpr = null;
    if (p.eatKW('WHERE')) {
      whereExpr = parseExpr(p);
      const passed = [];
      const rowMask = [];
      for (const r of rows) {
        const ok = evalExpr(whereExpr, r, null) === true;
        rowMask.push(ok);
        if (ok) passed.push(r);
      }
      trace.whereMask = rowMask;
      rows = passed;
    } else {
      trace.whereMask = rows.map(() => true);
    }
    trace.afterWhereCount = rows.length;

    // GROUP BY
    const groupCols = [];
    if (p.eatKW('GROUP')) {
      p.expectKW('BY');
      do { groupCols.push(parseExpr(p)); } while (p.eatSYM(','));
    }

    // HAVING
    let havingExpr = null;
    if (p.eatKW('HAVING')) {
      havingExpr = parseExpr(p);
    }

    const usesAgg = selectItems.some(s => !s.star && hasAgg(s.expr)) || Boolean(havingExpr);
    let groups = [];
    if (groupCols.length > 0) {
      const map = new Map();
      for (const r of rows) {
        const keyParts = groupCols.map(g => evalExpr(g, r, null));
        const key = JSON.stringify(keyParts.map(v => v === null ? null : String(v).toLowerCase()));
        if (!map.has(key)) map.set(key, { keyParts, rows: [] });
        map.get(key).rows.push(r);
      }
      groups = Array.from(map.values());
    } else if (usesAgg) {
      groups = [{ keyParts: [], rows }];
    } else {
      groups = rows.map(r => ({ keyParts: [], rows: [r] }));
    }

    trace.hasGroupBy = groupCols.length > 0;
    trace.groupByLabel = groupCols.map(exprLabel).join(', ');
    trace.groups = groups.map(g => ({
      key: g.keyParts.map(v => v === null ? 'NULL' : v).join(', '),
      count: g.rows.length,
      rows: g.rows.map(r => r.values.slice()),
      passed: havingExpr ? evalExpr(havingExpr, g.rows[0] || makeCtxRow(fields, []), g.rows) === true : true
    }));

    if (havingExpr) {
      groups = groups.filter(g => evalExpr(havingExpr, g.rows[0] || makeCtxRow(fields, []), g.rows) === true);
    }

    // Build output columns
    const outCols = [];
    const evalPlan = [];
    for (const item of selectItems) {
      if (item.star) {
        fields.forEach(f => {
          outCols.push(f.col);
          evalPlan.push({ type: 'field', field: f });
        });
      } else if (item.expr.kind === 'col' && item.expr.col === '*') {
        const tLow = item.expr.table.toLowerCase();
        fields.filter(f => f.aliasLow === tLow).forEach(f => {
          outCols.push(f.col);
          evalPlan.push({ type: 'field', field: f });
        });
      } else {
        outCols.push(item.alias || exprLabel(item.expr));
        evalPlan.push({ type: 'expr', expr: item.expr, alias: item.alias || exprLabel(item.expr) });
      }
    }

    // Project each group into an output row + keep ctx for ORDER BY
    let resultEntries = groups.map(g => {
      const rep = g.rows[0] || makeCtxRow(fields, fields.map(() => null));
      const rowVals = evalPlan.map(ep => {
        if (ep.type === 'field') return rep.values[ep.field.idx];
        return evalExpr(ep.expr, rep, g.rows);
      });
      return { rowVals, rep, groupRows: g.rows };
    });

    // DISTINCT
    if (distinct) {
      const seen = new Set();
      resultEntries = resultEntries.filter(ent => {
        const k = JSON.stringify(ent.rowVals.map(v => v === null ? null : String(v).toLowerCase()));
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    }

    trace.projectedRows = resultEntries.map(e => e.rowVals.slice());

    // ORDER BY
    if (p.eatKW('ORDER')) {
      p.expectKW('BY');
      const orders = [];
      do {
        const expr = parseExpr(p);
        let dir = 'ASC';
        if (p.eatKW('DESC')) dir = 'DESC';
        else p.eatKW('ASC');
        orders.push({ expr, dir });
      } while (p.eatSYM(','));

      resultEntries.sort((a, b) => {
        for (const o of orders) {
          const getOrderVal = ent => {
            if (o.expr.kind === 'col' && !o.expr.table) {
              const aliasIdx = outCols.findIndex(c => c.toLowerCase() === o.expr.col.toLowerCase());
              if (aliasIdx !== -1) return ent.rowVals[aliasIdx];
            }
            return evalExpr(o.expr, ent.rep, ent.groupRows);
          };
          const va = getOrderVal(a);
          const vb = getOrderVal(b);
          if (va === null && vb === null) continue;
          if (va === null) return o.dir === 'ASC' ? -1 : 1;
          if (vb === null) return o.dir === 'ASC' ? 1 : -1;
          const cmp = compareVals(va, vb);
          if (cmp !== 0) return o.dir === 'ASC' ? cmp : -cmp;
        }
        return 0;
      });
    }

    return {
      kind: 'SELECT',
      columns: outCols,
      rows: resultEntries.map(e => e.rowVals),
      trace
    };
  }

  /* -------- DML & DDL Executors -------- */
  function execInsert(p, schema) {
    p.expectKW('INSERT');
    p.expectKW('INTO');
    const tblName = p.readIdent();
    const tbl = cloneTable(findTable(schema, tblName));
    let targetCols = null;
    if (p.eatSYM('(')) {
      targetCols = [];
      do { targetCols.push(p.readIdent()); } while (p.eatSYM(','));
      p.expectSYM(')');
    }
    p.expectKW('VALUES');
    let inserted = 0;
    do {
      p.expectSYM('(');
      const vals = [];
      do { vals.push(evalExpr(parseExpr(p), makeCtxRow([], []), null)); } while (p.eatSYM(','));
      p.expectSYM(')');
      if (targetCols) {
        if (vals.length !== targetCols.length) {
          throw new Error(`Column count (${targetCols.length}) doesn't match value count (${vals.length})`);
        }
        const row = tbl.columns.map(() => null);
        targetCols.forEach((cn, i) => {
          const idx = tbl.columns.findIndex(c => c.toLowerCase() === cn.toLowerCase());
          if (idx === -1) throw new Error(`Unknown column '${cn}' in ${tbl.name}`);
          row[idx] = vals[i];
        });
        tbl.rows.push(row);
      } else {
        if (vals.length !== tbl.columns.length) {
          throw new Error(`Expected ${tbl.columns.length} values for ${tbl.name}, got ${vals.length}`);
        }
        tbl.rows.push(vals);
      }
      inserted++;
    } while (p.eatSYM(','));
    return { kind: 'INSERT', table: tbl, affected: inserted, columns: tbl.columns, rows: tbl.rows };
  }

  function execUpdate(p, schema) {
    p.expectKW('UPDATE');
    const tblName = p.readIdent();
    const tbl = cloneTable(findTable(schema, tblName));
    p.expectKW('SET');
    const assigns = [];
    do {
      const col = p.readIdent();
      p.expectSYM('=');
      const expr = parseExpr(p);
      assigns.push({ col, expr });
    } while (p.eatSYM(','));
    let whereExpr = null;
    if (p.eatKW('WHERE')) whereExpr = parseExpr(p);

    const fields = buildFields(tbl, tbl.name);
    let updated = 0;
    tbl.rows = tbl.rows.map((r, rIdx) => {
      const ctx = makeCtxRow(fields, r, [rIdx]);
      if (!whereExpr || evalExpr(whereExpr, ctx, null) === true) {
        const nr = r.slice();
        for (const a of assigns) {
          const idx = tbl.columns.findIndex(c => c.toLowerCase() === a.col.toLowerCase());
          if (idx === -1) throw new Error(`Unknown column '${a.col}' in ${tbl.name}`);
          nr[idx] = evalExpr(a.expr, ctx, null);
        }
        updated++;
        return nr;
      }
      return r;
    });
    return { kind: 'UPDATE', table: tbl, affected: updated, columns: tbl.columns, rows: tbl.rows };
  }

  function execDelete(p, schema) {
    p.expectKW('DELETE');
    p.expectKW('FROM');
    const tblName = p.readIdent();
    const tbl = cloneTable(findTable(schema, tblName));
    let whereExpr = null;
    if (p.eatKW('WHERE')) whereExpr = parseExpr(p);
    const fields = buildFields(tbl, tbl.name);
    const kept = [];
    let deleted = 0;
    tbl.rows.forEach((r, rIdx) => {
      const ctx = makeCtxRow(fields, r, [rIdx]);
      if (!whereExpr || evalExpr(whereExpr, ctx, null) === true) {
        deleted++;
      } else {
        kept.push(r);
      }
    });
    tbl.rows = kept;
    return { kind: 'DELETE', table: tbl, affected: deleted, columns: tbl.columns, rows: tbl.rows };
  }

  function readDataType(p) {
    const t = p.next();
    if (!t) throw new Error('Expected data type');
    let typeStr = String(t.value).toUpperCase();
    if (p.eatSYM('(')) {
      const args = [];
      while (!p.isSYM(')') && p.peek()) {
        args.push(p.next().value);
      }
      p.expectSYM(')');
      typeStr += `(${args.join('')})`;
    }
    return typeStr;
  }

  function execCreateTable(p) {
    p.expectKW('CREATE');
    p.expectKW('TABLE');
    const name = p.readIdent();
    p.expectSYM('(');
    const defs = [];
    while (!p.isSYM(')') && p.peek()) {
      if (p.eatKW('PRIMARY')) {
        p.expectKW('KEY');
        p.expectSYM('(');
        const pkCol = p.readIdent();
        p.expectSYM(')');
        const hit = defs.find(d => d.field.toLowerCase() === pkCol.toLowerCase());
        if (hit) { hit.key = 'PRI'; hit.nullable = 'NO'; }
      } else if (p.eatKW('FOREIGN')) {
        p.expectKW('KEY');
        p.expectSYM('(');
        p.readIdent();
        p.expectSYM(')');
        p.expectKW('REFERENCES');
        p.readIdent();
        p.expectSYM('(');
        p.readIdent();
        p.expectSYM(')');
      } else {
        const field = p.readIdent();
        const type = readDataType(p);
        let nullable = 'YES', key = '', defVal = 'NULL';
        while (!p.isSYM(',') && !p.isSYM(')') && p.peek()) {
          if (p.eatKW('PRIMARY')) { p.expectKW('KEY'); key = 'PRI'; nullable = 'NO'; }
          else if (p.eatKW('NOT')) { p.expectKW('NULL'); nullable = 'NO'; }
          else if (p.eatKW('UNIQUE')) { key = key || 'UNI'; }
          else if (p.eatKW('DEFAULT')) {
            const v = evalExpr(parseAtom(p), makeCtxRow([], []), null);
            defVal = v === null ? 'NULL' : String(v);
          } else if (p.eatKW('CHECK')) {
            p.expectSYM('(');
            let depth = 1;
            while (depth > 0 && p.peek()) {
              const tk = p.next();
              if (tk.value === '(') depth++;
              else if (tk.value === ')') depth--;
            }
          } else {
            p.next();
          }
        }
        defs.push({ field, type, nullable, key, defVal });
      }
      if (!p.eatSYM(',')) break;
    }
    p.expectSYM(')');
    return {
      kind: 'CREATE_TABLE',
      tableName: name,
      defs,
      columns: ['Field', 'Type', 'Null', 'Key', 'Default'],
      rows: defs.map(d => [d.field, d.type, d.nullable, d.key, d.defVal])
    };
  }

  function execAlterTable(p, schema) {
    p.expectKW('ALTER');
    p.expectKW('TABLE');
    const name = p.readIdent();
    const tbl = cloneTable(findTable(schema, name));
    let action = '';
    if (p.eatKW('ADD')) {
      if (p.eatKW('PRIMARY')) {
        p.expectKW('KEY');
        p.expectSYM('(');
        const col = p.readIdent();
        p.expectSYM(')');
        tbl.pk.push(col);
        action = `Added PRIMARY KEY on ${col}`;
      } else {
        p.eatKW('COLUMN');
        const col = p.readIdent();
        const tp = readDataType(p);
        tbl.columns.push(col);
        tbl.types.push(tp);
        tbl.rows.forEach(r => r.push(null));
        action = `Added column ${col} (${tp})`;
      }
    } else if (p.eatKW('MODIFY')) {
      p.eatKW('COLUMN');
      const col = p.readIdent();
      const tp = readDataType(p);
      const idx = tbl.columns.findIndex(c => c.toLowerCase() === col.toLowerCase());
      if (idx === -1) throw new Error(`Unknown column '${col}'`);
      tbl.types[idx] = tp;
      action = `Modified column ${tbl.columns[idx]} to ${tp}`;
    } else if (p.eatKW('CHANGE')) {
      p.eatKW('COLUMN');
      const oldCol = p.readIdent();
      const newCol = p.readIdent();
      const tp = readDataType(p);
      const idx = tbl.columns.findIndex(c => c.toLowerCase() === oldCol.toLowerCase());
      if (idx === -1) throw new Error(`Unknown column '${oldCol}'`);
      tbl.columns[idx] = newCol;
      tbl.types[idx] = tp;
      action = `Renamed ${oldCol} to ${newCol} (${tp})`;
    } else if (p.eatKW('DROP')) {
      if (p.eatKW('PRIMARY')) {
        p.expectKW('KEY');
        tbl.pk = [];
        action = 'Dropped PRIMARY KEY';
      } else {
        p.eatKW('COLUMN');
        const col = p.readIdent();
        const idx = tbl.columns.findIndex(c => c.toLowerCase() === col.toLowerCase());
        if (idx === -1) throw new Error(`Unknown column '${col}'`);
        tbl.columns.splice(idx, 1);
        tbl.types.splice(idx, 1);
        tbl.rows.forEach(r => r.splice(idx, 1));
        action = `Dropped column ${col}`;
      }
    } else {
      throw new Error('Expected ADD, MODIFY, CHANGE, or DROP in ALTER TABLE');
    }
    return {
      kind: 'ALTER_TABLE',
      table: tbl,
      action,
      columns: ['Field', 'Type'],
      rows: tbl.columns.map((c, i) => [c, tbl.types[i] || 'VARCHAR(30)'])
    };
  }

  function execDesc(p, schema) {
    p.next(); // DESC or DESCRIBE
    const name = p.readIdent();
    const tbl = findTable(schema, name);
    return {
      kind: 'DESC',
      columns: ['Field', 'Type', 'Key'],
      rows: tbl.columns.map((c, i) => [
        c,
        (tbl.types && tbl.types[i]) || 'VARCHAR(30)',
        (tbl.pk && tbl.pk.includes(c)) ? 'PRI' : ''
      ])
    };
  }

  function runSQL(sql, schema) {
    const clean = String(sql || '').trim();
    if (!clean) throw new Error('Please type a SQL command first!');
    const tokens = tokenize(clean);
    if (tokens.length === 0) throw new Error('Empty SQL query');
    const p = makeParser(tokens);
    let res;
    if (p.isKW('SELECT')) res = execSelect(p, schema);
    else if (p.isKW('INSERT')) res = execInsert(p, schema);
    else if (p.isKW('UPDATE')) res = execUpdate(p, schema);
    else if (p.isKW('DELETE')) res = execDelete(p, schema);
    else if (p.isKW('CREATE')) res = execCreateTable(p);
    else if (p.isKW('ALTER')) res = execAlterTable(p, schema);
    else if (p.isKW('DESC') || p.isKW('DESCRIBE')) res = execDesc(p, schema);
    else if (p.isKW('SHOW')) {
      p.next(); p.expectKW('TABLES');
      res = { kind: 'SHOW', columns: ['Tables_in_CBSE_DB'], rows: Object.keys(schema).map(k => [k]) };
    } else {
      throw new Error(`Unsupported command starting with "${p.peek().value}"`);
    }
    p.eatSYM(';');
    if (p.peek()) {
      throw new Error(`Unexpected extra token "${p.peek().value}" (run one command at a time)`);
    }
    return res;
  }

  function tablesEqual(a, b, checkOrder = false) {
    if (!a || !b) return false;
    if (a.columns.length !== b.columns.length) return false;
    if (a.rows.length !== b.rows.length) return false;
    const normRow = r => JSON.stringify(r.map(v => v === null ? null : typeof v === 'number' ? Number(v.toFixed(2)) : String(v).trim().toLowerCase()));
    const ra = a.rows.map(normRow);
    const rb = b.rows.map(normRow);
    if (checkOrder) return ra.every((x, i) => x === rb[i]);
    ra.sort(); rb.sort();
    return ra.every((x, i) => x === rb[i]);
  }

  const api = { runSQL, tablesEqual, cloneTable, tokenize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MiniSQL = api;
})(typeof window !== 'undefined' ? window : globalThis);
