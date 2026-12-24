import {check,fresh,migrate,validate} from './state.js'
export const KEY='xmas-party-v2', BACKUP=KEY+'-backup', OLD='xmas-scoreboard-v1'
export function parse(text){
  const value=JSON.parse(text)
  return validate(value && !('version' in value) && 'rounds' in value ? migrate(value) : value)
}
export function load(db=localStorage){
  const text=db.getItem(KEY)
  if(text!==null)return parse(text)
  check(db.getItem(BACKUP)===null,'Missing primary save. Review backup.')
  const old=db.getItem(OLD)
  return old===null?fresh():parse(old)
}
// The primary record is the commit point. Never broadcast before it succeeds.
export function save(s,db=localStorage,recover=false){
  validate(s)
  const prev=db.getItem(KEY)
  if(prev!==null){
    if(recover)db.setItem(KEY+'-damaged',prev)
    else {parse(prev);db.setItem(BACKUP,prev)}
  }
  const text=JSON.stringify({...s,rev:s.rev+1,savedAt:Date.now()})
  db.setItem(KEY,text)
  check(db.getItem(KEY)===text,'Save verification failed')
  return JSON.parse(text)
}
export function download(s){
  const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url
  link.download=`Christmas-${new Date().toISOString().replaceAll(':','-')}.json`
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
