// আসল Firebase সার্ভার ঠিকমতো চালু আছে কি না দেখে। কোনো অ্যাকাউন্ট বা হিসাব তৈরি হয় না।
eval(require('fs').readFileSync(__dirname + '/../cloud-config.js', 'utf8'));
const { apiKey, projectId } = globalThis.CLOUD_CONFIG;
const post = async (what, body) => { const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:${what}?key=${apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { s: r.status, m: (await r.json()).error?.message || '' }; };
const doc = async (path, opt) => { const r = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents${path}`, opt); return { s: r.status, m: (await r.json()).error?.status || '' }; };
let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ঠিক আছে: ' : 'ভুল: ') + m, JSON.stringify(x)); if (!c) bad++; };
(async () => {
  let x = await post('signUp', { email: 'nobody@example.com', password: '1', returnSecureToken: true }); ok(/^WEAK_PASSWORD/.test(x.m), 'নতুন অ্যাকাউন্ট খোলা চালু, ছোট পাসওয়ার্ড নেয় না', x);
  x = await post('signInWithPassword', { email: 'nobody@example.com', password: 'not-a-real-account', returnSecureToken: true }); ok(/CREDENTIALS|EMAIL_NOT_FOUND/.test(x.m), 'অচেনা অ্যাকাউন্টে ঢুকতে দেয় না', x);
  x = await doc('/amol/x/m/2026-12'); ok(x.s === 403, 'লগইন ছাড়া হিসাব পড়া যায় না', x);
  x = await doc('/amol/x/m/2026-12', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{"fields":{"d":{"stringValue":"{}"}}}' }); ok(x.s === 403, 'লগইন ছাড়া হিসাব লেখা যায় না', x);
  x = await doc('/other/x'); ok(x.s === 403, 'অন্য কোনো জায়গাও খোলা নেই', x);
  process.exit(bad ? 1 : 0);
})();
