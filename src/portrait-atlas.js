import {fullBodyImage} from './full-plates.js'
import {regionFaces,regionOf} from './region-face.js'
import {castById} from './cast.js'
import {castPhoto} from './cast-images.js'
export const sourceFor=id=>castById(id)||regionFaces[id]
const stock=new Map()
export const originalIds=[0,8,7,9]
export function portraitImage(id){
 if(typeof Image==='undefined'||typeof document==='undefined'||(!originalIds.includes(id)&&!castById(id)))return null
 fullBodyImage(id)
 if(!stock.has(id)){
  const pic=new Image()
  pic.src=id>=16?castPhoto(id):id===0?require('../portraits/凌霄.webp'):id===7?require('../portraits/望岳.webp'):id===8?require('../portraits/飞霜.webp'):require('../portraits/晚荷.webp')
  while(stock.size>=14){
   const n=stock.size
   for(const [key,image] of stock)if(key>=16&&image.complete){stock.delete(key);break}
   if(n===stock.size)break
  }
  stock.set(id,pic)
 }
 const entry=stock.get(id)
 stock.delete(id);stock.set(id,entry)
 return entry
}
export function portraitId(f){
 if(!f||f.animal)return -1
 if(originalIds.includes(f.likeness)||castById(f.likeness))return f.likeness
 const id=regionOf(f)?.id
 return originalIds.includes(id)?id:-1
}
export function dressedHair(f,id){
 const base=sourceFor(id)?.face
 return base&&!f.tress&&['pin','coif','fringe'].every(k=>f[k]===base[k])?id:-1
}
if(typeof window!=='undefined'&&typeof document!=='undefined')for(const i of originalIds)portraitImage(i)

