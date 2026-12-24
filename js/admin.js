import {fresh,check,id,validate} from './state.js'
import {load,save,download,parse,BACKUP} from './storage.js'
import {$,btn,rows} from './ui.js'
import {writer,send,onMessage,show} from './sync.js'
import {screens} from './i18n.js'
import {library,setupLibrary} from './library.js'
import {setupPlay} from './play.js'
import {setupPoker} from './poker-ui.js'
import {setupSettlement} from './settlement.js'
import {setupResults} from './results.js'
import {isTeam} from './games.js'

let s, tab='Players', failed=null
const pages={...library,History:null,Poker:null,Results:()=>`<section class="card"><h2>Christmas recap</h2>
  <div class="line">${btn('Play progression','tv','graph',true)}${rows(['Pause','Resume','Restart','Skip'],v=>btn(v,'graph',v.toLowerCase()))}</div>
  ${app.finale?.(s)||''}</section>`,Backup:backup}
const app={get state(){return s},commit,render,go}
let seen=0,display
onMessage(m=>{if(m.type==='ready')seen=Date.now()})
function controls(){
  $('#controls').innerHTML=`<strong id="tvstatus">TV</strong>${btn('Open TV','open')}
    <label><select id="screen" aria-label="TV screen">${rows(Object.entries(screens),([k,v])=>`<option value="${k}" ${s.tv.screen===k?'selected':''}>${v}</option>`)}</select></label>
    ${btn('Show on TV','showTV','',true)}${btn('Waiting','tv','wait')}${btn('Leaderboard','tv','board')}`
}
setInterval(()=>{
  if($('#tvstatus'))$('#tvstatus').textContent=`TV ${Date.now()-seen<6500?'connected':'unconfirmed'} · ${screens[s.tv.screen]||'Live'}`
},1000)
function warn(e){$('#error').textContent=e.message||e}
function backup(){
  return `<section class="card"><h2>Party backup & recovery</h2>
    <p>${s?.players.length??0} players · ${s?.history.length??0} history entries · revision ${s?.rev??0}</p>
    <div class="line">${s?btn('Export JSON','export','','yes'):''}${btn('Restore previous save','recover')}</div>
    <label>Import a party or original scoreboard JSON<input id="import" type="file" accept=".json"></label>
    <p>Use the same launcher and browser profile. Export to disk before breaks and after settlement.</p>
    ${btn('Start empty party','reset')}</section>`
}
function render(){
  $('#nav').innerHTML=s?rows(Object.keys(pages),k=>btn(k,'go',k,k===tab)):''
  $('#page').innerHTML=pages[tab](app)
}
function go(k){
  if(tab!==k)window.scrollTo(0,0)
  tab=k;render()
}
function store(next,recovery=false){
  validate(next)
  const previous=s?.tv.token
  try{s=save(next,localStorage,recovery)}
  catch(e){
    failed=next
    $('#status').innerHTML=`NOT SAVED · ${btn('Download unsaved copy','rescue')} ${btn('Retry save','retry')}`
    throw Error('Save failed. Changes are not live. Export the unsaved copy or retry. '+e.message)
  }
  failed=null
  $('#error').textContent=''
  $('#status').textContent=`Saved locally · revision ${s.rev}`
  if(previous!==s.tv.token)controls()
  send({type:'state',token:s.tv.token})
}
function commit(change,where=tab){
  check(!failed,'Retry the unsaved change first.')
  const next=structuredClone(s)
  change(next)
  store(next)
  if(where) go(where)
}
function restore(next){
  check(!failed,'Resolve the unsaved change before restoring a party.')
  if(confirm(`Replace this party with ${next.players.length} players, ${next.history.length} history entries and ${next.poker?.buys?.length||0} poker records?`)){
    next.rev=s?.rev??0
    next.tv.token=id()
    store(next,!s)
    go('Backup')
  }
}
const actions={
  ...setupLibrary(app),
  ...setupPlay(app,pages),
  ...setupPoker(app,pages),
  ...setupSettlement(app),
  ...setupResults(app),
  graph:k=>send({type:'graph',command:k,token:s.tv.token}),
  open:()=>{
    if(display&&!display.closed)return display.focus()
    display=window.open('display.html','christmas-tv','popup=yes,width=1280,height=720')
    check(display,'Allow popups or open display.html in another window.')
  },
  tv:k=>commit(n=>{
    if(['game','teams','rules','points'].includes(k))check(n.current,'Select a game first.')
    if(k==='teams')check(isTeam(n.current.game),'Select a team game first.')
    if(k==='poker')check(n.poker,'Save poker setup first.')
    if(k==='settlement')check(n.poker?.confirmed,'Confirm the balanced settlement first.')
    const prize=n.prizes.filter(p=>p.revealed).at(-1)
    if(k==='prize')check(prize,'Reveal a prize from Results first.')
    show(n,k,k==='prize'?prize.id:'')
    if(['game','teams','rules','points'].includes(k))n.tv.current=n.current
  },null),
  showTV:()=>actions.tv($('#screen').value),
  go,export:()=>download(s),rescue:()=>download(failed),retry:()=>{store(failed,!s);go('Backup')},
  reset:()=>restore(fresh()),recover:()=>restore(parse(localStorage.getItem(BACKUP)))
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(!b)return
  try{actions[b.dataset.act](b.dataset.key,b)}catch(err){warn(err)}
})
document.addEventListener('input',e=>{
  try{app.inputScore(e.target);app.pokerInput();app.count(e.target)}catch(err){warn(err)}
})
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.isComposing||e.target.type!=='number')return
  const list=[...document.querySelectorAll('#page input[type=number]')]
  const next=list[list.indexOf(e.target)+1]
  if(next){next.focus();next.select()}
})
document.addEventListener('change',async e=>{
  try{app.changeRoster(e.target)}catch(err){warn(err)}
  if(e.target.id!=='import')return
  try{restore(parse(await e.target.files[0].text()))}catch(err){warn(err)}
  e.target.value=''
})
function start(){
  try{
    const value=load()
    if(!value.rev)store(value)
    else{s=value;$('#status').textContent='Restored · revision '+s.rev}
  }catch(e){warn('Recovery required: '+e.message);if(!failed)$('#status').textContent='No data overwritten.'}
  if(s){controls();if(s.draft||s.current)tab='Live'}
  else tab='Backup'
  render()
}
writer(start)
