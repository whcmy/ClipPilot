from flask import Flask, request, send_file, abort
from pathlib import Path
from threading import Lock
import json, os, re, shutil, uuid
from engine import BASE, PLATFORMS, STYLES, inspect, select, draft, render

app=Flask(__name__,static_folder='web')
app.config.update(MAX_CONTENT_LENGTH=300*1024**2,TRUSTED_HOSTS=['localhost','127.0.0.1'])
cache=BASE/'runs'
cache.mkdir(exist_ok=True)
gate=Lock()

@app.before_request
def same_site():
    if request.method=='POST' and request.headers.get('X-ClipPilot')!='studio':
        abort(403)

@app.errorhandler(ValueError)
def bad(e):
    return {'error':str(e)},400

@app.errorhandler(413)
def large(e):
    return {'error':'上传总量限制 300 MB'},413

@app.get('/')
def home():
    return app.send_static_file('index.html')

@app.get('/sample')
def sample():
    return send_file(BASE/'demo/relay.mp4')

@app.get('/config')
def config():
    return {'voice':os.name=='nt','ai':(BASE/'models/qwen.onnx').exists()}

@app.post('/analyze')
def analyze():
    f=request.form
    platform=f['platform']
    strategy=f['strategy']
    style=f['style']
    ai=f.get('ai')=='1'
    duration=int(f['duration'])
    if platform not in PLATFORMS or strategy not in ['text','visual','blend'] or style not in STYLES or duration not in (15,30,60):
        abort(400)
    ident=uuid.uuid4().hex
    d=cache/ident
    d.mkdir()
    try:
        if 'video' in request.files:
            request.files['video'].save(d/'source.mp4')
            srt=request.files['srt'].stream.read(500000).decode('utf-8-sig') if 'srt' in request.files else ''
        else:
            shutil.copyfile(BASE/'demo/relay.mp4',d/'source.mp4')
            srt=(BASE/'demo/relay.srt').read_text(encoding='utf8')
        with gate:
            rows=inspect(d/'source.mp4',srt,platform)
            if strategy=='text' and not any(x['source'] for x in rows):
                raise ValueError('字幕策略需要有时间重叠的 UTF-8 SRT')
            picks=select(rows,strategy,duration)
            if ai and not config()['ai']:
                raise ValueError('请先下载模型，或关闭 AI 改写')
            context=' '.join(dict.fromkeys(r['source'] for r in rows if r['source']))
            summary=''
            if ai and context:
                from writer import generate
                summary=generate(context[:1800],'summary','')
            script=draft(picks,platform,style,ai)
        data=dict(summary=summary,id=ident,rows=rows,script=script,platform=platform,strategy=strategy,style=style)
        (d/'plan.json').write_text(json.dumps(data),encoding='utf8')
        return data
    except Exception:
        shutil.rmtree(d,ignore_errors=True)
        raise

def folder(key):
    if not re.fullmatch('[0-9a-f]{32}',key) or not (cache/key/'plan.json').is_file():
        abort(404)
    return cache/key

@app.post('/render/<key>')
def export(key):
    d=folder(key)
    data=json.loads((d/'plan.json').read_text(encoding='utf8'))
    items=request.json['items']
    if len(items)>16 or len({x['id'] for x in items})!=len(items):
        abort(400)
    rows=[]
    for item in items:
        i=item['id']
        if type(i)!=int or not 0<=i<len(data['rows']): abort(400)
        orig=next((x for x in data['script'] if x['id']==i),{})
        line=item['line']
        mode=orig['mode'] if orig.get('line')==line else '编辑稿'
        rows.append(dict(**data['rows'][i],line=line,mode=mode))
    with gate:
        render(d,rows,request.json.get('voice',False))
    return {'count':len(rows)}

@app.get('/file/<key>/<name>')
def file(key,name):
    if name not in ['clip.mp4','clip.srt','timeline.json','plan.json']: abort(404)
    return send_file(folder(key)/name,as_attachment=name!='clip.mp4',max_age=0)

if __name__=='__main__':
    from waitress import serve
    print('ClipPilot http://127.0.0.1:7864',flush=True)
    serve(app,host='127.0.0.1',port=7864,max_request_body_size=301*1024**2)
