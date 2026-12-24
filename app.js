{
const { P, A, DEF, norm, key, date, add, range, monthEnd, addMonth, has, val, start, target, goal, avg, spans } = Calc;
const $ = s => document.querySelector(s), app = $('#app');
const bn = (n, dp = 1) => String(+(+n).toFixed(dp)).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const num = s => { const n = parseFloat(String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(',', '.')); return n > 0 ? Math.min(Math.round(n * 10) / 10, 99999) : 0; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const WD = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const MN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const AN = { s: ['সুবহানাল্লাহ', '৩৩ বার'], l: ['আলহামদু লিল্লাহ', '৩৩ বার'], b: ['আল্লাহু আকবার', '৩৩ বার'], y: ['আয়াতুল কুরসি', '১ বার'] };
const ST = [['j', 'জামাতে'], ['a', 'মসজিদে একা'], ['h', 'বাসায়'], ['k', 'কাযা']];
const PN = { fajr: 'ফজর', zuhr: 'যোহর', asr: 'আসর', maghrib: 'মাগরিব', isha: 'এশা' };
const DAY = /^\d{4}-\d\d-\d\d$/;
const now = () => key(new Date());
const pname = (p, k) => p === 'zuhr' && date(k).getDay() === 5 ? 'জুমা' : PN[p];
const dname = k => bn(+k.slice(8)) + ' ' + MN[+k.slice(5, 7) - 1];
const mname = m => MN[+m.slice(5) - 1] + ' ' + bn(+m.slice(0, 4));

/* ---------- অবস্থা ও সেভ ----------
   সব হিসাব এই ফোনের ব্রাউজারে (localStorage) থাকে, কোথাও পাঠানো হয় না। */
const BOX = 'amoler-khata';
const ui = { tab: 'day', day: now(), month: now().slice(0, 7), metric: 'j', mode: 'week', name: '', cnt: '', open: {} };
let docs = {}, bad = false, today = now(), undo = null, prompt = null;
const ready = true, copy = o => JSON.parse(JSON.stringify(o));
const doc = id => docs[id] || {};
let memo = null;
const days = () => { if (memo) return memo; memo = {}; for (const id of Object.keys(docs)) if (/^\d{4}-\d\d-\d\d$/.test(id)) memo[id] = doc(id); return memo; };
const tg = () => doc('settings').tg || {};
const load = () => { try { docs = JSON.parse(localStorage.getItem(BOX)) || {}; } catch { docs = {}; } memo = null; };
const keep = () => { try { localStorage.setItem(BOX, JSON.stringify(docs)); bad = false; } catch { bad = true; } status(); };
const status = () => { const t = bad ? 'সেভ হচ্ছে না' : 'এই ফোনে সেভ আছে'; if ($('#save').textContent !== t) $('#save').textContent = t; };
const write = (id, path, v) => {
  load(); // অন্য ট্যাবে কিছু লেখা হয়ে থাকলে সেটা রেখে তার ওপর লেখা
  const [a, b] = path.split('/'), o = docs[id] ??= {};
  if (b) (o[a] ??= {})[b] = v; else o[a] = v;
  memo = null; keep(); draw();
  if (!write.asked) { write.asked = true; navigator.storage?.persist?.().catch(() => {}); }
};

/* ---------- আজ ---------- */
const nav = (what, title, sub, next, extra = '') => `<div class="top"><div class="nav wrap"><button data-act="${what}" data-n="-1" aria-label="আগের">‹</button><div><b>${title}</b><span class="sm soft">${sub}</span></div><button data-act="${what}" data-n="1" aria-label="পরের" ${next ? '' : 'disabled'}>›</button></div>${extra}</div>`;
const SKY = '<svg viewBox="0 0 400 48" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path fill="currentColor" d="M-3000 37h6400v12h-6400z"/><path fill="currentColor" d="M0 48V36h26v-6h20v8h22v-9h5v-15l3-6 3 6v15h9c0-13 12-18 21-23 9 5 21 10 21 23h9V14l3-6 3 6v15h5v9h24v-9h28v6h16v-9h22v12h26v-7h4V20l2-5 2 5v11h7c0-9 8-13 14-16 6 3 14 7 14 16h7V20l2-5 2 5v11h4v6h24v-8h24v7h29v12z"/><g fill="#e3bf6a"><path d="M106 48V37q3-5 6 0v11zM94 48v-8q2-4 4 0v8zM120 48v-8q2-4 4 0v8zM287 48v-9q2-4 4 0v9z"/></g></svg>';
const step = (id, v, label) => `<div class="st"><button id="${id}-" data-step="${id}" data-n="-1" aria-label="${label} এক কমান" ${v > 0 && ready ? '' : 'disabled'}>−</button><input class="num" id="${id}" data-set="${id}" inputmode="decimal" autocomplete="off" value="${bn(v)}" aria-label="${label}" ${ready ? '' : 'disabled'}><button id="${id}+" data-step="${id}" data-n="1" aria-label="${label} এক বাড়ান" ${ready ? '' : 'disabled'}>+</button></div>`;
const bar = (v, t) => `<div class="bar"><i style="width:${t ? Math.min(100, v / t * 100) : v ? 100 : 0}%"></i></div>`;
const left = (v, t, u) => !t ? 'টার্গেট নেই' : v >= t ? 'টার্গেট পূর্ণ' : `টার্গেট ${bn(t)}, বাকি ${bn(t - v)} ${u}`;
const ICO = { fajr: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 6v3M4.5 10.5l2 1.5M19.5 10.5l-2 1.5"/>', zuhr: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5"/>', asr: '<circle cx="14" cy="9" r="3.5"/><path d="M14 2.5V4M20.5 9H19M18.6 4.4l-1.1 1.1M3 20h18M6 20l5-7"/>', maghrib: '<path d="M3 17h18M7 17a5 5 0 0110 0M12 4v5M9.5 6.7L12 9.2l2.5-2.5M7 21h10"/>', isha: '<path d="M19.5 14.5A8 8 0 119.5 4.5a6.5 6.5 0 0010 10z"/>' };
const ico = p => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[p]}</svg>`;
const anum = (d, p) => A.filter(x => d?.a?.[p + '.' + x]).length;
const viewDay = () => {
  const k = ui.day, d = days()[k] || {}, t = target(tg(), k), dis = ready ? '' : 'disabled';
  const j = val(d, 'j'), done = P.filter(p => d.p?.[p]).length;
  const sub = k === today ? 'আজ' : k === add(today, -1) ? 'গতকাল' : bn(+k.slice(0, 4));
  const sum = `<div class="wrap sum">${[[bn(done) + '/৫', 'ওয়াক্ত লেখা'], [bn(j) + (t.jam ? '/' + bn(t.jam) : ''), 'জামাতে'], [bn(val(d, 'az')) + '/২০', 'নামাজের পরের আমল']].map(x => `<div><b>${x[0]}</b>${x[1]}</div>`).join('')}</div>${SKY}`;
  return nav('day', `${WD[date(k).getDay()]}, ${dname(k)}`, sub, k < today, sum) + `<div class="wrap day"><section><h2>নামাজ</h2>${P.map(p => {
    const s = d.p?.[p] || '', on = x => s === x || (x === 'k' && s === 'd'), n = anum(d, p), op = ui.open[k + p] ?? (!!s && s !== 'k');
    return `<div class="w"><div class="wh">${ico(p)}<b>${pname(p, k)}</b><button id="${p}o" data-tog="${p}" aria-expanded="${op}">নামাজের পর ${bn(n)}/৪<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div><div class="o" role="group" aria-label="${pname(p, k)} কীভাবে পড়েছেন">${ST.map(([x, l]) => `<button id="${p}${x}" class="b${x}" data-p="${p}" data-s="${x}" aria-pressed="${on(x)}" ${dis}>${l}</button>`).join('')}${on('k') ? `<button id="${p}l" class="late" data-p="${p}" data-s="${s === 'd' ? 'k' : 'd'}" data-late aria-pressed="${s === 'd'}">${s === 'd' ? 'কাযা পড়ে নিয়েছি' : 'এখনো পড়া হয়নি। পড়ে নিলে চাপুন'}</button>` : ''}</div>${op ? `<div class="az" role="group" aria-label="${pname(p, k)} নামাজের পরের আমল">${A.map(x => `<button id="${p}-${x}" data-a="${p}.${x}" aria-pressed="${!!d.a?.[p + '.' + x]}" ${dis}>${AN[x][0]}<small>${AN[x][1]}</small></button>`).join('')}</div><div class="azf"><button id="${p}all" data-all="${p}" ${dis}>${n === 4 ? 'সব টিক তুলে দিন' : 'চারটিই পড়েছি'}</button><button id="${p}r" data-read="${p}">দোয়াগুলো দেখে পড়ুন</button></div>` : ''}</div>`;
  }).join('')}</section><div><section><h2>কুরআন</h2><div class="q">${[['q', 'তিলাওয়াত'], ['m', 'অর্থসহ পড়া']].map(([x, l]) => `<div><b>${l}</b>${step(x, val(d, x), l + ', পৃষ্ঠা')}${bar(val(d, x), t[x])}<p class="sm soft" style="margin-top:6px">${left(val(d, x), t[x], 'পৃষ্ঠা')}</p></div>`).join('')}</div></section>
  <section style="padding-top:0"><h2>প্রতিদিনের যিকির</h2>${t.duas.map(u => { const v = val(d, 'd:' + u.id), ok = u.c && v >= u.c, i = esc(u.id), b = (n, l) => `<button id="t${n}${i}" data-d="${i}" data-n="${n}" ${ready && (n > 0 || v) ? '' : 'disabled'} aria-label="${esc(u.n)} ${l}">${l}</button>`; return `<div class="dua"><div><strong>${esc(u.n)}</strong>${u.a ? `<span lang="ar" dir="rtl">${esc(u.a)}</span>` : ''}<p class="sm soft">${left(v, u.c, 'বার')}</p>${bar(v, u.c)}<div class="row">${u.c >= 200 ? b(100, '+১০০') : ''}${b(10, '+১০')}${b(-1, '−১')}${u.c && u.c < 200 && !ok ? `<button id="tf${i}" data-d="${i}" data-full="${+u.c}" ${dis}>পূর্ণ করুন</button>` : ''}</div></div><button id="tap${i}" class="tap${ok ? ' ok' : ''}" data-d="${i}" data-n="1" ${dis} aria-label="${esc(u.n)} এক বাড়ান, এখন ${bn(v)}">${bn(v)}<small>${u.c ? '/ ' + bn(u.c) : 'বার'}</small></button></div>`; }).join('') || '<p class="soft" style="margin-top:8px">টার্গেট পাতা থেকে দোয়া যোগ করুন।</p>'}</section></div></div>`;
};

/* ---------- নামাজের পর ---------- */
const viewPost = () => {
  const row = (l, t, c = '') => `<div class="r"><span class="lbl ${c}">${l}</span><span>${t}</span></div>`;
  const card = (u, i) => `<article><div class="ch"><span class="no">${bn(i + 1)}</span><h3>${u.t}</h3><span class="ct">${u.c}</span></div>${(u.rows || []).map(([ar, n, m, c]) => `<div class="tr"><span lang="ar" dir="rtl">${ar}</span><span><b>${n}</b><small>${m}</small></span><b>${c}</b></div>`).join('')}${u.pre ? row('১০০তম', u.pre) : ''}<p class="ar" lang="ar" dir="rtl">${u.ar}</p>${row('উচ্চারণ', u.u, 'uu')}${row('অর্থ', u.m, 'mm')}${u.note ? `<p class="note">✦ ${u.note}</p>` : ''}<p class="src">সূত্র: ${u.s}</p></article>`;
  const cut = DUAS.findIndex(u => u.on), all = DUAS.map(card);
  return `<div class="pdf"><div class="cover"><p lang="ar" dir="rtl">أَذْكَارُ مَا بَعْدَ الصَّلَاةِ</p><h2>ফরজ নামাজের পরের দোয়া ও জিকির</h2><span>আরবি · বাংলা উচ্চারণ · বাংলা অর্থ · হাদিসের সূত্র</span></div>${all.slice(0, cut).join('')}<h2 class="sec">ফজর ও মাগরিবের বিশেষ আমল</h2>${all.slice(cut).join('')}<p class="foot">বিঃদ্রঃ সালাম ফেরানোর পর ধারাবাহিকভাবে এগুলো পড়া যায়; সব একসাথে না পারলে যতটুকু সম্ভব পড়ুন। বাংলা উচ্চারণ দিয়ে আরবির সঠিক উচ্চারণ পুরোপুরি বোঝানো যায় না, তাই আরবি দেখে পড়া বা কারো কাছ থেকে শুনে শেখা উত্তম। বাংলা অর্থ সহজ ভাবার্থ। হাদিস নম্বর প্রচলিত নম্বর অনুযায়ী।</p></div>`;
};

/* ---------- মাস ---------- */
const duaList = () => { const m = new Map(); DEF.duas.forEach(u => m.set(u.id, u)); const T = tg(); Object.keys(T).sort().forEach(k => T[k].duas.forEach(u => m.set(u.id, u))); Object.keys(T).forEach(k => norm(T[k]).duas.forEach(u => m.set(u.id, u))); const cur = new Set(target(T, today).duas.map(u => u.id)), D = Object.values(days()); return [...m.values()].filter(u => cur.has(u.id) || D.some(d => val(d, 'd:' + u.id))); };
const metrics = () => [['j', 'জামাতে', 'ওয়াক্ত'], ['a', 'মসজিদে একা', 'ওয়াক্ত'], ['h', 'বাসায়', 'ওয়াক্ত'], ['k', 'কাযা', 'ওয়াক্ত'], ['q', 'তিলাওয়াত', 'পৃষ্ঠা'], ['m', 'অর্থসহ', 'পৃষ্ঠা'], ['az', 'নামাজের পরের আমল', 'টি'], ...duaList().map(u => ['d:' + u.id, u.n, 'বার'])];
const stack = a => { const n = a.reduce((s, x) => s + x[1], 0); return `<div class="stack">${n ? a.filter(x => x[1]).map(x => `<i class="${x[0]}" style="flex:${x[1]}"></i>`).join('') : '<i class="n" style="flex:1"></i>'}</div>`; };
const mdays = m => { const e = monthEnd(m); return range(m + '-01', e > today ? today : e); };
const viewMonth = () => {
  const m = ui.month, D = days(), ks = mdays(m), s0 = start(D), T = tg(), sum = x => ks.reduce((s, k) => s + val(D[k], x), 0);
  const past = ks.filter(k => s0 && k >= s0 && k < today), none = past.reduce((s, k) => s + P.filter(p => !D[k]?.p?.[p]).length, 0);
  const N = Object.fromEntries(ST.map(([x]) => [x, sum(x)])), tot = ST.reduce((q, [x]) => q + N[x], 0), lead = (date(m + '-01').getDay() + 1) % 7, all = range(m + '-01', monthEnd(m));
  const due = Object.keys(D).sort().flatMap(k => P.filter(p => D[k].p?.[p] === 'k').map(p => [k, p]));
  return nav('month', mname(m), tot ? `${bn(tot)} ওয়াক্ত লেখা হয়েছে` : 'এ মাসে এখনো নামাজ লেখা হয়নি', m < today.slice(0, 7)) + `<div class="wrap two"><section style="padding-top:8px"><div class="big">${ST.map(([c, l]) => `<div><b>${bn(N[c])}</b><span><i class="s ${c}"></i>${l}</span></div>`).join('')}</div>${stack([...Object.entries(N), ['n', none]])}${none ? `<p class="sm soft" style="margin-top:6px"><i class="s n"></i>${bn(none)} ওয়াক্ত লেখা হয়নি</p>` : ''}
  <div class="cal">${['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(lead)}${all.map(k => { const d = D[k], g = P.map(p => { const x = d?.p?.[p]; return x === 'd' ? 'k' : x || 'n'; }); return `<button data-open="${k}" class="${k === today ? 't' : ''}" ${k > today ? 'disabled' : ''} aria-label="${dname(k)}, ${ST.map(([x, l]) => l + ' ' + bn(val(d, x))).join(', ')}">${bn(+k.slice(8))}<div>${k > today ? '' : g.map(x => `<i class="${x} v${x}"></i>`).join('')}</div></button>`; }).join('')}</div><p class="sm soft" style="margin-top:8px">প্রতিটি দিনে পাঁচটি দাগ, ফজর থেকে এশা। দিনে চাপ দিলে সেদিনের খাতা খুলবে।</p></section>
  <div><section><h2>কোন ওয়াক্ত কেমন</h2>${P.map(p => { const c = { j: 0, a: 0, h: 0, k: 0 }; ks.forEach(k => { const x = D[k]?.p?.[p]; if (x) c[x === 'd' ? 'k' : x]++; }); return `<div class="line"><b>${PN[p]}</b>${stack(Object.entries(c))}<span class="soft">${ST.filter(([x]) => c[x]).map(([x, l]) => l + ' ' + bn(c[x])).join(', ') || 'লেখা নেই'}</span></div>`; }).join('')}</section>
  <section><h2>${due.length ? `কাযা বাকি ${bn(due.length)} ওয়াক্ত` : 'কোনো কাযা বাকি নেই'}</h2>${due.slice(0, ui.more ? 200 : 5).map(([k, p]) => `<div class="kz"><span><b>${pname(p, k)}</b> <span class="soft">${dname(k)}</span></span><button class="btn" data-pay="${k}" data-p="${p}">পড়ে নিয়েছি</button></div>`).join('')}${due.length > 5 ? `<button class="btn" id="more" data-act="more" style="margin-top:10px">${ui.more ? 'কম দেখান' : `বাকি ${bn(due.length - 5)}টি দেখান`}</button>` : ''}</section>
  <section><h2>নামাজের পরের আমল, এ মাসে</h2>${A.map(x => { const v = ks.reduce((q, k) => q + P.filter(p => D[k]?.a?.[p + '.' + x]).length, 0); return `<div class="tot"><p><b>${AN[x][0]}</b><span>${bn(v)}${tot ? ` / ${bn(tot)}` : ''} ওয়াক্তে</span></p>${bar(v, tot)}</div>`; }).join('')}</section>
  <section><h2>কুরআন ও যিকির, এ মাসে</h2>${metrics().slice(4).filter(x => x[0] !== 'az').map(([x, l, u]) => { const v = sum(x), g = all.reduce((s, k) => s + goal(target(T, k), x), 0); return `<div class="tot"><p><b>${esc(l)}</b><span>${bn(v)}${g ? ` / ${bn(g)}` : ''} ${u}</span></p>${bar(v, g)}</div>`; }).join('')}<button class="btn" data-act="csv" id="csv" style="margin-top:12px">এ মাসের হিসাব নামান (CSV)</button></section></div></div>`;
};

/* ---------- গ্রাফ ---------- */
const PR = ['j', 'a', 'h', 'k'], r1 = n => Math.round(n * 10) / 10, change = (a, b) => { if (a == null || b == null) return '–'; const d = r1(r1(a) - r1(b)); return d ? `${d > 0 ? '▲' : '▼'} ${bn(Math.abs(d))}` : 'সমান'; };
const viewGraph = () => {
  const D = days(), M = metrics(), cur = M.find(x => x[0] === ui.metric) || M[0], [A, B] = spans(ui.mode, today, ui.month), av = (x, s) => s && avg(D, x, ...s), pr = PR.includes(cur[0]);
  const a = av(cur[0], A), b = av(cur[0], B), wk = ui.mode === 'week', d = a != null && b != null ? r1(r1(a) - r1(b)) : null;
  const head = d == null ? 'তুলনার জন্য আরও কয়েক দিন লিখুন' : `${esc(cur[1])} দিনে গড় ${bn(a)} ${cur[2]}, ${wk ? 'আগের ৭ দিনের' : 'আগের মাসের'} ${d ? `চেয়ে ${bn(Math.abs(d))} ${d > 0 ? 'বেড়েছে' : 'কমেছে'}` : 'সমান'}`;
  const ms = Array.from({ length: 6 }, (_, i) => addMonth(ui.month, i - 5)).map(m => [m, avg(D, cur[0], m + '-01', monthEnd(m) < today ? monthEnd(m) : m === today.slice(0, 7) && today.slice(8) !== '01' ? add(today, -1) : today)]).filter(x => x[1] != null), mx = Math.max(...ms.map(x => x[1]), .1), ks = mdays(ui.month);
  return nav('month', mname(ui.month), 'দিন দিন কত হলো', ui.month < today.slice(0, 7)) + `<div class="wrap two"><section style="padding-top:8px"><h2>${head}</h2><div class="seg" role="group" aria-label="তুলনা"><button id="mw" data-mode="week" aria-pressed="${wk}">৭ দিন</button><button id="mm" data-mode="month" aria-pressed="${!wk}">মাস</button></div>
  <table class="cmp"><thead><tr><th>দিনে গড়</th><th>${wk ? 'শেষ ৭ দিন' : 'এ মাস'}</th><th>${wk ? 'আগের ৭ দিন' : 'আগের মাস'}</th><th>বদল</th></tr></thead><tbody>${M.map(([x, l]) => { const p = av(x, A), q = av(x, B); return `<tr class="${x === cur[0] ? 'on' : ''}"><td><button id="g${esc(x)}" data-metric="${esc(x)}" aria-pressed="${x === cur[0]}">${esc(l)}</button></td><td>${p == null ? '–' : bn(p)}</td><td>${q == null ? '–' : bn(q)}</td><td class="c">${change(p, q)}</td></tr>`; }).join('')}</tbody></table><p class="sm soft" style="margin-top:8px">আজকের দিন শেষ হয়নি বলে গড়ে ধরা হয়নি।${wk ? '' : ' চলতি মাসের তুলনা আগের মাসের একই কয় দিনের সঙ্গে।'} নামে চাপ দিলে তার গ্রাফ দেখাবে।</p></section>
  <div><section><h2>${pr ? 'পাঁচ ওয়াক্ত' : esc(cur[1])}, ${mname(ui.month)}</h2>${pr ? '<div class="leg" style="margin-top:6px">' + ST.map(([x, l]) => `<span><i class="s ${x}"></i>${l}</span>`).join('') + '</div>' : ''}<p id="read" class="soft">দাগে আঙুল রাখলে সেদিনের হিসাব দেখাবে।</p><svg id="chart" role="img" aria-label="দিনভিত্তিক দাগের গ্রাফ, নিচে টেবিল আছে"></svg>
  <details><summary>টেবিলে দেখুন</summary><table><thead><tr><th>দিন</th>${pr ? ST.map(x => `<th>${x[1]}</th>`).join('') : `<th>${cur[2]}</th><th>টার্গেট</th>`}</tr></thead><tbody>${ks.map(k => `<tr><td>${dname(k)}</td>${pr ? PR.map(x => `<td>${bn(val(D[k], x))}</td>`).join('') : `<td>${bn(val(D[k], cur[0]))}</td><td>${bn(goal(target(tg(), k), cur[0]))}</td>`}</tr>`).join('')}</tbody></table></details></section>
  ${ms.length ? `<section><h2>মাসে মাসে ${esc(cur[1])}, দিনে গড়</h2><div style="margin-top:8px">${ms.map(([m, v]) => `<div class="mrow"><span class="sm">${MN[+m.slice(5) - 1]}</span><div><i style="width:${v / mx * 100}%;${pr ? `background:var(--${cur[0]})` : ''}"></i></div><b>${bn(v)}</b></div>`).join('')}</div></section>` : ''}</div></div>`;
};
const drawChart = () => {
  const svg = $('#chart'); if (!svg) return;
  const W = svg.clientWidth, H = 240; if (!W) return;
  const D = days(), T = tg(), x = metrics().some(q => q[0] === ui.metric) ? ui.metric : 'j', pr = PR.includes(x), ks = range(ui.month + '-01', monthEnd(ui.month)), g = goal(target(T, ks.at(-1) > today ? today : ks.at(-1)), pr ? 'j' : x);
  const raw = pr ? 5 : Math.max(g, ...ks.map(k => val(D[k], x)), 1), unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 50000].find(u => raw / u <= 5) || raw, top = Math.ceil(raw / unit) * unit;
  const L = 14 + bn(top).length * 8, bot = H - 24, t0 = 22, y = v => bot - v / top * (bot - t0), sl = (W - L) / ks.length, bw = Math.min(24, Math.max(3, sl - 3));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const box = (i, a, b, c, cap) => { const h = y(a) - y(b) - (a ? 2 : 0), r = cap ? Math.min(4, bw / 2, h) : 0, X = L + i * sl + (sl - bw) / 2, Y = y(b); return h <= 0 ? '' : `<path fill="var(--${c})" d="M${X} ${Y + h}V${Y + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${Y + h}z"/>`; };
  let o = ''; for (let v = 0; v <= top; v += unit) o += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${bn(v)}</text>`;
  ks.forEach((k, i) => { if (pr) { const vs = PR.map(q => val(D[k], q)); let s = 0; vs.forEach((v, n) => { if (v) { o += box(i, s, s + v, PR[n], !vs.slice(n + 1).some(Boolean)); s += v; } }); } else if (val(D[k], x)) o += box(i, 0, val(D[k], x), 'j', true); if (i % 5 === 0) o += `<text x="${L + (i + .5) * sl}" y="${H - 6}" text-anchor="middle">${bn(i + 1)}</text>`; });
  if (g) o += `<line x1="${L}" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W}" y="${y(g) - 6}" text-anchor="end">${pr ? 'জামাতের টার্গেট' : 'টার্গেট'} ${bn(g)}</text>`;
  svg.innerHTML = o;
  svg.onpointermove = svg.onpointerdown = e => { const i = Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / sl), k = ks[i]; if (!k || k > today) return; $('#read').textContent = dname(k) + ': ' + (pr ? ST.map(([q, l]) => l + ' ' + bn(val(D[k], q))).join(', ') : `${bn(val(D[k], x))} (টার্গেট ${bn(goal(target(T, k), x))})`); };
};
const ro = new ResizeObserver(drawChart);

/* ---------- টার্গেট ---------- */
const solo = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const own = () => {
  let b = ''; try { b = localStorage.getItem(BOX + '-backup') || ''; } catch {}
  const how = /iPhone|iPad/.test(navigator.userAgent) ? 'Safari তে নিচের Share বাটন চাপুন, তারপর "Add to Home Screen"।' : 'Chrome এর ওপরের ⋮ মেনু থেকে "Add to Home screen" বা "Install app" চাপুন।';
  return `<section class="own"><h2>অ্যাপ ও ব্যাকআপ</h2>${solo() ? '' : `<p>${prompt ? 'এক চাপে ফোনে অ্যাপের মতো বসান।' : how}</p>${prompt ? '<button class="btn pri" id="ins" data-act="install">ফোনে অ্যাপ হিসেবে বসান</button>' : ''}`}<p>আপনার হিসাব শুধু এই ফোনে থাকে, আর কেউ দেখতে পারে না। ব্রাউজারের ডেটা মুছলে বা ফোন বদলালে হিসাব হারাবে, তাই মাসে একবার ব্যাকআপ নিন।</p><p class="sm soft">শেষ ব্যাকআপ: ${b ? dname(b) + ' ' + bn(+b.slice(0, 4)) : 'এখনো নেওয়া হয়নি'}</p><div class="two2"><button class="btn" id="bk" data-act="backup">ব্যাকআপ নামান</button><button class="btn" id="rs" data-act="restore">ব্যাকআপ ফেরান</button></div></section>`;
};
const viewTarget = () => {
  const t = target(tg(), today), row = (id, l, v, u) => `<div class="tg"><div><b>${l}</b><p class="sm soft">${id === 'jam' ? `মাসে ${bn(v * 30)} ওয়াক্ত` : `৩০ দিনে ${bn(v * 30)} ${u}`}</p></div>${step('T' + id, v, l + ' টার্গেট')}</div>`;
  return `<div class="top"><div class="wrap ph"><h2>প্রতিদিনের টার্গেট</h2><span>আজ থেকে ধরা হবে, আগের দিনের হিসাব ঠিক থাকবে</span></div></div><div class="wrap two"><section><h2>নামাজ ও কুরআন</h2><p class="soft sm" style="margin-top:4px">টার্গেট না চাইলে ০ দিন।</p>${row('jam', 'জামাতে নামাজ', t.jam)}${row('q', 'তিলাওয়াত, পৃষ্ঠা', t.q, 'পৃষ্ঠা')}${row('m', 'অর্থসহ পড়া, পৃষ্ঠা', t.m, 'পৃষ্ঠা')}</section>
  <section><h2>প্রতিদিনের যিকির</h2>${t.duas.map(u => `<div class="tg"><div><b>${esc(u.n)}</b><br><button class="del" data-del="${esc(u.id)}" ${ready ? '' : 'disabled'}>তালিকা থেকে সরান</button></div>${step('D' + esc(u.id), u.c, esc(u.n) + ' টার্গেট')}</div>`).join('')}<form id="addf"><input id="nn" maxlength="60" placeholder="নতুন দোয়ার নাম" aria-label="নতুন দোয়ার নাম" value="${esc(ui.name)}"><input id="nc" inputmode="numeric" placeholder="কতবার" aria-label="দিনে কতবার" value="${esc(ui.cnt)}"><button class="btn pri" ${ready ? '' : 'disabled'}>দোয়া যোগ করুন</button></form></section>${own()}</div>`;
};
const setT = f => { const t = copy(target(tg(), today)); f(t); write('settings', 'tg/' + today, t); };

/* ---------- আঁকা ও চাপ ---------- */
let last = '', waiting = false;
const draw = () => {
  const t = now(); if (t !== today) { if (ui.day === today) ui.day = t; if (ui.month === today.slice(0, 7)) ui.month = t.slice(0, 7); today = t; }
  const f = document.activeElement; if (f?.tagName === 'INPUT' && app.contains(f)) { waiting = true; return; }
  waiting = false;
  const html = { day: viewDay, post: viewPost, month: viewMonth, graph: viewGraph, target: viewTarget }[ui.tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === ui.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (html === last) return;
  const id = app.contains(f) && f.id, open = $('details')?.open; last = html; app.innerHTML = html;
  if (id) document.getElementById(id)?.focus({ preventScroll: true }); if (open && $('details')) $('details').open = true;
  ro.disconnect(); if ($('#chart')) { ro.observe($('#chart')); drawChart(); }
};
const setNum = (id, v) => {
  if (id === 'q' || id === 'm') return write(ui.day, id, v);
  if (id === 'Tjam') return setT(t => { t.jam = Math.min(5, Math.round(v)); });
  if (id === 'Tq' || id === 'Tm') return setT(t => { t[id[1]] = v; });
  setT(t => { const u = t.duas.find(d => d.id === id.slice(1)); if (u) u.c = Math.round(v); });
};
const getNum = id => { const t = target(tg(), today); return id === 'q' || id === 'm' ? val(days()[ui.day], id) : id === 'Tjam' ? t.jam : id === 'Tq' || id === 'Tm' ? t[id[1]] : t.duas.find(d => d.id === id.slice(1))?.c || 0; };
const toast = (msg, fn) => { undo = fn; $('#toast span').textContent = msg; $('#toast button').hidden = !fn; $('#toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $('#toast').hidden = true; }, 7000); };
const save = async (name, text, type) => {
  const f = new File([text], name, { type });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch { return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true;
};
const backup = async () => { if (await save(`amoler-khata-backup-${today}.json`, JSON.stringify({ app: 'amoler-khata', v: 1, date: today, docs }), 'application/json')) { try { localStorage.setItem(BOX + '-backup', today); } catch {} draw(); toast('ব্যাকআপ ফাইল তৈরি হয়েছে'); } };
// ফাইল থেকে শুধু চেনা ঘরগুলো নেওয়া হয়
const clean = raw => {
  const n = v => Math.min(99999, Math.max(0, +v || 0)), out = {}, t = v => String(v ?? '').slice(0, 60);
  const duas = a => (Array.isArray(a) ? a : []).slice(0, 60).map(u => ({ id: t(u.id).replace(/[^\w-]/g, ''), n: t(u.n), a: t(u.a), c: n(u.c) })).filter(u => u.id && u.n);
  for (const [k, d] of Object.entries(raw || {})) {
    if (k === 'settings') { out.settings = { tg: {} }; for (const [x, g] of Object.entries(d?.tg || {})) if (DAY.test(x)) out.settings.tg[x] = { ...(g.v ? { v: 2 } : {}), jam: Math.min(5, n(g.jam)), q: n(g.q), m: n(g.m), duas: duas(g.duas) }; continue; }
    if (!DAY.test(k) || !d) continue;
    const o = out[k] = {};
    for (const p of P) { if ('jahkd'.includes(d.p?.[p] || '-')) (o.p ??= {})[p] = d.p[p]; for (const x of A) if (d.a?.[p + '.' + x]) (o.a ??= {})[p + '.' + x] = 1; }
    if (d.q) o.q = n(d.q); if (d.m) o.m = n(d.m);
    for (const [x, v] of Object.entries(d.d || {})) if (/^[\w-]{1,40}$/.test(x)) (o.d ??= {})[x] = n(v);
  }
  return out;
};
const restore = async f => {
  let got; try { const j = JSON.parse(await f.text()); if (j.app !== 'amoler-khata') throw 0; got = clean(j.docs); } catch { return toast('এটা আমলের খাতার ব্যাকআপ ফাইল নয়'); }
  load(); const old = copy(docs), c = Object.keys(got).filter(k => DAY.test(k)).length;
  Object.assign(docs, got); memo = null; keep(); draw(); toast(`${bn(c)} দিনের হিসাব ফিরেছে`, () => { docs = old; memo = null; keep(); draw(); });
};
const csv = async () => {
  const D = days(), M = metrics(), S = { j: 'জামাতে', a: 'মসজিদে একা', h: 'বাসায়', k: 'কাযা (বাকি)', d: 'কাযা (আদায়)' }, q = s => '"' + String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
  const rows = [['তারিখ', ...P.map(p => PN[p]), ...M.slice(4).map(x => x[1])], ...mdays(ui.month).map(k => [k, ...P.map(p => S[D[k]?.p?.[p]] || ''), ...M.slice(4).map(x => val(D[k], x[0]))])];
  save(`amoler-khata-${ui.month}.csv`, '\ufeff' + rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const s = b.dataset;
  if (s.tab) { ui.tab = s.tab; if (s.tab === 'day' || s.tab === 'post') ui.day = today; if (s.tab !== 'day') ui.month = today.slice(0, 7); draw(); scrollTo(0, 0); }
  else if (s.act === 'day') { ui.day = add(ui.day, +s.n); draw(); }
  else if (s.act === 'month') { ui.month = addMonth(ui.month, +s.n); draw(); }
  else if (s.act === 'csv') csv();
  else if (s.act === 'backup') backup();
  else if (s.act === 'restore') $('#file').click();
  else if (s.act === 'install') { prompt?.prompt(); prompt = null; draw(); }
  else if (s.act === 'more') { ui.more = !ui.more; draw(); }
  else if (s.act === 'undo') { undo?.(); $('#toast').hidden = true; }
  else if (s.open) { ui.day = s.open; ui.tab = 'day'; draw(); scrollTo(0, 0); }
  else if (s.pay) { const { pay, p } = s; write(pay, 'p/' + p, 'd'); toast(`${pname(p, pay)}, ${dname(pay)} আদায় লেখা হলো`, () => write(pay, 'p/' + p, 'k')); }
  else if (s.p) { const c = days()[ui.day]?.p?.[s.p] || ''; write(ui.day, 'p/' + s.p, !('late' in s) && (c === s.s || (s.s === 'k' && c === 'd')) ? '' : s.s); }
  else if (s.a) write(ui.day, 'a/' + s.a, days()[ui.day]?.a?.[s.a] ? 0 : 1);
  else if (s.all) { const on = anum(days()[ui.day], s.all) < 4 ? 1 : 0; ui.open[ui.day + s.all] = true; for (const x of A) write(ui.day, 'a/' + s.all + '.' + x, on); }
  else if (s.tog) { ui.open[ui.day + s.tog] = b.getAttribute('aria-expanded') !== 'true'; draw(); }
  else if (s.read) { ui.tab = 'post'; draw(); scrollTo(0, 0); }
  else if (s.d) {
    const day = ui.day, v = val(days()[day], 'd:' + s.d), to = s.full ? +s.full : Math.max(0, v + +s.n);
    if (to > v) try { navigator.vibrate?.(12); } catch {}
    write(day, 'd/' + s.d, to);
    if (to - v >= 10) toast(`${bn(to - v)} যোগ হলো, মোট ${bn(to)}`, () => write(day, 'd/' + s.d, Math.max(0, val(days()[day], 'd:' + s.d) - (to - v))));
  }
  else if (s.step) { const v = getNum(s.step), z = s.step[0] === 'D' && v >= 100 ? (v >= 1000 ? 100 : 10) : 1; setNum(s.step, Math.max(0, v + +s.n * z)); }
  else if (s.metric) { ui.metric = s.metric; draw(); if (innerWidth < 800) $('#read').parentElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (s.mode) { ui.mode = s.mode; draw(); }
  else if (s.del) { const old = target(tg(), today), u = old.duas.find(d => d.id === s.del), i = old.duas.indexOf(u); setT(t => { t.duas = t.duas.filter(d => d.id !== s.del); }); toast(`${u.n} সরানো হয়েছে`, () => setT(t => { t.duas.splice(i, 0, u); })); }
});
app.addEventListener('focusin', e => { if (e.target.classList.contains('num')) e.target.select(); });
app.addEventListener('input', e => { if (e.target.id === 'nn') ui.name = e.target.value; if (e.target.id === 'nc') ui.cnt = e.target.value; });
app.addEventListener('change', e => { const id = e.target.dataset.set; if (id) { const v = num(e.target.value); last = ''; setNum(id, v); } });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.set) e.target.blur(); });
app.addEventListener('focusout', () => setTimeout(() => { if (waiting) draw(); }));
app.addEventListener('submit', e => { e.preventDefault(); const n = ui.name.trim(); if (!n) return $('#nn').focus(); const c = Math.round(num(ui.cnt)); ui.name = ui.cnt = ''; document.activeElement?.blur(); setT(t => { t.duas.push({ id: 'u' + Date.now().toString(36), n, a: '', c }); }); });
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(); draw(); } });
addEventListener('storage', e => { if (e.key === BOX) { load(); draw(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; draw(); });
setInterval(() => { if (now() !== today) draw(); }, 60000);
load(); draw(); status();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
