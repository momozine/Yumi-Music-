package com.yumi.musicplayer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import java.io.InputStream;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class YumiMediaSessionService extends Service {
    public static final String ACTION_START = "com.yumi.musicplayer.START_MEDIA";
    public static final String ACTION_UPDATE = "com.yumi.musicplayer.UPDATE_MEDIA";
    public static final String ACTION_STOP = "com.yumi.musicplayer.STOP_MEDIA";
    private static final String CHANNEL_ID = "yumi_music_playback";
    private static final int NOTIFICATION_ID = 4102;
    private static final String BROADCAST_ACTION = "com.yumi.musicplayer.MEDIA_ACTION";

    private MediaSession mediaSession;
    private PowerManager.WakeLock playbackWakeLock;
    private String title = "Yumi Music";
    private String artist = "Yumi Music";
    private String artworkUrl = "";
    private boolean isPlaying = false;
    private long position = 0;
    private long duration = 0;
    private final ExecutorService artworkExecutor = Executors.newSingleThreadExecutor();

    @Override public void onCreate() {
        super.onCreate();
        createChannel();
        mediaSession = new MediaSession(this, "YumiMusicSession");
        mediaSession.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { sendAction("play"); }
            @Override public void onPause() { sendAction("pause"); }
            @Override public void onSkipToNext() { sendAction("next"); }
            @Override public void onSkipToPrevious() { sendAction("previous"); }
            @Override public void onStop() { sendAction("pause"); }
        });
        mediaSession.setActive(true);
        PowerManager powerManager = (PowerManager) getSystemService(POWER_SERVICE);
        if (powerManager != null) playbackWakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "YumiMusic:Playback");
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (action != null && action.startsWith("com.yumi.musicplayer.NOTIFY_")) {
            String command = action.substring("com.yumi.musicplayer.NOTIFY_".length()).toLowerCase();
            sendAction(command);
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(action)) {
            stopForeground(true);
            if (playbackWakeLock != null && playbackWakeLock.isHeld()) playbackWakeLock.release();
            if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_START.equals(action)) {
            title = intent.getStringExtra("title");
            artist = intent.getStringExtra("artist");
            artworkUrl = intent.getStringExtra("artwork");
            isPlaying = intent.getBooleanExtra("isPlaying", true);
            position = (long) (intent.getDoubleExtra("position", 0) * 1000);
            duration = (long) (intent.getDoubleExtra("duration", 0) * 1000);
            updateMetadata(null);
        } else if (ACTION_UPDATE.equals(action)) {
            isPlaying = intent.getBooleanExtra("isPlaying", false);
            position = (long) (intent.getDoubleExtra("position", 0) * 1000);
            duration = (long) (intent.getDoubleExtra("duration", 0) * 1000);
        }
        updatePlaybackState();
        startForeground(NOTIFICATION_ID, buildNotification());
        if (ACTION_START.equals(action) && artworkUrl != null && !artworkUrl.isEmpty()) loadArtwork(artworkUrl);
        return START_STICKY;
    }

    private void updateMetadata(Bitmap artwork) {
        if (mediaSession == null) return;
        MediaMetadata.Builder builder = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title == null ? "Yumi Music" : title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist == null ? "Yumi Music" : artist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, "Yumi Music");
        if (artwork != null) builder.putBitmap(MediaMetadata.METADATA_KEY_ART, artwork);
        mediaSession.setMetadata(builder.build());
    }

    private void updatePlaybackState() {
        if (mediaSession == null) return;
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE |
            PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT |
            PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP;
        PlaybackState state = new PlaybackState.Builder()
            .setActions(actions)
            .setState(isPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                position, isPlaying ? 1.0f : 0.0f)
            .build();
        mediaSession.setPlaybackState(state);
        if (playbackWakeLock != null) {
            if (isPlaying && !playbackWakeLock.isHeld()) playbackWakeLock.acquire();
            else if (!isPlaying && playbackWakeLock.isHeld()) playbackWakeLock.release();
        }
    }

    private Notification buildNotification() {
        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent contentIntent = openIntent == null ? null :
            PendingIntent.getActivity(this, 10, openIntent, pendingFlags());
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        builder.setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title).setContentText(artist)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOngoing(isPlaying).setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setShowWhen(false)
            .setContentIntent(contentIntent)
            .addAction(action(android.R.drawable.ic_media_previous, "السابق", "previous"))
            .addAction(action(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "إيقاف" : "تشغيل", isPlaying ? "pause" : "play"))
            .addAction(action(android.R.drawable.ic_media_next, "التالي", "next"));
        builder.setStyle(new Notification.MediaStyle()
            .setMediaSession(mediaSession.getSessionToken())
            .setShowActionsInCompactView(0, 1, 2));
        return builder.build();
    }

    private Notification.Action action(int icon, String label, String command) {
        Intent intent = new Intent(this, YumiMediaSessionService.class);
        intent.setAction("com.yumi.musicplayer.NOTIFY_" + command.toUpperCase());
        PendingIntent pending = PendingIntent.getService(this, command.hashCode(), intent, pendingFlags());
        return new Notification.Action.Builder(icon, label, pending).build();
    }

    private int pendingFlags() {
        return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    }

    private void sendAction(String action) {
        Intent intent = new Intent(BROADCAST_ACTION);
        intent.setPackage(getPackageName());
        intent.putExtra("action", action);
        sendBroadcast(intent);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Yumi Music playback",
                NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("Music playback controls and lock-screen media information");
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    private void loadArtwork(String url) {
        artworkExecutor.execute(() -> {
            try (InputStream stream = new URL(url).openStream()) {
                Bitmap bitmap = BitmapFactory.decodeStream(stream);
                if (bitmap != null && mediaSession != null) {
                    updateMetadata(bitmap);
                    NotificationManager manager = getSystemService(NotificationManager.class);
                    if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
                }
            } catch (Exception ignored) {}
        });
    }

    @Override public void onDestroy() {
        if (playbackWakeLock != null && playbackWakeLock.isHeld()) playbackWakeLock.release();
        if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
        artworkExecutor.shutdownNow();
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}
