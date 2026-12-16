#include "CustomerWindow.h"
#include "ConversationView.h"

#include <QVBoxLayout>

CustomerWindow::CustomerWindow(natiq::ConversationManager *manager, QWidget *parent)
    : QWidget(parent)
{
    setWindowTitle(tr("Natiq - Customer"));
    resize(760, 560);
    auto *layout = new QVBoxLayout(this);
    layout->addWidget(new ConversationView(manager, 20, this)); // large text for the customer
}
