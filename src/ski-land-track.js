import * as T from 'three'
import {smooth} from './atlas.js'
import {height,shoulder,bend} from './course-route.js'

// Only the outer berms change here. The entire navigable width, the take-off
// ramps and both lines through every fork still use the physics surface.
export function snowHeight(x,d){
 const edge=Math.abs(x-bend(d,true))-shoulder(d,true)
 if(edge<=1)return height(x,d,true)
 const cliff=1.4+1.44*Math.sin(.109*d+.124*x)+.97*Math.cos(.193*d-.29*x)
 return height(x,d,true)+smooth((edge-1)/13)*cliff
}

// A deterministic cache per layer. Shared materials/atlases live on the stage.
// Discard only the geometry of expired blocks. Keep enough behind the camera
// for a banking jump and for trees above the skier to shade the slope.
export function snowBlocks(stage,length,build,{span=64,behind=50,ahead=221}={}){
 const cache=new Map(),last=Math.floor((length+110)/span)
 let oldLo,oldHi
 return d=>{
  const lo=Math.max(-1,Math.floor((d-behind)/span))
  const hi=Math.min(last,Math.floor((d+ahead)/span))
  if(lo===oldLo&&hi===oldHi)return
  oldLo=lo;oldHi=hi
  for(const [index,group] of cache){
   if(index>=lo&&index<=hi)continue
   group.traverse(obj=>obj.geometry?.dispose())
   stage.remove(group);cache.delete(index)
  }
  for(let index=lo;index<=hi;index++)if(!cache.has(index)){
   const group=new T.Group()
   build(group,index*span,(index+1)*span,index)
   stage.add(group);cache.set(index,group)
  }
 }
}
