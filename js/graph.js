import {timeline} from './history.js'
import {standings} from './scoring.js'
import {esc,rows,dot} from './ui.js'

// Every segment ends at a published group. Selection boundaries cost no x-axis space.
export function geometry(s){
  const {steps,bands,totals}=timeline(s)
  const series=s.players.filter(p=>Object.hasOwn(totals,p.id)).map(p=>({
    ...p,values:[0,...steps.map(step=>step.totals[p.id]??0)]
  }))
  const values=series.flatMap(p=>p.values)
  const min=Math.min(0,...values),max=Math.max(0,...values)
  const tick=Math.max(1,Math.ceil((max-min)/5))
  const low=Math.floor(min/tick)*tick, high=Math.max(low+tick,Math.ceil(max/tick)*tick)
  const dx=900/Math.max(steps.length,1)
  const x=i=>90+i*dx,y=v=>530-(v-low)*432/(high-low)
  return {bands,steps,series,tick,low,high,x,y,dx}
}
export function graph(s){
  const {bands,steps,series,tick,low,high,x,y,dx}=geometry(s)
  if(!steps.length)return '아직 공개된 점수가 없어요.'
  let grid=''
  for(let n=low;n<=high;n+=tick)grid+=`<text x="78" y="${y(n)+8}" text-anchor="end">${n}</text><path d="M90 ${y(n)}h900" stroke="#1A1A2E" opacity="${n===0?.7:.22}"/>`
  return `<div id="race" class="panel"><div><h3 id="moment"></h3>
    <svg viewBox="0 0 1010 598" role="img" aria-label="라운드별 누적 점수">
    <defs><clipPath id="progress"><rect x="80" width="925" height="560"/></clipPath></defs>
    ${rows(bands,({game,start,count})=>{
      const width=count*dx, title=game.ko||game.name,cap=Math.floor(width/24)
      return `<g class="band"><rect x="${x(start)}" y="12" width="${width}" height="542" fill="${esc(game.color)}" opacity=".17"/>
        <path stroke="${esc(game.color)}" stroke-width="7" d="M${x(start)} 12h${width}"/>
        <text x="${x(start)+width/2}" y="55" text-anchor="middle">${cap<2?'':esc(title.length>cap?title.slice(0,cap-1)+'…':title)}</text></g>`
    })}
    ${grid}
    ${rows(steps,(_,i)=>i%Math.ceil(steps.length/17)?'':`<text x="${x(i+1)}" y="584" text-anchor="middle">${i+1}</text>`)}
    <g clip-path="url(#progress)">${rows(series,p=>`<polyline fill="none" stroke="${esc(p.color)}" stroke-width="6" stroke-linejoin="round"
      points="${p.values.map((v,i)=>`${x(i)},${y(v)}`).join(' ')}"/>`)}</g>
    ${rows(series,p=>`<circle r="8" stroke="#1a1a2e" stroke-width="2" fill="${esc(p.color)}"/>`)}
    </svg></div><aside></aside></div>`
}
export function playback(s,animate){
  const root=document.querySelector('#race')
  if(!root)return
  const {series,steps,x,y}=geometry(s)
  const points=root.querySelectorAll('circle'),clip=root.querySelector('#progress rect')
  const total=steps.length
  let position=total,previous=-1,frame=0
  function draw(t){
    position=t
    const index=Math.floor(t),part=t-index
    clip.setAttribute('width',x(t)-78)
    series.forEach((p,i)=>{
      const a=p.values[index],b=p.values[index+1]??a
      points[i].setAttribute('cx',x(t))
      points[i].setAttribute('cy',y(a+(b-a)*part))
    })
    if(previous===index)return
    previous=index
    const shown=Math.min(total,Math.max(0,index))
    const current=steps[Math.min(total-1,shown)].v
    root.querySelector('#moment').textContent=shown===total?'최종 점수':`${current.game.ko||current.game.name} · ${current.number}라운드`
    const totals=Object.fromEntries(series.map(p=>[p.id,p.values[shown]]))
    root.querySelector('aside').innerHTML=rows(standings(s,totals),p=>`<div>${p.rank} ${dot(p.color)} <span>${esc(p.name)}</span> <b>${p.total}</b></div>`)
  }
  const allowed=window.requestAnimationFrame&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0}
  function command(type){
    stop()
    if(type==='pause')return
    if(type==='skip'||!allowed)return draw(total)
    if(type==='restart')draw(0)
    const base=position,start=performance.now()
    function advance(now){
      if(!root.isConnected)return
      draw(Math.min(total,base+Math.max(0,now-start)/1200))
      if(position<total)frame=requestAnimationFrame(advance)
    }
    frame=requestAnimationFrame(advance)
  }
  command(animate?'restart':'skip')
  return command
}
