
# React native SpikeSDK example app

This project provides a straightforward example of using the SpikeSDK in a React Native application. It demonstrates how to:

1. Establish a connection to SpikeSDK.
1. Integrate Apple HealthKit (iOS) and Android Health Connect.
1. Retrieve health data based on your requirements.
1. Use Nutrition AI to analyze food photos.


# Intended Audience

This app is designed for developers and serves as a foundational starting point for integrating SpikeSDK. The app features minimal UI and focuses on showcasing core functionality through code.

# Usage

To customize the app for your needs, examine the codebase and modify the settings to fetch different data types or adjust configurations.

`createConnectionAPIv3` expects a **numeric** `APP_ID` (the API v3 application id from the Spike admin console). If you put a UUID or any non-integer string in `APP_ID`, `Number(...)` becomes `NaN` and React Native will throw *“… is not usable as a native method argument”* when opening the connection.

If your integration still uses string-based app credentials, use `Spike.createConnectionAPIv3Legacy` instead of `createConnectionAPIv3`.

Before running the app, you need to set up the environment variables with your app credentials. To do this, copy the example .env file and update it with your credentials:

```
cp .env.example .env
```

You're now ready to dive into the code! All the essential logic and functionality can be found in following files:

- __Statistics__ like steps, distance etc.:  src/StatisticsScreen.tsx
- __Workouts__: src/ActivitiesScreen.tsx
- __Sleep__: src/SleepScreen.tsx
- __Background delivery__: src/BackgroundScreen.tsx
- __Nutrition AI__: src/NutritionScreen.tsx (photo analysis, records list, detail view)


# Run instructions

```
git clone https://gitlab.com/spike_api/public/spike-sdk-examples
cd spike-sdk-examples/react-native-v3
yarn install
cp .env.example .env
nano .env
# Enter your numeric app id, HMAC signature (APP_SECRET), and end-user id
cd ios && pod install && cd ..
yarn ios
# or
yarn android
```

## iOS Notes

For iOS, you need to run `pod install` after installing dependencies to link the native image picker library.

## Android Notes

The image picker library requires certain permissions. Camera permission is requested at runtime when the user tries to use the camera.
# spikeTest
