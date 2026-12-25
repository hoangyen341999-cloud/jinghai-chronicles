// Backup for WebViews without WebGL 2. The software rasterizer projects the same
// triangle meshes, with a single cached Z-buffer pass for the cliff, road and towers.
// Only the small creature areas are repainted while a wave is moving.
function canvas(w=64,h=64){
 const c=document.createElement('canvas');c.width=w;c.height=h
 return c
}
function pass(camera,w,h,dpr){
 const px=camera.scale*dpr,cx=Math.cos(camera.theta),cz=Math.sin(camera.theta),ct=camera.ct,st=camera.st
 const X=camera.screen(0,0,0)[0]*dpr,Y=camera.screen(0,0,0)[1]*dpr
 const image=new ImageData(w,h),buf=image.data,zbuf=new Float32Array(w*h)
 zbuf.fill(-1000)
 const srgb=Float32Array.from({length:2048},(_,j)=>Math.min(255,(1.055*Math.pow(j/1024,1/2.4)-.055)*255))
 function tone(n){return srgb[Math.min(2047,Math.max(0,n*1024|0))]}
 function triangles(geom,offset=[0,0,0],yaw=0){
  const {position,normal,color}=geom.attributes
  const v=position.array,n=normal.array,col=color.array,l=v.length
  const ay=Math.sin(yaw),ax=Math.cos(yaw)
  const vx=[0,0,0],vy=[0,0,0],vz=[0,0,0]
  for(let i=0;i<l;i+=9){
   if(v[i+1]<-1.24&&v[i+4]<-1.24&&v[i+7]<-1.24)continue
   for(let j=0;j<3;j++){
    const m=i+j*3,x=v[m]*ax+v[m+2]*ay+offset[0],z=v[m+2]*ax-v[m]*ay+offset[2],y=v[m+1]+offset[1]
    vx[j]=X+(x*cx-z*cz)*px
    vy[j]=Y+(st*(x*cz+z*cx)-ct*Math.max(y,-1.24))*px
    vz[j]=ct*(x*cz+z*cx)+st*y
   }
   const r0=vx[1]-vx[0],r1=vx[2]-vx[0],c0=vy[1]-vy[0],c1=vy[2]-vy[0],det=r0*c1-r1*c0
   if(Math.abs(det)<.024)continue
   const left=Math.max(0,Math.floor(Math.min(vx[0],vx[1],vx[2]))),right=Math.min(w-1,Math.ceil(Math.max(vx[0],vx[1],vx[2])))
   const top=Math.max(0,Math.floor(Math.min(vy[0],vy[1],vy[2]))),bottom=Math.min(h-1,Math.ceil(Math.max(vy[0],vy[1],vy[2])))
   if(right<left||top>bottom)continue
   const light=.59+Math.max(0,(det<0?1:-1)*(-n[i]*.47+n[i+1]*.68+n[i+2]*.36))*.76
   const R=tone(col[i]*light),G=tone(col[i+1]*light),B=tone(col[i+2]*light)
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const du=x-vx[0],dv=y-vy[0],u=(du*c1-dv*r1)/det,v=(dv*r0-du*c0)/det
    const z=vz[0]+u*(vz[1]-vz[0])+v*(vz[2]-vz[0])
    const j=y*w+x
    if(u<0||v<0||u+v>1||z<zbuf[j])continue
    zbuf[j]=z;buf[4*j]=R;buf[4*j+1]=G;buf[4*j+2]=B;buf[4*j+3]=255
   }
  }
 }
 return {triangles,image}
}
export class FlatView {
 constructor(host,p,bank,base,texture){
  this.bank=bank;this.palette=p;this.texture=texture
  this.cache=canvas()
  this.view=base.getContext('2d')
  this.temp=canvas()
  this.invalidate()
 }
 invalidate(){this.dirty=true}
 size(w,h,dpr){
  this.w=w;this.h=h;this.dpr=Math.min(dpr,1.25)
  for(let c of [this.view.canvas,this.temp,this.cache]){c.width=w*this.dpr;c.height=h*this.dpr}
  this.invalidate()
 }
 paint(v,towers){
  const c=this.cache.getContext('2d'),k=this.dpr
  const w=this.temp.width,h=this.temp.height
  const ocean=c.createLinearGradient(0,0,0,h)
  ocean.addColorStop(0,'#236787');ocean.addColorStop(.6,'#78bdc1');ocean.addColorStop(1,'#146d80')
  c.fillStyle=ocean;c.fillRect(0,0,w,h)
  c.fillStyle='#edfdff40'
  for(let i=0;i<640;i++){
   const x=(i*.174589%1)*w,y=(i*.036127%1)*h
   c.fillRect(x,y,3+(i%17),1.6)
  }
  const {triangles,image}=pass(v,w,h,k)
  triangles(this.bank.geometry)
  for(let t of towers)if(t){
   triangles(t.base.geometry,t.base.position.toArray())
   triangles(t.head.geometry,t.head.position.toArray(),t.head.rotation.y)
  }
  this.temp.getContext('2d').putImageData(image,0,0)
  c.drawImage(this.temp,0,0)
  for(const {top,size,type} of this.bank.foliage){
   const [x,y]=v.screen(...top),r=size*v.scale*k*1.47
   c.drawImage(this.texture,type*192,0,192,192,x*k-r,y*k-r,r*2,r*2)
  }
 }
 render(v,towers,enemies){
  if(this.dirty){this.paint(v,towers);this.dirty=false}
  const c=this.view,r=this.dpr
  c.drawImage(this.cache,0,0)
  for(const {g} of enemies.values()){
   const [x,y]=v.screen(...g.position.toArray()),k=v.scale*r*g.scale.x
   const name=g.name
   c.save();c.translate(x*r,y*r);c.scale(k,k*v.st);c.rotate(v.theta-g.rotation.y)
   const color={crab:'#943e30',dragon:'#703d95',ray:'#2daba6',fish:'#305c92',eel:'#d6574c'}[name]||'#304b5a'
   c.fillStyle=color;c.strokeStyle='#ffdd8b';c.lineWidth=.037
   c.beginPath();c.ellipse(0,0,name==='crab'?.46:.26,.45,0,0,Math.PI*2);c.fill();c.stroke()
   for(let s of [-1,1]){
    c.beginPath();c.moveTo(.14*s,.15);c.lineTo(s*(name==='ray'?.69:.44),-.18);c.lineTo(.11*s,-.24);c.fill();c.stroke()
   }
   c.fillStyle='#ffe983';c.beginPath();c.arc(0,.23,.089,0,Math.PI*2);c.fill()
   c.restore()
  }
 }
}
