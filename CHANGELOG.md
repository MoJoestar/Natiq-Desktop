# Changelog

## 0.1.0 - Phase 1, step 1 (project skeleton)
- CMake/Qt 6 project, `natiq_core`, `natiq_app`, QtTest tests.
- ConversationManager (persistent, window-independent conversation).
- Launcher, Customer (read-only) and Employee windows; developer test line to send a customer message.
See `docs/reports/step-01.md`.

## 0.1.1 - Phase 1, step 2 (recognition specification and golden data)
- `docs/RECOGNITION_SPEC.md`: exact description of the website's recognition.
- `tools/golden/`: generators that run the website's real code in Node (no change to the website).
- `tests/golden/`: committed fixture (subset of the Arabic export) and golden results.
- `docs/baseline_js_ar.json`: JavaScript accuracy baseline on the Arabic export.
See `docs/reports/step-02.md`.
