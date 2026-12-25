import {boards, enemies, towers, challengeText, challenges,twinWave,pressure,leakTip} from './ward-model.js'
export function audit(s){
 const line=s.towers.map((t,i)=>{
  const before=s.history?.[i]
  const mixed=!!before?.mixed||!!(before?.kind&&t&&before.kind!==t.kind)
  return {id:i,damage:(before?.damage||0)+(t?.damage||0)-(t?.baseDamage||0),kills:(before?.kills||0)+(t?.kills||0)-(t?.baseKills||0),kind:t?.kind||before?.kind,since:t?.since||0,mixed}
 })
 const sum=line.reduce((tot,t)=>tot+t.damage,0),sorted=line.filter(x=>x.kind&&x.damage>0).sort((a,b)=>b.damage-a.damage),leader=sorted[0]
 const quiet=line.find(x=>x.kind&&x.since<s.wave&&x.damage<1&&s.towers[x.id])
 const arrived=pressure(s)
 const tip=twinWave(s)&&arrived==='dragon'?'两条蜃龙各会消耗 6 点耐久。先让穿杨弩台优先瞄准「强敌」，再利用移阵，把前线的塔调到山门附近。':arrived?leakTip(s,arrived):quiet?'第 '+(quiet.id+1)+' 处还没有伤害记录。前线守得稳时，可以把资源移到更需要的地方。第 4 潮起，作战中每潮可移阵一次。':s.combo?'寒印留在潮灵身上，焰塔的爆炸伤害提高了 68%。试试让霜钟兼顾两条路。':s.towers.some(t=>t?.kind==='frost')?'霜钟的寒印可供周围的弩台和焰塔利用。试着让它们的射程重合。':'钟声响起时，潮灵会被减速。把霜钟建在两条路的交会处试试。'
 return {line,sum,leader,sorted,quiet,arrived,tip}
}
// Draw in the orientation used by the 3D camera, including a phone held upright
// and an orbit chosen by the player. Labels stay readable at every angle.
function map(s,data,{theta=0,st=1}={}){
 const b=boards[s.map],co=Math.cos(theta),si=Math.sin(theta)
 const project=({x,z})=>({x:x*co-z*si,y:(x*si+z*co)*st})
 const sites=b.sites.map(project),end=project(b.end)
 const paths=b.routes.map(r=>r.nodes.filter((_,i)=>i%4===0).map(project))
 const all=[...sites,...paths.flat(),end],X=all.map(p=>p.x),Y=all.map(p=>p.y)
 const left=Math.min(...X)-.96,top=Math.min(...Y)-.96
 const w=Math.max(...X)-left+.96,h=Math.max(...Y)-top+.96
 const route=paths.map(path=>path.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join('')).join('')
 const points=sites.map(({x,y},i)=>{
  const v=data.line[i],ratio=data.leader?v.damage/data.leader.damage:0
  const color=v.mixed?'#e1cafa':towers[v.kind]?.color||'#95aeb2'
  return `<circle cx="${x}" cy="${y}" r="${(.67+Math.sqrt(ratio)*.66).toFixed(2)}" fill="${color}" fill-opacity=".22"/><circle cx="${x}" cy="${y}" r=".64" fill="#102c36" stroke="${color}" stroke-width=".08"/><text x="${x}" y="${y+.267}" text-anchor="middle" font-family="sans-serif" font-size=".78" font-weight="700" fill="${color}">${i+1}</text>`
 }).join('')
 const svg=`<svg role="img" class="wd-reviewmap" viewBox="${left} ${top} ${w} ${h}" aria-label="阵位编号和累计伤害"><rect x="${left}" y="${top}" rx="1.2" width="${w}" height="${h}" fill="#183a40"/><path d="${route}" stroke="#f8cf8b" opacity=".46" stroke-width=".49" fill="none"/><circle cx="${end.x}" cy="${end.y}" r=".73" fill="#cc6649"/><text x="${end.x}" y="${end.y+.28}" font-size=".79" text-anchor="middle" fill="#fff2cf">门</text>${points}</svg>`
 return {svg,tall:h>w*1.028}
}
export function reviewHTML(s,view){
 const d=audit(s),objective=challenges[s.map],{svg,tall}=map(s,d,view)
 const chart=d.sorted.slice(0,4).map(({id,kind,kills,damage,mixed})=>`<div><b style="color:${mixed?'#e1cafa':towers[kind].color}">${id+1} · ${mixed?'轮换':towers[kind].name}</b><span>${Math.round(damage)} 伤害</span><span>${kills} 击退</span></div>`).join('')
 const spans=s.summary.map(({wave,slain,lost})=>`<div class="${lost?'wd-breach':''}"><strong>第${wave}潮</strong><small>退 ${slain}　漏 ${lost}</small></div>`).join('')
 return `<div class="wd-forecast${tall?' wd-vertical':''}"><div>${svg}<small>光圈越大，累计伤害越高</small></div><div class="wd-impact">${chart||'潮灵还没有进入箭塔的射程。'}<small>按阵位显示伤害前四，保留回收塔的贡献。减速、共鸣和落雷另有作用。</small></div></div>
 <p class="wd-tiptext">${d.tip}</p>
 <div class="wd-surges">${spans}</div>
 <h3>自选 · ${objective.name}</h3>
 <p>${objective.goal}　${challengeText(s)}${s.shifts?'　移阵 '+s.shifts+' 次':''}</p>`
}
