export const beasts=[
 {id:'crane',name:'丹顶仙鹤',glyph:'wing',skill:'鹤举',text:'乘风直上，越过高峰',where:'初遇即结缘',need:'',speed:12,lift:16,zoom:8.63,active:1.17,wait:4.5,color:'#ffdda2'},
 {id:'qilin',name:'青玉麒麟',glyph:'compass',skill:'寻珍',text:'踏水如平地，追踪最近的陆上宝匣',where:'剑屿东洞',need:'cave',speed:16,lift:8,zoom:7.28,active:9,wait:3,color:'#92f5d6'},
 {id:'pegasus',name:'照夜天马',glyph:'horse',skill:'逐日',text:'朝视野前方冲刺，途中可转向',where:'丹枫马岛',need:'maple',speed:19,lift:12,zoom:8.5,active:1.09,wait:4,color:'#ffe7b4'},
 {id:'dragon',name:'沧海青龙',glyph:'wave',skill:'龙门',text:'留一道门，再用一次回到此处',where:'龙宫正殿',need:'dragon',speed:17,lift:13,zoom:10.42,active:1.38,wait:1.45,color:'#83eaff'}
]
export const beastOf=id=>beasts.find(a=>a.id===id)
export function bonded(state,id){
 const a=beastOf(id)
 return !!a&&(!a.need||!!state?.found?.['cache/'+a.need]||!!state?.modes?.ling?.allies?.[id])
}
// Hand-drawn seal outlines for the four companions.
const seals={
 crane:'M4 35l13-8C7 16 18 6 25 6c11 0 13 13 7 19l-2 1Q28 9 20 17c-6 7 9 9 15 20l6 8q-20 3-24-10M18 28l6 1-5 3M23 39q5-2 10 3M9 19l-4-2m7-5L8 8',
 qilin:'M9 36l7-9-1-6-9-8q8 0 14 6l3-4-2-8m3 8 5-12m-1 8 6-2m-6 8 8-3 4-7m-3 11-6 5q12 0 12 9l-5-1 4 10-13-4-5 4-10-4zM19 26l4 1-3 3M17 36q4-5 10-2l4-6',
 pegasus:'M8 34l8-14-3-10 9 5L32 7l-1 8q13 5 11 20l-5-5 1 8-7-4-2 8-6-4 3-12-9 10-7 1zM20 22l3 1-2 2M29 16q7 4 6 10M12 30l4 2M6 19l5 3M5 26h4',
 dragon:'M6 29l9-6 1-4-8-5 12 1 1-6 4 5 9-5 4-6m-3 11-6 4 10 1-5 4q11 8 4 17l-3-8-6 8-1-8-9 6-8-1-4-3 13-2 5-6M17 24l7-2-4 5M10 28Q7 21 3 24m6 8Q6 41 3 39'
}
export function beastMenu(state,trek){
 if(!trek)return ''
 const cards=beasts.map(a=>{
  const free=bonded(state,a.id),here=trek.mode===a.id
  const action=here?'motion/land':free?'motion/'+a.id:'track/'+a.need
  const label=here?'降落':free?'骑乘':'寻匣'
  return `<button type="button" class="beastCard ${free?'pledged':''}" data-a="${action}" style="--sigil:${a.color}">
   <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1" aria-hidden="true"><path d="${seals[a.id]}"/></svg>
   <span><b>${a.name}</b><small>${free?a.skill+' · '+a.text:a.where+' · 开匣结缘'}</small></span>
   <em>${label} ›</em></button>`
 }).join('')
 return `<section class="beastList"><h3>神兽结缘 <small>${beasts.filter(a=>bonded(state,a.id)).length} / 4</small></h3>
  <div>${cards}</div></section>`
}
