const $=id=>document.getElementById(id), player=$('preview')
let data, selected=new Map(), original='/sample', busy=false, revision=0
const node=(tag,text,cl='')=>{let e=document.createElement(tag);e.textContent=text;e.className=cl;return e}
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
function showSource(){
 if(player.getAttribute('src')!==original)player.src=original
 $('back').hidden=true;$('screen').textContent='原始素材'
}
$('back').onclick=showSource
function invalidate(){
 revision++; $('files').replaceChildren(); showSource()
}
function reset(){
 invalidate(); $('summary').hidden=true; data=null; selected.clear(); $('cards').replaceChildren();$('track').replaceChildren()
 $('total').textContent='';$('export').disabled=true;$('status').textContent='点击「重新选段」应用设置'
}
$('video').onchange=()=>{
 const f=$('video').files[0];if(!f)return
 if(original.startsWith('blob:'))URL.revokeObjectURL(original)
 original=URL.createObjectURL(f); $('name').textContent=f.name
 $('srt').value='';$('details').textContent='请导入对应的 UTF-8 SRT，或手动填写英文稿';reset()
}
$('srt').onchange=()=>{
 if(!$('video').files[0]){$('srt').value='';$('status').textContent='请先导入 MP4';return}
 $('details').textContent=$('srt').files[0]?.name||'无字幕';reset()
}
for(let id of ['platform','strategy','style','duration','ai'])$(id).onchange=reset
$('voice').onchange=invalidate
function draw(){
 const track=$('track'),cards=$('cards')
 track.replaceChildren();cards.replaceChildren()
 let duration=0
 for(let r of data.rows){
   let active=selected.has(r.id)
   let b=node('button',clock(r.start),active?'on':'')
   b.append(node('br',''),document.createTextNode(r[data.strategy]+' 分'))
   b.title='字幕 '+r.text+' / 画面 '+r.visual+' · '+r.source
   b.onclick=()=>{invalidate();if(active)selected.delete(r.id);else selected.set(r.id,r);draw()}
   track.append(b)
   if(!active)continue
   let s=selected.get(r.id)
   duration+=r.end-r.start
   const card=node('div',''),head=node('div','','line'),seek=node('button','▶ '+clock(r.start)+' – '+clock(r.end),'seek')
   seek.onclick=()=>{showSource();player.currentTime=r.start;player.play()}
   const badge=node('small','')
   head.append(seek,badge)
   const input=node('input','');input.type='text';input.maxLength=140;input.placeholder='填写英文旁白';input.value=s.line??r.source.slice(0,140)
   const update=()=>{
     s.line=input.value
     let words=t=>new Set((t.toLowerCase().match(/[a-z0-9']+/g)||[]).filter(w=>!('a an the and in it is was are to of this for on'.split(' ').includes(w))))
     let src=words(r.source),out=words(s.line),hit=[...out].filter(x=>src.has(x)).length
     const nums=t=>t.toLowerCase().match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/g)||[]
     let warn=nums(s.line).some(x=>!nums(r.source).includes(x))
     badge.textContent=(s.mode||'编辑稿')+' · '+(warn?'新增数字，请核对':'词汇重合 '+Math.round(hit*100/Math.max(1,out.size))+'%')
   }
   input.oninput=()=>{s.mode='编辑稿';invalidate();update()};update()
   card.append(head,node('p',r.source||'无对应字幕'),input);cards.append(card)
 }
 $('total').textContent=selected.size+' 段 / '+Math.round(duration)+' s'
 $('export').disabled=busy||!selected.size
}
async function task(url,body,json=false){
 busy=true;const rev=revision
 document.querySelectorAll('button,input,select').forEach(x=>{if(!x.disabled){x.disabled=true;x.dataset.lock=1}})
 $('status').textContent=json?'配音与视频合成中…':'正在分析画面与字幕…'
 try{
  const headers={'X-ClipPilot':'studio'}
  if(json)headers['Content-Type']='application/json'
  const res=await fetch(url,{method:'POST',headers,body})
  let val=await res.json().catch(()=>({error:'处理失败，请检查素材、模型或本机语音支持'}))
  if(val.error||!res.ok)throw Error(val.error||'请求失败')
  if(rev!==revision)return
  $('status').textContent=json?'已导出 · 540 × 960':'选段完成，可编辑英文稿'
  return val
 }catch(e){$('status').textContent=e.message}
 finally{busy=false;document.querySelectorAll('[data-lock]').forEach(x=>{x.disabled=false;delete x.dataset.lock})}
}
$('analyze').onclick=async()=>{
 reset()
 let fd=new FormData()
 for(let k of ['platform','duration','style','strategy'])fd.set(k,$(k).value)
 for(let k of ['video','srt'])if($(k).files[0])fd.set(k,$(k).files[0])
 fd.set('ai',$('ai').checked?'1':'0')
 data=await task('/analyze',fd)
 if(data){$('summary').hidden=!data.summary;$('story').textContent=data.summary;selected=new Map(data.script.map(x=>[x.id,x]));draw()}
}
$('export').onclick=async()=>{
 invalidate()
 let items=[...selected.values()].sort((a,b)=>a.id-b.id).map(({id,line})=>({id,line}))
 if(!await task('/render/'+data.id,JSON.stringify({items,voice:$('voice').checked}),true))return
 let root='/file/'+data.id+'/',stamp='?v='+Date.now()
 player.src=root+'clip.mp4'+stamp;$('back').hidden=false;$('screen').textContent='成片预览'
 for(let [f,l] of [['clip.mp4','下载 MP4'],['clip.srt','字幕 SRT'],['timeline.json','时间轴 JSON'],['plan.json','分析记录']]){
 let a=node('a',l);a.href=root+f+stamp;a.download=f;$('files').append(a)}
}
fetch('/config').then(r=>r.json()).then(c=>{
 $('voice').checked=c.voice;$('voice').disabled=!c.voice
 $('ai').disabled=!c.ai;$('check').textContent=c.ai?'':'· 模型未安装'
 $('analyze').click()
})
