# Windows development setup (in this order)

1. **Visual Studio 2022 Build Tools** (free). In the installer tick the workload
   "Desktop development with C++" (it includes MSVC and the Windows SDK). Nothing else is needed.
2. **Qt 6** with the Qt Online Installer (free Qt account required). Choose "Custom installation" and tick:
   - Qt 6.8 (LTS or newer LTS) -> **MSVC 2022 64-bit**
   - Qt 6.8 -> Additional Libraries -> **Qt Multimedia** (needed from the camera step on; harmless now)
   - Developer and Designer Tools -> **Qt Creator**, **CMake**, **Ninja**
3. **Git for Windows**.
4. **Python 3.12 (64-bit)** from python.org. Tick "Add python.exe to PATH". (Needed from the hand-tracking step on.
   Python 3.13 does NOT work: MediaPipe 0.10.21 has no wheel for it.)

Not needed: Bazel, MSYS2, OpenCV, vcpkg, Rust, Node.js, CUDA.
