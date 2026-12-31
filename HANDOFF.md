# Listen & Type: project handoff

You are continuing my Android app. Read this, unzip the source, then do the task at the bottom. Don't ask me to explain what is written here.

## Files I attach
- `ListenTypeApp-source.zip` (always the latest)
- `signing-KEEP-PRIVATE.zip` (release.keystore + keystore.properties, only for release builds)

## App
- Java WebView app, **no Gradle** (sandbox blocks Gradle and Google Maven)
- Package `me.biplobsd.listentype`, name "Listen & Type", minSdk 24, targetSdk 36
- Last version built: 1.0 (code 1). Every new Play upload needs a higher versionCode in `app/build.gradle`
- Developer: Biplob Sutradhar / SpeedOut Lab, biplobsd11@gmail.com
- Privacy policy: https://biplobsd.me/privacy

## Code rules
- Java 8 only: no lambdas, no AndroidX, no Kotlin
- No `android:roundIcon`; no INTERNET permission

## Layout (`app/src/main/`)
- `java/me/biplobsd/listentype/MainActivity.java`: WebView, native TTS, file pick/save, share, theme bars, insets (edge-to-edge)
- `assets/index.html`: original web app with small patches. Prefer not to edit it
- `assets/android-bridge.js`: `speechSynthesis` polyfill (WebView has none), theme, first-run content
- `assets/ui.js` + `ui.css`: all my UI changes (theme button, icon buttons, wrapping answer box, timer pause, 7-day graph, paged sentence list, About). Put new UI here
- Guided tour is at the end of `ui.js`/`ui.css` (shown once, key `lt-tour-v1`)
- Guide voice: `assets/voice/g0-g5.mp3`, made by `tools/make_voice.py` (Kokoro). Re-run it when guide text changes
- `assets/content.json`: bundled content pack (only loaded on first run)

## UI decisions to keep
- Mobile first, good on large screens, little text, animated icons
- Transparent status bar; themes System/Light/Dark
- Play, Stop, Submit, "?" compact on one row
- Current and unheard sentences stay masked in the list

## Build setup (fresh sandbox)
```bash
cd /home/claude
unzip -q /mnt/user-data/uploads/ListenTypeApp-source*.zip
unzip -q /mnt/user-data/uploads/signing*.zip
apt-get update -qq && apt-get install -y -qq --no-install-recommends aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless
curl -sfL -o bt.jar https://github.com/google/bundletool/releases/download/1.17.2/bundletool-all-1.17.2.jar
curl -sfL -o a36.jar https://raw.githubusercontent.com/Sable/android-platforms/master/android-36/android.jar
curl -sfL -o a34.jar https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar
```
`aapt2` must be on PATH (it was with these packages). aapt2 2.19 can't read the API 36 jar, so API 36 is used for javac and API 34 for resources.

## Release build (AAB + APK)
```bash
PASS=$(grep storePassword signing/keystore.properties | cut -d= -f2)
KS=signing/release.keystore KSPASS=$PASS AJAR=a36.jar RJAR=a34.jar BT=bt.jar bash ListenTypeApp/build_release.sh ListenTypeApp
```
Output: `ListenType.aab` (Play), `ListenType.apk` (phone test). Key alias: `upload`.

Never create a new keystore, print the password, or put the keystore in the source zip. If the key is missing, stop and ask me.
(`build_apk.sh` is the old debug-only script. Don't use it for release.)

## Test
- No device or emulator here. Test the page with Playwright and a mocked `window.AndroidApp`
- `ListenTypeApp/tools/shots.py` has the mock and regenerates store screenshots (first `mkdir -p store/screenshots`)
- Say clearly what was not tested on a real phone

## Deliver
Copy to `/mnt/user-data/outputs`: the AAB, the APK and an updated source zip (include this file). Keep the reply short.

## Open items
- Privacy page looked empty to the fetcher; policy text must be added there
- Check on phone: TTS, keyboard, navigation bar, back gesture, backup/restore
- Repo: github.com/biplobsd/listentype. CI is `.github/workflows/build.yml`; the app now sits at the repo root (`bash build_release.sh .`)
- Rate/Share links work only after publishing

## Task
<write what you want here>
