// Painterly surface pass. Noise and foliage atlases are generated once from the
// map seed, stay in world space, and do not require any network images.
import * as T from 'three'
const {sin,cos,PI,min,max,sqrt,pow}=Math
const random=seed=>()=>((seed=seed*16807%2147483647)/2147483647)
function paper(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d')
}
function fade(c,x,y,r,color){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
}
const palettes=[
 [0x113e43,0x206653,0x399564,0x87bf6f,0xe9e684,0x933e59,0xcd5673,0xf77e99,0xffb0b0,0xffeedf],
 [0x412a23,0x824631,0xc76426,0xf5a449,0xffc867,0x57142a,0xab2a18,0xd94616,0xff7a30,0xffbe56],
 [0x192549,0x274268,0x436fa1,0x6ca5cb,0xbceaff,0x412979,0x6e53a8,0x9773d0,0xc6a4f1,0xffdef5]
]
function atlas(seed){
 let c=paper(768,192),palette=palettes[seed].map(hex=>'#'+hex.toString(16).padStart(6,'0')),rnd=random(122+seed*89)
 for(let i=0;i<4;i++){
  c.save();c.translate(96+i*192,96)
  let many=i<2?42:65
  for(let k=0;k<many;k++){
   const angle=k*2.399,dist=64*sqrt(1-k/many)
   const x=sin(angle)*dist,y=cos(angle)*dist*(i<2?.7:.86)
   let depth=min(3,max(0,Math.floor(1.4-.014*x-.019*y+rnd()*.69)))
   let size=9+12*rnd()
   const brush=(v)=>palette[(i<2?0:5)+min(4,max(0,v))]
   c.fillStyle=brush(depth-1);c.beginPath();c.ellipse(x,y+4,size*1.25,size*.77,-.28,0,PI*2);c.fill()
   for(let j=0;j<52;j++){
    let a=PI*2*rnd(),vx=cos(a),vy=sin(a),r=size*sqrt(rnd())
    let u=x+vx*r*1.18,v=y+vy*r*.81
    c.fillStyle=brush(depth+(rnd()-.39>.5*(vy+.7)?1:0))
    c.beginPath();c.ellipse(u,v,i<2?6.4:4.1,i<2?2.21:3.08,a-.4,0,PI*2);c.fill()
   }
  }
  c.restore()
 }
 return c.canvas
}
export function canopy(bank,map){
 const texture=new T.CanvasTexture(atlas(map))
 texture.colorSpace=T.SRGBColorSpace
 let locations=[],uv=[],offset=[],shade=[]
 const rnd=random(1669)
 for(let {top,size,type,shade:v} of bank.foliage){
  const rot=(rnd()-.5)*.53,k=type<2?.93:1.04
  for(let id of [0,1,2,2,3,0]){
   const u=id===1||id===2?1:0,w=id>=2?1:0
   const x=(u-.5)*size*2.84,y=(w-.5)*size*2.86*k
   locations.push(...top)
   uv.push((type+u*.985+.006)/4,w)
   offset.push(x*cos(rot)-y*sin(rot),x*sin(rot)+y*cos(rot),size*.34)
   shade.push(v)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(locations,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('anchor',new T.Float32BufferAttribute(offset,3))
 g.setAttribute('shade',new T.Float32BufferAttribute(shade,1))
 const material=new T.ShaderMaterial({
  uniforms:{atlas:{value:texture},sway:{value:0}},
  vertexShader:`attribute vec3 anchor;attribute float shade;
   uniform float sway;varying vec2 vUv;varying float glow;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    p.xyz+=anchor;
    p.x+=.017*sin(position.x*2.45+position.z*.74+sway)*min(1.,position.y*.6);
    gl_Position=projectionMatrix*p;
    vUv=uv;glow=shade;
   }`,
  fragmentShader:`uniform sampler2D atlas;
   varying vec2 vUv;varying float glow;
   void main(){
    vec4 paint=texture2D(atlas,vUv);
    if(paint.a<.46)discard;
    gl_FragColor=vec4(paint.rgb*glow/paint.a,1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,material)
 return {mesh,texture,dispose(){texture.dispose();material.dispose();g.dispose()}}
}
export function wash(bank,board){
 const c=paper(1536,1024),rnd=random(139+board.terrain)
 c.fillStyle='#e9e9e6';c.fillRect(0,0,1536,1024)
 const dot=(x,y,r,g,s)=>{
  c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*s,rnd()*PI,0,PI*2);c.fill()
 }
 for(let j=0;j<1024;j++){
  fade(c,rnd()*1536,rnd()*1024,25+rnd()*104,j%2?'#fffcbf58':'#07454b1a')
 }
 for(let j=0;j<23451;j++){
  let x=rnd()*1536,y=rnd()*1024
  dot(x,y,2+rnd()*6,j%2?'#faed9847':'#1442391f',rnd()*.83+.09)
 }
 for(let j=0;j<30961;j++){
  let x=rnd()*1536,y=rnd()*1024
  c.fillStyle=j%2?'#e9ffd047':'#11303922'
  c.fillRect(x,y,rnd()*3,rnd()*3)
 }
 c.setTransform(64,0,0,64,768,512)
 for(let a of board.routes)for(let d=.15;d<a.length;d+=.33){
  const p=a.point(d)
  for(let k of [-.65,.65]){
   let x=p.x+k*cos(p.dir),y=p.z-k*sin(p.dir)
   fade(c,x,y,.35,'#21333242')
   dot(x+rnd()*.15,y+rnd()*.12,.04+rnd()*.049,'#31543766',.6)
  }
 }
 for(let {x,z} of board.sites)fade(c,x,z,1.24,'#123427ba')
 for(let [x,z] of bank.trees){
  fade(c,x,z,1.36,'#162c39bf')
  fade(c,x+.44,z-.54,1.5,'#0234295c')
  for(let i=0;i<62;i++)dot(x+(rnd()-.5)*1.8,z+(rnd()-.5)*1.8,.028+rnd()*.038,i%3?'#f6dab660':'#28463475',.62)
 }
 fade(c,board.end.x,board.end.z,2.1,'#224739b3')
 c.resetTransform();c.fillStyle='#ffffff';c.fillRect(0,0,40,40)
 const uv=[],a=bank.geometry.attributes.position
 for(let j=0;j<a.count;j++){
  if(a.getY(j)<.071&&a.getY(j)>-.03)uv.push(a.getX(j)/24+.5,.5-a.getZ(j)/16)
  else uv.push(.014,.98)
 }
 bank.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 // This is a light modulator, intentionally sampled in linear space.
 const texture=new T.CanvasTexture(c.canvas)
 texture.anisotropy=4
 return texture
}
