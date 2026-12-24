# আমলের খাতা

নামাজ, কুরআন ও যিকিরের দৈনিক হিসাব রাখার বাংলা ওয়েব অ্যাপ।

অ্যাপ: https://opgadgets.github.io/amoler-khata/

সব হিসাব ব্যবহারকারীর নিজের ফোনেই থাকে। কোনো ফাইল বদলালে `sw.js` এর `VERSION` বদলাতে হবে।

## Android APK

`android/` ফোল্ডারে একই ওয়েব অ্যাপের Android সংস্করণ। `main`-এ ওয়েব ফাইল বা `android/` বদলালে GitHub Actions নিজে থেকেই নতুন APK বানায়, এমুলেটরে পরীক্ষা করে, আর [Releases](../../releases/latest)-এ রাখে।

- অ্যাপের নাম, আইডি, রং, আইকন, কোন কোন ওয়েব ফাইল যাবে: `android/app.properties`
- শুধু APK-তে চলে এমন JavaScript (পেছনের বাটন, ফাইল সেভ): `android/shim.js`; শুধু APK-তে বদলানো লেখা: `android/text.tsv`
- সাইন করার চাবি: repository secret `APK_SIGN_KEY`। না থাকলে APK সাইন ছাড়া তৈরি হয়, Release হয় না।
