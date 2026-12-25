package com.opgadgets.webapp;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.hardware.GeomagneticField;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/** ওয়েব অ্যাপের ফাইলগুলো APK-র ভেতর থেকে, ইন্টারনেট ছাড়াই চালায়। */
public class MainActivity extends Activity {
    // localStorage এই ঠিকানার সঙ্গে বাঁধা। বদলালে সবার জমা হিসাব হারিয়ে যাবে।
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 1, SAVE = 2, PLACE = 3;

    private WebView web;
    private ValueCallback<Uri[]> picking;
    private byte[] pending;
    private GeolocationPermissions.Callback placing;
    private String placingFor;
    private View top, bottom;
    private SharedPreferences look;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        // OpenStreetMap-এর নিয়ম: অ্যাপের নিজের পরিচয় জানাতে হয়
        s.setUserAgentString(s.getUserAgentString() + " " + getPackageName() + "/" + version());
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new Pages());
        web.setWebChromeClient(new Chooser());

        top = new View(this);
        bottom = new View(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.addView(top, new LinearLayout.LayoutParams(-1, 0));
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        root.addView(bottom, new LinearLayout.LayoutParams(-1, 0));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) fitBars(root);
        // অ্যাপের ভেতরে বাছা রং (হালকা/ডার্ক/নাইট) পরের বার খোলার সময় শুরু থেকেই বসে
        look = getSharedPreferences("look", MODE_PRIVATE);
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        paint(look.getInt("top", getColor(R.color.top)), look.getInt("page", getColor(R.color.page)), look.getBoolean("dark", night));
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** স্ট্যাটাস বার, নিচের বার আর কিবোর্ডের জায়গা ছেড়ে দেয়। */
    private void fitBars(LinearLayout root) {
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().setNavigationBarContrastEnforced(false);
        getWindow().setNavigationBarColor(0);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Insets k = in.getInsets(WindowInsets.Type.ime());
            height(top, b.top);
            height(bottom, Math.max(b.bottom, k.bottom));
            v.setPadding(b.left, 0, b.right, 0);
            return WindowInsets.CONSUMED;
        });
    }

    private void paint(int topColor, int pageColor, boolean dark) {
        top.setBackgroundColor(topColor);
        bottom.setBackgroundColor(pageColor);
        web.setBackgroundColor(pageColor);
        if (Build.VERSION.SDK_INT >= 30) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS | WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) c.setSystemBarsAppearance(dark ? 0 : light, light);
        } else {
            getWindow().setStatusBarColor(topColor);
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
    }

    private String version() {
        try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (PackageManager.NameNotFoundException e) { return "1"; }
    }

    private static void height(View v, int h) {
        if (v.getLayoutParams().height == h) return;
        v.getLayoutParams().height = h;
        v.requestLayout();
    }

    /** পেছনের বাটন: আগে ওয়েব অ্যাপকে জিজ্ঞেস করে (shim.js), সে না সামলালে অ্যাপ বন্ধ হয়। */
    private void back() {
        web.evaluateJavascript("!!(window.androidBack && window.androidBack())", r -> { if (!"true".equals(r)) finish(); });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { back(); }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private void toast(int id, Object... args) {
        runOnUiThread(() -> Toast.makeText(this, getString(id, args), Toast.LENGTH_LONG).show());
    }

    /* ---------- APK-র ভেতরের ফাইল ---------- */
    private static final Map<String, String> MIME = new HashMap<>();
    static {
        String[] m = {"html", "text/html", "js", "text/javascript", "mjs", "text/javascript", "css", "text/css", "json", "application/json",
            "webmanifest", "application/manifest+json", "png", "image/png", "jpg", "image/jpeg", "jpeg", "image/jpeg", "webp", "image/webp",
            "gif", "image/gif", "svg", "image/svg+xml", "ico", "image/x-icon", "woff2", "font/woff2", "woff", "font/woff", "ttf", "font/ttf",
            "mp3", "audio/mpeg", "ogg", "audio/ogg", "wav", "audio/wav", "mp4", "video/mp4", "wasm", "application/wasm", "txt", "text/plain", "pdf", "application/pdf"};
        for (int i = 0; i < m.length; i += 2) MIME.put(m[i], m[i + 1]);
    }

    private class Pages extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String p = u.getPath();
            if (p == null || p.endsWith("/")) p = (p == null ? "/" : p) + "index.html";
            String type = MIME.get(p.substring(p.lastIndexOf('.') + 1).toLowerCase());
            boolean text = type != null && (type.startsWith("text/") || type.contains("json") || type.contains("svg"));
            try {
                InputStream in = getAssets().open("www" + p);
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, text ? "utf-8" : null, in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
            }
        }

        /** বাইরের লিংক ফোনের ব্রাউজারে (বা ফোন/ইমেইল অ্যাপে) খোলে। */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            String s = String.valueOf(u.getScheme());
            if (s.matches("https?|tel|mailto|sms|geo|market|whatsapp")) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { toast(R.string.no_app); }
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            recreate();
            return true;
        }
    }

    /* ---------- ফাইল বাছাই (ব্যাকআপ ফেরানো) আর লোকেশনের অনুমতি ---------- */
    private class Chooser extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
            if (!HOST.equals(Uri.parse(origin).getHost())) { cb.invoke(origin, false, false); return; }
            if (placeAllowed()) { cb.invoke(origin, true, false); return; }
            placing = cb;
            placingFor = origin;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, PLACE);
        }

        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (picking != null) picking.onReceiveValue(null);
            picking = cb;
            String[] a = params.getAcceptTypes();
            // .json-এর মতো ফাইলকে একেক ফোন একেক ধরন বলে, তাই ছবি/অডিও/ভিডিও ছাড়া সব ফাইলই দেখানো হয়
            String type = a != null && a.length == 1 && a[0].matches("(image|audio|video)/.+") ? a[0] : "*/*";
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type)
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try {
                startActivityForResult(i, PICK);
            } catch (ActivityNotFoundException e) {
                picking = null;
                toast(R.string.no_app);
                return false;
            }
            return true;
        }
    }

    private boolean placeAllowed() {
        return checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code != PLACE || placing == null) return;
        placing.invoke(placingFor, placeAllowed(), false);
        placing = null;
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code == PICK && picking != null) {
            Uri[] out = null;
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    out = new Uri[data.getClipData().getItemCount()];
                    for (int i = 0; i < out.length; i++) out[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) out = new Uri[]{data.getData()};
            }
            picking.onReceiveValue(out);
            picking = null;
        } else if (code == SAVE && pending != null) {
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try { put(data.getData(), pending); toast(R.string.saved); } catch (Exception e) { toast(R.string.save_failed); }
            }
            pending = null;
        }
    }

    private void put(Uri u, byte[] b) throws IOException {
        try (OutputStream o = getContentResolver().openOutputStream(u)) {
            if (o == null) throw new IOException("no stream");
            o.write(b);
        }
    }

    /* ---------- ওয়েব অ্যাপ যা ডাকতে পারে ---------- */
    private class Bridge {
        /** থিম বদলালে স্ট্যাটাস বার আর নিচের বারের রং */
        @JavascriptInterface
        public void bars(String topColor, String pageColor, boolean dark) {
            int t = Color.parseColor(topColor), p = Color.parseColor(pageColor);
            look.edit().putInt("top", t).putInt("page", p).putBoolean("dark", dark).apply();
            runOnUiThread(() -> paint(t, p, dark));
        }

        /** চুম্বকের উত্তর আর আসল উত্তরের পার্থক্য, কিবলার জন্য */
        @JavascriptInterface
        public float declination(double lat, double lon) {
            return new GeomagneticField((float) lat, (float) lon, 0, System.currentTimeMillis()).getDeclination();
        }

        @JavascriptInterface
        public void locationSettings() {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)); } catch (ActivityNotFoundException e) { toast(R.string.no_app); }
            });
        }

        @JavascriptInterface
        public void save(String name, String type, String base64) {
            byte[] b = Base64.decode(base64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT < 29) {
                runOnUiThread(() -> {
                    pending = b;
                    try {
                        startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE);
                    } catch (ActivityNotFoundException e) { pending = null; toast(R.string.save_failed); }
                });
                return;
            }
            ContentResolver r = getContentResolver();
            Uri u = null;
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, type);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                u = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new IOException("no row");
                put(u, b);
                toast(R.string.saved_download, name);
            } catch (Exception e) {
                if (u != null) r.delete(u, null, null);
                toast(R.string.save_failed);
            }
        }
    }
}
