// Hand-drawn night crossing. Keep the moving groups small. Unrelated to the
// game RNG, so that receiving a seal never changes another challenge's seed.
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const star=(x,y,r)=>`<use href="#wrStar" transform="translate(${x} ${y}) scale(${r})"/>`
const lantern=(x,y,s,i)=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="wrLamp" style="--i:${i}">
 <circle r="33" fill="url(#wrAura)"/><path d="M-6-7Q0-10 6-7L4.5 7Q0 10-4.5 7Z" fill="url(#wrFlame)" stroke="#ffcf71"/>
 <path d="M-2-7L-1.6 7M2-7L1.6 7M0 9V13" stroke="#ff984d" stroke-width=".65" opacity=".8"/></g></g>`

const moon=`<circle cx="320" cy="123" r="173" fill="url(#wrAura)" opacity=".65"/>
 <g class="wrDisc" fill="none" stroke="#ffce81" stroke-width=".8">
 <circle cx="320" cy="123" r="93" stroke-dasharray="1 3.06" stroke-width="3"/>
 <circle cx="320" cy="123" r="105" stroke-dasharray="35 4 4 3 6 3" opacity=".72"/>
 <circle cx="320" cy="123" r="108" opacity=".42"/>
 ${repeat(12,i=>`<path transform="rotate(${i*30} 320 123)" d="M320 8L324 18L320 27L316 18Z" fill="#ffdb8e"/>`)}
 </g>
 <circle cx="320" cy="123" r="87" fill="url(#wrMoon)" stroke="#ffe2a0" stroke-width="2"/>
 <g fill="none" stroke="#ffdd99" stroke-width="1.3" stroke-linecap="round">
 <path d="M192 105h67c11 0 9-10 3-10s-7 6-3 6M229 109h-48m18-4c-8-4 1-13 5-6 1-14 20-16 23-6 6-6 16-2 13 5h-21"/>
 <path d="M381 83h77m-50 4h65m-70-8h24c-2-9-11-9-14-5 1-12-18-16-23-3-7-6-9 4-6 5s4-1 2-3M365 83h10"/>
 </g>`

const pagoda=`<g fill="#153746" stroke="#ffd282" stroke-width=".74">
 <path d="M205 167L256 118L269 122L289 90L308 112L322 86L339 109L356 95L396 136Z"/>
 <path d="M244 139L288 105L277 127L306 109L329 120L370 105L416 138Z" fill="#186169"/>
 <path d="M321 57V76M313 80h16v30h-16Z"/>
 ${repeat(3,i=>`<g transform="translate(321 ${77+i*12}) scale(${.82+.19*i})">
 <path d="M-21-4Q-12 0 0-10Q12 0 21-4L16 0L0 1L-16 0Z"/>
 <path d="M-10 1v11M10 1v11M-16 0v4M16 0v4"/>
 <path d="M-6 4v4M-2 4v4M2 4v4M6 4v4" stroke="#fff0a6" stroke-width="2"/>
 </g>`)}
 <path d="M283 124v-18l-8 5 8-12 5 9-4-2M365 123v-19l-6 3 6-12 6 12-5-3M377 133v-20l-6 3 6-12 6 12-5-3" fill="#184b54"/>
 <circle cx="321" cy="57" r="20" fill="url(#wrAura)" stroke="none"/>${star(321,57,6)}
 </g>`

const whale=`<g class="wrWhale">
 ${pagoda}
 <path d="M337 167Q361 239 429 234C404 222 403 178 371 159Z" stroke="#ffda8a" fill="#164a60"/>
 <path id="wrBody" d="M178 178C157 133 115 119 70 129C106 133 92 172 161 185C130 183 112 198 86 187C114 224 157 214 178 193C240 195 296 235 392 210C452 195 516 146 509 127C501 102 405 97 315 118C243 134 209 189 178 178Z" fill="url(#wrBlue)" stroke="#ffe799" stroke-width="1.45"/>
 <path d="M74 129Q138 131 167 177M110 148Q135 148 160 172M92 192Q118 214 162 191M182 184Q210 201 291 155T447 108" stroke="#a9ffe9" fill="none" opacity=".72"/>
 <path d="M243 200C356 221 395 160 426 154Q450 160 507 135C485 171 389 252 243 200" fill="url(#wrBelly)" stroke="#ffe4a6"/>
 ${repeat(6,i=>`<path d="M${496-i*11} ${142+i*2.85}Q${431-i*12} ${207+i*1.35} ${331-i*4} ${215-i*2}" fill="none" stroke="#1c6571" stroke-width="1" opacity=".65"/>`)}
 <path d="M425 154Q444 155 508 131M295 148Q346 120 459 114" stroke="#ebffdf" fill="none"/>
 <path d="M209 188C244 184 292 132 371 155S454 120 474 127M277 175C330 141 369 181 389 146" fill="none" stroke="#ffd281" stroke-width=".85"/>
 <path d="M326 178C314 179 291 180 266 205S214 238 183 237C232 266 309 230 355 183" fill="url(#wrFin)" stroke="#ffe490" stroke-width="1.2"/>
 <path d="M188 239Q238 255 327 188M243 230Q271 208 306 194" stroke="#cffff8" fill="none"/>
 <path d="M394 144q14-13 29 1q-17 9-29-1" fill="#052037" stroke="#ffc16a"/>
 <circle cx="409" cy="143" r="19" fill="url(#wrAura)"/><circle cx="409" cy="143" r="4.6" fill="#ffe090"/><circle cx="410" cy="142" r="2.3" fill="#224555"/>
 ${[[207,179,2],[254,169,3],[284,153,5],[312,159,3],[367,137,4],[394,120,2],[379,156,3],[139,160,2],[244,227,2],[468,122,3]].map(v=>star(...v)).join('')}
 <path d="M254 169L284 153L312 159L367 137L394 120" opacity=".6" fill="none" stroke="#ffedbd" stroke-width=".8"/>
 </g>`

const colors=`<defs>
 <linearGradient id="wrMoon" x2="0" y2="1"><stop stop-color="#fff8bf"/><stop offset=".72" stop-color="#f6a956"/></linearGradient>
 <linearGradient id="wrFlame" x2="0" y2="1"><stop stop-color="#f55a35"/><stop offset="1" stop-color="#fff89d"/></linearGradient>
 <radialGradient id="wrAura"><stop stop-color="#fff2a4"/><stop offset=".2" stop-color="#ffbc58" stop-opacity=".78"/><stop offset="1" stop-color="#ff9848" stop-opacity="0"/></radialGradient>
 <linearGradient id="wrBlue" x1=".46" x2=".54" y2="1"><stop stop-color="currentColor"/><stop offset=".36" stop-color="#197894"/><stop offset=".82" stop-color="#123453"/><stop offset="1" stop-color="#298f98"/></linearGradient>
 <linearGradient id="wrBelly" x2=".28" y2="1"><stop stop-color="#fffbdc"/><stop offset=".56" stop-color="#aaefde"/><stop offset="1" stop-color="#357b90"/></linearGradient>
 <linearGradient id="wrFin" x2=".75" y2=".5"><stop stop-color="currentColor"/><stop offset="1" stop-color="#143a5d"/></linearGradient>
 <path id="wrStar" fill="#fff4be" stroke="none" d="M0-1.55Q.08-.08 1 0Q.08.08 0 1.55Q-.08.08-1 0Q-.08-.08 0-1.55"/>
 </defs>`

const water=repeat(2,side=>`<g transform="${side?'translate(640 15) scale(-1 1)':''}" fill="none">
 ${repeat(10,i=>`<path stroke="${i%4?'currentColor':'#ffdb8f'}" stroke-width="${i%4?.72:1.7}" opacity="${1-i*.08}" d="M-262 ${134+i*8}C-88 ${326+i*2} 76 ${165+i*8} 179 ${238+i*5}Q248 ${262+i*3} ${374-i*5} 240"/>`)}
 ${repeat(5,i=>`<path stroke="currentColor" opacity=".55" d="M-202 ${103+i*5} Q-68 ${159+i*18} 6 ${220+i*6} T236 261"/>`)}
 <path stroke="#ffe1a1" d="M-114 193Q-10 257 60 224Q102 203 95 193C90 187 81 194 89 197M40 233Q95 222 138 241C157 249 146 263 140 255Q136 249 143 251"/>
 </g>`)
const lights=[[20,145,1.2],[82,96,.66],[159,89,1.24],[231,59,.5],[405,35,.53],[493,73,1.36],[529,186,.85],[593,130,1.12],[673,111,.94],[-86,82,1.22],[735,170,1.32]]
 .map((v,i)=>lantern(...v,i%5)).join('')
const stars=repeat(3,j=>`<g class="wrGlints" style="--i:${j}">${repeat(27,i=>star((i*137+j*312)%854-112,(i*99+j*121)%224+25,(i*3+j)%7===1?4.4:1.24))}</g>`)

// Pair the six arts above the lanterns, inside the narrow portrait crop.
// Each side uses its own local coordinates so motion follows the reflection.
const trace=(d,width=1.25,delay=0)=>`<path class="wrLine" pathLength="1" style="--delay:${delay}ms" stroke-width="${width}" d="${d}"/>`
const blossom=(x,y,size,delay)=>`<g transform="translate(${x} ${y}) scale(${size})">
 <g class="wrBloom" style="--delay:${delay}ms" fill="#154b59">
 ${repeat(5,i=>`<path transform="rotate(${i*72})" d="M0 0C-13-10-6-20 0-15C6-20 13-10 0 0Z"/>`)}
 <circle r="3" fill="#ffdf94"/>${star(0,0,5)}</g></g>`
const arts={
 li:()=>`${trace('M38 17C96 2 110 66 175 36Q189 28 196 20')}
 <path d="M81 24Q96 23 101 12Q86 11 81 24M139 44Q149 57 163 50Q156 42 139 44" fill="currentColor" fill-opacity=".35"/>
 ${blossom(72,19,.72,150)}${blossom(119,39,1.08,310)}${blossom(177,33,.67,450)}
 <g transform="translate(154 12)"><path class="wrPetal" fill="#ffe2a1" d="M0 0Q-11-3-8-10Q2-9 0 0Z"/></g>`,
 music:()=>`<g transform="translate(118 30) rotate(-11)">
 ${repeat(5,i=>`<g transform="translate(0 ${(i-2)*7})">
 <path class="wrString" style="--delay:${300+i*120}ms" d="M-80 0Q-36 -1 0 0T80 0"/>
 <g transform="translate(${(i-2)*18} -1)"><path d="M-6 0L0-3L6 0L0 3Z" fill="#ffdc91"/></g></g>`)}
 <path d="M-65-17V16M65-16V17" stroke-width="2"/>${star(-65,-17,4)}${star(65,17,4)}</g>`,
 archery:()=>`<g transform="translate(165 25) rotate(-12)">
 <circle r="23" stroke-dasharray="22 5 3 6.13"/><circle r="18" stroke-width="1.6"/>
 <circle r="14" stroke="none" fill="url(#wrAura)"/>${star(0,0,6)}
 <g class="wrArrow"><path d="M-99 0H-4" stroke-width="2"/>
 <path fill="#ffe6a6" d="M3 0L-15-6L-10 0L-15 6ZM-76 0L-85-6H-103L-96 0L-103 6H-85Z"/>
 <path d="M-95-6L-88 0L-95 6" stroke="#916437"/></g></g>`,
 ward:()=>`${trace('M34 57C84 58 94 7 151 12C181 15 166 40 154 30C148 24 159 19 160 25',1.8)}
 ${trace('M47 62C89 58 109 20 141 23',.95,110)}
 ${trace('M84 57C121 28 152 56 183 31Q194 23 196 13',1.3,220)}
 <path class="wrGust" d="M46 37Q71 37 92 18Q68 47 46 37M110 56Q130 48 145 54Q133 61 110 56" fill="#ffdd91"/>`,
 shu:()=>`${trace('M45 43C91 7 170 23 116 36Q51 52 125 54',4)}
 ${trace('M39 42Q65 20 102 20M102 59Q123 60 141 52',.9)}
 <circle cx="53" cy="28" r="2" fill="#ffe29f"/><circle cx="62" cy="19" r="1"/>
 <g transform="translate(123 54) rotate(-39)"><g class="wrBrush">
 <path d="M0 0C12 4 14-12 28-4V4Q17 10 0 0Z" fill="#102e42"/>
 <path d="M28-4L83-3Q87 0 83 3L28 4Z" fill="#ffcc78" fill-opacity=".38"/>
 <path d="M28-4H38V4H28ZM78-3H81V3H78Z" fill="#ffde93"/></g></g>`,
 math:side=>{
  const points=side?[[42,42],[76,14],[109,43],[136,17],[176,34]]:[[40,29],[68,12],[92,17],[115,38],[125,57],[164,48],[170,20]]
  return trace('M'+points.join('L')+(side?'':'L115 38'))+points.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><g class="wrBloom" style="--delay:${i*95}ms">
   <circle r="12" stroke="none" fill="url(#wrAura)"/>${star(0,0,i%2?4:6)}</g></g>`).join('')
 }
}
function skyArt(kind){
 if(!Object.hasOwn(arts,kind))return ''
 return `<g class="wrArt" transform="translate(0 -24)" fill="none" stroke="#ffda91" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">
 ${arts[kind](0)}<g transform="translate(640 0) scale(-1 1)">${arts[kind](1)}</g></g>`
}
export function whaleSky(kind){
 const battle=['sword','abyss','front','siege'].includes(kind)
 const trails=repeat(5,i=>`<path d="${battle?`M${80*i} 320L${430+i*80} -28`:`M-100 ${128+19*i} C${115+i*12} ${308+i*9} 465 ${322-i*11} 710 ${30+i*16}`}" stroke="${i%2?'currentColor':'#ffe1a1'}" stroke-width="${i===2?2:.8}" pathLength="1" style="--i:${i}"/>`)
 return `<svg class="wrSky" viewBox="0 0 640 284" aria-hidden="true">${colors}${moon}${stars}${skyArt(kind)}
 <g class="wrTide">${water}</g>${whale}${lights}
 <g class="wrTraces" opacity=".78" fill="none">${trails}</g></svg>`
}
