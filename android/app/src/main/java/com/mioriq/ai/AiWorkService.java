package com.mioriq.ai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

/** Keeps the app process important while an AI response is being generated in its WebView. */
public class AiWorkService extends Service {
    public static final String ACTION_START = "com.mioriq.ai.action.AI_WORK_START";
    public static final String ACTION_STOP = "com.mioriq.ai.action.AI_WORK_STOP";
    private static final String CHANNEL = "mioriq_ai_work";
    private static final int NOTIFICATION_ID = 687;
    private PowerManager.WakeLock wakeLock;

    @Override public void onCreate() {
        super.onCreate();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "MIORIQ AI কাজ চলছে", NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("AI উত্তর তৈরি হওয়ার সময় কাজ চালু রাখে");
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_START : intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopForeground(true);
            releaseWakeLock();
            stopSelf();
            return START_NOT_STICKY;
        }
        startForeground(NOTIFICATION_ID, buildNotification());
        try {
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null && (wakeLock == null || !wakeLock.isHeld())) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MIORIQ:AiResponse");
                wakeLock.acquire(3 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) { }
        return START_STICKY;
    }

    private Notification buildNotification() {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        Intent openApp = new Intent(this, MainActivity.class);
        openApp.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) piFlags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pending = PendingIntent.getActivity(this, 687, openApp, piFlags);
        b.setSmallIcon(R.mipmap.ic_launcher)
                .setContentIntent(pending)
                .setContentTitle("MIORIQ AI কাজ করছে")
                .setContentText("আপনার AI উত্তর তৈরি হচ্ছে। কাজ শেষ হলে নোটিফিকেশন চলে যাবে।")
                .setOngoing(true)
                .setCategory(Notification.CATEGORY_PROGRESS)
                .setOnlyAlertOnce(true);
        return b.build();
    }

    private void releaseWakeLock() {
        try { if (wakeLock != null && wakeLock.isHeld()) wakeLock.release(); } catch (Exception ignored) { }
        wakeLock = null;
    }

    @Override public void onTaskRemoved(Intent rootIntent) {
        // The foreground service remains active when the app is swiped from Recents.
        super.onTaskRemoved(rootIntent);
    }

    @Override public void onDestroy() { releaseWakeLock(); super.onDestroy(); }
    @Override public IBinder onBind(Intent intent) { return null; }
}
