"""Validate Apple silicon build orchestration on other platforms."""
from pathlib import Path
import importlib.util
import os
import tempfile
import unittest
from unittest.mock import patch

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('mac',root/'tools/macos_arm64.py')
mac = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mac)


class MacBuild(unittest.TestCase):
    def test_pins(self):
        path = root/'vendor/mixxx-2.5.7/tools/macos_buildenv.sh'
        if not path.exists():
            self.skipTest('Run tools/prepare.py to verify against upstream')
        source = path.read_text()
        for value in [mac.SDK,mac.TRIPLET,mac.DIGEST]:
            self.assertIn(value,source)

    def test_wrong_host_stops_before_download(self):
        with patch.object(mac.platform,'machine',return_value='x86_64'), self.assertRaises(SystemExit):
            mac.main()

    def test_assembly(self):
        commands=[]
        def mock_run(*cmd):
            commands.append(cmd)
            if cmd[0]=='cmake' and cmd[1]=='--install':
                mapping=Path(cmd[-1])/'DeckMentor.app/Contents/Resources/controllers/Pioneer-DDJ-SB.midi.xml'
                mapping.parent.mkdir(parents=True)
                mapping.touch()
            if cmd[0]=='ditto':
                cmd[-1].touch()
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ), \
                patch.object(mac,'ROOT',Path(tmp)), patch.object(mac,'run',mock_run), \
                patch.object(mac,'dependencies',return_value=Path(tmp)), \
                patch.object(mac.sys,'platform','darwin'), patch.object(mac.platform,'machine',return_value='arm64'), \
                patch.object(mac.subprocess,'run') as launch:
            mac.main()
            self.assertIn('-DCMAKE_OSX_ARCHITECTURES=arm64',commands[0])
            self.assertIn(('lipo',launch.call_args.args[0][0],'-verify_arch','arm64'),commands)
            self.assertEqual(os.environ['VCPKG_TARGET_TRIPLET'],mac.TRIPLET)
            self.assertTrue((Path(tmp)/'dist/DeckMentor-macOS-arm64.zip').exists())
            launch.assert_called_once()

if __name__=='__main__':
    unittest.main()
