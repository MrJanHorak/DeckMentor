import json
from pathlib import Path
import wave
import unittest
import xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
content=root/'content'

class Resources(unittest.TestCase):
    def test_music(self):
        tracks=json.loads((content/'tracks.json').read_text(encoding='utf8'))
        self.assertEqual(len(tracks),6)
        for i,track in enumerate(tracks):
            with wave.open(str(content/f'{i}.wav')) as w:
                self.assertAlmostEqual(w.getnframes()/w.getframerate()*track['bpm']/60,128,places=4)
                self.assertEqual(w.getsampwidth(),2)
                self.assertEqual(w.getnchannels(),1)
                for beat in range(0,128,32):
                    w.setpos(round(beat*60*w.getframerate()/track['bpm']))
                    self.assertTrue(any(w.readframes(240)))
    def test_lessons(self):
        lessons=json.loads((content/'lessons.json').read_text(encoding='utf8'))
        self.assertEqual(lessons['version'],1)
        rules=set('check left middle right playA playB pflB syncB lowB lowA bassB both manual tempo loop record stop phrase count align clean'.split())
        found=set()
        for course in lessons['courses']:
            self.assertTrue(course['name'] and course['steps'])
            for rule,action,hint in course['steps']:
                found.add(rule)
                self.assertTrue(action and hint)
        self.assertEqual(rules,found)
        self.assertEqual({f.text for f in ET.parse(content/'studio.qrc').findall('.//file')},
                         {p.name for p in content.iterdir() if p.suffix in ('.json','.wav')})

if __name__=='__main__':
    unittest.main()
