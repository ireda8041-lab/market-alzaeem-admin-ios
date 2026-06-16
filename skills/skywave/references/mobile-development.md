# Mobile Development — Professional Reference

## Cross-Platform: React Native / Expo

### Project Setup
```bash
npx create-expo-app@latest MyApp --template blank-typescript
```

### Architecture
- Navigation: Expo Router (file-based), React Navigation (custom)
- State: Zustand (global), TanStack Query (server), MMKV (persistent)
- Forms: React Hook Form + Zod
- Storage: expo-secure-store (tokens), MMKV (app data), SQLite (offline)
- Auth: Clerk, Supabase, Firebase, Auth0, expo-auth-session
- Payments: Stripe SDK, RevenueCat
- Push: expo-notifications, Firebase Cloud Messaging
- Analytics: PostHog, Amplitude, Mixpanel, Firebase Analytics

### UI Components
- NativeWind (Tailwind for RN)
- Gluestack UI / Tamagui / NativeBase
- React Native Reanimated (animations)
- React Native Gesture Handler
- Skia (custom graphics)
- Lottie (animations)

### Performance
- FlashList over FlatList (large lists)
- Image caching: expo-image, FastImage
- Hermes engine (default in Expo)
- Metro bundler optimization
- Lazy loading screens

### Testing
- Jest + React Native Testing Library
- Detox (E2E)
- Maestro (E2E, cross-platform)
- Appium (native testing)

### Distribution
- EAS Build (Expo Application Services)
- App Store Connect (iOS)
- Google Play Console (Android)
- CodePush (over-the-air updates)
- TestFlight (beta distribution)

---

## Cross-Platform: Flutter

### Setup
```bash
flutter create my_app
```

### Architecture
- Riverpod / BLoC / Provider (state)
- GoRouter (navigation)
- Dio (HTTP)
- Hive / Isar / SQLite (local storage)
- Firebase (auth, analytics, push, crashlytics)

### UI
- Material 3 design
- CustomPainter for custom graphics
- Flutter Animation Controller
- Shimmer for loading

### Testing
- flutter_test (unit/widget)
- integration_test (integration)
- Patrol (E2E)

---

## iOS Native (Swift/SwiftUI)

### Architecture
- SwiftUI + UIKit interop when needed
- MVVM with @Observable (iOS 17+)
- SwiftData / CoreData (persistence)
- async/await for concurrency
- Combine / Swift Concurrency

### Key Frameworks
- CloudKit (sync)
- StoreKit 2 (in-app purchases)
- MapKit (maps)
- ARKit (AR)
- Core ML (ML)
- WidgetKit (widgets)
- PushKit (VoIP)

### Distribution
- App Store Connect
- TestFlight
- Xcode Cloud CI

---

## Android Native (Kotlin/Jetpack Compose)

### Architecture
- Jetpack Compose (UI)
- MVVM with ViewModel
- Room (local DB)
- Retrofit + OkHttp (networking)
- Hilt/Dagger (DI)
- Coroutines + Flow (async)
- Jetpack Navigation

### Key Libraries
- Firebase (auth, analytics, push, crashlytics)
- Google Maps
- ML Kit
- In-app Billing
- WorkManager (background tasks)

### Distribution
- Google Play Console
- Internal Testing Track
- Firebase App Distribution
