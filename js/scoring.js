import {check,id,integer} from './state.js'
import {isTeam,ranking,participation} from './games.js'

export const subjects=d=>isTeam(d.game)?d.teams.map((_,i)=>String(i)):d.players
export function draft(s,source){
  check(!s.draft,'Finish the open draft first')
  if(source){
    const {void:removed,changes,...old}=source.versions.at(-1)
    s.draft={...structuredClone(old),id:id(),source:source.id}
    return
  }
  const {game}=s.current
  const group=participation(s.current)
  check(group.players.length,'Choose participants')
  check(group.teams.every(t=>t.members.length),'Each team needs a player')
  const number=1+Math.max(0,...s.history.filter(h=>h.versions?.[0].game.id===game.id).map(h=>h.versions[0].number))
  s.draft={id:id(),game:structuredClone(game),number,...group,order:[],selected:[],bonus:{},adjust:{},note:''}
}
export function ranks(order){
  let rank=1
  const map={}
  for(const group of order){
    check(group.length,'Empty placement')
    for(const k of group)map[k]=rank
    rank+=group.length
  }
  return map
}
export function calculate(d,preview=false){
  const {mode,values}=d.game, keys=subjects(d), flat=d.order.flat(), places=ranks(d.order)
  for(const list of [flat,d.selected])check(new Set(list).size===list.length&&list.every(k=>keys.includes(k)),'Invalid result')
  if(!preview){
    if(ranking(d.game))check(flat.length>=(mode==='top'?Math.min(values.length,keys.length):keys.length),'Complete the placements')
    if(mode==='win')check(d.draw||d.selected.length===1,'Choose a winning team or draw')
    if(mode==='achievement')check(d.selected.length||d.none,'Select players or confirm nobody succeeded')
    if(mode==='manual')check(d.zero||Object.values({...d.adjust,...d.bonus}).some(Number),'Enter adjustments or confirm zero')
  }
  const changes={}
  for(const k of keys){
    let n=0
    if(ranking(d.game))n=values[places[k]-1]??0
    if(mode==='achievement'||mode==='win')n=values[d.draw?2:d.selected.includes(k)?0:1]
    const team=isTeam(d.game)?d.teams[+k]:null
    if(team)n+=d.bonus[k]??0
    for(const p of team?team.members:[k]){
      check(!Object.hasOwn(changes,p)&&d.players.includes(p),'Duplicate or missing team member')
      changes[p]=n+(d.adjust[p]??0)
      check(integer(changes[p],-999999,999999),'Use whole points')
    }
  }
  check(Object.keys(changes).length===d.players.length,'Missing participant')
  return changes
}
export function standings(s,totals){
  const list=s.players.filter(p=>Object.hasOwn(totals,p.id)).map(p=>({...p,total:totals[p.id]}))
  list.sort((a,b)=>b.total-a.total)
  list.forEach((x,i)=>x.rank=i&&x.total===list[i-1].total?list[i-1].rank:i+1)
  return list
}
