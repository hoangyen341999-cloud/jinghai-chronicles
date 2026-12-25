import {guardianDyes} from './memory.js'
import {keepers,ranks,cost,keyOf,monsterLevel} from './abyss-vault.js'

const crest=[
 'M30 4C34 18 42 16 39 29Q46 27 46 21C57 40 41 54 30 54S6 42 15 25Q18 34 21 32C19 18 30 16 30 4ZM30 29Q16 43 30 49Q41 45 30 29Z',
 'M30 5V55M9 17L51 43M9 43L51 17M24 11L30 17L36 11M24 49L30 43L36 49M11 25L19 23L17 15M49 35L41 37L43 45M11 35L19 37L17 45M49 25L41 23L43 15M30 18L41 24V36L30 42L19 36V24Z',
 'M39 4L13 34H28L20 56L49 23H32Z M17 12L7 28 M44 48L54 32',
 'M33 7A23 23 0 1 0 53 32A18 18 0 0 1 33 7ZM42 8L45 16L53 19L45 22L42 30L39 22L31 19L39 16Z',
 'M6 22L18 9H42L54 22L30 53Z M6 22H54M18 9L23 22L30 52L37 22L42 9M23 22L30 9L37 22'
]
const sign=i=>`<svg class="azEmblem" viewBox="0 0 60 60" aria-hidden="true"><path d="${crest[i]}" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const effect=(i,n)=>keepers[i].ability+' +'+keepers[i].stats[n-1]+keepers[i].unit
const stars=n=>'✦'.repeat(n)+'✧'.repeat(3-n)
const seconds=v=>(v/1000).toFixed(1)+' 秒'
export function choose(r,g,btn,tools){
 const b=g.boss,k=keepers[b],m=ranks[g.tier],ix=keyOf(b,g.tier)
 return `<div class="azTools">${tools}</div><div class="azSaga">
  <header><span>镇 妖 窟</span><i></i>${k.region} · 守将之${['一','二','三','四'][b]}</header>
  <h2>${k.name}<small>Lv. ${monsterLevel(b,g.tier)}</small></h2>
  <p>${k.story}</p>
  <div class="azFaces" role="group" aria-label="选择守将">${keepers.map((q,i)=>`<button type="button" data-abyss="pick/${i}" aria-pressed="${i===b}" style="--stone:${q.tone}">${sign(i)}<span>${q.name}</span></button>`).join('')}</div>
  <div class="azSteps">${ranks.map((q,i)=>`<button data-abyss="${q.id}" aria-pressed="${i===g.tier}">${q.name}<small>${r.defeats[keyOf(b,i)]?stars(r.medals[keyOf(b,i)]):'Lv.'+monsterLevel(b,i)}</small></button>`).join('')}</div>
  <div class="azRules"><b>${m.tip}</b><span>${r.times[ix]?'最快 '+seconds(r.times[ix]):'首胜赠天珠'}</span></div>
  <div class="azLine">${sign(b)}<span>${k.gem} · ${effect(b,r.levels[b]||1)}</span></div>
  <div class="azRow">${btn('start','入阵试剑','azPrimary')}${btn('vault','灵玉匣')}${btn('help','招式')}</div>
  <footer>剑心 ${g.lv} 重　·　已破 ${r.defeats.filter(Boolean).length} / 20 境　·　${r.slot===-1?'未佩灵玉':keepers[r.slot].mark+' '+r.levels[r.slot]+' 阶'}</footer>
 </div>`
}
export function pack(r,btn){
 const rows=keepers.map((k,i)=>{
  const n=r.levels[i],c=cost(n),ready=c&&r.shards[i]>=c[0]&&r.jewels>=c[1]
  return `<article class="azStone" style="--stone:${k.tone}">
    <div>${sign(i)}<div><b>${k.gem}</b><small>${n?n+' 阶　·　碎玉 '+r.shards[i]:'胜过'+k.name+'获得'}</small></div></div>
    <p>${effect(i,n||1)}${c?' → '+k.stats[n]+k.unit:''}</p>
    <div>${n?btn('wear/'+i,r.slot===i?'取下':'佩戴',r.slot===i?'azWorn':'')+(c?`<button data-abyss="raise/${i}" ${ready?'':'disabled'}>升阶 · ${c[0]} 碎玉 ${c[1]} 珠</button>`:'<small>已至满阶</small>'):btn('hunt/'+i,'去挑战')}</div>
   </article>`
 }).join('')
 return `<div class="azGems">${rows}</div>
  <p>每获得一种灵玉，千色坞就解锁一种披风色。一次佩戴一枚，战斗加成只在镇妖窟生效。每一境首次破阵必得一颗天珠，额外天珠至多三胜必出，天劫每胜必出。无伤或闪避反击三次，各多得一片碎玉。</p>`
}
export function outcome(r,g,gain,btn){
 const k=keepers[g.boss],l=g.loot
 const one=(i,name,num)=>`<div style="--stone:${keepers[i]?.tone||'#ffe49c'}">${sign(i)}<span>${name}</span><b>+${num}</b></div>`
 const drops=one(g.boss,'碎玉',l.shards)+one(0,'灵火',gain)+(l.gems?one(4,'天珠',l.gems):'')
 return `<div class="azScore"><b>${stars(l.stars)}</b>${seconds(l.ms)}　·　反击 ${g.parries} 次${l.first?'　·　首胜':l.best?'　·　新纪录':''}</div>
  <p>${k.end}</p>
  <div class="azDrops">${drops}</div>
  <p>${l.newGem?'千色坞解锁「'+guardianDyes[g.boss].name+'」。获得 '+k.gem+' · '+effect(g.boss,1)+(l.equipped?'，已佩戴':'，可在灵玉匣切换'):'已有 '+r.shards[g.boss]+' 片'+k.gem+'碎玉　·　天珠 '+r.jewels+' 颗'}</p>`
}
