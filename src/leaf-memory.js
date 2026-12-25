// Newest leaf stays in the original field so older local records need no rewrite.
// A timestamp of zero identifies the undated original letter.
export function underTree(s){
 const leaves=[]
 if(typeof s.wish==='string'&&s.wish.trim())leaves.push({at:s.leafAt||0,ink:s.wish})
 if(Array.isArray(s.fallen))for(const v of s.fallen){
  if(v&&Number.isSafeInteger(v.at)&&typeof v.ink==='string'&&v.ink.trim())leaves.push(v)
 }
 return leaves
}
// Null key means a new leaf, null ink means remove exactly the selected leaf.
export function changeLeaf(s,key,ink,save,now=Date.now()){
 const list=underTree(s)
 if(ink!==null&&(typeof ink!=='string'||!ink.trim()||ink.length>680))return false
 if(key==null){
  if(ink===null)return false
  key=Math.max(now,(list[0]?.at||0)+1)
  list.unshift({at:key,ink})
 }else{
  const i=list.findIndex(v=>v.at===key)
  if(i<0)return false
  if(ink===null)list.splice(i,1)
  else list[i]={at:key,ink}
 }
 const {wish,leafAt,fallen}=s
 s.wish=list[0]?.ink||'';s.leafAt=list[0]?.at||0;s.fallen=list.slice(1)
 try{if(save())return {at:key,count:list.length}}catch{}
 Object.assign(s,{wish,leafAt,fallen})
 return false
}
