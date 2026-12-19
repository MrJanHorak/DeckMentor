"""Verify the portable archive using only Python's standard library."""
import io
from pathlib import Path
import re
import unittest
import zipfile

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'


class OfflinePackage(unittest.TestCase):
    def test_portable_studio(self):
        with zipfile.ZipFile(dist / 'DeckMentor-offline.zip') as bundle:
            self.assertEqual(set(bundle.namelist()), {
                'DeckMentor.html', 'Quick-start.txt', 'DeckMentor-source.zip'})
            self.assertIn(b'DeckMentor.html', bundle.read('Quick-start.txt'))
            self.assertEqual(bundle.read('Quick-start.txt'), (dist / 'Quick-start.txt').read_bytes())
            page = bundle.read('DeckMentor.html')
            self.assertEqual(page, (dist / 'DeckMentor.html').read_bytes())
            self.assertNotRegex(page, rb'@[a-z]+@')
            self.assertNotRegex(page, rb'<script[^>]+src=')
            source = bundle.read('DeckMentor-source.zip')
            self.assertEqual(source, (dist / 'DeckMentor-source.zip').read_bytes())
        with zipfile.ZipFile(io.BytesIO(source)) as archive:
            self.assertIsNone(archive.testzip())
            readme = archive.read('DeckMentor/README.md').decode()
            for image in re.findall(r'!\[.*?\]\((.*?)\)', readme):
                self.assertTrue(archive.read('DeckMentor/'+image).startswith(b'\x89PNG'))
            for path in ['LICENSE','LICENSE-Mixxx','web/review.js','tools/pack.py']:
                self.assertEqual(archive.read('DeckMentor/'+path), (root / path).read_bytes())


if __name__ == '__main__':
    unittest.main()
