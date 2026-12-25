// Contact sheets of the real WebGL canvas, after tests/lingqi-tour.mjs.
import {hosts,tutors,aides} from '../src/mentors.js'
import {castByCode,castList,candidate} from '../src/cast.js'
import {chromium} from 'playwright'
import {readFileSync,existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const version=JSON.parse(readFileSync('package.json')).version
const shots='tmp/lingqi/'
if(!existsSync(shots+'M01.jpg'))throw Error('请先运行 node tests/lingqi-tour.mjs')
mkdirSync('gallery',{recursive:true})
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:2040,height:1050},offline:true})
 const brushUrl=pathToFileURL('node_modules/@fontsource/ma-shan-zheng/400.css').href
 await p.goto(pathToFileURL('README.md').href)
 const face=(q,tag)=>{
  const avatar=castByCode(q.code)
  const path=pathToFileURL(shots+q.code+'.jpg').href
  return `<figure><img src="${path}" alt="${avatar.name}"><figcaption><b>${avatar.name}</b><span>${tag}</span></figcaption></figure>`
 }
 const styles=`
 @import url("${brushUrl}");
 *{box-sizing:border-box;margin:0}
 body{--paper:#ffefcd;--gold:#efcb88;background:radial-gradient(ellipse at top,#25494c,#142c35 59%,#0c1d26);color:var(--paper);font-family:"Songti SC",serif;padding:38px 56px 31px}
 .rule{position:absolute;inset:16px;border:1px solid #f7d79e5e}
 header,footer{display:flex;justify-content:space-between;align-items:center}
 header{margin-bottom:29px}
 .title,.seal,.series{display:flex;align-items:center}
 h1{font:normal 75px/1.1 "Ma Shan Zheng","Songti SC",serif;letter-spacing:.09em}
 .seal{font:500 19px/1.07 "Songti SC",serif;justify-content:center;background:#913621;border:3px double #ecc08b;padding:6px 8px;border-radius:6px;transform:rotate(4deg);margin-left:12px}
 .series{text-align:right;font-size:25px;letter-spacing:.16em;line-height:1.7;color:#e2d5ba;gap:28px}
 .number{font:italic 56px Georgia;color:var(--gold);padding-left:27px;border-left:1px solid #b9986780}
 .series span{font:500 19px Georgia;letter-spacing:.2em}
 main{display:grid;gap:18px}
 article{border:1px solid #efcc8966;background:#0b222a99;padding:9px;position:relative;border-radius:8px}
 .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 figure{position:relative;border-radius:4px;overflow:hidden}
 img{width:100%;aspect-ratio:.908;object-fit:cover;display:block}
 figcaption{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:9px 3px 12px;background:linear-gradient(#183e40,#122d34)}
 figcaption b{font-size:34px;letter-spacing:.08em;color:#fff5dc;font-weight:600}
 figcaption span{font:400 23px/1.42 'Songti SC',serif;letter-spacing:.07em;color:var(--gold)}
 h3{display:flex;align-items:center;gap:15px;padding:6px 9px 14px;font:600 32px/1.22 "Songti SC",serif;letter-spacing:.12em}
 h3 i{font:normal 39px/1 'Ma Shan Zheng',serif;text-align:center;width:54px;height:51px;padding:5px;border-radius:10px 2px;border:1px solid currentColor;letter-spacing:0}
 h3 small{font:500 22px/1.4 "Songti SC",serif;letter-spacing:.06em;margin-left:auto;color:#b8d6cc}
 footer{font-size:23px;letter-spacing:.1em;padding-top:24px;color:#e0d3b7}
 footer em{font:21px Georgia;color:var(--gold)}
 .plain article{padding:5px}
 .plain figcaption{position:absolute;left:0;right:0;bottom:0;padding-top:46px;padding-bottom:8px;background:linear-gradient(transparent,#04141cf7 64%);gap:0}
 .plain img{aspect-ratio:.785}
 .plain figcaption b{font-size:32px}
 .plain figcaption span{font-size:23px}
 `
 const sheets=[
  ['六艺师徒','问学册','六位先生　六名书僮','点击「问学」进入六艺师徒，选先生请教，找书僮温习。',3,tutors.map((q,i)=>`<article><h3><i style="color:${q.place.color}">${q.art}</i>${q.place.name}<small>${q.topic}</small></h3><div class="pair">${face(q,q.job+' · 岛主')}${face(aides[i],q.art+'艺书僮')}</div></article>`)],
  ['二十五岛主','山海志','十岛防区　六艺学堂　九处游境','打开「问学」中的「各岛岛主」，或在岛上点击人物名牌。',5,hosts.map(q=>'<article>'+face(q,q.place.name)+'</article>')],
  ['照影二十相','照影台','男侠十相　女侠十相','在封面选择「照影造型」，进入男侠或女侠后点选画像。',5,castList.filter(q=>candidate(q.id)).map(q=>'<article>'+face(q,q.code+' · '+q.job)+'</article>')]
 ]
 for(const [i,[title,book,sub,tip,cols,list]] of sheets.entries()){
  const html=`<html lang="zh-CN"><meta charset="utf-8"><style>${styles}</style><body><div class="rule"></div>
   <header><div class="title"><h1>${title}</h1><span class="seal">鲸海<br>纪元</span></div>
   <div class="series"><div>${sub}<br><span>剑气长城　·　${book}</span></div><div class="number">0${i+1}</div></div></header>
   <main class="${i?'plain':''}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${list.join('')}</main>
   <footer><p>${tip}</p><div>三维实机取景　<em>v${version}</em></div></footer></body></html>`
  await p.setContent(html)
  const height=await p.evaluate(async()=>{
   await document.fonts.ready
   await Promise.all([...document.images].map(q=>q.decode()))
   return Math.ceil(document.querySelector('footer').getBoundingClientRect().bottom+42)
  })
  await p.setViewportSize({width:2040,height})
  await p.screenshot({path:'gallery/'+title+'-v'+version+'.jpg',quality:96})
  console.log(title,cols,list.length,height)
 }
}finally{await b.close()}
