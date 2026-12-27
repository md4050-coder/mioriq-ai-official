package com.mioriq.ai;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;

/** প্রতিদিন নির্দিষ্ট সময়ে "আজকের খবর" নোটিফিকেশন দেখায়। */
public class DailyReceiver extends BroadcastReceiver {

    public static void schedule(Context c) {
        SharedPreferences sp = c.getSharedPreferences("mq", Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(c, DailyReceiver.class);
        i.setAction("com.mioriq.ai.DAILY");
        PendingIntent pi = PendingIntent.getBroadcast(c, 77, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (!sp.getBoolean("dn_on", false)) return;
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, sp.getInt("dn_h", 8));
        cal.set(Calendar.MINUTE, sp.getInt("dn_m", 0));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_YEAR, 1);
        am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(),
                AlarmManager.INTERVAL_DAY, pi);
    }

    public static void scheduleStudy(Context c) {
        SharedPreferences sp = c.getSharedPreferences("mq", Context.MODE_PRIVATE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(c, DailyReceiver.class);
        i.setAction("com.mioriq.ai.STUDY");
        PendingIntent pi = PendingIntent.getBroadcast(c, 79, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (!sp.getBoolean("study_on", false)) return;
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, sp.getInt("study_h", 19));
        cal.set(Calendar.MINUTE, sp.getInt("study_m", 0));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) cal.add(Calendar.DAY_OF_YEAR, 1);
        am.setInexactRepeating(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(),
                AlarmManager.INTERVAL_DAY, pi);
    }

    @Override
    public void onReceive(Context c, Intent in) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(in.getAction())) {
            schedule(c);
            scheduleStudy(c);
            return;
        }
        SharedPreferences sp = c.getSharedPreferences("mq", Context.MODE_PRIVATE);
        boolean study = "com.mioriq.ai.STUDY".equals(in.getAction());
        if (study ? !sp.getBoolean("study_on", false) : !sp.getBoolean("dn_on", false)) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel("daily", "দৈনিক খবর",
                    NotificationManager.IMPORTANCE_DEFAULT));
            nm.createNotificationChannel(new NotificationChannel("study", "ইংরেজি শেখার রিমাইন্ডার",
                    NotificationManager.IMPORTANCE_DEFAULT));
        }
        Intent open = new Intent(c, MainActivity.class);
        open.putExtra("launch", study ? "english" : "news");
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP
                | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 78, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(c, study ? "study" : "daily") : new Notification.Builder(c);
        b.setContentTitle(study ? "📚 আজকের ইংরেজি শেখার সময়" : "📰 আজকের খবর")
                .setContentText(study ? "৫ মিনিট ইংরেজি অনুশীলন করো—MIORIQ English Coach খুলে নাও।" : "ট্যাপ করে আজকের প্রধান খবর দেখো")
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentIntent(pi)
                .setAutoCancel(true);
        nm.notify(study ? 6 : 5, b.build());
    }
}
