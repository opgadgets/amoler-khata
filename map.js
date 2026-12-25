// Masjid Near Me ম্যাপ আর কিবলা কম্পাস। দুটোই নিজের ঘর (el) একবার বানায়, পাতা নতুন করে আঁকলেও সেটাই থাকে।
// ম্যাপের ছবি ও মসজিদের তালিকা OpenStreetMap থেকে আসে, তাই ইন্টারনেট লাগে।
const MapBox = (() => {
  const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', KEY = 'amoler-khata-masjid';
  const APIS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  const make = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const DOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5c.6 1 .6 1.600 0 2.300C15.500 6.600 18 8.600 18 11.500H6c0-2.900 2.500-4.900 6-6.700-.6-.7-.6-1.300 0-2.300zM5 13h14v8h-5v-3a2 2 0 00-4 0v3H5zM2 9.500l1-2 1 2V21H2zM20 9.500l1-2 1 2V21h-2z"/></svg>';

  const masjid = ({ t, bn, esc, qibla, dist }) => {
    const el = make('section', 'mj'), head = make('div', 'mh'), hold = make('div', 'mm'), list = make('div', 'ml'), area = make('button', 'btn pri area');
    el.append(head, hold, list); hold.append(make('div', 'mv')); area.hidden = true; hold.append(area);
    let map, pins, meDot, line, loc = null, items = [], state = '', full = false, run = 0, tries = 0;
    const km = m => m < 1000 ? bn(Math.round(m / 10) * 10) + t(' মিটার', ' m') : bn(m / 1000, 1) + t(' কিমি', ' km');
    const go = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}&travelmode=walking`;
    const name = p => t(p.bn || p.n, p.en || p.n) || t('মসজিদ (নাম দেওয়া নেই)', 'Masjid (no name given)');
    const text = () => {
      head.innerHTML = `<h2>Masjid Near Me</h2>${loc ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/mosque/@${loc.lat},${loc.lon},15z">Google Maps</a>` : ''}<button class="btn ic" data-act="mapfull" aria-label="${full ? t('ছোট করুন', 'Make smaller') : t('বড় করুন', 'Full screen')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${full ? 'M6 6l12 12M18 6L6 18' : 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7'}"/></svg></button>`;
      area.textContent = t('এই এলাকায় খুঁজুন', 'Search this area');
      const msg = { load: t('কাছের মসজিদ খোঁজা হচ্ছে…', 'Looking for nearby masjids…'), off: t('ইন্টারনেট নেই। ম্যাপ দেখতে ইন্টারনেট চালু করুন।', 'No internet. Turn it on to see the map.'), fail: t('মসজিদের তালিকা এখন আনা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন, বা Google Maps-এ দেখুন।', 'The masjid list could not be loaded now. Try again soon, or use Google Maps.'), none: t('এই ম্যাপে আশেপাশে কোনো মসজিদ যোগ করা নেই। Google Maps-এ দেখুন।', 'This map has no masjid listed nearby. Try Google Maps.') }[state];
      list.innerHTML = (msg ? `<p class="soft sm">${msg}${state === 'fail' || state === 'off' ? ` <button class="lk" data-act="mapretry">${t('আবার চেষ্টা', 'Try again')}</button>` : ''}</p>` : '') + items.slice(0, full ? 40 : 3).map((p, i) => `<div class="mi"><button data-pin="${i}"><b>${esc(name(p))}</b><span class="soft sm">${km(p.d)}</span></button><a class="btn" target="_blank" rel="noopener" href="${go(p)}">${t('পথ দেখুন', 'Directions')}</a></div>`).join('') + (items.length > 3 && !full ? `<button class="lk" data-act="mapfull">${t(`আরও ${bn(items.length - 3)}টি মসজিদ ম্যাপে দেখুন`, `See ${items.length - 3} more on the map`)}</button>` : '');
    };
    const plot = () => {
      pins.clearLayers();
      items.forEach((p, i) => { p.pin = L.marker([p.lat, p.lon], { title: name(p), alt: name(p), icon: L.divIcon({ className: 'pin' + (i ? '' : ' first'), html: DOME, iconSize: [30, 30], iconAnchor: [15, 15] }) }).bindPopup(`<b>${esc(name(p))}</b><br>${km(p.d)}<br><a target="_blank" rel="noopener" href="${go(p)}">${t('পথ দেখুন', 'Directions')}</a>`).addTo(pins); });
    };
    const fit = () => { const n = items.slice(0, 5).map(p => [p.lat, p.lon]); n.length ? map.fitBounds([[loc.lat, loc.lon], ...n], { padding: [34, 34], maxZoom: 17, animate: false }) : map.setView([loc.lat, loc.lon], 15, { animate: false }); };
    const ask = async (c, r) => {
      const q = `[out:json][timeout:20];nwr(around:${r},${c.lat.toFixed(3)},${c.lon.toFixed(3)})[amenity=place_of_worship][religion=muslim];out tags center 100;`;
      // ফ্রি সার্ভারগুলো মাঝে মাঝে ধীর থাকে: ৫ সেকেন্ড পরপর পরেরটাকেও বলা হয়, যেটা আগে উত্তর দেয় সেটাই নেওয়া হয়
      const s = new AbortController(), one = async (u, n) => {
        await new Promise(k => setTimeout(k, n * 5000)); if (s.signal.aborted) throw 0;
        const x = await fetch(u, { method: 'POST', body: new URLSearchParams({ data: q }), signal: s.signal }); if (!x.ok) throw 0;
        const y = await x.json(); if (!y.elements.length && /error|timed out/i.test(y.remark || '')) throw 0;
        return y.elements.map(e => ({ lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, n: e.tags?.name || '', bn: e.tags?.['name:bn'] || '', en: e.tags?.['name:en'] || '' })).filter(p => p.lat);
      };
      const tm = setTimeout(() => s.abort(), 35000);
      try { return await Promise.any(APIS.map(one)); } catch { return null; } finally { clearTimeout(tm); s.abort(); }
    };
    const use = got => { items = got.map(p => ({ ...p, d: dist(loc, p) })).sort((a, b) => a.d - b.d); state = items.length ? '' : 'none'; plot(); text(); };
    const search = async (c, moved) => {
      const me = ++run; let old = null; area.hidden = true;
      if (!moved) { try { old = JSON.parse(localStorage.getItem(KEY)); } catch {} if (old && dist(old, c) > 700) old = null; if (old) { use(old.list); fit(); if (Date.now() - old.at < 6048e5) return; } }
      state = 'load'; text();
      let got = await ask(c, 2500); if (me !== run) return;
      if (got && got.length < 3) { got = await ask(c, 8000) || got; if (me !== run) return; }
      if (!got) { if (!moved && tries++ < 4) setTimeout(() => { if (me === run) search(loc); }, 20000); if (old) return use(old.list); state = navigator.onLine === false ? 'off' : 'fail'; return text(); }
      tries = 0; use(got); if (!moved) { fit(); try { localStorage.setItem(KEY, JSON.stringify({ lat: c.lat, lon: c.lon, at: Date.now(), list: got })); } catch {} }
    };
    const setFull = v => {
      full = v; el.classList.toggle('full', v); document.documentElement.classList.toggle('lock', v);
      for (const h of ['dragging', 'touchZoom', 'doubleClickZoom', 'scrollWheelZoom']) map?.[h][v ? 'enable' : 'disable']();
      area.hidden = true; text(); if (map) { map.invalidateSize({ animate: false }); fit(); }
    };
    area.onclick = () => { const c = map.getCenter(); search({ lat: c.lat, lon: c.lng }, true); };
    return {
      el, text: () => { text(); if (map) plot(); }, full: () => full, setFull, retry: () => { tries = 0; search(loc); },
      pin: i => { if (!items[i]) return; map.setView([items[i].lat, items[i].lon], 17, { animate: false }); items[i].pin.openPopup(); },
      show: l => {
        if (loc && l.lat === loc.lat && l.lon === loc.lon) return map.invalidateSize({ animate: false });
        loc = l;
        if (!map) {
          map = L.map(hold.firstChild, { zoomControl: false, dragging: false, touchZoom: false, doubleClickZoom: false, scrollWheelZoom: false, attributionControl: true });
          map.attributionControl.setPrefix(false);
          L.tileLayer(TILES, { maxZoom: 19, attribution: '© <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', ...(globalThis.AndroidApp ? { referrerPolicy: 'no-referrer' } : {}) }).addTo(map);
          pins = L.layerGroup().addTo(map); map.setView([l.lat, l.lon], 15);
          map.on('dragend', () => { if (full) area.hidden = false; }); map.on('click', () => { if (!full) setFull(true); });
        }
        meDot?.remove(); line?.remove();
        meDot = L.marker([l.lat, l.lon], { icon: L.divIcon({ className: 'me', iconSize: [18, 18] }), interactive: false, zIndexOffset: 900 }).addTo(map);
        const q = qibla(l) * Math.PI / 180, k = 0.06; line = L.polyline([[l.lat, l.lon], [l.lat + k * Math.cos(q), l.lon + k * Math.sin(q) / Math.cos(l.lat * Math.PI / 180)]], { color: '#b8860b', weight: 3, dashArray: '7 7', interactive: false }).addTo(map);
        map.invalidateSize({ animate: false }); map.setView([l.lat, l.lon], 15, { animate: false }); search(l);
      }
    };
  };

  /* ---------- কিবলা কম্পাস ---------- */
  const compass = ({ t, bn, qibla }) => {
    const el = make('section', 'qb'), dial = make('div', 'dial'), info = make('div', 'qi'), h2 = make('h2', ''), row = make('div', 'qr');
    row.append(dial, info); el.append(h2, row);
    let q = 0, dec = 0, head = null, turn = 0, hit = false, started = false, seen = 0;
    const text = () => {
      h2.textContent = t('কিবলার দিক', 'Qibla direction');
      const w = [['N', 'উ', 'N'], ['E', 'পূ', 'E'], ['S', 'দ', 'S'], ['W', 'প', 'W']];
      dial.innerHTML = `<i class="up"></i><div class="rose">${w.map(([c, a, b], i) => `<b class="${c}" style="transform:translate(-50%,-50%) rotate(${i * 90}deg) translateY(-52px) rotate(${-i * 90}deg)">${t(a, b)}</b>`).join('')}<div class="kb" style="transform:rotate(${q}deg)"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1d1d1b" d="M3 6.500l9-4 9 4v11l-9 4-9-4z"/><path fill="#e3bf6a" d="M3 9l9 4 9-4v2.200l-9 4-9-4z"/></svg></div></div>`;
      const off = Math.round(q - 270), west = Math.abs(off) <= 40;
      const where = west ? off ? t(`পশ্চিম দিক থেকে ${bn(Math.abs(off))}° ${off > 0 ? 'উত্তরে' : 'দক্ষিণে'}`, `${Math.abs(off)}° ${off > 0 ? 'north' : 'south'} of west`) : t('সোজা পশ্চিমে', 'Straight west') : t(`উত্তর থেকে ডানে ${bn(Math.round(q))}°`, `${Math.round(q)}° clockwise from north`);
      info.innerHTML = `<p><b>${where}</b></p><p class="sm soft" id="qmsg"></p>`; paint(true);
    };
    const paint = force => {
      const rose = dial.querySelector('.rose'); if (!rose) return;
      if (head == null) { rose.style.transform = ''; const m = info.querySelector('#qmsg'); if (m) m.textContent = t('এই ফোনে কম্পাস সাড়া দিচ্ছে না। ছবির উপরের দিকটা উত্তর ধরে কাবার চিহ্নের দিকে দাঁড়ান।', 'The compass on this phone is not responding. Take the top of the picture as north and face the Kaaba mark.'); return; }
      let d = -head - turn; d = ((d % 360) + 540) % 360 - 180; turn += d; rose.style.transform = `rotate(${turn}deg)`;
      const a = ((q - head) % 360 + 540) % 360 - 180, ok = Math.abs(a) <= (hit ? 7 : 4);
      if (ok && !hit) try { navigator.vibrate?.(30); } catch {}
      hit = ok; el.classList.toggle('ok', ok);
      const m = info.querySelector('#qmsg'), s = ok ? t('এটাই কিবলার দিক। এদিকে মুখ করে দাঁড়ান।', 'This is the qibla. Face this way.') : a > 0 ? t(`ফোন সমান ধরে ডানে ঘুরুন, ${bn(Math.round(a))}°`, `Hold the phone flat and turn right ${Math.round(a)}°`) : t(`ফোন সমান ধরে বামে ঘুরুন, ${bn(Math.round(-a))}°`, `Hold the phone flat and turn left ${Math.round(-a)}°`);
      if (m && m.textContent !== s) m.textContent = s;
    };
    el.onclick = () => globalThis.DeviceOrientationEvent?.requestPermission?.().catch(() => {}); // iPhone এ একবার অনুমতি লাগে
    const read = e => {
      let h = e.webkitCompassHeading; if (h == null) { if (!e.absolute || e.alpha == null) return; h = 360 - e.alpha; }
      h = (h + dec + (screen.orientation?.angle || 0) + 720) % 360; const n = Date.now(); if (n - seen < 60) return; seen = n;
      head = head == null ? h : (head + (((h - head) % 360 + 540) % 360 - 180) * .35 + 360) % 360; paint();
    };
    return {
      el, text,
      show: l => { q = qibla(l); try { dec = +globalThis.AndroidApp?.declination?.(l.lat, l.lon) || 0; } catch {} text(); if (!started) { started = true; addEventListener('ondeviceorientationabsolute' in globalThis ? 'deviceorientationabsolute' : 'deviceorientation', read); } }
    };
  };
  return { masjid, compass };
})();
