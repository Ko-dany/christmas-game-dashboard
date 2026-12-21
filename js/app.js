(function(){
var KEY='xmas-scoreboard-v1';
var COLORS=['#D7263D','#2FA84F','#FFC83D','#3A7BFF','#8E44AD','#F28C28','#1FA99A','#F277B0','#6B7280','#7CB342','#00ACC1','#A1887F'];
var MAXP=16,MAXR=12;
var state=null,lastTot={};
var $=function(i){return document.getElementById(i)};

function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function icon(id,vw,vh,w,h,cls){
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  s.setAttribute('viewBox','0 0 '+vw+' '+vh);s.setAttribute('width',w);s.setAttribute('height',h);s.setAttribute('aria-hidden','true');
  if(cls)s.setAttribute('class',cls);
  var u=document.createElementNS('http://www.w3.org/2000/svg','use');
  u.setAttribute('href','#'+id);u.setAttribute('width',vw);u.setAttribute('height',vh);s.appendChild(u);return s;
}
function defaultState(){
  var ps=[];for(var i=0;i<8;i++)ps.push({id:i+1,name:'Player '+(i+1),color:COLORS[i],scores:[null,null,null,null,null]});
  return {rounds:5,next:9,players:ps};
}
function sanitize(d){
  try{
    if(!d||!Array.isArray(d.players)||!d.players.length)return null;
    var r=Math.max(1,Math.min(MAXR,d.rounds|0||5)),next=1;
    var ps=d.players.slice(0,MAXP).map(function(p,i){
      var sc=[];for(var k=0;k<r;k++){var v=p.scores&&p.scores[k];sc.push(typeof v==='number'&&isFinite(v)?v:null)}
      var id=p.id|0||i+1;if(id>=next)next=id+1;
      var name=String(p.name||'');
      var legacyDefault=/^플레이어\s*(\d+)$/.exec(name);
      if(legacyDefault)name='Player '+legacyDefault[1];
      return {id:id,name:name.slice(0,12),color:p.color||COLORS[i%COLORS.length],scores:sc};
    });
    return {rounds:r,next:Math.max(next,d.next|0),players:ps};
  }catch(e){return null}
}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
}
function total(p){return p.scores.reduce(function(a,v){return a+(v==null?0:v)},0)}
function flash(msg){var s=$('status');s.textContent=msg;clearTimeout(flash.t);flash.t=setTimeout(function(){s.textContent='Scores are saved automatically as you enter them'},2200)}
function arm(btn,fn){
  btn.addEventListener('click',function(){
    if(btn.classList.contains('armed')){clearTimeout(btn._t);btn.classList.remove('armed');fn();return}
    btn.classList.add('armed');if(!btn.querySelector('.lbl'))flash('Click again to confirm');btn._t=setTimeout(function(){btn.classList.remove('armed')},3000);
  });
  btn.addEventListener('blur',function(){clearTimeout(btn._t);btn.classList.remove('armed')});
}

var crowns={},whoNames={};
function renderAll(){
  crowns={};whoNames={};
  var pl=$('plist');pl.textContent='';
  state.players.forEach(function(p,idx){
    var li=el('li');
    var d=el('span','d');d.style.background=p.color;
    var nm=el('input','nm');nm.type='text';nm.value=p.name;nm.maxLength=12;nm.setAttribute('aria-label','Player name');nm.dataset.pid=p.id;
    nm.addEventListener('input',function(){p.name=nm.value;(whoNames[p.id]||[]).forEach(function(n){n.textContent=p.name||'(Unnamed)'});persist();renderTotals()});
    nm.addEventListener('keydown',function(e){if(e.key==='Enter')nm.blur()});
    var cr=icon('crown',9,4,27,12,'crown');cr.style.display='none';crowns[p.id]=cr;
    var del=el('button','ib');del.type='button';del.setAttribute('aria-label','Delete '+(p.name||'player'));
    var ic=icon('trash',7,8,21,24,'ico');ic.setAttribute('class','ico');del.appendChild(ic);del.appendChild(el('span','lbl','Delete?'));
    arm(del,function(){
      if(state.players.length<=1){flash('At least one player is required');return}
      state.players.splice(idx,1);persist();renderAll();
    });
    li.appendChild(d);li.appendChild(nm);li.appendChild(cr);li.appendChild(del);pl.appendChild(li);
  });

  var thead=document.querySelector('#tbl thead'),tbody=document.querySelector('#tbl tbody');
  thead.textContent='';tbody.textContent='';
  var hr=el('tr');var h0=el('th','who','Player');h0.scope='col';h0.style.width='24%';hr.appendChild(h0);
  for(var r=0;r<state.rounds;r++){var th=el('th',null,'R'+(r+1));th.scope='col';hr.appendChild(th)}
  var hl=el('th');hl.scope='col';hl.style.width='3.5rem';hl.appendChild(document.createElement('br'));hr.appendChild(hl);
  thead.appendChild(hr);

  state.players.forEach(function(p,pi){
    var tr=el('tr');
    var th=el('th','who');th.scope='row';
    var sp=el('span','in');var dd=el('span','d');dd.style.background=p.color;var nb=el('b',null,p.name||'(Unnamed)');
    whoNames[p.id]=[nb];sp.appendChild(dd);sp.appendChild(nb);th.appendChild(sp);tr.appendChild(th);
    for(var r=0;r<state.rounds;r++){
      (function(r){
        var td=el('td');var inp=el('input');inp.type='number';inp.inputMode='numeric';inp.step='1';inp.min='-9999';inp.max='9999';
        inp.placeholder='-';inp.setAttribute('aria-label',(p.name||'Player')+' R'+(r+1));
        inp.dataset.pi=pi;inp.dataset.r=r;
        var v=p.scores[r];inp.value=v==null?'':v;
        inp.addEventListener('input',function(){
          var s=inp.value.trim(),n=Number(s);
          if(s===''||!isFinite(n)){p.scores[r]=null}else{p.scores[r]=Math.max(-9999,Math.min(9999,Math.round(n)))}
          persist();renderTotals();
        });
        inp.addEventListener('keydown',function(e){
          if(e.key!=='Enter')return;e.preventDefault();
          var np=pi+1,nr=r;
          if(np>=state.players.length){np=0;nr=r+1}
          var next=nr<state.rounds&&document.querySelector('#tbl input[data-pi="'+np+'"][data-r="'+nr+'"]');
          if(next){next.focus();next.select()}else{inp.blur()}
        });
        inp.addEventListener('focus',function(){inp.select()});
        td.appendChild(inp);tr.appendChild(td);
      })(r);
    }
    var tc=el('td');var rb=el('button','ib');rb.type='button';rb.title='Clear this player’s scores';rb.setAttribute('aria-label','Clear '+(p.name||'player')+' scores');
    var ico=el('span','ico','↺');rb.appendChild(ico);rb.appendChild(el('span','lbl','Clear?'));
    arm(rb,function(){p.scores=p.scores.map(function(){return null});persist();renderAll()});
    tc.appendChild(rb);tr.appendChild(tc);tbody.appendChild(tr);
  });
  renderTotals();
}

function renderTotals(){
  var cards=$('cards');cards.textContent='';
  var arr=state.players.map(function(p,i){return {p:p,i:i,t:total(p)}});
  arr.sort(function(a,b){return b.t-a.t||a.i-b.i});
  arr.forEach(function(x){x.rank=1+arr.filter(function(y){return y.t>x.t}).length});
  Object.keys(crowns).forEach(function(id){crowns[id].style.display='none'});
  arr.forEach(function(x){
    var lead=x.rank===1&&x.t>0;
    if(lead&&crowns[x.p.id])crowns[x.p.id].style.display='';
    var c=el('div','c'+(x.rank<=3&&x.t>0?' r'+x.rank:''));
    if(lead)c.appendChild(icon('crown',9,4,36,16,'cr'));else c.appendChild(el('span','sp'));
    c.appendChild(el('span','rk',String(x.rank)));
    c.appendChild(el('b',null,x.p.name||'(Unnamed)'));
    var n=el('span','n',String(x.t));
    if(lastTot[x.p.id]!==undefined&&lastTot[x.p.id]!==x.t)n.classList.add('bump');
    lastTot[x.p.id]=x.t;
    c.appendChild(n);cards.appendChild(c);
  });
}

function start(d){
  var s=sanitize(d);
  if(!s){try{s=sanitize(JSON.parse(localStorage.getItem(KEY)))}catch(e){}}
  state=s||defaultState();
  renderAll();
}

$('addp').addEventListener('click',function(){
  if(state.players.length>=MAXP){flash('The maximum is '+MAXP+' players');return}
  var used=state.players.map(function(p){return p.color});
  var col=COLORS.filter(function(c){return used.indexOf(c)<0})[0]||COLORS[state.players.length%COLORS.length];
  var id=state.next++;
  state.players.push({id:id,name:'Player '+(state.players.length+1),color:col,scores:Array(state.rounds).fill(null)});
  persist();renderAll();
  var inp=document.querySelector('.nm[data-pid="'+id+'"]');if(inp){inp.focus();inp.select()}
});
$('addr').addEventListener('click',function(){
  if(state.rounds>=MAXR){flash('The maximum is '+MAXR+' rounds');return}
  state.rounds++;state.players.forEach(function(p){p.scores.push(null)});persist();renderAll();
});
arm($('delr'),function(){
  if(state.rounds<=1){flash('At least one round is required');return}
  state.rounds--;state.players.forEach(function(p){p.scores.pop()});persist();renderAll();
});
arm($('reset'),function(){
  state.players.forEach(function(p){p.scores=p.scores.map(function(){return null})});lastTot={};persist();renderAll();flash('All scores cleared');
});
$('save').addEventListener('click',function(){persist();flash('Saved ✓')});

start(null);
})();
