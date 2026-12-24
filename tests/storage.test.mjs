import test from 'node:test'
import assert from 'node:assert/strict'
import {save,load,parse,OLD,KEY,BACKUP} from '../js/storage.js'
import {fresh} from '../js/state.js'
function memory(){
  const m=new Map()
  return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}
}
test('migrate by column, preserve zero, skip empty rounds and keep original',()=>{
  const db=memory(),text=JSON.stringify({rounds:3,players:[{name:'다현',id:1,scores:[-2,null,0]},{name:'Gabe',id:2,scores:[2,null,null]}]})
  db.setItem(OLD,text)
  const s=save(load(db),db)
  assert.deepEqual(s.history.map(h=>h.versions[0].changes),[{'legacy-1':-2,'legacy-2':2},{'legacy-1':0}])
  assert.equal(db.getItem(OLD),text)
  assert.deepEqual(parse(JSON.stringify(s)),load(db))
})
test('backup survives corrupt primary; bad imports and failed writes rejected',()=>{
  const db=memory(),s=save(fresh(),db)
  save(s,db)
  db.setItem(KEY,'broken')
  assert.throws(()=>load(db))
  assert.deepEqual(parse(db.getItem(BACKUP)),s)
  assert.throws(()=>parse('{"version":99}'))
  db.setItem=()=>{throw Error('quota')}
  assert.throws(()=>save(s,db,true),/quota/)
})
test('reject inconsistent round changes, stale IDs and malformed financial records before restore',()=>{
  const s=parse(JSON.stringify({rounds:1,players:[{id:1,name:'민수',scores:[5]}]}))
  const serialize=()=>parse(JSON.stringify(s))
  s.history[0].versions[0].changes['legacy-1']=99
  assert.throws(serialize)
  s.history[0].versions[0].changes['legacy-1']=5
  s.players.push(s.players[0])
  assert.throws(serialize)
  s.players.pop()
  s.poker={buys:[]}
  assert.throws(serialize)
})
