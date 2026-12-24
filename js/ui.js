export const $=selector=>document.querySelector(selector)
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const icon=name=>`<svg class="pixel" aria-hidden="true"><use href="assets/sprites.svg#${name}" width="100%" height="100%"/></svg>`
export const btn=(text,action,key='',primary=false)=>`<button type="button" class="btn-${primary?'p':'o'}" data-act="${action}" data-key="${esc(key)}">${esc(text)}</button>`
export const field=(label,key,value='',type='text',attrs='')=>`<label>${esc(label)}<input type="${type}" name="${esc(key)}" value="${esc(value)}" ${attrs}></label>`
export const rows=(list,render)=>list.map(render).join('')
export const signed=n=>n>0?'+'+n:String(n)
export const name=(s,k)=>esc(s.players.find(p=>p.id===k)?.name)
export const dot=c=>`<span class="d" style="background:${esc(c)}"></span>`
export const table=(labels,body)=>`<div class="tw"><table class="t"><thead><tr>${rows(labels,l=>`<th>${esc(l)}</th>`)}</tr></thead><tbody>${body}</tbody></table></div>`
