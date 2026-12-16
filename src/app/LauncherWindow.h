#pragma once
// Control window. Opens/re-opens the Customer and Employee windows. It owns no conversation data.
#include <QPointer>
#include <QWidget>
#include "ConversationManager.h"

class CustomerWindow;
class EmployeeWindow;

class LauncherWindow : public QWidget {
    Q_OBJECT
public:
    explicit LauncherWindow(natiq::ConversationManager *manager, QWidget *parent = nullptr);
private:
    template <class W> void openOrRaise(QPointer<W> &slot);
    natiq::ConversationManager *m_manager;
    QPointer<CustomerWindow> m_customer;
    QPointer<EmployeeWindow> m_employee;
};
