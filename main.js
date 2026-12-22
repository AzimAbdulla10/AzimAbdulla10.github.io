{
const D=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const anim=D.classList.contains('anim');
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;
if(mouse&&!reduce)document.body.classList.add('has-mouse');

// ---------- buttons, menu, links ----------
// labels that roll on hover
const roll=b=>{const t=b.textContent.trim();b.innerHTML=`<span class="tx"><span data-t="${esc(t)}">${esc(t)}</span></span>`};
$$('.btn').forEach(roll);
const setLabel=(b,t)=>{const s=$('.tx span',b);s.textContent=t;s.dataset.t=t};

let lenis=null;
const nav=$('#nav'),mb=$('#menu'),sheet=$('#sheet'),behind=[$('#main')];
// while the menu is open the page behind it can't be reached; focus goes into the menu and comes back to the button
const setMenu=(o,restore=true)=>{const was=document.body.classList.contains('open');document.body.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?'Close menu':'Open menu');nav.classList.remove('hide');behind.forEach(el=>el.inert=o);if(lenis)o?lenis.stop():lenis.start();
 if(o&&!was)$('a',sheet).focus({preventScroll:true});else if(!o&&was&&restore&&sheet.contains(document.activeElement))mb.focus({preventScroll:true})};
mb.addEventListener('click',()=>setMenu(!document.body.classList.contains('open')));
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('open'))setMenu(false)});
matchMedia('(min-width:981px)').addEventListener('change',e=>{if(e.matches)setMenu(false)});
// sections hold still while others pass, so a place inside one is measured from its holder, which doesn't
const goTo=(t,now)=>{const s=t.closest('.sec'),top=e=>e.getBoundingClientRect().top;let y=0;
 if(t.tagName==='DETAILS'){const m=t.parentElement;m.classList.add('jump');t.open=true;t.offsetHeight;y=-70;requestAnimationFrame(()=>requestAnimationFrame(()=>m.classList.remove('jump')))}
 if(t.id!=='top')y+=(s?top(s.parentElement)+top(t)-top(s):top(t))+scrollY;if(lenis)lenis.scrollTo(y,now?{immediate:true,force:true}:{duration:1.4});else scrollTo({top:y,behavior:now||reduce?'auto':'smooth'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href'),t=id.length>1&&$(id);
 if(document.body.classList.contains('open'))setMenu(false,false);if(!t)return;e.preventDefault();
 if(a.classList.contains('skip')){t.focus({preventScroll:true});goTo($('#top'),true);return}
 goTo(t);try{history.replaceState(null,'',id)}catch(err){}});

// the nav hides while reading down and comes back on the way up
let ly=0;
addEventListener('scroll',()=>{const y=scrollY;if(!document.body.classList.contains('open'))nav.classList.toggle('hide',y>ly&&y>200);ly=y},{passive:true});

// nav spotlight: the glow rests on the section you're in and follows the mouse along the links
const caps=$('.links'),capA=$$('.links a');let spy=-2,capHot=false;
const restGlow=()=>{if(capHot)return;const a=capA[spy];if(a){caps.style.setProperty('--gx',(a.offsetLeft+a.offsetWidth/2)+'px');caps.style.setProperty('--ga','1')}else caps.style.setProperty('--ga','0')};
const part={attendance:'projects',sony:'projects',noise:'projects',spendly:'projects',timbr:'projects',more:'projects'};   // sections without a link of their own
const spyUpd=()=>{let id='';$$('.hold').forEach(h=>{if(h.getBoundingClientRect().top<=innerHeight*.4)id=h.id});const cur=capA.findIndex(a=>a.getAttribute('href')==='#'+(part[id]||id));
 if(cur!==spy){spy=cur;capA.forEach((a,i)=>a.classList.toggle('on',i===spy));restGlow()}};
addEventListener('scroll',spyUpd,{passive:true});spyUpd();
caps.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;capHot=true;caps.classList.add('hot');caps.style.setProperty('--gx',(e.clientX-caps.getBoundingClientRect().left)+'px');caps.style.setProperty('--ga','1')});
caps.addEventListener('pointerleave',()=>{capHot=false;caps.classList.remove('hot');restGlow()});
// the logo scrambles through code characters on hover
const lgT=$('.logo').firstChild;let scr=0;
$('.logo').addEventListener('pointerenter',()=>{if(scr||reduce)return;const fin='azim',gl='01<>/{}#=_';let f=0;
 scr=setInterval(()=>{lgT.textContent=[...fin].map((c,i)=>i<f/3?c:gl[Math.random()*gl.length|0]).join('');if(++f>fin.length*3){clearInterval(scr);scr=0;lgT.textContent=fin}},40)});

// typewriter
const words=['Mac apps.','digital twins.','Android apps.','ML models.','HR systems.'],typed=$('#typed');
const startTyping=()=>{if(reduce)return;let w=0,i=words[0].length,del=true;
 const step=()=>{const s=words[w];typed.textContent=s.slice(0,i);if(!del&&i===s.length){del=true;return setTimeout(step,1700)}
  if(del&&i===0){del=false;w=(w+1)%words.length}i+=del?-1:1;setTimeout(step,del?32:70)};setTimeout(step,2600)};
startTyping();

// ---------- stretch type ----------
// Anybody's letters grow in a straight line along its width axis, so a line can be fitted exactly:
// give each letter the width you'd like, then shift them all by the same amount until the line fills its box.
const MIN=50,MAX=150,ROW=.725;                     // width axis range; height of one line in em
const glyph={},probe=document.createElement('span'),lab=document.createElement('div');
lab.style.cssText='position:fixed;left:0;top:0;width:0;height:0;overflow:hidden';lab.setAttribute('aria-hidden','true');lab.append(probe);
probe.style.cssText='position:absolute;visibility:hidden;white-space:pre;font:900 1000px/1 var(--display)';
const adv=c=>{if(glyph[c])return glyph[c];const at=w=>{probe.style.fontVariationSettings=`"wdth" ${w}`;return probe.getBoundingClientRect().width/1000};
 probe.textContent=c;const a=at(MIN);return glyph[c]=[a,(at(MAX)-a)/(MAX-MIN)]};
// empty space beside the first and last letter (em at width 100), so lines end flush on their ink
const side=(c,right)=>c==="Y"?.008:/[ATVWXYJ]/.test(c)?.032:/[CGOQS]/.test(c)?.038:right?(/[LEFPRK.!]/.test(c)?.03:.056):.045;
class Line{
 constructor(text){this.el=document.createElement('span');this.el.className='ln';this.el.setAttribute('aria-hidden','true');
  this.let=[...text.toUpperCase()].map(c=>{const s=document.createElement('span');s.textContent=c;this.el.append(s);const [a,b]=adv(c);return{s,a,b,w:90,cx:0}});
  this.a=this.let.reduce((t,l)=>t+l.a,0);this.b=this.let.reduce((t,l)=>t+l.b,0);
  const n=this.let.length-1;this.let.forEach(l=>l.v=90);this.lb=side(this.let[0].s.textContent);this.rb=side(this.let[n].s.textContent,true)}
 size(W,w){return W/(this.a+this.b*(w-MIN))}       // font size at which the line fills W with letters of width w
 fit(fs,W){                                        // shift every letter by the same d until the line is exactly W wide
  const left=this.lb*this.let[0].v/100,need=W/fs+left+this.rb*this.let[this.let.length-1].v/100-this.a;let lo=-MAX,hi=MAX,d=0;
  for(let k=0;k<18;k++){d=(lo+hi)/2;let sum=0;for(const l of this.let)sum+=l.b*(clamp(l.w+d,MIN,MAX)-MIN);if(sum<need)lo=d;else hi=d}
  this.el.style.fontSize=fs.toFixed(2)+'px';this.el.style.marginLeft=(-left*fs).toFixed(2)+'px';let x=-left*fs;
  for(const l of this.let){const v=clamp(l.w+d,MIN,MAX),px=(l.a+l.b*(v-MIN))*fs;l.v=v;l.cx=x+px/2;x+=px;l.s.style.fontVariationSettings=`"wdth" ${v.toFixed(1)}`}}
 // letters ease towards 0 plus a bump at x; returns true while anything is still moving
 ease(x,amp,sig,k){let m=0;for(const l of this.let){const g=x==null?0:amp*Math.exp(-(((l.cx-x)/sig)**2)),d=g-l.w;l.w+=d*k;m=Math.max(m,Math.abs(d))}return m>.4}
}
// screen readers and find-in-page get the plain text; the letters are only for looking at
const lay=(el,text,lines)=>{const v=document.createElement('span');v.className='vh';v.textContent=text;el.replaceChildren(v,...lines.map(l=>l.el))};
const live=new Set();let ticking=false;
const tick=()=>{let go=false;live.forEach(s=>{if(s.vis&&s.step())go=true});if(go)requestAnimationFrame(tick);else ticking=false};
const wake=()=>{if(!ticking&&!reduce){ticking=true;requestAnimationFrame(tick)}};
const visIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.target.fx)e.target.fx.vis=e.isIntersecting});wake()});

// a heading whose lines each fill the width. data-rows="A|B", data-rows-s for phones, data-w = resting letter width, data-max = tallest line in vh
class Stretch{
 constructor(el){this.el=el;this.text=el.textContent.trim();el.classList.add('fx');el.fx=this;this.px=null;this.vis=true;this.build();
  live.add(this);visIO.observe(el);new ResizeObserver(()=>{if(el.clientWidth!==this.W)this.build()}).observe(el);
  if(mouse){el.addEventListener('pointermove',e=>{this.px=e.clientX-el.getBoundingClientRect().left;wake()});el.addEventListener('pointerleave',()=>{this.px=null;wake()})}}
 build(){const d=this.el.dataset,rows=((innerWidth<760&&d.rowsS)||d.rows||this.text).split('|');this.W=this.el.clientWidth;if(!this.W)return;
  this.lines=rows.map(t=>new Line(t));lay(this.el,this.text,this.lines);
  const cap=(+d.max||60)*innerHeight/100;
  this.fs=this.lines.map(l=>clamp(l.size(this.W,+d.w||96),l.size(this.W,MAX-4),Math.max(l.size(this.W,MAX-4),cap/ROW)));this.lines.forEach((l,i)=>{l.let.forEach(x=>x.w=0);l.fit(this.fs[i],this.W)})}
 step(){if(!this.lines)return false;const r=this.el.getBoundingClientRect(),p=clamp((innerHeight-r.top)/(innerHeight+r.height),0,1);
  // the pointer pulls letters wide; without one, a wide spot travels along the line as you scroll
  const x=this.px!=null?this.px:this.W*(p*1.5-.25),amp=this.px!=null?90:46;let m=false;
  this.lines.forEach((l,i)=>{if(l.ease(x,amp,this.W*.13,.14))m=true;l.fit(this.fs[i],this.W)});return m}
}
addEventListener('scroll',wake,{passive:true});

// the name: two lines share one height, and the line under the pointer takes more of it
class Name{
 constructor(el){this.el=el;this.text=el.textContent;el.classList.add('fx');el.fx=this;this.r=0;this.px=null;this.row=0;this.kick=0;this.kx=0;this.vis=true;live.add(this);visIO.observe(el);this.build()}
 build(){this.el.style.height='0';const hero=$('.hero'),cs=getComputedStyle(hero),W=this.W=this.el.clientWidth,phone=innerWidth<760;
  const room=Math.max(hero.clientHeight,0)-$('#copybox').offsetHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-(phone?90:36);
  let ls=[new Line('Azim'),new Line('Abdulla')];const lo=ls.map(l=>l.size(W,146)),hi=ls.map(l=>l.size(W,62));
  this.F=room/ROW;this.one=this.F<lo[0]+lo[1];
  if(this.one){ls=[new Line('Azim Abdulla')];this.lo=[ls[0].size(W,146)];this.hi=[ls[0].size(W,58)];this.F=clamp(this.F,this.lo[0],this.hi[0])}
  else{this.lo=lo;this.hi=hi;this.F=Math.min(this.F,hi[0]+hi[1])}
  this.lines=ls;lay(this.el,this.text,ls);ls.forEach(l=>l.let.forEach(x=>x.w=0));this.draw()}
 sizes(){if(this.one)return[this.F];const f=clamp(this.F*(.55+.13*this.r),Math.max(this.lo[0],this.F-this.hi[1]),Math.min(this.hi[0],this.F-this.lo[1]));return[f,this.F-f]}
 draw(){const s=this.sizes();this.el.style.height=(this.F*ROW)+'px';this.lines.forEach((l,i)=>l.fit(s[i],this.W))}
 point(x,y){const r=this.el.getBoundingClientRect();this.px=x-r.left;const ly=(y-r.top)/r.height;this.near=clamp(1+ly*2.2,0,1);this.row=ly<-.45?0:ly<this.sizes()[0]/this.F?1:-1;wake()}
 leave(){this.px=null;this.row=0;wake()}
 shock(x){this.kx=x-this.el.getBoundingClientRect().left;this.kick=1;wake()}
 step(){const dr=this.row-this.r;this.r+=dr*.09;this.kick*=.955;if(this.kick<.02)this.kick=0;let m=Math.abs(dr)>.004||this.kick>0;
  this.lines.forEach(l=>{const k=this.kick?this.kick*Math.cos((1-this.kick)*16)*70:0;
   if(this.kick){if(l.ease(this.kx,k,this.W*.16,.3))m=true}else if(l.ease(this.px,95*(this.near||0),this.W*.13,.13))m=true});this.draw();return m}
}

// ---------- sections ----------
// a section taller than the screen scrolls to its end before it holds still, so it needs its own height
const hRO=new ResizeObserver(es=>es.forEach(e=>e.target.style.setProperty('--h',e.target.offsetHeight+'px')));
if(anim)$$('.sec').forEach(s=>hRO.observe(s));
// true once the next section has slid over most of an element
const covered=(el,part=.35)=>{const next=el.closest('.hold').nextElementSibling;if(!next)return false;const r=el.getBoundingClientRect();return next.getBoundingClientRect().top<r.top+r.height*part};

// loops only run in sections on screen
const liveIO=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('live',e.isIntersecting)));
$$('.sec').forEach(s=>liveIO.observe(s));

// a sentence that fills in word by word as it scrolls up the screen
if(anim)$$('.fill').forEach(p=>{p.innerHTML=p.textContent.trim().split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(' ');const ws=$$('span',p);
 const upd=()=>{const r=p.getBoundingClientRect(),k=clamp((innerHeight*.9-r.top)/(innerHeight*.45+r.height),0,1)*ws.length;ws.forEach((w,i)=>{w.style.opacity=i<k?1:.2})};
 addEventListener('scroll',upd,{passive:true});upd()});

// films: they play silently while you can see them; the buttons pause them or turn the sound on
const icon=(a,b)=>`<svg class="a" viewBox="0 0 24 24" aria-hidden="true">${a}</svg><svg class="b" viewBox="0 0 24 24" aria-hidden="true">${b}</svg>`;
const wave=d=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,speaker='<path d="M4 9v6h4l5 4.5v-15L8 9z"/>';
const iPlay=icon('<path d="M7 4.5v15l12-7.5z"/>','<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'),iSound=icon(speaker+wave('M16 9l5 6m0-6l-5 6'),speaker+wave('M16 8.5a5 5 0 0 1 0 7M18.6 6a8.6 8.6 0 0 1 0 12'));
const films=[];
const film=f=>{const n=f.dataset.film;
 f.innerHTML=`<video src="media/${n}.mp4" poster="media/${n}.webp" muted loop playsinline preload="none" aria-label="${esc(f.dataset.name)}"></video><div class="fc"><button class="rb" type="button">${iPlay}</button><button class="rb" type="button">${iSound}</button></div>`;
 const v=$('video',f),[pb,sb]=$$('button',f),o={v,want:!reduce,seen:false};films.push(o);
 const ui=()=>{pb.classList.toggle('on',!v.paused);pb.setAttribute('aria-label',v.paused?'Play film':'Pause film');sb.classList.toggle('on',!v.muted);sb.setAttribute('aria-label',v.muted?'Turn sound on':'Turn sound off')};
 o.upd=()=>{const show=o.want&&o.seen&&!covered(f);if(show&&v.paused)v.play().catch(()=>{});else if(!show&&!v.paused)v.pause()};
 pb.addEventListener('click',()=>{o.want=v.paused;o.upd()});
 sb.addEventListener('click',()=>{const on=v.muted;films.forEach(x=>x.v.muted=true);v.muted=!on;if(on){o.want=true;o.upd()}});
 ['play','pause','volumechange'].forEach(e=>v.addEventListener(e,ui));ui();
 new IntersectionObserver(([e])=>{o.seen=e.isIntersecting;o.upd()},{threshold:.3}).observe(f)};
$$('.film').forEach(film);
addEventListener('scroll',()=>films.forEach(o=>{if(o.seen)o.upd()}),{passive:true});

// a film on its own, with sound
const cine=$('#cinema'),cv=$('video',cine);
$$('[data-watch]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.watch;films.forEach(o=>o.v.muted=true);cv.poster=`media/${n}.webp`;cv.src=`media/${n}.mp4`;if(lenis)lenis.stop();cine.showModal();cv.play().catch(()=>{})}));
$('button',cine).addEventListener('click',()=>cine.close());
cine.addEventListener('click',e=>{if(e.target===cine)cine.close()});
cine.addEventListener('close',()=>{cv.pause();if(lenis)lenis.start()});

// ---------- noise demo ----------
const says={off:'A normal street. The headphones are on, but nothing is being blocked.',nc:'The street goes flat. In the app this is one click, or ⌃⌥⌘1 from anywhere on your Mac.',amb:'The street stays down and voices come through, so you still hear your stop.'};
$$('.noise input').forEach(i=>i.addEventListener('change',()=>{$('.noise').dataset.mode=i.value;$('.noise .st').textContent=says[i.value]}));

// ---------- the log ----------
// Timbr's own sum: length x girth x girth / 16, in feet, at the app's default rates per cubic foot
(()=>{const cv=$('#log'),c=cv.getContext('2d'),ll=$('#ll'),lg=$('#lg');
 const woods={teak:{r:4800,face:'#eab26a',ring:'#b87434',bark:'#2f1607',grain:'#4a2710'},coconut:{r:4500,face:'#dcc7a4',ring:'#8d7252',bark:'#4d3f33',grain:'#6b5a4a'},others:{r:4000,face:'#f2cf9b',ring:'#cf9a5c',bark:'#5a3a1e',grain:'#7b5430'}};
 let wood='teak',L=10,g=5,W=0,H=0,on=false;
 // rings wobble a little, the same way every time
 const wob=(a,k)=>1+.03*Math.sin(a*3+k)+.018*Math.sin(a*5-k*2);
 const draw=()=>{if(!W)return;const w=woods[wood],small=W<700,R=g/(2*Math.PI)*Math.min(H*.36,W*.2),x=W*(small?.27:.2),y=H*.54,len=L/20*(W*(small?.6:.7)),ex=x+len,ey=y-len*.07;
  c.clearRect(0,0,W,H);c.lineCap='round';
  c.strokeStyle=w.bark;c.lineWidth=R*2;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
  c.save();c.beginPath();c.lineWidth=2;c.strokeStyle=w.grain;for(let i=1;i<8;i++){const t=-1+i*.25,o=Math.sqrt(Math.max(0,1-t*t))*R,s=(i*37%11)/11*len*.25;c.moveTo(x+o+s,y+t*R);c.lineTo(ex+o-(i*53%13)/13*len*.3,ey+t*R)}c.stroke();c.restore();
  // the tape round the log
  const tx=x+len*.55,ty=y-len*.55*.07;c.strokeStyle='#ff5a1f';c.lineCap='butt';c.lineWidth=Math.max(9,R*.13);c.beginPath();c.arc(tx,ty,R-c.lineWidth*.3,-Math.PI/2,Math.PI/2);c.stroke();
  // the sawn end
  c.fillStyle=w.bark;c.beginPath();c.arc(x,y,R,0,7);c.fill();c.fillStyle=w.face;c.beginPath();c.arc(x,y,R*.93,0,7);c.fill();
  c.strokeStyle=c.fillStyle=w.ring;c.lineWidth=2;
  if(wood==='coconut'){for(let i=0;i<150;i++){const a=i*2.4,d=R*.88*Math.sqrt(i/150);c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,1+1.6*i/150,0,7);c.fill()}}
  else for(let q=R*.09,k=0;q<R*.88;q+=Math.max(7,R*.085),k++){c.beginPath();for(let a=0;a<=6.4;a+=.1){const d=q*wob(a,k*.4);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}c.stroke()}
  // a square whose side is a quarter of the girth
  const s=R*Math.PI/2;c.strokeStyle='#15110e';c.lineWidth=4;c.lineJoin='miter';c.strokeRect(x-s/2,y-s/2,s,s);
  c.fillStyle='#15110e';c.font=`800 ${clamp(R*.26,15,34)}px Anybody,sans-serif`;c.textAlign='center';c.textBaseline='middle';const t=(+lg.value/4).toFixed(2).replace(/0$/,'')+' ft';const tw=c.measureText(t).width+14;c.fillStyle=w.face;c.fillRect(x-tw/2,y-R*.2,tw,R*.4);c.fillStyle='#15110e';c.fillText(t,x,y+1)};
 const step=()=>{const a=+ll.value-L,b=+lg.value-g;L+=a*.16;g+=b*.16;if(reduce||Math.abs(a)+Math.abs(b)<.01){L=+ll.value;g=+lg.value;on=false;draw();return}draw();requestAnimationFrame(step)};
 const say=()=>{const l=+ll.value,q=+lg.value,v=l*q*q/16;$('#lo').textContent=l+' ft';$('#go').textContent=q+' ft';$('#cft').textContent=v.toFixed(1)+' cft';$('#rs').textContent=`₹${Math.round(v*woods[wood].r).toLocaleString('en-IN')} at Timbr's default rate of ₹${woods[wood].r.toLocaleString('en-IN')} a cubic foot`;if(!on){on=true;requestAnimationFrame(step)}};
 ll.addEventListener('input',say);lg.addEventListener('input',say);$$('[name=wood]').forEach(i=>i.addEventListener('change',()=>{wood=i.value;say()}));
 new ResizeObserver(()=>{const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);draw()}).observe(cv);say();
 if(document.fonts)document.fonts.ready.then(draw)})();

// ---------- drawings for attendance and the other four projects ----------
// two colours each: currentColor from the panel, --pop for the part that matters
const rng=s=>()=>(s=s*16807%2147483647)/2147483647,P='var(--pop)',I='currentColor';
const art={
 attendance(){const r=rng(5);let s='';for(let c=0;c<14;c++){s+=`<g style="--i:${c}">`;for(let w=0;w<7;w++){const v=r(),late=v>.92;s+=`<rect x="${12+c*27}" y="${26+w*27}" width="23" height="23" fill="${late?P:I}" fill-opacity="${late?1:[.12,.3,.6,1][Math.floor(v*4.3)]}"/>`}s+='</g>'}return s},
 leave(){let s='';[14,150,286].forEach((x,i)=>{const done=i===2;s+=`<rect x="${x}" y="52" width="100" height="136" fill="${done?P:I}"/><rect x="${x+16}" y="74" width="46" height="9" fill="#fff"/><rect x="${x+16}" y="93" width="66" height="9" fill="#fff" fill-opacity=".45"/>`;
  s+=done?`<path d="M${x+28} 148l16 16 30-32" fill="none" stroke="#fff" stroke-width="9"/>`:`<circle cx="${x+50}" cy="148" r="16" fill="none" stroke="#fff" stroke-width="5"/>`;
  if(!done)s+=`<line class="fd" x1="${x+103}" y1="120" x2="${x+136}" y2="120" stroke="${I}" stroke-width="6"/>`});return s},
 placement(){const row=(y,w1,w2,o)=>`<rect x="140" y="${y}" width="120" height="44" fill="${I}" fill-opacity="${o}"/><rect x="152" y="${y+12}" width="${w1}" height="6" fill="${I}"/><rect x="152" y="${y+25}" width="${w2}" height="6" fill="${I}" fill-opacity=".5"/>`;
  return `<rect x="122" y="6" width="156" height="260" rx="24" fill="none" stroke="${I}" stroke-width="7"/><rect x="104" y="44" width="192" height="58" fill="${P}"/><rect x="120" y="60" width="86" height="9" fill="#15110e"/><rect x="120" y="78" width="136" height="9" fill="#15110e" fill-opacity=".5"/><circle class="pz" cx="296" cy="44" r="11" fill="none" stroke="${P}" stroke-width="4"/><circle cx="296" cy="44" r="11" fill="${I}"/>${row(118,62,40,.18)}${row(172,74,34,.12)}`},
 nids(){const r=rng(3),line=(a,b,f)=>{let s='';for(let x=a;x<=b;x+=8)s+=`${x},${f(x).toFixed(1)} `;return s},calm=()=>150+(r()-.5)*26,burst=x=>150-Math.sin((x-232)/56*Math.PI)*118+(r()-.5)*14,ln=(p,c,w)=>`<polyline points="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
  return `<line class="fd" x1="0" y1="84" x2="400" y2="84" stroke="${I}" stroke-opacity=".5" stroke-width="2"/>${ln(line(0,232,calm),I,4)}${ln(line(288,400,calm),I,4)}${ln(line(232,288,burst),P,8)}<circle class="pz" cx="260" cy="32" r="13" fill="none" stroke="${P}" stroke-width="4"/>`},
 oct(){const hill=x=>30*Math.exp(-(((x-200)/72)**2));let s='';for(let i=0;i<7;i++){let d='';for(let x=0;x<=400;x+=8){let y=40+i*25+hill(x)+3*Math.sin(x/26+i);if(i===3)y-=20*Math.exp(-(((x-300)/16)**2));d+=(x?'L':'M')+x+' '+y.toFixed(1)}
  s+=`<path d="${d}" fill="none" stroke="${i===3?P:I}" stroke-opacity="${i===3?1:.9-i*.1}" stroke-width="${[14,5,9,9,6,12,5][i]}"/>`}return s+`<circle class="pz" cx="300" cy="${(95+hill(300)).toFixed(0)}" r="13" fill="none" stroke="${P}" stroke-width="4"/>`}
};
$$('[data-art]').forEach(s=>{s.innerHTML=art[s.dataset.art]()});

// opening one closes another; if that pulls the opened title off the top, bring it back
$$('.more summary').forEach(s=>s.addEventListener('click',()=>setTimeout(()=>{if(s.parentElement.open&&s.getBoundingClientRect().top<0)goTo(s.parentElement)},600)));

const cp=$('#copy');
cp.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('azim.abdulla.me@gmail.com');setLabel(cp,'Copied ✓')}catch(e){setLabel(cp,'Select it above')}setTimeout(()=>setLabel(cp,'Copy email'),2000)});

// ---------- skills ----------
const places={sony:'Sony Headphone Control',hydrotwin:'HydroTwin AI',spendly:'Spendly',timbr:'Timbr',attendance:'Attendance Analytics',leave:'Leave Management',placement:'Placement Watch',nids:'Live Packet NIDS',oct:'Retinal Disease Prediction',work:'my internships'};
const wall=$('#wall'),used=$('#used');
const pickSkill=b=>{$$('button',wall).forEach(x=>x.setAttribute('aria-pressed',x===b));wall.classList.add('sel');
 const l=b.dataset.p.split(' ').map(p=>`<a href="#${p}">${places[p]}</a>`);used.innerHTML=`I used <b>${esc(b.textContent)}</b> in ${l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0]}.`};
wall.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pickSkill(b)});
if(mouse)wall.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)pickSkill(b)});

// ---------- the pipe network ----------
// A small water network solved for pressure. Bursting a junction lowers the pressure everywhere by a different amount;
// comparing what a few sensors read with every possible burst gives away which junction it was. HydroTwin's idea in miniature.
const Net=(()=>{
 const cv=$('#net'),c=cv.getContext('2d'),hero=$('.hero'),found=$('#found');
 let W=0,H=0,N=[],E=[],free=[],S=[],inv=null,n=0,B=null,drops=[],on=true,looping=false,prev=0,ptr=null,auto=0,gap=90,pipe=10,name=null;
 const build=()=>{const nw=cv.clientWidth,nh=cv.clientHeight;if(!nw||(N.length&&nw===W&&Math.abs(nh-H)<120))return;W=nw;H=nh;
  const dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0);
  gap=W<600?60:W<1100?78:92;pipe=W<600?7:10;B=null;drops=[];
  // junctions on a loose grid that leaves the text alone
  const hr=hero.getBoundingClientRect(),cb=$('#copybox').getBoundingClientRect(),pad=W<600?16:30,box={l:cb.left-hr.left-pad,r:cb.right-hr.left+pad,t:-99,b:cb.bottom-hr.top+pad};
  const cols=Math.ceil(W/gap)+1,rows=Math.ceil(H/gap)+1,id={},all=[];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const px=x*gap-gap*.15,py=y*gap-gap*.2;if(Math.random()<.1||(px>box.l&&px<box.r&&py>box.t&&py<box.b))continue;id[x+','+y]=all.length;all.push({ox:px,oy:py,x:px,y:py,g:[x,y],e:[]})}
  const ed=[];all.forEach((p,i)=>[[1,0],[0,1]].forEach(([dx,dy])=>{const j=id[(p.g[0]+dx)+','+(p.g[1]+dy)];if(j!=null&&Math.random()<.84){const e={a:i,b:j,c:.6+Math.random()*.9,o:0};ed.push(e);p.e.push(j);all[j].e.push(i)}}));
  // keep the biggest connected piece
  let best=[];const seen=new Set();all.forEach((_,i)=>{if(seen.has(i))return;const q=[i],g=[];seen.add(i);while(q.length){const k=q.pop();g.push(k);all[k].e.forEach(j=>{if(!seen.has(j)){seen.add(j);q.push(j)}})}if(g.length>best.length)best=g});best.sort((a,b)=>a-b);
  const map={};N=best.map((k,i)=>(map[k]=i,all[k]));E=ed.filter(e=>map[e.a]!=null).map(e=>({...e,a:map[e.a],b:map[e.b]}));
  // two reservoirs hold the pressure; everything else is solved
  let r1=0,r2=0;N.forEach((p,i)=>{if(p.ox-p.oy>N[r1].ox-N[r1].oy)r1=i;if(p.oy-p.ox>N[r2].oy-N[r2].ox)r2=i});
  free=N.map((_,i)=>i).filter(i=>i!==r1&&i!==r2);n=free.length;const at=new Map(free.map((k,i)=>[k,i]));N.forEach((p,i)=>{p.k=at.has(i)?at.get(i):-1});
  const A=[];for(let i=0;i<n;i++){A[i]=new Float64Array(2*n);A[i][n+i]=1}
  E.forEach(e=>{const a=N[e.a].k,b=N[e.b].k;if(a>=0)A[a][a]+=e.c;if(b>=0)A[b][b]+=e.c;if(a>=0&&b>=0){A[a][b]-=e.c;A[b][a]-=e.c}});
  for(let i=0;i<n;i++){const p=A[i][i];for(let j=i;j<2*n;j++)A[i][j]/=p;for(let k=0;k<n;k++){if(k===i)continue;const f=A[k][i];if(f)for(let j=i;j<2*n;j++)A[k][j]-=f*A[i][j]}}
  inv=A.map(r=>r.slice(n));
  const use=free.map(()=>.3+Math.random()),h=inv.map(r=>-r.reduce((t,v,i)=>t+v*use[i],0)),hd=i=>N[i].k<0?0:h[N[i].k];let mx=0;
  E.forEach(e=>{e.f=(hd(e.a)-hd(e.b))*e.c;mx=Math.max(mx,Math.abs(e.f))});E.forEach(e=>{e.f/=mx;e.d=0});
  // sensors spread as far apart as they can be
  const vis=free.filter(i=>N[i].ox>10&&N[i].ox<W-10&&N[i].oy>70&&N[i].oy<H-10);S=[vis[vis.length>>1]];const want=W<600?8:14;
  while(S.length<Math.min(want,vis.length)){let bi=vis[0],bd=-1;vis.forEach(i=>{const d=Math.min(...S.map(s=>Math.hypot(N[s].ox-N[i].ox,N[s].oy-N[i].oy)));if(d>bd){bd=d;bi=i}});S.push(bi)}
  N.forEach(p=>p.s=false);S.forEach(i=>N[i].s=true);
  if(reduce)draw(0);else start()};
 const locate=j=>{const t0=performance.now(),read=S.map(s=>inv[N[s].k][j]*(1+(Math.random()-.5)*.03));let bi=0,bc=-1;
  for(let k=0;k<n;k++){let ab=0,aa=0,bb=0;S.forEach((s,i)=>{const v=inv[N[s].k][k];ab+=v*read[i];aa+=v*v;bb+=read[i]*read[i]});const cos=ab/Math.sqrt(aa*bb);if(cos>bc){bc=cos;bi=k}}
  return{k:bi,ms:performance.now()-t0}};
 const burst=i=>{const p=N[i];if(!p||p.k<0||(B&&B.t<1.9))return;const col=inv.map(r=>r[p.k]),hd=q=>N[q].k<0?0:-col[N[q].k];let mx=0;
  E.forEach(e=>{e.d=(hd(e.a)-hd(e.b))*e.c;mx=Math.max(mx,Math.abs(e.d))});E.forEach(e=>e.d/=mx);
  const r=locate(p.k),g=free[r.k];B={i,g,t:0,lv:0,ms:r.ms,said:false};found.textContent='Pressure is dropping…';if(name)name.shock(p.x+hero.getBoundingClientRect().left);clearTimeout(auto);
  if(reduce){B.t=3;B.lv=1;say();draw(0);setTimeout(()=>{B=null;draw(0)},5000)}else start()};
 const say=()=>{B.said=true;const ms=B.ms<1?'under a millisecond':Math.round(B.ms)+' ms';
  found.textContent=B.g===B.i?`Found it: junction ${B.g}, from ${S.length} sensors in ${ms}.`:`The page says junction ${B.g}. It was ${B.i}, right next to it.`;
  if(B.g!==B.i&&!E.some(e=>(e.a===B.i&&e.b===B.g)||(e.b===B.i&&e.a===B.g)))found.textContent=`The page says junction ${B.g}, but it was ${B.i}. Sensors are noisy; try another.`};
 // a junction you can see: off the text and above the name
 const pick=()=>{const hr=hero.getBoundingClientRect(),nt=$('#name').getBoundingClientRect().top-hr.top-20,v=free.filter(i=>N[i].oy>90&&N[i].oy<nt&&N[i].ox>30&&N[i].ox<W-60&&!N[i].s);return v.length?v[Math.random()*v.length|0]:free[n>>1]};
 const draw=dt=>{c.clearRect(0,0,W,H);c.lineCap='round';
  for(const p of N){let tx=p.ox,ty=p.oy;if(ptr){const dx=p.ox-ptr.x,dy=p.oy-ptr.y,d=Math.hypot(dx,dy)||1;if(d<190){const f=(1-d/190)**2*34;tx+=dx/d*f;ty+=dy/d*f}}p.x+=(tx-p.x)*.14;p.y+=(ty-p.y)*.14}
  if(B){B.t+=dt;B.lv+=((B.t<6.4?1:0)-B.lv)*Math.min(1,dt*3)}const lv=B?B.lv:0;
  c.strokeStyle='#e4470b';c.lineWidth=pipe;c.beginPath();for(const e of E){const a=N[e.a],b=N[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)}c.stroke();
  // water running, faster towards a burst
  for(const e of E){const a=N[e.a],b=N[e.b],f=e.f+(e.d-e.f*.5)*lv*1.6,hot=lv*Math.min(1,Math.abs(e.d)*1.5);e.o-=clamp(f*70,-120,120)*dt;
   if(hot>.06){c.setLineDash([]);c.strokeStyle=`rgba(42,31,255,${hot})`;c.lineWidth=pipe;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}
   c.setLineDash([1,pipe*1.5]);c.lineDashOffset=e.o;c.strokeStyle=`rgba(255,226,206,${.35+.6*Math.min(1,Math.abs(f)*2)})`;c.lineWidth=pipe*.3;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}
  c.setLineDash([]);c.fillStyle='#c93a04';c.beginPath();for(const p of N){c.moveTo(p.x+pipe*.8,p.y);c.arc(p.x,p.y,pipe*.8,0,7)}c.fill();
  c.fillStyle='#fff3e6';c.strokeStyle='#15110e';c.lineWidth=2.5;c.beginPath();for(const i of S){const p=N[i];c.moveTo(p.x+pipe*.85,p.y);c.arc(p.x,p.y,pipe*.85,0,7)}c.fill();c.stroke();
  if(B)spray(dt);
  for(const d of drops){d.vy+=620*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.l-=dt;c.fillStyle=d.w?'#fff3e6':'#2a1fff';c.beginPath();c.arc(d.x,d.y,Math.max(0,d.r*Math.min(1,d.l*2.5)),0,7);c.fill()}drops=drops.filter(d=>d.l>0&&d.y<H+20);if(B)locator()};
 const spray=dt=>{const p=N[B.i],t=B.t;
  if(t<6.2&&dt)for(let k=0;k<3;k++){if(Math.random()<.75){const a=-Math.PI/2+(Math.random()-.5)*1.7,v=140+Math.random()*250;drops.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:2+Math.random()*4.5,l:.7+Math.random()*.7,w:Math.random()<.25})}}
  if(B.lv>.05){c.fillStyle='#2a1fff';c.beginPath();c.arc(p.x,p.y,pipe*(1+.5*B.lv+.12*Math.sin(t*30)),0,7);c.fill()}};
 const locator=()=>{const g=N[B.g],t=B.t;
  if(t>.6&&t<1.7){const u=(t-.6)/1.1;c.strokeStyle=`rgba(21,17,14,${1-u})`;c.lineWidth=3;for(const i of S){c.beginPath();c.arc(N[i].x,N[i].y,pipe+u*34,0,7);c.stroke()}}
  if(t>1.3){const u=Math.min(1,(t-1.3)/.6),k=1-(1-u)**4,out=t>6.2?Math.max(0,1-(t-6.2)*2.5):1;c.globalAlpha=out;c.strokeStyle='#15110e';c.lineWidth=4;c.beginPath();c.arc(g.x,g.y,260-(260-pipe*2.6)*k,0,7);c.stroke();
   if(u===1){if(!B.said)say();const s=`Junction ${B.g}`;c.font='700 15px "Hanken Grotesk",sans-serif';const w=c.measureText(s).width+24,x=clamp(g.x+pipe*3.4,8,W-w-8),y=clamp(g.y-pipe*3-30,70,H-40);c.fillStyle='#15110e';c.beginPath();c.roundRect(x,y,w,32,16);c.fill();c.fillStyle='#fff3e6';c.textBaseline='middle';c.fillText(s,x+12,y+17)}c.globalAlpha=1}
  if(t>7.4)B=null};
 const frame=t=>{const dt=Math.min(.05,(t-prev)/1000);prev=t;draw(dt);if(on&&!document.hidden)requestAnimationFrame(frame);else looping=false};
 const start=()=>{if(!looping&&on&&!document.hidden&&!reduce&&N.length){looping=true;prev=performance.now();requestAnimationFrame(frame)}};
 new IntersectionObserver(([e])=>{on=e.isIntersecting;start()}).observe(hero);document.addEventListener('visibilitychange',start);
 const xy=e=>{const r=hero.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
 hero.addEventListener('pointermove',e=>{ptr=xy(e);if(name)name.point(e.clientX,e.clientY)});
 const off=()=>{ptr=null;if(name)name.leave()};hero.addEventListener('pointerleave',off);hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')off()});hero.addEventListener('pointercancel',off);
 hero.addEventListener('click',e=>{if(e.target.closest('a,button'))return;const p=xy(e);let bi=-1,bd=1e9;free.forEach(i=>{const d=Math.hypot(N[i].x-p.x,N[i].y-p.y);if(d<bd){bd=d;bi=i}});burst(bi)});
 $('#burst').addEventListener('click',()=>burst(pick()));
 return{build,demo(){auto=setTimeout(()=>{if(on&&!B&&scrollY<80)burst(pick())},2600)},set name(v){name=v}}})();

// ---------- venom ----------
// "See my work" is a living liquid: it swells toward a nearby cursor, then tendrils shoot out and close around it.
// Everything is drawn as round blobs and melted together by the #goo filter, so tendrils flow out of the button edge.
if(mouse&&!reduce){
 const vc=$('#venom'),vx=vc.getContext('2d'),vb=$('#workbtn'),REACH=150;
 const tend=[-.95,-.48,0,.48,.95].map((a,i)=>({a,ext:0,tx:0,ty:0,vx:0,vy:0,k:.05+(i*3%5)*.01,ph:i*1.9,w:i===2?7:6}));
 let vp={x:-1e4,y:-1e4},vOn=false,vOther=false,prox=0;
 const vStart=()=>{if(!vOn){vOn=true;requestAnimationFrame(vFrame)}};
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;vp.x=e.clientX;vp.y=e.clientY;const ob=e.target.closest&&e.target.closest('a,button');vOther=!!ob&&ob!==vb;
  const r=vb.getBoundingClientRect();if(e.clientX>r.left-REACH-80&&e.clientX<r.right+REACH+80&&e.clientY>r.top-REACH-80&&e.clientY<r.bottom+REACH+80)vStart()},{passive:true});
 const blob=(x,y,r)=>{vx.moveTo(x+r,y);vx.arc(x,y,r,0,6.2832)};
 const vFrame=t=>{const cr=vc.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  if(vc.width!==Math.round(cr.width*dpr)||vc.height!==Math.round(cr.height*dpr)){vc.width=Math.round(cr.width*dpr);vc.height=Math.round(cr.height*dpr)}
  vx.setTransform(dpr,0,0,dpr,0,0);vx.clearRect(0,0,cr.width,cr.height);
  const r=vb.getBoundingClientRect(),ox=r.left-cr.left,oy=r.top-cr.top,hh=r.height/2,cy=oy+hh,px=vp.x-cr.left,py=vp.y-cr.top,tt=t/1000;
  // nearest point on the button's centre line; the pill is that line plus its radius
  const sx=Math.min(Math.max(px,ox+hh),ox+r.width-hh),dx0=px-sx,dy0=py-cy,dd=Math.hypot(dx0,dy0)||1,a0=Math.atan2(dy0,dx0),gap=dd-hh;
  const inside=px>=ox&&px<=ox+r.width&&py>=oy&&py<=oy+r.height,free=!inside&&!vOther,near=free&&gap<REACH;
  prox+=((free?Math.min(1,Math.max(0,1-gap/(REACH+70))):0)-prox)*.12;
  const c0=Math.cos(a0),s0=Math.sin(a0);let busy=prox>.01;
  vx.fillStyle='#15110e';vx.beginPath();
  // the button's own body, a little smaller so the real button covers it; tendrils melt into its edge
  vx.roundRect(ox+3,oy+3,r.width-6,r.height-6,hh-3);vx.globalAlpha=Math.min(1,prox*2.5);vx.fill();vx.globalAlpha=1;vx.beginPath();
  // the surface swells toward the cursor before anything reaches out
  if(prox>.01){const sw=prox*prox;blob(sx+c0*(hh-2+sw*9),cy+s0*(hh-2+sw*9),7+sw*7)}
  for(const d of tend){const ang=a0+d.a*(.7+.5*prox),ax=sx+Math.cos(ang)*(hh-6),ay=cy+Math.sin(ang)*(hh-6);
   d.ext+=((near?1:0)-d.ext)*(near?d.k:.1);
   // tips close round the cursor from different sides, like fingers
   const ga=a0+Math.PI+d.a*2.5+Math.sin(tt*2+d.ph)*.25,gx=near?px+Math.cos(ga)*13:ax,gy=near?py+Math.sin(ga)*13:ay;
   if(!d.tx){d.tx=ax;d.ty=ay}d.vx=(d.vx+(gx-d.tx)*d.k)*.8;d.vy=(d.vy+(gy-d.ty)*d.k)*.8;d.tx+=d.vx;d.ty+=d.vy;
   if(d.ext>.01||Math.hypot(d.vx,d.vy)>.05)busy=true;
   const ex=ax+(d.tx-ax)*d.ext,ey=ay+(d.ty-ay)*d.ext,len=Math.hypot(ex-ax,ey-ay);if(d.ext<.02||len<4)continue;
   const nx=-(ey-ay)/len,ny=(ex-ax)/len,bow=d.a*len*.32,b1=bow+Math.sin(tt*2.3+d.ph)*len*.08,b2=bow*.7+Math.sin(tt*2.9+d.ph+1.4)*len*.07,
    c1x=ax+(ex-ax)*.33+nx*b1,c1y=ay+(ey-ay)*.33+ny*b1,c2x=ax+(ex-ax)*.66+nx*b2,c2y=ay+(ey-ay)*.66+ny*b2,m=Math.max(8,len/2.5|0),grow=Math.min(1,.45+d.ext*.8);
   for(let i=0;i<=m;i++){const u=i/m,iu=1-u,x=iu*iu*iu*ax+3*iu*iu*u*c1x+3*iu*u*u*c2x+u*u*u*ex,y=iu*iu*iu*ay+3*iu*iu*u*c1y+3*iu*u*u*c2y+u*u*u*ey;
    blob(x,y,(3.2+(d.w-3.2)*Math.pow(iu,1.3)+Math.pow(iu,7)*7)*grow)}
   blob(ex,ey,5+d.ext*1.5)}
  vx.fill();
  if(busy||near)requestAnimationFrame(vFrame);else{vOn=false;prox=0;vx.clearRect(0,0,cr.width,cr.height)}};
}

// ---------- start, once the display face is in ----------
if(anim&&window.Lenis){lenis=new Lenis({lerp:.11});const raf=t=>{lenis.raf(t);requestAnimationFrame(raf)};requestAnimationFrame(raf)}
const go=()=>{document.body.append(lab);
 const nm=new Name($('#name'));Net.name=nm;Net.build();
 $$('[data-fx]').forEach(el=>new Stretch(el));
 let rw=innerWidth,rh=innerHeight;addEventListener('resize',()=>{if(innerWidth===rw&&Math.abs(innerHeight-rh)<(mouse?1:120))return;   // a phone hiding its address bar is not a resize
 rw=innerWidth;rh=innerHeight;nm.build();Net.build()});
 D.classList.add('ready');
 if(anim)setTimeout(()=>nm.shock(innerWidth*.3),500);
 Net.demo();
 if(location.hash.length>1){const t=$(location.hash);if(t)goTo(t,true)}};
const face=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('900 100px Anybody'),document.fonts.load('500 16px "Hanken Grotesk"')]):Promise.resolve();
Promise.race([face,new Promise(r=>setTimeout(r,3000))]).then(go,go);
}
