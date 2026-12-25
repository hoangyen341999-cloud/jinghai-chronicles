// Contact, animal and weather sounds are small, deterministic pressure
// waveforms. Durations are in seconds. No network, microphone or media files.
import {rng,clamp} from './muse-sound.js'
const {PI,sin,exp,min,max,round,abs}=Math
const tau=2*PI
export const sampleRate=24000
const voice={
 // The second contact is the toe rolling off a different material.
 stone:[.256,.101,({ring,dust,random})=>{
  ring(0,132,.018,.159);ring(.002,498,.012,.057)
  dust(0,.024,260,3470,1.06);dust(.036,.074,193,1230,1.35,.013)
  ring(.046,181,.015,.117)
  for(let j=0;j<8;j++)dust(.049+random()*.063,.016,1540,6500,.11,.002)
 }],
 plank:[.293,.118,({ring,dust,random})=>{
  ring(0,112,.045,.334);ring(.005,219,.022,.131)
  ring(.002,352,.023,.102);ring(.037,149,.027,.114)
  dust(0,.018,321,4320,1.86);dust(.043,.046,146,1280,1.42,.012)
  dust(.026,.051,52,431,1.11,.014)
  for(let j=0;j<4;j++)dust(.03+random()*.07,.016,919,2356,.23,.004)
 }],
 grass:[.33,.104,({ring,dust,random})=>{
  dust(.011,.055,160,1300,2.6,.016);ring(.025,96,.028,.144)
  for(let j=0;j<12;j++)dust(.024+random()*.117,.018,570,3500,.25*random(),.003)
 }],
 sand:[.34,.105,({ring,dust,random})=>{
  dust(.014,.071,86,650,1.6,.02);ring(.018,101,.031,.196)
  for(let i=0;i<26;i++)dust(.028+random()*.19,.006,620,3100,.178,.001)
 }],
 snow:[.427,.135,({ring,dust,random})=>{
  dust(0,.126,124,700,1.47,.028);dust(.026,.114,640,3600,.292,.069)
  ring(.023,109,.041,.213);ring(.043,688,.032,.061,219)
  for(let j=0;j<24;j++)dust(random()*.152,.009,1320,6440,.191)
 }],
 hoof:[.269,.19,({ring,dust,random})=>{
  ring(.002,132,.032,.381,-11);ring(.003,329,.022,.213);ring(.005,541,.024,.17)
  dust(0,.009,301,4765,1.123);dust(.004,.021,120,1345,1.32)
  const gap=.016+random()*.013
  ring(gap,247,.019,.21);dust(gap,.011,320,2784,1.09)
  dust(.031,.038,110,820,.965,.019)
  for(let i=0;i<8;i++)dust(.02+random()*.09,.006,330,3100,.23)
 }],
 landing:[.568,.215,({ring,dust})=>{
  ring(.006,108,.067,.87,-34);ring(.071,143,.05,.46,-28)
  dust(.006,.064,125,1800,2.28);dust(.07,.083,270,3800,1.57)
  dust(.093,.098,480,2600,.546,.023)
 }],
 jump:[.405,.145,({dust,ring})=>{
  dust(.012,.079,81,1300,1.67,.014);ring(.01,131,.03,.169)
  dust(.025,.096,340,2800,.91,.096)
 }],
 ski:[.768,.144,({dust,ring,random})=>{
  dust(0,.164,189,1690,1.59,.105);dust(.055,.198,1490,7200,.486,.129)
  ring(.082,319,.069,.119,89,.039)
  for(let i=0;i<38;i++)dust(.01+random()*.381,.009,1030,4870,.213)
 }],
 stroke:[.956,.087,({dust,ring,random})=>{
  dust(0,.123,99,980,.98,.088);dust(.037,.149,310,2750,.42,.121)
  for(let i=0;i<29;i++)ring(.065+.65*random()**1.8,215+621*random(),.016+random()*.019,.024+random()*.087,99)
  ring(.105,96,.061,.103,13,.042)
 }],
 splash:[1.136,.209,({dust,ring,random})=>{
  ring(.012,123,.046,.44,-47);dust(0,.145,65,990,3.12,.016)
  dust(.012,.227,461,3302,.94,.039)
  for(let j=0;j<75;j++){
   const t=.018+.74*random()**2
   ring(t,229+random()*1597,.013+random()*.026,.031+random()*.044,225)
   dust(t,.018,650,6600,.092)
  }
 }],
 bubble:[.859,.073,({random,ring,dust})=>{
  for(let i=0;i<9;i++){
   const at=.53*random()
   ring(at,238+random()*552,.017+random()*.042,.04+random()*.12,121,.006)
  }
  dust(.021,.163,132,698,.628,.06)
 }],
 rail:[.86,.058,({ring,dust})=>{
  ring(.005,192,.093,.164,-54,.039);ring(.035,381,.095,.07,-97,.065)
  dust(0,.116,218,1480,.893,.056);ring(.14,162,.084,.11,21,.029)
 }],
 rein:[.545,.073,({ring,dust})=>{
  for(let t of [0,.073,.118]){
   ring(t,1401,.045,.14);ring(t,2299,.034,.071)
   dust(t,.019,1290,5813,.45)
  }
  dust(.008,.124,351,2300,.365,.04)
 }],
 pennant:[1.25,.078,({ring,dust})=>{
  for(let [j,t] of [0,.17,.27,.61].entries()){
   dust(t,.075,162,1700,.91,j%2?.021:.047)
   dust(t+.048,.028,460,3569,.65);ring(t+.053,139,.031,.101,-47)
  }
 }],
 wing:[1.19,.103,({dust})=>{
  dust(.015,.175,63,897,2.32,.143);dust(.102,.15,643,5200,.345,.14)
  dust(.386,.152,91,1124,1.28,.103)
 }],
 blade:[1.32,.061,({ring,dust})=>{
  dust(.008,.188,530,1900,.58,.162)
  ring(.084,628,.197,.086,26,.19);ring(.106,1289,.131,.025,19,.116)
 }],
 slash:[.532,.231,({dust,ring})=>{
  dust(.002,.067,134,950,3.15,.086);dust(.03,.066,710,5220,.988,.048)
  ring(.049,521,.054,.2,-215,.042);ring(.057,246,.055,.31,-121,.04)
 }],
 dodge:[.508,.158,({dust})=>{
  dust(.008,.11,96,973,1.92,.078);dust(.012,.102,350,2404,.571,.084)
  dust(.116,.051,710,4200,.33,.031)
 }],
 draw:[1.416,.179,({dust,ring})=>{
  dust(.01,.155,1080,5060,.337,.097);dust(.022,.122,360,1900,.48,.101)
  ring(.029,740,.122,.095,136,.073)
  ring(.167,1174,.291,.168);ring(.168,2719,.142,.071)
  ring(.171,1201,.183,.065);ring(.173,4322,.1,.043)
 }],
 sheath:[.715,.175,({ring,dust})=>{
  ring(.051,934,.071,.15,-157,.032);dust(.008,.082,820,4880,.59,.05)
  dust(.19,.029,195,4226,1.16);ring(.19,288,.067,.44);ring(.192,781,.046,.18)
  ring(.223,158,.065,.31)
 }],
 clash:[1.03,.315,({ring,dust})=>{
  dust(.002,.029,321,6540,1.54);ring(.001,108,.058,.69,-22)
  ring(.003,331,.065,.51);ring(.002,784,.214,.323)
  ring(.005,977,.127,.206);ring(.013,2230,.071,.198)
  ring(.004,1721,.111,.13);ring(.01,5311,.075,.087)
  ring(.007,2739,.095,.192);ring(.008,4308,.046,.158)
  dust(.028,.084,679,4507,.381,.015)
 }],
 parry:[1.38,.285,({ring,dust})=>{
  dust(.002,.026,650,6423,1.29);ring(.002,211,.036,.373)
  ring(.008,3781,.126,.079);ring(.006,4512,.049,.14)
  for(let [f,v,t] of [[988,.32,.285],[1001,.211,.212],[1841,.189,.16],[2337,.16,.111],[4280,.103,.081]])ring(.003,f,t,v)
  ring(.046,685,.106,.119,53);dust(.041,.108,710,4097,.29,.033)
 }],
 bell:[3.45,.142,({ring,dust})=>{
  for(let [ratio,v,t] of [[1,.62,.719],[1.008,.26,.681],[1.982,.24,.497],[2.61,.166,.331],[3.716,.129,.162],[4.161,.104,.129]])ring(.005,391.99*ratio,t,v,0,.004)
  dust(0,.019,688,4742,.37)
 }],
 eaves:[2.07,.065,({ring,dust})=>{
  for(let [t,h,v] of [[0,1046,.22],[.196,784,.19],[.53,1175,.084]]){
   ring(t,h,.303,v);ring(t,h*1.013,.21,v*.43)
   ring(t,h*2.269,.122,v*.22);dust(t,.017,430,4400,v)
  }
 }],
 leaves:[1.683,.068,({dust,random})=>{
  dust(0,.361,680,2980,.491,.214)
  for(let i=0;i<41;i++)dust(random()*1.17,.039,610,3800,.37*random(),.014)
 }],
 swallow:[1.17,.056,({ring})=>{
  for(const [t,h,b,g] of [[0,1638,570,.179],[.166,2087,-551,.131],[.387,1513,802,.223],[.549,2199,-327,.164]]){
   ring(t,h,.073,g,b,.024);ring(t,h*2,.056,g*.096,b*2,.018)
  }
 }],
 cicada:[1.19,.026,({ring,dust})=>{
  for(let start of [0,.481])for(let i=0;i<5;i++){
   const t=start+i*.046
   ring(t,3078,.017,.118,82,.009);ring(t,3113,.019,.066,61,.008)
   dust(t,.016,2645,4201,.146,.005)
  }
 }],
 gull:[1.53,.062,({ring,dust})=>{
  for(let [t,h,d,b] of [[0,691,.067,281],[.108,968,.219,-478],[.628,747,.101,-218]]){
   ring(t,h,d,.129,b,.061);ring(t,h*2,d,.059,2*b,.057)
   ring(t,h*3,d*.64,.021,3*b,.046)
   dust(t,d,653,2169,.079,.04)
  }
 }],
 breath:[2.86,.127,({dust,ring})=>{
  dust(.013,.439,52,455,2.17,.212);dust(.079,.511,123,1070,.521,.174)
  ring(.046,94,.568,.126,18,.261);ring(.392,181,.46,.059,47,.209)
 }],
 snort:[1.1,.094,({dust,ring})=>{
  for(let j=0;j<7;j++){
   const t=.065*j+j*j*.0021,a=1-.071*j
   dust(t,.046,104,1380,1.64*a,.013);ring(t,99,.039,.222*a,-28,.009)
  }
  dust(.02,.19,73,698,.879,.063)
 }]
}
export const hasVoice=name=>Object.prototype.hasOwnProperty.call(voice,name)
export const timbres=Object.keys(voice)
export function waveform(name,variation=0){
 const [len,level,fill]=voice[name]
 const random=rng(32971+variation*31+name.charCodeAt(0)*13+name.length)
 const sr=sampleRate,a=new Float32Array(round(len*sr))
 function ring(at,hz,life,gain,drift=0,attack=.0014){
  const start=round(sr*at),end=min(a.length,start+round(sr*(attack+life*6)))
  const damp=exp(-1/(life*sr)),delta=tau*hz/sr,change=tau*drift/sr
  const rise=1/max(1,sr*attack),sweep=1/max(1,sr*life*2.1)
  let ph=0,amp=gain
  for(let j=start;j<end;j++){
   const x=j-start
   ph+=delta+change*min(1,x*sweep)
   a[j]+=amp*sin(ph)*min(1,x*rise)
   if(x*rise>=1)amp*=damp
  }
 }
 function dust(at,life,low,high,gain,attack=.002){
  const start=round(sr*at),end=min(a.length,start+round(sr*(attack+life*5.2)))
  const h=1-exp(-tau*high/sr),l=1-exp(-tau*low/sr)
  const damp=exp(-1/(life*sr)),rise=1/max(1,sr*attack)
  let body=0,edge=0,amp=gain
  for(let j=start;j<end;j++){
   edge+=h*(random()-.5-edge);body+=l*(edge-body)
   const x=(j-start)*rise
   a[j]+=amp*(edge-body)*min(1,x)
   if(x>=1)amp*=damp
  }
 }
 fill({ring,dust,random})
 let peak=.00001,dc=0
 for(let i=0;i<a.length;i++){
  dc+=.0021*(a[i]-dc)
  a[i]=(a[i]-dc)*clamp((a.length-1-i)/(sr*.026))
  peak=max(peak,abs(a[i]))
 }
 for(let i=0;i<a.length;i++)a[i]*=level/peak
 return a
}
