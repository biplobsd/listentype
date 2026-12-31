#!/bin/bash
# Signed AAB (Play) + universal APK (sideload). Needs aapt2, dalvik-exchange, javac, jarsigner,
# android.jar API 36 (javac), a resource jar aapt2 can read (RJAR, API 34) and bundletool.jar.
# Use: KS=release.keystore KSPASS=... AJAR=a36.jar BT=bt.jar bash build_release.sh ListenTypeApp
set -e
APP=$1/app; SRC=$APP/src/main; B=$(mktemp -d)
g() { grep -oP "$1"'\s*\K[^\s]+' "$APP/build.gradle" | head -1 | tr -d '"'; }
PKG=$(g namespace); VC=${VERSION_CODE:-$(g versionCode)}; VN=${VERSION_NAME:-$(g versionName)}; MIN=$(g minSdk); TGT=$(g targetSdk)
cp $SRC/AndroidManifest.xml $B/; grep -q 'package=' $B/AndroidManifest.xml || sed -i "0,/<manifest /s//<manifest package=\"$PKG\" /" $B/AndroidManifest.xml
mkdir -p $B/gen $B/classes $B/module/manifest $B/module/dex
aapt2 compile --dir $SRC/res -o $B/res.zip
aapt2 link --proto-format -o $B/proto.apk -I "${RJAR:-$AJAR}" --manifest $B/AndroidManifest.xml -A $SRC/assets --java $B/gen \
  --min-sdk-version $MIN --target-sdk-version $TGT --version-code $VC --version-name $VN $B/res.zip
javac -nowarn -source 8 -target 8 -bootclasspath "$AJAR" -d $B/classes $(find $SRC/java $B/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=$MIN --output=$B/module/dex/classes.dex $B/classes
(cd $B/module && unzip -q ../proto.apk && mv AndroidManifest.xml manifest/ && zip -qr ../base.zip .)
java -jar "$BT" build-bundle --modules=$B/base.zip --output=ListenType.aab --overwrite
jarsigner -keystore "$KS" -storepass "$KSPASS" -sigalg SHA256withRSA -digestalg SHA-256 ListenType.aab upload >/dev/null
java -jar "$BT" validate --bundle=ListenType.aab >/dev/null
java -jar "$BT" build-apks --bundle=ListenType.aab --output=$B/u.apks --mode=universal --aapt2=$(which aapt2) \
  --ks="$KS" --ks-key-alias=upload --ks-pass=pass:"$KSPASS" --key-pass=pass:"$KSPASS"
unzip -p $B/u.apks universal.apk > ListenType.apk
echo "OK $PKG $VN($VC) target $TGT"
