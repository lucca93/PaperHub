# Qt targets for the tablet build. The CMake files of the official ARM64 package require
# OpenGL, which the tablet lacks. So the required targets are mapped here
# directly to headers (Qt 6.10.3) and tablet libraries (6.10.3).
file(GLOB qt_include "${PAPERHUB_TC}/qt-arm/6.10.3/*/include")
set(qt_device "${PAPERHUB_TC}/device/usr/lib")
if(NOT qt_include OR NOT EXISTS "${qt_device}/libQt6Quick.so.6")
    message(FATAL_ERROR "Qt headers or tablet libraries are missing in the toolchain folder")
endif()

function(device_qt name define)
    add_library(Qt6::${name} SHARED IMPORTED GLOBAL)
    set_target_properties(Qt6::${name} PROPERTIES
        IMPORTED_LOCATION "${qt_device}/libQt6${name}.so.6"
        IMPORTED_SONAME "libQt6${name}.so.6"
        INTERFACE_INCLUDE_DIRECTORIES "${qt_include};${qt_include}/Qt${name}"
        INTERFACE_COMPILE_DEFINITIONS "QT_${define}_LIB")
endfunction()
device_qt(Core CORE)
device_qt(Gui GUI)
device_qt(Qml QML)
device_qt(Quick QUICK)
device_qt(Test TESTLIB)
device_qt(QuickTest QMLTEST)
foreach(extra QmlIntegration QmlModels QmlMeta QmlWorkerScript Network)
    if(EXISTS "${qt_include}/Qt${extra}")
        target_include_directories(Qt6::Qml INTERFACE "${qt_include}/Qt${extra}")
    endif()
endforeach()
target_link_libraries(Qt6::Gui INTERFACE Qt6::Core)
target_link_libraries(Qt6::Qml INTERFACE Qt6::Core)
target_link_libraries(Qt6::Quick INTERFACE Qt6::Qml Qt6::Gui)
target_link_libraries(Qt6::Test INTERFACE Qt6::Core)
target_link_libraries(Qt6::QuickTest INTERFACE Qt6::Test Qt6::Quick)
target_compile_options(Qt6::Core INTERFACE -fPIC)

file(GLOB moc "${PAPERHUB_TC}/qt-win/6.10.3/*/bin/moc.exe")
add_executable(Qt6::moc IMPORTED GLOBAL)
set_target_properties(Qt6::moc PROPERTIES IMPORTED_LOCATION "${moc}")
set(QT_VERSION_MAJOR 6)
set(Qt6Core_VERSION_MAJOR 6)
set(Qt6Core_VERSION_MINOR 10)
