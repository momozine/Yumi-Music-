package com.yumi.musicplayer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.content.Intent;
import android.media.MediaMetadata;
import android.media.AudioManager;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.Handler;
import android.os.Looper;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;

public class YumiMediaSessionService extends Service {
    public static final String ACTION_START = "com.yumi.musicplayer.START_MEDIA";
    public static final String ACTION_UPDATE = "com.yumi.musicplayer.UPDATE_MEDIA";
    public static final String ACTION_STOP = "com.yumi.musicplayer.STOP_MEDIA";
    private static final String CHANNEL_ID = "yumi_music_playback_v3";
    private static final int NOTIFICATION_ID = 4102;
    private static final String BROADCAST_ACTION = "com.yumi.musicplayer.MEDIA_ACTION";
    private static YumiMediaSessionService instance;

    private MediaSession mediaSession;
    private ExoPlayer player;
    private PowerManager.WakeLock playbackWakeLock;
    private String title = "Yumi Music";
    private String artist = "Yumi Music";
    private String artworkUrl = "";
    private String streamUrl = "";
    private boolean isPlaying = false;
    private long startPosition = 0;
    private long durationMs = 0;
    private Bitmap artworkBitmap;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private int artworkRequestId = 0;
    private final ArrayList<QueueTrack> playbackQueue = new ArrayList<>();
    private int queueIndex = 0;

    private static class QueueTrack {
        final String title, artist, artwork, streamUrl;
        QueueTrack(String title, String artist, String artwork, String streamUrl) {
            this.title = title; this.artist = artist; this.artwork = artwork; this.streamUrl = streamUrl;
        }
    }

    public static long getCurrentPositionMs() {
        try { return instance != null && instance.player != null ? instance.player.getCurrentPosition() : 0L; }
        catch (Exception ignored) { return 0L; }
    }
    public static boolean isNativePlaying() {
        try { return instance != null && instance.player != null && instance.player.isPlaying(); }
        catch (Exception ignored) { return false; }
    }
    public static long getCurrentDurationMs() {
        try { return instance != null && instance.player != null && instance.player.getDuration() != C.TIME_UNSET ? instance.player.getDuration() : 0L; }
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
            @Override public void onSkipToNext() { playQueueStep(1); }
            @Override public void onSkipToPrevious() { playQueueStep(-1); }
            @Override public void onStop() { pausePlayer(); }
        });
        mediaSession.setActive(true);
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) playbackWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "YumiMusic:Playback");
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) return START_NOT_STICKY;
        String action = intent.getAction();
        if (action != null && action.startsWith("com.yumi.musicplayer.NOTIFY_")) {
            String command = action.substring("com.yumi.musicplayer.NOTIFY_".length()).toLowerCase();
            if ("play".equals(command)) startPlayer();
            else if ("pause".equals(command)) pausePlayer();
            else if ("next".equals(command)) playQueueStep(1);
            else if ("previous".equals(command)) playQueueStep(-1);
            return START_NOT_STICKY;
        }
        if ("com.yumi.musicplayer.PLAY".equals(action)) { startPlayer(); return START_NOT_STICKY; }
        if ("com.yumi.musicplayer.PAUSE".equals(action)) { pausePlayer(); return START_NOT_STICKY; }
        if ("com.yumi.musicplayer.SEEK".equals(action)) {
            if (player != null) player.seekTo(Math.max(0L, intent.getLongExtra("positionMs", 0L)));
            updatePlaybackState(); return START_NOT_STICKY;
        }
        if (ACTION_STOP.equals(action)) {
            stopPlayer();
            stopForeground(true);
            if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
            stopSelf(); return START_NOT_STICKY;
        }
        if (ACTION_START.equals(action)) {
            title = intent.getStringExtra("title");
            artist = intent.getStringExtra("artist");
            artworkUrl = intent.getStringExtra("artwork");
            streamUrl = intent.getStringExtra("streamUrl");
            startPosition = (long) (intent.getDoubleExtra("position", 0) * 1000);
            durationMs = (long) (intent.getDoubleExtra("duration", 0) * 1000);
            readQueue(intent.getStringExtra("queue"), intent.getIntExtra("queueIndex", 0));
            isPlaying = true;
            artworkBitmap = null;
            updateMetadata();
            updatePlaybackState();
            startForeground(NOTIFICATION_ID, buildNotification());
            loadArtwork(artworkUrl);
            preparePlayer();
        } else if (ACTION_UPDATE.equals(action)) {
            isPlaying = intent.getBooleanExtra("isPlaying", false);
            updatePlaybackState(); updateNotification();
        }
        return START_STICKY;
    }

    private void preparePlayer() {
        stopPlayer();
        if (streamUrl == null || streamUrl.isEmpty()) { sendAction("error"); return; }
        try {
            player = new ExoPlayer.Builder(this).build();
            AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build();
            player.setAudioAttributes(attrs, true);
            player.setWakeMode(C.WAKE_MODE_LOCAL);
            player.addListener(new Player.Listener() {
                @Override public void onPlaybackStateChanged(int state) {
                    if (state == Player.STATE_READY) {
                        if (startPosition > 0) player.seekTo(startPosition);
                        long actualDuration = player.getDuration();
                        if (actualDuration != C.TIME_UNSET && actualDuration > 0) durationMs = actualDuration;
                        updateMetadata();
                        sendAction("prepared");
                        updatePlaybackState(); updateNotification();
                    } else if (state == Player.STATE_ENDED) {
                        if (playbackQueue.size() > 1) playQueueStep(1);
                        else { isPlaying = false; updatePlaybackState(); updateNotification(); sendAction("ended"); }
                    }
                }
                @Override public void onIsPlayingChanged(boolean playing) {
                    isPlaying = playing; updatePlaybackState(); updateNotification();
                }
                @Override public void onPlayerError(androidx.media3.common.PlaybackException error) {
                    isPlaying = false; updatePlaybackState(); updateNotification(); sendAction("error");
                }
            });
            player.setMediaItem(MediaItem.fromUri(Uri.parse(streamUrl)));
            player.prepare();
            player.play();
        } catch (Exception e) { sendAction("error"); stopPlayer(); }
    }

    private void readQueue(String rawQueue, int selectedIndex) {
        playbackQueue.clear();
        if (rawQueue != null && !rawQueue.trim().isEmpty()) {
            try {
                JSONArray items = new JSONArray(rawQueue);
                for (int i = 0; i < items.length(); i++) {
                    JSONObject item = items.optJSONObject(i);
                    if (item == null) continue;
                    String url = item.optString("streamUrl", "");
                    if (url.isEmpty()) continue;
                    playbackQueue.add(new QueueTrack(item.optString("title", "Yumi Music"), item.optString("artist", "Yumi Music"), item.optString("artwork", ""), url));
                }
            } catch (Exception error) { playbackQueue.clear(); }
        }
        queueIndex = playbackQueue.isEmpty() ? 0 : Math.max(0, Math.min(selectedIndex, playbackQueue.size() - 1));
    }

    private void playQueueStep(int direction) {
        if (playbackQueue.size() < 2) { sendAction(direction > 0 ? "nextUnavailable" : "previousUnavailable"); return; }
        queueIndex = (queueIndex + direction + playbackQueue.size()) % playbackQueue.size();
        QueueTrack item = playbackQueue.get(queueIndex);
        title = item.title; artist = item.artist; artworkUrl = item.artwork; streamUrl = item.streamUrl;
        startPosition = 0; durationMs = 0; artworkBitmap = null; isPlaying = true;
        updateMetadata(); updatePlaybackState(); updateNotification();
        loadArtwork(artworkUrl);
        sendAction("trackChanged");
        preparePlayer();
    }

    private void startPlayer() {
        try {
            if (player != null) player.play();
            else if (streamUrl != null && !streamUrl.isEmpty()) preparePlayer();
        } catch (Exception ignored) {}
    }
    private void pausePlayer() {
        try { if (player != null) player.pause(); } catch (Exception ignored) {}
        isPlaying = false; updatePlaybackState(); updateNotification();
    }
    private void stopPlayer() {
        try { if (player != null) { player.stop(); player.release(); } } catch (Exception ignored) {}
        player = null; isPlaying = false;
        if (playbackWakeLock != null && playbackWakeLock.isHeld()) playbackWakeLock.release();
    }

    private void loadArtwork(String url) {
        final int requestId = ++artworkRequestId;
        if (url == null || url.trim().isEmpty()) return;
        new Thread(() -> {
            Bitmap bitmap = null;
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(7000);
                connection.setInstanceFollowRedirects(true);
                connection.setRequestProperty("User-Agent", "Yumi Music");
                try (InputStream input = connection.getInputStream()) {
                    BitmapFactory.Options options = new BitmapFactory.Options();
                    options.inSampleSize = 2;
                    bitmap = BitmapFactory.decodeStream(input, null, options);
                }
            } catch (Exception error) {
                sendAction("artworkError");
            } finally {
                if (connection != null) connection.disconnect();
            }
            final Bitmap result = bitmap;
            mainHandler.post(() -> {
                if (requestId != artworkRequestId || result == null || mediaSession == null) return;
                artworkBitmap = result;
                updateMetadata();
                updateNotification();
            });
        }, "YumiArtworkLoader").start();
    }

    private void updateMetadata() {
        if (mediaSession == null) return;
        MediaMetadata.Builder metadata = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, title == null ? "Yumi Music" : title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist == null ? "Yumi Music" : artist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, "Yumi Music")
            .putLong(MediaMetadata.METADATA_KEY_DURATION, durationMs);
        if (artworkBitmap != null) metadata.putBitmap(MediaMetadata.METADATA_KEY_ART, artworkBitmap);
        mediaSession.setMetadata(metadata.build());
    }
    private void updatePlaybackState() {
        if (mediaSession == null) return;
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE |
            PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT |
            PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SEEK_TO;
        long pos = getCurrentPositionMs();
        PlaybackState state = new PlaybackState.Builder().setActions(actions)
            .setState(isPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, isPlaying ? 1f : 0f)
            .build();
        mediaSession.setPlaybackState(state);
        if (playbackWakeLock != null) {
            if (isPlaying && !playbackWakeLock.isHeld()) playbackWakeLock.acquire();
            else if (!isPlaying && playbackWakeLock.isHeld()) playbackWakeLock.release();
        }
    }
    private Notification buildNotification() {
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent content = open == null ? null : PendingIntent.getActivity(this, 10, open, pendingFlags());
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(title).setContentText(artist)
            .setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(isPlaying).setOnlyAlertOnce(true)
            .setCategory(Notification.CATEGORY_TRANSPORT).setShowWhen(false).setContentIntent(content);
        if (artworkBitmap != null) b.setLargeIcon(artworkBitmap);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_MAX);
        b.addAction(action(android.R.drawable.ic_media_previous, "السابق", "previous"))
            .addAction(action(isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, isPlaying ? "إيقاف" : "تشغيل", isPlaying ? "pause" : "play"))
            .addAction(action(android.R.drawable.ic_media_next, "التالي", "next"));
        b.setStyle(new Notification.MediaStyle().setMediaSession(mediaSession.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        return b.build();
    }
    private void updateNotification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null && mediaSession != null) nm.notify(NOTIFICATION_ID, buildNotification());
    }
    private Notification.Action action(int icon, String label, String command) {
        Intent i = new Intent(this, YumiMediaSessionService.class);
        i.setAction("com.yumi.musicplayer.NOTIFY_" + command.toUpperCase());
        PendingIntent p = PendingIntent.getService(this, command.hashCode(), i, pendingFlags());
        return new Notification.Action.Builder(icon, label, p).build();
    }
    private int pendingFlags() { return PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0); }
    private void sendAction(String action) {
        Intent i = new Intent(BROADCAST_ACTION);
        i.setPackage(getPackageName());
        i.putExtra("action", action);
        i.putExtra("title", title == null ? "Yumi Music" : title);
        i.putExtra("artist", artist == null ? "Yumi Music" : artist);
        i.putExtra("streamUrl", streamUrl == null ? "" : streamUrl);
        i.putExtra("queueIndex", queueIndex);
        sendBroadcast(i);
    }
    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel c = new NotificationChannel(CHANNEL_ID, "Yumi Music playback", NotificationManager.IMPORTANCE_DEFAULT);
            c.setDescription("Music playback controls and lock-screen media information");
            c.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); c.setShowBadge(false); c.setSound(null, null); c.enableVibration(false);
            NotificationManager nm = getSystemService(NotificationManager.class); if (nm != null) nm.createNotificationChannel(c);
        }
    }
    @Override public void onDestroy() {
        artworkRequestId++;
        stopPlayer();
        if (mediaSession != null) { mediaSession.setActive(false); mediaSession.release(); mediaSession = null; }
        instance = null; super.onDestroy();
    }
    @Override public IBinder onBind(Intent intent) { return null; }
}