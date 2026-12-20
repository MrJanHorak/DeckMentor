"""Prepare a reproducible source tree without vendoring the entire upstream history."""
from pathlib import Path
import hashlib
import tarfile
import urllib.request

root = Path(__file__).resolve().parents[1]
vendor = root / 'vendor'
vendor.mkdir(exist_ok=True)
version = '2.5.7'
source = vendor / ('mixxx-' + version)
archive = vendor / (source.name + '.tar.gz')
if not archive.exists():
    urllib.request.urlretrieve('https://codeload.github.com/mixxxdj/mixxx/tar.gz/refs/tags/' + version, archive)
if hashlib.sha256(archive.read_bytes()).hexdigest() != 'b70adc81666ca000e1c9b3bdf1e10cb003f92f72671cd828cb87fe628404cf5d':
    raise SystemExit('Archive SHA256 mismatch. Check ' + str(archive))
if not source.exists():
    with tarfile.open(archive) as tar:
        tar.extractall(vendor, filter='data')


def inject(file, anchor, extra):
    path = source / file
    data = path.read_text(encoding='utf8')
    if extra in data:
        return
    if data.count(anchor) != 1:
        raise RuntimeError('Unexpected upstream revision in ' + file)
    path.write_text(data.replace(anchor, anchor + extra), encoding='utf8')


inject("src/preferences/upgrade.cpp", "    if (pre170Config->exists()", " && !CmdlineArgs::Instance().getSettingsPathSet()")
inject('src/util/cmdlineargs.cpp', '    parser.addOption(settingsPath);', """
    // DeckMentor never migrates the normal Mixxx library.
    m_settingsPath = QDir::homePath() + QStringLiteral("/.deckmentor/");
    m_settingsPathSet = true;""")
inject("src/mixxxmainwindow.cpp", "    QString appTitle = VersionStore::applicationName();", "\n    appTitle.prepend(QStringLiteral(\"DeckMentor · \"));")
inject('src/main.cpp', '#include "mixxxmainwindow.h"', '\n#include "mentor.h"')
inject('src/main.cpp', '            mainWindow.show();', """
            Mentor mentor(&mainWindow, pCoreServices);
            mentor.openStudio();""")
inject('CMakeLists.txt', 'target_sources(mixxx PRIVATE res/mixxx.qrc)', """
set(DM_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/../.." CACHE PATH "DeckMentor sources")
target_include_directories(mixxx PRIVATE "${DM_ROOT}/src")
target_sources(mixxx PRIVATE "${DM_ROOT}/src/mentor.cpp" "${DM_ROOT}/content/studio.qrc")
target_link_libraries(mixxx PRIVATE Qt6::Sql)
add_executable(mentor-test EXCLUDE_FROM_ALL "${DM_ROOT}/tests/coach.cpp")
target_link_libraries(mentor-test PRIVATE Qt6::Core)
if(MSVC)
  target_compile_options(mentor-test PRIVATE /UNDEBUG)
else()
  target_compile_options(mentor-test PRIVATE -UNDEBUG)
endif()
""")

# Some environments (e.g. Linux without a USB bus) cannot initialize libusb.
# The upstream bulk enumerator assumes success. MIDI and the GUI can still run.
bulk = 'src/controllers/bulk/bulkenumerator.cpp'
inject(bulk, '    qDebug() << "Scanning USB Bulk devices:";', """
    if (!m_context) {
        return {};
    }""")
inject(bulk, '    ssize_t cnt = libusb_get_device_list(m_context, &list);', """
    if (cnt < 0) {
        return {};
    }""")
inject(bulk, '    qDebug() << "Deleting USB Bulk devices...";', """
    if (!m_context) {
        return;
    }""")
# Route original SB short messages before learning or mapped actions.
midi = 'src/controllers/midi/midicontroller.cpp'
inject(midi, '#include "controllers/midi/midicontroller.h"',
       '\n#include "../../../../../src/sbcheck.h"')
inject(midi, '    MidiKey mappingKey(status, control);', """
    if (dm::sbCheck.intercept(getName(), status, control, value)) {
        return;
    }""")
print(source)
