// Shared score for the live performance on the whale and the offline recording.
export const duration=22.4
export function prelude(){
  const events=[]
  // The two middle phrases lean forward and the last two bars ease back.
  const bar=[.05,2.56,5,7.41,9.81,12.145,14.515,17.01,19.94]
  const time=q=>{
   const i=Math.min(7,Math.floor(q/4))
   return bar[i]+(bar[i+1]-bar[i])*(q-i*4)*.25
  }
  const note=(id,k,q,g,pan,len,bend=0,lag=0)=>{
   events.push({id,k,time:time(q)+lag,g,pan,len,bend})
  }
  const zheng=(q,k,g=.32,lag=0,bend=0)=>note(0,k,q,g,-.3+k*.024,2.86,bend,lag)
  const pipa=(q,k,g=.24,lag=0)=>note(8,k,q,g,.29+k*.018,1.42,0,lag)
  const bell=(q,k,g)=>note(2,k,q,g,-.37+k*.069,3.91,0,.021)
  const drum=(q,right,g)=>note(right?4:3,right?-3:-7,q,g,right?.235:-.142,right?.44:.95,0,right?.009:0)
  const xiao=(q,k,beats,g,bend=0)=>note(1,k,q,g,.041,time(q+beats)-time(q)+.112,bend,.013)
  function brush(q,notes,g,spread){
   notes.forEach((k,j)=>zheng(q,k,g*(1-j*.059),j*spread))
  }
  function roll(q,k,n,g){
   for(let j=0;j<n;j++){
    const arc=.63+.37*Math.sin((j+.5)/n*Math.PI)
    pipa(q,k,g*arc*(j%2?.82:1),j*.078+.004*Math.sin(j*2))
   }
  }

  // 1–2. A broken chord comes into focus before the flute takes the lead.
  brush(0,[-5,-2,0,2,3],.348,.076)
  bell(.34,5,.126)
  zheng(1.484,2,.236,.011,17)
  zheng(2.04,-2,.305);zheng(2.75,0,.276);zheng(3.43,2,.217)
  xiao(1.135,3,.86,.458,-19);xiao(2,4,.43,.383);xiao(2.482,5,1.396,.495,16)
  zheng(4,-7,.47);zheng(4.52,-4,.291);zheng(5,-2,.245)
  zheng(6,1,.305,.016,23);zheng(6.52,-2,.25)
  xiao(4,4,.93,.454);xiao(5,3,1.357,.5,-14);xiao(6.5,1,.472,.428)
  pipa(6.962,1,.265);pipa(7.462,3,.253);pipa(7.747,2,.19)

  // 3–4. A pipa answers at the end of each breath.
  drum(8,0,.281)
  brush(8,[-6,-3,-1],.36,.047)
  zheng(9,-3,.268);zheng(9.49,2,.237);zheng(10,-1,.32);zheng(11,0,.239)
  xiao(8,2,.72,.462,-13);xiao(8.75,3,.247,.403);xiao(9,4,1.391,.487,24)
  xiao(10.5,5,.5,.421);xiao(11,7,.464,.434);xiao(11.5,6,.46,.437)
  roll(10,2,5,.139);drum(11.49,1,.131)
  zheng(12,-8,.477);zheng(12.52,-5,.3);zheng(13,-3,.303)
  zheng(14,-2,.31);zheng(15,-3,.262)
  bell(12,2,.125);xiao(12,5,.95,.452,-11);xiao(13,3,.5,.457);xiao(13.5,2,1.04,.482)
  pipa(14.5,2,.318);pipa(15,3,.277);pipa(15.333,5,.268);pipa(15.667,6,.243)
  drum(14,0,.204);drum(15.5,1,.134);drum(15.767,1,.093)

  // 5–6. Both heads articulate the pulse under the highest flute note.
  drum(16,0,.324);drum(17.52,1,.17);drum(18,0,.245);drum(19.51,1,.176)
  brush(16,[-9,-7,-4,-2],.36,.041)
  zheng(17,-1,.277);zheng(17.5,-4,.242);zheng(18,1,.303)
  zheng(18.53,-2,.246);zheng(19,-4,.269);zheng(19.5,-1,.194)
  xiao(16,6,1.4,.517,19);xiao(17.5,5,.465,.47);xiao(18,4,.923,.505,-15)
  xiao(19,3,.488,.448);xiao(19.5,4,.423,.423)
  pipa(16.48,1,.246);pipa(17,3,.237);roll(18.51,1,6,.172)
  drum(20,0,.337);drum(20.75,1,.102);drum(21.5,1,.154)
  drum(22,0,.288);drum(23.49,1,.17);drum(23.745,1,.108)
  zheng(20,-7,.453);zheng(20.5,-4,.296);zheng(21,-2,.28)
  brush(21.483,[-2,1,3,6],.294,.053)
  zheng(22.5,1,.318);zheng(23,-2,.28)
  xiao(20,6,.95,.54);xiao(21,7,.47,.464);xiao(21.49,8,1.25,.518,13)
  xiao(22.76,7,.464,.462);xiao(23.25,6,.65,.46,-13)
  pipa(20.5,3,.249);pipa(21,4,.241);bell(21.45,3,.175)
  roll(22,3,6,.206);pipa(23,4,.267);pipa(23.5,3,.215)

  // 7–8. The first three pitches return in reverse. Release the pulse,
  // answer the long tonic once on bells and let the room ring out.
  drum(24,0,.264);drum(25.5,1,.115);drum(26,0,.177)
  brush(24,[-6,-3,-1,2],.31,.051);zheng(25,-3,.275);zheng(25.49,-1,.237)
  zheng(26,-7,.376);zheng(26.51,-4,.268);zheng(27,-2,.279)
  pipa(24.5,0,.194);pipa(25,2,.217);pipa(25.5,0,.16)
  xiao(24,5,.96,.492,14);xiao(25,4,.458,.455);xiao(25.5,3,.985,.468)
  xiao(26.5,1,.47,.404);xiao(27,2,.445,.395);xiao(27.5,1,.49,.397,-15)
  brush(28,[-10,-5,-2,0,2],.345,.063)
  xiao(28,0,2.65,.448,-14)
  pipa(29.16,3,.176);pipa(29.665,2,.137)
  zheng(30.06,0,.245,.01,10);bell(30.505,5,.144)
  return events.sort((a,b)=>a.time-b.time)
}
