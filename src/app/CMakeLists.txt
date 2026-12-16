add_executable(natiq_app WIN32
    main.cpp
    LauncherWindow.h  LauncherWindow.cpp
    ConversationView.h ConversationView.cpp
    CustomerWindow.h  CustomerWindow.cpp
    EmployeeWindow.h  EmployeeWindow.cpp
)
set_target_properties(natiq_app PROPERTIES OUTPUT_NAME "Natiq")
target_link_libraries(natiq_app PRIVATE natiq_core Qt6::Widgets)
