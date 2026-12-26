import {plain} from './verse-book.js'
import {tilesFor,checkRecall,recalled,markRecall} from './poetry-practice.js'
import {celebrate} from './reward.js'

// Keyboard, touch and opt-in speech feed the same strict matcher. An optional
// user-supplied excerpt exists only for this session and is never put in state.
export function rehearsal({v,s,main,tell,api,action,hasMic,listen,finish}){
 const saved=recalled(s.modes.verse,v)
 let lines=v.lines,at=saved&&saved<lines.length?saved:0
 let mode='tiles',tiles=[],pressed=[],hint=false
 const get=q=>main.querySelector(q)
 function begin(){
  if(v.card){
   main.innerHTML='<div class="vPage vCopy"><small>课本自测</small><h3>《'+v.title+'》</h3><p>请用自己的课本，按逗号、句号或换行分句。只在本次练习中使用，离开后清除。</p><textarea rows="4" maxlength="480" autocomplete="off" spellcheck="false" aria-label="本次练习的原文" placeholder="在这里输入你要背诵的内容"></textarea></div><div class="vTools">'+action('return','返回')+action('startCopy','开始练习','book',true)+'</div>'
   tell(v.custom?'可用自己的诗文补充新篇。练习内容只在本机临时使用，不上传。':'临时练习不记背诵进度，辨作者和解诗意仍可集印。')
  }else draw()
 }
 function draw(){
  const current=lines[at]
  tiles=tilesFor(current);pressed=[];hint=false
  const count=tiles.length
  const previous=at?lines[at-1]:''
  main.innerHTML='<div class="vPage vRemember"><small>第 '+(at+1)+' / '+lines.length+' 句　·　'+count+' 字</small><h3>'+v.title+'</h3>'+
   '<div class="vPrior">'+(previous?'上句　'+previous:'从第一句开始')+'</div>'+
   (mode==='tiles'?'<div class="vOrder" aria-live="polite"></div><div class="vTiles">'+tiles.map((t,i)=>'<button type="button" data-verse="tile/'+i+'">'+t+'</button>').join('')+'</div>':
   '<input class="vWrite" maxlength="512" spellcheck="false" autocomplete="off" aria-label="默写诗句" placeholder="从这句起默写，可连写数句">')+
   '<div class="vHint" role="status"></div></div><div class="vTools">'+
    action('return',v.card?'返回':'看原文','book')+(at?action('restart','从头背'):'')+
    action('switch',mode==='tiles'?'改默写':'改拼字')+(mode==='tiles'?action('erase','退一字','undo'):'')+
    action('hint','首字提示')+(hasMic&&!v.card?action('speakLine','开口背','sound'):'')+action('submit','核对','',true)+'</div>'
  tell(mode==='tiles'?'依次点字拼出整句，再点「核对」。也能换成默写。':'默写后按回车或点「核对」。可连写到末句，不计标点。')
  if(mode==='tiles')renderTiles()
  else{
   const box=get('.vWrite')
   box.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check([box.value])}}
   box.focus({preventScroll:true})
  }
 }
 function renderTiles(){
  get('.vOrder').innerHTML=tiles.map((_,i)=>'<span>'+(tiles[pressed[i]]||'')+'</span>').join('')
  get('[data-verse=erase]').disabled=!pressed.length
  get('.vHint').textContent=''
 }
 function check(inputs){
  const tries=inputs.map(t=>checkRecall(lines,at,t))
  const result=tries.find(t=>!t.error)||tries[0]
  if(result.error){
   get('.vHint').textContent=result.error
   tell('再试试。可以退一字、看首字或切换输入方式。')
   return
  }
  api.sfx('good')
  at=result.next
  if(markRecall(s,v,at))api.save()
  if(at===lines.length){
   finish()
   celebrate('shu','《'+v.title+'》',v.card?'课本自测完成':'通篇背完',{small:true})
   tell(v.card?'自测完成，临时原文已清除。':'通篇背完，共 '+at+' 句。背诵进度已记下。')
  }else{
   draw()
   tell('字词相合，已背 '+at+' / '+lines.length+' 句。接着来。')
  }
 }
 function command(k,i){
  if(k==='startCopy'){
   const raw=get('textarea').value
   lines=raw.split(/[，。；？！,;?!\n]+/).map(plain).filter(Boolean).map(t=>t+'。')
   if(!lines.length||lines.some(t=>t.length>18)){
    tell('请输入中文原文，每句最多 18 字，用逗号、句号或换行隔开。');return
   }
   draw();return
  }
  if(k==='tile'&&tiles[i]&&!pressed.includes(i)){
   pressed.push(i);get('[data-verse="tile/'+i+'"]').disabled=true;renderTiles()
  }
  if(k==='erase'&&pressed.length){get('[data-verse="tile/'+pressed.pop()+'"]').disabled=false;renderTiles()}
  if(k==='switch'){mode=mode==='tiles'?'write':'tiles';draw()}
  if(k==='restart'){at=0;draw()}
  if(k==='hint'){hint=!hint;get('.vHint').textContent=hint?'这一句从「'+plain(lines[at])[0]+'」开始。':''}
  if(k==='submit')check([mode==='tiles'?pressed.map(j=>tiles[j]).join(''):get('.vWrite').value])
  if(k==='speakLine')listen('recall')
 }
 begin()
 return {command,check}
}
