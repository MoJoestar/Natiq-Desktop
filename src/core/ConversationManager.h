#pragma once
// The one and only owner of the conversation. Windows are only views of it, so closing
// (or losing) a window never loses a message. Every message is appended to a file at once,
// so the conversation also survives a crash of the whole program.

#include <QDateTime>
#include <QList>
#include <QObject>
#include <QString>

namespace natiq {

enum class Sender { Customer, Employee };

struct Message {
    qint64 id = 0;
    Sender sender = Sender::Customer;
    QString text;
    QDateTime time;
};

class ConversationManager : public QObject {
    Q_OBJECT
public:
    static constexpr int kMaxTextLength = 2000;

    // storagePath: a file such as ".../conversation.jsonl" (one JSON message per line).
    explicit ConversationManager(const QString &storagePath, QObject *parent = nullptr);

    const QList<Message> &messages() const { return m_messages; }
    int skippedLinesOnLoad() const { return m_skipped; }
    QString storagePath() const { return m_path; }

    // Returns false (and adds nothing) when the text is empty or the file cannot be written.
    bool addMessage(Sender sender, const QString &text);
    // Ends the conversation: removes all messages and empties the file.
    void clear();

    static QString senderToString(Sender s);

signals:
    void messageAdded(const natiq::Message &message);
    void cleared();

private:
    void load();
    bool appendToDisk(const Message &m);

    QString m_path;
    QList<Message> m_messages;
    qint64 m_nextId = 1;
    int m_skipped = 0;
};

} // namespace natiq
