package com.gymbro.powerbuilding;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Every screen is laid out to fit without scrolling, and the WebView would scale its text with
        // Android's font size setting, clipping it. Keep the text at 100%, as WKWebView does on iOS.
        getBridge().getWebView().getSettings().setTextZoom(100);
    }
}
