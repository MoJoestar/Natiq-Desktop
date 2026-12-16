#include "LauncherWindow.h"
#include "CustomerWindow.h"
#include "EmployeeWindow.h"

#include <QHBoxLayout>
#include <QLabel>
#include <QLineEdit>
#include <QPushButton>
#include <QVBoxLayout>

template <class W>
void LauncherWindow::openOrRaise(QPointer<W> &slot)
{
    if (!slot) {
        slot = new W(m_manager);                 // a window is only a view: it can be recreated at any time
        slot->setAttribute(Qt::WA_DeleteOnClose);
    }
    slot->show();
    slot->raise();
    slot->activateWindow();
}

LauncherWindow::LauncherWindow(natiq::ConversationManager *manager, QWidget *parent)
    : QWidget(parent), m_manager(manager)
{
    setWindowTitle(tr("Natiq"));
    auto *layout = new QVBoxLayout(this);

    auto *title = new QLabel(tr("Natiq Desktop (development build)"), this);
    QFont f = title->font();
    f.setPointSize(16);
    title->setFont(f);
    layout->addWidget(title);

    auto *status = new QLabel(this);
    auto updateStatus = [this, status] {
        status->setText(tr("%1 message(s) stored in %2")
                            .arg(m_manager->messages().size())
                            .arg(m_manager->storagePath()));
    };
    updateStatus();
    connect(m_manager, &natiq::ConversationManager::messageAdded, this, updateStatus);
    connect(m_manager, &natiq::ConversationManager::cleared, this, updateStatus);
    layout->addWidget(status);

    auto *buttons = new QHBoxLayout;
    auto *customer = new QPushButton(tr("Open Customer window"), this);
    auto *employee = new QPushButton(tr("Open Employee window"), this);
    buttons->addWidget(customer);
    buttons->addWidget(employee);
    layout->addLayout(buttons);
    connect(customer, &QPushButton::clicked, this, [this] { openOrRaise(m_customer); });
    connect(employee, &QPushButton::clicked, this, [this] { openOrRaise(m_employee); });

    // Temporary developer tool until camera recognition exists: pretend the customer said something.
    layout->addWidget(new QLabel(tr("Developer test: send a message as the customer"), this));
    auto *dev = new QLineEdit(this);
    layout->addWidget(dev);
    connect(dev, &QLineEdit::returnPressed, this, [this, dev] {
        if (m_manager->addMessage(natiq::Sender::Customer, dev->text()))
            dev->clear();
    });
}
