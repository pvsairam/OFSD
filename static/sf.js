/* Fusion SQL Developer for APEX  -  UI (vanilla JS + Monaco editor from CDN)
 * Backend: apex.server.process('SF', ...) -> PL/SQL package SF_API.
 * When APEX is absent (apex === undefined) a built-in DEMO backend is used so the UI can be previewed locally.
 * MIT licensed. Not affiliated with or endorsed by Oracle.
 */
(function () {
  'use strict';
  var MONACO_VER = '0.52.2';
  var MONACO_BASE = 'https://cdn.jsdelivr.net/npm/monaco-editor@' + MONACO_VER + '/min/vs';
  var DEMO = !(window.apex && apex.server && apex.server.process);
  var LS = window.localStorage;

  /* ------------------------------------------------------------ helpers */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function jget(k, d) { try { var v = LS.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { LS.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function uid() { return 'w' + Math.random().toString(36).slice(2, 9); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function q(s) { return String(s).replace(/'/g, "''"); }
  function toast(msg) { var t = $('#sf-toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 2200); }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function fmtTime(d) { return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }

  var I = { // icons
    menu: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.7-1.5 1.1-1.5 2.2M12 17h.01"/></svg>',
    user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
    caret: '<svg class="sf-caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="currentColor"/></svg>',
    newf: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M12 11v6M9 14h6"/></svg>',
    open: '<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M5 3h11l4 4v13a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    run: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" style="fill:var(--sf-run);stroke:none"/><path d="M10 8l6 4-6 4z" style="fill:#fff;stroke:none"/></svg>',
    script: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5"/><path d="M10 13l4 2.5-4 2.5z" style="fill:var(--sf-run);stroke:var(--sf-run)"/></svg>',
    explain: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>',
    fmt: '<svg viewBox="0 0 24 24"><path d="M3 6h18M9 12h12M9 18h12M3 10l3 2-3 2"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
    aa: '<svg viewBox="0 0 24 24"><path d="M3 18L8 6l5 12M5 14h6M15 18v-6a3 3 0 016 0v6M15 15h6"/></svg>',
    full: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
    find: '<svg viewBox="0 0 24 24"><circle cx="7" cy="14" r="4"/><circle cx="17" cy="14" r="4"/><path d="M11 14h2M7 10V5M17 10V5"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 10-2.3 6M20 5v6h-6"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6" style="fill:currentColor"/><circle cx="12" cy="12" r="1.6" style="fill:currentColor"/><circle cx="19" cy="12" r="1.6" style="fill:currentColor"/></svg>',
    table: '<svg viewBox="0 0 24 24" style="width:18px;height:18px"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 15h18M9 5v14M15 5v14"/></svg>',
    col: '<svg viewBox="0 0 24 24" style="width:16px;height:16px"><rect x="8" y="3" width="8" height="18" rx="1"/></svg>',
    chev: '<svg class="sf-tw" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" style="fill:currentColor;stroke:none"/></svg>',
    err: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',
    info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>'
  };

  /* ------------------------------------------------------------ state */
  var S = {
    conns: [], conn: null, redirectUri: '', user: 'you',
    ws: jget('sf.ws', null), wsActive: null,
    theme: LS.getItem('sf.theme') || 'light', fontSize: +(LS.getItem('sf.font') || 14),
    objType: LS.getItem('sf.objType') || 'TABLES', owner: LS.getItem('sf.owner') || 'FUSION',
    tables: [], colsCache: {}, lastRun: null, result: null, sort: null, filter: '',
    log: [], errors: 0, warns: 0, running: false, pageSize: Math.max(1, Math.min(1000000, +(LS.getItem('sf.rows') || 100))), renderLimit: 3000,
    binds: jget('sf.binds', {})
  };
  if (!S.ws || !S.ws.length) S.ws = [{ id: uid(), name: 'Worksheet', sql: 'select sysdate from dual', dirty: false }];
  S.wsActive = LS.getItem('sf.wsActive') || S.ws[0].id;
  if (!S.ws.some(function (w) { return w.id === S.wsActive; })) S.wsActive = S.ws[0].id;

  /* ------------------------------------------------------------ table index (instant prefix search) */
  var BASE = (function () { var s = document.currentScript; return s && s.src ? s.src.replace(/[^\/]*$/, '') : ''; })();
  var CDN_IDX = 'https://cdn.jsdelivr.net/gh/pvsairam/OFSD@main/static/fusion-tables.json';
  var CDN_COLS = 'https://cdn.jsdelivr.net/gh/pvsairam/FusionER@main/public/data/modules/';
  var IDX = null, MODCOLS = {};
  var IDX_LOADING = true;
  function loadIndex() {
    var urls = [BASE + 'fusion-tables.json', CDN_IDX];
    return urls.reduce(function (p, u) { return p.catch(function () { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }); }, Promise.reject())
      .then(function (d) { IDX = d; }).catch(function () { IDX = null; }).then(function () { IDX_LOADING = false; });
  }
  function lowerBound(a, x) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < x) lo = m + 1; else hi = m; } return lo; }
  /* returns indexes into IDX: prefix matches first (binary search), then "contains" matches */
  function idxSearch(term, type, limit) {
    var out = [], seen = {}, n, i; if (!IDX) return out; n = IDX.n; term = String(term || '').toUpperCase().trim();
    var keep = function (k) { return (!type || IDX.t[k] === type) && (term.slice(-1) === '_' || n[k].slice(-1) !== '_'); };
    if (!term) { for (i = 0; i < n.length && out.length < limit; i++) if (keep(i)) out.push(i); return out; }
    for (i = lowerBound(n, term); i < n.length && n[i].indexOf(term) === 0 && out.length < limit; i++) if (keep(i)) { out.push(i); seen[i] = 1; }
    if (out.length < limit) for (i = 0; i < n.length && out.length < limit; i++) if (!seen[i] && n[i].indexOf(term) > 0 && keep(i)) out.push(i);
    return out;
  }
  function idxFind(name) { if (!IDX) return -1; name = name.toUpperCase(); var i = lowerBound(IDX.n, name); return IDX.n[i] === name ? i : -1; }
  function staticCols(table) { /* columns from the bundled FusionER module files (lazy, CDN) */
    var i = idxFind(table); if (i < 0) return Promise.resolve([]); var mod = IDX.mods[IDX.m[i]];
    if (!MODCOLS[mod]) MODCOLS[mod] = fetch(CDN_COLS + mod + '.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return {}; });
    return MODCOLS[mod].then(function (d) { return (d[table.toUpperCase()] || []).map(function (c) { return { name: c[0], type: c[1], nullable: c[3] ? 'Y' : 'N' }; }); });
  }
  function refTables(text) { /* tables referenced after FROM / JOIN, with aliases */
    var re = /\b(?:from|join)\s+([A-Za-z_][\w$]*(?:\.[A-Za-z_][\w$]*)?)(?:\s+(?:as\s+)?([A-Za-z_][\w$]*))?/gi, m, out = [], stop = /^(where|on|join|inner|left|right|full|cross|group|order|having|union|minus|intersect|connect|start|fetch|using|natural|outer|select)$/i;
    while ((m = re.exec(text))) { var t = m[1].split('.').pop().toUpperCase(); out.push({ table: t, alias: m[2] && !stop.test(m[2]) ? m[2].toUpperCase() : null }); }
    return out;
  }

  function traceText(tr) { if (!tr || !tr.length) return ''; return '\n\nSteps:\n' + tr.map(function (x) { var a = String(x).split('|'); return '  ' + (a[1] === 'OK' ? '✔' : '✖') + ' ' + a[0] + '  (' + a[2] + ' ms)' + (a[3] ? ' - ' + a[3] : ''); }).join('\n'); }

  /* ------------------------------------------------------------ backend */
  function api(action, p, sql) {
    p = p || {}; p.action = action;
    if (DEMO) return demoApi(action, p, sql);
    return new Promise(function (res, rej) {
      var data = { x01: JSON.stringify(p) };
      if (sql != null) data.p_clob_01 = sql;
      apex.server.process('SF', data, { dataType: 'json' }).then(res, function (xhr, st, e) { rej(new Error(e || st || 'Request failed')); });
    });
  }

  /* ---- demo backend (localStorage + fake Fusion data) */
  var DEMO_TABLES = ['AP_INVOICES_ALL', 'AP_INVOICE_LINES_ALL', 'AP_SUPPLIERS', 'FND_LOOKUP_VALUES', 'GL_JE_HEADERS', 'GL_JE_LINES', 'GL_LEDGERS', 'HZ_PARTIES', 'PER_ALL_ASSIGNMENTS_M', 'PER_ALL_PEOPLE_F', 'PER_PERSON_NAMES_F', 'PO_HEADERS_ALL', 'PO_LINES_ALL', 'RA_CUSTOMER_TRX_ALL', 'XLA_AE_HEADERS'];
  var DEMO_COLS = { AP_INVOICES_ALL: [['INVOICE_ID', 'NUMBER'], ['INVOICE_NUM', 'VARCHAR2'], ['INVOICE_AMOUNT', 'NUMBER'], ['VENDOR_ID', 'NUMBER'], ['INVOICE_DATE', 'DATE'], ['INVOICE_CURRENCY_CODE', 'VARCHAR2']], GL_JE_HEADERS: [['JE_HEADER_ID', 'NUMBER'], ['NAME', 'VARCHAR2'], ['LEDGER_ID', 'NUMBER'], ['STATUS', 'VARCHAR2'], ['PERIOD_NAME', 'VARCHAR2']] };
  var DEMO_TRACE = ['run-sql|OK|650|'];
  function csvOf(cols, rows) { var f = function (v) { v = v == null ? '' : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [cols.map(f).join(',')].concat(rows.map(function (r) { return r.map(f).join(','); })).join('\n'); }
  function demoApi(action, p, sql) {
    return sleep(150 + Math.random() * 250).then(function () {
      var conns = jget('sf.demo.conns', []);
      if (action === 'conn_list') return { ok: true, redirectUri: 'https://example.com/ords/r/ws/fusion-sql/oauth-callback', user: 'demo.user', connections: conns };
      if (action === 'conn_save') { var c = p.conn ? conns.filter(function (x) { return x.id === p.conn; })[0] : null; if (!c) { c = { id: Date.now() }; conns.push(c); } ['name', 'podUrl', 'authType', 'username', 'folderPath', 'sessionSetup', 'clientId', 'authzUrl', 'tokenUrl', 'scope'].forEach(function (k) { if (k in p) c[k] = p[k]; }); c.signedIn = c.authType === 'OAUTH'; c.hasPassword = !!p.password; jset('sf.demo.conns', conns); return { ok: true, id: c.id }; }
      if (action === 'conn_delete') { jset('sf.demo.conns', conns.filter(function (x) { return x.id !== p.conn; })); return { ok: true }; }
      if (action === 'sso_save') { var sc = conns.filter(function (x) { return x.id === p.conn; })[0]; if (sc) { sc.signedIn = true; sc.expiresIn = p.expiresIn || 3000; sc.username = p.principal || 'demo.user'; jset('sf.demo.conns', conns); } return { ok: true }; }
      if (action === 'oauth_url') return { ok: true, url: '#demo-oauth' };
      if (action === 'oauth_finish') return { ok: true, username: 'demo.user' };
      if (action === 'helper_install') return { ok: true, path: '/~demo/FusionSQL/FusionSQL_Report.xdo' };
      if (action === 'hist_add') { var h = jget('sf.demo.hist', []); h.unshift({ id: Date.now(), conn: p.connName, sql: sql, rows: p.rows, ms: p.ms, status: p.status, error: p.error, at: new Date().toISOString() }); jset('sf.demo.hist', h.slice(0, 200)); return { ok: true }; }
      if (action === 'hist_list') return { ok: true, items: jget('sf.demo.hist', []) };
      if (action === 'hist_clear') { jset('sf.demo.hist', []); return { ok: true }; }
      if (action === 'script_list') return { ok: true, items: jget('sf.demo.scr', []).map(function (x) { return { id: x.id, name: x.name, updated: x.updated }; }) };
      if (action === 'script_get') { var sc = jget('sf.demo.scr', []).filter(function (x) { return x.id === p.conn; })[0]; return sc ? { ok: true, body: sc.body } : { ok: false, error: 'That script was not found.' }; }
      if (action === 'script_save') { var all = jget('sf.demo.scr', []), ex = all.filter(function (x) { return x.id === p.conn; })[0]; if (ex) { ex.name = p.name; ex.body = sql; ex.updated = new Date().toISOString().slice(0, 19); } else { ex = { id: Date.now(), name: p.name, body: sql, updated: new Date().toISOString().slice(0, 19) }; all.push(ex); } jset('sf.demo.scr', all); return { ok: true, id: ex.id }; }
      if (action === 'script_delete') { jset('sf.demo.scr', jget('sf.demo.scr', []).filter(function (x) { return x.id !== p.conn; })); return { ok: true }; }
      if (action === 'snip_list') return { ok: true, items: jget('sf.demo.snip', []) };
      if (action === 'snip_save') { var s = jget('sf.demo.snip', []); s.push({ id: Date.now(), title: p.title, body: sql }); jset('sf.demo.snip', s); return { ok: true }; }
      if (action === 'snip_delete') { jset('sf.demo.snip', jget('sf.demo.snip', []).filter(function (x) { return x.id !== p.conn; })); return { ok: true }; }
      if (action === 'run') {
        var t = String(sql).trim().replace(/;+\s*$/, ''), m;
        var rc = conns.filter(function (x) { return x.id === p.conn; })[0]; if (rc && rc.authType === 'SSO' && !rc.signedIn) return { ok: false, code: 'sso-required', error: 'Your Fusion sign-in is missing or has expired. Sign in again.' };
        if (/\berror\b/i.test(t)) return { ok: false, error: 'ORA-00942: table or view does not exist (demo error)' };
        if (/all_tables|all_views/i.test(t)) { var like = (t.match(/like upper\('%(.*?)%'\)/i) || [])[1] || ''; var all = DEMO_TABLES.filter(function (n) { return n.indexOf(like.toUpperCase()) > -1; }); return { ok: true, ms: 41, csv: csvOf(['TABLE_NAME'], all.slice(p.from, p.to + 1).map(function (n) { return [n]; })) }; }
        if (/all_tab_columns/i.test(t)) { var tn = (t.match(/table_name\s*=\s*'(\w+)'/i) || [])[1]; var cs = DEMO_COLS[tn] || [['ID', 'NUMBER'], ['NAME', 'VARCHAR2'], ['CREATION_DATE', 'DATE']]; return { ok: true, ms: 33, csv: csvOf(['COLUMN_NAME', 'DATA_TYPE'], cs.map(function (c) { return [c[0], c[1]]; })) }; }
        if (/from\s+dual/i.test(t)) return { ok: true, trace: DEMO_TRACE, ms: 12, csv: csvOf(['SYSDATE'], [[new Date().toISOString().slice(0, 19).replace('T', ' ')]]) }; // single row
        var tbl = ((t.match(/from\s+(\w+)/i) || [])[1] || 'T').toUpperCase(); var cols = (DEMO_COLS[tbl] || [['ID', 'NUMBER'], ['NAME', 'VARCHAR2'], ['AMOUNT', 'NUMBER'], ['CREATION_DATE', 'DATE'], ['COMMENTS', 'VARCHAR2']]).map(function (c) { return c[0]; });
        var N = 1800, rows = []; for (var i = p.from; i < Math.min(p.to + 1, N); i++) rows.push(cols.map(function (c, j) { return /ID$/.test(c) ? 300000000000000 + i * 17 : /DATE/.test(c) ? '2026-0' + (1 + i % 9) + '-' + (10 + i % 18) : /AMOUNT/.test(c) ? (Math.round(i * 137.31) / 100).toFixed(2) : (j % 4 === 3 && i % 5 === 0) ? '' : c.slice(0, 4) + '_' + i; }));
        return { ok: true, trace: DEMO_TRACE, ms: 120 + rows.length, csv: csvOf(cols, rows) };
      }
      return { ok: false, error: 'demo: unsupported ' + action };
    });
  }

  /* ------------------------------------------------------------ CSV + SQL utils */
  function parseCSV(t, d) {
    d = d || ',';
    var rows = [], row = [], f = '', i = 0, inq = false, n = t.length;
    if (t.charCodeAt(0) === 0xFEFF) i = 1;
    for (; i < n; i++) {
      var c = t[i];
      if (inq) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else inq = false; } else f += c; }
      else if (c === '"') inq = true;
      else if (c === d) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; rows.push(row); row = []; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  /* split into statements on ; or lone "/" line, respecting strings/comments */
  function splitStatements(text) {
    var out = [], st = 0, i = 0, n = text.length, c;
    function push(end) { var raw = text.slice(st, end); if (raw.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim()) out.push({ text: raw.trim(), start: st, end: end }); }
    while (i < n) {
      c = text[i];
      if (c === "'") { i++; while (i < n && !(text[i] === "'" && text[i + 1] !== "'")) { if (text[i] === "'") i++; i++; } i++; }
      else if (c === '"') { i++; while (i < n && text[i] !== '"') i++; i++; }
      else if (c === '-' && text[i + 1] === '-') { while (i < n && text[i] !== '\n') i++; }
      else if (c === '/' && text[i + 1] === '*') { i += 2; while (i < n && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; }
      else if (c === ';') { push(i); i++; st = i; }
      else if (c === '/' && /(^|\n)[ \t]*$/.test(text.slice(0, i)) && /^[ \t]*(\r?\n|$)/.test(text.slice(i + 1))) { push(i); i++; st = i; }
      else i++;
    }
    push(n);
    return out;
  }
  function findBinds(sql) {
    var s = sql.replace(/'(?:[^']|'')*'/g, "''").replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''), m, re = /(^|[^:\w]):([A-Za-z_]\w*)/g, out = [];
    while ((m = re.exec(s))) if (out.indexOf(m[2]) < 0) out.push(m[2]);
    return out;
  }
  function guessBindType(sql, name) {
    if (new RegExp('(?:\\b(?:first|next|offset|limit)\\s+|rownum\\s*[<>=]+\\s*):' + name + '\\b', 'i').test(sql)) return 'number';
    if (/(^|_)(date|dt|dttm|datetime)(_|$)/i.test(name)) return 'date';
    return 'text';
  }
  function applyBinds(sql, vals) {
    return sql.replace(/('(?:[^']|'')*')|(--[^\n]*)|(\/\*[\s\S]*?\*\/)|(^|[^:\w]):([A-Za-z_]\w*)/g, function (m, s1, s2, s3, pre, name) {
      if (!name) return m;
      var x = vals[name]; if (x == null) return m;
      var v = String(x.v), t = x.t;
      if (v === '' || /^null$/i.test(v)) return pre + 'NULL';
      if (t === 'number' && /^-?\d+(\.\d+)?$/.test(v)) return pre + v;
      if (t === 'date' || t === 'datetime') {
        if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return pre + "TO_DATE('" + v + "','YYYY-MM-DD')";
        if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(v)) { var w = v.replace('T', ' '); if (w.length === 16) w += ':00'; return pre + "TO_DATE('" + w + "','YYYY-MM-DD HH24:MI:SS')"; }
      }
      return pre + "'" + q(v) + "'";
    });
  }
  var KW = 'SELECT,FROM,WHERE,GROUP BY,ORDER BY,HAVING,UNION ALL,UNION,MINUS,INTERSECT,INNER JOIN,LEFT OUTER JOIN,RIGHT OUTER JOIN,FULL OUTER JOIN,LEFT JOIN,RIGHT JOIN,JOIN,ON,AND,OR,NOT,IN,EXISTS,BETWEEN,LIKE,IS,NULL,AS,DISTINCT,CASE,WHEN,THEN,ELSE,END,WITH,FETCH FIRST,ROWS ONLY,ASC,DESC,OVER,PARTITION BY,CONNECT BY,START WITH,FOR UPDATE'.split(',');
  var NEWLINE_BEFORE = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'UNION ALL', 'UNION', 'MINUS', 'INTERSECT', 'INNER JOIN', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'JOIN', 'FETCH FIRST', 'CONNECT BY', 'START WITH'];
  function formatSQL(sql) {
    // tokenise preserving strings/comments, uppercase keywords, break lines before major clauses
    var toks = sql.match(/'(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\/|\w+|[^\s\w]|\s+/g) || [], out = '', depth = 0, i, t, w, j, cand, matched;
    var words = toks.map(function (x) { return x; });
    for (i = 0; i < words.length; i++) {
      t = words[i];
      if (/^\s+$/.test(t)) { if (!/\n$/.test(out) && out !== '') out += ' '; continue; }
      if (/^['"]|^--|^\/\*/.test(t)) { out += t; if (/^--/.test(t)) out += '\n'; continue; }
      if (t === '(') depth++; if (t === ')') depth = Math.max(0, depth - 1);
      if (/^\w+$/.test(t)) {
        matched = null;
        for (j = 0; j < KW.length; j++) { cand = KW[j].split(' '); var k = 0, p = i, ok = true; while (k < cand.length) { while (p < words.length && /^\s+$/.test(words[p])) p++; if (!words[p] || words[p].toUpperCase() !== cand[k]) { ok = false; break; } k++; p++; if (k < cand.length) { /* continue */ } } if (ok && (!matched || cand.length > matched.parts.length)) matched = { parts: cand, end: p, kw: KW[j] }; }
        if (matched) {
          if (NEWLINE_BEFORE.indexOf(matched.kw) > -1 && depth === 0 && out.trim()) out = /\n$/.test(out) ? out : out.replace(/[ \t]+$/, '') + '\n';
          else if ((matched.kw === 'AND' || matched.kw === 'OR') && depth === 0) out = out.replace(/[ \t]+$/, '') + '\n  ';
          out += matched.kw; i = matched.end - 1; continue;
        }
      }
      out += t;
    }
    return out.replace(/ +\n/g, '\n').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ,/g, ',').replace(/,(?=\S)/g, ', ').replace(/\s+\./g, '.').replace(/\.\s+/g, '.').trim();
  }

  /* ------------------------------------------------------------ DOM skeleton */
  function build(root) {
    root.innerHTML =
      '<div id="sf-top">' +
      '<button class="sf-ibtn" id="sf-burger" title="Toggle navigator">' + I.menu + '</button>' +
      '<div class="sf-brand"><b>FUSION</b><span>SQL Developer | SQL</span></div><div class="sf-sp"></div>' +
      '<div class="sf-search">' + '<input id="sf-gsearch" placeholder="Search tables (Enter)">' + I.search + '</div>' +
      '<button class="sf-ibtn" id="sf-help" title="Help &amp; shortcuts">' + I.help + '</button>' +
      '<button class="sf-conn-chip" id="sf-chip"><span class="sf-dot" id="sf-dot"></span><span id="sf-chipname">No connection</span>' + I.caret + '</button>' +
      '<button class="sf-ibtn" id="sf-usr">' + I.user + '<span id="sf-uname"></span></button>' +
      '</div>' +
      '<div id="sf-main">' +
      '<aside id="sf-nav"><div class="sf-navtabs"><button class="on" data-t="nav">Navigator</button><button data-t="snip">Snippets</button><button data-t="hist">Recent</button></div>' +
      '<div class="sf-navbody" id="sf-navbody"></div></aside>' +
      '<div class="sf-vsplit" id="sf-vs"><i></i></div>' +
      '<section id="sf-work">' +
      '<div id="sf-bar"><div id="sf-wstabs"></div><span id="sf-saved" class="sf-saved"></span><div id="sf-toolbar"></div></div>' +
      '<div id="sf-editor-wrap"><div id="sf-editor"></div></div>' +
      '<div class="sf-hsplit" id="sf-hs"><i></i></div>' +
      '<div id="sf-results"><div class="sf-rtabs" id="sf-rtabs">' +
      '<button class="on" data-p="res">Query Result</button><button data-p="out">Script Output</button>' +
      '<button data-p="hist">SQL History</button><span class="sf-sp"></span><div class="sf-rbar" id="sf-rbar"></div></div>' +
      '<div id="sf-rbody"><div class="sf-pane on" id="p-res"></div><div class="sf-pane" id="p-out"></div><div class="sf-pane" id="p-hist"></div></div></div>' +
      '</section></div>' +
      '<div id="sf-toast"></div>';
  }

  /* ------------------------------------------------------------ editor */
  var ED = null, monacoRef = null;
  function initEditor() {
    var host = $('#sf-editor');
    function fallback() {
      var ta = document.createElement('textarea'); ta.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;padding:12px 12px 12px 56px;font:' + S.fontSize + 'px var(--sf-mono);background:transparent;color:inherit;resize:none;outline:0;tab-size:2';
      host.appendChild(ta);
      ED = { type: 'ta', get: function () { return ta.value; }, set: function (v) { ta.value = v; }, sel: function () { return ta.value.slice(ta.selectionStart, ta.selectionEnd); }, offset: function () { return ta.selectionStart; }, insert: function (t) { var s = ta.selectionStart; ta.setRangeText(t, s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }, focus: function () { ta.focus(); }, onChange: function (f) { ta.addEventListener('input', f); }, onKey: function () { }, find: function () { }, layout: function () { }, theme: function () { }, font: function (n) { ta.style.fontSize = n + 'px'; } };
      ta.addEventListener('keydown', function (e) { shortcut(e); });
      ED.set(curWs().sql); ED.onChange(function () { var w = curWs(), v = ED.get(); if (w.sql !== v) { var was = w.dirty; w.sql = v; w.dirty = true; persist(); flashSaved(); if (w.scriptId && !was) renderTabs(); } });
    }
    window.MonacoEnvironment = { getWorkerUrl: function () { return URL.createObjectURL(new Blob(['self.MonacoEnvironment={baseUrl:"' + MONACO_BASE.replace(/vs$/, '') + '"};importScripts("' + MONACO_BASE + '/base/worker/workerMain.js");'], { type: 'text/javascript' })); } };
    return loadScript(MONACO_BASE + '/loader.js').then(function () {
      return new Promise(function (res) { window.require.config({ paths: { vs: MONACO_BASE } }); window.require(['vs/editor/editor.main'], res); });
    }).then(function () {
      var m = monacoRef = window.monaco;
      m.editor.defineTheme('sf-light', { base: 'vs', inherit: true, rules: [{ token: 'keyword.sql', foreground: '0000ff' }, { token: 'operator.sql', foreground: '444444' }, { token: 'string.sql', foreground: 'a31515' }, { token: 'comment.sql', foreground: '008000' }, { token: 'number.sql', foreground: '098658' }, { token: 'predefined.sql', foreground: '795e26' }], colors: { 'editor.background': '#ffffff', 'editorLineNumber.foreground': '#2f55c9', 'editorLineNumber.activeForeground': '#2f55c9' } });
      m.editor.defineTheme('sf-dark', { base: 'vs-dark', inherit: true, rules: [{ token: 'keyword.sql', foreground: '6cb6ff' }, { token: 'string.sql', foreground: 'ce9178' }, { token: 'comment.sql', foreground: '6a9955' }, { token: 'number.sql', foreground: 'b5cea8' }, { token: 'predefined.sql', foreground: 'dcdcaa' }], colors: { 'editor.background': '#252423' } });
      var e = m.editor.create(host, { value: curWs().sql, language: 'sql', theme: S.theme === 'dark' ? 'sf-dark' : 'sf-light', fontSize: S.fontSize, fontFamily: 'JetBrains Mono, Cascadia Code, Consolas, monospace', minimap: { enabled: true, scale: 1 }, renderWhitespace: 'none', automaticLayout: true, scrollBeyondLastLine: false, lineNumbersMinChars: 4, renderLineHighlight: 'line', padding: { top: 8 }, tabSize: 2, suggestOnTriggerCharacters: true, quickSuggestions: { other: true, comments: false, strings: false }, wordWrap: 'off', smoothScrolling: true });
      ED = { type: 'mo', e: e, get: function () { return e.getValue(); }, set: function (v) { e.setValue(v); }, sel: function () { var s = e.getSelection(); return s && !s.isEmpty() ? e.getModel().getValueInRange(s) : ''; }, offset: function () { return e.getModel().getOffsetAt(e.getPosition()); }, insert: function (t) { var s = e.getSelection(); e.executeEdits('sf', [{ range: s, text: t, forceMoveMarkers: true }]); e.focus(); }, focus: function () { e.focus(); }, onChange: function (f) { e.onDidChangeModelContent(f); }, find: function () { e.getAction('actions.find').run(); }, layout: function () { e.layout(); }, theme: function (t) { m.editor.setTheme(t === 'dark' ? 'sf-dark' : 'sf-light'); }, font: function (n) { e.updateOptions({ fontSize: n }); } };
      e.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.Enter, function () { run(false); });
      e.addCommand(m.KeyCode.F5, function () { run(true); });
      e.addCommand(m.KeyMod.CtrlCmd | m.KeyMod.Shift | m.KeyCode.KeyF, formatEditor);
      e.addCommand(m.KeyMod.CtrlCmd | m.KeyCode.KeyS, saveScript);
      e.addCommand(m.KeyMod.Alt | m.KeyCode.KeyT, newWs);
      e.onDidChangeModelContent(function () { var w = curWs(), v = e.getValue(); if (w.sql !== v) { var was = w.dirty; w.sql = v; w.dirty = true; persist(); flashSaved(); if (w.scriptId && !was) renderTabs(); } });
      registerCompletions(m);
    }).catch(function (err) { console.warn('Monaco failed to load, using plain editor', err); fallback(); });
  }
  var SQL_KW = 'SELECT FROM WHERE GROUP BY ORDER BY HAVING JOIN INNER LEFT RIGHT FULL OUTER ON AS DISTINCT UNION ALL MINUS INTERSECT WITH CASE WHEN THEN ELSE END AND OR NOT IN EXISTS BETWEEN LIKE IS NULL ASC DESC FETCH FIRST ROWS ONLY OVER PARTITION CONNECT START PRIOR ROWNUM SYSDATE DUAL'.split(' ');
  var SQL_FN = 'NVL NVL2 COALESCE DECODE TO_CHAR TO_DATE TO_NUMBER TRUNC ROUND SUBSTR INSTR LENGTH UPPER LOWER INITCAP TRIM LTRIM RTRIM REPLACE LPAD RPAD CONCAT COUNT SUM AVG MIN MAX LISTAGG ROW_NUMBER RANK DENSE_RANK LAG LEAD ADD_MONTHS MONTHS_BETWEEN LAST_DAY NEXT_DAY SYSTIMESTAMP REGEXP_LIKE REGEXP_SUBSTR REGEXP_REPLACE CAST EXTRACT'.split(' ');
  function registerCompletions(m) {
    var K = m.languages.CompletionItemKind;
    m.languages.registerCompletionItemProvider('sql', {
      triggerCharacters: ['.'],
      provideCompletionItems: function (model, pos) {
        var w = model.getWordUntilPosition(pos), range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
        var line = model.getLineContent(pos.lineNumber).slice(0, w.startColumn - 1), text = model.getValue(), refs = refTables(text);
        var colItem = function (c, t, rank) { return { label: c.name, kind: K.Field, insertText: c.name, range: range, sortText: rank + c.name, detail: (t ? t + ' · ' : '') + (c.type || '') }; };
        var dot = line.match(/([A-Za-z_][\w$]*)\.$/);
        if (dot) {
          var key = dot[1].toUpperCase(), ref = refs.filter(function (r) { return r.alias === key || r.table === key; })[0], tbl = ref ? ref.table : key;
          return loadCols(tbl).then(function (cols) { return { suggestions: cols.map(function (c) { return colItem(c, tbl, '0'); }) }; }).catch(function () { return { suggestions: [] }; });
        }
        var inFrom = /\b(from|join|into|update|table)\s+([\w$.]*,?\s*)?$/i.test(line), items = [], prefix = w.word || '';
        var tableItems = function () { /* instant prefix matching from the bundled index */
          if (!IDX || !prefix) return [];
          return idxSearch(prefix, null, 150).map(function (i) { return { label: IDX.n[i], kind: K.Struct, insertText: IDX.n[i], range: range, sortText: (inFrom ? '0' : '2') + IDX.n[i], detail: (IDX.t[i] === 'V' ? 'view' : 'table') + ' · ' + IDX.mods[IDX.m[i]] }; });
        };
        items = items.concat(tableItems());
        SQL_KW.forEach(function (k) { items.push({ label: k, kind: K.Keyword, insertText: k, range: range, sortText: '4' + k }); });
        SQL_FN.forEach(function (k) { items.push({ label: k, kind: K.Function, insertText: k + '($0)', insertTextRules: m.languages.CompletionItemInsertTextRule.InsertAsSnippet, range: range, sortText: '3' + k }); });
        S.tables.forEach(function (t) { if (!IDX) items.push({ label: t, kind: K.Struct, insertText: t, range: range, sortText: '1' + t, detail: 'table' }); });
        var uniq = refs.filter(function (r, i, a) { return a.findIndex(function (x) { return x.table === r.table; }) === i; }).slice(0, 4);
        if (inFrom || !uniq.length) return { suggestions: items };
        return Promise.all(uniq.map(function (r) { return loadCols(r.table).then(function (cols) { return { r: r, cols: cols }; }).catch(function () { return { r: r, cols: [] }; }); })).then(function (all) {
          all.forEach(function (x) { x.cols.forEach(function (c) { items.push(colItem(c, x.r.table, '1')); }); });
          return { suggestions: items };
        });
      }
    });
  }

  /* ------------------------------------------------------------ worksheets */
  function curWs() { return S.ws.filter(function (w) { return w.id === S.wsActive; })[0]; }
  /* a quiet cue that the worksheet is kept in this browser while you type */
  var savedTimer, savedHide;
  function flashSaved() {
    clearTimeout(savedTimer); clearTimeout(savedHide);
    savedTimer = setTimeout(function () {
      var e = $('#sf-saved'); if (!e) return; e.textContent = '\u2713 Draft saved in this browser'; e.classList.add('on');
      savedHide = setTimeout(function () { e.classList.remove('on'); }, 1800);
    }, 600);
  }
  function persist() { jset('sf.ws', S.ws); LS.setItem('sf.wsActive', S.wsActive); }
  function renderTabs() {
    var h = '';
    S.ws.forEach(function (w) { h += '<div class="sf-wt' + (w.id === S.wsActive ? ' on' : '') + '" data-id="' + w.id + '" title="Double-click to rename">' + esc(w.name) + (w.dirty && w.scriptId ? ' *' : '') + '<span class="x" data-x="' + w.id + '">×</span></div>'; });
    h += '<div class="sf-wt-add" id="sf-wadd" title="New worksheet (Alt+T)">+</div>';
    $('#sf-wstabs').innerHTML = h;
    var nm = $('#sf-wsname'); if (nm) nm.value = curWs().name;
  }
  function switchWs(id) { S.wsActive = id; if (ED) ED.set(curWs().sql); persist(); renderTabs(); }
  function newWs(sql) { var n = { id: uid(), name: 'Worksheet ' + (S.ws.length + 1), sql: typeof sql === 'string' ? sql : '', dirty: false }; S.ws.push(n); switchWs(n.id); if (ED) ED.focus(); }
  function closeWs(id) { if (S.ws.length === 1) { S.ws[0].sql = ''; ED.set(''); return; } var i = S.ws.findIndex(function (w) { return w.id === id; }); S.ws.splice(i, 1); if (S.wsActive === id) S.wsActive = S.ws[Math.max(0, i - 1)].id; if (ED) ED.set(curWs().sql); persist(); renderTabs(); }
  function formatEditor() { var s = ED.sel(); if (s) { ED.insert(formatSQL(s)); } else { ED.set(formatSQL(ED.get())); } }
  /* ---- My scripts: worksheets saved in the database (the same place as snippets, shown next to them) */
  function drawScriptList() {
    var box = $('#sf-scl'); if (!box) return; var list = S.scripts || [];
    box.innerHTML = list.length ? list.map(function (x) { return '<div class="sf-node" data-sc="' + x.id + '" title="' + esc(x.name) + ' (saved ' + esc((x.updated || '').replace('T', ' ')) + ')">' + I.doc + '<span class="sf-nm">' + esc(x.name) + '</span><span class="sf-ty" data-delsc="' + x.id + '" title="Delete">\u00d7</span></div>'; }).join('') : '<div class="sf-note">Nothing saved yet.</div>';
  }
  function loadScripts() {
    return api('script_list').then(function (r) { S.scripts = (r && r.items) || []; drawScriptList(); return S.scripts; }, function () { S.scripts = S.scripts || []; drawScriptList(); return S.scripts; });
  }
  function saveScript() {
    var w = curWs();
    function go(nm) {
      var other = (S.scripts || []).filter(function (x) { return x.name.toLowerCase() === nm.toLowerCase() && x.id !== w.scriptId; })[0];
      if (other && !confirm('A saved script named "' + other.name + '" already exists. Replace it?')) return;
      api('script_save', { conn: other ? other.id : (w.scriptId || null), name: nm }, ED.get()).then(function (r) {
        if (!r || !r.ok) { toast((r && r.error) || 'Could not save the script'); return; }
        w.scriptId = r.id; w.name = nm; w.dirty = false; renderTabs(); persist(); toast('Saved "' + nm + '" to My scripts'); loadScripts();
      }, function (e) { toast(e.message || 'Could not save the script'); });
    }
    (S.scripts ? Promise.resolve() : loadScripts()).then(function () {
      if (w.scriptId) return go(w.name);
      var nm = prompt('Name this script', /^Worksheet( \d+)?$/.test(w.name) ? '' : w.name);
      if (nm && nm.trim()) go(nm.trim());
    });
  }
  function openScript(id) {
    var have = S.ws.filter(function (w) { return w.scriptId === id; })[0]; if (have) { switchWs(have.id); return; }
    var meta = (S.scripts || []).filter(function (x) { return x.id === id; })[0] || {};
    api('script_get', { conn: id }).then(function (r) {
      if (!r || !r.ok) { toast((r && r.error) || 'Could not open the script'); return; }
      var cur = curWs(); if (cur.sql.trim() || cur.scriptId) newWs();
      var w = curWs(); w.name = meta.name || 'Script'; w.scriptId = id; ED.set(r.body || ''); w.sql = r.body || ''; w.dirty = false; renderTabs(); persist(); ED.focus();
    }, function (e) { toast(e.message || 'Could not open the script'); });
  }
  function saveFile() { var w = curWs(); download((w.name || 'worksheet').replace(/[^\w\- ]/g, '_') + '.sql', ED.get()); w.dirty = false; renderTabs(); persist(); toast('Saved ' + w.name + '.sql'); }
  function openFile() { var i = document.createElement('input'); i.type = 'file'; i.accept = '.sql,.txt'; i.onchange = function () { var f = i.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { newWs(r.result); curWs().name = f.name.replace(/\.\w+$/, ''); renderTabs(); ED.set(r.result); persist(); }; r.readAsText(f); }; i.click(); }

  /* ------------------------------------------------------------ toolbar */
  function renderToolbar() {
    $('#sf-toolbar').innerHTML =
      '<button class="sf-tb" data-a="open" title="Open a .sql file">' + I.open + '</button>' +
      '<button class="sf-tb" data-a="save" title="Save this worksheet online, to My scripts (Ctrl+S)">' + I.save + '</button><span class="sf-sep"></span>' +
      '<button class="sf-tb run" data-a="run" title="Run statement (Ctrl+Enter)">' + I.run + '</button>' +
      '<button class="sf-tb" data-a="script" title="Run script (F5)">' + I.script + '</button>' +
      '<button class="sf-tb" data-a="format" title="Format SQL (Ctrl+Shift+F)">' + I.fmt + '</button>' +
      '<button class="sf-tb" data-a="clear" title="Clear editor">' + I.trash + '</button><span class="sf-sep"></span>' +
      '<button class="sf-tb" data-a="dl" title="Download: the result as CSV, TSV or JSON, or this worksheet as a .sql file">' + I.down + I.caret + '</button>' +
      '<button class="sf-tb" data-a="view" title="Appearance: theme &amp; font size">' + I.aa + I.caret + '</button>' +
      '<span class="sf-sep"></span><label class="sf-rowsbox" title="How many rows to fetch each time you run a query. Type any number from 1 to 1,000,000.">Rows <input id="sf-rows" inputmode="numeric" autocomplete="off" value="' + S.pageSize.toLocaleString('en-US') + '"></label>' +
      '<button class="sf-tb" data-a="find" title="Find / replace (Ctrl+F)">' + I.find + '</button>' +
      '<button class="sf-tb" data-a="full" title="Full screen">' + I.full + '</button>';
  }
  function menu(x, y, items) {
    $$('.sf-menu').forEach(function (m) { m.remove(); });
    var m = el('<div class="sf-menu"></div>');
    items.forEach(function (it) { if (it === '-') { m.appendChild(document.createElement('hr')); return; } var d = el('<div><span>' + esc(it[0]) + '</span><span class="k">' + esc(it[2] || '') + '</span></div>'); d.onclick = function () { m.remove(); it[1](); }; m.appendChild(d); });
    document.getElementById('sf-root').appendChild(m);
    var r = m.getBoundingClientRect(); m.style.left = Math.min(x, innerWidth - r.width - 8) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 8) + 'px';
    setTimeout(function () { document.addEventListener('mousedown', function h(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', h); } }); }, 0);
  }
  function modal(html, onMount) { var bg = el('<div class="sf-modal-bg"><div class="sf-modal"><button class="sf-x" type="button" title="Close (Esc)" aria-label="Close">&times;</button>' + html + '</div></div>');
    $('.sf-x', bg).onclick = function () { bg.remove(); }; bg.addEventListener('mousedown', function (e) { if (e.target === bg) bg.remove(); }); document.getElementById('sf-root').appendChild(bg); if (onMount) onMount(bg); return bg; }
  function onToolbar(e) {
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var a = b.dataset.a, r = b.getBoundingClientRect();
    ({
      'new': function () { newWs(); }, open: openFile, save: saveScript, run: function () { run(false); }, script: function () { run(true); }, format: formatEditor,
      clear: function () { ED.set(''); ED.focus(); }, find: function () { ED.find(); },
      full: function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); },
      conns: function () { openConnections(); },
      dl: function () { downloadMenu(r.left, r.bottom); },
      view: function () { menu(r.left, r.bottom, [['Theme: Light', function () { setTheme('light'); }], ['Theme: Dark', function () { setTheme('dark'); }], '-', ['Font size +', function () { setFont(S.fontSize + 1); }], ['Font size −', function () { setFont(S.fontSize - 1); }]]); }
    }[a] || function () { })();
  }
  function setTheme(t) { S.theme = t; LS.setItem('sf.theme', t); $('#sf-root').classList.toggle('sf-dark', t === 'dark'); if (ED) ED.theme(t); }
  function setFont(n) { S.fontSize = Math.max(10, Math.min(28, n)); LS.setItem('sf.font', S.fontSize); if (ED) ED.font(S.fontSize); }
  function setPage(n) { n = Math.round(+n); if (!(n >= 1)) n = 100; n = Math.min(1000000, n); S.pageSize = n; LS.setItem('sf.rows', n); var i = $('#sf-rows'); if (i) i.value = n.toLocaleString('en-US'); if (S.result && S.result.rows) renderRbar(); }

  /* ------------------------------------------------------------ running SQL */
  function requireConn() { if (!S.conn) { toast('Select or create a connection first'); openConnections(); return false; } return true; }
  function bindValueFor(t, val) {
    val = String(val == null ? '' : val);
    if (t === 'date') return /^\d{4}-\d{2}-\d{2}/.test(val) ? val.slice(0, 10) : '';
    if (t === 'datetime') { if (!/^\d{4}-\d{2}-\d{2}/.test(val)) return ''; var w = val.replace(' ', 'T'); return w.length === 10 ? w + 'T00:00' : w.slice(0, 16); }
    return val;
  }
  function bindInputHtml(n, t, val) {
    var type = t === 'date' ? 'date' : t === 'datetime' ? 'datetime-local' : 'text';
    return '<input data-b="' + esc(n) + '" type="' + type + '"' + (t === 'number' ? ' inputmode="decimal"' : '') + ' value="' + esc(bindValueFor(t, val)) + '">';
  }
  function isDateType(t) { return t === 'date' || t === 'datetime'; }
  function askBinds(sql) {
    var names = findBinds(sql); if (!names.length) return Promise.resolve(sql);
    S.bindTypes = S.bindTypes || jget('sf.bindtypes', {});
    S.bindNulls = S.bindNulls || jget('sf.bindnulls', {});
    S.dateMem = S.dateMem || {};   // dates picked in this page session only: never saved, so an old date never shows up later
    var TYPES = [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['datetime', 'Date and time']];
    return new Promise(function (res, rej) {
      var h = '<h2>Enter Binds</h2><div class="bd">' + names.map(function (n) {
        var t = S.bindTypes[n] || guessBindType(sql, n);
        return '<div class="full"><label>:' + esc(n) + '</label><div class="sf-row"><div class="sf-field" data-w="' + esc(n) + '">' + bindInputHtml(n, t, isDateType(t) ? (S.dateMem[n] || '') : S.binds[n]) + '</div>' +
          '<label class="b-null"><input type="checkbox" data-n="' + esc(n) + '"' + (S.bindNulls[n] ? ' checked' : '') + '> Is null</label>' +
          '<div class="sf-field" style="max-width:150px;flex:none"><select data-t="' + esc(n) + '">' + TYPES.map(function (o) { return '<option value="' + o[0] + '"' + (t === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' + I.caret + '</div></div></div>';
      }).join('') + '<div class="full hint">Pick a date from the calendar. Tick Is null to send NULL. Number and Text are typed in. Values are sent as text unless you choose Number, Date or Date and time.</div><div class="full sf-err" id="b-err" style="display:none"></div></div><div class="ft"><button class="sf-btn" id="b-c">Cancel</button><button class="sf-btn pri" id="b-ok">Apply</button></div>';
      var bg = modal(h, function (bg) {
        function sync(n) { var c = $('[data-n="' + n + '"]', bg), i = $('[data-b="' + n + '"]', bg); if (i && c) i.disabled = c.checked; }
        names.forEach(sync);
        $$('[data-n]', bg).forEach(function (c) { c.addEventListener('change', function () { sync(c.dataset.n); }); });
        $$('[data-t]', bg).forEach(function (sel) {
          sel.addEventListener('change', function () {
            var n = sel.dataset.t, old = $('[data-b="' + n + '"]', bg), w = $('[data-w="' + n + '"]', bg);
            var pv = old ? old.value : '', nv = sel.value, dateLike = /^\d{4}-\d{2}-\d{2}/.test(pv);
            w.innerHTML = bindInputHtml(n, nv, isDateType(nv) ? (dateLike ? pv : '') : (nv === 'number' && dateLike ? '' : pv)); sync(n);
          });
        });
        bg.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') $('#b-ok').click(); });
        var f = $('[data-b]:not(:disabled)', bg); f && f.focus();
      });
      $('#b-c').onclick = function () { bg.remove(); rej('cancel'); };
      $('#b-ok').onclick = function () {
        var v = {}, bad = '';
        $$('[data-b]', bg).forEach(function (i) {
          var n = i.dataset.b, t = $('[data-t="' + n + '"]', bg).value, isNull = $('[data-n="' + n + '"]', bg).checked, val = i.value.trim();
          if (!bad && !isNull) {
            if (isDateType(t) && !val) bad = 'Pick a date for :' + n + ', or tick Is null.';
            else if (t === 'number' && !/^-?\d+(\.\d+)?$/.test(val) && !/^null$/i.test(val)) bad = ':' + n + ' is set to Number, but "' + val + '" is not a number. Type digits only, for example 1500.50.';
          }
          v[n] = { v: isNull ? '' : i.value, t: t };
        });
        if (bad) { var e = $('#b-err', bg); e.textContent = bad; e.style.display = 'block'; return; }
        $$('[data-b]', bg).forEach(function (i) {
          var n = i.dataset.b, t = $('[data-t="' + n + '"]', bg).value;
          if (isDateType(t)) { S.dateMem[n] = i.value; delete S.binds[n]; } else { S.binds[n] = i.value; delete S.dateMem[n]; }
          S.bindTypes[n] = t; S.bindNulls[n] = $('[data-n="' + n + '"]', bg).checked;
        });
        jset('sf.binds', S.binds); jset('sf.bindtypes', S.bindTypes); jset('sf.bindnulls', S.bindNulls); bg.remove(); res(applyBinds(sql, v));
      };
    });
  }
  /* the helper is not on the pod yet (or needs an update): ask once, then install it */
  function offerHelper() {
    return new Promise(function (resolve) {
      var dir = (S.conn.folderPath || ('/~' + (S.conn.username || 'YOUR_USERNAME') + '/FusionSQL')).replace(/\/+$/, ''), done = false;
      var bg = modal('<h2>One-time setup on your Fusion pod</h2><div class="bd"><div class="full">To run your queries, this tool needs two small files (a data model and a report) in your own BI Publisher folder:<br><code>' + esc(dir) + '</code><br>They only pass your SQL on to the database. You can delete the folder at any time, and the app can install the files again.</div>' +
        '<div class="full hint">Creating them needs a BI authoring role on your Fusion user (for example BI Author). If the install is refused, ask your Fusion admin for that role.</div><div class="full sf-err" id="h-msg" style="display:none"></div></div>' +
        '<div class="ft"><button class="sf-btn" id="h-no">Cancel</button><button class="sf-btn pri" id="h-yes">Install</button></div>');
      function finish(v) { if (done) return; done = true; clearInterval(t); bg.remove(); resolve(v); }
      var t = setInterval(function () { if (!document.body.contains(bg)) finish('cancel'); }, 300);
      $('#h-no', bg).onclick = function () { finish('cancel'); };
      $('#h-yes', bg).onclick = function () {
        var m = $('#h-msg', bg); m.style.display = ''; m.style.color = 'var(--sf-muted)'; m.textContent = 'Installing... this takes a few seconds.'; $('#h-yes', bg).disabled = true;
        api('helper_install', { conn: S.conn.id, appOrigin: location.origin }).then(function (r) {
          if (r && r.ok) { finish('retry'); return; }
          $('#h-yes', bg).disabled = false; m.style.color = 'var(--sf-err)'; m.textContent = (r && r.error) || 'The helper could not be installed.';
        }, function (e) { $('#h-yes', bg).disabled = false; m.style.color = 'var(--sf-err)'; m.textContent = e.message; });
      };
    });
  }
  function exec(sql, from, to) {
    var t0 = performance.now();
    function code(r, msg) { return (r && r.code) || (/helper is not installed|needs an update/i.test(msg || '') ? 'helper-missing' : /sign-in is missing or has expired/i.test(msg || '') ? 'sso-required' : undefined); }
    return api('run', { conn: S.conn.id, from: from, to: to }, sql).then(function (r) {
      if (!r || !r.ok) { var msg = ((r && r.error) || 'Unknown error') + (/Steps:/.test((r && r.error) || '') ? '' : traceText(r && r.trace)); return { ok: false, code: code(r, msg), error: msg, trace: r && r.trace, ms: Math.round(performance.now() - t0) }; }
      var rows = parseCSV(r.csv || '', r.delim), cols = rows.shift() || [], more = false;
      rows = rows.filter(function (x) { return x.length > 1 || x[0] !== ''; });
      if (!rows.length && cols.length === 1 && cols[0] === 'ROWSET') cols = [];   /* no rows: Publisher sends only a placeholder header */
      /* one extra row was requested, to learn whether more rows exist */
      var limit = to - from;
      if (!r.unpaged && rows.length > limit) { rows = rows.slice(0, limit); more = true; }
      return { ok: true, cols: cols, rows: rows, more: more, trace: r.trace, ms: r.ms || Math.round(performance.now() - t0) };
    }, function (e) { return { ok: false, code: code(null, e.message), error: e.message, ms: Math.round(performance.now() - t0) }; });
  }
  function setRunning(b) { S.running = b; var r = $('[data-a=run]'); if (r) r.disabled = b; }
  function histAdd(sql, res) { api('hist_add', { conn: S.conn.id, connName: S.conn.name, rows: res.ok ? res.rows.length : null, ms: res.ms, status: res.ok ? 'OK' : 'ERROR', error: res.error || null }, sql).catch(function () { }); }
  function pickStatement() {
    var sel = ED.sel(); if (sel.trim()) return sel;
    var text = ED.get(), off = ED.offset(), parts = splitStatements(text); if (!parts.length) return '';
    var hit = parts.filter(function (p) { return off >= p.start && off <= p.end + 1; })[0] || parts.filter(function (p) { return p.end < off; }).pop() || parts[0];
    return hit.text;
  }
  async function run(script) {
    if (S.running || !requireConn()) return;
    var stmts, text = ED.sel().trim() || ED.get();
    stmts = script ? splitStatements(text).map(function (s) { return s.text; }) : [pickStatement()];
    stmts = stmts.filter(function (s) { return s.trim(); });
    if (!stmts.length) { toast('Nothing to run'); return; }
    setRunning(true); S.log = script ? S.log : S.log; if (script) { S.log = []; }
    showPane('res'); $('#p-res').innerHTML = '<div class="sf-empty"><span class="sf-spin"></span> Running…</div>'; setStatus('Running…');
    try {
      for (var i = 0; i < stmts.length; i++) {
        var sql;
        try { sql = await askBinds(stmts[i]); } catch (c) { break; }
        var res = await exec(sql, 0, S.pageSize);
        if (!res.ok && res.code === 'helper-missing' && await offerHelper() === 'retry') res = await exec(sql, 0, S.pageSize);
        if (!res.ok && res.code === 'sso-required') { if (await offerSso()) res = await exec(sql, 0, S.pageSize); else res.error = 'Your Fusion sign-in has run out. Sign in again, then run the query again.'; }
        S.lastRun = { sql: sql, conn: S.conn, from: 0 };
        histAdd(sql, res);
        var head = '[' + fmtTime(new Date()) + '] ' + sql.split('\n')[0].slice(0, 100) + (sql.length > 100 ? ' …' : '');
        if (res.ok) { S.result = { cols: res.cols, rows: res.rows, ms: res.ms, more: res.more !== undefined ? res.more : res.rows.length >= S.pageSize }; S.sort = null; S.filter = ''; S.renderLimit = 3000; S.log.push(head + '\n   ✔ ' + res.rows.length + ' row(s) in ' + res.ms + ' ms'); }
        else { S.errors++; S.result = { error: res.error, ms: res.ms }; S.log.push(head + '\n   ✖ ' + res.error); if (script) break; }
      }
    } finally { setRunning(false); }
    renderResult(); renderLog(); setStatus();
    if (script) showPane('out');
  }
  async function fetchMore() {
    if (!S.lastRun || S.running) return; var r = S.result; if (!r || !r.more) return;
    setRunning(true); var from = r.rows.length;
    var res = await exec(S.lastRun.sql, from, from + S.pageSize); setRunning(false);
    if (!res.ok) { toast(res.error); return; }
    r.rows = r.rows.concat(res.rows); r.more = res.more !== undefined ? res.more : res.rows.length >= S.pageSize; r.ms = res.ms; renderResult(); setStatus();
  }

  /* ------------------------------------------------------------ results */
  function showPane(p) { $$('#sf-rtabs button[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === p); }); $$('.sf-pane').forEach(function (d) { d.classList.toggle('on', d.id === 'p-' + p); }); S.pane = p; renderRbar(); if (p === 'hist') loadHistory(); }
  function fmtCell(v) { var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.exec(v); return m ? (m[2] === '00:00:00' ? m[1] : m[1] + ' ' + m[2]) : v; }
  function isNum(rows, i) { var seen = 0; for (var k = 0; k < rows.length && k < 200; k++) { var v = rows[k][i]; if (v === '' || v == null) continue; seen++; if (!/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(v)) return false; } return seen > 0; }
  /* The grid draws only the rows that are in view (plus a small buffer), so 100,000 rows scroll as smoothly as 100.
     Row height is fixed, the rows above and below are replaced by two spacer rows, and a repaint happens only
     when the scroll position leaves the buffer. Scrolling left and right never repaints. */
  var ROW_H = 30, HEAD_H = 36, BUF = 20, G = null;
  function colWidths() {
    if (G.colW) return G.colW;
    var cs = $('#sf-grid colgroup').children, w = [], i;
    for (i = 1; i < cs.length; i++) w.push(parseInt(cs[i].style.width, 10) || 120);
    return (G.colW = w);
  }
  /* rows and columns outside the view are not drawn: a spacer row stands in for the rows, a spacer cell for the columns */
  function paintRows(force) {
    var box = $('#p-res'); if (!G || !box) return;
    var n = G.rows.length, nc = G.cols.length, view = Math.max(1, Math.ceil((box.clientHeight || 400) / ROW_H));
    var top = Math.max(0, Math.floor((box.scrollTop - HEAD_H) / ROW_H));
    var from = Math.max(0, top - BUF), to = Math.min(n, top + view + BUF);
    var W = colWidths(), offs = G.offs, i;
    if (!offs || offs.length !== nc + 1) { offs = G.offs = [0]; for (i = 0; i < nc; i++) offs.push(offs[i] + W[i]); }
    var sx = Math.max(0, box.scrollLeft - 56), vw = box.clientWidth || 900, PAD = 700;
    var c0 = 0, c1 = nc - 1;
    if (offs[nc] > vw + 2 * PAD) {
      c0 = 0; while (c0 < nc - 1 && offs[c0 + 1] < sx - PAD) c0++;
      c1 = c0; while (c1 < nc - 1 && offs[c1] < sx + vw + PAD) c1++;
    }
    var rowsOk = G.painted && (G.from === 0 || top >= G.from + 4) && (G.to === n || top + view <= G.to - 4);
    var colsOk = G.painted && (G.c0 === 0 || offs[G.c0] <= sx - 150) && (G.c1 === nc - 1 || offs[G.c1 + 1] >= sx + vw + 150);
    if (!force && rowsOk && colsOk) return;
    G.from = from; G.to = to; G.c0 = c0; G.c1 = c1; G.painted = true;
    var nums = G.nums, w = nc + 1, sl = selNorm(), full = sl && sl.c0 === 0 && sl.c1 === nc - 1 && !sl.single, h = '';
    if (from > 0) h += '<tr class="sp" style="height:' + (from * ROW_H) + 'px"><td colspan="' + w + '"></td></tr>';
    for (var k = from; k < to; k++) {
      var x = G.rows[k], v = x.v, inRow = sl && k >= sl.r0 && k <= sl.r1;
      h += '<tr data-k="' + k + '"><td class="rn' + (inRow && full ? ' rsel' : '') + '">' + (x.i + 1) + '</td>';
      if (c0 > 0) h += '<td class="spx" colspan="' + c0 + '"></td>';
      for (i = c0; i <= c1; i++) {
        var c = v[i], on = inRow && i >= sl.c0 && i <= sl.c1, cls = (nums[i] ? 'num' : '') + (on ? (sl.single ? ' csel' : ' rsel') : '');
        h += c === '' ? '<td class="nul' + (cls ? ' ' + cls : '') + '" data-ci="' + i + '">(null)</td>' : '<td' + (cls ? ' class="' + cls + '"' : '') + ' data-ci="' + i + '" title="' + esc(c) + '">' + esc(fmtCell(c)) + '</td>';
      }
      if (c1 < nc - 1) h += '<td class="spx" colspan="' + (nc - 1 - c1) + '"></td>';
      h += '</tr>';
    }
    if (to < n) h += '<tr class="sp" style="height:' + ((n - to) * ROW_H) + 'px"><td colspan="' + w + '"></td></tr>';
    G.body.innerHTML = h;
  }

  /* ---- selecting and copying cells. Rows are drawn on demand, so the browser's own text selection cannot span them:
          the grid keeps its own selection (click, shift+click, drag, row numbers, Ctrl+A) and copies from the data. */
  function selNorm() {
    var s = G && G.sel; if (!s) return null;
    var r0 = Math.min(s.a[0], s.b[0]), r1 = Math.max(s.a[0], s.b[0]), c0 = Math.min(s.a[1], s.b[1]), c1 = Math.max(s.a[1], s.b[1]);
    return { r0: r0, r1: r1, c0: c0, c1: c1, single: r0 === r1 && c0 === c1 };
  }
  function applySel() {
    if (!G || !G.body) return;
    var sl = selNorm(), nc = G.cols.length, full = sl && sl.c0 === 0 && sl.c1 === nc - 1 && !sl.single, trs = G.body.children;
    for (var t = 0; t < trs.length; t++) {
      var tr = trs[t]; if (tr.className === 'sp') continue;
      var k = +tr.dataset.k, inRow = !!(sl && k >= sl.r0 && k <= sl.r1);
      for (var u = 0; u < tr.children.length; u++) {
        var td = tr.children[u];
        if (td.className.indexOf('spx') > -1) continue;
        if (td.className.indexOf('rn') > -1) { td.classList.toggle('rsel', !!(inRow && full)); continue; }
        var ci = +td.dataset.ci, on = inRow && ci >= sl.c0 && ci <= sl.c1;
        td.classList.toggle('csel', !!(on && sl.single)); td.classList.toggle('rsel', !!(on && !sl.single));
      }
    }
  }
  function tsvCell(v) { v = v == null ? '' : String(v); return /[\t\n\r"]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function selText(withHead, all) {
    if (!G) return '';
    var sl = all ? { r0: 0, r1: G.rows.length - 1, c0: 0, c1: G.cols.length - 1 } : selNorm(); if (!sl) return '';
    var out = [];
    if (withHead) out.push(G.cols.slice(sl.c0, sl.c1 + 1).map(tsvCell).join('\t'));
    for (var k = sl.r0; k <= sl.r1; k++) out.push(G.rows[k].v.slice(sl.c0, sl.c1 + 1).map(tsvCell).join('\t'));
    return out.join('\r\n');
  }
  function copyText(t) {
    return new Promise(function (res) {
      function fallback() {
        try {
          var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
          var ok = document.execCommand('copy'); ta.remove(); res(ok);
        } catch (e) { res(false); }
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { res(true); }, fallback); else fallback();
    });
  }
  function copyDone(ok, what) { toast(ok ? 'Copied ' + what + '. Paste with Ctrl+V.' : 'Copy was blocked by the browser. Click inside the page once and try again.'); }
  function copySel(withHead) {
    var sl = selNorm(); if (!sl) { toast('Click a cell first, or use the copy button to copy everything'); return; }
    var cells = (sl.r1 - sl.r0 + 1) * (sl.c1 - sl.c0 + 1);
    copyText(selText(withHead)).then(function (ok) { copyDone(ok, cells === 1 ? 'the cell' : (sl.r1 - sl.r0 + 1).toLocaleString('en-US') + ' row' + (sl.r1 > sl.r0 ? 's' : '') + ' x ' + (sl.c1 - sl.c0 + 1) + ' column' + (sl.c1 > sl.c0 ? 's' : '')); });
  }
  function copyAll() {
    if (!G) { toast('Run a query first'); return; }
    copyText(selText(true, true)).then(function (ok) { copyDone(ok, G.rows.length.toLocaleString('en-US') + ' rows with column names'); });
  }
  function cellAt(e) {
    var td = e.target.closest && e.target.closest('td'); if (!G || !td || !td.closest('#sf-grid') || !td.parentNode.dataset.k) return null;
    return { k: +td.parentNode.dataset.k, c: td.classList.contains('rn') ? null : (td.dataset.ci != null ? +td.dataset.ci : undefined) };
  }
  function onGridDown(e) {
    var h = cellAt(e); if (!h || h.c === undefined || e.button === 2) return;
    var nc = G.cols.length, row = h.c === null;
    if (e.shiftKey && G.sel) G.sel.b = [h.k, row ? nc - 1 : h.c]; else G.sel = row ? { a: [h.k, 0], b: [h.k, nc - 1] } : { a: [h.k, h.c], b: [h.k, h.c] };
    G.drag = true; G.dragRow = row; applySel(); if (e.shiftKey) e.preventDefault();
  }
  function onGridOver(e) {
    if (!G || !G.drag || !(e.buttons & 1)) { if (G) G.drag = false; return; }
    var h = cellAt(e); if (!h || h.c === undefined) return;
    var nc = G.cols.length, b = G.dragRow ? [h.k, nc - 1] : (h.c === null ? [h.k, G.sel.b[1]] : [h.k, h.c]);
    if (b[0] !== G.sel.b[0] || b[1] !== G.sel.b[1]) { G.sel.b = b; applySel(); }
  }
  function onGridMenu(e) {
    var h = cellAt(e); if (!h || h.c === undefined) return;
    e.preventDefault();
    var nc = G.cols.length, sl = selNorm(), inside = sl && h.k >= sl.r0 && h.k <= sl.r1 && (h.c === null || (h.c >= sl.c0 && h.c <= sl.c1));
    if (!inside) { G.sel = h.c === null ? { a: [h.k, 0], b: [h.k, nc - 1] } : { a: [h.k, h.c], b: [h.k, h.c] }; applySel(); }
    menu(e.clientX, e.clientY, [['Copy', function () { copySel(false); }, 'Ctrl+C'], ['Copy with column names', function () { copySel(true); }, 'Ctrl+Shift+C'], '-', ['Copy all rows with column names', copyAll]]);
  }
  function onGridKey(e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !G || !S.gridFocus) return;
    if (e.target.closest && e.target.closest('input,textarea,select,.monaco-editor,[contenteditable="true"]')) return;
    var key = e.key.toLowerCase();
    if (key === 'c') {
      var native = window.getSelection && String(window.getSelection() || ''); if (native) return;
      e.preventDefault(); copySel(e.shiftKey);
    } else if (key === 'a') {
      e.preventDefault(); G.sel = { a: [0, 0], b: [G.rows.length - 1, G.cols.length - 1] }; applySel();
    }
  }
  function renderResult() {
    var r = S.result, box = $('#p-res');
    if (!r) { G = null; box.innerHTML = '<div class="sf-empty">Run a query with <b>Ctrl+Enter</b> to see results here.</div>'; renderRbar(); return; }
    if (r.error) { G = null; box.innerHTML = '<div class="sf-err">' + esc(r.error) + '</div>'; renderRbar(); return; }
    var rows = r.rows.map(function (x, i) { return { i: i, v: x }; });
    if (S.filter) { var f = S.filter.toLowerCase(); rows = rows.filter(function (x) { for (var j = 0; j < x.v.length; j++) if (String(x.v[j]).toLowerCase().indexOf(f) > -1) return true; return false; }); }
    if (S.sort) { var c = S.sort.col, d = S.sort.dir, num = isNum(r.rows, c); rows.sort(function (a, b) { var x = a.v[c], y = b.v[c]; if (num) { x = x === '' ? -Infinity : +x; y = y === '' ? -Infinity : +y; return (x - y) * d; } return String(x).localeCompare(String(y), undefined, { numeric: true }) * d; }); }
    if (!r.rows.length) { G = null; box.innerHTML = '<div class="sf-empty">No rows returned.' + (r.cols.length ? ' <span style="color:var(--sf-muted)">Columns: ' + esc(r.cols.join(', ')) + '</span>' : '') + '</div>'; renderRbar(); return; }
    var nums = r.cols.map(function (_, i) { return isNum(r.rows, i); }), keep = box.scrollTop, keepX = box.scrollLeft;
    var h = '<table class="sf-grid" id="sf-grid"><colgroup><col style="width:56px">' + r.cols.map(function (c) { return '<col style="width:' + Math.min(320, Math.max(120, c.length * 11 + 40)) + 'px">'; }).join('') + '</colgroup><thead><tr><th class="rn"></th>' +
      r.cols.map(function (c, i) { return '<th data-c="' + i + '">' + esc(c) + (S.sort && S.sort.col === i ? (S.sort.dir > 0 ? ' \u25B2' : ' \u25BC') : '') + '<span class="rz"></span></th>'; }).join('') + '</tr></thead><tbody></tbody></table>';
    if (S.filter && !rows.length) h += '<div class="sf-note" style="padding:10px 16px">No rows match the filter.</div>';
    box.innerHTML = h;
    G = { rows: rows, cols: r.cols, nums: nums, body: $('#sf-grid tbody'), from: 0, to: 0, c0: 0, c1: 0, offs: null, colW: null, painted: false, sel: null, drag: false };
    paintRows(true); box.scrollTop = keep; box.scrollLeft = keepX; paintRows(true);
    renderRbar();
  }
  function onGridScroll() { if (G) paintRows(false); }
  function renderRbar() {
    var r = S.result, b = $('#sf-rbar'), p = S.pane || 'res';
    if (p === 'hist') { b.innerHTML = '<button class="sf-btn sm" data-r="hclear">Clear history</button><span class="sf-msg">Double-click an entry to load it into the editor</span>'; return; }
    if (p === 'out') { b.innerHTML = '<button class="sf-btn sm" data-r="clog">Clear</button><button class="sf-btn sm" data-r="dlog">Download</button>'; return; }
    var shown = G ? G.rows.length : (r && r.rows ? r.rows.length : 0), total = r && r.rows ? r.rows.length : 0;
    b.innerHTML = (r && r.rows ? '<span class="sf-msg">' + (S.filter && shown !== total ? shown.toLocaleString('en-US') + ' of ' : '') + total.toLocaleString('en-US') + ' row' + (total === 1 ? '' : 's') + ' &middot; ' + (r.ms / 1000).toFixed(2) + ' s</span>' : '') +
      (r && r.more ? '<button class="sf-btn sm" data-r="more">Fetch next ' + S.pageSize.toLocaleString('en-US') + '</button>' : '') +
      '<span class="sf-filter">' + I.search.replace('<svg', '<svg style="width:15px;height:15px"') + '<input id="sf-filter" placeholder="Filter rows" value="' + esc(S.filter) + '"></span>' +
      '<button class="sf-tb" data-r="copy" title="Copy all rows with column names (to paste into Excel)">' + I.copy + '</button>';
  }
  function renderLog() { $('#p-out').innerHTML = '<pre class="sf-out">' + esc(S.log.join('\n\n') || 'Script output will appear here (use F5 to run a script).') + '</pre>'; }
  function loadHistory() {
    var box = $('#p-hist'); box.innerHTML = '<div class="sf-empty"><span class="sf-spin"></span></div>';
    api('hist_list').then(function (r) {
      if (!r.items || !r.items.length) { box.innerHTML = '<div class="sf-empty">No history yet.</div>'; return; }
      box.innerHTML = '<table class="sf-hist"><thead><tr><th>Time</th><th>Connection</th><th>SQL</th><th>Rows</th><th>ms</th><th>Status</th></tr></thead><tbody>' +
        r.items.map(function (x, i) { return '<tr class="h" data-h="' + i + '"><td>' + esc((x.at || '').replace('T', ' ').slice(0, 19)) + '</td><td>' + esc(x.conn || '') + '</td><td class="sq">' + esc((x.sql || '').slice(0, 400)) + '</td><td>' + (x.rows == null ? '' : x.rows) + '</td><td>' + (x.ms == null ? '' : x.ms) + '</td><td style="color:var(--sf-' + (x.status === 'OK' ? 'ok' : 'err') + ')">' + esc(x.status) + '</td></tr>'; }).join('') + '</tbody></table>';
      S.hist = r.items;
    });
  }
  function resultAsCSV(sep) { var r = S.result; if (!r || !r.rows) return ''; var f = function (v) { v = String(v); return new RegExp('[' + (sep === '\t' ? '\\t' : sep) + '"\\n\\r]').test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [r.cols.map(f).join(sep)].concat(r.rows.map(function (x) { return x.map(f).join(sep); })).join('\r\n'); }
  function downloadMenu(x, y) {
    var r = S.result, items = [];
    if (r && r.rows) {
      items.push(['Result as CSV', function () { download('result.csv', '\uFEFF' + resultAsCSV(','), 'text/csv'); }],
        ['Result as TSV (Excel paste)', function () { download('result.tsv', resultAsCSV('\t')); }],
        ['Result as JSON', function () { download('result.json', JSON.stringify(r.rows.map(function (x) { var o = {}; r.cols.forEach(function (c, i) { o[c] = x[i] === '' ? null : x[i]; }); return o; }), null, 2), 'application/json'); }], '-');
    }
    items.push(['This worksheet as a .sql file', saveFile]);
    menu(x, y, items);
  }
  function onResultsClick(e) {
    var rb = e.target.closest('[data-r]');
    if (rb) {
      e.preventDefault(); var a = rb.dataset.r, rc = rb.getBoundingClientRect();
      ({ clr: function () { S.result = null; renderResult(); setStatus(); }, copy: copyAll, dl: function () { downloadMenu(rc.left, rc.bottom); }, more: fetchMore, hclear: function () { api('hist_clear').then(loadHistory); }, clog: function () { S.log = []; renderLog(); }, dlog: function () { download('script-output.txt', S.log.join('\n\n')); } }[a] || function () { })(); return;
    }
    var th = e.target.closest('th[data-c]');
    if (th && !e.target.classList.contains('rz')) { var c = +th.dataset.c; S.sort = S.sort && S.sort.col === c ? (S.sort.dir === 1 ? { col: c, dir: -1 } : null) : { col: c, dir: 1 }; renderResult(); return; }
    var hr = e.target.closest('tr.h'); if (hr && e.detail === 2) { var it = S.hist[+hr.dataset.h]; ED.set(it.sql || ''); curWs().sql = it.sql || ''; showPane('res'); }
  }
  function onResultsDbl(e) {
    var td = e.target.closest('td'); if (!G || !td || td.dataset.ci == null || !td.parentNode.dataset.k) return;
    var v = G.rows[+td.parentNode.dataset.k].v[+td.dataset.ci];
    copyText(v).then(function (ok) { copyDone(ok, 'the cell'); });
  }
  function onResize(e) { // column resize
    var h = e.target.closest('.rz'); if (!h) return; e.preventDefault(); e.stopPropagation();
    var th = h.parentNode, idx = Array.prototype.indexOf.call(th.parentNode.children, th), col = $('#sf-grid colgroup').children[idx], sx = e.clientX, sw = th.offsetWidth;
    function mv(ev) { col.style.width = Math.max(50, sw + ev.clientX - sx) + 'px'; } function up() { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); if (G) { G.colW = null; G.offs = null; paintRows(true); } }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  }

  /* ------------------------------------------------------------ status bar */
  function setStatus() { /* no status bar: the connection is in the top bar and the row count is above the grid */ }

  /* ------------------------------------------------------------ navigator */
  var snippets = [
    ['Employees (current)', "select p.person_number, n.display_name, p.start_date\nfrom per_all_people_f p\njoin per_person_names_f n on n.person_id = p.person_id and n.name_type = 'GLOBAL'\nwhere trunc(sysdate) between p.effective_start_date and p.effective_end_date\nand trunc(sysdate) between n.effective_start_date and n.effective_end_date"],
    ['AP invoices (recent)', "select invoice_id, invoice_num, invoice_amount, invoice_currency_code, invoice_date\nfrom ap_invoices_all\norder by creation_date desc\nfetch first 100 rows only"],
    ['GL journals', "select je_header_id, name, ledger_id, status, period_name\nfrom gl_je_headers\norder by creation_date desc\nfetch first 100 rows only"],
    ['Lookup values', "select lookup_type, lookup_code, meaning, enabled_flag\nfrom fnd_lookup_values\nwhere lookup_type = :lookup_type and language = 'US'\norder by lookup_code"],
    ['Table columns', "select column_name, data_type, data_length, nullable\nfrom all_tab_columns\nwhere owner = 'FUSION' and table_name = upper(:table_name)\norder by column_id"],
    ['Find tables by name', "select owner, table_name\nfrom all_tables\nwhere table_name like upper('%' || :pattern || '%')\norder by table_name"],
    ['Row count', "select count(*) as row_count\nfrom per_all_people_f"]
  ];
  function renderNav(tab) {
    S.navTab = tab || S.navTab || 'nav'; $$('.sf-navtabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === S.navTab); });
    var nb = $('#sf-navbody');
    if (S.navTab === 'nav') {
      nb.innerHTML = '<div class="sf-field"><select id="sf-otype"><option value="TABLES">Tables</option><option value="VIEWS">Views</option></select>' + I.caret + '</div>' +
        '<div class="sf-row"><div class="sf-field"><input id="sf-nsearch" placeholder="Search"> ' + I.search.replace('<svg', '<svg style="width:18px;height:18px"') + '</div><button class="sf-sqbtn" id="sf-nref" title="Refresh">' + I.refresh + '</button><button class="sf-sqbtn" id="sf-nmore" title="More">' + I.dots + '</button></div>' +
        '<div class="sf-tree" id="sf-tree"></div>';
      $('#sf-otype').value = S.objType; fillConnSelect(); loadTables();
    } else if (S.navTab === 'snip') {
      nb.innerHTML = '<div class="sf-sec">My scripts</div><div class="sf-note">Press <b>Ctrl+S</b> to save the current worksheet here. Click a script to open it.</div><div class="sf-tree" id="sf-scl"></div>' +
        '<div class="sf-sec">Snippets</div><div class="sf-note">Click to insert into the editor.</div><button class="sf-btn sm" id="sf-snadd">+ Save current as snippet</button><div class="sf-tree" id="sf-snl"></div>';
      var draw = function (mine) { $('#sf-snl').innerHTML = snippets.map(function (s, i) { return '<div class="sf-node" data-s="b' + i + '">' + I.doc + '<span class="sf-nm">' + esc(s[0]) + '</span></div>'; }).join('') + mine.map(function (s) { return '<div class="sf-node" data-s="u' + s.id + '">' + I.doc + '<span class="sf-nm">' + esc(s.title) + '</span><span class="sf-ty" data-del="' + s.id + '" title="Delete">\u00d7</span></div>'; }).join(''); S.mine = mine; };
      draw([]); drawScriptList(); loadScripts(); api('snip_list').then(function (r) { draw(r.items || []); });
    } else {
      nb.innerHTML = '<div class="sf-note">Recent statements. Double-click to load.</div><div class="sf-tree" id="sf-rl"></div>';
      api('hist_list').then(function (r) { S.hist = r.items || []; $('#sf-rl').innerHTML = S.hist.slice(0, 60).map(function (x, i) { return '<div class="sf-node" data-hh="' + i + '" title="' + esc(x.sql) + '">' + I.col + esc((x.sql || '').replace(/\s+/g, ' ').slice(0, 60)) + '</div>'; }).join('') || '<div class="sf-note">Nothing yet.</div>'; });
    }
  }
  function fillConnSelect() {
    var s = $('#sf-conn-sel'); if (!s) return;
    s.innerHTML = (S.conns.length ? '' : '<option value="">No connections</option>') + S.conns.map(function (c) { return '<option value="' + c.id + '"' + (S.conn && S.conn.id === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '<option value="__new">＋ Manage connections…</option>';
  }
  function loadTables() {
    var tree = $('#sf-tree'); if (!tree) return;
    var term = ($('#sf-nsearch') || {}).value || '', view = S.objType === 'VIEWS';
    if (!IDX && IDX_LOADING && S.owner.toUpperCase() === 'FUSION' && !S.liveSearch) { tree.innerHTML = '<div class="sf-note"><span class="sf-spin"></span> Loading table list...</div>'; return; }
    if (IDX && S.owner.toUpperCase() === 'FUSION' && !S.liveSearch) { /* instant, offline: bundled index of ~28k Fusion tables & views */
      var ids = idxSearch(term, view ? 'V' : 'T', 300); S.tables = ids.map(function (i) { return IDX.n[i]; });
      tree.innerHTML = ids.map(function (i) { return '<div class="sf-t" data-t="' + esc(IDX.n[i]) + '"><div class="sf-node">' + I.chev + I.table + '<span>' + esc(IDX.n[i]) + '</span><span class="sf-ty">' + esc(IDX.mods[IDX.m[i]]) + '</span></div><div class="sf-kids" hidden></div></div>'; }).join('') +
        '<div class="sf-note">' + (ids.length >= 300 ? 'First 300 shown. Keep typing to narrow it down. ' : ids.length + ' match' + (ids.length === 1 ? '' : 'es') + '. ') + '<a href="#" id="sf-live">Search live database</a> (custom objects)</div>';
      return;
    }
    if (!S.conn) { tree.innerHTML = '<div class="sf-note">Create a connection to browse Fusion tables.</div>'; return; }
    var sql = 'select ' + (view ? 'view_name' : 'table_name') + ' as object_name from all_' + (view ? 'views' : 'tables') + " where owner = '" + q(S.owner.toUpperCase()) + "'" + (term ? " and upper(" + (view ? 'view_name' : 'table_name') + ") like upper('%" + q(term) + "%')" : '') + ' order by 1';
    tree.innerHTML = '<div class="sf-note"><span class="sf-spin"></span> Loading…</div>';
    exec(sql, 0, 300).then(function (r) {
      if (!r.ok) { tree.innerHTML = '<div class="sf-err" style="padding:6px">' + esc(r.error) + '</div>'; return; }
      S.tables = r.rows.map(function (x) { return x[0]; });
      tree.innerHTML = S.tables.map(function (t) { return '<div class="sf-t" data-t="' + esc(t) + '"><div class="sf-node">' + I.chev + I.table + '<span>' + esc(t) + '</span></div><div class="sf-kids" hidden></div></div>'; }).join('') + (S.tables.length >= 300 ? '<div class="sf-note">Showing the first 300. Refine the search.</div>' : '') || '<div class="sf-note">No objects found.</div>';
    });
  }
  function setOwner(o) { S.owner = o || 'FUSION'; LS.setItem('sf.owner', S.owner); loadColsCache(); S.liveSearch = false; if (S.navTab === 'nav') loadTables(); toast('Schema: ' + S.owner); }
  function colsKey() { return 'sf.cols.' + ((S.conn && S.conn.podUrl) || '') + '|' + String(S.owner).toUpperCase(); }
  function loadColsCache() { var d = jget(colsKey(), {}) || {}; S.colsCache = d; S.liveCols = {}; Object.keys(d).forEach(function (k) { S.liveCols[k] = 1; }); }
  function saveColsCache() { var o = {}; Object.keys(S.liveCols || {}).slice(-300).forEach(function (k) { if (S.colsCache[k]) o[k] = S.colsCache[k]; }); jset(colsKey(), o); }
  function clearColsCache() { try { LS.removeItem(colsKey()); } catch (e) { } S.colsCache = {}; S.liveCols = {}; }
  function loadCols(t) {
    t = String(t).toUpperCase();
    if (S.colsCache[t]) return Promise.resolve(S.colsCache[t]);
    var fromStatic = function () { return staticCols(t).then(function (c) { if (c.length) S.colsCache[t] = c; return c; }); };
    if (!S.conn) return fromStatic();
    return exec("select column_name, data_type, data_length, nullable from all_tab_columns where owner = '" + q(S.owner.toUpperCase()) + "' and table_name = '" + q(t) + "' order by column_id", 0, 1000)
      .then(function (r) { if (r.ok && r.rows.length) { S.colsCache[t] = r.rows.map(function (x) { return { name: x[0], type: x[1], len: x[2], nullable: x[3] }; }); (S.liveCols = S.liveCols || {})[t] = 1; saveColsCache(); return S.colsCache[t]; } return fromStatic(); }, fromStatic);
  }
  function onTreeClick(e) {
    var node = e.target.closest('.sf-node'); if (!node) return; var wrap = node.parentNode; if (!wrap.classList.contains('sf-t')) { if (e.detail === 2 && node.dataset.col) ED.insert(node.dataset.col); return; }
    $$('.sf-node.sel').forEach(function (x) { x.classList.remove('sel'); }); node.classList.add('sel');
    var kids = $('.sf-kids', wrap), t = wrap.dataset.t;
    if (e.detail === 2) { ED.insert(S.owner.toUpperCase() === 'FUSION' ? t : S.owner + '.' + t); return; }
    if (!kids.hidden) { kids.hidden = true; node.classList.remove('open'); return; }
    node.classList.add('open'); kids.hidden = false; kids.innerHTML = '<div class="sf-note"><span class="sf-spin"></span></div>';
    loadCols(t).then(function (cols) { kids.innerHTML = cols.map(function (c) { return '<div class="sf-node" data-col="' + esc(c.name) + '">' + I.col + '<span>' + esc(c.name) + '</span><span class="sf-ty">' + esc(c.type) + (c.nullable === 'N' ? ' *' : '') + '</span></div>'; }).join(''); }).catch(function (er) { kids.innerHTML = '<div class="sf-err" style="padding:4px">' + esc(er.message) + '</div>'; });
  }
  function onTreeCtx(e) {
    var w = e.target.closest('.sf-t'); if (!w) return; e.preventDefault(); var t = w.dataset.t;
    menu(e.clientX, e.clientY, [
      ['Select first 100 rows', function () { ED.set('select * from ' + t + '\nfetch first 100 rows only'); run(false); }],
      ['Generate SELECT with columns', function () { loadCols(t).then(function (c) { newWs('select ' + c.map(function (x) { return x.name; }).join(',\n       ') + '\nfrom ' + t); ED.set(curWs().sql); }); }],
      ['Count rows', function () { ED.set('select count(*) as row_count from ' + t); run(false); }],
      ['Insert name in editor', function () { ED.insert(t); }], ['Copy name', function () { navigator.clipboard.writeText(t); toast('Copied'); }]
    ]);
  }

  /* ------------------------------------------------------------ connections */
  function loadConns() { return api('conn_list').then(function (r) { if (r.ok) { S.conns = r.connections || []; S.redirectUri = r.redirectUri; S.user = r.user; var id = +LS.getItem('sf.conn'); S.conn = S.conns.filter(function (c) { return c.id === id; })[0] || S.conns[0] || null; loadColsCache(); } updateChip(); }); }
  function updateChip() { $('#sf-chipname').textContent = S.conn ? S.conn.name : 'No connection'; $('#sf-dot').className = 'sf-dot' + (S.conn ? (S.conn.authType === 'SSO' && !S.conn.signedIn ? ' warn' : ' on') : ''); $('#sf-uname').textContent = S.user && S.user !== 'you' ? S.user : ''; }
  function selectConn(id) { S.conn = S.conns.filter(function (c) { return c.id === +id; })[0] || null; if (S.conn) LS.setItem('sf.conn', S.conn.id); loadColsCache(); updateChip(); setStatus(); if (S.navTab === 'nav') { fillConnSelect(); loadTables(); } }
  function openConnections(editId) {
    var cur = editId === -1 ? {} : (S.conns.filter(function (c) { return c.id === editId; })[0] || S.conn || {});
    var f = function (id, label, v, ph, type, cls) { return '<div class="' + (cls || '') + '"><label>' + label + '</label><div class="sf-field"><input id="c-' + id + '" type="' + (type || 'text') + '" value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '" autocomplete="' + (type === 'password' ? 'new-password' : 'off') + '"></div></div>'; };
    var h = '<h2>' + (cur.id ? 'Edit connection' : 'Create connection') + '</h2><div class="bd">' +
      f('name', 'Connection name', cur.name, 'My Fusion pod') + f('pod', 'Fusion pod URL (https, no slash at the end)', cur.podUrl, 'https://abcd.fa.us2.oraclecloud.com') +
      '<div class="full"><label>Authentication method</label><input type="hidden" id="c-auth" value="BASIC"><div class="c-radios">' +
      '<label><input type="radio" name="c-authr" value="BASIC"> Local <span>Fusion username and password</span></label>' +
      '<label><input type="radio" name="c-authr" value="SSO"> SSO <span>sign in in your browser (beta)</span></label>' +
      '<label><input type="radio" name="c-authr" value="OAUTH"> OAuth <span>your admin registers an app</span></label></div></div>' +
      f('user', 'Fusion username', cur.username, 'you@company.com', 'text', 'c-userf') + '<div class="c-basic">' + f('pw', 'Password' + (cur.hasPassword ? ' (saved, leave blank to keep)' : ''), '', '', 'password') + '</div><div class="c-oauth"></div>' +
      '<div class="c-oauth full">' + f('idd', 'Identity domain URL (your Fusion admin gives you this)', String(cur.authzUrl || '').replace(/\/oauth2\/v1\/authorize.*$/, ''), 'https://idcs-xxxx.identity.oraclecloud.com') + '</div>' +
      '<div class="c-oauth">' + f('cid', 'Client ID', cur.clientId, '') + '</div><div class="c-oauth">' + f('csec', 'Client secret (leave blank to keep)', '', '', 'password') + '</div>' +
      '<div class="c-oauth">' + f('az', 'Authorize URL', cur.authzUrl, 'https://idcs-xxxx.identity.oraclecloud.com/oauth2/v1/authorize') + '</div><div class="c-oauth">' + f('tk', 'Token URL', cur.tokenUrl, 'https://idcs-xxxx.identity.oraclecloud.com/oauth2/v1/token') + '</div>' +
      '<div class="c-oauth full">' + f('sc', 'Scope', cur.scope, 'urn:opc:resource:fa:instanceid=XXXXurn:opc:resource:consumer::all offline_access') + '</div>' +
      '<div class="c-oauth full hint">Register this <b>Redirect URI</b> in your Fusion identity domain confidential app: <code>' + esc(S.redirectUri || '(set in SF_CONFIG)') + '</code></div>' +
      '<div class="c-sso full sso-box">' +
      '<div class="sso-one">Click <b>Check connection</b>. A sign-in window opens. Sign in there the way you normally do, and you are connected. <b>The very first time</b>, also click the <b>Fusion token</b> bookmark on the pod page (shown below), or add the small <a href="https://github.com/pvsairam/OFSD/tree/main/extension" target="_blank" rel="noopener">Chrome and Edge helper</a>. After that, signing in is automatic. <span class="sso-state" id="c-sso-state"></span></div>' +
      '<details class="sso-more"' + (cur.signInPath ? '' : ' open') + '><summary>First sign-in: bookmark or paste a token (no helper needed)</summary>' +
      '<div class="sso-fb">1. <button class="sf-btn sm" id="c-sso-open" type="button">Open my pod</button> and sign in.<br>' +
      '2. On the pod page, click the <b>Fusion token</b> bookmark. First time only: drag this button to your bookmarks bar <a class="sf-btn sm sso-bm" id="c-sso-bm" href="#" title="Drag me to your bookmarks bar">Fusion token</a> or <button class="sf-btn sm" id="c-sso-copy" type="button">copy the bookmark code</button>.<br>' +
      '3. A window opens here and signs you in. Or paste the code the bookmark copied here:</div>' +
      '<div class="sf-field" style="height:auto;padding:6px 10px"><textarea id="c-sso-tok" rows="3" spellcheck="false" placeholder="Starts with sf1:"></textarea></div><button class="sf-btn sm" id="c-sso-use" type="button" style="margin-top:8px">Use this token</button></details></div>' +
      '<details class="full c-adv"' + ((cur.folderPath || cur.sessionSetup) ? ' open' : '') + '><summary>Advanced (most people can skip this)</summary>' +
      '<label>Folder for the two helper files. Leave empty to use /~YOUR_USERNAME/FusionSQL. Fill it in only if you cannot write there.</label><div class="sf-field"><input id="c-fp" value="' + esc(cur.folderPath || '') + '" placeholder="/~YOUR_USERNAME/FusionSQL  or  /Custom/FusionSQL"></div>' +
      '<label style="margin-top:10px;display:block">Session setup. Runs before every query, for example a multi-org context. Only MO_GLOBAL and FND_GLOBAL calls with plain text or number values are accepted. End each with a semicolon. Press Check connection again after you change it.</label><div class="sf-field"><textarea id="c-ss" rows="3" spellcheck="false" placeholder="MO_GLOBAL.INIT(\'your security context name\');">' + esc(cur.sessionSetup || '') + '</textarea></div></details>' +
      '<div class="full hint" id="c-msg"></div></div>' +
      '<div class="ft"><button class="sf-btn sm" id="c-del">Delete</button><span class="sf-sp"></span><button class="sf-btn" id="c-cancel">Cancel</button><button class="sf-btn c-oauth" id="c-sign">Sign in with Fusion</button><button class="sf-btn" id="c-test" title="Checks the sign-in and your pod. Installs the two helper files if they are missing">Check connection</button><button class="sf-btn pri" id="c-go">' + (cur.id ? 'Save' : 'Create Connection') + '</button></div>';
    var bg = modal(h, function (bg) {
      var id = cur.id || null; if (!id) $('#c-del').style.display = 'none';
      function vis() { var v = $('#c-auth').value; $$('.c-basic', bg).forEach(function (x) { x.style.display = v === 'BASIC' ? '' : 'none'; }); $$('.c-oauth', bg).forEach(function (x) { x.style.display = v === 'OAUTH' ? '' : 'none'; }); $$('.c-sso', bg).forEach(function (x) { x.style.display = v === 'SSO' ? '' : 'none'; }); $$('.c-userf', bg).forEach(function (x) { x.style.display = v === 'SSO' ? 'none' : ''; }); }
      function setAuth(v) { $('#c-auth').value = v; $$('[name=c-authr]', bg).forEach(function (r) { r.checked = r.value === v; }); vis(); }
      $$('[name=c-authr]', bg).forEach(function (r) { r.onchange = function () { setAuth(r.value); }; });
      setAuth(cur.authType || 'BASIC');
      function say(t, bad) { var m = $('#c-msg'); m.style.whiteSpace = 'pre-wrap'; m.style.color = bad ? 'var(--sf-err)' : 'var(--sf-ok)'; m.textContent = t; }
      function fail(e) { if (e && e.message) say(e.message, true); else if (typeof e === 'string' && e) say(e, true); }
      function payload() {
        var g = function (k) { return $('#c-' + k).value.trim(); }, v = $('#c-auth').value, cc = S.conns.filter(function (x) { return x.id === id; })[0] || {};
        /* SSO: the user name comes from the sign-in token, so keep what is saved. Password and client secret only when they are used. */
        return { conn: id, name: g('name'), podUrl: g('pod'), authType: v, mode: 'HELPER', folderPath: g('fp'), sessionSetup: ($('#c-ss').value || '').trim(), username: v === 'SSO' ? (cc.username || '') : g('user'), password: v === 'BASIC' ? $('#c-pw').value : '', clientId: g('cid'), clientSecret: v === 'OAUTH' ? $('#c-csec').value : '', authzUrl: g('az'), tokenUrl: g('tk'), scope: g('sc') };
      }
      function save() { var p = payload(); if (!p.name || !/^https:\/\//.test(p.podUrl)) { say('Name and an https:// pod URL are required', true); return Promise.reject(); } return api('conn_save', p).then(function (r) { if (!r.ok) { say(r.error, true); throw 0; } id = r.id; return loadConns(); }); }
      $('#c-idd').oninput = function () { var b = this.value.trim().replace(/\/+$/, ''); $('#c-az').value = b ? b + '/oauth2/v1/authorize' : ''; $('#c-tk').value = b ? b + '/oauth2/v1/token' : ''; };
      $('#c-cancel').onclick = function () { bg.remove(); };
      $('#c-go').onclick = function () { save().then(function () { selectConn(id); bg.remove(); toast('Connected to ' + S.conn.name); }).catch(fail); };
      $('#c-del').onclick = function () { if (id && confirm('Delete this connection?')) api('conn_delete', { conn: id }).then(function () { bg.remove(); return loadConns(); }).then(function () { selectConn(S.conn && S.conn.id); }).catch(fail); };
      $('#c-test').onclick = function () {
        var keepId = S.conn && S.conn.id, win = null, sso = $('#c-auth').value === 'SSO';
        /* open the sign-in tab right now, while the click still counts, and point it at the pod afterwards */
        if (sso) win = preOpenSignIn();
        say('Checking your setup...');
        function show(r) {
          var m = $('#c-msg'); m.style.whiteSpace = 'pre-wrap'; m.style.color = r.ok ? 'var(--sf-ok)' : 'var(--sf-err)';
          m.textContent = r.ok ? '\u2714 The connection works. Connected in ' + r.ms + ' ms. Fusion user ' + ((r.rows[0] && r.rows[0][1]) || 'ok') + '\n' + traceText(r.trace)
            : '\u2716 ' + (r.code === 'sso-required' ? 'You are not signed in yet. Click Check connection and sign in on the pod tab.' : r.error);
        }
        function waitForSignIn(c) {
          return new Promise(function (resolve, reject) {
            var t0 = Date.now(), url = signInUrlFor(c);
            var opened = !!openSignIn(url, win), hinted = false;
            say(opened ? 'The sign-in window is open. Sign in there. This page carries on by itself when you are done.' : 'Your browser blocked the sign-in window. Allow pop-ups for this page, or click Open my pod under No helper, and try again.', !opened);
            var poll = setInterval(function () {
              if (!document.body.contains(bg)) { clearInterval(poll); return reject(0); }
              if (!hinted && Date.now() - t0 > 25000) { hinted = true; say('Still waiting. If nothing happens after you sign in, the helper may not be added yet. Use the How to add it link above, or the bookmark under No helper.'); }
              if (Date.now() - t0 > 10 * 60 * 1000) { clearInterval(poll); say('Stopped waiting for the sign-in. Click Check connection to try again.', true); return reject(0); }
              refreshConns().then(function () { var n = S.conns.filter(function (x) { return x.id === id; })[0]; if (n && n.signedIn) { clearInterval(poll); resolve(n); } });
            }, 2500);
          });
        }
        save().then(function () {
          var c = S.conns.filter(function (x) { return x.id === id; })[0];
          if (c.authType !== 'SSO') return c;
          if (c.signedIn) { try { if (win) win.close(); } catch (e) { } return c; }
          return waitForSignIn(c);
        }).then(function (c) {
          say('Checking your setup...');
          S.conn = c;
          function probe() { return exec("select 'SUCCESS' as CONNECTION_STATUS, user as DB_USER, sysdate as SERVER_DATE from dual", 0, 1); }
          return probe().then(function (r) {
            if (r.ok || r.code !== 'helper-missing') return r;
            say('Installing the two helper files on your pod. This takes about 10 seconds...');
            return api('helper_install', { conn: id, appOrigin: location.origin }).then(function (h) {
              if (!h.ok) return { ok: false, error: h.error || 'The helper install failed' };
              return loadConns().then(function () { S.conn = S.conns.filter(function (x) { return x.id === id; })[0]; return probe(); });
            });
          }).then(function (r) {
            S.conn = S.conns.filter(function (x) { return x.id === keepId; })[0] || S.conns[0] || null; show(r);
            /* SSO: signed in and working, so the connection is ready. Select it and close the form. */
            if (r.ok && sso) { selectConn(id); setTimeout(function () { if (document.body.contains(bg)) bg.remove(); toast('Connected to ' + (S.conn && S.conn.name)); }, 1300); }
          });
        }).catch(fail);
      };
      /* browser sign-in (SSO): the bookmark reads a short-lived token on the pod page, a tab opens here and saves it */
      var bm = $('#c-sso-bm'); bm.setAttribute('href', ssoBookmarklet()); bm.onclick = function (e) { e.preventDefault(); toast('Drag this button to your bookmarks bar. Do not click it here.'); };
      function ssoState() { var c = S.conns.filter(function (x) { return x.id === id; })[0], el = $('#c-sso-state'); if (!el) return; if (!c || !c.signedIn) { el.textContent = 'Not signed in yet.'; el.className = 'sso-state'; } else { el.textContent = '\u2714 Signed in as ' + (c.username || 'your Fusion user') + '. Good for about ' + Math.max(1, Math.round((c.expiresIn || 0) / 60)) + ' minutes.'; el.className = 'sso-state ok'; } }
      ssoState();
      var poll = setInterval(function () { if (!document.body.contains(bg)) return clearInterval(poll); if (id && $('#c-auth').value === 'SSO') refreshConns().then(ssoState); }, 4000);
      $('#c-sso-open').onclick = function () { save().then(function () { openSignIn(podSignInUrl(payload().podUrl)); say('Sign in on the pod tab. Then click the Fusion token bookmark there.'); }).catch(fail); };
      $('#c-sso-copy').onclick = function () { copyText(ssoBookmarklet()); toast('Bookmark code copied. Make a new bookmark and paste it as the address (URL).'); };
      $('#c-sso-use').onclick = function () { save().then(function () { return ssoUseCode($('#c-sso-tok').value, id); }).then(function () { say('Signed in.'); return refreshConns(); }).then(ssoState).catch(fail); };
      $('#c-sign').onclick = function () { save().then(function () { persist(); return api('oauth_url', { conn: id }); }).then(function (r) { if (!r.ok) return say(r.error, true); if (DEMO) return say('Demo mode: would redirect to Fusion sign-in'); LS.setItem('sf.conn', id); location.href = r.url; }).catch(fail); };
    });
  }

  /* ------------------------------------------------------------ browser sign-in (SSO) */
  /* The bookmark runs on the user's own signed-in Fusion page. There it may call the pod's own two endpoints (anticsrf, then tokenrelay)
     and gets a short-lived token. It copies the token as a code and opens this app with the code in the address after the # sign,
     which browsers never send to a server. */
  function ssoBookmarklet() {
    /* Runs on the pod page. When the app opened that window, the token goes straight back to the app with postMessage. Otherwise the
       app is opened with the token in the address (the part after #), using the address of this app session so you stay signed in. */
    var appUrl = (location.origin + location.pathname + location.search).replace(/'/g, ''), appOrigin = location.origin;
    var js = "(async function(){try{var o=location.origin,H={credentials:'include',headers:{Accept:'application/json'}};" +
      "var a=await fetch(o+'/fscmRestApi/anticsrf',H),at=await a.text(),x='';try{var j=JSON.parse(at);x=j.xsrftoken||j.token||j.value||'';}catch(e){x=at.trim();}" +
      "if(!x)x=a.headers.get('X-XSRF-TOKEN')||'';" +
      "var r=await fetch(o+'/fscmRestApi/tokenrelay',{credentials:'include',headers:{Accept:'application/json','X-XSRF-TOKEN':x}});" +
      "var tj=await r.json(),g=function(k){for(var n in tj){if(n.toLowerCase().replace(/_/g,'')===k)return tj[n];}},t=g('accesstoken');" +
      "if(!t)throw new Error('The pod sent no token. Are you signed in on this page?');" +
      "var m={o:o,p:g('principal')||'',e:g('expiresin')||0,t:t};" +
      "if(window.opener&&!window.opener.closed){window.opener.postMessage({fsd:'sso',data:m},'" + appOrigin + "');window.close();return;}" +
      "var d=btoa(unescape(encodeURIComponent(JSON.stringify(m)))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');" +
      "try{await navigator.clipboard.writeText('sf1:'+d);}catch(e){}" +
      "var w=window.open('" + appUrl + "#sso='+d,'_blank');if(!w)alert('The sign-in code is copied. Go back to Fusion SQL Developer and paste it.');" +
      "}catch(e){alert('Fusion token failed: '+e.message);}})();";
    return 'javascript:' + js;
  }
  /* the sign-in opens in its own window, not a tab */
  function signInFeatures() { var w = 1000, h = 780; return 'popup=yes,width=' + w + ',height=' + h + ',left=' + Math.max(0, Math.round((screen.width - w) / 2)) + ',top=' + Math.max(0, Math.round((screen.height - h) / 3)); }
  function preOpenSignIn() { try { return window.open('about:blank', 'fsd-signin', signInFeatures()); } catch (e) { return null; } }
  function openSignIn(url, w) { if (w && !w.closed) { w.location.href = url; return w; } try { return window.open(url, 'fsd-signin', signInFeatures()); } catch (e) { return null; } }
  function signInUrlFor(c) {
    if (c && c.signInPath) {
      /* the sign-in page report, shown by the BI Publisher viewer. Its script posts the token back to this app window */
      return String(c.podUrl).replace(/\/+$/, '') + '/xmlpserver' + c.signInPath.split('/').map(encodeURIComponent).join('/').replace(/%7E/g, '~') +
        '?_xdo=' + encodeURIComponent(c.signInPath) + '&_xt=Default&_xf=html&_xmode=4&_xautorun=true';
    }
    return podSignInUrl(c.podUrl);
  }
  function podSignInUrl(podUrl) { return String(podUrl).replace(/\/+$/, '') + '/#fsd=' + encodeURIComponent(location.origin + location.pathname + location.search); }
  function b64uDecode(t) { t = String(t).replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return decodeURIComponent(escape(atob(t))); }
  function jwtClaims(t) { try { return JSON.parse(b64uDecode(String(t).split('.')[1])); } catch (e) { return {}; } }
  function refreshConns() {
    return api('conn_list').then(function (r) {
      if (!r.ok) return;
      var keep = S.conn && S.conn.id; S.conns = r.connections || [];
      S.conn = S.conns.filter(function (c) { return c.id === keep; })[0] || S.conns[0] || null; updateChip();
    });
  }
  /* d = {o: pod address, p: user name, e: seconds it lasts, t: the token}; saves it on the matching browser sign-in connection */
  function ssoSaveToken(d, preferId) {
    var o = String(d.o || '').replace(/\/+$/, '').toLowerCase();
    var list = S.conns.filter(function (c) { return c.authType === 'SSO' && String(c.podUrl).replace(/\/+$/, '').toLowerCase() === o; });
    var c = list.filter(function (x) { return x.id === preferId; })[0] || list.filter(function (x) { return S.conn && x.id === S.conn.id; })[0] || list[0];
    if (!c) return Promise.reject(new Error('There is no Browser sign-in connection for ' + d.o + ' yet. Add one first, then try again.'));
    var cl = jwtClaims(d.t), exp = +d.e || (cl.exp ? cl.exp - Math.floor(Date.now() / 1000) : 0);
    return api('sso_save', { conn: c.id, principal: d.p || cl.prn || cl.sub || '', expiresIn: exp > 0 ? exp : 3000, origin: d.o }, d.t).then(function (r) { if (!r.ok) throw new Error(r.error || 'Could not save the token'); return c; });
  }
  /* accepts the sf1: code from the bookmark, or a bare token */
  function ssoUseCode(text, preferId) {
    text = String(text || '').trim(); if (!text) return Promise.reject(new Error('Paste the code first.'));
    var d;
    try {
      if (/^sf1:/.test(text)) d = JSON.parse(b64uDecode(text.slice(4)));
      else if (/^[\w-]+\.[\w-]+\.[\w-]*$/.test(text)) { var c0 = S.conns.filter(function (x) { return x.id === preferId; })[0]; d = { o: c0 ? c0.podUrl : '', p: '', e: 0, t: text }; }
      else throw 0;
    } catch (e) { return Promise.reject(new Error('That is not a sign-in code. It should start with sf1: or be a token with two dots in it.')); }
    return ssoSaveToken(d, preferId);
  }
  /* the pod page (bookmark or helper) sends the token here when this app opened that window */
  function onSsoMessage(ev) {
    var m = ev.data; if (!m || m.fsd !== 'sso' || !m.data || typeof m.data.t !== 'string') return;
    if (ev.origin !== m.data.o) return;   // the token has to come from the pod page that it names
    ssoSaveToken(m.data).then(function (c) {
      toast('Signed in to Fusion');
      try { ev.source.postMessage({ fsd: 'ok' }, ev.origin); } catch (e) { }
      return refreshConns();
    }).catch(function (e) {
      try { ev.source.postMessage({ fsd: 'fail', error: e.message }, ev.origin); } catch (x) { }
      ssoFail(e.message);
    });
  }
  function finishSSOFromHash() {
    var m = /^#sso=([A-Za-z0-9_-]+)/.exec(location.hash); if (!m) return false;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    toast('Signing you in to Fusion...');
    var d; try { d = JSON.parse(b64uDecode(m[1])); } catch (e) { ssoFail('The sign-in code could not be read. Click the bookmark again.'); return true; }
    ssoSaveToken(d).then(function (c) {
      toast('Signed in to Fusion');
      return refreshConns().then(function () { selectConn(c.id); toast('Signed in to Fusion.'); setTimeout(function () { try { window.close(); } catch (e) { } }, 1200); });
    }).catch(function (e) { ssoFail(e.message); });
    return true;
  }
  function ssoFail(msg) {
    modal('<h2>Fusion sign-in failed</h2><div class="bd"><div class="full sf-err">' + esc(msg) + '</div></div><div class="ft"><button class="sf-btn pri" onclick="this.closest(\'.sf-modal-bg\').remove()">Close</button></div>');
  }
  /* shown when a query finds that the short browser sign-in has run out */
  function offerSso() {
    return new Promise(function (resolve) {
      var c = S.conn; if (!c) return resolve(false);
      var bg = modal('<h2>Signing in to Fusion again</h2><div class="bd"><div class="full">Your sign-in for <b>' + esc(c.name) + '</b> has run out. A sign-in window is opening. Sign in there if it asks. This box closes by itself and your query runs again.</div>' +
        '<div class="full hint">Window did not open? Click Open my pod. No helper installed? Click the <b>Fusion token</b> bookmark on the pod page.</div></div>' +
        '<div class="ft"><button class="sf-btn" id="s-no">Cancel</button><button class="sf-btn" id="s-set">Sign-in help</button><button class="sf-btn pri" id="s-open">Open my pod</button></div>');
      var url = signInUrlFor(c), done = false, t0 = Date.now(), poll;
      openSignIn(url);
      function finish(v) { if (done) return; done = true; clearInterval(poll); bg.remove(); resolve(v); }
      $('#s-no').onclick = function () { finish(false); };
      $('#s-set').onclick = function () { finish(false); openConnections(c.id); };
      $('#s-open').onclick = function () { openSignIn(url); };
      poll = setInterval(function () {
        if (!document.body.contains(bg) || Date.now() - t0 > 10 * 60 * 1000) return finish(false);
        refreshConns().then(function () { var n = S.conns.filter(function (x) { return x.id === c.id; })[0]; if (n && n.signedIn) { toast('Signed in to Fusion. Running your query again.'); finish(true); } });
      }, 2500);
    });
  }

  function finishOAuthFromHash() {
    var m = /^#oauth=([0-9a-f]+)/.exec(location.hash); if (!m) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    toast('Finishing Fusion sign-in...');
    api('oauth_finish', { state: m[1] }).then(function (r) {
      if (r && r.ok) { toast('Signed in with Fusion'); return loadConns().then(function () { updateChip(); if (S.navTab === 'nav') { fillConnSelect(); loadTables(); } }); }
      modal('<h2>Fusion sign-in failed</h2><div class="bd"><div class="full sf-err">' + esc((r && r.error) || 'Unknown error') + '</div><div class="full hint">Check the client ID, secret, scope and redirect URI with your Fusion admin.</div></div><div class="ft"><button class="sf-btn pri" onclick="this.closest(\'.sf-modal-bg\').remove()">Close</button></div>');
    });
  }

  /* ------------------------------------------------------------ help */
  function showHelp() {
    modal('<h2>Keyboard shortcuts &amp; tips</h2><div class="bd"><div class="full"><table class="sf-hist"><tbody>' +
      [['Ctrl + Enter', 'Run statement at cursor / selection'], ['F5', 'Run script (all statements)'], ['Ctrl + Shift + F', 'Format SQL'], ['Ctrl + S', 'Save the worksheet online, to My scripts'], ['Alt + T', 'New worksheet'], ['Click, Shift+click, drag', 'Select cells in the results (row numbers select whole rows)'], ['Ctrl + C', 'Copy the selected cells (Ctrl+Shift+C adds column names)'], ['Ctrl + A', 'Select every cell in the results'], ['Right-click a cell', 'Copy menu'], ['Ctrl + Space', 'Autocomplete (keywords, functions, tables, columns)'], ['Ctrl + F / H', 'Find / replace'], ['Double-click table', 'Insert name in editor'], ['Right-click table', 'Select 100 rows, generate SELECT, count'], ['Double-click cell', 'Copy cell value'], [':name', 'Bind variable. You are asked for the value.']].map(function (r) { return '<tr><td><code>' + r[0] + '</code></td><td>' + r[1] + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="full hint">Fusion is queried through a BI Publisher data model, so statements are <b>read-only SELECT / WITH</b>. Results are fetched in pages (see the Rows box). Your worksheets autosave in this browser as you type (a small note appears at the top). Ctrl+S saves the worksheet online to My scripts, next to Snippets, so it is kept in the database. Query history and snippets are also in the database. A worksheet can be downloaded as a .sql file from the download menu. This project is community-built and not affiliated with or endorsed by Oracle.</div></div><div class="ft"><button class="sf-btn pri" onclick="this.closest(\'.sf-modal-bg\').remove()">Close</button></div>');
  }

  /* ------------------------------------------------------------ shortcuts */
  function shortcut(e) {
    var c = e.ctrlKey || e.metaKey;
    if (c && e.key === 'Enter') { e.preventDefault(); run(false); }
    else if (e.key === 'F5') { e.preventDefault(); run(true); }
    else if (c && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); formatEditor(); }
    else if (c && e.key.toLowerCase() === 's') { e.preventDefault(); saveScript(); }
  }

  /* ------------------------------------------------------------ splitters */
  function drag(handle, cb) { handle.addEventListener('mousedown', function (e) { e.preventDefault(); var mv = function (ev) { cb(ev); if (ED) ED.layout(); }; var up = function () { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); document.body.style.userSelect = ''; }; document.body.style.userSelect = 'none'; document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); }); }

  /* ------------------------------------------------------------ boot */
  function boot() {
    /* In APEX this file is loaded on every page (login, error pages...). Only draw the worksheet on page 1. */
    if (!DEMO && window.$v && String($v('pFlowStepId')) !== '1') return;
    document.documentElement.classList.add('sf-fs'); document.body.classList.add('sf-fs');
    var root = document.getElementById('sf-root'); if (!root) { root = document.createElement('div'); root.id = 'sf-root'; document.body.appendChild(root); }
    build(root); root.classList.toggle('sf-dark', S.theme === 'dark');
    renderToolbar(); renderTabs(); renderResult(); renderLog(); renderRbar(); setStatus('Ready');
    $('#sf-toolbar').addEventListener('click', onToolbar);
    $('#sf-toolbar').addEventListener('change', function (e) { if (e.target.id === 'sf-rows') { var n = parseInt(String(e.target.value).replace(/[^0-9]/g, ''), 10); if (!(n >= 1)) { toast('Enter a number of rows, for example 100'); n = S.pageSize; } else if (n > 1000000) { toast('Maximum is 1,000,000 rows'); } setPage(n); } });
    $('#sf-toolbar').addEventListener('keydown', function (e) { if (e.target.id === 'sf-rows' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
    $('#sf-toolbar').addEventListener('change', function (e) { if (e.target.id === 'sf-wsname') { curWs().name = e.target.value || 'Worksheet'; renderTabs(); persist(); } });
    $('#sf-wstabs').addEventListener('click', function (e) { var x = e.target.closest('[data-x]'); if (x) return closeWs(x.dataset.x); if (e.target.id === 'sf-wadd') return newWs(); var t = e.target.closest('[data-id]'); if (t) switchWs(t.dataset.id); });
    $('#sf-wstabs').addEventListener('dblclick', function (e) { var t = e.target.closest('[data-id]'); if (t) { var n = prompt('Rename worksheet', curWs().name); if (n) { curWs().name = n; renderTabs(); persist(); } } });
    $('#sf-rtabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-p]'); if (b) showPane(b.dataset.p); });
    $('#p-res').addEventListener('scroll', onGridScroll, { passive: true }); $('#p-res').addEventListener('mousedown', onGridDown); $('#p-res').addEventListener('mouseover', onGridOver); $('#p-res').addEventListener('contextmenu', onGridMenu);
    document.addEventListener('mouseup', function () { if (G) G.drag = false; }); document.addEventListener('mousedown', function (e) { S.gridFocus = !!(e.target.closest && e.target.closest('#p-res')); }, true); document.addEventListener('keydown', onGridKey);
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's' && !e.defaultPrevented) { e.preventDefault(); saveScript(); } }); $('#sf-rbody').addEventListener('click', onResultsClick); $('#sf-rbody').addEventListener('dblclick', onResultsDbl); $('#sf-rbody').addEventListener('mousedown', onResize);
    $('#sf-rbar').addEventListener('click', onResultsClick);
    $('#sf-rbar').addEventListener('input', function (e) { if (e.target.id === 'sf-filter') { S.filter = e.target.value; clearTimeout(S.ft); S.ft = setTimeout(function () { renderResult(); }, 180); } });
    $('#sf-navbody').addEventListener('click', function (e) {
      if (e.target.id === 'sf-live') { e.preventDefault(); if (requireConn()) { S.liveSearch = true; loadTables(); } return; }
      if (e.target.closest('#sf-nref')) { clearColsCache(); S.liveSearch = false; loadTables(); }
      else if (e.target.closest('#sf-nmore')) { var r = e.target.getBoundingClientRect(); menu(r.left, r.bottom, [['Collapse all', function () { $$('.sf-kids').forEach(function (k) { k.hidden = true; }); $$('.sf-node.open').forEach(function (n) { n.classList.remove('open'); }); }], '-', ['Schema (default is FUSION)', function () { }], [(S.owner === 'FUSION' ? '\u2713  ' : '      ') + 'FUSION', function () { setOwner('FUSION'); }], [(S.owner === 'FUSION_RO' ? '\u2713  ' : '      ') + 'FUSION_RO', function () { setOwner('FUSION_RO'); }], [(['FUSION', 'FUSION_RO'].indexOf(S.owner) < 0 ? '\u2713  ' : '      ') + 'Other\u2026', function () { var o = prompt('Schema / owner name', S.owner); if (o && o.trim()) setOwner(o.trim().toUpperCase()); }]]); }
      else if (e.target.id === 'sf-snadd') { var t = prompt('Snippet title'); if (t) api('snip_save', { title: t }, ED.get()).then(function () { renderNav('snip'); }); }
      else if (e.target.dataset.delsc) { e.stopPropagation(); if (confirm('Delete this saved script?')) { var did = +e.target.dataset.delsc; api('script_delete', { conn: did }).then(function () { S.ws.forEach(function (w) { if (w.scriptId === did) { delete w.scriptId; } }); renderTabs(); persist(); loadScripts(); }); } }
      else if (e.target.closest('[data-sc]')) { openScript(+e.target.closest('[data-sc]').dataset.sc); }
      else if (e.target.dataset.del) { e.stopPropagation(); api('snip_delete', { conn: +e.target.dataset.del }).then(function () { renderNav('snip'); }); }
      else { var sn = e.target.closest('[data-s]'); if (sn) { var k = sn.dataset.s, body = k[0] === 'b' ? snippets[+k.slice(1)][1] : S.mine.filter(function (x) { return x.id === +k.slice(1); })[0].body; ED.insert(body); ED.focus(); return; } var hh = e.target.closest('[data-hh]'); if (hh && e.detail === 2) { ED.set(S.hist[+hh.dataset.hh].sql); return; } onTreeClick(e); }
    });
    $('#sf-navbody').addEventListener('contextmenu', onTreeCtx);
    $('#sf-navbody').addEventListener('change', function (e) {
      if (e.target.id === 'sf-conn-sel') { if (e.target.value === '__new') { fillConnSelect(); openConnections(); } else selectConn(e.target.value); }
      else if (e.target.id === 'sf-otype') { S.objType = e.target.value; LS.setItem('sf.objType', S.objType); loadTables(); }
      else if (e.target.id === 'sf-owner') { S.owner = e.target.value.trim() || 'FUSION'; LS.setItem('sf.owner', S.owner); loadColsCache(); S.liveSearch = false; loadTables(); }
    });
    $('#sf-navbody').addEventListener('input', function (e) { if (e.target.id === 'sf-nsearch') { clearTimeout(boot._t); boot._t = setTimeout(function () { S.liveSearch = false; loadTables(); }, 60); } });
    $('#sf-navbody').addEventListener('keydown', function (e) { if (e.target.id === 'sf-nsearch' && e.key === 'Enter') loadTables(); });
    $$('.sf-navtabs button').forEach(function (b) { b.onclick = function () { renderNav(b.dataset.t); }; });
    if (LS.getItem('sf.nav') !== '1') $('#sf-nav').classList.add('sf-collapsed');
    $('#sf-burger').onclick = function () { var c = $('#sf-nav').classList.toggle('sf-collapsed'); LS.setItem('sf.nav', c ? '0' : '1'); setTimeout(function () { ED && ED.layout(); }, 50); };
    $('#sf-help').onclick = showHelp; $('#sf-chip').onclick = function (e) {
      var r = e.currentTarget.getBoundingClientRect(), items = S.conns.map(function (c) { return [(S.conn && S.conn.id === c.id ? '\u2713  ' : '      ') + c.name, function () { selectConn(c.id); toast('Using ' + c.name); }]; });
      if (items.length) items.push('-');
      if (S.conn) items.push(['Edit connection\u2026', function () { openConnections(S.conn.id); }]);
      items.push(['Add connection\u2026', function () { openConnections(-1); }]);
      menu(r.left, r.bottom, items);
    }; $('#sf-usr').onclick = function (e) { var r = e.currentTarget.getBoundingClientRect(); menu(r.left, r.bottom, [['Theme: ' + (S.theme === 'dark' ? 'Light' : 'Dark'), function () { setTheme(S.theme === 'dark' ? 'light' : 'dark'); }], ['Keyboard shortcuts', showHelp]]); };
    $('#sf-gsearch').addEventListener('keydown', function (e) { if (e.key === 'Enter') { renderNav('nav'); setTimeout(function () { $('#sf-nsearch').value = e.target.value; S.liveSearch = false; loadTables(); }, 0); } });
    drag($('#sf-vs'), function (e) { $('#sf-nav').style.width = Math.max(160, Math.min(600, e.clientX - 6)) + 'px'; });
    drag($('#sf-hs'), function (e) { var wk = $('#sf-work').getBoundingClientRect(), top = $('#sf-editor-wrap').getBoundingClientRect().top; var h = Math.max(80, Math.min(wk.bottom - top - 140, e.clientY - top)); $('#sf-editor-wrap').style.flex = '0 0 ' + h + 'px'; $('#sf-results').style.flex = '1 1 auto'; });
    document.addEventListener('keydown', function (e) { if (!ED || ED.type === 'mo') { if (e.key === 'Escape') $$('.sf-menu').forEach(function (m) { m.remove(); }); return; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var mb = $$('.sf-modal-bg'); if (mb.length) mb[mb.length - 1].remove(); } });
    renderNav('nav');
    loadIndex().then(function () { if (S.navTab === 'nav') loadTables(); });
    initEditor().then(function () { ED.layout(); ED.focus(); });
    window.addEventListener('message', onSsoMessage);
    loadConns().then(function () { renderNav('nav'); finishOAuthFromHash(); var sso = finishSSOFromHash(); if (!S.conn && !sso && location.hash.indexOf('#oauth=') !== 0) setTimeout(function () { openConnections(); }, 400); setStatus('Ready'); });
    setInterval(function () { if (S.conn && S.conn.authType === 'SSO') refreshConns(); }, 60000);
    window.SF = { state: S, applyBinds: applyBinds, guessBindType: guessBindType, idx: idxSearch, getIdx: function () { return IDX; }, run: run, formatSQL: formatSQL, splitStatements: splitStatements, parseCSV: parseCSV, demo: DEMO };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
