# Report: Phase 1, Step 1 - project skeleton and conversation core

1. **Added:** Qt 6 / CMake project; `ConversationManager`; Launcher, Customer and Employee windows; 6 unit tests; docs.
2. **Changed:** nothing (new repository).
3. **How it works:** see `docs/ARCHITECTURE.md`. Windows display `ConversationManager` content; closing a window loses nothing; every message is appended to `<AppData>/Natiq/Natiq/conversation.jsonl`.
4. **Files created:** CMakeLists.txt, src/core/*, src/app/*, tests/*, docs/*, README.md, .gitignore.
5. **Modified:** none. 6. **Storage:** `conversation.jsonl` (JSON lines).
7. **Dependencies:** Qt 6 (Core, Widgets, Test) only. No third-party code.
8. **Tests (Linux, Qt 6.4.2, GCC, headless):** 6/6 QtTest cases pass; app starts offscreen and exits cleanly with `--smoke`; 0 compiler warnings.
9. **Verified vs assumed:** Windows/MSVC/Qt 6.8 build, real window appearance and Arabic rendering are NOT verified yet (owner to test).
10. **Limitations:** English-only dev UI (Arabic/RTL strings come later); no camera, recognition, monitors or sign data yet; Employee voice input will not exist (see ARCHITECTURE).
11. **Docs changed:** all new. 12. **Manual steps:** install tools (docs/SETUP_WINDOWS.md), create the GitHub repo, copy files in, build.
