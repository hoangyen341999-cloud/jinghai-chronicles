import * as T from 'three'

// +X is the right hand, -Z faces the visitor. Each aim is expressed in
// rib-cage space and then converted into its parent's joint space.
const down=new T.Vector3(0,-1,0)
const aim=(x,y,z)=>new T.Quaternion().setFromUnitVectors(down,new T.Vector3(x,y,z).normalize())
const upper=aim(.21,-.91,-.34),fore=aim(.042,.52,-.85)
const bend=upper.clone().invert().multiply(fore)
const palm=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
 new T.Vector3(0,-1,0),new T.Vector3(0,0,1),new T.Vector3(-1,0,0)
))
const hand=fore.clone().invert().multiply(palm)
// Idle poses are precomputed as three local rotations. They release on
// movement, greetings, weapon use and riding, before the activity IK solver.
function restPose(a,b,normal,fingers){
 const humerus=aim(...a),forearm=aim(...b)
 const y=new T.Vector3(...fingers).normalize().negate()
 const z=new T.Vector3(...normal).cross(y).normalize()
 const x=y.clone().cross(z)
 const hand=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 return [humerus,humerus.clone().invert().multiply(forearm),forearm.clone().invert().multiply(hand)]
}
const sage=restPose([-.085,-.578,-.801],[-.379,.797,.481],[-.65,-.43,-.614],[-.51,.85,.14])
const sword=restPose([-.238,-.95,.21],[.136,-.134,-.983],[0,.034,.983],[.97,.175,-.075])
const court=restPose([.264,-.958,.13],[.282,-.939,-.194],[.867,-.27,-.463],[.225,-.906,-.369])
export function portraitRest(limb,code,t,amount){
 const {arm,elbow,wrist,d}=limb
 const pose=code==='N15'&&d===1?sage:code==='N04'&&d===-1?sword:code==='F03'&&d===1?court:null
 if(!pose)return
 arm.quaternion.slerp(pose[0],amount)
 elbow.quaternion.slerp(pose[1],amount)
 wrist.quaternion.slerp(pose[2],amount)
 arm.rotation.x+=.016*Math.sin(1.8*t)*amount
}

export function offerPearl(limb,t,amount){
 const {arm,elbow,wrist}=limb
 arm.quaternion.slerp(upper,amount)
 elbow.quaternion.slerp(bend,amount)
 wrist.quaternion.slerp(hand,amount)
 arm.rotation.x+=.019*Math.sin(1.71*t)*amount
}

export function summoningPearl(wrist,place){
 const pearl=new T.Group()
 pearl.userData.ornament=true
 place(wrist,pearl)
 // The knuckles cup the lower edge. Both the shell and the haze inherit
 // the wrist's twist, including changes of shoulder and forearm proportions.
 pearl.position.set(-.055,-.077,-.005)
 const material=new T.MeshPhongMaterial({color:0x90bdc9,emissive:0x435366,specular:0xfffaf1,shininess:49})
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   float rim=1.-max(0.,dot(normal,eye));
   vec3 shell=reflect(-eye,normal);
   vec3 nacre=.5+.5*cos(vec3(4.,5.5,7.)+shell.y*4.+1.8*shell.x+rim*6.);
   outgoingLight=mix(outgoingLight*.42+.14*nacre,vec3(1.,.87,.68),smoothstep(.17,.75,-shell.y)*.63);
   outgoingLight+=vec3(.4,.57,.8)*pow(rim,.54)+vec3(.67,.5,.32)*pow(max(0.,dot(eye,normal)),17.);
   #include <opaque_fragment>`)
 }
 const ball=new T.Mesh(new T.SphereGeometry(.04,32,20),material)
 const glow=new T.Mesh(new T.PlaneGeometry(.21,.21),new T.ShaderMaterial({
  vertexShader:`varying vec2 v; void main(){
   v=uv-.5;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
   gl_Position=projectionMatrix*(center+vec4(position.xy,0.,0.));}`,
  fragmentShader:`varying vec2 v;void main(){
   float r=length(v);float bloom=exp(-r*r*22.)*(1.-smoothstep(.38,.5,r));
   gl_FragColor=vec4(.98,.86,.57,.38*bloom);
   #include <colorspace_fragment>
  }`,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }))
 pearl.add(ball,glow)
 return (t,amount)=>{
  pearl.visible=amount>.08
  pearl.scale.setScalar(amount)
  pearl.position.x=-.055-.002*Math.sin(t*2.39)
 }
}
