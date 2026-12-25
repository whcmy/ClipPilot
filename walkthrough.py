"""Render the Relay 09 benchmark explainer separately from the portfolio video."""
from PIL import Image, ImageDraw, ImageFont
import json
from engine import BASE,inspect,run
from pathlib import Path

out=BASE/'runs/walk'
out.mkdir(parents=True,exist_ok=True)
demo=BASE/'demo'
rows=inspect(demo/'relay.mp4',(demo/'relay.srt').read_text(),'TikTok')
cuts=json.loads((demo/'timeline.json').read_text(encoding='utf8'))
accent='#bca4ff'
gray='#ababba'
white='#f4f6ff'
for i in range(6):
    image=Image.new('RGB',(1280,720),'#101014')
    d=ImageDraw.Draw(image)
    def text(x,y,s,size=25,c=white,b=False):
        d.text((x,y),s,font=ImageFont.truetype('msyhbd.ttc' if b else 'msyh.ttc',size),fill=c)
    text(68,48,'ClipPilot    /    RELAY 09',23,accent,True)
    text(696,50,'0'+str(i+1)+'    /    06',18,gray)
    titles=['40 秒，剪出一个完整转折','画面和字幕，分别打分','先核对，再让 AI 开口','01    信号中断','02    重新连接','03    发现另一台探测器']
    text(68,131,titles[i],43,white,True)
    if i<3:
        a,b,c=[
          ('导入原创 MP4 和英文 SRT','选择 TikTok 预设与悬疑风格','每 5 秒一个窗口，按原片顺序保留 3 段。'),
          ('字幕线索 55%    +    画面变化 45%','原片 00:10    /    warning · lost · !',f'字幕 {rows[2]["text"]} 分，画面 {rows[2]["visual"]} 分，融合后 {rows[2]["blend"]} 分。'),
          ('快节奏草稿凭空加了 “third signal”','原句只有 “a second probe”','序数词检查触发回退，保留原句供编辑。')][i]
        text(68,245,a,29,accent)
        text(68,311,b,26)
        text(68,361,c,23,gray)
    else:
        r=cuts[i-3]
        text(68,236,'QWEN    /    SUSPENSE',20,accent,True)
        text(68,290,r['line'],28)
        text(68,365,f"原片 {int(r['start']):02}–{int(r['end']):02} 秒     →     成片 {int(r['out_start']):02}–{int(r['out_end']):02} 秒",23,gray)
    for k,r in enumerate(rows):
        x=68+91*k
        active=k in {cut["id"] for cut in cuts} and (i<3 or k==cuts[i-3]['id'])
        d.rounded_rectangle((x,480,x+81,557),8,fill=accent if active else '#25252f')
        text(x+14,490,'00:'+str(5*k).zfill(2),18,'#101014' if active else white)
        text(x+27,519,str(r['blend']),18,'#101014' if active else gray,True)
    text(68,618,'源时间码  /  融合分数' if i<3 else '导出    MP4   +   SRT   +   JSON',21,gray)
    image.save(out/f'{i}.png')
run('-framerate','1/5','-i',out/'%d.png','-i',demo/'relay.mp4','-i',demo/'clip.mp4',
    '-filter_complex','[0:v]fps=24[bg];[1:v]split=3[a][b][c];'
    '[a]trim=0:5,setpts=PTS-STARTPTS[a1];[b]trim=10:15,setpts=PTS-STARTPTS[b1];'
    '[c]trim=35:40,setpts=PTS-STARTPTS[c1];[a1][b1][c1][2:v]concat=n=4:v=1:a=0,scale=360:640[fg];'
    '[bg][fg]overlay=866:40[v];[2:a]adelay=15000:all=1[voice]',
    '-map','[v]','-map','[voice]','-t','30','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',
    '-movflags','+faststart',out/'relay-walkthrough.mp4')
run('-i',out/'relay-walkthrough.mp4','-vf','fps=1/5,scale=480:270,tile=2x3','-frames:v','1',out/'check.jpg')
