package com.mioriq.ai;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.pdf.PdfDocument;
import android.provider.MediaStore;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.util.Base64;
import org.json.JSONArray;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.OutputStream;
import java.util.HashSet;
import java.util.concurrent.Callable;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.speech.tts.UtteranceProgressListener;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.firebase.FirebaseApp;
import com.google.firebase.auth.AuthCredential;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.GoogleAuthProvider;
import com.google.firebase.firestore.FirebaseFirestore;
import com.google.firebase.firestore.SetOptions;
import java.util.Map;
import java.util.HashMap;


import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {

    private static final int FILE_REQUEST = 1;
    private static final int MIC_REQUEST = 2;
    private static final int STT_REQUEST = 3;
    private static final int LIVE_REQUEST = 4;
    private static final int CAM_REQUEST = 5;
    private static final int NOTIF_REQUEST = 6;
    private String launchAction;
    private String sharedText;
    private String sharedMime;
    private Uri sharedUri;
    private Uri camUri;
    private android.media.AudioRecord micRec;
    private volatile boolean micOn = false;
    private android.media.AudioTrack spk;
    private final java.util.concurrent.LinkedBlockingQueue<byte[]> spkQ = new java.util.concurrent.LinkedBlockingQueue<byte[]>();
    private volatile boolean spkRun = false;
    private boolean busyDialog = false;
    private volatile boolean aiWorkActive = false;
    private volatile boolean activityDestroyed = false;
    private boolean sttRetried = false;
    private String sttLang = "bn-BD";

    private WebView webView;
    private static final int GOOGLE_SIGN_IN_REQUEST = 7001;
    private FirebaseAuth firebaseAuth;
    private FirebaseAuth.AuthStateListener authStateListener;
    private FirebaseFirestore firestore;
    private GoogleSignInClient googleSignInClient;
    private int authAttemptId = 0;
    private Runnable authTimeoutRunnable;
    private ValueCallback<Uri[]> filePathCallback;

    private final Handler main = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private String pendingLang;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String selectedVoiceName = "";
    private volatile String lastUtt = "";
    private int token = 0;
    private long dlId = -1;
    private BroadcastReceiver dlRx;


    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        readLaunch(getIntent());

        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#0B0F1E"));
        window.setNavigationBarColor(Color.parseColor("#0B0F1E"));

        initTts();
        try {
            FirebaseApp.initializeApp(this);
            firebaseAuth = FirebaseAuth.getInstance();
            authStateListener = auth -> main.post(() -> publishAuthState());
            firebaseAuth.addAuthStateListener(authStateListener);
            firestore = FirebaseFirestore.getInstance();
            String webClientId = "486616388139-vnrja78osui3dnnf9t2o4do4458cg4so.apps.googleusercontent.com";
            GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                    .requestIdToken(webClientId).requestEmail().build();
            googleSignInClient = GoogleSignIn.getClient(this, gso);
        } catch (Exception ignored) { }

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0B0F1E"));
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        // The local HTML app needs HTTPS API access from android_asset.
        // Keep this compatibility setting; external navigation is handled outside WebView.
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            s.setSafeBrowsingEnabled(true);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new Bridge(), "Native");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                publishAuthState();
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                    } catch (Exception e) {
                    }
                    return true;
                }
                return false;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "ফাইল বাছাই করো"), FILE_REQUEST);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView v, String url, String msg, final android.webkit.JsResult r) {
                new android.app.AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("হ্যাঁ", new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) { r.confirm(); }
                        })
                        .setNegativeButton("না", new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) { r.cancel(); }
                        })
                        .setOnCancelListener(new android.content.DialogInterface.OnCancelListener() {
                            public void onCancel(android.content.DialogInterface d) { r.cancel(); }
                        }).show();
                return true;
            }

            @Override
            public boolean onJsAlert(WebView v, String url, String msg, final android.webkit.JsResult r) {
                new android.app.AlertDialog.Builder(MainActivity.this).setMessage(msg)
                        .setPositiveButton("ঠিক আছে", new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) { r.confirm(); }
                        })
                        .setOnCancelListener(new android.content.DialogInterface.OnCancelListener() {
                            public void onCancel(android.content.DialogInterface d) { r.confirm(); }
                        }).show();
                return true;
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        request.grant(request.getResources());
                    }
                });
            }
        });

        webView.loadUrl("file:///android_asset/index.html");
    }

    // ---------- JS <-> Native bridge ----------

    private class Bridge {

        @JavascriptInterface
        public void googleLogin() {
            runOnUiThread(new Runnable() { public void run() {
                if (googleSignInClient == null || firebaseAuth == null) {
                    js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error('Firebase সেটআপ পাওয়া যায়নি। google-services.json ও Firebase সেটিং পরীক্ষা করুন।')");
                    return;
                }
                final int attempt = ++authAttemptId;
                if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
                authTimeoutRunnable = new Runnable() { public void run() {
                    if (attempt == authAttemptId) {
                        authAttemptId++;
                        authTimeoutRunnable = null;
                        js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error('লগইন শেষ হতে ৩০ সেকেন্ডের বেশি লাগছে। ইন্টারনেট, SHA-1/SHA-256 এবং Firebase Google provider পরীক্ষা করুন।')");
                    }
                }};
                main.postDelayed(authTimeoutRunnable, 30000);
                try { startActivityForResult(googleSignInClient.getSignInIntent(), GOOGLE_SIGN_IN_REQUEST); }
                catch (Exception e) {
                    main.removeCallbacks(authTimeoutRunnable);
                    authTimeoutRunnable = null;
                    authAttemptId++;
                    js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error('Google Login চালু করা যায়নি। আবার চেষ্টা করুন।')");
                }
            }});
        }

        @JavascriptInterface
        public void googleLogout() {
            runOnUiThread(() -> {
                // Invalidate any pending Google/Firebase login callback before signing out.
                authAttemptId++;
                if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
                authTimeoutRunnable = null;
                js("window.MQAuth&&window.MQAuth.logoutPending&&window.MQAuth.logoutPending();");

                // Firebase signOut is synchronous. Publish the signed-out state immediately,
                // rather than waiting for the separate Google client task to finish.
                try {
                    if (firebaseAuth != null) {
                        firebaseAuth.signOut();
                        // Verify Firebase's persisted session is cleared before telling the page.
                        if (firebaseAuth.getCurrentUser() != null) {
                            throw new IllegalStateException("Firebase session এখনও সক্রিয়");
                        }
                    }
                } catch (Exception e) {
                    js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error(" + JSONObject.quote("Firebase লগআউট করা যায়নি: " + String.valueOf(e.getMessage())) + ")");
                    publishAuthState();
                    return;
                }
                js("window.__mqCloudLoaded=false;window.MQAuth&&window.MQAuth.state&&window.MQAuth.state(" + JSONObject.quote(new Bridge().authInfo()) + ");");
                publishAuthState();

                if (googleSignInClient != null) {
                    googleSignInClient.signOut().addOnCompleteListener(MainActivity.this, task -> {
                        // Firebase is the source of truth; refresh UI after Google cleanup too.
                        if (firebaseAuth != null && firebaseAuth.getCurrentUser() != null) firebaseAuth.signOut();
                        js("window.__mqCloudLoaded=false;");
                        publishAuthState();
                        if (!task.isSuccessful()) {
                            String message = task.getException() == null ? "Google account chooser session cleanup অসম্পূর্ণ" : task.getException().getMessage();
                            js("window.MQAuth&&window.MQAuth.logoutNotice&&window.MQAuth.logoutNotice(" + JSONObject.quote(message == null ? "Google sign-out warning" : message) + ")");
                        }
                    });
                }
            });
        }

        @JavascriptInterface
        public String authInfo() {
            try { FirebaseUser u = firebaseAuth == null ? null : firebaseAuth.getCurrentUser();
                JSONObject o = new JSONObject(); o.put("signedIn", u != null);
                if (u != null) { o.put("uid", u.getUid()); o.put("email", u.getEmail() == null ? "" : u.getEmail()); o.put("name", u.getDisplayName() == null ? "" : u.getDisplayName()); }
                return o.toString();
            } catch (Exception e) { return "{\"signedIn\":false}"; }
        }

        @JavascriptInterface
        public void cloudSaveChat(final String payload) {
            final FirebaseUser u = firebaseAuth == null ? null : firebaseAuth.getCurrentUser();
            if (u == null || firestore == null || payload == null) return;
            try {
                JSONObject obj = new JSONObject(payload);
                String id = obj.optString("id", "");
                if (id.length() == 0) return;
                Map<String,Object> data = new HashMap<>(); data.put("payload", payload); data.put("updatedAt", System.currentTimeMillis());
                firestore.collection("users").document(u.getUid()).collection("chats").document(id)
                        .set(data, SetOptions.merge());
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void cloudPruneChats(final String idsJson) {
            final FirebaseUser u = firebaseAuth == null ? null : firebaseAuth.getCurrentUser();
            if (u == null || firestore == null || idsJson == null) return;
            try {
                final org.json.JSONArray ids = new org.json.JSONArray(idsJson);
                final java.util.HashSet<String> keep = new java.util.HashSet<String>();
                for (int i=0;i<ids.length();i++) keep.add(ids.optString(i));
                firestore.collection("users").document(u.getUid()).collection("chats").get()
                    .addOnSuccessListener(snapshot -> {
                        com.google.firebase.firestore.WriteBatch batch = firestore.batch();
                        boolean changed = false;
                        for (com.google.firebase.firestore.DocumentSnapshot d : snapshot.getDocuments()) {
                            if (!keep.contains(d.getId())) { batch.delete(d.getReference()); changed = true; }
                        }
                        if (changed) batch.commit();
                    });
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void cloudSaveMemory(final String payload) {
            final FirebaseUser u = firebaseAuth == null ? null : firebaseAuth.getCurrentUser();
            if (u == null || firestore == null || payload == null) return;
            Map<String,Object> data = new HashMap<>(); data.put("payload", payload); data.put("updatedAt", System.currentTimeMillis());
            firestore.collection("users").document(u.getUid()).collection("private").document("memory").set(data, SetOptions.merge());
        }

        @JavascriptInterface
        public void cloudLoad() {
            final FirebaseUser u = firebaseAuth == null ? null : firebaseAuth.getCurrentUser();
            if (u == null || firestore == null) { js("window.MQCloudRestore&&MQCloudRestore([],[]) "); return; }
            firestore.collection("users").document(u.getUid()).collection("chats").get()
                .addOnSuccessListener(snap -> {
                    JSONArray chats = new JSONArray();
                    for (com.google.firebase.firestore.DocumentSnapshot d : snap.getDocuments()) {
                        try { String raw=d.getString("payload"); if(raw!=null) { JSONObject item=new JSONObject(raw); item.put("_cloudUpdatedAt", d.getLong("updatedAt")); chats.put(item); } } catch(Exception ignored){}
                    }
                    firestore.collection("users").document(u.getUid()).collection("private").document("memory").get()
                        .addOnSuccessListener(mem -> {
                            JSONArray memories = new JSONArray();
                            try { String raw=mem.getString("payload"); if(raw!=null) memories=new JSONArray(raw); } catch(Exception ignored){}
                            js("window.MQCloudRestore&&MQCloudRestore("+chats.toString()+","+memories.toString()+")");
                        }).addOnFailureListener(e -> js("window.MQCloudRestore&&MQCloudRestore("+chats.toString()+",[])") );
                }).addOnFailureListener(e -> js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error('ক্লাউড চ্যাট লোড করা যায়নি')"));
        }

        @JavascriptInterface
        public void study(final int level, final boolean doneToday, final boolean remind) {
            android.content.SharedPreferences.Editor e = StudyReceiver.p(MainActivity.this).edit()
                    .putInt("level", level).putBoolean("remind", remind);
            if (doneToday) e.putInt("day", StudyReceiver.today());
            e.apply();
            StudyReceiver.refresh(MainActivity.this);
            StudyReceiver.schedule(MainActivity.this);
            if (remind && android.os.Build.VERSION.SDK_INT >= 33) runOnUiThread(new Runnable() { public void run() {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 73);
            } });
        }

        @JavascriptInterface
        public void backgroundWork(final boolean on) {
            aiWorkActive = on;
            try {
                Intent i = new Intent(MainActivity.this, AiWorkService.class);
                if (on) {
                    i.setAction(AiWorkService.ACTION_START);
                    if (Build.VERSION.SDK_INT >= 26) startForegroundService(i);
                    else startService(i);
                } else {
                    stopService(i);
                    if (activityDestroyed) runOnUiThread(new Runnable() { public void run() {
                        if (webView != null) { try { webView.destroy(); } catch (Exception ignored) { } webView = null; }
                    }});
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void listen(final String lang) {
            runOnUiThread(new Runnable() { public void run() { startListening(lang); } });
        }

        @JavascriptInterface
        public void stopListen() {
            runOnUiThread(new Runnable() { public void run() { destroyRecognizer(); } });
        }

        @JavascriptInterface
        public void speak(final String text, final String lang) {
            runOnUiThread(new Runnable() { public void run() { speakText(text, lang); } });
        }

        @JavascriptInterface
        public String voices() {
            JSONArray out = new JSONArray();
            try {
                if (tts != null && ttsReady) {
                    for (Voice v : tts.getVoices()) {
                        Locale l = v.getLocale();
                        String lang = l == null ? "" : l.getLanguage();
                        if ("bn".equals(lang) || "en".equals(lang)) {
                            JSONObject o = new JSONObject();
                            o.put("name", v.getName());
                            String label = ("bn".equals(lang) ? "বাংলা" : "English") + " — " + v.getName();
                            o.put("label", label);
                            out.put(o);
                        }
                    }
                }
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface
        public void setVoice(final String name) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    if (tts != null && ttsReady) {
                        selectedVoiceName = name == null ? "" : name;
                        if (selectedVoiceName.length() > 0) {
                            for (Voice v : tts.getVoices()) if (selectedVoiceName.equals(v.getName())) { tts.setVoice(v); break; }
                        }
                    }
                } catch (Exception ignored) { }
            }});
        }

        @JavascriptInterface
        public void camera() { runOnUiThread(new Runnable() { public void run() { openCamera(); } }); }

        @JavascriptInterface
        public void micStart() { runOnUiThread(new Runnable() { public void run() { startMic(); } }); }

        @JavascriptInterface
        public void micStop() { stopMic(); }

        @JavascriptInterface
        public void play(String b64) {
            try { spkQ.offer(android.util.Base64.decode(b64, android.util.Base64.DEFAULT)); startSpk(); } catch (Exception e) { }
        }

        @JavascriptInterface
        public void flush() { flushSpk(); }

        @JavascriptInterface
        public void stopSpeak() {
            runOnUiThread(new Runnable() {
                public void run() { if (tts != null) tts.stop(); }
            });
        }

        @JavascriptInterface
        public void installVoice() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA));
                    } catch (Exception e) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                public void run() { if (webView != null) webView.setKeepScreenOn(on); }
            });
        }

        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(new Runnable() {
                public void run() {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("MIORIQ", text));
                }
            });
        }

        @JavascriptInterface
        public String launch() {
            String l = launchAction;
            launchAction = null;
            return l == null ? "" : l;
        }

        @JavascriptInterface
        public String sharedInfo() {
            if (sharedText == null && sharedUri == null) return "";
            try {
                JSONObject o = new JSONObject();
                o.put("text", sharedText == null ? "" : sharedText);
                if (sharedUri != null) {
                    o.put("mime", sharedMime == null ? "" : sharedMime);
                    o.put("name", queryName(sharedUri));
                }
                sharedText = null;
                return o.toString();
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String sharedData() {
            Uri u = sharedUri;
            sharedUri = null;
            sharedText = null;
            if (u == null) return "";
            try {
                java.io.InputStream is = getContentResolver().openInputStream(u);
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                long total = 0;
                while ((n = is.read(buf)) > 0) {
                    total += n;
                    if (total > 8L * 1024 * 1024) { is.close(); return ""; }
                    bo.write(buf, 0, n);
                }
                is.close();
                return Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean canSelfUpdate() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager()
                        .getPackageInfo(getPackageName(), PackageManager.GET_PERMISSIONS);
                if (pi.requestedPermissions != null) {
                    for (String p : pi.requestedPermissions) {
                        if ("android.permission.REQUEST_INSTALL_PACKAGES".equals(p)) return true;
                    }
                }
            } catch (Exception e) {
            }
            return false;
        }

        @JavascriptInterface
        public void setAlarm(final int hour, final int minute, final String label) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);
                    i.putExtra(android.provider.AlarmClock.EXTRA_HOUR, hour);
                    i.putExtra(android.provider.AlarmClock.EXTRA_MINUTES, minute);
                    i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE, label);
                    i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                    startActivity(i);
                    js("window.MQ&&MQ.onAct&&MQ.onAct(true)");
                } catch (Exception e) {
                    js("window.MQ&&MQ.onAct&&MQ.onAct(false)");
                }
            }});
        }

        @JavascriptInterface
        public void setTimer(final int seconds, final String label) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_TIMER);
                    i.putExtra(android.provider.AlarmClock.EXTRA_LENGTH, seconds);
                    i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE, label);
                    i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                    startActivity(i);
                    js("window.MQ&&MQ.onAct&&MQ.onAct(true)");
                } catch (Exception e) {
                    js("window.MQ&&MQ.onAct&&MQ.onAct(false)");
                }
            }});
        }

        @JavascriptInterface
        public void addEvent(final String title, final double startMs, final double endMs, final String desc) {
            runOnUiThread(new Runnable() { public void run() {
                try {
                    Intent i = new Intent(Intent.ACTION_INSERT);
                    i.setData(android.provider.CalendarContract.Events.CONTENT_URI);
                    i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) startMs);
                    i.putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME, (long) endMs);
                    i.putExtra(android.provider.CalendarContract.Events.TITLE, title);
                    i.putExtra(android.provider.CalendarContract.Events.DESCRIPTION, desc);
                    startActivity(i);
                    js("window.MQ&&MQ.onAct&&MQ.onAct(true)");
                } catch (Exception e) {
                    js("window.MQ&&MQ.onAct&&MQ.onAct(false)");
                }
            }});
        }

        @JavascriptInterface
        public void dailyNews(final int hour, final int minute, final boolean on) {
            runOnUiThread(new Runnable() { public void run() {
                getSharedPreferences("mq", MODE_PRIVATE).edit()
                        .putBoolean("dn_on", on).putInt("dn_h", hour).putInt("dn_m", minute).apply();
                DailyReceiver.schedule(MainActivity.this);
                if (on && Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, NOTIF_REQUEST);
                }
            }});
        }

        @JavascriptInterface
        public void dailyStudy(final int hour, final int minute, final boolean on) {
            runOnUiThread(new Runnable() { public void run() {
                getSharedPreferences("mq", MODE_PRIVATE).edit()
                        .putBoolean("study_on", on).putInt("study_h", hour).putInt("study_m", minute).apply();
                DailyReceiver.scheduleStudy(MainActivity.this);
                if (on && Build.VERSION.SDK_INT >= 33
                        && checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                        != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, NOTIF_REQUEST);
                }
            }});
        }

        @JavascriptInterface
        public String dailyInfo() {
            android.content.SharedPreferences sp = getSharedPreferences("mq", MODE_PRIVATE);
            return sp.getBoolean("dn_on", false) ? sp.getInt("dn_h", 8) + ":" + sp.getInt("dn_m", 0) : "";
        }

        @JavascriptInterface
        public boolean biometricAvailable() {
            return Build.VERSION.SDK_INT >= 28
                    && (getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT)
                    || getPackageManager().hasSystemFeature("android.hardware.biometrics.face"));
        }

        @JavascriptInterface
        public void biometric() {
            runOnUiThread(new Runnable() { public void run() {
                if (Build.VERSION.SDK_INT < 28) { js("window.MQ&&MQ.onBio&&MQ.onBio(false)"); return; }
                try { bioAuth(); } catch (Throwable t) { js("window.MQ&&MQ.onBio&&MQ.onBio(false)"); }
            }});
        }

        @JavascriptInterface
        public String version() {
            try {
                android.content.pm.PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                return pi.versionCode + "|" + pi.versionName;
            } catch (Exception e) {
                return "0|0";
            }
        }

        @JavascriptInterface
        public void share(final String text) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_SEND);
                        i.setType("text/plain");
                        i.putExtra(Intent.EXTRA_TEXT, text);
                        startActivity(Intent.createChooser(i, "শেয়ার করো"));
                    } catch (Exception e) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void installUpdate(final String url) {
            runOnUiThread(new Runnable() { public void run() { startUpdate(url); } });
        }

        @JavascriptInterface
        public void readZip(final String id, final String b64, final int perFile, final int total) {
            new Thread(new Runnable() {
                public void run() {
                    try {
                        String r = doReadZip(b64, perFile, total);
                        js("window.MQ&&MQ.onZip(" + JSONObject.quote(id) + ",true," + JSONObject.quote(r) + ")");
                    } catch (Throwable e) {
                        js("window.MQ&&MQ.onZip(" + JSONObject.quote(id) + ",false,"
                                + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void saveText(final String name, final String mime, final String text) {
            saveAsync(name, mime, new Callable<byte[]>() {
                public byte[] call() throws Exception {
                    String t = name.toLowerCase(Locale.US).endsWith(".csv") ? "\uFEFF" + text : text;
                    return t.getBytes("UTF-8");
                }
            });
        }

        @JavascriptInterface
        public void savePdf(final String name, final String text) {
            saveAsync(name, "application/pdf", new Callable<byte[]>() {
                public byte[] call() throws Exception { return makePdf(text); }
            });
        }

        @JavascriptInterface
        public void saveDocx(final String name, final String text) {
            saveAsync(name, "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    new Callable<byte[]>() {
                        public byte[] call() throws Exception { return makeDocx(text); }
                    });
        }

        @JavascriptInterface
        public void saveImage(final String name, final String mime, final String b64) {
            saveAsync(name, mime, new Callable<byte[]>() {
                public byte[] call() throws Exception { return Base64.decode(b64, Base64.DEFAULT); }
            }, true);
        }

        @JavascriptInterface
        public void saveZip(final String name, final String json) {
            saveAsync(name, "application/zip", new Callable<byte[]>() {
                public byte[] call() throws Exception { return makeZip(json); }
            });
        }

        @JavascriptInterface
        public void shareFile(final String uri, final String mime) {
            runOnUiThread(new Runnable() { public void run() { fileIntent(Intent.ACTION_SEND, uri, mime); } });
        }

        @JavascriptInterface
        public void openFile(final String uri, final String mime) {
            runOnUiThread(new Runnable() { public void run() { fileIntent(Intent.ACTION_VIEW, uri, mime); } });
        }

        // Live news and update check (https only).
        @JavascriptInterface
        public void fetch(final String id, final String url) {
            new Thread(new Runnable() {
                public void run() {
                    HttpURLConnection c = null;
                    try {
                        if (url == null || !url.startsWith("https://")) {
                            throw new Exception("blocked");
                        }
                        c = (HttpURLConnection) new URL(url).openConnection();
                        c.setConnectTimeout(8000);
                        c.setReadTimeout(10000);
                        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) MIORIQ");
                        c.setRequestProperty("Accept-Language", "bn-BD,bn;q=0.9,en;q=0.5");
                        if (c.getResponseCode() != 200) {
                            throw new Exception("HTTP " + c.getResponseCode());
                        }
                        BufferedReader br = new BufferedReader(
                                new InputStreamReader(c.getInputStream(), "UTF-8"));
                        StringBuilder sb = new StringBuilder();
                        char[] buf = new char[4096];
                        int n;
                        while ((n = br.read(buf)) > 0 && sb.length() < 800000) {
                            sb.append(buf, 0, n);
                        }
                        br.close();
                        js("window.MQ&&MQ.onFetch(" + JSONObject.quote(id) + ",true,"
                                + JSONObject.quote(sb.toString()) + ")");
                    } catch (Exception e) {
                        js("window.MQ&&MQ.onFetch(" + JSONObject.quote(id) + ",false,"
                                + JSONObject.quote(String.valueOf(e.getMessage())) + ")");
                    } finally {
                        if (c != null) c.disconnect();
                    }
                }
            }).start();
        }
    }

    private void js(final String code) {
        main.post(new Runnable() {
            public void run() {
                if (webView != null) webView.evaluateJavascript(code, null);
            }
        });
    }

    private void emitStt(String type, String text) {
        js("window.MQ&&MQ.onStt(" + JSONObject.quote(type) + "," + JSONObject.quote(text) + ")");
    }

    private void emitTts(String type) {
        js("window.MQ&&MQ.onTts(" + JSONObject.quote(type) + ")");
    }

    // ---------- Files: read ZIP, create files ----------

    private static final String[] TEXT_EXT = {"txt","md","csv","tsv","json","xml","html","htm","css","js","jsx","ts","tsx",
            "java","kt","kts","py","c","h","cpp","cs","go","rs","rb","php","swift","sh","bat","sql","ini","cfg","conf",
            "toml","yml","yaml","gradle","properties","log","svg","tex","srt","gitignore","env"};

    private boolean isTextName(String n) {
        String l = n.toLowerCase(Locale.US);
        if (l.contains("node_modules/") || l.contains(".git/") || l.contains("/build/")
                || l.startsWith("build/") || l.contains("__macosx")) return false;
        String base = l.substring(l.lastIndexOf('/') + 1);
        if (base.equals("readme") || base.equals("license") || base.equals("makefile")
                || base.equals("dockerfile")) return true;
        int d = base.lastIndexOf('.');
        if (d < 0) return false;
        String ext = base.substring(d + 1);
        for (String e : TEXT_EXT) if (e.equals(ext)) return true;
        return false;
    }

    private String doReadZip(String b64, int perFile, int total) throws Exception {
        byte[] raw = Base64.decode(b64, Base64.DEFAULT);
        ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(raw));
        JSONArray arr = new JSONArray();
        boolean trunc = false;
        int entries = 0, charsLeft = total;
        long budget = 40000000L;
        ZipEntry e;
        while ((e = zis.getNextEntry()) != null) {
            if (e.isDirectory()) continue;
            if (++entries > 400) { trunc = true; break; }
            String n = e.getName();
            boolean text = isTextName(n) && charsLeft > 0;
            int cap = text ? perFile * 3 : 0;
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            long size = 0;
            byte[] buf = new byte[8192];
            int r;
            while ((r = zis.read(buf)) > 0) {
                size += r;
                budget -= r;
                if (bo.size() < cap) bo.write(buf, 0, Math.min(r, cap - bo.size()));
                if (budget < 0) break;
            }
            JSONObject o = new JSONObject();
            o.put("n", n);
            o.put("s", size);
            if (text) {
                String t = new String(bo.toByteArray(), "UTF-8");
                if (t.indexOf(0) < 0) {
                    if (t.length() > perFile) t = t.substring(0, perFile);
                    if (t.length() > charsLeft) t = t.substring(0, charsLeft);
                    charsLeft -= t.length();
                    o.put("t", t);
                }
            }
            arr.put(o);
            if (budget < 0) { trunc = true; break; }
        }
        zis.close();
        JSONObject out = new JSONObject();
        out.put("files", arr);
        out.put("truncated", trunc);
        return out.toString();
    }

    private String[] writeDownload(String name, String mime, byte[] data) throws Exception {
        name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
        if (name.length() == 0) name = "file";
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.Downloads.DISPLAY_NAME, name);
            v.put(MediaStore.Downloads.MIME_TYPE, mime);
            v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MIORIQ");
            Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("সেভ করা যায়নি");
            OutputStream os = getContentResolver().openOutputStream(u);
            os.write(data);
            os.close();
            return new String[]{u.toString(), "Downloads/MIORIQ"};
        }
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        File f = new File(dir, name);
        OutputStream os = new java.io.FileOutputStream(f);
        os.write(data);
        os.close();
        return new String[]{"", f.getAbsolutePath()};
    }

    // Generated pictures go to Pictures/MIORIQ so they show up in the gallery.
    private String[] writeImage(String name, String mime, byte[] data) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            ContentValues v = new ContentValues();
            v.put(MediaStore.Images.Media.DISPLAY_NAME, name);
            v.put(MediaStore.Images.Media.MIME_TYPE, mime);
            v.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/MIORIQ");
            Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            if (u == null) throw new Exception("সেভ করা যায়নি");
            OutputStream os = getContentResolver().openOutputStream(u);
            os.write(data);
            os.close();
            return new String[]{u.toString(), "Pictures/MIORIQ"};
        }
        return writeDownload(name, mime, data);
    }

    private void saveAsync(final String name, final String mime, final Callable<byte[]> make) {
        saveAsync(name, mime, make, false);
    }

    private void saveAsync(final String name, final String mime, final Callable<byte[]> make,
                           final boolean image) {
        new Thread(new Runnable() {
            public void run() {
                try {
                    byte[] data = make.call();
                    String[] r = image ? writeImage(name, mime, data) : writeDownload(name, mime, data);
                    js("window.MQ&&MQ.onSaved(true," + JSONObject.quote(name) + "," + JSONObject.quote(r[1])
                            + "," + JSONObject.quote(r[0]) + "," + JSONObject.quote(mime) + ")");
                } catch (Throwable e) {
                    js("window.MQ&&MQ.onSaved(false," + JSONObject.quote(name) + ","
                            + JSONObject.quote(String.valueOf(e.getMessage())) + ",\"\",\"\")");
                }
            }
        }).start();
    }

    private String cleanPath(String p) {
        StringBuilder sb = new StringBuilder();
        for (String s : p.replace("\\", "/").split("/")) {
            if (s.length() == 0 || s.equals(".") || s.equals("..")) continue;
            if (sb.length() > 0) sb.append('/');
            sb.append(s);
        }
        return sb.length() == 0 ? "file" : sb.toString();
    }

    private byte[] makeZip(String json) throws Exception {
        JSONArray a = new JSONArray(json);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        ZipOutputStream z = new ZipOutputStream(bo);
        HashSet<String> seen = new HashSet<String>();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i);
            String p = cleanPath(o.optString("p", "file" + i));
            String base = p;
            int k = 1;
            while (!seen.add(p)) p = base + "_" + (k++);
            z.putNextEntry(new ZipEntry(p));
            z.write(o.optString("c", "").getBytes("UTF-8"));
            z.closeEntry();
        }
        z.close();
        return bo.toByteArray();
    }

    private void putEntry(ZipOutputStream z, String name, String body) throws Exception {
        z.putNextEntry(new ZipEntry(name));
        z.write(body.getBytes("UTF-8"));
        z.closeEntry();
    }

    private String xml(String s) {
        return s.replaceAll("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]", "")
                .replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private byte[] makeDocx(String text) throws Exception {
        String hd = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>";
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        ZipOutputStream z = new ZipOutputStream(bo);
        putEntry(z, "[Content_Types].xml", hd + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                + "<Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/></Types>");
        putEntry(z, "_rels/.rels", hd + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>");
        StringBuilder b = new StringBuilder(hd + "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>");
        for (String line : text.split("\n", -1)) {
            line = line.replace("\r", "");
            int lv = 0;
            while (lv < line.length() && line.charAt(lv) == '#') lv++;
            String rp = "";
            if (lv > 0 && lv < line.length() && line.charAt(lv) == ' ') {
                line = line.substring(lv + 1);
                rp = "<w:rPr><w:b/><w:sz w:val=\"" + (lv == 1 ? 40 : lv == 2 ? 32 : 28) + "\"/></w:rPr>";
            }
            b.append("<w:p><w:r>").append(rp).append("<w:t xml:space=\"preserve\">")
                    .append(xml(line)).append("</w:t></w:r></w:p>");
        }
        b.append("</w:body></w:document>");
        putEntry(z, "word/document.xml", b.toString());
        z.close();
        return bo.toByteArray();
    }

    private byte[] makePdf(String text) throws Exception {
        final int W = 595, H = 842, M = 40, tw = W - 2 * M, ch = H - 2 * M;
        PdfDocument doc = new PdfDocument();
        TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        tp.setTextSize(12);
        tp.setColor(Color.BLACK);
        StaticLayout sl = StaticLayout.Builder.obtain(text, 0, text.length(), tp, tw)
                .setLineSpacing(3f, 1f).build();
        int line = 0, total = sl.getLineCount(), pageNo = 1;
        while (line < total) {
            int top = sl.getLineTop(line);
            int end = line;
            while (end < total && sl.getLineBottom(end) - top <= ch) end++;
            if (end == line) end = line + 1;
            PdfDocument.Page pg = doc.startPage(new PdfDocument.PageInfo.Builder(W, H, pageNo++).create());
            Canvas cv = pg.getCanvas();
            cv.translate(M, M - top);
            cv.clipRect(0, top, tw, sl.getLineBottom(end - 1));
            sl.draw(cv);
            doc.finishPage(pg);
            line = end;
        }
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        doc.writeTo(bo);
        doc.close();
        return bo.toByteArray();
    }

    private void fileIntent(String action, String uri, String mime) {
        try {
            Uri u = Uri.parse(uri);
            Intent i = new Intent(action);
            if (Intent.ACTION_SEND.equals(action)) {
                i.setType(mime);
                i.putExtra(Intent.EXTRA_STREAM, u);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(Intent.createChooser(i, "শেয়ার করো"));
            } else {
                i.setDataAndType(u, mime);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivity(i);
            }
        } catch (Exception e) {
        }
    }

    // ---------- In-app update ----------

    private void emitUpd(String type) {
        js("window.MQ&&MQ.onUpd(" + JSONObject.quote(type) + ")");
    }

    private void startUpdate(String url) {
        if (url == null || !url.startsWith("https://")) { emitUpd("error"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName())));
            } catch (Exception e) {
            }
            emitUpd("needperm");
            return;
        }
        try {
            java.io.File f = new java.io.File(
                    getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), "mioriq-update.apk");
            if (f.exists()) f.delete();
            final DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setTitle("MIORIQ AI আপডেট");
            req.setMimeType("application/vnd.android.package-archive");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "mioriq-update.apk");
            if (dlRx != null) {
                try { unregisterReceiver(dlRx); } catch (Exception e) { }
            }
            dlId = dm.enqueue(req);
            dlRx = new BroadcastReceiver() {
                public void onReceive(Context c, Intent i) {
                    long id = i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
                    if (id != dlId) return;
                    Uri u = dm.getUriForDownloadedFile(id);
                    if (u == null) { emitUpd("error"); return; }
                    Intent in = new Intent(Intent.ACTION_VIEW);
                    in.setDataAndType(u, "application/vnd.android.package-archive");
                    in.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    try { startActivity(in); emitUpd("ready"); } catch (Exception e) { emitUpd("error"); }
                }
            };
            IntentFilter flt = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
            if (Build.VERSION.SDK_INT >= 33) registerReceiver(dlRx, flt, Context.RECEIVER_EXPORTED);
            else registerReceiver(dlRx, flt);
            emitUpd("downloading");
        } catch (Exception e) {
            emitUpd("error");
        }
    }

    // ---------- Live voice: mic stream (16 kHz) and speaker stream (24 kHz) ----------

    private void startMic() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            busyDialog = true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, LIVE_REQUEST);
            return;
        }
        stopMic();
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            am.setMode(android.media.AudioManager.MODE_IN_COMMUNICATION);
            am.setSpeakerphoneOn(true);
            int min = android.media.AudioRecord.getMinBufferSize(16000,
                    android.media.AudioFormat.CHANNEL_IN_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
            micRec = new android.media.AudioRecord(android.media.MediaRecorder.AudioSource.MIC,
                    16000, android.media.AudioFormat.CHANNEL_IN_MONO,
                    android.media.AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 6400));
            if (micRec.getState() != android.media.AudioRecord.STATE_INITIALIZED) {
                micRec.release(); micRec = null;
                js("window.MQ&&MQ.onMicErr&&MQ.onMicErr('init')");
                return;
            }
            try {
                int sid = micRec.getAudioSessionId();
                if (android.media.audiofx.AcousticEchoCanceler.isAvailable())
                    android.media.audiofx.AcousticEchoCanceler.create(sid).setEnabled(true);
                if (android.media.audiofx.NoiseSuppressor.isAvailable())
                    android.media.audiofx.NoiseSuppressor.create(sid).setEnabled(true);
            } catch (Exception ignored) { }
            micRec.startRecording();
            if (micRec.getRecordingState() != android.media.AudioRecord.RECORDSTATE_RECORDING) {
                micRec.release(); micRec = null;
                js("window.MQ&&MQ.onMicErr&&MQ.onMicErr('start')");
                return;
            }
            micOn = true;
            js("window.MQ&&MQ.onMicReady&&MQ.onMicReady()");
            final android.media.AudioRecord r = micRec;
            new Thread(new Runnable() {
                public void run() {
                    byte[] buf = new byte[1280];
                    long lastLevelAt = 0;
                    while (micOn) {
                        int n = r.read(buf, 0, buf.length);
                        if (n < 0) {
                            if (micOn) js("window.MQ&&MQ.onMicErr&&MQ.onMicErr('read')");
                            break;
                        }
                        if (n > 0) {
                            js("window.MQ&&MQ.onMic('" + android.util.Base64.encodeToString(buf, 0, n, android.util.Base64.NO_WRAP) + "')");
                            long now = android.os.SystemClock.elapsedRealtime();
                            if (now - lastLevelAt >= 80) {
                                double sum = 0;
                                int samples = n / 2;
                                for (int k = 0; k + 1 < n; k += 2) {
                                    int sample = (short) ((buf[k] & 0xff) | (buf[k + 1] << 8));
                                    double normalized = sample / 32768.0;
                                    sum += normalized * normalized;
                                }
                                double rms = samples > 0 ? Math.sqrt(sum / samples) : 0;
                                final double level = Math.min(1.0, rms * 5.5);
                                js("window.MQ&&MQ.onLevel&&MQ.onLevel(" + level + ")");
                                lastLevelAt = now;
                            }
                        }
                    }
                }
            }).start();
        } catch (Exception e) {
            js("window.MQ&&MQ.onMicErr&&MQ.onMicErr('init')");
        }
    }

    private void stopMic() {
        micOn = false;
        if (micRec != null) {
            try { micRec.stop(); micRec.release(); } catch (Exception e) { }
            micRec = null;
        }
        flushSpk();
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE);
            am.setMode(android.media.AudioManager.MODE_NORMAL);
        } catch (Exception e) { }
    }

    private synchronized void startSpk() {
        if (spkRun) return;
        spkRun = true;
        int min = android.media.AudioTrack.getMinBufferSize(24000,
                android.media.AudioFormat.CHANNEL_OUT_MONO, android.media.AudioFormat.ENCODING_PCM_16BIT);
        spk = new android.media.AudioTrack(
                new android.media.AudioAttributes.Builder()
                        .setUsage(android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build(),
                new android.media.AudioFormat.Builder().setSampleRate(24000)
                        .setEncoding(android.media.AudioFormat.ENCODING_PCM_16BIT)
                        .setChannelMask(android.media.AudioFormat.CHANNEL_OUT_MONO).build(),
                Math.max(min, 24000), android.media.AudioTrack.MODE_STREAM,
                android.media.AudioManager.AUDIO_SESSION_ID_GENERATE);
        spk.play();
        final android.media.AudioTrack t = spk;
        new Thread(new Runnable() {
            public void run() {
                try {
                    while (spkRun) {
                        byte[] d = spkQ.poll(300, java.util.concurrent.TimeUnit.MILLISECONDS);
                        if (d != null) t.write(d, 0, d.length);
                    }
                } catch (Exception e) { }
                try { t.stop(); t.release(); } catch (Exception e) { }
            }
        }).start();
    }

    private synchronized void flushSpk() {
        spkQ.clear();
        if (spk != null) {
            try { spk.pause(); spk.flush(); spk.play(); } catch (Exception e) { }
        }
    }

    // ---------- Camera ----------

    private void openCamera() {
        try {
            android.content.ContentValues v = new android.content.ContentValues();
            v.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, "mioriq_" + System.currentTimeMillis() + ".jpg");
            v.put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            camUri = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            Intent i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
            i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, camUri);
            busyDialog = true;
            startActivityForResult(i, CAM_REQUEST);
        } catch (Exception e) {
            busyDialog = false;
            js("window.MQ&&MQ.onPhotoErr&&MQ.onPhotoErr()");
        }
    }

    private void handlePhoto(final Uri u) {
        new Thread(new Runnable() {
            public void run() {
                try {
                    java.io.InputStream in = getContentResolver().openInputStream(u);
                    android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
                    o.inJustDecodeBounds = true;
                    android.graphics.BitmapFactory.decodeStream(in, null, o);
                    in.close();
                    int s = 1;
                    while (Math.max(o.outWidth, o.outHeight) / s > 2048) s *= 2;
                    o = new android.graphics.BitmapFactory.Options();
                    o.inSampleSize = s;
                    in = getContentResolver().openInputStream(u);
                    android.graphics.Bitmap b = android.graphics.BitmapFactory.decodeStream(in, null, o);
                    in.close();
                    int rot = 0;
                    try {
                        in = getContentResolver().openInputStream(u);
                        android.media.ExifInterface ex = new android.media.ExifInterface(in);
                        int ori = ex.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1);
                        if (ori == 6) rot = 90; else if (ori == 3) rot = 180; else if (ori == 8) rot = 270;
                        in.close();
                    } catch (Exception ignored) { }
                    if (rot != 0) {
                        android.graphics.Matrix m = new android.graphics.Matrix();
                        m.postRotate(rot);
                        b = android.graphics.Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
                    }
                    float sc = Math.min(1f, 1024f / Math.max(b.getWidth(), b.getHeight()));
                    if (sc < 1f) b = android.graphics.Bitmap.createScaledBitmap(b,
                            Math.round(b.getWidth() * sc), Math.round(b.getHeight() * sc), true);
                    java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                    b.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, bo);
                    String b64 = android.util.Base64.encodeToString(bo.toByteArray(), android.util.Base64.NO_WRAP);
                    js("window.MQ&&MQ.onPhoto&&MQ.onPhoto('" + b64 + "')");
                    try { getContentResolver().delete(u, null, null); } catch (Exception ignored) { }
                } catch (Exception e) {
                    js("window.MQ&&MQ.onPhotoErr&&MQ.onPhotoErr()");
                }
            }
        }).start();
    }

    // ---------- Speech to text ----------

    private void startListening(String lang) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            pendingLang = lang;
            busyDialog = true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC_REQUEST);
            return;
        }
        sttLang = lang;
        boolean avail = SpeechRecognizer.isRecognitionAvailable(this);
        if (tts != null) tts.stop();
        destroyRecognizer();
        if (!avail) {
            launchSpeechDialog(lang);
            return;
        }

        recognizer = SpeechRecognizer.createSpeechRecognizer(this);
        final SpeechRecognizer currentRecognizer = recognizer;
        currentRecognizer.setRecognitionListener(new RecognitionListener() {
            public void onReadyForSpeech(Bundle p) { if (recognizer != currentRecognizer) return; sttRetried = false; emitStt("ready", ""); }
            public void onBeginningOfSpeech() { }
            public void onRmsChanged(float v) { }
            public void onBufferReceived(byte[] b) { }
            public void onEndOfSpeech() { }
            public void onEvent(int t, Bundle b) { }

            public void onError(int code) {
                if (recognizer != currentRecognizer) return;
                if (code == SpeechRecognizer.ERROR_CLIENT) { emitStt("error", "client"); return; }
                if (code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY && !sttRetried) {
                    sttRetried = true;
                    main.postDelayed(new Runnable() { public void run() { startListening(sttLang); } }, 500);
                    return;
                }
                if (code == SpeechRecognizer.ERROR_AUDIO || code == SpeechRecognizer.ERROR_SERVER
                        || code == 12 || code == 13) {
                    launchSpeechDialog(sttLang);
                    return;
                }
                String t = "error";
                if (code == SpeechRecognizer.ERROR_NO_MATCH
                        || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    t = "nomatch";
                } else if (code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    t = "perm";
                } else if (code == SpeechRecognizer.ERROR_NETWORK
                        || code == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                    t = "network";
                }
                emitStt("error", t);
            }

            public void onResults(Bundle r) { if (recognizer == currentRecognizer) emitStt("final", first(r)); }

            public void onPartialResults(Bundle r) {
                if (recognizer != currentRecognizer) return;
                String s = first(r);
                if (s.length() > 0) emitStt("partial", s);
            }
        });

        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        // Give the speaker a longer pause window so one short pause does not
        // prematurely split a continuous dictation session.
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 700);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 3500);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4500);
        recognizer.startListening(i);
    }

    // ফোনের নিজস্ব ভয়েস ইনপুট ডায়ালগ, সরাসরি রিকগনাইজার না চললে এটা কাজ করে
    private void launchSpeechDialog(String lang) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "বলো...");
        try {
            busyDialog = true;
            startActivityForResult(i, STT_REQUEST);
        } catch (Exception e) {
            busyDialog = false;
            emitStt("error", "unavailable");
        }
    }

    private String first(Bundle b) {
        ArrayList<String> l = b == null ? null
                : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return (l != null && !l.isEmpty()) ? l.get(0) : "";
    }

    private void destroyRecognizer() {
        if (recognizer != null) {
            try {
                recognizer.cancel();
                recognizer.destroy();
            } catch (Exception e) {
            }
            recognizer = null;
        }
    }

    // ---------- Text to speech ----------

    private void initTts() {
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            public void onInit(int status) {
                ttsReady = (status == TextToSpeech.SUCCESS);
                if (ttsReady) {
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        public void onStart(String id) { }
                        public void onDone(String id) {
                            if (id != null && id.equals(lastUtt)) emitTts("done");
                        }
                        public void onError(String id) { emitTts("error"); }
                    });
                }
            }
        });
    }

    private void speakText(String text, String lang) {
        if (!ttsReady || text == null) {
            emitTts("error");
            return;
        }
        boolean bn = lang != null && lang.startsWith("bn");
        int r = tts.setLanguage(bn ? new Locale("bn", "BD") : Locale.US);
        if (bn && (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED)) {
            r = tts.setLanguage(new Locale("bn", "IN"));
        }
        if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
            emitTts("novoice");
            return;
        }
        if (selectedVoiceName.length() > 0) {
            try {
                for (Voice v : tts.getVoices()) {
                    if (selectedVoiceName.equals(v.getName())
                            && v.getLocale() != null
                            && v.getLocale().getLanguage().equals(bn ? "bn" : "en")) {
                        tts.setVoice(v);
                        break;
                    }
                }
            } catch (Exception ignored) { }
        }
        tts.stop();
        List<String> chunks = chunk(text, 1200);
        token++;
        lastUtt = "mq" + token + "_" + (chunks.size() - 1);
        for (int i = 0; i < chunks.size(); i++) {
            tts.speak(chunks.get(i), i == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD,
                    null, "mq" + token + "_" + i);
        }
    }

    private List<String> chunk(String t, int max) {
        List<String> out = new ArrayList<String>();
        StringBuilder sb = new StringBuilder();
        for (String s : t.split("(?<=[।.!?\\n])")) {
            if (sb.length() + s.length() > max && sb.length() > 0) {
                out.add(sb.toString());
                sb.setLength(0);
            }
            while (s.length() > max) {
                out.add(s.substring(0, max));
                s = s.substring(max);
            }
            sb.append(s);
        }
        if (sb.toString().trim().length() > 0) out.add(sb.toString());
        if (out.isEmpty()) out.add(t);
        return out;
    }

    // ---------- Activity lifecycle ----------

        // ---------- v3.2: share target, biometric ----------

    private void readLaunch(Intent in) {
        if (in == null) return;
        String l = in.getStringExtra("launch");
        if (l != null) launchAction = l;
        if (Intent.ACTION_SEND.equals(in.getAction())) {
            sharedText = in.getStringExtra(Intent.EXTRA_TEXT);
            sharedMime = in.getType();
            sharedUri = null;
            try {
                sharedUri = (Uri) in.getParcelableExtra(Intent.EXTRA_STREAM);
            } catch (Exception e) {
            }
        }
    }

    private String queryName(Uri u) {
        String n = "shared";
        try {
            android.database.Cursor c = getContentResolver().query(u, null, null, null, null);
            if (c != null) {
                if (c.moveToFirst()) {
                    int i = c.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME);
                    if (i >= 0) n = c.getString(i);
                }
                c.close();
            }
        } catch (Exception e) {
        }
        return n;
    }

    @android.annotation.TargetApi(28)
    private void bioAuth() {
        java.util.concurrent.Executor ex = getMainExecutor();
        android.hardware.biometrics.BiometricPrompt bp =
                new android.hardware.biometrics.BiometricPrompt.Builder(this)
                        .setTitle("MIORIQ AI খুলুন")
                        .setNegativeButton("PIN দিন", ex, new android.content.DialogInterface.OnClickListener() {
                            public void onClick(android.content.DialogInterface d, int w) {
                                js("window.MQ&&MQ.onBio&&MQ.onBio(false)");
                            }
                        }).build();
        bp.authenticate(new android.os.CancellationSignal(), ex,
                new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(
                            android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) {
                        js("window.MQ&&MQ.onBio&&MQ.onBio(true)");
                    }

                    @Override
                    public void onAuthenticationError(int code, CharSequence msg) {
                        js("window.MQ&&MQ.onBio&&MQ.onBio(false)");
                    }
                });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        readLaunch(intent);
        js("window.MQ&&MQ.onIntent&&MQ.onIntent()");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code == LIVE_REQUEST) {
            busyDialog = false;
            if (results != null && results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) startMic();
            else js("window.MQ&&MQ.onMicErr&&MQ.onMicErr('perm')");
            return;
        }
        if (code == MIC_REQUEST) {
            busyDialog = false;
            String lang = pendingLang;
            pendingLang = null;
            boolean granted = results != null && results.length > 0
                    && results[0] == PackageManager.PERMISSION_GRANTED;
            if (!granted) emitStt("error", "perm");
            else if (lang != null) startListening(lang);
        }
    }

    private void publishAuthState() {
        if (webView == null) return;
        try {
            final String info = new Bridge().authInfo();
            final String code = "window.MQAuth&&window.MQAuth.state&&window.MQAuth.state(" + JSONObject.quote(info) + ");";
            // WebView may still be resuming/loading when Firebase changes state.
            js(code);
            main.postDelayed(() -> { if (webView != null) js(code); }, 250);
            main.postDelayed(() -> { if (webView != null) js(code); }, 900);
        } catch (Exception ignored) { }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == GOOGLE_SIGN_IN_REQUEST) {
            final int attempt = authAttemptId;
            try {
                if (resultCode != RESULT_OK || data == null) {
                    if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
                    authTimeoutRunnable = null;
                    authAttemptId++;
                    js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error('Google Login বাতিল করা হয়েছে। চাইলে আবার চেষ্টা করুন।')");
                    return;
                }
                GoogleSignInAccount account = GoogleSignIn.getSignedInAccountFromIntent(data).getResult(ApiException.class);
                if (account == null || account.getIdToken() == null || firebaseAuth == null) {
                    throw new IllegalStateException("Google ID token পাওয়া যায়নি");
                }
                AuthCredential credential = GoogleAuthProvider.getCredential(account.getIdToken(), null);
                firebaseAuth.signInWithCredential(credential).addOnCompleteListener(this, task -> {
                    if (attempt != authAttemptId) return;
                    if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
                    authTimeoutRunnable = null;
                    if (task.isSuccessful()) {
                        publishAuthState();
                        js("window.__mqCloudLoaded=false;window.MQAuth&&window.MQAuth.signedIn&&window.MQAuth.signedIn();");
                    } else {
                        authAttemptId++;
                        String msg = task.getException() == null ? "Firebase Google Login ব্যর্থ হয়েছে" : task.getException().getMessage();
                        js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error(" + JSONObject.quote("লগইন হয়নি: " + (msg == null ? "Firebase error" : msg)) + ")");
                    }
                });
            } catch (Exception e) {
                if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
                authTimeoutRunnable = null;
                authAttemptId++;
                String msg = e instanceof ApiException ? "Google Sign-In error code: " + ((ApiException)e).getStatusCode() : "Google ID token পাওয়া যায়নি। Firebase OAuth/SHA সেটিং পরীক্ষা করুন।";
                js("window.MQAuth&&window.MQAuth.error&&window.MQAuth.error(" + JSONObject.quote(msg) + ")");
            }
            return;
        }
        if (requestCode == CAM_REQUEST) {
            busyDialog = false;
            if (resultCode == RESULT_OK && camUri != null) {
                handlePhoto(camUri);
            } else if (camUri != null) {
                try { getContentResolver().delete(camUri, null, null); } catch (Exception ignored) { }
            }
            return;
        }
        if (requestCode == STT_REQUEST) {
            busyDialog = false;
            String text = "";
            if (resultCode == RESULT_OK && data != null) {
                ArrayList<String> l = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
                if (l != null && !l.isEmpty()) text = l.get(0);
            }
            if (text.length() > 0) emitStt("final", text);
            else emitStt("error", resultCode == RESULT_OK ? "nomatch" : "cancel");
            return;
        }
        if (requestCode == FILE_REQUEST && filePathCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(result);
            filePathCallback = null;
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (busyDialog) return;
        destroyRecognizer();
        if (tts != null) tts.stop();
        js("window.MQ&&MQ.onPause&&MQ.onPause()");
    }

    @Override
    protected void onDestroy() {
        if (firebaseAuth != null && authStateListener != null) {
            try { firebaseAuth.removeAuthStateListener(authStateListener); } catch (Exception ignored) { }
        }
        if (authTimeoutRunnable != null) main.removeCallbacks(authTimeoutRunnable);
        stopMic();
        spkRun = false;
        if (dlRx != null) {
            try { unregisterReceiver(dlRx); } catch (Exception e) { }
        }
        destroyRecognizer();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        if (webView != null) {
            if (aiWorkActive) {
                // A foreground service is keeping the process alive; do not tear down
                // the in-flight WebView request when the task is removed.
                activityDestroyed = true;
            } else {
                webView.destroy();
                webView = null;
            }
        }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        if (aiWorkActive) {
            // Keep the WebView alive while its in-flight AI request is running.
            moveTaskToBack(true);
            android.widget.Toast.makeText(this, "MIORIQ AI কাজ করছে—নোটিফিকেশন থেকে পরে ফিরে আসুন।", android.widget.Toast.LENGTH_LONG).show();
            return;
        }
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("(window.MQ&&MQ.back&&MQ.back())?'1':'0'",
                new ValueCallback<String>() {
                    public void onReceiveValue(String v) {
                        if (!"\"1\"".equals(v)) MainActivity.super.onBackPressed();
                    }
                });
    }
}
