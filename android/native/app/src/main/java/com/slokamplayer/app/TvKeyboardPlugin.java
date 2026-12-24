package com.slokamplayer.app;

import android.content.Context;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Shows or hides the on-screen keyboard for the page's focused text box: on Google TV the remote's OK
 * on the Library's search box asks for it (tv/tv.js, through android/android.js), since a key press the
 * page handles itself doesn't bring the keyboard up on its own.
 */
@CapacitorPlugin(name = "TvKeyboard")
public class TvKeyboardPlugin extends Plugin {

    @PluginMethod
    public void show(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            View web = getBridge().getWebView();
            InputMethodManager imm = (InputMethodManager) getContext().getSystemService(Context.INPUT_METHOD_SERVICE);
            if (web != null && imm != null) { web.requestFocus(); imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT); }
            call.resolve();
        });
    }

    @PluginMethod
    public void hide(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            View web = getBridge().getWebView();
            InputMethodManager imm = (InputMethodManager) getContext().getSystemService(Context.INPUT_METHOD_SERVICE);
            if (web != null && imm != null) imm.hideSoftInputFromWindow(web.getWindowToken(), 0);
            call.resolve();
        });
    }
}
