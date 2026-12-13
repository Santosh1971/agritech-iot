# smart_water_controller

FG1 FlowGuard app (NB Agri Automation, `com.nbagri.automation`).

## Building

Cloud mode logs in to the MQTT broker with a login that is compiled in, not kept
in this public repo. Copy `secrets.example.json` to `secrets.json` (gitignored),
fill it in, and pass it to every run and build:

```bash
flutter run --dart-define-from-file=secrets.json
flutter build appbundle --dart-define-from-file=secrets.json
```

A build without it still works over the local SoftAP, but Cloud mode can't log in.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Lab: Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Cookbook: Useful Flutter samples](https://docs.flutter.dev/cookbook)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
