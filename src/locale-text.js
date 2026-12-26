import {screenText} from './locale-screen.js'
import {opening} from './locale-opening.js'
import {world} from './locale-world.js'
import {friends} from './locale-friends.js'
import {actions} from './locale-actions.js'
import {english} from './locale-english.js'

export const languages=[
 ['zh','简体中文'],['en','English'],['ja','日本語'],['ko','한국어'],['fr','Français'],['de','Deutsch'],['es','Español'],['pt','Português'],['it','Italiano'],['ru','Русский'],['ar','العربية'],['hi','हिन्दी'],['id','Bahasa Indonesia'],['vi','Tiếng Việt'],['th','ไทย']
]
const codes=languages.map(q=>q[0])
export function localeCode(key){
 const raw=String(key||'').toLowerCase().trim().split(/[-_]/)[0]
 return raw==='cn'?'zh':codes.includes(raw)?raw:''
}
const lines=[screenText,opening,world,friends,actions,english]
let data
export function dictionary(){
 if(!data){
  data=new Map()
  for(const group of lines)for(const line of group.trim().split('\n')){
   if(!line.trim())continue
   const values=line.split('|')
   if(!data.has(values[0]))data.set(values[0],values)
  }
 }
 return data
}
export function localize(input,lang){
 const i=codes.indexOf(localeCode(lang))
 if(i<=0||typeof input!=='string'||!/[\u3400-\u9FFF]/.test(input))return input
 const dict=dictionary()
 const word=key=>{const row=dict.get(key);return row?.[i]||row?.[1]}
 const key=input.trim()
 const result=word(key)||compose(key,word)
 return !result||result===key?input:input.replace(key,()=>result)
}
// Handle interpolations separately from fixed strings. Captured player names
// are copied verbatim, even if a name happens to equal an interface label.
function compose(key,word){
 if(!key||!/[\u3400-\u9fff]/.test(key))return null
 const tr=s=>word(s)||s
 const fmt=(id,...args)=>tr(id).replace(/\{(\d+)\}/g,(_,n)=>args[n])
 let m
 if((m=key.match(/^鲸海纪元 · 剑气长城 · 凌霄篇( v[\d.]+)?$/)))return 'Jinghai Chronicles · Skyward'+(m[1]||'')
 if((m=key.match(/^已为 (.+) 记下这段旅程$/)))return fmt('profile.saved',m[1])
 if((m=key.match(/^解除与 (.+) 的好友关系？之后只能在同队时交易。$/)))return fmt('friend.remove',m[1])
 if((m=key.match(/^(.+) (向你招手|来到了鲸海|想加你为好友|接受了你的名帖)$/)))return m[1]+' '+tr(m[2])
 if((m=key.match(/^已向 (.+) 递交名帖$/)))return fmt('friend.sent',m[1])
 if((m=key.match(/^与 (.+) (成为好友|已解除好友关系|的名帖已收回)$/)))return tr(m[2])+' · '+m[1]
 if((m=key.match(/^联机库存 · (.+)$/)))return tr('联机库存')+' · '+m[1]
 if((m=key.match(/^(.+) · ([a-f0-9]{4})　每件 (\d+)$/)))return m[1]+' · '+m[2]+' · '+tr('每件')+' '+m[3]
 if((m=key.match(/^将 (\S+) (×\d+) 赠给 (.+) · ([a-f0-9]{4})？赠出后无法撤回。$/)))return fmt('gift.confirm',tr(m[1])+' '+m[2],m[3]+' · '+m[4])
 if((m=key.match(/^将 (\S+) (×\d+) 领回本机百宝箱？领回后不能再与好友交易。$/)))return fmt('claim.confirm',tr(m[1])+' '+m[2])
 if((m=key.match(/^上架 (\S+) (×\d+)，每件 (\d+)，共 (\d+) 贝钱？$/)))return fmt('offer.confirm',tr(m[1])+' '+m[2],m[3],m[4])
 if((m=key.match(/^向 (.+) 购买 (\S+) (×\d+)，合计 (\d+) 贝钱？$/)))return fmt('buy.confirm',tr(m[2])+' '+m[3],m[1],m[4])
 if((m=key.match(/^撤回 (\S+) (×\d+)，合计 (\d+) 贝钱？$/)))return fmt('withdraw.confirm',tr(m[1])+' '+m[2],m[3])
 if((m=key.match(/^(.+) (赠你 |买走)(\S+) (×\d+)(?: · 贝钱 (.+))?$/)))return m[1]+' · '+tr(m[2].trim())+' '+tr(m[3])+' '+m[4]+(m[5]?' · '+tr('贝钱')+' '+m[5]:'')
 if((m=key.match(/^买入 (.+) 的(\S+) (×\d+) · 贝钱 (.+)$/)))return tr('买入')+' · '+m[1]+' · '+tr(m[2])+' '+m[3]+' · '+tr('贝钱')+' '+m[4]
 if((m=key.match(/^赠予 (.+) · (\S+) (×\d+)$/)))return tr('赠礼')+' · '+m[1]+' · '+tr(m[2])+' '+m[3]
 if((m=key.match(/^第 (\d+) 包物品已存入本机百宝箱$/)))return tr('存入本机')+' · #'+m[1]
 if((m=key.match(/^好友 (\d+) 人$/)))return tr('好友')+' '+m[1]
 if((m=key.match(/^同游码 ([A-Z2-9]{6})$/)))return tr('同游码')+' '+m[1]
 if((m=key.match(/^通过任意八个不同的六艺关卡，唤醒广场石刻。已过 (\d+) \/ (\d+) 关。(.*)$/)))return fmt('atlas.goal',m[1],m[2])+(m[3]?' '+tr(m[3]):'')
 if((m=key.match(/^再获 (\d+) 点见闻，解锁「(.+)」$/)))return fmt('rank.next',m[1],tr(m[2]))
 if((m=key.match(/^转动诗里的星星，找出藏在深处的图案。已点亮 (\d+) \/ (\d+) 幅。$/)))return fmt('journal.stars',m[1],m[2])
 if((m=key.match(/^第\s*(\d+)\s*(阶|轮|关)$/)))return tr(m[2])+' '+m[1]
 if((m=key.match(/^最近 (\d+) 笔$/)))return tr('最近')+' '+m[1]
 if((m=key.match(/^同游 (\d+)$/)))return tr('同游')+' '+m[1]
 if((m=key.match(/^(.+)配色$/))&&word(m[1]))return tr(m[1])+' · '+tr('主色')
 if((m=key.match(/^染得「(.+)」$/)))return tr('染衣')+' · '+tr(m[1])
 if((m=key.match(/^(\S+) (×\d+) (随身持有|待提货)$/)))return tr(m[1])+' '+m[2]+' · '+tr(m[3])
 if((m=key.match(/^(随身|箱内|联机库存) (\d+(?: \/ \d+)?)\s*(?:　| +)(随身|取出后可使用)(.*)$/)))return tr(m[1])+' '+m[2]+' · '+tr(m[3])+m[4]
 if((m=key.match(/^([A-Z]) (.+)$/))&&word(m[2]))return m[1]+' '+tr(m[2])
 if((m=key.match(/^([a-zA-Z0-9≋+◇✓✦›←→% /]+)\s+(.+)$/))&&word(m[2]))return m[1]+' '+tr(m[2])
 if((m=key.match(/^(.+)\s+([a-zA-Z0-9≋+◇✓✦›←→% /]+)$/))&&word(m[1]))return tr(m[1])+' '+m[2]
 if((m=key.match(/^(.+?)\s*([+−×]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+)?(?:\s*m|\s*s|%)?)$/))&&word(m[1]))return tr(m[1])+' '+m[2]
 if((m=key.match(/^([\d.]+)\s*(.+)$/))&&word(m[2]))return m[1]+' '+tr(m[2])
 if((m=key.match(/^(去见|前往|飞往|抵达|给|回信给|开启|此刻在|打开)(.+?)(?:回信)?$/))&&word(m[1])&&word(m[2]))return tr(m[1])+' '+tr(m[2])
 // Split known sentence groups before treating spaced dots as UI separators.
 // This keeps complete prose and decimal numbers intact.
 const sentences=key.split(/(?<=。)\s*(?=.)/)
 if(sentences.length>1&&sentences.every(s=>word(s)))return sentences.map(tr).join(' ')
 const parts=key.split(/[·／　]/.test(key)?/(\s*[·／]\s*|　+)/:/(，(?=[^。]*$))/)
 if(parts.length<=1)return null
 const translated=parts.map((q,n)=>n%2?q:word(q)||compose(q,word)||q)
 if(translated.every((q,n)=>q===parts[n]))return null
 return translated.map((q,n)=>n%2?(q.includes('／')?' / ':q==='，'?', ':' · '):q).join('')
}
