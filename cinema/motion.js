const hero=document.querySelector('.hero-video');
const pause=document.querySelector('.pause');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mobile=matchMedia('(max-width:600px)');
if(mobile.matches)hero.poster='media/hero-mobile.jpg?v=6';
hero.muted=true;
hero.loop=true;
let manual=false, heroSeen=false;
function pauseState(stopped){
 pause.setAttribute('aria-pressed',String(stopped));
 pause.setAttribute('aria-label',stopped?'Воспроизвести видео':'Приостановить видео');
}
function playHero(){
 if(document.hidden||manual||hero.ended||reduced.matches)return;
 hero.play().then(()=>pauseState(false)).catch(()=>pauseState(true));
}
pause.addEventListener('click',()=>{
 if(!hero.paused){manual=true;hero.pause();pauseState(true);return;}
 manual=false;
 if(hero.ended)hero.currentTime=0;
 hero.play().then(()=>pauseState(false)).catch(()=>pauseState(true));
});

hero.addEventListener('timeupdate',()=>{if(hero.duration)document.querySelector('.film-progress i').style.width=(hero.currentTime/hero.duration*100)+'%'});
if(typeof IntersectionObserver==='function'){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){heroSeen=true;playHero()}else if(heroSeen&&!hero.paused){hero.pause();pauseState(true)}
 }),{threshold:.08});
 observer.observe(hero);
 if(!reduced.matches){
  const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');reveal.unobserve(e.target)}}),{threshold:.05});
  document.documentElement.classList.add('js');
  document.querySelectorAll('.reveal').forEach(e=>reveal.observe(e));
 }
}else playHero();
if(reduced.matches)pauseState(true);

const buttons=[...document.querySelectorAll('.hover-film')];
let current=null;
const pending=new WeakMap();
const pointer=new WeakMap();
function stop(b){
 const v=b.querySelector('video');
 pending.set(b,(pending.get(b)||0)+1);
 if(current===b)current=null;
 v.pause();b.removeAttribute('data-playing');b.setAttribute('aria-pressed','false');
}
function playCard(b){
 const v=b.querySelector('video'),token=pending.get(b);
 if(current!==b||document.hidden)return;
 v.loop=true;v.muted=true;v.playsInline=true;
 if(v.ended)v.currentTime=0;
 v.play().then(()=>{
  if(current===b&&pending.get(b)===token)b.setAttribute('data-playing','');
 }).catch(()=>{if(current===b&&pending.get(b)===token)stop(b)});
}
function start(b){
 if(current===b){if(b.querySelector('video').paused)playCard(b);return;}
 if(current)stop(current);
 current=b;
 const v=b.querySelector('video');
 pending.set(b,(pending.get(b)||0)+1);
 if(v.currentTime>0.04)v.currentTime=0;
 b.setAttribute('aria-pressed','true');
 playCard(b);
}
buttons.forEach(b=>{
 const v=b.querySelector('video');
 v.loop=true;v.muted=true;v.playsInline=true;
 b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!reduced.matches)start(b)});
 b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')stop(b)});
 b.addEventListener('pointerdown',e=>pointer.set(b,e.pointerType));
 b.addEventListener('click',e=>{
  const kind=e.detail===0?'keyboard':pointer.get(b)||e.pointerType;
  if(kind==='mouse'&&!reduced.matches){start(b);return;}
  if(current===b)stop(b);else start(b);
 });
 b.addEventListener('keydown',e=>{if(e.key==='Escape')stop(b)});
 v.addEventListener('ended',()=>{if(current===b){v.currentTime=0;playCard(b)}});
 v.addEventListener('playing',()=>{if(current===b)b.setAttribute('data-playing','')});
});
// Some mobile browsers pause a looping media element at its boundary. Recover
// only while the user is still actively previewing this card.
setInterval(()=>{
 if(!current||document.hidden)return;
 const v=current.querySelector('video');
 if(v.paused&&v.readyState>=2)playCard(current);
},350);
if(typeof IntersectionObserver==='function'){
 const preload=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.querySelector('video').preload='auto';preload.unobserve(e.target)}}),{rootMargin:'350px 0px'});
 const offscreen=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting&&current===e.target)stop(e.target)}),{threshold:0});
 buttons.forEach(b=>{preload.observe(b);offscreen.observe(b)});
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hero.pause();if(current)stop(current)}
 else if(heroSeen&&!manual&&!hero.ended){const r=hero.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)playHero()}
});
