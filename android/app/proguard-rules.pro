# JS ব্রিজ ও রিসিভার রক্ষা
-keepclassmembers class com.mioriq.ai.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.mioriq.ai.DailyReceiver { *; }
-keepattributes JavascriptInterface
