# Galaga Starfighter — Android Kotlin

Native Android arcade shooter implemented in **Kotlin + Jetpack Compose**. The Android application lives in `app/`; the older web client is separate and is not used to build or run the Android app.

## Open in Android Studio

1. Install the latest stable Android Studio.
2. Clone this repository and select the `kotlin-android` branch:
   ```bash
   git clone --branch kotlin-android https://github.com/Nayher11/galaga.git
   ```
3. In Android Studio choose **File → Open** and select the cloned `galaga` folder (the folder containing `settings.gradle.kts`).
4. Allow Android Studio to install missing SDK components. The project uses **Android SDK 35**, **JDK 17**, Android Gradle Plugin 8.7.2 and Gradle 8.9.
5. Wait for **Gradle Sync** to finish. If Android Studio asks for a Gradle JDK, select its embedded JDK 17.
6. Create an emulator in **Tools → Device Manager** (a recent Pixel device, API 35 or newer), or connect an Android phone with USB debugging enabled.
7. Select the **app** run configuration and press **Run ▶**.

The application ID is `com.nayher.galaga`. Minimum supported Android version is API 24 (Android 7.0).

## Gameplay

- Drag the ship to move; the ship also fires automatically. The **FIRE** button allows manual firing.
- Destroy enemy formations, avoid enemy shots, and collect upgrades.
- Enemy types: basic, fast, armored and hunter.
- Power-ups: rapid fire, triple shot, shield and extra life.
- Boss encounter every fifth level, with a health bar, multiple attack patterns and a weak point.
- Lives, temporary invulnerability, pause, restart, game-over and campaign victory.
- Neon space visuals, animated starfield, synthesized arcade sound effects and an original generated chiptune loop.
- Local high-score history and best score are stored with Android DataStore.

## Project architecture

- `model/`: immutable game entities and state.
- `controller/GameManager.kt`: game loop rules, spawning, movement, collisions, scoring, power-ups and boss logic. The UI does not own game rules.
- `audio/GameAudio.kt`: generated sound effects and soundtrack; no third-party audio assets.
- `data/ScoreRepository.kt`: local DataStore persistence and leaderboard.
- `ui/GalagaGameScreen.kt`: Compose screens, HUD, touch input and Canvas rendering.
- `MainActivity.kt`: Android entry point and theme.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the component diagram and acceptance checklist.

## Build from a terminal

With JDK 17 and Gradle 8.9 installed:

```bash
gradle :app:assembleDebug
```

The debug APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

## Notes about the source requirements

The supplied project PDF defines the 12-story backlog and detailed acceptance criteria for most stories. It does **not** provide detailed task specifications for HU-08 (power-ups) or HU-09 (boss battles), and its HU-07 detailed section contains boss tasks even though the backlog labels HU-09 as boss battles. The Android implementation includes these mechanics based on the product vision and the descriptions available in the PDF; those two stories should be reviewed with the instructor/team.

## Validation status

An initial GitHub Actions build reached Kotlin compilation and failed because Java and Kotlin had different JVM targets (Java 8 vs Kotlin 17). Both targets have since been aligned to Java 17 in `app/build.gradle.kts`, but a successful post-fix build has **not yet been observed**. The app has also not been exercised on an emulator/device. Do not treat it as validated until a fresh `:app:assembleDebug` succeeds and the gameplay checklist has been tested on a device.
