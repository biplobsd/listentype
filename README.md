# Listen & Type

<a href="https://play.google.com/store/apps/details?id=me.biplobsd.listentype"><img alt="Get it on Google Play" src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" height="64"></a>
[![Live Web App](https://img.shields.io/badge/Live_Web_App-Listen_%26_Type-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://biplobsd.me/listentype/)

Offline Android app for listening and spelling practice. Java WebView, package `me.biplobsd.listentype`.

- **Google Play:** <https://play.google.com/store/apps/details?id=me.biplobsd.listentype>
- **Live web app:** <https://biplobsd.me/listentype/>

The same shared HTML/JS/CSS app in `app/src/main/assets/` also powers the live web app.

## Web (GitHub Pages)
- Every push to `main` deploys the site via `.github/workflows/pages.yml`.
- `app/src/main/assets/` is the single source of truth; `build_web.sh` stages `_site/` for web hosting (strips the Android bridge, injects the version meta tag, and renders `privacy.html` from `store/privacy-policy.md`).
- Local preview and smoke test:
  ```bash
  bash build_web.sh _site
  python3 -m http.server -d _site 8000
  python3 tools/test_web.py _site   # needs Playwright Chromium
  ```
- Pages requires repository visibility that allows GitHub Pages (public, or GitHub Pro/Team/Enterprise). Enable **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Android build
GitHub Actions builds the APK and AAB on every push to `main` and pull request (see **Actions → Build → Artifacts**). The same workflow runs the Playwright web smoke tests.

Signing needs two repository secrets: `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` (key alias `upload`). On pull requests without them the build uses a temporary test key. `build_release.sh` also accepts `VERSION_NAME` and `VERSION_CODE` environment overrides.

## Release
Releases are created only by pushing a `v*` tag (`.github/workflows/release.yml`):
1. Bump `versionCode` and `versionName` in `app/build.gradle` if needed, then either:
   - push a tag with the build number, e.g. `git tag v1.0.1+2 && git push origin v1.0.1+2`, or
   - push `git tag v1.0.1 && git push origin v1.0.1` (uses `versionCode` from `app/build.gradle`; fails if `versionName` does not match).
2. The workflow builds the signed APK and AAB, verifies the APK signature, creates the GitHub Release with both assets, and uploads the `.aab` to Google Play (`me.biplobsd.listentype`, `production` track by default; `workflow_dispatch` can select `internal`).
3. Add the **`SERVICE_ACCOUNT_JSON`** repository secret from a Google Cloud service account with **Release Manager** access in Play Console.

> **First Play upload is manual:** Google Play's API cannot create a new app or upload the very first `.aab`. If `me.biplobsd.listentype` is not yet initialized, upload `versionCode 1` once through Play Console and complete Data Safety, Content Rating, Store Listing, and the privacy policy URL (`https://biplobsd.me/privacy`) before automated tag releases can publish updates.

Developer notes are in [HANDOFF.md](HANDOFF.md). Never commit the keystore.
