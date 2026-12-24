package com.slokamplayer.app;

import android.os.Bundle;
import android.webkit.WebSettings;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(KeepScreenPlugin.class);   // the app's own: no screen saver while playing (TV)
        registerPlugin(TvKeyboardPlugin.class);   // and the on-screen keyboard for the Library's search (TV)
        super.onCreate(savedInstanceState);
        // The Google TV build lays its page out at 1920 x 1080 CSS pixels whatever the TV's density
        // (<meta name="viewport" content="width=1920">, as on the Samsung TV), scaled to fit the screen.
        if (getResources().getBoolean(R.bool.slokam_tv) && bridge != null && bridge.getWebView() != null) {
            WebSettings settings = bridge.getWebView().getSettings();
            settings.setUseWideViewPort(true);
            settings.setLoadWithOverviewMode(true);
            // the remote's D-pad and OK go to the page (tv/tv.js moves the focus within it)
            bridge.getWebView().setFocusable(true);
            bridge.getWebView().requestFocus();
        }
    }
}
