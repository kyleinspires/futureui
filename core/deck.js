/* Future UI cells. A deck is one canvas split into many small live instruments, each drawn from the station's own state. */
(()=>{
const{$,el,clamp,lerp,TAU,text,rgba,canvas,loop,Strip}=FX;
const cs=getComputedStyle(document.documentElement),cv=(n,d)=>{const v=cs.getPropertyValue(n).trim()||d;return/^#\w{3}$/.test(v)?'#'+[...v.slice(1)].map(c=>c+c).join(''):v};
const K={a:cv('--a','#5fd0ff'),ink:cv('--ink','#e8eef5'),dim:cv('--dim','#8a97a6'),line:cv('--line','#22303d'),hot:cv('--hot','#ff4658'),bg:cv('--bg','#040507')};

/* ---------- drawing vocabulary: every function takes the context first and paints inside the box it is given ---------- */
const V={K,
 t:(g,s,x,y,o)=>text(g,s,x,y,{size:10.5,color:K.dim,...o}),
 grid(g,x,y,w,h,nx,ny,a=.1,c=K.a){g.strokeStyle=rgba(c,a);g.lineWidth=1;g.beginPath();for(let i=0;i<=nx;i++){const X=Math.round(x+(w-1)*i/nx)+.5;g.moveTo(X,y);g.lineTo(X,y+h)}for(let i=0;i<=ny;i++){const Y=Math.round(y+(h-1)*i/ny)+.5;g.moveTo(x,Y);g.lineTo(x+w,Y)}g.stroke()},
 /* a line through any array-like or Strip; auto ranges itself when min or max is missing */
 line(g,x,y,w,h,a,{min,max,color=K.a,width=1.2,fill=.16,dot=true,n}={}){const s=a instanceof Strip,N=n||(s?a.n:a.length),k0=s&&a.m!==undefined?Math.max(0,Math.min(N-2,N-a.m)):0,at=s?k=>a.at(k):k=>a[k];if(N<2)return;if(min===undefined||max===undefined){let lo=1e30,hi=-1e30;for(let k=k0;k<N;k++){const v=at(k);if(v<lo)lo=v;if(v>hi)hi=v}const p=(hi-lo)*.08||Math.abs(hi)*.02||1;if(min===undefined)min=lo-p;if(max===undefined)max=hi+p}
  const Y=v=>y+h-h*clamp((v-min)/(max-min));g.beginPath();for(let k=k0;k<N;k++){const X=x+w*k/(N-1);k>k0?g.lineTo(X,Y(at(k))):g.moveTo(X,Y(at(k)))}g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.stroke();if(fill){g.lineTo(x+w,y+h);g.lineTo(x+w*k0/(N-1),y+h);g.closePath();g.fillStyle=rgba(color,fill);g.fill()}if(dot){g.fillStyle=K.ink;g.fillRect(x+w-2.5,Y(at(N-1))-1.5,3,3)}return Y},
 /* vertical bars; seg stacks them out of blocks, pk marks held peaks, hot recolours anything above it */
 bars(g,x,y,w,h,a,{max=1,color=K.a,hot=9e9,hotc=K.hot,gap=1,seg=0,pk,bg=0,n=a.length}={}){const b=w/n,bw=Math.max(1,b-gap),on=new Path2D(),hi=new Path2D(),off=new Path2D(),q=seg?Math.max(3,Math.floor(h/seg)):0,sh=seg?h/q:0;for(let i=0;i<n;i++){const v=clamp(a[i]/max),X=x+b*i,p=a[i]>hot?hi:on;if(seg){const m=Math.round(v*q);for(let k=0;k<q;k++)(k<m?p:off).rect(X,y+h-sh*(k+1)+1,bw,sh-1)}else p.rect(X,y+h-h*v,bw,h*v)}if(seg||bg){g.fillStyle=rgba(color,bg||.1);seg?g.fill(off):g.fillRect(x,y,w,h)}g.fillStyle=color;g.fill(on);g.fillStyle=hotc;g.fill(hi);if(pk){g.fillStyle=K.ink;for(let i=0;i<n;i++)g.fillRect(x+b*i,y+h-h*clamp(pk[i]/max)-1.5,bw,1.5)}},
 /* labelled rows: [name, value, colour?, fraction?] */
 rows(g,w,h,R,{x=0,y=0,max=12,lc=K.dim}={}){const rh=h/R.length,s=clamp(rh*.74,8,max);R.forEach((r,i)=>{const Y=y+rh*(i+.5)+s*.34;if(r[3]!==undefined){g.fillStyle=rgba(r[2]||K.a,.13);g.fillRect(x,y+rh*(i+1)-2,w,1.5);g.fillStyle=r[2]||K.a;g.fillRect(x,y+rh*(i+1)-2,w*clamp(r[3]),1.5)}V.t(g,r[0],x,Y,{size:s,color:lc});V.t(g,r[1],x+w,Y,{size:s,color:r[2]||K.ink,align:'right',weight:600})})},
 /* horizontal bars: [name, 0..1, value text, colour?] */
 hbars(g,w,h,R,{lab=.3,val=.2,seg=5,x=0,y=0}={}){const rh=h/R.length,s=clamp(rh*.74,8,11.5),X=x+w*lab,W=w*(1-lab-val);R.forEach((r,i)=>{const Y=y+rh*i,c=r[3]||K.a,bh=clamp(rh*.46,2,9),n=Math.floor(W/seg),m=Math.round(clamp(r[1])*n),on=new Path2D(),off=new Path2D();for(let k=0;k<n;k++)(k<m?on:off).rect(X+k*seg,Y+(rh-bh)/2,seg-1.2,bh);g.fillStyle=rgba(c,.13);g.fill(off);g.fillStyle=c;g.fill(on);V.t(g,r[0],x,Y+rh/2+s*.34,{size:s});if(val)V.t(g,r[2],x+w,Y+rh/2+s*.34,{size:s,color:K.ink,align:'right',weight:600})})},
 /* segmented arc gauge */
 ring(g,x,y,r,v,{w=4,n=40,color=K.a,from=-Math.PI/2,span=TAU,back=.14,gap=.28}={}){const s=span/n,on=clamp(v)*n;g.lineWidth=w;for(const f of[0,1]){g.beginPath();for(let k=0;k<n;k++){if((k<on)!==!!f)continue;const a=from+s*k;g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.arc(x,y,r,a,a+s*(1-gap),s<0)}g.strokeStyle=f?color:rgba(color,back);g.stroke()}},
 arc(g,x,y,r,a,b,c,w=1){g.beginPath();g.arc(x,y,Math.max(0,r),a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke()},
 ticks(g,x,y,r,n,len,c,rot=0,major=0,w=1){g.beginPath();for(let k=0;k<n;k++){const a=rot+k/n*TAU,l=major&&k%major===0?len*1.9:len,q=Math.cos(a),p=Math.sin(a);g.moveTo(x+q*r,y+p*r);g.lineTo(x+q*(r-l),y+p*(r-l))}g.strokeStyle=c;g.lineWidth=w;g.stroke()},
 /* an instrument bezel for the main view. Each ring: {r, v?, n?, rot?, w?, c?, k:'gauge'|'ticks'|'arcs'|'line'} */
 bezel(g,x,y,R,L){for(const q of L){const r=R*q.r,c=q.c||K.a;if(q.k==='ticks')V.ticks(g,x,y,r,q.n||72,q.w||5,rgba(c,q.a||.45),q.rot||0,q.m||0);else if(q.k==='arcs'){const n=q.n||3,s=TAU/n;for(let i=0;i<n;i++)V.arc(g,x,y,r,(q.rot||0)+i*s,(q.rot||0)+i*s+s*(q.v===undefined?.5:clamp(q.v,.02,.98)),rgba(c,q.a||.6),q.w||2)}else if(q.k==='line')V.arc(g,x,y,r,0,TAU,rgba(c,q.a||.2),q.w||1);else V.ring(g,x,y,r,q.v,{w:q.w||5,n:q.n||60,color:c,from:q.from===undefined?-Math.PI/2:q.from,span:q.span||TAU,back:q.b||.1})}},
 needle(g,x,y,r,v,{from=Math.PI*.8,span=Math.PI*1.4,n=28,color=K.a,hot}={}){V.ring(g,x,y,r,v,{w:Math.max(3,r*.13),n,from,span,color:hot!==undefined&&v>hot?K.hot:color});const a=from+span*clamp(v);g.strokeStyle=K.ink;g.lineWidth=1.6;g.beginPath();g.moveTo(x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.2);g.lineTo(x+Math.cos(a)*r*.86,y+Math.sin(a)*r*.86);g.stroke()},
 polar(g,x,y,r,a,{max=1,color=K.a,fill=.2,rot=-Math.PI/2,web=3,n=a.length}={}){g.strokeStyle=rgba(color,.16);g.lineWidth=1;for(let k=1;k<=web;k++){g.beginPath();g.arc(x,y,r*k/web,0,TAU);g.stroke()}g.beginPath();for(let i=0;i<n;i++){const q=rot+i/n*TAU,d=r*clamp(a[i]/max);g.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}g.closePath();g.fillStyle=rgba(color,fill);g.fill();g.strokeStyle=color;g.lineWidth=1.2;g.stroke()},
 /* sliding instrument tape, horizontal or vertical */
 tape(g,x,y,w,h,v,{step=1,px=22,fmt=q=>q,color=K.a,vert=false,sub=5}={}){const L=vert?h:w,c=L/2,n=Math.ceil(c/px)+1,b=Math.floor(v/step);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.strokeStyle=rgba(color,.55);g.lineWidth=1;g.beginPath();for(let k=-n;k<=n+1;k++)for(let j=0;j<sub;j++){const u=(b+k+j/sub),p=c+(u*step-v)/step*px*(vert?-1:1),l=j?4:9;if(vert){g.moveTo(x,y+p);g.lineTo(x+l,y+p)}else{g.moveTo(x+p,y);g.lineTo(x+p,y+l)}}g.stroke();for(let k=-n;k<=n+1;k++){const u=(b+k)*step,p=c+(u-v)/step*px*(vert?-1:1);vert?V.t(g,fmt(u),x+13,y+p+3.5):V.t(g,fmt(u),x+p,y+20,{align:'center'})}g.fillStyle=K.ink;g.beginPath();if(vert){g.moveTo(x,y+c-4);g.lineTo(x+7,y+c);g.lineTo(x,y+c+4)}else{g.moveTo(x+c-4,y);g.lineTo(x+c,y+7);g.lineTo(x+c+4,y)}g.fill();g.restore()},
 leds(g,x,y,w,h,nx,ny,f,color=K.a){const a=w/nx,b=h/ny,P=[0,1,2,3,4].map(()=>new Path2D());for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P[clamp(Math.round(f(j*nx+i,i,j)*4),0,4)].rect(x+a*i,y+b*j,Math.max(1,a-1.5),Math.max(1,b-1.5));P.forEach((p,i)=>{g.fillStyle=i===4?K.ink:rgba(color,[.1,.32,.6,.95][i]);g.fill(p)})},
 /* dashes that travel along a path, to show something flowing */
 flow(g,P,off,color=K.a,w=2,d=[5,6]){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=rgba(color,.2);g.lineWidth=w;g.stroke();g.setLineDash(d);g.lineDashOffset=-off;g.strokeStyle=color;g.stroke();g.setLineDash([]);g.lineDashOffset=0},
 mark(g,x,y,s=5,c=K.ink){g.strokeStyle=c;g.lineWidth=1.2;g.beginPath();g.moveTo(x-s*2,y);g.lineTo(x-s*.6,y);g.moveTo(x+s*.6,y);g.lineTo(x+s*2,y);g.moveTo(x,y-s*2);g.lineTo(x,y-s*.6);g.moveTo(x,y+s*.6);g.lineTo(x,y+s*2);g.stroke()},
 /* the raw bytes of a live Float32Array, with the ones that just changed lit up */
 hex(g,w,h,a,{size=10}={}){const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),rh=size*1.32,cw=size*1.62,ad=size*2.9,nc=Math.max(4,Math.floor((w-ad)/cw/4)*4),nr=Math.floor(h/rh),p=V._hx.get(a)||new Uint8Array(b.length),q=V._hq.get(a)||new Float32Array(b.length),W=[[],[],[]];for(let r=0;r<nr;r++){const o=r*nc;if(o>=b.length)break;V.t(g,o.toString(16).padStart(4,'0'),0,rh*(r+.8),{size,font:V.mono});for(let c=0;c<nc&&o+c<b.length;c++){const k=o+c;q[k]=b[k]!==p[k]?1:q[k]*.9;p[k]=b[k];W[q[k]>.6?2:q[k]>.15?1:0].push(b[k].toString(16).padStart(2,'0'),ad+c*cw,rh*(r+.8))}}V._hx.set(a,p);V._hq.set(a,q);[rgba(K.dim,.7),K.a,K.ink].forEach((c,i)=>{const L=W[i];for(let k=0;k<L.length;k+=3)V.t(g,L[k],L[k+1],L[k+2],{size,color:c,font:V.mono})})},_hx:new WeakMap,_hq:new WeakMap,mono:"'Kode Mono',monospace",
 list(g,w,h,L,{size=10.5,color=K.dim,first=K.ink}={}){const rh=size*1.4;for(let i=0;i<L.length&&rh*(i+1)<=h+2;i++)V.t(g,L[i],0,rh*(i+.78),{size,color:i?color:first})},
 /* magnitudes of the lowest frequency bins of a signal */
 dft(at,n,m,out=new Float32Array(m)){let mean=0;for(let i=0;i<n;i++)mean+=at(i);mean/=n;for(let k=0;k<m;k++){let r=0,q=0;const w=TAU*(k+1)/n;let c=1,s=0;const cw=Math.cos(w),sw=Math.sin(w);for(let i=0;i<n;i++){const v=(at(i)-mean)*(.5-.5*Math.cos(TAU*i/n));r+=v*c;q+=v*s;const t=c*cw-s*sw;s=s*cw+c*sw;c=t}out[k]=Math.hypot(r,q)/n*4}return out},
 /* a Strip that samples itself */
 rec(f,{n=150,hz=14}={}){const s=new Strip(n);let lead=2;s.m=0;/* the first samples are taken before the station has settled, so they are left out; m counts the real ones */loop(()=>{const v=f();if(!Number.isFinite(v)||lead-->0)return;if(!s.m)s.b.fill(v);s.push(v);s.m++},1/hz);return s},
 peaks(n,fall=.45){const v=new Float32Array(n);return{v,up(a,dt){for(let i=0;i<n;i++)v[i]=Math.max(a[i],v[i]-fall*dt)}}},
 pct:v=>Math.round(clamp(v,-9,9)*100)+'%'};
/* small pixel images: a still field, or one that scrolls a row at a time */
class Img{constructor(nx,ny){this.nx=nx;this.ny=ny;this.c=el('canvas',{width:nx,height:ny});this.g=this.c.getContext('2d');this.d=this.g.createImageData(nx,ny)}
 px(k,c,a=255){const d=this.d.data;k*=4;d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=a}
 put(){this.g.putImageData(this.d,0,0);return this}
 fill(f){for(let j=0,k=0;j<this.ny;j++)for(let i=0;i<this.nx;i++,k++){const c=f(i,j,k);if(c)this.px(k,c);else this.d.data[k*4+3]=0}return this.put()}
 draw(g,x,y,w,h,smooth=false){g.imageSmoothingEnabled=smooth;g.drawImage(this.c,x,y,w,h)}}
/* side:true scrolls right to left with time along x, otherwise newest on top */
class Fall{constructor(n,len,ramp,side=false){this.n=n;this.len=len;this.ramp=ramp;this.side=side;this.c=el('canvas',side?{width:len,height:n}:{width:n,height:len});this.g=this.c.getContext('2d');this.r=side?this.g.createImageData(1,n):this.g.createImageData(n,1)}
 push(f){const{g,c,r,n,len}=this;g.globalCompositeOperation='copy';this.side?g.drawImage(c,-1,0):g.drawImage(c,0,1);g.globalCompositeOperation='source-over';for(let i=0;i<n;i++){const v=this.ramp.rgb(f(i));r.data[i*4]=v[0];r.data[i*4+1]=v[1];r.data[i*4+2]=v[2];r.data[i*4+3]=255}g.putImageData(r,this.side?len-1:0,0)}
 draw(g,x,y,w,h,smooth=false){g.imageSmoothingEnabled=smooth;g.drawImage(this.c,x,y,w,h)}}
V.Img=Img;V.Fall=Fall;V.ramp=(...c)=>FX.ramp(c.length?c:[K.bg,rgb2(FX.mix(K.bg,K.a,.35)),K.a,K.ink]);
function rgb2(c){return'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')}

/* ---------- frames: each station picks one, so the cells still look like they belong to it ---------- */
const FRAME={
 corner(g,x,y,w,h,on){g.strokeStyle=on?K.ink:K.line;g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,h-1);const k=6,X=x+w-.5,Y=y+h-.5;x+=.5;y+=.5;g.strokeStyle=on?K.ink:K.a;g.beginPath();g.moveTo(x,y+k);g.lineTo(x,y);g.lineTo(x+k,y);g.moveTo(X-k,y);g.lineTo(X,y);g.lineTo(X,y+k);g.moveTo(X,Y-k);g.lineTo(X,Y);g.lineTo(X-k,Y);g.moveTo(x+k,Y);g.lineTo(x,Y);g.lineTo(x,Y-k);g.stroke()},
 cut(g,x,y,w,h,on){const c=10;g.beginPath();g.moveTo(x+.5,y+.5);g.lineTo(x+w-c,y+.5);g.lineTo(x+w-.5,y+c);g.lineTo(x+w-.5,y+h-.5);g.lineTo(x+c,y+h-.5);g.lineTo(x+.5,y+h-c);g.closePath();g.fillStyle=rgba(K.a,.03);g.fill();g.strokeStyle=on?K.ink:K.line;g.lineWidth=1;g.stroke();g.fillStyle=on?K.ink:K.a;g.fillRect(x,y,3,17)},
 tab(g,x,y,w,h,on){g.fillStyle=rgba(K.a,.035);g.fillRect(x,y,w,h);g.fillStyle=rgba(K.a,on?.4:.13);g.fillRect(x,y,w,17);g.fillStyle=on?K.ink:K.a;g.fillRect(x,y,w,1)},
 rule(g,x,y,w,h,on){g.fillStyle=on?K.ink:K.line;g.fillRect(x,y,w,1);g.fillStyle=on?K.ink:K.a;g.fillRect(x,y,Math.min(26,w*.3),2);g.fillStyle=rgba(K.dim,.5);for(let i=1;i<=4;i++)g.fillRect(x+w-i*5,y,1,4)},
 side(g,x,y,w,h,on){g.fillStyle=rgba(K.a,.03);g.fillRect(x,y,w,h);g.fillStyle=on?K.ink:rgba(K.a,.7);g.fillRect(x,y,2,h);g.fillStyle=K.line;g.fillRect(x,y+h-1,w,1)},
 hair(g,x,y,w,h,on){g.strokeStyle=on?K.ink:K.line;g.lineWidth=1;g.strokeRect(x+.5,y+.5,w-1,h-1)}};
const HD=18,decks=[];let zoomed=null;
function paint(g,c,x,y,w,h,t,D,on){g.wd=D.stretch;/* part of the font string, because setting a canvas font resets its width */FRAME[D.frame](g,x,y,w,h,on);const p=7;let top=4;if(c.t){top=HD+3;let s=11.5;const v=c.v?String(c.v()):'';g.font=`600 ${D.stretch||''} ${s}px ${getComputedFont()}`;const tw=g.measureText(c.t).width,vw=v?g.measureText(v).width+7:0,k=(w-p*2)/(tw+vw);/* narrow cells: shrink a little to keep the value, and drop it only when that is not enough */c.tight=v&&k<.78;s*=clamp(c.tight?(w-p*2)/tw:k,.78,1);text(g,c.t,x+p,y+13,{size:s,weight:600,color:on?K.ink:K.a});if(v){if(!c.tight)text(g,v,x+w-p,y+13,{size:s,weight:600,color:K.ink,align:'right'})}}
 const W=w-p*2,H=h-top-p;if(W<8||H<8)return;g.save();g.beginPath();g.rect(x+1,y+top-2,w-2,h-top);g.clip();g.translate(x+p,y+top);try{c.d(g,W,H,t)}catch(e){if(!c.err){c.err=e;console.error(`cell "${c.t}"`,e)}}g.restore()}
let cf;const getComputedFont=()=>cf||(cf=getComputedStyle(document.body).fontFamily);

/* cells: {t title, v value(), at:[col,row,colspan,rowspan], d draw(g,w,h,t), s step(dt,t), n draw every nth frame} */
function deck(sel,opt,cells){const box=typeof sel==='string'?$(sel):sel,D={cols:[1],rows:[1],gap:6,pad:6,frame:'corner',mh:132,...opt};box.classList.add('cv','dk');let R=[],fr=0,vis=true,hot=-1,ph=0;const narrow=()=>FX.phone;
 const tracks=(W,T,o)=>{const s=T.reduce((a,b)=>a+b,0),u=(W-D.gap*(T.length-1))/s,P=[];let x=o;for(const q of T){P.push([x,q*u]);x+=q*u+D.gap}return P};
 /* phone: pack the cells into full-width rows, keeping roughly the proportions they have on a large screen */
 const shape=c=>{const[,,cs=1,rs=1]=c.at,[a,b]=c.at,sum=(T,i,n)=>T.slice(i,i+n).reduce((q,v)=>q+v,0)/T.reduce((q,v)=>q+v,0)*T.length;return clamp(sum(D.cols,a,cs)*160/(sum(D.rows,b,rs)*(D.rows.length>1?135:110)),1.12,2.5)};
 const mob=()=>{if(!narrow())return;const P=D.pad,W=Math.max(200,box.clientWidth)-P*2,want=W/124;R=[];let row=[],sum=0,y=P;const S=cells.map(c=>c.wide?want:shape(c)),flush=()=>{if(!row.length)return;const h=Math.round(clamp((W-D.gap*(row.length-1))/sum,104,row.length>1?178:150)),u=(W-D.gap*(row.length-1))/sum;let x=P;for(const i of row){R[i]=[x,y,S[i]*u,h].map(Math.round);x+=S[i]*u+D.gap}y+=h+D.gap;row=[];sum=0};
  cells.forEach((c,i)=>{const left=S.slice(i).reduce((q,v)=>q+v,0);if(row.length&&(sum+S[i]>want*1.12||(sum>want*.72&&left>=want*.7&&left<=want*1.1)))flush();row.push(i);sum+=S[i]});flush();ph=y-D.gap+P;if(box.style.height!==ph+'px')box.style.height=ph+'px'};mob();
 const C=canvas(box,{dpr:2}),lay=()=>{const P=D.pad;if(narrow())mob();else{const X=tracks(C.w-P*2,D.cols,P),Y=tracks(C.h-P*2,D.rows,P);R=cells.map(({at:[a,b,c=1,d=1]})=>{const x=X[a][0],y=Y[b][0],r=X[a+c-1],q=Y[b+d-1];return[x,y,r[0]+r[1]-x,q[0]+q[1]-y].map(Math.round)})}C.dirty=true};C.onsize=lay;lay();
 new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;C.dirty=true}).observe(box);
 C.c.setAttribute('role','img');C.c.setAttribute('aria-label','Live readouts: '+cells.map(c=>c.t).filter(Boolean).join(', '));
 const hit=e=>{const x=e.offsetX,y=e.offsetY;return R.findIndex(r=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3])};
 C.c.addEventListener('pointermove',e=>{const i=hit(e);if(i!==hot){hot=i;C.dirty=true;C.c.style.cursor=i<0?'':'zoom-in'}});C.c.addEventListener('pointerleave',()=>{hot=-1;C.dirty=true});C.c.addEventListener('click',e=>{const i=hit(e);if(i>=0)enlarge(cells[i],R[i],D)});
 loop((dt,t)=>{fr++;for(const c of cells)c.s&&c.s(dt,t);if(!vis)return;const all=C.dirty;if(all){C.clear();C.dirty=false;}cells.forEach((c,i)=>{if(!all&&(fr+i)%(c.n||2))return;const[x,y,w,h]=R[i];if(w<10||h<10)return;if(D.back){C.g.clearRect(x,y,w,h);C.g.fillStyle=rgba(K.bg,D.back);C.g.fillRect(x,y,w,h)}else C.g.clearRect(x,y,w,h);paint(C.g,c,x,y,w,h,t,D,i===hot)})});
 const o={cells,C,D,get R(){return R}};decks.push(o);return o}

/* click a cell to see it large; it keeps running */
function enlarge(c,r,D){if(zoomed)zoomed();const k=Math.min(innerWidth*(FX.phone?.94:.8)/r[2],innerHeight*.76/r[3],5),b=el('div',{class:'cv zcell',style:`width:${r[2]*k}px;height:${r[3]*k}px`}),m=el('div',{class:'zoom',role:'dialog','aria-label':c.t||'Cell'},b);document.body.append(m);const C=canvas(b,{dpr:2});let live=true;const key=e=>{if(e.key==='Escape')zoomed&&zoomed()};zoomed=()=>{live=false;zoomed=null;m.remove();removeEventListener('keydown',key);removeEventListener('resize',zoomed)};m.addEventListener('click',()=>zoomed&&zoomed());addEventListener('keydown',key);FX.sound.tick();
 const f=n=>{if(!live)return;C.clear();C.g.save();C.g.scale(k,k);paint(C.g,c,0,0,r[2],r[3],n/1000,D,false);C.g.restore();requestAnimationFrame(f)};requestAnimationFrame(f)}
Object.assign(FX,{V,deck,decks});
})();
