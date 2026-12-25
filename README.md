# আমলের খাতা

নামাজের সময়, কিবলা, কাছের মসজিদ আর নামাজ, কুরআন ও যিকিরের দৈনিক হিসাব। বাংলা ও ইংরেজি।

অ্যাপ: https://opgadgets.github.io/amoler-khata/

হিসাব ব্যবহারকারীর নিজের ফোনেই থাকে; কেউ লগইন করলে তার Firebase অ্যাকাউন্টেও যায়। কোনো ওয়েব ফাইল বদলালে `python3 version.py` চালাতে হবে।

- `times.js`: ওয়াক্তের শুরু, শেষ, নিষিদ্ধ সময় ও কিবলা (adhan-js, MIT)। ডিফল্ট করাচি পদ্ধতি ও হানাফি আসর।
- `map.js`: Masjid Near Me (Leaflet, OpenStreetMap, Overpass) ও কম্পাস।
- `cloud.js`, `cloud-config.js`, `cloud/`: নম্বর বা ইমেইলে লগইন ও সিঙ্ক। `cloud-config.js`-এ কনফিগ না থাকলে লগইন বন্ধ থাকে।

## Android APK

`android/` ফোল্ডারে একই ওয়েব অ্যাপের Android সংস্করণ। `main`-এ ওয়েব ফাইল বা `android/` বদলালে GitHub Actions নিজে থেকেই নতুন APK বানায়, এমুলেটরে পরীক্ষা করে, আর [Releases](../../releases/latest)-এ রাখে।

- অ্যাপের নাম, আইডি, রং, আইকন, কোন কোন ওয়েব ফাইল যাবে: `android/app.properties`
- শুধু APK-তে চলে এমন JavaScript (পেছনের বাটন, ফাইল সেভ): `android/shim.js`
- সাইন করার চাবি: repository secret `APK_SIGN_KEY`। না থাকলে APK সাইন ছাড়া তৈরি হয়, Release হয় না।
