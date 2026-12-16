#include "ConversationManager.h"
#include "LauncherWindow.h"

#include <QApplication>
#include <QDir>
#include <QStandardPaths>
#include <QTimer>

int main(int argc, char *argv[])
{
    QApplication app(argc, argv);
    QApplication::setApplicationName(QStringLiteral("Natiq"));
    QApplication::setOrganizationName(QStringLiteral("Natiq"));

    const QString dataDir = QStandardPaths::writableLocation(QStandardPaths::AppDataLocation);
    natiq::ConversationManager manager(QDir(dataDir).filePath(QStringLiteral("conversation.jsonl")));

    LauncherWindow launcher(&manager);
    launcher.show();

    // "Natiq.exe --smoke": start, show the window, quit after 0.5 s (used for automatic checks).
    if (app.arguments().contains(QStringLiteral("--smoke")))
        QTimer::singleShot(500, &app, &QApplication::quit);

    return app.exec();
}
