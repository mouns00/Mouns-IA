package io.github.mouns00.mouns;
import android.app.*;
import android.content.Intent;
import android.media.*;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.Person;
import com.google.firebase.messaging.*;
import java.util.Map;

public class CallService extends FirebaseMessagingService {
  private static final long[] VIB = {0, 800, 400, 800, 400};

  @Override public void onNewToken(String t) { getSharedPreferences("mouns", 0).edit().putString("fcm", t).apply(); }

  @Override public void onMessageReceived(RemoteMessage m) {
    Map<String, String> d = m.getData();
    String type = d.get("type"), from = d.get("from"), room = d.get("room");
    boolean video = "true".equals(d.get("video"));
    String back = d.get("back");
    long t = 0; try { t = Long.parseLong(d.get("t")); } catch (Exception ignored) {}
    NotificationManager nm = getSystemService(NotificationManager.class);
    if (from == null || from.isEmpty()) from = "MOUNS";
    if ("call".equals(type) && System.currentTimeMillis() - t < 40000) {
      // l'appelant relance la sonnerie toutes les 8 s : on l'ignore si on vient de répondre ou refuser
      if (System.currentTimeMillis() - getSharedPreferences("mouns", 0).getLong("handled:" + room, 0) > 45000) ring(nm, from, room, video, back);
      return;
    }
    nm.cancel(7001);
    CallActivity.close();
    if ("missed".equals(type)) missed(nm, from, room, video);
  }

  private void ring(NotificationManager nm, String from, String room, boolean video, String back) {
    Uri sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
    if (Build.VERSION.SDK_INT >= 26) {
      NotificationChannel c = new NotificationChannel("appels", "Appels", NotificationManager.IMPORTANCE_HIGH);
      c.setSound(sound, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      c.enableVibration(true); c.setVibrationPattern(VIB); c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
      nm.createNotificationChannel(c);
    }
    Intent i = new Intent(this, CallActivity.class).putExtra("from", from).putExtra("room", room).putExtra("video", video).putExtra("back", back)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    int f = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    PendingIntent open = PendingIntent.getActivity(this, 1, i, f);
    PendingIntent answer = PendingIntent.getActivity(this, 2, new Intent(i).putExtra("answer", true), f);
    PendingIntent decline = PendingIntent.getBroadcast(this, 3, new Intent(this, CallActivity.Decline.class).putExtra("room", room).putExtra("back", back), f);
    Notification n = new NotificationCompat.Builder(this, "appels").setSmallIcon(R.drawable.ic_notification_icon)
        .setContentTitle(from).setContentText(video ? "Appel vidéo MOUNS" : "Appel vocal MOUNS")
        .setCategory(NotificationCompat.CATEGORY_CALL).setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setAutoCancel(true).setTimeoutAfter(45000)
        .setSound(sound, AudioManager.STREAM_RING).setVibrate(VIB).setContentIntent(open).setFullScreenIntent(open, true)
        .setStyle(NotificationCompat.CallStyle.forIncomingCall(new Person.Builder().setName(from).setImportant(true).build(), decline, answer).setIsVideo(video))
        .build();
    n.flags |= Notification.FLAG_INSISTENT;
    nm.notify(7001, n);
  }

  private void missed(NotificationManager nm, String from, String room, boolean video) {
    if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("manques", "Appels manqués", NotificationManager.IMPORTANCE_DEFAULT));
    Intent i = new Intent(this, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    if (room != null) i.setData(Uri.parse(getString(R.string.launch_url) + "?room=" + Uri.encode(room)));
    nm.notify(7002, new NotificationCompat.Builder(this, "manques").setSmallIcon(R.drawable.ic_notification_icon)
        .setContentTitle("📵 Appel manqué").setContentText((video ? "Appel vidéo de " : "Appel vocal de ") + from).setAutoCancel(true)
        .setContentIntent(PendingIntent.getActivity(this, 4, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build());
  }
}
