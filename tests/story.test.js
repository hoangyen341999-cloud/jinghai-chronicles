import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,KEY} from '../src/memory.js'
import {freshWatch,fallen,answer} from '../src/siege-rules.js'
import {newWar,consumed,front} from '../src/front-rules.js'
import {canMeet,person} from '../src/mentors.js'
import {chooseRoad} from '../src/story-road.js'
import {returnLamp,chapterOf,storyPage} from '../src/story.js'
import {islands} from '../src/atlas.js'
import {melody} from '../src/letters.js'
import {newFace} from '../src/cast.js'

test('云起 · 新档走普通，不创建战局、守军或胜负记录',()=>{
 const s=fresh()
 assert.equal(KEY,'lingxiao-v5')
 chooseRoad(s)
 assert.equal(s.road,'peace')
 assert.deepEqual(s.modes,{})
 assert.equal(chapterOf(s).id,'east')
 assert.equal(returnLamp(s),false)
})
test('云起 · 暂停战局保留十岛与四印，普通访客不受失守影响',()=>{
 const s=fresh()
 const watch=s.modes.siege=freshWatch(),army=s.modes.fronts=newWar()
 chooseRoad(s,'siege')
 answer(watch,0,1);watch.elapsed=212.25
 army.sites[front('east').i].result='lost'
 army.relic=true
 s.modes.visage={face:newFace(27),slots:[]}
 s.modes.visage.face.smile=23
 assert.equal(consumed(s,'east'),true)
 assert.equal(canMeet(s,person('east')),false)
 const paused=structuredClone({siege:watch,fronts:army})
 chooseRoad(s,'peace');chooseRoad(s,'peace')
 assert.deepEqual(s.modes.invasion,paused)
 assert.equal(consumed(s,'east'),false)
 assert.equal(canMeet(s,person('east')),true)
 assert.equal(s.modes.fronts,undefined)
 assert.equal(s.modes.siege,undefined)
 s.time+=9219
 s.trip.east={n:1,done:true}
 chooseRoad(s,'siege')
 assert.equal(s.modes.siege,watch)
 assert.equal(s.modes.fronts,army)
 assert.deepEqual(s.modes.siege,paused.siege)
 assert.deepEqual(s.modes.fronts,paused.fronts)
 assert.equal(s.modes.visage.face.smile,23)
 assert.equal(s.trip.east.done,true)
 assert.equal(s.modes.invasion,undefined)
})
test('云起 · 陨落锚点不影响普通，重载后恢复灵游',()=>{
 const s=fresh(),w=s.modes.siege=freshWatch()
 s.modes.fronts=newWar()
 fallen(w,'sword',{x:1,y:3,z:2})
 assert.ok(w.fallen)
 chooseRoad(s,'peace')
 const copy=JSON.parse(JSON.stringify(s))
 chooseRoad(copy,'peace')
 assert.equal(copy.modes.siege,undefined)
 chooseRoad(copy,'siege')
 assert.deepEqual(copy.modes.siege,w)
})
test('云起 · 五封来信可自由排序，优先提醒已能回信的约定',()=>{
 const s=fresh()
 chooseRoad(s,'peace')
 s.trip.east={n:0,done:false}
 assert.equal(chapterOf(s).due,false)
 s.trip.south={n:1,done:false}
 s.found['染']={}
 assert.equal(chapterOf(s).id,'south')
 assert.equal(chapterOf(s).due,true)
 s.trip.south.done=true
 assert.equal(chapterOf(s).id,'east')
 s.air={count:1}
 assert.equal(chapterOf(s).due,true)
 s.trip.east.done=true
 assert.equal(chapterOf(s).id,'west')
 assert.equal(returnLamp(s),false)
})
test('云起 · 五信还灯仅记一次，改答后曲子与尾声都跟着变',()=>{
 const s=fresh()
 for(const {id} of islands)s.trip[id]={done:true,n:0}
 chooseRoad(s,'siege')
 assert.equal(returnLamp(s),false)
 chooseRoad(s,'peace')
 assert.equal(chapterOf(s).count,5)
 assert.equal(returnLamp(s),true)
 assert.equal(returnLamp(s),false)
 const im={lantern:{src:'light'}}
 const song=melody(s)
 assert.match(storyPage(s,im).html,/两头鲸/)
 s.trip.east.n=1
 assert.match(storyPage(s,im).html,/倒过来唱/)
 assert.notDeepEqual(melody(s),song)
})
