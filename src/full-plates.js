const plateIds=new Set([16,17,18,19,20,21,22,24,26,27,29,30,31,33,35,36,37,38,39,40,41,42,43,44,50,51,52,56,57,58,60])
export const hasPlate=id=>plateIds.has(id)
export function fullPlate(id){
 switch(id){
  case 16:return require('../full/M01.webp')
  case 17:return require('../full/M02.webp')
  case 18:return require('../full/M03.webp')
  case 19:return require('../full/M04.webp')
  case 20:return require('../full/M05.webp')
  case 21:return require('../full/M06.webp')
  case 22:return require('../full/M07.webp')
  case 24:return require('../full/M09.webp')
  case 26:return require('../full/F01.webp')
  case 27:return require('../full/F02.webp')
  case 29:return require('../full/F04.webp')
  case 30:return require('../full/F05.webp')
  case 31:return require('../full/F06.webp')
  case 33:return require('../full/F08.webp')
  case 35:return require('../full/F10.webp')
  case 36:return require('../full/N01.webp')
  case 37:return require('../full/N02.webp')
  case 38:return require('../full/N03.webp')
  case 39:return require('../full/N04.webp')
  case 40:return require('../full/N05.webp')
  case 41:return require('../full/N06.webp')
  case 42:return require('../full/N07.webp')
  case 43:return require('../full/N08.webp')
  case 44:return require('../full/N09.webp')
  case 50:return require('../full/N15.webp')
  case 51:return require('../full/B01.webp')
  case 52:return require('../full/B02.webp')
  case 56:return require('../full/B06.webp')
  case 57:return require('../full/B07.webp')
  case 58:return require('../full/B08.webp')
  case 60:return require('../full/B10.webp')
 }
 return ''
}
const shelf=new Map()
export function fullBodyImage(id){
 if(!hasPlate(id)||typeof Image==='undefined'||typeof document==='undefined')return null
 const img=shelf.get(id)||new Image()
 if(!shelf.has(id)){
  img.decoding='async'
  img.src=fullPlate(id)
 }
 shelf.delete(id);shelf.set(id,img)
 while(shelf.size>7)shelf.delete(shelf.keys().next().value)
 return img
}
