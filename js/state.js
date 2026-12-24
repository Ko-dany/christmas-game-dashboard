import {starters,modes,isTeam} from './games.js'
import {validatePoker} from './poker.js'
import {calculate} from './scoring.js'
import {screens} from './i18n.js'
export const colors=['#D7263D','#2FA84F','#FFC83D','#3A7BFF','#8E44AD','#F28C28','#1FA99A','#F277B0','#6B7280','#7CB342','#00ACC1','#A1887F','#163978','#A31665','#007349','#755105']
export const id=()=>crypto.randomUUID()
export const check=(ok,msg='Invalid party data')=>{if(!ok) throw Error(msg)}
export const integer=(n,min=0,max=999999)=>Number.isSafeInteger(n)&&n>=min&&n<=max
export const color=c=>/^#[0-9a-f]{6}$/i.test(c)
export function fresh(){
  return {version:2,id:id(),rev:0,players:[],games:starters(),current:null,draft:null,history:[],
    prizes:[],poker:null,tv:{screen:'welcome',token:id()}}
}
export function migrate(old){
  check(Array.isArray(old.players)&&old.players.length&&integer(old.rounds,1,12),'Invalid original scoreboard')
  const s=fresh()
  s.players=old.players.map((p,i)=>({id:'legacy-'+p.id,name:p.name||`Player ${i+1}`,color:p.color||colors[i]}))
  const game={id:id(),name:'Imported scoreboard',ko:'기존 게임',color:colors[0],mode:'manual',team:false,
    en:'',rules:'',notes:'',rounds:old.rounds,target:12,values:[0]}
  s.games.push(game)
  for(let r=0;r<old.rounds;r++){
    const changes={}
    old.players.forEach((p,i)=>{
      check(Array.isArray(p.scores)&&p.scores.length===old.rounds)
      const n=p.scores[r]
      if(n!==null){check(integer(n,-9999,9999));changes[s.players[i].id]=n}
    })
    if(!Object.keys(changes).length)continue
    const players=Object.keys(changes)
    s.history.push({type:'round',id:id(),seq:s.history.length+1,at:null,imported:true,
      versions:[{game,players,out:s.players.map(p=>p.id).filter(k=>!players.includes(k)),teams:[],
        number:r+1,order:[],selected:[],adjust:{...changes},changes:{...changes},bonus:{},zero:true,at:null,note:'Imported'}]})
  }
  return s
}
export function validGame(g){
  check(Object.hasOwn(modes,g.mode)&&integer(g.rounds,1,999)&&integer(g.target,1,9999),'Check game settings')
  check(typeof g.ko==='string'&&typeof g.rules==='string'&&color(g.color))
  check(Array.isArray(g.values)&&g.values.length>0&&g.values.length<=16&&g.values.every(n=>integer(n,-9999,9999)),'Use integer point values')
  if(g.mode==='win')check(g.values.length===3,'Enter win, loss, draw')
  if(g.mode==='achievement')check(g.values.length===2,'Enter success, failure')
}
export function validate(s){
  check(s?.version===2&&integer(s.rev,0,Number.MAX_SAFE_INTEGER)&&s.tv&&Object.hasOwn(screens,s.tv.screen)&&typeof s.tv.token==='string')
  const ids=new Set()
  for(const list of [s.players,s.games,s.history,s.prizes]){
    check(Array.isArray(list))
    for(const item of list){
      check(typeof item.id==='string'&&/^[a-zA-Z0-9-]+$/.test(item.id)&&!ids.has(item.id)&&!(item.id in {}),'Bad or duplicate ID')
      ids.add(item.id)
    }
  }
  check(s.players.length<=16)
  for(const p of [...s.players,...s.games])check(typeof p.name==='string'&&p.name.trim()&&color(p.color))
  const player=k=>s.players.some(p=>p.id===k)
  const game=k=>s.games.some(g=>g.id===k)
  s.games.forEach(validGame)
  validatePoker(s)
  for(const p of s.prizes)check(Array.isArray(p.winners)&&p.winners.every(player)&&typeof p.revealed==='boolean')
  const validTeams=teams=>check(Array.isArray(teams)&&teams.length<=16&&teams.every(t=>typeof t.name==='string'&&color(t.color)))
  for(const c of [s.current,s.tv.current,s.lastTeams]){
    if(!c)continue
    if(c.game){validGame(c.game);check(game(c.game.id))}
    validTeams(c.teams)
    check(c.teams.length>=2&&c.assign&&Object.entries(c.assign).every(([k,v])=>player(k)&&(v==='out'||String(v)===String(Number(v))&&integer(Number(v),0,c.teams.length-1))))
  }
  const validResult=(v,preview)=>{
    validGame(v.game)
    check(game(v.game.id)&&integer(v.number,1)&&v.players.length&&v.players.every(player)&&v.out.every(player))
    check(new Set([...v.players,...v.out]).size===v.players.length+v.out.length)
    validTeams(v.teams)
    check(isTeam(v.game)?v.teams.length>=2&&v.teams.every(t=>Array.isArray(t.members)&&t.members.every(k=>v.players.includes(k))):v.teams.length===0)
    for(const data of [v.adjust,v.bonus])check(Object.values(data).every(n=>integer(n,-99999,99999)),'Adjustment outside ±99,999')
    const changes=calculate(v,preview)
    if(!preview)check(Object.keys(v.changes).length===v.players.length&&v.players.every(k=>v.changes[k]===changes[k]),'Scores disagree with the recorded result')
  }
  s.history.forEach((h,i)=>{
    check(h.seq===i+1,'Broken history sequence')
    if(h.type==='select')return check(game(h.gameId))
    check(h.type==='round'&&h.versions.length)
    for(const v of h.versions)validResult(v,false)
  })
  if(s.draft){
    check(typeof s.draft.id==='string'&&/^[\w-]+$/.test(s.draft.id)&&!ids.has(s.draft.id))
    check(s.draft.source?s.history.some(h=>h.type==='round'&&h.id===s.draft.source):s.current)
    validResult(s.draft,true)
  }
  return s
}
