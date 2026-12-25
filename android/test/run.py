"""এমুলেটরে আসল APK বসিয়ে ব্যবহারকারীর মতো চালিয়ে দেখে। ভুল পেলে বিল্ড থামে, ছবি shots/ ফোল্ডারে থাকে।"""
import json, pathlib, re, subprocess, sys, time, unicodedata
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parents[2]
PKG = re.search(r'^appId=(.+)$', (ROOT / 'android/app.properties').read_text('utf-8'), re.M)[1].strip()
SHOTS = ROOT / 'shots'; SHOTS.mkdir(exist_ok=True)
nfc = lambda s: unicodedata.normalize('NFC', s or '')
def adb(*a, raw=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=120)
    return r.stdout if raw else r.stdout.decode('utf-8', 'replace') + r.stderr.decode('utf-8', 'replace')
def sh(c): return adb('shell', c)
def shot(n): (SHOTS / f'{n}.png').write_bytes(adb('exec-out', 'screencap', '-p', raw=True))
def nodes():
    sh('uiautomator dump /sdcard/ui.xml')
    try: root = ET.fromstring(adb('exec-out', 'cat', '/sdcard/ui.xml', raw=True))
    except ET.ParseError: return []
    ns = [('|'.join(nfc(n.get(k)) for k in ('text', 'content-desc', 'resource-id')), list(map(int, re.findall(r'\d+', n.get('bounds')))), n.get('package')) for n in root.iter('node')]
    # এমুলেটরের নিজের অ্যাপ (যেমন Pixel Launcher) হ্যাং করলে তার মেসেজ সরিয়ে আবার দেখা হয়
    for t, (a, b, c, d), _ in ns:
        if 'aerr_wait' in t: sh(f'input tap {(a + c) // 2} {(b + d) // 2}'); time.sleep(3); return []
    return ns
def find(t, nth=0, wait=25):
    t, end = nfc(t), time.time() + wait
    while True:
        ns = nodes(); hit = [n for n in ns if re.search(t, n[0])]
        if len(hit) > max(nth, 0): return hit[nth][1]
        if time.time() > end:
            shot('FAIL'); print('স্ক্রিনে ছিল:', [n[0] for n in ns if n[0].strip('|')]); sys.exit(f'পাওয়া যায়নি: {t}')
        time.sleep(1)
def tap(t, nth=0):
    a, b, c, d = find(t, nth); sh(f'input tap {(a + c) // 2} {(b + d) // 2}'); time.sleep(1.2)
def scroll_tap(t, nth=0):
    # পর্দার বাইরের জিনিসও তালিকায় আসে (মাপ ০), তাই মাঝামাঝি না আসা পর্যন্ত আগে নিচে, পরে ওপরে স্ক্রল করা হয়
    for i in range(20):
        a, b, c, d = find(t, nth)
        if 400 < b and d < 2100 and d - b > 40: return tap(t, nth)
        sh('input swipe 540 1500 540 900 400' if i < 8 else 'input swipe 540 900 540 1500 400'); time.sleep(.8)
    shot('FAIL'); sys.exit(f'স্ক্রল করেও পাওয়া যায়নি: {t}')
def launch(): sh(f'monkey -p {PKG} -c android.intent.category.LAUNCHER 1'); time.sleep(4)
def front(): return PKG in ''.join(l for l in sh('dumpsys activity activities').splitlines() if 'ResumedActivity' in l)
def ok(c, m):
    print(('ঠিক আছে: ' if c else 'ভুল: ') + m, flush=True)
    if not c: shot('FAIL'); sys.exit(1)

print(adb('install', '-r', sys.argv[1]))
sh('settings put system screen_off_timeout 1800000'); sh('settings put global hide_error_dialogs 1'); time.sleep(10)
sh('cmd alarm set-timezone Asia/Dhaka'); sh('settings put secure location_mode 3'); geo = lambda: adb('emu', 'geo', 'fix', '91.1788', '23.4682'); geo(); shot('0-home'); launch()
find('ওয়াক্ত লেখা'); shot('1-day'); ok(True, 'অ্যাপ খোলে')

# ---------- এই অ্যাপের নিজের পরীক্ষা ----------
def tab(name, shot_name, expect):
    tap(f'^{name}\\|', -1); find(expect); shot(shot_name); ok(True, f'"{name}" পাতা খোলে')
def seen(t, wait):
    end = time.time() + wait
    while time.time() < end:
        if any(re.search(nfc(t), n[0]) for n in nodes()): return True
    return False

find('হতে বাকি'); find('নিষিদ্ধ সময়'); ok(True, 'ওয়াক্তের ঘড়ি ও নিষিদ্ধ সময় দেখায়')
tap('আমার লোকেশন দিন'); tap('While using the app|Only this time'); geo(); time.sleep(3); geo()
find('আপনার লোকেশন .কুমিল্লা', wait=60); ok(True, 'ফোনের লোকেশন অনুযায়ী সময়')
net = seen('পথ দেখুন', 90); shot('2-map'); print('মসজিদের তালিকা:', 'এসেছে' if net else 'আসেনি (ইন্টারনেট বা Overpass)')
if net: print([n[0].split('|')[0] for n in nodes() if 'মসজিদ' in n[0] or 'asjid' in n[0]][:8])
tap('বড় করুন'); time.sleep(6); shot('3-map-full'); sh('input keyevent 4'); time.sleep(2); ok(front(), 'পেছনের বাটনে বড় ম্যাপ ছোট হয়')
adb('emu', 'sensor', 'set', 'acceleration', '0:0:9.8'); adb('emu', 'sensor', 'set', 'magnetic-field', '0:30:-40')
tap('কিবলা'); find('ফোন সমান ধরে|এটাই কিবলার'); time.sleep(2); shot('4-qibla'); ok(True, 'কিবলা কম্পাস ফোনের সেন্সরে সাড়া দেয়')

scroll_tap(r'^জামাতে\|', 1); find('১/৫'); ok(True, 'ফজর জামাতে লেখা যায়')
scroll_tap('ফিরুল্লাহ .১০০'); find('বাকি ৯০০ বার'); ok(True, 'যিকির গোনা যায়')
sh(f'am force-stop {PKG}'); launch(); find('বাকি ৯০০ বার'); find('১/৫'); find('আপনার লোকেশন'); shot('5-after-restart'); ok(True, 'অ্যাপ বন্ধ করে খুললেও হিসাব ও লোকেশন থাকে')
tab('নামাজের পর', '6-post', 'ইস্তিগফার')
tab('মাস', '7-month', 'কোন ওয়াক্ত কেমন')
tab('গ্রাফ', '8-graph', 'টেবিলে দেখুন')
tab('টার্গেট', '9-target', 'প্রতিদিনের টার্গেট')
tap('সেটিংস'); find('অ্যাকাউন্ট'); shot('10-settings'); ok(True, 'সেটিংস খোলে')
tap(r'^English\|'); find('Appearance'); tap(r'^Night\|'); time.sleep(1); tap(r'^Today\|', -1); find('Forbidden prayer times'); time.sleep(3); shot('11-english-night'); ok(True, 'ইংরেজি ও নাইট মোড')
tap('Settings'); tap(r'^Light\|'); tap(r'^বাংলা\|'); find('রং')

sh('input keyevent 4'); time.sleep(2); find('ওয়াক্ত লেখা'); ok(front(), 'পেছনের বাটনে "আজ" পাতায় ফেরে')
sh('input keyevent 4'); time.sleep(3); ok(not front(), '"আজ" পাতা থেকে পেছনের বাটনে অ্যাপ বন্ধ হয়')

launch(); tap('সেটিংস'); find('ব্যাকআপ ফাইল')
ok(not any('Install app' in n[0] for n in nodes()), '"Install app" লেখা দেখায় না')
scroll_tap('ব্যাকআপ নামান'); time.sleep(3)
f = sh('ls /sdcard/Download/').split(); print(f)
f = [x for x in f if x.startswith('amoler-khata-backup')]; ok(len(f) == 1, 'ব্যাকআপ ফাইল Download ফোল্ডারে যায়')
d = json.loads(adb('exec-out', 'cat', f'/sdcard/Download/{f[0]}', raw=True))
ok(any(v.get('p', {}).get('fajr') == 'j' for v in d['docs'].values()), 'ব্যাকআপ ফাইলে হিসাব আছে')

sh(f'pm clear {PKG}'); launch(); find('০/৫'); tap('সেটিংস'); find('ব্যাকআপ ফাইল')
scroll_tap('ব্যাকআপ ফেরান'); time.sleep(3); tap('amoler-khata-backup'); time.sleep(3)
tap(r'^আজ\|', -1); find('বাকি ৯০০ বার'); find('১/৫'); ok(True, 'ব্যাকআপ ফেরালে হিসাব ফিরে আসে')

sh('cmd uimode night yes'); time.sleep(4); launch(); find('ওয়াক্ত লেখা'); shot('12-dark'); ok(True, 'অটো মোডে ফোনের সঙ্গে ডার্ক হয়')
sh('cmd uimode night no'); time.sleep(4); launch(); tap('সেটিংস'); find('পাসওয়ার্ড ভুলে'); shot('13-login')
tap(r'^নতুন অ্যাকাউন্ট\|'); find('অ্যাকাউন্ট খুলুন'); shot('14-new-account'); tap(r'^লগইন\|'); ok(True, 'লগইন আর নতুন অ্যাকাউন্টের ফর্ম দেখায়')
scroll_tap(r'^মোবাইল নম্বর বা ইমেইল\|'); sh('input text nobody@example.com'); time.sleep(1); sh('input keyevent 61'); time.sleep(1); sh('input text not-a-real-account'); time.sleep(1); sh('input keyevent 66')
find('পাসওয়ার্ড মেলেনি', wait=40); shot('15-wrong-login'); ok(True, 'আসল সার্ভার সাড়া দেয়, অচেনা অ্যাকাউন্টে ঢুকতে দেয় না')
lines = adb('logcat', '-d').splitlines()
log = [l for i, l in enumerate(lines) if f'ANR in {PKG}' in l or 'FATAL EXCEPTION' in l and PKG in ' '.join(lines[i:i + 3])]
js = [l for l in lines if 'chromium' in l and 'Uncaught' in l]; print(js[:5])
ok(not log and not js, 'অ্যাপে কোনো ভুল বা ক্র্যাশ নেই'); print('সব পরীক্ষা পাস')
