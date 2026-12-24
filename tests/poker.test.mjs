import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,ledger,standard,value,sum,purchase,cents,validatePoker} from '../js/poker.js'
import {settle,confirmCounts,pay} from '../js/poker.js'
const players=[{id:'a'},{id:'b'}]
test('exact provisional distribution and stock',()=>{
  const p=defaults({players})
  assert.equal(value(p,standard(p)),1000)
  assert.equal(sum(standard(p)),13)
  assert.equal(ledger(p).remaining,10)
  assert.equal(cents('1.50'),150)
  assert.throws(()=>cents('1.005'))
  p.config.buy=999
  assert.throws(()=>validatePoker({players,poker:p}))
})
test('multiple purchases, alternate distribution and audited reversal',()=>{
  const p=defaults({players})
  purchase(p,'a')
  purchase(p,'a',1000,[0,0,0,0,5])
  assert.equal(ledger(p).players[0].paid,2000)
  assert.equal(ledger(p).chips[4].left,34)
  purchase(p,'a',1000,[0,0,0,0,5],p.buys[1].id,true)
  assert.equal(ledger(p).collected,1000)
  assert.equal(p.buys[1].versions.length,2)
  assert.throws(()=>purchase(p,'b',500,[0,0,0,0,3]))
})
test('three purchases, exact $0.25 discrepancies, locked settlement and payment delta',()=>{
  const p=defaults({players})
  for(const k of ['a','a','b'])purchase(p,k)
  p.counts={a:[11,11,6,6,2],b:[0,1,0,0,1]}
  assert.equal(settle(p).diff,25)
  assert.throws(()=>confirmCounts(p))
  p.counts.a[0]=13
  assert.equal(settle(p).diff,-25)
  p.counts.a[0]=12
  assert.deepEqual(settle(p).list.map(x=>[x.qty,x.owed,x.net]),[[37,2750,750],[2,250,-750]])
  confirmCounts(p);pay(p,'a')
  assert.throws(()=>pay(p,'a'))
  p.confirmed=false
  p.counts.a[0]--;p.counts.b[0]++
  confirmCounts(p)
  assert.equal(settle(p).list[0].due,-25)
  validatePoker({players,poker:p})
})
test('missing vs zero, denomination exchanges advisory, invalid counts rejected',()=>{
  const p=defaults({players})
  purchase(p,'a');purchase(p,'b')
  p.counts.a=[0,0,0,0,10]
  assert.equal(settle(p).balanced,false)
  p.counts.b=[0,0,0,0,0]
  assert.equal(settle(p).balanced,true)
  assert.ok(settle(p).differences.length)
  p.counts.b[0]=-1
  assert.throws(()=>settle(p))
})
