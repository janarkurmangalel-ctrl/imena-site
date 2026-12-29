(()=>{"use strict";
const canvas=document.querySelector("#imena-motion-canvas"),hero=canvas?.closest(".imena-motion-hero"),button=hero?.querySelector(".imena-motion-toggle");
if(!canvas||!hero||!button)return;const ctx=canvas.getContext("2d",{alpha:true});if(!ctx)return;
const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
let w=0,h=0,dpr=1,frame=0,visible=true,paused=false,elapsed=0,last=0;
const n=25,m=13,PI=Math.PI;
const ease=(v)=>Math.max(0,Math.min(1,v));
function resize(){const r=hero.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw(elapsed)}
/* The surface is generated in real time from a flowing, linked lattice.
   Perspective, irregular spacing, and travelling signals evoke an evolving enterprise network. */
function point(i,j,t){const u=i/(n-1),v=j/(m-1),q=Math.pow(v,1.58);
const mobile=w<900;const spread=w*(.48+1.23*q);const cx=w*(mobile?.49:.72)+w*.045*Math.sin(t*.17+v*2);
const x=cx+(u-.5)*spread+Math.sin(u*5.8+v*4.4-t*.45)*w*.027*(.25+q);
const y=h*(.21+.71*q)+Math.sin(u*PI*2.15+v*5-t*.47)*h*.07*(.35+q)+Math.sin(u*PI*3-v*4+t*.38)*h*.027+(u-.5)*h*(.10-.18*q);
return{x,y,q,u,v};}
function edge(a,b,alpha,light){ctx.strokeStyle=light?"rgba(221,207,166,"+alpha+")":"rgba(156,174,123,"+alpha+")";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
function draw(t){if(!w||!h)return;ctx.clearRect(0,0,w,h);let p=Array.from({length:m},(_,j)=>Array.from({length:n},(_,i)=>point(i,j,t)));
const g=ctx.createRadialGradient(w*.73,h*.72,0,w*.73,h*.72,Math.max(w,h)*.74);g.addColorStop(0,"rgba(110,135,40,.115)");g.addColorStop(.55,"rgba(45,54,30,.045)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
for(let j=0;j<m;j++){ctx.lineWidth=.65+j*.045;for(let i=0;i<n;i++){const a=p[j][i],f=.10+.17*a.q;if(i<n-1)edge(a,p[j][i+1],f,((j+i)%5===0));if(j<m-1){edge(a,p[j+1][i],f*.65,false);if((i+j)%3===0&&i<n-1)edge(a,p[j+1][i+1],f*.42,true)}}}
for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=p[j][i];if((i*7+j*3)%4===0){const lit=.32+.20*Math.sin(t*.65+i*.65+j);ctx.fillStyle="rgba(224,214,180,"+(lit*(.5+.5*a.q))+")";ctx.beginPath();ctx.arc(a.x,a.y,.65+a.q*.8,0,2*PI);ctx.fill()}}
/* Smooth travelling packets, with restrained lime accents and luminous champagne trails. */
for(let k=0;k<9;k++){const j=(k*3+2)%m;const f=((t*.042+k*.173)%1)*(n-1),i=Math.min(n-2,Math.floor(f)),v=f-i;const a=p[j][i],b=p[j][i+1];const x=a.x+(b.x-a.x)*v,y=a.y+(b.y-a.y)*v,lum=.5+.5*Math.sin(PI*v);ctx.lineWidth=1.25;edge(a,{x,y},.25+.28*lum,k%3!==0);ctx.fillStyle=k%3===0?"rgba(216,255,0,.87)":"rgba(239,225,181,.90)";ctx.shadowColor=k%3===0?"#d8ff00":"#e6d4af";ctx.shadowBlur=9;ctx.beginPath();ctx.arc(x,y,1.3+a.q*1.2,0,PI*2);ctx.fill();ctx.shadowBlur=0}
}
function sync(){const stop=paused||motion.matches||!visible||document.hidden;if(stop){if(frame)cancelAnimationFrame(frame);frame=0;last=0;draw(elapsed)}else if(!frame){last=0;frame=requestAnimationFrame(tick)}}
function tick(now){frame=0;if(last)elapsed+=Math.min((now-last)/1000,.07);last=now;draw(elapsed);if(!paused&&!motion.matches&&visible&&!document.hidden)frame=requestAnimationFrame(tick)}
button.hidden=motion.matches;button.addEventListener("click",()=>{paused=!paused;button.setAttribute("aria-pressed",String(paused));button.setAttribute("aria-label",paused?"Возобновить анимацию":"Приостановить анимацию");button.querySelector(".imena-motion-label").textContent=paused?"Воспроизвести":"Пауза";sync()});
const onPreference=()=>{button.hidden=motion.matches;sync()};if(motion.addEventListener)motion.addEventListener("change",onPreference);else motion.addListener?.(onPreference);
if("ResizeObserver"in window)new ResizeObserver(resize).observe(hero);else addEventListener("resize",resize,{passive:true});
if("IntersectionObserver"in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:0.01}).observe(hero);
document.addEventListener("visibilitychange",sync);resize();sync();
})();