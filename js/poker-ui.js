import {check} from './state.js'
import {defaults,money,cents,ledger,purchase,standard,value,sum,validatePoker} from './poker.js'
import {$,esc,field,btn,rows,name,table} from './ui.js'
const all=q=>[...document.querySelectorAll(q)]
const decimal=n=>money(n).slice(1)
export const chip=c=>`<span class="chip" style="background:${esc(c.color)}"></span>`
const input=(k,v,type='number')=>`<td><input aria-label="${k}" name="${k}" type="${type}" value="${esc(v)}"></td>`
function chipRow(c){
  return `<tr>${input('name',c.name,'text')}${input('color',c.color,'color')}${input('value',decimal(c.value),'text')}
    ${input('qty',c.qty)}${input('stock',c.stock)}<td>${btn('Remove','removeChip')}</td></tr>`
}
function setup(s,p){
  const c=p.config
  return `<section class="card"><h2>Texas Hold’em · CAD</h2>
    <div class="line">${rows(s.players.filter(x=>!x.archived||p.people.includes(x.id)),x=>`<label>${esc(x.name)}<input type="checkbox" name="person" value="${x.id}" ${p.people.includes(x.id)?'checked':''}></label>`)}</div>
    <div class="line">${field('Buy-in','buy',decimal(c.buy))}${field('Small blind','small',decimal(c.small))}${field('Big blind','big',decimal(c.big))}</div>
    <div id="chips">${table(['Colour','Swatch','CAD','Per buy-in','Stock (optional)',''],rows(c.chips,chipRow))}</div>
    <div class="line">${btn('Add colour','addChip')}${btn('Save poker setup','configure','',true)}</div>
    <p id="quote">${quote(p)}</p><small>Check your physical chips first. Setup locks after the first purchase.</small></section>`
}
function quote(p){
  const counts=standard(p),total=value(p,counts),diff=total-p.config.buy,limit=ledger(p).remaining
  return `${sum(counts)} chips = ${money(total)} · ${diff?'difference '+money(diff):'matches buy-in'} · ${limit??'unknown'} available packs · ${p.people.length} players`
}
function read(){
  const p=defaults({players:[]})
  p.people=all('[name=person]:checked').map(i=>i.value)
  for(const k of ['buy','small','big'])p.config[k]=cents($(`[name=${k}]`).value)
  p.config.chips=all('#chips tbody tr').map(tr=>{
    const [name,color,v,qty,stock]=[...tr.querySelectorAll('input')].map(i=>i.value)
    return {name,color,value:cents(v),qty:qty===''?NaN:+qty,stock:stock===''?null:+stock}
  })
  return p
}
function page(app){
  const s=app.state,p=s.poker
  if(!p)return setup(s,defaults(s))
  const {chips,players,collected,remaining}=ledger(p)
  return `<section class="card"><h2>Poker · ${money(collected)} collected</h2>
    <div class="line">${btn('Overview on TV','tv','poker')}${btn('Hands on TV','tv','hands')}${btn('Rules on TV','tv','holdem')}
    ${!p.buys.length?btn('Edit setup','editPoker')+btn('Record initial buy-ins','initial','',true):''}</div>
    <p>Buy-in ${money(p.config.buy)} · blinds ${money(p.config.small)} / ${money(p.config.big)} · ${remaining??'Unknown'} estimated packs left</p>
    <div class="line">${rows(chips,c=>`<span>${chip(c)} ${esc(c.name)} ${money(c.value)} × ${c.qty} · issued ${c.issued} · left ${c.left??'?'}</span>`)}</div>
    ${remaining===0?'<strong class="bad">Insufficient stock for another standard buy-in. Check the bank.</strong>':''}
    <small>Unrecorded bank exchanges can change remaining quantities. Denominations locked once issued.</small>
    ${table(['Player','Purchases','Paid','Record purchase'],rows(players,x=>`<tr><th>${name(s,x.k)}</th><td>${x.num}</td><td>${money(x.paid)}</td>
      <td>${p.confirmed||p.payments.length?'Locked':btn('+ '+money(p.config.buy),'buy',x.k)+btn('Custom','custom',x.k)}</td></tr>`))}
    <div id="purchase"></div><details><summary>Buy-in ledger · ${p.buys.length}</summary>
    ${rows([...p.buys].reverse(),b=>`<div class="card">${rows(b.versions,v=>`<span>${new Date(v.at).toLocaleTimeString()} · ${name(s,v.player)} · ${money(v.amount)} · chips ${v.counts.join(' / ')} ${v.void?'REVERSED':''}</span>`)}
      ${p.confirmed||p.payments.length?'':`<div class="line">${btn('Correct','correctBuy',b.id)}${btn('Reverse','reverseBuy',b.id)}</div>`}</div>`)}</details></section>
      ${app.settle?.(s)||''}`
}
export function setupPoker(app,pages){
  pages.Poker=page
  const {commit}=app
  const poker=()=>app.state.poker
  function record(people,amount,counts,key,reverse=false){
    const p=structuredClone(poker())
    for(const k of people)purchase(p,k,amount,counts,key,reverse)
    const warn=ledger(p).chips.some(c=>c.left!==null&&c.left<0)
    const recipients=people.map(k=>app.state.players.find(x=>x.id===k).name).join(', ')
    const issue=counts.map((n,i)=>`${p.config.chips[i].name} × ${n}`).join(', ')
    if(confirm(`${warn?'Stock short — physically verify bank before continuing.\n':''}${reverse?'Reverse':key?'Replace':'Record'} ${recipients} · ${money(amount)} each · ${money(people.length*amount)} total?\n${issue} per player`))commit(s=>{s.poker=p})
  }
  function form(k,key){
    const s=app.state,p=poker(),v=p.buys.find(x=>x.id===key)?.versions.at(-1)
    $('#purchase').innerHTML=`<div class="line"><label>Player<select id="buyer">${rows(p.people,x=>`<option value="${x}" ${x===(v?.player||k)?'selected':''}>${name(s,x)}</option>`)}</select></label>
      ${field('CAD paid','amount',decimal(v?.amount??p.config.buy))}
      ${rows(p.config.chips,(c,i)=>field(c.name,'issue',v?.counts[i]??c.qty,'number'))}
      ${btn(key?'Replace purchase':'Record custom','record',key||'',true)}</div>`
    $('#purchase').scrollIntoView({block:'center'})
  }
  app.pokerInput=()=>{
    if(!$('#quote'))return
    try{$('#quote').textContent=quote(read())}catch(e){$('#quote').textContent=e.message}
  }
  return {
    editPoker:()=>{$('#page').innerHTML=setup(app.state,poker())},
    addChip:()=>{$('#chips tbody').insertAdjacentHTML('beforeend',chipRow({name:'',color:'#ffc83d',value:100,qty:0}));app.pokerInput()},
    removeChip:(_,el)=>{el.closest('tr').remove();app.pokerInput()},
    configure:()=>commit(s=>{
      check(!s.poker?.buys.length,'Poker setup locked')
      s.poker=read();validatePoker(s)
    }),
    initial:()=>{check(!poker().buys.length);record(poker().people,poker().config.buy,standard(poker()))},
    buy:k=>record([k],poker().config.buy,standard(poker())),
    custom:k=>form(k),correctBuy:k=>form(null,k),
    reverseBuy:k=>{
      const v=poker().buys.find(b=>b.id===k).versions.at(-1)
      check(!v.void,'Already reversed')
      record([v.player],v.amount,v.counts,k,true)
    },
    record:k=>record([$('#buyer').value],cents($('[name=amount]').value),all('[name=issue]').map(i=>i.valueAsNumber),k||null)
  }
}
