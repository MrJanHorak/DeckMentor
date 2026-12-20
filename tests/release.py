"""Verify staged files and reject ambiguous inputs without replacing anything."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from release_stage import stage


class ReleaseStage(unittest.TestCase):
    def test_staging_and_errors(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            first = root / "setup.exe"
            second = root / "source.zip"
            first.write_bytes(b"windows")
            second.write_bytes(b"source")
            output = root / "release"
            stage("0.1.0-beta.1", "a" * 40, [first, second], output)
            manifest = json.loads((output / "manifest.json").read_text())
            self.assertEqual(manifest["source_commit"], "a" * 40)
            for entry in manifest["files"]:
                data = (output / entry["name"]).read_bytes()
                self.assertEqual(hashlib.sha256(data).hexdigest(), entry["sha256"])
                self.assertEqual(len(data), entry["bytes"])
            before = (output / "manifest.json").read_bytes()
            with self.assertRaises(ValueError):
                stage("0.1.0", "a" * 40, [first], output)
            self.assertEqual((output / "manifest.json").read_bytes(), before)
            with self.assertRaises(ValueError):
                stage("0.1.0", "a" * 40, [first, first], root / "duplicate")
            with self.assertRaises(ValueError):
                stage("invalid", "a" * 40, [first], root / "invalid")
            self.assertFalse((root / "duplicate").exists())


if __name__ == "__main__":
    unittest.main()
