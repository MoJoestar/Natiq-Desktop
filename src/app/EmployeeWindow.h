#pragma once
// Employee window: transcript, typed reply, end conversation.
#include <QWidget>
#include "ConversationManager.h"

class EmployeeWindow : public QWidget {
    Q_OBJECT
public:
    explicit EmployeeWindow(natiq::ConversationManager *manager, QWidget *parent = nullptr);
};
