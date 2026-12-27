package in.udupidarshana.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeLogin.class);
        super.onCreate(savedInstanceState);
        getBridge().getWebView().setWebChromeClient(new FilmScreen(getBridge()));
        EdgeToEdge.enable(this);
    }
}
