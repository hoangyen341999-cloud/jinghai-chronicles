const {PI,sin,cos,abs,random}=Math
const tau=2*PI
export const names=['花火','流萤','心愿','星座','蝶梦','金柳','螺星','莲华','星鲸','游龙']
export const shades=['#ffca75','#dbfc96','#ffa1bf','#e6c9ff','#93faff','#ffbd47','#c8abff','#ff91b9','#5cdcfb','#8bffc6']
// A complete hunt becomes a score in the actual order of the player's discoveries.
export function lanternRoute(s){
 const styles={summit:4,hollow:1,cave:3,maple:5,ice:6,ember:0,coral:7,tide:8,dragon:9}
 const seq=Object.keys(s.found).filter(k=>k.startsWith('cache/')&&Object.hasOwn(styles,k.slice(6))&&s.found[k]).map(k=>styles[k.slice(6)])
 return seq.length===9?seq:null
}
const whale=[
 [[-1.3,-.5],[-1.09,-.46],[-.93,-.26],[-.65,-.35],[-.83,-.13],[-.85,.01],[-.67,.14],[-.36,.13],[.04,-.08],[.46,-.3],[.91,-.29],[1.16,-.13],[1.23,.12],[1.03,.31],[.69,.46],[.22,.56],[-.24,.56],[-.6,.42],[-.88,.19],[-1.02,-.09],[-1.26,-.24],[-1.3,-.5]],
 [[.24,.21],[.14,.53],[-.22,.84],[-.19,.57],[-.01,.32]],
 [[.62,.22],[.91,.22],[1.14,.14]],[[.23,.02],[.03,-.29],[-.14,-.34],[-.04,-.13]],
 [[.64,-.38],[.55,-.66],[.39,-.72],[.31,-.61]],[[.71,-.4],[.82,-.72],[1.01,-.78],[1.12,-.69]]
]
function trace(lines,give,shade){
 for(const line of lines){
  for(let i=0;i<line.length-1;i++){
   const [x,y]=line[i],[u,v]=line[i+1],n=Math.ceil(Math.hypot(x-u,y-v)*19)
   for(let j=0;j<n;j++)give(x+(u-x)*j/n,y+(v-y)*j/n,shade(i,j),.16+.14*random(),.94)
  }
 }
}
export function pattern(type,put){
 switch(type){
 case 4:
  for(let d of [-1,1])for(let j=0;j<108;j++){
   const a=tau*j/108,r=.48+.25*sin(2*a)+.17*cos(3*a)
   put(d*(.47+r*cos(a)),r*sin(a)-.04,j%3?'#77fffe':'#c2a3ff',.09,.9)
   if(j%3===0)put(d*(.4+.53*r*cos(a)),.53*r*sin(a)-.05,'#ff9ab3',.38,.88)
  }
  trace([[[0,.44],[0,-.41],[-.19,-.68]],[[0,-.38],[.2,-.68]]],put,()=>'#ffdf8b')
  break
 case 5:
  // Delayed glitter on each branch stays below its brighter tip.
  for(let j=0;j<46;j++){
   const a=tau*j/46,b=.74+random()*.37
   for(let i=0;i<5;i++)put(cos(a)*b*(1-i*.027),sin(a)*b*.56-.42+i*.042,i?'#ff952a':'#ffe693',.044*i,1.38-i*.14,44+i*2,1.86,2.56)
  }
  break
 case 6:
  for(let d of [-1,1])for(let j=0;j<90;j++){
   const a=j/90*PI*3.2,r=.06+j/90
   put(d*cos(a)*r,d*sin(a)*r,d>0?'#ae95ff':'#78eaff',.005*j,1.34,4,3.7,2.05,.94)
  }
  break
 case 7:
  for(let d of [-1,1])for(let k=0;k<3;k++)for(let j=0;j<42;j++){
   const a=tau*j/42,r=(.57+.12*k)*(.5-.5*cos(a)),th=.4+k*.48
   put(d*(1.56*r*sin(th)+.165*sin(a)*cos(th)),.31-1.75*r*cos(th)+.19*sin(a)*sin(th),['#ffd6ab','#ff89b6','#8afaff'][k],.12*k,.85)
  }
  for(let j=0;j<48;j++)put(cos(tau*j/48)*.91,.48+sin(tau*j/48)*.12,'#ffd788',.47,.76)
  break
 case 8:
  trace(whale,put,(i,j)=>j%3?'#57d9ff':'#a9fff5')
  put(.62,.035,'#ffe299',.23,2.9)
  for(let j=0;j<22;j++)put(1.34-j*.12,.83+.074*sin(j*1.43),'#5fceff',.62,.8)
  break
 case 9:
  for(let j=0;j<133;j++){
   const a=j/132,r=(.064+.055*sin(a*3))*a**.54
   const x=a*2.22-1.36,y=.37*sin(a*3.43*PI)
   put(x,y+r,'#fff39b',.48*a,1)
   if(j%2===0)put(x,y-r,'#50ffb3',.48*a,.82)
   if(j%5===0)put(x-.07,y-r-.1*a,'#ff9747',.48*a,.92)
  }
  trace([[[.72,-.36],[.75,-.58],[.59,-.83],[.88,-.59],[1.05,-.56],[1.21,-.37],[1.15,-.26],[.83,-.23],[.74,-.34]],
  [[.83,-.44],[.66,-.63],[.52,-.61]],[[1.11,-.29],[1.3,-.19],[1.16,-.08],[1.07,-.11]]],
   (x,y,c,t,s)=>put(x,y,c,.56,s),()=> '#80ffc1')
  put(.96,-.43,'#fff1d8',.68,2.14)
  for(let j=0;j<26;j++)put(1.38+.079*sin(tau*j/26),-.46+.079*cos(tau*j/26),'#ff9b42',.77,1)
 }
}
