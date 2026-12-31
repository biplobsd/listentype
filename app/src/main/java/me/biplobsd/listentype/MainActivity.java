package me.biplobsd.listentype;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.graphics.Rect;
import android.view.WindowInsets;
import android.view.ViewTreeObserver;
import android.widget.FrameLayout;
import android.os.Build;
import android.view.View;
import android.view.WindowManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity {
    private static final int PICK = 1, SAVE = 2;
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ready, failed;
    private String[] pending;
    private float pendingRate, pendingPitch, pendingVolume;
    private ValueCallback<Uri[]> fileCallback;
    private String saveData;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        final FrameLayout root = new FrameLayout(this);
        root.addView(web);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                    Insets i = in.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    v.setPadding(i.left, 0, i.right, i.bottom); // top is handled in CSS
                    return in;
                }
            });
        } else {
            root.getViewTreeObserver().addOnGlobalLayoutListener(new ViewTreeObserver.OnGlobalLayoutListener() {
                @Override public void onGlobalLayout() {
                    Rect r = new Rect();
                    root.getWindowVisibleDisplayFrame(r);
                    int[] at = new int[2];
                    root.getLocationOnScreen(at);
                    int pad = Math.max(0, at[1] + root.getHeight() - r.bottom);
                    if (pad != root.getPaddingBottom()) root.setPadding(0, 0, 0, pad);
                }
            });
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebChromeClient(new WebChromeClient() {
            // shows confirm() dialogs by default; this adds <input type=file>
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT)
                            .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK);
                } catch (Exception e) { fileCallback = null; return false; }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith("file:///android_asset/")) return false;
                open(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                return true;
            }
        });
        tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(final int status) {
                runOnUiThread(new Runnable() {
                    @Override public void run() { onTts(status == TextToSpeech.SUCCESS); }
                });
            }
        });
        web.loadUrl("file:///android_asset/index.html");
        web.requestFocus();
    }

    private void onTts(boolean ok) {
        if (ok) {
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { event(id, "start"); }
                @Override public void onDone(String id) { event(id, "end"); }
                @Override public void onError(String id) { event(id, "error"); }
            });
            ready = true;
            js("window.__tts&&__tts.ready()");
        } else failed = true;
        if (pending != null) { say(pending, pendingRate, pendingPitch, pendingVolume); pending = null; }
    }

    private void js(final String code) {
        runOnUiThread(new Runnable() {
            @Override public void run() { if (web != null) web.evaluateJavascript(code, null); }
        });
    }

    private void event(String id, String type) {
        js("window.__tts&&__tts.ev(" + JSONObject.quote(id) + ",'" + type + "')");
    }

    // a = {id, text, voice, lang}
    private void say(String[] a, float rate, float pitch, float volume) {
        if (failed) { event(a[0], "error"); toast("No text-to-speech engine. Install Speech Services by Google."); return; }
        if (!ready) { pending = a; pendingRate = rate; pendingPitch = pitch; pendingVolume = volume; return; }
        Voice chosen = null;
        try {
            Set<Voice> all = tts.getVoices();
            if (all != null) for (Voice v : all) if (v.getName().equals(a[2])) chosen = v;
        } catch (Exception ignored) {}
        if (chosen == null || tts.setVoice(chosen) != TextToSpeech.SUCCESS) {
            int r = tts.setLanguage(Locale.forLanguageTag(a[3]));
            if (r < TextToSpeech.LANG_AVAILABLE) r = tts.setLanguage(Locale.US);
            if (r < TextToSpeech.LANG_AVAILABLE) {
                event(a[0], "error"); toast("English voice data is missing. Install it in Text-to-speech settings."); return;
            }
        }
        tts.setSpeechRate(rate);
        tts.setPitch(pitch);
        Bundle params = new Bundle();
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume);
        if (tts.speak(a[1], TextToSpeech.QUEUE_FLUSH, params, a[0]) != TextToSpeech.SUCCESS) event(a[0], "error");
    }

    private void open(Intent i) {
        try { startActivity(i); } catch (Exception e) { toast("No app can open this"); }
    }

    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_LONG).show(); }

    private class Bridge {
        @JavascriptInterface
        public void speak(String id, String text, String voice, String lang, float rate, float pitch, float volume) {
            final String[] a = {id, text, voice, lang};
            final float r = rate, p = pitch, vol = volume;
            runOnUiThread(new Runnable() {
                @Override public void run() { say(a, r, p, vol); }
            });
        }

        @JavascriptInterface
        public void stop() {
            runOnUiThread(new Runnable() {
                @Override public void run() { pending = null; if (ready) tts.stop(); }
            });
        }

        @JavascriptInterface
        public String voices() {
            JSONArray out = new JSONArray();
            if (!ready) return "[]";
            try {
                for (Voice v : tts.getVoices()) {
                    Locale l = v.getLocale();
                    if (!"en".equals(l.getLanguage())) continue;
                    if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                    out.put(voice(l.getDisplayName(Locale.US) + " · " + v.getName(), v.getName(),
                            l.toLanguageTag(), !v.isNetworkConnectionRequired()));
                }
            } catch (Exception ignored) {}
            // some engines list no voices: offer the engine default
            try { if (out.length() == 0) out.put(voice("Device English", "", "en-US", true)); } catch (Exception ignored) {}
            return out.toString();
        }

        private JSONObject voice(String name, String uri, String lang, boolean local) throws org.json.JSONException {
            return new JSONObject().put("name", name).put("voiceURI", uri).put("lang", lang).put("localService", local);
        }

        @JavascriptInterface
        public String version() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    open(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                            .setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Share"));
                }
            });
        }

        @JavascriptInterface
        public float statusBarDp() {
            int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
            return id == 0 ? 24 : getResources().getDimensionPixelSize(id) / getResources().getDisplayMetrics().density;
        }

        @JavascriptInterface
        public boolean systemDark() {
            return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                    == Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void setBars(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    int bg = dark ? 0xFF161616 : 0xFFF7F6F2;
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
                    // transparent; Android 5 can't darken its icons, so keep a shade there
                    getWindow().setStatusBarColor(Build.VERSION.SDK_INT >= 23 || dark ? 0x00000000 : 0x66000000);
                    // dark status icons on the light background (API 23+)
                    getWindow().getDecorView().setSystemUiVisibility(
                            View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | (!dark && Build.VERSION.SDK_INT >= 23 ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0)
                            | (!dark && Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0));
                    if (Build.VERSION.SDK_INT >= 26) getWindow().setNavigationBarColor(bg);
                    ((View) web.getParent()).setBackgroundColor(bg);
                    web.setBackgroundColor(bg);
                }
            });
        }

        @JavascriptInterface
        public String defaultContent() {
            try {
                InputStream in = getAssets().open("content.json");
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                in.close();
                return b.toString("UTF-8");
            } catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void saveFile(final String name, final String data) {
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    saveData = data;
                    try {
                        startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                                .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                                .putExtra(Intent.EXTRA_TITLE, name), SAVE);
                    } catch (Exception e) { toast("No file picker available"); }
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (request == PICK && fileCallback != null) {
            fileCallback.onReceiveValue(uri == null ? null : new Uri[]{uri});
            fileCallback = null;
        } else if (request == SAVE && uri != null && saveData != null) {
            try {
                OutputStream o = getContentResolver().openOutputStream(uri);
                o.write(saveData.getBytes("UTF-8"));
                o.close();
                toast("Saved");
            } catch (Exception e) { toast("Save failed"); }
            saveData = null;
        }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        js("window.__theme&&__theme()");
    }

    @Override
    protected void onStop() {
        js("window.speechSynthesis&&speechSynthesis.cancel()");
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        web = null;
        super.onDestroy();
    }
}
