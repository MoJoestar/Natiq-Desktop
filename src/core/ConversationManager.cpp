#include "ConversationManager.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QJsonObject>

namespace natiq {

QString ConversationManager::senderToString(Sender s)
{
    return s == Sender::Customer ? QStringLiteral("customer") : QStringLiteral("employee");
}

ConversationManager::ConversationManager(const QString &storagePath, QObject *parent)
    : QObject(parent), m_path(storagePath)
{
    QDir().mkpath(QFileInfo(m_path).absolutePath());
    load();
}

void ConversationManager::load()
{
    QFile f(m_path);
    if (!f.exists() || !f.open(QIODevice::ReadOnly))
        return;
    while (!f.atEnd()) {
        const QByteArray line = f.readLine().trimmed();
        if (line.isEmpty())
            continue;
        QJsonParseError err;
        const QJsonDocument doc = QJsonDocument::fromJson(line, &err);
        // A half-written last line (crash while writing) is simply ignored.
        if (err.error != QJsonParseError::NoError || !doc.isObject()) { ++m_skipped; continue; }
        const QJsonObject o = doc.object();
        const QString who = o.value(QStringLiteral("sender")).toString();
        if (who != QLatin1String("customer") && who != QLatin1String("employee")) { ++m_skipped; continue; }
        Message m;
        m.id = static_cast<qint64>(o.value(QStringLiteral("id")).toDouble());
        m.sender = who == QLatin1String("customer") ? Sender::Customer : Sender::Employee;
        m.text = o.value(QStringLiteral("text")).toString();
        m.time = QDateTime::fromString(o.value(QStringLiteral("time")).toString(), Qt::ISODateWithMs);
        if (m.id <= 0 || m.text.isEmpty()) { ++m_skipped; continue; }
        m_messages.append(m);
        m_nextId = qMax(m_nextId, m.id + 1);
    }
}

bool ConversationManager::appendToDisk(const Message &m)
{
    QFile f(m_path);
    if (!f.open(QIODevice::WriteOnly | QIODevice::Append))
        return false;
    QJsonObject o;
    o[QStringLiteral("id")] = static_cast<double>(m.id);
    o[QStringLiteral("sender")] = senderToString(m.sender);
    o[QStringLiteral("text")] = m.text;
    o[QStringLiteral("time")] = m.time.toString(Qt::ISODateWithMs);
    const QByteArray line = QJsonDocument(o).toJson(QJsonDocument::Compact) + '\n';
    const bool ok = f.write(line) == line.size() && f.flush();
    f.close();
    return ok;
}

bool ConversationManager::addMessage(Sender sender, const QString &text)
{
    const QString t = text.trimmed().left(kMaxTextLength);
    if (t.isEmpty())
        return false;
    Message m;
    m.id = m_nextId;
    m.sender = sender;
    m.text = t;
    m.time = QDateTime::currentDateTime();
    if (!appendToDisk(m))
        return false; // never show a message that was not saved
    ++m_nextId;
    m_messages.append(m);
    emit messageAdded(m);
    return true;
}

void ConversationManager::clear()
{
    QFile::remove(m_path);
    m_messages.clear();
    m_nextId = 1;
    emit cleared();
}

} // namespace natiq
