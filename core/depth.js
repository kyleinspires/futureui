/* Depth: panes of glass at different distances in front of a wall of out-of-focus lights.
   Back to front: #back (light racks and a reflection of the main view), the panes, then #bloom.
   The racks are not decoration alone: each row plays back one of the readings the station is recording,
   and the reflections and bloom are made from the live canvases themselves. */
(()=>{
const{el,$$,loop,lerp,clamp,rgba,hex,mix,rng,noise,cvs,recs}=FX,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mk=(w=1,h=1)=>{const c=el('canvas',{width:w,height:h}),g=c.getContext('2d');return{c,g,size(w,h){if(c.width!==w||c.height!==h){c.width=w;c.height=h}g.imageSmoothingQuality='medium'}}};
/* one disc of defocused light: flat centre, slightly brighter rim */
const disc=(c,n=48)=>{const s=mk(n,n),r=n/2,G=s.g.createRadialGradient(r,r,0,r,r,r);G.addColorStop(0,rgba(c,.5));G.addColorStop(.62,rgba(c,.56));G.addColorStop(.8,rgba(c,.72));G.addColorStop(.92,rgba(c,.22));G.addColorStop(1,rgba(c,0));s.g.fillStyle=G;s.g.fillRect(0,0,n,n);return s.c};
/* pointer, tilt of the phone, or a slow drift when nobody is there; always between -1 and 1 */
const P={x:0,y:0,tx:0,ty:0,t:-9};
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){P.tx=e.clientX/innerWidth*2-1;P.ty=e.clientY/innerHeight*2-1;P.t=performance.now()/1000}},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma==null||!FX.phone)return;P.b0=lerp(P.b0??e.beta,e.beta,.02);P.tx=clamp(e.gamma/25,-1,1);P.ty=clamp((e.beta-P.b0)/20,-1,1);P.t=performance.now()/1000});

FX.depth=(z={})=>{
 const css=getComputedStyle(document.documentElement),v=n=>css.getPropertyValue(n).trim(),full=h=>h.length===4?'#'+[...h.slice(1)].map(x=>x+x).join(''):h;
 const BG=full(v('--bg')),A=full(v('--a')),COL=[A,...(z.c||[full(v('--hot'))])],SP=COL.map(c=>disc(c)),WHITE=disc(mix(A,'#ffffff',.75));
 const phone=FX.phone,back=el('canvas',{id:'back'}),bloom=el('canvas',{id:'bloom'});back.setAttribute('aria-hidden','true');bloom.setAttribute('aria-hidden','true');document.body.prepend(back);document.body.append(bloom);
 const bg=back.getContext('2d',{alpha:false}),fg=bloom.getContext('2d'),live=mk(),half=mk(),quart=mk(),lit=mk(),ink=mk();let W=1,H=1,bw=1,bh=1,lw=1,lh=1,base=null;
 const fit=()=>{W=innerWidth;H=innerHeight;const q=phone?1.1:2;bw=Math.ceil(W/q);bh=Math.ceil(H/q);back.width=bw;back.height=bh;lw=Math.ceil(W/8);lh=Math.ceil(H/8);live.size(lw,lh);half.size(lw>>1,lh>>1);quart.size(lw>>2,lh>>2);bloom.width=lw;bloom.height=lh;fg.imageSmoothingQuality='medium';lit.size(bw,bh);ink.size(bw,bh);
  base=mk(bw,bh);const g=base.g;g.fillStyle=BG;g.fillRect(0,0,bw,bh);for(const[x,y,r,c,a]of[[.12,.2,.7,COL[0],.075],[.92,.75,.75,COL[1]||A,.06],[.55,1.1,.8,COL[0],.04]]){const G=g.createRadialGradient(x*bw,y*bh,0,x*bw,y*bh,r*Math.max(bw,bh));G.addColorStop(0,rgba(c,a));G.addColorStop(1,rgba(c,0));g.fillStyle=G;g.fillRect(0,0,bw,bh)}};
 fit();addEventListener('resize',fit);

 /* ---------- panes ---------- */
 const PANE=[],add=(s,k,rot=0,glass=true,org='50% 50%')=>[].concat(s||[]).forEach(q=>$$(q).forEach(e=>{if(glass){e.classList.add('pane');if(z.frost)e.classList.add('frost')}if(getComputedStyle(e).position==='static')e.style.position='relative';if(phone)return;e.style.transformOrigin=org;e.style.willChange='transform';PANE.push({e,k,rot})}));
 const hero=document.querySelector(phone?'.hero':z.hero);
 if(!phone){add(z.hero,-11,0,false);add(z.with,-11,0,false);add(z.left,7,4.2,true,'0 50%');add(z.right,7,-4.2,true,'100% 50%');add(z.low,5);add(z.over,17,0,false)}
 else{$$('.sheet>section').forEach(e=>e.classList.add('pane'));add(z.over,0,0,false)}
 const place=()=>{for(const{e,k,rot}of PANE){const x=(P.x*k).toFixed(2),y=(P.y*k*.6).toFixed(2);e.style.transform=rot?`perspective(1500px) translate3d(${x}px,${y}px,0) rotateY(${(rot+P.x*1.6).toFixed(3)}deg) rotateX(${(-P.y*.7).toFixed(3)}deg)`:`translate3d(${x}px,${y}px,0)`+(k===-11?' scale(1.018)':'')}};

 /* ---------- the light racks: rows of lamps running away to a vanishing point ---------- */
 const R=rng(11),ROWS=phone?15:18,N=phone?13:24,LAMP=[];
 for(let r=0;r<ROWS;r++){const gap=.55+R()*.5,sp=(.004+R()*.012)*(R()<.5?-1:1),hue=R()<.62?0:1+(R()*(COL.length-1)|0),bar=R()<.4;for(let i=0;i<N;i++)if(R()<gap)LAMP.push({r,i,u:i/N,sp,hue:R()<.12?-1:Math.min(hue,COL.length-1),bar:bar&&R()<.7,k:.6+R()*.8,j:R()})}
 const NEAR=Array.from({length:phone?5:9},(_,i)=>({x:R()<.5?R()*.2:.8+R()*.2,y:R(),r:.03+R()*.055,h:i%COL.length,p:R()*9}));
 const lvl=(r,i)=>{const s=recs.length&&recs[r%recs.length];if(!s||s.m<8)return .5+.5*noise(i*.9+FX.now*.6,r*7.3);const m=Math.min(s.n,s.m),k=s.n-1-Math.floor(i/N*(m-1)),v=s.at(k);return s.hi>s.lo?clamp((v-s.lo)/(s.hi-s.lo)):.5};
 let rt=0;const ranges=()=>{for(const s of recs){let lo=1e30,hi=-1e30;for(let k=Math.max(0,s.n-s.m);k<s.n;k++){const v=s.at(k);if(v<lo)lo=v;if(v>hi)hi=v}s.lo=lo;s.hi=hi}};

 const boxes=[];let bt=9;const survey=()=>{boxes.length=0;const sh=phone&&document.querySelector('.sheet'),S=sh&&sh.getBoundingClientRect();for(const o of cvs){if(!o.c.isConnected)continue;const b=o.c.getBoundingClientRect();if(b.width<4||b.bottom<0||b.top>H||(S&&sh.contains(o.c)&&(b.bottom<S.top||b.top>S.bottom)))continue;boxes.push([o.c,b.left,b.top,b.width,b.height,S&&sh.contains(o.c)?S.top:0])}};
 let fr=0;const every=phone?3:2;
 loop((dt,t)=>{FX.now=t;fr++;if(!calm){const now=performance.now()/1000,idle=now-P.t>5,k=1-Math.exp(-dt*(idle?.9:4));P.x=lerp(P.x,idle?Math.sin(t*.21)*.75:P.tx,k);P.y=lerp(P.y,idle?Math.sin(t*.16+1)*.7:P.ty,k);place()}
  if(fr%every)return;bt+=every;if(phone||bt>24){bt=0;survey()}rt+=dt*every;if(rt>.3){rt=0;ranges()}
  /* the whole screen, small */
  const L=live.g;L.fillStyle='#000';L.fillRect(0,0,lw,lh);for(const[c,x,y,w,h,top]of boxes){if(top){L.save();L.beginPath();L.rect(0,top/8,lw,lh);L.clip()}L.drawImage(c,x/8,y/8,w/8,h/8);if(top)L.restore()}
  const h=half.g,hw=lw>>1,hh=lh>>1,q=quart.g,qw=lw>>2,qh=lh>>2;h.globalCompositeOperation='source-over';h.globalAlpha=1;h.fillStyle='#000';h.fillRect(0,0,hw,hh);h.globalCompositeOperation='lighter';h.globalAlpha=.3;for(const[a,b]of[[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]])h.drawImage(live.c,a,b,hw,hh);q.globalCompositeOperation='source-over';q.fillStyle='#000';q.fillRect(0,0,qw,qh);q.globalCompositeOperation='lighter';q.globalAlpha=.3;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])q.drawImage(half.c,a,b,qw,qh);q.globalAlpha=1;/* keep only the highlights for the bloom */h.globalCompositeOperation='multiply';h.globalAlpha=1;h.drawImage(half.c,0,0);

  /* back wall */
  const g=lit.g;g.clearRect(0,0,bw,bh);g.globalCompositeOperation='lighter';const vx=bw*(phone?.62:1.04)-P.x*bw*.012,vy=bh*(phone?.3:.44)-P.y*bh*.012,M=Math.max(bw,bh);
  for(const l of LAMP){let u=((l.u+t*l.sp)%1+1)%1;const d=1+u*u*5.5,k=1/d,x=vx+(-bw*.12-vx)*k-P.x*22*k,y=vy+((l.r+.5)/ROWS*1.7-.35-.44)*bh*1.25*k-P.y*12*k,blur=Math.abs(k-.42)*2,rad=M*(.0034+.0125*blur)*(.55+k*.8)*l.k,dx=(x/bw-.5)*2.1,dy=(y/bh-.42)*2.3,off=clamp((dx*dx+dy*dy-.12)*1.5,.16,1),a=(.1+.9*lvl(l.r,l.i))*Math.min(1,u*9,(1-u)*7)*(.95-.45*blur)*off;if(a<.02||y<-20||y>bh+20)continue;g.globalAlpha=clamp(a);const s=l.hue<0?WHITE:SP[l.hue],w=l.bar?rad*(2.5+l.j*4):rad;if(l.bar){const n=Math.min(5,Math.ceil(w/rad/1.4));for(let i=0;i<n;i++)g.drawImage(s,x-rad+i*rad*1.25,y-rad,rad*2,rad*2)}else g.drawImage(s,x-rad,y-rad,rad*2,rad*2)}g.globalAlpha=1;
  /* lamps take on the colour of whatever is live in front of them */
  const i2=ink.g;i2.globalCompositeOperation='copy';i2.drawImage(lit.c,0,0);i2.globalCompositeOperation='source-in';i2.drawImage(quart.c,0,0,bw,bh);
  bg.globalCompositeOperation='source-over';bg.globalAlpha=1;bg.drawImage(base.c,0,0);bg.globalCompositeOperation='lighter';
  /* a large, soft reflection of the main view, further away and drifting the other way */
  if(hero){const cx=.5-P.x*.02,cy=.46-P.y*.02;for(const[k,a]of[[1.75,.34],[1.3,.16]]){bg.globalAlpha=a*(phone?.8:1);bg.drawImage(quart.c,bw*(cx-k/2),bh*(cy-k/2),bw*k,bh*k)}}
  bg.globalAlpha=.72*(z.lamps??1);bg.drawImage(lit.c,0,0);bg.globalAlpha=.8;bg.drawImage(ink.c,0,0);

  /* bloom, with a few lamps so close to the eye that they are only blurs */
  fg.globalCompositeOperation='copy';fg.globalAlpha=.6*(z.bloom??1);fg.drawImage(half.c,0,0,lw,lh);fg.globalCompositeOperation='lighter';fg.globalAlpha=.24*(z.bloom??1);fg.drawImage(quart.c,0,0,lw,lh);
  for(const n of NEAR){const r=n.r*Math.max(lw,lh),x=(n.x+Math.sin(t*.05+n.p)*.03)*lw+P.x*7,y=(((n.y+t*.006)%1.2)-.1)*lh+P.y*5;fg.globalAlpha=.07+.05*Math.sin(t*.4+n.p);fg.drawImage(SP[n.h],x-r,y-r,r*2,r*2)}});
};
})();
