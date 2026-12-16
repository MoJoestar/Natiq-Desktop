#pragma once
// Customer-facing window. By design it has NO input fields, employee controls or admin controls.
#include <QWidget>
#include "ConversationManager.h"

class CustomerWindow : public QWidget {
    Q_OBJECT
public:
    explicit CustomerWindow(natiq::ConversationManager *manager, QWidget *parent = nullptr);
};
