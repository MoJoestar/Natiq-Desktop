#include "ConversationManager.h"

#include <QFile>
#include <QSignalSpy>
#include <QTemporaryDir>
#include <QtTest>

using namespace natiq;

class TestConversation : public QObject {
    Q_OBJECT
private slots:
    void addAndRead()
    {
        QTemporaryDir dir;
        ConversationManager m(dir.filePath("c.jsonl"));
        QSignalSpy spy(&m, &ConversationManager::messageAdded);
        QVERIFY(m.addMessage(Sender::Customer, "hello"));
        QVERIFY(m.addMessage(Sender::Employee, "  how can I help?  "));
        QCOMPARE(m.messages().size(), 2);
        QCOMPARE(m.messages()[1].text, QString("how can I help?")); // trimmed
        QVERIFY(m.messages()[1].id > m.messages()[0].id);
        QCOMPARE(spy.count(), 2);
    }
    void rejectsEmpty()
    {
        QTemporaryDir dir;
        ConversationManager m(dir.filePath("c.jsonl"));
        QVERIFY(!m.addMessage(Sender::Customer, "   "));
        QCOMPARE(m.messages().size(), 0);
    }
    void survivesRestartAndArabic()
    {
        QTemporaryDir dir;
        const QString path = dir.filePath("c.jsonl");
        const QString arabic = QString::fromUtf8("أريد تجديد رخصتي");
        {
            ConversationManager m(path);
            m.addMessage(Sender::Customer, arabic);
            m.addMessage(Sender::Employee, "ok");
        } // "program closed"
        ConversationManager again(path);
        QCOMPARE(again.messages().size(), 2);
        QCOMPARE(again.messages()[0].text, arabic);
        QCOMPARE(again.messages()[0].sender, Sender::Customer);
        again.addMessage(Sender::Customer, "next");
        QCOMPARE(again.messages()[2].id, qint64(3)); // ids continue, never repeat
    }
    void ignoresHalfWrittenLastLine()
    {
        QTemporaryDir dir;
        const QString path = dir.filePath("c.jsonl");
        { ConversationManager m(path); m.addMessage(Sender::Customer, "kept"); }
        QFile f(path);
        QVERIFY(f.open(QIODevice::WriteOnly | QIODevice::Append));
        f.write("{\"id\":2,\"sender\":\"emp"); // simulated crash in the middle of a write
        f.close();
        ConversationManager again(path);
        QCOMPARE(again.messages().size(), 1);
        QCOMPARE(again.skippedLinesOnLoad(), 1);
    }
    void clearEmptiesFile()
    {
        QTemporaryDir dir;
        const QString path = dir.filePath("c.jsonl");
        ConversationManager m(path);
        m.addMessage(Sender::Customer, "x");
        QSignalSpy spy(&m, &ConversationManager::cleared);
        m.clear();
        QCOMPARE(spy.count(), 1);
        QVERIFY(!QFile::exists(path));
        ConversationManager again(path);
        QCOMPARE(again.messages().size(), 0);
    }
    void unwritablePathAddsNothing()
    {
        ConversationManager m("/proc/natiq-cannot-write/c.jsonl");
        QVERIFY(!m.addMessage(Sender::Customer, "x"));
        QCOMPARE(m.messages().size(), 0);
    }
};

QTEST_APPLESS_MAIN(TestConversation)
#include "test_conversation.moc"
