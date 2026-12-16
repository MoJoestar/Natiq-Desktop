#pragma once
// Read-only transcript that follows a ConversationManager. Used by both windows.
#include <QTextBrowser>
#include "ConversationManager.h"

class ConversationView : public QTextBrowser {
    Q_OBJECT
public:
    ConversationView(natiq::ConversationManager *manager, int pointSize, QWidget *parent = nullptr);
private:
    void appendMessage(const natiq::Message &m);
    void reloadAll();
    natiq::ConversationManager *m_manager;
};
