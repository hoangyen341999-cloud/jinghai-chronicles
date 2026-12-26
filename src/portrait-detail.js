import * as T from 'three'
import {fitting} from './fitted-form.js'
import {proportions} from './physique.js'
import {Batch} from './craft.js'
import {painter} from './visage-adorn.js'
import {sourceFor} from './portrait-atlas.js'
import {tintSet} from './cast-map.js'
import {woman,broad} from './cast.js'
import {clamp} from './atlas.js'
const {sin,cos,exp,abs,PI}=Math
const tint={0:0xd59876,7:0xb77652,8:0xe1a691,9:0xe2ac91}
function pigment(f,id){
 const ref=sourceFor(id).face
 const part=new T.Color(tint[id]||tintSet[id][1]),ink=new T.Color(f.tone),base=new T.Color(ref.tone)
 return '#'+part.multiply(ink).multiply(new T.Color(1/base.r,1/base.g,1/base.b)).getHexString()
}
export function flesh(){
 const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:14,specular:0x211311})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 skinPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   skinPt=position;`)
  shader.fragmentShader='varying vec3 skinPt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float bounce=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
   outgoingLight=outgoingLight*.67+diffuseColor.rgb*(.31+vec3(.18,.086,.041)*bounce);
   vec3 pt=skinPt*1000.;
   float speckle=fract(sin(dot(floor(pt*1.8),vec3(24.53,11.14,47.3)))*713.42)-.5;
   float fade=1.-smoothstep(.6,2.8,length(fwidth(pt)));
   outgoingLight*=1.+speckle*.069*fade;
   if(pt.y>390.){
    // The sternocleidomastoids trace the angle from the sternum to the
    // mastoid, leaving room between them for the throat and sternal notch.
    float h=(pt.y-398.)/220.,a=atan(abs(pt.x),6.-pt.z);
    float path=.11+1.75*h;
    float light=exp(-pow(abs((a-path)/.17),2.));
    float shadow=exp(-pow(abs((a-path-.248)/.239),2.));
    float underJaw=smoothstep(.39,.79,h);
    float hollow=exp(-pow(abs(a/.263),2.)-pow(abs((h-.25)/.17),2.));
    float bands=.038*cos(pt.y*.375+1.21*cos(a*2.4))*(1.-smoothstep(.01,.732,abs(h-.395)));
    float throat=exp(-pow(abs(a/.321),2.)-pow(abs((h-.53)/.071),2.));
    outgoingLight*=vec3(1.,.985,.967)*(1.+.134*light-.194*shadow-.235*underJaw-.27*hollow+.135*throat+bands);
   }else{
    float pink=smoothstep(.071,.25,diffuseColor.r-diffuseColor.g);
    outgoingLight*=mix(vec3(1.),vec3(.974,.886,.875),pink);
   }
   #include <opaque_fragment>`)
 }
 return mat
}
// A cupped pinna, rolled helix, bifurcated antihelix, lobule and tragus.
export function pinnae(parent,stroke){
 const b=new Batch()
 for(const sign of [-1,1]){
  const pos=(u,v,w)=>[sign*(112+.52*u+.83*w+.12*v)*.001,(v-17)*.001,(-8+.84*u-.56*w+.09*v)*.001]
  const oval=(x,y,rx,ry)=>Math.exp(-((x*x)/(rx*rx)+(y*y)/(ry*ry)))
  const n=56
  for(let j=0;j<=28;j++){
   let t=PI*j/28,r=sin(t)
   for(let i=0;i<n;i++){
    const a=2*PI*i/n
    const v=38*r*sin(a),u=20*r*cos(a)*(1+v*.009)+v*.086
    let w=12*cos(t)
    const pad=oval(u+3,v+1,10,16)
    if(w>0)w=w-8*pad+3*oval(u-4,v+24,13,13)+3*oval(u-1,v-21,19,15)
    const k=b.dot(...pos(u,v,w),0xffba99,0,0,.82+.09*sin(a)-.53*pad*clamp(w*.2+.5))
    if(j){
     const j0=i===n-1?k-n+1:k+1
     b.ix.push(k-n,j0-n,k,k,j0-n,j0)
    }
   }
  }
  const fold=(row,r,col)=>{
   const arc=new T.CatmullRomCurve3(row.map(p=>new T.Vector3(...pos(...p))))
   const ps=arc.getPoints(44).map(p=>p.toArray())
   stroke(b,ps,ps.map((_,i)=>r*(.06+.94*Math.pow(sin(PI*i/44),.46))),col,9)
  }
  fold([[-4,8,10],[-13,16,9],[-13,29,6],[-2,37,4],[13,34,4],[21,23,3],[20,8,2],[14,-10,4],[5,-24,5],[0,-30,4]],.00345,0xffc8a6)
  fold([[-5,-18,7],[4,-12,11],[8,-3,11],[6,10,12],[-1,19,12],[-5,24,9]],.00263,0xffc19c)
  fold([[6,8,12],[10,17,12],[10,26,9]],.00214,0xffcca7)
  fold([[-14,3,7],[-11,0,10],[-11,-8,10],[-13,-14,7]],.003,0xffbd99)
 }
 const ears=b.mesh(flesh());ears.name='耳廓 · 耳轮与耳甲腔';parent.add(ears)
 const dye=painter(ears,'skin')
 return (f,id)=>{
  ears.visible=id!==-1
  if(!ears.visible)return
  const u=(f.width-sourceFor(id).face.width)*.0018
  ears.scale.set((broad(id)?1.025:woman(id)?.943:.997)+u,woman(id)?.94:1,1)
  dye({tone:pigment(f,id)})
 }
}
export function throat(torso){
 const b=new Batch(),n=72
 const g=(x,r)=>exp(-x*x/(r*r))
 for(let j=0;j<=52;j++){
  const t=j/52,y=.398+t*.22
  for(let i=0;i<n;i++){
   const a=2*PI*i/n,d=Math.min(a,2*PI-a)
   const band=g(d-(.11+1.75*t),.176),hollow=g(d-.41-1.51*t,.232)
   const w=.042+.089*(1-t)**3+.009*t**4+.0045*band-.0037*hollow-.0024*g(t-.5,.21)
   const z=.044+.048*(1-t)**3+.012*t**4+.0039*band+.0048*g(d,.32)*g(t-.46,.105)
   const k=b.dot(w*sin(a),y,.001+.011*t-.003*g(t-.4,.27)-z*cos(a),0xffcba9,0,0,(.93-.31*hollow+.114*band-.19*g(d,.7)*g(t-.02,.22))*(.77+.43*exp(-((t-.42)**2)/.046)))
   if(j){const l=i===n-1?k-n+1:k+1;b.ix.push(k-n,k,l,k-n,l,l-n)}
  }
 }
 const mesh=b.mesh(flesh());mesh.name='颈项 · 喉与筋骨';torso.add(mesh)
 const dye=painter(mesh,'skin')
 return (f,id)=>{
  mesh.visible=id!==-1
  if(!mesh.visible)return false
  const gender=woman(id)?.92:broad(id)?1.15:1.04
  if(fitting[id]){
   const q=proportions(f.body),factor=fitting[id].headScale
   const n=(woman(id)?.86:broad(id)?1.07:.99)*(.59+.41*factor)
   mesh.scale.set(n/(q.breadth**.77),.979,(n+.071)/(q.depth**.8))
  }else mesh.scale.set(gender,1,gender)
  dye({tone:pigment(f,id)})
  return true
 }
}
