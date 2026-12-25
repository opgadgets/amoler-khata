"""ওয়েব ফাইল বদলানোর পর চালাতে হয়: sw.js এর ফাইল তালিকা আর VERSION নতুন করে, যাতে ফোনে নতুনটা আসে।"""
import hashlib, json, pathlib, re
fs = ['index.html', 'app.js', 'calc.js', 'times.js', 'map.js', 'cloud-config.js', 'cloud.js', 'duas.js', 'duas-en.js', 'manifest.webmanifest', 'lib/adhan.js', 'lib/leaflet.js', 'lib/leaflet.css'] + sorted(str(p) for d in ('fonts', 'icons') for p in pathlib.Path(d).iterdir())
h = hashlib.sha256(b''.join(pathlib.Path(f).read_bytes() for f in fs)).hexdigest()[:10]
s = pathlib.Path('sw.js').read_text('utf-8')
s = re.sub(r"const VERSION = .*", f"const VERSION = 'amoler-khata-{h}';", s)
s = re.sub(r"const FILES = .*", 'const FILES = ' + json.dumps(['./'] + fs).replace('"', "'") + ';', s)
pathlib.Path('sw.js').write_text(s, 'utf-8'); print(h, len(fs))
