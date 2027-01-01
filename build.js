// Compiles src/*.txt into lessons/*.json and lessons/index.json, and checks each pack. Run: node build.js
const fs=require('fs'),path=require('path'),D=__dirname,SRC=D+'/src',OUT=D+'/lessons';
const SUBJ=['math','science','technology','biology','medicine','philosophy','history','classics','english','latin'];
// Simon's standing rule: these topics never appear. Words here stop the build.
const BANNED=/\b(indigenous|first nations?|m[ée]tis|inuit|aboriginal|residential school|gender\w*|transgender|sexual\w*|lgbt\w*|gay|lesbian|feminis\w*|pronoun identity|homosexual\w*|pederast\w*)\b/i;
global.window=global;require('./map-canada.js');require('./viz.js');let bad=0;const index=[];
function parse(file){
  const id=path.basename(file,'.txt'),err=m=>{bad++;console.error(id+': '+m)};
  const raw=fs.readFileSync(SRC+'/'+file,'utf8');const b=raw.match(BANNED);if(b)err('banned word "'+b[0]+'"');
  const L=raw.split(/\r?\n/),o={id,goals:[],other:[],steps:[],questions:[]};let st=null,ul=null,nq=0;const open=(h,min,deep,first,intro)=>{st={h,min,deep,first,b:[]};if(intro)st.intro=true;o.steps.push(st);ul=null};
  L.forEach((l,i)=>{l=l.trim();const at='line '+(i+1)+': ';if(!l||l.startsWith('//'))return;let m;
    if(m=l.match(/^(subject|month|date|week|level|topic|title|more|other|goal|for|strand): *(.+)$/)){const[,k,v]=m;
      if(k==='goal')o.goals.push(v);else if(k==='other')o.other=v.split(';').map(s=>s.trim());else if(k==='week'||k==='level')o[k]=+v;else o[k]=v;return}
    if(m=l.match(/^==([+0]?) +(.+?)(?: *\| *(\d+))?$/)){open(m[2],+m[3]||0,m[1]==='+',true,m[1]==='0');return}
    if(m=l.match(/^--(?: +(.+))?$/)){if(!st)err(at+'slide before the first step');else open(m[1]||st.h,0,st.deep,false,st.intro);return}
    if(m=l.match(/^([123]) (mc|tf|word|text) (.+)$/)){const p=m[3].split(' | ').map(s=>s.trim()),q={id:id+'-'+(++nq),d:+m[1],t:m[2],q:p[0]};
      if(q.t==='mc'){if(p.length<5)err(at+'mc needs a question, 3+ choices and a reason');q.why=p[p.length-1];const a=p.slice(1,-1);q.c=a.findIndex(x=>x[0]==='*');if(a.filter(x=>x[0]==='*').length!==1)err(at+'mark one right choice with *');q.a=a.map(x=>x.replace(/^\*/,''))}
      if(q.t==='tf'){if(!/^[TF]$/.test(p[1])||!p[2])err(at+'tf needs | T or F | reason');q.c=p[1]==='T';q.why=p[2]}
      if(q.t==='word'){if(!p[2])err(at+'word needs | answers | reason');q.a=(p[1]||'').split(' / ').map(s=>s.trim());q.why=p[2]}
      if(q.t==='text'){if(!p[2])err(at+'text needs | key groups | model answer');q.k=(p[1]||'').split(' + ').map(g=>g.split('/').map(s=>s.trim().toLowerCase()));q.why=p[2]}
      o.questions.push(q);return}
    if(!st){err(at+'text before the first step');return}
    if(l.startsWith('- ')){if(!ul){ul={u:[]};st.b.push(ul)}ul.u.push(l.slice(2));return}ul=null;
    if(l.startsWith('!try '))st.b.push({try:l.slice(5)});
    else if(m=l.match(/^@viz (\w+) (.+)$/)){if(!VIZ.types.includes(m[1]))err(at+'no picture type '+m[1]);if(m[1]==='art'){const[n,...k]=m[2].split(/[ ,]+/);if(!VIZ.art[n])err(at+'no drawing '+n);else k.forEach(x=>{if(!VIZ.art[n][1][x])err(at+n+' has no part '+x)})}if(m[1]==='scene'){const[b,...k]=m[2].split(' | ');if(!VIZ.bg.includes(b.trim()))err(at+'no background '+b);k.forEach(x=>{if(!/^(".*?"|\S+) +-?\d+,\d+,\d+(,\w+)?$/.test(x.trim()))err(at+'scene item '+x)})}st.b.push({viz:m[1],args:m[2]})}
    else if(l.startsWith('@sim '))st.b.push({sim:l.slice(5).trim()});
    else if(l.startsWith('?check ')){const p=l.slice(7).split(' | ').map(s=>s.trim()),a=p.slice(1,-1);if(a.filter(x=>x[0]==='*').length!==1)err(at+'check needs one * answer');st.b.push({check:p[0],a:a.map(x=>x.replace(/^\*/,'')),c:a.findIndex(x=>x[0]==='*'),why:p[p.length-1]})}
    else st.b.push({p:l})});
  ['subject','month','date','week','level','topic','title','more'].forEach(k=>{if(!o[k])err('missing '+k)});
  if(!SUBJ.includes(o.subject))err('unknown subject');
  const Q=o.questions,n=t=>Q.filter(q=>q.t===t).length,d=x=>Q.filter(q=>q.d===x).length;
  if(Q.length<16)err('needs 16+ questions, has '+Q.length);
  if(d(1)<8||d(2)<4||d(3)<4)err('needs 8+ easy, 4+ medium and 4+ hard questions: '+[d(1),d(2),d(3)]);
  if(n('mc')<4||n('tf')<2||n('word')<3||n('text')<2)err('needs 4+ mc, 2+ tf, 3+ word, 2+ text: '+[n('mc'),n('tf'),n('word'),n('text')]);
  const min=o.steps.filter(s=>!s.deep&&!s.intro).reduce((s,x)=>s+x.min,0);const warm=o.steps.filter(s=>s.intro).length;if(warm<2||!o.steps[0].intro)err('needs a ==0 warm-up of 2+ slides at the start');if(min!==15)err('steps add up to '+min+' minutes, not 15');
  const words=JSON.stringify(o.steps).split(/\s+/).length,pics=o.steps.filter(s=>s.b.some(x=>x.viz||x.sim)).length;
  if(pics<10)err('only '+pics+' slides with a picture or experiment; needs 10');
  o.steps.forEach((s,i)=>{const w=s.b.filter(x=>x.p||x.u).map(x=>x.p||x.u.join(' ')).join(' ').split(/\s+/).length;if(w>65)err('slide '+(i+1)+' ('+s.h+') has '+w+' words; keep it to 65');if(!s.b.length)err('slide '+(i+1)+' is empty')});
  if(!o.steps.some(s=>s.deep))err('needs a ==+ deeper step');
  const sims=fs.readFileSync(D+'/sims.js','utf8');o.steps.forEach(s=>s.b.forEach(x=>{if(x.sim&&!sims.includes('SIMS.'+x.sim+'='))err('no experiment called '+x.sim)}));
  o.words=words;return o}
for(const f of fs.readdirSync(SRC).filter(f=>f.endsWith('.txt')).sort()){const o=parse(f);
  fs.writeFileSync(OUT+'/'+o.id+'.json',JSON.stringify(o));
  index.push({id:o.id,subject:o.subject,month:o.month,date:o.date,week:o.week,level:o.level,topic:o.topic,title:o.title,for:o.for||'both',strand:o.strand||'',lab:o.steps.some(s=>s.b.some(x=>x.sim))});
  console.log(o.id,o.steps.length+' slides',o.questions.length+' questions')}
const W=JSON.parse(fs.readFileSync(D+'/src/writing.json','utf8'));for(const m in W){if(!/^\d{4}-\d\d$/.test(m)||!W[m].title||!W[m].prompt||!(W[m].tips||[]).length){bad++;console.error('writing.json: '+m+' needs title, prompt and tips')}if(BANNED.test(JSON.stringify(W[m]))){bad++;console.error('writing.json: banned word in '+m)}}
fs.writeFileSync(OUT+'/writing.json',JSON.stringify(W,null,1)+'\n');
fs.writeFileSync(OUT+'/index.json','[\n'+index.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');
if(bad){console.error(bad+' problems');process.exit(1)}
