// Vector: a real blend. drag either shape, pull its corners, change the steps; the shapes between follow
import{lit,moving}from'./lit.js';
export async function mount(root,{still}){const box=root.querySelector('.first'),cv=box.querySelector('canvas'),num=box.querySelector('input'),N=96,A={k:0,x:.27,y:.66,r:.21},B={k:1,x:.73,y:.38,r:.19};let W=1,H=1,U=1,idle=!still,sel=null;
 const pt=(s,i)=>{const a=i/N;if(!s.k){const w=(a-.375)*Math.PI*2;return[Math.cos(w),Math.sin(w)]}const q=a*4,f=q%1*2-1;return q<1?[f,-1]:q<2?[1,f]:q<3?[-f,1]:[-1,-f]},top=80;
 const place=(s,t)=>({x:s.x*W,y:top+s.y*(H-top)+(idle?Math.sin(t*.8+s.k*2.4)*12:0),r:s.r*U});
 const L=lit(cv,(g,w,h,t)=>{W=w;H=h;U=Math.min(w*.62,(h-top)*1.05);const a=place(A,t),b=place(B,t),S=+num.value+1,P=[];for(let i=0;i<N;i++)P.push([pt(A,i),pt(B,i)]);
  for(let s=0;s<=S;s++){const u=s/S,end=!s||s===S;g.strokeStyle=end?'#DEF2FF':'#7AA4EC';g.lineWidth=end?4:2.6;g.beginPath();for(let i=0;i<N;i++){const[p,q]=P[i],x=(a.x+p[0]*a.r)*(1-u)+(b.x+q[0]*b.r)*u,y=(a.y+p[1]*a.r)*(1-u)+(b.y+q[1]*b.r)*u;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.stroke()}
  g.strokeStyle='#4d6a92';g.lineWidth=1.8;g.setLineDash([7,7]);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();g.setLineDash([]);
  for(const s of[a,b]){g.lineWidth=1.8;g.strokeStyle='#7AA4EC';g.strokeRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2);g.fillStyle='#DEF2FF';for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]])g.fillRect(s.x+i*s.r-5,s.y+j*s.r-5,10,10)}
  [[A,a],[B,b]].forEach(([s,p])=>{s.e.style.cssText=`left:${p.x-p.r}px;top:${p.y-p.r}px;width:${p.r*2}px;height:${p.r*2}px`})},{live:()=>idle});
 for(const s of[A,B]){const e=s.e=document.createElement('div');e.className='grab';e.tabIndex=0;e.setAttribute('role','group');e.setAttribute('aria-label',(s.k?'Square':'Circle')+'. Arrow keys move it');e.innerHTML='<i></i><i></i><i></i><i></i>';box.insertBefore(e,num.parentElement);
  const fix=()=>{const w=s.r*U/W,h=s.r*U/(H-top);s.x=Math.max(w*.4,Math.min(1-w*.4,s.x));s.y=Math.max(h*.8,Math.min(1-h*.8,s.y));L.redraw()};let g=null;
  e.onpointerdown=v=>{if(idle){const p=[A,B].map(q=>q.e.offsetTop+q.e.offsetHeight/2);idle=false;[A,B].forEach((q,i)=>q.y=(p[i]-top)/(H-top))}e.setPointerCapture(v.pointerId);g={x:v.clientX,y:v.clientY,sx:s.x,sy:s.y,c:v.target!==e};v.preventDefault()};
  e.onpointermove=v=>{if(!g)return;if(g.c){const r=box.getBoundingClientRect(),p=place(s,0);s.r=Math.max(.06,Math.min(.42,Math.max(Math.abs(v.clientX-r.left-p.x),Math.abs(v.clientY-r.top-p.y))/U))}else{s.x=g.sx+(v.clientX-g.x)/W;s.y=g.sy+(v.clientY-g.y)/(H-top)}fix()};e.onpointerup=e.onpointercancel=()=>g=null;
  e.onkeydown=v=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[v.key];if(!d)return;v.preventDefault();idle=false;s.x+=d[0]*.02;s.y+=d[1]*.03;fix()}}
 const lab=()=>{num.style.setProperty('--v',(num.value-num.min)/(num.max-num.min));L.redraw()};num.oninput=lab;lab();const m=moving(root,still);return()=>{L.end();m()}}
