#include "register.h"

#include <QDir>
#include <QDirIterator>
#include <QQmlEngine>
#include <QTemporaryDir>
#include <QtQuickTest>

// Runs tests/integration with the real C++ services and an empty data directory.
class Setup : public QObject
{
    Q_OBJECT
public slots:
    void applicationAvailable()
    {
        const QString modules = qEnvironmentVariable("PAPERHUB_TEST_MODULE");
        if (!modules.isEmpty()) {
            QDir().mkpath(m_root.path() + "/modules");
            QDirIterator it(modules, QDir::Files | QDir::Hidden, QDirIterator::Subdirectories);
            while (it.hasNext()) {
                const QString from = it.next();
                const QString to = m_root.path() + "/modules/" + QDir(modules).relativeFilePath(from);
                QDir().mkpath(QFileInfo(to).absolutePath());
                QFile::copy(from, to);
            }
        }
        m_modules = new Modules(m_root.path(), this);
        registerHostTypes(new Host(false, this), new EpaperDisplay(this), new Input(this), new Power(this), m_modules, new Prefs(m_root.path(), this));
    }
    void qmlEngineAvailable(QQmlEngine *engine) { engine->addImportPath(qEnvironmentVariable("PAPERHUB_TEST_UI")); }

private:
    QTemporaryDir m_root;
    Modules *m_modules = nullptr;
};

QUICK_TEST_MAIN_WITH_SETUP(paperhub, Setup)
#include "tst_ui.moc"