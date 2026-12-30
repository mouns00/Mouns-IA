package io.github.mouns00.mouns;
import android.app.*;
import android.os.Build;

// Messages (notifications web) : canal prioritaire, pour la bannière et le son comme WhatsApp.
public class DelegationService extends com.google.androidbrowserhelper.trusted.DelegationService {
  @Override public boolean onNotifyNotificationWithChannel(String tag, int id, Notification n, String channel) {
    String name = "Messages";
    if (Build.VERSION.SDK_INT >= 26) getSystemService(NotificationManager.class).createNotificationChannel(
        new NotificationChannel("messages_channel_id", name, NotificationManager.IMPORTANCE_HIGH));
    return super.onNotifyNotificationWithChannel(tag, id, n, name);
  }
}
