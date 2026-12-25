// Personal references are local. Persist only a small normalized face patch
// and the editable in-game proportions, never the full source images.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const range=x=>Math.round(clamp(x,0,100))
export function userPatch(value){
 if(typeof value!=='string'||value.length>290000||!value.startsWith('data:image/jpeg;base64,/9j/'))return
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(value.slice(23)))return
 return value
}
export function portraitAxis([[x1,y1],[x2,y2],...others]){
 const dx=x2-x1,dy=y2-y1
 if(dx<12||Math.abs(dy)>dx*.48)throw Error('请依次点画面左侧、右侧的瞳孔中心，尽量选清晰正脸。')
 const u=Math.hypot(dx,dy)/102,a=dx/(102*u),b=dy/(102*u),x=(x1+x2)/2,y=(y1+y2)/2
 const points=others.map(([i,j])=>[((i-x)*a+(j-y)*b)/u,((j-y)*a-(i-x)*b)/u])
 const [[nx,nose],[lx,lip],[jx,chin]]=points
 if(nose<26||nose>104||lip-nose<12||chin-lip<25||chin<121||chin>244||Math.max(Math.abs(nx),Math.abs(lx),Math.abs(jx))>28)throw Error('请检查鼻尖、唇缝、下巴尖的位置。建议用平视正面照。')
 return {x,y,u,a,b,points,length:range(51+.49*(chin-182)),width:range(48-.41*(chin-182))}
}
export function estimateFrame([[cx,crown],[lx,ly],[rx,ry],[mx,crotch],[fx,floor]],base={},cm){
 const h=floor-crown,span=(rx-lx)/h,legs=(floor-crotch)/h
 if(h<95||span<.108||span>.43||legs<.315||legs>.64||ly<crown||ry<crown||Math.max(ly,ry)>crotch||Math.abs(ly-ry)>.1*h)throw Error('请选站姿全身照，依次点头顶、两侧肩峰、两腿分界处、鞋底。')
 const height=Number(cm)>0?range(50+(clamp(+cm,130,220)-173)/.36):base.height??50
 const shoulder=range(50+(span-(base.gender===1?.21:.228))*630)
 const leg=range(50+(legs-.47)*490)
 return {...base,height,shoulder,leg}
}
export function facePrint(img,points,fit){
 const ax=portraitAxis(points)
 const {x,y,u,a,b,points:[nose,lip,chin]}=ax
 const source=document.createElement('canvas'),out=document.createElement('canvas')
 source.width=out.width=640;source.height=800;out.height=640
 const d=source.getContext('2d'),c=out.getContext('2d')
 d.fillStyle='#b5856a';d.fillRect(0,0,640,800)
 d.setTransform(a*2/u,-b*2/u,b*2/u,a*2/u,320,252)
 d.drawImage(img,-x,-y)
 // Keep the pupil axis fixed and align nose tip, lip line and jaw to the
 // same UV positions as the selected 3-D rig. Subpixel sampling avoids seams.
 const knots=[[-126,0,-126],[0,0,0],[fit.marks[4][1],...nose],[fit.marks[13][1],...lip],[fit.chin,...chin],[194,chin[0],chin[1]+10]]
 for(let i=0;i<640;i++){
  const v=i/2-126,j=knots.findIndex(r=>r[0]>v)
  const [v0,x0,y0]=knots[j-1],[v1,x1,y1]=knots[j],t=(v-v0)/(v1-v0)
  c.drawImage(source,0,252+(y0+t*(y1-y0))*2,640,1,-(x0+(x1-x0)*t)*2,i,640,1)
 }
 // Discard all background outside the facial oval before serialization.
 c.beginPath();c.rect(0,0,640,640);c.ellipse(320,308,231,314,0,0,2*Math.PI)
 c.fillStyle='#ad735a';c.fill('evenodd')
 const patch=out.toDataURL('image/jpeg',.9)
 if(!userPatch(patch))throw Error('纹理太大，请换一张背景简单的照片。')
 return {personal:patch,length:ax.length,width:ax.width}
}

