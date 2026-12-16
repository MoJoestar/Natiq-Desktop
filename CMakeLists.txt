cmake_minimum_required(VERSION 3.21)
project(NatiqDesktop VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_AUTOMOC ON)

# Qt 6.4 is enough for the code so far; the project targets Qt 6.8 LTS on Windows.
find_package(Qt6 6.4 REQUIRED COMPONENTS Core Widgets Test)

add_subdirectory(src/core)   # no GUI code: conversation, later recognition and storage
add_subdirectory(src/app)    # the Qt Widgets application

enable_testing()
add_subdirectory(tests)
