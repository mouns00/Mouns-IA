package io.github.mouns00.mouns;
import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.widget.*;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

// Écran d'appel entrant, plein écran, par-dessus le verrouillage.
public class CallActivity extends Activity {
  private static WeakReference<CallActivity> current;

  static void handled(Context c, String room) { c.getSharedPreferences("mouns", 0).edit().putLong("handled:" + room, System.currentTimeMillis()).apply(); }
  static void close() { CallActivity a = current == null ? null : current.get(); if (a != null) a.finish(); }

  // prévient la personne qui appelle que l'appel est refusé
  static void tell(String back, String room, Runnable done) {
    new Thread(() -> {
      try {
        if (back != null && room != null) {
          HttpURLConnection h = (HttpURLConnection) new URL("https://mouns-push.tupacshadow01.workers.dev/notify").openConnection();
          h.setConnectTimeout(5000); h.setReadTimeout(5000); h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/json"); h.setRequestProperty("Origin", "https://mouns00.github.io");
          String body = new JSONObject().put("to", new JSONArray().put(back)).put("type", "declined").put("room", room).toString();
          h.getOutputStream().write(body.getBytes("UTF-8"));
          h.getResponseCode(); h.disconnect();
        }
      } catch (Exception ignored) {}
      if (done != null) done.run();
    }).start();
  }

  public static class Decline extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
      handled(c, i.getStringExtra("room"));
      PendingResult r = goAsync();
      tell(i.getStringExtra("back"), i.getStringExtra("room"), r::finish);
      c.getSystemService(NotificationManager.class).cancel(7001);
      close();
    }
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    current = new WeakReference<>(this);
    if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
    else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    show(getIntent());
    new Handler(Looper.getMainLooper()).postDelayed(this::finish, 45000);
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); show(i); }

  private void show(Intent i) {
    float d = getResources().getDisplayMetrics().density;
    LinearLayout col = new LinearLayout(this);
    col.setOrientation(LinearLayout.VERTICAL); col.setGravity(Gravity.CENTER); col.setBackgroundColor(Color.parseColor("#0B120E"));
    ImageView logo = new ImageView(this); logo.setImageResource(R.mipmap.ic_launcher);
    col.addView(logo, new LinearLayout.LayoutParams((int) (140 * d), (int) (140 * d)));
    col.addView(text(i.getStringExtra("from"), 34, Color.WHITE));
    col.addView(text(i.getBooleanExtra("video", false) ? "📹 Appel vidéo MOUNS" : "📞 Appel vocal MOUNS", 18, Color.parseColor("#B8C7BE")));
    LinearLayout row = new LinearLayout(this); row.setGravity(Gravity.CENTER); row.setPadding(0, (int) (90 * d), 0, 0);
    row.addView(button("Refuser", "#E5484D", v -> { handled(this, i.getStringExtra("room")); tell(i.getStringExtra("back"), i.getStringExtra("room"), null); getSystemService(NotificationManager.class).cancel(7001); finish(); }));
    row.addView(button("Répondre", "#30A46C", v -> answer()));
    col.addView(row);
    setContentView(col);
    // répondre depuis la notification : on attend que l'écran soit affiché pour pouvoir déverrouiller
    if (i.getBooleanExtra("answer", false)) col.post(this::answer);
  }

  private void answer() {
    String room = getIntent().getStringExtra("room");
    handled(this, room);
    getSystemService(NotificationManager.class).cancel(7001);
    KeyguardManager km = getSystemService(KeyguardManager.class);
    if (Build.VERSION.SDK_INT >= 26 && km.isKeyguardLocked())
      km.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() { @Override public void onDismissSucceeded() { open(room); } });
    else open(room);
  }

  private void open(String room) {
    String url = getString(R.string.launch_url) + (room == null ? "" : "?room=" + Uri.encode(room) + "&accept=1");
    startActivity(new Intent(this, LauncherActivity.class).setData(Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    finish();
  }

  private TextView text(String s, int size, int color) {
    TextView t = new TextView(this); t.setText(s); t.setTextSize(size); t.setTextColor(color); t.setGravity(Gravity.CENTER); t.setPadding(0, 24, 0, 0);
    return t;
  }

  private Button button(String s, String color, View.OnClickListener l) {
    float d = getResources().getDisplayMetrics().density;
    Button b = new Button(this); b.setText(s); b.setTextColor(Color.WHITE); b.setTextSize(18); b.setOnClickListener(l);
    GradientDrawable g = new GradientDrawable(); g.setColor(Color.parseColor(color)); g.setCornerRadius(40 * d); b.setBackground(g);
    LinearLayout.LayoutParams p = new LinearLayout.LayoutParams((int) (145 * d), (int) (68 * d)); p.setMargins((int) (14 * d), 0, (int) (14 * d), 0); b.setLayoutParams(p);
    return b;
  }
}
