// ওয়াক্তের হিসাব: শুরু, শেষ, নিষিদ্ধ সময়, কিবলা। ইন্টারনেট লাগে না (lib/adhan.js সূর্যের অবস্থান থেকে হিসাব করে)।
const Times = (() => {
  const A = typeof adhan !== 'undefined' ? adhan : require('./lib/adhan.js'), C = typeof Calc !== 'undefined' ? Calc : require('./calc.js');
  const P = C.P, MIN = 60000;
  const DIST = [['বাগেরহাট','Bagerhat',22.65,89.79], ['বান্দরবান','Bandarban',22.2,92.22], ['বরগুনা','Barguna',22.16,90.13], ['বরিশাল','Barishal',22.7,90.37], ['ভোলা','Bhola',22.69,90.65], ['বগুড়া','Bogura',24.85,89.38], ['ব্রাহ্মণবাড়িয়া','Brahmanbaria',23.96,91.11], ['চাঁদপুর','Chandpur',23.23,90.67], ['চাঁপাইনবাবগঞ্জ','Chapainababganj',24.6,88.28], ['চট্টগ্রাম','Chattogram',22.34,91.83], ['চুয়াডাঙ্গা','Chuadanga',23.64,88.84], ['কক্সবাজার',"Cox's Bazar",21.44,91.97], ['কুমিল্লা','Cumilla',23.47,91.18], ['ঢাকা','Dhaka',23.71,90.41], ['দিনাজপুর','Dinajpur',25.62,88.64], ['ফরিদপুর','Faridpur',23.61,89.84], ['ফেনী','Feni',23.02,91.38], ['গাইবান্ধা','Gaibandha',25.33,89.53], ['গাজীপুর','Gazipur',24,90.43], ['গোপালগঞ্জ','Gopalganj',23.01,89.83], ['হবিগঞ্জ','Habiganj',24.37,91.42], ['জামালপুর','Jamalpur',24.94,89.94], ['যশোর','Jashore',23.17,89.21], ['ঝালকাঠি','Jhalokati',22.64,90.2], ['ঝিনাইদহ','Jhenaidah',23.54,89.15], ['জয়পুরহাট','Joypurhat',25.1,89.04], ['খাগড়াছড়ি','Khagrachhari',23.12,91.98], ['খুলনা','Khulna',22.82,89.57], ['কিশোরগঞ্জ','Kishoreganj',24.44,90.78], ['কুড়িগ্রাম','Kurigram',25.81,89.64], ['কুষ্টিয়া','Kushtia',23.9,89.12], ['লক্ষ্মীপুর','Lakshmipur',22.94,90.84], ['লালমনিরহাট','Lalmonirhat',25.92,89.45], ['মাদারীপুর','Madaripur',23.16,90.19], ['মাগুরা','Magura',23.49,89.42], ['মানিকগঞ্জ','Manikganj',23.86,90], ['মেহেরপুর','Meherpur',23.76,88.63], ['মৌলভীবাজার','Moulvibazar',24.48,91.78], ['মুন্সিগঞ্জ','Munshiganj',23.54,90.54], ['ময়মনসিংহ','Mymensingh',24.75,90.41], ['নওগাঁ','Naogaon',24.83,88.92], ['নড়াইল','Narail',23.17,89.51], ['নারায়ণগঞ্জ','Narayanganj',23.63,90.5], ['নরসিংদী','Narsingdi',23.93,90.72], ['নাটোর','Natore',24.42,89], ['নেত্রকোণা','Netrakona',24.87,90.73], ['নীলফামারী','Nilphamari',25.93,88.86], ['নোয়াখালী','Noakhali',22.87,91.1], ['পাবনা','Pabna',24,89.23], ['পঞ্চগড়','Panchagarh',26.34,88.55], ['পটুয়াখালী','Patuakhali',22.36,90.33], ['পিরোজপুর','Pirojpur',22.58,90], ['রাজবাড়ী','Rajbari',23.76,89.64], ['রাজশাহী','Rajshahi',24.37,88.56], ['রাঙ্গামাটি','Rangamati',22.66,92.18], ['রংপুর','Rangpur',25.76,89.24], ['সাতক্ষীরা','Satkhira',22.72,89.07], ['শরীয়তপুর','Shariatpur',23.21,90.35], ['শেরপুর','Sherpur',25.02,90.02], ['সিরাজগঞ্জ','Sirajganj',24.45,89.7], ['সুনামগঞ্জ','Sunamganj',25.07,91.4], ['সিলেট','Sylhet',24.89,91.87], ['টাঙ্গাইল','Tangail',24.26,89.92], ['ঠাকুরগাঁও','Thakurgaon',26.03,88.46]];
  const METHODS = [['Karachi', 'বাংলাদেশ, ভারত, পাকিস্তান (করাচি)', 'Bangladesh, India, Pakistan (Karachi)'], ['MuslimWorldLeague', 'মুসলিম ওয়ার্ল্ড লীগ', 'Muslim World League'], ['UmmAlQura', 'সৌদি আরব (উম্মুল কুরা)', 'Saudi Arabia (Umm al-Qura)'], ['Dubai', 'আরব আমিরাত', 'UAE (Dubai)'], ['Kuwait', 'কুয়েত', 'Kuwait'], ['Qatar', 'কাতার', 'Qatar'], ['Egyptian', 'মিশর', 'Egypt'], ['Turkey', 'তুরস্ক', 'Turkey'], ['Singapore', 'মালয়েশিয়া, সিঙ্গাপুর', 'Malaysia, Singapore'], ['NorthAmerica', 'উত্তর আমেরিকা (ISNA)', 'North America (ISNA)'], ['MoonsightingCommittee', 'যুক্তরাজ্য (মুনসাইটিং কমিটি)', 'UK (Moonsighting Committee)']];
  const DEFLOC = { lat: 23.71, lon: 90.41, src: 'd:Dhaka' };
  const raw = (k, loc, o) => {
    const c = new A.Coordinates(loc.lat, loc.lon), p = A.CalculationMethod[o.mth || 'Karachi']();
    p.madhab = o.mad === 's' ? A.Madhab.Shafi : A.Madhab.Hanafi; p.rounding = A.Rounding.None;
    p.highLatitudeRule = A.HighLatitudeRule.recommended(c);
    p.methodAdjustments = { ...p.methodAdjustments, dhuhr: Math.max(1, p.methodAdjustments.dhuhr || 0) }; // সূর্য হেলে পড়ার জন্য অন্তত ১ মিনিট
    return new A.PrayerTimes(c, C.date(k), p);
  };
  // শুরুর সময় পরের পুরো মিনিটে, শেষের সময় আগের পুরো মিনিটে: ওয়াক্তের বাইরে যেন কখনো না পড়ে
  const up = d => new Date(Math.ceil(d / MIN) * MIN), down = d => new Date(Math.floor(d / MIN) * MIN), plus = (d, m) => new Date(+d + m * MIN);
  const cache = new Map();
  const day = (k, loc, o = {}) => {
    const id = [k, loc.lat, loc.lon, o.mth, o.mad, o.pad].join(); if (cache.has(id)) return cache.get(id);
    const t = raw(k, loc, o), n = raw(C.add(k, 1), loc, o), s = d => plus(up(d), +o.pad || 0);
    const r = {
      fajr: [s(t.fajr), down(t.sunrise)], zuhr: [s(t.dhuhr), down(t.asr)], asr: [s(t.asr), down(t.sunset)],
      maghrib: [s(t.maghrib), down(t.isha)], isha: [s(t.isha), down(n.fajr)], sunrise: down(t.sunrise), sunset: up(t.sunset)
    };
    r.bad = [[r.sunrise, plus(up(t.sunrise), 15)], [plus(r.zuhr[0], -5), r.zuhr[0]], [plus(down(t.sunset), -15), up(t.sunset)]];
    r.mid = down(new Date((+t.sunset + +n.fajr) / 2));
    if (cache.size > 60) cache.clear(); cache.set(id, r); return r;
  };
  // এই মুহূর্তে কোন ওয়াক্ত চলছে। ফজরের আগে আগের দিনের এশা চলে।
  const at = (now, loc, o) => {
    const k = C.key(now), t = day(k, loc, o), y = C.add(k, -1), list = [[y, 'isha', ...day(y, loc, o).isha], ...P.map(p => [k, p, ...t[p]]), [C.add(k, 1), 'fajr', ...day(C.add(k, 1), loc, o).fajr]];
    const c = list.find(x => now >= x[2] && now < x[3]), nx = list.find(x => x[2] > now), b = t.bad.findIndex(x => now >= x[0] && now < x[1]);
    return { cur: c && { day: c[0], p: c[1], s: c[2], e: c[3] }, next: nx && { day: nx[0], p: nx[1], s: nx[2] }, bad: b, badEnd: b < 0 ? null : t.bad[b][1] };
  };
  const R = Math.PI / 180;
  const dist = (a, b) => { const x = Math.sin((b.lat - a.lat) * R / 2) ** 2 + Math.cos(a.lat * R) * Math.cos(b.lat * R) * Math.sin((b.lon - a.lon) * R / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(x)); };
  const near = l => { let m = null, q = 1e9; for (const d of DIST) { const x = dist(l, { lat: d[2], lon: d[3] }); if (x < q) { q = x; m = d; } } return q < 60000 ? m : null; };
  const qibla = l => A.Qibla(new A.Coordinates(l.lat, l.lon));
  return { DIST, METHODS, DEFLOC, day, at, dist, near, qibla };
})();
if (typeof module !== 'undefined') module.exports = Times;
