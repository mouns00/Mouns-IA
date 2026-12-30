package io.github.mouns00.mouns;
import android.app.Activity;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.widget.*;

public class CrashActivity extends Activity {
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    String err = String.valueOf(getIntent().getStringExtra("err"));
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setPadding(40, 120, 40, 120);
    Button copy = new Button(this); copy.setText("Copier l'erreur");
    copy.setOnClickListener(v -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("erreur", err)));
    Button web = new Button(this); web.setText("Ouvrir MOUNS dans le navigateur");
    web.setOnClickListener(v -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(getString(R.string.launch_url)))); } catch (Exception ignored) {} });
    TextView t = new TextView(this); t.setText(err); t.setTextIsSelectable(true);
    ScrollView s = new ScrollView(this); s.addView(t);
    l.addView(copy); l.addView(web); l.addView(s); setContentView(l);
  }
}
