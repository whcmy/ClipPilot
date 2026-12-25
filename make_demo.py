"""Render original animated telemetry from a fictional probe."""
import math, random, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
from imageio_ffmpeg import get_ffmpeg_exe

story = [
 "A lone probe circles the silent moon.",
 "Dust floats beyond the solar panels.",
 "A red warning flashes. Signal lost!",
 "The probe drifts into the shadow.",
 "The last battery is almost empty.",
 "Suddenly a blue signal breaks through!",
 "The clock keeps ticking.",
 "The signal reveals a second probe.",
]
def stamp(t):
    return f'00:00:{t:02},000'
def render():
    rng = random.Random(5)
    stars = [(rng.randrange(580),rng.randrange(960),rng.choice([1,1,2])) for _ in range(180)]
    def probe(d,x,y,r,c):
        for side in [-1,1]:
            a=x+side*r
            b=x+side*r*3
            l,h=sorted([a,b])
            d.rectangle((l,y-r*.62,h,y+r*.62),'#1e4578',outline=c,width=2)
            for k in range(1,5):
                d.line((l+k*r*.4,y-r*.62,l+k*r*.4,y+r*.62),fill=c)
            d.line((l,y,h,y),fill=c)
        d.rounded_rectangle((x-r,y-r,x+r,y+r),r*.35,'#dededf',outline=c,width=3)
        d.ellipse((x-r*.7,y-r*.7,x+r*.7,y+r*.7),'#101730')
        d.ellipse((x-r*.35,y-r*.35,x+r*.35,y+r*.35),c)
        d.line((x,y-r,x+r*.5,y-1.7*r),fill='white',width=3)
        d.ellipse((x+r*.5-4,y-1.7*r-4,x+r*.5+4,y-1.7*r+4),c)
    p = subprocess.Popen([get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24',
        '-s','540x960','-r','24','-i','-','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','demo/relay.mp4'],stdin=subprocess.PIPE)
    for i,line in enumerate(story):
        c=['#79e4ff','#ffce89','#ff5b45','#9972ff','#ff924a','#3de6ff','#82a1ff','#74ffbd'][i]
        yy,xx=np.mgrid[:960,:540]
        rad=np.hypot(xx-140-i*39,yy-1240)
        grad=np.clip(1-np.hypot(xx-245,yy-485)/610,0,1)
        col=np.array(bytes_to_rgb(c))
        sky=np.array([6,10,29])+grad[...,None]**2*col*.24
        sky+=np.exp(-abs(rad-537)/24)[...,None]*col*.75
        sky[rad<535]=[11,17,39]
        bg=Image.fromarray(np.clip(sky,0,255).astype('uint8'))
        for j in range(120):
            im=bg.copy()
            d=ImageDraw.Draw(im)
            for x,y,r in stars:
                if y<700:
                    x=(x-j*(r*.3+i*.05))%580
                    d.ellipse((x,y,x+r,y+r),'#cddcff')
            t=j/120
            x=254+75*math.sin(i+t*2)
            y=465+65*math.cos(i+t*2)
            if i in (2,5,7):
                for k in range(4):
                    a=40+((t*360+k*90)%360)
                    d.ellipse((x-a,y-a,x+a,y+a),outline=c,width=3)
            if i==7:probe(d,390-t*65,300,23,c)
            probe(d,x,y,44+9*math.sin(i),c)
            font=lambda n:ImageFont.truetype("DejaVuSans.ttf",n) if Path("DejaVuSans.ttf").exists() else ImageFont.load_default(n)
            d.text((32,63),"RELAY   /   09",font=font(21),fill=c)
            d.text((32,108),["ORBIT","DUST","SIGNAL LOST","ECLIPSE","POWER  01%","INCOMING","WAIT","CONTACT"][i],font=font(47),fill='white')
            for k in range(42):
                h=5+(1+math.sin(k*.63+j*.09))*([6,5,28,3,10,34,4,20][i])
                d.line((42+k*11,633-h,42+k*11,633+h),fill=c,width=5)
            p.stdin.write(im.tobytes())
    p.stdin.close()
    assert p.wait()==0
    Path('demo/relay.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(i*5)} --> {stamp(i*5+5)}\n{s}' for i,s in enumerate(story)),encoding='utf8')

def bytes_to_rgb(c):
    return list(bytes.fromhex(c[1:]))
if __name__=='__main__':
    render()
