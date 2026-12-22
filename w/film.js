// Film: the film plays silently until you press it; scenes move while seen; the eye at the end opens when you reach it
export async function mount(root,{still}){
  const film=root.querySelector('.play video'),go=root.querySelector('.go'),eye=root.querySelector('.open'),vids=[film,...root.querySelectorAll('.scenes video,.sound video')],run=v=>v.play().catch(()=>{});let loud=false;
  const io=new IntersectionObserver(es=>es.forEach(({target:v,isIntersecting:on})=>{if(v===film&&loud)return;on&&!still?run(v):v.pause()}),{threshold:.1});vids.forEach(v=>io.observe(v));
  const eo=new IntersectionObserver(es=>{if(!es[0].isIntersecting)return;eo.disconnect();run(eye)},{threshold:.55});if(still){eye.poster='v/fs-eye.jpg';eye.removeAttribute('src');eye.load()}else eo.observe(eye);
  // two samples, one at a time, never over the film
  const au=new Audio(),bs=[...root.querySelectorAll('.hear button')],mark=b=>bs.forEach(x=>x.setAttribute('aria-pressed',x===b));au.onended=au.onpause=()=>mark(null);mark(null);film.addEventListener('play',()=>{if(!film.muted)au.pause()});
  bs.forEach(b=>b.onclick=()=>{if(b.getAttribute('aria-pressed')==='true')return au.pause();if(loud)film.pause();au.src=b.dataset.a;au.play().then(()=>mark(b)).catch(()=>{})});
  const start=()=>{if(loud)return;loud=true;go.remove();film.loop=false;film.muted=false;film.controls=true;film.currentTime=0;run(film)};go.onclick=start;film.addEventListener('click',e=>{if(!loud){e.preventDefault();start()}});
  return()=>{io.disconnect();eo.disconnect();film.pause();au.pause()}}
