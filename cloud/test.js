// Firebase এমুলেটরে দুই ফোনের মতো করে লগইন, সিঙ্ক আর নিরাপত্তার নিয়ম পরীক্ষা করে।
globalThis.CLOUD_CONFIG = { apiKey: 'demo', projectId: 'demo-amol', emulator: true };
const phone = () => { const m = new Map(), ls = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; delete require.cache[require.resolve('../cloud.js')]; globalThis.localStorage = ls; const C = require('../cloud.js'); const o = { C, docs: {}, use: () => { globalThis.localStorage = ls; } }; o.sync = () => { o.use(); return C.sync(() => structuredClone(o.docs), d => { o.docs = d; }); }; o.write = (id, v) => { o.use(); o.docs[id] = v; C.touch(id); }; return o; };
const ok = (c, m) => { console.log((c ? 'ঠিক আছে: ' : 'ভুল: ') + m); if (!c) process.exitCode = 1; }, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), nap = () => new Promise(r => setTimeout(r, 15));
const fails = async (f, code) => { try { await f(); return false; } catch (e) { return code ? e.message === code || e.code === code : true; } };
(async () => {
  { const p = phone(); p.use(); await p.C.signup(p.C.ident('01999999999'), 'secret0'); const real = fetch; globalThis.fetch = async (u, o) => { const r = await real(u, o); if (String(u).includes(':8080')) console.log('  ·', o.method, String(u).split('/m')[1], r.status, (await r.clone().text()).replace(/\s+/g, ' ').slice(0, 260)); return r; }; p.docs = { '2026-01-01': { q: 1 } }; await p.sync(); p.write('2026-01-02', { q: 2 }); await p.sync().catch(e => console.log('  · ভুল', e.code, e.full)); globalThis.fetch = real; }
  const a = phone(), b = phone(), id = a.C.ident('০১৭১২৩৪৫৬৭৮'), id2 = b.C.ident('+8801712345678');
  a.docs = { '2026-12-01': { p: { fajr: 'j' } }, settings: { tg: { '2026-12-01': { v: 2, jam: 5, q: 2, m: 1, duas: [] } } } };
  a.use(); await a.C.signup(id, 'secret1'); await a.sync(); ok(true, 'নম্বর দিয়ে অ্যাকাউন্ট ও প্রথম সিঙ্ক');
  ok(await fails(() => a.C.signup(id, 'secret1'), 'EMAIL_EXISTS'), 'একই নম্বরে দুই অ্যাকাউন্ট হয় না');
  b.use(); ok(await fails(() => b.C.login(id2, 'wrongpw')), 'ভুল পাসওয়ার্ডে ঢোকা যায় না');
  b.docs = { '2026-12-01': { q: 3 }, '2026-11-30': { p: { isha: 'h' } } };
  await b.C.login(id2, 'secret1'); await b.sync();
  ok(eq(b.docs['2026-12-01'], { q: 3, p: { fajr: 'j' } }) && b.docs.settings.tg['2026-12-01'].jam === 5, 'দ্বিতীয় ফোনে হিসাব আসে, আগের লেখাও থাকে');
  await a.sync(); ok(eq(a.docs['2026-11-30'], { p: { isha: 'h' } }) && a.docs['2026-12-01'].q === 3, 'প্রথম ফোনে দ্বিতীয় ফোনের লেখা আসে');
  a.write('2026-12-02', { q: 1 }); await nap(); b.write('2026-12-02', { q: 9 }); await b.sync(); await a.sync(); await b.sync();
  ok(a.docs['2026-12-02'].q === 9 && b.docs['2026-12-02'].q === 9, 'একই দিনে দুই ফোনে লিখলে পরেরটা থাকে');
  await nap(); a.write('2026-12-03', { q: 1 }); b.write('2026-12-04', { q: 2 }); a.use(); const pa = a.sync(); await pa; await b.sync(); await a.sync();
  ok(a.docs['2026-12-04'].q === 2 && b.docs['2026-12-03'].q === 1, 'দুই ফোনের আলাদা দিন মেলে');
  const c = phone(), m = c.C.ident('Test@Mail.com'); c.use(); await c.C.signup(m, 'secret2'); await c.sync(); ok(eq(c.docs, {}), 'ইমেইল অ্যাকাউন্ট খালি শুরু হয়, অন্যের কিছু আসে না'); await c.C.reset(m.mail); ok(true, 'পাসওয়ার্ড রিসেট মেইল');
  a.use(); const ua = a.C.user().uid; c.use(); const tk = (await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: m.mail, password: 'secret2', returnSecureToken: true }) })).json()).idToken;
  const base = 'http://127.0.0.1:8080/v1/projects/demo-amol/databases/(default)/documents/', H = { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, st = async (p, o = {}) => (await fetch(base + p, { headers: H, ...o })).status, body = JSON.stringify({ fields: { d: { stringValue: '{}' } } });
  ok(await st(`amol/${ua}/m`) === 403, 'অন্যের হিসাব পড়া যায় না'); ok(await st(`amol/${ua}/m/2026-12`, { method: 'PATCH', body }) === 403, 'অন্যের হিসাব বদলানো যায় না');
  ok(await st(`amol/${ua}/m`, { headers: {} }) === 403, 'লগইন ছাড়া কিছু পড়া যায় না'); ok(await st(`amol/${c.C.user().uid}/m/junk`, { method: 'PATCH', body }) === 403, 'অচেনা নামের ফাইল রাখা যায় না');
  ok(await fails(() => (a.use(), a.C.remove(id, 'nopenope'))), 'ভুল পাসওয়ার্ডে অ্যাকাউন্ট মোছে না'); a.use(); await a.C.remove(id, 'secret1'); ok(!a.C.user() && await fails(() => a.C.login(id, 'secret1')), 'অ্যাকাউন্ট মুছলে আর ঢোকা যায় না');
})().catch(e => { console.log('ভুল:', e.code, e.full || e); process.exit(1); });
