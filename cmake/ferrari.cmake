# Cross build for the reMarkable Paper Pro (ferrari, ARM64) from Windows.
#
#   PAPERHUB_TC   tool folder of tools/fetch-toolchain.ps1
#
# Compiler:   Clang from llvm-mingw, target aarch64-linux-gnu
# Sysroot:    glibc and libstdc++ headers from the reMarkable SDK 3.29.1.0. Programs built against an older
#             glibc run on newer ones, not the other way round.
# Qt:         headers from Qt 6.10.3, libraries straight from the tablet (same version)
set(CMAKE_SYSTEM_NAME Linux)
set(CMAKE_SYSTEM_PROCESSOR aarch64)

set(PAPERHUB_TC "$ENV{PAPERHUB_TC}" CACHE PATH "Toolchain folder")
if(NOT PAPERHUB_TC)
    message(FATAL_ERROR "PAPERHUB_TC is not set")
endif()
list(APPEND CMAKE_TRY_COMPILE_PLATFORM_VARIABLES PAPERHUB_TC)

set(PAPERHUB_DEVICE ON)
set(CMAKE_SYSROOT "${PAPERHUB_TC}/sysroot")
set(CMAKE_C_COMPILER "${PAPERHUB_TC}/llvm/bin/clang.exe")
set(CMAKE_CXX_COMPILER "${PAPERHUB_TC}/llvm/bin/clang++.exe")
set(CMAKE_AR "${PAPERHUB_TC}/llvm/bin/llvm-ar.exe" CACHE FILEPATH "")
set(CMAKE_RANLIB "${PAPERHUB_TC}/llvm/bin/llvm-ranlib.exe" CACHE FILEPATH "")
set(CMAKE_STRIP "${PAPERHUB_TC}/llvm/bin/llvm-strip.exe" CACHE FILEPATH "")

set(target aarch64-linux-gnu)
set(CMAKE_C_COMPILER_TARGET ${target})
set(CMAKE_CXX_COMPILER_TARGET ${target})

file(GLOB gcc_dirs "${CMAKE_SYSROOT}/usr/lib/aarch64-*/*.*")
list(GET gcc_dirs 0 gcc_dir)
file(GLOB cxx_dirs "${CMAKE_SYSROOT}/usr/include/c++/*")
list(GET cxx_dirs 0 cxx_dir)
file(GLOB cxx_arch "${cxx_dir}/aarch64-*")
list(GET cxx_arch 0 cxx_arch)

set(CMAKE_CXX_FLAGS_INIT "-mcpu=cortex-a53 -nostdinc++ -isystem ${cxx_dir} -isystem ${cxx_arch}")
set(CMAKE_EXE_LINKER_FLAGS_INIT
    "-fuse-ld=lld -stdlib=libstdc++ -rtlib=libgcc --unwindlib=libgcc -B${gcc_dir} -L${gcc_dir} -L${CMAKE_SYSROOT}/usr/lib -L${CMAKE_SYSROOT}/lib -Wl,--as-needed -Wl,-z,now -Wl,-z,relro -Wl,--allow-shlib-undefined -Wl,--dynamic-linker=/lib/ld-linux-aarch64.so.1")

set(CMAKE_FIND_ROOT_PATH_MODE_PROGRAM NEVER)
set(CMAKE_FIND_ROOT_PATH_MODE_LIBRARY ONLY)
set(CMAKE_FIND_ROOT_PATH_MODE_INCLUDE ONLY)

# No path of the build PC in the program. The loader finds the tablet's Qt by itself.
set(CMAKE_SKIP_RPATH ON)
