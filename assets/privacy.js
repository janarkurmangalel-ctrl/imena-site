(()=>{"use strict";
const key="imena_privacy_v1", read=()=>{try{return localStorage.getItem(key)}catch{return null}},save=v=>{try{localStorage.setItem(key,v)}catch{}};
let decision=read(),loaded=false;
function enable(){if(loaded||decision!=="analytics")return;loaded=true;window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};const script=document.createElement("script");script.src="/_vercel/insights/script.js";script.defer=true;script.dataset.imenaAnalytics="true";document.head.append(script)}
// Do not queue events before consent. Analytics requests begin only after opt-in.
if(decision==="analytics")enable();
const banner=document.createElement("section");banner.className="imena-cookie";banner.id="imena-cookie";banner.setAttribute("aria-label","Настройки cookie и аналитики");banner.hidden=true;
banner.innerHTML='<div class="imena-cookie-title">Ваши данные — ваш выбор.</div><p>Мы сохраняем ваш выбор cookie и, с вашего согласия, используем обезличенную аналитику для улучшения сайта. <a href="/privacy/">Политика конфиденциальности</a>.</p><div class="imena-cookie-actions"><button type="button" data-choice="analytics">Принять</button><button type="button" data-choice="essential">Только необходимые</button></div>';
document.body.append(banner);
let opener=null;
function setOpen(open){banner.hidden=!open;document.body.classList.toggle("imena-cookie-open",open);if(open)document.documentElement.style.setProperty("--imena-cookie-height",banner.offsetHeight+"px");}
function choose(value){const wasLoaded=loaded;decision=value;save(value);setOpen(false);if(opener){opener.focus();opener=null}if(value==="analytics"){enable()}else if(wasLoaded){window.va=()=>{};window.vaq=[];location.reload()}}
banner.querySelectorAll("[data-choice]").forEach(b=>b.addEventListener("click",()=>choose(b.dataset.choice)));
document.querySelectorAll("[data-imena-cookie-settings]").forEach(b=>b.addEventListener("click",()=>{opener=b;setOpen(true);banner.querySelector("button").focus()}));
if(typeof ResizeObserver==="function")new ResizeObserver(()=>{if(!banner.hidden)document.documentElement.style.setProperty("--imena-cookie-height",banner.offsetHeight+"px")}).observe(banner);
if(decision!=="analytics"&&decision!=="essential")setOpen(true);
window.addEventListener("storage",e=>{if(e.key===key&&e.newValue!==decision){if(loaded&&e.newValue!=="analytics"){window.va=()=>{};location.reload();return}decision=e.newValue;if(decision==="analytics")enable();setOpen(!["analytics","essential"].includes(decision))}});
})();