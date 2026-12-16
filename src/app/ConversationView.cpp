#include "ConversationView.h"

#include <QFont>

ConversationView::ConversationView(natiq::ConversationManager *manager, int pointSize, QWidget *parent)
    : QTextBrowser(parent), m_manager(manager)
{
    QFont f = font();
    f.setPointSize(pointSize);
    setFont(f);
    setOpenLinks(false);
    connect(m_manager, &natiq::ConversationManager::messageAdded, this, &ConversationView::appendMessage);
    connect(m_manager, &natiq::ConversationManager::cleared, this, &ConversationView::clear);
    reloadAll();
}

void ConversationView::appendMessage(const natiq::Message &m)
{
    const bool customer = m.sender == natiq::Sender::Customer;
    const QString who = customer ? tr("Customer") : tr("Employee");
    const QString color = customer ? QStringLiteral("#0b6b68") : QStringLiteral("#1f1e23");
    // toHtmlEscaped: message text is never interpreted as markup.
    append(QStringLiteral("<p><b style='color:%1'>%2:</b> %3</p>")
               .arg(color, who.toHtmlEscaped(), m.text.toHtmlEscaped()));
}

void ConversationView::reloadAll()
{
    clear();
    for (const natiq::Message &m : m_manager->messages())
        appendMessage(m);
}
