(()=>{"use strict";
const $=s=>document.querySelector(s),rm=matchMedia("(prefers-reduced-motion:reduce)").matches,R=document.documentElement;
const top=$(".top"),nav=$("#nav"),mt=$(".mt");
const sc=()=>{const h=R.scrollHeight-innerHeight;R.style.setProperty("--p",h>0?scrollY/h:0);top.classList.toggle("sm",scrollY>40)};
addEventListener("scroll",sc,{passive:true});sc();
mt.addEventListener("click",()=>mt.setAttribute("aria-expanded",nav.classList.toggle("open")));
const io=new IntersectionObserver(e=>e.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}}),{threshold:.15});
document.querySelectorAll(".rv").forEach(el=>io.observe(el));
if(!rm)addEventListener("pointermove",e=>{R.style.setProperty("--mx",(e.clientX/innerWidth-.5).toFixed(3));R.style.setProperty("--my",(e.clientY/innerHeight-.5).toFixed(3))},{passive:true});
const img=$(".ph img");if(img){const f=()=>img.parentElement.classList.add("no");img.complete&&!img.naturalWidth?f():img.addEventListener("error",f)}
$("#yr")&&($("#yr").textContent=new Date().getFullYear());
const form=$("#cf");if(!form)return;
const st=$("#st"),tk=form.elements.token,say=(m,c)=>{st.textContent=m;st.className=c||""};
const getTok=()=>fetch("/api/contact-token",{credentials:"same-origin"}).then(r=>r.json()).then(j=>{tk.value=j.token}).catch(()=>{});
getTok();
form.addEventListener("submit",async e=>{e.preventDefault();if(!form.checkValidity())return form.reportValidity();
const b=form.querySelector("button");b.disabled=true;say("Bezig met verzenden…");
try{const r=await fetch("/api/contact",{method:"POST",body:new FormData(form),credentials:"same-origin"});const j=await r.json();
if(r.ok){say(j.msg,"ok");form.reset();getTok()}else say(j.msg||"Verzenden mislukt.","er")}
catch{say("Geen verbinding. Probeer het later opnieuw of mail rechtstreeks.","er")}
b.disabled=false})})();