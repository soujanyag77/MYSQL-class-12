/**
 * MySQL Revision Arena – Class XII CS (083) Interactive Controller
 * Connects MiniSQL engine, CBSE PYQ/SQP data, SVG Visual Flow Animator, and Gamification HUD.
 */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const D = window.SQL_DATA;
  const SQL = window.MiniSQL;
  const STORE_KEY = 'mysql_arena_xii_v2';
  const ROSTER_KEY = 'mysql_arena_roster_v2';

  const LEVELS = [
    [0, 'SQL Rookie 🐣'],
    [50, 'Query Scout 🔍'],
    [130, 'Clause Knight 🛡️'],
    [240, 'Join Master 🔗'],
    [380, 'Board Ninja 🥷'],
    [550, 'CBSE Centum 👑']
  ];

  const COLORS = ['#e63973', '#0ca678', '#7048e8', '#1c7ed6', '#f59f00', '#f76707', '#ae3ec9'];

  const DEFAULT_STATE = () => ({
    role: 'student', // 'student' | 'teacher'
    name: '',
    roll: '',
    xp: 0,
    streak: 0,
    sound: true,
    theme: 'light',
    done: {},        // keys like 'b0', 'l0', 'w0', 'g0', 'c0'
    marks: 0,
    mistakes: [],    // { id, tag, question, given, expected, why }
    attemptsLog: [], // { k, label, ok, v, t }
    cw: [],
    lastActive: 0
  });

  const DEFAULT_ROSTER = () => ({
    teacherName: 'Teacher',
    teacherPass: 'CS083',
    fbUrl: '',
    students: {}     // keyed by roll.trim().toLowerCase()
  });

  let state = loadState();
  let roster = loadRoster();

  const FB_URL_RE = /^https:\/\/[a-z0-9.-]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/i;

  // Auto-detect ?db=... classroom sync URL if teacher shared one
  try {
    const urlDb = new URLSearchParams(window.location.search).get('db');
    if (urlDb && FB_URL_RE.test(urlDb.trim())) {
      roster.fbUrl = urlDb.trim().replace(/\/+$/, '');
      saveRoster();
    }
  } catch {}

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return DEFAULT_STATE();
      return Object.assign(DEFAULT_STATE(), JSON.parse(raw));
    } catch {
      return DEFAULT_STATE();
    }
  }

  function loadRoster() {
    try {
      const raw = localStorage.getItem(ROSTER_KEY);
      if (!raw) return DEFAULT_ROSTER();
      const parsed = Object.assign(DEFAULT_ROSTER(), JSON.parse(raw));
      if (parsed.teacherPass === 'CBSE083') parsed.teacherPass = 'CS083';
      return parsed;
    } catch {
      return DEFAULT_ROSTER();
    }
  }

  function saveRoster() {
    try { localStorage.setItem(ROSTER_KEY, JSON.stringify(roster)); } catch {}
  }

  function rollKey(roll) {
    return String(roll || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  }

  let cloudTimer = null;
  function syncStudentToCloud(studentRec) {
    if (!roster.fbUrl || typeof fetch !== 'function') return;
    const key = rollKey(studentRec.roll);
    if (!key) return;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => {
      fetch(`${roster.fbUrl}/students/${encodeURIComponent(key)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentRec)
      }).catch(() => {});
    }, 900);
  }

  function saveState() {
    state.lastActive = Date.now();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    if (state.role === 'student' && state.name && state.roll) {
      const key = rollKey(state.roll);
      const rec = {
        name: state.name,
        roll: state.roll,
        xp: state.xp,
        streak: state.streak,
        done: state.done,
        marks: state.marks,
        mistakes: state.mistakes,
        attemptsLog: state.attemptsLog,
        cw: state.cw,
        lastActive: state.lastActive
      };
      roster.students[key] = rec;
      saveRoster();
      syncStudentToCloud(rec);
    }
  }

  function logAttempt(qKey, label, ok, val) {
    if (state.role !== 'student') return;
    state.attemptsLog.push({
      k: qKey,
      label,
      ok: ok ? 1 : 0,
      v: String(val || '').slice(0, 120),
      t: Date.now()
    });
    if (state.attemptsLog.length > 300) state.attemptsLog.shift();
    saveState();
  }

  /* -------- Arcade Sound FX (Web Audio API, zero assets) -------- */
  let audioCtx = null;
  function playTone(type) {
    if (!state.sound) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const now = audioCtx.currentTime;
      const playNote = (freq, dur, delay, kind = 'triangle', vol = 0.12) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = kind;
        osc.frequency.setValueAtTime(freq, now + delay);
        gain.gain.setValueAtTime(vol, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + delay);
        osc.stop(now + delay + dur);
      };
      if (type === 'win') {
        playNote(523.25, 0.12, 0);
        playNote(659.25, 0.12, 0.08);
        playNote(783.99, 0.22, 0.16);
      } else if (type === 'level') {
        playNote(523.25, 0.11, 0);
        playNote(659.25, 0.11, 0.09);
        playNote(783.99, 0.11, 0.18);
        playNote(1046.5, 0.35, 0.27);
      } else {
        playNote(220, 0.16, 0, 'sawtooth', 0.08);
        playNote(180, 0.2, 0.1, 'sawtooth', 0.08);
      }
    } catch {}
  }

  /* -------- Mascot, Confetti & Gamification -------- */
  let sayTimer = null;
  function say(msg) {
    $('#say').textContent = msg;
    $('#mas').classList.add('up');
    clearTimeout(sayTimer);
    sayTimer = setTimeout(() => $('#mas').classList.remove('up'), 3400);
  }

  function boom(count = 16) {
    const emojis = ['⭐', '🎉', '✨', '🔥', '💎', '🚀', '🏆'];
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.className = 'cf';
      s.textContent = emojis[i % emojis.length];
      s.style.left = (4 + Math.random() * 92) + '%';
      s.style.animationDelay = (Math.random() * 0.45) + 's';
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 2200);
    }
  }

  const countDone = prefix => Object.keys(state.done).filter(k => k.startsWith(prefix)).length;
  const TOTAL_TASKS =
    D.BLOCK_BUILDERS.length +
    D.SKELETON_LAB.length +
    D.WRITE_ARENA.length +
    D.OUTPUT_LAB.length +
    D.CBSE_VAULT.length;

  const BADGES = [
    ['🥉', 'First Win (10+ XP)', () => state.xp >= 10],
    ['🔥', '3-Combo Streak', () => state.streak >= 3],
    ['⚡', '7-Combo Unstoppable', () => state.streak >= 7],
    ['🧱', 'Block Builder Master', () => countDone('b') >= D.BLOCK_BUILDERS.length],
    ['🧩', 'Skeleton Lab Pro', () => countDone('l') >= D.SKELETON_LAB.length],
    ['⌨️', 'Live SQL Coder (5+)', () => countDone('w') >= 5],
    ['👨‍💻', 'SQL Architect (All 14)', () => countDone('w') >= D.WRITE_ARENA.length],
    ['🔮', 'Output Oracle', () => countDone('g') >= D.OUTPUT_LAB.length],
    ['📜', 'CBSE Challenger (10+)', () => countDone('c') >= 10],
    ['🏆', 'CBSE Vault Master', () => countDone('c') >= D.CBSE_VAULT.length],
    ['👻', 'NULL Trap Survivor', () => Boolean(state.done['w1'] && state.done['g6'])],
    ['👑', 'Centum Ready (500+ XP)', () => state.xp >= 550]
  ];

  function updateHUD() {
    $('#xp').textContent = state.xp;
    $('#streak').textContent = state.streak;
    const rank = LEVELS.filter(l => state.xp >= l[0]).pop();
    $('#lv').textContent = rank[1];
    $('#mk').textContent = state.marks;
    $('#mk-tot').textContent = D.CBSE_VAULT.reduce((s, q) => s + q.marks, 0);

    const solved =
      countDone('b') + countDone('l') + countDone('w') + countDone('g') + countDone('c');
    const pct = Math.round((solved * 100) / TOTAL_TASKS);
    $('#pb').style.width = pct + '%';
    $('#pt').textContent = `🗺️ Mission ${solved}/${TOTAL_TASKS} (${pct}%) · 🧱 ${countDone('b')}/${D.BLOCK_BUILDERS.length} · 🧩 ${countDone('l')}/${D.SKELETON_LAB.length} · ⌨️ ${countDone('w')}/${D.WRITE_ARENA.length} · 🔮 ${countDone('g')}/${D.OUTPUT_LAB.length} · 🏆 ${countDone('c')}/${D.CBSE_VAULT.length}`;

    $('#badges').innerHTML = BADGES
      .map(b => `<span class="bd${b[2]() ? ' on' : ''}" title="${esc(b[1])}">${b[0]}</span>`)
      .join('');

    if (state.role === 'teacher') {
      $('#student-label').textContent = `👩‍🏫 Teacher View (${roster.teacherName}) · Class Participation & Analytics`;
      $('#tab-tea').style.display = '';
    } else {
      $('#tab-tea').style.display = 'none';
      if (state.name) {
        $('#student-label').textContent = `🧑‍🎓 ${state.name} (${state.roll}) · NCERT Class XII CS (083)`;
      }
    }
    const syncEl = $('#sync-status');
    if (syncEl) {
      syncEl.textContent = roster.fbUrl
        ? '☁️ Live Cloud Sync ACTIVE — your attempts are automatically visible to your teacher!'
        : '💾 Progress saved locally under your Roll No. Use "Copy Progress Code" below to send to your teacher if on a separate device.';
    }
    $('#btn-sound').textContent = state.sound ? '🔊 SFX' : '🔇 Muted';
  }

  function reward(xpGain, msg) {
    const prevLv = LEVELS.filter(l => state.xp >= l[0]).length;
    state.streak++;
    const bonus = state.streak >= 3 ? 5 : 0;
    state.xp += xpGain + bonus;
    const newLv = LEVELS.filter(l => state.xp >= l[0]);
    playTone(newLv.length > prevLv ? 'level' : 'win');
    boom(newLv.length > prevLv ? 26 : 14);
    if (newLv.length > prevLv) {
      say(`LEVEL UP! You are now ${newLv[newLv.length - 1][1]} 🎉`);
    } else {
      say((msg || 'Spot on! Board-ready! 💥') + (bonus ? ` (+${bonus} streak bonus 🔥)` : ''));
    }
    saveState();
    updateHUD();
  }

  function penalize(mistakeObj, tip) {
    state.streak = 0;
    playTone('lose');
    say(tip || 'Oops! Check the explanation and try again 🦊');
    if (mistakeObj && !state.mistakes.some(m => m.id === mistakeObj.id)) {
      state.mistakes.unshift(mistakeObj);
      if (state.mistakes.length > 40) state.mistakes.pop();
      renderMistakes();
    }
    saveState();
    updateHUD();
  }

  /* -------- Syntax Highlighting & Table Rendering -------- */
  const KW_RE = /\b(SELECT|DISTINCT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|ASC|DESC|AS|INSERT INTO|VALUES|UPDATE|SET|DELETE FROM|CREATE TABLE|CREATE DATABASE|USE|ALTER TABLE|ADD|MODIFY|DROP COLUMN|PRIMARY KEY|NOT NULL|DEFAULT|NATURAL JOIN|INNER JOIN|CROSS JOIN|JOIN|ON|AND|OR|NOT|IS NULL|IS NOT NULL|BETWEEN|IN|LIKE|INT|VARCHAR|CHAR|DATE|COUNT|SUM|AVG|MIN|MAX)\b/gi;
  function hl(code) {
    return esc(code).replace(KW_RE, m => `<span class="kw">${m.toUpperCase()}</span>`);
  }

  function renderTableHTML(tbl, captionText) {
    const cap = captionText || `${tbl.name} (Deg ${tbl.columns.length}, Card ${tbl.rows.length})`;
    return `<table class="sql-tbl"><caption>${esc(cap)}</caption><tr>${tbl.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${
      tbl.rows.length === 0
        ? `<tr><td colspan="${tbl.columns.length}" class="m">Empty set (0 rows)</td></tr>`
        : tbl.rows.map(r => `<tr>${r.map(v => v === null ? `<td class="null-cell">⚠️ NULL</td>` : `<td>${esc(v)}</td>`).join('')}</tr>`).join('')
    }</table>`;
  }

  /* -------- Dataset Switcher & Modal Drawer -------- */
  const DS_GROUPS = [
    { label: '👩‍💼 EMP + DEPT', names: ['EMP', 'DEPT'], demos: ['SELECT * FROM EMP NATURAL JOIN DEPT;', 'SELECT Dept, AVG(Salary) FROM EMP GROUP BY Dept HAVING COUNT(*) > 1;', 'DESC EMP;'] },
    { label: '🛒 ITEM', names: ['ITEM'], demos: ['SELECT Iname, Price * Qty AS Value FROM ITEM WHERE Price > 20;', 'UPDATE ITEM SET Price = Price + 5 WHERE Qty > 100;', 'DESC ITEM;'] },
    { label: '👩‍🏫 TEACHER + POST', names: ['TEACHER', 'POST'], demos: ['SELECT Dept, COUNT(*), AVG(Salary) FROM TEACHER GROUP BY Dept;', 'SELECT TName, Place FROM TEACHER NATURAL JOIN POST;', 'DESC TEACHER;'] },
    { label: '👗 GARMENT + FABRIC', names: ['GARMENT', 'FABRIC'], demos: ['SELECT TYPE, AVG(PRICE) FROM GARMENT NATURAL JOIN FABRIC GROUP BY TYPE;', "SELECT GNAME, PRICE FROM GARMENT WHERE SIZE IN ('M','L');", 'DESC GARMENT;'] },
    { label: '🚆 TRAIN + BOOKING', names: ['TRAIN', 'BOOKING'], demos: ['SELECT PName, TName, Seats FROM TRAIN NATURAL JOIN BOOKING;', 'SELECT TNo, SUM(Seats) FROM BOOKING GROUP BY TNo HAVING SUM(Seats) >= 3;', 'DESC BOOKING;'] }
  ];
  let activeDS = 0;
  let dsFilterActive = false;

  function matchesActiveDataset(tableNamesList) {
    if (!dsFilterActive) return true;
    const activeNames = DS_GROUPS[activeDS].names;
    return tableNamesList.some(n => activeNames.includes(n));
  }

  function renderSandboxDemos() {
    const box = $('#sandbox-demos');
    if (!box) return;
    const grp = DS_GROUPS[activeDS];
    box.innerHTML = grp.demos.map((q, idx) =>
      `<button type="button" class="btn g sm" data-sb="${esc(q)}">Demo ${idx + 1} (${esc(grp.names[0])})</button>`
    ).join('');
    $$('#sandbox-demos [data-sb]').forEach(b => b.onclick = () => {
      $('#sandbox-sql').value = b.dataset.sb;
      $('#sandbox-run').click();
    });
    if ($('#sandbox-sql')) {
      $('#sandbox-sql').placeholder = `Try SQL on ${grp.names.join(' / ')}: e.g., ${grp.demos[0]}`;
    }
  }

  function renderDatasets() {
    $('#top-ds-pills').innerHTML = DS_GROUPS.map((g, i) =>
      `<button class="fpill${i === activeDS ? ' on' : ''}" data-ds="${i}">${g.label}</button>`
    ).join('');
    $('#tabs').innerHTML = DS_GROUPS[activeDS].names
      .map(n => renderTableHTML(D.TABLES[n]))
      .join('');

    $('#drawer-tabs').innerHTML = DS_GROUPS.map((g, i) =>
      `<button class="fpill${i === activeDS ? ' on' : ''}" data-ds="${i}">${g.label}</button>`
    ).join('');
    $('#drawer-content').innerHTML = DS_GROUPS[activeDS].names
      .map(n => renderTableHTML(D.TABLES[n]))
      .join('');

    const grp = DS_GROUPS[activeDS];
    if ($('#ds-filter-toggle')) {
      $('#ds-filter-toggle').textContent = dsFilterActive
        ? `🎯 Focus: ${grp.names.join('+')} Only (Click for All)`
        : `🎯 Focus: All Tables`;
      $('#ds-filter-toggle').className = dsFilterActive ? 'btn ok sm' : 'btn sm';
    }
    if ($('#ds-sync-status')) {
      $('#ds-sync-status').textContent = dsFilterActive
        ? `Showing ${grp.names.join(' & ')} in Flow Simulator, Sandbox & Challenges. Click "Focus" to show all tables.`
        : `Active: ${grp.names.join(' & ')} (Flow Simulator & Sandbox synced! Click "Focus" to filter challenges too.)`;
    }
    renderSandboxDemos();
  }

  function selectDataset(idx) {
    activeDS = idx;
    const presetIdx = D.FLOW_PRESETS.findIndex(p => p.ds === activeDS);
    if (presetIdx !== -1) curPreset = presetIdx;
    flowCustomSQL = '';
    curFlowStep = 0;
    renderDatasets();
    renderFlow();
    if (dsFilterActive) {
      renderWriteArena();
      renderOutputLab();
      renderCBSEVault();
    }
  }

  $('#top-ds-pills').onclick = e => {
    if (e.target.dataset.ds != null) selectDataset(+e.target.dataset.ds);
  };
  $('#drawer-tabs').onclick = e => {
    if (e.target.dataset.ds != null) selectDataset(+e.target.dataset.ds);
  };
  if ($('#ds-filter-toggle')) {
    $('#ds-filter-toggle').onclick = () => {
      dsFilterActive = !dsFilterActive;
      renderDatasets();
      renderWriteArena();
      renderOutputLab();
      renderCBSEVault();
    };
  }
  $('#btn-tables').onclick = () => $('#tbl-drawer').classList.add('on');
  $('#close-drawer').onclick = () => $('#tbl-drawer').classList.remove('on');
  $('#tbl-drawer').onclick = e => { if (e.target.id === 'tbl-drawer') $('#tbl-drawer').classList.remove('on'); };

  /* -------- Tabs Navigation -------- */
  function switchTab(id) {
    $$('section.tab-sec').forEach(s => s.classList.toggle('on', s.id === 't-' + id));
    $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === id));
  }
  $('#nav').onclick = e => {
    const b = e.target.closest('button[data-t]');
    if (b) switchTab(b.dataset.t);
  };

  /* -------- TAB 1: Interactive SQL Flow Simulator + Posters + Flashcards -------- */
  const EXEC_STEPS = [
    { key: 'FROM', emo: '📦', label: '1. FROM', sub: 'Load rows', color: '#0ca678' },
    { key: 'WHERE', emo: '🔍', label: '2. WHERE', sub: 'Filter rows', color: '#f59f00' },
    { key: 'GROUP', emo: '🧺', label: '3. GROUP BY', sub: 'See buckets', color: '#7048e8' },
    { key: 'HAVING', emo: '🚦', label: '4. HAVING', sub: 'Filter buckets', color: '#1c7ed6' },
    { key: 'SELECT', emo: '🎯', label: '5. SELECT', sub: 'Pick columns', color: '#e63973' },
    { key: 'ORDER', emo: '🔢', label: '6. ORDER BY', sub: 'Sort final', color: '#f76707' }
  ];
  let curPreset = 0;
  let curFlowStep = 0;
  let flowCustomSQL = '';

  function renderBucketContents(groups, fields, showPassBadge) {
    return `<div class="bucket-grid">${groups.map(g => {
      const title = g.key ? `Bucket: ${g.key}` : 'Single Aggregate Bucket (All Rows)';
      const badge = showPassBadge ? (g.passed ? '✅ PASSED' : '❌ DROPPED') : '🧺';
      const rowsHtml = g.rows && g.rows.length
        ? `<table class="sql-tbl"><tr>${fields.map(f => `<th>${esc(f)}</th>`).join('')}</tr>${
            g.rows.map(r => `<tr>${r.map(v => v === null ? `<td class="null-cell">NULL</td>` : `<td>${esc(v)}</td>`).join('')}</tr>`).join('')
          }</table>`
        : '<div class="m">0 rows in bucket</div>';
      return `<div class="bucket-card${showPassBadge && !g.passed ? ' dropped' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <b>${badge} ${esc(title)}</b>
          <span class="tag">${g.count} row${g.count === 1 ? '' : 's'}</span>
        </div>
        ${rowsHtml}
      </div>`;
    }).join('')}</div>`;
  }

  function renderFlow() {
    $('#flow-presets').innerHTML = D.FLOW_PRESETS.map((p, i) =>
      `<button class="fpill${!flowCustomSQL && i === curPreset ? ' on' : ''}" data-fp="${i}">${p.label}</button>`
    ).join('');

    const sqlStr = flowCustomSQL || D.FLOW_PRESETS[curPreset].sql;
    $('#flow-sql').innerHTML = hl(sqlStr);
    if ($('#flow-custom-sql') && document.activeElement !== $('#flow-custom-sql')) {
      $('#flow-custom-sql').value = sqlStr;
    }

    $('#pipe').innerHTML = EXEC_STEPS.map((st, idx) =>
      `<div class="chip${idx === curFlowStep ? ' active-step' : ''}" data-fs="${idx}" style="background:${st.color}">
        <span class="emo">${st.emo}</span>${st.label}<small>${st.sub}</small>
      </div>`
    ).join('<b class="arr">➜</b>');

    const stage = $('#flow-stage');
    let res;
    try {
      res = SQL.runSQL(sqlStr, D.TABLES);
      if (res.kind !== 'SELECT') throw new Error('Flow Simulator traces SELECT queries (use Playground for DML/DDL).');
    } catch (err) {
      stage.innerHTML = `<span style="color:var(--bad);font-weight:700">⚠️ ${esc(err.message)}</span>`;
      return;
    }

    const tr = res.trace;
    const stepKey = EXEC_STEPS[curFlowStep].key;

    if (stepKey === 'FROM') {
      stage.innerHTML = `<b>Step 1 — FROM:</b> Loaded <b>${tr.fromCount}</b> rows ${tr.joinType ? `(${tr.joinType} join)` : ''}.` +
        `<div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'FROM Working Table', columns: tr.fields, rows: tr.fromRows.slice(0, 14) })}</div>` +
        (tr.fromRows.length > 14 ? `<div class="m">…showing first 14 of ${tr.fromRows.length} Cartesian pairs</div>` : '');
    } else if (stepKey === 'WHERE') {
      const kept = tr.whereMask.filter(Boolean).length;
      stage.innerHTML = `<b>Step 2 — WHERE:</b> Tested each row individually. <b>${kept}</b> passed (green), <b>${tr.fromCount - kept}</b> rejected (red).<br>` +
        tr.fromRows.slice(0, 14).map((r, i) =>
          `<span class="flow-row${tr.whereMask[i] ? '' : ' out'}">${esc(r.map(v => v === null ? 'NULL' : v).join(' | '))}</span>`
        ).join('');
    } else if (stepKey === 'GROUP') {
      const grpDesc = tr.hasGroupBy
        ? `Grouped <b>${tr.afterWhereCount}</b> surviving rows by <code>${esc(tr.groupByLabel)}</code> into <b>${tr.groups.length}</b> bucket(s):`
        : `No <code>GROUP BY</code> clause — showing row bucket(s) from the ${tr.afterWhereCount} surviving row(s):`;
      stage.innerHTML = `<b>Step 3 — GROUP BY:</b> ${grpDesc}` + renderBucketContents(tr.groups, tr.fields, false);
    } else if (stepKey === 'HAVING') {
      const pass = tr.groups.filter(g => g.passed).length;
      stage.innerHTML = `<b>Step 4 — HAVING:</b> Checked bucket-level condition. <b>${pass}</b> of <b>${tr.groups.length}</b> bucket(s) survived:` +
        renderBucketContents(tr.groups, tr.fields, true);
    } else if (stepKey === 'SELECT') {
      const rows = tr.projectedRows || res.rows;
      stage.innerHTML = `<b>Step 5 — SELECT:</b> Picked &amp; computed output columns (before sorting; ${rows.length} rows, Degree ${res.columns.length}):` +
        `<div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'Projected Result', columns: res.columns, rows })}</div>`;
    } else if (stepKey === 'ORDER') {
      stage.innerHTML = `<b>Step 6 — ORDER BY:</b> Final sorted output (${res.rows.length} rows, Degree ${res.columns.length}):` +
        `<div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'Final Sorted Output', columns: res.columns, rows: res.rows })}</div>`;
    }
  }

  $('#flow-presets').onclick = e => {
    if (e.target.dataset.fp != null) {
      curPreset = +e.target.dataset.fp;
      flowCustomSQL = '';
      curFlowStep = 0;
      const ds = D.FLOW_PRESETS[curPreset].ds;
      if (ds != null && ds !== activeDS) { activeDS = ds; renderDatasets(); }
      renderFlow();
    }
  };
  if ($('#btn-flow-run')) {
    $('#btn-flow-run').onclick = () => {
      flowCustomSQL = ($('#flow-custom-sql').value || '').trim();
      curFlowStep = 2; // jump straight to buckets/execution view!
      renderFlow();
    };
  }
  if ($('#flow-custom-sql')) {
    $('#flow-custom-sql').onkeydown = e => { if (e.key === 'Enter') $('#btn-flow-run').click(); };
  }
  $('#pipe').onclick = e => {
    const ch = e.target.closest('.chip[data-fs]');
    if (ch) { curFlowStep = +ch.dataset.fs; renderFlow(); }
  };

  function renderPostersAndCards() {
    $('#posters').innerHTML = D.CONCEPT_POSTERS.map(p =>
      `<div class="poster" style="--pc:${p.color}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <h3 style="margin:0">${esc(p.title)}</h3>
          <span class="tag">${esc(p.tag)}</span>
        </div>
        ${p.svg}
        <ul>${p.points.map(pt => `<li>${pt}</li>`).join('')}</ul>
      </div>`
    ).join('');

    $('#rules').innerHTML = D.FLASHCARDS.map((r, i) =>
      `<div class="card flip" data-fi="${i}" style="border-top:5px solid ${COLORS[i % COLORS.length]}">
        <b>❓ ${esc(r[0])}</b>
        <div class="m" style="margin-top:6px">👆 Tap to flip</div>
      </div>`
    ).join('');

    $('#rules').onclick = e => {
      const c = e.target.closest('.flip');
      if (!c) return;
      const r = D.FLASHCARDS[c.dataset.fi];
      const flipped = c.classList.toggle('flipped');
      c.innerHTML = flipped
        ? `<span style="color:var(--ok);font-weight:700">✅ ${esc(r[1])}</span><div class="m" style="margin-top:6px">👆 Tap for question</div>`
        : `<b>❓ ${esc(r[0])}</b><div class="m" style="margin-top:6px">👆 Tap to flip</div>`;
    };
  }

  /* -------- TAB 2: Word Block Builder & Command Skeletons -------- */
  const blockSelections = D.BLOCK_BUILDERS.map(() => []);
  const blockShuffled = D.BLOCK_BUILDERS.map(b => {
    const arr = b.tiles.map((t, idx) => ({ t, idx }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  });

  function renderBlockCard(i) {
    const b = D.BLOCK_BUILDERS[i];
    const sel = blockSelections[i];
    const bank = blockShuffled[i];
    const solved = Boolean(state.done['b' + i]);
    return `<div class="card" id="BLK${i}" style="border-left:6px solid ${COLORS[i % COLORS.length]}">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
        <span><span class="tag">${esc(b.tag)}</span> <b>Q${i + 1}.</b> ${esc(b.title)}</span>
        ${solved ? '<span class="tag" style="background:#b2f2bb;color:#0b6e35">✅ Mastered</span>' : ''}
      </div>
      <div class="tile-slot" data-slot="${i}">
        ${sel.length === 0 ? '<span class="m">Tap tiles below in the correct SQL order…</span>' :
          sel.map((bankIdx, pos) => `<button class="tile placed" data-rm="${i}:${pos}">${esc(bank[bankIdx].t)}</button>`).join('')}
      </div>
      <div class="tile-bank">
        ${bank.map((item, bankIdx) => `<button class="tile${sel.includes(bankIdx) ? ' used' : ''}" data-add="${i}:${bankIdx}">${esc(item.t)}</button>`).join('')}
      </div>
      <button class="btn ok sm" data-bchk="${i}">Check Order</button>
      <button class="btn g sm" data-bclr="${i}">Clear</button>
      <button class="btn g sm" data-bans="${i}">Show Answer</button>
      <div class="why" id="BWHY${i}" style="display:none"></div>
    </div>`;
  }

  function renderBlocksAndSkeletons() {
    $('#blocks-container').innerHTML = D.BLOCK_BUILDERS.map((_, i) => renderBlockCard(i)).join('');

    $('#blocks-container').onclick = e => {
      const add = e.target.dataset.add;
      const rm = e.target.dataset.rm;
      const chk = e.target.dataset.bchk;
      const clr = e.target.dataset.bclr;
      const ans = e.target.dataset.bans;

      if (add) {
        const [i, bi] = add.split(':').map(Number);
        if (!blockSelections[i].includes(bi)) blockSelections[i].push(bi);
        $(`#BLK${i}`).outerHTML = renderBlockCard(i);
      } else if (rm) {
        const [i, pos] = rm.split(':').map(Number);
        blockSelections[i].splice(pos, 1);
        $(`#BLK${i}`).outerHTML = renderBlockCard(i);
      } else if (clr != null) {
        const i = +clr;
        blockSelections[i] = [];
        $(`#BLK${i}`).outerHTML = renderBlockCard(i);
      } else if (ans != null) {
        const i = +ans;
        const w = $(`#BWHY${i}`);
        w.style.display = 'block';
        w.innerHTML = `💡 Answer: <code>${esc(D.BLOCK_BUILDERS[i].answer)}</code>`;
      } else if (chk != null) {
        const i = +chk;
        const built = blockSelections[i].map(bi => blockShuffled[i][bi].t).join(' ').replace(/\s+;/g, ';').replace(/\s+/g, ' ').trim();
        const target = D.BLOCK_BUILDERS[i].answer.replace(/\s+/g, ' ').trim();
        const w = $(`#BWHY${i}`);
        w.style.display = 'block';
        if (built.toLowerCase() === target.toLowerCase()) {
          w.innerHTML = `✅ Perfect syntax! <code>${esc(target)}</code>`;
          logAttempt('b' + i, '🧱 Block Q' + (i + 1) + ': ' + D.BLOCK_BUILDERS[i].title, true, built);
          if (!state.done['b' + i]) {
            state.done['b' + i] = 1;
            reward(10, 'SQL Block Master! 🧱');
          } else {
            playTone('win');
          }
          $(`#BLK${i}`).outerHTML = renderBlockCard(i);
          $(`#BWHY${i}`).style.display = 'block';
          $(`#BWHY${i}`).innerHTML = `✅ Perfect syntax! <code>${esc(target)}</code>`;
        } else {
          w.innerHTML = `❌ Not quite. You built: <code>${esc(built || '(empty)')}</code>. Check clause order!`;
          logAttempt('b' + i, '🧱 Block Q' + (i + 1) + ': ' + D.BLOCK_BUILDERS[i].title, false, built || '(empty)');
          penalize({
            id: 'b' + i, tag: D.BLOCK_BUILDERS[i].tag,
            question: D.BLOCK_BUILDERS[i].title,
            given: built || '(empty)', expected: target,
            why: 'Clause order: SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY'
          });
        }
      }
    };

    $('#skcards').innerHTML = D.SKELETONS.map((s, i) =>
      `<div class="card" style="margin:0;border-left:6px solid ${COLORS[i % COLORS.length]}">
        <span class="tag">${esc(s.cat)}</span> <b>${s.icon} ${esc(s.title)}</b>
        <div class="q">${hl(s.code)}</div>
      </div>`
    ).join('');
  }

  /* -------- TAB 3: Guided Skeleton Fill-in Lab -------- */
  const norm = s => String(s).toLowerCase().replace(/["`]/g, "'").replace(/\s+/g, '').replace(/;$/, '');

  function renderSkeletonLab() {
    $('#lab').innerHTML = D.SKELETON_LAB.map((item, i) => {
      const parts = item.tmpl.split('{}');
      const htmlLine = parts.map((txt, j) =>
        hl(txt).replace(/ /g, '&nbsp;') +
        (j < parts.length - 1 ? `<input data-li="${i}" data-lj="${j}" size="${Math.max(7, item.ans[j].split('|')[0].length)}">` : '')
      ).join('');
      const solved = Boolean(state.done['l' + i]);
      return `<div class="card" id="L${i}" style="border-left:6px solid ${COLORS[i % COLORS.length]}">
        <span class="tag">Q${i + 1}</span> <b>${esc(item.prompt)}</b> ${solved ? '✅' : ''}
        <div class="sk">${htmlLine}</div>
        <button class="btn sm" data-lc="${i}">Check</button>
        <button class="btn g sm" data-ls="${i}">Show Answer</button>
        <div class="why" id="LWHY${i}" style="display:none">💡 ${esc(item.why)}</div>
      </div>`;
    }).join('');

    $('#lab').onclick = e => {
      const c = e.target.dataset.lc;
      const s = e.target.dataset.ls;
      if (c != null) {
        const i = +c;
        const inputs = $$(`#L${i} input`);
        let allOk = true;
        inputs.forEach(inp => {
          const validList = D.SKELETON_LAB[i].ans[+inp.dataset.lj].split('|').map(norm);
          const ok = validList.includes(norm(inp.value));
          inp.className = ok ? 'ok' : 'no';
          if (!ok) allOk = false;
        });
        $(`#LWHY${i}`).style.display = 'block';
        const givenStr = inputs.map(x => x.value || '?').join(' | ');
        logAttempt('l' + i, '🧩 Fill Q' + (i + 1) + ': ' + D.SKELETON_LAB[i].prompt, allOk, givenStr);
        if (allOk) {
          if (!state.done['l' + i]) {
            state.done['l' + i] = 1;
            reward(10, 'Skeleton Nailed! 🧩');
            e.target.textContent = '✅ Correct!';
          } else {
            playTone('win');
          }
        } else {
          penalize({
            id: 'l' + i, tag: 'Skeleton Lab Q' + (i + 1),
            question: D.SKELETON_LAB[i].prompt,
            given: givenStr,
            expected: D.SKELETON_LAB[i].ans.map(a => a.split('|')[0]).join(' | '),
            why: D.SKELETON_LAB[i].why
          }, 'Check the red dashed boxes & single quotes! 🦊');
        }
      } else if (s != null) {
        const i = +s;
        $$(`#L${i} input`).forEach(inp => {
          inp.value = D.SKELETON_LAB[i].ans[+inp.dataset.lj].split('|')[0];
          inp.className = 'ok';
        });
        $(`#LWHY${i}`).style.display = 'block';
      }
    };
  }

  /* -------- TAB 4: Live Write SQL Arena + Sandbox -------- */
  const QUICK_CHIPS = ['SELECT ', 'FROM ', 'WHERE ', 'GROUP BY ', 'HAVING ', 'ORDER BY ', 'DESC', 'IS NULL', 'BETWEEN ', 'LIKE ', 'NATURAL JOIN '];

  function gradeWrittenSQL(item, userSQL) {
    const res = SQL.runSQL(userSQL, D.TABLES);
    const exp = SQL.runSQL(item.expectedSQL, D.TABLES);

    if (item.mode === 'CREATE') {
      if (res.kind !== 'CREATE_TABLE') return { ok: false, msg: 'Use CREATE TABLE ...', res };
      if (res.tableName.toLowerCase() !== exp.tableName.toLowerCase()) {
        return { ok: false, msg: `Table name should be ${exp.tableName}, got ${res.tableName}`, res };
      }
      const ok = res.defs.length === exp.defs.length &&
        exp.defs.every(ed => res.defs.some(rd =>
          rd.field.toLowerCase() === ed.field.toLowerCase() &&
          rd.key === ed.key &&
          rd.nullable === ed.nullable
        ));
      return { ok, msg: ok ? 'Table structure & constraints match!' : 'Check column names, PRIMARY KEY, and NOT NULL constraints.', res };
    }

    if (item.mode === 'ALTER') {
      if (res.kind !== 'ALTER_TABLE') return { ok: false, msg: 'Use ALTER TABLE ...', res };
      const ok = SQL.tablesEqual(res, exp, true);
      return { ok, msg: ok ? 'ALTER TABLE applied cleanly!' : 'Column name or data type does not match.', res };
    }

    if (item.mode === 'MUTATE') {
      if (res.kind !== exp.kind) return { ok: false, msg: `Expected ${exp.kind} command.`, res };
      const ok = SQL.tablesEqual(res, exp, false);
      return { ok, msg: ok ? `${res.affected} row(s) updated accurately!` : 'Table data after command does not match expected rows.', res };
    }

    // Default SELECT comparison
    if (res.kind !== 'SELECT') return { ok: false, msg: 'Write a SELECT query.', res };
    const ok = SQL.tablesEqual(res, exp, Boolean(item.checkOrder));
    let hintMsg = '';
    if (!ok) {
      if (/=\s*NULL/i.test(userSQL)) hintMsg = ' ⚠️ Trap alert: "= NULL" always fails! Use IS NULL.';
      else if (res.rows.length > exp.rows.length && item.tables.length > 1) hintMsg = ' ⚠️ Too many rows — did you forget the JOIN condition in WHERE?';
      else if (res.rows.length === exp.rows.length && item.checkOrder) hintMsg = ' Rows match, check ORDER BY direction (ASC/DESC)!';
      else hintMsg = ` Expected ${exp.rows.length} row(s) × ${exp.columns.length} col(s), yours gave ${res.rows.length} row(s) × ${res.columns.length} col(s).`;
    }
    return { ok, msg: ok ? 'Exact output match! Board examiner approves! 🎉' : hintMsg, res };
  }

  function renderWriteArena() {
    const items = D.WRITE_ARENA
      .map((w, i) => ({ w, i }))
      .filter(({ w }) => w.tables.length === 0 || matchesActiveDataset(w.tables));
    $('#write-arena').innerHTML = items.map(({ w, i }) => {
      const solved = Boolean(state.done['w' + i]);
      const tblPreview = w.tables.length ? `<div class="sc" style="margin:6px 0">${w.tables.map(t => renderTableHTML(D.TABLES[t])).join('')}</div>` : '';
      return `<div class="card" id="W${i}" style="border-left:6px solid ${COLORS[i % COLORS.length]}">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
          <span><span class="tag">${esc(w.tag)}</span> <b>+${w.xp} XP</b></span>
          ${solved ? '<span class="tag" style="background:#b2f2bb;color:#0b6e35">✅ Solved</span>' : ''}
        </div>
        <p style="margin:8px 0 4px"><b>Q${i + 1}.</b> ${esc(w.prompt)}</p>
        ${tblPreview}
        <div class="kw-chips">${QUICK_CHIPS.map(k => `<button type="button" class="kw-chip" data-wins="${i}" data-kw="${esc(k)}">${esc(k.trim())}</button>`).join('')}</div>
        <textarea class="sql-editor" id="WI${i}" rows="2" placeholder="Write your SQL command here…"></textarea>
        <div>
          <button class="btn ok sm" data-wrun="${i}">▶ Run &amp; Grade</button>
          <button class="btn g sm" data-whint="${i}">💡 Show Solution</button>
        </div>
        <div class="live-out" id="WO${i}" style="display:none"></div>
      </div>`;
    }).join('');

    $('#write-arena').onclick = e => {
      const wins = e.target.dataset.wins;
      const wrun = e.target.dataset.wrun;
      const whint = e.target.dataset.whint;

      if (wins != null) {
        const ta = $(`#WI${wins}`);
        ta.value += (ta.value && !ta.value.endsWith(' ') ? ' ' : '') + e.target.dataset.kw;
        ta.focus();
      } else if (whint != null) {
        const i = +whint;
        const out = $(`#WO${i}`);
        out.style.display = 'block';
        out.className = 'live-out';
        out.innerHTML = `💡 <b>CBSE Marking Scheme SQL:</b><div class="q">${hl(D.WRITE_ARENA[i].expectedSQL)}</div>`;
      } else if (wrun != null) {
        const i = +wrun;
        const item = D.WRITE_ARENA[i];
        const userSQL = $(`#WI${i}`).value.trim();
        const out = $(`#WO${i}`);
        out.style.display = 'block';
        try {
          const check = gradeWrittenSQL(item, userSQL);
          out.className = 'live-out ' + (check.ok ? 'pass' : 'fail');
          out.innerHTML = `<b>${check.ok ? '✅ PASS:' : '❌ TRY AGAIN:'}</b> ${esc(check.msg)}` +
            `<div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'Your Query Output', columns: check.res.columns, rows: check.res.rows })}</div>`;
          logAttempt('w' + i, `⌨️ Write ${item.id}: ${item.tag}`, check.ok, userSQL || '(empty)');
          if (check.ok) {
            if (!state.done['w' + i]) {
              state.done['w' + i] = 1;
              reward(item.xp, 'Live SQL Coder! ⌨️');
            } else {
              playTone('win');
            }
          } else {
            penalize({
              id: 'w' + i, tag: item.tag, question: item.prompt,
              given: userSQL || '(empty)', expected: item.expectedSQL, why: check.msg
            });
          }
        } catch (err) {
          out.className = 'live-out fail';
          out.innerHTML = `<b>⚠️ SQL Syntax Error:</b> ${esc(err.message)}`;
          logAttempt('w' + i, `⌨️ Write ${item.id}: ${item.tag}`, false, userSQL || '(syntax error)');
          penalize(null, 'SQL syntax hiccup — check spelling & quotes! 🦊');
        }
      }
    };

    /* Free Sandbox */
    $('#sandbox-run').onclick = () => {
      const q = $('#sandbox-sql').value;
      const out = $('#sandbox-out');
      out.style.display = 'block';
      try {
        const res = SQL.runSQL(q, D.TABLES);
        out.className = 'live-out pass';
        const meta = res.kind === 'SELECT'
          ? `Returned <b>${res.rows.length}</b> row(s) (Cardinality = ${res.rows.length}, Degree = ${res.columns.length})`
          : `${res.kind} executed (${res.affected != null ? res.affected + ' row(s) affected' : res.action || 'OK'})`;
        out.innerHTML = `<div>✅ ${meta}</div><div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'Sandbox Output', columns: res.columns, rows: res.rows })}</div>`;
        playTone('win');
      } catch (err) {
        out.className = 'live-out fail';
        out.innerHTML = `❌ <b>MySQL Error:</b> ${esc(err.message)}`;
        playTone('lose');
      }
    };
    renderSandboxDemos();
  }

  /* -------- TAB 5: Output Oracle -------- */
  function renderOutputLab() {
    const items = D.OUTPUT_LAB
      .map((g, i) => ({ g, i }))
      .filter(({ g }) => matchesActiveDataset(g.table.split('+').map(s => s.trim())));
    $('#gue').innerHTML = items.map(({ g, i }) => {
      const solved = Boolean(state.done['g' + i]);
      return `<div class="card" id="G${i}" style="border-left:6px solid ${COLORS[i % COLORS.length]}">
        <span class="tag">Table: ${esc(g.table)}</span> <b>Q${i + 1}</b> ${solved ? '✅' : ''}
        <div class="q">${hl(g.sql)}</div>
        ${g.opts.map((o, j) => `<button class="opt" data-gi="${i}" data-gj="${j}">${String.fromCharCode(65 + j)}) ${esc(o)}</button>`).join('')}
        <div class="why" style="display:none">💡 ${esc(g.why)}</div>
      </div>`;
    }).join('');

    $('#gue').onclick = e => {
      const b = e.target.closest('.opt[data-gi]');
      if (!b) return;
      const i = +b.dataset.gi, j = +b.dataset.gj;
      const g = D.OUTPUT_LAB[i];
      const ok = j === g.ans;
      $(`#G${i} .why`).style.display = 'block';
      logAttempt('g' + i, `🔮 Output Q${i + 1} (${g.table})`, ok, g.opts[j]);
      if (ok) {
        b.classList.add('ok');
        if (!state.done['g' + i]) {
          state.done['g' + i] = 1;
          reward(10, 'Output Oracle! 🔮');
          b.textContent = '🎉 ' + b.textContent;
        }
      } else {
        b.classList.add('no');
        penalize({
          id: 'g' + i, tag: 'Output Oracle (' + g.table + ')',
          question: g.sql,
          given: g.opts[j], expected: g.opts[g.ans], why: g.why
        });
      }
    };
  }

  /* -------- TAB 6: CBSE PYQ & Sample Paper Vault + Boss Sprint -------- */
  const CBS_CATS = ['All', '1M & Assertion-Reason', '2M/3M Output', '4M Case Study'];
  let cbsFilter = 'All';

  function matchesFilter(q) {
    if (cbsFilter === 'All') return true;
    if (cbsFilter === '1M & Assertion-Reason') return q.marks === 1;
    if (cbsFilter === '2M/3M Output') return q.marks === 2 || q.marks === 3;
    if (cbsFilter === '4M Case Study') return q.marks === 4;
    return true;
  }

  function renderCBSEVault() {
    $('#cbs-filters').innerHTML = CBS_CATS.map(c =>
      `<button class="fpill${c === cbsFilter ? ' on' : ''}" data-cf="${esc(c)}">${esc(c)}</button>`
    ).join('');

    const formatQ = txt => /^(SELECT|DELETE|UPDATE|INSERT|CREATE|ALTER)\b/i.test(txt.trim())
      ? `<div class="q">${hl(txt)}</div>`
      : `<p style="margin:8px 0;font-weight:600;white-space:pre-wrap">${esc(txt)}</p>`;

    $('#cbs').innerHTML = D.CBSE_VAULT.map((c, i) => {
      if (!matchesFilter(c)) return '';
      if (dsFilterActive) {
        const activeNames = DS_GROUPS[activeDS].names;
        const txt = c.cat + ' ' + c.q;
        const mentionsAnyKnown = ['EMP', 'DEPT', 'ITEM', 'TEACHER', 'POST', 'GARMENT', 'FABRIC', 'TRAIN', 'BOOKING'].some(t => txt.includes(t));
        if (mentionsAnyKnown && !activeNames.some(t => txt.includes(t))) return '';
      }
      const solved = Boolean(state.done['c' + i]);
      return `<div class="card" id="C${i}" style="border-left:6px solid ${COLORS[i % COLORS.length]}">
        <span class="tag">${c.marks} Mark${c.marks > 1 ? 's' : ''}</span> <span class="m">${esc(c.cat)}</span> ${solved ? '✅' : ''}
        ${formatQ(c.q)}
        ${c.opts.map((o, j) => `<button class="opt" data-ci="${i}" data-cj="${j}">${String.fromCharCode(65 + j)}) ${esc(o)}</button>`).join('')}
        <div class="why" style="display:none">💡 ${esc(c.why)}</div>
      </div>`;
    }).join('');
  }

  $('#cbs-filters').onclick = e => {
    if (e.target.dataset.cf) { cbsFilter = e.target.dataset.cf; renderCBSEVault(); }
  };

  $('#cbs').onclick = e => {
    const b = e.target.closest('.opt[data-ci]');
    if (!b) return;
    const i = +b.dataset.ci, j = +b.dataset.cj;
    const c = D.CBSE_VAULT[i];
    const ok = j === c.ans;
    $(`#C${i} .why`).style.display = 'block';
    logAttempt('c' + i, `🏆 CBSE Q${i + 1} (${c.cat})`, ok, c.opts[j]);
    if (ok) {
      b.classList.add('ok');
      if (!state.done['c' + i]) {
        state.done['c' + i] = 1;
        state.marks += c.marks;
        reward(8 + c.marks * 5, `Board ${c.marks}-Marker Cracked! 🏆`);
        b.textContent = '🎉 ' + b.textContent;
      }
    } else {
      b.classList.add('no');
      penalize({
        id: 'c' + i, tag: c.cat, question: c.q,
        given: c.opts[j], expected: c.opts[c.ans], why: c.why
      });
    }
  };

  /* Boss Battle 5-Question Sprint */
  let bossTimer = null;
  $('#btn-boss').onclick = () => {
    const pool = D.CBSE_VAULT.map((q, idx) => ({ q, idx })).sort(() => Math.random() - 0.5).slice(0, 5);
    let step = 0, score = 0, secs = 180;
    const stage = $('#boss-stage');
    stage.style.display = 'block';
    clearInterval(bossTimer);

    const drawBoss = () => {
      if (step >= pool.length || secs <= 0) {
        clearInterval(bossTimer);
        const xpWin = score * 20;
        if (xpWin > 0) reward(xpWin, `Boss Sprint finished: ${score}/5 (+${xpWin} XP)! ⚡`);
        stage.innerHTML = `<h3>⚡ Boss Battle Complete: ${score} / 5</h3>
          <p class="m">You earned <b>+${xpWin} XP</b>! ${score >= 4 ? 'Board Topper Speed! 👑' : 'Review your mistakes and run another sprint!'}</p>
          <button class="btn sm" id="boss-close">Close Sprint</button>`;
        $('#boss-close').onclick = () => { stage.style.display = 'none'; };
        return;
      }
      const { q } = pool[step];
      const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
      const bossQ = /^(SELECT|DELETE|UPDATE|INSERT|CREATE|ALTER)\b/i.test(q.q.trim())
        ? `<div class="q">${hl(q.q)}</div>`
        : `<p style="margin:8px 0;font-weight:600;white-space:pre-wrap">${esc(q.q)}</p>`;
      stage.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center">
        <b>⚡ Boss Q${step + 1}/5 · ${esc(q.cat)}</b>
        <span class="tag" style="background:#ffe3e3;color:#c92a2a">⏱️ ${mm}:${ss}</span>
      </div>
      ${bossQ}
      ${q.opts.map((o, j) => `<button class="opt" data-bj="${j}">${String.fromCharCode(65 + j)}) ${esc(o)}</button>`).join('')}`;
      $$('#boss-stage .opt').forEach(btn => {
        btn.onclick = () => {
          if (+btn.dataset.bj === q.ans) { score++; playTone('win'); }
          else { playTone('lose'); }
          step++;
          drawBoss();
        };
      });
    };
    bossTimer = setInterval(() => {
      secs--;
      if (secs <= 0) drawBoss();
      else {
        const badge = $('#boss-stage .tag[style*="ffe3e3"]');
        if (badge) badge.textContent = `⏱️ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
      }
    }, 1000);
    drawBoss();
  };

  /* -------- TAB 7: Mistake Vault & CW Checklist -------- */
  function renderMistakes() {
    const box = $('#mistakes-list');
    if (state.mistakes.length === 0) {
      box.innerHTML = `<p class="m">🎉 Zero mistakes recorded! Every slip in any arena automatically appears here for targeted revision.</p>`;
      return;
    }
    box.innerHTML = state.mistakes.map((m, idx) =>
      `<div class="card" style="margin:8px 0;border-left:5px solid var(--bad)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span class="tag">${esc(m.tag)}</span>
          <button class="btn ok sm" data-mclr="${idx}">✅ Mark Reviewed</button>
        </div>
        <div class="q">${esc(m.question)}</div>
        <div class="m">❌ Your answer: <code>${esc(m.given)}</code></div>
        <div style="color:var(--ok);font-size:13.5px;margin-top:3px">✅ Correct: <code>${esc(m.expected)}</code></div>
        <div class="why">💡 ${esc(m.why)}</div>
      </div>`
    ).join('');

    box.onclick = e => {
      const idx = e.target.dataset.mclr;
      if (idx != null) {
        state.mistakes.splice(+idx, 1);
        saveState();
        renderMistakes();
        say('Mistake cleared! Onward to 100%! 💪');
      }
    };
  }

  const CW_ITEMS = [
    'Copy EMP, DEPT, and TEACHER schemas into CW notebook',
    'Write Clause Writing Order (S-F-W-G-H-O) vs Execution Order (F-W-G-H-S-O)',
    'Write all 13 command skeletons (highlight DDL/DML keywords in pink/red)',
    'Note the 5 NULL traps (IS NULL, COUNT(*) vs COUNT(col), AVG skipping NULL)',
    'Solve at least 5 Write SQL Arena questions without hints',
    'Complete the 5-Q CBSE Boss Battle Sprint'
  ];

  function renderCW() {
    $('#cw').innerHTML = CW_ITEMS.map((txt, i) =>
      `<p style="margin:6px 0"><label><input type="checkbox" data-cwi="${i}" ${state.cw[i] ? 'checked' : ''}> ${esc(txt)}</label></p>`
    ).join('');
    $('#cw').onchange = e => {
      if (e.target.dataset.cwi != null) {
        state.cw[+e.target.dataset.cwi] = e.target.checked ? 1 : 0;
        saveState();
      }
    };
  }

  /* -------- Student Progress Share / Export -------- */
  function buildStudentPayload() {
    return {
      name: state.name,
      roll: state.roll,
      xp: state.xp,
      streak: state.streak,
      done: state.done,
      marks: state.marks,
      mistakes: state.mistakes,
      attemptsLog: state.attemptsLog,
      cw: state.cw,
      lastActive: state.lastActive || Date.now()
    };
  }

  $('#btn-copy-code').onclick = async () => {
    if (state.role !== 'student' || !state.roll) {
      $('#copy-msg').textContent = 'Log in as a student first to generate your progress code.';
      return;
    }
    const json = JSON.stringify(buildStudentPayload());
    try {
      await navigator.clipboard.writeText(json);
      $('#copy-msg').textContent = '✅ Progress Code copied to clipboard! Paste/send it to your teacher.';
    } catch {
      prompt('Copy your Progress Code below:', json);
      $('#copy-msg').textContent = '✅ Progress Code generated.';
    }
  };

  $('#btn-dl-code').onclick = () => {
    if (state.role !== 'student' || !state.roll) return;
    const blob = new Blob([JSON.stringify(buildStudentPayload(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `sql-progress-${rollKey(state.roll)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  /* -------- TAB 8: Teacher Analytics & Reset Hub -------- */
  function renderAllArenas() {
    renderBlocksAndSkeletons();
    renderSkeletonLab();
    renderWriteArena();
    renderOutputLab();
    renderCBSEVault();
    renderMistakes();
    renderCW();
    updateHUD();
  }

  function formatAgo(ts) {
    if (!ts) return '—';
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (diff < 1) return 'Just now';
    if (diff < 60) return diff + 'm ago';
    const hrs = Math.floor(diff / 60);
    if (hrs < 24) return hrs + 'h ago';
    return Math.floor(hrs / 24) + 'd ago';
  }

  function calcStudentStats(stu) {
    const log = stu.attemptsLog || [];
    const totalAtt = log.length;
    const okAtt = log.filter(a => a.ok).length;
    const acc = totalAtt ? Math.round((okAtt * 100) / totalAtt) : 0;
    const solvedCount = Object.keys(stu.done || {}).length;
    const okKeys = new Set(log.filter(a => a.ok).map(a => a.k));
    const stuck = [...new Set(log.map(a => a.k))].filter(k => !okKeys.has(k) && !(stu.done || {})[k]);
    return { totalAtt, okAtt, acc, solvedCount, stuck };
  }

  function renderTeacherDashboard() {
    const students = Object.values(roster.students || {});
    const totalStudents = students.length;
    const totalAttempts = students.reduce((s, x) => s + (x.attemptsLog || []).length, 0);
    const totalCorrect = students.reduce((s, x) => s + (x.attemptsLog || []).filter(a => a.ok).length, 0);
    const avgAcc = totalAttempts ? Math.round((totalCorrect * 100) / totalAttempts) : 0;
    const maxMarks = D.CBSE_VAULT.reduce((s, q) => s + q.marks, 0);
    const avgMarks = totalStudents ? (students.reduce((s, x) => s + (x.marks || 0), 0) / totalStudents).toFixed(1) : '0';
    const topStu = students.slice().sort((a, b) => (b.xp || 0) - (a.xp || 0))[0];

    // Question difficulty aggregation (hardest first)
    const qMap = {};
    students.forEach(stu => {
      const seen = {};
      (stu.attemptsLog || []).forEach(a => {
        const q = qMap[a.k] || (qMap[a.k] = { k: a.k, label: a.label || a.k, st: 0, ft: 0, at: 0, wrong: {} });
        if (!seen[a.k]) {
          seen[a.k] = 1;
          q.st++;
          if (a.ok) q.ft++;
        }
        q.at++;
        if (!a.ok) {
          const ans = a.v || '(blank)';
          q.wrong[ans] = (q.wrong[ans] || 0) + 1;
        }
      });
    });

    const qList = Object.values(qMap).sort((a, b) => (a.ft / a.st) - (b.ft / b.st));
    const hardest = qList[0];

    $('#tea-kpis').innerHTML = [
      ['👩‍🎓', totalStudents, 'Students Participated', '#6c4ef2'],
      ['📝', totalAttempts, 'Total Attempts', '#1c7ed6'],
      ['🎯', avgAcc + '%', 'Class Accuracy', '#0ca678'],
      ['🏆', `${avgMarks} / ${maxMarks}`, 'Avg CBSE Marks', '#f76707'],
      ['🥇', topStu ? `${topStu.name} (${topStu.xp} XP)` : '—', 'Top Performer', '#e63973'],
      ['⚠️', hardest ? `${Math.round((hardest.ft * 100) / hardest.st)}% (${hardest.k.toUpperCase()})` : '—', 'Hardest Question', '#e03131']
    ].map(k => `<div class="kpi-card" style="--kc:${k[3]}">
      <div class="kpi-val">${k[0]} ${esc(k[1])}</div>
      <div class="kpi-lbl">${esc(k[2])}</div>
    </div>`).join('');

    if (qList.length === 0) {
      $('#tea-q-analysis').innerHTML = `<p class="m">No student attempts recorded yet. Students can log in and attempt questions, or click <b>🧪 Demo Class Data</b> above to preview analytics.</p>`;
    } else {
      $('#tea-q-analysis').innerHTML = `<table class="sql-tbl">
        <tr><th>Question</th><th>Students</th><th>First-Try %</th><th>Avg Tries</th><th>Most Common Wrong Answer</th></tr>
        ${qList.map(q => {
          const ftPct = Math.round((q.ft * 100) / q.st);
          const cls = ftPct >= 75 ? 'acc-hi' : ftPct >= 45 ? 'acc-md' : 'acc-lo';
          const topWrong = Object.entries(q.wrong).sort((a, b) => b[1] - a[1])[0];
          return `<tr>
            <td><b>${esc(q.label)}</b></td>
            <td>${q.st}</td>
            <td><span class="acc-pill ${cls}">${ftPct}%</span></td>
            <td>${(q.at / q.st).toFixed(1)}</td>
            <td>${topWrong ? `<code>${esc(topWrong[0])}</code> <span class="m">×${topWrong[1]}</span>` : '<span class="m">—</span>'}</td>
          </tr>`;
        }).join('')}
      </table>`;
    }

    const search = ($('#tea-search').value || '').trim().toLowerCase();
    const sortBy = $('#tea-sort').value;
    let filtered = students.filter(s =>
      !search ||
      String(s.name || '').toLowerCase().includes(search) ||
      String(s.roll || '').toLowerCase().includes(search)
    );

    filtered.sort((a, b) => {
      const sa = calcStudentStats(a), sb = calcStudentStats(b);
      if (sortBy === 'marks') return (b.marks || 0) - (a.marks || 0);
      if (sortBy === 'acc') return sb.acc - sa.acc;
      if (sortBy === 'recent') return (b.lastActive || 0) - (a.lastActive || 0);
      if (sortBy === 'roll') return String(a.roll).localeCompare(String(b.roll), undefined, { numeric: true });
      return (b.xp || 0) - (a.xp || 0);
    });

    if (filtered.length === 0) {
      $('#tea-students').innerHTML = `<p class="m">${totalStudents ? 'No matching students for that search.' : 'No students have participated yet.'}</p>`;
    } else {
      $('#tea-students').innerHTML = `<table class="sql-tbl">
        <tr><th>Roll No</th><th>Name</th><th>XP</th><th>Marks /${maxMarks}</th><th>Solved /${TOTAL_TASKS}</th><th>Attempts</th><th>Accuracy</th><th>Stuck On</th><th>Last Active</th><th>Actions</th></tr>
        ${filtered.map(s => {
          const st = calcStudentStats(s);
          const rk = rollKey(s.roll);
          const cls = st.acc >= 75 ? 'acc-hi' : st.acc >= 45 ? 'acc-md' : 'acc-lo';
          return `<tr>
            <td><b>${esc(s.roll)}</b></td>
            <td>${esc(s.name)}</td>
            <td><b>${s.xp || 0}</b></td>
            <td>${s.marks || 0}</td>
            <td>${st.solvedCount}</td>
            <td>${st.totalAtt}</td>
            <td><span class="acc-pill ${cls}">${st.acc}%</span></td>
            <td>${st.stuck.length ? esc(st.stuck.map(k => k.toUpperCase()).join(', ')) : '✅ None'}</td>
            <td class="m">${formatAgo(s.lastActive)}</td>
            <td style="white-space:nowrap">
              <button class="btn sm" data-insp="${esc(rk)}">🔍 Inspect</button>
              <button class="btn bad sm" data-rst1="${esc(rk)}">🗑️ Reset</button>
            </td>
          </tr>`;
        }).join('')}
      </table>`;
    }

    if ($('#tea-fb-url') && !$('#tea-fb-url').value && roster.fbUrl) {
      $('#tea-fb-url').value = roster.fbUrl;
    }
  }

  async function pullCloudStudents() {
    if (!roster.fbUrl || typeof fetch !== 'function') return;
    try {
      const resp = await fetch(`${roster.fbUrl}/students.json`);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const data = await resp.json();
      if (data && typeof data === 'object') {
        Object.entries(data).forEach(([k, val]) => {
          if (val && val.roll) roster.students[k] = val;
        });
        saveRoster();
      }
      if ($('#tea-fb-msg')) $('#tea-fb-msg').textContent = '☁️ Synced latest cloud student data!';
    } catch (err) {
      if ($('#tea-fb-msg')) $('#tea-fb-msg').textContent = '⚠️ Cloud sync failed: ' + err.message;
    }
  }

  $('#tea-search').oninput = renderTeacherDashboard;
  $('#tea-sort').onchange = renderTeacherDashboard;

  $('#btn-tea-refresh').onclick = async () => {
    await pullCloudStudents();
    renderTeacherDashboard();
    say('Teacher analytics refreshed! 📊');
  };

  $('#tea-students').onclick = async e => {
    const insp = e.target.dataset.insp;
    const rst1 = e.target.dataset.rst1;
    if (insp) {
      const s = roster.students[insp];
      if (!s) return;
      const st = calcStudentStats(s);
      $('#stu-modal-title').textContent = `👩‍🎓 ${s.name} (${s.roll})`;
      $('#stu-modal-body').innerHTML = `
        <p><b>XP:</b> ${s.xp || 0} · <b>CBSE Marks:</b> ${s.marks || 0} · <b>Solved:</b> ${st.solvedCount}/${TOTAL_TASKS} · <b>Accuracy:</b> ${st.acc}% (${st.okAtt}/${st.totalAtt})</p>
        <h3>Attempt History (${(s.attemptsLog || []).length})</h3>
        ${(s.attemptsLog || []).length === 0 ? '<p class="m">No attempts yet.</p>' : `<div class="sc"><table class="sql-tbl">
          <tr><th>Question</th><th>Result</th><th>Submitted</th></tr>
          ${(s.attemptsLog || []).slice().reverse().map(a => `<tr>
            <td>${esc(a.label || a.k)}</td>
            <td>${a.ok ? '✅ Correct' : '❌ Wrong'}</td>
            <td><code>${esc(a.v)}</code></td>
          </tr>`).join('')}
        </table></div>`}
      `;
      $('#stu-drawer').classList.add('on');
    } else if (rst1) {
      const s = roster.students[rst1];
      if (!s) return;
      if (confirm(`Reset ALL progress and attempts for ${s.name} (${s.roll})?`)) {
        delete roster.students[rst1];
        saveRoster();
        if (state.role === 'student' && rollKey(state.roll) === rst1) {
          state = DEFAULT_STATE();
          try { localStorage.removeItem(STORE_KEY); } catch {}
        }
        if (roster.fbUrl && typeof fetch === 'function') {
          fetch(`${roster.fbUrl}/students/${encodeURIComponent(rst1)}.json`, { method: 'DELETE' }).catch(() => {});
        }
        renderTeacherDashboard();
        say(`Reset progress for ${s.name}! 🗑️`);
      }
    }
  };

  $('#close-stu-drawer').onclick = () => $('#stu-drawer').classList.remove('on');
  $('#stu-drawer').onclick = e => { if (e.target.id === 'stu-drawer') $('#stu-drawer').classList.remove('on'); };

  /* Teacher: Reset ALL Students' Progress */
  $('#btn-tea-reset-all').onclick = async () => {
    if (!confirm('Reset ALL student participation, XP, marks, mistakes, and analytics? This cannot be undone!')) return;
    roster.students = {};
    saveRoster();
    const keepTheme = state.theme;
    const keepSound = state.sound;
    state = DEFAULT_STATE();
    state.role = 'teacher';
    state.name = roster.teacherName;
    state.theme = keepTheme;
    state.sound = keepSound;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    if (roster.fbUrl && typeof fetch === 'function') {
      try { await fetch(`${roster.fbUrl}/students.json`, { method: 'DELETE' }); } catch {}
    }
    renderAllArenas();
    renderTeacherDashboard();
    say('All class progress has been reset! 🔄');
  };

  /* Teacher: Export CSV */
  $('#btn-tea-csv').onclick = () => {
    const students = Object.values(roster.students || {});
    const rows = [['Roll No', 'Name', 'XP', 'Board Marks', 'Solved', 'Attempts', 'Accuracy %', 'Stuck On']];
    students.forEach(s => {
      const st = calcStudentStats(s);
      rows.push([s.roll, s.name, s.xp || 0, s.marks || 0, st.solvedCount, st.totalAtt, st.acc, st.stuck.join(' ')]);
    });
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mysql-class12-participation.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  /* Teacher: Seed Demo Class Data for instant preview */
  $('#btn-tea-seed').onclick = () => {
    const now = Date.now();
    const demo = [
      {
        name: 'Aarav Sharma', roll: 'XII-A/01', xp: 165, streak: 4, marks: 18,
        done: { b0: 1, b1: 1, l0: 1, w0: 1, w1: 1, g0: 1, g6: 1, c0: 1, c4: 1, c9: 1, c10: 1, c16: 1 },
        attemptsLog: [
          { k: 'w1', label: '⌨️ Write W2: EMP · NULL Trap (PYQ)', ok: 0, v: 'SELECT Name, City FROM EMP WHERE Salary = NULL;', t: now - 500000 },
          { k: 'w1', label: '⌨️ Write W2: EMP · NULL Trap (PYQ)', ok: 1, v: 'SELECT Name, City FROM EMP WHERE Salary IS NULL;', t: now - 450000 },
          { k: 'g6', label: '🔮 Output Q7 (EMP)', ok: 1, v: 'Empty set', t: now - 400000 },
          { k: 'c9', label: '🏆 CBSE Q10 (CBSE PYQ · 2M Output)', ok: 1, v: 'Notebook 3200 | Bag 11250 | Marker 1800', t: now - 300000 }
        ],
        lastActive: now - 120000
      },
      {
        name: 'Diya Nair', roll: 'XII-A/07', xp: 245, streak: 6, marks: 26,
        done: { b0: 1, b1: 1, b2: 1, l0: 1, l1: 1, w0: 1, w1: 1, w2: 1, g0: 1, g1: 1, c0: 1, c1: 1, c2: 1, c9: 1, c10: 1, c11: 1, c16: 1, c17: 1 },
        attemptsLog: [
          { k: 'w1', label: '⌨️ Write W2: EMP · NULL Trap (PYQ)', ok: 1, v: 'SELECT Name, City FROM EMP WHERE Salary IS NULL;', t: now - 600000 },
          { k: 'w2', label: '⌨️ Write W3: EMP · GROUP BY + HAVING (PYQ)', ok: 0, v: 'SELECT Dept, AVG(Salary) FROM EMP WHERE COUNT(*)>1 GROUP BY Dept;', t: now - 520000 },
          { k: 'w2', label: '⌨️ Write W3: EMP · GROUP BY + HAVING (PYQ)', ok: 1, v: 'SELECT Dept, AVG(Salary) FROM EMP GROUP BY Dept HAVING COUNT(*)>1;', t: now - 480000 },
          { k: 'g1', label: '🔮 Output Q2 (EMP)', ok: 1, v: 'D1 37500 | D2 51500 | D3 62000', t: now - 200000 }
        ],
        lastActive: now - 60000
      },
      {
        name: 'Kabir Verma', roll: 'XII-A/15', xp: 55, streak: 1, marks: 5,
        done: { b0: 1, l0: 1, c0: 1, c1: 1, c2: 1 },
        attemptsLog: [
          { k: 'w1', label: '⌨️ Write W2: EMP · NULL Trap (PYQ)', ok: 0, v: 'SELECT Name, City FROM EMP WHERE Salary = NULL;', t: now - 900000 },
          { k: 'g6', label: '🔮 Output Q7 (EMP)', ok: 0, v: 'Farid', t: now - 850000 },
          { k: 'g1', label: '🔮 Output Q2 (EMP)', ok: 0, v: 'D1 25000 | D2 51500 | D3 62000', t: now - 800000 },
          { k: 'c0', label: '🏆 CBSE Q1 (CBSE PYQ · 1M MCQ)', ok: 1, v: 'ALTER', t: now - 700000 }
        ],
        lastActive: now - 700000
      }
    ];
    demo.forEach(s => { roster.students[rollKey(s.roll)] = s; });
    saveRoster();
    renderTeacherDashboard();
    say('Loaded 3 demo students for class preview! 🧪');
  };

  /* Teacher: Import Student Progress JSON */
  $('#btn-tea-import').onclick = () => {
    const raw = ($('#tea-import-txt').value || '').trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      let added = 0;
      list.forEach(item => {
        if (item && item.roll && item.name) {
          roster.students[rollKey(item.roll)] = item;
          added++;
        }
      });
      if (!added) throw new Error('Missing student name/roll');
      saveRoster();
      $('#tea-import-txt').value = '';
      $('#tea-import-msg').textContent = `✅ Imported ${added} student record(s)!`;
      renderTeacherDashboard();
    } catch (err) {
      $('#tea-import-msg').textContent = '❌ Invalid Progress Code: ' + err.message;
    }
  };

  /* Teacher: Cloud Sync Settings & Passcode */
  $('#btn-tea-fb-save').onclick = async () => {
    const url = ($('#tea-fb-url').value || '').trim().replace(/\/+$/, '');
    if (url && !FB_URL_RE.test(url)) {
      $('#tea-fb-msg').textContent = '❌ Enter a valid https://...firebaseio.com or ...firebasedatabase.app URL (or leave empty for offline).';
      return;
    }
    roster.fbUrl = url;
    saveRoster();
    if (url) await pullCloudStudents();
    else $('#tea-fb-msg').textContent = 'Cloud sync disabled (using local device storage).';
    renderTeacherDashboard();
  };

  $('#btn-tea-fb-link').onclick = async () => {
    const url = ($('#tea-fb-url').value || '').trim().replace(/\/+$/, '');
    if (!url) {
      $('#tea-fb-msg').textContent = 'Paste and save your Firebase RTDB URL first.';
      return;
    }
    const shareUrl = `${location.origin}${location.pathname}?db=${encodeURIComponent(url)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      $('#tea-fb-msg').textContent = '✅ Live student link copied! Share it with your class.';
    } catch {
      prompt('Share this link with your students:', shareUrl);
    }
  };

  $('#btn-tea-pass-save').onclick = () => {
    const np = ($('#tea-new-pass').value || '').trim();
    if (np.length < 3) {
      $('#tea-pass-msg').textContent = 'Passcode must be at least 3 characters.';
      return;
    }
    roster.teacherPass = np;
    saveRoster();
    $('#tea-new-pass').value = '';
    $('#tea-pass-msg').textContent = '✅ Teacher passcode updated!';
  };

  /* -------- Login Gate (Student & Teacher), Theme, Sound -------- */
  let loginRole = 'student';
  function setLoginRole(role) {
    loginRole = role;
    $('#role-stu').classList.toggle('on', role === 'student');
    $('#role-tea').classList.toggle('on', role === 'teacher');
    $('#gate-stu').style.display = role === 'student' ? 'block' : 'none';
    $('#gate-tea').style.display = role === 'teacher' ? 'block' : 'none';
    $('#gerr').textContent = '';
    $('#gst').textContent = role === 'teacher' ? '👩‍🏫 Open Teacher Dashboard' : '🚀 Launch SQL Mission';
  }
  $('#role-stu').onclick = () => setLoginRole('student');
  $('#role-tea').onclick = () => setLoginRole('teacher');

  function enterGate() {
    $('#gerr').textContent = '';
    if (loginRole === 'teacher') {
      const tn = ($('#tname').value || '').trim() || 'Teacher';
      const tp = ($('#tpass').value || '').trim();
      if (tp !== roster.teacherPass) {
        $('#gerr').textContent = 'Incorrect teacher passcode.';
        return;
      }
      roster.teacherName = tn;
      saveRoster();
      state.role = 'teacher';
      state.name = tn;
      state.roll = 'TEACHER';
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
      $('#gate').style.display = 'none';
      if (document.body.classList) document.body.classList.remove('portal-locked');
      updateHUD();
      pullCloudStudents().then(renderTeacherDashboard);
      renderTeacherDashboard();
      switchTab('tea');
      say(`Welcome ${tn}! Class analytics ready 📊`);
      return;
    }

    const n = $('#gname').value.trim();
    const r = $('#groll').value.trim();
    if (!n || !r) {
      $('#gerr').textContent = 'Please enter both student name and roll/class.';
      return;
    }
    const key = rollKey(r);
    const existing = roster.students[key];
    const keepTheme = state.theme;
    const keepSound = state.sound;
    state = Object.assign(DEFAULT_STATE(), existing || {}, {
      role: 'student',
      name: n,
      roll: r,
      theme: keepTheme,
      sound: keepSound
    });
    saveState();
    $('#gate').style.display = 'none';
    if (document.body.classList) document.body.classList.remove('portal-locked');
    renderAllArenas();
    switchTab('mem');
    say(existing ? `Welcome back ${n}! Resuming your ${state.xp} XP mission 🚀` : `Welcome ${n}! Let's conquer Class 12 SQL! 🚀`);
  }

  $('#gst').onclick = enterGate;
  ['gname', 'groll', 'tname', 'tpass'].forEach(id => {
    if ($('#' + id)) $('#' + id).onkeydown = e => { if (e.key === 'Enter') enterGate(); };
  });

  $('#btn-sound').onclick = () => {
    state.sound = !state.sound;
    saveState();
    updateHUD();
  };

  $('#btn-theme').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    saveState();
  };

  function openLoginModal() {
    $('#gname').value = '';
    $('#groll').value = '';
    $('#tpass').value = '';
    setLoginRole('student');
    if (document.body.classList) document.body.classList.add('portal-locked');
    $('#gate').style.display = 'flex';
  }
  $('#btn-auth').onclick = openLoginModal;
  $('#btn-switch-student').onclick = openLoginModal;

  /* -------- Boot -------- */
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  if (document.body.classList) document.body.classList.add('portal-locked');
  $('#gate').style.display = 'flex';
  renderDatasets();
  renderFlow();
  renderPostersAndCards();
  renderAllArenas();
})();
