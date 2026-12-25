// লগইন ও সিঙ্ক। Firebase-এর REST ঠিকানায় সরাসরি কথা বলে, আলাদা লাইব্রেরি লাগে না।
// প্রতি মাসের হিসাব এক ফাইলে: amol/<uid>/m/<YYYY-MM>, টার্গেট amol/<uid>/m/settings এ।
// প্রতিটি দিনের সঙ্গে শেষ বদলের সময় (t) থাকে; দুই ফোনে একই ঘরে লিখলে নতুনটা থাকে।
const Cloud = (() => {
  const g = globalThis, SES = 'amoler-khata-user', T = 'amoler-khata-t';
  const cfg = () => g.CLOUD_CONFIG, on = () => !!cfg()?.apiKey;
  const emu = () => cfg().emulator, idu = () => (emu() ? 'http://127.0.0.1:9099/' : 'https://') + 'identitytoolkit.googleapis.com/v1/accounts:', tku = () => (emu() ? 'http://127.0.0.1:9099/' : 'https://') + 'securetoken.googleapis.com/v1/token';
  const root = () => `projects/${cfg().projectId}/databases/(default)/documents`, fsu = () => (emu() ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com') + '/v1/' + root();
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const user = () => get(SES, null);
  let tok = null, tokEnd = 0;

  // নম্বরের জন্য প্রকল্পের নিজের ডোমেইনে একটা ভেতরের ঠিকানা হয়, যে ডোমেইন অন্য কেউ নিতে পারে না।
  // ০১৭..., +৮৮০১৭..., বা অন্য দেশের +নম্বর → শুধু অঙ্ক; ইমেইল হলে ছোট হাতের; ভুল হলে null
  const ident = s => {
    s = String(s || '').trim().replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
    if (s.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? { mail: s.toLowerCase(), show: s.toLowerCase() } : null;
    let n = s.replace(/[\s\-().]/g, ''); if (/^00/.test(n)) n = '+' + n.slice(2);
    if (/^(\+?88)?01[3-9]\d{8}$/.test(n)) n = '+88' + n.slice(-11);
    if (!/^\+[1-9]\d{7,14}$/.test(n)) return null;
    return { mail: n.slice(1) + '@' + (cfg()?.projectId || 'x') + '.firebaseapp.com', show: n.startsWith('+8801') ? n.slice(3) : n, phone: true };
  };
  const call = async (url, body, opt = {}) => {
    let r; const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
    try { r = await fetch(url, { method: body ? 'POST' : 'GET', signal: c.signal, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body), ...opt }); } catch { throw new Error('OFFLINE'); } finally { clearTimeout(t); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(String(j.error?.message || j.error || r.status).split(' ')[0]); e.code = r.status; e.full = j.error?.message; throw e; }
    return j;
  };
  const enter = (j, show) => { tok = j.idToken; tokEnd = Date.now() + (+j.expiresIn - 120) * 1000; put(SES, { uid: j.localId, rt: j.refreshToken, show }); };
  const auth = (what, id, pass) => call(idu() + what + '?key=' + cfg().apiKey, { email: id.mail, password: pass, returnSecureToken: true }).then(j => enter(j, id.show));
  const token = async () => {
    if (tok && Date.now() < tokEnd) return tok;
    const u = user(); if (!u) throw new Error('NO_USER');
    try {
      const j = await call(tku() + '?key=' + cfg().apiKey, null, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(u.rt) });
      tok = j.id_token; tokEnd = Date.now() + (+j.expires_in - 120) * 1000; put(SES, { ...u, rt: j.refresh_token }); return tok;
    } catch (e) { if (e.code === 400 && e.message !== 'OFFLINE') e.message = 'EXPIRED'; throw e; }
  };
  const mine = id => '/amol/' + user().uid + '/m' + (id ? '/' + id : '');
  const fs = async (path, opt = {}) => call(fsu() + path, null, { ...opt, headers: { Authorization: 'Bearer ' + await token(), ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });

  const box = id => id === 'settings' ? id : id.slice(0, 7), canon = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().map(k => [k, canon(o[k])]) : o, same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const deep = (a, b) => { // একই দিনে দুই ফোনে লেখা হলে দুই দিকের ঘর মিলিয়ে রাখে, একই ঘরে নতুনটা (a) থাকে
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a)) return a ?? b;
    const o = { ...b }; for (const k of Object.keys(a)) o[k] = deep(a[k], b[k]); return o;
  };
  const pull = async () => {
    const out = {}; let page = '';
    do { const j = await fs(mine() + '?pageSize=300' + page); for (const d of j.documents || []) out[d.name.split('/').pop()] = { up: d.updateTime, d: JSON.parse(d.fields.d.stringValue) }; page = j.nextPageToken ? '&pageToken=' + encodeURIComponent(j.nextPageToken) : ''; } while (page);
    return out;
  };
  // docs: ফোনের হিসাব। fn(docs) দিয়ে মেলানো হিসাব ফেরত যায়।
  const once = async read => {
    const far = await pull(), docs = read(), ts = get(T, {}), out = { ...docs }, nt = { ...ts }, dirty = new Set();
    for (const f of Object.values(far)) for (const [id, x] of Object.entries(f.d)) {
      if (!(id in docs)) { out[id] = x.v; nt[id] = x.t; } else if (same(docs[id], x.v)) nt[id] = x.t;
      else { out[id] = x.t >= (ts[id] || 0) ? deep(x.v, docs[id]) : deep(docs[id], x.v); nt[id] = same(out[id], x.v) ? x.t : Math.max(Date.now(), x.t + 1); }
    }
    for (const id of Object.keys(out)) { nt[id] ||= Date.now(); const x = far[box(id)]?.d[id]; if (!x || x.t !== nt[id] || !same(x.v, out[id])) dirty.add(box(id)); }
    // সব মাস একসঙ্গে লেখা হয়, আর শুধু তখনই যদি এর মধ্যে অন্য ফোন কিছু না বদলে থাকে
    const writes = [...dirty].map(b => {
      const d = { ...far[b]?.d }; for (const id of Object.keys(out)) if (box(id) === b) d[id] = { t: nt[id], v: out[id] };
      return { update: { name: root() + mine(b), fields: { d: { stringValue: JSON.stringify(d) } } }, currentDocument: far[b] ? { updateTime: far[b].up } : { exists: false } };
    });
    if (writes.length) await fs(':commit', { method: 'POST', body: JSON.stringify({ writes }) });
    return { out, nt, from: docs, ts };
  };
  const sync = async (read, write) => {
    for (let i = 0; ; i++) try {
      const r = await once(read), now = read(), out = r.out, nt = get(T, {});
      // সিঙ্ক চলার সময় ফোনে কিছু লেখা হলে সেটা থাকবে, পরের সিঙ্কে যাবে
      for (const id of Object.keys(r.nt)) if (same(now[id], r.from[id]) && nt[id] === r.ts[id]) nt[id] = r.nt[id]; else out[id] = now[id];
      put(T, nt); if (!same(now, out)) write(out); put('amoler-khata-owner', user()?.uid); return;
    } catch (e) { if (i < 2 && [400, 404, 409, 412].includes(e.code) && e.message !== 'EXPIRED') continue; throw e; } // অন্য ফোন একই সময়ে লিখেছে
  };
  return {
    on, user, ident, sync,
    touch: id => { const t = get(T, {}); t[id] = Date.now(); put(T, t); },
    owner: () => get('amoler-khata-owner', null),
    forget: () => { put(T, null); put('amoler-khata-owner', null); },
    signup: (id, p) => auth('signUp', id, p), login: (id, p) => auth('signInWithPassword', id, p),
    reset: mail => call(idu() + 'sendOobCode?key=' + cfg().apiKey, { requestType: 'PASSWORD_RESET', email: mail }),
    logout: () => { tok = null; put(SES, null); },
    remove: async (id, pass) => { // আবার পাসওয়ার্ড নিয়ে, আগে হিসাব, পরে অ্যাকাউন্ট মোছে
      await auth('signInWithPassword', id, pass); for (const b of Object.keys(await pull())) await fs(mine(b), { method: 'DELETE' });
      await call(idu() + 'delete?key=' + cfg().apiKey, { idToken: await token() }); tok = null; put(SES, null); put(T, null); put('amoler-khata-owner', null);
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Cloud;
