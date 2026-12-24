import {check,id} from './state.js'
import {calculate} from './scoring.js'
export const action=(s,key)=>s.history.find(h=>h.id===key&&h.type==='round')
export function publish(s,key){
  const d=s.draft
  check(d&&d.id===key&&!s.history.some(h=>h.versions?.some(v=>v.id===key)),'Draft already published or changed')
  const v={...d,changes:calculate(d),at:Date.now()}
  let h=action(s,d.source)
  if(d.source)check(h,'Missing original round')
  else {
    h={id:key,type:'round',seq:s.history.length+1,at:v.at,versions:[]}
    s.history.push(h)
    if(d.teams.length&&s.current)s.lastTeams={assign:{...s.current.assign},teams:structuredClone(s.current.teams)}
  }
  h.versions.push(v)
  s.draft=null
  return h.id
}
export function undo(s,key){
  const h=action(s,key)
  check(h&&!s.draft,'Finish draft first')
  const prev=h.versions.at(-2)??{...h.versions[0],void:true}
  h.versions.push({...structuredClone(prev),at:Date.now(),id:id(),note:'Undo'})
}
export function timeline(s,except){
  const totals={},steps=[],bands=[]
  let boundary=true
  for(const h of s.history){
    if(h.type==='select'){boundary=true;continue}
    const v=h.versions.at(-1)
    if(v.void||h.id===except)continue
    const g=v.game
    if(boundary||bands.at(-1)?.game.id!==g.id)bands.push({game:g,start:steps.length,count:0})
    boundary=false
    bands.at(-1).count++
    for(const [k,n] of Object.entries(v.changes))totals[k]=(totals[k]??0)+n
    steps.push({id:h.id,v,totals:{...totals}})
  }
  return {steps,bands,totals}
}
