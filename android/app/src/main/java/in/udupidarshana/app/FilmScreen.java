package in.udupidarshana.app;

import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;

// Lets a film fill the whole phone when its full-screen button is tapped. The back button closes it.
public class FilmScreen extends BridgeWebChromeClient {

    private final AppCompatActivity activity;
    private FrameLayout frame;
    private CustomViewCallback done;
    private OnBackPressedCallback back;

    public FilmScreen(Bridge bridge) {
        super(bridge);
        activity = bridge.getActivity();
    }

    @Override
    public void onShowCustomView(View view, CustomViewCallback callback) {
        if (frame != null) {
            callback.onCustomViewHidden();
            return;
        }
        done = callback;
        frame = new FrameLayout(activity);
        frame.setBackgroundColor(Color.BLACK);
        frame.addView(view, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ((ViewGroup) activity.getWindow().getDecorView()).addView(frame, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(activity.getWindow(), frame);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
        back = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                onHideCustomView();
            }
        };
        activity.getOnBackPressedDispatcher().addCallback(activity, back);
    }

    @Override
    public void onHideCustomView() {
        if (frame == null) return;
        back.remove();
        WindowCompat.getInsetsController(activity.getWindow(), frame).show(WindowInsetsCompat.Type.systemBars());
        frame.removeAllViews();
        ((ViewGroup) activity.getWindow().getDecorView()).removeView(frame);
        frame = null;
        activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        CustomViewCallback end = done;
        done = null;
        end.onCustomViewHidden();
    }
}
