import {paper} from './chart.js'
import {btn,icon} from './mark.js'
import {underTree,changeLeaf} from './leaf-memory.js'
import {leafImage} from './leaf-art.js'

const pad=n=>String(n).padStart(2,'0')
function dateOn(at){
 if(!at)return '从前留下的叶子'
 const d=new Date(at)
 return `${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日　${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function wishTree(sheet,s,api,id){
 const leaves=underTree(s),drafts=new Map()
 let current=id==='new'?-1:typeof id==='number'?leaves.findIndex(v=>v.at===id):leaves.length?0:-1
 const freshAt=Date.now()
 function show(){
  const leaf=leaves[current],at=leaf?.at??freshAt
  api.hold(leaf?.at)
  if(leaf){api.sfx('leaves',.35);api.sfx('leafPick',leaf.at)}
  const rack=leaves.length?`<div class="leafIndex">
    <button data-a="compose" aria-pressed="${!leaf}">${icon('leaf')}写新叶</button>
    <div class="leafRow" aria-label="捡起树下的叶子">${leaves.map((v,i)=>`<button data-leaf="${i}" aria-label="捡起第 ${leaves.length-i} 片，${dateOn(v.at)}" aria-pressed="${i===current}">${leafImage(v.at,true)}<span>${leaves.length-i}</span></button>`).join('')}</div>
   </div>`:''
  const dock=btn('keep',leaf?'放回树下':'留在树下','leaf','solid')+btn('drift','随风放走','wind')+(leaf?btn('erase','','trash','pearl wh-round','清除留言'):'')
  const p=`<div class="oakwrite">
   ${rack}
   <div class="leafPaper">
    <div class="leafHand">${leafImage(at)}</div>
    <small>${leaf?'拾 叶　·　第 '+(leaves.length-current)+' 片':'新 叶　·　写 给 自 己'}</small>
    <h3>${leaf?dateOn(at):'风会经过这里。'}</h3>
    <textarea autocomplete="off" spellcheck="false" autocapitalize="off" aria-label="给海风的信" maxlength="680" placeholder="有什么想留给以后的自己？"></textarea>
    <div class="leafFoot"><span>无言树下</span><output></output></div>
   </div>
   <p>${leaf?'放回时会保存改动。':'一封信落成一片叶，在树下点它就能捡起。'}仅存于本机，使用此浏览器的人也能查看。行囊和联机都不带走它。</p>
   <div class="dock">${dock}</div>
  </div>`
  sheet.innerHTML=paper('tree',p,'无言树')
  const root=sheet.querySelector('.oakwrite'),box=root.querySelector('textarea'),buttons=root.querySelector('.dock')
  box.value=drafts.get(current)??leaf?.ink??''
  let pending=''
  const recount=()=>{
   root.querySelector('output').textContent=box.value.length+' / 680'
   if(leaf)buttons.querySelector('[data-a=keep]')?.lastChild?.replaceWith(box.value===leaf.ink?'放回树下':'保存改动')
  }
  function cancel(){
   pending='';buttons.classList.remove('treeConfirm');buttons.innerHTML=dock;recount()
  }
  box.oninput=()=>{if(pending)cancel();else recount()}
  recount()
  const selected=root.querySelector('.leafRow [aria-pressed=true]')
  if(selected)selected.parentElement.scrollLeft=selected.offsetLeft-(selected.parentElement.clientWidth-selected.clientWidth)/2
  root.onclick=e=>{
   const el=e.target.closest('button')
   if(!el)return
   const key=el.dataset.a
   if(el.hasAttribute('data-leaf')||key==='compose'){
    const next=key==='compose'?-1:Number(el.dataset.leaf)
    if(next===current)return
    drafts.set(current,box.value);current=next;show()
    sheet.querySelector(next===-1?'[data-a=compose]':'[data-leaf="'+next+'"]')?.focus({preventScroll:true})
    return
   }
   if(key==='cancelTree'){cancel();box.focus({preventScroll:true});return}
   if(key==='keep'){
    if(!box.value.trim()){api.toast('这片叶子还是空的。');box.focus();return}
    const result=changeLeaf(s,leaf?.at,box.value,api.save,freshAt)
    if(!result){api.toast('没能保存。文字还在纸上，请先复制留存。');return}
    api.close()
    api.breeze(leaf?'return':'fall',result.at)
    api.sfx('leafSet',result.at)
    api.toast(leaf?'叶子已放回原处。':'树下多了一片叶。轻点它，随时能捡起来。')
    return
   }
   if(key!=='drift'&&key!=='erase')return
   if(leaf&&pending!==key){
    pending=key;buttons.classList.add('treeConfirm')
    buttons.innerHTML=`<strong role="alert">只会清除第 ${leaves.length-current} 片叶和上面的文字，无法找回。</strong>`+btn('cancelTree','保留文字','back')+btn(key,key==='drift'?'确认放走':'确认清除',key==='drift'?'wind':'trash','solid','','data-confirm="1"')
    buttons.querySelector('[data-a=cancelTree]').focus({preventScroll:true})
    buttons.scrollIntoView({block:'nearest'});return
   }
   if(leaf&&!changeLeaf(s,leaf.at,null,api.save)){cancel();api.toast('未能清除，叶子还在原处。');return}
   box.value='';api.close()
   if(key==='erase'){api.breeze('erase',at);api.toast('这片叶已清除。');return}
   api.sfx('wind');api.toast('风接住了。',2700)
   if(api.breeze('wind',at)||matchMedia('(prefers-reduced-motion: reduce)').matches)return
   const one=document.createElement('div');one.className='leafSolo';one.innerHTML=leafImage(at)
   document.body.append(one);setTimeout(()=>one.remove(),3400)
  }
 }
 show()
 return ()=>{drafts.clear();api.put()}
}
