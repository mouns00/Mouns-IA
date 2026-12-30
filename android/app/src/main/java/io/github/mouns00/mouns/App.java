package io.github.mouns00.mouns;
import android.app.Application;
import android.content.*;
import android.util.Log;

// Si l'appli plante, affiche l'erreur dans un écran à part (autre processus).
public class App extends Application {
  @Override protected void attachBaseContext(Context c) {
    super.attachBaseContext(c);
    Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
    Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
      try {
        String s = Log.getStackTraceString(e);
        startActivity(new Intent(this, CrashActivity.class)
            .putExtra("err", android.os.Build.MODEL + " Android " + android.os.Build.VERSION.RELEASE + "\n" + s.substring(0, Math.min(s.length(), 6000)))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
      } catch (Throwable ignored) {}
      if (prev != null) prev.uncaughtException(t, e);
    });
  }
}
