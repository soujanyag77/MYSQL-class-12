/**
 * Class XII NCERT Computer Science (083) – MySQL Question Bank & Visual Learning Data
 * Heavy focus on CBSE Previous Year Question (PYQ) & Sample Paper (SQP) patterns.
 */
(function (root) {
  'use strict';

  const TABLES = {
    EMP: {
      name: 'EMP',
      columns: ['Eno', 'Name', 'Dept', 'Salary', 'City'],
      types: ['INT', 'VARCHAR(20)', 'CHAR(2)', 'INT', 'VARCHAR(20)'],
      pk: ['Eno'],
      rows: [
        [101, 'Anil', 'D1', 40000, 'Hyd'],
        [102, 'Bina', 'D2', 55000, 'Tenali'],
        [103, 'Chitra', 'D1', 35000, 'Hyd'],
        [104, 'Dev', 'D3', 62000, 'Guntur'],
        [105, 'Esha', 'D2', 48000, 'Tenali'],
        [106, 'Farid', 'D1', null, 'Guntur']
      ]
    },
    DEPT: {
      name: 'DEPT',
      columns: ['Dept', 'Head'],
      types: ['CHAR(2)', 'VARCHAR(20)'],
      pk: ['Dept'],
      rows: [
        ['D1', 'Rao'],
        ['D2', 'Sita'],
        ['D3', 'Ravi']
      ]
    },
    ITEM: {
      name: 'ITEM',
      columns: ['Icode', 'Iname', 'Price', 'Qty'],
      types: ['INT', 'VARCHAR(25)', 'INT', 'INT'],
      pk: ['Icode'],
      rows: [
        [1001, 'Pencil', 5, 200],
        [1002, 'Notebook', 40, 80],
        [1003, 'Eraser', 3, 150],
        [1004, 'Bag', 450, 25],
        [1005, 'Marker', 30, 60]
      ]
    },
    TEACHER: {
      name: 'TEACHER',
      columns: ['TID', 'TName', 'Age', 'Dept', 'Date_of_Join', 'Salary', 'Gender'],
      types: ['INT', 'VARCHAR(25)', 'INT', 'VARCHAR(15)', 'DATE', 'INT', 'CHAR(1)'],
      pk: ['TID'],
      rows: [
        [1, 'Jugal', 34, 'Computer', '2017-01-10', 12000, 'M'],
        [2, 'Sharmila', 31, 'History', '2008-03-24', 20000, 'F'],
        [3, 'Sandeep', 32, 'Maths', '2016-12-12', 30000, 'M'],
        [4, 'Sangeeta', 35, 'History', '2015-07-01', 40000, 'F'],
        [5, 'Rakesh', 42, 'Maths', '2007-09-05', 25000, 'M'],
        [6, 'Shyam', 50, 'History', '2008-06-27', 30000, 'M'],
        [7, 'Shivam', 44, 'Computer', '2017-02-25', 21000, 'M'],
        [8, 'Shalakha', 33, 'Maths', '2018-07-31', null, 'F']
      ]
    },
    POST: {
      name: 'POST',
      columns: ['Dept', 'Place'],
      types: ['VARCHAR(15)', 'VARCHAR(20)'],
      pk: ['Dept'],
      rows: [
        ['History', 'Agra'],
        ['Maths', 'Raipur'],
        ['Computer', 'Delhi']
      ]
    },
    GARMENT: {
      name: 'GARMENT',
      columns: ['GCODE', 'GNAME', 'SIZE', 'FCODE', 'PRICE'],
      types: ['INT', 'VARCHAR(25)', 'CHAR(2)', 'CHAR(4)', 'INT'],
      pk: ['GCODE'],
      rows: [
        [10023, 'Pencil Skirt', 'L', 'F03', 1150],
        [10001, 'Formal Shirt', 'XL', 'F01', 1250],
        [10012, 'Informal Shirt', 'M', 'F02', 1550],
        [10024, 'Baby Top', 'L', 'F03', 750],
        [10090, 'Tulip Skirt', 'M', 'F02', 850],
        [10019, 'Evening Gown', 'L', 'F03', 1850],
        [10009, 'Informal Pant', 'XL', 'F02', 1500]
      ]
    },
    FABRIC: {
      name: 'FABRIC',
      columns: ['FCODE', 'TYPE'],
      types: ['CHAR(4)', 'VARCHAR(20)'],
      pk: ['FCODE'],
      rows: [
        ['F04', 'Polyster'],
        ['F02', 'Cotton'],
        ['F03', 'Silk'],
        ['F01', 'Terelene']
      ]
    },
    TRAIN: {
      name: 'TRAIN',
      columns: ['TNo', 'TName', 'Start', 'End', 'Fare'],
      types: ['INT', 'VARCHAR(30)', 'VARCHAR(20)', 'VARCHAR(20)', 'INT'],
      pk: ['TNo'],
      rows: [
        [12001, 'Shatabdi Exp', 'New Delhi', 'Bhopal', 1500],
        [12951, 'Rajdhani Exp', 'Mumbai', 'New Delhi', 2800],
        [12301, 'Howrah Rajdhani', 'Kolkata', 'New Delhi', 3100],
        [12627, 'Karnataka Exp', 'Bengaluru', 'New Delhi', 1950]
      ]
    },
    BOOKING: {
      name: 'BOOKING',
      columns: ['BNo', 'TNo', 'PName', 'Seats'],
      types: ['CHAR(4)', 'INT', 'VARCHAR(20)', 'INT'],
      pk: ['BNo'],
      rows: [
        ['B101', 12001, 'Aarav', 2],
        ['B102', 12951, 'Diya', 4],
        ['B103', 12001, 'Kabir', 1],
        ['B104', 12627, 'Meera', 3]
      ]
    }
  };

  /* Visual Concept Posters with inline picturized SVGs */
  const CONCEPT_POSTERS = [
    {
      id: 'deg-card',
      title: 'Degree vs Cardinality',
      tag: '1-Mark Guaranteed PYQ',
      color: '#d6336c',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="10" width="224" height="90" rx="10" fill="#fff0f6" stroke="#d6336c" stroke-width="2"/>
        <rect x="18" y="20" width="44" height="70" rx="6" fill="#ffdeeb" stroke="#d6336c" stroke-width="1.5"/>
        <rect x="68" y="20" width="44" height="70" rx="6" fill="#ffdeeb" stroke="#d6336c" stroke-width="1.5"/>
        <text x="40" y="36" text-anchor="middle" font-size="11" font-weight="bold" fill="#a61e4d">Col 1</text>
        <text x="90" y="36" text-anchor="middle" font-size="11" font-weight="bold" fill="#a61e4d">Col 2</text>
        <text x="65" y="106" text-anchor="middle" font-size="10" font-weight="bold" fill="#d6336c">DEGREE = Columns (↕️)</text>
        <rect x="128" y="24" width="92" height="18" rx="5" fill="#d0ebff" stroke="#1c7ed6" stroke-width="1.5"/>
        <rect x="128" y="47" width="92" height="18" rx="5" fill="#d0ebff" stroke="#1c7ed6" stroke-width="1.5"/>
        <rect x="128" y="70" width="92" height="18" rx="5" fill="#d0ebff" stroke="#1c7ed6" stroke-width="1.5"/>
        <text x="174" y="37" text-anchor="middle" font-size="10" font-weight="bold" fill="#1864ab">Row 1 (Tuple)</text>
        <text x="174" y="60" text-anchor="middle" font-size="10" font-weight="bold" fill="#1864ab">Row 2 (Tuple)</text>
        <text x="174" y="83" text-anchor="middle" font-size="10" font-weight="bold" fill="#1864ab">Row 3 (Tuple)</text>
        <text x="174" y="106" text-anchor="middle" font-size="10" font-weight="bold" fill="#1c7ed6">CARDINALITY = Rows (↔️)</text>
      </svg>`,
      points: [
        '<b>D</b>egree = <b>D</b>ownward Columns (Attributes).',
        '<b>C</b>ardinality = <b>C</b>rosswise Rows (Tuples).',
        'Cartesian Product <code>A × B</code>: Degree = <code>d1 + d2</code>, Cardinality = <code>r1 × r2</code>.'
      ]
    },
    {
      id: 'keys',
      title: 'Keys Family Tree',
      tag: 'Candidate • Primary • Alternate • Foreign',
      color: '#f59f00',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#fff9db" stroke="#f59f00" stroke-width="2"/>
        <rect x="16" y="18" width="105" height="32" rx="8" fill="#ffe066" stroke="#e67700" stroke-width="1.5"/>
        <text x="68" y="32" text-anchor="middle" font-size="10" font-weight="bold" fill="#5c3c00">🏆 Candidate Keys</text>
        <text x="68" y="44" text-anchor="middle" font-size="9" fill="#5c3c00">Eno, Aadhaar, Email</text>
        <path d="M50 50 L40 65 M86 50 L98 65" stroke="#e67700" stroke-width="2"/>
        <rect x="14" y="66" width="58" height="28" rx="6" fill="#b2f2bb" stroke="#12a150" stroke-width="1.5"/>
        <text x="43" y="79" text-anchor="middle" font-size="9" font-weight="bold" fill="#0b6e35">👑 Primary</text>
        <text x="43" y="90" text-anchor="middle" font-size="8" fill="#0b6e35">Chosen 1 (Eno)</text>
        <rect x="78" y="66" width="66" height="28" rx="6" fill="#ffd8a8" stroke="#f76707" stroke-width="1.5"/>
        <text x="111" y="79" text-anchor="middle" font-size="9" font-weight="bold" fill="#9c3600">🥈 Alternate</text>
        <text x="111" y="90" text-anchor="middle" font-size="8" fill="#9c3600">Leftovers (rest)</text>
        <rect x="152" y="24" width="72" height="68" rx="8" fill="#e5dbff" stroke="#7048e8" stroke-width="1.5"/>
        <text x="188" y="45" text-anchor="middle" font-size="10" font-weight="bold" fill="#5f3dc4">🔗 Foreign</text>
        <text x="188" y="59" text-anchor="middle" font-size="8.5" fill="#5f3dc4">Links to PK of</text>
        <text x="188" y="70" text-anchor="middle" font-size="8.5" fill="#5f3dc4">another table</text>
        <text x="188" y="83" text-anchor="middle" font-size="8" fill="#5f3dc4">(allows NULL/dup)</text>
      </svg>`,
      points: [
        '<b>Primary Key</b>: Unique + NOT NULL. Only ONE per table.',
        '<b>Alternate Key</b> = Candidate Keys − Primary Key.',
        '<b>Foreign Key</b>: References Primary Key of parent table (Referential Integrity).'
      ]
    },
    {
      id: 'char-varchar',
      title: 'CHAR(n) vs VARCHAR(n)',
      tag: 'Classic CBSE 1-Mark / 2-Mark',
      color: '#1c7ed6',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#e7f5ff" stroke="#1c7ed6" stroke-width="2"/>
        <text x="20" y="28" font-size="11" font-weight="bold" fill="#1864ab">CHAR(6) "ANIL" → Fixed 6 lockers:</text>
        <g transform="translate(20,34)">
          <rect x="0" y="0" width="26" height="22" fill="#74c0fc" stroke="#1864ab"/><text x="13" y="15" text-anchor="middle" font-size="11" font-weight="bold">A</text>
          <rect x="28" y="0" width="26" height="22" fill="#74c0fc" stroke="#1864ab"/><text x="41" y="15" text-anchor="middle" font-size="11" font-weight="bold">N</text>
          <rect x="56" y="0" width="26" height="22" fill="#74c0fc" stroke="#1864ab"/><text x="69" y="15" text-anchor="middle" font-size="11" font-weight="bold">I</text>
          <rect x="84" y="0" width="26" height="22" fill="#74c0fc" stroke="#1864ab"/><text x="97" y="15" text-anchor="middle" font-size="11" font-weight="bold">L</text>
          <rect x="112" y="0" width="26" height="22" fill="#dbe4ff" stroke="#1864ab" stroke-dasharray="3"/><text x="125" y="15" text-anchor="middle" font-size="10" fill="#666">␣</text>
          <rect x="140" y="0" width="26" height="22" fill="#dbe4ff" stroke="#1864ab" stroke-dasharray="3"/><text x="153" y="15" text-anchor="middle" font-size="10" fill="#666">␣</text>
          <text x="176" y="15" font-size="10" font-weight="bold" fill="#c92a2a">6 bytes!</text>
        </g>
        <text x="20" y="74" font-size="11" font-weight="bold" fill="#0b6e35">VARCHAR(6) "ANIL" → Stretchy bag:</text>
        <g transform="translate(20,79)">
          <rect x="0" y="0" width="110" height="20" rx="8" fill="#8ce99a" stroke="#12a150" stroke-width="1.5"/>
          <text x="55" y="14" text-anchor="middle" font-size="11" font-weight="bold" fill="#0b6e35">A N I L (only 4 used!)</text>
          <text x="120" y="14" font-size="10" font-weight="bold" fill="#0b6e35">Saves space!</text>
        </g>
      </svg>`,
      points: [
        '<code>CHAR(n)</code>: Fixed length, pads extra spaces. Best for fixed codes (<code>Gender CHAR(1)</code>).',
        '<code>VARCHAR(n)</code>: Variable length, uses only needed bytes. Best for names/cities.'
      ]
    },
    {
      id: 'ddl-dml',
      title: 'DDL vs DML (House Rule)',
      tag: 'Must-Know Classification',
      color: '#12a150',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#ebfbee" stroke="#12a150" stroke-width="2"/>
        <rect x="18" y="18" width="98" height="74" rx="8" fill="#d3f9d8" stroke="#12a150" stroke-width="1.5"/>
        <text x="67" y="35" text-anchor="middle" font-size="12" font-weight="bold" fill="#0b6e35">🏗️ DDL (Structure)</text>
        <text x="67" y="51" text-anchor="middle" font-size="10" font-weight="bold" fill="#1b4332">CREATE • ALTER</text>
        <text x="67" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="#1b4332">DROP • TRUNCATE</text>
        <text x="67" y="82" text-anchor="middle" font-size="8.5" fill="#2b8a3e">Builds/changes walls!</text>
        <rect x="124" y="18" width="98" height="74" rx="8" fill="#fff3bf" stroke="#f59f00" stroke-width="1.5"/>
        <text x="173" y="35" text-anchor="middle" font-size="12" font-weight="bold" fill="#b45309">🛋️ DML (Data/Rows)</text>
        <text x="173" y="51" text-anchor="middle" font-size="10" font-weight="bold" fill="#7c2d12">SELECT • INSERT</text>
        <text x="173" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="#7c2d12">UPDATE • DELETE</text>
        <text x="173" y="82" text-anchor="middle" font-size="8.5" fill="#b45309">Moves people inside!</text>
      </svg>`,
      points: [
        'To add/remove/resize a <b>COLUMN</b> → <code>ALTER TABLE</code> (DDL).',
        'To add/edit/remove a <b>ROW</b> → <code>INSERT / UPDATE / DELETE</code> (DML).'
      ]
    },
    {
      id: 'where-having',
      title: 'WHERE vs HAVING',
      tag: 'Top CBSE Trap!',
      color: '#7048e8',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#f3f0ff" stroke="#7048e8" stroke-width="2"/>
        <polygon points="22,26 76,26 56,56 42,56" fill="#ffd43b" stroke="#e67700" stroke-width="2"/>
        <text x="49" y="21" text-anchor="middle" font-size="10" font-weight="bold" fill="#e67700">1. WHERE</text>
        <text x="49" y="72" text-anchor="middle" font-size="9" font-weight="bold" fill="#5f3dc4">Filters ROWS</text>
        <text x="49" y="84" text-anchor="middle" font-size="8" fill="#c92a2a">No COUNT/SUM!</text>
        <text x="89" y="48" font-size="16" font-weight="bold" fill="#7048e8">➜</text>
        <rect x="102" y="26" width="44" height="28" rx="6" fill="#d0bfff" stroke="#7048e8" stroke-width="1.5"/>
        <text x="124" y="44" text-anchor="middle" font-size="10" font-weight="bold" fill="#3b1d8e">GROUP</text>
        <text x="124" y="72" text-anchor="middle" font-size="9" font-weight="bold" fill="#5f3dc4">Buckets</text>
        <text x="155" y="48" font-size="16" font-weight="bold" fill="#7048e8">➜</text>
        <rect x="170" y="22" width="54" height="36" rx="8" fill="#b2f2bb" stroke="#12a150" stroke-width="2"/>
        <text x="197" y="38" text-anchor="middle" font-size="10" font-weight="bold" fill="#0b6e35">HAVING</text>
        <text x="197" y="51" text-anchor="middle" font-size="8" fill="#0b6e35">COUNT(*)&gt;1</text>
        <text x="197" y="72" text-anchor="middle" font-size="9" font-weight="bold" fill="#0b6e35">Filters GROUPS</text>
        <text x="197" y="84" text-anchor="middle" font-size="8" fill="#0b6e35">Uses Aggregates!</text>
      </svg>`,
      points: [
        '<code>WHERE</code> runs <b>BEFORE</b> <code>GROUP BY</code> on individual rows (cannot use <code>SUM/COUNT</code>).',
        '<code>HAVING</code> runs <b>AFTER</b> <code>GROUP BY</code> on whole groups (uses aggregates like <code>COUNT(*) > 1</code>).'
      ]
    },
    {
      id: 'null-trap',
      title: 'The NULL Ghost Trap',
      tag: '90% Students Slip Here!',
      color: '#e03131',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#fff5f5" stroke="#e03131" stroke-width="2"/>
        <rect x="18" y="18" width="96" height="40" rx="8" fill="#ffc9c9" stroke="#e03131" stroke-width="1.5"/>
        <text x="66" y="34" text-anchor="middle" font-size="10" font-weight="bold" fill="#a51d24">❌ Salary = NULL</text>
        <text x="66" y="49" text-anchor="middle" font-size="9" fill="#a51d24">Returns EMPTY SET!</text>
        <rect x="126" y="18" width="96" height="40" rx="8" fill="#b2f2bb" stroke="#12a150" stroke-width="1.5"/>
        <text x="174" y="34" text-anchor="middle" font-size="10" font-weight="bold" fill="#0b6e35">✅ Salary IS NULL</text>
        <text x="174" y="49" text-anchor="middle" font-size="9" fill="#0b6e35">Finds Farid!</text>
        <rect x="18" y="65" width="204" height="30" rx="8" fill="#fff3bf" stroke="#f59f00" stroke-width="1.5"/>
        <text x="120" y="80" text-anchor="middle" font-size="10" font-weight="bold" fill="#7c2d12">COUNT(*) = 6 rows | COUNT(Salary) = 5 (skips NULL!)</text>
        <text x="120" y="91" text-anchor="middle" font-size="8.5" fill="#7c2d12">AVG / SUM / MIN / MAX also skip NULL! 5000 + NULL = NULL!</text>
      </svg>`,
      points: [
        'Always write <code>IS NULL</code> or <code>IS NOT NULL</code> — never <code>= NULL</code>.',
        '<code>COUNT(*)</code> counts all rows; <code>COUNT(col)</code>, <code>SUM</code>, <code>AVG</code>, <code>MIN</code>, <code>MAX</code> ignore <code>NULL</code>.'
      ]
    },
    {
      id: 'like-wildcards',
      title: 'LIKE Pattern Magic',
      tag: '% Ribbon vs _ Single Slot',
      color: '#f76707',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#fff4e6" stroke="#f76707" stroke-width="2"/>
        <rect x="18" y="18" width="204" height="34" rx="8" fill="#ffe8cc" stroke="#f76707"/>
        <text x="120" y="33" text-anchor="middle" font-size="11" font-weight="bold" fill="#9c3600">% = 0, 1 or MANY characters (Elastic!)</text>
        <text x="120" y="46" text-anchor="middle" font-size="9.5" fill="#9c3600">'S%' starts with S | '%a' ends with a | '%in%' contains in</text>
        <rect x="18" y="59" width="204" height="35" rx="8" fill="#ffd8a8" stroke="#d9480f"/>
        <text x="120" y="74" text-anchor="middle" font-size="11" font-weight="bold" fill="#7c2d12">_ = EXACTLY ONE character (1 Box!)</text>
        <text x="120" y="88" text-anchor="middle" font-size="9.5" fill="#7c2d12">'_a%' = 2nd letter is 'a' | '____' = exact 4-letter word</text>
      </svg>`,
      points: [
        'Use <code>LIKE</code> (not <code>=</code>) with <code>%</code> and <code>_</code>.',
        'Case-insensitive in MySQL by default (<code>\'s%\'</code> matches <code>Sandeep</code>).'
      ]
    },
    {
      id: 'joins',
      title: 'Cartesian vs Equi vs Natural Join',
      tag: '4-Mark Case Study King',
      color: '#ae3ec9',
      svg: `<svg viewBox="0 0 240 110" width="100%" height="110">
        <rect x="8" y="8" width="224" height="94" rx="10" fill="#f8f0fc" stroke="#ae3ec9" stroke-width="2"/>
        <rect x="16" y="18" width="66" height="74" rx="7" fill="#f3d9fa" stroke="#ae3ec9"/>
        <text x="49" y="34" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#862e9c">Cartesian ×</text>
        <text x="49" y="48" text-anchor="middle" font-size="8" fill="#5f3dc4">No WHERE</text>
        <text x="49" y="62" text-anchor="middle" font-size="9" font-weight="bold" fill="#862e9c">Deg: d1+d2</text>
        <text x="49" y="76" text-anchor="middle" font-size="9" font-weight="bold" fill="#862e9c">Card: r1×r2</text>
        <rect x="87" y="18" width="66" height="74" rx="7" fill="#eebefa" stroke="#ae3ec9"/>
        <text x="120" y="34" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#862e9c">Equi-Join =</text>
        <text x="120" y="48" text-anchor="middle" font-size="8" fill="#5f3dc4">A.k = B.k</text>
        <text x="120" y="62" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#862e9c">Keeps BOTH</text>
        <text x="120" y="75" text-anchor="middle" font-size="8" fill="#862e9c">Dept cols!</text>
        <rect x="158" y="18" width="66" height="74" rx="7" fill="#b2f2bb" stroke="#12a150"/>
        <text x="191" y="34" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#0b6e35">Natural Join</text>
        <text x="191" y="48" text-anchor="middle" font-size="8" fill="#0b6e35">NATURAL JOIN</text>
        <text x="191" y="62" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#0b6e35">Merges common</text>
        <text x="191" y="75" text-anchor="middle" font-size="8" fill="#0b6e35">col (Deg: d1+d2-1)</text>
      </svg>`,
      points: [
        '<b>Equi-Join</b> (<code>FROM A, B WHERE A.id = B.id</code>): keeps duplicate join column if <code>SELECT *</code>.',
        '<b>Natural Join</b> (<code>FROM A NATURAL JOIN B</code>): auto-joins on common column and shows it ONCE!'
      ]
    }
  ];

  /* Flip Flashcards (20 cards) */
  const FLASHCARDS = [
    ['COUNT(*) vs COUNT(col)?', 'COUNT(*) counts ALL rows (including NULLs). COUNT(col) skips NULL values. On EMP: 6 vs 5.'],
    ['WHERE vs HAVING?', 'WHERE filters individual ROWS before grouping. HAVING filters GROUPS after GROUP BY (and can use SUM/COUNT/AVG/MAX/MIN).'],
    ['How to check for NULL?', 'Use IS NULL or IS NOT NULL. Writing = NULL always returns Empty Set!'],
    ['AVG / SUM / MIN / MAX with NULL?', 'All 4 ignore NULLs. AVG divides by the count of NON-NULL values only!'],
    ['Cartesian Product (A × B) Degree & Cardinality?', 'Degree = d1 + d2 (sum of columns). Cardinality = r1 × r2 (product of rows). EMP(5,6) × DEPT(2,3) → Degree 7, Cardinality 18.'],
    ['Equi-Join vs Natural Join?', 'Equi-join (WHERE A.x = B.x) keeps both common columns in SELECT *. Natural Join merges the common column into ONE column!'],
    ['BETWEEN 10 AND 20 — are 10 and 20 included?', 'YES! BETWEEN is inclusive of both boundary values (>= 10 AND <= 20).'],
    ['LIKE wildcards: % vs _ ?', '% matches 0, 1, or more characters. _ matches EXACTLY ONE character. \'_a%\' means 2nd character is a.'],
    ['DDL vs DML commands?', 'DDL (Structure): CREATE, ALTER, DROP, TRUNCATE. DML (Data): SELECT, INSERT, UPDATE, DELETE.'],
    ['DELETE vs DROP vs TRUNCATE?', 'DELETE removes rows (can use WHERE, structure stays). TRUNCATE deletes all rows fast (structure stays). DROP deletes rows + structure completely!'],
    ['ALTER TABLE vs UPDATE?', 'ALTER TABLE changes structure (add/drop/modify COLUMN). UPDATE changes data values inside existing ROWS.'],
    ['ORDER BY default direction?', 'ASC (ascending) is default. Use DESC for highest-to-lowest or Z-to-A.'],
    ['SQL Writing Order vs Execution Order?', 'Write: S-F-W-G-H-O (Smart Frogs Wear Green Hats Often). Execute: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.'],
    ['Primary Key vs Unique?', 'Both prevent duplicates. PRIMARY KEY cannot be NULL (only 1 per table). UNIQUE allows NULL and a table can have multiple UNIQUE columns.'],
    ['Alternate Key formula?', 'Alternate Keys = Candidate Keys − Primary Key. (Candidate keys not chosen as Primary Key).'],
    ['Foreign Key rules?', 'Value in Foreign Key must either match a Primary Key value in parent table OR be NULL. Duplicates are allowed!'],
    ['What does DISTINCT do?', 'Removes duplicate values from query output: SELECT DISTINCT Dept FROM EMP;'],
    ['GROUP BY non-aggregate rule?', 'Every non-aggregate column in SELECT should appear in GROUP BY (e.g., SELECT Dept, COUNT(*) FROM EMP GROUP BY Dept;).'],
    ['Partial INSERT INTO columns?', 'INSERT INTO EMP(Eno, Name) VALUES(108, \'Hero\'); — Unspecified columns get NULL (or their DEFAULT value).'],
    ['Date format & quotes in MySQL?', 'Dates and text MUST be in single quotes, e.g. \'2017-01-10\' (YYYY-MM-DD), \'Hyd\'. Numbers have NO quotes!']
  ];

  /* Complete Command Skeletons for Memorizing */
  const SKELETONS = [
    { cat: 'DDL', icon: '🏗️', title: 'Create Database & Select it', code: 'CREATE DATABASE School;\nUSE School;' },
    { cat: 'DDL', icon: '📐', title: 'Create Table with Constraints', code: 'CREATE TABLE STUDENT (\n  RollNo INT PRIMARY KEY,\n  Name VARCHAR(30) NOT NULL,\n  Marks INT DEFAULT 0,\n  DOJ DATE\n);' },
    { cat: 'DDL', icon: '🔧', title: 'Alter Table (Add / Modify / Drop Column)', code: 'ALTER TABLE EMP ADD Email VARCHAR(30);\nALTER TABLE EMP MODIFY Name VARCHAR(40);\nALTER TABLE EMP DROP COLUMN Email;' },
    { cat: 'DML', icon: '📥', title: 'Insert Full Row / Partial Columns', code: "INSERT INTO EMP VALUES (107, 'Gita', 'D2', 45000, 'Tenali');\nINSERT INTO EMP(Eno, Name) VALUES (108, 'Hari');" },
    { cat: 'DML', icon: '✏️', title: 'Update Rows (Arithmetic + Condition)', code: "UPDATE EMP SET Salary = Salary + 5000 WHERE Dept = 'D1';" },
    { cat: 'DML', icon: '🗑️', title: 'Delete Specific Rows', code: "DELETE FROM EMP WHERE City = 'Guntur';" },
    { cat: 'DQL', icon: '🎯', title: 'Basic Select + Distinct + Alias', code: 'SELECT DISTINCT Dept FROM EMP;\nSELECT Iname, Price * Qty AS TotalValue FROM ITEM;' },
    { cat: 'DQL', icon: '🔍', title: 'Range (BETWEEN) & List (IN)', code: "SELECT Name, Salary FROM EMP WHERE Salary BETWEEN 40000 AND 60000;\nSELECT Name FROM EMP WHERE City IN ('Hyd', 'Guntur');" },
    { cat: 'DQL', icon: '✨', title: 'Pattern Matching (LIKE) & NULL Check', code: "SELECT Name FROM EMP WHERE Name LIKE '_a%';\nSELECT Name FROM EMP WHERE Salary IS NULL;" },
    { cat: 'AGG', icon: '🧺', title: 'Group By + Having (Bucket Filter)', code: 'SELECT Dept, SUM(Salary)\nFROM EMP\nGROUP BY Dept\nHAVING COUNT(*) > 1;' },
    { cat: 'JOIN', icon: '🔗', title: 'Equi-Join (Two Tables in WHERE)', code: 'SELECT Name, Head\nFROM EMP, DEPT\nWHERE EMP.Dept = DEPT.Dept;' },
    { cat: 'JOIN', icon: '🤝', title: 'Natural Join (Auto-merges common column)', code: 'SELECT Name, Head\nFROM EMP NATURAL JOIN DEPT;' },
    { cat: 'DQL', icon: '🔢', title: 'Multi-Column Sorting (ORDER BY)', code: 'SELECT Name, Dept, Salary\nFROM EMP\nORDER BY Dept ASC, Salary DESC;' }
  ];

  /* Word-Tile Tap-to-Assemble Command Builders (10 challenges) */
  const BLOCK_BUILDERS = [
    {
      title: 'Display unique departments from EMP',
      tag: 'DISTINCT · 1M PYQ',
      tiles: ['SELECT', 'DISTINCT', 'Dept', 'FROM', 'EMP', ';'],
      answer: 'SELECT DISTINCT Dept FROM EMP;'
    },
    {
      title: 'Display names of employees whose Salary is missing (NULL)',
      tag: 'IS NULL · PYQ Trap',
      tiles: ['SELECT', 'Name', 'FROM', 'EMP', 'WHERE', 'Salary', 'IS NULL', ';'],
      answer: 'SELECT Name FROM EMP WHERE Salary IS NULL;'
    },
    {
      title: 'Display Dept and count of employees per Dept, only for Depts with > 1 employee',
      tag: 'GROUP BY + HAVING · 2M PYQ',
      tiles: ['SELECT', 'Dept,', 'COUNT(*)', 'FROM', 'EMP', 'GROUP BY', 'Dept', 'HAVING', 'COUNT(*) > 1', ';'],
      answer: 'SELECT Dept, COUNT(*) FROM EMP GROUP BY Dept HAVING COUNT(*) > 1;'
    },
    {
      title: 'Increase Price of all ITEMs by 10% where Qty < 100',
      tag: 'UPDATE · Case Study',
      tiles: ['UPDATE', 'ITEM', 'SET', 'Price = Price * 1.1', 'WHERE', 'Qty < 100', ';'],
      answer: 'UPDATE ITEM SET Price = Price * 1.1 WHERE Qty < 100;'
    },
    {
      title: 'Add column Phone of type VARCHAR(15) to EMP',
      tag: 'ALTER TABLE · 1M PYQ',
      tiles: ['ALTER TABLE', 'EMP', 'ADD', 'Phone', 'VARCHAR(15)', ';'],
      answer: 'ALTER TABLE EMP ADD Phone VARCHAR(15);'
    },
    {
      title: 'Show Name and Dept Head using Equi-Join',
      tag: 'EQUI-JOIN · 2M PYQ',
      tiles: ['SELECT', 'Name,', 'Head', 'FROM', 'EMP, DEPT', 'WHERE', 'EMP.Dept = DEPT.Dept', ';'],
      answer: 'SELECT Name, Head FROM EMP, DEPT WHERE EMP.Dept = DEPT.Dept;'
    },
    {
      title: 'Display Teachers whose Name starts with "S", highest Salary first',
      tag: 'LIKE + ORDER BY · PYQ',
      tiles: ['SELECT', '*', 'FROM', 'TEACHER', 'WHERE', "TName LIKE 'S%'", 'ORDER BY', 'Salary DESC', ';'],
      answer: "SELECT * FROM TEACHER WHERE TName LIKE 'S%' ORDER BY Salary DESC;"
    },
    {
      title: 'Remove garments whose Price is between 700 and 900',
      tag: 'DELETE + BETWEEN · DML',
      tiles: ['DELETE FROM', 'GARMENT', 'WHERE', 'PRICE', 'BETWEEN 700 AND 900', ';'],
      answer: 'DELETE FROM GARMENT WHERE PRICE BETWEEN 700 AND 900;'
    },
    {
      title: 'Insert a new Fabric F05 of type Denim',
      tag: 'INSERT INTO · DML',
      tiles: ['INSERT INTO', 'FABRIC', 'VALUES', "('F05', 'Denim')", ';'],
      answer: "INSERT INTO FABRIC VALUES ('F05', 'Denim');"
    },
    {
      title: 'Show TName and Place using Natural Join on TEACHER & POST',
      tag: 'NATURAL JOIN · CBSE SQP',
      tiles: ['SELECT', 'TName,', 'Place', 'FROM', 'TEACHER', 'NATURAL JOIN', 'POST', ';'],
      answer: 'SELECT TName, Place FROM TEACHER NATURAL JOIN POST;'
    }
  ];

  /* Guided Skeleton Fill-in Lab (15 challenges) */
  const SKELETON_LAB = [
    { prompt: 'Display Name & Salary of Hyd employees', tmpl: 'SELECT {} FROM {} WHERE {};', ans: ['Name,Salary', 'EMP', "City='Hyd'"], why: 'Select specific columns, filter text with single quotes.' },
    { prompt: 'Add 107, Gita, D2, 45000, Tenali to EMP', tmpl: 'INSERT INTO {} VALUES({});', ans: ['EMP', "107,'Gita','D2',45000,'Tenali'"], why: 'INSERT INTO table VALUES(v1, v2, ...); — numbers without quotes, strings in quotes.' },
    { prompt: 'Increase salary of D1 employees by 5000', tmpl: 'UPDATE {} SET {} WHERE {};', ans: ['EMP', 'Salary=Salary+5000', "Dept='D1'"], why: 'UPDATE modifies existing rows. Never forget WHERE!' },
    { prompt: 'Remove employees from Guntur', tmpl: 'DELETE FROM {} WHERE {};', ans: ['EMP', "City='Guntur'"], why: 'DELETE FROM removes rows matching the condition.' },
    { prompt: 'Dept-wise total salary, only depts having more than 1 employee', tmpl: 'SELECT {}, {}({}) FROM {} GROUP BY {} HAVING {};', ans: ['Dept', 'SUM', 'Salary', 'EMP', 'Dept', 'COUNT(*)>1|COUNT(Eno)>1|COUNT(Dept)>1'], why: 'HAVING filters groups after GROUP BY using aggregates.' },
    { prompt: 'Create table LEAVE: Eno (primary key), Reason (max 30 chars)', tmpl: 'CREATE TABLE {} ({} INT PRIMARY KEY, {} VARCHAR(30));', ans: ['LEAVE', 'Eno', 'Reason'], why: 'CREATE TABLE defines column names, types, and constraints.' },
    { prompt: 'Add column Email (max 30 chars) to EMP', tmpl: 'ALTER TABLE {} ADD {} {};', ans: ['EMP', 'Email', 'VARCHAR(30)'], why: 'Adding a new column is a structural change → ALTER TABLE ... ADD.' },
    { prompt: 'Change Size of column Name in EMP to VARCHAR(50)', tmpl: 'ALTER TABLE {} MODIFY {} {};', ans: ['EMP', 'Name', 'VARCHAR(50)'], why: 'MODIFY changes datatype or size of an existing column.' },
    { prompt: 'Drop column City from EMP', tmpl: 'ALTER TABLE {} DROP {} {};', ans: ['EMP', 'COLUMN', 'City'], why: 'ALTER TABLE table DROP COLUMN col; removes a column permanently.' },
    { prompt: 'Show Name with their Dept Head (Equi-Join)', tmpl: 'SELECT {} FROM {}, {} WHERE {};', ans: ['Name,Head', 'EMP', 'DEPT', 'EMP.Dept=DEPT.Dept|DEPT.Dept=EMP.Dept'], why: 'Without EMP.Dept=DEPT.Dept you get a Cartesian product!' },
    { prompt: 'All employees, highest salary first', tmpl: 'SELECT * FROM {} ORDER BY {} {};', ans: ['EMP', 'Salary', 'DESC'], why: 'ORDER BY ... DESC sorts largest to smallest.' },
    { prompt: 'Display employees whose Salary is NOT entered (NULL)', tmpl: 'SELECT {} FROM {} WHERE {} {};', ans: ['Name|*', 'EMP', 'Salary', 'IS NULL'], why: 'Never write = NULL! Always use IS NULL.' },
    { prompt: 'Teachers whose Age is between 32 and 40 (inclusive)', tmpl: 'SELECT TName FROM {} WHERE Age {} 32 {} 40;', ans: ['TEACHER', 'BETWEEN', 'AND'], why: 'BETWEEN low AND high includes both endpoints.' },
    { prompt: 'Garments whose Size is either M or L using IN', tmpl: 'SELECT GNAME FROM {} WHERE SIZE {} {};', ans: ['GARMENT', 'IN', "('M','L')|('L','M')"], why: 'IN (...) checks membership in a list cleanly.' },
    { prompt: 'Teachers whose name has "h" as the 2nd letter', tmpl: 'SELECT TName FROM {} WHERE TName {} {};', ans: ['TEACHER', 'LIKE', "'_h%'"], why: '_ matches exactly 1 character, % matches any remaining characters.' }
  ];

  /* Full Command Writing Arena — Evaluated LIVE by MiniSQL! (14 CBSE-pattern challenges) */
  const WRITE_ARENA = [
    {
      id: 'W1',
      tag: 'EMP · Basic + ORDER BY',
      xp: 15,
      tables: ['EMP'],
      prompt: 'Display Name and Salary of all employees who live in "Hyd", sorted by Salary in descending order.',
      expectedSQL: "SELECT Name, Salary FROM EMP WHERE City = 'Hyd' ORDER BY Salary DESC;",
      checkOrder: true,
      hint: "SELECT Name, Salary FROM EMP WHERE City='Hyd' ORDER BY Salary DESC;"
    },
    {
      id: 'W2',
      tag: 'EMP · NULL Trap (PYQ)',
      xp: 15,
      tables: ['EMP'],
      prompt: 'Display Name and City of employees whose Salary is NULL (not provided).',
      expectedSQL: 'SELECT Name, City FROM EMP WHERE Salary IS NULL;',
      checkOrder: false,
      hint: 'Use IS NULL (never = NULL): SELECT Name, City FROM EMP WHERE Salary IS NULL;'
    },
    {
      id: 'W3',
      tag: 'EMP · GROUP BY + HAVING (PYQ)',
      xp: 20,
      tables: ['EMP'],
      prompt: 'Display Dept and average Salary of each department, only for departments having more than 1 employee.',
      expectedSQL: 'SELECT Dept, AVG(Salary) FROM EMP GROUP BY Dept HAVING COUNT(*) > 1;',
      checkOrder: false,
      hint: 'SELECT Dept, AVG(Salary) FROM EMP GROUP BY Dept HAVING COUNT(*) > 1;'
    },
    {
      id: 'W4',
      tag: 'EMP & DEPT · Equi-Join (PYQ)',
      xp: 20,
      tables: ['EMP', 'DEPT'],
      prompt: 'Display employee Name, Dept, and Head for all employees working in City "Tenali".',
      expectedSQL: "SELECT Name, EMP.Dept, Head FROM EMP, DEPT WHERE EMP.Dept = DEPT.Dept AND City = 'Tenali';",
      checkOrder: false,
      hint: "Join on EMP.Dept = DEPT.Dept AND City = 'Tenali' (qualify EMP.Dept if selecting Dept!)."
    },
    {
      id: 'W5',
      tag: 'TEACHER · Date + Gender (CBSE PYQ)',
      xp: 20,
      tables: ['TEACHER'],
      prompt: 'Display TName and Salary of all Female ("F") teachers in the "History" department.',
      expectedSQL: "SELECT TName, Salary FROM TEACHER WHERE Gender = 'F' AND Dept = 'History';",
      checkOrder: false,
      hint: "SELECT TName, Salary FROM TEACHER WHERE Gender = 'F' AND Dept = 'History';"
    },
    {
      id: 'W6',
      tag: 'TEACHER · LIKE + ORDER BY (CBSE PYQ)',
      xp: 15,
      tables: ['TEACHER'],
      prompt: 'List TName and Date_of_Join of teachers whose name starts with "S", ordered by Date_of_Join ascending.',
      expectedSQL: "SELECT TName, Date_of_Join FROM TEACHER WHERE TName LIKE 'S%' ORDER BY Date_of_Join;",
      checkOrder: true,
      hint: "SELECT TName, Date_of_Join FROM TEACHER WHERE TName LIKE 'S%' ORDER BY Date_of_Join ASC;"
    },
    {
      id: 'W7',
      tag: 'TEACHER · GROUP BY Gender (CBSE PYQ)',
      xp: 20,
      tables: ['TEACHER'],
      prompt: 'Display Gender and maximum Salary for each Gender from TEACHER.',
      expectedSQL: 'SELECT Gender, MAX(Salary) FROM TEACHER GROUP BY Gender;',
      checkOrder: false,
      hint: 'SELECT Gender, MAX(Salary) FROM TEACHER GROUP BY Gender;'
    },
    {
      id: 'W8',
      tag: 'TEACHER & POST · Natural Join (CBSE SQP)',
      xp: 20,
      tables: ['TEACHER', 'POST'],
      prompt: 'Display TName, Dept, and Place of posting for teachers earning Salary >= 30000.',
      expectedSQL: 'SELECT TName, Dept, Place FROM TEACHER NATURAL JOIN POST WHERE Salary >= 30000;',
      checkOrder: false,
      hint: 'SELECT TName, Dept, Place FROM TEACHER NATURAL JOIN POST WHERE Salary >= 30000;'
    },
    {
      id: 'W9',
      tag: 'GARMENT · BETWEEN + ORDER BY (CBSE PYQ)',
      xp: 15,
      tables: ['GARMENT'],
      prompt: 'Display GNAME and PRICE of garments whose PRICE is between 1000 and 1600 (inclusive), sorted from highest to lowest PRICE.',
      expectedSQL: 'SELECT GNAME, PRICE FROM GARMENT WHERE PRICE BETWEEN 1000 AND 1600 ORDER BY PRICE DESC;',
      checkOrder: true,
      hint: 'SELECT GNAME, PRICE FROM GARMENT WHERE PRICE BETWEEN 1000 AND 1600 ORDER BY PRICE DESC;'
    },
    {
      id: 'W10',
      tag: 'GARMENT & FABRIC · Join + LIKE (CBSE PYQ)',
      xp: 20,
      tables: ['GARMENT', 'FABRIC'],
      prompt: 'Display GNAME, PRICE, and fabric TYPE for garments whose GNAME ends with "Shirt".',
      expectedSQL: "SELECT GNAME, PRICE, TYPE FROM GARMENT, FABRIC WHERE GARMENT.FCODE = FABRIC.FCODE AND GNAME LIKE '%Shirt';",
      checkOrder: false,
      hint: "SELECT GNAME, PRICE, TYPE FROM GARMENT, FABRIC WHERE GARMENT.FCODE = FABRIC.FCODE AND GNAME LIKE '%Shirt';"
    },
    {
      id: 'W11',
      tag: 'ITEM · Arithmetic Expression (CBSE SQP)',
      xp: 15,
      tables: ['ITEM'],
      prompt: 'Display Iname and total stock value (Price * Qty) for items with Price > 20.',
      expectedSQL: 'SELECT Iname, Price * Qty FROM ITEM WHERE Price > 20;',
      checkOrder: false,
      hint: 'SELECT Iname, Price * Qty AS Total FROM ITEM WHERE Price > 20;'
    },
    {
      id: 'W12',
      tag: 'DML · UPDATE Discount (Case Study)',
      xp: 20,
      tables: ['ITEM'],
      mode: 'MUTATE',
      prompt: 'Write a command to increase Price by 5 for all items whose Qty is greater than 100.',
      expectedSQL: 'UPDATE ITEM SET Price = Price + 5 WHERE Qty > 100;',
      hint: 'UPDATE ITEM SET Price = Price + 5 WHERE Qty > 100;'
    },
    {
      id: 'W13',
      tag: 'DDL · ALTER TABLE (1M PYQ)',
      xp: 20,
      tables: ['ITEM'],
      mode: 'ALTER',
      prompt: 'Write a command to add a new column Category of type VARCHAR(20) to table ITEM.',
      expectedSQL: 'ALTER TABLE ITEM ADD Category VARCHAR(20);',
      hint: 'ALTER TABLE ITEM ADD Category VARCHAR(20);'
    },
    {
      id: 'W14',
      tag: 'DDL · CREATE TABLE (2M PYQ)',
      xp: 25,
      tables: [],
      mode: 'CREATE',
      prompt: 'Write a SQL command to create table COURSE with Cid (INT, Primary Key), Cname (VARCHAR(25), NOT NULL), and Fees (INT).',
      expectedSQL: 'CREATE TABLE COURSE (Cid INT PRIMARY KEY, Cname VARCHAR(25) NOT NULL, Fees INT);',
      hint: 'CREATE TABLE COURSE (Cid INT PRIMARY KEY, Cname VARCHAR(25) NOT NULL, Fees INT);'
    },
    {
      id: 'W15',
      tag: 'TRAIN & BOOKING · Join + Group By (CBSE Case Study)',
      xp: 20,
      tables: ['TRAIN', 'BOOKING'],
      prompt: 'Display TName and total Seats booked for each train using TRAIN and BOOKING.',
      expectedSQL: 'SELECT TName, SUM(Seats) FROM TRAIN, BOOKING WHERE TRAIN.TNo = BOOKING.TNo GROUP BY TName;',
      checkOrder: false,
      hint: 'SELECT TName, SUM(Seats) FROM TRAIN, BOOKING WHERE TRAIN.TNo = BOOKING.TNo GROUP BY TName;'
    }
  ];

  /* Guess the Output Lab (15 tricky CBSE traps) */
  const OUTPUT_LAB = [
    {
      table: 'EMP',
      sql: 'SELECT COUNT(Salary), COUNT(*) FROM EMP;',
      opts: ['6, 6', '5, 6', '5, 5', '6, 5'],
      ans: 1,
      why: 'COUNT(Salary) skips Farid\'s NULL → 5. COUNT(*) counts all rows → 6.'
    },
    {
      table: 'EMP',
      sql: 'SELECT Dept, AVG(Salary) FROM EMP GROUP BY Dept;',
      opts: ['D1 37500 | D2 51500 | D3 62000', 'D1 25000 | D2 51500 | D3 62000', 'D1 37500 | D2 103000 | D3 62000', 'D1 40000 | D2 51500 | D3 62000'],
      ans: 0,
      why: 'In D1, salaries are 40000, 35000, NULL. AVG skips NULL → (40000+35000)/2 = 37500 (not divided by 3!).'
    },
    {
      table: 'EMP',
      sql: "SELECT Name FROM EMP\nWHERE City='Hyd' OR Salary>60000\nORDER BY Name DESC;",
      opts: ['Dev, Chitra, Anil', 'Anil, Chitra, Dev', 'Dev, Anil', 'Chitra, Anil'],
      ans: 0,
      why: 'Hyd → Anil, Chitra; Salary>60000 → Dev. ORDER BY Name DESC reverses alphabetically: Dev, Chitra, Anil.'
    },
    {
      table: 'EMP',
      sql: 'SELECT Dept, MAX(Salary) FROM EMP\nGROUP BY Dept HAVING COUNT(*)>1;',
      opts: ['D1 40000 | D2 55000', 'D1 40000 | D2 55000 | D3 62000', 'D1 35000 | D2 48000', 'D2 55000'],
      ans: 0,
      why: 'D1 has 3 rows, D2 has 2 rows, D3 has 1 row (dropped by HAVING). MAX ignores NULL.'
    },
    {
      table: 'EMP + DEPT',
      sql: "SELECT Name, Head FROM EMP, DEPT\nWHERE EMP.Dept=DEPT.Dept AND City='Tenali';",
      opts: ['Bina Sita | Esha Sita', 'Bina Rao | Esha Rao', 'Bina Sita | Esha Sita | Dev Ravi', 'Error: ambiguous'],
      ans: 0,
      why: 'Tenali → Bina, Esha, both in Dept D2 whose Head is Sita.'
    },
    {
      table: 'EMP',
      sql: "SELECT Name FROM EMP WHERE Name LIKE '%a';",
      opts: ['Bina, Chitra, Esha', 'Anil, Dev, Farid', 'Bina, Esha', 'Chitra, Esha'],
      ans: 0,
      why: '% before "a" means the name ENDS with "a": Bina, Chitra, Esha.'
    },
    {
      table: 'EMP',
      sql: 'SELECT Name FROM EMP WHERE Salary = NULL;',
      opts: ['Farid', 'Empty set', 'NULL', 'Error'],
      ans: 1,
      why: '= NULL is always UNKNOWN in SQL → returns Empty set! Use IS NULL to get Farid.'
    },
    {
      table: 'EMP',
      sql: 'SELECT COUNT(DISTINCT Dept), COUNT(DISTINCT City) FROM EMP;',
      opts: ['3, 3', '6, 6', '3, 6', '2, 3'],
      ans: 0,
      why: 'Unique Depts: D1, D2, D3 (3). Unique Cities: Hyd, Tenali, Guntur (3).'
    },
    {
      table: 'TEACHER',
      sql: 'SELECT SUM(Salary) FROM TEACHER WHERE Dept="Computer";',
      opts: ['33000', '12000', '21000', 'NULL'],
      ans: 0,
      why: 'Computer teachers: Jugal (12000) + Shivam (21000) = 33000.'
    },
    {
      table: 'TEACHER',
      sql: 'SELECT MIN(Date_of_Join), MAX(TName) FROM TEACHER;',
      opts: ['2007-09-05, Shyam', '2008-03-24, Shivam', '2007-09-05, Shivam', '2018-07-31, Jugal'],
      ans: 0,
      why: 'Earliest date is 2007-09-05 (Rakesh). Alphabetically last TName is "Shyam" (Shy > Shi > Sa > Ra > Ju).'
    },
    {
      table: 'TEACHER',
      sql: 'SELECT Dept, COUNT(*) FROM TEACHER GROUP BY Dept HAVING MIN(Age) < 33;',
      opts: ['History 3 | Maths 3', 'Computer 2 | History 3 | Maths 3', 'History 3', 'Maths 3'],
      ans: 0,
      why: 'MIN(Age): Computer=34 (excluded), History=31 (<33 ✔), Maths=32 (<33 ✔).'
    },
    {
      table: 'GARMENT',
      sql: "SELECT COUNT(DISTINCT SIZE) FROM GARMENT WHERE PRICE > 1000;",
      opts: ['2', '3', '5', '4'],
      ans: 1,
      why: 'PRICE > 1000 gives Sizes: L, XL, M, L, XL → Distinct sizes = L, XL, M = 3.'
    },
    {
      table: 'GARMENT + FABRIC',
      sql: 'SELECT * FROM GARMENT NATURAL JOIN FABRIC;',
      opts: ['Degree 6, Cardinality 7', 'Degree 7, Cardinality 7', 'Degree 6, Cardinality 28', 'Degree 7, Cardinality 28'],
      ans: 0,
      why: 'GARMENT has 5 cols, FABRIC has 2 cols. NATURAL JOIN merges common FCODE → Degree = 5+2-1 = 6. All 7 garments match a fabric → Cardinality = 7.'
    },
    {
      table: 'TEACHER',
      sql: "SELECT TName FROM TEACHER WHERE TName LIKE 'S______';",
      opts: ['Sandeep, Sharmila', 'Sandeep', 'Sangeeta, Sharmila', 'Shivam, Shyam'],
      ans: 1,
      why: 'S followed by 6 underscores = exact 7-letter name starting with S → Sandeep (7 letters). Sharmila & Sangeeta have 8!'
    },
    {
      table: 'ITEM',
      sql: 'SELECT MAX(Price) - MIN(Price) FROM ITEM;',
      opts: ['447', '450', '445', '3'],
      ans: 0,
      why: 'MAX(Price) = 450 (Bag), MIN(Price) = 3 (Eraser). 450 − 3 = 447!'
    },
    {
      table: 'TRAIN + BOOKING',
      sql: 'SELECT PName, TName FROM TRAIN NATURAL JOIN BOOKING WHERE Seats >= 3;',
      opts: ['Diya Rajdhani Exp | Meera Karnataka Exp', 'Aarav Shatabdi Exp | Diya Rajdhani Exp', 'Diya Rajdhani Exp | Kabir Shatabdi Exp', 'Meera Karnataka Exp'],
      ans: 0,
      why: 'Seats >= 3 → Diya (4, Train 12951 Rajdhani Exp) and Meera (3, Train 12627 Karnataka Exp).'
    }
  ];

  /* CBSE PYQ & Sample Paper Exam Vault (20 questions across 1M, Assertion-Reason, 2M/3M Output, 4M Case Study) */
  const CBSE_VAULT = [
    /* 1-Mark Concept & Assertion-Reason (CBSE SQP / PYQ style) */
    {
      marks: 1, cat: 'CBSE PYQ · 1M MCQ',
      q: 'Which of the following is a DDL command in MySQL?',
      opts: ['UPDATE', 'ALTER', 'INSERT', 'DELETE'],
      ans: 1,
      why: 'DDL defines structure: CREATE, ALTER, DROP. UPDATE, INSERT, DELETE are DML.'
    },
    {
      marks: 1, cat: 'CBSE PYQ · 1M MCQ',
      q: 'Which SQL aggregate function counts ALL rows in a table, including rows containing NULL?',
      opts: ['COUNT(column)', 'SUM(column)', 'COUNT(*)', 'AVG(column)'],
      ans: 2,
      why: 'COUNT(*) counts tuples regardless of NULLs; COUNT(col) skips NULLs.'
    },
    {
      marks: 1, cat: 'CBSE SQP · 1M MCQ',
      q: 'A relation has 45 tuples and 5 attributes. What are its Degree and Cardinality respectively?',
      opts: ['45, 5', '5, 45', '50, 225', '5, 9'],
      ans: 1,
      why: 'Degree = attributes (columns) = 5. Cardinality = tuples (rows) = 45. Watch the order!'
    },
    {
      marks: 1, cat: 'CBSE PYQ · 1M MCQ',
      q: 'Table A has 4 rows & 3 columns; Table B has 5 rows & 4 columns. Degree & Cardinality of their Cartesian Product (A × B):',
      opts: ['Degree 7, Cardinality 20', 'Degree 12, Cardinality 9', 'Degree 7, Cardinality 9', 'Degree 12, Cardinality 20'],
      ans: 0,
      why: 'Cartesian product: Degree = 3 + 4 = 7, Cardinality = 4 × 5 = 20.'
    },
    {
      marks: 1, cat: 'CBSE SQP · 1M MCQ',
      q: 'If a table has 3 Candidate Keys and 1 is chosen as the Primary Key, how many Alternate Keys exist?',
      opts: ['1', '2', '3', '0'],
      ans: 1,
      why: 'Alternate Keys = Candidate Keys − Primary Key = 3 − 1 = 2.'
    },
    {
      marks: 1, cat: 'CBSE SQP · Assertion-Reason',
      q: 'Assertion (A): A Primary Key column cannot contain NULL values.\nReason (R): Primary Key uniquely identifies every tuple in a relation.',
      opts: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is NOT the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true'
      ],
      ans: 0,
      why: 'To uniquely identify every row, the Primary Key must be both UNIQUE and NOT NULL.'
    },
    {
      marks: 1, cat: 'CBSE SQP · Assertion-Reason',
      q: 'Assertion (A): SELECT Name FROM EMP WHERE Salary = NULL; returns Farid.\nReason (R): NULL represents an unknown or missing value, not zero.',
      opts: [
        'Both A and R are true and R is the correct explanation of A',
        'Both A and R are true but R is NOT the correct explanation of A',
        'A is true but R is false',
        'A is false but R is true'
      ],
      ans: 3,
      why: 'A is FALSE (using = NULL returns Empty Set; must use IS NULL). R is TRUE.'
    },
    {
      marks: 1, cat: 'CBSE PYQ · 1M MCQ',
      q: 'Which clause is used to remove a column permanently from an existing MySQL table?',
      opts: ['DELETE COLUMN', 'REMOVE COLUMN', 'ALTER TABLE ... DROP', 'DROP TABLE'],
      ans: 2,
      why: 'ALTER TABLE tbl DROP COLUMN col; changes structure (DDL).'
    },
    {
      marks: 1, cat: 'CBSE PYQ · 1M MCQ',
      q: 'Which statement correctly differentiates Equi-Join and Natural Join?',
      opts: [
        'Natural Join eliminates duplicate common columns; Equi-Join retains them',
        'Equi-Join works without any common values; Natural Join does not',
        'Natural Join produces more columns than Equi-Join',
        'Both produce identical columns in SELECT *'
      ],
      ans: 0,
      why: 'NATURAL JOIN merges common columns into one; Equi-Join keeps both table columns in SELECT *.'
    },
    /* 2-Mark & 3-Mark Output Prediction (CBSE PYQ Tables: ITEM, TEACHER, GARMENT) */
    {
      marks: 2, cat: 'CBSE PYQ · 2M Output (ITEM)',
      q: 'SELECT Iname, Price*Qty AS Value\nFROM ITEM WHERE Price > 20;',
      opts: ['Notebook 3200 | Bag 11250 | Marker 1800', 'Notebook 40 | Bag 450 | Marker 30', 'Bag 11250 only', 'Notebook 3200 | Marker 1800'],
      ans: 0,
      why: 'Price>20 → Notebook (40×80=3200), Bag (450×25=11250), Marker (30×60=1800).'
    },
    {
      marks: 3, cat: 'CBSE PYQ · 3M Output (ITEM)',
      q: 'SELECT COUNT(*), SUM(Qty), MAX(Price)\nFROM ITEM WHERE Qty >= 80;',
      opts: ['3, 430, 40', '3, 430, 450', '5, 515, 450', '2, 280, 40'],
      ans: 0,
      why: 'Qty>=80 → Pencil (200), Notebook (80), Eraser (150). Count=3, SUM(Qty)=430, MAX(Price)=40.'
    },
    {
      marks: 3, cat: 'CBSE PYQ · 3M Output (ITEM)',
      q: 'SELECT Iname FROM ITEM\nWHERE Price BETWEEN 5 AND 40\nORDER BY Price;',
      opts: ['Pencil, Marker, Notebook', 'Pencil, Notebook, Marker', 'Eraser, Pencil, Marker, Notebook', 'Notebook, Marker, Pencil'],
      ans: 0,
      why: 'BETWEEN 5 AND 40 includes 5 (Pencil), 30 (Marker), 40 (Notebook). Sorted ascending by Price!'
    },
    {
      marks: 3, cat: 'CBSE PYQ · 3M Output (TEACHER)',
      q: 'SELECT Dept, COUNT(*), AVG(Salary)\nFROM TEACHER\nGROUP BY Dept HAVING COUNT(*) > 2;',
      opts: ['History 3 30000 | Maths 3 27500', 'History 3 30000 | Maths 3 18333.33', 'Computer 2 16500 | History 3 30000 | Maths 3 27500', 'History 3 30000'],
      ans: 0,
      why: 'Computer has 2 (excluded). Maths has 3 rows (30000, 25000, NULL) → AVG skips NULL: (30000+25000)/2 = 27500!'
    },
    {
      marks: 3, cat: 'CBSE PYQ · 3M Output (TEACHER + POST)',
      q: "SELECT TName, Place FROM TEACHER T, POST P\nWHERE T.Dept = P.Dept AND Age > 42;",
      opts: ['Shyam Agra | Shivam Delhi', 'Rakesh Raipur | Shyam Agra | Shivam Delhi', 'Shyam History | Shivam Computer', 'Shivam Delhi'],
      ans: 0,
      why: 'Strictly Age > 42 → Shyam (50, History→Agra) and Shivam (44, Computer→Delhi). Rakesh is 42 (excluded).'
    },
    {
      marks: 2, cat: 'CBSE PYQ · 2M Output (GARMENT)',
      q: "SELECT GNAME FROM GARMENT\nWHERE SIZE IN ('M', 'L') AND PRICE < 1000;",
      opts: ['Baby Top, Tulip Skirt', 'Pencil Skirt, Baby Top, Tulip Skirt', 'Tulip Skirt', 'Baby Top'],
      ans: 0,
      why: 'PRICE < 1000 → Baby Top (L, 750) and Tulip Skirt (M, 850). Both are in (M, L).'
    },
    {
      marks: 2, cat: 'CBSE SQP · 2M Output (ITEM)',
      q: 'DELETE FROM ITEM WHERE Qty < 50;\nSELECT COUNT(*) FROM ITEM;',
      opts: ['4', '5', '3', '1'],
      ans: 0,
      why: 'Only Bag (Qty 25) has Qty < 50, so 1 row deleted: 5 − 1 = 4.'
    },
    /* 4-Mark Case Study Questions (CBSE Pattern: TRAIN + BOOKING & GARMENT + FABRIC) */
    {
      marks: 4, cat: 'CBSE Case Study · 4M (ITEM)',
      q: 'Store manager wants to reduce prices of ALL items by 10%. Which SQL command achieves this?',
      opts: ['UPDATE ITEM SET Price = Price * 0.9;', 'UPDATE ITEM Price = Price * 0.9;', 'ALTER ITEM SET Price = Price * 0.9;', 'SET Price = Price * 0.9 IN ITEM;'],
      ans: 0,
      why: 'Skeleton: UPDATE table SET column = expr; (10% discount = Price * 0.9 or Price - Price * 0.1).'
    },
    {
      marks: 4, cat: 'CBSE Case Study · 4M (TRAIN + BOOKING)',
      q: 'In table TRAIN(TNo, TName, Start, End, Fare) & BOOKING(BNo, TNo, PName, Seats), which column acts as Foreign Key in BOOKING and which query shows PName with TName?',
      opts: [
        'TNo is FK; SELECT PName, TName FROM TRAIN, BOOKING WHERE TRAIN.TNo = BOOKING.TNo;',
        'BNo is FK; SELECT PName, TName FROM TRAIN, BOOKING;',
        'TNo is FK; SELECT PName, TName FROM TRAIN WHERE TNo = BOOKING;',
        'PName is FK; SELECT PName, TName FROM BOOKING NATURAL JOIN TRAIN;'
      ],
      ans: 0,
      why: 'TNo in BOOKING references Primary Key TNo of TRAIN. Join requires TRAIN.TNo = BOOKING.TNo (otherwise Cartesian product!).'
    },
    {
      marks: 4, cat: 'CBSE Case Study · 4M (TRAIN + BOOKING)',
      q: 'Which SQL command displays total seats booked per train (TNo) only where total booked seats >= 3?',
      opts: [
        'SELECT TNo, SUM(Seats) FROM BOOKING GROUP BY TNo HAVING SUM(Seats) >= 3;',
        'SELECT TNo, SUM(Seats) FROM BOOKING WHERE SUM(Seats) >= 3 GROUP BY TNo;',
        'SELECT TNo, COUNT(Seats) FROM BOOKING GROUP BY TNo HAVING Seats >= 3;',
        'SELECT TNo, SUM(Seats) FROM BOOKING HAVING SUM(Seats) >= 3;'
      ],
      ans: 0,
      why: 'Group by TNo, sum Seats, filter group total with HAVING SUM(Seats) >= 3 (never WHERE SUM!).'
    },
    {
      marks: 4, cat: 'CBSE Case Study · 4M (GARMENT + FABRIC)',
      q: 'Display fabric TYPE and average PRICE of garments of each fabric TYPE from GARMENT & FABRIC:',
      opts: [
        'SELECT TYPE, AVG(PRICE) FROM GARMENT NATURAL JOIN FABRIC GROUP BY TYPE;',
        'SELECT TYPE, AVG(PRICE) FROM GARMENT, FABRIC GROUP BY TYPE;',
        'SELECT TYPE, AVG(PRICE) FROM GARMENT WHERE FCODE = FABRIC.FCODE;',
        'SELECT TYPE, SUM(PRICE) FROM GARMENT NATURAL JOIN FABRIC HAVING TYPE;'
      ],
      ans: 0,
      why: 'Must join on common FCODE (NATURAL JOIN or GARMENT.FCODE=FABRIC.FCODE) AND GROUP BY TYPE.'
    }
  ];

  /* Live Query Flow Visualizer Presets (linked to Active Reference Datasets 0..4) */
  const FLOW_PRESETS = [
    {
      ds: 0,
      label: '🎯 EMP: Group + Having (D1/D2)',
      sql: 'SELECT Dept, COUNT(*) AS EmpCount, AVG(Salary) AS AvgSal FROM EMP WHERE Salary IS NOT NULL GROUP BY Dept HAVING COUNT(*) > 1 ORDER BY AvgSal DESC;'
    },
    {
      ds: 0,
      label: '🔗 EMP + DEPT: Equi-Join',
      sql: "SELECT Name, EMP.Dept, Head, City FROM EMP, DEPT WHERE EMP.Dept = DEPT.Dept AND City <> 'Hyd' ORDER BY Name;"
    },
    {
      ds: 0,
      label: '⚠️ EMP: NULL Trap (IS NULL)',
      sql: 'SELECT Name, Dept, Salary FROM EMP WHERE Salary IS NULL;'
    },
    {
      ds: 1,
      label: '🛒 ITEM: Between + Order By',
      sql: 'SELECT Iname, Price, Qty, Price * Qty AS Value FROM ITEM WHERE Price BETWEEN 5 AND 40 ORDER BY Price DESC;'
    },
    {
      ds: 2,
      label: '👩‍🏫 TEACHER: Dept Buckets + Having',
      sql: 'SELECT Dept, COUNT(*) AS Teachers, AVG(Salary) AS AvgSal FROM TEACHER WHERE Age >= 32 GROUP BY Dept HAVING COUNT(*) > 2 ORDER BY AvgSal DESC;'
    },
    {
      ds: 2,
      label: '🤝 TEACHER + POST: Natural Join',
      sql: 'SELECT TName, Dept, Place, Salary FROM TEACHER NATURAL JOIN POST WHERE Salary >= 25000 ORDER BY Salary DESC;'
    },
    {
      ds: 3,
      label: '👗 GARMENT: Size Buckets + Having',
      sql: 'SELECT SIZE, COUNT(*) AS Pieces, MAX(PRICE) AS MaxPrice FROM GARMENT WHERE PRICE >= 800 GROUP BY SIZE HAVING COUNT(*) >= 2 ORDER BY MaxPrice DESC;'
    },
    {
      ds: 3,
      label: '🧵 GARMENT + FABRIC: Avg by Type',
      sql: 'SELECT TYPE, COUNT(*) AS Items, AVG(PRICE) AS AvgPrice FROM GARMENT NATURAL JOIN FABRIC GROUP BY TYPE ORDER BY AvgPrice DESC;'
    },
    {
      ds: 4,
      label: '🚆 TRAIN + BOOKING: Seats per Train',
      sql: 'SELECT TName, SUM(Seats) AS TotalSeats FROM TRAIN, BOOKING WHERE TRAIN.TNo = BOOKING.TNo GROUP BY TName HAVING SUM(Seats) >= 3 ORDER BY TotalSeats DESC;'
    }
  ];

  const data = {
    TABLES,
    CONCEPT_POSTERS,
    FLASHCARDS,
    SKELETONS,
    BLOCK_BUILDERS,
    SKELETON_LAB,
    WRITE_ARENA,
    OUTPUT_LAB,
    CBSE_VAULT,
    FLOW_PRESETS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  root.SQL_DATA = data;
})(typeof window !== 'undefined' ? window : globalThis);
