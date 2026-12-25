import * as T from 'three'

// Extract bright features before diffusion so white highlights do not wash
// out the contrast between defenders and demons. Use 8-bit targets throughout
// to remain compatible with integrated graphics and mobile WebGL 2.
export function lanternGrade(renderer){
 const target=new T.WebGLRenderTarget(8,8,{samples:2})
 const glow=new T.WebGLRenderTarget(4,4,{depthBuffer:false})
 const blur=new T.WebGLRenderTarget(4,4,{depthBuffer:false})
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const size=new T.Vector2()
 const planes=new T.PlaneGeometry(2,2)
 const quad=new T.Mesh(planes)
 quad.frustumCulled=false
 const screen=new T.Scene()
 screen.add(quad)
 const mode={value:0}
 const rect={value:new T.Vector2()}
 const material=(source,frag)=>new T.ShaderMaterial({uniforms:{source:{value:source},soft:{value:glow.texture},pulse:mode,stepXY:rect},depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){
   v=uv;gl_Position=vec4(position.xy,0.,1.);
  }`,
  fragmentShader:`varying vec2 v;uniform sampler2D source,soft;uniform vec2 stepXY;uniform float pulse;
  ${frag}`
 })
 quad.material.dispose()
 const bright=material(target.texture,`
  vec3 selectLight(vec2 offset){
   vec3 c=texture2D(source,v+stepXY*offset).rgb;
   float lum=max(c.r,max(c.g,c.b));
   float scale=smoothstep(.54,.99,lum);
   return c*scale;
  }
  void main(){
   vec3 a=selectLight(vec2(-1.,1.))+selectLight(vec2(1.,-1.))+selectLight(vec2(1.,1.))+selectLight(vec2(-1.,-1.));
   gl_FragColor=vec4(.25*a,1.);
  }`)
 const soften=`
  void main(){
   vec3 l=texture2D(source,v).rgb*.217;
   l+=(texture2D(source,v+stepXY*1.406).rgb+texture2D(source,v-stepXY*1.406).rgb)*.296;
   l+=(texture2D(source,v+stepXY*3.227).rgb+texture2D(source,v-stepXY*3.227).rgb)*.0955;
   gl_FragColor=vec4(l,1.);
  }`
 const left=material(glow.texture,soften),up=material(blur.texture,soften)
 const grade=material(target.texture,`
  void main(){
   vec3 c=texture2D(source,v).rgb;
   vec3 mist=texture2D(soft,v).rgb;
   vec2 q=v*2.-1.;
   float rim=dot(q*vec2(.84,1.),q*vec2(.84,1.));
   float halo=pow(max(0.,1.-.72*rim),2.);
   float veil=.83-.37*rim+.28*halo;
   c=c*vec3(1.05,1.,.96)*(.54+.46*veil);
   c=pow(max(c,vec3(0.)),vec3(1.111,1.102,1.082));
   c+=vec3(.004,.006,.013)*(1.-halo);
   c+=mist*(.54+.43*halo);
   c*=max(.24,veil);
   c+=vec3(.24,.006,.003)*pulse*smoothstep(.15,1.6,rim);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`)
 function draw(scene,camera,hit){
  renderer.getDrawingBufferSize(size)
  const {x:w,y:h}=size,x=Math.max(1,Math.ceil(w/4)),y=Math.max(1,Math.ceil(h/4))
  target.setSize(w,h);glow.setSize(x,y);blur.setSize(x,y)
  mode.value=hit||0
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  const pass=(mat,dest,w,h)=>{
   renderer.setRenderTarget(dest)
   rect.value.set(w,h);quad.material=mat
   renderer.render(screen,ortho)
  }
  pass(bright,glow,1/w,1/h)
  pass(left,blur,1/x,0);pass(up,glow,0,1/y)
  pass(grade,null,0,0)
 }
 function dispose(){
  for(const o of [target,glow,blur,planes,bright,left,up,grade])o.dispose()
 }
 return {draw,dispose}
}
