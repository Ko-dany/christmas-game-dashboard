import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,validate} from '../js/state.js'
import {draft,calculate,standings} from '../js/scoring.js'
import {timeline,publish,undo} from '../js/history.js'
import {recommend,explanation} from '../js/games.js'
import {geometry} from '../js/graph.js'

function party(mode='top'){
  const s=fresh()
  const game=s.games[1]
  Object.assign(game,{mode,values:[5,3,1]})
  s.players=['a','b','c','d'].map(id=>({id,name:id,color:'#112233'}))
  s.current={game,assign:{a:0,b:0,c:1,d:'out'},teams:[{name:'Red',color:'#ff0000'},{name:'Blue',color:'#0000ff'}]}
  draft(s)
  return s
}
test('full and top rankings share tied points and skip the next place',()=>{
  for(const mode of ['full','top']){
    const s=party(mode),d=s.draft
    assert.throws(()=>calculate(d))
    d.order=[['a','b'],['c']]
    assert.deepEqual(calculate(d),{a:5,b:5,c:1})
    assert.deepEqual(standings(s,calculate(d)).map(p=>p.rank),[1,1,3])
    d.order=[['c']]
    d.game.values=[2]
    if(mode==='top')assert.deepEqual(calculate(d),{a:0,b:0,c:2})
    else assert.throws(()=>calculate(d))
  }
})
test('achievement, manual penalties and recommendations',()=>{
  const d=party('achievement').draft
  d.game.values=[4,0];d.selected=['a','c'];d.adjust.b=-2
  assert.deepEqual(calculate(d),{a:4,b:-2,c:4})
  assert.match(explanation(d.game),/4점/)
  d.game.mode='manual'
  assert.deepEqual(calculate(d),{a:0,b:-2,c:0})
  assert.equal(recommend({target:12,rounds:5}),2)
})
test('team win, draw, ranking, manual team changes and historical membership',()=>{
  const s=party('win'),d=s.draft
  d.selected=['0'];d.adjust.a=-1
  assert.deepEqual(calculate(d),{a:4,b:5,c:3})
  d.draw=true
  assert.equal(calculate(d).c,1)
  d.draw=false;d.game.mode='teams';d.order=[['1'],['0']]
  assert.deepEqual(calculate(d),{a:2,b:3,c:5})
  d.game.mode='manual';d.game.team=true;d.bonus[0]=4
  assert.deepEqual(calculate(d),{a:3,b:4,c:0})
  publish(s,d.id)
  s.current.assign.a=1
  assert.deepEqual(s.history[0].versions[0].teams[0].members,['a','b'])
})
test('grouped chronology, duplicate publish, correction, undo and repeated game bands',()=>{
  const s=party('manual')
  for(const game of [s.games[1],s.games[1],s.games[2],s.games[1]]){
    s.current.game={...game,mode:'manual'}
    if(!s.draft)draft(s)
    const d=s.draft
    d.adjust={a:2,b:-1}
    publish(s,d.id)
    assert.throws(()=>publish(s,d.id))
  }
  draft(s,s.history[0]);s.draft.adjust.a=7;publish(s,s.draft.id)
  const t=timeline(validate(s))
  assert.deepEqual(t.steps.map(p=>p.totals.a),[7,9,11,13])
  assert.deepEqual(t.bands.map(b=>b.count),[2,1,1])
  assert.equal(t.totals.b,-4)
  const g=geometry(s)
  assert.deepEqual(g.series[0].values,[0,7,9,11,13])
  assert.equal(g.bands[0].game.color,g.bands[2].game.color)
  assert.ok(g.y(-4)>g.y(0)&&g.y(0)>g.y(13))
  undo(s,s.history[0].id)
  assert.equal(timeline(s).totals.a,8)
  undo(s,s.history[1].id)
  assert.equal(timeline(s).steps.length,3)
})
test('saved scores survive library edits and scoreless game switches consume no axis space',()=>{
  const s=party('top')
  s.draft.order=[['a'],['b'],['c']]
  publish(s,s.draft.id)
  s.current.game.values=[12,9,5]
  for(const i of [2,1])s.history.push({type:'select',gameId:s.games[i].id,seq:s.history.length+1,id:`switch-${i}`})
  draft(s)
  s.draft.order=[['a'],['b'],['c']]
  publish(s,s.draft.id)
  const t=timeline(validate(s))
  assert.deepEqual(t.steps.map(x=>x.totals.a),[5,17])
  assert.deepEqual(t.bands.map(b=>b.count),[1,1])
})
