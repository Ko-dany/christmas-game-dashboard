import {KEY,parse} from './storage.js'
import {watch,send,onMessage} from './sync.js'
import {graph,playback} from './graph.js'
import {ko} from './i18n.js'
import {explanation,participation} from './games.js'
import {board,roundResult} from './play.js'
import {action,timeline} from './history.js'
import {pokerTV} from './poker-tv.js'
import {settle} from './poker.js'
import {settlementTV} from './settlement.js'
import {finale} from './results.js'
import {$,icon,esc,rows,name,dot} from './ui.js'

const stage=$('#stage')
let token,control
onMessage(m=>{if(m.type==='graph'&&m.token===token)control?.(m.command)})
document.addEventListener('visibilitychange',()=>{if(document.hidden)control?.('skip')})
function screen(s){
  const {screen:page,key}=s.tv
  const c=s.tv.current,g=c?.game
  if(['prize','final','winner','podium'].includes(page))return finale(s)
  if(page==='graph')return `<h2>${ko.graph}</h2>${graph(s)}`
  if(page==='settlement')return settlementTV(s,s.settlement)
  if(['poker','hands','holdem'].includes(page))return pokerTV(page,s.config)
  if(page==='board')return `<h2>${ko.board}</h2>${board(s,timeline(s).totals)}`
  if(page==='round'){
    const h=action(s,key||timeline(s).steps.at(-1)?.id)
    return h&&!h.versions.at(-1).void?roundResult(s,h):ko.wait
  }
  if(page==='players')return `<h2>${ko.players}</h2><div class="tilegrid">${rows(s.players.filter(p=>!p.archived),p=>`<div class="panel">${dot(p.color)} ${esc(p.name)}</div>`)}</div>`
  if(g){
    const title=`<h2>${esc(g.ko||g.name)}</h2>`
    if(page==='game')return `${icon('star')}다음 게임은…${title}`
    if(page==='rules'||page==='points')return `${title}<div class="panel">${page==='rules'?ko.rules:ko.scores}<hr>${esc(page==='rules'?g.rules||g.en||'진행자의 설명을 들어 주세요!':explanation(g))}</div>`
    if(page==='teams')return `<h2>${ko.teams}</h2><div class="tilegrid">${rows(participation(c).teams,t=>`<div class="panel">${dot(t.color)} ${esc(t.name)}<hr>${t.members.map(k=>name(s,k)).join(' · ')}</div>`)}</div>`
  }
  if(page==='wait')return `${icon('snowman')}<h2>${ko.wait}</h2>${ko.break}`
  return `${icon('snowman')}<h1>CHRISTMAS</h1><h2>${ko.welcome}</h2>${ko.tag}`
}
function refresh(){
  try{
    const text=localStorage.getItem(KEY)
    if(!text)return
    const state=parse(text)
    if(token===state.tv.token)return
    const {tv,players,history}=state
    const view={tv,players,history,config:state.poker?.config}
    view.prize=state.prizes.find(p=>p.revealed&&p.id===tv.key)
    if(state.poker?.confirmed)view.settlement=settle(state.poker)
    const live=Boolean(token&&!document.hidden)
    stage.classList.toggle('reveal',live&&['prize','round','winner','podium'].includes(tv.screen))
    stage.innerHTML=screen(view)
    stage.dataset.screen=tv.screen
    control=tv.screen==='graph'?playback(view,live):null
    token=tv.token
  }catch{stage.textContent=ko.wait;token=null;delete stage.dataset.screen}
}
watch(refresh)
refresh()
const ready=()=>send({type:'ready',token})
ready()
setInterval(ready,2000)
