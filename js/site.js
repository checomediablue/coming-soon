/* Checo Media Blue: shared behaviour for every page */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const root=document.documentElement;

/* ---- menus: a pill slides to the section you are in; the phone dock hides while you scroll down ---- */
const bars=$$('.nav,.dock').map(el=>{const ind=document.createElement('span');ind.className='ind';el.prepend(ind);return{el,ind}});
function mark(id){
 for(const {el,ind} of bars){
  let on=null;
  for(const a of el.querySelectorAll('a')){const hit=a.getAttribute('href')==='#'+id;hit?(a.setAttribute('aria-current','true'),on=a):a.removeAttribute('aria-current')}
  ind.style.width=on?on.offsetWidth+'px':0;if(on)ind.style.transform='translateX('+on.offsetLeft+'px)';
 }
}
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)mark(e.target.id)}),{rootMargin:'-45% 0px -50% 0px'});
$$('main section[id]').forEach(s=>spy.observe(s));
const dock=$('.dock');let lastY=scrollY;
addEventListener('scroll',()=>{
 const y=scrollY;if(Math.abs(y-lastY)<8)return;
 const end=innerHeight+y>root.scrollHeight-160;
 dock.classList.toggle('away',y>lastY&&y>200&&!end);lastY=y;
},{passive:true});
dock.addEventListener('focusin',()=>dock.classList.remove('away'));

/* ---- scroll scenes: every [data-p] element gets --p from 0 to 1, eased so it glides ---- */
const stage=$('.stage');
if(!calm&&innerHeight>520){
 root.classList.add('fx');
 const scenes=$$('[data-p]').map(el=>({el,pin:el.dataset.p==='pin',v:-1}));
 let busy=false;
 function frame(){
  let moving=false;const vh=innerHeight;
  const goals=scenes.map(s=>{const r=s.el.getBoundingClientRect();return Math.min(1,Math.max(0,s.pin?-r.top/(r.height-vh):(vh*.94-r.top)/(vh*.4+Math.min(r.height,vh*.2))))});
  scenes.forEach((s,i)=>{
   const g=goals[i];if(s.v===g)return;
   s.v=s.v<0||Math.abs(g-s.v)<.0015?g:s.v+(g-s.v)*.2;
   if(s.v!==g)moving=true;
   s.el.style.setProperty('--p',s.v.toFixed(4));
   if(s.pin){s.el.classList.toggle('near',s.v>.19);s.el.classList.toggle('past',s.v>.48)}
  });
  busy=moving;if(moving)requestAnimationFrame(frame);
 }
 const kick=()=>{if(!busy){busy=true;requestAnimationFrame(frame)}};
 addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);kick();

 /* things rise into place once, neighbours one after another; numbers count up */
 const rv=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){rv.unobserve(e.target);e.target.classList.add('in');e.target.querySelectorAll('[data-count]').forEach(count)}}),{rootMargin:'0px 0px -9% 0px'});
 $$('[data-rv]').forEach(el=>{
  if(el.getBoundingClientRect().top<innerHeight*.9)return;
  const kids=el.dataset.rv==='each'?[...el.children]:[el];
  kids.forEach((k,i)=>{k.style.setProperty('--d',Math.min(i,5));k.classList.add('rv');rv.observe(k)});
 });
}
function count(b){
 const t0=performance.now(),D=1500;b.dataset.run=1;
 (function f(t){
  const n=+b.dataset.count,k=Math.min(1,Math.max(0,(t-t0)/D));
  b.textContent=Math.round(n*(1-Math.pow(1-k,4))).toLocaleString('en-GB');
  if(k<1)requestAnimationFrame(f);
 })(t0);
}

/* ---- the big video: a different one each visit. To change the list, edit the YouTube ID, title and short name ---- */
const TOP=[
 ['oA9SBZQnA-Q','Dell XPS 13: small, light, surprisingly capable','Dell XPS 13 review'],
 ['6U6IBuZmbIk','MSI Claw 8 EX AI+: I got SteamOS running on Intel','MSI Claw SteamOS video'],
 ['o8YNA-YO1Qs','MSI MAG 274QRF-QD E2: butter-smooth gaming at 180Hz','MSI MAG 274QRF review'],
 ['aTz4njTy4hA','Why the MSI Modern MD342CQPW is my favourite ultrawide','MSI ultrawide review'],
 ['0Y31ekwGPyU','AOC U32G4U: the most flexible gaming monitor under £350?','AOC U32G4U review'],
 ['Gv3cqWUByzE','Moto E15: is this the best ‘OK’ £80 smartphone?','Moto E15 review']];

/* ---- the video: YouTube, muted. Starts by itself after cookies are accepted, or when Play is pressed ---- */
const show=$('.show');let startVideo=()=>{};
if(show){
 const screen=show.querySelector('.screen'),pause=$('#v-pause'),sound=$('#v-sound');
 const YT='https://www.youtube-nocookie.com';
 /* random for everyone; visitors who accepted cookies go through the list in order, so no repeats */
 let pick=Math.floor(Math.random()*TOP.length);
 const keep=()=>{try{localStorage.setItem('cmb_video',pick)}catch(e){}};
 try{const last=localStorage.getItem('cmb_video');if(localStorage.getItem('cmb_cookie_consent')==='accepted'&&last!==null)pick=(+last+1)%TOP.length||0}catch(e){}
 const [vid,title,short]=TOP[pick];
 screen.dataset.yt=vid;screen.dataset.title=title+", by I'm Checo Tech";
 $('.poster span').textContent='Play the '+short;
 $('.cap p').firstChild.data=title;
 $('.cap a').href='https://www.youtube.com/watch?v='+vid;
 let f=null,ready=false,playing=false,muted=true,held=false,seen=false;
 const post=o=>f&&f.contentWindow.postMessage(JSON.stringify(o),YT);
 const say=func=>post({event:'command',func,args:[]});
 const play=on=>{playing=on;if(ready)say(on?'playVideo':'pauseVideo');pause.textContent=on?'Pause':'Play'};
 function load(){
  if(f)return;const id=screen.dataset.yt;
  f=document.createElement('iframe');f.title=screen.dataset.title;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.referrerPolicy='strict-origin-when-cross-origin';
  f.src=YT+'/embed/'+id+'?autoplay='+(seen?1:0)+'&mute=1&loop=1&playlist='+id+'&playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin);
  screen.append(f);show.classList.add('playing');play(seen);
  /* knock until the player answers, then match it to what is on screen */
  let n=0;const knock=setInterval(()=>{if(ready||++n>60)return clearInterval(knock);post({event:'listening',id:1,channel:'widget'})},300);
  setTimeout(()=>show.classList.add('ready'),6000);
 }
 addEventListener('message',e=>{
  if(!f||ready||e.origin!==YT||e.source!==f.contentWindow)return;
  ready=true;show.classList.add('ready');play(seen&&!held);
 });
 /* after consent the player loads on the first scroll, so it never slows the opening */
 startVideo=()=>{keep();scrollY>0?load():addEventListener('scroll',load,{once:true,passive:true})};
 $('.poster').onclick=()=>{seen=true;load()};
 pause.onclick=()=>{held=playing;play(!playing)};
 sound.onclick=()=>{muted=!muted;say(muted?'mute':'unMute');sound.textContent=muted?'Sound on':'Mute';if(!muted&&!playing){held=false;play(true)}};
 new IntersectionObserver(es=>{seen=es[es.length-1].isIntersecting;if(f&&!held&&!calm&&seen!==playing)play(seen)},{threshold:.45}).observe(screen);
}

/* YouTube stats, cached for the visit; the numbers in the HTML stay if this fails.
   This key is public by design: restrict it to checomediablue.co.uk in Google Cloud Console. */
async function liveStats(){
 try{
  let s=null;try{s=JSON.parse(sessionStorage.getItem('cmb_yt'))}catch(e){}
  if(!s){
   const r=await fetch('https://www.googleapis.com/youtube/v3/channels?part=statistics&id=UCDKKAnNFwIjGhNDvCTycanw&key=AIzaSyAn_SpxrzLDKJZGBFxjRCvfmSjLv8gJqcU');
   if(!r.ok)return;
   s=(await r.json()).items[0].statistics;
   try{sessionStorage.setItem('cmb_yt',JSON.stringify(s))}catch(e){}
  }
  for(const [id,v] of [['yt-views',s.viewCount],['yt-subs',s.subscriberCount],['yt-videos',s.videoCount]])
   if(+v>0){const b=document.getElementById(id);b.dataset.count=v;if(!b.dataset.run&&!b.closest('.rv:not(.in)'))b.textContent=(+v).toLocaleString('en-GB')}
 }catch(e){}
}
if(document.body.dataset.stats==='live')liveStats();

/* consent (home page): nothing third-party loads before Accept */
const ck=$('#ck');
if(ck){
 const K='cmb_cookie_consent',save=v=>{try{localStorage.setItem(K,v)}catch(e){}};
 let on=false,c=null;
 const open=()=>ck.classList.add('open'),shut=()=>ck.classList.remove('open');
 function track(){
  if(on)return;on=true;
  (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","vhyyywg975");
  root.classList.add('cc');
  for(const id of ['112e43ea-27f3-4ffa-9b74-e359d51cf19e','feff6c3b-311c-46c5-8036-6eef7b176719']){
   const s=document.createElement('script');s.src='https://cdn.curator.io/published/'+id+'.js';s.async=true;s.charset='UTF-8';document.body.appendChild(s);
  }
  liveStats();if(calm)return;startVideo();
 }
 try{c=localStorage.getItem(K)}catch(e){}
 if(c==='accepted')track();else if(!c)setTimeout(open,1200);
 $('#yes').onclick=()=>{save('accepted');shut();track()};
 $('#no').onclick=()=>{save('declined');try{localStorage.removeItem('cmb_video')}catch(e){}shut();if(on)location.reload()};
 $$('[data-cookies]').forEach(b=>b.onclick=()=>{open();$('#yes').focus()});
 const hash=()=>{if(location.hash==='#cookies')open()};
 hash();addEventListener('hashchange',hash);
}
