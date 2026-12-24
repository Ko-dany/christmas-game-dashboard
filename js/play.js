import {check} from './state.js'
import {isTeam,ranking} from './games.js'
import {action,publish,undo,timeline} from './history.js'
import {calculate,draft,ranks,standings,subjects} from './scoring.js'
import {show} from './sync.js'
import {$,btn,rows,esc,name,table,signed,dot,icon,field} from './ui.js'

export function board(s,totals,limit=16){
  const sorted=standings(s,totals)
  return `<div class="cards">${rows(sorted.filter(p=>p.rank<=limit),p=>`<div class="c r${p.rank}">
    ${p.rank===1?icon('crown'):`<span class="rk">${p.rank}</span>`}
    <b>${dot(p.color)} ${esc(p.name)}</b><span class="n">${p.total}</span></div>`)}</div>`
}
const label=(s,d,k)=>isTeam(d.game)?`${esc(d.teams[k].name)} (${d.teams[k].members.map(i=>name(s,i)).join(', ')})`:name(s,k)
export function roundResult(s,h){
  const d=h.versions.at(-1),places=ranks(d.order),totals=timeline(s).totals
  const items=subjects(d).map(k=>{
    const members=isTeam(d.game)?d.teams[k].members:[k]
    const marker=d.draw?'무승부':places[k]?`${places[k]}위`:d.selected.includes(k)?'★':''
    return {k,members,marker,place:places[k]|| (d.selected.includes(k)?1:99)}
  }).sort((a,b)=>a.place-b.place)
  return `<h2>${esc(d.game.ko||d.game.name)} · ${d.number}라운드</h2>
    <div class="tilegrid">${rows(items,({k,members,marker})=>`<div class="panel"><b>${marker} ${d.teams[k]?esc(d.teams[k].name):''}</b>
      ${rows(members,p=>`<span>${name(s,p)} <strong class="${d.changes[p]<0?'bad':'ok'}">${signed(d.changes[p])}점</strong> · 총 ${totals[p]}점</span>`)}</div>`)}</div>`
}
function history({state:s}){
  return `<div class="line"><h2>Overall standings</h2>${s.current?btn('Next round','go','Live',true):''}${btn('Choose game','go','Games')}</div>${board(s,timeline(s).totals)}
  <h2>Scoring history</h2>${rows([...s.history].reverse().filter(h=>h.versions),h=>{
    const v=h.versions.at(-1)
    return `<section class="card"><div class="line"><b>#${h.seq} · ${esc(v.game.name)} R${v.number} ${v.void?'· VOID':''}</b>
      ${btn('Correct','correct',h.id)}${btn(v.void?'Restore':'Undo last change','undo',h.id)}
      ${v.void?'':btn('Show result','result',h.id)}</div>
      <details open><summary>${h.versions.length} revision(s)</summary>
      ${rows(h.versions,d=>`<p>${d.at?new Date(d.at).toLocaleTimeString():'Imported'} · ${esc(d.game.mode)} (${d.game.values.join(' / ')}) · ${d.void?'VOID':''}
      ${rows(d.teams,t=>`${esc(t.name)}: ${t.members.map(k=>name(s,k)).join(', ')} · `)}
      ${d.players.map(k=>`${name(s,k)} ${signed(d.changes[k])}`).join(' · ')} ${esc(d.note)}</p>`)}</details></section>`
  })}`
}
function scoring(s){
  const d=s.draft,g=d.game,keys=subjects(d)
  const selector=(k,active=false)=>btn(isTeam(g)?d.teams[k].name:s.players.find(p=>p.id===k).name,'pick',k,active)
  const adj=(k,which)=>field('',k,d[which][k]??'','number',`min="-99999" max="99999" data-score="${which}" placeholder="0" aria-label="Adjust ${k}"`)
  const places=ranks(d.order)
  return `<section class="card"><h2>Private · ${esc(g.name)} R${d.number} ${d.source?'· Correction':''}</h2>
    <b>${esc(g.mode)} · ${g.values.join(' / ')}</b>
    ${ranking(g)?`<p>Choose in finishing order. Tie joins the preceding place. Click a ranked name to remove.</p>
      <div class="line">${rows(keys.filter(k=>!places[k]),k=>selector(k))}</div>
      ${rows(d.order,(group,i)=>`<div class="line"><b>#${places[group[0]]}</b>${rows(group,k=>selector(k,true))}${i?btn('Tie ↑','tie',i):''}</div>`)}`
      :`<div class="line">${g.mode==='manual'?btn('Confirm zero round','flag','zero',d.zero):
        rows(keys,k=>selector(k,d.selected.includes(k)))+(g.mode==='win'?btn('Draw','flag','draw',d.draw):btn('Nobody succeeded','flag','none',d.none))}</div>`}
    ${isTeam(g)?rows(keys,k=>`<div class="line">${label(s,d,k)} · each ${adj(k,'bonus')}</div>`):''}
    <b>Individual adjustments (+/−)</b><div class="line">${rows(d.players,k=>`<div>${name(s,k)} ${adj(k,'adjust')}</div>`)}</div>
    ${field('Private note','note',d.note,'text','data-score="note"')}
    <div class="line">${btn('Review privately','review','',true)}${btn('Discard draft','discard')}</div>
    <div id="review"></div></section>`
}
function review(s){
  const d=s.draft,changes=calculate(d),before=timeline(s).totals,after=timeline(s,d.source).totals
  for(const k of d.players)after[k]=(after[k]||0)+changes[k]
  const old=standings(s,before)
  return `${table(['Player','Previous',d.source?'Corrected round':'Round','New total','Rank'],rows(standings(s,after),p=>
    `<tr><th>${esc(p.name)}</th><td>${before[p.id]??0}</td><td>${p.id in changes?signed(changes[p.id]):'—'}</td><td>${p.total}</td><td>${old.find(x=>x.id===p.id)?.rank??'–'} → ${p.rank}</td></tr>`))}
    ${btn('Confirm & Reveal','publish',d.id,true)}`
}
export function setupPlay(app,pages){
  const {commit}=app, live=pages.Live
  pages.Live=()=>app.state.draft?scoring(app.state):live(app)
  pages.History=history
  app.roundControls=()=>`<div class="line">${btn('Round finished','round','',true)}${btn('Game finished','finish')}${btn('End without scoring','end')}</div>`
  const update=change=>commit(s=>change(s.draft),'Live')
  function begin(finish){
    commit(s=>{draft(s);s.draft.finish=finish},'Live')
  }
  app.inputScore=el=>{
    const type=el.dataset.score
    if(!type)return
    $('#review').innerHTML=''
    commit(s=>{
      if(type==='note')s.draft.note=el.value
      else{
        check(el.validity.valid,'Use whole points between −99,999 and 99,999')
        s.draft[type][el.name]=+el.value
      }
    },null)
  }
  return {
    round:()=>begin(false),finish:()=>begin(true),
    end:()=>{if(confirm('End without another score?'))commit(s=>{s.current=null},'Games')},
    pick:k=>update(d=>{
      if(ranking(d.game)){
        if(d.order.flat().includes(k))d.order=d.order.map(g=>g.filter(x=>x!==k)).filter(g=>g.length)
        else d.order.push([k])
      }else{
        d.draw=d.none=false
        d.selected=d.game.mode==='win'?[k]:d.selected.includes(k)?d.selected.filter(x=>x!==k):[...d.selected,k]
      }
    }),
    tie:k=>update(d=>{d.order[k-1].push(...d.order.splice(+k,1)[0])}),
    flag:k=>update(d=>{d[k]=!d[k];d.selected=[]}),
    review:()=>{
      check(!document.querySelector('[data-score]:invalid'),'Check adjustments')
      $('#review').innerHTML=review(app.state)
      $('#review').scrollIntoView({block:'nearest'})
    },
    publish:k=>commit(s=>{
      const finish=s.draft?.finish
      const key=publish(s,k)
      if(finish)s.current=null
      show(s,'round',key)
    },app.state.draft?.finish?'Games':'History'),
    discard:()=>{if(confirm('Discard draft?'))commit(s=>{s.draft=null})},
    correct:k=>commit(s=>{draft(s,action(s,k));s.draft.finish=false},'Live'),
    undo:k=>{if(confirm('Reverse this entire change?'))commit(s=>{undo(s,k);show(s,'board')})},
    result:k=>commit(s=>show(s,'round',k))
  }
}
