package io.github.mouns00.mouns;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

// Reçoit les appels MOUNS (Firebase) et fait sonner le téléphone comme WhatsApp, même verrouillé.
public class MounsFcm extends FirebaseMessagingService {
    static final int ID = 4242;
    static final String CANAL = "appels_mouns";

    @Override public void onNewToken(String t) {
        getSharedPreferences("mouns", 0).edit().putString("fcm", t).apply();
    }

    @Override public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (!"call".equals(d.get("type"))) { // fin d'appel ou appel manqué : on arrête de sonner
            nm.cancel(ID);
            AppelActivity a = AppelActivity.ici;
            if (a != null) a.runOnUiThread(a::finish);
            return;
        }
        String room = d.get("room"), from = d.get("from");
        boolean video = "true".equals(d.get("video"));
        Uri sonnerie = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CANAL, "Appels", NotificationManager.IMPORTANCE_HIGH);
            c.setSound(sonnerie, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build());
            c.enableVibration(true);
            c.setVibrationPattern(new long[]{0, 800, 600, 800});
            nm.createNotificationChannel(c);
        }
        Intent ecran = new Intent(this, AppelActivity.class).putExtra("room", room).putExtra("from", from)
            .putExtra("video", video).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pEcran = PendingIntent.getActivity(this, 1, ecran, fl);
        PendingIntent pOui = PendingIntent.getActivity(this, 2, new Intent(ecran).putExtra("act", "accept"), fl);
        PendingIntent pNon = PendingIntent.getActivity(this, 3, new Intent(ecran).putExtra("act", "decline"), fl);
        Notification n = new NotificationCompat.Builder(this, CANAL)
            .setSmallIcon(R.drawable.ic_notification_icon)
            .setContentTitle(from)
            .setContentText(video ? "Appel vidéo MOUNS" : "Appel vocal MOUNS")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setFullScreenIntent(pEcran, true)
            .setContentIntent(pEcran)
            .setOngoing(true)
            .setSound(sonnerie)
            .setVibrate(new long[]{0, 800, 600, 800})
            .setTimeoutAfter(45000)
            .addAction(0, "Refuser", pNon)
            .addAction(0, "Décrocher", pOui)
            .build();
        n.flags |= Notification.FLAG_INSISTENT; // sonne en boucle jusqu'à la réponse
        nm.notify(ID, n);
    }
}
