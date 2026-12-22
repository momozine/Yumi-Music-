package com.yumi.musicplayer;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(YumiMediaSessionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
