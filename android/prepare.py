"""ওয়েব ফাইল, নাম, রং আর আইকন অ্যান্ড্রয়েড প্রজেক্টে বসায়। gradle চালানোর আগে চালাতে হয়।"""
import pathlib, shutil, sys
from xml.sax.saxutils import escape
from PIL import Image

here = pathlib.Path(__file__).resolve().parent
conf = dict(l.split('=', 1) for l in (here / 'app.properties').read_text('utf-8').splitlines() if '=' in l and not l.startswith('#'))
web, main = (here / conf['webDir']).resolve(), here / 'app/src/main'
www, res = main / 'assets/www', main / 'res'

shutil.rmtree(www, ignore_errors=True)
www.mkdir(parents=True)
for f in conf['webFiles'].split(','):
    (shutil.copytree if (web / f).is_dir() else shutil.copy)(web / f, www / f)
shutil.copy(here / 'shim.js', www / 'android-shim.js')

def swap(file, old, new):
    p = www / file; t = p.read_text('utf-8')
    if t.count(old) != 1: sys.exit(f'{file}: "{old}" ঠিক একবার থাকার কথা, আছে {t.count(old)} বার')
    p.write_text(t.replace(old, new), 'utf-8')

swap('index.html', '<title>', '<script src="android-shim.js"></script>\n<title>')
# শুধু APK-তে বদলানো লেখা: app.properties-এর পাশে text.tsv থাকলে (ফাইল, পুরোনো, নতুন)
if (here / 'text.tsv').exists():
    for l in (here / 'text.tsv').read_text('utf-8').splitlines():
        if l.strip(): swap(*l.split('\t'))

STR = {'app_name': conf['appName'], 'saved': 'ফাইল সেভ হয়েছে', 'saved_download': 'Download ফোল্ডারে সেভ হয়েছে: %1$s',
       'save_failed': 'ফাইল সেভ করা যায়নি', 'no_app': 'এটা খোলার মতো অ্যাপ ফোনে নেই'}
def values(d, body):
    (res / d).mkdir(exist_ok=True)
    (res / d / 'generated.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n' + body + '</resources>\n', 'utf-8')
col = lambda **k: ''.join(f'    <color name="{n}">{v}</color>\n' for n, v in k.items())
values('values', ''.join(f'    <string name="{k}">{escape(v)}</string>\n' for k, v in STR.items()) + col(top=conf['topColor'], top_light=conf.get('iconColor', conf['topColor']), page=conf['pageColor']))
values('values-night', col(top=conf['topColorDark'], page=conf['pageColorDark']))

# গোল আইকনেও যেন কোনা না কাটে, তাই ছবিটা ৭২% মাপে মাঝখানে বসে
src = Image.open(web / conf['icon']).convert('RGBA')
bg = src.getpixel((3, 3)) if src.getpixel((3, 3))[3] == 255 else (0, 0, 0, 0)
for d, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    out = res / f'mipmap-{d}'; out.mkdir(exist_ok=True)
    src.resize((round(48 * k),) * 2, Image.LANCZOS).save(out / 'ic_launcher.png')
    n, m = round(108 * k), round(108 * k * .72)
    fg = Image.new('RGBA', (n, n), bg); fg.paste(src.resize((m, m), Image.LANCZOS), ((n - m) // 2,) * 2); fg.save(out / 'ic_fg.png')
print('ok', conf['appId'], sum(f.stat().st_size for f in www.rglob('*') if f.is_file()) // 1024, 'KB')
