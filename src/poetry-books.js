// One work can occur in several books. Seals are keyed to a work, not a page.
// Page numbers are printed numbers in the edition recorded in review/诗词核对.md.
import {readingCards} from './poetry-scrolls.js'
import {verses} from './verse-book.js'

const semesters=[
 [[42,16,1],[43,29,1],[44,58,1],[26,62],[45,82,1],[46,102,1]],
 [[1,12,1],[47,23,1],[48,35,1],[0,39],[49,61],[50,62],[51,110,1]],
 [[52,12,1],[53,37,1],[2,39],[6,40],[3,81],[27,82],[54,93,1]],
 [[55,1],[56,2],[57,12,1],[8,69],[58,70],[59,98,1],[60,111,1]],
 [[61,12,1],[39,14],[10,14],[62,15],[63,26,1],[7,82,1],[4,84],[25,84],[35,85],[64,94,1]],
 [[65,2],[66,2],[67,3],[68,14,1],[69,42,1],[70,44],[71,44],[72,45],[73,94,1]],
 [[74,4,3],[75,12,1],[76,34],[77,34],[78,35],[79,58,1],[24,86,1],[80,117],[81,117],[82,118],[83,121,1]],
 [[84,2],[85,2],[22,3],[1001,14,1],[86,32,1],[87,62,1],[5,100,1],[88,102],[89,102],[90,103]],
 [[91,48,1],[92,52],[93,52],[94,53],[95,90,1],[96,92],[9,92],[97,93],[98,100,1],[99,114,1]],
 [[100,2],[101,2],[102,3],[95,16,1],[11,38,1],[103,54],[104,54],[105,55],[33,68,1],[24,68,1],[106,106,1]],
 [[107,8],[108,8],[14,9],[86,12,1],[1002,14],[1003,15,4],[109,48,1],[110,66,1],[111,91],[112,91],[113,92],[114,96,1]],
 [[115,11],[116,11],[117,12],[118,18,1],[119,58],[120,58],[121,59],[122,111,2],[110,112,2],[36,113,2],[97,114,2],[60,115,2],[123,116,2],[124,117,2],[125,118,2],[41,119,2],[126,120,2]]
]
const oldTerms=[
 [42,26,43,44,45,46],[1,48,0,47,49,50,51],[52,53,2,6,3,54,27],[56,55,57,58,8,59,63],
 [61,10,75,62,25,35,39,7,64],[65,66,67,68,70,71,72,69,73],
 [74,4,76,77,78,79,81,80,82,83],[84,85,22,1001,86,87,5,88,89,90],
 [127,91,92,93,94,96,9,128,98,99,109],[100,101,102,95,11,103,104,105,33,24,106],
 [107,108,14,114,1002,1003,129,130,111,112,113],[115,116,117,118,119,120,121,122,110,36,97,60,123,124,125,41,126]
]
// 《义务教育语文课程标准（2022年版）》附录 1，按课标序号排列，节选沿用课本范围。
export const recommended=[
 26,118,27,42,46,55,130,33,2,1,80,81,88,4,110,72,0,45,6,48,24,7,25,83,8,36,65,86,9,69,
 98,89,95,97,39,111,57,49,68,53,44,59,3,47,10,71,112,87,60,70,123,113,108,35,66,77,82,67,92,
 104,100,84,50,58,129,99,93,124,106,90,120,121,61,94,56
]
export const catalogue=[...verses,...readingCards]
const entries=new Map(catalogue.map(v=>[v.id,v]))
export const pageOf=id=>id==null||id===''?undefined:entries.get(Number(id))
const modes=['课文','日积月累','古诗词诵读','课后阅读','阅读链接']
export const grades='一二三四五六'
export const books=semesters.map((rows,i)=>({
 grade:1+(i>>1),term:i%2?'下':'上',label:grades[i>>1]+'年级'+(i%2?'下':'上')+'册',
 rows:rows.map(([id,p,k=0])=>({id,p,kind:modes[k]})),old:oldTerms[i]
}))
export const publicIds=[...new Set(semesters.flatMap(rows=>rows.map(r=>r[0])))]
export const textbookIds=publicIds.filter(i=>!pageOf(i).card)
export const suReading=[131,26,45,56,42,44,59,60,0,118,2,1004,36,1,95,68,10,9,62,121,52,72,100,71,6,8,69,134,140,12,39,132,46,135,70,3,112,133,50,49,53,47,61,136,137,24,22,124,85,1002,108,58,105,92,138,139,99,82,13,98,90,120,141,142,143,144]
export const selections=[
 ['classics','课标推荐 75 篇',recommended],
 ['su','苏教旧版选读',suReading],
 ['sky','九天原选 42 篇',verses.slice(0,42).map(v=>v.id)],
 ['tang','唐代诗词',verses.filter(v=>v.era==='唐').map(v=>v.id)],
 ['song','宋代诗词',verses.filter(v=>v.era==='宋').map(v=>v.id)],
 ['more','历代诗文',verses.filter(v=>!['唐','宋'].includes(v.era)).map(v=>v.id)]
]
export const shared=id=>books.flatMap((book,i)=>{
 const slot=book.rows.find(row=>row.id===id)
 return slot?[{...slot,i,name:grades[i>>1]+book.term}]:[]
})
export const idsFor=(shelf,term)=>shelf==='now'?books[term].rows.map(r=>r.id):shelf==='old'?books[term].old:selections.find(row=>row[0]===shelf)?.[2]||[]
export function locate(v,shelf='now',term=0){
 if(idsFor(shelf,term).includes(v.id))return {shelf,term}
 const find=b=>b.rows.some(r=>r.id===v.id)
 let n=books.findIndex(find)
 if(n>=0)return {shelf:'now',term:n}
 n=books.findIndex(b=>b.old.includes(v.id))
 if(n>=0)return {shelf:'old',term:n}
 return {shelf:v.id<42?'sky':'su',term}
}
