# Mobile builds and store-readiness checklist

SIE Prep is a Capacitor 8 app targeting Android and iOS. The shared React app remains usable on the web. The web preview does not process purchases or activate Plus; native Plus access comes only from the configured RevenueCat entitlement backed by Apple App Store or Google Play billing.

> A successful CI build is not a store submission and cannot guarantee review or acceptance. Store accounts, signing, product configuration, public legal/support URLs, privacy disclosures, device testing, and the stores' review decisions remain separate release requirements.

## Build locally

- Install Node.js 22 and run `npm ci`.
- `npm run mobile:android` builds the web bundle and syncs the Android project. Build an AAB with `cd android && ./gradlew bundleRelease` (or `./gradlew bundleDebug` for a debug APK). Android Studio and a compatible Android SDK are needed for a local native build.
- On macOS with Xcode installed, `npm run mobile:ios` builds and syncs the iOS project. Open `ios/App/App.xcodeproj`, select the shared **App** scheme, set the development team and signing settings, then build/archive for a connected device or App Store Connect.
- `npm run mobile:sync` builds the web app and syncs both native projects.
- `npm run assets:generate` regenerates the platform icons and splash assets from `assets/logo.svg`.

## GitHub Actions artifacts

`.github/workflows/mobile-build.yml` runs web lint/build checks, builds an Android release AAB, and makes an unsigned generic iOS `.xcarchive` on pull requests, matching pushes, or manual dispatch. Download the artifacts from the completed Actions run:

- `sie-prep-android-aab-<commit>` — signed only when all Android signing secrets are configured; otherwise unsigned and intended for CI/testing, not direct Play upload.
- `sie-prep-ios-unsigned-xcarchive-<commit>` — compiled but not signed or exported as an `.ipa`; it must be opened/re-archived with valid Apple signing/provisioning settings before distribution.

`.github/workflows/ios-appstore.yml` is the separate, manual workflow that signs the iOS app and uploads it to App Store Connect; see [App Store Connect upload (iOS)](#app-store-connect-upload-ios).

### Optional Android release signing

Create and securely back up an upload key, enable Play App Signing in Play Console, and add these **GitHub Actions secrets**. Never commit the key or passwords.

- `ANDROID_KEYSTORE_BASE64` — base64-encoded Java keystore (`base64 -w 0 upload-key.jks` on GNU/Linux; use an equivalent no-line-break command on macOS).
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The Gradle release configuration signs the AAB only when all four values are present. The workflow deliberately fails on a partial signing configuration. An AAB still needs to meet Play Console's target API, package, listing, testing, and policy requirements before release.

### App identifiers and versions

- Android application ID / iOS bundle ID: `com.burakkyl.sieprep`.
- Current app version: `1.0.0`; Android `versionCode` is in `android/app/build.gradle`. Increment the Android code for every Play upload; update the app version and both platform projects deliberately for a release.
- The iOS build number (`CURRENT_PROJECT_VERSION`, currently `1`) must be new for every App Store Connect upload. The upload workflow picks the next one automatically unless `build_number` is set.
- The included iOS scheme is shared so Xcode and CI use the same target.

### App Store Connect upload (iOS)

`.github/workflows/ios-appstore.yml` signs the iOS app and uploads it to App Store Connect (TestFlight). It runs only when started manually from the **Actions** tab, because an upload uses up a build number and cannot be undone. A successful upload puts a build in TestFlight; it does not submit the app for review.

#### One-time Apple setup

1. Enrol in the Apple Developer Program and note the 10-character **Team ID** (Membership page in the Developer portal).
2. Create the app record in App Store Connect with bundle ID `com.burakkyl.sieprep`. The bundle ID cannot be changed after the first upload. Accept the latest agreements under **Business**; in-app purchases need the Paid Applications agreement plus tax and banking details.
3. Create an App Store Connect API key under **Users and Access → Integrations → App Store Connect API**. Download the `AuthKey_<KEYID>.p8` file (it can only be downloaded once) and note the **Key ID** and **Issuer ID**.
4. Add the values below under **Settings → Secrets and variables → Actions**. Never commit the `.p8`, the certificate or the provisioning profile.

| Name | Kind | Purpose |
| --- | --- | --- |
| `APPLE_API_KEY_ID` | secret | App Store Connect API key ID. |
| `APPLE_API_ISSUER_ID` | secret | App Store Connect API issuer ID. |
| `APPLE_API_KEY_BASE64` | secret | base64 of `AuthKey_<KEYID>.p8` (`base64 -i AuthKey_<KEYID>.p8` on macOS, `base64 -w 0 AuthKey_<KEYID>.p8` on Linux). The raw `.p8` text is also accepted. |
| `APPLE_DEVELOPMENT_TEAM` | variable | Apple Team ID. Required for automatic signing. |
| `APPLE_CERTIFICATE_BASE64` | secret, optional | base64 of the Apple Distribution certificate exported as `.p12`. |
| `APPLE_CERTIFICATE_PASSWORD` | secret, optional | Password of the `.p12`. Set one when exporting the certificate; the secret cannot be empty. |
| `APPLE_PROVISIONING_PROFILE_BASE64` | secret, optional | base64 of the App Store `.mobileprovision` for `com.burakkyl.sieprep`. |
| `REVENUECAT_IOS_API_KEY` | secret | RevenueCat public iOS SDK key. Without it the build has no working App Store in-app purchases. |

#### Signing modes

- **Manual signing (recommended).** Set the three optional signing secrets. The workflow imports the distribution certificate into a temporary keychain, installs the App Store provisioning profile and signs with them. The API key only needs the **App Manager** role. Use an App Store profile for the exact bundle ID; a wildcard profile is rejected.
- **Automatic signing.** Leave the three optional secrets unset and set `APPLE_DEVELOPMENT_TEAM`. Xcode signs with Apple-managed distribution certificates and profiles through the API key, which must have the **Admin** role. The App ID must already exist in the Developer portal; creating the app record in App Store Connect registers it. Apple allows only a limited number of distribution certificates per team, so use manual signing if the team is already at the limit.

#### Running the workflow

Merge the workflow into the default branch first, then use **Actions → iOS App Store upload → Run workflow**. Inputs:

- `marketing_version` — `CFBundleShortVersionString`. Empty uses the Xcode project value (`1.0.0`).
- `build_number` — `CFBundleVersion`. Empty uses one above the highest build already in App Store Connect, so every run uploads a new build number. With `skip_upload` it falls back to the project value.
- `xcode_version` — for example `26.6`. Empty uses the runner default. Apple only accepts uploads built with Xcode 26 or later (since 28 April 2026); the workflow fails early on an older Xcode.
- `skip_upload` — signs and exports the `.ipa` without uploading it. Use it to check the signing setup.

The run archives the app, exports a signed `.ipa`, uploads it with `xcodebuild` and waits for App Store Connect to finish processing. The `.ipa` and dSYMs are kept as run artifacts for 14 days. The upload sets `manageAppVersionAndBuildNumber = false`, so Xcode uploads exactly the build number in the log; if another upload took that number first, the upload fails instead of being silently renumbered.

#### Apple requirements handled in the app bundle

- `UIRequiredDeviceCapabilities` is `arm64`. App Store Connect rejects 64-bit-only bundles that still declare `armv7`, which is what the Capacitor template ships.
- `ITSAppUsesNonExemptEncryption` is `false`, so uploads are not held for export-compliance questions. The app uses only standard HTTPS/TLS. Change it if the app ever adds non-exempt encryption.
- `PrivacyInfo.xcprivacy` declares that the app itself does no tracking, collects no data and uses no required-reason APIs. Capacitor and RevenueCat ship their own manifests. This manifest does not replace the App Store privacy questionnaire, which must still describe what the SDKs collect (for example purchase history through RevenueCat).

#### What the upload does not do

These stay in App Store Connect:

- TestFlight groups, internal/external testers and beta review.
- The App Store version: description, keywords, screenshots (iPhone and iPad, because the app is universal), age rating, support and marketing URLs, and the Privacy Policy URL. Publish `public/privacy.html`, `public/terms.html` and `public/support.html` on a stable HTTPS site first.
- App privacy details and the EU trader status, where applicable.
- In-app purchase products (weekly, monthly, lifetime) and the subscription group, attached to the version before review.
- App Review information and the final **Submit for Review**.

## Configure real in-app purchases

Complete the store product setup before enabling native plans. Empty API keys or missing offerings leave the native purchase buttons unavailable; no local preview state grants Plus access.

1. Create the app in App Store Connect and Google Play Console using bundle/application ID `com.burakkyl.sieprep`; add its in-app products in each store.
2. Configure the intended plan structure in the stores (for the U.S. storefront, the intended starting prices are `$7` weekly, `$19` monthly, and `$100` one-time/lifetime; configure localized prices and tax handling in the stores). Weekly/monthly are auto-renewable subscriptions; lifetime is a one-time non-consumable purchase. The web preview shows reference USD prices only and has no checkout; the store catalog supplies the actual purchase price.
3. Connect each store to RevenueCat. Add the matching iOS and Android products, create the `sie_plus` entitlement (or set a different entitlement ID), attach the products to it, and create a **current offering** containing the weekly, monthly, and lifetime packages. Use RevenueCat package types `WEEKLY`, `MONTHLY`, and `LIFETIME`; package/product ID overrides are available if custom identifiers are required.
4. Add the RevenueCat **public app SDK keys** to GitHub Actions secrets `REVENUECAT_IOS_API_KEY` and `REVENUECAT_ANDROID_API_KEY`. These keys are embedded in the mobile client and are not server secrets. Never put a RevenueCat secret/server API key in a `VITE_` variable. Optional GitHub Actions variables are `REVENUECAT_ENTITLEMENT_ID`, `REVENUECAT_WEEKLY_PACKAGE_ID`, `REVENUECAT_MONTHLY_PACKAGE_ID`, `REVENUECAT_LIFETIME_PACKAGE_ID`, and corresponding `REVENUECAT_WEEKLY_PRODUCT_ID`, `REVENUECAT_MONTHLY_PRODUCT_ID`, `REVENUECAT_LIFETIME_PRODUCT_ID`. A local `.env` can be based on `.env.example` and must not be committed.
5. Configure store agreements, tax/banking, subscription group/base plans, availability, and sandbox/test accounts. Verify all three store products resolve to the intended cadence and entitlement before distributing a release build.

The app gets price strings from the current store offering at runtime, uses the native purchase sheet, checks the `sie_plus` entitlement, supports store restore, and links to the store-provided subscription-management URL when available. A purchase/restore must be tested on real iOS and Android sandbox/TestFlight/internal-test tracks with fresh, existing, canceled, expired, and lifetime test users. Check cancellation, renewal, restore, network failure, and cross-store behavior. Apple and Google purchases are store-account-specific; they are not guaranteed to transfer across platforms.

## Legal, privacy, and store listing preparation

- `public/privacy.html`, `public/terms.html`, and `public/support.html` are bilingual English/Turkish starter pages and are served at `/privacy.html`, `/terms.html`, and `/support.html` by the web host. Deploy them to a stable public HTTPS site before submission; set the actual Privacy Policy, Terms/EULA, and Support URLs in both store listings. Do not submit an unpublished/local URL. Review the policy against the final SDKs, actual hosting/logging, store privacy/data-safety forms, and applicable law; get legal review if needed.
- Support currently links to the public issue tracker at `https://github.com/burakkyl/finra-sie/issues`. Do not ask users to post receipts, payment details, or sensitive information publicly.
- Store purchase UI and terms disclose weekly/monthly auto-renewal, cancellation through store settings, one-time lifetime access, localized store pricing, restore purchases, and Terms/Privacy links. Verify exact titles, cadence, prices, introductory offers, and any required localized disclosures in each store's purchase sheet and storefront.
- Complete App Store privacy details and Google Play Data safety from the actual release SDK/data flows; the privacy page is not a substitute for those console forms. RevenueCat processes purchase/entitlement data. Review and accurately disclose any changes to SDK collection, analytics, crash reporting, hosting logs, and support handling.
- Provide accurate app descriptions, screenshots, age/content ratings, contact/support details, review notes, and any requested demo/test credentials. The app has no required SIE Prep account; study data stays in local device storage and does not sync between devices.
- Keep the independent-content notice visible: practice questions are original study material, not official, secure, recalled, past, or live FINRA exam questions. Do not imply FINRA affiliation or guarantee a passing result.
- Test on multiple supported phone sizes, languages, text sizes, connectivity states, and devices. Specifically test the first-launch flow, start-practice and start-mock entry points, subscription purchase/cancel/restore/manage flows, safe-area navigation, and offline/empty history states.

The current legal text is a release-preparation draft, not legal advice. Store review is determined by Apple and Google after the real app, metadata, products, privacy disclosures, and signed builds are submitted.
