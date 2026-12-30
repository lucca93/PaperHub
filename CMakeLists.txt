cmake_minimum_required(VERSION 3.21)
project(PaperHubGames VERSION 1.5.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_AUTOMOC ON)

if(PAPERHUB_DEVICE)
    include(cmake/device-qt.cmake)
else()
    find_package(Qt6 6.10 REQUIRED COMPONENTS Quick)
endif()

add_library(paperhub-core STATIC
    src/display.cpp src/display.h
    src/evdev.cpp src/evdev.h
    src/gesture.cpp src/gesture.h
    src/input.cpp src/input.h
    src/modules.cpp src/modules.h
    src/power.cpp src/power.h
    src/prefs.cpp src/prefs.h
    src/service.cpp src/service.h
    src/storage.cpp src/storage.h
    src/host.h src/register.h)
target_include_directories(paperhub-core PUBLIC src)
target_compile_definitions(paperhub-core PUBLIC
    PAPERHUB_VERSION="${PROJECT_VERSION}"
    QT_NO_CAST_TO_ASCII QT_NO_FOREACH QT_DISABLE_DEPRECATED_UP_TO=0x060A00)
target_compile_options(paperhub-core PUBLIC -Wall -Wextra -Wno-unknown-warning-option)
if(PAPERHUB_DEVICE)
    target_compile_options(paperhub-core PUBLIC
        "-ffile-prefix-map=${CMAKE_SOURCE_DIR}=."
        "-ffile-prefix-map=${CMAKE_BINARY_DIR}=./build"
        "-ffile-prefix-map=${PAPERHUB_TC}=./toolchain")
endif()
target_link_libraries(paperhub-core PUBLIC Qt6::Quick)

add_executable(paperhub src/main.cpp)
target_link_libraries(paperhub PRIVATE paperhub-core)

option(PAPERHUB_TESTS "Build tests, for the PC and for the tablet" OFF)
if(PAPERHUB_TESTS)
    enable_testing()
    add_subdirectory(tests)
endif()
