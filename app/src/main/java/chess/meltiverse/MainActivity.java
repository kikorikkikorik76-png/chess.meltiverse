package chess.meltiverse;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF120D24);
        web.getSettings().setJavaScriptEnabled(true);
        web.setWebChromeClient(new WebChromeClient()); // нужен для confirm/prompt
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl("file:///android_asset/index.html");
    }
}
