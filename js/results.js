import {check,id} from './state.js'
import {show} from './sync.js'
import {standings} from './scoring.js'
import {timeline} from './history.js'
import {board} from './play.js'
import {$,btn,field,name,rows,esc,icon} from './ui.js'
import {ko} from './i18n.js'

export function setupResults(app){
  app.finale=s=>`<div class="line">${btn('Final standings','tv','final')}${btn('Podium','tv','podium')}${btn('Announce winner','tv','winner')}</div>
    ${board(s,timeline(s).totals)}
    <h2>Prizes · private until revealed</h2>
    <div class="line">${field('Prize','title')}${field('한국어','korean')}</div>
    <div class="line">${rows(s.players,p=>`<label>${esc(p.name)}<input name="recipient" type="checkbox" value="${p.id}"></label>`)}
      ${btn('Add prize','addPrize')}</div>
    ${rows(s.prizes,p=>`<div class="line">${icon(p.revealed?'giftg':'giftr')} ${esc(p.title)} · ${esc(p.ko)} → ${p.winners.map(k=>name(s,k)).join(', ')}
      ${btn(p.revealed?'Show again':'Reveal','prize',p.id,true)}${p.revealed?'':btn('Remove','removePrize',p.id)}</div>`)}`
  return {
    addPrize:()=>app.commit(s=>{
      const title=$('[name=title]').value.trim(),ko=$('[name=korean]').value.trim()
      const winners=[...document.querySelectorAll('[name=recipient]:checked')].map(el=>el.value)
      check((title||ko)&&winners.length,'Enter a prize and select at least one winner')
      s.prizes.push({id:id(),title,ko,winners,revealed:false})
    }),
    removePrize:k=>{if(confirm('Remove this prize?'))app.commit(s=>{s.prizes=s.prizes.filter(p=>p.id!==k)})},
    prize:k=>app.commit(s=>{
      s.prizes.find(p=>p.id===k).revealed=true
      show(s,'prize',k)
    })
  }
}
export function finale(s){
  const {screen,key}=s.tv
  if(screen==='prize'){
    const p=s.prize
    return p?.revealed&&key===p.id?`${icon('giftr')}<h2>${ko.prize}</h2><div class="panel"><h3>${esc(p.ko||p.title)}</h3>${p.winners.map(k=>name(s,k)).join(' · ')}</div>`:ko.wait
  }
  const totals=timeline(s).totals
  if(!Object.keys(totals).length)return '아직 공개된 점수가 없어요.'
  if(screen==='final')return `<h2>${ko.final}</h2>${board(s,totals)}`
  if(screen==='winner')return `${icon('crown')}<h2>${ko.podium}</h2><div class="panel champions">${standings(s,totals).filter(p=>p.rank===1).map(p=>esc(p.name)).join(' · ')}</div>축하해요!`
  return `${icon('trophy')}<h2>시상식</h2><div class="podium">${board(s,totals,3)}</div>`
}
