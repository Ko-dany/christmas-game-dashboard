import {check} from './state.js'
import {money,settle,confirmCounts,pay,sum} from './poker.js'
import {show} from './sync.js'
import {$,btn,esc,rows,name,table} from './ui.js'

const net=n=>`<b class="${n<0?'bad':'ok'}">${n>0?'+':''}${money(n)}</b>`
export function settlementTV(s,result){
  if(!result?.balanced)return '정산 중이에요…'
  return `<h2>최종 정산 · CAD</h2>${table(['이름','바이인 횟수','총 바이인','칩 수','칩 가치','손익','받을 금액'],
    rows([...result.list].sort((a,b)=>b.net-a.net),x=>`<tr><th>${name(s,x.k)}</th><td>${x.num}</td><td>${money(x.paid)}</td><td>${x.qty}</td>
      <td>${money(x.owed)}</td><td>${net(x.net)}</td><td class="cash">${money(x.owed)}</td></tr>`))}
    <div>총 입금액 ${money(result.collected)} · 총 지급액 ${money(result.payout)} · 차액 $0.00 ✓</div>`
}
function summary(s){
  const p=s.poker,r=settle(p)
  const status=!r.complete?'Missing counts — enter every quantity or choose No chips.':
    r.impossible?'Count exceeds physical stock.':r.diff>0?`${money(r.diff)} unaccounted for`:
      r.diff<0?`${money(-r.diff)} payout shortfall`:r.balanced?'Balanced ✓':'No cash collected'
  return `<h3 class="${r.balanced?'ok':'bad'}">${status}</h3>
    <p>Collected ${money(r.collected)} · Counted ${money(r.payout)} · Total net ${money(r.net)}</p>
    ${r.differences.length?`<p>Check exchanges: ${esc(r.differences.join(' · '))}</p>`:''}
    ${table(['Player','Buy-ins','Paid in','Chips','Net','Cash owed',...(p.confirmed?['Payment']:[])],rows(r.list,x=>
      `<tr><th>${name(s,x.k)}</th><td>${x.num}</td><td>${money(x.paid)}</td><td>${x.complete?x.qty:'—'}</td>
       <td>${x.complete?net(x.net):'—'}</td><td><b>${x.complete?money(x.owed):'—'}</b></td>
       ${p.confirmed?`<td>${x.due?btn((x.due>0?'Pay ':'Collect ')+money(Math.abs(x.due)),'pay',x.k):'✓ Settled'}</td>`:''}</tr>`))}
    ${p.confirmed?`<p>Paid out ${money(sum(r.list.map(x=>x.received)))} · Remaining ${money(sum(r.list.map(x=>x.due)))}</p>
      ${btn('Show settlement','tv','settlement')}${btn('Reopen counts','reopen')}`:
      r.balanced?btn('Confirm & reveal settlement','settle','',true):''}
    <details><summary>Payment history</summary>${rows(p.payments,x=>`<p>${new Date(x.at).toLocaleTimeString()} · ${name(s,x.k)} · ${money(x.amount)}</p>`)}</details>`
}
export function setupSettlement(app){
  const {commit}=app
  app.settle=s=>{
    const p=s.poker
    if(!p.buys.length)return ''
    return `<section class="card"><h2>${p.confirmed?'Cash distribution':'Private final count'}</h2>
      ${p.confirmed?'':table(['Player',...p.config.chips.map(c=>c.name),''],rows(p.people,k=>
        `<tr><th>${name(s,k)}</th>${rows(p.config.chips,(c,i)=>`<td><input type="number" min="0" max="10000" aria-label="${name(s,k)} ${esc(c.name)}" data-count="${k}" data-index="${i}" value="${p.counts[k]?.[i]??''}"></td>`)}
        <td>${btn('No chips','zero',k)}</td></tr>`))}
      <div id="summary">${summary(s)}</div></section>`
  }
  app.count=el=>{
    if(!el.dataset.count)return
    $('#summary').textContent='Invalid entry — check quantities.'
    commit(s=>{
      const p=s.poker
      check(!p.confirmed)
      for(const i of document.querySelectorAll('[data-count]')){
        check(i.validity.valid,'Whole, nonnegative chip quantities only')
        const arr=p.counts[i.dataset.count]??=p.config.chips.map(()=>null)
        arr[i.dataset.index]=i.value===''?null:i.valueAsNumber
      }
    },null)
    $('#summary').innerHTML=summary(app.state)
  }
  return {
    zero:k=>{if(confirm('Confirm this player has no chips?'))commit(s=>{s.poker.counts[k]=s.poker.config.chips.map(()=>0)})},
    settle:()=>{if(confirm('Reveal balanced settlement to the TV?'))commit(s=>{confirmCounts(s.poker);show(s,'settlement')})},
    pay:(k,b)=>{if(confirm(`${b.textContent} · ${b.closest('tr').querySelector('th').textContent}: confirm cash actually changed hands?`))commit(s=>pay(s.poker,k))},
    reopen:()=>{if(confirm('Reopen privately? Actual payments are kept and any differences will be due.'))commit(s=>{
      s.poker.confirmed=false;show(s,'wait')
    })}
  }
}
