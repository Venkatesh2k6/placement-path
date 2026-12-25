# Placement Path for Android

The Android project lives in `frontend/android`. It bundles the React interface using Capacitor and connects to the same Python API as the web app. The dashboard preview works without a server. Accounts, assessments and saved progress require a running backend.

## Build and open on Windows

Install Android Studio with its Android SDK and a compatible JDK. This project uses JDK 17, Android SDK Platform 34 and Gradle 8.12. From the project root in PowerShell:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run build
npx.cmd cap sync android
npx.cmd cap open android
```

In Android Studio, let Gradle sync, select an emulator or connected Android device, and press Run. To produce a debug APK, from the frontend folder run

```powershell
Set-Location android
.\gradlew.bat assembleDebug
```

The APK is written to `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.

## Connect the app

Start the Python backend using the instructions in README.md. For the Android app, make the API available at a reachable HTTPS origin. The app's connection screen accepts an address such as `https://placement.example.com`. Enter the origin without an `/api` suffix. Use the help icon in the app header to change it later.

The Android app does not include the Python runtime or SQLite database. A phone's localhost refers to the phone itself. A publicly hosted or otherwise reachable HTTPS backend is needed for full functionality. Keep the local web app's Vite server separate from the API address.

## Update the Android interface

After changing React or CSS files, run `npm.cmd run build` and `npx.cmd cap sync android` from `frontend` before rebuilding in Android Studio.

The debug APK is for testing. For distribution, use Android Studio's release build workflow and review current store requirements.
