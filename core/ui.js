/* Future UI shared engine. No dependencies, works from file:// and any static host. */
const FX=(()=>{
const q=new URLSearchParams(location.search),embed=q.has('embed');
/* phone layout: any narrow window, or a touch screen whose short side is phone sized. ?view=phone or ?view=desk forces one */
const isPhone=()=>q.get('view')==='phone'||(q.get('view')!=='desk'&&(innerWidth<=900||(matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<=600)));
const phone=isPhone(),root=document.documentElement,shape=()=>{root.classList.toggle('land',innerWidth>innerHeight*1.15)};root.classList.toggle('phone',phone);root.classList.toggle('desk',!phone);shape();
{let t;addEventListener('resize',()=>{shape();clearTimeout(t);t=setTimeout(()=>{if(isPhone()!==phone)location.reload()},400)})}
const cvs=[],recs=[];
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2,RAD=Math.PI/180;
const smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const gauss=(r=Math.random)=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(TAU*r());
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(x,y=0)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j),hash(i+1,j),a),lerp(hash(i,j+1),hash(i+1,j+1),a),b)*2-1};
const hex=h=>{h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const rgba=(h,a=1)=>{const c=typeof h==='string'?hex(h):h;return`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`};
const mix=(a,b,t)=>{const x=typeof a==='string'?hex(a):a,y=typeof b==='string'?hex(b):b;return[0,1,2].map(i=>lerp(x[i],y[i],t))};
/* 256-entry colour ramp from hex stops */
const ramp=stops=>{const n=stops.length-1,L=[];for(let i=0;i<256;i++){const f=i/255*n,k=Math.min(n-1,f|0);L.push(mix(stops[k],stops[k+1],f-k))}const css=L.map(c=>rgba(c));const f=t=>css[clamp(t*255|0,0,255)];f.rgb=t=>L[clamp(t*255|0,0,255)];return f};
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props){if(k==='class')e.className=props[k];else if(k in e)e[k]=props[k];else e.setAttribute(k,props[k])}e.append(...kids);return e};

/* self-sizing 2D canvas inside a .cv box */
function canvas(box,{dpr=2,gl=false,opts}={}){
 box=typeof box==='string'?$(box):box;const c=document.createElement('canvas');box.append(c);
 const o={c,box,w:1,h:1,r:1,dirty:true,onsize:null};
 if(gl){o.gl=c.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance',...opts});}else o.g=c.getContext('2d',opts);
 /* panes are shown at a slight angle, so small canvases carry spare resolution to stay sharp */
 const size=()=>{const w=box.clientWidth,h=box.clientHeight,r=Math.max(Math.min(devicePixelRatio||1,phone?Math.min(dpr,2):dpr),!phone&&!gl&&w*h<innerWidth*innerHeight*.3?1.5:0);o.w=Math.max(1,w);o.h=Math.max(1,h);o.r=r;c.width=Math.round(o.w*r);c.height=Math.round(o.h*r);if(o.g)o.g.setTransform(r,0,0,r,0,0);o.dirty=true;o.onsize&&o.onsize()};
 o.size=size;size();new ResizeObserver(size).observe(box);
 o.clear=()=>o.g.clearRect(0,0,o.w,o.h);cvs.push(o);
 return o}
/* bright line with a soft halo, without shadowBlur */
function glow(g,color,w,path,k=.16){g.lineJoin='round';g.beginPath();path(g);for(const[e,m]of[[15,.28],[8,.5],[3.5,1]]){g.strokeStyle=rgba(color,k*m);g.lineWidth=w+e;g.stroke()}g.strokeStyle=typeof color==='string'?color:rgba(color);g.lineWidth=w;g.stroke()}
function text(g,s,x,y,{size=12,color='#fff',align='left',base='alphabetic',font=getFont(),weight=400,ls=0}={}){g.font=`${weight} ${g.wd||''} ${size}px ${font}`;g.fillStyle=color;g.textAlign=align;g.textBaseline=base;if(g.letterSpacing!==undefined)g.letterSpacing=ls+'px';g.fillText(s,x,y);if(ls)g.letterSpacing='0px'}
let _font;function getFont(){return _font||(_font=getComputedStyle(document.body).fontFamily)}

/* loop: one rAF, several subscribers, paused when hidden */
const subs=[];let last=0,T=0,run=false;
function frame(n){const dt=Math.min(.05,(n-last)/1000||.016);last=n;T+=dt;for(const s of subs){if(s.every){s.acc+=dt;if(s.acc<s.every)continue;const d=s.acc;s.acc=0;s.f(d,T)}else s.f(dt,T)}requestAnimationFrame(frame)}
const loop=(f,every=0)=>{subs.push({f,every,acc:every});if(!run){run=true;requestAnimationFrame(n=>{last=n;frame(n)})}};

/* ring buffer strip chart */
class Strip{constructor(n=240,v=0){this.n=n;this.b=new Float32Array(n).fill(v);this.i=0}
 push(v){this.b[this.i]=v;this.i=(this.i+1)%this.n}
 at(k){return this.b[(this.i+k)%this.n]}
 get last(){return this.b[(this.i+this.n-1)%this.n]}
 path(g,x,y,w,h,a,b){for(let k=0;k<this.n;k++){const X=x+w*k/(this.n-1),Y=y+h-h*clamp((this.at(k)-a)/(b-a));k?g.lineTo(X,Y):g.moveTo(X,Y)}}
 draw(g,x,y,w,h,{min=0,max=1,color='#fff',width=1.4,fill=0,dot=true}={}){if(fill){g.beginPath();this.path(g,x,y,w,h,min,max);g.lineTo(x+w,y+h);g.lineTo(x,y+h);g.closePath();const G=g.createLinearGradient(0,y,0,y+h);G.addColorStop(0,rgba(color,fill));G.addColorStop(1,rgba(color,0));g.fillStyle=G;g.fill()}
  glow(g,color,width,c=>this.path(c,x,y,w,h,min,max));if(dot){g.fillStyle='#fff';g.fillRect(x+w-2,y+h-h*clamp((this.last-min)/(max-min))-2,4,4)}}}

/* orbit camera, z up */
class Orbit{constructor(box,o={}){Object.assign(this,{yaw:.6,pitch:.5,dist:10,min:.1,max:1e4,fov:1.1,spin:0,tx:0,ty:0,tz:0,pmin:-1.5,pmax:1.5,cx:.5,cy:.5,moved:0},o);this.vy=0;this.vp=0;this.down=0;this.gd=this.dist;
  const P=new Map();let pd=0;const e=typeof box==='string'?$(box):box;this.box=e;
  e.addEventListener('pointerdown',v=>{if(this.filter&&!this.filter(v))return;P.set(v.pointerId,v);this.down=P.size;this.moved=0;e.setPointerCapture(v.pointerId);this.vy=this.vp=0});
  e.addEventListener('pointermove',v=>{const p=P.get(v.pointerId);if(!p)return;const dx=v.clientX-p.clientX,dy=v.clientY-p.clientY;P.set(v.pointerId,v);if(P.size===1){this.yaw-=dx*.006;this.pitch=clamp(this.pitch+dy*.006,this.pmin,this.pmax);this.vy=-dx*.006;this.vp=dy*.006;this.moved+=Math.abs(dx)+Math.abs(dy)}else{const[a,b]=[...P.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(pd)this.gd=clamp(this.gd*pd/d,this.min,this.max);pd=d}});
  const up=v=>{P.delete(v.pointerId);this.down=P.size;pd=0};e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);
  e.addEventListener('wheel',v=>{v.preventDefault();this.gd=clamp(this.gd*Math.exp(v.deltaY*.0011),this.min,this.max)},{passive:false})}
 update(dt){if(!this.down){this.yaw+=this.vy+this.spin*dt;this.pitch=clamp(this.pitch+this.vp,this.pmin,this.pmax);const k=Math.exp(-dt*4);this.vy*=k;this.vp*=k}this.dist=Math.exp(lerp(Math.log(this.dist),Math.log(this.gd),1-Math.exp(-dt*(this.zk||7))));this.cyw=Math.cos(this.yaw);this.syw=Math.sin(this.yaw);this.cp=Math.cos(this.pitch);this.sp=Math.sin(this.pitch)}
 view(w,h){this.f=Math.min(w,h*1.4)/2/Math.tan(this.fov/2);this.ox=w*this.cx;this.oy=h*this.cy}
 /* out: [screen x, screen y, depth, px per unit] ; depth<=near means behind */
 p(x,y,z,o=[0,0,0,0]){x-=this.tx;y-=this.ty;z-=this.tz;const a=x*this.cyw+y*this.syw,b=-x*this.syw+y*this.cyw;const d=this.dist+b*this.cp-z*this.sp,u=z*this.cp+b*this.sp;const s=this.f/Math.max(d,1e-6);o[0]=this.ox+a*s;o[1]=this.oy-u*s;o[2]=d;o[3]=s;return o}}

/* WebGL2 helpers */
function program(gl,vs,fs){const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const U={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),nm=a.name.replace('[0]','');U[nm]=gl.getUniformLocation(p,nm)}
 return{p,U,use(){gl.useProgram(p)},f(k,...v){const l=U[k];if(l===undefined)return;v[0].length!==undefined?gl['uniform'+(v[1]||v[0].length)+'fv'](l,v[0]):gl['uniform'+v.length+'f'](l,...v)},i(k,v){if(U[k]!==undefined)gl.uniform1i(U[k],v)},m(k,v){if(U[k]!==undefined)gl.uniformMatrix4fv(U[k],false,v)},a:k=>gl.getAttribLocation(p,k)}}
const QUAD='const vec2 P[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 v;void main(){v=P[gl_VertexID]*.5+.5;gl_Position=vec4(P[gl_VertexID],0,1);}';
const M4={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 persp(f,a,n,z){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])},
 look(e,c,u=[0,0,1]){const s=(a,b)=>a.map((v,i)=>v-b[i]),n=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},x=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];const Z=n(s(e,c)),X=n(x(u,Z)),Y=x(Z,X);return new Float32Array([X[0],Y[0],Z[0],0,X[1],Y[1],Z[1],0,X[2],Y[2],Z[2],0,-d(X,e),-d(Y,e),-d(Z,e),1])}};

/* sound: everything is synthesised, silent until switched on */
let ac=null,out=null,snd=false;
const sound={get on(){return snd},get ctx(){return ac},get out(){return out},toggle(v=!snd){snd=v;if(snd&&!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.connect(ac.destination)}if(ac){ac.resume();out.gain.setTargetAtTime(snd?.5:0,ac.currentTime,.05)}try{localStorage.fxs=snd?1:''}catch{}},
 tone(f=880,d=.09,{type='sine',v=.12,to=f,at=0}={}){if(!snd||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)},
 tick(){this.tone(1900,.03,{v:.05})},ok(){this.tone(880,.08);this.tone(1320,.14,{at:.08})},no(){this.tone(220,.16,{type:'square',v:.06})},sweep(){this.tone(300,.5,{to:1500,v:.08})},boom(){this.tone(140,.6,{to:28,type:'triangle',v:.4})},alarm(){this.tone(620,.28,{type:'square',v:.05});this.tone(465,.28,{type:'square',v:.05,at:.3})}};

/* autopilot: performs actions while nobody is touching the console */
let idle=embed?99:0,autoOn=true,autoF=null,autoE=6,autoA=0;
['pointerdown','pointermove','keydown','wheel'].forEach(k=>addEventListener(k,e=>{if(e.isTrusted&&!embed){if(k==='pointermove'&&!e.movementX&&!e.movementY)return;idle=0;autoBtn&&autoBtn.classList.remove('live')}},{passive:true,capture:true}));
let autoBtn;const auto=(f,every=6)=>{autoF=f;autoE=every;autoA=every-1.5;loop(dt=>{idle+=dt;if(!autoOn||idle<12)return;autoBtn&&autoBtn.classList.add('live');autoA+=dt;if(autoA>=autoE){autoA=0;try{f()}catch(e){console.error(e)}}})};

function range(sel,f){const i=typeof sel==='string'?$(sel):sel;const u=()=>{i.style.setProperty('--p',(i.value-i.min)/(i.max-i.min)*100+'%')};i.addEventListener('input',()=>{u();f&&f(+i.value,true)});u();i.set=v=>{i.value=v;u();f&&f(+i.value,false)};return i}
/* pointer dragging in canvas-local coordinates */
function drag(box,{down,move,up,hover}){const e=typeof box==='string'?$(box):box;let on=false;const at=v=>{const w=e.clientWidth,h=e.clientHeight,n=v.target;if(n===e||(n.tagName==='CANVAS'&&n.parentNode===e))return[v.offsetX,v.offsetY,w,h];const b=e.getBoundingClientRect();return[(v.clientX-b.left)*w/b.width,(v.clientY-b.top)*h/b.height,w,h]};
 e.addEventListener('pointerdown',v=>{const p=at(v);if(down&&down(...p,v)===false)return;on=true;e.setPointerCapture(v.pointerId)});
 e.addEventListener('pointermove',v=>{const p=at(v);on?move&&move(...p,v):hover&&hover(...p,v)});
 const u=v=>{if(on){on=false;up&&up(...at(v),v)}};e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u);e.addEventListener('pointerleave',v=>{if(!on&&hover)hover(-1,-1,1,1,v)})}
const fmt=(v,d=0)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const set=(s,v)=>{const e=typeof s==='string'?document.getElementById(s):s;v=String(v);if(e&&e.textContent!==v)e.textContent=v};

/* phone layout: the main view stays put at the top, a row of tabs sits under it, and everything else scrolls beneath */
function phoneLayout({hero,size='46%',tabs}){
 const main=$('main'),H=el('div',{class:'hero'}),T=el('nav',{class:'tabs'}),S=el('div',{class:'sheet'}),plan=tabs.map(([n,...s])=>[n,s.flatMap(q=>$$(q))]);T.setAttribute('aria-label','Panels');
 H.append(...hero.flatMap(q=>$$(q)));let held=-1e9,cur=null;const mark=k=>{if(k!==cur){cur=k;secs.forEach(([,b],i)=>b.setAttribute('aria-current',i===k))}};const secs=plan.map(([n,es])=>{const s=el('section',{},...es);s.setAttribute('aria-label',n);S.append(s);const b=el('button',{type:'button',textContent:n});b.onclick=()=>{main.classList.remove('big');held=performance.now();mark(secs.findIndex(q=>q[1]===b));S.scrollTo({top:s.offsetTop-6,behavior:'smooth'});sound.tick()};T.append(b);return[s,b]});
 const x=el('button',{type:'button',class:'grow'},el('i'));const gl=()=>x.setAttribute('aria-label',main.classList.contains('big')?'Show the panels':'Enlarge the main view');x.onclick=()=>{main.classList.toggle('big');gl()};gl();T.append(x);
 for(const w=document.createTreeWalker(S,4);w.nextNode();){const n=w.currentNode;if(/click/i.test(n.data))n.data=n.data.replace(/click/g,'tap').replace(/Click/g,'Tap')}
 main.style.setProperty('--hero',size);main.append(H,T,S);const spy=()=>{if(performance.now()-held<900)return;const y=S.scrollTop+S.clientHeight*.3,end=S.scrollTop+S.clientHeight>S.scrollHeight-4;let k=0;secs.forEach(([s],i)=>{if(s.offsetTop<=y)k=i});if(end&&S.scrollTop>4)k=secs.length-1;mark(S.scrollTop<8?0:k)};S.addEventListener('scroll',spy,{passive:true});spy();for(const c of cvs)c.size()/* before the first frame, so nothing draws at zero width */}

function mount({id,hint='',about='',tries=[],credit='',z,m}){
 if(phone&&m)phoneLayout(m);
 const C=window.CATALOG,i=C.findIndex(c=>c.id===id),me=C[i],pv=C[(i+C.length-1)%C.length],nx=C[(i+1)%C.length];
 document.title=me.name+' · Future UI';if(embed)document.body.classList.add('embed');
 const dlg=el('dialog',{},el('h2',{textContent:me.name}),el('p',{textContent:about}),el('h3',{textContent:'Things to try'}),el('ul',{},...tries.map(t=>el('li',{textContent:t}))),el('h3',{textContent:'Keys'}),el('p',{textContent:'F full screen, left and right arrows change station, M sound, A autopilot, H index. Click any small panel to enlarge it and Escape to put it back.',hidden:phone}),...(phone?[el('p',{textContent:'Tap any small panel to enlarge it, and again to put it back. The tabs jump between panels, and the arrow beside them gives the main view the whole screen.'})]:[]),...(credit?[el('p',{},el('small',{textContent:credit}))]:[]),el('form',{method:'dialog'},el('button',{textContent:'Close'})));
 const go=c=>location.href=c.id+'.html';
 const b=(t,f,cls='r')=>{const x=el('button',{type:'button',class:cls,textContent:t});x.onclick=f;return x};
 const fs=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{});
 const sb=b('Sound off',()=>{sound.toggle();su();sound.ok()},'r opt'),su=()=>{sb.textContent=snd?'Sound on':'Sound off';sb.setAttribute('aria-pressed',snd)};
 autoBtn=b('Autopilot on',()=>{autoOn=!autoOn;au()},'r opt');const au=()=>{autoBtn.textContent='Autopilot '+(autoOn?'on':'off');autoBtn.setAttribute('aria-pressed',autoOn)};au();su();
 const rail=el('nav',{id:'rail'});rail.append(el('a',{class:'home',href:'../index.html'},el('i'),'Future UI'),el('a',{href:pv.id+'.html','aria-label':'Previous station: '+pv.name,textContent:'◂'}),el('span',{class:'here',textContent:me.name}),el('a',{href:nx.id+'.html','aria-label':'Next station: '+nx.name,textContent:'▸'}),el('span',{class:'hint',textContent:hint}),autoBtn,sb,b('Guide',()=>dlg.showModal()),b('Full screen',fs));
 document.body.append(rail,dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
 addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||dlg.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='f')fs();else if(k==='arrowright')go(nx);else if(k==='arrowleft')go(pv);else if(k==='m'){sound.toggle();su()}else if(k==='h')location.href='../index.html';else if(k==='a'){autoOn=!autoOn;au()}else if(k==='?')dlg.showModal()});
 let qt;const wake=()=>{document.body.classList.remove('quiet');clearTimeout(qt);qt=setTimeout(()=>document.fullscreenElement&&document.body.classList.add('quiet'),2600)};
 document.addEventListener('fullscreenchange',()=>{document.body.classList.toggle('fs',!!document.fullscreenElement);wake()});addEventListener('pointermove',wake);
 if(phone)dlg.querySelector('form').before(el('div',{class:'opts'},autoBtn,sb));if(!document.documentElement.requestFullscreen)rail.lastChild.remove();
 if(FX.depth)FX.depth(z);
 try{if(localStorage.fxs&&!embed)addEventListener('pointerdown',()=>{sound.toggle(true);su()},{once:true})}catch{}
}
return{$,$$,q,embed,phone,cvs,recs,clamp,lerp,smooth,TAU,RAD,rng,gauss,hash,noise,hex,rgba,mix,ramp,el,canvas,glow,text,loop,Strip,Orbit,program,QUAD,M4,sound,auto,range,drag,fmt,set,mount,pilot:()=>autoF&&autoF()}
})();
