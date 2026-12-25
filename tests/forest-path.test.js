import {test} from 'node:test'
import assert from 'node:assert/strict'
import {courseProgress,signsRevealed,finishRecord,checkpoint} from '../src/curriculum-rules.js'
import {park,traveller,distance,follow} from '../src/forest-path.js'
import {floor,terraces} from '../src/myco-design.js'

test('Only distinct completed lessons count towards the eighth light, including existing saves',()=>{
 const s={modes:{li:{},music:{},garden:{wins:80}}}
 const pass=(art,i)=>finishRecord(s.modes[art],i,{errors:12,helps:8})
 for(let i=1;i<=7;i++)pass('li',i)
 for(let i=1;i<=5;i++)pass('li',2)
 checkpoint(s.modes.music,1,{step:2,helps:0,errors:0})
 assert.equal(courseProgress(s).cleared,7)
 assert.equal(signsRevealed(s),false)
 pass('music',1)
 assert.equal(signsRevealed(JSON.parse(JSON.stringify(s))),true)
 assert.equal(courseProgress(s).cleared,8)
 assert.equal(signsRevealed({}),false)
})

test('Flight and the camera respect solid trunks, overhangs and vertical bounds',()=>{
 const g={floor:()=>0,pads:[],obstacles:[{x:0,z:0,r:4,top:145},{x:0,z:15,r:4,bottom:10,top:12}]}
 const a=park('tree',g),p=traveller(g)
 const travel=(f,y)=>{for(let i=0;i<300;i++)a.move(p,1/30,f,0,y,true)}
 p.air=true;travel(0,1)
 assert.ok(Math.abs(p.y-8.42)<.01)
 travel(0,-1);assert.equal(p.y,0);assert.equal(p.air,false)
 travel(1,0);assert.ok(p.z>4.3&&p.z<4.5)
 assert.ok(a.camera({...p,y:1},{x:0,y:1,z:-9})<.1)
 p.air=true;travel(0,1);assert.equal(p.y,a.ceiling)
 travel(0,-1);assert.equal(p.y,0)
})

test('Cave guide reaches every wonder and coffer without crossing a stalk or a cap',()=>{
 const g={...terraces(),floor},a=park('mushroom',g),p=traveller(g)
 assert.ok(g.pads.length>=60)
 assert.equal(new Set(g.pads.map(q=>q.name)).size,5)
 assert.equal(g.wonders.length+g.boxes.length,9)
 for(const point of [...g.wonders,...g.boxes]){
  const path=a.route(p,point)
  for(let i=0;i<3000&&path.length;i++){
   follow(p,path,1/60,12)
   assert.ok(a.clear(p.x,p.y,p.z),'blocked near '+JSON.stringify(point))
  }
  assert.equal(path.length,0)
  assert.ok(distance(p,point)<2.54)
 }
})

test('Walking on a mushroom follows its curved crown in both directions',()=>{
 const g={...terraces(),floor},a=park('mushroom',g),q=g.pads[0]
 const p={...traveller(g),x:q.x,z:q.z,y:q.surface(q.x,q.z)}
 for(const right of [1,-1]){
  for(let i=0;i<44;i++){
   a.move(p,1/60,0,right,0,false)
   assert.ok(Math.abs(p.y-q.surface(p.x,p.z))<.005)
  }
  if(right>0)assert.ok(p.x>q.x+3&&p.y<q.y-.15)
 }
})
