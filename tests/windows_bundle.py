"""Launch the installed GUI executable without an interactive Windows desktop."""
import ctypes
import os
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1] / 'dist/DeckMentor'
root = Path(os.environ.get("DM_INSTALL_TEST", root))
for name in ('mixxx.exe', 'Qt6Core.dll', 'Qt6Widgets.dll', 'Qt6Sql.dll',
             'controllers/Pioneer-DDJ-SB.midi.xml', 'platforms/qwindows.dll',
             'sqldrivers/qsqlite.dll'):
    if not (root / name).is_file():
        raise SystemExit(f'Missing Windows component: {name}')

# Disable OS loader error dialogs. Qt's Windows GUI fallback for --version is
# also modal unless the process has redirected output or a console.
ctypes.windll.kernel32.SetErrorMode(0x0001 | 0x0002)
env = dict(os.environ, QT_COMMAND_LINE_PARSER_NO_GUI_MESSAGE_BOXES='1',
           PATH=os.pathsep.join([os.environ['SystemRoot'] + r'\System32', os.environ['SystemRoot']]))
app = subprocess.run([root / 'mixxx.exe', '--version'], cwd=root, env=env,
                     capture_output=True, timeout=60)
output = (app.stdout + app.stderr).decode('utf-8', 'replace')
print(output)
if app.returncode or '2.5.7' not in output:
    raise SystemExit(f'Windows version check failed with code {app.returncode:#x}')
