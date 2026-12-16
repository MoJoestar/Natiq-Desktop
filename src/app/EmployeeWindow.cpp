#include "EmployeeWindow.h"
#include "ConversationView.h"

#include <QHBoxLayout>
#include <QLineEdit>
#include <QMessageBox>
#include <QPushButton>
#include <QVBoxLayout>

EmployeeWindow::EmployeeWindow(natiq::ConversationManager *manager, QWidget *parent)
    : QWidget(parent)
{
    setWindowTitle(tr("Natiq - Employee"));
    resize(760, 560);
    auto *layout = new QVBoxLayout(this);
    layout->addWidget(new ConversationView(manager, 14, this));

    auto *row = new QHBoxLayout;
    auto *input = new QLineEdit(this);
    input->setPlaceholderText(tr("Type a reply..."));
    auto *send = new QPushButton(tr("Send"), this);
    auto *end = new QPushButton(tr("End conversation"), this);
    row->addWidget(input, 1);
    row->addWidget(send);
    row->addWidget(end);
    layout->addLayout(row);

    auto doSend = [manager, input] {
        if (manager->addMessage(natiq::Sender::Employee, input->text()))
            input->clear();
    };
    connect(send, &QPushButton::clicked, this, doSend);
    connect(input, &QLineEdit::returnPressed, this, doSend);
    connect(end, &QPushButton::clicked, this, [this, manager] {
        if (QMessageBox::question(this, tr("End conversation"),
                                  tr("Delete the whole conversation?")) == QMessageBox::Yes)
            manager->clear();
    });
}
