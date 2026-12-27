package com.mioriq.ai;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.Build;
import android.widget.RemoteViews;
import java.util.Calendar;

public class StudyReceiver extends AppWidgetProvider {
    static final String TICK = "com.mioriq.ai.STUDY_TICK";
    static SharedPreferences p(Context c) { return c.getSharedPreferences("study", 0); }
    static int today() { Calendar k = Calendar.getInstance(); return k.get(Calendar.YEAR) * 1000 + k.get(Calendar.DAY_OF_YEAR); }
    static boolean done(Context c) { return p(c).getInt("day", 0) == today(); }
    static String face(Context c) {
        if (done(c)) return "\uD83D\uDE04";
        int h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        return h < 12 ? "\uD83D\uDE42" : h < 16 ? "\uD83D\uDE10" : h < 20 ? "\uD83D\uDE20" : "\uD83D\uDE21";
    }
    static String text(Context c) {
        return "লেভেল " + p(c).getInt("level", 1) + (done(c) ? " · আজকের পড়া শেষ!" : " · আজ এখনো পড়োনি!");
    }
    static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 71, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static void refresh(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.study_widget);
        v.setTextViewText(R.id.sw_face, face(c));
        v.setTextViewText(R.id.sw_text, text(c));
        v.setOnClickPendingIntent(R.id.sw_root, open(c));
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, StudyReceiver.class), v);
    }
    static void schedule(Context c) {
        Calendar k = Calendar.getInstance();
        int h = k.get(Calendar.HOUR_OF_DAY), next = -1;
        for (int s : new int[]{9, 12, 16, 20, 22}) if (s > h) { next = s; break; }
        if (next < 0) { k.add(Calendar.DATE, 1); next = 9; }
        k.set(Calendar.HOUR_OF_DAY, next); k.set(Calendar.MINUTE, 0); k.set(Calendar.SECOND, 0);
        PendingIntent pi = PendingIntent.getBroadcast(c, 72, new Intent(c, StudyReceiver.class).setAction(TICK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).set(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), pi);
    }
    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        if (TICK.equals(i.getAction()) && p(c).getBoolean("remind", false) && !done(c)) {
            NotificationManager n = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                n.createNotificationChannel(new NotificationChannel("study", "English reminder", NotificationManager.IMPORTANCE_DEFAULT));
                b = new Notification.Builder(c, "study");
            } else b = new Notification.Builder(c);
            n.notify(72, b.setSmallIcon(R.mipmap.ic_launcher).setContentTitle(face(c) + " ইংরেজি পড়ার সময়")
                    .setContentText(text(c)).setContentIntent(open(c)).setAutoCancel(true).build());
        }
        refresh(c);
        schedule(c);
    }
}
