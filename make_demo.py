"""Optional rebuild of the included animated short, using ModernGL."""
from pathlib import Path
import subprocess
import sys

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
    subprocess.run([sys.executable,'art/render.py','demo/relay.mp4'], check=True)
    from engine import run
    run('-ss','0','-i','demo/relay.mp4','-frames:v','1','-q:v','2','web/relay.jpg')
    Path('demo/relay.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(i*5)} --> {stamp(i*5+5)}\n{s}' for i,s in enumerate(story)),encoding='utf8')


if __name__=='__main__':
    render()
