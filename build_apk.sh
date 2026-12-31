#!/usr/bin/env bash
# Build a simple Android app (Java + res + assets) into a signed APK WITHOUT Gradle.
# Needed because the Claude sandbox blocks services.gradle.org / Google Maven / dl.google.com.
#
# Usage:  bash build_apk.sh <project_dir> [out.apk]
#   <project_dir> = the folder that contains app/ (e.g. WordTestApp)
#   KEYSTORE=/path/to/debug.keystore  -> reuse your old key so new APKs install over old ones
set -euo pipefail
PROJ=$(realpath "${1:?usage: build_apk.sh <project_dir> [out.apk]}")
OUT=$(realpath -m "${2:-WordTest.apk}")
APP=$PROJ/app; SRC=$APP/src/main
KS=$(realpath -m "${KEYSTORE:-$PWD/debug.keystore}")
B=$(mktemp -d)

# 1) tools from Ubuntu apt (archive.ubuntu.com is allowed in the sandbox)
if ! command -v aapt >/dev/null || ! command -v apksigner >/dev/null || ! command -v javac >/dev/null \
   || ! command -v dalvik-exchange >/dev/null || [ ! -f /usr/lib/android-sdk/platforms/android-23/android.jar ]; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -qq || true          # a blocked 3rd-party repo may print errors; ignore
  apt-get install -y -qq --no-install-recommends aapt apksigner zipalign dalvik-exchange \
      libandroid-23-java openjdk-21-jdk-headless
fi
AJAR=/usr/lib/android-sdk/platforms/android-23/android.jar   # API 23 stubs (see notes)

# 2) read settings from app/build.gradle
g() { grep -oP "$1"'\s*\K[^\s]+' "$APP/build.gradle" | head -1 | tr -d '"'; }
PKG=$(g 'namespace'); VC=$(g 'versionCode'); VN=$(g 'versionName')
MIN=$(g 'minSdk'); TGT=$(g 'targetSdk')
echo "package=$PKG versionCode=$VC versionName=$VN minSdk=$MIN targetSdk=$TGT"

# 3) manifest needs a package= attribute for aapt (Gradle normally injects it)
cp "$SRC/AndroidManifest.xml" "$B/AndroidManifest.xml"
grep -q 'package=' "$B/AndroidManifest.xml" || \
  sed -i "0,/<manifest /s//<manifest package=\"$PKG\" /" "$B/AndroidManifest.xml"

# 4) resources + assets -> base.apk, and R.java
mkdir -p "$B/gen" "$B/classes"
RES=(); [ -d "$SRC/res" ] && RES=(-S "$SRC/res")
AST=(); [ -d "$SRC/assets" ] && AST=(-A "$SRC/assets")
aapt package -f -m -J "$B/gen" -M "$B/AndroidManifest.xml" "${RES[@]}" "${AST[@]}" -I "$AJAR" \
  --min-sdk-version "$MIN" --target-sdk-version "$TGT" --version-code "$VC" --version-name "$VN" -F "$B/base.apk"

# 5) javac -> dex (dx can't read Java 9+ bytecode, so -source/-target 8; no lambdas)
javac -nowarn -source 8 -target 8 -bootclasspath "$AJAR" -d "$B/classes" \
  $(find "$SRC/java" "$B/gen" -name '*.java') 2>&1 | grep -v -i 'warning' || true
dalvik-exchange --dex --min-sdk-version="$MIN" --output="$B/classes.dex" "$B/classes"

# 6) add dex, align, sign
cp "$B/base.apk" "$B/unsigned.apk"; zip -j -q "$B/unsigned.apk" "$B/classes.dex"
zipalign -f -p 4 "$B/unsigned.apk" "$B/aligned.apk"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
  echo "created NEW keystore $KS (keep it! new key => must uninstall old app first)"
fi
rm -f "$OUT" "$OUT.idsig"
apksigner sign --ks "$KS" --ks-pass pass:android --key-pass pass:android --ks-key-alias androiddebugkey --out "$OUT" "$B/aligned.apk"
rm -f "$OUT.idsig"
apksigner verify "$OUT" && echo "OK -> $OUT ($(du -h "$OUT" | cut -f1))"
