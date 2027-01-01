// Summit School. Plain script, written for Safari 15 on an iPad Air 2.
{
'use strict';
const SUBJECTS=[
 ['math','Math','#b3423a','M5 9h8M9 5v8M19 9h8M5 23l7 0M19 20h8M19 26h8'],
 ['science','Science','#1f6fb5','M12 4h8M14 4v9L6 26h20L18 13V4M10 20h12'],
 ['technology','Technology','#5b52b0','M9 9h14v14H9zM13 4v5M19 4v5M13 23v5M19 23v5M4 13h5M4 19h5M23 13h5M23 19h5'],
 ['biology','Biology','#2f7d3b','M16 28V14M16 18C8 18 6 12 6 7c7 0 10 4 10 11M16 14c0-7 4-9 10-9 0 6-3 10-10 10'],
 ['medicine','Medicine','#c02f55','M16 27C6 19 4 14 4 11a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 3-2 8-12 16zM8 15h5l2-4 3 8 2-4h4'],
 ['philosophy','Philosophy','#7a4a9c','M11 21a9 9 0 1 1 10 0v3H11zM12 28h8M16 16v5M13 13l3 3 3-3'],
 ['history','History','#96591f','M4 11L16 4l12 7zM7 14v10M13 14v10M19 14v10M25 14v10M4 28h24'],
 ['classics','Classics','#0f7c80','M4 20h24l-4 7H8zM16 20V4M16 5c6 2 9 7 9 12h-9M14 8c-4 2-6 5-6 9h6'],
 ['english','English','#a8481a','M5 27l2-7L22 5l5 5-15 15zM19 8l5 5M5 27h22'],
 ['latin','Latin','#5d6a1e','M8 5h18v18M8 5a3 3 0 0 0-3 3v2h5M8 5a3 3 0 0 1 2 3v16a3 3 0 0 0 3 3h13a3 3 0 0 0 3-3h-13M14 11h8M14 16h8']];
const S={};SUBJECTS.forEach(s=>S[s[0]]={name:s[1],c:s[2],icon:s[3]});
const TYPES=['Base camp','Pine forest','Wildflower meadow','Boulder field','High lake','Glacier','Ridge','Summit'];
const $=(q,r)=>(r||document).querySelector(q),app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pad=n=>(n<10?'0':'')+n;
const day=(d)=>{d=d||new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const monday=t=>{const d=new Date(t||Date.now());d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d};
const wk=t=>day(monday(t));
const monthName=m=>['January','February','March','April','May','June','July','August','September','October','November','December'][+m.slice(5)-1];
const icon=(k,w)=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="${w||2.2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${S[k].icon}"/></svg>`;

/* ---------- saved data ---------- */
const KEY='summit.v1';let mem=null;
const blank=(grade)=>({name:'',grade,adj:{},xp:0,rev:0,les:{},tests:{},cups:{},draft:{}});
let db={pin:'',url:'',key:'',kids:{one:blank(5),two:blank(6)},queue:[],log:[]};
try{mem=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
if(mem&&mem.kids)db=Object.assign(db,mem);
let canSave=true;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){canSave=false}};
// A connect link from the setup email carries the saving address: #connect-<base64 of url|key>
const link=()=>{const m=location.hash.match(/^#connect-([\w+/=-]+)$/);if(m)try{const[u,k]=atob(m[1]).split('|');if(/^https:\/\/script\.google\.com\//.test(u)&&k&&(db.url!==u||db.key!==k)){db.url=u;db.key=k;store();Object.keys(db.kids).forEach(push)}}catch(e){}};

/* ---------- sending answers to the parent's sheet ---------- */
let sending=false,lastSync='';
function call(body){return fetch(db.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({key:db.key},body))}).then(r=>r.json()).then(r=>{if(!r.ok)throw new Error(r.error||'refused');return r})}
function merge(a,b){ // both copies of one child's record: keep the furthest progress from each
  const o=(b.rev||0)>(a.rev||0)?JSON.parse(JSON.stringify(b)):JSON.parse(JSON.stringify(a)),x=o===a?b:((b.rev||0)>(a.rev||0)?a:b);
  ['les','tests','cups'].forEach(k=>{o[k]=o[k]||{};Object.keys(x[k]||{}).forEach(i=>{if(!o[k][i]||(x[k][i].done&&!o[k][i].done))o[k][i]=x[k][i]})});
  o.xp=Math.max(a.xp||0,b.xp||0);o.rev=Math.max(a.rev||0,b.rev||0);return o}
function push(id){if(!db.url||sending)return;sending=true;const events=db.queue.filter(e=>e.child===id),n=events.map(e=>e.id),sent=db.kids[id].rev;
  const st=Object.assign({},db.kids[id],{draft:{}});
  call({action:'save',child:id,state:st,events}).then(r=>{db.queue=db.queue.filter(e=>!n.includes(e.id));
    if(r.state&&(r.state.rev||0)>sent){const d=db.kids[id].draft;db.kids[id]=merge(db.kids[id],r.state);db.kids[id].draft=d}
    lastSync='Saved '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});store();sending=false;if(db.queue.some(e=>e.child===id))push(id)})
   .catch(e=>{sending=false;lastSync='Could not save online: '+e.message+'. Answers are kept here and will be sent later.'})}
function save(id){db.kids[id].rev=Date.now();store();push(id)}
addEventListener('online',()=>Object.keys(db.kids).forEach((k,i)=>setTimeout(()=>push(k),i*4000)));
function event(id,e){const ev=Object.assign({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),child:id,name:db.kids[id].name,at:new Date().toISOString()},e);db.queue.push(ev);db.log.push(ev);db.log=db.log.slice(-400);db.queue=db.queue.slice(-1500)}

/* ---------- lessons ---------- */
let INDEX=[],cache={};
const load=id=>cache[id]?Promise.resolve(cache[id]):fetch('lessons/'+id+'.json').then(r=>{if(!r.ok)throw new Error('Lesson not found');return r.json()}).then(p=>cache[id]=p);
const packs=(kid,sub)=>INDEX.filter(p=>p.subject===sub&&p.date<=day()&&(p.for==='both'||p.for===kid)).sort((a,b)=>a.date<b.date?-1:1);
const level=(k,sub)=>clamp(k.grade+(k.adj[sub]||0),1,12);
function hash(s){let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h}
const shuffled=(a,seed)=>a.map((x,i)=>[hash(seed+i+JSON.stringify(x)),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
// How many easy, medium and hard questions a child gets, from how far their level is above the lesson's.
const mix=d=>d<0?[6,3,1]:d<.75?[5,4,1]:d<1.75?[3,4,3]:[1,4,5];
function choose(pool,n,m,seed){const out=[],by=x=>shuffled(pool.filter(q=>q.d===x),seed);
  [1,2,3].forEach((x,i)=>{const t=by(x),want=m[i];let kinds={};
    // spread the question kinds
    while(t.length&&out.filter(q=>q.d===x).length<want){t.sort((a,b)=>(kinds[a.t]||0)-(kinds[b.t]||0));const q=t.shift();kinds[q.t]=(kinds[q.t]||0)+1;out.push(q)}});
  shuffled(pool.filter(q=>!out.includes(q)),seed+'x').forEach(q=>{if(out.length<n)out.push(q)});
  return shuffled(out.slice(0,n),seed+'o')}
const quizFor=(pack,k,take)=>choose(pack.questions,10,mix(level(k,pack.subject)-pack.level),pack.id+(take||''));

/* ---------- marking ---------- */
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[^a-z0-9./%\- ]/g,' ').replace(/\s+/g,' ').trim().replace(/\.$/,'').replace(/^(the|a|an) /,'');
const num=s=>{s=norm(s).replace(/%|\s*[a-z]+$/g,'').trim();let m;if(m=s.match(/^(-?\d+)\/(\d+)$/))return m[1]/m[2];return /^-?\d*\.?\d+$/.test(s)?+s:NaN};
function near(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x.length>1&&x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2))}
function mark(q,v,sub){
  if(q.t==='mc'||q.t==='tf')return v===q.c?1:0;
  const n=norm(v);
  if(q.t==='word'){for(const a of q.a){const t=norm(a);if(n===t)return 1;const x=num(a),y=num(v);if(!isNaN(x)&&!isNaN(y)&&!/\//.test(a)&&Math.abs(x-y)<1e-9)return 1;
      if(isNaN(x)&&t.length>=6&&sub!=='latin'&&sub!=='english'&&near(n,t))return 1}return 0}
  const hit=q.k.filter(g=>g.some(w=>n.includes(norm(w)))).length;return hit>=q.k.length?1:hit>=q.k.length/2?.5:0}
const SILLY=/\b(poo+p?|poopy|fart\w*|butt\w*|toilet|idk|i ?d ?k|dunno|lol+|lmao|bruh|skibidi|sigma|rizz|ohio|67|6 7|six seven|sus|amogus|yeet|blah|whatever|nothing|boring|stupid|dumb|hate this|ur mom|your mom|banana|haha\w*|hehe\w*|who cares|no idea)\b/i;
const CARE=/\b(hate (myself|my life)|kill|die|suicid\w*|hurts? (me|myself)|hurting|hit me|hits me|scared|afraid|bull(y|ied|ying)|lonely|nobody likes|no one likes|worthless|help me|secret|meet me|address|phone number)\b/i;
const RUDE=/\b(f+u+c+k\w*|sh[i1]t\w*|b[i1]tch\w*|crap|damn|a+ss+(hole)?|d[i1]ck\w*|piss\w*|sex\w*|porn\w*)\b/i;
function odd(q,v,got,ms,others){const r=[];
  if(typeof v==='string'){const s=v.trim(),l=s.toLowerCase();
    if(got<1&&CARE.test(l)||/\b(hate myself|hate my life|suicid|kill myself|hurts? me|hits? me)\b/.test(l))r.push('Please read this one');
    if(RUDE.test(l))r.push('Rude word');
    if(got<1){if(SILLY.test(l))r.push('Silly answer');
      if(/(.)\1{3,}/.test(l)||(/^[a-z]{5,}$/.test(l)&&!/[aeiouy]/.test(l))||/(asdf|qwer|zxcv|hjkl|sdfg)/.test(l)||(s&&!/[a-z0-9]/i.test(s)))r.push('Looks like random keys');
      if(q.t==='text'&&s.split(/\s+/).length<3)r.push('Very short for a written answer');
      if(s.length>3&&others.includes(l))r.push('Same answer typed more than once')}
    if(q.t==='text'&&s.length>12&&norm(q.q).includes(norm(s)))r.push('Copied from the question');
    if(q.t==='text'&&ms<s.length*45&&s.length>50)r.push('Typed very fast: may be pasted')}
  else if(ms<1500)r.push('Answered in under 2 seconds');
  return r.join('; ')}

/* ---------- rewards ---------- */
const CUPS={first:['First steps','Finish a lesson','#2f7d3b'],five:['Five-peak week','5 subjects in one week','#1f6fb5'],ten:['Full summit','All 10 subjects in a week','#f2a516'],perfect:['Perfect ten','10 out of 10 on a quiz','#c02f55'],sharp:['Sharp week','Average 80% over 3+ quizzes in a week','#5b52b0'],lab:['Lab week','Finish 3 experiments in a week','#0f7c80'],curious:['Deep digger','Ask to know more 3 times','#96591f'],comeback:['Comeback','Beat your first quiz score','#a8481a'],bold:['Moving up','Reach a harder level in a subject','#7a4a9c'],month:['Month master','80% or more on a month test','#b3423a'],trio:['Triple crown','3 month tests in one month','#5d6a1e'],streak:['Steady climber','Lessons in 4 weeks running','#123a52']};
const WEEKLY=['five','ten','perfect','sharp','lab'];
const rank=xp=>{let n=0,need=0;while(xp>=need+300+n*200){need+=300+n*200;n++}return{n,name:TYPES[Math.min(n,7)]+(n>7?' '+(n-6):''),pct:(xp-need)/(300+n*200)*100,left:need+300+n*200-xp}};
function weekStats(k,w){const L=Object.keys(k.les).map(i=>k.les[i]),inW=L.filter(x=>x.done&&wk(x.done)===w),s=new Set(inW.map(x=>x.sub)),q=L.filter(x=>x.done&&wk(x.done)===w&&x.first!=null);
  return{subs:s,quiz:q.length,avg:q.length?q.reduce((a,x)=>a+x.first,0)/q.length*10:0,labs:L.filter(x=>x.lab&&wk(x.lab)===w).length,perfect:q.some(x=>x.first===10)}}
function award(id){const k=db.kids[id],w=wk(),t=weekStats(k,w),L=Object.keys(k.les).map(i=>k.les[i]),got=[];
  const give=(c,when)=>{const key=c+(WEEKLY.includes(c)?'@'+w:when?'@'+when:'');if(!k.cups[key]){k.cups[key]=Date.now();k.xp+=50;got.push(CUPS[c][0])}};
  if(L.some(x=>x.done))give('first');if(t.subs.size>=5)give('five');if(t.subs.size>=10)give('ten');if(t.perfect)give('perfect');
  if(t.quiz>=3&&t.avg>=80)give('sharp');if(t.labs>=3)give('lab');if(L.filter(x=>x.choice==='more').length>=3)give('curious');
  if(L.some(x=>x.best>x.first))give('comeback');if(Object.keys(k.adj).some(s=>k.adj[s]>=1))give('bold');
  const byM={};Object.keys(k.tests).forEach(i=>{const x=k.tests[i];if(x.done){byM[x.month]=(byM[x.month]||0)+1;if(x.first>=12)give('month',i)}});
  Object.keys(byM).forEach(m=>{if(byM[m]>=3)give('trio',m)});
  let run=0;for(let i=0;i<4;i++){const d=monday();d.setDate(d.getDate()-7*i);if(weekStats(k,day(d)).subs.size)run++}if(run===4)give('streak');
  if(got.length){toast('<b>Trophy won!</b> '+got.map(esc).join(', '));event(id,{type:'trophy',text:got.join(', ')})}}
let tt;function toast(h){const t=$('#toast');t.innerHTML=h;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),4200)}
const plus=(k,n)=>{k.xp+=n};

/* ---------- drawing ---------- */
const SPOTS=[[150,470],[330,452],[520,462],[700,440],[800,382],[640,352],[470,338],[372,268],[500,216],[560,138]];
function mountain(k){const t=k?weekStats(k,wk()):{subs:new Set()},n=k?t.subs.size:0;
  const trail='M60 500 C90 480 110 474 150 470 S270 448 330 452 S460 470 520 462 S650 452 700 440 S815 420 800 382 S700 356 640 352 S520 350 470 338 S350 300 372 268 S450 236 500 216 S580 180 560 138 L566 96';
  const flags=k?SUBJECTS.map((s,i)=>{const[x,y]=SPOTS[i],on=t.subs.has(s[0]);return `<g class="flag" data-go="${s[0]}" role="button" tabindex="0" aria-label="${s[1]}${on?', done this week':''}"><rect x="${x-44}" y="${y-76}" width="118" height="104" fill="transparent"/><path d="M${x} ${y}V${y-58}" stroke="#14303f" stroke-width="4" stroke-linecap="round"/><path d="M${x+1} ${y-58}l44 14-44 15z" fill="${on?s[2]:'#fff'}" stroke="${s[2]}" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="6" fill="#14303f"/><text x="${x}" y="${y+23}" text-anchor="middle" font-family="Andika,sans-serif" font-weight="700" font-size="17" fill="#fff" stroke="#123a52" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${s[1]}</text></g>`}).join(''):'';
  return `<svg viewBox="0 0 1000 540" preserveAspectRatio="xMidYMax slice" ${k?'':'aria-hidden="true"'}><circle cx="850" cy="96" r="44" fill="#ffd879"/><path d="M0 330L130 210 230 300 360 190 470 300 620 230 760 300 880 200 1000 290V540H0z" fill="#8cc1d2"/>
  <path d="M90 540L330 240 420 282 566 70 720 260 790 236 1000 470V540z" fill="#3c7f99"/><path d="M566 70L720 260 790 236 1000 470V540H640L600 330z" fill="#2c6882"/><path d="M566 70L478 198l38-14 26 30 30-26 32 30 22-26 42 20z" fill="#fff"/><path d="M566 70l8 118 30 30 22-26 42 20z" fill="#d6e9f0"/>
  <path d="M0 540V452C140 420 260 436 400 446S760 420 1000 448V540z" fill="#235a48"/><path d="M0 540v-38c200-26 420 4 620-6s280-10 380-4v48z" fill="#123a52"/>
  ${[30,62,232,262,425,615,880,915,960].map((x,i)=>`<path d="M${x} ${500-i%3*10}l-17 0 12-22-8 0 13-26 13 26-8 0 12 22z" fill="#123a52"/>`).join('')}
  <path d="${trail}" fill="none" stroke="#ffe9b8" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round"/>${flags}
  ${n>=10?'<path d="M566 96V44" stroke="#14303f" stroke-width="4"/><path d="M567 44l56 16-56 18z" fill="#f2a516"/>':''}</svg>`}
const cup=(c,n)=>{const[a,b,col]=CUPS[c];return `<div class="cup ${n?'':'no'}"><svg viewBox="0 0 52 52"><circle cx="26" cy="22" r="17" fill="${n?col:'#b9cbd3'}"/><path d="M15 34l-4 15 9-4 4 6 3-14M37 34l4 15-9-4-4 6-3-14" fill="${n?col:'#b9cbd3'}"/><path d="M14 28l8-12 5 7 4-5 7 10z" fill="#fff"/></svg><b>${a}${n>1?' × '+n:''}</b>${b}</div>`};

/* ---------- screens ---------- */
let who=null,tab='home',run=null;
const kidName=id=>db.kids[id].name||(id==='one'?'Climber 1':'Climber 2');
const KC={one:'#a3326a',two:'#14557a'};
function gate(){who=null;document.title='Summit School';
  app.innerHTML=`<div class="gate"><header><h1>Summit School</h1><p>Who is climbing today?</p></header><div class="who">${['one','two'].map(i=>`<button style="background:${KC[i]}" data-kid="${i}">${esc(kidName(i))}<small>Grade ${db.kids[i].grade}. ${esc(rank(db.kids[i].xp).name)}</small></button>`).join('')}</div>${mountain()}<div class="foot"><button id="adult">Grown-ups</button></div></div>`;
  app.querySelectorAll('[data-kid]').forEach(b=>b.onclick=()=>{open(b.dataset.kid)});$('#adult').onclick=adultGate}
function open(id){who=id;tab='home';run=null;draw()}
function shell(body){const k=db.kids[who],r=rank(k.xp);document.title=kidName(who)+' · Summit School';
  app.innerHTML=`<div class="top" style="--kid:${KC[who]}"><div class="wrap"><h1>${esc(kidName(who))}</h1><div class="xp">${esc(r.name)}, ${k.xp} points<div class="bar" title="${r.left} points to the next camp"><i style="width:${r.pct}%"></i></div></div><button class="link" id="swap">Switch</button></div></div>
  <nav><div class="wrap" role="tablist"><button role="tab" aria-selected="${tab==='home'}" data-go="home" style="--t:#123a52"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 27L13 9l5 8 3-4 8 14z"/></svg>My climb</button>${SUBJECTS.map(s=>{const p=packs(who,s[0]),nw=p.some(x=>!(k.les[x.id]||{}).done);return `<button role="tab" aria-selected="${tab===s[0]}" data-go="${s[0]}" style="--t:${s[2]}">${icon(s[0])}${s[1]}${nw?'<span class="dot" title="Lesson waiting"></span>':''}</button>`}).join('')}</div></nav>${body}`;
  $('#swap').onclick=gate;app.querySelectorAll('[data-go]').forEach(b=>{b.onclick=()=>{tab=b.dataset.go;run=null;draw();scrollTo(0,0)};b.onkeydown=e=>{if(e.key==='Enter'&&b.tagName!=='BUTTON')b.onclick()}})}
function draw(){if(!who)return gate();if(tab==='home')home();else subject()}
function home(){const k=db.kids[who],t=weekStats(k,wk());
  const g=(a,now,max,txt)=>`<div class="goal ${now>=max?'ok':''}"><b>${a}</b><span class="small">${txt}</span><div class="bar"><i style="width:${clamp(now/max*100,0,100)}%"></i></div></div>`;
  const count={};Object.keys(k.cups).forEach(c=>{const b=c.split('@')[0];count[b]=(count[b]||0)+1});
  shell(`<div class="map">${mountain(k)}</div><main class="wrap"><h2>This week's climb</h2><p class="small">Tap a flag to start a subject. A flag fills with colour when you finish its lesson and quiz.</p>
  <div class="goals">${g('Five-peak week',t.subs.size,5,Math.min(t.subs.size,5)+' of 5 subjects')}${g('Full summit',t.subs.size,10,t.subs.size+' of 10 subjects')}${g('Sharp week',t.quiz>=3&&t.avg>=80?1:Math.min(t.quiz/3,1)*.9,1,t.quiz?'Average '+Math.round(t.avg)+'% over '+t.quiz+(t.quiz>1?' quizzes':' quiz'):'Average 80% over 3 quizzes')}${g('Lab week',t.labs,3,Math.min(t.labs,3)+' of 3 experiments')}</div>
  <h2>Trophy shelf</h2><div class="cups">${Object.keys(CUPS).map(c=>cup(c,count[c]||0)).join('')}</div>${canSave?'':'<p class="say b">This browser is not letting the page save. Turn off Private Browsing.</p>'}</main>`)}
function subject(){const k=db.kids[who],s=S[tab],all=packs(who,tab),open=all.filter(p=>!(k.les[p.id]||{}).done),cur=open[open.length-1],done=all.filter(p=>(k.les[p.id]||{}).done).reverse(),older=open.slice(0,-1).reverse();
  const last=done[0],lv=level(k,tab);
  const months=[...new Set(all.map(p=>p.month))].reverse();
  const tests=months.map(m=>{const d=all.filter(p=>p.month===m&&(k.les[p.id]||{}).done),id=tab+'-'+m,x=k.tests[id],now=day(),ready=d.length&&(now.slice(0,7)>m||+now.slice(8)>=24&&now.slice(0,7)===m||d.length>=4);
    return `<li><span><b>${monthName(m)} test</b><br><span class="small">${x&&x.done?'Score '+x.first+' out of 15':ready?'15 questions from your '+d.length+' finished '+(d.length>1?'lessons':'lesson'):d.length?'Opens in the last week of the month':'Finish a lesson first'}</span></span>${ready||x&&x.done?`<button class="btn ${x&&x.done?'alt':'sun'}" data-test="${m}">${x&&x.done?'See it':'Start'}</button>`:''}</li>`}).join('');
  const waiting=last&&!cur&&k.les[last.id].choice;
  shell(`<div class="hero" style="--c:${s.c}"><div class="wrap"><h1>${s.name}</h1><p>${cur||last?esc((cur||last).topic)+'. ':''}You are working at a grade ${Math.floor(lv*2)/2} level.</p></div></div><main class="wrap" style="--c:${s.c}">
  ${cur?`<div class="card"><h2>${rich(cur.title)}</h2><p class="small">15 minutes of slides, then 10 questions${cur.lab?'. Includes an experiment':''}</p><button class="btn" data-les="${cur.id}">${k.les[cur.id]||k.draft[cur.id]?'Keep going':'Start lesson'}</button></div>`
  :last?`<div class="card"><h2>Lesson finished</h2>${waiting?`<p>You asked for <b>${k.les[last.id].choice==='more'?'more about '+esc(last.topic):'a new topic'}</b>. Your next lesson arrives with the new week.</p>`:''}${choiceHTML(last,k.les[last.id].choice)}</div>`:'<div class="card"><p>The first lesson is on its way.</p></div>'}
  ${tests?`<div class="card"><h3>Month tests</h3><ul class="list">${tests}</ul></div>`:''}
  ${older.length||done.length?`<div class="card"><h3>Other lessons</h3><ul class="list">${older.concat(done).map(p=>`<li><span><b>${rich(p.title)}</b><br><span class="small">${k.les[p.id]&&k.les[p.id].done?'Quiz '+k.les[p.id].best+' out of 10':'Not finished'}</span></span><button class="btn alt" data-les="${p.id}">${k.les[p.id]&&k.les[p.id].done?'Review':'Open'}</button></li>`).join('')}</ul></div>`:''}</main>`);
  bindChoice();app.querySelectorAll('[data-les]').forEach(b=>b.onclick=()=>startLesson(b.dataset.les));app.querySelectorAll('[data-test]').forEach(b=>b.onclick=()=>startTest(b.dataset.test))}
function choiceHTML(p,c){return `<h3>What should come next?</h3><div class="pick"><button data-pick="more" data-p="${p.id}">Want to know more${c==='more'?' ✓':''}<small>${esc(p.more||'Your next lesson goes further into '+p.topic+'.')}</small></button><button data-pick="new" data-p="${p.id}">Give me another topic${c==='new'?' ✓':''}<small>Something different in ${S[p.subject].name}.</small></button></div>`}
function bindChoice(after){app.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{const p=INDEX.find(x=>x.id===b.dataset.p),l=db.kids[who].les[p.id];let say=0;if(l.choice!==b.dataset.pick){l.choice=b.dataset.pick;event(who,{type:'choice',subject:p.subject,lesson:p.id,topic:p.topic,title:p.title,text:l.choice==='more'?'Want to know more':'Give me another topic'});say=1}toast(l.choice==='more'?'<b>Good choice.</b> The next lesson will dig deeper.':'<b>New trail ahead.</b> The next lesson will be a new topic.');if(say){award(who);save(who)}run=null;draw();scrollTo(0,0)})}
const fail=e=>{app.querySelector('main').innerHTML=`<p class="say b">This lesson did not load. Check the internet connection and try again.</p>`};

function startLesson(id){load(id).then(p=>{const k=db.kids[who],l=k.les[id];if(!l)k.les[id]={sub:p.subject,start:Date.now(),chk:{},sim:{}};const d=k.draft[id];
  run={p,step:d&&d.step||0,quiz:d&&d.quiz||null};if(l&&l.done&&!d)run.step=0;run.step=Math.min(run.step,p.steps.length-1);save(who);run.quiz?question():step();scrollTo(0,0)}).catch(fail)}
function keep(){const k=db.kids[who];k.draft[run.p.id]={step:run.step,quiz:run.quiz};store()}
function step(){const{p}=run,k=db.kids[who],l=k.les[p.id],st=p.steps[run.step],hard=level(k,p.subject)-p.level>=.75;
  const body=st.b.map((x,i)=>{const cid=run.step+'-'+i;
    if(x.viz)return VIZ(x.viz,x.args);if(x.p)return `<p class="say1">${rich(x.p)}</p>`;if(x.u)return `<ul>${x.u.map(u=>`<li>${rich(u)}</li>`).join('')}</ul>`;
    if(x.try)return `<div class="try"><b class="t">In your notebook</b>${rich(x.try)}</div>`;if(x.sim)return `<div class="sim" data-sim="${esc(x.sim)}"></div>`;
    if(x.check)return `<div class="card" data-chk="${cid}"><b>${rich(x.check)}</b><div class="opts">${x.a.map((a,j)=>`<button data-j="${j}">${rich(a)}</button>`).join('')}</div><div class="out"></div></div>`}).join('');
  shell(`<main class="wrap" style="--c:${S[p.subject].c}"><div class="lesson"><div class="dots">${p.steps.map((_,i)=>`<i class="${i<run.step?'on':i===run.step?'now':''}"></i>`).join('')}</div>
  <p class="small">${st.b.some(x=>x.viz)?'<button class="again" id="again">Play again</button>':''}${rich(p.title)}. Slide ${run.step+1} of ${p.steps.length}</p>${run.step===0&&p.goals.length?`<div class="deep"><b>By the end you will be able to</b><ul style="margin:6px 0 0">${p.goals.map(g=>`<li>${rich(g)}</li>`).join('')}</ul></div>`:''}
  <h2>${rich(st.h)}</h2>${st.deep&&st.first?`<p class="say h">${hard?'This part is for your level. It will be on your quiz.':'Extra climb: harder, and worth bonus points. You can skip it.'}</p>`:''}<div class="slide">${body}</div>
  <div class="row" style="margin-top:24px">${run.step?'<button class="btn alt" id="back">Back</button>':''}<button class="btn" id="next">${run.step<p.steps.length-1?'Next':'Start the quiz'}</button>${st.deep&&!hard?'<button class="btn alt" id="skip">Skip to the quiz</button>':''}</div></div></main>`);
  app.querySelectorAll('[data-chk]').forEach(c=>{const id=c.dataset.chk,x=st.b[+id.split('-')[1]];const show=j=>{c.querySelectorAll('.opts button').forEach((b,i)=>{b.disabled=true;if(i===x.c)b.className='right';else if(i===j)b.className='wrong'});$('.out',c).innerHTML=`<div class="say ${j===x.c?'g':'b'}"><b>${j===x.c?'Yes.':'Not quite.'}</b> ${rich(x.why)}</div>`};
    if(l.chk[id]!=null)show(l.chk[id]);else c.querySelectorAll('.opts button').forEach((b,i)=>b.onclick=()=>{l.chk[id]=i;if(i===x.c)plus(k,3);store();show(i)})});
  app.querySelectorAll('[data-sim]').forEach(el=>{const n=el.dataset.sim;l.sim=l.sim||{};const had=l.sim[n]=l.sim[n]||[];
    if(SIMS[n])SIMS[n](el,{done:had,hit:m=>{if(had.includes(m))return;had.push(m);plus(k,5);if(had.length>=SIMS[n].missions.length&&!l.lab){l.lab=Date.now();plus(k,10);toast('<b>Experiment complete!</b> 10 bonus points.');event(who,{type:'experiment',subject:p.subject,lesson:p.id,topic:p.topic,title:p.title,text:SIMS[n].title});award(who)}save(who)}})});
  const go=n=>{run.step=n;keep();step();scrollTo(0,0)};
  if($('#back'))$('#back').onclick=()=>go(run.step-1);
  const nx=()=>{if(run.step<p.steps.length-1)go(run.step+1);else startQuiz()};
  $('#next').onclick=()=>{const key='r'+run.step;if(!l.chk[key]){l.chk[key]=1;plus(k,st.deep&&!hard?4:1)}nx()};if($('#skip'))$('#skip').onclick=startQuiz;
  app.querySelectorAll('[data-flip]').forEach(b=>b.onclick=()=>{const on=b.classList.toggle('on');b.setAttribute('aria-expanded',on)});
  if($('#again'))$('#again').onclick=()=>app.querySelectorAll('.viz').forEach((e,i)=>{const x=st.b.filter(y=>y.viz)[i],d=document.createElement('div');d.innerHTML=VIZ(x.viz,x.args);e.replaceWith(d.firstChild);app.querySelectorAll('[data-flip]').forEach(b=>b.onclick=()=>b.classList.toggle('on'))})}
function startQuiz(){const k=db.kids[who],l=k.les[run.p.id],take=l.takes||0;run.quiz={kind:'lesson',qs:quizFor(run.p,k,take||'').map(q=>q.id),at:0,ans:[],take};keep();question();scrollTo(0,0)}

function startTest(m){const k=db.kids[who],sub=tab,id=sub+'-'+m,ids=packs(who,sub).filter(p=>p.month===m&&(k.les[p.id]||{}).done).map(p=>p.id);
  Promise.all(ids.map(load)).then(ps=>{const old=k.tests[id];const pk={id,subject:sub,month:m,topic:monthName(m)+' test',title:S[sub].name+': '+monthName(m)+' test',questions:[].concat(...ps.map(p=>p.questions)),level:ps.reduce((a,p)=>a+p.level,0)/ps.length};
    run={p:pk,test:true,quiz:null,step:0};const d=k.draft[id];
    if(d&&d.quiz)run.quiz=d.quiz;
    else if(old&&old.done){run.quiz={kind:'test',qs:old.qs,ans:old.ans,at:15};return results(true)}
    else{const seen=new Set();ids.forEach(i=>(k.les[i].qs||[]).forEach(q=>seen.add(q)));
      // an equal share from every lesson, questions the child has not met first, harder ones first for higher levels
      const hard=level(k,sub)-pk.level>=.75,piles=ps.map(p=>shuffled(p.questions,id).sort((a,b)=>(seen.has(a.id)-seen.has(b.id))||(hard?b.d-a.d:a.d-b.d)));const out=[];
      while(out.length<15&&piles.some(x=>x.length))piles.forEach(x=>{if(x.length&&out.length<15)out.push(x.shift().id)});
      run.quiz={kind:'test',qs:shuffled(out,id),at:0,ans:[]}}
    keep();question();scrollTo(0,0)}).catch(fail)}

let shown=0;
function question(){const{p,quiz:z}=run,q=p.questions.find(x=>x.id===z.qs[z.at]);if(!q)return z.at>=z.qs.length?results():(z.qs.splice(z.at,1),question());
  const prev=z.ans[z.at];shown=Date.now();let val=prev?prev.v:(z.typed&&z.typed[0]===q.id?z.typed[1]:null);
  const order=q.t==='mc'?shuffled(q.a.map((a,i)=>[a,i]),q.id):null;
  shell(`<main class="wrap" style="--c:${S[p.subject].c}"><div class="lesson"><div class="dots">${z.qs.map((_,i)=>`<i class="${i<z.at?'on':i===z.at?'now':''}"></i>`).join('')}</div><p class="small">${rich(p.title)}. Question ${z.at+1} of ${z.qs.length}</p>
  <p class="q">${rich(q.q)}</p>${q.t==='mc'?`<div class="opts">${order.map(([a,i])=>`<button data-v="${i}">${rich(a)}</button>`).join('')}</div>`:q.t==='tf'?'<div class="opts tf"><button data-v="true">True</button><button data-v="false">False</button></div>':q.t==='word'?`<input class="in" id="ans" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="One word or number" aria-label="Your answer" maxlength="60">`:`<textarea class="in" id="ans" rows="4" placeholder="One to three sentences" aria-label="Your answer" maxlength="900"></textarea>`}
  <div id="fb"></div><div class="row" style="margin-top:20px"><button class="btn" id="check" disabled>Check my answer</button><button class="btn alt" id="later">Save and stop</button></div></div></main>`);
  const ck=$('#check'),inp=$('#ans'),opts=[...app.querySelectorAll('.opts button')];
  const paint=()=>opts.forEach(b=>b.classList.toggle('sel',b.dataset.v===String(val)));
  opts.forEach(b=>b.onclick=()=>{val=q.t==='tf'?b.dataset.v==='true':+b.dataset.v;paint();ck.disabled=false});
  if(inp){if(val)inp.value=val;ck.disabled=!inp.value.trim();inp.oninput=()=>{val=inp.value;ck.disabled=!val.trim();z.typed=[q.id,val];keep()};if(q.t==='word')inp.onkeydown=e=>{if(e.key==='Enter'&&!ck.disabled){e.preventDefault();ck.click()}}}
  $('#later').onclick=()=>{keep();run=null;draw();scrollTo(0,0)};
  const settle=(g)=>{opts.forEach(b=>{b.disabled=true;b.classList.remove('sel');if(b.dataset.v===String(q.c))b.className='right';else if(b.dataset.v===String(val))b.className='wrong'});if(inp)inp.disabled=true;
    const right=q.t==='word'?`The answer is <b>${esc(q.a[0])}</b>. `:'';
    $('#fb').innerHTML=`<div class="say ${g===1?'g':g?'h':'b'}"><b>${g===1?'Correct!':g?'Partly there.':'Not this time.'}</b> ${g===1&&q.t==='word'?'':right}${q.t==='text'?'A full answer: ':''}${rich(q.why)}</div>`;ck.disabled=false;ck.textContent=z.at<z.qs.length-1?'Next question':'See my score';ck.onclick=()=>{z.at++;keep();z.at<z.qs.length?question():results();scrollTo(0,0)}};
  if(prev)settle(prev.g);else ck.onclick=()=>{const ms=Date.now()-shown;if(typeof val==='string')val=val.trim();const g=mark(q,val,p.subject),others=z.ans.filter(a=>typeof a.v==='string').map(a=>a.v.toLowerCase());
    z.ans[z.at]={v:val,g,ms,f:odd(q,val,g,ms,others)};z.typed=null;keep();settle(g)}}
const said=(q,v)=>q.t==='mc'?q.a[v]:q.t==='tf'?(v?'True':'False'):v;
function results(again){const{p,quiz:z}=run,k=db.kids[who],n=z.qs.length,score=z.ans.reduce((a,x)=>a+x.g,0);let msg='',moved=0;
  if(!again){const test=!!run.test,l=test?(k.tests[p.id]=k.tests[p.id]||{sub:p.subject,month:p.month}):k.les[p.id],first=l.first==null;
    if(first){l.first=score;l.done=Date.now();l.qs=z.qs;const pct=score/n,old=level(k,p.subject);
      moved=pct>=.9?.25:pct>=.75?.1:pct<.5?-.25:0;k.adj[p.subject]=clamp((k.adj[p.subject]||0)+moved,-2,12-k.grade);if(pct<.5&&old<=k.grade-2)moved=0;plus(k,Math.round(score*(test?10:5))+(test?30:20))}
    else if(score>l.best)plus(k,10);
    l.best=Math.max(l.best||0,score);l.takes=(l.takes||0)+1;if(test)l.ans=z.ans;
    event(who,{type:test?'test':'quiz',subject:p.subject,lesson:p.id,topic:p.topic,title:p.title,score,outOf:n,first,level:level(k,p.subject),minutes:l.start&&first?Math.round((Date.now()-l.start)/60000):null,
      answers:z.qs.map((id,i)=>{const q=p.questions.find(x=>x.id===id),a=z.ans[i];return{q:q.q,t:q.t,said:String(said(q,a.v)),right:q.t==='text'?q.why:q.t==='word'?q.a[0]:String(said(q,q.c)),got:a.g,sec:Math.round(a.ms/1000),flag:a.f}})});
    delete k.draft[p.id];award(who);save(who)}
  msg=score/n>=.9?'Outstanding work.':score/n>=.75?'Strong climb.':score/n>=.5?'Good effort. Read the reasons below and try again.':'This was a steep one. Go back over the lesson, then have another go.';
  const e=k.les[p.id];
  shell(`<main class="wrap" style="--c:${S[p.subject].c}"><div class="lesson"><div class="card"><p class="small">${rich(p.title)}</p><div class="score">${score} / ${n}</div><p style="margin-top:12px">${msg}${moved>0?' Your next questions in '+S[p.subject].name+' will be a little harder.':moved<0?' Your next questions will give you more practice at this level.':''}</p></div>
  ${run.test?'':`<div class="card">${choiceHTML(p,e&&e.choice)}</div>`}
  <div class="card"><h3>Your answers</h3><ul class="list">${z.qs.map((id,i)=>{const q=p.questions.find(x=>x.id===id),a=z.ans[i];if(!q||!a)return'';return `<li style="display:block"><b>${rich(q.q)}</b><br><span style="color:${a.g===1?'var(--good)':a.g?'#8a5a00':'var(--bad)'}">You said: ${esc(said(q,a.v))}</span>${a.g<1?`<br><span class="small">${q.t==='text'?'':'Answer: '+rich(q.t==='word'?q.a[0]:said(q,q.c))+'. '}${rich(q.why)}</span>`:''}</li>`}).join('')}</ul></div>
  <div class="row">${run.test?'':'<button class="btn" id="redo">Try another quiz</button>'}<button class="btn alt" id="out">Back to ${S[p.subject].name}</button></div></div></main>`);
  bindChoice();$('#out').onclick=()=>{run=null;draw();scrollTo(0,0)};if($('#redo'))$('#redo').onclick=startQuiz}

/* ---------- grown-ups ---------- */
function adultGate(){const first=!db.pin;document.title='Grown-ups · Summit School';
  app.innerHTML=`<main class="wrap" style="max-width:460px;padding-top:60px"><div class="card form"><h2>Grown-ups</h2><p>${first?'Choose a 4-digit code. You will need it to see results and change grades.':'Enter your 4-digit code.'}</p><label>Code<input class="in" id="pin" inputmode="numeric" maxlength="4" autocomplete="off"></label><p id="no" class="small"></p><div class="row"><button class="btn" id="ok">Continue</button><button class="btn alt" id="no2">Back</button></div></div></main>`;
  $('#no2').onclick=gate;$('#ok').onclick=()=>{const v=$('#pin').value;if(!/^\d{4}$/.test(v))return $('#no').textContent='Use four digits.';if(first){db.pin=v;store()}else if(v!==db.pin)return $('#no').textContent='That code is not right.';adult()};$('#pin').onkeydown=e=>{if(e.key==='Enter')$('#ok').click()}}
function adult(){const since=Date.now()-7*864e5;
  const col=id=>{const k=db.kids[id],ev=db.log.filter(e=>e.child===id&&Date.parse(e.at)>since),flags=[].concat(...ev.map(e=>(e.answers||[]).filter(a=>a.flag).map(a=>Object.assign({title:e.title},a))));
    return `<div class="card form"><h2 style="color:${KC[id]}">${esc(kidName(id))}</h2><label>First name<input class="in" id="n-${id}" value="${esc(k.name)}" maxlength="24" autocomplete="off"></label><label>Grade<select class="in" id="g-${id}">${[3,4,5,6,7,8,9,10].map(g=>`<option ${g===k.grade?'selected':''}>${g}</option>`).join('')}</select></label>
    <table><tr><th>Subject</th><th>Level</th><th>Lessons</th><th>Average</th></tr>${SUBJECTS.map(s=>{const L=Object.keys(k.les).map(i=>k.les[i]).filter(x=>x.sub===s[0]&&x.first!=null);return `<tr><td>${s[1]}</td><td>${Math.floor(level(k,s[0])*4)/4}</td><td>${L.length}</td><td>${L.length?Math.round(L.reduce((a,x)=>a+x.first,0)/L.length*10)+'%':'–'}</td></tr>`}).join('')}</table>
    <h3 style="margin-top:20px">Odd answers, last 7 days</h3>${flags.length?`<ul class="list">${flags.map(f=>`<li style="display:block"><b>${esc(f.flag)}</b><br>“${esc(f.said)}”<br><span class="small">${esc(f.q)}</span></li>`).join('')}</ul>`:'<p class="small">None.</p>'}</div>`};
  app.innerHTML=`<main class="wrap"><div class="row" style="margin-bottom:18px"><h1 style="flex:1">Grown-ups</h1><button class="btn" id="bye">Save and close</button></div><div class="two">${col('one')}${col('two')}</div>
  <div class="card form"><h2>Weekly email</h2><p>${db.url?'Connected. '+esc(lastSync||'Not sent yet today.'):'Not connected. Progress is kept on this iPad only. Open the connect link from your setup email on this iPad.'}${db.queue.length?' '+db.queue.length+' records waiting to send.':''}</p><label>Saving address<input class="in" id="url" value="${esc(db.url)}" autocomplete="off" autocapitalize="off"></label><label>Family key<input class="in" id="key" value="${esc(db.key)}" autocomplete="off" autocapitalize="off"></label></div></main>`;
  $('#bye').onclick=()=>{db.url=$('#url').value.trim();db.key=$('#key').value.trim();['one','two'].forEach((i,n)=>{const k=db.kids[i];k.name=$('#n-'+i).value.trim();k.grade=+$('#g-'+i).value;k.rev=Date.now();setTimeout(()=>push(i),n*3000)});store();gate()}}

/* ---------- start ---------- */
fetch('lessons/index.json',{cache:'no-cache'}).then(r=>r.json()).then(x=>{INDEX=x}).catch(()=>{}).then(()=>{link();
  const m=location.search.match(/[?&]page=(one|two)\b/);if(m)open(m[1]);else gate();
  if(db.url)['one','two'].forEach((i,n)=>setTimeout(()=>push(i),n*4000))});
}
