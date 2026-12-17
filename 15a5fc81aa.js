
(()=>{
const $=s=>document.querySelector(s),mq=matchMedia("(max-width:700px)");
const tools=$(".header-tools"),aside=$(".left-sidebar"),top=$(".topbar");
if(!tools||!aside||!top)return;
const svg=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const I={search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.6 2H4.4z"/><path d="M10 21h4"/>',send:'<path d="m21 3-9.5 18-2.3-7.7L3 11z"/><path d="m21 3-11.8 10.3"/>',home:'<path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'};
const mk=(cls,html,label)=>{const b=document.createElement("button");b.type="button";b.className=cls;b.innerHTML=html;b.setAttribute("aria-label",label);return b};
/* barre du haut : recherche, cloche, messages */
const bSearch=mk("m-ico",svg(I.search),"Rechercher"),bBell=mk("m-ico",svg(I.bell)+'<i class="m-dot"></i>',"Notifications"),bSend=mk("m-ico",svg(I.send),"Messages");
tools.append(bSearch,bBell,bSend);
const sw=$("#searchWrap"),cancel=mk("m-cancel","Annuler","Fermer la recherche");sw.append(cancel);
const openSearch=on=>{top.classList.toggle("m-search-open",on);if(on){pop(false);setTimeout(()=>$("#globalSearch").focus(),30)}else{$("#globalSearch").blur();$("#searchResults").hidden=true}};
bSearch.onclick=()=>openSearch(true);cancel.onclick=()=>openSearch(false);
addEventListener("keydown",e=>{if(e.key==="Escape"){openSearch(false);pop(false)}});
bSend.onclick=()=>{pop(false);document.querySelector('[data-nav="messages"]').click()};
/* notifications */
const box=document.createElement("div");box.className="m-pop";box.hidden=true;document.body.appendChild(box);
const dot=bBell.querySelector(".m-dot");
const inviteOpen=()=>{const p=$("#invitePanel");return p&&!p.classList.contains("is-dismissed")};
const reqCount=()=>{const c=$('[data-nav="people"] .nav-count');return c?parseInt(c.textContent)||0:0};
const upd=()=>{dot.hidden=!(inviteOpen()||reqCount())};upd();
function pop(on){if(on===undefined)on=box.hidden;if(on){openSearch(false);upd();let h='<h4>Notifications</h4>';
 if(reqCount())h+='<button class="m-row" data-a="people">Demandes de contact<b>'+reqCount()+'</b></button>';
 if(inviteOpen())h+='<div class="m-row">Sam Brown t’invite à rejoindre un groupe<button class="go" data-a="accept" type="button">Accepter</button></div>';
 if(!reqCount()&&!inviteOpen())h+='<p class="m-empty">Tout est à jour pour l’instant.</p>';box.innerHTML=h}
 box.hidden=!on}
bBell.onclick=e=>{e.stopPropagation();pop()};
box.onclick=e=>{const a=e.target.closest("[data-a]")?.dataset.a;if(!a)return;e.stopPropagation();pop(false);if(a==="people")document.querySelector('[data-nav="people"]').click();if(a==="accept"){$("#acceptInvite").click();upd()}};
document.addEventListener("click",e=>{if(!box.hidden&&!e.target.closest(".m-pop")&&!e.target.closest(".m-ico"))pop(false)});
/* dock du bas : accueil, recherche, profil */
const dock=document.createElement("div");dock.className="m-dock";
const bHome=mk("m-btn on",svg(I.home),"Accueil"),bFind=mk("m-btn",svg(I.search),"Rechercher"),bMe=mk("m-btn me",'<span></span>',"Mon compte");
const img=$("#accountButton img");if(img)bMe.firstChild.style.backgroundImage='url("'+img.src+'")';
dock.append(bHome,bFind,bMe);aside.appendChild(dock);
bHome.onclick=()=>{pop(false);openSearch(false);$("#feedScroll").scrollTo({top:0,behavior:"smooth"});document.querySelector('[data-nav="news"]').click()};
bFind.onclick=()=>{bSearch.click()};
bMe.onclick=e=>{e.stopPropagation();pop(false);$("#accountButton").click()};
/* états actifs + fond plein quand la page Messages est ouverte */
const sync=()=>{const act=[...document.querySelectorAll("[data-nav].is-active")].map(x=>x.dataset.nav);
 bHome.classList.toggle("on",act.includes("news")||act.includes("home")||!act.length);
 aside.classList.toggle("m-solid",act.includes("messages"))};
new MutationObserver(sync).observe($(".sidebar-nav"),{subtree:true,attributes:true,attributeFilter:["class"]});sync();
new MutationObserver(upd).observe($("#invitePanel"),{attributes:true,attributeFilter:["class"]});
})();
