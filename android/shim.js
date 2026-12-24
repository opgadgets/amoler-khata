// APK-র ভেতরে ওয়েব অ্যাপের আগে চলে। ওয়েবসাইটে এই ফাইল লাগে না।
(() => {
  // ওয়েব অ্যাপকে জানায় যে সে "বসানো" অবস্থায় আছে, তাই "Install app" লেখা দেখাবে না
  Object.defineProperty(navigator, 'standalone', { value: true });

  // <a download> WebView-তে কাজ করে না, তাই ফাইলটা অ্যান্ড্রয়েডকে দিয়ে Download ফোল্ডারে রাখা হয়
  const click = HTMLAnchorElement.prototype.click;
  const save = async a => {
    const b = await (await fetch(a.href)).blob(), r = new FileReader();
    r.onload = () => AndroidApp.save(a.download || 'file', (b.type || 'application/octet-stream').split(';')[0], r.result.split(',')[1] || '');
    r.readAsDataURL(b);
  };
  const local = a => a && a.hasAttribute('download') && /^(blob|data):/.test(a.href);
  HTMLAnchorElement.prototype.click = function () { local(this) ? save(this) : click.call(this); };
  addEventListener('click', e => { const a = e.target.closest?.('a'); if (local(a)) { e.preventDefault(); save(a); } }, true);

  // পেছনের বাটন: অন্য পাতায় থাকলে "আজ" পাতায় ফেরে, "আজ" পাতায় থাকলে অ্যাপ বন্ধ হয়
  window.androidBack = () => {
    const day = document.querySelector('#tabs [data-tab=day]');
    if (!day || day.getAttribute('aria-current') === 'page') return false;
    day.click();
    return true;
  };
})();
