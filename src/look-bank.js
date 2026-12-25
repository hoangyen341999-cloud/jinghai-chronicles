// All offsets are local camera angles in radians. Never feed them back into
// heading, aiming, player movement or a saved pose.
const {abs,cos,exp,max,min,tanh}=Math
export function createBank(){
 let roll=0,velocity=0,pitch=0
 function reset(){roll=velocity=pitch=0}
 function step(dt,dx,dy,elevation,level=1,scale=1,lean=0){
  if(level===0){reset();return}
  if(!(dt>0))return
  const strength=level===2?1.62:1
  // Project gravity onto the view plane. Near the zenith a turn mostly
  // rotates the horizon already, so let the additional bank fade out.
  const gain=max(0,cos(elevation))*strength*scale
  const target=.108*gain*tanh(.55*dx/dt+lean*2.6)
  // Exact critically damped spring for a constant target over this frame.
  const omega=16,delta=roll-target,c=velocity+omega*delta,k=exp(-omega*dt)
  roll=target+(delta+c*dt)*k
  velocity=(velocity-omega*c*dt)*k
  if(!target&&abs(roll)<1e-6&&abs(velocity)<1e-5)roll=velocity=0
  // A bounded pitch lag lets the view settle onto the exact requested angle.
  // The time constant always exceeds the low-speed lag to avoid backtracking.
  const lag=min(.056,.032*gain)
  pitch+=(-lag*tanh(dy/dt)-pitch)*(1-exp(-17*dt))
  if(!dy&&abs(pitch)<1e-6)pitch=0
 }
 return {step,reset,get roll(){return roll},get pitch(){return pitch}}
}
