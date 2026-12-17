
(()=>{
const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
window.jxShare=(title,url,done)=>{
 const u=encodeURIComponent(url),t=encodeURIComponent(title),d=document.createElement("div");d.className="sh";
 d.innerHTML=`<div role="dialog" aria-label="Partager"><h4>Partager</h4><nav>${navigator.share?'<button data-s="os">Mes applis</button>':""}<button data-s="copy">Copier le lien</button><a target="_blank" rel="noopener" href="https://wa.me/?text=${t}%20${u}">WhatsApp</a><a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${u}">Facebook</a><a target="_blank" rel="noopener" href="https://t.me/share/url?url=${u}&text=${t}">Telegram</a><a target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=${u}&text=${t}">X</a><a href="mailto:?subject=${t}&body=${u}">E-mail</a></nav></div>`;
 const end=()=>{d.remove();done&&done()};
 d.onclick=async e=>{e.stopPropagation();const k=e.target.dataset.s;
  if(k==="os"){try{await navigator.share({title,url});end()}catch{}}
  else if(k==="copy"){try{await navigator.clipboard.writeText(url);showToast("Lien copié ✓");end()}catch{showToast("Copie impossible : "+url)}}
  else if(k==="x"||e.target===d||e.target.tagName==="A")setTimeout(end)};
 document.body.appendChild(d)};
addEventListener("click",e=>{const b=e.target.closest('[data-post-action="share"]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
 const c=b.closest(".post-card"),all=[...document.querySelectorAll(".post-card")];jxShare("Une publication sur Jexchat",location.href.split("#")[0]+"#post-"+(all.length-all.indexOf(c)))},true);
/* double toucher sur une photo = J’aime */
let last=0,el=null;
addEventListener("click",e=>{const i=e.target;if(!(i.tagName==="IMG"&&i.width>150&&i.closest(".post-card,.pf-sc")&&!i.closest(".pf-grid")))return;
 const now=Date.now();if(el===i&&now-last<350){last=0;
  const card=i.closest(".post-card"),h=card?card.querySelector('[data-post-action="like"]'):document.querySelector('.pf [data-p="like"]');
  if(h&&!(card?card.classList.contains("is-liked"):h.classList.contains("on-like")))h.click();
  navigator.vibrate?.(20);const x=document.createElement("div");x.className="big-heart";x.textContent="♥";x.style.left=e.clientX+"px";x.style.top=e.clientY+"px";document.body.appendChild(x);
  x.animate([{opacity:0,scale:.3},{opacity:1,scale:1.2,offset:.3},{opacity:1,scale:1,offset:.6},{opacity:0,scale:1,translate:"0 -60px"}],800).onfinish=()=>x.remove()}
 else{last=now;el=i}});
/* apparition des publications au défilement */
if(!still&&"IntersectionObserver" in window){const io=new IntersectionObserver(l=>l.forEach(n=>{if(!n.isIntersecting)return;io.unobserve(n.target);n.target.animate([{opacity:0,transform:"translateY(24px)"},{opacity:1,transform:"none"}],{duration:420,easing:"ease-out"})}),{threshold:.08}),seen=new WeakSet;
 const scan=()=>document.querySelectorAll(".post-card").forEach(c=>{if(!seen.has(c)){seen.add(c);io.observe(c)}});scan();
 const sc=document.getElementById("feedScroll");if(sc)new MutationObserver(scan).observe(sc,{childList:true,subtree:true})}
})();
