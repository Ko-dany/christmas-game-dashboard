import {check,colors,id,validGame} from './state.js'
import {modes,isTeam,explanation,recommend,suggestions} from './games.js'
import {$,btn,field,rows,esc,dot,name,icon} from './ui.js'

const options=(pairs,value)=>rows(pairs,([k,v])=>`<option value="${esc(k)}" ${k==value?'selected':''}>${esc(v)}</option>`)
const find=(s,k)=>s.games.find(g=>g.id===k)
const teams=['빨강 팀','파랑 팀','초록 팀','노랑 팀']
const team=i=>({name:teams[i]||`팀 ${i+1}`,color:colors[[0,3,1,2][i]??i]})
const used=(s,k)=>s.poker?.people.includes(k)||s.prizes.some(p=>p.winners.includes(k))||
  s.history.some(h=>h.versions?.some(v=>v.players.includes(k)||v.out.includes(k)))
function exposure(s,g){
  const rounds=s.history.filter(h=>h.type==='round'&&!h.versions.at(-1).void&&h.versions[0].game.id===g.id)
  const spent=rounds.reduce((sum,h)=>sum+Math.max(0,...h.versions.at(-1).game.values),0)
  const next=spent+Math.max(0,...g.values)
  return `<span class="${next>g.target?'bad':''}">${rounds.length} played · possible so far ${spent} · after next ${next}/${g.target}${next>g.target?' (over target)':''}</span>`
}
function players({state:s}){
  const free=colors.find(c=>!s.players.some(p=>p.color.toUpperCase()===c))||colors[0]
  const player=p=>`<div class="line card-row">${field('Name','player',p.name,'text','maxlength=20')}
    ${field('Colour','color',p.color,'color')}${btn(p.id?'Update':'Add player','player',p.id,true)}
    ${p.id?btn(p.archived?'Reactivate':'Archive','archive',p.id):''}
    ${p.id&&!used(s,p.id)?btn('Remove','removePlayer',p.id):''}</div>`
  return `<section class="card"><h2>${icon('star')} Players · ${s.players.length}/16</h2>
    ${s.players.length<16?player({name:'',color:free,id:''}):''}
    <small>Enter to save. Archiving preserves results. Reselect the game after changing your roster.</small>
    ${rows(s.players,player)}</section>${btn('Choose game','go','Games')}`
}
function games({state:s}){
  return `<div class="line"><h2>Game library</h2>${btn('New game','edit')}</div><div class="grid">${rows(s.games,(g,i)=>{
    const max=Math.max(0,...g.values)
    return `<section class="card"><h2>${dot(g.color)} ${esc(g.name)} · ${esc(g.ko)}</h2>
      <b>${modes[g.mode]} · ${g.values.join(' / ')}</b>
      <span>${g.rounds} planned × ${max} = ${g.rounds*max} / ${g.target} target</span>
      ${exposure(s,g)}
      <div class="line">${g.archived?'Archived':btn('Start game','start',g.id,true)}${btn('Edit','edit',g.id)}${btn('Copy','copy',g.id)}
      ${btn(g.archived?'Restore':'Archive','hide',g.id)}${i?btn('↑','up',g.id):''}</div></section>`
  })}</div>`
}
const hints={win:'Win, loss, draw',achievement:'Success, failure',manual:'Estimated maximum only',full:'Points by rank',teams:'Points by team rank',top:'Rewarded placements'}
function editor(g){
  $('#page').innerHTML=`<section class="card" id="editor"><h2>Game settings</h2>
    <div class="line">${field('English name','name',g.name)}${field('Korean name','ko',g.ko)}${field('Colour','color',g.color,'color')}</div>
    ${rows([['en','Instructions'],['rules','한국어 게임 방법'],['notes','Private notes']],([k,l])=>`<label>${l}<textarea name="${k}">${esc(g[k])}</textarea></label>`)}
    <div class="line"><label>Scoring<select name="mode">${options(Object.entries(modes),g.mode)}</select></label>
    <label id="manualTeam">Manual teams<input type="checkbox" name="team" ${g.team?'checked':''}></label>
    ${field('Rounds','rounds',g.rounds,'number')}${field('Target','target',g.target,'number')}</div>
    <div class="line"><label><span id="hint"></span><input name="values" value="${g.values.join(', ')}"></label>
    ${btn('Use suggestion','suggest')}<span id="estimate"></span></div>
    <div class="line">${btn('Save game','saveGame',g.id,true)}${btn('Cancel','go','Games')}</div></section>`
  $('#editor').oninput=e=>estimate(e.target.name==='mode')
  estimate(false)
}
function estimate(apply){
  const mode=$('[name=mode]').value, rounds=+$('[name=rounds]').value
  const n=recommend({rounds,target:+$('[name=target]').value})
  const values=suggestions(mode,n)
  $('#manualTeam').hidden=mode!=='manual'
  $('#hint').textContent=hints[mode]
  if(apply)$('[name=values]').value=values.join(', ')
  $('#estimate').textContent=`Suggested: ${values.join(' / ')} · ${n*rounds} projected points`
}
function live(app){
  const s=app.state,c=s.current
  if(!c)return `<h2>Ready to play?</h2>${btn('Choose game','go','Games')}`
  const g=c.game,t=isTeam(g),list=Object.keys(c.assign)
  return `<section class="card"><h2>${dot(g.color)} ${esc(g.name)} · ${esc(g.ko)}</h2>
    <p>${esc(g.en)}</p><b>${modes[g.mode]} · ${g.values.join(' / ')}</b><p>${esc(explanation(g))}</p>
    ${exposure(s,g)}
    <small>${esc(g.notes)}</small>
    ${t?`<div class="line">${rows(c.teams,(v,i)=>`<label>Team ${i+1}<input data-team="${i}" value="${esc(v.name)}" maxlength="16"></label>${field('Colour','teamColor',v.color,'color',`data-tint="${i}"`)}`)}
    ${btn('+ Team','more')}${btn('− Team','less')}</div>`:''}
    <div class="line">${rows(list,k=>`<label>${name(s,k)}<select data-assign="${k}">${options([...(t?c.teams.map((v,i)=>[i,v.name]):[[0,'Playing']]),['out','Sit out']],c.assign[k])}</select></label>`)}</div>
    <div class="line">${btn('Game on TV','tv','game')}${t?btn('Teams on TV','tv','teams'):''}${btn('Rules on TV','tv','rules')}${btn('Points on TV','tv','points')}</div>
    ${app.roundControls?.()||''}</section>`
}
export const library={Players:players,Games:games,Live:live}
export function setupLibrary(app){
  const {commit}=app
  const guard=()=>check(!app.state.draft,'Finish or discard your private draft first.')
  document.addEventListener('keydown',e=>{
    if(!e.isComposing&&e.key==='Enter'&&e.target.name==='player')e.target.closest('.line').querySelector('button').click()
  })
  app.changeRoster=el=>{
    if(!el.matches('[data-assign],[data-team],[data-tint]'))return
    guard()
    commit(s=>{
      const c=s.current,d=el.dataset
      if(d.assign)c.assign[d.assign]=el.value
      if(d.team)c.teams[d.team].name=el.value.trim()||`팀 ${+d.team+1}`
      if(d.tint)c.teams[d.tint].color=el.value
      if(['game','teams','rules','points'].includes(s.tv.screen)){
        s.tv.current=c
        s.tv.token=id()
      }
    })
  }
  return {
    player:(k,b)=>{
      const line=b.closest('.line'),value=line.querySelector('[name=player]').value.trim()
      check(value,'Enter a player name.')
      commit(s=>{
        const p={name:value,color:line.querySelector('[name=color]').value}
        if(k)Object.assign(s.players.find(x=>x.id===k),p)
        else s.players.push({...p,id:id()})
        if(['players','teams','board'].includes(s.tv.screen))s.tv.token=id()
      })
      $('[name=player]')?.focus()
    },
    removePlayer:k=>{guard();if(confirm('Remove unused player and clear current lineup?'))commit(s=>{
      check(!used(s,k),'Archive this player to preserve history')
      s.players=s.players.filter(p=>p.id!==k)
      s.current=null
      if(s.lastTeams)delete s.lastTeams.assign[k]
      if(s.tv.current)delete s.tv.current.assign[k]
      if(['players','teams'].includes(s.tv.screen))s.tv.token=id()
    })},
    archive:k=>{guard();if(confirm('Change active roster? Current teams will be cleared.'))commit(s=>{
      const p=s.players.find(x=>x.id===k)
      p.archived=!p.archived;s.current=null
      if(s.tv.screen==='players')s.tv.token=id()
    })},
    edit:k=>editor(find(app.state,k)||{id:'',mode:'top',rounds:3,target:12,color:colors[3],values:[4,2,1]}),
    copy:k=>editor({...find(app.state,k),id:''}),
    suggest:()=>estimate(true),
    saveGame:k=>{
      const get=n=>$(`#editor [name=${n}]`).value.trim()
      const g=Object.fromEntries(['name','ko','color','mode','en','rules','notes'].map(n=>[n,get(n)]))
      check(g.name&&get('values')&&get('values').split(',').every(n=>n.trim()),'Enter a name and comma-separated values')
      Object.assign(g,{id:k||id(),team:$('[name=team]').checked,rounds:+get('rounds'),target:+get('target'),values:get('values').split(',').map(Number)})
      validGame(g)
      commit(s=>{
        if(k)Object.assign(find(s,k),g)
        else s.games.push(g)
        if(s.current?.game.id===k&&!s.draft){
          if(isTeam(s.current.game)!==isTeam(g))s.current=null
          else s.current.game=g
        }
      })
    },
    up:k=>commit(s=>{const i=s.games.indexOf(find(s,k));s.games.splice(i-1,0,...s.games.splice(i,1))}),
    hide:k=>commit(s=>{const g=find(s,k);g.archived=!g.archived}),
    start:k=>{
      guard()
      commit(s=>{
        const game=find(s,k),ps=s.players.filter(p=>!p.archived)
        check(ps.length,'Add active players first.')
        const reuse=isTeam(game)?s.lastTeams:null
        const c={game,teams:reuse?.teams||[team(0),team(1)],assign:{}}
        ps.forEach((p,i)=>c.assign[p.id]=reuse?.assign[p.id]??(isTeam(game)?i%2:0))
        s.current=c
        s.history.push({type:'select',gameId:k,id:id(),at:Date.now(),seq:s.history.length+1})
      },'Live')
    },
    more:()=>commit(s=>{const t=s.current.teams;check(t.length<16);t.push(team(t.length))}),
    less:()=>commit(s=>{
      const c=s.current
      check(c.teams.length>2,'Keep at least two teams')
      c.teams.pop()
      for(const k in c.assign)if(+c.assign[k]>=c.teams.length)c.assign[k]='out'
    })
  }
}
