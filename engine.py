"""Evidence-linked selection and editable narration. All time units are seconds."""
from pathlib import Path
import subprocess, re, json, math, textwrap, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from imageio_ffmpeg import get_ffmpeg_exe

BASE = Path(__file__).resolve().parent
FF = get_ffmpeg_exe()
STYLES = {'suspense':'Look closer.', 'recap':'Here is the story.', 'fast':'Watch this!'}
PLATFORMS = {'TikTok': (5, 'quick and conversational'), 'Shorts': (6, 'clear and explanatory'),
             'Reels': (4, 'visual and concise')}

def run(*args):
    p = subprocess.run([FF,'-nostdin','-v','error','-y',*args],capture_output=True,timeout=240)
    if p.returncode:
        raise ValueError('媒体解码或合成失败：'+p.stderr.decode(errors='replace')[-250:])
    return p.stdout

def cues(s):
    def sec(t):
        a,b,c,d=map(int,re.split(r'[:,.]',t))
        return a*3600+b*60+c+d/1000
    ts=r'(\d{2}:\d{2}:\d{2}[,.]\d{3})'
    for block in re.split(r'\n\s*\n',s.replace('\r','').strip()):
        match=re.search(ts+r'\s*-->\s*'+ts+r'[^\n]*\n(.+)',block,re.S)
        if match:
            a,b,t=match.groups()
            if sec(b)>sec(a):
                yield sec(a),sec(b),re.sub(r'<[^>]*>','', ' '.join(t.split()))[:350]

def metrics(line, source):
    words=lambda s:set(re.findall(r"[a-z0-9']+",s.lower()))-set("a an the and in it is was are to of this for on".split())
    numbers=lambda s:set(re.findall(r"\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b",s.lower()))
    w=words(line)
    return dict(overlap=round(100*len(w&words(source))/max(1,len(w))),
                new_numbers=sorted(numbers(line)-numbers(source)))

def inspect(path, srt, platform):
    width=PLATFORMS[platform][0]
    raw=run('-protocol_whitelist','file,pipe','-f','mov','-i',path,'-t','601',
            '-vf','fps=3,scale=64:36,format=gray','-f','rawvideo','pipe:1')
    frames=np.frombuffer(raw,np.uint8).reshape(-1,36,64).astype('float32')
    if not 9<=len(frames)<=1800:
        raise ValueError('请选择 3 秒至 10 分钟的 MP4')
    subtitles=list(cues(srt))
    rows=[]
    for start in range(0,len(frames),width*3):
        group=frames[start:start+width*3]
        if len(group)<9: break
        a,b=start/3,(start+len(group))/3
        line=' '.join(t for x,y,t in subtitles if x<b and y>a)[:500]
        delta=np.abs(np.diff(group,axis=0)).mean(axis=(1,2))
        motion=float(delta.mean()+np.percentile(delta,85))
        hits=re.findall(r'\b(?:but|never|suddenly|finally|secret|lost|reveals?|warning|danger|last|why|escape|breaks?)\b|突然|真相|危险|最后|[!?？！]',line,re.I)
        rows.append(dict(id=len(rows),start=a,end=round(b,3),source=line,
                         text=min(100,len(hits)*25+min(25,len(line)//2)),raw=motion,hits=hits))
    mx=max(r['raw'] for r in rows) or 1
    for r in rows:
        r['visual']=round(100*r.pop('raw')/mx)
        r['blend']=round(.55*r['text']+.45*r['visual']) if subtitles else r['visual']
    return rows

def select(rows, strategy, seconds):
    n=max(1,round(seconds/(rows[0]['end']-rows[0]['start'])))
    return sorted(sorted(rows,key=lambda x:-x[strategy])[:n],key=lambda x:x['id'])

def draft(rows, platform, style, ai):
    output=[]
    for i,r in enumerate(rows):
        src=r['source']
        intro=STYLES[style]+' ' if i==0 else ''
        line=intro+' '.join(src.split()[:11]) if re.search('[a-zA-Z]',src) else ''
        mode='字幕摘录' if line else '待补写'
        if ai and src:
            from writer import generate
            candidate=generate(src,style,PLATFORMS[platform][1])
            if (3<=len(candidate.split())<=16 and re.fullmatch(r"[a-zA-Z0-9 ,.'!?;:’\-]+",candidate)
                and not re.search(r'(?i)\b(subtitle|paraphrase|rewrite|sentence|tone|assistant|voiceover)\b',candidate)
                and not metrics(candidate,src)['new_numbers']):
                line,mode=candidate,'Qwen'
            else:
                mode='模型未通过检查 · '+mode
        output.append(dict(**r,line=line,mode=mode,**metrics(line,src)))
    return output

def timecode(sec):
    t=round(sec*1000)
    return f'{t//3600000:02}:{t//60000%60:02}:{t//1000%60:02},{t%1000:03}'

def overlay(line, path):
    img=Image.new('RGBA',(540,960))
    d=ImageDraw.Draw(img)
    font=ImageFont.load_default(29)
    for name in ['arialbd.ttf','DejaVuSans-Bold.ttf']:
        try:
            font=ImageFont.truetype(name,27)
            break
        except OSError: pass
    lines=textwrap.wrap(line,25)
    while any(d.textlength(s,font=font)>460 for s in lines):
        lines=textwrap.wrap(line,max(map(len,lines))-1)
    for i,s in enumerate(lines):
        y=787-38*(len(lines)-1-i)
        w=d.textlength(s,font=font)/2
        d.rounded_rectangle((258-w,y-19,282+w,y+19),7,(7,11,22,222))
        d.text((270,y),s,font=font,anchor='mm',fill='white')
    img.save(path)

def render(directory, rows, voice):
    d=Path(directory)
    if not rows: raise ValueError('请至少选一段')
    for i,r in enumerate(rows):
        line=r['line'].strip()
        if not re.fullmatch(r"[ -~’“”–—]{1,140}",line) or len(line.split())>18:
            raise ValueError('每段请填 1–18 个英文单词，限 140 字符')
        r.update(metrics(line,r['source']))
        (d/f'{i}.txt').write_text(line,encoding='utf8')
        overlay(line,d/f'{i}.png')
    if voice:
        subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',
          """$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Speech
          $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
          $s.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female,
          [System.Speech.Synthesis.VoiceAge]::Adult,0,[cultureinfo]'en-US')
          $s.Rate=1
          foreach($i in 0..%d){ $s.SetOutputToWaveFile("$PWD\\$i.wav")
          $s.Speak([IO.File]::ReadAllText("$PWD\\$i.txt")); $s.SetOutputToNull() }
          $s.Dispose()"""%(len(rows)-1)],cwd=d,check=True,timeout=100)
    srt=[]
    total=0
    for i,r in enumerate(rows):
        length=round((r['end']-r['start'])*24)/24
        r.update(out_start=round(total,3),out_end=round(total+length,3))
        srt.append(f"{i+1}\n{timecode(total)} --> {timecode(total+length)}\n{r['line']}")
        total+=length
        args=['-ss',str(r['start']),'-f','mov','-i',d/'source.mp4','-i',d/f'{i}.png']
        audio='apad'
        if voice:
            with wave.open(str(d/f'{i}.wav')) as w:
                speed=max(1,w.getnframes()/w.getframerate()/(length-.18))
            if speed>1.65: raise ValueError(f'第 {i+1} 段配音过长，请精简文案')
            audio=f'atempo={speed},apad'
            args+=['-i',d/f'{i}.wav']
        else: args+=['-f','lavfi','-i','anullsrc']
        run(*args,'-filter_complex',
          '[0:v]fps=24,split[bg][fg];[bg]scale=540:960:force_original_aspect_ratio=increase,crop=540:960,boxblur=24:2,eq=brightness=-0.2[b];'
          '[fg]scale=540:960:force_original_aspect_ratio=decrease[f];[b][f]overlay=(W-w)/2:(H-h)/2,setsar=1[v];[v][1:v]overlay[out]',
          '-map','[out]','-map','2:a','-af',audio,'-ar','48000','-ac','1','-t',str(length),
          '-c:a','pcm_s16le','-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast',d/f'{i}.mkv')
    (d/'cuts.txt').write_text(''.join(f"file '{i}.mkv'\n" for i in range(len(rows))))
    run('-f','concat','-safe','1','-i',d/'cuts.txt','-c:v','copy','-c:a','aac','-movflags','+faststart',d/'clip.mp4')
    (d/'clip.srt').write_text('\n\n'.join(srt),encoding='utf8')
    (d/'timeline.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
