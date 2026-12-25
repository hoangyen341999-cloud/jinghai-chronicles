import {cache} from './relics.js'
import {beasts} from './beastLore.js'
import {btn,round,icon} from './mark.js'
import {exhibit} from './treasury-stage.js'

// The archive deliberately reads its metadata from the same records as the
// discovery menu. A replay never changes progression or grants a second item.
export const collection={
 summit:['心诀','青绢鹤谱','一只丹顶鹤收起双足，把两翼舒展到卷边。顺着最长的飞羽看去，金线画出了上升的风。','展翼与御剑','#8fe2e1','M-49 19Q-26 4-21-18Q-1 1 9-15Q21-16 29-31Q36-49 43-38L50-37L40-34Q27-31 30-13Q23 8 6 8Q-14 21-49 19Z'],
 hollow:['心诀','追风折扇','扇骨把一阵风分成许多道。光穿过折面时，细金线像山脊上先后伏下的草。','疾行','#9edebe','M-54-18Q0-76 54-18L12 20Q0 10-12 20Z M0 12V45'],
 cave:['灵玉','双环云纹','一线天光穿过玉心，在玉壁上分作两道云纹。将玉对着远山，藏在暗处的金光会升得更高。','寻宝','#7ce7c3','M0-44A44 44 0 1 0 .1-44ZM0-19A19 19 0 1 1-.1-19Z'],
 ice:['锻材','雪脊晶簇','冷铁从深蓝的岩层中长出，晶面上留着细碎的银星。转过最尖的一棱，能看见它们连成了星线。','地火炼器','#a2c6ff','M-22 32L-43-14L-32-25L-17-19L-7-47L11-34L16-7L33-23L44-14L32 31L0 42Z'],
 maple:['锻材','年轮与秋叶','木心里藏着一圈圈年轮。枝梢最后几片红叶被封进薄漆，仍是马岛深秋的颜色。','地火炼器','#ffb07a','M-5 43L-2 15L-38 24L-31 14L-52-11L-27-8L-32-30L-12-18L0-49L12-18L32-30L27-8L52-11L31 14L38 24L3 15L0 43Z'],
 ember:['火种','赤铜莲盏','铜莲托着一簇不灭的火。火心越亮，莲瓣上暗红的铜色越清楚，像熔岩重新流过石缝。','地火炼器','#ff9867','M-42 16Q-14 45 0 37Q22 45 42 16ZM0 15C-47 8-4-25-15-45Q18-27 2-9L25-27Q41 5 0 15Z'],
 coral:['心诀','逐浪双鲤','赤鲤与青鲤首尾相逐。两尾之间留着一道细窄的水路，鱼鳍交替开合，借对方留下的水流前行。','水下游行','#ffa38a','M-48-15Q-15-47 21-13L42-31L38 2L21-8Q-17 15-48-15ZM43 18Q12 48-19 23L-39 37L-37 5L-19 17Q11-10 43 18Z'],
 tide:['灵珠','金边砗磲','贝壳留住了海底的一轮月。珠光随角度在青、紫与浅金之间流转，金丝沿着每道贝肋向外舒展。','地火炼器','#a0faff','M-48 2Q-57-43-26-38Q-18-52 0-42Q18-52 26-38Q57-43 48 2L10 41H-10ZM0-18A18 18 0 1 0 .1-18Z'],
 dragon:['龙族遗珍','金龙戏珠纹','鳞片的一面刻着衔珠游龙，另一面藏着层层水纹。转动它，青金色的光会从鳞根缓缓漫到鳞尖。','鲸海灯会与炼器','#78efd5','M0-46C-57-37-46 18 0 49C46 18 57-37 0-46ZM0-32Q-58-1 0 26Q-22-4 0-32Z']
}
function engraving(d){
 return `<svg class="vaultGlyph" viewBox="-75 -75 150 150" aria-hidden="true"><defs><linearGradient id="vaultColor" x2=".82" y2="1"><stop stop-color="#fff8ce"/><stop offset=".47" stop-color="var(--hue)"/><stop offset="1" stop-color="#ab6a36"/></linearGradient></defs>
 <g stroke="#fcda91" fill="none"><circle r="68" opacity=".3"/><circle r="63" stroke-width=".4"/><circle r="58" stroke-dasharray=".6 5.47" stroke-width="2"/></g><path d="${d}" fill-rule="evenodd" stroke="#ffe1ad" stroke-width=".6" fill="url(#vaultColor)"/></svg>`
}
export function treasury(root,id,{sfx=()=>{}}={}){
 const c=cache(id)||cache('dragon')
 const [kind,detail,history,where,hue,path]=collection[c.id]
 const ally=beasts.find(b=>b.need===c.id)
 root.innerHTML=`<section class="vaultScene" style="--hue:${hue}" aria-label="${c.name}藏品">
 <header><div>${icon('bag')}<span>山海藏珍</span><i></i>${c.where} · ${c.name}</div>${btn('track/'+c.id,'重访','compass','vaultReturn','重访'+c.where)}${round('back','close','收起藏品')}</header>
 <div class="vaultStage"><div class="vaultPane">${engraving(path)}</div>
 <div class="vaultTools"><button type="button" data-vault="replay">${icon('undo')}重看开匣</button><button type="button" data-vault="outside">${icon('bag')}看外匣</button><span></span><button type="button" data-vault="inside">${icon('eye')}看箱内</button></div></div>
 <div class="vaultNotes sheet-scroll"><div class="vaultMeta"><i></i>${kind}<b>·</b>${detail}</div>
 <h2>${c.loot}</h2><p>${history}</p>
 <div class="vaultEffect"><h3>${icon('spark')}${where}</h3><p>${c.text}</p>${ally?`<p class="vaultAlly"><b>结缘${ally.name}</b>　${ally.skill} · ${ally.text}。</p>`:''}</div>
 <footer>${btn('discover','山海奇遇','bag')}${btn('back','继续探索','back','solid')}</footer></div>
 </section>`
 return exhibit(root.querySelector('.vaultScene'),c,hue,sfx)
}
