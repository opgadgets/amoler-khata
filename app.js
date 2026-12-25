{
const { P, A, DEF, norm, key, date, add, range, monthEnd, addMonth, has, val, start, target, goal, avg, spans } = Calc;
const $ = s => document.querySelector(s), app = $('#app');
const store = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const pref = { lang: 'bn', theme: 'auto', mth: 'Karachi', mad: 'h', pad: 0, loc: null, ...store('amoler-khata-prefs', {}) };
const t = (b, e) => pref.lang === 'en' ? e : b; // সব লেখা এভাবে জোড়ায় থাকে: বাংলা, ইংরেজি
const bn = (n, dp = 1) => { const x = String(+(+n).toFixed(dp)); return pref.lang === 'en' ? x : x.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]); };
const digits = x => pref.lang === 'en' ? x : x.replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
const num = s => { const n = parseFloat(String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(',', '.')); return n > 0 ? Math.min(Math.round(n * 10) / 10, 99999) : 0; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const WD = { bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const MN = { bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
const AN = x => ({ s: [t('সুবহানাল্লাহ', 'Subhanallah'), t('৩৩ বার', '33 times')], l: [t('আলহামদু লিল্লাহ', 'Alhamdulillah'), t('৩৩ বার', '33 times')], b: [t('আল্লাহু আকবার', 'Allahu Akbar'), t('৩৩ বার', '33 times')], y: [t('আয়াতুল কুরসি', 'Ayatul Kursi'), t('১ বার', 'once')] })[x];
const ST = () => [['j', t('জামাতে', 'Jamaat')], ['a', t('মসজিদে একা', 'Masjid, alone')], ['h', t('বাসায়', 'At home')], ['k', t('কাযা', 'Qaza')]];
const PN = p => ({ fajr: t('ফজর', 'Fajr'), zuhr: t('যোহর', 'Zuhr'), asr: t('আসর', 'Asr'), maghrib: t('মাগরিব', 'Maghrib'), isha: t('এশা', 'Isha') })[p];
const DAY = /^\d{4}-\d\d-\d\d$/;
const now = () => key(new Date());
const pname = (p, k) => p === 'zuhr' && date(k).getDay() === 5 ? t('জুমা', 'Jumuah') : PN(p);
const dname = k => bn(+k.slice(8)) + ' ' + MN[pref.lang][+k.slice(5, 7) - 1];
const mname = m => MN[pref.lang][+m.slice(5) - 1] + ' ' + bn(+m.slice(0, 4));
const DN = { astagh: 'Astaghfirullah', durud: 'Durood Sharif' }, uname = u => pref.lang === 'en' && DN[u.id] && DEF.duas.some(d => d.id === u.id && d.n === u.n) ? DN[u.id] : u.n;
const hm = d => isNaN(d) ? '–' : digits(((d.getHours() + 11) % 12 + 1) + ':' + String(d.getMinutes()).padStart(2, '0'));

/* ---------- অবস্থা ও সেভ ----------
   সব হিসাব এই ফোনে (localStorage) থাকে। কেউ লগইন করলে শুধু তখনই cloud.js দিয়ে তার অ্যাকাউন্টেও যায়। */
const BOX = 'amoler-khata';
const ui = { tab: 'day', who: '', mode2: 'in', day: now(), month: now().slice(0, 7), metric: 'j', mode: 'week', name: '', cnt: '', open: {} };
let syn = '', docs = {}, bad = false, today = now(), undo = null, prompt = null;
const ready = true, copy = o => JSON.parse(JSON.stringify(o));
const doc = id => docs[id] || {};
let memo = null;
const days = () => { if (memo) return memo; memo = {}; for (const id of Object.keys(docs)) if (/^\d{4}-\d\d-\d\d$/.test(id)) memo[id] = doc(id); return memo; };
const tg = () => doc('settings').tg || {};
const load = () => { try { docs = JSON.parse(localStorage.getItem(BOX)) || {}; } catch { docs = {}; } memo = null; };
const keep = () => { try { localStorage.setItem(BOX, JSON.stringify(docs)); bad = false; } catch { bad = true; } status(); };
const status = () => { const x = bad ? t('সেভ হচ্ছে না', 'Not saving') : Cloud.on() && Cloud.user() ? { run: t('সিঙ্ক হচ্ছে…', 'Syncing…'), off: t('ইন্টারনেট পেলে সিঙ্ক হবে', 'Will sync when online'), err: t('সিঙ্ক হয়নি', 'Not synced') }[syn] || t('সিঙ্ক আছে', 'Synced') : t('এই ফোনে সেভ আছে', 'Saved on this phone'); if ($('#save').textContent !== x) $('#save').textContent = x; };
const write = (id, path, v) => {
  load(); // অন্য ট্যাবে কিছু লেখা হয়ে থাকলে সেটা রেখে তার ওপর লেখা
  const [a, b] = path.split('/'), o = docs[id] ??= {};
  if (b) (o[a] ??= {})[b] = v; else o[a] = v;
  Cloud.touch(id); memo = null; keep(); draw(); later();
  if (!write.asked) { write.asked = true; navigator.storage?.persist?.().catch(() => {}); }
};

/* ---------- আজ ---------- */
const nav = (what, title, sub, next, extra = '') => `<div class="top"><div class="nav wrap"><button data-act="${what}" data-n="-1" aria-label="${t('আগের', 'Previous')}">‹</button><div><b>${title}</b><span class="sm soft">${sub}</span></div><button data-act="${what}" data-n="1" aria-label="${t('পরের', 'Next')}" ${next ? '' : 'disabled'}>›</button></div>${extra}</div>`;
const SKY = '<svg viewBox="0 0 400 48" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path fill="currentColor" d="M-3000 37h6400v12h-6400z"/><path fill="currentColor" d="M0 48V36h26v-6h20v8h22v-9h5v-15l3-6 3 6v15h9c0-13 12-18 21-23 9 5 21 10 21 23h9V14l3-6 3 6v15h5v9h24v-9h28v6h16v-9h22v12h26v-7h4V20l2-5 2 5v11h7c0-9 8-13 14-16 6 3 14 7 14 16h7V20l2-5 2 5v11h4v6h24v-8h24v7h29v12z"/><g fill="#e3bf6a"><path d="M106 48V37q3-5 6 0v11zM94 48v-8q2-4 4 0v8zM120 48v-8q2-4 4 0v8zM287 48v-9q2-4 4 0v9z"/></g></svg>';
const step = (id, v, label) => `<div class="st"><button id="${id}-" data-step="${id}" data-n="-1" aria-label="${label}${t(' এক কমান', ', one less')}" ${v > 0 && ready ? '' : 'disabled'}>−</button><input class="num" id="${id}" data-set="${id}" inputmode="decimal" autocomplete="off" value="${bn(v)}" aria-label="${label}" ${ready ? '' : 'disabled'}><button id="${id}+" data-step="${id}" data-n="1" aria-label="${label}${t(' এক বাড়ান', ', one more')}" ${ready ? '' : 'disabled'}>+</button></div>`;
const bar = (v, g) => `<div class="bar"><i style="width:${g ? Math.min(100, v / g * 100) : v ? 100 : 0}%"></i></div>`;
const left = (v, g, u) => !g ? t('টার্গেট নেই', 'No target') : v >= g ? t('টার্গেট পূর্ণ', 'Target reached') : t(`টার্গেট ${bn(g)}, বাকি ${bn(g - v)} ${u}`, `Target ${bn(g)}, ${bn(g - v)} ${u} left`);
const ICO = { fajr: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 6v3M4.5 10.5l2 1.5M19.5 10.5l-2 1.5"/>', zuhr: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5"/>', asr: '<circle cx="14" cy="9" r="3.5"/><path d="M14 2.5V4M20.5 9H19M18.6 4.4l-1.1 1.1M3 20h18M6 20l5-7"/>', maghrib: '<path d="M3 17h18M7 17a5 5 0 0110 0M12 4v5M9.5 6.7L12 9.2l2.5-2.5M7 21h10"/>', isha: '<path d="M19.5 14.5A8 8 0 119.5 4.5a6.5 6.5 0 0010 10z"/>' };
const ico = p => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICO[p]}</svg>`;
const anum = (d, p) => A.filter(x => d?.a?.[p + '.' + x]).length;
const PG = () => t('পৃষ্ঠা', 'pages'), TM = () => t('বার', 'times'), WQ = () => t('ওয়াক্ত', 'prayers');
const viewDay = () => {
  const k = ui.day, d = days()[k] || {}, g = target(tg(), k), dis = ready ? '' : 'disabled', L = pref.loc || Times.DEFLOC, w = Times.day(k, L, pref), me = k === today;
  const j = val(d, 'j'), done = P.filter(p => d.p?.[p]).length;
  const sub = me ? t('আজ', 'Today') : k === add(today, -1) ? t('গতকাল', 'Yesterday') : bn(+k.slice(0, 4));
  const hero = me ? `<div class="wrap hero" id="hero"><div class="hx"><span id="hl"></span><b id="hc" role="timer"></b><span id="he"></span></div><div class="hp"><i id="hb"></i></div><div class="hr"><p id="hn"></p><button data-act="toq" id="toq">🕋 ${t('কিবলা', 'Qibla')}</button></div><p id="hw" hidden></p></div>` : '';
  const sum = `<div class="sum">${[[bn(done) + '/' + bn(5), t('ওয়াক্ত লেখা', 'Logged')], [bn(j) + (g.jam ? '/' + bn(g.jam) : ''), t('জামাতে', 'In jamaat')], [bn(val(d, 'az')) + '/' + bn(20), t('নামাজের পরের আমল', 'After-prayer dhikr')]].map(x => `<div><b>${x[0]}</b>${x[1]}</div>`).join('')}</div>`;
  const place = `<p class="plc"><span>📍 ${esc(placeName())}</span><button class="lk" data-act="locate" id="loc1">${t('লোকেশন ঠিক করুন', 'Update location')}</button></p>`;
  const map = !me ? '' : pref.loc ? '<div id="mapslot"></div>' : `<section class="mj"><div class="mh"><h2>Masjid Near Me</h2></div><div class="mask">${ico('fajr')}<p>${t('আশেপাশের মসজিদ, সঠিক ওয়াক্ত আর কিবলা দেখতে লোকেশন দিন।', 'Share your location to see nearby masjids, exact prayer times and the qibla.')}</p><button class="btn pri" data-act="locate" id="loc0">${t('আমার লোকেশন দিন', 'Use my location')}</button><button class="lk" data-tab="set">${t('নিজে জেলা বেছে নিন', 'Choose a district instead')}</button></div></section>`;
  const BN = [t('সূর্যোদয়ের সময়', 'Sunrise'), t('ঠিক দুপুরে', 'Midday'), t('সূর্যাস্তের আগে', 'Before sunset')];
  const bad = `<section class="bad"><h2>${t('নামাজের নিষিদ্ধ সময়', 'Forbidden prayer times')}</h2><div class="b3">${w.bad.map((x, i) => `<div id="bad${i}"><span>${BN[i]}</span><b>${hm(x[0])} – ${hm(x[1])}</b></div>`).join('')}</div><p class="sm soft">${t('এ সময়ে নামাজ পড়া যায় না। শুধু সেদিনের আসর বাকি থাকলে সূর্যাস্তের আগে পড়ে নিতে হবে।', 'Do not pray in these times. Only that day’s Asr, if still missed, must be prayed before sunset.')}</p></section>`;
  return nav('day', `${WD[pref.lang][date(k).getDay()]}, ${dname(k)}`, sub, k < today, hero + SKY) + `<div class="wrap">${map}${bad}</div><div class="wrap day"><section><h2>${t('নামাজ', 'Prayers')}</h2>${place}${sum}${P.map(p => {
    const s = d.p?.[p] || '', on = x => s === x || (x === 'k' && s === 'd'), n = anum(d, p), op = ui.open[k + p] ?? (!!s && s !== 'k');
    return `<div class="w" id="w-${p}"><div class="wh">${ico(p)}<div><b>${pname(p, k)}</b><span class="tm">${hm(w[p][0])} – ${hm(w[p][1])}</span></div><button id="${p}o" data-tog="${p}" aria-expanded="${op}">${t('নামাজের পর', 'After')} ${bn(n)}/${bn(4)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div><p class="nowp" id="n-${p}" hidden></p><div class="o" role="group" aria-label="${pname(p, k)}${t(' কীভাবে পড়েছেন', ', how you prayed')}">${ST().map(([x, l]) => `<button id="${p}${x}" class="b${x}" data-p="${p}" data-s="${x}" aria-pressed="${on(x)}" ${dis}>${l}</button>`).join('')}${on('k') ? `<button id="${p}l" class="late" data-p="${p}" data-s="${s === 'd' ? 'k' : 'd'}" data-late aria-pressed="${s === 'd'}">${s === 'd' ? t('কাযা পড়ে নিয়েছি', 'Made up') : t('এখনো পড়া হয়নি। পড়ে নিলে চাপুন', 'Not made up yet. Tap once you have')}</button>` : ''}</div>${op ? `<div class="az" role="group" aria-label="${pname(p, k)}${t(' নামাজের পরের আমল', ', after-prayer dhikr')}">${A.map(x => `<button id="${p}-${x}" data-a="${p}.${x}" aria-pressed="${!!d.a?.[p + '.' + x]}" ${dis}>${AN(x)[0]}<small>${AN(x)[1]}</small></button>`).join('')}</div><div class="azf"><button id="${p}all" data-all="${p}" ${dis}>${n === 4 ? t('সব টিক তুলে দিন', 'Clear all four') : t('চারটিই পড়েছি', 'I read all four')}</button><button id="${p}r" data-read="${p}">${t('দোয়াগুলো দেখে পড়ুন', 'Read the duas')}</button></div>` : ''}</div>`;
  }).join('')}<p class="sm soft tn">${t(`এশার শেষ সময় ফজর পর্যন্ত, তবে মধ্যরাতের (${hm(w.mid)}) আগে পড়ে নেওয়া উত্তম। সময়গুলো সূর্যের হিসাবে করা; মসজিদের ক্যালেন্ডারে সতর্কতার জন্য কয়েক মিনিট বেশি ধরা থাকতে পারে।`, `Isha lasts until Fajr, but it is better to pray it before midnight (${hm(w.mid)}). Times are calculated from the sun; a masjid calendar may add a few minutes for safety.`)}</p></section><div>${me ? '<div id="qslot"></div>' : ''}<section><h2>${t('কুরআন', 'Quran')}</h2><div class="q">${[['q', t('তিলাওয়াত', 'Recitation')], ['m', t('অর্থসহ পড়া', 'With meaning')]].map(([x, l]) => `<div><b>${l}</b>${step(x, val(d, x), l + ', ' + PG())}${bar(val(d, x), g[x])}<p class="sm soft" style="margin-top:6px">${left(val(d, x), g[x], PG())}</p></div>`).join('')}</div></section>
  <section style="padding-top:0"><h2>${t('প্রতিদিনের যিকির', 'Daily dhikr')}</h2>${g.duas.map(u => { const v = val(d, 'd:' + u.id), ok = u.c && v >= u.c, i = esc(u.id), nm = esc(uname(u)), b = (n, l) => `<button id="t${n}${i}" data-d="${i}" data-n="${n}" ${ready && (n > 0 || v) ? '' : 'disabled'} aria-label="${nm} ${l}">${l}</button>`; return `<div class="dua"><div><strong>${nm}</strong>${u.a ? `<span lang="ar" dir="rtl">${esc(u.a)}</span>` : ''}<p class="sm soft">${left(v, u.c, TM())}</p>${bar(v, u.c)}<div class="row">${u.c >= 200 ? b(100, '+' + bn(100)) : ''}${b(10, '+' + bn(10))}${b(-1, '−' + bn(1))}${u.c && u.c < 200 && !ok ? `<button id="tf${i}" data-d="${i}" data-full="${+u.c}" ${dis}>${t('পূর্ণ করুন', 'Complete')}</button>` : ''}</div></div><button id="tap${i}" class="tap${ok ? ' ok' : ''}" data-d="${i}" data-n="1" ${dis} aria-label="${nm}${t(` এক বাড়ান, এখন ${bn(v)}`, `, add one, now ${bn(v)}`)}">${bn(v)}<small>${u.c ? '/ ' + bn(u.c) : TM()}</small></button></div>`; }).join('') || `<p class="soft" style="margin-top:8px">${t('টার্গেট পাতা থেকে দোয়া যোগ করুন।', 'Add duas from the Targets page.')}</p>`}</section></div></div>`;
};

/* ---------- লোকেশন, ওয়াক্তের ঘড়ি, ম্যাপ, কিবলা ---------- */
const placeName = () => {
  const l = pref.loc || Times.DEFLOC, d = l.src.startsWith('d:') ? Times.DIST.find(x => x[1] === l.src.slice(2)) : Times.near(l), n = d ? t(d[0], d[1]) : digits(l.lat.toFixed(2) + ', ' + l.lon.toFixed(2));
  return !pref.loc ? t(`${n} ধরে দেখানো হচ্ছে`, `Showing ${n}`) : l.src === 'gps' ? t(`আপনার লোকেশন (${n})`, `Your location (${n})`) : n;
};
const setPref = o => { Object.assign(pref, o); try { localStorage.setItem('amoler-khata-prefs', JSON.stringify(pref)); } catch {} };
const locate = quiet => {
  if (!navigator.geolocation) return quiet || toast(t('এই ফোনে লোকেশন পাওয়া যায় না', 'Location is not available here'));
  if (!quiet) toast(t('লোকেশন খোঁজা হচ্ছে…', 'Finding your location…'));
  const ok = p => {
    const l = { lat: +p.coords.latitude.toFixed(4), lon: +p.coords.longitude.toFixed(4), src: 'gps' }; locate.at = Date.now();
    if (!quiet) toast(t('লোকেশন পাওয়া গেছে', 'Location found'));
    if (pref.loc?.src === 'gps' && Times.dist(pref.loc, l) < 150) return;
    setPref({ loc: l }); draw();
  };
  const no = e => {
    if (quiet) return;
    if (e.code === 1) return toast(t('লোকেশনের অনুমতি দেওয়া হয়নি। ফোনের সেটিংস থেকে অনুমতি দিন, বা জেলা বেছে নিন।', 'Location permission was not given. Allow it in phone settings, or choose a district.'), () => { ui.tab = 'set'; draw(); scrollTo(0, 0); }, t('জেলা', 'District'));
    toast(t('লোকেশন পাওয়া যায়নি। ফোনের লোকেশন (GPS) চালু আছে তো?', 'Could not find your location. Is GPS turned on?'), window.AndroidApp?.locationSettings ? () => AndroidApp.locationSettings() : null, t('চালু করুন', 'Turn on'));
  };
  navigator.geolocation.getCurrentPosition(ok, e => e.code === 1 ? no(e) : navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: false, timeout: 15000, maximumAge: 864e5 }), { enableHighAccuracy: true, timeout: 15000, maximumAge: 3e5 });
};
const box = { t, bn, esc, qibla: Times.qibla, dist: Times.dist }, masjid = MapBox.masjid(box), compass = MapBox.compass(box);
const place = () => { // আঁকার পর ম্যাপ আর কম্পাস নিজের জায়গায় বসে
  const L = pref.loc || Times.DEFLOC, q = $('#qslot'), m = $('#mapslot');
  if (m) { m.append(masjid.el); masjid.show(L); }
  if (q) { q.append(compass.el); const id = L.lat + ',' + L.lon + pref.lang; if (place.q !== id) { place.q = id; compass.show(L); } }
};
const span = ms => { const m = Math.max(0, Math.ceil(ms / 60000)), h = Math.floor(m / 60); return h ? t(`${bn(h)} ঘণ্টা ${bn(m % 60)} মিনিট`, `${h} h ${m % 60} min`) : t(`${bn(m)} মিনিট`, `${m} min`); };
const set = (id, x) => { const e = document.getElementById(id); if (!e) return; const h = x == null; if (e.hidden !== h) e.hidden = h; if (!h && e.textContent !== x) e.textContent = x; };
const tick = () => {
  if (ui.tab !== 'day' || document.hidden || !$('#hero') && ui.day !== add(today, -1)) return;
  const n = new Date(), L = pref.loc || Times.DEFLOC, a = Times.at(n, L, pref), W = Times.day(today, L, pref), c = a.cur, nx = a.next;
  if ($('#hero')) {
    const end = c ? c.e : nx.s, ms = Math.max(0, end - n), z = x => String(x).padStart(2, '0'), sec = Math.ceil(ms / 1000);
    set('hl', c ? t(`${pname(c.p, c.day)} শেষ হতে বাকি`, `${pname(c.p, c.day)} ends in`) : t(`${pname(nx.p, nx.day)} শুরু হতে বাকি`, `${pname(nx.p, nx.day)} starts in`));
    set('hc', digits(`${Math.floor(sec / 3600)}:${z(Math.floor(sec / 60) % 60)}:${z(sec % 60)}`));
    set('he', c ? t(`শেষ সময় ${hm(c.e)}`, `Deadline ${hm(c.e)}`) : t(`শুরু ${hm(nx.s)}`, `Starts ${hm(nx.s)}`));
    set('hn', c ? t(`এরপর ${pname(nx.p, nx.day)} ${hm(nx.s)}`, `Next: ${pname(nx.p, nx.day)} ${hm(nx.s)}`) : t('এখন কোনো ফরজ নামাজের ওয়াক্ত নেই', 'No obligatory prayer time right now'));
    set('hw', a.bad < 0 ? null : a.bad === 2 && c?.p === 'asr' ? t(`নিষিদ্ধ সময় চলছে, শেষ ${hm(a.badEnd)}। আজকের আসর বাকি থাকলে এখনই পড়ুন।`, `Forbidden time until ${hm(a.badEnd)}. If today’s Asr is still missed, pray it now.`) : t(`এখন নিষিদ্ধ সময়, শেষ ${hm(a.badEnd)}`, `Forbidden time now, until ${hm(a.badEnd)}`));
    const b = $('#hb'), wd = c ? Math.round((n - c.s) / (c.e - c.s) * 1000) / 10 + '%' : '0%'; if (b.style.width !== wd) b.style.width = wd;
    $('#hero').classList.toggle('hot', !!c && ms < 15 * 60000);
    for (let i = 0; i < 3; i++) document.getElementById('bad' + i)?.classList.toggle('on', a.bad === i);
  }
  for (const p of P) {
    const on = c?.p === p && c.day === ui.day, el = document.getElementById('w-' + p); el?.classList.toggle('cur', on);
    set('n-' + p, on ? t(`ওয়াক্ত চলছে, শেষ হতে ${span(c.e - n)} বাকি`, `Now, ${span(c.e - n)} left`) : null);
    if (el && ui.day === today) el.classList.toggle('past', n >= W[p][1]);
  }
};

/* ---------- নামাজের পর ---------- */
const viewPost = () => {
  const row = (l, t, c = '') => `<div class="r"><span class="lbl ${c}">${l}</span><span>${t}</span></div>`;
  const card = (u, i) => `<article><div class="ch"><span class="no">${bn(i + 1)}</span><h3>${u.t}</h3><span class="ct">${u.c}</span></div>${(u.rows || []).map(([ar, n, m, c]) => `<div class="tr"><span lang="ar" dir="rtl">${ar}</span><span><b>${n}</b><small>${m}</small></span><b>${c}</b></div>`).join('')}${u.pre ? row(t('১০০তম', '100th'), u.pre) : ''}<p class="ar" lang="ar" dir="rtl">${u.ar}</p>${row(t('উচ্চারণ', 'Read'), u.u, 'uu')}${row(t('অর্থ', 'Meaning'), u.m, 'mm')}${u.note ? `<p class="note">✦ ${u.note}</p>` : ''}<p class="src">${t('সূত্র', 'Source')}: ${u.s}</p></article>`;
  const cut = DUAS.findIndex(u => u.on), all = DUAS.map((u, i) => card(pref.lang === 'en' ? { ...u, ...DUAS_EN[i] } : u, i));
  return `<div class="pdf"><div class="cover"><p lang="ar" dir="rtl">أَذْكَارُ مَا بَعْدَ الصَّلَاةِ</p><h2>${t('ফরজ নামাজের পরের দোয়া ও জিকির', 'Duas and dhikr after the obligatory prayer')}</h2><span>${t('আরবি · বাংলা উচ্চারণ · বাংলা অর্থ · হাদিসের সূত্র', 'Arabic · Pronunciation · Meaning · Hadith source')}</span></div>${all.slice(0, cut).join('')}<h2 class="sec">${t('ফজর ও মাগরিবের বিশেষ আমল', 'Special dhikr for Fajr and Maghrib')}</h2>${all.slice(cut).join('')}<p class="foot">${t('বিঃদ্রঃ সালাম ফেরানোর পর ধারাবাহিকভাবে এগুলো পড়া যায়; সব একসাথে না পারলে যতটুকু সম্ভব পড়ুন। বাংলা উচ্চারণ দিয়ে আরবির সঠিক উচ্চারণ পুরোপুরি বোঝানো যায় না, তাই আরবি দেখে পড়া বা কারো কাছ থেকে শুনে শেখা উত্তম। বাংলা অর্থ সহজ ভাবার্থ। হাদিস নম্বর প্রচলিত নম্বর অনুযায়ী।', 'Note: these can be read one after another once the salam is said; if you cannot read them all together, read what you can. Latin letters cannot fully show Arabic pronunciation, so reading the Arabic or learning by listening to someone is better. The meanings are simple paraphrases. Hadith numbers follow the common numbering.')}</p></div>`;
};

/* ---------- মাস ---------- */
const duaList = () => { const m = new Map(); DEF.duas.forEach(u => m.set(u.id, u)); const T = tg(); Object.keys(T).sort().forEach(k => T[k].duas.forEach(u => m.set(u.id, u))); Object.keys(T).forEach(k => norm(T[k]).duas.forEach(u => m.set(u.id, u))); const cur = new Set(target(T, today).duas.map(u => u.id)), D = Object.values(days()); return [...m.values()].filter(u => cur.has(u.id) || D.some(d => val(d, 'd:' + u.id))); };
const metrics = () => [...ST().map(([x, l]) => [x, l, WQ()]), ['q', t('তিলাওয়াত', 'Recitation'), PG()], ['m', t('অর্থসহ', 'With meaning'), PG()], ['az', t('নামাজের পরের আমল', 'After-prayer dhikr'), t('টি', 'items')], ...duaList().map(u => ['d:' + u.id, uname(u), TM()])];
const stack = a => { const n = a.reduce((s, x) => s + x[1], 0); return `<div class="stack">${n ? a.filter(x => x[1]).map(x => `<i class="${x[0]}" style="flex:${x[1]}"></i>`).join('') : '<i class="n" style="flex:1"></i>'}</div>`; };
const mdays = m => { const e = monthEnd(m); return range(m + '-01', e > today ? today : e); };
const viewMonth = () => {
  const m = ui.month, D = days(), ks = mdays(m), s0 = start(D), T = tg(), sum = x => ks.reduce((s, k) => s + val(D[k], x), 0);
  const past = ks.filter(k => s0 && k >= s0 && k < today), none = past.reduce((s, k) => s + P.filter(p => !D[k]?.p?.[p]).length, 0);
  const N = Object.fromEntries(ST().map(([x]) => [x, sum(x)])), tot = ST().reduce((q, [x]) => q + N[x], 0), lead = (date(m + '-01').getDay() + 1) % 7, all = range(m + '-01', monthEnd(m));
  const due = Object.keys(D).sort().flatMap(k => P.filter(p => D[k].p?.[p] === 'k').map(p => [k, p]));
  return nav('month', mname(m), tot ? t(`${bn(tot)} ওয়াক্ত লেখা হয়েছে`, `${bn(tot)} prayers logged`) : t('এ মাসে এখনো নামাজ লেখা হয়নি', 'No prayers logged this month yet'), m < today.slice(0, 7)) + `<div class="wrap two"><section style="padding-top:8px"><div class="big">${ST().map(([c, l]) => `<div><b>${bn(N[c])}</b><span><i class="s ${c}"></i>${l}</span></div>`).join('')}</div>${stack([...Object.entries(N), ['n', none]])}${none ? `<p class="sm soft" style="margin-top:6px"><i class="s n"></i>${t(`${bn(none)} ওয়াক্ত লেখা হয়নি`, `${bn(none)} prayers not logged`)}</p>` : ''}
  <div class="cal">${t('শনি রবি সোম মঙ্গল বুধ বৃহ শুক্র', 'Sat Sun Mon Tue Wed Thu Fri').split(' ').map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(lead)}${all.map(k => { const d = D[k], g = P.map(p => { const x = d?.p?.[p]; return x === 'd' ? 'k' : x || 'n'; }); return `<button data-open="${k}" class="${k === today ? 't' : ''}" ${k > today ? 'disabled' : ''} aria-label="${dname(k)}, ${ST().map(([x, l]) => l + ' ' + bn(val(d, x))).join(', ')}">${bn(+k.slice(8))}<div>${k > today ? '' : g.map(x => `<i class="${x} v${x}"></i>`).join('')}</div></button>`; }).join('')}</div><p class="sm soft" style="margin-top:8px">${t('প্রতিটি দিনে পাঁচটি দাগ, ফজর থেকে এশা। দিনে চাপ দিলে সেদিনের খাতা খুলবে।', 'Each day has five marks, Fajr to Isha. Tap a day to open it.')}</p></section>
  <div><section><h2>${t('কোন ওয়াক্ত কেমন', 'Prayer by prayer')}</h2>${P.map(p => { const c = { j: 0, a: 0, h: 0, k: 0 }; ks.forEach(k => { const x = D[k]?.p?.[p]; if (x) c[x === 'd' ? 'k' : x]++; }); return `<div class="line"><b>${PN(p)}</b>${stack(Object.entries(c))}<span class="soft">${ST().filter(([x]) => c[x]).map(([x, l]) => l + ' ' + bn(c[x])).join(', ') || t('লেখা নেই', 'Nothing logged')}</span></div>`; }).join('')}</section>
  <section><h2>${due.length ? t(`কাযা বাকি ${bn(due.length)} ওয়াক্ত`, `${bn(due.length)} qaza left to make up`) : t('কোনো কাযা বাকি নেই', 'No qaza left')}</h2>${due.slice(0, ui.more ? 200 : 5).map(([k, p]) => `<div class="kz"><span><b>${pname(p, k)}</b> <span class="soft">${dname(k)}</span></span><button class="btn" data-pay="${k}" data-p="${p}">${t('পড়ে নিয়েছি', 'Made up')}</button></div>`).join('')}${due.length > 5 ? `<button class="btn" id="more" data-act="more" style="margin-top:10px">${ui.more ? t('কম দেখান', 'Show less') : t(`বাকি ${bn(due.length - 5)}টি দেখান`, `Show ${bn(due.length - 5)} more`)}</button>` : ''}</section>
  <section><h2>${t('নামাজের পরের আমল, এ মাসে', 'After-prayer dhikr this month')}</h2>${A.map(x => { const v = ks.reduce((q, k) => q + P.filter(p => D[k]?.a?.[p + '.' + x]).length, 0); return `<div class="tot"><p><b>${AN(x)[0]}</b><span>${bn(v)}${tot ? ` / ${bn(tot)}` : ''} ${t('ওয়াক্তে', 'prayers')}</span></p>${bar(v, tot)}</div>`; }).join('')}</section>
  <section><h2>${t('কুরআন ও যিকির, এ মাসে', 'Quran and dhikr this month')}</h2>${metrics().slice(4).filter(x => x[0] !== 'az').map(([x, l, u]) => { const v = sum(x), g = all.reduce((s, k) => s + goal(target(T, k), x), 0); return `<div class="tot"><p><b>${esc(l)}</b><span>${bn(v)}${g ? ` / ${bn(g)}` : ''} ${u}</span></p>${bar(v, g)}</div>`; }).join('')}<button class="btn" data-act="csv" id="csv" style="margin-top:12px">${t('এ মাসের হিসাব নামান (CSV)', 'Download this month (CSV)')}</button></section></div></div>`;
};

/* ---------- গ্রাফ ---------- */
const PR = ['j', 'a', 'h', 'k'], r1 = n => Math.round(n * 10) / 10, change = (a, b) => { if (a == null || b == null) return '–'; const d = r1(r1(a) - r1(b)); return d ? `${d > 0 ? '▲' : '▼'} ${bn(Math.abs(d))}` : t('সমান', 'Same'); };
const viewGraph = () => {
  const D = days(), M = metrics(), cur = M.find(x => x[0] === ui.metric) || M[0], [A, B] = spans(ui.mode, today, ui.month), av = (x, s) => s && avg(D, x, ...s), pr = PR.includes(cur[0]);
  const a = av(cur[0], A), b = av(cur[0], B), wk = ui.mode === 'week', d = a != null && b != null ? r1(r1(a) - r1(b)) : null;
  const head = d == null ? t('তুলনার জন্য আরও কয়েক দিন লিখুন', 'Log a few more days to compare') : t(`${esc(cur[1])} দিনে গড় ${bn(a)} ${cur[2]}, ${wk ? 'আগের ৭ দিনের' : 'আগের মাসের'} ${d ? `চেয়ে ${bn(Math.abs(d))} ${d > 0 ? 'বেড়েছে' : 'কমেছে'}` : 'সমান'}`, `${esc(cur[1])}: ${bn(a)} ${cur[2]} a day, ${d ? `${bn(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than` : 'same as'} the previous ${wk ? '7 days' : 'month'}`);
  const ms = Array.from({ length: 6 }, (_, i) => addMonth(ui.month, i - 5)).map(m => [m, avg(D, cur[0], m + '-01', monthEnd(m) < today ? monthEnd(m) : m === today.slice(0, 7) && today.slice(8) !== '01' ? add(today, -1) : today)]).filter(x => x[1] != null), mx = Math.max(...ms.map(x => x[1]), .1), ks = mdays(ui.month);
  return nav('month', mname(ui.month), t('দিন দিন কত হলো', 'Day by day'), ui.month < today.slice(0, 7)) + `<div class="wrap two"><section style="padding-top:8px"><h2>${head}</h2><div class="seg" role="group" aria-label="${t('তুলনা', 'Compare')}"><button id="mw" data-mode="week" aria-pressed="${wk}">${t('৭ দিন', '7 days')}</button><button id="mm" data-mode="month" aria-pressed="${!wk}">${t('মাস', 'Month')}</button></div>
  <table class="cmp"><thead><tr><th>${t('দিনে গড়', 'Daily average')}</th><th>${wk ? t('শেষ ৭ দিন', 'Last 7 days') : t('এ মাস', 'This month')}</th><th>${wk ? t('আগের ৭ দিন', '7 days before') : t('আগের মাস', 'Last month')}</th><th>${t('বদল', 'Change')}</th></tr></thead><tbody>${M.map(([x, l]) => { const p = av(x, A), q = av(x, B); return `<tr class="${x === cur[0] ? 'on' : ''}"><td><button id="g${esc(x)}" data-metric="${esc(x)}" aria-pressed="${x === cur[0]}">${esc(l)}</button></td><td>${p == null ? '–' : bn(p)}</td><td>${q == null ? '–' : bn(q)}</td><td class="c">${change(p, q)}</td></tr>`; }).join('')}</tbody></table><p class="sm soft" style="margin-top:8px">${t(`আজকের দিন শেষ হয়নি বলে গড়ে ধরা হয়নি।${wk ? '' : ' চলতি মাসের তুলনা আগের মাসের একই কয় দিনের সঙ্গে।'} নামে চাপ দিলে তার গ্রাফ দেখাবে।`, `Today is not over, so it is left out of the average.${wk ? '' : ' This month is compared with the same days of last month.'} Tap a name to see its graph.`)}</p></section>
  <div><section><h2>${pr ? t('পাঁচ ওয়াক্ত', 'Five prayers') : esc(cur[1])}, ${mname(ui.month)}</h2>${pr ? '<div class="leg" style="margin-top:6px">' + ST().map(([x, l]) => `<span><i class="s ${x}"></i>${l}</span>`).join('') + '</div>' : ''}<p id="read" class="soft">${t('দাগে আঙুল রাখলে সেদিনের হিসাব দেখাবে।', 'Touch a bar to see that day.')}</p><svg id="chart" role="img" aria-label="${t('দিনভিত্তিক দাগের গ্রাফ, নিচে টেবিল আছে', 'Bar chart by day, table below')}"></svg>
  <details><summary>${t('টেবিলে দেখুন', 'See as a table')}</summary><table><thead><tr><th>${t('দিন', 'Day')}</th>${pr ? ST().map(x => `<th>${x[1]}</th>`).join('') : `<th>${cur[2]}</th><th>${t('টার্গেট', 'Target')}</th>`}</tr></thead><tbody>${ks.map(k => `<tr><td>${dname(k)}</td>${pr ? PR.map(x => `<td>${bn(val(D[k], x))}</td>`).join('') : `<td>${bn(val(D[k], cur[0]))}</td><td>${bn(goal(target(tg(), k), cur[0]))}</td>`}</tr>`).join('')}</tbody></table></details></section>
  ${ms.length ? `<section><h2>${t(`মাসে মাসে ${esc(cur[1])}, দিনে গড়`, `${esc(cur[1])} by month, daily average`)}</h2><div style="margin-top:8px">${ms.map(([m, v]) => `<div class="mrow"><span class="sm">${MN[pref.lang][+m.slice(5) - 1]}</span><div><i style="width:${v / mx * 100}%;${pr ? `background:var(--${cur[0]})` : ''}"></i></div><b>${bn(v)}</b></div>`).join('')}</div></section>` : ''}</div></div>`;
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
  if (g) o += `<line x1="${L}" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W}" y="${y(g) - 6}" text-anchor="end">${pr ? t('জামাতের টার্গেট', 'Jamaat target') : t('টার্গেট', 'Target')} ${bn(g)}</text>`;
  svg.innerHTML = o;
  svg.onpointermove = svg.onpointerdown = e => { const i = Math.floor((e.clientX - svg.getBoundingClientRect().left - L) / sl), k = ks[i]; if (!k || k > today) return; $('#read').textContent = dname(k) + ': ' + (pr ? ST().map(([q, l]) => l + ' ' + bn(val(D[k], q))).join(', ') : `${bn(val(D[k], x))} (${t('টার্গেট', 'target')} ${bn(goal(target(T, k), x))})`); };
};
const ro = new ResizeObserver(drawChart);

/* ---------- টার্গেট ---------- */
const viewTarget = () => {
  const g = target(tg(), today), row = (id, l, v, u) => `<div class="tg"><div><b>${l}</b><p class="sm soft">${id === 'jam' ? t(`মাসে ${bn(v * 30)} ওয়াক্ত`, `${bn(v * 30)} prayers a month`) : t(`৩০ দিনে ${bn(v * 30)} ${u}`, `${bn(v * 30)} ${u} in 30 days`)}</p></div>${step('T' + id, v, l + t(' টার্গেট', ' target'))}</div>`;
  return `<div class="top"><div class="wrap ph"><h2>${t('প্রতিদিনের টার্গেট', 'Daily targets')}</h2><span>${t('আজ থেকে ধরা হবে, আগের দিনের হিসাব ঠিক থাকবে', 'Counts from today; earlier days stay as they are')}</span></div></div><div class="wrap two"><section><h2>${t('নামাজ ও কুরআন', 'Prayers and Quran')}</h2><p class="soft sm" style="margin-top:4px">${t('টার্গেট না চাইলে ০ দিন।', 'Set 0 for no target.')}</p>${row('jam', t('জামাতে নামাজ', 'Prayers in jamaat'), g.jam)}${row('q', t('তিলাওয়াত, পৃষ্ঠা', 'Recitation, pages'), g.q, PG())}${row('m', t('অর্থসহ পড়া, পৃষ্ঠা', 'With meaning, pages'), g.m, PG())}</section>
  <section><h2>${t('প্রতিদিনের যিকির', 'Daily dhikr')}</h2>${g.duas.map(u => `<div class="tg"><div><b>${esc(uname(u))}</b><br><button class="del" data-del="${esc(u.id)}" ${ready ? '' : 'disabled'}>${t('তালিকা থেকে সরান', 'Remove from list')}</button></div>${step('D' + esc(u.id), u.c, esc(uname(u)) + t(' টার্গেট', ' target'))}</div>`).join('')}<form id="addf"><input id="nn" maxlength="60" placeholder="${t('নতুন দোয়ার নাম', 'New dua name')}" aria-label="${t('নতুন দোয়ার নাম', 'New dua name')}" value="${esc(ui.name)}"><input id="nc" inputmode="numeric" placeholder="${t('কতবার', 'Times')}" aria-label="${t('দিনে কতবার', 'Times a day')}" value="${esc(ui.cnt)}"><button class="btn pri" ${ready ? '' : 'disabled'}>${t('দোয়া যোগ করুন', 'Add dua')}</button></form></section></div>`;
};
const setT = f => { const g = copy(target(tg(), today)); f(g); write('settings', 'tg/' + today, g); };

/* ---------- সেটিংস ---------- */
const solo = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const seg = (opt, list, now, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([v, l]) => `<button id="s-${opt}-${v}" data-opt="${opt}" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join('')}</div>`;
const account = () => {
  const u = Cloud.on() && Cloud.user(), h = `<h2>${t('অ্যাকাউন্ট', 'Account')}</h2>`;
  if (!Cloud.on()) return `<section class="own" id="acc">${h}<p>${t('মোবাইল নম্বর বা ইমেইল দিয়ে লগইন শিগগিরই চালু হবে। ততদিন হিসাব এই ফোনে থাকবে।', 'Login with a mobile number or email is coming soon. Until then your log stays on this phone.')}</p></section>`;
  if (u) return `<section class="own" id="acc">${h}<p><b>${esc(u.show)}</b></p><p class="sm soft">${t('হিসাব আপনার অ্যাকাউন্টে জমা হচ্ছে। অন্য ফোনে একই অ্যাকাউন্টে লগইন করলে সব পাবেন।', 'Your log is saved to your account. Log in on another phone to get it all there.')}</p><div class="two2"><button class="btn" id="sy" data-act="sync">${t('এখনই সিঙ্ক করুন', 'Sync now')}</button><button class="btn" id="lo" data-act="logout">${t('লগআউট', 'Log out')}</button></div>${ui.kill ? `<form id="killf" class="auth"><p class="sm">${t('অ্যাকাউন্ট আর সার্ভারে রাখা সব হিসাব চিরদিনের জন্য মুছে যাবে। এই ফোনের হিসাব থাকবে।', 'Your account and everything saved on the server will be deleted for good. The log on this phone stays.')}</p><input id="kp" type="password" autocomplete="current-password" placeholder="${t('পাসওয়ার্ড', 'Password')}" aria-label="${t('পাসওয়ার্ড', 'Password')}"><button class="btn red">${t('হ্যাঁ, অ্যাকাউন্ট মুছুন', 'Yes, delete my account')}</button></form>` : ''}<button class="del" id="kl" data-act="kill">${ui.kill ? t('না, থাক', 'No, keep it') : t('অ্যাকাউন্ট মুছুন', 'Delete account')}</button></section>`;
  const up = ui.mode2 === 'up';
  return `<section class="own" id="acc">${h}<p>${t('লগইন না করেও অ্যাপ চলে। লগইন করলে ফোন হারালে বা বদলালেও হিসাব ফিরে পাবেন।', 'The app works without logging in. With an account you keep your log even if you lose or change your phone.')}</p><div class="seg" role="group" aria-label="${t('অ্যাকাউন্ট', 'Account')}"><button id="a-in" data-auth="in" aria-pressed="${!up}">${t('লগইন', 'Log in')}</button><button id="a-up" data-auth="up" aria-pressed="${up}">${t('নতুন অ্যাকাউন্ট', 'New account')}</button></div><form id="authf" class="auth"><label for="aw">${t('মোবাইল নম্বর বা ইমেইল', 'Mobile number or email')}</label><input id="aw" inputmode="email" autocapitalize="none" autocomplete="username" placeholder="01XXXXXXXXX" value="${esc(ui.who)}"><label for="ap">${t('পাসওয়ার্ড', 'Password')}${up ? t(' (অন্তত ৬ অক্ষর)', ' (6 or more characters)') : ''}</label><input id="ap" type="password" autocomplete="${up ? 'new-password' : 'current-password'}"><p id="aerr" class="err" role="alert"></p><button class="btn pri">${up ? t('অ্যাকাউন্ট খুলুন', 'Create account') : t('লগইন করুন', 'Log in')}</button></form>${up ? `<p class="sm soft">${t('ইমেইল দিয়ে খুললে পাসওয়ার্ড ভুলে গেলেও ফিরে পাওয়া যায়। শুধু নম্বর দিয়ে খুললে পাসওয়ার্ড লিখে রাখুন, কারণ SMS পাঠানো হয় না।', 'With an email you can reset a forgotten password. With only a number, write the password down, because no SMS is sent.')}</p>` : `<button class="lk" data-act="forgot">${t('পাসওয়ার্ড ভুলে গেছেন?', 'Forgot your password?')}</button>`}</section>`;
};
const own = () => {
  const b = store(BOX + '-backup', '') || (() => { try { return localStorage.getItem(BOX + '-backup') || ''; } catch { return ''; } })();
  const how = /iPhone|iPad/.test(navigator.userAgent) ? t('Safari তে নিচের Share বাটন চাপুন, তারপর "Add to Home Screen"।', 'In Safari tap Share, then "Add to Home Screen".') : t('Chrome এর ওপরের ⋮ মেনু থেকে "Add to Home screen" বা "Install app" চাপুন।', 'In Chrome open the ⋮ menu and tap "Add to Home screen" or "Install app".');
  return `<section class="own"><h2>${t('ব্যাকআপ ফাইল', 'Backup file')}</h2>${solo() ? '' : `<p>${prompt ? t('এক চাপে ফোনে অ্যাপের মতো বসান।', 'Install it on your phone in one tap.') : how}</p>${prompt ? `<button class="btn pri" id="ins" data-act="install">${t('ফোনে অ্যাপ হিসেবে বসান', 'Install as an app')}</button>` : ''}`}<p>${t('লগইন না করলে হিসাব শুধু এই ফোনে থাকে। তখন অ্যাপ বা ব্রাউজারের ডেটা মুছলে কিংবা ফোন বদলালে হিসাব হারাবে, তাই মাসে একবার ব্যাকআপ নিন।', 'Without an account your log is only on this phone. Clearing the app or browser data, or changing phones, would lose it, so take a backup once a month.')}</p><p class="sm soft">${t('শেষ ব্যাকআপ', 'Last backup')}: ${DAY.test(b) ? dname(b) + ' ' + bn(+b.slice(0, 4)) : t('এখনো নেওয়া হয়নি', 'none yet')}</p><div class="two2"><button class="btn" id="bk" data-act="backup">${t('ব্যাকআপ নামান', 'Save backup')}</button><button class="btn" id="rs" data-act="restore">${t('ব্যাকআপ ফেরান', 'Restore backup')}</button></div></section>`;
};
const viewSet = () => {
  const l = pref.loc, ds = [...Times.DIST].sort((a, b) => t(a[0], a[1]).localeCompare(t(b[0], b[1]), pref.lang));
  return `<div class="top"><div class="wrap ph"><h2>${t('সেটিংস', 'Settings')}</h2></div></div><div class="wrap two"><div><section><h2>${t('ভাষা', 'Language')}</h2>${seg('lang', [['bn', 'বাংলা'], ['en', 'English']], pref.lang, t('ভাষা', 'Language'))}<h2>${t('রং', 'Appearance')}</h2>${seg('theme', [['light', t('হালকা', 'Light')], ['dark', t('ডার্ক', 'Dark')], ['night', t('নাইট', 'Night')], ['auto', t('অটো', 'Auto')]], pref.theme, t('রং', 'Appearance'))}<p class="sm soft">${{ light: t('সব সময় হালকা রং।', 'Always light.'), dark: t('সব সময় গাঢ় সবুজ রং।', 'Always dark green.'), night: t('পুরো কালো, নরম সোনালি লেখা। অন্ধকার ঘরে চোখে কম লাগে।', 'Pure black with soft gold text, easy on the eyes in a dark room.'), auto: t('ফোন যখন ডার্ক মোডে যায়, অ্যাপও যায়।', 'Follows your phone’s dark mode.') }[pref.theme]}</p></section>${account()}</div>
  <div><section class="own"><h2>${t('লোকেশন ও ওয়াক্তের হিসাব', 'Location and prayer times')}</h2><p>📍 ${esc(placeName())}</p><button class="btn pri" id="loc2" data-act="locate">${t('ফোনের লোকেশন নিন', 'Use phone location')}</button><label for="dsel">${t('অথবা জেলা বেছে নিন', 'Or choose a district')}</label><select id="dsel" data-sel="dist"><option value="">${t('জেলা…', 'District…')}</option>${ds.map(d => `<option value="${esc(d[1])}" ${l?.src === 'd:' + d[1] ? 'selected' : ''}>${esc(t(d[0], d[1]))}</option>`).join('')}</select>
  <label>${t('আসরের হিসাব', 'Asr calculation')}</label>${seg('mad', [['h', t('হানাফি', 'Hanafi')], ['s', t('শাফেয়ি ও অন্যান্য', 'Shafi’i and others')]], pref.mad, t('আসরের হিসাব', 'Asr calculation'))}
  <label for="msel">${t('ফজর ও এশার হিসাব', 'Fajr and Isha method')}</label><select id="msel" data-sel="mth">${Times.METHODS.map(m => `<option value="${m[0]}" ${pref.mth === m[0] ? 'selected' : ''}>${esc(t(m[1], m[2]))}</option>`).join('')}</select>
  <div class="tg"><div><b>${t('সতর্কতার মিনিট', 'Safety minutes')}</b><p class="sm soft">${t('প্রতি ওয়াক্তের শুরুতে যোগ হবে। মসজিদের ক্যালেন্ডারের সঙ্গে মেলাতে ২ বা ৩ দিন।', 'Added to the start of each prayer. Try 2 or 3 to match your masjid calendar.')}</p></div>${step('Spad', pref.pad, t('সতর্কতার মিনিট', 'Safety minutes'))}</div>
  <p class="sm soft">${t('ওয়াক্ত আর কিবলা ফোনের ভেতরেই হিসাব হয়। শুধু ম্যাপ ও মসজিদ খোঁজার জন্য আপনার কাছাকাছি জায়গাটা OpenStreetMap-কে জানাতে হয়।', 'Prayer times and qibla are worked out on your phone. Only the map and masjid search tell OpenStreetMap roughly where you are.')}</p></section>${own()}</div></div>`;
};

/* ---------- রং ও ভাষা বসানো ---------- */
const night = matchMedia('(prefers-color-scheme:dark)');
const look = () => {
  const r = document.documentElement, th = pref.theme === 'auto' ? night.matches ? 'dark' : 'light' : pref.theme, c = { light: ['#d9f0e4', '#ffffff'], dark: ['#0a2f24', '#0c1512'], night: ['#000000', '#000000'] }[th];
  r.dataset.theme = th; r.lang = pref.lang; $('meta[name=theme-color]').content = c[0];
  document.querySelectorAll('[data-en]').forEach(e => { e.dataset.bn ??= e.textContent; e.textContent = t(e.dataset.bn, e.dataset.en); });
  $('#lang').textContent = t('EN', 'বাং'); $('#lang').setAttribute('aria-label', t('Switch to English', 'বাংলা করুন')); $('#gear').setAttribute('aria-label', t('সেটিংস', 'Settings'));
  document.title = t('আমলের খাতা', 'Amoler Khata');
  try { window.AndroidApp?.bars?.(c[0], c[1], th !== 'light'); } catch {}
};
night.addEventListener('change', look);

/* ---------- আঁকা ও চাপ ---------- */
let last = '', waiting = false;
const draw = () => {
  const n = now(); if (n !== today) { if (ui.day === today) ui.day = n; if (ui.month === today.slice(0, 7)) ui.month = n.slice(0, 7); today = n; }
  const f = document.activeElement; if (f?.tagName === 'INPUT' && app.contains(f)) { waiting = true; return; }
  waiting = false; status();
  const html = { day: viewDay, post: viewPost, month: viewMonth, graph: viewGraph, target: viewTarget, set: viewSet }[ui.tab]();
  document.querySelectorAll('nav button, #gear').forEach(b => b.dataset.tab === ui.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (html === last) return tick();
  const id = app.contains(f) && f.id, open = $('details')?.open; last = html; app.innerHTML = html;
  place(); tick();
  if (id) document.getElementById(id)?.focus({ preventScroll: true }); if (open && $('details')) $('details').open = true;
  ro.disconnect(); if ($('#chart')) { ro.observe($('#chart')); drawChart(); }
};
const setNum = (id, v) => {
  if (id === 'Spad') { setPref({ pad: Math.min(10, Math.round(v)) }); return draw(); }
  if (id === 'q' || id === 'm') return write(ui.day, id, v);
  if (id === 'Tjam') return setT(g => { g.jam = Math.min(5, Math.round(v)); });
  if (id === 'Tq' || id === 'Tm') return setT(g => { g[id[1]] = v; });
  setT(g => { const u = g.duas.find(d => d.id === id.slice(1)); if (u) u.c = Math.round(v); });
};
const getNum = id => { const g = target(tg(), today); return id === 'Spad' ? pref.pad : id === 'q' || id === 'm' ? val(days()[ui.day], id) : id === 'Tjam' ? g.jam : id === 'Tq' || id === 'Tm' ? g[id[1]] : g.duas.find(d => d.id === id.slice(1))?.c || 0; };
const toast = (msg, fn, label) => { undo = fn; $('#toast span').textContent = msg; $('#toast button').textContent = label || t('ফেরান', 'Undo'); $('#toast button').hidden = !fn; $('#toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { $('#toast').hidden = true; }, 7000); };

/* ---------- লগইন ও সিঙ্ক ---------- */
const read = () => { load(); return copy(docs); }, put = o => { docs = o; memo = null; keep(); draw(); };
const syncNow = async loud => {
  if (!Cloud.on() || !Cloud.user()) return true; if (syncNow.on) { syncNow.again = true; return true; }
  syncNow.on = true; syn = 'run'; status(); let ok = true;
  try { await Cloud.sync(read, put); syn = ''; if (loud) toast(t('সিঙ্ক হয়েছে', 'Synced')); } catch (e) {
    ok = false; syn = e.message === 'OFFLINE' ? 'off' : 'err';
    if (e.message === 'EXPIRED') { Cloud.logout(); last = ''; draw(); toast(t('আবার লগইন করতে হবে', 'Please log in again')); } else if (loud) toast(fault(e));
  }
  syncNow.on = false; status(); if (syncNow.again) { syncNow.again = false; later(); } return ok;
};
const later = () => { if (!Cloud.on() || !Cloud.user()) return; clearTimeout(later.t); later.t = setTimeout(syncNow, 3000); };
const fault = e => ({
  OFFLINE: t('ইন্টারনেট পাওয়া যাচ্ছে না', 'No internet connection'), EMAIL_EXISTS: t('এই নম্বর বা ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন।', 'There is already an account with this number or email. Log in instead.'),
  WEAK_PASSWORD: t('পাসওয়ার্ড অন্তত ৬ অক্ষরের দিন', 'Use a password of 6 or more characters'), TOO_MANY_ATTEMPTS_TRY_LATER: t('অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার করুন।', 'Too many tries. Please wait a while.'),
  USER_DISABLED: t('এই অ্যাকাউন্ট বন্ধ করা আছে', 'This account is disabled')
}[e.message] || (/PASSWORD|CREDENTIALS|EMAIL_NOT_FOUND/.test(e.message) ? t('নম্বর/ইমেইল বা পাসওয়ার্ড মেলেনি', 'The number/email or password is wrong') : t('এখন করা যাচ্ছে না, একটু পরে আবার চেষ্টা করুন', 'That did not work, please try again soon') + ` (${e.message})`));
const signIn = async () => {
  const id = Cloud.ident(ui.who), pass = $('#ap').value, err = $('#aerr'), b = $('#authf .pri'), up = ui.mode2 === 'up';
  if (!id) return err.textContent = t('সঠিক মোবাইল নম্বর বা ইমেইল দিন', 'Enter a valid mobile number or email');
  if (pass.length < 6) return err.textContent = t('পাসওয়ার্ড অন্তত ৬ অক্ষরের', 'The password has 6 or more characters');
  err.textContent = ''; b.disabled = true;
  try { await Cloud[up ? 'signup' : 'login'](id, pass); } catch (e) { b.disabled = false; return err.textContent = fault(e); }
  const o = Cloud.owner(); // ফোনে অন্য অ্যাকাউন্টের হিসাব থাকলে সেটা এই অ্যাকাউন্টে মেশে না, আলাদা কপি থাকে
  if (o && o !== Cloud.user().uid) { try { localStorage.setItem(BOX + '-old', JSON.stringify(docs)); } catch {} Cloud.forget(); put({}); }
  document.activeElement?.blur(); ui.who = ''; last = ''; draw(); toast(up ? t('অ্যাকাউন্ট খোলা হয়েছে', 'Account created') : t('লগইন হয়েছে', 'Logged in')); syncNow();
};
const forgot = async () => {
  const id = Cloud.ident(ui.who), err = $('#aerr');
  if (!id || id.phone) return err.textContent = id ? t('নম্বর দিয়ে খোলা অ্যাকাউন্টের পাসওয়ার্ড ফেরানো যায় না।', 'A password for a number account cannot be reset.') : t('উপরে আপনার ইমেইল লিখে আবার চাপুন', 'Type your email above, then tap again');
  try { await Cloud.reset(id.mail); toast(t('এই ইমেইলে অ্যাকাউন্ট থাকলে পাসওয়ার্ড বদলানোর লিংক গেছে। Spam-ও দেখুন।', 'If this email has an account, a reset link is on its way. Check spam too.')); } catch (e) { err.textContent = fault(e); }
};
const logout = async () => {
  const ok = await syncNow(); Cloud.logout(); syn = ''; last = ''; draw();
  toast(ok ? t('লগআউট হয়েছে। হিসাব এই ফোনেও আছে।', 'Logged out. Your log is still on this phone.') : t('লগআউট হয়েছে। শেষ লেখাগুলো সার্ভারে যায়নি, ফোনে আছে।', 'Logged out. The latest entries did not reach the server but are on this phone.'), ok ? () => { Cloud.forget(); put({}); } : null, t('ফোন থেকে মুছুন', 'Clear phone'));
};
const kill = async () => {
  const id = Cloud.ident(Cloud.user().show), p = $('#kp').value; document.activeElement?.blur();
  try { await Cloud.remove(id, p); ui.kill = false; last = ''; draw(); toast(t('অ্যাকাউন্ট মুছে গেছে', 'Account deleted')); } catch (e) { toast(fault(e)); }
};

/* ---------- ফাইল ---------- */
const save = async (name, text, type) => {
  const f = new File([text], name, { type });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch { return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return true;
};
const backup = async () => { if (await save(`amoler-khata-backup-${today}.json`, JSON.stringify({ app: 'amoler-khata', v: 1, date: today, docs }), 'application/json')) { try { localStorage.setItem(BOX + '-backup', today); } catch {} draw(); toast(t('ব্যাকআপ ফাইল তৈরি হয়েছে', 'Backup file saved')); } };
// ফাইল থেকে শুধু চেনা ঘরগুলো নেওয়া হয়
const clean = raw => {
  const n = v => Math.min(99999, Math.max(0, +v || 0)), out = {}, tx = v => String(v ?? '').slice(0, 60);
  const duas = a => (Array.isArray(a) ? a : []).slice(0, 60).map(u => ({ id: tx(u.id).replace(/[^\w-]/g, ''), n: tx(u.n), a: tx(u.a), c: n(u.c) })).filter(u => u.id && u.n);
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
  let got; try { const j = JSON.parse(await f.text()); if (j.app !== 'amoler-khata') throw 0; got = clean(j.docs); } catch { return toast(t('এটা আমলের খাতার ব্যাকআপ ফাইল নয়', 'This is not an Amoler Khata backup file')); }
  const old = read(), ids = Object.keys(got), c = ids.filter(k => DAY.test(k)).length, all = o => { ids.forEach(Cloud.touch); put(o); later(); };
  all({ ...docs, ...got }); toast(t(`${bn(c)} দিনের হিসাব ফিরেছে`, `Restored ${bn(c)} days`), () => all(old));
};
const csv = async () => {
  const D = days(), M = metrics(), S = { j: t('জামাতে', 'Jamaat'), a: t('মসজিদে একা', 'Masjid, alone'), h: t('বাসায়', 'At home'), k: t('কাযা (বাকি)', 'Qaza (due)'), d: t('কাযা (আদায়)', 'Qaza (made up)') }, q = s => '"' + String(s).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
  const rows = [[t('তারিখ', 'Date'), ...P.map(PN), ...M.slice(4).map(x => x[1])], ...mdays(ui.month).map(k => [k, ...P.map(p => S[D[k]?.p?.[p]] || ''), ...M.slice(4).map(x => val(D[k], x[0]))])];
  save(`amoler-khata-${ui.month}.csv`, '\ufeff' + rows.map(r => r.map(q).join(',')).join('\n'), 'text/csv');
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const s = b.dataset;
  if (s.tab) { if (masjid.full()) masjid.setFull(false); ui.tab = s.tab; ui.kill = false; if (s.tab === 'day' || s.tab === 'post') ui.day = today; if (s.tab !== 'day') ui.month = today.slice(0, 7); draw(); scrollTo(0, 0); }
  else if (s.opt) { setPref({ [s.opt]: s.v }); look(); if (s.opt === 'lang') { masjid.text(); compass.text(); place.q = ''; } draw(); }
  else if (s.act === 'lang') { setPref({ lang: t('en', 'bn') }); look(); masjid.text(); place.q = ''; draw(); }
  else if (s.act === 'locate') locate();
  else if (s.act === 'mapfull') masjid.setFull(!masjid.full());
  else if (s.act === 'toq') compass.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  else if (s.act === 'mapretry') masjid.retry();
  else if (s.pin) masjid.pin(+s.pin);
  else if (s.act === 'sync') syncNow(true);
  else if (s.act === 'logout') logout();
  else if (s.act === 'kill') { ui.kill = !ui.kill; draw(); }
  else if (s.act === 'forgot') forgot();
  else if (s.auth) { ui.mode2 = s.auth; draw(); }
  else if (s.act === 'day') { ui.day = add(ui.day, +s.n); draw(); }
  else if (s.act === 'month') { ui.month = addMonth(ui.month, +s.n); draw(); }
  else if (s.act === 'csv') csv();
  else if (s.act === 'backup') backup();
  else if (s.act === 'restore') $('#file').click();
  else if (s.act === 'install') { prompt?.prompt(); prompt = null; draw(); }
  else if (s.act === 'more') { ui.more = !ui.more; draw(); }
  else if (s.act === 'undo') { $('#toast').hidden = true; undo?.(); }
  else if (s.open) { ui.day = s.open; ui.tab = 'day'; draw(); scrollTo(0, 0); }
  else if (s.pay) { const { pay, p } = s; write(pay, 'p/' + p, 'd'); toast(t(`${pname(p, pay)}, ${dname(pay)} আদায় লেখা হলো`, `${pname(p, pay)}, ${dname(pay)} marked as made up`), () => write(pay, 'p/' + p, 'k')); }
  else if (s.p) { const c = days()[ui.day]?.p?.[s.p] || ''; write(ui.day, 'p/' + s.p, !('late' in s) && (c === s.s || (s.s === 'k' && c === 'd')) ? '' : s.s); }
  else if (s.a) write(ui.day, 'a/' + s.a, days()[ui.day]?.a?.[s.a] ? 0 : 1);
  else if (s.all) { const on = anum(days()[ui.day], s.all) < 4 ? 1 : 0; ui.open[ui.day + s.all] = true; for (const x of A) write(ui.day, 'a/' + s.all + '.' + x, on); }
  else if (s.tog) { ui.open[ui.day + s.tog] = b.getAttribute('aria-expanded') !== 'true'; draw(); }
  else if (s.read) { ui.tab = 'post'; draw(); scrollTo(0, 0); }
  else if (s.d) {
    const day = ui.day, v = val(days()[day], 'd:' + s.d), to = s.full ? +s.full : Math.max(0, v + +s.n);
    if (to > v) try { navigator.vibrate?.(12); } catch {}
    write(day, 'd/' + s.d, to);
    if (to - v >= 10) toast(t(`${bn(to - v)} যোগ হলো, মোট ${bn(to)}`, `Added ${bn(to - v)}, total ${bn(to)}`), () => write(day, 'd/' + s.d, Math.max(0, val(days()[day], 'd:' + s.d) - (to - v))));
  }
  else if (s.step) { const v = getNum(s.step), z = s.step[0] === 'D' && v >= 100 ? (v >= 1000 ? 100 : 10) : 1; setNum(s.step, Math.max(0, v + +s.n * z)); }
  else if (s.metric) { ui.metric = s.metric; draw(); if (innerWidth < 800) $('#read').parentElement.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (s.mode) { ui.mode = s.mode; draw(); }
  else if (s.del) { const old = target(tg(), today), u = old.duas.find(d => d.id === s.del), i = old.duas.indexOf(u); setT(g => { g.duas = g.duas.filter(d => d.id !== s.del); }); toast(t(`${u.n} সরানো হয়েছে`, `${uname(u)} removed`), () => setT(g => { g.duas.splice(i, 0, u); })); }
});
app.addEventListener('focusin', e => { if (e.target.classList.contains('num')) e.target.select(); });
app.addEventListener('input', e => { const x = { nn: 'name', nc: 'cnt', aw: 'who' }[e.target.id]; if (x) ui[x] = e.target.value; });
app.addEventListener('change', e => {
  const { set: id, sel } = e.target.dataset, v = e.target.value;
  if (id) { const n = num(v); last = ''; setNum(id, n); }
  else if (sel === 'mth') { setPref({ mth: v }); draw(); }
  else if (sel === 'dist') { const d = Times.DIST.find(x => x[1] === v); if (d) { setPref({ loc: { lat: d[2], lon: d[3], src: 'd:' + d[1] } }); draw(); toast(t(`${d[0]} ধরে সময় দেখানো হবে`, `Times are now for ${d[1]}`)); } }
});
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.set) e.target.blur(); });
app.addEventListener('focusout', () => setTimeout(() => { if (waiting) draw(); }));
app.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'authf') return signIn(); if (e.target.id === 'killf') return kill();
  const n = ui.name.trim(); if (!n) return $('#nn').focus(); const c = Math.round(num(ui.cnt)); ui.name = ui.cnt = ''; document.activeElement?.blur(); setT(g => { g.duas.push({ id: 'u' + Date.now().toString(36), n, a: '', c }); });
});
$('#file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) restore(f); });
const fresh = () => { if (pref.loc?.src === 'gps' && !(Date.now() - locate.at < 6e5)) locate(true); }; // ফোন নিয়ে অন্য জায়গায় গেলে সময়ও বদলায়
document.addEventListener('visibilitychange', () => { if (!document.hidden) { load(); draw(); fresh(); syncNow(); } });
addEventListener('online', () => { syncNow(); if (pref.loc && $('#mapslot')) masjid.retry(); });
addEventListener('storage', e => { if (e.key === BOX) { load(); draw(); } });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; draw(); });
setInterval(() => { if (now() !== today) draw(); else tick(); }, 1000);
window.appBack = () => { if (masjid.full()) { masjid.setFull(false); return true; } if (ui.tab === 'day' && ui.day === today) return false; ui.tab = 'day'; ui.day = today; draw(); scrollTo(0, 0); return true; };
load(); look(); draw(); fresh(); syncNow();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
