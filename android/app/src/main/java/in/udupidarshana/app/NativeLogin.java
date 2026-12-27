package in.udupidarshana.app;

import android.os.CancellationSignal;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

// Shows the phone's own Google account box over the app. No browser opens.
@CapacitorPlugin(name = "NativeLogin")
public class NativeLogin extends Plugin {

    @PluginMethod
    public void google(final PluginCall call) {
        final String client = call.getString("client", "");
        if (client == null || client.isEmpty()) {
            call.reject("No client", "setup");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(client).build();
                GetCredentialRequest request = new GetCredentialRequest.Builder().addCredentialOption(option).build();
                CredentialManager.create(getContext()).getCredentialAsync(
                    getActivity(),
                    request,
                    new CancellationSignal(),
                    ContextCompat.getMainExecutor(getContext()),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            finish(call, response.getCredential());
                        }

                        @Override
                        public void onError(GetCredentialException e) {
                            String why = String.valueOf(e.getMessage());
                            // Google reports some faults of its own as "cancelled", with a number in square brackets.
                            boolean closed = e instanceof GetCredentialCancellationException && !why.contains("[");
                            call.reject(why, closed ? "closed" : "setup");
                        }
                    }
                );
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()), "setup");
            }
        });
    }

    private void finish(PluginCall call, Credential credential) {
        try {
            JSObject answer = new JSObject();
            answer.put("ticket", GoogleIdTokenCredential.createFrom(credential.getData()).getIdToken());
            call.resolve(answer);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()), "setup");
        }
    }
}
