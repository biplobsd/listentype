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

## Local release build (CachyOS / this machine)
Signing files live inside the repo, gitignored via `signing*` in `.gitignore`:
- `signing/release.keystore` — PKCS12 key, alias `upload`
- `signing/keystore.properties` — `storePassword` / `keyPassword`

Verify they are ignored with `git check-ignore -v signing/release.keystore`. Never commit them or print the password.
Backup of the signing bundle: `~/Downloads/signing-KEEP-PRIVATE.zip`.
Upload certificate SHA-256: `C6:3E:56:20:3D:94:89:3D:87:83:25:46:5D:25:30:DE:BC:4F:0E:FC:E0:DF:DB:5F:84:34:CD:3B:67:FD:B6:89`.

Local tools already set up:
- JDK 17 (`java`, `javac`, `keytool`, `jarsigner`)
- Android SDK at `~/Android/Sdk` — build-tools `36.0.0` (`aapt2`, `d8`, `apksigner`), platforms `android-36` (javac) and `android-34` (aapt2 resources)
- bundletool 1.17.2 at `~/Android/bt.jar`
- `dalvik-exchange` shim at `~/Android/lt-bin/dalvik-exchange` (wraps SDK `d8`; CachyOS has no `dalvik-exchange` package)

Build (run from repo root):
```bash
cd ~/Projects/listentype
PASS=$(grep '^storePassword=' signing/keystore.properties | cut -d= -f2-)
export PATH="$HOME/Android/Sdk/build-tools/36.0.0:$HOME/Android/lt-bin:$PATH"
AJAR="$HOME/Android/Sdk/platforms/android-36/android.jar" \
RJAR="$HOME/Android/Sdk/platforms/android-34/android.jar" \
BT="$HOME/Android/bt.jar" \
KS="signing/release.keystore" KSPASS="$PASS" \
bash build_release.sh .
```
Outputs in repo root (both gitignored): `ListenType.aab` (Play) and `ListenType.apk` (phone test).
Bump `versionCode`/`versionName` in `app/build.gradle` before every Play upload.
Verify signature: `apksigner verify --print-certs ListenType.apk`.

Fresh-machine setup if tools are missing:
```bash
mkdir -p ~/Android/lt-bin
curl -fsSL -o ~/Android/bt.jar https://github.com/google/bundletool/releases/download/1.17.2/bundletool-all-1.17.2.jar
cat > ~/Android/lt-bin/dalvik-exchange <<'EOF'
#!/usr/bin/env bash
set -euo pipefail
out=""; min=24; inputs=()
while [ $# -gt 0 ]; do
  case "$1" in
    --dex) shift ;;
    --min-sdk-version=*) min="${1#*=}"; shift ;;
    --output=*) out="${1#*=}"; shift ;;
    --output) out="$2"; shift 2 ;;
    --min-sdk-version) min="$2"; shift 2 ;;
    *) inputs+=("$1"); shift ;;
  esac
done
outdir=$(dirname "$out"); base=$(basename "$out")
mapfile -t classes < <(find "${inputs[@]}" -name '*.class' -type f)
args=(--min-api "$min" --output "$outdir")
[ -n "${AJAR:-}" ] && args+=(--lib "$AJAR")
d8 "${args[@]}" "${classes[@]}"
if [ "$base" != "classes.dex" ] && [ -f "$outdir/classes.dex" ]; then
  mv "$outdir/classes.dex" "$out"
fi
EOF
chmod +x ~/Android/lt-bin/dalvik-exchange
```

CI also builds signed artifacts on push/workflow_dispatch via GitHub Actions secrets `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` (same upload key).

## GitHub Pages & releases (added CI/CD)
- Live web app: https://biplobsd.me/listentype/ (GitHub Pages; `biplobsd.github.io` redirects there).
- Google Play: https://play.google.com/store/apps/details?id=me.biplobsd.listentype
- `app/src/main/assets/` is the single source of truth for Android and web. `bash build_web.sh _site` stages the static site (strips `android-bridge.js`, injects `<meta name="lt-version">`, copies `voice/`, writes `.nojekyll`, and renders `store/privacy-policy.md` to `_site/privacy.html`). `_site/` is gitignored.
- Workflows: `.github/workflows/pages.yml` deploys Pages on every push to `main`; `.github/workflows/build.yml` builds/tests APK+AAB and runs `tools/test_web.py` on pushes/PRs; `.github/workflows/release.yml` runs only for `v*` tags (or manual dispatch).
- Pages must be enabled in **Settings → Pages → Source: GitHub Actions**. A private repo needs GitHub Pro/Team/Enterprise (or make the repo public).
- Release tags: use `v<versionName>+<versionCode>` (e.g. `v1.0.1+2`) to override `VERSION_NAME`/`VERSION_CODE` in `build_release.sh`. If `+N` is omitted, `versionCode` comes from `app/build.gradle` and the tag's version must match its `versionName`.
- `release.yml` creates the GitHub Release with the APK and AAB, then uploads the `.aab` to Play (`track: production` by default; `workflow_dispatch` can choose `internal`). It needs the `SERVICE_ACCOUNT_JSON` repo secret (service account with Play Console Release Manager access) in addition to the keystore secrets.
- Play API cannot create an app or upload the first `.aab`, and `status: completed` needs the app initialized. If `me.biplobsd.listentype` is not initialized yet, upload versionCode 1 manually once and complete Data Safety, Content Rating, Store Listing and the non-empty privacy policy URL (https://biplobsd.me/privacy).
- Web smoke test locally: `bash build_web.sh _site && python3 tools/test_web.py _site` (Playwright + Chromium).

## Test
- No device or emulator here. Test the page with Playwright and a mocked `window.AndroidApp`
- `ListenTypeApp/tools/shots.py` has the mock and regenerates store screenshots (first `mkdir -p store/screenshots`)
- Say clearly what was not tested on a real phone

## Deliver
Copy to `/mnt/user-data/outputs`: the AAB, the APK and an updated source zip (include this file). Keep the reply short.

## Open items
- Privacy page looked empty to the fetcher; policy text must be added there
- Check on phone: TTS, keyboard, navigation bar, back gesture, backup/restore
- Repo: github.com/biplobsd/listentype. CI workflows are `.github/workflows/build.yml` (verify), `pages.yml` (GitHub Pages), and `release.yml` (tags/Play); the app now sits at the repo root (`bash build_release.sh .`)

## Task
<write what you want here>
