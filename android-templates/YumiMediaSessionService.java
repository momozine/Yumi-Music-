package com.yumi.musicplayer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.MediaMetadata;
import android.media.AudioManager;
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
    private static final String CHANNEL_ID = "yumi_music_playback_v2";
    private static final int NOTIFICATION_ID = 4102;
    private static final String BROADCAST_ACTION = "com.yumi.musicplayer.MEDIA_ACTION";
    private static YumiMediaSessionService instance;

    private MediaSession mediaSession;
    private MediaPlayer player;
    private PowerManager.WakeLock playbackWakeLock;
    private String title = "Yumi Music";
    private String artist = "Yumi Music";
    private String artworkUrl = "";
    private String streamUrl = "";
    private boolean isPlaying = false;
    private long startPosition = 0;
    private long duration = 0;
    private final ExecutorService artworkExecutor = Executors.newSingleThreadExecutor();

    public static long getCurrentPositionMs() {
        try { return instance != null && instance.player != null ? instance.player.getCurrentPosition() : 0L; }
        catch (Exception ignored) { return 0L; }
    }
    public static boolean isNativePlaying() {
        try { return instance != null && instance.player != null && instance.player.isPlaying(); }
        catch (Exception ignored) { return false; }
    }
    public static long getCurrentDurationMs() {
        try { return instance != null && instance.player != null ? instance.player.getDuration() : 0L; }
        catch (Exception ignored) { return 0L; }
    }

    @Override public void onCreate() {
        super.onCreate();
        instance = this;
        createChannel();
        mediaSession = new MediaSession(this, "YumiMusicSession");
        mediaSession.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { startPlayer(); }
            @Override public void onPause() { pausePlayer(); }
            @Override public void onSkipToNext() { sendAction("next"); }
            @Override public void onSkipToPrevious() { sendAction("previous"); }
            @Override public void onStop() { pausePlayer(); }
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
            if ("play".equals(command)) startPlayer();
            else if ("pause".equals(command)) pausePlayer();
            else sendAction(command);
            return START_NOT_STICKY;
        }
        if ("com.yumi.musicplayer.PLAY".equals(action)) {
            startPlayer();
            return START_NOT_STICKY;
        }
        if ("com.yumi.musicplayer.PAUSE".equals(action)) {
            pausePlayer();
            return START_NOT_STICKY;
        }
        if ("com.yumi.musicplayer.SEEK".equals(action)) {
            long seekPosition = intent.getLongExtra("positionMs", 0L);
            try { if (player != null) player.seekTo((int) Math.max(0L, seekPosition)); } catch (Exception ignored) {}
            updatePlaybackState();
            return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(action)) {
            stopPlayer();
            stopForeground(true);
            if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
            stopSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_START.equals(action)) {
            title = intent.getStringExtra("title");
            artist = intent.getStringExtra("artist");
            artworkUrl = intent.getStringExtra("artwork");
            streamUrl = intent.getStringExtra("streamUrl");
            startPosition = (long) (intent.getDoubleExtra("position", 0) * 1000);
            duration = (long) (intent.getDoubleExtra("duration", 0) * 1000);

            // Publish media metadata and an active playback state BEFORE posting
            // the foreground notification. Android lock screens may otherwise
            // hide a MediaStyle notification that has no session state yet.
            isPlaying = true;
            updateMetadata(null);
            updatePlaybackState();
            startForeground(NOTIFICATION_ID, buildNotification());
            updateNotification();
            preparePlayer();
            if (artworkUrl != null && !artworkUrl.isEmpty()) loadArtwork(artworkUrl);
        } else if (ACTION_UPDATE.equals(action)) {
            isPlaying = intent.getBooleanExtra("isPlaying", false);
            updatePlaybackState();
            updateNotification();
        }
        return START_STICKY;
    }

    private void preparePlayer() {
        stopPlayer();
        if (streamUrl == null || streamUrl.isEmpty()) return;
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
            player.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            player.setDataSource(this, Uri.parse(streamUrl));
            player.setOnPreparedListener(mp -> {
                try {
                    if (startPosition > 0) mp.seekTo((int) startPosition);
                    duration = mp.getDuration();
                    mp.start();
                    isPlaying = true;
                    updatePlaybackState();
                    updateNotification();
                    sendAction("prepared");
                } catch (Exception e) { sendAction("error"); }
            });
            player.setOnCompletionListener(mp -> { isPlaying = false; updatePlaybackState(); sendAction("ended"); });
            player.setOnErrorListener((mp, what, extra) -> {
                isPlaying = false;
                updatePlaybackState();
                updateNotification();
                sendAction("error");
                return true;
            });
            player.prepareAsync();
        } catch (Exception e) {
            sendAction("error");
            stopPlayer();
        }
    }

    private void startPlayer() {
        try {
            if (player != null) {
                if (!player.isPlaying()) player.start();
                isPlaying = true;
                updatePlaybackState();
                updateNotification();
            } else if (streamUrl != null && !streamUrl.isEmpty()) preparePlayer();
        } catch (Exception ignored) {}
    }

    private void pausePlayer() {
        try { if (player != null && player.isPlaying()) player.pause(); } catch (Exception ignored) {}
        isPlaying = false;
        updatePlaybackState();
        updateNotification();
    }

    private void stopPlayer() {
        try {
            if (player != null) { player.setOnPreparedListener(null); player.stop(); player.release(); }
        } catch (Exception ignored) {}
        player = null;
        isPlaying = false;
        if (playbackWakeLock != null && playbackWakeLock.isHeld()) playbackWakeLock.release();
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
        long pos = getCurrentPositionMs();
        PlaybackState state = new PlaybackState.Builder().setActions(actions)
            .setState(isPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, isPlaying ? 1.0f : 0.0f).build();
        mediaSession.setPlaybackState(state);
        if (playbackWakeLock != null) {
            if (isPlaying && !playbackWakeLock.isHeld()) playbackWakeLock.acquire();
            else if (!isPlaying && playbackWakeLock.isHeld()) playbackWakeLock.release();
        }
    }

    private Notification buildNotification() {
        Intent openIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent contentIntent = openIntent == null ? null : PendingIntent.getActivity(this, 10, openIntent, pendingFlags());
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        builder.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(title).setContentText(artist)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(true).setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_TRANSPORT).setShowWhen(false).setContentIntent(contentIntent);
        if (Build.VERSION.SDK_INT < 26) builder.setPriority(Notification.PRIORITY_MAX);
        builder.addAction(action(android.R.drawable.ic_media_previous, "السابق", "previous"))
            .addAction(action(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, isPlaying ? "إيقاف" : "تشغيل", isPlaying ? "pause" : "play"))
            .addAction(action(android.R.drawable.ic_media_next, "التالي", "next"));
        builder.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        return builder.build();
    }

    private void updateNotification() {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null && mediaSession != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }
    private Notification.Action action(int icon, String label, String command) {
        Intent intent = new Intent(this, YumiMediaSessionService.class);
        intent.setAction("com.yumi.musicplayer.NOTIFY_" + command.toUpperCase());
        PendingIntent pending = PendingIntent.getService(this, command.hashCode(), intent, pendingFlags());
        return new Notification.Action.Builder(icon, label, pending).build();
    }
    private int pendingFlags() { return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0); }
    private void sendAction(String action) {
        Intent intent = new Intent(BROADCAST_ACTION);
        intent.setPackage(getPackageName());
        intent.putExtra("action", action);
        sendBroadcast(intent);
    }
    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, "Yumi Music playback", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("Music playback controls and lock-screen media information");
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            channel.setShowBadge(false);
            channel.setSound(null, null);
            channel.enableVibration(false);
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
                    updateNotification();
                }
            } catch (Exception ignored) {}
        });
    }
    @Override public void onDestroy() {
        stopPlayer();
        if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
        artworkExecutor.shutdownNow();
        instance = null;
        super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}
