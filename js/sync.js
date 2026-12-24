import {id} from './state.js'
import {KEY} from './storage.js'
const channel=window.BroadcastChannel?new BroadcastChannel(KEY):null
export const send=data=>channel?.postMessage(data)
export function onMessage(fn){channel?.addEventListener('message',e=>fn(e.data))}
export function show(s,screen,key=''){
  const current=s.tv?.current
  s.tv={screen,key,token:id(),...(current?{current}:{})}
}
export function watch(fn){
  window.addEventListener('storage',e=>{if(e.key===KEY)fn()})
  window.addEventListener('pageshow',()=>fn())
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)fn()})
  onMessage(m=>{if(m.type==='state')fn(m)})
}
export function writer(start){
  const block=()=>document.querySelector('#status').textContent='Read only · Close the other admin and refresh here in Edge or Chrome.'
  if(!navigator.locks)return block()
  navigator.locks.request(KEY,{ifAvailable:true},lock=>{
    if(!lock)return block()
    start()
    return new Promise(resolve=>window.addEventListener('pagehide',()=>resolve(),{once:true}))
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
