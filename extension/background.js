/* Fusion SQL Developer sign-in helper: background part.
 *
 * The app opens your pod in a new tab with the address of the app after "#fsd=". This part notices that,
 * remembers it for that one tab, and later, when the content script has a token, sends the tab back to the app
 * with the token after "#sso=". The app saves the token. Nothing is sent anywhere else.
 */
'use strict';

var MAX_AGE = 15 * 60 * 1000;   // a sign-in attempt is forgotten after 15 minutes

function b64u(text) {
  var bytes = new TextEncoder().encode(text), bin = '';
  for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function keyOf(tabId) { return 'p:' + tabId; }

/* the app starts a sign-in by opening   https://<pod>/#fsd=<address of the app>   */
chrome.tabs.onUpdated.addListener(function (tabId, info) {
  var u = info.url || '';
  var m = /#fsd=([^&]+)/.exec(u);
  if (!m) return;
  try {
    var pod = new URL(u), back = new URL(decodeURIComponent(m[1]));
    if (!/\.oraclecloud\.com$/.test(pod.hostname) || back.protocol !== 'https:') return;
    var rec = {}; rec[keyOf(tabId)] = { returnUrl: back.origin + back.pathname + back.search, returnOrigin: back.origin, t: Date.now() };
    chrome.storage.session.set(rec);
  } catch (e) { /* not for us */ }
});

chrome.tabs.onRemoved.addListener(function (tabId) { chrome.storage.session.remove(keyOf(tabId)); });

async function handle(m, sender) {
  var tabId = sender.tab && sender.tab.id;
  if (tabId == null) return {};
  var key = keyOf(tabId), p = (await chrome.storage.session.get(key))[key];
  if (p && Date.now() - p.t > MAX_AGE) { await chrome.storage.session.remove(key); p = null; }
  if (!p) return {};
  var allowed = (await chrome.storage.local.get('allowed')).allowed || [];

  if (m.type === 'pending') {
    return { pending: { returnOrigin: p.returnOrigin, allowed: p.once === true || allowed.indexOf(p.returnOrigin) > -1 } };
  }
  if (m.type === 'allow') {   // "always allow this app"
    if (allowed.indexOf(p.returnOrigin) < 0) allowed.push(p.returnOrigin);
    await chrome.storage.local.set({ allowed: allowed });
    return { ok: true };
  }
  if (m.type === 'once') {    // "allow this time"
    p.once = true; var r = {}; r[key] = p; await chrome.storage.session.set(r);
    return { ok: true };
  }
  if (m.type === 'cancel') {
    await chrome.storage.session.remove(key);
    return { ok: true };
  }
  if (m.type === 'done') {
    var d = m.data || {};
    var origin = new URL(sender.url).origin;
    if (!(p.once === true || allowed.indexOf(p.returnOrigin) > -1)) return {};   // the user did not allow this app
    if (d.o !== origin || !d.t) return {};                                       // the token must come from the page that sent it
    await chrome.storage.session.remove(key);
    if (m.delivered === true) { await chrome.tabs.remove(tabId); return { ok: true }; }   // the app got the token directly, so this window is done
    await chrome.tabs.update(tabId, { url: p.returnUrl + '#sso=' + b64u(JSON.stringify({ o: d.o, p: d.p || '', e: d.e || 0, t: d.t })) });
    return { ok: true };
  }
  return {};
}

chrome.runtime.onMessage.addListener(function (m, sender, send) {
  handle(m, sender).then(send, function () { send({}); });
  return true;   // answer later
});
