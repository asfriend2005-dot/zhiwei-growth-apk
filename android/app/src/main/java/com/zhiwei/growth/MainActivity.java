package com.zhiwei.growth;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;
import java.util.Locale;
import java.util.UUID;

public class MainActivity extends BridgeActivity {
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        tts = new TextToSpeech(getApplicationContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
            }
        });

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new NativeTTSBridge(), "ZhiWeiNativeTTS");
        }
    }

    @Override
    public void onDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    public class NativeTTSBridge {
        @JavascriptInterface
        public boolean isReady() {
            return ttsReady && tts != null;
        }

        @JavascriptInterface
        public boolean speak(String text, String langTag, float rate) {
            if (!ttsReady || tts == null || text == null || text.trim().isEmpty()) {
                return false;
            }
            try {
                Locale loc = (langTag != null && langTag.toLowerCase().startsWith("en"))
                        ? Locale.US
                        : Locale.SIMPLIFIED_CHINESE;
                int langRes = tts.setLanguage(loc);
                if (langRes == TextToSpeech.LANG_MISSING_DATA || langRes == TextToSpeech.LANG_NOT_SUPPORTED) {
                    // Fallback to system default locale if specific pack reports missing
                    tts.setLanguage(Locale.getDefault());
                }
                tts.setSpeechRate(rate > 0 ? rate : 0.9f);
                String uid = UUID.randomUUID().toString();
                int code = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, uid);
                return code == TextToSpeech.SUCCESS;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) {
                tts.stop();
            }
        }
    }
}
