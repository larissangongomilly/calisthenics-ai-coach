# iOS app

The web app, wrapped as a real iPhone app with [Capacitor](https://capacitorjs.com).
Everything (code, voice recordings, MediaPipe files and the pose model) is
inside the app, so it works without internet. The web app on Cloudflare Pages
stays as it is.

What the app adds:

- An app icon and a full screen, no browser bars
- **Training reminders** (Settings → Reminders): local notifications on the
  chosen weekdays at the chosen time. No server is needed. The next 14 days are
  planned again whenever the app opens, a tab changes or the settings change,
  so a day you already trained on gets no reminder. Logic: `src/reminders.js`
  (tested), iOS part: `src/native-reminders.js`.

For now the app is only for personal use: installed from Xcode, no App Store.

## Build

Needs Xcode (with the iOS simulator) and the npm packages (`npm install`).

```bash
npm run build:app
```

This downloads the pose model once (into `.cache/`, not in git), builds the
app version (`vite build --mode app`) and copies it into the Xcode project
(`cap sync ios`). Then open `ios/App/App.xcodeproj` in Xcode.

The app build differs from the web build only where `__NATIVE_APP__` is true:
MediaPipe files come from the app instead of the internet, there is no service
worker, and the reminders section is shown.

## Put it on your own iPhone (free)

1. Connect the iPhone to the Mac with a cable.
2. In Xcode: open `ios/App/App.xcodeproj`, select the project "App", then
   **Signing & Capabilities** → Team → add your Apple ID and pick it.
3. Pick your iPhone at the top and press **Play**.
4. On the iPhone, the first time: Settings → General → VPN & Device
   Management → trust your developer certificate. Also turn on
   **Developer Mode** (Settings → Privacy & Security) when the iPhone asks.

With a free Apple ID the app stops opening after **7 days**. Then repeat
step 3. Your data stays on the phone. A paid Apple Developer account
(99 €/year) makes it last a year and allows TestFlight and the App Store.

## Updates

After changing the code: `npm run build:app`, then press Play in Xcode again
(iPhone connected). The web app updates as before with a push.
