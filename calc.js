// হিসাবের অংশ: তারিখ, টার্গেট, গড় ও তুলনা। পেজের কিছু এখানে নেই।
const Calc = (() => {
  const P = ['fajr', 'zuhr', 'asr', 'maghrib', 'isha'];
  const A = ['s', 'l', 'b', 'y']; // নামাজের পরের আমল: সুবহানাল্লাহ, আলহামদুলিল্লাহ, আল্লাহু আকবার, আয়াতুল কুরসি
  const DUR = { id: 'durud', n: 'দরূদ শরীফ', a: 'اللهم صل على محمد', c: 200 };
  const DEF = { v: 2, jam: 5, q: 2, m: 1, duas: [{ id: 'astagh', n: 'আস্তাগফিরুল্লাহ', a: 'أستغفر الله', c: 1000 }, DUR] };
  // আগের সংস্করণের টার্গেট: তাসবিহ তিনটি এখন প্রতি নামাজের সঙ্গে, ইস্তিগফার ১০০০, দরূদ ২০০।
  const OLD = { subhan: 33, hamd: 33, akbar: 34 };
  const norm = t => {
    if (!t || t.v) return t;
    const duas = t.duas.filter(d => OLD[d.id] !== d.c).map(d => d.id === 'astagh' ? { ...d, c: 1000 } : /দরূদ|দরুদ|দুরুদ|dorud|durud/i.test(d.n) ? { ...d, c: 200 } : d);
    if (!duas.some(d => /দরূদ|দরুদ|দুরুদ|dorud|durud/i.test(d.n))) duas.splice(1, 0, DUR);
    return { ...t, v: 2, duas };
  };
  const pad = n => String(n).padStart(2, '0');
  const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const date = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (k, n) => { const d = date(k); d.setDate(d.getDate() + n); return key(d); };
  const range = (a, b) => { const r = []; for (let k = a; k <= b; k = add(k, 1)) r.push(k); return r; };
  const monthEnd = m => { const [y, x] = m.split('-').map(Number); return key(new Date(y, x, 0)); };
  const addMonth = (m, n) => { const [y, x] = m.split('-').map(Number); return key(new Date(y, x - 1 + n, 1)).slice(0, 7); };
  const has = d => !!d && (Object.values(d.p || {}).some(Boolean) || d.q > 0 || d.m > 0 || Object.values(d.a || {}).some(Boolean) || Object.values(d.d || {}).some(v => v > 0));
  // মেট্রিক: j জামাত, a মসজিদে একা, h বাসা, az নামাজের পরের আমল, k কাযা (আদায় হওয়া কাযাও), q, m, d:<id>
  const val = (d, x) => {
    if (!d) return 0;
    if (x === 'az') return Object.values(d.a || {}).filter(Boolean).length;
    if (['j', 'a', 'h', 'k'].includes(x)) return P.filter(p => { const s = d.p?.[p]; return s === x || (x === 'k' && s === 'd'); }).length;
    return +(x.startsWith('d:') ? d.d?.[x.slice(2)] : d[x]) || 0;
  };
  const start = days => Object.keys(days).filter(k => has(days[k])).sort()[0] || null;
  const target = (tg, k) => { const ks = Object.keys(tg || {}).sort(); if (!ks.length) return DEF; return norm(tg[ks.filter(x => x <= k).pop() || ks[0]]); };
  const goal = (t, x) => x === 'j' ? t.jam : x === 'az' ? 20 : x === 'q' || x === 'm' ? t[x] : x.startsWith('d:') ? t.duas.find(d => d.id === x.slice(2))?.c || 0 : 0;
  // শুরুর দিনের আগের দিন বাদ দিয়ে দিনে গড়। কোনো দিন না থাকলে null।
  const avg = (days, x, a, b) => { const s = start(days); if (!s) return null; if (a < s) a = s; if (a > b) return null; const r = range(a, b); return r.reduce((t, k) => t + val(days[k], x), 0) / r.length; };
  // আজকের দিন শেষ হয়নি, তাই তুলনায় গতকাল পর্যন্ত ধরা হয়।
  const spans = (mode, today, m) => {
    const y = add(today, -1);
    if (mode === 'week') return [[add(y, -6), y], [add(y, -13), add(y, -7)]];
    const pm = addMonth(m, -1), end = m === today.slice(0, 7) ? y : monthEnd(m), n = +end.slice(8), pe = monthEnd(pm);
    if (end < m + '-01') return [null, [pm + '-01', pe]];
    return [[m + '-01', end], [pm + '-01', end === monthEnd(m) || pm + '-' + pad(n) > pe ? pe : pm + '-' + pad(n)]];
  };
  return { P, A, DEF, OLD, norm, key, date, add, range, monthEnd, addMonth, has, val, start, target, goal, avg, spans };
})();
if (typeof module !== 'undefined') module.exports = Calc;
