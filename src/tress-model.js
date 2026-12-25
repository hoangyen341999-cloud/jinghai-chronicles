import * as T from 'three'
import {TAU,random,clamp} from './atlas.js'
import {count,pieces,slices} from './tress-data.js'
import {disposeTree} from './craft.js'

const {cos,sin,exp,sqrt,max,min,abs,PI}=Math
const ease=u=>(u=clamp(u))**2*(3-2*u)
const rings=23,sides=7
// Each of the five sections has six independently cut locks. The UV's y
// records the uncut fraction, while section is constant over every triangle.
// This way the scissors hit exactly the same geometry that gets saved.
export function lockMesh(face){
 const q=face.tress,style=q.style,reach=q.length*.01,stiff=q.stiff*.01,thick=q.density*.01
 const v=[],col=[],cut=[],uv=[],ix=[],fall=[]
 const dye=new T.Color(face.dye),n=count(q),rnd=random(109)
 const wave=style===3,braid=style===2,ponytail=style===1,short=style===4
 const spring=.23+.77*(1-stiff),bulk=.62+thick*.56
 for(let i=0;i<n;i++){
  const id=(i*7)%pieces,zone=Math.floor(id/slices),j=id%slices,side=id<12,layer=Math.floor(i/pieces)
  const sign=zone===0?-1:1
  const angle=rnd()*TAU,rand=rnd()-.5,fly=layer>1&&rnd()<.68,theta=rnd()*TAU
  const offset=((layer?rnd()-.5:0)*.89+j+.5)/slices
  const u=((zone-2+offset)/3-.5)*2,edge=abs(u)
  const lift=(.9+.1*rnd())*(1-(layer?.113:0))
  const width=bulk*(side?.008:.0145)*(fly?.14:layer===0?1:layer===1?.67:.42)*(.81+.31*rnd())
  const tone=(layer===0?.92:.82)+rnd()*.42
  const z0=-.081+rand*.022
  const v0=v.length/3
  const dy=side?(short?.18+.154*reach:.208+reach*(braid?.65:.47)):short?.25+.21*reach:ponytail?.31+1.04*reach:.244+reach*.949
  const end=dy*lift*(side?(.84+.17*offset):1-(short?.07:.151)*edge**1.65)
  const r=q.trim[id]/100
  if(!q.trim[id])continue
  for(let k=0;k<=rings;k++){
   const f=k/rings,a=r*f,arc=a*end
   let x,y,z,rot
   if(side){
    // Temple locks begin in the hairline and bow toward the viewer as they
    // come around the cheek and fall across the front of the shoulders.
    const b=ease(arc/.17),c=ease((arc-.15)/.233)
    const roots=ease(arc/.098)
    x=sign*(.047+.037*roots+.032*b+.011*c+(.016+.01*c)*offset+.008*rand+.012*sin(arc*18+.41*offset))
    y=.164-arc
    z=z0+.015-.048*roots+.038*b+.012*offset-c*(.102+offset*.024)
    if(wave){
     x+=.024*sin(arc*25+offset)*c*spring
     z+=.018*cos(arc*26+offset)*c*spring
    }
    x+=c*(.015*spring*sin(arc*13+theta)+.038*arc*stiff*sign)
    z-=c*.021*spring*cos(arc*12+angle)
    rot=.19*sign+.08*sin(theta+arc*11)
   }else{
    // Gather into a silk tail, loop into two tied halves or fan out in
    // concentric layers. The nape is never tied to an abstract camera.
    const d=ease(arc/.33),b=ease(arc/.295),s=sin(arc*7.1)
    x=(.108+.059*d+.035*thick*b)*u
    y=.142-arc
    z=.096+.021*thick+.145*b-.061*edge**2+.009*layer+rand*.018+.035*sin(arc*9.5)*exp(-arc*3)
    if(ponytail){
     const gather=ease(arc/.24)
     const fan=ease((arc-.225)/.35)
     x=.054*u*(1-.34*gather+.85*fan)
     y=.227-arc
     z=.063+.199*ease(arc/.26)+.096*fan-.018*edge+.01*layer
    }else if(braid){
     const sgn=u<0?-1:1,h=u*2-sgn,p=24*arc+3*h
     x=(.096*sgn+.044*h)+b*(.07*sgn+.025*sin(p)*spring)
     z=.082+.173*b-.033*abs(h)+.027*b*cos(p)*spring+.011*layer
    }else if(wave){
     const p=arc*22+u*4.2
     x+=.036*d*sin(p)*(1.23-.53*stiff)
     z+=.041*d*cos(p)*(1.23-.53*stiff)
    }else if(short){
     x+=u*.027*b;z-=.028*edge*b
    }
    x+=b*(.012*sin(arc*11+theta)+.007*cos(arc*13+angle))*(fly?1.8:1)*spring
    z+=d*(.015*sin(theta+arc*19)*spring+.101*stiff*arc+.028*stiff*stiff)
    if(!wave)x+=.015*s*d*spring
    rot=-u*.32+.11*sin(arc*14+theta)
   }
   const tip=1-.96*f**5
   const coverage=side?1:1+.47*thick*(.3+.7*ease(arc/.34))
   const radius=width*(.66+.37*sin(.55+PI*.71*f))*tip*coverage*(1+.1*cos(arc*14+theta))*(.35+.65*ease(arc/.09))
   const sheen=1+.71*exp(-((arc-.189)**2)/.0028)+.4*exp(-((arc-.451)**2)/.0081)
   for(let l=0;l<=sides;l++){
    const t=l/sides*TAU,outer=radius*cos(t),inner=radius*.72*sin(t)
    v.push(x+outer*cos(rot)-inner*sin(rot),y,z+inner*cos(rot)+outer*sin(rot))
    const shine=(.72+.42*sin(t+angle))*(1.03+.09*cos(22*t+arc*5))*tone*sheen
    const white=fly?.042:((l===1? .013:.002)*tone)
    col.push(dye.r*shine+white,dye.g*shine+white,dye.b*shine+white*1.22)
    uv.push(l/sides,a);cut.push(id)
    fall.push(arc*(side?.65:1),theta,side?1:0)
    if(k&&l){
     const o=v0+k*(sides+1)+l
     ix.push(o-sides-2,o-sides-1,o,o-sides-2,o,o-1)
    }
   }
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [key,arr,size] of [['position',v,3],['color',col,3],['uv',uv,2],['section',cut,1],['fall',fall,3]])
  geometry.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 geometry.setIndex(ix);geometry.computeVertexNormals()
 geometry.computeBoundingSphere();geometry.boundingSphere.radius+=.19
 const m=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:30,specular:0x2c2833})
 const uniforms={crestTime:{value:0},gust:{value:0},response:{value:spring},isolate:{value:-1},brush:{value:-1}}
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=`attribute vec3 fall;
    attribute float section;
    uniform float crestTime, gust, response;
    varying vec2 hairUV;
    varying float here;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float h=fall.x;
     float width=smoothstep(.08,.7,h);
     float drift=sin(1.68*crestTime-3.1*h)+.19*sin(3.3*crestTime+fall.y);
     transformed.x+=width*response*(.032+.05*gust)*drift;
     transformed.z+=h*h*response*(.024*cos(1.17*crestTime+fall.y)+gust*.39)*(1.-1.2*fall.z);
     transformed.y+=h*h*gust*response*.104;
     hairUV=uv;here=section;
    `)
  shader.fragmentShader=`uniform float isolate,brush;
    varying vec2 hairUV;
    varying float here;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float lit=step(abs(isolate-floor(here/6.)),.01);
     float focus=step(abs(brush-here),.01);
     float h=hairUV.x*108.+.82*sin(hairUV.y*5.);
     float hair=1.-smoothstep(.5,3.8,fwidth(h));
     diffuseColor.rgb*=1.+hair*(.27*sin(h)+.17*sin(h*1.83)+.08*sin(h*.67));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.325,.089)+diffuseColor.rgb*.74,max(.23*lit,focus*.76));
    `)
 }
 const mesh=new T.Mesh(geometry,m)
 mesh.name='云鬓 · 分缕'
 mesh.userData={tress:true,total:n,uniforms}
 mesh.castShadow=true
 return mesh
}

export function customLocks(pivot){
 let mesh=null,saved=''
 return {
  setFace(face){
   const key=face.tress?face.dye+JSON.stringify(face.tress):''
   if(key===saved)return
   if(mesh){pivot.remove(mesh);disposeTree(mesh);mesh=null}
   if(key){mesh=lockMesh(face);pivot.add(mesh)}
   saved=key
  },
  step(t,run,fly,open,rest){
   if(!mesh)return
   mesh.visible=open
   if(!open)return
   mesh.scale.y=rest?.55:1
   const u=mesh.userData.uniforms
   u.crestTime.value=t
   u.gust.value=clamp(run*.64+fly)
  }
 }
}
