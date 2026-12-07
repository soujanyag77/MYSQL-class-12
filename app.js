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
    name: '',
    roll: '',
    xp: 0,
    streak: 0,
    sound: true,
    theme: 'light',
    done: {},      // keys like 'b0', 'l0', 'w0', 'g0', 'c0'
    marks: 0,
    mistakes: [],  // { id, tag, question, given, expected, why }
    cw: []
  });

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return DEFAULT_STATE();
      return Object.assign(DEFAULT_STATE(), JSON.parse(raw));
    } catch {
      return DEFAULT_STATE();
    }
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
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

    if (state.name) {
      $('#student-label').textContent = `Playing as ${state.name} (${state.roll}) · NCERT Class XII CS (083)`;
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
    { label: '👩‍💼 EMP + DEPT', names: ['EMP', 'DEPT'] },
    { label: '🛒 ITEM', names: ['ITEM'] },
    { label: '👩‍🏫 TEACHER + POST', names: ['TEACHER', 'POST'] },
    { label: '👗 GARMENT + FABRIC', names: ['GARMENT', 'FABRIC'] },
    { label: '🚆 TRAIN + BOOKING', names: ['TRAIN', 'BOOKING'] }
  ];
  let activeDS = 0;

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
  }

  $('#top-ds-pills').onclick = e => {
    if (e.target.dataset.ds != null) { activeDS = +e.target.dataset.ds; renderDatasets(); }
  };
  $('#drawer-tabs').onclick = e => {
    if (e.target.dataset.ds != null) { activeDS = +e.target.dataset.ds; renderDatasets(); }
  };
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
    { key: 'GROUP', emo: '🧺', label: '3. GROUP BY', sub: 'Make buckets', color: '#7048e8' },
    { key: 'HAVING', emo: '🚦', label: '4. HAVING', sub: 'Filter buckets', color: '#1c7ed6' },
    { key: 'SELECT', emo: '🎯', label: '5. SELECT', sub: 'Pick columns', color: '#e63973' },
    { key: 'ORDER', emo: '🔢', label: '6. ORDER BY', sub: 'Sort final', color: '#f76707' }
  ];
  let curPreset = 0;
  let curFlowStep = 0;

  function renderFlow() {
    $('#flow-presets').innerHTML = D.FLOW_PRESETS.map((p, i) =>
      `<button class="fpill${i === curPreset ? ' on' : ''}" data-fp="${i}">${p.label}</button>`
    ).join('');

    const sqlStr = D.FLOW_PRESETS[curPreset].sql;
    $('#flow-sql').innerHTML = hl(sqlStr);

    $('#pipe').innerHTML = EXEC_STEPS.map((st, idx) =>
      `<div class="chip${idx === curFlowStep ? ' active-step' : ''}" data-fs="${idx}" style="background:${st.color}">
        <span class="emo">${st.emo}</span>${st.label}<small>${st.sub}</small>
      </div>`
    ).join('<b class="arr">➜</b>');

    const res = SQL.runSQL(sqlStr, D.TABLES);
    const tr = res.trace;
    const stage = $('#flow-stage');
    const stepKey = EXEC_STEPS[curFlowStep].key;

    if (stepKey === 'FROM') {
      stage.innerHTML = `<b>Step 1 — FROM:</b> Loaded <b>${tr.fromCount}</b> rows ${tr.joinType ? `(${tr.joinType} join)` : ''}.<br>` +
        tr.fromRows.slice(0, 12).map(r => `<span class="flow-row">${esc(r.map(v => v === null ? 'NULL' : v).join(' | '))}</span>`).join('') +
        (tr.fromRows.length > 12 ? `<div class="m">…and ${tr.fromRows.length - 12} more Cartesian pairs</div>` : '');
    } else if (stepKey === 'WHERE') {
      const kept = tr.whereMask.filter(Boolean).length;
      stage.innerHTML = `<b>Step 2 — WHERE:</b> Tested each row individually. <b>${kept}</b> passed (green), <b>${tr.fromCount - kept}</b> rejected (red).<br>` +
        tr.fromRows.slice(0, 12).map((r, i) =>
          `<span class="flow-row${tr.whereMask[i] ? '' : ' out'}">${esc(r.map(v => v === null ? 'NULL' : v).join(' | '))}</span>`
        ).join('');
    } else if (stepKey === 'GROUP') {
      stage.innerHTML = `<b>Step 3 — GROUP BY:</b> Grouped surviving ${tr.afterWhereCount} rows into <b>${tr.groups.length}</b> bucket(s):<br>` +
        tr.groups.map(g => `<div class="bucket-card"><b>🧺 ${esc(g.key || 'All Rows')}</b><div class="m">${g.count} row(s)</div></div>`).join('');
    } else if (stepKey === 'HAVING') {
      const pass = tr.groups.filter(g => g.passed).length;
      stage.innerHTML = `<b>Step 4 — HAVING:</b> Checked bucket-level condition. <b>${pass}</b> bucket(s) survived:<br>` +
        tr.groups.map(g => `<div class="bucket-card${g.passed ? '' : ' dropped'}"><b>${g.passed ? '✅' : '❌'} ${esc(g.key || 'All')}</b><div class="m">${g.count} row(s)</div></div>`).join('');
    } else if (stepKey === 'SELECT' || stepKey === 'ORDER') {
      stage.innerHTML = `<b>Step ${stepKey === 'SELECT' ? '5 — SELECT' : '6 — ORDER BY'}:</b> Final projected &amp; sorted output (${res.rows.length} rows, Degree ${res.columns.length}):<div class="sc" style="margin-top:6px">${renderTableHTML({ name: 'Result', columns: res.columns, rows: res.rows })}</div>`;
    }
  }

  $('#flow-presets').onclick = e => {
    if (e.target.dataset.fp != null) { curPreset = +e.target.dataset.fp; curFlowStep = 0; renderFlow(); }
  };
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
            given: inputs.map(x => x.value || '?').join(' | '),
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
    $('#write-arena').innerHTML = D.WRITE_ARENA.map((w, i) => {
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
    $$('[data-sb]').forEach(b => b.onclick = () => {
      $('#sandbox-sql').value = b.dataset.sb;
      $('#sandbox-run').click();
    });
  }

  /* -------- TAB 5: Output Oracle -------- */
  function renderOutputLab() {
    $('#gue').innerHTML = D.OUTPUT_LAB.map((g, i) => {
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

  /* -------- Student Gate, Theme, Sound & Reset -------- */
  function enterGate() {
    const n = $('#gname').value.trim();
    const r = $('#groll').value.trim();
    if (!n || !r) {
      $('#gerr').textContent = 'Please enter both your name and roll/class.';
      return;
    }
    state.name = n;
    state.roll = r;
    saveState();
    $('#gate').style.display = 'none';
    updateHUD();
    say(`Welcome ${n}! Let's conquer Class 12 SQL! 🚀`);
  }

  $('#gst').onclick = enterGate;
  ['gname', 'groll'].forEach(id => $('#' + id).onkeydown = e => { if (e.key === 'Enter') enterGate(); });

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

  $('#btn-switch-student').onclick = () => {
    $('#gname').value = state.name;
    $('#groll').value = state.roll;
    $('#gate').style.display = 'flex';
  };

  $('#btn-reset').onclick = () => {
    if (confirm('Reset all XP, badges, and solved progress?')) {
      state = DEFAULT_STATE();
      saveState();
      location.reload();
    }
  };

  /* -------- Boot -------- */
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  if (state.name && state.roll) {
    $('#gate').style.display = 'none';
  }
  renderDatasets();
  renderFlow();
  renderPostersAndCards();
  renderBlocksAndSkeletons();
  renderSkeletonLab();
  renderWriteArena();
  renderOutputLab();
  renderCBSEVault();
  renderMistakes();
  renderCW();
  updateHUD();
})();
