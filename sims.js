// Interactive experiments. Each is SIMS.name=(el,{done,hit})=>{...}; call hit(i) when mission i is met.
// Canvas 2D only and at most one animation at a time, so an iPad Air 2 keeps up.
var SIMS={};
(function(){
'use strict';
const mk=(el,S,done,html)=>{el.innerHTML=`<h3>${S.title}</h3><canvas></canvas>${html}<p class="read"></p><ol>${S.missions.map((m,i)=>`<li class="${done.includes(i)?'ok':''}">${m}</li>`).join('')}</ol>`;
  const c=el.querySelector('canvas'),g=c.getContext('2d'),o={c,g,w:0,h:0,read:el.querySelector('.read'),$:q=>el.querySelector(q),
    hit0:i=>el.querySelectorAll('ol li')[i].classList.add('ok')};
  o.size=(r)=>{const w=c.clientWidth||600,d=Math.min(window.devicePixelRatio||1,2);o.w=w;o.h=Math.round(Math.max(200,Math.min(w*r,340)));c.style.height=o.h+'px';c.width=w*d;c.height=o.h*d;g.setTransform(d,0,0,d,0,0)};
  o.loop=f=>{let t=0;const k=n=>{if(!document.body.contains(el))return;const dt=Math.min((n-t)/1000||0,.05);t=n;f(dt);requestAnimationFrame(k)};requestAnimationFrame(k)};
  return o};
const slide=(id,label,min,max,step,v)=>`<label>${label}<output id="o-${id}"></output><input type="range" id="s-${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}"></label>`;
const txt=(g,s,x,y,size,col,al)=>{g.font=(size||15)+'px Andika,sans-serif';g.fillStyle=col||'#fff';g.textAlign=al||'left';g.fillText(s,x,y)};
const arrow=(g,x,y,len,col,label)=>{if(Math.abs(len)<2)return;const s=Math.sign(len);g.strokeStyle=g.fillStyle=col;g.lineWidth=6;g.beginPath();g.moveTo(x,y);g.lineTo(x+len-s*8,y);g.stroke();g.beginPath();g.moveTo(x+len,y);g.lineTo(x+len-s*16,y-10);g.lineTo(x+len-s*16,y+10);g.fill();txt(g,label,x+len/2,y-14,14,col,'center')};
const bind=(o,ids,f)=>{ids.forEach(i=>{o.$('#s-'+i).oninput=()=>{f()}})};

/* fractions: compare two fraction bars */
SIMS.fractions=(el,x)=>{const o=mk(el,SIMS.fractions,x.done,`<div class="ctl">${slide('a','Top bar: parts shaded',0,12,1,1)}${slide('b','Top bar: equal parts',1,12,1,2)}${slide('c','Bottom bar: parts shaded',0,12,1,1)}${slide('d','Bottom bar: equal parts',1,12,1,3)}</div>`),v=i=>+o.$('#s-'+i).value;
  const seen=new Set();const draw=()=>{['a','b','c','d'].forEach(i=>o.$('#o-'+i).textContent=v(i));if(v('a')>v('b'))o.$('#s-a').value=v('b');if(v('c')>v('d'))o.$('#s-c').value=v('d');['a','c'].forEach(i=>o.$('#o-'+i).textContent=v(i));
    o.size(.4);const g=o.g,W=o.w-40,H=o.h;[[v('a'),v('b'),'#f2a516',34],[v('c'),v('d'),'#5fc0dd',H/2+24]].forEach(([n,d,col,y])=>{const h=H/2-58;txt(g,n+'/'+d+' = '+(Math.round(n/d*1000)/1000)+' = '+(Math.round(n/d*1000)/10)+'%',20,y-9,17);for(let i=0;i<d;i++){g.fillStyle=i<n?col:'#1f4a61';g.fillRect(20+W*i/d+1.5,y,W/d-3,h)}});
    const p=v('a')*v('d'),q=v('c')*v('b');const lx=20+W*v('a')/v('b');g.strokeStyle='#fff';g.setLineDash([6,6]);g.lineWidth=2;g.beginPath();g.moveTo(lx,30);g.lineTo(lx,H-12);g.stroke();g.setLineDash([]);
    o.read.textContent=p===q?'Equal! '+v('a')+'/'+v('b')+' and '+v('c')+'/'+v('d')+' are the same amount.':v('a')+'/'+v('b')+(p>q?' is greater than ':' is less than ')+v('c')+'/'+v('d')+'.';
    const ok=i=>{o.hit0(i);x.hit(i)};
    if(v('a')===1&&v('b')===2&&p===q&&v('d')!==2){seen.add(v('d'));if(seen.size>=3)ok(0)}
    if(v('b')===5&&v('a')===3&&v('d')===10&&v('c')===6)ok(1);
    const diff=Math.abs(v('a')/v('b')-v('c')/v('d'));if(v('a')&&v('c')&&diff>0&&diff<.02)ok(2)};
  bind(o,['a','b','c','d'],draw);draw()};
SIMS.fractions.title='Fraction matcher';SIMS.fractions.missions=['Keep the top bar on 1/2 and find three other names for it','Show that 3/5 is the same as 60% by using tenths below','Find two fractions that are not equal but less than 0.02 apart'];

/* force: push a crate against friction */
SIMS.force=(el,x)=>{const F={Ice:.03,Wood:.3,Carpet:.6};let s='Wood',pos=0,vel=0,go=false,steady=0;
  const o=mk(el,SIMS.force,x.done,`<div class="ctl">${slide('p','Push',0,400,10,100)}${slide('m','Crate mass',10,60,5,30)}</div><div class="btns row">${Object.keys(F).map(k=>`<button data-s="${k}">${k}</button>`).join('')}<button id="go">Push</button><button id="re">Reset</button></div>`);
  const v=i=>+o.$('#s-'+i).value,ok=i=>{o.hit0(i);x.hit(i)};o.size(.42);addEventListener('resize',()=>o.size(.42));
  const ui=()=>{o.$('#o-p').textContent=v('p')+' N';o.$('#o-m').textContent=v('m')+' kg';el.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',b.dataset.s===s));o.$('#go').textContent=go?'Let go':'Push';o.$('#go').classList.toggle('on',go)};
  el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{s=b.dataset.s;ui()});o.$('#go').onclick=()=>{go=!go;ui()};o.$('#re').onclick=()=>{pos=vel=0;go=false;ui()};bind(o,['p','m'],ui);ui();
  o.loop(dt=>{const g=o.g,W=o.w,H=o.h,m=v('m'),max=F[s]*m*9.8,push=go?v('p'):0;let fr;
    if(vel<.02&&push<=max){fr=push;vel=0}else fr=max;const net=push-fr;vel=Math.max(0,vel+net/m*dt);pos+=vel*dt*60;
    if(vel>.5&&go&&Math.abs(net)<=12){steady+=dt;if(steady>2)ok(1)}else steady=0;
    if(go&&push>0&&vel===0&&push>=max*.5)ok(0);if(s==='Ice'&&!go&&vel>.5){o.coast=(o.coast||0)+dt;if(o.coast>2)ok(2)}else o.coast=0;
    g.fillStyle='#0b2636';g.fillRect(0,0,W,H);const gy=H-50;g.fillStyle={Ice:'#bfe3ee',Wood:'#a8743f',Carpet:'#8b3a4a'}[s];g.fillRect(0,gy,W,50);g.fillStyle='rgba(0,0,0,.25)';for(let i=-1;i<W/60+1;i++)g.fillRect(i*60+((-pos%60)+60)%60-60+60,gy,4,50);
    const z=50+m*1.1,cx=W/2;g.fillStyle='#d59a55';g.fillRect(cx-z/2,gy-z,z,z);g.strokeStyle='#7c4d1c';g.lineWidth=5;g.strokeRect(cx-z/2+3,gy-z+3,z-6,z-6);g.beginPath();g.moveTo(cx-z/2+5,gy-z+5);g.lineTo(cx+z/2-5,gy-5);g.stroke();
    const k=Math.min(.4,(W/2-z/2-16)/400);arrow(g,cx-z/2-6-push*k,gy-z*.6,push*k,'#ffcf6b',push+' N');arrow(g,cx+z/2+6,gy-14,-0,'#ff9a8a','');if(fr>0){const L=fr*k;g.save();arrow(g,cx+z/2+8+L,gy-16,-L,'#ff9a8a',Math.round(fr)+' N');g.restore()}
    txt(g,'Speed '+vel.toFixed(1)+' m/s',16,28,18);txt(g,'Most friction here: '+Math.round(max)+' N',16,52,15,'#bfe3ee');
    o.read.textContent=!go&&vel===0?'Nothing is pushing, so nothing changes.':vel===0?'Push and friction are balanced. The crate stays at rest.':!go?'No push now. Friction is the only sideways force, so it slows down.':Math.abs(net)<=12?'Forces are almost balanced. The crate keeps moving at a nearly steady speed.':net>0?'The push is bigger than friction. The crate speeds up.':'Friction is bigger than the push. The crate slows down.'})};
SIMS.force.title='Push the crate';SIMS.force.missions=['Push the crate without moving it','Get it moving, then balance the forces so the speed stays steady for 2 seconds','On ice, let go and watch it coast for 2 seconds'];

/* circuit: Ohm's law */
SIMS.circuit=(el,x)=>{let on=false,n=1,off=0,ph=0;const lit=new Set();
  const o=mk(el,SIMS.circuit,x.done,`<div class="ctl">${slide('v','Battery',1.5,9,1.5,3)}${slide('r','Extra resistance',0,100,5,20)}</div><div class="btns row"><button id="sw">Close the switch</button><button id="bulb">Add a second bulb</button></div>`);
  const v=i=>+o.$('#s-'+i).value,ok=i=>{o.hit0(i);x.hit(i)};o.size(.46);addEventListener('resize',()=>o.size(.46));
  const ui=()=>{o.$('#o-v').textContent=v('v')+' V';o.$('#o-r').textContent=v('r')+' Ω';o.$('#sw').textContent=on?'Open the switch':'Close the switch';o.$('#sw').classList.toggle('on',on);o.$('#bulb').textContent=n===1?'Add a second bulb':'Remove a bulb';
    const R=v('r')+n*10,I=on?v('v')/R*1000:0;if(on){lit.add('c')}else if(lit.has('c'))ok(0);if(on&&Math.abs(I-100)<3)ok(1);if(on&&n===2)ok(2);
    o.read.textContent=on?'Total resistance '+R+' Ω. Current = '+v('v')+' ÷ '+R+' = '+Math.round(I)+' milliamps.'+(I>400?' That is very bright: a real bulb this small could burn out.':''):'The switch is open. There is a gap in the loop, so no current flows.'};
  o.$('#sw').onclick=()=>{on=!on;ui()};o.$('#bulb').onclick=()=>{n=3-n;ui()};bind(o,['v','r'],ui);ui();
  o.loop(dt=>{const g=o.g,W=o.w,H=o.h,R=v('r')+n*10,I=on?v('v')/R:0,l=60,r=W-60,t=58,b=H-50,p=2*(r-l+b-t);g.fillStyle='#0b2636';g.fillRect(0,0,W,H);g.strokeStyle='#d98a4a';g.lineWidth=5;g.strokeRect(l,t,r-l,b-t);
    ph=(ph+dt*I*600)%40;if(on){g.fillStyle='#ffe27a';for(let d=ph;d<p;d+=40){let X,Y,q=d;if(q<r-l){X=l+q;Y=t}else if((q-=r-l)<b-t){X=r;Y=t+q}else if((q-=b-t)<r-l){X=r-q;Y=b}else{q-=r-l;X=l;Y=b-q}g.beginPath();g.arc(X,Y,4.5,0,7);g.fill()}}
    const my=(t+b)/2;g.fillStyle='#0b2636';g.fillRect(l-20,my-24,40,48);g.fillStyle='#f2a516';g.fillRect(l-16,my-22,32,14);g.fillStyle='#39434a';g.fillRect(l-16,my-8,32,30);txt(g,v('v')+' V',l+24,my+6,16);txt(g,'+',l,my-10,15,'#14303f','center');
    g.fillStyle='#0b2636';g.fillRect(r-16,my-34,32,68);g.fillStyle='#d9c7a2';g.fillRect(r-12,my-30,24,60);['#8b3a2a','#14303f','#b3382c'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(r-12,my-18+i*14,24,6)});txt(g,v('r')+' Ω',r-22,my+6,16,'#fff','right');
    const sx=(l+r)/2;g.fillStyle='#0b2636';g.fillRect(sx-30,b-6,60,12);g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.moveTo(sx-30,b);g.lineTo(sx+(on?30:22),on?b:b-26);g.stroke();
    for(let i=0;i<n;i++){const bx=n===1?sx:l+(r-l)*(i?.68:.32),B=Math.min(1,Math.sqrt(I/.3));if(B>0){const gr=g.createRadialGradient(bx,t-4,4,bx,t-4,24+B*44);gr.addColorStop(0,`rgba(255,226,122,${B})`);gr.addColorStop(1,'rgba(255,226,122,0)');g.fillStyle=gr;g.fillRect(bx-70,0,140,t+70)}g.fillStyle=B>0?`rgba(255,240,180,${.3+.7*B})`:'#2d5a73';g.beginPath();g.arc(bx,t-4,19,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();txt(g,'10 Ω',bx,t+38,14,'#bfe3ee','center')}})};
SIMS.circuit.title='Circuit bench';SIMS.circuit.missions=['Close the switch, then open it and see what happens to the bulb','Make the current exactly 100 milliamps (it takes some arithmetic)','Light two bulbs in one loop and compare the brightness'];

/* osmosis: a cell in salty or fresh water */
SIMS.osmosis=(el,x)=>{let size=1,kind='animal',t0=0;const dots=Array.from({length:70},()=>({x:Math.random(),y:Math.random(),a:Math.random()*6.3}));
  const o=mk(el,SIMS.osmosis,x.done,`${slide('s','Salt in the water outside',0,3,.1,.9)}<div class="btns row"><button data-k="animal">Animal cell</button><button data-k="plant">Plant cell</button></div>`);
  const ok=i=>{o.hit0(i);x.hit(i)},S=()=>+o.$('#s-s').value;o.size(.5);addEventListener('resize',()=>o.size(.5));
  const ui=()=>{o.$('#o-s').textContent=S().toFixed(1)+'%';el.querySelectorAll('[data-k]').forEach(b=>b.classList.toggle('on',b.dataset.k===kind))};el.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;size=1;ui()});bind(o,['s'],ui);ui();
  o.loop(dt=>{const g=o.g,W=o.w,H=o.h,s=S(),pl=kind==='plant',target=Math.max(.62,Math.min(pl?1.08:1.42,Math.pow(.9/Math.max(s,.25),.45)));size+=(target-size)*dt*.7;const settled=Math.abs(target-size)<.02;
    if(settled){t0+=dt;if(t0>1){if(size<.75)ok(0);if(!pl&&size>1.35)ok(1);if(pl&&s<=.2)ok(2)}}else t0=0;
    g.fillStyle='#17566f';g.fillRect(0,0,W,H);const cx=W/2,cy=H/2,R=H*.27*size;const n=Math.round(s*22);
    g.fillStyle='#fff';dots.slice(0,n).forEach(d=>{d.a+=(Math.random()-.5)*.5;d.x=(d.x+Math.cos(d.a)*dt*.03+1)%1;d.y=(d.y+Math.sin(d.a)*dt*.05+1)%1;const X=d.x*W,Y=d.y*H;if(pl?(Math.abs(X-cx)<H*.42&&Math.abs(Y-cy)<H*.36):Math.hypot(X-cx,Y-cy)<R*1.15+6)return;g.fillRect(X-3,Y-3,6,6)});
    if(pl){const w=H*.4,h=H*.33;g.fillStyle='#14475c';g.fillRect(cx-w,cy-h,w*2,h*2);g.strokeStyle='#8fce6a';g.lineWidth=10;g.strokeRect(cx-w,cy-h,w*2,h*2);const k=Math.min(1,size)*.95;g.fillStyle='#b9e39a';g.beginPath();g.ellipse(cx,cy,w*k,h*k,0,0,7);if(size>.93){g.rect(cx-w+5,cy-h+5,w*2-10,h*2-10)}g.fill();g.fillStyle='#7fc3dc';g.beginPath();g.ellipse(cx-w*.1,cy,w*k*.55,h*k*.6,0,0,7);g.fill();g.fillStyle='#3f8a3a';[[-.7,-.5],[.65,-.55],[.7,.5],[-.6,.6]].forEach(([a,b])=>{g.beginPath();g.ellipse(cx+a*w*k*.85,cy+b*h*k*.85,13,8,a,0,7);g.fill()});g.fillStyle='#6b3f86';g.beginPath();g.arc(cx+w*k*.62,cy,13,0,7);g.fill()}
    else{g.fillStyle='#f0a3a0';g.strokeStyle='#ffd9d6';g.lineWidth=5;g.beginPath();for(let a=0;a<=6.3;a+=.1){const q=size<.85?1+Math.sin(a*9)*.07:1;g.lineTo(cx+Math.cos(a)*R*1.1*q,cy+Math.sin(a)*R*q)}g.closePath();g.fill();g.stroke();g.fillStyle='#6b3f86';g.beginPath();g.arc(cx+R*.2,cy,R*.3,0,7);g.fill()}
    const dir=target-size;if(Math.abs(dir)>.02){const inn=dir>0;g.globalAlpha=Math.min(1,Math.abs(dir)*6);[0,1.57,3.14,4.71].forEach(a=>{g.save();g.translate(cx,cy);g.rotate(a);const d=(pl?H*.42:R*1.15)+14;arrow(g,inn?d+44:d,0,inn?-44:44,'#8fe3ff','');g.restore()});g.globalAlpha=1;txt(g,inn?'Water moves in':'Water moves out',16,28,17,'#8fe3ff')}else txt(g,'In balance',16,28,17,'#8fe3ff');
    o.read.textContent=size<.8?(pl?'The cell has lost water. The membrane has shrunk away from the wall, so the plant wilts.':'The cell has lost water and shrivelled.'):size>1.3?'The cell is swollen and stretched. A real animal cell could burst.':pl&&size>1.02?'The cell is full and pushes on its stiff wall. The wall stops it bursting, and the plant stands up straight.':'Water is moving in and out at about the same rate.'})};
SIMS.osmosis.title='Cell in salt water';SIMS.osmosis.missions=['Shrivel a cell','Swell an animal cell until it is close to bursting','Put a plant cell in fresh water and see what its wall does'];

/* heart: exercise and heart rate */
SIMS.heart=(el,x)=>{let hr=75,ph=0,sel=0,track=[],was=0;const A=[['Sleeping',60,65],['Resting',80,70],['Walking',110,80],['Running',170,90]];
  const o=mk(el,SIMS.heart,x.done,`<div class="btns row">${A.map((a,i)=>`<button data-a="${i}">${a[0]}</button>`).join('')}</div>`);const ok=i=>{o.hit0(i);x.hit(i)};sel=1;o.size(.46);addEventListener('resize',()=>{o.size(.46);track=[]});
  const ui=()=>el.querySelectorAll('[data-a]').forEach(b=>b.classList.toggle('on',+b.dataset.a===sel));el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(sel===3&&+b.dataset.a<2)was=1;sel=+b.dataset.a;ui()});ui();let sv=70;
  o.loop(dt=>{const g=o.g,W=o.w,H=o.h;hr+=(A[sel][1]-hr)*dt*(A[sel][1]>hr?.5:.25);sv+=(A[sel][2]-sv)*dt*.5;ph+=dt*hr/60;const p=ph%1;if(hr>160)ok(0);if(hr<64)ok(1);if(was&&hr<90)ok(2);
    const beat=p<.15?Math.sin(p/.15*3.14):p<.35&&p>.2?Math.sin((p-.2)/.15*3.14)*.55:0,ecg=p<.08?Math.sin(p/.08*3.14)*-.15:p<.12?1-Math.abs(p-.1)/.02:p<.16?-.3*(1-Math.abs(p-.14)/.02):p>.3&&p<.45?Math.sin((p-.3)/.15*3.14)*.22:0;
    track.push(ecg);const L=Math.floor(W*.5/2);if(track.length>L)track.splice(0,track.length-L);
    g.fillStyle='#0b2636';g.fillRect(0,0,W,H);const s=(H*.0105)*(1-beat*.09),cx=W*.23,cy=H*.5;g.save();g.translate(cx,cy);g.scale(s,s);g.fillStyle='#4f7fc2';g.fillRect(-20,-46,11,26);g.fillStyle='#d8453f';g.fillRect(2,-48,12,28);
    const hp=()=>{g.beginPath();g.moveTo(0,36);g.bezierCurveTo(-46,6,-34,-30,-14,-28);g.bezierCurveTo(-4,-28,0,-20,0,-17);g.bezierCurveTo(0,-20,4,-28,14,-28);g.bezierCurveTo(34,-30,46,6,0,36);g.closePath()};hp();g.save();g.clip();g.fillStyle='#4f7fc2';g.fillRect(-50,-50,50,100);g.fillStyle='#d8453f';g.fillRect(0,-50,50,100);g.restore();hp();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();g.beginPath();g.moveTo(0,-17);g.lineTo(0,36);g.stroke();g.restore();
    txt(g,'to lungs',cx-s*16,18,13,'#a9c8f2','right');txt(g,'to body',cx+s*18,18,13,'#ffb3ae');
    g.strokeStyle='#7df0a6';g.lineWidth=3;g.beginPath();track.forEach((e,i)=>g.lineTo(W*.46+i*2,H*.34-e*H*.2));g.stroke();
    txt(g,Math.round(hr)+' beats a minute',W*.46,H*.66,Math.min(24,W/22));txt(g,(hr*sv/1000).toFixed(1)+' litres pumped a minute',W*.46,H*.66+32,Math.min(18,W/28),'#bfe3ee');
    o.read.textContent=A[sel][0]+': each beat pushes out about '+Math.round(sv)+' mL of blood. '+Math.round(hr)+' beats × '+Math.round(sv)+' mL is about '+(hr*sv/1000).toFixed(1)+' L every minute.'})};
SIMS.heart.title='Heart monitor';SIMS.heart.missions=['Get the heart rate above 160 beats a minute','Let it slow down below 64','After a run, rest and watch the heart recover to under 90'];
})();
