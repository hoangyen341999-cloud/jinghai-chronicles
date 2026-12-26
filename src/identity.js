import {KEY} from './memory.js'
const INDEX='lingxiao-players-1',CURRENT='lingxiao-selected'
export function nickname(raw){
 const n=typeof raw==='string'?raw.normalize('NFKC').trim():''
 return /^[\p{L}\p{N}_·-][\p{L}\p{M}\p{N}_·-]{0,11}$/u.test(n)?n:''
}
export const sameName=(a,b)=>a.toLowerCase()===b.toLowerCase()
function decode(raw){
 if(raw===null)return []
 const v=JSON.parse(raw)
 if(!Array.isArray(v?.list)||v.list.length>24||!v.list.every(p=>p&&p.name&&typeof p.key==='string'&&(p.key===KEY||/^lingxiao-v5-[a-f0-9]{24}$/.test(p.key))&&nickname(p.name)===p.name))throw Error('无法读取本机名册，已保留原记录')
 return v.list
}
export function players(){
 try{return decode(localStorage.getItem(INDEX))}catch{return []}
}
export function current(){
 const list=players()
 let id
 try{id=sessionStorage.getItem(CURRENT)}catch{}
 if(!id)try{id=localStorage.getItem(CURRENT)}catch{}
 const profile=list.find(p=>p.key===id)||list[0]||{key:KEY,name:''}
 // A reload after import must retain the player that initiated it in this tab.
 try{sessionStorage.setItem(CURRENT,profile.key)}catch{}
 return profile
}
export function selectPlayer(key){
 if(!players().some(p=>p.key===key))throw Error('请重新打开名册')
 localStorage.setItem(CURRENT,key)
 try{sessionStorage.setItem(CURRENT,key)}catch{}
}
export function enroll(raw){
 const name=nickname(raw),before=localStorage.getItem(INDEX)
 let list
 try{list=decode(before)}catch{throw Error('无法读取本机名册，已保留原记录')}
 if(!name)throw Error('请取 1 到 12 个字，可用汉字、字母、数字、·、- 和 _')
 if(list.some(p=>sameName(p.name,name)))throw Error('名册里已有这位玩家，可以直接选择')
 if(list.length>=24)throw Error('本机名册已满')
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
 const key=list.length?KEY+'-'+id:KEY
 if(localStorage.getItem(INDEX)!==before)throw Error('名册刚刚更新，请再试一次')
 localStorage.setItem(INDEX,JSON.stringify({list:[...list,{key,name}]}))
 selectPlayer(key)
 return {key,name}
}
