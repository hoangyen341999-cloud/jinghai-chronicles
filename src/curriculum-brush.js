import {chapters} from './curriculum-rules.js'
import {clamp} from './atlas.js'
import {capture} from './desk-works.js'
import {hands,handById,studyPaths,labelFor,nib,sweep,silk} from "./ink-studies.js"

// Original centre-line studies, normalized to a 100-unit practice sheet.
// Compound characters reuse the strokes of a radical at a new size.
const strokes=s=>s.split('/').map(path=>path.split(' ').map(p=>p.split(',').map(Number)))
const fit=(glyph,x,y,w,h)=>glyph.map(line=>line.map(([u,v])=>[x+u*w/100,y+v*h/100]))
const horizontal='14,52 44,50 85,48'
const two='26,29 74,27/12,76 53,74 88,73'
const king='20,18 79,15/28,47 71,44/49,18 50,80/12,84 54,81 88,79'
const box=['18,22 21,83','19,23 80,19 78,81','22,80 79,77']
const person='48,15 45,40 39,59 28,74 11,85/46,37 57,57 70,72 88,81'
const tree=strokes('15,36 83,32/49,11 50,88/47,36 34,58 13,78/53,38 66,58 87,76')
const leftTree=strokes('13,36 84,32/53,10 54,88/50,36 34,56 8,77/56,44 87,59')
const sun=strokes('24,16 25,87/25,17 75,13 74,86/26,48 73,46/25,84 74,81')
const moon=strokes('30,14 30,50 27,70 16,88/32,16 74,13 75,84 71,88 58,82/31,39 73,36/29,61 73,58')
const rain=strokes('13,14 85,12/20,34 18,87/20,34 81,29 82,85 78,88 69,81/50,16 50,77/28,46 39,54/28,63 39,71/59,44 70,51/59,62 70,69')
const frame=strokes('16,15 17,89/16,16 84,12 82,89')
export const letters={
 一:strokes(horizontal),二:strokes(two),三:strokes('21,23 76,20/28,48 69,46/11,80 89,76'),
 上:strokes('44,12 45,79/45,41 76,37/12,82 88,78'),
 中:strokes('16,33 19,69/18,33 83,29 81,66/18,66 82,62/49,10 50,90'),
 下:strokes('11,21 88,17/47,21 48,90/52,37 68,45 79,54'),
 人:strokes(person),大:strokes('15,39 84,34/49,11 46,41 41,60 30,74 11,85/49,37 59,57 72,74 89,82'),
 小:strokes('49,12 49,84 45,88 31,79/29,38 22,56 12,70/68,35 80,51 86,64'),
 口:strokes(box.join('/')),田:[...frame,...strokes('18,50 81,47/49,15 50,83/18,86 82,82')],
 回:[...frame,...fit(strokes(box.join('/')),26,24,48,50),...strokes('18,86 82,82')],
 山:strokes('49,10 50,77/16,35 17,80 82,76/83,32 82,85'),
 川:strokes('24,19 24,49 20,70 12,85/48,23 49,74/78,12 79,88'),
 水:strokes('49,10 49,85 45,88 31,81/12,39 37,35 31,53 22,66 10,76/80,24 71,36 59,46/51,31 59,49 71,65 89,77'),
 日:sun,月:moon,明:[...fit(sun,0,17,50,75),...fit(moon,37,0,64,102)],
 木:tree,林:[...fit(leftTree,1,1,47,100),...fit(tree,35,0,66,101)],
 森:[...fit(tree,8,0,84,51),...fit(leftTree,0,41,50,59),...fit(tree,41,39,58,62)],
 王:strokes(king),玉:strokes(king+'/64,58 75,67'),
 主:strokes('42,8 54,18/20,30 78,27/29,54 72,51/49,30 50,80/12,84 54,81 88,79'),
 天:strokes('24,18 73,15/13,41 84,37/49,18 46,44 38,64 27,76 12,85/49,41 59,59 70,72 88,82'),
 地:strokes('10,39 36,36/24,15 24,68/8,75 36,64/43,28 43,75 47,83 80,83 87,80 90,69/61,10 61,67/32,52 81,28 79,56 75,61 68,58'),
 云:strokes('24,19 75,16/13,44 86,40/46,44 33,65 20,80 73,73/60,58 73,72 81,85'),
 雨:rain,雪:[...strokes('22,13 77,11/15,21 12,38/15,23 88,21 82,32/50,14 50,48/26,31 39,34/25,40 39,43/60,30 73,32/60,39 72,42'),
 ...strokes('20,56 79,53 77,89/22,70 77,68/18,86 77,84')]
}
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
function sample(points,density=36){
 const distances=[0]
 for(let i=1;i<points.length;i++)distances.push(distances[i-1]+length(points[i-1],points[i]))
 const total=distances[distances.length-1]
 let p=1
 if(!total)return []
 return Array.from({length:density},(_,i)=>{
  const d=i*total/(density-1)
  while(p<points.length-1&&distances[p]<d)p++
  const f=(d-distances[p-1])/(distances[p]-distances[p-1]||1)
  return [0,1].map(j=>points[p-1][j]*(1-f)+points[p][j]*f)
 })
}
export function evaluateStroke(stroke,line,tolerance=11){
 if(stroke.length<2||length(stroke[0],line[0])>tolerance)return '请从朱点起笔，沿金线行笔。'
 if(length(stroke[stroke.length-1],line[line.length-1])>tolerance)return '笔锋还未走到终点，沿金线收笔。'
 const guide=sample(line),drawn=sample(stroke)
 if(!drawn.length)return '沿着这一笔拖动一小段。'
 const worst=Math.max(...guide.map((p,i)=>length(p,drawn[i])))
 return worst<=tolerance*1.12?'':'笔锋走偏了。转折时稍慢一些，再试一次。'
}


const arrows={ArrowRight:'→',ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓'}
export function turns(line){
 const nodes=line.nodes||line
 return nodes.slice(1).map(([x,y],i)=>{
  const dx=x-nodes[i][0],dy=y-nodes[i][1]
  return Math.abs(dx)>Math.abs(dy)?dx>0?'ArrowRight':'ArrowLeft':dy>0?'ArrowDown':'ArrowUp'
 })
}
const route=(id,glyph)=>studyPaths(id,glyph,letters[glyph])
const stamp=(id,glyph,size)=>`<canvas data-sample="${id}" data-char="${glyph}" width="${size}" height="${size}" aria-label="${handById[id].name} · ${glyph}"></canvas>`
const action=(id,caption,options='')=>`<button type="button" data-ink="${id}" ${options}>${caption}</button>`
const black='#172d2e'
function draw(c,line,id,color,small=false,t=1){
 const pts=sample(line,96)
 if(t<1)pts.splice(Math.max(1,Math.floor(pts.length*t)))
 sweep(c,pts,id,color,small)
 return pts.at(-1)
}
function illustrate(root){
 for(const tile of root.querySelectorAll('[data-sample]')){
  const {sample:id,char}=tile.dataset,c=tile.getContext('2d'),k=tile.width/100
  const lines=route(id,char)
  c.setTransform(k,0,0,k,0,0)
  lines.forEach((line,i)=>{
   draw(c,line,id,black,lines.length>6)
   silk(c,id,char,i,line.at(-1),lines[i+1]?.[0],black)
  })
 }
}
export function copybook({api,n,phase,field,spot,brief,tell,play,fail,done}){
 const verse=chapters.shu[n-1],glyph=verse[phase],tolerance=12-n*.36
 const progress=api.progress,live=spot('.cu-live'),drafts=new Map(),focus=hands[n-1]
 const seals=new Set(hands.map(h=>h.id).filter(id=>Array.isArray(progress.inkSeals)&&progress.inkSeals.includes(id)))
 let hand=hands.find(h=>h.id===progress.hand)||handById.regular
 let pointer=null,points=[],written=[],keyStep=0,paths=[],frame=0,showing=false,closed=false
 let exhibit=hand,compare=glyph
 field.innerHTML=`<div class="cu-copy"><div class="cu-ribbon"><i></i>${[...verse].map((a,i)=>`<b class="${i===phase?'cu-due':''}">${a}</b>`).join('')}<i></i></div>
 <div class="cu-paper"><canvas width="960" height="960" aria-label="临写${glyph}，从朱点向空心圈拖动"></canvas><b class="ink-mark"></b></div>
 <div class="cu-penbar"><b></b><span></span></div></div>`
 const canvas=field.querySelector('canvas'),c=canvas.getContext('2d')
 c.scale(9.6,9.6)
 const folio=document.createElement('dialog')
 folio.className='ink-folio';folio.setAttribute('aria-label','十帖源流与同字对照')
 live.append(folio)
 const menu=(selected,char,inside)=>`<div class="ink-choices">${hands.map(h=>action((inside?'see-':'write-')+h.id,stamp(h.id,char,158)+`<b>${h.name}</b>${seals.has(h.id)?'<i aria-label="已集印"></i>':''}`,`aria-pressed="${selected===h.id}"`)).join('')}</div>`
 const count=()=>seals.size===10?'十印齐全':'已集 '+seals.size+' / 10 印'
 function panel(){
  brief(hand.name+' · 「'+glyph+'」','从朱点拖到空心圈，逐笔松手。也可按下方方向键。',`
   <div class="ink-brow"><b>换一帖</b><span>${count()}</span></div>
   ${menu(hand.id,glyph,false)}
   <div class="ink-tools">${action('gallery','换帖 / 源流')}${action('focus','本关 · '+focus.name)}${action('demo','看运笔')}${action('undo','退一笔')}</div>`)
  illustrate(spot('.cu-extra'))
  spot('.ink-mark').textContent=hand.mark
  tell(hand.hint+' '+labelFor(hand.id,glyph)+'。')
 }
 function switchTo(h,remember){
  stopDemo();points=[];pointer=null;keyStep=0
  hand=h;paths=route(hand.id,glyph)
  if(!drafts.has(hand.id))drafts.set(hand.id,[])
  written=drafts.get(hand.id)
  if(remember&&progress.hand!==h.id){progress.hand=h.id;api.save()}
  panel();paint()
 }
 function book(){
  const a=exhibit,b=handById[a.pair]
  const specimen=h=>`<figure><div>${stamp(h.id,compare,560)}<em>${h.mark}</em></div><figcaption><b>${h.name}</b>${h.feature}</figcaption></figure>`
  const options=Array.from(new Set([glyph,a.example,'水','日','木','山','下','三']))
  folio.innerHTML=`<div class="ink-head"><div><span>书艺十关　/　${count()}</span><h2>同字对照</h2></div>${action('close','返回临写')}</div>
   ${menu(a.id,compare,true)}
   <div class="ink-body"><section>
   <div class="ink-pair">${specimen(a)}${specimen(b)}</div>
   <div class="ink-switch">${options.map(g=>action('char-'+g,g,`aria-pressed="${compare===g}"`)).join('')}</div>
   <p class="ink-advice">${[...new Set([labelFor(a.id,compare),labelFor(b.id,compare)])].join(" · ")}</p>
   </section><section class="ink-text">
   <small>${a.name}　/　${a.kind}　·　${a.era}</small>
   <h2>${a.title}</h2>
   <p>${a.birth}</p><p>${a.shift}</p><strong>寻帖　${a.source}</strong>
   <div class="ink-quiz"><b>${seals.has(a.id)?'已得印':'辨帖'}　${a.ask}</b><div>${a.choices.map((choice,i)=>action('answer-'+i,choice)).join('')}</div>
   <p role="status">${seals.has(a.id)?a.why:'任选一项试试，辨帖不计入关卡星数。'}</p></div>
   </section></div>
   <div class="ink-foot"><p>各体曾并行发展。示例均为书院拟写，换帖后本字已写的笔画仍在。</p>${action('use','用'+a.name+'写「'+glyph+'」')}</div>`
  illustrate(folio)
 }
 function openBook(h){
  stopDemo();paint();exhibit=h;compare=glyph;book();folio.showModal();folio.scrollTop=0
 }
 function answer(option){
  const correct=option===exhibit.answer
  const status=folio.querySelector('[role=status]')
  if(correct){
   if(!seals.has(exhibit.id)){
    seals.add(exhibit.id);progress.inkSeals=[...seals];api.save()
    folio.querySelector('.ink-head span').textContent='书艺十关　/　'+count()
    folio.querySelector('.ink-quiz b').textContent='已得印　'+exhibit.ask
    folio.querySelector('[data-ink="see-'+exhibit.id+'"]').insertAdjacentHTML('beforeend','<i aria-label="已集印"></i>')
    panel();paint()
   }
   play('good')
  }else play('tap')
  status.textContent=(correct?(seals.size===10?'十印齐全！':'见微知著。'):'再想一想。')+exhibit.why
  status.dataset.good=String(correct)
  const limit=Math.min(folio.querySelector('.ink-foot').getBoundingClientRect().top,folio.getBoundingClientRect().bottom-15)
  const clipped=status.getBoundingClientRect().bottom+10-limit
  if(clipped>0)folio.scrollTop+=clipped
 }


 function paint(elapsed=null){
  const at=written.length,show=elapsed!==null,small=paths.length>6
  c.clearRect(0,0,100,100)
  const wash=(line,color,t)=>draw(c,line,hand.id,color,small,t)
  const undo=spot('[data-ink=undo]')
  if(undo)undo.disabled=!at&&!keyStep
  const line=paths[at]
  for(let i=paths.length-1;i>at;i--)wash(paths[i],['#a99c82','#b8ab91','#c6b99f'][phase])
  if(line)wash(line,'#c69440')
  for(let i=0;i<at;i++){
   wash(written[i],black)
   silk(c,hand.id,glyph,i,written[i].at(-1),written[i+1]?.[0],black)
  }
  if(!line)return
  const bar=spot('.cu-penbar')
  const keys=turns(line).slice(keyStep)
  bar.querySelector('b').textContent=(show?'示范 ':'第 ')+(at+1)+' / '+paths.length+' 笔'
  bar.querySelector('span').textContent=keys.slice(0,9).map(k=>arrows[k]).join(' ')+(keys.length>9?' …':'')
  const dot=show?wash(line,black,elapsed):line[0]
  const end=line.at(-1)
  if(!show&&length(dot,end)<6){
   c.beginPath();c.arc(...dot,4.6,0,Math.PI*2);c.lineWidth=.45;c.strokeStyle='#a4672c';c.stroke()
  }else{
   c.beginPath();c.arc(...end,2.07,0,2*Math.PI);c.lineWidth=.63;c.strokeStyle='#773f1a';c.stroke()
  }
  if(!show&&length(line[0],line.at(-1))<10){
   const path=sample(line,60),[x,y]=path[10],r=path[8]
   c.save();c.translate(x,y);c.rotate(Math.atan2(y-r[1],x-r[0]));c.fillStyle='#90351b'
   c.beginPath();c.moveTo(2.2,0);c.lineTo(-1.7,2);c.lineTo(-1.7,-2);c.fill();c.restore()
  }
  if(dot){
   c.fillStyle='#b43a27';c.strokeStyle='#fff1c9';c.lineWidth=.55
   c.beginPath();c.arc(...dot,2.72,0,2*Math.PI);c.fill();c.stroke()
  }
  if(!show&&points.length>1)wash(points,'#203637')
 }
 function stopDemo(){
  if(frame)cancelAnimationFrame(frame)
  frame=0;showing=false
  const toggle=spot('[data-ink=demo]')
  if(toggle)toggle.textContent='看运笔'
 }
 function demo(){
  if(showing){stopDemo();paint();return}
  const line=paths[written.length]
  if(!line)return
  points=[];keyStep=0;showing=true
  spot('[data-ink=demo]').textContent='停示范'
  const duration=800+line.slice(1).reduce((sum,p,i)=>sum+length(p,line[i]),0)*12
  const start=performance.now()
  function tick(t){
   if(closed||!showing)return
   const s=(t-start)/duration
   if(s>=1.18){stopDemo();paint();return}
   paint(Math.max(.02,Math.min(1,s)));frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 function event(e){
  const id=e.target.closest('[data-ink]')?.dataset.ink
  if(!id||pointer!==null||closed||written.length===paths.length)return
  const [cmd,arg]=id.split('-')
  switch(cmd){
   case 'write':switchTo(handById[arg],true);break
   case 'gallery':openBook(hand);break
   case 'focus':openBook(focus);break
   case 'see':exhibit=handById[arg];book();folio.querySelector('[data-ink="'+id+'"]').focus({preventScroll:true});break
   case 'char':compare=arg;book();folio.querySelector('[data-ink="'+id+'"]').focus({preventScroll:true});break
   case 'answer':answer(+arg);return
   case 'close':folio.close();break
   case 'use':folio.close();switchTo(exhibit,true);break
   case 'undo':
    stopDemo()
    if(!keyStep)written.pop()
    keyStep=0;points=[];paint();tell('退回这一笔，试着换个轻重。');break
   case 'demo':demo();break
  }
  play('tap')
 }
 live.addEventListener('click',event)
 function submit(){
  const at=written.length
  const reason=evaluateStroke(points,paths[at],tolerance)
  if(reason)fail(reason)
  else{
   written.push(points);play('note',2+at%5)
   tell('第 '+written.length+' 笔落定。'+hand.hint,'good')
  }
  keyStep=0;points=[];paint()
  if(written.length===paths.length)done(hand.name+'「'+glyph+'」共 '+paths.length+' 笔。'+hand.feature+'。')
 }
 function xy(e){
  const a=canvas.getBoundingClientRect()
  return [clamp((e.clientX-a.left)/a.width)*100,clamp((e.clientY-a.top)/a.height)*100]
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||pointer!==null||written.length===paths.length)return
  stopDemo();canvas.setPointerCapture(e.pointerId);pointer=e.pointerId;keyStep=0;points=[xy(e)];paint()
 }
 canvas.onpointermove=e=>{
  if(pointer!==e.pointerId)return
  const p=xy(e)
  if(points.length<1024&&length(p,points.at(-1))>.42){points.push(p);paint()}
 }
 canvas.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  pointer=null;points.push(xy(e));submit()
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(pointer===e.pointerId){pointer=null;points=[];paint()}
 }
 switchTo(hand,false)
 function collect(){
  const strokes=written.map(line=>{
   const pts=sample(line,64)
   return [0,pts.flatMap(([x,y],i)=>{
    const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,63)]
    const size=nib(hand.id,i/63,b[0]-a[0],b[1]-a[1],paths.length>6)
    return [Math.round(x*12.8),Math.round(y*12.8),Math.max(2,Math.round(size*12.8))]
   })]
  })
  const record=capture(api,{strokes,grid:0,copy:glyph,signed:true},hand.name+' · '+glyph)
  if(record.error)return {message:record.error,error:true}
  return {message:record.existing?'这张字已经在墨册里。':'已收进归字帖的墨册，可接着写或存图。'}
 }
 return {get collectLabel(){return '把'+hand.name+'「'+glyph+'」收进墨册'},collect,
  exhibit(sign){
   // The printable sheet uses the player's paths, including their hesitations.
   const proof=document.createElement('canvas'),link=document.createElement('a')
   proof.width=proof.height=1600
   const ctx=proof.getContext('2d')
   ctx.scale(16,16)
   const bg=ctx.createRadialGradient(34,32,1,50,50,70)
   bg.addColorStop(0,'#fffaea');bg.addColorStop(1,'#eed8b4')
   ctx.fillStyle=bg;ctx.fillRect(0,0,100,100)
   for(let j=0;j<610;j++){
    ctx.fillStyle=j%4?'#a28a6309':'#fff9e856'
    ctx.fillRect((Math.cos(j*.351)*.5+.5)*100,j*157%100,1+Math.sin(j*.41)*.85,.065)
   }
   ctx.strokeStyle='#98704d';ctx.lineWidth=.135;ctx.strokeRect(3,3,94,94);ctx.strokeRect(3.6,3.6,92.8,92.8)
   ctx.save();ctx.translate(10,5);ctx.scale(.8,.8)
   for(let i=0;i<written.length;i++){
    draw(ctx,written[i],hand.id,black,written.length>6)
    silk(ctx,hand.id,glyph,i,written[i].at(-1),written[i+1]?.[0],black)
   }
   ctx.restore()
   ctx.fillStyle='#695039';ctx.textAlign='center';ctx.font='2.8px "Songti SC",serif'
   ctx.fillText('沧 澜 书 院　 ·　'+hand.name+'习作　「'+glyph+'」',48,90)
   ctx.fillStyle='#a93720';ctx.fillRect(82,83,8,8);ctx.fillStyle='#fff2cb'
   ctx.font='bold 5.8px "Songti SC",serif';ctx.fillText(hand.mark,86,89)
   link.download='沧澜书院-'+hand.name+'-'+glyph+'.png'
   link.href=proof.toDataURL('image/png')
   link.title='保存本次临写的高清原图';link.className='ink-print'
   link.append(proof,'保存字幅 ↓')
   sign.replaceWith(link)
  },
  get reflection(){return '本关寻帖 · '+focus.name+'　'+focus.shift},
  hint(){
   const dirs=turns(paths[written.length]).map(k=>arrows[k]).join(' ')
   tell('从朱点出发，沿 '+dirs+' 行笔，转折不抬手。','help')
  },escape(){
   if(folio.open){folio.close();return true}
   if(showing){stopDemo();paint();return true}
   return false
  },close(){
   closed=true;stopDemo();if(folio.open)folio.close();folio.remove();live.removeEventListener('click',event)
  },key(e){
   if(!arrows[e.key]||pointer!==null||folio.open)return false
   if(e.repeat)return true
   stopDemo()
   const line=paths[written.length],seq=turns(line)
   if(seq[keyStep]!==e.key){fail('笔锋请向 '+arrows[seq[keyStep]]+' 行进。');return true}
   keyStep++;points=keyStep===seq.length?line:(line.nodes||line).slice(0,keyStep+1);paint()
   if(keyStep===seq.length)submit()
   return true
  }}
}
