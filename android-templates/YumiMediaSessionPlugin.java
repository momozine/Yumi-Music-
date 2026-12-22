package com.yumi.musicplayer;

import android.Manifest;
import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.OpenableColumns;

import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONException;

@CapacitorPlugin(name = "YumiMediaSession", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class YumiMediaSessionPlugin extends Plugin {
    private BroadcastReceiver mediaReceiver;

    @Override
    public void load() {
        super.load();
        mediaReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context context, Intent intent) {
                JSObject data = new JSObject();
                data.put("action", intent.getStringExtra("action"));
                data.put("title", intent.getStringExtra("title"));
                data.put("artist", intent.getStringExtra("artist"));
                data.put("streamUrl", intent.getStringExtra("streamUrl"));
                data.put("queueIndex", intent.getIntExtra("queueIndex", 0));
                notifyListeners("mediaAction", data);
            }
        };
        IntentFilter filter = new IntentFilter("com.yumi.musicplayer.MEDIA_ACTION");
        if (Build.VERSION.SDK_INT >= 33) {
            getContext().registerReceiver(mediaReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(mediaReceiver, filter);
        }
    }

    @PluginMethod
    public void pickAudioFiles(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("audio/*");
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "audioPickerResult");
    }

    @ActivityCallback
    private void audioPickerResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null) {
            call.resolve();
            return;
        }
        JSArray tracks = new JSArray();
        ClipData clips = data.getClipData();
        try {
            if (clips != null) {
                for (int i = 0; i < clips.getItemCount(); i++) {
                    addPickedUri(tracks, clips.getItemAt(i).getUri());
                }
            } else if (data.getData() != null) {
                addPickedUri(tracks, data.getData());
            }
            JSObject response = new JSObject();
            response.put("tracks", tracks);
            call.resolve(response);
        } catch (Exception e) {
            call.reject("Could not read selected audio files", e);
        }
    }

    private void addPickedUri(JSArray tracks, Uri uri) throws JSONException {
        if (uri == null) return;
        try {
            getContext().getContentResolver().takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception ignored) {}
        String name = uri.getLastPathSegment();
        Cursor cursor = getContext().getContentResolver().query(uri, null, null, null, null);
        if (cursor != null) {
            try {
                if (cursor.moveToFirst()) {
                    int column = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (column >= 0) name = cursor.getString(column);
                }
            } finally {
                cursor.close();
            }
        }
        JSObject item = new JSObject();
        item.put("uri", uri.toString());
        item.put("name", name == null ? "Audio" : name);
        tracks.put(item);
    }

    @PluginMethod
    public void requestNotificationsPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve();
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsPermissionCallback");
    }

    @PermissionCallback
    private void notificationsPermissionCallback(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) call.resolve();
        else call.reject("Notification permission is required to show Yumi on the lock screen.");
    }

    @PluginMethod
    public void startMediaSession(PluginCall call) {
        Intent intent = new Intent(getContext(), YumiMediaSessionService.class);
        intent.setAction(YumiMediaSessionService.ACTION_START);
        intent.putExtra("title", call.getString("title", "Yumi Music"));
        intent.putExtra("artist", call.getString("artist", "Yumi Music"));
        intent.putExtra("artwork", call.getString("artwork", ""));
        intent.putExtra("streamUrl", call.getString("streamUrl", ""));
        intent.putExtra("isPlaying", call.getBoolean("isPlaying", true));
        intent.putExtra("position", call.getDouble("position", 0.0));
        intent.putExtra("duration", call.getDouble("duration", 0.0));
        intent.putExtra("queue", call.getString("queue", "[]"));
        intent.putExtra("queueIndex", call.getDouble("queueIndex", 0.0).intValue());
        startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void controlPlayback(PluginCall call) {
        String command = call.getString("action", "");
        Intent intent = new Intent(getContext(), YumiMediaSessionService.class);
        if ("play".equals(command)) intent.setAction("com.yumi.musicplayer.PLAY");
        else if ("pause".equals(command)) intent.setAction("com.yumi.musicplayer.PAUSE");
        else if ("seek".equals(command)) {
            intent.setAction("com.yumi.musicplayer.SEEK");
            intent.putExtra("positionMs", (long) (call.getDouble("position", 0.0) * 1000));
        } else {
            call.reject("Unsupported playback command");
            return;
        }
        startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void getPlaybackInfo(PluginCall call) {
        JSObject result = new JSObject();
        result.put("position", YumiMediaSessionService.getCurrentPositionMs() / 1000.0);
        result.put("isPlaying", YumiMediaSessionService.isNativePlaying());
        result.put("duration", YumiMediaSessionService.getCurrentDurationMs() / 1000.0);
        call.resolve(result);
    }

    @PluginMethod
    public void updatePlaybackState(PluginCall call) {
        Intent intent = new Intent(getContext(), YumiMediaSessionService.class);
        intent.setAction(YumiMediaSessionService.ACTION_UPDATE);
        intent.putExtra("isPlaying", call.getBoolean("isPlaying", false));
        intent.putExtra("position", call.getDouble("position", 0.0));
        intent.putExtra("duration", call.getDouble("duration", 0.0));
        startService(intent);
        call.resolve();
    }

    @PluginMethod
    public void stopMediaSession(PluginCall call) {
        getContext().stopService(new Intent(getContext(), YumiMediaSessionService.class));
        call.resolve();
    }

    private void startService(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) getContext().startForegroundService(intent);
        else getContext().startService(intent);
    }

    @Override
    protected void handleOnDestroy() {
        if (mediaReceiver != null) {
            try { getContext().unregisterReceiver(mediaReceiver); } catch (Exception ignored) {}
            mediaReceiver = null;
        }
        super.handleOnDestroy();
    }
}
