package com.yumi.musicplayer;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Audio continuity is handled by Android's foreground media service.
    // Do not manually resume WebView from onPause; Android owns its lifecycle.
}
