add_executable(test_conversation test_conversation.cpp)
target_link_libraries(test_conversation PRIVATE natiq_core Qt6::Test)
add_test(NAME conversation COMMAND test_conversation)
