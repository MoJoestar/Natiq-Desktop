# Natiq Desktop: Architecture (living document)

Evidence tags: [TESTED] run and passed, [SOURCE] read in code/docs, [ASSUMED] not verified.

## Decision (owner, final)
Native Windows app, C++17 + Qt 6 Widgets. No Chromium, no embedded browser, no website wrapper.
The website (repo `Natiq`) is a reference implementation; recognition behaviour and data formats are preserved.

## Modules
| Module | Contents | Qt modules |
|---|---|---|
| `natiq_core` (static lib) | `ConversationManager` now; later recognizer port, sign store, packages | Core only (no GUI) |
| `natiq_app` | Launcher, Customer window, Employee window, later DisplayManager, camera view | Widgets (+ Multimedia later) |
| `sidecar/` (Python) | MediaPipe hand tracking process, started and supervised by the app | n/a |

## Key design rules
1. **The conversation belongs to `ConversationManager`, not to a window.** Windows are views and can be closed/recreated. Each message is appended to `conversation.jsonl` immediately [TESTED: restart, half-written line, Arabic text, clear].
2. **Customer window has no input or employee/admin controls** (it only shows the transcript).
3. **Risky code runs out-of-process**: MediaPipe lives in the Python sidecar, so a tracker crash cannot take down the UI. One crash of the UI process itself loses nothing, because messages are on disk.
4. **Hand tracking is behind an interface** (planned `IHandTracker`): Python sidecar now, a native implementation possible later without touching the rest.
5. Recognition is ported from `public/sign.js` + `recog.js` of the website with **golden-vector tests** (same inputs, same outputs as the JS code). No threshold or format changes.

## MediaPipe on Windows: findings
- Native C++ route: MediaPipe's own C++ guide builds with Bazel and states it works only on Linux; Windows C++ build issues are open on GitHub; Windows support is described as experimental and community forks exist. [SOURCE: web search] -> not used for Phase 1.
- Python route: `mediapipe==0.10.21` (same version as the website's tasks-vision) has Windows wheels for Python 3.11 and 3.12 only [TESTED: pip metadata]. Its metadata lists heavy dependencies (jax, matplotlib, ...), but on Linux the Tasks API loaded the website's `gesture_recognizer.task` and ran with only numpy<2, absl-py, attrs, flatbuffers, protobuf<5, opencv-headless and a stub for `matplotlib` [TESTED on Linux only]. Windows [ASSUMED].
- Python Tasks results contain `hand_landmarks`, `hand_world_landmarks`, `handedness`, `gestures`, i.e. everything the website's recognizer uses [TESTED: field names exist].

## Planned process layout (Phase 1)
Qt camera (QCamera -> QVideoSink) -> RGB frames -> sidecar over stdin/stdout (framed binary) -> JSON results -> C++ recognizer -> ConversationManager.
