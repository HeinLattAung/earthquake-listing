# The Android app

React Native with Expo. The [plan](../docs/mobile-app.md) says what is built and what comes next.

```sh
npm install
npm run android   # needs Android Studio with an emulator
npm run ios       # needs Xcode
npm test
npm run typecheck
```

It runs inside Expo Go, which Expo installs in the emulator by itself. Only notifications need an app of our own:

```sh
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

The file is then in `android/app/build/outputs/apk/release`. For real notifications, `google-services.json` from Firebase must be in this folder before `prebuild`, and the [server](../server/README.md) must run. The folder `android` is made again each time, so never change anything in it.

- `src/app`: the screens. The name of a file is its address.
- `src/now`: the first screen. `src/near`, `src/history` and `src/safety`: the others. `src/quake`: the page of one earthquake, and what every list shows. `src/plots`: the pictures. `src/parts`: text, header, bar, fields with their sheets, and other shared parts.
- `src/alerts`: the notifications.
- `src/countries`: the choice of the country, and its data. Myanmar is in the app. The others come from the website, `/jp/app.json`, and stay on the phone.
- `EXPO_PUBLIC_SITE_URL=http://localhost:3000` loads countries from the website on this computer, and `EXPO_PUBLIC_ALERTS_URL=http://localhost:8787` uses the server on it. For the emulator, `adb reverse` both ports.
- `../src/core`, `../src/words` and `../src/data` of the website are used as they are. **Change a sentence or a calculation there, not here.** They must not use anything that only a browser has. `src/setup.ts` adds two functions that phones do not have.
- `src/colours.ts` repeats the colours of the website. A test compares them.
- With `EXPO_PUBLIC_USGS_URL=http://localhost:5210/strong` and `node ../e2e/fake-usgs.ts`, the app shows a strong earthquake that did not happen. For the Android emulator also run `adb reverse tcp:5210 tcp:5210`.

## The fonts

`assets/fonts` has the fonts of `../src/data/fonts`, changed in three ways: one file for each weight, a name of its own inside each file (an iPhone otherwise shows both weights as one), and for Burmese a line height that fits its letters (an iPhone otherwise cuts off their tops). The Thai files only have a new name.
