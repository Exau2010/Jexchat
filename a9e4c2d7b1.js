(()=>{ // mobile seulement : raccourcis de création + repère « Nouveau »
const mob=()=>matchMedia("(max-width:700px)").matches;
function chips(){if(!mob())return;const c=document.getElementById("inlineComposer");if(!c||c.querySelector(".jx-chips"))return;
 const open=()=>{const b=document.querySelector('[data-action="open-create"]');if(b)b.click();else document.getElementById("inlinePostText")?.focus()};
 const d=document.createElement("div");d.className="jx-chips";d.innerHTML='<button type="button" class="p" data-k="p">📷 Photo</button><button type="button" class="v" data-k="v">🎬 Vidéo</button><button type="button" class="h" data-k="h">😊 Humeur</button>';
 d.onclick=e=>{const k=e.target.closest("button")?.dataset.k;if(!k)return;if(k==="h"){const i=document.getElementById("inlinePostText");i.value=(i.value+" 😊").trim()+" ";i.focus()}else open()};c.appendChild(d)}
const D=/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/;
function fresh(){document.querySelectorAll(".post-card:not([data-chk])").forEach(p=>{p.dataset.chk="1";const m=D.exec(p.querySelector(".post-author span")?.textContent||"");if(m&&Date.now()-new Date(+m[3],m[2]-1,+m[1],+m[4],+m[5])<864e5)p.dataset.fresh="1"})}
let q=0;const run=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;chips();fresh()})};new MutationObserver(run).observe(document.body,{childList:true,subtree:true});addEventListener("resize",run);run()})();
