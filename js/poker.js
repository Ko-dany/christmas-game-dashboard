import {check,id,integer,color} from './state.js'
export const money=n=>`${n<0?'−':''}$${Math.floor(Math.abs(n)/100)}.${String(Math.abs(n)%100).padStart(2,'0')}`
export function cents(text){
  const parts=/^(\d+)(?:\.(\d{1,2}))?$/.exec(String(text).trim())
  check(parts,'Use CAD with up to two decimal places')
  const n=Number(parts[1])*100+Number((parts[2]||'').padEnd(2,'0'))
  check(integer(n,1,10000000),'Invalid CAD amount')
  return n
}
export function defaults(s){
  const chips=[
    ['White','#ffffff',25,4],['Red','#d7263d',50,4],['Green','#2fa84f',100,2],
    ['Blue','#3a7bff',150,2],['Black','#1a1a2e',200,1]
  ].map(([name,color,value,qty])=>({name,color,value,qty,stock:40}))
  return {config:{chips,buy:1000,small:25,big:50},people:s.players.filter(p=>!p.archived).map(p=>p.id),
    buys:[],counts:{},payments:[],settlements:[],confirmed:false}
}
export const standard=p=>p.config.chips.map(c=>c.qty)
export const sum=arr=>arr.reduce((a,b)=>a+b,0)
export function value(p,counts){
  check(Array.isArray(counts)&&counts.length===p.config.chips.length&&counts.every(n=>integer(n,0,10000)),'Enter whole, non-negative chip counts')
  return sum(counts.map((n,i)=>n*p.config.chips[i].value))
}
export function ledger(p){
  const active=p.buys.map(b=>b.versions.at(-1)).filter(b=>!b.void)
  const chips=p.config.chips.map((c,i)=>{
    const issued=sum(active.map(b=>b.counts[i]))
    return {...c,issued,left:c.stock===null?null:c.stock-issued}
  })
  const players=p.people.map(k=>{
    const buys=active.filter(b=>b.player===k)
    return {k,num:buys.length,paid:sum(buys.map(b=>b.amount))}
  })
  const limits=chips.filter(c=>c.qty&&c.left!==null).map(c=>Math.floor(c.left/c.qty))
  return {chips,players,collected:sum(players.map(x=>x.paid)),remaining:limits.length?Math.max(0,Math.min(...limits)):null}
}
export function purchase(p,player,amount=p.config.buy,counts=standard(p),key=null,voided=false){
  check(!p.confirmed&&!p.payments.length,'Purchases locked after payouts')
  check(p.people.includes(player)&&integer(amount,1,10000000)&&value(p,counts)===amount,'Issued chips must equal the amount paid')
  const v={player,amount,counts:[...counts],at:Date.now(),void:voided}
  if(key){
    const b=p.buys.find(b=>b.id===key)
    check(b&&!b.versions.at(-1).void,'Missing or already reversed buy-in')
    b.versions.push(v)
  }else p.buys.push({id:id(),versions:[v]})
}
export function validatePoker(s){
  const p=s.poker
  if(p===null)return
  const {chips,buy,small,big}=p.config
  check(p.people.length&&p.people.length===new Set(p.people).size&&p.people.every(k=>s.players.some(x=>x.id===k)),'Choose poker players')
  check(integer(small,1,big)&&integer(big,1,10000000)&&integer(buy,1,10000000),'Check blinds and buy-in')
  check(chips.length&&chips.length<=10&&chips.every(c=>typeof c.name==='string'&&c.name.trim()&&color(c.color)&&integer(c.value,1,10000000)&&(c.stock===null||integer(c.stock,0,10000))),'Check chip details')
  check(value(p,standard(p))===buy,'Standard chips must equal the buy-in')
  check(p.buys.length===new Set(p.buys.map(b=>b.id)).size,'Duplicate purchase')
  for(const b of p.buys){
    check(/^[\w-]+$/.test(b.id)&&b.versions.length)
    for(const v of b.versions)check(p.people.includes(v.player)&&integer(v.amount,1,10000000)&&value(p,v.counts)===v.amount,'Invalid purchase')
  }
  check(Number.isSafeInteger(ledger(p).collected),'Invalid collected total')
  check(Array.isArray(p.payments)&&Array.isArray(p.settlements)&&typeof p.confirmed==='boolean')
  for(const [k,arr] of Object.entries(p.counts)){
    check(p.people.includes(k)&&arr.length===chips.length&&arr.every(n=>n===null||integer(n,0,10000)),'Invalid final counts')
  }
  const paid={}
  for(const prior of p.settlements){
    check(prior.counts&&Object.keys(prior.counts).length===p.people.length)
    for(const k of p.people)value(p,prior.counts[k])
  }
  for(const t of p.payments){
    check(p.people.includes(t.k)&&Number.isSafeInteger(t.amount)&&integer(t.settlement,1,p.settlements.length))
    paid[t.k]=(paid[t.k]||0)+t.amount
    check(t.amount!==0&&paid[t.k]===value(p,p.settlements[t.settlement-1].counts[t.k]),'Invalid payment ledger')
  }
  if(p.confirmed){
    const result=settle(p)
    check(result.balanced&&JSON.stringify(p.settlements.at(-1)?.counts)===JSON.stringify(p.counts)&&JSON.stringify(p.settlements.at(-1)?.buys)===JSON.stringify(p.buys),'Invalid settlement')
  }
}
export function settle(p){
  const {players,chips,collected}=ledger(p)
  const totals=chips.map(()=>0)
  const list=players.map(x=>{
    const counts=p.counts[x.k]||chips.map(()=>null)
    const complete=counts.length===chips.length&&counts.every(n=>n!==null)
    const qty=counts.map(n=>n??0)
    const owed=value(p,qty)
    qty.forEach((n,i)=>totals[i]+=n)
    const received=sum(p.payments.filter(t=>t.k===x.k).map(t=>t.amount))
    return {...x,complete,qty:sum(qty),owed,net:owed-x.paid,received,due:owed-received}
  })
  const complete=list.every(x=>x.complete), payout=sum(list.map(x=>x.owed)),net=sum(list.map(x=>x.net))
  const impossible=chips.some((c,i)=>c.stock!==null&&totals[i]>c.stock)
  const differences=chips.map((c,i)=>totals[i]===c.issued?'':`${c.name}: counted ${totals[i]}, issued ${c.issued}`).filter(Boolean)
  const diff=collected-payout
  return {list,complete,payout,collected,diff,net,impossible,differences,
    balanced:complete&&collected>0&&!impossible&&diff===0&&net===0}
}
export function confirmCounts(p){
  check(!p.confirmed&&settle(p).balanced,'Complete and reconcile all counts before revealing')
  p.settlements.push({counts:structuredClone(p.counts),at:Date.now(),buys:structuredClone(p.buys)})
  p.confirmed=true
}
export function pay(p,k){
  const x=settle(p).list.find(row=>row.k===k)
  check(p.confirmed&&x?.due,'Nothing outstanding')
  p.payments.push({k,amount:x.due,at:Date.now(),settlement:p.settlements.length})
}
