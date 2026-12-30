package io.github.mouns00.mouns;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import com.google.firebase.messaging.FirebaseMessaging;

public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
  private boolean launched, waitPerm, waitSettings, waitToken;

  private SharedPreferences prefs() { return getSharedPreferences("mouns", 0); }
  private boolean needNotif() { return Build.VERSION.SDK_INT >= 33 && !prefs().getBoolean("askedNotif", false) && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED; }
  private boolean needFull() { return Build.VERSION.SDK_INT >= 34 && !prefs().getBoolean("askedFull", false) && !getSystemService(NotificationManager.class).canUseFullScreenIntent(); }

  @Override protected boolean shouldLaunchImmediately() { return prefs().getString("fcm", null) != null && !needNotif() && !needFull(); }

  @Override protected Uri getLaunchingUrl() {
    Uri u = super.getLaunchingUrl();
    String t = prefs().getString("fcm", null);
    return t == null ? u : u.buildUpon().appendQueryParameter("fcm", t).build();
  }

  @Override protected void onCreate(Bundle b) {
    boolean immediate = shouldLaunchImmediately();
    super.onCreate(b);
    if (isFinishing()) return;
    waitToken = prefs().getString("fcm", null) == null;
    FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
      if (t.isSuccessful()) prefs().edit().putString("fcm", t.getResult()).apply();
      if (waitToken) { waitToken = false; next(); }
    });
    if (immediate) { launched = true; return; }
    if (waitToken) new Handler(Looper.getMainLooper()).postDelayed(() -> { waitToken = false; next(); }, 4000);
    if (needNotif()) { waitPerm = true; prefs().edit().putBoolean("askedNotif", true).apply(); requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1); }
    else next();
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { waitPerm = false; next(); }

  @Override protected void onRestart() { super.onRestart(); if (waitSettings) { waitSettings = false; next(); } }

  private void next() {
    if (launched || waitPerm || waitSettings || isFinishing()) return;
    if (needFull()) {
      prefs().edit().putBoolean("askedFull", true).apply();
      waitPerm = true;
      new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
          .setTitle("Appels en plein écran")
          .setMessage("Autorise MOUNS à afficher les appels en plein écran, même téléphone verrouillé.")
          .setCancelable(false)
          .setPositiveButton("Autoriser", (d, w) -> { waitPerm = false; waitSettings = true;
            startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName()))); })
          .setNegativeButton("Plus tard", (d, w) -> { waitPerm = false; next(); })
          .show();
      return;
    }
    if (waitToken) return;
    launched = true;
    launchTwa();
  }
}
