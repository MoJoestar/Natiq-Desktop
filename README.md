# Natiq Desktop

Native Windows application (C++ / Qt 6) for Natiq, the Arabic Sign Language interpreter for service counters.
The website (separate repository `Natiq`) is frozen and is only used as a reference.

Product name: **Natiq** (Latin letters only).

## Build on Windows (development)
1. Install the tools listed in `docs/SETUP_WINDOWS.md`.
2. Open Qt Creator -> File -> Open File or Project -> select `CMakeLists.txt`.
3. Choose the kit **Desktop Qt 6.x MSVC2022 64bit**, press **Configure Project**.
4. Press the green **Run** button. The "Natiq" launcher window opens.
5. Tests: menu Build -> Run All Tests (or `ctest` in the build folder).

## Layout
- `src/core/`  no GUI code: conversation, later recognition, storage (testable without a screen)
- `src/app/`   Qt Widgets application
- `tests/`     QtTest unit tests
- `sidecar/`   Python MediaPipe hand-tracking process (not started yet)
- `tools/`     helper scripts, e.g. golden-data generators (not started yet)
- `docs/`      architecture, decisions, changelog, one report per milestone

See `docs/ARCHITECTURE.md` and `docs/CHANGELOG.md`.
