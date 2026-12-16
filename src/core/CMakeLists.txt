add_library(natiq_core STATIC
    ConversationManager.h
    ConversationManager.cpp
)
target_include_directories(natiq_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
target_link_libraries(natiq_core PUBLIC Qt6::Core)
