import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cleanCape,cuts,maxDots,maxLines,drop,seam,yoke} from '../src/brocade.js'
import {readBook} from '../src/haven.js'
import {fresh} from '../src/memory.js'

const load=bag=>readBook(JSON.stringify({format:'沧澜书院 2',bag}))

test('unchanged legacy books render as before, new books keep editable stitches',()=>{
 const s=fresh()
 assert.equal('cape' in load(s),false)
 s.cape=cleanCape({
  mark:'free',hem:'free',cut:'free',thread:'#008fda',trim:'#00ffc9',
  badge:[{xy:[17,29,128,255],size:7}],edge:[{xy:[11,21],size:12}],
  lengths:[60,78,71,82,108,88,94,91,112]
 })
 assert.deepEqual(load(s).cape,s.cape)
 const copy=cleanCape(s.cape)
 copy.badge[0].xy[0]=200
 copy.lengths[1]=100
 assert.equal(s.cape.badge[0].xy[0],17)
 assert.equal(s.cape.lengths[1],78)
})
test('unknown motifs, surplus fields, malformed coordinates and excessive ink are bounded',()=>{
 const cape=cleanCape({mark:'constructor',hem:'__proto__',cut:'toString',thread:'malformed',trim:'#012',
  hidden:'not part of an outfit',lengths:[-9,null,737],
  badge:[{xy:[-20,766,12,null,32],size:0},undefined,7],
  edge:Array(maxLines+3).fill({xy:Array(maxDots*3).fill(1),size:666})})
 assert.deepEqual([cape.mark,cape.hem,cape.cut],['whale','wave','round'])
 assert.match(cape.thread,/^#[0-9a-f]{6}$/i)
 assert.match(cape.trim,/^#[0-9a-f]{6}$/i)
 assert.equal('hidden' in cape,false)
 assert.deepEqual(cape.badge,[{xy:[0,256,12,128],size:2}])
 assert.equal(cape.edge[0].size,32)
 assert.equal(cape.edge[0].xy.length,maxDots*2)
 assert.equal(cape.edge.length,1)
 assert.equal(cape.lengths.length,9)
 assert.deepEqual(cape.lengths.slice(0,3),[54,99,112])
 const bag=load({...fresh(),cape:{badge:Array(maxLines*2).fill({xy:[20,15],size:6})}})
 assert.equal(bag.cape.badge.length,maxLines)
 assert.deepEqual(cleanCape(cape),cape)
})
test('all cuts keep a positive hem panel, including custom alternating extremes',()=>{
 const lengths=[54,112,54,112,54,112,54,112,54]
 for(const cut of Object.keys(cuts)){
  const cape=cleanCape({cut,lengths})
  for(let i=0;i<=768;i++){
   const u=i/384-1,h=drop(cape,u)
   assert.ok(h>=.54&&h<=1.121,cut)
   assert.ok(h-yoke(cape)*seam>.075,cut)
   if(cut==='free'&&i%96===0)assert.equal(Math.round(h*100),lengths[i/96])
  }
 }
})
