import unittest
import tempfile
from pathlib import Path
from unittest.mock import patch
from engine import cues,metrics,timecode,inspect,select,BASE,draft
from app import app

class StudioTest(unittest.TestCase):
    def test_srt(self):
        self.assertEqual(list(cues('1\r\n00:00:11,500 --> 00:00:14.000\r\n<b>Test</b>')) ,[(11.5,14,'Test')])
        self.assertEqual(timecode(61.5),'00:01:01,500')
    def test_hallucination(self):
        src='The signal reveals a second probe.'
        self.assertEqual(metrics('A third signal!',src)['new_numbers'],['third'])
        with patch('writer.generate',return_value='A third signal!'):
            self.assertIn('字幕摘录',draft([dict(source=src)],'TikTok','fast',True)[0]['mode'])
    def test_order(self):
        rows=inspect(BASE/'demo/relay.mp4',(BASE/'demo/relay.srt').read_text(),'TikTok')
        self.assertEqual([r['id'] for r in select(rows,'blend',15)],[2,5,7])
    def test_export(self):
        h={'X-ClipPilot':'studio'}
        with tempfile.TemporaryDirectory() as td,patch('app.cache',Path(td)),app.test_client() as c:
            self.assertEqual(c.post('/analyze').status_code,403)
            with open(BASE/'demo/relay.mp4','rb') as v,open(BASE/'demo/relay.srt','rb') as s:
                d=c.post('/analyze',headers=h,data=dict(video=v,srt=s,platform='Reels',duration=15,style='fast',strategy='blend')).get_json()
            url='/render/'+d['id']
            self.assertEqual(c.post(url,headers=h,json={'items':[]}).status_code,400)
            r=c.post(url,headers=h,json={'items':[dict(id=1,line='Watch this!')]})
            self.assertEqual(r.status_code,200)
            with c.get('/file/'+d['id']+'/timeline.json') as result:
                self.assertEqual(result.get_json()[0]['out_end'],4)
            self.assertEqual(c.get('/file/'+d['id']+'/source.mp4').status_code,404)

if __name__=='__main__': unittest.main()
