# LOVA — Cross-platform native application

## Product decision

LOVA is one application with one shared HTML/CSS/JavaScript workspace and one native shell. It is not an Android-only APK and it is not limited to browser installation.

The selected shell is **Tauri 2** because its supported targets cover Android, iOS/iPadOS, Windows, macOS and Linux from the same frontend. The existing static frontend remains the source of truth; no React/Next.js rewrite is introduced.

Official references:
- Tauri platform support and overview: https://v2.tauri.app/
- Tauri prerequisites: https://v2.tauri.app/start/prerequisites/
- Tauri Android APK builds: https://v2.tauri.app/distribute/google-play/
- Tauri iOS distribution and signing: https://v2.tauri.app/distribute/app-store/
- Tauri desktop distribution: https://v2.tauri.app/distribute/

## Shared application layout

- Existing root `index.html`, `styles.css`, `app.js` and specialty suites remain the shared product UI and logic.
- `scripts/build-web.mjs` copies the existing runtime assets into generated `www/`.
- `tauri.conf.json` points the native WebView at `www/`.
- `src-tauri/` contains the small Rust host entrypoint; it is not a second frontend.
- `www/`, `src-tauri/gen/`, `node_modules/` and build outputs are generated artifacts and must not be hand-edited.

## Supported deliverables

| Target | Intended output | Build host |
| --- | --- | --- |
| Android phones/tablets | APK for direct installation; AAB only if store distribution is later approved | Linux, Windows or macOS with Android SDK/NDK |
| iPhone/iPad | signed IPA for device distribution | macOS + Xcode |
| Windows laptops/desktops | NSIS installer and/or MSI | Windows |
| macOS laptops/desktops | DMG / app bundle | macOS |
| Linux laptops/desktops | AppImage / DEB / RPM where supported | Linux |

## Current boundary

This commit introduces the native-shell source scaffold and build entrypoints. It does **not** mean an APK, IPA or desktop installer has already been built, signed for release, tested on physical devices, or published. The automated Android artifact is a debug-signed APK for controlled testing; a distributable release APK requires a separately managed private signing key. The iOS simulator artifact is not an installable iPhone IPA.

Android debug APK and iOS Simulator builds are automated build gates. The Android debug APK is installable for device testing but is not the final release-signed APK. The generated APK must then be installed on a real Android phone and tablet and checked for:
- cold start and app resume;
- Arabic RTL and safe-area layout;
- touch, keyboard and drawing-canvas behavior;
- file import/export and share/save behavior;
- local project persistence across app restarts;
- orientation changes and low-memory recovery.

iOS requires a macOS host with Xcode. Apple requires signing for distribution and installation on end-user devices; App Store distribution requires Apple Developer Program enrollment. Do not promise a public installable iOS build while signing credentials are absent.

Desktop installers must be built on their native operating-system runners and tested for keyboard, mouse, window resizing, file dialogs, local storage and update behavior.

## Product and data constraints

- Keep the same LOVA brand, Arabic-first RTL UI, olive/beige/orange/ivory/dark-green identity, specialty names and existing program routes.
- Do not replace native LOVA tools with external website links.
- Existing projects are stored in browser WebView local storage on each device. This is **not** cross-device account sync. Do not imply that Android, iOS and desktop project data automatically sync until the authenticated backend adapter is enabled and tested.
- No service-role key, private signing key or Apple certificate may be placed in frontend assets or committed to Git.
- Native permissions must be least-privilege. Add a plugin only when a real feature needs it.
- Do not add analytics, ads, paid build services or paid runtime dependencies as a condition of local builds.

## Build commands

```sh
npm install
npm run build:web
npm run android:init
npm run android:apk
npm run ios:init
npm run ios:build
npm run desktop:build
```

Android requires Android Studio/SDK/NDK and Rust Android targets. iOS requires macOS and Xcode. Desktop builds require the platform-specific Tauri prerequisites.

## Release gate

A release is not complete until:
1. the shared frontend build passes;
2. native builds produce the expected artifact;
3. the artifact is installed on a real device/OS;
4. core workspace and project lifecycle tests pass;
5. permissions, app identity, version and signing are reviewed;
6. the owner approves distribution.

No production deployment, store upload, account change or existing specialty rewrite is authorized by this scaffold.
