# Sentri for Android

The new Sentri app, in Kotlin and Jetpack Compose. Features move in here one by one. The heat check is the first, and Home opens the app. Both run on made-up farms until the backend is connected.

## Run it

Open this folder (`android/`) in Android Studio and press Run. Or, with the Android SDK and Java 17 installed:

    ./gradlew testDebugUnitTest assembleRelease

Judge speed on the release build. A debug build of Compose is much slower.

## Where things are

| Folder | What it holds |
|---|---|
| `app` | Starts the app. `Connections.kt` is the one place where features get their API, database and sign-in |
| `core/design` | What every feature looks like: colours, text, icons, buttons, drawers |
| `features/home` | [Home: the farm map and your day's steps](features/home/README.md) |
| `features/heatcheck` | [The heat check](features/heatcheck/README.md) |
| `features/heatcheck-examples` | Made-up rooms and stand-ins, for the app until the backend is there, and for the tests |

## Connect the backend

1. Write the classes a feature waits for. For the heat check these are [`HeatCheckApi`](features/heatcheck/src/main/java/com/sentri/heatcheck/data/HeatCheckApi.kt) and [`HeatCheckStore`](features/heatcheck/src/main/java/com/sentri/heatcheck/data/HeatCheckStore.kt).
2. Put them in [`Connections.kt`](app/src/main/java/com/sentri/app/Connections.kt) in place of the examples.
3. When nothing in `app` uses the examples any more, change `implementation` to `testImplementation` for them, or remove them from `app/build.gradle.kts`. The tests keep using them.

## Move a feature in

Give it a folder in `features/`, laid out like the heat check:

| Package | What goes in |
|---|---|
| `model` | The state, what can happen, and the rules. No Android code, so every rule can be tested |
| `data` | The interfaces that wait for the backend, and the repository that uses them |
| `ui` | The screens. They draw the state and send events, and never call the backend |

Then add it to `settings.gradle.kts` and to `Connections.kt`. The app has one screen today, so it needs navigation when the second feature arrives. Rooms, pens and stalls are in the heat check's `Room.kt`: move that file to `core` when a second feature needs it.

## Before it ships

- `applicationId` is `com.sentri.app`. To update the app people already have, use that app's id and signing key.
- The release build is signed with the debug key, so it installs on any test phone.

The fonts, Plus Jakarta Sans and IBM Plex Mono, are under the [SIL Open Font License](core/design/FONTS-LICENSE.txt).
