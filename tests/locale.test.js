import assert from 'node:assert/strict'
import test from 'node:test'
import {t,initialLocale} from '../src/locales.js'
import {dictionary,languages} from '../src/locale-text.js'
import {moves,phases,notices,guide,signs} from '../src/arena-words.js'
import {roster} from '../src/cast-data.js'
import {wingTypes,flightPoses} from '../src/wing-rules.js'

const initial=(path,stored='')=>initialLocale(new URL(path,'https://game.invalid'),stored)
test('each edition has its own default, URL overrides preferences, QA stays Chinese',()=>{
 assert.equal(initial('/'), 'zh')
 assert.equal(initial('/cn/#crew=ABCDE2'), 'zh')
 assert.equal(initial('/en/'), 'en')
 assert.equal(initial('/jinghai-chronicles/en/?x=1#crew=ABCDE2'), 'en')
 assert.equal(initial('/jinghai-chronicles/cn/?lang=pt-BR#crew=ABCDE2','en'), 'pt')
 assert.equal(initial('/en/?lang=zh-CN','ja'), 'zh')
 assert.equal(initial('/en/?lang=unknown','ko'), 'ko')
 assert.equal(initial('/en/#qa','de'), 'zh')
 assert.equal(initial('/?lang=en#qa'), 'en')
})
test('the fifteen languages cover entry, parties, trade, battle and flight',()=>{
 assert.equal(languages.length,15)
 for(const [key,row] of dictionary()){
  assert.ok(row.length===2||row.length===15,key)
  assert.ok(row.every(q=>q.trim()),key)
  const params=q=>q.match(/\{\d+\}/g)?.sort()||[]
  for(const item of row.slice(2))assert.deepEqual(params(item),params(row[1]),key)
 }
 const required=['语言','跳过','选择执灯人','选择模式','进入山海','好友同游','收到同游邀请','创建队伍','加入队伍','六位同游码','同游演武','组队伏魔','好友切磋','加入战阵','回到同游','交易市场','确定','返回','引路','前倾','装好试飞','舆图','行游','设置','导出行囊','载入行囊']
 for(const key of required)assert.equal(dictionary().get(key)?.length,15,key)
 for(const [lang] of languages){
  assert.equal(t('ABC2D4',lang),'ABC2D4')
  assert.equal(t('一行未登记的私人文字',lang),'一行未登记的私人文字')
  assert.ok(t('已为 取消 记下这段旅程',lang).includes('取消'))
  assert.ok(t('将 乘风符 ×2 赠给 行游 · 08fe？赠出后无法撤回。',lang).includes('行游 · 08fe'))
 }
})
test('English matching preserves dynamic amounts, names and invitation codes',()=>{
 assert.equal(t('同游码 ABCDE2','en'),'Party code ABCDE2')
 assert.equal(t('联机库存 · 取消','en'),'Online stock · 取消')
 assert.equal(t('离地 30 m','en'),'Altitude 30 m')
 assert.equal(t('同游码　2 / 6','en'),'Party code 2 / 6')
 assert.equal(t('向 取消 购买 鲛人珠 ×3，合计 18 贝钱？','en'),'Buy Sea Pearl ×3 from 取消 for 18 shells?')
 assert.equal(t('上架 乘风符 ×2，每件 9，共 18 贝钱？','en'),'List Wind Charm ×2 at 9 each for 18 shells in total?')
 assert.equal(t('行游'),'行游')
})
test('all arena notices, launch cast and wing presets have an English reading',()=>{
 const items=[...Object.values(moves),...phases,...Object.values(notices),...guide.flat(),...Object.values(signs),
  ...roster.slice(0,20).flatMap(q=>q.slice(1,5)),...wingTypes.flatMap(q=>[q.title,q.name,q.tip]),...flightPoses.map(q=>q.name)]
 for(const text of items)assert.doesNotMatch(t(text,'en'),/[\u3400-\u9fff]/,text)
})
