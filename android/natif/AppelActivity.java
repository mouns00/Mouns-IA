package io.github.mouns00.mouns;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

// Grand écran d'appel entrant, affiché par-dessus l'écran verrouillé.
public class AppelActivity extends Activity {
    static final String SITE = "https://mouns00.github.io/Mouns-IA/";
    static AppelActivity ici;

    static void repondre(Context c, String room, String quoi) { // quoi : accept ou decline
        ((NotificationManager) c.getSystemService(NOTIFICATION_SERVICE)).cancel(MounsFcm.ID);
        c.startActivity(new Intent(c, LauncherActivity.class).setAction(Intent.ACTION_VIEW)
            .setData(Uri.parse(SITE + "?room=" + Uri.encode(room) + "&" + quoi + "=1"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String room = in.getStringExtra("room"), from = in.getStringExtra("from"), act = in.getStringExtra("act");
        if (act != null) { repondre(this, room, act); finish(); return; }
        ici = this;
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); }
        else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setGravity(Gravity.CENTER);
        page.setBackgroundColor(0xFF0B120E);
        TextView t = new TextView(this);
        t.setText((in.getBooleanExtra("video", false) ? "📹 Appel vidéo" : "📞 Appel vocal") + "\n\n" + from);
        t.setTextColor(Color.WHITE);
        t.setTextSize(30);
        t.setGravity(Gravity.CENTER);
        page.addView(t);
        LinearLayout boutons = new LinearLayout(this);
        boutons.setGravity(Gravity.CENTER);
        boutons.setPadding(0, 160, 0, 0);
        boutons.addView(bouton("Refuser", 0xFFD32F2F, v -> { repondre(this, room, "decline"); finish(); }));
        boutons.addView(bouton("Décrocher", 0xFF2E7D32, v -> { repondre(this, room, "accept"); finish(); }));
        page.addView(boutons);
        setContentView(page);
    }

    @Override protected void onDestroy() { if (ici == this) ici = null; super.onDestroy(); }

    Button bouton(String texte, int couleur, View.OnClickListener f) {
        Button b = new Button(this);
        b.setText(texte);
        b.setTextColor(Color.WHITE);
        b.setTextSize(20);
        b.setBackgroundColor(couleur);
        b.setPadding(60, 40, 60, 40);
        b.setOnClickListener(f);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.setMargins(40, 0, 40, 0);
        b.setLayoutParams(p);
        return b;
    }
}
