if(NOT PAPERHUB_DEVICE)
    find_package(Qt6 6.10 REQUIRED COMPONENTS Test QuickTest)
endif()

add_executable(tst_core core/tst_core.cpp)
target_link_libraries(tst_core PRIVATE paperhub-core Qt6::Test)
add_test(NAME core COMMAND tst_core)

# UI tests with the real native services instead of the test substitute
add_executable(tst_ui core/tst_ui.cpp)
target_link_libraries(tst_ui PRIVATE paperhub-core Qt6::QuickTest)