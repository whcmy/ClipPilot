"""Render Relay 09 with a desktop OpenGL 3.3 context. Run from the repo root."""
from pathlib import Path
from PIL import Image
import moderngl as gl
from imageio_ffmpeg import get_ffmpeg_exe
import subprocess, sys

ctx = gl.create_standalone_context(require=330)
shader = ctx.program(vertex_shader="""#version 330
void main() {
    vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position = vec4(p*2.-1.,0.,1.);
}""", fragment_shader=Path(__file__).with_name('relay.frag').read_text())
mesh = ctx.vertex_array(shader, [])
size = (1080,1920)
screen = ctx.simple_framebuffer(size, components=3)
screen.use()
shader['resolution'].value = size

def frame(shot, t):
    shader['shot'].value = shot
    shader['t'].value = t
    mesh.render(vertices=3)
    return screen.read(components=3,alignment=1)

if len(sys.argv) == 1:
    sheet = Image.new('RGB', (1080,960))
    for i in range(8):
        img = Image.frombytes('RGB',size,frame(i,.34)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        sheet.paste(img.resize((270,480)),((i%4)*270,(i//4)*480))
    Path('runs/frames').mkdir(parents=True,exist_ok=True)
    sheet.save('runs/frames/check.jpg',quality=95)
else:
    proc = subprocess.Popen([get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo',
        '-pix_fmt','rgb24','-s','1080x1920','-r','24','-i','-','-vf','vflip,scale=540:960:flags=lanczos',
        '-c:v','libx264','-pix_fmt','yuv420p','-preset','veryfast','-crf','17','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
    for shot in range(8):
        for j in range(120):
            proc.stdin.write(frame(shot,j/120))
        print(shot,flush=True)
    proc.stdin.close()
    sys.exit(proc.wait())
