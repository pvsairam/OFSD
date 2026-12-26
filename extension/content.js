/* Fusion SQL Developer sign-in helper: the part that runs on your Fusion pod pages.
 *
 * It does nothing unless the app opened this tab for a sign-in. Then it waits until you are signed in, asks the pod
 * for a short-lived token (the same two calls the Fusion pages themselves use: anticsrf, then tokenrelay) and gives
 * it to the app. The first time for each app it asks you to allow it.
 */
(function () {
  'use strict';
  if (window.top !== window) return;

  var STOP_AFTER = 10 * 60 * 1000, EVERY = 3000, started = Date.now(), finished = false;

  function ask(m) {
    return new Promise(function (res) {
      try { chrome.runtime.sendMessage(m, function (r) { res(r || {}); }); } catch (e) { res({}); }
    });
  }
  function pick(obj, name) { for (var k in obj) if (k.toLowerCase().replace(/_/g, '') === name) return obj[k]; }   // the pod sends access_token and expires_in

  /* one try. Returns {o, p, e, t}, or null when you are not signed in yet */
  async function getToken() {
    var o = location.origin, H = { credentials: 'include', headers: { Accept: 'application/json' } };
    try {
      var a = await fetch(o + '/fscmRestApi/anticsrf', H);
      if (!a.ok) return null;
      var text = (await a.text()).trim(), x = '';
      if (text.charAt(0) === '<') return null;                       // a sign-in page, not a token
      try { var j = JSON.parse(text); x = j.xsrftoken || j.token || j.value || ''; } catch (e) { x = text; }
      if (!x) x = a.headers.get('X-XSRF-TOKEN') || '';
      var r = await fetch(o + '/fscmRestApi/tokenrelay', { credentials: 'include', headers: { Accept: 'application/json', 'X-XSRF-TOKEN': x } });
      if (!r.ok) return null;
      var tj = await r.json(), t = pick(tj, 'accesstoken');
      if (!t) return null;
      return { o: o, p: pick(tj, 'principal') || '', e: +pick(tj, 'expiresin') || 0, t: t };
    } catch (e) { return null; }
  }

  /* a small box in the corner, so you can see what is going on */
  function note(text, buttons) {
    var host = document.getElementById('fsd-helper') || document.createElement('div');
    host.id = 'fsd-helper';
    if (!host.parentNode) document.documentElement.appendChild(host);
    var root = host.shadowRoot || host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>.b{position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:340px;background:#1f1f1f;color:#fff;font:14px/1.45 system-ui,sans-serif;padding:14px 16px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35)}' +
      '.t{font-weight:600;margin-bottom:6px}.r{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}button{font:inherit;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;background:#444;color:#fff}button.p{background:#d9453a}</style>' +
      '<div class="b"><div class="t">Fusion SQL Developer</div><div></div><div class="r"></div></div>';
    root.querySelector('.b > div:nth-child(2)').textContent = text;
    var row = root.querySelector('.r');
    (buttons || []).forEach(function (b) {
      var el = document.createElement('button'); el.textContent = b.label; if (b.primary) el.className = 'p'; el.onclick = b.click; row.appendChild(el);
    });
    return { remove: function () { host.remove(); } };
  }

  function askToAllow(origin) {
    return new Promise(function (res) {
      var box = note(origin + ' wants to sign in to this Fusion pod and get a short-lived token. Only allow it if you just clicked a button in that app.', [
        { label: 'Allow once', click: function () { box.remove(); res('once'); } },
        { label: 'Always allow this app', primary: true, click: function () { box.remove(); res('always'); } },
        { label: 'Cancel', click: function () { box.remove(); res('no'); } }
      ]);
    });
  }

  async function run(tries) {
    if (finished) return;
    var p = (await ask({ type: 'pending' })).pending;
    if (!p) { if (tries < 4) setTimeout(function () { run(tries + 1); }, 1000); return; }   // not a sign-in tab
    if (!p.allowed) {
      var a = await askToAllow(p.returnOrigin);
      if (a === 'no') { await ask({ type: 'cancel' }); return; }
      await ask({ type: a === 'always' ? 'allow' : 'once' });
    }
    note('Waiting for you to sign in. This closes by itself when you are done.');
    (async function poll() {
      if (finished) return;
      var d = await getToken();
      if (d) {
        finished = true;
        /* the app opened this window, so hand the token straight back to it. If that is not possible the background part sends this tab to the app */
        var delivered = false;
        try { if (window.opener && !window.opener.closed) { window.opener.postMessage({ fsd: 'sso', data: d }, p.returnOrigin); delivered = true; } } catch (e) { }
        note(delivered ? 'Signed in. This window closes now.' : 'Signed in. Taking you back to Fusion SQL Developer...');
        var r = await ask({ type: 'done', data: d, delivered: delivered });
        if (!r.ok) note('The sign-in could not be handed over. Close this tab and try again from the app.');
        return;
      }
      if (Date.now() - started > STOP_AFTER) { note('Stopped waiting. Start again from the app.'); return; }
      setTimeout(poll, EVERY);
    })();
  }

  run(0);
})();
