# Listen & Type

Offline Android app for listening and spelling practice. Java WebView, package `me.biplobsd.listentype`.

## Build
GitHub Actions builds the APK and AAB on every push to `main` (see **Actions → Build → Artifacts**).

Signing needs two repository secrets: `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` (key alias `upload`). Without them the build uses a temporary test key.

## Release
1. Raise `versionCode` and `versionName` in `app/build.gradle`.
2. `git tag v1.0 && git push origin v1.0`
3. Upload the `.aab` from the GitHub release to Play Console.

Developer notes are in [HANDOFF.md](HANDOFF.md). Never commit the keystore.
