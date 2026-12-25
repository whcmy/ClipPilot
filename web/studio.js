const $ = id => document.getElementById(id)
const player = $('preview')
const modal = $('modal')
const pad = n => String(n).padStart(2, '0')
const clock = t => pad(Math.floor(t / 60)) + ':' + pad(Math.floor(t % 60))
function node(tag, text = '', cls = '') {
  const element = document.createElement(tag)
  element.textContent = text
  element.className = cls
  return element
}

// One stroke grid for player, toolbar and timeline controls.
const paths = {
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14M12 17h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5M12 7h.01',
  import:'M12 3v12m-5-7 5-5 5 5M4 14v5q0 2 2 2h12q2 0 2-2v-5',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  reset:'M3 5v6h6M3.5 10a8.5 8.5 0 1 1 1.8 8',
  down:'m6 9 6 6 6-6',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4M12 14l3-4',
  mic:'M9 6a3 3 0 1 1 6 0v6a3 3 0 0 1-6 0zM5 11v1a7 7 0 1 0 14 0v-1M12 19v3',
  spark:'M10 4q.7 8 8 9-7.3 1-8 9-1-8-8-9 7-1 8-9ZM18 2v6m-3-3h6',
  wave:'M2 10v4m4-8v12m4-15v18m4-13v8m4-11v14m4-9v4',
  monitor:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M8 21h8M12 17v4',
  portrait:'M7 2h10q1 0 1 1v18q0 1-1 1H7q-1 0-1-1V3q0-1 1-1',
  play:'M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1Z',
  pause:'M6 4h4v16H6zM14 4h4v16h-4z',
  prev:'M5 5h2v14H5zM19 5 9 12l10 7z',
  next:'M17 5h2v14h-2zM5 5l10 7-10 7z',
  volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  full:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  fit:'M8 5H3v14h5M16 5h5v14h-5M7 12h10m-3-3 3 3-3 3m-4-6-3 3 3 3',
  note:'M5 3h10l5 5v13H5zM14 3v6h6M9 12h7m-7 4h5',
  film:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M8 4v16M16 4v16M3 9h5m-5 6h5m8-6h5m-5 6h5',
  minus:'M5 12h14', plus:'M5 12h14M12 5v14', close:'m6 6 12 12M6 18 18 6',
  pencil:'m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  check:'m5 12 5 5L20 6',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  loader:'M21 12a9 9 0 1 1-9-9',
  TikTok:'M14 2h3q0 4 5 5v4q-3-.2-5-2v7a7 7 0 1 1-8-7v4a3.3 3.3 0 1 0 4 3V2z',
  Shorts:'M13.7 1.8a4 4 0 0 1 4 7l-2.5 1.4q4 .6 4.1 4.2 0 2.6-2.1 3.9l-7.3 4a4 4 0 0 1-4-7l2.5-1.4q-4-.6-4-4.3 0-2.6 2.1-3.7ZM10 8.9v6.2l5.2-3.1z',
  Reels:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5M3 9h18M7 3l4 6m2-6 4 6M10 12l5 3-5 3Z'
}
function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  const solid = ['play','pause','prev','next','TikTok','Shorts'].includes(key)
  const path = document.createElementNS(svg.namespaceURI,'path')
  const attrs = { d:paths[key], fill:solid?'currentColor':'none', 'fill-rule':'evenodd',
    stroke:solid?'none':'currentColor', 'stroke-linecap':'round','stroke-linejoin':'round' }
  Object.entries(attrs).forEach(([k,v])=>path.setAttribute(k,v))
  svg.append(path)
  return svg
}
document.querySelectorAll('[data-icon]').forEach(el=>el.prepend(icon(el.dataset.icon)))
function setIcon(id, key, label) {
  $(id).replaceChildren(icon(key))
  $(id).title = label
  $(id).setAttribute('aria-label',label)
}
let noticeTimer
function notify(text,error=false) {
  clearTimeout(noticeTimer)
  $('notice').hidden = !text
  $('notice').textContent = text
  $('notice').className = error ? 'error' : ''
  noticeTimer = setTimeout(()=>$('notice').hidden=true, error?6000:3000)
}
function openDialog(id,title) {
  for(const div of modal.children) if(div.id) div.hidden = div.id !== id
  $('dialogTitle').textContent = title
  if(!modal.open) modal.showModal()
}
$('close').onclick = $('cancel').onclick = ()=>modal.close()
$('help').onclick = $('timelineHelp').onclick = ()=>openDialog('guide','剪辑指南')
$('summary').onclick = ()=>openDialog('plot','Qwen 剧情草稿')
let plan, source='/sample', movie, captions, result, busy=false, edited=false
let selected=new Set(), drafts=new Map(), thumbnails=new Map(), playingOutput=false
let clipStop=null, currentRow, thumbDecoder
const ordered = ()=>plan.rows.filter(row=>selected.has(row.id))
const duration = ()=>ordered().reduce((sum,r)=>sum+r.end-r.start,0)
function discardCheck(fn) {
  if(!edited) return fn()
  openDialog('confirm','替换当前编辑？')
  $('replace').onclick=()=>{modal.close();fn()}
}

// The video time is local to the active player. The ruler always addresses the source.
function sourceTime() {
  if(!playingOutput) return player.currentTime
  let remaining=player.currentTime
  for(const row of ordered()){
    if(remaining<row.end-row.start) return row.start+remaining
    remaining-=row.end-row.start
  }
  return ordered().at(-1)?.end || 0
}
function showVideo(output=false) {
  clipStop=null
  const url=output ? result+'clip.mp4?v='+exportedAt : source
  playingOutput=output
  if(player.getAttribute('src')!==url) {
    player.poster=url==='/sample'?'/web/relay.jpg':''
    player.src=url
  }
  $('screen').replaceChildren(icon('monitor'),output?'成片预览':'原片预览')
  $('back').hidden=!output
  $('viewClip').hidden=output||!result
  refreshTime()
}
function invalidate() {
  result=null
  $('viewClip').hidden=true
  $('export').replaceChildren(icon('export'),'导出视频')
  if(playingOutput) showVideo()
}
function seekSource(t, stop=null) {
  const resume=!player.paused
  if(playingOutput) showVideo()
  player.currentTime=t
  clipStop=stop
  if(stop!==null||resume) play()
  refreshTime()
}
function play() {
  player.play().catch(err=>{if(err.name!=='AbortError')notify('视频无法播放，请使用浏览器支持的 MP4。',true)})
}
function togglePlay(){
  if(player.paused) play()
  else player.pause()
}
function step(direction) {
  if(!plan) return
  let at=0
  const cuts=playingOutput ? ordered().map(r=>{const start=at;at+=r.end-r.start;return start}) : plan.rows.map(r=>r.start)
  const now=player.currentTime
  const pos=direction>0 ? cuts.find(t=>t>now+.05)??0 : cuts.slice().reverse().find(t=>t<now-.3)??0
  clipStop=null
  player.currentTime=pos
}
$('back').onclick=()=>showVideo()
$('viewClip').onclick=()=>showVideo(true)
$('play').onclick=player.onclick=togglePlay
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
$('volume').onclick=()=>{player.muted=!player.muted}
player.onvolumechange=()=>setIcon('volume',player.muted?'mute':'volume',player.muted?'取消静音':'静音')
$('full').onclick=()=>{
  if(player.requestFullscreen) player.requestFullscreen().catch(()=>notify('当前浏览器不支持全屏'))
  else player.webkitEnterFullscreen?.()
}
document.addEventListener('fullscreenchange',()=>{player.controls=document.fullscreenElement===player})
document.addEventListener('keydown', e=>{
  if(modal.open||e.target.closest('textarea,select,input,button,a')||e.code!=='Space')return
  e.preventDefault()
  if(!e.repeat) togglePlay()
})
function range(el) {
  el.style.setProperty('--progress',100*(el.value-el.min)/(el.max-el.min)+'%')
}
$('scrub').oninput=e=>{clipStop=null;player.currentTime=+e.target.value;refreshTime()}
player.onloadedmetadata=()=>{
  const gcd=(a,b)=>b?gcd(b,a%b):a
  const w=player.videoWidth,h=player.videoHeight,div=gcd(w,h)
  if(div) $('ratio').replaceChildren(icon('portrait'),w/div+':'+h/div)
  player.style.aspectRatio=w+' / '+h
  refreshTime()
}
function refreshTime() {
  const t=player.currentTime
  const total=Number.isFinite(player.duration)?player.duration:40
  $('now').textContent=clock(t)
  $('end').textContent=clock(Math.round(total))
  $('scrub').max=total
  $('scrub').value=t
  range($('scrub'))
  if(!plan) return
  const src=sourceTime()
  const r=plan.rows.find(x=>src>=x.start&&src<x.end)
  if(currentRow!==r?.id) {
    currentRow=r?.id
    document.querySelectorAll('.cut').forEach(card=>card.classList.toggle('active',+card.dataset.id===currentRow))
  }
  const ratio=Math.min(1,src/plan.rows.at(-1).end)
  $('needle').style.left='clamp(5px,'+(100*ratio)+'%,calc(100% - 7px))'
  if(!player.paused) {
    const scroll=$('scroll'),x=$('needle').offsetLeft
    if(x>scroll.scrollLeft+scroll.clientWidth || x<scroll.scrollLeft) scroll.scrollLeft=Math.max(0,x-35)
  }
}
let raf
function tick(){
  if(clipStop!==null && player.currentTime>=clipStop){
    player.pause()
    player.currentTime=clipStop-.04
    clipStop=null
  }
  refreshTime()
  if(!player.paused) raf=requestAnimationFrame(tick)
}
player.onplay=()=>{setIcon('play','pause','暂停 (空格)');cancelAnimationFrame(raf);tick()}
player.onpause=()=>{setIcon('play','play','播放 (空格)');cancelAnimationFrame(raf);refreshTime()}
player.onseeked=refreshTime
const ruler=$('ruler')
function scrubSource(e){
  if(!plan) return
  const rect=ruler.getBoundingClientRect()
  const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))
  seekSource(ratio*plan.rows.at(-1).end)
}
ruler.onpointerdown=e=>{ruler.setPointerCapture(e.pointerId);scrubSource(e)}
ruler.onpointermove=e=>{if(ruler.hasPointerCapture(e.pointerId))scrubSource(e)}
function zoom(value) {
  const bar=$('zoom')
  bar.value=value
  range(bar)
  $('rail').style.width=100*bar.value+'%'
  const scroll=$('scroll')
  if(plan) scroll.scrollLeft=$('needle').offsetLeft-scroll.clientWidth/2
}
$('zoom').oninput=e=>zoom(e.target.value)
$('smaller').onclick=()=>zoom(+$('zoom').value-.25)
$('bigger').onclick=()=>zoom(+$('zoom').value+.25)
$('fit').onclick=()=>zoom(1)

// Extract thumbnails locally without moving the preview or uploading individual frames.
function decodeFrames() {
  if(thumbDecoder) {
    thumbDecoder.onseeked=null
    thumbDecoder.removeAttribute('src')
    thumbDecoder.load()
  }
  const decoder=thumbDecoder=document.createElement('video')
  decoder.muted=true
  decoder.playsInline=true
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d')
  const rows=plan.rows
  let n=0
  function nextFrame(){
    if(n>=rows.length) {
      decoder.onseeked=null
      decoder.removeAttribute('src')
      decoder.load()
      return
    }
    decoder.currentTime=rows[n].start+.36*(rows[n].end-rows[n].start)
  }
  decoder.onloadedmetadata=()=>{
    if(decoder!==thumbDecoder) return
    canvas.width=260
    canvas.height=Math.min(380,Math.round(canvas.width*decoder.videoHeight/decoder.videoWidth))
    nextFrame()
  }
  decoder.onseeked=()=>{
    if(decoder!==thumbDecoder) return
    const scale=Math.max(canvas.width/decoder.videoWidth,canvas.height/decoder.videoHeight)
    const w=decoder.videoWidth*scale, h=decoder.videoHeight*scale
    ctx.drawImage(decoder,(canvas.width-w)/2,(canvas.height-h)/2,w,h)
    const url='url("'+canvas.toDataURL('image/jpeg',.86)+'")'
    const id=rows[n++].id
    thumbnails.set(id,url)
    document.querySelectorAll('[data-thumb="'+id+'"]').forEach(el=>el.style.backgroundImage=url)
    nextFrame()
  }
  decoder.src=source
}
function drawRail() {
  $('ruler').replaceChildren()
  $('track').replaceChildren()
  $('rail').style.minWidth=(plan.rows.length*81)+'px'
  for(const r of plan.rows) {
    $('ruler').append(node('span',clock(r.start),'tick'))
    const b=node('button','','frame')
    b.dataset.thumb=r.id
    b.title=clock(r.start)+' – '+clock(r.end)+' · 字幕 '+r.text+' / 画面 '+r.visual+' · '+r.source
    b.setAttribute('aria-label',clock(r.start)+' 片段，评分 '+r[plan.strategy])
    const score=node('span',r[plan.strategy].toString(),'rating')
    score.prepend(icon('spark'))
    const mark=node('span','','mark')
    mark.append(icon('check'))
    b.append(score,mark)
    b.onclick=()=>{
      if(!selected.has(r.id)&&selected.size>=16) return notify('最多选择 16 段，请先移除一段。',true)
      if(selected.has(r.id)) selected.delete(r.id)
      else selected.add(r.id)
      edited=true
      invalidate()
      drawScript()
    }
    $('track').append(b)
  }
  zoom(1)
  decodeFrames()
}
const words=t=>new Set((t.toLowerCase().match(/[a-z0-9']+/g)||[]).filter(w=>!('a an the and in it is was are to of this for on'.split(' ').includes(w))))
const numbers=t=>t.toLowerCase().match(/\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)\b/g)||[]
function updateBadge(badge,r,draft){
  const src=words(r.source), out=words(draft.line)
  const hit=[...out].filter(x=>src.has(x)).length
  const warn=numbers(draft.line).some(x=>!numbers(r.source).includes(x))
  const fallback=draft.mode.startsWith('模型未通过')
  const label=warn?'新增数字，请核对':fallback?'已回退至原字幕':r.source?'词汇重合 '+Math.round(hit*100/Math.max(1,out.size))+'%':'手动填写'
  badge.textContent=(draft.mode==='Qwen'?'Qwen · ':'')+label
  badge.title=draft.mode+' · 词汇重合度不代表事实准确率'
  badge.classList.toggle('warning',warn||fallback)
}
function makeCard(r,index) {
  const card=node('section','','cut')
  card.dataset.id=r.id
  const head=node('div','','cutHead')
  const seek=node('button',clock(r.start)+' – '+clock(r.end),'seek')
  seek.prepend(node('span',pad(index+1),'idx'))
  seek.title='播放此片段'
  const thumb=node('button','','thumb')
  thumb.dataset.thumb=r.id
  thumb.setAttribute('aria-label','回看第 '+(index+1)+' 段')
  thumb.style.backgroundImage=thumbnails.get(r.id)||''
  const playIcon=node('span')
  playIcon.append(icon('play'))
  thumb.append(playIcon)
  thumb.onclick=seek.onclick=()=>seekSource(r.start,r.end)
  const badge=node('span','','meta')
  const remove=node('button','','icon remove')
  remove.append(icon('trash'))
  remove.title='取消选择此段'
  remove.setAttribute('aria-label','移除第 '+(index+1)+' 段')
  remove.onclick=()=>$('track').children[r.id].click()
  head.append(seek,badge,remove)
  const body=node('div','','cutBody')
  const copy=node('div','','copy')
  const src=node('p',r.source||'此片段没有字幕','source')
  src.title=r.source
  const editor=node('div','','editor')
  const input=node('textarea')
  const draft=drafts.get(r.id)
  input.rows=1
  input.maxLength=140
  input.placeholder='填写英文解说'
  input.setAttribute('aria-label','第 '+(index+1)+' 段英文解说')
  input.value=draft.line
  input.oninput=()=>{
    draft.line=input.value.replace(/[\r\n]+/g,' ')
    if(input.value!==draft.line) input.value=draft.line
    draft.mode='编辑稿'
    edited=true
    updateBadge(badge,r,draft)
    invalidate()
    resizeText(input)
  }
  updateBadge(badge,r,draft)
  editor.append(input,icon('pencil'))
  copy.append(src,editor)
  body.append(thumb,copy)
  card.append(head,body)
  return card
}
function resizeText(input) {
  input.style.height=''
  input.style.height=Math.min(118,Math.max(input.offsetHeight,input.scrollHeight+2))+'px'
}
let lastWidth=0
new ResizeObserver(([entry])=>{
  if(entry.contentRect.width!==lastWidth) {
    lastWidth=entry.contentRect.width
    $('cards').querySelectorAll('textarea').forEach(resizeText)
  }
}).observe($('cards'))
function emptyState(msg) {
  const box=node('div',msg,'empty')
  box.prepend(icon('film'))
  $('cards').replaceChildren(box)
}
function drawScript(){
  for(const frame of $('track').children) {
    const on=selected.has(+frame.dataset.thumb)
    frame.classList.toggle('on',on)
    frame.setAttribute('aria-pressed',on)
  }
  $('cards').replaceChildren(...ordered().map(makeCard))
  $('cards').querySelectorAll('textarea').forEach(resizeText)
  if(!selected.size) emptyState('点击时间轴缩略图选择片段')
  $('total').replaceChildren('已选',node('b',String(selected.size)),'段 ·',node('b',String(Math.round(duration()))),'秒')
  $('export').disabled=!selected.size||busy
  currentRow=null
  refreshTime()
}

const settings=['platform','style','strategy','duration','ai']
function syncControls() {
  for(const group of document.querySelectorAll('[data-for]')){
    for(const b of group.children) b.setAttribute('aria-pressed',b.value===$(group.dataset.for).value)
  }
  $('platformIcon').replaceChildren(icon($('platform').value))
  const changed=plan&&settings.some(k=>plan.options[k]!==value(k))
  if(!busy) $('analyze').replaceChildren(icon('spark'),changed?'应用并选段':'智能选段')
}
const value=k=>k==='ai'?($('ai').checked?'1':'0'):$(k).value
for(const group of document.querySelectorAll('[data-for]')){
  for(const button of group.children) button.onclick=()=>{
    $(group.dataset.for).value=button.value
    syncControls()
  }
}
for(const key of settings) $(key).onchange=syncControls
$('reset').onclick=()=>{
  for(const el of document.querySelectorAll('select')) el.selectedIndex=0
  $('ai').checked=false
  syncControls()
  notify('已恢复默认参数，点击智能选段即可应用')
}
$('voice').onchange=invalidate
function lock(start, exporting) {
  busy=start
  document.querySelectorAll('#settings button,#settings input,#settings select,#script button,#script input,textarea,#import,#export,.frame').forEach(el=>{
    if(start&&!el.disabled) {el.disabled=true;el.dataset.lock='on'}
    if(!start&&el.dataset.lock) {el.disabled=false;delete el.dataset.lock}
  })
  const button=exporting?$('export'):$('analyze')
  button.classList.toggle('loading',start)
  if(start) button.replaceChildren(icon('loader'),exporting?'合成中…':'选段中…')
  else if(exporting) button.replaceChildren(icon('export'),'导出视频')
}
async function task(url,body,exporting=false) {
  if(busy) return
  lock(true,exporting)
  try {
    const headers={'X-ClipPilot':'studio'}
    if(exporting) headers['Content-Type']='application/json'
    const res=await fetch(url,{method:'POST',headers,body})
    const val=await res.json().catch(()=>({error:'处理失败，请检查素材、模型或本机语音支持。'}))
    if(val.error||!res.ok) throw Error(val.error||'请求失败')
    return val
  } catch(e) {
    notify(e.message,true)
  } finally {
    lock(false,exporting)
    syncControls()
  }
}
let pendingVideo,pendingSrt
function fileLabels(){
  $('videoLabel').textContent=pendingVideo?.name||'选择 MP4 视频'
  $('srtLabel').textContent=pendingSrt?.name||'选择 SRT 字幕'
  $('apply').disabled=!pendingVideo
  $('details').textContent=pendingVideo&&!pendingSrt?'未附字幕，可按画面选段并手写解说。':'上传总量不超过 300 MB。'
}
$('import').onclick=()=>{
  pendingVideo=movie
  pendingSrt=captions
  fileLabels()
  openDialog('imports','导入素材')
}
for(const key of ['video','srt']){
  $(key+'Pick').onclick=()=>{$(key).value='';$(key).click()}
  $(key).onchange=()=>{
    const f=$(key).files[0]
    if(!f) return
    if(key==='video'){
      if(pendingVideo) pendingSrt=undefined
      pendingVideo=f
    }else pendingSrt=f
    fileLabels()
  }
}
$('apply').onclick=()=>{modal.close();discardCheck(()=>analyze(pendingVideo,pendingSrt))}
$('sample').onclick=()=>{modal.close();discardCheck(()=>analyze())}
$('analyze').onclick=()=>discardCheck(()=>analyze(movie,captions))
async function analyze(videoFile, srtFile) {
  player.pause()
  const fd=new FormData()
  const options=Object.fromEntries(settings.map(k=>[k,value(k)]))
  for(const [key,val] of Object.entries(options)) fd.set(key,val)
  if(videoFile) fd.set('video',videoFile)
  if(srtFile) fd.set('srt',srtFile)
  const data=await task('/analyze',fd)
  if(!data) {
    if(!plan) emptyState('未能完成分析，请重新选段')
    return
  }
  if(movie!==videoFile) {
    if(source.startsWith('blob:')) URL.revokeObjectURL(source)
    source=videoFile?URL.createObjectURL(videoFile):'/sample'
  }
  movie=videoFile
  captions=srtFile
  $('name').textContent=movie?.name||'Relay 09'
  $('name').title=$('name').textContent
  $('demo').hidden=!!movie
  $('summary').hidden=!data.summary
  $('story').textContent=data.summary
  result=null
  plan={...data,options}
  edited=false
  thumbnails.clear()
  selected=new Set(data.script.map(x=>x.id))
  drafts=new Map(data.rows.map(r=>[r.id,{line:r.source.slice(0,140),mode:'字幕摘录'}]))
  for(const x of data.script) drafts.set(x.id,{line:x.line,mode:x.mode})
  showVideo()
  invalidate()
  player.currentTime=0
  drawRail()
  drawScript()
  syncControls()
  $('cards').scrollTop=0
  $('scroll').scrollLeft=0
}
let exportedAt
$('export').onclick=async()=>{
  if(!plan||!selected.size||busy)return
  if(result) return openDialog('downloads','下载成片')
  player.pause()
  const items=ordered().map(r=>({id:r.id,line:drafts.get(r.id).line}))
  const invalid=items.findIndex(item=>!item.line.trim()||item.line.trim().split(/\s+/).length>18)
  if(invalid!==-1){
    $('cards').children[invalid].querySelector('textarea').focus()
    return notify('第 '+(invalid+1)+' 段请填写 1 至 18 个英文单词。',true)
  }
  const output=await task('/render/'+plan.id,JSON.stringify({items,voice:$('voice').checked}),true)
  if(!output) return
  result='/file/'+plan.id+'/'
  exportedAt=Date.now()
  edited=false
  showVideo(true)
  $('export').replaceChildren(icon('export'),'下载成片')
  $('files').replaceChildren()
  for(const [file,label,sym] of [['clip.mp4','竖屏视频 · MP4','film'],['clip.srt','英文字幕 · SRT','note'],['timeline.json','剪辑时间轴 · JSON','layers'],['plan.json','分析记录 · JSON','sliders']]){
    const link=node('a',label)
    link.href=result+file+'?v='+exportedAt
    link.download=file
    link.prepend(icon(sym))
    link.append(icon('export'))
    $('files').append(link)
  }
  $('outputDetails').textContent='540 × 960　·　24 fps　·　'+clock(Math.round(duration()))+'　·　'+($('voice').checked?'英文配音':'静音')
  openDialog('downloads','导出完成')
}
syncControls()
emptyState('正在载入样片…')
fetch('/config').then(r=>r.json()).then(c=>{
  $('voice').checked=c.voice
  $('voice').disabled=!c.voice
  $('ai').disabled=!c.ai
  $('check').textContent=c.ai?'Qwen':'未安装'
  analyze()
}).catch(()=>notify('无法连接本地服务。',true))
